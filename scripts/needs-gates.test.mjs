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
    "packages/engine/src/diary.ts", "packages/engine/src/version.ts", "packages/engine/src/data/wordfilter.json", "packages/engine/src/zonepower.ts",
    "packages/balance/src/report.ts", "packages/scenarios/src/run.ts",
  ), []);
});

const ios = (...paths) => gatesFor(paths).ios;

test("the iOS app, what it bundles and the server API need the iOS gate", () => {
  for (const p of ["apps/ios/IronTide/Sources/Online/AccountViews.swift", "apps/ios/project.yml", "packages/bridge/src/bridge.ts",
    "packages/engine/src/info.ts", "packages/design/tokens.json", "packages/rulebook/src/chapters.ts",
    "packages/scenarios/scenarios/transport-ferry.json", "apps/web/src/data/regions.json", "apps/web/src/combat3d/models.ts",
    "apps/web/public/pieces/tank.png", "apps/server/src/accounts.ts", "apps/server/src/games.ts",
    "scripts/ci-ios.sh", ".github/workflows/ios.yml"]) {
    assert.deepEqual(ios(p), [p], p);
  }
});

test("web-only, Android-only, docs, CI and server internals don't", () => {
  assert.deepEqual(ios(
    "apps/web/src/App.tsx", "apps/web/src/Account.tsx", "apps/web/public/favicon.svg", "apps/android/app/build.gradle.kts",
    "apps/ios/README.md", "docs/PARITY.md", ".github/workflows/ci.yml", "apps/server/src/migrations.ts",
    "apps/server/src/mailer.ts", "apps/server/src/analytics.ts", "apps/server/src/games.test.ts",
    "packages/balance/src/baseline-bot.ts",
  ), []);
});

const android = (...paths) => gatesFor(paths).android;

test("the Android app, what it bundles and the server API need the Android gate", () => {
  for (const p of ["apps/android/app/build.gradle.kts", "apps/android/app/src/main/kotlin/com/johntyler/irontide/MainActivity.kt",
    "packages/bridge/src/bridge.ts", "packages/engine/src/info.ts", "packages/design/tokens.json",
    "packages/rulebook/src/chapters.ts", "packages/scenarios/scenarios/transport-ferry.json",
    "apps/web/src/data/regions.json", "apps/web/public/pieces/tank.png", "apps/web/public/battle2d/infantry.png",
    "apps/server/src/accounts.ts", "apps/server/src/games.ts", "scripts/ci-android.sh", ".github/workflows/android-release.yml"]) {
    assert.deepEqual(android(p), [p], p);
  }
});

test("web-only, iOS-only, docs, CI and server internals don't need the Android gate", () => {
  assert.deepEqual(android(
    "apps/web/src/App.tsx", "apps/web/src/Account.tsx", "apps/web/public/favicon.svg",
    "apps/ios/IronTide/Sources/Online/AccountViews.swift", "apps/ios/project.yml",
    "apps/android/README.md", "docs/PARITY.md", ".github/workflows/ci.yml",
    "apps/server/src/migrations.ts", "apps/server/src/mailer.ts", "apps/server/src/analytics.ts",
    "apps/server/src/games.test.ts", "packages/balance/src/baseline-bot.ts",
  ), []);
});

test("format shows the verdict and the paths behind a yes", () => {
  assert.equal(format(gatesFor(["docs/x.md"])), "balance: no\nios: no\nandroid: no");
  assert.equal(format(gatesFor(["packages/balance/src/game.ts"])), "balance: yes (rules, setup, map or bot changed)\n  packages/balance/src/game.ts\nios: no\nandroid: no");
});
