import { describe, expect, it } from "vitest";
import { newGame, apply, type Action } from "./index";
import { armyPicker } from "./combat";
import type { GameState, UnitType } from "./types";

// #299 (RULE-CASUALTIES): a Japanese fleet that sailed into the Celebes Sea one ship per zone lost its cruiser and a
// destroyer to 2 hits, keeping a destroyer and the submarine. Each origin was its own one-ship army, every army tied on
// hits for its size, and the tie went by origin name, so the loss order never decided anything.
const ship = (s: GameState, type: UnitType, owner: string, loc: string) => {
  const id = `t${s.nextId++}`;
  const move = type === "submarine" ? 2 : 3;
  s.units.push({ id, type, owner: owner as any, loc, dmg: 0, moves: move, from: loc, m0: move });
  return id;
};

/** Japan attacks the US cruiser and 2 destroyers in the Celebes Sea with ships from `zones` (one move order per zone). */
function celebes(zones: [string, UnitType[]][], lossOrder?: (zone: string) => UnitType[] | undefined) {
  let s = newGame(5, { research: false });
  s.units = []; s.active = "J"; s.phase = "combat_move";
  for (const t of ["cruiser", "destroyer", "destroyer"] as UnitType[]) ship(s, t, "A", "celebes");
  const moves: Action[] = zones.map(([zone, types]) => ({ type: "move", unitIds: types.map((t) => ship(s, t, "J", zone)), to: "celebes", lossOrder: lossOrder?.(zone) }));
  for (const m of moves) s = apply(s, m);
  let g = 0;
  while (s.phase !== "combat" && g++ < 5) s = apply(s, { type: "endPhase" } as Action);
  expect(s.phase).toBe("combat");
  return s;
}

/** The types Japan loses in round 1 of the first seed where it takes exactly `hits` losses. */
function lossesAfterRound(start: GameState, hits = 2): string[] {
  for (let seed = 1; seed < 500; seed++) {
    const s0 = structuredClone(start); s0.rng = seed;
    const before = s0.units.filter((u) => u.owner === "J");
    const s = apply(s0, { type: "fight", loc: "celebes", mode: "round" } as Action);
    const lost = before.filter((u) => !s.units.some((x) => x.id === u.id));
    if (lost.length === hits) return lost.map((u) => u.type).sort();
  }
  throw new Error("no seed gave the wanted hits");
}

describe("attacker loss order with armies from several zones (#299, RULE-CASUALTIES)", () => {
  it("one zone: 2 hits take the submarine and a destroyer, the cruiser survives", () => {
    const s = celebes([["e_china", ["cruiser", "destroyer", "submarine", "destroyer"]]]);
    expect(lossesAfterRound(s)).toEqual(["destroyer", "submarine"]);
  });
  it("one ship from each of four zones (the play-test battle): still the submarine and a destroyer", () => {
    const s = celebes([["e_china", ["cruiser"]], ["jp_east", ["destroyer"]], ["nw_pac", ["submarine"]], ["carolines", ["destroyer"]]]);
    expect(lossesAfterRound(s)).toEqual(["destroyer", "submarine"]);
  });
  it("uneven armies with the default order lose by the default order across the whole attack", () => {
    const s = celebes([["e_china", ["cruiser", "destroyer"]], ["nw_pac", ["submarine"]], ["carolines", ["destroyer"]]]);
    expect(lossesAfterRound(s)).toEqual(["destroyer", "submarine"]);
  });
  it("the same order set for every army is followed across the whole attack", () => {
    const order: UnitType[] = ["cruiser", "submarine", "destroyer"];
    const s = celebes([["e_china", ["cruiser"]], ["jp_east", ["destroyer"]], ["nw_pac", ["submarine"]], ["carolines", ["destroyer"]]], () => order);
    expect(lossesAfterRound(s)).toEqual(["cruiser", "submarine"]);
  });
  it("a single army's own order is followed (cruiser first when the player says so)", () => {
    const s = celebes([["e_china", ["cruiser", "destroyer", "submarine", "destroyer"]]], () => ["cruiser"]);
    expect(lossesAfterRound(s)).toEqual(["cruiser", "submarine"]);
  });
  it("armies with different orders still share the hits by size, each by its own order", () => {
    // e_china loses its cruiser first; nw_pac (default) loses its cheapest first
    const s = celebes([["e_china", ["cruiser", "destroyer"]], ["nw_pac", ["submarine", "destroyer"]]], (z) => (z === "e_china" ? ["cruiser"] : undefined));
    expect(s.lossOrders!["celebes"]!["e_china"]).toEqual(["cruiser"]);
    // hit 1: an equal share, so the cheaper next loss (nw_pac's submarine); hit 2: e_china has taken fewer (its cruiser)
    expect(lossesAfterRound(s)).toEqual(["cruiser", "submarine"]);
  });
  it("picker: equal-share ties between different orders go to the cheaper next loss, not the origin's name", () => {
    const s = newGame(5, { research: false });
    s.units = []; s.active = "J"; s.phase = "combat";
    const c = ship(s, "cruiser", "J", "celebes"); s.units.find((u) => u.id === c)!.from = "e_china";
    const d = ship(s, "destroyer", "J", "celebes"); s.units.find((u) => u.id === d)!.from = "jp_east";
    s.lossOrders = { celebes: { e_china: ["cruiser"], jp_east: ["destroyer"] } };
    ship(s, "destroyer", "A", "celebes");
    const p = armyPicker(s, "celebes");
    expect(p.pick(s.units.filter((u) => u.owner === "J"))!.id).toBe(d);
  });
});
