# Iron Tide 0.4.2: two five-agent games (seeds 401 and 402)

Sources: each player's notes and the observer files in `/Users/johntyler/.claude/jobs/f89f2db1/tmp/play/`, the per-round summaries, `rules/RULES.md`, and the map data in `packages/engine/src/data/ironTide.json` for adjacency and setup. I checked the map facts below against that data. Every notes file and both observer files also hold an earlier run from before a restart. I use those runs only as supporting evidence and don't count their results.

Background from the rules. There are 14 VP and each is worth 1. Interior China and Indonesia are worth 1 VP each, not 4: the "4" the agents wrote is their income. The Axis starts with 5 VP (Germany, France, Italy, Japan, Coastal China), the Allies with 7 (Eastern US, Western US, UK, Egypt, India, Moscow, Caucasus), and 2 VP are neutral (Interior China, Indonesia). So the Axis needs 5 net captures to win and the Allies need 3.

## 1. Results

| Game | Seed | Winner | Reason | Round |
|---|---|---|---|---|
| 1 | 401 | Axis | Turn limit, 9 VP to 5. The Axis led 8–6 from R13 to R15, and Germany took Egypt in R16. Nobody reached 10. | 16 |
| 2 | 402 | Axis | VP win, 10 to 4, at the end of R9. Japan took Egypt (by land through Levant) and Indonesia (by sea) in the same turn. Japan held 7 of the 10 Axis VP. | 9 |

**The Axis won 2 of 2.** With n=2, the 95% interval for the Axis win rate runs from about 16% to 100%. The supervised bot set (seeds 301–308) stands at 4 of 8. The useful signal here is how the games were won, not how many.

## 2. The arc

**Intended:** the Axis lead early, the midgame decides, and the Allies are favoured late if they come out of the midgame in fair shape.

**Observed: the arc was inverted in both games.**

| Phase | Game 1 | Game 2 |
|---|---|---|
| Early (R1–4) | Allies ahead: 7–5, then 8–6. Germany attacked nothing in R1–3. Japan was the only Axis power gaining, and it took 3 rounds to draw level at 7–7. | Allies ahead: 8–6 after the UK took neutral Indonesia in R3. Germany spent its army early: both fighters lost to fuel in R1 and about 19 tanks lost by R3. |
| Mid (R5–12) | Interior China changed hands about every round. Germany and Russia traded Caucasus. The Axis first led at the end of R9 (8–6), and Japan took India in R12 (9–5). | Japan took India in R5, then Iran, Caucasus (R7), Levant (R8), and Egypt plus Indonesia (R9) for the win. |
| Late (R13–16) | Russia retook Caucasus in R13 (8–6). Then both sides held. The leader turtled, the Allies made no push, and the US sat on 81–107 credits. | None. The game ended in round 9. |

Structural reasons:
- **There is no early Axis edge by design.** The VP start is 7–5 for the Allies, and the two neutral VPs go to whoever arrives first. The UK took them as often as Japan did. Germany has no VP within two moves of Berlin: Moscow needs a staging square, Caucasus is behind Ukraine, and Egypt is behind two neutrals, Turkey and Levant. So Germany buys tanks and waits.
- **The midgame belongs to Japan.** Five VPs can be reached by Japan alone (Interior China, Indonesia, India, Egypt, Caucasus), and that is exactly the 5 the Axis needs. Only the UK guards them.
- **There is no Allied late game.** The US cannot reach a VP within 16 rounds. A transport carries 2 units (at most 1 heavy), and nw_atl to approaches is 4 steps, two turns each way. The turn-limit tiebreak rewards a leader who turtles, and the 10-VP sudden death can end the game first (game 2).

## 3. Power identity and fun

**Japan: militant (on identity, and over-performing).**
- It carried the Axis in both games. Game 2 was close to a solo win.
- Its income was too high both times: about 27 at start, 46 at the end of game 1 and 49 by R9 of game 2, against 15–23 for Russia and the US.
- Fun: high early and in the midgame. In game 1 it was dull late: it made no attack in the last 4–6 rounds, while 22–24 tanks and 7 transports sat idle at home and it bought 12–15 infantry it could not use.

**UK: glue (only while it has Asia).**
- Game 1: the best-run Allied power from R3 to R10. It held India and Interior China, retook Burma, and its emergency facility in Egypt in R13 deterred Germany for two rounds.
- Game 2: it lost its Asian army at India in R5. After that, 10–12 tanks sat in Britain with no transports.
- Once India falls, the UK has nothing to defend and no way to reach anything. Fun: good early and mid; late it was "no attacks, nothing in reach" for 4–7 rounds.

**Germany: a strong power that wears down slowly (it never did this).**
- Game 1: passive for R1–3, then strong but brittle. It lost 6 tanks in Ukraine (R5), 5 in Caucasus (R6) and 8 in Caucasus (R13), yet its income held at 29–32. It wasn't worn down at the end: 31 tanks and 95 credits.
- Game 2: it wore down far too fast (about 27 tanks lost by R6, plus a bomber in a 2% attack on Moscow), then rebuilt and took Moscow in R8.
- Fun: mixed. The seat suffers from having no VP in reach. "No VP reachable, bought 4 tanks" is its most common note.

**United States: slow, steady ramp (it never ramped).**
- Game 1: no move until R8. Its only landing (R10, 8 units) was retaken the next round, and it ended with 107 credits unspent.
- Game 2: no attack in 9 rounds, and about 53 units at home.
- Income was flat at 21–23. This was the least engaging seat by far: "nothing in reach" on most turns.
- Some of this is skill: it bought tanks, not transports, and let the bot deploy transports into the Pacific. Most of it is structural (section 5).

**Russia: fun, and must not collapse early (it didn't collapse, and it was fun only in spikes).**
- Highlights: the big counterpunches (game 1 R5, R6 and R13; game 2 R1–3, R6 and R8, when it retook Moscow and looted 23 credits).
- In between: many "buy 7–8 infantry, the bot deploys, pass" turns. In game 1, Russia passed on 12 unsupported German tanks in Caucasus for 4 rounds while holding 55–76 infantry. It ended with more than 110 infantry.
- Game 2: Russia was starved to income 15 from Japan's Caucasus capture plus scorched earth, but it never fell.
- Mass levy plus cheap infantry make turtling safe, which pulls the seat towards dull play.

## 4. What the agents did that the bots don't: bot rules to code

Each rule gives a trigger, an action and the evidence.

1. **Forward facility on a captured front territory.**
   - Trigger: no facility within 2 moves of a VP target, the transport lift is short of the units bought each turn, and a territory with income of at least 3 has been held since the start of the turn.
   - Action: buy and place a facility there.
   - Evidence: game 2 R2, Japan's facility in Interior China. Japan took India in R5 of game 2, against R12 in game 1, where it shipped by transport only.
2. **Neutral-route path planner.**
   - Action: plan paths to VP targets through neutrals, costing each step at 3 credits plus its garrison (plus 1 infantry added to each neighbouring neutral). Reserve the credits before buying: `keep = 3 × neutrals entered this turn`.
   - Evidence:
     - Japan's road India → Iran → Levant → Egypt / Caucasus (game 2, R6–9).
     - Germany's road Turkey → Levant → Egypt (game 1, R12–16).
     - Failures from spending everything first: Japan in game 1 R1, Germany in game 1 R13, Japan in game 2 R7.
3. **VP closer.**
   - Trigger: team VP plus the VPs capturable this turn at 80% or better reaches 10 or more.
   - Action: commit every unit that can reach, timed so every capture lands before the opponents can reply.
   - Evidence: game 2 R8–9. Japan pre-loaded 4 transports one turn ahead and took Egypt and Indonesia on the same turn.
4. **Punish a fresh capture.**
   - Trigger: an enemy stack sits on a territory captured last turn, next to your stack. Under R042-15 that capture can't have had support moves.
   - Action: attack if the odds are 85% or better and the attack doesn't strip your capital below its safety garrison.
   - Evidence: Russia's counters in game 1 (R5, R6, R13) and game 2 (R1, R3, R6, R8) were the decisive Allied plays. Russia also failed to do this in game 1 R9–12, against 12 tanks in Caucasus.
5. **Two-turn staging for a counterattack.**
   - Trigger: the target is out of reach this turn but within reach next turn.
   - Action: move a stack into the square next to it during support moves.
   - Evidence: game 1 R12–13, Russia's Urals force went to Volga, then retook Caucasus and killed 8 tanks.
6. **Emergency VP defence by facility.**
   - Trigger: a VP is threatened by more than its garrison can hold, and nothing can reinforce it by land or sea in time.
   - Action: buy a facility there and deploy into it next turn.
   - Evidence: game 1 R13–15, UK Egypt. It held until the UK stopped buying in R16.
7. **Endgame mode.**
   - In the last 3 rounds, a trailing team attacks every reachable enemy VP, and any stack threatening a friendly VP, at 50% or better. A leading team holds VPs and keeps garrisons.
   - Evidence: in game 1 R14–16, the Allies passed on Coastal China (1 artillery), Italy (4 units) and the 4 Levant tanks that took Egypt in R16. The Axis held correctly.
8. **Lift budget for the US.**
   - Trigger: land units at home exceed 2 × transports.
   - Action: buy transports first, and deploy them in the Atlantic (nw_atl).
   - Evidence: game 1 the US had 49 units stranded; the bot put its new transports at pac_coast (R11); the US loaded too late to sail (R13).
9. **Aircraft always land.**
   - Action: before ending support moves, fly every aircraft to a safe landing. Never end a turn with one stranded.
   - Evidence: fighters or bombers lost to fuel in game 1 (Japan R7, Germany R16) and game 2 (Germany R1, Japan's earlier run R3).
   - The engine or UI should also warn before the end of support moves.

Bot defects seen when agents let the bot finish a phase:
- Russia's noncombat pulled the Norway, Finland, Baltic and Volga garrisons into Moscow (game 1 R4), worth about 7 free income to Germany.
- Japan's noncombat stripped India to 1 tank (game 1 R13).
- Deploy picked the wrong sea zone for the UK transports (Arabian Sea, not Bay of Bengal) and put US transports in the Pacific.
- Every deploy is stacked at the capital.

Rule for all of these: never move a unit out of a VP or income territory if what stays behind loses at 40% or more to the reachable enemy attack.

## 5. Balance changes

### Structural changes (ranked)

Each change should be measured with `node packages/balance/cli.mjs run`, one at a time. The effects below are estimates, not measurements.

| # | Change | Evidence | Expected effect on Axis win % |
|---|---|---|---|
| 1 | **Start the UK with a facility in Egypt** (income 2, so it builds 2 a turn), or raise Egypt's garrison from 1 infantry to 3 infantry and 1 artillery. | Egypt was the 10th VP in game 2 (R9) and the 9th in game 1 (R16), each time against a 1–2 infantry garrison. The UK's emergency facility in game 1 worked. It also gives the UK a late-game job, which fits its glue role. | −3 to −6 pp |
| 2 | **Cap facilities on captured land**: for example, capacity of at most 2 on land the power didn't own at the start, or no facility until the land has been held 2 full turns. | Japan's Interior China facility (game 2 R2) moved its fall of India from R12 to R5. | −3 to −6 pp. It mainly slows Japan, and also curbs its income. |
| 3 | **Fix US reach.** Allow up to 2 US units a turn to deploy at a UK facility (UK or Egypt), or start the US with 2 more transports at nw_atl. | The US made 1 landing in 25 US turns across both games. nw_atl to approaches is 4 steps. Its income was flat at 21–23. | −3 to −5 pp. It turns "slow ramp" from zero into something. A new mechanic needs web and iOS UI in the same change (PARITY). |
| 4 | **Limit Japan's income growth.** Options: neutral penalty scaled to income (for example 3 + 10% of the entering power's income), or Levant–Egypt and Iran–India harder to cross (more neutral garrison). | Japan's income was 46 (game 1) and 49 (game 2), against 15–23 for Russia and the US. The 3-credit penalty barely slowed a 41-income Japan (game 2 R6). | −2 to −4 pp |
| 5 | **Turn limit.** Extend to 18–20 rounds, or let a turn-limit win need a lead of 2 or more VP, with the income tiebreak only after that. | Game 1 R13–16: whichever side led turtled. The US arrives too late for 16 rounds. Bot seeds 304 and 307 were Axis wins at the turn limit by 1 VP or on income. | −3 to −6 pp. It restores the late-game Allied edge. |
| 6 | **Sudden death.** Require 10 VP at the end of two consecutive rounds. | Game 2 ended in R9 with no late game. Bot seeds 305 and 308 were Allied wins in R5 and R6. | About 0 net; it cuts early wins for both sides. It is an arc fix, not a balance fix. |
| 7 | **Finland and Norway & Sweden start neutral or Russian**, or give Germany a Baltic transport. | They are German but touch only Moscow and each other by land, and Germany has no transport. Russia took them free in game 1 R1: Russia +3 income, Germany −3. | +1 to +2 pp. It offsets #1–#5 and helps Germany's "strong early" identity. |
| 8 | **Test a tank price of 9 instead of 8.** | Almost every purchase in both games was tanks. Tanks take 2 hits and are repaired every turn, with attack 6, defence 5 and move 2, for 8 credits. | Uncertain, probably −1 to −3 pp, because the Axis offensive is tank-based. Test it in the harness before anything else. |

**Recommended order:** #1, #2 and #3 first (each targets a game-deciding pattern), then #5, then #7 as a counterweight. Hold #8 until the harness has measured it.

**Not a balance change, but needed:** check the odds estimator against an engine Monte Carlo. Three big upsets happened at stated odds of 75–93%:
- Japan lost 10 units at 75% (game 1 R7).
- Japan lost 17 tanks at 85% (earlier run).
- The UK lost 13 units at 93% (earlier run).

The check should cover whether the estimator models tank two-hit repair and the extra infantry neutrals gain. Bots rely on the same odds.

### Player-skill effects (don't fix with rules)

- **Allied passivity favoured the Axis, strongly.** The US was idle for 7 rounds, then banked its credits. The UK's home army sat idle in both games. Russia passed on Caucasus for 4 rounds. The Allies made no final-round attacks. This is probably the largest single cause of 2/2.
- **Axis errors favoured the Allies.** Germany lost aircraft to fuel twice and made a 2% attack on Moscow. Japan made unscreened stacks and a 75% air gamble. Germany was idle in game 1 R1–3.
- **Harness and bot-finish errors mostly hurt the Allies.** Russia and the US relied on the bot more. Examples: endPhase skipping purchase, odds shown only after moving, wrong deploy zones, stripped garrisons.

Net: skill effects lean towards the Axis in these games, so 2/2 overstates the structural Axis edge. The structural signal is what made the wins possible: Japan's solo reach to 5 VPs, a thin Egypt, and a US with no reach.

## 6. Caveats

- **Two games.** The interval for 2/2 is about 16–100%, and there were only two seeds. Treat each finding as a hypothesis for the harness.
- **One model in every seat.** Shared habits (the "no VP in reach, buy tanks" reflex, over-weighting VP against income, stale notes) hit all five powers alike, and the observer is the same model family. That is not human play.
- **The observer influenced play.** Japan's game 1 R14 note cites the observer's remark that the tiebreak rewards holding, and Japan then held for 3 rounds. The observer should not be visible to the players.
- **Restarts contaminated the notes.** Both games were restarted, and the notes files mix in the earlier runs. Russia's game 1 R15 decision used a stale "14 German tanks in Ukraine" when Ukraine was Russian.
- **Agents misread rules.** They valued Interior China and Indonesia at "4 VP". The observer said final-round purchases "can never act", but they do defend for the rest of the round. They treated neutrals as walls, though entry costs only 3 credits.
- **Harness friction changed outcomes.** Examples: unload errors (Japan, game 2 R3), research ending the purchase phase (UK earlier run, US), odds visible only after moving (Germany's bomber, game 2 R6), and bot-finished phases.
- **The bot baseline is separate.** The supervised bot set (4/8 Axis) is a different population. The structural changes above should be judged by harness win rates, not by these two games.

The research notes file I was given is `/Users/johntyler/AA1942/.claude/worktrees/research-042-balance/docs/research/0.4.2/training/supervised-full-rules.md` (the bot baseline). I edited no repo files.