import { RULES, POWERS, CAPITALS, CAPITAL_NAMES, SEA_NAMES, teamOf, isSea, regionCoast, landNeighbors, coastRegions, isClosed } from "./data";
import { roll } from "./rng";
import {
  def, unitTeam, powerTeam, hostileAt, unitsAt, cargoOf, canBoardFrom, unitById, reachable, maxMoves, canLand, freeSlot, canUseDeck, airSeaBlock, hasReturn,
  incomeOf, holdsCapital, capitalIncome, vpOf, grossTeamIncome, hubCapacity, purchaseRoom, deployCapacity, unitCost, researchCost, pendingBattles, regionTeam, has, abilities,
  hasFacility, isIcedIn, isIceTrapped, seasonOf, lendLeaseStatus, arcticFreezesNext, facilityMap, facilityMax, facilityDamage, facilityBlock, facilityBuyBlock, FACILITY_COST, attackMoveBlock, canRaid, pendingRaids, whyCantMove,
  planBoarding, boardingStrands, STRANDED_MSG, isShellShip, shellApproach, shellCoasts, regionIncome, neutralEntryBlock, deployBlock, deployDeck, placeableReserve, airSteps, landingWithin, unlandedTransports, unlandedReason, deckNeeds, deckMatch, supportEndBlock, CARRIER_TWICE_MSG, setMoveCheck,
} from "./query";
import { RULE_NUMBERS } from "./ruleConstants";
import { bombardShips, bombardOptions, bombardChoices, fightRound, battleStatus, battleSides, removeUnit, bestGun, flakNeed, MOBILE_FLAK_DICE, viewTech, neutralNeighborsBoost, retreaters, retreatOptions, retreatPlan, retreatBlock, attackersHarmless, submergeable, defenderShouldDive, engageBlock, effectiveLossOrder, mergeLossOrder, normalizeLossOrders } from "./combat";
import { luckOf } from "./luck";
import { recordLoot } from "./profit";
import { recordSpend, recordWarBattle, recordBattleRecord } from "./war";
import { revealTech } from "./reveal";
import { addDiary } from "./diary";
import { EngineError } from "./types";
import { isClean, FILTER_MESSAGE } from "./moderation";
import type { Action, DiaryKind, DiaryEntry, ResearchResult, Breakthrough, GameState, Phase, PowerId, Team, Unit, UnitType } from "./types";

const BREAKTHROUGHS: Breakthrough[] = ["long_range", "heavy_tanks", "radar", "logistics", "sonar", "fortified_hubs", "kamikaze"];
const PHASE_ORDER: Phase[] = ["research", "purchase", "combat_move", "combat", "noncombat", "deploy"];
const fail = (m: string): never => { throw new EngineError(m); };

export function newGame(seed = 1, toggles: Partial<GameState["toggles"]> = {}): GameState {
  const s: GameState = {
    version: 1,
    toggles: { ...RULES.toggles, ...toggles },
    rng: seed >>> 0,
    round: 1,
    active: POWERS[0]!,
    phase: "purchase",
    credits: {} as any, reserve: {} as any, tech: {} as any,
    owners: {}, units: [], nextId: 1,
    heldHubs: [], deployed: {}, incomeDamage: {}, neutralPaid: [], battles: {},
    ukSeaUsed: false, researchTried: false, winner: null, log: [], policy: { attLandLast: false, attOrder: "cheap", defOrder: "cheap" },
  };
  for (const p of POWERS) { s.credits[p] = 0; s.reserve[p] = []; s.tech[p] = []; }
  for (const [id, r] of Object.entries(RULES.regions)) s.owners[id] = r.owner;
  const add = (type: UnitType, owner: PowerId | "N", loc: string) =>
    s.units.push({ id: `u${s.nextId++}`, type, owner, loc, dmg: 0, moves: 0, from: loc });
  for (const [loc, us] of Object.entries(RULES.setupLand)) {
    const owner = s.owners[loc]!;
    for (const [t, n] of Object.entries(us)) for (let i = 0; i < n!; i++) add(t as UnitType, owner, loc);
  }
  for (const [loc, groups] of Object.entries(RULES.setupSea))
    for (const g of groups) for (let i = 0; i < g.n; i++) add(g.unit, g.owner, loc);
  // fighters set up at sea start on their carrier's deck (R042-16: they are not adrift, so nothing flies them home)
  for (const u of s.units) if (def(u.type).dom === "air" && isSea(u.loc)) autoLoadAir(s, u);
  for (const p of POWERS) s.credits[p] = incomeOf(s, p);
  for (const p of POWERS) recordStats(s, p);
  beginTurn(s);
  note(s, "note", "The war begins. Japan moves first.");
  seasonNote(s);
  s.log.push("Game begins. Japan moves first.");
  return s;
}

/** Diary line at the start of each round: the season and the state of the Arctic ice. */
export function seasonNote(s: GameState) {
  const se = seasonOf(s.round);
  if (s.toggles.arctic_winter === false) { note(s, "round", `Round ${s.round}: ${se.label}.`); return; }
  const ice = se.winter ? "The Arctic Ocean is frozen: ships cannot enter it, and ships left there cannot attack (unless an enemy blocks their exit), are easier for aircraft to hit, and must sail out to their open sea on their turn or be lost to the ice." : arcticFreezesNext(s) ? "Ice is forming: the Arctic Ocean closes to ships next round." : "The Arctic Ocean is open to shipping.";
  note(s, "round", `Round ${s.round}: ${se.label}. ${ice}`);
}
export function note(s: GameState, kind: DiaryKind, text: string, extra: Partial<DiaryEntry> = {}) {
  addDiary(s, { round: s.round, power: s.active, kind, text, ...extra });
}
function recordStats(s: GameState, p: PowerId) {
  const mine = s.units.filter((u) => u.owner === p);
  const regions = Object.entries(s.owners).filter(([id, o]) => o === p && !isSea(id));
  const vp = regions.reduce((n, [id]) => n + (RULES.regions[id]?.vp ?? 0), 0);
  (s.history ??= []).push({ round: s.round, power: p, income: incomeOf(s, p), regions: regions.length, vp, units: mine.length, value: mine.reduce((n, u) => n + def(u.type).cost, 0), credits: s.credits[p], luck: luckOf(s, p) });
  if (s.history.length > 600) s.history = s.history.slice(-500);
}
const countText = (types: string[]) => {
  const m = new Map<string, number>(); for (const t of types) m.set(t, (m.get(t) ?? 0) + 1);
  return [...m.entries()].map(([k, n]) => `${n} ${k.replace("_", " ")}`).join(", ");
};

function beginTurn(s: GameState) {
  const p = s.active;
  s.heldHubs = Object.keys(facilityMap(s)).filter((id) => s.owners[id] === p);
  // each power's own casualty choices as attacker (RULE-CASUALTIES); the defender's are always automatic
  s.policy = { attLandLast: s.policies?.[p]?.attLandLast ?? false, attOrder: "cheap", defOrder: "cheap" };
  delete s.bombardPick; delete s.newFacilities; s.takenThisTurn = []; s.gainedThisTurn = []; s.deployed = {}; s.lossOrders = {}; s.neutralPaid = []; s.battles = {}; delete s.engaged; s.ukSeaUsed = false; s.researchTried = false; s.raidLog = [];
  for (const u of s.units) {
    if (u.owner !== p) continue;
    u.dmg = 0; u.raiding = false; u.raidPending = false; u.unloaded = false; u.offloaded = false; delete u.loadedFrom; delete u.landedAt; u.bombarded = false; u.navalFought = false; u.from = u.loc;
    delete u.fought; delete u.foreign; delete u.attackMoved;
    u.moves = maxMoves(s, u) + logisticsBonus(s, u);
    u.m0 = u.moves;
  }
  if (abilities(s) && p === "R") {
    // R042-06: only facilities on land Russia owned at the start raise infantry, and a fully bombed-out one raises none
    const levy = s.heldHubs.filter((h) => RULES.regions[h]?.owner === "R" && hubCapacity(s, h) > 0);
    for (const h of levy) for (let i = 0; i < RULE_NUMBERS.massLevyPerFacility; i++) {
      const u: Unit = { id: `u${s.nextId++}`, type: "infantry", owner: "R", loc: h, dmg: 0, moves: 0, from: h };
      u.moves = u.m0 = maxMoves(s, u) + logisticsBonus(s, u); // John's ruling (#270): levy infantry get Logistics too
      s.units.push(u);
    }
    const n = levy.length * RULE_NUMBERS.massLevyPerFacility;
    if (n) note(s, "deploy", `Mass levy: ${n} free infantry raised.`);
    if (n) s.log.push(`Russia raises ${n} free infantry (mass levy).`);
  }
  s.phase = s.toggles.research ? "research" : "purchase";
}

/** R042-12: Logistics gives a land unit that starts the turn on its owner's land +1 movement. Units with no movement
 * (the fixed AA gun) never move, so they get none. */
function logisticsBonus(s: GameState, u: Unit): number {
  const d = def(u.type);
  return d.dom === "land" && d.move > 0 && has(s, u.owner as PowerId, "logistics") && s.owners[u.loc] === u.owner ? RULE_NUMBERS.techBonus : 0;
}

function team(s: GameState) { return powerTeam(s.active); }

/**
 * How many of the active power's fighters can land at once now (R042-16): those with friendly land in reach, plus the most
 * that carrier decks can take when each carrier ends in one sea zone (ruling 13, #270). `ids`: the fighters with any
 * landing. null outside the move phases, with Kamikaze sorties (no landing is promised) or with no carrier on the team.
 */
function deckScore(s: GameState): { landed: number; ids: string[] } | null {
  if ((s.phase !== "combat_move" && s.phase !== "noncombat") || has(s, s.active, "kamikaze")) return null;
  if (!s.units.some((c) => c.type === "carrier" && unitTeam(c) === team(s))) return null;
  const needs = deckNeeds(s), need = new Set(needs.map((n) => n.id));
  const free = s.units.filter((u) => u.owner === s.active && canUseDeck(u.type) && !need.has(u.id) && landingWithin(s, u, u.loc, u.moves) === "land");
  return { landed: free.length + deckMatch(s, needs), ids: [...free.map((u) => u.id), ...need] };
}

function captureRegion(s: GameState, region: string, by: PowerId) {
  const prev = s.owners[region]!;
  const orig = RULES.regions[region]!.owner;
  // R042-14 liberation: an ally's original land goes back to it only while it holds its capital; otherwise the liberator
  // holds it. Liberating the ally's capital itself restores the ally. No units rise on any liberation.
  const ally = orig !== "N" && orig !== by && teamOf(orig) === powerTeam(by);
  const nu: PowerId = ally && (holdsCapital(s, orig) || CAPITALS[orig] === region) ? orig : by;
  s.owners[region] = nu;
  (s.takenThisTurn ??= []).push(region); (s.gainedThisTurn ??= []).push(region);
  const freed = ally && nu === orig;
  note(s, "capture", `${RULES.regions[region]!.name} ${freed ? `liberated and returned to ${RULES.factions[nu].name}` : ally ? `liberated; ${RULES.factions[by].name} holds it until ${CAPITAL_NAMES[orig]} is retaken` : `captured from ${prev === "N" ? "the neutrals" : RULES.factions[prev].name}`}.`, { loc: region });
  s.log.push(`${RULES.factions[by].name} takes ${RULES.regions[region]!.name}${freed ? ` (returned to ${RULES.factions[nu].name})` : ""}.`);
  // loot comes from the enemy it was taken from, never from an ally, and stays with whoever took it
  if (prev !== "N" && teamOf(prev) !== powerTeam(by)) {
    if (hasFacility(s, region) && s.toggles.loot) {
      const loot = Math.floor(s.credits[prev]! / RULE_NUMBERS.lootDivisor);
      if (loot > 0) { s.credits[prev]! -= loot; s.credits[by] += loot; recordLoot(s, by, loot); s.log.push(`Loot: ${loot} credits seized from ${RULES.factions[prev].name}.`); }
    }
  }
  // a capital back in its owner's hands: every original territory of that owner held by its allies goes back at once
  if (CAPITALS[nu] === region && orig === nu) restoreOriginalLand(s, nu);
}
/** R042-14: `p` holds its capital again, so its allies hand back every territory `p` owned at the start. */
function restoreOriginalLand(s: GameState, p: PowerId) {
  const back = Object.keys(RULES.regions).filter((id) => RULES.regions[id]!.owner === p && s.owners[id] !== p && s.owners[id] !== "N" && powerTeam(s.owners[id] as PowerId) === powerTeam(p));
  for (const id of back) { s.owners[id] = p; (s.gainedThisTurn ??= []).push(id); } // not held since the turn began (R042-02)
  if (back.length) {
    note(s, "capture", `${CAPITAL_NAMES[p]} is free again: ${back.map(nm).join(", ")} ${back.length === 1 ? "returns" : "return"} to ${RULES.factions[p].name}.`);
    s.log.push(`${RULES.factions[p].name} gets back ${back.length} territor${back.length === 1 ? "y" : "ies"} from its allies.`);
  }
}

/** R042-04: entering an occupied neutral costs the penalty from the treasury at once (refused without it), once per turn. */
function applyNeutralPenalty(s: GameState, region: string) {
  if (!s.toggles.neutral_penalty || s.neutralPaid.includes(region)) return;
  const broke = neutralEntryBlock(s, region); if (broke) fail(broke);
  const cost = RULE_NUMBERS.neutralPenalty;
  s.credits[s.active] -= cost;
  s.neutralPaid.push(region);
  neutralNeighborsBoost(s, region);
  note(s, "note", `Attacking neutral ${nm(region)}: paid ${cost} credits; neighbouring neutrals reinforce.`, { loc: region });
  s.log.push(`Attacking neutral ${RULES.regions[region]!.name}: ${cost} credits paid; neighbouring neutrals reinforce.`);
}

const OFFLOADED_MSG = "This transport has already unloaded troops this turn, so it can't move again.";

const nameOf = (id: string) => RULES.regions[id]?.name ?? id;
const LOAD_MORE_MSG = (t: Unit) => `This transport already took troops from ${(t.loadedFrom ?? []).map(nameOf).join(" and ")} and has no movement left to call at another shore (each extra territory costs 1 movement).`;
const LAND_ONE_MSG = (at: string) => `A transport unloads into only one territory per turn, and this one already landed troops in ${nameOf(at)}.`;

function doMove(s: GameState, unitIds: string[], to: string, onto?: string, lossOrder?: UnitType[], raid?: boolean) {
  if (s.phase !== "combat_move" && s.phase !== "noncombat" && s.phase !== "combat") fail("You can't move in this phase");
  if (!unitIds.length) fail("No units selected");
  if (raid) {
    if (s.phase !== "combat_move") fail("Bombing raids are launched in the attack moves");
    if (!canRaid(s, unitIds.map((id) => unitById(s, id) ?? fail("Unknown unit")), to)) fail("A raid needs bombers and an enemy industrial facility");
  }
  const t = team(s);
  const movers = unitIds.map((id) => unitById(s, id) ?? fail("Unknown unit"));
  const plans = movers.map((u) => {
    if (u.offloaded) fail(OFFLOADED_MSG);
    const r = reachable(s, u).get(to);
    if (!r) fail(whyCantMove(s, u, to) ?? `${def(u.type).dom === "air" ? "Aircraft" : "Unit"} can't reach ${RULES.regions[to]?.name ?? to}`);
    const why = u.offloaded ? OFFLOADED_MSG : attackMoveBlock(s, u, to);
    if (why) fail(why);
    return { u, r: r!, used: ((u.m0 ?? u.moves) - u.moves) + r!.cost };
  });
  if (s.phase === "combat_move") for (const u of movers) if (def(u.type).dom === "air" && has(s, u.owner as PowerId, "kamikaze") && !hasReturn(s, u, to)) revealTech(s, u.owner, "kamikaze", "aircraft flew a one-way sortie", to);
  const airFull = airSeaBlock(s, movers, to);
  if (airFull) fail(airFull);
  // loaded cargo moves with its carrier, so skip carried units when their carrier is also moving
  const moving = new Set(unitIds);
  const wasCargo = new Set(plans.filter(({ u }) => u.loadedOn).map(({ u }) => u.id));
  const boarders = plans.map(({ u }) => u).filter((u) => def(u.type).dom === "land" && !u.loadedOn);
  let boardPlan: Map<string, string> | null = null;
  if (isSea(to) && boarders.length) {
    if (onto && unitById(s, onto)?.offloaded) fail("That transport has already unloaded this turn, so it can't take on new troops.");
    if (boardingStrands(s, boarders, to, onto)) fail(STRANDED_MSG); // R046-01: no dead end
    // with room but no movement for another shore, the loading below says which shore can't be paid for
    boardPlan = planBoarding(s, boarders, to, onto) ?? planBoarding(s, boarders, to, onto, "room");
    if (!boardPlan) fail(boarders.length > 1 ? "That group can't all board the transports there: each carries 2 infantry, or 1 infantry and 1 heavy unit (tank, artillery or anti-air gun), never two heavy units, and a transport that already unloaded can't take more." : unitsAt(s, to).some((x) => x.type === "transport" && !x.offloaded && freeSlot(s, x, "land")) ? "A transport carries 2 infantry, or 1 infantry and 1 heavy unit (tank, artillery or anti-air gun), never two heavy units" : "No room on a transport there");
  }
  const hostileDest = hostileAt(s, to, t).length > 0;
  if (!isSea(to) && hostileDest && s.owners[to] === "N") applyNeutralPenalty(s, to);

  for (const { u, r } of plans) {
    // cargo rides with its carrier; in attack moves fighters and carriers move separately, so selected fighters fly (R042-17)
    if (moving.has(u.loadedOn ?? "") && def(u.type).dom !== "land" && !(s.phase === "combat_move" && u.owner === s.active)) continue;
    delete u.submerged; // a sub that sails surfaces
    const d = def(u.type);
    const wasLoaded = u.loadedOn;
    // path replay for blitz captures
    if (d.tags.includes("blitz") && !isSea(to)) {
      const path: string[] = [];
      let cur: string | null = to;
      const rr = reachable(s, u);
      while (cur && cur !== u.loc) { path.unshift(cur); cur = rr.get(cur)?.prev ?? null; }
      for (const step of path.slice(0, -1)) {
        if (!isSea(step) && regionTeam(s, step) !== t && hostileAt(s, step, t).length === 0) captureRegion(s, step, s.active);
      }
    }
    const from = u.loc;
    if (d.dom === "land" && isSea(to)) {
      // load
      const tr = unitById(s, boardPlan?.get(u.id) ?? "") ?? null;
      if (!tr || tr.loc !== to || !freeSlot(s, tr, "land")) fail("No room on a transport there");
      if (!freeSlot(s, tr!, "land", u.type)) fail("A transport carries 2 infantry, or 1 infantry and 1 heavy unit (tank, artillery or anti-air gun), never two heavy units");
      const lf = tr!.loadedFrom ?? [];
      if (!lf.includes(u.loc)) {
        // the first shore is free; every further shore in the same sea zone costs the transport 1 movement
        if (lf.length) { if (tr!.moves < RULE_NUMBERS.extraShoreLoadCost) fail(LOAD_MORE_MSG(tr!)); tr!.moves -= RULE_NUMBERS.extraShoreLoadCost; }
        tr!.loadedFrom = [...lf, u.loc];
      }
      u.loc = to; u.loadedOn = tr!.id; u.moves = 0; u.foreign = (u.foreign ?? 0) + (r.foreign ?? 1);
    } else if (d.dom === "land" && wasLoaded && s.phase === "combat_move" && hostileAt(s, u.loc, t).length) {
      // amphibious assault through a contested sea: declare now, land after the sea battle is won
      const ferry = unitById(s, wasLoaded);
      if (ferry && ferry.type === "transport") {
        if (ferry.landedAt && ferry.landedAt !== to) fail(LAND_ONE_MSG(ferry.landedAt));
        ferry.moves = 0; ferry.landedAt = to;
      }
      u.landPlan = to; u.moves = 0;
    } else if (d.dom === "land" && wasLoaded) {
      const ferry = wasLoaded ? unitById(s, wasLoaded) : undefined;
      if (ferry && ferry.type === "transport") {
        if (ferry.landedAt && ferry.landedAt !== to) fail(LAND_ONE_MSG(ferry.landedAt));
        ferry.moves = 0; ferry.offloaded = true; ferry.landedAt = to;
      }
      u.loc = to; delete u.loadedOn; u.moves = 0; u.unloaded = true;
      if (hostileAt(s, to, t).length && !s.battles[to]) s.battles[to] = { round: 0, done: false, amphibFrom: from };
      else if (hostileAt(s, to, t).length && s.battles[to] && !s.battles[to]!.amphibFrom) s.battles[to]!.amphibFrom = from;
    } else {
      u.loc = to;
      const hostile = hostileDest;
      if (d.dom === "air") {
        u.moves -= r.cost; delete u.loadedOn;
        if (isSea(to) && !hostile) autoLoadAir(s, u);
        else if (isSea(to)) delete u.loadedOn; else delete u.loadedOn;
      } else {
        u.moves = hostile ? 0 : u.moves - r.cost;
        if (hostile) u.moves = 0;
        else if (d.dom === "land" && regionTeam(s, to) !== t) u.moves = Math.min(u.moves, 0);
        if (d.dom === "land" && r.foreign) u.foreign = (u.foreign ?? 0) + r.foreign; // R042-12
      }
      if (d.dom !== "air") delete u.loadedOn;
      if (u.type === "transport") delete u.loadedFrom; // a new sea zone: its first shore is free again
      for (const c of cargoOf(s, u.id)) {
        // R042-17: in attack moves a carrier leaves behind the active power's fighters that weren't ordered with it
        if (s.phase === "combat_move" && def(c.type).dom === "air" && c.owner === s.active) { if (!moving.has(c.id)) delete c.loadedOn; continue; }
        c.loc = to;
      }
    }
    void from;
  }
  // a later attack move replaces the order: a bomber sent elsewhere is no longer raiding
  if (s.phase === "combat_move") for (const { u } of plans) {
    u.raiding = !!raid; u.raidPending = !!raid;
    // ruling 9 (#270): a unit that moved in attack moves has no support moves; troops riding a sailing transport moved too
    u.attackMoved = true;
    if (def(u.type).dom === "sea") for (const c of cargoOf(s, u.id)) if (c.owner === s.active && c.loc === u.loc) c.attackMoved = true;
  }
  for (const { u, used } of plans) {
    const d = def(u.type), spent = used;
    if (wasCargo.has(u.id) && d.dom === "land") continue;
    if (d.dom === "air" && spent > d.move) revealTech(s, u.owner, "long_range", "aircraft flew beyond their normal range", u.loc);
    if (d.dom === "land" && spent > d.move) revealTech(s, u.owner, "logistics", "troops covered extra ground", u.loc);
  }
  if (lossOrder?.length && hostileDest) {
    // RULE-CASUALTIES (#299): one order for the whole attack; this move's order places the types it names
    const valid = [...new Set(lossOrder)].filter((t) => Object.hasOwn(RULES.units, t));
    (s.lossOrders ??= {})[to] = mergeLossOrder(effectiveLossOrder(s, to), valid);
  }
  // a carrier that sails to fighters waiting at sea catches them (support moves)
  if (isSea(to) && !hostileDest && s.phase === "noncombat" && plans.some(({ u }) => u.type === "carrier")) {
    // R042-16 (#308): the deck goes first to the fighters that have no other landing, then to those that could still fly
    // to land; boarding in unit order let a fighter with land in reach take the slot a deck-bound fighter counted on, so
    // the move check refused the very catch the deck plan demanded
    const waiting = s.units.filter((x) => x.loc === to && x.owner === s.active && def(x.type).dom === "air" && !x.loadedOn);
    const flies = new Set(waiting.filter((x) => landingWithin(s, x, x.loc, x.moves) === "land").map((x) => x.id));
    waiting.sort((a, b) => Number(flies.has(a.id)) - Number(flies.has(b.id)) || a.moves - b.moves);
    for (const x of waiting) autoLoadAir(s, x);
  }
  // land units that arrive in an empty hostile-owned region capture it
  if (!isSea(to) && hostileAt(s, to, t).length === 0 && regionTeam(s, to) !== t) {
    if (plans.some(({ u }) => def(u.type).dom === "land" && !u.landPlan)) captureRegion(s, to, s.active);
  }
  // clear flak etc: none
}

/**
 * Declared landings from sea zone `zone` (or every zone) whose enemy ships are gone: the troops go ashore now and
 * start the land battle, or take an empty territory. Returns diary/report lines.
 */
function settleLandings(s: GameState, zone?: string): string[] {
  const t = team(s), out: string[] = [], landed = new Set<string>();
  for (const u of [...s.units]) {
    if (!u.landPlan || u.owner !== s.active || (zone && u.loc !== zone)) continue;
    const ferry = u.loadedOn ? unitById(s, u.loadedOn) : undefined;
    if (!ferry) { delete u.landPlan; continue; }
    if (hostileAt(s, u.loc, t).length) continue;
    const to = u.landPlan, from = u.loc;
    delete u.landPlan; delete u.loadedOn;
    u.loc = to; u.moves = 0; u.unloaded = true;
    ferry.moves = 0; ferry.offloaded = true; ferry.landedAt = to;
    landed.add(to);
    if (hostileAt(s, to, t).length) { if (!s.battles[to]) s.battles[to] = { round: 0, done: false, amphibFrom: from }; else if (!s.battles[to]!.amphibFrom) s.battles[to]!.amphibFrom = from; }
  }
  for (const to of landed) {
    out.push(`The transports unload at ${nm(to)}.`);
    if (!hostileAt(s, to, t).length && regionTeam(s, to) !== t) captureRegion(s, to, s.active);
  }
  return out;
}

function autoLoadAir(s: GameState, u: Unit) {
  const mates = unitsAt(s, u.loc).filter((x) => unitTeam(x) === unitTeam(u) && x.type === "carrier" && freeSlot(s, x, "air", u.type));
  const c = mates.find((x) => x.owner === u.owner) ?? mates[0];
  if (c) u.loadedOn = c.id; else delete u.loadedOn;
}

/** Add a finished battle to the war ledger once. `result` is from the attacker's side. */
function countBattle(s: GameState, loc: string, result: "won" | "lost" | "draw") {
  const info = s.battles[loc];
  if (!info || info.counted || !info.round) return;
  info.counted = true;
  recordWarBattle(s, s.active, info.start?.def[0]?.owner ?? "N", result);
  recordBattleRecord(s, loc, info, result);
}
/** "2 submarines from Azores and Sargasso Sea, 3 infantry from Germany (2) and Poland (1)": where each attacking unit started its turn. Movement is public, so this reveals no secret research. */
export function originsText(units: Unit[]): string {
  const byType = new Map<string, Map<string, number>>();
  for (const u of units) {
    const o = byType.get(u.type) ?? new Map<string, number>(); byType.set(u.type, o);
    o.set(u.from ?? u.loc, (o.get(u.from ?? u.loc) ?? 0) + 1);
  }
  return [...byType.entries()].map(([type, o]) => {
    const n = [...o.values()].reduce((a, b) => a + b, 0), name = `${n} ${type.replace(/_/g, " ")}${n === 1 || type === "infantry" || type === "artillery" ? "" : "s"}`;
    const parts = [...o.entries()].map(([f, k]) => (o.size > 1 && [...o.values()].some((x) => x > 1) ? `${nm(f)} (${k})` : nm(f)));
    return `${name} from ${parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}` : parts[0]}`;
  }).join("; ");
}

const STALL_LINE = "Attackers cannot damage the defenders; they fall back.";
function runBattle(s: GameState, loc: string, all: boolean) {
  if (!pendingBattles(s).includes(loc)) fail("No battle to fight there");
  if (!s.battles[loc]?.round) {
    const { atk } = battleSides(s, loc);
    if (atk.length) note(s, "battle", `${nm(loc)} attacked by ${originsText(atk)}.`, { loc });
  }
  const lines: string[] = [];
  let guard = 0;
  do {
    lines.push(...fightRound(s, loc).lines);
    guard++;
    if (battleStatus(s, loc) !== "ongoing") break;
    // stalemate check: attackers cannot hit anything
    if (attackersHarmless(s, loc)) {
      lines.push(STALL_LINE);
      doRetreat(s, loc, true);
      s.battles[loc]!.done = true;
      break;
    }
  } while (all && guard < 80);
  const st = battleStatus(s, loc);
  const info = s.battles[loc]!;
  if (st === "attacker_won" || st === "defender_won" || st === "draw") countBattle(s, loc, st === "attacker_won" ? "won" : st === "draw" ? "draw" : "lost");
  let outcome: "attacker_won" | "defender_won" | "ongoing" | "stalemate" | "draw" = st;
  if (st === "attacker_won") {
    info.done = true;
    if (!isSea(loc)) {
      const { atk } = battleSides(s, loc);
      if (atk.some((u) => def(u.type).dom === "land") && regionTeam(s, loc) !== team(s)) captureRegion(s, loc, s.active);
    }
    lines.push(`Victory at ${nm(loc)}.`);
    if (isSea(loc)) lines.push(...settleLandings(s, loc));
  } else if (st === "draw") { info.done = true; lines.push(`Mutual destruction at ${nm(loc)}.`);
  } else if (st === "defender_won") { info.done = true; lines.push(`The attack on ${nm(loc)} fails.`); }
  if (st !== "ongoing") {
    const { atk, dfn: dem } = battleSides(s, loc);
    const aL = (info.start?.att.length ?? atk.length) - atk.length, dL = (info.start?.def.length ?? dem.length) - dem.length;
    const bomb = info.history?.[0]?.pre.find((e) => e.kind === "bombard");
    const bombTxt = bomb ? ` Naval bombardment: ${bomb.rolls.length} shot${bomb.rolls.length === 1 ? "" : "s"}, ${bomb.rolls.filter((r) => r.hit).length} hit${bomb.rolls.filter((r) => r.hit).length === 1 ? "" : "s"}, ${bomb.casualties.filter((c) => c.fate === "destroyed").length} defenders destroyed.` : "";
    const verb = st === "attacker_won" ? "won" : st === "draw" ? "ended in mutual destruction" : "was repulsed";
    note(s, "battle", `${isSea(loc) ? "Naval battle" : "Attack"} at ${nm(loc)} ${verb} after ${info.round} round${info.round === 1 ? "" : "s"}. Attacker lost ${aL}, defender lost ${dL}.${bombTxt}`, { loc, result: st === "attacker_won" ? "won" : st === "draw" ? "draw" : "lost" });
  }
  s.lastReport = { loc, attacker: s.active, round: s.round, rounds: info.round, outcome: outcome as any, lines, start: info.start, history: info.history, amphib: !!info.amphibFrom };
  s.log.push(...lines.map((l) => `[${nm(loc)}] ${l}`));
}
const nm = (loc: string) => RULES.regions[loc]?.name ?? SEA_NAMES[loc] ?? loc;

function doRetreat(s: GameState, loc: string, forced = false, to?: string) {
  const movers = retreaters(s, loc);
  if (!forced && !movers.length) fail("Units that landed from ships cannot retreat");
  // RULE-RETREAT: the attackers fall back together, by the same plan retreatOptions offers (so every offer is accepted)
  const ok = retreatOptions(s, loc);
  if (!forced) {
    if (!ok.length) fail(retreatBlock(s, loc) ?? "There is nowhere safe to retreat to");
    if (to && !ok.includes(to)) fail("Every retreating unit must be able to reach that place (held by you or an ally, next to the battle), with a safe landing for every aircraft");
  }
  if (!to || !ok.includes(to)) {
    // with no destination chosen: where most of the land units came from, the zone a fleet came from, else the first option
    const came = (z: string) => movers.filter((u) => def(u.type).dom !== "air" && u.from === z).length;
    to = isSea(loc) ? ok.find((z) => movers.some((u) => u.from === z)) ?? ok[0] : [...ok].sort((a, b) => came(b) - came(a))[0];
  }
  // a forced fall-back (attackers that can't hurt the defenders) with no such place: each unit goes where it can
  const plan = (to ? retreatPlan(s, loc, to) : null) ?? retreatPlan(s, loc, to, true)!;
  const tally = new Map<string, number>();
  for (const d of plan.values()) tally.set(d, (tally.get(d) ?? 0) + 1);
  const byId = new Map(movers.map((u) => [u.id, u]));
  // ships and land units first, then aircraft (riders keep their deck; the rest land, on a carrier deck if at sea)
  const order = [...plan.keys()].map((id) => byId.get(id)!).sort((a, b) => Number(def(a.type).dom === "air") - Number(def(b.type).dom === "air"));
  for (const u of order) {
    const d = plan.get(u.id)!;
    u.loc = d; u.moves = 0; // aircraft land in the retreat and can't move again (ruling 9, #270)
    if (def(u.type).dom === "air") {
      const ride = u.loadedOn ? unitById(s, u.loadedOn) : undefined;
      if (!(ride && plan.get(ride.id) === d)) { delete u.loadedOn; if (isSea(d)) autoLoadAir(s, u); }
      continue;
    }
    if (u.type === "transport") delete u.loadedFrom;
    for (const c of cargoOf(s, u.id)) { c.loc = d; delete c.landPlan; } // a fleet that falls back calls off its landings
  }
  if (plan.size) s.battles[loc] ??= { round: 0, done: false };
  countBattle(s, loc, "lost");
  const dest = [...tally.keys()].map(nm).join(", ");
  note(s, "battle", `Attackers retreat from ${nm(loc)}${dest ? ` to ${dest}` : ""}.`, { loc, to: to ?? [...tally.keys()][0], result: "retreated" });
  s.log.push(`Attackers retreat from ${nm(loc)}.`);
}

/**
 * R045-01: attack in a sea zone the active power already shares with enemy units (its ships moved to their own zone).
 * Every unit of its own there fights as an attacker in the combat phase, the same battle as if they had sailed in
 * (R042-17); they stay put for the rest of the attack moves. Undo takes the order back, like any move.
 */
function doEngage(s: GameState, loc: string) {
  if (typeof loc !== "string" || !isSea(loc)) fail(engageBlock(s, String(loc)) ?? "Unknown sea zone");
  const why = engageBlock(s, loc);
  if (why) fail(why);
  // R042-16, carrier must commit: a carrier that fights is held from the support moves, so it can't sail to catch a fighter
  const decks = deckScore(s);
  (s.engaged ??= []).push(loc);
  if (decks && deckScore(s)!.landed < decks.landed) fail(`A fighter counts on a carrier in ${nm(loc)} sailing to catch it (R042-16). A carrier that fights can't sail in the support moves, so it can't attack there.`);
  const { atk, dfn } = battleSides(s, loc);
  note(s, "move", `Attacked the enemy ships sharing ${nm(loc)}: ${countText(atk.map((u) => u.type))} against ${countText(dfn.map((u) => u.type))}.`, { loc, to: loc });
}

/** Facilities are bought in purchase and placed in deploy (#226); one left unplaced at the end of the turn is refunded. */
function doBuyFacility(s: GameState) {
  const p = s.active;
  const why = facilityBuyBlock(s, p); if (why) fail(why);
  s.credits[p] -= FACILITY_COST; recordSpend(s, p, "facilities", FACILITY_COST);
  (s.facilityReserve ??= {})[p] = (s.facilityReserve[p] ?? 0) + 1;
}
function doUnbuyFacility(s: GameState) {
  if (s.phase !== "purchase") fail("Buy facilities in the purchase phase");
  const p = s.active;
  if (!(s.facilityReserve?.[p] ?? 0)) fail("No facility bought to take back");
  s.facilityReserve![p]! -= 1;
  s.credits[p] += FACILITY_COST; recordSpend(s, p, "facilities", -FACILITY_COST);
}
function doPlaceFacility(s: GameState, at: string) {
  if (s.phase !== "deploy") fail("Place facilities in the deploy phase");
  const p = s.active;
  if (!(s.facilityReserve?.[p] ?? 0)) fail("You have no facility to place: buy one in the purchase phase");
  const why = facilityBlock(s, at, p); if (why) fail(why);
  s.facilityReserve![p]! -= 1;
  (s.facilities ??= facilityMap(s))[at] = { damage: 0 };
  (s.newFacilities ??= []).push(at);
  note(s, "industry", `Placed an industrial facility at ${nm(at)} (${FACILITY_COST} credits). It produces from next turn.`, { loc: at });
}
function doRepair(s: GameState, at: string, points: number) {
  if (s.phase !== "purchase") fail("Repair facilities in the purchase phase");
  const p = s.active;
  if (s.owners[at] !== p || !hasFacility(s, at)) fail("You can only repair your own facilities");
  const dmg = facilityDamage(s, at);
  const n = Math.min(dmg, Math.max(1, points | 0));
  if (n <= 0) fail("Nothing to repair");
  if (n > s.credits[p]) fail("Not enough credits (repairs cost 1 per point)");
  s.credits[p] -= n; recordSpend(s, p, "facilities", n);
  s.facilities![at]!.damage = dmg - n;
  note(s, "industry", `Repaired ${n} damage at ${nm(at)} for ${n} credits (capacity ${hubCapacity(s, at)}/${facilityMax(s, at)}).`, { loc: at });
}

/**
 * R042-16: defending aircraft whose carrier sank get a 1-space move as the attacker's support moves begin. The engine
 * picks the landing: their own carrier or land before an ally's, then the most defence, then the closest. With none in
 * reach they crash. (Attacking aircraft never get this move; defending aircraft on land never move.) An ally's fighter
 * left adrift when the active power's carrier sank under it sat the battle out (RULE-ALLIED-COMBAT) and gets the same move.
 */
function rescueStrandedAir(s: GameState, only?: Unit[]) {
  const adrift = only ?? s.units.filter((u) => def(u.type).dom === "air" && u.owner !== "N" && u.owner !== s.active && isSea(u.loc) && !u.loadedOn);
  for (const u of adrift) {
    const team = unitTeam(u) as Team;
    let ring = [u.loc];
    const dist = new Map([[u.loc, 0]]);
    for (let k = 0; k < RULE_NUMBERS.carrierRescueMove; k++) {
      const next: string[] = [];
      for (const l of ring) for (const n of airSteps(s, l, team)) if (!dist.has(n)) { dist.set(n, k + 1); next.push(n); }
      ring = next;
    }
    const own = (l: string) => (isSea(l) ? unitsAt(s, l).some((c) => c.type === "carrier" && c.owner === u.owner && freeSlot(s, c, "air", u.type)) : s.owners[l] === u.owner);
    const strength = (l: string) => s.units.filter((x) => x.loc === l && x.id !== u.id && unitTeam(x) === team).reduce((n, x) => n + def(x.type).def_, 0);
    const spots = [...dist.keys()].filter((l) => !isClosed(l) && canLand(s, u, l))
      .sort((a, b) => Number(own(b)) - Number(own(a)) || strength(b) - strength(a) || dist.get(a)! - dist.get(b)! || a.localeCompare(b));
    const from = u.loc, to = spots[0];
    if (!to) {
      note(s, "note", `A ${u.type} of ${RULES.factions[u.owner as PowerId].name} lost its carrier at ${nm(from)}, found nowhere to land and crashed.`, { loc: from });
      s.log.push(`A ${u.type} of ${RULES.factions[u.owner as PowerId].name} crashed at ${nm(from)} after its carrier sank.`);
      removeUnit(s, u.id);
      continue;
    }
    u.loc = to;
    if (isSea(to)) autoLoadAir(s, u);
    note(s, "note", `A ${u.type} of ${RULES.factions[u.owner as PowerId].name} lost its carrier at ${nm(from)} and landed at ${nm(to)}.`, { loc: from, to });
  }
}

function endPhase(s: GameState) {
  const p = s.active;
  const toPlace = s.facilityReserve?.[p] ?? 0, facs = toPlace ? `${toPlace} industrial facilit${toPlace > 1 ? "ies" : "y"}` : "";
  if (s.phase === "purchase" && (s.reserve[p].length || toPlace)) note(s, "purchase", `Purchased ${[s.reserve[p].length ? countText(s.reserve[p]) : "", facs].filter(Boolean).join(" and ")}.`);
  if (s.phase === "deploy") {
    const hubs = Object.entries(s.deployed).filter(([, n]) => n > 0);
    if (hubs.length) note(s, "deploy", `Deployed ${hubs.reduce((n, [, c]) => n + c, 0)} units at ${hubs.map(([h]) => nm(h)).join(", ")}.`, { loc: hubs[0]![0] });
  }
  switch (s.phase) {
    case "combat_move": {
      // John's ruling (#270, with R046-01): attack moves are for landings, so transports that sailed (empty to pick troops
      // up, or loaded) or took troops on must land them while they still can (#317)
      const idle = unlandedTransports(s);
      if (idle.length) fail(`Transports in attack moves sail only to make a landing. ${[...new Set(idle.map((t) => unlandedReason(s, t)!))].join(" ")}`);
      for (const b of pendingRaids(s)) { b.raidPending = false; resolveRaid(s, b); }
      settleLandings(s);
      break;
    }
    case "combat": if (pendingBattles(s).length) fail("Resolve every battle first (fight or retreat)"); for (const u of s.units) delete u.landPlan; delete s.engaged; rescueStrandedAir(s); break;
    case "noncombat": {
      // R042-16, carrier must commit (John's ruling, #270): a fighter waiting at sea for a carrier that can still reach it
      // must be caught before support moves end
      // must be caught before support moves end. Ruling 13: once no carrier move can catch any more of them (one carrier
      // promised to fighters in two zones), support moves may end and the fighters left with no landing are lost.
      const wait = supportEndBlock(s);
      if (wait) fail(wait);
      // Winter ice: a ship left in the Arctic must sail out to its exit sea this turn, or it is crushed by the ice. Only a
      // ship truly trapped (every exit frozen or held by enemy units) is spared, not one merely out of moves (RULE-ARCTIC-ICE).
      // Ruling 14 (#270): the fighters on a crushed carrier's deck, an ally's included, are treated as if it had sunk: they
      // get the R042-16 rescue move (one space, the engine picks the landing) and are lost only with no safe landing in reach.
      const decked: Unit[] = [];
      for (const u of [...s.units]) {
        if (u.owner !== p || !s.units.includes(u) || !isIcedIn(s, u)) continue;
        if (isIceTrapped(s, u)) continue; // trapped: spared
        note(s, "note", `A ${u.type} was left in the frozen ${nm(u.loc)} and was crushed by the ice.`, { loc: u.loc });
        s.log.push(`A ${u.type} of ${RULES.factions[p].name} was lost to the ice at ${nm(u.loc)}.`);
        for (const c of cargoOf(s, u.id)) if (def(c.type).dom === "air") { delete c.loadedOn; decked.push(c); }
        removeUnit(s, u.id);
      }
      if (decked.length) rescueStrandedAir(s, decked);
      for (const u of [...s.units]) {
        if (def(u.type).dom !== "air") continue;
        // the active power's aircraft must be safe by now (an ally's fighter left adrift had its rescue move after combat)
        if (u.owner !== p) continue;
        if (isSea(u.loc) && !u.loadedOn) autoLoadAir(s, u);
        const ok = u.loadedOn ? !!unitById(s, u.loadedOn) : canLand(s, u, u.loc);
        if (!ok) { note(s, "note", `A ${u.type} ran out of fuel at ${nm(u.loc)} and was lost.`, { loc: u.loc }); s.log.push(`A ${u.type} of ${RULES.factions[p].name} ran out of fuel at ${nm(u.loc)}.`); removeUnit(s, u.id); }
      }
      break;
    }
    case "deploy": {
      // R042-03: deploy can't end while a bought unit can still be placed somewhere
      const left = placeableReserve(s);
      if (left.length) fail(`Place every unit that can still be deployed first: ${left.map((t) => t.replace(/_/g, " ")).join(", ")}.`);
      // Units with no legal placement are forfeit: their cost is not refunded (John, 2026-12-15).
      if (s.reserve[p].length) {
        note(s, "deploy", `${countText(s.reserve[p])} bought but with nowhere to deploy: forfeit, cost not refunded.`);
        s.log.push(`${RULES.factions[p].name} could not deploy ${s.reserve[p].length} purchased unit${s.reserve[p].length > 1 ? "s" : ""}; they are forfeit.`);
        s.reserve[p] = [];
      }
      // A facility bought but not placed is refunded, unlike units: it may have had nowhere to go after combat (#226).
      if (toPlace) {
        s.credits[p] += toPlace * FACILITY_COST; recordSpend(s, p, "facilities", -toPlace * FACILITY_COST);
        note(s, "industry", `${facs[0]!.toUpperCase()}${facs.slice(1)} bought but not placed: ${toPlace * FACILITY_COST} credits returned.`);
        s.facilityReserve![p] = 0;
      }
      return endTurn(s);
    }
  }
  let i = PHASE_ORDER.indexOf(s.phase) + 1;
  if (!s.toggles.research && PHASE_ORDER[i] === "research") i++;
  s.phase = PHASE_ORDER[i]!;
  if (s.phase === "combat" && !pendingBattles(s).length) { s.phase = "combat"; }
}

/** R042-01: the threshold counts from round 1. */
const vpMet = (s: GameState, tm: Team) => s.round >= RULE_NUMBERS.vpFromRound && vpOf(s, tm) >= s.toggles.victory_vp;

/** Teams that currently hold the victory-point threshold. They only win if they still hold it when the round ends. */
function updateVpPending(s: GameState) {
  const now = (["Axis", "Allies"] as Team[]).filter((tm) => vpMet(s, tm));
  for (const tm of now) if (!(s.vpPending ?? []).includes(tm)) s.log.push(`${tm} hold ${vpOf(s, tm)} victory points. Victory is pending the end of the round.`);
  for (const tm of s.vpPending ?? []) if (!now.includes(tm)) s.log.push(`${tm} lost the victory-point threshold before the round ended.`);
  s.vpPending = now;
}

/** End of a full round: a team that still holds the threshold wins. If both do, more points wins, then income, else a draw. */
function resolveVpVictory(s: GameState): boolean {
  const ax = vpMet(s, "Axis"), al = vpMet(s, "Allies");
  if (!ax && !al) return false;
  const a = vpOf(s, "Axis"), b = vpOf(s, "Allies");
  let w: Team | "draw";
  if (ax && al) {
    const ia = grossTeamIncome(s, "Axis"), ib = grossTeamIncome(s, "Allies");
    w = a !== b ? (a > b ? "Axis" : "Allies") : ia !== ib ? (ia > ib ? "Axis" : "Allies") : "draw";
  } else w = ax ? "Axis" : "Allies";
  s.winner = w;
  s.winReason = ax && al ? `both alliances held the threshold at round end (${a} to ${b} victory points)` : `held ${w === "Axis" ? a : b} victory points at the end of the round`;
  return true;
}

function endTurn(s: GameState) {
  const p = s.active;
  // income
  let inc = 0;
  for (const [id, r] of Object.entries(RULES.regions)) {
    if (s.owners[id] !== p) continue;
    // scorched earth (R042-05): Russia's original land pays any other holder half, rounded up
    inc += regionIncome(s, id, Math.max(0, r.income - (s.incomeDamage[id] ?? 0)));
    delete s.incomeDamage[id];
  }
  if (!holdsCapital(s, p)) {
    const full = inc;
    inc = capitalIncome(s, p, inc);
    note(s, "income", `${CAPITAL_NAMES[p]} is not held: income halved (${full} to ${inc}).`);
  }
  if (p === "A" && abilities(s)) {
    const ll = lendLeaseStatus(s);
    if (ll.bonus > 0) {
      inc += ll.bonus - ll.aid;
      const open = ll.routes.filter((r) => r.open).length;
      note(s, "income", `Mobilisation: +${ll.bonus} credits.${ll.aid ? ` Lend-Lease sent ${ll.aid}: United Kingdom +${ll.ukAid}, Russia +${ll.ruAid}.` : ""}`);
      if (ll.aid) {
        s.credits.B += ll.ukAid; s.credits.R += ll.ruAid;
        s.log.push(`Lend-Lease: United Kingdom +${ll.ukAid}, Russia +${ll.ruAid} (${open} of ${ll.routes.length} routes open).`);
      }
    }
  }
  s.credits[p] += inc;
  note(s, "income", `Collected ${inc} credits (treasury ${s.credits[p]}).`);
  recordStats(s, p);
  s.log.push(`${RULES.factions[p].name} collects ${inc} credits.`);
  // victory
  const t = powerTeam(p);
  updateVpPending(s);
  const other: Team = t === "Axis" ? "Allies" : "Axis";
  const hubsOf = (tm: Team) => Object.keys(facilityMap(s)).filter((id) => s.owners[id] !== "N" && powerTeam(s.owners[id] as PowerId) === tm).length;
  if (hubsOf(other) === 0) { s.winner = t; s.winReason = "eliminated the enemy's facilities"; return; }
  // next power
  const idx = POWERS.indexOf(p);
  let ni = idx;
  for (let k = 0; k < POWERS.length; k++) {
    ni = (ni + 1) % POWERS.length;
    if (ni === 0) {
      if (k >= 0 && POWERS.indexOf(p) >= 0 && ni <= idx) { /* wrapped */ }
    }
    const np = POWERS[ni]!;
    if (incomeOf(s, np) > 0 || s.units.some((u) => u.owner === np)) break;
  }
  if (ni <= idx) {
    if (resolveVpVictory(s)) return;
    s.round += 1;
    if (s.round > s.toggles.turn_limit) {
      // R042-01: after the last round the most VP wins; a tie goes to territory income (halved for a lost capital, no US bonus)
      const va = vpOf(s, "Axis"), vb = vpOf(s, "Allies");
      if (va !== vb) {
        s.winner = va > vb ? "Axis" : "Allies";
        s.winReason = `turn limit reached (victory points ${va} vs ${vb})`;
        return;
      }
      const a = grossTeamIncome(s, "Axis"), b = grossTeamIncome(s, "Allies");
      s.winner = a === b ? "draw" : a > b ? "Axis" : "Allies";
      s.winReason = `turn limit reached (victory points level at ${va}; income ${a} vs ${b})`;
      return;
    }
    s.log.push(`— Round ${s.round} —`);
  }
  s.active = POWERS[ni]!;
  if (ni <= idx) seasonNote(s);
  beginTurn(s);
}

function doResearch(s: GameState, attempts: number) {
  if (s.phase !== "research") fail("Not the research phase");
  if (s.researchTried) fail("Already researched this turn");
  attempts = Math.min(RULE_NUMBERS.researchMaxAttempts, Math.max(0, attempts | 0));
  const p = s.active, cost = researchCost(s, p);
  if (attempts * cost > s.credits[p]) fail("Not enough credits");
  s.credits[p] -= attempts * cost; recordSpend(s, p, "research", attempts * cost);
  s.researchTried = true;
  const result: ResearchResult = { id: (s.lastResearch?.id ?? 0) + 1, round: s.round, power: p, cost: attempts * cost, attempts: [] };
  for (let i = 0; i < attempts; i++) {
    const r = roll(s);
    const left = BREAKTHROUGHS.filter((b) => !s.tech[p].includes(b));
    if (r <= RULE_NUMBERS.researchHitOn && left.length) {
      const b = left[roll(s, left.length) - 1]!; // R042-09: every remaining breakthrough equally likely
      s.tech[p].push(b);
      result.attempts.push({ roll: r, hit: true, tech: b });
      note(s, "research", `Research attempt ${i + 1}: rolled ${r}. Breakthrough: ${b.replace("_", " ")}! (kept secret until first used)`, { only: p });
    } else {
      result.attempts.push({ roll: r, hit: false });
      note(s, "research", `Research attempt ${i + 1}: rolled ${r} (needed ${RULE_NUMBERS.researchHitOn} or less). No breakthrough.`, { only: p });
    }
  }
  if (attempts > 0) { s.lastResearch = result; note(s, "research", `${RULES.factions[p].name} funded ${attempts} research attempt${attempts > 1 ? "s" : ""}. Results are secret.`); s.log.push(`${RULES.factions[p].name} funded research.`); }
  s.phase = "purchase";
}

function doDeploy(s: GameState, unit: UnitType, at: string, sea?: string) {
  if (s.phase !== "deploy") fail("Not the deploy phase");
  const p = s.active;
  const i = s.reserve[p].indexOf(unit);
  if (i < 0) fail("No such unit in reserve");
  const why = deployBlock(s, unit, at, sea); if (why) fail(why);
  const loc = def(unit).dom === "sea" || (def(unit).dom === "air" && sea) ? sea! : at;
  const carrier = def(unit).dom === "air" && sea ? deployDeck(s, p, sea, unit) : undefined;
  s.reserve[p].splice(i, 1);
  s.deployed[at] = (s.deployed[at] ?? 0) + 1;
  s.units.push({ id: `u${s.nextId++}`, type: unit, owner: p, loc, dmg: 0, moves: 0, from: loc, ...(carrier ? { loadedOn: carrier.id } : {}) });
}

export const CHAT_MAX = 280;
/** Chat is out-of-band: allowed from any power at any time, never touches the rules state. */
function applyChat(prev: GameState, a: Extract<Action, { type: "chat" }>): GameState {
  const text = String(a.text ?? "").replace(/\s+/g, " ").trim().slice(0, CHAT_MAX);
  if (!text) throw new EngineError("Write a message first");
  if (!RULES.factions[a.from]) throw new EngineError("Unknown sender");
  if (!isClean(text)) throw new EngineError(FILTER_MESSAGE);
  if (a.channel !== "all" && a.channel !== "team") throw new EngineError("Unknown channel");
  const chat = [...(prev.chat ?? [])];
  const id = (chat[chat.length - 1]?.id ?? 0) + 1;
  chat.push({ id, round: prev.round, from: a.from, channel: a.channel, text, at: Date.now() });
  return { ...prev, chat: chat.slice(-400) };
}

export function apply(prev: GameState, a: Action): GameState {
  if (a.type === "chat") return applyChat(prev, a);
  if (prev.winner) throw new EngineError("The game is over");
  const s = structuredClone(prev) as GameState;
  normalizeLossOrders(s); // a game saved before 0.4.6 kept one loss order per army (#299)
  const p = s.active;
  switch (a.type) {
    case "research": doResearch(s, a.attempts); break;
    case "buy": {
      if (s.phase !== "purchase") fail("Not the purchase phase");
      const n = Math.max(1, a.n | 0), c = unitCost(s, p, a.unit) * n;
      if (c > s.credits[p]) fail("Not enough credits");
      const room = purchaseRoom(s, p);
      if (n > room) fail(room === 0 ? `Your facilities can't deploy any more units this turn (capacity ${deployCapacity(s, p)}, ${s.reserve[p].length} already bought)` : `Your facilities can deploy only ${room} more unit${room > 1 ? "s" : ""} this turn`);
      s.credits[p] -= c; recordSpend(s, p, "units", c);
      for (let i = 0; i < n; i++) s.reserve[p].push(a.unit);
      break;
    }
    case "unbuy": {
      if (s.phase !== "purchase") fail("Not the purchase phase");
      for (let i = 0; i < Math.max(1, a.n | 0); i++) {
        const k = s.reserve[p].indexOf(a.unit);
        if (k < 0) fail("Nothing to refund");
        s.reserve[p].splice(k, 1);
        s.credits[p] += unitCost(s, p, a.unit); recordSpend(s, p, "units", -unitCost(s, p, a.unit));
      }
      break;
    }
    case "move": {
      const movers = a.unitIds.map((id) => prev.units.find((u) => u.id === id)).filter((u): u is Unit => !!u);
      // R045-01: ships (and deck fighters) sent to the sea zone they are already in attack the enemy units sharing it
      const inPlace = s.phase === "combat_move" && isSea(a.to) && !a.raid && hostileAt(s, a.to, team(s)).length ? movers.filter((u) => u.loc === a.to && u.owner === p && def(u.type).dom !== "land") : [];
      if (inPlace.length) {
        doEngage(s, a.to);
        const here = new Set(inPlace.map((u) => u.id)), rest = a.unitIds.filter((id) => !here.has(id));
        if (rest.length) return apply(s, { ...a, unitIds: rest });
        break;
      }
      if (!isSea(a.to) && !a.raid && s.phase === "combat_move" && movers.length && movers.every(isShellShip)) {
        // cruisers and battleships name the coast they will shell and sail to the nearest sea zone that can bombard it
        const groups = new Map<string, string[]>();
        for (const u of a.unitIds.map((id) => unitById(s, id) ?? fail("Unknown unit"))) {
          if (u.offloaded) fail(OFFLOADED_MSG);
          const ap = shellApproach(s, u, a.to);
          if (!ap) return fail(`${u.type === "cruiser" ? "A cruiser" : "A battleship"} can't get to a quiet sea zone beside ${nm(a.to)} to shell it`);
          (groups.get(ap.zone) ?? groups.set(ap.zone, []).get(ap.zone)!).push(u.id);
        }
        for (const [zone, ids] of groups) {
          const who = ids.map((id) => unitById(s, id)!);
          const at = who[0]!.loc;
          if (zone !== at) doMove(s, ids, zone);
          for (const id of ids) (s.bombardPick ??= {})[id] = a.to;
          note(s, "move", zone === at ? `${countText(who.map((u) => u.type))} in ${nm(at)} will shell ${nm(a.to)}.` : `Sent ${countText(who.map((u) => u.type))} from ${nm(at)} to ${nm(zone)} to shell ${nm(a.to)}.`, { loc: at, to: zone });
        }
        break;
      }
      const carrierMove = (s.phase === "combat_move" || s.phase === "noncombat") && movers.some((u) => u.type === "carrier" && u.owner === p);
      // R042-16, carrier must commit (rulings 7 and 13, #270): how many of the power's fighters can land before the move
      const decks = deckScore(s);
      if (carrierMove && s.phase === "combat_move" && movers.some((u) => def(u.type).dom === "air")) {
        // carriers and fighters move separately in attack moves (R042-17): sail the ships first, so a fighter's landing on
        // a carrier joining the same battle is judged the same as when the carrier is moved first (R042-16)
        const air = new Set(movers.filter((u) => def(u.type).dom === "air").map((u) => u.id));
        doMove(s, a.unitIds.filter((id) => !air.has(id)), a.to, a.onto, a.lossOrder);
        doMove(s, a.unitIds.filter((id) => air.has(id)), a.to, a.onto, a.lossOrder, a.raid);
      } else doMove(s, a.unitIds, a.to, a.onto, a.lossOrder, a.raid);
      // R042-16, carrier must commit (John's ruling, #270): a carrier may not sail away from a fighter that counts on it
      // ...and after it: a move may not take a landing away, nor promise one carrier to fighters in two zones (this also
      // covers a move that starts a battle in a carrier's zone, which holds that carrier from the support moves)
      if (decks && deckScore(s)!.landed < decks.landed) {
        const lost = decks.ids.filter((id) => { const u = unitById(s, id); return u && landingWithin(s, u, u.loc, u.moves) === null; });
        const u = unitById(s, lost[0] ?? "");
        fail(u
          ? `The ${u.type} in ${nm(u.loc)} counts on that carrier to land (R042-16): once a fighter's landing depends on a carrier, the carrier must keep it. Move the carrier where the fighter can still reach it.`
          : CARRIER_TWICE_MSG);
      }
      if (movers.length && a.raid) note(s, "move", `Sent ${countText(movers.map((u) => u.type))} from ${nm(movers[0]!.loc)} to bomb the facility at ${nm(a.to)}.`, { loc: movers[0]!.loc, to: a.to });
      else if (movers.length) note(s, "move", `${s.phase === "combat_move" ? "Advanced" : "Moved"} ${countText(movers.map((u) => u.type))} from ${nm(movers[0]!.loc)} to ${nm(a.to)}.`, { loc: movers[0]!.loc, to: a.to });
      break;
    }
    case "fight": {
      doPhaseGuard(s, "combat");
      // a ship that could shell two landings must be told which before any of them is fought
      const ask = bombardChoices(s).find((c) => !c.pick || !c.options.includes(c.pick));
      if (ask) fail(`Choose which landing your ${ask.type} in ${nm(ask.at)} shells (${ask.options.map(nm).join(" or ")}) before fighting`);
      runBattle(s, a.loc, a.mode === "all"); break;
    }
    case "retreat": {
      doPhaseGuard(s, "combat");
      if (!pendingBattles(s).includes(a.loc)) fail("No battle there");
      if (!(s.battles[a.loc]?.round)) fail("Fight at least one round first (use Undo to take back the move)");
      doRetreat(s, a.loc, false, a.to);
      { const inf = s.battles[a.loc]; s.lastReport = { loc: a.loc, attacker: s.active, round: s.round, rounds: inf?.round ?? 0, outcome: "retreated", lines: ["Attackers retreat."], start: inf?.start, history: inf?.history, amphib: !!inf?.amphibFrom }; }
      break;
    }
    case "submerge": {
      doPhaseGuard(s, "combat");
      if (!pendingBattles(s).includes(a.loc)) fail("No battle there");
      const subs = submergeable(s, a.loc, a.side);
      if (!subs.length) fail(isSea(a.loc) ? "No submarine can dive: fight a round first, and enemy destroyers keep subs from escaping" : "Submarines only dive at sea");
      for (const u of subs) u.submerged = true;
      const line = `${subs.length} submarine${subs.length === 1 ? "" : "s"} dive${subs.length === 1 ? "s" : ""} out of the fight and vanish beneath the waves.`;
      const st = battleStatus(s, a.loc);
      const inf = s.battles[a.loc]!;
      if (st !== "ongoing") inf.done = true;
      const lines = [line];
      if (st === "attacker_won") lines.push(...settleLandings(s, a.loc)); // R042-19: no enemy ships left, the landing goes ahead
      s.log.push(`[${nm(a.loc)}] ${line}`);
      note(s, "battle", `Naval battle at ${nm(a.loc)}: ${line}`, { loc: a.loc });
      s.lastReport = { loc: a.loc, attacker: s.active, round: s.round, rounds: inf.round, outcome: st === "ongoing" ? "ongoing" : st, lines, start: inf.start, history: inf.history, amphib: !!inf.amphibFrom };
      break;
    }
    case "buyFacility": doBuyFacility(s); break;
    case "unbuyFacility": doUnbuyFacility(s); break;
    case "placeFacility": doPlaceFacility(s, a.at); break;
    case "buildFacility": fail("Facilities are now bought in purchase and placed in deploy. Update Iron Tide."); break;
    case "repair": doRepair(s, a.at, a.points); break;
    case "raid": fail(RAID_IN_ATTACK_MOVES); break; // ruling 16 (#270): no combat-phase raid
    case "ukShip": doUkShip(s, a.unitId, a.to); break;
    case "deploy": doDeploy(s, a.unit, a.at, a.sea); break;
    case "policy": {
      // Who dies is settled once combat begins: the attacker's choices are made during attack moves (#227).
      if (s.phase === "combat") fail("Casualty choices are locked once combat begins");
      // RULE-CASUALTIES: a power sets only its own choice as attacker (keep one land unit to die last). The defender's
      // losses are automatic, cheapest first, and no one may change them (a defence strategy is planned, #271).
      const keys = Object.keys(a.policy ?? {});
      if (keys.some((k) => k !== "attLandLast")) fail("Only the attacker's own choice to keep one land unit alive can be set: the defender's losses are automatic, cheapest first.");
      if (typeof a.policy.attLandLast !== "boolean") fail("Keep one land unit: on or off");
      s.policy = { attLandLast: a.policy.attLandLast!, attOrder: "cheap", defOrder: "cheap" };
      (s.policies ??= {})[p] = { attLandLast: a.policy.attLandLast! };
      break;
    }
    case "bombardTarget": {
      if (s.phase !== "combat_move" && s.phase !== "combat") fail("Choose a bombardment target before the battle");
      const ship = unitById(s, a.shipId);
      if (!ship || !bombardOptions(s, ship).includes(a.loc)) fail("That ship cannot shell there");
      (s.bombardPick ??= {})[a.shipId] = a.loc;
      break;
    }
    case "lossOrder": {
      // Set during attack moves only: once combat begins the attack's order is locked (#227). One order per attack (#299).
      if (s.phase === "combat") fail("Loss orders are locked once combat begins");
      if (s.phase !== "combat_move") fail("Loss orders are set during attack moves");
      // A key of lossOrders: only real places, so a sent "__proto__" can't reach Object.prototype (#216).
      if (!(Object.hasOwn(RULES.regions, a.loc) || isSea(a.loc))) fail("Unknown location");
      if ((s.battles[a.loc]?.round ?? 0) > 0) fail("The battle has already begun");
      if (!Array.isArray(a.order) || a.order.some((t) => !(t in RULES.units))) fail("Unknown unit type in loss order");
      (s.lossOrders ??= {})[a.loc] = [...new Set(a.order)];
      break;
    }
    case "endPhase": endPhase(s); break;
  }
  if (s.log.length > 400) s.log = s.log.slice(-300);
  return s;
}
function doPhaseGuard(s: GameState, ph: Phase) { if (s.phase !== ph) fail(`Only in the ${ph.replace("_", " ")} phase`); }

/**
 * Ruling 16 (#270): bombing raids are declared in attack moves only (RULE-BOMBING-RAID), by moving bombers to an enemy
 * facility as a raid. Combat follows those orders: a bomber that flew into a battle zone fights there.
 */
export const RAID_IN_ATTACK_MOVES = "Bombing raids are declared in the attack moves: send bombers to an enemy facility as a raid. In combat, a bomber that flew into a battle fights there.";

/** Anti-air fire, then d6 facility damage (a facility can be wrecked to twice its capacity). */
function resolveRaid(s: GameState, b: Unit) {
  b.raiding = true;
  const rep: import("./types").RaidReport = { loc: b.loc, power: b.owner as PowerId, unitId: b.id, shotDown: false, damage: 0, capacity: 0, max: facilityMax(s, b.loc) };
  // RULE-AA-FIRE applies to raids too (default ruling, #270): one gun fires, a fixed one before a mobile one, one die at
  // each raiding bomber; a mobile gun fires at most its dice cap in all at this territory's raiders.
  const gun = bestGun(hostileAt(s, b.loc, team(s)));
  const fired = (s.raidLog ?? []).filter((r) => r.loc === b.loc && r.aaRoll !== undefined).length;
  if (gun && (gun.type !== "mobile_aa_gun" || fired < MOBILE_FLAK_DICE)) {
    const owner = gun.owner as PowerId;
    const radar = has(s, owner, "radar");
    if (radar) revealTech(s, owner, "radar", "anti-air guns fired with radar", b.loc);
    rep.aaNeed = flakNeed(s, gun); rep.aaRoll = roll(s);
    if (rep.aaRoll <= rep.aaNeed) {
      rep.shotDown = true; rep.capacity = hubCapacity(s, b.loc);
      removeUnit(s, b.id);
      (s.raidLog ??= []).push(rep);
      note(s, "raid", `Bomber shot down by anti-air (rolled ${rep.aaRoll}, needed ${rep.aaNeed} or less) raiding ${nm(rep.loc)}.`, { loc: rep.loc });
      s.log.push("The raiding bomber is shot down.");
      return;
    }
  }
  const d6 = roll(s, RULE_NUMBERS.raidDie);
  const fac = (s.facilities ??= facilityMap(s))[b.loc]!;
  const room = Math.max(0, rep.max * RULE_NUMBERS.facilityDamageCapMultiple - fac.damage);
  rep.dice = d6; rep.damage = Math.min(d6, room);
  fac.damage += rep.damage;
  rep.capacity = hubCapacity(s, b.loc);
  (s.raidLog ??= []).push(rep);
  note(s, "raid", `Bombing raid on the facility at ${nm(rep.loc)}${rep.aaRoll !== undefined ? ` (anti-air missed, rolled ${rep.aaRoll})` : ""}: ${rep.damage} damage (capacity now ${rep.capacity} of ${rep.max}).`, { loc: rep.loc });
  s.log.push(`Bomber raids ${nm(rep.loc)}: ${rep.damage} facility damage.`);
}

function doUkShip(s: GameState, id: string, to: string) {
  if (!abilities(s) || s.active !== "B") fail("Only the UK has imperial shipping");
  if (s.phase !== "noncombat") fail("Use imperial shipping in the support move");
  if (s.ukSeaUsed) fail("Already used this turn");
  const u = unitById(s, id);
  if (!u || u.owner !== "B" || def(u.type).dom !== "land" || u.loadedOn) fail("Pick a UK land unit");
  if (def(u!.type).move === 0) fail("An AA gun never moves, so imperial shipping can't carry it");
  if (u!.fought) fail("That unit took part in a battle this turn, so it can't be shipped in the support moves"); // R042-15
  if (u!.attackMoved) fail("That unit moved in the attack moves, so it can't be shipped in the support moves"); // ruling 9
  const from = u!.loc;
  if (isSea(to) || s.owners[to] !== "B" || s.owners[from] !== "B") fail("Both regions must be UK-owned");
  if (!regionCoast(from).length || !regionCoast(to).length) fail("Both regions must be coastal");
  if (hostileAt(s, to, "Allies").length) fail("Enemy units block that region");
  u!.loc = to; u!.moves = 0; s.ukSeaUsed = true;
}

/** After a fight action, a bot-controlled defender dives its subs when losing (shared by web and iOS). */
export function botDefenderDive(game: GameState, a: Action, isBot: (p: PowerId) => boolean): GameState {
  if (a.type !== "fight" || !pendingBattles(game).includes(a.loc) || !defenderShouldDive(game, a.loc)) return game;
  const owner = submergeable(game, a.loc, "defender")[0]!.owner as PowerId;
  return isBot(owner) ? apply(game, { type: "submerge", loc: a.loc, side: "defender" }) : game;
}
export { pendingBattles, reachable };
export function currentBattleLocs(s: GameState) { return pendingBattles(s); }
void landNeighbors; void coastRegions; void unitTeam;

export interface SimResult {
  trials: number; win: number; lose: number; draw: number; rounds: number;
  /** Share of trials (already inside `lose` or `draw`) where the attackers were left unable to hurt the defenders and
   *  fell back, e.g. aircraft facing only submarines with no destroyer. They lose nothing more; nothing is won. */
  stalled: number;
  /** Things the odds can't show on their own, worded for the player (web, iOS and Android show each as a line). */
  notes: string[];
  attStart: Partial<Record<UnitType, number>>; defStart: Partial<Record<UnitType, number>>;
  attSurv: Partial<Record<UnitType, number>>; defSurv: Partial<Record<UnitType, number>>;
  attLossCost: number; defLossCost: number;
  /** Ships that would shell the coast before round one, and the average defenders they destroy. */
  bombard: { ships: Partial<Record<UnitType, number>>; kills: number };
}
/** Monte-Carlo the battle at `loc` with the units currently there (the attacker is the active power). */
/**
 * The coasts cruisers and battleships could shell once they sail to sea zone `zone` (empty when that move isn't a shell
 * ship's move into a quiet zone). The apps order the one coast at once, or offer the choice of several (#241).
 */
export function shellCoastsAfter(s: GameState, shipIds: string[], zone: string): string[] {
  if (s.phase !== "combat_move" || !isSea(zone) || !shipIds.length) return [];
  if (!shipIds.every((id) => { const u = unitById(s, id); return !!u && isShellShip(u); })) return [];
  let g: GameState;
  try { g = apply(s, { type: "move", unitIds: shipIds, to: zone }); } catch { return []; }
  return shellCoasts(g, shipIds.map((id) => unitById(g, id)!));
}

export function simulateBattle(prev: GameState, loc: string, trials = 200, policy?: Partial<GameState["policy"]>): SimResult {
  // A battle only writes the war's records (diary, log, report), never reads them: each trial clones the war without
  // them. Cloning is most of a forecast's cost, and on iOS JavaScriptCore has no native structuredClone (#244).
  const base = structuredClone({ ...prev, diary: [], log: [], history: [], chat: [], lastReport: undefined }) as GameState;
  base.phase = "combat";
  // RULE-RESEARCH: the forecast is the attacker's, so it counts only the enemy breakthroughs the attacker has seen in use
  base.tech = viewTech(prev, prev.active).tech;
  // troops with a declared landing here are counted as landed (the forecast assumes their sea battle is won)
  if (!isSea(loc)) for (const u of base.units) if (u.landPlan === loc) {
    const from = u.loc;
    delete u.landPlan; delete u.loadedOn; u.loc = loc; u.unloaded = true;
    base.battles[loc] ??= { round: 0, done: false, amphibFrom: from };
  }
  // R045-01: in attack moves, the odds for a stand-off zone are the odds of engaging it
  if (prev.phase === "combat_move" && isSea(loc) && !prev.engaged?.includes(loc) && !pendingBattles(prev).includes(loc) && !engageBlock(prev, loc)) base.engaged = [...(base.engaged ?? []), loc];
  if (policy) base.policy = { ...base.policy, ...policy };
  // A battle already under way carries on from where it stands: its anti-air volleys, bombardment and first-round
  // bonuses (German tanks) are spent, so the forecast must not fire them again.
  const going = !!prev.battles[loc]?.round && !prev.battles[loc]?.done;
  const round0 = going ? prev.battles[loc]!.round : 0;
  const amphibFrom = prev.battles[loc]?.amphibFrom ?? base.battles[loc]?.amphibFrom;
  const r: SimResult = { trials, win: 0, lose: 0, draw: 0, stalled: 0, notes: [], rounds: 0, attStart: {}, defStart: {}, attSurv: {}, defSurv: {}, attLossCost: 0, defLossCost: 0, bombard: { ships: {}, kills: 0 } };
  for (const sh of bombardShips(base, loc)) r.bombard.ships[sh.type] = (r.bombard.ships[sh.type] ?? 0) + 1;
  const sides0 = battleSides(base, loc);
  const cost = (us: Unit[]) => us.reduce((a, u) => a + def(u.type).cost, 0);
  for (const u of sides0.atk) r.attStart[u.type] = (r.attStart[u.type] ?? 0) + 1;
  for (const u of sides0.dfn) r.defStart[u.type] = (r.defStart[u.type] ?? 0) + 1;
  const aCost = cost(sides0.atk), dCost = cost(sides0.dfn);
  // There must be a battle to forecast: runBattle refuses otherwise, and every trial would fail alike. Say so rather
  // than report 0% win, 0% loss and 0% draw as if it were odds (callers show "odds unavailable").
  if (!pendingBattles(base).includes(loc)) fail("No battle to forecast there");
  for (let i = 0; i < trials; i++) {
    const g = structuredClone(base) as GameState;
    g.rng = (prev.rng + 104729 * (i + 1)) >>> 0;
    if (!going) g.battles[loc] = { round: 0, done: false, amphibFrom };
    runBattle(g, loc, true);
    const out = g.lastReport?.outcome;
    if (out === "attacker_won") r.win++; else if (out === "defender_won") r.lose++; else r.draw++;
    // attackers that could not hurt what was left fell back: the engine scores that as a repulse, shown apart here
    if (g.lastReport?.lines.includes(STALL_LINE)) r.stalled++;
    r.rounds += (g.lastReport?.rounds ?? 0) - round0;
    if (!going) r.bombard.kills += (g.lastReport?.history?.[0]?.pre.find((e) => e.kind === "bombard")?.casualties.filter((c) => c.fate === "destroyed").length ?? 0) / trials;
    const end = battleSides(g, loc);
    // units may have retreated; count only those still in the fight location
    for (const u of end.atk) r.attSurv[u.type] = (r.attSurv[u.type] ?? 0) + 1 / trials;
    for (const u of end.dfn) r.defSurv[u.type] = (r.defSurv[u.type] ?? 0) + 1 / trials;
    // a unit that fell back (or dived) is not lost: count only the ones destroyed
    const alive = new Set(g.units.map((u) => u.id));
    r.attLossCost += (aCost - cost(sides0.atk.filter((u) => alive.has(u.id)))) / trials;
    r.defLossCost += (dCost - cost(sides0.dfn.filter((u) => alive.has(u.id)))) / trials;
  }
  r.rounds /= trials; r.win /= trials; r.lose /= trials; r.draw /= trials; r.stalled /= trials;
  r.notes = simNotes(base, loc, r);
  return r;
}
/** The forecast's notes: a battle that can't finish, and a shell ship counted here that may fire at another landing. */
function simNotes(base: GameState, loc: string, r: SimResult): string[] {
  const out: string[] = [];
  if (r.stalled > 0) {
    const why = "(aircraft can't find submarines without a destroyer, and submarines can't hit aircraft)";
    out.push(r.stalled > 0.995
      ? `Stalemate: the attackers can't hurt these defenders ${why}, so they fall back after the first round. Counted as the attack failing; they lose nothing more.`
      : `In ${Math.max(1, Math.round(r.stalled * 100))}% of battles the attackers are left unable to hurt what's left ${why} and fall back. Counted as the attack failing.`);
  }
  // RULE-BOMBARDMENT: a ship beside two landings shells only one. Until it is told which, each forecast counts it.
  for (const sh of bombardShips(base, loc)) {
    const o = bombardOptions(base, sh), pick = base.bombardPick?.[sh.id];
    if (o.length > 1 && !(pick && o.includes(pick))) out.push(`Your ${sh.type} in ${nm(sh.loc)} could shell ${o.map(nm).join(" or ")}, but it shells only one. These odds count its shot here: choose its coast to see the true odds.`);
  }
  return out;
}

// The map's move targets ask the move action itself when a carrier promise is at stake (R042-16, query.ts keepPromises).
setMoveCheck((s, ids, to) => { try { apply(s, { type: "move", unitIds: ids, to }); return true; } catch { return false; } });
