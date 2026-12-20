// Loss orders are set during attack moves and locked once combat begins (#227): the battle window shows each army's
// order read-only and offers no casualty controls; the engine refuses a change (index.test.ts).
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import fs from "node:fs";
import { newGame, type GameState } from "@game/engine";
import { ArmiesLocked } from "./LossOrder";

const src = (f: string) => fs.readFileSync(new URL(`./${f}`, import.meta.url), "utf8");

describe("loss order in the battle window", () => {
  it("shows the order an army brought, with no way to change it", () => {
    const s: GameState = newGame(2, { research: false });
    s.active = "G"; s.phase = "combat";
    s.units = [
      { id: "t1", type: "tank", owner: "G", loc: "danube", dmg: 0, moves: 0, from: "rhineland" },
      { id: "i1", type: "infantry", owner: "G", loc: "danube", dmg: 0, moves: 0, from: "rhineland" },
      { id: "d1", type: "infantry", owner: "R", loc: "danube", dmg: 0, moves: 0, from: "danube" },
    ] as any;
    s.lossOrders = { danube: { rhineland: ["tank", "infantry"] } };
    const html = renderToStaticMarkup(<ArmiesLocked game={s} loc="danube" />);
    expect(html).toContain("Tank, Infantry");
    expect(html).toContain("Set during attack moves");
    expect(html).not.toContain("<button");
  });
  it("the battle window has no editor and no keep-a-land-unit checkbox", () => {
    const modal = src("BattleModal.tsx");
    expect(modal).not.toContain("ArmiesEditor");
    expect(modal).toContain("<ArmiesLocked game={game} loc={loc} />");
    expect(modal).toMatch(/<BattleCalc game=\{game\} loc=\{loc\} sim=\{sim\} compact \/>/);
  });
});
