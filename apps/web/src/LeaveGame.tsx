// Leave game inside an online game (the settings drawer): Forfeit while the game is running (#261), Leave once it has
// finished. Same confirmation and route as the button on each row of Your games (Online.tsx). iOS: beside Close game in
// Screens.swift; Android: SettingsAndAbout.kt.
import { useState } from "react";
import { leaveAsk, leaveWord } from "./lobbyCopy";

export function LeaveGameButton({ name, status = "active", leave, ask = (m) => confirm(m) }: { name: string; status?: string; leave: () => Promise<void>; ask?: (message: string) => boolean }) {
  const [err, setErr] = useState("");
  const word = leaveWord(status);
  const go = async () => {
    if (!ask(leaveAsk(status, name))) return;
    setErr("");
    try { await leave(); } catch (e) { setErr((e as Error).message || `Couldn't ${word.toLowerCase()} the game`); }
  };
  return <>
    <button onClick={() => void go()}>{word} game</button>
    {err && <p className="note" role="alert">{err}</p>}
  </>;
}
