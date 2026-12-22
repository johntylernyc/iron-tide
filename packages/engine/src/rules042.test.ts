// One focused engine test per item of the 0.4.2 rules spec (docs/research/0.4.2/rules-spec.md). Each test name starts
// with its rule ID, so the drift check (packages/rulebook) can see that every R042 rule has an engine test.
import { describe, expect, it } from "vitest";
import {
  newGame, apply, RULES, def, vpOf, incomeOf, grossTeamIncome, facilityBlock, buildableSites, facilityMap, facilityMax,
  lendLeaseStatus, reachable, moveTargets, battleSides, previewBattle, deployBlock, canLand, hostileAt, regionIncome,
} from "./index";
import { RULE_NUMBERS as N } from "./ruleConstants";
import type { Action, GameState, PowerId, Phase, Unit, UnitType } from "./types";

let seq = 0;
/** Put a unit on the board. `from` defaults to where it stands (it has not moved this turn). */
function put(s: GameState, type: UnitType, owner: PowerId | "N", loc: string, extra: Partial<Unit> = {}): Unit {
  const m = def(type).move;
  const u: Unit = { id: `x${++seq}`, type, owner, loc, dmg: 0, moves: m, m0: m, from: loc, ...extra };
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
const game = (seed = 1) => newGame(seed, { research: false });
const go = (s: GameState, ...as: Action[]) => as.reduce((g, a) => apply(g, a), s);
const totalVp = () => Object.values(RULES.regions).reduce((n, r) => n + r.vp, 0);

describe("0.4.2 rules in the engine", () => {
  it("R042-01 victory: Italy is a VP, the check runs from round 1, and after the last round the most VP wins", () => {
    expect(RULES.regions.boot!.vp).toBe(1);
    expect(totalVp()).toBe(14);
    expect(RULES.toggles.victory_vp).toBe(10);
    expect(N.vpFromRound).toBe(1);
    // round 1: the Axis holds 10 VP when the round ends, and wins
    let s = at(game(), "R", "deploy");
    const cities = Object.keys(RULES.regions).filter((id) => RULES.regions[id]!.vp > 0);
    cities.forEach((id, i) => { s.owners[id] = i < 10 ? "G" : "A"; });
    expect(vpOf(s, "Axis")).toBe(10);
    s = go(s, { type: "endPhase" });
    expect(s.winner).toBe("Axis");
    // after round 16: the most VP wins, even against more income
    s = at(game(), "R", "deploy"); s.round = s.toggles.turn_limit;
    for (const id of ["black_earth", "volga", "ural_belt", "siberian_waste", "kamchatka", "baltic_coast"]) s.owners[id] = "G";
    expect(grossTeamIncome(s, "Axis")).toBeGreaterThan(grossTeamIncome(s, "Allies"));
    expect(vpOf(s, "Allies")).toBeGreaterThan(vpOf(s, "Axis"));
    let end = go(s, { type: "endPhase" });
    expect(end.winner).toBe("Allies");
    expect(end.winReason).toMatch(/victory points/);
    // a VP tie goes to territory income
    for (const id of ["inland_dynasty", "spice_archipelago"]) s.owners[id] = "J";
    expect(vpOf(s, "Axis")).toBe(vpOf(s, "Allies"));
    end = go(s, { type: "endPhase" });
    expect(end.winner).toBe("Axis");
    expect(end.winReason).toMatch(/income/);
  });

  it("R042-02 facilities may be placed on any land with income of 1 or more", () => {
    const s = game();
    expect(N.facilityMinIncome).toBe(1);
    expect(buildableSites(s, "J")).toContain("marianas"); // income 1
    expect(facilityBlock(s, "iceland", "B")).toBe("Territory too poor (needs income 1+)"); // income 0
  });

  it("R042-03 deploy can't end while a bought unit can still be placed; units that can't be placed are forfeit", () => {
    let s = at(game(), "B", "purchase");
    s.credits.B = 40;
    s = go(s, { type: "buy", unit: "infantry", n: 1 }, { type: "buy", unit: "destroyer", n: 1 });
    while (s.phase !== "deploy") s = apply(s, { type: "endPhase" });
    for (const h of s.heldHubs) for (const z of RULES.regions[h]!.coast) put(s, "destroyer", "G", z);
    expect(() => apply(s, { type: "endPhase" })).toThrow(/Place every unit that can still be deployed first: infantry/);
    s = go(s, { type: "deploy", unit: "infantry", at: "brit_isles" });
    const credits = s.credits.B;
    s = go(s, { type: "endPhase" });
    expect(s.reserve.B).toEqual([]);
    expect(s.credits.B).toBeGreaterThanOrEqual(credits); // income only: the destroyer is not refunded
    expect(s.diary!.some((d) => /nowhere to deploy: forfeit/.test(d.text))).toBe(true);
  });

  it("R042-04 neutral penalty: paid from the bank on entry, refused without it, and an attacked neutral gains no reinforcements", () => {
    let s = go(game(3), { type: "endPhase" }); // Japan, attack moves
    const inf = s.units.filter((u) => u.loc === "treaty_coast" && u.type === "infantry");
    const before = s.credits.J;
    const count = (g: GameState, loc: string) => g.units.filter((u) => u.loc === loc && u.owner === "N").length;
    const siam = count(s, "siamese_plain"), china = count(s, "inland_dynasty");
    s = go(s, { type: "move", unitIds: [inf[0]!.id], to: "mekong_delta" });
    expect(s.credits.J).toBe(before - N.neutralPenalty);
    expect(count(s, "siamese_plain")).toBe(siam + N.neutralReinforcement);
    expect(count(s, "inland_dynasty")).toBe(china + N.neutralReinforcement);
    s = go(s, { type: "move", unitIds: [inf[1]!.id], to: "mekong_delta" }); // the same neutral again: paid once
    expect(s.credits.J).toBe(before - N.neutralPenalty);
    const mekong = count(s, "mekong_delta");
    s = go(s, { type: "move", unitIds: [inf[2]!.id], to: "inland_dynasty" });
    expect(count(s, "mekong_delta")).toBe(mekong); // already attacked this turn: no reinforcement
    expect((s as { neutralDebt?: unknown }).neutralDebt).toBeUndefined();
    // with fewer than 3 credits the move is refused, and the target isn't offered
    const poor = go(game(3), { type: "endPhase" });
    poor.credits.J = N.neutralPenalty - 1;
    const u = poor.units.find((x) => x.loc === "treaty_coast" && x.type === "infantry")!;
    expect(() => apply(poor, { type: "move", unitIds: [u.id], to: "mekong_delta" })).toThrow(/costs 3 credits/);
    expect(moveTargets(poor, u).has("mekong_delta")).toBe(false);
  });

  it("R042-05 scorched earth: Russia's original land pays any other holder half, rounded up, while held", () => {
    const s = game();
    const base = incomeOf(s, "G");
    s.owners["black_earth"] = "G"; // income 3
    expect(incomeOf(s, "G")).toBe(base + Math.ceil(3 / N.scorchedEarthDivisor));
    s.owners["siberian_waste"] = "G"; // income 1 still pays 1
    expect(regionIncome(s, "siberian_waste")).toBe(1);
    s.owners["finland"] = "R"; // German land taken by Russia: no scorched earth
    s.owners["finland"] = "G";
    expect(regionIncome(s, "finland")).toBe(RULES.regions.finland!.income);
    s.owners["black_earth"] = "R";
    expect(regionIncome(s, "black_earth")).toBe(3);
  });

  it("R042-06 mass levy: one infantry per facility on Russia's original land, none at a fully bombed-out one", () => {
    let s = at(game(), "A", "deploy");
    s.facilities = { ...facilityMap(s), vistula: { damage: 0 } };
    s.owners["vistula"] = "R"; // a facility Russia captured: raises nothing
    s.facilities["ural_belt"] = { damage: facilityMax(s, "ural_belt") }; // fully bombed out
    const infAt = (g: GameState, loc: string) => g.units.filter((u) => u.owner === "R" && u.loc === loc && u.type === "infantry").length;
    const m0 = infAt(s, "muscovy"), u0 = infAt(s, "ural_belt"), v0 = infAt(s, "vistula");
    s = go(s, { type: "endPhase" });
    expect(s.active).toBe("R");
    expect(infAt(s, "muscovy")).toBe(m0 + N.massLevyPerFacility);
    expect(infAt(s, "ural_belt")).toBe(u0);
    expect(infAt(s, "vistula")).toBe(v0);
  });

  it("R042-07 units: bomber attack 7, fighter attack 6, costs and defence unchanged", () => {
    expect(RULES.units.bomber).toMatchObject({ atk: 7, def_: 2, cost: 13 });
    expect(RULES.units.fighter).toMatchObject({ atk: 6, def_: 8, cost: 10 });
  });

  it("R042-08 Japan: only fighters get +1, and only attacking in sea battles", () => {
    const s = at(game(), "J", "combat");
    clear(s, "hawaii", "sunward_isles");
    const f = put(s, "fighter", "J", "hawaii", { from: "wake" }), b = put(s, "bomber", "J", "hawaii", { from: "wake" });
    put(s, "destroyer", "A", "hawaii");
    const sea = previewBattle(s, "hawaii").att;
    expect(sea.find((r) => r.id === f.id)!.need).toBe(RULES.units.fighter.atk + N.japanFighterSeaBonus);
    expect(sea.find((r) => r.id === b.id)!.need).toBe(RULES.units.bomber.atk);
    const f2 = put(s, "fighter", "J", "sunward_isles", { from: "wake" });
    put(s, "infantry", "A", "sunward_isles");
    expect(previewBattle(s, "sunward_isles").att.find((r) => r.id === f2.id)!.need).toBe(RULES.units.fighter.atk);
    // defending at sea: no bonus
    const d = at(game(), "A", "combat");
    clear(d, "hawaii");
    const jf = put(d, "fighter", "J", "hawaii");
    put(d, "destroyer", "A", "hawaii", { from: "e_pac" });
    expect(previewBattle(d, "hawaii").def.find((r) => r.id === jf.id)!.need).toBe(RULES.units.fighter.def_);
  });

  it("R042-09 research: each remaining breakthrough is equally likely", () => {
    const counts = new Map<string, number>();
    const base = at(game(), "G", "research");
    base.toggles.research = true;
    base.credits.G = 1000;
    for (let i = 0; i < 3000; i++) {
      const s = { ...base, rng: (i * 2654435761) >>> 0, tech: { ...base.tech, G: [] }, diary: [], log: [] } as GameState;
      const r = apply(s, { type: "research", attempts: 3 });
      for (const a of r.lastResearch!.attempts) if (a.tech) counts.set(a.tech, (counts.get(a.tech) ?? 0) + 1);
    }
    const total = [...counts.values()].reduce((a, b) => a + b, 0);
    expect(counts.size).toBe(7);
    for (const n of counts.values()) { expect(n / total).toBeGreaterThan(0.11); expect(n / total).toBeLessThan(0.18); }
  });

  it("R042-10 Lend-Lease: any Axis warship closes a route, submerged subs included; transports never do", () => {
    const s = game();
    const open = (id: string) => lendLeaseStatus(s).routes.find((r) => r.id === id)!.open;
    clear(s, "n_sea", "ne_atl", "approaches", "arctic", "okhotsk", "n_pac");
    expect(open("atlantic")).toBe(true);
    put(s, "transport", "G", "ne_atl");
    expect(open("atlantic")).toBe(true);
    put(s, "destroyer", "J", "approaches");
    expect(open("atlantic")).toBe(false);
    put(s, "transport", "J", "okhotsk");
    expect(open("pacific")).toBe(true);
    put(s, "submarine", "G", "arctic", { submerged: true });
    expect(open("arctic")).toBe(false);
  });

  it("R042-11 US +2 facility capacity only on land the US owned at the start", () => {
    const s = game();
    expect(facilityMax(s, "atl_seaboard")).toBe(RULES.regions.atl_seaboard!.income + N.usFacilityBonus);
    s.owners["rhineland"] = "A";
    expect(facilityMax(s, "rhineland")).toBe(RULES.regions.rhineland!.income);
  });

  it("R042-12 Logistics: the +1 move counts only for movement within your own land", () => {
    const s = at(game(), "G", "noncombat");
    s.tech.G = ["logistics"];
    s.owners["vistula"] = "J"; s.owners["baltic_coast"] = "J"; // allied ground beyond the German border
    clear(s, "rhineland", "vistula", "baltic_coast", "gaulmark", "boot");
    const u = put(s, "infantry", "G", "rhineland", { moves: 2, m0: 2 });
    const r = reachable(s, u);
    expect(r.has("boot")).toBe(true); // Germany -> France -> Italy: all German land
    expect(r.has("vistula")).toBe(true); // one step out of German land
    expect(r.has("baltic_coast")).toBe(false); // two steps outside German land: the bonus can't pay for it
    const moved = apply(s, { type: "move", unitIds: [u.id], to: "vistula" });
    expect(reachable(moved, moved.units.find((x) => x.id === u.id)!).has("baltic_coast")).toBe(false);
  });

  it("R042-13 frozen seas: in winter only Russia may deploy ships into a frozen Arctic zone", () => {
    const s = at(game(), "G", "deploy");
    s.round = 4; // winter
    s.facilities = { ...facilityMap(s), northlands: { damage: 0 } };
    s.heldHubs.push("northlands");
    clear(s, "arctic", "norwegian");
    expect(deployBlock(s, "destroyer", "northlands", "arctic")).toMatch(/frozen/);
    expect(deployBlock(s, "destroyer", "northlands", "norwegian")).toBeNull();
    const r = at(game(), "R", "deploy");
    r.round = 4;
    clear(r, "arctic");
    expect(deployBlock(r, "destroyer", "muscovy", "arctic")).toBeNull();
  });

  it("R042-14 liberation: the liberator holds an ally's land while its capital is lost; retaking it returns all of it, with no units rising", () => {
    let s = game();
    for (const id of Object.keys(s.owners)) if (RULES.regions[id]?.owner === "R") s.owners[id] = "G";
    s.owners["vistula"] = "B"; // German land the Allies took earlier: stays with its holder
    s.units = s.units.filter((u) => u.owner !== "R" && !["volga", "muscovy"].includes(u.loc));
    at(s, "B", "combat_move");
    s.credits.G = 20;
    const t1 = put(s, "tank", "B", "black_earth"), t2 = put(s, "tank", "B", "baltic_coast");
    s = go(s, { type: "move", unitIds: [t1.id], to: "volga" });
    expect(s.owners["volga"]).toBe("B");
    expect(s.units.some((u) => u.owner === "R")).toBe(false); // no units rise
    s = go(s, { type: "move", unitIds: [t2.id], to: "muscovy" });
    expect(s.owners["muscovy"]).toBe("R"); // the capital itself goes back
    expect(s.owners["volga"]).toBe("R"); // and every original territory the Allies held
    expect(s.owners["vistula"]).toBe("B");
    expect(s.owners["black_earth"]).toBe("G"); // still held by the enemy
    expect(s.credits.B).toBeGreaterThanOrEqual(10); // loot from the occupier goes to the liberator
    expect(s.credits.G).toBe(10);
    expect(s.units.some((u) => u.owner === "R")).toBe(false);
    // while the ally holds its capital, liberated land goes straight back
    let t = game();
    t.owners["volga"] = "G";
    clear(t, "volga");
    at(t, "B", "combat_move");
    const t3 = put(t, "tank", "B", "muscovy");
    t = go(t, { type: "move", unitIds: [t3.id], to: "volga" });
    expect(t.owners["volga"]).toBe("R");
  });

  it("R042-15 no support moves after battle, imperial shipping included; aircraft still fly to land", () => {
    let s = at(game(), "G", "combat_move");
    clear(s, "n_sea", "baltic");
    const bb = put(s, "battleship", "G", "baltic"), cr = put(s, "cruiser", "G", "baltic");
    const ftr = put(s, "fighter", "G", "rhineland");
    put(s, "transport", "B", "n_sea");
    s = go(s, { type: "move", unitIds: [bb.id], to: "n_sea" }, { type: "move", unitIds: [ftr.id], to: "n_sea" }, { type: "endPhase" });
    s = go(s, { type: "fight", loc: "n_sea", mode: "all" });
    expect(s.lastReport!.outcome).toBe("attacker_won");
    s = go(s, { type: "endPhase" }); // support moves
    const bb2 = s.units.find((u) => u.id === bb.id)!;
    expect(bb2.fought).toBe(true);
    expect(reachable(s, bb2).size).toBe(0);
    expect(() => apply(s, { type: "move", unitIds: [bb.id], to: "baltic" })).toThrow(/took part in a battle/);
    expect(reachable(s, s.units.find((u) => u.id === cr.id)!).size).toBeGreaterThan(0); // didn't fight: free to move
    expect(reachable(s, s.units.find((u) => u.id === ftr.id)!).has("rhineland")).toBe(true); // aircraft fly home
    // imperial shipping: a UK unit that fought can't be shipped
    let b = at(game(), "B", "combat_move");
    clear(b, "levant");
    put(b, "infantry", "N", "levant");
    const inf = [put(b, "tank", "B", "nile_delta"), put(b, "tank", "B", "nile_delta"), put(b, "tank", "B", "nile_delta")];
    b = go(b, { type: "move", unitIds: inf.map((u) => u.id), to: "levant" }, { type: "endPhase" }, { type: "fight", loc: "levant", mode: "all" });
    expect(b.owners["levant"]).toBe("B");
    b = go(b, { type: "endPhase" });
    const survivor = b.units.find((u) => u.loc === "levant" && u.owner === "B")!;
    expect(() => apply(b, { type: "ukShip", unitId: survivor.id, to: "brit_isles" })).toThrow(/took part in a battle/);
  });

  it("R042-16 aircraft landing: a defending fighter whose carrier sank gets a 1-space move picked by the engine, or crashes", () => {
    const s = at(game(), "J", "combat");
    clear(s, "hawaii", "pac_n1", "sunward_isles", "s_pac_s");
    const f = put(s, "fighter", "A", "hawaii"); // its carrier went down in this turn's battle
    put(s, "infantry", "A", "sunward_isles");
    put(s, "carrier", "B", "pac_n1"); // an ally's deck is in reach too, but its own land comes first
    const lost = put(s, "fighter", "A", "s_pac_s"); // nothing within one space
    const onLand = put(s, "fighter", "A", "atl_seaboard");
    const mine = put(s, "fighter", "J", "midway", { from: "wake" }); // attacking aircraft never get the move
    const n = apply(s, { type: "endPhase" });
    expect(n.phase).toBe("noncombat");
    expect(n.units.find((u) => u.id === f.id)!.loc).toBe("sunward_isles");
    expect(n.units.some((u) => u.id === lost.id)).toBe(false);
    expect(n.units.find((u) => u.id === onLand.id)!.loc).toBe("atl_seaboard"); // defending aircraft on land never move
    expect(n.units.find((u) => u.id === mine.id)!.loc).toBe("midway");
    // carrier must commit (#270): while a carrier of its own can still sail to it, support moves can't end
    expect(() => apply(n, { type: "endPhase" })).toThrow(/waits for a carrier/);
    // an attacker left at sea with no carrier that can reach it is lost at the end of support moves
    const noDeck = { ...n, units: n.units.filter((u) => !(u.owner === "J" && u.type === "carrier")) };
    expect(apply(noDeck, { type: "endPhase" }).units.some((u) => u.id === mine.id)).toBe(false);
    // the most defence decides between two of its own spots
    const t = at(game(), "J", "combat");
    clear(t, "pac_coast", "pacific_slope", "maple_reach");
    const g = put(t, "fighter", "A", "pac_coast");
    put(t, "infantry", "A", "pacific_slope"); put(t, "tank", "A", "maple_reach"); // maple_reach is the UK's: own land first
    expect(apply(t, { type: "endPhase" }).units.find((u) => u.id === g.id)!.loc).toBe("pacific_slope");
    // land captured this turn is never a safe landing
    const c = at(game(), "J", "noncombat");
    c.owners["luzon"] = "J"; c.takenThisTurn = ["luzon"];
    clear(c, "luzon");
    expect(canLand(c, put(c, "fighter", "J", "luzon"), "luzon")).toBe(false);
  });

  it("R042-17 attackers: fighters and carriers move separately, and every unit in the battle zone fights, deck fighters included", () => {
    let s = at(game(), "J", "combat_move");
    clear(s, "jp_east", "nw_pac");
    const cv = put(s, "carrier", "J", "jp_east");
    const f1 = put(s, "fighter", "J", "jp_east", { loadedOn: cv.id }), f2 = put(s, "fighter", "J", "jp_east", { loadedOn: cv.id });
    put(s, "destroyer", "A", "nw_pac");
    // the carrier alone: its fighters are held back
    const alone = apply(s, { type: "move", unitIds: [cv.id], to: "nw_pac" });
    expect(alone.units.find((u) => u.id === f1.id)).toMatchObject({ loc: "jp_east" });
    expect(alone.units.find((u) => u.id === f1.id)!.loadedOn).toBeUndefined();
    expect(battleSides(alone, "nw_pac").atk.map((u) => u.id)).toEqual([cv.id]);
    // carrier and fighters ordered together: the fighters fight
    s = apply(s, { type: "move", unitIds: [cv.id, f1.id, f2.id], to: "nw_pac" });
    expect(battleSides(s, "nw_pac").atk.map((u) => u.id).sort()).toEqual([cv.id, f1.id, f2.id].sort());
    // fighters still on a deck in a battle zone fight too
    const d = at(game(), "J", "combat");
    clear(d, "nw_pac");
    const cv2 = put(d, "carrier", "J", "nw_pac", { from: "jp_east" });
    const f3 = put(d, "fighter", "J", "nw_pac", { loadedOn: cv2.id, from: "jp_east" });
    put(d, "destroyer", "A", "nw_pac");
    expect(battleSides(d, "nw_pac").atk.map((u) => u.id)).toContain(f3.id);
    // a sunk carrier's fighters don't go down with it: they stay in the battle
    let k = at(game(5), "A", "combat");
    clear(k, "jp_east");
    const jcv = put(k, "carrier", "J", "jp_east");
    const jf = [put(k, "fighter", "J", "jp_east", { loadedOn: jcv.id }), put(k, "fighter", "J", "jp_east", { loadedOn: jcv.id })];
    for (let i = 0; i < 4; i++) put(k, "submarine", "A", "jp_east", { from: "nw_pac" });
    for (let i = 0; i < 6 && k.units.some((u) => u.id === jcv.id) && k.units.some((u) => u.owner === "A" && u.loc === "jp_east"); i++) k = apply(k, { type: "fight", loc: "jp_east", mode: "round" });
    expect(k.units.some((u) => u.id === jcv.id)).toBe(false);
    for (const x of jf) expect(k.units.find((u) => u.id === x.id)).toMatchObject({ loc: "jp_east" });
    expect(hostileAt(k, "jp_east", "Allies").map((u) => u.id).sort()).toEqual(jf.map((u) => u.id).sort());
  });

  it("R042-18 retreats: aircraft never land on land captured this turn; ground units may retreat there", () => {
    const base = () => {
      const s = at(game(), "G", "combat");
      clear(s, "baltic_coast");
      for (let i = 0; i < 4; i++) put(s, "infantry", "R", "baltic_coast");
      s.owners["black_earth"] = "G"; s.takenThisTurn = ["black_earth"];
      clear(s, "black_earth");
      const inf = put(s, "infantry", "G", "baltic_coast", { from: "vistula", moves: 0 });
      s.battles["baltic_coast"] = { round: 1, done: false };
      return { s, inf };
    };
    // RULE-RETREAT (John's ruling, #270): the ground units may pick the fresh capture; the fighter flies to a safe landing of its own
    const air = base();
    const ftr = put(air.s, "fighter", "G", "baltic_coast", { from: "vistula", moves: 2 });
    const went = apply(air.s, { type: "retreat", loc: "baltic_coast", to: "black_earth" });
    expect(went.units.find((u) => u.id === air.inf.id)!.loc).toBe("black_earth");
    const landed = went.units.find((u) => u.id === ftr.id)!;
    expect(landed.loc).not.toBe("black_earth");
    expect(went.owners[landed.loc]).toBe("G");
    expect(apply(air.s, { type: "retreat", loc: "baltic_coast", to: "vistula" }).units.filter((u) => u.owner === "G" && u.loc === "vistula").length).toBeGreaterThanOrEqual(2);
    // with no safe landing in reach the fighter can't retreat, so neither can the attack
    const stuck = base();
    put(stuck.s, "fighter", "G", "baltic_coast", { from: "vistula", moves: 0 });
    expect(() => apply(stuck.s, { type: "retreat", loc: "baltic_coast", to: "black_earth" })).toThrow(/no safe landing/);
    const ground = base();
    const done = apply(ground.s, { type: "retreat", loc: "baltic_coast", to: "black_earth" });
    expect(done.units.find((u) => u.id === ground.inf.id)!.loc).toBe("black_earth");
  });

  it("R042-19 sub-dive landings: when the enemy subs dive and no enemy warship is left, the declared landing goes ahead", () => {
    let s = at(game(), "J", "combat_move");
    clear(s, "hawaii", "pac_n2");
    put(s, "submarine", "A", "hawaii");
    const tr = put(s, "transport", "J", "pac_n2"), cr = put(s, "cruiser", "J", "pac_n2");
    const troops = [put(s, "infantry", "J", "pac_n2", { loadedOn: tr.id, moves: 0 }), put(s, "infantry", "J", "pac_n2", { loadedOn: tr.id, moves: 0 })];
    s = go(s, { type: "move", unitIds: [tr.id, cr.id], to: "hawaii" }, { type: "move", unitIds: troops.map((u) => u.id), to: "sunward_isles" });
    expect(s.units.find((u) => u.id === troops[0]!.id)!.landPlan).toBe("sunward_isles");
    s = go(s, { type: "endPhase" });
    s.battles["hawaii"] = { round: 1, done: false }; // a round fought, and the sub still afloat
    s = apply(s, { type: "submerge", loc: "hawaii", side: "defender" });
    for (const u of troops) expect(s.units.find((x) => x.id === u.id)!.loc).toBe("sunward_isles");
    expect(s.battles["sunward_isles"]).toBeDefined(); // the land battle is now to be fought
  });

  it("R042-20 unchanged: two-hit units repair at the start of their owner's turn, elimination, and Sonar", () => {
    // repair
    let s = at(game(), "B", "deploy");
    const tank = s.units.find((u) => u.owner === "G" && u.type === "tank")!;
    tank.dmg = 1;
    s = go(s, { type: "endPhase" });
    expect(s.active).toBe("G");
    expect(s.units.find((u) => u.id === tank.id)!.dmg).toBe(0);
    // elimination: the other team owns no facility at all
    const e = at(game(), "B", "deploy");
    for (const id of Object.keys(facilityMap(e))) if (e.owners[id] === "G" || e.owners[id] === "J") e.owners[id] = "A";
    expect(go(e, { type: "endPhase" }).winner).toBe("Allies");
    // Sonar: every destroyer die +1 while an enemy sub is in the battle
    const b = at(game(), "A", "combat");
    b.tech.A = ["sonar"];
    clear(b, "hawaii");
    const dd = put(b, "destroyer", "A", "hawaii", { from: "e_pac" });
    put(b, "submarine", "J", "hawaii");
    expect(previewBattle(b, "hawaii").att.find((r) => r.id === dd.id)!.need).toBe(RULES.units.destroyer.atk + N.techBonus);
  });
});
