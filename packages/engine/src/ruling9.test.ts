// John's ruling 9 (#270, 2026-12-22): R042-15 extends from "took part in a battle" to "moved in attack moves". A unit that
// moved in attack moves has no support moves; aircraft may still fly to a safe landing unless they already sit on one;
// troops aboard a transport that fought may still unload, but troops that sailed and couldn't land stay aboard.
import { describe, expect, it } from "vitest";
import { newGame, apply, def, facilityMap, reachable, moveTargets, canMoveNow, whyCantMove, unlandedTransports, coastRegions } from "./index";
import { RULE_NUMBERS as N } from "./ruleConstants";
import type { Action, GameState, PowerId, Phase, Unit, UnitType } from "./types";

let seq = 0;
function put(s: GameState, type: UnitType, owner: PowerId | "N", loc: string, extra: Partial<Unit> = {}): Unit {
  const m = def(type).move;
  const u: Unit = { id: `r${++seq}`, type, owner, loc, dmg: 0, moves: m, m0: m, from: loc, ...extra };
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
const U = (s: GameState, id: string) => s.units.find((u) => u.id === id)!;
/** From attack moves to support moves with no battle on the way. */
const toSupport = (s: GameState) => go(s, { type: "endPhase" }, { type: "endPhase" });

describe("ruling 9: no support moves after attack moves", () => {
  it("R042-15 a cruiser that sailed to shell a coast, and a ship that slipped away, stay put in support moves", () => {
    let s = at(empty(), "J", "combat_move");
    const cr = put(s, "cruiser", "J", "e_china");
    put(s, "infantry", "N", "mekong_delta");
    const esc = put(s, "destroyer", "J", "japan_sea");
    put(s, "submarine", "A", "japan_sea");
    s = go(s, { type: "move", unitIds: [cr.id], to: "s_china" });
    expect(moveTargets(s, U(s, esc.id)).has("jp_east")).toBe(true);
    s = go(s, { type: "move", unitIds: [esc.id], to: "jp_east" });
    s = toSupport(s);
    expect(s.phase).toBe("noncombat");
    for (const id of [cr.id, esc.id]) {
      expect(reachable(s, U(s, id)).size).toBe(0);
      expect(canMoveNow(s, U(s, id))).toBe(false);
      expect(whyCantMove(s, U(s, id), "e_china")).toMatch(/moved in the attack moves/);
    }
    // a ship that didn't move in attack moves still may
    const idle = put(s, "cruiser", "J", "e_china");
    expect(canMoveNow(s, idle)).toBe(true);
  });

  it("R042-15 an iced-in ship that sailed out, and a tank that captured empty land, stay put in support moves", () => {
    let s = at(empty(), "G", "combat_move");
    s.round = N.roundsPerYear;
    const ice = put(s, "destroyer", "G", "arctic");
    const tk = put(s, "tank", "G", "vistula");
    s = go(s, { type: "move", unitIds: [ice.id], to: "norwegian" }, { type: "move", unitIds: [tk.id], to: "black_earth" });
    expect(s.owners.black_earth).toBe("G");
    s = toSupport(s);
    expect(canMoveNow(s, U(s, ice.id))).toBe(false);
    expect(reachable(s, U(s, tk.id)).size).toBe(0);
    expect(() => apply(s, { type: "move", unitIds: [tk.id], to: "vistula" })).toThrow(/moved in the attack moves/);
  });

  it("R042-15 aircraft: one that attacked still flies to a safe landing, one already on a safe landing or retreated stays", () => {
    // attacked and won: the captured land is no landing, so it flies home
    let s = at(empty(), "G", "combat_move");
    const f = put(s, "fighter", "G", "vistula");
    const inf = put(s, "infantry", "G", "vistula");
    put(s, "infantry", "R", "black_earth", { moves: 0 });
    for (let seed = 1; seed < 40; seed++) {
      let g = structuredClone(s); g.rng = seed;
      g = go(g, { type: "move", unitIds: [f.id, inf.id], to: "black_earth" }, { type: "endPhase" }, { type: "fight", loc: "black_earth", mode: "all" });
      if (g.owners.black_earth !== "G" || !U(g, f.id)) continue;
      g = apply(g, { type: "endPhase" });
      expect(canMoveNow(g, U(g, f.id))).toBe(true);
      expect(reachable(g, U(g, f.id)).has("vistula")).toBe(true);
      expect(canMoveNow(g, U(g, inf.id))).toBe(false);
      break;
    }
    // an aircraft that moved in attack moves and sits on a safe landing can't move again
    const q = at(empty(), "G", "noncombat");
    const parked = put(q, "fighter", "G", "danube", { attackMoved: true, moves: 2 });
    expect(canMoveNow(q, parked)).toBe(false);
    expect(whyCantMove(q, parked, "vistula")).toMatch(/already sits on a safe landing/);
    // one that retreated landed in the retreat: no movement left
    const r = at(empty(), "G", "combat");
    for (let i = 0; i < 4; i++) put(r, "infantry", "R", "baltic_coast");
    put(r, "infantry", "G", "baltic_coast", { from: "vistula", moves: 0, attackMoved: true });
    const ftr = put(r, "fighter", "G", "baltic_coast", { from: "vistula", moves: 2, attackMoved: true });
    r.battles["baltic_coast"] = { round: 1, done: false };
    const back = go(r, { type: "retreat", loc: "baltic_coast", to: "vistula" }, { type: "endPhase" });
    expect(back.phase).toBe("noncombat");
    expect(canMoveNow(back, U(back, ftr.id))).toBe(false);
  });

  it("R042-15 troops that sailed and couldn't land stay aboard; troops on a transport that fought where it stood may unload", () => {
    let s = at(empty(), "J", "combat_move");
    const tr = put(s, "transport", "J", "e_china");
    const inf = put(s, "infantry", "J", "e_china", { loadedOn: tr.id, moves: 0 });
    put(s, "infantry", "N", "mekong_delta");
    for (const r of coastRegions("s_china")) if (r !== "mekong_delta") s.owners[r] = "J"; // the neutral is the only landing
    s.credits.J = 3;
    s = go(s, { type: "move", unitIds: [tr.id], to: "s_china" });
    s.credits.J = 0; // spent elsewhere: the neutral landing can no longer be paid for
    expect(unlandedTransports(s)).toEqual([]);
    s = toSupport(s);
    expect(s.phase).toBe("noncombat");
    expect(reachable(s, U(s, inf.id)).size).toBe(0);
    expect(whyCantMove(s, U(s, inf.id), "treaty_coast")).toMatch(/stay aboard/);
    expect(reachable(s, U(s, tr.id)).size).toBe(0);
    // ruling 2: passengers of a transport that fought where it stood (it didn't sail) may still unload
    let b = at(empty(), "J", "combat_move");
    const t2 = put(b, "transport", "J", "e_china");
    const pax = put(b, "infantry", "J", "e_china", { loadedOn: t2.id, moves: 0 });
    put(b, "submarine", "A", "e_china");
    const bb = put(b, "battleship", "J", "yellow_sea");
    b = go(b, { type: "move", unitIds: [bb.id], to: "e_china" }, { type: "endPhase" }, { type: "fight", loc: "e_china", mode: "all" });
    if (U(b, t2.id)) {
      b = apply(b, { type: "endPhase" });
      expect(U(b, pax.id).attackMoved).toBeFalsy();
      expect(reachable(b, U(b, pax.id)).has("treaty_coast")).toBe(true);
    }
  });

  it("R042-15 the mark is per turn: units that moved in attack moves move again on their next turn", () => {
    let s = at(empty(), "R", "combat_move");
    s.owners.vistula = "G";
    const tk = put(s, "tank", "R", "black_earth");
    s = go(s, { type: "move", unitIds: [tk.id], to: "vistula" });
    expect(U(s, tk.id).attackMoved).toBe(true);
    let k = 0;
    while (s.active === "R" && k++ < 10) s = apply(s, { type: "endPhase" });
    while (s.active !== "R" && k++ < 60) s = apply(s, { type: "endPhase" });
    expect(U(s, tk.id).attackMoved).toBeUndefined();
  });
});
