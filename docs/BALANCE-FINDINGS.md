# Balance findings

What thousands of bot games say about how Iron Tide is won. This is the source for the player-facing help article
"How each power wins", aimed at new players. Keep it current: after every balance change (rules, setup, map or bot),
re-run the queries below on the new run and update the numbers and the date.

**Data:** the 0.4.9 release candidate (build `42c959b`: the starting setup of the 2026-12-27 candidate with new bot
replies), research on: balance runs 407, 409 and 411 together (seeds 46001–47500, never used for tuning). Run 413 is
the same build with research off (seeds 46001–46400). Forced openings were played on tuning seeds 1–400 and are
compared with the same build's plain games on those seeds (runs 400 and 404). The second unseen block and the
Atlantic, Egypt, Siberia and scripted-opening runs are the second analyst's; they are not in the balance database and
their figures come from the joint report. Unless a line says otherwise, numbers come from runs 407, 409 and 411. Two
games in those 1,500 were draws. Measured 2026-12-29. All games are bot against bot, so read the numbers as
tendencies, not proof of how people play. `findings.py` in the 0.4.9 joint report's folder prints the bot-game
figures below from a run id; `fun.py` and `style.py` there print the role table and the playstyle comparison.

## What changed in 0.4.8

Russia and Egypt start stronger: Moscow goes from 11 to 12 infantry, the Urals from 4 to 6, Siberia from 2 to 5 and
Egypt from 2 to 3. Bots land only with the boats they need and plan landings on neutrals. There is one loss order at
sea, and it uses the battleship's free hit. On the 0.4.7 baseline (run 189, research on, 1,050 games) the Axis won
73.5%; on 0.4.8 it won 54.1% on unseen seeds (run 219, 1,500 games).

## What changed in 0.4.9

**Starting position.** Two units start somewhere else. The US destroyer from the Pacific Coast starts in the Western
Atlantic with the battleship, carrier and transport, and Germany's Sargasso Sea submarine starts in the Baltic. In
0.4.8 Germany could send four submarines at that US fleet on its first turn, before the US had moved; with no
destroyer there they fired first every round and sank everything in 93% of tries. Now the submarines do not fire
first, US aircraft can hit them, and only three can reach: the strike sinks the fleet in 7% of tries and costs Germany
more than it sinks.

**Bots.** The bots play the victory-point game. When a side holds eight or more points, or in the last two rounds, a
bot counts what each side will hold at the round-end check after the seats still to move, and attacks, garrisons, buys
and stands to win there or to deny the other side. A bot that captures a victory territory keeps a unit that can hold
it. The Axis bots go for the points from the first round: they value the ground on the road to a victory territory,
mass at the head of that road, and strike an invasion fleet the forecast says they can sink. Troops with no landing
left may stay aboard a transport, which removes a stuck turn.

The Axis bots defend their capitals. When one enemy power's seaborne troops would take the capital, Germany and Japan
buy infantry for it, up to what the capital's factory can build. When a landing takes a victory city beside the
capital, the capital's army throws it back the same turn, if the capital still holds afterwards. A power whose capital
has fallen sends everything in reach to retake it.

The Russian bot answers a storm on Moscow. It keeps the garrison Moscow needs, buys infantry there while besieged, and
counterattacks the besieging stack only when the counterattack should clear it.

| Measure (build `42c959b`) | Games | Axis wins |
|---|---|---|
| Bot games, research on, unseen seeds (runs 407, 409, 411) | 1,500 | 48.7% |
| A second unseen block, run separately (seeds 54001–55000, not in the balance database) | 1,000 | 51.7% |
| Both blocks together | 2,500 | 49.9% |
| Bot games, research off, unseen seeds (run 413) | 400 | 62.75% |
| Research on, the same 400 seeds (run 407) | 400 | 47.25% |
| Germany's Atlantic strike forced every game, research on, tuning seeds 1–400 | 400 | 54.0% |
| The same 400 tuning seeds with no forced line (runs 400, 404) | 400 | 49.8% |

The first candidate moved only the destroyer. With the 2026-12-27 bots it gave 55.07% on unseen seeds (826 of 1,500,
run 360), one game above the target, and moving the submarine as well gave 50.07% (751 of 1,500). With the new bots,
on tuning seeds 1–400, the destroyer-only setup gives 58.8% (235 of 400, run 406) and the chosen setup 49.8% (199 of
400). The two setups now sit about nine points apart, one on each side of the 50–55% target.

The Axis reaches ten points at some seat's end in 34.3% of bot games (514 of 1,500; 24.3% in 0.4.8, 30.3% with the
first 0.4.9 bot and 39.7% on 2026-12-27), and the median round it first happens is 11. It crosses to ten 741 times
and the Allies take a point back before the round check 285 times (38.5%; 14.0% in 0.4.8). The Axis bot threatens the
win on points more often than in 0.4.8, and the Allied bot answers it more often.

## The research equaliser

| Research | Games | Axis wins | Moscow falls | Berlin falls | Tokyo falls |
|---|---|---|---|---|---|
| On (default on web, iOS and Android) | 1,500 | 48.7% | 11.5% | 3.4% | 0.2% |
| Off (seeds 46001–46400) | 400 | 62.75% | 13.0% | 2.2% | 0.2% |
| On, the same 400 seeds | 400 | 47.25% | 10.2% | 2.8% | 0.0% |

With research on, the default game sits at the lower edge of the 50–55% target on unseen seeds, or just under it.
This block gives 48.7% (731 of 1,500; 95% interval 46.2 to 51.3), 19 games short of 50%. A second block of 1,000 run
separately gives 51.7% (517; 48.6 to 54.8), inside the target. The 2,500 together give 49.9% (1,248; 48.0 to 51.9).
Any balance figure must say which mode it was measured in.

**Research off is not balanced.** The Axis wins 251 of 400 games with research off and 189 of the same 400 seeds with
it on: research off is 15.5 points better for the Axis, give or take 6.2 (paired, 95%: +9.3 to +21.7). That is well
outside the 50–55% target. On 2026-12-27 the gap measured 3.0 points, give or take 6.3, and was not established; in
0.4.8 it was about 13 points over 1,000 seeds. Research off is reported, not targeted.

Moscow falls about as often either way (52 games of 400 with research off, 41 with it on), so most of the gap comes
from games where no capital falls: the Axis wins 200 of 338 of those with research off (59.2%) and 151 of 348 with it
on (43.4%).

The cause of the gap still isn't measured. Breakthroughs are random (a roll of 2 or less on a d10). The bot tries
once a turn when it holds 30 or more credits and has fewer than 3 breakthroughs, and US research costs 4 instead
of 5. Check the cause before the help article explains it.

## Moscow still decides most wars, but not all (research on)

| Moscow | Games | Axis wins |
|---|---|---|
| Falls in rounds 1–4 | 15 | 80.0% |
| Falls in rounds 5–8 | 12 | 100.0% |
| Falls in round 9 or later | 146 | 91.1% |
| Never falls | 1,327 | 43.3% |

- Moscow falls in about one game in nine (173 of 1,500; it was just under one in five on 2026-12-27 and just under
  one in three in 0.4.8), and usually late: 146 of the 173 in round 9 or later. When it does, the Axis wins about
  nine times in ten (157 of 173).
- Germany makes the capturing attack in three of five of those games (104) and Japan in the rest (69).
- **The Axis does not need Moscow.** While Moscow stands the Axis still wins 43.3% (574 of 1,327; 36.5% in 0.4.8).
  With no capital lost at all (1,274 games) it wins 44.7%, and three in five of those wins (340 of 570) come on
  victory points, not at the turn limit. In 0.4.8 three in four of them came at the turn limit (283 of 373).
- All games together end by victory points 851 times (Axis 456, Allies 395) and at the turn limit 649 times (Axis
  275, Allies 372, and the two draws).

## Berlin is rarely reached (research on)

| Berlin and Moscow | Games | Axis wins |
|---|---|---|
| Berlin holds | 1,449 | 50.2% |
| Berlin falls, Moscow never does | 51 | 7.8% |
| Moscow falls first, then Berlin | 0 | |
| Berlin falls first, then Moscow | 0 | |

- Russia and the UK do most of the attacking at Berlin: 46 battles for Russia, 43 for the UK and 8 for the US.
  Russia makes the capture in 35 of the 51 games, the UK in 12 and the US in 4.
- Berlin falls in 3.4% of bot games (51 of 1,500; 2.5% on 2026-12-27), and late: in round 9 or later in 43 of the
  51, and by round 6 in 2.
- Losing Berlin nearly always loses the war for the Axis (47 of the 51 games). In the other four it fell in round 9
  or later and the Axis still won, three at the turn limit and one on victory points. The German bot now fights for
  its capital: it attacked an occupied Berlin 16 times and won 14 of those battles.
- **Strong players did not take Berlin early on this build.** In twelve five-seat agent games on the 2026-12-27
  candidates, Germany did not hold Berlin at the end of round 5 in five. On this build it held Berlin in all twelve.
  A British landing on Berlin forced on every bot game took the city in 66 games of 100 against the old Axis bot and
  in none of 400 against this one. See "Skilled play" below.

## Other capitals

- Tokyo falls in 3 games of 1,500; the Allies won all three.
- Washington and London never fall.

## Where the fighting happens

Counts are battles started in that place across the 1,500 games.

- Japan attacks most in the Russian Far East (5,672), Siberia (4,781), Interior China (2,457), Burma (2,351),
  Indochina (2,225) and Thailand (2,146). In the first three rounds it is busiest in the Far East, Burma, Interior
  China, the Philippines, Malaya and Siberia.
- Germany attacks most in Ukraine (3,668, most of them in the first three rounds), Denmark (3,048), Poland (2,874),
  Turkey (2,396) and the Western Approaches (2,078), then the Danube Basin (1,977), France (1,876) and the Caucasus
  (1,755). Its Atlantic submarines hunt in the Tropical Atlantic (1,057 battles in the first three rounds) instead
  of striking the US fleet.
- The US attacks most in France (1,820), Mexico (1,568, nearly all in the first three rounds), Italy (1,181) and
  Norway & Sweden (901), and fights 876 battles in the Tropical Atlantic in the first three rounds, where its
  destroyer meets those submarines.
- The UK attacks most in Burma (2,542) and Iran (2,324), then the Baltic (1,801), the Central Mediterranean (1,663),
  Interior China (1,042) and the Western Approaches (996).
- Russia attacks most in Ukraine (3,604), Siberia (3,187), Manchuria (1,851) and the Caucasus (1,626).
- The Central Pacific (36 battles) and the Western United States (none) stay quiet. The Hawaii sea zone sees 320 and
  the Pacific Coast 606.
- Russia's army value falls from 170 at the end of round 1 to 130 after round 2, and is back above 170 by round 7
  (round 9 in 0.4.8). Later rounds include only the games still going.

## Every power keeps a part (bot games, against 0.4.8's run 219)

| Power | Capital lost by round 6 | Under half its starting income at round 8 | Turns in rounds 2–8 with an attack |
|---|---|---|---|
| Japan | 0.1% (0.1%) | 0.0% (0.0%) | 98.8% (97.9%) |
| United Kingdom | 0.0% (0.0%) | 1.6% (0.7%) | 67.1% (68.1%) |
| Germany | 0.1% (0.1%) | 7.8% (10.3%) | 89.4% (87.2%) |
| United States | 0.0% (0.0%) | 0.0% (0.0%) | 68.2% (71.8%) |
| Russia | 1.3% (7.8%) | 6.1% (15.9%) | 75.4% (68.4%) |

0.4.8 in brackets. By the end of the game Russia has lost its capital in 11.5% of games (31.9% in 0.4.8) and Germany
in 3.4% (2.2%). What each power buys is close to 0.4.8: the share of credits by unit type moves by 3 points or less,
except for the UK (transports 18% from 15%, tanks 31% from 36%) and Russia (tanks 55% from 59%). Each power's two
busiest theatres are the same as in 0.4.8. The largest move is in the Atlantic: in rounds 1–8 the US fights 7% of
its battles in the Tropical Atlantic, from none, and Germany 1% in the Central Atlantic, from 7%.

## Skilled play

Bot balance still overstates how even the game is for strong players: scripted strong openings and agent games both
lean Axis. Three openings that decided bot games in the first three rounds are now answered. Forced openings are
played on every game of tuning seeds 1–400, with the bots playing everything else, and compared with the same build's
plain games on those seeds (199 Axis wins of 400). Brackets are 95% intervals.

- **The Atlantic opening is answered.** In 0.4.8, forcing Germany's four-submarine strike on every game moved bot
  results 31 points toward the Axis (77 of 100 against 46). On this build the forced strike gives 216 of 400:
  +4.25 points [−2.1, +10.6].
- **The rush on Moscow is answered.** A survey of 35 forced openings on the 0.4.8 setup found that the large ones
  come down to Moscow on Germany's second or third turn (a tank column through Ukraine, a landing from the Baltic,
  or Japan's first-turn attack on Siberia, which pulls the Russian bot east) and Egypt on Germany's third turn
  through neutral Turkey and the Levant. A forced German tank rush was worth 27 points to the Axis before Russia's
  reply (73 of 100 on the 0.4.8 setup). It now gives 200 of 400: +0.25 [−6.1, +6.6]. Moscow is lost by round 3 in 3
  of those 400 games and by round 6 in 9 (2 and 6 in plain games).
- **Japan's Siberia diversion is small for the result and real for Moscow.** Forced, it gives 213 of 400:
  +3.5 [−3.4, +10.4]. Moscow is lost by round 6 in 30 of the 400, against 6 in plain games.
- **Egypt through Turkey is still open.** Germany's forced march through Turkey to Egypt gives 239 of 400 (59.8%):
  +10.0 [+3.5, +16.6].
- **A British landing in round 3 no longer takes Berlin, and is still a strong opening.** Britain buys three
  destroyers in round 1 and five transports in round 2, then lands twelve land units with two fighters in round 3,
  on Berlin if the odds are 65% or better and otherwise on France. Against the 2026-12-27 bots (100 tuning games)
  it took Berlin in 66 games and cost the Axis 30 points (23 wins against 53). On this build Germany sees the
  transports and buys infantry, and Britain's odds check sends the landing to France (386 of 400 games). Berlin does
  not fall by round 6 in any of the 400. Germany wins the battle for France on its next turn in 370 of the 386. The
  opening as a whole still costs the Axis 18.75 points [−25.2, −12.3] (124 of 400): France's garrison is lost,
  Germany spends a turn's money on infantry instead of tanks, and its army is worth 166 at round 4 against 195 in
  plain games. What was fixed is the loss of the capital. What remains is a good Allied opening that the Axis bot
  answers at a cost.
- **Agent games.** Five agents played all five seats for five rounds in twelve games on this build. Germany held
  Berlin at the end of round 5 in all twelve (on the 2026-12-27 candidates it did not in five of twelve). In one
  game Britain tried the Berlin landing at 27% and lost all eight units. Russia did not hold Moscow at the end of
  round 5 in one game (taken in round 3, after a failed Russian attack at 30% left two infantry in it) and lost and
  retook it in another. Japan, the UK and the US kept their capitals in every game. Three games were decided inside
  five rounds: the Axis won two (in rounds 3 and 5), both on ten points with no capital taken, and the Allies won
  one (in round 5). In the nine still open the Axis led on points in six, the Allies in two, and one was level. The
  agents can see what the bot would do and can hand a phase to it. How much the German agents leaned on the new bot
  was not measured, so the cause of Berlin holding is not established; the count is.
- **A control on the 0.4.8 start** (six agent games played the same day, on the seeds of the first six candidate
  games): Germany did not hold Berlin at the end of round 5 in two of the six, and Russia did not hold Moscow in one
  and lost and retook it in two. One game was decided (the Axis, in round 4); in the five still open the Axis led in
  two, the Allies in one, and two were level. Capitals fall some of the time when five strong players meet, on
  either setup. That is one of the ways a game can go, not a fault by itself.
- **Scripted strong-Axis openings** (`packages/balance/openings/skilled-v2.json`): 62.0% Axis of 400 on this build
  (248 games; [57.2, 66.6]), about where the 2026-12-27 bots stood (62.75%). Moscow falls by round 6 in 127 of the
  400. In 101 of those the script also gave Russia a line that sends Moscow's army out, which the bot's reply cannot
  undo.

The full record is in the 0.4.9 joint reports (#317).

## Draft advice for the help article

To check against human play before publishing:

- **Germany:** taking Moscow still wins about nine games in ten, but it falls in about one game in nine, and you can
  win without it: take victory cities, and keep enough at home to hold Berlin. When transports gather within reach
  of Berlin, buy infantry there, and throw a landing in France back at once. Your Atlantic submarines should hunt
  transports; the US fleet has an escort.
- **Japan:** squeeze Russia from the east, and go on to Moscow if the road opens. Every Russian unit facing you is one
  fewer in front of Germany. India and Egypt are victory points: in the two agent games the Axis won, Japan held
  both and no capital was taken.
- **United States and United Kingdom:** Berlin almost never falls early in bot games (by round 6 in 2 of 1,500), and
  it did not in the twelve agent games on this build. Land in France and Italy: an early British landing in France
  is the strongest Allied opening measured, even though Germany usually wins France back the next turn. Attack
  Berlin only at good odds. Don't leave Egypt and India thin, and watch Turkey.
- **Russia:** hold Moscow. Count what Germany can bring next turn before you send anything east, and don't empty
  Moscow for an attack at long odds.
- **Everyone:** count the points before the round ends. Ten of fourteen wins at the round check, and a point taken
  back by a seat that moves later is the cheapest defence in the game.
- **Research:** the default game, with research on, is the balanced one. In bot games with research off the Axis
  wins about 15 points more often (400 games). Don't explain why until the cause is measured.
