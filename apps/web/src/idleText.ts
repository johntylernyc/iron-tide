// The turn timer's wording: a timed-out turn gets a grace period, and after the last one a timeout removes the player
// (the three strike rule, server games.ts passOverdue). iOS: OnlineService.timerNote / strikesNote, word for word.
// `at` is the deadline as each platform writes a date and time.

export function timerNote(at: string, holds: boolean, grace: boolean): string {
  if (holds && grace) return `Grace period: play by ${at}, or the CPU takes over your seat and it counts as a loss.`;
  if (holds) return `Your turn times out at ${at}.`;
  if (grace) return `Grace period: this turn runs out at ${at}.`;
  return `This turn times out at ${at}.`;
}

/** Your timeouts in this game, once you have one. */
export function strikesNote(timeouts: number, maxGrace: number): string | null {
  if (timeouts <= 0) return null;
  if (timeouts >= maxGrace) return `You have used all ${maxGrace} grace periods in this game: the next timeout removes you.`;
  return `Grace periods used in this game: ${timeouts} of ${maxGrace}. After that, a timeout removes you.`;
}

/** The profile stat: removed for not playing, of the online games that ended for you. */
export function autoLeaveNote(left: number, games: number): string {
  return `${games ? Math.round((100 * left) / games) : 0}% · removed from ${left} of ${games} online game${games === 1 ? "" : "s"} for not playing`;
}
