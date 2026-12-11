import { memo, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as RPE } from "react";
import { RULES, isSea, type GameState, type PowerId } from "@game/engine";
import { buildCells, W, H } from "./geo";

export const unitAbbr: Record<string, string> = {
  infantry: "INF", artillery: "ART", tank: "TNK", aa_gun: "AA", fighter: "FTR", bomber: "BMB",
  submarine: "SUB", destroyer: "DD", cruiser: "CA", carrier: "CV", battleship: "BB", transport: "TR",
};
export const powerColor = (p: PowerId | "N") => (p === "N" ? "#b3a77f" : RULES.factions[p].color);

interface Props {
  game: GameState;
  selected: string | null;
  sources: Set<string>;
  targets: Set<string>;
  battles: Set<string>;
  onPick: (id: string) => void;
}

function MapViewBase({ game, selected, sources, targets, battles, onPick }: Props) {
  const cells = useMemo(() => buildCells(RULES.seaZones), []);
  const [t, setT] = useState({ k: 1, x: 0, y: 0 });
  const wrap = useRef<HTMLDivElement>(null);
  const ptrs = useRef(new Map<number, { x: number; y: number }>());
  const drag = useRef<{ moved: boolean; sx: number; sy: number; tx: number; ty: number; dist: number; k: number } | null>(null);

  useLayoutEffect(() => {
    const el = wrap.current; if (!el) return;
    const fit = () => {
      const r = el.getBoundingClientRect();
      const k = Math.max(1, r.height / ((r.width * H) / W));
      if (k > 1.05) setT({ k, x: (r.width / 2) * (1 - k), y: (r.height / 2) * (1 - k) });
    };
    fit();
  }, []);

  const unitsBy = useMemo(() => {
    const m = new Map<string, Map<string, number>>();
    for (const u of game.units) {
      if (u.loadedOn) continue;
      const g = m.get(u.loc) ?? new Map<string, number>();
      g.set(u.owner, (g.get(u.owner) ?? 0) + 1);
      m.set(u.loc, g);
    }
    return m;
  }, [game.units]);

  const clamp = (n: { k: number; x: number; y: number }, rect: DOMRect) => {
    const k = Math.min(6, Math.max(1, n.k));
    return { k, x: Math.min(0, Math.max(rect.width - rect.width * k, n.x)), y: Math.min(0, Math.max(rect.height - rect.height * k, n.y)) };
  };
  const zoomAt = (cx: number, cy: number, f: number) => {
    const rect = wrap.current!.getBoundingClientRect();
    setT((p) => {
      const k = Math.min(6, Math.max(1, p.k * f));
      const r = k / p.k;
      return clamp({ k, x: cx - (cx - p.x) * r, y: cy - (cy - p.y) * r }, rect);
    });
  };

  const down = (e: RPE) => {
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const pts = [...ptrs.current.values()];
    drag.current = { moved: false, sx: e.clientX, sy: e.clientY, tx: t.x, ty: t.y, k: t.k,
      dist: pts.length === 2 ? Math.hypot(pts[0]!.x - pts[1]!.x, pts[0]!.y - pts[1]!.y) : 0 };
  };
  const move = (e: RPE) => {
    if (!ptrs.current.has(e.pointerId) || !drag.current) return;
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const rect = wrap.current!.getBoundingClientRect();
    const pts = [...ptrs.current.values()];
    const d = drag.current;
    if (pts.length === 2) {
      const dist = Math.hypot(pts[0]!.x - pts[1]!.x, pts[0]!.y - pts[1]!.y);
      if (!d.dist) { d.dist = dist; d.k = t.k; }
      d.moved = true;
      const k = d.k * (dist / d.dist);
      const mx = (pts[0]!.x + pts[1]!.x) / 2 - rect.left, my = (pts[0]!.y + pts[1]!.y) / 2 - rect.top;
      setT((p) => { const r = Math.min(6, Math.max(1, k)) / p.k; return clamp({ k, x: mx - (mx - p.x) * r, y: my - (my - p.y) * r }, rect); });
      return;
    }
    const dx = e.clientX - d.sx, dy = e.clientY - d.sy;
    if (!d.moved && Math.abs(dx) + Math.abs(dy) > 6) { d.moved = true; try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* */ } }
    if (d.moved) setT((p) => clamp({ k: p.k, x: d.tx + dx, y: d.ty + dy }, rect));
  };
  const up = (e: RPE) => {
    ptrs.current.delete(e.pointerId);
    if (ptrs.current.size === 0) setTimeout(() => { drag.current = null; }, 0);
  };
  const clickCell = (id: string) => { if (!drag.current?.moved) onPick(id); };

  const showLabels = t.k >= 1.25;

  return (
    <div className="map" ref={wrap}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
      onWheel={(e) => { const r = wrap.current!.getBoundingClientRect(); zoomAt(e.clientX - r.left, e.clientY - r.top, e.deltaY < 0 ? 1.15 : 1 / 1.15); }}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" className="mapsvg" style={{ transform: `translate(${t.x}px,${t.y}px) scale(${t.k})` }}>
        <defs>
          <radialGradient id="seaG" cx="50%" cy="50%" r="75%"><stop offset="0%" stopColor="#173c5c" /><stop offset="100%" stopColor="#0d2740" /></radialGradient>
          <filter id="glow"><feGaussianBlur stdDeviation="2.2" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        </defs>
        <rect width={W} height={H} fill="#07141f" />
        <g>
          {cells.map((c) => {
            const sea = isSea(c.id);
            const o = game.owners[c.id];
            const fill = sea ? "url(#seaG)" : powerColor(o as PowerId | "N");
            const isSel = selected === c.id, isT = targets.has(c.id), isS = sources.has(c.id), isB = battles.has(c.id);
            return (
              <path key={c.id} d={c.path} className={`cell ${sea ? "sea" : "land"} ${isSel ? "sel" : ""} ${isT ? "tgt" : ""} ${isS ? "src" : ""} ${isB ? "bat" : ""}`}
                style={sea ? undefined : { fill, fillOpacity: o === "N" ? 0.55 : 0.78 }} fill={sea ? fill : undefined}
                onClick={() => clickCell(c.id)} />
            );
          })}
          {cells.map((c) => {
            const reg = RULES.regions[c.id];
            const g = unitsBy.get(c.id);
            const pips = g ? [...g.entries()] : [];
            return (
              <g key={c.id} transform={`translate(${c.cx} ${c.cy})`} pointerEvents="none" className="tok">
                {reg ? (
                  <>
                    <text y={-6} className="rname" fontSize={showLabels ? 6.2 : 5.4}>{reg.name.length > 15 ? reg.name.split(" ")[0] : reg.name}</text>
                    <text y={1.5} className="rmeta" fontSize={5}>
                      {reg.hub ? "⬢ " : ""}{reg.income}{reg.vp ? " ★" : ""}
                    </text>
                  </>
                ) : (
                  <text y={-4} className="sname" fontSize={showLabels ? 5.5 : 4.6}>{c.id.replace(/_/g, " ")}</text>
                )}
                <g transform={`translate(${-(pips.length - 1) * 8} ${reg ? 10 : 4})`}>
                  {pips.map(([owner, n], i) => (
                    <g key={owner} transform={`translate(${i * 16} 0)`}>
                      <circle r={6.2} fill={powerColor(owner as PowerId | "N")} stroke="#0b0f14" strokeWidth={1.2} />
                      <text className="pipn" y={2.2} fontSize={6.2}>{n}</text>
                    </g>
                  ))}
                </g>
              </g>
            );
          })}
        </g>
      </svg>
      <div className="zoomctl">
        <button aria-label="zoom in" onClick={() => { const r = wrap.current!.getBoundingClientRect(); zoomAt(r.width / 2, r.height / 2, 1.4); }}>+</button>
        <button aria-label="zoom out" onClick={() => { const r = wrap.current!.getBoundingClientRect(); zoomAt(r.width / 2, r.height / 2, 1 / 1.4); }}>−</button>
      </div>
    </div>
  );
}
export const MapView = memo(MapViewBase);
