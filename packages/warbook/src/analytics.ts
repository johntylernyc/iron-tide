// The profile's play-style analytics (#261): a player's war lines (statline.ts) rolled up overall, for one side or for one
// power, the metrics compared against every qualified player as a percentile, and a short scouting report. Pure figures
// and words, the same on the server and in every app; the apps only draw them.
import { POWERS, RULES, type PowerId, type Team } from "@game/engine";
import type { StatLine } from "./statline";

export type Scope = "all" | Team | PowerId;
export const SCOPES: Scope[] = ["all", "Axis", "Allies", ...POWERS];
export const scopeName = (s: Scope) => (s === "all" ? "Overall" : s === "Axis" || s === "Allies" ? s : RULES.factions[s].name);
export const inScope = (l: StatLine, s: Scope) => s === "all" || l.team === s || l.power === s;

/** The headline metrics, in the order the percentile panel shows them. `high`: a higher value is the better one. */
export const METRICS = [
  { key: "winRate", label: "Win rate", high: true },
  { key: "incomeIndex", label: "Income+", high: true },
  { key: "exchange", label: "Exchange ratio", high: true },
  { key: "aggression", label: "Attacks per turn", high: true },
  { key: "attackWin", label: "Attack win %", high: true },
  { key: "defenseWin", label: "Defence win %", high: true },
  { key: "luck", label: "Dice luck", high: true },
  { key: "capitals", label: "Capitals per war", high: true },
] as const;
export type MetricKey = (typeof METRICS)[number]["key"];

export interface Spend { land: number; air: number; sea: number; research: number; facilities: number }
export interface PowerRow { power: PowerId; wars: number; wins: number; winRate: number | null }
export interface FightSpot { loc: string; attacks: number; defenses: number; won: number; lost: number }
export interface Analytics {
  scope: Scope; wars: number; wins: number; losses: number; draws: number;
  /** Wilson 95% interval around the win rate (null with no wars). */
  winLow: number | null; winHigh: number | null;
  metrics: Record<MetricKey, number | null>;
  /** Mean income by round (round 1 first), and the population's for the same scope when known. */
  incomeCurve: number[]; baselineCurve: number[] | null;
  /** Share of credits spent on each (sums to 1, or all zero). */
  spendMix: Spend;
  powers: PowerRow[];
  /** Where the player fights most, busiest first. */
  fights: FightSpot[];
  firstCapitalRound: number | null; comebacks: number; closeWars: number; closeWins: number;
}

/** Per power, the population's mean income by round: what Income+ is measured against (100 = the average player). */
export type Baseline = Partial<Record<PowerId, number[]>>;

const sum = (xs: number[]) => xs.reduce((n, x) => n + x, 0);
const ratio = (a: number, b: number) => (b > 0 ? a / b : null);
const r2 = (n: number | null) => (n === null ? null : Math.round(n * 100) / 100);

/** Wilson score interval, 95%. */
export function wilson(wins: number, n: number): [number, number] | null {
  if (n <= 0) return null;
  const z = 1.96, p = wins / n, d = 1 + (z * z) / n;
  const c = (p + (z * z) / (2 * n)) / d, h = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d;
  return [Math.max(0, c - h), Math.min(1, c + h)];
}

function meanCurve(curves: number[][]): number[] {
  const len = Math.max(0, ...curves.map((c) => c.length)), out: number[] = [];
  for (let i = 0; i < len; i++) {
    const at = curves.map((c) => c[i]).filter((x): x is number => x !== undefined);
    out.push(Math.round((sum(at) / at.length) * 10) / 10);
  }
  return out;
}

/** A war's Income+: its mean income over the rounds it played, against the population's for that power and rounds. */
function incomeIndexOf(l: StatLine, base: Baseline | undefined): number | null {
  const b = base?.[l.power];
  if (!b?.length || !l.income.length) return null;
  const n = Math.min(l.income.length, b.length);
  const theirs = sum(b.slice(0, n));
  return theirs > 0 ? (100 * sum(l.income.slice(0, n))) / theirs : null;
}

export function aggregate(lines: StatLine[], scope: Scope = "all", baseline?: Baseline): Analytics {
  const ls = lines.filter((l) => inScope(l, scope));
  const wins = ls.filter((l) => l.result === "win").length, losses = ls.filter((l) => l.result === "loss").length;
  const w = wilson(wins, ls.length);
  const turns = sum(ls.map((l) => l.rounds));
  const attacks = sum(ls.map((l) => l.attacks)), defenses = sum(ls.map((l) => l.defenses));
  const dice = sum(ls.map((l) => l.dice));
  const idx = ls.map((l) => incomeIndexOf(l, baseline)).filter((x): x is number => x !== null);
  const metrics: Record<MetricKey, number | null> = {
    winRate: r2(ratio(wins, ls.length)),
    incomeIndex: idx.length ? Math.round(sum(idx) / idx.length) : null,
    exchange: r2(ratio(sum(ls.map((l) => l.killedValue)), sum(ls.map((l) => l.lostValue)))),
    aggression: r2(ratio(attacks, turns)),
    attackWin: r2(ratio(sum(ls.map((l) => l.attackWins)), attacks)),
    defenseWin: r2(ratio(sum(ls.map((l) => l.defenseWins)), defenses)),
    // Hits above the expected, per 100 dice rolled.
    luck: dice > 0 ? Math.round((1000 * (sum(ls.map((l) => l.hits)) - sum(ls.map((l) => l.expHits)))) / dice) / 10 : null,
    capitals: r2(ratio(sum(ls.map((l) => l.capitals.length)), ls.length)),
  };
  const spent = { land: 0, air: 0, sea: 0, research: 0, facilities: 0 };
  for (const l of ls) for (const k of Object.keys(spent) as (keyof Spend)[]) spent[k] += l.spend[k];
  const total = sum(Object.values(spent));
  const spendMix = Object.fromEntries(Object.entries(spent).map(([k, v]) => [k, total ? Math.round((1000 * v) / total) / 1000 : 0])) as unknown as Spend;
  const spots = new Map<string, FightSpot>();
  for (const l of ls) for (const [loc, side, res] of l.fights) {
    const f = spots.get(loc) ?? { loc, attacks: 0, defenses: 0, won: 0, lost: 0 };
    if (side === "a") f.attacks++; else f.defenses++;
    if (res === "w") f.won++; else if (res === "l") f.lost++;
    spots.set(loc, f);
  }
  const firsts = ls.flatMap((l) => (l.capitals.length ? [Math.min(...l.capitals.map((c) => c.round))] : []));
  const baseCurves = baseline ? ls.map((l) => baseline[l.power]).filter((c): c is number[] => !!c?.length) : [];
  return {
    scope, wars: ls.length, wins, losses, draws: ls.length - wins - losses, winLow: w ? r2(w[0]) : null, winHigh: w ? r2(w[1]) : null,
    metrics, incomeCurve: meanCurve(ls.map((l) => l.income)), baselineCurve: baseCurves.length ? meanCurve(baseCurves) : null, spendMix,
    powers: POWERS.map((p) => {
      const pl = lines.filter((l) => l.power === p), pw = pl.filter((l) => l.result === "win").length;
      return { power: p, wars: pl.length, wins: pw, winRate: r2(ratio(pw, pl.length)) };
    }),
    fights: [...spots.values()].sort((a, b) => b.attacks + b.defenses - (a.attacks + a.defenses) || a.loc.localeCompare(b.loc)),
    firstCapitalRound: firsts.length ? Math.round((10 * sum(firsts)) / firsts.length) / 10 : null,
    comebacks: ls.filter((l) => l.comeback).length, closeWars: ls.filter((l) => l.close).length, closeWins: ls.filter((l) => l.close && l.result === "win").length,
  };
}

/** Where a value falls among every qualified player's (0–100: the share of players it is better than or equal to). */
export function percentile(value: number | null, population: number[]): number | null {
  if (value === null || population.length === 0) return null;
  let below = 0, equal = 0;
  for (const x of population) { if (x < value) below++; else if (x === value) equal++; }
  return Math.round((100 * (below + equal / 2)) / population.length);
}
export type Percentiles = Partial<Record<MetricKey, number | null>>;
/** Every metric's percentile against the population's values for the same scope. */
export function percentiles(a: Analytics, population: Partial<Record<MetricKey, number[]>>): Percentiles {
  return Object.fromEntries(METRICS.map((m) => [m.key, percentile(a.metrics[m.key], population[m.key] ?? [])]));
}

const ord = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
/** How each metric reads in a sentence, high and low. */
const PHRASE: Record<MetricKey, { high: string; low: string; value: (v: number) => string }> = {
  winRate: { high: "Wins more than most", low: "Still looking for wins", value: (v) => `${Math.round(v * 100)}% of wars won` },
  incomeIndex: { high: "Builds a big economy", low: "Plays on a tight budget", value: (v) => `Income+ ${v}` },
  exchange: { high: "Trades efficiently", low: "Pays a high price in battle", value: (v) => `${v.toFixed(2)} credits destroyed for each one lost` },
  aggression: { high: "Fights early and often", low: "Picks battles carefully", value: (v) => `${v.toFixed(1)} attacks a turn` },
  attackWin: { high: "Wins the battles that matter", low: "Attacks don't always land", value: (v) => `${Math.round(v * 100)}% of attacks won` },
  defenseWin: { high: "Hard to dislodge", low: "Gives ground under attack", value: (v) => `${Math.round(v * 100)}% of defences held` },
  luck: { high: "The dice have been kind", low: "The dice have been cruel", value: (v) => `${v > 0 ? "+" : ""}${v} hits per 100 dice` },
  capitals: { high: "Goes for the capitals", low: "Rarely takes a capital", value: (v) => `${v.toFixed(1)} capitals taken a war` },
};
/** Percentiles this far from the middle make the report. */
export const REPORT_EDGE = 20;
/**
 * Two or three sentences about the player's style: the metrics furthest from the middle, most extreme first, e.g.
 * "Fights early and often: 1.9 attacks a turn, 94th percentile among Germany players." Empty until percentiles exist.
 */
export function scoutingReport(a: Analytics, pct: Percentiles, max = 3): string[] {
  const among = a.scope === "all" ? "all players" : `${scopeName(a.scope)} players`;
  return METRICS.map((m) => ({ m, v: a.metrics[m.key], p: pct[m.key] ?? null }))
    .filter((x): x is { m: (typeof METRICS)[number]; v: number; p: number } => x.v !== null && x.p !== null && Math.abs(x.p - 50) >= 50 - REPORT_EDGE)
    .sort((x, y) => Math.abs(y.p - 50) - Math.abs(x.p - 50) || METRICS.indexOf(x.m) - METRICS.indexOf(y.m))
    .slice(0, max)
    .map(({ m, v, p }) => `${p >= 50 ? PHRASE[m.key].high : PHRASE[m.key].low}: ${PHRASE[m.key].value(v)}, ${ord(p)} percentile among ${among}.`);
}

/** One line of the war-by-war story: capitals, comebacks and close wars (empty when there's none of them). */
export function storyLine(a: Analytics): string {
  const parts: string[] = [];
  if (a.firstCapitalRound !== null) parts.push(`first enemy capital taken in round ${a.firstCapitalRound} on average`);
  if (a.comebacks) parts.push(`${a.comebacks} comeback win${a.comebacks === 1 ? "" : "s"}`);
  if (a.closeWars) parts.push(`${a.closeWins} of ${a.closeWars} close war${a.closeWars === 1 ? "" : "s"} won`);
  return parts.length ? parts.join(" · ").replace(/^./, (c) => c.toUpperCase()) + "." : "";
}
/** What a play-style panel says before there's anything to show, and before percentiles. Every app: the same words. */
export const NO_WARS_NOTE = "Finish a war and your play style appears here.";
export const qualifyNote = (n = QUALIFY_WARS) => `Percentiles appear after ${n} online wars in this view.`;

// ---- the profile payload ----
/** One scope's view: its figures, their percentiles, and the scouting report. */
export interface ScopeView { analytics: Analytics; percentiles: Percentiles; report: string[]; story: string }
export type Source = "online" | "all";
/** What GET /me/profile and GET /players/:id/profile return as `analytics`, and what an app works out offline. */
export interface ProfileAnalytics { online: Partial<Record<Scope, ScopeView>>; all: Partial<Record<Scope, ScopeView>> }
/** Each scope's metric values over every qualified player (online wars only), for the percentiles. */
export type Population = Partial<Record<Scope, Partial<Record<MetricKey, number[]>>>>;
/** A player qualifies for a scope's percentiles with this many online wars in it. */
export const QUALIFY_WARS = 5;

export interface SourcedLine { line: StatLine; source: "online" | "device" }
/** Every scope with at least one war, for both sources. Percentiles come only for scopes the player qualifies in. */
export function profileAnalytics(lines: SourcedLine[], population: Population = {}, baseline?: Baseline): ProfileAnalytics {
  const out: ProfileAnalytics = { online: {}, all: {} };
  for (const source of ["online", "all"] as Source[]) {
    const ls = lines.filter((x) => source === "all" || x.source === "online").map((x) => x.line);
    for (const scope of SCOPES) {
      const a = aggregate(ls, scope, baseline);
      if (!a.wars) continue;
      const online = lines.filter((x) => x.source === "online" && inScope(x.line, scope)).length;
      const pct = online >= QUALIFY_WARS ? percentiles(a, population[scope] ?? {}) : {};
      out[source][scope] = { analytics: a, percentiles: pct, report: scoutingReport(a, pct), story: storyLine(a) };
    }
  }
  return out;
}

/** The population figures from every player's online lines: their metric values per scope, and each power's mean income by round. */
export function buildPopulation(byPlayer: StatLine[][]): { population: Population; baseline: Baseline } {
  const baseline: Baseline = {};
  for (const p of POWERS) {
    const curves = byPlayer.flat().filter((l) => l.power === p).map((l) => l.income);
    if (curves.length) baseline[p] = meanCurve(curves);
  }
  const population: Population = {};
  for (const scope of SCOPES) {
    const vals: Partial<Record<MetricKey, number[]>> = {};
    for (const ls of byPlayer) {
      const mine = ls.filter((l) => inScope(l, scope));
      if (mine.length < QUALIFY_WARS) continue;
      const a = aggregate(mine, scope, baseline);
      for (const m of METRICS) { const v = a.metrics[m.key]; if (v !== null) (vals[m.key] ??= []).push(v); }
    }
    population[scope] = vals;
  }
  return { population, baseline };
}
