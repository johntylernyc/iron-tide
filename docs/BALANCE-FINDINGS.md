# Balance findings

What thousands of bot games say about how Iron Tide is won. This is the source for a future player-facing help
article, "How each power wins", aimed at new players. Keep it current: after every balance change (rules, setup, map
or bot), re-run the queries below on the new run and update the numbers and the date.

**Data:** balance run 188 (main c00f1d4, research on, 1,500 games) and the 0.4.1 research-off run (e6476e6, 1,500
games, same seeds). 0.4.1 plays game for game the same as main. Measured 2026-12-21. All games are bot against bot,
so read the numbers as tendencies, not proof of how people play.

## The research equaliser

| Research | Axis wins | Moscow falls | Berlin falls | Tokyo falls |
|---|---|---|---|---|
| Off | 62.2% | 69.7% | 22.9% | 10.4% |
| On (default on web and iOS) | 48.2% | 57.2% | 34.4% | 16.5% |

Turning research on moves 14 points from the Axis to the Allies. Research is on by default, so the default game is the
48% game, below the 50–55% target. Any balance figure must say which mode it was measured in.

The cause isn't measured yet. Breakthroughs are random (a roll of 2 or less on a d10, from long-range aircraft, heavy
tanks, radar, logistics, sonar, fortified hubs and kamikaze). The bot tries once a turn when it holds 30 or more credits
and has fewer than 3 breakthroughs, and US research costs 4 instead of 5. Likely factors are the Allies' larger
combined income, which absorbs research spending more easily, and Germany's tight budget. Check these before the help
article explains the cause.

## Moscow decides the war (research on)

| Moscow | Games | Axis wins |
|---|---|---|
| Falls in rounds 1–4 | 499 | 77.6% |
| Falls in rounds 5–8 | 243 | 77.0% |
| Falls in round 9 or later | 116 | 90.5% |
| Never falls | 642 | 6.5% |

- Germany takes Moscow: 844 of 1,500 games, against 28 for Japan. Japan's part is pressure from the east (Russian Far
  East, Siberia, Manchuria), which keeps Russian troops away from the German front.
- With no capital lost at all, the Axis wins only 12%. The Axis has to break a capital to win.

## Berlin is the Allies' road to victory (research on)

| Berlin and Moscow | Games | Axis wins |
|---|---|---|
| Berlin holds | 984 | 62.2% |
| Berlin falls, Moscow never does | 322 | 3.7% |
| Moscow falls first, then Berlin | 149 | 55.0% |
| Berlin falls first, then Moscow | 45 | 33.3% |

- Attackers at Berlin come from all three Allies about equally: US 289 battles, Russia 286, UK 266.
- Taking Moscow doesn't win the war if Berlin is left open. With Berlin lost after Moscow, the Axis win rate falls from
  about 79% to 55%.

## Other capitals

- Tokyo falls in 16.5% of games; the Axis then wins 7.7%.
- London and Washington almost never fall (under 1%).

## Where the fighting happens

- Japan fights most in the Russian Far East, Manchuria, Interior China, the Bering Sea and Siberia, and early in the
  Philippines, Indochina and Indonesia.
- The US fights Japan mostly on the Asian mainland (Manchuria, Coastal China, Korea), landing through the Russian Far
  East. The central Pacific, Hawaii and the US West Coast see almost no battles. The 0.4.2 Japan changes target this.
- Russia is the quietest seat: its army value halves by round 4 (175 to 89) and rebuilds slowly.

## Draft advice for the help article

To check against human play before publishing:

- **Germany:** Moscow is the prize, but keep enough at home to stop landings from the North Sea and the Baltic. Losing
  Berlin after taking Moscow turns a likely win into a coin flip.
- **Japan:** squeeze Russia from the east; every Russian unit facing you is one fewer in front of Moscow. Guard the
  home islands: a lost Tokyo almost always loses the war.
- **United States and United Kingdom:** the shortest road to victory is Berlin. Threatening landings forces Germany to
  keep troops at home and slows the drive on Moscow.
- **Russia:** hold Moscow. Trade territory for time; while Moscow stands, the Allies win most games.
- **Research:** the Allies gain more from research than the Axis does (in bot games).

## Refreshing these numbers

    node packages/balance/cli.mjs run --games 1500 --research --label "<release> balance"
    node packages/balance/cli.mjs run --games 1500 --label "<release> balance, research off"

Then query the `games` table: `winner` gives the win rates; `capitals_lost` (JSON like `{"R":4,"G":9}`, capital and
round) gives the capital rows. The `battles` table gives the attackers and locations.
