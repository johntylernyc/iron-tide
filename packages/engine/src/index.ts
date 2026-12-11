// Pure, deterministic rules engine shared by server, web and (later) iOS.
// Placeholder only: game rules are not implemented yet.
export type PlayerId = string;

export interface GameState {
  turn: number;
  activePlayer: PlayerId;
  players: PlayerId[];
}

export function createGame(players: PlayerId[]): GameState {
  if (players.length < 2) throw new Error("need at least 2 players");
  return { turn: 1, activePlayer: players[0]!, players };
}

export function endTurn(state: GameState): GameState {
  const i = state.players.indexOf(state.activePlayer);
  const next = (i + 1) % state.players.length;
  return { ...state, activePlayer: state.players[next]!, turn: next === 0 ? state.turn + 1 : state.turn };
}
