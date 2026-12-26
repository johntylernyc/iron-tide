import { describe, expect, it } from "vitest";
import { RULES, SEA_NAMES, allAt, apply, botAction, botTurn, def, groupTargets, moversFor, hostileAt, moveTargets, newGame, simulateBattle, targetCache, unitsAt, withUnitIndex, type GameState, type Reach, type Team } from "./index";

// #244: the speed-ups in the move search and the battle forecast must not change any answer.
function midGame(phase: GameState["phase"] = "combat_move"): GameState {
  let g = newGame(7, {});
  while (g.round < 4 && !g.winner) g = botTurn(g);
  for (let i = 0; i < 80 && g.phase !== phase; i++) g = apply(g, botAction(g));
  return g;
}
const places = [...Object.keys(RULES.regions), ...Object.keys(SEA_NAMES)];
const key = (m: Map<string, Reach>) => [...m].map(([k, r]) => `${k}:${r.cost}:${r.prev}`).sort().join();

describe("move search speed-ups (#244)", () => {
  // the first test also pays for loading the engine and three bot rounds: over 5s on a busy CI runner
  it("the unit index gives the same units, in the same order, as scanning every unit", { timeout: 30000 }, () => {
    const g = midGame();
    const plain = places.map((l) => [unitsAt(g, l), allAt(g, l), ...(["Axis", "Allies"] as Team[]).map((t) => hostileAt(g, l, t))]);
    const indexed = withUnitIndex(g, () => places.map((l) => [unitsAt(g, l), allAt(g, l), ...(["Axis", "Allies"] as Team[]).map((t) => hostileAt(g, l, t))]));
    expect(indexed).toEqual(plain);
  });
  it("the index never outlives its query: a state changed afterwards is read fresh", () => {
    const g = midGame();
    const u = g.units.find((x) => x.owner === g.active)!;
    withUnitIndex(g, () => moveTargets(g, u));
    const from = u.loc, to = places.find((l) => l !== from && !allAt(g, l).length)!;
    u.loc = to;
    expect(allAt(g, to)).toContain(u);
    expect(allAt(g, from)).not.toContain(u);
  });
  // brute-force over every unit and stack: ~6s even on a fast machine, so it gets its own timeout
  it("targetCache and groupTargets match moveTargets for every unit and stack of the side to move", { timeout: 30000 }, () => {
    for (const phase of ["combat_move", "noncombat"] as const) {
      const g = midGame(phase);
      const of = targetCache(g);
      const mine = g.units.filter((u) => u.owner === g.active);
      for (const u of mine) expect(key(of(u))).toBe(key(moveTargets(g, u)));
      for (const loc of new Set(mine.map((u) => u.loc))) {
        const stack = mine.filter((u) => u.loc === loc && !u.loadedOn);
        // groupTargets as it was before the cache (moveTargets asked afresh every time), less what the engine refuses for the
        // whole stack (a boarding that won't fit, shared deck slots: #270)
        const ids = new Set(stack.map((u) => u.id));
        const pool = [...stack, ...g.units.filter((x) => x.loadedOn && ids.has(x.loadedOn) && def(x.type).dom === "land" && x.owner === g.active)];
        const slow = [...new Set(pool.flatMap((u) => [...moveTargets(g, u).keys()]))].filter((k) => { const m = moversFor(g, stack, k); if (!m.length || !m.every((u) => moveTargets(g, u).has(k))) return false; try { apply(g, { type: "move", unitIds: m.map((u) => u.id), to: k }); return true; } catch { return false; } });
        expect([...groupTargets(g, stack)].sort()).toEqual(slow.sort());
      }
    }
  });
});

describe("battle forecast speed-up (#244)", () => {
  it("doesn't depend on the war's records it no longer copies", () => {
    const g = midGame(), team = RULES.factions[g.active].team as Team;
    const fights = g.units.filter((x) => x.owner === g.active).flatMap((u) => [...moveTargets(g, u).keys()].filter((k) => hostileAt(g, k, team).length).map((to) => ({ u, to })));
    expect(fights.length).toBeGreaterThan(0);
    const { u, to } = fights[0]!;
    const moved = apply(g, { type: "move", unitIds: [u.id], to });
    const bare = { ...moved, diary: [], log: [], history: [], chat: [], lastReport: undefined } as GameState;
    expect(simulateBattle(moved, to, 40)).toEqual(simulateBattle(bare, to, 40));
  });
});
