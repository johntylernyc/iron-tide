// The bot's amphibious landings: enough boats and no more, the pickup it planned, and no landing at a loss it can avoid.
import { describe, expect, it } from "vitest";
import { apply, botAction, def, facilityMap, hostileAt, newGame, powerTeam, RULES, simulateBattle, type GameState, type PowerId, type UnitType } from "./index";

function board(active: PowerId) {
  const s = newGame(1, { research: false });
  s.units = [];
  s.active = active;
  s.phase = "combat_move";
  s.heldHubs = Object.keys(facilityMap(s)).filter((id) => s.owners[id] === active);
  let n = 0;
  const add = (owner: PowerId, loc: string, type: UnitType, count = 1, loadedOn?: string) => {
    const ids: string[] = [];
    for (let i = 0; i < count; i++) {
      const id = `t${n++}`, m = def(type).move;
      s.units.push({ id, type, owner, loc, dmg: 0, moves: m, m0: m, from: loc, ...(loadedOn ? { loadedOn } : {}) } as GameState["units"][number]);
      ids.push(id);
    }
    return ids;
  };
  /** A transport with these troops aboard since before the turn. */
  const boat = (owner: PowerId, loc: string, ...cargo: UnitType[]) => {
    const [tr] = add(owner, loc, "transport");
    for (const c of cargo) add(owner, loc, c, 1, tr);
    return tr!;
  };
  /** Big garrisons on every other shore these boats could reach, so only the one under test is worth a landing. */
  const garrison = (...except: string[]) => {
    for (const r of Object.keys(RULES.regions)) {
      if (except.includes(r) || powerTeam(active) === (s.owners[r] === "N" ? "N" : powerTeam(s.owners[r] as PowerId))) continue;
      if (!s.units.some((u) => u.loc === r)) add(s.owners[r] as PowerId, r, "infantry", 15);
    }
  };
  return { s, add, boat, garrison };
}
/** Plays the bot's attack moves strictly (a refused action throws): each move as [from, to, win chance once made]. */
function play(s0: GameState) {
  let s = s0;
  const out: { from: string; to: string; ids: string[]; win: number }[] = [];
  for (let i = 0; i < 80 && s.phase === "combat_move"; i++) {
    const a = botAction(s), prev = s;
    s = apply(s, a);
    if (a.type !== "move") continue;
    const fight = hostileAt(s, a.to, powerTeam(s.active)).length > 0;
    out.push({ from: prev.units.find((u) => u.id === a.unitIds[0])!.loc, to: a.to, ids: a.unitIds, win: fight ? simulateBattle(s, a.to, 100).win : 1 });
  }
  expect(s.phase).not.toBe("combat_move"); // attack moves always end
  return { s, moves: out };
}

describe("bot: a landing sends the boats it needs", () => {
  // seed 811, round 8: four UK boats sailed for empty Denmark, one landed, and the other six troops went into France at 0%
  it("one boat takes an empty shore and the rest stay out of France", () => {
    const { s, add, boat, garrison } = board("B");
    for (let i = 0; i < 4; i++) boat("B", "approaches", "infantry", "infantry");
    add("G", "gaulmark", "infantry", 9); add("G", "gaulmark", "tank", 2);
    garrison("jutland");
    const { s: end, moves } = play(s);
    expect(moves.filter((m) => m.to === "jutland")).toHaveLength(1);
    expect(moves.filter((m) => m.to === "gaulmark")).toEqual([]);
    expect(end.owners.jutland).toBe("B");
    expect(end.units.filter((u) => u.type === "transport" && u.loc === "approaches")).toHaveLength(3);
  });
  it("a held shore gets the fewest boats that reach the bar, and still a good landing", () => {
    const { s, add, boat, garrison } = board("B");
    for (let i = 0; i < 5; i++) boat("B", "n_sea", "infantry", "tank");
    add("G", "jutland", "infantry", 2);
    garrison();
    const landed = play(s).moves.filter((m) => m.to === "jutland");
    expect(landed.length).toBeGreaterThanOrEqual(1);
    expect(landed.length).toBeLessThan(5);
    expect(landed.at(-1)!.win).toBeGreaterThanOrEqual(0.6);
  });
  it("every boat still goes when it takes every boat", () => {
    const { s, add, boat, garrison } = board("B");
    for (let i = 0; i < 4; i++) boat("B", "n_sea", "infantry", "tank");
    add("G", "jutland", "infantry", 7); add("G", "jutland", "artillery", 1);
    garrison();
    expect(play(s).moves.filter((m) => m.to === "jutland")).toHaveLength(4);
  });
});
