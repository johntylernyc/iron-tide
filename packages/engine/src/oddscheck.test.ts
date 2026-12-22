// Does the attack forecast (simulateBattle) match what the real engine does? Each scenario builds a battle with real
// move actions, then compares the forecast with the outcome of the real fight action replayed from many rng seeds.
// The full table: ODDS_TABLE=1 npx vitest run --root packages/engine oddscheck
import { describe, expect, it } from "vitest";
import { RULES, apply, newGame, simulateBattle, pendingBattles, walkNeighbors, regionCoast, coastRegions, isSea, botAction, botDefenderDive, neutralOddsNote, retreatOptions, submergeable, battleSides, seaNeighbors } from "./index";
import { battleStatus } from "./combat";
import type { Action, GameState, PowerId, Unit, UnitType } from "./types";

const put = (s: GameState, type: UnitType, owner: PowerId | "N", loc: string, extra: Partial<Unit> = {}): Unit => {
  const u: Unit = { id: `t${s.nextId++}`, type, owner, loc, dmg: 0, moves: def0(type), from: loc, ...extra };
  u.m0 = u.moves;
  s.units.push(u);
  return u;
};
const def0 = (t: UnitType) => RULES.units[t]!.move;
const many = (s: GameState, n: number, type: UnitType, owner: PowerId | "N", loc: string, extra: Partial<Unit> = {}) => Array.from({ length: n }, () => put(s, type, owner, loc, extra));
const ids = (us: Unit[]) => us.map((u) => u.id);

function blank(active: PowerId, round = 1): GameState {
  const s = newGame(1, { research: false });
  s.units = []; s.active = active; s.phase = "combat_move"; s.round = round; s.battles = {};
  return s;
}
/** A land region owned by `def` with a land neighbour we hand to the attacker. */
function front(s: GameState, att: PowerId, dfn: PowerId | "N", want?: string): { loc: string; from: string } {
  const locs = want ? [want] : Object.keys(RULES.regions).filter((id) => RULES.regions[id]!.owner === dfn && !RULES.regions[id]!.closed);
  for (const loc of locs) {
    const from = walkNeighbors(s, loc).find((n) => RULES.regions[n]!.owner !== "N" || want);
    if (!from) continue;
    s.owners[loc] = dfn; s.owners[from] = att;
    return { loc, from };
  }
  throw new Error("no front");
}

type Outcome = { win: number; draw: number; lose: number; attLoss?: number };
/** The real thing: end attack moves, then the fight action (all rounds), from `n` different seeds. */
export function truth(moved: GameState, loc: string, n: number): Outcome {
  const o = { win: 0, draw: 0, lose: 0, attLoss: 0 };
  for (let i = 0; i < n; i++) {
    let g = structuredClone(moved);
    g.rng = (Math.imul(i + 1, 2654435761) ^ 0x9e3779b9) >>> 0;
    if (g.phase === "combat_move") g = apply(g, { type: "endPhase" });
    if (!pendingBattles(g).includes(loc)) { o.draw++; continue; }
    const atk0 = battleSides(g, loc).atk;
    g = apply(g, { type: "fight", loc, mode: "all" } as Action);
    const alive = new Set(g.units.map((u) => u.id));
    o.attLoss += atk0.filter((u) => !alive.has(u.id)).reduce((a, u) => a + RULES.units[u.type]!.cost, 0);
    const out = g.lastReport!.outcome;
    if (out === "attacker_won") o.win++; else if (out === "defender_won") o.lose++; else o.draw++;
  }
  return { win: o.win / n, draw: o.draw / n, lose: o.lose / n, attLoss: o.attLoss / n };
}
/** As the bots really fight: one round at a time, retreating when the quick odds turn bad, defenders diving subs. */
export function truthBot(moved: GameState, loc: string, n: number): Outcome & { retreat: number } {
  const o = { win: 0, draw: 0, lose: 0, retreat: 0 };
  for (let i = 0; i < n; i++) {
    let g = structuredClone(moved);
    g.rng = (Math.imul(i + 1, 2654435761) ^ 0x9e3779b9) >>> 0;
    if (g.phase === "combat_move") g = apply(g, { type: "endPhase" });
    let out: string | undefined, k = 0;
    while (g.phase === "combat" && pendingBattles(g).includes(loc) && k++ < 100) {
      const a = botAction(g);
      if (a.type !== "fight" && a.type !== "retreat" && a.type !== "bombardTarget") break;
      g = apply(g, a);
      if (a.type === "fight") g = botDefenderDive(g, a, () => true);
      out = g.lastReport?.outcome;
    }
    if (out === "attacker_won") o.win++; else if (out === "defender_won") o.lose++; else if (out === "retreated") { o.lose++; o.retreat++; } else o.draw++;
  }
  return { win: o.win / n, draw: o.draw / n, lose: o.lose / n, retreat: o.retreat / n };
}
const mv = (s: GameState, us: Unit[], to: string) => apply(s, { type: "move", unitIds: ids(us), to } as Action);

/** A sea zone with a coast, and no Arctic sea (round 4 is winter, when they freeze). */
const openZone = () => RULES.seaZones.find((z) => coastRegions(z).length > 0 && !/arctic|barents|siberian|kara/i.test(z))!;
/** Fight round one of `loc` from successive seeds until `ok` holds and the battle goes on (the state must be in combat). */
function firstRound(g: GameState, loc: string, ok: (x: GameState) => boolean): GameState {
  for (let seed = 1; seed < 500; seed++) {
    const x = apply({ ...g, rng: seed }, { type: "fight", loc, mode: "round" } as Action);
    if (pendingBattles(x).includes(loc) && battleStatus(x, loc) === "ongoing" && ok(x)) return x;
  }
  throw new Error("no seed gives that first round");
}
/** A German coast beside a sea zone. */
function gCoast(s: GameState) {
  const zone = RULES.seaZones.find((z) => coastRegions(z).some((r) => RULES.regions[r]!.owner === "G" && !RULES.regions[r]!.closed))!;
  const shore = coastRegions(zone).find((r) => RULES.regions[r]!.owner === "G")!;
  s.owners[shore] = "G";
  return { zone, shore };
}
/** Two German-held coasts on one zone, each with a US landing of 2 infantry, and 2 US battleships in the zone. */
function twoCoasts() {
  const s = blank("A");
  const zone = RULES.seaZones.find((z) => coastRegions(z).filter((r) => RULES.regions[r]!.owner !== "N" && !RULES.regions[r]!.closed).length >= 2)!;
  const [c1, c2] = coastRegions(zone).filter((r) => RULES.regions[r]!.owner !== "N" && !RULES.regions[r]!.closed) as [string, string];
  s.owners[c1] = "G"; s.owners[c2] = "G";
  const t1 = put(s, "transport", "A", zone), t2 = put(s, "transport", "A", zone);
  const l1 = [put(s, "infantry", "A", zone, { loadedOn: t1.id, moves: 1 }), put(s, "infantry", "A", zone, { loadedOn: t1.id, moves: 1 })];
  const l2 = [put(s, "infantry", "A", zone, { loadedOn: t2.id, moves: 1 }), put(s, "infantry", "A", zone, { loadedOn: t2.id, moves: 1 })];
  const bbs = many(s, 2, "battleship", "A", zone);
  many(s, 3, "infantry", "G", c1); many(s, 3, "infantry", "G", c2);
  let g = mv(s, l1, c1); g = mv(g, l2, c2);
  return { g, c1, c2, bbs, zone };
}

/** Each scenario returns the state the forecast is asked about, the battle, and (optionally) a different state to fight. */
type Scene = { name: string; shown: GameState; loc: string; fought?: GameState };
export const SCENES: Record<string, () => Scene> = {
  bigLand: () => {
    const s = blank("G");
    const { loc, from } = front(s, "G", "R");
    const atk = [...many(s, 10, "infantry", "G", from), ...many(s, 4, "artillery", "G", from), ...many(s, 4, "tank", "G", from)];
    many(s, 12, "infantry", "R", loc); many(s, 3, "artillery", "R", loc); many(s, 3, "tank", "R", loc);
    return { name: "big land battle (18 v 18)", shown: mv(s, atk, loc), loc };
  },
  japanTanks: () => {
    const s = blank("J");
    const { loc, from } = front(s, "J", "B");
    const atk = many(s, 17, "tank", "J", from);
    many(s, 15, "infantry", "B", loc); many(s, 5, "artillery", "B", loc); many(s, 2, "tank", "B", loc); put(s, "aa_gun", "B", loc);
    return { name: "17 tanks v 23 (India-like)", shown: mv(s, atk, loc), loc };
  },
  winter: () => {
    const s = blank("G", 4);
    const { loc, from } = front(s, "G", "R");
    const atk = [...many(s, 8, "infantry", "G", from), ...many(s, 3, "artillery", "G", from), ...many(s, 3, "tank", "G", from)];
    many(s, 11, "infantry", "R", loc); many(s, 2, "tank", "R", loc);
    return { name: "Russian Winter (14 v 13)", shown: mv(s, atk, loc), loc };
  },
  aaBombers: () => {
    const s = blank("G");
    const { loc, from } = front(s, "G", "B");
    const atk = [...many(s, 4, "bomber", "G", from), ...many(s, 2, "fighter", "G", from), ...many(s, 2, "infantry", "G", from)];
    many(s, 7, "infantry", "B", loc); put(s, "aa_gun", "B", loc);
    return { name: "AA v 4 bombers + 2 fighters + 3 inf", shown: mv(s, atk, loc), loc };
  },
  mobileFlak: () => {
    const s = blank("G");
    const { loc, from } = front(s, "G", "B");
    const atk = [...many(s, 6, "infantry", "G", from), ...many(s, 2, "tank", "G", from), put(s, "mobile_aa_gun", "G", from)];
    many(s, 4, "infantry", "B", loc); many(s, 3, "fighter", "B", loc);
    return { name: "mobile AA v defending fighters", shown: mv(s, atk, loc), loc };
  },
  amphib: () => {
    const s = blank("A");
    const zone = RULES.seaZones.find((z) => coastRegions(z).some((r) => RULES.regions[r]!.owner === "G" && !RULES.regions[r]!.closed))!;
    const shore = coastRegions(zone).find((r) => RULES.regions[r]!.owner === "G")!;
    s.owners[shore] = "G";
    const trs = many(s, 3, "transport", "A", zone, { from: zone });
    const cargo: Unit[] = [];
    for (const t of trs) { cargo.push(put(s, "infantry", "A", zone, { loadedOn: t.id, moves: 1 }), put(s, "tank", "A", zone, { loadedOn: t.id, moves: 1 })); }
    const ships = [...many(s, 2, "battleship", "A", zone), ...many(s, 2, "cruiser", "A", zone)];
    many(s, 9, "infantry", "G", shore); many(s, 2, "artillery", "G", shore);
    let g = mv(s, cargo, shore);
    g = mv(g, ships, shore); // shell ships name the coast
    return { name: "amphibious 6 ashore + 4 shell ships v 6", shown: g, loc: shore };
  },
  amphibCap: () => {
    const s = blank("A");
    const zone = RULES.seaZones.find((z) => coastRegions(z).some((r) => RULES.regions[r]!.owner === "G" && !RULES.regions[r]!.closed))!;
    const shore = coastRegions(zone).find((r) => RULES.regions[r]!.owner === "G")!;
    s.owners[shore] = "G";
    const t = put(s, "transport", "A", zone);
    const t2 = put(s, "transport", "A", zone);
    const cargo = [put(s, "infantry", "A", zone, { loadedOn: t.id, moves: 1 }), put(s, "infantry", "A", zone, { loadedOn: t.id, moves: 1 }), put(s, "tank", "A", zone, { loadedOn: t2.id, moves: 1 })];
    const ships = many(s, 4, "battleship", "A", zone);
    many(s, 6, "infantry", "G", shore);
    let g = mv(s, cargo, shore);
    g = mv(g, ships, shore);
    return { name: "1 landing + 4 battleships v 3 (hit cap)", shown: g, loc: shore };
  },
  neutral: () => {
    const s = blank("B");
    const { loc, from } = front(s, "B", "N", "iranian_plateau");
    many(s, 3, "infantry", "N", loc);
    for (const n of walkNeighbors(s, loc)) if (RULES.regions[n]!.owner === "N") { s.owners[n] = "N"; many(s, 2, "infantry", "N", n); }
    const atk = [...many(s, 3, "infantry", "B", from), ...many(s, 1, "tank", "B", from)];
    return { name: "neutral Iran, 4 v 3", shown: mv(s, atk, loc), loc };
  },
  neutralPair: () => {
    // two neighbouring neutrals attacked in one turn: the second attack makes the first target reinforce
    const s = blank("B");
    const a = "iranian_plateau";
    const b = walkNeighbors(s, a).find((n) => RULES.regions[n]!.owner === "N")!;
    const fa = walkNeighbors(s, a).find((n) => RULES.regions[n]!.owner !== "N")!;
    const fb = walkNeighbors(s, b).find((n) => RULES.regions[n]!.owner !== "N" && n !== a)!;
    s.owners[fa] = "B"; s.owners[fb] = "B";
    many(s, 2, "infantry", "N", a); many(s, 2, "infantry", "N", b);
    const atkA = [...many(s, 3, "infantry", "B", fa), put(s, "tank", "B", fa)];
    const atkB = many(s, 6, "infantry", "B", fb);
    const shown = mv(s, atkA, a);
    return { name: "neutral A shown, then neighbour B attacked", shown, loc: a, fought: mv(shown, atkB, b) };
  },
  airSub: () => {
    const s = blank("B");
    const zone = RULES.seaZones.find((z) => coastRegions(z).length > 0)!;
    const base = coastRegions(zone)[0]!; s.owners[base] = "B";
    put(s, "submarine", "G", zone);
    const atk = many(s, 2, "fighter", "B", base);
    return { name: "2 fighters v lone sub, no destroyer", shown: mv(s, atk, zone), loc: zone };
  },
  airSubDD: () => {
    const s = blank("B");
    const zone = RULES.seaZones.find((z) => coastRegions(z).length > 0)!;
    const base = coastRegions(zone)[0]!; s.owners[base] = "B";
    many(s, 2, "submarine", "G", zone);
    const atk = [...many(s, 2, "fighter", "B", base), put(s, "destroyer", "B", zone, { from: "elsewhere" })];
    const g = mv(s, atk.slice(0, 2), zone);
    return { name: "2 fighters + destroyer v 2 subs", shown: g, loc: zone };
  },
  seaCarrier: () => {
    const s = blank("A");
    const zone = RULES.seaZones.find((z) => coastRegions(z).length > 0)!;
    const c = put(s, "carrier", "J", zone);
    put(s, "fighter", "J", zone, { loadedOn: c.id }); put(s, "fighter", "J", zone, { loadedOn: c.id });
    many(s, 2, "destroyer", "J", zone); put(s, "submarine", "J", zone);
    const atk = [...many(s, 2, "battleship", "A", zone, { from: "elsewhere" }), ...many(s, 2, "destroyer", "A", zone, { from: "elsewhere" }), put(s, "cruiser", "A", zone, { from: "elsewhere" })];
    void atk;
    return { name: "fleet v carrier with 2 fighters + escorts", shown: s, loc: zone };
  },
  midBattle: () => {
    // a battle already one round in: AA has fired and the German first-round tank bonus is spent
    const s = blank("G");
    const { loc, from } = front(s, "G", "B");
    const atk = [...many(s, 4, "tank", "G", from), ...many(s, 3, "bomber", "G", from), ...many(s, 4, "infantry", "G", from)];
    s.owners[from] = "G";
    many(s, 12, "infantry", "B", loc); put(s, "aa_gun", "B", loc);
    let g = mv(s, atk, loc);
    g = apply(g, { type: "endPhase" });
    g.rng = 7;
    g = apply(g, { type: "fight", loc, mode: "round" } as Action);
    return { name: "battle after round 1 (AA, blitz spent)", shown: g, loc };
  },
  preMove: () => {
    // asked before the move is made (the web attack card falls back to this when its hypothetical move fails)
    const s = blank("G");
    const { loc, from } = front(s, "G", "R");
    const atk = [...many(s, 6, "infantry", "G", from), ...many(s, 2, "tank", "G", from)];
    many(s, 5, "infantry", "R", loc);
    return { name: "forecast asked before the move", shown: s, loc, fought: mv(s, atk, loc) };
  },
  midBlitz: () => {
    // German tanks from German soil attack at 7 in the first round only
    const s = blank("G");
    const { loc, from } = front(s, "G", "R");
    const atk = many(s, 6, "tank", "G", from);
    many(s, 12, "infantry", "R", loc);
    let g = mv(s, atk, loc);
    g = apply(g, { type: "endPhase" });
    g.rng = 11;
    g = apply(g, { type: "fight", loc, mode: "round" } as Action);
    return { name: "German tanks after round 1 (blitz spent)", shown: g, loc };
  },
  shipTwoNoPick: () => {
    // two battleships beside two landings, no coast picked yet: each forecast counts them (and says so in a note),
    // but they shell only one. The real fight needs the pick first; here both went to the first coast.
    const { g, c1, c2, bbs } = twoCoasts();
    let f = apply(g, { type: "endPhase" });
    for (const b of bbs) f = apply(f, { type: "bombardTarget", shipId: b.id, loc: c1 } as Action);
    f = apply(f, { type: "fight", loc: c1, mode: "all" } as Action);
    return { name: "2 battleships beside two landings, no pick (noted)", shown: g, loc: c2, fought: f };
  },
  shipTwoCoasts: () => {
    // both battleships shelled the first landing: the second landing's forecast counts no shells
    const { g, c1, c2, bbs } = twoCoasts();
    let f = apply(g, { type: "endPhase" });
    for (const b of bbs) f = apply(f, { type: "bombardTarget", shipId: b.id, loc: c1 } as Action);
    f = apply(f, { type: "fight", loc: c1, mode: "all" } as Action);
    return { name: "2nd landing after both battleships shelled the 1st", shown: f, loc: c2 };
  },
  shipTwoPicked: () => {
    // both ships told to shell the first coast, before any fight: the second coast's forecast counts neither
    const { g, c1, c2, bbs } = twoCoasts();
    let f = g;
    for (const b of bbs) f = apply(f, { type: "bombardTarget", shipId: b.id, loc: c1 } as Action);
    return { name: "2nd landing, both battleships picked for the 1st", shown: f, loc: c2 };
  },
  amphibCap1: () => {
    // bombardment cap (#266): one infantry ashore, so four shell ships kill at most one defender
    const s = blank("A");
    const { zone, shore } = gCoast(s);
    const t = put(s, "transport", "A", zone);
    const cargo = [put(s, "infantry", "A", zone, { loadedOn: t.id, moves: 1 })];
    const ships = [...many(s, 2, "battleship", "A", zone), ...many(s, 2, "cruiser", "A", zone)];
    many(s, 3, "infantry", "G", shore);
    let g = mv(s, cargo, shore);
    g = mv(g, ships, shore);
    return { name: "1 infantry ashore + 4 shell ships v 3 (cap 1)", shown: g, loc: shore };
  },
  sonarOwn: () => {
    // sonar: the attacker's own destroyers hunt subs one higher (the attacker knows its own breakthroughs)
    const s = blank("A");
    s.tech.A = ["sonar"];
    const zone = openZone();
    many(s, 3, "submarine", "J", zone); put(s, "destroyer", "J", zone);
    many(s, 3, "destroyer", "A", zone, { from: "elsewhere" });
    return { name: "3 destroyers with sonar v 3 subs + destroyer", shown: s, loc: zone };
  },
  sonarSeen: () => {
    // the defender's sonar, already seen in use: the forecast counts it
    const s = blank("A");
    s.tech.J = ["sonar"]; s.revealed = { J: ["sonar"] };
    const zone = openZone();
    many(s, 3, "destroyer", "J", zone);
    many(s, 3, "submarine", "A", zone, { from: "elsewhere" }); put(s, "destroyer", "A", zone, { from: "elsewhere" });
    return { name: "3 subs + destroyer v 3 destroyers, known sonar", shown: s, loc: zone };
  },
  japanAir: () => {
    // R042-08: Japanese fighters attack one higher at sea
    const s = blank("J");
    const zone = openZone();
    many(s, 2, "destroyer", "A", zone); put(s, "cruiser", "A", zone);
    many(s, 4, "fighter", "J", zone, { from: "elsewhere" });
    return { name: "4 Japanese fighters v 2 destroyers + cruiser", shown: s, loc: zone };
  },
  subStrike: () => {
    // RULE-FIRST-STRIKE: subs fire first when the enemy has no destroyer
    const s = blank("G");
    const zone = openZone();
    many(s, 2, "cruiser", "B", zone); many(s, 2, "transport", "B", zone);
    many(s, 4, "submarine", "G", zone, { from: "elsewhere" });
    return { name: "4 subs v 2 cruisers + 2 transports (first strike)", shown: s, loc: zone };
  },
  subDived: () => {
    // a round in, the attacking subs dived: the cruisers fight on alone
    const s = blank("G");
    const zone = openZone();
    many(s, 2, "cruiser", "B", zone);
    many(s, 2, "submarine", "G", zone, { from: "elsewhere" }); many(s, 2, "cruiser", "G", zone, { from: "elsewhere" });
    let g = apply(s, { type: "endPhase" });
    g = firstRound(g, zone, (x) => submergeable(x, zone, "attacker").length > 0 && x.units.some((u) => u.loc === zone && u.owner === "G" && u.type === "cruiser"));
    g = apply(g, { type: "submerge", loc: zone, side: "attacker" } as Action);
    return { name: "after round 1 the attacking subs dived; cruisers fight on", shown: g, loc: zone };
  },
  allySitsOut: () => {
    // RULE-ALLIED-COMBAT: a UK fighter riding the US carrier doesn't fight or die; the US fighter on deck does (R042-17)
    const s = blank("A");
    const zone = openZone();
    const c = put(s, "carrier", "A", zone, { from: "elsewhere" });
    put(s, "fighter", "A", zone, { loadedOn: c.id, from: "elsewhere" }); put(s, "fighter", "B", zone, { loadedOn: c.id, from: "elsewhere" });
    put(s, "destroyer", "A", zone, { from: "elsewhere" });
    many(s, 2, "destroyer", "J", zone); put(s, "submarine", "J", zone);
    return { name: "US carrier, US + UK fighter on deck, destroyer v 2 destroyers + sub", shown: s, loc: zone };
  },
  deckFighters: () => {
    // R042-17: the attacker's fighters on its carrier's deck fight
    const s = blank("A");
    const zone = openZone();
    const c = put(s, "carrier", "A", zone, { from: "elsewhere" });
    put(s, "fighter", "A", zone, { loadedOn: c.id, from: "elsewhere" }); put(s, "fighter", "A", zone, { loadedOn: c.id, from: "elsewhere" });
    many(s, 2, "cruiser", "J", zone); put(s, "destroyer", "J", zone);
    return { name: "carrier + 2 deck fighters v 2 cruisers + destroyer", shown: s, loc: zone };
  },
  subsVsAir: () => {
    // stalemate: subs can't hit aircraft, and aircraft can't find subs without a destroyer
    const s = blank("G");
    const zone = openZone();
    many(s, 2, "fighter", "R", zone);
    many(s, 2, "submarine", "G", zone, { from: "elsewhere" });
    return { name: "2 subs v 2 fighters adrift (stalemate)", shown: s, loc: zone };
  },
  stallSome: () => {
    // a stalemate in some battles only: once the destroyer sinks, the fighters can't find the subs
    const s = blank("B");
    const zone = openZone();
    many(s, 2, "submarine", "G", zone);
    const base = coastRegions(zone)[0]!; s.owners[base] = "B";
    const f = many(s, 2, "fighter", "B", base);
    put(s, "destroyer", "B", zone, { from: "elsewhere" });
    return { name: "2 fighters + destroyer v 2 subs (stalls if the destroyer sinks)", shown: mv(s, f, zone), loc: zone };
  },
  seaRetreatOpen: () => {
    // a round in, with a sea zone to fall back to: the forecast fights on, as "fight all" does
    const s = blank("B");
    const zone = openZone();
    const from = seaNeighbors(zone).find((z) => isSea(z))!;
    many(s, 2, "cruiser", "G", zone); put(s, "destroyer", "G", zone);
    const atk = [...many(s, 2, "destroyer", "B", from), put(s, "cruiser", "B", from)];
    let g = apply(mv(s, atk, zone), { type: "endPhase" });
    g = firstRound(g, zone, (x) => retreatOptions(x, zone).length > 0);
    return { name: "sea battle after round 1, retreat open", shown: g, loc: zone };
  },
  landRetreatOpen: () => {
    // a land battle a round in (AA spent), its fighters with a safe landing: it may retreat; the forecast fights on
    const s = blank("G");
    const { loc, from } = front(s, "G", "R");
    const atk = [...many(s, 5, "infantry", "G", from), ...many(s, 2, "fighter", "G", from), put(s, "artillery", "G", from)];
    many(s, 6, "infantry", "R", loc); put(s, "aa_gun", "R", loc);
    let g = apply(mv(s, atk, loc), { type: "endPhase" });
    g = firstRound(g, loc, (x) => retreatOptions(x, loc).length > 0);
    return { name: "land battle after round 1 (AA spent), retreat open", shown: g, loc };
  },
  winterMid: () => {
    // Russian Winter, a round in
    const s = blank("G", 4);
    const { loc, from } = front(s, "G", "R");
    const atk = [...many(s, 8, "infantry", "G", from), ...many(s, 3, "artillery", "G", from), ...many(s, 4, "tank", "G", from)];
    many(s, 10, "infantry", "R", loc); many(s, 2, "tank", "R", loc);
    let g = apply(mv(s, atk, loc), { type: "endPhase" });
    g = firstRound(g, loc, () => true);
    return { name: "Russian Winter after round 1 (blitz spent)", shown: g, loc };
  },
  neutralFirst: () => {
    // the neighbour attacked first: Iran gains 1 infantry before it is attacked, and the forecast counts it
    const { before, a, b, atkA, atkB } = neutralTwo();
    return { name: "neutral Iran after its neutral neighbour was attacked", shown: mv(mv(before, atkB, b), atkA, a), loc: a };
  },
};
/** Iran and a neutral neighbour, 2 infantry each, with UK armies beside each. */
function neutralTwo() {
  const s = blank("B");
  const a = "iranian_plateau";
  const b = walkNeighbors(s, a).find((n) => RULES.regions[n]!.owner === "N")!;
  const fa = walkNeighbors(s, a).find((n) => RULES.regions[n]!.owner !== "N")!;
  const fb = walkNeighbors(s, b).find((n) => RULES.regions[n]!.owner !== "N" && n !== a)!;
  s.owners[fa] = "B"; s.owners[fb] = "B";
  for (const n of [a, b]) for (const m of walkNeighbors(s, n)) if (RULES.regions[m]!.owner === "N") s.owners[m] = "N";
  many(s, 2, "infantry", "N", a); many(s, 2, "infantry", "N", b);
  const atkA = [...many(s, 2, "infantry", "B", fa), put(s, "tank", "B", fa)];
  const atkB = many(s, 6, "infantry", "B", fb);
  return { before: s, a, b, atkA, atkB };
}

const pp = (x: number) => `${(x * 100).toFixed(1)}`;
const env: Record<string, string | undefined> = (globalThis as any).process?.env ?? {};
describe.runIf(env.ODDS_TABLE)("forecast against the real engine (table)", () => {
  it("prints the table", () => {
    const N = Number(env.ODDS_N ?? 2000);
    const rows: string[] = ["| scenario | forecast win/draw/lose | truth (fight all) win/draw/lose | diff (win) | att. loss cr forecast / truth | bot-fought win/draw/lose (retreats) |", "|---|---|---|---|---|---|"];
    for (const [k, f] of Object.entries(SCENES)) {
      const sc = f();
      let fc;
      try { fc = simulateBattle(sc.shown, sc.loc, N); } catch (e) { rows.push(`| ${k}: ${sc.name} | refused: ${(e as Error).message} | | | | |`); continue; }
      const tr = truth(sc.fought ?? sc.shown, sc.loc, N);
      const tb = truthBot(sc.fought ?? sc.shown, sc.loc, Math.min(N, 1000));
      rows.push(`| ${k}: ${sc.name} | ${pp(fc.win)} / ${pp(fc.draw)} / ${pp(fc.lose)} | ${pp(tr.win)} / ${pp(tr.draw)} / ${pp(tr.lose)} | ${((fc.win - tr.win) * 100).toFixed(1)} | ${fc.attLossCost.toFixed(1)} / ${tr.attLoss!.toFixed(1)} | ${pp(tb.win)} / ${pp(tb.draw)} / ${pp(tb.lose)} (${pp(tb.retreat)}) |`);
    }
    console.log(rows.join("\n")); if (env.ODDS_OUT) (globalThis as any).process.getBuiltinModule("fs").writeFileSync(env.ODDS_OUT, rows.join("\n"));
  }, 600_000);
});
void isSea; void regionCoast;

/** One forecast trial, seeded as simulateBattle seeds its first trial, against the real fight action on that seed. */
function replay(shown: GameState, loc: string, seed: number) {
  const st = { ...structuredClone(shown), rng: seed };
  const fc = simulateBattle(st, loc, 1);
  let g = structuredClone(st); g.rng = (seed + 104729) >>> 0;
  if (g.phase === "combat_move") g = apply(g, { type: "endPhase" });
  g = apply(g, { type: "fight", loc, mode: "all" } as Action);
  const out = g.lastReport!.outcome;
  const real = { win: out === "attacker_won" ? 1 : 0, lose: out === "defender_won" ? 1 : 0 };
  const left = (side: "atk" | "dfn") => battleSides(g, loc)[side].length;
  return { fc: { win: fc.win, lose: fc.lose, atk: Object.values(fc.attSurv).reduce((a, b) => a + b!, 0) }, real: { ...real, atk: left("atk") }, dfnLeft: left("dfn") };
}

describe("the attack forecast replays the real battle", () => {
  for (const k of ["bigLand", "japanTanks", "winter", "aaBombers", "mobileFlak", "amphib", "amphibCap", "amphibCap1", "neutral", "neutralFirst", "airSub", "airSubDD", "seaCarrier", "midBattle", "midBlitz",
    "shipTwoCoasts", "shipTwoPicked", "sonarOwn", "sonarSeen", "japanAir", "subStrike", "subDived", "allySitsOut", "deckFighters", "subsVsAir", "stallSome", "seaRetreatOpen", "landRetreatOpen", "winterMid"]) {
    it(`${k}: each forecast trial ends as the real fight on the same dice`, () => {
      const sc = SCENES[k]!();
      for (let seed = 1; seed <= 40; seed++) {
        const { fc, real } = replay(sc.shown, sc.loc, seed);
        expect({ seed, win: fc.win, lose: fc.lose, atk: Math.round(fc.atk) }).toEqual({ seed, win: real.win, lose: real.lose, atk: real.atk });
      }
    });
  }
  // The same seeds as above prove the code paths agree; these check the whole distribution (fixed seeds, so not flaky).
  for (const k of ["bigLand", "winter", "aaBombers", "amphibCap1", "neutralFirst", "shipTwoCoasts", "shipTwoPicked", "sonarOwn", "sonarSeen", "japanAir", "subStrike", "subDived", "allySitsOut", "deckFighters", "stallSome", "seaRetreatOpen", "landRetreatOpen", "winterMid", "midBattle"]) {
    it(`${k}: the forecast's win, draw and loss match the real fight`, () => {
      const sc = SCENES[k]!();
      const fc = simulateBattle(sc.shown, sc.loc, 600), tr = truth(sc.fought ?? sc.shown, sc.loc, 600);
      expect(Math.abs(fc.win - tr.win)).toBeLessThan(0.07);
      expect(Math.abs(fc.lose - tr.lose)).toBeLessThan(0.07);
      expect(Math.abs(fc.draw - tr.draw)).toBeLessThan(0.05);
      expect(Math.abs(fc.attLossCost - tr.attLoss!)).toBeLessThan(Math.max(1.5, tr.attLoss! * 0.1));
    });
  }
  it("rules in the scenarios do what they say (so the checks above test them)", () => {
    const cap = SCENES.amphibCap1!(), c = simulateBattle(cap.shown, cap.loc, 200);
    expect(c.bombard.ships).toEqual({ battleship: 2, cruiser: 2 });
    expect(c.bombard.kills).toBeLessThanOrEqual(1);
    const ally = SCENES.allySitsOut!(), a = simulateBattle(ally.shown, ally.loc, 50);
    expect(a.attStart).toEqual({ carrier: 1, fighter: 1, destroyer: 1 }); // the UK fighter sits out
    const deck = SCENES.deckFighters!(), d = simulateBattle(deck.shown, deck.loc, 50);
    expect(d.attStart).toEqual({ carrier: 1, fighter: 2 });
    for (const k of ["seaRetreatOpen", "landRetreatOpen"]) { const sc = SCENES[k]!(); expect(retreatOptions(sc.shown, sc.loc).length).toBeGreaterThan(0); }
    const dive = SCENES.subDived!(), dv = simulateBattle(dive.shown, dive.loc, 50);
    expect(dv.attStart.submarine).toBeUndefined(); // the dived subs are out of it
    // Japan's fighter bonus and sonar move the odds: with them off the forecast is clearly worse
    const jp = SCENES.japanAir!();
    expect(simulateBattle(jp.shown, jp.loc, 600).win - simulateBattle({ ...jp.shown, toggles: { ...jp.shown.toggles, power_abilities: false } }, jp.loc, 600).win).toBeGreaterThan(0.05);
    const so = SCENES.sonarOwn!();
    expect(simulateBattle(so.shown, so.loc, 600).win - simulateBattle({ ...so.shown, tech: { ...so.shown.tech, A: [] } }, so.loc, 600).win).toBeGreaterThan(0.05);
  });
  it("the defender's sonar the attacker hasn't seen is left out of the forecast (RULE-RESEARCH)", () => {
    const sc = SCENES.sonarSeen!();
    const secret = { ...sc.shown, revealed: {} };
    const fc = simulateBattle(secret, sc.loc, 600), blind = truth({ ...secret, tech: { ...secret.tech, J: [] } }, sc.loc, 600);
    expect(Math.abs(fc.win - blind.win)).toBeLessThan(0.07);
    expect(simulateBattle(sc.shown, sc.loc, 600).win).toBeLessThan(fc.win - 0.03);
  });
  it("a ship that shelled the first landing is not counted at the second (bombard double count)", () => {
    const done = SCENES.shipTwoCoasts!(), picked = SCENES.shipTwoPicked!(), open = SCENES.shipTwoNoPick!();
    const d = simulateBattle(done.shown, done.loc, 300), p = simulateBattle(picked.shown, picked.loc, 300), o = simulateBattle(open.shown, open.loc, 300);
    expect(d.bombard).toEqual({ ships: {}, kills: 0 });
    expect(p.bombard).toEqual({ ships: {}, kills: 0 });
    expect(d.notes).toEqual([]); expect(p.notes).toEqual([]);
    // the shots go to the first landing instead
    const first = simulateBattle(picked.shown, Object.values(picked.shown.bombardPick!)[0]!, 100);
    expect(first.bombard.ships).toEqual({ battleship: 2 });
    // before any pick each forecast counts both ships, and says so
    expect(o.bombard.ships).toEqual({ battleship: 2 });
    expect(o.notes.filter((n) => /shells only one/.test(n))).toHaveLength(2);
    expect(o.win).toBeGreaterThan(d.win + 0.2);
  });
  it("a neutral's forecast warns while a neutral neighbour could still be attacked first, and the re-run counts the reinforcement", () => {
    const { before, a, b, atkA, atkB } = neutralTwo();
    const note = neutralOddsNote(before, a);
    expect(note).toMatch(new RegExp(RULES.regions[b]!.name));
    expect(note).toMatch(/adds 1 infantry here/);
    const early = simulateBattle(mv(before, atkA, a), a, 600);
    // the neighbour goes first: Iran reinforces, the warning is gone, and the forecast re-run counts the new infantry
    const after = mv(before, atkB, b);
    expect(neutralOddsNote(after, a)).toBeNull();
    const shown = mv(after, atkA, a), late = simulateBattle(shown, a, 600), real = truth(shown, a, 600);
    expect(late.defStart.infantry).toBe((early.defStart.infantry ?? 0) + 1);
    expect(Math.abs(late.win - real.win)).toBeLessThan(0.07);
    expect(early.win).toBeGreaterThan(late.win + 0.03);
    // Iran attacked first: attacking the neighbour afterwards does not reinforce it (R042-04), so its odds stand
    const pair = SCENES.neutralPair!(), first = simulateBattle(pair.shown, pair.loc, 600), real2 = truth(pair.fought!, pair.loc, 600);
    expect(Math.abs(first.win - real2.win)).toBeLessThan(0.07);
    expect(neutralOddsNote(pair.shown, pair.loc)).toBeNull();
    // with the penalty option off nothing reinforces: no warning
    expect(neutralOddsNote({ ...before, toggles: { ...before.toggles, neutral_penalty: false } }, a)).toBeNull();
  });
  it("a battle that can't finish says so in a note", () => {
    const all = simulateBattle(SCENES.subsVsAir!().shown, SCENES.subsVsAir!().loc, 100);
    expect(all.stalled).toBe(1);
    expect(all.notes.some((n) => /^Stalemate/.test(n))).toBe(true);
    const some = SCENES.stallSome!(), r = simulateBattle(some.shown, some.loc, 400);
    expect(r.stalled).toBeGreaterThan(0); expect(r.stalled).toBeLessThan(1);
    expect(r.notes.some((n) => new RegExp(`^In ${Math.max(1, Math.round(r.stalled * 100))}% of battles`).test(n))).toBe(true);
    expect(simulateBattle(SCENES.bigLand!().shown, SCENES.bigLand!().loc, 50).notes).toEqual([]);
  });
  it("a battle already under way does not fire its anti-air again", () => {
    const sc = SCENES.midBattle!();
    const fresh = simulateBattle(sc.shown, sc.loc, 400), real = truth(sc.shown, sc.loc, 400);
    expect(Math.abs(fresh.win - real.win)).toBeLessThan(0.06);
  });
  it("refuses to forecast where no battle would be fought, instead of reporting 0% everywhere", () => {
    const s = blank("G");
    const { loc, from } = front(s, "G", "R");
    many(s, 3, "infantry", "G", from); many(s, 3, "infantry", "R", loc);
    expect(() => simulateBattle(s, loc, 50)).toThrow(/No battle to forecast/);
  });
  it("aircraft that can't find a lone sub are shown as stalled, not as beaten", () => {
    const sc = SCENES.airSub!();
    const r = simulateBattle(sc.shown, sc.loc, 50);
    expect(r.win).toBe(0);
    expect(r.stalled).toBe(1);
    expect(r.attLossCost).toBe(0);
  });
});
