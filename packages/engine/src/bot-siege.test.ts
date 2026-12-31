// A capital about to be stormed (0.4.9, the tank rush on Moscow): Russia calls its troops home and buys infantry, and the
// UK and the US fly fighters in. While no capital is in danger none of it changes a decision.
import { describe, expect, it } from "vitest";
import { liftsSiege, siegeGuards, siegeOdds, siegeOf, siegeWing, siegeWingStep } from "./ai";
import { apply, botAction, def, facilityMap, newGame, type Action, type GameState, type PowerId, type UnitType } from "./index";

/** Moscow with `men` infantry, and `tanks` German tanks beside it in Ukraine. */
function board(active: PowerId, phase: GameState["phase"], men: number, tanks: number) {
  const s = newGame(1, { research: false });
  s.units = [];
  s.active = active;
  s.phase = phase;
  s.round = 2;
  s.owners.black_earth = "G";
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
  add("R", "muscovy", "infantry", men);
  add("G", "black_earth", "tank", tanks);
  add("G", "black_earth", "infantry", 4);
  return { s, add };
}
/** The bot's actions to the end of the phase, played strictly (a refused action throws). */
function play(s: GameState) {
  const phase = s.phase, out: Action[] = [];
  for (let i = 0; i < 80 && s.phase === phase; i++) { const a = botAction(s); out.push(a); s = apply(s, a); }
  return { s, out };
}
const at = (s: GameState, loc: string, owner: PowerId) => s.units.filter((u) => u.loc === loc && u.owner === owner);
const danger = (s: GameState) => { const g = siegeOf(s, "muscovy")!; return siegeOdds(g, siegeGuards(s, g)); };

describe("bot: a besieged capital", () => {
  it("measures the danger with arithmetic: the strongest single enemy power against those who stand there", () => {
    expect(danger(board("R", "purchase", 12, 9).s)).toBeGreaterThan(1);
    expect(danger(board("R", "purchase", 30, 3).s)).toBeLessThan(0.6);
  });

  it("Russia buys infantry for every place in Moscow, not tanks", () => {
    const buys = (men: number, tanks: number) => {
      const { s } = board("R", "purchase", men, tanks);
      s.credits.R = 24;
      return play(s).s.reserve.R;
    };
    const besieged = buys(12, 9);
    expect(besieged.slice(0, 5)).toEqual(Array(5).fill("infantry"));
    expect(besieged).not.toContain("tank");
    expect(besieged).not.toContain("mobile_aa_gun");
    expect(buys(30, 3)).toContain("tank");
  });

  it("Russia brings home all that can reach Moscow, except what keeps Japan out", () => {
    const { s, add } = board("R", "noncombat", 12, 9);
    add("R", "ural_belt", "infantry", 3);
    add("R", "volga", "infantry", 2);
    add("R", "caucasian_spine", "tank", 1);
    expect(at(play(s).s, "muscovy", "R")).toHaveLength(18);

    // one infantry keeps Japan out of the Urals
    const urals = (men: number) => {
      const { s, add } = board("R", "noncombat", men, 9);
      add("R", "ural_belt", "infantry", 3);
      s.owners.siberian_waste = "J";
      add("J", "siberian_waste", "infantry", 1);
      const end = play(s).s;
      return [at(end, "ural_belt", "R").length, at(end, "muscovy", "R").length - men];
    };
    expect(urals(20)).toEqual([1, 2]);
  });

  it("Russia's garrison makes no side attack that leaves Moscow open, and makes it when Moscow is safe", () => {
    const attack = (men: number, tanks: number) => {
      const { s, add } = board("R", "combat_move", men, tanks);
      s.owners.finland = "G";
      add("G", "finland", "infantry", 1);
      return play(s).s.units.filter((u) => u.owner === "R" && u.loc !== "muscovy").length;
    };
    expect(attack(14, 9)).toBe(0);
    expect(attack(30, 3)).toBeGreaterThan(0);
  });

  it("the UK flies in fighters that can reach Moscow, and leaves them at home when Moscow is safe", () => {
    const fly = (men: number, tanks: number) => {
      const { s, add } = board("B", "noncombat", men, tanks);
      s.round = 3;
      add("B", "brit_isles", "infantry", 10);
      add("B", "brit_isles", "fighter", 2);
      return at(play(s).s, "muscovy", "B").length;
    };
    expect(fly(16, 8)).toBe(2);
    expect(fly(30, 3)).toBe(0);
  });

  it("a fighter that London needs stays there", () => {
    const fly = (landing: boolean) => {
      const { s, add } = board("B", "noncombat", 16, 8);
      s.round = 3;
      add("B", "brit_isles", "infantry", 2);
      add("B", "brit_isles", "fighter", 1);
      if (landing) {
        const [tr] = add("G", "n_sea", "transport");
        add("G", "n_sea", "tank", 1, tr);
        add("G", "n_sea", "infantry", 1, tr);
      }
      return at(play(s).s, "muscovy", "B").length;
    };
    expect(fly(true)).toBe(0);
    expect(fly(false)).toBe(1);
  });

  it("a counterattack that would probably not clear the besiegers does not release Moscow's guard; one that would does", () => {
    const left = (men: number, guns: number, tanks: number) => {
      const { s, add } = board("R", "combat_move", men, tanks);
      add("R", "muscovy", "artillery", guns);
      expect(danger(s)).toBeGreaterThan(0.9);
      return play(s).s.units.filter((u) => u.owner === "R" && u.loc !== "muscovy").length;
    };
    // all of Moscow against Ukraine wins about seven times in ten: better than even, not enough
    expect(left(18, 3, 10)).toBe(0);
    expect(left(14, 6, 10)).toBe(0);
    // about 99%
    expect(left(14, 9, 10)).toBeGreaterThan(15);
  });

  it("a follow-up the rules refuse is no part of the counterattack", () => {
    const lifts = (spent: boolean) => {
      const { s, add } = board("R", "combat_move", 14, 10);
      const guns = add("R", "muscovy", "artillery", 9), men = at(s, "muscovy", "R").filter((u) => u.type === "infantry").map((u) => u.id);
      if (spent) for (const u of s.units) if (guns.includes(u.id)) u.moves = 0;
      const send = (unitIds: string[]): Action => ({ type: "move", unitIds, to: "black_earth" });
      if (spent) expect(() => apply(s, send(guns))).toThrow();
      // the infantry goes first and the guns are to follow; without them it does not clear
      return liftsSiege(s, siegeOf(s, "muscovy")!, send(men), (v) => (at(v, "muscovy", "R").some((u) => guns.includes(u.id)) ? send(guns) : { type: "endPhase" }));
    };
    expect(lifts(false)).toBe(true);
    expect(lifts(true)).toBe(false);
  });

  it("an attack on Siberia does not release the guard while Germany in Ukraine is then the stronger threat", () => {
    // Japan's 16 tanks in Siberia are the strongest threat to Moscow, Germany's 10 in Ukraine the next
    const setup = () => {
      const b = board("R", "combat_move", 12, 10);
      b.s.owners.siberian_waste = "J";
      b.add("J", "siberian_waste", "tank", 16);
      return { ...b, guard: b.add("R", "muscovy", "tank", 4) };
    };
    const { s, add, guard } = setup();
    const lifts = (v: GameState, unitIds: string[]) => {
      const a: Action = { type: "move", unitIds, to: "siberian_waste" };
      expect(siegeOf(v, "muscovy")!.by).toBe("J");
      expect(danger(v)).toBeGreaterThan(0.9);
      apply(v, a); // a legal move
      return liftsSiege(v, siegeOf(v, "muscovy")!, a, () => ({ type: "endPhase" }));
    };
    // part of the garrison: too few to clear Siberia
    expect(lifts(s, guard)).toBe(false);
    // an army from the Volga strong enough to clear it still leaves Germany at the door
    const army = add("R", "volga", "tank", 30);
    expect(lifts(s, army)).toBe(false);
    // with Germany gone the same attack lifts the siege
    expect(lifts({ ...s, units: s.units.filter((u) => u.owner !== "G") }, army)).toBe(true);
    // and the bot itself keeps the guard at home
    expect(at(play(setup().s).s, "muscovy", "R")).toHaveLength(16);
  });

  it("the US counts the Russians next door who can march in first, not infantry Russia has yet to buy", () => {
    const flies = (active: "A" | "B", credits: number, at?: string) => {
      const { s, add } = board(active, "noncombat", 12, 7);
      s.round = 3;
      s.credits.R = credits;
      add(active, "brit_isles", "infantry", 10);
      add(active, "brit_isles", "fighter", 2);
      if (at) for (const id of add("R", at, "infantry", 8)) s.units.find((u) => u.id === id)!.moves = 0; // spent on Russia's last turn
      return siegeWingStep(s)?.type === "move";
    };
    expect(flies("A", 0)).toBe(true);
    expect(flies("A", 60)).toBe(true);
    expect(flies("A", 0, "ural_belt")).toBe(false);
    expect(flies("A", 0, "siberian_waste")).toBe(true); // too far to be there in time
    expect(flies("B", 0, "ural_belt")).toBe(true); // Germany moves before Russia does
  });

  it("the support moves do not take Moscow's garrison out again, its fighters and the tanks just called home included", () => {
    // the Urals or the Caucasus is short of defenders too, and Moscow's fighters could fly there
    const boards: { round: number; men: number; tanks: number; foot: number; others: [string, UnitType, number][] }[] = [
      { round: 6, men: 9, tanks: 7, foot: 2, others: [["muscovy", "tank", 3], ["caucasian_spine", "fighter", 2], ["ural_belt", "tank", 3], ["baltic_coast", "tank", 2]] },
      { round: 6, men: 8, tanks: 5, foot: 0, others: [["muscovy", "artillery", 1], ["kamchatka", "infantry", 3], ["volga", "infantry", 2], ["siberian_waste", "tank", 3], ["siberian_waste", "fighter", 1]] },
    ];
    for (const { round, men, tanks, foot, others } of boards) {
      const { s, add } = board("R", "noncombat", men, tanks);
      s.units = s.units.filter((u) => u.owner !== "G" || u.type !== "infantry");
      s.round = round;
      add("G", "black_earth", "infantry", foot);
      add("R", "muscovy", "fighter", 3);
      for (const [loc, type, n] of others) add("R", loc, type, n);
      let v = s;
      for (let i = 0; i < 80 && v.phase === "noncombat"; i++) {
        const a = botAction(v), out = a.type === "move" && a.unitIds.some((id) => at(v, "muscovy", "R").some((u) => u.id === id));
        v = apply(v, a);
        if (out) expect(danger(v)).toBeLessThanOrEqual(0.9);
      }
      expect(v.phase).not.toBe("noncombat");
    }
  });

  it("holds the fighters of an ally in a besieged capital, not its bombers", () => {
    const { s, add } = board("A", "noncombat", 12, 8);
    const [f] = add("A", "muscovy", "fighter"), [b] = add("A", "muscovy", "bomber");
    expect(siegeWing(s).has(f!)).toBe(true);
    expect(siegeWing(s).has(b!)).toBe(false);
  });
});
