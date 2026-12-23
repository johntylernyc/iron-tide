// R045-01: in attack moves the active power's ships may move to the sea zone they are already in, to attack enemy units
// sharing it. Its units there then fight as attackers, the same battle as a move-in.
import { describe, expect, it } from "vitest";
import {
  newGame, apply, def, facilityMap, pendingBattles, engageOptions, engageBlock, battleSides, retreatOptions, retreatBlock, simulateBattle,
  previewBattle, whyCantMove, moveTargets, isAttackMove, reachable, heldFromSupport, botAction, plannedOrders, plannedOrderOdds, cancelOrder, describeOrder, ICE_ZONES,
} from "./index";
import type { Action, GameState, PowerId, Phase, Unit, UnitType } from "./types";

let seq = 0;
function put(s: GameState, type: UnitType, owner: PowerId | "N", loc: string, extra: Partial<Unit> = {}): Unit {
  const m = def(type).move;
  const u: Unit = { id: `e${++seq}`, type, owner, loc, dmg: 0, moves: m, m0: m, from: loc, ...extra };
  s.units.push(u);
  return u;
}
function at(s: GameState, p: PowerId, phase: Phase): GameState {
  s.active = p; s.phase = phase;
  s.heldHubs = Object.keys(facilityMap(s)).filter((id) => s.owners[id] === p);
  s.takenThisTurn = []; s.neutralPaid = []; s.battles = {};
  return s;
}
const empty = (seed = 1) => { const s = newGame(seed, { research: false }); s.units = []; return s; };
const go = (s: GameState, ...as: Action[]) => as.reduce((g, a) => apply(g, a), s);
const U = (s: GameState, id: string) => s.units.find((u) => u.id === id);
/** The attack in place a player orders: select the ships in the zone and confirm the zone itself. */
const eng = (s: GameState, loc: string): Action => ({ type: "move", unitIds: s.units.filter((u) => u.owner === s.active && u.loc === loc && !u.loadedOn).map((u) => u.id), to: loc });
const fightAll = (s: GameState, loc: string) => { let g = s, k = 0; while (pendingBattles(g).includes(loc) && k++ < 40) g = apply(g, { type: "fight", loc, mode: "round" }); return g; };

/** The stand-off the task describes: a UK fleet with a loaded transport in the North Sea and one German submarine. */
function northSea(seed = 1) {
  const s = at(empty(seed), "B", "combat_move");
  const dd = put(s, "destroyer", "B", "n_sea"), ca = put(s, "cruiser", "B", "n_sea");
  const tr = put(s, "transport", "B", "n_sea");
  const inf = put(s, "infantry", "B", "n_sea", { loadedOn: tr.id });
  const sub = put(s, "submarine", "G", "n_sea");
  return { s, dd, ca, tr, inf, sub };
}

describe("R045-01 attack in a shared sea zone", () => {
  it("R045-01 a stand-off is no battle until it is engaged; then every unit of ours there fights it as attackers", () => {
    const { s, dd, ca, tr, sub } = northSea();
    expect(pendingBattles(s)).not.toContain("n_sea");
    expect(engageOptions(s)).toEqual(["n_sea"]);
    // the ships' own zone is a move target in attack moves (the map shows it, like any attack); cargo's isn't
    expect(moveTargets(s, U(s, dd.id)!).has("n_sea")).toBe(true);
    expect(moveTargets(s, U(s, tr.id)!).has("n_sea")).toBe(true);
    expect(isAttackMove(s, [U(s, dd.id)!], "n_sea")).toBe(true);
    const g = go(s, eng(s, "n_sea"));
    expect(g.engaged).toEqual(["n_sea"]);
    expect(moveTargets(g, U(g, dd.id)!).has("n_sea")).toBe(false);
    expect(pendingBattles(g)).toContain("n_sea");
    expect(engageOptions(g)).toEqual([]);
    const { atk, dfn } = battleSides(g, "n_sea");
    expect(atk.map((u) => u.id).sort()).toEqual([dd.id, ca.id, tr.id].sort()); // cargo doesn't fight
    expect(dfn.map((u) => u.id)).toEqual([sub.id]);
    // the diary names the declared battle
    expect(g.diary?.some((d) => /Attacked the enemy ships sharing North Sea/.test(d.text))).toBe(true);
    // combat: the same battle code as a move-in
    let c = go(g, { type: "endPhase" });
    expect(c.phase).toBe("combat");
    c = apply(c, { type: "fight", loc: "n_sea", mode: "all" });
    expect(pendingBattles(c)).not.toContain("n_sea");
    expect(c.lastReport?.loc).toBe("n_sea");
    expect(c.lastReport?.start?.att.length).toBe(3);
  });

  it("R045-01 the same battle as a move-in: an ally's units in the zone sit out, deck fighters fight", () => {
    const s = at(empty(), "A", "combat_move");
    const cv = put(s, "carrier", "A", "n_sea");
    const f = put(s, "fighter", "A", "n_sea", { loadedOn: cv.id });
    const ukDd = put(s, "destroyer", "B", "n_sea");
    put(s, "submarine", "G", "n_sea"); put(s, "destroyer", "G", "n_sea");
    expect(engageOptions(s)).toEqual(["n_sea"]);
    const g = go(s, eng(s, "n_sea"));
    const ids = battleSides(g, "n_sea").atk.map((u) => u.id);
    expect(ids).toContain(f.id); expect(ids).toContain(cv.id); expect(ids).not.toContain(ukDd.id);
  });

  it("R045-01 refusals: wrong phase, land, nothing of ours, no enemy, already engaged, all moved in, harmless, iced in", () => {
    const { s } = northSea();
    // wrong phase
    const buy = { ...s, phase: "purchase" as Phase };
    expect(engageBlock(buy, "n_sea")).toMatch(/attack-move phase/);
    expect(moveTargets(buy, buy.units.find((u) => u.type === "destroyer")!).has("n_sea")).toBe(false);
    expect(engageOptions(buy)).toEqual([]);
    // land: there is no stand-off on land
    expect(engageBlock(s, "brit_isles")).toMatch(/Only at sea/);
    // no units of ours there
    put(s, "destroyer", "G", "baltic");
    expect(engageBlock(s, "baltic")).toMatch(/no units/);
    // no enemy there (a submerged sub is hidden)
    const q = at(empty(), "B", "combat_move");
    put(q, "destroyer", "B", "approaches"); put(q, "submarine", "G", "approaches", { submerged: true });
    expect(engageBlock(q, "approaches")).toMatch(/no enemy units/);
    // already engaged
    const g = go(s, eng(s, "n_sea"));
    expect(() => apply(g, eng(g, "n_sea"))).toThrow(/already ordered the attack/);
    // every unit of ours there moved in: the battle is already set
    const m = at(empty(), "B", "combat_move");
    const d2 = put(m, "destroyer", "B", "approaches"); put(m, "submarine", "G", "n_sea");
    const m2 = go(m, { type: "move", unitIds: [d2.id], to: "n_sea" });
    expect(pendingBattles(m2)).toContain("n_sea");
    expect(engageBlock(m2, "n_sea")).toMatch(/already set/);
    // harmless: transports don't attack
    const h = at(empty(), "B", "combat_move");
    const ht = put(h, "transport", "B", "n_sea"); put(h, "submarine", "G", "n_sea");
    expect(engageBlock(h, "n_sea")).toMatch(/can hurt/);
    expect(whyCantMove(h, ht, "n_sea")).toBe(engageBlock(h, "n_sea")); // the refusal says why
    expect(moveTargets(h, ht).has("n_sea")).toBe(false);
    expect(() => apply(h, { type: "move", unitIds: [ht.id], to: "n_sea" })).toThrow(/can hurt/);
    expect(engageOptions(h)).toEqual([]);
    // iced in: a ship left in the frozen Arctic can't attack (its exit is open, so it isn't trapped)
    const ice = at(empty(), "R", "combat_move"); ice.round = 4;
    expect(ICE_ZONES.has("arctic")).toBe(true);
    put(ice, "destroyer", "R", "arctic"); put(ice, "submarine", "G", "arctic");
    expect(engageBlock(ice, "arctic")).toMatch(/iced in/);
  });

  it("R045-01 engaged units stay and fight: they can't sail off in attack moves, and undo takes the order back", () => {
    const { s, dd } = northSea();
    expect(reachable(s, U(s, dd.id)!).size).toBeGreaterThan(0); // before: it may slip away from the shared zone
    const acts: Action[] = [eng(s, "n_sea")];
    const g = go(s, ...acts);
    expect(reachable(g, U(g, dd.id)!).size).toBe(0);
    expect(whyCantMove(g, U(g, dd.id)!, "approaches")).toMatch(/declared a battle in North Sea/);
    // a planned order: listed with its odds, cancellable
    const plan = plannedOrders([s], acts, "combat_move", g);
    expect(plan.length).toBe(1);
    expect(plan[0]!.attack).toBe("n_sea");
    expect(describeOrder(plan[0]!).text).toMatch(/^Attack in place with/);
    const odds = plannedOrderOdds(plan, [s], g, 40).get(0);
    expect(odds && odds.win).toBeGreaterThan(0.5);
    const back = cancelOrder(g, [s], acts, 0);
    expect(back.game.engaged ?? []).toEqual([]);
    expect(pendingBattles(back.game)).not.toContain("n_sea");
  });

  it("R045-01 more units may sail into an engaged zone and join the battle", () => {
    const { s } = northSea();
    const bb = put(s, "battleship", "B", "approaches");
    const g = go(s, eng(s, "n_sea"), { type: "move", unitIds: [bb.id], to: "n_sea" });
    expect(battleSides(g, "n_sea").atk.map((u) => u.id)).toContain(bb.id);
  });

  it("R045-01 the engaging fleet may retreat like any attacker, to a quiet zone and never into the ice", () => {
    const s = at(empty(7), "B", "combat_move"); s.round = 4; // winter: the Arctic is frozen
    put(s, "battleship", "B", "norwegian"); // two hits to sink: it is still there after round one
    put(s, "battleship", "G", "norwegian");
    put(s, "destroyer", "G", "n_sea");
    // a stand-off where the enemy is far stronger: the bot wouldn't, but a player may
    let g = go(s, eng(s, "norwegian"), { type: "endPhase" });
    expect(retreatBlock(g, "norwegian")).toMatch(/Fight at least one round/);
    g = apply(g, { type: "fight", loc: "norwegian", mode: "round" });
    expect(pendingBattles(g)).toContain("norwegian");
    const opts = retreatOptions(g, "norwegian");
    expect(opts).not.toContain("arctic"); // RULE-ARCTIC-ICE
    expect(opts).not.toContain("n_sea"); // enemy-held
    expect(opts.length).toBeGreaterThan(0);
    const r = apply(g, { type: "retreat", loc: "norwegian", to: opts[0] });
    expect(r.units.find((u) => u.owner === "B")!.loc).toBe(opts[0]);
    expect(pendingBattles(r)).not.toContain("norwegian");
  });

  it("R045-01 a stand-off that is not engaged keeps the old retreat rule (ships that began there can't retreat)", () => {
    const s = at(empty(), "B", "combat_move");
    const b1 = put(s, "battleship", "B", "n_sea"), b2 = put(s, "battleship", "B", "approaches");
    for (let i = 0; i < 3; i++) put(s, "battleship", "G", "n_sea");
    let g = go(s, { type: "move", unitIds: [b2.id], to: "n_sea" }, { type: "endPhase" });
    g = apply(g, { type: "fight", loc: "n_sea", mode: "round" });
    expect(pendingBattles(g)).toContain("n_sea");
    expect(battleSides(g, "n_sea").atk.map((u) => u.id)).toContain(b1.id); // it fights (R042-17)...
    const r = apply(g, { type: "retreat", loc: "n_sea" });
    expect(U(r, b1.id)?.loc).toBe("n_sea"); // ...but only the ship that sailed in falls back
    expect(U(r, b2.id)?.loc).toBe("approaches");
  });

  it("R045-01 with R042-15 (ruling 9): units that engaged took part in a battle and have no support moves; cargo may still unload", () => {
    for (let seed = 1; seed < 30; seed++) {
      const { s, dd, tr, inf } = northSea(seed);
      let g = go(s, eng(s, "n_sea"), { type: "endPhase" });
      g = fightAll(g, "n_sea");
      if (!U(g, tr.id) || !U(g, dd.id) || g.units.some((u) => u.owner === "G" && u.loc === "n_sea")) continue;
      g = go(g, { type: "endPhase" });
      expect(g.phase).toBe("noncombat");
      expect(heldFromSupport(g, U(g, dd.id)!)).toBe(true);
      expect(reachable(g, U(g, dd.id)!).size).toBe(0);
      expect(reachable(g, U(g, tr.id)!).size).toBe(0);
      // ruling 2: troops aboard a transport that fought where it stood may still unload onto friendly coast
      g = apply(g, { type: "move", unitIds: [inf.id], to: "brit_isles" });
      expect(U(g, inf.id)!.loc).toBe("brit_isles");
      expect(g.engaged).toBeUndefined();
      return;
    }
    throw new Error("no seed with a clean win");
  });

  it("R045-01 a cleared zone lets transports from elsewhere unload there in the support moves", () => {
    for (let seed = 1; seed < 30; seed++) {
      const { s } = northSea(seed);
      const tr2 = put(s, "transport", "B", "approaches"), inf2 = put(s, "infantry", "B", "approaches", { loadedOn: tr2.id });
      // without the engage, the lone sub keeps the second transport out of the North Sea in support moves
      const quiet = go(s, { type: "endPhase" }, { type: "endPhase" });
      expect(whyCantMove(quiet, U(quiet, tr2.id)!, "n_sea")).toMatch(/enemy ships/);
      let g = go(s, eng(s, "n_sea"), { type: "endPhase" });
      g = fightAll(g, "n_sea");
      if (g.units.some((u) => u.owner === "G" && u.loc === "n_sea")) continue;
      g = go(g, { type: "endPhase" });
      g = apply(g, { type: "move", unitIds: [tr2.id], to: "n_sea" });
      g = apply(g, { type: "move", unitIds: [inf2.id], to: "brit_isles" });
      expect(U(g, inf2.id)!.loc).toBe("brit_isles");
      return;
    }
    throw new Error("no seed with a clean win");
  });

  it("R045-01 forecast: odds for an engage before and after it is declared, and the battle preview", () => {
    const { s } = northSea();
    const before = simulateBattle(s, "n_sea", 60);
    expect(before.win).toBeGreaterThan(0.5);
    expect(before.attStart.destroyer).toBe(1);
    const g = go(s, eng(s, "n_sea"));
    const after = simulateBattle(g, "n_sea", 60);
    expect(after.win).toBeCloseTo(before.win, 5);
    const pv = previewBattle(g, "n_sea");
    expect(pv.att.length).toBe(3); expect(pv.def.length).toBe(1); expect(pv.sea).toBe(true);
    // no forecast where there is nothing to engage
    expect(() => simulateBattle(s, "baltic", 10)).toThrow(/No battle/);
  });

  it("R045-01 bots engage a good stand-off and leave a bad one alone", () => {
    const s = at(empty(), "B", "combat_move");
    put(s, "destroyer", "B", "n_sea"); put(s, "cruiser", "B", "n_sea"); put(s, "transport", "B", "n_sea"); put(s, "submarine", "G", "n_sea");
    const a = botAction(s);
    expect(a.type === "move" && a.to).toBe("n_sea"); // the same order a player gives: a move to their own zone
    const bad = at(empty(), "B", "combat_move");
    put(bad, "destroyer", "B", "n_sea"); put(bad, "battleship", "G", "n_sea"); put(bad, "cruiser", "G", "n_sea");
    const b = botAction(bad);
    expect(b.type === "move" && b.to === "n_sea").toBe(false);
  });
});
