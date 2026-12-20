// The diary is sent to online clients a tail at a time: entries keep their numbers across a trim (diaryCut), and a
// client's merged copy always equals the server's, through moves, undos and trims.
import { describe, expect, it } from "vitest";
import { DIARY_KEEP, DIARY_MAX, addDiary, diaryTail, heldTotal, mergeDiary, type HeldDiary } from "./diary";
import { newGame } from "./engine";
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
