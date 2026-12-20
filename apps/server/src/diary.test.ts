// The diary a tail at a time: a client that sends what it holds gets only the entries it lacks; one that doesn't (older
// builds) gets the whole diary in the state as before. Another power's private notes never leave the server.
import { beforeAll, afterAll, describe, expect, it } from "vitest";
import type { HeldDiary } from "@game/engine";
process.env.NODE_ENV = "test";
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? "postgres://game:game@localhost:5432/game_test";
process.env.AUTH_RATE_LIMIT_PER_MIN = "1000";
const { buildApp } = await import("./index");
const { migrate, pool } = await import("./db");
const { diaryFrom, diaryHeld } = await import("./games");
const { mergeDiary } = await import("@game/engine");
const { caller, signIn } = await import("./test-helpers");

let app: Awaited<ReturnType<typeof buildApp>>;
let call: ReturnType<typeof caller>;
type S = Awaited<ReturnType<typeof signIn>>;
let ann: S, ben: S;
let gameId = "";

beforeAll(async () => {
  await migrate();
  await pool.query("truncate users, games, outbox, email_codes cascade");
  app = await buildApp();
  await app.ready();
  call = caller(app);
  ann = await signIn(app, "ann@diary.dev", "Ann");
  ben = await signIn(app, "ben@diary.dev", "Ben");
  const g = (await call("POST", "/lobbies", ann.accessToken, { name: "Diary", players: 2, hostGroup: 1, toggles: { research: false } })).body; // Ann: Axis
  await call("POST", "/lobbies/join", ben.accessToken, { code: g.inviteCode });
  gameId = g.id;
});
afterAll(async () => { await app.close(); await pool.end(); });

/** A client that keeps the diary: what it holds, and the undo number it last saw. */
function client(who: S) {
  let held: HeldDiary | null = null, undos = 0;
  const have = () => (held ? held.cut + held.entries.length : 0);
  const take = (v: any) => {
    expect(v.state.diary).toBeUndefined();
    held = mergeDiary(held, v.diary);
    expect(held).not.toBeNull();
    undos = v.diary.undos;
    return v;
  };
  return {
    get: async () => take((await call("GET", `/games/${gameId}?diary=${have()}&undos=${undos}`, who.accessToken)).body),
    act: async (action: object) => take((await call("POST", `/games/${gameId}/action`, who.accessToken, { action, diary: { have: have(), undos } })).body),
    undo: async () => take((await call("POST", `/games/${gameId}/undo`, who.accessToken, { diary: { have: have(), undos } })).body),
    diary: () => held!.entries,
  };
}
const full = async (who: S) => (await call("GET", `/games/${gameId}`, who.accessToken)).body.state.diary as any[];

describe("the diary tail", () => {
  it("without a claim the state carries the whole diary, as before", async () => {
    const v = (await call("GET", `/games/${gameId}`, ann.accessToken)).body;
    expect(Array.isArray(v.state.diary)).toBe(true);
    expect(v.diary).toBeUndefined();
  });
  it("sends only new entries, and the copy matches through moves and undos, for the mover and a watcher", async () => {
    const a = client(ann), b = client(ben);
    const first = await a.get();
    expect(first.diary.from).toBe(0);
    await b.get();
    const buy = { type: "buy", unit: "infantry", n: 1 };
    const moved = await a.act(buy);
    expect(moved.diary.from).toBeGreaterThan(0); // only what was new
    expect(a.diary()).toEqual(await full(ann));
    await a.act(buy);
    await a.undo();
    expect(a.diary()).toEqual(await full(ann));
    // the watcher missed all of that, then the mover moved again: the entries the undo took back are sent again
    await a.act({ type: "buy", unit: "artillery", n: 1 });
    await b.get();
    expect(b.diary()).toEqual(await full(ben));
    // and a move that ends the purchase phase
    await a.act({ type: "endPhase" });
    await b.get();
    expect(b.diary()).toEqual(await full(ben));
    expect(a.diary()).toEqual(await full(ann));
  });
  it("entries an undo took back are sent again, even when the diary is as long as before", async () => {
    // a fresh game in Ann's purchase phase
    const g = (await call("POST", "/lobbies", ann.accessToken, { name: "Undo diary", players: 2, hostGroup: 1, toggles: { research: false } })).body;
    await call("POST", "/lobbies/join", ben.accessToken, { code: g.inviteCode });
    const prevId = gameId; gameId = g.id;
    const a = client(ann), b = client(ben);
    await a.get(); await b.get();
    const note = (text: string) => ({ round: 1, power: "J", kind: "move", text });
    const setDiary = async (extra: object[]) => {
      const { rows: [r] } = await pool.query("select state from games where id = $1", [gameId]);
      const base = (r.state.diary as object[]).filter((e: any) => !/^branch/.test(e.text));
      await pool.query("update games set state = jsonb_set(state, '{diary}', $2::jsonb), version = version + 1 where id = $1", [gameId, JSON.stringify([...base, ...extra])]);
    };
    // an undo step taken before a move that wrote three entries; the watcher sees that move
    const { rows: [r0] } = await pool.query("select state - 'chat' as s from games where id = $1", [gameId]);
    await pool.query("insert into game_undo (game_id, step, state) values ($1, 1, $2)", [gameId, r0.s]);
    await setDiary([note("branch A1"), note("branch A2"), note("branch A3")]);
    await b.get();
    expect(b.diary().slice(-3).map((e: any) => e.text)).toEqual(["branch A1", "branch A2", "branch A3"]);
    // the mover undoes it and makes another move that writes three different entries: same length as before
    const undone = await a.undo();
    expect(undone.diary.from).toBeLessThan(undone.diary.total + 3);
    await setDiary([note("branch B1"), note("branch B2"), note("branch B3")]);
    const v = await b.get();
    expect(v.diary.from).toBe(v.diary.total - 3); // from where the undo went back, not from what the watcher held
    expect(b.diary().slice(-3).map((e: any) => e.text)).toEqual(["branch B1", "branch B2", "branch B3"]);
    expect(b.diary()).toEqual(await full(ben));
    gameId = prevId;
  });
  it("a claim the log can't check gets everything", () => {
    const log = Array.from({ length: 50 }, (_, i) => ({ n: i + 11, low: 100 }));
    expect(diaryFrom(log, { have: 120, undos: 5 })).toBe(0); // undos 6..10 are gone from the log
    expect(diaryFrom(log, { have: 120, undos: 10 })).toBe(100);
    expect(diaryFrom(log, { have: 120, undos: 60 })).toBe(120);
    expect(diaryFrom([], { have: 7, undos: 0 })).toBe(7);
    expect(diaryHeld(undefined, undefined)).toBeNull();
    expect(diaryHeld("x", 0)).toBeNull();
    expect(diaryHeld("12", "3")).toEqual({ have: 12, undos: 3 });
  });
  it("another power's private notes keep their place but not their text", async () => {
    const { rows: [g] } = await pool.query("select state from games where id = $1", [gameId]);
    const diary = [...(g.state.diary ?? []), { round: 1, power: "R", kind: "research", text: "Soviet secret roll", only: "R" }, { round: 1, power: "J", kind: "research", text: "Japan's own roll", only: "J" }];
    await pool.query("update games set state = jsonb_set(state, '{diary}', $2::jsonb), version = version + 1 where id = $1", [gameId, JSON.stringify(diary)]);
    const annSees = await full(ann), benSees = await full(ben);
    expect(annSees).toHaveLength(diary.length);
    expect(JSON.stringify(annSees)).not.toContain("Soviet secret roll");
    expect(JSON.stringify(annSees)).toContain("Japan's own roll"); // Ann plays Japan
    expect(JSON.stringify(benSees)).toContain("Soviet secret roll"); // Ben plays the USSR
    expect(JSON.stringify(benSees)).not.toContain("Japan's own roll");
  });
});
