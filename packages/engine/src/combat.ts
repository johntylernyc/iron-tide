import { recordLuck } from "./luck";
import { recordProfit } from "./profit";
import { recordWarRound } from "./war";
import { RULES, SEA_NAMES, landNeighbors, seaNeighbors, isSea, teamOf } from "./data";
import { regionCoast } from "./data";
import { roll } from "./rng";
import { revealTech } from "./reveal";
import { isIcedIn, isIceTrapped, ICE_ZONES, ICE_AIR_BONUS, arcticFrozen, pendingBattles, setEngageCheck, seasonOf, def, has, abilities, hostileAt, powerTeam, unitTeam, unitById, cargoOf, hasFacility, walkNeighbors, reachable, canUseDeck, carrierCap, canLand, shipSteps, airSteps } from "./query";
import { knownTech } from "./reveal";
const AIR_TYPES = new Set<string>(["fighter", "bomber"]);
import { RULE_NUMBERS } from "./ruleConstants";
import type { UnitType, CasualtyPolicy, Casualty, DieRoll, GameState, PowerId, PreEvent, RoundDetail, Team, Unit, UnitSnap } from "./types";

export function removeUnit(s: GameState, id: string) {
  const dead = new Set<string>([id]);
  for (const u of s.units) if (u.loadedOn && dead.has(u.loadedOn)) dead.add(u.id);
  s.units = s.units.filter((u) => !dead.has(u.id));
}

const isShipFight = (loc: string) => RULES.seaZones.includes(loc);
/** A Mobile gun fires at most this many dice per battle (still one die per aircraft). */
export const MOBILE_FLAK_DICE = RULE_NUMBERS.mobileAaMaxDice;
export const isAAType = (t: string) => t === "aa_gun" || t === "mobile_aa_gun";
export const isArmed = (u: Unit) => def(u.type).atk > 0 || isAAType(u.type) || u.type === "carrier";
/** The gun a side fires (one volley per region): a fixed Anti Air Gun beats a Mobile one. */
export const bestGun = (us: Unit[]) => us.find((u) => u.type === "aa_gun") ?? us.find((u) => u.type === "mobile_aa_gun");
/** Hit-on number for a gun: the fixed or the mobile gun's number, raised by Radar (RULE-AA-FIRE, RULE-TECH-RADAR). */
export const flakNeed = (s: GameState, gun: Unit) => (gun.type === "aa_gun" ? RULE_NUMBERS.aaGunHitOn : RULE_NUMBERS.mobileAaHitOn) + (gun.owner !== "N" && has(s, gun.owner as PowerId, "radar") ? RULE_NUMBERS.techBonus : 0);

/**
 * What a bombing raid on `loc` meets, as `viewer` (the raiding power) knows it: the gun that fires (fixed before mobile),
 * the number it hits raiders on (Radar counted only once the viewer has seen it in use, RULE-RESEARCH) and its dice cap
 * (null: one die at every raider). null when no gun defends the facility. One source for the web and native raid panels.
 */
export function raidFlak(s: GameState, loc: string, viewer: PowerId = s.active): { gun: UnitType; need: number; dice: number | null } | null {
  const gun = bestGun(hostileAt(s, loc, powerTeam(viewer)));
  if (!gun) return null;
  const radar = gun.owner !== "N" && knownTech(s, gun.owner as PowerId, viewer).known.includes("radar") || (gun.owner === viewer && has(s, viewer, "radar"));
  const need = (gun.type === "aa_gun" ? RULE_NUMBERS.aaGunHitOn : RULE_NUMBERS.mobileAaHitOn) + (radar ? RULE_NUMBERS.techBonus : 0);
  return { gun: gun.type, need, dice: gun.type === "mobile_aa_gun" ? MOBILE_FLAK_DICE : null };
}

/** The raid panel's anti-air line (web, iOS, Android), from raidFlak: e.g. "1 anti-air gun defends it. It fires at each
 * raider: a raider is shot down on a 1–4, before it bombs." Empty-handed facilities read as safe. */
export function raidFlakText(s: GameState, loc: string, viewer: PowerId = s.active): string {
  const f = raidFlak(s, loc, viewer);
  if (!f) return "No anti-air guns there: the raid is safe from flak.";
  const guns = hostileAt(s, loc, powerTeam(viewer)).filter((u) => isAAType(u.type)).length;
  const fires = f.dice === null ? "It fires at each raider" : `Only the mobile gun fires, at up to ${f.dice} raiders this turn`;
  return `${guns} anti-air gun${guns > 1 ? "s defend" : " defends"} it. ${fires}: a raider is shot down on a 1–${f.need}, before it bombs.`;
}

/** Russian Winter: Russian defenders in a Russian-held territory hit this much higher during winter rounds (national abilities on). */
export const RUSSIAN_WINTER_BONUS = RULE_NUMBERS.russianWinterBonus;

/** A unit's hit number this round. `quiet`: a look ahead (the battle screen) that must reveal no secret research (RULE-RESEARCH). */
function statFor(s: GameState, u: Unit, attacking: boolean, ctx: { loc: string; round: number; enemies: Unit[]; pairBoost: boolean; quiet?: boolean }): number {
  const reveal = (...a: Parameters<typeof revealTech>) => { if (!ctx.quiet) revealTech(...a); };
  const B = RULE_NUMBERS.techBonus;
  const d = def(u.type);
  const owner = u.owner as PowerId;
  if (attacking && isIcedIn(s, u) && !isIceTrapped(s, u)) return 0; // iced-in ships cannot attack unless trapped (they still defend)
  let v = attacking ? d.atk : d.def_;
  if (attacking) {
    const atkValue = (heavy: boolean) => {
      let a = d.atk + (heavy ? B : 0);
      if (u.type === "tank" && abilities(s) && owner === "G" && ctx.round === 0 && s.owners[u.from] === "G") a = Math.max(a, RULE_NUMBERS.blitzkriegAttack);
      if (u.type === "fighter" && abilities(s) && owner === "J" && isShipFight(ctx.loc)) a += RULE_NUMBERS.japanFighterSeaBonus; // R042-08
      if (ctx.pairBoost) a += RULE_NUMBERS.artillerySupport;
      if (d.dom === "air" && ICE_ZONES.has(ctx.loc) && arcticFrozen(s)) a += ICE_AIR_BONUS; // sitting ducks in the ice
      return Math.min(a, RULE_NUMBERS.hitCap);
    };
    const heavy = u.type === "tank" && has(s, owner, "heavy_tanks");
    v = atkValue(heavy);
    // RULE-TECH-HEAVY-TANKS is revealed only when the armour raises the final hit number (not in Blitzkrieg's first round,
    // where the tank already attacks higher, nor at the hit cap)
    if (heavy && v > atkValue(false)) reveal(s, owner, "heavy_tanks", "tanks attacked with heavier armour", ctx.loc);
  } else if (u.type === "infantry" && has(s, owner, "fortified_hubs") && hasFacility(s, ctx.loc)) { v += B; reveal(s, owner, "fortified_hubs", "defenders dug in at a facility", ctx.loc); }
  if (!attacking && d.def_ > 0 && owner === "R" && abilities(s) && !isShipFight(ctx.loc) && s.owners[ctx.loc] === "R" && seasonOf(s.round).winter && !(s.toggles as { no_russian_winter?: boolean }).no_russian_winter) v += RUSSIAN_WINTER_BONUS; // no_russian_winter: balance what-if
  if (u.type === "destroyer" && has(s, owner, "sonar") && ctx.enemies.some((e) => e.type === "submarine")) { v += B; reveal(s, owner, "sonar", "destroyers hunted submarines", ctx.loc); }
  return Math.min(v, RULE_NUMBERS.hitCap);
}

/** Transports are always the last units lost in a sea battle (never sea fodder), whatever any loss order says. */
const tLast = (u: Unit) => (u.type === "transport" ? 1 : 0);
const makeOrder = (kind: "cheap" | "costly", keep?: string, sea = false) => (a: Unit, b: Unit) => {
  if (keep) { if (a.id === keep) return 1; if (b.id === keep) return -1; }
  if (sea && tLast(a) !== tLast(b)) return tLast(a) - tLast(b);
  const ua = isArmed(a) ? 0 : 1, ub = isArmed(b) ? 0 : 1;
  if (ua !== ub) return ua - ub;
  const da = a.dmg > 0 ? 0 : 1, db = b.dmg > 0 ? 0 : 1;
  if (da !== db) return da - db;
  const d = def(a.type).cost - def(b.type).cost;
  return kind === "cheap" ? d : -d;
};
/** The attacker's land unit that should die last (cheapest land unit), if the policy asks for it. */
const keeper = (p: CasualtyPolicy, atk: Unit[]) => (p.attLandLast ? atk.filter((u) => def(u.type).dom === "land" && !isAAType(u.type)).sort((a, b) => def(a.type).cost - def(b.type).cost)[0]?.id : undefined);
/** Default loss order (first to die first): unarmed units, then by cost per the policy. */
export function defaultLossOrder(policy: CasualtyPolicy | undefined): UnitType[] {
  const types = Object.keys(RULES.units) as UnitType[];
  const armed = (t: UnitType) => (def(t).atk > 0 || isAAType(t) || t === "carrier" ? 1 : 0);
  const dir = policy?.attOrder === "costly" ? -1 : 1;
  return types.sort((a, b) => (a === "transport" ? 1 : 0) - (b === "transport" ? 1 : 0) || armed(a) - armed(b) || dir * (def(a).cost - def(b).cost));
}
/** Complete a (possibly partial) chosen order with every unit type so each has a rank. */
export function effectiveLossOrder(s: GameState, loc: string, from: string): UnitType[] {
  const chosen: UnitType[] = (s.lossOrders?.[loc]?.[from] ?? []).filter((t) => t !== "transport");
  const rest = defaultLossOrder(s.policy).filter((t) => !chosen.includes(t));
  return [...chosen, ...rest]; // defaultLossOrder keeps transports last
}
/** An attacking army = the units that came into `loc` from the same origin (units already there form their own). */
export function armiesAt(s: GameState, loc: string): { from: string; units: Unit[]; order: UnitType[]; chosen: boolean }[] {
  const by = new Map<string, Unit[]>();
  for (const u of battleSides(s, loc).atk) (by.get(u.from) ?? by.set(u.from, []).get(u.from)!).push(u);
  return [...by.entries()].map(([from, units]) => ({ from, units, order: effectiveLossOrder(s, loc, from), chosen: !!s.lossOrders?.[loc]?.[from] }))
    .sort((a, b) => b.units.length - a.units.length || a.from.localeCompare(b.from));
}
/**
 * Casualty picker for the attacker (RULE-CASUALTIES). Armies that lose by the same order (the default cheapest-first, or
 * one the attacker set the same for several) are one pool: their losses follow that order across the whole pool, so a
 * cruiser never goes down before a destroyer just because they sailed in from different zones (#299). Only armies with
 * different orders share the hits: the next hit goes to the pool that has absorbed the fewest hits relative to its size;
 * ties go to the larger pool, then to the pool whose next loss is the cheaper unit, then by origin id. The kept land unit
 * (if any) is the very last casualty of the whole attack: pools that still hold other units always absorb hits first.
 */
export function armyPicker(s: GameState, loc: string, keepId?: string) {
  const sea = isSea(loc);
  const orderOf = new Map<string, UnitType[]>();
  const order = (from: string) => orderOf.get(from) ?? orderOf.set(from, effectiveLossOrder(s, loc, from)).get(from)!;
  const poolKey = (u: Unit) => order(u.from).join(",");
  // pool sizes at the start of the round: every attacker that can be lost (at sea, transports go last whatever the order)
  const atk0 = battleSides(s, loc).atk;
  const size0 = new Map<string, number>();
  for (const u of sea && atk0.some((x) => x.type !== "transport") ? atk0.filter((x) => x.type !== "transport") : atk0) size0.set(poolKey(u), (size0.get(poolKey(u)) ?? 0) + 1);
  const taken = new Map<string, number>();
  const rank = (us: Unit[]) => {
    const o = order(us[0]!.from);
    return us.sort((a, b) => (a.id === keepId ? 1 : 0) - (b.id === keepId ? 1 : 0) || (sea ? tLast(a) - tLast(b) : 0) || o.indexOf(a.type) - o.indexOf(b.type) || (b.dmg > 0 ? 1 : 0) - (a.dmg > 0 ? 1 : 0) || a.from.localeCompare(b.from) || a.id.localeCompare(b.id));
  };
  return {
    pick(all: Unit[]): Unit | undefined {
      // at sea a transport is lost only after every other attacking unit, whichever army it came with (RULE-TRANSPORT)
      const pool = sea && all.some((u) => u.type !== "transport") ? all.filter((u) => u.type !== "transport") : all;
      const by = new Map<string, Unit[]>();
      for (const u of pool) (by.get(poolKey(u)) ?? by.set(poolKey(u), []).get(poolKey(u))!).push(u);
      for (const [k, us] of by) { if (!size0.has(k)) size0.set(k, us.length); rank(us); }
      let cands = [...by.entries()].filter(([, us]) => us.some((u) => u.id !== keepId));
      if (!cands.length) cands = [...by.entries()];
      if (!cands.length) return undefined;
      const share = (k: string) => ((taken.get(k) ?? 0) + 1) / size0.get(k)!;
      cands.sort(([ka, ua], [kb, ub]) => share(ka) - share(kb) || size0.get(kb)! - size0.get(ka)! || def(ua[0]!.type).cost - def(ub[0]!.type).cost || ua[0]!.from.localeCompare(ub[0]!.from) || ka.localeCompare(kb));
      const [key, us] = cands[0]!;
      taken.set(key, (taken.get(key) ?? 0) + 1);
      return us[0];
    },
  };
}
type Order = ((a: Unit, b: Unit) => number) | { pick: (pool: Unit[]) => Unit | undefined };
/** Give every die a target: hits get the unit they struck (in order), misses get a unit the shot went wide of. */
function assign(rolls: DieRoll[], hitTargets: string[], enemies: Unit[], subFirst = false) {
  const hits = rolls.filter((r) => r.hit);
  const rank = (r: DieRoll) => (r.type === "submarine" ? 0 : AIR_TYPES.has(r.type) ? 1 : 2);
  const ordered = subFirst ? hits.map((r, i) => [r, i] as const).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map((x) => x[0]) : hits;
  ordered.forEach((r, i) => { r.targetId = hitTargets[i]; });
  let k = 0;
  for (const r of rolls) {
    if (r.need && !r.hit && enemies.length) { r.targetId = enemies[k % enemies.length]!.id; k++; }
  }
}
const snap = (u: Unit): UnitSnap => ({ id: u.id, type: u.type, owner: u.owner, dmg: u.dmg });
export const snapshot = (us: Unit[]) => us.map(snap);
function applyHits(s: GameState, side: Unit[], hits: number, noAir: boolean, log: Casualty[] | undefined, order: Order, targets?: string[], noSub = false): number {
  let applied = 0;
  for (let i = 0; i < hits; i++) {
    const pool = side.filter((u) => s.units.includes(u) && (!noAir || def(u.type).dom !== "air") && (!noSub || u.type !== "submarine"));
    const t = typeof order === "function" ? pool.sort(order)[0] : order.pick(pool);
    if (!t) break;
    applied++;
    targets?.push(t.id);
    if (t.dmg + 1 >= def(t.type).hp) {
      log?.push({ unitId: t.id, type: t.type, owner: t.owner, fate: "destroyed" });
      // R042-16/17: aircraft aboard a sunk carrier don't go down with it. They stay in the fight; afterwards attackers need
      // a landing in range, and defenders get a short move to the nearest safe landing (engine.ts, rescueStrandedAir).
      for (const c of cargoOf(s, t.id)) if (def(c.type).dom === "air") delete c.loadedOn;
      removeUnit(s, t.id);
    }
    else { t.dmg += 1; log?.push({ unitId: t.id, type: t.type, owner: t.owner, fate: "damaged" }); }
  }
  return applied;
}

const enemyDestroyer = (side: Unit[]) => side.some((u) => u.type === "destroyer");

/** Subs of one side that could dive now (after at least one round at sea, and only if the other side has no destroyer). */
export function submergeable(s: GameState, loc: string, side: "attacker" | "defender"): Unit[] {
  if (!isSea(loc) || !(s.battles[loc]?.round)) return [];
  const { atk, dfn } = battleSides(s, loc);
  const mine = side === "attacker" ? atk : dfn, theirs = side === "attacker" ? dfn : atk;
  if (theirs.some((u) => u.type === "destroyer")) return [];
  return mine.filter((u) => u.type === "submarine");
}
/** Simple bot rule for the defender: dive when the defending fleet is worth less than the attackers. */
export function defenderShouldDive(s: GameState, loc: string): boolean {
  if (!submergeable(s, loc, "defender").length) return false;
  const { atk, dfn } = battleSides(s, loc);
  const worth = (us: Unit[]) => us.reduce((n, u) => n + def(u.type).cost, 0);
  return worth(dfn) < worth(atk);
}
export function battleSides(s: GameState, loc: string) {
  const team = powerTeam(s.active);
  // R042-17: every attacking unit in the zone fights, the active power's fighters on a carrier deck included.
  // RULE-ALLIED-COMBAT: only the active power attacks. An ally's units already in the zone, or riding the active power's
  // carrier, sit out: they don't roll and aren't taken as losses (John's ruling, #270). Defence is the whole team.
  const atk = s.units.filter((u) => u.loc === loc && (!u.loadedOn || def(u.type).dom === "air") && !u.raiding && !u.submerged && u.owner === s.active);
  const dfn = hostileAt(s, loc, team);
  return { atk, dfn };
}

/** Attackers that may withdraw: everything except units that landed from ships this turn. */
export function retreaters(s: GameState, loc: string): Unit[] {
  // R045-01: in a zone the active power engaged, the units that began the turn there may fall back like any attacker
  const engaged = !!s.engaged?.includes(loc);
  return battleSides(s, loc).atk.filter((u) => !u.unloaded && (u.from !== loc || engaged));
}

/**
 * R045-01 (attack in a shared sea zone): why the active power can't attack in sea zone `loc` where its units already are
 * (null = it can). In attack moves its ships may move to their own zone to start a battle with enemy units sharing it (a stand-off from the setup, or an enemy
 * that sat down beside it): every unit of its own there fights as an attacker, exactly as if they had moved in.
 */
export function engageBlock(s: GameState, loc: string): string | null {
  const zone = RULES.regions[loc]?.name ?? SEA_NAMES[loc] ?? loc;
  if (s.phase !== "combat_move") return "Attacking enemy ships that share your sea zone is an attack move: do it in the attack-move phase.";
  if (!isSea(loc)) return "Only at sea: enemy units never share a territory with yours, so there is no stand-off on land.";
  if (s.engaged?.includes(loc)) return `You have already ordered the attack in ${zone}: every unit of yours there fights.`;
  const { atk, dfn } = battleSides(s, loc);
  if (!atk.length) return `You have no units in ${zone} that could fight.`;
  if (!dfn.length) return `There are no enemy units in ${zone} to fight (submerged submarines can't be found).`;
  if (!atk.some((u) => u.from === loc)) return `Your units in ${zone} all moved in this turn, so the battle there is already set.`;
  const able = atk.filter((u) => !(isIcedIn(s, u) && !isIceTrapped(s, u)));
  if (able.length < atk.length && !able.some((u) => def(u.type).atk > 0)) return `Your ships in ${zone} are iced in and can't attack (RULE-ARCTIC-ICE).`;
  if (attackersHarmless(s, loc)) return `Nothing of yours in ${zone} can hurt the enemy units there: transports and carriers don't attack, submarines can't hit aircraft, and aircraft can't find submarines without a destroyer.`;
  return null;
}
setEngageCheck(engageBlock);
/** R045-01: the sea zones where the active power may attack in place now (its ships move to their own zone; for the bots and the seat tool). */
export function engageOptions(s: GameState): string[] {
  if (s.phase !== "combat_move") return [];
  const zones = new Set<string>();
  for (const u of s.units) if (u.owner === s.active && isSea(u.loc) && u.from === u.loc && !s.engaged?.includes(u.loc)) zones.add(u.loc);
  return [...zones].filter((z) => !engageBlock(s, z));
}
/** Where one unit may fall back to: a neighbouring territory held by its side (or a clear sea zone). */
export function retreatFor(s: GameState, u: Unit, loc: string): string[] {
  const team = powerTeam(s.active);
  const d = def(u.type).dom;
  const out: string[] = [];
  if (d !== "sea" && !isSea(loc)) for (const r of walkNeighbors(s, loc)) {
    if (s.owners[r] === "N" || teamOf(s.owners[r] as PowerId) !== team) continue;
    if (d === "air" && s.takenThisTurn?.includes(r)) continue; // R042-18: fresh captures are no landing; ground units may go there
    if (!hostileAt(s, r, team).length) out.push(r);
  }
  if (d !== "land") {
    // RULE-CANALS: a fleet falls back through a canal its team controls (the canal-aware steps a ship sails by)
    const seas = isSea(loc) ? (d === "sea" ? shipSteps(s, loc, team) : airSteps(s, loc, team).filter(isSea)) : (RULES.regions[loc]?.coast ?? []);
    for (const z of seas) {
      if (d === "air" && (!canUseDeck(u.type) || !unitsCarrier(s, u, z))) continue;
      if (d === "sea" && ICE_ZONES.has(z) && arcticFrozen(s)) continue; // RULE-ARCTIC-ICE: no ship enters a frozen zone, retreating or not
      if (!hostileAt(s, z, team).length) out.push(z);
    }
  }
  return out;
}
const unitsCarrier = (s: GameState, u: Unit, z: string) => s.units.some((c) => c.loc === z && unitTeam(c) === unitTeam(u) && c.type === "carrier");
/**
 * RULE-RETREAT (John's ruling 8, #270): an aircraft retreating flies to any safe landing within its remaining movement,
 * not only where the ground units or the fleet go. Its choices on its own (deck slots others take aren't counted; see
 * retreatPlan), nearest first; when several are as near, `prefer`, then its owner's own land, then by id. Land captured
 * this turn is never a landing (R042-18).
 */
export function airRetreatSpots(s: GameState, u: Unit, prefer?: string): string[] {
  const reach = reachable(s, u, "noncombat");
  const spots = [...reach.entries()].filter(([l]) => canLand(s, u, l)).map(([l, r]) => ({ l, c: r.cost }));
  const own = (l: string) => (!isSea(l) && s.owners[l] === u.owner ? 0 : 1);
  return spots.sort((a, b) => a.c - b.c || Number(b.l === prefer) - Number(a.l === prefer) || own(a.l) - own(b.l) || a.l.localeCompare(b.l)).map((x) => x.l);
}
/** Where each retreating unit ends: unit id -> place. */
export type RetreatPlan = Map<string, string>;
/**
 * RULE-RETREAT: where every retreating unit from `loc` ends if the attackers fall back to `to`, or null when that retreat
 * isn't allowed. Land units and ships all go to `to`, which each must be able to reach. Aircraft aboard a retreating
 * carrier ride along; every other aircraft flies to a safe landing within its remaining movement, `to` when it can, else
 * the nearest, and fighters share out the free carrier deck slots (a retreating carrier's at `to`, others where they
 * are), so no deck takes more than it holds. The retreat action and retreatOptions both use this plan, so whatever the
 * battle screen offers the engine accepts. `loose` (a forced fall-back): units with nowhere to go stay, and the rest go.
 */
export function retreatPlan(s: GameState, loc: string, to: string | undefined, loose = false): RetreatPlan | null {
  const movers = retreaters(s, loc), team = powerTeam(s.active);
  const out: RetreatPlan = new Map();
  const core = movers.filter((u) => def(u.type).dom !== "air");
  for (const u of core) {
    const opts = retreatFor(s, u, loc);
    const pick = to && opts.includes(to) ? to : loose ? (opts.includes(u.from) ? u.from : opts[0]) : undefined;
    if (pick) out.set(u.id, pick);
    else if (!loose) return null;
  }
  const slots = new Map<string, number>();
  const addSlots = (z: string, n: number) => slots.set(z, (slots.get(z) ?? 0) + n);
  for (const c of s.units) {
    if (c.type !== "carrier" || unitTeam(c) !== team || c.loadedOn) continue;
    const at = out.get(c.id) ?? (movers.includes(c) ? undefined : c.loc);
    if (!at || at === loc || hostileAt(s, at, team).length) continue;
    addSlots(at, Math.max(0, carrierCap(s, c) - cargoOf(s, c.id).length));
  }
  const air = movers.filter((u) => def(u.type).dom === "air");
  const free: { u: Unit; spots: { l: string; c: number }[] }[] = [];
  for (const u of air) {
    const ride = u.loadedOn ? out.get(u.loadedOn) : undefined;
    if (ride) { out.set(u.id, ride); continue; } // aboard a carrier that falls back
    const deck = canUseDeck(u.type), spots: { l: string; c: number }[] = [];
    for (const [l, r] of reachable(s, u, "combat_move")) {
      if (isSea(l) ? deck && (slots.get(l) ?? 0) > 0 : canLand(s, u, l)) spots.push({ l, c: r.cost });
    }
    free.push({ u, spots });
  }
  const own = (u: Unit, l: string) => (!isSea(l) && s.owners[l] === u.owner ? 0 : 1);
  free.sort((a, b) => a.spots.length - b.spots.length || a.u.id.localeCompare(b.u.id));
  for (const { u, spots } of free) {
    const ok = spots.filter((x) => !isSea(x.l) || (slots.get(x.l) ?? 0) > 0)
      .sort((a, b) => Number(b.l === to) - Number(a.l === to) || a.c - b.c || own(u, a.l) - own(u, b.l) || a.l.localeCompare(b.l));
    const pick = ok[0]?.l;
    if (!pick) { if (loose) continue; return null; }
    if (isSea(pick)) addSlots(pick, -1);
    out.set(u.id, pick);
  }
  return out;
}

/** Destinations the attacker may pick for a retreat from `loc` (RULE-RETREAT): places every retreating land unit or ship
 *  can reach, or, when only aircraft retreat, any of their safe landings in range. Only places where retreatPlan finds a
 *  landing for every aircraft are offered. */
export function retreatOptions(s: GameState, loc: string): string[] {
  const movers = retreaters(s, loc);
  if (!movers.length) return [];
  const core = movers.filter((u) => def(u.type).dom !== "air");
  let opts: string[];
  if (core.length) {
    let set = null as Set<string> | null;
    for (const u of core) { const o = new Set(retreatFor(s, u, loc)); set = set ? new Set([...set].filter((d: string) => o.has(d))) : o; }
    opts = [...set!];
  } else opts = [...new Set(movers.flatMap((u) => airRetreatSpots(s, u)))];
  return opts.filter((to) => !!retreatPlan(s, loc, to));
}

/**
 * RULE-RETREAT: why the attacker can't retreat from `loc` now (null = it can, to retreatOptions). Every battle screen
 * shows this where the Retreat button would be; the retreat action refuses for the same reasons.
 */
export function retreatBlock(s: GameState, loc: string): string | null {
  if (!pendingBattles(s).includes(loc)) return "There is no battle to retreat from there.";
  if (!(s.battles[loc]?.round)) return "Fight at least one round before retreating.";
  const movers = retreaters(s, loc);
  if (!movers.length) return isSea(loc) ? "Ships that started the turn here can't retreat." : "Units that landed from ships can't retreat: an amphibious assault fights to the end.";
  if (retreatOptions(s, loc).length) return null;
  const stuck = movers.find((u) => def(u.type).dom === "air" && !u.loadedOn && !airRetreatSpots(s, u).length);
  if (stuck && !isSea(loc)) return `A ${stuck.type} has no safe landing within its remaining movement (land captured this turn doesn't count), so the attackers can't retreat.`;
  if (!movers.some((u) => def(u.type).dom !== "air")) return "Not every aircraft has a safe landing within its remaining movement (each fighter needs a free carrier deck slot), so the attackers can't retreat.";
  return isSea(loc)
    ? "No neighbouring sea zone is free of enemies and unfrozen with a landing for every aircraft, so the attackers can't retreat."
    : "No neighbouring territory held by your side and free of enemies can be reached by every retreating unit, with a landing for every aircraft, so the attackers can't retreat.";
}

/** True when the attacker has nothing in the fight that can hurt the defenders (so the battle can never end by itself). */
export function attackersHarmless(s: GameState, loc: string): boolean {
  const { atk, dfn } = battleSides(s, loc);
  if (atk.every((u) => def(u.type).atk === 0)) return true;
  if (!isShipFight(loc) || !dfn.length) return false;
  // at sea a submarine cannot hit aircraft (RULE-FIRST-STRIKE), and aircraft cannot find submarines without a destroyer
  // on their own side (RULE-AIR-VS-SUBS). Attacking subs against defenders that are only aircraft (a carrier's
  // fighters left afloat after it sank, R042-16) can never score, so without this the battle rolled forever.
  const blind = !enemyDestroyer(atk);
  return atk.every((u) => {
    if (def(u.type).atk === 0) return true;
    if (u.type === "submarine") return dfn.every((e) => def(e.type).dom === "air");
    if (def(u.type).dom === "air" && blind) return dfn.every((e) => e.type === "submarine");
    return false;
  });
}

/** Roll one full round. Returns log lines and a structured breakdown for the UI. */
export function fightRound(s: GameState, loc: string): { lines: string[]; detail: RoundDetail } {
  const lines: string[] = [];
  const info = (s.battles[loc] ??= { round: 0, done: false });
  const first = info.round === 0;
  const sea = isShipFight(loc);
  let { atk, dfn } = battleSides(s, loc);
  const team = powerTeam(s.active);
  if (first) info.start = { att: snapshot(atk), def: snapshot(dfn) };
  const pol = s.policy ?? { attLandLast: false, attOrder: "cheap", defOrder: "cheap" };
  const aOrder = armyPicker(s, loc, keeper(pol, atk));
  // RULE-CASUALTIES: the defender's losses are automatic, cheapest first; no one may set them (a defence strategy is #271)
  const dOrder = makeOrder("cheap", undefined, isSea(loc));
  const detail: RoundDetail = { n: info.round + 1, pre: [], attRolls: [], defRolls: [], attCas: [], defCas: [], attLeft: [], defLeft: [] };

  if (sea) for (const u of atk) u.navalFought = true; // a ship that fights at sea cannot also shell the shore this turn
  for (const u of atk) if (u.owner === s.active) u.fought = true; // R042-15: no support moves after a battle
  if (first && !sea) {
    // anti-air volleys (one per side per region): the defender's gun fires at attacking aircraft, and a Mobile gun
    // that came with the assault fires at defending aircraft
    for (const side of ["defender", "attacker"] as const) {
      const gun = side === "defender" ? bestGun(dfn) : atk.find((u) => u.type === "mobile_aa_gun");
      if (!gun) continue;
      const thr = flakNeed(s, gun);
      const air = (side === "defender" ? atk : dfn).filter((u) => def(u.type).dom === "air").slice(0, gun.type === "mobile_aa_gun" ? MOBILE_FLAK_DICE : Infinity);
      if (air.length && gun.owner !== "N" && has(s, gun.owner as PowerId, "radar")) revealTech(s, gun.owner as PowerId, "radar", "anti-air guns fired with radar", loc);
      const rolls: DieRoll[] = [], cas: Casualty[] = [];
      for (const a of air) {
        const r = roll(s);
        rolls.push({ unitId: gun.id, type: gun.type, owner: gun.owner, need: thr, roll: r, hit: r <= thr, note: `at ${a.type}`, targetId: a.id });
        if (r <= thr) { cas.push({ unitId: a.id, type: a.type, owner: a.owner, fate: "destroyed" }); removeUnit(s, a.id); }
      }
      if (air.length) {
        lines.push(`Anti-air fires at ${air.length} aircraft: ${cas.length} shot down`);
        detail.pre.push({ kind: "aa", label: "Anti-air fire", side, rolls, casualties: cas });
      }
    }
    if (isAmphibious(s, loc)) {
      const ships = bombardShips(s, loc);
      const rolls: DieRoll[] = [];
      for (const sh of ships) {
        const shots = u2shots(sh);
        sh.bombarded = true; sh.fought = true; // shelling a landing is taking part in its battle (R042-15)
        for (let k = 0; k < shots; k++) { const r = roll(s); const need = def(sh.type).atk; rolls.push({ unitId: sh.id, type: sh.type, owner: sh.owner, need, roll: r, hit: r <= need }); }
      }
      if (ships.length) {
        // shells can't kill more defenders than there are troops coming ashore (0.4.2, #266)
        const landing = atk.filter((u) => u.unloaded && def(u.type).dom === "land").length;
        const hits = Math.min(landing, rolls.filter((r) => r.hit).length);
        const cas: Casualty[] = [];
        const tg: string[] = [];
        const n = applyHits(s, dfn, hits, false, cas, dOrder, tg);
        assign(rolls, tg, dfn);
        lines.push(`Bombardment by ${ships.map((x) => x.type).join(", ")}: ${rolls.length} shot${rolls.length === 1 ? "" : "s"}, ${hits} hit${hits === 1 ? "" : "s"}, ${n} defender${n === 1 ? "" : "s"} lost`);
        detail.pre.push({ kind: "bombard", label: "Naval bombardment", side: "attacker", rolls, casualties: cas });
      }
    }
    ({ atk, dfn } = battleSides(s, loc));
  }

  const rollSide = (side: Unit[], enemies: Unit[], attacking: boolean, filter: (u: Unit) => boolean) => {
    let subHits = 0, hits = 0, airHits = 0;
    const rolls: DieRoll[] = [];
    // aircraft cannot find submarines at sea unless their own side has a destroyer in the battle
    const blind = sea && !enemyDestroyer(side) && enemies.some((e) => e.type === "submarine");
    const art = side.filter((u) => u.type === "artillery").length;
    let boost = attacking ? art : 0;
    for (const u of side.filter(filter)) {
      const c = { loc, round: info.round, enemies, pairBoost: false };
      if (attacking && u.type === "infantry" && boost > 0) { c.pairBoost = true; boost--; }
      const need = statFor(s, u, attacking, c);
      if (need > 0) {
        const r = roll(s);
        const hit = r <= need;
        const air = def(u.type).dom === "air";
        rolls.push({ unitId: u.id, type: u.type, owner: u.owner, need, roll: r, hit, note: c.pairBoost ? "artillery support" : !attacking && u.owner === "R" && abilities(s) && !sea && s.owners[loc] === "R" && seasonOf(s.round).winter ? "Russian Winter" : air && blind ? "no destroyer: cannot hit submarines" : undefined });
        if (hit) { if (u.type === "submarine") subHits++; else if (air) airHits++; else hits++; }
      } else rolls.push({ unitId: u.id, type: u.type, owner: u.owner, need: 0, roll: 0, hit: false });
    }
    return { hits, subHits, airHits, rolls };
  };

  const firstStrike = (u: Unit, enemies: Unit[]) => u.type === "submarine" && !enemyDestroyer(enemies);

  let killedD = 0, killedA = 0;
  if (sea) {
    const aFS = rollSide(atk, dfn, true, (u) => firstStrike(u, dfn));
    const dFS = rollSide(dfn, atk, false, (u) => firstStrike(u, atk));
    const dCas: Casualty[] = [], aCas: Casualty[] = [];
    const tD: string[] = [], tA: string[] = [];
    killedD += applyHits(s, dfn, aFS.subHits + aFS.hits, true, dCas, dOrder, tD);
    killedA += applyHits(s, atk, dFS.subHits + dFS.hits, true, aCas, aOrder, tA);
    assign(aFS.rolls, tD, dfn); assign(dFS.rolls, tA, atk);
    if (aFS.rolls.length) detail.pre.push({ kind: "first_strike", label: "Submarine first strike", side: "attacker", rolls: aFS.rolls, casualties: dCas });
    if (dFS.rolls.length) detail.pre.push({ kind: "first_strike", label: "Submarine first strike", side: "defender", rolls: dFS.rolls, casualties: aCas });
    ({ atk, dfn } = battleSides(s, loc));
  }
  const blindA = sea && !enemyDestroyer(atk), blindD = sea && !enemyDestroyer(dfn);
  const aG = rollSide(atk, dfn, true, (u) => !sea || !firstStrike(u, dfn));
  const dG = rollSide(dfn, atk, false, (u) => !sea || !firstStrike(u, atk));
  const aliveD = dfn.slice(), aliveA = atk.slice();
  const tD2: string[] = [], tA2: string[] = [];
  killedD += applyHits(s, aliveD, aG.subHits, true, detail.defCas, dOrder, tD2) + applyHits(s, aliveD, aG.airHits, false, detail.defCas, dOrder, tD2, blindA) + applyHits(s, aliveD, aG.hits, false, detail.defCas, dOrder, tD2);
  killedA += applyHits(s, aliveA, dG.subHits, true, detail.attCas, aOrder, tA2) + applyHits(s, aliveA, dG.airHits, false, detail.attCas, aOrder, tA2, blindD) + applyHits(s, aliveA, dG.hits, false, detail.attCas, aOrder, tA2);
  assign(aG.rolls, tD2, dfn, true); assign(dG.rolls, tA2, atk, true);
  detail.attRolls = aG.rolls; detail.defRolls = dG.rolls;
  lines.push(`Round ${info.round + 1}: attacker scores ${killedD} hit${killedD === 1 ? "" : "s"}, defender scores ${killedA}`);
  info.round += 1;
  const after = battleSides(s, loc);
  detail.attLeft = snapshot(after.atk); detail.defLeft = snapshot(after.dfn);
  recordLuck(s, detail);
  recordProfit(s, s.active, info.start?.def[0]?.owner ?? "N", detail, first);
  recordWarRound(s, s.active, info.start?.def[0]?.owner ?? "N", detail);
  (info.history ??= []).push(detail);
  return { lines, detail };
}
/** Is the attack on this land territory an amphibious landing (some attackers came off a transport)? */
export function isAmphibious(s: GameState, loc: string): boolean {
  if (isSea(loc)) return false;
  return battleSides(s, loc).atk.some((u) => u.unloaded && def(u.type).dom === "land");
}
/**
 * Shore bombardment: the active side's cruisers and battleships in a sea zone next to the landing
 * (clear of enemy units) that did not fight a naval battle this turn and have not bombarded yet.
 * Each fires one shot before round one at its attack value; hits kill defenders, never more than the troops landing.
 */
export function bombardShips(s: GameState, loc: string): Unit[] {
  if (isSea(loc) || !isAmphibious(s, loc)) return [];
  const team = powerTeam(s.active);
  return regionCoast(loc).flatMap((z) => {
    if (hostileAt(s, z, team).length) return [];
    return s.units.filter((u) => u.loc === z && !u.loadedOn && u.owner === s.active && !isIcedIn(s, u) && (u.type === "cruiser" || u.type === "battleship") && !u.bombarded && !u.navalFought)
      .filter((u) => { const o = bombardOptions(s, u); const pick = s.bombardPick?.[u.id]; return o.length < 2 || !pick || !o.includes(pick) || pick === loc; });
  });
}
/**
 * Landings this ship could shell right now (land regions beside its zone with an amphibious battle not yet begun).
 * Two or more means the player chooses (a ship shells one coast only); until they choose, it shells the first one fought.
 */
export function bombardOptions(s: GameState, ship: Unit): string[] {
  if (!isSea(ship.loc) || ship.bombarded || ship.navalFought || ship.loadedOn || ship.owner !== s.active) return [];
  if (ship.type !== "cruiser" && ship.type !== "battleship") return [];
  if (hostileAt(s, ship.loc, powerTeam(s.active)).length) return [];
  return pendingBattles(s).filter((l) => !isSea(l) && regionCoast(l).includes(ship.loc) && !(s.battles[l]?.round) && isAmphibious(s, l));
}
/** Ships that can shell more than one landing and still need the player to pick. */
export function bombardChoices(s: GameState): { shipId: string; type: UnitType; at: string; options: string[]; pick?: string }[] {
  return s.units.flatMap((u) => { const o = bombardOptions(s, u); return o.length > 1 ? [{ shipId: u.id, type: u.type, at: u.loc, options: o, pick: s.bombardPick?.[u.id] }] : []; });
}
function u2shots(_u: Unit) { return RULE_NUMBERS.bombardShotsPerShip; } // every ship fires one bombardment shot (battleships fired 2 before 0.4.2, #266)

/** After a round: is the battle over? */
export function battleStatus(s: GameState, loc: string): "ongoing" | "attacker_won" | "defender_won" | "draw" {
  const { atk, dfn } = battleSides(s, loc);
  if (!dfn.length) return atk.length ? "attacker_won" : "draw";
  if (!atk.length) return "defender_won";
  return "ongoing";
}

/** R042-04: the neutrals next to an attacked one each gain infantry, except a neutral already attacked this turn. */
export function neutralNeighborsBoost(s: GameState, region: string) {
  for (const n of walkNeighbors(s, region)) {
    if (s.owners[n] !== "N" || n === region || s.neutralPaid.includes(n)) continue;
    for (let i = 0; i < RULE_NUMBERS.neutralReinforcement; i++) s.units.push({ id: `u${s.nextId++}`, type: "infantry", owner: "N", loc: n, dmg: 0, moves: 0, from: n });
  }
}
export { unitById, cargoOf };
void ({} as Team);

/** The war as `viewer` sees it: other powers' breakthroughs it hasn't seen in use are left out (RULE-RESEARCH). Read only. */
export function viewTech(s: GameState, viewer: PowerId): GameState {
  const tech = { ...s.tech };
  for (const p of Object.keys(tech) as PowerId[]) if (p !== viewer) tech[p] = knownTech(s, p, viewer).known;
  return { ...s, tech };
}

/** What each unit would roll right now (for the battle screen), as the attacker knows it: it reveals no breakthrough and
 * counts only the enemy breakthroughs the attacker has already seen (RULE-RESEARCH). */
export function previewBattle(real: GameState, loc: string) {
  const s = viewTech(real, real.active);
  const info = s.battles[loc];
  const { atk, dfn } = battleSides(s, loc);
  const round = info?.round ?? 0;
  let boost = atk.filter((u) => u.type === "artillery").length;
  const sea = isShipFight(loc);
  const row = (u: Unit, attacking: boolean, enemies: Unit[]) => {
    let pair = false;
    if (attacking && u.type === "infantry" && boost > 0) { pair = true; boost--; }
    const need = statFor(s, u, attacking, { loc, round, enemies, pairBoost: pair, quiet: true });
    const blind = sea && def(u.type).dom === "air" && !(attacking ? atk : dfn).some((x) => x.type === "destroyer") && enemies.some((e) => e.type === "submarine");
    const note = blind ? "can't hit subs: no destroyer" : pair ? `artillery +${RULE_NUMBERS.artillerySupport}` : u.type === "submarine" && sea && !enemies.some((e) => e.type === "destroyer") ? "first strike" : undefined;
    return { id: u.id, type: u.type, owner: u.owner, dmg: u.dmg, need, note };
  };
  return {
    att: atk.map((u) => row(u, true, dfn)),
    def: dfn.map((u) => row(u, false, atk)),
    round, amphib: !!info?.amphibFrom, sea,
    bombard: round === 0 ? bombardShips(s, loc).map((u) => ({ id: u.id, type: u.type, owner: u.owner, shots: u2shots(u), need: def(u.type).atk })) : [],
    aa: !sea && round === 0 && ((!!bestGun(dfn) && atk.some((u) => def(u.type).dom === "air")) || (atk.some((u) => u.type === "mobile_aa_gun") && dfn.some((u) => def(u.type).dom === "air"))),
  };
}
