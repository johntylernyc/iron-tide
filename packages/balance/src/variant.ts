// A variant is a what-if on the ruleset (starting units, incomes, toggles) tried without editing the game data.
import { RULES, rebuildMap } from "@game/engine";
import type { PowerId, Toggles, UnitType } from "@game/engine";

export interface Variant {
  note?: string;
  /** Change in unit count per region, e.g. { "brit_isles": { "infantry": 2 } }. Negative removes. */
  land?: Record<string, Partial<Record<UnitType, number>>>;
  /** Change in ships or carrier aircraft per sea zone. */
  sea?: { zone: string; owner: PowerId; unit: UnitType; add: number }[];
  /** Change in a region's income. */
  income?: Record<string, number>;
  toggles?: Partial<Toggles>;
  /** New regions, or fields to replace on existing ones (e.g. a coast list). */
  regions?: Record<string, Record<string, unknown>>;
  /** Land and sea links to add or (with "-" before the first id) remove. */
  landLinks?: [string, string][];
  seaLinks?: [string, string][];
}

function links(list: [string, string][], edits: [string, string][]) {
  for (const [a0, b] of edits) {
    const a = a0.replace(/^-/, "");
    const i = list.findIndex(([x, y]) => (x === a && y === b) || (x === b && y === a));
    if (a0.startsWith("-")) { if (i < 0) throw new Error(`variant: no link ${a}-${b}`); list.splice(i, 1); }
    else if (i < 0) list.push([a, b]);
  }
}

/** Mutates the in-memory ruleset. Call once, before the first game. */
export function applyVariant(v: Variant) {
  for (const [id, patch] of Object.entries(v.regions ?? {})) {
    RULES.regions[id] = { ...(RULES.regions[id] ?? { income: 0, vp: 0, hub: false, coast: [] }), ...patch } as any;
  }
  links(RULES.landLinks, v.landLinks ?? []);
  links(RULES.seaLinks, v.seaLinks ?? []);
  if (v.regions || v.landLinks || v.seaLinks) rebuildMap();
  for (const [loc, us] of Object.entries(v.land ?? {})) {
    if (!RULES.regions[loc]) throw new Error("variant: unknown region " + loc);
    const here = (RULES.setupLand[loc] ??= {});
    for (const [t, n] of Object.entries(us) as [UnitType, number][]) {
      if (!RULES.units[t]) throw new Error("variant: unknown unit " + t);
      const next = (here[t] ?? 0) + n;
      if (next < 0) throw new Error(`variant: ${loc} has fewer than ${-n} ${t}`);
      here[t] = next;
    }
  }
  for (const c of v.sea ?? []) {
    if (!RULES.seaZones.includes(c.zone)) throw new Error("variant: unknown sea zone " + c.zone);
    const zone = (RULES.setupSea[c.zone] ??= []);
    const g = zone.find((x) => x.owner === c.owner && x.unit === c.unit);
    if (g) g.n += c.add; else zone.push({ owner: c.owner, unit: c.unit, n: c.add });
    if ((g?.n ?? c.add) < 0) throw new Error(`variant: ${c.zone} has too few ${c.unit}`);
  }
  for (const [loc, n] of Object.entries(v.income ?? {})) {
    if (!RULES.regions[loc]) throw new Error("variant: unknown region " + loc);
    RULES.regions[loc]!.income += n;
  }
  Object.assign(RULES.toggles, v.toggles ?? {});
}
