import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { RULES, apply, botStep, facilityMap, newGame, powerTeam, simulateBattle, unlandedTransports, type GameState, type PowerId, type Unit } from "@game/engine";
import { checkOpenings, pickLine, resolveStep, Script, type Openings, type Step } from "./openings";
import { playGame, reseed, styleFor } from "./game";
import { threatOf } from "./threats";

const example = JSON.parse(readFileSync(new URL("../openings/example.json", import.meta.url), "utf8")) as Openings;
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
    const one = (step: unknown) => () => checkOpenings({ powers: { G: { a: { "1": [step as Step] } } } });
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
    expect(resolveStep(s, { attack: { from: "vistula", to: "black_earth", units: { infantry: 1 }, min_odds: 0.9 } })).toEqual({ why: "odds" });
    expect("why" in resolveStep(s, { attack: { from: ["vistula", "danube"], to: "black_earth", units: { infantry: 3, artillery: 9 }, min_odds: win } })).toBe(false);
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
  it("counts the steps of phases the turn never reached", () => {
    const n: Record<string, number> = {};
    const sc = new Script({ powers: { J: { only: { "1": [{ type: "research", attempts: 1 }, { buy: { infantry: 1 } }, { move: { to: "treaty_coast" } }] } } } }, 1, (e) => { n[e] = (n[e] ?? 0) + 1; });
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
    while (s.round < 12 && !s.winner) s = botStep(s)!.state;
    expect(s.winner).toBeNull();
    const go = (seed: number) => playGame({ seed, toggles: s.toggles, bots: { Axis: "current", Allies: "current" }, styles: { Axis: styleFor(1, 1), Allies: styleFor(1, 2) }, start: s });
    const a = go(1);
    expect(a.events.start_round).toBe(12);
    expect(a.turns[0]!.round).toBe(12);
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
