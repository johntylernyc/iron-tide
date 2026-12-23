// The profile's play-style panel (#261): a scope switch (Overall, Axis, Allies, one power) and Online / All, then the
// scouting report and the charts. Same panels, order and words on iOS (PlayStyleView) and Android (PlayStyle.kt).
import { useState } from "react";
import type { PowerId } from "@game/engine";
import { NO_WARS_NOTE, SCOPES, qualifyNote, scopeName, type ProfileAnalytics, type Scope, type Source } from "@game/warbook";
import { BattleMap, IncomeCurve, PercentileBars, PowerWheel, SpendMix } from "./charts";

export const SOURCE_LABEL: Record<Source, string> = { online: "Online", all: "All games" };

export function PlayStyle({ data, own = true }: { data: ProfileAnalytics; own?: boolean }) {
  const [source, setSource] = useState<Source>(own ? "all" : "online");
  const views = data[source];
  const scopes = SCOPES.filter((s) => views[s]);
  const [scope, setScope] = useState<Scope>("all");
  const v = views[scope] ?? views.all;
  if (!v) return <p className="hint">{NO_WARS_NOTE}</p>;
  const a = v.analytics, pct = v.percentiles;
  return <div className="playstyle">
    <div className="pscopes" role="group" aria-label="Show">
      {scopes.map((s) => <button key={s} className={s === (views[scope] ? scope : "all") ? "on" : ""} aria-pressed={s === scope} onClick={() => setScope(s)}>{scopeName(s)}</button>)}
    </div>
    {own && <div className="psource" role="group" aria-label="Games">
      {(["online", "all"] as Source[]).map((s) => <button key={s} className={s === source ? "on" : ""} aria-pressed={s === source} disabled={!Object.keys(data[s]).length} onClick={() => setSource(s)}>{SOURCE_LABEL[s]}</button>)}
    </div>}
    <p className="precord">{a.wars} war{a.wars === 1 ? "" : "s"} · {a.wins}–{a.losses}{a.draws ? `–${a.draws}` : ""}
      {a.winLow !== null && a.wars >= 3 && <small> · true win rate most likely {Math.round(a.winLow * 100)}–{Math.round(a.winHigh! * 100)}%</small>}</p>
    {v.report.length > 0 && <ul className="preport">{v.report.map((r) => <li key={r}>{r}</li>)}</ul>}
    {!Object.keys(pct).length && <p className="hint">{qualifyNote()}</p>}
    <PercentileBars a={a} pct={pct} />
    <div className="pcharts">
      <IncomeCurve a={a} own={own} />
      <SpendMix mix={a.spendMix} />
      <PowerWheel a={a} picked={scope} pick={(p: PowerId) => setScope(scope === p ? "all" : p)} />
      <BattleMap a={a} own={own} />
    </div>
    {v.story && <p className="hint">{v.story}</p>}
  </div>;
}
