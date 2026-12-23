import { describe, expect, it } from "vitest";
import { newGame, apply, type Action } from "./index";
import { attackerOrder, effectiveLossOrder, lossOrderAt, mergeLossOrder } from "./combat";
import type { GameState, UnitType } from "./types";

// #299 (RULE-CASUALTIES): a Japanese fleet that sailed into the Celebes Sea one ship per zone lost its cruiser and a
// destroyer to 2 hits, keeping a destroyer and the submarine: each zone's ships were their own army, the hits were shared
// out by army size and ties went by the zone's name. John's ruling (2026-12-23): one loss order per attack, followed by
// every unit in it wherever it came from.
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
  return s;
}
const toCombat = (s: GameState) => {
  let g = 0;
  while (s.phase !== "combat" && g++ < 5) s = apply(s, { type: "endPhase" } as Action);
  expect(s.phase).toBe("combat");
  return s;
};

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
const FOUR: [string, UnitType[]][] = [["e_china", ["cruiser"]], ["jp_east", ["destroyer"]], ["nw_pac", ["submarine"]], ["carolines", ["destroyer"]]];

describe("one loss order per attack (#299, RULE-CASUALTIES)", () => {
  it("one zone: 2 hits take the submarine and a destroyer, the cruiser survives", () => {
    expect(lossesAfterRound(toCombat(celebes([["e_china", ["cruiser", "destroyer", "submarine", "destroyer"]]])))).toEqual(["destroyer", "submarine"]);
  });
  it("one ship from each of four zones (the play-test battle): still the submarine and a destroyer", () => {
    expect(lossesAfterRound(toCombat(celebes(FOUR)))).toEqual(["destroyer", "submarine"]);
  });
  it("uneven groups from several zones on the default order lose cheapest first across the whole attack", () => {
    const s = celebes([["e_china", ["cruiser", "destroyer"]], ["nw_pac", ["submarine"]], ["carolines", ["destroyer"]]]);
    expect(lossesAfterRound(toCombat(s))).toEqual(["destroyer", "submarine"]);
  });
  it("an order the player sets with one move applies to the units from every other zone", () => {
    // the first move sets cruiser first; the moves after it bring no order of their own
    const s = celebes(FOUR, (z) => (z === "e_china" ? ["cruiser", "submarine", "destroyer"] : undefined));
    expect(lossOrderAt(s, "celebes")!.filter((t) => ["submarine", "destroyer", "cruiser"].includes(t))).toEqual(["cruiser", "submarine", "destroyer"]);
    expect(lossesAfterRound(toCombat(s))).toEqual(["cruiser", "submarine"]);
  });
  it("a later move's order changes only the types it names, so it doesn't undo the order set before it", () => {
    // e_china sets cruiser before destroyer (the submarine stays cheapest-first, ahead of both)
    let s = celebes([["e_china", ["cruiser", "destroyer"]]], () => ["cruiser", "destroyer"]);
    expect(effectiveLossOrder(s, "celebes").filter((t) => ["submarine", "destroyer", "cruiser"].includes(t))).toEqual(["submarine", "cruiser", "destroyer"]);
    // the submarine sails in with an order that names only itself
    s = apply(s, { type: "move", unitIds: [ship(s, "submarine", "J", "nw_pac")], to: "celebes", lossOrder: ["submarine"] });
    expect(effectiveLossOrder(s, "celebes").filter((t) => ["submarine", "destroyer", "cruiser"].includes(t))).toEqual(["submarine", "cruiser", "destroyer"]);
    expect(lossesAfterRound(toCombat(s))).toEqual(["cruiser", "submarine"]);
  });
  it("the lossOrder action takes the destination only", () => {
    let s = celebes(FOUR);
    s = apply(s, { type: "lossOrder", loc: "celebes", order: ["cruiser"] });
    expect(s.lossOrders!["celebes"]).toEqual(["cruiser"]);
    expect(lossesAfterRound(toCombat(s)).includes("cruiser")).toBe(true);
  });
  it("mergeLossOrder moves only the named types among their own places", () => {
    expect(mergeLossOrder(["submarine", "destroyer", "cruiser", "battleship"], ["cruiser", "submarine"])).toEqual(["cruiser", "destroyer", "submarine", "battleship"]);
    expect(mergeLossOrder(["submarine", "destroyer"], ["destroyer", "bogus" as UnitType])).toEqual(["submarine", "destroyer"]);
  });
  it("the kept land unit still dies last, and a damaged unit before an unhurt one of its kind", () => {
    const s = newGame(5, { research: false });
    s.units = []; s.active = "G"; s.phase = "combat";
    const inf = ship(s, "infantry", "G", "danube"); s.units.find((u) => u.id === inf)!.from = "rhineland";
    const t1 = ship(s, "tank", "G", "danube"); s.units.find((u) => u.id === t1)!.from = "boot";
    const t2 = ship(s, "tank", "G", "danube"); s.units.find((u) => u.id === t2)!.dmg = 1;
    const sorted = s.units.slice().sort(attackerOrder(s, "danube", inf)).map((u) => u.id);
    expect(sorted).toEqual([t2, t1, inf]);
  });
});

describe("games saved before 0.4.6 with one loss order per army (#299)", () => {
  const old = (orders: Record<string, UnitType[]>) => { const s = toCombat(celebes(FOUR)); (s as any).lossOrders = { celebes: orders }; return s; };
  it("armies that all brought the same order: that is the attack's order", () => {
    const s = old({ e_china: ["cruiser", "submarine"], jp_east: ["cruiser", "submarine"] });
    expect(lossOrderAt(s, "celebes")).toEqual(["cruiser", "submarine"]);
    expect(lossesAfterRound(s)).toEqual(["cruiser", "submarine"]);
  });
  it("armies with different orders: the attack falls back to the default", () => {
    const s = old({ e_china: ["cruiser"], jp_east: ["destroyer"] });
    expect(lossOrderAt(s, "celebes")).toBeUndefined();
    expect(lossesAfterRound(s)).toEqual(["destroyer", "submarine"]);
  });
  it("apply() rewrites the old shape into one order per attack", () => {
    const s = old({ e_china: ["cruiser"], jp_east: ["cruiser"] });
    (s as any).lossOrders.danube = { rhineland: ["tank"], boot: ["infantry"] };
    const n = apply(s, { type: "fight", loc: "celebes", mode: "round" } as Action);
    expect(n.lossOrders!["celebes"]).toEqual(["cruiser"]);
    expect(n.lossOrders!["danube"]).toBeUndefined();
  });
});
