# Balance harness

Plays large batches of bot-vs-bot games on all CPU cores and keeps every game in one SQLite dataset, so changes to
starting units, the map or the rules can be judged on thousands of games instead of a handful. Needs Node 22.5 or newer.

    node packages/balance/cli.mjs run --games 2000 --label "current rules"
    node packages/balance/cli.mjs run --games 2000 --research                  # research switched on
    node packages/balance/cli.mjs run --games 500 --variant what-if.json       # try a change without editing the game
    node packages/balance/cli.mjs run --games 200 --bots current:prev          # changed bot as Axis, shipped bot as Allies
    node packages/balance/cli.mjs run --games 200 --bots prev:current          # and the other way round
    node packages/balance/cli.mjs run --games 500 --openings lines.json        # first rounds scripted, then the bots
    node packages/balance/cli.mjs run --games 200 --from-save save.json        # finish one position 200 times
    node packages/balance/cli.mjs threats --run 219,220                        # how often the Axis reaches ten points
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
live rules with the same per-side style as `current`. `frozen` is the same kind of copy at commit 3219fcb, the frozen 0.4.9 bot with the loss-order fix
(`src/frozen/ai.ts`). Run both directions on the same seeds and compare each with
`current:current`. `baseline` is an old land-only bot that ignores styles, so it says little about a bot change.

## Scripted openings

`--openings file.json` plays the first rounds from a script and leaves the rest to the bots. It works with `--variant`,
`--bots` and `--research`. `openings/skilled-v2.json` holds the opening lines of the recorded agent games, for all five
powers; each line's note names its games. It is `skilled-v1.json` (kept as it was for the runs that used it) plus Japan's
`egypt_by_4`, and its US lines also work when a variant starts the US battleship and transport in `caribbean_sea` or `hudson`. `openings/example.json` is a small file that shows the parts, not good play.

    { "note": "optional",
      "powers": {
        "G": {
          "egypt": {
            "note": "optional",
            "when": [{ "at": "med_c", "owner": "G", "types": ["transport"] }],
            "else": "ukraine",
            "rounds": {
              "1": [
                { "type": "research", "attempts": 0 },
                { "buy": { "tank": 2, "infantry": 3 } },
                { "type": "endPhase", "phase": "purchase" },
                { "land": { "from": "boot", "to": "nile_delta", "units": { "infantry": 1, "tank": 1 }, "min_win": 0.5,
                    "escort": { "to": "med_e", "from": "rhineland", "units": { "fighter": 2 } } } },
                { "hold": { "at": "gaulmark" } }
              ],
              "2": [ ... ]
            }
          },
          "ukraine": { "rounds": { ... } }
        } } }

`powers` holds any of J, B, G, A, R; each has one or more named lines, and a line lists its steps per round (any
round). With several lines the seed picks one per power, so the same seed draws the same lines in every setup and bot
pairing. A typo (an unknown place, unit or field) stops the run before it starts.

A line that needs a certain board has `when`, a list of conditions checked at the start of the power's first turn, and
`else`, the line played if any of them fails. A condition is `{at, owner, types?, min?, max?}`: how many units (of those
types) the owner has at one place or a list of places, at least 1 unless `min` or `max` says otherwise.

The draw is by index among a power's lines, so adding a line reshuffles that power's draws (never another power's). To avoid
that, give the new line `"share": n`: it takes one seed in n, and every other seed draws among the other lines as before.

A step is one of:

| step | default phase | what it does |
| --- | --- | --- |
| `{ "type": ... }` | the action's own | an exact engine action, as `play.mjs act` takes it. A `move` is an attack move unless `"phase": "noncombat"`; `endPhase` must name its phase |
| `attack` `{to, from?, units?, min_win?, min_odds?, retreat?}` | combat_move | sends the named units, or the largest part of them the engine accepts, in one move. `retreat` `{to, after}` or `{to, "when": "only_aircraft_left"}`: fight that many rounds, or until only enemy aircraft are left, then fall back there; the bot can't break off sooner |
| `land` `{to, from?, units?, sea?, escort?, with?, min_win?, min_odds?}` | combat_move | brings transports (loaded, or picking troops up on the way) beside `to` and unloads them together. `sea`: the zone to land from. `escort` `{to, from?, units}`: attacks that sea zone too if the enemy is there. `with` `{from?, units}`: joins the battle ashore |
| `move` `{to, from?, units?}` | noncombat | the same choice of units, for support moves; troops sent to a sea zone board there |
| `buy` `{type: n, ...}` | purchase | in order, as many of each as credits and factory room allow; `"facility": 1` buys a factory |
| `hold` `{at}` | combat_move | the units standing there now stay for the rest of the turn; units sent out by earlier steps are not affected |
| `deploy` `{at, sea?, units}` | deploy | places bought units; `sea` is the zone for ships |
| `first_of` `[step, ...]` | the first one's | does the first of these that can be done. They must share a phase |
| `all_of` `[step, ...]` | the first one's | does these in order, or none of them if any can't be done (board, then sail). May stand inside a `first_of` |
| `bot` `true` | must be named | leaves the rest of that phase to the bot |

- `from` is one place or a list, tried in order (for `land`: the shore the troops board from, or the sea zone of a loaded
  transport). `units` is `{type: count}`, each count a maximum, or `"all"` (the default). In an attack `"all"` leaves
  out anti-air guns, transports and, against land, ships. Named cruisers and battleships shell the target.
- `split` replaces `from` and `units` (also inside `escort` and `with`) when the origins matter: exact counts per place, as in
  `{"mid_atl": {"submarine": 2}, "azores": {"submarine": 1}}`. A pooled `from` takes the first place's units first.
- Two thresholds, both for the whole battle at `to` as declared so far (earlier steps, landings and `with` included); below
  either, nothing in the step is done. **`min_win`** is the win chance, 0 to 1, from the engine's own forecast (200 trials),
  the number `play.mjs` quotes. **`min_odds`** is a strength ratio like the bots' own: 1 is an even fight, 1.5 clearly
  better; it leaves out shelling, breakthroughs and winter, so prefer `min_win`. With neither, whatever can reach goes in.
- `land` is worked out whole on a copy, escorts, sailing, boarding and unloading together, and done only if all of it is legal.
- `"lock"` on any step: how long the bot leaves the units it moved alone. `"phase"` (the default) is to the end of that phase,
  `"turn"` keeps them there through the support moves too, and troops aboard (not aircraft, which must land), `"none"` leaves them to the bot.
  Later steps of the script can still move them.
- Steps run in the order written within their phase. Then the bot plays the phase to its end, and **it may add to what the
  script did**: buy with what is left, attack elsewhere, reinforce the same battle. End a phase yourself to prevent that.
  Two cases need it: a neutral costs 3 credits to enter, so end the purchase phase with them unspent; and with research
  on the bot may spend 5 before the script buys, so start with `{ "type": "research", "attempts": 0 }`.
- `hold` sets the units' movement to 0 in the game state; there is no such engine action.
- Unit ids in an exact action are the same in every game of round 1, unless a variant changes the starting units or a
  battle before that turn killed the unit. Later rounds should use intents.

A step that can't be done is skipped and the game goes on. The table `events` has, per game, `opening_applied_G` and
`opening_skipped_G` (and so on for each power), `opening_drawn:G:egypt` for the line the seed drew, `opening_line:G:egypt`
for the one played, `opening_step:G:egypt:r1.4:<result>` for step 4 of round 1 (`r1.4a`, `r1.4b`, ... for the alternatives of a
`first_of`) `opening_retreat:...` for a planned retreat carried out, and for all rounds, script or bot, `opening_sail:A:r2`
(transports that sailed with their own troops aboard) and `opening_landing:A:r3` (coasts a landing was declared on). The report sums the steps up. Results:

| result | meaning |
| --- | --- |
| `applied`, `partial` | done; `partial`: with fewer units than named (both count as applied) |
| `no_move` | no wanted unit has a legal move there. Also when the enemy has left: an attack move needs something to attack |
| `held` | the target already belongs to the power's side |
| `cost` | nothing on the list can be bought, or a neutral's entry price can't be paid |
| `no_landing` | no transport can take the wanted troops there. Ships in the way count, unless the sea battle, escorts included, is at least 50% |
| `odds` | the battle is below `min_win` or `min_odds` |
| `strands` | it would leave a loaded transport no coast to land on, and attack moves could never end |
| `refused` | the engine refused an exact action |
| `phase_over` | the phase never came, or ended first |

`opening_stuck` marks a scripted turn that the bot couldn't finish by itself (500 steps in one phase, or its action and
every engine fallback refused). In the second case the game is stored as an error. Exact `move` actions that load a
transport and don't land it are the way to cause one. The run row keeps the file name and hash in `runs.openings`.

## Finishing one position

`--from-save save.json` starts every game from a `play.mjs` save and changes nothing but the dice, which depend only on the
seed: the same seed gives the same game again. Both sides play the shipped bot's own style (not one drawn per seed);
`--aggression` still pins it. The position's own options apply, so `--research` does nothing, and a variant the save was
made with is applied. `--variant` and `--openings` are refused, and so is a save whose game is over. `runs.from_save` keeps
the file, its hash and where it starts; each game has a `start_round` event. Luck counts dice rolled after the save only,
and a capital already lost is recorded as lost in the starting round. A save stuck in a phase nobody can end gives errors
that say `stuck:` and why.

The win rate is that position's, not the game's: 200 games from one save say how good that position is for the bots.

## Threat counters

`threats --run id[,id...]` reads the `turns` table (it never writes to the dataset): the share of games in which the Axis
held ten points at the end of any seat's turn, the median round that first happened, crossings (a seat ending at ten or
more after one that ended below) and Allied denials (a B, A or R seat ending below ten after one that ended at ten or
more) per game, and the share of crossings denied before the round check, that is in the round they happened. Games with
errors are left out. The threshold is ten whatever the run's `victory_vp`.

## Reading the numbers

- A win rate is only as good as the players. Bold bots beat cautious ones badly, so each game draws both sides'
  style from the strong end of the range. `--aggression 1.05:1.05` pins it, and the report splits results by style.
- The bots are not people. Re-check the bot against its previous self after changing it (`--bots current:prev` and `prev:current`), and treat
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
