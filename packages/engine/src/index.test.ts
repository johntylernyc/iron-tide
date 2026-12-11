import { describe, expect, it } from "vitest";
import { createGame, endTurn } from "./index";

describe("turn order", () => {
  it("rotates players and advances the round", () => {
    let g = createGame(["a", "b"]);
    g = endTurn(g);
    expect(g.activePlayer).toBe("b");
    g = endTurn(g);
    expect(g).toMatchObject({ activePlayer: "a", turn: 2 });
  });
});
