# Iron Tide: analysis of 8 supervised bot games (seeds 101–108)

**Before reading:** I checked the supervisors' claims against `packages/engine/src/data/ironTide.json`, `engine.ts`, `query.ts` and `info.ts` on this branch. Several notes get the rules wrong, and the corrections change some conclusions:

- **VP values.** Each VP territory is worth exactly 1 VP. There are 13 in total:
  - Allied at start (7): E. US, W. US, UK, Egypt, India, Moscow, Caucasus.
  - Axis at start (4): Germany, France, Japan, Coastal China.
  - Neutral (2): Interior China and Indonesia.
  - Notes calling Coastal China or India "5 VP" are confusing VP with their income of 5. Italy, Manchuria and Korea are **not** VP territories, although the notes for seeds 105 and 106 treat them as VP.
- **Victory.** A side needs 10 VP from round 4 and must still hold them at the end of the round. That end-of-round hold is already the "hold for a full round" rule some notes propose. At the turn limit (R16) the winner is decided on **gross income only**; VP do not count.
- **Mass levy** gives one free infantry per Russian-held facility (Moscow and Urals, so 2) at the start of each Russian turn. It is not triggered by the US turn, and it has no conditions.
- **Scorched earth.** A captured Russian territory pays its captor 0 the first time income is collected, then half, for as long as it is held.
- **Loot** is half of the previous owner's banked credits, not a fixed 16.
- **No first strike for land units**; it exists only for submarines. Tanks have 2 hit points.
- **Round 1 is almost the same in every seed.** Several seeds show identical R1 and R2 income lines: seeds 103, 104 and 106 are identical through R2. A round-1 behaviour seen in 6 games is one deterministic decision, not 6 independent observations.
- **Supervisor income figures sometimes contradict the income tables.** For example, seed 101 says Japan "peaked at 37 in R3", but the table shows J28. Where they disagree I used the tables.
- **Sample size.** 0 Axis wins in 8 games fits the harness's 11%. The 95% interval from 8 games alone is roughly 0–37%. Treat any pattern seen in only one game as a hypothesis.

---

## 1. Results

| Seed | Winner | How | Round | Final VP (Axis / Allies) |
|---|---|---|---|---|
| 101 | Allies | 10 VP. The US took Tokyo from the sea against 2 inf, 1 tank, 1 bomber and 2 AA. | R10 | ~4 / 10 |
| 102 | **Draw** | Turn limit, income 64 v 64. The Axis led 8–5 on VP and Germany held Moscow from R3, apart from three 1-round UK liberations. | R16 | 8 / 5 |
| 103 | Allies | Turn limit, income 33 v 99. The Axis reached 9 VP in R7 and then fell away. | R16 | 4 / 9 |
| 104 | Allies | 11 VP. Russia took Caucasus, France, Poland, Danube and Italy in one turn. | R13 | 2 / 11 |
| 105 | Allies | 10 VP. The US took France from 2 mobile AA and a fighter while a 55-unit German stack sat in Poland. | R9 | 3 / 10 |
| 106 | Allies | Turn limit, VP 5–8, income 44 v 95. Moscow fell in R8 and was retaken the same round. | R16 | 5 / 8 |
| 107 | Allies | 10 VP, after Germany's stack was destroyed in Poland in R10. | R13 | 2 / 10 |
| 108 | Allies | 10 VP. The US took France and Russia killed 7 German tanks in Caucasus. | R12 | 3 / 10 |

**Axis wins: 0 of 8. Allies 7, draw 1.**

- **Moscow fell in 2 of 8 games** (102 and 106), close to the harness's 22%. In neither did taking Moscow produce an Axis win.
- **5 of 7 Allied wins came from the 10-VP threshold**, and 2 from turn-limit income. No Allied win needed an Axis capital except 101 (Tokyo).

## 2. Bot fixes, ranked by impact × how many games showed them

"Helps" says which side the fix most likely benefits.

| # | Power | Rule to code | Evidence (seed: rounds) | Helps |
|---|---|---|---|---|
| 1 | G | **Give the main stack a strategic objective and stop it acting as a fire brigade.** (a) Each turn pick one objective: Moscow, else the biggest reachable Russian stack, else the Russian income ring. Advance toward it, and attack when the odds are ≥70% and ≥25% of the stack survives. (b) Answer 1–2 unit raids with the cheapest sufficient detachment, about 2× defenders + 1, never the whole stack. (c) Ignore a territory that has changed hands twice in 4 rounds unless it is a VP territory. (d) Don't move into a territory the stack has just left unless the target is worth more. | Seen in 7 of 8 games. 101: R1–10. 103: R2–15, with Danube changing hands 7 times. 104: R2–9. 105: R2–9. 106: dithered until R8. 107: R1–10. 108: R1–12. | Axis, strongly |
| 2 | G | **Garrison floor on VP and income territories before any attack.** Keep France (VP), Germany, and Italy (income 4) above about 0.8–1.0× the strongest enemy force that can reach them next turn, counting transport landings within 1–2 sea zones. Mobile AA doesn't count as defence. Never commit the last 2 defenders of a VP territory. In R1, move only the capital surplus (the tanks plus a screen) and leave France 5 inf, Italy 2+2 and Poland intact. | France or Italy fell to 1–5 unit raids in 101, 103, 104, 106, 107 and 108. In 105, France held by 2 mobile AA was the 10th Allied VP (game-losing). In 108, France was taken R6 and R12 for the win. R1 stripping was seen in 101, 102, 104, 106, 107 and 108 (one deterministic opening). | Axis, strongly |
| 3 | J | **Garrison floor on the mainland home ring: Manchuria (5), Korea (3), Coastal China (5, VP).** Before any offensive move, keep enough there that the best reachable Allied attack (Siberia, Russian Far East, Burma stacks, tanks within 2 moves, US landings) wins under 50%. Never leave a 0-unit territory next to an enemy land unit. Don't send land units to island targets (Philippines, Indonesia) while this floor is broken. Air counts as half defence. | Russia or the US walked into Manchuria and Korea in R2–3 in 102, 103, 104, 105, 106, 107 and 108. Japan's income fell 33 → 25 (or 19 in 107) in R2 and mostly never recovered. Probably one deterministic R1–R2 plan repeated across seeds. | Axis, strongly |
| 4 | J | **Purchase and projection discipline.** (a) Spend ≥60% on ground units while Allied land forces border Japanese land. (b) Buy a transport only when ≥2 land units are waiting at a port with a target within 2 moves; cap idle transports at 2. (c) Cap fighters and bombers at about 2 per round. (d) A projection step: home-island surplus beyond the home floor (max reachable landing + 2 units) loads and sails toward the best (value / defender) target at ≥80% odds. (e) Spend down banked credits above about 20. | Transport or air buys that were never used: 101, 102, 104 (about 14 transports), 105 (about 8), 106 (9), 107 and 108. Home hoard: 103 R9–16 (about 80 units at Tokyo; R11–13 had no moves). Null turns: 106 R9–11. Banked 47 credits and lost 23 to loot: 106 R3. | Axis, strongly |
| 5 | J, G | **Simulate the counterattack after the move.** Before ending combat and non-combat movement, compute the maximum Allied attack on every tile just taken or occupied. If the hold chance is under 50%, pull air back to the capital or a carrier, leave at most an infantry screen, or don't take the tile. Never leave 5+ artillery without tanks or fighters screening them on a contested tile. | Japan: 102 R5 (lost its strike force at Interior China at "89%"), 103 R3, 105 R3 and R8 (about 106 credits lost against 31 at Coastal China), 106 R13 (air parked on empty tiles), 102 R13 (India). Germany: 101 R4–9, 104 R8 (artillery left at Volga), 105 R4–5, 107 R4–5 (spread across Ukraine, Baltic and Volga), 108 R9 (11 unscreened artillery killed by 7 tanks). | Axis |
| 6 | G | **Value Russian land correctly and respect winter.** A captured Russian tile pays 0 next collection and then half (scorched earth), so a thin R4 sweep gains nothing and loses the tanks. Winter rounds (4, 8, 12, 16) give Russian defenders +1 on their own land. Prefer staging in winter and striking in spring. Score Russian-tile captures at roughly ¼–½ of their income, plus the damage to Russia. **Check:** `ai.ts` has no reference to winter or scorched earth. Verify that the odds estimator applies the winter bonus from `combat.ts`. | The R4 sweep of Ukraine, Volga and Caucasus, retaken in R5, happened in 103, 105, 107 and 108, and 101 is similar. 106's Moscow assault came in R8 (winter) at "98%" but cost 108 credits and left 1 infantry and 8 tanks. That last point is a hypothesis. | Axis |
| 7 | G | **Hold what you capture, especially Moscow.** After taking a capital, keep ≥1.3× the reachable enemy attack there, including transport raids (assume at least 2 inf + 1 tank), or sink the transports. Then rank the remaining VP targets (Caucasus, Egypt, India) above recapturing France. | 102 only (Moscow raided R11, R13 and R15, 22 credits looted each time) and 106 R8 (retaken the same round). Hypothesis, but it matters whenever Moscow falls (22% of games). | Axis |
| 8 | J | **Reject low-odds attacks.** No attack under about 55% unless it saves a capital. For neutrals, require ≥70% and never send only air. | R1 Indochina at 24–32% with fighter + bomber in 101, 103, 104, 105, 107 and 108: one deterministic move, about 23 credits of air lost in R1. Also 107 R12 (67%, air only). | Axis (cheap fix) |
| 9 | J | **Capital landing check.** Keep Tokyo above the maximum Allied landing within reach (transports within 3 zones plus air) at ≥90% hold, or block Japan Trench and the Sea of Japan with the fleet. | 101 R9–10 only. Hypothesis, but it lost that game outright. | Axis |
| 10 | G | **Economy after the stack dies.** Below about 18 income, buy mobile units (tanks, fighters) to recover adjacent income territories, and don't buy artillery with no infantry partner. Station buys where the VP territory they protect is. | 106 R9–16, 107 R11–13, 108 R5–12 | Axis (minor) |
| 11 | J, G, A | **Strategic bombing only against tiles without AA**, or when the bomber's expected survival is above 70%. | J: 102 R4/7/9, 105 R2. G: 104 R2. A: 108 R6/10. | Neutral (small) |

**Allied bot findings.** Fixing these pushes the Axis rate **down**, so schedule them only alongside the balance levers in §5:

| # | Power | Rule | Evidence | Helps |
|---|---|---|---|---|
| A1 | A | Pick a theatre by R3. Buy about 1 transport per 2 land units, land ≥12 units by R5–6, and replan when a stack ends on its start tile twice. | 102 (no front in 16 rounds), 104, 106 (Africa shuttle R12–16), 108 (R7–11 idle), 103 | Allies |
| A2 | B | Spend credits down to ≤5. At least one ≥85% attack per turn when holding 10+ land units on a front. | 101 R5, 102 R11–16 (54–79 credits banked), 103 R4–16 | Allies |
| A3 | R | Don't move the core stack out of Moscow while a German stack within reach exceeds 0.7× Moscow's defence. Keep buying infantry while poor, and no facility buys below 5 income. | 102 R1–3 (Moscow fell R3) and R4–15 (dead seat), 101 R4–8, 106 R6 | Allies (and fun) |
| A4 | B, A | Forbid attacks whose best hit chance is 0, or single-unit attacks under 20%. | 108 R1, 105 R7 | Allies (small) |

The Allied bots look stronger mainly because their plain style holds up: they garrison, hit empty tiles and don't merge stacks. The supervisors credit them with skill they mostly don't show. Most of the gap is Axis errors.

## 3. The arc across games

**Intended arc:** Axis early, decided in the midgame, Allies late if they come out of the midgame in decent shape.

- **Early game (R1–R3): the Axis led in only 2 of 8 games.** Those were 102 (Moscow fell R3) and 103 (Japan reached 37–43 income R5–8 and the Axis 9 VP by R7). Elsewhere Allied income was ahead from R1:
  - R1 team income was about 59 v 76.
  - By R2 the typical line is J25 + G24 = 49 against B32 + A24 + R29 = 85.
  - The R2 swing is almost all self-inflicted:
    - Germany empties France, Italy and Poland in R1, so G 32 → 23–24.
    - Japan empties Manchuria and Korea, so J 33 → 25.
    - The R1 Indochina air loss adds to it.
  - On paper the start is Axis 59 against Allied 70. The US Arsenal adds up to +6 and mass levy about 6 credits a round in free infantry, so the Allies' economic lead is structural even before any mistakes.
- **Midgame (R4–R9): nothing was decided there.** It was a territory-trading stalemate the Allies won on net in 6 of 8 games. The German stack ping-ponged across Poland, Danube and France, Japan reacted with 1–4 unit retakes, and the UK snowballed in Asia. The "decision" was usually just the Allies' VP total creeping toward 10 through soft targets: Interior China and Indonesia (neutral), France and Coastal China. 105 effectively ended by R5; 104 and 108 were settled by R3–R6.
- **Late game (R10+): the Allies won, but by mop-up, not a comeback.** The Axis rarely had a lead to come back from. The exceptions:
  - 103: an Axis lead (9 VP) was lost to Japan's home hoard and Germany's collapse.
  - 102: a static see-saw over Moscow with a dead Russia and an absent US.
  - Turn-limit games (102, 103, 106) were decided on income, which by design favours the side already ahead economically: the Allies.
- **Income extremes broke the "not extreme" target in most games.** UK 45–49 (108), US 46 (103), Germany 11–13 (103, 104, 107), Japan 7–16 (101, 108), Russia 0 for 12 rounds (102).

## 4. Power identity and fun, across games

| Power | Intended | What happened | Fun |
|---|---|---|---|
| Japan | Militant, aggressive | Aggressive in R1 every game (Russian Far East, Siberia, Interior China), then reactive from about R3–R6. Mostly 16–26 income; 103 is the exception at 37–43 until R8. Late game passive: home hoards and null turns (103, 106). Never attacked India, Australia or the US west coast after R2–3, except 103. | Active R1–R5, dull afterwards: tile-flipping and idle fleets. |
| Germany | Strong, wears down slowly | Strong on paper (stacks of 30–55) but purposeless. Income fell 32 → 11–17, which is a collapse, not a slow wear. Only in 102 was it the menacing power intended, and there it did not wear down at all (32 → 43). | Busy but pointless. Idle late in 106, 107 and 108. |
| UK | The glue | Too strong in 5 games: 36–49 income, often the richest seat, owning the Chinese mainland from India. Too weak in 103 (18–21). Its strength comes mostly from free 1–5 unit captures of empty Axis tiles and the India stack against an absent Japan. | The most consistently active seat. |
| US | Slow, steady ramp | Flat (24–25 in 104) or late (103, 46 by R16). The bot wasted most games shuttling transports. A spectator in 102, 104, 106 and 108; decisive only in 101 (Tokyo), 105 and 108 (France). | Low in most games. |
| Russia | Fun, must not collapse early | Never collapsed early except 102 (Moscow fell R3, then 12 dead rounds at 0–7 income). Otherwise often the strongest seat: counterattacks from R1, recovery to 26–39, the decisive blows in 104, 107 and 108. | Best seat in 5 of 8 games. Worst in 102. |

The "rest of the map shouldn't just watch the US and Japan" target was met, but in the wrong direction. The US and Japan were largely bystanders, while the UK, Russia and Germany's errors decided the war.

## 5. Balance changes

### Bot problems: do these first

They need no rule change. Bot fixes #1–#5 and #8 cover the biggest Axis losses in every game:

- France and Italy undefended
- Manchuria and Korea emptied
- the purposeless German stack
- Japan's wasted transports and air

My expectation, which is a hypothesis, is that these fixes alone move the harness well above 11%, perhaps to the 25–35% range. 102 shows the Axis can reach Moscow by R3 when Russia misplays. Re-run `node packages/balance/cli.mjs run` after these, before any rule change.

Keep Allied fixes A1–A4 in the same cycle only if you are also ready to pull rule levers. A competent US would erase much of the gain.

### Rules and setup levers suggested by the evidence

These are in my order of confidence. Each is a lever to test in the harness, not a conclusion.

1. **The VP map is lopsided. This is the clearest structural Allied advantage.**
   - The Allies start at 7 of the 10 needed; the Axis at 4 of 13 in total.
   - The Allies' cheapest 3 extra VP are two neutrals (Interior China, 3 inf, next to UK Burma; Indonesia, 3 inf) plus France or Coastal China.
   - 5 of 7 Allied wins came by VP.
   - Options, mildest first:
     - Remove the VP from Interior China (or give it to Manchuria instead).
     - Make the threshold asymmetric (Axis 9, Allies 11).
     - Start the Axis at 5 by making Italy a VP territory.
   - This lever doesn't change the early or mid arc. It only changes how fast the Allied tally ends the game.
2. **Turn-limit tiebreak.** At the limit, decide on VP first, then income.
   - This turns 102 into an Axis win, and doesn't change 103 or 106.
   - It's cheap and shouldn't distort the arc.
   - It does reward a late game where the Axis held its gains, which goes against "the late game favours the Allies" only if the Allies failed to come back.
   - First measure in the harness how many turn-limit games the Axis leads on VP.
3. **Moscow is worth too little.** It's 1 VP, and a fallen Russia keeps fighting at half income. In 102 Germany held Moscow for 13 rounds and drew; in 106 it was retaken the same round.
   - Option: make Moscow worth 2 VP, or let a liberated capital count only after holding it through a round end.
   - Evidence is 2 games: a hypothesis.
4. **Mass levy and scorched earth together are a large, unconditional Russian edge.**
   - Mass levy gives about 6 credits of infantry every round, with no condition.
   - Scorched earth halves, and in the first collection zeroes, Germany's only realistic income gains. Together they explain Germany wearing down fast instead of slowly, and Russia rebounding from 12 to 30 within 1–2 rounds (101, 103, 105, 107, 108).
   - Options:
     - Raise only while an enemy unit is next to the facility, or from R1–R6 only.
     - Make scorched earth "nothing the first time, then full".
   - **Risk:** 102 shows Russia without income is a dead, unfun seat. Pair any levy cut with a Russian income floor (for example, Urals and Siberia income kept at full value even with Moscow lost).
5. **The UK in Asia snowballs.** The India hub (7 inf, 1 art, 1 tank) plus Imperial shipping brought UK income to 36–49 in 5 games.
   - This is mostly bot-driven: Japan abandons the mainland.
   - Re-measure after bot fixes #3 and #4 before acting.
   - If it persists, the levers are:
     - India's facility cap 5 → 4
     - Interior China's defenders 3 → 4–5
     - Burma's income or garrison
6. **Japanese and German garrison setup** (for example, +1–2 infantry in Manchuria, Korea, France and Italy) would hide the bot's garrison bug rather than fix it. Use it only if the bot fixes fall short.
7. **Loot.** Loot is half of banked credits, so the big swings (106 India, 102 Moscow) come from bots banking 40–80 credits. Fix the spending (Japan #4, UK A2) before capping loot.

### Not supported by the evidence

- A US income cut: the US was usually weak.
- Higher German starting tanks: every game shows Germany's military was enough and its play was the problem.
- An "unrest" or defence-in-place engine rule: that is a garrison bug, not a rule.

### Suggested sequence

1. Bot fixes #1–#5, #8 and #6, then run the harness.
2. Turn-limit VP tiebreak, then run the harness.
3. Rework the neutral VP (Interior China), then run the harness.
4. Only if still short of 50–55%: make mass levy conditional, paired with a Russian income floor.
5. Allied bot fixes A1–A3, then re-tune with levers 3–5.

Check the arc at each step with the per-round incomes, not only the win rate. The target shape is an Axis team-income lead in R2–R4, roughly even in R5–R8, and an Allied lead after R10.