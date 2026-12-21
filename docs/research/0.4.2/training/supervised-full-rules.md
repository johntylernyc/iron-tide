# Iron Tide 0.4.2: analysis of 8 supervised bot games (seeds 301 to 308)

I checked the supervisors' rule claims against `rules/RULES.md` and the map data in `packages/engine/src/data/ironTide.json`. Several of their claims about the rules are wrong, and the corrections are listed under section 5. Eight games is a small sample, so anything seen in only one or two games is a hypothesis.

## 1. Results

| Seed | Winner | Round | Reason | Moscow fell? |
|---|---|---|---|---|
| 301 | Allies | 13 | VP win, 10 to 4. Germany lost a 25-unit stack in Poland in R11, its income went 25, 20, 16, 11, and Russia took France as the 10th VP. | No |
| 302 | Axis | 11 | VP win at 10. Germany took Moscow in R3 at 54% odds and Russia's income was 0 from R8. Japan retook Interior China and the Russian Far East in R11. | R3 (retaken R5, lost again R6) |
| 303 | Axis | 11 | VP win, 10 to 4. One 33-unit German stack took Moscow in R3 and Russia was eliminated in R4. Japan took India in R11. | R3 |
| 304 | Axis | 16 | Turn limit, 8 to 6. VP stood 7-7 from R12 to R15, and Japan retaking Coastal China in R16 decided it. | R10 |
| 305 | Allies | 6 | VP win, 10 to 4. The UK and US took weakly held Asian VP territories and the US raided in several places at once in R5. | No |
| 306 | Allies | 16 | Reached 10 VP at the end of R16, which in practice is a turn-limit win. Russia ground Germany down to income 12. | No |
| 307 | Axis | 16 | Turn limit. VP level at 7-7, Axis won the income tiebreak 77 to 60. Germany took Moscow in R12. | R12 |
| 308 | Allies | 5 | VP win, 11 to 3. Axis VP territories held by 1 to 4 units fell in a single round while Germany did nothing. | No |

**The Axis won 4 of 8 (50%).** That is at the bottom edge of the 50–55% target, but with n=8 the 95% interval runs from roughly 16% to 84%, so it tells you nothing about balance. Three things about the results matter more than the count:

- **Moscow falling decides the game.** Moscow fell in all 4 Axis wins and in none of the Allied wins. This is the strongest pattern in the set.
- **Game lengths split into two groups.** Two Allied wins came very early (R5, R6), two Axis wins came at R11, and three games went the full 16 rounds, two of them decided by one territory or by the tiebreak. Only 301, and to a degree 306, follow the intended arc.
- **The games were decided by bot blunders more than by rules.** Every decisive swing traces back to a garrison or stack-exposure mistake listed in section 2.

## 2. Bot fixes, ranked by impact × number of games

"Helps" says which side would probably gain if only this fix were made.

**1. Axis: hold and retake VP and income territories (Italy, Coastal and Interior China, Manchuria, Korea, Indonesia)**
- **Rule:** before ending the turn, for each VP or facility territory, sum the enemy attack that can reach it next turn: transports in adjacent sea zones, tanks within 2, all aircraft in range. Keep a garrison that wins at least 60% against that attack. Retake any home territory lost last turn if the odds are 80% or better, before doing anything else.
- **Evidence (8 of 8 games):**
  - 301 R4: Interior China lost to the UK tank stack.
  - 302 R4–7: Coastal China, Manchuria and Korea lost.
  - 303 R4: Italy held by 2 infantry. R4–8: Manchuria, Siberia and Thailand flipped.
  - 304 R4–9: China lost while the fleet roamed.
  - 305 R4–6: VP territories emptied, Korea empty, Italy on 2 infantry.
  - 306 R12: Italy left after its mobile AA moved out.
  - 307: Italy changed hands about 5 times, and China was stripped in R4–6.
  - 308 R5: Italy on 2 infantry and 2 artillery, Coastal China and Manchuria on 1 infantry each.
- **Helps:** Axis, strongly. These errors directly caused the R5 and R6 Allied wins.

**2. Russia: capital discipline**
- **Rule:**
  - Units may leave Moscow only if what stays behind holds Moscow against the best reachable German attack (tanks count 2 moves) at 55% or better.
  - From R1 to R3, make no VP-less sorties (Siberia, Finland, Norway).
  - Counter-attack only at 90% or better and only if the counter-attack does not empty the capital.
  - While a German stack of 15 or more is within 2 moves, spend everything on infantry and artillery at Moscow.
  - If the capital falls, keep acting from the Urals and spend all credits.
- **Evidence (5 of 8 games):**
  - 302 R1–3: Siberia and Finland sorties, then Moscow fell in R3.
  - 303 R1: an 85% counter-attack lost 9 units. R2–3: Siberia grab, 7 credits left unspent.
  - 304 R5 and R7: the whole capital stack went to Norway and the Baltic States, and Moscow fell in R10. Russia then did nothing from R9 to R16.
  - 307: Moscow was not rebuilt, and Russia did nothing from R12 to R16.
  - 308 R2 and R4: lone artillery attacking at 45% to 68%.
- **Helps:** Allies, a lot, given the link between Moscow falling and Axis wins.

**3. All powers: check the counter-attack on every stack and every parked aircraft**
- **Rule:** never end a move with a stack or with aircraft where the enemy's best counter-attack wins at more than 40% to 60%. Never leave a stack of only tanks or only artillery in front. Aircraft end on a carrier or on a territory that holds.
- **Evidence (7 of 8 games):**
  - 301 R4: 4 Japanese fighters lost in Interior China. R11: the German 25-unit stack lost in Poland.
  - 303 R10: a 14-unit UK stack killed by 10 Japanese fighters.
  - 304 R7: 8 German tanks alone, all lost.
  - 306 R9: 10 German tanks alone next to a 38-unit Russian stack. R12: 6 Japanese fighters lost in Coastal China.
  - 307 R1: 6 German tanks lost. R5: 8 artillery lost.
  - 308 R1: tanks stranded in Ukraine. R4: a 9-unit artillery stack lost. R5: 4 Japanese aircraft lost in the Caucasus.
- **Helps:** Axis, mostly, because most of the victims were German and Japanese. It also stops the swings that sent Germany to income 11 or 12.

**4. All powers: spend down and stop banking**
- **Rule:** spend down to 10 credits or less each turn (15 at most), limited by deploy capacity. If capacity is the limit, buy a second facility or repair damage.
- **Evidence:** 7 of 8 games show banks of 25 to 76 credits: 301 (every power), 302 (Germany, up to 76), 304 (Germany 46–52, US 36–45), 305 (Japan and Germany), 306 (Germany), 307 (every power), 308 (Axis about 40, Allies only 5–9).
- **Check first:** capacity should not be the cause. Germany and Japan each have capacity 11, and their income is about 34. Log the reason a buy stops before assuming it is a scoring bug. Damage from bombing raids lowers capacity and could be part of it.
- **Why it matters beyond tempo:** loot takes half the bank whenever a facility is captured, so banking also hands credits to the enemy. 302 shows 22 to 30 credits changing hands this way.
- **Helps:** probably the Axis (308 shows Axis-only hoarding), but it is uncertain, because in 301 and 307 every power banked.

**5. US: one combined invasion instead of small raids**
- **Rule:**
  - Buy a transport only when enough land units are waiting at a port to fill it (2 per transport).
  - Gather 10 or more land units with air and land them together on one front.
  - Do not repeat a transport move that returns loaded units to where they started.
  - Keep raiding empty VP territories (that is what won 305 and 308), but skip raids on territories the enemy can retake at 80% or better.
- **Evidence (7 of 8 games):**
  - 301: 1–3 unit landings, the main stack idle for 8 rounds.
  - 302: 8 transports sitting idle.
  - 303: about 10 transports bought, 9 infantry and 5 artillery never shipped.
  - 304: a South Africa to Angola Basin loop from R6 to R12.
  - 306: Russian Far East attacks at 13% and 73%.
  - 307: income fell from 41 to 25 with no main landing.
  - 308: 6 transports bought with almost nothing to carry.
- **Helps:** Allies, and it is the most direct bot fix for the missing Allied late game.

**6. Axis: a standing objective, no idle turns**
- **Rule:**
  - If no attack at 85% or better exists, move the main stack toward the nearest enemy VP.
  - Japan's fleet must escort a landing or a recapture at least every 2 rounds.
  - Cap Japanese air at about 40% of spending when Japan has lost land in the last 2 rounds.
  - When a side is within 2 VP of winning, add a large bonus for unheld VP territories.
- **Evidence (8 of 8 games):**
  - Japan's fleet or air force sat idle: 301 R5–13, 302 R5–7, 304 R4–9, 306 R6–8, 307 R5–9, 308 R4–5.
  - Germany sat idle: 303 R5–9 (circling), 304 R10–16 (8 VP, 43 income, no push), 305 R5–6, 306 R5/R12/R16, 308 R5.
- **Helps:** Axis.

**7. UK: open a front in Europe and back Russia**
- **Rule:**
  - When the home stack is 12 units or more, or Russia's income is 15 or less, send idle stacks (unfought for 2 rounds) to Europe or to Moscow.
  - Send fighters to Moscow when it is threatened.
  - Stop buying a stream of mobile AA. Only one gun fires per side, at most 3 dice, so a second mobile AA in the same stack adds nothing.
- **Evidence (6 of 8 games):** 302 R1–3, 303 R4–11, 304 R4–16, 306, 307 (27 units idle in India and Burma), and the mobile AA purchases in 301, 302 and 303.
- **Keep:** the India to China tank thrust. It is the UK's best and most consistent play.
- **Helps:** Allies.

**8. Bombing raids: decide by expected value**
- **Rule:** raid only if the bomber's survival odds against the AA are acceptable and the expected damage, weighted by the target's capacity, is worth the bomber's 13 credits. Otherwise the bomber joins a battle.
- **Evidence (6 of 8 games):** 301, 302, 303, 304, 305 and 307. Japanese bombers were shot down 3 to 8 times per game.
- **Before banning raids:** a raid on Moscow (capacity 5) can stop the mass levy, which only runs while damage is below capacity. Value raids by target rather than banning them.
- **Helps:** slightly the Axis.

**9. Attack filter**
- **Rule:**
  - Drop any attack where the attackers cannot hit the defenders, such as aircraft against submarines with no destroyer (the engine just sends them back).
  - Drop attacks below 50% unless the target is a VP or capital.
- **Evidence:** 303 R1–2, 306 R4, 307 R1/R4/R7, 308 R2/R4.
- **Impact:** low.
- **Helps:** both sides about equally.

**10. Small-territory garrisons (Norway and similar)**
- **Rule:** leave 1 or 2 defenders on territories worth 2 or more income that enemy transports can reach.
- **Evidence:** 304 (Norway changed hands about 6 times) and 307.
- **Impact:** low.

**Sequencing:** fixes 1, 3, 4 and 6 mainly help the Axis, and fixes 2, 5 and 7 mainly help the Allies. Ship them in pairs, for example 1 with 2 and then 5 with 6, and run `node packages/balance/cli.mjs run` after each pair. Fixing one side's bots alone will push the win rate well away from 50%.

## 3. The arc across games

| Phase | Intended | What happened |
|---|---|---|
| Early (R1–3) | Favours the Axis | Matched in 8 of 8 games. Japan took the Russian Far East, Siberia and Interior China, Germany took Ukraine, and the Axis led on VP by R3. |
| Mid (R4–8) | Decides the game | Matched in only about half the games. The Allies swung it in 301, 305, 307 and 308, Germany decided it by taking Moscow in R3 in 302 and 303, and 304 and 306 were stalemates with VP see-sawing 7-8. |
| Late (R9+) | Favours the Allies if they come out of the midgame in decent shape | Matched in 301 and 306. Failed in 307, the clearest counter-example: the Allies led 9-5 in R8 and still lost. 303 and 304 went to the Axis, and 305 and 308 never reached a late game. |

- **The midgame pivot is the same almost every time:** the UK tank stack goes from India through Burma into Interior and Coastal China around R4–5. That happened in 7 of 8 games (all but 303, where the UK took Interior China in R3). Japan's income fell by 15 to 19 each time (for example 37 to 20, 39 to 22, 38 to 21). Tanks reach Interior China from India in one move, through friendly Burma.
- **Japan then recovers:** in 301, 307 and 303 it was back to about 40 by the late game, because the Allies did not hold what they took.
- **When the Allies won late,** it came from Germany collapsing after a bot blunder (301) or going passive (306), not from Allied depth. The US was marginal in both.
- **When the Allies failed late,** the cause was Moscow falling plus idle UK and US stacks (307, 304).

## 4. Power identity and fun

| Power | Intended | Across the 8 games | Verdict |
|---|---|---|---|
| Japan | Militant and aggressive | Aggressive in R1–3 in every game, then passive from about R5–9 in 6 of 8 (fleet idle, air bought instead of ground units). Active again late in 301, 303 and 307. Income swung by about 20 (37 to 20 to 40). | Right identity early. The midgame passivity is a bot fault (fixes 6 and 1). |
| UK | The glue | The India to China tank stack made the UK the most consistently relevant Allied power. It never engaged Germany or helped Russia, so it acts as a spearhead in Asia rather than glue. Income reached 39–41 in 301, 306 and 308, the highest of any power at the end. | Half met. Needs a Europe or Moscow commitment (fix 7). |
| Germany | Strong, slowly wears down | Either it collapses (301: 36 to 11; 306: 36 to 12, both after lost stacks) or it grows (303, 304 and 307: up to 43–44 after taking Russia). It wore down slowly in no game. | Not met, both ways. Mostly bot-driven variance (fixes 3 and 6), plus the income from conquered Russia (section 5). |
| US | Slow, steady ramp | Income flat at 23–26 in 301, 303 and 306. It grew only by capturing (305: 43, 307: 41, then down to 25). Marginal or low-impact in 6 of 8 games, decisive only in the R5 raids of 305 and 308. | Not met. Both a bot problem (fix 5) and a rules question (section 5). |
| Russia | Fun, must not collapse early | Fun and decisive in 301, 305, 306 and 308. Collapsed in 302 and 303 (dead by R3–4), in 304 (dead from R10) and in 307 (dead from R12). In 4 of 8 games the Russia seat had nothing to do for the last third or more of the game. | Failed in half the games. This is the biggest identity miss and the one most tied to the result. |

## 5. Balance changes

### Corrections to the supervisors' rule claims

- **Scorched earth already applies to Germany.** Germany's 43 = its own land (32) + Russian land at half, rounded up (Moscow 3, Ukraine 2, Urals 2, Baltic States 1, Volga 1, Caucasus 1, Siberia 1, total 11). The suggestion in 303 and 304 to "apply scorched earth to captured Russian land" would change nothing.
- **The mass levy is 1 infantry per original Russian facility,** so 2 per turn while Russia holds both Moscow and the Urals. It is not a flat 1.
- **Loot comes only from capturing a facility,** and takes half of the loser's banked credits.
- **The US mobilisation bonus is paid partly as Lend-Lease.** It reaches +6 by R7, but up to 4 of that goes to Lend-Lease, which helps explain the US income staying flat at about 24 when it captures nothing.
- **Only one AA gun fires per side in a battle.** That is why 3 mobile AA did not stop 10 fighters in 303.

### Rule and setup changes (evidence suggests them; test with the harness)

1. **VP win must be held through two consecutive rounds, or not checked before about R6–8.** The R5 and R6 Allied wins (305, 308) came from one-round grabs.
   - Turn order also matters here. The VP check comes at the end of the round, and the US and Russia move after Germany, so the Allies get the last move before every check. That probably makes single-round VP spikes easier for the Allies (hypothesis).
   - Holding for two rounds removes that edge. I would do this even after the bot fixes. Do not raise the threshold to 11 until the hold rule has been measured.
2. **Make Moscow harder to take early.** Moscow fell in every Axis win, in R3 at 54% (302) and 82% (303).
   - Apply bot fix 2 first. If Moscow still falls before R5 in more than about 20% of harness games, add 2–3 infantry to Moscow's setup or make the Moscow levy 2 infantry.
   - Avoid an artificial ban like "no capital attack before R4".
3. **Cut Germany's income from conquered Russia.** Under the current rule Germany reaches 43, about 134% of its start, after Moscow falls (303, 304, 307).
   - Rounding down instead of up gives about 39.
   - The occupier could also get 0 from Moscow.
   - Either keeps Germany wearing down rather than snowballing. Seen in 3 games, so it is a medium-confidence hypothesis.
4. **US ramp: decide whether it should come from mechanics.** Today the net ramp is about +2 once Lend-Lease is paid.
   - Option: pay Lend-Lease on top of the bonus instead of out of it.
   - Hold this until fix 5 is in. The US is low-impact today mainly because of how it plays, and the Allies already win fast games.
5. **Loot.** Cap it at 25% of the bank, or about 8 credits.
   - It matters mostly because the bots bank 40 to 70 credits. Re-check after fix 4, since loot may stop mattering once spending is fixed.
6. **Leave these alone for now, as single-game or bot-caused hypotheses:**
   - Fighter attack 6 and Japanese air stacks (303 only).
   - Japan's China garrison: Interior China starts neutral, so fix Japan's bot garrison logic first (fix 1).
   - Italy's starting garrison (fix 1 first).
   - The neutral penalty: it was used by all sides and looks fine.

### Bot problems that look like balance problems

These are covered by the fixes in section 2 and should not get rule changes:

- **Credit banking** (fix 4).
- **Germany's collapses** to income 11–12 (fix 3).
- **Italy and China flipping back and forth** (fix 1).
- **Japan's midgame passivity** (fix 6).
- **The idle UK home army and US army** (fixes 7 and 5).
- **Russia emptying its capital** (fix 2).

Measure the win rate and arc only after these are in. Today's 4/8 is two kinds of blunder roughly cancelling out, not balance.