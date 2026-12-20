// Cancel one planned order online (#225): the server replays the turn's other actions, like the local games do.
import { beforeAll, afterAll, describe, expect, it } from "vitest";
import { hostileAt, moveTargets, powerTeam, type Action, type GameState } from "@game/engine";
process.env.NODE_ENV = "test";
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? "postgres://game:game@localhost:5432/game_test";
process.env.AUTH_RATE_LIMIT_PER_MIN = "1000";
const { buildApp } = await import("./index");
const { migrate, pool } = await import("./db");
const { caller, signIn } = await import("./test-helpers");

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
  ann = await signIn(app, "ann@cancel.dev", "Ann");
  ben = await signIn(app, "ben@cancel.dev", "Ben");
});
afterAll(async () => { await app.close(); await pool.end(); });

const view = async (id: string, who: S = ann) => (await call("GET", `/games/${id}`, who.accessToken)).body;
const act = (id: string, action: Action) => call("POST", `/games/${id}/action`, ann.accessToken, { action });
const cancel = (id: string, body: object, who: S = ann) => call("POST", `/games/${id}/cancel`, who.accessToken, body);

/** Two quiet moves (no enemies where they go, no transport) Japan can make at the start of its attack moves, from different places. */
function twoMoves(s: GameState): Action[] {
  const out: Action[] = [], used = new Set<string>();
  for (const u of s.units) {
    if (out.length === 2) break;
    if (u.owner !== s.active || u.type === "transport" || u.loadedOn || used.has(u.loc)) continue;
    const to = [...moveTargets(s, u).keys()].find((t) => !hostileAt(s, t, powerTeam(s.active)).length && (s.owners[t] === undefined || s.owners[t] === s.active));
    if (!to) continue;
    used.add(u.loc);
    out.push({ type: "move", unitIds: [u.id], to });
  }
  return out;
}

/** Ann (Japan) in attack moves, with two orders made. */
async function game() {
  const g = (await call("POST", "/lobbies", ann.accessToken, { name: "Cancel", players: 2, hostGroup: 1, toggles: { research: false } })).body;
  await call("POST", "/lobbies/join", ben.accessToken, { code: g.inviteCode });
  const id = g.id as string;
  while ((await view(id)).state.phase !== "combat_move") expect((await act(id, { type: "endPhase" })).status).toBe(200);
  const moves = twoMoves((await view(id)).state);
  expect(moves).toHaveLength(2);
  for (const m of moves) expect((await act(id, m)).status).toBe(200);
  return { id, moves: moves as Extract<Action, { type: "move" }>[] };
}
const where = (s: GameState, unitId: string) => s.units.find((u) => u.id === unitId)!.loc;

describe("cancel a planned order online", () => {
  it("the view lists this phase's orders, and cancelling the first keeps the second", async () => {
    const { id, moves } = await game();
    const before = await view(id);
    expect(before.orders.map((o: { act: Action }) => o.act)).toEqual(moves);
    const r = await cancel(id, { index: before.orders[0].index });
    expect(r.status).toBe(200);
    expect(r.body.dropped).toEqual([]);
    expect(where(r.body.state, moves[0]!.unitIds[0]!)).not.toBe(moves[0]!.to);
    expect(where(r.body.state, moves[1]!.unitIds[0]!)).toBe(moves[1]!.to);
    expect(r.body.orders.map((o: { act: Action }) => o.act)).toEqual([moves[1]]);
    // Undo still works on what's left: it takes back the second order.
    expect((await call("POST", `/games/${id}/undo`, ann.accessToken)).status).toBe(200);
    expect((await view(id)).orders).toEqual([]);
  });

  it("cancels several orders at once", async () => {
    const { id } = await game();
    const r = await cancel(id, { indices: (await view(id)).orders.map((o: { index: number }) => o.index) });
    expect(r.status).toBe(200);
    expect(r.body.orders).toEqual([]);
  });

  it("only the player whose turn it is gets the orders or may cancel", async () => {
    const { id } = await game();
    expect((await view(id, ben)).orders).toBeUndefined();
    expect((await cancel(id, { index: (await view(id)).orders[0].index }, ben)).status).toBe(403);
  });

  it("a retry with the same requestId cancels once", async () => {
    const { id } = await game();
    const index = (await view(id)).orders[0].index;
    const first = await cancel(id, { index, requestId: "c-1" });
    expect(first.status).toBe(200);
    const retry = await cancel(id, { index, requestId: "c-1" });
    expect(retry.status).toBe(200);
    expect(retry.body.version).toBe(first.body.version);
    expect(retry.body.orders).toHaveLength(1);
  });

  it("refuses an index that isn't an order, and a missing one", async () => {
    const { id } = await game();
    expect((await cancel(id, { index: 0 })).status).toBe(409); // the step that left purchase: not an order
    expect((await cancel(id, { index: 40 })).status).toBe(409);
    expect((await cancel(id, {})).status).toBe(400);
  });

  it("a turn begun before the update (steps without their action) falls back to Undo", async () => {
    const { id } = await game();
    const index = (await view(id)).orders[0].index;
    await pool.query("update game_undo set act = null where game_id = $1", [id]);
    expect((await view(id)).orders).toEqual([]);
    expect((await cancel(id, { index })).status).toBe(409);
  });
});
