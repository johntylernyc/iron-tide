import { describe, expect, it } from "vitest";
import { simulateBattle, apply, newGame, reachable, whyCantMove, pendingBattles, coastRegions, unitsAt, RULES, isSea, moveTargets, unlandedTransports, groupTargets, autoLoadOptions, boardingChoices, botStep } from "./index";
import type { GameState, Unit, PowerId } from "./types";

const put = (s: GameState, type: Unit["type"], owner: PowerId, loc: string, extra: Partial<Unit> = {}): Unit => {
  const u: Unit = { id: `t${s.nextId++}`, type, owner, loc, dmg: 0, moves: 3, from: loc, ...extra };
  s.units.push(u);
  return u;
};
/** Japan sails into a sea zone held by a British destroyer, with infantry aboard and a coast to hit. */
function scene(withEscort = true) {
  const s = newGame(1, { research: false });
  s.units = []; s.active = "J"; s.phase = "combat_move";
  const zone = RULES.seaZones.find((z) => coastRegions(z).some((r) => RULES.regions[r]!.owner === "B" && !RULES.regions[r]!.closed))!;
  const shore = coastRegions(zone).find((r) => RULES.regions[r]!.owner === "B")!;
  const tr = put(s, "transport", "J", zone, { from: "elsewhere" });
  const inf = put(s, "infantry", "J", zone, { loadedOn: tr.id, moves: 1, from: "elsewhere" });
  if (withEscort) for (let i = 0; i < 4; i++) put(s, "battleship", "J", zone, { from: "elsewhere" });
  const dd = put(s, "destroyer", "B", zone);
  s.owners[shore] = "B";
  return { s, zone, shore, tr, inf, dd };
}

describe("RULE-CONTESTED-LANDING amphibious assault through a contested sea", () => {
  it("lets cargo declare a landing beside enemy ships, without moving it ashore yet", () => {
    const { s, shore, inf } = scene();
    expect(reachable(s, inf).has(shore)).toBe(true);
    const n = apply(s, { type: "move", unitIds: [inf.id], to: shore } as any);
    const u = n.units.find((x) => x.id === inf.id)!;
    expect(u.landPlan).toBe(shore);
    expect(u.loadedOn).toBeTruthy();
    expect(u.loc).toBe(s.units.find((x) => x.id === inf.id)!.loc);
    expect(reachable(n, u).size).toBe(0);
    expect(pendingBattles(n)).toContain(u.loc);
  });
  it("lands the troops once the sea battle is won", () => {
    const { s, shore, inf, zone } = scene();
    let n = apply(s, { type: "move", unitIds: [inf.id], to: shore } as any);
    n = apply(n, { type: "endPhase" } as any);
    expect(n.phase).toBe("combat");
    let g = 0;
    while (pendingBattles(n).includes(zone) && g++ < 20) n = apply(n, { type: "fight", loc: zone, mode: "all" } as any);
    const u = n.units.find((x) => x.id === inf.id);
    expect(u).toBeDefined();
    if (u) {
      expect(u.loc).toBe(shore);
      expect(u.loadedOn).toBeUndefined();
      expect(u.unloaded).toBe(true);
    }
  });
  it("sinks the cargo with the transport when the sea battle is lost", () => {
    const { s, shore, inf, tr, zone } = scene(false);
    for (let i = 0; i < 6; i++) put(s, "battleship", "B", zone);
    let n = apply(s, { type: "move", unitIds: [inf.id], to: shore } as any);
    n = apply(n, { type: "endPhase" } as any);
    let g = 0;
    while (pendingBattles(n).length && g++ < 20) {
      try { n = apply(n, { type: "fight", loc: pendingBattles(n)[0], mode: "all" } as any); } catch { n = apply(n, { type: "retreat", loc: pendingBattles(n)[0] } as any); }
    }
    expect(n.units.find((x) => x.id === tr.id)).toBeUndefined();
    expect(n.units.find((x) => x.id === inf.id)).toBeUndefined();
  });
  it("explains the rule outside the attack-move phase", () => {
    const { s, shore, inf } = scene();
    s.phase = "noncombat";
    expect(whyCantMove(s, inf, shore)).toMatch(/attack-move phase/);
  });
  it("forecasts a declared landing with the troops counted as landed", () => {
    const { s, shore, inf } = scene();
    put(s, "infantry", "B", shore);
    const n = apply(s, { type: "move", unitIds: [inf.id], to: shore } as any);
    const r = simulateBattle(n, shore, 20);
    expect(r.attStart.infantry).toBe(1);
    expect(r.win + r.lose + r.draw).toBeGreaterThan(0.99);
  });
});

/** Japan in attack moves on an empty board: a transport in the East China Sea, troops a coast away (#289). */
function pickupScene(moves = 2) {
  const s = newGame(1, { research: false });
  s.units = []; s.active = "J"; s.phase = "combat_move";
  const tr = put(s, "transport", "J", "e_china", { moves, m0: 2 });
  // Manchuria borders only the Yellow Sea, whose coasts are all Japanese: a pickup there, but no landing
  const inf = put(s, "infantry", "J", "manchu_steppe", { moves: 1, m0: 1 });
  return { s, tr, inf };
}

describe("R046-01 an empty transport picks up troops in attack moves (#289)", () => {
  it("R046-01 sails empty to the troops, they board, it sails on and they land", () => {
    const { s, tr, inf } = pickupScene();
    expect(coastRegions("yellow_sea").every((r) => s.owners[r] === "J")).toBe(true);
    expect(s.owners.luzon).toBe("A");
    expect(moveTargets(s, tr).has("yellow_sea")).toBe(true);
    let n = apply(s, { type: "move", unitIds: [tr.id], to: "yellow_sea" } as any);
    n = apply(n, { type: "move", unitIds: [inf.id], to: "yellow_sea" } as any);
    expect(n.units.find((x) => x.id === inf.id)!.loadedOn).toBe(tr.id);
    // loaded now, it may only sail beside a coast the troops can land on
    expect(moveTargets(n, n.units.find((x) => x.id === tr.id)!).has("e_china")).toBe(true);
    n = apply(n, { type: "move", unitIds: [tr.id], to: "e_china" } as any);
    n = apply(n, { type: "move", unitIds: [inf.id], to: "luzon" } as any);
    expect(n.owners.luzon).toBe("J"); // empty: captured as they land
    expect(() => apply(n, { type: "endPhase" } as any)).not.toThrow();
  });
  it("R046-01 a transport that sailed empty, or picked troops up, can't end attack moves without its landing", () => {
    const { s, tr, inf } = pickupScene();
    const sailed = apply(s, { type: "move", unitIds: [tr.id], to: "yellow_sea" } as any);
    expect(unlandedTransports(sailed).map((t) => t.id)).toEqual([tr.id]);
    expect(() => apply(sailed, { type: "endPhase" } as any)).toThrow(/sailed empty to pick up troops/);
    const boarded = apply(sailed, { type: "move", unitIds: [inf.id], to: "yellow_sea" } as any);
    expect(() => apply(boarded, { type: "endPhase" } as any)).toThrow(/took on troops/);
    // the troops can't be set down on Japanese coast in attack moves
    expect(() => apply(boarded, { type: "move", unitIds: [inf.id], to: "manchu_steppe" } as any)).toThrow();
    // undoing the move (the state before it) ends attack moves as usual
    expect(() => apply(s, { type: "endPhase" } as any)).not.toThrow();
  });
  it("R046-01 an empty transport may not sail with no troops to pick up, or no moves left to reach a landing", () => {
    const { s, tr } = pickupScene(1);
    // with one move it would reach the Yellow Sea with nothing left to sail beside an enemy coast
    expect(moveTargets(s, tr).has("yellow_sea")).toBe(false);
    expect(whyCantMove(s, tr, "yellow_sea")).toMatch(/no moves left to reach an enemy or neutral coast/);
    expect(() => apply(s, { type: "move", unitIds: [tr.id], to: "yellow_sea" } as any)).toThrow(/no moves left/);
    // and with nobody to board it, nowhere is open to it
    const { s: s2, tr: t2, inf } = pickupScene();
    s2.units = s2.units.filter((u) => u.id !== inf.id);
    expect(moveTargets(s2, t2).size).toBe(0);
    expect(whyCantMove(s2, t2, "yellow_sea")).toMatch(/none of your troops can board it/);
  });
});

/**
 * The transport has sailed from the East China Sea to the Yellow Sea with one move left: just enough to sail back beside
 * Luzon. Loading from a second coast would spend that move and leave the troops aboard with no landing (0.4.8 play-test).
 */
function twoShores() {
  const { s, tr, inf } = pickupScene();
  const shore = coastRegions("yellow_sea").find((r) => r !== "manchu_steppe" && !RULES.regions[r]!.closed)!;
  const other = put(s, "infantry", "J", shore, { moves: 1, m0: 1 });
  const n = apply(s, { type: "move", unitIds: [tr.id], to: "yellow_sea" } as any);
  const U = (g: GameState, id: string) => g.units.find((x) => x.id === id)!;
  return { s, n, tr, inf, other, U };
}
const board = (ids: string[], onto?: string) => ({ type: "move", unitIds: ids, to: "yellow_sea", ...(onto ? { onto } : {}) }) as any;

describe("R046-01 dead end: troops never board a transport that could no longer land them", () => {
  it("R046-01 dead end: a second coast that spends the last move to a landing is refused, together or one by one", () => {
    const { n, tr, inf, other, U } = twoShores();
    expect(U(n, tr.id).moves).toBe(1);
    // each may board alone; together they would strand the transport
    for (const u of [inf, other]) expect(moveTargets(n, U(n, u.id)).has("yellow_sea")).toBe(true);
    for (const onto of [undefined, tr.id]) expect(() => apply(n, board([inf.id, other.id], onto))).toThrow(/no way left to reach an enemy or neutral coast/);
    const pair = [U(n, inf.id), U(n, other.id)];
    expect(groupTargets(n, pair).has("yellow_sea")).toBe(false);
    expect(whyCantMove(n, pair[0]!, "yellow_sea", pair)).toMatch(/no way left/);
    expect(whyCantMove(n, pair[0]!, "yellow_sea")).toBeNull();
    const loads = autoLoadOptions(n, tr.id);
    expect(loads.length).toBeGreaterThan(0);
    expect(loads.every((o) => o.cost === 0)).toBe(true);
    // one aboard: the other coast is closed to it, and the landing still goes ahead
    let g = apply(n, board([inf.id], tr.id));
    expect(moveTargets(g, U(g, other.id)).has("yellow_sea")).toBe(false);
    expect(whyCantMove(g, U(g, other.id), "yellow_sea")).toMatch(/no way left/);
    expect(() => apply(g, board([other.id]))).toThrow(/no way left/);
    g = apply(g, { type: "move", unitIds: [tr.id], to: "e_china" } as any);
    g = apply(g, { type: "move", unitIds: [inf.id], to: "luzon" } as any);
    expect(() => apply(g, { type: "endPhase" } as any)).not.toThrow();
  });
  it("R046-01 dead end: a second coast stays open while a landing is still in reach afterwards", () => {
    const { s, tr, inf, other, U } = twoShores();
    Object.assign(U(s, tr.id), { loc: "yellow_sea", from: "yellow_sea", moves: 2 });
    let g = apply(s, board([inf.id, other.id], tr.id));
    expect(U(g, tr.id).moves).toBe(1);
    g = apply(g, { type: "move", unitIds: [tr.id], to: "e_china" } as any);
    g = apply(g, { type: "move", unitIds: [inf.id, other.id], to: "luzon" } as any);
    expect(() => apply(g, { type: "endPhase" } as any)).not.toThrow();
  });
  it("R046-01 dead end: with two transports the group is spread so that both can still land", () => {
    const { n, tr, inf, other, U } = twoShores();
    const t2 = put(n, "transport", "J", "yellow_sea", { moves: 1, m0: 2 });
    const g = apply(n, board([inf.id, other.id]));
    expect(new Set([U(g, inf.id).loadedOn, U(g, other.id).loadedOn])).toEqual(new Set([tr.id, t2.id]));
    for (const t of [tr, t2]) expect(moveTargets(g, U(g, t.id)).has("e_china")).toBe(true);
  });
  it("R046-01 dead end: a transport with no landing in reach takes nobody aboard in attack moves, but does in support moves", () => {
    const { s, tr, inf, U } = twoShores();
    Object.assign(U(s, tr.id), { loc: "yellow_sea", from: "yellow_sea", moves: 0 });
    expect(moveTargets(s, U(s, inf.id)).has("yellow_sea")).toBe(false);
    expect(autoLoadOptions(s, tr.id)).toEqual([]);
    expect(() => apply(s, board([inf.id]))).toThrow(/no way left/);
    // beside a fresh transport only the fresh one is used or offered
    const t2 = put(s, "transport", "J", "yellow_sea", { moves: 2, m0: 2 });
    expect(boardingChoices(s, [U(s, inf.id)], "yellow_sea")).toEqual([]);
    expect(U(apply(s, board([inf.id])), inf.id).loadedOn).toBe(t2.id);
    s.units = s.units.filter((u) => u.id !== t2.id);
    s.phase = "noncombat";
    expect(U(apply(s, board([inf.id])), inf.id).loadedOn).toBe(tr.id);
  });
  it("R046-01 dead end: a bot that finds a transport sent for troops on two coasts still ends its attack moves", () => {
    let { n } = twoShores();
    for (let i = 0; i < 30 && n.phase === "combat_move"; i++) {
      const r = botStep(n);
      expect(r, "the bot is stuck").not.toBeNull();
      n = r!.state;
    }
    expect(n.phase).not.toBe("combat_move");
  });
});
