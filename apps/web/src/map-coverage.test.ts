import { describe, expect, it } from "vitest";
import { RULES } from "@game/engine";
import world from "./data/world.json";
import bearings from "./data/bearings.json";
import biomes from "../../../packages/design/biomes.json";

// Every engine region must be drawable on every platform: world.json also feeds the iOS and Android map.json.
describe("map coverage", () => {
  const ids = Object.keys(RULES.regions);
  it("gives every engine region map geometry", () => {
    const geo = world.regions as Record<string, { d?: string }>;
    expect(ids.filter((id) => !geo[id]?.d), "add them to apps/web/scripts/build-map.mjs").toEqual([]);
  });
  it("gives every engine region a battle biome and a bearing centre", () => {
    expect(ids.filter((id) => !(biomes.regions as Record<string, string>)[id])).toEqual([]);
    expect(ids.filter((id) => !(bearings.regions as Record<string, unknown>)[id])).toEqual([]);
  });
});
