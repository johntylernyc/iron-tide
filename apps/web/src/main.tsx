import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createGame } from "@game/engine";

function App() {
  const game = createGame(["Player 1", "Player 2"]);
  return <h1>Round {game.turn}: {game.activePlayer} to move</h1>;
}

createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
