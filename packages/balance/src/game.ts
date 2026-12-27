// Plays one bot-vs-bot game and boils it down to the rows the dataset keeps.
import { RULES, apply, botAction, botFallbacks, newGame, isSea, vpOf, grossTeamIncome, incomeOf, powerTeam, escapesFight, DEFAULT_STYLE, POWERS } from "@game/engine";
import type { Action, BotStyle, GameState, PowerId, Team, Toggles, UnitSnap } from "@game/engine";
import { botAction as baselineAction } from "./baseline-bot";
import { botAction as prevAction } from "./prev/ai";
import { botAction as frozenAction } from "./frozen/ai";
import { Script, type Openings } from "./openings";

/** current: the engine's bot as it is now; prev: the engine's bot as vendored in ./prev (0.4.8); frozen: as vendored in ./frozen (81e3c01, the frozen 0.4.9 bot); baseline: the old land-only bot. */
export const BOTS = {
  current: botAction,
  prev: prevAction,
  frozen: frozenAction,
  baseline: (s: GameState) => baselineAction(s), // predates styles
} satisfies Record<string, (s: GameState, style: BotStyle) => Action>;
export type BotKind = keyof typeof BOTS;
export interface GameSpec {
  seed: number;
  toggles: Partial<Toggles>;
  styles: Record<Team, BotStyle>;
  bots: Record<Team, BotKind>;
  /** Wall-clock budget for the whole game; past it the game stops with `error` set (default GAME_TIME_LIMIT_MS). */
  timeLimitMs?: number;
  /** Scripted steps for the first rounds; the bots play everything they don't cover. */
  openings?: Openings;
  /** Play on from this position instead of a new game (`toggles` is then the position's own): only the dice depend on `seed`. */
  start?: GameState;
}
/** Bot steps in one phase of a scripted turn after which the turn counts as stuck. No bot phase takes near this many. */
const STUCK_STEPS = 500;
/** A continuation's dice: the position as it stands with a new generator state, different for every seed. */
export function reseed(start: GameState, seed: number): GameState {
  return { ...structuredClone(start), rng: Math.imul(seed ^ 0x5bd1e995, 2654435761) >>> 0 };
}
/** No healthy game takes more than a few seconds; this stops one that spins (a battle no side can win, say) from stalling a batch. */
export const GAME_TIME_LIMIT_MS = 120_000;
export interface BattleRow {
  round: number; attacker: PowerId; loc: string; kind: "land" | "sea" | "amphibious"; outcome: string; rounds: number;
  attValue: number; defValue: number; attLost: number; defLost: number; bombardShots: number; bombardKills: number; airInvolved: number;
}
export interface TurnRow { round: number; power: PowerId; axisVp: number; alliesVp: number; axisIncome: number; alliesIncome: number; units: number; value: number; income: number }
export interface GameRow {
  seed: number; winner: string; reason: string; rounds: number;
  axisVp: number; alliesVp: number; axisIncome: number; alliesIncome: number;
  firstCapitalPower: string | null; firstCapitalRound: number | null;
  luckAxis: number; luckAllies: number;
  styles: Record<Team, BotStyle>; bots: Record<Team, BotKind>;
  battles: BattleRow[]; turns: TurnRow[];
  bought: Record<string, number>; // "power:unit"
  events: Record<string, number>; // raids, loads, landings, ...
  capitalsLost: Partial<Record<PowerId, number>>; // round first lost
  error: string | null;
}

export const CAPITALS: Record<PowerId, string> = { J: "rising_isles", B: "brit_isles", G: "rhineland", A: "atl_seaboard", R: "muscovy" };

/** Seeded choice of how each side plays, so a batch covers cautious, bold, naval-minded and land-minded opponents. */
export function styleFor(seed: number, side: number): BotStyle {
  let x = (Math.imul(seed ^ (side * 0x9e3779b9), 2654435761) >>> 0) || 1;
  const pick = <T>(a: T[]): T => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return a[x % a.length]!; };
  return { aggression: pick([0.95, 1.05, 1.2]), naval: pick([0.7, 1, 1.3]), air: pick([0.7, 1, 1.3]), armor: pick([0.8, 1, 1.25]) };
}
export { DEFAULT_STYLE };

const value = (us: UnitSnap[]) => us.reduce((n, u) => n + RULES.units[u.type].cost, 0);

/** The row for a game that produced nothing usable (the worker running it had to be stopped). */
export function errorRow(spec: GameSpec, error: string): GameRow {
  return {
    seed: spec.seed, winner: "none", reason: error ? "error" : "", rounds: 0, axisVp: 0, alliesVp: 0, axisIncome: 0, alliesIncome: 0,
    firstCapitalPower: null, firstCapitalRound: null, luckAxis: 0, luckAllies: 0, styles: spec.styles, bots: spec.bots,
    battles: [], turns: [], bought: {}, events: {}, capitalsLost: {}, error: error || null,
  };
}

export function playGame(spec: GameSpec): GameRow {
  let s: GameState = spec.start ? reseed(spec.start, spec.seed) : newGame(spec.seed, spec.toggles);
  const row = errorRow(spec, "");
  const t0 = Date.now(), limit = spec.timeLimitMs ?? GAME_TIME_LIMIT_MS;
  let last = "";
  const count = (k: string, n = 1) => { row.events[k] = (row.events[k] ?? 0) + n; };
  let steps = 0;
  // a continuation keeps its earlier dice luck out of the row: only what is rolled from here counts
  const luck0 = structuredClone(s.luck ?? {});
  if (spec.start) count("start_round", s.round);
  const script = spec.openings ? new Script(spec.openings, spec.seed, count) : null;
  const queued: Action[] = []; // the rest of a scripted step already checked against the engine
  let phaseKey = "", phaseSteps = 0;
  let lift = { at: "", seen: new Set<string>() };
  // what each power did with the turn in hand, to spot a seat with nothing to do
  const turn = { attacks: 0, captures: 0, bought: 0 };
  const turnEnd = (p: PowerId, st: GameState) => {
    count(`eng:${p}:turns`);
    if (turn.attacks || turn.captures) count(`eng:${p}:fought`);
    else if (!turn.bought) count(`eng:${p}:idle`);
    count(`eng:${p}:attacks`, turn.attacks); count(`eng:${p}:captures`, turn.captures); count(`eng:${p}:bought`, turn.bought);
    turn.attacks = 0; turn.captures = 0; turn.bought = 0;
    const mine = st.units.filter((u) => u.owner === p);
    row.turns.push({ round: s.round, power: p, axisVp: vpOf(st, "Axis"), alliesVp: vpOf(st, "Allies"), axisIncome: grossTeamIncome(st, "Axis"), alliesIncome: grossTeamIncome(st, "Allies"), units: mine.length, value: mine.reduce((n, u) => n + RULES.units[u.type].cost, 0), income: incomeOf(st, p) });
  };
  while (!s.winner && steps++ < 20000) {
    if (Date.now() - t0 > limit) {
      row.error = `time limit: over ${Math.round(limit / 1000)}s at step ${steps}, round ${s.round}, ${s.active} ${s.phase}, last action ${last}`;
      break;
    }
    const p = s.active, t = powerTeam(p);
    if (script && !queued.length) {
      const step = script.next(s);
      if (step && !step.actions.length) { s = step.state; continue; }
      if (step) queued.push(...step.actions);
    }
    // a bot that can't finish a phase the script shaped is moved on by the engine's own fallbacks
    let nudge: Action | undefined;
    if (script?.scripted && !queued.length) {
      const key = `${s.round}:${p}:${s.phase}`;
      if (key !== phaseKey) { phaseKey = key; phaseSteps = 0; }
      if (++phaseSteps === STUCK_STEPS) count("opening_stuck");
      if (phaseSteps >= STUCK_STEPS) nudge = botFallbacks(s).find((x) => { try { apply(s, x); return true; } catch { return false; } });
    }
    const bot = () => { const x = BOTS[spec.bots[t]](script?.view(s) ?? s, spec.styles[t]); return script?.orders(s, x) ?? x; };
    let a: Action = queued.shift() ?? nudge ?? bot();
    // the log, diary and history only matter to a screen; dropping them keeps each step cheap
    s.log = []; s.diary = []; s.history = [];
    let next: GameState | null = null, refused = "";
    try { next = apply(s, a); }
    catch (e) {
      count("rejected_actions");
      refused = (e as Error).message;
      for (const f of botFallbacks(s)) {
        try { next = apply(s, f); a = f; break; } catch (x) { if (f.type === "endPhase") refused += ` / endPhase: ${(x as Error).message}`; }
      }
    }
    if (!next) {
      if (script?.scripted) count("opening_stuck");
      row.error = `stuck: round ${s.round}, ${p} ${s.phase}: ${refused}`;
      break;
    }
    last = JSON.stringify(a).slice(0, 200);
    if (a.type === "move") {
      const u = next.units.find((x) => x.id === (a as { unitIds: string[] }).unitIds[0]);
      const was = s.units.find((x) => x.id === (a as { unitIds: string[] }).unitIds[0]);
      if (u?.loadedOn && was && !was.loadedOn && RULES.units[u.type].dom === "land") count("loads", a.unitIds.length);
      // R046-01: an empty transport sailing in attack moves to pick troops up
      if (s.phase === "combat_move" && was?.type === "transport" && u && u.loc !== was.loc && !escapesFight(s, was) && !s.units.some((c) => c.loadedOn === was.id && c.owner === p && RULES.units[c.type].dom === "land")) { count("pickups"); count(`pickups:${p}`); }
      if (was?.loadedOn && u && !u.loadedOn && RULES.units[u.type].dom === "land") count(powerTeam(p) === "Axis" ? "unloads_axis" : "unloads_allies", a.unitIds.length);
    }
    // with a script: transports that sail with their own troops aboard, and the landings declared, per round
    if (script && a.type === "move" && (s.phase === "combat_move" || s.phase === "noncombat")) {
      const at = `${s.round}:${p}`;
      if (at !== lift.at) lift = { at, seen: new Set() };
      const once = (k: string, id: string) => { if (!lift.seen.has(k + id)) { lift.seen.add(k + id); count(`${k}:${p}:r${s.round}`); } };
      for (const id of a.unitIds) {
        const u = s.units.find((x) => x.id === id);
        if (u?.type === "transport" && u.loc !== a.to && s.units.some((c) => c.loadedOn === id && c.owner === p && RULES.units[c.type].dom === "land")) once("opening_sail", id);
        if (u?.loadedOn && RULES.units[u.type].dom === "land" && !isSea(a.to) && s.phase === "combat_move") once("opening_landing", a.to);
      }
    }
    if (a.type === "raid" || (a.type === "move" && a.raid)) count("raids");
    if (a.type === "move" && !s.engaged?.includes(a.to) && next.engaged?.includes(a.to)) { count("engages"); count(`engages:${p}`); } // R045-01: an attack in place
    if (a.type === "retreat") count("retreats");
    else if (a.type === "buy") { row.bought[`${p}:${a.unit}`] = (row.bought[`${p}:${a.unit}`] ?? 0) + a.n; turn.bought += a.n; }
    else if (a.type === "placeFacility") count("facilities_built");
    else if (a.type === "research") count("research_attempts", a.attempts);
    if ((a.type === "fight" || a.type === "retreat") && next.lastReport && next.lastReport.outcome !== "ongoing") {
      const r = next.lastReport;
      const start = r.start, last = r.history?.[r.history.length - 1];
      if (start && last) {
        const bomb = r.history![0]!.pre.find((e) => e.kind === "bombard");
        turn.attacks++;
        if (s.engaged?.includes(r.loc)) count("engaged_battles"); // R045-01: a battle the attacker declared in a shared zone
        for (const d of new Set(start.def.map((u) => u.owner))) if (d !== "N") count(`eng:${d}:defended`);
        row.battles.push({
          round: s.round, attacker: r.attacker, loc: r.loc, kind: isSea(r.loc) ? "sea" : r.amphib ? "amphibious" : "land", outcome: r.outcome, rounds: r.rounds,
          attValue: value(start.att), defValue: value(start.def), attLost: value(start.att) - value(last.attLeft), defLost: value(start.def) - value(last.defLeft),
          bombardShots: bomb?.rolls.length ?? 0, bombardKills: bomb?.casualties.filter((c) => c.fate === "destroyed").length ?? 0,
          airInvolved: [...start.att, ...start.def].filter((u) => RULES.units[u.type].dom === "air").length,
        });
      }
    }
    for (const id in next.owners) if (next.owners[id] !== s.owners[id]) turn.captures++;
    // a capital changing hands
    for (const c of POWERS) {
      if (row.capitalsLost[c] !== undefined) continue;
      const o = next.owners[CAPITALS[c]]!;
      if (o !== "N" && powerTeam(o) !== powerTeam(c)) {
        row.capitalsLost[c] = s.round;
        if (!row.firstCapitalPower) { row.firstCapitalPower = c; row.firstCapitalRound = s.round; }
      }
    }
    if (next.active !== p || next.winner) turnEnd(p, next);
    s = next;
  }
  script?.finish();
  row.winner = s.winner ?? "none";
  row.reason = !s.winner ? (row.error ? "error" : "step cap") : s.winReason?.startsWith("turn limit") ? "turn limit" : /victory points/.test(s.winReason ?? "") ? "victory points" : "hubs eliminated";
  row.rounds = Math.min(s.round, s.toggles.turn_limit);
  row.axisVp = vpOf(s, "Axis"); row.alliesVp = vpOf(s, "Allies");
  row.axisIncome = grossTeamIncome(s, "Axis"); row.alliesIncome = grossTeamIncome(s, "Allies");
  for (const c of POWERS) {
    const l = s.luck?.[c];
    if (!l) continue;
    const was = luck0[c], d = l.hits - (was?.hits ?? 0) - (l.expTenths - (was?.expTenths ?? 0)) / 10;
    if (powerTeam(c) === "Axis") row.luckAxis += d; else row.luckAllies += d;
  }
  return row;
}
