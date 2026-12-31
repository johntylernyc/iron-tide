// The bot counts victory points (rule A-01, 0.4.9). Positions mirror the playtests the rule came from: watch game 23 (two
// seats on the last turn), game 861 (two denials needed), game 862 (a cleared point an ally walks into) and games 808 and
// 810 (holding ten points through the Allied seats).
import { describe, expect, it, vi } from "vitest";
import { RULES, apply, botAction, botTurn, facilityMap, grossTeamIncome, moveTargets, newGame, regionCoast, vpOf, type GameState, type PowerId, type UnitType } from "./index";
import { counting } from "./ai";

const SPEED: Partial<Record<UnitType, number>> = { tank: 2, fighter: 4, bomber: 6, transport: 2 };
function board(active: PowerId, round: number, owners: Record<string, PowerId>, phase: GameState["phase"] = "combat_move") {
  const s = newGame(1);
  s.units = [];
  s.active = active; s.phase = phase; s.round = round;
  Object.assign(s.owners, owners);
  s.credits = { J: 0, B: 0, G: 0, A: 0, R: 0 };
  s.heldHubs = Object.keys(facilityMap(s)).filter((id) => s.owners[id] === active);
  let n = 0;
  const add = (owner: PowerId, loc: string, type: UnitType, count = 1, loadedOn?: string) => {
    const ids: string[] = [];
    for (let i = 0; i < count; i++) {
      const id = `t${n++}`;
      s.units.push({ id, type, owner, loc, dmg: 0, moves: SPEED[type] ?? 1, from: loc, ...(loadedOn ? { loadedOn } : {}) } as GameState["units"][number]);
      ids.push(id);
    }
    return ids;
  };
  /** A transport of `owner` at sea beside `shore`, with these troops aboard. */
  const boat = (owner: PowerId, zone: string, cargo: UnitType[]) => { const [tr] = add(owner, zone, "transport"); for (const c of cargo) add(owner, zone, c, 1, tr); };
  return { s, add, boat };
}
/** Plays out the current phase: unit types sent to each place, and the state after it. */
function phase(s: GameState): { sent: Record<string, string[]>; after: GameState } {
  const sent: Record<string, string[]> = {}, was = s.phase, who = s.active;
  for (let i = 0; i < 80 && s.phase === was && s.active === who; i++) {
    const a = botAction(s);
    if (a.type === "move") for (const id of a.unitIds) (sent[a.to] ??= []).push(s.units.find((u) => u.id === id)!.type);
    s = apply(s, a);
  }
  expect(s.phase === was && s.active === who).toBe(false); // every phase can be ended
  return { sent, after: s };
}
/** The seas beside `a` but not beside `b`. */
const seaOff = (a: string, b: string) => regionCoast(a).filter((z) => !regionCoast(b).includes(z) && !regionCoast(b).some((y) => y === z))[0]!;

// points level at seven, Allies a little behind on income; Poland is worth four to each side
const position = (russians: number) => {
  const { s, add } = board("A", 16, { inland_dynasty: "J", spice_archipelago: "J", vistula: "G", baltic_coast: "R", black_earth: "R" });
  add("G", "vistula", "tank", 3);
  add("A", "baltic_coast", "artillery"); add("A", "baltic_coast", "infantry", 2); add("A", "baltic_coast", "fighter");
  add("R", "muscovy", "infantry", 4); add("R", "black_earth", "tank", russians);
  for (const [p, r] of [["G", "rhineland"], ["G", "gaulmark"], ["G", "boot"], ["J", "rising_isles"], ["B", "brit_isles"], ["A", "atl_seaboard"], ["G", "danube"]] as const) add(p, r, "infantry", 9);
  // hand Japan just enough income that Poland decides
  for (const r of Object.keys(RULES.regions).filter((id) => s.owners[id] === "N" && RULES.regions[id]!.income && !RULES.regions[id]!.vp && !RULES.regions[id]!.closed)) {
    if (grossTeamIncome(s, "Axis") > grossTeamIncome(s, "Allies")) break;
    s.owners[r] = "J"; add("J", r, "infantry", 9);
  }
  return s;
};
/** Everything but the home islands, the US and one or two more is the Axis's. */
const TEN = { inland_dynasty: "J", spice_archipelago: "J", nile_delta: "J", raj: "J", caucasian_spine: "J" } as const;

// game 861: Germany at eleven after France and Italy. One of them back is not enough.
const eleven = (both: boolean) => {
  const { s, add, boat } = board("A", 6, { ...TEN, muscovy: "J" });
  add("J", "muscovy", "infantry", 9); add("J", "rising_isles", "infantry", 9); add("G", "rhineland", "infantry", 9); add("B", "brit_isles", "infantry", 9); add("A", "atl_seaboard", "infantry", 4);
  for (const r of ["nile_delta", "raj", "caucasian_spine", "inland_dynasty", "spice_archipelago", "treaty_coast"]) add("J", r, "infantry", 9);
  for (const r of ["gaulmark", "boot"]) { add("G", r, "infantry", 4); add("G", r, "tank"); }
  for (let i = 0; i < 2; i++) {
    boat("A", seaOff("gaulmark", "boot"), ["infantry", "tank"]);
    if (both) boat("A", seaOff("boot", "gaulmark"), ["infantry", "tank"]);
  }
  return s;
};
// game 862: the US cleared France with its last troops and Russia walked in; in R13 nobody could follow
const cleared = (follow: boolean) => {
  const { s, add } = board("A", 6, { ...TEN, iberian_mesa: "R" });
  for (const r of ["nile_delta", "raj", "caucasian_spine", "inland_dynasty", "spice_archipelago", "treaty_coast", "rising_isles"]) add("J", r, "infantry", 9);
  add("G", "rhineland", "infantry", 9); add("G", "boot", "infantry", 9); add("G", "gaulmark", "infantry", 2);
  add("B", "brit_isles", "infantry", 9); add("A", "atl_seaboard", "infantry", 4); add("R", "muscovy", "infantry", 6);
  add("A", "brit_isles", "fighter", 4);
  if (follow) add("R", "iberian_mesa", "tank");
  return s;
};

describe("bot: the last turn, two seats together (watch game 23)", () => {
  it("the position is lost by a little on income", () => {
    const s = position(3), behind = grossTeamIncome(s, "Axis") - grossTeamIncome(s, "Allies");
    expect(vpOf(s, "Axis")).toBe(vpOf(s, "Allies"));
    expect(behind).toBeGreaterThan(0);
    expect(behind).toBeLessThan(8);
  });
  it("the US attacks Poland at poor odds, and Russia takes what is left", { timeout: 30000 }, () => {
    expect(phase(position(3)).sent.vistula?.length).toBeGreaterThanOrEqual(3);
    let won = 0;
    for (let i = 1; i <= 8; i++) {
      const s = position(3);
      s.rng = Math.imul(i, 2654435761) >>> 0;
      if (botTurn(botTurn(s)).winner === "Allies") won++;
    }
    expect(won).toBeGreaterThanOrEqual(6);
  });
});

describe("bot: denying a win at the points check", () => {
  it("two points are needed: the US goes for both at odds it would not take otherwise", () => {
    const s = eleven(true);
    expect(vpOf(s, "Axis")).toBe(11);
    const { sent } = phase(s);
    expect(sent.gaulmark).toHaveLength(4);
    expect(sent.boot).toHaveLength(4);
  });
  it("one in reach changes nothing: the troops are not thrown away", () => {
    const { sent } = phase(eleven(false));
    expect(sent.gaulmark).toBeUndefined();
  });

  it("aircraft alone clear France when Russia can walk in", () => {
    const s = cleared(true);
    expect(vpOf(s, "Axis")).toBe(10);
    const { sent, after } = phase(s);
    expect(sent.gaulmark?.length).toBeGreaterThanOrEqual(2);
    const end = botTurn(botTurn(after));
    expect(end.owners.gaulmark).toBe("R");
    expect(end.winner).toBeNull();
  });
  it("and stay at home when nobody can follow", () => {
    expect(phase(cleared(false)).sent.gaulmark).toBeUndefined();
  });
});

describe("bot: holding ten points through the seats still to move (games 808 and 810)", () => {
  const holding = (at: GameState["phase"]) => {
    const { s, add, boat } = board("G", 11, TEN, at);
    for (const r of ["nile_delta", "raj", "caucasian_spine", "inland_dynasty", "spice_archipelago", "treaty_coast", "rising_isles"]) add("J", r, "infantry", 9);
    add("G", "boot", "infantry", 9); add("G", "gaulmark", "infantry", 2); add("G", "rhineland", "infantry", 10); add("G", "danube", "infantry", 4);
    add("B", "brit_isles", "infantry", 9); add("A", "atl_seaboard", "infantry", 4); add("R", "muscovy", "infantry", 6);
    for (let i = 0; i < 2; i++) boat("A", seaOff("gaulmark", "boot"), ["infantry", "tank"]);
    return s;
  };
  it("Germany garrisons the point the US can still land on", () => {
    const s = holding("noncombat");
    expect(vpOf(s, "Axis")).toBe(10);
    expect(phase(s).sent.gaulmark?.length).toBeGreaterThanOrEqual(3);
  });
});

describe("bot: aircraft on the last turn", () => {
  // with Kamikaze sorties a fighter may be sent beyond its way home: only for a better result
  const far = (level: boolean) => {
    const { s, add } = board("J", 16, { inland_dynasty: "J", spice_archipelago: "J", irrawaddy: "J", ...(level ? {} : { nile_delta: "J", caucasian_spine: "J" }) });
    s.tech.J = ["kamikaze"];
    for (const [p, r] of [["G", "rhineland"], ["G", "gaulmark"], ["G", "boot"], ["J", "rising_isles"], ["J", "inland_dynasty"], ["J", "treaty_coast"], ["J", "spice_archipelago"], ["B", "brit_isles"], ["A", "atl_seaboard"], ["R", "muscovy"]] as const) add(p, r, "infantry", 9);
    if (!level) for (const r of ["nile_delta", "caucasian_spine"]) add("J", r, "infantry", 9);
    add("B", "raj", "infantry", 3); add("J", "irrawaddy", "infantry", 2);
    const planes = add("J", "hermit_peninsula", "fighter", 4);
    return { s, planes };
  };
  it("the fighters here reach India but no way home", () => {
    const { s, planes } = far(true), u = s.units.find((x) => x.id === planes[0])!;
    expect(moveTargets(s, u, true).has("raj")).toBe(true);
    s.tech.J = [];
    expect(moveTargets(s, u, true).has("raj")).toBe(false);
  });
  it("they go when India turns a level war into a win", () => {
    expect(phase(far(true).s).sent.raj?.filter((x) => x === "fighter").length).toBeGreaterThan(0);
  });
  it("they stay when the war is won without it", () => {
    expect(phase(far(false).s).sent.raj ?? []).not.toContain("fighter");
  });
});

describe("bot: Russia moves last (game 952, round 4)", () => {
  it("retakes Moscow at odds it would not take otherwise, when the enemy's tenth point stands there", () => {
    const { s, add } = board("R", 4, { inland_dynasty: "J", spice_archipelago: "J", nile_delta: "J", raj: "J", muscovy: "J", ural_belt: "R" });
    for (const r of ["nile_delta", "raj", "inland_dynasty", "spice_archipelago", "treaty_coast", "rising_isles"]) add("J", r, "infantry", 9);
    for (const r of ["rhineland", "gaulmark", "boot"]) add("G", r, "infantry", 9);
    add("B", "brit_isles", "infantry", 9); add("A", "atl_seaboard", "infantry", 4);
    add("J", "muscovy", "infantry", 6); add("J", "muscovy", "tank", 2); add("R", "ural_belt", "tank", 6);
    expect(vpOf(s, "Axis")).toBe(10);
    expect(phase(s).sent.muscovy).toHaveLength(6);
  });
});

describe("bot: battle forecasts kept between steps", () => {
  /** A bot that remembers nothing. */
  const fresh = async () => { vi.resetModules(); return (await import("./ai")).botAction; };
  it("never change a decision: a cold bot answers as the warm one did", { timeout: 60000 }, async () => {
    const seen: [GameState, unknown][] = [];
    for (const start of [cleared(true), eleven(true), position(3)]) {
      let s = start;
      for (let i = 0; i < 60 && !s.winner && s.active === "A"; i++) { const a = botAction(s); seen.push([s, a]); s = apply(s, a); }
    }
    for (const [s, a] of seen.filter(([x], i) => x.phase === "combat_move" || i % 4 === 0).reverse()) expect((await fresh())(s)).toEqual(a);
  });
  it("are not reused for another war with the same dice, places and unit ids", async () => {
    // the same board but for what the units are, who has which breakthroughs and the season
    const twist = [
      (s: GameState) => { for (const u of s.units) if (u.loc === "gaulmark") u.type = "tank"; },
      (s: GameState) => { s.tech.A = ["heavy_tanks", "long_range"]; },
      (s: GameState) => { s.toggles.power_abilities = false; },
      (s: GameState) => { for (const u of s.units) if (u.loc === "iberian_mesa") u.type = "aa_gun"; },
    ];
    for (const change of twist) {
      const play = (bot: typeof botAction) => { const s = cleared(true); change(s); return bot(s); };
      botAction(cleared(true));
      expect(play(botAction)).toEqual(play(await fresh()));
    }
  });
});

describe("bot: loss orders for a capture, counted", () => {
  it("no order comes back once replaced, and the attack phase ends", { timeout: 60000 }, () => {
    for (const start of [position(3), position(0), eleven(true), cleared(true)]) {
      let s = start;
      const set: Record<string, string[]> = {};
      for (let i = 0; i < 80 && s.phase === "combat_move"; i++) {
        const a = botAction(s);
        const loc = a.type === "lossOrder" ? a.loc : a.type === "move" && a.lossOrder ? a.to : null;
        const order = a.type === "lossOrder" ? a.order : a.type === "move" ? a.lossOrder : undefined;
        if (loc && order) { expect(set[loc] ?? []).not.toContain(order.join()); (set[loc] ??= []).push(order.join()); }
        s = apply(s, a);
      }
      expect(s.phase).not.toBe("combat_move");
    }
  });
});

describe("bot: away from the finish nothing changes", () => {
  // Recorded from the bot with the hold-points rule (A-02) and without counting: that rule changes ordinary play at victory
  // territories, so this is no longer 0.4.8's number. A later change to ordinary play is meant to change it: record it again.
  it("plays the first three rounds action for action as it does without counting", { timeout: 30000 }, () => {
    let s = newGame(6), hash = 0, n = 0;
    while (s.round < 4) {
      expect(counting(s)).toBe(false);
      const a = botAction(s);
      for (const c of JSON.stringify(a)) hash = (Math.imul(hash, 31) + c.charCodeAt(0)) >>> 0;
      n++;
      s = apply(s, a);
    }
    // recorded again for A-03 (the Axis plays for the points from round 1: roads, columns and the fleet strike are ordinary play),
    // and again for the 0.4.9 start on seed 6 (on seed 3 the new Atlantic brings a side near ten points inside three rounds)
    expect([n, hash]).toEqual([445, 1814264866]);
  });
  it("counts points only near the threshold or in the last two rounds", () => {
    const s = newGame(3);
    expect(counting(s)).toBe(false);
    s.round = 14;
    expect(counting(s)).toBe(false);
    s.round = 15;
    expect(counting(s)).toBe(true);
    s.round = 5;
    Object.assign(s.owners, { inland_dynasty: "J" });
    expect(vpOf(s, "Axis")).toBeLessThan(8);
    expect(counting(s)).toBe(false);
  });
});
