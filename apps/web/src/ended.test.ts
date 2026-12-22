// A finished game's line in the games list: the winner, or why it ended without one (the 0.4.2 update), never "null won".
import { describe, expect, it } from "vitest";
import { finishedText } from "./lobbyCopy";

describe("finishedText", () => {
  it("names the winner", () => expect(finishedText({ winner: "Allies" })).toBe("Finished · Allies won"));
  it("says why a game ended without a result", () => {
    expect(finishedText({ winner: null, endedReason: "update-0.4.2", endedTitle: "Ended for the 0.4.2 update: this game doesn't count" }))
      .toBe("Ended for the 0.4.2 update: this game doesn't count");
    expect(finishedText({ winner: null, endedReason: "something-new" })).toBe("Ended without a result");
  });
  it("a game everyone left has no winner", () => expect(finishedText({ winner: null })).toBe("Finished"));
});
