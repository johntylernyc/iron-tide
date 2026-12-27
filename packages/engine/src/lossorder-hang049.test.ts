// 0.4.9 bot hang: Britain never ended its attack moves in round 10 of a continued game (harness seed 75 from a round-5
// save). Two deciders swapped the loss order at France (gaulmark) for ever. With the default order in force the round's
// check was just short of being at stake (the chance of losing it 0.0197, the bar 0.02), so the capture alone decided
// and kept the last tank back; with that order in force the check was at stake (0.10), and the count put the default
// back. The engine accepted every one of those loss orders, so the turn never ended.
import { describe, expect, it } from "vitest";
import { botStep, effectiveLossOrder } from "./index";
import type { GameState } from "./index";
import saved from "./fixtures/lossorder-hang049.json";

// the position just before the first of the swapped loss orders, without the war's records (the bot never reads them)
const position = () => structuredClone(saved) as unknown as GameState;

describe("the bot settles on one loss order for a victory territory (0.4.9 hang)", () => {
  it("Britain's attack moves end, and no order is set at France twice", () => {
    let s = position();
    expect([s.round, s.active, s.phase]).toEqual([10, "B", "combat_move"]);
    const orders: string[] = [];
    let steps = 0;
    while (s.active === "B" && s.phase === "combat_move" && steps < 25) {
      const next = botStep(s);
      expect(next).not.toBeNull();
      if (next!.action.type === "lossOrder") orders.push(`${next!.action.loc}:${next!.action.order.join()}`);
      s = next!.state;
      steps++;
    }
    expect(s.phase).not.toBe("combat_move");
    expect(steps).toBeLessThan(25);
    expect(new Set(orders).size).toBe(orders.length);
    // the count's choice stands: the default order, which the projection gives the better chance at the check
    expect(effectiveLossOrder(s, "gaulmark").filter((x) => x !== "transport").at(-1)).toBe("battleship");
  }, 60_000);

  it("the whole turn finishes in a bounded number of actions", () => {
    let s = position();
    let steps = 0;
    while (s.active === "B" && !s.winner && steps < 400) {
      const next = botStep(s);
      expect(next).not.toBeNull();
      s = next!.state;
      steps++;
    }
    expect(steps).toBeLessThan(400);
    expect(s.winner || s.active !== "B").toBeTruthy();
  }, 120_000);
});
