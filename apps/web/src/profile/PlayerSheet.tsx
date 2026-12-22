// Another player's profile (#261), opened from their name in a lobby or a game: their online record, reliability rates
// and play style. GET /players/:ref/profile with the reference this viewer has for them (server players.ts). iOS:
// PlayerSheet in ProfileView.swift; Android: PlayerSheet in ProfileAndReport.kt.
import { useEffect, useId, useRef, useState } from "react";
import type { ProfileAnalytics, ProfileSummary } from "@game/warbook";
import { useModal } from "../a11y/modal";
import { api } from "../api";
import { ReliabilityRates, type Reliability } from "../Profile";
import { PlayStyle } from "./PlayStyle";

export interface PlayerProfile { player: { name: string; handle: string; avatar: string }; summary: ProfileSummary; reliability: Reliability; analytics: ProfileAnalytics }
/** What the sheet says when the profile can't be shown (a block, or the player is gone). Every app: the same words. */
export const PLAYER_GONE = "This profile isn't available.";

export function PlayerSheet({ refId, name, onClose }: { refId: string; name: string; onClose: () => void }) {
  const [p, setP] = useState<PlayerProfile | null>(null);
  const [err, setErr] = useState("");
  const box = useRef<HTMLDivElement>(null), head = useId();
  useModal(box, { onEscape: onClose });
  useEffect(() => {
    let live = true;
    api<PlayerProfile>("GET", `/players/${encodeURIComponent(refId)}/profile`)
      .then((r) => { if (live) setP(r); })
      .catch(() => { if (live) setErr(PLAYER_GONE); });
    return () => { live = false; };
  }, [refId]);
  const t = p?.summary.total;
  return <div className="sheetback" onClick={onClose}>
    <div ref={box} tabIndex={-1} className="playersheet" role="dialog" aria-modal="true" aria-labelledby={head} onClick={(e) => e.stopPropagation()}>
      <div className="rvbar"><b id={head}>{p ? p.player.name : name}{p?.player.handle ? <small> @{p.player.handle}</small> : null}</b><button onClick={onClose} aria-label="Close">✕</button></div>
      {err && <p className="note" role="alert">{err}</p>}
      {!p && !err && <p className="note loading" role="status"><span className="spin" aria-hidden />Loading profile…</p>}
      {p && <>
        <div className="pstats">
          <div><b>{t!.wins}</b><span>Wins</span></div>
          <div><b>{t!.losses}</b><span>Losses</span></div>
          <div><b>{p.summary.byTeam.Allies.wins}–{p.summary.byTeam.Allies.losses}</b><span>As Allies</span></div>
          <div><b>{p.summary.byTeam.Axis.wins}–{p.summary.byTeam.Axis.losses}</b><span>As Axis</span></div>
        </div>
        <p className="hint">Online games only.</p>
        {p.reliability.games > 0 && <ReliabilityRates rel={p.reliability} />}
        <PlayStyle data={p.analytics} own={false} />
      </>}
    </div>
  </div>;
}

/** A player's name that opens their profile; plain text for yourself, the CPU or an open seat. */
export function PlayerName({ refId, name, me }: { refId?: string | null; name: string; me?: boolean }) {
  const [open, setOpen] = useState(false);
  if (!refId || me) return <>{name}</>;
  return <>
    <button type="button" className="linkish" aria-label={`${name}: view profile`} onClick={() => setOpen(true)}>{name}</button>
    {open && <PlayerSheet refId={refId} name={name} onClose={() => setOpen(false)} />}
  </>;
}
