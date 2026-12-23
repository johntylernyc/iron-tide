// Leave any online game (0.3.2, #213): a Leave button on every row of Your games and Leave game in the game's settings
// drawer, with one confirmation text (iOS: OnlineService.leaveNote) and the same route.
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import fs from "node:fs";
import { LeaveGameButton } from "./LeaveGame";
import { FORFEIT_NOTE, LEAVE_NOTE, leaveAsk, leaveWord } from "./lobbyCopy";

const src = (f: string) => fs.readFileSync(new URL(`./${f}`, import.meta.url), "utf8");

describe("Leave game", () => {
  it("has one confirmation text, word for word the iOS one", () => {
    expect(LEAVE_NOTE).toBe("Your powers go to the CPU (in a lobby, your seat opens up) and the game comes off your list. You stop getting its notifications.");
    const ios = fs.readFileSync(new URL("../../ios/IronTide/Sources/Online/OnlineService.swift", import.meta.url), "utf8");
    expect(ios).toContain(`static let leaveNote = "${LEAVE_NOTE}"`);
    expect(src("LeaveGame.tsx")).toContain("leaveAsk(status, name)");
    expect(src("Online.tsx")).toContain("leaveAsk(g.status, g.name)");
  });
  it("is a Forfeit in a running game (#261), with its own text on every platform", () => {
    expect(leaveWord("active")).toBe("Forfeit");
    expect(leaveWord("lobby")).toBe("Leave");
    expect(leaveWord("finished")).toBe("Leave");
    expect(leaveAsk("active", "G")).toBe(`Forfeit "G"? ${FORFEIT_NOTE}`);
    expect(leaveAsk("finished", "G")).toBe(`Leave "G"? ${LEAVE_NOTE}`);
    expect(FORFEIT_NOTE).toBe("Your powers go to the CPU and the game comes off your list. A forfeit doesn't count as a loss, but it shows in your profile's forfeit rate.");
    const ios = fs.readFileSync(new URL("../../ios/IronTide/Sources/Online/OnlineService.swift", import.meta.url), "utf8");
    expect(ios).toContain(`static let forfeitWarning = "${FORFEIT_NOTE}"`);
    const android = fs.readFileSync(new URL("../../android/app/src/main/kotlin/com/johntyler/irontide/online/OnlineService.kt", import.meta.url), "utf8");
    expect(android.replace(/\s+/g, " ")).toContain(`const val FORFEIT_NOTE = "${FORFEIT_NOTE}"`);
  });
  it("is on every row of Your games", () => {
    const online = src("Online.tsx");
    const rows = online.slice(online.indexOf('<div className="glist">'), online.indexOf("<FriendsPanel"));
    expect(rows).toContain("onClick={() => leave(g)}>{leaveWord(g.status)}</button>");
    expect(online).toContain("api(\"POST\", `/games/${g.id}/leave`)");
  });
  it("is in the online game's settings drawer, beside Back to my games", () => {
    const app = src("App.tsx");
    const drawer = app.slice(app.indexOf('sheet === "setup" && remote'), app.indexOf('sheet === "setup" && !remote'));
    expect(drawer).toContain("Back to my games");
    expect(drawer).toContain("<LeaveGameButton");
    expect(src("remote.ts")).toContain("api(\"POST\", `/games/${id}/leave`); onExit();");
    expect(renderToStaticMarkup(<LeaveGameButton name="G" leave={async () => {}} />)).toBe("<button>Forfeit game</button>");
    expect(renderToStaticMarkup(<LeaveGameButton name="G" status="finished" leave={async () => {}} />)).toBe("<button>Leave game</button>");
  });
});
