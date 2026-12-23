// The web profile's play-style panel and charts (#261): what it draws from the shared analytics, and the empty states.
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import fs from "node:fs";
import { POWERS, botTurn, newGame } from "@game/engine";
import { NO_WARS_NOTE, buildPopulation, profileAnalytics, qualifyNote, statLine } from "@game/warbook";
import { PlayStyle } from "./PlayStyle";
import { PercentileBars, metricText, pctColor } from "./charts";
import { PlayerName } from "./PlayerSheet";
import { turnTimeNote } from "../idleText";

const wars = [7, 3, 11, 5, 9].map((seed) => { let s = newGame(seed); for (let i = 0; i < 400 && !s.winner; i++) s = botTurn(s); return s; });
const mine = wars.map((g) => ({ line: statLine(g, "G"), source: "online" as const }));
const others = [POWERS.slice(0, 2), POWERS.slice(2)].map((ps) => wars.flatMap((g) => ps.map((p) => statLine(g, p))));
const { population, baseline } = buildPopulation([mine.map((x) => x.line), ...others]);

describe("play style", () => {
  it("draws the scopes, the percentile bars and the charts", () => {
    const html = renderToStaticMarkup(<PlayStyle data={profileAnalytics(mine, population, baseline)} />);
    for (const label of ["Overall", "Axis", "Germany", "Win rate", "Income+", "Exchange ratio", "Attacks per turn", "Dice luck", "Income by round", "Spending", "By power", "Where you fight", "Online", "All games"]) expect(html).toContain(label);
    expect(html).toContain("percentile");
    expect(html).not.toContain("Allies</button>"); // no Allies wars
  });
  it("says so before any war, and before percentiles", () => {
    expect(renderToStaticMarkup(<PlayStyle data={{ online: {}, all: {} }} />)).toContain(NO_WARS_NOTE);
    expect(renderToStaticMarkup(<PlayStyle data={profileAnalytics(mine.slice(0, 2))} />)).toContain(qualifyNote());
  });
  it("another player's profile has no Online / All switch", () => {
    expect(renderToStaticMarkup(<PlayStyle data={profileAnalytics(mine, population, baseline)} own={false} />)).not.toContain("All games");
  });
  it("words each metric's value, and colours percentiles low to high", () => {
    expect(metricText("winRate", 0.55)).toBe("55%");
    expect(metricText("luck", 2.4)).toBe("+2.4");
    expect(metricText("exchange", 1.234)).toBe("1.23");
    expect(metricText("incomeIndex", 104)).toBe("104");
    expect(metricText("aggression", null)).toBe("–");
    expect(pctColor(0)).toBe("rgb(59,111,182)");
    expect(pctColor(100)).toBe("rgb(200,72,58)");
    const a = profileAnalytics(mine).all.all!.analytics;
    expect(renderToStaticMarkup(<PercentileBars a={a} pct={{ winRate: 90 }} />)).toContain("Win rate:");
  });
  it("a name opens a profile only for another player", () => {
    expect(renderToStaticMarkup(<PlayerName refId="p_1" name="Bo" />)).toContain("Bo: view profile");
    expect(renderToStaticMarkup(<PlayerName refId="p_1" name="Me" me />)).toBe("Me");
    expect(renderToStaticMarkup(<PlayerName refId={null} name="Bot" />)).toBe("Bot");
  });
  it("turn time wording", () => {
    expect(turnTimeNote(0.4)).toBe("under a minute a turn");
    expect(turnTimeNote(1)).toBe("about 1 minute a turn");
    expect(turnTimeNote(42.4)).toBe("about 42 minutes a turn");
    expect(turnTimeNote(150)).toBe("about 2.5 hours a turn");
  });
  it("lobby and game names open profiles", () => {
    const src = (f: string) => fs.readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
    expect(src("Online.tsx")).toContain("<PlayerName refId={h.kind === \"human\" ? h.userId : null}");
    expect(src("App.tsx")).toContain("<PlayerName refId={remote.refs?.[p]}");
  });
});
