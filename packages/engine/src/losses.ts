// What a round or a whole battle cost each side: units destroyed, their purchase value, and the attack and
// defence strength that left the board with them. Pure arithmetic over the engine's own casualty lists,
// shared by web and iOS so both show the same figures.
import { def } from "./query";
import type { Casualty, DieRoll, Owner, RoundDetail, UnitSnap, UnitType } from "./types";

export interface SideLoss {
  units: number;            // destroyed
  damaged: number;          // hit but still standing (two-HP units)
  cost: number;             // purchase value of the destroyed units
  atk: number;              // sum of their attack values
  def: number;              // sum of their defence values
  byType: Partial<Record<UnitType, number>>;
  cargo: number;            // of the destroyed units, how many went down aboard a sunk transport (included in units, cost, atk, def)
}
export interface BattleLoss { att: SideLoss; def: SideLoss }

export const emptyLoss = (): SideLoss => ({ units: 0, damaged: 0, cost: 0, atk: 0, def: 0, byType: {}, cargo: 0 });

export function addCasualties(into: SideLoss, cas: Casualty[]): SideLoss {
  for (const c of cas) {
    if (c.fate === "damaged") { into.damaged++; continue; }
    const d = def(c.type);
    into.units++; if (c.aboard) into.cargo++; into.cost += d.cost; into.atk += d.atk; into.def += d.def_;
    into.byType[c.type] = (into.byType[c.type] ?? 0) + 1;
  }
  return into;
}

/** Every unit a round destroyed or damaged on each side: hits from the pre-round events and the main fire, then cargo lost with sunk ships. */
export function roundCasualties(d: RoundDetail): { att: Casualty[]; def: Casualty[] } {
  const mine = (side: "att" | "def") => d.pre.filter((p) => (p.side === "attacker") !== (side === "att")).flatMap((p) => p.casualties); // pre-round casualties fall on the other side
  return { att: [...mine("att"), ...d.attCas, ...(d.attCargo ?? [])], def: [...mine("def"), ...d.defCas, ...(d.defCargo ?? [])] };
}

/** Losses in one round, including anti-air, bombardment, submarine first strikes and land units lost aboard sunk transports. */
export function roundLoss(d: RoundDetail): BattleLoss {
  const att = emptyLoss(), dfn = emptyLoss(), c = roundCasualties(d);
  addCasualties(att, c.att); addCasualties(dfn, c.def);
  return { att, def: dfn };
}

/** Losses over a list of rounds (a whole battle, or the rounds since some point). */
export function battleLoss(history: RoundDetail[]): BattleLoss {
  const att = emptyLoss(), dfn = emptyLoss();
  for (const d of history) {
    const r = roundLoss(d);
    for (const [to, from] of [[att, r.att], [dfn, r.def]] as const) {
      to.units += from.units; to.cargo += from.cargo; to.damaged += from.damaged; to.cost += from.cost; to.atk += from.atk; to.def += from.def;
      for (const [t, n] of Object.entries(from.byType)) to.byType[t as UnitType] = (to.byType[t as UnitType] ?? 0) + n!;
    }
  }
  return { att, def: dfn };
}

/** Battle profit: the value of the enemy units a side destroyed minus the value it lost. Attacker +19 means defender -19. */
export function battleProfit(history: RoundDetail[]): { att: number; def: number } {
  const l = battleLoss(history), net = l.def.cost - l.att.cost;
  return { att: net, def: -net };
}

// ---- the per-unit battle board, shared by web and iOS ----
export interface BoardRow {
  id: string; type: UnitType; owner: Owner; dmg: number;
  need: number;                 // d10 target (0 = does not shoot)
  rolls: DieRoll[];             // every die this unit rolled in the last round (including anti-air and bombardment)
  fate?: "destroyed" | "damaged";
  support?: boolean;            // fired from outside the line (shore bombardment)
  aboard?: string;              // cargo that went down with this ship (it never fought)
  lostRound?: number;           // summary only: the round the unit was destroyed in
}
type LiveUnit = UnitSnap & { need?: number };

/** One row per unit that stood at the start of the last round (or the live line-up before round one). */
export function boardRows(side: "att" | "def", live: LiveUnit[], history: RoundDetail[], start?: { att: UnitSnap[]; def: UnitSnap[] }): BoardRow[] {
  const last = history[history.length - 1], prev = history.length > 1 ? history[history.length - 2] : undefined;
  const needs = new Map(live.map((u) => [u.id, u.need ?? 0]));
  if (!last) return live.map((u) => ({ id: u.id, type: u.type, owner: u.owner, dmg: u.dmg, need: u.need ?? 0, rolls: [] }));
  const units: UnitSnap[] = (prev ? (side === "att" ? prev.attLeft : prev.defLeft) : start?.[side]) ?? live;
  const mine = (p: { side: "attacker" | "defender" }) => (p.side === "attacker") === (side === "att");
  const rolls = [...(side === "att" ? last.attRolls : last.defRolls), ...last.pre.filter(mine).flatMap((p) => p.rolls)];
  const cas = roundCasualties(last)[side];
  const byUnit = new Map<string, DieRoll[]>();
  for (const r of rolls) byUnit.set(r.unitId, [...(byUnit.get(r.unitId) ?? []), r]);
  const fate = new Map<string, "destroyed" | "damaged">();
  for (const c of cas) fate.set(c.unitId, c.fate === "destroyed" || fate.get(c.unitId) === "destroyed" ? "destroyed" : "damaged");
  const rows: BoardRow[] = units.map((u) => {
    const rs = byUnit.get(u.id) ?? [];
    return { id: u.id, type: u.type, owner: u.owner, dmg: u.dmg, need: rs[0]?.need ?? needs.get(u.id) ?? 0, rolls: rs, fate: fate.get(u.id) };
  });
  const ids = new Set(units.map((u) => u.id));
  for (const [id, rs] of byUnit) if (!ids.has(id)) rows.push({ id, type: rs[0]!.type, owner: rs[0]!.owner, dmg: 0, need: rs[0]!.need, rolls: rs, support: true });
  // land units that went down with a transport this round: listed under it, though they never fought
  for (const c of cas) if (c.aboard && !ids.has(c.unitId)) {
    const at = rows.findIndex((r) => r.id === c.aboard), row: BoardRow = { id: c.unitId, type: c.type, owner: c.owner, dmg: 0, need: 0, rolls: [], fate: "destroyed", aboard: c.aboard };
    let i = at < 0 ? rows.length : at + 1;
    while (i < rows.length && rows[i]!.aboard === c.aboard) i++;
    rows.splice(i, 0, row);
  }
  return rows;
}

/**
 * Hits by a side, counted the way the battle log counts them: hits that landed on a unit (a kill or damage).
 * `wasted` are dice that hit when nothing was left to strike (the target fell to earlier hits in the same volley).
 */
export function sideHits(history: RoundDetail[], side: "att" | "def"): { round: number; total: number; wasted: number; wastedTotal: number } {
  const mine = (p: { side: "attacker" | "defender" }) => (p.side === "attacker") === (side === "att");
  const rolled = (d: RoundDetail) => (side === "att" ? d.attRolls : d.defRolls).filter((r) => r.hit).length + d.pre.filter(mine).reduce((a, p) => a + p.rolls.filter((r) => r.hit).length, 0);
  const landed = (d: RoundDetail) => (side === "att" ? d.defCas : d.attCas).length + d.pre.filter(mine).reduce((a, p) => a + p.casualties.length, 0);
  const last = history[history.length - 1];
  return {
    round: last ? landed(last) : 0, total: history.reduce((a, d) => a + landed(d), 0),
    wasted: last ? rolled(last) - landed(last) : 0, wastedTotal: history.reduce((a, d) => a + rolled(d) - landed(d), 0),
  };
}

/**
 * The whole battle, one row per unit: every unit that stood at the start (plus support ships that fired, and cargo lost
 * aboard sunk transports), with every die it rolled in any round and its worst fate. Shown once the battle is over, so
 * a unit lost in round one is still listed (struck through) after round four.
 */
export function summaryRows(side: "att" | "def", live: LiveUnit[], history: RoundDetail[], start?: { att: UnitSnap[]; def: UnitSnap[] }): BoardRow[] {
  const mine = (p: { side: "attacker" | "defender" }) => (p.side === "attacker") === (side === "att");
  const rows: BoardRow[] = [], byId = new Map<string, BoardRow>();
  const add = (u: { id: string; type: UnitType; owner: Owner; dmg: number }, extra: Partial<BoardRow> = {}) => {
    const r: BoardRow = { id: u.id, type: u.type, owner: u.owner, dmg: u.dmg, need: 0, rolls: [], ...extra };
    rows.push(r); byId.set(u.id, r); return r;
  };
  for (const u of start?.[side] ?? (history.length ? [] : live)) add(u);
  for (const d of history) {
    for (const r of [...d.pre.filter(mine).flatMap((p) => p.rolls), ...(side === "att" ? d.attRolls : d.defRolls)]) {
      const row = byId.get(r.unitId) ?? add({ id: r.unitId, type: r.type, owner: r.owner, dmg: 0 }, { support: true });
      if (r.need > 0) { row.rolls.push(r); row.need = Math.max(row.need, r.need); } // units that can't fire leave no die
    }
    for (const c of roundCasualties(d)[side]) {
      const row = byId.get(c.unitId) ?? add({ id: c.unitId, type: c.type, owner: c.owner, dmg: 0 }, c.aboard ? { aboard: c.aboard } : {});
      if (c.fate === "destroyed") { row.fate = "destroyed"; row.lostRound ??= d.n; }
      else if (row.fate !== "destroyed") row.fate = "damaged";
    }
  }
  const needs = new Map(live.map((u) => [u.id, u.need ?? 0]));
  for (const r of rows) if (!r.need) r.need = needs.get(r.id) ?? 0;
  // cargo sits right under the ship it rode
  const out = rows.filter((r) => !r.aboard);
  for (const r of rows.filter((x) => x.aboard)) {
    let i = out.findIndex((x) => x.id === r.aboard);
    i = i < 0 ? out.length : i + 1;
    while (i < out.length && out[i]!.aboard === r.aboard) i++;
    out.splice(i, 0, r);
  }
  return out;
}
