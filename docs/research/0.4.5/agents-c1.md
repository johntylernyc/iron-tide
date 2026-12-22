# Opus analysis: 4 five-agent games on C1 med-road (seeds 521–524)

Research was on, and the agents played a frozen checkout at 4458449. **The Axis won all four at the turn limit, each by one VP:**
- 521: 8–6.
- 522: 7–7, won on income 69–62.
- 523: Axis 8 VP.
- 524: 8–6.

## How the Axis won
The Axis starts with Germany, France, Italy, Japan and Coastal China. Japan then takes the free neutral VPs Interior China and Indonesia, which levels the count at 7–7. From there, one flipped Allied VP wins at the turn limit.

| Seed | Axis gained | Carried by | Deciding flip |
|---|---|---|---|
| 521 | Egypt, Interior China, Indonesia | Japan + Germany | Egypt, taken in R16 by the `med_c` transport (1 tank + 1 infantry) |
| 522 | Moscow (R6), Caucasus, Egypt (R10, Med lift), Indonesia; lost Italy and both China VPs | Germany | Russia down to 2 income: the income tiebreak 69–62 |
| 523 | India (R11), Interior China, Indonesia | Japan (50 income) | India |
| 524 | India (R14), Interior China, Indonesia | Japan (51 income) | India |

**India** fell in 2 of 4 games, in R11 and R14. On the baseline it fell in 5 of 5, between R8 and R15. The extra infantry delayed Japan, and India held twice.

**Iran and Kazakhstan.** Iran fell only after India, in R14–R15. Kazakhstan was never attacked. So the garrisons pushed Japan's road west past the useful window. In 523 Germany came round the back instead, through Turkey (`anatolian_plateau`, 2 infantry) into the Caucasus.

**The Med transport** sat idle for 9–15 rounds. Used late, it took Egypt three times, and decided two games (521 and 522). The Italy boost held Italy in 3 of 4 games.

## C1 compared with s-struct-med (1–3)
The gap is suggestive, not proof: Fisher p ≈ 0.07.

Likely drivers, both in s-struct-med but not in C1:
- **Burma +1 infantry and India +1 artillery.** The artillery gives the UK counterattacks from India.
- **Ukraine +2 infantry.** This probably explains 522, where Moscow fell in R6.

Not the driver: the UK and US transports. Agents left them unused.

## Arc and identities
Incomes, Axis/Allies:

| Seed | R1 | R4 | R8 | R12 | R16 |
|---|---|---|---|---|---|
| 521 | 60/69 | 67/64 | 62/72 | 67/67 | 77/58 |
| 522 | 60/69 | 65/68 | 69/58 | 69/62 | 69/62 |
| 523 | 62/67 | 68/67 | 72/67 | 79/66 | 84/63 |
| 524 | 61/68 | 71/59 | 75/63 | 77/63 | 80/63 |

**The arc is inverted again.** In three games Germany lost 6 tanks in Ukraine in R1, so the early game was even or Allied. Then the midgame stalled at 7–7, and the Axis won late.

| Power | What happened |
|---|---|
| Japan | Reached 50–51 income in 523 and 524, which is extreme. |
| Germany | Never wore down. |
| US | Flat at 21–25 all game. |
| UK | Its home army sat idle. |
| Russia | Collapsed once (522). Otherwise passive. |

## Smallest next change: C4 = C1 + Egypt 1→2 infantry + Burma 1→2 infantry
- **Egypt** answers the Med lift that decided two games. Session 1 already said to add it if the Axis won 3 or more of 4.
- **Burma** is the cheapest piece of s-struct and slows Japan's timing on India.
- **Expected effect on bots:** about −1 to −3 points.
- **Avoid:** Allied transports (C2: −17 in bots), and Ukraine +2.
- **If the Axis still leads in skilled play:** Turkey 2→3 infantry.

## Rules
**The sub stand-off is a known gap, not broken.** The engage order is being tested on `research/045-engage`.
- UK agents tried to attack a sub in their own zone by "moving to their own zone" 6 to 12 times per game. It never started a battle.
- The protected German sub in `med_e`, together with the new `med_c` destroyer, wiped out the UK fleet in 523.

**To reproduce:** moving into a zone that holds only an enemy sub and a transport started no battle (522, R5–R8).

**Tool problems:**
- undo does nothing;
- a 16-tank UK move hung for over 120 s;
- `state` after game over;
- the US transport deploy goes to the Pacific.

**Design notes:**
- Russia moves last and can undo the Axis's 10th VP.
- Liberation loot is large (24 credits).
- The turn-limit VP lead rewards an Axis that stalls at 7–7 + 1.
