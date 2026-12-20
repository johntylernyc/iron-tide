// The turn timer's wording, shared word for word with iOS (OnlineService.timerNote / strikesNote / autoLeaveNote).
import { describe, expect, it } from "vitest";
import { autoLeaveNote, strikesNote, timerNote } from "./idleText";

describe("turn timer wording", () => {
  it("says what happens at the deadline", () => {
    expect(timerNote("9:00", true, false)).toBe("Your turn times out at 9:00.");
    expect(timerNote("9:00", true, true)).toBe("Grace period: play by 9:00, or the CPU takes over your seat and it counts as a loss.");
    expect(timerNote("9:00", false, true)).toBe("Grace period: this turn runs out at 9:00.");
    expect(timerNote("9:00", false, false)).toBe("This turn times out at 9:00.");
  });
  it("counts grace periods used, once there is one", () => {
    expect(strikesNote(0, 2)).toBeNull();
    expect(strikesNote(1, 2)).toBe("Grace periods used in this game: 1 of 2. After that, a timeout removes you.");
    expect(strikesNote(2, 2)).toBe("You have used all 2 grace periods in this game: the next timeout removes you.");
  });
  it("words the profile's auto-leave rate", () => {
    expect(autoLeaveNote(1, 4)).toBe("25% · removed from 1 of 4 online games for not playing");
    expect(autoLeaveNote(0, 1)).toBe("0% · removed from 0 of 1 online game for not playing");
  });
});
