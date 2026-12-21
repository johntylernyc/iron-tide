// Bot decisions from the 0.4.2 agent playtests (#267): each test is one rule from the journals.
import { describe, expect, it } from "vitest";
import { apply, botAction, facilityMap, newGame, type GameState, type PowerId, type UnitType } from "./index";

function board(active: PowerId, phase: GameState["phase"]) {
  const s = newGame(1);
  s.units = [];
  s.active = active;
  s.phase = phase;
  s.heldHubs = Object.keys(facilityMap(s)).filter((id) => s.owners[id] === active);
  let n = 0;
  const add = (owner: PowerId, loc: string, type: UnitType, count = 1, loadedOn?: string) => {
    const ids: string[] = [];
    for (let i = 0; i < count; i++) {
      const id = `t${n++}`;
      s.units.push({ id, type, owner, loc, dmg: 0, moves: speed(type), from: loc, ...(loadedOn ? { loadedOn } : {}) } as GameState["units"][number]);
      ids.push(id);
    }
    return ids;
  };
  return { s, add };
}
const speed = (t: UnitType) => ({ tank: 2, fighter: 4, bomber: 6 } as Record<string, number>)[t] ?? 1;
/** Every attack move the bot orders this combat move, as [destination, unit count]. */
function attacks(s: GameState): [string, number][] {
  const out: [string, number][] = [];
  for (let i = 0; i < 60 && s.phase === "combat_move"; i++) {
    const a = botAction(s);
    if (a.type === "move") out.push([a.to, a.unitIds.length]);
    s = apply(s, a);
  }
  return out;
}
const sent = (s: GameState, loc: string) => attacks(s).filter(([to]) => to === loc).reduce((n, [, k]) => n + k, 0);

describe("bot: counterattack beside the capital", () => {
  // the Russia pilot, round 2: Germany's stack parks in Ukraine next to Moscow's bigger one
  const ukraine = (germans: number) => {
    const { s, add } = board("R", "combat_move");
    s.owners.black_earth = "G";
    add("R", "muscovy", "infantry", 19);
    add("R", "muscovy", "artillery", 2);
    add("R", "muscovy", "tank", 2);
    add("R", "ural_belt", "tank", 2);
    add("G", "black_earth", "infantry", Math.round(germans / 3));
    add("G", "black_earth", "artillery", Math.round(germans / 2.4));
    add("G", "black_earth", "tank", Math.round(germans / 4));
    return s;
  };
  it("hits the stack with everything when it is a good trade", () => {
    expect(sent(ukraine(18), "black_earth")).toBeGreaterThanOrEqual(20);
  });
  it("holds when the stack is too strong", () => {
    expect(sent(ukraine(48), "black_earth")).toBe(0);
  });
});
