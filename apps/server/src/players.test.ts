// The play-style analytics in profiles (#261): your own (Online and All), and another player's (online only), reached
// through a game you share or a friendship, never across a block.
import { beforeAll, afterAll, describe, expect, it } from "vitest";
process.env.NODE_ENV = "test";
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? "postgres://game:game@localhost:5432/game_test";
process.env.AUTH_RATE_LIMIT_PER_MIN = "1000";
const { buildApp } = await import("./index");
const { migrate, pool } = await import("./db");
const { caller, signIn } = await import("./test-helpers");
const { insertLine } = await import("./profiles");
const { resetPopulation } = await import("./players");
const { botTurn, newGame } = await import("@game/engine");
const { statLine, QUALIFY_WARS } = await import("@game/warbook");

let app: Awaited<ReturnType<typeof buildApp>>;
let call: ReturnType<typeof caller>;
beforeAll(async () => {
  await migrate();
  await pool.query("truncate users, games cascade");
  app = await buildApp();
  await app.ready();
  call = caller(app);
});
afterAll(async () => { await app.close(); await pool.end(); });

const wars = [7, 3, 11, 5, 9, 13].map((seed) => { let s = newGame(seed); for (let i = 0; i < 400 && !s.winner; i++) s = botTurn(s); return s; });
async function give(userId: string, power: "G" | "B", n: number, source: "online" | "device" = "online") {
  for (let i = 0; i < n; i++) await insertLine(pool, userId, `${source}:${power}:${i}`, statLine(wars[i % wars.length]!, power), source, new Date(2026, 11, 1 + i).toISOString());
}
type S = Awaited<ReturnType<typeof signIn>>;
/** Two players in one lobby; returns the reference each has for the other. */
async function together(a: S, b: S) {
  const g = (await call("POST", "/games", a.accessToken, { name: "Shared", power: "J", turnHours: 24, seats: { G: "bot", A: "bot", R: "bot" } })).body;
  await call("POST", "/games/join", b.accessToken, { code: g.inviteCode, power: "B" });
  const view = (await call("GET", `/games/${g.id}`, a.accessToken)).body;
  return view.seats.find((s: any) => s.power === "B").userId as string;
}

describe("profile analytics", () => {
  it("your own profile: every scope you played, Online and All; percentiles once you qualify", async () => {
    const me = await signIn(app, "stats-me@test.dev", "Me");
    await give(me.user.id, "G", QUALIFY_WARS);
    await give(me.user.id, "G", 2, "device");
    for (let k = 0; k < 3; k++) { const o = await signIn(app, `stats-o${k}@test.dev`); await give(o.user.id, "G", QUALIFY_WARS); }
    resetPopulation();
    const { analytics } = (await call("GET", "/me/profile", me.accessToken)).body;
    expect(Object.keys(analytics.online).sort()).toEqual(["Axis", "G", "all"]);
    expect(analytics.online.G.analytics.wars).toBe(QUALIFY_WARS);
    expect(analytics.all.G.analytics.wars).toBe(QUALIFY_WARS + 2);
    expect(analytics.online.G.percentiles.winRate).toEqual(expect.any(Number));
    expect(analytics.online.G.analytics.metrics.incomeIndex).toEqual(expect.any(Number));
    expect(analytics.online.G.analytics.baselineCurve.length).toBeGreaterThan(0);
    expect(Array.isArray(analytics.online.G.report)).toBe(true);
  });

  it("another player's profile: through a shared game, online wars only; strangers and blocks get a 404", async () => {
    const a = await signIn(app, "view-a@test.dev", "Ann"), b = await signIn(app, "view-b@test.dev", "Bo"), c = await signIn(app, "view-c@test.dev", "Cy");
    await give(b.user.id, "B", 3);
    await give(b.user.id, "B", 2, "device");
    const ref = await together(a, b);
    expect(ref).toMatch(/^p_/);
    const r = await call("GET", `/players/${ref}/profile`, a.accessToken);
    expect(r.status).toBe(200);
    expect(r.body.player).toMatchObject({ name: "Bo" });
    expect(r.body.analytics.online.B.analytics.wars).toBe(3);
    expect(r.body.analytics.all).toEqual({});
    expect(r.body.reliability).toMatchObject({ games: 0, forfeits: 0 });
    expect(r.body.wars).toBeUndefined();
    // a stranger, a made-up reference, the raw account id from someone who shares nothing, yourself
    expect((await call("GET", `/players/${ref}/profile`, c.accessToken)).status).toBe(404);
    expect((await call("GET", `/players/p_${"0".repeat(24)}/profile`, a.accessToken)).status).toBe(404);
    expect((await call("GET", `/players/${b.user.id}/profile`, c.accessToken)).status).toBe(404);
    expect((await call("GET", `/players/nonsense/profile`, a.accessToken)).status).toBe(404);
    expect((await call("GET", `/players/${a.user.id}/profile`, a.accessToken)).status).toBe(404);
    expect((await call("GET", `/players/${ref}/profile`)).status).toBe(401);
    // a block, either way
    await pool.query("insert into blocks (user_id, blocked_id) values ($1, $2)", [b.user.id, a.user.id]);
    expect((await call("GET", `/players/${ref}/profile`, a.accessToken)).status).toBe(404);
  });
});
