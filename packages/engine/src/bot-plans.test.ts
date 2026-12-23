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

/** Everything the bot buys in one purchase phase, from the opening position. */
function shopping(p: PowerId, credits: number, edit?: (s: GameState) => void): string[] {
  let s = newGame(1);
  s.active = p; s.phase = "purchase"; s.credits[p] = credits;
  s.heldHubs = Object.keys(facilityMap(s)).filter((id) => s.owners[id] === p);
  edit?.(s);
  const out: string[] = [];
  for (let i = 0; i < 40 && s.phase === "purchase"; i++) {
    const a = botAction(s);
    if (a.type === "buy") out.push(a.unit);
    else if (a.type === "buyFacility") out.push("facility");
    else if (a.type === "repair") out.push("repair");
    s = apply(s, a);
  }
  return out;
}
const LAND = ["infantry", "artillery", "tank", "aa_gun", "mobile_aa_gun"];
const landShare = (bought: string[]) => {
  const cost = (u: string) => ({ infantry: 3, artillery: 5, tank: 8, aa_gun: 5, mobile_aa_gun: 7, fighter: 10, bomber: 13, submarine: 8, destroyer: 9, cruiser: 12, carrier: 16, battleship: 20, transport: 7 } as Record<string, number>)[u] ?? 0;
  return bought.filter((u) => LAND.includes(u)).reduce((n, u) => n + cost(u), 0) / Math.max(1, bought.reduce((n, u) => n + cost(u), 0));
};

describe("bot: purchases fit the plan", () => {
  it("Germany, a short march from Moscow, spends at least 80% on the army", () => {
    expect(landShare(shopping("G", 40))).toBeGreaterThanOrEqual(0.8);
  });
  it("Russia buys no warships when it has no transports", () => {
    expect(shopping("R", 30).filter((u) => !LAND.includes(u) && u !== "fighter" && u !== "bomber")).toEqual([]);
  });
  it("no second AA gun where one already stands", () => {
    expect(shopping("J", 40)).not.toContain("aa_gun");
  });
  it("no repair while the damaged factory still holds what the money buys", () => {
    expect(shopping("J", 20, (s) => { s.facilities = { ...s.facilities, rising_isles: { damage: 4 } }; })).not.toContain("repair");
  });
  // 0.4.5 (#267 item 4): the agents' Japan built a mainland factory early; the bot now does too, and its island troops
  // still get boats
  it("Japan buys a mainland factory and keeps buying transports", () => {
    const bought = shopping("J", 40);
    expect(bought[0]).toBe("facility");
    expect(shopping("J", 40, (s) => { s.facilities = { ...facilityMap(s), manchu_steppe: { damage: 0 } }; })).toContain("transport");
  });
});

describe("bot: storming an enemy capital", () => {
  // the Germany game, round 3: Moscow is in reach from several stacks at once
  const moscow = (russians: number) => {
    const { s, add } = board("G", "combat_move");
    s.owners.black_earth = "G"; s.owners.baltic_coast = "G"; s.owners.volga = "G";
    add("G", "black_earth", "infantry", 6); add("G", "black_earth", "artillery", 6); add("G", "black_earth", "tank", 4);
    add("G", "baltic_coast", "infantry", 4); add("G", "baltic_coast", "artillery", 3); add("G", "baltic_coast", "tank", 2);
    add("G", "volga", "infantry", 3); add("G", "volga", "tank", 2);
    add("G", "rhineland", "infantry", 6);
    add("R", "muscovy", "infantry", russians); add("R", "muscovy", "artillery", 2); add("R", "muscovy", "tank", 1);
    return s;
  };
  it("goes all in when the odds are good", () => {
    expect(sent(moscow(12), "muscovy")).toBeGreaterThanOrEqual(25);
  });
  it("does not when they are not", () => {
    expect(sent(moscow(45), "muscovy")).toBe(0);
  });
});

/** Every noncombat move the bot makes, as [from, to, unit count]. */
function moves(s: GameState): [string, string, number][] {
  const out: [string, string, number][] = [];
  for (let i = 0; i < 60 && s.phase === "noncombat"; i++) {
    const a = botAction(s);
    if (a.type === "move") out.push([s.units.find((u) => u.id === a.unitIds[0])!.loc, a.to, a.unitIds.length]);
    s = apply(s, a);
  }
  return out;
}

describe("bot: no marching into a bigger army", () => {
  // fix 3: the Russia pilot, round 2: Germany walked its army up to Moscow's bigger one
  it("reinforcements stop a step short of an army that would crush them", () => {
    const { s, add } = board("G", "noncombat");
    s.owners.black_earth = "G"; s.owners.baltic_coast = "G";
    add("G", "vistula", "infantry", 4);
    add("R", "muscovy", "infantry", 20); add("R", "muscovy", "tank", 4);
    expect(moves(s).filter(([, to]) => to === "black_earth" || to === "baltic_coast")).toEqual([]);
  });
});

describe("bot: Russia falls back", () => {
  // fix 8: the Russia pilot, round 1: Volga and Caucasus infantry walked into Ukraine in front of a 32-unit stack
  const ukraine = () => {
    const { s, add } = board("R", "noncombat");
    add("R", "black_earth", "infantry", 5);
    add("R", "muscovy", "infantry", 6);
    add("R", "volga", "infantry", 3);
    add("G", "vistula", "infantry", 12); add("G", "vistula", "artillery", 10); add("G", "vistula", "tank", 8);
    return s;
  };
  it("pulls the army out of ground it can't hold", () => {
    const out = moves(ukraine());
    expect(out.filter(([from]) => from === "black_earth").reduce((n, [, , k]) => n + k, 0)).toBeGreaterThanOrEqual(4);
  });
  it("and sends nobody in", () => {
    expect(moves(ukraine()).filter(([, to]) => to === "black_earth")).toEqual([]);
  });
});

describe("bot: the last destroyer", () => {
  // fix 7: the UK game, round 1: the cheap-first order lost the only destroyer, and the subs then sank the fleet
  it("goes down last in a fight with submarines", () => {
    const { s, add } = board("B", "combat_move");
    add("B", "ne_atl", "destroyer"); add("B", "ne_atl", "cruiser", 2); add("B", "ne_atl", "battleship");
    add("G", "n_sea", "submarine", 2);
    const a = botAction(s);
    expect(a.type === "move" && a.to === "n_sea" && a.lossOrder?.at(-1)).toBe("destroyer");
  });
});
