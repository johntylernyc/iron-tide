// The bot's choice of attack loss order: a battleship takes its free first hit up front when the forecast says it saves ships.
import { describe, expect, it } from "vitest";
import { apply, botAction, effectiveLossOrder, facilityMap, newGame, simulateBattle, type Action, type GameState, type PowerId, type UnitType } from "./index";

const speed = (t: UnitType) => ({ tank: 2, fighter: 4, bomber: 6, transport: 2, destroyer: 3, cruiser: 3, battleship: 2, carrier: 2, submarine: 2 } as Record<string, number>)[t] ?? 1;
function board(active: PowerId, phase: GameState["phase"] = "combat_move") {
  const s = newGame(1);
  s.units = []; s.active = active; s.phase = phase;
  s.heldHubs = Object.keys(facilityMap(s)).filter((id) => s.owners[id] === active);
  let n = 0;
  const add = (owner: PowerId, loc: string, type: UnitType, count = 1, extra: Partial<GameState["units"][number]> = {}) => {
    for (let i = 0; i < count; i++) s.units.push({ id: `t${n++}`, type, owner, loc, dmg: 0, moves: speed(type), from: loc, ...extra } as GameState["units"][number]);
    return `t${n - 1}`;
  };
  return { s, add };
}
type Move = Extract<Action, { type: "move" }>;
/** The bot's whole attack-move phase: its moves into `loc`, and the state when it stops. */
function attack(start: GameState, loc: string): { moves: Move[]; s: GameState } {
  let s = start;
  const moves: Move[] = [];
  for (let i = 0; i < 60 && s.phase === "combat_move"; i++) {
    const a = botAction(s);
    if (a.type === "endPhase") break;
    if (a.type === "move" && a.to === loc) moves.push(a);
    s = apply(s, a);
  }
  return { moves, s };
}
/** The types of ours at `loc`, in the order the attack would lose them. */
const dying = (s: GameState, loc: string) => effectiveLossOrder(s, loc).filter((t) => s.units.some((u) => u.owner === s.active && u.loc === loc && u.type === t));
/** Expected loss at `loc` under an order (the default without one), from the same seeds. */
const loss = (s: GameState, loc: string, order?: UnitType[]) => simulateBattle({ ...s, lossOrders: order ? { [loc]: order } : {} }, loc, 200).attLossCost;

describe("bot: loss order at sea", () => {
  it("the battleship takes the first hit when that saves a cruiser, and the forecast bears it out", () => {
    const { s, add } = board("B");
    add("B", "ne_atl", "cruiser", 2); add("B", "ne_atl", "battleship");
    add("G", "n_sea", "destroyer", 2);
    const { moves, s: end } = attack(s, "n_sea");
    expect(moves[0]?.lossOrder?.[0]).toBe("battleship");
    expect(dying(end, "n_sea")).toEqual(["battleship", "cruiser"]);
    expect(loss(end, "n_sea", moves[0]!.lossOrder)).toBeLessThan(loss(end, "n_sea"));
  });
  it("the last destroyer still goes down last against submarines, whichever ship goes first", () => {
    const { s, add } = board("B");
    add("B", "ne_atl", "destroyer"); add("B", "ne_atl", "cruiser", 2); add("B", "ne_atl", "battleship");
    add("G", "n_sea", "submarine", 5);
    const { s: end } = attack(s, "n_sea");
    expect(dying(end, "n_sea")).toEqual(["battleship", "cruiser", "destroyer"]);
  });
  it("a damaged battleship has no free hit to give: the default stands", () => {
    const { s, add } = board("B");
    add("B", "ne_atl", "cruiser", 2); add("B", "ne_atl", "battleship", 1, { dmg: 1 });
    add("G", "n_sea", "destroyer", 2);
    const { moves, s: end } = attack(s, "n_sea");
    expect(moves.length).toBeGreaterThan(0);
    expect(moves.every((m) => !m.lossOrder)).toBe(true);
    expect(dying(end, "n_sea")).toEqual(["cruiser", "battleship"]);
  });
  it("no two-hit ship in the attack: no order is sent", () => {
    const { s, add } = board("B");
    add("B", "ne_atl", "cruiser", 3);
    add("G", "n_sea", "destroyer");
    const { moves } = attack(s, "n_sea");
    expect(moves.length).toBeGreaterThan(0);
    expect(moves.every((m) => !m.lossOrder)).toBe(true);
  });
  it("groups from two zones end up under one order with the battleship first, whichever group sails first", () => {
    for (const bbFirst of [true, false]) {
      const { s, add } = board("B");
      if (bbFirst) add("B", "approaches", "battleship");
      add("B", "ne_atl", "cruiser", 2);
      if (!bbFirst) add("B", "approaches", "battleship");
      add("G", "n_sea", "destroyer", 3);
      const { moves, s: end } = attack(s, "n_sea");
      expect(moves.map((m) => s.units.find((u) => u.id === m.unitIds[0])!.loc)).toEqual(bbFirst ? ["approaches", "ne_atl"] : ["ne_atl", "approaches"]);
      expect(dying(end, "n_sea")).toEqual(["battleship", "cruiser"]);
    }
  });
  it("a later group's order replaces the one before it: the destroyer rule lapses once a second destroyer joins", () => {
    const { s, add } = board("B");
    add("B", "n_sea", "destroyer", 1, { from: "ne_atl", moves: 0 }); add("B", "n_sea", "cruiser", 1, { from: "ne_atl", moves: 0 });
    add("G", "n_sea", "submarine", 2);
    s.lossOrders = { n_sea: ["submarine", "cruiser", "battleship", "destroyer"] };
    add("B", "ne_atl", "destroyer");
    const { moves, s: end } = attack(s, "n_sea");
    expect(moves.length).toBe(1);
    expect(dying(end, "n_sea")).toEqual(["destroyer", "cruiser"]);
  });
  describe("a fighter that needs its deck", () => {
    // mid-ocean, in a zone shared with a submarine and warships: a fighter with no moves left can only land on the carrier it rides
    const fleet = (fighter: "none" | "deck" | "land") => {
      const { s, add } = board("A");
      add("A", "mid_atl", "destroyer"); add("A", "mid_atl", "cruiser", 2);
      const cv = add("A", "sargasso", "carrier");
      if (fighter !== "none") add("A", "sargasso", "fighter", 1, { loadedOn: cv, ...(fighter === "deck" ? { moves: 0 } : {}) });
      add("G", "sargasso", "submarine"); add("G", "sargasso", "destroyer", 2);
      return s;
    };
    const carriers = (s: GameState, order: UnitType[]) => simulateBattle({ ...s, lossOrders: { sargasso: order } }, "sargasso", 400).attSurv.carrier ?? 0;
    it("the carrier isn't put ahead of the last destroyer: the default order comes back", () => {
      const { moves, s: end } = attack(fleet("deck"), "sargasso");
      const chosen = moves.find((m) => m.lossOrder?.at(-1) === "destroyer")?.lossOrder;
      expect(chosen).toBeDefined();
      expect(dying(end, "sargasso")).toEqual(["destroyer", "fighter", "cruiser", "carrier"]);
      expect(carriers(end, effectiveLossOrder(end, "sargasso"))).toBeGreaterThan(carriers(end, chosen!));
    });
    it("without a fighter, or with land in its reach, the last destroyer still goes down last", () => {
      for (const f of ["none", "land"] as const) {
        const { s: end } = attack(fleet(f), "sargasso");
        expect(dying(end, "sargasso")).toContain("carrier");
        expect(dying(end, "sargasso").at(-1)).toBe("destroyer");
      }
    });
    it("against submarines alone, keeping the last destroyer back saves carriers, so that order stays", () => {
      const { s, add } = board("A");
      const early = { from: "mid_atl", moves: 0 };
      add("A", "sargasso", "destroyer", 1, early); add("A", "sargasso", "cruiser", 2, early);
      const cv = add("A", "sargasso", "carrier", 1, early); add("A", "sargasso", "fighter", 2, { ...early, loadedOn: cv });
      add("G", "sargasso", "submarine", 5);
      s.lossOrders = { sargasso: ["submarine", "fighter", "cruiser", "carrier", "battleship", "destroyer"] };
      const { s: end } = attack(s, "sargasso");
      expect(dying(end, "sargasso").at(-1)).toBe("destroyer");
      expect(carriers(end, effectiveLossOrder(end, "sargasso"))).toBeGreaterThan(carriers(end, ["destroyer", "fighter", "cruiser", "carrier"]));
    });
    it("a fighter that comes to count on the deck after the order was chosen brings the default back too", () => {
      const { s, add } = board("A");
      for (const t of ["cruiser", "cruiser", "destroyer", "carrier"] as UnitType[]) add("A", "sargasso", t, 1, { from: "mid_atl", moves: 0 });
      add("G", "sargasso", "submarine"); add("G", "sargasso", "destroyer", 2);
      s.lossOrders = { sargasso: ["submarine", "cruiser", "carrier", "battleship", "destroyer"] };
      expect(dying(attack(s, "sargasso").s, "sargasso").at(-1)).toBe("destroyer");
      add("A", "azores", "fighter", 1, { from: "mid_atl", moves: 1 }); // a step from the deck, and from nowhere else
      expect(dying(attack(s, "sargasso").s, "sargasso").at(-1)).toBe("carrier");
    });
    it("a battleship taking the first hit shields the carrier, so that order stays", () => {
      const { s, add } = board("A");
      add("A", "mid_atl", "cruiser", 2); add("A", "mid_atl", "battleship");
      const cv = add("A", "sargasso", "carrier"); add("A", "sargasso", "fighter", 1, { loadedOn: cv, moves: 0 });
      add("G", "sargasso", "destroyer", 2);
      const { s: end } = attack(s, "sargasso");
      const order = dying(end, "sargasso");
      expect(order[0]).toBe("battleship");
      expect(order.at(-1)).toBe("carrier");
      expect(carriers(end, effectiveLossOrder(end, "sargasso"))).toBeGreaterThanOrEqual(carriers(end, ["fighter", "cruiser", "carrier", "battleship"]));
    });
  });
  it("is a pure function of the state: asked twice, the same order", () => {
    const { s, add } = board("B");
    add("B", "ne_atl", "cruiser", 2); add("B", "ne_atl", "battleship");
    add("G", "n_sea", "destroyer", 2); add("G", "n_sea", "submarine");
    const before = structuredClone(s);
    expect(botAction(s)).toEqual(botAction(structuredClone(s)));
    expect(s).toEqual(before);
  });
});
