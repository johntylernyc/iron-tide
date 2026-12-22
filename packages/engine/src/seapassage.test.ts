import { describe, expect, it } from "vitest";
import { newGame, reachable, RULES } from "./index";
import type { GameState, Unit, PowerId } from "./types";

const put = (s: GameState, type: Unit["type"], owner: PowerId, loc: string): Unit => {
  const u: Unit = { id: `t${s.nextId++}`, type, owner, loc, dmg: 0, moves: 3, from: loc };
  s.units.push(u);
  return u;
};
const links = (z: string) => RULES.seaLinks.filter((l) => l.includes(z)).map(([a, b]) => (a === z ? b : a));

/** A US cruiser off Hawaii with every neighbouring zone held by `blockers`; can it reach a zone two steps away? */
function ring(blockers: Unit["type"][]) {
  const s = newGame(1, { research: false });
  s.units = []; s.active = "A"; s.phase = "noncombat";
  const ca = put(s, "cruiser", "A", "hawaii");
  for (const n of links("hawaii")) for (const t of blockers) put(s, t, "J", n);
  const far = links("c_pac").find((z) => z !== "hawaii" && !links("hawaii").includes(z))!;
  return reachable(s, ca).has(far);
}

describe("sea passage", () => {
  it("sails past lone transports and submarines", () => {
    expect(ring(["transport"])).toBe(true);
    expect(ring(["submarine"])).toBe(true);
    expect(ring(["submarine", "submarine", "transport", "transport"])).toBe(true);
  });
  it("is stopped by three submarines or any warship", () => {
    expect(ring(["submarine", "submarine", "submarine"])).toBe(false);
    expect(ring(["destroyer"])).toBe(false);
    expect(ring(["transport", "carrier"])).toBe(false);
  });
});
