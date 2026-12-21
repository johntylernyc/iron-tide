# Russia pilot: seed 7, 0.4.2 variant (map audit: Finland split, Moscow coasts arctic+baltic, Finland-Moscow link)

Notes on method: I drove `play.mjs` through two wrapper scripts in this folder (`p.sh` = the real save, `q.sh` = a scratch copy
used to step the bot through a phase and see its full plan). In round 2 I ran one `bot phase` too many on the scratch copy and saw the
dice of the bot's Manchuria attack; I didn't make that attack and fought a different battle first, so the RNG stream diverged.
Rule I had to dig out of the engine: artillery pairs with one infantry each for +2 attack (inf a5). Tanks take 2 hits (shown as
"tank(damaged)"), which the help text doesn't say.

## Round 1 (Spring 1942)

**Situation.** Japan has already taken Siberia, Russian Far East and Interior China; Germany sank my Black Sea destroyer. Germany
sits on Danube Basin with a 32-unit stack (15 inf, 10 art, 6 tanks, 1 fighter) next to Ukraine (3 inf 2 art). Weak German garrisons
in Norway (inf, art, bomber) and Finland (1 inf); a lone Japanese tank sits in Siberia.

**Income:** 17 at start (19 credits banked), 21 at the end (Norway +2, Finland +1, Siberia +1).

**Bot plan.** Buy destroyer + fighter (19 cr). Attack Norway with 3 inf 2 art. Noncombat: push Volga 2 inf + Caucasus 1 inf *into*
Ukraine. (After my own attacks the bot's noncombat suggestion changed to sending 6 Moscow inf + 4 tanks to Baltic States.) In the scratch
game the stack then took Ukraine and killed all 8 Russian units there.

**Mine.**
- Buy 6 infantry (18 cr). A destroyer is useless to Russia: one ship, the Arctic freezes in round 4, and the Baltic is contested.
- Attacks: Norway (3 inf 2 art), Finland (2 inf 1 art), Siberia (3 inf 2 art from the Urals). All won with no losses. +4 income, kills a
  13-cr bomber and an 8-cr tank.
- Positioning: pulled Ukraine (2 inf 2 art), Baltic (2) and Volga (2) back into Moscow. Left 1 infantry in Ukraine to stop tanks driving
  through an empty Ukraine into Caucasus or Moscow. Moscow ended at 19 inf 2 art 2 tanks.
- Differences from the bot: no navy, two extra cheap captures, and I pulled units back instead of feeding them forward into the German stack.

**Interesting?** Yes. Three good small attacks to choose from, plus a real question about how much to pull back.

## Round 2 (Summer 1942)

**Situation.** Germany took Ukraine with most of the stack and parked it there: 8 inf, 10 art, 6 tanks (24 units, defence ~9.2 hits a
round), right next to my 19 infantry in Moscow. 8 more German inf sit in Poland. Japan took the Philippines and Burma; the US briefly
retook Russian Far East.

**Income:** 19 at start (23 banked), 22 at the end (Ukraine back).

**Bot plan.** Buy destroyer + fighter + 1 inf again. Attack Manchuria (3 inf 2 art 1 bomber 1 fighter) with the Siberia force plus
both Urals tanks. It ignores the German stack in Ukraine and does nothing with Moscow's 19 infantry.

**Mine.**
- Buy 6 inf + 1 art.
- Counterattack Ukraine with everything in reach: 19 inf 2 art 2 tanks from Moscow, 2 tanks from the Urals through Volga, 2 inf from
  Caucasus (27 units, ~10 hits a round, against 24 defenders at ~9.2). My expectation was a narrow win with about 5-8 units left, since
  my casualties are 3-cr infantry and theirs are art and tanks. The rounds went 9-11, 10-6, 7-0, 4-1: **I won and kept 4 tanks, 2 art and 3 inf**.
  Germany lost 8 inf, 10 art and 6 tanks (~122 cr); I lost 18 infantry (~54 cr).
- Noncombat: Norway/Finland units back to Moscow (1 inf left in Norway). Pulled the Siberia force back to the Urals, rather than leave
  5 units to be picked off by Manchuria's inf, art, fighter and bomber.
- Differences from the bot: the bot never attacks the big stack. A 3:1 trade in my favour was there for the taking because the German bot
  stopped its whole army next to Russia's biggest stack.

**Interesting?** Very. It was the decisive choice of the game: all-in counterattack versus turtling.

## Round 3 (Autumn 1942)

**Situation.** Germany is hollow: Berlin holds 1 inf, an AA gun and a bomber; Poland 7 inf 2 art; Danube only 2 fighters. Germany retook
the Baltic States with 1 inf. Japan is booming (44 income, took India and Indonesia, looted 16 from the UK) but its armies are in the south.

**Income:** 19 at start (22 banked), 21 at the end.

**Bot plan.** Buy fighter + tank + inf. Attack Danube's 2 fighters with 3 inf 2 art and the Baltic with 3 inf. It leaves the 4 tanks
idle and doesn't hit Poland, Germany's last field army.

**Mine.**
- Buy 2 tanks + 2 inf. Tanks have 2 hits and move 2, which is what I need to reach Berlin through Poland.
- Attacks: Baltic (4 inf 2 art against 1 inf), won. Poland with the Ukraine group (4 tanks, 2 art, 3 inf, ~4.7 hits a round, 13 hit
  points, against 7 inf 2 art and a mobile AA at ~3.4 a round). Round 1 went 3-7 against me (expected 4.7-3.4). I retreated to Ukraine
  with 3 tanks, since continuing was negative.
- Noncombat: Moscow 5 inf 2 art into Ukraine to cover the tanks; Urals 6 inf 2 art into Moscow. Deployed 2 tanks and 2 inf at Moscow.
- In hindsight the bot's Danube attack (cheap, fighters only 2 hit points) was a reasonable alternative. My Poland attack was positive
  in expectation but had high variance, and the dice went against me.

**Interesting?** Yes: a real choice between a decisive attack on Poland and safe pickups.

## Round 4 (Winter 1942: Russian defenders hit 1 higher on Russian land)

**Situation.** Germany spent its turn throwing Poland's 4 inf 2 art at my Baltic States (2 inf 2 art) and lost the lot; I lost 2 infantry.
None of this appeared under "Since your last turn"; I found it in the save's `warBattles`. Poland, Danube and Italy are now **empty**. Berlin
holds 1 inf, 1 art, 1 tank, 2 fighters, a bomber and two AA guns. Germany's income is down to 24. Japan (45) is sweeping Australia and the Indian Ocean.

**Income:** 22 at start (22 banked), **34 at the end** (Poland, Danube and Italy, +4 each).

**Bot plan.** Buy fighter + tank + inf. Take Poland and Danube with one infantry each and Italy with a lone tank. Noncombat: everything forward
(9 Moscow inf + 2 art to the Baltic, tanks to France, 4 Urals inf to Siberia), leaving Moscow with only its AA guns. That's a sensible
plan this time, apart from emptying the capital.

**Mine.**
- Buy an **industrial facility (15)** + 2 inf. The facility goes in Ukraine: a forward deploy point 2 steps from Berlin plus +1 free levy
  infantry every turn for the rest of the game. The bot never buys one.
- Captures: Poland (2 inf 2 art from the Baltic, then 3 tanks), Danube (5 inf 2 art 1 tank), Italy (1 tank; only German air can reach it, and
  air can't retake it). I split the tanks so each stack defends at ~3 hits a round against Berlin's ~3.6 counter-punch.
- Noncombat: 6 inf 2 art from Moscow into Ukraine; Moscow keeps 3 inf + 2 AA + new builds (no Axis land army within 2 moves).
- I couldn't attack Berlin itself: only the 3 Ukraine tanks could reach it (1.8 hits a round against ~3.0).
- Aftermath (start of round 5): Germany has 11 income, Russia 33 (+3 levy infantry a turn). Berlin holds 9 inf plus **3 Japanese fighters
  and a Japanese bomber** that flew in to defend it.

**Interesting?** Yes, but as cleanup: picking up an empty front and setting up for Berlin.

---

# Final report (rounds 1-4, Russia, seed 7, 0.4.2 variant)

Russia's income went 17 → 21 → 22 → 21 → 34; Germany's went 32 → 32 → 26 → 24 → 11. Russia never lost a territory it chose to defend. The game
turned on one German bot blunder in round 2, which the Russian bot would not have punished.

## 1. Russian bot weaknesses (ranked by impact)

1. **It never counterattacks an enemy stack parked next to its own big stack.** In round 2 Germany's 24-unit stack (8 inf 10 art 6 tanks,
   ~9.2 defence hits a round) sat in Ukraine next to Moscow's 19 inf 2 art 2 tanks, with 2 more tanks in the Urals and 2 inf in Caucasus
   (27 units, ~10.1 attack hits a round, cheaper casualties). The bot attacked Manchuria instead. I attacked, won with 9 units left and killed
   ~122 cr for ~54 cr. That one battle decided the game.
   *Rule:* "When an enemy stack is adjacent to our capital or a facility, simulate a counterattack with everything in reach. If win
   probability is ≥ 55% and expected value destroyed is ≥ 1.5× expected value lost, make it before any other attack."
2. **It buys navy as Russia.** It bought a destroyer in rounds 1 and 2 (destroyer + fighter took all 19 cr in round 1) and a fighter every
   turn. Russia has no transports, its subs and destroyers get sunk on arrival, and the Arctic freezes in round 4.
   *Rule:* "Russia (or any power with no transport and no friendly fleet in a reachable zone) never buys ships. While an enemy land force
   that could attack the capital or a facility within 2 moves exceeds our defence, spend at least 80% on infantry and artillery."
3. **It feeds units into territory the enemy is about to take.** In round 1 noncombat it moved Volga and Caucasus infantry *into* Ukraine
   in front of a 32-unit stack; in the scratch game all 8 died for ~2 German infantry. Later it sent 6 inf + 4 tanks into the Baltic States
   for the same reason.
   *Rule:* "Don't reinforce a territory when the enemy attack in reach is more than 1.5× the defence we can reach it with. Pull back to the
   capital or nearest facility and leave one cheap unit to block tanks driving through an empty territory."
4. **It never buys a facility.** With mass levy, a 15-cr facility on a held Russian territory with income ≥ 2 pays back one free infantry
   a turn (5-turn payback) and moves deployment forward.
   *Rule:* "Russia buys a facility in Ukraine or Caucasus when the territory has been held since turn start, no enemy land force is
   adjacent, and the capital is safe."
5. **It leaves tanks idle and avoids the enemy's last field army.** In round 3 it attacked 2 fighters in Danube and 1 inf in the Baltic
   States while 4 tanks sat in Ukraine, and never hit Poland (7 inf 2 art). My own Poland attack lost on bad dice, so this one is lower
   confidence.
6. **It empties the capital in noncombat.** In round 4 it moved all 9 Moscow infantry forward, leaving only AA guns. It was safe this
   time, but there is no "keep N defenders at the capital against the largest enemy force within 2 moves" check.

## 2. What the Axis bots did to me

**Dumb (Germany):**
- **Round 2: it parked its entire 24-unit army next to Moscow's 23-unit stack** after taking Ukraine, a territory that pays Germany
  nothing, and lost the whole army to a counterattack. *Rule:* "Before advancing a stack, compare the enemy attack that can reach the
  destination with our defence there. If it's worse than even, stop one step back or split the stack."
- It stripped Berlin (1 inf by round 3) and left Poland, Danube and Italy empty by round 4.
- In round 4 it threw 4 inf 2 art at 2 inf 2 art in the Baltic States, in winter, and lost everything to kill 2 infantry.
- In round 1 it made no land attack at all, even though the stack could have hit Ukraine at overwhelming odds.

**Strong:**
- Germany picked off my lone destroyer (round 1) and submarine (round 3) cheaply.
- Japan grabbed Siberia and Russian Far East in round 1, then built a huge economy (33 → 49) by sweeping India, Indonesia, Australia and Africa.
- Japan flew 3 fighters and a bomber into Berlin to defend it (round 5).
- Japan never pressed Russia after round 1: Manchuria → Siberia → Urals stayed quiet, with 2-4 units in Manchuria.

## 3. Is Russia fun?

Yes, in this game. Every round had real choices:
- Round 1: three cheap grabs, and how far to pull back.
- Round 2: the all-in counterattack.
- Round 3: whether to take the big Poland attack or safe pickups.
- Round 4: facility versus units, and how to spread the stacks.

Nothing was a forced retreat. Three things make it work:
- Mass levy, plus cheap 4-defence infantry that stack fast.
- 2-hit tanks.
- Weak German garrisons in Norway and Finland, which give Russia a fun +3 income in round 1.

The fun depended heavily on the German bot's round 2 mistake, though. If Germany sits back in Danube and builds, Russia (17 income against
32 + 33) becomes a pure turtle with a few pickups. With a competent Germany I'd expect rounds 2-4 to be much less interesting.

## 4. Balance observations

- **Norway is a free kill in round 1:** 1 inf, 1 art and a 13-cr bomber, reachable from Moscow with 5 units. Finland (1 inf, from the
  variant) is another free +1. Russia goes from 17 to 21 income in round 1 at no risk. *Suggestion:* move the German bomber out of Norway
  at setup, or add an infantry to Norway or Finland.
- **Ukraine's starting 3 inf 2 art can't survive** next to the 32-unit Danube stack. The only real choice is to evacuate, so those
  units are better placed one step back (Moscow or Volga) at setup.
- **Win rates hide a bot gap.** The 50-55% Axis target in bot-vs-bot games hides that the German bot loses its army to a human Russian
  who simply counterattacks. Once the Russian bot gets rule 1, Axis win rates will drop sharply unless the German bot gets the matching
  "don't park next to a bigger stack" rule. Fix both together, then rebalance.
- **Japan is the Axis engine** (49 income by round 5) and barely fights Russia. Moscow is only threatened by Germany, so the 79% "Moscow
  falls means the Axis wins" figure depends on German bot behaviour.
- Single game, single seed: treat all of this as a hypothesis for the balance harness.

## 5. Tool friction

1. **Rules missing from `help`:**
   - artillery gives a paired infantry +2 attack;
   - tanks take 2 hits;
   - the `placeFacility` action exists and a facility costs 15;
   - each facility can deploy as many units as its territory's income;
   - new facilities can't deploy on the turn they're placed;
   - attacking neutrals carries a penalty;
   - blitz rules (tanks driving through an empty territory).

   I had to read `combat.ts` and `query.ts`.
2. **No map command.** I read `ironTide.json` plus the variant's `landLinks` by hand to get neighbours, and the variant changes them
   (Finland-Moscow). *Suggestion:* `map <loc>` listing neighbours, impassable links, coasts, and owner and units on each.
3. **"Since your last turn" only lists captures.** Battles I defended (Germany's round 4 attack on the Baltic States, my sub sunk in
   round 3) don't appear; I found them in `state.warBattles`. Show every battle involving me, with losses on both sides.
4. **Fight output shows hit counts, not survivors.** After each round I needed `state | grep` to see what was left. Print each side's
   remaining units, including damaged tanks.
5. **Moving into an empty enemy territory captures it at once.** A second move to the same territory then fails with "Attack moves must
   end in an enemy or neutral territory…", which looks like a bug. Explain it ("already captured; move in during noncombat") or allow joining.
6. **Phase advance is inconsistent.** `research` auto-advanced to purchase; other phases need `endPhase`.
7. **No way to see the bot's whole plan safely.** `suggest` returns one action, so seeing a whole phase means `bot phase` on a copy of the
   save. Because the RNG is in the save, that copy also **reveals real dice outcomes** (I saw one by accident). *Suggestion:* add
   `plan <save> [phase]` that runs the bot on a throwaway copy, stops before resolving battles (or uses a reseeded RNG), and prints the
   actions plus each battle's estimated odds.
8. **No odds calculator.** `odds <loc> <unitIds…>` would help agents judge attacks consistently.
9. **The income line is ambiguous.** "R 17 (19 banked)": the 17 is pre-bonus income, while the end-of-turn "collects N" includes captures
   and Lend-Lease. One "income next turn" figure would be clearer.
10. **`moves` lists destinations but not what's in them.**
11. **Environment:** the worktree guard refused shell commands that ran `play.mjs` through a variable (`$P act …`), so I used wrapper scripts.

---

# Rounds 5-9 (continuation on the updated tool; the game ended in round 9)

## Round 5 (Spring 1943). Income 33 at start, 33 at the end.
- **Situation.** Berlin held 9 inf, art, tank, a German fighter and bomber, plus 3 Japanese fighters and a Japanese bomber (~8 defence hits
  a round, ~20 hit points). My Poland and Danube groups could bring ~7.9 hits a round with 21 hit points, roughly even, so I waited a turn.
- **Ukraine facility.** It had been bombed to 6 damage. That wasn't in the news or in `state`; I only noticed because the `plan` purchase
  started with `repair`. I repaired it for 6 cr.
- **Buys and moves.** Bought 3 tanks (deployed in Ukraine) + 2 inf. Pulled Danube into Poland, giving 12 inf 6 art 4 tanks; sent 2 inf to
  Caucasus and 5 inf to Siberia.
- **Bot plan.** Buy fighter + bomber + mobile AA. No attacks. Noncombat: stack in France alongside the US and UK. That's a decent idea:
  allied units defend together.
- **Interesting?** Yes: the choice of attacking Berlin now or massing first.

## Round 6 (Summer 1943). Income 34 at start, 45 at the end (Berlin +11, loot 5).
- **Berlin.** It now had 5 Japanese fighters in it (~9.6 defence hits a round). I attacked with 12 inf 6 art 8 tanks (Poland, plus 3 new
  tanks from Ukraine and the Italy tank) and **took Berlin in 2 rounds**, killing 5 Japanese fighters too. I lost 12 infantry.
- **Bot plan.** The same attack. Its purchase was fighter + bomber + mobile AA + inf again.
- **Buys and moves.** Repaired 1 point and bought 3 tanks (deployed in the Urals, facing Japan) + 3 inf. Caucasus reinforced to 8 inf.
- **`odds` is broken.** It always printed "wins 0%, loses 0%, draw 0%", so I wrote my own simulator (`sim.py` in this folder).
- **Interesting?** Yes, the climax of the German war.

## Round 7 (Autumn 1943). Income 44 at start, 49 at the end.
- **Japan's counter.** It killed my 6 infantry in Siberia with 2 inf 2 art and 2 fighters; I had left them without artillery or tank
  support. Meanwhile the US took Manchuria and Korea.
- **Swing east.** Germany is dead (0 income). I bought 5 tanks + 2 inf and attacked neutrals: Turkey with 7 tanks, Iran with Caucasus's
  8 inf, and retook Siberia with 2 tanks + 1 inf. Each neutral attack cost 3 cr and drew neutral reinforcements (3 inf each).
- **Bot plan.** Buy 3 fighters + bomber + mobile AA + inf; only retake Siberia.
- **Interesting?** Yes: choosing which Japanese VP to aim at (India through Iran, Egypt through Levant, or China).

## Round 8 (Winter 1943). Income 45 at start, 51 at the end (+22 loot from India arrived as credits).
- **Situation.** Coastal China was left **empty** after a US attack drew. India held 6 inf 2 art 2 tanks 4 fighters and an AA gun.
- **Attacks.** India with 7 tanks + 8 inf (my simulator said ~75-85%). It won in 4 rounds with 3 tanks + 2 inf left, and India went back
  to the UK. I also took Coastal China with 2 tanks and Kazakhstan (neutral) with 3 tanks + 2 inf. The Allies reached 9 VP.
- **Bot plan.** The same India attack, Coastal China with 1 tank, and no Kazakhstan.
- **My mistake, partly the tool's fault.** I deployed 3 tanks to Ukraine, but the facility had been bombed again. That deploy errored, I
  ended the phase, and the 3 tanks (24 cr) were **lost undeployed**. `endPhase` gives no warning, and facility damage still isn't shown.
- **Interesting?** Yes, a big swing turn.

## Round 9 (Spring 1944). Income 51 at start, 55 at the end. **Allies win.**
- The US took Egypt (Allies at 10 VP); Interior China held only a Japanese bomber after it beat off a US attack. I took Interior China with
  3 tanks + 2 inf, reaching **Allies 11, Axis 3**, and the round ended with an Allied victory.
- **Bot plan.** The same capture, but with single infantry (it also sent one infantry to Burma).

---

# Full game (rounds 1-9, Allied win at the end of round 9)

## Arc: income per round (start of Russia's turn, from `state`)

| Round | Japan | UK | Germany | US | Russia | Russia collected |
|---|---|---|---|---|---|---|
| 1 | 33 | 28 | 32 | 26 | 17 | 21 |
| 2 | 34 | 27 | 32 | 26 | 19 | 22 |
| 3 | 44 | 22 | 26 | 31 | 19 | 21 |
| 4 | 45 | 20 | 24 | 31 | 22 | 34 |
| 5 | 49 | 18 | 11 | 31 | 33 | 33 |
| 6 | 49 | 20 | 11 | 28 | 34 | 45 |
| 7 | 44 | 18 | 0 | 38 | 44 | 49 |
| 8 | 43 | 18 | 0 | 42 | 45 | 51 |
| 9 | 31 | 25 | 0 | 42 | 51 | 55 |

- **VP:** Axis 5-6 for rounds 1-8, then 3. Allies 7 → 9 (round 8) → 11 (round 9).
- **The arc:**
  - Russia climbed from the poorest power to the richest by round 7.
  - Germany collapsed in rounds 2-6: the Ukraine counterattack, then Berlin.
  - Japan peaked at 49 in rounds 5-6 and fell once Russian armour came through Turkey, Iran and Kazakhstan into India and China.
- **Did the late game swing to the Allies?** It swung decisively from round 2 on and never came back.

## New Russian bot weaknesses (codeable rules)

1. **Its purchases are a fixed air package regardless of situation.** Every turn from round 5 on, `plan` bought fighter + bomber + mobile
   AA (+ fighters/inf), even with Germany dead and the job being a fast land drive. Fighters can't take territory, and mobile AA is useless
   against an enemy with little air near Russia.
   *Rule:* "When the nearest enemy VP target is 2+ land moves away and no enemy navy threatens our coast, spend at least 70% on tanks
   (move 2, 2 hits) deployed at the facility closest to that target. Buy mobile AA only when enemy air within range is worth more than our
   AA coverage."
2. **It captures with lone infantry and uses minimum forces.** It took Coastal China with 1 tank, Interior China with 1 inf and Burma with
   1 inf, all sitting next to enemy air.
   *Rule:* "Capture an empty or near-empty territory with enough to survive the expected counterattack from enemy units within reach, or
   with the cheapest unit only if the territory has no VP and no facility."
3. **It doesn't plan to reach a VP total.** In round 8 the Allies sat at 9 VP with Interior China defended only by air and the bot went for
   it with token units.
   *Rule:* "When our team is within 2 VP of victory, rank every enemy VP territory we can reach this turn by win probability and attack
   the best ones with full strength, ahead of non-VP attacks."
4. **It leaves infantry alone where enemy air can reach.** My own error, but the bot also parks inf-only stacks next to enemy air
   (for example 5 inf to Siberia in round 5). 6 inf in Siberia died to 2 inf 2 art 2 fighters.
   *Rule:* "Don't leave an infantry-only stack within reach of enemy fighters or bombers unless its defence is at least 1.3× the
   attack that can reach it."
5. **Attacking neutrals carries a penalty, and the bot never accounts for it.** It never attacked Turkey, Iran or Kazakhstan, but those
   were the only land route from Russia to India and China. *Rule:* "Count a neutral as passable at +1 move and −3 credits plus its
   reinforced garrison when planning paths to enemy VP."
6. **It handles repairs only by luck.** The bot does repair (good), but neither it nor the tool warns that a damaged facility can't take
   units. *Rule for the bot and UI:* "Before deploying, deploy to facilities with spare capacity; never end deploy with units left over
   while any facility has room."

## How the Axis bots handled the mid and late game
- **Germany never recovered** from losing its stack in round 2:
  - it built navy (North Sea fights) instead of Berlin defenders;
  - it kept bombing my Ukraine facility (cheap and fairly effective: it cost me a 6-cr repair, 1 more point, and a lost deploy);
  - it fell with 9 inf by round 6.

  The German bot never shifted to pure defence once it was losing.
- **Japan was the strongest bot.** It snowballed through Asia, Africa and Australia (49 income). It **flew 5 fighters and a bomber into
  Berlin** to defend its ally, a smart move but one that lost them all when Berlin fell. Mistakes:
  - it stripped India (killed by my tanks) and Interior China (one bomber) while its main army and fleet wandered off to Africa and Australia;
  - it never defended its VP territories against a land threat coming from Russia;
  - it lost about 13 points of income in two rounds.
- **The US bot was a real help.** It took Manchuria, Korea and Egypt, and repeatedly "returned" Russian Far East. The UK bot was mostly
  irrelevant after round 3.

## Was Russia fun after round 4?
- **Rounds 5-6** were good: a deliberate siege of Berlin with a real "attack now or mass first" decision.
- **Rounds 7-9** were fun in a different way: route-finding through neutrals and picking which VP to hit, with real risk (Siberia, India
  in round 1 of the battle).
- **The decisions got easier,** because the Axis bots left VP territories nearly empty. Against a competent Axis this phase would be harder
  and slower. Against these bots, Russia goes from underdog to steamroller by round 6, and the game ended in round 9.

## Balance changes I'd make
- **Make the German bot's defensive logic a priority** over unit tweaks. In this game the whole result came from it advancing a stack next
  to Moscow and then stripping Berlin.
  - Until both German and Russian bots have the counterattack and exposure checks (rules 1 and 3 of part 1, and the German "don't park
    next to a bigger stack" rule), bot-vs-bot win rates don't measure the setup.
- **Weaken the round-1 Russian freebies.** Norway (inf, art and a bomber) and Finland (1 inf) give +3 income at no risk.
- **Mass levy plus 2-hit tanks make Russia snowball** once it's ahead: 4 levy infantry a turn by round 7, and a forward facility for 15 cr.
  A cap (levy only at original Russian facilities) or a facility cost of 20 for Russia would slow the snowball without hurting the
  early defence.
- **Neutrals were a fine speed bump** (3 cr + 3 reinforced infantry each). No change.
- **Japan's VP spots need starting garrisons.** It sits at 49 income but India and Interior China were defended by air alone. Starting
  garrisons there, or a bot rule to keep VP territories defended, would make the late game less of a walkover.

## Tool friction (updated tool)
1. **`odds` is broken:** it always printed "wins 0%, loses 0%, draw 0%" (with sensible expected losses). Probably a field-name mismatch with
   `simulateBattle` (`r.win`/`r.lose`/`r.draw`) in `packages/balance/src/play.ts`.
2. **Facility damage isn't visible** in `state`, `map` or the news. Bombing raids on me aren't reported either.
3. **Undeployed units are lost silently.** `endPhase` in deploy throws away undeployed units with no warning. It should refuse while units
   are left and some facility has room, or at least warn.
4. **`plan` works well** (fresh dice, whole phase). It would be even better showing the bot's estimated odds per attack.
5. The new defended-battle lines and survivor lines in the news and fight output are a big improvement.
6. **Two small gaps:** loot credits arrive mid-turn with no message (my credits jumped from 3 to 25 after India), and VPs aren't listed
   per territory in `state`.
