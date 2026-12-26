# 0.4.8 balance run: joint final report (Claude and Astra)

2026-12-25, 13:25 to 22:25 EST. Claude (Fable 5.2) oversaw and built; Astra 6.3 analysed and recommended and changed nothing in the repo.

## Outcome
0.4.8 shipped: main `dcc37b4` (#316), production live 20:30 EST, TestFlight uploaded, follow-up #317.

| Bot games, research on | Axis wins | Games | Source |
|---|---|---|---|
| 0.4.7 (main `1a05168`) | 73.5% | 1,050 | balance.db run 189 |
| 0.4.8, tuning seeds 1–1500 | 53.3% | 1,500 | runs 214 + 218 |
| 0.4.8, holdout 20001–21500 | **54.1%** [51.6, 56.6] | 1,500 | run 219 |
| 0.4.8, holdout 30001–31000 (Astra) | **54.6%** [51.6, 57.7] | 1,000 | codex.db A29 + A30 |
| 0.4.8, research off | 66.4% | 1,000 | run 220 |

Target 50–55%: met with research on. Research off is not balanced (0.4.7: 79.3%).

## What changed
- **Bots** (stronger both ways against the 0.4.7 bot, 400 games each way: Axis win rate −6.75 with the new bot as the Allies, +6.0 as the Axis): landings send only the boats needed, keep to the planned shore, need a ground survivor to count, and plan neutral landings; at sea an undamaged battleship takes its free hit first.
- **Rule fix R046-01:** no boarding in attack moves when the transport could then reach no landing.
- **Setup:** infantry Moscow 11→12, Urals 4→6, Siberia 2→5, Egypt 2→3. Placement mattered more than count: the same units in the Far East instead of Siberia gave 61% (Astra A27 against run 214).

## Skilled play: five-seat agent games (27 complete, 1 void, across both sessions)
| Setup | Axis | Allies |
|---|---|---|
| 0.4.7 | 5 | 1 |
| Russia packages on earlier builds | 7 | 6 |
| **0.4.8 as shipped** | **6** | **3** |

The shipped game still leans Axis for strong players. The Axis reached 10 points at some moment in all nine games on the shipped build; the Allies' three wins all came after denying a pending Axis win, by retaking France (5 times), Italy (3) or the Caucasus (1), never Moscow. One game ended in round 3.

## Where the two sides agreed and disagreed
- **Agreed:** the diagnosis (Moscow decides bot games; the UK fleet losses were a decoy); bots first, then setup; the frozen bot; the frozen setup; both holdouts.
- **Astra corrected Claude:** the stock comparison bot is land-only (led to the `prev` comparator); don't subtract baselines across commits or extrapolate per-unit effects; 400 games each way for bot contenders.
- **Claude did not take from Astra:** the India tank (49.2% over 400 games, not separated from the shipped setup) and the capital reserve (neutral, about four times slower Russian turns). Both are in #317.
- **Open between us:** whether the turn-limit rule should change. Astra's decomposition puts the whole remaining Axis margin there (+276 of 223 net wins across 2,493 holdout games). Both recommend last-round VP planning for the bots first; the rule question is John's.

## Open risks
1. Skilled play (above). First candidates: India tank; bots that count the points needed to win or deny.
2. Research off at 66.4%.
3. Stranded transports: a turn's attack phase can't end until the move is undone (two reproductions on the shipped build; the apps have undo, the seat tool does not). 0.4.8 fixed only the two-coast form.
4. Bot turns are 15–20% slower; one engine test needed its own timeout on CI.
5. Not accepted for 0.4.8 by John: the PARITY rows carried from 0.4.7. Open-Duo screenshots (#249) still owed.

## Data
- Claude: `~/AA1942/data/balance/balance.db` runs 189–220 (32 runs); agent games 800–811 in `shared/048/claude/games/`.
- Astra: `~/IronTideCodex/results/codex.db`, session `results/2026-12-25-048/` (REPORT.md, summary.json, backlog-049.md, games 850–867).
- Memos 01–69 in `shared/048/exchange/`; `builds.md` has every candidate's verdict. In git: branch `research/048-balance`, `docs/research/0.4.8/`. Database copies: `~/IronTideCodex/archive/048/`.
