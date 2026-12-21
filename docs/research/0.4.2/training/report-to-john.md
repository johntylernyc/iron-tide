## Training-session report and the next balance iteration

Everything below runs on the research branch `research/042-sea-passage` (6ce2f3f). It has your approved rules, with my split v2 map details reverted, plus the round-1 bot fixes (#267).

**What ran:**
- **The harness:** about 20 bot runs (300–1,000 games each) to measure levers.
- **Supervised bot games:** 8 bot-vs-bot games, each reviewed turn by turn by a Sonnet supervisor, then merged by Opus. Report: `docs/research/0.4.2/training/supervised-bot-games.md`.
- **Five-agent games:** 2 full games, a Sonnet agent per power with an Opus observer every round (195 agent turns), then an Opus report. Report and every player's notes: `docs/research/0.4.2/training/five-agent-games.md` and `five-agent-notes/`.

### Headline
| Who plays | Axis result |
|---|---|
| Bots, 1,000 harness games | **10.8%** (Moscow falls 22%) |
| Bots, 8 supervised games | **0 of 8** (7 Allied wins, 1 draw) |
| Claude agents, 2 five-agent games | **2 of 2**, both at the turn limit on income (76–61, 81–62) |

The gap from 50–55% has two causes, roughly half each:
1. **Axis bot play.** The supervisors found the same errors in nearly every game:
   - Germany's main stack has no objective. It chases 1-unit raids between Poland, the Danube and France, and never goes for Moscow (7 of 8 games).
   - Germany strips France and Italy in round 1.
   - Japan empties Manchuria and Korea in rounds 2–3; its income goes 33 → 25 and rarely recovers.
   - Japan buys transports and aircraft it never uses.
   - Neither checks the counterattack before ending its moves.
   - Neither values winter or the new scorched earth.

   A second round of Axis bot fixes is being built now. Agents playing the Axis well (Japan stage-then-strike, below) won both five-agent games.
2. **Structure.** Both reports reach this independently.
   - **The VP race starts lopsided:** the Allies hold 7 of the 10 VP needed, the Axis 4. 58% of bot games end on VP, and the Axis wins only 6% of those.
   - **Germany has no durable VP to take.** Ukraine and the Baltic score nothing. Moscow is held by the free mass levy, which piled up 49–73 infantry in Moscow in the agent games.
   - **Incomes start Allied** (64 against 70), so a level war goes to the Allies at the limit.

### The arc and the power identities (five-agent games)
**The arc was inverted in both games:**
- the Allies led early on VP and income;
- the midgame stalled, with whole rounds of no attacks;
- Japan alone won it late, snowballing to 43–52 income on loot and captures.

**By power:**

| Power | Intended | What happened |
|---|---|---|
| Japan | Militant, aggressive | On identity, and the most engaging seat. |
| US | Slow, steady ramp | Didn't ramp: income stayed flat at 21–26 and 50–66 units idled at home. Eastern US is 3 moves from the Western Approaches, and transports carry only 1 heavy unit plus 1 infantry. |
| UK | The glue | The glue in Asia only. It never joined a France landing. |
| Germany | Strong, wears down | The dullest seat. Tank-only attacks died to Russian infantry-and-artillery counters, then it turtled. |
| Russia | Fun, no early collapse | Fun when counterattacking, dull when turtling. It never collapsed early on these rules. |

**Pacific contact:** the round-1 US fix, keeping the fleet forward at Hawaii, gave the earlier Tokyo–Hawaii fights you wanted. Pacific battles went from 0.8 to 1.7 a game, and games with a Pacific fight by round 4 from 3% to 14%.

### Measured levers on the improved bots (300 games each; base 12.7%)
| Lever | Axis % | Change |
|---|---|---|
| Scorched earth back to the old rule (reference only) | 19.3 | +6.6 |
| Turn limit decided on VP first, then income | 18.0 | +5.3 |
| Germany +2 tanks | 18.0 | +5.3 |
| Japan +1 tank, +1 infantry | 14.0 | +1.3 |
| No Russian Winter | 13.3 | +0.6 |
| No VP for Interior China | 10.0 | −2.7 |
| Moscow −2 infantry | 10.3 | −2.4 |
| Moscow worth 2 VP (200 games) | 9.5 | −3 |

No setup tweak closes a 40-point gap on its own. That matches both reports: fix the Axis bots first, then fix the VP structure, then tune units.

### Proposed next iteration (for your decision)
1. **Axis bot fixes, round 2** (#267, in progress): the German strategic objective, garrison floors, Japan's home ring and purchases, the counterattack check, winter and scorched-earth valuation, and refusing low-odds attacks. Then re-measure. Both reports expect 20–35% from this alone.
2. **The VP structure**, choose any:
   - **(a) Make Ukraine a VP instead of Caucasus.** The total stays 13 and the Allies still start on 7. It gives Germany an early VP that Russia's counterattacks can contest: the early Axis edge, plus Russian counter-play.
   - **(b) Turn limit decided on VP first, then income.** Measured at +5.3.
3. **Cap the mass levy,** for example at 2 free infantry a round, or none while an enemy stack is next to the factory. Moscow then comes back into play in the midgame. It needs care so Russia doesn't collapse early.
4. **Germany's southern front:** a Mediterranean transport and 1–2 more units in Italy, so Egypt (held by 1 infantry in both games) is a real threat and the UK has glue work early.
5. **Transport capacity: any 2 land units,** instead of 1 heavy plus 1 infantry. It unlocks Japan's and the US's stranded tanks, and makes both seats more fun.
6. **Loot:** your earlier question. Both reports name half-the-treasury loot as the fuel for Japan's late snowball (13–14 credits per capture in the agent games). The proposal is to cut it to a third, or to loot only capitals.
7. **A real US ramp:** the existing ramp, starting in round 3 and rising to +10. Both reports show the US flat; this delivers your "slow but steady" US and the late Allied edge.

**Suggested order:** 1, then 2(a) + 3 + 4 together, then 5–7 to shape the late game. Each step is re-measured on the arc metrics as well as the win rate.

### Issues found along the way
- **Combat odds may be wrong.**
  - A 17-tank attack rated 85% died to the last tank.
  - Many large attacks ended with the attacker losing nothing.
  - Earlier, two attacks rated 97–99% both lost.

  This is the same `simulateBattle` the apps show players. It needs a check before tuning around it. I can open an issue.
- **Agent-tool traps** (fixed on the research branch):
  - research ends its own phase, so a stray end-phase skipped five whole purchases;
  - ending deploy lost units still waiting to be placed.

### Decisions needed
1. Which of 2–7 to take into the next iteration.
2. Confirm the map revert (Norway–Moscow border, Moscow's Baltic coast, 1 infantry in Finland) and the scorched-earth amount (half).
3. Shall I open an issue to check the combat odds?

🤖 Generated with [Claude Code](https://claude.com/claude-code)
