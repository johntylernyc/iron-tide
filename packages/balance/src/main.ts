// Entry point for the harness (see cli.mjs). The same bundle is the main process and each worker thread.
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { availableParallelism } from "node:os";
import { execSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { RULES } from "@game/engine";
import type { GameState, Team } from "@game/engine";
import { BOTS, DEFAULT_STYLE, GAME_TIME_LIMIT_MS, errorRow, playGame, styleFor, type BotKind, type GameRow, type GameSpec } from "./game";
import { applyVariant, type Variant } from "./variant";
import { checkOpenings, type Openings } from "./openings";
import { dbPath, openDb, openDbReadOnly, writer } from "./store";
import { threats } from "./threats";
import { report, wilson } from "./report";

if (!isMainThread) {
  applyVariant(workerData.variant as Variant);
  parentPort!.on("message", (spec: GameSpec | null) => {
    if (!spec) process.exit(0);
    let row: GameRow | { seed: number; crash: string };
    try { row = playGame({ ...spec, openings: workerData.openings, start: workerData.start }); } catch (e) { row = { seed: spec.seed, crash: String((e as Error).stack ?? e) }; }
    parentPort!.postMessage(row);
  });
}

export interface RunOptions { games: number; firstSeed: number; label: string; research: boolean; variant: Variant; workers: number; bots: Record<Team, BotKind>; aggression?: Record<Team, number>;
  openings?: { file: string; hash: string; data: Openings }; fromSave?: { file: string; hash: string; state: GameState } }

export async function runBatch(o: RunOptions, bundle: string): Promise<{ runId: number; axis: number; allies: number; draw: number; seconds: number; crashes: string[] }> {
  const db = openDb();
  const from = o.fromSave;
  const toggles = from ? from.state.toggles : { research: o.research, ...o.variant.toggles };
  let git = "unknown";
  try { git = execSync("git rev-parse --short HEAD && git status --porcelain --untracked-files=no packages/engine", { cwd: process.env.BALANCE_ROOT, encoding: "utf8" }).trim().replace(/\n[\s\S]*/, "+edits"); } catch { /* not a checkout */ }
  const ruleset = createHash("sha1").update(JSON.stringify([RULES.units, RULES.regions, RULES.setupLand, RULES.setupSea])).digest("hex").slice(0, 8);
  const runId = Number(db.prepare("INSERT INTO runs (created,label,git,ruleset,toggles,variant,bots,games,openings,from_save) VALUES (?,?,?,?,?,?,?,?,?,?)").run(
    new Date().toISOString(), o.label, git, ruleset, JSON.stringify(toggles), JSON.stringify(o.variant), JSON.stringify(o.bots), o.games,
    o.openings ? JSON.stringify({ file: o.openings.file, hash: o.openings.hash }) : null,
    from ? JSON.stringify({ file: from.file, hash: from.hash, round: from.state.round, active: from.state.active, phase: from.state.phase }) : null).lastInsertRowid);
  const save = writer(db, runId);
  const t0 = Date.now();
  let next = 0, done = 0;
  const tally = { axis: 0, allies: 0, draw: 0 };
  const crashes: string[] = [];
  let buffer: GameRow[] = [];
  const spec = (i: number): GameSpec => {
    const seed = o.firstSeed + i;
    // a continuation varies the dice alone, so both sides keep the shipped bot's style
    const styles = from ? { Axis: { ...DEFAULT_STYLE }, Allies: { ...DEFAULT_STYLE } } : { Axis: styleFor(seed, 1), Allies: styleFor(seed, 2) };
    if (o.aggression) { styles.Axis.aggression = o.aggression.Axis; styles.Allies.aggression = o.aggression.Allies; }
    return { seed, toggles, bots: o.bots, styles };
  };
  const record = (r: GameRow | { seed: number; crash: string }) => {
    done++;
    if ("crash" in r) crashes.push(`seed ${r.seed}: ${r.crash}`);
    else {
      buffer.push(r);
      if (r.error) crashes.push(`seed ${r.seed}: ${r.error}`);
      if (r.winner === "Axis") tally.axis++; else if (r.winner === "Allies") tally.allies++; else tally.draw++;
      if (buffer.length >= 50) { save(buffer); buffer = []; }
    }
    if (done % 250 === 0) console.error(`${done}/${o.games} games, Axis ${((100 * tally.axis) / Math.max(1, tally.axis + tally.allies)).toFixed(1)}%`);
  };
  // Each game checks its own clock between steps (GAME_TIME_LIMIT_MS). A single step that never returns can't check,
  // so a worker still busy well past that limit is stopped, the game is stored as an error and a fresh worker carries on.
  const hardLimit = GAME_TIME_LIMIT_MS + 60_000;
  const lane = (): Promise<void> => new Promise<void>((ok, bad) => {
    const w = new Worker(bundle, { workerData: { variant: o.variant, openings: o.openings?.data, start: from?.state } });
    let timer: ReturnType<typeof setTimeout> | undefined, killed = false;
    const feed = () => {
      const sp = next < o.games ? spec(next++) : null;
      w.postMessage(sp);
      if (!sp) return;
      timer = setTimeout(() => {
        killed = true;
        record(errorRow(sp, `worker stopped: game still running after ${Math.round(hardLimit / 1000)}s`));
        void w.terminate();
        lane().then(ok, bad);
      }, hardLimit);
    };
    w.on("message", (r: GameRow | { seed: number; crash: string }) => {
      clearTimeout(timer);
      record(r);
      feed();
    });
    w.on("error", (e) => { clearTimeout(timer); if (!killed) bad(e); });
    w.on("exit", () => { clearTimeout(timer); if (!killed) ok(); });
    feed();
  });
  await Promise.all(Array.from({ length: Math.min(o.workers, o.games) }, lane));
  save(buffer);
  db.close();
  return { runId, ...tally, seconds: (Date.now() - t0) / 1000, crashes };
}

export async function main(argv: string[], bundle: string) {
  const cmd = argv[0];
  const opt = (name: string, dflt: string) => { const i = argv.indexOf("--" + name); return i >= 0 ? argv[i + 1]! : dflt; };
  const writeReport = (id: number) => {
    const db = openDb();
    const text = report(db, id);
    db.close();
    const file = join(dirname(dbPath()), "reports", `run-${id}.md`);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, text + "\n");
    return { text, file };
  };
  if (cmd === "report") {
    for (const id of argv.slice(1)) console.log(writeReport(Number(id)).text);
    return;
  }
  if (cmd === "threats") {
    const ids = opt("run", "").split(",").map(Number);
    if (!ids.every((n) => Number.isInteger(n) && n > 0)) throw new Error("usage: cli.mjs threats --run <id>[,<id>...]");
    const db = openDbReadOnly();
    try { console.log(ids.map((id) => threats(db, id)).join("\n\n")); } finally { db.close(); }
    return;
  }
  if (cmd !== "run") throw new Error("usage: cli.mjs run|report|threats");
  for (const f of ["variant", "openings", "from-save"]) if (argv.includes("--" + f) && !/^(?!--)./.test(opt(f, "") ?? "")) throw new Error(`--${f} needs a file`);
  const vfile = opt("variant", ""), ofile = opt("openings", ""), sfile = opt("from-save", "");
  const readFile = (file: string) => {
    const text = readFileSync(resolve(file), "utf8");
    return { file, hash: createHash("sha1").update(text).digest("hex").slice(0, 12), json: JSON.parse(text) };
  };
  if (sfile && (vfile || ofile)) throw new Error("--from-save plays on from a position already on the board: it can't be combined with --variant or --openings (a variant the save was made with is applied by itself)");
  let variant: Variant = vfile ? readFile(vfile).json : {};
  let openings: RunOptions["openings"], fromSave: RunOptions["fromSave"];
  if (ofile) { const { file, hash, json } = readFile(ofile); openings = { file, hash, data: checkOpenings(json, Object.keys(variant.regions ?? {})) }; }
  if (sfile) {
    const { file, hash, json } = readFile(sfile);
    const state = json.state as GameState | undefined;
    if (!state?.units || !state.active) throw new Error(`${sfile} is not a play.mjs save (no state in it)`);
    if (state.winner) throw new Error(`${sfile}: that game is over (${state.winner} won in round ${state.round}), so there is nothing to play on`);
    if (json.variant) variant = readFile(json.variant).json; // the rules the game was played by, as play.mjs applies them
    // nothing on screen here, so the position's own records would only slow every step down
    fromSave = { file, hash, state: { ...state, log: [], diary: [], history: [], chat: [] } };
  }
  const [ax, al] = opt("bots", "current:current").split(":") as [BotKind, BotKind];
  for (const k of [ax, al]) if (!Object.hasOwn(BOTS, k)) throw new Error(`--bots AxisBot:AlliedBot, each one of ${Object.keys(BOTS).join(", ")}`);
  const o: RunOptions = {
    games: Number(opt("games", "1000")), firstSeed: Number(opt("first-seed", opt("seed", "1"))), label: opt("label", sfile || ofile || vfile || "baseline"), research: argv.includes("--research"),
    variant, workers: Number(opt("workers", String(Math.max(1, availableParallelism() - 2)))), bots: { Axis: ax, Allies: al }, openings, fromSave,
  };
  // --aggression 1.6:1.6 pins how bold each side is, to check which way of playing is strongest
  const aggr = opt("aggression", "");
  if (aggr) { const [x, y] = aggr.split(":").map(Number); o.aggression = { Axis: x!, Allies: y! }; }
  const r = await runBatch(o, bundle);
  const decided = r.axis + r.allies;
  const [lo, hi] = wilson(r.axis, decided);
  const { file } = writeReport(r.runId);
  console.log(`run ${r.runId} "${o.label}": ${o.games} games in ${r.seconds.toFixed(0)}s · Axis ${decided ? ((100 * r.axis) / decided).toFixed(1) : "-"}% [${(100 * lo).toFixed(1)}, ${(100 * hi).toFixed(1)}] · Allies ${r.allies} draws ${r.draw} · report ${file}`);
  if (r.crashes.length) console.log(`${r.crashes.length} crashed or errored games, first:\n${r.crashes[0]}`);
}
