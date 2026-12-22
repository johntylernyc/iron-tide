// The 0.4.2 release-candidate verification audit (#270, John's rulings 13-16 of 2026-12-22): one behaviour test per
// fix, each named with its rule ID (the drift check in packages/rulebook counts an ID only when a test title names it).
import { describe, expect, it } from "vitest";
import {
  newGame, apply, def, facilityMap, moveTargets, canMoveNow, whyCantMove, supportEndAir, supportEndBlock, deckMatch, facilityBlock,
  canLand, carrierCap, retreatOptions, retreatFor, retreatBlock, knownTech, neutralOddsNote, transportSailBlock, battleSides, unitsAt, isSea,
} from "./index";
import { RULE_NUMBERS as N } from "./ruleConstants";
import type { Action, GameState, PowerId, Phase, Unit, UnitType } from "./types";

let seq = 0;
function put(s: GameState, type: UnitType, owner: PowerId | "N", loc: string, extra: Partial<Unit> = {}): Unit {
  const m = def(type).move;
  const u: Unit = { id: `v${++seq}`, type, owner, loc, dmg: 0, moves: m, m0: m, from: loc, ...extra };
  s.units.push(u);
  return u;
}
function at(s: GameState, p: PowerId, phase: Phase): GameState {
  s.active = p; s.phase = phase;
  s.heldHubs = Object.keys(facilityMap(s)).filter((id) => s.owners[id] === p);
  s.takenThisTurn = []; s.gainedThisTurn = []; s.neutralPaid = []; s.battles = {};
  return s;
}
const empty = (seed = 1) => { const s = newGame(seed, { research: false }); s.units = []; return s; };
const go = (s: GameState, ...as: Action[]) => as.reduce((g, a) => apply(g, a), s);
const U = (s: GameState, id: string) => s.units.find((u) => u.id === id);

describe("R042-16 one carrier, two promises (ruling 13)", () => {
  /** The audit's probe: a Japanese carrier in the East China Sea, its fighters (1 move left) on its deck, and lone US
   *  transports in the Philippine Sea and the Yellow Sea, each 1 step from the carrier and from no Japanese land. */
  const probe = () => {
    const s = at(empty(), "J", "combat_move");
    const cv = put(s, "carrier", "J", "e_china");
    const f1 = put(s, "fighter", "J", "e_china", { loadedOn: cv.id, moves: 1 });
    const f2 = put(s, "fighter", "J", "e_china", { loadedOn: cv.id, moves: 1 });
    put(s, "transport", "A", "nw_pac"); put(s, "transport", "A", "yellow_sea");
    return { s, cv, f1, f2 };
  };

  it("R042-16 a fighter can't count on a carrier already promised to another fighter in a different sea zone", () => {
    const { s, f1, f2 } = probe();
    // either attack alone is fine: the carrier can catch the fighter wherever it fights
    expect(moveTargets(s, f2).has("yellow_sea")).toBe(true);
    expect(moveTargets(s, f1).has("nw_pac")).toBe(true);
    const g = apply(s, { type: "move", unitIds: [f1.id], to: "nw_pac" });
    // the carrier is now promised to the Philippine Sea, so the Yellow Sea attack has no landing
    expect(moveTargets(g, U(g, f2.id)!).has("yellow_sea")).toBe(false);
    expect(() => apply(g, { type: "move", unitIds: [f2.id], to: "yellow_sea" })).toThrow(/promised to another fighter/);
    // the second fighter may still join the first: one zone, and the Japanese deck takes 3
    expect(moveTargets(g, U(g, f2.id)!).has("nw_pac")).toBe(true);
    expect(() => apply(g, { type: "move", unitIds: [f2.id], to: "nw_pac" })).not.toThrow();
  });

  it("R042-16 deck space is reserved too: a carrier takes no more promised fighters than its slots (2, or 3 for Japan)", () => {
    const s = at(empty(), "A", "noncombat");
    const us = put(s, "carrier", "A", "hawaii"), jp = put(s, "carrier", "J", "japan_sea");
    const need = (c: Unit) => ({ id: `n${++seq}`, opts: [{ c: c.id, z: "midway" }] });
    expect(deckMatch(s, [need(us), need(us), need(us)])).toBe(carrierCap(s, us));
    expect(deckMatch(s, [need(jp), need(jp), need(jp), need(jp)])).toBe(N.japanCarrierCapacity);
    // one carrier, two zones: only one of the two can be caught
    expect(deckMatch(s, [{ id: "a", opts: [{ c: us.id, z: "midway" }] }, { id: "b", opts: [{ c: us.id, z: "wake" }] }])).toBe(1);
    // a fighter riding the deck goes wherever the carrier goes
    expect(deckMatch(s, [{ id: "a", opts: [{ c: us.id, z: "*" }] }, { id: "b", opts: [{ c: us.id, z: "wake" }] }])).toBe(2);
  });

  it("R042-16 a game already stuck may end support moves once no carrier move can catch another fighter; the rest are lost, with a warning", () => {
    let s = at(empty(), "J", "noncombat");
    const cv = put(s, "carrier", "J", "e_china");
    const f1 = put(s, "fighter", "J", "nw_pac", { moves: 0 }), f2 = put(s, "fighter", "J", "yellow_sea", { moves: 0 });
    let air = supportEndAir(s);
    expect(air.mustCatch).toHaveLength(1); // the one carrier can catch one of them (the deck plan the move check uses)
    expect(air.catchable).toBe(1);
    expect(air.lost).toHaveLength(1);
    expect(supportEndBlock(s)).toMatch(/A fighter waits for a carrier: catch the fighter in .* with the carrier in East China Sea\. A carrier must sail there before support moves end\. No carrier can reach one more fighter at sea/);
    expect(() => apply(s, { type: "endPhase" })).toThrow(/must sail there before support moves end/);
    // the one carrier move that catches a fighter is allowed, though it strands the other
    s = apply(s, { type: "move", unitIds: [cv.id], to: "nw_pac" });
    expect(U(s, f1.id)!.loadedOn).toBe(cv.id);
    air = supportEndAir(s);
    expect(air.mustCatch).toEqual([]);
    expect(air.lost.map((u) => u.id)).toEqual([f2.id]); // the warning the panels show before "lose 1 aircraft"
    expect(supportEndBlock(s)).toBeNull();
    s = apply(s, { type: "endPhase" });
    expect(U(s, f2.id)).toBeUndefined();
    expect(U(s, f1.id)).toBeDefined();
  });

  it("R042-16 flying ahead in support moves: not to a carrier promised to a fighter waiting in another zone", () => {
    const s = at(empty(), "J", "noncombat");
    put(s, "carrier", "J", "e_china");
    put(s, "fighter", "J", "nw_pac", { moves: 0 });
    const f = put(s, "fighter", "J", "rising_isles", { moves: 1 });
    // the Yellow Sea is 1 step away and the carrier could reach it, but it must catch the fighter in the Philippine Sea
    expect(moveTargets(s, f).has("yellow_sea")).toBe(false);
    expect(whyCantMove(s, f, "yellow_sea")).toMatch(/promised to another fighter/);
    expect(() => apply(s, { type: "move", unitIds: [f.id], to: "yellow_sea" })).toThrow(/promised to another fighter/);
  });
});

describe("R042-16 a carrier in a battle zone can't sail in support moves", () => {
  /** A Japanese carrier (1 move) in the Celebes Sea, in a quiet stand-off with a US submarine; a Japanese fighter in the
   *  Tasman Sea (2 moves) that can attack a lone transport in the Coral Sea and land on that carrier in the Arafura Sea. */
  const scene = () => {
    const s = at(empty(), "J", "combat_move");
    const cv = put(s, "carrier", "J", "celebes", { moves: 1 });
    put(s, "submarine", "A", "celebes");
    put(s, "transport", "A", "coral");
    const dd = put(s, "destroyer", "J", "java_sea");
    return { s, cv, dd, fighter: (g: GameState) => put(g, "fighter", "J", "tasman", { moves: 2 }) };
  };
  it("R042-15 R042-16 a move that starts a battle in the carrier's zone breaks a landing that counted on it, and is refused", () => {
    const { s, dd, fighter } = scene();
    const f = fighter(s);
    expect(moveTargets(s, f).has("coral")).toBe(true);
    const g = apply(s, { type: "move", unitIds: [f.id], to: "coral" });
    // the destroyer attacking the submarine would make the carrier fight, so it couldn't sail to catch the fighter
    expect(() => apply(g, { type: "move", unitIds: [dd.id], to: "celebes" })).toThrow(/counts on that carrier/);
  });
  it("R042-15 R042-16 once the carrier's zone holds a battle, a fighter can't count on that carrier sailing to it", () => {
    const { s, dd, fighter } = scene();
    const g = apply(s, { type: "move", unitIds: [dd.id], to: "celebes" });
    const f = fighter(g);
    expect(moveTargets(g, f).has("coral")).toBe(false);
    expect(() => apply(g, { type: "move", unitIds: [f.id], to: "coral" })).toThrow(/land afterwards/);
  });
});

describe("RULE-ATTACK-MOVES transports sail only to a coast their troops can land on", () => {
  it("RULE-ATTACK-MOVES RULE-CONTESTED-LANDING a loaded transport can't sail into enemy ships with no landing coast there", () => {
    const s = at(empty(), "J", "combat_move");
    const t = put(s, "transport", "J", "japan_sea");
    put(s, "infantry", "J", "japan_sea", { loadedOn: t.id, moves: 0 });
    put(s, "destroyer", "A", "yellow_sea"); // the Yellow Sea's coasts are all Japanese
    put(s, "destroyer", "A", "e_china"); // the East China Sea borders the Philippines (US): a contested landing
    expect(transportSailBlock(s, t, "yellow_sea")).toMatch(/coast its troops can land on/);
    expect(moveTargets(s, t).has("yellow_sea")).toBe(false);
    expect(() => apply(s, { type: "move", unitIds: [t.id], to: "yellow_sea" })).toThrow(/coast its troops can land on/);
    expect(transportSailBlock(s, t, "e_china")).toBeNull();
  });
});

describe("RULE-RETREAT", () => {
  it("RULE-RETREAT a land army falls back together, to the one place most of it came from", () => {
    for (let seed = 1; seed < 60; seed++) {
      let s = at(empty(seed), "G", "combat_move");
      const a = [put(s, "infantry", "G", "vistula"), put(s, "infantry", "G", "vistula"), put(s, "artillery", "G", "danube")];
      for (let i = 0; i < 8; i++) put(s, "infantry", "R", "black_earth");
      s = go(s, { type: "move", unitIds: [a[0]!.id, a[1]!.id], to: "black_earth" }, { type: "move", unitIds: [a[2]!.id], to: "black_earth" }, { type: "endPhase" });
      s = apply(s, { type: "fight", loc: "black_earth", mode: "round" });
      const alive = a.map((u) => U(s, u.id)).filter((u): u is Unit => !!u);
      if (s.battles.black_earth?.done || alive.length < 2 || !alive.some((u) => u.from === "danube")) continue;
      expect(retreatOptions(s, "black_earth")).toContain("vistula");
      expect(retreatBlock(s, "black_earth")).toBeNull();
      s = apply(s, { type: "retreat", loc: "black_earth" });
      expect(new Set(alive.map((u) => U(s, u.id)!.loc))).toEqual(new Set(["vistula"])); // the artillery from Danube too
      return;
    }
    throw new Error("no seed left a mixed army in an ongoing battle");
  });
  it("RULE-RETREAT the engine says why a retreat isn't possible", () => {
    const s = at(empty(), "G", "combat");
    const inf = put(s, "infantry", "G", "black_earth", { from: "baltic", unloaded: true, moves: 0 });
    put(s, "infantry", "R", "black_earth");
    s.battles.black_earth = { round: 0, done: false };
    expect(retreatBlock(s, "black_earth")).toMatch(/at least one round/);
    s.battles.black_earth.round = 1;
    expect(retreatBlock(s, "black_earth")).toMatch(/landed from ships/);
    expect(() => apply(s, { type: "retreat", loc: "black_earth" })).toThrow();
    // a fighter with no safe landing in reach blocks the retreat, and the reason names it
    inf.unloaded = false; inf.from = "vistula";
    put(s, "fighter", "G", "black_earth", { from: "rhineland", moves: 0 });
    expect(retreatBlock(s, "black_earth")).toMatch(/fighter has no safe landing/);
  });
  it("RULE-RETREAT RULE-CANALS a fleet falls back through a canal its team controls", () => {
    for (let seed = 1; seed < 60; seed++) {
      let s = at(empty(seed), "A", "combat_move");
      const dd = put(s, "destroyer", "A", "caribbean_sea");
      for (let i = 0; i < 3; i++) put(s, "transport", "J", "pan_pac");
      s = go(s, { type: "move", unitIds: [dd.id], to: "pan_pac" }, { type: "endPhase" }, { type: "fight", loc: "pan_pac", mode: "round" });
      if (!U(s, dd.id) || s.battles.pan_pac?.done) continue;
      // the Panama Canal is the only way back to the Caribbean
      expect(retreatFor(s, U(s, dd.id)!, "pan_pac")).toContain("caribbean_sea");
      expect(retreatOptions(s, "pan_pac")).toContain("caribbean_sea");
      s = apply(s, { type: "retreat", loc: "pan_pac", to: "caribbean_sea" });
      expect(U(s, dd.id)!.loc).toBe("caribbean_sea");
      // the canal is closed to the other side: with Central America lost it is no way out
      const g = structuredClone(s); g.owners.isthmus = "J";
      expect(retreatFor(g, { ...U(g, dd.id)!, loc: "pan_pac" }, "pan_pac")).not.toContain("caribbean_sea");
      return;
    }
    throw new Error("no seed left the destroyer in an ongoing battle");
  });
});

describe("R042-16 a carrier crushed by the ice (ruling 14)", () => {
  it("RULE-ARCTIC-ICE R042-16 the fighters on a crushed carrier, an ally's included, get the rescue move as if it sank", () => {
    let s = at(empty(), "B", "noncombat");
    s.round = N.roundsPerYear; // winter
    const cv = put(s, "carrier", "B", "arctic", { moves: 0 });
    const own = put(s, "fighter", "B", "arctic", { loadedOn: cv.id, moves: 0 });
    const ally = put(s, "fighter", "A", "arctic", { loadedOn: cv.id, moves: 0 });
    s = apply(s, { type: "endPhase" });
    expect(U(s, cv.id)).toBeUndefined(); // crushed
    for (const f of [own, ally]) {
      const u = U(s, f.id)!;
      expect(u).toBeDefined();
      expect(isSea(u.loc)).toBe(false);
      expect(s.owners[u.loc]).toBe("R"); // the nearest safe landing, one space away: Russia's Arctic coast
    }
    // with no landing in reach they crash
    let t = at(empty(), "B", "noncombat");
    t.round = N.roundsPerYear;
    for (const r of ["muscovy", "ural_belt", "siberian_waste", "northlands"]) t.owners[r] = "G";
    const cv2 = put(t, "carrier", "B", "arctic", { moves: 0 });
    const lost = put(t, "fighter", "A", "arctic", { loadedOn: cv2.id, moves: 0 });
    t = apply(t, { type: "endPhase" });
    expect(U(t, lost.id)).toBeUndefined();
  });
});

describe("R042-15 a fighter that fought without moving stays put (ruling 15)", () => {
  it("R042-15 a deck fighter in a zone its side attacked sits out the support moves", () => {
    for (let seed = 1; seed < 60; seed++) {
      let s = at(empty(seed), "J", "combat_move");
      const cv = put(s, "carrier", "J", "e_china");
      const f = put(s, "fighter", "J", "e_china", { loadedOn: cv.id });
      put(s, "submarine", "A", "e_china");
      const dd = put(s, "destroyer", "J", "japan_sea");
      s = go(s, { type: "move", unitIds: [dd.id], to: "e_china" }, { type: "endPhase" }, { type: "fight", loc: "e_china", mode: "all" });
      if (!U(s, cv.id) || !U(s, f.id) || unitsAt(s, "e_china").some((u) => u.owner === "A")) continue;
      s = apply(s, { type: "endPhase" });
      expect(s.phase).toBe("noncombat");
      const u = U(s, f.id)!;
      expect(u.fought).toBe(true);
      expect(u.attackMoved).toBeFalsy();
      expect(canMoveNow(s, u)).toBe(false);
      expect(whyCantMove(s, u, "rising_isles")).toMatch(/took part in a battle and already sits on a safe landing/);
      return;
    }
    throw new Error("no seed won the sea battle with the carrier afloat");
  });
});

describe("RULE-BOMBING-RAID declared in attack moves only (ruling 16)", () => {
  it("RULE-BOMBING-RAID the combat-phase raid action is refused", () => {
    const s = at(empty(), "G", "combat");
    const b = put(s, "bomber", "G", "brit_isles", { from: "rhineland", moves: 0 });
    put(s, "infantry", "B", "brit_isles");
    expect(() => apply(s, { type: "raid", unitId: b.id })).toThrow(/declared in the attack moves/);
    expect(battleSides(s, "brit_isles").atk.map((u) => u.id)).toEqual([b.id]); // it fights the battle it flew into
  });
});

describe("R042-02 facilities need land held since the turn began", () => {
  it("R042-02 R042-14 land handed back when a capital is retaken can't take a facility that turn, though aircraft may land there", () => {
    let s = at(empty(), "R", "combat_move");
    s.owners.muscovy = "G"; s.owners.black_earth = "B"; // Moscow lost; Ukraine liberated and held by the UK
    const inf = put(s, "infantry", "R", "volga");
    s = apply(s, { type: "move", unitIds: [inf.id], to: "muscovy" });
    expect(s.owners.muscovy).toBe("R");
    expect(s.owners.black_earth).toBe("R"); // handed back with the capital (R042-14)
    expect(s.takenThisTurn).not.toContain("black_earth");
    expect(s.gainedThisTurn).toContain("black_earth");
    s = go(s, { type: "endPhase" }, { type: "endPhase" }, { type: "endPhase" });
    expect(s.phase).toBe("deploy");
    expect(facilityBlock(s, "black_earth", "R")).toMatch(/Gained this turn/);
    expect(facilityBlock(s, "muscovy", "R")).toMatch(/Gained this turn/);
    expect(canLand(s, put(s, "fighter", "R", "volga"), "black_earth")).toBe(true); // not a capture: a safe landing
  });
});

describe("RULE-TECH-HEAVY-TANKS revealed only when the armour raises the hit number", () => {
  it("RULE-TECH-HEAVY-TANKS RULE-POWER-GERMANY not in Blitzkrieg's first round, where it changes nothing; from the next round on", () => {
    for (let seed = 1; seed < 80; seed++) {
      let s = at(empty(seed), "G", "combat_move");
      s.tech.G = ["heavy_tanks"];
      const tk = put(s, "tank", "G", "rhineland");
      for (let i = 0; i < 4; i++) put(s, "infantry", "B", "gaulmark");
      s.owners.gaulmark = "B";
      s = go(s, { type: "move", unitIds: [tk.id], to: "gaulmark" }, { type: "endPhase" }, { type: "fight", loc: "gaulmark", mode: "round" });
      expect(knownTech(s, "G", "B").known).toEqual([]); // Blitzkrieg's first round: 7 either way, still secret
      if (!U(s, tk.id) || s.battles.gaulmark?.done) continue;
      s = apply(s, { type: "fight", loc: "gaulmark", mode: "round" });
      expect(knownTech(s, "G", "B").known).toEqual(["heavy_tanks"]);
      return;
    }
    throw new Error("no seed kept the tank in the battle for a second round");
  });
  it("RULE-TECH-HEAVY-TANKS a tank with no Blitzkrieg reveals it in its first round", () => {
    let s = at(empty(), "J", "combat_move");
    s.tech.J = ["heavy_tanks"];
    const tk = put(s, "tank", "J", "manchu_steppe");
    put(s, "infantry", "R", "kamchatka");
    s = go(s, { type: "move", unitIds: [tk.id], to: "kamchatka" }, { type: "endPhase" }, { type: "fight", loc: "kamchatka", mode: "round" });
    expect(knownTech(s, "J", "R").known).toEqual(["heavy_tanks"]);
  });
});

describe("R042-04 the forecast's neutral warning", () => {
  it("R042-04 warns about a neutral neighbour only when the attacker could still reach it this turn", () => {
    const s = at(empty(), "G", "combat_move");
    s.credits.G = 20;
    put(s, "infantry", "N", "anatolian_plateau"); put(s, "infantry", "N", "iranian_plateau");
    put(s, "infantry", "G", "danube"); // reaches Turkey, not Iran
    expect(neutralOddsNote(s, "anatolian_plateau")).toBeNull();
    s.owners.caucasian_spine = "G";
    put(s, "infantry", "G", "caucasian_spine"); // now Iran can be attacked first
    expect(neutralOddsNote(s, "anatolian_plateau")).toMatch(/before Iran/);
  });
});
