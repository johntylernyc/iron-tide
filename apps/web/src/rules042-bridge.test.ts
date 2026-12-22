// The 0.4.2 rules as the iOS and Android apps see them through the bridge (the web panel uses the same engine queries).
import { describe, expect, it } from "vitest";
import { def, facilityMap, newGame, seasonOf, type GameState, type Phase, type PowerId, type Unit, type UnitType } from "@game/engine";
import { dispatch } from "../../../packages/bridge/src/bridge";

const send = (e: object) => JSON.parse(dispatch(JSON.stringify(e)));
const humans = Object.fromEntries(["J", "B", "G", "A", "R"].map((p) => [p, "human"]));
let seq = 0;
function put(s: GameState, type: UnitType, owner: PowerId, loc: string, extra: Partial<Unit> = {}): Unit {
  const m = def(type).move;
  const u: Unit = { id: `b${++seq}`, type, owner, loc, dmg: 0, moves: m, m0: m, from: loc, ...extra };
  s.units.push(u);
  return u;
}
function at(p: PowerId, phase: Phase, edit: (s: GameState) => void = () => {}) {
  const s = newGame(5, { research: false });
  s.active = p; s.phase = phase;
  s.heldHubs = Object.keys(facilityMap(s)).filter((id) => s.owners[id] === p);
  s.takenThisTurn = []; s.neutralPaid = []; s.battles = {};
  edit(s);
  send({ kind: "quit" });
  return send({ kind: "load", data: JSON.stringify({ rev: 4, warId: "r042", game: s, controllers: humans }) });
}

describe("0.4.2 rules through the bridge", () => {
  it("R042-03: no 'end anyway' while a bought unit can still be placed; the engine says what and where", () => {
    at("B", "deploy", (s) => { s.reserve.B = ["infantry"]; });
    const v = send({ kind: "endPhase" });
    expect(v.toast).toMatch(/^Place every unit that can still be deployed first: infantry \(at .*United Kingdom/);
    expect(v.game.panel.advanceAsk ?? null).toBeNull();
    expect(v.game.header.phase).toBe("deploy");
  });
  it("R042-03: units with nowhere to go ask before they are forfeit", () => {
    at("B", "deploy", (s) => { s.reserve.B = ["infantry"]; s.heldHubs = []; });
    const v = send({ kind: "endPhase" });
    expect(v.game.panel.advanceAsk).toMatchObject({ title: "End turn and forfeit units?", confirm: "End turn, forfeit them" });
  });
  it("R042-15/17: units that fought aren't movable in the support moves; Select all takes the aircraft and deck fighters", () => {
    at("G", "noncombat", (s) => {
      s.units = s.units.filter((u) => u.loc !== "baltic");
      put(s, "infantry", "G", "baltic_coast", { fought: true });
      put(s, "fighter", "G", "baltic_coast", { fought: true });
      const cv = put(s, "carrier", "G", "baltic");
      put(s, "fighter", "G", "baltic", { loadedOn: cv.id });
    });
    let v = send({ kind: "tap", loc: "baltic_coast" });
    const rows = v.game.panel.location.rows as { type: string; movable: boolean; detail: string; mine: boolean }[];
    const inf = rows.find((r) => r.mine && r.type === "infantry" && r.detail.includes("fought"))!;
    expect(inf.movable).toBe(false);
    expect(rows.find((r) => r.mine && r.type === "fighter")!.movable).toBe(true);
    v = send({ kind: "selectAll" });
    expect(v.game.panel.location.picked).toBe(1); // only the fighter: the infantry fought
    send({ kind: "clearPick" });
    v = send({ kind: "tap", loc: "baltic" });
    expect((v.game.panel.location.rows as { type: string; movable: boolean }[]).find((r) => r.type === "fighter")!.movable).toBe(true);
    v = send({ kind: "selectAll" });
    expect(v.game.panel.location.picked).toBe(2); // the carrier and its fighter, each moving on its own
  });
  it("R042-05: the territory card shows what a scorched Russian territory really pays", () => {
    at("G", "combat_move", (s) => { s.owners.volga = "G"; });
    const v = send({ kind: "tap", loc: "volga" });
    expect(v.game.panel.location.subtitle).toMatch(/income \d+ \(scorched: half of \d+\)/);
  });
  it("RULE-SEASONS: the header warns the round before the Arctic freezes", () => {
    const r = [1, 2, 3, 4, 5, 6, 7, 8].find((n) => !seasonOf(n).winter && seasonOf(n + 1).winter)!;
    const h = at("J", "purchase", (s) => { s.round = r; }).game.header;
    expect(h).toMatchObject({ iceSoon: true, phase: "purchase", phaseLabel: "Purchase" });
    expect(at("J", "purchase", (s) => { s.round = r + 1; }).game.header.iceSoon).toBe(false);
  });
  it("warns only about the power's own aircraft left at sea: an ally's fighter lands on its own turn", () => {
    at("B", "noncombat", (s) => { s.units = s.units.filter((u) => u.loc !== "n_sea"); put(s, "fighter", "A", "n_sea"); put(s, "fighter", "B", "n_sea"); });
    const v = send({ kind: "state" });
    expect(v.game.panel.unlanded).toEqual([{ loc: "n_sea", text: expect.stringMatching(/^Fighter at /) }]);
  });
});
