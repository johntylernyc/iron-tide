// A battle in which no unit can hit the other side must end (rules: "The battle ends ... when no unit left on either
// side can hit the other"). Seeds 805 and 1240 of the 0.4.2 balance run hung here: attacking submarines against a
// carrier's fighter left afloat after the carrier sank (R042-16) rolled tens of thousands of empty rounds.
import { describe, expect, it } from "vitest";
import { newGame, apply, def, attackersHarmless, pendingBattles, facilityMap } from "./index";
import type { GameState, PowerId, Unit, UnitType } from "./types";

let seq = 0;
function put(s: GameState, type: UnitType, owner: PowerId, loc: string, extra: Partial<Unit> = {}): Unit {
  const m = def(type).move;
  const u: Unit = { id: `y${++seq}`, type, owner, loc, dmg: 0, moves: m, m0: m, from: loc, ...extra };
  s.units.push(u);
  return u;
}
function combatAt(zone: string): GameState {
  const s = newGame(1, { research: false });
  s.active = "J"; s.phase = "combat";
  s.heldHubs = Object.keys(facilityMap(s)).filter((id) => s.owners[id] === "J");
  s.takenThisTurn = []; s.neutralPaid = []; s.battles = {};
  s.units = s.units.filter((u) => u.loc !== zone);
  return s;
}

describe("sea battles nobody can win", () => {
  it("attacking submarines against defending aircraft only end after one round", () => {
    const s = combatAt("carolines");
    const subs = [0, 1, 2].map(() => put(s, "submarine", "J", "carolines", { from: "s_china", moves: 0 }));
    const f = put(s, "fighter", "A", "carolines");
    expect(pendingBattles(s)).toContain("carolines");
    expect(attackersHarmless(s, "carolines")).toBe(true);
    const n = apply(s, { type: "fight", loc: "carolines", mode: "all" });
    expect(n.battles["carolines"]!.round).toBe(1);
    expect(pendingBattles(n)).not.toContain("carolines");
    expect(n.units.filter((u) => subs.some((x) => x.id === u.id))).toHaveLength(3); // nothing could hit them either
    expect(n.units.some((u) => u.id === f.id)).toBe(true);
  });

  it("a destroyer, or a defending ship, keeps the battle going", () => {
    const s = combatAt("carolines");
    put(s, "submarine", "J", "carolines", { from: "s_china", moves: 0 });
    put(s, "fighter", "A", "carolines");
    put(s, "transport", "A", "carolines");
    expect(attackersHarmless(s, "carolines")).toBe(false); // the sub can sink the transport
    const t = combatAt("carolines");
    put(t, "submarine", "J", "carolines", { from: "s_china", moves: 0 });
    put(t, "fighter", "J", "carolines", { from: "s_china" });
    put(t, "submarine", "A", "carolines");
    expect(attackersHarmless(t, "carolines")).toBe(false); // sub against sub
    const u = combatAt("carolines");
    put(u, "fighter", "J", "carolines", { from: "s_china" });
    put(u, "submarine", "A", "carolines");
    expect(attackersHarmless(u, "carolines")).toBe(true); // aircraft can't find subs without a destroyer
    put(u, "destroyer", "J", "carolines", { from: "s_china" });
    expect(attackersHarmless(u, "carolines")).toBe(false);
  });
});
