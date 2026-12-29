import type { CanalDef } from "./data";
import { RULES, POWERS, CAPITALS, SEA_NAMES, teamOf, isSea, landNeighbors, landNeighborsAll, landNeighborsOpen, isClosed, seaNeighbors, coastRegions, regionCoast } from "./data";
import type { GameState, Phase, PowerId, Team, Unit, UnitDef, UnitType } from "./types";
import { RULE_NUMBERS, LEND_LEASE_ROUTES, LEND_LEASE_CLOSERS } from "./ruleConstants";

/** Movement one step to a bordering territory or sea zone uses (RULE-MAP). */
const STEP = RULE_NUMBERS.moveStepCost;
export const def = (t: UnitType): UnitDef => RULES.units[t];
export const unitTeam = (u: Unit) => teamOf(u.owner);
export const powerTeam = (p: PowerId): Team => RULES.factions[p].team;
export const has = (s: GameState, p: PowerId | "N", b: import("./types").Breakthrough) => p !== "N" && s.tech[p].includes(b);
export const abilities = (s: GameState) => s.toggles.power_abilities;

/**
 * Units by place, held only while a read-only query runs (withUnitIndex): a move search asks "who is here?" of the same
 * few places thousands of times (#244). Never held across a change to the state, so it can't go stale.
 */
let unitIndex: { s: GameState; at: Map<string, Unit[]>; landing?: LandingMemo; needs?: Map<string, "land" | DeckOption[]>; pickup?: Map<string, Unit[]>; strands?: Map<string, boolean> } | null = null;
const NONE: Unit[] = [];
/** The units that may be at `loc`, in their order in s.units (all of them when no index is held for this state). */
const unitsNear = (s: GameState, loc: string) => (unitIndex?.s === s ? unitIndex.at.get(loc) ?? NONE : s.units);
/** Runs a read-only query with units indexed by place. `fn` must not change the state. */
export function withUnitIndex<T>(s: GameState, fn: () => T): T {
  if (unitIndex?.s === s) return fn();
  const prev = unitIndex, at = new Map<string, Unit[]>();
  for (const u of s.units) { const l = at.get(u.loc); if (l) l.push(u); else at.set(u.loc, [u]); }
  unitIndex = { s, at };
  try { return fn(); } finally { unitIndex = prev; }
}

export const unitsAt = (s: GameState, loc: string) => unitsNear(s, loc).filter((u) => u.loc === loc && !u.loadedOn);
export const allAt = (s: GameState, loc: string) => unitsNear(s, loc).filter((u) => u.loc === loc);
export const unitById = (s: GameState, id: string) => s.units.find((u) => u.id === id);
/** Units of other sides present at `loc`. Aircraft parked on carriers count: they defend their fleet. */
export const hostileAt = (s: GameState, loc: string, team: Team) =>
  unitsNear(s, loc).filter((u) => u.loc === loc && (!u.loadedOn || def(u.type).dom === "air") && !u.submerged && unitTeam(u) !== team);
/** Do enemy ships at sea zone `loc` stop a fleet sailing through? Only transports and fewer than 3 submarines don't. */
export function blocksPassage(s: GameState, loc: string, team: Team): boolean {
  const h = hostileAt(s, loc, team);
  if ((s.toggles as { open_sea_lanes?: boolean }).open_sea_lanes === false) return h.length > 0; // balance what-if: the old rule
  return h.some((u) => u.type !== "transport" && u.type !== "submarine") || h.filter((u) => u.type === "submarine").length >= RULE_NUMBERS.seaPassageSubBlock;
}
export const regionTeam = (s: GameState, loc: string) => teamOf(s.owners[loc]!);

/** A capacity tag of a unit type in the ruleset ("carries_air:2" -> 2). */
const capTag = (t: UnitType, prefix: string) => Number(RULES.units[t].tags.find((x) => x.startsWith(prefix))?.slice(prefix.length) ?? 0);
const TRANSPORT_CAP = capTag("transport", "carries_land:"), CARRIER_CAP = capTag("carrier", "carries_air:");
export function carrierCap(s: GameState, c: Unit): number {
  if (c.type === "transport") return TRANSPORT_CAP;
  return c.owner === "J" && abilities(s) ? RULE_NUMBERS.japanCarrierCapacity : CARRIER_CAP;
}
/** A transport can take troops from `loc` if it has loaded nowhere in this zone yet, already loads from `loc`, or can pay 1 move for another shore. */
export const canBoardFrom = (t: Unit, loc: string) => !t.loadedFrom?.length || t.loadedFrom.includes(loc) || t.moves >= RULE_NUMBERS.extraShoreLoadCost;
/** A transport that unloaded this turn is done: it can't move again, so nothing may board it either. */
export const canBoardTransport = (t: Unit, loc: string) => t.type === "transport" && !t.offloaded && !t.landedAt && canBoardFrom(t, loc);
export const cargoOf = (s: GameState, id: string) => s.units.filter((u) => u.loadedOn === id);
/** Heavy equipment: a transport carries at most one of these, never two (tank + artillery is illegal). */
export const HEAVY_CARGO = new Set<string>(["tank", "artillery", "aa_gun", "mobile_aa_gun"]);
export const isHeavy = (type: string) => HEAVY_CARGO.has(type);
/** Can `types` (land unit types about to board) join `existing` cargo on a transport? 2 infantry, or 1 infantry + 1 heavy. */
export function cargoFits(existing: string[], types: string[], cap = TRANSPORT_CAP): boolean {
  const all = [...existing, ...types];
  return all.length <= cap && all.filter(isHeavy).length <= RULE_NUMBERS.transportHeavyMax;
}
/**
 * Spread land units over the friendly transports in sea zone `to`, so a whole selection boards in one go.
 * Transports with the most movement left are tried first; one that already unloaded this turn is never used.
 * `onto` forces a single transport. Returns unit id -> transport id, or null when the group can't all board.
 * The whole plan is judged with every extra shore paid for (RULE-TRANSPORT-LOADING), and in attack moves each transport
 * must still be able to land its troops afterwards (R046-01, strandsTroops). `check` drops tests, to explain a refusal:
 * "moves" leaves out the landing, "room" the extra shores' cost too.
 */
export function planBoarding(s: GameState, units: Unit[], to: string, onto?: string, check: "landing" | "moves" | "room" = "landing"): Map<string, string> | null {
  const team = unitTeam(units[0]!);
  let ts = unitsAt(s, to).filter((x) => unitTeam(x) === team && x.type === "transport");
  if (onto) ts = ts.filter((x) => x.id === onto);
  ts = ts.filter((x) => canBoardTransport(x, units[0]!.loc)).sort((a, b) => b.moves - a.moves);
  const load = new Map(ts.map((t) => [t.id, cargoOf(s, t.id).map((c) => c.type as string)]));
  // each transport as it would stand with the troops placed so far: its movement left and the shores it called at
  const now = new Map(ts.map((t) => [t.id, t]));
  const order = [...units].sort((a, b) => Number(isHeavy(b.type)) - Number(isHeavy(a.type)));
  const out = new Map<string, string>();
  const go = (i: number): boolean => {
    if (i === order.length) return true;
    const u = order[i]!;
    for (const t of ts) {
      const was = now.get(t.id)!;
      if (!canBoardTransport(check === "room" ? t : was, u.loc)) continue;
      const have = load.get(t.id)!;
      if (!cargoFits(have, [u.type], carrierCap(s, t))) continue;
      const lf = was.loadedFrom ?? [], extra = lf.length > 0 && !lf.includes(u.loc);
      const next = { ...was, moves: was.moves - (extra ? RULE_NUMBERS.extraShoreLoadCost : 0), loadedFrom: lf.includes(u.loc) ? lf : [...lf, u.loc] };
      if (check === "landing" && strandsTroops(s, next)) continue;
      have.push(u.type); out.set(u.id, t.id); now.set(t.id, next);
      if (go(i + 1)) return true;
      have.pop(); out.delete(u.id); now.set(t.id, was);
    }
    return false;
  };
  return go(0) ? out : null;
}

/**
 * Transports that could each take the whole selection alone, when they differ in movement left (e.g. one has sailed a
 * zone already and one is fresh). The player is asked which to use; empty means there is nothing to ask.
 */
export function boardingChoices(s: GameState, units: Unit[], to: string): Unit[] {
  if (!units.length || !isSea(to) || units.some((u) => def(u.type).dom !== "land" || u.loadedOn)) return [];
  const team = unitTeam(units[0]!);
  const fits = unitsAt(s, to).filter((x) => unitTeam(x) === team && x.type === "transport" && planBoarding(s, units, to, x.id));
  return new Set(fits.map((t) => t.moves)).size > 1 ? fits.sort((a, b) => b.moves - a.moves) : [];
}

/** Only fighters may sit on a carrier deck; bombers never can (John, 2026-12-17). */
export const canUseDeck = (type: string) => type === "fighter";

export function freeSlot(s: GameState, c: Unit, kind: "land" | "air", type?: string) {
  if (kind === "land" && c.type !== "transport") return false;
  if (kind === "air" && (c.type !== "carrier" || (type !== undefined && !canUseDeck(type)))) return false;
  if (kind === "land" && type) return cargoFits(cargoOf(s, c.id).map((x) => x.type), [type], carrierCap(s, c));
  return cargoOf(s, c.id).length < carrierCap(s, c);
}

/** Borders armies may cross right now (impassable terrain removed unless the toggle is off). */
export const walkNeighbors = (s: GameState, loc: string) =>
  s.toggles.impassable_borders === false ? landNeighborsOpen(loc) : landNeighbors(loc);

// ---- Seasons: every round is one season, starting in spring 1942. ----
export const SEASONS = ["Spring", "Summer", "Autumn", "Winter"] as const;
export interface SeasonInfo { name: (typeof SEASONS)[number]; year: number; winter: boolean; label: string }
export function seasonOf(round: number): SeasonInfo {
  const r = Math.max(1, round) - 1;
  const name = SEASONS[r % RULE_NUMBERS.roundsPerYear]!;
  const year = RULE_NUMBERS.firstYear + Math.floor(r / RULE_NUMBERS.roundsPerYear);
  return { name, year, winter: name === "Winter", label: `${name} ${year}` };
}
/** Is the Arctic Ocean frozen to ships this round? */
export const arcticFrozen = (s: GameState) => s.toggles.arctic_winter !== false && seasonOf(s.round).winter;
/** Will it freeze next round (a warning for planners)? */
export const arcticFreezesNext = (s: GameState) => s.toggles.arctic_winter !== false && seasonOf(s.round + 1).winter;
/** Arctic waters that freeze in winter (ships cannot enter; iced-in ships cannot fight and must sail out to the nearest open sea). */
export const ICE_ZONES = new Set(["arctic", "arctic_e", "arctic_w"]);
export const isIceZone = (z: string) => ICE_ZONES.has(z);
/** Is this ship iced in? In winter a ship left in an Arctic zone cannot attack (it still defends against aircraft) unless an enemy blocks its exit, and may only sail one step out. */
export const isIcedIn = (s: GameState, u: Unit) => def(u.type).dom === "sea" && !u.loadedOn && ICE_ZONES.has(u.loc) && arcticFrozen(s);
/** The one open sea each Arctic zone drains into (John): Barents & Kara to the Norwegian Sea, East Siberian to the Bering Sea, Canadian Arctic to the Labrador Sea (nearest open water). */
export const ICE_EXIT: Record<string, string[]> = { arctic: ["norwegian"], arctic_e: ["bering"], arctic_w: ["labrador"] };
export const iceExits = (loc: string) => ICE_EXIT[loc] ?? seaNeighbors(loc).filter((n) => !ICE_ZONES.has(n));
/** An iced-in ship with no way out (every exit sea frozen or held by enemy units): it is trapped, fights normally (it may
 * attack the blockers) and is spared by the ice crush (RULE-ARCTIC-ICE). */
export const isIceTrapped = (s: GameState, u: Unit) => isIcedIn(s, u) && iceExits(u.loc).every((z) => (ICE_ZONES.has(z) && arcticFrozen(s)) || hostileAt(s, z, unitTeam(u) as Team).length > 0);
/** Aircraft hit iced-in ships this much easier in winter (sitting ducks). */
export const ICE_AIR_BONUS = RULE_NUMBERS.iceAirBonus;

export function maxMoves(s: GameState, u: Unit): number {
  const d = def(u.type);
  let m = d.move;
  if (d.dom === "air" && has(s, u.owner as PowerId, "long_range")) m += RULE_NUMBERS.techBonus;
  return m;
}

export interface Reach { cost: number; prev: string | null; /** Land units: steps of this route outside the owner's own land (R042-12). */ foreign?: number }

/** A canal is open only to the team that owns its territory (and only while its toggle is on). */
export function canalOpenFor(s: GameState, c: CanalDef, team: Team) {
  return s.toggles[c.toggle] !== false && regionTeam(s, c.requires_owner_of) === team;
}
export function canalState(s: GameState, c: CanalDef): { enabled: boolean; team: Team } {
  return { enabled: s.toggles[c.toggle] !== false, team: regionTeam(s, c.requires_owner_of) as Team };
}
function seaEdges(s: GameState, loc: string, team: Team, air = false): string[] {
  // Winter ice: ships may sail out of the Arctic but never into or within it. Aircraft ignore the ice.
  const out = [...seaNeighbors(loc)].filter((n) => air || !ICE_ZONES.has(n) || !arcticFrozen(s));
  for (const c of RULES.canals) {
    if (!canalOpenFor(s, c, team)) continue;
    const [a, b] = c.link;
    if (loc === a) out.push(b);
    else if (loc === b) out.push(a);
  }
  return out;
}

/** Where a unit can legally go right now (shortest cost + parent for path replay). */
export function reachable(s: GameState, u: Unit, phase: Phase = s.phase): Map<string, Reach> {
  const out = new Map<string, Reach>();
  const team = unitTeam(u) as Team;
  const d = def(u.type);
  const cm = phase === "combat_move";
  const nc = phase === "noncombat";
  const cb = phase === "combat";
  if (u.owner !== s.active || u.offloaded) return out;
  // R042-15 (with ruling 9, #270): a unit that took part in a battle or moved in attack moves this turn has no support
  // moves; aircraft still fly to a safe landing, unless they already sit on one
  if (nc && heldFromSupport(s, u)) return out;
  // asked ahead of the support moves (a carrier that would catch a fighter): a ship in a zone with a battle still to fight
  // will take part in it, so it is held then too (R042-15)
  if (nc && s.phase !== "noncombat" && d.dom === "sea" && pendingBattles(s).includes(u.loc)) return out;
  // R045-01: the units in a zone the active power engaged are committed to that battle (troops aboard may still declare a landing)
  if (cm && s.engaged?.includes(u.loc) && !(d.dom === "land" && u.loadedOn)) return out;

  // Land units riding a transport: unload only. In the combat phase cargo only settles the landings declared in attack
  // moves (the engine does that when the sea battle is won): no new battle, no neutral entered, nothing paid (RULE-COMBAT-PHASE).
  if (d.dom === "land" && u.loadedOn) {
    if (!(cm || nc)) return out;
    if (u.landPlan) return out; // the landing is already declared
    // enemy ships here: the landing can still be declared in the attack moves; it runs only after the sea battle is won
    const contested = hostileAt(s, u.loc, team).length > 0;
    if (contested && !cm) return out;
    const ferry = u.loadedOn ? s.units.find((x) => x.id === u.loadedOn) : undefined;
    for (const r of coastRegions(u.loc)) {
      if (ferry?.landedAt && ferry.landedAt !== r) continue; // one landing territory per turn
      const hostile = hostileAt(s, r, team).length > 0;
      const friendly = regionTeam(s, r) === team && !hostile;
      // attack moves: only a landing (an attack on enemy or neutral land); ferrying onto friendly coast waits for support
      // moves (John's ruling, #270). Support moves: only friendly coast.
      if (cm ? !friendly && u.type !== "aa_gun" : friendly) out.set(r, { cost: STEP, prev: u.loc });
    }
    return out;
  }
  if (!(cm || nc)) return out;

  const queue: [string, number][] = [[u.loc, 0]];
  const seen = new Map<string, number>([[u.loc, 0]]);
  const offer = (loc: string, cost: number, prev: string) => {
    const cur = out.get(loc);
    if (!cur || cur.cost > cost) out.set(loc, { cost, prev });
  };

  if (d.dom === "land") {
    const blitz = d.tags.includes("blitz");
    // R042-12: Logistics' extra move counts only within the owner's own land, so at most the unit's normal movement
    // may be spent on steps that leave it (or start outside it). Without Logistics this never binds.
    const own = (id: string) => s.owners[id] === u.owner;
    const outside = Math.max(0, d.move - (u.foreign ?? 0));
    const q: [string, number, number][] = [[u.loc, 0, 0]];
    const least = new Map<string, number>([[u.loc, 0]]); // fewest outside steps that reached each place (BFS: never dearer)
    const offerL = (loc: string, cost: number, prev: string, f: number) => {
      const cur = out.get(loc);
      if (!cur || cur.cost > cost || (cur.cost === cost && (cur.foreign ?? 0) > f)) out.set(loc, { cost, prev, foreign: f });
    };
    const visit = (n: string, c: number, f: number, from: string) => {
      if ((least.get(n) ?? Infinity) <= f) return;
      least.set(n, f); offerL(n, c, from, f); q.push([n, c, f]);
    };
    while (q.length) {
      const [loc, c, f] = q.shift()!;
      if (c >= u.moves) continue;
      for (const n of walkNeighbors(s, loc)) {
        const nf = f + (own(loc) && own(n) ? 0 : 1);
        if (nf > outside) continue;
        const hostile = hostileAt(s, n, team).length > 0;
        const ownerTeam = regionTeam(s, n);
        const friendly = ownerTeam === team && !hostile;
        if (friendly) visit(n, c + STEP, nf, loc);
        else if (cm && u.type !== "aa_gun") { // a fixed Anti Air Gun never enters enemy or neutral ground
          if (blitz && ownerTeam !== "N" && !hostile) visit(n, c + STEP, nf, loc);
          else offerL(n, c + STEP, loc, nf);
        }
      }
      // loading onto a friendly transport
      if (f + 1 <= outside && !hostileAt(s, loc, team).length && regionTeam(s, loc) === team) {
        for (const sz of regionCoast(loc)) {
          // an enemy ship in the zone only starts a sea battle; boarding is fine during attack moves
          if (!cm && hostileAt(s, sz, team).length) continue;
          const t = unitsAt(s, sz).find((x) => unitTeam(x) === team && x.type === "transport" && freeSlot(s, x, "land", u.type) && canBoardTransport(x, loc)); // a heavy unit only where no heavy one rides yet
          if (t) offerL(sz, c + STEP, loc, f + 1);
        }
      }
    }
    return out;
  }

  if (d.dom === "sea") {
    if (isIcedIn(s, u)) { // iced in: one step to the nearest open water, never further, and no fighting from the ice
      if (u.moves >= RULE_NUMBERS.iceExitMove) for (const n of iceExits(u.loc)) { const hostile = hostileAt(s, n, team).length > 0; if (!hostile || (cm && isIceTrapped(s, u))) out.set(n, { cost: RULE_NUMBERS.iceExitMove, prev: u.loc }); }
      return out;
    }
    while (queue.length) {
      const [loc, c] = queue.shift()!;
      if (c >= u.moves) continue;
      for (const n of seaEdges(s, loc, team)) {
        const hostile = hostileAt(s, n, team).length > 0;
        if (!hostile) {
          if (!seen.has(n)) { seen.set(n, c + STEP); offer(n, c + STEP, loc); queue.push([n, c + STEP]); }
        } else {
          if (cm) offer(n, c + STEP, loc);
          // transports and a few submarines can't bar the way: ships sail on through
          if (!blocksPassage(s, n, team) && !seen.has(n)) { seen.set(n, c + STEP); queue.push([n, c + STEP]); }
        }
      }
    }
    return out;
  }

  // air
  const start = u.loc, carriers: CarrierReach = new Map();
  while (queue.length) {
    const [loc, c] = queue.shift()!;
    if (c >= u.moves) continue;
    const ns = isSea(loc)
      ? [...seaEdges(s, loc, team, true), ...coastRegions(loc)]
      : [...landNeighborsAll(loc), ...regionCoast(loc)];
    for (const n of ns) {
      if (seen.has(n)) continue;
      seen.set(n, c + STEP);
      queue.push([n, c + STEP]);
      if (n === start) continue;
      if (isClosed(n)) continue; // overflight only: no stopping in sealed terrain
      if (cm) offer(n, c + STEP, loc);
      else if (canLand(s, u, n) || (isSea(n) && carrierCanCatch(s, n, team, u, carriers))) offer(n, c + STEP, loc);
    }
  }
  return out;
}

export const CARRIER_TWICE_MSG = "That carrier is already promised to another fighter in a different sea zone (R042-16). Each fighter counting on a carrier has it in one sea zone, up to its deck space (a carrier collects fighters in several zones only by catching them in turn in support moves), so this move would leave a fighter with nowhere to land.";
export const KAMIKAZE_MSG = "Aircraft can only attack when they keep enough movement to land afterwards on friendly territory or a carrier (including a carrier in the same battle, or a sea zone one of your carriers with deck space can sail to in the support move). A carrier already promised to another fighter in a different sea zone doesn't count. A carrier a fighter counts on must then keep that landing: the game won't let it sail where the fighter can't reach it, and it must catch the fighter before support moves end. A one-way sortie needs the Kamikaze sorties breakthrough.";
/** Does this aircraft have no safe landing within its remaining movement after reaching `to`? (true when it would be a one-way trip and the owner lacks the breakthrough) */
export function isOneWay(s: GameState, u: Unit, to: string, reach?: Map<string, Reach>): boolean {
  if (def(u.type).dom !== "air") return false;
  if (has(s, u.owner as PowerId, "kamikaze")) return false;
  return !hasReturn(s, u, to, reach);
}
/** Carriers' support-move reach, kept for the length of one query (one search asks about many sea zones; #244). */
type CarrierReach = Map<string, Map<string, Reach>>;
/** Can a friendly carrier with a free deck slot sail to sea zone `loc` during the support move, to catch aircraft `u` landing there? */
export function carrierCanCatch(s: GameState, loc: string, team: Team, u: Unit, memo: CarrierReach = new Map()): boolean {
  if (!canUseDeck(u.type)) return false;
  if (s.phase !== "combat_move" && s.phase !== "combat" && s.phase !== "noncombat") return false;
  const reachOf = (c: Unit) => memo.get(c.id) ?? memo.set(c.id, reachable(s, c, "noncombat")).get(c.id)!;
  return s.units.some((c) => c.type === "carrier" && c.owner === u.owner && !c.loadedOn && c.loc !== loc
    && Math.max(0, carrierCap(s, c) - cargoOf(s, c.id).filter((x) => x.id !== u.id).length) > 0
    && reachOf(c).has(loc));
}
/**
 * Is there a safe landing within the aircraft's movement left after reaching `to`? `reach`: the unit's reachable(), when
 * the caller has it. A carrier already promised to the power's other fighters at another zone doesn't count twice
 * (ruling 13, #270): the landing must fit beside every other fighter's (deckMatch).
 */
export function hasReturn(s: GameState, u: Unit, to: string, reach: Map<string, Reach> = reachable(s, u)): boolean {
  const cost = reach.get(to)?.cost;
  if (cost === undefined) return true;
  return fitsBesidePromises(s, u, landingOptions(s, u, to, u.moves - cost));
}
/** A deck a fighter could land on: carrier `c` ending its move in sea zone `z` ("*": wherever it ends, the fighter riding it). */
export interface DeckOption { c: string; z: string }
interface LandingMemo { reach: CarrierReach; join: CarrierReach }
const landingMemo = (): LandingMemo => ({ reach: new Map(), join: new Map() });
/**
 * Every safe landing aircraft `u` could reach from `from` with `left` movement (R042-16): "land" when friendly land is in
 * reach, else each carrier deck it could use and the zone that carrier must be in: one sitting in reach with a free slot,
 * one that can sail to catch it in support moves (a carrier that will fight, or that moved in attack moves, can't sail
 * then), or the active power's carrier in the same battle, which counts where it will be after the battle. Order-
 * independent: it reads only where units are now, so moving a carrier first or a fighter first agrees.
 */
export function landingOptions(s: GameState, u: Unit, from: string, left: number, memo: LandingMemo = sharedLandingMemo(s)): "land" | DeckOption[] {
  const reachOf = (c: Unit) => memo.reach.get(c.id) ?? memo.reach.set(c.id, reachable(s, c, "noncombat")).get(c.id)!;
  const joinOf = (c: Unit) => memo.join.get(c.id) ?? memo.join.set(c.id, reachable(s, c, "combat_move")).get(c.id)!;
  const catchPhase = s.phase === "combat_move" || s.phase === "combat" || s.phase === "noncombat";
  const team = unitTeam(u) as Team;
  const deck = canUseDeck(u.type);
  const out = new Map<string, DeckOption>();
  const add = (c: Unit, z: string) => { const k = `${c.id}@${z}`; if (!out.has(k)) out.set(k, { c: c.id, z }); };
  const room = (c: Unit) => carrierCap(s, c) - cargoOf(s, c.id).filter((x) => x.id !== u.id).length > 0;
  const own = deck ? s.units.filter((c) => c.type === "carrier" && c.owner === u.owner && !c.loadedOn) : [];
  const ride = u.loadedOn ? unitById(s, u.loadedOn) : undefined; // already on a deck: it lands wherever that carrier ends
  if (deck && from === u.loc && ride?.type === "carrier" && unitTeam(ride) === team) add(ride, "*");
  const seen = new Set([from]);
  let frontier = [from], pending: Set<string> | undefined;
  for (let step = 0; step <= left && frontier.length; step++) {
    const next: string[] = [];
    for (const loc of frontier) {
      if (!hostileAt(s, loc, team).length) {
        if (isSea(loc)) {
          if (deck) {
            for (const c of unitsAt(s, loc)) if (c.type === "carrier" && unitTeam(c) === team && room(c)) add(c, loc);
            if (catchPhase) for (const c of own) if (c.loc !== loc && room(c) && reachOf(c).has(loc)) add(c, loc);
          }
        } else if (regionTeam(s, loc) === team && !isClosed(loc) && !s.takenThisTurn?.includes(loc)) return "land";
      } else if (deck && isSea(loc)) {
        // the active power's carrier fighting in this zone (or, in attack moves, one that can still sail in to join the
        // battle): a landing once the battle is won. A zone holding enemies is a battle only where the aircraft attacks
        // (`from`) or a battle is already set; a carrier in a quiet stand-off with enemy ships is no landing.
        const fight = loc === from || (pending ??= new Set(pendingBattles(s))).has(loc);
        if (fight) for (const c of unitsAt(s, loc)) if (c.type === "carrier" && c.owner === s.active && unitTeam(c) === team && room(c)) add(c, loc);
        if (s.phase === "combat_move" && u.owner === s.active) for (const c of own) if (c.loc !== loc && room(c) && joinOf(c).has(loc)) add(c, loc);
      }
      if (step === left) continue;
      const ns = isSea(loc) ? [...seaEdges(s, loc, team, true), ...coastRegions(loc)] : [...landNeighborsAll(loc), ...regionCoast(loc)];
      for (const n of ns) if (!seen.has(n)) { seen.add(n); next.push(n); }
    }
    frontier = next;
  }
  return [...out.values()];
}
/** The carriers aircraft `u` could rely on from `from` with `left` movement ("land" for friendly land, null for none). */
export function landingWithin(s: GameState, u: Unit, from: string, left: number): "land" | Set<string> | null {
  const o = landingOptions(s, u, from, left);
  return o === "land" ? "land" : o.length ? new Set(o.map((x) => x.c)) : null;
}
/** One aircraft's deck options, for the joint carrier check. */
export interface DeckNeed { id: string; opts: DeckOption[] }
/**
 * Ruling 13 (#270): one carrier, one zone. The most of these aircraft that can land at once, when each carrier ends in a
 * single sea zone and takes no more fighters than its free deck slots (2, or 3 for Japan's). Deck slots held by units not
 * in `needs` (an ally's fighter riding along) stay taken.
 */
export function deckMatch(s: GameState, needs: DeckNeed[]): number {
  return deckPlan(s, needs).size;
}
/** deckMatch's best assignment: aircraft id -> the deck it lands on. */
export function deckPlan(s: GameState, needs: DeckNeed[]): Map<string, DeckOption> {
  const ids = new Set(needs.map((n) => n.id));
  const cap = new Map<string, number>();
  for (const n of needs) for (const o of n.opts) if (!cap.has(o.c)) {
    const c = unitById(s, o.c);
    cap.set(o.c, c ? Math.max(0, carrierCap(s, c) - cargoOf(s, c.id).filter((x) => !ids.has(x.id)).length) : 0);
  }
  const list = needs.filter((n) => n.opts.length).sort((a, b) => a.opts.length - b.opts.length);
  const zone = new Map<string, string>(), used = new Map<string, number>(), pick = new Map<string, DeckOption>();
  let best = new Map<string, DeckOption>();
  const go = (i: number) => {
    const n = pick.size;
    if (best.size === list.length || n + (list.length - i) <= best.size) return;
    if (i === list.length) { best = new Map(pick); return; }
    const need = list[i]!;
    for (const o of need.opts) {
      const z0 = zone.get(o.c), u0 = used.get(o.c) ?? 0;
      if (u0 >= cap.get(o.c)! || (o.z !== "*" && z0 !== undefined && z0 !== o.z)) continue;
      const fix = o.z !== "*" && z0 === undefined;
      if (fix) zone.set(o.c, o.z);
      used.set(o.c, u0 + 1); pick.set(need.id, o);
      go(i + 1);
      used.set(o.c, u0); pick.delete(need.id);
      if (fix) zone.delete(o.c);
    }
    go(i + 1);
  };
  go(0);
  return best;
}
/**
 * The active power's fighters that rely on a carrier deck right now, with their options (aircraft with friendly land in
 * reach, or no landing at all, aren't listed). With Kamikaze sorties no landing is promised, so none are.
 */
export function deckNeeds(s: GameState, skip: Set<string> = new Set()): DeckNeed[] {
  if (s.phase !== "combat_move" && s.phase !== "combat" && s.phase !== "noncombat") return [];
  if (has(s, s.active, "kamikaze")) return [];
  const memo = sharedLandingMemo(s), cache = unitIndex?.s === s ? (unitIndex.needs ??= new Map()) : null;
  const out: DeckNeed[] = [];
  for (const u of s.units) {
    if (u.owner !== s.active || !canUseDeck(u.type) || skip.has(u.id)) continue;
    let o = cache?.get(u.id);
    if (!o) { o = landingOptions(s, u, u.loc, u.moves, memo); cache?.set(u.id, o); }
    if (o !== "land" && o.length) out.push({ id: u.id, opts: o });
  }
  return out;
}
/** Does a fighter with these landing options fit beside the decks already promised to the power's other fighters? */
function fitsBesidePromises(s: GameState, u: Unit, o: "land" | DeckOption[]): boolean {
  if (o === "land") return true;
  if (!o.length) return false;
  if (has(s, s.active, "kamikaze")) return true;
  const others = deckNeeds(s, new Set([u.id]));
  return deckMatch(s, [...others, { id: u.id, opts: o }]) > deckMatch(s, others);
}
/** Reach memo shared by every landing question of one read-only query (withUnitIndex), else fresh. */
function sharedLandingMemo(s: GameState): LandingMemo {
  return unitIndex?.s === s ? (unitIndex.landing ??= landingMemo()) : landingMemo();
}
export const ATTACK_MOVE_MSG = "Attack moves must end in an enemy or neutral territory or sea zone (or load/ferry for an amphibious landing). Other repositioning waits for the support move.";
/**
 * Attack-move limit: during the attack-move phase only units that engage in combat may move.
 * Allowed: ending in a hostile territory/sea zone (enemy-held, neutral or occupied by enemy units);
 * land units loading onto a transport; transports carrying cargo; battleships/cruisers moving
 * next to an enemy or neutral coast to shell a landing. Returns null when allowed, otherwise the reason.
 */
/** A ship that began its turn sharing a sea zone with enemy units may sail away to a quiet zone during the attack-move phase (the only non-attacking move allowed there). */
export function escapesFight(s: GameState, u: Unit): boolean {
  if (def(u.type).dom !== "sea" || !isSea(u.from)) return false;
  return hostileAt(s, u.from, unitTeam(u) as Team).length > 0;
}
/**
 * R042-04: entering an occupied neutral costs the attacker the neutral penalty, paid from its treasury as the units go in
 * (once per neutral per turn). Why the active power can't enter `to` now for lack of credits (null = it can).
 */
export function neutralEntryBlock(s: GameState, to: string): string | null {
  if (s.phase !== "combat_move" || isSea(to) || !s.toggles.neutral_penalty || s.owners[to] !== "N") return null;
  if (s.neutralPaid.includes(to) || !hostileAt(s, to, powerTeam(s.active)).length) return null;
  const cost = RULE_NUMBERS.neutralPenalty, have = s.credits[s.active];
  if (have >= cost) return null;
  const nm = RULES.regions[to]?.name ?? to;
  return `Attacking neutral ${nm} costs ${cost} credits, paid from your treasury as your units go in, and you have ${have}.`;
}
export function attackMoveBlock(s: GameState, u: Unit, to: string, reach?: Map<string, Reach>): string | null {
  if (s.phase !== "combat_move") return null;
  const broke = neutralEntryBlock(s, to);
  if (broke) return broke;
  const team = unitTeam(u) as Team;
  const d = def(u.type);
  const hostileHere = hostileAt(s, to, team).length > 0;
  if (d.dom === "air" && (hostileHere || (!isSea(to) && regionTeam(s, to) !== team)) && isOneWay(s, u, to, reach)) return KAMIKAZE_MSG;
  if (isSea(to)) {
    if (u.type === "transport") return transportSailBlock(s, u, to, reach);
    if (d.dom === "land") return boardingStrands(s, [u], to) ? STRANDED_MSG : null; // boarding a transport
    if (hostileHere) return null;
    if (d.dom === "sea" && escapesFight(s, u)) return null; // slipping away from a shared sea zone
    if (d.dom === "sea" && isIcedIn(s, u)) return null; // sailing out of the ice
    if (d.dom === "sea" && (u.type === "cruiser" || u.type === "battleship") && coastRegions(to).some((r) => regionTeam(s, r) !== team)) return null;
    return ATTACK_MOVE_MSG;
  }
  if (hostileHere || regionTeam(s, to) !== team) return null;
  if (d.dom === "land" && u.loadedOn) return FERRY_MSG;
  return ATTACK_MOVE_MSG;
}
export const FERRY_MSG = "In attack moves transports only make landings on enemy or neutral ground. Set troops down on your own coast in the support moves.";
/** Ships that may sail in attack moves without attacking: they began the turn sharing a zone with enemies, or iced in. */
const mayLeave = (s: GameState, u: Unit) => escapesFight(s, u) || (isSea(u.from) && ICE_ZONES.has(u.from) && arcticFrozen(s));
/**
 * RULE-ATTACK-MOVES (John's ruling, #270, with R046-01, #289): in attack moves a transport sails only to make a landing.
 * Loaded with its own troops, it must end beside an enemy or neutral coast they can go ashore on; that zone may hold enemy
 * ships (a contested landing), but enemy ships alone with no such coast are no landing. Empty of its own troops, it may
 * sail to pick some up (R046-01): troops of the active power must be able to board it where it ends, and from there it must
 * still reach such a coast (or already be beside one). Ships that began the turn sharing a zone with enemies, and iced-in
 * ships, may still leave. null = allowed.
 */
export function transportSailBlock(s: GameState, u: Unit, to: string, reach?: Map<string, Reach>): string | null {
  if (s.phase !== "combat_move" || u.type !== "transport" || mayLeave(s, u)) return null;
  const team = unitTeam(u) as Team;
  // only the active power's own troops make its landings: an ally's riding along can't (RULE-ALLIED-COMBAT)
  if (!cargoOf(s, u.id).some((c) => def(c.type).dom === "land" && c.owner === s.active)) return pickupBlock(s, u, to, reach);
  // enemy ships in `to` make it a contested landing, but the troops still need a coast there to land on
  if (landingCoasts(s, to, team).length) return null;
  return "In attack moves a transport sails only to make a landing, so it must end beside an enemy or neutral coast its troops can land on. Move it in the support moves.";
}
/** Enemy or neutral coasts beside sea zone `z` that troops could land on in attack moves (a neutral only if the penalty can be paid). */
const landingCoasts = (s: GameState, z: string, team: Team) =>
  coastRegions(z).filter((r) => !isClosed(r) && (regionTeam(s, r) !== team || hostileAt(s, r, team).length > 0) && !neutralEntryBlock(s, r));
/**
 * R046-01: the active power's land units that could board a transport in each sea zone this attack-move phase (zone ->
 * units): standing on, or able to walk to, a friendly coast beside it with a move left to board (the test reachable()
 * makes for boarding). Held for one read-only query (withUnitIndex), else worked out fresh.
 */
function pickupTroops(s: GameState): Map<string, Unit[]> {
  if (unitIndex?.s === s && unitIndex.pickup) return unitIndex.pickup;
  const out = new Map<string, Unit[]>();
  const team = powerTeam(s.active);
  const shore = (r: string) => !isSea(r) && regionTeam(s, r) === team && !hostileAt(s, r, team).length && regionCoast(r).length > 0;
  for (const u of s.units) {
    if (u.owner !== s.active || u.loadedOn || u.type === "aa_gun" || def(u.type).dom !== "land" || u.moves <= 0) continue;
    const outside = Math.max(0, def(u.type).move - (u.foreign ?? 0)); // R042-12: boarding is a step outside its own land
    const spots: string[] = [];
    if (shore(u.loc) && outside >= 1) spots.push(u.loc);
    for (const [r, x] of reachable(s, u)) if (shore(r) && x.cost < u.moves && (x.foreign ?? 0) + 1 <= outside) spots.push(r);
    for (const z of new Set(spots.flatMap((r) => regionCoast(r)))) (out.get(z) ?? out.set(z, []).get(z)!).push(u);
  }
  if (unitIndex?.s === s) unitIndex.pickup = out;
  return out;
}
/**
 * R046-01: why a transport empty of the active power's troops can't sail to `to` in attack moves to pick some up (null =
 * it can): some of the power's troops must be able to board it there, and from there it must still reach a sea zone beside
 * an enemy or neutral coast to land them, or already be in one.
 */
export function pickupBlock(s: GameState, u: Unit, to: string, reach?: Map<string, Reach>): string | null {
  const team = unitTeam(u) as Team;
  const zn = SEA_NAMES[to] ?? to;
  const ally = cargoOf(s, u.id).some((c) => def(c.type).dom === "land" && c.owner !== s.active) ? " (an ally's troops aboard can't land in your attack)" : "";
  const head = `In attack moves a transport empty of your troops${ally} sails only to pick some up and land them this phase`;
  if (!(pickupTroops(s).get(to) ?? []).some((c) => freeSlot(s, u, "land", c.type))) return `${head}, and none of your troops can board it in ${zn}. Move it in the support moves.`;
  if (landingCoasts(s, to, team).length) return null;
  const cost = (reach ?? reachable(s, u)).get(to)?.cost ?? 0;
  const left = hostileAt(s, to, team).length ? 0 : u.moves - cost; // sailing in among enemy ships ends its move
  const on = reachable(s, { ...u, loc: to, moves: left, loadedFrom: undefined });
  if ([...on.keys()].some((z) => landingCoasts(s, z, team).length)) return null;
  return `${head}, and from ${zn} it would have no moves left to reach an enemy or neutral coast to land them on. Move it in the support moves.`;
}
/**
 * R046-01, no dead end: with troops aboard and `t.moves` left, could transport `t` never land them this attack-move phase?
 * True when it is in no sea zone beside an enemy or neutral coast (one whose fee it can pay) and can reach none. It
 * refuses such a boarding (planBoarding), and lets attack moves end when the landing went after it (unlandedReason).
 */
function strandsTroops(s: GameState, t: Unit): boolean {
  if (s.phase !== "combat_move" || t.owner !== s.active || mayLeave(s, t)) return false;
  const team = unitTeam(t) as Team;
  if (landingCoasts(s, t.loc, team).length) return false;
  const memo = unitIndex?.s === s ? (unitIndex.strands ??= new Map()) : null, key = `${t.id}|${t.moves}`;
  const known = memo?.get(key);
  if (known !== undefined) return known;
  const stuck = ![...reachable(s, t).keys()].some((z) => landingCoasts(s, z, team).length);
  memo?.set(key, stuck);
  return stuck;
}
export const STRANDED_MSG = "Troops board in attack moves only to land this phase, and the transport would have no way left to reach an enemy or neutral coast to land them on (each extra territory it loads from costs 1 movement). Load from one territory, use another transport, or board in the support moves.";
/** R046-01: could these troops board in sea zone `to` but for the landing their transport could then no longer make? */
export const boardingStrands = (s: GameState, units: Unit[], to: string, onto?: string): boolean =>
  s.phase === "combat_move" && !planBoarding(s, units, to, onto) && !!planBoarding(s, units, to, onto, "moves");
/** The active power's own troops aboard `t`: only they can make its landing in attack moves. */
const ownTroops = (s: GameState, t: Unit) => cargoOf(s, t.id).filter((c) => def(c.type).dom === "land" && c.owner === s.active);
/** Could `t` still owe a landing: the active power's transport, not landed yet, that did not just slip away or leave the ice? */
const owesLanding = (s: GameState, t: Unit) =>
  s.phase === "combat_move" && t.type === "transport" && t.owner === s.active && !t.landedAt && !mayLeave(s, t);
/** Could some of the active power's troops still board empty transport `t` where it is, and it then still reach a landing? */
const canStillPickUp = (s: GameState, t: Unit): boolean => withUnitIndex(s, () => s.units.some((u) =>
  u.owner === s.active && def(u.type).dom === "land" && u.type !== "aa_gun" && !u.loadedOn && u.moves > 0
  && !!planBoarding(s, [u], t.loc, t.id) && reachable(s, u).has(t.loc)));
/**
 * Why this transport keeps attack moves from ending, or null (John's ruling, #270, with R046-01, #289): attack moves are
 * for landings, not ferrying, so troops that boarded in attack moves must land while a landing is still in reach, troops
 * that sailed must land where they can, and a transport that sailed empty must take troops on while some can still board
 * it and land. There is always a legal way on (#317): troops with no landing left (another landing took the coast, or a
 * neutral's fee can't be paid) stay aboard (R042-15), and an empty transport nobody can board for a landing any more
 * holds nothing up. A declared contested landing counts as landed.
 */
export function unlandedReason(s: GameState, t: Unit): string | null {
  if (!owesLanding(s, t)) return null;
  const aboard = ownTroops(s, t), own = aboard.filter((c) => c.type !== "aa_gun"); // a fixed gun can never make a landing
  const where = SEA_NAMES[t.loc] ?? t.loc;
  if (t.attackMoved && !aboard.length && canStillPickUp(s, t)) return `The transport in ${where} sailed empty to pick up troops: board your troops and land them on enemy or neutral ground, or undo the move.`;
  if (own.some((c) => !isSea(c.from)) && !strandsTroops(s, t)) return `The transport in ${where} took on troops in the attack moves: land them on enemy or neutral ground, or undo the moves.`;
  if (t.attackMoved && own.some((c) => [...reachable(s, c).keys()].some((r) => !neutralEntryBlock(s, r)))) return `The transport in ${where} sailed to make a landing: land the troops aboard on enemy or neutral ground, or undo the move.`;
  return null;
}
/** Transports that keep attack moves from ending (unlandedReason). */
export function unlandedTransports(s: GameState): Unit[] {
  if (s.phase !== "combat_move") return [];
  return s.units.filter((t) => unlandedReason(s, t) !== null);
}
/**
 * Would moving these units to `to` start a fight the player must confirm (the attack panel)?
 * Troops boarding a transport in a sea zone are never an attack, even if an enemy ship sits there:
 * the sea battle is fought later, in the combat phase.
 */
export function isAttackMove(s: GameState, units: Unit[], to: string): boolean {
  if (!isSea(to) && units.length && units.every(isShellShip)) return false; // sailing to shell a coast attacks nothing: only a landing there does
  const hostile = hostileAt(s, to, powerTeam(s.active)).length > 0;
  if (isSea(to)) return hostile && !units.every((u) => def(u.type).dom === "land" && !u.loadedOn);
  return hostile || s.owners[to] === "N";
}
/** Troops still aboard a transport in a sea zone held by enemy ships: their landing waits for that sea battle to be won. */
export function landsAfterSeaBattle(s: GameState, units: Unit[]): boolean {
  return s.phase === "combat_move" && units.some((u) => def(u.type).dom === "land" && !!u.loadedOn && hostileAt(s, u.loc, unitTeam(u) as Team).length > 0);
}
/** May these units fly a bombing raid on `to`? Bombers only, against an enemy-owned industrial facility. */
export function canRaid(s: GameState, units: Unit[], to: string): boolean {
  if (isSea(to) || !units.length || !units.every((u) => u.type === "bomber")) return false; // a bomber riding a carrier (loadedOn) may still raid
  return hasFacility(s, to) && s.owners[to] !== "N" && regionTeam(s, to) !== powerTeam(s.active);
}
/** A mixed stack (bombers plus other units) heading for an enemy facility: it can only attack, and the bombers could raid alone. */
export function raidNeedsSoloBombers(s: GameState, units: Unit[], to: string): boolean {
  const bombers = units.filter((u) => u.type === "bomber");
  return s.phase === "combat_move" && bombers.length > 0 && bombers.length < units.length && canRaid(s, bombers, to);
}
/** Raids declared this turn that wait for the combat phase. */
export const pendingRaids = (s: GameState) => s.units.filter((u) => u.raidPending && u.owner === s.active);
/** Cruisers and battleships: the only ships that can shell a coast. */
export const isShellShip = (u: Unit) => u.type === "cruiser" || u.type === "battleship";
/**
 * The sea zone a cruiser or battleship would sail to in order to shell `land`: the cheapest zone beside it that the ship
 * can reach (or already sits in) with no enemy units, so it can fire when a landing goes in. null when there is none.
 */
export function shellApproach(s: GameState, u: Unit, land: string, reach: Map<string, Reach> = reachable(s, u)): { zone: string; cost: number } | null {
  if (isSea(land) || !isShellShip(u) || u.loadedOn || u.owner !== s.active || isIcedIn(s, u)) return null;
  const team = unitTeam(u) as Team;
  if (regionTeam(s, land) === team && !hostileAt(s, land, team).length) return null; // never your own ground
  if (RULES.regions[land]?.closed) return null;
  let best: { zone: string; cost: number } | null = null;
  for (const z of regionCoast(land)) {
    if (hostileAt(s, z, team).length) continue;
    const c = z === u.loc ? 0 : reach.get(z)?.cost;
    if (c === undefined) continue;
    if (!best || c < best.cost) best = { zone: z, cost: c };
  }
  return best;
}
/**
 * Coasts a cruiser or battleship can shell from the sea zone it is in (each ship of `ships`, when several are picked):
 * after it sails to a zone, one coast is ordered at once and several are offered to choose from (#241).
 */
export function shellCoasts(s: GameState, ships: Unit[]): string[] {
  if (s.phase !== "combat_move" || !ships.length || !ships.every(isShellShip)) return [];
  const zone = ships[0]!.loc;
  if (!isSea(zone) || ships.some((u) => u.loc !== zone)) return [];
  return coastRegions(zone).filter((L) => ships.every((u) => shellApproach(s, u, L, new Map())?.zone === zone));
}
/**
 * Destinations a unit may pick right now, honouring the attack-move limit.
 * In the attack moves a cruiser or battleship can pick the LAND territory it wants to shell (it sails to the nearest sea
 * zone that can bombard it), or a quiet sea zone beside an enemy coast and then the coast (#241). `zones` leaves the land
 * territories out (the bots use it).
 */
export function moveTargets(s: GameState, u: Unit, zones = false): Map<string, Reach> {
  return withUnitIndex(s, () => searchTargets(s, u, zones));
}
function searchTargets(s: GameState, u: Unit, zones: boolean): Map<string, Reach> {
  const out = reachable(s, u);
  // R045-01: in attack moves a ship (or a fighter on a deck) may pick its own sea zone, to attack enemy units sharing it
  // (a round trip out and back is no move there: a move to its own zone is that attack or nothing)
  if (s.phase === "combat_move" && isSea(u.loc) && hostileAt(s, u.loc, unitTeam(u) as Team).length) {
    if (inPlaceAttack(s, u)) out.set(u.loc, { cost: 0, prev: null }); else out.delete(u.loc);
  }
  if (s.phase === "noncombat" && canUseDeck(u.type)) {
    // flying ahead to meet a carrier (R042-16): not to a carrier already promised to a fighter in another zone (ruling 13)
    for (const [k, r] of [...out]) if (isSea(k) && !fitsBesidePromises(s, u, landingOptions(s, u, k, u.moves - r.cost))) out.delete(k);
    // a fighter that lands on a deck takes a slot even when it could still fly on to land, so a deck a waiting fighter
    // counts on is confirmed with the move check (#308)
    if (moveCheck && deckNeeds(s).length) {
      const promised = new Set(deckNeeds(s).flatMap((n) => n.opts.map((o) => o.c)));
      for (const k of [...out.keys()]) if (isSea(k) && unitsAt(s, k).some((c) => promised.has(c.id)) && !moveCheck(s, [u.id], k)) out.delete(k);
    }
    return out;
  }
  if (s.phase !== "combat_move") return keepPromises(s, [u], out);
  const shell = !zones && isShellShip(u);
  const raw = new Map(out); // the search once, for every target's checks: an aircraft's return trip reads it (#244)
  for (const k of [...out.keys()]) if (attackMoveBlock(s, u, k, raw)) out.delete(k);
  if (shell) {
    for (const L of Object.keys(RULES.regions)) {
      if (!regionCoast(L).length) continue;
      const a = shellApproach(s, u, L, raw);
      if (a) out.set(L, { cost: a.cost, prev: a.zone });
    }
  }
  return keepPromises(s, [u], out);
}

/**
 * The engine's own acceptance test for a move (set by engine.ts: the move action on a copy of the state). Targets that
 * hang on the carrier-commit check (R042-16) are confirmed with it, so what the map offers the engine accepts.
 */
let moveCheck: ((s: GameState, ids: string[], to: string) => boolean) | null = null;
export const setMoveCheck = (f: (s: GameState, ids: string[], to: string) => boolean) => { moveCheck = f; };
/** Does moving these units touch a carrier some fighter's landing hangs on (R042-16)? Then only the engine can say. */
function touchesPromise(s: GameState, units: Unit[]): boolean {
  if (!moveCheck || (s.phase !== "combat_move" && s.phase !== "noncombat")) return false;
  const air = units.filter((u) => canUseDeck(u.type));
  const carriers = new Set(units.filter((u) => u.type === "carrier").map((u) => u.id));
  if (!carriers.size && air.length < 2) return false;
  const needs = deckNeeds(s);
  if (carriers.size && needs.some((n) => n.opts.some((o) => carriers.has(o.c)))) return true;
  return air.length >= 2; // several fighters moving together share decks
}
/** Drop the targets the engine would refuse because of a carrier promise (ruling 13) or shared deck slots. */
function keepPromises(s: GameState, units: Unit[], out: Map<string, Reach>): Map<string, Reach> {
  if (!touchesPromise(s, units)) return out;
  const ids = units.map((u) => u.id);
  for (const k of [...out.keys()]) if (!moveCheck!(s, ids, k)) out.delete(k);
  return out;
}

/**
 * Who actually moves when a mixed selection (e.g. "select all" in a sea zone) is sent to `to`. Land units aboard a
 * selected carrier ride along when the destination is a sea zone, so they drop out of the order; when the destination
 * is land, the ships stay put and every unit aboard the picked transports goes ashore (an amphibious landing).
 */
export function moversFor(s: GameState, units: Unit[], to: string): Unit[] {
  const ids = new Set(units.map((u) => u.id));
  const cargo = (u: Unit) => !!u.loadedOn && def(u.type).dom === "land";
  if (isSea(to)) return units.filter((u) => !(cargo(u) && ids.has(u.loadedOn!)));
  // Landing: tapping land with transports picked unloads everything aboard them; ships themselves stay at sea.
  const aboard = s.units.filter((x) => cargo(x) && ids.has(x.loadedOn!) && x.owner === units[0]?.owner);
  if (aboard.length || units.some(cargo)) {
    const seen = new Set<string>();
    return [...units.filter((u) => def(u.type).dom !== "sea"), ...aboard].filter((u) => !seen.has(u.id) && !!seen.add(u.id));
  }
  return units;
}

/**
 * moveTargets, worked out once per unit for this state. For one query or one view build only: the state must not change
 * while it is held. A selection's checks ask about the same units for every candidate target (#244).
 */
export function targetCache(s: GameState): (u: Unit) => Map<string, Reach> {
  const memo = new Map<string, Map<string, Reach>>();
  return (u) => memo.get(u.id) ?? memo.set(u.id, moveTargets(s, u)).get(u.id)!;
}

/** Destinations every unit of a selection can take, once riding cargo and ships left behind are set aside. */
export function groupTargets(s: GameState, units: Unit[], targetsOf = targetCache(s)): Set<string> {
  return withUnitIndex(s, () => selectionTargets(s, units, targetsOf));
}
function selectionTargets(s: GameState, units: Unit[], targetsOf: (u: Unit) => Map<string, Reach>): Set<string> {
  if (!units.length) return new Set();
  const ids = new Set(units.map((u) => u.id));
  const pool = [...units, ...s.units.filter((x) => x.loadedOn && ids.has(x.loadedOn) && def(x.type).dom === "land" && x.owner === units[0]!.owner)];
  const all = new Set<string>();
  for (const u of pool) for (const k of targetsOf(u).keys()) all.add(k);
  const out = new Set<string>();
  for (const k of all) {
    const m = moversFor(s, units, k);
    if (!m.length || !m.every((u) => targetsOf(u).has(k))) continue;
    // land units boarding together must all fit the transports there (2 infantry, or 1 infantry and 1 heavy unit each)
    const boarding = m.filter((u) => def(u.type).dom === "land" && !u.loadedOn);
    if (isSea(k) && boarding.length > 1 && !planBoarding(s, boarding, k)) continue;
    out.add(k);
  }
  // fighters moving together share deck slots, and a carrier with them may carry promises: the engine confirms (#270)
  if (touchesPromise(s, units)) for (const k of [...out]) if (!moveCheck!(s, moversFor(s, units, k).map((u) => u.id), k)) out.delete(k);
  return out;
}

/** Could this aircraft safely end its turn at `loc` (carrier slots counted)? */
export function canLand(s: GameState, u: Unit, loc: string): boolean {
  const team = unitTeam(u) as Team;
  if (hostileAt(s, loc, team).length) return false;
  if (!isSea(loc)) return regionTeam(s, loc) === team && !s.takenThisTurn?.includes(loc);
  if (!canUseDeck(u.type)) return false;
  return unitsAt(s, loc).some(
    (c) => unitTeam(c) === team && c.type === "carrier" && (cargoOf(s, c.id).some((x) => x.id === u.id) || freeSlot(s, c, "air", u.type)),
  );
}

/** Free carrier slots for aircraft at a sea zone, counting carriers of the unit's team (units in `ignore` don't occupy slots). */
export function carrierRoom(s: GameState, loc: string, team: Team, ignore: Set<string> = new Set()): number {
  return unitsAt(s, loc)
    .filter((c) => unitTeam(c) === team && c.type === "carrier")
    .reduce((n, c) => n + Math.max(0, carrierCap(s, c) - cargoOf(s, c.id).filter((x) => !ignore.has(x.id)).length), 0);
}
/**
 * Group limit: aircraft ending a move in a friendly sea zone need a free carrier slot each.
 * Returns the reason when `units` (all moving to `to`) would exceed the room, else null. Sea zones holding enemies
 * are exempt (that's an attack; survivors must find a landing by the end of the support move).
 */
export function airSeaBlock(s: GameState, units: Unit[], to: string): string | null {
  if (!isSea(to) || !units.length) return null;
  const air = units.filter((u) => def(u.type).dom === "air");
  if (!air.length) return null;
  const team = unitTeam(air[0]!) as Team;
  if (hostileAt(s, to, team).length) return null;
  if (air.some((u) => !canUseDeck(u.type))) {
    const nm0 = RULES.regions[to]?.name ?? SEA_NAMES[to] ?? to;
    return `Bombers can't land on carriers, so they can't end their move in ${nm0}.`;
  }
  // carriers sailing in the same group bring their deck space along (cargo already aboard sails with them)
  const sailing = units.filter((u) => u.type === "carrier" && u.loc !== to);
  const room = carrierRoom(s, to, team, new Set(air.map((u) => u.id)))
    + sailing.reduce((n, c) => n + Math.max(0, carrierCap(s, c) - cargoOf(s, c.id).filter((x) => !units.includes(x)).length), 0);
  if (air.length <= room) return null;
  // Support moves: fighters may fly ahead to a zone a friendly carrier can still reach; the carrier must then catch them (John, 2026-12-17).
  if (s.phase === "noncombat") {
    const moving = new Set(units.map((x) => x.id));
    const reach = s.units.filter((c) => c.type === "carrier" && unitTeam(c) === team && !c.loadedOn && c.loc !== to && !moving.has(c.id) && reachable(s, c, "noncombat").has(to));
    const catchRoom = reach.reduce((n, c) => n + Math.max(0, carrierCap(s, c) - cargoOf(s, c.id).filter((x) => !moving.has(x.id)).length), 0);
    if (air.length <= room + catchRoom) return null;
  }
  const nm = RULES.regions[to]?.name ?? SEA_NAMES[to] ?? to;
  return room === 0
    ? `No friendly carrier in ${nm} to land on, so aircraft can't end their move there.`
    : `${nm} has room for only ${room} more aircraft on its carriers, but ${air.length} are moving there.`;
}

/** True while the power still holds its own capital city. */
export const holdsCapital = (s: GameState, p: PowerId) => s.owners[CAPITALS[p]] === p;
/** Without its capital a power collects only half its income, rounded down. */
export const capitalIncome = (s: GameState, p: PowerId, gross: number) => holdsCapital(s, p) ? gross : Math.floor(gross / 2);
/** Scorched earth (R042-05): Russia's original territories pay any other holder only part of their income. */
export const isScorched = (s: GameState, id: string) => abilities(s) && RULES.regions[id]?.owner === "R" && s.owners[id] !== "R";
/** What a territory pays its holder: its income (`base`), or half of it rounded up while scorched earth applies. */
export const regionIncome = (s: GameState, id: string, base = RULES.regions[id]?.income ?? 0) =>
  isScorched(s, id) ? Math.ceil(base / RULE_NUMBERS.scorchedEarthDivisor) : base;
export const incomeOf = (s: GameState, p: PowerId) => {
  let t = 0;
  for (const id of Object.keys(RULES.regions)) if (s.owners[id] === p) t += regionIncome(s, id);
  return capitalIncome(s, p, t);
};
export const grossTeamIncome = (s: GameState, team: Team) =>
  POWERS.filter((p) => powerTeam(p) === team).reduce((a, p) => a + incomeOf(s, p), 0);
export const vpOf = (s: GameState, team: Team) => {
  let t = 0;
  for (const [id, r] of Object.entries(RULES.regions)) {
    const o = s.owners[id]!;
    if (o !== "N" && powerTeam(o) === team) t += r.vp;
  }
  return t;
};
export const FACILITY_COST = RULE_NUMBERS.facilityCost;
/** Industrial facilities by region (falls back to the ruleset's starting hubs for old saves). */
export function facilityMap(s: GameState): Record<string, { damage: number }> {
  return s.facilities ?? Object.fromEntries(Object.entries(RULES.regions).filter(([, r]) => r.hub).map(([id]) => [id, { damage: 0 }]));
}
export const hasFacility = (s: GameState, id: string) => !!facilityMap(s)[id];
export const facilityDamage = (s: GameState, id: string) => facilityMap(s)[id]?.damage ?? 0;
/** Undamaged production capacity of a facility. */
export const facilityMax = (s: GameState, hub: string) =>
  (RULES.regions[hub]?.income ?? 0) + (abilities(s) && s.owners[hub] === "A" && RULES.regions[hub]?.owner === "A" ? RULE_NUMBERS.usFacilityBonus : 0); // R042-11: original US land only
/** Capacity this turn: base minus bomb damage. */
export const hubCapacity = (s: GameState, hub: string) => Math.max(0, facilityMax(s, hub) - facilityDamage(s, hub));
/** Units the active power can deploy this turn: capacity of its held facilities (minus bomb damage). */
export const deployCapacity = (s: GameState, p: PowerId) =>
  s.heldHubs.reduce((a, h) => a + (s.owners[h] === p ? hubCapacity(s, h) : 0), 0);
/** Units still buyable: capacity minus units already waiting in the reserve (unplaced units count against it). */
export const purchaseRoom = (s: GameState, p: PowerId) => Math.max(0, deployCapacity(s, p) - s.reserve[p].length);
/**
 * Why a bought facility cannot be placed here (null = allowed). Facilities are bought in purchase and placed in deploy
 * (#226), on a land territory held since the start of the turn, with income 1 or more (R042-02), no facility and no enemy units.
 */
export function facilityBlock(s: GameState, id: string, p: PowerId): string | null {
  const r = RULES.regions[id];
  if (!r) return "Facilities go on land territories";
  if (s.owners[id] !== p) return "You must own the territory";
  // land captured this turn, or handed back this turn when its owner's capital was retaken, isn't held since the turn began
  if ((s.takenThisTurn ?? []).includes(id) || (s.gainedThisTurn ?? []).includes(id)) return "Gained this turn: place facilities on territory held since the turn began";
  if (hasFacility(s, id)) return "Already has a facility";
  if (r.income < RULE_NUMBERS.facilityMinIncome) return `Territory too poor (needs income ${RULE_NUMBERS.facilityMinIncome}+)`;
  if (hostileAt(s, id, powerTeam(p)).length) return "Enemy units are present";
  return null;
}
/** Every territory where the active power could place a facility now. */
export const buildableSites = (s: GameState, p: PowerId): string[] => Object.keys(RULES.regions).filter((id) => !facilityBlock(s, id, p));
/** Facilities bought this turn and still to place. */
export const facilitiesToPlace = (s: GameState, p: PowerId): number => s.facilityReserve?.[p] ?? 0;
/** Why the active power can't buy another facility (null = it can). One per territory that could take it. */
export function facilityBuyBlock(s: GameState, p: PowerId): string | null {
  if (s.phase !== "purchase") return "Buy facilities in the purchase phase";
  if (s.credits[p] < FACILITY_COST) return `Costs ${FACILITY_COST} credits`;
  const sites = buildableSites(s, p).length;
  if (!sites) return `No territory of yours can take a facility (income ${RULE_NUMBERS.facilityMinIncome}+, no facility, no enemy units)`;
  if (facilitiesToPlace(s, p) >= sites) return "You've bought one for every territory that can take a facility";
  return null;
}
export const unitCost = (s: GameState, p: PowerId, t: UnitType) =>
  t === "transport" && p === "B" && abilities(s) ? RULE_NUMBERS.ukTransportCost : def(t).cost;
/** US mobilisation bonus this round (Arsenal of Democracy): +1 per round after the first, up to +6. */
export const usMobilisation = (s: GameState) => {
  if (!abilities(s)) return 0;
  const t = s.toggles as { us_ramp_start?: number; us_ramp_cap?: number }; // balance what-ifs; defaults are the shipped rule
  const start = t.us_ramp_start ?? RULE_NUMBERS.usMobilisationStartRound;
  return Math.min(t.us_ramp_cap ?? RULE_NUMBERS.usMobilisationCap, Math.max(0, (s.round - (start - 1)) * RULE_NUMBERS.usMobilisationPerRound));
};
export const LEND_LEASE_CAP = RULE_NUMBERS.lendLeaseCap;
export interface LendLeaseRoute { id: "atlantic" | "arctic" | "persian" | "pacific"; name: string; to: "B" | "R"; open: boolean; why: string }
export interface LendLease { bonus: number; routes: LendLeaseRoute[]; ukAid: number; ruAid: number; aid: number }
/** Lend-Lease: which supply routes are open this round, and what the US would ship (nothing is changed). */
export function lendLeaseStatus(s: GameState): LendLease {
  const bonus = usMobilisation(s);
  // R042-10: any Axis warship in a route's zones closes it, submerged submarines included; transports never do
  const closers = new Set<string>(LEND_LEASE_CLOSERS);
  const warshipIn = (zones: readonly string[]) => s.units.some((u) => zones.includes(u.loc) && unitTeam(u) === "Axis" && closers.has(u.type));
  const spec = (id: LendLeaseRoute["id"]) => LEND_LEASE_ROUTES.find((r) => r.id === id)!;
  const route = (id: LendLeaseRoute["id"], bad: string | null): LendLeaseRoute => ({ id, name: spec(id).name, to: spec(id).to, open: !bad, why: bad ?? "open" });
  const iran = s.owners["iranian_plateau"] ?? "N";
  const routes = [
    route("atlantic", warshipIn(spec("atlantic").zones) ? "Axis warships at sea" : null),
    route("arctic", spec("arctic").closedInWinter && arcticFrozen(s) ? "frozen in winter" : warshipIn(spec("arctic").zones) ? "Axis warships in the Barents Sea" : null),
    route("persian", iran === "N" || powerTeam(iran as PowerId) !== "Allies" ? "the Allies do not hold Iran" : s.owners["caucasian_spine"] !== "R" ? "the Caucasus is lost" : null),
    route("pacific", s.owners["kamchatka"] !== "R" ? "the Russian Far East is lost" : warshipIn(spec("pacific").zones) ? "Axis warships in the Okhotsk Sea or North Pacific" : null),
  ];
  const ukOpen = routes.filter((r) => r.to === "B" && r.open).length;
  const ruOpen = routes.filter((r) => r.to === "R" && r.open).length;
  const want = ukOpen + ruOpen;
  const aid = Math.min(want, LEND_LEASE_CAP, bonus);
  const ukAid = Math.min(ukOpen, aid);
  return { bonus, routes, ukAid, ruAid: aid - ukAid, aid };
}
export const researchCost = (s: GameState, p: PowerId) => (p === "A" && abilities(s) ? RULE_NUMBERS.researchCostUS : RULE_NUMBERS.researchCost);

/** Locations with an unresolved fight this turn. */
export function pendingBattles(s: GameState): string[] {
  const team = powerTeam(s.active);
  const locs = new Set<string>();
  for (const u of s.units) {
    if (u.loadedOn && u.landPlan && u.owner === s.active) { locs.add(u.loc); continue; } // a declared landing makes its sea zone a battle
    // only the active power's units attack (RULE-ALLIED-COMBAT); an ally's units in the zone sit out
    if (u.loadedOn || u.raiding || u.owner !== s.active) continue;
    // only units that moved in (or landed) start a fight; stand-offs from the setup stay quiet
    if (u.from === u.loc && !u.unloaded) continue;
    locs.add(u.loc);
  }
  // R045-01: a sea zone the active power engaged is a battle while its units and enemy units are both still there
  for (const z of s.engaged ?? []) if (unitsNear(s, z).some((u) => u.loc === z && u.owner === s.active && (!u.loadedOn || def(u.type).dom === "air") && !u.raiding && !u.submerged)) locs.add(z);
  return [...locs].filter((l) => hostileAt(s, l, team).length > 0 && !s.battles[l]?.done);
}
/** R045-01: why a unit in an engaged zone can't move in attack moves. */
export const ENGAGED_MSG = (zone: string) => `You declared a battle in ${zone}, so your units there stay and fight it. Undo that attack order to move them.`;
/** R045-01: why the active power can't attack in sea zone `loc` where its units already are (set by combat.ts; null = it can). */
let engageCheck: ((s: GameState, loc: string) => string | null) | null = null;
export const setEngageCheck = (f: (s: GameState, loc: string) => string | null) => { engageCheck = f; };
export const inPlaceBlock = (s: GameState, loc: string): string | null => (engageCheck ? engageCheck(s, loc) : "Attacking in place isn't available.");
/** R045-01: may `u` attack the enemy units sharing its own sea zone now (a move to the zone it is in)? */
export function inPlaceAttack(s: GameState, u: Unit): boolean {
  if (s.phase !== "combat_move" || u.owner !== s.active || !isSea(u.loc) || s.engaged?.includes(u.loc)) return false;
  if (def(u.type).dom === "land" || (u.loadedOn && def(u.type).dom !== "air") || u.submerged) return false;
  return hostileAt(s, u.loc, unitTeam(u) as Team).length > 0 && !inPlaceBlock(s, u.loc);
}
export const strongestDefense = (s: GameState, loc: string) => hostileAt(s, loc, powerTeam(s.active));

/** Plain-language reason a unit cannot go to `to` right now (null when it can). Used so refusals always explain themselves. */
export function whyCantMove(s: GameState, u: Unit, to: string, group?: Unit[]): string | null {
  const grp = airSeaBlock(s, group?.length ? group : [u], to);
  if (grp && def(u.type).dom === "air" && s.phase === "noncombat") return grp;
  const nm = (id: string) => RULES.regions[id]?.name ?? SEA_NAMES[id] ?? id;
  const team = unitTeam(u) as Team;
  const d = def(u.type);
  if (u.owner !== s.active) return "That unit isn't yours to move this turn.";
  if (u.offloaded) return "This transport has already unloaded troops this turn, so it can't move again.";
  if (s.phase === "noncombat" && heldFromSupport(s, u)) return supportHoldReason(s, u);
  if (s.phase === "combat_move" && s.engaged?.includes(u.loc) && !(d.dom === "land" && u.loadedOn)) return ENGAGED_MSG(nm(u.loc));
  if (moveTargets(s, u).has(to)) {
    const boarding = isSea(to) ? (group ?? []).filter((x) => def(x.type).dom === "land" && !x.loadedOn) : [];
    return boarding.length > 1 && boarding.includes(u) && boardingStrands(s, boarding, to) ? STRANDED_MSG : null;
  }
  if (u.type === "aa_gun") return "An Anti Air Gun never moves: it guards the territory where it is bought. A Mobile Anti Air Gun can travel and go with an assault.";
  if (d.dom === "air" && s.phase === "noncombat" && s.takenThisTurn?.includes(to)) return `${nm(to)} was captured this turn, so aircraft can't land there until next turn.`;
  if (to === u.loc && s.phase === "combat_move" && isSea(to) && d.dom !== "land" && hostileAt(s, to, team).length) { const why = inPlaceBlock(s, to); if (why) return why; } // R045-01
  if (to === u.loc) return `Those units are already in ${nm(to)}. Pick a different territory, or tap it again to deselect.`;
  const r = reachable(s, u);
  if (r.has(to)) return attackMoveBlock(s, u, to) ?? (s.phase === "noncombat" && def(u.type).dom === "air" ? CARRIER_TWICE_MSG : null);
  if (s.phase !== "combat_move" && s.phase !== "noncombat") return "Units move only during the attack-move and support-move phases.";
  if (d.dom === "land" && isSea(to)) {
    if (!regionCoast(u.loc).includes(to)) return `${nm(u.loc)} doesn't border ${nm(to)}, so troops can't board there.`;
    if (u.moves < 1) return "That unit has no movement left to board.";
    if (hostileAt(s, u.loc, team).length || regionTeam(s, u.loc) !== team) return "Troops can only board from territory you hold with no enemy units in it.";
    if (!unitsAt(s, to).some((x) => unitTeam(x) === team && x.type === "transport")) return `There is no friendly transport in ${nm(to)} to board.`;
    if (hostileAt(s, to, team).length && s.phase !== "combat_move") return `An enemy ship is in ${nm(to)}. Troops can board there only during the attack-move phase, which starts the sea battle.`;
    const tt = unitsAt(s, to).filter((x) => unitTeam(x) === team && x.type === "transport" && !x.offloaded && freeSlot(s, x, "land"));
    const f = tt.find((x) => !canBoardFrom(x, u.loc));
    if (!tt.length && unitsAt(s, to).some((x) => unitTeam(x) === team && x.type === "transport" && x.offloaded)) return "Every transport there has already unloaded this turn, and a transport that has unloaded can't take on new troops.";
    if (tt.length && f) return `This transport already took troops from ${f.loadedFrom!.map(nm).join(" and ")} and has no movement left to call at another shore (each extra territory costs 1 movement).`;
    if (tt.some((x) => !freeSlot(s, x, "land", u.type))) return "A transport carries 2 infantry, or 1 infantry and 1 heavy unit (tank, artillery or anti-air gun), never two heavy units.";
    return `Every transport in ${nm(to)} is full.`;
  }
  if (d.dom === "land" && u.loadedOn) {
    if (u.landPlan) return `This landing in ${nm(u.landPlan)} is already declared; it goes ahead only if the sea battle in ${nm(u.loc)} is won. Cancel the order to change it.`;
    if (hostileAt(s, u.loc, team).length) return `Enemy ships are in ${nm(u.loc)}. Declare the landing in the attack-move phase: it goes ahead only if you win that sea battle.`;
    if (!regionCoast(to).includes(u.loc)) return `${nm(to)} doesn't border ${nm(u.loc)}, so the troops can't land there.`;
    const fy = s.units.find((x) => x.id === u.loadedOn);
    if (fy?.landedAt && fy.landedAt !== to) return `A transport unloads into only one territory per turn: this one already landed troops in ${nm(fy.landedAt)}.`;
    return `Troops can land only on territory you hold during the support move; to land on enemy or neutral ground do it in the attack-move phase.`;
  }
  if (u.type === "transport" && isSea(to) && hostileAt(s, to, team).length) return `${nm(to)} holds enemy ships; a transport can't sail into them outside the attack-move phase.`;
  if (u.moves < 1) return "That unit has no movement left this phase.";
  if (d.dom === "land" && !isSea(to) && !isSea(u.loc)) {
    const block = RULES.impassable.find((x) => (x.link[0] === u.loc && x.link[1] === to) || (x.link[1] === u.loc && x.link[0] === to));
    if (block && s.toggles.impassable_borders) return `Blocked by the ${block.name}: ${block.why}`;
    if (isClosed(to)) return `${nm(to)} is sealed terrain; no army can stop there.`;
    if (!landNeighborsAll(u.loc).includes(to)) return `No border between ${nm(u.loc)} and ${nm(to)}.`;
    const toTeam = regionTeam(s, to);
    if (s.phase === "noncombat" && toTeam !== team) {
      if (toTeam === "N") return `${nm(to)} is neutral. Entering neutral territory is an attack: do it in the attack-move phase${s.toggles.neutral_penalty ? " (the neutral attack penalty applies)" : ""}.`;
      return `${nm(to)} is enemy territory. Entering it is an attack: do it in the attack-move phase.`;
    }
  }
  if (d.dom === "air") {
    const kind = u.type.replace(/_/g, " ");
    const dist = airDistance(s, u, to);
    if (dist !== null && dist > u.moves) return `${nm(to)} is ${dist} moves away for this ${kind}, which has ${u.moves} left this phase.`;
    if (dist !== null && s.phase === "noncombat") { // within range, but no landing there
      if (isClosed(to)) return `${nm(to)} is sealed terrain: aircraft can fly over it but not land there.`;
      if (hostileAt(s, to, team).length) return `Enemy units hold ${nm(to)}, so the ${kind} can't land there.`;
      if (!isSea(to) && regionTeam(s, to) !== team) return `${nm(to)} is ${regionTeam(s, to) === "N" ? "neutral" : "enemy"} territory, so the ${kind} can't land there in the support move.`;
      if (isSea(to)) return `No friendly carrier with deck space is in ${nm(to)} or can sail there, so the ${kind} can't land there.`;
    }
  }
  if (d.dom === "sea" && isSea(to) && !u.loadedOn) {
    const kind = u.type.replace(/_/g, " ");
    if (ICE_ZONES.has(to) && arcticFrozen(s)) return `${nm(to)} is frozen until spring: ships can sail out of the Arctic but not into it.`;
    if (s.phase !== "combat_move" && hostileAt(s, to, team).length) return `Enemy ships hold ${nm(to)}; warships can enter it only in the attack-move phase.`;
    // a closed canal that would have put it in range
    const canal = RULES.canals.find((c) => !canalOpenFor(s, c, team) && (seaDistances(s, u.loc, team, c.id).get(to) ?? Infinity) <= u.moves);
    if (canal) return `The way to ${nm(to)} goes through the ${canal.name}, which is ${s.toggles[canal.toggle] === false ? "off in this game" : `open only to the side holding ${nm(canal.requires_owner_of)}`}.`;
    const from = seaDistances(s, u.loc, team), dist = from.get(to);
    if (dist !== undefined && dist > u.moves) return `${nm(to)} is ${dist} moves away for this ${kind}, which has ${u.moves} left this phase.`;
    if (dist !== undefined) {
      // in range, so enemy ships on the way stop it: name the zones that sit on a route within range (sea passage: only
      // transports, or fewer than 3 submarines, don't bar the way)
      const block = [...from.keys()].filter((z) => z !== u.loc && z !== to && blocksPassage(s, z, team) && from.get(z)! + (seaDistances(s, z, team).get(to) ?? Infinity) <= u.moves);
      if (block.length) return `The way to ${nm(to)} is blocked by enemy ships in ${block.map(nm).join(" and ")}: ships can sail through a zone that holds only enemy transports or fewer than ${RULE_NUMBERS.seaPassageSubBlock} submarines, but not past enemy warships.`;
    }
  }
  return `${nm(to)} is out of reach for that unit this phase (distance, closed borders, or blocked terrain).`;
}

/** Fewest sea moves from `from` to every sea zone for a ship of `team`, ignoring movement left and enemy ships (the
 * same edges as the sea search in `reachable`: ice and canals apply; `openCanal` counts that canal as open). Only used
 * to word refusals. */
function seaDistances(s: GameState, from: string, team: Team, openCanal?: string): Map<string, number> {
  const seen = new Map<string, number>([[from, 0]]);
  const queue = [from];
  while (queue.length) {
    const loc = queue.shift()!, c = seen.get(loc)!;
    const ns = seaEdges(s, loc, team);
    const extra = openCanal ? RULES.canals.find((k) => k.id === openCanal) : undefined;
    if (extra) { const [a, b] = extra.link; if (loc === a) ns.push(b); else if (loc === b) ns.push(a); }
    for (const n of ns) if (!seen.has(n)) { seen.set(n, c + 1); queue.push(n); }
  }
  return seen;
}

/** Fewest moves for aircraft `u` to fly to `to`, ignoring its movement left and where it could land (the same steps as
 * the air search in `reachable`, overflying sealed terrain). Only used to word refusals; null when there is no route. */
function airDistance(s: GameState, u: Unit, to: string): number | null {
  const team = unitTeam(u) as Team;
  const seen = new Map<string, number>([[u.loc, 0]]);
  const queue: string[] = [u.loc];
  while (queue.length) {
    const loc = queue.shift()!, c = seen.get(loc)!;
    if (loc === to) return c;
    const ns = isSea(loc) ? [...seaEdges(s, loc, team, true), ...coastRegions(loc)] : [...landNeighborsAll(loc), ...regionCoast(loc)];
    for (const n of ns) if (!seen.has(n)) { seen.set(n, c + 1); queue.push(n); }
  }
  return null;
}

/** Held facilities with capacity left that border sea zone `sea` (where a purchased ship could be placed). */
export function hubsBesideSea(s: GameState, sea: string): string[] {
  return s.heldHubs.filter((h) => s.owners[h] === s.active && regionCoast(h).includes(sea) && (s.deployed[h] ?? 0) < hubCapacity(s, h));
}

export interface DeploySeaOption { id: string; name: string; ok: boolean; reason: string | null }
export interface DeployOption {
  hub: string; name: string; left: number; of: number;
  ok: boolean; reason: string | null;
  /** Ships only: the sea zones beside the facility. Empty for land units. */
  seas: DeploySeaOption[];
}
/**
 * Every facility the active power owns, as a possible place to put a purchased `unit`, with the reason it is
 * unavailable when it is. Mirrors the checks in the deploy action (held since turn start, capacity, a sea zone
 * beside the facility, no enemy ships) so UIs can list choices instead of making the player hunt on the map.
 */
export function deployOptions(s: GameState, unit: UnitType): DeployOption[] {
  const p = s.active, team = powerTeam(p), ship = def(unit).dom === "sea";
  const nm = (id: string) => RULES.regions[id]?.name ?? SEA_NAMES[id] ?? id;
  const out: DeployOption[] = [];
  for (const hub of Object.keys(facilityMap(s))) {
    if (s.owners[hub] !== p) continue;
    const of = hubCapacity(s, hub), left = Math.max(0, of - (s.deployed[hub] ?? 0));
    const air = def(unit).dom === "air";
    const seas: DeploySeaOption[] = ship ? regionCoast(hub).map((id) => {
      const blocked = hostileAt(s, id, team).length > 0, frozen = !blocked && !!shipZoneBlock(s, p, id);
      return { id, name: nm(id), ok: !blocked && !frozen, reason: blocked ? "Enemy ships" : frozen ? "Frozen: only Russia places ships here in winter" : null };
    }) : air && canUseDeck(unit) ? regionCoast(hub).filter((id) => unitsAt(s, id).some((c) => c.type === "carrier" && unitTeam(c) === team)).map((id) => {
      // aircraft: only zones with one of our carriers; deck space counts carriers placed this turn
      const blocked = hostileAt(s, id, team).length > 0, room = carrierRoom(s, id, team);
      const why = blocked ? "Enemy ships" : room === 0 ? "Carrier deck full" : null;
      return { id, name: nm(id), ok: !why, reason: why };
    }) : [];
    let reason: string | null = null;
    if ((s.newFacilities ?? []).includes(hub)) reason = "New facility: produces from next turn";
    else if (!s.heldHubs.includes(hub)) reason = "Taken this turn, usable next turn";
    else if (of === 0) reason = "Too damaged to produce";
    else if (left === 0) reason = "At capacity this turn";
    else if (ship && !seas.length) reason = "Landlocked, ships need a coast";
    else if (ship && !seas.some((z) => z.ok)) reason = seas.some((z) => z.reason === "Enemy ships") ? "Enemy ships block every sea zone beside it" : "Every sea zone beside it is frozen";
    out.push({ hub, name: nm(hub), left, of, ok: !reason, reason, seas });
  }
  return out.sort((a, b) => Number(b.ok) - Number(a.ok) || a.name.localeCompare(b.name));
}

/** Fighters ending the support move at sea with no carrier deck yet (they were sent ahead of a carrier). Each must be caught by a carrier before Finish, or it is lost. */
export function uncaughtAir(s: GameState, owner: PowerId = s.active): { unit: Unit; carriers: Unit[] }[] {
  if (s.phase !== "noncombat") return [];
  const team = powerTeam(owner);
  const out: { unit: Unit; carriers: Unit[] }[] = [];
  const room = new Map<string, number>();
  const cvs = s.units.filter((c) => c.type === "carrier" && unitTeam(c) === team);
  for (const c of cvs) room.set(c.id, Math.max(0, carrierCap(s, c) - cargoOf(s, c.id).length));
  for (const u of s.units) {
    if (u.owner !== owner || def(u.type).dom !== "air" || !isSea(u.loc) || u.loadedOn) continue;
    const here = cvs.filter((c) => c.loc === u.loc && (room.get(c.id) ?? 0) > 0);
    if (here.length) { const c = here[0]!; room.set(c.id, room.get(c.id)! - 1); continue; } // a carrier is already there; it will take them on
    out.push({ unit: u, carriers: cvs.filter((c) => !c.loadedOn && (room.get(c.id) ?? 0) > 0 && reachable(s, c, "noncombat").has(u.loc)) });
  }
  return out;
}

export interface SupportEndAir {
  /** Fighters waiting at sea that a carrier can still catch, each with the carriers that may (as the move check counts
   *  them). While there are any, support moves can't end (ruling 12, #270). `toLand`: it could fly to land instead. */
  mustCatch: { unit: Unit; carriers: Unit[]; toLand: boolean }[];
  /** How many of them the carriers can catch together (all of mustCatch). */
  catchable: number;
  /** Carrier moves that catch them: carrier -> the sea zone it should sail to. Each is one the move check accepts. */
  catchMoves: { carrier: Unit; zone: string }[];
  /** Aircraft lost if support moves ended now, and that no carrier move can save: the warning before ending. */
  lost: Unit[];
}
/**
 * R042-16 with rulings 12 and 13 (#270): what stands between the active power and the end of its support moves, for its
 * aircraft. Built from the same deck plan the move check uses (deckNeeds/deckPlan): a fighter at sea that relies on a deck
 * must be caught while the plan has a carrier for it; one that could fly to land must fly there or be caught by a carrier
 * the plan leaves free for its zone. Once no carrier can catch any more (one promised to fighters in two zones), support
 * moves may end, and the fighters left without a landing are lost. The end of support moves and every platform's
 * unlanded-aircraft prompt read this.
 */
export function supportEndAir(s: GameState): SupportEndAir {
  if (s.phase !== "noncombat") return { mustCatch: [], catchable: 0, catchMoves: [], lost: [] };
  return withUnitIndex(s, () => {
    const needs = deckNeeds(s), plan = deckPlan(s, needs), need = new Set(needs.map((n) => n.id));
    const zone = new Map<string, string>(), used = new Map<string, number>();
    for (const o of plan.values()) { used.set(o.c, (used.get(o.c) ?? 0) + 1); if (o.z !== "*") zone.set(o.c, o.z); }
    const ids = new Set(needs.map((n) => n.id));
    const room = (c: Unit) => carrierCap(s, c) - cargoOf(s, c.id).filter((x) => !ids.has(x.id)).length - (used.get(c.id) ?? 0);
    const own = s.units.filter((c) => c.type === "carrier" && c.owner === s.active && !c.loadedOn);
    const mustCatch: SupportEndAir["mustCatch"] = [];
    const unlanded = unlandedAir(s);
    for (const u of unlanded) {
      if (!isSea(u.loc) || !canUseDeck(u.type) || u.owner !== s.active) continue;
      const o = plan.get(u.id);
      if (o && o.z !== "*") { mustCatch.push({ unit: u, carriers: [unitById(s, o.c)!], toLand: false }); continue; }
      if (need.has(u.id) || landingWithin(s, u, u.loc, u.moves) !== "land") continue; // no deck left for it: lost
      // it can fly to land; a carrier the plan leaves free for this zone may catch it instead (ruling 12)
      const cands = own.filter((c) => c.loc !== u.loc && (zone.get(c.id) ?? u.loc) === u.loc && room(c) > 0 && reachable(s, c, "noncombat").has(u.loc));
      if (!cands.length) continue;
      const c = cands[0]!;
      used.set(c.id, (used.get(c.id) ?? 0) + 1); zone.set(c.id, u.loc);
      mustCatch.push({ unit: u, carriers: cands, toLand: true });
    }
    // never demand a move the engine refuses (#308): a catch the move check won't take is no catch, so that fighter is
    // lost and support moves may end. A carrier already in the zone needs no move; the fighter flies to it.
    const ok = new Map<string, boolean>();
    const can = (c: Unit, x: { unit: Unit }, z: string) => {
      const [ids, k] = c.loc === z ? [[x.unit.id], `${x.unit.id}>${z}`] : [[c.id], `${c.id}>${z}`];
      if (!moveCheck) return true;
      return ok.get(k) ?? ok.set(k, moveCheck(s, ids, z)).get(k)!;
    };
    for (let i = mustCatch.length - 1; i >= 0; i--) {
      const x = mustCatch[i]!;
      x.carriers = x.carriers.filter((c) => can(c, x, x.toLand ? x.unit.loc : zone.get(c.id) ?? x.unit.loc));
      if (!x.carriers.length) mustCatch.splice(i, 1);
    }
    const moves = new Map<string, string>();
    for (const x of mustCatch) { const c = x.carriers[0]!; if (!moves.has(c.id)) moves.set(c.id, zone.get(c.id) ?? x.unit.loc); }
    const held = new Set(mustCatch.map((x) => x.unit.id));
    return {
      mustCatch, catchable: mustCatch.length,
      catchMoves: [...moves].map(([c, z]) => ({ carrier: unitById(s, c)!, zone: z })).filter((m) => m.carrier.loc !== m.zone),
      lost: unlanded.filter((u) => !held.has(u.id)),
    };
  });
}
/** Why support moves can't end yet for the power's aircraft (null = they may; supportEndAir().lost are then lost). */
export function supportEndBlock(s: GameState): string | null {
  const a = supportEndAir(s);
  if (!a.mustCatch.length) return null;
  const parts = a.mustCatch.map((x) => {
    const by = `the carrier in ${[...new Set(x.carriers.map((c) => placeName(c.loc)))].join(" or ")}`;
    return x.toLand ? `fly the fighter in ${placeName(x.unit.loc)} to land, or catch it with ${by}` : `catch the fighter in ${placeName(x.unit.loc)} with ${by}`;
  });
  const lostAtSea = a.lost.filter((u) => isSea(u.loc)).length;
  const rest = lostAtSea ? ` No carrier can reach ${lostAtSea === 1 ? "one more fighter" : `${lostAtSea} more fighters`} at sea, which will be lost.` : "";
  return `${a.mustCatch.length === 1 ? "A fighter waits" : `${a.mustCatch.length} fighters wait`} for a carrier: ${parts.join("; ")}. A carrier must sail there before support moves end.${rest}`;
}

const placeName = (id: string) => RULES.regions[id]?.name ?? SEA_NAMES[id] ?? id;
/** Why power `p` can't place a ship in sea zone `sea` now (null = it can): enemy ships there, or winter ice (R042-13). */
export function shipZoneBlock(s: GameState, p: PowerId, sea: string): string | null {
  if (hostileAt(s, sea, powerTeam(p)).length) return `Enemy ships in ${placeName(sea)} block that sea zone`;
  // only Russia, which plays last in the round, may put ships into the frozen Arctic: the ice breaks before anyone else moves
  if (ICE_ZONES.has(sea) && arcticFrozen(s) && p !== "R") return `${placeName(sea)} is frozen: in winter only Russia, which plays last, may place ships there`;
  return null;
}
/** The carrier a fighter deployed into sea zone `sea` would land on: the power's own first, then an ally's. */
export function deployDeck(s: GameState, p: PowerId, sea: string, unit: UnitType): Unit | undefined {
  const cvs = unitsAt(s, sea).filter((c) => c.type === "carrier" && freeSlot(s, c, "air", unit));
  return cvs.find((c) => c.owner === p) ?? cvs.find((c) => unitTeam(c) === powerTeam(p));
}
/**
 * Why the active power can't deploy a `unit` from its reserve at facility `at` (and, for a ship or a fighter going onto a
 * carrier, into sea zone `sea`) right now. null = it can. The deploy action and the end-of-deploy check both use this.
 */
export function deployBlock(s: GameState, unit: UnitType, at: string, sea?: string): string | null {
  const p = s.active, d = def(unit);
  if (!s.heldHubs.includes(at) || s.owners[at] !== p) return "Units deploy only at industrial facilities you have held since your turn began";
  if ((s.deployed[at] ?? 0) >= hubCapacity(s, at)) return hubCapacity(s, at) === 0 ? "That facility is too damaged to produce" : "That facility is at capacity this turn";
  if (d.dom === "sea") {
    if (!sea) return `Pick a sea zone beside ${placeName(at)} for the ${unit}`;
    if (!regionCoast(at).includes(sea)) return `${placeName(sea)} doesn't border ${placeName(at)}. Ships deploy to a sea zone beside the facility (${regionCoast(at).map(placeName).join(", ") || "none: it is landlocked"}).`;
    return shipZoneBlock(s, p, sea);
  }
  if (d.dom === "air" && sea) {
    if (!canUseDeck(unit)) return "Bombers can't be placed on carriers; deploy them on land. Only fighters use carrier decks.";
    // Fighters may go straight onto a carrier with free deck space in a sea zone beside the facility,
    // including a carrier deployed this turn (John, 2026-12-16).
    if (!regionCoast(at).includes(sea)) return `${placeName(sea)} doesn't border ${placeName(at)}. Aircraft can be placed on carriers only in a sea zone beside the facility.`;
    if (hostileAt(s, sea, powerTeam(p)).length) return `Enemy ships in ${placeName(sea)} block that sea zone`;
    if (!deployDeck(s, p, sea, unit)) return `No friendly carrier with free deck space in ${placeName(sea)}`;
  }
  return null;
}
/** Can the active power still legally place a `unit` anywhere this deploy phase? (R042-03: deploy can't end while one can.) */
export function canDeploy(s: GameState, unit: UnitType): boolean {
  return s.heldHubs.some((h) => (def(unit).dom === "sea" ? regionCoast(h).some((z) => !deployBlock(s, unit, h, z)) : !deployBlock(s, unit, h)));
}
/** Unit types in the active power's reserve that can still be placed (deploy can't end while there are any, R042-03). */
export const placeableReserve = (s: GameState): UnitType[] => [...new Set(s.reserve[s.active])].filter((t) => canDeploy(s, t));

/** Sea zones a ship of `team` at `loc` can sail to in one step: canals that team controls included, frozen zones left out
 * (the same steps as the sea search in `reachable`). */
export const shipSteps = (s: GameState, loc: string, team: Team): string[] => seaEdges(s, loc, team);
/** Where aircraft at `loc` can fly in one step (the same steps as the air search in `reachable`). */
export function airSteps(s: GameState, loc: string, team: Team): string[] {
  return isSea(loc) ? [...seaEdges(s, loc, team, true), ...coastRegions(loc)] : [...landNeighborsAll(loc), ...regionCoast(loc)];
}

// ---- Queries the web, iOS and Android panels read for the 0.4.2 rules (additions only; the rules above are unchanged) ----

/**
 * R042-15 (with John's ruling 9, #270): a unit that took part in a battle or moved in attack moves this turn has no
 * support moves. Aircraft are the exception: they may still fly to a safe landing, unless they already sit on one (or
 * landed in a retreat, which leaves them no movement). An aircraft that took part in a battle without moving and sits on a
 * safe landing stays put as well (ruling 15). Troops aboard a transport that fought, and that didn't sail
 * themselves, may still unload (ruling 2); troops that sailed in attack moves and couldn't land stay aboard.
 */
export function heldFromSupport(s: GameState, u: Unit): boolean {
  // ruling 15: an aircraft that took part in a battle stays put on a safe landing too, even if it didn't move to get there
  // (a deck fighter in a zone its side attacked)
  if (def(u.type).dom === "air") return (!!u.attackMoved || !!u.fought) && (u.loadedOn ? !!s.units.find((c) => c.id === u.loadedOn) : canLand(s, u, u.loc));
  return !!u.fought || !!u.attackMoved;
}
/** Why `u` can't move in the support moves (when heldFromSupport). */
export function supportHoldReason(s: GameState, u: Unit): string {
  if (def(u.type).dom === "air") return `This aircraft ${u.attackMoved ? "moved in the attack moves" : "took part in a battle"} and already sits on a safe landing, so it can't move again this turn.`;
  if (u.fought) return "This unit took part in a battle this turn, so it can't move in the support moves.";
  if (u.loadedOn) return "These troops sailed in the attack moves and couldn't land, so they stay aboard for the rest of the turn.";
  return "This unit moved in the attack moves, so it can't move again in the support moves.";
}
/** A unit that sits out the support moves now (R042-15). */
export const sitsOutSupport = (s: GameState, u: Unit) => s.phase === "noncombat" && heldFromSupport(s, u);
/**
 * Can the active power pick this unit to move now? Its own, with movement left (troops aboard a transport may always
 * unload), and not held by a battle this turn (R042-15). Fighters on a carrier count: they move on their own (R042-17).
 * The territory card's movable rows and Select all use this on every platform.
 */
export function canMoveNow(s: GameState, u: Unit): boolean {
  if (u.owner !== s.active || sitsOutSupport(s, u)) return false;
  return u.moves > 0 || (!!u.loadedOn && def(u.type).dom === "land");
}

/** R042-04: what moving into `to` now would cost the active power in credits (the neutral penalty), or 0. Same test as neutralEntryBlock. */
export function neutralEntryCost(s: GameState, to: string): number {
  if (s.phase !== "combat_move" || isSea(to) || !s.toggles.neutral_penalty || s.owners[to] !== "N") return 0;
  if (s.neutralPaid.includes(to) || !hostileAt(s, to, powerTeam(s.active)).length) return 0;
  return RULE_NUMBERS.neutralPenalty;
}
/** The move preview's notice for a neutral entry that costs credits (null when it costs nothing). Web, iOS and Android. */
export function neutralCostNote(s: GameState, to: string): string | null {
  const cost = neutralEntryCost(s, to);
  if (!cost) return null;
  return `Attacking neutral ${RULES.regions[to]?.name ?? to} costs ${cost} credits, paid from your treasury as your units go in (you have ${s.credits[s.active]}). Neighbouring neutrals reinforce.`;
}

/**
 * R042-04: the attack forecast's warning for neutral `to`, asked before the units go in (the plan card's odds). Attacking
 * an occupied neutral reinforces each neighbouring neutral not yet attacked this turn, so if the attacker goes into one
 * of `to`'s neutral neighbours first, `to` gains infantry the odds don't count. Null when nothing can change them.
 */
export function neutralOddsNote(s: GameState, to: string): string | null {
  if (!neutralEntryCost(s, to)) return null;
  const team = powerTeam(s.active);
  const near = walkNeighbors(s, to).filter((n) => n !== to && s.owners[n] === "N" && !s.neutralPaid.includes(n) && hostileAt(s, n, team).length && walkNeighbors(s, n).includes(to));
  if (!near.length) return null;
  // John's default (#270): warn only about a neighbour the attacker could still go into this turn (land units, aircraft or
  // troops aboard a transport that can reach it now)
  const next = withUnitIndex(s, () => {
    const movers = s.units.filter((u) => u.owner === s.active && def(u.type).dom !== "sea" && (u.moves > 0 || !!u.loadedOn) && !u.landPlan);
    const targets = targetCache(s);
    return near.filter((n) => movers.some((u) => targets(u).has(n)));
  });
  if (!next.length) return null;
  const names = next.map((n) => RULES.regions[n]?.name ?? n), list = names.length > 1 ? `${names.slice(0, -1).join(", ")} or ${names[names.length - 1]}` : names[0];
  const k = RULE_NUMBERS.neutralReinforcement;
  return `These odds hold only if you attack ${RULES.regions[to]?.name ?? to} before ${list}: attacking ${next.length > 1 ? "any of them" : "it"} first adds ${k} infantry here.`;
}

/**
 * Aircraft that must be somewhere safe when power `p` ends its support move: its own, plus an ally's fighter left at sea
 * by a carrier sunk this turn (the end of the support move in engine.ts crashes those too).
 */
export function mustLandBy(s: GameState, u: Unit, p: PowerId): boolean {
  // only the power's own aircraft: an ally's fighter left adrift had its rescue move after combat (R042-16) and is
  // otherwise landed on its own turn (engine.ts, end of support moves)
  return def(u.type).dom === "air" && u.owner === p;
}
/** Aircraft that would be lost if power `p` ended its support move now (no friendly land or carrier deck under them). */
export function unlandedAir(s: GameState, p: PowerId = s.active): Unit[] {
  return s.units.filter((u) => mustLandBy(s, u, p) && !(u.loadedOn ? !!unitById(s, u.loadedOn) : canLand(s, u, u.loc)));
}

/**
 * R042-03: why the active power can't end its deploy phase yet: bought units that can still be placed, and where.
 * null = deploy may end (anything left in reserve then has nowhere to go and is forfeit). Same test as the deploy end.
 */
export function deployEndBlock(s: GameState): string | null {
  if (s.phase !== "deploy") return null;
  const left = placeableReserve(s);
  if (!left.length) return null;
  const parts = left.map((t) => {
    const n = s.reserve[s.active].filter((x) => x === t).length;
    const where = deployOptions(s, t).filter((o) => o.ok).map((o) => o.name);
    return `${t.replace(/_/g, " ")}${n > 1 ? ` x${n}` : ""}${where.length ? ` (at ${where.join(" or ")})` : ""}`;
  });
  return `Place every unit that can still be deployed first: ${parts.join("; ")}.`;
}
/** Bought units with nowhere legal to deploy: ending the deploy phase now forfeits them, cost not refunded. */
export const forfeitReserve = (s: GameState): UnitType[] => (s.phase === "deploy" && !placeableReserve(s).length ? [...s.reserve[s.active]] : []);
