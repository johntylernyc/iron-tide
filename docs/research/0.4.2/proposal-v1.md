## Proposal v1 (for @johntylernyc's decision)

All five agent games are finished: Germany, Japan, the UK, the US and Russia, each played by an agent against the bots on the rule package. Together with about 25 bot runs of 1,000 games each (research on, the same seeds), they point to one conclusion: **bot quality decides most games, more than the setup does.** Agent-played powers beat the bots badly whichever side they were on:

| Power played by an agent | Result |
|---|---|
| Germany | Axis win on VP, round 10 |
| Japan | Axis win on VP, round 8 |
| Russia | Allied win, round 9 |
| UK | Allied win at the round limit |
| US | Allied win at the round limit |

So the plan has three parts: the rule changes, bot improvements for both sides, and then a final setup tuning measured against the target arc.

### A. Rule changes (your three, plus fixes the agents found)
1. **Sea passage.** Fleets sail past transports and fewer than 3 submarines. Alone it adds about **+16 points** to the Axis, mostly in the Atlantic: German warships reach the invasion fleets behind the pickets, and Allied landings drop 15%. Edge cases to define:
   - Can a fleet *end* a support move in a zone that holds only enemy transports or subs?
   - How does a fleet attack an enemy sub that shares its starting zone? Today it has to sail out and back (found in the UK game).
2. **Map audit fixes.** Add 14 coastlines and 3 land borders. Alone they move the Axis about **−12 points**. Moscow's coasts carry most of that: without them the package goes to 79.6% Axis.
   - Recommendation: give Moscow the **Arctic coast** (Murmansk and Arkhangelsk convoys) but **not the Baltic**. The Germany agent could attack Moscow from 6 places by round 3. Being measured now.
   - Also review the 10 hand-added sea links in `seaextras.json` that have no visible contact on the map.
3. **Scandinavia split, version 2:**
   - Norway & Sweden (German, income 2), Finland (German, 1, with **2** infantry), Iceland (UK, 0), Denmark (German, 1, taken out of Germany's 12).
   - **Drop the Norway–Moscow border.** Germany then borders only the Baltic, which slows a US rush at Berlin.
   - The first version made Norway and Finland free round-1 captures for Russia.
4. **Rules decisions from the agent games:**
   - **Scorched earth: the text and the code disagree.** The ability says captured Russian land pays its captor nothing. The engine withholds only the *first* collection after capture (`engine.ts:523`), and displayed income ignores the rule entirely. Holding the income back for as long as the land is held is a direct "Germany wears down" lever. Being measured now.
   - **The neutral-attack penalty is a free loophole** (found in 3 of 5 games). It takes up to 3 of the credits *held at attack time*, so spending everything at purchase means paying nothing. Proposal: charge it against the next income.
   - **Bombardment is too strong against small islands** (3 of 5 games). It wiped out the Philippines', Indonesia's and Egypt's defenders before combat. Proposal: cap bombardment hits at the number of units landing.
   - **Loot is swingy:** 21 to 51 credits changed hands per capture. Consider a cap, such as the captured territory's income × 3.
   - **Bugs:**
     - The battle odds (`simulateBattle`, which the apps also use) rated two attacks 97–99% that both lost. One was against a neutral, so neutral reinforcements may be missing from the simulation.
     - A two-zone move from the Barents Sea to the North Sea was refused with a "Suez Canal" error.

### B. Bot improvements (proposed new scope item)
Both sides get fixes, so the net effect needs measuring. Each item came from at least one agent game.

| Seat | The bot does | Better |
|---|---|---|
| All | Ignores troops on a coast beside a transport when judging threats to its capital | Count them (the Berlin fix, built and measured: Berlin falls 39% → 20%, Tokyo 13% → 4%, Axis −2.5) |
| All | Leaves VP territories empty when its team is one VP from winning, or walks off a VP it just retook | Garrison every VP first when near the threshold; leave 2 or more on a retaken VP |
| All | Sails transports without escort; its casualty order kills its last destroyer | Escort, or stay a zone back; the battleship takes the first hit while enemy subs are near |
| Germany | Doesn't attack Moscow when it can take it; does nothing in round 1; buys battleships and AA guns while a capital is 3 moves away | Go all-in when the odds are about 75% or better, before winter; spend at least 80% on land units while a capital or VP is near; forward facility |
| Germany | Parks next to a bigger enemy stack; strips Berlin, France and Italy | Compare the attack that can reach a territory before advancing into it |
| Russia | Never counterattacks a stack parked next to Moscow; buys ships and fighters; feeds territory it's about to lose; never builds facilities | Counterattack at 55% or better and a 1.5× trade; spend at least 80% on land while a threat is near; pull back and leave 1 blocker; facility by round 4 |
| UK | Never builds at India; strips India; buys units in Britain that can't reach a front | Fill India first; garrison hubs against the reachable threat; Iran–Turkey land route |
| US | Spends rounds 1–7 on South American neutrals; pulls the Hawaii fleet home every turn; never hits a near-empty capital; no two-turn Europe plan; no forward facility | Keep the Pacific fleet forward; attack a capital at 55% or better; staged convoys; build a facility at the front |
| Japan | Buys an AA gun and repairs home every turn; no mainland factory; misses picking up troops on the way when planning landings | A mainland factory by round 2; count troops on any coast a transport passes |

### C. Setup tuning, last, after A and B
Measured so far (1,000 games each; John's arc criteria are on this issue):

| Candidate | Axis % | Axis share of income R1 → R4 → R8 → R12 → R16 | Russia ≤5 income at R4 |
|---|---|---|---|
| Today | 49.1 | 42 → 45 → 46 → 45 → 43 | 20% |
| Rule package (sea passage + coasts + split v1) | 52.1 | 43 → 46 → 47 → 42 → 42 | 39% |
| Package + Berlin fix | 49.6 | 43 → 46 → 45 → 42 → 40 | 38% |
| Package + Berlin fix + Russian front (+2 infantry Ukraine, +1 Baltic States) | 44.4 | 45 → 45 → 42 → 41 → 38 | 29% |
| Package + US ramp (from round 3, up to +10) | 52.7 | 43 → 46 → 46 → 45 → 43 | 37% |
| Package + light Japan nerf | 43.6 | | |

**On Japan:** the agent games suggest Japan goes unchecked because the Allied bots are passive, not because Japan's setup is too strong:
- the US never contests the Pacific;
- the UK strips India.

I'd hold the Japan nerf until the bot fixes are in, then measure again. The US agent's idea for earlier Pacific fights is 1–2 more US transports in the Pacific at the start, to threaten Tokyo while Japan's home is empty in rounds 2–3.

**Levers for the arc:**
- the Russian front, for Russia's early game;
- scorched earth, so Germany wears down;
- the US ramp, for a slow-then-strong US;
- possibly the VP check. The Japan game ended on VP at round 8, before the Allies' late game existed. The US agent liked the round-end check as it is.

### Order
1. Rule changes A.1–A.3, plus the rules decisions you approve from A.4.
2. Bot improvements B.
3. Re-measure, then setup tuning C to reach 52–55% Axis and the arc.
4. The help article (#260) last.

### Decisions needed
1. Approve the rule changes A.1–A.3, including Moscow's Arctic coast only, and the split v2 with no Norway–Moscow border.
2. Scorched earth: hold the income back for as long as the land is held (as the text says), or the first collection only (as the code does)?
3. Neutral-attack penalty: charge it against the next income?
4. Cap bombardment hits at the number of units landing?
5. Loot cap: yes or no?
6. Add the bot improvements (B) as a scope item in 0.4.2?
7. Hold the Japan nerf until after the bot fixes?

The scorched-earth and Moscow-front v2 runs finish in about an hour; I'll post their numbers here.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
