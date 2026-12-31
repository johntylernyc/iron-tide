// The command-line seat (play.ts), driven as an agent drives it: through play.mjs, on a save in a temporary folder.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { RULES, apply, coastRegions, newGame, powerTeam, unlandedTransports, type GameState, type PowerId } from "@game/engine";
import { afterAll, describe, expect, it } from "vitest";

const script = fileURLToPath(new URL("../play.mjs", import.meta.url));
const dir = mkdtempSync(join(tmpdir(), "seat-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const run = (...a: string[]) => {
  const r = spawnSync(process.execPath, [script, ...a], { encoding: "utf8" });
  return { ok: r.status === 0, out: r.stdout + r.stderr };
};
const read = (f: string) => JSON.parse(readFileSync(f, "utf8")) as { state: GameState; undo?: { stack: unknown[] } };
const write = (name: string, state: GameState) => { const f = join(dir, name); writeFileSync(f, JSON.stringify({ power: "ALL", state, news: [] })); return f; };
const buy = JSON.stringify({ type: "buy", unit: "infantry", n: 1 });
const purchase = () => apply(newGame(1, { research: true }), { type: "research", attempts: 0 });

/** Japan's attack moves with infantry taken aboard in them, and the transport out of moves in a sea with no coast. */
function stuck(): GameState {
  const s = apply(purchase(), { type: "endPhase" });
  const t = s.units.find((u) => u.owner === s.active && u.type === "transport")!;
  // beside an enemy coast, so a landing is still owed: troops with no landing left may stay aboard (#317)
  const foe = (r: string) => s.owners[r] !== "N" && powerTeam(s.owners[r] as PowerId) !== powerTeam(s.active);
  const ocean = RULES.seaZones.find((z) => coastRegions(z).some(foe) && !s.units.some((u) => u.loc === z))!;
  const troops = s.units.filter((u) => u.owner === s.active && u.type === "infantry").slice(0, 2);
  for (const u of s.units) if (u.loadedOn === t.id) delete u.loadedOn;
  for (const u of troops) Object.assign(u, { from: u.loc, loc: ocean, loadedOn: t.id, moves: 0 });
  Object.assign(t, { loc: ocean, moves: 0, attackMoved: true });
  for (const u of s.units) u.moves = 0;
  return s;
}

describe("seat tool: undo", () => {
  it("restores exactly, one step or the whole phase", () => {
    const f = write("undo.json", purchase()), start = read(f).state;
    expect(run("act", f, buy).ok).toBe(true);
    const one = read(f).state;
    run("act", f, buy);
    expect(run("undo", f).out).toContain("undone 1 action");
    expect(read(f).state).toEqual(one);
    run("act", f, buy);
    expect(run("undo", f, "all").out).toContain("start of the phase");
    expect(read(f).state).toEqual(start);
    const empty = run("undo", f);
    expect(empty.ok).toBe(false);
    expect(empty.out).toContain("nothing to undo");
  }, 30_000);

  it("is emptied by the end of a phase", () => {
    const f = write("phase.json", purchase());
    run("act", f, buy);
    run("act", f, JSON.stringify({ type: "endPhase" }));
    expect(read(f).undo).toBeUndefined();
    expect(run("undo", f).out).toContain("nothing to undo");
  }, 30_000);

  it("refuses across a dice roll", () => {
    const s = newGame(1, { research: true });
    s.credits[s.active] = 40;
    const f = write("roll.json", s);
    expect(run("act", f, JSON.stringify({ type: "research", attempts: 1 })).ok).toBe(true);
    const after = read(f).state;
    const r = run("undo", f);
    expect(r.ok).toBe(false);
    expect(r.out).toContain("dice have been rolled");
    expect(read(f).state).toEqual(after);
  }, 30_000);

  it("refuses the wrong power, as act and plan do", () => {
    const f = write("who.json", purchase());
    run("act", f, buy);
    const before = readFileSync(f, "utf8");
    for (const args of [["undo", f, "--as", "B"], ["plan", f, "--as", "B"], ["act", f, buy, "--as", "B"]]) {
      const r = run(...args);
      expect(r.ok).toBe(false);
      expect(r.out).toContain("not your turn");
    }
    expect(readFileSync(f, "utf8")).toBe(before);
  }, 30_000);
});

describe("seat tool: a phase that can't end yet", () => {
  it("says why and which units, and changes nothing", () => {
    const s = stuck();
    expect(unlandedTransports(s).length).toBeGreaterThan(0);
    const f = write("stuck.json", s), before = readFileSync(f, "utf8");
    // ending the phase by hand is refused; the bot is no longer stuck here, since it can make the landing
    for (const args of [["act", f, JSON.stringify({ type: "endPhase" })]]) {
      const r = run(...args);
      expect(r.ok).toBe(false);
      expect(r.out).toMatch(/Transports in attack moves sail only to make a landing/);
      expect(r.out).toMatch(/Holding the phase open: transport u\d+/);
      expect(r.out).not.toContain("Only in the combat phase");
      expect(r.out).toContain("`undo`");
    }
    expect(readFileSync(f, "utf8")).toBe(before);
  }, 60_000);
});

describe("seat tool: bad input is refused, never \"ok\"", () => {
  it("names the problem", () => {
    const f = write("bad.json", purchase()), before = readFileSync(f, "utf8");
    const cases: [string[], string][] = [
      [["act", f, '{"type":"endphase"}'], "unknown action type"],
      [["act", f, '{"type":"move"}'], "needs unitIds, to"],
      [["act", f, '{"type":"buy","unit":"tnak"}'], "unknown unit"],
      [["act", f, "{type:buy}"], "not valid JSON"],
      [["act", f], "needs an action"],
      [["map", f], "usage: map"],
      [["moves", f, "nowhere"], "unknown location"],
      [["bot", f, "all"], "usage: bot"],
      [["state", join(dir, "missing.json")], "no such save"],
    ];
    for (const [args, text] of cases) {
      const r = run(...args);
      expect(r.ok, args.join(" ")).toBe(false);
      expect(r.out).toContain(text);
      expect(r.out).not.toContain("undefined");
    }
    expect(readFileSync(f, "utf8")).toBe(before);
  }, 60_000);
});
