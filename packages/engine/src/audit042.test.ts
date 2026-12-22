// The 0.4.2 release-candidate audit (#270): every engine fix it called for, with John's rulings of 2026-12-22, each
// tested against its rule ID (the test name starts with the ID, so the drift check in packages/rulebook can see it).
import { describe, expect, it } from "vitest";
import {
  newGame, apply, def, facilityMap, battleSides, previewBattle, simulateBattle, reachable, moveTargets, retreatFor, retreatOptions,
  raidFlak, ICE_ZONES, arcticFrozen, unlandedTransports, RULES,
} from "./index";
import { RULE_NUMBERS as N } from "./ruleConstants";
import type { Action, GameState, PowerId, Phase, Unit, UnitType } from "./types";

let seq = 0;
function put(s: GameState, type: UnitType, owner: PowerId | "N", loc: string, extra: Partial<Unit> = {}): Unit {
  const m = def(type).move;
  const u: Unit = { id: `a${++seq}`, type, owner, loc, dmg: 0, moves: m, m0: m, from: loc, ...extra };
  s.units.push(u);
  return u;
}
function at(s: GameState, p: PowerId, phase: Phase): GameState {
  s.active = p; s.phase = phase;
  s.heldHubs = Object.keys(facilityMap(s)).filter((id) => s.owners[id] === p);
  s.takenThisTurn = []; s.neutralPaid = []; s.battles = {};
  return s;
}
const game = (seed = 1) => newGame(seed, { research: false });
const empty = (seed = 1) => { const s = game(seed); s.units = []; return s; };
const go = (s: GameState, ...as: Action[]) => as.reduce((g, a) => apply(g, a), s);
const U = (s: GameState, id: string) => s.units.find((u) => u.id === id);

describe("0.4.2 audit fixes", () => {
  it("RULE-CASUALTIES: no one sets the defender's losses (cheapest first, always); each power keeps its own keep-one-land-unit choice", () => {
    let s = at(empty(7), "G", "combat_move");
    expect(() => apply(s, { type: "policy", policy: { defOrder: "costly" } })).toThrow(/defender's losses are automatic/);
    expect(() => apply(s, { type: "policy", policy: { attOrder: "costly" } })).toThrow();
    // an old save with a costly defender order: the defender still loses its cheapest units first
    s.policy = { attLandLast: false, attOrder: "cheap", defOrder: "costly" };
    for (let i = 0; i < 3; i++) put(s, "infantry", "B", "brit_isles");
    put(s, "tank", "B", "brit_isles"); put(s, "fighter", "B", "brit_isles");
    const bs = [0, 1, 2].map(() => put(s, "bomber", "G", "rhineland"));
    s = go(s, { type: "move", unitIds: bs.map((b) => b.id), to: "brit_isles" }, { type: "endPhase" });
    for (let seed = 1; seed < 30; seed++) {
      const g = structuredClone(s); g.rng = seed;
      const cas = apply(g, { type: "fight", loc: "brit_isles", mode: "round" }).lastReport!.history![0]!.defCas;
      if (cas.length) { expect(cas.every((c) => c.type === "infantry")).toBe(true); break; }
    }
    // keep one land unit: Germany's choice is Germany's, and comes back on Germany's next turn
    let t = at(game(), "G", "combat_move");
    t = apply(t, { type: "policy", policy: { attLandLast: true } });
    expect(t.policy.attLandLast).toBe(true);
    let k = 0;
    while (t.active === "G" && k++ < 10) t = apply(t, { type: "endPhase" });
    expect(t.active).toBe("A");
    expect(t.policy.attLandLast).toBe(false);
    while (t.active !== "G" && k++ < 60) t = apply(t, { type: "endPhase" });
    expect(t.policy.attLandLast).toBe(true);
  });

  it("RULE-TURN-SKIP: the skip test reads income after halving: a power without its capital whose land halves to nothing, with no units, is skipped", () => {
    const s = at(game(), "R", "deploy");
    for (const id of Object.keys(RULES.regions)) if (s.owners[id] === "J") s.owners[id] = "G";
    s.units = s.units.filter((u) => u.owner !== "J");
    s.owners.marianas = "J"; // income 1, halved (rounded down) to 0 while Japan's capital is lost
    expect(RULES.regions.marianas!.income).toBe(1);
    expect(apply(s, { type: "endPhase" }).active).toBe("B");
  });

  it("RULE-BOMBING-RAID (ruling 16): raids are declared in attack moves only; in combat a bomber that flew into a battle fights there", () => {
    let s = at(empty(1), "B", "combat_move");
    for (let i = 0; i < 6; i++) put(s, "infantry", "G", "rhineland");
    s.owners["gaulmark"] = "B"; s.units = s.units.filter((u) => u.loc !== "gaulmark");
    const inf = put(s, "infantry", "B", "gaulmark");
    const b = put(s, "bomber", "B", "brit_isles");
    s = go(s, { type: "move", unitIds: [inf.id, b.id], to: "rhineland" }, { type: "endPhase" });
    expect(s.phase).toBe("combat");
    // no combat-phase raid: the bomber can't switch to bombing the facility, before or during the battle
    expect(() => apply(s, { type: "raid", unitId: b.id })).toThrow(/declared in the attack moves/);
    expect(U(s, b.id)!.raiding).toBeFalsy();
    expect(battleSides(s, "rhineland").atk.map((u) => u.id)).toContain(b.id);
    // a raid declared in attack moves resolves when attack moves end, and the bomber stays out of the ground battle
    let r = at(empty(1), "B", "combat_move");
    put(r, "infantry", "G", "rhineland");
    const rb = put(r, "bomber", "B", "brit_isles");
    r = go(r, { type: "move", unitIds: [rb.id], to: "rhineland", raid: true }, { type: "endPhase" });
    expect((r.raidLog ?? []).some((x) => x.unitId === rb.id)).toBe(true);
    expect(battleSides(r, "rhineland").atk.map((u) => u.id)).not.toContain(rb.id);
  });

  it("RULE-POWER-UK: imperial shipping never carries the fixed AA gun", () => {
    const s = at(empty(), "B", "noncombat");
    const gun = put(s, "aa_gun", "B", "brit_isles", { moves: 0, m0: 0 });
    expect(() => apply(s, { type: "ukShip", unitId: gun.id, to: "nile_delta" })).toThrow(/AA gun never moves/);
  });

  it("R042-12 Logistics gives no move to the fixed AA gun; R042-06 mass-levy infantry get the Logistics move (John's ruling)", () => {
    let s = at(game(), "A", "deploy");
    s.tech.R = ["logistics"];
    const gun = put(s, "aa_gun", "R", "muscovy", { moves: 0, m0: 0 });
    const before = new Set(s.units.map((u) => u.id));
    s = apply(s, { type: "endPhase" });
    expect(s.active).toBe("R");
    expect(U(s, gun.id)!.moves).toBe(0);
    const levy = s.units.filter((u) => !before.has(u.id) && u.owner === "R" && u.type === "infantry");
    expect(levy.length).toBeGreaterThan(0);
    for (const u of levy) expect(u.moves).toBe(def("infantry").move + N.techBonus);
  });

  it("RULE-COMBAT-PHASE: in combat, troops aboard only settle declared landings: no new battle, no neutral entered, nothing paid", () => {
    const s = at(empty(), "J", "combat");
    const tr = put(s, "transport", "J", "s_china", { moves: 0 });
    const inf = put(s, "infantry", "J", "s_china", { loadedOn: tr.id, moves: 0 });
    put(s, "infantry", "N", "mekong_delta");
    s.credits.J = 1;
    expect(reachable(s, inf).size).toBe(0);
    expect(() => apply(s, { type: "move", unitIds: [inf.id], to: "mekong_delta" })).toThrow();
    expect(s.credits.J).toBe(1);
  });

  it("RULE-ARCTIC-ICE: a fleet never retreats into a frozen zone, forced fall-backs included", () => {
    const s = at(empty(), "G", "combat");
    s.round = N.roundsPerYear; // winter
    expect(arcticFrozen(s)).toBe(true);
    const dd = put(s, "destroyer", "G", "norwegian", { from: "n_sea" });
    put(s, "battleship", "B", "norwegian");
    s.battles["norwegian"] = { round: 1, done: false };
    expect(retreatFor(s, dd, "norwegian").some((z) => ICE_ZONES.has(z))).toBe(false);
    expect(retreatOptions(s, "norwegian").some((z) => ICE_ZONES.has(z))).toBe(false);
    expect(() => apply(s, { type: "retreat", loc: "norwegian", to: "arctic" })).toThrow();
  });

  it("RULE-ARCTIC-ICE: the ice crushes an iced-in ship left in the Arctic, even one out of moves; only a trapped ship is spared", () => {
    let s = at(empty(), "G", "noncombat");
    s.round = N.roundsPerYear;
    const idle = put(s, "destroyer", "G", "arctic", { moves: 0 }); // out of moves, exit open: crushed
    const trapped = put(s, "cruiser", "G", "arctic_e"); // its one exit is held by an enemy: spared
    put(s, "battleship", "A", "bering");
    s = apply(s, { type: "endPhase" });
    expect(U(s, idle.id)).toBeUndefined();
    expect(U(s, trapped.id)).toBeDefined();
  });

  it("RULE-TRANSPORT: an attacking transport is lost after every other attacking unit, even when they came from different zones", () => {
    let checked = 0;
    for (let seed = 1; seed < 200 && checked < 5; seed++) {
      let s = at(empty(seed), "G", "combat");
      // two armies: a lone transport from the Baltic, a destroyer from the North Sea; the transport's army would get the hit first
      const tr = put(s, "transport", "G", "approaches", { from: "a_first" as string });
      const dd = put(s, "destroyer", "G", "approaches", { from: "n_sea" });
      put(s, "cruiser", "B", "approaches");
      s = apply(s, { type: "fight", loc: "approaches", mode: "round" });
      const cas = s.lastReport!.history![0]!.attCas;
      if (!cas.length) continue;
      checked++;
      expect(cas[0]!.unitId).toBe(dd.id);
      if (cas.length === 1) expect(U(s, tr.id)).toBeDefined();
    }
    expect(checked).toBeGreaterThan(0);
  });

  it("R042-16: the starting carrier fighters start on deck and stay there through round 1", () => {
    let s = game();
    const deck = s.units.filter((u) => u.type === "fighter" && (u.loc === "ne_atl" || u.loc === "nw_atl"));
    expect(deck.map((u) => u.owner).sort()).toEqual(["A", "B"]);
    for (const f of deck) expect(s.units.find((c) => c.id === f.loadedOn)?.type).toBe("carrier");
    for (const f of s.units.filter((u) => def(u.type).dom === "air" && RULES.seaZones.includes(u.loc))) expect(f.loadedOn).toBeTruthy();
    let k = 0;
    while (s.round === 1 && k++ < 60) s = apply(s, { type: "endPhase" });
    for (const f of deck) expect(U(s, f.id)).toMatchObject({ loc: f.loc, loadedOn: f.loadedOn });
  });

  it("RULE-ALLIED-COMBAT: an ally's units already in the attacked zone sit out (John's ruling); allied deck fighters ride along and don't fight", () => {
    // a UK cruiser in the North Sea stand-off when the US attacks there
    let s = at(empty(), "A", "combat_move");
    const ca = put(s, "cruiser", "B", "n_sea");
    put(s, "submarine", "G", "n_sea");
    const dd = put(s, "destroyer", "A", "ne_atl");
    s = go(s, { type: "move", unitIds: [dd.id], to: "n_sea" }, { type: "endPhase" });
    expect(battleSides(s, "n_sea").atk.map((u) => u.id)).toEqual([dd.id]);
    expect(previewBattle(s, "n_sea").att.map((r) => r.id)).toEqual([dd.id]);
    const fought = apply(s, { type: "fight", loc: "n_sea", mode: "all" });
    expect(fought.lastReport!.history!.flatMap((h) => h.attRolls.map((r) => r.unitId))).not.toContain(ca.id);
    expect(fought.lastReport!.history!.flatMap((h) => h.attCas.map((c) => c.unitId))).not.toContain(ca.id);
    // a stand-off of an ally's own (its unit moved last turn) is no battle on the active power's turn
    const q = at(empty(), "A", "combat");
    put(q, "cruiser", "B", "n_sea", { from: "ne_atl" });
    put(q, "submarine", "G", "n_sea");
    expect(apply(q, { type: "endPhase" }).phase).toBe("noncombat");
    // a UK fighter riding the US carrier: it rides into the attack and doesn't fight
    let c = at(empty(), "A", "combat_move");
    const cv = put(c, "carrier", "A", "mid_atl");
    const bf = put(c, "fighter", "B", "mid_atl", { loadedOn: cv.id });
    for (let i = 0; i < 3; i++) put(c, "battleship", "G", "azores");
    c = go(c, { type: "move", unitIds: [cv.id], to: "azores" });
    expect(U(c, bf.id)).toMatchObject({ loc: "azores", loadedOn: cv.id });
    c = apply(c, { type: "endPhase" });
    expect(battleSides(c, "azores").atk.map((u) => u.id)).toEqual([cv.id]);
    // when the carrier sinks under it, the UK fighter still sits out, then gets the rescue move of R042-16
    for (let seed = 1; seed < 60; seed++) {
      const g = structuredClone(c); g.rng = seed;
      const r = apply(g, { type: "fight", loc: "azores", mode: "round" });
      if (U(r, cv.id) || !U(r, bf.id)) continue;
      expect(battleSides(r, "azores").atk.map((u) => u.id)).not.toContain(bf.id);
      expect(r.lastReport!.history!.flatMap((h) => h.attRolls.map((x) => x.unitId))).not.toContain(bf.id);
      const after = apply(r, { type: "endPhase" });
      const f = U(after, bf.id);
      if (f) expect(f.loc === "azores" && !f.loadedOn).toBe(false);
      return;
    }
    throw new Error("no seed sank the carrier with the UK fighter alive");
  });

  it("RULE-ATTACK-MOVES: transports sail only to make a landing; ships sharing a zone with enemies, and iced-in ships, may still leave", () => {
    // empty: refused; loaded beside an enemy coast: allowed, and must land before attack moves end
    let s = at(empty(), "J", "combat_move");
    const tr = put(s, "transport", "J", "e_china");
    expect(() => apply(s, { type: "move", unitIds: [tr.id], to: "s_china" })).toThrow(/empty/);
    const inf = put(s, "infantry", "J", "e_china", { loadedOn: tr.id, moves: 0 });
    put(s, "infantry", "N", "mekong_delta");
    s = apply(s, { type: "move", unitIds: [tr.id], to: "s_china" });
    expect(unlandedTransports(s).map((u) => u.id)).toEqual([tr.id]);
    expect(() => apply(s, { type: "endPhase" })).toThrow(/only to make a landing/);
    const landed = apply(s, { type: "move", unitIds: [inf.id], to: "mekong_delta" });
    expect(unlandedTransports(landed)).toEqual([]);
    expect(apply(landed, { type: "endPhase" }).phase).toBe("combat");
    // a transport that began its turn beside enemy ships may slip away, empty or not
    const e = at(empty(), "J", "combat_move");
    const esc = put(e, "transport", "J", "s_china");
    put(e, "destroyer", "A", "s_china");
    expect(moveTargets(e, esc).size).toBeGreaterThan(0);
    // an iced-in transport may sail out to its exit sea
    const i = at(empty(), "G", "combat_move");
    i.round = N.roundsPerYear;
    const ice = put(i, "transport", "G", "arctic");
    expect(moveTargets(i, ice).has("norwegian")).toBe(true);
  });

  it("R042-16 carrier must commit (John's ruling): a fighter's landing on a carrier is judged the same whatever the order, and the carrier must keep it", () => {
    const tgt = "midway";
    const setup = (moves: number) => {
      const s = at(empty(), "A", "combat_move");
      const cv = put(s, "carrier", "A", "c_pac");
      const f = put(s, "fighter", "A", "c_pac", { loadedOn: cv.id, moves });
      put(s, "destroyer", "J", tgt);
      return { s, cv, f };
    };
    for (const m of [1, 2]) {
      const res: boolean[] = [];
      { const { s, cv, f } = setup(m); try { apply(s, { type: "move", unitIds: [cv.id, f.id], to: tgt }); res.push(true); } catch { res.push(false); } }
      { const { s, cv, f } = setup(m); try { go(s, { type: "move", unitIds: [cv.id], to: tgt }, { type: "move", unitIds: [f.id], to: tgt }); res.push(true); } catch { res.push(false); } }
      { const { s, cv, f } = setup(m); try { go(s, { type: "move", unitIds: [f.id], to: tgt }, { type: "move", unitIds: [cv.id], to: tgt }); res.push(true); } catch { res.push(false); } }
      expect(res, `fighter moves ${m}`).toEqual([true, true, true]);
    }
    // the fighter attacks with one move: its only landing is the carrier in the same battle, or the one it left
    const { s, cv, f } = setup(1);
    expect(() => apply(s, { type: "move", unitIds: [f.id], to: tgt })).not.toThrow();
    // the carrier can't then sail where the fighter can't reach it (here, into another battle)
    put(s, "submarine", "J", "hawaii");
    const after = apply(s, { type: "move", unitIds: [f.id], to: tgt });
    expect(() => apply(after, { type: "move", unitIds: [cv.id], to: "hawaii" })).toThrow(/counts on that carrier/);
    // a fighter with nowhere else to go and the carrier staying behind: refused, as before
    const lone = setup(1);
    lone.s.units = lone.s.units.filter((u) => u.id !== lone.cv.id); delete lone.s.units.find((u) => u.id === lone.f.id)!.loadedOn;
    expect(() => apply(lone.s, { type: "move", unitIds: [lone.f.id], to: tgt })).toThrow(/can only attack/);
    void cv;
  });

  it("RULE-RESEARCH: the battle screen and the forecast reveal no secret breakthrough and use only the enemy research the attacker has seen", () => {
    const s = at(game(), "G", "combat_move");
    s.units = s.units.filter((u) => u.loc !== "muscovy");
    for (let i = 0; i < 4; i++) put(s, "infantry", "R", "muscovy");
    const tk = [0, 1, 2, 3].map(() => put(s, "tank", "G", "muscovy", { from: "volga" }));
    s.tech.R = ["fortified_hubs"]; s.tech.G = ["heavy_tanks"];
    const diary = s.diary?.length ?? 0;
    const view = previewBattle(s, "muscovy");
    expect(s.revealed ?? {}).toEqual({});
    expect(s.diary?.length ?? 0).toBe(diary);
    expect(view.def[0]!.need).toBe(def("infantry").def_); // the fortification is still secret to Germany
    expect(view.att.find((r) => r.id === tk[0]!.id)!.need).toBe(def("tank").atk + N.techBonus); // Germany knows its own
    const secret = simulateBattle(s, "muscovy", 300);
    const none = simulateBattle({ ...s, tech: { ...s.tech, R: [] } }, "muscovy", 300);
    expect(secret.win).toBe(none.win);
    expect(s.revealed ?? {}).toEqual({});
    const seen = { ...s, revealed: { R: ["fortified_hubs" as const] } };
    expect(previewBattle(seen, "muscovy").def[0]!.need).toBe(def("infantry").def_ + N.techBonus);
    expect(simulateBattle(seen, "muscovy", 300).win).toBeLessThan(none.win);
  });

  it("RULE-AA-FIRE in raids (default ruling): a mobile gun fires at most its dice cap at raiders, a fixed gun at every raider", () => {
    for (const [gun, dice] of [["mobile_aa_gun", N.mobileAaMaxDice], ["aa_gun", 5]] as const) {
      let s = at(empty(3), "B", "combat_move");
      put(s, gun, "G", "rhineland");
      const bs = [0, 1, 2, 3, 4].map(() => put(s, "bomber", "B", "brit_isles"));
      expect(raidFlak(s, "rhineland")).toEqual({ gun, need: gun === "aa_gun" ? N.aaGunHitOn : N.mobileAaHitOn, dice: gun === "aa_gun" ? null : N.mobileAaMaxDice });
      for (const b of bs) s = apply(s, { type: "move", unitIds: [b.id], to: "rhineland", raid: true });
      s = apply(s, { type: "endPhase" });
      expect(s.raidLog!.filter((r) => r.aaRoll !== undefined).length).toBe(dice);
    }
    // the raid panel's shoot-down number counts Radar only once the raider has seen it
    const r = at(empty(), "B", "combat_move");
    put(r, "aa_gun", "G", "rhineland");
    r.tech.G = ["radar"];
    expect(raidFlak(r, "rhineland")!.need).toBe(N.aaGunHitOn);
    r.revealed = { G: ["radar"] };
    expect(raidFlak(r, "rhineland")!.need).toBe(N.aaGunHitOn + N.techBonus);
    expect(raidFlak(at(empty(), "B", "combat_move"), "rhineland")).toBeNull();
  });
});
