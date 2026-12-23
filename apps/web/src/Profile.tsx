import { useEffect, useId, useRef, useState } from "react";
import { useModal } from "./a11y/modal";
import { POWERS, RULES, type PowerId, type Team } from "@game/engine";
import { profileAnalytics, summarize, type FinishedWar, type ProfileAnalytics, type Record3 } from "@game/warbook";
import { loadProfile } from "./profileStore";
import { api, getToken } from "./api";
import { forfeitNote, graceNote, timeoutNote, turnTimeNote } from "./idleText";
import { PlayStyle } from "./profile/PlayStyle";
import { powerColor } from "./MapView";

const rec = (r: Record3) => `${r.wins}–${r.losses}${r.draws ? `–${r.draws}` : ""}`;
const RESULT = { win: "Won", loss: "Lost", draw: "Draw" } as const;

/** Share the report as a file through the system share sheet; where that isn't offered, open the print dialog (Save as PDF). */
async function shareReport(html: string, frame: HTMLIFrameElement | null, name: string) {
  try {
    const file = new File([html], `${name}.html`, { type: "text/html" });
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: name }); return; }
  } catch (e) { if ((e as Error).name === "AbortError") return; }
  frame?.contentWindow?.print();
}

/** A finished war's report document, with Save as PDF and Share. The document stays on this device unless the player shares it. */
export function ReportViewer({ html, title, onClose }: { html: string; title: string; onClose: () => void }) {
  const [frame, setFrame] = useState<HTMLIFrameElement | null>(null);
  const box = useRef<HTMLDivElement>(null), head = useId();
  useModal(box, { onEscape: onClose });
  return (
    <div ref={box} tabIndex={-1} className="reportview" role="dialog" aria-modal="true" aria-labelledby={head}>
      <div className="rvbar">
        <b id={head}>{title}</b>
        <span>
          <button onClick={() => frame?.contentWindow?.print()}>Save as PDF</button>
          <button className="primary" onClick={() => void shareReport(html, frame, title.replace(/\s+/g, "-").toLowerCase())}>Share</button>
          <button onClick={onClose} aria-label="Close">✕</button>
        </span>
      </div>
      <iframe ref={setFrame} title={title} srcDoc={html} sandbox="allow-same-origin allow-modals" />
    </div>
  );
}

/** Where the record is kept, worded for the player (iOS: ProfileCard.whereKept). Signed in, the server keeps the record too. */
export const profileWhere = (signedIn: boolean) => signedIn
  ? "Your record is also saved to your account on the Iron Tide server, and finished online games are added to it. War report documents stay on this device."
  : "Your record and war reports stay on this device.";

/** The account's reliability: forfeits, timeouts and grace periods, out of the online games started (#261). */
export type Reliability = { games: number; forfeits: number; timeouts: number; graced: number; turnMinutes: number | null };
export function ReliabilityRates({ rel }: { rel: Reliability }) {
  return <dl className="prates">
    <dt>Forfeit rate</dt><dd>{forfeitNote(rel.forfeits, rel.games)}</dd>
    <dt>Timeout rate</dt><dd>{timeoutNote(rel.timeouts, rel.games)}</dd>
    <dt>Grace-period rate</dt><dd>{graceNote(rel.graced, rel.games)}</dd>
    {rel.turnMinutes !== null && <><dt>Turn time</dt><dd>{turnTimeNote(rel.turnMinutes)}</dd></>}
  </dl>;
}

/** Profile on the home screen: your record and your last five finished wars. Kept on this device; signed in, the record is also kept with the account. */
export function ProfileCard({ refresh = 0, signedIn = !!getToken() }: { refresh?: number; signedIn?: boolean }) {
  const [open, setOpen] = useState<FinishedWar | null>(null);
  // Signed in: the account's reliability rates (GET /me/profile, #261). Neither a forfeit nor a removal is a loss, so the
  // record is untouched.
  const [rel, setRel] = useState<Reliability | null>(null);
  // The play-style analytics (#261): the account's (with percentiles) when signed in, otherwise worked out from the
  // wars kept in this browser (no percentiles: those need the server).
  const [server, setServer] = useState<ProfileAnalytics | null>(null);
  useEffect(() => {
    if (!signedIn) { setRel(null); setServer(null); return; }
    let live = true;
    api<{ reliability?: Reliability; analytics?: ProfileAnalytics }>("GET", "/me/profile")
      .then((r) => { if (live) { setRel(r.reliability ?? null); setServer(r.analytics ?? null); } })
      .catch(() => {});
    return () => { live = false; };
  }, [signedIn, refresh]);
  const profile = loadProfile();
  const s = summarize(profile);
  const style = server ?? profileAnalytics(profile.wars.flatMap((w) => (w.line ? [{ line: w.line, source: "device" as const }] : [])));
  const pr = (p: PowerId) => s.byPower[p];
  return (
    <section className="profile">
      <h3>Your profile</h3>
      {s.total.played === 0 ? <p className="hint">Finish a war and your record and its war report appear here. {profileWhere(signedIn)}</p> : (
        <>
          <div className="pstats">
            <div><b>{s.total.wins}</b><span>Wins</span></div>
            <div><b>{s.total.losses}</b><span>Losses</span></div>
            <div><b>{rec(s.byTeam.Allies)}</b><span>As Allies</span></div>
            <div><b>{rec(s.byTeam.Axis)}</b><span>As Axis</span></div>
          </div>
          <div className="pchips">{POWERS.filter((p) => pr(p).played > 0).map((p) => <span key={p}><i style={{ background: powerColor(p) }} />{RULES.factions[p].name} {rec(pr(p))}</span>)}</div>
          <h4>Last {s.recent.length === 1 ? "game" : `${s.recent.length} games`}</h4>
          <p className="hint">{profileWhere(signedIn)}</p>
          <ul className="plist">{s.recent.map((w) => (
            <li key={w.id}>
              <i style={{ background: powerColor(w.power) }} />
              <span><b className={w.result}>{RESULT[w.result]}</b> as {RULES.factions[w.power].name} <small>{w.team} · {w.rounds} rounds · {new Date(w.finishedAt).toLocaleDateString()}</small></span>
              {w.html ? <button onClick={() => setOpen(w)}>War report</button> : <small>report not kept</small>}
            </li>))}</ul>
        </>
      )}
      {rel && rel.games > 0 && <ReliabilityRates rel={rel} />}
      {Object.keys(style.all).length > 0 && <><h4>Play style</h4><PlayStyle data={style} /></>}
      {open?.html && <ReportViewer html={open.html} title={`${RULES.factions[open.power].name} war report`} onClose={() => setOpen(null)} />}
    </section>
  );
}
export type { Team };
