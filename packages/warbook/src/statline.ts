// One compact record of how a player played one power in one finished war (#261): the raw counts behind the profile's
// play-style analytics (analytics.ts). Built once from the finished game state, here, so the server (online wars) and
// every app (device wars, through the engine bundle) store the same figures. Nothing here changes a rule.
import { CAPITALS, POWERS, RULES, def, newGame, powerStats, type GameState, type PowerId, type Team, type UnitType } from "@game/engine";
import { verdictOf, type Verdict } from "./document";

export const STATLINE_VERSION = 1;
/** Battle locations kept per line (a long war has a few hundred battles at most; this keeps a line small). */
export const FIGHTS_MAX = 300;
/** A war is close when the losing side ended within this share of the winner's victory points. */
export const CLOSE_MARGIN = 0.1;

export type FightMark = [loc: string, side: "a" | "d", result: "w" | "l" | "d"];
export interface StatLine {
  v: number;
  power: PowerId; team: Team; result: Verdict; rounds: number;
  /** Income at the end of each of this power's turns, round 1 first (from the state's history). */
  income: number[];
  regions: number; vp: number;
  /** Battles this power started, and won; battles it was attacked in, and held. A retreat is a lost attack. */
  attacks: number; attackWins: number; defenses: number; defenseWins: number;
  /** The round of its first attack, or null if it never attacked. */
  firstAttack: number | null;
  /** Purchase value of the enemy units it destroyed, and of its own units lost. */
  killedValue: number; lostValue: number;
  /** Dice it rolled, hits it scored, and the hits its target numbers predicted. */
  dice: number; hits: number; expHits: number;
  /** Credits spent: on units by class (bought = alive at the end + lost - in the opening setup), research and facilities. */
  spend: { land: number; air: number; sea: number; research: number; facilities: number };
  /** Enemy capitals it took (whose, and when), and the round it first lost its own capital (null: never). */
  capitals: { of: PowerId; round: number }[]; capitalLost: number | null;
  /** Won after its side trailed in income at the middle round; ended within CLOSE_MARGIN on victory points. */
  comeback: boolean; close: boolean;
  /** Where it fought: location, attacked or defended, and how it went. */
  fights: FightMark[];
}

const teamOfPower = (p: PowerId) => RULES.factions[p].team as Team;
const r1 = (n: number) => Math.round(n * 10) / 10;

/** The line for one power in a finished war. */
export function statLine(g: GameState, power: PowerId): StatLine {
  const team = teamOfPower(power);
  const hist = (g.history ?? []).filter((h) => h.round >= 1);
  // one value per round played: a war can end with a second snapshot of the last round, and the latest one counts
  const byRound = new Map<number, number>();
  for (const h of hist) if (h.power === power) byRound.set(h.round, h.income);
  const income = [...byRound.entries()].sort((a, b) => a[0] - b[0]).map(([, v]) => v);
  const me = powerStats(g).find((x) => x.power === power)!;

  const battles = g.warBattles ?? [];
  let attacks = 0, attackWins = 0, defenses = 0, defenseWins = 0, firstAttack: number | null = null;
  const fights: FightMark[] = [];
  for (const b of battles) {
    if (b.att === power) {
      attacks++; if (b.result === "won") attackWins++;
      if (firstAttack === null || b.round < firstAttack) firstAttack = b.round;
      fights.push([b.loc, "a", b.result === "won" ? "w" : b.result === "lost" ? "l" : "d"]);
    } else if (b.def === power) {
      defenses++; if (b.result === "lost") defenseWins++;
      fights.push([b.loc, "d", b.result === "lost" ? "w" : b.result === "won" ? "l" : "d"]);
    }
  }

  const ledger = g.war?.[power];
  let killedValue = 0;
  for (const v of Object.values(ledger?.vs ?? {})) killedValue += v?.killedValue ?? 0;
  const luck = g.luck?.[power];

  // Units bought by class: what it has now, plus what it lost, minus what it started with.
  const start = newGame(1, g.toggles).units.filter((u) => u.owner === power);
  const count = (us: { type: UnitType }[]) => us.reduce((m, u) => m.set(u.type, (m.get(u.type) ?? 0) + 1), new Map<UnitType, number>());
  const startN = count(start), nowN = count(g.units.filter((u) => u.owner === power));
  // Some units come free (a mass levy, a gift), so the class split is a share of the credits the ledger says went on units.
  const gained = { land: 0, air: 0, sea: 0 };
  for (const t of new Set<UnitType>([...startN.keys(), ...nowN.keys(), ...(Object.keys(ledger?.lost ?? {}) as UnitType[])])) {
    const n = Math.max(0, (nowN.get(t) ?? 0) + (ledger?.lost[t] ?? 0) - (startN.get(t) ?? 0));
    const d = def(t);
    gained[d.dom === "land" ? "land" : d.dom === "air" ? "air" : "sea"] += n * d.cost;
  }
  const units = ledger?.units ?? 0, worth = gained.land + gained.air + gained.sea;
  const share = (k: keyof typeof gained) => (worth > 0 ? Math.round((units * gained[k]) / worth) : 0);
  const spend = { land: share("land"), air: share("air"), sea: share("sea"), research: ledger?.research ?? 0, facilities: ledger?.facilities ?? 0 };

  // Capitals, from the diary's capture notes (each names the region it is about).
  const capitals: StatLine["capitals"] = [];
  let capitalLost: number | null = null;
  for (const e of g.diary ?? []) {
    if (e.kind !== "capture" || !e.loc || !/captured/.test(e.text)) continue;
    const of = POWERS.find((p) => CAPITALS[p] === e.loc);
    if (!of) continue;
    if (e.power === power && teamOfPower(of) !== team) capitals.push({ of, round: e.round });
    if (of === power && capitalLost === null && teamOfPower(e.power) !== team) capitalLost = e.round;
  }

  // The story flags.
  const result = verdictOf(g, power);
  const mid = Math.max(1, Math.ceil(g.round / 2));
  const sideIncome = (t: Team) => hist.filter((h) => h.round === mid && teamOfPower(h.power) === t).reduce((n, h) => n + h.income, 0);
  const enemy: Team = team === "Axis" ? "Allies" : "Axis";
  const comeback = result === "win" && sideIncome(team) < sideIncome(enemy);
  const vpOf = (t: Team) => powerStats(g).filter((x) => x.team === t).reduce((n, x) => n + x.vp, 0);
  const hi = Math.max(vpOf(team), vpOf(enemy)), lo = Math.min(vpOf(team), vpOf(enemy));
  const close = g.winner !== null && hi > 0 && (hi - lo) / hi <= CLOSE_MARGIN;

  return {
    v: STATLINE_VERSION, power, team, result, rounds: g.round, income, regions: me.regions, vp: me.vp,
    attacks, attackWins, defenses, defenseWins, firstAttack, killedValue, lostValue: ledger?.lostValue ?? 0,
    dice: luck?.dice ?? 0, hits: luck?.hits ?? 0, expHits: r1((luck?.expTenths ?? 0) / 10),
    spend, capitals, capitalLost, comeback, close, fights: fights.slice(0, FIGHTS_MAX),
  };
}

/** A line sent by an app, checked before the server keeps it (POST /me/profile/wars). Null when it isn't one. */
export function cleanStatLine(x: unknown, power: PowerId): StatLine | null {
  const l = x as StatLine;
  if (!l || typeof l !== "object" || l.v !== STATLINE_VERSION || l.power !== power) return null;
  const n = (v: unknown, max = 1e6) => (typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= max ? v : null);
  const nums = [l.rounds, l.regions, l.vp, l.attacks, l.attackWins, l.defenses, l.defenseWins, l.killedValue, l.lostValue, l.dice, l.hits, l.expHits,
    l.spend?.land, l.spend?.air, l.spend?.sea, l.spend?.research, l.spend?.facilities];
  if (nums.some((v) => n(v) === null) || !["win", "loss", "draw"].includes(l.result)) return null;
  if (!Array.isArray(l.income) || l.income.length > 999 || l.income.some((v) => n(v) === null)) return null;
  if (!Array.isArray(l.fights) || l.fights.length > FIGHTS_MAX || !Array.isArray(l.capitals) || l.capitals.length > 10) return null;
  const fights = l.fights.filter((f) => Array.isArray(f) && typeof f[0] === "string" && f[0].length <= 40 && ["a", "d"].includes(f[1]) && ["w", "l", "d"].includes(f[2]));
  const capitals = l.capitals.filter((c) => POWERS.includes(c?.of) && n(c?.round, 999) !== null);
  return {
    v: STATLINE_VERSION, power, team: teamOfPower(power), result: l.result, rounds: l.rounds, income: l.income, regions: l.regions, vp: l.vp,
    attacks: l.attacks, attackWins: l.attackWins, defenses: l.defenses, defenseWins: l.defenseWins,
    firstAttack: n(l.firstAttack, 999), killedValue: l.killedValue, lostValue: l.lostValue, dice: l.dice, hits: l.hits, expHits: l.expHits,
    spend: { land: l.spend.land, air: l.spend.air, sea: l.spend.sea, research: l.spend.research, facilities: l.spend.facilities },
    capitals: capitals.map((c) => ({ of: c.of, round: c.round })), capitalLost: n(l.capitalLost, 999),
    comeback: l.comeback === true, close: l.close === true, fights: fights.map((f) => [f[0], f[1], f[2]] as FightMark),
  };
}
