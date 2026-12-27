# Balance findings

What thousands of bot games say about how Iron Tide is won. This is the source for a future player-facing help
article, "How each power wins", aimed at new players. Keep it current: after every balance change (rules, setup, map
or bot), re-run the queries below on the new run and update the numbers and the date.

**Data:** the 0.4.9 bot (`81e3c01`) on the 0.4.8 setup, research on: balance runs 276 and 285 together (seeds
40001–41500, never used for tuning). Run 286 is the same build with research off (seeds 40001–40400). Runs 278 and
284 are the same build with scripted skilled openings (seeds 40001–41000). Unless a line says otherwise, numbers come
from runs 276 and 285. No game in those 1,500 was a draw. Measured 2026-12-26 on bot `81e3c01`; the release adds a fix for a bot turn that could never end, which changed no
stored result in the regression samples (100 plain and 200 scripted games compared row for row). All games are bot against bot, so read
the numbers as tendencies, not proof of how people play.

## What changed in 0.4.8

Russia and Egypt start stronger: Moscow goes from 11 to 12 infantry, the Urals from 4 to 6, Siberia from 2 to 5 and
Egypt from 2 to 3. Bots land only with the boats they need and plan landings on neutrals. There is one loss order at
sea, and it uses the battleship's free hit. On the 0.4.7 baseline (run 189, research on, 1,050 games) the Axis won
73.5%; on 0.4.8 it won 54.1% on unseen seeds (run 219, 1,500 games).

## What changed in 0.4.9 (bot only)

The bots now play the victory-point game. When a side holds eight or more points, or in the last two rounds, a bot
counts what each side will hold at the round-end check after the seats still to move, and attacks, garrisons, buys
and stands to win there or to deny the other side. A bot that captures a victory territory keeps a unit that can hold
it. Against the 0.4.8 bot on the same 400 seeds the new bot is stronger as the Allies (Axis wins 46.75% against
52.75%) and not weaker as the Axis (57.0%). Bot turns are about 11% faster. Troops with no landing left may now stay
aboard a transport, which removes a stuck turn. The starting setup is unchanged from 0.4.8.

| Measure (bot `81e3c01`, 0.4.8 setup, unseen seeds) | Games | Axis wins |
|---|---|---|
| Bot games, research on (runs 276, 285) | 1,500 | 51.9% |
| Bot games, research off (run 286) | 400 | 58.25% |
| Scripted skilled openings, research on (runs 278, 284) | 1,000 | 62.2% |
| Scripted skilled openings, 0.4.8 bot, research on (runs 282, 283) | 400 | 64.25% |

The Axis reaches ten points at some seat's end in 30.3% of bot games (454 of 1,500), and the median round
it first happens is 12. It crosses to ten 601 times and the Allies take a point back before the round check 174 times
(29.0%; 14% on 0.4.8). The win rate is the same as 0.4.8's within the noise; what changed is how the bots fight over
the last points.

## The research equaliser

| Research | Games | Axis wins | Moscow falls | Berlin falls | Tokyo falls |
|---|---|---|---|---|---|
| On (default on web, iOS and Android) | 1,500 | 51.9% | 31.3% | 2.4% | 0.6% |
| Off (seeds 40001–40400) | 400 | 58.25% | 31.2% | 2.0% | 0.0% |
| On, the same 400 seeds | 400 | 54.75% | | | |

With research on, the default game is inside the 50–55% target on unseen seeds. Any balance figure must say which
mode it was measured in. On the 400 seeds both modes share, research off is 3.5 points better for the Axis, give or
take 6.2: with the new bot the gap is small and not established. With the 0.4.8 bot it was about 13 points (66.4%
against 53.7% on 1,000 shared seeds). The points-counting bot closed most of it, which fits where the gap was:
games in which no capital falls. Research off is reported, not targeted.

The cause of the gap still isn't measured. Breakthroughs are random (a roll of 2 or less on a d10). The bot tries
once a turn when it holds 30 or more credits and has fewer than 3 breakthroughs, and US research costs 4 instead
of 5. Check the cause before the help article explains it.

## Moscow decides the war (research on)

| Moscow | Games | Axis wins |
|---|---|---|
| Falls in rounds 1–4 | 56 | 94.6% |
| Falls in rounds 5–8 | 110 | 97.3% |
| Falls in round 9 or later | 304 | 93.4% |
| Never falls | 1,030 | 32.4% |

- Moscow falls in just under one game in three (470 of 1,500), and usually late. When it does, the Axis almost always
  wins, whenever it falls.
- Germany makes the capturing attack in about two of three of those games (316) and Japan in the rest (155; one game
  has a winning attack by each in the round Moscow fell). Japan is a real threat to Moscow as well as pressure from
  the east.
- With no capital lost at all (989 games), the Axis still wins 33.7%. Most of those wins (218 of 333) come at the
  turn limit, the rest by victory points.
- All games together end by victory points 799 times (Axis 427, Allies 372) and at the turn limit 701 times (Axis
  351, Allies 350).

## Berlin is rarely reached (research on)

| Berlin and Moscow | Games | Axis wins |
|---|---|---|
| Berlin holds | 1,464 | 52.9% |
| Berlin falls, Moscow never does | 34 | 2.9% |
| Moscow falls first, then Berlin | 0 | |
| Berlin falls first, then Moscow | 2 | 100.0% |

- The UK now does most of the attacking at Berlin: 45 battles, against 34 for Russia and 10 for the US. On 0.4.8 it
  was Russia.
- Losing Berlin almost always loses the war for the Axis, but it happens in under 3% of bot games. Too few games lose
  both Berlin and Moscow to say what follows.

## Other capitals

- Tokyo falls in 9 games of 1,500; the Axis lost all nine.
- London falls in 2 games, and the Axis won both. Washington never falls.

## Where the fighting happens

Counts are battles started in that place across the 1,500 games.

- Japan attacks most in the Russian Far East (6,019), Siberia (4,531), Interior China (2,406), Indochina (2,350),
  Thailand (2,274) and Burma (2,071). In the first three rounds it is busiest in the Far East, Interior China, the
  Philippines, Malaya, Siberia and the Bay of Bengal.
- Germany attacks most in Ukraine (3,926, most of them in the first three rounds), Denmark (2,841), Poland (2,780)
  and the Western Approaches (2,651), then Turkey (2,245), the Danube Basin (2,059) and the Caucasus (1,733).
- The US attacks most in France (1,628), Mexico (1,554, nearly all in the first three rounds) and Norway & Sweden
  (1,222), then Italy (956), the Russian Far East (799), Siberia (782) and the Japan Trench (750).
- The UK attacks most in Burma (2,749) and Iran (2,563), then the Central Mediterranean (1,692), the Baltic (1,671)
  and the Western Approaches (1,170).
- Russia attacks most in Ukraine (3,439), Siberia (2,747), Manchuria (1,863) and the Caucasus (1,348).
- The Central Pacific (57 battles) and the Western United States (2) stay quiet. The Hawaii sea zone sees 384 and the
  Pacific Coast 517.
- Russia's army value falls from 169 at the end of round 1 to 130 after round 2, and is not back above 169 until round
  9. Later rounds include only the games still going.

## Skilled play

Bot balance still overstates how even the game is for strong players. Strong play wins on the victory-point path
(Egypt, India, France, Italy) more often than through Moscow, and the Axis bot does not open that way.

- **Scripted openings.** When rounds 1–3 follow lines recorded from strong agent games
  (`packages/balance/openings/skilled-v2.json`), the Axis wins 62.2% of 1,000 unseen games with the 0.4.9 bot and
  64.25% of 400 with the 0.4.8 bot. It reaches ten points in 48.6% of those games, and the median first round
  is 9. The new bot's better defence of the last points recovers little of what a strong opening gains.
- **Agent positions.** Agents play all five seats for five rounds and bots finish each position 200 times. Sixteen
  matched pairs (the same seed on this setup and on the setup change below) split eight toward the Allies, six
  toward the Axis and two ties; one pair can swing by a hundred points, so this instrument cannot rank setups at
  this size.
- **The setup change that was not made.** One more tank in India and one infantry fewer in Siberia lowers the Axis
  to 54.8% under scripted openings (1,000 unseen games, same seeds) and leaves bot games level (52.3% against 51.9%
  on the same 1,500 seeds).
- **The Atlantic opening is not answered.** A research bot that sends Germany's four submarines against the US
  fleet in the Western Atlantic on turn 1 wins 72.5% of 400 games as the Axis on this setup. The 0.4.9 bots never
  made that strike in 4,000 plain games; strong players do. This is the first thing for the next balance cycle.
  The full record is in the 0.4.9 joint report (#317).

## Draft advice for the help article

To check against human play before publishing:

- **Germany:** Moscow is still the surest prize: take it and you almost always win. It isn't the only way, so take
  victory cities too and keep enough at home to hold Berlin.
- **Japan:** squeeze Russia from the east, and go on to Moscow if the road opens. Every Russian unit facing you is one
  fewer in front of Germany.
- **United States and United Kingdom:** bots rarely reach Berlin. Use landings to take France and Italy and to force
  Germany to keep troops at home, and don't leave Egypt and India thin.
- **Russia:** hold Moscow. While it stands, the Allies win about two games in three.
- **Everyone:** count the points before the round ends. Ten of fourteen wins at the round check, and a point taken
  back by a seat that moves later is the cheapest defence in the game.
- **Research:** with the 0.4.9 bot the gap between research on and off is a few points and not established. Don't
  tell players which side research favours until a larger run and its cause are measured.

## Refreshing these numbers

    node packages/balance/cli.mjs run --games 1500 --research --label "<release> balance"
    node packages/balance/cli.mjs run --games 1500 --label "<release> balance, research off"

Then query the `games` table: `winner` gives the win rates; `capitals_lost` (JSON like `{"R":4,"G":9}`, capital and
round) gives the capital rows. The `battles` table gives the attackers and locations.
