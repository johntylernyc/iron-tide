# Iron Tide: five-agent playtest report (seeds 201, 202)

Sources: the 10 player notes files, the 2 observer files and the round summaries in `/Users/johntyler/.claude/jobs/f89f2db1/tmp/play/`. I checked the rule claims against `packages/engine/src/engine.ts` and `packages/engine/src/data/ironTide.json`. I edited no repo files.

## 1. Results

| Game | Seed | Winner | Reason | Round | Final VP (Axis–Allies) | Final income (Axis–Allies) |
|---|---|---|---|---|---|---|
| 1 | 201 | Axis | Turn limit, decided on income | 16 | 7–6 | 76–61 |
| 2 | 202 | Axis | Turn limit, decided on income | 16 | 8–5 | 81–62 |

- **Neither game reached 10 VP.** Both were decided by the turn-limit rule (`engine.ts` ~l.578): gross income decides unless `limit_vp_first` is set. That toggle is off in `ironTide.json`.
- **The VP lead agreed with the income result both times,** so VP-first would not have changed either winner.
- **No player knew income decides at the limit.** Every agent chased VP all game. The G1 observer noted that a Russian Caucasus tie (7–7) would still have lost.
- **Game 1's late swing:** Japan took India in round 15 (+13 loot), and Germany retook France the same round. The US lost its round-15 purchase and attack to a tooling slip.
- **Game 2's late swing:** Japan drove India → Iran → Levant → Egypt → Caucasus in rounds 10–16 and reached 52 income, alone more than the UK and US together.

## 2. The arc

Intended: the Axis leads early, the midgame decides, and the Allies are favoured late.

| Phase | Game 1 | Game 2 |
|---|---|---|
| Early (R1–5) | The Allies led on VP every round (7–5, then 8–4). Income was level. No Axis edge. | The Allies led on VP every round, reaching 8–4 by R5, and on income (+8 to +12). Russia's counters destroyed about 16 German tanks. No Axis edge. |
| Mid (R6–10) | The Axis edge arrived late, R6–7 (7–6 VP, 76–60 income). Japan's 17-tank strike on India at "85%" died to the last tank in R10, which flipped the lead. | A standoff. Two full rounds with no attacks (R7–8). Japan's 26-unit stack took Interior China (R9), then India (R10). |
| Late (R11–16) | A frozen front traded 1-VP swings (France, Interior China, Burma, India). The Axis won on income after the Allies' round-15 errors. | Inverted. Japan surged alone while 42 Allied units sat in Britain and Norway and never struck France (27 defenders). |

**Verdict.** The arc was inverted in both games: the Allies were ahead early, the midgame stalled, and the Axis won late.
- The only engine that changed the outcome was Japan's late snowball, built on loot plus captured income.
- That snowball conflicts with the owner's rule that incomes shouldn't be extreme.
- Germany never produced the early edge it is meant to give.
- The late game did not favour the Allies, because they never turned their unit count into attacks.

## 3. Power identity and fun

| Power | Intended | What happened | Engaging early / mid / late |
|---|---|---|---|
| Japan | Militant, aggressive | On identity, sometimes too far (all-in strikes). Early aggression was piecemeal and lost to rules traps: the neutral 3-credit penalty, reinforcing neutrals (G2 R2 lost two stacks at 59%), and 5 aircraft lost to the landing rule. The 1 heavy + 1 infantry transport limit stranded 10–17 tanks at home all game. Income hit 43 (G1) and 52 (G2), which is extreme. | Yes / yes / yes. The most engaging seat and the only one that decided the games. |
| US | Ramps slowly but steadily | Didn't ramp. Income stayed flat at 21–26. G1: no attack in 7 rounds and 50+ units at home. G2: 66 units at home at the end. Eastern US is 3 moves from W. Approaches, so the main factory can't feed the Atlantic in one turn, and in G1 R15 25 tanks were stranded. One landing in G1 (France, R14), lost the next round. | No / barely / no. The most passive seat. |
| UK | Glue that keeps Allied force in play | G1: the only Ally fighting Japan through R14 (China see-saw, held India until R15), but 25–30 units sat idle in Britain. G2: the strongest Ally early, then lost 13 units at Coastal China (R5, "93%") and 17 in Interior China (R9), and finished building infantry in an unthreatened Britain and passing turns. | Yes / yes / no. Glue in Asia only. It never joined a France landing in either game. |
| Germany | Strong, slowly wears down | Never matched. G1: two rounds of buildup, a burst R3–5, then idle from R6 to R14, and three aircraft lost to fuel when it retook France (R15). G2: fast attacks R2–4 with tank-only stacks, about 20 tanks lost to Russian infantry+artillery counters by R6, then a turtle on 80–100 infantry with no attack after R4. Russia's mass levy and infantry make Moscow inert, and German gains in Ukraine and the Baltic score no VP. | Somewhat / no / no. The dullest Axis seat. |
| Russia | Fun, no early collapse | Never collapsed. G1: infantry-only buys for 16 rounds, 73 infantry idle in Moscow, income down to 12, and Caucasus (VP, 2 German tanks) left alone for 5+ rounds. G2: infantry+artillery counters at 100% with no losses in R3–6 retook Baltic, Volga, Caucasus and Ukraine. That was fun, then it idled R7–14 behind a VP lead. | G1 no / no / no. G2 yes / yes / only at the end. Playing the counterattacks is what made the seat fun. |

**The rest of the map watching:** partly true. The games were decided in Asia (Japan against the UK). The Atlantic and Eastern fronts froze from about round 6 in both games.

## 4. What the agents did that the bots don't: bot rules to code

**Japan**
1. **Stage, then strike.** Pick one target VP. Pile tanks into an owned territory next to it for 2–4 turns (G2 Coastal China: 6 → 9 → 16 tanks plus infantry). Attack only when the odds are at least 90% and there is infantry to absorb losses. This produced both of the clean wins: Interior China killed 17 UK units (G2 R9), and India followed next turn.
2. **Use every transport every turn, and buy lift.** Keep enough transports to carry about half the home stack. Unload in the same combat move from the adjacent sea zone.
3. **Roll on after a big win.** After India, carry the stack west: India → Iran → Levant → Egypt (lightly held) → Caucasus (G2 R13–16).
4. **Prefer captures that bring loot.** Capturing a facility takes half the owner's banked credits (`engine.ts` l.116). Value hubs whose owner has banked credits more highly.
5. **Don't repeat the agents' errors.**
   - No tank-only attack against a large mixed stack. G1 R10 lost 17 tanks at a claimed 85%.
   - No 1-heavy loading errors.
   - No unescorted single tanks next to a 6+ unit stack (G1 R13).

**Russia**
1. **Infantry+artillery counters.** Each turn, attack any adjacent enemy stack, tanks especially, when the odds are at least 90% and the value killed exceeds the value expected lost. Keep enough at home to hold Moscow (G2 R3–6).
2. **Retake its own VP.** Weight Caucasus heavily, and pre-position on Volga or Ukraine. G1 Russia never did this; G2 Russia did it in R15–16 and denied two Japanese VP.

**UK**
1. **Neutral VP grab when stalled.** When no main-front attack clears the odds threshold, take a lightly held neutral VP by sea (G2 R8–9: transports to Bengal, then Indonesia).
2. **Retreat doomed stacks.** If an enemy stack next door can kill a forward stack at 90% or better, pull it back to the hub (G2 R9 lost 17 units in Interior China).

**Allies (agents failed here; the bots should do better)**
1. **Combined landings.** Plan France as a shared US+UK attack in the same round. Each power counts the other's adjacent units in its odds. In both games both stacks waited for the other.
2. **US logistics.** Build land units at the factory with the shortest sea path to the transports, and keep transports matched to the land units bought.

**All powers**
1. **Score the endgame by the real tiebreak.** From round `turn_limit - 2`, score moves by the team income difference (plus VP only when `limit_vp_first` is on). The G1 Allies lost by chasing a VP tie instead of retaking India's income.
2. **Air must be able to land.** Any attack using aircraft must have a friendly landing spot within the remaining range. Count a territory taken this turn as not friendly. Agents lost about 9 aircraft to this.
3. **Always screen tanks with infantry.** Never leave a tank-only stack next to an enemy force that can kill it at 70% or better (G1 R4, G2 R4–5).

## 5. Balance

### Is the 11% a bot artefact or structural?

Both, roughly half each. On the evidence, the structure isn't fine.

- **Skill effects behind the agents' 2–0 Axis result:**
  - Japan's concentration (bot rules 1–3 above) was the only thing that produced Axis VP gains.
  - The Allies were very passive: the US idle, no joint France landing, the UK stacking Britain, and G1 Russia skipping Caucasus. The bots are probably harder than this.
  - Tooling slips cost the Allies more than the Axis: the US in G2 R1 and G1 R15, the UK in G1 R6.
  - With competent Allies, a 2–0 Axis result is not evidence of a balanced game.
- **Structural effects, seen in both games regardless of skill:**
  - The VP race starts lopsided. There are 13 VP cities. The Allies start with 7, the Axis with 4 and 2 are neutral, and 10 wins. Japan takes Interior China in R1 every time, so the effective start is 5–7. The Allies need 3 more VP and the Axis need 5.
  - Income starts Allied-favoured, 63–64 against 70–71, so a level war goes to the Allies at the limit.
  - Germany has no durable VP gain:
    - Ukraine and the Baltic score nothing.
    - Caucasus (a Russian VP next to Ukraine) fell to Germany in both games and was lost to cheap infantry counters.
    - The free mass levy makes Moscow unassailable.
    - Egypt needs a Mediterranean lift that Germany (or "Italy") never used.
  - Defence dominates, so leaders sit:
    - Cheap infantry stacks freeze the fronts.
    - Defenders that take several hits (France: 12 units, 17 HP) push the odds below what players accept.
    - The observers flagged many large attacks in which the attacker lost nothing. That is worth checking in `combat.ts`.
  - Lift throttles Japan and the US: 1 heavy + 1 infantry per transport, and a transport can't move after unloading.

### Proposed changes

All win-rate effects below are estimates. Each needs a run of `node packages/balance/cli.mjs run` before it is accepted.

| # | Change | Evidence | Expected effect on Axis win rate |
|---|---|---|---|
| S1 | **Make the turn-limit rule visible** in the UI and the bot's state, and decide deliberately between income and VP-first. Check `winReason` across the 11% bot set first. | Both games ended at the limit. Players never knew income decides. | Visibility: 0 directly. If the bot games mostly end at the limit, VP-first moves the result by the gap between the VP lead and the income lead. Measure both. |
| S2 | **Make Ukraine (`black_earth`) a VP, owned by Russia, and remove the VP from Caucasus.** The total stays 13 and the Allies still start with 7. | Germany's natural gains score nothing, and Caucasus is a side-lobe reached through Ukraine. Germany took Ukraine in R2–3 in both games. | +5 to 10 pts. Gives Germany an early VP (the early Axis edge) on a square Russia's counters can contest, which keeps Russia's fun counter-play. |
| S3 | **Cap the mass levy,** for example at 2 free infantry per round, or none while an enemy stack is adjacent to the hub. | Moscow reached 49–73 infantry (G1), and both observers named the levy as the reason Moscow is inert and Germany idles. | +3 to 6 pts. Puts Moscow back in play midgame. Watch the "Russia mustn't collapse early" target. |
| S4 | **Give Germany a Mediterranean transport and 1–2 more land units in Italy at setup,** so Egypt (VP, held by 1 infantry) is a real threat by R3–4. | Egypt sat on 1 infantry in both games, and Germany "never sent Italy at Egypt". | +3 to 5 pts, and gives the UK a real glue job early. |
| S5 | **Transport capacity of 2 land units of any type,** or let an empty transport move after unloading. | Japan had 10–17 tanks stranded at home all of G1. The US was throttled in both games. | +2 to 4 pts net (helps Japan earlier than the US), and makes both seats more fun. |
| S6 | **Temper Japan's snowball:** loot at 1/3 of banked credits rather than 1/2, or loot only from capitals. | Japan's income of 43–52 broke the "incomes not extreme" rule, and loot of 13–14 per capture compounded it. | −2 to −4 pts among skilled players. Pair with S2–S4 so the Axis edge comes from Germany early, not Japan late. |
| S7 | **A slow US ramp:** US income +1 per round from R4, up to +6. Also allow Eastern US to reach the Atlantic staging zone in one move (map or sea-zone link). | US income was flat at 21–26 in both games. Eastern US is 3 moves from W. Approaches. | −3 to −5 pts. This is the intended late Allied edge. Only add it together with S2–S4. |
| S8 | **Soften the early neutral penalty for Japan,** for example no 3-credit penalty for Thailand and Indochina, or no reinforcement under attack. | G2 R2 lost two stacks at 59% odds. Early Japanese aggression bled out. | +1 to 2 pts. |

**Suggested order.** Code bot rules J1–J3, R1, A1 and All1 first, so bot play gets closer to agent play. Then re-run the harness. Then test S1 (measurement only), followed by S2+S3 as one package and S4. Add S6 and S7 last, to shape the late arc.
- **Expected effect of the bot rules alone:** 11% rising to roughly 20–30%.
- **With S2–S4 added:** into the 40s.
- S6 and S7 then trade the extreme Japanese late game for an Allied late game, which matches the intended arc.

### Harness fixes that are not balance

- In `play.mjs`, research advances the phase by itself (`doResearch` sets `s.phase = "purchase"`), so an extra `endPhase` silently skips purchase. This bit five times across the two games: G2 US R1, G1 UK R6, G2 Japan R11, G1 US R15 and G1 Germany R16.
- Odds shown before a move go stale if the target is reinforced (G2 UK R5).
- Air-landing warnings.

## 6. Caveats

- **Two games,** seeds 201 and 202. A 2–0 result tells us about play patterns, not a win rate.
- **One model for every seat.** All 10 players are the same model, so the errors are correlated: passive Allies, Germany idle, no joint landings, air lost to fuel. Errors on both sides don't cancel; here they leaned toward the Allies.
- **Bots filled in.** Players used bot deploy, and the tooling slips cost several whole phases, mostly for the Allies.
- **Observer factual errors:**
  - Caucasus was called "a German VP". It is Russian at setup.
  - "Germany has no reachable VP" is wrong: Caucasus and Moscow are reachable by land, and Germany took Caucasus in both games.
  - Some VP counts in player summaries were wrong (UK G1 R4, Russia G2 R16).
- **Combat resolution is unverified.** The many no-loss attacker wins and the 17-tank wipe at "85%" may be d10 variance or a bug. Check this before tuning around it.
- **Uncommitted engine edits.** The worktree has uncommitted changes to `packages/engine/src/combat.ts` and `engine.ts` (the sea-passage research branch). I don't know whether the agent games ran with them.
- **The bot baseline is unexamined.** I have no data on how the 11% bot games end (VP or limit), so the artefact-or-structural split above is a judgement, not a measurement.