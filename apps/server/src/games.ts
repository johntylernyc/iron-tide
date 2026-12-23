import crypto from "node:crypto";
import type { FastifyInstance, FastifyRequest } from "fastify";
import type pg from "pg";
import { POWERS, RULES, apply, botTurn, cancelOrders, diaryTail, filterText, newGame, pendingBattles, plannedOrders, EngineError, type Action, type ChatMessage, type GameState, type PlannedOrder, type PowerId } from "@game/engine";
import { pool } from "./db";
import { AuthError, userFromRequest, type User } from "./auth";
import { recordOnlineWar } from "./accounts";
import { blockedBy, blockedWithAny } from "./safety";
import { viewerRef } from "./refs";
import { pushEnabled, pushLater, pushUser } from "./push";
import { later } from "./background";
import { analyticsAction, analyticsBotTurn, analyticsFinish, analyticsStart, analyticsUndo } from "./analytics";
import { mailer } from "./mailer";
import { joinOpen } from "./listing";
import { endedFields, endedOf } from "./ended";
import { END_GAMES_UPDATE } from "./migrations";
import { NameNotAllowed, allowedName, masked, shown, shownGame, shownGameSql, shownHandleSql, shownName, shownNameSql } from "./names";

const NO_UNDO = new Set(["fight", "retreat", "submerge", "raid", "research", "policy"]);
/** Moves that roll dice: never part of a batch (POST /games/:id/actions), so each is rolled and saved on its own. */
export const BATCH_NEVER = new Set(["fight", "retreat", "raid", "research"]);
/** The most moves one batch may carry. */
export const ACTION_BATCH_MAX = 100;
/** Actions that move the game to its next phase (research also leaves the research phase). */
const ADVANCE = new Set(["endPhase", "research"]);
/** Where the client thought the game was when it sent an advance. */
export interface ExpectPhase { phase?: string; round?: number; active?: string }
/**
 * An advance sent for a phase the game has already left (a double click, a second tap, a replay) is a no-op: the client
 * gets the current view instead of the game moving on twice. Only fields the client sent are compared, and a request
 * without `expect` (older clients) is never held back.
 */
export function staleAdvance(state: GameState, a: Action, expect: unknown): boolean {
  if (!ADVANCE.has(a.type) || !expect || typeof expect !== "object") return false;
  const e = expect as ExpectPhase;
  return (typeof e.phase === "string" && e.phase !== state.phase)
    || (typeof e.round === "number" && e.round !== state.round)
    || (typeof e.active === "string" && e.active !== state.active);
}
/** Tighter per-client limit for sign-in, joining by code and sending invite emails (brute force and spam). */
const authLimit = () => ({ max: Number(process.env.AUTH_RATE_LIMIT_PER_MIN ?? 10), timeWindow: "1 minute" });
const APP_URL = () => process.env.APP_URL ?? "http://localhost:5173";
type Db = pg.PoolClient;
/**
 * Every games column a route reads, and the undo depth (rows in game_undo, an index range). The old history column is
 * left out: it is no longer read (migration 14).
 */
export const GAME_COLS = "id, name, status, host_id, invite_code, config, state, version, turn_deadline, warned, winner, ended_reason, created_at, updated_at, shown_name, diary_undos, grace_user, grace_final, (select count(*)::int from game_undo u where u.game_id = games.id) as undo_steps, "
  // One entry per undo step, oldest first: false for a step saved without its action (before migration 19), null for
  // an action that isn't a planned order, else the order (cancelOrders). Small: never the step's state.
  + "(select coalesce(jsonb_agg(case when u.act is null then 'false'::jsonb else coalesce(u.ord, 'null'::jsonb) end order by u.step), '[]'::jsonb) from game_undo u where u.game_id = games.id) as undo_ords";
/** How many undo steps a turn keeps (the oldest goes first). */
const UNDO_MAX = 61;

/**
 * Pushes and emails wait for the game's transaction to commit (withGame), so no row lock is held while Apple or the
 * mail provider answers and nothing goes out for a move that rolled back. Outside withGame they start right away.
 */
const pending = new WeakMap<Db, (() => Promise<unknown>)[]>();
function afterCommit(db: Db, label: string, work: () => Promise<unknown>) {
  const q = pending.get(db);
  if (q) q.push(work); else later(label, work);
}

export interface GameRow {
  id: string; name: string; status: "lobby" | "active" | "finished"; host_id: string; invite_code: string;
  /** groups: the powers each player plays (engine buildGroups), host first; absent in per-power games. */
  config: { seed: number; toggles: Record<string, boolean | number>; turnHours: number; players?: number; groups?: PowerId[][]; public?: boolean; joinHours?: number };
  state: GameState | null; version: number; undo_steps: number; undo_ords?: (StoredOrder | null | false)[]; diary_undos?: DiaryUndo[]; turn_deadline: Date | null; warned: boolean; winner: string | null;
  created_at?: Date;
  /** Why a finished game ended without a result (ended.ts; migration 21), else null. Its state is the old map's: never sent. */
  ended_reason?: string | null;
  /** A moderator's neutral name in force (name-overrides.ts); `name` stays the original. Show it with shownGame(g). */
  shown_name?: string | null;
  /** The player whose timed-out turn is in its grace period (turn_deadline is its end), and whether its last push went. */
  grace_user?: string | null; grace_final?: boolean;
}
/** A planned order as an undo step stores it: the phase it was made in, with no index (that is the step's position). */
export type StoredOrder = Omit<PlannedOrder, "index"> & { phase: string };
/** The order an action makes, worked out when it is applied (before: the state it ran on, after: the state it made). */
export function storedOrder(before: GameState, a: Action, after: GameState): StoredOrder | null {
  const o = plannedOrders([before], [a], before.phase, after)[0];
  if (!o) return null;
  const { index: _index, ...rest } = o;
  return { ...rest, phase: before.phase };
}
/**
 * The current phase's cancellable orders, for the player whose turn it is (cancelOrders indices). Empty when any step
 * was saved without its action: those turns use Undo only.
 */
export function ordersOf(g: GameRow): PlannedOrder[] {
  const ords = g.undo_ords ?? [];
  if (!g.state || ords.length !== g.undo_steps || ords.some((o) => o === false)) return [];
  const out: PlannedOrder[] = [];
  ords.forEach((o, index) => { if (o && o.phase === g.state!.phase) { const { phase: _p, ...rest } = o; out.push({ ...rest, index }); } });
  return out;
}

/** One undo of the game's log: n counts up; low is the diary length it went back to. */
export interface DiaryUndo { n: number; low: number }
/** How many undos the log keeps. A client that last saw an older one gets the whole diary. */
const DIARY_UNDOS = 50;
/** What a client holds of the diary: `have` entries, as of undo `undos` (both 0 for nothing). */
export interface DiaryHeld { have: number; undos: number }
/** Reads a client's diary claim from a query or body; null (send the whole diary in the state, as before) when absent. */
export function diaryHeld(have: unknown, undos: unknown): DiaryHeld | null {
  const h = Number(have), u = Number(undos ?? 0);
  return have === undefined || have === null || !Number.isInteger(h) || h < 0 || !Number.isInteger(u) || u < 0 ? null : { have: h, undos: u };
}
/**
 * Where a client's tail starts: what it holds, or less when an undo since then took entries back (they may differ from
 * what the client holds), or 0 (everything) when the log no longer reaches back to what it last saw.
 */
export function diaryFrom(log: DiaryUndo[], held: DiaryHeld): number {
  const later = log.filter((u) => u.n > held.undos);
  if (log.length && later.length === log.length && log[0]!.n > held.undos + 1) return 0; // the log doesn't reach back that far
  return Math.min(held.have, ...later.map((u) => u.low));
}

export interface SeatRow {
  power: PowerId; kind: "open" | "human" | "bot"; user_id: string | null; name: string | null; email: string | null; notify: boolean | null; email_when_push?: boolean | null; cpu_fill?: boolean; handle?: string | null;
  push_team_chat?: boolean | null; push_global_chat?: boolean | null;
}

/**
 * What a viewer may see of the game: never the dice state, and of other powers' research only the breakthroughs
 * already revealed in use (the owner always sees their own). The last research result is shown only to its power.
 */
export function viewerState(s: GameState | null, mine: PowerId[]): GameState | null {
  if (!s) return null;
  const tech = Object.fromEntries(POWERS.map((p) => [p, mine.includes(p) ? s.tech[p] ?? [] : (s.tech[p] ?? []).filter((t) => s.revealed?.[p]?.includes(t))])) as GameState["tech"];
  // Another power's private notes (research rolls) keep their place in the diary but not their text.
  const diary = s.diary?.map((e) => (e.only && !mine.includes(e.only) ? { round: e.round, power: e.power, kind: e.kind, only: e.only, text: "" } : e));
  return { ...s, rng: 0, tech, diary, lastResearch: s.lastResearch && mine.includes(s.lastResearch.power) ? s.lastResearch : undefined } as GameState;
}

/**
 * The game settings a client may see. The dice seed stays on the server: the engine's dice are a deterministic
 * stream from it, so the seed plus the public move history would let a client predict every roll.
 */
export function publicConfig(c: GameRow["config"]): Omit<GameRow["config"], "seed"> {
  const { seed: _seed, ...rest } = c;
  return rest;
}

export async function loadSeats(db: Pool | Db, gameId: string): Promise<SeatRow[]> {
  const { rows } = await db.query(
    `select s.power, s.kind, s.user_id, s.cpu_fill, ${shownNameSql()} as name, ${shownHandleSql()} as handle, u.email, u.notify, u.email_when_push, u.push_team_chat, u.push_global_chat
       from seats s left join users u on u.id = s.user_id where s.game_id = $1`, [gameId]);
  return POWERS.map((p) => rows.find((r) => r.power === p) ?? { power: p, kind: "open", user_id: null, name: null, email: null, notify: null });
}
type Pool = pg.Pool;

/** Alliance chat is only sent to players on that side (spectators see the world channel only). */
function muteChat(state: GameState | null, muted: Set<PowerId>): GameState | null {
  return state && muted.size && state.chat ? { ...state, chat: state.chat.filter((m) => !muted.has(m.from)) } : state;
}
/** Who may read a message: the world channel ("all") is for everyone at the table, alliance messages only for that side. */
function canRead(m: { from: PowerId; channel: string }, mine: PowerId[]): boolean {
  return m.channel === "all" || mine.some((p) => RULES.factions[p].team === RULES.factions[m.from].team);
}
function filterChat<T extends { chat?: { from: PowerId; channel: string }[] } | null>(state: T, mine: PowerId[]): T {
  if (!state || !state.chat) return state;
  return { ...state, chat: state.chat.filter((m) => canRead(m, mine)) };
}

/** The view with blocked players' chat removed. Every response that carries a game goes through this. */
/**
 * The view with blocked players' chat removed. Every response that carries a game goes through this. With `held` (a
 * client that keeps the diary) the state comes without its diary, and `diary` carries only the entries it lacks.
 */
export async function viewFor(g: GameRow, seats: SeatRow[], me: User, held: DiaryHeld | null = null) {
  const v = view(g, seats, me, await blockedBy(me.id), g.status === "active" ? await timeoutsOf(g.id, me.id) : 0);
  if (!held || !v.state) return v;
  const log = g.diary_undos ?? [];
  const { diary: _full, ...state } = v.state;
  return { ...v, state, diary: { ...diaryTail(v.state, diaryFrom(log, held)), undos: log.at(-1)?.n ?? 0 } };
}

function view(g: GameRow, seats: SeatRow[], me: User, blocked: Set<string> = new Set(), timeouts = 0) {
  // A game ended without a result (ended.ts) keeps a state this release's map can't show, so the view carries none: the
  // apps show endedTitle and endedNote instead of the board.
  const state = g.ended_reason ? null : g.state;
  const mine = seats.filter((s) => s.user_id === me.id).map((s) => s.power);
  const muted = new Set(seats.filter((s) => s.user_id && blocked.has(s.user_id)).map((s) => s.power));
  return {
    // The override first (shownGame), then the filter for everyone but the host (shown).
    id: g.id, name: shown(shownGame(g), g.host_id, me.id), status: g.status, version: g.version, config: publicConfig(g.config), winner: g.winner, ...endedFields(g.ended_reason),
    // hostId and seats' userId: your own account id, anyone else's as a per-viewer reference (refs.ts)
    inviteCode: mine.length || g.host_id === me.id ? g.invite_code : undefined, hostId: viewerRef(me.id, g.host_id),
    deadline: g.turn_deadline, mine,
    // The turn timed out and is in its grace period (deadline is its end); timeouts: yours in this game (MAX_GRACE get one).
    grace: g.status === "active" && !!g.grace_user, timeouts, maxGrace: MAX_GRACE,
    // Other players' names and handles go through the name filter; your own come back as stored.
    seats: seats.map((s) => ({ power: s.power, kind: s.kind, userName: shown(s.name, s.user_id, me.id), handle: shown(s.handle ?? null, s.user_id, me.id), userId: viewerRef(me.id, s.user_id), cpuFill: !!s.cpu_fill,
      // P1: a player you have blocked (only your own blocks: nobody learns who blocked them)
      ...(s.user_id && blocked.has(s.user_id) ? { blockedByYou: true } : {}) })),
    state: muteChat(filterChat(viewerState(state, mine), mine), muted),
    canUndo: !!state && g.undo_steps > 0,
    // This phase's planned orders, each cancellable (POST /games/:id/cancel); only the player whose turn it is gets them.
    orders: g.status === "active" && g.state && seats.find((s) => s.power === g.state!.active)?.user_id === me.id ? ordersOf(g) : undefined,
    // A public lobby is listed under Open games (and offered by Find a game) only while it is open for joining.
    publicListing: g.status === "lobby" && g.config.public ? (joinOpen(g) ? "listed" : "expired") : undefined,
  };
}

/**
 * Turn emails are a fallback for push: one goes when no push reached a device of the player (no iOS app, signed out,
 * push off), or always when they chose that (email_when_push); never when they turned turn emails off.
 */
export function wantsEmail(seat: Pick<SeatRow, "email" | "notify" | "email_when_push">, delivered: number): boolean {
  return !!seat.email && seat.notify !== false && (seat.email_when_push === true || delivered === 0);
}

async function notifyTurn(g: GameRow, seats: SeatRow[]) {
  if (!g.state || g.state.winner) return;
  const seat = seats.find((s) => s.power === g.state!.active);
  if (!seat || seat.kind !== "human" || !seat.user_id) return;
  const f = RULES.factions[g.state.active];
  const name = shown(shownGame(g), g.host_id, seat.user_id);
  const delivered = await pushUser(seat.user_id, { kind: "turn", game: g.id, title: "Your turn", body: `${f.name}, round ${g.state.round} in "${name}"` }).catch(() => 0);
  if (!wantsEmail(seat, delivered)) return;
  await mailer.send({
    to: seat.email!,
    subject: `Your turn as ${f.name} in "${name}"`,
    text: `It's your turn (${f.name}, round ${g.state.round}) in "${name}".\n\nPlay: ${APP_URL()}/?game=${g.id}\n${g.turn_deadline ? `Play by ${g.turn_deadline.toUTCString()}, before your turn times out.` : ""}`,
  }).catch((e) => console.error("mail failed", e));
}
async function notifyFinished(g: GameRow, seats: SeatRow[]) {
  const told = new Set<string>();
  for (const s of seats) {
    if (s.kind !== "human" || !s.user_id || told.has(s.user_id)) continue;
    told.add(s.user_id);
    const name = shown(shownGame(g), g.host_id, s.user_id);
    const delivered = await pushUser(s.user_id, { kind: "finished", game: g.id, title: "The war is over", body: `"${name}": ${g.state!.winner} win` }).catch(() => 0);
    if (!wantsEmail(s, delivered)) continue;
    await mailer.send({ to: s.email!, subject: `"${name}" is over: ${g.state!.winner} win`, text: `${g.state!.winReason ?? ""}\n\nSee the final map: ${APP_URL()}/?game=${g.id}` }).catch(() => {});
  }
}

/** A player gets at most one chat push per game and channel in this many seconds; the rest of a burst is skipped. */
export const CHAT_PUSH_GAP_S = 30;
const CHAT_PUSH_CHARS = 180;

/**
 * Push a new chat message to the players who may read it and turned that channel on (team chat on by default, global
 * chat off). Never to the sender (any of their seats), the CPU, empty seats, or anyone who has blocked the sender.
 * Called after the message is committed, outside the game lock.
 */
export async function notifyChat(g: GameRow, seats: SeatRow[], senderId: string, m: ChatMessage) {
  if (!pushEnabled()) return;
  const players = new Map<string, { mine: PowerId[]; team: boolean; global: boolean }>();
  for (const s of seats) {
    if (s.kind !== "human" || !s.user_id || s.user_id === senderId) continue;
    const p = players.get(s.user_id) ?? { mine: [], team: s.push_team_chat !== false, global: s.push_global_chat === true };
    p.mine.push(s.power);
    players.set(s.user_id, p);
  }
  const channel = m.channel === "all" ? "Global chat" : "Team chat";
  const head = `${RULES.factions[m.from].name} · ${channel}`;
  const titleFor = (userId: string) => { const name = shown(shownGame(g), g.host_id, userId); return head.length + name.length <= 60 ? `${head} · ${name}` : head; };
  const text = filterText(m.text).masked;
  const body = text.length > CHAT_PUSH_CHARS ? `${text.slice(0, CHAT_PUSH_CHARS - 1).trimEnd()}…` : text;
  // A moderator may hide the message while these pushes are still going out: checked before each one is claimed and sent.
  const hidden = async () => !!(await pool.query("select 1 from hidden_messages where game_id = $1 and message_id = $2", [g.id, m.id])).rowCount;
  for (const [userId, p] of players) {
    if (!canRead(m, p.mine) || !(m.channel === "all" ? p.global : p.team)) continue;
    if ((await blockedBy(userId)).has(senderId)) continue;
    if (await hidden()) return;
    // Claims the slot only if the last chat push for this game and channel is older than the gap (one statement, so
    // two messages at once can't both claim it).
    const { rowCount } = await pool.query(
      `insert into chat_push_log (user_id, game_id, channel) values ($1, $2, $3)
       on conflict (user_id, game_id, channel) do update set sent_at = now() where chat_push_log.sent_at < now() - make_interval(secs => $4)`,
      [userId, g.id, m.channel, CHAT_PUSH_GAP_S]);
    if (!rowCount) continue;
    await pushUser(userId, { kind: "chat", game: g.id, title: titleFor(userId), body });
  }
}

/** Auto-pass for an unresponsive player: resolve open fights, then skip through every phase. */
export function autoPass(state: GameState): GameState {
  let s = state;
  const who = s.active;
  let guard = 0;
  while (!s.winner && s.active === who && guard++ < 80) {
    if (s.phase === "combat") {
      const b = pendingBattles(s)[0];
      if (b) { try { s = apply(s, { type: "fight", loc: b, mode: "all" }); } catch { try { s = apply(s, { type: "retreat", loc: b }); } catch { break; } } continue; }
    }
    s = apply(s, { type: "endPhase" });
  }
  return s;
}

/** Let server-side bots play until a human is up (or the game ends). */
function runBots(s: GameState, seats: SeatRow[], turns: GameState[] = []): GameState {
  let guard = 0;
  while (!s.winner && guard++ < 10) {
    const seat = seats.find((x) => x.power === s.active);
    if (seat?.kind !== "bot") break;
    turns.push(s);
    s = botTurn(s);
  }
  return s;
}

async function save(db: Db, g: GameRow, state: GameState, undo: "push" | "clear", seats: SeatRow[], hoursOverride?: number, act?: Action) {
  const turnChanged = g.state ? g.state.active !== state.active || g.state.round !== state.round || !!state.winner : true;
  const deadline = state.winner ? null : turnChanged ? new Date(Date.now() + (hoursOverride ?? g.config.turnHours) * 3600_000) : g.turn_deadline;
  const status = state.winner ? "finished" : "active";
  // Undo reaches back to the start of the turn, or to the last move that can't be taken back (dice, research).
  const push = undo === "push" && !turnChanged && !!g.state;
  if (push) {
    const { chat: _chat, ...snapshot } = g.state!;
    // The action is kept with the state it ran on, so one planned order can be cancelled and the rest replayed (/cancel).
    const ord = act ? storedOrder(g.state!, act, state) : null;
    await db.query("insert into game_undo (game_id, step, state, act, ord) select $1, coalesce(max(step), 0) + 1, $2, $3, $4 from game_undo where game_id = $1",
      [g.id, JSON.stringify(snapshot), act ? JSON.stringify(act) : null, ord ? JSON.stringify(ord) : null]);
    await db.query("delete from game_undo where game_id = $1 and step <= (select max(step) from game_undo where game_id = $1) - $2", [g.id, UNDO_MAX]);
  } else if (g.undo_steps) await db.query("delete from game_undo where game_id = $1", [g.id]);
  const { rows } = await db.query(
    // history='[]': the old column is emptied as games move on (an older server reads it; a later release drops it).
    `update games set state=$2, version=version+1, history='[]', turn_deadline=$3, status=$4, winner=$5, warned=$6, updated_at=now(),
            grace_user = case when $7 then null else grace_user end, grace_final = not $7 and grace_final where id=$1 returning ${GAME_COLS}`,
    [g.id, JSON.stringify(state), deadline, status, state.winner ? String(state.winner) : null, turnChanged ? false : g.warned, turnChanged]);
  const ng = rows[0] as GameRow;
  if (turnChanged) await logTurn(db, g, state, seats);
  if (state.winner && !g.state?.winner) { await recordOnlineWar(db, g.id, state, seats); await analyticsFinish(db, g.id, state); }
  if (turnChanged) afterCommit(db, "turn notify", () => (state.winner ? notifyFinished(ng, seats) : notifyTurn(ng, seats)));
  return ng;
}

export async function withGame<T>(id: string, fn: (db: Db, g: GameRow, seats: SeatRow[]) => Promise<T>): Promise<T> {
  const db = await pool.connect();
  const queued: (() => Promise<unknown>)[] = [];
  pending.set(db, queued);
  try {
    await db.query("begin");
    const { rows } = await db.query(`select ${GAME_COLS} from games where id=$1 for update`, [id]);
    if (!rows[0]) throw httpError(404, "No such game");
    const seats = await loadSeats(db, id);
    const out = await fn(db, rows[0] as GameRow, seats);
    await db.query("commit");
    for (const work of queued) later("notify", work);
    return out;
  } catch (e) { await db.query("rollback"); throw e; } finally { pending.delete(db); db.release(); }
}
export class HttpError extends Error { constructor(public status: number, m: string) { super(m); } }
export const httpError = (s: number, m: string) => new HttpError(s, m);

/**
 * The turn log (migration 22): when the turn changes, the open row (a player's turn) ends as played, unless the timer,
 * a Forfeit or a removal closed it first (closeTurn), and the next player's turn opens. CPU turns have no row.
 */
async function logTurn(db: Db, g: GameRow, state: GameState, seats: SeatRow[]) {
  await closeTurn(db, g.id, "played");
  const seat = seats.find((x) => x.power === state.active);
  if (state.winner || seat?.kind !== "human" || !seat.user_id) return;
  await db.query("insert into turn_log (game_id, round, power, user_id) values ($1, $2, $3, $4)", [g.id, state.round, state.active, seat.user_id]);
}
export async function closeTurn(db: Db, gameId: string, how: "played" | "auto_pass" | "forfeit" | "timeout") {
  await db.query("update turn_log set ended_at = now(), ended_by = $2 where game_id = $1 and ended_at is null", [gameId, how]);
}

/** Every player seated in a running game has started it (the auto-leave rate's games: migration 18). Repeats are no-ops. */
export async function recordPlays(db: Db, gameId: string) {
  await db.query("insert into online_plays (user_id, game_id) select distinct user_id, game_id from seats where game_id = $1 and user_id is not null on conflict do nothing", [gameId]);
}

/** Deal the opening position and hand the first turn out (bots move first if they hold it). Caller holds the game lock. */
export async function startGame(db: Db, g: GameRow, seats: SeatRow[], userId: string | null) {
  const state = newGame(g.config.seed, g.config.toggles as any);
  await analyticsStart(db, g.id, g.config.seed, g.config.toggles, seats);
  await recordPlays(db, g.id);
  return advance(db, { ...g, state: null, status: "active" }, seats, state, "clear");
}

export async function advance(db: Db, g: GameRow, seats: SeatRow[], state: GameState, undo: "push" | "clear", act?: Action) {
  let saved = await save(db, g, state, undo, seats, undefined, act);
  if (saved.state && !saved.state.winner) {
    const turns: GameState[] = [];
    const after = runBots(saved.state, seats, turns);
    for (const t of turns) await analyticsBotTurn(db, g.id, t);
    if (after !== saved.state) saved = await save(db, saved, after, "clear", seats);
  }
  return saved;
}

/** A player's first MAX_GRACE timed-out turns in a game get a grace period; the next one removes them at once. */
export const MAX_GRACE = 2;
const GRACE_MAX_MS = 8 * 3_600_000;
/** The last push of a grace period goes when this much of it is left. */
export const FINAL_PUSH_MS = 15 * 60_000;
/** A grace period lasts as long as a turn, but never more than 8 hours. */
export const graceMs = (turnHours: number) => Math.min(GRACE_MAX_MS, Math.round(turnHours * 3_600_000));
/** "8 hours", "45 minutes": how long a grace period gives, for the pushes and emails. */
export function graceText(ms: number): string {
  const min = Math.max(1, Math.round(ms / 60_000));
  if (min < 60 || min % 60) return `${min} minute${min === 1 ? "" : "s"}`;
  return `${min / 60} hour${min === 60 ? "" : "s"}`;
}

async function timeoutsOf(gameId: string, userId: string): Promise<number> {
  const { rows } = await pool.query("select timeouts from seat_timeouts where game_id = $1 and user_id = $2", [gameId, userId]);
  return rows[0]?.timeouts ?? 0;
}

/** A push to one player about their turn's timer, with the email fallback (wantsEmail). Sent after the commit. */
function tellIdle(db: Db, g: GameRow, seat: SeatRow, kind: "grace" | "final" | "removed", title: string, body: (game: string) => string) {
  const userId = seat.user_id!, game = shown(shownGame(g), g.host_id, userId), text = body(game);
  const mail = { to: seat.email ?? "", subject: `${title}: "${game}"`, text: kind === "removed" ? text : `${text}\n\nPlay: ${APP_URL()}/?game=${g.id}` };
  afterCommit(db, `${kind} notice`, async () => {
    const delivered = await pushUser(userId, { kind, game: g.id, title, body: text }).catch(() => 0);
    if (wantsEmail(seat, delivered)) await mailer.send(mail).catch(() => {});
  });
}

/**
 * A player leaves a running game (Leave, or removed for not playing): the CPU takes their powers, another player becomes
 * host, and when no player is left the game ends (the CPU would otherwise play it against itself on the timer for good).
 * Their pushes for the game stop with the seat. Returns whether the game ended. Caller holds the game lock.
 */
export async function handOverRunning(db: Db, g: GameRow, seats: SeatRow[], userId: string): Promise<boolean> {
  await db.query("update seats set kind = 'bot', user_id = null, cpu_fill = true where game_id = $1 and user_id = $2", [g.id, userId]);
  if (g.host_id === userId) await db.query("update games set host_id = (select user_id from seats where game_id = $1 and user_id is not null limit 1) where id = $1", [g.id]);
  if (seats.some((s) => s.user_id && s.user_id !== userId)) return false;
  await db.query("update games set status = 'finished', turn_deadline = null, grace_user = null, version = version + 1, updated_at = now() where id = $1", [g.id]);
  return true;
}

/**
 * The three strike rule: the player whose turn it is didn't play in time (their grace period ran out, or a timeout past
 * MAX_GRACE). They are removed, it counts toward their auto-leave rate (never their win/loss record: John, 2026-12-20),
 * they get one last push, and their turn is passed so the CPU plays their powers from the next turn on.
 */
async function autoLeave(db: Db, g: GameRow, seats: SeatRow[], seat: SeatRow, again: boolean) {
  const userId = seat.user_id!, power = RULES.factions[g.state!.active].name;
  await db.query(
    `insert into online_plays (user_id, game_id, auto_left_at) values ($1, $2, now())
     on conflict (user_id, game_id) do update set auto_left_at = now()`, [userId, g.id]);
  await closeTurn(db, g.id, "timeout");
  tellIdle(db, g, seat, "removed", "Removed from the game", (game) => again
    ? `Your turn as ${power} in "${game}" ran out of time again, after ${MAX_GRACE} grace periods, so the CPU has taken over your seat.`
    : `You didn't play ${power} in "${game}" before your grace period ran out, so the CPU has taken over your seat.`);
  if (await handOverRunning(db, g, seats, userId)) return;
  await advance(db, g, await loadSeats(db, g.id), autoPass(g.state!), "clear");
}

/**
 * Called by the timer for every overdue turn. A player's turn that times out gets a grace period (graceMs) and a push
 * saying so, MAX_GRACE times per game; when a grace period runs out, or on the timeout after those, the player is removed
 * (autoLeave). Any other turn (a seat the CPU took over after a Leave) is passed, as before.
 */
export async function passOverdue(): Promise<number> {
  const { rows } = await pool.query("select id from games where status='active' and turn_deadline < now()");
  let n = 0;
  for (const r of rows) {
    try {
      await withGame(r.id, async (db, g, seats) => {
        if (g.status !== "active" || !g.state || !g.turn_deadline || g.turn_deadline.getTime() > Date.now()) return;
        const seat = seats.find((x) => x.power === g.state!.active);
        n++;
        if (seat?.kind !== "human" || !seat.user_id) { await closeTurn(db, g.id, "auto_pass"); await advance(db, g, seats, autoPass(g.state), "clear"); return; }
        if (g.grace_user === seat.user_id) { await autoLeave(db, g, seats, seat, false); return; }
        const { rows: [t] } = await db.query(
          `insert into seat_timeouts (game_id, user_id, timeouts) values ($1, $2, 1)
           on conflict (game_id, user_id) do update set timeouts = seat_timeouts.timeouts + 1 returning timeouts`, [g.id, seat.user_id]);
        if (t.timeouts > MAX_GRACE) { await autoLeave(db, g, seats, seat, true); return; }
        // The grace period: the same turn with a new deadline. One no longer than the last-push window gets a single push.
        // The game counts toward the player's grace-period rate, and the turn is marked in the turn log (migration 22).
        await db.query(
          `insert into online_plays (user_id, game_id, graced) values ($1, $2, true)
           on conflict (user_id, game_id) do update set graced = true`, [seat.user_id, g.id]);
        await db.query("update turn_log set graced = true where game_id = $1 and ended_at is null", [g.id]);
        const ms = graceMs(g.config.turnHours), last = ms <= FINAL_PUSH_MS;
        const { rows: [ng] } = await db.query(
          `update games set turn_deadline = now() + make_interval(secs => $2), grace_user = $3, grace_final = $4, warned = true, version = version + 1, updated_at = now()
            where id = $1 returning ${GAME_COLS}`, [g.id, ms / 1000, seat.user_id, last]);
        const power = RULES.factions[g.state.active].name, at = (ng as GameRow).turn_deadline!.toUTCString();
        tellIdle(db, ng, seat, "grace", last ? "Last chance to play" : "Your turn timed out", (game) =>
          `"${game}": you have another ${graceText(ms)}, until ${at}, to play ${power}. If you don't, the CPU takes over your seat. `
          + (t.timeouts < MAX_GRACE ? `This is grace period ${t.timeouts} of ${MAX_GRACE}.` : "This is your last grace period in this game: the next timeout removes you."));
      });
    } catch (e) { console.error("auto-pass failed", r.id, e); }
  }
  return n;
}
/** The last push of a grace period, when FINAL_PUSH_MS of it is left (once; a short grace period got it at the start). */
export async function warnGraceEnding(): Promise<number> {
  const { rows } = await pool.query(
    "select id from games where status='active' and grace_user is not null and not grace_final and turn_deadline - now() < make_interval(secs => $1)", [FINAL_PUSH_MS / 1000]);
  let n = 0;
  for (const r of rows) {
    await withGame(r.id, async (db, g, seats) => {
      if (g.status !== "active" || !g.grace_user || g.grace_final || !g.state) return;
      await db.query("update games set grace_final = true where id = $1", [g.id]);
      const seat = seats.find((x) => x.power === g.state!.active);
      if (seat?.user_id !== g.grace_user) return;
      const power = RULES.factions[g.state.active].name, at = g.turn_deadline!.toUTCString();
      tellIdle(db, g, seat, "final", "15 minutes left", (game) => `"${game}": play ${power} by ${at}, or the CPU takes over your seat.`);
      n++;
    });
  }
  return n;
}
/**
 * Run once at boot, after the migrations: ends (as migration 21 does: reason, diary note, notice due) any running game
 * whose state lacks a region of this build's map. It catches a game an older server started on the old map while this
 * one was deploying (the two overlap on Railway), after migration 21 had run. Works from the map itself, not from
 * particular region ids: a new game deals every region an owner (engine newGame), so a state missing one is older.
 */
export async function endOldMapGames(db: Pool | Db = pool): Promise<string[]> {
  const { rows } = await db.query(
    `${END_GAMES_UPDATE}
      where status = 'active' and state is not null and not (coalesce(state->'owners', '{}'::jsonb) ?& $1::text[]) returning id`,
    [Object.keys(RULES.regions)]);
  return rows.map((r) => r.id as string);
}
/**
 * The push owed about a game that ended without a result (migration 21 sets ended_notice_due): one per seated player,
 * the "finished" kind, never an email. Each game is claimed before its pushes go, so a failed push isn't retried.
 */
export async function notifyEnded(): Promise<number> {
  const { rows } = await pool.query(
    `update games set ended_notice_due = false where id in (select id from games where ended_notice_due limit 200)
     returning id, name, shown_name, host_id, ended_reason`);
  for (const g of rows) {
    const e = endedOf(g.ended_reason);
    if (!e) continue;
    const { rows: seated } = await pool.query("select distinct user_id from seats where game_id = $1 and kind = 'human' and user_id is not null", [g.id]);
    for (const s of seated) {
      const name = shown(shownGame(g), g.host_id, s.user_id);
      await pushUser(s.user_id, { kind: "finished", game: g.id, title: "Game ended for the update", body: e.push(name) }).catch(() => 0);
    }
  }
  return rows.length;
}
/** Request ids are kept so a retried move is applied once; retries come within minutes, so two days is plenty. */
export async function pruneActionRequests(days = 2): Promise<number> {
  const { rowCount } = await pool.query("delete from action_requests where created_at < now() - make_interval(days => $1)", [days]);
  return rowCount ?? 0;
}
/** Warn players whose deadline is within a quarter of the turn length. */
export async function warnSoon(): Promise<number> {
  const { rows } = await pool.query(
    "select id from games where status='active' and not warned and turn_deadline is not null and turn_deadline - now() < (interval '1 hour' * (config->>'turnHours')::float) / 4");
  let n = 0;
  for (const r of rows) {
    await withGame(r.id, async (db, g, seats) => {
      await db.query("update games set warned=true where id=$1", [g.id]);
      const seat = seats.find((x) => x.power === g.state?.active);
      if (seat?.kind === "human" && seat.user_id && seat.notify !== false) {
        const game = shown(shownGame(g), g.host_id, seat.user_id), at = g.turn_deadline!.toUTCString();
        const mail = { to: seat.email ?? "", subject: `Reminder: your turn in "${game}"`, text: `Your turn times out at ${at}.\n${APP_URL()}/?game=${g.id}` };
        const userId = seat.user_id;
        afterCommit(db, "reminder", async () => {
          const delivered = await pushUser(userId, { kind: "reminder", game: g.id, title: "Your turn is waiting", body: `"${game}": your turn times out at ${at}.` }).catch(() => 0);
          if (wantsEmail(seat, delivered)) await mailer.send(mail).catch(() => {});
        });
      }
      n++;
    });
  }
  return n;
}

export function registerRoutes(app: FastifyInstance) {
  app.setErrorHandler((err: any, _req, reply) => {
    if (err instanceof NameNotAllowed) return reply.code(400).send(err.body());
    if (err instanceof HttpError || err instanceof AuthError) return reply.code(err.status).send({ error: err.message, ...(err instanceof AuthError ? err.extra : undefined) });
    if (err instanceof EngineError) return reply.code(422).send({ error: err.message });
    if (err.validation) return reply.code(400).send({ error: "Invalid request" });
    app.log.error(err);
    return reply.code(err.statusCode ?? 500).send({ error: err.statusCode && err.statusCode < 500 ? err.message : "Server error" });
  });
  const need = async (req: FastifyRequest): Promise<User> => { const u = await userFromRequest(req); if (!u) throw httpError(401, "Sign in first"); return u; };

  app.get("/games", async (req) => {
    const u = await need(req);
    const { rows } = await pool.query(
      `select g.id, ${shownGameSql()} as name, g.host_id, g.status, g.version, g.turn_deadline, g.updated_at, g.winner, g.ended_reason, g.config - 'seed' as config, g.state->>'active' as active, g.state->>'round' as round, (g.status = 'active' and g.grace_user is not null) as grace,
              array_agg(s.power) filter (where s.user_id = $1) as mine
         from games g join seats s on s.game_id = g.id
        where g.id in (select game_id from seats where user_id = $1) group by g.id order by g.updated_at desc`, [u.id]);
    return { games: rows.map(({ host_id, ended_reason, ...r }) => ({ ...r, ...endedFields(ended_reason), name: shown(r.name, host_id, u.id) })) };
  });

  app.post("/games", async (req: FastifyRequest<{ Body: { name: string; power: PowerId; turnHours?: number; toggles?: Record<string, boolean | number>; seats?: Record<string, "open" | "bot"> } }>) => {
    const u = await need(req);
    const b = req.body ?? ({} as any);
    if (!b.name?.trim()) throw httpError(400, "Name the game");
    allowedName(b.name.trim(), "gameName");
    if (!POWERS.includes(b.power)) throw httpError(400, "Pick your power");
    const config = { seed: crypto.randomInt(1, 2 ** 31), toggles: b.toggles ?? {}, turnHours: Math.min(168, Math.max(0.05, Number(b.turnHours ?? 24))) };
    const code = crypto.randomBytes(5).toString("hex");
    const db = await pool.connect();
    try {
      await db.query("begin");
      const { rows } = await db.query("insert into games (name, host_id, invite_code, config) values ($1,$2,$3,$4) returning id", [b.name.trim(), u.id, code, JSON.stringify(config)]);
      for (const p of POWERS) {
        const kind = p === b.power ? "human" : b.seats?.[p] === "bot" ? "bot" : "open";
        await db.query("insert into seats (game_id, power, kind, user_id) values ($1,$2,$3,$4)", [rows[0].id, p, kind, p === b.power ? u.id : null]);
      }
      await db.query("commit");
      return { id: rows[0].id, inviteCode: code };
    } catch (e) { await db.query("rollback"); throw e; } finally { db.release(); }
  });

  app.post("/games/join", { config: { rateLimit: authLimit() }, schema: { body: { type: "object", required: ["code"], properties: { code: { type: "string", maxLength: 32 }, power: { type: "string", maxLength: 8 } } } } }, async (req: FastifyRequest<{ Body: { code: string; power?: PowerId } }>) => {
    const u = await need(req);
    const { rows } = await pool.query("select id from games where invite_code=$1", [String(req.body?.code ?? "")]);
    if (!rows[0]) throw httpError(404, "That invite code doesn't match a game");
    return withGame(rows[0].id, async (db, g, seats) => {
      if (g.status !== "lobby") throw httpError(409, "That game has already started");
      if (seats.some((s) => s.user_id === u.id)) return { id: g.id };
      const open = seats.filter((s) => s.kind === "open");
      const want = req.body?.power ? open.find((s) => s.power === req.body!.power) : open[0];
      // the same block rule as group lobbies (lobby.ts seatPlayer), with the same answer as a full game
      if (!want || (await blockedWithAny(u.id, [g.host_id, ...seats.map((s) => s.user_id)], db))) throw httpError(409, "No seat is available");
      await db.query("update seats set kind='human', user_id=$3 where game_id=$1 and power=$2", [g.id, want.power, u.id]);
      return { id: g.id };
    });
  });

  app.get("/games/:id", async (req: FastifyRequest<{ Params: { id: string } }>) => {
    const u = await need(req);
    const { rows } = await pool.query(`select ${GAME_COLS} from games where id=$1`, [req.params.id]);
    if (!rows[0]) throw httpError(404, "No such game");
    const seats = await loadSeats(pool, req.params.id);
    if (!seats.some((s) => s.user_id === u.id)) throw httpError(403, "You're not in this game");
    const q = req.query as { diary?: string; undos?: string };
    return await viewFor(rows[0], seats, u, diaryHeld(q.diary, q.undos));
  });
  app.get("/games/:id/version", async (req: FastifyRequest<{ Params: { id: string } }>) => {
    await need(req);
    const { rows } = await pool.query("select version, status from games where id=$1", [req.params.id]);
    if (!rows[0]) throw httpError(404, "No such game");
    return rows[0];
  });

  app.post("/games/:id/seat", async (req: FastifyRequest<{ Params: { id: string }; Body: { power: PowerId; kind: "open" | "bot" } }>) => {
    const u = await need(req);
    return withGame(req.params.id, async (db, g, seats) => {
      if (g.host_id !== u.id) throw httpError(403, "Only the host can change seats");
      if (g.status !== "lobby") throw httpError(409, "Game already started");
      const s = seats.find((x) => x.power === req.body.power);
      if (!s || s.kind === "human") throw httpError(409, "That seat is taken by a player");
      await db.query("update seats set kind=$3 where game_id=$1 and power=$2", [g.id, req.body.power, req.body.kind === "bot" ? "bot" : "open"]);
      return { ok: true };
    });
  });

  app.post("/games/:id/start", async (req: FastifyRequest<{ Params: { id: string } }>) => {
    const u = await need(req);
    return withGame(req.params.id, async (db, g, seats) => {
      if (g.host_id !== u.id) throw httpError(403, "Only the host can start the game");
      if (g.status !== "lobby") throw httpError(409, "Already started");
      if (seats.some((s) => s.kind === "open")) throw httpError(409, "Fill or bot every open seat first");
      if (!seats.some((s) => s.kind === "human")) throw httpError(409, "Need at least one human");
      return await viewFor(await startGame(db, g, seats, u.id), seats, u);
    });
  });

  /**
   * One player's move, as POST /games/:id/action takes it. Returns the game after it, or the game unchanged for a retry
   * (a request id already used) or an advance the game has already left. Caller holds the game lock.
   */
  async function playerMove(db: Db, g: GameRow, seats: SeatRow[], u: User, o: { action: Action; requestId?: string; expect?: ExpectPhase; version?: number }, chatPushes: (() => Promise<void>)[]): Promise<GameRow> {
    if (g.status !== "active" || !g.state) throw httpError(409, "The game isn't running");
    const a = o.action;
    if (!a || typeof a !== "object") throw httpError(400, "Missing action");
    // A retried request (same requestId) is applied once; the retry just gets the current view. Checked before the
    // version: the game has moved on since the first try (by that very move, or a moderator hiding a message), so a
    // retry of an applied move must get the view, not a 409. A refused request rolls back, so its id stays unused.
    if (typeof o.requestId === "string" && o.requestId) {
      const { rowCount } = await db.query("insert into action_requests (game_id, request_id) values ($1, $2) on conflict do nothing", [g.id, o.requestId.slice(0, 64)]);
      if (!rowCount) return g;
    }
    if (o.version !== undefined && o.version !== g.version) throw httpError(409, "The game has moved on; refreshing");
    if (a.type === "chat") {
      // chat is allowed any time, from any seat the user holds; it never advances the game
      if (seats.find((s) => s.power === a.from)?.user_id !== u.id) throw httpError(403, "You can only speak as your own power");
      const nextState = apply(g.state, a);
      const { rows } = await db.query(`update games set state=$2, version=version+1, updated_at=now() where id=$1 returning ${GAME_COLS}`, [g.id, JSON.stringify(nextState)]);
      const sent = nextState.chat![nextState.chat!.length - 1]!;
      chatPushes.push(() => notifyChat(rows[0], seats, u.id, sent));
      return rows[0];
    }
    const seat = seats.find((s) => s.power === g.state!.active);
    // An advance for a phase (round, power) the game has already left changes nothing: it gets the current view.
    // Checked before the turn: a double "End turn" arrives when the turn has already passed to someone else.
    if (seats.some((s) => s.user_id === u.id) && staleAdvance(g.state, a, o.expect)) return g;
    if (seat?.user_id !== u.id) throw httpError(403, "It isn't your turn");
    const next = apply(g.state, a);
    const turnStart = g.turn_deadline ? new Date(g.turn_deadline.getTime() - g.config.turnHours * 3_600_000) : null;
    await analyticsAction(db, g.id, g.state, a, "human", u.share_analytics, turnStart);
    return await advance(db, g, seats, next, NO_UNDO.has(a.type) ? "clear" : "push", a);
  }

  app.post("/games/:id/action", async (req: FastifyRequest<{ Params: { id: string }; Body: { action: Action; version?: number; requestId?: string; expect?: ExpectPhase; diary?: { have?: number; undos?: number } } }>) => {
    const u = await need(req);
    const held = diaryHeld(req.body?.diary?.have, req.body?.diary?.undos);
    const chatPushes: (() => Promise<void>)[] = [];
    const out = await withGame(req.params.id, async (db, g, seats) => viewFor(await playerMove(db, g, seats, u, req.body ?? {}, chatPushes), seats, u, held));
    for (const f of chatPushes) pushLater(f());
    return out;
  });

  /**
   * Several queued moves in one request (#244), taken in order exactly as that many POST /action calls would be: each
   * keeps its own request id (a retry of the batch applies nothing twice), undo step and analytics row. Dice never come
   * this way: the apps send fight, retreat, raid and research on their own, so the server rolls them as it always has.
   * A refused move rolls back alone and stops the batch; the moves before it stay. The answer is the game after the
   * last move applied, with `applied` (how many were) and, when one was refused, `refused` (its status and message).
   */
  app.post("/games/:id/actions", async (req: FastifyRequest<{ Params: { id: string }; Body: { actions?: { action: Action; requestId?: string; expect?: ExpectPhase }[]; diary?: { have?: number; undos?: number } } }>, reply) => {
    const u = await need(req);
    const list = req.body?.actions;
    if (!Array.isArray(list) || !list.length) throw httpError(400, "Missing actions");
    if (list.length > ACTION_BATCH_MAX) throw httpError(400, `At most ${ACTION_BATCH_MAX} moves at once`);
    if (list.some((o) => o?.action && BATCH_NEVER.has(o.action.type))) throw httpError(400, "Battles, raids and research are sent one at a time");
    const held = diaryHeld(req.body?.diary?.have, req.body?.diary?.undos);
    const chatPushes: (() => Promise<void>)[] = [];
    const out = await withGame(req.params.id, async (db, g, seats) => {
      let cur = g, applied = 0;
      let refused: { status: number; message: string } | undefined;
      for (const o of list) {
        await db.query("savepoint move");
        try { cur = await playerMove(db, cur, seats, u, o ?? {}, chatPushes); await db.query("release savepoint move"); applied++; }
        catch (e) {
          if (!(e instanceof HttpError) && !(e instanceof EngineError)) throw e; // a fault, not a refusal: the whole request fails
          await db.query("rollback to savepoint move");
          refused = e instanceof HttpError ? { status: e.status, message: e.message } : { status: 422, message: e.message };
          break;
        }
      }
      // nothing applied: the same error a lone POST /action gives
      if (!applied && refused) throw httpError(refused.status, refused.message);
      return { ...(await viewFor(cur, seats, u, held)), applied, ...(refused ? { refused } : {}) };
    });
    for (const f of chatPushes) pushLater(f());
    return reply.send(out);
  });

  app.post("/games/:id/undo", async (req: FastifyRequest<{ Params: { id: string }; Body?: { requestId?: string; diary?: { have?: number; undos?: number } } | null }>) => {
    const u = await need(req);
    const held = diaryHeld(req.body?.diary?.have, req.body?.diary?.undos);
    return withGame(req.params.id, async (db, g, seats) => {
      // A retried undo (same requestId) is applied once: the retry gets the current view, even if the turn has passed
      // or nothing is left to undo since. Undos without a requestId (older clients) work as before.
      const requestId = req.body && typeof req.body === "object" && typeof req.body.requestId === "string" ? req.body.requestId : "";
      if (requestId && seats.some((s) => s.user_id === u.id)) {
        const { rowCount } = await db.query("insert into action_requests (game_id, request_id) values ($1, $2) on conflict do nothing", [g.id, `undo:${requestId}`.slice(0, 64)]);
        if (!rowCount) return await viewFor(g, seats, u, held);
      }
      const seat = seats.find((s) => s.power === g.state?.active);
      if (g.status !== "active" || seat?.user_id !== u.id) throw httpError(403, "It isn't your turn");
      const { rows: [last] } = await db.query(
        "delete from game_undo where game_id = $1 and step = (select max(step) from game_undo where game_id = $1) returning state", [g.id]);
      if (!last) throw httpError(409, "Nothing to undo");
      // Chat is kept across undo, always from the current state: a message a moderator hid (chat-moderation.ts) can't
      // come back. Snapshots hold no chat at all.
      const prev = { ...(last.state as GameState), chat: g.state?.chat };
      await analyticsUndo(db, g.id);
      // The undo log: clients holding the diary from before this undo get it again from `low` (diaryFrom).
      const log = g.diary_undos ?? [];
      const undo: DiaryUndo = { n: (log.at(-1)?.n ?? 0) + 1, low: (prev.diaryCut ?? 0) + (prev.diary?.length ?? 0) };
      const { rows } = await db.query(`update games set state=$2, diary_undos=$3, version=version+1, updated_at=now() where id=$1 returning ${GAME_COLS}`,
        [g.id, JSON.stringify(prev), JSON.stringify([...log, undo].slice(-DIARY_UNDOS))]);
      return await viewFor(rows[0], seats, u, held);
    });
  });

  // Cancel one or more of this phase's planned orders (ordersOf indices); orders that relied on them go too. The engine
  // replays the turn's other actions (cancelOrders); the reply carries what was dropped. iOS and web send this instead
  // of undoing back to the order.
  app.post("/games/:id/cancel", async (req: FastifyRequest<{ Params: { id: string }; Body?: { index?: number; indices?: number[]; version?: number; requestId?: string; diary?: { have?: number; undos?: number } } | null }>) => {
    const u = await need(req);
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const held = diaryHeld(body.diary?.have, body.diary?.undos);
    const indices = Array.isArray(body.indices) ? body.indices : [body.index];
    if (!indices.length || indices.length > UNDO_MAX || !indices.every((i) => Number.isInteger(i) && (i as number) >= 0)) throw httpError(400, "Say which order to cancel");
    return withGame(req.params.id, async (db, g, seats) => {
      const requestId = typeof body.requestId === "string" ? body.requestId : "";
      if (requestId && seats.some((s) => s.user_id === u.id)) {
        const { rowCount } = await db.query("insert into action_requests (game_id, request_id) values ($1, $2) on conflict do nothing", [g.id, `cancel:${requestId}`.slice(0, 64)]);
        if (!rowCount) return { ...(await viewFor(g, seats, u, held)), dropped: [] };
      }
      const seat = seats.find((s) => s.power === g.state?.active);
      if (g.status !== "active" || !g.state || seat?.user_id !== u.id) throw httpError(403, "It isn't your turn");
      if (body.version !== undefined && body.version !== g.version) throw httpError(409, "The game has moved on; refreshing");
      const { rows: steps } = await db.query("select state, act from game_undo where game_id = $1 order by step", [g.id]);
      if (steps.some((r) => !r.act)) throw httpError(409, "Use Undo to take back moves made before this update");
      const history = steps.map((r) => r.state as GameState), acts = steps.map((r) => r.act as Action);
      let r;
      try { r = cancelOrders(g.state, history, acts, indices as number[]); }
      catch (e) { if (e instanceof EngineError) throw httpError(409, e.message); throw e; }
      // The new undo stack: the kept orders, each with the state it now runs on.
      await db.query("delete from game_undo where game_id = $1", [g.id]);
      for (let i = 0; i < r.history.length; i++) {
        const { chat: _chat, ...snapshot } = r.history[i]!;
        const ord = storedOrder(r.history[i]!, r.acts[i]!, r.history[i + 1] ?? r.game);
        await db.query("insert into game_undo (game_id, step, state, act, ord) values ($1, $2, $3, $4, $5)",
          [g.id, i + 1, JSON.stringify(snapshot), JSON.stringify(r.acts[i]), ord ? JSON.stringify(ord) : null]);
      }
      await analyticsUndo(db, g.id);
      // The diary is replayed from the earliest cancelled order on: clients holding more get it again from there.
      const from = history[Math.min(...(indices as number[]))]!;
      const log = g.diary_undos ?? [];
      const undo: DiaryUndo = { n: (log.at(-1)?.n ?? 0) + 1, low: (from.diaryCut ?? 0) + (from.diary?.length ?? 0) };
      const { rows } = await db.query(`update games set state=$2, diary_undos=$3, version=version+1, updated_at=now() where id=$1 returning ${GAME_COLS}`,
        [g.id, JSON.stringify(r.game), JSON.stringify([...log, undo].slice(-DIARY_UNDOS))]);
      return { ...(await viewFor(rows[0], seats, u, held)), dropped: r.dropped, returnTo: r.returnTo };
    });
  });

  app.post("/games/:id/invite", { config: { rateLimit: authLimit() }, schema: { body: { type: "object", required: ["email"], properties: { email: { type: "string", maxLength: 254 } } } } }, async (req: FastifyRequest<{ Params: { id: string }; Body: { email: string } }>) => {
    const u = await need(req);
    const { rows } = await pool.query(`select ${GAME_COLS} from games where id=$1 and host_id=$2`, [req.params.id, u.id]);
    if (!rows[0]) throw httpError(403, "Only the host can invite");
    const to = String(req.body?.email ?? "");
    if (!/^\S+@\S+\.\S+$/.test(to)) throw httpError(400, "Enter a valid email");
    // The address may be anyone's, so both names go through the filter (after any override).
    const from = masked(shownName(u)), game = masked(shownGame(rows[0]));
    await mailer.send({ to, subject: `${from} invited you to "${game}"`, text: `${from} invited you to play Iron Tide.\n\nJoin: ${APP_URL()}/?join=${rows[0].invite_code}` });
    return { ok: true };
  });
}
