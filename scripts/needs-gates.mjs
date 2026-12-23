#!/usr/bin/env node
// Which release gates a change needs, decided by the paths it touches (CONTRIBUTING.md, "Which gates a change needs").
//
//   node scripts/needs-gates.mjs                 # this branch against origin/main
//   node scripts/needs-gates.mjs release/0.3.4   # against another base
//   node scripts/needs-gates.mjs 6e8b806..b693a82   # a past release (main before..after)
//   git diff --name-only main | node scripts/needs-gates.mjs --files -
//   node scripts/needs-gates.mjs --json
//
// Prints one line per gate ("balance: yes" or "balance: no") with the paths behind a yes. The release-plan workflow
// runs it on release PRs from the base branch's copy, feeding it the PR's file list, so it never runs PR code.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const test = (p) => /\.test\.(ts|tsx|mjs|js)$/.test(p) || p.endsWith(".bench.ts.txt");

/**
 * Each gate: `needs` says a path can change what the gate checks; `except` carves out paths that can't.
 * When unsure, a path needs the gate: a wasted run costs time, a skipped one can ship a change nobody measured.
 */
export const GATES = {
  // A balance run (packages/balance) only when bot games can play out differently: rules, setup, map or the bots.
  balance: {
    why: "rules, setup, map or bot changed",
    needs: (p) =>
      p.startsWith("packages/engine/src/") ||
      p.startsWith("packages/balance/src/") ||
      // re-recorded scenarios mean replayed bot wars no longer reach the same states
      p.startsWith("packages/scenarios/scenarios/"),
    except: (p) =>
      test(p) ||
      [
        // text, help and records that bots never read
        "packages/engine/src/info.ts",
        "packages/engine/src/ruleIds.ts",
        "packages/engine/src/ruleText.ts",
        "packages/engine/src/diary.ts",
        "packages/engine/src/version.ts",
        "packages/engine/src/community.ts",
        // the place card's and move tray's attack, defense and cost totals (#292)
        "packages/engine/src/zonepower.ts",
        "packages/engine/src/data/wordfilter.json",
        // the harness's own reporting and storage
        "packages/balance/src/report.ts",
        "packages/balance/src/store.ts",
      ].includes(p),
  },
  // The local iOS gate (scripts/ci-ios.sh) only when the iOS app's code, bundle or the server API it calls can change.
  ios: {
    why: "the iOS app, what it bundles, or the server API it calls changed",
    needs: (p) =>
      p.startsWith("apps/ios/") ||
      // bundled into the app by pnpm ios:assets (engine.js, rulebook.json, map.json, tokens, art)
      p.startsWith("packages/bridge/") ||
      p.startsWith("packages/engine/") ||
      p.startsWith("packages/design/") ||
      p.startsWith("packages/scenarios/") ||
      p.startsWith("packages/rulebook/") ||
      p.startsWith("apps/web/src/data/") ||
      p.startsWith("apps/web/src/combat3d/") ||
      /^apps\/web\/public\/(pieces|battle2d|tex|env)\//.test(p) ||
      p === "apps/web/package.json" ||
      p.startsWith("apps/server/src/") ||
      p === "scripts/ci-ios.sh" ||
      p === ".github/workflows/ios.yml",
    except: (p) =>
      test(p) ||
      p.endsWith(".md") ||
      // server internals that can't change what the app is sent
      /^apps\/server\/src\/(analytics|clientaddr|db|db-check|logpath|mailer|migrations|apple)\.ts$/.test(p) ||
      p.startsWith("apps/server/src/name-corpus/"),
  },
  // The local Android gate (scripts/ci-android.sh) when the Android app, what it bundles, or the server API changes.
  android: {
    why: "the Android app, what it bundles, or the server API it calls changed",
    needs: (p) =>
      p.startsWith("apps/android/") ||
      // bundled into the app from shared generated assets (pnpm ios:assets / pnpm tokens) and web art
      p.startsWith("apps/ios/IronTide/Resources/Generated/") ||
      p.startsWith("packages/bridge/") ||
      p.startsWith("packages/engine/") ||
      p.startsWith("packages/design/") ||
      p.startsWith("packages/scenarios/") ||
      p.startsWith("packages/rulebook/") ||
      p.startsWith("packages/warbook/") ||
      p.startsWith("apps/web/src/data/") ||
      p.startsWith("apps/web/src/battle2d/") ||
      ["apps/web/src/routeData.ts", "apps/web/src/selection.ts", "apps/web/src/offlineText.ts"].includes(p) ||
      /^apps\/web\/public\/(pieces|battle2d)\//.test(p) ||
      p.startsWith("apps/server/src/") ||
      p === "scripts/ci-android.sh" ||
      p === ".github/workflows/android-release.yml",
    except: (p) =>
      test(p) ||
      p.endsWith(".md") ||
      // server internals that can't change what the app is sent
      /^apps\/server\/src\/(analytics|clientaddr|db|db-check|logpath|mailer|migrations|apple)\.ts$/.test(p) ||
      p.startsWith("apps/server/src/name-corpus/"),
  },
};

/** { gate: [paths that need it] } for a list of changed paths. */
export function gatesFor(paths) {
  const out = {};
  for (const [name, g] of Object.entries(GATES)) out[name] = paths.filter((p) => g.needs(p) && !g.except(p));
  return out;
}

export function format(result) {
  const lines = [];
  for (const [name, paths] of Object.entries(result)) {
    lines.push(`${name}: ${paths.length ? "yes" : "no"}${paths.length ? ` (${GATES[name].why})` : ""}`);
    for (const p of paths.slice(0, 20)) lines.push(`  ${p}`);
    if (paths.length > 20) lines.push(`  ... and ${paths.length - 20} more`);
  }
  return lines.join("\n");
}

function changedPaths(args) {
  const i = args.indexOf("--files");
  if (i >= 0) {
    const src = args[i + 1];
    const text = !src || src === "-" ? readFileSync(0, "utf8") : readFileSync(src, "utf8");
    return text.split("\n").map((s) => s.trim()).filter(Boolean);
  }
  const base = args.find((a) => !a.startsWith("--")) ?? "origin/main";
  // a range (old..new) is used as given, so a past release can be checked too
  const range = base.includes("..") ? base : `${base}...HEAD`;
  return execFileSync("git", ["diff", "--name-only", range], { encoding: "utf8" }).split("\n").filter(Boolean);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const result = gatesFor(changedPaths(args));
  console.log(args.includes("--json") ? JSON.stringify(result, null, 2) : format(result));
}
