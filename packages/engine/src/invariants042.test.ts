// What the engine offers it must accept (0.4.2 final check, #270): every retreat option the battle screens show, and
// every move target the map highlights, is accepted by the engine, over many states from bot wars. Plus the bot never
// freezes: a refused action always has a fallback the engine takes.
import { describe, expect, it } from "vitest";
import { newGame, apply, botStep, botFallbacks, moveTargets, groupTargets, moversFor, canMoveNow, pendingBattles, retreatOptions, retreatBlock, def } from "./index";
import type { GameState, Unit } from "./types";

/** Play a bot war from `seed`, calling `visit` on the state before each step, up to `rounds` rounds. */
function war(seed: number, rounds: number, visit: (s: GameState, step: number) => void) {
  let s = newGame(seed);
  for (let step = 0; step < 6000 && !s.winner && s.round <= rounds; step++) {
    visit(s, step);
    const n = botStep(s);
    expect(n).not.toBeNull(); // a CPU seat never freezes
    s = n!.state;
    s.log = []; s.diary = []; s.history = [];
  }
  return s;
}
/** A small deterministic sampler, so a failure names a reproducible case. */
const pick = <T,>(xs: T[], k: number, salt: number): T[] => xs.filter((_, i) => ((i + 1) * 2654435761 + salt) % xs.length < k);
const accepts = (s: GameState, a: Parameters<typeof apply>[1]) => { try { apply(s, a); return null; } catch (e) { return (e as Error).message; } };

describe("RULE-RETREAT invariant: every retreat the engine offers, it accepts", () => {
  it("RULE-RETREAT over the battles of many bot wars, each offered retreat is accepted, and retreatBlock agrees", () => {
    let checked = 0;
    const bad: string[] = [];
    for (const seed of [11, 23, 37, 41, 59, 73]) {
      war(seed, 8, (s) => {
        if (s.phase !== "combat") return;
        for (const loc of pendingBattles(s)) {
          let g: GameState;
          try { g = apply(s, { type: "fight", loc, mode: "round" }); } catch { continue; }
          if (!pendingBattles(g).includes(loc)) continue;
          const opts = retreatOptions(g, loc);
          expect(retreatBlock(g, loc) === null).toBe(opts.length > 0);
          for (const to of opts) {
            checked++;
            const why = accepts(g, { type: "retreat", loc, to });
            if (why) bad.push(`seed ${seed} round ${g.round} ${g.active} ${loc} -> ${to}: ${why}`);
          }
          if (opts.length && accepts(g, { type: "retreat", loc })) bad.push(`seed ${seed} ${loc} (no destination)`);
        }
      });
    }
    expect(bad).toEqual([]);
    expect(checked).toBeGreaterThan(20);
  }, 120_000);
});

describe("RULE-MOVE-LAND RULE-MOVE-SEA RULE-MOVE-AIR invariant: every move target the map offers, the engine accepts", () => {
  it("RULE-ATTACK-MOVES RULE-SUPPORT-MOVES R042-16 over many bot-war states, each unit's and each stack's targets are accepted", () => {
    let checked = 0;
    const bad: string[] = [];
    for (const seed of [5, 17, 29, 43]) {
      war(seed, 6, (s, step) => {
        if ((s.phase !== "combat_move" && s.phase !== "noncombat") || step % 3) return;
        const mine = s.units.filter((u) => canMoveNow(s, u));
        for (const u of pick(mine, 4, step)) {
          const t = [...moveTargets(s, u).keys()];
          for (const to of pick(t, 6, step + 1)) {
            checked++;
            const why = accepts(s, { type: "move", unitIds: [u.id], to });
            if (why) bad.push(`seed ${seed} step ${step} ${s.active} ${s.phase} ${u.type}@${u.loc} -> ${to}: ${why}`);
          }
        }
        // a whole stack (Select all) where the power has several units of one kind
        const byLoc = new Map<string, Unit[]>();
        for (const u of mine.filter((x) => !x.loadedOn)) (byLoc.get(u.loc) ?? byLoc.set(u.loc, []).get(u.loc)!).push(u);
        for (const [, us] of pick([...byLoc].filter(([, us]) => us.length > 1), 2, step)) {
          const air = us.filter((u) => def(u.type).dom === "air");
          for (const grp of [us, air].filter((g) => g.length > 1)) {
            for (const to of pick([...groupTargets(s, grp)], 4, step + 2)) {
              checked++;
              const why = accepts(s, { type: "move", unitIds: moversFor(s, grp, to).map((u) => u.id), to }); // what the apps send
              if (why) bad.push(`seed ${seed} step ${step} ${s.active} group ${grp.map((u) => u.type).join(",")}@${grp[0]!.loc} -> ${to}: ${why}`);
            }
          }
        }
      });
    }
    expect(bad).toEqual([]);
    expect(checked).toBeGreaterThan(200);
  }, 180_000);
});

describe("RULE-COMBAT-PHASE a CPU seat never freezes", () => {
  it("RULE-COMBAT-PHASE when the engine refuses the bot's action, a fallback (end the phase, or fight a battle out) is accepted", () => {
    // a combat phase with an open battle: ending the phase is refused, so the fallback fights it
    let s = newGame(3);
    for (let i = 0; i < 400 && !(s.phase === "combat" && pendingBattles(s).length); i++) s = botStep(s)!.state;
    expect(s.phase).toBe("combat");
    const fb = botFallbacks(s);
    expect(fb[0]).toEqual({ type: "endPhase" });
    expect(() => apply(s, fb[0]!)).toThrow();
    expect(fb.slice(1).some((a) => !accepts(s, a))).toBe(true);
    // and botStep, given a state where its own pick is refused, still moves the game on
    const next = botStep(s);
    expect(next).not.toBeNull();
    expect(next!.state).not.toBe(s);
  });
});
