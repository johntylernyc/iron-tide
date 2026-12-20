// node --test scripts/
import { test } from "node:test";
import assert from "node:assert/strict";
import { gatesFor, format } from "./needs-gates.mjs";

const balance = (...paths) => gatesFor(paths).balance;

test("rules, setup and bot changes need a balance run", () => {
  for (const p of ["packages/engine/src/engine.ts", "packages/engine/src/combat.ts", "packages/engine/src/ai.ts",
    "packages/engine/src/data/ironTide.json", "packages/balance/src/baseline-bot.ts",
    "packages/scenarios/scenarios/bot-war-default.json"]) {
    assert.deepEqual(balance(p), [p], p);
  }
});

test("server, apps, docs, CI, tests and display-only engine files don't", () => {
  assert.deepEqual(balance(
    "apps/server/src/accounts.ts", "apps/web/src/App.tsx", "apps/ios/IronTide/Sources/Online/AccountViews.swift",
    "apps/android/app/build.gradle.kts", "packages/design/tokens.json", "docs/RELEASE.md", "CLAUDE.md",
    ".github/workflows/ci.yml", "packages/engine/src/engine.test.ts", "packages/engine/src/info.ts",
    "packages/engine/src/diary.ts", "packages/engine/src/version.ts", "packages/engine/src/data/wordfilter.json",
    "packages/balance/src/report.ts", "packages/scenarios/src/run.ts",
  ), []);
});

test("format shows the verdict and the paths behind a yes", () => {
  assert.equal(format(gatesFor(["docs/x.md"])), "balance: no");
  assert.equal(format(gatesFor(["packages/engine/src/ai.ts"])), "balance: yes (rules, setup, map or bot changed)\n  packages/engine/src/ai.ts");
});
