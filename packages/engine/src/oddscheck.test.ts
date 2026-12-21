// Does the attack forecast (simulateBattle) match what the real engine does? Each scenario builds a battle with real
// move actions, then compares the forecast with the outcome of the real fight action replayed from many rng seeds.
// The full table: ODDS_TABLE=1 npx vitest run --root packages/engine oddscheck
import { describe, expect, it } from "vitest";
import { RULES, apply, newGame, simulateBattle, pendingBattles, walkNeighbors, regionCoast, coastRegions, isSea, botAction, botDefenderDive } from "./index";
import type { Action, GameState, PowerId, Unit, UnitType } from "./types";

const put = (s: GameState, type: UnitType, owner: PowerId | "N", loc: string, extra: Partial<Unit> = {}): Unit => {
  const u: Unit = { id: `t${s.nextId++}`, type, owner, loc, dmg: 0, moves: def0(type), from: loc, ...extra };
  u.m0 = u.moves;
  s.units.push(u);
  return u;
};
const def0 = (t: UnitType) => RULES.units[t]!.move;
const many = (s: GameState, n: number, type: UnitType, owner: PowerId | "N", loc: string, extra: Partial<Unit> = {}) => Array.from({ length: n }, () => put(s, type, owner, loc, extra));
const ids = (us: Unit[]) => us.map((u) => u.id);

function blank(active: PowerId, round = 1): GameState {
  const s = newGame(1, { research: false });
  s.units = []; s.active = active; s.phase = "combat_move"; s.round = round; s.battles = {};
  return s;
}
/** A land region owned by `def` with a land neighbour we hand to the attacker. */
function front(s: GameState, att: PowerId, dfn: PowerId | "N", want?: string): { loc: string; from: string } {
  const locs = want ? [want] : Object.keys(RULES.regions).filter((id) => RULES.regions[id]!.owner === dfn && !RULES.regions[id]!.closed);
  for (const loc of locs) {
    const from = walkNeighbors(s, loc).find((n) => RULES.regions[n]!.owner !== "N" || want);
    if (!from) continue;
    s.owners[loc] = dfn; s.owners[from] = att;
    return { loc, from };
  }
  throw new Error("no front");
}

type Outcome = { win: number; draw: number; lose: number; attLoss?: number };
/** The real thing: end attack moves, then the fight action (all rounds), from `n` different seeds. */
export function truth(moved: GameState, loc: string, n: number): Outcome {
  const o = { win: 0, draw: 0, lose: 0, attLoss: 0 };
  for (let i = 0; i < n; i++) {
    let g = structuredClone(moved);
    g.rng = (Math.imul(i + 1, 2654435761) ^ 0x9e3779b9) >>> 0;
    if (g.phase === "combat_move") g = apply(g, { type: "endPhase" });
    if (!pendingBattles(g).includes(loc)) { o.draw++; continue; }
    const atk0 = g.units.filter((u) => u.loc === loc && !u.loadedOn && u.owner === g.active);
    g = apply(g, { type: "fight", loc, mode: "all" } as Action);
    const alive = new Set(g.units.map((u) => u.id));
    o.attLoss += atk0.filter((u) => !alive.has(u.id)).reduce((a, u) => a + RULES.units[u.type]!.cost, 0);
    const out = g.lastReport!.outcome;
    if (out === "attacker_won") o.win++; else if (out === "defender_won") o.lose++; else o.draw++;
  }
  return { win: o.win / n, draw: o.draw / n, lose: o.lose / n, attLoss: o.attLoss / n };
}
/** As the bots really fight: one round at a time, retreating when the quick odds turn bad, defenders diving subs. */
export function truthBot(moved: GameState, loc: string, n: number): Outcome & { retreat: number } {
  const o = { win: 0, draw: 0, lose: 0, retreat: 0 };
  for (let i = 0; i < n; i++) {
    let g = structuredClone(moved);
    g.rng = (Math.imul(i + 1, 2654435761) ^ 0x9e3779b9) >>> 0;
    if (g.phase === "combat_move") g = apply(g, { type: "endPhase" });
    let out: string | undefined, k = 0;
    while (g.phase === "combat" && pendingBattles(g).includes(loc) && k++ < 100) {
      const a = botAction(g);
      if (a.type !== "fight" && a.type !== "retreat" && a.type !== "bombardTarget") break;
      g = apply(g, a);
      if (a.type === "fight") g = botDefenderDive(g, a, () => true);
      out = g.lastReport?.outcome;
    }
    if (out === "attacker_won") o.win++; else if (out === "defender_won") o.lose++; else if (out === "retreated") { o.lose++; o.retreat++; } else o.draw++;
  }
  return { win: o.win / n, draw: o.draw / n, lose: o.lose / n, retreat: o.retreat / n };
}
const mv = (s: GameState, us: Unit[], to: string) => apply(s, { type: "move", unitIds: ids(us), to } as Action);

/** Each scenario returns the state the forecast is asked about, the battle, and (optionally) a different state to fight. */
type Scene = { name: string; shown: GameState; loc: string; fought?: GameState };
export const SCENES: Record<string, () => Scene> = {
  bigLand: () => {
    const s = blank("G");
    const { loc, from } = front(s, "G", "R");
    const atk = [...many(s, 10, "infantry", "G", from), ...many(s, 4, "artillery", "G", from), ...many(s, 4, "tank", "G", from)];
    many(s, 12, "infantry", "R", loc); many(s, 3, "artillery", "R", loc); many(s, 3, "tank", "R", loc);
    return { name: "big land battle (18 v 18)", shown: mv(s, atk, loc), loc };
  },
  japanTanks: () => {
    const s = blank("J");
    const { loc, from } = front(s, "J", "B");
    const atk = many(s, 17, "tank", "J", from);
    many(s, 15, "infantry", "B", loc); many(s, 5, "artillery", "B", loc); many(s, 2, "tank", "B", loc); put(s, "aa_gun", "B", loc);
    return { name: "17 tanks v 23 (India-like)", shown: mv(s, atk, loc), loc };
  },
  winter: () => {
    const s = blank("G", 4);
    const { loc, from } = front(s, "G", "R");
    const atk = [...many(s, 8, "infantry", "G", from), ...many(s, 3, "artillery", "G", from), ...many(s, 3, "tank", "G", from)];
    many(s, 11, "infantry", "R", loc); many(s, 2, "tank", "R", loc);
    return { name: "Russian Winter (14 v 13)", shown: mv(s, atk, loc), loc };
  },
  aaBombers: () => {
    const s = blank("G");
    const { loc, from } = front(s, "G", "B");
    const atk = [...many(s, 4, "bomber", "G", from), ...many(s, 2, "fighter", "G", from), ...many(s, 2, "infantry", "G", from)];
    many(s, 7, "infantry", "B", loc); put(s, "aa_gun", "B", loc);
    return { name: "AA v 4 bombers + 2 fighters + 3 inf", shown: mv(s, atk, loc), loc };
  },
  mobileFlak: () => {
    const s = blank("G");
    const { loc, from } = front(s, "G", "B");
    const atk = [...many(s, 6, "infantry", "G", from), ...many(s, 2, "tank", "G", from), put(s, "mobile_aa_gun", "G", from)];
    many(s, 4, "infantry", "B", loc); many(s, 3, "fighter", "B", loc);
    return { name: "mobile AA v defending fighters", shown: mv(s, atk, loc), loc };
  },
  amphib: () => {
    const s = blank("A");
    const zone = RULES.seaZones.find((z) => coastRegions(z).some((r) => RULES.regions[r]!.owner === "G" && !RULES.regions[r]!.closed))!;
    const shore = coastRegions(zone).find((r) => RULES.regions[r]!.owner === "G")!;
    s.owners[shore] = "G";
    const trs = many(s, 3, "transport", "A", zone, { from: zone });
    const cargo: Unit[] = [];
    for (const t of trs) { cargo.push(put(s, "infantry", "A", zone, { loadedOn: t.id, moves: 1 }), put(s, "tank", "A", zone, { loadedOn: t.id, moves: 1 })); }
    const ships = [...many(s, 2, "battleship", "A", zone), ...many(s, 2, "cruiser", "A", zone)];
    many(s, 9, "infantry", "G", shore); many(s, 2, "artillery", "G", shore);
    let g = mv(s, cargo, shore);
    g = mv(g, ships, shore); // shell ships name the coast
    return { name: "amphibious 6 ashore + 4 shell ships v 6", shown: g, loc: shore };
  },
  amphibCap: () => {
    const s = blank("A");
    const zone = RULES.seaZones.find((z) => coastRegions(z).some((r) => RULES.regions[r]!.owner === "G" && !RULES.regions[r]!.closed))!;
    const shore = coastRegions(zone).find((r) => RULES.regions[r]!.owner === "G")!;
    s.owners[shore] = "G";
    const t = put(s, "transport", "A", zone);
    const t2 = put(s, "transport", "A", zone);
    const cargo = [put(s, "infantry", "A", zone, { loadedOn: t.id, moves: 1 }), put(s, "infantry", "A", zone, { loadedOn: t.id, moves: 1 }), put(s, "tank", "A", zone, { loadedOn: t2.id, moves: 1 })];
    const ships = many(s, 4, "battleship", "A", zone);
    many(s, 6, "infantry", "G", shore);
    let g = mv(s, cargo, shore);
    g = mv(g, ships, shore);
    return { name: "1 landing + 4 battleships v 3 (hit cap)", shown: g, loc: shore };
  },
  neutral: () => {
    const s = blank("B");
    const { loc, from } = front(s, "B", "N", "iranian_plateau");
    many(s, 3, "infantry", "N", loc);
    for (const n of walkNeighbors(s, loc)) if (RULES.regions[n]!.owner === "N") { s.owners[n] = "N"; many(s, 2, "infantry", "N", n); }
    const atk = [...many(s, 3, "infantry", "B", from), ...many(s, 1, "tank", "B", from)];
    return { name: "neutral Iran, 4 v 3", shown: mv(s, atk, loc), loc };
  },
  neutralPair: () => {
    // two neighbouring neutrals attacked in one turn: the second attack makes the first target reinforce
    const s = blank("B");
    const a = "iranian_plateau";
    const b = walkNeighbors(s, a).find((n) => RULES.regions[n]!.owner === "N")!;
    const fa = walkNeighbors(s, a).find((n) => RULES.regions[n]!.owner !== "N")!;
    const fb = walkNeighbors(s, b).find((n) => RULES.regions[n]!.owner !== "N" && n !== a)!;
    s.owners[fa] = "B"; s.owners[fb] = "B";
    many(s, 2, "infantry", "N", a); many(s, 2, "infantry", "N", b);
    const atkA = [...many(s, 3, "infantry", "B", fa), put(s, "tank", "B", fa)];
    const atkB = many(s, 6, "infantry", "B", fb);
    const shown = mv(s, atkA, a);
    return { name: "neutral A shown, then neighbour B attacked", shown, loc: a, fought: mv(shown, atkB, b) };
  },
  airSub: () => {
    const s = blank("B");
    const zone = RULES.seaZones.find((z) => coastRegions(z).length > 0)!;
    const base = coastRegions(zone)[0]!; s.owners[base] = "B";
    put(s, "submarine", "G", zone);
    const atk = many(s, 2, "fighter", "B", base);
    return { name: "2 fighters v lone sub, no destroyer", shown: mv(s, atk, zone), loc: zone };
  },
  airSubDD: () => {
    const s = blank("B");
    const zone = RULES.seaZones.find((z) => coastRegions(z).length > 0)!;
    const base = coastRegions(zone)[0]!; s.owners[base] = "B";
    many(s, 2, "submarine", "G", zone);
    const atk = [...many(s, 2, "fighter", "B", base), put(s, "destroyer", "B", zone, { from: "elsewhere" })];
    const g = mv(s, atk.slice(0, 2), zone);
    return { name: "2 fighters + destroyer v 2 subs", shown: g, loc: zone };
  },
  seaCarrier: () => {
    const s = blank("A");
    const zone = RULES.seaZones.find((z) => coastRegions(z).length > 0)!;
    const c = put(s, "carrier", "J", zone);
    put(s, "fighter", "J", zone, { loadedOn: c.id }); put(s, "fighter", "J", zone, { loadedOn: c.id });
    many(s, 2, "destroyer", "J", zone); put(s, "submarine", "J", zone);
    const atk = [...many(s, 2, "battleship", "A", zone, { from: "elsewhere" }), ...many(s, 2, "destroyer", "A", zone, { from: "elsewhere" }), put(s, "cruiser", "A", zone, { from: "elsewhere" })];
    void atk;
    return { name: "fleet v carrier with 2 fighters + escorts", shown: s, loc: zone };
  },
  midBattle: () => {
    // a battle already one round in: AA has fired and the German first-round tank bonus is spent
    const s = blank("G");
    const { loc, from } = front(s, "G", "B");
    const atk = [...many(s, 4, "tank", "G", from), ...many(s, 3, "bomber", "G", from), ...many(s, 4, "infantry", "G", from)];
    s.owners[from] = "G";
    many(s, 12, "infantry", "B", loc); put(s, "aa_gun", "B", loc);
    let g = mv(s, atk, loc);
    g = apply(g, { type: "endPhase" });
    g.rng = 7;
    g = apply(g, { type: "fight", loc, mode: "round" } as Action);
    return { name: "battle after round 1 (AA, blitz spent)", shown: g, loc };
  },
  preMove: () => {
    // asked before the move is made (the web attack card falls back to this when its hypothetical move fails)
    const s = blank("G");
    const { loc, from } = front(s, "G", "R");
    const atk = [...many(s, 6, "infantry", "G", from), ...many(s, 2, "tank", "G", from)];
    many(s, 5, "infantry", "R", loc);
    return { name: "forecast asked before the move", shown: s, loc, fought: mv(s, atk, loc) };
  },
  midBlitz: () => {
    // German tanks from German soil attack at 7 in the first round only
    const s = blank("G");
    const { loc, from } = front(s, "G", "R");
    const atk = many(s, 6, "tank", "G", from);
    many(s, 12, "infantry", "R", loc);
    let g = mv(s, atk, loc);
    g = apply(g, { type: "endPhase" });
    g.rng = 11;
    g = apply(g, { type: "fight", loc, mode: "round" } as Action);
    return { name: "German tanks after round 1 (blitz spent)", shown: g, loc };
  },
  shipTwoCoasts: () => {
    // one battleship beside two landings: the forecast for each counts its shot, but it fires at only one
    const s = blank("A");
    const zone = RULES.seaZones.find((z) => coastRegions(z).filter((r) => RULES.regions[r]!.owner !== "N" && !RULES.regions[r]!.closed).length >= 2)!;
    const [c1, c2] = coastRegions(zone).filter((r) => RULES.regions[r]!.owner !== "N" && !RULES.regions[r]!.closed);
    s.owners[c1!] = "G"; s.owners[c2!] = "G";
    const t1 = put(s, "transport", "A", zone), t2 = put(s, "transport", "A", zone);
    const l1 = [put(s, "infantry", "A", zone, { loadedOn: t1.id, moves: 1 }), put(s, "infantry", "A", zone, { loadedOn: t1.id, moves: 1 })];
    const l2 = [put(s, "infantry", "A", zone, { loadedOn: t2.id, moves: 1 }), put(s, "infantry", "A", zone, { loadedOn: t2.id, moves: 1 })];
    const bbs = many(s, 2, "battleship", "A", zone);
    many(s, 3, "infantry", "G", c1!); many(s, 3, "infantry", "G", c2!);
    let g = mv(s, l1, c1!); g = mv(g, l2, c2!);
    let f = apply(g, { type: "endPhase" });
    for (const b of bbs) f = apply(f, { type: "bombardTarget", shipId: b.id, loc: c1! } as Action);
    f = apply(f, { type: "fight", loc: c1!, mode: "all" } as Action);
    return { name: "2 battleships beside two landings, no pick", shown: g, loc: c2!, fought: f };
  },
};

const pp = (x: number) => `${(x * 100).toFixed(1)}`;
const env: Record<string, string | undefined> = (globalThis as any).process?.env ?? {};
describe.runIf(env.ODDS_TABLE)("forecast against the real engine (table)", () => {
  it("prints the table", () => {
    const N = Number(env.ODDS_N ?? 2000);
    const rows: string[] = ["| scenario | forecast win/draw/lose | truth (fight all) win/draw/lose | diff (win) | att. loss cr forecast / truth | bot-fought win/draw/lose (retreats) |", "|---|---|---|---|---|---|"];
    for (const [k, f] of Object.entries(SCENES)) {
      const sc = f();
      let fc;
      try { fc = simulateBattle(sc.shown, sc.loc, N); } catch (e) { rows.push(`| ${k}: ${sc.name} | refused: ${(e as Error).message} | | | | |`); continue; }
      const tr = truth(sc.fought ?? sc.shown, sc.loc, N);
      const tb = truthBot(sc.fought ?? sc.shown, sc.loc, Math.min(N, 1000));
      rows.push(`| ${k}: ${sc.name} | ${pp(fc.win)} / ${pp(fc.draw)} / ${pp(fc.lose)} | ${pp(tr.win)} / ${pp(tr.draw)} / ${pp(tr.lose)} | ${((fc.win - tr.win) * 100).toFixed(1)} | ${fc.attLossCost.toFixed(1)} / ${tr.attLoss!.toFixed(1)} | ${pp(tb.win)} / ${pp(tb.draw)} / ${pp(tb.lose)} (${pp(tb.retreat)}) |`);
    }
    console.log(rows.join("\n")); if (env.ODDS_OUT) (globalThis as any).process.getBuiltinModule("fs").writeFileSync(env.ODDS_OUT, rows.join("\n"));
  }, 600_000);
});
void isSea; void regionCoast;

/** One forecast trial, seeded as simulateBattle seeds its first trial, against the real fight action on that seed. */
function replay(shown: GameState, loc: string, seed: number) {
  const st = { ...structuredClone(shown), rng: seed };
  const fc = simulateBattle(st, loc, 1);
  let g = structuredClone(st); g.rng = (seed + 104729) >>> 0;
  if (g.phase === "combat_move") g = apply(g, { type: "endPhase" });
  g = apply(g, { type: "fight", loc, mode: "all" } as Action);
  const out = g.lastReport!.outcome;
  const real = { win: out === "attacker_won" ? 1 : 0, lose: out === "defender_won" ? 1 : 0 };
  const left = (side: "atk" | "dfn") => g.units.filter((u) => u.loc === loc && !u.loadedOn && (side === "atk" ? u.owner === g.active : u.owner !== g.active && RULES.factions[u.owner as PowerId]?.team !== RULES.factions[g.active].team)).length;
  return { fc: { win: fc.win, lose: fc.lose, atk: Object.values(fc.attSurv).reduce((a, b) => a + b!, 0) }, real: { ...real, atk: left("atk") }, dfnLeft: left("dfn") };
}

describe("the attack forecast replays the real battle", () => {
  for (const k of ["bigLand", "winter", "aaBombers", "mobileFlak", "amphib", "amphibCap", "neutral", "airSubDD", "seaCarrier", "midBattle", "midBlitz"]) {
    it(`${k}: each forecast trial ends as the real fight on the same dice`, () => {
      const sc = SCENES[k]!();
      for (let seed = 1; seed <= 40; seed++) {
        const { fc, real } = replay(sc.shown, sc.loc, seed);
        expect({ seed, win: fc.win, lose: fc.lose, atk: Math.round(fc.atk) }).toEqual({ seed, win: real.win, lose: real.lose, atk: real.atk });
      }
    });
  }
  it("a battle already under way does not fire its anti-air again", () => {
    const sc = SCENES.midBattle!();
    const fresh = simulateBattle(sc.shown, sc.loc, 400), real = truth(sc.shown, sc.loc, 400);
    expect(Math.abs(fresh.win - real.win)).toBeLessThan(0.06);
  });
  it("refuses to forecast where no battle would be fought, instead of reporting 0% everywhere", () => {
    const s = blank("G");
    const { loc, from } = front(s, "G", "R");
    many(s, 3, "infantry", "G", from); many(s, 3, "infantry", "R", loc);
    expect(() => simulateBattle(s, loc, 50)).toThrow(/No battle to forecast/);
  });
  it("aircraft that can't find a lone sub are shown as stalled, not as beaten", () => {
    const sc = SCENES.airSub!();
    const r = simulateBattle(sc.shown, sc.loc, 50);
    expect(r.win).toBe(0);
    expect(r.stalled).toBe(1);
    expect(r.attLossCost).toBe(0);
  });
});
