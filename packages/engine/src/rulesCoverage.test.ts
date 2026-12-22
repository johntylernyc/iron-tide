// Engine tests for rules the 0.4.2 audit found played correctly but untested (#270). Each test name starts with its rule
// ID, so the drift check (packages/rulebook) sees that the rule has an engine test.
import { describe, expect, it } from "vitest";
import raw from "./data/ironTide.json";
import {
  newGame, apply, RULES, def, facilityMap, facilityDamage, reachable, previewBattle, battleSides, regionIncome, incomeOf,
  deployBlock, isSea, POWERS,
} from "./index";
import { flakNeed } from "./combat";
import { RULE_NUMBERS as N } from "./ruleConstants";
import type { Action, DieRoll, GameState, PowerId, Phase, RoundDetail, Unit, UnitType } from "./types";

let seq = 0;
/** Put a unit on the board. `from` defaults to where it stands (it has not moved this turn). */
function put(s: GameState, type: UnitType, owner: PowerId | "N", loc: string, extra: Partial<Unit> = {}): Unit {
  const m = def(type).move;
  const u: Unit = { id: `y${++seq}`, type, owner, loc, dmg: 0, moves: m, m0: m, from: loc, ...extra };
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
const round1 = (s: GameState, loc: string): RoundDetail => apply(s, { type: "fight", loc, mode: "round" }).lastReport!.history![0]!;
const allRolls = (d: RoundDetail): DieRoll[] => [...d.pre.flatMap((e) => e.rolls), ...d.attRolls, ...d.defRolls];
const need = (s: GameState, loc: string, id: string, side: "att" | "def" = "att") =>
  (previewBattle(s, loc) as { att: { id: string; need: number }[]; def: { id: string; need: number }[] })[side].find((r) => r.id === id)!.need;

describe("rules the audit found untested", () => {
  it("RULE-TANK blitz: a tank drives through empty enemy land, capturing it, and is stopped by a defender; infantry never blitz", () => {
    let s = at(game(), "G", "combat_move");
    clear(s, "vistula", "black_earth", "volga");
    const tank = put(s, "tank", "G", "vistula");
    expect(reachable(s, tank).has("volga")).toBe(true);
    s = go(s, { type: "move", unitIds: [tank.id], to: "volga" });
    expect(s.owners.black_earth).toBe("G");
    expect(s.owners.volga).toBe("G");
    // a defender in the first territory stops the tank there
    const t = at(game(), "G", "combat_move");
    clear(t, "vistula", "black_earth", "volga");
    put(t, "infantry", "R", "black_earth");
    const t2 = put(t, "tank", "G", "vistula");
    expect(reachable(t, t2).has("black_earth")).toBe(true);
    expect(reachable(t, t2).has("volga")).toBe(false);
    // infantry with two moves still stop in the first enemy territory
    const u = at(game(), "G", "combat_move");
    clear(u, "vistula", "black_earth", "volga");
    const inf = put(u, "infantry", "G", "vistula", { moves: 2, m0: 2 });
    expect(reachable(u, inf).has("black_earth")).toBe(true);
    expect(reachable(u, inf).has("volga")).toBe(false);
  });

  it("RULE-TURN-SKIP: a power with no income and no units is skipped, and plays again once it has a territory back", () => {
    const s = at(game(), "R", "deploy");
    for (const id of Object.keys(RULES.regions)) if (s.owners[id] === "J") s.owners[id] = "G";
    s.units = s.units.filter((u) => u.owner !== "J");
    expect(POWERS[0]).toBe("J");
    const next = apply(s, { type: "endPhase" });
    expect(next.winner).toBeNull();
    expect(next.active).toBe("B");
    // Japan gets a territory back: it has income again, so it plays
    s.owners.formosa = "J";
    expect(apply(s, { type: "endPhase" }).active).toBe("J");
  });

  it("RULE-TURN-SKIP and RULE-INCOME: a power without its capital collects its income after halving", () => {
    const s = at(game(), "B", "deploy");
    s.owners.brit_isles = "G";
    const gross = Object.keys(RULES.regions).filter((id) => s.owners[id] === "B").reduce((n, id) => n + regionIncome(s, id), 0);
    const before = s.credits.B;
    const after = apply(s, { type: "endPhase" });
    expect(after.credits.B - before).toBe(Math.floor(gross / N.capitalLossDivisor));
    expect(after.active).toBe("G");
  });

  it("RULE-DICE: a die hits at or under its number, numbers never pass the cap, and a unit with no attack never rolls a hit", () => {
    for (let seed = 1; seed <= 6; seed++) {
      const s = at(game(seed), "G", "combat");
      clear(s, "black_earth");
      for (let i = 0; i < 4; i++) put(s, "infantry", "R", "black_earth");
      put(s, "aa_gun", "R", "black_earth");
      for (let i = 0; i < 3; i++) put(s, "infantry", "G", "black_earth", { from: "vistula" });
      put(s, "artillery", "G", "black_earth", { from: "vistula" });
      put(s, "tank", "G", "black_earth", { from: "vistula" });
      put(s, "mobile_aa_gun", "G", "black_earth", { from: "vistula" });
      const d = round1(s, "black_earth");
      for (const r of allRolls(d)) {
        expect(r.need).toBeLessThanOrEqual(N.hitCap);
        if (r.need > 0) expect(r.hit).toBe(r.roll <= r.need);
        else expect(r.hit).toBe(false);
      }
      // the mobile gun has no attack die: it rolls nothing that can hit in the regular round
      expect(d.attRolls.filter((r) => r.type === "mobile_aa_gun").every((r) => r.need === 0 && !r.hit)).toBe(true);
    }
    // the cap: a bonus never lifts a number above it
    const inf = RULES.units.infantry, atk0 = inf.atk;
    try {
      inf.atk = N.hitCap - 1;
      const s = at(game(), "G", "combat");
      clear(s, "black_earth");
      put(s, "infantry", "R", "black_earth");
      const i = put(s, "infantry", "G", "black_earth", { from: "vistula" });
      put(s, "artillery", "G", "black_earth", { from: "vistula" });
      expect(need(s, "black_earth", i.id)).toBe(N.hitCap);
    } finally { inf.atk = atk0; }
  });

  it("RULE-UNITS: the unit table is the ruleset's, and battles roll those numbers", () => {
    for (const [t, u] of Object.entries((raw as { units: Record<string, unknown> }).units)) expect(RULES.units[t as UnitType]).toEqual(u);
    const s = at(game(), "B", "combat");
    clear(s, "gaulmark");
    const types: UnitType[] = ["infantry", "artillery", "tank", "fighter", "bomber"];
    const att = types.map((t) => put(s, t, "B", "gaulmark", { from: "brit_isles" }));
    const dfn = types.map((t) => put(s, t, "G", "gaulmark"));
    // one artillery supports one infantry: drop the infantry so every attacker rolls its own number
    s.units = s.units.filter((u) => u.id !== att[0]!.id);
    for (const u of att.slice(1)) expect(need(s, "gaulmark", u.id)).toBe(def(u.type).atk);
    for (const u of dfn) expect(need(s, "gaulmark", u.id, "def")).toBe(def(u.type).def_);
  });

  it("RULE-ARCTIC-ICE: in winter no ship enters a frozen zone, iced-in ships can't attack and only sail to their exit, and aircraft hit them easier", () => {
    const s = at(game(), "G", "combat_move");
    s.round = N.roundsPerYear; // winter
    clear(s, "norwegian", "arctic", "n_sea");
    const dd = put(s, "destroyer", "G", "norwegian");
    expect(reachable(s, dd).has("arctic")).toBe(false);
    expect(reachable(s, dd).has("n_sea")).toBe(true);
    const iced = put(s, "cruiser", "G", "arctic");
    expect([...reachable(s, iced).keys()]).toEqual(["norwegian"]);
    // in the spring the zone is open again
    const spring = at(game(), "G", "combat_move");
    clear(spring, "norwegian", "arctic");
    expect(reachable(spring, put(spring, "destroyer", "G", "norwegian")).has("arctic")).toBe(true);
    // a battle in the ice: the iced-in cruiser has no attack, aircraft attack at +iceAirBonus
    const b = at(game(), "G", "combat");
    b.round = N.roundsPerYear;
    clear(b, "norwegian", "arctic");
    put(b, "destroyer", "R", "arctic");
    const cr = put(b, "cruiser", "G", "arctic");
    const ftr = put(b, "fighter", "G", "arctic", { from: "northlands" });
    expect(need(b, "arctic", cr.id)).toBe(0);
    expect(need(b, "arctic", ftr.id)).toBe(def("fighter").atk + N.iceAirBonus);
  });

  it("RULE-LOOT: capturing an enemy facility seizes part of its bank, rounded down; not with the option off, nor without a facility", () => {
    const take = (toggles: Partial<GameState["toggles"]>, target: string) => {
      const s = at(game(1, toggles), "G", "combat_move");
      clear(s, "volga", target);
      s.owners.volga = "G";
      s.credits.R = 15; s.credits.G = 0;
      const inf = put(s, "infantry", "G", "volga");
      return go(s, { type: "move", unitIds: [inf.id], to: target });
    };
    const g = take({}, "ural_belt");
    expect(g.owners.ural_belt).toBe("G");
    expect(g.credits.G).toBe(Math.floor(15 / N.lootDivisor));
    expect(g.credits.R).toBe(15 - Math.floor(15 / N.lootDivisor));
    const off = take({ loot: false }, "ural_belt");
    expect(off.owners.ural_belt).toBe("G");
    expect(off.credits.G).toBe(0);
    expect(off.credits.R).toBe(15);
    const plain = take({}, "caucasian_spine");
    expect(plain.owners.caucasian_spine).toBe("G");
    expect(plain.credits.R).toBe(15);
  });

  it("RULE-POWER-GERMANY Blitzkrieg: a German tank from German land attacks at the Blitzkrieg number in round 1 only; Heavy tanks don't add", () => {
    const s = at(game(), "G", "combat");
    clear(s, "volga");
    for (let i = 0; i < 3; i++) put(s, "infantry", "R", "volga");
    const away = put(s, "tank", "G", "volga", { from: "black_earth" }); // started on Russian land
    const home = put(s, "tank", "G", "volga", { from: "rhineland" });
    expect(need(s, "volga", away.id)).toBe(def("tank").atk);
    expect(need(s, "volga", home.id)).toBe(N.blitzkriegAttack);
    s.tech.G = ["heavy_tanks"];
    expect(need(s, "volga", home.id)).toBe(Math.max(N.blitzkriegAttack, def("tank").atk + N.techBonus));
    expect(need(s, "volga", away.id)).toBe(def("tank").atk + N.techBonus);
    s.tech.G = [];
    s.battles.volga = { round: 1, done: false };
    expect(need(s, "volga", home.id)).toBe(def("tank").atk);
    const off = at(game(1, { power_abilities: false }), "G", "combat");
    clear(off, "volga");
    put(off, "infantry", "R", "volga");
    expect(need(off, "volga", put(off, "tank", "G", "volga", { from: "rhineland" }).id)).toBe(def("tank").atk);
  });

  it("RULE-TECH-RADAR: Radar raises both guns' hit numbers, in a battle's anti-air fire too", () => {
    const s = game();
    const fixed = put(s, "aa_gun", "G", "rhineland"), mobile = put(s, "mobile_aa_gun", "G", "rhineland");
    expect(flakNeed(s, fixed)).toBe(N.aaGunHitOn);
    s.tech.G = ["radar"];
    expect(flakNeed(s, fixed)).toBe(N.aaGunHitOn + N.techBonus);
    expect(flakNeed(s, mobile)).toBe(N.mobileAaHitOn + N.techBonus);
    for (const gun of ["aa_gun", "mobile_aa_gun"] as const) {
      const b = at(game(), "B", "combat");
      clear(b, "vistula");
      b.tech.G = ["radar"];
      put(b, gun, "G", "vistula"); put(b, "infantry", "G", "vistula");
      for (let i = 0; i < 2; i++) put(b, "fighter", "B", "vistula", { from: "brit_isles" });
      const aa = round1(b, "vistula").pre.find((e) => e.kind === "aa")!;
      expect(aa.rolls.every((r) => r.need === (gun === "aa_gun" ? N.aaGunHitOn : N.mobileAaHitOn) + N.techBonus)).toBe(true);
    }
  });

  it("RULE-TECH-FORTIFIED: infantry defend higher in a territory with a facility, and only there", () => {
    const defNeeds = (loc: string) => {
      const s = at(game(), "G", "combat");
      clear(s, loc);
      s.tech.R = ["fortified_hubs"];
      for (let i = 0; i < 2; i++) put(s, "infantry", "R", loc);
      put(s, "tank", "G", loc, { from: "vistula" });
      return round1(s, loc).defRolls.filter((r) => r.type === "infantry").map((r) => r.need);
    };
    expect(defNeeds("muscovy").every((n) => n === def("infantry").def_ + N.techBonus)).toBe(true);
    expect(defNeeds("volga").every((n) => n === def("infantry").def_)).toBe(true);
  });

  it("RULE-POWER-UK imperial shipping: one UK land unit between two coastal UK territories in support moves, once a turn, never into enemy units", () => {
    let s = at(game(), "B", "noncombat");
    const a = put(s, "infantry", "B", "nile_delta"), b = put(s, "infantry", "B", "nile_delta");
    s = apply(s, { type: "ukShip", unitId: a.id, to: "brit_isles" });
    expect(s.units.find((u) => u.id === a.id)!.loc).toBe("brit_isles");
    expect(() => apply(s, { type: "ukShip", unitId: b.id, to: "raj" })).toThrow(/Already used/);
    const t = at(game(), "B", "noncombat");
    put(t, "infantry", "G", "raj");
    expect(() => apply(t, { type: "ukShip", unitId: put(t, "infantry", "B", "nile_delta").id, to: "raj" })).toThrow(/Enemy units/);
    const c = at(game(), "B", "combat_move");
    expect(() => apply(c, { type: "ukShip", unitId: put(c, "infantry", "B", "nile_delta").id, to: "brit_isles" })).toThrow(/support move/);
  });

  it("R042-05 scorched earth: an ally holding Russia's original land collects half its income too, rounded up", () => {
    const s = at(game(), "B", "deploy");
    s.owners.black_earth = "B";
    expect(regionIncome(s, "black_earth")).toBe(Math.ceil(RULES.regions.black_earth!.income / N.scorchedEarthDivisor));
    const before = s.credits.B, inc = incomeOf(s, "B");
    expect(apply(s, { type: "endPhase" }).credits.B - before).toBe(inc);
    s.owners.black_earth = "R";
    expect(regionIncome(s, "black_earth")).toBe(RULES.regions.black_earth!.income);
  });

  it("RULE-FIRST-STRIKE: without an enemy destroyer subs fire first and their victims never roll; a destroyer cancels it", () => {
    let found = false;
    for (let seed = 1; seed < 60 && !found; seed++) {
      const s = at(game(seed), "G", "combat");
      clear(s, "n_sea");
      for (let i = 0; i < 3; i++) put(s, "submarine", "G", "n_sea", { from: "baltic" });
      put(s, "cruiser", "B", "n_sea"); put(s, "cruiser", "B", "n_sea");
      const d = round1(s, "n_sea");
      const fs = d.pre.find((e) => e.kind === "first_strike" && e.side === "attacker");
      expect(fs).toBeTruthy();
      const sunk = fs!.casualties.filter((c) => c.fate === "destroyed").map((c) => c.unitId);
      if (!sunk.length) continue;
      found = true;
      for (const id of sunk) expect(d.defRolls.some((r) => r.unitId === id)).toBe(false);
    }
    expect(found).toBe(true);
    const s = at(game(), "G", "combat");
    clear(s, "n_sea");
    put(s, "submarine", "G", "n_sea", { from: "baltic" });
    put(s, "destroyer", "B", "n_sea");
    const d = round1(s, "n_sea");
    expect(d.pre.some((e) => e.kind === "first_strike" && e.side === "attacker")).toBe(false);
  });

  it("RULE-AA-FIRE: one gun fires per side, the fixed one first; it fires at every attacking aircraft, a mobile gun at most its dice cap; hit aircraft never roll", () => {
    const fight = (guns: UnitType[], planes: number, seed = 3) => {
      const s = at(game(seed), "B", "combat");
      clear(s, "vistula");
      const g = guns.map((t) => put(s, t, "G", "vistula"));
      put(s, "infantry", "G", "vistula");
      for (let i = 0; i < planes; i++) put(s, "bomber", "B", "vistula", { from: "brit_isles" });
      return { d: round1(s, "vistula"), g };
    };
    const both = fight(["mobile_aa_gun", "aa_gun"], 5);
    const aa = both.d.pre.filter((e) => e.kind === "aa" && e.side === "defender");
    expect(aa).toHaveLength(1);
    expect(aa[0]!.rolls).toHaveLength(5);
    expect(aa[0]!.rolls.every((r) => r.unitId === both.g[1]!.id)).toBe(true);
    const mob = fight(["mobile_aa_gun"], 5);
    expect(mob.d.pre.find((e) => e.kind === "aa")!.rolls).toHaveLength(N.mobileAaMaxDice);
    for (let seed = 1; seed < 30; seed++) {
      const { d } = fight(["aa_gun"], 5, seed);
      const down = d.pre.find((e) => e.kind === "aa")!.casualties.map((c) => c.unitId);
      for (const id of down) expect(d.attRolls.some((r) => r.unitId === id)).toBe(false);
    }
  });

  it("RULE-BOMBARDMENT: eight ships shelling a landing of one troop never cause more than one hit", () => {
    let most = 0, hitDice = 0;
    for (let seed = 1; seed < 60; seed++) {
      const s = at(game(seed), "J", "combat");
      clear(s, "s_china", "mekong_delta");
      put(s, "transport", "J", "s_china", { moves: 0 });
      put(s, "infantry", "J", "mekong_delta", { moves: 0, unloaded: true, from: "s_china" });
      for (let i = 0; i < 4; i++) { put(s, "battleship", "J", "s_china", { moves: 0 }); put(s, "cruiser", "J", "s_china", { moves: 0 }); }
      for (let i = 0; i < 8; i++) put(s, "infantry", "N", "mekong_delta", { moves: 0 });
      s.battles.mekong_delta = { round: 0, done: false, amphibFrom: "s_china" };
      const pre = round1(s, "mekong_delta").pre.find((e) => e.kind === "bombard")!;
      expect(pre.rolls).toHaveLength(8 * N.bombardShotsPerShip);
      hitDice = Math.max(hitDice, pre.rolls.filter((r) => r.hit).length);
      most = Math.max(most, pre.casualties.length);
    }
    expect(hitDice).toBeGreaterThan(1);
    expect(most).toBe(1);
  });

  it("RULE-ALLIED-COMBAT: allied units in the same zone defend together", () => {
    const s = at(game(), "G", "combat");
    clear(s, "n_sea");
    const b = put(s, "cruiser", "B", "n_sea"), a = put(s, "destroyer", "A", "n_sea");
    put(s, "battleship", "G", "n_sea", { from: "baltic" });
    expect(battleSides(s, "n_sea").dfn.map((u) => u.id).sort()).toEqual([a.id, b.id].sort());
    const d = round1(s, "n_sea");
    expect(new Set(d.defRolls.map((r) => r.owner))).toEqual(new Set(["A", "B"]));
  });

  it("RULE-FACILITY-CAPTURE: a captured facility keeps its damage, and its new owner can't deploy there until its next turn", () => {
    let s = at(game(), "G", "combat_move");
    clear(s, "volga", "ural_belt");
    s.owners.volga = "G";
    s.facilities = { ...facilityMap(s), ural_belt: { damage: 2 } };
    const inf = put(s, "infantry", "G", "volga");
    s = go(s, { type: "move", unitIds: [inf.id], to: "ural_belt" });
    expect(s.owners.ural_belt).toBe("G");
    expect(facilityDamage(s, "ural_belt")).toBe(2);
    s.phase = "deploy";
    expect(s.heldHubs).not.toContain("ural_belt");
    expect(deployBlock(s, "infantry", "ural_belt")).toMatch(/held since your turn began/);
  });

  it("RULE-TRANSPORT-UNLOADING: troops aboard a transport that fought a sea battle may still unload in support moves (ruling 2, #270)", () => {
    let done: GameState | null = null, tr: Unit | null = null, cargo: Unit[] = [];
    for (let seed = 1; seed < 40 && !done; seed++) {
      let s = at(game(seed), "B", "combat_move");
      clear(s, "n_sea", "approaches");
      tr = put(s, "transport", "B", "n_sea");
      cargo = [put(s, "infantry", "B", "n_sea", { loadedOn: tr.id, moves: 0 }), put(s, "infantry", "B", "n_sea", { loadedOn: tr.id, moves: 0 })];
      put(s, "submarine", "G", "n_sea");
      const cr = put(s, "battleship", "B", "approaches");
      s = go(s, { type: "move", unitIds: [cr.id], to: "n_sea" }, { type: "endPhase" }, { type: "fight", loc: "n_sea", mode: "all" });
      if (s.lastReport?.outcome !== "attacker_won" || !s.units.some((u) => u.id === tr!.id)) continue;
      done = go(s, { type: "endPhase" });
    }
    expect(done).toBeTruthy();
    const s = done!;
    expect(s.phase).toBe("noncombat");
    expect(s.units.find((u) => u.id === tr!.id)!.fought).toBe(true); // the transport fought
    const c = s.units.find((u) => u.id === cargo[0]!.id)!;
    expect(c.fought).toBeFalsy();
    expect(reachable(s, c).has("brit_isles")).toBe(true);
    const after = apply(s, { type: "move", unitIds: cargo.map((u) => u.id), to: "brit_isles" });
    expect(after.units.find((u) => u.id === c.id)!.loc).toBe("brit_isles");
    expect(isSea(after.units.find((u) => u.id === tr!.id)!.loc)).toBe(true);
  });
});
