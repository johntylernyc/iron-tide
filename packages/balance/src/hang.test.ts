// Seeds 805 and 1240 never finished in the 0.4.2 balance run: attacking subs against a fighter left afloat after its
// carrier sank rolled empty battle rounds forever. Each must now play to the end with the harness's own styles.
import { describe, expect, it } from "vitest";
import { playGame, styleFor, type GameSpec } from "./game";

const spec = (seed: number): GameSpec => ({
  seed, toggles: { research: true }, bots: { Axis: "current", Allies: "current" },
  styles: { Axis: styleFor(seed, 1), Allies: styleFor(seed, 2) }, timeLimitMs: 60_000,
});

describe("balance harness: games that used to hang", () => {
  for (const seed of [805, 1240]) {
    it(`seed ${seed} plays to a result`, () => {
      const t0 = Date.now();
      const row = playGame(spec(seed));
      expect(row.error).toBeNull();
      expect(["Axis", "Allies", "draw"]).toContain(row.winner);
      expect(Date.now() - t0).toBeLessThan(60_000);
    }, 90_000);
  }

  it("a game past its time limit stops with the error recorded", () => {
    const row = playGame({ ...spec(805), timeLimitMs: 0 });
    expect(row.winner).toBe("none");
    expect(row.reason).toBe("error");
    expect(row.error).toMatch(/^time limit/);
  });
});
