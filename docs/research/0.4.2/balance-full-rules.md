# 0.4.2 balance on the full rules (85f67d4)

These are the first results with every 0.4.2 rule in the engine. The rules are in `docs/research/0.4.2/rules-spec.md` (#270).
Target: the Axis wins 50–55% of games. Arc: the Axis leads early, the midgame decides, the Allies lead late.

## 1. Bot runs (1,500 games each, same seeds)

| Run | Axis win % | Avg rounds | Moscow falls | Berlin falls | Tokyo falls | Ends on VP / turn limit |
|---|---|---|---|---|---|---|
| Research on (the game default) | **34.0** | 12.6 | 42% | 7.5% | 0% | 954 / 546 |
| Research off | **49.4** | 13.6 | 55% | 3.2% | 0% | 706 / 784 |

- **Research costs the Axis 15 points.** With research on, Germany buys about 11 fewer infantry and 5 fewer tanks per game, and Japan buys about 5 fewer infantry. Russia's purchases don't change. Most of the research spending comes out of the German army, and Moscow then holds more often.
- **Six games in the research-off run hit the new 120 s time limit.** They were on consecutive seeds (1007–1015) in different phases. All nine of those seeds finish in 12 s when replayed alone, so the machine was under load at the time; no rule is looping. Win rates use only the decided games.
- **The earlier hang is fixed** (85f67d4). Subs that had sunk a carrier went on fighting its fighter, and neither side could hit the other. The battle now ends after one round with no possible hits, as RULES.md already says. A per-game time limit now stops one bad game from stalling a run.

### Arc (median income by round)

| Power | R1 | R4 | R8 | R12 | R16 |
|---|---|---|---|---|---|
| Japan | 33 | 36 | 30 | 36–37 | 37 |
| Germany | 34 | 35 | 32–33 | 31–35 | 32–41 |
| UK | 28 | 31 | 34–35 | 32–33 | 31 |
| US | 26 | 29 | 29 | 27–28 | 27–28 |
| Russia | 17 | 14–15 | 20–21 | 19–23 | 21–25 |

Ranges run from research on to research off.

- **The arc is inverted.** The Axis share of income peaks at 48% in round 1, drops to about 40% by round 8, then recovers to 40–44%. Few Axis wins come early: games that end by round 8 go to the Axis only 9–12% of the time. Most Axis wins come at the turn limit (44–56% of those games).
- **The US doesn't ramp.** Its income is flat at 26–29 all game. This is a bot problem: John reached Europe in his own games by buying mostly transports in the early rounds.
- **Russia is poor but alive.** Its income is at 5 or less in round 4 in 18% of games, and it fights in 66–72% of its turns.

## 2. Supervised bot games (8, seeds 301–308)

- **The Axis won 4 of 8.** Moscow fell in all four Axis wins and in none of the Allied wins.
- **Bot mistakes decided most games:**
  - thin VP garrisons (8 of 8 games);
  - stacks left open to a winning counter-attack (7 of 8);
  - banks of 25–76 credits left unspent (7 of 8);
  - Allied forces left idle in India and Burma (6 of 8).
- **Only one game (301) followed the intended arc.**

Full report: `training/supervised-full-rules.md`.

## 3. Five-agent games (2, seeds 401–402, one Sonnet agent per power)

- **The Axis won 2 of 2**:
  - Game 1: turn limit, 9 VP to 5.
  - Game 2: a 10-VP win in round 9, with Japan holding 7 of the 10 Axis VP.
- **The arc was inverted again.**
  - The Allies start 7 VP to 5.
  - Germany has no VP it can reach within two moves.
  - Japan alone can reach the five VP the Axis needs: Interior China, Indonesia, India, Egypt and Caucasus.
  - The US never reached a VP and sat on 81–107 credits.
- **Caveat:** the agents' notes files still held runs from before a restart. Their results are not counted.

Full report: `training/five-agent-full-rules.md`.

## 4. What to test next (ranked)

1. **Research.** It swings the result by 15 points, more than any rule. Test two options:
   - (a) cap bot research spending at a share of income;
   - (b) make research off the default for bot and online games.

   Under (b), the result (49.4%) is just under the target.
2. **US bot opening (a bot fix).** Buy mostly transports in rounds 1–3, then land a combined force in Europe. This should give the late Allied push the arc needs. With research off it will lower the Axis rate, so pair it with item 3.
3. **An early Axis edge.** Give Germany a reachable early objective, or even out the 7–5 VP start. Options to test:
   - (a) an Axis VP in the east within two moves of Berlin;
   - (b) start Egypt or Caucasus closer to the front;
   - (c) a round-1 German income boost that fades.
4. **Bot garrisons, exposed stacks and unspent banks.** These are the fixes from the supervised games. They help the Axis most and reduce the random swings.
5. **Japan's reach in the midgame.** Japan alone can win on VP. Test a stronger UK defence of India and Egypt (a bot fix first), before any rule change.
6. **Harness.** Raise the per-game time limit to 300 s, or count CPU time instead of wall time, so a busy machine doesn't log false errors.

Data: `v042.db` runs 56 (research on) and 57 (research off). Scripts: `docs/research/0.4.2/scripts/arc.py`.
