import { def, unitCost, unitTeam } from "./query";
import type { GameState, PowerId, Unit } from "./types";

/** Land units riding a ship can't fight in a sea battle, so they add no attack or defense (they still count toward cost). */
const fights = (u: Unit) => !(u.loadedOn && def(u.type).dom === "land");

/** Total attack, defense and credit cost of some units. */
export interface PowerStats { attack: number; defense: number; cost: number }

/**
 * Total attack, defense and credit cost of `units`, whoever owns them: the inspect card's and the move tray's totals
 * (#292; zonePowerLines splits the same sums by side). Attack and defense skip troops aboard a ship, which can't take
 * part in a battle there; cost counts every unit, cargo included, at its owner's price (neutrals at list price).
 */
export function zonePowerStats(game: GameState, units: Unit[]): PowerStats {
  const t: PowerStats = { attack: 0, defense: 0, cost: 0 };
  for (const u of units) {
    const d = def(u.type);
    if (fights(u)) { t.attack += d.atk; t.defense += d.def_; }
    t.cost += u.owner === "N" ? d.cost : unitCost(game, u.owner as PowerId, u.type);
  }
  return t;
}

/**
 * Totals for the units listed in a zone's side panel, one line per side
 * (e.g. "Axis · attack 41 · defense 37 · cost 96"). One line without the side name when only one side is present.
 * Attack and defense skip units that can't take part in a battle there (troops aboard transports); cost counts every
 * listed unit, cargo included. Pass the units the player can actually see (hidden submarines are left out by the caller).
 */
export function zonePowerLines(game: GameState, units: Unit[]): string[] {
  const sides = new Map<string, Unit[]>();
  for (const u of units) {
    const k = u.owner === "N" ? "Neutral" : unitTeam(u);
    (sides.get(k) ?? sides.set(k, []).get(k)!).push(u);
  }
  return [...sides].map(([k, us]) => {
    const t = zonePowerStats(game, us);
    return `${sides.size > 1 ? `${k} · ` : "Total "}attack ${t.attack} · defense ${t.defense} · cost ${t.cost}`;
  });
}
