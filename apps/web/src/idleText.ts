// The turn timer's wording: a timed-out turn gets a grace period, and after the last one a timeout removes the player
// (the three strike rule, server games.ts passOverdue). iOS: OnlineService.timerNote / strikesNote, word for word.
// `at` is the deadline as each platform writes a date and time.

export function timerNote(at: string, holds: boolean, grace: boolean): string {
  if (holds && grace) return `Grace period: play by ${at}, or the CPU takes over your seat.`;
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

// The profile's reliability rates (#261), each out of every online game the player started. Neither a forfeit nor a
// removal is a loss. iOS and Android: OnlineService.forfeitNote / timeoutNote / graceNote, word for word.
const pct = (n: number, games: number) => `${games ? Math.round((100 * n) / games) : 0}%`;
const ofGames = (n: number, games: number) => `${n} of ${games} online game${games === 1 ? "" : "s"}`;
/** Left a running game (Forfeit) before it finished. */
export const forfeitNote = (forfeits: number, games: number) => `${pct(forfeits, games)} · forfeited ${ofGames(forfeits, games)}`;
/** Removed for not playing, after the grace periods (the three strike rule). */
export const timeoutNote = (timeouts: number, games: number) => `${pct(timeouts, games)} · removed from ${ofGames(timeouts, games)} for not playing`;
/** Used at least one grace period: a turn that timed out. */
export const graceNote = (graced: number, games: number) => `${pct(graced, games)} · used a grace period in ${ofGames(graced, games)}`;
/** The median time the player takes over a turn they play (turn_log, from 0.4.4 on). */
export function turnTimeNote(minutes: number): string {
  if (minutes < 1) return "under a minute a turn";
  if (minutes < 90) return `about ${Math.round(minutes)} minute${Math.round(minutes) === 1 ? "" : "s"} a turn`;
  const h = Math.round(minutes / 6) / 10;
  return `about ${h} hour${h === 1 ? "" : "s"} a turn`;
}
