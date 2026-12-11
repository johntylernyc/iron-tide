import { nextRandom } from "./rng";
import { PLAYERS, PLAYER_NAMES, REGIONS, REGION_BY_ID, START_OWNERS, START_TREASURY, START_UNITS, UNIT_SPECS } from "./data";
import type { Action, BattleReport, GameState, PlayerId, Unit, UnitType } from "./types";

export * from "./types";
export * from "./data";

export const other = (p: PlayerId): PlayerId => (p === "meridian" ? "ironward" : "meridian");

export function createGame(seed = 1942): GameState {
  const units: Unit[] = [];
  let id = 1;
  for (const s of START_UNITS)
    for (let i = 0; i < s.n; i++) units.push({ id: id++, type: s.type, owner: s.owner, at: s.at, left: UNIT_SPECS[s.type].move });
  const s: GameState = {
    turn: 1, active: "meridian", phase: "purchase",
    treasury: { meridian: START_TREASURY, ironward: START_TREASURY + 5 },
    owners: { ...START_OWNERS }, units, bought: [], seed, nextUnitId: id, winner: null,
    log: ["The Meridian League moves first."], battles: [],
  };
  return s;
}

export function income(s: GameState, p: PlayerId): number {
  return REGIONS.filter((r) => s.owners[r.id] === p).reduce((n, r) => n + r.income, 0);
}
export const unitsAt = (s: GameState, at: string, owner?: PlayerId) =>
  s.units.filter((u) => u.at === at && (!owner || u.owner === owner));
export const boughtCost = (s: GameState) => s.bought.reduce((n, t) => n + UNIT_SPECS[t].cost, 0);

/** Regions a unit can reach now, with the distance used. Cannot pass through enemy-occupied regions. */
export function reachable(s: GameState, u: Unit): Map<string, number> {
  const out = new Map<string, number>();
  const q: [string, number][] = [[u.at, 0]];
  const seen = new Set([u.at]);
  while (q.length) {
    const [at, d] = q.shift()!;
    if (d >= u.left) continue;
    for (const n of REGION_BY_ID[at]!.adj) {
      if (seen.has(n)) continue;
      seen.add(n);
      out.set(n, d + 1);
      if (!unitsAt(s, n, other(u.owner)).length) q.push([n, d + 1]); // enemy stacks block passage
    }
  }
  return out;
}

export function legalPlacements(s: GameState): string[] {
  return REGIONS.filter((r) => r.factory && s.owners[r.id] === s.active && !unitsAt(s, r.id, other(s.active)).length).map((r) => r.id);
}

export class IllegalAction extends Error {}
const fail = (m: string): never => { throw new IllegalAction(m); };

export function apply(prev: GameState, a: Action): GameState {
  if (prev.winner) fail("The game is over.");
  const s: GameState = structuredClone(prev);
  const me = s.active;
  switch (a.type) {
    case "buy": {
      if (s.phase !== "purchase") fail("Not the purchase phase.");
      if (boughtCost(s) + UNIT_SPECS[a.unit].cost > s.treasury[me]) fail("Not enough funds.");
      s.bought.push(a.unit);
      return s;
    }
    case "unbuy": {
      if (s.phase !== "purchase") fail("Not the purchase phase.");
      const i = s.bought.indexOf(a.unit);
      if (i < 0) fail("Nothing to remove.");
      s.bought.splice(i, 1);
      return s;
    }
    case "endPurchase": {
      if (s.phase !== "purchase") fail("Not the purchase phase.");
      s.treasury[me] -= boughtCost(s);
      s.phase = "move";
      return s;
    }
    case "move": {
      if (s.phase !== "move") fail("Not the move phase.");
      if (!a.unitIds.length) fail("No units selected.");
      const sel = a.unitIds.map((id) => s.units.find((u) => u.id === id) ?? fail("Unknown unit."));
      const from = sel[0]!.at;
      for (const u of sel) {
        if (u.owner !== me) fail("Not your unit.");
        if (u.at !== from) fail("Units must start in the same region.");
        const d = reachable(s, u).get(a.to);
        if (d === undefined) fail(`${UNIT_SPECS[u.type].name} cannot reach ${REGION_BY_ID[a.to]?.name ?? a.to}.`);
        u.left -= d!;
        u.at = a.to;
      }
      return s;
    }
    case "endMove": {
      if (s.phase !== "move") fail("Not the move phase.");
      resolveCombat(s);
      if (!s.winner) s.phase = "place";
      return s;
    }
    case "place": {
      if (s.phase !== "place") fail("Not the place phase.");
      const i = s.bought.indexOf(a.unit);
      if (i < 0) fail("You did not buy that unit.");
      if (!legalPlacements(s).includes(a.at)) fail("You cannot place units there.");
      s.bought.splice(i, 1);
      s.units.push({ id: s.nextUnitId++, type: a.unit, owner: me, at: a.at, left: 0 });
      return s;
    }
    case "endTurn": {
      if (s.phase !== "place") fail("Not the place phase.");
      if (s.bought.length) fail("Place all purchased units first.");
      const next = other(me);
      s.active = next;
      if (next === PLAYERS[0]) s.turn++;
      s.phase = "purchase";
      s.battles = [];
      for (const u of s.units) u.left = u.owner === next ? UNIT_SPECS[u.type].move : 0;
      const inc = income(s, next);
      s.treasury[next] += inc;
      s.log.push(`Round ${s.turn}: ${PLAYER_NAMES[next]} collects ${inc}.`);
      return s;
    }
  }
}

function roll(s: GameState): number {
  const r = nextRandom(s.seed);
  s.seed = r.seed;
  return 1 + Math.floor(r.value * 6);
}

function removeCheapest(s: GameState, side: Unit[], hits: number, byDefense: boolean) {
  const order = [...side].sort((a, b) => {
    const f = (u: Unit) => UNIT_SPECS[u.type].cost * 10 + (byDefense ? UNIT_SPECS[u.type].defense : UNIT_SPECS[u.type].attack);
    return f(a) - f(b) || a.id - b.id;
  });
  const dead = new Set(order.slice(0, hits).map((u) => u.id));
  s.units = s.units.filter((u) => !dead.has(u.id));
}

function resolveCombat(s: GameState) {
  const me = s.active, foe = other(me);
  s.battles = [];
  for (const r of REGIONS) {
    for (;;) {
      const att = unitsAt(s, r.id, me), def = unitsAt(s, r.id, foe);
      if (!att.length || !def.length) break;
      let ah = 0, dh = 0;
      for (const u of att) if (roll(s) <= UNIT_SPECS[u.type].attack) ah++;
      for (const u of def) if (roll(s) <= UNIT_SPECS[u.type].defense) dh++;
      let rep = s.battles.find((b) => b.region === r.id);
      if (!rep) s.battles.push((rep = { region: r.id, attacker: me, rounds: [], winner: null }));
      rep.rounds.push({ attHits: ah, defHits: dh });
      removeCheapest(s, def, ah, true);
      removeCheapest(s, att, dh, false);
    }
    const rep = s.battles.find((b) => b.region === r.id);
    if (rep) {
      const survivors = unitsAt(s, r.id);
      rep.winner = survivors[0]?.owner ?? null;
      s.log.push(`Battle at ${r.name}: ${rep.winner ? PLAYER_NAMES[rep.winner] + " prevails" : "both sides destroyed"} after ${rep.rounds.length} round(s).`);
    }
    // Capture by presence.
    const here = unitsAt(s, r.id);
    if (here.length && here[0]!.owner !== s.owners[r.id] && here.every((u) => u.owner === here[0]!.owner)) {
      const grabber = here[0]!.owner;
      if (here.some((u) => u.type !== "wings")) {
        s.owners[r.id] = grabber;
        s.log.push(`${PLAYER_NAMES[grabber]} takes ${r.name}.`);
        if (r.capitalOf && r.capitalOf !== grabber) {
          s.winner = grabber;
          s.log.push(`${PLAYER_NAMES[grabber]} captures the capital and wins!`);
        }
      }
    }
  }
  // Wings must end the move phase over territory they hold, otherwise they are lost.
  s.units = s.units.filter((u) => {
    if (u.type !== "wings" || u.owner !== me) return true;
    if (s.owners[u.at] === me) return true;
    s.log.push(`A ${PLAYER_NAMES[me]} wing is lost, with no friendly ground to land on.`);
    return false;
  });
}

/** All regions with units the active player can still move. */
export function movableUnits(s: GameState): Unit[] {
  return s.units.filter((u) => u.owner === s.active && u.left > 0 && reachable(s, u).size > 0);
}
export type { BattleReport, UnitType };
