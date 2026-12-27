# Balance findings

What thousands of bot games say about how Iron Tide is won. This is the source for the player-facing help article
"How each power wins", aimed at new players. Keep it current: after every balance change (rules, setup, map or bot),
re-run the queries below on the new run and update the numbers and the date.

**Data:** the 0.4.9 build (`75d71c0`: the bots and starting setup of the 0.4.9 candidate), research on: balance runs 362 and 364
together (seeds 44001–45500, never used for tuning). Run 366 is the same build with research off and run 365 the same
build with Germany's Atlantic submarine strike forced on every game (both on seeds 44001–44400). Unless a line says
otherwise, numbers come from runs 362 and 364. One game in those 1,500 was a draw. Measured 2026-12-27. All games are
bot against bot, so read the numbers as tendencies, not proof of how people play. `findings.py` in the 0.4.9 joint
report's folder prints every figure below from a run id.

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

| Measure (build `75d71c0`, unseen seeds) | Games | Axis wins |
|---|---|---|
| Bot games, research on (runs 362, 364) | 1,500 | 50.1% |
| Bot games, research off (run 366) | 400 | 54.75% |
| Germany's Atlantic strike forced every game, research on (run 365) | 400 | 51.25% |
| The same 400 seeds with no forced line (run 362) | 400 | 51.75% |

The first candidate moved only the destroyer. On unseen seeds it gave 55.07% (826 of 1,500, run 360), one game above
the target, with a second block of 1,000 at 54.8%; the forced strike was still worth 7 points on 400 tuning games.
Moving the submarine as well was the fallback named before those seeds were opened. The two setups sit about five
points apart, one at each edge of the 50–55% target.

The Axis reaches ten points at some seat's end in 39.7% of bot games (595 of 1,500; 30.3% with the earlier 0.4.9
bot), and the median round it first happens is 11. It crosses to ten 876 times and the Allies take a point back
before the round check 344 times (39.3%). The Axis bot now threatens the win on points far more often, and the Allied
bot answers it more often.

## The research equaliser

| Research | Games | Axis wins | Moscow falls | Berlin falls | Tokyo falls |
|---|---|---|---|---|---|
| On (default on web, iOS and Android) | 1,500 | 50.1% | 18.9% | 2.5% | 0.2% |
| Off (seeds 44001–44400) | 400 | 54.75% | 19.8% | 1.8% | 0.0% |
| On, the same 400 seeds | 400 | 51.75% | | | |

With research on, the default game is inside the 50–55% target on unseen seeds, at its lower edge. Any balance figure
must say which mode it was measured in. On the 400 seeds both modes share, research off is 3.0 points better for the Axis, give or take 6.3: the gap is small and not established, as with the earlier 0.4.9 bot. Research off is reported, not targeted.

The cause of the gap still isn't measured. Breakthroughs are random (a roll of 2 or less on a d10). The bot tries
once a turn when it holds 30 or more credits and has fewer than 3 breakthroughs, and US research costs 4 instead
of 5. Check the cause before the help article explains it.

## Moscow still decides most wars, but not all (research on)

| Moscow | Games | Axis wins |
|---|---|---|
| Falls in rounds 1–4 | 27 | 92.6% |
| Falls in rounds 5–8 | 51 | 84.3% |
| Falls in round 9 or later | 206 | 89.8% |
| Never falls | 1,216 | 41.0% |

- Moscow falls in under one game in five (284 of 1,500; it was just under one in three in 0.4.8), and usually late.
  When it does, the Axis wins about nine times in ten.
- Germany makes the capturing attack in about two of three of those games (192) and Japan in the rest (94; two games
  have a winning attack by each in the round Moscow fell).
- **The Axis no longer needs Moscow.** While Moscow stands the Axis still wins 41.0% (32.4% before). With no capital
  lost at all (1,177 games) it wins 42.1%, and two thirds of those wins (327 of 496) come on victory points, not at
  the turn limit. In 0.4.8 it was the other way round.
- All games together end by victory points 969 times (Axis 532, Allies 437) and at the turn limit 530 times (Axis
  219, Allies 310). One game ended with a side holding no factory.

## Berlin is rarely reached (research on)

| Berlin and Moscow | Games | Axis wins |
|---|---|---|
| Berlin holds | 1,463 | 51.3% |
| Berlin falls, Moscow never does | 36 | 0.0% |
| Moscow falls first, then Berlin | 1 | 0.0% |
| Berlin falls first, then Moscow | 0 | |

- The UK does most of the attacking at Berlin: 46 battles, against 32 for Russia and 11 for the US.
- Losing Berlin loses the war for the Axis (all 37 games), but it happens in 2.5% of bot games.
- **Strong players reach Berlin far more often than bots do.** In eight five-seat agent games on the new Atlantic,
  Berlin fell in round 5 in three: a British landing that fails still strips the garrison, and the US or Russia
  attacks before Germany can rebuild. See "Skilled play" below.

## Other capitals

- Tokyo falls in 3 games of 1,500; the Allies won two of them.
- Washington falls in 1 game, and the Axis won it. London never falls.

## Where the fighting happens

Counts are battles started in that place across the 1,500 games.

- Japan attacks most in the Russian Far East (5,533), Siberia (4,532), Interior China (2,359), Burma (2,211),
  Indochina (2,150) and Thailand (2,040). In the first three rounds it is busiest in the Far East, Burma, Interior
  China, the Philippines, Malaya and the Bay of Bengal.
- Germany attacks most in Ukraine (3,640, most of them in the first three rounds), Denmark (2,908), Poland (2,674),
  Turkey (2,462) and the Western Approaches (2,047), then the Danube Basin (1,765), the Caucasus (1,681) and France
  (1,641). Its Atlantic submarines now hunt in the Tropical Atlantic (1,032 battles in the first three rounds) instead
  of striking the US fleet.
- The US attacks most in France (1,734), Mexico (1,542, nearly all in the first three rounds), Italy (959) and Norway
  & Sweden (876), and fights 868 early battles in the Tropical Atlantic, where its destroyer meets those submarines.
- The UK attacks most in Burma (2,193) and Iran (2,173), then the Baltic (1,781), the Central Mediterranean (1,669)
  and the Western Approaches (1,031).
- Russia attacks most in Ukraine (3,467), Siberia (3,121), Manchuria (1,775) and the Caucasus (1,564).
- The Central Pacific (55 battles) and the Western United States (1) stay quiet. The Hawaii sea zone sees 281 and the
  Pacific Coast 553.
- Russia's army value falls from 170 at the end of round 1 to 131 after round 2, and is back above 170 by round 7
  (round 9 in 0.4.8). Later rounds include only the games still going.

## Every power keeps a part (bot games, against 0.4.8's run 219)

| Power | Capital lost by round 6 | Under half its starting income at round 8 | Turns in rounds 2–8 with an attack |
|---|---|---|---|
| Japan | 0.0% (0.1%) | 0.0% (0.0%) | 98.5% (97.9%) |
| United Kingdom | 0.0% (0.0%) | 1.5% (0.7%) | 66.2% (68.1%) |
| Germany | 0.0% (0.1%) | 12.2% (10.3%) | 86.7% (87.2%) |
| United States | 0.0% (0.0%) | 0.0% (0.0%) | 70.7% (71.8%) |
| Russia | 3.7% (7.8%) | 8.6% (15.9%) | 72.9% (68.4%) |

0.4.8 in brackets. What each power buys and where it fights is close to 0.4.8: the share of credits by unit type
moves by 3 points or less for every power but the UK (more transports, fewer tanks), and each power's five busiest
theatres are the same.

## Skilled play

Bot balance still overstates how even and how slow the game is for strong players.

- **The Atlantic opening is answered.** In 0.4.8, forcing Germany's four-submarine strike on every game moved bot
  results 31 points toward the Axis (77 of 100 against 46). On the 0.4.9 setup the same forced strike gives
  51.25% of 400 unseen games against 51.75% on the same seeds without it.
- **Two holes remain against a defender that does not react.** A survey of 35 forced openings on the 0.4.8 setup
  found that the large ones come down to Moscow on Germany's second or third turn (a tank column through Ukraine, a
  landing from the Baltic, or Japan's first-turn attack on Siberia, which pulls the Russian bot east) and Egypt on
  Germany's third turn through neutral Turkey and the Levant. Each is worth 25 to 44 points when forced. No starting
  garrison of a sensible size closes either. A bot reply that holds Moscow exists and is not yet in the game.
- **Agent games.** Five agents played all five seats for five rounds in twelve games on the new Atlantic.
  By side they were even: the Axis won three (all in round 4) and led two, the Allies won one and led five, and one
  was level. But the games were fast and someone was usually knocked out: Germany did not hold Berlin at the end of
  round 5 in five of the twelve, and Russia did not hold Moscow in two. In 28 such games on the 0.4.8 Atlantic the
  day before, Berlin was lost in one and Moscow in five. With the US fleet alive, American troops reach France in
  round 3, and a British landing on Berlin that fails still strips the garrison for the US or Russia. This is why
  0.4.9 was not released on the day it was measured; see the joint report.
- **A British landing on Berlin in round 3 beats the new Axis bot.** Forced on every game (100 tuning games) it
  takes Berlin about as often against the old Axis bot as against the new one (63 and 66 games), but the old bot
  counterattacks and retakes it (58 of 63) while the new one usually does not try (23 of 66), and the Axis wins 23
  games against 53 without the line. The new bot values the road to the victory territories and marches its
  eastern troops on, so only France's garrison can reach Berlin, and no bot strips a victory city's guard even
  for its own capital. A first fix (research branch `balance/049o-capital-retake`) retakes Berlin in 62 of 66 and
  brings the Axis back to 36 wins, but France then falls in a third of those games. This is a bot fault to fix
  before 0.4.9 ships; against the previous Axis bot the same line gained nothing.
- **A control on the 0.4.8 start** (the same six agent games, same seeds): Berlin held in all six, Moscow lost in two,
  and the Axis ahead in four. The new Atlantic evens the sides and moves the knockout from Russia to Germany.
- **Scripted strong-Axis openings** (`packages/balance/openings/skilled-v2.json`): 62.75% Axis of 400 on this build,
  about where the earlier 0.4.9 bot stood (62.2%).

The full record is in the 0.4.9 joint report (#317).

## Draft advice for the help article

To check against human play before publishing:

- **Germany:** Moscow is still the surest prize, but you can now win without it: take victory cities, and keep
  enough at home to hold Berlin. Your Atlantic submarines should hunt transports; the US fleet has an escort.
- **Japan:** squeeze Russia from the east, and go on to Moscow if the road opens. Every Russian unit facing you is one
  fewer in front of Germany.
- **United States and United Kingdom:** bots rarely reach Berlin, but strong players do: land in France and Italy,
  and remember that an attack on Berlin that fails still weakens it for the ally who moves next. Don't leave Egypt
  and India thin, and watch Turkey.
- **Russia:** hold Moscow. Count what Germany can bring next turn before you send anything east.
- **Everyone:** count the points before the round ends. Ten of fourteen wins at the round check, and a point taken
  back by a seat that moves later is the cheapest defence in the game.
- **Research:** don't tell players which side research favours until a larger run and its cause are measured.
