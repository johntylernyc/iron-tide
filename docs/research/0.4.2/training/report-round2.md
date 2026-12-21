## Axis bot fixes, round 2, and the first structural candidates

**Round-2 Axis bot fixes** (#267, `research/042-bots-r2`, merged into the research branch as 4b176de; all 220 tests pass):
- **Germany's main stack picks one objective each turn:** Moscow, else the biggest reachable Russian army.
- **A garrison floor** on Germany, France and Italy.
- **Japan** never leaves a tile empty next to an enemy, buys transports only for troops waiting to sail, and caps aircraft.
- **Aircraft** land where the garrison would hold.
- **The winter bonus** is now in the bot's quick odds.
- **The Axis checks the odds** before a fresh low-odds attack.

Three of the supervisors' suggestions **made the bot much worse** when measured, so they were left out:
- Japan's home-ring floor, and the 60% ground-unit spending rule.
- The counterattack check that refused unholdable objectives: Germany stopped advancing on Moscow.
- Scoring Russian land below its value because of scorched earth.

**1,000 games: Axis 52.0%. On target, but for the wrong reason.** It rests on Moscow falling around round 3, which happens in 71% of games.

| Arc metric | Value | Target |
|---|---|---|
| Axis share of income, R1 → R4 → R8 → R12 → R16 | 47 → 48 → 47 → 51 → 52 (rising) | high early, falling late |
| Axis wins of games ending by round 8 | 3% | an early Axis edge |
| Axis wins at the round limit | 59% | Allies favoured late |
| Russia's income | 17 → 6 → 3 → 2 → 2; 28% of its turns idle | survives and stays fun |
| Germany's income | 33 → 39 | wears down |
| US income | flat at about 25 | a steady ramp |
| Pacific | a fight by round 4 in **41%** of games (was 3%) | earlier contact ✓ |

### Candidates on the round-2 bots (300 games each)
| Candidate | Axis % | Russia ≤5 at R4 | Axis income share R1 → R8 → R16 | Axis wins ending by R8 / at the limit |
|---|---|---|---|---|
| Round-2 bots alone | 52.0 | 47% | 47 → 47 → 52 | 3% / 59% |
| + Russian front (+2 infantry Ukraine, +1 Baltic States) | 19.0 | **9%** | 49 → 37 → 39 | 2% / 35% |
| + Moscow +4 infantry | 26.7 | 21% | 47 → 41 → 43 | 3% / 35% |
| US ramp (from round 3, up to +10), alone | 52.0 | 47% | no change | |
| Russian front + Ukraine VP instead of Caucasus (**D1**) | 31.0 | 23% | 49 → 40 → 45 | 0% / 47% |
| D1 + turn limit decided on VP first (**D2**) | 32.3 | 23% | same | 0% / 49% |
| D2 + German southern front (transport and destroyer in the Central Mediterranean, +2 infantry in Italy) (**D3**) | **43.0** | 27% | 49 → 43 → 50 | 2% / 63% |
| D3 + US ramp | 41.7 | 30% | 49 → 45 → 49 | 2% / 58% |

### What this shows
1. **The bots are now close to even,** so the setup and the VP structure decide the balance.
   - With a fragile Russia, the Axis wins 52% by taking Moscow early, the opposite of your arc.
   - With a healthy Russia, Germany wears down and the Allies own the late game, as you intended, but the Axis falls to about 19%.
2. **The levers that rebuild an Axis win path without breaking Russia:**
   - Ukraine as a VP instead of Caucasus, about +12;
   - a German southern front against Egypt, about +11.

   Together they reach 43% (D3).
3. **The arc still fails early,** and that is structural. The Allies start on **7 of the 10 VP** they need. In every candidate the games that end early (14–17% end by round 8) go to the Allies, so there is no early Axis edge. The next lever is the starting VP split:
   - make Italy a VP (Axis 5, Allies 7);
   - or raise the threshold to 11;
   - or require the threshold to be held for two round ends.
4. **Russia still fades late** in every candidate (3–4 income by round 16). The cap on mass levy proposed earlier would make that worse, so I'd now drop it. A Russian income floor, such as Urals and Siberia always paying full, would help instead.
5. **The US ramp is too small to see,** because Lend-Lease absorbs most of the bonus. If you want a visible US ramp, the bonus has to exceed Lend-Lease, for example a +10 cap with Lend-Lease capped at 3.

### Recommended next iteration
- **The candidate:** D3 (Russian front, Ukraine VP, VP-first at the limit, German southern front).
- **Plus one starting-VP change:** Italy as a VP, or a threshold of 11.
- **Measure** at 1,500 games with research on and off, on the arc metrics.
- **Then the Allied bot fixes** the supervisors found (A1–A4: US theatre choice, UK spending, Russia not emptying Moscow, no hopeless attacks). They will pull the Axis down a little, so tune after them.

Your decisions from the last comment still stand. On top of those, please choose the starting-VP option.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
