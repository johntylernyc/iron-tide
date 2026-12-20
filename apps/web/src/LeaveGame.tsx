// Leave game inside an online game (the settings drawer). Same confirmation and route as the Leave button on each row of
// Your games (Online.tsx). iOS: "Leave game" beside Close game in Screens.swift.
import { useState } from "react";
import { LEAVE_NOTE } from "./lobbyCopy";

export function LeaveGameButton({ name, leave, ask = (m) => confirm(m) }: { name: string; leave: () => Promise<void>; ask?: (message: string) => boolean }) {
  const [err, setErr] = useState("");
  const go = async () => {
    if (!ask(`Leave "${name}"? ${LEAVE_NOTE}`)) return;
    setErr("");
    try { await leave(); } catch (e) { setErr((e as Error).message || "Couldn't leave the game"); }
  };
  return <>
    <button onClick={() => void go()}>Leave game</button>
    {err && <p className="note" role="alert">{err}</p>}
  </>;
}
