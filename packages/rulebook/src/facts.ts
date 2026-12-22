// Values the rule text states, read from the engine (#270). The in-game rulebook (chapters.ts) and rules/RULES.md
// (rulesMd.ts) both take their numbers from here or straight from the engine, never from typed digits.
import { CAPITALS, CAPITAL_NAMES, ICE_EXIT, ICE_ZONES, LEND_LEASE_CLOSERS, LEND_LEASE_ROUTES, POWERS, RULES, RULE_NUMBERS, SEA_NAMES, TECH_INFO } from "@game/engine";
import type { PowerId, UnitType } from "@game/engine";

export const N = RULE_NUMBERS;
export const U = RULES.units;
export const T = RULES.toggles;
export const nm = (id: string) => RULES.regions[id]?.name ?? SEA_NAMES[id] ?? id;
export const unitName = (t: string) => t === "aa_gun" ? "AA gun" : t === "mobile_aa_gun" ? "Mobile AA gun" : t === "carrier" ? "Aircraft carrier" : t[0]!.toUpperCase() + t.slice(1);
export const UNIT_ORDER: UnitType[] = ["infantry", "artillery", "tank", "aa_gun", "mobile_aa_gun", "fighter", "bomber", "submarine", "destroyer", "cruiser", "carrier", "battleship", "transport"];
const tagNum = (t: UnitType, prefix: string) => Number(U[t].tags.find((x) => x.startsWith(prefix))?.slice(prefix.length) ?? 0);
export const carrierCap = tagNum("carrier", "carries_air:");
export const transportCap = tagNum("transport", "carries_land:");
/** Heavy cargo that can actually board (the fixed AA gun has no movement, so it never does). */
export const heavyCargo = (["tank", "artillery", "mobile_aa_gun"] as UnitType[]).map((t) => unitName(t).toLowerCase());
export const startIncome = (p: PowerId) => Object.values(RULES.regions).reduce((n, r) => n + (r.owner === p ? r.income : 0), 0);
export const vpRegions = Object.values(RULES.regions).filter((r) => r.vp > 0);
export const vpTotal = vpRegions.reduce((n, r) => n + r.vp, 0);
export const landCount = Object.keys(RULES.regions).length;
export const seaCount = RULES.seaZones.length;
const neutralIds = Object.entries(RULES.regions).filter(([, r]) => r.owner === "N" && !r.closed).map(([id]) => id);
export const neutralCount = neutralIds.length;
const garrisons = neutralIds.map((id) => Object.values(RULES.setupLand[id] ?? {}).reduce((a, b) => a + (b ?? 0), 0));
export const garrisonMin = Math.min(...garrisons);
export const garrisonMax = Math.max(...garrisons);
export const startFacilities = Object.values(RULES.regions).filter((r) => r.hub).map((r) => r.name);
export const capitalOf = (p: PowerId) => CAPITAL_NAMES[p] === nm(CAPITALS[p]) ? CAPITAL_NAMES[p] : `${CAPITAL_NAMES[p]} (${nm(CAPITALS[p])})`;
export const sealed = Object.values(RULES.regions).filter((r) => r.closed).map((r) => r.name);
export const iceZones = [...ICE_ZONES].map(nm);
export const iceExitText = Object.entries(ICE_EXIT).map(([z, out]) => `${nm(z)} to the ${out.map(nm).join(" or ")}`);
export const breakthroughCount = Object.keys(TECH_INFO).length;
export const warshipNames = LEND_LEASE_CLOSERS.map((t) => unitName(t).toLowerCase() + "s");
export const winterList = (() => { const out: number[] = []; for (let r = N.roundsPerYear; r <= T.turn_limit; r += N.roundsPerYear) out.push(r); return out; })();
export const and = (xs: readonly (string | number)[]) => xs.length <= 1 ? String(xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`;
export const or = (xs: readonly (string | number)[]) => xs.length <= 1 ? String(xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} or ${xs.at(-1)}`;
export const half = (d: number) => d === 2 ? "half" : `1/${d}`;
const ORD = ["zeroth", "first", "second", "third", "fourth", "fifth", "sixth"];
export const ordinal = (n: number) => ORD[n] ?? `${n}th`;
export const POWER_ORDER = POWERS;

/** Each Lend-Lease route with its conditions, in words. */
export const lendLeaseRoutes = LEND_LEASE_ROUTES.map((r) => {
  const conds: string[] = [];
  if (r.closedInWinter) conds.push("closed in winter rounds while the Arctic ice option is on");
  if (r.zones.length) conds.push(`closed while any Axis warship is in the ${or(r.zones.map(nm))}`);
  for (const id of r.alliesHold) conds.push(`open only while the Allies own ${nm(id)}`);
  for (const id of r.russiaHolds) conds.push(`open only while Russia owns ${nm(id)}`);
  return { ...r, dest: r.to === "B" ? "the United Kingdom" : "Russia", conds };
});
