## 0.4.5 balance research, session 1: findings (2026-12-22)

**How the session ran**
- **Bots:** 15 setup variants, 1,000 games each, with research on. The seeds match the 0.4.2 baseline (run 58).
- **Agents:** 9 five-agent games, with one Claude Sonnet agent per power and an Opus observer each round: 5 on the 0.4.2 setup and 4 on a candidate setup.
- **Analysis:** Opus analysed the agent games and the bot data together.
- **What changed:** starting positions only. The 0.4.2 rules are unchanged.
- **Where it lives:** branch `research/045-balance`, folder `docs/research/0.4.5/`:
  - `variants/`: the exact edits;
  - `bot-table.txt`;
  - `agents-baseline.md` and `agents-batch2-3.md`: the analyses;
  - `scripts/`.

### 1. Summary
- **The bots and the agents disagree about the 0.4.2 setup.** The bots give the Axis **36%**. Agent players won **5 of 5** as the Axis.
- **A candidate with a stronger India swung the agents the other way:** the Allies won 3–1 on s-struct-med. Yet the bots on that setup barely moved, from 36% to 34%.
- **Most of the gap is how the bots play, not the setup.**
  - The bots' Germany throws itself at Moscow.
  - Neither Axis bot banks money for the neutral fee, masses before attacking, or plays for VP near the turn limit.
  - The bots do use extra transports and the Mediterranean ships, which the agents ignore.
- **One real setup problem shows in every Japan-carried agent win:** Japan's open road west, through India, then **Iran** (`iranian_plateau`) and **Kazakhstan** (`steppe_khanate`).
- **Recommendation:** make **C1 "med-road"** the candidate.
  - Bots: **46.1%**, with the best fit to the arc and the power identities.
  - Then code the #267 bot behaviours before tuning the last few points toward 50–55%.
  - C3 reaches **55.3%**, but only by cutting the US further. Keep it as a fallback.

### 2. Bot sweep
1,000 games each, research on, same seeds as the baseline.

| Variant | Edits | Axis % (±95%) | Δ baseline | Moscow falls | Axis % of games ending by R8 | Axis % at turn limit | Russia ≤5 income at R4 | Income gap R8 |
|---|---|---|---|---|---|---|---|---|
| **Baseline 0.4.2** | — | **36.1** | — | 44.8 | 4% | 49 | 8 | 21 |
| g-east | Germany's eastern front +2 inf, +1 art, +2 tanks | 71.9 ±2.8 | +35.8 | 85.4 | 50% | 67 | 59 | 42 |
| g-home | Germany +3 inf, +1 tank | 63.6 ±3.0 | +27.5 | 76.6 | 41% | 62 | 46 | 35 |
| j-aggr | Manchuria +2 inf, +1 tank; +1 Japanese transport | 60.2 ±3.0 | +24.1 | 70.1 | 72% | 57 | 24 | 31 |
| g-med | Italy +2 inf, +1 tank; German transport + destroyer in `med_c` | 53.9 ±3.1 | +17.8 | 63.7 | 21% | 60 | 28 | 25 |
| m-med-lite | Italy +1 inf, +1 tank; German transport | 51.0 ±3.1 | +14.9 | 61.2 | 22% | 56 | 24 | 24 |
| c-allied-trim | a-slow + b-thin | 47.1 ±3.1 | +11.0 | 56.7 | 18% | 53 | 15 | 24 |
| **C1 med-road** | g-med + Iran, Kazakhstan and India +2 inf each | **46.1 ±3.1** | +10.0 | 46.2 | **67%** | 46 | 19 | 22 |
| b-thin | UK −2 inf India, −1 tank Britain, −1 destroyer | 44.9 ±3.1 | +8.8 | 50.9 | 25% | 54 | 14 | 22 |
| a-slow | US −4 inf, −1 art, −1 destroyer | 43.0 ±3.1 | +6.9 | 55.6 | 16% | 49 | 12 | 22 |
| m-split-rus | Italy +1 tank, German transport, Manchuria +1 inf; Russia +3 inf | 34.8 ±3.0 | −1.3 | 40.9 | 10% | 47 | 8 | 19 |
| s-struct-med | s-struct + g-med | 33.6 ±2.9 | −2.5 | 50.4 | 0% | 47 | 9 | 26 |
| s-struct | +2 UK transports, +1 US transport; India, Burma, Ukraine, Poland and Balkans infantry | 23.5 ±2.6 | −12.6 | 32.8 | 1% | 45 | 3 | 23 |
| C2 | C1 + 2 UK transports in `approaches` | 29.0 ±2.8 | −7.1 | 27.5 | 5% | 38 | 2 | 19 |
| **C3** | C1 + a-slow | **55.3 ±3.1** | +19.2 | 53.2 | 61% | 55 | 19 | 24 |

Berlin falls in 2–10% of games and Tokyo in under 1%. London never falls.

**Bot lesson:** the bots react very strongly to the setup.
- About 25–40 credits of extra Axis units move them 18–36 points.
- Most Axis boosts win by breaking Russia early. g-med leaves Russia with **0** income at round 16. That works against the arc.
- Trimming the Allies moves the bots more gently and keeps Russia healthier.

### 3. Agent results

**0.4.2 setup: Axis 5–0 (seeds 501–505).**
- Japan carried four of the five games. The pattern:
  - take the free neutral VPs (Interior China, Indonesia);
  - take India in rounds 8–13;
  - go through **Iran** to the Caucasus, or through Levant to Egypt.
- Japan reached 45–57 income. Russia had 3–18.
- In seed 502 Germany decided it, by retaking France and the Caucasus in round 13.
- **The arc is inverted:** the Allies edged the midgame, and the Axis won late.
- **Allied underplay inflated the Axis wins:**
  - 25–32 UK infantry sat in Britain all game;
  - Russia sat on infantry stacks;
  - the US was slow, and once left 17 units idle on its Pacific coast.

**s-struct-med (Opus's structural fixes + g-med): Allies 3–1 (seeds 511–514).** Bots on the same setup: 33.6%.
- **511, Allies 9–5 at the turn limit.** The bigger India garrison held, and the UK reached 41–45 income, which is too strong for "glue".
- **512, Axis 10 VP in round 12.** Japan built a facility in Manchuria and took India in round 10. It then opened a **second road through Kazakhstan** and Iran, and took the Caucasus with 30 tanks.
- **513, Allies on the round-16 tiebreak.**
  - Japan took Burma, India and Indonesia, and Europe froze into infantry walls.
  - VP were level at 7–7. Russia's last-turn capture of the Balkans gave the Allies the income tiebreak.
- **514, Allies 10 VP in round 13.** India's facility let the UK win the China back-and-forth, and the US retook France.
- The extra UK and US transports, the Ukraine infantry and the German Mediterranean ships had almost no effect in agent play.
- **What moved skilled play was India.** With its bigger garrison and the Burma infantry, the Axis went from 5–0 to 1–3. So the structural edits swing skilled play hard toward the Allies, while barely changing the bots (36 → 34%).

### 4. Why bots and agents disagree

**Gaps in how the bots play (#267):**
- **Germany suicides into Moscow.** Moscow falls in 45% of bot games, against 2 of 9 finished agent games. Skilled Germany counters every beachhead and holds its VPs instead.
- **The Axis bots don't:**
  - bank 3 credits for the neutral fee;
  - mass until a VP attack is at about 90% odds;
  - buy transports to match their tanks, or build a forward facility;
  - play for VP in the last three rounds.
- **The bots use sealift that agents never touch.** Two UK transports in the Western Approaches cost the Axis bots **17 points** (C1 → C2), and g-med gains them 18. In agent games both sit idle. These edits move the bot number, not skilled play.
- **Bug:** the bot deploy puts new US transports in the Pacific.

**Structural setup problems:**
- **The road west.** Iran (2 neutral infantry) was the hinge in 4 of the 5 baseline Axis wins, and Kazakhstan (1 infantry) was the second road.
- **India.** It sits behind Burma's 1 infantry, and its facility pays loot. Lightly held, it snowballs for Japan; with a bigger garrison, it becomes an on/off switch.
- **The UK's idle home army.** Transports carry 1 tank and 1 infantry, so landings arrive a few units at a time.

### 5. Recommendation and next steps

**Make C1 med-road the 0.4.5 candidate:**
- `boot` +2 infantry, +1 tank;
- `med_c`: +1 German transport, +1 German destroyer;
- `iranian_plateau` 2 → 4 infantry (neutral);
- `steppe_khanate` 1 → 3 infantry (neutral);
- `raj` +2 infantry.

**Bot results for C1:**
- **Win rate:** Axis 46.1% ±3.1.
- **Early game:** the Axis wins **67%** of games that end by round 8 (baseline 4%).
- **Late game:** the Axis wins 46% at the turn limit.
- **Income share:** the Axis share runs 48 → 44 → 43% at rounds 4, 8 and 16.

The arc is the closest of any variant: early Axis, then late Allies.

**Identity check for C1:** median income at rounds 1 / 4 / 8 / 12 / 16.

| Power | C1 | Baseline | Verdict |
|---|---|---|---|
| Japan | 32/35/37/36/38 | — | Militant, and not extreme (agents on the baseline reached 45–57) |
| Germany | 34/37/35/33/33 | rises to 39 | Strong early, then wears down |
| US | 23/27/29/29/29 | — | A steady ramp that flattens after round 8 |
| UK | 30/31/32/31/28 | — | Steady, consistent with glue |
| Russia | 23/16/19/22/23 | ends at 13 | Recovers late. But it has ≤5 income at round 4 in 19% of games (baseline 9%): **watch this** |

The rich–poor income gap at round 16 is 28 (baseline 37).

**Why not C3 (yet).**
- It's on target for the bots, but it gets there by stripping US units. The agents already find the US ramp too slow, and the Axis already strong in skilled play.
- C1 goes after the cause: Japan's road west.

**Next steps**
1. Run C1 for 1,500 games with research on, and again with it off. Keep C3 as the fallback. Drop C2.
2. Play **4 agent games on C1** (seeds 521–524). C1 hasn't been played by agents yet, and 2 games can't tell 50% from 80%. If the Axis still wins 3 or more of the 4, raise Egypt (`nile_delta`) from 1 to 2 infantry.
3. Code the **#267 bot behaviours, in this order:**
   1. VP targeting and playing the clock, with a 90% odds bar on VP attacks (Japan and Germany).
   2. Banking 3 credits when a neutral VP is next door.
   3. Germany countering beachheads and no long-odds Moscow attacks.
   4. Sealift to match tanks, or a forward facility.
   5. The fix for US transports deploying to the Pacific.
   6. Then the Allied behaviours, so the bots don't end up skewed toward the Axis:
      - the UK uses its home army;
      - joint US–UK landings;
      - Russia hits a thin Poland or Balkans.
4. **Re-run C1 after the bot changes.**
   - If it's under 50%: add half of a-slow (West Coast −2 infantry only).
   - If it's over 55%: drop the `med_c` destroyer.

**Still uncertain**
- Whether Russia's dip at round 4 shows up in skilled play.
- Whether C1's Mediterranean boost matters to agents.
- How far the bot changes move the baseline.

### 6. Rules
**Truly broken: none.** I checked every problem the agents reported against the engine.

**Awkward but working:**
- **Transport sequencing:**
  - transports can't move after unloading, load before sailing, and make one landing per turn;
  - empty transports can't sail in attack moves (ruling 6), though they move in support moves;
  - 1 heavy unit plus 1 infantry per transport.
- **Mixed US/UK cargo:** UK troops on a US transport land only on the UK's own turn, as designed.
- **Units that fought** can't make support moves.
- **Aircraft are lost with no safe landing.** Land captured this turn isn't safe.
- **The neutral fee** needs 3 banked credits.
- **To look at:** liberating Moscow in 514 paid Russia 25 in loot, against the 7 its capture cost.

**Tool problems (not rules):**
- The agents' seat tool doesn't undo.
- `moves` doesn't say a unit can move in the other phase.
- There's no warning for aircraft with no landing.
- The bot deploy sends US transports to the Pacific.

**One rule question for John: the sub stand-off.**
- Ships that start their turn sharing a zone with an enemy sub can't start a battle there. A unit has to move in, or a landing has to be made on that coast.
- So when nothing else of yours can reach, one sub can block reinforcement in support moves.
- Do you want an "engage here" order? Either way, the apps and the tool should explain it.

### 7. Caveats
- The agent samples are tiny. A 5–0 record has a 95% interval of roughly 48–100%.
- The bot numbers measure weak play.
- All the agents are the same model, so they share blind spots and don't represent varied human play.
- The agents barely used research (once in 32 seat-games), so the research-on target is effectively tested by the bots only.
