// #244: making moves feel instant must never let a player take back the dice. A battle is rolled and saved by the server
// before anyone sees it; reloading the game, sending the same request again (a reconnect after a force-quit) or undoing
// can't change it, and a batch of moves can't carry it.
import { beforeAll, afterAll, describe, expect, it } from "vitest";
process.env.NODE_ENV = "test";
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? "postgres://game:game@localhost:5432/game_test";
process.env.AUTH_RATE_LIMIT_PER_MIN = "1000";
const { buildApp } = await import("./index");
const { migrate, pool } = await import("./db");
const { caller, signIn } = await import("./test-helpers");
const { newGame, apply, botAction, pendingBattles } = await import("@game/engine");

let app: Awaited<ReturnType<typeof buildApp>>;
let call: ReturnType<typeof caller>;
let ann: Awaited<ReturnType<typeof signIn>>;
let gameId = "";
let battle = "";

beforeAll(async () => {
  await migrate();
  await pool.query("truncate users, games, outbox, email_codes cascade");
  app = await buildApp();
  await app.ready();
  call = caller(app);
  ann = await signIn(app, "ann@dice.dev", "Ann");
  const ben = await signIn(app, "ben@dice.dev", "Ben");
  const g = (await call("POST", "/lobbies", ann.accessToken, { name: "Dice", players: 2, hostGroup: 1, toggles: { research: false } })).body; // Ann: Axis, Japan first
  gameId = g.id;
  await call("POST", "/lobbies/join", ben.accessToken, { code: g.inviteCode });
  // Japan's bot plan up to its first battle, played locally, then handed to the server as the game's state
  let s = newGame(7, { research: false });
  for (let i = 0; i < 200 && !(s.active === "J" && s.phase === "combat" && pendingBattles(s).length); i++) s = apply(s, botAction(s));
  expect(s.phase).toBe("combat");
  battle = pendingBattles(s)[0]!;
  await pool.query("update games set state=$2 where id=$1", [gameId, JSON.stringify(s)]);
});
afterAll(async () => { await app.close(); await pool.end(); });

const view = async () => (await call("GET", `/games/${gameId}`, ann.accessToken)).body;
const fight = () => call("POST", `/games/${gameId}/action`, ann.accessToken, { action: { type: "fight", loc: battle, mode: "all" }, requestId: "fight-1" });

describe("dice can't be taken back", () => {
  it("a battle's result is saved before it is shown, and a reload, a resend or an undo leaves it as it was", async () => {
    const first = await fight();
    expect(first.status).toBe(200);
    const result = first.body.state.lastReport;
    expect(result?.loc).toBe(battle);
    const units = JSON.stringify(first.body.state.units);

    // the app was force-quit with the answer on the wire: on reopening it loads the game and sends its queue again
    const reopened = await view();
    expect(reopened.version).toBe(first.body.version);
    expect(reopened.state.lastReport).toEqual(result);
    const resent = await fight();
    expect(resent.status).toBe(200);
    expect(resent.body.version).toBe(first.body.version); // the same request id: nothing rolled again
    expect(JSON.stringify(resent.body.state.units)).toBe(units);

    // undo reaches back only to the last move that can't be taken back: the battle
    expect(reopened.canUndo).toBe(false);
    await call("POST", `/games/${gameId}/undo`, ann.accessToken, { requestId: "undo-1" });
    expect(JSON.stringify((await view()).state.units)).toBe(units);
  });

  it("a fresh request for a battle already fought doesn't roll it again", async () => {
    const before = await view();
    const again = await call("POST", `/games/${gameId}/action`, ann.accessToken, { action: { type: "fight", loc: battle, mode: "all" }, requestId: "fight-2" });
    expect(again.status).not.toBe(200);
    expect(JSON.stringify((await view()).state.units)).toBe(JSON.stringify(before.state.units));
  });

  it("a batch of moves can't carry dice", async () => {
    const r = await call("POST", `/games/${gameId}/actions`, ann.accessToken, { actions: [{ action: { type: "fight", loc: battle, mode: "all" }, requestId: "fight-3" }] });
    expect(r.status).toBe(400);
  });
});
