# Iron Tide

An original two-faction grand-strategy board game for the browser (desktop and mobile), built as a TypeScript monorepo.
The rules, map and numbers are our own design; this repo is not a copy of any existing game.

- `packages/engine`: pure, deterministic rules engine (seeded dice, serializable state), plus a heuristic AI.
- `apps/web`: React + Vite client. Playable v1: hot-seat or versus the AI, with autosave in `localStorage`.
- `apps/server`: Fastify + Postgres skeleton (health check only for now; async multiplayer, timers and email come next).

## Run it

    pnpm install
    pnpm --filter @game/web dev     # http://localhost:5173
    pnpm test && pnpm typecheck

## v1 rules in brief

Two blocs fight over 12 regions. Each turn: **purchase** units, **move** (entering an enemy-held region is an attack),
battles resolve at the end of movement, then **place** reinforcements at your factories (⚙) and end the turn.
Income is collected at the start of your turn. Capture the enemy capital (★) to win.
Units: Rifles (cost 3, atk 1, def 2, move 1), Tanks (5, atk 3, def 2, move 2), Wings (8, atk 4, def 3, move 3; must end over your territory).
A unit hits when a d6 roll is at or below its attack (or defense) value; losses are taken cheapest-first; battles run to the last unit.

## Cloud environment

`scripts/cloud-setup.sh` starts Postgres, creates `game_dev` and `game_test`, and installs dependencies.
