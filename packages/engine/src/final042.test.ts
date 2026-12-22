// The 0.4.2 final check (#270): one behaviour test per fix, each named with its rule ID.
import { describe, expect, it } from "vitest";
import {
  newGame, apply, def, facilityMap, moveTargets, groupTargets, retreatOptions, retreatBlock, supportEndAir, supportEndBlock, transportSailBlock,
} from "./index";
import type { GameState, PowerId, Phase, Unit, UnitType } from "./types";

let seq = 0;
function put(s: GameState, type: UnitType, owner: PowerId | "N", loc: string, extra: Partial<Unit> = {}): Unit {
  const m = def(type).move;
  const u: Unit = { id: `f${++seq}`, type, owner, loc, dmg: 0, moves: m, m0: m, from: loc, ...extra };
  s.units.push(u);
  return u;
}
function at(s: GameState, p: PowerId, phase: Phase): GameState {
  s.active = p; s.phase = phase;
  s.heldHubs = Object.keys(facilityMap(s)).filter((id) => s.owners[id] === p);
  s.takenThisTurn = []; s.gainedThisTurn = []; s.neutralPaid = []; s.battles = {};
  return s;
}
const empty = () => { const s = newGame(1, { research: false }); s.units = []; return s; };
const U = (s: GameState, id: string) => s.units.find((u) => u.id === id);
/** A battle already one round in, with the given attackers (they moved in from `from`). */
const battle = (s: GameState, loc: string) => { s.battles[loc] = { round: 1, done: false }; return s; };

describe("RULE-RETREAT aircraft retreating alone", () => {
  it("RULE-RETREAT a fighter alone at sea retreats to a carrier next door: what is offered is accepted", () => {
    const s = battle(at(empty(), "J", "combat"), "bengal");
    const f = put(s, "fighter", "J", "bengal", { from: "java_sea", moves: 2 });
    put(s, "destroyer", "B", "bengal");
    put(s, "carrier", "J", "java_sea"); put(s, "carrier", "J", "java_sea");
    expect(retreatOptions(s, "bengal")).toContain("java_sea");
    expect(retreatBlock(s, "bengal")).toBeNull();
    const g = apply(s, { type: "retreat", loc: "bengal", to: "java_sea" });
    expect(U(g, f.id)!.loc).toBe("java_sea");
    expect(U(g, f.id)!.loadedOn).toBeDefined();
    expect(() => apply(s, { type: "retreat", loc: "bengal" })).not.toThrow();
  });
  it("RULE-RETREAT aircraft alone at sea may retreat to land in range, not only to a carrier (ruling 8)", () => {
    const s = battle(at(empty(), "J", "combat"), "s_china");
    const f = put(s, "fighter", "J", "s_china", { from: "treaty_coast", moves: 1 });
    put(s, "destroyer", "B", "s_china");
    expect(retreatOptions(s, "s_china")).toContain("treaty_coast");
    const g = apply(s, { type: "retreat", loc: "s_china", to: "treaty_coast" });
    expect(U(g, f.id)!.loc).toBe("treaty_coast");
    // with no landing in range the reason says so, and doesn't speak of a fleet
    const t = battle(at(empty(), "J", "combat"), "s_china");
    put(t, "fighter", "J", "s_china", { from: "treaty_coast", moves: 0 });
    put(t, "destroyer", "B", "s_china");
    expect(retreatOptions(t, "s_china")).toEqual([]);
    expect(retreatBlock(t, "s_china")).toMatch(/attackers can't retreat/);
    expect(retreatBlock(t, "s_china")).not.toMatch(/fleet/);
  });
});

describe("RULE-RETREAT deck slots are shared out", () => {
  /** US fighters (1 move left) attacking the Russian Far East, held by Japan, with no friendly land in reach: the only
   *  landing is a US carrier in the Bering Sea with 2 free slots. */
  const scene = (n: number) => {
    const s = battle(at(empty(), "A", "combat"), "kamchatka");
    for (const r of ["kamchatka", "siberian_waste", "hermit_peninsula", "manchu_steppe"]) s.owners[r] = "J";
    put(s, "infantry", "J", "kamchatka");
    const cv = put(s, "carrier", "A", "bering");
    const fs = Array.from({ length: n }, () => put(s, "fighter", "A", "kamchatka", { from: "bering", moves: 1 }));
    return { s, cv, fs };
  };
  it("RULE-RETREAT R042-16 fighters retreating from a land battle never take more deck slots than a carrier has", () => {
    const three = scene(3);
    expect(retreatOptions(three.s, "kamchatka")).toEqual([]);
    expect(retreatBlock(three.s, "kamchatka")).toMatch(/deck slot/);
    expect(() => apply(three.s, { type: "retreat", loc: "kamchatka" })).toThrow();
    const two = scene(2);
    expect(retreatOptions(two.s, "kamchatka")).toEqual(["bering"]);
    const g = apply(two.s, { type: "retreat", loc: "kamchatka" });
    for (const f of two.fs) expect(U(g, f.id)!.loadedOn).toBe(two.cv.id);
  });
});

describe("R042-16 the waiting-fighter prompt uses the move check's deck plan", () => {
  it("R042-16 a fighter that can still fly to land is told to fly there, or be caught; every suggested carrier move is accepted", () => {
    const s = at(empty(), "J", "noncombat");
    const cv = put(s, "carrier", "J", "japan_sea");
    const f = put(s, "fighter", "J", "e_china", { moves: 1 }); // Japan is 1 step away
    const a = supportEndAir(s);
    expect(a.mustCatch.map((x) => x.unit.id)).toEqual([f.id]);
    expect(a.mustCatch[0]!.toLand).toBe(true);
    expect(supportEndBlock(s)).toMatch(/fly the fighter in East China Sea to land, or catch it with the carrier in Sea of Japan/);
    for (const m of a.catchMoves) expect(() => apply(s, { type: "move", unitIds: [m.carrier.id], to: m.zone })).not.toThrow();
    // flying it home clears the prompt
    const g = apply(s, { type: "move", unitIds: [f.id], to: "rising_isles" });
    expect(supportEndBlock(g)).toBeNull();
    void cv;
  });
  it("R042-16 a carrier promised to one fighter isn't suggested for another it can't also catch", () => {
    const s = at(empty(), "J", "noncombat");
    put(s, "carrier", "J", "e_china");
    put(s, "fighter", "J", "nw_pac", { moves: 0 });
    put(s, "fighter", "J", "yellow_sea", { moves: 0 });
    const a = supportEndAir(s);
    expect(a.mustCatch).toHaveLength(1);
    expect(a.catchMoves).toHaveLength(1);
    for (const m of a.catchMoves) expect(() => apply(s, { type: "move", unitIds: [m.carrier.id], to: m.zone })).not.toThrow();
  });
});

describe("RULE-ALLIED-COMBAT a transport needs its own troops to sail in attack moves", () => {
  it("RULE-ALLIED-COMBAT RULE-ATTACK-MOVES a transport carrying only an ally's troops can't sail to a landing", () => {
    const s = at(empty(), "B", "combat_move");
    const t = put(s, "transport", "B", "n_sea");
    put(s, "infantry", "A", "n_sea", { loadedOn: t.id, moves: 0 });
    expect(transportSailBlock(s, t, "approaches")).toMatch(/empty of your troops/);
    expect(moveTargets(s, t).has("approaches")).toBe(false);
    expect(() => apply(s, { type: "move", unitIds: [t.id], to: "approaches" })).toThrow(/empty of your troops/);
    put(s, "infantry", "B", "n_sea", { loadedOn: t.id, moves: 0 });
    expect(transportSailBlock(s, t, "approaches")).toBeNull(); // France is German: its own troops can land there
  });
});

describe("RULE-TRANSPORT-LOADING move targets match what the engine accepts", () => {
  it("RULE-TRANSPORT-LOADING a heavy unit isn't offered a transport that already carries one", () => {
    const s = at(empty(), "J", "noncombat");
    const t = put(s, "transport", "J", "japan_sea");
    put(s, "artillery", "J", "japan_sea", { loadedOn: t.id, moves: 0 });
    const tk = put(s, "tank", "J", "rising_isles"), inf = put(s, "infantry", "J", "rising_isles");
    expect(moveTargets(s, tk).has("japan_sea")).toBe(false);
    expect(moveTargets(s, inf).has("japan_sea")).toBe(true);
    // a stack that can't all fit isn't offered either
    const t2 = put(s, "transport", "J", "e_china");
    const a1 = put(s, "artillery", "J", "rising_isles"), a2 = put(s, "artillery", "J", "rising_isles");
    expect(groupTargets(s, [a1, a2]).has("e_china")).toBe(false);
    expect(groupTargets(s, [a1, inf]).has("e_china")).toBe(true);
    void t2;
  });
  it("R042-16 three fighters aren't offered a sea zone whose carrier has room for two", () => {
    const s = at(empty(), "A", "noncombat");
    put(s, "carrier", "A", "nw_atl");
    const fs = [0, 1, 2].map(() => put(s, "fighter", "A", "atl_seaboard"));
    expect(groupTargets(s, fs.slice(0, 2)).has("nw_atl")).toBe(true);
    expect(groupTargets(s, fs).has("nw_atl")).toBe(false);
    expect(() => apply(s, { type: "move", unitIds: fs.map((f) => f.id), to: "nw_atl" })).toThrow();
  });
  it("R042-16 a carrier isn't offered a zone that would break a fighter's promised landing", () => {
    const s = at(empty(), "J", "combat_move");
    const cv = put(s, "carrier", "J", "e_china");
    put(s, "fighter", "J", "e_china", { loadedOn: cv.id, moves: 1 });
    put(s, "transport", "A", "nw_pac");
    const f = s.units.find((u) => u.type === "fighter")!;
    const g = apply(s, { type: "move", unitIds: [f.id], to: "nw_pac" });
    const targets = moveTargets(g, U(g, cv.id)!);
    for (const k of targets.keys()) expect(() => apply(g, { type: "move", unitIds: [cv.id], to: k })).not.toThrow();
    expect(targets.has("nw_pac")).toBe(true); // joining the battle keeps the promise
    expect(targets.has("yellow_sea")).toBe(false);
  });
});
