// The web tab (and the iOS bridge) keep the diary and get only new entries (engine adoptDiary); an older server's full
// diary still works.
import { describe, expect, it, vi } from "vitest";
vi.mock("./live", () => ({ connected: () => true, watchGame: () => () => {}, watchStatus: () => () => {}, watchUser: () => () => {} }));
import { adoptDiary as withDiary, diaryClaim, newGame, type DiaryEntry } from "@game/engine";
import type { GameView } from "./remote";

const e = (text: string): DiaryEntry => ({ round: 1, power: "G", kind: "move", text });
function view(diary: DiaryEntry[] | undefined, tail?: GameView["diary"]): GameView {
  const state = { ...newGame(1), diary };
  if (tail) delete (state as any).diary;
  return { id: "g", name: "G", status: "active", version: 1, winner: null, hostId: "h", deadline: null, mine: ["G"], canUndo: false,
    config: { turnHours: 24, toggles: {} }, seats: [], state, ...(tail ? { diary: tail } : {}) } as GameView;
}

describe("adoptDiary", () => {
  it("keeps an older server's whole diary", () => {
    const held = { held: null, undos: 0 };
    const v = withDiary(held, view([e("a"), e("b")]))!;
    expect(v.state!.diary!.map((x) => x.text)).toEqual(["a", "b"]);
    expect(diaryClaim(held)).toEqual({ have: 2, undos: 0 });
  });
  it("puts the tail back into the state", () => {
    const held = { held: null, undos: 0 };
    withDiary(held, view(undefined, { cut: 0, from: 0, total: 2, entries: [e("a"), e("b")], undos: 3 }));
    const v = withDiary(held, view(undefined, { cut: 0, from: 2, total: 3, entries: [e("c")], undos: 3 }))!;
    expect(v.state!.diary!.map((x) => x.text)).toEqual(["a", "b", "c"]);
    expect((v as any).diary).toBeUndefined();
    expect(diaryClaim(held)).toEqual({ have: 3, undos: 3 });
  });
  it("drops what it holds when the tail doesn't line up, so the game loads whole", () => {
    const held = { held: null, undos: 0 };
    withDiary(held, view(undefined, { cut: 0, from: 0, total: 2, entries: [e("a"), e("b")], undos: 0 }));
    expect(withDiary(held, view(undefined, { cut: 0, from: 5, total: 6, entries: [e("f")], undos: 0 }))).toBeNull();
    expect(diaryClaim(held)).toEqual({ have: 0, undos: 0 });
  });
});
