// The engine queries the web, iOS and Android panels read for 0.4.2 rules (no rule logic in the UIs).
import { describe, expect, it } from "vitest";
import {
  newGame, apply, def, facilityMap, canMoveNow, deployEndBlock, forfeitReserve, unlandedAir, neutralEntryCost, neutralCostNote, RULES,
} from "./index";
import { RULE_NUMBERS as N } from "./ruleConstants";
import type { GameState, Phase, PowerId, Unit, UnitType } from "./types";

let seq = 0;
function put(s: GameState, type: UnitType, owner: PowerId | "N", loc: string, extra: Partial<Unit> = {}): Unit {
  const m = def(type).move;
  const u: Unit = { id: `q${++seq}`, type, owner, loc, dmg: 0, moves: m, m0: m, from: loc, ...extra };
  s.units.push(u);
  return u;
}
function at(s: GameState, p: PowerId, phase: Phase): GameState {
  s.active = p; s.phase = phase;
  s.heldHubs = Object.keys(facilityMap(s)).filter((id) => s.owners[id] === p);
  s.takenThisTurn = []; s.neutralPaid = []; s.battles = {};
  return s;
}
const game = () => newGame(1, { research: false });

describe("UI queries", () => {
  it("canMoveNow: units that fought sit out the support moves, aircraft with no landing under them and deck fighters still move", () => {
    const s = at(game(), "G", "noncombat");
    const inf = put(s, "infantry", "G", "rhineland", { fought: true });
    const ftr = put(s, "fighter", "G", "rhineland", { fought: true });
    const fresh = put(s, "infantry", "G", "rhineland");
    const cv = put(s, "carrier", "G", "baltic");
    const deck = put(s, "fighter", "G", "baltic", { loadedOn: cv.id });
    expect(canMoveNow(s, inf)).toBe(false);
    expect(canMoveNow(s, ftr)).toBe(false); // ruling 15: it fought and already sits on a safe landing
    expect(canMoveNow(s, put(s, "fighter", "G", "n_sea", { fought: true }))).toBe(true); // fought, no landing under it: flies to land
    expect(canMoveNow(s, fresh)).toBe(true);
    expect(canMoveNow(s, deck)).toBe(true);
    expect(canMoveNow(s, put(s, "infantry", "R", "muscovy"))).toBe(false); // not the active power's
    s.phase = "combat_move";
    expect(canMoveNow(s, inf)).toBe(true); // the rule is about support moves only
  });

  it("deployEndBlock names units that can still be placed and where; forfeitReserve lists the rest", () => {
    const s = at(game(), "B", "deploy");
    s.reserve.B = ["infantry", "infantry"];
    expect(deployEndBlock(s)).toMatch(/^Place every unit that can still be deployed first: infantry x2 \(at .*United Kingdom/);
    expect(forfeitReserve(s)).toEqual([]);
    expect(() => apply(s, { type: "endPhase" })).toThrow(/Place every unit/); // the engine agrees
    s.heldHubs = [];
    expect(deployEndBlock(s)).toBeNull();
    expect(forfeitReserve(s)).toEqual(["infantry", "infantry"]);
    expect(apply(s, { type: "endPhase" }).reserve.B).toEqual([]); // forfeit
  });

  it("unlandedAir lists the aircraft the engine would lose: the power's own, not an ally's", () => {
    const s = at(game(), "B", "noncombat");
    s.units = s.units.filter((u) => u.loc !== "n_sea");
    const own = put(s, "fighter", "B", "n_sea");
    const ally = put(s, "fighter", "A", "n_sea");
    expect(unlandedAir(s).map((u) => u.id)).toEqual([own.id]);
    const after = apply(s, { type: "endPhase" }); // the engine agrees: the UK fighter runs out of fuel, the US one lands on its own turn
    expect(after.units.some((u) => u.id === own.id)).toBe(false);
    expect(after.units.some((u) => u.id === ally.id)).toBe(true);
    put(s, "carrier", "B", "n_sea");
    expect(unlandedAir(s)).toEqual([]); // the carrier's deck takes it
  });

  it("neutralEntryCost: the penalty for an occupied neutral in attack moves, once per turn", () => {
    const s = at(game(), "J", "combat_move");
    const neutral = Object.keys(RULES.regions).find((id) => s.owners[id] === "N" && s.units.some((u) => u.loc === id && u.owner === "N"))!;
    expect(neutralEntryCost(s, neutral)).toBe(N.neutralPenalty);
    expect(neutralCostNote(s, neutral)).toMatch(new RegExp(`costs ${N.neutralPenalty} credits`));
    s.neutralPaid.push(neutral);
    expect(neutralEntryCost(s, neutral)).toBe(0);
    expect(neutralCostNote(s, neutral)).toBeNull();
    expect(neutralEntryCost(at(game(), "J", "noncombat"), neutral)).toBe(0);
  });
});
