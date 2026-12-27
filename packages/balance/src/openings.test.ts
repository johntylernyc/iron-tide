import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { RULES, apply, botStep, facilityMap, isSea, moveTargets, newGame, powerTeam, simulateBattle, unlandedTransports, type GameState, type PowerId, type Unit } from "@game/engine";
import { checkOpenings, lineFor, pickLine, resolveStep, Script, type Openings, type Step } from "./openings";
import { playGame, reseed, styleFor } from "./game";
import { threatOf } from "./threats";

const example = JSON.parse(readFileSync(new URL("../openings/example.json", import.meta.url), "utf8")) as Openings;
const skilled = JSON.parse(readFileSync(new URL("../openings/skilled-v2.json", import.meta.url), "utf8")) as Openings;
const v1 = JSON.parse(readFileSync(new URL("../openings/skilled-v1.json", import.meta.url), "utf8")) as Openings;
/** A power's turn at the start of the war, in the phase asked for. */
function seat(p: PowerId, phase: GameState["phase"], seed = 7): GameState {
  const s = newGame(seed, { research: false });
  s.active = p; s.phase = phase;
  s.heldHubs = Object.keys(facilityMap(s)).filter((h) => s.owners[h] === p);
  for (const u of s.units) if (u.owner === p) { u.moves = u.m0 = RULES.units[u.type].move; u.from = u.loc; }
  return s;
}
const at = (s: GameState, loc: string, p: PowerId) => s.units.filter((u: Unit) => u.loc === loc && u.owner === p);
const done = (s: GameState, x: Step) => { const r = resolveStep(s, x); if ("why" in r) throw new Error(r.why); return r; };

describe("opening files", () => {
  it("accepts the example and refuses what could never run", () => {
    expect(() => checkOpenings(example)).not.toThrow();
    for (const f of [skilled, v1]) expect(() => checkOpenings(f)).not.toThrow();
    const one = (step: unknown) => () => checkOpenings({ powers: { G: { a: { rounds: { "1": [step as Step] } } } } });
    expect(one({ attack: { to: "egypt" } })).toThrow(/unknown place/);
    expect(one({ attack: { to: "nile_delta", odds: 1 } })).toThrow(/no field odds/);
    expect(one({ attack: { to: "nile_delta", units: { tanks: 1 } } })).toThrow(/bad unit count/);
    expect(one({ atack: { to: "nile_delta" } })).toThrow(/exactly one of/);
    expect(one({ type: "endPhase" })).toThrow(/name its phase/);
    expect(one({ buy: { facility: 1, infantry: 2 } })).not.toThrow();
  });
  it("picks the same line for a seed every time, and uses every line", () => {
    const seen = new Set<string>();
    for (let i = 1; i <= 60; i++) { const l = pickLine(example, i, "G")!; expect(pickLine(example, i, "G")).toBe(l); seen.add(l); }
    expect(seen.size).toBe(2);
    expect(pickLine({ powers: {} }, 1, "G")).toBeNull();
  });
});

describe("opening steps", () => {
  it("buys in order for as long as the credits last", () => {
    const s = seat("G", "purchase"); s.credits.G = 20;
    const r = done(s, { buy: { tank: 2, infantry: 5 } });
    expect(r.state.reserve.G).toEqual(["tank", "tank", "infantry"]);
    expect(r.partial).toBe(true);
    expect(done(seat("G", "purchase"), { buy: { facility: 1, infantry: 1 } }).state.facilityReserve?.G).toBe(1);
  });
  it("attacks with the named units, and not when the odds are short", () => {
    const s = seat("G", "combat_move");
    const r = done(s, { attack: { from: ["vistula", "danube"], to: "black_earth", units: { infantry: 3, artillery: 9 } } });
    expect(at(r.state, "black_earth", "G").map((u) => u.type).sort()).toEqual([...Array(4).fill("artillery"), ...Array(3).fill("infantry")]);
    expect(r.partial).toBe(true);
    const win = simulateBattle(r.state, "black_earth", 200).win;
    expect(resolveStep(s, { attack: { from: "vistula", to: "black_earth", units: { infantry: 1 }, min_win: 0.9 } })).toEqual({ why: "odds" });
    expect("why" in resolveStep(s, { attack: { from: ["vistula", "danube"], to: "black_earth", units: { infantry: 3, artillery: 9 }, min_win: win } })).toBe(false);
  });
  it("says why a neutral or a friendly target can't be attacked", () => {
    const s = seat("J", "combat_move"); s.credits.J = 0;
    expect(resolveStep(s, { attack: { to: "mekong_delta" } })).toEqual({ why: "cost" });
    expect(resolveStep(s, { attack: { to: "hermit_peninsula" } })).toEqual({ why: "held" });
  });
  it("lands two transports' troops together and leaves attack moves able to end", () => {
    const s = seat("J", "combat_move");
    const r = done(s, { land: { to: "luzon", units: { infantry: 2 } } });
    expect(unlandedTransports(r.state)).toEqual([]);
    expect(() => apply(r.state, { type: "endPhase" })).not.toThrow();
    let g = s; for (const a of r.actions) g = apply(g, a); // the actions alone reach the same position
    expect(g.units).toEqual(r.state.units);
    expect(at(r.state, "luzon", "J")).toHaveLength(2);
    s.units.push({ id: "extra", type: "transport", owner: "J", loc: "s_china", dmg: 0, moves: 2, m0: 2, from: "s_china" });
    expect(at(done(s, { land: { from: "treaty_coast", to: "luzon", units: { infantry: 3, artillery: 1 } } }).state, "luzon", "J")).toHaveLength(4);
  });
  it("a held territory's units stay all turn, whatever the bot would do", () => {
    let s = seat("G", "combat_move");
    const was = at(s, "gaulmark", "G").map((u) => u.id).sort();
    s = done(s, { hold: { at: "gaulmark" } }).state;
    while (s.active === "G" && !s.winner) s = botStep(s)!.state;
    expect(at(s, "gaulmark", "G").map((u) => u.id).sort()).toEqual(expect.arrayContaining(was));
  });
  it("counts units per origin with split", () => {
    const r = done(seat("J", "combat_move"), { attack: { to: "siberian_waste", split: { manchu_steppe: { infantry: 6, artillery: 2 }, rising_isles: { fighter: 2 } } } });
    expect(r.partial).toBe(false);
    expect(at(r.state, "siberian_waste", "J").map((u) => `${u.from} ${u.type}`).sort()).toEqual([...Array(2).fill("manchu_steppe artillery"), ...Array(6).fill("manchu_steppe infantry"), ...Array(2).fill("rising_isles fighter")]);
  });
  it("min_win is a win chance, min_odds a strength ratio", () => {
    const go = (o: object) => resolveStep(seat("G", "combat_move"), { attack: { to: "black_earth", split: { vistula: { infantry: 2, artillery: 2 }, danube: { infantry: 2, artillery: 2 } }, ...o } });
    expect(go({ min_odds: 1 })).not.toHaveProperty("why");
    expect(go({ min_odds: 50 })).toEqual({ why: "odds" });
    expect(() => checkOpenings({ powers: { G: { a: { rounds: { "1": [{ attack: { to: "black_earth", min_win: 1.2 } }] } } } } })).toThrow(/min_win/);
  });
  it("a landing with its escort is all or nothing", () => {
    const x = (min_win: number): Step => ({ land: { to: "nile_delta", from: "boot", units: { infantry: 1, tank: 1 }, min_win, sea: "med_e", escort: { to: "med_e", from: "rhineland", units: { fighter: 2 } }, with: { from: "rhineland", units: { bomber: 1 } } } });
    const s = seat("G", "combat_move"), before = structuredClone(s);
    const r = done(s, x(0));
    expect(unlandedTransports(r.state)).toEqual([]);
    expect(at(r.state, "med_e", "G").filter((u) => u.type === "fighter")).toHaveLength(2);
    expect(at(r.state, "nile_delta", "G").map((u) => u.type)).toEqual(["bomber"]);
    expect(r.state.units.filter((u) => u.landPlan === "nile_delta")).toHaveLength(2);
    expect(resolveStep(s, x(1))).toEqual({ why: "odds" });
    expect(s).toEqual(before);
    const sunk = { ...s, units: s.units.filter((u) => !(u.type === "transport" && u.owner === "G")) };
    expect(resolveStep(sunk, x(0))).toEqual({ why: "no_landing" });
  });
  it("does the first alternative it can and says which", () => {
    const s = seat("G", "combat_move");
    const win: Step = { attack: { from: "vistula", to: "black_earth", units: { infantry: 1 } } };
    expect(done(s, { first_of: [{ attack: { from: "vistula", to: "gaulmark" } }, win] })).toMatchObject({ tried: ["held"], did: win });
  });
  it("deploys what was bought where it says", () => {
    const s = seat("A", "deploy"); s.reserve.A = ["transport", "infantry"];
    const r = done(s, { deploy: { at: "atl_seaboard", sea: "caribbean_sea", units: { transport: 1, infantry: 2 } } });
    expect(r.partial).toBe(true);
    expect(r.state.reserve.A).toEqual([]);
    expect(at(r.state, "caribbean_sea", "A").some((u) => u.type === "transport")).toBe(true);
  });
  const script = (p: PowerId, steps: Step[]) => new Script({ powers: { [p]: { a: { rounds: { "1": steps } } } } }, 1, () => {});
  it("locks scripted units against the bot for the phase, or the turn", () => {
    for (const lock of [undefined, "turn", "none"] as const) {
      const s = seat("G", "noncombat"), sc = script("G", [{ move: { from: "rhineland", to: "vistula", units: { tank: 1 } }, lock }]);
      const r = sc.next(s)!, id = (r.actions[0] as { unitIds: string[] }).unitIds[0];
      const moves = (g: GameState) => g.units.find((u) => u.id === id)!.moves;
      r.state.units.find((u) => u.id === id)!.moves = 1; // as if it could go on
      expect(moves(sc.view(r.state))).toBe(lock === "none" ? 1 : 0);
      expect(moves(r.state)).toBe(1);
    }
    const s = seat("G", "combat_move"), sc = script("G", [{ attack: { from: "vistula", to: "black_earth", units: { infantry: 1 } } }, { attack: { from: "danube", to: "black_earth", units: { artillery: 1 } }, lock: "turn" }]);
    let g = sc.next(s)!.state; g = sc.next(g)!.state;
    g = { ...g, phase: "noncombat", units: g.units.map((u) => ({ ...u, moves: 1 })) };
    expect(sc.next(g)).toBeNull();
    expect(at(sc.view(g), "black_earth", "G").filter((u) => !u.moves).map((u) => u.type)).toEqual(["artillery"]);
  });
  it("falls back after the rounds it was told to fight", () => {
    let s = seat("R", "combat_move");
    const sc = script("R", [{ attack: { from: "muscovy", to: "black_earth", units: { infantry: 8 }, retreat: { after: 1, to: "muscovy" } } }]);
    s.owners.black_earth = "G";
    for (const u of s.units) if (u.loc === "black_earth") u.owner = "G";
    for (let i = 0; i < 9; i++) s.units.push({ id: `g${i}`, type: "infantry", owner: "G", loc: "black_earth", dmg: 0, moves: 0, m0: 1, from: "black_earth" });
    s = apply(sc.next(s)!.state, { type: "endPhase" });
    sc.next(s);
    const fight = { type: "fight", loc: "black_earth", mode: "round" } as const;
    expect(sc.orders(s, { type: "fight", loc: "black_earth", mode: "all" })).toEqual(fight);
    expect(sc.orders(apply(s, fight), fight)).toEqual({ type: "retreat", loc: "black_earth", to: "muscovy" });
  });
  it("the submarine strike goes on until only aircraft are left, whatever the bot thinks of its odds", () => {
    const strike: Step = { attack: { to: "nw_atl", split: { mid_atl: { submarine: 2 }, azores: { submarine: 1 } }, retreat: { to: "sargasso", when: "only_aircraft_left" } } };
    let s = seat("G", "combat_move"); const sc = script("G", [strike]);
    // the Atlantic as it began up to 0.4.8, with no US destroyer in the fleet: the script's rule is what is tested here,
    // and against an escorted fleet the first round can end the battle
    s.units = s.units.filter((u) => !(u.owner === "A" && u.type === "destroyer" && u.loc === "nw_atl"));
    s = apply(sc.next(s)!.state, { type: "endPhase" }); sc.next(s);
    s = apply(s, { type: "fight", loc: "nw_atl", mode: "round" });
    const back = { type: "retreat", loc: "nw_atl", to: "sargasso" } as const;
    expect(sc.orders(s, { type: "retreat", loc: "nw_atl" })).toEqual({ type: "fight", loc: "nw_atl", mode: "round" });
    s.units = s.units.filter((u) => u.loc !== "nw_atl" || u.owner !== "A" || u.type === "fighter");
    expect(sc.orders(s, { type: "fight", loc: "nw_atl", mode: "round" })).toEqual(back);
  });
  it("a line whose board is gone gives way to the one it names", () => {
    const o: Openings = { powers: { G: { sea: { when: [{ at: "med_c", owner: "G", types: ["transport"] }], else: "land", rounds: {} }, land: { rounds: {} } } } };
    const s = seat("G", "purchase");
    expect(lineFor(o, s, "G", "sea")).toBe("sea");
    s.units = s.units.filter((u) => u.type !== "transport");
    expect(lineFor(o, s, "G", "sea")).toBe("land");
    expect(() => checkOpenings({ powers: { G: { sea: { ...o.powers.G!.sea!, else: "gone" } } } })).toThrow(/names another line/);
  });
  it("the US lines stand wherever the starting battleship and transport are: the Atlantic, the Caribbean or Hudson Bay", () => {
    for (const zone of ["nw_atl", "caribbean_sea", "hudson"]) {
      const s = seat("A", "purchase");
      for (const u of s.units) if (u.owner === "A" && u.loc === "nw_atl" && (u.type === "battleship" || u.type === "transport")) u.loc = u.from = zone;
      for (const line of ["double_landing", "italy_in_force", "france_in_force"]) expect(lineFor(skilled, s, "A", line)).toBe(line);
      expect(lineFor(skilled, s, "A", "rebuild_after_strike")).toBe("italy_in_force");
      s.units = s.units.filter((u) => u.owner !== "A" || u.type !== "transport");
      expect(lineFor(skilled, s, "A", "italy_in_force")).toBe("rebuild_after_strike");
    }
  });
  it("all_of does every step or none", () => {
    const s = seat("A", "noncombat");
    for (const u of s.units) { if (u.owner === "A" && u.type === "transport") u.loc = u.from = "grand_banks"; if (u.owner === "A" && u.type === "tank") u.loc = u.from = "maple_reach"; }
    const go = (to: string): Step => ({ all_of: [{ move: { to: "grand_banks", from: "maple_reach", units: { tank: 1 } } }, { move: { to, from: "grand_banks", units: { transport: 1 } } }] });
    const r = done(s, go("labrador"));
    expect(at(r.state, "labrador", "A").map((u) => u.type).sort()).toEqual(["tank", "transport"]);
    expect(resolveStep(s, go("med_e"))).toEqual({ why: "no_move" });
    expect(done(s, { first_of: [go("med_e"), go("labrador")] }).tried).toEqual(["no_move"]);
  });
  it("a line with a share takes one seed in n and moves no other draw", () => {
    let taken = 0;
    for (let i = 1; i <= 1000; i++) for (const p of ["J", "B", "G", "A", "R"] as const) {
      const now = pickLine(skilled, i, p);
      if (now === "egypt_by_4") taken++; else expect(now).toBe(pickLine(v1, i, p));
    }
    expect(taken).toBeGreaterThan(160); expect(taken).toBeLessThan(240);
  });
  it("a turn lock keeps troops aboard: the bot can't put them ashore", () => {
    const s = seat("J", "noncombat");
    for (const u of s.units) if (u.owner === "J" && (u.type === "tank" || u.type === "transport")) u.loc = u.from = u.type === "tank" ? "treaty_coast" : "s_china";
    const sc = script("J", [{ move: { from: "treaty_coast", to: "s_china", units: { tank: 1 } }, lock: "turn" }]);
    const g = sc.next(s)!.state, tank = g.units.find((u) => u.type === "tank" && u.loadedOn)!;
    tank.loadedFrom = undefined; // as if it had boarded earlier
    const ashore = (v: GameState) => [...moveTargets(v, v.units.find((u) => u.id === tank.id)!).keys()].filter((l) => !isSea(l));
    expect(ashore(g)).toContain("treaty_coast");
    expect(ashore(sc.view(g))).toEqual([]);
  });
  it("counts the steps of phases the turn never reached", () => {
    const n: Record<string, number> = {};
    const sc = new Script({ powers: { J: { only: { rounds: { "1": [{ type: "research", attempts: 1 }, { buy: { infantry: 1 } }, { move: { to: "treaty_coast" } }] } } } } }, 1, (e) => { n[e] = (n[e] ?? 0) + 1; });
    const s = newGame(1, { research: false });
    expect(sc.next(s)!.actions).toEqual([{ type: "buy", unit: "infantry", n: 1 }]);
    expect(sc.next(s)).toBeNull();
    sc.finish();
    expect(n).toMatchObject({ "opening_line:J:only": 1, opening_applied_J: 1, opening_skipped_J: 2, "opening_step:J:only:r1.1:phase_over": 1 });
  });
  it("a scripted game replays the same", () => {
    const spec = { seed: 3, toggles: { research: true }, bots: { Axis: "current", Allies: "current" }, styles: { Axis: styleFor(3, 1), Allies: styleFor(3, 2) }, openings: example } as const;
    const a = playGame(spec);
    expect(a.error).toBeNull();
    expect(a.events.opening_applied_G).toBeGreaterThan(0);
    expect(playGame(spec)).toEqual(a);
  }, 90_000);
});

describe("continuations", () => {
  it("changes only the dice, by the seed", () => {
    const s = newGame(5, {});
    const { rng: a, ...restA } = reseed(s, 1), { rng: b, ...restB } = reseed(s, 2), { rng: _, ...rest } = s;
    expect(a).not.toBe(b);
    expect(reseed(s, 1).rng).toBe(a);
    expect(restA).toEqual(rest); expect(restB).toEqual(rest);
  });
  it("starts at the saved round, repeats by seed and differs between seeds", () => {
    let s = newGame(5, { research: true });
    // early enough that no bot version has won yet
    while (s.round < 5 && !s.winner) s = botStep(s)!.state;
    expect(s.winner).toBeNull();
    const go = (seed: number) => playGame({ seed, toggles: s.toggles, bots: { Axis: "current", Allies: "current" }, styles: { Axis: styleFor(1, 1), Allies: styleFor(1, 2) }, start: s });
    const a = go(1);
    expect(a.events.start_round).toBe(5);
    expect(a.turns[0]!.round).toBe(5);
    expect(go(1)).toEqual(a);
    expect(go(2).turns).not.toEqual(a.turns);
  }, 90_000);
});

describe("threat counters", () => {
  const seats = (rounds: number[][]) => rounds.flatMap((r, i) => r.map((axis_vp, k) => ({ round: i + 1, power: "JBGAR"[k]!, axis_vp })));
  it("counts fresh crossings and Allied denials", () => {
    expect(threatOf(seats([[8, 8, 9, 9, 9], [10, 9, 10, 10, 8], [8, 8, 10, 10, 10]]))).toEqual({ first: 2, crossings: 3, denials: 2, deniedInRound: 2 });
    expect(threatOf(seats([[8, 8, 8, 8, 8]]))).toEqual({ first: null, crossings: 0, denials: 0, deniedInRound: 0 });
  });
  it("a threshold carried past the round check is not denied in time", () => {
    expect(threatOf(seats([[8, 8, 10, 10, 10], [10, 9, 9, 9, 9]]))).toEqual({ first: 1, crossings: 1, denials: 1, deniedInRound: 0 });
  });
  it("sees the teams the engine has", () => { for (const p of "BAR") expect(powerTeam(p as PowerId)).toBe("Allies"); });
});
