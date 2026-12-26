// Scripted openings: the first rounds played the way strong players play them, the bot for the rest (README, "Scripted
// openings"). A step is an exact engine action or an intent worked out against the state in hand; every move it makes
// goes through the engine's own checks, so a step that can't be done is skipped and counted, never forced.
import {
  RULES, POWERS, apply, battleSides, cargoFits, cargoOf, carrierCap, coastRegions, hostileAt, isSea, isShellShip, moveTargets, neutralEntryBlock, powerTeam, regionCoast, regionTeam, simulateBattle, unlandedTransports,
} from "@game/engine";
import type { Action, GameState, Phase, PowerId, Unit, UnitType } from "@game/engine";

const PHASES: Phase[] = ["research", "purchase", "combat_move", "combat", "noncombat", "deploy"];
type Units = Counts | "all";
type Counts = Partial<Record<UnitType, number>>;
/** Which units go: `from` and `units` pool the origins; `split` counts them per origin instead. */
interface Group { from?: string | string[]; units?: Units; split?: Record<string, Counts> }
/** `min_win`: win chance by the engine's own forecast. `min_odds`: strength ratio, 1 being an even fight. */
interface Target extends Group { to: string; min_win?: number; min_odds?: number }
/** Combat orders for an attack: fight `after` rounds, or until only aircraft are left, then fall back to `to`. The bot can't break off sooner. */
interface Retreat { to: string; after?: number; when?: "only_aircraft_left" }
/** How long the bot leaves alone the units a step moved: until the phase ends (the default), or the turn (which also keeps troops aboard). */
type Lock = "phase" | "turn" | "none";
/** Other units a landing takes along: `escort` clears the sea zone it passes or lands from, `with` joins the battle ashore. */
interface Landing extends Target { sea?: string; escort?: Group & { to: string }; with?: Group }
type Buy = Partial<Record<UnitType | "facility", number>>;
export type Step = { phase?: Phase; lock?: Lock } & (
  | Action
  | { attack: Target & { retreat?: Retreat } }
  | { land: Landing }
  | { move: Group & { to: string } }
  | { buy: Buy }
  | { hold: { at: string } }
  | { deploy: { at: string; sea?: string; units: Counts } }
  | { first_of: Step[] }
  | { all_of: Step[] }
  | { bot: true });
/** True when `owner` has from `min` (1 unless `max` is given) to `max` units of `types` (any) at `at`. */
export interface Condition { at: string | string[]; owner: PowerId; types?: UnitType[]; min?: number; max?: number }
/** `when`: the board this line needs at the start of the power's first turn; `else`: the line played without it. */
/** `share` n: this line takes one seed in n, and the rest are drawn as if it weren't there (so adding it moves no other draw). */
export interface Line { note?: string; share?: number; when?: Condition[]; else?: string; rounds: Record<string, Step[]> }
export interface Openings { note?: string; powers: Partial<Record<PowerId, Record<string, Line>>> }

/** The phase an exact action belongs to; endPhase has none and must name one. */
const ACTION_PHASE: Partial<Record<Action["type"], Phase>> = {
  research: "research", buy: "purchase", unbuy: "purchase", buyFacility: "purchase", unbuyFacility: "purchase", repair: "purchase",
  move: "combat_move", policy: "combat_move", lossOrder: "combat_move", bombardTarget: "combat_move",
  fight: "combat", retreat: "combat", submerge: "combat", ukShip: "noncombat", deploy: "deploy", placeFacility: "deploy",
};
const INTENT_PHASE = { attack: "combat_move", land: "combat_move", move: "noncombat", buy: "purchase", hold: "combat_move", deploy: "deploy" } as const;
const INTENTS = ["attack", "land", "move", "buy", "hold", "deploy", "first_of", "all_of", "bot"] as const;
type IntentKey = (typeof INTENTS)[number];
const isAction = (x: Step): x is Action & { phase?: Phase; lock?: Lock } => "type" in x;
const kindOf = (x: Step): IntentKey | "action" => (isAction(x) ? "action" : INTENTS.find((k) => k in x)!);

export function stepPhase(x: Step): Phase | undefined {
  if (x.phase) return x.phase;
  const k = kindOf(x);
  if ("first_of" in x) return x.first_of?.[0] && stepPhase(x.first_of[0]);
  if ("all_of" in x) return x.all_of?.[0] && stepPhase(x.all_of[0]);
  return isAction(x) ? ACTION_PHASE[x.type] : k === "bot" || k === "action" || k === "first_of" || k === "all_of" ? undefined : INTENT_PHASE[k];
}

/** Throws on anything that could never run: a typo must not look like a step the dice ruled out. `extra`: regions a variant adds. */
export function checkOpenings(o: Openings, extra: string[] = []): Openings {
  const places = new Set([...Object.keys(RULES.regions), ...RULES.seaZones, ...extra]);
  if (!o || typeof o.powers !== "object" || !o.powers) throw new Error('openings: the file needs a "powers" object');
  for (const [p, lines] of Object.entries(o.powers)) {
    if (!POWERS.includes(p as PowerId)) throw new Error(`openings: unknown power ${p}`);
    if (!Object.keys(lines!).length) throw new Error(`openings: ${p} has no lines`);
    for (const [name, line] of Object.entries(lines!)) {
      const odd = Object.keys(line).find((k) => !["note", "share", "when", "else", "rounds"].includes(k));
      if (odd || !line.rounds) throw new Error(`openings: ${p} ${name}: ${odd ? `no field ${odd} in a line` : "needs rounds"}`);
      if (line.share !== undefined && !(Number.isInteger(line.share) && line.share > 1)) throw new Error(`openings: ${p} ${name}: share is a whole number above 1`);
      if (!!line.when !== !!line.else || (line.else && !Object.hasOwn(lines!, line.else))) throw new Error(`openings: ${p} ${name}: when and else go together, and else names another line of ${p}`);
      for (const c of line.when ?? []) {
        const ok = [c.at].flat().every((l) => places.has(l)) && POWERS.includes(c.owner) && (c.types ?? []).every((u) => Object.hasOwn(RULES.units, u)) && Object.keys(c).every((k) => ["at", "owner", "types", "min", "max"].includes(k));
        if (!ok) throw new Error(`openings: ${p} ${name}: bad condition ${JSON.stringify(c)}`);
      }
      for (const [round, steps] of Object.entries(line.rounds)) {
      const bad = (i: number, m: string): never => { throw new Error(`openings: ${p} ${name} round ${round} step ${i + 1}: ${m}`); };
      if (!/^[1-9]\d*$/.test(round) || !Array.isArray(steps)) throw new Error(`openings: ${p} ${name}: "${round}" is not a round with a list of steps`);
      const closed = new Set<Phase>();
      const check = (x: Step, i: number): void => {
        const keys = Object.keys(x).filter((k) => k !== "phase" && k !== "lock"), kind = kindOf(x);
        const place = (l: unknown) => { if (typeof l !== "string" || !places.has(l)) bad(i, `unknown place ${JSON.stringify(l)}`); };
        const units = (u: object, more: string[] = []) => {
          for (const [t, n] of Object.entries(u)) if (!(Object.hasOwn(RULES.units, t) || more.includes(t)) || !Number.isInteger(n) || n < 1) bad(i, `bad unit count ${t}: ${n}`);
        };
        if (!kind || (kind !== "action" && keys.length !== 1)) bad(i, `needs exactly one of ${INTENTS.join(", ")}, or an engine action with "type"`);
        if (x.lock !== undefined && !["phase", "turn", "none"].includes(x.lock)) bad(i, "lock is phase, turn or none");
        const ph = stepPhase(x);
        if (!ph || !PHASES.includes(ph)) return bad(i, `name its phase, one of ${PHASES.join(", ")}`);
        if (closed.has(ph)) bad(i, `comes after the ${ph} phase was handed over or ended`);
        if (isAction(x)) {
          if (x.type !== "endPhase" && !ACTION_PHASE[x.type]) bad(i, `unknown action type ${x.type}`);
          if (x.type === "endPhase") closed.add(ph);
          return;
        }
        if (kind === "bot") { closed.add(ph); return; }
        if ("first_of" in x || "all_of" in x) {
          const list = "first_of" in x ? x.first_of : x.all_of;
          if (!Array.isArray(list) || !list.length) return bad(i, `${kind} needs a list of steps`);
          for (const y of list) {
            if (stepPhase(y) !== ph || ("first_of" in y && kind === "first_of") || (kind === "all_of" && ("all_of" in y || "hold" in y)) || "bot" in y || (isAction(y) && y.type === "endPhase")) bad(i, `${kind} takes plain steps of one phase`);
            check(y, i);
          }
          return;
        }
        const v = (x as Record<string, unknown>)[kind];
        if (!v || typeof v !== "object") return bad(i, `${kind} needs an object`);
        if (kind === "buy") return units(v, ["facility"]);
        const group = ["from", "units", "split"];
        const allowed = { hold: ["at"], deploy: ["at", "sea", "units"], move: ["to", ...group], attack: ["to", ...group, "min_win", "min_odds", "retreat"], land: ["to", ...group, "min_win", "min_odds", "sea", "escort", "with"] }[kind as "hold"];
        for (const k of Object.keys(v)) if (!allowed.includes(k)) bad(i, `${kind} has no field ${k}`);
        const who = (g: Group) => {
          if (g.split && (g.from !== undefined || g.units !== undefined)) bad(i, "split replaces from and units");
          for (const [l, c] of Object.entries(g.split ?? {})) { place(l); units(c); }
          for (const f of [g.from ?? []].flat()) place(f);
          if (g.units !== undefined && g.units !== "all") units(g.units);
        };
        const wanted = kind === "attack" || kind === "land" ? "combat_move" : null;
        if (wanted && ph !== wanted) bad(i, `${kind} belongs to the ${wanted} phase`);
        if (kind === "hold") return place((v as { at: string }).at);
        if (kind === "deploy") { const d = v as { at: string; sea?: string; units: object }; place(d.at); if (d.sea) place(d.sea); return units(d.units ?? bad(i, "deploy needs units")); }
        const t = v as Landing;
        place(t.to); if (t.sea !== undefined) place(t.sea);
        who(t);
        for (const [name, g] of [["escort", t.escort], ["with", t.with]] as const) if (g) {
          for (const k of Object.keys(g)) if (!group.includes(k) && !(name === "escort" && k === "to")) bad(i, `${name} has no field ${k}`);
          if (name === "escort") place(t.escort!.to);
          if (!g.units && !g.split) bad(i, `${name} needs units or split`);
          who(g);
        }
        const back = (v as { retreat?: Retreat }).retreat;
        if (back) { place(back.to); if (back.after === undefined ? back.when !== "only_aircraft_left" : !(back.after >= 1) || back.when !== undefined) bad(i, "retreat needs after (rounds of fighting) or when: only_aircraft_left"); }
        if (kind === "land" && isSea(t.to)) bad(i, "land needs a territory");
        if (t.min_win !== undefined && !(t.min_win >= 0 && t.min_win <= 1)) bad(i, "min_win is a win chance from 0 to 1");
        if (t.min_odds !== undefined && !(t.min_odds >= 0)) bad(i, "min_odds is a strength ratio: 1 is an even fight");
      };
      steps.forEach(check);
      }
    }
  }
  return o;
}

/** The line drawn for a power: from the seed alone, so every setup and bot pairing sees the same draw. */
export function pickLine(o: Openings, seed: number, p: PowerId): string | null {
  const all = Object.keys(o.powers[p] ?? {}), lines = o.powers[p] ?? {}, names = all.filter((n) => !lines[n]!.share);
  for (const n of all) if (lines[n]!.share) {
    let h = Math.imul(seed ^ 0x3c6ef372, 2654435761) >>> 0;
    for (const c of n) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
    h ^= h >>> 15; h = Math.imul(h, 0x45d9f3b) >>> 0; h ^= h >>> 16;
    if ((h >>> 0) % lines[n]!.share! === 0) return n;
  }
  if (!names.length) return null;
  let x = Math.imul(seed ^ ((POWERS.indexOf(p) + 11) * 0x9e3779b9), 2654435761) >>> 0;
  x ^= x >>> 16; x = Math.imul(x, 0x45d9f3b) >>> 0; x ^= x >>> 16;
  return names[(x >>> 0) % names.length]!;
}

/** no_move: no wanted unit has a legal move there now; held: the target is already ours; cost: nothing on the list can be
 * bought (credits, factory room), or a neutral's entry price can't be paid. */
/** The line played, given the board at the start of the power's first turn: the drawn one, or its fallback (and so on). */
export function lineFor(o: Openings, s: GameState, p: PowerId, drawn: string): string {
  const seen = new Set<string>();
  for (let name = drawn; ;) {
    const l = o.powers[p]![name]!;
    if (!l.when || seen.has(name) || l.when.every((c) => {
      const at = [c.at].flat(), n = s.units.filter((u) => u.owner === c.owner && at.includes(u.loc) && (!c.types || c.types.includes(u.type))).length;
      return n >= (c.min ?? (c.max === undefined ? 1 : 0)) && n <= (c.max ?? Infinity);
    })) return name;
    seen.add(name); name = l.else!;
  }
}

export type Why = "no_move" | "held" | "no_landing" | "odds" | "strands" | "cost" | "refused" | "phase_over";
/** `tried`: for first_of, why each alternative before the one done was passed over. `did`: the step itself, or the alternative done. */
type Done = { state: GameState; actions: Action[]; partial?: boolean; tried?: Why[]; did?: Step };
type Result = Done | { why: Why; tried?: Why[] };

const attempt = (s: GameState, a: Action): GameState | null => { try { return apply(s, a); } catch { return null; } };
const ODDS_TRIALS = 200;
/** Win chance of the battle as declared so far; an undefended place is a certain win. */
function winChance(s: GameState, loc: string): number {
  if (!hostileAt(s, loc, powerTeam(s.active)).length) return 1;
  try { return simulateBattle(s, loc, ODDS_TRIALS).win; } catch { return 0; }
}
/** The bots' own measure of a fight: the square root of the two sides' Lanchester strengths (hits per round times hits it takes). */
function strengthRatio(s: GameState, loc: string): number {
  const { atk, dfn } = battleSides(s, loc);
  if (!dfn.length) return Infinity;
  const strength = (us: Unit[], attacking: boolean) => {
    let fire = 0, hp = 0, guns = us.filter((u) => u.type === "artillery").length;
    for (const u of us) {
      const d = RULES.units[u.type];
      fire += attacking ? d.atk + (u.type === "infantry" && guns-- > 0 ? 2 : 0) : d.def_;
      hp += d.hp - u.dmg;
    }
    return fire * hp;
  };
  const landing = s.units.filter((u) => u.landPlan === loc && u.owner === s.active);
  const d = strength(dfn, false);
  return d ? Math.sqrt(strength([...atk, ...landing], true) / d) : Infinity;
}
/** A move that takes the last coast some loaded transport could land on would leave attack moves impossible to end. */
const strands = (before: GameState, after: GameState) => {
  const was = new Set(unlandedTransports(before).map((t) => t.id));
  return unlandedTransports(after).some((t) => !was.has(t.id));
};
/** How many of each type a step still wants, from anywhere or (split) from each origin. */
class Quota {
  private left: Map<string, number> | null;
  private byPlace: boolean;
  constructor(g: Group = {}) {
    this.byPlace = !!g.split;
    this.left = g.split ? new Map(Object.entries(g.split).flatMap(([l, c]) => Object.entries(c).map(([u, n]) => [`${l}:${u}`, n!] as const)))
      : !g.units || g.units === "all" ? null : new Map(Object.entries(g.units) as [string, number][]);
  }
  private key(t: UnitType, loc: string) { return this.byPlace ? `${loc}:${t}` : t; }
  get named() { return this.left !== null; }
  has(t: UnitType, loc: string) { return this.left ? (this.left.get(this.key(t, loc)) ?? 0) > 0 : true; }
  take(t: UnitType, loc: string) { const k = this.key(t, loc); this.left?.set(k, this.left.get(k)! - 1); }
  copy() { const q = new Quota(); q.byPlace = this.byPlace; q.left = this.left && new Map(this.left); return q; }
  get short() { return !!this.left && [...this.left.values()].some((n) => n > 0); }
}
const domOf = (u: Unit) => RULES.units[u.type].dom;
const froms = (t: Group) => (t.split ? Object.keys(t.split) : t.from === undefined ? null : [t.from].flat());

/** Sends the largest part of the wanted group the engine accepts to `to`, in one move (plus one for ships that shell it). */
function sendGroup(s: GameState, t: Group & { to: string }, q: Quota, only?: (u: Unit) => boolean): Done | null {
  const from = froms(t), attack = s.phase === "combat_move";
  const pool = s.units.flatMap((u) => {
    if (u.owner !== s.active || (from && !from.includes(u.loc)) || !q.has(u.type, u.loc) || (only && !only(u))) return [];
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
    const want = q.copy(), whole = group.filter((u) => want.has(u.type, u.loc) && (want.take(u.type, u.loc), true)).map((u) => u.id);
    if (!whole.length) continue;
    const send = (ids: string[]) => attempt(cur, { type: "move", unitIds: ids, to: t.to });
    let ids = whole, next = send(whole);
    if (!next) {
      ids = [];
      const w = q.copy();
      for (const u of group) if (w.has(u.type, u.loc)) { const n = send([...ids, u.id]); if (n) { next = n; ids.push(u.id); w.take(u.type, u.loc); } }
    }
    if (!next) continue;
    for (const id of ids) { const u = s.units.find((x) => x.id === id)!; q.take(u.type, u.loc); }
    actions.push({ type: "move", unitIds: ids, to: t.to });
    cur = next;
  }
  return actions.length ? { state: cur, actions } : null;
}

const LOAD_ORDER: UnitType[] = ["tank", "artillery", "infantry", "mobile_aa_gun"];
/** One transport brought beside `to` with troops aboard, ready to unload: the sail and board orders that got it there. */
interface Ferry { state: GameState; actions: Action[]; cargo: string[]; types: [UnitType, string][]; contested: boolean; value: number }

function ferries(s: GameState, t: Landing, q: Quota, used: Set<string>): Ferry[] {
  const out: Ferry[] = [], from = froms(t), team = powerTeam(s.active), coast = new Set(regionCoast(t.to).filter((z) => !t.sea || z === t.sea));
  const seaKeys = (g: GameState, id: string) => [...moveTargets(g, g.units.find((u) => u.id === id)!).keys()].filter(isSea);
  /** From where the transport stands (loaded), every way to end beside the target. */
  const approach = (g: GameState, id: string, cargo: Unit[], actions: Action[]) => {
    const at = g.units.find((u) => u.id === id)!.loc;
    const zones = coast.has(at) ? [at] : seaKeys(g, id).filter((z) => coast.has(z));
    for (const z of zones) {
      const sail: Action = { type: "move", unitIds: [id], to: z };
      const n = z === at ? g : attempt(g, sail);
      if (n) out.push({ state: n, actions: z === at ? actions : [...actions, sail], cargo: cargo.map((u) => u.id), types: cargo.map((u) => [u.type, u.loc]), contested: hostileAt(n, z, team).length > 0, value: cargo.reduce((v, u) => v + RULES.units[u.type].cost, 0) });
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
      const w = q.copy(), cargo = aboard.filter((c) => c.owner === s.active && domOf(c) === "land" && !c.landPlan && w.has(c.type, c.loc) && (w.take(c.type, c.loc), true));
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
        for (const u of ashore) if (w.has(u.type, u.loc) && cargoFits(load.map((x) => x.type), [u.type], carrierCap(g, tr))) { load.push(u); w.take(u.type, u.loc); }
        if (!load.length) continue;
        const board: Action = { type: "move", unitIds: load.map((u) => u.id), to: z, onto: tr.id };
        const n = attempt(g, board);
        if (n) approach(n, tr.id, load, z === tr.loc ? [board] : [sail, board]);
      }
    }
  }
  return out.sort((a, b) => Number(a.contested) - Number(b.contested) || b.value - a.value || a.actions.length - b.actions.length);
}

/** Sea battles worth declaring a landing behind, escorts included. */
const SEA_ODDS = 0.5;
function landing(s: GameState, t: Landing, q: Quota): Result {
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
      if (f.contested && winChance(f.state, f.state.units.find((u) => u.id === boat)!.loc) < SEA_ODDS) continue;
      if (strands(s, ashore)) { sawStrand = true; continue; }
      cur = f.state; final = ashore; used.add(boat);
      actions.push(...f.actions); cargo.push(...f.cargo);
      for (const [u, l] of f.types) q.take(u, l);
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
    const { phase: _, lock: _l, ...a } = x;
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
  if ("first_of" in x) {
    const tried: Why[] = [];
    for (const y of x.first_of) { const r = resolveStep(s, y); if (!("why" in r)) return { ...r, tried, did: y }; tried.push(r.why); }
    return { why: tried[tried.length - 1]!, tried };
  }
  if ("all_of" in x) {
    let r: Done = { state: s, actions: [] };
    for (const y of x.all_of) {
      const n = resolveStep(r.state, y);
      if ("why" in n) return n;
      r = { state: n.state, actions: [...r.actions, ...n.actions], partial: r.partial || n.partial };
    }
    return r;
  }
  if ("deploy" in x) {
    const actions: Action[] = [], { at, sea, units } = x.deploy;
    let cur = s, partial = false;
    for (const [unit, n] of Object.entries(units) as [UnitType, number][]) for (let i = 0; i < n; i++) {
      const a: Action = { type: "deploy", unit, at, ...(sea && RULES.units[unit].dom !== "land" ? { sea } : {}) };
      const next = attempt(cur, a);
      if (!next) { partial = true; break; }
      cur = next; actions.push(a);
    }
    return actions.length ? { state: cur, actions, partial } : { why: "refused" };
  }
  const t: Target = "attack" in x ? x.attack : "land" in x ? x.land : x.move;
  if (s.phase === "combat_move" && !isSea(t.to)) {
    if (regionTeam(s, t.to) === powerTeam(p) && !hostileAt(s, t.to, powerTeam(p)).length) return { why: "held" };
    if (neutralEntryBlock(s, t.to)) return { why: "cost" };
  }
  const q = new Quota(t);
  let r: Done;
  if ("land" in x) {
    // worked out whole on copies: escorts to the sea battle (when there is one), the boats, the units joining ashore
    const { escort: e, with: w } = x.land;
    const clear = e && hostileAt(s, e.to, powerTeam(p)).length ? sendGroup(s, e, new Quota(e)) : null;
    const l = landing(clear?.state ?? s, t, q);
    if ("why" in l) return l;
    r = { state: l.state, actions: [...(clear?.actions ?? []), ...l.actions] };
    for (const more of [
      () => (w ? sendGroup(r.state, { ...w, to: t.to }, new Quota(w)) : null),
      () => (q.named ? sendGroup(r.state, { to: t.to }, q, isShellShip) : null), // named cruisers and battleships shell it
    ]) { const m = more(); if (m) r = { state: m.state, actions: [...r.actions, ...m.actions] }; }
  } else {
    const g = sendGroup(s, t, q);
    if (!g) return { why: "no_move" };
    r = g;
  }
  if (s.phase === "combat_move" && strands(s, r.state)) return { why: "strands" };
  if (t.min_odds !== undefined && strengthRatio(r.state, t.to) < t.min_odds) return { why: "odds" };
  if (t.min_win !== undefined && winChance(r.state, t.to) < t.min_win) return { why: "odds" };
  return { ...r, partial: q.short };
}

/** Feeds one game its scripted steps, turn by turn and phase by phase, and counts what became of each. */
export class Script {
  private turn = "";
  private lines: Partial<Record<PowerId, string | null>> = {};
  private name: string | null = null;
  private queue: { step: Step; phase: Phase; n: number }[] = [];
  /** Units the bot must leave where the script put them, and until when. */
  private locked = new Map<string, "phase" | "turn">();
  private phase: Phase | null = null;
  private retreats = new Map<string, Retreat>();
  /** Does the turn in hand have a script? */
  scripted = false;
  constructor(private file: Openings, private seed: number, private count: (event: string) => void) {}
  /** The next scripted step that can be done in this phase (its actions may be none: a hold only changes the state), or null for the bot. */
  next(s: GameState): Done | null {
    const p = s.active, turn = `${s.round}:${p}`;
    if (turn !== this.turn) {
      this.finish();
      this.turn = turn;
      this.locked.clear(); this.retreats.clear();
      if (this.lines[p] === undefined) {
        const drawn = pickLine(this.file, this.seed, p), played = drawn && lineFor(this.file, s, p, drawn);
        this.lines[p] = played;
        if (drawn) { this.count(`opening_drawn:${p}:${drawn}`); this.count(`opening_line:${p}:${played}`); }
      }
      this.name = this.lines[p]!;
      const steps = this.name ? this.file.powers[p]![this.name]!.rounds[s.round] : undefined;
      this.queue = (steps ?? []).map((step, i) => ({ step, phase: stepPhase(step)!, n: i + 1 }));
      this.scripted = this.queue.length > 0;
    }
    if (s.phase !== this.phase) {
      this.phase = s.phase;
      for (const [id, l] of this.locked) if (l === "phase") this.locked.delete(id);
    }
    const now = PHASES.indexOf(s.phase);
    for (let i = 0; i < this.queue.length;) {
      const e = this.queue[i]!, at = PHASES.indexOf(e.phase);
      if (at > now) { i++; continue; }
      this.queue.splice(i, 1);
      if (at < now) { this.log(e.n, "phase_over"); continue; }
      const r = resolveStep(s, e.step);
      r.tried?.forEach((w, k) => this.note(`${e.n}${ALT[k]}`, w));
      const what = "why" in r ? r.why : r.partial ? "partial" : "applied";
      this.log(e.n, what, r.tried && !("why" in r) ? ALT[r.tried.length]! : r.tried ? null : "");
      if ("why" in r) continue;
      const did = r.did ?? e.step;
      this.lock(r, did.lock ?? e.step.lock ?? "phase");
      if ("attack" in did && did.attack.retreat) this.retreats.set(did.attack.to, did.attack.retreat);
      return r;
    }
    return null;
  }
  private lock(r: Done, how: Lock) {
    if (how === "none") return;
    const ids = new Set(r.actions.flatMap((a) => (a.type === "move" ? [...a.unitIds, ...(a.onto ? [a.onto] : [])] : [])));
    for (const u of r.state.units) if (ids.has(u.id) || (u.loadedOn && ids.has(u.loadedOn))) {
      // aircraft must stay free to land after a fight
      const until = how === "turn" && domOf(u) !== "air" ? "turn" : "phase";
      if (this.locked.get(u.id) !== "turn") this.locked.set(u.id, until);
    }
  }
  /** The position as the bot should see it: units the script has placed have no movement left. */
  view(s: GameState): GameState {
    if (!this.locked.size || (s.phase !== "combat_move" && s.phase !== "noncombat")) return s;
    // troops aboard could still step ashore with no movement left: a turn lock closes their transport to every coast
    const shut = new Set(s.units.filter((u) => u.loadedOn && this.locked.get(u.id) === "turn").map((u) => u.loadedOn!));
    return { ...s, units: s.units.map((u) => (this.locked.has(u.id) || shut.has(u.id) ? { ...u, ...(this.locked.has(u.id) ? { moves: 0 } : {}), ...(shut.has(u.id) ? { landedAt: "-" } : {}) } : u)) };
  }
  /** The bot's combat order, unless a step gave its own for that battle: fight on until it says to fall back, then do. */
  orders(s: GameState, a: Action): Action {
    if (s.phase !== "combat" || (a.type !== "fight" && a.type !== "retreat")) return a;
    const r = this.retreats.get(a.loc);
    if (!r) return a;
    const round = s.battles[a.loc]?.round ?? 0;
    if (r.after ? round >= r.after : round > 0 && hostileAt(s, a.loc, powerTeam(s.active)).every((u) => domOf(u) === "air")) {
      const back: Action = { type: "retreat", loc: a.loc, to: r.to };
      if (attempt(s, back)) { this.count(`opening_retreat:${s.active}:${this.name}:${a.loc}`); return back; }
      this.retreats.delete(a.loc); // nowhere to go: the bot decides
      return a;
    }
    return { type: "fight", loc: a.loc, mode: "round" };
  }
  /** Counts the steps a turn (or the game) ended without reaching. */
  finish() { for (const e of this.queue) this.log(e.n, "phase_over"); this.queue = []; }
  /** `alt`: the alternative of a first_of that was done; null when none was (each is noted already). */
  private log(n: number, what: Why | "applied" | "partial", alt: string | null = "") {
    this.count(`opening_${what === "applied" || what === "partial" ? "applied" : "skipped"}_${this.turn.split(":")[1]}`);
    if (alt !== null) this.note(n + alt, what);
  }
  private note(n: string, what: string) {
    const [round, p] = this.turn.split(":");
    this.count(`opening_step:${p}:${this.name}:r${round}.${n}:${what}`);
  }
}
/** Names of a first_of step's alternatives in the counts: r1.4a, r1.4b, ... */
const ALT = "abcdefghijklmnopqrstuvwxyz";
