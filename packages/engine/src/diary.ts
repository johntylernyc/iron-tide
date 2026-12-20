import type { DiaryEntry, GameState, PowerId } from "./types";

export interface DiaryTurn { round: number; power: PowerId; items: DiaryEntry[] }
export interface DiaryFilter {
  /** Show only this power's turns. */
  power?: PowerId | null;
  /** Show only this round. */
  round?: number | null;
  /** Include plain troop moves (hidden by default). */
  moves?: boolean;
}
export interface DiaryView {
  /** Rounds that have any visible entry, ascending. */
  rounds: number[];
  /** Powers that have any visible entry. */
  powers: PowerId[];
  /** Newest turn first. */
  turns: DiaryTurn[];
}

/** The diary keeps at most DIARY_MAX entries; past that the oldest go, down to DIARY_KEEP. */
export const DIARY_MAX = 2500;
export const DIARY_KEEP = 2000;

/** Adds an entry, dropping the oldest when the diary gets too long (counted in diaryCut, so entries keep their numbers). */
export function addDiary(s: GameState, e: DiaryEntry) {
  (s.diary ??= []).push(e);
  if (s.diary.length > DIARY_MAX) {
    const dropped = s.diary.length - DIARY_KEEP;
    s.diary = s.diary.slice(dropped);
    s.diaryCut = (s.diaryCut ?? 0) + dropped;
  }
}

/**
 * The part of the diary a client doesn't hold yet. Entries are numbered from the start of the war (diaryCut + index);
 * a client that holds `have` of them gets entries from `from` on. `from` is below `have` after an undo took entries
 * back, and is `cut` (everything) for a client that holds nothing or less than was dropped.
 */
export interface DiaryTail { cut: number; from: number; total: number; entries: DiaryEntry[] }
/** The diary a client holds: entries numbered from `cut`. */
export interface HeldDiary { cut: number; entries: DiaryEntry[] }

export function diaryTail(s: GameState, have: number): DiaryTail {
  const all = s.diary ?? [], cut = s.diaryCut ?? 0, total = cut + all.length;
  const from = Math.min(Math.max(Math.floor(have) || 0, cut), total);
  return { cut, from, total, entries: all.slice(from - cut) };
}
/** How many entries a held diary counts (what a client sends as `have`). */
export const heldTotal = (h: HeldDiary | null) => (h ? h.cut + h.entries.length : 0);

/**
 * The held diary with a tail added. Null when the held part doesn't line up (an undo across a trim, or a gap): the
 * client then asks for the whole diary again (have = 0).
 */
export function mergeDiary(held: HeldDiary | null, t: DiaryTail): HeldDiary | null {
  if (t.from === t.cut) return { cut: t.cut, entries: [...t.entries] };
  if (!held || held.cut > t.cut || t.from > heldTotal(held)) return null;
  const merged = { cut: t.cut, entries: [...held.entries.slice(t.cut - held.cut, t.from - held.cut), ...t.entries] };
  return heldTotal(merged) === t.total ? merged : null;
}

/** What a client keeps of a game's diary, and the undo number (server undo log) it last saw. */
export interface DiarySync { held: HeldDiary | null; undos: number }
export const freshDiarySync = (): DiarySync => ({ held: null, undos: 0 });
/** What a client sends with each request so the server sends only what it lacks. */
export const diaryClaim = (d: DiarySync) => ({ have: heldTotal(d.held), undos: d.undos });

/**
 * A server view with the diary put back into its state, so everything else reads state.diary as before (web remote.ts,
 * iOS bridge.ts). A view from an older server carries the whole diary in its state. Null when the tail doesn't line
 * up: `d` is cleared, and the client loads the game again with nothing held.
 */
export function adoptDiary<V extends { state: GameState | null; diary?: DiaryTail & { undos: number } }>(d: DiarySync, v: V): V | null {
  if (!v.state) return v;
  if (!v.diary) { d.held = { cut: v.state.diaryCut ?? 0, entries: v.state.diary ?? [] }; return v; }
  const merged = mergeDiary(d.held, v.diary);
  if (!merged) { d.held = null; d.undos = 0; return null; }
  d.held = merged; d.undos = v.diary.undos;
  const { diary: _tail, ...rest } = v;
  return { ...rest, state: { ...v.state, diary: merged.entries, ...(merged.cut ? { diaryCut: merged.cut } : {}) } } as V;
}

/** What `viewer` may read: private notes (research rolls) stay with their owner; spectators (null) see none. */
export function visibleDiary(game: GameState, viewer: PowerId | null): DiaryEntry[] {
  return (game.diary ?? []).filter((e) => !e.only || e.only === viewer);
}

/** The war diary grouped by turn, filtered by power and round. Shared by web and iOS. */
export function diaryView(game: GameState, viewer: PowerId | null, f: DiaryFilter = {}): DiaryView {
  const all = visibleDiary(game, viewer);
  const rounds = [...new Set(all.map((e) => e.round))].sort((a, b) => a - b);
  const powers = [...new Set(all.map((e) => e.power))];
  const turns: DiaryTurn[] = [];
  for (const e of all) {
    if (f.power && e.power !== f.power) continue;
    if (f.round != null && e.round !== f.round) continue;
    if (!f.moves && e.kind === "move") continue;
    const last = turns[turns.length - 1];
    if (last && last.round === e.round && last.power === e.power) last.items.push(e);
    else turns.push({ round: e.round, power: e.power, items: [e] });
  }
  return { rounds, powers, turns: turns.reverse() };
}
