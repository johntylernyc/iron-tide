// War lines and the profile analytics (#261), from a whole CPU war played to the end.
import { describe, expect, it } from "vitest";
import { POWERS, botTurn, newGame, type GameState } from "@game/engine";
import { CLOSE_MARGIN, cleanStatLine, statLine, type StatLine } from "./statline";
import { QUALIFY_WARS, aggregate, buildPopulation, percentile, percentiles, profileAnalytics, scoutingReport, wilson } from "./analytics";

function playOut(seed: number): GameState {
  let s = newGame(seed);
  for (let i = 0; i < 400 && !s.winner; i++) s = botTurn(s);
  return s;
}
const war = playOut(7);
const lines = POWERS.map((p) => statLine(war, p));

describe("statLine", () => {
  it("the war finished", () => expect(war.winner).not.toBeNull());
  it("counts every battle once, from each side", () => {
    const n = war.warBattles!.length;
    const atk = lines.reduce((x, l) => x + l.attacks, 0);
    expect(atk).toBe(n);
    for (const l of lines) {
      expect(l.attackWins).toBeLessThanOrEqual(l.attacks);
      expect(l.defenseWins).toBeLessThanOrEqual(l.defenses);
      expect(l.fights.length).toBe(Math.min(300, l.attacks + l.defenses));
      if (l.attacks) expect(l.firstAttack).toBeGreaterThanOrEqual(1);
    }
  });
  it("one income per turn played, and the war's result per side", () => {
    for (const l of lines) {
      expect(l.income.length).toBeGreaterThan(0);
      expect(l.income.length).toBeLessThanOrEqual(war.round);
      expect(l.result).toBe(war.winner === "draw" ? "draw" : war.winner === l.team ? "win" : "loss");
    }
  });
  it("spends by class add up to no more than the credits the ledger says went on units", () => {
    for (const l of lines) {
      const units = war.war?.[l.power]?.units ?? 0;
      expect(l.spend.land + l.spend.air + l.spend.sea).toBeLessThanOrEqual(units + 1);
      expect(l.spend.research).toBe(war.war?.[l.power]?.research ?? 0);
    }
  });
  it("is the same after a JSON round trip, and the server's check keeps it as it is", () => {
    for (const l of lines) {
      const back = JSON.parse(JSON.stringify(l)) as StatLine;
      expect(cleanStatLine(back, l.power)).toEqual(l);
    }
    expect(cleanStatLine({ ...lines[0], attacks: -1 }, lines[0]!.power)).toBeNull();
    expect(cleanStatLine({ ...lines[0], v: 99 }, lines[0]!.power)).toBeNull();
    expect(cleanStatLine(lines[0], lines[1]!.power)).toBeNull();
    expect(cleanStatLine(null, "G")).toBeNull();
  });
  it("close wars are within the margin", () => expect(CLOSE_MARGIN).toBe(0.1));
});

describe("analytics", () => {
  const more = [3, 11].map(playOut);
  const all: StatLine[] = [...lines, ...more.flatMap((g) => POWERS.map((p) => statLine(g, p)))];
  it("rolls up overall, by side and by power", () => {
    const a = aggregate(all);
    expect(a.wars).toBe(all.length);
    expect(a.wins + a.losses + a.draws).toBe(all.length);
    expect(aggregate(all, "Axis").wars + aggregate(all, "Allies").wars).toBe(all.length);
    expect(aggregate(all, "G").wars).toBe(3);
    expect(a.powers.map((p) => p.wars)).toEqual([3, 3, 3, 3, 3]);
    const mix = a.spendMix;
    expect(mix.land + mix.air + mix.sea + mix.research + mix.facilities).toBeCloseTo(1, 2);
    expect(a.incomeCurve.length).toBeGreaterThan(0);
    expect(a.fights.length).toBeGreaterThan(0);
    expect(a.metrics.aggression).toBeGreaterThan(0);
    expect(a.metrics.incomeIndex).toBeNull(); // no baseline given
  });
  it("Income+ is 100 against a baseline of the player's own curve", () => {
    const g = all.filter((l) => l.power === "G");
    const a = aggregate(g, "G", { G: aggregate(g, "G").incomeCurve });
    expect(a.metrics.incomeIndex).toBeGreaterThan(80);
    expect(a.metrics.incomeIndex).toBeLessThan(120);
    expect(a.baselineCurve).not.toBeNull();
  });
  it("has no metrics with no wars", () => {
    const a = aggregate([], "J");
    expect(a.wars).toBe(0);
    expect(a.metrics.winRate).toBeNull();
    expect(a.winLow).toBeNull();
  });
  it("percentiles and the Wilson interval", () => {
    expect(percentile(5, [1, 2, 3, 4])).toBe(100);
    expect(percentile(0, [1, 2, 3, 4])).toBe(0);
    expect(percentile(2, [1, 2, 3, 4])).toBe(38);
    expect(percentile(null, [1])).toBeNull();
    expect(percentile(1, [])).toBeNull();
    const [lo, hi] = wilson(5, 10)!;
    expect(lo).toBeCloseTo(0.237, 2); expect(hi).toBeCloseTo(0.763, 2);
    expect(wilson(0, 0)).toBeNull();
  });
  it("the scouting report names the most extreme metrics", () => {
    const a = { ...aggregate(all, "G"), metrics: { ...aggregate(all, "G").metrics, aggression: 1.9, luck: -3.2 } };
    const pct = { ...percentiles(a, {}), aggression: 94, luck: 12, winRate: 55 };
    expect(scoutingReport(a, pct)).toEqual([
      "Fights early and often: 1.9 attacks a turn, 94th percentile among Germany players.",
      "The dice have been cruel: -3.2 hits per 100 dice, 12th percentile among Germany players.",
    ]);
    expect(scoutingReport(a, {})).toEqual([]);
  });
});

describe("profileAnalytics", () => {
  const games = [7, 3, 11, 5, 9, 13].map(playOut);
  const mine = games.map((g) => ({ line: statLine(g, "G"), source: "online" as const }));
  it("percentiles only once a player qualifies, and Online / All differ by the device wars", () => {
    // three players: this one, and two made of other powers' lines
    const others = [POWERS.slice(0, 2), POWERS.slice(2)].map((ps) => games.flatMap((g) => ps.map((p) => statLine(g, p))));
    const { population, baseline } = buildPopulation([mine.map((x) => x.line), ...others]);
    expect(baseline.G?.length).toBeGreaterThan(0);
    expect(population.G?.winRate?.length).toBe(2); // this player and the one who played Germany
    const pa = profileAnalytics([...mine, { line: statLine(games[0]!, "G"), source: "device" }], population, baseline);
    expect(pa.online.G!.analytics.wars).toBe(6);
    expect(pa.all.G!.analytics.wars).toBe(7);
    expect(pa.online.J).toBeUndefined();
    expect(Object.keys(pa.online.G!.percentiles).length).toBeGreaterThan(0);
    expect(pa.online.G!.analytics.metrics.incomeIndex).not.toBeNull();
    const few = profileAnalytics(mine.slice(0, QUALIFY_WARS - 1), population, baseline);
    expect(few.online.G!.percentiles).toEqual({});
    expect(few.online.G!.report).toEqual([]);
  });
});
