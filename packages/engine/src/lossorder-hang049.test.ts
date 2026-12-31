// 0.4.9 bot hang: Britain never ended its attack moves in two continued games (harness seed 75 from one round-5 save,
// seed 43 from another). Two deciders swapped the loss order at an Axis-held victory territory for ever. With the default
// order in force the round's check was just short of being at stake (at France the chance of losing it 0.0197, the bar
// 0.02), so the capture alone decided and kept the last tank back; with that order in force the check was at stake
// (0.10), and the count put the default back. The engine accepted every one of those loss orders, so the turn never ended.
import { describe, expect, it } from "vitest";
import { botStep, effectiveLossOrder } from "./index";
import type { GameState } from "./index";
import gaulmark from "./fixtures/lossorder-hang049-gaulmark.json";
import boot from "./fixtures/lossorder-hang049-boot.json";

// each position is the one just before the first of the swapped loss orders, without the war's records (the bot never reads them)
const BOARDS = [
  { name: "France, round 10 (seed 75)", saved: gaulmark as unknown, loc: "gaulmark", round: 10 },
  { name: "Italy, round 12 (seed 43)", saved: boot as unknown, loc: "boot", round: 12 },
];

describe("the bot settles on one loss order for a victory territory (0.4.9 hang)", () => {
  for (const b of BOARDS) {
    const position = () => structuredClone(b.saved) as GameState;

    it(`${b.name}: Britain's attack moves end, and no order is set twice`, () => {
      let s = position();
      expect([s.round, s.active, s.phase]).toEqual([b.round, "B", "combat_move"]);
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
      expect(effectiveLossOrder(s, b.loc).filter((x) => x !== "transport").at(-1)).toBe("battleship");
    }, 60_000);

    it(`${b.name}: the whole turn finishes in a bounded number of actions`, () => {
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
  }
});
