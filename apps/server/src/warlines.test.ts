// War lines (#261): written when an online war finishes (one per power each player holds), backfilled for finished wars
// already on profiles, and taken with device wars on upload.
import { beforeAll, afterAll, describe, expect, it } from "vitest";
process.env.NODE_ENV = "test";
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? "postgres://game:game@localhost:5432/game_test";
process.env.AUTH_RATE_LIMIT_PER_MIN = "1000";
const { buildApp } = await import("./index");
const { migrate, pool } = await import("./db");
const { caller, signIn } = await import("./test-helpers");
const { recordOnlineWar } = await import("./accounts");
const { backfillOnlineLines, loadLines } = await import("./profiles");
const { botTurn, newGame } = await import("@game/engine");
const { makeFinishedWar, statLine } = await import("@game/warbook");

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

function finished(seed: number) {
  let s = newGame(seed);
  for (let i = 0; i < 400 && !s.winner; i++) s = botTurn(s);
  return s;
}
const war = finished(7);

async function gameRow(host: string, state: unknown) {
  const { rows: [g] } = await pool.query(
    `insert into games (name, status, host_id, invite_code, config, state, version) values ('Done', 'finished', $1, md5(random()::text), '{"seed":7,"turnHours":24,"toggles":{}}', $2, 1) returning id`,
    [host, JSON.stringify(state)]);
  return g.id as string;
}

describe("war lines", () => {
  it("a finished online war writes one line per power each player holds, once", async () => {
    const a = await signIn(app, "lines-a@test.dev");
    const id = await gameRow(a.user.id, war);
    const seats = [{ power: "G", kind: "human", user_id: a.user.id }, { power: "J", kind: "human", user_id: a.user.id }, { power: "B", kind: "bot", user_id: null }] as any;
    const db = await pool.connect();
    try { await recordOnlineWar(db, id, war, seats); await recordOnlineWar(db, id, war, seats); } finally { db.release(); }
    const lines = await loadLines(a.user.id);
    expect(lines.map((l) => [l.line.power, l.source]).sort()).toEqual([["G", "online"], ["J", "online"]]);
    expect(lines.find((l) => l.line.power === "G")!.line).toEqual(JSON.parse(JSON.stringify(statLine(war, "G"))));
  });

  it("the backfill fills finished wars already on profiles, from the seats still held or the profile's power", async () => {
    const b = await signIn(app, "lines-b@test.dev"), c = await signIn(app, "lines-c@test.dev");
    const id = await gameRow(b.user.id, war);
    await pool.query("insert into seats (game_id, power, kind, user_id) values ($1, 'A', 'human', $2), ($1, 'R', 'human', $2)", [id, b.user.id]);
    // c left the finished game: no seat any more, only the war on their profile
    for (const [u, p] of [[b.user.id, "A"], [c.user.id, "B"]] as const)
      await pool.query("insert into profile_wars (user_id, war_id, finished_at, power, team, result, rounds, winner, reason, source) values ($1, $2, now(), $3, 'Allies', 'win', 9, 'Allies', '', 'online')", [u, `online:${id}`, p]);
    const dry = await backfillOnlineLines(pool, true);
    expect(dry).toMatchObject({ wars: 2, lines: 3 });
    expect(await loadLines(b.user.id)).toEqual([]);
    expect(await backfillOnlineLines()).toMatchObject({ wars: 2, lines: 3 });
    expect((await loadLines(b.user.id)).map((l) => l.line.power).sort()).toEqual(["A", "R"]);
    expect((await loadLines(c.user.id)).map((l) => l.line.power)).toEqual(["B"]);
    expect(await backfillOnlineLines()).toMatchObject({ wars: 0, lines: 0 });
  });

  it("device wars bring their line; a bad line is dropped and the war kept; a repeat adds a line it lacked", async () => {
    const d = await signIn(app, "lines-d@test.dev");
    const w = makeFinishedWar(war, "R", "device-1", "2026-12-22T10:00:00Z");
    expect(w.line?.power).toBe("R");
    const bare = { ...w, line: undefined };
    expect((await call("POST", "/me/profile/wars", d.accessToken, { wars: [bare, { ...w, id: "device-2", line: { ...w.line, attacks: -5 } }] })).body.added).toBe(2);
    expect(await loadLines(d.user.id)).toEqual([]);
    expect((await call("POST", "/me/profile/wars", d.accessToken, { wars: [w] })).body.added).toBe(0);
    const lines = await loadLines(d.user.id);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ source: "device", line: { power: "R" } });
  });
});
