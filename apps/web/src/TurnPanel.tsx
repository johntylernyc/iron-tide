import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { def, moveHint, plannedOrders, describeOrder, groupPlannedOrders, plannedOrderOdds, isSea, RULES, SEA_NAMES, unlandedAir, supportEndAir, supportEndBlock, type GameState, type Unit } from "@game/engine";
import type { Session } from "./store";
import { OddsTriple } from "./BattleCalc";
import { coachState } from "./selection";

const NAME: Record<string, string> = { infantry: "Infantry", artillery: "Artillery", tank: "Tank", aa_gun: "Anti Air Gun", mobile_aa_gun: "Mobile Anti Air Gun", fighter: "Fighter", bomber: "Bomber", submarine: "Submarine", destroyer: "Destroyer", cruiser: "Cruiser", carrier: "Carrier", battleship: "Battleship", transport: "Transport" };
const nm = (id: string) => RULES.regions[id]?.name ?? SEA_NAMES[id] ?? id.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
const sum = (us: { type: string }[]) => { const c = new Map<string, number>(); for (const u of us) c.set(u.type, (c.get(u.type) ?? 0) + 1); return [...c].map(([t, n]) => `${n} ${NAME[t] ?? t}`).join(", "); };

export function AircraftList({ game, onFocus }: { game: GameState; onFocus: (loc: string) => void }) {
  const stranded = unlandedAir(game);
  const bad = new Set(stranded.map((u) => u.id));
  // the active power's aircraft, plus an ally's left at sea by a sunk carrier (lost too if not caught)
  const air = game.units.filter((u) => (u.owner === game.active && def(u.type).dom === "air") || bad.has(u.id));
  if (!air.length) return null;
  const byLoc = new Map<string, Unit[]>();
  for (const u of air) (byLoc.get(u.loc) ?? byLoc.set(u.loc, []).get(u.loc)!).push(u);
  const rows = [...byLoc.entries()].sort((a, b) => Number(b[1].some((u) => bad.has(u.id))) - Number(a[1].some((u) => bad.has(u.id))));
  const where = (loc: string) => (isSea(loc) ? (RULES.regions[loc] ? nm(loc) : loc.replace(/_/g, " ")) : nm(loc));
  return (
    <div className="aircraft">
      <h5>Aircraft {bad.size ? <span className="warn">· {bad.size} still to land</span> : <span className="okc">· all landed</span>}</h5>
      {rows.map(([loc, us]) => {
        const b = us.filter((u) => bad.has(u.id)), g = us.filter((u) => !bad.has(u.id));
        return (
          <button key={loc} className={`acrow ${b.length ? "bad" : "good"}`} onClick={() => onFocus(loc)}>
            <span className="ic">{b.length ? "⚠" : "✓"}</span>
            <span className="tx">{b.length ? `${sum(b)} must land` : `${sum(g)} landed`}<em>{where(loc)}{b.length ? ` · ${Math.max(...b.map((u) => u.moves))} move left` : ""}</em></span>
          </button>
        );
      })}
    </div>
  );
}

/** This phase's planned orders: the server's list online, else worked out from the session's history. */
export const sessionOrders = (session: Session, game: GameState) => session.orders ?? plannedOrders(session.history, session.acts ?? [], game.phase, game);

/** This phase's planned orders (moves, deployments, facilities, bombardments), each cancellable. A transport's load, sail and unload orders sit together as one trip. */
export function MoveList({ session, game, cancelAt, undo, canUndo }: { session: Session; game: GameState; cancelAt?: (i: number | number[]) => boolean; undo: () => void; canUndo: boolean }) {
  const items = sessionOrders(session, game);
  // Odds of the combined attack on each territory; simulating is costly, so only when the orders change. Online there
  // is no history: each order says whether its destination was hostile.
  const odds = useMemo(() => plannedOrderOdds(items, session.orders ? [] : session.history, game), [session.history, session.acts, session.orders, game.phase]); // eslint-disable-line react-hooks/exhaustive-deps
  // Undo sits full width under the orders (#293), and stays when there are none (a purchase, research, a cancelled order)
  const undoBtn = canUndo ? <button className="undofull" onClick={undo} title="Undo the last order">↶ Undo last order</button> : null;
  if (!items.length) return undoBtn;
  const row = (o: (typeof items)[number], step?: number) => {
    const d = describeOrder(o), od = odds.get(o.index);
    return (
      <div key={o.index} className={`mrow${o.chain ? ` trip ${o.chain.role}` : ""}`}>
        {step ? <b className="stepno" aria-hidden>{step}</b> : null}
        <span className="tx">{d.text}<em>{d.sub}</em></span>
        {cancelAt && <button aria-label={`Cancel: ${d.text}, ${d.sub}`} title={o.chain?.role === "load" ? "Cancel this load (later steps of this trip are cancelled too)" : "Cancel this order"} onClick={() => cancelAt(o.index)}>×</button>}
        {od && <div className="orderodds"><OddsTriple win={od.win} draw={od.draw} lose={od.lose} /></div>}
      </div>
    );
  };
  return (
    <div className="movelist">
      <h5>Planned orders</h5>
      {groupPlannedOrders(items).map((g, i) => g.attackOn ? (
        <div key={"a" + g.attackOn} className="tripbox assaultbox" role="group" aria-label={g.title}>
          <div className="triphead">⚔ {g.title}<small>{g.orders.length} orders</small>
            {cancelAt && <button className="cancelall" onClick={() => cancelAt(g.orders.map((o) => o.index))}>Cancel all {g.orders.length} attack orders</button>}
          </div>
          {g.orders.map((o) => row(o))}
        </div>
      ) : g.transportId ? (
        <div key={g.transportId} className="tripbox" role="group" aria-label={g.title}>
          <div className="triphead">⚓ {g.title}<small>Cancelling a step cancels the steps after it</small></div>
          {g.orders.map((o, k) => row(o, k + 1))}
        </div>
      ) : row(g.orders[0]!))}
      {undoBtn}
    </div>
  );
}

/**
 * An advance button while the last advance is on its way to the server (remote `advancing`): it stays focusable and
 * clickable (presses are ignored by the online client), says it is busy, and the header's live region says
 * "Waiting for server…". iOS: `advanceBusy` in PanelView.swift.
 */
export const busyAttrs = (busy?: boolean) => (busy ? { "aria-busy": true, "aria-disabled": true } as const : {});

/** "Finish moves" that asks before aircraft are lost to fuel. From the engine (R042-16, rulings 12 and 13): fighters a
 * carrier can still catch must be caught first (the engine won't end the phase), and only the rest can be given up. */
export function FinishMoves({ game, endPhase, label, busy }: { game: GameState; endPhase: () => void; label: string; busy?: boolean }) {
  const [ask, setAsk] = useState(false);
  const air = game.phase === "noncombat" ? supportEndAir(game) : null;
  const wait = air?.mustCatch.length ?? 0, n = air?.lost.length ?? 0;
  if (wait) {
    return ask
      ? <div className="row"><div className="muted">{supportEndBlock(game)}</div><button onClick={() => setAsk(false)}>Go back</button></div>
      : <button className="primary warnbtn" {...busyAttrs(busy)} onClick={() => setAsk(true)}>{label} · {wait} fighter{wait === 1 ? "" : "s"} to catch</button>;
  }
  if (!n) return <button className="primary" {...busyAttrs(busy)} onClick={endPhase}>{label}</button>;
  return ask
    ? <div className="row"><div className="muted">No carrier can catch {n === 1 ? "this aircraft" : "these aircraft"}. Fly {n === 1 ? "it" : "them"} to a safe landing first, or {n === 1 ? "it is" : "they are"} lost.</div><button className="danger" {...busyAttrs(busy)} onClick={() => { setAsk(false); endPhase(); }}>Yes, lose {n} aircraft</button><button onClick={() => setAsk(false)}>Go back</button></div>
    : <button className="primary warnbtn" {...busyAttrs(busy)} onClick={() => setAsk(true)}>{label} · {n} aircraft not landed</button>;
}

const HINT_KEY = "ironTide.moveHint";
/** Move-phase coach (wording from the engine's moveHint, shared with iOS): three numbered steps with the current one lit,
 * and what the map highlights mean. Collapses to one line; the choice is remembered on this device. */
export function MoveHint({ game, selected, picked, planning }: { game: GameState; selected: string | null; picked: Unit[]; planning: boolean }) {
  const [open, setOpen] = useState(() => { try { return localStorage.getItem(HINT_KEY) !== "closed"; } catch { return true; } });
  const toggle = () => { const v = !open; setOpen(v); try { localStorage.setItem(HINT_KEY, v ? "open" : "closed"); } catch { /* private mode */ } };
  const { canMoveHere, source } = coachState(game, selected, picked); // shared with iOS (selection.ts)
  // The help never shrinks while open: its steps' wording changes length as units are picked, and the panel below it
  // (the territory card the player is clicking) must not move (#228).
  const box = useRef<HTMLDivElement>(null), tallest = useRef(0);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) { tallest.current = 0; return; }
    const height = el.getBoundingClientRect().height;
    if (height > tallest.current) { tallest.current = height; el.style.minHeight = `${height}px`; }
  });
  const h = moveHint({ phase: game.phase === "noncombat" ? "noncombat" : "combat_move", selected: !!selected, canMoveHere, picked: picked.length, planning, verb: "Click", source });
  if (!open) return <button type="button" className="movehint closed" onClick={toggle} aria-expanded={false} title="Show how to move and what the map highlights mean"><span>{h.step}. {h.steps[h.step - 1]}</span><em>Help</em></button>;
  return (
    <div ref={box} className="movehint" role="note" aria-label="How to move">
      <div className="mhhead"><b>{h.title}</b><button type="button" onClick={toggle} aria-expanded aria-label="Hide the move help">Hide</button></div>
      <ol>{h.steps.map((t, k) => <li key={k} className={k + 1 === h.step ? "on" : k + 1 < h.step ? "done" : ""}>{t}</li>)}</ol>
      <ul className="mhlegend" aria-label="Map highlights">
        {h.legend.map((l) => <li key={l.kind} className={l.on ? undefined : "off"} aria-hidden={l.on ? undefined : true}><i className={`sw ${l.kind}`} />{l.text}</li>)}
        <li className="mhnote">{h.note}</li>
      </ul>
    </div>
  );
}
