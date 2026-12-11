import { useEffect, useMemo, useReducer, useState } from "react";
import {
  IllegalAction, PLAYERS, PLAYER_NAMES, REGIONS, REGION_BY_ID, UNIT_SPECS, UNIT_TYPES,
  ai, apply, boughtCost, createGame, income, legalPlacements, reachable, unitsAt,
} from "@game/engine";
import type { Action, GameState, PlayerId, UnitType } from "@game/engine";

const COLORS: Record<PlayerId, string> = { meridian: "#4aa3ff", ironward: "#ff6b57" };
const GLYPH: Record<UnitType, string> = { rifles: "R", tanks: "T", wings: "W" };
const SAVE_KEY = "irontide.save.v1";

type Model = { game: GameState; error: string | null };
type Msg = { kind: "act"; a: Action } | { kind: "new"; seed: number } | { kind: "clearError" };

function load(): GameState {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) return JSON.parse(raw) as GameState;
  } catch { /* ignore corrupt saves */ }
  return createGame(Math.floor(Math.random() * 1e9));
}
function reduce(m: Model, msg: Msg): Model {
  if (msg.kind === "new") return { game: createGame(msg.seed), error: null };
  if (msg.kind === "clearError") return { ...m, error: null };
  try { return { game: apply(m.game, msg.a), error: null }; }
  catch (e) { if (e instanceof IllegalAction) return { ...m, error: e.message }; throw e; }
}

export function App() {
  const [{ game: g, error }, dispatch] = useReducer(reduce, undefined, () => ({ game: load(), error: null }));
  const [vsAI, setVsAI] = useState(true);
  const [sel, setSel] = useState<{ from: string; counts: Record<UnitType, number> } | null>(null);
  const [placeAt, setPlaceAt] = useState<string | null>(null);
  const act = (a: Action) => dispatch({ kind: "act", a });

  useEffect(() => { localStorage.setItem(SAVE_KEY, JSON.stringify(g)); }, [g]);
  const aiTurn = vsAI && g.active === "ironward" && !g.winner;
  useEffect(() => {
    if (!aiTurn) return;
    const t = setTimeout(() => act(ai(g)), g.phase === "move" ? 450 : 150);
    return () => clearTimeout(t);
  }, [g, aiTurn]);
  useEffect(() => setSel(null), [g.active, g.phase]);

  const myTurn = !aiTurn && !g.winner;
  const chosenIds = useMemo(() => {
    if (!sel) return [];
    const ids: number[] = [];
    for (const t of UNIT_TYPES)
      ids.push(...unitsAt(g, sel.from, g.active).filter((u) => u.type === t && u.left > 0).slice(0, sel.counts[t]).map((u) => u.id));
    return ids;
  }, [sel, g]);
  const dests = useMemo(() => {
    if (!sel || !chosenIds.length) return new Set<string>();
    const us = g.units.filter((u) => chosenIds.includes(u.id));
    let out = null as Set<string> | null;
    for (const u of us) {
      const r = new Set(reachable(g, u).keys());
      out = out ? new Set([...out].filter((x: string) => r.has(x))) : r;
    }
    return out ?? new Set<string>();
  }, [sel, chosenIds, g]);

  const onRegion = (id: string) => {
    if (!myTurn) return;
    if (g.phase === "place" && g.bought.length && legalPlacements(g).includes(id)) { setPlaceAt(id); return; }
    if (g.phase !== "move") return;
    if (sel && dests.has(id)) { act({ type: "move", unitIds: chosenIds, to: id }); setSel(null); return; }
    const mine = unitsAt(g, id, g.active).filter((u) => u.left > 0);
    if (!mine.length) { setSel(null); return; }
    const counts = { rifles: 0, tanks: 0, wings: 0 };
    for (const u of mine) counts[u.type]++;
    setSel({ from: id, counts });
  };

  const placeable = [...new Set(g.bought)];
  const lastBattles = g.battles;
  return (
    <div className="app">
      <header>
        <h1>Iron Tide</h1>
        <div className="status">
          <span className="chip" style={{ background: COLORS[g.active] }}>{PLAYER_NAMES[g.active]}</span>
          <span>Round {g.turn} · {g.phase}</span>
        </div>
        <div className="head-actions">
          <label className="toggle"><input type="checkbox" checked={vsAI} onChange={(e) => setVsAI(e.target.checked)} /> AI plays Ironward</label>
          <button className="ghost" onClick={() => dispatch({ kind: "new", seed: Math.floor(Math.random() * 1e9) })}>New game</button>
        </div>
      </header>

      <main>
        <section className="board">
          <svg viewBox="0 0 1000 620" role="img" aria-label="Map">
            {REGIONS.flatMap((r) => r.adj.filter((a) => a > r.id).map((a) => {
              const o = REGION_BY_ID[a]!;
              return <line key={r.id + a} x1={r.x} y1={r.y} x2={o.x} y2={o.y} className="edge" />;
            }))}
            {REGIONS.map((r) => {
              const owner = g.owners[r.id]!;
              const here = g.units.filter((u) => u.at === r.id);
              const isSel = sel?.from === r.id, isDest = dests.has(r.id);
              const contested = isDest && unitsAt(g, r.id, g.active === "meridian" ? "ironward" : "meridian").length > 0;
              const canPlace = g.phase === "place" && myTurn && g.bought.length > 0 && legalPlacements(g).includes(r.id);
              return (
                <g key={r.id} className={`region ${isSel ? "sel" : ""} ${isDest ? (contested ? "attack" : "dest") : ""} ${canPlace ? "place" : ""}`}
                   transform={`translate(${r.x},${r.y})`} onClick={() => onRegion(r.id)}>
                  <circle r="62" fill="#0f1520" /><circle r="62" fill={COLORS[owner]} fillOpacity="0.18" stroke={COLORS[owner]} strokeWidth="3" />
                  <text y="-70" className="rname">{r.name}{r.capitalOf ? " ★" : ""}</text>
                  <text y="-40" className="income">+{r.income}{r.factory ? " ⚙" : ""}</text>
                  {(["meridian", "ironward"] as PlayerId[]).map((p, pi) => {
                    const mine = here.filter((u) => u.owner === p);
                    if (!mine.length) return null;
                    return (
                      <g key={p} transform={`translate(${here.some((u) => u.owner !== p) ? (pi ? 24 : -24) : 0},12)`}>
                        {UNIT_TYPES.filter((t) => mine.some((u) => u.type === t)).map((t, i) => (
                          <text key={t} y={i * 20 - 8} className="unit" fill={COLORS[p]}>{GLYPH[t]}×{mine.filter((u) => u.type === t).length}</text>
                        ))}
                      </g>
                    );
                  })}
                </g>
              );
            })}
          </svg>
        </section>

        <aside>
          <div className="panel scores">
            {PLAYERS.map((p) => (
              <div key={p} className="score" style={{ borderColor: COLORS[p] }}>
                <b style={{ color: COLORS[p] }}>{PLAYER_NAMES[p]}</b>
                <span>Treasury {g.treasury[p]} · Income {income(g, p)}</span>
              </div>
            ))}
          </div>

          {g.winner && (
            <div className="panel win" style={{ borderColor: COLORS[g.winner] }}>
              <h2>{PLAYER_NAMES[g.winner]} wins!</h2>
              <button onClick={() => dispatch({ kind: "new", seed: Math.floor(Math.random() * 1e9) })}>Play again</button>
            </div>
          )}

          {myTurn && g.phase === "purchase" && (
            <div className="panel">
              <h2>Purchase</h2>
              <p className="hint">Funds left: {g.treasury[g.active] - boughtCost(g)}. Units arrive at the end of your turn.</p>
              {UNIT_TYPES.map((t) => {
                const n = g.bought.filter((x) => x === t).length, s = UNIT_SPECS[t];
                return (
                  <div className="row" key={t}>
                    <div><b>{s.name}</b> <small>cost {s.cost} · atk {s.attack} · def {s.defense} · move {s.move}</small></div>
                    <div className="stepper">
                      <button className="ghost" disabled={!n} onClick={() => act({ type: "unbuy", unit: t })}>−</button>
                      <span>{n}</span>
                      <button className="ghost" disabled={boughtCost(g) + s.cost > g.treasury[g.active]} onClick={() => act({ type: "buy", unit: t })}>+</button>
                    </div>
                  </div>
                );
              })}
              <button onClick={() => act({ type: "endPurchase" })}>Continue to movement</button>
            </div>
          )}

          {myTurn && g.phase === "move" && (
            <div className="panel">
              <h2>Movement &amp; combat</h2>
              <p className="hint">Tap one of your stacks, choose who goes, then tap a highlighted region. Red rings are attacks. Battles resolve when you end movement.</p>
              {sel && (
                <div className="sel-box">
                  <b>{REGION_BY_ID[sel.from]!.name}</b>
                  {UNIT_TYPES.map((t) => {
                    const max = unitsAt(g, sel.from, g.active).filter((u) => u.type === t && u.left > 0).length;
                    if (!max) return null;
                    return (
                      <div className="row" key={t}>
                        <span>{UNIT_SPECS[t].name}</span>
                        <div className="stepper">
                          <button className="ghost" disabled={!sel.counts[t]} onClick={() => setSel({ ...sel, counts: { ...sel.counts, [t]: sel.counts[t] - 1 } })}>−</button>
                          <span>{sel.counts[t]}/{max}</span>
                          <button className="ghost" disabled={sel.counts[t] >= max} onClick={() => setSel({ ...sel, counts: { ...sel.counts, [t]: sel.counts[t] + 1 } })}>+</button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              <button onClick={() => act({ type: "endMove" })}>End movement, resolve battles</button>
            </div>
          )}

          {myTurn && g.phase === "place" && (
            <div className="panel">
              <h2>Place reinforcements</h2>
              {lastBattles.length > 0 && <Battles g={g} />}
              {g.bought.length === 0 ? <p className="hint">Nothing to place.</p> : (
                <>
                  <p className="hint">Tap a ringed ⚙ region, then a unit type below to place it.</p>
                  <div className="row wrap">
                    {placeable.map((t) => (
                      <button key={t} className="ghost" disabled={!placeAt}
                        onClick={() => { act({ type: "place", unit: t, at: placeAt! }); }}>
                        {UNIT_SPECS[t].name} ×{g.bought.filter((x) => x === t).length} → {placeAt ? REGION_BY_ID[placeAt]!.name : "…"}
                      </button>
                    ))}
                  </div>
                </>
              )}
              <button disabled={g.bought.length > 0} onClick={() => act({ type: "endTurn" })}>End turn</button>
            </div>
          )}

          {aiTurn && <div className="panel"><p className="hint">The Ironward Pact is moving…</p></div>}
          {error && <div className="panel error" onClick={() => dispatch({ kind: "clearError" })}>{error}</div>}

          <div className="panel log">
            <h2>Log</h2>
            <ol>{[...g.log].reverse().slice(0, 40).map((l, i) => <li key={i}>{l}</li>)}</ol>
          </div>
        </aside>
      </main>
      <footer>Capture the enemy capital (★) to win. Wings must finish movement over territory you own.</footer>
    </div>
  );
}

function Battles({ g }: { g: GameState }) {
  return (
    <div className="battles">
      {g.battles.map((b) => (
        <div key={b.region} className="battle">
          <b>{REGION_BY_ID[b.region]!.name}</b>: {b.rounds.map((r) => `${r.attHits}–${r.defHits}`).join(", ")} →{" "}
          {b.winner ? <span style={{ color: COLORS[b.winner] }}>{PLAYER_NAMES[b.winner]}</span> : "mutual ruin"}
        </div>
      ))}
    </div>
  );
}
