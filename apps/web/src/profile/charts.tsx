// The profile's charts (#261), hand-drawn SVG like the war report's trend (packages/warbook document.ts trendSvg), so no
// chart library. Figures come from packages/warbook analytics.ts; these only draw them. iOS: ProfileCharts.swift (Swift
// Charts); Android: ProfileCharts.kt (Compose Canvas). Same panels, same order, same words.
import { POWERS, RULES, type PowerId } from "@game/engine";
import { METRICS, type Analytics, type Percentiles, type Spend } from "@game/warbook";
import { chrome, powerColor } from "@game/design";
import { H, W, regionGeo, seaAnchors } from "../geo";

/** How a metric's value reads under its bar. */
export function metricText(key: string, v: number | null): string {
  if (v === null) return "–";
  switch (key) {
    case "winRate": case "attackWin": case "defenseWin": return `${Math.round(v * 100)}%`;
    case "incomeIndex": return String(v);
    case "luck": return `${v > 0 ? "+" : ""}${v}`;
    case "exchange": return v.toFixed(2);
    default: return v.toFixed(1);
  }
}

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** Blue (low) through grey to red (high): the percentile's colour (tokens pctLow, pctMid, pctHigh). */
export function pctColor(p: number): string {
  const t = Math.max(0, Math.min(100, p)) / 100;
  const lo = rgb(chrome.pctLow), mid = rgb(chrome.pctMid), hi = rgb(chrome.pctHigh);
  const [a, b, u] = t < 0.5 ? [lo, mid, t * 2] : [mid, hi, (t - 0.5) * 2];
  return `rgb(${a.map((x, i) => Math.round(x + (b[i]! - x) * u)).join(",")})`;
}

/** 1. Percentile bars: every headline metric against every qualified player. */
export function PercentileBars({ a, pct }: { a: Analytics; pct: Percentiles }) {
  // Before percentiles (fewer than QUALIFY_WARS online wars in this view): the values alone, as tiles.
  if (!Object.values(pct).some((p) => p !== null && p !== undefined))
    return <ul className="pcttiles" aria-label="Play style">{METRICS.map((m) => <li key={m.key}><b>{metricText(m.key, a.metrics[m.key])}</b><span>{m.label}</span></li>)}</ul>;
  return <ul className="pctbars" aria-label="Percentile rankings">
    {METRICS.map((m) => {
      const p = pct[m.key] ?? null, v = a.metrics[m.key];
      return <li key={m.key}>
        <span className="pctlabel">{m.label}</span>
        <span className="pcttrack" aria-hidden>{p !== null && <><i style={{ width: `${p}%`, background: pctColor(p) }} /><b style={{ left: `${p}%`, background: pctColor(p) }}>{p}</b></>}</span>
        <span className="pctval">{metricText(m.key, v)}</span>
        <span className="sr">{m.label}: {metricText(m.key, v)}{p !== null ? `, ${p}th percentile` : ""}</span>
      </li>;
    })}
  </ul>;
}

/** 2. Income by round: the player's mean, over the population's for the same powers. */
export function IncomeCurve({ a, own = true }: { a: Analytics; own?: boolean }) {
  const mine = a.incomeCurve, base = a.baselineCurve ?? [];
  const n = Math.max(mine.length, base.length);
  if (n < 2) return null;
  const all = [...mine, ...base], top = Math.max(1, ...all), low = Math.max(0, Math.floor(Math.min(...all) * 0.8)), span = Math.max(1, top - low);
  const w = 320, h = 120, pad = 22;
  const x = (i: number) => pad + (i * (w - pad - 6)) / (n - 1), y = (v: number) => h - pad - ((v - low) * (h - pad - 8)) / span;
  const line = (c: number[]) => c.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join("");
  return <figure className="pchart">
    <figcaption>Income by round</figcaption>
    <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`Income by round: ${mine.join(", ")}${base.length ? `; average player ${base.join(", ")}` : ""}`}>
      <line x1={pad} y1={h - pad} x2={w - 6} y2={h - pad} className="axis" />
      <text x={pad - 4} y={y(top) + 4} className="tick" textAnchor="end">{Math.round(top)}</text>
      <text x={pad - 4} y={y(low) + 4} className="tick" textAnchor="end">{low}</text>
      <text x={pad} y={h - 6} className="tick">1</text><text x={w - 6} y={h - 6} className="tick" textAnchor="end">{n}</text>
      {base.length > 1 && <path d={line(base)} className="base" />}
      <path d={line(mine)} className="mine" />
    </svg>
    <p className="legend"><i className="mine" /> {own ? "You" : "This player"} {base.length > 1 && <><i className="base" /> Average player</>}</p>
  </figure>;
}

const SPEND: { key: keyof Spend; label: string; color: string }[] = [
  { key: "land", label: "Land", color: "var(--brass)" }, { key: "air", label: "Air", color: "var(--team-allies)" },
  { key: "sea", label: "Sea", color: "var(--good)" }, { key: "research", label: "Research", color: "var(--warn)" },
  { key: "facilities", label: "Facilities", color: "var(--dim)" },
];
/** 4. Where the credits went. */
export function SpendMix({ mix }: { mix: Spend }) {
  const parts = SPEND.filter((s) => mix[s.key] > 0);
  if (!parts.length) return null;
  return <figure className="pchart">
    <figcaption>Spending</figcaption>
    <div className="spendbar" role="img" aria-label={parts.map((s) => `${s.label} ${Math.round(mix[s.key] * 100)}%`).join(", ")}>
      {parts.map((s) => <i key={s.key} style={{ flexGrow: mix[s.key], background: s.color }} />)}
    </div>
    <p className="legend">{parts.map((s) => <span key={s.key}><i style={{ background: s.color }} />{s.label} {Math.round(mix[s.key] * 100)}%</span>)}</p>
  </figure>;
}

/** 5. The five powers: wars played and won; tap one to look at that power alone. */
export function PowerWheel({ a, pick, picked }: { a: Analytics; pick: (p: PowerId) => void; picked?: string }) {
  const most = Math.max(1, ...a.powers.map((p) => p.wars));
  return <figure className="pchart">
    <figcaption>By power</figcaption>
    <div className="pwheel">{a.powers.map((p) => (
      <button key={p.power} className={picked === p.power ? "on" : ""} disabled={!p.wars} onClick={() => pick(p.power)}
        aria-label={`${RULES.factions[p.power].name}: ${p.wars} wars, ${p.winRate === null ? "none" : `${Math.round(p.winRate * 100)}% won`}`}>
        <span className="pwbar"><i style={{ height: `${(100 * p.wars) / most}%`, background: powerColor(p.power), opacity: 0.35 }} />
          <i style={{ height: `${(100 * p.wins) / most}%`, background: powerColor(p.power) }} /></span>
        <b>{p.winRate === null ? "–" : `${Math.round(p.winRate * 100)}%`}</b>
        <small>{RULES.factions[p.power].name}</small>
      </button>))}</div>
  </figure>;
}

const SPOTS = new Map<string, [number, number]>([...regionGeo, ...seaAnchors].map((r): [string, [number, number]] => [r.id, [r.x, r.y]]));
/** 3. Where the player fights: one dot per place, sized by battles, green won / red lost, filled attacks, ringed defences. */
export function BattleMap({ a, own = true }: { a: Analytics; own?: boolean }) {
  const spots = a.fights.filter((f) => SPOTS.has(f.loc)).slice(0, 60);
  if (!spots.length) return null;
  const most = Math.max(...spots.map((f) => f.attacks + f.defenses));
  return <figure className="pchart wide">
    <figcaption>{own ? "Where you fight" : "Where they fight"}</figcaption>
    <svg viewBox={`0 0 ${W} ${H}`} className="bmap" role="img" aria-label={`Battles by place: ${spots.slice(0, 8).map((f) => `${RULES.regions[f.loc]?.name ?? f.loc} ${f.attacks + f.defenses}`).join(", ")}`}>
      {regionGeo.map((r) => <path key={r.id} d={r.d} className="land" />)}
      {spots.map((f) => {
        const [x, y] = SPOTS.get(f.loc)!, n = f.attacks + f.defenses, rad = 9 + (26 * n) / most;
        const color = f.won >= f.lost ? "var(--good)" : "var(--bad)";
        return <circle key={f.loc} cx={x} cy={y} r={rad} fill={f.attacks >= f.defenses ? color : "none"} stroke={color} strokeWidth={3} fillOpacity={0.7} />;
      })}
    </svg>
    <p className="legend"><span><i style={{ background: "var(--good)" }} />Won more</span><span><i style={{ background: "var(--bad)" }} />Lost more</span><span>Filled: attacked · ring: defended</span></p>
  </figure>;
}

export const POWER_SCOPES = POWERS;
