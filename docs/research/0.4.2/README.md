# 0.4.2 balance research

This is the working material behind the 0.4.2 plan (#262). It lives on the research branch and is not for merge as is.

- `proposal-v1.md` is the proposal posted on #262.
- `playtests/` holds five agent-played games, one per power, each played against the bots on the proposed rule package. Each journal ends with ranked bot weaknesses written as codeable rules. The agents played through `packages/balance/play.mjs`; run `node packages/balance/play.mjs help` for its commands.
- `map-audit.md` compares the map art with the rules: missing coasts and borders, links with no visible contact, and the Scandinavia structure.
- `variants/` holds the balance-harness variants. Run one with `node packages/balance/cli.mjs run --games 1000 --research --variant docs/research/0.4.2/variants/pkg.json`. This branch's harness can add regions and edit coasts and links. Its toggles are:
  - `open_sea_lanes: false` restores the old blocking rule;
  - `us_ramp_start` and `us_ramp_cap` set the US arsenal ramp;
  - `scorched_full` keeps captured Russian land from paying its captor for as long as it is held.
- `scripts/` holds the analysis scripts. `compare.py` compares win rates and capital falls on the same seeds; `arc.py` reports each power's income by round, the Axis share of income, the win rate by when the game ends, and Russia's health. The scripts point at the job's dataset path, so edit `DB` and `V` to use your own.
