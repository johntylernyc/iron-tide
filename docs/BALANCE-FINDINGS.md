# Balance findings

What thousands of bot games say about how Iron Tide is won. This is the source for a future player-facing help
article, "How each power wins", aimed at new players. Keep it current: after every balance change (rules, setup, map
or bot), re-run the queries below on the new run and update the numbers and the date.

**Data:** the 0.4.8 bot and setup, research on: balance runs 214 and 218 together (seeds 1–1,500, run as a setup
variant on 6815f44 and proven identical to the release data). The holdout is run 219 (101f0a3, research on, seeds
20001–21500) and run 220 is the same commit with research off (seeds 20001–21000). Unless a line says otherwise, numbers come from runs 214 and 218. Draws (5 of 1,500) count as
games the Axis did not win. Measured 2026-12-25. All games are bot against bot, so read the numbers as tendencies,
not proof of how people play.

## What changed in 0.4.8

Russia and Egypt start stronger: Moscow goes from 11 to 12 infantry, the Urals from 4 to 6, Siberia from 2 to 5 and
Egypt from 2 to 3. Bots now land only with the boats they need and plan landings on neutrals. There is one loss order
at sea, and it uses the battleship's free hit. On the 0.4.7 baseline (run 189, research on, 1,050 games) the Axis won
73.5%.

## 0.4.9 candidate (bot only): what changed and what was measured

The bots now play the victory-point game. When a side holds eight or more points, or in the last two rounds, a bot
counts what each side will hold at the round-end check after the seats still to move, and attacks, garrisons, buys
and stands to win there or to deny the other side. A bot that captures a victory territory keeps a unit that can hold
it. Against the 0.4.8 bot on the same 400 seeds the new bot is stronger as the Allies (Axis wins 46.75% against
52.75%) and not weaker as the Axis (57.0%). Bot turns are about 11% faster. Troops with no landing left may now stay
aboard a transport, which removes a stuck turn.
The starting setup is unchanged from 0.4.8.

| Measure (2026-12-26, bot `81e3c01`, 0.4.8 setup) | Axis wins |
|---|---|
| Bot games, research on, unseen seeds (run 276, 1,000 games) | 52.1% |
| Scripted skilled openings, unseen seeds (run 278, 400 games) | 59.75% |
| Scripted skilled openings, 0.4.8 bot, tuning seeds (run 256, 400 games) | 63.8% |

In run 276 the Axis reached ten points at some seat's end in 30.8% of games and the Allies denied 28.1% of those
crossings before the round check (14% on 0.4.8). Research off was not measured on this setup with the new bot. The
sections below still describe the 0.4.8 runs and have not been re-measured.

**Skilled play is not solved.** Two instruments were added in 0.4.9: scripted openings taken from agent games
(`packages/balance/openings/skilled-v2.json`) and agent positions after round 5 finished 200 times by bots. They
disagree about the India-for-Siberia setup change (one more tank in India, one infantry fewer in Siberia): under
scripted openings it helps the Allies (on 400 unseen seeds the Axis wins 53.0% with it and 59.75% without), but on
every matched pair of agent positions the Axis did better with it. The full record is in the 0.4.9 joint report
(#317).

## The research equaliser

| Research | Axis wins | Moscow falls | Berlin falls | Tokyo falls |
|---|---|---|---|---|
| Off, holdout seeds (1,000 games) | 66.4% | 33.0% | 1.1% | 0.3% |
| On (default on web and iOS) | 53.3% | 33.3% | 2.6% | 0.1% |
| On, holdout seeds (1,500 games) | 54.1% | 31.9% | 2.2% | 0.5% |

With research on, the default game is inside the 50–55% target, and the holdout agrees. Any balance figure must say
which mode it was measured in. On the 1,000 seeds both holdout runs share, the Axis wins 53.7% with
research on and 66.4% with it off: research is worth about 13 points to the Allies. Research off is not balanced, and
0.4.8 does not try to balance it. Moscow falls about as often either way, so the gap comes from games where no
capital falls.

The cause of the gap isn't measured. Breakthroughs are random (a roll of 2 or less on a d10). The
bot tries once a turn when it holds 30 or more credits and has fewer than 3 breakthroughs, and US research costs 4
instead of 5. Check the cause before the help article explains it.

## Moscow decides the war (research on)

| Moscow | Games | Axis wins |
|---|---|---|
| Falls in rounds 1–4 | 50 | 92.0% |
| Falls in rounds 5–8 | 113 | 92.0% |
| Falls in round 9 or later | 337 | 92.3% |
| Never falls | 1,000 | 33.8% |

- Moscow falls in one game in three, and usually late. When it does, the Axis almost always wins, whenever it falls.
- Germany takes Moscow in 351 of those 500 games and Japan in 149. Japan is now a real threat to Moscow as well as
  pressure from the east.
- With no capital lost at all (962 games), the Axis still wins 35.0%. Most of those wins (267 of 337) come at the
  turn limit, the rest by victory points.

## Berlin is rarely reached (research on)

| Berlin and Moscow | Games | Axis wins |
|---|---|---|
| Berlin holds | 1,461 | 54.6% |
| Berlin falls, Moscow never does | 36 | 2.8% |
| Moscow falls first, then Berlin | 2 | 0.0% |
| Berlin falls first, then Moscow | 1 | 100.0% |

- Russia does most of the attacking at Berlin: 29 battles, against 9 for the US and 7 for the UK.
- Losing Berlin almost always loses the war for the Axis, but it happens in under 3% of bot games. Too few games lose
  both Berlin and Moscow to say what follows.

## Other capitals

- Tokyo falls in 2 games of 1,500; the Axis lost both.
- London falls in 4 games and Washington in 1. The Axis won all five.

## Where the fighting happens

Counts are battles started in that place across the 1,500 games.

- Japan attacks most in the Russian Far East (6,125), Siberia (4,674), Indochina (2,361), Thailand (2,335), Interior
  China (2,290) and Burma (2,154). In the first three rounds it is busiest in the Far East, Interior China, the
  Philippines, Malaya, Siberia and the Bay of Bengal.
- The US attacks most in Mexico (1,558, nearly all in the first three rounds), France (1,252) and Norway & Sweden
  (1,220), then the Russian Far East (901), the Japan Trench (788), Italy (787) and Siberia (751).
- The Central Pacific (54 battles) and the Western United States (2) stay quiet. The Hawaii sea zone sees 329 and the
  Pacific Coast 595.
- Russia's army value falls from 169 at the end of round 1 to 131 after round 2, and is not back above 169 until round
  9. Later rounds include only the games still going.

## Skilled play

In five-seat agent games on the Russia-package setups the Axis won 7 and the Allies 5, against 5 of 6 for the Axis on
the 0.4.7 setup. Agents win on the victory-point path (Egypt, India, France, Italy) more often than through Moscow, so
the bot balance overstates how even the game is for strong players.

## Draft advice for the help article

To check against human play before publishing:

- **Germany:** Moscow is still the surest prize: take it and you almost always win. It isn't the only way, so take
  victory cities too and keep enough at home to hold Berlin.
- **Japan:** squeeze Russia from the east, and go on to Moscow if the road opens. Every Russian unit facing you is one
  fewer in front of Germany.
- **United States and United Kingdom:** bots rarely reach Berlin. Use landings to take France and Italy and to force
  Germany to keep troops at home, and don't leave Egypt and India thin.
- **Russia:** hold Moscow. While it stands, the Allies win about two games in three.
- **Research:** it favours the Allies by about 13 points in bot games. Say that playing with research off tilts the
  game toward the Axis; don't say why until the cause is measured.

## Refreshing these numbers

    node packages/balance/cli.mjs run --games 1500 --research --label "<release> balance"
    node packages/balance/cli.mjs run --games 1500 --label "<release> balance, research off"

Then query the `games` table: `winner` gives the win rates; `capitals_lost` (JSON like `{"R":4,"G":9}`, capital and
round) gives the capital rows. The `battles` table gives the attackers and locations.
