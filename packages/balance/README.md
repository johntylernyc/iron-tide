# Balance harness

Plays large batches of bot-vs-bot games on all CPU cores and keeps every game in one SQLite dataset, so changes to
starting units, the map or the rules can be judged on thousands of games instead of a handful. Needs Node 22.5 or newer.

    node packages/balance/cli.mjs run --games 2000 --label "current rules"
    node packages/balance/cli.mjs run --games 2000 --research                  # research switched on
    node packages/balance/cli.mjs run --games 500 --variant what-if.json       # try a change without editing the game
    node packages/balance/cli.mjs run --games 200 --bots current:prev          # changed bot as Axis, shipped bot as Allies
    node packages/balance/cli.mjs run --games 200 --bots prev:current          # and the other way round
    node packages/balance/cli.mjs report 12 13                                 # print reports again

The dataset is `data/balance/balance.db` (ignored by git; set `BALANCE_DB` to keep it elsewhere) with tables `runs`,
`games`, `battles`, `turns`, `purchases` and `events`. Each run also writes `data/balance/reports/run-N.md`.

A variant file changes the in-memory ruleset only:

    { "land": { "muscovy": { "infantry": 3 }, "rhineland": { "tank": -2 } },
      "sea": [{ "zone": "nw_atl", "owner": "A", "unit": "transport", "add": 1 }],
      "income": { "rising_isles": -2 }, "toggles": { "victory_vp": 11 } }

## Comparing bots

`--bots AxisBot:AlliedBot` picks who plays each side; the run records it in `runs.bots`. `current` is the engine bot in
the working tree. `prev` is a test-only copy of the engine bot at commit dcc37b4, as shipped in 0.4.8 (`src/prev/ai.ts`), playing by the
live rules with the same per-side style as `current`. Run both directions on the same seeds and compare each with
`current:current`. `baseline` is an old land-only bot that ignores styles, so it says little about a bot change.

## Reading the numbers

- A win rate is only as good as the players. Bold bots beat cautious ones badly, so each game draws both sides'
  style from the strong end of the range. `--aggression 1.05:1.05` pins it, and the report splits results by style.
- The bots are not people. Re-check the bot against its previous self after changing it (`--bots current:prev` and `prev:current`), and treat
  a change that only moves bot results with suspicion until it is played.
- Use at least 1,500 games before calling a result: 95% of the time the true rate is then within about 2.5 points.
