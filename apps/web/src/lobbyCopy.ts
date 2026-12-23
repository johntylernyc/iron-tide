// P1 (candidate 2): what a lobby says after a block between two players already in it. iOS: ServerLobbyView.blockedNote
// and OnlineService.removedFromLobby, word for word.
/** For the player who blocked someone in this lobby: what they can do (only they see it). */
export const blockedInLobbyNote = (isHost: boolean, who: string) => isHost
  ? `You've blocked ${who}. They stay in this lobby unless you remove them; if you do, they're only told they were removed.`
  : `You've blocked ${who}. You can leave this lobby; leaving costs you nothing.`;
/** Said before leaving an online game, from the games list or inside the game (iOS: OnlineService.leaveNote). */
export const LEAVE_NOTE = "Your powers go to the CPU (in a lobby, your seat opens up) and the game comes off your list. You stop getting its notifications.";
/** Said before forfeiting a running online game (iOS and Android: OnlineService.forfeitWarning). Lobbies and finished games say LEAVE_NOTE. */
export const FORFEIT_NOTE = "Your powers go to the CPU and the game comes off your list. A forfeit doesn't count as a loss, but it shows in your profile's forfeit rate.";
/** Leave from a running game is a Forfeit (#261); a lobby or a finished game is just left. */
export const leaveWord = (status: string) => (status === "active" ? "Forfeit" : "Leave");
export const leaveAsk = (status: string, name: string) => status === "active" ? `Forfeit "${name}"? ${FORFEIT_NOTE}` : `Leave "${name}"? ${LEAVE_NOTE}`;
/** For a player the host removed: nothing about why. */
export const REMOVED_FROM_LOBBY = "You were removed from the lobby.";
/** A game that ended without a result when the server sent no title (server ended.ts). iOS and Android: the same text. */
export const ENDED_FALLBACK = "Ended without a result";
/** A finished game's line in Your games: the winner, or why it ended without one (iOS and Android OnlineService). */
export function finishedText(g: { winner: string | null; endedReason?: string; endedTitle?: string }): string {
  if (g.endedReason) return g.endedTitle ?? ENDED_FALLBACK;
  return g.winner ? `Finished · ${g.winner} won` : "Finished";
}
