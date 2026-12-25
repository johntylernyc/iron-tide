// #297: the battle summary counts land units lost aboard sunk transports, and lists every unit from every round.
import { describe, expect, it } from "vitest";
import { apply, newGame, pendingBattles, RULES, battleLoss, battleProfit, boardRows, summaryRows, roundLoss, def, powerProfit, warTotals } from "./index";
import type { GameState, PowerId, Unit } from "./types";

const put = (s: GameState, type: Unit["type"], owner: PowerId, loc: string, extra: Partial<Unit> = {}): Unit => {
  const u: Unit = { id: `t${s.nextId++}`, type, owner, loc, dmg: 0, moves: 3, from: loc, ...extra };
  s.units.push(u);
  return u;
};
const zone = RULES.seaZones[0]!;

/** Japan attacks a British fleet whose transport carries two infantry and a tank, round by round. */
function fight(seed: number) {
  let s = newGame(seed, { research: false });
  s.units = []; s.active = "J"; s.phase = "combat_move";
  for (const t of ["destroyer", "destroyer", "submarine", "cruiser"] as const) put(s, t, "J", zone, { from: "elsewhere" });
  put(s, "destroyer", "B", zone); put(s, "submarine", "B", zone);
  const tr = put(s, "transport", "B", zone);
  const cargo = [put(s, "infantry", "B", zone, { loadedOn: tr.id }), put(s, "infantry", "B", zone, { loadedOn: tr.id }), put(s, "tank", "B", zone, { loadedOn: tr.id })];
  s = apply(s, { type: "endPhase" } as any);
  let g = 0;
  while (pendingBattles(s).includes(zone) && g++ < 30) s = apply(s, { type: "fight", loc: zone, mode: "round" } as any);
  return { s, tr, cargo };
}

/** A seeded battle that ran at least two rounds, lost a unit in round one and sank the loaded transport. */
function multiRound() {
  for (let seed = 1; seed < 400; seed++) {
    const r = fight(seed);
    const h = r.s.lastReport?.history ?? [];
    const lostFirst = h[0] && roundLoss(h[0]).att.units + roundLoss(h[0]).def.units > 0;
    if (h.length >= 2 && lostFirst && !r.s.units.some((u) => u.id === r.tr.id) && r.s.lastReport?.outcome !== "ongoing") return { ...r, seed };
  }
  throw new Error("no seed gave a multi-round battle");
}

describe("#297 battle summary", () => {
  const { s, tr, cargo } = multiRound();
  const rep = s.lastReport!, h = rep.history!;
  const cargoCost = cargo.reduce((n, u) => n + def(u.type).cost, 0);

  it("records the cargo that went down with the transport, in the round it sank", () => {
    const sunk = h.findIndex((d) => d.defCas.some((c) => c.unitId === tr.id && c.fate === "destroyed"));
    expect(sunk).toBeGreaterThanOrEqual(0);
    expect(h[sunk]!.defCargo?.map((c) => c.unitId).sort()).toEqual(cargo.map((u) => u.id).sort());
    expect(h[sunk]!.defCargo?.every((c) => c.aboard === tr.id && c.fate === "destroyed")).toBe(true);
    for (const u of cargo) expect(s.units.some((x) => x.id === u.id)).toBe(false);
  });

  it("counts the cargo in units, cost, attack and defence lost, and in profit", () => {
    const l = battleLoss(h);
    const ships = h.flatMap((d) => [...d.defCas, ...d.pre.filter((p) => p.side === "attacker").flatMap((p) => p.casualties)]).filter((c) => c.fate === "destroyed");
    expect(l.def.cargo).toBe(3);
    expect(l.def.units).toBe(ships.length + 3);
    expect(l.def.cost).toBe(ships.reduce((n, c) => n + def(c.type).cost, 0) + cargoCost);
    expect(l.def.atk).toBe(ships.reduce((n, c) => n + def(c.type).atk, 0) + 2 * def("infantry").atk + def("tank").atk);
    expect(l.def.def).toBe(ships.reduce((n, c) => n + def(c.type).def_, 0) + 2 * def("infantry").def_ + def("tank").def_);
    const p = battleProfit(h);
    expect(p.att).toBe(l.def.cost - l.att.cost);
    // the running war profit and the war ledger agree with the summary
    expect(powerProfit(s, "J").net).toBe(p.att);
    expect(powerProfit(s, "B").net).toBe(p.def);
    expect(warTotals(s, ["B"]).lostValue).toBe(l.def.cost);
    expect(warTotals(s, ["B"]).lost.infantry).toBe(2);
    const rec = s.warBattles!.at(-1)!;
    expect(rec.defLost).toBe(l.def.cost);
    expect(rec.defValue).toBeGreaterThanOrEqual(rec.defLost);
  });

  it("lists every unit from every round once the battle is over, struck through when lost", () => {
    const att = summaryRows("att", [], h, rep.start), dfn = summaryRows("def", [], h, rep.start);
    for (const u of rep.start!.att) expect(att.some((r) => r.id === u.id)).toBe(true);
    for (const u of rep.start!.def) expect(dfn.some((r) => r.id === u.id)).toBe(true);
    // a unit lost in round one is still on the final board (the last-round board drops it)
    const first = [...h[0]!.attCas, ...h[0]!.defCas].find((c) => c.fate === "destroyed")!;
    const row = [...att, ...dfn].find((r) => r.id === first.unitId)!;
    expect(row).toMatchObject({ fate: "destroyed", lostRound: 1 });
    expect([...boardRows("att", [], h, rep.start), ...boardRows("def", [], h, rep.start)].some((r) => r.id === first.unitId)).toBe(false);
    // cargo sits under its transport, struck through
    const i = dfn.findIndex((r) => r.id === tr.id);
    expect(dfn.slice(i + 1, i + 4).map((r) => r.id).sort()).toEqual(cargo.map((u) => u.id).sort());
    expect(dfn.slice(i + 1, i + 4).every((r) => r.fate === "destroyed" && r.aboard === tr.id)).toBe(true);
    // the rows add up to the totals
    const l = battleLoss(h);
    expect(dfn.filter((r) => r.fate === "destroyed").length).toBe(l.def.units);
    expect(att.filter((r) => r.fate === "destroyed").length).toBe(l.att.units);
    // every die from every round is on some row
    const live = (rs: { need: number }[]) => rs.filter((r) => r.need > 0).length;
    const dice = h.reduce((n, d) => n + live(d.attRolls) + d.pre.filter((p) => p.side === "attacker").reduce((a, p) => a + live(p.rolls), 0), 0);
    expect(att.reduce((n, r) => n + r.rolls.length, 0)).toBe(dice);
  });
});
