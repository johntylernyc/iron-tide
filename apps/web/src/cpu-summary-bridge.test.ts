// The CPU turn summary on iOS and Android (#294): when a human turn begins after CPU turns, the bridge hands the app a
// card (one section per CPU power) and draws those turns' attack arrows and deploy markers until it is dismissed.
import { beforeEach, describe, expect, it } from "vitest";
import { botTurn, newGame, POWERS, type GameState, type PowerId } from "@game/engine";
import { dispatch } from "../../../packages/bridge/src/bridge";

const send = (e: object) => JSON.parse(dispatch(JSON.stringify(e)));
const controllers = Object.fromEntries(POWERS.map((p) => [p, p === "J" ? "human" : "bot"]));
const endTurn = () => {
  let v = send({ kind: "state" });
  for (let i = 0; i < 12 && v.game.header.active === "J"; i++) { v = send({ kind: "endPhase" }); if (v.game.panel.advanceAsk) v = send({ kind: "advanceConfirm" }); }
  for (let i = 0; i < 4000 && v.game.header.active !== "J"; i++) v = send({ kind: "botStep" });
  return v;
};

describe("CPU turn summary through the bridge", () => {
  beforeEach(() => { send({ kind: "quit" }); send({ kind: "setCpuSummary", on: true }); });

  it("opens when my turn starts after the bots' turns, draws their arrows, and closes", () => {
    let v = send({ kind: "newGame", seed: 3, controllers, toggles: { research: false } }); v = send({ kind: "setWatch3d", on: false }); // no battle scenes to wait for
    expect(v.game.cpuSummary).toBeNull(); // Japan moves first: nobody has played yet
    v = endTurn();
    expect(v.game.header.active).toBe("J");
    expect(v.game.header.phase).toBe("purchase");
    const turns = v.game.cpuSummary.turns;
    expect(turns.length).toBeGreaterThanOrEqual(3);
    expect(turns.every((t: any) => t.power !== "J" && t.lines.length > 0 && t.color)).toBe(true);
    const lines = turns.flatMap((t: any) => t.lines);
    expect(lines.some((l: any) => l.kind === "attack" && l.loc && l.result)).toBe(true);
    // no moves of mine in the purchase phase: every arrow on the map is the summary's
    expect(v.game.map.arrows.length).toBeGreaterThan(0);
    expect(v.game.map.arrows.every((a: any) => a.owner !== "J" && !a.plan)).toBe(true);
    expect(v.game.map.deployMarks.length).toBeGreaterThan(0);

    v = send({ kind: "closeCpuSummary" });
    expect(v.game.cpuSummary).toBeNull();
    expect(v.game.map.arrows).toEqual([]);
    expect(v.game.map.deployMarks).toEqual([]);
  });

  it("closes when I move on to the next phase", () => {
    send({ kind: "newGame", seed: 3, controllers, toggles: { research: false } }); send({ kind: "setWatch3d", on: false });
    expect(endTurn().game.cpuSummary).not.toBeNull();
    let v = send({ kind: "endPhase" }); if (v.game.panel.advanceAsk) v = send({ kind: "advanceConfirm" });
    expect(v.game.header.phase).toBe("combat_move");
    expect(v.game.cpuSummary).toBeNull();
  });

  it("stays shut when the setting is off", () => {
    send({ kind: "newGame", seed: 3, controllers, toggles: { research: false } }); send({ kind: "setWatch3d", on: false });
    send({ kind: "setCpuSummary", on: false });
    expect(endTurn().game.cpuSummary).toBeNull();
  });

  it("online: the server's CPU turns come with the answer that ends my turn", () => {
    const seats = (mine: PowerId[]) => POWERS.map((p) => ({ power: p, kind: mine.includes(p) ? "human" : "bot", userName: mine.includes(p) ? "Me" : null, cpuFill: !mine.includes(p) }));
    const viewOf = (state: GameState, version: number) => ({ id: "g-cpu", name: "CPU war", status: "active", version, winner: null, deadline: null, mine: ["J"], canUndo: false, config: { turnHours: 24 }, seats: seats(["J"]), state });
    let s = newGame(3, { research: false });
    let v = send({ kind: "serverView", view: viewOf(s, 1) });
    expect(v.game.cpuSummary).toBeNull();
    s = botTurn(s); // my turn, played
    for (const _ of POWERS.slice(1)) s = botTurn(s); // the server's CPUs, at once
    expect(s.active).toBe("J");
    v = send({ kind: "serverView", view: viewOf(s, 2) });
    expect(v.game.online.holdsTurn).toBe(true);
    const shown = v.game.cpuSummary.turns.map((t: any) => t.power);
    expect(shown.length).toBeGreaterThanOrEqual(3);
    expect(shown).not.toContain("J");
    expect(v.game.map.arrows.length).toBeGreaterThan(0);
  });
});
