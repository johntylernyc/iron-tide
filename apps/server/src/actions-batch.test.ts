// POST /games/:id/actions (#244): several queued moves in one request, taken exactly as that many POST /action calls.
import { beforeAll, afterAll, describe, expect, it } from "vitest";
process.env.NODE_ENV = "test";
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? "postgres://game:game@localhost:5432/game_test";
process.env.AUTH_RATE_LIMIT_PER_MIN = "1000";
const { buildApp } = await import("./index");
const { migrate, pool } = await import("./db");
const { caller, signIn } = await import("./test-helpers");

let app: Awaited<ReturnType<typeof buildApp>>;
let call: ReturnType<typeof caller>;
let ann: Awaited<ReturnType<typeof signIn>>;
let ben: Awaited<ReturnType<typeof signIn>>;
let gameId = "";

beforeAll(async () => {
  await migrate();
  await pool.query("truncate users, games, outbox, email_codes cascade");
  app = await buildApp();
  await app.ready();
  call = caller(app);
  ann = await signIn(app, "ann@batch.dev", "Ann");
  ben = await signIn(app, "ben@batch.dev", "Ben");
  const g = (await call("POST", "/lobbies", ann.accessToken, { name: "Batches", players: 2, hostGroup: 1, toggles: { research: false } })).body; // Ann: Axis, Japan first
  gameId = g.id;
  await call("POST", "/lobbies/join", ben.accessToken, { code: g.inviteCode });
});
afterAll(async () => { await app.close(); await pool.end(); });

const buy = (requestId: string) => ({ action: { type: "buy", unit: "infantry", n: 1 }, requestId });
const unbuy = (requestId: string) => ({ action: { type: "unbuy", unit: "infantry", n: 1 }, requestId });
const batch = (actions: unknown[], who = ann) => call("POST", `/games/${gameId}/actions`, who.accessToken, { actions });
const view = async () => (await call("GET", `/games/${gameId}`, ann.accessToken)).body;
const used = async (requestId: string) =>
  (await pool.query("select count(*)::int as n from action_requests where game_id = $1 and request_id = $2", [gameId, requestId])).rows[0].n as number;

describe("move batches", () => {
  it("applies every move in order, each its own version and undo step, and answers with the game after them", async () => {
    const v0 = await view();
    expect(v0.state.active).toBe("J");
    const r = await batch([buy("a1"), buy("a2"), unbuy("a3")]);
    expect(r.status).toBe(200);
    expect(r.body.applied).toBe(3);
    expect(r.body.refused).toBeUndefined();
    expect(r.body.version).toBe(v0.version + 3);
    expect(r.body.state.reserve.J).toHaveLength(v0.state.reserve.J.length + 1);
    // undo takes back one move at a time, as if they had come one by one
    const u = await call("POST", `/games/${gameId}/undo`, ann.accessToken, { requestId: "a-undo" });
    expect(u.body.state.reserve.J).toHaveLength(v0.state.reserve.J.length + 2);
  });

  it("a retry of the same batch applies nothing twice", async () => {
    const v = await view();
    const first = await batch([buy("r1"), buy("r2")]);
    expect(first.body.state.reserve.J).toHaveLength(v.state.reserve.J.length + 2);
    const again = await batch([buy("r1"), buy("r2")]);
    expect(again.status).toBe(200);
    expect(again.body.version).toBe(first.body.version);
    expect(again.body.state.reserve.J).toEqual(first.body.state.reserve.J);
    expect(await used("r1")).toBe(1);
  });

  it("a refused move stops the batch: the moves before it stay, it and the rest are not applied, and its id stays unused", async () => {
    const v = await view();
    const r = await batch([buy("x1"), { action: { type: "unbuy", unit: "battleship", n: 1 }, requestId: "x2" }, buy("x3")]);
    expect(r.status).toBe(200);
    expect(r.body.applied).toBe(1);
    expect(r.body.refused.status).toBe(422);
    expect(r.body.refused.message).toMatch(/refund/i);
    expect(r.body.state.reserve.J).toHaveLength(v.state.reserve.J.length + 1);
    expect(await used("x2")).toBe(0);
    expect(await used("x3")).toBe(0);
  });

  it("refusing the first move gives the error a lone move would", async () => {
    const r = await batch([{ action: { type: "unbuy", unit: "battleship", n: 1 }, requestId: "f1" }, buy("f2")]);
    expect(r.status).toBe(422);
    expect(await used("f2")).toBe(0);
    const notMine = await batch([buy("n1")], ben);
    expect(notMine.status).toBe(403);
  });

  it("never carries dice: battles, raids and research go one at a time", async () => {
    for (const type of ["fight", "retreat", "raid", "research"]) {
      const r = await batch([buy(`d-${type}`), { action: { type, loc: "x" }, requestId: `d2-${type}` }]);
      expect(r.status).toBe(400);
      expect(await used(`d-${type}`)).toBe(0);
    }
    expect((await batch([])).status).toBe(400);
  });
});
