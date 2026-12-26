import { createRequire } from "node:module"; import { readFileSync } from "node:fs"; import { join } from "node:path";
const R = "/Users/johntyler/AA1942/.claude/worktrees/048-main/packages", H = "/Users/johntyler/IronTideCodex/shared/048/claude/watch/probe";
const esbuild = createRequire(createRequire(R + "/../apps/web/package.json").resolve("vite"))("esbuild");
await esbuild.build({ entryPoints: [H + "/lo.ts"], bundle: true, format: "esm", platform: "node", outfile: H + "/lo.mjs", logLevel: "error", plugins: [{ name: "x", setup(b) {
  b.onResolve({ filter: /^NEW\// }, (a) => ({ path: join(R, "engine/src", a.path.slice(4)) }));
  b.onResolve({ filter: /^OLD\// }, (a) => ({ path: join(H, "old/packages/engine/src", a.path.slice(4)) }));
  // in-memory only: expose the bot's private helpers to the probe
  b.onLoad({ filter: /048-main\/packages\/engine\/src\/ai\.ts$/ }, (a) => ({ loader: "ts", contents: readFileSync(a.path, "utf8") + "\nexport { odds, spare, pickupLoad, launchRisk, forecast, aboard, CARGO, moveTargets, reachable, regionTeam, neutralEntryBlock, unitsAt, coastRegions, seaNeighbors, battleSides, pickupFinishStep, strikeStep, objectiveStep, invasionStep, attackStep, engageStep, raidStep, landStep, berths, boatsOf, isLand, isAir, vpBar, defaultLossOrder };\n" }));
} }] });
