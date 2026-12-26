# Balance harness

Plays large batches of bot-vs-bot games on all CPU cores and keeps every game in one SQLite dataset, so changes to
starting units, the map or the rules can be judged on thousands of games instead of a handful. Needs Node 22.5 or newer.

    node packages/balance/cli.mjs run --games 2000 --label "current rules"
    node packages/balance/cli.mjs run --games 2000 --research                  # research switched on
    node packages/balance/cli.mjs run --games 500 --variant what-if.json       # try a change without editing the game
    node packages/balance/cli.mjs run --games 200 --bots current:baseline      # does the bot still beat the old one?
    node packages/balance/cli.mjs report 12 13                                 # print reports again

The dataset is `data/balance/balance.db` (ignored by git; set `BALANCE_DB` to keep it elsewhere) with tables `runs`,
`games`, `battles`, `turns`, `purchases` and `events`. Each run also writes `data/balance/reports/run-N.md`.

A variant file changes the in-memory ruleset only:

    { "land": { "muscovy": { "infantry": 3 }, "rhineland": { "tank": -2 } },
      "sea": [{ "zone": "nw_atl", "owner": "A", "unit": "transport", "add": 1 }],
      "income": { "rising_isles": -2 }, "toggles": { "victory_vp": 11 } }

## Reading the numbers

- A win rate is only as good as the players. Bold bots beat cautious ones badly, so each game draws both sides'
  style from the strong end of the range. `--aggression 1.05:1.05` pins it, and the report splits results by style.
- The bots are not people. Re-check the bot against itself after changing it (`--bots current:baseline`), and treat
  a change that only moves bot results with suspicion until it is played.
- Use at least 1,500 games before calling a result: 95% of the time the true rate is then within about 2.5 points.

## The seat tool

Lets an AI agent play one power from the command line while bots play the rest (or, with `ALL`, agents play every
power; with `WATCH`, bots play all of them for a supervisor).

    node packages/balance/play.mjs new game.json J 1 [variant.json]   # or ALL, WATCH
    node packages/balance/play.mjs state game.json
    node packages/balance/play.mjs moves game.json <loc>              # also: map <loc>, odds <loc>
    node packages/balance/play.mjs act game.json '{"type":"endPhase"}'
    node packages/balance/play.mjs undo game.json [all]
    node packages/balance/play.mjs bot game.json [phase|turn]         # also: plan, suggest
    node packages/balance/play.mjs help                               # every action and rule that matters

- `--as <power>` on any command refuses unless that power is to play.
- `undo` takes back the last `act` or `bot` action of the current phase, `undo all` every one of them. As in the web
  client, nothing is taken back past a dice roll (research, a battle) or a retreat, or once the phase has ended.
- A refused command exits 1 with the engine's reason. If `bot` can't go on, it keeps the actions that worked and
  stops before the refused one.
