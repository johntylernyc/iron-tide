// Games that ended without a result (games.ended_reason, migration 21): no winner, and they count for nobody. The apps
// show `title` in the games list and as the result banner, and `note` under it; both come from here, so a later reason
// needs no app change. An app that doesn't know the field shows a finished game with no winner.

export interface Ended { title: string; note: string; push: (game: string) => string }

export const ENDED: Record<string, Ended> = {
  // John, 2026-12-22: online games still running when 0.4.2 deploys end then, with a notice, and don't count.
  "update-0.4.2": {
    title: "Ended for the 0.4.2 update: this game doesn't count",
    note: "Iron Tide 0.4.2 changed the map (Scandinavia is now Finland, Iceland and Denmark), so games started before it can't go on. This one was ended at the update. It doesn't count as a win or a loss for anyone.",
    push: (game) => `"${game}" was ended for the 0.4.2 update, which changed the map. It doesn't count as a win or a loss.`,
  },
};
const OTHER: Ended = { title: "Ended without a result", note: "This game was ended without a result. It doesn't count as a win or a loss for anyone.", push: (game) => `"${game}" was ended without a result. It doesn't count as a win or a loss.` };

export const endedOf = (reason: string | null | undefined): Ended | null => (reason ? ENDED[reason] ?? OTHER : null);

/** The fields a list row or game view carries for an ended game (nothing for any other). */
export function endedFields(reason: string | null | undefined): { endedReason?: string; endedTitle?: string; endedNote?: string } {
  const e = endedOf(reason);
  return e ? { endedReason: reason!, endedTitle: e.title, endedNote: e.note } : {};
}
