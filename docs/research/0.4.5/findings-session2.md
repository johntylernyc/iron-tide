## 0.4.5 balance research, session 2: findings (2026-12-23)

**Scope.** John asked for four things:
1. Test a fix for the sub stand-off.
2. Run C1 for 1,500 bot games, research on and off.
3. Play 4 agent games on C1.
4. Build the #267 bot behaviours, then re-tune.

He then preferred C4 and confirmed that the UK engaging the Eastern Med in round 1 is by design.

**Where everything is**
- Research data: `research/045-balance` (`docs/research/0.4.5/`: variants, `agents-c1.md`, the scripts).
- Engage order: `research/045-engage` (d6b68d0).
- New bots: `feat/045-bots` (ea6bc49).
- Database: `v042.db`, runs 75–97.

### 1. Summary
- **The new #267 bots play the Allies much better.** UK transports went from 2 to 10 a game, Allied landings doubled, and Russia attacks. Under the new bots every setup leans heavily Allied: 0.4.2 26%, C1 24%, C4 22%.
- **Re-tuned for the new bots, C5a fits the brief best.** It is C4 plus Germany +2 infantry +1 tank, the US trimmed and the UK trimmed. Axis wins **48.7% ±3.1** with research on and 55.6% with it off, with an early-Axis, late-Allies arc and a healthy Russia.
- **C5c** adds one German artillery: 55.3%. It sets the top of the range.
- **The engage order** fixes the stand-off and doesn't change balance on C4 (48.9% → 47.2%).
- **Still open:** Japan's income gets high (46–47 by round 16). No setup has been played by agents with the new bots yet.

### 2. Stand-off fix: the engage order (test only, `research/045-engage`)
- **The order.** `{type:"engage", loc}`, in attack moves only. It declares a battle in a sea zone where you already share space with enemy ships. All of your units there fight, and an ally's units sit out.
- **Refusals,** each with a reason: land, no enemy, nothing able to hit, iced in, or a carrier that a fighter depends on.
- **How it plays.**
  - Engaged ships stay put for the rest of attack moves. Undo releases them.
  - They may retreat after a round.
  - They count as having fought (R042-15).
  - A zone cleared this way opens to transports in support moves.
- **Bots and tests.** The bots engage at 70% or better when their transports are safe. The new rule is R045-01, with 11 tests, and parity is green.
- **Balance:**

| Setup | Without engage | With engage |
|---|---|---|
| 0.4.2 | 36.1% | 24.3% |
| C1 | 46.1% | 45.3% |
| C4 | 48.9% | **47.2%** |

- **What the bots do with it.** Bots engage about 0.5 times a game. It is almost always the UK in round 1 against the German sub in the Eastern Mediterranean, which John confirmed is intended.
- **Needed to ship it:**
  - an Engage button in attack moves on web, iOS and Android, showing the odds (`engageOptions`, `engageBlock`, `simulateBattle`);
  - bridge support for the new action;
  - an entry in `docs/PARITY.md`.

### 3. C1 and C4 on the old bots, and the agent games

| Setup | Bots (old) | Research off | Agents |
|---|---|---|---|
| C1 med-road | 47.4% ±2.5 (1,500 games) | 65.8% | **Axis 4–0**, every game won by one VP at the turn limit |
| C4 (C1 + Egypt +1 inf, Burma +1 inf) | 48.9% ±3.1 | — | **Allies 3–1** (seed 533 was an Allied 10-VP win in round 5) |

**How the C1 agent games were decided.**
- India fell to Japan late, in R11 and R14.
- The German Med transport landed on a thinly held Egypt and decided two games.
- The Iran and Kazakhstan garrisons pushed Japan's road west back until round 14 or later.

**C4.** The two small garrisons (Egypt and Burma) flipped skilled play. Full analysis: `agents-c1.md`.

### 4. New bots (#267), all six items (`feat/045-bots`, parity green, 0 refused actions)
The table is the 0.4.2 setup, 500 games per step.

| Step | Axis % | Moscow falls |
|---|---|---|
| Old bots | 34.6 | 44.6% |
| + VP targeting and the clock; banking for the neutral fee | 33.8 | 38% |
| + Germany counters landings; no long-odds Moscow attacks | 33.2 | 39% |
| + sealift; fix US transports deploying in the Pacific | 30.4 | 16% |
| + Allied behaviours (Egypt and India held; Russia attacks weak neighbours; joint landings) | 26.5 | 19% |

- **Japan's income** reaches 44–49 by R16, close to the agents' 45–57.
- **Germany now wears down.**
- **Russia almost never collapses:** its income is 5 or less at R4 in 1–2% of games.
- **Speed:** a bot game takes about 1.7× as long (about 5 s), partly because games are busier.

### 5. Re-tuning C4 for the new bots (1,000 games each, research on)

| Variant (on C4) | Axis % | Axis win: ≤R8 / R9–12 / R13–15 / turn limit | Moscow falls | Russia ≤5 at R4 | Income gap R16 |
|---|---|---|---|---|---|
| C4 itself | 22.0 | 7 / 11 / 18 / 35% | 14% | 1% | 32 |
| + US trim only | 27.2 | 19 / — / — / 34% | 19% | 2% | — |
| + Germany home (+3 inf +1 tank) | 30.9 | 30 / — / — / 38% | 24% | 6% | — |
| + Germany east, light | 41.3 | 60 / — / — / 45% | 34% | 9% | — |
| + US and UK trims | 41.4 | 36 / — / — / 45% | 25% | 2% | — |
| **C5a: + Germany +2 inf +1 tank + US and UK trims** | **48.7 ±3.1** | **72 / 46 / 43 / 49%** | 36% | 6% | 34 |
| C5c: C5a + Germany +1 artillery | 55.3 ±3.1 | 76 / 56 / 51 / 53% | 41% | 7% | 35 |
| + Germany home (+3 inf +1 tank) + US and UK trims | 55.0 ±3.1 | 82 / 56 / 50 / 52% | 43% | 9% | 33 |
| C5b: + Germany east light + US and UK trims | 59.6 ±3.0 | 88 / 67 / 59 / 55% | 46% | 13% | 34 |
| C5a, research off | 55.6 | 69 / — / — / 51% | 40% | 5% | — |

**Cross-check.** Earlier results on these setups:
- the original Germany-home variant (g-home): 63.6% on the old bots;
- the US trim on its own (a-slow): 43.0%;
- the UK trim on its own (b-thin): 44.9%.

On the new bots, single edits do little, but combinations add up fast: the trims plus Germany home is +33 points.

**C5a's full edit list, against the 0.4.2 setup:**
- **Italy (`boot`):** +2 infantry, +1 tank.
- **Central Mediterranean (`med_c`):** +1 German transport, +1 German destroyer.
- **Neutral Iran (`iranian_plateau`):** 2 → 4 infantry.
- **Neutral Kazakhstan (`steppe_khanate`):** 1 → 3 infantry.
- **Egypt (`nile_delta`):** +1 infantry. **Burma (`irrawaddy`):** +1 infantry.
- **India (`raj`):** unchanged. C4's +2 infantry and the UK trim's −2 cancel out.
- **Germany (`rhineland`):** +2 infantry, +1 tank.
- **US:**
  - East Coast (`atl_seaboard`): −2 infantry.
  - West Coast (`pacific_slope`): −2 infantry, −1 artillery.
  - Western Atlantic (`nw_atl`): −1 destroyer.
- **UK:**
  - Britain (`brit_isles`): −1 tank.
  - North-east Atlantic (`ne_atl`): −1 destroyer.

**C5a's arc on the new bots.** Median income at R1/R4/R8/R12/R16:

| Power | R1 | R4 | R8 | R12 | R16 |
|---|---|---|---|---|---|
| Japan | 34 | 41 | 45 | 46 | 46 |
| Germany | 36 | 33 | 30 | 29 | 29 |
| UK | 30 | 28 | 29 | 28 | 27 |
| US | 23 | 28 | 30 | 29 | 30 |
| Russia | 23 | 17 | 20 | 22 | 23 |

The Axis share of income runs 49% → 46% → 44% (R4, R8, R16).

| Goal | C5a on the new bots |
|---|---|
| Early Axis | ✓: the Axis wins 72% of games that end by round 8 |
| Midgame decides | ✓: about even in rounds 9–15 |
| Late Allies | ✓, slightly: the Axis wins 49% at the turn limit |
| Germany wears down | ✓: 36 → 29 |
| Russia stays fun | ✓: income 5 or less at R4 in 6% of games; it fights in 67% of its turns |
| Incomes not extreme | **✗**: Japan has 46, double Russia; the gap is 34 |

**The research gap is now small.** Research on vs off is 48.7% against 55.6%, about 7 points (it was 18–20 on the old bots).

### 6. Recommendation and next steps
1. **Adopt the new bots (`feat/045-bots`) as the bot baseline,** pending John's OK on the slowdown and on Japan's mainland factory, which reverses a round-2 bot rule. They are closer to skilled play: Germany doesn't throw itself at Moscow, and sealift is used. Every setup number from now on should be measured with them.
2. **Candidate setup: C5a,** with C5c as the upper bound. Confirm with:
   - 1,500 games each, research on and off;
   - **4–6 agent games on C5a.** No agent has played it yet, and on C4 the agents went 1–3 against a bot rate of 49%.
3. **Japan's income.** If "not extreme" matters for 0.4.5, test a small cut to Japan's late growth without cutting its starting forces. For example, Indonesia (`spice_archipelago`, neutral) +1 or +2 infantry.
4. **Engage order:** John to decide whether it ships in 0.4.5. If yes, build the app UI and add the PARITY entry.
5. **Then the #260 help article,** from the final numbers.

### 7. Decisions for John
- **New bots:** adopt them as the baseline?
  - They take 1.7× the time per game.
  - Japan's mainland factory, which reverses a round-2 bot rule, is back.
- **Engage order:** ship it in 0.4.5, with app UI?
  - Engaged ships are locked in place for the rest of attack moves. OK?
  - Should the Axis bots be keener to engage? Germany almost never does.
- **Candidate setup:** C5a (48.7%, best arc) or C5c (55.3%)?
- **Japan's late income:** tune it now or later?

### Caveats
- Agent samples are 4 games per setup. A 4–0 result has a 95% interval of about 40–100%.
- The agents ran on the old bots' helper and the 0.4.2 rules (frozen at 4458449).
- All the agents are the same model.
- On the new bots, a ±3-point band is noise at 1,000 games.
