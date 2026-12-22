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

/** Credits left once the bot's purchase phase is over. */
function banked(s: GameState): number {
  for (let i = 0; i < 40 && s.phase === "purchase"; i++) s = apply(s, botAction(s));
  return s.credits[s.active === "J" ? "J" : s.active];
}
describe("bot: bank for the neutral fee (#267 item 2)", () => {
  // Japan has 10 credits and a loaded transport a sail from Indonesia (a neutral victory city held by 3 infantry)
  const indonesia = (boat: boolean) => {
    const { s, add } = board("J", "purchase");
    s.credits.J = 10;
    add("N" as PowerId, "spice_archipelago", "infantry", 3);
    add("J", "rising_isles", "infantry", 2);
    if (boat) { const [tr] = add("J", "s_china", "transport"); add("J", "s_china", "tank", 1, tr); }
    return s;
  };
  it("keeps the 3-credit fee when a transport can reach a neutral victory city", () => {
    expect(banked(indonesia(true))).toBeGreaterThanOrEqual(3);
  });
  it("spends it when nothing can reach one", () => {
    expect(banked(indonesia(false))).toBeLessThan(3);
  });
});

describe("bot: Germany counters beachheads and spares Moscow long odds (#267 item 3)", () => {
  // Germany's field army in Ukraine faces Moscow's 20 infantry and 2 artillery: 5 tanks forecast about 69%, 7 about 98%
  const moscow = (tanks: number, italy = false) => {
    const { s, add } = board("G", "combat_move");
    s.owners.black_earth = "G";
    s.owners.baltic_coast = "G";
    add("G", "black_earth", "tank", tanks);
    add("G", "black_earth", "infantry", 10);
    add("G", "black_earth", "artillery", 4);
    add("G", "rhineland", "infantry", 8);
    add("G", "rhineland", "artillery", 3);
    add("G", "rhineland", "tank", 4);
    add("G", "gaulmark", "infantry", 3);
    add("R", "muscovy", "infantry", 20);
    add("R", "muscovy", "artillery", 2);
    if (italy) { s.owners.boot = "A"; add("A", "boot", "infantry", 3); add("A", "boot", "tank", 2); }
    return s;
  };
  it("doesn't storm Moscow at about 69%", () => {
    expect(sent(moscow(5), "muscovy")).toBe(0);
  });
  it("storms it at about 98%", () => {
    expect(sent(moscow(7), "muscovy")).toBeGreaterThanOrEqual(20);
  });
  it("throws a US landing off Italy before it storms Moscow", () => {
    const first = orders(moscow(7, true)).find(([to]) => to === "boot" || to === "muscovy");
    expect(first?.[0]).toBe("boot");
  });
});

/** Everything the bot buys in one purchase phase. */
function shopping(s: GameState): string[] {
  const out: string[] = [];
  for (let i = 0; i < 40 && s.phase === "purchase"; i++) {
    const a = botAction(s);
    if (a.type === "buy") for (let k = 0; k < a.n; k++) out.push(a.unit);
    s = apply(s, a);
  }
  return out;
}
describe("bot: sealift to match the tanks (#267 item 4)", () => {
  // Britain's home army: 8 infantry and 4 tanks with no boat in the Atlantic, and India's army at the front
  const britain = (boats: number) => {
    const { s, add } = board("B", "purchase", 3);
    s.credits.B = 30;
    add("B", "brit_isles", "infantry", 8);
    add("B", "brit_isles", "tank", 4);
    add("B", "raj", "infantry", 6);
    add("B", "ne_atl", "battleship");
    add("B", "ne_atl", "destroyer", 2);
    add("G", "gaulmark", "infantry", 4);
    if (boats) add("B", "approaches", "transport", boats);
    return s;
  };
  it("buys transports for a home army stranded on an island", () => {
    expect(shopping(britain(0)).filter((u) => u === "transport").length).toBeGreaterThanOrEqual(2);
  });
  it("buys none once every tank has a boat", () => {
    expect(shopping(britain(6)).filter((u) => u === "transport").length).toBe(0);
  });
});

describe("bot: ships deploy where the troops wait (#267 item 5)", () => {
  // US troops wait on the East Coast for Europe; a few on the West Coast
  const usa = () => {
    const { s, add } = board("A", "deploy", 3);
    add("A", "atl_seaboard", "infantry", 8);
    add("A", "atl_seaboard", "tank", 3);
    add("A", "pacific_slope", "infantry", 2);
    add("J", "rising_isles", "infantry", 4);
    add("J", "japan_sea", "battleship");
    s.reserve.A = ["transport", "transport"];
    return s;
  };
  it("puts new US transports in the Atlantic", () => {
    let s = usa();
    const seas: string[] = [];
    for (let i = 0; i < 6 && s.phase === "deploy"; i++) {
      const a = botAction(s);
      if (a.type === "deploy") seas.push(a.sea ?? a.at);
      s = apply(s, a);
    }
    expect(seas).toEqual(["nw_atl", "nw_atl"]);
  });
});

describe("bot: Allied behaviours (#267 item 6)", () => {
  it("the US spends heavily on transports for its East Coast army", () => {
    const s = newGame(1);
    s.active = "A"; s.phase = "purchase"; s.credits.A = 40;
    s.heldHubs = Object.keys(facilityMap(s)).filter((id) => s.owners[id] === "A");
    expect(shopping(s).filter((u) => u === "transport").length).toBeGreaterThanOrEqual(3);
  });
  it("the UK keeps two on Egypt instead of raiding next door with them", () => {
    const { s, add } = board("B", "combat_move");
    s.owners.levant = "J";
    add("B", "nile_delta", "infantry", 3);
    add("J", "levant", "infantry", 1);
    expect(sent(s, "levant")).toBe(0);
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
