// The diary is sent to online clients a tail at a time: entries keep their numbers across a trim (diaryCut), and a
// client's merged copy always equals the server's, through moves, undos and trims.
import { describe, expect, it } from "vitest";
import { DIARY_KEEP, DIARY_MAX, addDiary, diaryTail, heldTotal, mergeDiary, cpuSummaryMarks, cpuTurnSummary, type HeldDiary } from "./diary";
import { newGame } from "./engine";
import { botTurn } from "./ai";
import { POWERS } from "./data";
import type { DiaryEntry, GameState } from "./types";

const entry = (n: number): DiaryEntry => ({ round: 1, power: "G", kind: "move", text: `e${n}` });
function withEntries(n: number): GameState {
  const s = newGame(1);
  s.diary = [];
  for (let i = 0; i < n; i++) addDiary(s, entry(i));
  return s;
}
const texts = (h: HeldDiary | null) => h?.entries.map((e) => e.text);

describe("addDiary", () => {
  it("drops the oldest past the limit and counts them, so entries keep their numbers", () => {
    const s = withEntries(DIARY_MAX);
    expect(s.diaryCut).toBeUndefined();
    addDiary(s, entry(DIARY_MAX));
    expect(s.diary).toHaveLength(DIARY_KEEP);
    expect(s.diaryCut).toBe(DIARY_MAX + 1 - DIARY_KEEP);
    expect(s.diary![0]!.text).toBe(`e${s.diaryCut}`); // entry n is still number n
  });
});

describe("diaryTail and mergeDiary", () => {
  it("appends new entries to what is held", () => {
    const s = withEntries(5);
    const held = mergeDiary(null, diaryTail(s, 0))!;
    expect(texts(held)).toEqual(["e0", "e1", "e2", "e3", "e4"]);
    addDiary(s, entry(5)); addDiary(s, entry(6));
    const t = diaryTail(s, heldTotal(held));
    expect(t).toMatchObject({ cut: 0, from: 5, total: 7 });
    expect(t.entries).toHaveLength(2);
    expect(texts(mergeDiary(held, t))).toEqual(["e0", "e1", "e2", "e3", "e4", "e5", "e6"]);
  });
  it("takes entries back after an undo", () => {
    const s = withEntries(7);
    const held = mergeDiary(null, diaryTail(s, 0))!;
    s.diary = s.diary!.slice(0, 4); // the undo restored an earlier state
    const t = diaryTail(s, heldTotal(held));
    expect(t).toMatchObject({ from: 4, total: 4, entries: [] });
    expect(texts(mergeDiary(held, t))).toEqual(["e0", "e1", "e2", "e3"]);
  });
  it("follows a trim", () => {
    const s = withEntries(DIARY_MAX);
    const held = mergeDiary(null, diaryTail(s, 0))!;
    addDiary(s, entry(DIARY_MAX));
    const merged = mergeDiary(held, diaryTail(s, heldTotal(held)))!;
    expect(merged.cut).toBe(s.diaryCut);
    expect(merged.entries).toEqual(s.diary);
  });
  it("asks for everything again when the held part doesn't line up", () => {
    const s = withEntries(10);
    const held = mergeDiary(null, diaryTail(s, 0))!;
    // a gap: the client says it holds more than it does
    expect(mergeDiary({ cut: 0, entries: held.entries.slice(0, 3) }, diaryTail(s, 8))).toBeNull();
    // an undo back across a trim: entries before the held cut are needed
    expect(mergeDiary({ cut: 5, entries: held.entries.slice(5) }, { cut: 2, from: 6, total: 10, entries: s.diary!.slice(4) })).toBeNull();
    // nothing held: only a full tail will do
    expect(mergeDiary(null, diaryTail(s, 4))).toBeNull();
    // a client that holds nothing (have = 0) always gets everything from the cut
    expect(diaryTail(s, 0).from).toBe(0);
  });
  it("keeps the client's copy equal to the server's through random moves, undos and trims", () => {
    // The server's rule (apps/server/src/games.ts): a client that last saw undo number `seen` gets entries from the
    // lowest point any later undo went back to.
    let seed = 7;
    const rnd = (n: number) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; };
    const s = withEntries(DIARY_MAX - 50);
    const snapshots: GameState[] = [];
    const undos: { n: number; low: number }[] = [];
    const counter = () => undos.at(-1)?.n ?? 0;
    const lowSince = (seen: number) => Math.min(Infinity, ...undos.filter((u) => u.n > seen).map((u) => u.low));
    let held: HeldDiary | null = null, seen = 0;
    for (let step = 0; step < 600; step++) {
      const r = rnd(10);
      if (r < 6) { snapshots.push(structuredClone(s)); for (let k = rnd(4); k >= 0; k--) addDiary(s, entry(1e6 + step * 10 + k)); }
      else if (r < 8 && snapshots.length) {
        const back = snapshots.pop()!; s.diary = back.diary; s.diaryCut = back.diaryCut;
        undos.push({ n: counter() + 1, low: (s.diaryCut ?? 0) + s.diary!.length });
      } else snapshots.length = 0; // the turn passed: no more undo
      if (rnd(3) === 0) continue; // this client missed some answers; the next one carries what it lacks
      const t = diaryTail(s, Math.min(heldTotal(held), lowSince(seen)));
      held = mergeDiary(held, t) ?? mergeDiary(null, diaryTail(s, 0));
      seen = counter();
      expect(held!.cut).toBe(s.diaryCut ?? 0);
      expect(held!.entries).toEqual(s.diary);
    }
  });
});

describe("cpuTurnSummary (#294)", () => {
  const e = (power: DiaryEntry["power"], kind: DiaryEntry["kind"], text: string, extra: Partial<DiaryEntry> = {}): DiaryEntry => ({ round: 1, power, kind, text, ...extra });
  const game = (entries: DiaryEntry[]) => { const s = newGame(1); s.diary = entries; return s; };

  it("groups what each CPU power did since my last entry: buys, attacks with origins and result, captures, deploys", () => {
    const s = game([
      e("J", "income", "Collected 34 credits."),
      e("B", "purchase", "Purchased 2 transport, 1 mobile aa_gun."),
      e("B", "move", "Advanced 5 infantry from India to Iran.", { loc: "raj", to: "iranian_plateau" }),
      e("B", "move", "Advanced 1 tank from Egypt to Iran.", { loc: "nile_delta", to: "iranian_plateau" }),
      e("B", "battle", "Iran attacked by ...", { loc: "iranian_plateau" }),
      e("B", "capture", "Iran captured from the neutrals.", { loc: "iranian_plateau" }),
      e("B", "battle", "Attack at Iran won after 3 rounds.", { loc: "iranian_plateau", result: "won" }),
      e("B", "move", "Moved 1 infantry from India to Iran.", { loc: "raj", to: "iranian_plateau" }), // a support move: no arrow
      e("B", "deploy", "Deployed 4 units at India, United Kingdom.", { loc: "raj" }),
      e("G", "research", "Research attempt 1: rolled 2. Breakthrough!", { only: "G" }),
      e("G", "capture", "Ukraine captured from Russia.", { loc: "black_earth" }),
      e("G", "move", "Advanced 2 tanks from Poland to Ukraine.", { loc: "vistula", to: "black_earth" }),
      e("G", "move", "Advanced 1 sub from North Sea to Central Atlantic.", { loc: "n_sea", to: "c_atl" }),
      e("G", "battle", "Central Atlantic attacked by ...", { loc: "c_atl" }),
      e("G", "battle", "Naval battle at Central Atlantic was repulsed.", { loc: "c_atl", result: "lost" }),
    ]);
    const t = cpuTurnSummary(s, { mine: ["J"], cpu: ["B", "G", "A", "R"] });
    expect(t.map((x) => x.power)).toEqual(["B", "G"]);
    expect(t[0]!.name).toBe("United Kingdom");
    expect(t[0]!.lines.map((l) => l.kind)).toEqual(["buy", "attack", "capture", "deploy"]);
    expect(t[0]!.lines[0]!.text).toBe("Bought 2 transport, 1 mobile aa gun.");
    expect(t[0]!.lines[1]).toMatchObject({ loc: "iranian_plateau", from: ["raj", "nile_delta"], sent: [5, 1], result: "won" });
    expect(t[0]!.lines[1]!.text).toBe("Attacked Iran from India and Egypt: won.");
    expect(t[0]!.lines[2]).toMatchObject({ loc: "iranian_plateau", from: [] }); // taken in the battle: the attack line has the arrows
    expect(t[0]!.lines[3]).toMatchObject({ loc: "raj", marks: ["raj", "brit_isles"], placed: 4 });
    expect(t[1]!.lines.map((l) => l.kind)).toEqual(["attack", "capture"]);
    expect(t[1]!.lines[0]).toMatchObject({ loc: "c_atl", from: ["n_sea"], result: "lost" });
    expect(t[1]!.lines[0]!.text).toMatch(/repelled/);
    expect(t[1]!.lines[1]).toMatchObject({ loc: "black_earth", from: ["vistula"] }); // moved into an empty territory
    expect(JSON.stringify(t)).not.toMatch(/Breakthrough/); // private notes stay private

    const m = cpuSummaryMarks(t);
    expect(m.arrows).toEqual([
      { from: "raj", to: "iranian_plateau", n: 5, power: "B", result: "won" },
      { from: "nile_delta", to: "iranian_plateau", n: 1, power: "B", result: "won" },
      { from: "n_sea", to: "c_atl", n: 1, power: "G", result: "lost" },
      { from: "vistula", to: "black_earth", n: 2, power: "G", result: "won" },
    ]);
    expect(m.deploys).toEqual([{ loc: "raj", power: "B", n: null }, { loc: "brit_isles", power: "B", n: null }]);
  });

  it("leaves out humans' turns and is empty once I have played", () => {
    const s = game([e("J", "income", "x"), e("B", "purchase", "Purchased 1 tank."), e("G", "purchase", "Purchased 1 tank."), e("J", "round", "Round 2.")]);
    expect(cpuTurnSummary(s, { mine: ["J"], cpu: ["G"] }).map((x) => x.power)).toEqual(["G"]);
    s.diary!.push(e("J", "purchase", "Purchased 1 tank."));
    expect(cpuTurnSummary(s, { mine: ["J"], cpu: ["B", "G"] })).toEqual([]);
    // since: an entry number, counted across a trim
    s.diaryCut = 10;
    expect(cpuTurnSummary(s, { mine: ["J"], cpu: ["B", "G"], since: 11 }).map((x) => x.power)).toEqual(["B", "G"]);
  });

  it("summarises real bot turns", () => {
    let s = newGame(3, {});
    for (let i = 0; i < POWERS.length; i++) s = botTurn(s); // Japan (me), then the others
    expect(s.active).toBe("J");
    const t = cpuTurnSummary(s, { mine: ["J"], cpu: POWERS.filter((p) => p !== "J") });
    expect(t.length).toBeGreaterThanOrEqual(3);
    expect(t.every((x) => x.power !== "J" && x.lines.length > 0)).toBe(true);
    const m = cpuSummaryMarks(t);
    expect(m.arrows.length).toBeGreaterThan(0);
    expect(m.arrows.every((a) => a.from !== a.to)).toBe(true);
    expect(m.deploys.length).toBeGreaterThan(0);
  });
});
