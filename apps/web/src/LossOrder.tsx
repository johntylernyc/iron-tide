import { useRef } from "react";
import { effectiveLossOrder, defaultLossOrder, def, RULES, type GameState, type Unit, type UnitType } from "@game/engine";

const NAME: Record<string, string> = { infantry: "Infantry", artillery: "Artillery", tank: "Tank", aa_gun: "Anti Air Gun", mobile_aa_gun: "Mobile Anti Air Gun", fighter: "Fighter", bomber: "Bomber", submarine: "Submarine", destroyer: "Destroyer", cruiser: "Cruiser", carrier: "Carrier", battleship: "Battleship", transport: "Transport" };

/** Reorderable list of the unit types in one attacking army: top row is lost first. Arrows or drag the grip. */
export function LossOrderEditor({ units, order, onChange, title }: { units: Unit[]; order: UnitType[]; onChange: (o: UnitType[]) => void; title: string }) {
  const counts = new Map<UnitType, number>();
  for (const u of units) counts.set(u.type, (counts.get(u.type) ?? 0) + 1);
  const rows = [...counts.keys()].sort((a, b) => (a === "transport" ? 1 : 0) - (b === "transport" ? 1 : 0) || order.indexOf(a) - order.indexOf(b)); // transports are pinned last
  const pinned = (t: UnitType) => t === "transport";
  const list = useRef<HTMLUListElement>(null);
  const move = (i: number, d: number) => {
    const j = i + d; if (j < 0 || j >= rows.length || pinned(rows[i]!) || pinned(rows[j]!)) return;
    const next = rows.slice(); [next[i], next[j]] = [next[j]!, next[i]!]; onChange(next);
  };
  const drag = (i: number) => (e: React.PointerEvent) => {
    if (pinned(rows[i]!)) return;
    e.preventDefault(); e.stopPropagation();
    const el = list.current; if (!el) return;
    let cur = i; const next = rows.slice();
    const onMove = (ev: PointerEvent) => {
      const items = [...el.children] as HTMLElement[];
      const idx = items.findIndex((c) => { const r = c.getBoundingClientRect(); return ev.clientY >= r.top && ev.clientY <= r.bottom; });
      if (idx >= 0 && idx !== cur && !pinned(next[idx]!)) { const [t] = next.splice(cur, 1); next.splice(idx, 0, t!); cur = idx; onChange(next.slice()); }
    };
    const up = () => { window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", up); };
    window.addEventListener("pointermove", onMove); window.addEventListener("pointerup", up);
  };
  if (rows.length < 2) return <div className="lossarmy"><b>{title}</b><small>{rows.length ? (counts.get(rows[0]!) === 1 ? `1 ${NAME[rows[0]!]}: only one unit, so there's no casualty order to set.` : `${counts.get(rows[0]!)} ${NAME[rows[0]!]}: all one kind of unit, so there's no casualty order to set.`) : ""}</small></div>;
  return (
    <div className="lossarmy">
      <b>{title}</b><small>Casualty order: lost first at the top. Drag the grip or use the arrows.</small>
      <ul ref={list}>
        {rows.map((t, i) => (
          <li key={t}>
            <span className="grip" onPointerDown={drag(i)} aria-label={pinned(t) ? "pinned last" : "drag to reorder"}>{pinned(t) ? "🔒" : "⋮⋮"}</span>
            <span className="ln">{i + 1}</span>
            <span className="lt">{counts.get(t)}× {NAME[t]}<em>{pinned(t) ? "always lost last" : `${def(t).cost} cr`}</em></span>
            <button onClick={() => move(i, -1)} disabled={i === 0 || pinned(t)} aria-label="lose earlier">▲</button>
            <button onClick={() => move(i, 1)} disabled={i === rows.length - 1 || pinned(t) || pinned(rows[i + 1]!)} aria-label="lose later">▼</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The attack's one loss order (RULE-CASUALTIES, #299): what earlier moves into `to` set, else the default. */
export const attackLossOrder = (game: GameState, to: string): UnitType[] => effectiveLossOrder(game, to);
/** Every unit of the attacker's in the attack on `to`: the ones being sent plus those already ordered there. */
export const attackUnits = (game: GameState, to: string, sending: Unit[]): Unit[] =>
  [...sending, ...game.units.filter((u) => u.owner === game.active && u.loc === to && !u.raiding && !sending.includes(u))];

/**
 * The attack's casualty order, read-only: it is set during attack moves and locked once combat begins (#227; the engine
 * refuses changes). One order for the whole attack, wherever the units came from (#299). iOS shows no order in the battle view.
 */
export function ArmiesLocked({ game, loc }: { game: GameState; loc: string }) {
  const atk = game.units.filter((u) => u.owner === game.active && u.loc === loc && !u.raiding && !u.submerged);
  const kinds = [...new Set(atk.map((u) => u.type))];
  if (kinds.length < 2) return null;
  const order = effectiveLossOrder(game, loc);
  const rows = kinds.sort((x, y) => (x === "transport" ? 1 : 0) - (y === "transport" ? 1 : 0) || order.indexOf(x) - order.indexOf(y));
  return (
    <div className="armies locked" aria-label="Casualty order (locked)">
      <div className="lossarmy">
        <b>Loss order for this attack</b>
        <small>🔒 Casualty order, lost first to last: {rows.map((t) => NAME[t] ?? t).join(", ")}. Set during attack moves.</small>
      </div>
    </div>
  );
}

export { defaultLossOrder, RULES };
