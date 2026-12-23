// The engine plays the numbers in ruleConstants.ts (#270). Each test names the rule ID it covers, so the drift check
// (packages/rulebook/src/ruletext.test.ts) can see that the rule has an engine test. Only numbers the 0.4.2 change keeps
// are probed here; the R042 items get their tests with the engine change (see ENGINE_TEST_PENDING in ruleIds.ts).
import { describe, expect, it } from "vitest";
import raw from "./data/ironTide.json";
import {
  newGame, RULES, FACILITY_COST, LEND_LEASE_CAP, ICE_AIR_BONUS, SEASONS, seasonOf, blocksPassage, capitalIncome, carrierCap,
  researchCost, unitCost, usMobilisation, lendLeaseStatus, CAPITALS,
} from "./index";
import { MOBILE_FLAK_DICE, RUSSIAN_WINTER_BONUS, flakNeed } from "./combat";
import { RULE_NUMBERS as N, LEND_LEASE_ROUTES } from "./ruleConstants";
import { RULE_IDS, ENGINE_TEST_PENDING } from "./ruleIds";
import type { GameState, PowerId, Unit } from "./types";

const put = (s: GameState, type: Unit["type"], owner: PowerId, loc: string): Unit => {
  const u: Unit = { id: `t${s.nextId++}`, type, owner, loc, dmg: 0, moves: 0, from: loc };
  s.units.push(u);
  return u;
};
const tagNum = (t: string, prefix: string) => Number(RULES.units[t as "carrier"].tags.find((x) => x.startsWith(prefix))!.split(prefix)[1]!.match(/\d+/)![0]);

describe("rule numbers match the engine", () => {
  it("RULE-DICE: a d10, and the ruleset says so", () => {
    expect((raw as { dice: number }).dice).toBe(N.dice);
  });
  it("RULE-UNITS: carrier and transport capacity come from the unit tags", () => {
    expect(tagNum("carrier", "carries_air:")).toBe(2);
    expect(tagNum("transport", "carries_land:")).toBe(2);
  });
  it("RULE-ARTILLERY: artillery support", () => {
    expect(RULES.units.artillery.tags).toContain(`pairs_with_infantry:+${N.artillerySupport}atk`);
  });
  it("RULE-AA-GUN and RULE-MOBILE-AA: hit numbers and dice", () => {
    const s = newGame(1, {});
    expect(flakNeed(s, put(s, "aa_gun", "G", "rhineland"))).toBe(N.aaGunHitOn);
    expect(flakNeed(s, put(s, "mobile_aa_gun", "G", "rhineland"))).toBe(N.mobileAaHitOn);
    expect(MOBILE_FLAK_DICE).toBe(N.mobileAaMaxDice);
  });
  it("RULE-CARRIER and RULE-POWER-JAPAN: carrier capacity", () => {
    const s = newGame(1, {});
    expect(carrierCap(s, put(s, "carrier", "A", "hawaii"))).toBe(tagNum("carrier", "carries_air:"));
    expect(carrierCap(s, put(s, "carrier", "J", "hawaii"))).toBe(N.japanCarrierCapacity);
  });
  it("RULE-SEA-PASSAGE: the submarine count that blocks passage", () => {
    const s = newGame(1, {}); s.units = [];
    for (let i = 0; i < N.seaPassageSubBlock - 1; i++) put(s, "submarine", "J", "hawaii");
    expect(blocksPassage(s, "hawaii", "Allies")).toBe(false);
    put(s, "submarine", "J", "hawaii");
    expect(blocksPassage(s, "hawaii", "Allies")).toBe(true);
  });
  it("RULE-FACILITIES: facility cost", () => {
    expect(FACILITY_COST).toBe(N.facilityCost);
  });
  it("RULE-POWER-UK: imperial shipping transport cost", () => {
    const s = newGame(1, {});
    expect(unitCost(s, "B", "transport")).toBe(N.ukTransportCost);
    expect(unitCost(s, "A", "transport")).toBe(RULES.units.transport.cost);
  });
  it("RULE-POWER-US and RULE-RESEARCH: mobilisation ramp and research cost", () => {
    const s = newGame(1, {});
    s.round = N.usMobilisationStartRound - 1; expect(usMobilisation(s)).toBe(0);
    s.round = N.usMobilisationStartRound; expect(usMobilisation(s)).toBe(N.usMobilisationPerRound);
    s.round = 99; expect(usMobilisation(s)).toBe(N.usMobilisationCap);
    expect(researchCost(s, "A")).toBe(N.researchCostUS);
    expect(researchCost(s, "G")).toBe(N.researchCost);
  });
  it("RULE-LEND-LEASE: the cap and the routes", () => {
    expect(LEND_LEASE_CAP).toBe(N.lendLeaseCap);
    const s = newGame(1, {});
    expect(lendLeaseStatus(s).routes.map((r) => [r.id, r.name, r.to])).toEqual(LEND_LEASE_ROUTES.map((r) => [r.id, r.name, r.to]));
  });
  it("RULE-RUSSIAN-WINTER and RULE-ARCTIC-ICE: winter bonuses", () => {
    expect(RUSSIAN_WINTER_BONUS).toBe(N.russianWinterBonus);
    expect(ICE_AIR_BONUS).toBe(N.iceAirBonus);
  });
  it("RULE-SEASONS: round 1 is spring of the first year, and the last round of each year is winter", () => {
    expect(SEASONS.length).toBe(N.roundsPerYear);
    expect(seasonOf(1).label).toBe(`Spring ${N.firstYear}`);
    expect(seasonOf(N.roundsPerYear).winter).toBe(true);
    expect(seasonOf(N.roundsPerYear + 1).year).toBe(N.firstYear + 1);
  });
  it("RULE-CAPITALS: income is halved, rounded down, without the capital", () => {
    const s = newGame(1, {});
    s.owners[CAPITALS.B] = "G";
    expect(capitalIncome(s, "B", 9)).toBe(Math.floor(9 / N.capitalLossDivisor));
  });
});

describe("rule IDs", () => {
  it("are unique and well formed, and the pending list names only engine-tested IDs", () => {
    const ids = RULE_IDS.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^(R04\d-\d{2}|RULE-[A-Z0-9]+(-[A-Z0-9]+)*)$/);
    for (const id of ENGINE_TEST_PENDING) expect(RULE_IDS.find((r) => r.id === id)?.test, id).toBe(true);
  });
});
