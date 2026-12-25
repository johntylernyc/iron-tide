import { RULES, SEA_NAMES } from "./data";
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

/** One line of the CPU turn summary. `loc` is where the map goes when the line is tapped. */
export interface SummaryLine {
  kind: "buy" | "attack" | "capture" | "deploy";
  text: string;
  loc: string | null;
  /** Attack and capture lines: where the attackers came from (one map arrow each, to `loc`). */
  from: string[];
  /** How many units came from each of `from` (same order). */
  sent: number[];
  /** Attack lines: how it ended. "raid" is a bombing raid on a facility. */
  result?: "won" | "lost" | "draw" | "retreated" | "raid";
  /** Deploy lines: the facilities units were placed at (one map marker each). */
  marks: string[];
  /** Deploy lines: how many units were placed (null when the diary doesn't say per facility). */
  placed?: number;
}
/** One CPU power's turn, as the summary card shows it (#294). */
export interface SummaryTurn { round: number; power: PowerId; name: string; lines: SummaryLine[] }
/** The map overlay drawn while the summary is open. */
export interface SummaryMarks {
  arrows: { from: string; to: string; n: number; power: PowerId; result?: SummaryLine["result"] }[];
  /** n: units placed there, when known (one facility); null when several shared the deploy. */
  deploys: { loc: string; power: PowerId; n: number | null }[];
}

const placeName = (id: string) => RULES.regions[id]?.name ?? SEA_NAMES[id] ?? id;
let byName: Map<string, string> | null = null;
const placeId = (name: string) => (byName ??= new Map(Object.entries(RULES.regions).map(([id, r]) => [r.name, id]))).get(name);
const listText = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}` : xs[0] ?? "");
/** Units named in a move line ("Advanced 5 infantry, 1 artillery from ..."). */
const unitsIn = (text: string) => [...(text.split(" from ")[0] ?? "").matchAll(/(\d+) /g)].reduce((n, x) => n + Number(x[1]), 0);
const RESULT_TEXT: Record<string, string> = { won: "won", lost: "repelled", draw: "both sides destroyed", retreated: "retreated" };

/** The lines for one power's turn (its diary entries, in order): buys, then attacks, captures and deploys. */
function summaryLines(items: DiaryEntry[]): SummaryLine[] {
  const buys: SummaryLine[] = [], attacks: SummaryLine[] = [], captures: SummaryLine[] = [], deploys: SummaryLine[] = [];
  // the attack moves into `loc`: moves there before its battle (or raid) began; later moves there are support moves
  const origins = (loc: string, before: number) => {
    const at = new Map<string, number>();
    for (const e of items.slice(0, before)) if (e.kind === "move" && e.to === loc && e.loc && e.loc !== loc) at.set(e.loc, (at.get(e.loc) ?? 0) + unitsIn(e.text));
    return { from: [...at.keys()], sent: [...at.values()] };
  };
  const fought = new Map<string, { first: number; last: DiaryEntry }>();
  items.forEach((e, i) => {
    if (e.kind !== "battle" || !e.loc) return;
    const b = fought.get(e.loc);
    if (!b) fought.set(e.loc, { first: i, last: e });
    else if (e.result && e.result !== "ongoing") b.last = e;
  });
  items.forEach((e, i) => {
    if (e.kind === "purchase") buys.push({ kind: "buy", text: e.text.replace(/^Purchased /, "Bought ").replace(/_/g, " "), loc: null, from: [], sent: [], marks: [] });
    else if (e.kind === "raid" && e.loc) attacks.push({ kind: "attack", text: e.text, loc: e.loc, ...origins(e.loc, i), result: "raid", marks: [] });
    else if (e.kind === "battle" && e.loc && fought.get(e.loc)?.first === i) {
      const { last } = fought.get(e.loc)!;
      const result = last.result && last.result !== "ongoing" ? last.result : undefined;
      const { from, sent } = origins(e.loc, i);
      const text = `Attacked ${placeName(e.loc)}${from.length ? ` from ${listText(from.map(placeName))}` : ""}${result ? `: ${RESULT_TEXT[result]}` : ""}.`;
      attacks.push({ kind: "attack", text, loc: e.loc, from, sent, ...(result ? { result } : {}), marks: [] });
    } else if (e.kind === "capture") {
      // an empty territory taken by moving in: the move that took it is written just after the capture
      const next = items[i + 1];
      const took = e.loc && !fought.has(e.loc) && next?.kind === "move" && next.loc && next.loc !== e.loc ? next : null;
      captures.push({ kind: "capture", text: e.text, loc: e.loc ?? null, from: took ? [took.loc!] : [], sent: took ? [unitsIn(took.text)] : [], marks: [] });
    } else if (e.kind === "deploy") {
      const m = /^Deployed (\d+) units? at (.+)\.$/.exec(e.text), at = m?.[2];
      const marks = at ? at.split(", ").map(placeId).filter((x): x is string => !!x) : [];
      if (!marks.length && e.loc) marks.push(e.loc);
      deploys.push({ kind: "deploy", text: e.text, loc: marks[0] ?? null, from: [], sent: [], marks, ...(m ? { placed: Number(m[1]) } : {}) });
    }
  });
  return [...buys, ...attacks, ...captures, ...deploys];
}

/**
 * What the CPU powers did since `mine` last played (#294): one section per CPU turn, oldest first, with what each
 * bought, attacked (from where, and how it ended), captured and deployed. By default it starts after the last diary
 * entry any of `mine` wrote; `since` (an entry number, diaryCut + index) starts it there instead. Online games read the
 * diary the client holds (put back into the state by adoptDiary). Shared by web, iOS and Android.
 */
export function cpuTurnSummary(game: GameState, opts: { mine: PowerId[]; cpu: PowerId[]; since?: number }): SummaryTurn[] {
  const all = game.diary ?? [], cut = game.diaryCut ?? 0, mine = new Set(opts.mine), cpu = new Set(opts.cpu);
  let start = opts.since != null ? Math.max(0, opts.since - cut) : 0;
  // (the new round's heading is written in the name of the power that starts it, before it has played)
  if (opts.since == null) for (let i = all.length - 1; i >= 0; i--) if (mine.has(all[i]!.power) && all[i]!.kind !== "round") { start = i + 1; break; }
  const turns: SummaryTurn[] = [];
  let cur: { round: number; power: PowerId; items: DiaryEntry[] } | null = null;
  const flush = () => {
    if (!cur || !cpu.has(cur.power) || mine.has(cur.power)) return;
    const lines = summaryLines(cur.items);
    if (lines.length) turns.push({ round: cur.round, power: cur.power, name: RULES.factions[cur.power].name, lines });
  };
  for (const e of all.slice(start)) {
    if (e.only) continue; // private notes (research rolls) are never shown to anyone else
    if (cur && cur.round === e.round && cur.power === e.power) cur.items.push(e);
    else { flush(); cur = { round: e.round, power: e.power, items: [e] }; }
  }
  flush();
  return turns;
}

/** The map overlay for a summary: an arrow per attack origin, a marker per facility units were deployed at. */
export function cpuSummaryMarks(turns: SummaryTurn[]): SummaryMarks {
  const arrows: SummaryMarks["arrows"] = [], deploys: SummaryMarks["deploys"] = [];
  for (const t of turns) for (const l of t.lines) {
    if ((l.kind === "attack" || l.kind === "capture") && l.loc) l.from.forEach((f, i) => arrows.push({ from: f, to: l.loc!, n: l.sent[i] ?? 0, power: t.power, ...(l.result ? { result: l.result } : l.kind === "capture" ? { result: "won" as const } : {}) }));
    if (l.kind === "deploy") for (const m of l.marks) deploys.push({ loc: m, power: t.power, n: l.marks.length === 1 ? l.placed ?? null : null });
  }
  return { arrows, deploys };
}
