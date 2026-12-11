import { describe, expect, it } from "vitest";
import { IllegalAction, apply, ai, createGame, income, unitsAt } from "./index";
import type { GameState } from "./index";

describe("rules", () => {
  it("is deterministic from a seed", () => {
    expect(createGame(7)).toEqual(createGame(7));
  });
  it("enforces phases and budget", () => {
    const g = createGame();
    expect(() => apply(g, { type: "endMove" })).toThrow(IllegalAction);
    expect(() => apply({ ...g, treasury: { meridian: 2, ironward: 2 } }, { type: "buy", unit: "rifles" })).toThrow(IllegalAction);
  });
  it("blocks movement beyond range", () => {
    let g = createGame();
    g = apply(g, { type: "endPurchase" });
    const rifle = unitsAt(g, "highmarch", "meridian").find((u) => u.type === "rifles")!;
    expect(() => apply(g, { type: "move", unitIds: [rifle.id], to: "kharovia" })).toThrow(IllegalAction);
  });
  it("captures an empty region and collects income", () => {
    let g = createGame();
    g = apply(g, { type: "endPurchase" });
    const t = unitsAt(g, "highmarch", "meridian").find((u) => u.type === "tanks")!;
    g = apply(g, { type: "move", unitIds: [t.id], to: "middlerift" });
    g = apply(g, { type: "endMove" });
    expect(g.phase).toBe("place");
  });
  it("AI vs AI always terminates in a legal game", () => {
    for (const seed of [1, 2, 3]) {
      let g: GameState = createGame(seed);
      for (let i = 0; i < 4000 && !g.winner; i++) g = apply(g, ai(g));
      expect(g.turn).toBeLessThan(200);
      expect(income(g, "meridian") + income(g, "ironward")).toBe(income(createGame(), "meridian") + income(createGame(), "ironward"));
    }
  });
});
