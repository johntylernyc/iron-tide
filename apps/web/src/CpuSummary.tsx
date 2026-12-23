// The CPU turn summary (#294): when a human turn starts after CPU turns, a card lists what each CPU power bought,
// attacked, captured and deployed, while the map shows those attacks as arrows and the deploys as markers. The lines
// come from the engine (cpuTurnSummary in diary.ts), the same ones iOS and Android show through the bridge.
import { useEffect, useState } from "react";
import { powerColor } from "./MapView";
import type { SummaryTurn } from "@game/engine";

const KEY = "ironTide.cpuSummary";
/** The "Show CPU turn summary" setting: on unless the player turned it off on this device. */
export function cpuSummaryOn(): boolean {
  try { return localStorage.getItem(KEY) !== "0"; } catch { return true; }
}
function setCpuSummaryOn(on: boolean) {
  try { localStorage.setItem(KEY, on ? "1" : "0"); } catch { /* private mode: the default stays */ }
}

export function CpuSummaryToggle({ onChange }: { onChange?: (on: boolean) => void }) {
  const [on, setOn] = useState(cpuSummaryOn);
  return <div className="note" style={{ margin: "8px 0" }}>
    <label style={{ display: "flex", gap: 8, alignItems: "center" }} title="When your turn starts after CPU turns, list what each CPU did and show its attacks on the map">
      <input type="checkbox" checked={on} onChange={(e) => { setOn(e.target.checked); setCpuSummaryOn(e.target.checked); onChange?.(e.target.checked); }} /> Show CPU turn summary
    </label>
  </div>;
}

const RESULT_CLASS: Record<string, string> = { won: "good", lost: "bad", draw: "bad", retreated: "bad" };

/** The card itself. It floats over the map (the arrows stay visible); a line with a place shows it on the map. */
export function CpuSummaryCard({ turns, onShow, onClose }: { turns: SummaryTurn[]; onShow: (loc: string) => void; onClose: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return <section className="cpusum" role="region" aria-label="CPU turns">
    <div className="cshead"><h3>CPU turns</h3><button onClick={onClose} aria-label="Close the CPU turn summary">Close</button></div>
    <div className="csbody">
      {turns.map((t, i) => <div key={`${t.power}-${t.round}-${i}`} className="csturn">
        <h4><i style={{ background: powerColor(t.power) }} aria-hidden /> {t.name}, round {t.round}</h4>
        <ul>{t.lines.map((l, j) => <li key={j} className={`cs-${l.kind}`}>
          {l.loc
            ? <button className={`csline ${l.result ? RESULT_CLASS[l.result] ?? "" : ""}`} onClick={() => onShow(l.loc!)} title="Show on the map">{l.text}</button>
            : <span className="csline">{l.text}</span>}
        </li>)}</ul>
      </div>)}
    </div>
  </section>;
}
