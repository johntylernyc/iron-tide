import { useCallback, useEffect, useRef, useState } from "react";
import { adoptDiary, apply, diaryClaim, droppedSummary, freshDiarySync, POWERS, type Action, type DiarySync, type DiaryTail, type GameState, type PlannedOrder, type PowerId } from "@game/engine";
import { api, ApiError, NetworkError } from "./api";
import { clearGameOutboxes, loadOutbox, saveOutbox, type StoredOrder } from "./outboxStore";
import { firstUnsent, offlineText } from "./offlineText";
import { connected, watchGame, watchStatus, watchUser } from "./live";
import { seatAuthor, type ChatSafety } from "./safety";
import type { GameApi, RemoteInfo, Session, Controller } from "./store";
import { everyWhileVisible } from "./visible";

export interface GameView {
  id: string; name: string; status: "lobby" | "active" | "finished"; version: number; winner: string | null;
  inviteCode?: string; hostId: string; deadline: string | null; mine: PowerId[]; canUndo: boolean;
  /** The turn timed out and is in its grace period (deadline is its end); your timeouts here (maxGrace get one). Absent from older servers. */
  grace?: boolean; timeouts?: number; maxGrace?: number;
  config: { turnHours: number; toggles: Record<string, boolean | number>; players?: number; groups?: PowerId[][]; public?: boolean };
  seats: { power: PowerId; kind: "open" | "human" | "bot"; userName: string | null; handle?: string | null; userId?: string | null; cpuFill?: boolean;
    /** A player you have blocked (only ever your own blocks; P1). */ blockedByYou?: boolean }[];
  state: GameState | null;
  /** A finished game that ended without a result (server ended.ts): no winner, no state, and the text to show instead. */
  endedReason?: string; endedTitle?: string; endedNote?: string;
  /** Public lobbies only: "expired" once its time for joining ran out (no longer in Open games or Find a game). */
  publicListing?: "listed" | "expired";
  /** Asked for with the diary this tab holds: only the entries it lacks (the state then comes without its diary). */
  diary?: DiaryTail & { undos: number };
  /** This phase's planned orders, for the player whose turn it is (each cancellable with POST /games/:id/cancel). */
  orders?: PlannedOrder[];
  /** A cancel's answer: the later orders that went with it, and the transport whose load was cancelled. */
  dropped?: Action[]; returnTo?: string;
}

/** One empty list, so the planned-orders memo doesn't rerun on every render. */
const NO_ORDERS: PlannedOrder[] = [];
const RANDOM = new Set(["fight", "retreat", "raid", "research"]);
/** The most moves sent in one request (the server takes up to 100). */
const BATCH_MAX = 50;
/** The orders at the head of the outbox that can go in one batch: moves with no dice, in order (iOS: OnlineService.batch). */
export const leadingMoves = (box: StoredOrder[]): StoredOrder[] => {
  const n = box.findIndex((o) => !o.action || RANDOM.has(o.action.type));
  return box.slice(0, Math.min(n < 0 ? box.length : n, BATCH_MAX));
};
/** Orders that move the game to its next phase. iOS: bridge.ts ADVANCE. */
const ADVANCE = new Set(["endPhase", "research"]);
/** Where the game was when an advance was given; the server ignores the advance if the game has left that phase. */
export type ExpectPhase = Pick<GameState, "phase" | "round" | "active">;
/**
 * After an advance, further advances are ignored until the server answers (or fails, or `timeout` ms pass, so nothing
 * stays stuck) and for at least `gap` ms: a double click or Enter pressed twice moves on once, even when the second
 * press lands on the next phase's button, which takes the first one's place. Purchases are never held back.
 * Mutable for tests.
 */
export const advanceTiming = { gap: 600, timeout: 8000 };

/** Online play: the server is authoritative; deterministic actions are applied optimistically, dice are rolled server-side. */
export function useRemoteGame(id: string, onExit: () => void): { api: GameApi; remote: RemoteInfo; view: GameView | null; reload: () => Promise<void> } {
  const [view, setView] = useState<GameView | null>(null);
  const [game, setShown] = useState<GameState | null>(null);
  /** The board as last shown, so two orders in a row (a move, then its shell order: #241) build on each other. */
  const board = useRef<GameState | null>(null);
  const setGame = useCallback((g: GameState | null) => { board.current = g; setShown(g); }, []);
  const [toast, setToast] = useState<string | null>(null);
  const known = useRef(-1);
  const busy = useRef(0);
  const [pending, setPending] = useState(0); // orders sent or queued and not yet answered, for "Waiting for server…"
  const chain = useRef<Promise<unknown>>(Promise.resolve());
  /** This server takes several moves in one request (POST /games/:id/actions); off after one that doesn't. */
  const batching = useRef(true);
  /** Orders not yet accepted by the server, in order. Each keeps its request id, so sending one again is applied once. */
  const outbox = useRef<StoredOrder[]>([]);
  /** This player's account id (from the game's seats) and the latest server state, for the kept outbox (outboxStore.ts). */
  const uid = useRef<string | null>(null);
  const restored = useRef(false);
  const latest = useRef<GameState | null>(null);
  /** The advance waiting for its answer (see advanceTiming). */
  const adv = useRef<{ id: string; at: number; timer: ReturnType<typeof setTimeout> } | null>(null);
  const [advancing, setAdvancing] = useState(false);
  /** What to do once a cancel is answered (select the transport whose load went), by request id. */
  const onCancelled = useRef(new Map<string, (transportId: string, game: GameState) => void>());
  const stalled = useRef(false);
  /** The newest game version the server announced while orders were in flight (those notes are not acted on then). */
  const heard = useRef(-1);
  const [offline, setOffline] = useState(false);
  const [live, setLive] = useState(true);
  useEffect(() => watchStatus(setLive), []);

  const say = useCallback((m: string) => { setToast(m); setTimeout(() => setToast((t) => (t === m ? null : t)), 3200); }, []);
  /** Keeps the orders (and undos) not yet answered in this tab, so a reload sends them again with the same request ids. */
  const persist = useCallback(() => { if (uid.current) saveOutbox(uid.current, id, outbox.current); }, [id]);
  // The diary this tab holds, sent with every request so the server sends only what is new (engine diary.ts adoptDiary).
  const diary = useRef<DiarySync>(freshDiarySync());
  useEffect(() => { diary.current = freshDiarySync(); }, [id]);
  const viewUrl = () => { const c = diaryClaim(diary.current); return `/games/${id}?diary=${c.have}&undos=${c.undos}`; };
  const refetch = useRef<() => void>(() => {});
  /** `behind`: later orders this tab already shows are still queued, so the board keeps showing them (iOS: bridge.ts openServerGame). */
  const adopt = useCallback((raw: GameView, behind = false) => {
    const v = adoptDiary(diary.current, raw);
    if (!v) { refetch.current(); return; } // the diary didn't line up: load it whole

    known.current = v.version; latest.current = v.state; setView(v);
    // An answer to an order with more queued behind it is that much older than the board: showing it would take the later
    // moves off the map and put them back with the next answer, and redraw everything each time (#244).
    if (!behind) setGame(v.state);
    uid.current = v.seats.find((s) => v.mine.includes(s.power) && s.userId)?.userId ?? uid.current;
    if (v.status === "finished" || v.state?.winner) clearGameOutboxes(id); // nothing left to send in a finished war
  }, [id]);
  const reload = useCallback(async () => {
    try { adopt(await api<GameView>("GET", viewUrl())); }
    catch (e: any) {
      if (e instanceof ApiError && (e.status === 403 || e.status === 404)) clearGameOutboxes(id); // left, or gone
      say(e.message);
    }
  }, [id, adopt, say]);
  refetch.current = () => void reload();

  // Live: the server pushes a note when the game changes. While the socket is down, poll every 15 s instead (only while
  // the page is visible; coming back to the tab checks at once).
  useEffect(() => {
    // While orders are in flight a note is remembered, not acted on: the outbox reloads once it is idle (see pump).
    // A note without a version (a block or unblock reloads every open game, realtime.ts refreshUserGames) or a poll can't
    // be compared yet: it is remembered as "load once idle" (Infinity), so nothing heard in flight is lost.
    const check = async (version?: number) => {
      if (busy.current) { heard.current = version === undefined ? Infinity : Math.max(heard.current, version); return; }
      try {
        const v = version ?? (await api<{ version: number }>("GET", `/games/${id}/version`)).version;
        if (v !== known.current) { if (busy.current) heard.current = Math.max(heard.current, v); else await reload(); }
      } catch { /* offline: try again later */ }
    };
    const stop = watchGame(id, (v) => void check(v));
    const stopTimer = everyWhileVisible(() => { if (!connected()) void check(); }, 15000);
    return () => { stop(); stopTimer(); };
  }, [id, reload]);
  // A block or unblock made on any of this player's devices changes which messages the server sends: fetch again.
  // While orders are in flight (or stalled offline) it is remembered and loaded once the outbox is idle, or after Retry.
  useEffect(() => watchUser((what) => { if (what === "blocks") { if (busy.current) heard.current = Infinity; else void reload(); } }), [reload]);

  /** Takes advances again: at once (timeout), or once the minimum gap since the advance has passed (answer, failure). */
  const release = useCallback((id: string, now = false) => {
    const a = adv.current;
    if (!a || a.id !== id) return;
    clearTimeout(a.timer);
    const end = () => { if (adv.current?.id === id) { adv.current = null; setAdvancing(false); } };
    const wait = now ? 0 : a.at + advanceTiming.gap - Date.now();
    if (wait > 0) a.timer = setTimeout(end, wait); else end();
  }, []);
  useEffect(() => () => { if (adv.current) clearTimeout(adv.current.timer); }, []);

  // Sends the outbox one order at a time. With no connection it stops and keeps the orders (the board keeps the moves
  // already shown) until the player taps Retry: the same request ids go again, so nothing is applied twice.
  const pump = useCallback(() => {
    chain.current = chain.current.then(async () => {
      while (outbox.current.length && !stalled.current) {
        const next = outbox.current[0]!;
        // Two or more moves in a row with no dice go in one request (#244); dice, undo and cancel still go one at a time.
        const run = batching.current ? leadingMoves(outbox.current) : [];
        if (run.length > 1) {
          try {
            const v = await api<GameView & { applied?: number; refused?: { status: number; message: string } }>("POST", `/games/${id}/actions`,
              { actions: run.map((o) => ({ action: o.action, requestId: o.requestId, ...(o.expect ? { expect: o.expect } : {}) })), diary: diaryClaim(diary.current) });
            // a server without batches (older, or a test double): send one at a time from here on; request ids keep it safe
            if (typeof v.applied !== "number" || v.applied < 1 || v.applied > run.length) { batching.current = false; continue; }
            const done = outbox.current.splice(0, v.applied); persist();
            adopt(v, !v.refused && outbox.current.length > 0 && outbox.current.every((o) => o.action && !RANDOM.has(o.action.type)));
            for (const o of done) release(o.requestId);
            if (v.refused) {
              if (adv.current) release(adv.current.id);
              outbox.current.shift(); persist();
              say(v.refused.message); await reload();
            }
          } catch (e: any) {
            if (e instanceof ApiError && e.status === 404) { batching.current = false; continue; } // no batches on this server
            if (adv.current) release(adv.current.id);
            if (e instanceof NetworkError) { stalled.current = true; setOffline(true); break; }
            outbox.current.shift(); persist(); // the first move was refused: the same as sending it alone
            say(e.message); await reload();
          }
          continue;
        }
        try {
          const was = latest.current;
          const v = await api<GameView>("POST", next.undo ? `/games/${id}/undo` : next.cancel ? `/games/${id}/cancel` : `/games/${id}/action`,
            next.undo ? { requestId: next.requestId, diary: diaryClaim(diary.current) }
            : next.cancel ? { indices: next.cancel, requestId: next.requestId, diary: diaryClaim(diary.current) }
            : { action: next.action, requestId: next.requestId, diary: diaryClaim(diary.current), ...(next.expect ? { expect: next.expect } : {}) });
          // a move the board already shows, with more queued behind it; dice, undo and cancel answers always show
          adopt(v, !!next.action && !RANDOM.has(next.action.type) && outbox.current.slice(1).every((o) => o.action && !RANDOM.has(o.action.type)) && outbox.current.length > 1);
          if (next.cancel) {
            if (v.dropped?.length && was) say(droppedSummary(was, v.dropped));
            const then = onCancelled.current.get(next.requestId);
            onCancelled.current.delete(next.requestId);
            if (v.returnTo && v.state) then?.(v.returnTo, v.state);
          }
          outbox.current.shift(); persist();
          release(next.requestId);
        } catch (e: any) {
          // an undo is kept for Retry like any order: it carries a request id, so the server undoes once however often it is sent
          // a failure never leaves the advance buttons waiting, even for an advance queued behind this order
          if (adv.current) release(adv.current.id);
          if (e instanceof NetworkError) { stalled.current = true; setOffline(true); break; }
          outbox.current.shift(); persist();
          say(e.message); await reload();
        }
      }
      // Idle again: if the game changed after the last answer was made (another player's chat, a hide), load it now. Orders queued meanwhile skip this: their own answers bring the game.
      if (!outbox.current.length && !stalled.current && heard.current > known.current) {
        try { const v = await api<GameView>("GET", viewUrl()); if (!outbox.current.length) { heard.current = -1; adopt(v); } }
        catch { /* still unreachable: the next note, poll or Retry tries again */ }
      }
      busy.current = outbox.current.length; setPending(outbox.current.length);
    });
  }, [id, adopt, say, reload, release, persist]);
  const send = useCallback((o: { action?: Action; undo?: true; cancel?: number[]; expect?: ExpectPhase }, onCancel?: (transportId: string, game: GameState) => void) => {
    const requestId = crypto.randomUUID();
    if (onCancel) onCancelled.current.set(requestId, onCancel);
    outbox.current.push({ ...o, requestId, at: Date.now() });
    persist();
    busy.current = outbox.current.length; setPending(outbox.current.length);
    if (o.action && ADVANCE.has(o.action.type)) { // marked before pump runs, so its answer always finds it
      adv.current = { id: requestId, at: Date.now(), timer: setTimeout(() => release(requestId, true), advanceTiming.timeout) };
      setAdvancing(true);
    }
    pump();
  }, [pump, release, persist]);
  const retry = useCallback(() => { stalled.current = false; setOffline(false); pump(); }, [pump]);

  // Opening the game: load it, then send again (same request ids, in order) what this tab had not had answered before a
  // reload. The server applies each request id once, so orders it already has change nothing.
  useEffect(() => {
    void (async () => {
      await reload();
      if (restored.current || !uid.current) return;
      restored.current = true;
      const kept = loadOutbox(uid.current, id);
      if (!kept.length) return;
      let shown = latest.current;
      for (const o of kept) if (shown && o.action && !RANDOM.has(o.action.type)) { try { shown = apply(shown, o.action); } catch { /* the server already has it */ } }
      if (shown && shown !== latest.current) setGame(shown);
      outbox.current = [...kept, ...outbox.current];
      busy.current = outbox.current.length; setPending(outbox.current.length);
      pump();
    })();
  }, [reload, id, pump]);

  const act = useCallback((a: Action, quiet = false): boolean => {
    const cur = board.current;
    if (!cur) return false;
    const advance = ADVANCE.has(a.type);
    if (advance && adv.current) return false; // pressed again while the last advance is on its way: once is enough
    if (!RANDOM.has(a.type)) {
      try { setGame(apply(cur, a)); } catch (e: any) { if (!quiet) say(e.message); return false; }
    }
    send(advance ? { action: a, expect: { phase: cur.phase, round: cur.round, active: cur.active } } : { action: a });
    return true;
  }, [say, send, setGame]);

  const undo = useCallback(() => send({ undo: true }), [send]);
  // Cancel planned orders by the server's indices. Orders still on their way would shift those indices, so it waits
  // until the outbox is empty. iOS: bridge.ts cancelOrder (online).
  const cancelAt = useCallback((i: number | number[], onLoadCancelled?: (transportId: string, game: GameState) => void): boolean => {
    if (busy.current) { say("Waiting for the server. Try again in a moment."); return false; }
    send({ cancel: Array.isArray(i) ? i : [i] }, onLoadCancelled);
    return true;
  }, [send, say]);

  // name plus handle, so two players with the same display name can be told apart ("Ann (@ann_1234)"); iOS: bridge seatName
  const seatName = (s?: GameView["seats"][number]) => !s?.userName ? null : s.handle ? `${s.userName} (@${s.handle})` : s.userName;
  const names = Object.fromEntries(POWERS.map((p) => [p, seatName(view?.seats.find((s) => s.power === p))])) as Record<PowerId, string | null>;
  // Each seated player's reference, for their profile (the viewer's own seats keep their own id: refs.ts).
  const refs = Object.fromEntries(POWERS.map((p) => { const s = view?.seats.find((x) => x.power === p); return [p, s?.kind === "human" ? s.userId ?? null : null]; })) as Record<PowerId, string | null>;
  const controllers = Object.fromEntries(POWERS.map((p) => [p, (view?.seats.find((s) => s.power === p)?.kind === "bot" ? "bot" : "human") as Controller])) as Record<PowerId, Controller>;
  const session: Session | null = game ? { game, history: view?.canUndo ? [game] : [], orders: view?.orders ?? NO_ORDERS, controllers } : null;
  const gameApi: GameApi = { session, act, undo, cancelAt, quit: onExit, toast, say, setController: () => {}, isBot: false };
  // Report and block: only another human player's seat (never yours, the CPU's or an empty one)
  const safety: ChatSafety | undefined = view ? { gameId: id, authorOf: (p) => seatAuthor(view.seats, view.mine, p), reload } : undefined;
  const leave = async () => { await api("POST", `/games/${id}/leave`); onExit(); };
  const remote: RemoteInfo = { mine: view?.mine ?? [], names, refs, deadline: view?.deadline ?? null, grace: !!view?.grace, timeouts: view?.timeouts ?? 0, maxGrace: view?.maxGrace ?? 2, inviteCode: view?.inviteCode, onExit, leave, gameName: view?.name, pending, advancing, live, offline: offline ? { retry, ...offlineText(firstUnsent(outbox.current[0]), outbox.current.length) } : null, safety };
  return { api: gameApi, remote, view, reload };
}
