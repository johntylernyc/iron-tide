// The CPU turn summary on the web (#294): the card lists the engine's lines (the same ones iOS and Android show), each
// line with a place is a button that shows it on the map, and the setting sits in both settings drawers.
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import fs from "node:fs";
import { botTurn, cpuTurnSummary, newGame, POWERS } from "@game/engine";
import { CpuSummaryCard, CpuSummaryToggle } from "./CpuSummary";

const read = (path: string) => fs.readFileSync(new URL(path, import.meta.url), "utf8");

describe("CPU turn summary card", () => {
  let s = newGame(3, {});
  for (const _ of POWERS) s = botTurn(s);
  const turns = cpuTurnSummary(s, { mine: ["J"], cpu: POWERS.filter((p) => p !== "J") });

  it("has one section per CPU turn and a button for each line with a place", () => {
    const html = renderToStaticMarkup(<CpuSummaryCard turns={turns} onShow={() => {}} onClose={() => {}} />);
    expect(html).toContain("CPU turns");
    for (const t of turns) expect(html).toContain(`${t.name}, round ${t.round}`);
    const placed = turns.flatMap((t) => t.lines).filter((l) => l.loc).length;
    expect((html.match(/class="csline[^"]*" title="Show on the map"/g) ?? []).length).toBe(placed);
    expect(html).toContain("Close");
  });

  it("is a setting, on by default, in the solo and online settings", () => {
    expect(renderToStaticMarkup(<CpuSummaryToggle />)).toMatch(/checked=""[^>]*\/> Show CPU turn summary/);
    expect(read("./App.tsx").match(/<CpuSummaryToggle /g)).toHaveLength(2);
  });
});
