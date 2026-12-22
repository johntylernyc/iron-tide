// Hosting-cost changes: undo steps in their own table, pushes and emails after commit, compressed replies, fewer
// session writes, request ids pruned, cache headers for the web app.
import { beforeAll, afterAll, describe, expect, it } from "vitest";
process.env.NODE_ENV = "test";
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? "postgres://game:game@localhost:5432/game_test";
process.env.AUTH_RATE_LIMIT_PER_MIN = "1000";
const { buildApp, webCacheHeaders } = await import("./index");
const { migrate, pool } = await import("./db");
const { MIGRATIONS } = await import("./migrations");
const { pruneActionRequests, startGame, withGame } = await import("./games");
const { settled } = await import("./background");
const { APP_HEADERS, caller, signIn } = await import("./test-helpers");

let app: Awaited<ReturnType<typeof buildApp>>;
let call: ReturnType<typeof caller>;
type S = Awaited<ReturnType<typeof signIn>>;
let ann: S, ben: S;

beforeAll(async () => {
  await migrate();
  await pool.query("truncate users, games, outbox, email_codes cascade");
  app = await buildApp();
  await app.ready();
  call = caller(app);
  ann = await signIn(app, "ann@cost.dev", "Ann");
  ben = await signIn(app, "ben@cost.dev", "Ben");
});
afterAll(async () => { await app.close(); await pool.end(); });

/** Ann holds the Axis (Japan moves first, in purchase), Ben the Allies. */
async function game() {
  const g = (await call("POST", "/lobbies", ann.accessToken, { name: "Costs", players: 2, hostGroup: 1, toggles: { research: false } })).body;
  await call("POST", "/lobbies/join", ben.accessToken, { code: g.inviteCode });
  return g.id as string;
}
const buy = (id: string) => call("POST", `/games/${id}/action`, ann.accessToken, { action: { type: "buy", unit: "infantry", n: 1 } });
const steps = async (id: string) => (await pool.query("select count(*)::int as n from game_undo where game_id = $1", [id])).rows[0].n as number;

describe("undo steps", () => {
  it("are one row each, undone newest first, without chat", async () => {
    const id = await game();
    const start = (await call("GET", `/games/${id}`, ann.accessToken)).body;
    expect(start.canUndo).toBe(false);
    for (let i = 0; i < 3; i++) { const r = await buy(id); expect(r.status).toBe(200); expect(r.body.state.reserve.J.length).toBe(start.state.reserve.J.length + i + 1); }
    expect(await steps(id)).toBe(3);
    const { rows } = await pool.query("select state from game_undo where game_id = $1", [id]);
    expect(rows.every((r) => !("chat" in r.state))).toBe(true);
    // the old column is no longer written
    expect((await pool.query("select history from games where id = $1", [id])).rows[0].history).toEqual([]);
    let v = (await call("GET", `/games/${id}`, ann.accessToken)).body;
    expect(v.canUndo).toBe(true);
    for (let i = 0; i < 3; i++) { const r = await call("POST", `/games/${id}/undo`, ann.accessToken); expect(r.status).toBe(200); v = r.body; }
    expect(v.canUndo).toBe(false);
    expect(v.state.reserve.J).toEqual(start.state.reserve.J);
    expect(v.state.credits.J).toBe(start.state.credits.J);
    expect(await steps(id)).toBe(0);
    expect((await call("POST", `/games/${id}/undo`, ann.accessToken)).status).toBe(409);
  });
  it("keep the last 61", async () => {
    const id = await game();
    const { rows: [g] } = await pool.query("select state from games where id = $1", [id]);
    for (let i = 1; i <= 61; i++) await pool.query("insert into game_undo (game_id, step, state) values ($1, $2, $3)", [id, i, g.state]);
    expect((await buy(id)).status).toBe(200);
    const { rows } = await pool.query("select min(step)::int as lo, max(step)::int as hi, count(*)::int as n from game_undo where game_id = $1", [id]);
    expect(rows[0]).toEqual({ lo: 2, hi: 62, n: 61 });
  });
  it("are cleared when the turn passes", async () => {
    const id = await game();
    await buy(id);
    expect(await steps(id)).toBe(1);
    let v = (await call("GET", `/games/${id}`, ann.accessToken)).body;
    const act = async (action: object) => call("POST", `/games/${id}/action`, ann.accessToken, { action });
    for (let i = 0; i < 12 && v.state.active === "J"; i++) {
      // R042-03: deploy can't end while the bought infantry can still be placed, so it is placed at a held factory first
      if (v.state.phase === "deploy" && v.state.reserve.J.length) {
        for (const at of v.state.heldHubs) { const r = await act({ type: "deploy", unit: "infantry", at }); if (r.status === 200) { v = r.body; break; } }
        expect(v.state.reserve.J.length).toBe(0);
        continue;
      }
      const r = await act({ type: "endPhase" });
      expect(r.status).toBe(200);
      v = r.body;
    }
    expect(v.state.active).not.toBe("J");
    expect(await steps(id)).toBe(0);
    expect(v.canUndo).toBe(false);
  });
  it("carry over from games.history in migration 14, without chat", async () => {
    const id = await game();
    const { rows: [g] } = await pool.query("select state from games where id = $1", [id]);
    const snap = { ...g.state, chat: [{ id: 1, from: "J", channel: "all", text: "hello", at: 0 }] };
    await pool.query("update games set history = $2 where id = $1", [id, JSON.stringify([snap, snap])]);
    const insert = /insert into game_undo[\s\S]*?;/.exec(MIGRATIONS.find((m) => m.id === 14)!.sql)![0];
    await pool.query(insert);
    const { rows } = await pool.query("select step, state from game_undo where game_id = $1 order by step", [id]);
    expect(rows.map((r) => r.step)).toEqual([1, 2]);
    expect(rows.every((r) => !("chat" in r.state))).toBe(true);
    expect((await call("GET", `/games/${id}`, ann.accessToken)).body.canUndo).toBe(true);
  });
});

describe("turn notifications", () => {
  it("go out only after the move commits", async () => {
    await settled();
    const lobby = (await call("POST", "/lobbies", ann.accessToken, { name: "Rolled back", players: 2, hostGroup: 1 })).body;
    await call("POST", "/lobbies/join", ben.accessToken, { code: lobby.inviteCode }); // starts the game: mails go out
    await settled();
    const before = (await pool.query("select count(*)::int as n from outbox")).rows[0].n;
    // a start that rolls back sends nothing
    await pool.query("update games set status = 'lobby', state = null where id = $1", [lobby.id]);
    await expect(withGame(lobby.id, async (db, g, seats) => { await startGame(db, g, seats, null); throw new Error("abort"); })).rejects.toThrow("abort");
    await settled();
    expect((await pool.query("select count(*)::int as n from outbox")).rows[0].n).toBe(before);
    // and one that commits does
    await withGame(lobby.id, async (db, g, seats) => { await startGame(db, g, seats, null); });
    await settled();
    expect((await pool.query("select count(*)::int as n from outbox")).rows[0].n).toBeGreaterThan(before);
  });
});

describe("compression", () => {
  it("sends a game view as brotli and small replies as they are", async () => {
    const id = await game();
    const auth = { authorization: `Bearer ${ann.accessToken}` };
    const big = await app.inject({ method: "GET", url: `/games/${id}`, headers: { ...APP_HEADERS, ...auth, "accept-encoding": "br, gzip" } });
    expect(big.statusCode).toBe(200);
    expect(big.headers["content-encoding"]).toBe("br");
    const plain = await app.inject({ method: "GET", url: `/games/${id}`, headers: { ...APP_HEADERS, ...auth } });
    expect(big.rawPayload.length).toBeLessThan(plain.rawPayload.length / 4);
    const small = await app.inject({ method: "GET", url: "/health", headers: { "accept-encoding": "br, gzip" } });
    expect(small.headers["content-encoding"]).toBeUndefined();
  });
});

describe("sessions", () => {
  it("write last_used_at at most every five minutes", async () => {
    const used = async () => (await pool.query("select last_used_at from sessions where user_id = $1 order by last_used_at desc limit 1", [ann.user.id])).rows[0].last_used_at as Date;
    await pool.query("update sessions set last_used_at = now() - interval '1 minute' where user_id = $1", [ann.user.id]);
    const a = await used();
    expect((await call("GET", "/me", ann.accessToken)).status).toBe(200);
    expect((await used()).getTime()).toBe(a.getTime());
    await pool.query("update sessions set last_used_at = now() - interval '10 minutes' where user_id = $1", [ann.user.id]);
    expect((await call("GET", "/me", ann.accessToken)).status).toBe(200);
    expect(Date.now() - (await used()).getTime()).toBeLessThan(60_000);
  });
});

describe("request ids", () => {
  it("are pruned after two days", async () => {
    const id = await game();
    await pool.query("insert into action_requests (game_id, request_id, created_at) values ($1, 'old', now() - interval '3 days'), ($1, 'new', now())", [id]);
    expect(await pruneActionRequests()).toBeGreaterThanOrEqual(1);
    const { rows } = await pool.query("select request_id from action_requests where game_id = $1", [id]);
    expect(rows.map((r) => r.request_id)).toEqual(["new"]);
  });
});

describe("loss orders (#216)", () => {
  it("refuses a place that doesn't exist, so a sent __proto__ never reaches the server's objects", async () => {
    const id = await game();
    let v = (await call("GET", `/games/${id}`, ann.accessToken)).body;
    for (let i = 0; i < 4 && v.state.phase !== "combat_move"; i++) v = (await call("POST", `/games/${id}/action`, ann.accessToken, { action: { type: "endPhase" } })).body;
    expect(v.state.phase).toBe("combat_move");
    const r = await call("POST", `/games/${id}/action`, ann.accessToken, { action: { type: "lossOrder", loc: "__proto__", from: "manchuria", order: ["infantry"] } });
    expect(r.status).toBe(422);
    expect(r.body.error).toBe("Unknown location");
    expect(({} as any).manchuria).toBeUndefined();
  });
});

describe("web cache headers", () => {
  it("keep hashed assets for good and check index.html every load", () => {
    const set = (p: string) => { const h: Record<string, string> = {}; webCacheHeaders({ header: (k, v) => { h[k] = v; } }, p); return h["cache-control"]; };
    expect(set("/app/web/assets/index-abc123.js")).toBe("public, max-age=31536000, immutable");
    expect(set("/app/web/index.html")).toBe("no-cache");
    expect(set("/app/web/models/tank.glb")).toBeUndefined(); // the one-hour default
  });
});
