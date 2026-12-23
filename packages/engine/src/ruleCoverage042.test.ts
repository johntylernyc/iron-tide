// Behaviour tests for the rule IDs the 0.4.2 verification audit found without one (#270, item 17). Each test name starts
// with its rule ID: the drift check (packages/rulebook/src/ruletext.test.ts) counts an ID only when a test title names it.
import { describe, expect, it } from "vitest";
import {
  newGame, apply, RULES, POWERS, def, facilityMap, facilityDamage, reachable, previewBattle, regionIncome, incomeOf, isSea,
  teamOf, seasonOf, arcticFrozen, lendLeaseStatus, carrierCap, freeSlot, canLand, cargoFits, isHeavy, unitCost, usMobilisation,
  facilityMax, researchCost, hostileAt, battleSides, landNeighbors, attackMoveBlock, KAMIKAZE_MSG, maxMoves, LEND_LEASE_ROUTES,
} from "./index";
import { RULE_NUMBERS as N } from "./ruleConstants";
import type { Action, DieRoll, GameState, PowerId, Phase, RoundDetail, Unit, UnitType } from "./types";

let seq = 0;
/** Put a unit on the board. `from` defaults to where it stands (it has not moved this turn). */
function put(s: GameState, type: UnitType, owner: PowerId | "N", loc: string, extra: Partial<Unit> = {}): Unit {
  const m = def(type).move;
  const u: Unit = { id: `c${++seq}`, type, owner, loc, dmg: 0, moves: m, m0: m, from: loc, ...extra };
  s.units.push(u);
  return u;
}
/** Make `p` the active power in `phase`, holding the facilities it owns. */
function at(s: GameState, p: PowerId, phase: Phase): GameState {
  s.active = p; s.phase = phase;
  s.heldHubs = Object.keys(facilityMap(s)).filter((id) => s.owners[id] === p);
  s.takenThisTurn = []; s.neutralPaid = []; s.battles = {};
  return s;
}
const clear = (s: GameState, ...locs: string[]) => { s.units = s.units.filter((u) => !locs.includes(u.loc)); };
const game = (seed = 1, toggles: Partial<GameState["toggles"]> = {}) => newGame(seed, { research: false, ...toggles });
const go = (s: GameState, ...as: Action[]) => as.reduce((g, a) => apply(g, a), s);
const U = (s: GameState, id: string) => s.units.find((u) => u.id === id);
const round1 = (s: GameState, loc: string): RoundDetail => apply(s, { type: "fight", loc, mode: "round" }).lastReport!.history![0]!;
const rollsOf = (rolls: DieRoll[], id: string) => rolls.filter((r) => r.unitId === id);
const need = (s: GameState, loc: string, id: string, side: "att" | "def" = "att") =>
  (previewBattle(s, loc) as { att: { id: string; need: number }[]; def: { id: string; need: number }[] })[side].find((r) => r.id === id)!.need;
const count = (s: GameState, owner: PowerId | "N", loc: string, type: UnitType = "infantry") => s.units.filter((u) => u.owner === owner && u.loc === loc && u.type === type).length;

describe("powers, the turn and the map", () => {
  it("RULE-POWERS: five powers in two teams play in turn order, each starting with its income in the bank", () => {
    expect(POWERS).toEqual(["J", "B", "G", "A", "R"]);
    expect(POWERS.map((p) => RULES.factions[p].team)).toEqual(["Axis", "Allies", "Axis", "Allies", "Allies"]);
    const s = game();
    for (const p of POWERS) expect(s.credits[p]).toBe(incomeOf(s, p));
    expect(s.active).toBe("J");
    // ending a power's deploy hands the turn to the next power; after Russia the round ends and Japan starts again
    let g = at(game(), "J", "deploy");
    for (const p of ["B", "G", "A", "R"] as PowerId[]) { g = apply(g, { type: "endPhase" }); expect(g.active).toBe(p); g.phase = "deploy"; }
    const r0 = g.round;
    g = apply(g, { type: "endPhase" });
    expect(g.active).toBe("J");
    expect(g.round).toBe(r0 + 1);
    // only the active power moves
    const b = at(game(), "G", "noncombat");
    const ally = put(b, "infantry", "J", "rhineland");
    expect(reachable(b, ally).size).toBe(0);
  });

  it("RULE-TURN-PHASES: research, purchase, attack moves, combat, support moves, deploy, then the next power", () => {
    let s = newGame(1, { research: true });
    expect(s.phase).toBe("research");
    s = apply(s, { type: "research", attempts: 0 });
    expect(s.phase).toBe("purchase");
    const seen: Phase[] = [s.phase];
    for (let i = 0; i < 4; i++) { s = apply(s, { type: "endPhase" }); seen.push(s.phase); }
    expect(seen).toEqual(["purchase", "combat_move", "combat", "noncombat", "deploy"]);
    s = apply(s, { type: "endPhase" });
    expect(s.active).toBe("B");
    expect(s.phase).toBe("research");
    // with the research option off the turn starts in purchase
    expect(game().phase).toBe("purchase");
  });

  it("RULE-START-OF-TURN and RULE-TWO-HIT: a damaged tank or battleship fights at full strength and is repaired, free, at the start of its owner's turn", () => {
    const s = at(game(), "A", "deploy");
    const bb = put(s, "battleship", "R", "arctic", { dmg: 1 });
    const tk = put(s, "tank", "R", "muscovy", { dmg: 1 });
    const gb = put(s, "battleship", "G", "baltic", { dmg: 1 });
    const credits = s.credits.R;
    const g = apply(s, { type: "endPhase" });
    expect(g.active).toBe("R");
    expect(U(g, bb.id)!.dmg).toBe(0);
    expect(U(g, tk.id)!.dmg).toBe(0);
    expect(U(g, gb.id)!.dmg).toBe(1); // another power's damage waits for its own turn
    expect(g.credits.R).toBeGreaterThanOrEqual(credits); // the repair is free (Lend-Lease may add, nothing is taken)
    // the first hit only damages; the damaged unit still rolls its full number
    let damaged = false;
    for (let seed = 1; seed < 80 && !damaged; seed++) {
      const b = at(game(seed), "B", "combat");
      clear(b, "n_sea");
      const ship = put(b, "battleship", "G", "n_sea");
      put(b, "destroyer", "B", "n_sea", { from: "approaches" });
      const d = round1(b, "n_sea");
      if (d.attRolls.filter((r) => r.hit).length !== 1) continue;
      damaged = true;
      expect(d.defCas).toEqual([expect.objectContaining({ unitId: ship.id, fate: "damaged" })]);
      const after = apply(b, { type: "fight", loc: "n_sea", mode: "round" });
      expect(U(after, ship.id)!.dmg).toBe(1);
      expect(need(after, "n_sea", ship.id, "def")).toBe(def("battleship").def_);
    }
    expect(damaged).toBe(true);
  });

  it("RULE-CONTROL: a territory stays its captor's with no units in it, and sea zones are never owned", () => {
    let s = at(game(), "G", "combat_move");
    clear(s, "black_earth");
    const inf = put(s, "infantry", "G", "vistula");
    s = go(s, { type: "move", unitIds: [inf.id], to: "black_earth" });
    expect(s.owners.black_earth).toBe("G");
    s.units = s.units.filter((u) => u.id !== inf.id);
    s = go(s, { type: "endPhase" }, { type: "endPhase" }, { type: "endPhase" }, { type: "endPhase" });
    expect(s.active).toBe("A");
    expect(s.owners.black_earth).toBe("G");
    expect(Object.keys(s.owners).filter(isSea)).toEqual([]);
  });

  it("RULE-NEUTRALS: neutral garrisons never move, and are hostile to both teams", () => {
    const s = game();
    const garrisons = Object.keys(RULES.regions).filter((id) => RULES.regions[id]!.owner === "N" && !RULES.regions[id]!.closed);
    expect(garrisons.length).toBeGreaterThan(0);
    for (const id of garrisons) {
      const n = count(s, "N", id);
      expect(n).toBeGreaterThanOrEqual(1);
      expect(n).toBeLessThanOrEqual(4); // 0.4.5: Iran starts with 4
      expect(s.units.filter((u) => u.loc === id && u.owner === "N").every((u) => u.type === "infantry")).toBe(true);
    }
    expect(hostileAt(s, "iberian_mesa", "Axis").length).toBeGreaterThan(0);
    expect(hostileAt(s, "iberian_mesa", "Allies").length).toBeGreaterThan(0);
    for (const p of POWERS) {
      const g = at(game(), p, "combat_move");
      const n = g.units.find((u) => u.owner === "N" && u.loc === "iberian_mesa")!;
      expect(reachable(g, n).size).toBe(0);
    }
  });

  it("RULE-INFANTRY and RULE-MOVE-LAND: infantry move 1 through friendly land, stop on entering enemy land, attack at 3 and defend at 4", () => {
    const s = at(game(), "G", "noncombat");
    const inf = put(s, "infantry", "G", "rhineland");
    const r = reachable(s, inf);
    for (const [loc, x] of r) { expect(landNeighbors("rhineland")).toContain(loc); expect(x.cost).toBe(1); }
    expect(r.size).toBeGreaterThan(0);
    // support moves never enter enemy land; attack moves may, and stop there
    const enemy = at(game(), "G", "noncombat");
    const i2 = put(enemy, "infantry", "G", "vistula", { moves: 2, m0: 2 });
    expect(reachable(enemy, i2).has("black_earth")).toBe(false);
    const cm = at(game(), "G", "combat_move");
    clear(cm, "black_earth", "volga");
    const i3 = put(cm, "infantry", "G", "vistula", { moves: 2, m0: 2 });
    expect(reachable(cm, i3).has("black_earth")).toBe(true);
    expect(reachable(cm, i3).has("volga")).toBe(false);
    const b = at(game(), "G", "combat");
    clear(b, "black_earth");
    const d = put(b, "infantry", "R", "black_earth");
    const a = put(b, "infantry", "G", "black_earth", { from: "vistula" });
    expect(need(b, "black_earth", a.id)).toBe(def("infantry").atk);
    expect(need(b, "black_earth", d.id, "def")).toBe(def("infantry").def_);
  });
});

describe("units", () => {
  it("RULE-ARTILLERY: each attacking artillery lifts one infantry by its support; none on defence", () => {
    const s = at(game(), "G", "combat");
    clear(s, "black_earth");
    for (let i = 0; i < 3; i++) put(s, "infantry", "R", "black_earth");
    const rArt = put(s, "artillery", "R", "black_earth");
    const inf = [put(s, "infantry", "G", "black_earth", { from: "vistula" }), put(s, "infantry", "G", "black_earth", { from: "vistula" }), put(s, "infantry", "G", "black_earth", { from: "vistula" })];
    const art = put(s, "artillery", "G", "black_earth", { from: "vistula" });
    const d = round1(s, "black_earth");
    const infNeeds = inf.map((u) => rollsOf(d.attRolls, u.id)[0]!.need).sort();
    expect(infNeeds).toEqual([def("infantry").atk, def("infantry").atk, def("infantry").atk + N.artillerySupport]);
    expect(rollsOf(d.attRolls, art.id)[0]!.need).toBe(def("artillery").atk);
    // a defending artillery supports no one
    for (const r of d.defRolls.filter((x) => x.type === "infantry")) expect(r.need).toBe(def("infantry").def_);
    expect(rollsOf(d.defRolls, rArt.id)[0]!.need).toBe(def("artillery").def_);
    // two artillery, two infantry: both supported
    const t = at(game(), "G", "combat");
    clear(t, "black_earth");
    put(t, "infantry", "R", "black_earth");
    const two = [put(t, "infantry", "G", "black_earth", { from: "vistula" }), put(t, "infantry", "G", "black_earth", { from: "vistula" })];
    put(t, "artillery", "G", "black_earth", { from: "vistula" }); put(t, "artillery", "G", "black_earth", { from: "vistula" });
    for (const u of two) expect(need(t, "black_earth", u.id)).toBe(def("infantry").atk + N.artillerySupport);
  });

  it("RULE-AA-GUN: never moves (not on foot, by transport, by imperial shipping or with Logistics), and fires one die at each attacking aircraft", () => {
    for (const ph of ["combat_move", "noncombat"] as Phase[]) {
      const s = at(game(), "G", ph);
      put(s, "transport", "G", "baltic", { moves: 2 });
      expect(reachable(s, put(s, "aa_gun", "G", "rhineland")).size).toBe(0);
    }
    const uk = at(game(), "B", "noncombat");
    expect(() => apply(uk, { type: "ukShip", unitId: put(uk, "aa_gun", "B", "nile_delta").id, to: "brit_isles" })).toThrow(/never moves/);
    const lg = at(game(), "B", "deploy");
    lg.tech.G = ["logistics"];
    const gun = put(lg, "aa_gun", "G", "rhineland", { moves: 0, m0: 0 }), foot = put(lg, "infantry", "G", "rhineland");
    const g = apply(lg, { type: "endPhase" });
    expect(g.active).toBe("G");
    expect(U(g, gun.id)!.moves).toBe(0);
    expect(U(g, foot.id)!.moves).toBe(def("infantry").move + N.techBonus);
    // in battle: one die per attacking aircraft, hitting on its number, and no regular die
    const b = at(game(), "B", "combat");
    clear(b, "vistula");
    const aa = put(b, "aa_gun", "G", "vistula"); put(b, "infantry", "G", "vistula");
    for (let i = 0; i < 4; i++) put(b, "fighter", "B", "vistula", { from: "brit_isles" });
    const d = round1(b, "vistula");
    const fire = d.pre.find((e) => e.kind === "aa")!;
    expect(fire.rolls).toHaveLength(4);
    expect(fire.rolls.every((r) => r.unitId === aa.id && r.need === N.aaGunHitOn)).toBe(true);
    expect(rollsOf(d.defRolls, aa.id).some((r) => r.hit)).toBe(false);
  });

  it("RULE-MOBILE-AA: moves 1 and may join an attack, fires at most its dice cap at the enemy's aircraft, and rides a transport as heavy cargo", () => {
    const s = at(game(), "G", "combat_move");
    clear(s, "black_earth");
    put(s, "infantry", "R", "black_earth");
    const m = put(s, "mobile_aa_gun", "G", "vistula");
    expect(reachable(s, m).has("black_earth")).toBe(true);
    expect(def("mobile_aa_gun").move).toBe(1);
    expect(isHeavy("mobile_aa_gun")).toBe(true);
    expect(cargoFits(["tank"], ["mobile_aa_gun"])).toBe(false);
    expect(cargoFits(["infantry"], ["mobile_aa_gun"])).toBe(true);
    // attacking, it fires at the defending aircraft before the first round, up to its cap
    const b = at(game(), "G", "combat");
    clear(b, "black_earth");
    for (let i = 0; i < 5; i++) put(b, "fighter", "R", "black_earth");
    const gun = put(b, "mobile_aa_gun", "G", "black_earth", { from: "vistula" });
    put(b, "infantry", "G", "black_earth", { from: "vistula" });
    const fire = round1(b, "black_earth").pre.find((e) => e.kind === "aa" && e.side === "attacker")!;
    expect(fire.rolls).toHaveLength(N.mobileAaMaxDice);
    expect(fire.rolls.every((r) => r.unitId === gun.id && r.need === N.mobileAaHitOn)).toBe(true);
  });

  it("RULE-CARRIER: holds 2 fighters (Japan 3), never a bomber, can't attack, and its fighters defend with it", () => {
    const s = game();
    const uk = put(s, "carrier", "B", "n_sea"), jp = put(s, "carrier", "J", "e_china");
    expect(carrierCap(s, uk)).toBe(2);
    expect(carrierCap(s, jp)).toBe(N.japanCarrierCapacity);
    expect(freeSlot(s, uk, "air", "bomber")).toBe(false);
    expect(freeSlot(s, uk, "air", "fighter")).toBe(true);
    put(s, "fighter", "B", "n_sea", { loadedOn: uk.id }); put(s, "fighter", "B", "n_sea", { loadedOn: uk.id });
    expect(freeSlot(s, uk, "air", "fighter")).toBe(false);
    expect(canLand(s, put(s, "fighter", "B", "brit_isles"), "n_sea")).toBe(false);
    // a carrier attacking rolls no hit; fighters aboard a defending carrier roll with it
    const b = at(game(), "G", "combat");
    clear(b, "n_sea");
    const cv = put(b, "carrier", "B", "n_sea");
    const f = put(b, "fighter", "B", "n_sea", { loadedOn: cv.id });
    put(b, "battleship", "G", "n_sea", { from: "baltic" });
    expect(battleSides(b, "n_sea").dfn.map((u) => u.id)).toContain(f.id);
    const d = round1(b, "n_sea");
    expect(rollsOf(d.defRolls, f.id)).toHaveLength(1);
    expect(rollsOf(d.defRolls, cv.id)[0]!.need).toBe(def("carrier").def_);
    const a = at(game(), "B", "combat");
    clear(a, "baltic");
    put(a, "destroyer", "G", "baltic");
    const acv = put(a, "carrier", "B", "baltic", { from: "n_sea" });
    put(a, "cruiser", "B", "baltic", { from: "n_sea" });
    expect(rollsOf(round1(a, "baltic").attRolls, acv.id).some((r) => r.hit)).toBe(false);
  });
});

describe("seasons, combat and capture", () => {
  it("RULE-SEASONS: one season a round from Spring 1942, every fourth round winter; Russian Winter applies with the ice option off, the Arctic convoys close only with it on", () => {
    expect(seasonOf(1).label).toBe(`Spring ${N.firstYear}`);
    for (let r = 1; r <= 16; r++) expect(seasonOf(r).winter).toBe(r % N.roundsPerYear === 0);
    expect(seasonOf(5).year).toBe(N.firstYear + 1);
    const winter = (toggles: Partial<GameState["toggles"]>) => {
      const s = at(game(1, toggles), "G", "combat");
      s.round = N.roundsPerYear;
      clear(s, "black_earth", ...LEND_LEASE_ROUTES.find((r) => r.id === "arctic")!.zones);
      const d = put(s, "infantry", "R", "black_earth");
      put(s, "infantry", "G", "black_earth", { from: "vistula" });
      return { s, d };
    };
    for (const ice of [true, false]) {
      const { s, d } = winter({ arctic_winter: ice });
      expect(arcticFrozen(s)).toBe(ice);
      expect(need(s, "black_earth", d.id, "def")).toBe(def("infantry").def_ + N.russianWinterBonus);
      expect(lendLeaseStatus(s).routes.find((r) => r.id === "arctic")!.open).toBe(!ice);
    }
  });

  it("RULE-COMBAT-SEQUENCE: anti-air fire comes before bombardment; units hit in a round still roll in it", () => {
    const s = at(game(2), "J", "combat");
    clear(s, "s_china", "mekong_delta");
    put(s, "transport", "J", "s_china", { moves: 0 });
    put(s, "infantry", "J", "mekong_delta", { moves: 0, unloaded: true, from: "s_china" });
    put(s, "fighter", "J", "mekong_delta", { from: "treaty_coast" });
    put(s, "battleship", "J", "s_china", { moves: 0 });
    put(s, "aa_gun", "N", "mekong_delta"); put(s, "infantry", "N", "mekong_delta");
    s.battles.mekong_delta = { round: 0, done: false, amphibFrom: "s_china" };
    const kinds = round1(s, "mekong_delta").pre.map((e) => e.kind);
    expect(kinds.indexOf("aa")).toBeGreaterThanOrEqual(0);
    expect(kinds.indexOf("aa")).toBeLessThan(kinds.indexOf("bombard"));
    let both = false;
    for (let seed = 1; seed < 80 && !both; seed++) {
      const b = at(game(seed), "G", "combat");
      clear(b, "black_earth");
      for (let i = 0; i < 3; i++) { put(b, "infantry", "R", "black_earth"); put(b, "infantry", "G", "black_earth", { from: "vistula" }); }
      const d = round1(b, "black_earth");
      const deadDef = d.defCas.filter((c) => c.fate === "destroyed").map((c) => c.unitId);
      if (!deadDef.length) continue;
      both = true;
      for (const id of deadDef) expect(rollsOf(d.defRolls, id)).toHaveLength(1);
    }
    expect(both).toBe(true);
  });

  it("RULE-CAPTURE: a won battle captures only with a land unit alive there; aircraft alone never capture", () => {
    let air = false, land = false;
    for (let seed = 1; seed < 80 && !(air && land); seed++) {
      const s = at(game(seed), "G", "combat");
      clear(s, "black_earth");
      put(s, "infantry", "R", "black_earth");
      put(s, "fighter", "G", "black_earth", { from: "vistula" }); put(s, "fighter", "G", "black_earth", { from: "vistula" });
      const g = apply(s, { type: "fight", loc: "black_earth", mode: "all" });
      if (g.lastReport?.outcome === "attacker_won") { air = true; expect(g.owners.black_earth).toBe("R"); }
      const t = at(game(seed), "G", "combat");
      clear(t, "black_earth");
      put(t, "infantry", "R", "black_earth");
      put(t, "tank", "G", "black_earth", { from: "vistula" }); put(t, "tank", "G", "black_earth", { from: "vistula" });
      const h = apply(t, { type: "fight", loc: "black_earth", mode: "all" });
      if (h.lastReport?.outcome === "attacker_won") { land = true; expect(h.owners.black_earth).toBe("G"); expect(h.takenThisTurn).toContain("black_earth"); }
    }
    expect(air && land).toBe(true);
  });

  it("RULE-EMPTY-NEUTRAL: land units walking into an empty neutral capture it on the spot, free, and no neighbour reinforces", () => {
    let s = at(game(), "G", "combat_move");
    clear(s, "anatolian_plateau");
    const before = s.credits.G, levant = count(s, "N", "levant");
    const inf = put(s, "infantry", "G", "danube");
    s = go(s, { type: "move", unitIds: [inf.id], to: "anatolian_plateau" });
    expect(s.owners.anatolian_plateau).toBe("G");
    expect(s.credits.G).toBe(before);
    expect(s.neutralPaid).toEqual([]);
    expect(count(s, "N", "levant")).toBe(levant);
    // the same move into the occupied neutral costs the penalty and reinforces the neighbours
    let t = at(game(), "G", "combat_move");
    t.credits.G = 20;
    const i2 = put(t, "infantry", "G", "danube");
    t = go(t, { type: "move", unitIds: [i2.id], to: "anatolian_plateau" });
    expect(t.credits.G).toBe(20 - N.neutralPenalty);
    expect(count(t, "N", "levant")).toBe(levant + N.neutralReinforcement);
  });

  it("RULE-REPAIR: in purchase a power repairs its own facility at 1 credit a point, never another's, never in another phase", () => {
    const mk = (credits: number, phase: Phase = "purchase") => {
      const s = at(game(), "G", phase);
      s.facilities = { ...facilityMap(s), rhineland: { damage: 3 }, muscovy: { damage: 2 } };
      s.credits.G = credits;
      return s;
    };
    const g = apply(mk(10), { type: "repair", at: "rhineland", points: 2 });
    expect(facilityDamage(g, "rhineland")).toBe(1);
    expect(g.credits.G).toBe(8);
    const all = apply(mk(10), { type: "repair", at: "rhineland", points: 9 });
    expect(facilityDamage(all, "rhineland")).toBe(0);
    expect(all.credits.G).toBe(7);
    expect(() => apply(mk(2), { type: "repair", at: "rhineland", points: 3 })).toThrow(/Not enough credits/);
    expect(() => apply(mk(10), { type: "repair", at: "muscovy", points: 1 })).toThrow(/your own/);
    expect(() => apply(mk(10, "combat_move"), { type: "repair", at: "rhineland", points: 1 })).toThrow(/purchase phase/);
  });
});

describe("national abilities and research", () => {
  /** Russia's turn starts (the US ends its deploy): how many infantry stand at Moscow afterwards. */
  const levyAt = (toggles: Partial<GameState["toggles"]>) => {
    const s = at(game(1, toggles), "A", "deploy");
    const n = count(s, "R", "muscovy");
    return count(apply(s, { type: "endPhase" }), "R", "muscovy") - n;
  };
  const winterDef = (toggles: Partial<GameState["toggles"]>) => {
    const s = at(game(1, toggles), "G", "combat");
    s.round = N.roundsPerYear;
    clear(s, "black_earth");
    const d = put(s, "infantry", "R", "black_earth");
    put(s, "infantry", "G", "black_earth", { from: "vistula" });
    return need(s, "black_earth", d.id, "def");
  };
  const japanAtSea = (toggles: Partial<GameState["toggles"]>) => {
    const s = at(game(1, toggles), "J", "combat");
    clear(s, "e_china");
    put(s, "destroyer", "A", "e_china");
    return need(s, "e_china", put(s, "fighter", "J", "e_china", { from: "rising_isles" }).id);
  };
  const blitz = (toggles: Partial<GameState["toggles"]>) => {
    const s = at(game(1, toggles), "G", "combat");
    clear(s, "black_earth");
    put(s, "infantry", "R", "black_earth");
    return need(s, "black_earth", put(s, "tank", "G", "black_earth", { from: "vistula" }).id);
  };

  it("RULE-POWER-ABILITIES: with the option off every national ability is gone", () => {
    const on = game(), off = game(1, { power_abilities: false });
    // Japan: carrier air groups and the fighter bonus at sea
    expect(carrierCap(on, put(on, "carrier", "J", "e_china"))).toBe(N.japanCarrierCapacity);
    expect(carrierCap(off, put(off, "carrier", "J", "e_china"))).toBe(carrierCap(off, put(off, "carrier", "B", "n_sea")));
    expect(japanAtSea({})).toBe(def("fighter").atk + N.japanFighterSeaBonus);
    expect(japanAtSea({ power_abilities: false })).toBe(def("fighter").atk);
    // UK: cheap transports and imperial shipping
    expect(unitCost(on, "B", "transport")).toBe(N.ukTransportCost);
    expect(unitCost(off, "B", "transport")).toBe(def("transport").cost);
    const uk = at(game(1, { power_abilities: false }), "B", "noncombat");
    expect(() => apply(uk, { type: "ukShip", unitId: put(uk, "infantry", "B", "nile_delta").id, to: "brit_isles" })).toThrow(/Only the UK has imperial shipping/);
    // Germany: Blitzkrieg
    expect(blitz({})).toBe(N.blitzkriegAttack);
    expect(blitz({ power_abilities: false })).toBe(def("tank").atk);
    // US: mobilisation (and with it Lend-Lease), the facility bonus and cheaper research
    on.round = off.round = 6;
    expect(usMobilisation(on)).toBeGreaterThan(0);
    expect(usMobilisation(off)).toBe(0);
    expect(lendLeaseStatus(off).aid).toBe(0);
    expect(facilityMax(on, "atl_seaboard")).toBe(RULES.regions.atl_seaboard!.income + N.usFacilityBonus);
    expect(facilityMax(off, "atl_seaboard")).toBe(RULES.regions.atl_seaboard!.income);
    expect(researchCost(on, "A")).toBe(N.researchCostUS);
    expect(researchCost(off, "A")).toBe(N.researchCost);
    // Russia: mass levy, scorched earth and Russian Winter
    expect(levyAt({ power_abilities: false })).toBe(0);
    on.owners.black_earth = off.owners.black_earth = "G";
    expect(regionIncome(off, "black_earth")).toBe(RULES.regions.black_earth!.income);
    expect(winterDef({ power_abilities: false })).toBe(def("infantry").def_);
  });

  it("RULE-POWER-RUSSIA: mass levy, scorched earth and Russian Winter all apply with the option on", () => {
    expect(levyAt({})).toBe(N.massLevyPerFacility);
    const s = game();
    s.owners.black_earth = "G";
    expect(regionIncome(s, "black_earth")).toBe(Math.ceil(RULES.regions.black_earth!.income / N.scorchedEarthDivisor));
    expect(winterDef({})).toBe(def("infantry").def_ + N.russianWinterBonus);
  });

  it("RULE-TECH-LONG-RANGE: the owner's fighters and bombers move 1 more from the start of its turn", () => {
    const s = at(game(), "B", "deploy");
    s.tech.G = ["long_range"];
    const f = put(s, "fighter", "G", "rhineland"), b = put(s, "bomber", "G", "rhineland"), t = put(s, "tank", "G", "rhineland");
    const g = apply(s, { type: "endPhase" });
    expect(g.active).toBe("G");
    expect(U(g, f.id)!.moves).toBe(def("fighter").move + N.techBonus);
    expect(U(g, b.id)!.moves).toBe(def("bomber").move + N.techBonus);
    expect(U(g, t.id)!.moves).toBe(def("tank").move);
    expect(maxMoves(g, U(g, f.id)!)).toBe(def("fighter").move + N.techBonus);
    const plain = game();
    expect(maxMoves(plain, put(plain, "fighter", "G", "rhineland"))).toBe(def("fighter").move);
  });

  it("RULE-TECH-KAMIKAZE: aircraft may attack with no landing in range, and are lost if they can't land", () => {
    const mk = (tech: boolean) => {
      const s = at(game(), "G", "combat_move");
      clear(s, "black_earth");
      put(s, "infantry", "R", "black_earth");
      if (tech) s.tech.G = ["kamikaze"];
      return { s, f: put(s, "fighter", "G", "vistula", { moves: 1, m0: 1 }) };
    };
    const plain = mk(false);
    expect(attackMoveBlock(plain.s, plain.f, "black_earth")).toBe(KAMIKAZE_MSG);
    expect(() => apply(plain.s, { type: "move", unitIds: [plain.f.id], to: "black_earth" })).toThrow();
    const k = mk(true);
    expect(attackMoveBlock(k.s, k.f, "black_earth")).toBeNull();
    const moved = apply(k.s, { type: "move", unitIds: [k.f.id], to: "black_earth" });
    expect(U(moved, k.f.id)!.loc).toBe("black_earth");
    // after the battle, still with nowhere to land at the end of support moves: lost
    const end = at(game(), "G", "noncombat");
    end.tech.G = ["kamikaze"];
    end.owners.black_earth = "G"; end.takenThisTurn = ["black_earth"];
    const f = put(end, "fighter", "G", "black_earth", { moves: 0, m0: 1, from: "vistula", attackMoved: true });
    expect(U(apply(end, { type: "endPhase" }), f.id)).toBeUndefined();
  });

  it("RULE-TECH-SONAR: every destroyer die gets +1 while an enemy submarine is in the battle, attacking or defending", () => {
    const atk = (enemy: UnitType, sonar: boolean) => {
      const s = at(game(), "G", "combat");
      clear(s, "n_sea");
      put(s, enemy, "B", "n_sea");
      if (sonar) s.tech.G = ["sonar"];
      return need(s, "n_sea", put(s, "destroyer", "G", "n_sea", { from: "baltic" }).id);
    };
    expect(atk("submarine", true)).toBe(def("destroyer").atk + N.techBonus);
    expect(atk("submarine", false)).toBe(def("destroyer").atk);
    expect(atk("cruiser", true)).toBe(def("destroyer").atk);
    const d = at(game(), "G", "combat");
    clear(d, "n_sea");
    d.tech.B = ["sonar"];
    const dd = put(d, "destroyer", "B", "n_sea");
    put(d, "submarine", "G", "n_sea", { from: "baltic" });
    // the forecast hides unseen enemy research (RULE-RESEARCH), so read the real dice
    expect(rollsOf(round1(d, "n_sea").defRolls, dd.id)[0]!.need).toBe(def("destroyer").def_ + N.techBonus);
  });
});

describe("victory and options", () => {
  it("RULE-ELIMINATION: after income a team wins at once when the other team owns no facility at all", () => {
    const axisOnly = (keep: string[] = []) => {
      const s = at(game(), "G", "deploy");
      s.facilities = Object.fromEntries(Object.entries(facilityMap(s)).filter(([id]) => keep.includes(id) || (s.owners[id] !== "N" && teamOf(s.owners[id] as PowerId) === "Axis")));
      return apply(s, { type: "endPhase" });
    };
    const won = axisOnly();
    expect(won.winner).toBe("Axis");
    expect(won.winReason).toMatch(/eliminated/);
    const one = axisOnly(["brit_isles"]);
    expect(one.winner).toBeNull();
    expect(one.active).toBe("A");
  });

  it("RULE-OPTIONS: options are set when the game is created and hold for the whole game", () => {
    const s = newGame(1);
    expect(s.toggles).toEqual(RULES.toggles);
    expect(s.toggles.victory_vp).toBe(10);
    expect(s.toggles.turn_limit).toBe(16);
    const custom = newGame(1, { research: false, neutral_penalty: false, loot: false });
    let g = custom;
    for (let i = 0; i < 5; i++) g = apply(g, { type: "endPhase" });
    expect(g.active).toBe("B");
    expect(g.toggles).toEqual(custom.toggles);
    expect(g.phase).toBe("purchase"); // research off: no research phase
    // the neutral penalty off: an occupied neutral costs nothing and no neighbour reinforces
    let t = at(game(1, { neutral_penalty: false }), "G", "combat_move");
    t.credits.G = 20;
    const levant = count(t, "N", "levant");
    const inf = put(t, "infantry", "G", "danube");
    t = apply(t, { type: "move", unitIds: [inf.id], to: "anatolian_plateau" });
    expect(t.credits.G).toBe(20);
    expect(count(t, "N", "levant")).toBe(levant);
  });
});
