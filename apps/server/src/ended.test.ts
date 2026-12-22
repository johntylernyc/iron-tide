// Migration 21: online games still running when 0.4.2 deploys (old map) end with no result (John, 2026-12-22). They
// count for nobody, every read path copes with a finished game that has no winner, and the server never moves them again.
import { beforeAll, afterAll, describe, expect, it } from "vitest";
process.env.NODE_ENV = "test";
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? "postgres://game:game@localhost:5432/game_test";
process.env.AUTH_RATE_LIMIT_PER_MIN = "1000";
const { buildApp } = await import("./index");
const { migrate, pool } = await import("./db");
const { END_OLD_GAMES_SQL } = await import("./migrations");
const { endOldMapGames, notifyEnded, passOverdue, warnSoon, warnGraceEnding } = await import("./games");
const { RULES } = await import("@game/engine");
const { ENDED } = await import("./ended");
const { pushesSettled } = await import("./push");
const { caller, signIn } = await import("./test-helpers");

let app: Awaited<ReturnType<typeof buildApp>>;
let call: ReturnType<typeof caller>;
type S = Awaited<ReturnType<typeof signIn>>;
let ann: S, ben: S, cat: S;
let running = "", lobby = "", done = "";
const row = async (id: string) => (await pool.query("select status, winner, ended_reason, ended_notice_due, turn_deadline, grace_user, version, state from games where id = $1", [id])).rows[0];
let before: Record<string, any> = {};

beforeAll(async () => {
  await migrate();
  await pool.query("truncate users, games, outbox, email_codes cascade");
  app = await buildApp();
  await app.ready();
  call = caller(app);
  ann = await signIn(app, "ann@ended.dev", "Ann");
  ben = await signIn(app, "ben@ended.dev", "Ben");
  cat = await signIn(app, "cat@ended.dev", "Cat");
  // A running game with an undo step and a grace period under way.
  const g = (await call("POST", "/lobbies", ann.accessToken, { name: "Old map", players: 2, hostGroup: 1, toggles: { research: false } })).body;
  await call("POST", "/lobbies/join", ben.accessToken, { code: g.inviteCode });
  running = g.id;
  expect((await call("POST", `/games/${running}/action`, ann.accessToken, { action: { type: "buy", unit: "infantry", n: 1 } })).status).toBe(200);
  await pool.query("update games set grace_user = $2 where id = $1", [running, ann.user.id]);
  // A lobby (no state: it starts on the new map) and a game that finished with a result.
  lobby = (await call("POST", "/lobbies", cat.accessToken, { name: "Waiting", players: 2, hostGroup: 1 })).body.id;
  const f = (await call("POST", "/lobbies", cat.accessToken, { name: "Won", players: 2, hostGroup: 1, toggles: { research: false } })).body;
  await call("POST", "/lobbies/join", ann.accessToken, { code: f.inviteCode });
  done = f.id;
  await pool.query("update games set status = 'finished', winner = 'Allies', turn_deadline = null where id = $1", [done]);
  before = { lobby: await row(lobby), done: await row(done), running: await row(running) };
  expect(before.running.status).toBe("active");
  // What migration 21 runs (it already ran on this database when migrate() created the columns).
  await pool.query(END_OLD_GAMES_SQL);
});
afterAll(async () => { await app.close(); await pool.end(); });

describe("migration 21 ends games on the old map", () => {
  it("a running game is finished with the reason, no winner, no deadline and a diary note", async () => {
    const r = await row(running);
    expect(r).toMatchObject({ status: "finished", winner: null, ended_reason: "update-0.4.2", ended_notice_due: true, turn_deadline: null, grace_user: null });
    expect(r.version).toBe(before.running.version + 1);
    expect(r.state.winner).toBeNull();
    expect(r.state.diary.at(-1)).toMatchObject({ kind: "note", round: before.running.state.round, power: before.running.state.active });
    expect(r.state.diary.length).toBe(before.running.state.diary.length + 1);
  });
  it("lobbies and finished games are untouched", async () => {
    expect(await row(lobby)).toEqual(before.lobby);
    expect(await row(done)).toEqual(before.done);
  });
  it("adds nothing to anyone's record", async () => {
    expect((await pool.query("select count(*)::int as n from profile_wars")).rows[0].n).toBe(0);
    for (const who of [ann, ben]) {
      const p = (await call("GET", "/me/profile", who.accessToken)).body;
      expect(p.wars).toEqual([]);
      expect(p.summary).toBeTruthy();
    }
    const a = (await pool.query("select winner, finished_at from analytics_games where id = $1", [`online:${running}`])).rows[0];
    expect(a).toMatchObject({ winner: null, finished_at: null });
  });
});

describe("reading an ended game", () => {
  it("the games list says why, with no winner", async () => {
    const games = (await call("GET", "/games", ann.accessToken)).body.games;
    const g = games.find((x: any) => x.id === running);
    expect(g).toMatchObject({ status: "finished", winner: null, endedReason: "update-0.4.2", endedTitle: ENDED["update-0.4.2"]!.title });
    expect(g.ended_reason).toBeUndefined();
    const won = games.find((x: any) => x.id === done);
    expect(won.winner).toBe("Allies");
    expect(won.endedReason).toBeUndefined();
  });
  it("the game view carries the notice and no old-map state, for every seated player", async () => {
    for (const who of [ann, ben]) {
      const v = (await call("GET", `/games/${running}`, who.accessToken)).body;
      expect(v).toMatchObject({ status: "finished", winner: null, state: null, canUndo: false, endedReason: "update-0.4.2", endedNote: ENDED["update-0.4.2"]!.note });
      expect(v.orders).toBeUndefined();
      expect(v.grace).toBe(false);
      // a client that keeps the diary gets no tail either (nothing to show it on)
      const t = (await call("GET", `/games/${running}?diary=0&undos=0`, who.accessToken)).body;
      expect(t.state).toBeNull();
      expect(t.diary).toBeUndefined();
    }
    expect((await call("GET", `/games/${running}/version`, ann.accessToken)).body.status).toBe("finished");
  });
  it("refuses moves, chat, undo and cancel", async () => {
    expect((await call("POST", `/games/${running}/action`, ann.accessToken, { action: { type: "endPhase" } })).status).toBe(409);
    expect((await call("POST", `/games/${running}/action`, ann.accessToken, { action: { type: "chat", from: "G", channel: "all", text: "hi" } })).status).toBe(409);
    expect((await call("POST", `/games/${running}/actions`, ann.accessToken, { actions: [{ action: { type: "endPhase" } }] })).status).toBe(409);
    expect((await call("POST", `/games/${running}/undo`, ann.accessToken, {})).status).toBe(403);
    expect((await call("POST", `/games/${running}/cancel`, ann.accessToken, { index: 0 })).status).toBe(403);
    expect((await call("POST", "/lobbies/join", cat.accessToken, { gameId: running })).status).toBeGreaterThanOrEqual(400);
  });
  it("the timers never pick it up again", async () => {
    const v = (await row(running)).version;
    await passOverdue(); await warnSoon(); await warnGraceEnding();
    expect((await row(running)).version).toBe(v);
  });
  it("one notice per game, then none, and never an email", async () => {
    await pushesSettled();
    const mails = async () => (await pool.query("select count(*)::int as n from outbox")).rows[0].n;
    const sent = await mails();
    expect(await notifyEnded()).toBe(1);
    expect((await row(running)).ended_notice_due).toBe(false);
    expect(await notifyEnded()).toBe(0);
    await pushesSettled();
    expect(await mails()).toBe(sent);
  });
  it("leaving takes it off the player's list", async () => {
    expect((await call("POST", `/games/${running}/leave`, ben.accessToken)).status).toBe(200);
    expect((await call("GET", "/games", ben.accessToken)).body.games.find((x: any) => x.id === running)).toBeUndefined();
    expect((await call("GET", "/games", ann.accessToken)).body.games.find((x: any) => x.id === running)).toBeTruthy();
  });
  it("running it again changes nothing", async () => {
    const r = await row(running);
    await pool.query(END_OLD_GAMES_SQL);
    expect(await row(running)).toEqual(r);
  });
});

describe("the startup check for games an older server started during the deploy", () => {
  const start = async (name: string) => {
    const g = (await call("POST", "/lobbies", ben.accessToken, { name, players: 2, hostGroup: 1, toggles: { research: false } })).body;
    await call("POST", "/lobbies/join", cat.accessToken, { code: g.inviteCode });
    return g.id as string;
  };
  it("ends a running game whose state lacks a region of this map, as migration 21 does, and nothing else", async () => {
    const current = await start("New map"), old = await start("Started late on the old map");
    // the old map: one region this build has is missing, and one it doesn't have is there
    const gone = Object.keys(RULES.regions)[0]!;
    await pool.query(`update games set state = jsonb_set(state #- array['owners', $2::text], '{owners,old_region}', '"G"') where id = $1`, [old, gone]);
    const fresh = await row(current), stale = await row(old), lobbyBefore = await row(lobby), wonBefore = await row(done);
    expect(fresh.status).toBe("active");
    expect(await endOldMapGames()).toEqual([old]);
    const r = await row(old);
    expect(r).toMatchObject({ status: "finished", winner: null, ended_reason: "update-0.4.2", ended_notice_due: true, turn_deadline: null });
    expect(r.version).toBe(stale.version + 1);
    expect(r.state.diary.at(-1)).toMatchObject({ kind: "note", round: stale.state.round, power: stale.state.active });
    expect(r.state.diary.length).toBe(stale.state.diary.length + 1);
    // a game on this map, a lobby and a finished game are untouched; a second run finds nothing
    expect(await row(current)).toEqual(fresh);
    expect(await row(lobby)).toEqual(lobbyBefore);
    expect(await row(done)).toEqual(wonBefore);
    expect(await endOldMapGames()).toEqual([]);
    expect((await call("GET", `/games/${old}`, ben.accessToken)).body).toMatchObject({ status: "finished", state: null, endedReason: "update-0.4.2" });
    expect((await pool.query("select count(*)::int as n from profile_wars")).rows[0].n).toBe(0);
    expect(await notifyEnded()).toBe(1);
  });
});
