import { REGIONS, REGION_BY_ID, UNIT_SPECS, apply, boughtCost, legalPlacements, other, reachable, unitsAt } from "./game";
import type { Action, GameState, Unit, UnitType } from "./types";

/** Strength estimate: expected hits per round (probability a die is a hit, summed). */
const power = (us: Unit[], att: boolean) => us.reduce((n, u) => n + (att ? UNIT_SPECS[u.type].attack : UNIT_SPECS[u.type].defense) / 6, 0);
const hp = (us: Unit[]) => us.length;

/** Returns the next action for the active player (simple heuristic opponent). */
export function ai(s: GameState): Action {
  const me = s.active;
  if (s.phase === "purchase") {
    const budget = s.treasury[me] - boughtCost(s);
    const pick: UnitType | null = budget >= 8 && s.bought.length % 4 === 3 ? "wings" : budget >= 5 && s.bought.length % 2 === 0 ? "tanks" : budget >= 3 ? "rifles" : null;
    return pick ? { type: "buy", unit: pick } : { type: "endPurchase" };
  }
  if (s.phase === "move") {
    // Find a profitable attack: sum of units that can reach an enemy-held region vs its defenders.
    const targets = REGIONS.filter((r) => unitsAt(s, r.id, other(me)).length || (s.owners[r.id] !== me));
    let best: { to: string; ids: number[]; score: number } | null = null;
    for (const t of targets) {
      const def = unitsAt(s, t.id, other(me));
      const cands = s.units.filter((u) => u.owner === me && u.left > 0 && reachable(s, u).has(t.id));
      if (!cands.length) continue;
      // Group by origin so a single move action is legal; pick the origin with most strength.
      const byFrom = new Map<string, Unit[]>();
      for (const u of cands) byFrom.set(u.at, [...(byFrom.get(u.at) ?? []), u]);
      for (const [from, us] of byFrom) {
        // Keep one rifle home in a capital/factory region.
        const keep = REGION_BY_ID[from]!.factory ? 1 : 0;
        const spare = us.filter((u) => u.type !== "wings").slice(0, Math.max(0, us.filter((x) => x.type !== "wings").length - keep));
        const send = [...spare, ...us.filter((u) => u.type === "wings" && def.length)];
        if (!send.length) continue;
        const ratio = def.length ? (power(send, true) * hp(def)) / Math.max(0.01, power(def, false) * hp(send)) : 2;
        const capBonus = t.capitalOf === other(me) ? 1.5 : 1;
        const score = ratio * capBonus * (1 + t.income / 6);
        if ((def.length ? ratio > 1.15 : true) && (!best || score > best.score)) best = { to: t.id, ids: send.map((u) => u.id), score };
      }
    }
    if (best) return { type: "move", unitIds: best.ids, to: best.to };
    // Otherwise nudge idle ground units toward the nearest enemy-owned region.
    for (const u of s.units.filter((x) => x.owner === me && x.left > 0 && x.type !== "wings")) {
      const r = reachable(s, u);
      let pick: string | null = null, bd = 1e9;
      for (const [id] of r) {
        if (unitsAt(s, id, other(me)).length) continue;
        const d = Math.abs(REGION_BY_ID[id]!.x - 900 * (me === "meridian" ? 1 : 0) - (me === "meridian" ? 0 : 0));
        const tx = me === "meridian" ? 860 : 250;
        const dist = Math.abs(REGION_BY_ID[id]!.x - tx) + d * 0;
        if (dist < bd) { bd = dist; pick = id; }
      }
      const here = Math.abs(REGION_BY_ID[u.at]!.x - (me === "meridian" ? 860 : 250));
      if (pick && bd < here && !(REGION_BY_ID[u.at]!.capitalOf === me && unitsAt(s, u.at, me).length <= 2)) return { type: "move", unitIds: [u.id], to: pick };
    }
    return { type: "endMove" };
  }
  // place
  if (s.bought.length) {
    const spots = legalPlacements(s);
    const at = spots.find((id) => REGION_BY_ID[id]!.capitalOf === me) ?? spots[0];
    if (at) return { type: "place", unit: s.bought[0]!, at };
  }
  return { type: "endTurn" };
}
export { apply };
