// The bot's pickups (R046-01): what they may target, and no more boats than a landing needs.
import { describe, expect, it } from "vitest";
import { apply, botAction, def, facilityMap, newGame, powerTeam, RULES, simulateBattle, type GameState, type PowerId, type UnitType } from "./index";

function board(active: PowerId) {
  const s = newGame(1, { research: false });
  s.units = [];
  s.active = active;
  s.phase = "combat_move";
  s.heldHubs = Object.keys(facilityMap(s)).filter((id) => s.owners[id] === active);
  let n = 0;
  const add = (owner: PowerId | "N", loc: string, type: UnitType, count = 1) => {
    for (let i = 0; i < count; i++) {
      const m = def(type).move;
      s.units.push({ id: `t${n++}`, type, owner, loc, dmg: 0, moves: m, m0: m, from: loc } as GameState["units"][number]);
    }
  };
  /** Big garrisons on every other shore not ours, so only the ones under test are worth a landing. */
  const garrison = (...except: string[]) => {
    for (const r of Object.keys(RULES.regions)) {
      const o = s.owners[r] as PowerId | "N";
      if (!except.includes(r) && (o === "N" || powerTeam(o) !== powerTeam(active)) && !s.units.some((u) => u.loc === r)) add(o, r, "infantry", 15);
    }
  };
  return { s, add, garrison };
}
/** Plays the bot's attack moves strictly (a refused action throws): where each move went. */
function play(s0: GameState) {
  let s = s0;
  const to: string[] = [];
  for (let i = 0; i < 80 && s.phase === "combat_move"; i++) {
    const a = botAction(s);
    s = apply(s, a);
    if (a.type === "move") to.push(a.to);
  }
  expect(s.phase).not.toBe("combat_move"); // attack moves always end
  return { s, to };
}
/** Japanese transports in the East China Sea with two infantry each to fetch from Taiwan. */
function taiwan(boats: number) {
  const b = board("J");
  b.add("J", "e_china", "transport", boats);
  b.add("J", "formosa", "infantry", boats * 2);
  return b;
}

describe("bot: a pickup may be for a neutral", () => {
  const borneo = (defenders: number, credits = 10) => {
    const { s, add, garrison } = taiwan(1);
    s.units.find((u) => u.loc === "formosa")!.type = "tank";
    s.units.find((u) => u.type === "tank")!.moves = 2;
    s.credits.J = credits;
    add("N", "borneo", "infantry", defenders);
    garrison();
    return s;
  };
  it("sets out for a weakly held one and pays the fee", () => {
    const { s, to } = play(borneo(1));
    expect(to.at(-1)).toBe("borneo");
    expect(s.credits.J).toBe(7);
  });
  it("not at poor odds, nor without the 3 credits", () => {
    expect(play(borneo(3)).to).toEqual([]);
    expect(play(borneo(1, 2)).to).toEqual([]);
  });
  it("the US fetches troops for South America at its own odds", () => {
    const brazil = (defenders: number) => {
      const { s, add, garrison } = board("A");
      add("A", "caribbean_sea", "transport");
      add("A", "sugar_isles", "infantry", 1); add("A", "sugar_isles", "tank", 1);
      add("N", "verdant_basin", "infantry", defenders);
      garrison();
      return play(s).to;
    };
    expect(brazil(1).at(-1)).toBe("verdant_basin");
    expect(brazil(2)).toEqual([]); // odds 1.3: fine for others, under the US's 1.5
  });
  it("troops aboard with only losing shores still land, so attack moves can end", () => {
    const s = borneo(12);
    const { s: end } = play(apply(s, { type: "move", unitIds: s.units.filter((u) => u.loc === "formosa").map((u) => u.id), to: "e_china" }));
    expect(end.units.some((u) => u.owner === "J" && u.loadedOn)).toBe(false);
  });
});

describe("bot: pickups don't pile on", () => {
  it("a second boat looks elsewhere once the first landing is a sure win", () => {
    const { s, add, garrison } = taiwan(3);
    add("A", "luzon", "infantry", 1);
    add("N", "borneo", "infantry", 1);
    garrison();
    const { to, s: end } = play(s);
    expect(to.filter((x) => x === "luzon")).toHaveLength(1);
    expect(to.filter((x) => x === "borneo")).toHaveLength(1);
    expect(end.units.filter((u) => u.owner === "J" && u.loc === "formosa")).toHaveLength(2); // nowhere worth a third
  });
});

describe("bot: several boats join one pickup when it needs them", () => {
  // Indonesia: a neutral victory city, three infantry, too strong for one boat
  const indonesia = (boats: number, defenders = 3) => {
    const { s, add, garrison } = board("J");
    s.owners.borneo = "J";
    add("J", "celebes", "transport", boats);
    add("J", "borneo", "infantry", boats); add("J", "borneo", "tank", boats);
    add("N", "spice_archipelago", "infantry", defenders);
    garrison();
    return play(s);
  };
  it("two boats take what one can't, and a third stays out", () => {
    const { to, s: end } = indonesia(3);
    expect(to.filter((x) => x === "spice_archipelago")).toHaveLength(2);
    expect(simulateBattle(end, "spice_archipelago", 200).win).toBeGreaterThan(0.7);
    expect(end.units.filter((u) => u.owner === "J" && u.loc === "borneo")).toHaveLength(2);
  });
  it("nobody goes when all of them together aren't enough", () => {
    expect(indonesia(1).to).toEqual([]);
    expect(indonesia(2, 9).to).toEqual([]);
  });
});
