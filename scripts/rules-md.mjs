// Writes rules/RULES.md from rules/RULES.template.md and the engine's values (#270).
//   node scripts/rules-md.mjs          regenerate (pnpm rules:md)
//   node scripts/rules-md.mjs --check  fail if RULES.md is out of date (pnpm rules:md:check)
// The same check runs in the rulebook tests (packages/rulebook/src/ruletext.test.ts), so `pnpm test` enforces it too.
import { createRequire } from "node:module";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const webRequire = createRequire(join(root, "apps/web/package.json"));
const esbuild = createRequire(webRequire.resolve("vite"))("esbuild");
const tmp = mkdtempSync(join(tmpdir(), "rules-md-"));
const file = join(tmp, "rulesMd.mjs");
await esbuild.build({
  entryPoints: [join(root, "packages/rulebook/src/rulesMd.ts")], bundle: true, format: "esm", platform: "node", target: "node22",
  outfile: file, alias: { "@game/engine": join(root, "packages/engine/src/index.ts") }, logLevel: "error",
});
const { renderRulesMd, strayDigits } = await import(pathToFileURL(file));
rmSync(tmp, { recursive: true, force: true });

const template = readFileSync(join(root, "rules/RULES.template.md"), "utf8");
const stray = strayDigits(template);
if (stray.length) { console.error("::error::rules/RULES.template.md types numbers that must come from the engine (use a {{placeholder}}):\n" + stray.join("\n")); process.exit(1); }
const out = renderRulesMd(template);
const target = join(root, "rules/RULES.md");
if (process.argv.includes("--check")) {
  if (readFileSync(target, "utf8") !== out) { console.error("::error::rules/RULES.md is out of date. Run `pnpm rules:md` and commit."); process.exit(1); }
  console.log("rules/RULES.md is current");
} else {
  writeFileSync(target, out);
  console.log("wrote rules/RULES.md");
}
