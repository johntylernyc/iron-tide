// #308: support moves could softlock. The deck plan (supportEndAir) said a carrier must sail to catch a fighter, so the
// phase couldn't end, while the move check refused that same carrier move: a carrier arriving in a zone boarded the
// waiting fighters in unit order, so a fighter that could still fly to land took the slot the deck-bound one counted on.
import { describe, expect, it } from "vitest";
import { newGame, apply, botStep, def, facilityMap, moveTargets, supportEndAir, supportEndBlock, isSea } from "./index";
import type { Action, BotStyle, GameState, Phase, PowerId, Unit, UnitType } from "./index";

let seq = 0;
function put(s: GameState, type: UnitType, owner: PowerId, loc: string, extra: Partial<Unit> = {}): Unit {
  const m = def(type).move;
  const u: Unit = { id: `w${++seq}`, type, owner, loc, dmg: 0, moves: m, m0: m, from: loc, ...extra };
  s.units.push(u);
  return u;
}
function at(s: GameState, p: PowerId, phase: Phase): GameState {
  s.active = p; s.phase = phase;
  s.heldHubs = Object.keys(facilityMap(s)).filter((id) => s.owners[id] === p);
  s.takenThisTurn = []; s.gainedThisTurn = []; s.neutralPaid = []; s.battles = {};
  return s;
}
const empty = () => { const s = newGame(1, { research: false }); s.units = []; return s; };
const U = (s: GameState, id: string) => s.units.find((u) => u.id === id);
const accepts = (s: GameState, a: Action) => { try { apply(s, a); return null; } catch (e) { return (e as Error).message; } };

/** Whenever the deck plan holds support moves open, each carrier move it asks for is one the engine takes. */
function blockIsLegal(s: GameState): string[] {
  if (s.phase !== "noncombat" || !supportEndBlock(s)) return [];
  const air = supportEndAir(s), bad: string[] = [];
  for (const m of air.catchMoves) {
    const why = accepts(s, { type: "move", unitIds: [m.carrier.id], to: m.zone });
    if (why) bad.push(`${m.carrier.id}@${m.carrier.loc} -> ${m.zone}: ${why}`);
  }
  // and the block always leaves a way forward: a catch move, or a fighter flying to a carrier already there
  const forward = air.catchMoves.length > 0 || air.mustCatch.some((x) => x.carriers.some((c) => c.loc !== x.unit.loc && !accepts(s, { type: "move", unitIds: [x.unit.id], to: c.loc })));
  if (!forward) bad.push(`round ${s.round} ${s.active}: support moves held open with no legal catch`);
  return bad;
}

describe("R042-16 the deck plan and the move check agree (#308)", () => {
  /** Seed 141's position: a US carrier in Pacific Coast already carrying a spent fighter, and three fighters waiting in
   *  Northeast Pacific: two with 2 moves (land in reach) listed first, and one with 1 move that only the deck can save. */
  const probe = () => {
    const s = at(empty(), "A", "noncombat");
    const cv = put(s, "carrier", "A", "pac_coast");
    const aboard = put(s, "fighter", "A", "pac_coast", { loadedOn: cv.id, moves: 0 });
    const f1 = put(s, "fighter", "A", "pac_n1", { moves: 2 }), f2 = put(s, "fighter", "A", "pac_n1", { moves: 2 });
    const last = put(s, "fighter", "A", "pac_n1", { moves: 1 });
    return { s, cv, aboard, f1, f2, last };
  };

  it("R042-16 the catch the deck plan demands is accepted, and the deck goes to the fighter with no other landing", () => {
    const { s, cv, aboard, f1, f2, last } = probe();
    const air = supportEndAir(s);
    expect(air.mustCatch.map((x) => x.unit.id)).toEqual([last.id]);
    expect(air.catchMoves.map((m) => [m.carrier.id, m.zone])).toEqual([[cv.id, "pac_n1"]]);
    expect(() => apply(s, { type: "endPhase" })).toThrow(/must sail there before support moves end/);
    expect(blockIsLegal(s)).toEqual([]);
    const g = apply(s, { type: "move", unitIds: [cv.id], to: "pac_n1" });
    expect(U(g, aboard.id)!.loadedOn).toBe(cv.id);
    expect(U(g, last.id)!.loadedOn).toBe(cv.id); // not the fighters that can still fly to land
    expect(U(g, f1.id)!.loadedOn).toBeUndefined();
    expect(U(g, f2.id)!.loadedOn).toBeUndefined();
    expect(supportEndAir(g).mustCatch).toEqual([]);
  });

  it("R042-16 a fighter with land in reach isn't offered the deck slot a waiting fighter counts on (seed 252)", () => {
    const s = at(empty(), "A", "noncombat");
    const cv = put(s, "carrier", "A", "pac_coast");
    put(s, "fighter", "A", "pac_coast", { loadedOn: cv.id, moves: 0 });
    put(s, "fighter", "A", "pac_n1", { moves: 1 }); // needs the carrier to sail to it
    const f = put(s, "fighter", "A", "pac_n1", { moves: 2 }); // could fly to land, or onto the carrier's last slot
    for (const to of moveTargets(s, f).keys()) expect(accepts(s, { type: "move", unitIds: [f.id], to }), to).toBeNull();
    expect(moveTargets(s, f).has("pac_coast")).toBe(false);
    expect(blockIsLegal(s)).toEqual([]);
  });
});

/** The balance harness's per-seed bot styles (packages/balance/src/game.ts styleFor). */
function styleFor(seed: number, side: number): BotStyle {
  let x = (Math.imul(seed ^ (side * 0x9e3779b9), 2654435761) >>> 0) || 1;
  const pick = <T,>(a: T[]): T => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return a[x % a.length]!; };
  return { aggression: pick([0.95, 1.05, 1.2]), naval: pick([0.7, 1, 1.3]), air: pick([0.7, 1, 1.3]), armor: pick([0.8, 1, 1.25]) };
}

describe("RULE-SUPPORT-MOVES a CPU seat never freezes in support moves (#308)", () => {
  it("R042-16 the balance seeds that softlocked (141, 252, 1252) play on to a winner, and every block they meet is legal", () => {
    const bad: string[] = [];
    for (const seed of [141, 252, 1252]) {
      let s = newGame(seed, { research: true });
      const styles = { Axis: styleFor(seed, 1), Allies: styleFor(seed, 2) };
      for (let step = 0; step < 20000 && !s.winner; step++) {
        if (s.phase === "noncombat" && s.units.some((u) => u.type === "fighter" && u.owner === s.active && isSea(u.loc) && !u.loadedOn)) bad.push(...blockIsLegal(s).map((b) => `seed ${seed}: ${b}`));
        const n = botStep(s, ["G", "J"].includes(s.active) ? styles.Axis : styles.Allies);
        if (!n) { bad.push(`seed ${seed}: frozen in round ${s.round}, ${s.active} ${s.phase}`); break; }
        s = n.state;
        s.log = []; s.diary = []; s.history = [];
      }
      if (!s.winner) bad.push(`seed ${seed}: no winner`);
    }
    expect(bad).toEqual([]);
  }, 180_000);
});
