// The three strike rule (#219): a timed-out turn gets a grace period of min(8 hours, the turn time) with a push, a last
// push with 15 minutes left, and when it runs out (or on a third timeout) the CPU takes the seat. A removal is not a
// loss: it counts toward the auto-leave rate, out of every online game started (John, 2026-12-20).
import { beforeAll, afterAll, describe, expect, it } from "vitest";
import { generateKeyPairSync } from "node:crypto";
process.env.NODE_ENV = "test";
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? "postgres://game:game@localhost:5432/game_test";
process.env.AUTH_RATE_LIMIT_PER_MIN = "1000";
const { privateKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
process.env.APNS_KEY = privateKey.export({ type: "pkcs8", format: "pem" }).toString();
process.env.APNS_KEY_ID = "ABC123DEFG";
process.env.APNS_TEAM_ID = "K2D5T4JT6T";
const { buildApp } = await import("./index");
const { migrate, pool } = await import("./db");
const { setPushSender, pushesSettled } = await import("./push");
const { graceMs, graceText, passOverdue, warnGraceEnding, warnSoon } = await import("./games");
const { settled } = await import("./background");
const { caller, signIn } = await import("./test-helpers");

let app: Awaited<ReturnType<typeof buildApp>>;
let call: ReturnType<typeof caller>;
const sent: { token: string; payload: any }[] = [];
type S = Awaited<ReturnType<typeof signIn>>;

beforeAll(async () => {
  await migrate();
  await pool.query("truncate users, games, outbox, email_codes, devices cascade");
  app = await buildApp();
  await app.ready();
  call = caller(app);
  setPushSender(async (_env, token, payload) => { sent.push({ token, payload }); return 200; });
});
afterAll(async () => { await app.close(); await pool.end(); });

let n = 0;
const token = (i: number) => i.toString(16).padStart(2, "0").repeat(32);
/** Two fresh players with a device each; the first plays Japan (moves first), the second the UK. The rest is CPU. */
async function newGame(turnHours: number, guest = true) {
  n++;
  const host = await signIn(app, `host${n}@idle.dev`, `Host ${n}`);
  await call("POST", "/me/devices", host.accessToken, { token: token(2 * n) });
  const other = guest ? await signIn(app, `guest${n}@idle.dev`, `Guest ${n}`) : null;
  if (other) await call("POST", "/me/devices", other.accessToken, { token: token(2 * n + 1) });
  const g = (await call("POST", "/games", host.accessToken, { name: `Idle ${n}`, power: "J", turnHours, toggles: { research: false },
    seats: { G: "bot", A: "bot", R: "bot", ...(guest ? {} : { B: "bot" }) } })).body;
  if (other) await call("POST", "/games/join", other.accessToken, { code: g.inviteCode, power: "B" });
  expect((await call("POST", `/games/${g.id}/start`, host.accessToken)).status).toBe(200);
  await settled(); await pushesSettled();
  return { id: g.id as string, host, guest: other, hostToken: token(2 * n) };
}
const expire = (id: string) => pool.query("update games set turn_deadline = now() - interval '1 second' where id = $1", [id]);
/** The timer's pass, and the pushes it sent (after the commit). */
async function tick(id: string) {
  sent.length = 0;
  await expire(id);
  await passOverdue();
  await settled(); await pushesSettled();
  return sent.map((s) => s.payload);
}
const game = (id: string, s: S) => call("GET", `/games/${id}`, s.accessToken).then((r) => r.body);
const row = (id: string) => pool.query("select status, turn_deadline, grace_user, grace_final, extract(epoch from turn_deadline - now()) as left_s from games where id = $1", [id]).then((r) => r.rows[0]);

describe("the grace period", () => {
  it("is as long as a turn, never more than 8 hours", () => {
    expect(graceMs(24)).toBe(8 * 3_600_000);
    expect(graceMs(2)).toBe(2 * 3_600_000);
    expect(graceMs(0.25)).toBe(15 * 60_000);
    expect(graceText(8 * 3_600_000)).toBe("8 hours");
    expect(graceText(3_600_000)).toBe("1 hour");
    expect(graceText(90 * 60_000)).toBe("90 minutes");
    expect(graceText(15 * 60_000)).toBe("15 minutes");
  });

  it("starts when a turn times out, with one push, and keeps the turn; playing it ends the grace", async () => {
    const g = await newGame(24);
    const pushes = await tick(g.id);
    expect(pushes).toHaveLength(1);
    expect(pushes[0]).toMatchObject({ kind: "grace", game: g.id });
    expect(pushes[0].aps.alert.title).toBe("Your turn timed out");
    expect(pushes[0].aps.alert.body).toContain("another 8 hours");
    expect(pushes[0].aps.alert.body).toContain("grace period 1 of 2");
    const r = await row(g.id);
    expect(r.grace_user).toBe(g.host.user.id);
    expect(Number(r.left_s)).toBeGreaterThan(8 * 3600 - 60);
    let v = await game(g.id, g.host);
    expect(v).toMatchObject({ grace: true, timeouts: 1, maxGrace: 2 });
    expect(v.state.active).toBe("J");
    expect((await call("GET", "/games", g.host.accessToken)).body.games.find((x: any) => x.id === g.id).grace).toBe(true);
    // the 0.3.1 reminder doesn't come again in the grace period
    sent.length = 0;
    await warnSoon(); await settled(); await pushesSettled();
    expect(sent.filter((s) => s.payload.game === g.id)).toHaveLength(0);
    for (let i = 0; i < 6 && v.state.active === "J"; i++) v = (await call("POST", `/games/${g.id}/action`, g.host.accessToken, { action: { type: "endPhase" } })).body;
    expect(v.state.active).toBe("B");
    expect(v).toMatchObject({ grace: false, timeouts: 1 }); // a turn played in the grace period still used it
    expect((await row(g.id)).grace_user).toBeNull();
  });

  it("sends one last push with 15 minutes left", async () => {
    const g = await newGame(24);
    await tick(g.id);
    sent.length = 0;
    expect(await warnGraceEnding()).toBe(0); // 8 hours left
    await pool.query("update games set turn_deadline = now() + interval '14 minutes' where id = $1", [g.id]);
    expect(await warnGraceEnding()).toBe(1);
    expect(await warnGraceEnding()).toBe(0); // once
    await settled(); await pushesSettled();
    expect(sent.map((s) => s.payload.kind)).toEqual(["final"]);
    expect(sent[0]!.payload.aps.alert).toMatchObject({ title: "15 minutes left" });
  });

  it("is one push only when it is no longer than the last-push window (a 15-minute turn)", async () => {
    const g = await newGame(0.25);
    const pushes = await tick(g.id);
    expect(pushes.map((p) => p.aps.alert.title)).toEqual(["Last chance to play"]);
    expect(pushes[0].aps.alert.body).toContain("another 15 minutes");
    expect((await row(g.id)).grace_final).toBe(true);
    expect(await warnGraceEnding()).toBe(0);
  });
});

describe("auto-leave", () => {
  it("when the grace period runs out: the CPU takes the seat, one last push, the auto-leave rate (not a loss), no more pushes", async () => {
    const g = await newGame(24);
    await tick(g.id);
    const pushes = await tick(g.id);
    expect(pushes.map((p) => p.kind).sort()).toEqual(["removed", "turn"]);
    const removed = pushes.find((p) => p.kind === "removed");
    expect(removed.aps.alert.title).toBe("Removed from the game");
    expect(removed.aps.alert.body).not.toContain("loss"); // a removal is not a loss (John, 2026-12-20)
    // the guest plays on against the CPU; the removed player is out of the game and off their list
    const v = await game(g.id, g.guest!);
    expect(v.status).toBe("active");
    expect(v.state.active).toBe("B"); // Japan passed, Germany (CPU) played
    expect(v.seats.find((s: any) => s.power === "J")).toMatchObject({ kind: "bot", cpuFill: true, userName: null });
    expect((await call("GET", `/games/${g.id}`, g.host.accessToken)).status).toBe(403);
    expect((await call("GET", "/games", g.host.accessToken)).body.games.map((x: any) => x.id)).not.toContain(g.id);
    const p = (await call("GET", "/me/profile", g.host.accessToken)).body;
    expect(p.wars).toEqual([]); // wins and losses only come from completed games
    expect(p.summary.total).toMatchObject({ losses: 0, played: 0 });
    expect(p.autoLeave).toEqual({ left: 1, games: 1 });
    expect((await call("GET", "/me/profile", g.guest!.accessToken)).body.autoLeave).toEqual({ left: 0, games: 1 });
    // the guest became host; later timeouts in the game never reach the removed player
    expect((await pool.query("select host_id from games where id = $1", [g.id])).rows[0].host_id).toBe(g.guest!.user.id);
    const later = await tick(g.id);
    expect(later.map((x) => x.kind)).toEqual(["grace"]); // the guest's own turn timing out
    expect(sent.some((s) => s.token === g.hostToken)).toBe(false);
  });

  it("on the third timeout, at once (two grace periods per game)", async () => {
    const g = await newGame(24);
    await pool.query("insert into seat_timeouts (game_id, user_id, timeouts) values ($1, $2, 1)", [g.id, g.host.user.id]);
    const second = await tick(g.id);
    expect(second[0].aps.alert.body).toContain("last grace period");
    // played in time, then the turn comes back and times out again
    await pool.query("update games set grace_user = null where id = $1", [g.id]); // as if the turn had been played
    const third = await tick(g.id);
    expect(third.map((p) => p.kind).sort()).toEqual(["removed", "turn"]); // the removed player; the guest's turn
    expect(third.find((p) => p.kind === "removed").aps.alert.body).toContain("after 2 grace periods");
    expect((await pool.query("select timeouts from seat_timeouts where game_id = $1 and user_id = $2", [g.id, g.host.user.id])).rows[0].timeouts).toBe(3);
    expect((await call("GET", `/games/${g.id}`, g.host.accessToken)).status).toBe(403);
  });

  it("ends the game when the last player is removed, so the CPU doesn't play on by itself", async () => {
    const g = await newGame(24, false);
    await tick(g.id);
    await tick(g.id);
    expect(await row(g.id)).toMatchObject({ status: "finished", turn_deadline: null, grace_user: null });
    expect((await call("GET", "/me/profile", g.host.accessToken)).body.autoLeave).toEqual({ left: 1, games: 1 });
  });

  it("a player who leaves in their grace period forfeits: not removed, the turn passes", async () => {
    const g = await newGame(24);
    await tick(g.id);
    expect((await call("POST", `/games/${g.id}/leave`, g.host.accessToken)).status).toBe(200);
    const pushes = await tick(g.id);
    expect(pushes.map((p) => p.kind)).toEqual(["turn"]);
    expect((await game(g.id, g.guest!)).state.active).toBe("B");
    expect((await call("GET", "/me/profile", g.host.accessToken)).body).toMatchObject({ wars: [], autoLeave: { left: 0, games: 1 },
      reliability: { games: 1, forfeits: 1, timeouts: 0, graced: 1 } });
  });

  it("the rate is out of every online game started, including CPU seats taken over in running games", async () => {
    const a = await newGame(24), b = await newGame(24);
    const rate = async (s: S) => (await call("GET", "/me/profile", s.accessToken)).body.autoLeave;
    expect(await rate(a.host)).toEqual({ left: 0, games: 1 });
    // a.host also plays b (a running game) by taking over a CPU seat
    await pool.query("update seats set cpu_fill = true where game_id = $1 and power = 'G'", [b.id]);
    await pool.query("update games set config = config || '{\"groups\":[[\"J\"],[\"G\"],[\"B\"],[\"A\"],[\"R\"]]}' where id = $1", [b.id]);
    const code = (await pool.query("select invite_code from games where id = $1", [b.id])).rows[0].invite_code;
    const join = await call("POST", "/lobbies/join", a.host.accessToken, { code });
    expect(join.status).toBe(200);
    expect(await rate(a.host)).toEqual({ left: 0, games: 2 });
    await tick(a.id); await tick(a.id); // removed from a
    expect(await rate(a.host)).toEqual({ left: 1, games: 2 });
    // a lobby that never started doesn't count
    await call("POST", "/lobbies", a.host.accessToken, { name: "Not started", players: 2 });
    expect(await rate(a.host)).toEqual({ left: 1, games: 2 });
  });
});

describe("reliability rates (#261)", () => {
  const rel = async (s: S) => (await call("GET", "/me/profile", s.accessToken)).body.reliability;
  const turns = (id: string) => pool.query("select power, user_id, ended_by, graced from turn_log where game_id = $1 order by started_at, round", [id]).then((r) => r.rows);
  async function playTurn(id: string, s: S) {
    let v = await game(id, s);
    for (let i = 0; i < 8 && v.state.active === "J"; i++) v = (await call("POST", `/games/${id}/action`, s.accessToken, { action: { type: "endPhase" } })).body;
    return v;
  }

  it("a Forfeit (Leave from a running game) is recorded, never a loss or a timeout", async () => {
    const g = await newGame(24);
    expect(await rel(g.guest!)).toMatchObject({ games: 1, forfeits: 0, timeouts: 0, graced: 0 });
    expect((await call("POST", `/games/${g.id}/leave`, g.guest!.accessToken)).status).toBe(200);
    const p = (await call("GET", "/me/profile", g.guest!.accessToken)).body;
    expect(p.reliability).toMatchObject({ games: 1, forfeits: 1, timeouts: 0, graced: 0 });
    expect(p.summary.total).toMatchObject({ losses: 0, played: 0 });
    expect(await rel(g.host)).toMatchObject({ games: 1, forfeits: 0, timeouts: 0, graced: 0 });
  });

  it("leaving a lobby is not a forfeit", async () => {
    const host = await signIn(app, "lobbyhost@idle.dev", "Lobby Host"), guest = await signIn(app, "lobbyguest@idle.dev", "Lobby Guest");
    const g = (await call("POST", "/games", host.accessToken, { name: "Lobby", power: "J", turnHours: 24, seats: { G: "bot", A: "bot", R: "bot" } })).body;
    await call("POST", "/games/join", guest.accessToken, { code: g.inviteCode, power: "B" });
    expect((await call("POST", `/games/${g.id}/leave`, guest.accessToken)).status).toBe(200);
    expect(await rel(guest)).toMatchObject({ games: 0, forfeits: 0 });
  });

  it("a grace period marks the game and the turn; a removal is a timeout, not a forfeit", async () => {
    const g = await newGame(24);
    await tick(g.id);
    expect(await rel(g.host)).toMatchObject({ games: 1, forfeits: 0, timeouts: 0, graced: 1 });
    await tick(g.id);
    expect(await rel(g.host)).toMatchObject({ games: 1, forfeits: 0, timeouts: 1, graced: 1 });
    const t = await turns(g.id);
    expect(t[0]).toMatchObject({ power: "J", user_id: g.host.user.id, ended_by: "timeout", graced: true });
    expect(t[1]).toMatchObject({ power: "B", user_id: g.guest!.user.id, ended_by: null });
  });

  it("turn times: a played turn counts, CPU turns have no row", async () => {
    const g = await newGame(24);
    await pool.query("update turn_log set started_at = now() - interval '30 minutes' where game_id = $1", [g.id]);
    const v = await playTurn(g.id, g.host);
    expect(v.state.active).toBe("B");
    const t = await turns(g.id);
    expect(t.map((r: any) => [r.power, r.ended_by])).toEqual([["J", "played"], ["B", null]]);
    expect((await rel(g.host)).turnMinutes).toBeCloseTo(30, 0);
    expect((await rel(g.guest!)).turnMinutes).toBeNull();
  });

  it("a forfeit on your own turn closes it as a forfeit, and the CPU's pass adds no row", async () => {
    const g = await newGame(24);
    expect((await call("POST", `/games/${g.id}/leave`, g.host.accessToken)).status).toBe(200);
    expect((await turns(g.id))[0]).toMatchObject({ power: "J", ended_by: "forfeit" });
    await tick(g.id);
    expect((await turns(g.id)).map((r: any) => [r.power, r.ended_by])).toEqual([["J", "forfeit"], ["B", null]]);
  });
});
