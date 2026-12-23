import { describe, expect, it } from "vitest";
import { simulateBattle, apply, newGame, reachable, whyCantMove, pendingBattles, coastRegions, unitsAt, RULES, isSea, moveTargets, unlandedTransports } from "./index";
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
