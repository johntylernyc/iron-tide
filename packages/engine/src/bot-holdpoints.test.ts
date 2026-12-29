// What the bot does about keeping a victory territory (0.4.9, rule A-02): one concentrated attack instead of two that
// capture nothing, no clearing without a ground unit to occupy, enough troops to outlast the reply, and reinforcement.
import { describe, expect, it } from "vitest";
import { apply, botAction, def, facilityMap, hostileAt, newGame, powerTeam, RULES, simulateBattle, type GameState, type PowerId, type UnitType } from "./index";

function board(active: PowerId, phase: GameState["phase"] = "combat_move") {
  const s = newGame(1, { research: false });
  s.units = [];
  s.active = active;
  s.phase = phase;
  s.round = 5;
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
  const boat = (owner: PowerId, loc: string, ...cargo: UnitType[]) => {
    const [tr] = add(owner, loc, "transport");
    for (const c of cargo) add(owner, loc, c, 1, tr);
  };
  /** Big garrisons on every other enemy or neutral territory, so only the ones under test are worth attacking. */
  const garrison = () => {
    for (const r of Object.keys(RULES.regions)) {
      if (s.owners[r] !== "N" && powerTeam(s.owners[r] as PowerId) === powerTeam(active)) continue;
      if (!s.units.some((u) => u.loc === r)) add(s.owners[r] as PowerId, r, "infantry", 25);
    }
  };
  return { s, add, boat, garrison };
}
/** Plays one phase strictly (a refused action throws): the state after it and what was sent where. */
function play(s0: GameState) {
  const phase = s0.phase, sent: Record<string, number> = {}, attacks: { loc: string; hold: number }[] = [];
  let s = s0;
  for (let i = 0; i < 120 && s.phase === phase && s.active === s0.active; i++) {
    const a = botAction(s);
    if (a.type === "endPhase" && phase === "combat_move") for (const loc of Object.keys(RULES.regions)) {
      if (!hostileAt(s, loc, powerTeam(s.active)).length || !s.units.some((u) => u.owner === s.active && u.loc === loc)) continue;
      let hold = 0;
      for (let k = 0; k < 100; k++) {
        const one = simulateBattle({ ...s, rng: (s.rng + 7919 * k) >>> 0 }, loc, 1);
        if (one.win && Object.keys(one.attSurv).some((x) => def(x as UnitType).dom === "land")) hold += 0.01;
      }
      attacks.push({ loc, hold });
    }
    s = apply(s, a);
    if (a.type === "move") sent[a.to] = (sent[a.to] ?? 0) + a.unitIds.length;
  }
  expect(s.phase === phase && s.active === s0.active).toBe(false); // the phase always ends
  return { s, sent, attacks };
}

describe("bot: concentrate on one victory territory", () => {
  // agent game 807: the US beat all 22 defenders of France and Italy with only fighters left, and captured neither
  const landings = (boats: number) => {
    const { s, add, boat, garrison } = board("A");
    for (let i = 0; i < boats; i++) boat("A", "med_w", "infantry", "tank");
    add("G", "gaulmark", "infantry", 5);
    add("G", "boot", "infantry", 5);
    garrison();
    return s;
  };
  it("lands everything on one when half on each would capture neither for sure", () => {
    const { attacks } = play(landings(4));
    expect(attacks).toHaveLength(1);
    expect(attacks[0]!.hold).toBeGreaterThanOrEqual(0.75);
  });
  it("takes on both when there is enough for both", () => {
    const { attacks } = play(landings(9));
    expect(attacks.map((a) => a.loc).sort()).toEqual(["boot", "gaulmark"]);
    for (const a of attacks) expect(a.hold).toBeGreaterThanOrEqual(0.75);
  });
});

describe("bot: clearing a victory territory is not capturing it", () => {
  // agent games 856 and 862: the US cleared Italy, France and India with no ground unit left. Two infantry lead four
  // fighters here: cheapest first, they clear Italy 94% of the time and capture it 20% of the time
  const italy = (russians: string | null) => {
    const { s, add, garrison } = board("A");
    s.owners.danube = "A";
    add("A", "danube", "infantry", 2); add("A", "danube", "fighter", 4);
    add("G", "boot", "infantry", 5);
    if (russians) { s.owners[russians] = "R"; add("R", russians, "infantry", 3); }
    garrison();
    return s;
  };
  it("with nobody to follow, it attacks so that a ground unit is left", () => {
    for (const s of [italy(null), italy("black_earth")]) { // no Russians, or Russians out of reach
      const { attacks } = play(s);
      expect(attacks.map((a) => a.loc)).toEqual(["boot"]);
      expect(attacks[0]!.hold).toBeGreaterThanOrEqual(0.7);
    }
  });
  it("with an ally next to move who can walk in, the surest clearing will do", () => {
    const { s: end, attacks } = play(italy("anatolian_plateau"));
    expect(attacks.map((a) => a.loc)).toEqual(["boot"]);
    expect(end.lossOrders?.boot).toBeUndefined();
    expect(simulateBattle(end, "boot", 200).win).toBeGreaterThanOrEqual(0.85);
  });
  /** Two US infantry and four fighters beside a victory territory held by five infantry; `ally` places the Russians. */
  const clearing = (from: string, loc: string, ally?: (b: ReturnType<typeof board>) => void) => {
    const b = board("A");
    b.s.owners[from] = "A"; b.s.owners[loc] = loc === "raj" ? "J" : "G";
    b.add("A", from, "infantry", 2); b.add("A", from, "fighter", 4);
    b.add(loc === "raj" ? "J" : "G", loc, "infantry", 5);
    ally?.(b);
    b.garrison();
    return play(b.s).s;
  };
  it("France cleared by the US is Russia's to occupy", () => {
    const s = clearing("iberian_mesa", "gaulmark", ({ s, add }) => { s.owners.danube = "R"; add("R", "danube", "infantry", 3); });
    expect(s.units.filter((u) => u.owner === "A" && u.loc === "gaulmark").length).toBe(6);
    expect(s.lossOrders?.gaulmark).toBeUndefined();
  });
  it("India with no Russians near is not: a ground unit has to be left", () => {
    const s = clearing("irrawaddy", "raj");
    expect(s.units.filter((u) => u.owner === "A" && u.loc === "raj").length).toBe(6);
    expect(s.lossOrders?.raj?.at(-1)).toBe("infantry");
  });
  it("Russian troops afloat count only when they can legally land", () => {
    const france = (zone: string, owner: PowerId = "R", ...escort: [PowerId, string, UnitType][]) => clearing("iberian_mesa", "gaulmark", ({ add }) => {
      const [tr] = add(owner, zone, "transport");
      add("R", zone, "infantry", 1, tr);
      for (const [p, z, type] of escort) add(p, z, type);
    }).lossOrders?.gaulmark?.at(-1);
    expect(france("ne_atl")).toBeUndefined(); // a sail away: they follow
    expect(france("ne_atl", "B")).toBe("infantry"); // Britain's transport doesn't sail in Russia's turn
    expect(france("approaches", "R", ["G", "approaches", "destroyer"], ["G", "n_sea", "destroyer"], ["G", "med_w", "destroyer"])).toBe("infantry"); // enemy ships off every beach
  });
  it("aircraft fall before the last troops when that is what captures it", () => {
    const { s, add, garrison } = board("A");
    s.owners.danube = "A";
    add("A", "danube", "infantry", 2); add("A", "danube", "tank", 1); add("A", "danube", "fighter", 3);
    add("G", "boot", "infantry", 4);
    garrison();
    const { s: end, attacks } = play(s);
    expect(attacks.map((a) => a.loc)).toEqual(["boot"]);
    expect(end.lossOrders?.boot?.at(-1)).toBe("tank");
    const plain = simulateBattle({ ...end, lossOrders: {} }, "boot", 200), kept = simulateBattle(end, "boot", 200);
    expect(kept.attSurv.tank ?? 0).toBeGreaterThan(plain.attSurv.tank ?? 0);
  });
});

describe("bot: enough to outlast the reply", () => {
  // Britain walks into empty Egypt; Germany, next to move, has troops beside it
  const egypt = (germans: number) => {
    const { s, add, garrison } = board("B");
    s.owners.nile_delta = "G"; s.owners.levant = "G"; s.owners.rift_highlands = "B";
    add("B", "rift_highlands", "infantry", 8);
    if (germans) add("G", "levant", "infantry", germans);
    const before = s.units.length;
    garrison();
    if (!germans) s.units = s.units.filter((u, i) => i < before || u.loc !== "levant");
    s.units = s.units.filter((u) => u.loc !== "nile_delta");
    return s;
  };
  it("one unit walks in when nothing can answer, more when Germany can", () => {
    const calm = play(egypt(0)).sent.nile_delta ?? 0, pressed = play(egypt(4)).sent.nile_delta ?? 0;
    expect(calm).toBe(1);
    expect(pressed).toBeGreaterThanOrEqual(3);
  });
});

describe("bot: two enemy seats in the reply", () => {
  // Germany walks into empty France with the US in Spain and Russians on boats off Ireland to follow
  const france = (us: boolean, russia: boolean) => {
    const { s, add, boat, garrison } = board("G");
    s.owners.gaulmark = "A"; s.owners.iberian_mesa = "A";
    add("G", "rhineland", "infantry", 30);
    if (us) add("A", "iberian_mesa", "infantry", 6); else add("A", "iberian_mesa", "aa_gun", 1);
    if (russia) for (let i = 0; i < 3; i++) boat("R", "ne_atl", "infantry", "infantry");
    garrison();
    s.units = s.units.filter((u) => u.loc !== "gaulmark");
    return play(s).sent.gaulmark ?? 0;
  };
  it("sends more when the US and then Russia can both answer than for either alone", () => {
    const both = france(true, true);
    expect(both).toBeGreaterThan(france(true, false));
    expect(both).toBeGreaterThan(france(false, true));
  });
});

describe("bot: reinforce the victory territory it holds", () => {
  it("a point captured this turn comes before a richer one, and each gets what it needs", () => {
    const { s, add } = board("B", "noncombat");
    // Egypt was just taken with one unit; the Congo reserve can reach it. India is short as well, with its own reserve
    s.takenThisTurn = ["nile_delta"];
    add("B", "nile_delta", "infantry", 1);
    add("B", "rift_highlands", "infantry", 6);
    s.owners.levant = "G"; add("G", "levant", "infantry", 3);
    add("B", "raj", "infantry", 2); s.owners.irrawaddy = "J"; add("J", "irrawaddy", "infantry", 5);
    s.owners.iranian_plateau = "B"; add("B", "iranian_plateau", "infantry", 5);
    const first = botAction(s);
    expect(first.type === "move" && first.to).toBe("nile_delta");
    const { s: end } = play(s);
    expect(end.units.filter((u) => u.loc === "nile_delta").length).toBeGreaterThanOrEqual(3);
    expect(end.units.filter((u) => u.loc === "raj").length).toBeGreaterThanOrEqual(5);
  });
  it("new troops go to the factory that is a threatened victory territory before another threatened factory", () => {
    const { s, add } = board("R", "deploy");
    // Moscow and the Urals both have an army at the door
    add("R", "muscovy", "infantry", 3); add("R", "ural_belt", "infantry", 1);
    s.owners.black_earth = "G"; add("G", "black_earth", "tank", 5);
    s.owners.volga = "G"; add("G", "volga", "infantry", 4);
    s.reserve.R = ["infantry"];
    const a = botAction(s);
    expect(a.type === "deploy" && a.at).toBe("muscovy");
  });
});

describe("bot: away from victory territories nothing changes", () => {
  // Japan's whole first turn, five battles in it, with the two neutral victory territories it could go for held in force
  it("plays an ordinary turn action for action like the 0.4.8 bot", () => {
    let s = newGame(1, { research: false });
    for (const loc of ["inland_dynasty", "spice_archipelago"]) for (let i = 0; i < 25; i++) s.units.push({ id: `${loc}${i}`, type: "infantry", owner: "N", loc, dmg: 0, moves: 1, m0: 1, from: loc } as GameState["units"][number]);
    const out: string[] = [];
    for (let i = 0; i < 200 && s.active === "J"; i++) {
      const a = botAction(s) as Record<string, any>;
      out.push([a.type, a.to ?? a.at ?? a.loc ?? a.unit, a.unitIds?.length].filter((x) => x !== undefined).join(" "));
      s = apply(s, a as Parameters<typeof apply>[1]);
    }
    // recorded from the 0.4.8 bot (dcc37b4); A-03 (the Axis masses on the road to a victory territory) adds two support moves:
    // the infantryman in Korea steps up to Manchuria, the head of the road to India, and the gun he relieves there goes to the port
    expect(out).toEqual([
      "buy transport", "buy transport", "buy mobile_aa_gun", "endPhase",
      "move japan_sea 2", "move e_china 1", "move luzon 2", "move siberian_waste 8", "move siberian_waste 1", "move bengal 1", "move bengal 1",
      "move kamchatka 2", "move e_china 1", "move e_china 2", "move japan_sea 1", "move kamchatka 2", "move kamchatka 1", "move muscovy 1", "endPhase",
      "fight luzon", "fight luzon", "fight kamchatka", "fight siberian_waste", "fight bengal", "endPhase",
      "move manchu_steppe 1", "move manchu_steppe 1", "move finland 1", "move manchu_steppe 1", "move hermit_peninsula 1", "move e_china 1", "move e_china 1", "move e_china 1", "move e_china 1", "move e_china 1", "endPhase",
      "deploy rising_isles", "deploy rising_isles", "deploy rising_isles", "endPhase",
    ]);
  });
});
