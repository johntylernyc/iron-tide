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

describe("bot: a pickup lands where it was planned to", () => {
  /** A Japanese transport in the East China Sea, two infantry in Taiwan, and nothing else worth attacking. */
  const taiwan = (straits: number, borneo = 1) => {
    const b = board("J");
    b.add("J", "e_china", "transport");
    b.add("J", "formosa", "infantry", 2);
    if (straits) b.add("B", "straits", "infantry", straits);
    b.garrison("straits", "borneo");
    b.add("N" as PowerId, "borneo", "infantry", borneo);
    return b.s;
  };
  it("sails on to empty Malaya, not onto the big garrison beside it nor a neutral on the way", () => {
    const { s, moves } = play(taiwan(0));
    expect(moves.map((m) => m.to)).toEqual(["e_china", "s_china", "straits"]);
    expect(s.owners.straits).toBe("J");
  });
  it("troops aboard with no safe plan still try a shore they can take before one they can't", () => {
    // an enemy fleet two zones off makes the landing zone too risky to plan for, but the troops are aboard already
    let s = taiwan(0, 12);
    s = apply(s, { type: "move", unitIds: s.units.filter((u) => u.loc === "formosa").map((u) => u.id), to: "e_china" });
    s.units.push(...["x1", "x2"].map((id) => ({ id, type: "battleship", owner: "B", loc: "java_sea", dmg: 0, moves: 2, m0: 2, from: "java_sea" }) as GameState["units"][number]));
    expect(play(s).moves.map((m) => m.to)).toEqual(["s_china", "straits"]);
  });
  it("troops aboard with only losing shores still land, so attack moves can end", () => {
    let s = taiwan(9, 12);
    s = apply(s, { type: "move", unitIds: s.units.filter((u) => u.loc === "formosa").map((u) => u.id), to: "e_china" });
    const { s: end } = play(s);
    expect(end.units.some((u) => u.owner === "J" && u.loadedOn)).toBe(false);
  });
});

describe("bot: troops that must land take the shore they can win", () => {
  // two infantry that sailed for a landing that fell through: France is worth more, Denmark is winnable
  it("win chance comes before value", () => {
    const { s, add, boat, garrison } = board("B");
    const tr = boat("B", "n_sea", "infantry", "infantry");
    for (const u of s.units) if (u.id === tr || u.loadedOn === tr) Object.assign(u, { from: "approaches", attackMoved: true, moves: u.id === tr ? 1 : u.moves });
    add("G", "jutland", "infantry", 2);
    garrison();
    expect(play(s).moves.map((m) => m.to)).toEqual(["jutland"]);
  });
});

describe("bot: a landing needs troops left to take the shore", () => {
  const denmark = (fighters: string, n: number, defenders: number, boats = 1) => {
    const { s, add, boat, garrison } = board("B");
    for (let i = 0; i < boats; i++) boat("B", "n_sea", "infantry", "infantry");
    add("B", fighters, "fighter", n);
    add("G", "jutland", "infantry", defenders);
    garrison();
    return s;
  };
  it("not when only the aircraft would survive the win", () => {
    const s = denmark("brit_isles", 5, 5);
    // the battle itself is a likely win, but the infantry fall first
    const g = structuredClone(s);
    for (const u of g.units) if (u.owner === "B" && u.type !== "transport") { u.loc = "jutland"; delete u.loadedOn; }
    const f = simulateBattle(g, "jutland", 200);
    expect(f.win).toBeGreaterThan(0.8);
    expect(f.attSurv.infantry ?? 0).toBeLessThan(0.6);
    expect(play(s).moves.filter((m) => m.to === "jutland")).toEqual([]);
  });
  it("aircraft that won't come don't count, so the boats don't sail to a loss without them", () => {
    // the US keeps its aircraft off neutrals (attackStep), so three boats would face Brazil's garrison alone
    const { s, add, boat, garrison } = board("A");
    for (let i = 0; i < 3; i++) boat("A", "caribbean_sea", "infantry", "infantry");
    add("A", "sugar_isles", "fighter", 6);
    add("N" as PowerId, "verdant_basin", "infantry", 6);
    garrison();
    expect(play(s).moves.filter((m) => m.to === "verdant_basin")).toEqual([]);
  });
  it("aircraft whose only way home is a carrier that has to come for them don't count either", () => {
    const { s, add, boat, garrison } = board("B");
    for (let i = 0; i < 2; i++) boat("B", "n_sea", "infantry", "infantry");
    add("B", "iceland", "fighter", 4); add("B", "ne_atl", "carrier", 2);
    add("G", "jutland", "infantry", 5);
    garrison();
    expect(play(s).moves.filter((m) => m.to === "jutland")).toEqual([]);
  });
  it("the same landing goes in when the aircraft can come home and enough troops are aboard", () => {
    expect(play(denmark("brit_isles", 6, 3, 3)).s.units.some((u) => u.owner === "B" && u.type === "infantry" && u.loc === "jutland")).toBe(true);
  });
});
