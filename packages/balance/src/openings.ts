// Scripted openings: the first rounds played the way strong players play them, the bot for the rest (README, "Scripted
// openings"). A step is an exact engine action or an intent worked out against the state in hand; every move it makes
// goes through the engine's own checks, so a step that can't be done is skipped and counted, never forced.
import {
  RULES, POWERS, apply, cargoFits, cargoOf, carrierCap, coastRegions, hostileAt, isSea, isShellShip, moveTargets, neutralEntryBlock, powerTeam, regionCoast, regionTeam, simulateBattle, unlandedTransports,
} from "@game/engine";
import type { Action, GameState, Phase, PowerId, Unit, UnitType } from "@game/engine";

const PHASES: Phase[] = ["research", "purchase", "combat_move", "combat", "noncombat", "deploy"];
type Units = Partial<Record<UnitType, number>> | "all";
interface Target { from?: string | string[]; to: string; units?: Units; min_odds?: number }
type Buy = Partial<Record<UnitType | "facility", number>>;
export type Step = { phase?: Phase } & (
  | Action
  | { attack: Target }
  | { land: Target }
  | { move: Omit<Target, "min_odds"> }
  | { buy: Buy }
  | { hold: { at: string } }
  | { bot: true });
/** Steps by round number ("1", "2", "3"), and an optional note. */
export type Line = Record<string, Step[] | string>;
export interface Openings { note?: string; powers: Partial<Record<PowerId, Record<string, Line>>> }

/** The phase an exact action belongs to; endPhase has none and must name one. */
const ACTION_PHASE: Partial<Record<Action["type"], Phase>> = {
  research: "research", buy: "purchase", unbuy: "purchase", buyFacility: "purchase", unbuyFacility: "purchase", repair: "purchase",
  move: "combat_move", policy: "combat_move", lossOrder: "combat_move", bombardTarget: "combat_move",
  fight: "combat", retreat: "combat", submerge: "combat", ukShip: "noncombat", deploy: "deploy", placeFacility: "deploy",
};
const INTENT_PHASE = { attack: "combat_move", land: "combat_move", move: "noncombat", buy: "purchase", hold: "combat_move" } as const;
const INTENTS = ["attack", "land", "move", "buy", "hold", "bot"] as const;
type IntentKey = (typeof INTENTS)[number];
const isAction = (x: Step): x is Action & { phase?: Phase } => "type" in x;
const kindOf = (x: Step): IntentKey | "action" => (isAction(x) ? "action" : INTENTS.find((k) => k in x)!);

export function stepPhase(x: Step): Phase | undefined {
  if (x.phase) return x.phase;
  const k = kindOf(x);
  return isAction(x) ? ACTION_PHASE[x.type] : k === "bot" || k === "action" ? undefined : INTENT_PHASE[k];
}

/** Throws on anything that could never run: a typo must not look like a step the dice ruled out. `extra`: regions a variant adds. */
export function checkOpenings(o: Openings, extra: string[] = []): Openings {
  const places = new Set([...Object.keys(RULES.regions), ...RULES.seaZones, ...extra]);
  if (!o || typeof o.powers !== "object" || !o.powers) throw new Error('openings: the file needs a "powers" object');
  for (const [p, lines] of Object.entries(o.powers)) {
    if (!POWERS.includes(p as PowerId)) throw new Error(`openings: unknown power ${p}`);
    if (!Object.keys(lines!).length) throw new Error(`openings: ${p} has no lines`);
    for (const [name, line] of Object.entries(lines!)) for (const [round, steps] of Object.entries(line)) {
      if (round === "note") continue;
      const bad = (i: number, m: string): never => { throw new Error(`openings: ${p} ${name} round ${round} step ${i + 1}: ${m}`); };
      if (!/^[1-9]\d*$/.test(round) || !Array.isArray(steps)) throw new Error(`openings: ${p} ${name}: "${round}" is not a round with a list of steps`);
      const closed = new Set<Phase>();
      steps.forEach((x, i) => {
        const keys = Object.keys(x).filter((k) => k !== "phase"), kind = kindOf(x);
        const place = (l: unknown) => { if (typeof l !== "string" || !places.has(l)) bad(i, `unknown place ${JSON.stringify(l)}`); };
        const units = (u: object, more: string[] = []) => {
          for (const [t, n] of Object.entries(u)) if (!(Object.hasOwn(RULES.units, t) || more.includes(t)) || !Number.isInteger(n) || n < 1) bad(i, `bad unit count ${t}: ${n}`);
        };
        if (!kind || (kind !== "action" && keys.length !== 1)) bad(i, `needs exactly one of ${INTENTS.join(", ")}, or an engine action with "type"`);
        const ph = stepPhase(x);
        if (!ph || !PHASES.includes(ph)) return bad(i, `name its phase, one of ${PHASES.join(", ")}`);
        if (closed.has(ph)) bad(i, `comes after the ${ph} phase was handed over or ended`);
        if (isAction(x)) {
          if (x.type !== "endPhase" && !ACTION_PHASE[x.type]) bad(i, `unknown action type ${x.type}`);
          if (x.type === "endPhase") closed.add(ph);
          return;
        }
        if (kind === "bot") { closed.add(ph); return; }
        const v = (x as Record<string, unknown>)[kind];
        if (!v || typeof v !== "object") return bad(i, `${kind} needs an object`);
        if (kind === "buy") return units(v, ["facility"]);
        const allowed = kind === "hold" ? ["at"] : kind === "move" ? ["from", "to", "units"] : ["from", "to", "units", "min_odds"];
        for (const k of Object.keys(v)) if (!allowed.includes(k)) bad(i, `${kind} has no field ${k}`);
        const wanted = kind === "attack" || kind === "land" ? "combat_move" : null;
        if (wanted && ph !== wanted) bad(i, `${kind} belongs to the ${wanted} phase`);
        if (kind === "hold") return place((v as { at: string }).at);
        const t = v as Target;
        place(t.to); for (const f of [t.from ?? []].flat()) place(f);
        if (kind === "land" && isSea(t.to)) bad(i, "land needs a territory");
        if (t.units !== undefined && t.units !== "all") units(t.units);
        if (t.min_odds !== undefined && !(t.min_odds >= 0 && t.min_odds <= 1)) bad(i, "min_odds is a win chance from 0 to 1");
      });
    }
  }
  return o;
}

/** The line a power plays in this game: from the seed alone, so every setup and bot pairing sees the same line. */
export function pickLine(o: Openings, seed: number, p: PowerId): string | null {
  const names = Object.keys(o.powers[p] ?? {});
  if (!names.length) return null;
  let x = Math.imul(seed ^ ((POWERS.indexOf(p) + 11) * 0x9e3779b9), 2654435761) >>> 0;
  x ^= x >>> 16; x = Math.imul(x, 0x45d9f3b) >>> 0; x ^= x >>> 16;
  return names[(x >>> 0) % names.length]!;
}

/** no_move: no wanted unit has a legal move there now; held: the target is already ours; cost: nothing on the list can be
 * bought (credits, factory room), or a neutral's entry price can't be paid. */
export type Why = "no_move" | "held" | "no_landing" | "odds" | "strands" | "cost" | "refused" | "phase_over";
type Done = { state: GameState; actions: Action[]; partial?: boolean };
type Result = Done | { why: Why };

const attempt = (s: GameState, a: Action): GameState | null => { try { return apply(s, a); } catch { return null; } };
const ODDS_TRIALS = 200;
/** Win chance of the battle as declared so far; an undefended place is a certain win. */
function winChance(s: GameState, loc: string): number {
  if (!hostileAt(s, loc, powerTeam(s.active)).length) return 1;
  try { return simulateBattle(s, loc, ODDS_TRIALS).win; } catch { return 0; }
}
/** A move that takes the last coast some loaded transport could land on would leave attack moves impossible to end. */
const strands = (before: GameState, after: GameState) => {
  const was = new Set(unlandedTransports(before).map((t) => t.id));
  return unlandedTransports(after).some((t) => !was.has(t.id));
};
/** How many of each type a step still wants. */
class Quota {
  private left: Map<string, number> | null;
  constructor(u?: Units) { this.left = !u || u === "all" ? null : new Map(Object.entries(u)); }
  get named() { return this.left !== null; }
  has(t: UnitType) { return this.left ? (this.left.get(t) ?? 0) > 0 : true; }
  take(t: UnitType) { this.left?.set(t, this.left.get(t)! - 1); }
  copy() { const q = new Quota(); q.left = this.left && new Map(this.left); return q; }
  get short() { return !!this.left && [...this.left.values()].some((n) => n > 0); }
}
const domOf = (u: Unit) => RULES.units[u.type].dom;
const froms = (t: Target) => (t.from === undefined ? null : [t.from].flat());

/** Sends the largest part of the wanted group the engine accepts to `to`, in one move (plus one for ships that shell it). */
function sendGroup(s: GameState, t: Target, q: Quota, only?: (u: Unit) => boolean): Done | null {
  const from = froms(t), attack = s.phase === "combat_move";
  const pool = s.units.flatMap((u) => {
    if (u.owner !== s.active || (from && !from.includes(u.loc)) || !q.has(u.type) || (only && !only(u))) return [];
    if (attack && domOf(u) === "land" && (u.loadedOn || isSea(t.to))) return []; // `land` handles transports
    // in an attack "all" means the fighting units: guns, transports and shelling ships go only when named
    if (attack && !q.named && (u.type === "aa_gun" || u.type === "mobile_aa_gun" || u.type === "transport" || (!isSea(t.to) && domOf(u) === "sea"))) return [];
    const r = moveTargets(s, u).get(t.to);
    return r ? [{ u, cost: r.cost }] : [];
  }).sort((a, b) => Number(domOf(a.u) === "air") - Number(domOf(b.u) === "air")
    || (from ? from.indexOf(a.u.loc) - from.indexOf(b.u.loc) : 0) || a.cost - b.cost || a.u.dmg - b.u.dmg);
  const actions: Action[] = [];
  let cur = s;
  for (const shell of [false, true]) {
    const group = pool.map((x) => x.u).filter((u) => (attack && !isSea(t.to) && isShellShip(u)) === shell);
    // the whole group first; if the engine refuses it, one unit at a time, keeping what it accepts
    const want = q.copy(), whole = group.filter((u) => want.has(u.type) && (want.take(u.type), true)).map((u) => u.id);
    if (!whole.length) continue;
    const send = (ids: string[]) => attempt(cur, { type: "move", unitIds: ids, to: t.to });
    let ids = whole, next = send(whole);
    if (!next) {
      ids = [];
      const w = q.copy();
      for (const u of group) if (w.has(u.type)) { const n = send([...ids, u.id]); if (n) { next = n; ids.push(u.id); w.take(u.type); } }
    }
    if (!next) continue;
    for (const id of ids) q.take(s.units.find((u) => u.id === id)!.type);
    actions.push({ type: "move", unitIds: ids, to: t.to });
    cur = next;
  }
  return actions.length ? { state: cur, actions } : null;
}

const LOAD_ORDER: UnitType[] = ["tank", "artillery", "infantry", "mobile_aa_gun"];
/** One transport brought beside `to` with troops aboard, ready to unload: the sail and board orders that got it there. */
interface Ferry { state: GameState; actions: Action[]; cargo: string[]; contested: boolean; value: number }

function ferries(s: GameState, t: Target, q: Quota, used: Set<string>): Ferry[] {
  const out: Ferry[] = [], from = froms(t), team = powerTeam(s.active), coast = new Set(regionCoast(t.to));
  const seaKeys = (g: GameState, id: string) => [...moveTargets(g, g.units.find((u) => u.id === id)!).keys()].filter(isSea);
  /** From where the transport stands (loaded), every way to end beside the target. */
  const approach = (g: GameState, id: string, cargo: Unit[], actions: Action[]) => {
    const at = g.units.find((u) => u.id === id)!.loc;
    const zones = coast.has(at) ? [at] : seaKeys(g, id).filter((z) => coast.has(z));
    for (const z of zones) {
      const sail: Action = { type: "move", unitIds: [id], to: z };
      const n = z === at ? g : attempt(g, sail);
      if (n) out.push({ state: n, actions: z === at ? actions : [...actions, sail], cargo: cargo.map((u) => u.id), contested: hostileAt(n, z, team).length > 0, value: cargo.reduce((v, u) => v + RULES.units[u.type].cost, 0) });
    }
  };
  const seen = new Set<string>();
  for (const tr of s.units) {
    if (tr.type !== "transport" || tr.owner !== s.active || tr.offloaded || used.has(tr.id) || (tr.landedAt && tr.landedAt !== t.to)) continue;
    const aboard = cargoOf(s, tr.id);
    const like = [tr.loc, tr.moves, ...aboard.map((c) => c.owner + c.type).sort()].join();
    if (seen.has(like)) continue; // its twin gives the same choices
    seen.add(like);
    if (aboard.length) {
      const w = q.copy(), cargo = aboard.filter((c) => c.owner === s.active && domOf(c) === "land" && !c.landPlan && w.has(c.type) && (w.take(c.type), true));
      if (cargo.length && (!from || from.includes(tr.loc))) approach(s, tr.id, cargo, []);
      continue;
    }
    for (const z of [tr.loc, ...seaKeys(s, tr.id).filter((k) => k !== tr.loc)]) {
      const sail: Action = { type: "move", unitIds: [tr.id], to: z };
      const g = z === tr.loc ? s : attempt(s, sail);
      if (!g) continue;
      for (const shore of coastRegions(z)) {
        if (from && !from.includes(shore)) continue;
        const w = q.copy(), load: Unit[] = [];
        const ashore = g.units.filter((u) => u.loc === shore && u.owner === s.active && !u.loadedOn && u.moves > 0 && LOAD_ORDER.includes(u.type) && (q.named || u.type !== "mobile_aa_gun"))
          .sort((a, b) => LOAD_ORDER.indexOf(a.type) - LOAD_ORDER.indexOf(b.type));
        for (const u of ashore) if (w.has(u.type) && cargoFits(load.map((x) => x.type), [u.type], carrierCap(g, tr))) { load.push(u); w.take(u.type); }
        if (!load.length) continue;
        const board: Action = { type: "move", unitIds: load.map((u) => u.id), to: z, onto: tr.id };
        const n = attempt(g, board);
        if (n) approach(n, tr.id, load, z === tr.loc ? [board] : [sail, board]);
      }
    }
  }
  return out.sort((a, b) => Number(a.contested) - Number(b.contested) || b.value - a.value || a.actions.length - b.actions.length);
}

/** Sea battles worth declaring a landing behind: better than even, or the step's own min_odds. */
const SEA_ODDS = 0.5;
function landing(s: GameState, t: Target, q: Quota): Result {
  const used = new Set<string>(), actions: Action[] = [], cargo: string[] = [];
  let cur = s, final: GameState | null = null, sawStrand = false;
  // bring the transports up one by one, then unload them together: a territory taken by the first boat refuses the second
  for (let more = true; more;) {
    more = false;
    for (const f of ferries(cur, t, q, used)) {
      const ids = [...cargo, ...f.cargo];
      const ashore = attempt(f.state, { type: "move", unitIds: ids, to: t.to });
      if (!ashore) continue;
      const boat = f.state.units.find((u) => u.id === f.cargo[0])!.loadedOn!;
      if (f.contested && winChance(f.state, f.state.units.find((u) => u.id === boat)!.loc) < Math.max(SEA_ODDS, t.min_odds ?? 0)) continue;
      if (strands(s, ashore)) { sawStrand = true; continue; }
      cur = f.state; final = ashore; used.add(boat);
      actions.push(...f.actions); cargo.push(...f.cargo);
      for (const id of f.cargo) q.take(cur.units.find((u) => u.id === id)!.type);
      more = true;
      break;
    }
  }
  if (!final) return { why: sawStrand ? "strands" : "no_landing" };
  actions.push({ type: "move", unitIds: cargo, to: t.to });
  return { state: final, actions };
}

/** Works a step out against the state in hand: the actions that carry it out and the state they lead to, or why not. */
export function resolveStep(s: GameState, x: Step): Result {
  const p = s.active;
  if (isAction(x)) {
    const { phase: _, ...a } = x;
    const n = attempt(s, a as Action);
    return n ? { state: n, actions: [a as Action] } : { why: "refused" };
  }
  if ("buy" in x) {
    const actions: Action[] = [];
    let cur = s, partial = false;
    for (const [t, n] of Object.entries(x.buy) as [UnitType | "facility", number][]) {
      const facility = t === "facility";
      let left = n;
      // the most units credits and factories allow in one order; facilities are bought one at a time
      for (let k = facility ? 1 : n; k && left; k = facility ? 1 : k - 1) {
        const a: Action = facility ? { type: "buyFacility" } : { type: "buy", unit: t, n: k };
        const next = attempt(cur, a);
        if (!next) { if (facility) break; continue; }
        cur = next; actions.push(a); left -= k;
        if (!facility) break;
      }
      if (left) partial = true;
    }
    return actions.length ? { state: cur, actions, partial } : { why: "cost" };
  }
  if ("hold" in x) {
    // no engine action says "stay": units with no movement left are left alone by the bot and the engine alike
    const state = structuredClone(s) as GameState;
    const held = state.units.filter((u) => u.owner === p && u.loc === x.hold.at);
    for (const u of held) { u.moves = 0; if (domOf(u) === "land" && !u.loadedOn) u.attackMoved = true; /* no imperial shipping either */ }
    return held.length ? { state, actions: [] } : { why: "no_move" };
  }
  if ("bot" in x) return { state: s, actions: [] };
  const t: Target = "attack" in x ? x.attack : "land" in x ? x.land : x.move;
  if (s.phase === "combat_move" && !isSea(t.to)) {
    if (regionTeam(s, t.to) === powerTeam(p) && !hostileAt(s, t.to, powerTeam(p)).length) return { why: "held" };
    if (neutralEntryBlock(s, t.to)) return { why: "cost" };
  }
  const q = new Quota(t.units);
  let r: Done;
  if ("land" in x) {
    const l = landing(s, t, q);
    if ("why" in l) return l;
    const guns = q.named ? sendGroup(l.state, { to: t.to }, q, isShellShip) : null; // named cruisers and battleships shell it
    r = guns ? { state: guns.state, actions: [...l.actions, ...guns.actions] } : l;
  } else {
    const g = sendGroup(s, t, q);
    if (!g) return { why: "no_move" };
    r = g;
  }
  if (s.phase === "combat_move" && strands(s, r.state)) return { why: "strands" };
  if (t.min_odds !== undefined && winChance(r.state, t.to) < t.min_odds) return { why: "odds" };
  return { ...r, partial: q.short };
}

/** Feeds one game its scripted steps, turn by turn and phase by phase, and counts what became of each. */
export class Script {
  private turn = "";
  private name: string | null = null;
  private queue: { step: Step; phase: Phase; n: number }[] = [];
  /** Does the turn in hand have a script? */
  scripted = false;
  constructor(private file: Openings, private seed: number, private count: (event: string) => void) {
    for (const p of POWERS) { const l = pickLine(file, seed, p); if (l) count(`opening_line:${p}:${l}`); }
  }
  /** The next scripted step that can be done in this phase (its actions may be none: a hold only changes the state), or null for the bot. */
  next(s: GameState): Done | null {
    const p = s.active, turn = `${s.round}:${p}`;
    if (turn !== this.turn) {
      this.finish();
      this.turn = turn;
      this.name = pickLine(this.file, this.seed, p);
      const steps = this.name ? this.file.powers[p]![this.name]![s.round] : undefined;
      this.queue = Array.isArray(steps) ? steps.map((step, i) => ({ step, phase: stepPhase(step)!, n: i + 1 })) : [];
      this.scripted = this.queue.length > 0;
    }
    const now = PHASES.indexOf(s.phase);
    for (let i = 0; i < this.queue.length;) {
      const e = this.queue[i]!, at = PHASES.indexOf(e.phase);
      if (at > now) { i++; continue; }
      this.queue.splice(i, 1);
      if (at < now) { this.log(e.n, "phase_over"); continue; }
      const r = resolveStep(s, e.step);
      if ("why" in r) { this.log(e.n, r.why); continue; }
      this.log(e.n, r.partial ? "partial" : "applied");
      return r;
    }
    return null;
  }
  /** Counts the steps a turn (or the game) ended without reaching. */
  finish() { for (const e of this.queue) this.log(e.n, "phase_over"); this.queue = []; }
  private log(n: number, what: Why | "applied" | "partial") {
    const [round, p] = this.turn.split(":");
    this.count(`opening_${what === "applied" || what === "partial" ? "applied" : "skipped"}_${p}`);
    this.count(`opening_step:${p}:${this.name}:r${round}.${n}:${what}`);
  }
}
