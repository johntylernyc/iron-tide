# Opus analysis: two five-Sonnet games on the 0.4.2 setup (seeds 501, 502)

Research was on. Each power was played by one Sonnet agent, with an Opus observer each round. Source files: `play045/base` (job scratch).
On the same setup the bots give the Axis **35.6%** (1,500 games). Moscow falls in 44.5% of those games and Berlin in 6.9%.

## 1. Results

**Game 1: Axis wins 9–5 at the turn limit.**
- The Allies led 8–5 by round 7 (the US took France, the UK took Interior China), then 9 with Coastal China in round 8.
- Germany retook France in round 8.
- **Rounds 12–13 turned the game.** Japan hit Interior China with 21 tanks, then took India and Burma (14 credits of loot), Indonesia in round 14 and the Caucasus via Iran in round 16.

**Game 2: Axis wins 7–6 at the turn limit.**
- Germany took the Baltic and Ukraine in round 1 and the Caucasus in round 2, all unopposed. The Axis led 7–6.
- In rounds 3–12 the Allies led at about 8–7. The Caucasus, Interior China and France each changed hands 3–8 times.
- **Round 13 turned it.** Germany retook France, where the US had left 8 tanks with no infantry screen, and retook the Caucasus, which Russia never countered.
- Japan took India in round 15. The US retook France in round 16, one round too late.

**Both games**
- The Allies sat 1–2 VP short through the midgame.
- No capital fell.
- Research was tried once in 32 seat-games, so in practice the agents played without it.

## 2. Arc and identities

Incomes in the order J / B / G / A / R.

| Game | Round 1 | Round 8 | Round 16 |
|---|---|---|---|
| 1 | 28/28/32/23/18 | 25/36/32/23/17 | 46/21/32/23/16 |
| 2 | 28/28/35/23/13 | 38/27/25/23/24 | 45/21/27/28/15 |

**The arc is inverted.** The Allies edged the midgame, the Axis won late, and there was no Allied late game.

- **Japan:** militant, but its income becomes extreme: 45–46 by round 16, 2.5–2.9 times Russia's.
- **US:** the ramp is too slow. Income stayed at 23–28, the first landing came in round 6–7, and the decisive one came in round 16 or never.
- **UK:** the glue in Asia only, until India fell. In both games 31–32 infantry sat in the United Kingdom all game.
- **Germany:** bled early in game 1 (about 22 units lost at Ukraine by round 4) but was strong early in game 2. It then turtled and never wore down.
- **Russia:** never collapsed, but sat as a passive infantry stack on 12–18 income. Not fun.

## 3. Skill against structure

### (a) Things the Axis agents did that the bots don't (candidate bot rules, #267)
1. **Bank for the neutral fee.** Keep at least 3 credits when a neutral VP is next door. Interior China fell in round 2 of game 2 because Japan had the credits; in game 1 it had spent everything.
2. **Fix the sealift.** Buy transports to match the tanks (9 by round 4), or buy a forward facility in Coastal China so 5 tanks a turn deploy at the front.
3. **Mass, then strike.** Wait for at least 90% odds on a VP territory: Interior China with 21 tanks, India at 97%. An attack made without checking the odds (3%) lost 3 tanks.
4. **Target VP and play the clock.** Prefer VP territories, and in the last three rounds play for the round-16 lead and garrison the VPs already held.
5. **Germany counters every beachhead at once.** It retook France in game 1 round 8, game 2 round 7 and game 2 round 13, and garrisoned Italy as soon as the US fleet appeared. It never threw itself at Moscow: Moscow fell in 0 of 2 games, against 44.5% of bot games.

### Allied agents underplayed
This inflates the Axis result, and it is a play effect, not a setup effect.
- The UK never used its home army.
- Russia held 37–44 infantry and never hit the Caucasus, or Poland and the Balkans with 2–3 defenders each.
- The US and UK never landed together.
- 12 UK units sat aboard US transports for six rounds.

### (b) Structural setup effects
1. **The India lane.** India (VP; 7 infantry, 1 artillery, 1 tank) is reached through Burma (1 infantry) from Interior China, a neutral VP held by 3 infantry next to Coastal China and Manchuria. India's facility pays loot, so taking it snowballs Japan.
2. **No UK Atlantic sealift.** The UK's only starting transport is in the E. Mediterranean, so its home army is stranded and Germany never wears down.
3. **US reach.** The North Atlantic has one US transport, and a round trip to France takes about 4 rounds. The US late game lands after round 16.
4. **Free Russian losses.** Ukraine (3 infantry, 2 artillery) and the Baltic (2 infantry) fall to Germany's 6 tanks plus air in round 1. Russia drops to 13 income.
5. **Thin German depth.** Poland and the Balkans (4 income each) were left empty and taken, an 8-income swing.
6. **The Allies start on 7 VP of the 10 needed,** which rewards a German turtle under the turn limit.

## 4. Proposed setup changes (Opus)

Every Allied nudge also lowers the bot rate, which is already 35.6%. Add the Japan and Germany behaviours above to the bots (#267) first, then re-measure.

| # | Edit | Direction | Why |
|---|---|---|---|
| 1 | `approaches`: +2 UK transports | Allies, moderate | Frees the UK home army: the UK becomes the glue in Europe, and Germany wears down. |
| 2 | `raj`: infantry 7→9, artillery 1→2; `irrawaddy`: infantry 1→2 | Allies, moderate | Breaks the late India swing and trims Japan's income. |
| 3 | `nw_atl`: US transports 1→2 | Allies, small | The first US wave lands about a round earlier. |
| 4 | `black_earth`: infantry 3→5 | Allies, small | No free Ukraine in round 1. Russia keeps about 18 income. |
| 5 | `vistula` and `danube`: infantry 2→3 each | Axis, small offset | Germany stays strong early, and the 8-income swing stops being free. |

## 5. Rule problems
**Truly broken: none.**

- **Mixed US/UK cargo works as designed. It is not a softlock.**
  - On its own turn, in attack moves, the UK can land its cargo from a US transport in the W. Mediterranean on France, Italy, Iberia or the Maghreb. The UK player believed Italy doesn't touch that zone.
  - In support moves it can only land on UK-held coast, and none borders that zone.
  - The US can't unload UK troops, and UK troops can't join a US attack, because only the active power's units move and attack.
  - **Follow-ups:** the rulebook could say this more plainly, and the seat tool should list the landing options for allied cargo.
- **Awkward but working:**
  - Aircraft were lost for lack of a landing. Land captured this turn is never a safe landing. The seat tool should warn, as the apps do.
  - The neutral fee needs 3 banked credits.
  - Empty transports can't sail in attack moves.
  - Transports carry 1 heavy unit plus 1 infantry, as designed.
- **Tool bug:** the seat tool's `undo` does nothing. This is not a game rule.
