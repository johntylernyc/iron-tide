// Bot decisions from the 0.4.5 agent games (#267, plan #278): each test is one behaviour the agents had and the bots lacked.
import { describe, expect, it } from "vitest";
import { apply, botAction, facilityMap, newGame, type GameState, type PowerId, type UnitType } from "./index";

const speed = (t: UnitType) => ({ tank: 2, fighter: 4, bomber: 6, transport: 2, destroyer: 3, cruiser: 3, battleship: 2, carrier: 2, submarine: 2 } as Record<string, number>)[t] ?? 1;
function board(active: PowerId, phase: GameState["phase"], round = 6) {
  const s = newGame(1);
  s.units = [];
  s.active = active;
  s.phase = phase;
  s.round = round;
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
/** Every move the bot orders until the phase ends, as [destination, unit count]. */
function orders(s: GameState, phase: GameState["phase"] = s.phase): [string, number][] {
  const out: [string, number][] = [];
  for (let i = 0; i < 80 && s.phase === phase && !s.winner; i++) {
    const a = botAction(s);
    if (a.type === "move") out.push([a.to, a.unitIds.length]);
    s = apply(s, a);
  }
  return out;
}
const sent = (s: GameState, loc: string) => orders(s).filter(([to]) => to === loc).reduce((n, [, k]) => n + k, 0);

describe("bot: mass, then strike a victory city (#267 item 1)", () => {
  // Japan's stack in Burma against India's garrison: 4 tanks and 4 infantry forecast about 68%, 6 tanks about 99%
  const india = (tanks: number, round = 6) => {
    const { s, add } = board("J", "combat_move", round);
    s.owners.irrawaddy = "J";
    add("J", "irrawaddy", "tank", tanks);
    add("J", "irrawaddy", "infantry", 4);
    add("B", "raj", "infantry", 9);
    add("B", "raj", "artillery", 1);
    return s;
  };
  it("waits when a big stack's forecast is well short of 90%", () => {
    expect(sent(india(4), "raj")).toBe(0);
  });
  it("goes in with everything once the forecast is about 90% or better", () => {
    expect(sent(india(6), "raj")).toBeGreaterThanOrEqual(8);
  });
});

describe("bot: playing the clock (#267 item 1)", () => {
  // a US army in Iberia faces France's four German infantry; Germany has eight more at home
  const france = (round: number) => {
    const { s, add } = board("G", "noncombat", round);
    s.owners.iberian_mesa = "A";
    add("G", "gaulmark", "infantry", 4);
    add("G", "rhineland", "infantry", 8);
    add("G", "rhineland", "tank", 2);
    add("A", "iberian_mesa", "infantry", 4);
    add("A", "iberian_mesa", "artillery", 2);
    return s;
  };
  it("garrisons a held victory city more firmly in the last three rounds", () => {
    expect(sent(france(15), "gaulmark")).toBeGreaterThan(sent(france(6), "gaulmark"));
  });
});
