// Drives the iOS bridge (the same code the app runs in JavaScriptCore) through an online game on our server: the app
// hands it the server's view of the game, the bridge plays moves locally where no dice are needed, queues every move for
// the app to send, and takes the server's state when the queue is empty.
import { afterEach, describe, expect, it, vi } from "vitest";
import { apply, botDefenderDive, cancelOrder, hostileAt, moveTargets, newGame, plannedOrders, powerTeam, POWERS, type Action, type GameState, type PowerId } from "@game/engine";
import { beforeEach } from "vitest";
import { stateDigest } from "@game/scenarios";
import { dispatch } from "../../../packages/bridge/src/bridge";

const send = (e: object) => JSON.parse(dispatch(JSON.stringify(e)));
const seats = (mine: PowerId[]) => POWERS.map((p) => ({ power: p, kind: "human", userName: mine.includes(p) ? "Me" : "Rival", handle: mine.includes(p) ? "me_1" : "rival_2", userId: mine.includes(p) ? "u-me" : "u-rival", cpuFill: false }));
const viewOf = (state: GameState, mine: PowerId[], version = 1, extra: object = {}) => ({
  id: "g-1", name: "Test war", status: "active", version, winner: null, deadline: new Date(Date.now() + 86_400_000).toISOString(),
  mine, canUndo: false, config: { turnHours: 24, groups: [["J", "G"], ["B", "A", "R"]] }, seats: seats(mine), state, ...extra,
});
const next = () => { let r = send({ kind: "endPhase" }); if (r.game.panel.advanceAsk) r = send({ kind: "advanceConfirm" }); return r; };

describe("online game on the server, through the bridge", () => {
  const start = newGame(7, { research: false });
  beforeEach(() => { send({ kind: "quit" }); });

  it("opens the server's game: my powers are mine, the rest are played elsewhere, nothing is saved locally", () => {
    const v = send({ kind: "serverView", view: viewOf(start, ["J", "G"]) });
    expect(v.save).toBeUndefined();
    const o = v.game.online;
    expect(o.gameId).toBe("g-1");
    expect(o.holdsTurn).toBe(true);
    expect(v.game.header.active).toBe("J");
    expect(v.game.controllers).toMatchObject({ J: "human", G: "human", B: "remote", A: "remote", R: "remote" });
    expect(v.game.header.bot).toBe(false);
    expect(o.deadline).toBeGreaterThan(Date.now());
    expect(v.game.chat.note).toBeNull();
    expect(v.game.chat.canSend).toBe(true);
    expect(v.game.chat.players).toEqual([{ power: "B", alias: "Rival" }]);
  });

  it("passes the grace period and your timeouts on to the app (the three strike rule)", () => {
    expect(send({ kind: "serverView", view: viewOf(start, ["J", "G"]) }).game.online).toMatchObject({ grace: false, timeouts: 0, maxGrace: 2 }); // an older server
    const o = send({ kind: "serverView", view: viewOf(start, ["J", "G"], 2, { grace: true, timeouts: 1, maxGrace: 2 }) }).game.online;
    expect(o).toMatchObject({ grace: true, timeouts: 1, maxGrace: 2 });
  });

  it("plays a move at once and queues it; the server's answer is taken when nothing is left to send", () => {
    send({ kind: "serverView", view: viewOf(start, ["J", "G"]) });
    expect(start.phase).toBe("purchase");
    let v = send({ kind: "buy", unit: "infantry" });
    expect(v.game.online.outbox).toHaveLength(1);
    expect(JSON.parse(v.game.online.outbox[0].action)).toEqual({ type: "buy", unit: "infantry", n: 1 });
    expect(v.game.online.sending).toBe(true);
    v = next();
    expect(v.game.header.phase).toBe("combat_move");
    expect(v.game.online.outbox.map((x: any) => x.seq)).toEqual([1, 2]);
    const requestIds = v.game.online.outbox.map((x: any) => x.requestId);
    expect(new Set(requestIds).size).toBe(2);

    // the server answers the first move only: the later one stays on screen
    const s1 = apply(start, { type: "buy", unit: "infantry", n: 1 });
    v = send({ kind: "serverView", view: viewOf(s1, ["J", "G"], 2), ack: 1 });
    expect(v.game.online.outbox).toHaveLength(1);
    expect(v.game.header.phase).toBe("combat_move");
    // then the second: now the server's state is shown
    const s2 = apply(s1, { type: "endPhase" });
    v = send({ kind: "serverView", view: viewOf(s2, ["J", "G"], 3, { canUndo: true }), ack: 2 });
    expect(v.game.online.outbox).toHaveLength(0);
    expect(v.game.online.version).toBe(3);
    expect(v.game.header.canUndo).toBe(true);

    // undo is the server's: it is queued, not done here
    v = send({ kind: "undo" });
    expect(v.game.online.outbox[0]).toMatchObject({ kind: "undo", action: null });
    expect(v.game.header.canUndo).toBe(false);
  });

  it("leaves dice to the server and waits for it", () => {
    const g = newGame(7, { research: true });
    expect(g.phase).toBe("research");
    send({ kind: "serverView", view: viewOf(g, ["J", "G"]) });
    let v = send({ kind: "research", attempts: 1 });
    expect(v.game.online.outbox).toHaveLength(1);
    expect(v.game.header.phase).toBe("research"); // not rolled here
    v = send({ kind: "endPhase" });
    expect(v.game.online.outbox).toHaveLength(1);
    expect(v.toast).toMatch(/Waiting for the server/);
  });

  it("shows the research dice when the server's answer brings them, once (#290)", () => {
    const g = newGame(7, { research: true });
    send({ kind: "serverView", view: viewOf(g, ["J", "G"]) });
    let v = send({ kind: "research", attempts: 2 });
    expect(v.game.panel.researchResult).toBeUndefined(); // not rolled here, and nothing stale is shown
    const rolled = apply(g, { type: "research", attempts: 2 });
    expect(rolled.lastResearch?.power).toBe("J");
    v = send({ kind: "serverView", view: viewOf(rolled, ["J", "G"], 2), ack: 1 });
    expect(v.game.panel.researchResult).toMatchObject({ power: "J", cost: rolled.lastResearch!.cost });
    expect(v.game.panel.researchResult.attempts).toHaveLength(2);
    v = send({ kind: "closeResearch" });
    expect(v.game.panel.researchResult).toBeUndefined();
    // a later answer with the same result (a poll, a chat) doesn't open it again
    v = send({ kind: "serverView", view: viewOf(rolled, ["J", "G"], 3), ack: 1 });
    expect(v.game.panel.researchResult).toBeUndefined();
  });

  it("doesn't show research rolled before the game was opened", () => {
    const rolled = apply(newGame(7, { research: true }), { type: "research", attempts: 1 });
    const v = send({ kind: "serverView", view: viewOf(rolled, ["J", "G"]) });
    expect(v.game.panel.researchResult).toBeUndefined();
  });

  it("only watches while another player holds the turn, but can still talk", () => {
    let v = send({ kind: "serverView", view: viewOf(start, ["B", "A", "R"]) });
    expect(v.game.online.holdsTurn).toBe(false);
    expect(v.game.online.waitingFor).toEqual({ player: "Rival (@rival_2)", power: "Japan" });
    v = send({ kind: "endPhase" });
    expect(v.game.online.outbox).toHaveLength(0);
    v = send({ kind: "chatSend", text: "good luck", channel: "all" });
    expect(v.game.online.outbox).toHaveLength(1);
    expect(JSON.parse(v.game.online.outbox[0].action)).toMatchObject({ type: "chat", from: "B", text: "good luck" });
  });

  it("drops the queue when the server refuses a move", () => {
    send({ kind: "serverView", view: viewOf(start, ["J", "G"]) });
    next();
    const v = send({ kind: "serverFailed", message: "The game has moved on; refreshing" });
    expect(v.game.online.outbox).toHaveLength(0);
    expect(v.toast).toMatch(/moved on/);
  });

  it("a cancel waits while moves are still on their way (the server's indices would be stale)", () => {
    send({ kind: "serverView", view: viewOf(start, ["J", "G"]) });
    send({ kind: "buy", unit: "infantry" });
    const v = send({ kind: "cancelOrder", index: 0 });
    expect(v.toast).toMatch(/Waiting for the server/);
    expect(v.game.online.outbox.map((x: any) => x.kind)).toEqual(["action"]);
  });
});

describe("solo wars for gameplay sharing", () => {
  it("records the seed, settings and every move, and hands over a replayable record when the war ends", () => {
    const controllers = Object.fromEntries(POWERS.map((p) => [p, "bot"]));
    let v = send({ kind: "newGame", seed: 99, controllers, toggles: { research: false, turn_limit: 1 } });
    const saved = JSON.parse(v.save);
    expect(saved.rec).toMatchObject({ seed: 99, ok: true, log: [] });
    let guard = 0;
    while (!v.game.header.winner && guard++ < 5000) v = send({ kind: "botStep" });
    expect(v.game.header.winner).toBeTruthy();
    const t = JSON.parse(v.telemetry);
    expect(t).toBeTruthy();
    expect(t.actions.length).toBeGreaterThan(10);
    expect(t.actions.some((a: any) => a.type === "chat")).toBe(false);
    // the record replays to the reported position (the server does the same check)
    let g = newGame(99, { research: false, turn_limit: 1 });
    for (const a of t.actions) g = botDefenderDive(apply(g, a), a, () => true);
    expect(stateDigest({ ...g, chat: undefined } as GameState)).toBe(t.finalDigest);
  });
});

describe("online advances through the bridge: a double tap moves on once", () => {
  const start = newGame(7, { research: false });
  let now = 1_000_000;
  beforeEach(() => { send({ kind: "quit" }); now = 1_000_000; vi.spyOn(Date, "now").mockImplementation(() => now); });
  afterEach(() => { vi.restoreAllMocks(); });
  const advances = (v: any) => v.game.online.outbox.filter((x: any) => x.action && JSON.parse(x.action).type === "endPhase");

  it("a second tap within the gap (now on the next phase's button) is ignored; the advance carries expect", () => {
    send({ kind: "serverView", view: viewOf(start, ["J", "G"]) });
    send({ kind: "buy", unit: "infantry" });
    let v = send({ kind: "endPhase" });
    expect(v.game.header.phase).toBe("combat_move");
    expect(v.game.online.advancing).toBe(true);
    expect(v.game.online.advanceWait).toBeGreaterThan(0);
    now += 50;
    v = send({ kind: "endPhase" });                 // "Go to combat", where "Done buying" was
    expect(v.game.panel.advanceAsk).toBeFalsy();    // not even the "move on without moving?" question
    v = send({ kind: "advanceConfirm" });
    expect(v.game.header.phase).toBe("combat_move");
    expect(advances(v)).toHaveLength(1);
    expect(JSON.parse(advances(v)[0].expect)).toEqual({ phase: "purchase", round: 1, active: "J" });
    expect(v.game.online.outbox[0].expect).toBeNull(); // the buy carries none
  });

  it("the iOS unit test's sequence: research, double tap, then three buys (OnlineTests.testBridgeQueuesOneAdvanceForADoubleTap)", () => {
    send({ kind: "serverView", view: viewOf(newGame(7), ["J", "G"]) });
    for (const kind of ["endPhase", "advanceConfirm", "endPhase", "advanceConfirm"]) send({ kind });
    let v: any;
    for (let i = 0; i < 3; i++) v = send({ kind: "buy", unit: "infantry" });
    expect(v.game.header.phase).toBe("purchase");
    expect(advances(v)).toHaveLength(1);
    expect(JSON.parse(advances(v)[0].expect).phase).toBe("research");
    expect(v.game.online.outbox.filter((x: any) => JSON.parse(x.action).type === "buy")).toHaveLength(3);
  });

  it("gives the app the offline words for what is queued (undo, moves, nothing)", () => {
    let v = send({ kind: "serverView", view: viewOf(start, ["J", "G"]) });
    expect(v.game.online.offline.body).toMatch(/^Nothing is waiting to be sent/);
    v = send({ kind: "buy", unit: "infantry" });
    expect(v.game.online.offline.body).toMatch(/^Your move may not have reached the server/);
    v = send({ kind: "buy", unit: "infantry" });
    expect(v.game.online.offline.body).toMatch(/^Your last 2 orders may not have reached/);
    // the server takes both; then the player undoes
    const s2 = apply(apply(start, { type: "buy", unit: "infantry", n: 1 }), { type: "buy", unit: "infantry", n: 1 });
    send({ kind: "serverView", view: viewOf(s2, ["J", "G"], 3, { canUndo: true }), ack: 2 });
    v = send({ kind: "undo" });
    expect(v.game.online.outbox[0].kind).toBe("undo");
    expect(v.game.online.offline).toEqual({ title: "You're offline.", body: "Your undo may not have reached the server. Retry sends it again; it is undone only once." });
  });

  it("the iOS unit test's sequence: a chat message queued with no seats listed (OnlineTests.testOfflineWordsFollowTheQueue)", () => {
    send({ kind: "serverView", view: { ...viewOf(newGame(7), ["J", "G"]), seats: [] } });
    const v = send({ kind: "chatSend", text: "hello", channel: "all" });
    expect(v.game.online.offline.body).toMatch(/^Your message may not have reached the server/);
  });

  it("repeat buys are never held back", () => {
    send({ kind: "serverView", view: viewOf(start, ["J", "G"]) });
    let v: any;
    for (let i = 0; i < 3; i++) v = send({ kind: "buy", unit: "infantry" });
    expect(v.game.online.outbox).toHaveLength(3);
    expect(new Set(v.game.online.outbox.map((x: any) => x.requestId)).size).toBe(3);
    expect(v.game.online.advancing).toBe(false);
  });

  it("the answer and the gap reopen advances; a server that never answers stops blocking after the timeout", () => {
    send({ kind: "serverView", view: viewOf(start, ["J", "G"]) });
    send({ kind: "buy", unit: "infantry" });
    next();
    // the server answers both moves after 100 ms: still inside the gap
    const s2 = apply(apply(start, { type: "buy", unit: "infantry", n: 1 }), { type: "endPhase" });
    now += 100;
    let v = send({ kind: "serverView", view: viewOf(s2, ["J", "G"], 3), ack: 2 });
    expect(v.game.online.advancing).toBe(true);
    now += 600;
    v = send({ kind: "refresh" });
    expect(v.game.online.advancing).toBe(false);
    expect(v.game.online.advanceWait).toBeNull();
    // a deliberate "Go to combat": queued, and this time nothing answers
    v = next();
    expect(advances(v)).toHaveLength(1);
    expect(JSON.parse(advances(v)[0].expect).phase).toBe("combat_move");
    now += 7_000;
    expect(send({ kind: "refresh" }).game.online.advancing).toBe(true);
    now += 1_100;
    expect(send({ kind: "refresh" }).game.online.advancing).toBe(false);
  });

  it("an advance that can't reach the server re-enables the buttons at once and stays queued for Retry", () => {
    send({ kind: "serverView", view: viewOf(start, ["J", "G"]) });
    send({ kind: "buy", unit: "infantry" });
    next();
    const v = send({ kind: "serverOffline" });
    expect(v.game.online.advancing).toBe(false);
    expect(advances(v)).toHaveLength(1);
  });
});

describe("cancelling one planned order online (#225)", () => {
  beforeEach(() => { send({ kind: "quit" }); });
  it("lists the server's orders, queues a cancel by the server's index, and shows the answer", () => {
    // Japan in attack moves with two quiet moves, as the server holds them (history and actions).
    let s = newGame(7, { research: false });
    const history: GameState[] = [], acts: Action[] = [];
    const play = (a: Action) => { history.push(s); acts.push(a); s = apply(s, a); };
    while (s.phase !== "combat_move") play({ type: "endPhase" });
    const used = new Set<string>();
    for (const u of s.units) {
      if (used.size === 2) break;
      if (u.owner !== s.active || u.type === "transport" || u.loadedOn || used.has(u.loc)) continue;
      const to = [...moveTargets(s, u).keys()].find((t) => !hostileAt(s, t, powerTeam(s.active)).length && (s.owners[t] === undefined || s.owners[t] === s.active));
      if (to) { used.add(u.loc); play({ type: "move", unitIds: [u.id], to }); }
    }
    const orders = plannedOrders(history, acts, s.phase, s);
    expect(orders).toHaveLength(2);
    let v = send({ kind: "serverView", view: viewOf(s, ["J", "G"], 5, { canUndo: true, orders }) });
    expect(v.game.panel.moves.map((m: any) => m.index)).toEqual(orders.map((o) => o.index));

    v = send({ kind: "cancelOrder", index: orders[0]!.index });
    expect(v.game.online.outbox).toHaveLength(1);
    expect(v.game.online.outbox[0]).toMatchObject({ kind: "cancel", action: null, cancel: JSON.stringify([orders[0]!.index]) });
    // a second cancel waits for the answer (its index may have moved)
    expect(send({ kind: "cancelOrder", index: orders[1]!.index }).game.online.outbox).toHaveLength(1);

    const r = cancelOrder(s, history, acts, orders[0]!.index);
    const left = plannedOrders(r.history, r.acts, r.game.phase, r.game);
    v = send({ kind: "serverView", view: viewOf(r.game, ["J", "G"], 6, { canUndo: true, orders: left, dropped: [] }), ack: 1 });
    expect(v.game.online.outbox).toHaveLength(0);
    expect(v.game.panel.moves).toHaveLength(1);
    expect(v.game.panel.moves[0].index).toBe(left[0]!.index);
  });
});
