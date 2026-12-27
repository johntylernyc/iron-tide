// What the Axis bot does about the victory points from the first round (research branch A-03): it strikes an invasion
// fleet the forecast says it can sink, values the ground on the road to a victory territory, and masses troops at the
// head of that road. The Allied seats do none of this: they play as before.
import { describe, expect, it, vi } from "vitest";
import { apply, botAction, def, facilityMap, newGame, powerTeam, RULES, type GameState, type PowerId, type UnitType } from "./index";

function board(active: PowerId, phase: GameState["phase"] = "combat_move") {
  const s = newGame(1, { research: false });
  s.units = [];
  s.active = active;
  s.phase = phase;
  s.round = 3;
  s.heldHubs = Object.keys(facilityMap(s)).filter((id) => s.owners[id] === active);
  let n = 0;
  const add = (owner: PowerId | "N", loc: string, type: UnitType, count = 1) => {
    for (let i = 0; i < count; i++) {
      const id = `t${n++}`, m = def(type).move;
      s.units.push({ id, type, owner, loc, dmg: 0, moves: m, m0: m, from: loc } as GameState["units"][number]);
    }
  };
  /** Big garrisons on every other enemy or neutral territory, so only the ones under test are worth attacking. */
  const garrison = () => {
    for (const r of Object.keys(RULES.regions)) {
      if (s.owners[r] !== "N" && powerTeam(s.owners[r] as PowerId) === powerTeam(active)) continue;
      if (!s.units.some((u) => u.loc === r)) add(s.owners[r] as PowerId, r, "infantry", 25);
    }
  };
  return { s, add, garrison };
}
/** Plays one phase strictly (a refused action throws): the state after it and how many units were sent where. */
function play(s0: GameState) {
  const phase = s0.phase, sent: Record<string, number> = {};
  let s = s0;
  for (let i = 0; i < 200 && s.phase === phase && s.active === s0.active; i++) {
    const a = botAction(s);
    s = apply(s, a);
    if (a.type === "move") sent[a.to] = (sent[a.to] ?? 0) + a.unitIds.length;
  }
  expect(s.phase === phase && s.active === s0.active).toBe(false); // the phase always ends
  return { s, sent };
}
/** The opening position with `active` about to make its attack moves. */
function opening(active: PowerId) {
  const s = newGame(1, { research: false });
  s.active = active;
  s.phase = "combat_move";
  s.heldHubs = Object.keys(facilityMap(s)).filter((id) => s.owners[id] === active);
  for (const u of s.units) if (u.owner === active) { u.moves = def(u.type).move; u.from = u.loc; }
  return s;
}
/** The Atlantic as it began up to 0.4.8: no US destroyer with the fleet off the East Coast, and a fourth German submarine
 *  in reach of it, in the Sargasso Sea (0.4.9 starts that destroyer with the fleet and that submarine in the Baltic). The
 *  destroyer is removed, not put back on the Pacific Coast: this is the old Atlantic, not the whole old board. */
function atlantic048(s: GameState) {
  s.units = s.units.filter((u) => !(u.owner === "A" && u.type === "destroyer" && u.loc === "nw_atl"));
  const sub = s.units.find((u) => u.owner === "G" && u.type === "submarine" && u.loc === "baltic")!;
  sub.loc = "sargasso"; sub.from = "sargasso";
  return s;
}

describe("Axis bot: strike the invasion fleet", () => {
  it("0.4.9's start: three submarines are not sent at a fleet that has a destroyer", () => {
    const s = opening("G");
    expect(s.units.filter((u) => u.owner === "G" && u.type === "submarine" && ["mid_atl", "azores", "sargasso"].includes(u.loc)).length).toBe(3);
    expect(s.units.some((u) => u.owner === "A" && u.type === "destroyer" && u.loc === "nw_atl")).toBe(true);
    const { s: after } = play(s);
    expect(after.units.some((u) => u.owner === "G" && u.loc === "nw_atl")).toBe(false);
  });
  it("on the 0.4.8 Atlantic, Germany's four submarines go for the US fleet off the East Coast in round 1", () => {
    const s = atlantic048(opening("G"));
    const subs = s.units.filter((u) => u.owner === "G" && u.type === "submarine" && ["mid_atl", "azores", "sargasso"].includes(u.loc));
    expect(subs.length).toBe(4);
    const { s: after } = play(s);
    expect(subs.every((u) => after.units.find((x) => x.id === u.id)?.loc === "nw_atl")).toBe(true);
  });
  it("two submarines alone are not sent: the forecast must clearly favour the strike", () => {
    const s = atlantic048(opening("G"));
    s.units = s.units.filter((u) => !(u.owner === "G" && u.type === "submarine" && u.loc === "mid_atl"));
    const { s: after } = play(s);
    expect(after.units.some((u) => u.owner === "G" && u.loc === "nw_atl")).toBe(false);
  });
  it("a fleet with no transports is left to the usual attack rules", () => {
    const s = atlantic048(opening("G"));
    s.units = s.units.filter((u) => !(u.loc === "nw_atl" && u.type === "transport"));
    const { s: after } = play(s);
    expect(after.units.some((u) => u.owner === "G" && u.loc === "nw_atl")).toBe(false);
  });
});

describe("Axis bot: a decision never depends on the positions seen before it", () => {
  // Two boards that differ only in what escorts the US transport off the East Coast, under the same unit ids: four
  // carriers, or one carrier and three cruisers. An interim version of the fleet strike remembered its answer under a key
  // that told the two apart by the first letter of the unit type, so whichever came second got the first one's answer.
  // (The remembered answer is gone; this keeps any later memory honest.)
  const position = (escorts: UnitType[]) => {
    const { s, add } = board("G");
    add("G", "mid_atl", "submarine", 3);
    add("A", "nw_atl", "transport");
    for (const type of escorts) add("A", "nw_atl", type);
    for (const u of s.units) if (u.owner === "A") { u.moves = 0; u.m0 = 0; }
    return s;
  };
  const carriers = () => position(["carrier", "carrier", "carrier", "carrier"]);
  const cruisers = () => position(["carrier", "cruiser", "cruiser", "cruiser"]);
  /** The whole attack-move phase as the bot plays it, with the given engine module. */
  const phase = (engine: typeof import("./index"), s0: GameState): string[] => {
    const out: string[] = [];
    let s = s0;
    for (let i = 0; i < 100 && s.phase === "combat_move"; i++) {
      const a = engine.botAction(s);
      out.push(JSON.stringify(a));
      s = engine.apply(s, a);
    }
    return out;
  };
  const fresh = async () => { vi.resetModules(); return await import("./index"); };
  it("the same actions as a cold call, whichever position comes first", async () => {
    expect(carriers().units.map((u) => u.id)).toEqual(cruisers().units.map((u) => u.id));
    const cold = { carriers: phase(await fresh(), carriers()), cruisers: phase(await fresh(), cruisers()) };
    expect(cold.carriers).not.toEqual(cold.cruisers); // the two boards do call for different play
    const one = await fresh();
    expect(phase(one, carriers())).toEqual(cold.carriers);
    expect(phase(one, cruisers())).toEqual(cold.cruisers);
    expect(phase(one, carriers())).toEqual(cold.carriers);
    const two = await fresh();
    expect(phase(two, cruisers())).toEqual(cold.cruisers);
    expect(phase(two, carriers())).toEqual(cold.carriers);
    expect(phase(two, cruisers())).toEqual(cold.cruisers);
  });
});

describe("Axis bot: the road to a victory territory", () => {
  // Germany holds Turkey; the Levant (neutral, one infantry, 1 income) is the door to Egypt
  const turkey = (active: PowerId) => {
    const b = board(active);
    b.s.owners.anatolian_plateau = "G";
    b.s.credits.G = 20; b.s.credits.B = 20;
    b.add("N", "levant", "infantry");
    return b;
  };
  it("Germany enters the Levant from Turkey: it leads to Egypt", () => {
    const { s, add } = turkey("G");
    add("G", "anatolian_plateau", "infantry", 3); add("G", "anatolian_plateau", "artillery", 2); add("G", "anatolian_plateau", "tank", 1);
    add("B", "nile_delta", "infantry", 3);
    const { s: after, sent } = play(s);
    expect(sent.levant ?? 0).toBeGreaterThanOrEqual(2);
    expect(after.units.some((u) => u.owner === "G" && u.loc === "levant")).toBe(true);
  });
  it("the UK does not enter it from Egypt: the Allied seats value ground as before", () => {
    const { s, add } = turkey("B");
    add("B", "nile_delta", "infantry", 3); add("B", "nile_delta", "artillery", 2); add("B", "nile_delta", "tank", 1);
    add("G", "boot", "infantry", 3);
    const { sent } = play(s);
    expect(sent.levant).toBeUndefined();
  });
  it("troops one march behind join the head of the column, only as many as it takes", () => {
    const { s, add } = board("G", "noncombat");
    s.owners.anatolian_plateau = "G"; s.owners.levant = "G";
    add("G", "levant", "infantry", 1);
    add("G", "anatolian_plateau", "infantry", 12);
    add("B", "nile_delta", "infantry", 3);
    const { s: after } = play(s);
    const at = (loc: string) => after.units.filter((u) => u.owner === "G" && u.loc === loc).length;
    expect(at("levant")).toBeGreaterThanOrEqual(5);
    expect(at("anatolian_plateau")).toBeGreaterThanOrEqual(3);
  });
});
