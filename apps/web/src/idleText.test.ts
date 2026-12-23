// The turn timer's wording, shared word for word with iOS and Android (OnlineService.timerNote / strikesNote, and the
// profile's forfeitNote / timeoutNote / graceNote).
import { describe, expect, it } from "vitest";
import { forfeitNote, graceNote, strikesNote, timeoutNote, timerNote } from "./idleText";

describe("turn timer wording", () => {
  it("says what happens at the deadline", () => {
    expect(timerNote("9:00", true, false)).toBe("Your turn times out at 9:00.");
    expect(timerNote("9:00", true, true)).toBe("Grace period: play by 9:00, or the CPU takes over your seat.");
    expect(timerNote("9:00", false, true)).toBe("Grace period: this turn runs out at 9:00.");
    expect(timerNote("9:00", false, false)).toBe("This turn times out at 9:00.");
  });
  it("counts grace periods used, once there is one", () => {
    expect(strikesNote(0, 2)).toBeNull();
    expect(strikesNote(1, 2)).toBe("Grace periods used in this game: 1 of 2. After that, a timeout removes you.");
    expect(strikesNote(2, 2)).toBe("You have used all 2 grace periods in this game: the next timeout removes you.");
  });
  it("words the profile's reliability rates (#261), out of online games started", () => {
    expect(timeoutNote(1, 4)).toBe("25% · removed from 1 of 4 online games for not playing");
    expect(timeoutNote(0, 1)).toBe("0% · removed from 0 of 1 online game for not playing");
    expect(forfeitNote(1, 8)).toBe("13% · forfeited 1 of 8 online games");
    expect(graceNote(2, 3)).toBe("67% · used a grace period in 2 of 3 online games");
    expect(graceNote(0, 0)).toBe("0% · used a grace period in 0 of 0 online games");
  });
});
