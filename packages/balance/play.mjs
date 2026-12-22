// Agent seat: bundles the engine and runs src/play.ts (see that file for commands).
//   node cli.mjs run [--games 1000] [--label name] [--research] [--variant file.json] [--workers N] [--bots new:old]
//   node cli.mjs report [runId ...]
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";

const here = dirname(fileURLToPath(import.meta.url));
const esbuild = createRequire(createRequire(join(here, "../../apps/web/package.json")).resolve("vite"))("esbuild");
const dir = mkdtempSync(join(tmpdir(), "balance-"));
const outfile = join(dir, "main.mjs");
await esbuild.build({
  entryPoints: [join(here, "src/play.ts")], bundle: true, format: "esm", platform: "node", outfile, logLevel: "error",
  alias: { "@game/engine": join(here, "../engine/src/index.ts") },
});
process.env.BALANCE_ROOT ??= join(here, "../..");
process.on("exit", () => rmSync(dir, { recursive: true, force: true }));
await import(outfile);
