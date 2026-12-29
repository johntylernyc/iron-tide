// The computer opponent. `botAction` is a pure function of the state (and a playing style), so the web app, the
// iOS app, recorded scenarios and the balance harness all drive it the same way. It only returns actions; every
// rule stays in engine.ts.
import { RULES, landNeighbors, landNeighborsAll, regionCoast, coastRegions, seaNeighbors, isSea, POWERS, CAPITALS } from "./data";
import { apply, simulateBattle } from "./engine";
import {
  def, isIcedIn, powerTeam, unitTeam, hostileAt, reachable, moveTargets, unitsAt, cargoOf, freeSlot, pendingBattles, hubCapacity, cargoFits, planBoarding,
  hasFacility, facilityMap, facilityBlock, facilityBuyBlock, facilitiesToPlace, buildableSites, facilityDamage, FACILITY_COST, unitCost, regionTeam, researchCost, walkNeighbors,
  canLand, incomeOf, deployOptions, canRaid, abilities, seasonOf, neutralEntryBlock, neutralEntryCost, unlandedTransports, supportEndAir, deckNeeds, deckMatch,
  vpOf, grossTeamIncome, regionIncome, withUnitIndex,
} from "./query";
import { bombardChoices, retreaters, retreatFor, retreatOptions, isAAType, defaultLossOrder, effectiveLossOrder, battleSides, engageOptions } from "./combat";
import { RULE_NUMBERS } from "./ruleConstants";
import type { Action, GameState, PowerId, Team, Unit, UnitType } from "./types";

/** How a bot likes to play. The balance harness varies these so results don't hang on one temperament. */
export interface BotStyle {
  /** Odds (our strength / theirs) wanted before starting a fight. */
  aggression: number;
  /** Relative appetite for ships, aircraft and tanks when buying. 1 is normal. */
  naval: number;
  air: number;
  armor: number;
}
export const DEFAULT_STYLE: BotStyle = { aggression: 1.05, naval: 1, air: 1, armor: 1 };

const isLand = (u: Unit) => def(u.type).dom === "land";
const isAir = (u: Unit) => def(u.type).dom === "air";
const isShip = (u: Unit) => def(u.type).dom === "sea";
const cost = (us: Unit[]) => us.reduce((a, u) => a + def(u.type).cost, 0);

/** Lanchester strength: expected hits per round times hits it takes to remove the force. */
function power(us: Unit[], attacking: boolean, winter = false): number {
  let fire = 0, hp = 0;
  let paired = us.filter((u) => u.type === "artillery").length;
  for (const u of us) {
    let v = attacking ? def(u.type).atk : def(u.type).def_;
    // Russian Winter: Russian defenders on Russian ground hit harder in winter rounds
    if (winter && !attacking && u.owner === "R" && v > 0) v += 1;
    if (attacking && u.type === "infantry" && paired > 0) { v += 2; paired--; }
    fire += v / 10;
    hp += def(u.type).hp - u.dmg;
  }
  return fire * hp;
}
/** Is it a Russian winter at `loc` this round (its Russian defenders hit one higher)? */
const russianWinter = (s: GameState, loc: string) => abilities(s) && !isSea(loc) && s.owners[loc] === "R" && seasonOf(s.round).winter;
/**
 * Our odds attacking `defenders` with `attackers` (after `shots` of shore bombardment). 1 is an even fight. Given the
 * battle's place (`at`), the Russian winter bonus is counted.
 */
function odds(attackers: Unit[], defenders: Unit[], shots = 0, at?: { s: GameState; loc: string }): number {
  if (!defenders.length) return 99;
  if (!attackers.length) return 0;
  let d = power(defenders, false, !!at && russianWinter(at.s, at.loc));
  if (shots) d *= Math.max(0.3, 1 - shots / defenders.length);
  let att = power(attackers, true);
  // aircraft cannot hit submarines without a destroyer beside them
  const subs = defenders.filter((u) => u.type === "submarine").length;
  if (subs && !attackers.some((u) => u.type === "destroyer")) {
    const dry = power(attackers.filter((u) => !isAir(u)), true);
    att = dry + (att - dry) * (1 - subs / defenders.length);
  }
  return d <= 0 ? 99 : Math.sqrt(att / d);
}

/** Steps over land (all borders armies can walk) from each region to the nearest enemy or neutral ground. */
function frontDistance(s: GameState, t: Team): Map<string, number> {
  const dist = new Map<string, number>();
  const q: string[] = [];
  for (const id of Object.keys(RULES.regions)) {
    if (regionTeam(s, id) !== t && s.owners[id] !== "N") { dist.set(id, 0); q.push(id); }
  }
  for (let i = 0; i < q.length; i++) {
    const c = q[i]!;
    for (const n of walkNeighbors(s, c)) if (!dist.has(n)) { dist.set(n, dist.get(c)! + 1); q.push(n); }
  }
  return dist;
}
/** Steps over water from any of `from` to every sea zone. */
function seaDistance(from: Iterable<string>): Map<string, number> {
  const d = new Map<string, number>();
  const q: string[] = [];
  for (const z of from) if (!d.has(z)) { d.set(z, 0); q.push(z); }
  for (let i = 0; i < q.length; i++) {
    const c = q[i]!;
    for (const n of seaNeighbors(c)) if (!d.has(n)) { d.set(n, d.get(c)! + 1); q.push(n); }
  }
  return d;
}
/**
 * America's second front. While Japan still has industry, the US bot keeps a share of its forces in the Pacific:
 * it builds them on the West Coast and aims its Pacific ships and transports at Japan instead of the nearest enemy.
 */
const PACIFIC = {
  power: "A" as PowerId, rival: "J" as PowerId, port: "pacific_slope",
  /** Share of each arm (warships, transports, army and air force) built for the Pacific. */
  share: { warship: 0.45, transport: 0.4, army: 0.3 },
  zones: new Set([
    "yellow_sea", "e_china", "japan_sea", "okhotsk", "jp_east", "nw_pac", "marianas_sea", "n_pac", "bering", "aleutians", "gulf_alaska",
    "pac_coast", "pac_n1", "pac_n2", "pac_n3", "pac_n4", "midway", "e_pac", "mex_pac", "hawaii", "c_pac", "wake", "pan_pac", "pac_eq_e",
    "carolines", "peru", "s_pac_e", "s_pac_c", "s_pac_w", "chile", "s_pac_s", "s_china", "celebes", "arafura", "coral", "tasman", "java_sea",
  ]),
  home: new Set(["pacific_slope", "sunward_isles", "northern_cape"]),
  /** Where the Pacific fleet waits when it has no transports to guard. */
  station: "hawaii",
};
/** The US bot's appetite: odds wanted for South American neutrals, and for a capital it can reach. */
const US = { neutral: 1.5, capitalWin: 0.75, capitalLanding: 0.85 };
const pacificWar = (s: GameState) =>
  s.active === PACIFIC.power && s.owners[PACIFIC.port] === s.active && hasFacility(s, PACIFIC.port)
  && Object.keys(facilityMap(s)).some((id) => s.owners[id] === PACIFIC.rival);
const inPacific = (u: Unit) => PACIFIC.zones.has(u.loc) || PACIFIC.home.has(u.loc);
/** Sea zones where the Pacific fleet has work: Japanese coasts and Japanese ships. */
function rivalWaters(s: GameState): string[] {
  const coasts = Object.keys(RULES.regions).filter((id) => s.owners[id] === PACIFIC.rival).flatMap((id) => regionCoast(id)).filter((z) => PACIFIC.zones.has(z));
  const ships = s.units.filter((u) => u.owner === PACIFIC.rival && isShip(u) && PACIFIC.zones.has(u.loc)).map((u) => u.loc);
  return [...coasts, ...ships];
}
/** Should the next unit of this kind be built on the West Coast? */
function buildsWest(s: GameState, type: UnitType): boolean {
  if (!pacificWar(s)) return false;
  const arm = (ty: UnitType) => (def(ty).dom !== "sea" ? "army" : ty === "transport" ? "transport" : "warship");
  const kind = arm(type);
  let west = 0, all = 0;
  for (const u of s.units) {
    if (u.owner !== s.active || arm(u.type) !== kind) continue;
    all += def(u.type).cost;
    if (inPacific(u)) west += def(u.type).cost;
  }
  return west < (all + def(type).cost) * PACIFIC.share[kind];
}

const myHubCoasts = (s: GameState) =>
  Object.keys(facilityMap(s)).filter((id) => s.owners[id] === s.active).flatMap((id) => regionCoast(id));
/** Sea zones beside enemy-held coast: where invasions and fleets want to go. */
const enemyCoasts = (s: GameState, t: Team) =>
  Object.keys(RULES.regions).filter((id) => s.owners[id] !== "N" && regionTeam(s, id) !== t).flatMap((id) => regionCoast(id));

/** Victory points each alliance is short of winning. */
function vpGaps(s: GameState): { ours: number; theirs: number } {
  const t = powerTeam(s.active);
  let ours = s.toggles.victory_vp, theirs = s.toggles.victory_vp;
  for (const [id, g] of Object.entries(RULES.regions)) {
    if (!g.vp || s.owners[id] === "N") continue;
    if (regionTeam(s, id) === t) ours -= g.vp; else theirs -= g.vp;
  }
  return { ours, theirs };
}
/** How much more a victory city matters as either alliance closes on the win. */
function vpUrgency(s: GameState, r: string): number {
  const vp = RULES.regions[r]!.vp;
  if (!vp || s.owners[r] === "N") return 0;
  const { ours, theirs } = vpGaps(s);
  const deny = theirs <= 1 ? 25 : theirs === 2 ? 10 : 0;
  if (regionTeam(s, r) === powerTeam(s.active)) return vp * deny;
  return vp * (deny + (ours <= 1 ? 20 : ours === 2 ? 8 : 0));
}
/** Odds discount on storming an enemy victory city when a city either way decides the war. */
function vpNerve(s: GameState, r: string): number {
  if (!RULES.regions[r]!.vp || s.owners[r] === "N" || regionTeam(s, r) === powerTeam(s.active)) return 1;
  const { ours, theirs } = vpGaps(s);
  return theirs <= 1 || ours <= 1 ? 0.88 : 1;
}
/**
 * Playing the clock (#267): in the last rounds the round-16 count (most victory points, then territory income) decides
 * the war, so victory cities are worth more to take and are held more firmly.
 */
const CLOCK = { rounds: 3, vp: 15, guardBar: 0.6, stackWin: 0.65 };
export const endgame = (s: GameState) => s.toggles.turn_limit - s.round < CLOCK.rounds;
/** Victory-point targeting (#267): what a victory city adds to a target's worth, on top of its income. */
const VP_WORTH = 10;
export const targetValue = (s: GameState, r: string) => {
  const g = RULES.regions[r]!;
  const clock = g.vp && endgame(s) ? g.vp * CLOCK.vp : 0;
  return g.income + g.vp * VP_WORTH + clock + vpUrgency(s, r) + (hasFacility(s, r) ? 8 : 0) + 0.5;
};
/**
 * Mass, then strike (#267): a big stack goes in on a victory city only when the engine's forecast gives it about 90%.
 * Agents waited for 21 tanks on Interior China and 97% on India; a 3% attack lost three tanks.
 */
export const VP_STRIKE = { stack: 30, win: 0.9 };
/** The win chance a fresh attack on `loc` with `units` must forecast before it goes in, or 0 when no bar applies. */
function vpBar(s: GameState, units: Unit[], loc: string): number {
  if (isSea(loc)) return 0;
  // #267 item 3: an enemy capital (Moscow) is stormed only at the high bar, whatever the size of the force
  if (CAPITALS_SET.has(loc) && s.owners[loc] !== "N" && regionTeam(s, loc) !== powerTeam(s.active)) return VP_STRIKE.win;
  const big = cost(units.filter((u) => !isAAType(u.type))) >= VP_STRIKE.stack;
  if (!big) return 0;
  return RULES.regions[loc]!.vp ? VP_STRIKE.win : endgame(s) ? CLOCK.stackWin : 0;
}
/** Regions worth holding at a cost: capitals, victory points and factories. */
const isKey = (s: GameState, loc: string) => RULES.regions[loc]!.vp > 0 || hasFacility(s, loc) || floorOf(s.active).includes(loc);
/**
 * Home ground a bot keeps garrisoned before it attacks anywhere (#267 round 2): Germany's victory cities and Italy; and (item 6)
 * the UK's Egypt and India, on Japan's road west. Their guard is judged against the strongest single power that could reach them,
 * troops a transport can still pick up included, and anti-aircraft guns don't count as defenders.
 */
const FLOORS: Partial<Record<PowerId, string[]>> = { G: ["rhineland", "gaulmark", "boot"], B: ["raj", "nile_delta"] };
const floorOf = (p: PowerId): string[] => FLOORS[p] ?? [];
const isFloor = (s: GameState, loc: string, t: Team) => floorOf(s.active).includes(loc) && s.owners[loc] === s.active && powerTeam(s.active) === t;
/** Defenders that can actually hold ground: guns that only shoot at aircraft don't. */
const holders = (us: Unit[]) => us.filter((u) => !isAAType(u.type));
/** The strongest blow one enemy power could land on a floor region, counting troops its transports could load and bring. */
function floorThreat(s: GameState, loc: string, t: Team, except?: string): Unit[] {
  if (isCapital(s, loc, t)) return guardThreat(s, loc, t, except);
  let worst: Unit[] = [];
  for (const us of threatsBy(s, loc, t, except, true).values()) if (us.some(isLand) && power(us, true) > power(worst, true)) worst = us;
  return worst;
}

const TRANSPORT_REACH = def("transport").move;

/**
 * The strongest force any single enemy power could throw at `loc` on its next turn: troops next door (tanks from two
 * steps out through their own ground), troops afloat on transports that can sail to its coast, plus aircraft in range.
 */
export function threatTo(s: GameState, loc: string, t: Team, except?: string): Unit[] {
  let worst: Unit[] = [];
  for (const us of threatsBy(s, loc, t, except).values()) if (us.some(isLand) && power(us, true) > power(worst, true)) worst = us;
  return worst;
}
/**
 * What may come at our own capital before we move again: every enemy power takes its turn first, so their attacks
 * stack (one wears the garrison down, the next walks in). Elsewhere a single power's blow is the yardstick.
 */
function guardThreat(s: GameState, loc: string, t: Team, except?: string): Unit[] {
  if (!isCapital(s, loc, t)) return threatTo(s, loc, t, except);
  const by = threatsBy(s, loc, t, except, true);
  return [...by.values()].filter((us) => us.some(isLand)).flat();
}
const CAPITALS_SET = new Set<string>(Object.values(CAPITALS));
const isCapital = (s: GameState, loc: string, t: Team) => CAPITALS[s.owners[loc] as PowerId] === loc && powerTeam(s.owners[loc] as PowerId) === t;
/** threatTo's forces, power by power. `embark`: troops a transport could pick up count too; `blitz`: tanks may drive through anything of ours. */
function threatsBy(s: GameState, loc: string, t: Team, except?: string, embark = false, blitz = embark): Map<string, Unit[]> {
  const ring1 = new Set(walkNeighbors(s, loc));
  const ring2 = new Set<string>();
  // tanks drive two steps through their own ground, or blitz through ours where we left nobody; at the capital,
  // assume whatever stands in between may be gone by then (our own attacks often empty it this very turn)
  const open = (n: string) => s.owners[n] !== "N" && (blitz || regionTeam(s, n) !== t || !unitsAt(s, n).some((u) => unitTeam(u) === t && isLand(u)));
  for (const n of ring1) if (open(n)) for (const m of walkNeighbors(s, n)) if (m !== loc && !ring1.has(m)) ring2.add(m);
  const air = new Set<string>();
  let ring = [loc];
  const seen = new Set(ring);
  for (let step = 0; step < 3; step++) {
    const next: string[] = [];
    for (const c of ring) {
      const ns = isSea(c) ? [...seaNeighbors(c), ...coastRegions(c)] : [...landNeighborsAll(c), ...regionCoast(c)];
      for (const n of ns) if (!seen.has(n)) { seen.add(n); next.push(n); air.add(n); }
    }
    ring = next;
  }
  // sea zones from which a loaded transport can reach this shore on its owner's turn
  const landing = new Set(regionCoast(loc));
  for (let step = 0; step < TRANSPORT_REACH; step++) for (const z of [...landing]) for (const n of seaNeighbors(z)) landing.add(n);
  const by = new Map<string, Unit[]>();
  for (const u of s.units) {
    if (u.owner !== "N" && unitTeam(u) !== t && u.loadedOn && isLand(u) && !isAAType(u.type) && landing.has(u.loc)) {
      (by.get(u.owner) ?? by.set(u.owner, []).get(u.owner)!).push(u);
      continue;
    }
    if (u.owner === "N" || unitTeam(u) === t || u.loadedOn || u.loc === except) continue;
    const dom = def(u.type).dom;
    const hits = dom === "land" ? !isAAType(u.type) && (ring1.has(u.loc) || (u.type === "tank" && ring2.has(u.loc))) : dom === "air" && air.has(u.loc);
    if (hits) (by.get(u.owner) ?? by.set(u.owner, []).get(u.owner)!).push(u);
  }
  // troops standing on a coast beside an enemy transport that can still reach this shore: it loads them and sails
  if (embark) for (const tr of s.units) {
    if (tr.type !== "transport" || tr.owner === "N" || unitTeam(tr) === t || !landing.has(tr.loc)) continue;
    const held = cargoOf(s, tr.id).map((c) => c.type as string);
    if (!freeSlot(s, tr, "land")) continue;
    const list = by.get(tr.owner) ?? by.set(tr.owner, []).get(tr.owner)!;
    const shore = coastRegions(tr.loc).filter((r) => r !== loc && r !== except && s.owners[r] !== "N");
    const troops = s.units.filter((u) => u.owner === tr.owner && !u.loadedOn && CARGO.includes(u.type) && shore.includes(u.loc) && !list.includes(u))
      .sort((a, b) => def(b.type).atk - def(a.type).atk || a.id.localeCompare(b.id));
    for (const u of troops) if (cargoFits(held, [u.type])) { held.push(u.type); list.push(u); }
  }
  return by;
}
/**
 * Land units the Axis power to move has on order that will stand in its own capital when the enemy next moves: as
 * many as the capital's factory can take. Two decisions count them as its guard: how much more to buy against a
 * landing (`homeBuy`) and whether the capital's army may leave to throw a landing back (`homeHolds`; 0.4.9 research:
 * sixteen units sat in Berlin beside a British beachhead in France while ten infantry were on order). The bot's
 * ordinary guard does not count them: when it did, the Axis won 67 plain games of 100 instead of 53.
 * Nothing once deployment has begun: the order is then being placed.
 */
function coming(s: GameState, loc: string): Unit[] {
  const p = s.active;
  if (s.phase === "deploy" || powerTeam(p) !== "Axis" || loc !== CAPITALS[p] || s.owners[loc] !== p || !s.heldHubs.includes(loc)) return [];
  return s.reserve[p].filter((x) => def(x).dom === "land").slice(0, hubCapacity(s, loc))
    .map((type, i) => ({ id: `new${i}`, type, owner: p, loc, from: loc, dmg: 0, moves: 0 }) as Unit);
}
/**
 * The force that throws a landing off one of our victory cities when the troops free to leave cannot: the capital's
 * own army joins, the poorest defenders first, as far as what stays and what is on order still holds the capital
 * against any one enemy power, and only until the city is clearly taken and held (`retaken`).
 */
function beachForce(s: GameState, loc: string, units: Unit[], able: Unit[], t: Team): Unit[] {
  const cap = CAPITALS[s.active], sent = new Set(units.map((u) => u.id));
  const army = able.filter((u) => u.loc === cap && isLand(u) && !sent.has(u.id))
    .sort((a, b) => def(a.type).def_ / def(a.type).cost - def(b.type).def_ / def(b.type).cost || def(b.type).atk - def(a.type).atk || a.id.localeCompare(b.id));
  const pick = [...units], foes = hostileAt(s, loc, t);
  for (const u of army) {
    if (!homeHolds(s, cap, t, [...pick, u], loc)) break;
    pick.push(u);
    // enough is a clear margin on the ground as well as a good forecast: a thin, air-heavy win leaves nobody to hold it
    if (odds(pick, foes, 0, { s, loc }) >= RETAKE.mass && retaken(s, pick, loc)) break;
  }
  return pick;
}
/** Would our capital hold against each enemy power by itself once `leaving` have gone to attack `target`? */
function homeHolds(s: GameState, cap: string, t: Team, leaving: Unit[], target: string): boolean {
  const gone = new Set(leaving.map((u) => u.id));
  const stay = [...unitsAt(s, cap).filter((x) => unitTeam(x) === t && !isShip(x) && !gone.has(x.id)), ...coming(s, cap)];
  if (!stay.some((x) => isLand(x) && !isAAType(x.type))) return false;
  for (const us of threatsBy(s, cap, t, target, true).values()) if (us.some(isLand) && odds(us, stay) > guardBar(s, cap)) return false;
  return true;
}
/** How much of an attack's strength a key region still lacks: above 0 means it would probably fall. */
function shortfall(s: GameState, loc: string, t: Team, defenders: Unit[]): boolean {
  if (isFloor(s, loc, t)) { const foes = floorThreat(s, loc, t); return foes.length > 0 && odds(foes, holders(defenders)) > guardBar(s, loc); }
  const foes = guardThreat(s, loc, t);
  return foes.length > 0 && odds(foes, defenders) > guardBar(s, loc);
}
/** Enemy odds a key region may be left at. Near the victory-point line every city is held more firmly. */
function guardBar(s: GameState, loc: string): number {
  if (!RULES.regions[loc]!.vp) return 0.85;
  if (endgame(s)) return CLOCK.guardBar;
  const { ours, theirs } = vpGaps(s);
  return ours <= 2 || theirs <= 2 ? 0.7 : 0.85;
}
/**
 * Land units of ours that are free to leave: everything not needed to hold a key region. When they are leaving to
 * attack `target`, the troops standing there are not a reason to stay: the attack is what deals with them.
 */
function spare(s: GameState, units: Unit[], t: Team, target?: string): Unit[] {
  const by = new Map<string, Unit[]>();
  for (const u of units) if (isLand(u) && !u.loadedOn) (by.get(u.loc) ?? by.set(u.loc, []).get(u.loc)!).push(u);
  const keep = new Set<string>();
  for (const [loc] of by) {
    if (!isKey(s, loc) || regionTeam(s, loc) !== t || hostileAt(s, loc, t).length) continue;
    const here = unitsAt(s, loc).filter((x) => unitTeam(x) === t && !isShip(x));
    // the best defenders stay
    const land = here.filter((x) => x.owner === s.active && isLand(x)).sort((a, b) => def(b.type).def_ / def(b.type).cost - def(a.type).def_ / def(a.type).cost || a.id.localeCompare(b.id));
    const floor = isFloor(s, loc, t);
    const stay = here.filter((x) => !land.includes(x) && (!floor || !isAAType(x.type)));
    const foes = floor ? floorThreat(s, loc, t, target) : guardThreat(s, loc, t, target);
    let i = 0;
    // always a token guard (two on a threatened victory city), then as many as it takes to make the attack a bad bet;
    // the last two on a home victory city never leave, and a gun is no guard
    const least = (foes.length || floor) && RULES.regions[loc]!.vp ? 2 : 1;
    const guards = floor ? land.filter((x) => !isAAType(x.type)) : land;
    do { if (guards[i]) { keep.add(guards[i]!.id); stay.push(guards[i]!); } i++; } while (i < guards.length && (i < least || (foes.length && odds(foes, stay) > guardBar(s, loc))));
  }
  // Japan never leaves its own ground empty beside an enemy army
  if (s.active === "J") for (const [loc, us] of by) {
    if (s.owners[loc] !== "J" || us.some((u) => keep.has(u.id)) || hostileAt(s, loc, t).length) continue;
    if (unitsAt(s, loc).some((x) => unitTeam(x) === t && isLand(x) && !isAAType(x.type) && !us.includes(x))) continue;
    if (!walkNeighbors(s, loc).some((n) => hostileAt(s, n, t).some((x) => isLand(x) && !isAAType(x.type)))) continue;
    const g = us.filter((x) => x.owner === s.active && !isAAType(x.type)).sort((a, b) => def(b.type).def_ / def(b.type).cost - def(a.type).def_ / def(a.type).cost || a.id.localeCompare(b.id))[0];
    if (g) keep.add(g.id);
  }
  return units.filter((u) => !keep.has(u.id));
}

/**
 * A capital about to be stormed (0.4.9: the tank rush on Moscow in round 3). The test is arithmetic on unit strengths, no
 * dice: enemy odds of 1 are an even fight, 0.9 about one win in five, 1.07 about three in four. It is judged against the
 * strongest single enemy power. Nothing here changes a decision while no
 * capital is over `alarm` and no support move would put it there.
 */
const SIEGE = { alarm: 0.9, /** no fighters for a capital that falls anyway */ lost: 1.5, wings: ["B", "A"] as PowerId[],
  /** The forecast win chance at which a counterattack counts as clearing a besieging stack, and the battles rolled for it. */
  clear: 0.8, trials: 100,
  /** The posts each power answers for. Any territory would do; only Moscow is measured. */
  posts: { R: ["muscovy"] } as Partial<Record<PowerId, string[]>> };
interface Siege { /** the capital, or another victory territory */ cap: string; owner: PowerId; by: PowerId; foes: Unit[]; winter: boolean }
const movesBefore = (a: PowerId, b: PowerId, now: PowerId) => {
  const n = POWERS.length, at = (p: PowerId) => (RULES.factions[p].order - RULES.factions[now].order + n) % n || n;
  return at(a) < at(b);
};
/** The strongest attack one enemy power could make on its next turn on `cap`; null when there is none. */
export function siegeOf(s: GameState, cap: string): Siege | null {
  if (s.owners[cap] === "N") return null;
  const owner = s.owners[cap] as PowerId, t = powerTeam(owner);
  if (t !== "Allies" || hostileAt(s, cap, t).length) return null;
  let worst: Siege | null = null, most = 0;
  for (const [q, foes] of threatsBy(s, cap, t, undefined, true, false)) {
    if (!foes.some(isLand)) continue;
    const by = q as PowerId, round = RULES.factions[by].order > RULES.factions[s.active].order ? s.round : s.round + 1;
    const x = power(foes, true);
    if (round <= s.toggles.turn_limit && x > most) { most = x; worst = { cap, owner, by, foes, winter: owner === "R" && abilities(s) && seasonOf(round).winter }; }
  }
  return worst;
}
export const siegeOdds = (g: Siege, guards: Unit[], foes = g.foes) => { const d = power(guards, false, g.winter); return !foes.length ? 0 : d <= 0 ? 99 : Math.sqrt(power(foes, true) / d); };
/** Who stands in the capital, and the troops its owner has bought (on its own turn) and can place there. */
export function siegeGuards(s: GameState, g: Siege): Unit[] {
  const bought = s.active === g.owner && s.heldHubs.includes(g.cap) ? s.reserve[g.owner].filter((x) => def(x).dom === "land").slice(0, hubCapacity(s, g.cap)) : [];
  return [...unitsAt(s, g.cap).filter((u) => unitTeam(u) === powerTeam(g.owner) && !isShip(u)), ...recruits(s, g.cap, bought)];
}
/** The active power's own posts that would probably not hold against the next blow. */
function ownSieges(s: GameState): Siege[] {
  return (SIEGE.posts[s.active] ?? []).flatMap((loc) => {
    const g = s.owners[loc] === s.active ? siegeOf(s, loc) : null;
    return g && siegeOdds(g, siegeGuards(s, g)) > SIEGE.alarm ? [g] : [];
  });
}
/** Troops outside the capital that can march in this turn, less those that keep another enemy power (Japan) from taking the ground they stand on. */
function siegeRelief(s: GameState, g: Siege): Unit[] {
  const t = powerTeam(g.owner), near = new Set(walkNeighbors(s, g.cap));
  const far = new Set([...near].flatMap((n) => walkNeighbors(s, n)));
  const able = s.units.filter((u) => u.owner === g.owner && isLand(u) && !u.loadedOn && u.moves > 0 && u.loc !== g.cap && !hostileAt(s, u.loc, t).length
    && (near.has(u.loc) || (def(u.type).move > 1 && far.has(u.loc))) && reachable(s, u, "noncombat").has(g.cap));
  const keep = new Set<string>();
  for (const loc of new Set(able.map((u) => u.loc))) {
    let foes: Unit[] = [];
    for (const [q, us] of threatsBy(s, loc, t)) if (q !== g.by && us.some(isLand) && power(us, true) > power(foes, true)) foes = us;
    if (!foes.length) continue;
    const mine = able.filter((u) => u.loc === loc), stay = unitsAt(s, loc).filter((u) => unitTeam(u) === t && !isShip(u) && !mine.includes(u));
    const holds = holders(mine).sort((a, b) => def(b.type).def_ / def(b.type).cost - def(a.type).def_ / def(a.type).cost || a.id.localeCompare(b.id));
    if (odds(foes, [...stay, ...holds]) > 1) continue; // lost either way: better in the capital
    for (const u of holds) { if (odds(foes, stay) <= 1) break; stay.push(u); keep.add(u.id); }
  }
  return able.filter((u) => !keep.has(u.id));
}
/** Of `guards`, those who can still move (`able`) and that the capital can't spare, the best defenders for their price first. */
function siegeHeld(s: GameState, g: Siege, guards: Unit[], able: (u: Unit) => boolean): Set<string> {
  const worth = (u: Unit) => def(u.type).def_ / def(u.type).cost, can = (u: Unit) => u.owner === s.active && u.moves > 0 && able(u);
  const stay = guards.filter((u) => !can(u)), held = new Set<string>();
  for (const u of guards.filter(can).sort((a, b) => worth(b) - worth(a) || a.id.localeCompare(b.id))) {
    if (siegeOdds(g, stay) <= SIEGE.alarm) break;
    stay.push(u); held.add(u.id);
  }
  return held;
}
/** The same state with the `held` units standing still. */
const standing = (s: GameState, held: Set<string>): GameState => ({ ...s, units: s.units.map((u) => (held.has(u.id) ? { ...u, moves: 0 } : u)) });
/**
 * Does this attack deal with the besiegers, so that what is left of them is no danger to those who stay? Only an attack that
 * will probably clear the ground it falls on (`SIEGE.clear`) counts. An attack goes in one origin at a time: the rest of it is
 * what `pick`, the bot's own choice, sends to the same place next, counted only once the rules accept the move. The strongest
 * enemy power left after that may be another one, so the danger is measured afresh over all of them.
 */
export function liftsSiege(s: GameState, g: Siege, a: Action, pick: (s: GameState) => Action): boolean {
  if (a.type !== "move") return false;
  const to = a.to, t = powerTeam(g.owner);
  if (!g.foes.some((u) => u.loc === to)) return false;
  const safe = (going: Set<string>) => {
    const v: GameState = { ...s, units: s.units.filter((u) => !going.has(u.id) && (u.loc !== to || unitTeam(u) === t)) }, left = siegeOf(v, g.cap);
    return !left || siegeOdds(left, siegeGuards(v, left)) <= SIEGE.alarm;
  };
  if (!safe(new Set(a.unitIds))) return false;
  const going = new Set<string>();
  let v = s, next: Action = a;
  try {
    for (let i = 0; i < 12; i++) {
      v = apply(v, next);
      if (next.type === "move") for (const id of next.unitIds) going.add(id);
      projected = null;
      const now = v;
      next = withUnitIndex(now, () => pick(now));
      if (next.type !== "lossOrder" && !(next.type === "move" && next.to === to)) break;
    }
  } catch { /* a refused move is not part of the attack: judge it by what was accepted */ }
  projected = null;
  return going.size > 0 && safe(going) && forecast(s, s.units.filter((u) => going.has(u.id)), to, SIEGE.trials).win >= SIEGE.clear;
}
/** The UK and the US fly fighters into an ally's besieged capital, one at a time until it should hold. */
export function siegeWingStep(s: GameState): Action | null {
  const p = s.active, t = powerTeam(p);
  if (!SIEGE.wings.includes(p)) return null;
  for (const owner of POWERS) {
    if (owner === p || powerTeam(owner) !== t || s.owners[CAPITALS[owner]] !== owner) continue;
    const g = siegeOf(s, CAPITALS[owner]);
    if (!g) continue;
    const guards = siegeGuards(s, g);
    if (siegeOdds(g, guards) <= SIEGE.alarm) continue;
    // an ally that moves before the blow falls first brings home its troops next door; what it may buy is not counted
    if (movesBefore(owner, g.by, p)) {
      const near = new Set(walkNeighbors(s, g.cap));
      const turn: GameState = { ...s, active: owner, phase: "noncombat", units: s.units.map((u) => (u.owner === owner ? { ...u, moves: def(u.type).move, attackMoved: undefined, fought: undefined } : u)) };
      guards.push(...siegeRelief(turn, g).filter((u) => near.has(u.loc)));
      if (siegeOdds(g, guards) <= SIEGE.alarm) continue;
    }
    const able = s.units.filter((u) => u.owner === p && u.type === "fighter" && u.loc !== g.cap && u.moves > 0 && !neededHere(s, u) && moveTargets(s, u, true).has(g.cap));
    if (able.length && siegeOdds(g, [...guards, ...able]) <= SIEGE.lost) return move([able[0]!], g.cap);
  }
  return null;
}
/** While an ally's capital is besieged: our fighters in it, which it would probably fall without, and the fighters needed where they are. Neither is called away. */
export function siegeWing(s: GameState): Set<string> {
  const out = new Set<string>(), t = powerTeam(s.active);
  if (SIEGE.wings.includes(s.active)) for (const owner of POWERS) {
    if (owner === s.active || powerTeam(owner) !== t) continue;
    const fighters = s.units.filter((u) => u.owner === s.active && u.type === "fighter" && u.moves > 0), cap = CAPITALS[owner];
    const g = fighters.length && s.owners[cap] === owner ? siegeOf(s, cap) : null;
    if (!g || siegeOdds(g, siegeGuards(s, g).filter((u) => u.owner !== s.active)) <= SIEGE.alarm) continue;
    for (const u of fighters) if (u.loc === cap || neededHere(s, u)) out.add(u.id);
  }
  return out;
}
/** Would our capital, a victory territory or a carrier group fall next turn without this fighter, and stand with it? */
function neededHere(s: GameState, u: Unit): boolean {
  const t = powerTeam(s.active), here = unitsAt(s, u.loc).filter((x) => unitTeam(x) === t);
  if (isSea(u.loc)) {
    if (!u.loadedOn) return false;
    const foes = strikeAt(s, u.loc, t), fleet = [...here, ...s.units.filter((x) => x.loc === u.loc && x.loadedOn && isAir(x) && unitTeam(x) === t)];
    return foes.length > 0 && odds(foes, fleet) <= 1 && odds(foes, fleet.filter((x) => x !== u)) > 1;
  }
  if (regionTeam(s, u.loc) !== t || !(RULES.regions[u.loc]!.vp > 0 || CAPITALS_SET.has(u.loc))) return false;
  const foes = guardThreat(s, u.loc, t), men = here.filter((x) => !isShip(x));
  return foes.length > 0 && odds(foes, men) <= 1.2 && odds(foes, men.filter((x) => x !== u)) > SIEGE.alarm;
}

/** Units of ours that could join an attack on `loc` this attack-move phase. */
function canReach(s: GameState, movable: Map<string, Set<string>>, loc: string): Unit[] {
  return s.units.filter((u) => movable.get(u.id)?.has(loc));
}

const move = (units: Unit[], to: string): Action => ({ type: "move", unitIds: units.map((u) => u.id), to });
/** Move one origin's worth of `units` to `to`; the rest follow on the next call. */
const moveGroup = (units: Unit[], to: string): Action => move(units.filter((u) => u.loc === units[0]!.loc && !!u.loadedOn === !!units[0]!.loadedOn), to);

/** Where every one of our units could move right now. */
function movement(s: GameState): Map<string, Set<string>> {
  const out = new Map<string, Set<string>>();
  const settled = counting(s); // units sent to a fight that decides the points check stay in it
  for (const u of s.units) {
    if (u.owner !== s.active || u.raidPending || (u.moves <= 0 && !u.loadedOn)) continue;
    if (settled && u.from !== u.loc && !u.loadedOn && !isSea(u.loc) && hostileAt(s, u.loc, unitTeam(u) as Team).length) continue;
    const m = moveTargets(s, u, true);
    if (m.size) out.set(u.id, new Set(m.keys()));
  }
  return out;
}
/** Would an aircraft that flies to `loc` still have the range to get somewhere safe afterwards? */
function flightHome(s: GameState, u: Unit, loc: string): boolean {
  const r = reachable(s, u).get(loc);
  if (!r) return false;
  const left = u.moves - r.cost;
  const t = unitTeam(u) as Team;
  let ring = [loc];
  const seen = new Set(ring);
  for (let step = 0; step < left; step++) {
    const next: string[] = [];
    for (const c of ring) {
      const ns = isSea(c) ? [...seaNeighbors(c), ...coastRegions(c)] : [...landNeighborsAll(c), ...regionCoast(c)];
      for (const n of ns) {
        if (seen.has(n)) continue;
        seen.add(n); next.push(n);
        if (n !== loc && !isSea(n) && regionTeam(s, n) === t && !hostileAt(s, n, t).length && !s.takenThisTurn?.includes(n)) return true; // fresh captures are no landing (R042-16)
        if (isSea(n) && unitsAt(s, n).some((c2) => c2.type === "carrier" && unitTeam(c2) === t && freeSlot(s, c2, "air", u.type))) return true;
      }
    }
    ring = next;
  }
  return false;
}

/**
 * Play out an attack on `loc` by `units` (plus anything of ours already there) a few dozen times. The quick odds
 * above are fine for ranking; a battle that decides a front is worth rolling properly. For a landing (`ashore`), `hold` is
 * the chance of winning with a ground unit left to take the shore: the cheap troops fall first, and aircraft that win
 * alone capture nothing.
 */
interface Forecast { win: number; gain: number; loss: number; hold: number; /** Our carriers still afloat, on average. */ decks: number; /** Our survivors by type, on average over every trial. */ left: Partial<Record<UnitType, number>>;
  /** The share of the garrison standing when it is not wiped out. */ foes: number }
function forecast(s: GameState, units: Unit[], loc: string, trials = 40, ashore = false): Forecast {
  const ids = new Set(units.map((u) => u.id));
  // only the two armies matter, and a small state is quick to copy for each trial (troops still afloat go ashore)
  // (the war's records are written by a battle, never read by one, so they needn't be copied either)
  const g: GameState = { ...s, ...NO_RECORDS, units: s.units.filter((u) => ids.has(u.id) || u.loc === loc).map((u) => (ids.has(u.id) ? { ...u, loc, from: u.loc, ...(ashore ? { loadedOn: undefined } : {}) } : u)) };
  // the same battle asked again within a turn (each step re-plans) is answered from memory: the key holds everything
  // the forecast reads, so the answer is the one a fresh roll-out would give
  const key = JSON.stringify([loc, trials, ashore, s.rng, s.round, s.active, s.owners[loc], s.battles[loc] ?? null, s.tech, s.policy, s.bombardPick ?? null,
    s.toggles, effectiveLossOrder(s, loc), g.units]);
  const hit = FORECASTS.get(key);
  if (hit) return hit;
  let out: Forecast;
  // no battle there (nothing to fight): the forecast refuses; the bot reads that as no gain, as it always has
  try {
    const r = simulateBattle(g, loc, trials);
    let hold = r.win;
    if (ashore && r.win > 0 && !(isPoint(loc) && surelyLand(s, loc, g.units, r)) && g.units.some((u) => u.owner === s.active && u.loc === loc && isAir(u))) {
      // the forecast reports survivors only on average, so the same battles are played again one at a time
      hold = 0;
      for (let i = 0; i < trials; i++) {
        const one = simulateBattle({ ...g, rng: (g.rng + 104729 * i) >>> 0 }, loc, 1);
        if (one.win && Object.keys(one.attSurv).some((k) => def(k as UnitType).dom === "land")) hold += 1 / trials;
      }
    }
    out = { win: r.win, gain: r.defLossCost, loss: r.attLossCost, hold, decks: r.attSurv.carrier ?? 0, left: r.attSurv,
      foes: r.win < 1 ? Math.min(1, sum(r.defSurv) / Math.max(1, sum(r.defStart)) / (1 - r.win)) : 0 };
  } catch { out = { win: 0, gain: 0, loss: 0, hold: 0, decks: 0, left: {}, foes: 1 }; }
  if (FORECASTS.size >= 400) FORECASTS.clear();
  FORECASTS.set(key, out);
  return out;
}
const FORECASTS = new Map<string, Forecast>();
const NO_RECORDS: Partial<GameState> = { log: [], diary: [], history: [], chat: [], lastReport: undefined, lastResearch: undefined, war: undefined, warBattles: undefined, luck: undefined, profit: undefined };
const sum = (n: Partial<Record<UnitType, number>>) => Object.values(n).reduce((a, x) => a + x, 0);
const landIn = (n: Partial<Record<UnitType, number>>) => Object.entries(n).reduce((a, [k, x]) => a + (def(k as UnitType).dom === "land" ? x : 0), 0);

/**
 * Victory territories: take them to keep them (0.4.9, rule A-02). An attack on one counts for the chance that a ground
 * unit is left to capture it, and for whether those left could stand up to the enemy seats that still move this round.
 *  - `sure`: the capture chance wanted before troops or aircraft go to another fight instead;
 *  - `take`: the least capture chance a fresh attack needs (unless a city either way decides the war: vpNerve);
 *  - `lost`: what a capture that will be retaken at once is worth;
 *  - `many`: ground units left after an average win that make the capture as sure as the win (at 5 a win without any was
 *    at most 2% of wins in mixed battles; at 3 it was up to 11%);
 *  - `order`: capture chance a loss order that spends aircraft before the last troops must add to be used.
 * Every use is behind isPoint, so attacks, garrisons and placement anywhere else are judged as before.
 */
const HOLD = { sure: 0.8, take: 0.5, lost: 0.6, many: 5, order: 0.05 };
const isPoint = (loc: string) => !isSea(loc) && RULES.regions[loc]!.vp > 0;
const POINTS = Object.keys(RULES.regions).filter(isPoint);
/** What each enemy seat still to move before the round check could bring against `loc`, in seat order, boats included; empty when none could occupy it. */
function replyWaves(s: GameState, loc: string): Unit[][] {
  const t = powerTeam(s.active), later = POWERS.slice(POWERS.indexOf(s.active) + 1).filter((q) => powerTeam(q) !== t);
  if (!later.length) return [];
  const by = threatsBy(s, loc, t, undefined, true);
  const waves = later.map((q) => by.get(q) ?? []).filter((us) => us.length);
  return waves.some((us) => us.some(isLand)) ? waves : [];
}
/** Would `left` still hold after those waves? Each wears the garrison down by its strength (Lanchester); it falls once worn out with troops still to come in. */
function outlasts(left: Unit[], waves: Unit[][]): boolean {
  if (!waves.length) return true;
  let rest = power(left, false);
  if (rest <= 0) return false;
  for (let i = 0; i < waves.length; i++) {
    rest -= power(waves[i]!, true);
    if (rest < 0 && waves.slice(i).some((us) => us.some(isLand))) return false;
  }
  return true;
}
/**
 * Could the next seats, up to the first enemy one, really put a ground unit into `loc` this round once we have cleared it?
 * threatsBy only finds who is near; the move itself is then looked up as that seat will have it (borders, the neutral
 * fee, ice, canals and ships in the way; a transport of someone else's stays where it is).
 */
function allyFollows(s: GameState, loc: string): boolean {
  const t = powerTeam(s.active), next: PowerId[] = [];
  for (const q of POWERS.slice(POWERS.indexOf(s.active) + 1)) { if (powerTeam(q) !== t) break; next.push(q); }
  if (!next.length) return false;
  const by = threatsBy(s, loc, t === "Axis" ? "Allies" : "Axis"), foes = new Set(hostileAt(s, loc, t));
  return next.some((q) => {
    const near = (by.get(q) ?? []).filter((u) => isLand(u) && !isAAType(u.type));
    if (!near.length) return false;
    const fresh = (u: Unit): Unit => ({ ...u, from: u.loc, moves: def(u.type).move, m0: def(u.type).move, attackMoved: undefined, unloaded: false, offloaded: false, loadedFrom: undefined, landedAt: undefined, fought: undefined, navalFought: false });
    const g: GameState = { ...s, active: q, phase: "combat_move", battles: {}, engaged: undefined, takenThisTurn: [], neutralPaid: [], units: s.units.filter((u) => !foes.has(u)).map((u) => (u.owner === q ? fresh(u) : u)) };
    if (neutralEntryBlock(g, loc)) return false;
    return near.some((u) => {
      if (!u.loadedOn) return moveTargets(g, g.units.find((x) => x.id === u.id)!, true).has(loc);
      const tr = g.units.find((x) => x.id === u.loadedOn);
      if (!tr || isIcedIn(g, tr) || RULES.regions[loc]!.closed) return false;
      const sail = tr.owner === q ? moveTargets(g, tr, true) : null;
      return regionCoast(loc).some((z) => (z === tr.loc || !!sail?.has(z)) && !hostileAt(g, z, t).length);
    });
  });
}
/** A loss order that spends our aircraft before the dearest kind of troops we have at `loc`, or null with no aircraft there. */
function groundLast(s: GameState, loc: string, going: Unit[]): UnitType[] | null {
  const ours = [...going, ...s.units.filter((u) => u.owner === s.active && u.loc === loc && !going.includes(u))];
  const order = effectiveLossOrder(s, loc), kinds = order.filter((x) => def(x).dom === "land" && !isAAType(x) && ours.some((u) => u.type === x));
  if (!kinds.length || !ours.some(isAir)) return null;
  const last = kinds.reduce((a, b) => (def(b).cost >= def(a).cost ? b : a));
  return [...order.filter((x) => x !== last && x !== "transport"), last];
}
/** Is a win at a victory territory a capture without rolling again: do troops fall last there, or are a good few left on average? */
function surelyLand(s: GameState, loc: string, there: Unit[], r: ReturnType<typeof simulateBattle>): boolean {
  const last = effectiveLossOrder(s, loc).filter((x) => there.some((u) => u.owner === s.active && u.type === x)).at(-1);
  const troops = Object.entries(r.attSurv).reduce((n, [k, v]) => n + (def(k as UnitType).dom === "land" ? v : 0), 0);
  return (!!last && def(last).dom === "land") || troops >= HOLD.many * r.win;
}
const orderedAt = (s: GameState, loc: string, order: UnitType[]): GameState => ({ ...s, lossOrders: { ...s.lossOrders, [loc]: order } });
/** The chance that attacking the victory territory `loc` with `units` (and what we have there) gains the point, and whether it would last the round. */
interface Capture { chance: number; held: boolean }
function capture(s: GameState, units: Unit[], loc: string, waves = replyWaves(s, loc)): Capture {
  if (!hostileAt(s, loc, powerTeam(s.active)).length) {
    const walk = [...units, ...s.units.filter((u) => u.owner === s.active && u.loc === loc && !units.includes(u))].filter((u) => isLand(u) && !isAAType(u.type));
    return { chance: walk.length ? 1 : 0, held: outlasts(walk, waves) };
  }
  const plain = forecast(s, units, loc, 40, true);
  let f = plain;
  const order = f.hold < HOLD.sure && f.hold < f.win ? groundLast(s, loc, units) : null;
  if (order) { const g = forecast(orderedAt(s, loc, order), units, loc, 40, true); if (g.hold >= f.hold + HOLD.order) f = g; }
  // the troops left after an average win
  const left: Unit[] = [];
  if (f.win > 0 && waves.length) for (const [type, n] of Object.entries(f.left)) if (def(type as UnitType).dom === "land" && !isAAType(type as UnitType)) {
    for (let i = 0; i < Math.round(n / f.win); i++) left.push({ id: `${type}${i}`, type: type as UnitType, owner: s.active, loc, dmg: 0 } as Unit);
  }
  return { chance: plain.win > f.hold && allyFollows(s, loc) ? plain.win : f.hold, held: outlasts(left, waves) };
}
/** A quick look (no dice) at whether what `force` would have left of its troops at `loc`, winning at odds `o`, stands up to the reply. */
function lasts(s: GameState, loc: string, force: Unit[], o: number): boolean {
  const waves = replyWaves(s, loc);
  if (!waves.length) return true;
  const troops = force.filter((u) => isLand(u) && !isAAType(u.type)).sort((a, b) => def(b.type).cost - def(a.type).cost);
  const left = troops.slice(0, Math.max(1, Math.round(troops.length * Math.sqrt(Math.max(0.1, 1 - 1 / (o * o))))));
  return outlasts(left, waves);
}
/**
 * How many of `n` groups to send at the victory territory `loc`, at least `least`: the fewest that take it for sure and
 * hold it through the enemy's reply; if all of them couldn't hold it, the fewest that take it for sure; else all.
 */
function enoughFor(s: GameState, loc: string, n: number, least: number, force: (k: number) => Unit[]): number {
  const waves = replyWaves(s, loc), at = (k: number) => capture(s, force(k), loc, waves);
  const all = at(n);
  if (all.chance < HOLD.sure) return n;
  const foe = hostileAt(s, loc, powerTeam(s.active));
  // odds this short are never sure: no need to roll them
  const there = s.units.filter((u) => u.owner === s.active && u.loc === loc && !u.loadedOn);
  const good = (k: number) => { if (odds([...new Set([...there, ...force(k)])], foe, 0, { s, loc }) < 1) return false; const c = at(k); return c.chance >= HOLD.sure && (c.held || !all.held); };
  let lo = Math.max(1, least), hi = n;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (good(mid)) hi = mid; else lo = mid + 1; }
  return hi;
}
/** `pick` with as many more of `force` as the victory territory `loc` takes (enoughFor): troops first, cheapest first, then aircraft. */
function pressed(s: GameState, loc: string, force: Unit[], pick: Unit[] = []): Unit[] {
  const more = force.filter((u) => !pick.includes(u)).sort((a, b) => Number(isAir(a)) - Number(isAir(b)) || def(a.type).cost - def(b.type).cost || a.id.localeCompare(b.id));
  const line = [...pick, ...more];
  return line.slice(0, enoughFor(s, loc, line.length, pick.length, (k) => line.slice(0, k)));
}
/** The forecast of an attack. A win at a victory territory counts only when it is at least as likely as not to gain the point. */
function outlook(s: GameState, units: Unit[], loc: string): Forecast {
  const f = forecast(s, units, loc);
  if (!isPoint(loc) || f.win <= 0) return f;
  const { chance } = capture(s, units, loc, []);
  return chance >= HOLD.take ? f : { ...f, win: Math.min(f.win, chance) };
}
/** A fight begun for a victory territory gets what it still needs to capture and keep it before any new one is opened. */
function concentrateStep(s: GameState): Action | null {
  const p = s.active, t = powerTeam(p);
  const seen = new Map<string, Set<string>>();
  for (const loc of POINTS) {
    if (!hostileAt(s, loc, t).length || !s.units.some((u) => u.owner === p && u.loc === loc && u.from !== loc && !u.loadedOn && isLand(u))) continue;
    const now = capture(s, [], loc);
    if (now.chance >= HOLD.sure && now.held) continue;
    const able = strikers(s, loc, seen).filter((u) => u.loc !== loc);
    const more = [...able.filter(isAir), ...spare(s, able.filter(isLand), t, loc)];
    if (!more.length) continue;
    const all = capture(s, more, loc);
    // nothing in reach saves it, or makes a difference to it
    if (all.chance < HOLD.take || (now.chance >= HOLD.sure ? !all.held : all.chance < now.chance + HOLD.order)) continue;
    return moveGroup(pressed(s, loc, more), loc);
  }
  return null;
}
/** The last word on a fight for a victory territory, once every attack move is made: aircraft fall before the last troops when that captures it more often. */
function captureOrderStep(s: GameState): Action | null {
  for (const loc of POINTS) {
    if (!hostileAt(s, loc, powerTeam(s.active)).length || !s.units.some((u) => u.owner === s.active && u.loc === loc && !u.loadedOn && isLand(u))) continue;
    const order = groundLast(s, loc, []);
    const counted = countedOrder(s, loc, order);
    if (counted !== undefined) { if (counted) return { type: "lossOrder", loc, order: counted }; continue; }
    if (!order || order.join() === effectiveLossOrder(s, loc).filter((x) => x !== "transport").join()) continue;
    const now = forecast(s, [], loc, 40, true);
    if (now.hold + HOLD.order > now.win) continue; // winning is capturing already
    const spent = forecast(orderedAt(s, loc, order), [], loc, 40, true);
    // with an ally to walk in after us, clearing it matters as much as holding it
    // (whether the check is at stake can turn on the order itself, so an order the count would answer by replacing one, here
    // or at another fight, is never set: the two would swap orders for ever. Set this way, the count has nothing more to
    // say afterwards, and each of its own changes raises our chance, so the orders always settle.)
    if (spent.hold >= now.hold + HOLD.order && (spent.win >= now.win - HOLD.order || !allyFollows(s, loc)) && !countReplaces(orderedAt(s, loc, order))) return { type: "lossOrder", loc, order };
  }
  return null;
}
/** Would the count (countedOrder) replace the loss order at any fight for a victory territory, as the orders stand in `s`? */
function countReplaces(s: GameState): boolean {
  return POINTS.some((loc) => hostileAt(s, loc, powerTeam(s.active)).length > 0 && s.units.some((u) => u.owner === s.active && u.loc === loc && !u.loadedOn && isLand(u))
    && !!countedOrder(s, loc, groundLast(s, loc, [])));
}
/** Every unit of ours that could fight at `loc` this phase and still come home (aircraft). */
function strikers(s: GameState, loc: string, seen: Map<string, Set<string>>): Unit[] {
  // only troops within two marches can get there, so the costly move search is spared the rest
  const near = new Set([loc, ...walkNeighbors(s, loc)]);
  for (const n of [...near]) for (const m of walkNeighbors(s, n)) near.add(m);
  const settled = counting(s); // as in movement: units sent to a fight elsewhere stay in it
  return s.units.filter((u) => !(settled && u.loc !== loc && u.from !== u.loc && !isSea(u.loc) && hostileAt(s, u.loc, unitTeam(u) as Team).length))
    .filter((u) => u.owner === s.active && !u.raidPending && u.moves > 0 && !u.loadedOn && !isAAType(u.type) && def(u.type).atk > 0 && (isAir(u) || (isLand(u) && near.has(u.loc))))
    .filter((u) => (seen.get(u.id) ?? seen.set(u.id, new Set(moveTargets(s, u, true).keys())).get(u.id)!).has(loc) && (!isAir(u) || flightHome(s, u, loc)));
}
/** Odds and trade wanted before throwing everything at an army parked beside our capital or a facility. */
const COUNTER = { win: 0.55, trade: 1.5 };
/** Odds wanted before going all-in on an enemy capital. */
const CAPITAL_WIN = VP_STRIKE.win;
/** Odds wanted to throw an enemy off one of our own victory cities, and how it ranks (above a capital assault). */
const RETAKE = { win: 0.7, score: 150, /** chance of taking the city at which no more guards are called from elsewhere, if what is left would also last the reply */ home: 0.9, /** and the margin in strength the capital's army brings to a beachhead */ mass: 1.6 };
/** Is `units` enough to take `loc` back and keep it through the enemy's reply? */
function retaken(s: GameState, units: Unit[], loc: string): boolean {
  const c = capture(s, units, loc);
  return c.chance >= RETAKE.home && c.held;
}
/**
 * The force that retakes our own capital: the aircraft and troops free to leave, then the guards of other cities, the
 * poorest defenders first, and only until the city is clearly taken and what is left would last the reply (`retaken`).
 * What stays keeps the city it stands in: France
 * stripped bare to free Berlin fell to the next landing in a third of the games where that was tried.
 */
function homeForce(s: GameState, loc: string, free: Unit[], able: Unit[], committed: Unit[] = []): Unit[] {
  const pick = [...free];
  const guards = able.filter((u) => !free.includes(u))
    .sort((a, b) => def(a.type).def_ / def(a.type).cost - def(b.type).def_ / def(b.type).cost || def(b.type).atk - def(a.type).atk || a.id.localeCompare(b.id));
  for (const g of guards) {
    if ([...committed, ...pick].some(isLand) && retaken(s, [...committed, ...pick], loc)) break;
    pick.push(g);
  }
  return pick;
}
/** Russia's opportunity strikes (#267 item 6): defenders worth at most `thin` credits, at `win` forecast odds. */
const RUSSIA = { power: "R" as PowerId, thin: 25, win: 0.8, score: 40 };
/**
 * Decisive land blows, made before anything else: storm an enemy capital the dice clearly favour, and smash an enemy
 * army that has parked beside our capital or one of our facilities when the odds and the trade are good. Once
 * begun, everything in reach joins.
 */
function strikeStep(s: GameState): Action | null {
  const p = s.active, t = powerTeam(p);
  const posts = Object.keys(facilityMap(s)).filter((id) => s.owners[id] === p).concat(CAPITALS[p]).filter((id) => s.owners[id] === p);
  const goals = new Map<string, (f: ReturnType<typeof forecast>) => number | null>();
  const seen = new Map<string, Set<string>>();
  for (const post of posts) for (const n of walkNeighbors(s, post)) {
    if (isSea(n) || s.owners[n] === "N" || regionTeam(s, n) === t || !hostileAt(s, n, t).some(isLand)) continue;
    goals.set(n, (f) => (f.win >= COUNTER.win && f.gain >= f.loss * COUNTER.trade ? f.gain - f.loss : null));
  }
  for (const q of POWERS) {
    const cap = CAPITALS[q];
    if (powerTeam(q) === t || s.owners[cap] === "N" || regionTeam(s, cap) === t) continue;
    goals.set(cap, (f) => (f.win >= (p === PACIFIC.power ? US.capitalWin : CAPITAL_WIN) ? 100 + f.gain - f.loss : null));
  }
  // #267 item 3: a beachhead on one of our own victory cities (France, Italy) is thrown back first, at good odds,
  // whatever the trade: skilled Germany retook France the turn after every landing
  const retake = new Set<string>();
  for (const [r, g] of Object.entries(RULES.regions)) {
    if (!g.vp || g.owner !== p || isSea(r) || !hostileAt(s, r, t).some((u) => isLand(u) && !isAAType(u.type))) continue;
    retake.add(r);
    goals.set(r, (f) => (f.win >= RETAKE.win ? RETAKE.score + f.gain - f.loss : null));
  }
  // #267 item 6: Russia hits thin enemy ground beside its own (Poland, the Balkans, the Caucasus) at good odds instead of
  // sitting on its infantry; a detachment goes, not the whole army
  const thin = new Set<string>();
  if (p === RUSSIA.power) for (const r of Object.keys(RULES.regions)) {
    if (goals.has(r) || s.owners[r] === "N" || regionTeam(s, r) === t || !walkNeighbors(s, r).some((n) => s.owners[n] === p)) continue;
    const foes = hostileAt(s, r, t);
    if (!foes.some(isLand) || cost(foes) > RUSSIA.thin) continue;
    thin.add(r);
    const inc = RULES.regions[r]!.income;
    goals.set(r, (f) => (f.win >= RUSSIA.win && f.gain + inc * 2 >= f.loss ? RUSSIA.score + f.gain - f.loss + inc * 3 : null));
  }
  // a blow already begun and not a walkover: bring up the rest
  for (const loc of goals.keys()) {
    const committed = s.units.filter((u) => u.owner === p && u.loc === loc && u.from !== loc && !u.loadedOn);
    if (!committed.some(isLand) || odds(committed, hostileAt(s, loc, t)) >= 1.6) continue;
    let more = spare(s, strikers(s, loc, seen), t, loc).filter((u) => u.loc !== loc);
    // our own capital in enemy hands: the guards of other cities come too, as many as it takes
    if (loc === CAPITALS[p] && retake.has(loc)) more = homeForce(s, loc, more, strikers(s, loc, seen).filter((u) => u.loc !== loc), committed);
    // an opportunity strike tops up its detachment, no more
    if (thin.has(loc)) more = detachment([...committed, ...more], hostileAt(s, loc, t), null).filter((u) => more.includes(u));
    if (more.length) return moveGroup(more, loc);
  }
  let best: { loc: string; units: Unit[]; score: number } | null = null;
  for (const [loc, worth] of goals) {
    if (thin.has(loc) && s.units.some((u) => u.owner === p && u.loc === loc && u.from !== loc && isLand(u))) continue;
    const able = strikers(s, loc, seen);
    let units = [...able.filter((u) => !isLand(u)), ...spare(s, able.filter(isLand), t, loc)];
    // our own capital in enemy hands is worth another city's guard: when the troops free to leave cannot retake it,
    // everything in reach goes (a player who lands on Berlin while Germany's army is away must not keep it)
    const home = loc === CAPITALS[p] && retake.has(loc);
    // once troops are on their way home, the step above decides who else follows
    if (home && s.units.some((u) => u.owner === p && u.loc === loc && u.from !== loc && isLand(u))) continue;
    if (home && (!units.some(isLand) || odds(units, hostileAt(s, loc, t), 0, { s, loc }) < 0.85)) units = homeForce(s, loc, units, able);
    const beach = retake.has(loc) && !home && t === "Axis";
    if (beach && (!units.some(isLand) || odds(units, hostileAt(s, loc, t), 0, { s, loc }) < 0.85)) units = beachForce(s, loc, units, able, t);
    if (!units.some(isLand)) continue;
    // cheap screen before the dice
    if (odds(units, hostileAt(s, loc, t), 0, { s, loc }) < 0.85) continue;
    // Germany's field army isn't a fire brigade: an army at the door gets what it takes, not the whole stack
    const all = units;
    if ((p === FIELD_ARMY.power && !CAPITALS_SET.has(loc)) || thin.has(loc)) units = detachment(units, hostileAt(s, loc, t), mainStack(s));
    if (isPoint(loc) && units.length < all.length) units = pressed(s, loc, all, units);
    let score = worth(outlook(s, units, loc));
    // a beachhead the detachment can't clear gets everything that can come
    if (score === null && retake.has(loc) && units.length < all.length) { units = all; score = worth(outlook(s, units, loc)); }
    if (score === null && home && units.length < able.length) { units = homeForce(s, loc, units, able); score = worth(outlook(s, units, loc)); }
    // a beachhead on one of our victory cities that the troops free to leave cannot clear: the capital's army joins
    if (score === null && beach) { const more = beachForce(s, loc, units, able, t); if (more.length > units.length) { units = more; score = worth(outlook(s, units, loc)); } }
    if (score !== null && (!best || score > best.score)) best = { loc, units, score };
  }
  if (!best) return null;
  return moveGroup(best.units, best.loc);
}

/**
 * Germany's field army (#267 round 2): its biggest stack of ground troops. Each turn it has one objective (Moscow,
 * else the biggest Russian army it can reach, else Russian income), attacks it only at good odds with a real army
 * left afterwards, and otherwise marches on Moscow. Small raids behind it get a detachment, never the whole stack.
 */
const FIELD_ARMY = { power: "G" as PowerId, rival: "R" as PowerId, goal: "muscovy", least: 40, win: 0.7, survive: 0.25 };
function mainStack(s: GameState, p: PowerId = s.active): string | null {
  const by = new Map<string, number>();
  for (const u of s.units) if (u.owner === p && isLand(u) && !u.loadedOn && !isAAType(u.type)) by.set(u.loc, (by.get(u.loc) ?? 0) + def(u.type).cost);
  let best: string | null = null;
  // the garrisons of home ground aren't the field army
  for (const [loc, v] of by) if (v >= FIELD_ARMY.least && !floorOf(p).includes(loc) && (!best || v > by.get(best)!)) best = loc;
  if (!best && by.get(CAPITALS[p]) !== undefined && by.get(CAPITALS[p])! >= FIELD_ARMY.least) best = CAPITALS[p];
  return best;
}
/** Marches (over ground anyone but neutrals can walk) from each region to `goal`. */
function marchesTo(s: GameState, goal: string): Map<string, number> {
  const d = new Map([[goal, 0]]);
  const q = [goal];
  for (let i = 0; i < q.length; i++) for (const n of walkNeighbors(s, q[i]!)) if (!d.has(n) && s.owners[n] !== "N") { d.set(n, d.get(q[i]!)! + 1); q.push(n); }
  return d;
}
/**
 * The smallest force that clearly beats `defenders`: about two attackers per defender plus one, at odds that leave
 * little to chance. Troops from outside the field army go first, then the army's cheapest units, aircraft last.
 */
function detachment(able: Unit[], defenders: Unit[], stack: string | null): Unit[] {
  const n = defenders.filter((u) => !isAAType(u.type)).length;
  const rank = (u: Unit) => (isAir(u) ? 2 : u.loc === stack ? 1 : 0);
  const sorted = able.slice().sort((a, b) => rank(a) - rank(b) || def(a.type).cost - def(b.type).cost || a.id.localeCompare(b.id));
  const pick: Unit[] = [];
  for (const u of sorted) {
    if (pick.some(isLand) && pick.length >= 2 * n + 1 && odds(pick, defenders) >= 1.6) break;
    pick.push(u);
  }
  return pick;
}
/** The field army's blow for this turn, if its objective can be hit hard enough. */
function objectiveStep(s: GameState): Action | null {
  const p = s.active, t = powerTeam(p);
  if (p !== FIELD_ARMY.power) return null;
  const home = mainStack(s);
  if (!home) return null;
  const rival = FIELD_ARMY.rival;
  const seen = new Map<string, Set<string>>();
  // a blow already begun on the objective: the rest of the army follows
  for (const loc of new Set(s.units.filter((u) => u.owner === p && isLand(u) && !u.loadedOn && u.from === home && u.loc !== home && hostileAt(s, u.loc, t).length).map((u) => u.loc))) {
    const more = spare(s, strikers(s, loc, seen), t, loc).filter((u) => u.loc === home);
    if (more.length) return moveGroup(more, loc);
  }
  const cands: string[] = [];
  if (s.owners[FIELD_ARMY.goal] !== "N" && regionTeam(s, FIELD_ARMY.goal) !== t) cands.push(FIELD_ARMY.goal);
  // Russian armies: three or more troops, or any on Allied ground (a raid on ours is a detachment's job)
  const armies = new Map<string, number>();
  for (const u of s.units) if (u.owner === rival && isLand(u) && !u.loadedOn && !isAAType(u.type)) armies.set(u.loc, (armies.get(u.loc) ?? 0) + def(u.type).cost);
  const big = [...armies].filter(([loc]) => !isSea(loc) && (regionTeam(s, loc) !== t || hostileAt(s, loc, t).filter(isLand).length >= 3)).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  for (const [loc] of big) if (!cands.includes(loc)) cands.push(loc);
  const income = Object.keys(RULES.regions).filter((r) => s.owners[r] === rival && RULES.regions[r]!.income > 0 && !cands.includes(r))
    .sort((a, b) => RULES.regions[b]!.income - RULES.regions[a]!.income || a.localeCompare(b));
  cands.push(...income);
  let d: Map<string, number> | null = null;
  for (const loc of cands) {
    const able = strikers(s, loc, seen);
    if (!able.some((u) => u.loc === home && isLand(u))) continue;
    const units = [...able.filter((u) => !isLand(u)), ...spare(s, able.filter(isLand), t, loc)];
    if (!units.some((u) => u.loc === home && isLand(u))) continue;
    // a patch of income is only worth the army's march if it brings it nearer Moscow
    if (loc !== FIELD_ARMY.goal && !big.some(([l]) => l === loc)) {
      d ??= marchesTo(s, FIELD_ARMY.goal);
      if ((d.get(loc) ?? 99) >= (d.get(home) ?? 99)) continue;
    }
    const defenders = hostileAt(s, loc, t);
    if (defenders.length && odds(units, defenders, 0, { s, loc }) < 0.9) continue;
    const f = defenders.length ? outlook(s, units, loc) : { win: 1, gain: 0, loss: 0 };
    if (f.win < Math.max(FIELD_ARMY.win, vpBar(s, units, loc)) || f.loss > cost(units) * (1 - FIELD_ARMY.survive)) continue;
    const army = units.filter((u) => u.loc === home);
    return moveGroup(army, loc);
  }
  return null;
}
/** Noncombat: the field army, with no blow to strike, steps toward Moscow onto ground it can hold. */
function advanceStep(s: GameState): Action | null {
  const p = s.active, t = powerTeam(p);
  if (p !== FIELD_ARMY.power) return null;
  const home = mainStack(s);
  if (!home) return null;
  const d = marchesTo(s, FIELD_ARMY.goal);
  const here = d.get(home) ?? 99;
  const army = spare(s, s.units.filter((u) => u.owner === p && u.loc === home && isLand(u) && !u.loadedOn && u.moves > 0), t);
  if (!army.length) return null;
  const opts = walkNeighbors(s, home).filter((l) => !isSea(l) && (d.get(l) ?? 99) < here && regionTeam(s, l) === t && !hostileAt(s, l, t).length)
    .filter((l) => army.filter((u) => moveTargets(s, u, true).has(l)).length * 2 >= army.length)
    .filter((l) => { const foes = threatTo(s, l, t); return !foes.length || odds(foes, [...unitsAt(s, l).filter((x) => unitTeam(x) === t && !isShip(x)), ...army]) < 0.8; })
    .sort((a, b) => RULES.regions[b]!.income - RULES.regions[a]!.income || a.localeCompare(b));
  if (!opts[0]) return null;
  return move(army.filter((u) => moveTargets(s, u, true).has(opts[0]!)), opts[0]);
}

/**
 * A-03, the Axis plays for the points from the first round. Ground on the road to a victory territory the Axis does not
 * hold is worth more to it than its income: Turkey and the Levant are the road to Egypt, Burma and Persia the road to
 * India. A territory counts when taking it brings Axis ground a march nearer the victory territory, which must be within
 * `horizon` marches of Axis ground already; the nearer the door, the more it is worth. Enemy capitals are left out: the
 * road to Moscow is the field army's, and the others are stormed, not marched on.
 */
const ROAD = { horizon: 3, worth: 6, mass: 1.8, hope: 0.5 };
/** Victory territories the active Axis power could march on: not held by the Axis, not a capital, not Russia's (the war in
 * Russia is the field army's business and stays as it was), with ground of our own within `horizon` marches. `d` counts
 * marches from the territory, out to `reach`. */
function roadGoals(s: GameState, reach: number): { v: string; d: Map<string, number>; ours: number }[] {
  const p = s.active, t = powerTeam(p);
  const out: { v: string; d: Map<string, number>; ours: number }[] = [];
  for (const [v, g] of Object.entries(RULES.regions)) {
    if (!g.vp || isSea(v) || CAPITALS_SET.has(v) || (s.owners[v] !== "N" && regionTeam(s, v) === t)) continue;
    if (s.owners[v] === FIELD_ARMY.rival) continue;
    const d = new Map([[v, 0]]);
    const q = [v];
    for (let i = 0; i < q.length; i++) { const at = d.get(q[i]!)!; if (at >= reach) continue; for (const n of walkNeighbors(s, q[i]!)) if (!isSea(n) && !d.has(n)) { d.set(n, at + 1); q.push(n); } }
    let ours = 99;
    for (const [r, k] of d) if (k < ours && s.owners[r] === p) ours = k;
    if (ours <= ROAD.horizon) out.push({ v, d, ours });
  }
  return out;
}
function roadValues(s: GameState): Map<string, number> {
  const out = new Map<string, number>();
  const t = powerTeam(s.active);
  if (t !== "Axis") return out;
  for (const { v, d, ours } of roadGoals(s, ROAD.horizon))
    for (const [r, k] of d) if (k > 0 && k < ours && (s.owners[r] === "N" || regionTeam(s, r) !== t)) out.set(r, (out.get(r) ?? 0) + (ROAD.worth * RULES.regions[v]!.vp) / k);
  return out;
}

/**
 * A-03: the Axis sinks an invasion fleet before it sails. A sea zone within two transport moves of a victory coast the
 * Axis holds (France, Italy, Japan, Coastal China), with enemy transports under a battleship or carrier, is struck when the
 * engine's own forecast clearly favours it: it sinks most of the ships (`sunk`, by cost) for half their worth or less
 * (`trade`). The quick odds undervalue submarines against a fleet with no destroyer, so in 2,500 games Germany never
 * touched the US fleet off the East Coast that four submarines sink nine times in ten. Ships go alone if they are
 * enough, with aircraft that can fly home if not; once begun, the rest in reach follow while the trade stays good.
 */
const FLEET_STRIKE = { reach: 2 * TRANSPORT_REACH, trade: 2, sunk: 0.7, press: { trade: 1.2, sunk: 0 }, /** no unit moves farther */ range: 8 };
function fleetStrikeStep(s: GameState): Action | null {
  const p = s.active, t = powerTeam(p);
  if (t !== "Axis") return null;
  const coasts = Object.keys(RULES.regions).filter((r) => !isSea(r) && RULES.regions[r]!.vp > 0 && s.owners[r] !== "N" && regionTeam(s, r) === t).flatMap((r) => regionCoast(r));
  if (!coasts.length) return null;
  const capital = (u: Unit) => u.type === "battleship" || u.type === "carrier";
  let zones = [...new Set(s.units.filter((u) => u.type === "transport" && u.owner !== "N" && unitTeam(u) !== t && isSea(u.loc)).map((u) => u.loc))];
  zones = zones.filter((z) => hostileAt(s, z, t).some(capital));
  if (!zones.length) return null;
  const sail = seaDistance(coasts);
  zones = zones.filter((z) => (sail.get(z) ?? 99) <= FLEET_STRIKE.reach).sort();
  if (!zones.length) return null;
  // warships and aircraft only, so the move search is spared the army (as in movement, a unit sent to a fight that decides the count stays in it)
  const settled = counting(s);
  const fleet = s.units.filter((u) => u.owner === p && !u.raidPending && u.moves > 0 && u.type !== "transport" && def(u.type).atk > 0 && !isLand(u) && (!u.loadedOn || isAir(u))
    && !(settled && u.from !== u.loc && !u.loadedOn && !isSea(u.loc) && hostileAt(s, u.loc, t).length));
  const seen = new Map<string, Set<string>>();
  const reach = (u: Unit) => seen.get(u.id) ?? seen.set(u.id, new Set(moveTargets(s, u, true).keys())).get(u.id)!;
  let best: { units: Unit[]; to: string; score: number } | null = null;
  for (const z of zones) {
    // steps from the zone over land and water alike, as aircraft fly (canals counted open): nothing farther off than its
    // own moves can come, so the move search is run only for the few that might
    const far = new Map([[z, 0]]);
    const q = [z];
    for (let i = 0; i < q.length; i++) {
      const c = q[i]!, at = far.get(c)!;
      if (at >= FLEET_STRIKE.range) continue;
      const next = isSea(c) ? [...seaNeighbors(c), ...coastRegions(c), ...RULES.canals.flatMap((k) => (k.link[0] === c ? [k.link[1]] : k.link[1] === c ? [k.link[0]] : []))] : [...landNeighborsAll(c), ...regionCoast(c)];
      for (const n of next) if (!far.has(n)) { far.set(n, at + 1); q.push(n); }
    }
    const able = fleet.filter((u) => (far.get(u.loc) ?? 99) <= u.moves && reach(u).has(z) && (!isAir(u) || flightHome(s, u, z)));
    if (!able.length) continue;
    const begun = s.units.some((u) => u.owner === p && u.loc === z && u.from !== z && !u.loadedOn && isShip(u));
    const bar = begun ? FLEET_STRIKE.press : FLEET_STRIKE;
    const ships = able.filter(isShip);
    const afloat = hostileAt(s, z, t).filter(isShip);
    for (const force of ships.length && ships.length < able.length ? [ships, able] : [able]) {
      const f = forecast(s, force, z);
      // (a win is not asked for: submarines can't touch the aircraft left circling over a sunk fleet)
      if (f.gain < f.loss * bar.trade || f.gain < cost(afloat) * bar.sunk) continue;
      if (!best || f.gain - f.loss > best.score) best = { units: force, to: z, score: f.gain - f.loss };
      break;
    }
  }
  if (!best) return null;
  return withLossOrder(s, moveGroup(best.units, best.to));
}

/**
 * A-03, noncombat: troops mass at the head of the road to a victory territory. For each one the Axis power could march
 * on (roadGoals), the troops standing on its nearest ground are the head of the column. While they are too few to storm
 * the territory (`mass` times its garrison, by the quick odds), spare troops one march behind step up to join them, no
 * more than are needed, and never onto ground a bigger army could retake from them. Against a garrison that head and
 * ring together could not come near (`hope`), nobody moves. Garrisons that `spare` keeps
 * stay, and Germany's armies in the field are not touched. The attack itself is the attack step's, at its usual bars.
 */
function roadMarchStep(s: GameState, mt: (u: Unit) => Set<string>): Action | null {
  const p = s.active, t = powerTeam(p);
  if (t !== "Axis") return null;
  const troops = s.units.filter((u) => u.owner === p && isLand(u) && !u.loadedOn && !isAAType(u.type) && !isSea(u.loc) && !hostileAt(s, u.loc, t).length);
  if (!troops.length) return null;
  // Germany's armies in the field (any stack the size of a field army, off its home ground) keep to their own war
  const armies = new Set<string>();
  if (p === FIELD_ARMY.power) {
    const by = new Map<string, number>();
    for (const u of troops) by.set(u.loc, (by.get(u.loc) ?? 0) + def(u.type).cost);
    for (const [loc, v] of by) if (v >= FIELD_ARMY.least && !floorOf(p).includes(loc)) armies.add(loc);
  }
  const goals = roadGoals(s, ROAD.horizon + 1).sort((a, b) => a.ours - b.ours || a.v.localeCompare(b.v));
  for (const { v, d, ours } of goals) {
    const foes = unitsAt(s, v).filter((u) => (u.owner === "N" || unitTeam(u) !== t) && !isAAType(u.type) && !isShip(u));
    if (!foes.length) continue;
    const head = troops.filter((u) => (d.get(u.loc) ?? 99) <= ours);
    if (odds(head, foes) >= ROAD.mass) continue;
    const ring = spare(s, troops.filter((u) => d.get(u.loc) === ours + 1 && u.moves > 0 && !armies.has(u.loc)), t)
      .sort((a, b) => a.loc.localeCompare(b.loc) || def(b.type).atk - def(a.type).atk || a.id.localeCompare(b.id));
    // no column forms against a garrison that head and ring together could not come near
    if (!ring.length || odds([...head, ...ring], foes) < ROAD.hope) continue;
    for (const u of ring) {
      const opts = [...mt(u)].filter((l) => !isSea(l) && d.get(l) === ours && s.owners[l] === p && !hostileAt(s, l, t).length).sort();
      for (const to of opts) {
        // only as many as the column still needs
        const pick: Unit[] = [];
        for (const x of ring) { if (x.loc !== u.loc || !mt(x).has(to)) continue; if (odds([...head, ...pick], foes) >= ROAD.mass) break; pick.push(x); }
        if (!pick.length) continue;
        const threat = threatTo(s, to, t);
        if (threat.length && odds(threat, [...unitsAt(s, to).filter((x) => unitTeam(x) === t && !isShip(x)), ...pick]) > 1) continue;
        return move(pick, to);
      }
    }
  }
  return null;
}

/** Extra odds wanted before a garrison leaves its post to attack the army it was guarding against. */
const ASSAULT_MARGIN = 1.08;

/** Odds wanted before a mostly-aircraft attack on warships. */
const AIR_STRIKE_ODDS = 1.5;

/** Pick the most worthwhile attack (land or sea) and move one group into it. */
function attackStep(s: GameState, style: BotStyle): Action | null {
  const p = s.active, t = powerTeam(p);
  const movable = movement(s);
  const targets = new Set<string>();
  for (const set of movable.values()) for (const l of set) targets.add(l);
  // fights already started: finish bringing up what helps
  for (const u of s.units) if (u.owner === p && u.from !== u.loc && !u.loadedOn && hostileAt(s, u.loc, t).length) targets.add(u.loc);

  let best: { units: Unit[]; to: string; score: number } | null = null;
  const ranked: { units: Unit[]; to: string; score: number }[] = [];
  let roads: Map<string, number> | null = null;
  for (const loc of targets) {
    const sea = isSea(loc);
    const defenders = hostileAt(s, loc, t);
    const committed = s.units.filter((u) => u.owner === p && u.loc === loc && !u.loadedOn);
    if (sea ? !defenders.length : !defenders.length && regionTeam(s, loc) === t) continue;
    let joiners = canReach(s, movable, loc).filter((u) => !isAAType(u.type) && u.type !== "transport" && def(u.type).atk > 0);
    // cargo going ashore is handled by the invasion step; a lone bomber raid is handled by raidStep
    joiners = joiners.filter((u) => !u.loadedOn || isAir(u));
    joiners = joiners.filter((u) => !isAir(u) || flightHome(s, u, loc));
    joiners = joiners.filter((u) => (sea ? !isLand(u) : !isShip(u)));
    // the US keeps its aircraft for the real war rather than South American neutrals
    if (p === PACIFIC.power && !sea && s.owners[loc] === "N") joiners = joiners.filter((u) => !isAir(u));
    const committedHere = committed.filter((u) => def(u.type).atk > 0);
    const want = style.aggression * (!sea && s.owners[loc] === "N" ? (p === PACIFIC.power ? US.neutral : 1.25) : 1) * (sea ? 1 : vpNerve(s, loc));
    const able = joiners;
    joiners = [...able.filter((u) => !isLand(u)), ...spare(s, able.filter(isLand), t)];
    // an army next door pins the garrisons that face it; if they are what it takes to beat it, they march
    if (!sea && defenders.some(isLand) && odds([...committedHere, ...joiners], defenders, 0, { s, loc }) < want) {
      const released = [...able.filter((u) => !isLand(u)), ...spare(s, able.filter(isLand), t, loc)];
      if (odds([...committedHere, ...released], defenders, 0, { s, loc }) >= want * ASSAULT_MARGIN) joiners = released;
    }
    if (!joiners.length) continue;
    // a Mobile gun escorts an assault on a territory that holds aircraft
    if (!sea && defenders.some((d) => isAir(d))) joiners = [...joiners, ...canReach(s, movable, loc).filter((u) => u.type === "mobile_aa_gun" && !u.loadedOn)];
    const all = [...committed, ...joiners];
    const empty = !defenders.length;
    // only land units can take ground
    if (!sea && !all.some(isLand)) continue;
    let force = joiners;
    if (empty) {
      // walk in with one cheap unit (fast ones can roll through)
      if (committed.some(isLand)) continue;
      force = joiners.filter(isLand).sort((a, b) => def(a.type).cost - def(b.type).cost).slice(0, 1);
      if (!force.length) continue;
      if (isPoint(loc)) force = pressed(s, loc, joiners.filter((u) => isLand(u) && !isAAType(u.type)), force); // enough to keep it
    }
    const o = odds(all, defenders, 0, { s, loc });
    const neutral = !sea && s.owners[loc] === "N";
    if (o < want) continue;
    // aircraft are dear and die to any hit: a strike that is mostly air needs clearly the better of it
    if (sea && defenders.some((u) => def(u.type).def_ > 1) && cost(all.filter(isAir)) * 2 > cost(all) && o < AIR_STRIKE_ODDS) continue;
    let value: number;
    if (sea) value = cost(defenders) / 2 + defenders.filter((u) => u.type === "transport").length * 4;
    else value = targetValue(s, loc) + cost(defenders) / 4 - (neutral ? 4 : 0) + ((roads ??= roadValues(s)).get(loc) ?? 0);
    if (value <= 0) continue;
    // would the survivors just be wiped out on the enemy's turn, for less than we gained?
    if (!sea && !empty) {
      const counter = threatTo(s, loc, t).filter((u) => u.loc !== loc);
      const ground = all.filter(isLand);
      const kept = Math.sqrt(Math.max(0.1, 1 - 1 / (o * o)));
      const holders = ground.slice(0, Math.max(1, Math.round(ground.length * kept)));
      if (counter.length && odds(counter, holders) > 0.95 && cost(defenders) + value * 1.5 < cost(holders) * 0.8) continue;
    }
    let score = (value * Math.min(o, 3)) / (1 + (empty ? 0 : cost(defenders) / 40));
    if (!sea && isPoint(loc) && (!best || score > best.score) && !lasts(s, loc, [...committed, ...force], o)) score *= HOLD.lost;
    if (!best || score > best.score) {
      // don't throw the whole air force and armoured reserve at a walkover
      let pick = force;
      if (!empty && p === FIELD_ARMY.power && !sea && defenders.filter(isLand).length <= 2 && loc !== FIELD_ARMY.goal) pick = detachment(force, defenders, mainStack(s));
      else if (!empty && o > want * 1.8) {
        const sorted = force.slice().sort((a, b) => def(a.type).cost - def(b.type).cost);
        const some: Unit[] = [];
        for (const u of sorted) { if (odds([...committed, ...some], defenders, 0, { s, loc }) >= want * 1.8) break; some.push(u); }
        pick = some;
      }
      if (!empty && !sea && isPoint(loc) && pick.length && pick.length < force.length) pick = pressed(s, loc, force, pick);
      if (pick.length) best = { units: pick, to: loc, score };
    }
    if (pick0(force, committed, empty)) ranked.push({ units: force, to: loc, score });
  }
  // Axis (#267 round 2): no fresh attack under about 55% (70% on a neutral, and never with aircraft alone); anyone's big
  // stack waits for about 90% on a victory city
  if (best) best = lowOddsCheck(s, best, ranked);
  if (!best) return null;
  const go = moveGroup(best.units, best.to);
  return isSea(best.to) ? withLossOrder(s, go) : go;
}

/** Fresh, defended attacks are the ones worth rolling for before committing. */
const pick0 = (force: Unit[], committed: Unit[], empty: boolean) => force.length > 0 && !empty && !committed.some((u) => def(u.type).atk > 0);
const LOW_ODDS = { win: 0.55, neutral: 0.7 };
/** Allied landings (#267 item 6): a fresh one on enemy ground forecasts at least `landing` (no coin flips: the bots' US won
 * 51% of its attacks on France), and a joint one with an ally's troops nearby ranks higher. */
const ALLIED = { landing: 0.6, joint: 1.3 };
function lowOddsCheck(s: GameState, best: { units: Unit[]; to: string; score: number }, ranked: { units: Unit[]; to: string; score: number }[]): { units: Unit[]; to: string; score: number } | null {
  const axis = powerTeam(s.active) === "Axis";
  const ok = (c: { units: Unit[]; to: string }) => {
    const committed = s.units.filter((u) => u.owner === s.active && u.loc === c.to && !u.loadedOn && def(u.type).atk > 0);
    if (committed.length || !hostileAt(s, c.to, powerTeam(s.active)).length) return true;
    const neutral = !isSea(c.to) && s.owners[c.to] === "N";
    if (axis && neutral && !c.units.some(isLand)) return false;
    const bar = Math.max(vpBar(s, c.units, c.to), axis ? (neutral ? LOW_ODDS.neutral : LOW_ODDS.win) : 0);
    // (when a city either way decides the war, any chance at it will do)
    if (isPoint(c.to) && vpNerve(s, c.to) === 1 && capture(s, c.units, c.to, []).chance < HOLD.take) return false;
    return bar <= 0 || forecast(s, c.units, c.to).win >= bar;
  };
  if (ok(best)) return best;
  // the next best few that pass
  for (const c of ranked.filter((x) => x.to !== best.to).sort((a, b) => b.score - a.score).slice(0, 3)) if (ok(c)) return c;
  return null;
}

/** Choosing a loss order by forecast: trials for each order, and the win chance a cheaper order may give up. */
const LOSS_ORDER = { trials: 100, win: 0.01 };
/**
 * Casualty order for the attack on `loc` once `going` joins what we have there, or undefined for the default (cheapest
 * first). Damage to two-hit units (battleships) mends at the start of our next turn, so the first hit on one costs no
 * unit, but cheapest-first only reaches them last. Putting them first isn't always better: the order is by type, so the
 * second hit destroys the damaged one. The forecast rolls both orders from the same seeds and the cheaper one is used,
 * unless it costs win chance. At sea our last destroyer goes down last in either order while enemy submarines are in the
 * fight (without it their subs strike first and our aircraft can't touch them).
 */
function lossOrderFor(s: GameState, loc: string, going: Unit[]): UnitType[] | undefined {
  const foes = hostileAt(s, loc, powerTeam(s.active));
  const ours = [...going, ...s.units.filter((u) => u.owner === s.active && u.loc === loc && !going.includes(u) && !u.raiding && (!u.loadedOn || isAir(u)))];
  const lastDestroyer = isSea(loc) && foes.some((u) => u.type === "submarine") && ours.filter((u) => u.type === "destroyer").length === 1;
  const usual = defaultLossOrder(s.policy).filter((x) => x !== "transport");
  const base: UnitType[] = lastDestroyer ? [...usual.filter((x) => x !== "destroyer"), "destroyer"] : usual;
  // an order already set for this attack stays until another replaces it, so going back to the default has to be said
  const plain = lastDestroyer || s.lossOrders?.[loc] ? base : undefined;
  // a damaged unit is lost before an unhurt one of its type, so only a type with no damage yet has a free hit up front
  const tough = base.filter((x) => def(x).hp > 1 && ours.some((u) => u.type === x) && ours.every((u) => u.type !== x || !u.dmg));
  const first = [...tough, ...base.filter((x) => !tough.includes(x))];
  const present = (o: UnitType[]) => o.filter((x) => ours.some((u) => u.type === x)).join();
  if (!foes.length || present(first) === present(base)) return plain;
  const roll = (order: UnitType[]) => forecast({ ...s, lossOrders: { ...s.lossOrders, [loc]: order } }, going, loc, LOSS_ORDER.trials);
  const a = roll(base);
  if (!a.loss) return plain;
  const b = roll(first);
  return b.loss < a.loss && b.win >= a.win - LOSS_ORDER.win ? first : plain;
}
/** An attack move with its loss order, judged on the units there once it arrives: each later group's move judges it again. */
function withLossOrder(s: GameState, a: Action): Action {
  if (a.type !== "move") return a;
  const order = lossOrderFor(s, a.to, s.units.filter((u) => a.unitIds.includes(u.id)));
  return order ? { ...a, lossOrder: order } : a;
}
/** A move from any other step into an attack that already has a chosen order: the order was judged without these units. (Orders that keep
 * troops for the capture of a victory territory stay; captureOrderStep judges them once every move is made.) */
const refreshLossOrder = (s: GameState, a: Action): Action => (a.type === "move" && !a.raid && !a.lossOrder && s.lossOrders?.[a.to] && (isSea(a.to) || (!isPoint(a.to) && !counting(s))) ? withLossOrder(s, a) : a);
/**
 * The last word on loss orders, once every attack move is made (a fighter may come to count on a deck long after the
 * order there was chosen): where a fighter has no landing but a carrier in the battle, an order that the forecast says
 * leaves fewer carriers afloat than the default goes back to the default. It has to be rolled: keeping the last destroyer
 * back puts one hit fewer ahead of the carrier, but against submarines alone it still saves carriers.
 */
function deckOrderStep(s: GameState): Action | null {
  const usual = defaultLossOrder(s.policy).filter((x) => x !== "transport");
  for (const loc of Object.keys(s.lossOrders ?? {})) {
    if (!isSea(loc) || !hostileAt(s, loc, powerTeam(s.active)).length) continue;
    const ships = s.units.filter((u) => u.owner === s.active && u.loc === loc && isShip(u));
    const present = (o: UnitType[]) => o.filter((x) => s.units.some((u) => u.owner === s.active && u.loc === loc && u.type === x)).join();
    const order = effectiveLossOrder(s, loc);
    const carriers = new Set(ships.filter((u) => u.type === "carrier").map((u) => u.id));
    if (!carriers.size || present(order) === present([...usual, "transport"])) continue;
    // ours that could not all land without these decks, or an ally's fighter riding on one
    const needs = deckNeeds(s), elsewhere = needs.map((n) => ({ ...n, opts: n.opts.filter((o) => !carriers.has(o.c)) }));
    const relied = deckMatch(s, elsewhere) < deckMatch(s, needs) || s.units.some((u) => u.loadedOn && carriers.has(u.loadedOn) && u.owner !== s.active);
    if (!relied) continue;
    const decks = (o: UnitType[]) => forecast({ ...s, lossOrders: { ...s.lossOrders, [loc]: o } }, [], loc, LOSS_ORDER.trials).decks;
    if (decks(order) < decks(usual)) return { type: "lossOrder", loc, order: usual };
  }
  return null;
}

const CARGO: UnitType[] = ["infantry", "artillery", "tank"];
const boatsOf = (s: GameState, p: PowerId) => s.units.filter((u) => u.owner === p && u.type === "transport" && !u.offloaded);
const aboard = (s: GameState, tr: Unit) => cargoOf(s, tr.id).filter((u) => u.owner === s.active && isLand(u));
/** Clear sea zones beside `r` that this transport is in or can sail to now. */
function berths(s: GameState, tr: Unit, r: string, sail: Map<string, Set<string>>): string[] {
  const t = powerTeam(s.active);
  return regionCoast(r).filter((z) => (z === tr.loc || !!sail.get(tr.id)?.has(z)) && !hostileAt(s, z, t).length);
}

type Berthed = { tr: Unit; zones: string[] };
/**
 * The boats a landing on `r` needs: one for an empty shore, else the fewest that reach the odds and the forecast bar with
 * the units already counted on (`helpers`: troops ashore, aircraft). Boats that sailed there this phase must land
 * somewhere, so they go first; then the strongest cargo. All of them when no smaller set is enough (the caller has judged
 * that force, the same helpers included), none when the troops
 * already ashore are. Every boat used to go, and the ones not needed had to land wherever they could (France at 0%).
 */
function landingParty(s: GameState, r: string, boats: Berthed[], helpers: Unit[], want: number, bar: number): Berthed[] {
  const defenders = hostileAt(s, r, powerTeam(s.active));
  const sailed = (x: Berthed) => !!x.tr.attackMoved && x.zones.includes(x.tr.loc);
  const punch = (x: Berthed) => cost(aboard(s, x.tr));
  const order = (dir: number) => boats.slice().sort((a, b) => Number(sailed(b)) - Number(sailed(a)) || dir * (punch(b) - punch(a)) || a.tr.id.localeCompare(b.tr.id));
  if (!defenders.length) return order(-1).slice(0, 1); // the cheapest cargo walks in
  const enough = (send: Berthed[]) => {
    const force = [...helpers, ...send.flatMap((x) => aboard(s, x.tr))];
    return force.some(isLand) && odds(force, defenders, 0, { s, loc: r }) >= want && forecast(s, force, r, 40, true).hold >= bar;
  };
  const send = order(1), first = send.filter(sailed).length;
  if (isPoint(r)) {
    if (first < send.length && enough(send.slice(0, first)) && capture(s, [...helpers, ...send.slice(0, first).flatMap((x) => aboard(s, x.tr))], r).chance >= HOLD.sure) return send.slice(0, first);
    return send.slice(0, enoughFor(s, r, send.length, first, (k) => [...helpers, ...send.slice(0, k).flatMap((x) => aboard(s, x.tr))]));
  }
  for (let n = first; n < send.length; n++) if (enough(send.slice(0, n))) return send.slice(0, n);
  return send;
}

/**
 * Storm a shore: troops from the transports that can get there, aircraft in range and the guns offshore count together
 * to judge it, then as many boats as it takes (landingParty) close up, warships take station and the troops go in.
 */
function invasionStep(s: GameState, style: BotStyle): Action | null {
  const p = s.active, t = powerTeam(p);
  const laden = boatsOf(s, p).filter((tr) => aboard(s, tr).length);
  if (!laden.length) return pickupStep(s) ?? embarkStep(s);
  const sail = new Map(laden.map((tr) => [tr.id, new Set(moveTargets(s, tr, true).keys())]));
  const air = s.units.filter((u) => u.owner === p && isAir(u) && !u.raidPending && u.moves > 0 && u.type !== "bomber");
  const airReach = new Map(air.map((u) => [u.id, new Set(moveTargets(s, u, true).keys())]));
  const guns = s.units.filter((u) => u.owner === p && (u.type === "battleship" || u.type === "cruiser") && !u.navalFought && !u.bombarded && !u.loadedOn);
  const beaches = [...new Set(s.units.filter((u) => u.owner === p && isLand(u) && u.unloaded && !isSea(u.loc)).map((u) => u.loc))].filter((l) => hostileAt(s, l, t).length);
  let best: { r: string; boats: Berthed[]; score: number } | null = null;
  for (const r of Object.keys(RULES.regions)) {
    if (!regionCoast(r).length || RULES.regions[r]!.closed) continue;
    const defenders = hostileAt(s, r, t);
    if (regionTeam(s, r) === t && !defenders.length) continue;
    if (neutralEntryBlock(s, r)) continue; // R042-04: can't pay the neutral penalty
    // a boat that has already put troops ashore elsewhere this turn can't add to this landing
    const boats = laden.filter((tr) => !tr.landedAt || tr.landedAt === r).map((tr) => ({ tr, zones: berths(s, tr, r, sail) })).filter((x) => x.zones.length);
    const ashore = s.units.filter((u) => u.owner === p && u.loc === r && !u.loadedOn);
    if (!boats.length) continue;
    const landing = boats.flatMap((x) => aboard(s, x.tr));
    // aircraft can't cover two beaches: with troops already ashore in a fight elsewhere, they are spoken for
    const wings = beaches.some((b) => b !== r) ? [] : air.filter((u) => airReach.get(u.id)!.has(r));
    let force = [...ashore, ...landing, ...wings];
    // one shot per ship, and no more hits than troops coming ashore
    const shots = Math.min(landing.length, guns.filter((g) => regionCoast(r).includes(g.loc) || regionCoast(r).some((z) => g.moves > 0 && g.loc !== z && moveTargets(s, g, true).has(z)))
      .reduce((n, g) => n + def(g.type).atk / 10, 0));
    let o = odds(force, defenders, shots, { s, loc: r });
    const neutral = s.owners[r] === "N";
    const capital = CAPITALS[s.owners[r] as PowerId] === r && p === PACIFIC.power;
    const want = style.aggression * (neutral ? (p === PACIFIC.power ? US.neutral : 1.2) : capital ? US.capitalLanding : 0.95) * vpNerve(s, r);
    if (o < want) continue;
    // count only the aircraft attackStep would really send: they must get home, and the US spends none on neutrals
    const cover = p === PACIFIC.power && neutral ? [] : wings.filter((u) => flightHome(s, u, r));
    if (cover.length < wings.length) {
      force = [...ashore, ...landing, ...cover];
      o = odds(force, defenders, shots, { s, loc: r });
      if (o < want) continue;
    }
    // #267 item 6: a landing beside an ally's troops or boats is a joint one (the UK and the US together in France or Italy)
    const joint = t === "Allies" && s.units.some((u) => u.owner !== p && u.owner !== "N" && unitTeam(u) === t && isLand(u) && (u.loadedOn ? regionCoast(r).includes(u.loc) : walkNeighbors(s, r).includes(u.loc) && !isSea(u.loc)));
    let score = (targetValue(s, r) + cost(defenders) / 4 - (neutral ? 5 : 0)) * Math.min(o, 3) * (joint ? ALLIED.joint : 1);
    if (isPoint(r) && (!best || score > best.score) && !lasts(s, r, force, o)) score *= HOLD.lost;
    if (score > 0 && (!best || score > best.score)) {
      // Axis (#267 round 2): a fresh landing under about 55% (70% on a neutral) isn't made
      const bar = Math.max(vpBar(s, force, r), t === "Axis" ? (neutral ? LOW_ODDS.neutral : LOW_ODDS.win) : ALLIED.landing);
      if (defenders.length && !ashore.some((u) => isLand(u) && def(u.type).atk > 0) && (isPoint(r) ? capture(s, force, r, []).chance : forecast(s, force, r, 40, true).hold) < bar) continue;
      const send = landingParty(s, r, boats, [...ashore, ...cover], want, bar);
      if (!send.length) continue; // the troops already ashore are enough
      best = { r, boats: send, score };
    }
  }
  if (best) {
    const { r, boats } = best;
    for (const { tr, zones } of boats) {
      if (!zones.includes(tr.loc)) return move([tr], zones[0]!);
    }
    for (const { tr } of boats) {
      // bring the guns alongside before the first boat empties
      const escort = guns.find((g) => g.loc !== tr.loc && g.moves > 0 && hostileAt(s, r, t).length && moveTargets(s, g, true).has(tr.loc));
      if (escort) return move([escort], tr.loc);
      const go = aboard(s, tr).filter((u) => moveTargets(s, u, true).has(r));
      if (go.length) return move(go, r);
    }
  }
  return pickupStep(s) ?? embarkStep(s);
}

/** Put idle troops aboard any empty berth, from coasts away from the fighting. Support moves only: in attack moves
 * troops board only to land at once (John's ruling, #270), which invasionStep does. */
function embarkStep(s: GameState): Action | null {
  const p = s.active, t = powerTeam(p);
  if (s.phase !== "noncombat") return null;
  const front = frontDistance(s, t);
  for (const tr of boatsOf(s, p)) {
    if (!freeSlot(s, tr, "land") || hostileAt(s, tr.loc, t).length) continue;
    // a transport loads from one territory per turn: take the coast that can fill it best
    let pool: Unit[] = [];
    const room = 2 - cargoOf(s, tr.id).length;
    const fit = (us: Unit[]) => { const out: Unit[] = []; for (const u of us) if (out.length < room && cargoFits(cargoOf(s, tr.id).map((c) => c.type), [...out.map((x) => x.type), u.type])) out.push(u); return out; };
    const worth = (us: Unit[]) => fit(us).reduce((n, u) => n + def(u.type).atk, 0);
    for (const r of coastRegions(tr.loc)) {
      if (regionTeam(s, r) !== t || ((front.get(r) ?? 99) <= 1 && !(r === PACIFIC.port && pacificWar(s)))) continue;
      const here = unitsAt(s, r).filter((u) => u.owner === p && u.moves > 0 && CARGO.includes(u.type) && moveTargets(s, u, true).has(tr.loc));
      const free = spare(s, here, t).sort((a, b) => def(b.type).atk - def(a.type).atk || a.id.localeCompare(b.id));
      if (worth(free) > worth(pool)) pool = free;
    }
    if (pool.length) { const load = fit(pool); if (load.length) return move(load, tr.loc); }
  }
  return null;
}

/**
 * Attack moves can't end with troops sailed or boarded and not landed (John's ruling, #270): put them ashore on the best
 * enemy or neutral coast they can still reach: the one they are likeliest to win, then the richest. Runs last, once the
 * invasion it was part of has had its say.
 */
function landStep(s: GameState): Action | null {
  const t = powerTeam(s.active);
  // tenths: a forecast of 40 battles is no finer than that, and near-equal chances are settled by value
  const chance = (cargo: Unit[], r: string) => (hostileAt(s, r, t).length ? Math.round(forecast(s, cargo, r, 40, true).hold * 10) : 10);
  for (const tr of unlandedTransports(s)) {
    const cargo = aboard(s, tr);
    if (!cargo.length) { const b = pickupBoard(s, tr); if (b) return b; continue; } // R046-01: sailed empty, so take the troops on
    const opts = [...new Set(cargo.flatMap((u) => [...moveTargets(s, u, true).keys()]))].filter((r) => !neutralEntryBlock(s, r))
      .sort((a, b) => chance(cargo, b) - chance(cargo, a) || targetValue(s, b) - targetValue(s, a) || a.localeCompare(b));
    const r = opts[0];
    if (r) return move(cargo.filter((u) => moveTargets(s, u, true).has(r)), r);
    // no coast to land on from here (troops picked up where there is none): sail on, loaded, beside the best one
    const coast = (z: string) => Math.max(-99, ...coastRegions(z).filter((x) => !RULES.regions[x]!.closed && regionTeam(s, x) !== t && !neutralEntryBlock(s, x)).map((x) => targetValue(s, x) - (hostileAt(s, x, t).length ? 50 : 0)));
    const z = [...moveTargets(s, tr, true).keys()].sort((a, b) => Number(hostileAt(s, a, t).length > 0) - Number(hostileAt(s, b, t).length > 0) || coast(b) - coast(a) || a.localeCompare(b))[0];
    if (z) return move([tr], z);
  }
  return null;
}

/** Pickups in attack moves (R046-01): a landing made by troops the transport fetches has to be about this sure. */
const PICKUP = { win: 0.75, odds: 1.5 };
/**
 * Troops of ours that would board `tr` in sea zone `z`: from the one friendly coast beside it that fills it best, only
 * those spare from guard duty and, when `idle`, with no attack of their own to make on land.
 */
function pickupLoad(s: GameState, tr: Unit, z: string, idle: boolean): Unit[] {
  const p = s.active, t = powerTeam(p);
  const have = cargoOf(s, tr.id).map((c) => c.type), room = 2 - have.length;
  const fit = (us: Unit[]) => { const out: Unit[] = []; for (const u of us) if (out.length < room && cargoFits(have, [...out.map((x) => x.type), u.type])) out.push(u); return out; };
  const worth = (us: Unit[]) => fit(us).reduce((n, u) => n + def(u.type).atk, 0);
  const busy = (u: Unit) => [...reachable(s, u).keys()].some((k) => !isSea(k) && (regionTeam(s, k) !== t || hostileAt(s, k, t).length > 0));
  let pool: Unit[] = [];
  for (const r of coastRegions(z)) {
    if (regionTeam(s, r) !== t || hostileAt(s, r, t).length) continue;
    const here = unitsAt(s, r).filter((u) => u.owner === p && u.moves > 0 && !u.loadedOn && CARGO.includes(u.type) && !(idle && busy(u)));
    const free = spare(s, here, t).sort((a, b) => def(b.type).atk - def(a.type).atk || a.id.localeCompare(b.id));
    if (worth(free) > worth(pool)) pool = free;
  }
  return fit(pool);
}
/** Board the troops a transport sailed empty to fetch (R046-01), onto that transport. */
function pickupBoard(s: GameState, tr: Unit): Action | null {
  // the idle troops it was sent for, else any that can be spared
  const there = (idle: boolean) => pickupLoad(s, tr, tr.loc, idle).filter((u) => moveTargets(s, u, true).has(tr.loc));
  let load = there(true);
  if (!load.length) load = there(false);
  if (!load.length) { // the planned troops are gone: anyone of ours who can board it
    const have = cargoOf(s, tr.id).map((c) => c.type);
    load = s.units.filter((u) => u.owner === s.active && isLand(u) && !u.loadedOn && u.moves > 0 && cargoFits(have, [u.type]) && moveTargets(s, u, true).has(tr.loc)).slice(0, 1);
  }
  // the targets above count any transport there; this one must take them and still reach a landing
  if (!load.length || !planBoarding(s, load, tr.loc, tr.id)) return null;
  return { type: "move", unitIds: load.map((u) => u.id), to: tr.loc, onto: tr.id };
}
/** Our troops already ashore at `r`, in a fight for it. */
const beachhead = (s: GameState, r: string) => (hostileAt(s, r, powerTeam(s.active)).length ? s.units.filter((u) => u.owner === s.active && u.loc === r && !u.loadedOn) : []);
/**
 * What a pickup landing on `r` is worth: the territory and its garrison, less the fee for entering a held neutral
 * (R042-04) when it is still to pay. The real 3 credits, not the 4 or 5 other neutral attacks take off: those would rule
 * out Borneo, which Japan does well to take.
 */
const pickupValue = (s: GameState, r: string) => targetValue(s, r) + cost(hostileAt(s, r, powerTeam(s.active))) / 4 - neutralEntryCost(s, r);
/**
 * Can `load`, with the troops already ashore, take `r` at the bot's usual odds? Empty ground always; enemy ground at the
 * pickup bar; a neutral at the bars other neutral attacks use (US.neutral odds for the US, LOW_ODDS.neutral for the rest).
 */
function pickupPasses(s: GameState, load: Unit[], r: string): boolean {
  const defenders = hostileAt(s, r, powerTeam(s.active));
  if (!defenders.length) return true;
  if (countsAshore(s, load, r)) return true;
  const o = odds([...beachhead(s, r), ...load], defenders, 0, { s, loc: r }), neutral = s.owners[r] === "N";
  const us = neutral && s.active === PACIFIC.power;
  if (o < (us ? US.neutral : neutral ? 1 : PICKUP.odds)) return false;
  return forecast(s, load, r, 40, true).hold >= (us ? ALLIED.landing : neutral ? LOW_ODDS.neutral : PICKUP.win);
}
/** The troops already ashore at `r` pass the bar without help: another boat there is wasted. */
const pickupCovered = (s: GameState, r: string) => beachhead(s, r).some(isLand) && pickupPasses(s, [], r);
/** Most boats one planned pickup landing may take. */
const PICKUP_BOATS = 4;
/** An empty transport that could still make a pickup this phase. */
const canFetch = (s: GameState, tr: Unit) =>
  !aboard(s, tr).length && !tr.landedAt && tr.moves > 0 && !!freeSlot(s, tr, "land") && !isIcedIn(s, tr) && !hostileAt(s, tr.loc, powerTeam(s.active)).length;
/** Sea zones where `tr` could load, each with the moves it takes to get there and the zones it can sail on to. */
function pickupZones(s: GameState, tr: Unit): { z: string; c: number; on: string[] }[] {
  const zones: [string, number][] = [[tr.loc, 0], ...[...moveTargets(s, tr, true)].map(([z, r]) => [z, r.cost] as [string, number])];
  return zones.filter(([z]) => !hostileAt(s, z, powerTeam(s.active)).length)
    .map(([z, c]) => ({ z, c, on: [z, ...reachable(s, { ...tr, loc: z, moves: tr.moves - c, loadedFrom: undefined }).keys()] }));
}
type Routes = Map<string, ReturnType<typeof pickupZones>>;
/**
 * How many boats a pickup landing on `r` takes when `tr` brings `load`: 1 when that is enough, more when other empty boats
 * can fetch idle troops for the same shore this phase, 0 when it can't be done. The others follow one at a time, so
 * each load is looked for with the earlier ones gone.
 */
function pickupBoats(s: GameState, tr: Unit, load: Unit[], r: string, routes: Routes): number {
  if (pickupPasses(s, load, r)) return 1;
  const shore = regionCoast(r), force = [...load];
  const others = boatsOf(s, s.active).filter((b) => b.id !== tr.id && canFetch(s, b));
  let left = { ...s, units: s.units.filter((u) => !load.includes(u) || !!u.loadedOn) };
  let n = 1;
  for (const b of others) {
    if (n >= PICKUP_BOATS) break;
    const way = routes.get(b.id) ?? routes.set(b.id, pickupZones(s, b)).get(b.id)!;
    let more: Unit[] = [];
    for (const { z, on } of way) {
      if (!on.some((w) => shore.includes(w) && pickupSafe(s, w))) continue;
      const l = pickupLoad(left, b, z, true);
      if (cost(l) > cost(more)) more = l;
    }
    if (!more.length) continue;
    force.push(...more); n++;
    left = { ...left, units: left.units.filter((u) => !more.includes(u)) };
    if (pickupPasses(s, force, r)) return n;
  }
  return 0;
}
/** Quiet water, safe from the enemy fleet, to land from. */
const pickupSafe = (s: GameState, w: string) => !hostileAt(s, w, powerTeam(s.active)).length && launchRisk(s, w, powerTeam(s.active)) < LAUNCH_RISK;
/**
 * The best landing for `load` aboard `tr`, from the zones it can still be in: enemy or neutral ground it can take, alone
 * or with other boats that fetch troops for the same shore (pickupBoats). pickupStep plans with it and pickupFinishStep
 * asks it again for the troops aboard. The bot keeps no memory between steps (a pure function of the state), and a pickup
 * is carried through before anything else moves, so for the planned troops it names the same shore. `only`: these shores.
 */
function pickupTarget(s: GameState, tr: Unit, load: Unit[], on: string[], routes: Routes, only?: string[]): { w: string; r: string; score: number } | null {
  const t = powerTeam(s.active);
  let best: { w: string; r: string; score: number } | null = null;
  const seen = new Set<string>();
  for (const w of on) {
    if (!pickupSafe(s, w)) continue;
    for (const r of coastRegions(w)) {
      if (seen.has(r)) continue;
      seen.add(r);
      if (RULES.regions[r]!.closed || regionTeam(s, r) === t || neutralEntryBlock(s, r) || (only && !only.includes(r))) continue;
      const value = pickupValue(s, r);
      // three times its worth is the most it can score
      if ((best && value * 3 <= best.score) || pickupCovered(s, r)) continue;
      const n = pickupBoats(s, tr, load, r, routes);
      if (!n) continue;
      const score = n > 1 ? value / n : value * Math.min(odds([...beachhead(s, r), ...load], hostileAt(s, r, t), 0, { s, loc: r }), 3);
      if (!best || score > best.score) best = { w, r, score };
    }
  }
  return best;
}
/** R046-01: a pickup is carried through before anything else moves: the troops board, the transport sails on if it must, and they land. */
function pickupFinishStep(s: GameState): Action | null {
  const p = s.active, t = powerTeam(p);
  // a landing worth making with the troops aboard: empty ground, else good odds; then one other troops have already won
  // (piling on), and last a loss (troops aboard must land somewhere)
  const TIER = 1000;
  const worth = (cargo: Unit[], r: string) => pickupValue(s, r) - (pickupCovered(s, r) ? TIER : pickupPasses(s, cargo, r) ? 0 : 2 * TIER);
  for (const tr of boatsOf(s, p)) {
    if (tr.landedAt || !unlandedTransports(s).includes(tr)) continue;
    const cargo = aboard(s, tr);
    // only pickups: troops that boarded in attack moves, or a transport that sailed empty (invasions with troops loaded
    // before the turn keep to invasionStep)
    if (cargo.some((u) => isSea(u.from))) continue;
    if (!cargo.length) { if (tr.attackMoved) { const b = pickupBoard(s, tr); if (b) return b; } continue; }
    const shores = [...new Set(cargo.flatMap((u) => [...moveTargets(s, u, true).keys()]))].filter((r) => !neutralEntryBlock(s, r))
      .sort((a, b) => worth(cargo, b) - worth(cargo, a) || a.localeCompare(b));
    const land = (r: string) => move(cargo.filter((u) => moveTargets(s, u, true).has(r)), r);
    // the landing pickupStep chose, here or a zone further on
    const seas = [...moveTargets(s, tr, true).keys()];
    const plan = pickupTarget(s, tr, cargo, [tr.loc, ...seas], new Map());
    if (plan) return plan.w === tr.loc ? land(plan.r) : move([tr], plan.w);
    // it is gone (other troops boarded): any shore here they can take, else one a zone on, and only then a loss
    const here = shores[0] ? worth(cargo, shores[0]) : -Infinity;
    if (here >= 0) return land(shores[0]!);
    const coast = (z: string) => Math.max(-9 * TIER, ...coastRegions(z).filter((x) => !RULES.regions[x]!.closed && regionTeam(s, x) !== t && !neutralEntryBlock(s, x)).map((x) => worth(cargo, x)));
    const z = seas.sort((a, b) => Number(hostileAt(s, a, t).length > 0) - Number(hostileAt(s, b, t).length > 0) || coast(b) - coast(a) || a.localeCompare(b))[0];
    if (z && (!shores[0] || ((coast(z) >= 0 || coast(z) > here + TIER / 2) && !hostileAt(s, z, t).length))) return move([tr], z);
    if (shores[0]) return land(shores[0]);
  }
  // a landing planned for several boats is short until the last of them is in: fetch the next before anything else
  const short = [...new Set(s.units.filter((u) => u.owner === p && isLand(u) && u.unloaded && !isSea(u.loc) && !isSea(u.from)).map((u) => u.loc))]
    .filter((r) => hostileAt(s, r, t).length && !pickupCovered(s, r));
  return short.length ? pickupStep(s, short) : null;
}
/**
 * R046-01: no landing ready, so fetch idle troops for one. An empty transport sails (or stays) where spare troops with no
 * attack of their own on land can board, and goes on to a quiet sea zone, safe from the enemy fleet, beside enemy or
 * neutral ground they can take (pickupTarget), with help from other boats if it needs it. They board next (pickupFinishStep), then the usual invasion steps (or
 * landStep) land them.
 */
function pickupStep(s: GameState, only?: string[]): Action | null {
  if (s.phase !== "combat_move") return null;
  let best: { tr: Unit; z: string; load: Unit[]; score: number } | null = null;
  const routes: Routes = new Map();
  for (const tr of boatsOf(s, s.active)) {
    if (!canFetch(s, tr)) continue;
    for (const { z, c, on } of routes.get(tr.id) ?? routes.set(tr.id, pickupZones(s, tr)).get(tr.id)!) {
      const load = pickupLoad(s, tr, z, true);
      if (!load.length) continue;
      if (z === tr.loc && !planBoarding(s, load, z, tr.id)) continue; // they board at once, so the move check must take them
      const to = pickupTarget(s, tr, load, on, routes, only);
      if (to && (only || to.score - c > 0) && (!best || to.score - c > best.score)) best = { tr, z, load, score: to.score - c };
    }
  }
  if (!best) return null;
  return best.z === best.tr.loc ? { type: "move", unitIds: best.load.map((u) => u.id), to: best.z, onto: best.tr.id } : move([best.tr], best.z);
}

/** Friendly coasts worth shipping troops to: under threat, or a short march from the fighting. */
function footholds(s: GameState): Set<string> {
  const t = powerTeam(s.active);
  const front = frontDistance(s, t);
  const homeFront = Math.min(99, ...s.heldHubs.map((h) => front.get(h) ?? 99));
  return new Set(Object.keys(RULES.regions).filter((r) => {
    if (!regionCoast(r).length || s.owners[r] === "N" || regionTeam(s, r) !== t || hostileAt(s, r, t).length) return false;
    if (isKey(s, r) && shortfall(s, r, t, unitsAt(s, r).filter((x) => unitTeam(x) === t && !isShip(x)))) return true;
    const d = front.get(r) ?? 99;
    return d <= 2 && d < homeFront;
  }));
}

/** Support move for transports: land troops at a foothold, sail the loaded ones toward the war, the empty ones home. */
function convoyStep(s: GameState): Action | null {
  const p = s.active, t = powerTeam(p);
  const mine = boatsOf(s, p);
  if (!mine.length) return null;
  const places = footholds(s);
  for (const tr of mine) {
    for (const u of aboard(s, tr)) {
      const opts = [...moveTargets(s, u, true).keys()].filter((r) => places.has(r)).sort((a, b) => targetValue(s, b) - targetValue(s, a));
      if (opts[0]) return move(aboard(s, tr).filter((x) => moveTargets(s, x, true).has(opts[0]!)), opts[0]);
    }
  }
  const home = seaDistance(myHubCoasts(s));
  const war = seaDistance([...enemyCoasts(s, t), ...[...places].flatMap((r) => regionCoast(r))]);
  const rival = pacificWar(s) ? rivalWaters(s) : [];
  const pacHome = seaDistance(regionCoast(PACIFIC.port));
  const pacWar = seaDistance(rival);
  for (const tr of mine) {
    if (tr.moves <= 0) continue;
    if (isIcedIn(s, tr)) { const out = [...moveTargets(s, tr, true).keys()][0]; if (out) return move([tr], out); }
    const loaded = aboard(s, tr).length > 0;
    const pac = rival.length > 0 && inPacific(tr);
    const dist = loaded ? (pac ? pacWar : war) : pac ? pacHome : home;
    const here = dist.get(tr.loc) ?? 99;
    // loaded boats only sail on into water their escort (or nobody) can hold
    const opts = [...moveTargets(s, tr, true)].filter(([z]) => (dist.get(z) ?? 99) < here && !threatened(s, z, t) && (!loaded || launchRisk(s, z, t) < LAUNCH_RISK)).sort((a, b) => dist.get(a[0])! - dist.get(b[0])!);
    if (opts[0]) return move([tr], opts[0][0]);
  }
  return null;
}

/** Send a spare bomber over an enemy factory. */
function raidStep(s: GameState): Action | null {
  const p = s.active, t = powerTeam(p);
  for (const b of s.units) {
    if (b.owner !== p || b.type !== "bomber" || b.from !== b.loc || b.moves <= 0 || b.raiding) continue;
    let best: { loc: string; v: number } | null = null;
    for (const [loc] of moveTargets(s, b, true)) {
      if (isSea(loc) || !hasFacility(s, loc) || s.owners[loc] === "N" || regionTeam(s, loc) === t) continue;
      const room = hubCapacity(s, loc);
      if (room <= 1 || !canRaid(s, [b], loc) || !flightHome(s, b, loc)) continue;
      const guns = hostileAt(s, loc, t).some((u) => isAAType(u.type)) ? 0.5 : 1;
      const v = room * guns;
      if (!best || v > best.v) best = { loc, v };
    }
    if (best) return { type: "move", unitIds: [b.id], to: best.loc, raid: true };
  }
  return null;
}

/** Threat an enemy fleet/air force poses to our ships, used to decide what to buy and where to keep ships. */
function navalBalance(s: GameState): { ours: number; theirs: number } {
  const t = powerTeam(s.active);
  let ours = 0, theirs = 0;
  for (const u of s.units) {
    if (!isShip(u) || u.type === "transport") continue;
    if (unitTeam(u) === t) { if (u.owner === s.active) ours += def(u.type).cost; }
    else if (u.owner !== "N") theirs += def(u.type).cost;
  }
  // an alliance shares the job
  const mates = POWERS.filter((q) => powerTeam(q) === t && regionCoastHubs(s, q) > 0).length || 1;
  return { ours, theirs: theirs / mates };
}
const regionCoastHubs = (s: GameState, p: PowerId) =>
  Object.keys(facilityMap(s)).filter((id) => s.owners[id] === p && regionCoast(id).length).length;

/** Does this power have to cross water to reach any enemy? */
function needsSea(s: GameState): boolean {
  const t = powerTeam(s.active);
  const front = frontDistance(s, t);
  const hubs = Object.keys(facilityMap(s)).filter((id) => s.owners[id] === s.active);
  return !hubs.some((h) => (front.get(h) ?? 99) <= 3);
}

/** Enemy warships and aircraft of the strongest single power that could strike ships launched into `z` next turn. */
function strikeAt(s: GameState, z: string, t: Team): Unit[] {
  const air = new Set([z]), sea = new Set([z]);
  let ring = [z];
  for (let step = 0; step < 3; step++) {
    const next: string[] = [];
    for (const c of ring) {
      const ns = isSea(c) ? [...seaNeighbors(c), ...coastRegions(c)] : [...landNeighborsAll(c), ...regionCoast(c)];
      for (const n of ns) if (!air.has(n)) { air.add(n); next.push(n); if (isSea(n) && step < 2) sea.add(n); }
    }
    ring = next;
  }
  const by = new Map<string, Unit[]>();
  for (const u of s.units) {
    if (u.owner === "N" || unitTeam(u) === t || def(u.type).atk <= 0) continue;
    const hits = isAir(u) ? air.has(u.loc) : isShip(u) && !u.loadedOn && sea.has(u.loc);
    if (hits) (by.get(u.owner) ?? by.set(u.owner, []).get(u.owner)!).push(u);
  }
  let worst: Unit[] = [];
  for (const us of by.values()) if (power(us, true) > power(worst, true)) worst = us;
  return worst;
}
/** How badly transports launched into `z` would fare: 0 is safe, 1 or more means the enemy would expect to sink them. */
function launchRisk(s: GameState, z: string, t: Team, ordered: UnitType[] = []): number {
  const foes = strikeAt(s, z, t);
  if (!foes.length) return 0;
  const escort = [
    ...unitsAt(s, z).filter((x) => unitTeam(x) === t && isShip(x) && x.type !== "transport"),
    ...ordered.filter((x) => def(x).dom === "sea" && x !== "transport").map((type, i) => ({ id: `order${i}`, type, owner: s.active, loc: z, dmg: 0 }) as Unit),
  ];
  return odds(foes, escort);
}
const LAUNCH_RISK = 1.3;
const launchZones = (s: GameState) => [...new Set(deployOptions(s, "transport").filter((o) => o.ok).flatMap((o) => o.seas.filter((z) => z.ok).map((z) => z.id)))];

/** Our big factories (income 5 or more, worth a raid) with no anti-air gun of ours standing in them. */
const gunless = (s: GameState, p: PowerId) =>
  Object.keys(facilityMap(s)).filter((h) => s.owners[h] === p && RULES.regions[h]!.income >= 5 && !unitsAt(s, h).some((u) => u.owner === p && u.type === "aa_gun"));
/** Is this a land war for us: an enemy capital or victory city within 3 marches of a factory, or an army at one's door? */
function marching(s: GameState, p: PowerId): boolean {
  const t = powerTeam(p);
  const hubs = Object.keys(facilityMap(s)).filter((h) => s.owners[h] === p);
  if (hubs.some((h) => shortfall(s, h, t, unitsAt(s, h).filter((x) => unitTeam(x) === t && !isShip(x))))) return true;
  const seen = new Set(hubs);
  let ring = hubs;
  for (let step = 0; step < 3; step++) {
    const next: string[] = [];
    for (const r of ring) for (const n of walkNeighbors(s, r)) {
      if (seen.has(n) || isSea(n)) continue;
      seen.add(n); next.push(n);
      if (s.owners[n] !== "N" && regionTeam(s, n) !== t && (RULES.regions[n]!.vp > 0 || CAPITALS[s.owners[n] as PowerId] === n)) return true;
    }
    ring = next;
  }
  return false;
}

/**
 * Japan's shopping discipline (#267 round 2): boats only for troops actually waiting to sail (and no more than two
 * empty), about two aircraft a round, and money above about 20 is spent rather than banked.
 */
const JAPAN = { power: "J" as PowerId, idleBoats: 2, airPerRound: 2, bank: 20, forwardIncome: 25 };
/** Japan: are there troops at home with no empty boat to carry them (counting what is on order)? */
function boatsWanted(s: GameState, p: PowerId): boolean {
  const ordered = s.reserve[p];
  const idle = boatsOf(s, p).filter((tr) => !cargoOf(s, tr.id).length).length + ordered.filter((x) => x === "transport").length;
  if (idle >= JAPAN.idleBoats) return false;
  const ports = s.heldHubs.filter((h) => s.owners[h] === p && regionCoast(h).length);
  const waiting = spare(s, s.units.filter((u) => u.owner === p && ports.includes(u.loc) && CARGO.includes(u.type)), powerTeam(p)).length
    + ordered.filter((x) => CARGO.includes(x)).length;
  return waiting - idle * 2 >= 2;
}

/**
 * Sealift (#267 item 4): troops waiting at a coastal factory with no march to the war (Britain, Japan, both US coasts)
 * want one transport per heavy unit, each sailing with an infantryman, as the agents bought them (9 by round 4).
 */
const SEALIFT = { march: 3, perTurn: 3 };
/** For each factory of ours whose troops must sail: how many more empty transports it wants than it has to hand. */
export function sealiftNeed(s: GameState, p: PowerId = s.active): Map<string, number> {
  const t = powerTeam(p), front = frontDistance(s, t);
  const empty = boatsOf(s, p).filter((tr) => !cargoOf(s, tr.id).length);
  const out = new Map<string, number>();
  for (const h of Object.keys(facilityMap(s))) {
    if (s.owners[h] !== p || !regionCoast(h).length || (front.get(h) ?? 99) <= SEALIFT.march) continue;
    const troops = spare(s, s.units.filter((u) => u.owner === p && u.loc === h && !u.loadedOn && CARGO.includes(u.type)), t);
    const heavy = troops.filter((u) => u.type !== "infantry").length;
    const want = Math.max(heavy, Math.ceil(troops.length / 2));
    const near = new Set(regionCoast(h));
    for (const z of [...near]) for (const n of seaNeighbors(z)) near.add(n);
    const short = want - empty.filter((tr) => near.has(tr.loc)).length;
    if (short > 0) out.set(h, short);
  }
  return out;
}

/** What to build next, given what is already on order. */
export function nextPurchase(s: GameState, style: BotStyle): UnitType {
  const p = s.active;
  const have = (ty: UnitType) => s.units.filter((u) => u.owner === p && u.type === ty).length + s.reserve[p].filter((x) => x === ty).length;
  const owned = s.units.filter((u) => u.owner === p);
  const coastal = regionCoastHubs(s, p) > 0;
  const overseas = coastal && needsSea(s);
  const nav = navalBalance(s);
  const ordered = s.reserve[p];
  const onOrder = ordered.reduce((n, x) => n + def(x).cost, 0);
  const budget = s.credits[p] + onOrder;
  const spent = (dom: "sea" | "air") => ordered.reduce((n, x) => n + (def(x).dom === dom ? def(x).cost : 0), 0);

  const japan = p === JAPAN.power;
  const groundPick = (): UnitType => {
    const inf = have("infantry"), tanks = have("tank"), art = have("artillery");
    if (tanks < inf * 0.35 * style.armor) return "tank";
    if (art < inf * 0.3) return "artillery";
    return "infantry";
  };
  const airFull = japan && ordered.filter((x) => def(x).dom === "air").length >= JAPAN.airPerRound;
  // a hub with no gun gets one, once the enemy has bombers to raid it
  const bombers = s.units.some((u) => u.owner !== "N" && unitTeam(u) !== powerTeam(p) && u.type === "bomber");
  if (bombers && ordered.length === 2 && !ordered.includes("aa_gun") && gunless(s, p).length) return "aa_gun";
  // a field gun to escort advances once the enemy fields real air power
  const enemyAir = s.units.filter((u) => u.owner !== "N" && unitTeam(u) !== powerTeam(p) && isAir(u)).length;
  if (enemyAir >= 3 && have("mobile_aa_gun") < Math.min(overseas ? 1 : 3, Math.ceil(enemyAir / 4)) && ordered.length >= 2 && ordered.length <= 5 && !ordered.includes("mobile_aa_gun")) return "mobile_aa_gun";

  // with an enemy capital or victory city a short march away, or an army at the door, the money goes on the army
  const landWar = marching(s, p) && spent("sea") + spent("air") + 10 > budget * 0.2;
  // a land power with no fleet leaves the sea to its allies; transports are wasted while enemy ships rule it
  const atSea = coastal && (overseas || owned.some(isShip));
  if (atSea) {
    const escorted = nav.ours >= nav.theirs * 0.5 || have("transport") < 2;
    const t = powerTeam(p), zones = launchZones(s);
    const safe = (extra: UnitType[]) => !zones.length || zones.some((z) => launchRisk(s, z, t, [...ordered, ...extra]) < LAUNCH_RISK);
    const boatsOrdered = ordered.filter((x) => x === "transport").length;
    const lift = [...sealiftNeed(s, p).values()].reduce((a, b) => a + b, 0) - boatsOrdered;
    const fleet = overseas && (japan ? boatsWanted(s, p) : have("transport") < Math.min(8, 2 + Math.floor(incomeOf(s, p) / 6))) && boatsOrdered < 2;
    // sealift is judged by the launch waters alone (safe, below), not by the fleet count across the oceans
    if ((escorted && fleet) || (lift > 0 && boatsOrdered < SEALIFT.perTurn)) {
      if (safe([])) return "transport";
      // the launch waters are covered by enemy guns or aircraft: buy the escort first if one would do, else no boats
      if (budget >= 16 && safe(["destroyer"])) return "destroyer";
      if (budget >= 27 && safe(["battleship"])) return "battleship";
    }
    if (!overseas && have("transport") < 1 && ordered.length === 3 && style.naval > 0.9 && safe([])) return "transport";
    const share = (overseas ? 0.35 : 0.12) * style.naval;
    // warships with nothing to carry or guard are wasted on a land power (Russia's lone destroyers)
    const fleetWork = overseas || have("transport") > 0;
    if (fleetWork && !landWar && nav.theirs > 0 && nav.ours < nav.theirs * 1.2 * style.naval && spent("sea") < budget * share) {
      if (have("carrier") * 2 > have("fighter") + 1 && !airFull) return "fighter";
      if (budget >= 40 && have("battleship") < 2) return "battleship";
      if (budget >= 30 && have("carrier") < 2) return "carrier";
      if (have("destroyer") <= have("submarine")) return budget >= 24 && have("cruiser") < 2 ? "cruiser" : "destroyer";
      return "submarine";
    }
  }
  // an army already waiting at home for ships is worth less than more reach
  const idle = overseas && have("infantry") + have("tank") + have("artillery") > have("transport") * 4 + 6;
  const airShare = (idle ? 0.5 : 0.22) * style.air;
  const airValue = owned.filter(isAir).reduce((n, u) => n + def(u.type).cost, 0) + spent("air");
  const total = owned.reduce((n, u) => n + def(u.type).cost, 0) + onOrder || 1;
  if (!landWar && !airFull && airValue / total < airShare) return have("bomber") * 3 < have("fighter") ? "bomber" : "fighter";
  return groundPick();
}

/**
 * Credits to keep in hand through purchase for this turn's neutral attacks (R042-04: the penalty is paid as the units go
 * in, or the move is refused): one penalty when an occupied neutral borders our ground, none otherwise.
 */
function neutralReserve(s: GameState): number {
  if (!s.toggles.neutral_penalty) return 0;
  const p = s.active;
  const troops = (r: string) => s.units.some((u) => u.loc === r && u.owner === p && isLand(u) && !isAAType(u.type));
  // #267 item 2: a neutral victory city a transport of ours can reach (Indonesia) is worth the fee as well
  const boats = boatsOf(s, p).filter((tr) => aboard(s, tr).length || coastRegions(tr.loc).some((r) => s.owners[r] === p && troops(r)));
  const shipping = boats.length ? seaDistance(boats.map((tr) => tr.loc)) : null;
  const afloat = (id: string) => !!shipping && regionCoast(id).some((z) => (shipping.get(z) ?? 99) <= TRANSPORT_REACH);
  const targets = Object.keys(RULES.regions).filter((id) => s.owners[id] === "N" && !RULES.regions[id]!.closed && s.units.some((u) => u.loc === id && u.owner === "N")
    && (walkNeighbors(s, id).some((n) => s.owners[n] === p && troops(n)) || (RULES.regions[id]!.vp > 0 && afloat(id))));
  if (!targets.length) return 0;
  // one fee a turn per neutral entered: two victory cities in reach are worth two
  return RULE_NUMBERS.neutralPenalty * (targets.filter((id) => RULES.regions[id]!.vp > 0).length >= 2 ? 2 : 1);
}

function purchaseStep(s: GameState, style: BotStyle): Action {
  const p = s.active;
  const keep = neutralReserve(s), cash = Math.max(0, s.credits[p] - keep);
  const cap = s.heldHubs.reduce((a, h) => a + hubCapacity(s, h), 0);
  // repair only when the damage would leave money unspent: the units the credits buy no longer fit
  const hurt = s.heldHubs.find((h) => facilityDamage(s, h) > 0 && cash > 0);
  if (hurt && cap < Math.floor(cash / 4)) return { type: "repair", at: hurt, points: Math.min(facilityDamage(s, hurt), Math.floor(cash / 4) - cap) };
  // a factory at the front, before the units
  // a capital that a landing in sight would take comes before a new factory and before any dearer unit
  const home = homeBuy(s);
  if (!home && !s.reserve[p].length && !facilitiesToPlace(s, p) && !facilityBuyBlock(s, p) && cash >= FACILITY_COST + 9 && forwardSite(s, p)) return { type: "buyFacility" };
  const queued = s.reserve[p].length;
  if (queued < cap) {
    let pick = home || holdBuy(s, cap - queued, cash) ? "infantry" as UnitType : nextPurchase(s, style);
    // a besieged post with a factory: infantry for every place it has. Russia buys nothing dearer than artillery after that
    const siege = ownSieges(s).find((g) => s.heldHubs.includes(g.cap));
    if (siege) pick = s.reserve[p].filter((x) => def(x).dom === "land").length < hubCapacity(s, siege.cap) || cash < def("artillery").cost ? "infantry" : "artillery";
    if (def(pick).dom === "sea" && !deployOptions(s, pick).some((o) => o.ok)) pick = "infantry";
    if (unitCost(s, p, pick) > cash) pick = cash >= 8 ? "tank" : cash >= 5 ? "artillery" : "infantry";
    // Japan spends its money down: when the factory's room would leave more than about 20 banked, buy dearer troops
    if (!home && p === JAPAN.power && (pick === "infantry" || pick === "artillery") && cash - JAPAN.bank > (cap - queued) * def(pick).cost) pick = "tank";
    if (unitCost(s, p, pick) <= cash) return { type: "buy", unit: pick, n: 1 };
  } else if (cash >= FACILITY_COST + 8 && !facilitiesToPlace(s, p) && !facilityBuyBlock(s, p)
    && Object.keys(facilityMap(s)).filter((id) => s.owners[id] === p).length < 4 && richestSite(s, p)) {
    // production-capped and flush with credits: buy another facility, placed in deploy in the richest safe territory
    return { type: "buyFacility" };
  }
  return { type: "endPhase" };
}

/**
 * A factory nearer the war than home, if this power wants one now: Germany (once it earns 30) and the US one beside an
 * enemy capital, never where it would fall next turn. Japan (#267 item 4) builds one on the mainland (Manchuria or
 * Coastal China) once it earns 25, so five troops a turn deploy at the front with no shipping, as the agents did; its
 * island troops still get boats (sealiftNeed).
 */
function forwardSite(s: GameState, p: PowerId): string | null {
  const t = powerTeam(p);
  const mine = Object.keys(facilityMap(s)).filter((h) => s.owners[h] === p);
  if (mine.length >= 4) return null;
  const safe = (id: string) => !shortfall(s, id, t, unitsAt(s, id).filter((x) => unitTeam(x) === t && !isShip(x)));
  let sites: string[] = [];
  if ((p === "G" && incomeOf(s, p) >= 30) || p === "A") {
    const capitals = POWERS.filter((q) => powerTeam(q) !== t).map((q) => CAPITALS[q]).filter((c) => s.owners[c] !== "N" && regionTeam(s, c) !== t);
    sites = buildableSites(s, p).filter((id) => RULES.regions[id]!.income >= (p === "A" ? 5 : 3) && walkNeighbors(s, id).some((n) => capitals.includes(n)));
  }
  if (p === JAPAN.power && incomeOf(s, p) >= JAPAN.forwardIncome) {
    const front = frontDistance(s, t);
    if (!mine.some((h) => (front.get(h) ?? 99) <= 2)) sites = buildableSites(s, p).filter((id) => RULES.regions[id]!.income >= 5 && (front.get(id) ?? 99) <= 2);
  }
  return sites.filter(safe).sort((x, y) => RULES.regions[y]!.income - RULES.regions[x]!.income || x.localeCompare(y))[0] ?? null;
}

/** Where the bot puts a facility: the richest territory that can take one, if it earns 3 or more. */
function richestSite(s: GameState, p: PowerId): string | null {
  const best = buildableSites(s, p).sort((x, y) => RULES.regions[y]!.income - RULES.regions[x]!.income)[0];
  return best && RULES.regions[best]!.income >= 3 ? best : null;
}

/** Fight one round at a time so a losing attack can be called off. */
function combatStep(s: GameState): Action {
  const p = s.active, t = powerTeam(p);
  const loc = pendingBattles(s)[0];
  if (!loc) return { type: "endPhase" };
  const ask = bombardChoices(s).find((c) => !c.pick || !c.options.includes(c.pick));
  if (ask) return { type: "bombardTarget", shipId: ask.shipId, loc: ask.options[0]! };
  const info = s.battles[loc];
  if ((info?.round ?? 0) > 0) {
    const { atk, dfn } = battleSides(s, loc);
    // R042-18: aircraft can't fall back onto fresh captures, so a retreat is possible only if every retreating unit has somewhere to go
    const rs = retreaters(s, loc);
    const stuck = !rs.length || !retreatOptions(s, loc).length; // RULE-RETREAT: the army falls back together, to one place they can all reach
    const hopeless = !atk.some((u) => def(u.type).atk > 0);
    const noGround = !isSea(loc) && !atk.some(isLand);
    if (!stuck && (hopeless || (noGround && odds(atk, dfn) < 1.2) || odds(atk, dfn) < 0.7) && (hopeless || !pressOn(s, loc))) return { type: "retreat", loc };
    // bombers and fighters alone, unable to leave: just finish it
    return { type: "fight", loc, mode: (info!.round >= 12 ? "all" : "round") };
  }
  return { type: "fight", loc, mode: "round" };
}

function supportStep(s: GameState): Action {
  const p = s.active, t = powerTeam(p);
  { const wing = siegeWingStep(s); if (wing) return wing; }
  // aircraft home first
  for (const u of s.units) {
    if (u.owner !== p || !isAir(u)) continue;
    const ok = u.loadedOn ? true : isSea(u.loc) ? unitsAt(s, u.loc).some((c) => c.type === "carrier" && unitTeam(c) === t && freeSlot(s, c, "air", u.type)) : canLand(s, u, u.loc);
    if (ok) continue;
    const opts = [...moveTargets(s, u, true)].filter(([l]) => !isSea(l) || unitsAt(s, l).some((c) => c.type === "carrier" && unitTeam(c) === t && freeSlot(s, c, "air", u.type)));
    if (!opts.length) continue;
    // nearest the front
    const front = frontDistance(s, t);
    opts.sort((a, b) => (front.get(a[0]) ?? 9) - (front.get(b[0]) ?? 9) || a[1].cost - b[1].cost);
    // Axis aircraft (#267 round 2) don't park where the enemy would probably destroy them
    if (t === "Axis") {
      const holds = (l: string) => {
        if (isSea(l)) return true;
        const foes = threatTo(s, l, t);
        return !foes.length || odds(foes, [...holders(unitsAt(s, l).filter((x) => unitTeam(x) === t && !isShip(x))), u]) <= 1;
      };
      const safe = opts.find(([l]) => holds(l));
      if (safe) return move([u], safe[0]);
    }
    return move([u], opts[0]![0]);
  }
  // R042-16, carrier must commit (#270): a carrier that can still reach a fighter waiting at sea goes to catch it
  for (const { carrier, zone } of supportEndAir(s).catchMoves) return move([carrier], zone); // the same plan the move check uses
  for (const siege of ownSieges(s)) { const relief = siegeRelief(s, siege); if (relief.length) return moveGroup(relief, siege.cap); }
  { const hold = holdStep(s); if (hold) return hold; }
  const front = frontDistance(s, t);
  const backsOff = p === "R";
  const doomed = (r: string, coming: Unit[] = []) => {
    const foes = guardThreat(s, r, t);
    return foes.length > 0 && odds(foes, [...unitsAt(s, r).filter((x) => unitTeam(x) === t && !isShip(x)), ...coming]) > LOST_CAUSE;
  };
  const posted = siegeWing(s);
  // shore up key regions that would fall to the next enemy turn
  const keys = Object.keys(RULES.regions).filter((r) => s.owners[r] !== "N" && regionTeam(s, r) === t && isKey(s, r) && shortfall(s, r, t, unitsAt(s, r).filter((x) => unitTeam(x) === t && !isShip(x))))
    .sort((a, b) => targetValue(s, b) - targetValue(s, a));
  const points = keys.filter(isPoint);
  // one move search per unit for this step
  const targetsOf = new Map<string, Set<string>>();
  const mt = (x: Unit) => targetsOf.get(x.id) ?? targetsOf.set(x.id, new Set(moveTargets(s, x, true).keys())).get(x.id)!;
  if (points.length && keys.length > 1) {
    // victory territories that help can save come first: those taken this turn, then the weakest
    const here = (r: string) => unitsAt(s, r).filter((x) => unitTeam(x) === t && !isShip(x));
    const rank = new Map(points.map((r) => {
      const help = s.units.filter((u) => u.owner === p && !posted.has(u.id) && !u.loadedOn && u.loc !== r && u.moves > 0 && !isShip(u) && mt(u).has(r));
      const saved = !shortfall(s, r, t, [...here(r), ...help.filter(isAir), ...spare(s, help.filter(isLand), t)]);
      return [r, { tier: !saved ? 2 : s.takenThisTurn?.includes(r) ? 0 : 1, weak: odds(guardThreat(s, r, t), here(r)) }] as const;
    }));
    const tier = (r: string) => rank.get(r)?.tier ?? 2;
    keys.sort((a, b) => tier(a) - tier(b) || (tier(a) < 2 ? rank.get(b)!.weak - rank.get(a)!.weak : 0));
  }
  for (const r of keys) {
    const help = s.units.filter((u) => u.owner === p && !posted.has(u.id) && !u.loadedOn && u.loc !== r && u.moves > 0 && !isShip(u) && mt(u).has(r));
    const free = [...help.filter(isAir), ...spare(s, help.filter(isLand), t)];
    if (backsOff && r !== CAPITALS[p] && doomed(r, free)) continue;
    // with two victory territories short, the first takes what it needs and leaves the rest for the other
    if ((p === FIELD_ARMY.power || (points.length > 1 && isPoint(r))) && free.length) {
      // only as much as the region needs, the field army's troops last
      const stack = mainStack(s);
      const here = unitsAt(s, r).filter((x) => unitTeam(x) === t && !isShip(x));
      const sorted = free.slice().sort((a, b) => (a.loc === stack ? 1 : 0) - (b.loc === stack ? 1 : 0) || def(b.type).def_ / def(b.type).cost - def(a.type).def_ / def(a.type).cost || a.id.localeCompare(b.id));
      const pick: Unit[] = [];
      for (const u of sorted) { pick.push(u); if (!shortfall(s, r, t, [...here, ...pick])) break; }
      return moveGroup(pick, r);
    }
    if (free.length) return moveGroup(free, r);
  }
  { const adv = advanceStep(s); if (adv) return adv; }
  { const road = roadMarchStep(s, mt); if (road) return road; }
  // Russia gives up ground it can't hold: the army falls back toward a factory and leaves one cheap unit to block
  if (backsOff) { const back = fallBack(s); if (back) return back; }
  // Mobile guns cover the exposed industrial hubs first (no gun there yet, close to the front), the rest escort the field armies
  const enemyAirNow = s.units.some((x) => x.owner !== "N" && unitTeam(x) !== t && isAir(x));
  for (const g of s.units) {
    if (g.owner !== p || g.type !== "mobile_aa_gun" || g.loadedOn || g.moves <= 0) continue;
    const hubs = Object.keys(facilityMap(s)).filter((h) => s.owners[h] === p && (front.get(h) ?? 99) <= 3 && !unitsAt(s, h).some((x) => x.owner === p && isAAType(x.type) && x.id !== g.id));
    const here = hubs.includes(g.loc) || (unitsAt(s, g.loc).some((x) => x.owner === p && x.type === "aa_gun"));
    if (!enemyAirNow || here) continue;
    const opts = hubs.filter((h) => h !== g.loc && moveTargets(s, g, true).has(h)).sort((x, y) => (front.get(x) ?? 99) - (front.get(y) ?? 99) || x.localeCompare(y));
    if (opts[0]) return move([g], opts[0]);
  }
  // troops march to the front, or to a port if the fighting is overseas
  const overseas = needsSea(s);
  const ports = new Set<string>();
  if (overseas) for (const tr of s.units) if (tr.owner === p && tr.type === "transport") for (const r of coastRegions(tr.loc)) if (s.owners[r] === p) ports.add(r);
  if (overseas && !ports.size) for (const h of s.heldHubs) if (regionCoast(h).length) ports.add(h);
  const portDist = new Map<string, number>();
  if (overseas) {
    const q = [...ports];
    for (const r of q) portDist.set(r, 0);
    for (let i = 0; i < q.length; i++) for (const n of walkNeighbors(s, q[i]!)) if (s.owners[n] === p && !portDist.has(n)) { portDist.set(n, portDist.get(q[i]!)! + 1); q.push(n); }
  }
  const goal = (r: string) => Math.min(front.get(r) ?? 99, overseas ? (portDist.get(r) ?? 99) + 1 : 99);
  const pacific = pacificWar(s);
  const fieldArmy = p === FIELD_ARMY.power ? mainStack(s) : null;
  // don't march into the arms of a bigger army: stop a step back unless the place is worth holding at a cost
  const foesAt = new Map<string, Unit[]>();
  const exposed = (l: string, from: string) => {
    if (isKey(s, l)) return false;
    const foes = foesAt.get(l) ?? foesAt.set(l, threatTo(s, l, t)).get(l)!;
    if (!foes.length) return false;
    const coming = spare(s, s.units.filter((x) => x.loc === from && x.owner === p && isLand(x) && x.moves > 0 && !x.loadedOn && mt(x).has(l)), t);
    return odds(foes, [...unitsAt(s, l).filter((x) => unitTeam(x) === t && !isShip(x)), ...coming]) > 1;
  };
  for (const u of s.units) {
    if (u.owner !== p || !isLand(u) || u.loadedOn || u.moves <= 0) continue;
    // troops raised for the Pacific wait on the West Coast for their ships
    if (pacific && u.loc === PACIFIC.port) continue;
    if (fieldArmy && u.loc === fieldArmy) continue;
    const here = goal(u.loc);
    if (here <= 1) continue;
    if (!spare(s, [u], t).length) continue;
    const opts = [...mt(u)].filter((l) => !isSea(l) && goal(l) < here && !exposed(l, u.loc) && !(backsOff && doomed(l))).sort((a, b) => goal(a) - goal(b) || a.localeCompare(b));
    if (opts[0]) {
      const group = s.units.filter((x) => x.loc === u.loc && x.owner === p && x.type === u.type && x.moves > 0 && !x.loadedOn && mt(x).has(opts[0]!));
      const free = spare(s, group, t);
      return move(free.length ? free : [u], opts[0]);
    }
  }
  const embark = embarkStep(s);
  if (embark) return embark;
  const convoy = convoyStep(s);
  if (convoy) return convoy;
  const home = seaDistance(myHubCoasts(s));
  const enemy = seaDistance(enemyCoasts(s, t));
  // warships: shield transports and home ports, otherwise press toward enemy coasts in company
  const rival = pacific ? rivalWaters(s) : [];
  // with a war on in two oceans, each fleet answers for its own
  const fleets = rival.length
    ? [{ pac: true, at: (u: Unit) => inPacific(u) }, { pac: false, at: (u: Unit) => !inPacific(u) }]
    : [{ pac: false, at: (_: Unit) => true }];
  for (const fleet of fleets) {
  const mine = s.units.filter((u) => u.owner === p && isShip(u) && u.type !== "transport" && fleet.at(u));
  const escortees = s.units.filter((u) => u.owner === p && u.type === "transport" && fleet.at(u)).map((u) => u.loc);
  // the Pacific fleet with nothing to escort holds forward at Hawaii rather than in port
  const guard = escortees.length ? seaDistance(escortees) : fleet.pac ? seaDistance([PACIFIC.station]) : home;
  const strength = power(mine, true);
  const enemyStrength = power(s.units.filter((u) => isShip(u) && u.owner !== "N" && unitTeam(u) !== t && u.type !== "transport" && fleet.at(u)), false);
  const goalMap = strength > enemyStrength * 0.6 && !escortees.length ? (fleet.pac ? seaDistance(rival) : enemy) : guard;
  for (const u of mine) {
    if (u.moves <= 0) continue;
    if (isIcedIn(s, u)) { const out = [...moveTargets(s, u, true).keys()][0]; if (out) return move([u], out); }
    const here = goalMap.get(u.loc) ?? 99;
    if (here === 0) continue;
    const opts = [...moveTargets(s, u, true)].filter(([z]) => isSea(z) && (goalMap.get(z) ?? 99) < here && !threatened(s, z, t, unitsAt(s, z).filter((x) => unitTeam(x) === t).concat(u)))
      .sort((a, b) => goalMap.get(a[0])! - goalMap.get(b[0])!);
    if (opts[0]) return move([u], opts[0][0]);
  }
  }
  return { type: "endPhase" };
}
/** Enemy odds (Lanchester, so 1.22 is about a 1.5 times stronger army) at which ground is given up rather than fed. */
const LOST_CAUSE = 1.22;
/** Move an army that would be overrun where it stands one step nearer our nearest factory, leaving its cheapest unit. */
function fallBack(s: GameState): Action | null {
  const p = s.active, t = powerTeam(p);
  const hubs = Object.keys(facilityMap(s)).filter((h) => s.owners[h] === p);
  const dist = new Map(hubs.map((h) => [h, 0]));
  const q = [...hubs];
  for (let i = 0; i < q.length; i++) for (const n of walkNeighbors(s, q[i]!)) if (!dist.has(n) && regionTeam(s, n) === t && s.owners[n] !== "N") { dist.set(n, dist.get(q[i]!)! + 1); q.push(n); }
  const locs = new Set(s.units.filter((u) => u.owner === p && isLand(u) && !u.loadedOn && u.moves > 0).map((u) => u.loc));
  for (const loc of [...locs].sort()) {
    if (isKey(s, loc) || regionTeam(s, loc) !== t || hostileAt(s, loc, t).length) continue;
    const foes = threatTo(s, loc, t);
    const here = unitsAt(s, loc).filter((x) => unitTeam(x) === t && !isShip(x));
    if (!foes.length || odds(foes, here) <= LOST_CAUSE) continue;
    const able = here.filter((u) => u.owner === p && isLand(u) && u.moves > 0 && !isAAType(u.type)).sort((a, b) => def(a.type).cost - def(b.type).cost || a.id.localeCompare(b.id));
    // someone stays behind to stop tanks driving straight through
    const go = here.some((u) => isLand(u) && !isAAType(u.type) && !able.includes(u)) ? able : able.slice(1);
    const d0 = dist.get(loc) ?? 99;
    const to = go.length ? [...moveTargets(s, go[0]!, true).keys()].filter((l) => !isSea(l) && (dist.get(l) ?? 99) < d0).sort((a, b) => dist.get(a)! - dist.get(b)! || a.localeCompare(b))[0] : undefined;
    if (to) return move(go.filter((u) => moveTargets(s, u, true).has(to)), to);
  }
  return null;
}
/** Would ships ending at `z` be overrun by an enemy fleet one move away? */
function threatened(s: GameState, z: string, t: Team, company: Unit[] = []): boolean {
  const near = new Set([z, ...seaNeighbors(z)]);
  const foes = s.units.filter((u) => near.has(u.loc) && !u.loadedOn && u.owner !== "N" && unitTeam(u) !== t && isShip(u) && u.type !== "transport");
  if (!foes.length) return false;
  const friends = company.length ? company : unitsAt(s, z).filter((x) => unitTeam(x) === t && isShip(x));
  return odds(foes, friends) > 1.3;
}

/**
 * R045-01: engage enemy ships sharing a sea zone with ours when the battle is a good one: at least ENGAGE.win to win,
 * transports not put at risk, and either the enemy there stands in the way of our shipping (our transports in that zone,
 * or a zone our factories launch from) or the trade is worth it (more value sunk than lost).
 */
const ENGAGE = { win: 0.7, transportSafe: 0.9, trials: 40 };
const engageMemo = new Map<string, ReturnType<typeof simulateBattle> | null>();
function engageStep(s: GameState): Action | null {
  const zones = engageOptions(s);
  if (!zones.length) return null;
  const hubSeas = new Set(myHubCoasts(s));
  for (const z of zones) {
    const { atk, dfn } = battleSides(s, z);
    if (odds(atk, dfn) < 1) continue; // quick look first: rolling a forecast for a hopeless fight is wasted time
    // the same stand-off is asked about at every step of the attack moves: roll its forecast once
    const key = `${s.rng}|${s.round}|${s.active}|${z}|${[...atk, ...dfn].map((u) => `${u.id}.${u.dmg}`).join(",")}`;
    let r = engageMemo.get(key);
    if (r === undefined) {
      try { r = simulateBattle(s, z, ENGAGE.trials); } catch { r = null; }
      if (engageMemo.size > 200) engageMemo.clear();
      engageMemo.set(key, r);
    }
    if (!r) continue;
    if (r.win < ENGAGE.win) continue;
    const boats = r.attStart.transport ?? 0;
    if (boats && (r.attSurv.transport ?? 0) < boats * ENGAGE.transportSafe) continue;
    const blocks = boats > 0 || hubSeas.has(z) || unitsAt(s, z).some((u) => u.owner === s.active && u.type === "transport");
    // the same order a player gives: the ships move to the zone they are already in (R045-01)
    if (blocks || r.defLossCost > r.attLossCost) return { type: "move", unitIds: atk.filter((u) => !u.loadedOn).map((u) => u.id), to: z };
  }
  return null;
}

/**
 * Counting points (rule A-01, 0.4.9). The war is decided on the points held at the end of a round, after Russia's turn, and
 * at the turn limit on the margin, then on income. With a side within COUNT.near points of the threshold, or in the last two
 * rounds, the bot projects that check: who will hold each point once the seats still to move have made the captures in
 * their reach. It then makes the attacks (countStep), garrisons (holdStep, deploy, holdBuy) and refusals to retreat
 * (pressOn) that raise its chance there, at odds it would not take otherwise. When `counting` is false none of it runs.
 */
const COUNT = {
  /** Points short of the threshold at which a side counts as near it; how many last rounds always count. */
  near: 2, rounds: 2,
  /** What a certain win is worth in credits of army, and the least rise in the chance of winning worth acting on. */
  stake: 300, gain: 0.04,
  /** The same in the last round, when an army has no other use. */
  lastGain: 0.008,
  /** Chance of losing at the check, after the attacks it can make with troops to spare, at which garrisons go too (for twice the usual gain). */
  desperate: 0.1,
  /** What a point of margin is worth in the round before the last; and, to a war that goes on, ending a round one or two points short. */
  margin: 0.05, short: [0.2, 0.08],
  /** Rough win chance: the normal curve at this times ln(odds) times the root of the units engaged (fitted to 500 forecasts). */
  curve: 1.4,
  /** Battles rolled per forecast; plans rolled for per step, and how close to the first look's best the others must be. */
  trials: 20, plans: 2, rival: 0.05,
};
const lastRound = (s: GameState) => s.round >= s.toggles.turn_limit;
export const counting = (s: GameState) => s.toggles.turn_limit - s.round < COUNT.rounds
  || (s.round >= RULE_NUMBERS.vpFromRound && Math.max(vpOf(s, "Axis"), vpOf(s, "Allies")) >= s.toggles.victory_vp - COUNT.near);

/** The normal curve's area below x (logistic approximation, within 0.01). */
const below = (x: number) => 1 / (1 + Math.exp(-1.702 * x));
type Side = Team | "N";
/** A force in numbers: attacking strength, size, ground troops, and the strength of those troops as a garrison. */
interface Might { pow: number; n: number; land: number; dpow: number }
/** One way a garrison may look by the time it is attacked, and how likely that is. */
interface Guard { p: number; pow: number; n: number }
interface Post { r: string; vp: number; held: Record<Side, number>; men: Record<Side, Guard[]> }
/** How an attack ends: held by ground troops, cleared with nobody left to stay, or beaten off with `left` of the garrison standing. */
interface Outcome { hold: number; clear: number; left: number; men: Guard }
const might = (us: Unit[]): Might => {
  const land = us.filter(isLand);
  return { pow: power(us, true), n: us.length, land: land.length, dpow: power(land, false) };
};
const EMPTY: Guard = { p: 1, pow: 0, n: 0 };
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
/** An attack by `a` on `g`, judged from strengths alone (the seats after ours, and a first look at our own plans). */
function clash(a: Might, g: Guard): Outcome {
  const men = (f: number): Guard => ({ p: 1, pow: a.dpow * f * f, n: a.land * f });
  if (!a.land && !a.n) return { hold: 0, clear: 0, left: 1, men: EMPTY };
  if (g.pow <= 0) return { hold: a.land ? 1 : 0, clear: a.land ? 0 : 1, left: 0, men: men(1) };
  const o = Math.sqrt(a.pow / g.pow), win = o > 0 ? below(COUNT.curve * Math.log(o) * Math.sqrt(a.n + g.n)) : 0;
  const kept = clamp(0.15 + 0.27 * o, 0.35, 0.95), lost = (1 - kept) * a.n;
  // the cheap troops fall first, so a few men under many aircraft may win and leave nobody to take the ground
  const stays = !a.land ? 0 : a.land === a.n ? 1 : below((a.land - lost) / (0.5 * Math.sqrt(a.n)));
  return { hold: win * stays, clear: win * (1 - stays), left: clamp(1 - 0.75 * o, 0.35, 1), men: men(clamp(1 - lost / Math.max(1, a.land), 0.2, 1)) };
}
/** What the check looks like: `win` our chance of the war (1 a win, 0 a loss, between them a war that goes on), `reach` and `lose` the chances that we and
 * the enemy win at it, `falls` how likely each point of ours is to be the enemy's by then. */
interface Verdict { win: number; reach: number; lose: number; falls: Map<string, number> }
/** Our side's captures: units to add, by territory. */
type Plan = Map<string, Unit[]>;

/**
 * The forecast of an attack, remembered for the next steps of the turn: a force planned in one step and sent in the next is
 * the same battle. The key holds everything the battle reads, units as they will stand there; only what a unit spends on
 * the way (its moves) is left out.
 */
function roll(s: GameState, add: Unit[], r: string): Forecast {
  const ids = new Set(add.map((u) => u.id));
  const units = s.units.filter((u) => ids.has(u.id) || u.loc === r)
    .map((u) => ({ ...u, moves: 0, m0: 0, attackMoved: undefined, ...(ids.has(u.id) ? { loc: r, from: u.loc, loadedOn: undefined } : {}) }));
  const key = JSON.stringify([r, s.rng, s.round, s.active, s.owners, s.battles[r] ?? null, s.tech, s.policy, s.bombardPick ?? null, s.toggles, effectiveLossOrder(s, r), units]);
  let f = ROLLS.get(key);
  if (!f) {
    f = forecast(s, add, r, COUNT.trials, true);
    if (ROLLS.size >= 400) ROLLS.clear();
    ROLLS.set(key, f);
  }
  return f;
}
const ROLLS = new Map<string, Forecast>();

/** The projection of the next check from this state, for the power to move. */
class Count {
  readonly t: Team; readonly foe: Team; readonly last: boolean;
  private readonly posts: Post[] = [];
  private readonly later: PowerId[];
  private readonly reach: Map<string, Map<string, Unit[]>>;
  /** Territory income decides the last round when the points are level. */
  private readonly worth = new Map<string, { ours: number; theirs: number; now: number }>();
  private readonly lead: number;
  private readonly ours = new Map<string, Unit[]>();
  constructor(readonly s: GameState) {
    const p = s.active;
    this.t = powerTeam(p); this.foe = this.t === "Axis" ? "Allies" : "Axis"; this.last = lastRound(s);
    const alive = (q: PowerId) => incomeOf(s, q) > 0 || s.units.some((u) => u.owner === q);
    this.later = POWERS.slice(POWERS.indexOf(p) + 1).filter(alive);
    this.reach = reachOf(s);
    this.lead = this.last ? grossTeamIncome(s, this.t) - grossTeamIncome(s, this.foe) : 0;
    const at = new Map<string, Unit[]>();
    for (const u of s.units) if (!isSea(u.loc) && !u.loadedOn) (at.get(u.loc) ?? at.set(u.loc, []).get(u.loc)!).push(u);
    for (const [r, g] of Object.entries(RULES.regions)) {
      if (g.closed || (!g.vp && !(this.last && g.income))) continue;
      const side = regionTeam(s, r) as Side, here = at.get(r) ?? [];
      const men = here.filter((u) => (u.owner === "N" ? "N" : unitTeam(u)) === side);
      const post: Post = { r, vp: g.vp, held: { Axis: 0, Allies: 0, N: 0 }, men: { Axis: [EMPTY], Allies: [EMPTY], N: [EMPTY] } };
      post.held[side] = 1; post.men[side] = [this.guard(r, men)];
      this.posts.push(post);
      const mine = side === this.t ? men.filter((u) => u.owner === p) : here.filter((u) => u.owner === p);
      if (mine.length) this.ours.set(r, mine);
      if (this.last) this.worth.set(r, this.income(r));
    }
  }
  private guard(r: string, us: Unit[]): Guard { return { p: 1, pow: power(us, false, russianWinter(this.s, r)), n: us.length }; }
  /** What `r` pays each side once it holds it, and what it adds to our lead now. */
  private income(r: string): { ours: number; theirs: number; now: number } {
    const s = this.s, g = RULES.regions[r]!, o = s.owners[r]!, home = g.owner;
    const holds = (q: PowerId) => s.owners[CAPITALS[q]] === q;
    const pays = (side: Team) => {
      if (o !== "N" && powerTeam(o) === side) return regionIncome(s, r) * (holds(o) ? 1 : 0.5);
      const back = home !== "N" && powerTeam(home) === side && holds(home); // liberated land goes back to its owner
      const base = abilities(s) && home === "R" && !back ? Math.ceil(g.income / RULE_NUMBERS.scorchedEarthDivisor) : g.income;
      return base * (back || side !== this.t || holds(s.active) ? 1 : 0.5);
    };
    let ours = pays(this.t), theirs = pays(this.foe);
    // a capital lost halves everything else its power earns
    if (o !== "N" && CAPITALS[o] === r) { const cut = (incomeOf(s, o) - g.income) / 2; if (powerTeam(o) === this.t) theirs += cut; else ours += cut; }
    const side = regionTeam(s, r);
    return { ours, theirs, now: side === this.t ? pays(this.t) : side === this.foe ? -pays(this.foe) : 0 };
  }
  /** Units of `q` that could attack `r` on its turn. */
  private threat(q: PowerId, r: string): Unit[] {
    const side = powerTeam(q), key = side + r;
    let by = this.reach.get(key);
    if (!by) this.reach.set(key, (by = threatsBy(this.s, r, side === "Axis" ? "Allies" : "Axis", undefined, true, false)));
    return by.get(q) ?? [];
  }
  /** One of our attacks as it would stand with `add` joining it: rolled when `exact`, else from strengths. */
  outcome(r: string, add: Unit[], exact: boolean): Outcome {
    const s = this.s, defenders = hostileAt(s, r, this.t);
    const force = [...(this.ours.get(r) ?? []).filter((u) => u.from !== r || u.unloaded), ...add];
    if (!defenders.length || !exact) return clash(might(force), defenders.length ? this.guard(r, defenders) : EMPTY);
    const f = roll(s, add, r), land = force.filter(isLand);
    const kept = land.length ? clamp(landIn(f.left) / Math.max(0.05, f.win) / land.length, 0.1, 1) : 0;
    return { hold: Math.min(f.hold, f.win), clear: Math.max(0, f.win - f.hold), left: f.foes, men: { p: 1, pow: power(land, false) * kept * kept, n: land.length * kept } };
  }
  /** Are we already fighting for `r`? */
  begun(r: string): boolean { return !!this.ours.get(r)?.length && hostileAt(this.s, r, this.t).length > 0; }
  /**
   * The check if we add `attack`, bring `guard` to our own points, and every later seat then takes what it can reach.
   * `roll`: which of our battles are played out rather than judged from strengths.
   */
  value(attack: Plan, guard: Plan = new Map(), roll: "none" | "begun" | "all" = "begun", set?: { r: string; out: Outcome }): Verdict {
    const gone = new Set<string>();
    for (const plan of [attack, guard]) for (const us of plan.values()) for (const u of us) gone.add(u.id);
    const posts = this.posts.map((x) => ({ ...x, held: { ...x.held }, men: { ...x.men } }));
    for (const x of posts) {
      const mine = this.ours.get(x.r), coming = guard.get(x.r);
      if (x.held[this.t] && (coming || mine?.some((u) => gone.has(u.id)))) {
        const stay = unitsAt(this.s, x.r).filter((u) => unitTeam(u) === this.t && !isShip(u) && !gone.has(u.id));
        x.men[this.t] = [this.guard(x.r, [...stay, ...(coming ?? [])])];
      }
      const add = attack.get(x.r);
      if (set?.r === x.r) this.strike(x, this.t, set.out);
      else if (add || this.begun(x.r)) this.strike(x, this.t, this.outcome(x.r, add ?? [], roll === "all" || (roll === "begun" && !add)));
    }
    const used = new Set<string>();
    for (const q of this.later) this.seat(posts, q, used);
    return this.score(posts);
  }
  /** `side` attacks a post held by the other (or neutral) with this outcome against its garrison as it stands. */
  private strike(x: Post, side: Team, out: Outcome) {
    const from = (["Axis", "Allies", "N"] as Side[]).filter((h) => h !== side && x.held[h] > 0);
    const before = x.held[side];
    let taken = 0;
    for (const h of from) {
      const kept = 1 - out.hold;
      taken += x.held[h] * out.hold;
      x.held[h] *= kept;
      if (kept > 0) x.men[h] = [{ p: out.clear / kept, pow: 0, n: 0 }, ...x.men[h].map((g) => ({ p: g.p * (1 - out.clear / kept), pow: g.pow * out.left * out.left, n: g.n * out.left }))];
    }
    x.held[side] += taken;
    if (taken > before) x.men[side] = [out.men];
  }
  /** A later seat's turn: its likeliest and richest captures first, each with troops the others leave it. */
  private seat(posts: Post[], q: PowerId, used: Set<string>) {
    const side = powerTeam(q);
    const options: { x: Post; us: Unit[]; score: number }[] = [];
    for (const x of posts) {
      if (x.held[side] > 0.95) continue;
      const us = this.threat(q, x.r).filter((u) => !used.has(u.id));
      if (!us.some(isLand)) continue;
      const chance = this.against(x, side, might(us)).hold;
      if (chance > 0.1) options.push({ x, us, score: chance * (x.vp * 10 + RULES.regions[x.r]!.income) * (1 - x.held[side]) });
    }
    options.sort((a, b) => b.score - a.score || a.x.r.localeCompare(b.x.r));
    for (const { x, us } of options) {
      const free = us.filter((u) => !used.has(u.id));
      if (!free.some(isLand)) continue;
      // no more than it takes: ground troops first, then aircraft
      const worst = Math.max(...(["Axis", "Allies", "N"] as Side[]).filter((h) => h !== side && x.held[h] > 0.05).flatMap((h) => x.men[h].filter((g) => g.p > 0.05).map((g) => g.pow)), 0);
      const send: Unit[] = [];
      for (const u of cheapFirst(free)) { send.push(u); if (power(send, true) >= worst * 2.5) break; }
      const out = this.against(x, side, might(send));
      if (out.hold <= 0.1) continue;
      for (const u of send) used.add(u.id);
      this.strike(x, side, out);
    }
  }
  /** An attack on a post whose garrison is only known by its chances. */
  private against(x: Post, side: Team, a: Might): Outcome {
    let total = 0;
    const sum = { hold: 0, clear: 0, left: 0 };
    let men = EMPTY, best = -1;
    for (const h of ["Axis", "Allies", "N"] as Side[]) if (h !== side && x.held[h] > 0) for (const g of x.men[h]) {
      const w = x.held[h] * g.p;
      if (w <= 0) continue;
      const o = clash(a, g);
      total += w; sum.hold += w * o.hold; sum.clear += w * o.clear; sum.left += w * o.left;
      if (w * o.hold > best) { best = w * o.hold; men = o.men; }
    }
    return total ? { hold: sum.hold / total, clear: sum.clear / total, left: sum.left / total, men } : { hold: 0, clear: 0, left: 1, men: EMPTY };
  }
  private score(posts: Post[]): Verdict {
    const falls = new Map<string, number>();
    let us = [1], them = [1];
    const add = (d: number[], p: number, vp: number) => {
      const out = new Array<number>(d.length + vp).fill(0);
      for (let i = 0; i < d.length; i++) { out[i]! += d[i]! * (1 - p); out[i + vp]! += d[i]! * p; }
      return out;
    };
    // the margin, shifted by all the points there are so it never goes below zero
    let gap = [1], total = 0, mean = 0, lead = this.lead, spread = 4;
    for (const x of posts) {
      const a = x.held[this.t], b = x.held[this.foe];
      if (this.ours.has(x.r) || b > 0) falls.set(x.r, b);
      if (x.vp) {
        us = add(us, a, x.vp); them = add(them, b, x.vp);
        total += x.vp; mean += x.vp * (a - b);
        const next = new Array<number>(gap.length + 2 * x.vp).fill(0);
        for (let i = 0; i < gap.length; i++) { next[i]! += gap[i]! * b; next[i + x.vp]! += gap[i]! * Math.max(0, 1 - a - b); next[i + 2 * x.vp]! += gap[i]! * a; }
        gap = next;
      }
      const w = this.worth.get(x.r);
      if (w) { lead += a * w.ours - b * w.theirs - w.now; spread += a * (1 - a) * (w.ours + w.theirs) ** 2; }
    }
    const goal = this.s.toggles.victory_vp, over = (d: number[]) => d.slice(goal).reduce((n, x) => n + x, 0);
    if (this.last) {
      const level = gap[total] ?? 0, ahead = gap.slice(total + 1).reduce((n, x) => n + x, 0);
      const win = ahead + level * below(lead / Math.sqrt(spread));
      return { win, reach: win, lose: 1 - win, falls };
    }
    const win = over(us), lose = over(them);
    const on = this.s.round === this.s.toggles.turn_limit - 1 ? clamp(0.5 + COUNT.margin * mean, 0.1, 0.9) : 0.5;
    const near = (d: number[]) => COUNT.short.reduce((n, w, i) => n + w * (d[goal - 1 - i] ?? 0), 0);
    return { win: win + Math.max(0, 1 - win - lose) * on + near(us) - near(them), reach: win, lose, falls };
  }
}
/**
 * Who can attack where, for the seats after ours. It changes only when their units, the borders or the ground we stand on
 * do, so it is kept from one step of a turn to the next. The key holds everything threatsBy reads of them.
 */
function reachOf(s: GameState): Map<string, Map<string, Unit[]>> {
  const ours = new Set<string>();
  let key = `${s.active}|${s.round}|${JSON.stringify([s.owners, s.toggles])}|`;
  for (const u of s.units) {
    if (u.owner !== s.active) key += `${u.id}.${u.owner}.${u.type}.${u.loc}.${u.dmg}.${u.loadedOn ?? ""},`;
    else if (isLand(u) && !u.loadedOn) ours.add(u.loc);
  }
  key += [...ours].sort().join();
  if (REACH.key !== key) REACH = { key, map: new Map() };
  return REACH.map;
}
let REACH: { key: string; map: Map<string, Map<string, Unit[]>> } = { key: "", map: new Map() };
/** The projection of a state as it stands, asked for by several steps of one decision (botAction drops it before each). */
function projection(s: GameState): { count: Count; base: Verdict } {
  if (projected?.s !== s) {
    const count = new Count(s), quick = count.value(new Map(), new Map(), "none");
    projected = { s, count, base: atStake(s, quick) ? count.value(new Map()) : quick };
  }
  return projected;
}
let projected: { s: GameState; count: Count; base: Verdict } | null = null;
/** Can this round's check end the war, or is it one of the last two? Otherwise the rest of the bot decides alone. */
const atStake = (s: GameState, base: Verdict) => s.toggles.turn_limit - s.round < COUNT.rounds || base.lose > 0.02 || base.reach > 0.02;
/** Ground troops before aircraft, cheapest first. */
const cheapFirst = (us: Unit[]) => us.slice().sort((a, b) => Number(isAir(a)) - Number(isAir(b)) || def(a.type).cost - def(b.type).cost || a.id.localeCompare(b.id));

/** Aircraft fall before the troops that have to take the ground. */
const GROUND_LAST: UnitType[] = ["fighter", "bomber", "infantry", "artillery", "tank"];
/**
 * The attacks that decide the points check, made before any others: one territory, or two together when one alone changes
 * nothing (the enemy at eleven). Each must raise the chance of winning the war enough to pay for the troops it costs; the
 * rest of the turn is planned as ever.
 */
function countStep(s: GameState): Action | null {
  if (s.phase !== "combat_move" || !counting(s)) return null;
  return withUnitIndex(s, () => {
    const p = s.active, t = powerTeam(p), last = lastRound(s);
    const { count, base } = projection(s), none: Plan = new Map();
    // our own win may need captures not yet in the projection; short of that, a check nobody can win needs no counting
    if (!atStake(s, base) && vpOf(s, t) < s.toggles.victory_vp - COUNT.near) return null;
    // who can go where: troops ashore and aircraft, and cargo by the boat that would land it
    const targets = new Map<string, Unit[]>(), boat = new Map<string, Unit>(), berth = new Map<string, string>();
    const wanted = (r: string) => !isSea(r) && (RULES.regions[r]!.vp > 0 || (last && RULES.regions[r]!.income > 0)) && !neutralEntryBlock(s, r)
      && (regionTeam(s, r) !== t || hostileAt(s, r, t).length > 0);
    // no land unit goes further than three steps in a turn, whatever its breakthroughs
    const nearPoint = new Set(last ? [] : Object.keys(RULES.regions).filter(wanted));
    for (let i = 0; i < 3; i++) for (const r of [...nearPoint]) for (const n of walkNeighbors(s, r)) nearPoint.add(n);
    const join = (r: string, u: Unit) => (targets.get(r) ?? targets.set(r, []).get(r)!).push(u);
    for (const u of s.units) {
      if (u.owner !== p || u.raidPending || u.loadedOn && isLand(u) || u.moves <= 0 || isShip(u) || isAAType(u.type) || def(u.type).atk <= 0) continue;
      if (u.from !== u.loc && count.begun(u.loc)) continue; // already in a fight
      if (isLand(u) && !last && !nearPoint.has(u.loc)) continue; // too far to reach one
      for (const r of moveTargets(s, u, true).keys()) if (wanted(r) && (last || !isAir(u) || flightHome(s, u, r))) join(r, u);
    }
    for (const tr of boatsOf(s, p)) {
      const cargo = aboard(s, tr);
      if (!cargo.length) continue;
      const sail = new Map([[tr.id, new Set(moveTargets(s, tr, true).keys())]]);
      for (const r of Object.keys(RULES.regions)) {
        if (!regionCoast(r).length || RULES.regions[r]!.closed || !wanted(r) || (tr.landedAt && tr.landedAt !== r)) continue;
        const z = berths(s, tr, r, sail);
        if (!z.length) continue;
        berth.set(tr.id + r, z.includes(tr.loc) ? tr.loc : z[0]!);
        for (const u of cargo) { boat.set(u.id, tr); join(r, u); }
      }
    }
    // no attack from here: fetch troops for a shore that counts, if an empty transport can get to one
    const fetch = () => {
      if (!last && base.lose <= 0.1 && vpOf(s, t) < s.toggles.victory_vp - 1) return null;
      const boats = boatsOf(s, p).filter((tr) => canFetch(s, tr));
      const near = boats.length ? seaDistance(boats.map((tr) => tr.loc)) : null;
      const shores = near ? Object.keys(RULES.regions).filter((r) => RULES.regions[r]!.vp > 0 && wanted(r) && regionCoast(r).some((z) => (near.get(z) ?? 99) <= TRANSPORT_REACH)) : [];
      return shores.length ? pickupStep(s, shores) : null;
    };
    if (!targets.size) return fetch();
    if (base.win > 0.995) return null; // won already
    if (!atStake(s, base) && vpOf(s, t) + [...targets.keys()].reduce((n, r) => n + RULES.regions[r]!.vp, 0) < s.toggles.victory_vp) return null;
    const ground = s.units.filter((u) => u.owner === p && isLand(u) && !u.loadedOn);
    const freeFor = new Map<string, Set<string>>();
    /** Units free to attack `r`: those no key region needs, or everyone. */
    const pool = (r: string, all: boolean) => {
      const us = targets.get(r)!;
      if (all) return us;
      const free = freeFor.get(r) ?? freeFor.set(r, new Set(spare(s, ground, t, r).map((u) => u.id))).get(r)!;
      return us.filter((u) => !isLand(u) || !!u.loadedOn || free.has(u.id));
    };
    /** The smallest force likely to do, whole boatloads at a time; everything there is when nothing less will. */
    const enough = (r: string, us: Unit[], bar = 0.92) => {
      const out: Unit[] = [];
      for (const u of cheapFirst(us)) {
        if (out.includes(u)) continue;
        const tr = boat.get(u.id);
        out.push(...(tr ? us.filter((x) => boat.get(x.id) === tr) : [u]));
        if (count.outcome(r, out, false).hold >= bar) break;
      }
      return out;
    };
    /** In the last round nothing is kept back: the rest of the army goes where it adds most, the richest and likeliest first. */
    const order = [...targets].map(([r, us]) => ({ r, us, w: count.outcome(r, us, false).hold * (RULES.regions[r]!.vp * 10 + RULES.regions[r]!.income) }))
      .filter((x) => x.w > 0.3).sort((a, b) => b.w - a.w || a.r.localeCompare(b.r));
    const fill = (plan: Plan): Plan => {
      const out = new Map(plan), used = new Set([...plan.values()].flat());
      for (const { r, us } of order) {
        if (out.has(r)) continue;
        const rest = us.filter((u) => !used.has(u));
        if (!rest.some(isLand) && !count.begun(r)) continue;
        const send = enough(r, rest);
        if (count.outcome(r, send, false).hold < 0.3) continue;
        out.set(r, send);
        for (const u of send) used.add(u);
      }
      return out;
    };
    interface Idea { plan: Plan; win: number; lose: number }
    const ideas = (all: boolean): Idea | null => {
      const found: Idea[] = [];
      const look = (first: Plan) => { const plan = last ? fill(first) : first, v = count.value(plan); found.push({ plan, win: v.win, lose: v.lose }); return v.win; };
      const singles: { r: string; hold: number }[] = [];
      for (const r of targets.keys()) {
        const us = pool(r, all);
        if (!us.length) continue;
        if (!us.some(isLand) && !count.begun(r) && !hostileAt(s, r, t).length) continue;
        const few = enough(r, us);
        look(new Map([[r, few]]));
        if (last && few.length > 1) look(new Map([[r, enough(r, us, 0.6)]]));
        if (few.length < us.length) look(new Map([[r, us]]));
        if (RULES.regions[r]!.vp) singles.push({ r, hold: count.outcome(r, us, false).hold });
      }
      // two points at once
      const top = singles.filter((x) => x.hold > 0.1).sort((a, b) => b.hold - a.hold || a.r.localeCompare(b.r)).slice(0, 4);
      for (const a of top) for (const b of top) {
        if (a.r === b.r) continue;
        const first = enough(a.r, pool(a.r, all)), ids = new Set(first.map((u) => u.id));
        const rest = pool(b.r, all).filter((u) => !ids.has(u.id));
        if (rest.some(isLand)) look(new Map([[a.r, first], [b.r, rest]]));
      }
      found.sort((a, b) => b.win - a.win);
      // the best few are rolled for; of plans about as good, the smaller force goes
      const size = (x: Idea) => [...x.plan.values()].reduce((n, us) => n + cost(us), 0);
      let best: Idea | null = null;
      for (const c of found.slice(0, COUNT.plans)) {
        if (best && c.win < found[0]!.win - COUNT.rival) break;
        if (c.win - base.win < (last ? COUNT.lastGain : COUNT.gain) / 2) break;
        const v = count.value(c.plan, none, "all");
        const gain = v.win - base.win;
        if (gain < (last ? COUNT.lastGain : COUNT.gain)) continue;
        if (!last) {
          let net = 0;
          for (const [r, us] of c.plan) {
            if (!hostileAt(s, r, t).length) continue;
            const f = roll(s, us, r), was = count.begun(r) ? roll(s, [], r) : null;
            net += f.gain - f.loss - (was ? was.gain - was.loss : 0);
          }
          if (gain * COUNT.stake + net < 0) continue;
        }
        const slack = last ? 0.002 : 0.01;
        if (!best || v.win > best.win + slack || (v.win > best.win - slack && size(c) < size(best))) best = { plan: c.plan, win: v.win, lose: v.lose };
      }
      return best;
    };
    /**
     * Last round: no army is needed afterwards, but nothing goes that doesn't raise the chance of the result. Attacks the
     * plan does as well without are left out, then aircraft with no way home that it doesn't need.
     */
    const trim = (plan: Plan): Plan => {
      let kept = plan;
      const full = count.value(plan, none, "all").win;
      const as = (r: string, us: Unit[]) => { const next = new Map(kept); if (us.length) next.set(r, us); else next.delete(r); return next; };
      const tryWith = (next: Plan) => { if (next.size && count.value(next, none, "all").win > full - COUNT.lastGain / 2) kept = next; };
      for (const r of [...plan.keys()].reverse()) tryWith(as(r, []));
      for (const [r, us] of kept) {
        const back = us.filter((u) => !isAir(u) || flightHome(s, u, r));
        if (back.length < us.length) tryWith(as(r, back));
      }
      return kept;
    };
    let go = ideas(last);
    if (!last && (go?.lose ?? base.lose) > COUNT.desperate) {
      const all = ideas(true);
      if (all && all.win > (go?.win ?? base.win) + COUNT.gain * 2) go = all;
    }
    if (!go) return fetch();
    if (last) go = { ...go, plan: trim(go.plan) };
    // the surest of the plan first; boats close up before their troops go in
    for (const [r, us] of go.plan) {
      const tr = us.map((u) => boat.get(u.id)).find((b) => !!b);
      if (tr) {
        const z = berth.get(tr.id + r)!;
        if (z !== tr.loc) return move([tr], z);
        const gun = hostileAt(s, r, t).length ? s.units.find((g) => g.owner === p && (g.type === "battleship" || g.type === "cruiser") && !g.navalFought && !g.bombarded && g.moves > 0 && g.loc !== z && moveTargets(s, g, true).has(z)) : undefined;
        if (gun) return move([gun], z);
      }
      const send = tr ? us.filter((u) => boat.get(u.id) === tr && moveTargets(s, u, true).has(r)) : us;
      if (!send.length) continue;
      const a = moveGroup(send, r);
      // aircraft and troops together: save the troops when that takes the ground more often
      const here = [...us, ...s.units.filter((u) => u.owner === p && u.loc === r)];
      if (a.type === "move" && !s.lossOrders?.[r] && hostileAt(s, r, t).length && here.some(isAir) && here.some(isLand)) {
        const usual = roll(s, us, r).hold;
        if (usual < 0.95 && roll({ ...s, lossOrders: { ...s.lossOrders, [r]: GROUND_LAST } }, us, r).hold > usual + 0.05) return { ...a, lossOrder: GROUND_LAST };
      }
      return a;
    }
    return null;
  });
}
/**
 * The loss order at `loc` when this round's check is at stake: of the one in force, the default and those that keep troops
 * for the capture, the one that most raises our chance. null: leave it. undefined: nothing at stake, or no order changes our
 * chance, so the capture alone decides (captureOrderStep). An order is replaced only for a better chance, so none come back.
 */
function countedOrder(s: GameState, loc: string, order: UnitType[] | null): UnitType[] | null | undefined {
  if (!counting(s)) return undefined;
  const { base } = projection(s);
  if (!atStake(s, base)) return undefined;
  const usual = defaultLossOrder(s.policy).filter((x) => x !== "transport");
  const chance = (o: UnitType[]) => new Count(orderedAt(s, loc, o)).value(new Map()).win;
  let best: { o: UnitType[] | null; win: number } = { o: null, win: base.win }, same = true;
  for (const o of [...(order ? [order] : []), usual]) {
    const win = chance(o);
    if (Math.abs(win - base.win) > 0.001) same = false;
    if (win > best.win + 0.01) best = { o, win };
  }
  return best.o ?? (same ? undefined : null);
}
/** Would this load, put ashore at a victory city at any odds, raise our chance at the points check enough to be worth losing? */
function countsAshore(s: GameState, load: Unit[], r: string): boolean {
  if (!load.length || !RULES.regions[r]!.vp || !counting(s)) return false;
  const { count, base } = projection(s);
  if (!atStake(s, base)) return false;
  const plan: Plan = new Map([[r, load]]), least = lastRound(s) ? COUNT.lastGain : COUNT.gain;
  if (count.value(plan).win - base.win < least) return false;
  const gain = count.value(plan, new Map(), "all").win - base.win, f = roll(s, load, r);
  return gain >= least && (lastRound(s) || gain * COUNT.stake + f.gain - f.loss >= 0);
}
/** Support moves: troops and aircraft go to the point whose loss would cost most at the check. */
function holdStep(s: GameState): Action | null {
  if (!counting(s)) return null;
  return withUnitIndex(s, () => {
    const p = s.active, t = powerTeam(p), last = lastRound(s);
    const { count, base } = projection(s);
    if (!atStake(s, base)) return null;
    const risk = [...base.falls].filter(([r, x]) => x > 0.05 && regionTeam(s, r) === t);
    if (!risk.length) return null;
    const movers = s.units.filter((u) => u.owner === p && !u.loadedOn && u.moves > 0 && !isShip(u) && !isAAType(u.type));
    const free = new Set((last ? movers : spare(s, movers, t)).map((u) => u.id));
    const to = new Map(movers.filter((u) => free.has(u.id)).map((u) => [u, moveTargets(s, u, true)]));
    let best: { r: string; us: Unit[]; win: number } | null = null;
    for (const [r] of risk) {
      const able = [...to].filter(([u, m]) => u.loc !== r && m.has(r)).map(([u]) => u);
      if (!able.length) continue;
      const v = count.value(new Map(), new Map([[r, able]]));
      if (v.win - base.win >= (last ? COUNT.lastGain : COUNT.gain / 2) && (!best || v.win > best.win)) best = { r, us: able, win: v.win };
    }
    return best ? moveGroup(best.us, best.r) : null;
  });
}
/** How much more likely we are to win with one more `type` deployed at each factory. */
function holdDeploy(s: GameState, type: UnitType): Map<string, number> {
  const out = new Map<string, number>();
  if (!counting(s) || def(type).dom === "sea") return out;
  const { count, base } = projection(s);
  if (!atStake(s, base)) return out;
  for (const o of deployOptions(s, type)) {
    if (!o.ok || !(base.falls.get(o.hub)! > 0.02)) continue;
    const gain = count.value(new Map(), new Map([[o.hub, recruits(s, o.hub, [type])]])).win - base.win;
    if (gain > 0.002) out.set(o.hub, gain);
  }
  return out;
}
const recruits = (s: GameState, loc: string, types: UnitType[]): Unit[] => types.map((type, i) => ({ id: `new${i}`, type, owner: s.active, loc, from: loc, dmg: 0, moves: 0 }));
/**
 * Would our own capital fall to a landing one enemy power can already make (troops beside transports in reach
 * count), with what stands there and what is on order? Then the next unit bought is infantry, which deploys there first. The
 * Axis only: its armies leave home in the first round, and a landing bought on the enemy's turn is in plain sight
 * before the Axis buys (0.4.9 research: five British transports beside twelve troops, and Germany bought tanks).
 */
function homeBuy(s: GameState): boolean {
  const p = s.active, t = powerTeam(p), cap = CAPITALS[p];
  if (t !== "Axis" || s.owners[cap] !== p || !s.heldHubs.includes(cap)) return false;
  // only what the capital's own factory can take counts as coming (shortfall adds it): the rest deploys elsewhere
  if (s.reserve[p].filter((x) => def(x).dom === "land").length >= hubCapacity(s, cap)) return false;
  // a landing in sight: one enemy power whose force includes troops that come by sea, and that would take the capital
  // by itself. An army at the land border is the field army's and the guard's business, not the purchase's.
  const stay = [...unitsAt(s, cap).filter((x) => unitTeam(x) === t && !isShip(x)), ...coming(s, cap)];
  // the same reach without boats that load this turn: whoever is missing from it comes by sea
  const walk = threatsBy(s, cap, t, undefined, false, true);
  for (const [q, us] of threatsBy(s, cap, t, undefined, true)) {
    const dry = us.filter((u) => !u.loadedOn && walk.get(q)?.includes(u));
    // the landing has to be what takes the capital: a force that would take it overland anyway is not this rule's
    if (dry.length < us.length && odds(us, stay) > guardBar(s, cap) && !(dry.some(isLand) && odds(dry, stay) > guardBar(s, cap))) return true;
  }
  return false;
}
/** Is a point with a factory of ours likely to fall before the check, and would infantry bought now save it? */
function holdBuy(s: GameState, room: number, cash: number): boolean {
  if (!counting(s)) return false;
  const n = Math.min(room, Math.floor(cash / unitCost(s, s.active, "infantry")));
  if (n < 1) return false;
  if (!s.heldHubs.some((h) => RULES.regions[h]!.vp && s.owners[h] === s.active)) return false;
  const ordered = s.reserve[s.active].filter((x) => def(x).dom === "land");
  const { count, base } = projection(s);
  if (!atStake(s, base)) return false;
  for (const h of s.heldHubs) {
    if (!RULES.regions[h]!.vp || s.owners[h] !== s.active) continue;
    if (!(base.falls.get(h)! > 0.1)) continue;
    const now = count.value(new Map(), new Map([[h, recruits(s, h, ordered)]]));
    if (count.value(new Map(), new Map([[h, recruits(s, h, [...ordered, ...Array<UnitType>(n).fill("infantry")])]])).win - now.win >= COUNT.gain) return true;
  }
  return false;
}
/** A losing battle worth fighting to the end: the troops it kills open the way for an ally before the check, or it is our last chance. */
function pressOn(s: GameState, loc: string): boolean {
  if (isSea(loc) || !counting(s)) return false;
  const { count, base } = projection(s), stop: Outcome = { hold: 0, clear: 0, left: 1, men: EMPTY };
  if (!atStake(s, base)) return false;
  const on = count.value(new Map(), new Map(), "all"), off = count.value(new Map(), new Map(), "all", { r: loc, out: stop });
  const last = lastRound(s), f = roll(s, [], loc);
  return on.win - off.win >= (last ? COUNT.lastGain : COUNT.gain / 2) && (last || (on.win - off.win) * COUNT.stake + f.gain - f.loss >= 0);
}

function attackMoves(s: GameState, style: BotStyle): Action {
  const pick = (s: GameState): Action => refreshLossOrder(s, fitDecks(s, pickupFinishStep(s) ?? countStep(s) ?? strikeStep(s) ?? fleetStrikeStep(s) ?? objectiveStep(s) ?? invasionStep(s, style) ?? concentrateStep(s) ?? attackStep(s, style) ?? engageStep(s) ?? raidStep(s) ?? landStep(s) ?? deckOrderStep(s) ?? captureOrderStep(s) ?? { type: "endPhase" }));
  const a = pick(s);
  if (a.type !== "move") return a;
  const sieges = ownSieges(s).filter((g) => !liftsSiege(s, g, a, pick));
  if (!sieges.length) return a;
  const held = new Set(sieges.flatMap((g) => [...siegeHeld(s, g, [...siegeGuards(s, g), ...siegeRelief(s, g)], isLand)]));
  if (!a.unitIds.some((id) => held.has(id))) return a;
  // choose again with the post's defenders standing still
  const v = standing(s, held);
  projected = null;
  return withUnitIndex(v, () => pick(v));
}
/** Support moves: the garrison a threatened post needs stays in it, the troops just called home included. */
function supportMoves(s: GameState): Action {
  const a = supportStep(s);
  if (a.type !== "move") return a;
  const going = new Set(a.unitIds), held = new Set<string>();
  for (const loc of SIEGE.posts[s.active] ?? []) {
    if (s.owners[loc] !== s.active || !unitsAt(s, loc).some((u) => going.has(u.id))) continue;
    const g = siegeOf(s, loc), guards = g ? siegeGuards(s, g) : [];
    if (g && siegeOdds(g, guards.filter((u) => !going.has(u.id))) > SIEGE.alarm) for (const id of siegeHeld(s, g, guards, () => true)) held.add(id);
  }
  if (!a.unitIds.some((id) => held.has(id))) return a;
  const v = standing(s, held);
  projected = null;
  return withUnitIndex(v, () => supportStep(v));
}

/** Returns the next action for the active power. */
export function botAction(s: GameState, style: BotStyle = DEFAULT_STYLE): Action {
  // choosing only reads the state, so one index of units by place serves the whole decision
  return withUnitIndex(s, () => choose(s, style));
}
function choose(s: GameState, style: BotStyle): Action {
  const p = s.active, t = powerTeam(p);
  projected = null;
  switch (s.phase) {
    case "research": {
      const tries = s.toggles.research && s.credits[p] >= 30 && s.tech[p].length < 3 && s.credits[p] >= researchCost(s, p) ? 1 : 0;
      return { type: "research", attempts: tries };
    }
    case "purchase":
      return purchaseStep(s, style);
    case "combat_move":
      return attackMoves(s, style);
    case "combat":
      return combatStep(s);
    case "noncombat":
      return supportMoves(s);
    case "deploy": {
      // a bought facility goes down first (an unplaced one is refunded at the end of the turn)
      if (facilitiesToPlace(s, p)) { const at = forwardSite(s, p) ?? buildableSites(s, p).sort((x, y) => RULES.regions[y]!.income - RULES.regions[x]!.income)[0]; if (at) return { type: "placeFacility", at }; }
      // ships that have no free sea zone are skipped rather than blocking everything queued behind them
      for (const next of new Set(s.reserve[p])) {
        const d = def(next);
        const front = frontDistance(s, t);
        const short = (h: string) => shortfall(s, h, t, unitsAt(s, h).filter((x) => unitTeam(x) === t && !isShip(x)));
        // a victory territory that would fall comes first, then any other factory that would, then one a march from such a territory
        const urgent = (h: string) => (d.dom !== "land" ? 3 : short(h) ? (isPoint(h) ? 0 : 1) : walkNeighbors(s, h).some((n) => !isSea(n) && isPoint(n) && s.owners[n] === p && short(n)) ? 2 : 3);
        // #267 item 5: a transport goes to the factory whose troops are waiting for one (the US East Coast for the
        // landing in Europe), not to the West Coast by quota; with nobody waiting the US keeps it in the Atlantic
        const lift = next === "transport" ? sealiftNeed(s, p) : null;
        const west = next === "transport" ? (lift!.get(PACIFIC.port) ?? 0) > (lift!.get(CAPITALS[PACIFIC.power]) ?? 0) : buildsWest(s, next);
        const bare = next === "aa_gun" ? gunless(s, p) : [];
        const pref = (h: string) => (bare.length ? (bare.includes(h) ? 0 : 1) : p !== PACIFIC.power || (h === PACIFIC.port) === west ? 0 : 1);
        const need = (h: string) => -(lift?.get(h) ?? 0);
        const saves = holdDeploy(s, next);
        const spots = deployOptions(s, next).filter((o) => o.ok).sort((a, b) => (saves.get(b.hub) ?? 0) - (saves.get(a.hub) ?? 0) || urgent(a.hub) - urgent(b.hub) || pref(a.hub) - pref(b.hub) || need(a.hub) - need(b.hub) || (front.get(a.hub) ?? 99) - (front.get(b.hub) ?? 99));
        const o = spots[0];
        if (!o) continue;
        if (d.dom !== "sea") return { type: "deploy", unit: next, at: o.hub };
        // ships go into safe water nearest the war (transports: the safest, then the nearest)
        const open = o.seas.filter((z) => z.ok);
        const war = seaDistance(enemyCoasts(s, t).filter((z) => !(p === PACIFIC.power && PACIFIC.zones.has(z)) || (o.hub === PACIFIC.port)));
        const risk = new Map(open.map((z) => [z.id, next === "transport" ? launchRisk(s, z.id, t) : 0]));
        const sz = open.slice().sort((a, b) => (risk.get(a.id)! >= LAUNCH_RISK ? 1 : 0) - (risk.get(b.id)! >= LAUNCH_RISK ? 1 : 0)
          || (next === "transport" ? risk.get(a.id)! - risk.get(b.id)! : 0) || (war.get(a.id) ?? 99) - (war.get(b.id) ?? 99))[0]!;
        return { type: "deploy", unit: next, at: o.hub, sea: sz.id };
      }
      return { type: "endPhase" };
    }
  }
}

/**
 * R042-16 (ruling 13, #270): fighters sent together each may count on a carrier, but its deck holds only so many. When the
 * engine would refuse the whole group, the bot sends it without its last fighters, one at a time, until it fits.
 */
function fitDecks(s: GameState, a: Action): Action {
  if (a.type !== "move" || a.unitIds.length < 2) return a;
  const fighters = a.unitIds.filter((id) => s.units.find((u) => u.id === id)?.type === "fighter");
  if (fighters.length < 2) return a;
  const ok = (ids: string[]) => { try { apply(s, { ...a, unitIds: ids }); return true; } catch { return false; } };
  if (ok(a.unitIds)) return a;
  let ids = [...a.unitIds];
  for (const f of [...fighters].reverse()) {
    ids = ids.filter((x) => x !== f);
    if (ids.length && ok(ids)) return { ...a, unitIds: ids };
  }
  return a;
}

/** Plays the active power's whole turn. Returns the new state. */
export function botTurn(s: GameState, maxSteps = 400, style: BotStyle = DEFAULT_STYLE): GameState {
  const who: PowerId = s.active;
  let steps = 0;
  while (!s.winner && s.active === who && steps++ < maxSteps) {
    const next = botStep(s, style);
    if (!next) break; // nothing the engine accepts: leave the seat as it is rather than throw
    s = next.state;
  }
  return s;
}

/**
 * The actions a CPU seat falls back on, in order, when the engine refuses its chosen action: end the phase, else (in the
 * combat phase) fight the first open battle to the end. The server, the bridge and the web app all use these, so a bot
 * never freezes on a refusal.
 */
export function botFallbacks(s: GameState): Action[] {
  const out: Action[] = [{ type: "endPhase" }];
  if (s.phase === "combat") for (const loc of pendingBattles(s)) out.push({ type: "fight", loc, mode: "all" });
  // support moves held open by a waiting fighter (R042-16, #308): sail a carrier to catch it, or fly the fighter to its deck
  if (s.phase === "noncombat") {
    const air = supportEndAir(s);
    for (const { carrier, zone } of air.catchMoves) out.push({ type: "move", unitIds: [carrier.id], to: zone });
    for (const x of air.mustCatch) for (const c of x.carriers) if (c.loc !== x.unit.loc) out.push({ type: "move", unitIds: [x.unit.id], to: c.loc });
  }
  return out;
}
/** One CPU step that never throws: the bot's action, else the first fallback the engine accepts. null when none is. */
export function botStep(s: GameState, style: BotStyle = DEFAULT_STYLE): { state: GameState; action: Action } | null {
  for (const a of [botAction(s, style), ...botFallbacks(s)]) {
    try { return { state: apply(s, a), action: a }; } catch { /* refused: try the next */ }
  }
  return null;
}
