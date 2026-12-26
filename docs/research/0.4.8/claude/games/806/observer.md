# Observer log: seed 806, setup P4-S+M (Moscow +2, Urals +2, Siberia +3, Egypt +1 infantry), frozen bot rc1 2086bb0

## Round 1
- **Score:** VP Axis 6 / Allies 7 (win at 10). Income at start of round 2: J 34 (bank 38), UK 30 (31), G 32 (35), US 26 (27), R 22 (22). Japan reported 37 and Germany 35 after their own turns; Russia's Korea walk-in and Ukraine/Baltic retakes cut both.
- **Japan, aggressive:** 27 to 34 income, +1 VP (Interior China), took Philippines, Borneo, Indochina for 2 infantry. 4 transports massed for Indonesia (VP) then India. On track.
- **US, slow ramp:** 21 to 26 from neutral Brazil and Mexico; Atlantic fleet in the Caribbean, nothing engaged yet. On track, and still the lowest major income.
- **UK, the glue:** Iran taken (+2, Lend-Lease land condition), Mediterranean cleared of 3 German ships, India at 7 inf + tank + AA. But it lost battleship, carrier, cruiser, 2 destroyers, transport and 2 fighters; its navy is 1 cruiser and 1 sub. Weaker than intended.
- **Germany, strong early then wearing down:** the wearing down came in round 1. All 8 tanks died in Ukraine; no armour left, income flat at 32, both gains lost. Holds 9 inf + 4 art in Poland, 4 subs at Grand Banks.
- **Russia, holding and fun:** 14 to 22 income, Ukraine and Baltic States retaken, Korea taken free, Moscow at 10 inf + 4 art. Ahead of track.
- **What decided the round:** Russia's Ukraine counterattack, 77 credits of German units for 24. Second: German subs sinking the UK battleship and carrier (36 credits) at no loss.
- **Skill effects (player mistakes):**
  - Germany left 8 tanks with 1 inf + 2 art in Ukraine next to the Moscow stack, with 9 inf + 4 art held back in Poland. Biggest error of the round.
  - UK attacked the Baltic without a loss order (fighter died before the cruiser) and withheld the battleship; lost 2 fighters + cruiser for 1 destroyer at 90% odds.
  - UK moved battleship and empty carrier to Grand Banks inside reach of 4 subs with no destroyer screen (Germany gave 96% odds).
  - Japan left Korea empty: 3 income to Russia for one infantry step.
- **Structural effects (setup or map):**
  - UK moves before Germany and can sink 4 German ships before Germany acts; Germany answers with 4-5 subs against a UK fleet with no Atlantic destroyer. Both openings are near-automatic and swingy.
  - No US Atlantic destroyer at start, so aircraft cannot touch the subs in round 1.
  - Round 1 neutrals are cheap: Japan +10 income for 2 infantry, US +5 for 2 infantry and 6 credits.
  - The P4-S+M extra infantry (Moscow +2, Urals +2) fed the Ukraine counterattack; watch whether Russia is now too strong rather than too weak.
- **Flagged as unfair or broken:** `fight` silently ignores a lossOrder field and the loss order locks once combat starts; `bombardTarget` blocks all battles until sent and is missing from `help`; `moves <unitId>` answers "none of your units there"; `map`/`odds` with no region print "undefined"; `map` omits the canal link Red Sea to E. Med. Two players (J, G) tried to run the bot on a scratch copy of the save; both say it failed before any dice were seen.
- **Bot-improvement candidates (player beat the bot):**
  - Russia: bot ignored the tank stack. Rule: if an enemy stack adjacent to my main army can be attacked at 90%+ odds with a positive value trade, and the capital still holds against what can reach it next turn, attack it.
  - Germany (inverse): never end a turn with armour in a territory where the enemy counterattack is above about 70%; pull tanks back and leave infantry.
  - Japan: bot sent one fighter alone at Indochina and scattered raids on Kamchatka and Siberia. Rule: no land attack without ground units to hold it; prefer a 2-income neutral at 85%+ over a 1-income enemy territory.
  - US: bot planned no attacks. Rule: in round 1 take any adjacent neutral where income gained repays the 3-credit penalty plus expected losses within 3 turns.
  - UK: bot skipped Iran; same neutral rule, plus bonus weight for a Lend-Lease route condition. The bot's plan to add the battleship to the Baltic attack was better than the player's.

## Round 2
- **Score:** VP Axis 7 / Allies 7 (win at 10). Income at start of round 3: J 40 (bank 44), UK 30 (31), G 29 (32), US 28 (29), R 25 (25). No power was stuck mid-turn; Japan is to play round 3.
- **Japan, aggressive:** 34 to 40 income, +1 VP (Indonesia), facility on Interior China. Peaked at 44, then lost Burma to the UK and Korea to Russia in the same round. Fleet (2 carriers, 2 cruisers, 3 destroyers, 2 subs, 3 transports) in the Java Sea with 3 inf + 3 tanks on Indonesia for India in round 3. On track, but leaking at the edges.
- **US, slow ramp:** 26 to 28 (Argentina, no loss). 4 transports, battleship, carrier and 2 destroyers in the Western Atlantic, two transports loaded; first European landing not before round 4. On track and still slow.
- **UK, the glue:** income flat at 30. Retook Burma (24 credits killed for 12) and stacked India to 8 inf, 1 art, 3 tanks, AA. Doing the job on land; still no navy, so London's 7 inf + 2 art cannot move.
- **Germany, strong early then wearing down:** 32 to 29, lost Norway & Sweden and Finland. Ukraine raid killed about 49 credits for 18 and retreated. Poland holds 9 inf + 9 art + fighter + bomber, but only 2 tanks exist and Italy (VP) is empty.
- **Russia, holding and fun:** 22 to 25 (peak this game), three wins for 2 infantry. Moscow at 11 inf + 7 art + 2 AA. Ahead of track for the second round.
- **What decided the round:** nothing swung VP beyond Indonesia. The two trades that mattered were Germany's hit-and-retreat in Ukraine (+31 credits net) and the UK's Burma counterattack, which removed Japan's land arm against India and left only the sea landing.
- **Skill effects (player mistakes):**
  - Japan left 2 inf, 2 art, 1 tank in Burma next to a 7-infantry India stack, and did not check the bot's attack plan; lost 24 credits and the land route.
  - Japan garrisoned retaken Korea with 1 artillery; Russia took it again with 2 infantry (88%). Second round running, 3 income each time.
  - Japan left Interior China (VP + new facility) empty with 2 UK tanks adjacent in Burma.
  - Germany emptied Italy (VP) while 2 loaded US transports sit in the Atlantic; left 1 infantry each in Norway and Finland to be picked off.
  - Russia left 4 tanks forward in Ukraine again inside reach of the Poland stack; lost 3 of them. Caucasus (VP) is still empty.
- **Structural effects (setup or map):**
  - India is exposed by round 3 even after a maximum UK build: the 5-unit facility cap is the limit, and the UK player's own estimate is a 30-50% Japanese capture.
  - Retreating aircraft land in the retreat territory with the army, so hit-and-retreat costs the attacker nothing in position. It favoured Germany here and will favour any big stack.
  - Japan at 40 against the US at 28, with no US pressure on Europe before round 3-4. The UK cannot rebuild a fleet and defend India on 30.
  - Korea at 3 income sits one step from Siberia's P4-S+M infantry (+3), a standing free grab unless Japan garrisons it properly.
- **Flagged as unfair or broken:** amphibious move order is unexplained (cruisers cannot join until loaded transports have moved; carriers and destroyers get the generic "attack moves must end in enemy territory" error); `help` omits `bombardTarget` and the rule that a transport cannot carry two heavy units; `odds` cannot forecast an enemy attack on your own territory and works only after the neutral fee is paid; `moves <unitId>` and `map`/`odds` with no region still fail as in round 1. US flagged Japan's income lead as steep.
- **Bot-improvement candidates (player beat the bot):**
  - UK: bot planned no attack with 99% odds at Burma. Rule: attack any adjacent enemy stack at 95%+ when expected kills exceed expected losses and the home territory still holds against next turn's reach. Also: when a VP facility faces a landing next turn, spend the full build cap there before any other move.
  - Germany: bot would have fought Ukraine to the end. Rule: after each combat round, retreat if the survivors would face a counterattack above about 70% and the value killed already exceeds the value lost.
  - Russia: bot sent 7 infantry at Manchuria at about even odds and 10 Moscow units at 2 defenders in Norway. Rule: size each attack to about 90% odds and no more; never pull the capital stack for a 2-unit target; skip attacks under 70%.
  - US: bot bought mobile AA with 4 enemy subs in reach and no destroyer in the buy. Rule: if enemy subs can reach the fleet and aircraft are present, buy a destroyer first. Also use aircraft, not transports, on a neutral when transports have a better target within 2 turns.
  - Japan: skipped the bot's 5-credit research roll and second transport to pay neutral fees; unproven, not yet a rule.

## Round 3
- **Score:** VP Axis 7 / Allies 7 (win at 10). Income at start of round 4: J 40 (bank 33), UK 29 (62), G 30 (33), US 28 (29), R 24 (24). No power was stuck mid-turn; Japan is to play round 4.
- **Japan, aggressive:** took India (VP) by sea on a 47% forecast, plus Malaya, Korea and the Far East; peaked at 50 income and 8 VP, then lost India, 32 banked credits and Manchuria in the same round. Ends where it started (40) with the landing force spent: 1 tank survived and died. Fleet intact off India; 2 tanks, 2 inf, 1 art and a bomber in Interior China for a second try. Aggressive as intended, but not converting.
- **US, slow ramp:** income flat at 28, no attacks for the third round. 4 loaded transports (2 tanks, 4 inf, 2 art) with battleship, carrier and 2 destroyers at the Azores; 4 more transports bought. First landing in round 4. On track, and slow is now very slow.
- **UK, the glue:** retook India at 100% for 1 infantry and looted 32; bank 62 on 29 income. India holds only 2 tanks, Burma 1 infantry. Doing the job; still no navy.
- **Germany, strong early then wearing down:** took Ukraine and the Baltic States without loss, then lost the whole eastern army (11 inf, 10 art, 2 tanks, 99 credits) to Russia's counterattack. 30 income, and only 3 inf, 2 art, fighter and bomber left in Poland. Worn down two or three rounds early.
- **Russia, holding and fun:** 13 inf, 7 art, 1 tank won Ukraine at 63% in 4 rounds for 12 infantry (36 credits); took Manchuria (+5). Income 16 to 24. Moscow has 4 inf, 2 art, 1 tank, 2 AA and no German stack in reach. Ahead of track.
- **What decided the round:** Russia's Ukraine strike. It removed Germany's only offensive army, so Moscow is safe for several rounds and the Axis must win in Asia. India changing hands twice left VP level and moved 47 credits of loot.
- **Skill effects (player mistakes):**
  - Germany parked its whole army (23 units, artillery-heavy, defending at 4 and 3) in Ukraine next to a larger Moscow stack instead of staying in Poland or striking Moscow from there.
  - Japan held India with 1 tank beside 2 UK tanks and 1 infantry while banking 65 credits; cost India, 32 credits and the VP lead. Manchuria (5 income) was left with 1 infantry against 5.
  - Russia left Caucasus (VP) empty for the third round and Ukraine with 1 infantry in front of 7 artillery.
  - UK left India with 2 tanks and no infantry under 3 cruisers and 3 empty transports; Japan can retake it and loot half of 62.
- **Structural effects (setup or map):**
  - Paired infantry and artillery attack at 5 each and defend at 4 and 3, so the first striker wins big-stack battles; one battle ended the eastern front in round 3.
  - P4-S+M infantry did the work: Moscow +2 and Urals +2 are about the margin in a 63% battle, and Siberia +3 took Manchuria. Russia now looks too strong, not too weak.
  - Loot of half the bank on a facility capture makes India a 15-then-32 credit swing per round, and it lands after purchase so the holder cannot spend it first.
  - A won landing cannot be reinforced that turn, so any captured VP facing land units falls back at once. US cannot reach Europe before round 4.
- **Flagged as unfair or broken:** a transport loading from two shores silently loses 1 movement, and the error says it "can't sail into them outside the attack-move phase" during that phase; moves cannot be undone, so odds show only after committing; default loss order killed an infantry rather than damaging a tank that heals next turn; `moves` shows "none" outside move phases; `odds` cannot forecast an enemy attack on your own territory; `map`/`odds`/`moves` with no region still print "undefined" or "No battle to forecast there". Japan and US both flagged the income gap (Japan read engine source, read-only).
- **Bot-improvement candidates (player beat the bot):**
  - Russia: bot bought 2 tanks and AA and did not plan the strike. Rule: if the enemy's main stack is adjacent and my attack is 60%+ while sitting still gives a lower chance of holding the capital than striking, attack round by round and retreat when odds fall below 50%.
  - Japan: bot planned no India attack. Rule: value a VP facility at its income plus expected loot, and land from a sea zone with no enemy ships so cruisers keep their bombardment. Still needs: do not attack a VP that cannot be held next turn.
  - UK: bot left Burma empty and bought a destroyer into 4 subs. Rule: put 1 blocker in every territory between an enemy tank stack and a VP; never buy a lone warship into a zone where enemy subs outnumber it.
  - US: bot bought AA and artillery with troops already exceeding lift. Rule: buy transports until lift matches the troops waiting at the port.
  - Germany (inverse): the player's move was the mistake; the rule from round 1 applies to whole stacks. Never end a turn adjacent to a larger enemy stack whose attack on you is above 50%.

## Round 4
- **Score:** VP Axis 6 / Allies 8 (win at 10). Income at start of round 5: J 51 (bank 82), UK 23 (26), G 16 (30), US 37 (38), R 25 (26). No power was stuck mid-turn; Japan is to play round 5.
- **Japan, aggressive:** retook India by sea with no loss (looted 31), took Burma, retook Manchuria for 2 infantry. Income 40 to 51, 82 banked and unspent. Fleet and 3 empty transports in the Arabian Sea aimed at Egypt; 6 tanks in India, Burma and Interior China for an Iran-Caucasus run. Now converting in Asia, but Coastal China and Indonesia (both VPs) stand empty.
- **US, slow ramp:** the ramp arrived. Sank all 4 German subs (32 credits), then took France and Italy with zero units lost; income 28 to 37. A second wave (4 inf, 4 art) waits at Grand Banks. On track, one round later than is comfortable.
- **UK, the glue:** lost India and 31 credits before it could move; income 29 to 23. Spent 29 on 4 transports and a destroyer to lift London, blocked Iran with 1 infantry, raised Egypt to 5 infantry and put a cruiser in the Red Sea. No attacks; all blocking.
- **Germany, strong early then wearing down:** killed 5 artillery and 1 infantry in Ukraine for 3 infantry, then retreated to Danube. Lost France, Italy, Poland, the Baltic States and the whole sub fleet in the same round; income 30 to 16. One army left (7 inf, 3 art, 2 tanks, fighter, bomber). Worn down by round 4, earlier than intended.
- **Russia, holding and fun:** no battles; walked a tank into Poland and an infantry into the Baltic States, income 19 to 25. Moscow has 12 inf, 4 art, 1 tank, 2 AA. Single infantry hold Ukraine and Caucasus (VP). Comfortable.
- **What decided the round:** the US double landing. Two VPs moved for no loss and flipped the score from Axis 8-6 to Allies 8-6. Germany's Danube stack must retake France or Italy in round 5 or the Allies need only 2 more VP, and Japan has left 2 empty.
- **Skill effects (player mistakes):**
  - Germany left France with 2 inf and 1 art, Italy with 1 inf, and 4 subs unescorted, while its army went east for a raid it did not hold. It also emptied Poland and the Baltic States on purpose, a gift of 6 income to Russia.
  - Japan banked 82 credits and left Coastal China and Indonesia empty with a US carrier group at the Carolines.
  - UK held India with 2 tanks and no infantry (flagged in round 3), costing the VP and 31 credits.
  - Russia keeps Caucasus (VP) on 1 infantry with 6 Japanese tanks two moves away; only the UK's Iran blocker covers it.
- **Structural effects (setup or map):**
  - India loot: 15, 32, then 31 credits in three rounds on a territory worth 5. The holder has no turn in which to spend the bank first.
  - Turn order (J, UK, G, US, R) lets the UK reinforce a US landing before Germany can answer, and pays Russia at once for walking into empty land.
  - Russian Winter applies only in round 4, after Germany has already moved, so it did nothing.
  - P4-S+M: Moscow's stack now deters Germany without fighting; Japan's 51 income against the UK's 23 is the live imbalance. Egypt +1 is what makes Egypt hold at 5 infantry.
- **Flagged as unfair or broken:** hit-and-retreat lets a whole force, aircraft included, retreat to a territory none of it attacked from; loss order locks when combat starts and `help` does not mention it; default sea loss order sinks destroyers before the battleship takes its free hit; ships cannot reposition in attack moves and `help` does not say so; `odds` cannot forecast an enemy attack on your own territory; `map` and `moves` with no region print "undefined" or "none of your units there".
- **Bot-improvement candidates (player beat the bot):**
  - Japan: bot skipped India (2 tanks, 1 VP, 5 income, 31 loot). Rule: attack any VP facility whose forecast is 90%+ and whose income plus loot exceeds the expected loss, using every bombarding ship in reach.
  - US: bot planned France only and ignored 4 subs and Italy on 1 infantry. Rule: clear enemy ships first if odds are 90%+, then split the landing across every VP that each part can take at 90%+. Put the battleship first in the sea loss order while it has its free hit.
  - UK: bot bought a carrier with 10 land units and no lift, and left Iran empty. Rule: buy transports until lift matches the capital's land units; when the enemy is within 2 VP of winning, put 1 blocker on every land route to a VP.
  - Germany: bot left 2 tanks out of the attack. Rule: add every unit in reach to an attack that will retreat, and retreat after round 1 when the counterattack forecast is above 70%.
  - Russia: bot bought tanks and sent lone artillery forward. Rule: take empty enemy land with the cheapest fast unit, and buy infantry until they at least match artillery in the main stack.

## Round 5
- **Score:** VP Axis 8 / Allies 6 (win at 10); it ran 7-7 after Japan, 9-5 after Germany, 8-6 after the US. Income at start of round 6: J 54 (bank 57), UK 21 (23), G 16 (25), US 33 (34), R 28 (28). No power was stuck mid-turn; Japan is to play round 6.
- **Japan, aggressive:** took Egypt (VP) in one round against 5 infantry, sank the Red Sea cruiser and took Siberia, both for no loss. Bought 8 tanks and a Manchuria facility; 8 tanks sit in India for Iran and Caucasus. Coastal China and Indonesia (VPs) are still empty with a US carrier group in the Philippine Sea.
- **US, slow ramp:** retook France with the second wave (killed 4 tanks, 1 artillery for 3 infantry) and sank the last German cruiser. Bought 3 transports. France is held by 1 infantry and 4 artillery; battleship, carrier and 2 transports sit in the W. Mediterranean, and a loaded transport is at Hawaii.
- **UK, the glue:** no attacks. Landed 8 units in France, all lost to Germany's attack. Re-blocked Iran with 1 infantry after Japan cleared it. Income 23 to 21, 1 infantry left in mainland Africa.
- **Germany, strong early then wearing down:** took Italy for no loss and France (14 Allied units killed for 8 infantry, 2 artillery), then lost France and its 4 tanks at once. Income is 16; left with 5 infantry, 3 artillery, fighter and bomber at home, 3 infantry and 1 artillery in Italy.
- **Russia, holding and fun:** no battles; walked into empty Danube (income 24 to 28). 12 units in Ukraine, 13 in the Urals facing Japan's 6 in Siberia. Caucasus (VP) is still on 1 infantry.
- **What decided the round:** France changed hands twice. Germany spent its last mobile army to take it, and the US wave already at sea took it back, so the Axis ended at 8, not 9. Japan's failed Iran capture kept the road to Caucasus blocked for another round.
- **Skill effects (player mistakes):**
  - Japan left the default loss order at Iran; the lone artillery died before the bomber, so a 96% attack captured nothing and the UK re-blocked.
  - Germany left 4 tanks and 1 artillery in France against a known 8-unit landing with 2 fighters, and left Danube empty again (4 income to Russia).
  - UK stacked 8 units in France ahead of Germany's full-strength attack and lost all of them.
  - Japan still garrisons neither Coastal China nor Indonesia; Russia still holds Caucasus with 1 infantry.
- **Structural effects (setup or map):**
  - Turn order: US and Russia move last and the win is checked at round end, so the Allies always get the last reply to an Axis VP gain. France has flipped every half-round since round 4.
  - Egypt +1 infantry did not hold: 5 infantry fell in one round to 3 tanks, 3 carrier fighters, 1 artillery and 1 infantry. Japan at 54 income against the UK's 21 is the live imbalance.
  - Tanks can board a transport two territories away in one move, which gives Japan very long amphibious reach.
- **Flagged as unfair or broken:** `odds` with no region prints "undefined: attacker wins 0%, loses 80%"; `help` does not mention lossOrder; the default loss order spends the only capturing land unit before a bomber; `odds` and the battle report did not show whether Germany's declared cruiser bombardment counted; `plan` listed the German bomber moving twice.
- **Bot-improvement candidates (player beat the bot):**
  - Germany: bot sent only the Danube stack at France and skipped Italy. Rule: commit every unit in reach, and split off a second force for any other VP it can take at 90%+ without dropping the main attack below 90%.
  - UK: bot planned to load transports and leave the troops at sea. Rule: when the enemy is within 3 VP of winning, land loaded troops on a friendly-held VP in reach; re-block any cleared land route to a VP with 1 infantry.
  - US: bot pulled the Pacific fleet home and split the Atlantic group. Rule: keep battleship, carrier and transports in one zone next to the most enemy VPs, and move a fleet toward ungarrisoned enemy VPs.
  - Russia: bot wanted 2 tanks and a mobile AA. Rule: buy infantry and artillery while an enemy stack sits next to a facility.
  - Loss order (from Japan's error): never take the last land unit as a casualty while an aircraft can take the hit and the territory would be captured.

## Round 6
- **VP:** Axis 7 / Allies 7 (win at 10); Axis peaked at 9 mid-round. **Income:** Japan 61, UK 16, Germany 12, US 32, Russia 34. Allies 82 vs Axis 73, but Japan alone is 61.
- **Tracking:**
  - Japan: aggressive. Took Iran, Levant, Arabia, East and South Africa; 12 tanks in Iran and India reach Caucasus (1 infantry) in round 7. Gave up Siberia on purpose.
  - US: slow ramp is now paying off. Took Italy, sank 2 transports in the Yellow Sea, has 6 loaded transports in the Atlantic.
  - UK: the glue, but its 8 units shuttled into France were wiped out. 16 income, 8 land units in London, no offensive left.
  - Germany: worn down. Retook France at 93% but ended at 12 income with 9 infantry and a bomber in Berlin, and no fighter.
  - Russia: holding and fun to play. Retook France with 2 tanks, took Siberia, massed 15 infantry and 4 artillery at Volga as a Caucasus counterattack.
- **What decided the round:** turn order. Germany took France (Axis 9), then the US took Italy and Russia retook France before the round-end check, so Axis fell to 7.
- **Player mistakes (skill):**
  - Japan parked 3 carrier fighters in Italy with no land unit; Germany stripped Italy's last infantry for France. The US took Italy with 1 infantry, 1 artillery and 3 fighters, killing 4 fighters.
  - Germany left 1 infantry and 3 artillery in France, which fell to 2 tanks and 1 infantry at 81%.
  - UK and US stacked 13 units in France ahead of Germany's turn and lost 51 credits of units for 26.
- **Setup or map (structural):**
  - Japan at 61 vs UK 16: the Indian Ocean, Middle East and Africa are empty, so one tank took two UK territories in one move.
  - France flips up to three times a round because the US and Russia move after Germany and before the win check; aircraft cannot hold a just-captured territory.
  - The P4-S+M Russian infantry show up as the 19-unit Volga stack; it has not stopped Japan's tank build.
- **Flagged as unfair or broken:** Japan's battleship ordered to bombard Iran fired at Arabia with no warning (move returned ok); a battleship that bombards cannot withdraw and is stranded; UK free shipping only works between two UK-owned territories and `help` does not say so; `plan` research advice gives no reason; `moves` with unit ids says "none of your units there"; `map` and `moves` with no region print "undefined [undefined]"; `moves <region>` lists moves out, not in.
- **Bot-improvement candidates (player beat the bot):**
  - US: bot planned a landing on empty Denmark. Rule: attack any enemy VP held only by aircraft (no land units) before taking a non-VP territory, and set loss order to keep one land unit alive.
  - Germany: bot sent 2 aircraft at a destroyer and ignored France, and bought 2 tanks with Berlin emptying. Rule: attack an adjacent enemy-held VP at 80%+; add units until 90%+; buy infantry when the capital would be left with fewer units than the adjacent enemy stack.
  - Russia: bot wanted a mobile AA and sent the Moscow stack to the Baltic. Rule: mass within one move of a threatened VP that cannot be held, and keep 1 infantry on each land route to an allied VP.
  - Japan: bot wanted a bomber and mobile AA. Rule: buy tanks at the facility within two moves of an enemy VP held by 2 or fewer units.
  - UK: bot wanted a submarine and destroyer with no German fleet left. Rule: buy no warships when no enemy warship is in reach of home waters.

## Round 7

- **VP:** Axis 8 / Allies 6 at the round-end check (Axis touched 10 twice mid-round). **Income:** Japan 58 (64 banked), UK 16 (22), Germany 21 (22), US 32 (36), Russia 28 (28).
- **Tracking:**
  - Japan aggressive: won 5 battles (France, Italy, Caucasus, Siberia, the W. Mediterranean fleet) and reached 10 VP alone; 15 tanks sit in Iran and India, 12 units in Siberia.
  - US slow ramp: no battle, but 15 land units on 10 transports at Grand Banks for a round 8 France landing, and single ships in all four sea zones around Japan.
  - UK the glue: all 8 London units retook France (Axis 10 to 9), then lost 7 of them to Germany; still 16 income.
  - Germany worn down but useful: 9 infantry and a bomber retook France at 95% (Axis back to 10); income 16 to 21.
  - Russia holding: 28 units retook Caucasus from 1 tank; 29 units now stacked there with winter in round 8, 9 infantry in Urals.
- **What decided the round:** turn order again. Japan and then Germany each put the Axis on 10 VP, and each time a later Ally undid it: UK at France, the US at empty Indonesia, Russia at Caucasus.
- **Player mistakes (skill):**
  - Japan left Indonesia (VP) empty with a loaded US transport one move away, and held Caucasus with 1 tank; either garrison would have made the Allies fight for the 10th point.
  - The US left Italy with 1 artillery and Russia left Caucasus with 1 infantry, which made Japan's swing cheap.
  - UK's France landing cost 7 units for 2 tanks and 2 infantry once Germany replied, but it was forced: the Axis was on 10.
- **Setup or map (structural):**
  - Japan 58 vs UK 16; Japan's tanks reach France, Italy and Caucasus in one turn from the Mediterranean and Iran.
  - France has changed hands five times in two rounds. The round-end win check lets three Allies move after Japan and two after Germany.
  - P4-S+M infantry are the Caucasus stack: Russia needs nearly its whole army to hold one VP (player estimate: holds about 85% vs 15 tanks, about 30% vs 17).
  - Territories Japan takes in Europe revert to Germany as owner, so Japan fights and Germany collects.
- **Flagged as unfair or broken:** a single ship in a sea zone blocks ship-building there, so 5 US ships shut down Japan's navy builds, and `help` does not say so; `help` omits `ukShip` and the one-territory-per-turn transport unload limit; `odds` counted a cruiser for Caucasus but the battle log shows no bombardment line; `map` with no region still prints "undefined [undefined]"; two-hit tanks keep full firepower in the first battle round.
- **Bot-improvement candidates (player beat the bot):**
  - UK: bot bought a submarine and a tank and made no attack with the Axis on 10 VP. Rule: when the enemy is at the winning VP total, attack any reachable enemy VP at 80%+ with everything in reach, and buy infantry to refill the capital. Also use the free shipping move every turn.
  - Germany: bot planned only a bomber raid and ignored adjacent France, the 10th VP. Rule: take an adjacent enemy VP at 90%+ when it reaches the winning total; buy infantry when the capital empties for the attack.
  - US: bot planned 1–2 unit landings at Denmark and the Far East. Rule: do not land fewer units than the defenders that can counterattack; pool transports for one landing, and take an empty enemy VP first.
  - Russia: bot left 2 Moscow tanks out of Caucasus and bought a mobile AA. Rule: after retaking a VP, move every unit in reach into it when the adjacent enemy stack exceeds half the garrison; buy infantry for a facility facing 10+ enemy units.

## Round 8
- **VP:** Axis 8 / Allies 6 (unchanged). **Income (banked):** Japan 52 (37) · UK 16 (18) · Germany 29 (29) · US 36 (42) · Russia 22 (59).
- **Tracking:** Japan still aggressive on three fronts (Atlantic raid, Urals, Danube) but paid for it: income 60 to 52 and bank 74 to 37 after the Urals loot. US ramp stalled: its Atlantic escort is gone and 7 loaded transports sit unescorted in the North Sea. UK is not the glue this round: no fleet, 16 income, no attack possible. Germany is steady rather than wearing down (Poland retaken, 25 to 29, France at 11 infantry). Russia is holding and had the most interesting turn (Iran blocker, Urals counterattack, 59 banked).
- **What decided the round:** Japan's W. Approaches strike sank all 4 UK transports and then beat the US fleet (0 US hits against 4 at a 78% forecast), cancelling both France landings. Russia's Iran capture and Urals retake then cancelled Japan's round 9 Caucasus strike route and half its bank.
- **Skill effects (player mistakes):**
  - UK left 4 transports with 1 destroyer in reach of 4 Japanese warships.
  - US sailed 8 loaded transports into a 78% sea battle, and threw a lone cruiser at 2 transports at 59%.
  - Japan left 1 tank and 1 artillery on a facility next to 5 Russian tanks with 74 credits banked (cost 37), and left Iran, India's only land route to Caucasus, on 1 infantry.
- **Structural effects (setup or map):** Japan at 52–60 income against UK 16 means one lost fleet removes the UK from the game for several rounds. Japanese warships reach the English Channel by round 8. Facility loot takes half the owner's bank, so a 2-unit garrison swung 37 credits. The Siberia +3 / Urals +2 setup infantry cost Japan 7 infantry and 3 artillery at Urals, as intended. Danube reverts to Germany, so Japan fights and Germany collects.
- **Flagged as unfair or broken:**
  - One fighter with no moves left blocked the voluntary retreat of 8 loaded transports; the forced retreat then put them in the North Sea, nearer the enemy, and they could not unload into the adjacent allied UK.
  - A cruiser lost to 2 transports (`odds` 59%, log shows defender won in 1 round): check whether transports should roll defence at all.
  - Russian winter +1 defence is not in `help`; nor is `ukShip` or "transports die last". `map` and `odds` with no argument print "undefined". `plan` shows only "endPhase" with no reason when it passes 100% attacks.
  - One cheap blocker stops a 17-tank stack for a full turn (Russia flagged it as strong, not broken).
- **Bot-improvement candidates (player beat the bot):**
  - Russia: bot planned no attacks and a garrison pull-back. Rule: counterattack any enemy-held facility at 90%+ when the owner's bank makes the loot worth more than the expected losses; and capture a lightly held territory that is the only land route between an enemy stack and your VP.
  - Germany: bot ignored Poland (4 income, 1 infantry, about 100%). Rule: take any adjacent territory at 95%+ with income 3 or more before a bomber raid; move capital infantry to a coastal VP when enemy loaded transports in reach outnumber its garrison.
  - UK: bot wanted a lone destroyer beside 4 enemy warships. Rule: do not build ships into a sea zone where the enemy fleet wins at 80%+; buy fighters for the capital instead.
  - Japan (unconfirmed, bot plan not viewed): hold a VP attack under about 75% when waiting a round gives 90%+ and the enemy cannot reinforce.

## Round 9

- **VP:** Axis 9 / Allies 5 (win at 10), unchanged. **Income (banked):** Japan 57 (60), UK 16 (17), Germany 29 (32), US 32 (36), Russia 21 (22). No power was left mid-turn; round 10 opens with Japan in research.
- **Tracking:**
  - Japan, aggressive: sank 7 loaded US transports (13 land units) in the North Sea, took Indonesia (+1 VP) and Iran; 15 tanks in Iran and 4 in India sit next to Caucasus. Earns more than the US and UK combined.
  - US, slow ramp and now set back: the Atlantic invasion force is gone. No attacks; 2 escorted transports at Carolines, 3 bombers and a fighter split between Alaska and Western US.
  - UK, the glue: 2 fighters sank both Japanese cruisers in the North Sea (42% forecast) for 1 fighter; 2 of 3 new transports survive for an Italy landing.
  - Germany, wearing down: took Ukraine for one turn, lost it again, and lost its last bomber. Income 29; it garrisons while Japan's tanks do the attacking.
  - Russia, holding and fun: left 1 infantry in Caucasus as bait and moved 14 infantry, 5 artillery and 5 tanks to Ukraine, with 7 new tanks in Moscow and Urals for the counterattack.
- **What decided the round:** Japan's North Sea strike removed the only Allied force that could take an Axis VP in Europe. The game now turns on Caucasus: Japan can take it in round 10, and Russia, moving last, can retake it before the VP count (its estimate 97%, by hand).
- **Skill effects (player mistakes):**
  - US left 7 loaded transports without escort within reach of 3 warships and a bomber.
  - Germany threw its last bomber at 3 transports at 42%; it sank 1 and died in round 1.
  - Japan lost a fighter on a 41% attack against a destroyer, and sailed one empty transport too many in attack moves.
  - Russia's bait plan depends on a hand estimate, not engine odds; if the retake fails the game ends in round 10.
- **Structural effects (setup or map):**
  - Income gap: Japan 57 against US 32 + UK 16 + Russia 21. Three players called the game lopsided; the P4-S+M extra infantry has not stopped Japan reaching 9 VP by round 9.
  - Russia moves last, so it always gets the final chance to break a VP win (Russia: "a strong structural edge for the Allies").
  - A 1-infantry blocker still stops a 15-19 tank stack for a turn.
- **Flagged unfair or broken:**
  - Near soft-lock: an empty transport moved in attack moves blocks `endPhase`, with no `undo` and no cancel (Japan escaped by boarding a tank).
  - Unescorted transports roll defence: 3 are favoured over a bomber (54% to 42%), and 7 held 3 warships to about 56% (Japan and Germany both flagged it; second round running).
  - Tool: `help` lists transports at 7 but the UK pays 5; `help` omits strategic bombing; `map` with no argument prints "undefined"; `moves <unitId>` and `odds` fail without saying what they need. Bought units must be placed the same turn, before the sea battle is known (UK).
- **Bot-improvement candidates (player beat the bot):**
  - Japan: bot aimed 2 warships at 2 empty transports. Rule: rank transport targets by cargo value aboard and by the VP they threaten, not by ease; hit loaded transports first.
  - UK: bot planned a destroyer and no attack. Rule: before buying ships, attack enemy warships that can reach the build zone when the trade is even or better in credits.
  - US: bot planned a lone 2-unit landing from an unescorted transport. Rule: no landing that cannot hold a turn or take a VP; pool transports under a carrier until the force can.
  - Russia (bot plan not viewed): when a VP cannot be held, leave 1 blocker and stack within reach to retake it, since Russia moves last.

## Round 10

- **VP:** Axis 8 / Allies 6 (win at 10); the US took Japan's capital. **Income (banked):** Japan 22 (16, capital lost), UK 16 (19), Germany 29 (29), US 41 (77), Russia 26 (41). No power was left mid-turn; round 11 opens with Japan in research.
- **Tracking:**
  - Japan, aggressive abroad and hollow at home: took Turkey (3 credits, 1 tank lost) and Borneo, stacked 17 tanks in Turkey, then lost Japan and Manchuria and 46 credits of loot. Income 61 to 22.
  - US, slow ramp now paying off: 4 land units, 2 bombers and a fighter took Japan at a 50% forecast. 77 banked next to an 11-build factory.
  - UK, the glue: no attack; 4 transports in W. Approaches and 8 land units in London for a round 11 landing in France or Italy.
  - Germany, wearing down: 8 infantry and 1 tank into Berlin, no attacks; lost 6 of 7 infantry in Danube to Russia's strafe.
  - Russia, holding and fun: took Manchuria (99%, +5 income, 15 loot), strafed Danube, holds Ukraine with 21 infantry and 9 tanks; 1 infantry still blocks Caucasus.
- **What decided the round:** Japan passed on Caucasus (the 10th VP) to wait out the turn limit at 9-5, with only 5 infantry, 2 artillery and an AA gun at home. The US won the coin-flip landing: the AA gun missed all 3 aircraft and round 2 scored 4 of 4.
- **Skill effects (player mistakes):**
  - Japan left its capital and 60-credit bank thinly held with 2 escorted US transports in reach, and added only 1 infantry there.
  - Japan again traded aircraft badly: a fighter for a destroyer at 37%, a bomber lost to 2 transports at 63%.
  - Russia lost all 5 artillery in the Danube strafe (18 credits for 25) by not setting the loss order.
  - US committed to Japan on a hand estimate of 65%; the engine said 50%. It paid off, but on luck.
- **Structural effects (setup or map):**
  - Capital capture is very swingy: one 50% battle moved 31 credits, about 36 income and 1 VP.
  - Russia moves last, so a 10th VP at Caucasus must survive its full counterattack (Japan's estimate: Russia 99% to retake). Japan and Germany both call it a strong Allied edge.
  - The turn-limit rule (more VP after round 16 wins) rewards the leader for sitting still. Neutral Turkey costs 3 credits to open a road to Caucasus and Italy. UK income 16 buys about one purchase a turn.
- **Flagged unfair or broken:**
  - Unescorted transports beat a bomber again (third round running; Japan and UK). A lone destroyer blocks a whole invasion route (US).
  - Loss order is per unit type and locks at combat start; the default kills artillery before damaging tanks (Russia, US). Retreated tanks cannot make a support move.
  - Tool: `odds` works only after an irreversible declaration; `help` omits `lossOrder` and the turn-limit rule; `map` with no region prints "undefined"; `moves <unitId>` says "none of your units there" (4 players).
- **Bot-improvement candidates (player beat the bot):**
  - US: bot planned the safe Coastal China landing. Rule: score an enemy capital by loot (its bank) plus halved income plus VP, and attack it at about 50% or better when the bank is large and the garrison thin.
  - Russia: bot wanted to attack Poland, send a lone tank to Iran and pull the Ukraine infantry to Moscow. Rule: do not withdraw the stack that screens a VP while an enemy tank stack is within 2 moves; make no attack whose survivors cannot be covered.
  - Germany: bot would have emptied Poland and Danube. Rule: keep a blocker on every tank route to the capital and hold the corridor an ally's stack needs. (Danube then lost 6 infantry, so the gain is unproven.)
  - Japan: followed the bot on Turkey; neither it nor the bot garrisoned the capital. Rule: hold enough in the capital to keep every reachable landing under about 25%.

## Round 11

- **VP:** Axis 9 / Allies 5 (win at 10); Japan took Caucasus, the UK took France (8-6) and Germany took it back. **Income (banked):** Japan 22 (25, capital lost), UK 16 (22), Germany 21 (29), US 42 (46), Russia 33 (35). No power was left mid-turn; round 12 opens with Japan in research.
- **Tracking:**
  - Japan, aggressive on half income: 22 tanks took Caucasus from 1 infantry with no loss, and retook the Philippines (2 US bombers killed). Lost its last battleship and bomber; bought 5 infantry for China and India.
  - US, ramp now steep: spent 76 on 13 units, 11 of them in captured Japan (2 bombers, 2 fighters, 2 tanks, 5 infantry there, carrier and 4 transports offshore). Took Korea; Coastal China is next.
  - UK, the glue: put everything into France at 90% and won, cutting the Axis to 8 VP for one turn. Lost 7 infantry; London refilled with 5 units and 4 transports.
  - Germany, wearing down: retook France (7 on 1) and sent 4 units to Caucasus, but lost Poland and Danube; income 29 to 21.
  - Russia, holding and fun: took Poland and Danube at 96% each, income 25 to 33; Ukraine holds 20 infantry and 10 tanks, with 5 artillery in Moscow for a Caucasus retake in rounds 12-13.
- **What decided the round:** Japan's 22-tank stack took the 9th VP, and Germany's 4 units made it too strong for Russia to hit (Japan's estimate: 21% to retake, 2% with the Germans). The UK landing cost Germany a turn and its eastern blockers, not a VP.
- **Skill effects (player mistakes):**
  - Japan sent a lone battleship at a destroyer (93%) and lost it: 20 credits for 9, and the last ship that could reopen the sea route home.
  - UK left 1 artillery in France; Germany retook it in one round for 1 infantry.
  - Germany's single-infantry blockers in Poland and Danube fell at 96% each and cost 8 income.
  - Russia emptied Manchuria (5 income, damaged factory) next to 11 Japanese land units in China; Russia viewed only the bot's research plan.
- **Structural effects (setup or map):**
  - Capital loss looks irreversible: half income, bank looted, and the US builds 11 units a turn one sea zone from Coastal China (Japan and US both flagged it).
  - Russia moves last and gets the final chance at any 10th VP (Russia calls it a clear Allied edge), yet this round it could not use it against 22 tanks.
  - One infantry fully blocks a 22-tank stack; one destroyer blocked every southern sea route to Japan. UK income 16 still buys one landing every other turn.
- **Flagged unfair or broken:**
  - Possible bug: `odds` with no region after declaring France printed "undefined: attacker wins 0%, loses 100%" for a 7-on-1 win (Germany; not retested with a region).
  - Tool: `map` with no region prints "undefined" (UK, Germany; fourth round running); `moves` returns "none" in the purchase phase and `odds` needs a declaration, so reach and odds cannot be checked before spending (US). Emptied transports cannot move again that turn (UK).
- **Bot-improvement candidates (player beat the bot):**
  - Japan: bot split tanks to Australia and Madagascar and ignored Caucasus. Rule: when one VP short of the win, send the main stack at the weakest reachable VP if it can survive the counterattack from every enemy still to move.
  - UK: bot planned a destroyer, a tank and 2-unit landings in Poland and Denmark. Rule: when the enemy is at win minus 1, put every landing into one VP territory at 80% or better; make no landing that takes no VP.
  - Germany: bot sent the Turkey tanks to France. Rule: reinforce an ally's newly taken VP when that drops the enemy's retake odds below about 25%.
  - US: bot wanted research, a battleship and an AA gun. Rule: after taking a factory in the enemy's rear, spend on land and air units there up to its build limit; attack only at favourable odds.

## Round 12

- **VP:** Axis 7 / Allies 7 (win at 10), from 9-5: the US took Indonesia and Russia took Interior China. **Income (banked):** Japan 17 (11, capital lost), UK 16 (17), Germany 25 (29), US 53 (79), Russia 28 (38). No power was left mid-turn; round 13 opens with Japan in research.
- **Tracking:**
  - Japan, aggressive but now defending: massed 8 infantry, 5 tanks and 1 fighter in Coastal China, looted 17 from Russia in Manchuria, and held the 22 tanks in Caucasus (Ukraine attack about 53% in winter). Then lost Indonesia, Interior China, both carriers and 30 credits of bank.
  - US, ramp complete: income 53 with 79 banked. Sank 2 carriers with aircraft at no loss, and took Indonesia, Manchuria (20 looted) and the Philippines. Lost a fighter to transports.
  - UK, the glue: landed 5 units and a fighter in Poland to hold Russia's corridor to Berlin; Germany killed all of them. London holds 6 units; income is still 16.
  - Germany, wearing down but active: all of Berlin hit Poland at 91% and won; took Danube and lost it again. Income 21 to 25, with 8 infantry rebuilt in Berlin.
  - Russia, holding and fun: retook Danube with no loss, and 4 tanks from Korea took Interior China at about 49%. Ukraine now holds 18 infantry, 5 artillery and 12 tanks facing Caucasus.
- **What decided the round:** two lightly held Japanese VPs fell in the two last turns of the round. Japan stripped Indonesia to 1 tank and Interior China to 4 infantry and 2 tanks to mass on Coastal China, which nobody attacked.
- **Skill effects (player mistakes):**
  - Japan left 2 carriers unescorted beside US aircraft, emptied the Philippines, and ended with 41 credits unspent; 30 of them were looted.
  - UK landed in Poland beside 11 German land units and lost 5 units and its fighter for 4 German infantry.
  - US sent 1 fighter at 2 transports at 57% and lost it.
  - Russia's Interior China attack was a coin flip (about 49%); it paid off, with a planned retreat after one round.
- **Structural effects (setup or map):**
  - Capital loss keeps compounding: Japan earns 17 against the US 53 and cannot replace ships.
  - Russia moves last and took the equalising VP after every Axis power had moved (Russia again calls it a clear Allied edge).
  - One infantry in Volga still blocks 22 tanks from Moscow; the winter +1 defence swings Japan's Ukraine attack from about 91% to about 53%.
- **Flagged unfair or broken:**
  - Loot: a factory with 5 damage and 0 build capacity still yields half the owner's bank. Manchuria paid out twice in one round (17 from Russia, 20 from Japan); Japan and the US both call it too swingy.
  - Unescorted transports shot down an aircraft again (US).
  - Tool: `map` with no region prints "undefined" (fifth round running); `moves` returns "none" in purchase and `odds` needs a declaration (UK, Germany, US). The combat phase needs its own endPhase with no battles (UK).
- **Bot-improvement candidates (player beat the bot):**
  - Germany: bot planned no attacks. Rule: attack an adjacent enemy landing force at about 90% when this turn's builds can refill the capital.
  - US: bot wanted research, a battleship and a raid. Rule: take a VP held by 2 units or fewer when a landing is in reach, and sink unescorted carriers with aircraft first.
  - Russia: bot sent 15 infantry to Poland and pulled the Volga and Baltic blockers. Rule: never move the main stack away from an adjacent enemy stack that could then beat it, and keep a blocker on every tank route to the capital.
  - UK: bot planned a 2-unit Denmark landing. Rule: make no landing that takes no VP and dies to an adjacent stack. (The UK's own Poland landing broke the second half.)

## Round 13

- **VP:** Axis 5 / Allies 9 (win at 10), from 7-7. Within the round: Japan 8-6, UK 7-7, Germany 8-6, US 6-8, Russia 5-9. **Income (banked):** Japan 15 (41, capital lost), UK 22 (22), Germany 29 (29), US 53 (98), Russia 22 (24). No power was left mid-turn; round 14 opens with Japan in research.
- **Tracking:**
  - Japan, aggressive to the point of overreach: took Manchuria (39 looted from the US) and Interior China (19 looted from Russia, +1 VP), then threw 22 tanks at Ukraine at about 31% and retreated with 7. Lost India, Coastal China, its last Pacific transport, 40 credits and all 7 tanks by the end of the round.
  - US, ramp paying out: took India in one round (40 looted), walked into empty Coastal China and Burma, and put 6 loaded units off the Azores. Income 53 with 98 banked.
  - UK, the glue: landed all 6 London units in France at 97% and took it. Germany retook it, but it cost Germany 7 infantry. Income 16 to 22; London rebuilt to 5 units.
  - Germany, wearing down: retook France at 99% with only 1 artillery left, and took Danube. Income 29, but France holds 2 units, Italy 1, and its Caucasus guards are dead.
  - Russia, holding and fun: 11 tanks and 1 infantry took Caucasus at 99%, killing 7 Japanese tanks and 4 German units. 6 tanks hold it; 4 infantry block Ukraine.
- **What decided the round:** Japan's Ukraine attack. It killed 18 infantry and 5 artillery but cost 15 tanks, and Russia, moving last, killed the 7 survivors and took Caucasus. The US added India and Coastal China, a 4-VP swing after Germany's turn.
- **Skill effects (player mistakes):**
  - Japan attacked Ukraine at about 31% and retreated next to Russia's full counterattack; it emptied Coastal China (a VP) to clear a blocked endPhase; it left 5 infantry in India on 81 banked credits.
  - Germany left France on 4 infantry within reach of a 6-unit UK landing, then lost 7 infantry retaking it (bad dice at 99%). The UK lost its whole landing force for one turn of France.
- **Structural effects (setup or map):**
  - Russia moves last and took the ninth VP after every Axis power had moved (Russia calls it a clear Allied edge again).
  - Loot arrives after the purchase phase, so it sits banked for a full round as a target: Japan could not spend 58 of its 81, and the US took 40. Capital loss: Japan earns 15 against the US 53. One infantry still blocks a 9-tank stack (Germany used it in Poland).
- **Flagged unfair or broken:**
  - Loot through a factory with 5 damage and 0 build capacity: third Manchuria payout in two rounds (Japan, US). India's loot goes to the US while the territory returns to the UK (US).
  - A transport sent into a sea battle as an escort blocks endPhase unless it also lands, with no warning (Japan).
  - Tool: `odds` and `map` with no region print "undefined"; `odds` needs a declared attack, so it cannot inform purchases (Japan, Germany, US). Hits are not spread across undamaged tanks first (Russia's note).
- **Bot-improvement candidates (player beat the bot):**
  - UK: bot planned a 2-unit landing in empty Denmark. Rule: put every landing unit into a VP territory when odds are 90% or better, before any non-VP landing.
  - US: bot scattered one-unit landings and a lone bomber raid. Rule: concentrate all landings in reach on one enemy factory VP, the one whose owner has the largest bank.
  - Japan: bot sent 4 units to Interior China and 2 to Manchuria. Rule: size factory captures by the loot at stake, not only by the odds. (Its Ukraine attack is the counter-example: the bot's idle tanks were the better call.)
  - Russia: bot planned no support moves. Rule: after the main stack attacks, put a blocker on every territory it vacated that borders an enemy stack; buy tanks, not artillery, in the last 3 rounds.

## Round 14

- **VP:** Axis 4 / Allies 10 (win at 10), from 5-9. Within the round: Japan 6-8, UK 5-9, Germany 6-8, US 5-9, Russia 4-10. **Income (banked):** Japan 16 (20, capital lost), UK 21 (28), Germany 25 (30), US 54 (56), Russia 25 (25). No power was stuck mid-turn: the save shows Russia in deploy only because the win ended the game there.
- **Tracking:**
  - Japan, aggressive to the end: retook Coastal China for no losses, took Burma, Korea and Siberia, and lost its Egypt tank attacking India at 51%. Income 16 against the US 54.
  - US, ramp fully paid out: spent 98 credits, retook Coastal China (lost 4 infantry), blitzed Iran and cleared Turkey for Russia. Its France landing at 54% lost all 6 units.
  - UK, the glue: landed all 5 London units in France at 100% for no loss, and put 3 infantry in India against Japan's tanks.
  - Germany, worn down: retook France but lost 5 infantry doing it, and moved Italy's last infantry to France. After the US landing France holds 1 tank.
  - Russia, holding and fun: 4 tanks went from Caucasus through US-held Turkey into empty Italy for the 10th VP, with no battle.
- **What decided the round:** Germany emptied Italy to hold France, the US killed the Turkey blocker, and Russia, moving last, drove into Italy with no Axis reply.
- **Skill effects (player mistakes):**
  - Germany left Italy (a VP) empty behind a single Turkey blocker, trusting a Japanese cruiser to stop the US, while 6 Russian tanks sat two moves away.
  - Japan stopped 2 tanks in empty Siberia, which cost the Urals attack, and sent the Egypt tank to India at 51%, leaving Egypt (a VP) empty.
  - The US spent 6 units on France at 54% and lost them all; Turkey was the move that mattered.
- **Structural effects (setup or map):**
  - The US and Russia move last, so the Allies take the final VP with no Axis reply: the third round running that Russia took the closing VP.
  - Capital loss halves Japan's income (16 against 54), so it cannot garrison what it takes.
  - A one-infantry blocker stops a whole tank stack (Germany used three), but one Allied power can clear it for the next.
- **Flagged unfair or broken:**
  - Turn order as an Allied edge (Japan, US, Russia). One infantry stopping a tank stack is too strong (Germany).
  - India's factory was usable by the UK the turn after the US liberated it (UK calls it strong, not broken).
  - Tool: `odds` needs a declared attack, so it cannot guide purchases (Germany, US); `map` with no region prints "undefined" (US); help does not say that capturing an empty territory ends a tank's move (Japan).
- **Bot-improvement candidates (player beat the bot):**
  - Russia: bot sent 1 tank to Italy plus four side attacks. Rule: when one capture wins the game, send enough to take it and make no other attack.
  - US: bot planned five small non-VP landings and a raid. Rule: when an ally moving later is one blocker from a winning VP, kill the blocker first.
  - UK: bot split landings between Poland and Denmark. Rule: at 8 VP or more, put every landing unit into the VP in reach.
  - Germany: bot would have pulled the Poland and Danube blockers. Rule: garrison every VP within 2 tank moves of an enemy stack, and keep blockers on each route.

## Result

- **Winner:** Allies, 10 VP to 4, held at the end of round 14 of 16.
- Japan lost its capital mid-game; from then its income was about a third of the US's and its gains could not be held.
- The US ramp took Japan, India and Coastal China, while UK landings in France each round bled Germany's infantry.
- Japan's failed Ukraine attack in round 13 cost its tank army and gave Russia Caucasus and a 9-5 lead.
- In round 14 Germany stripped Italy to retake France; the US cleared the Turkey blocker and Russia's tanks drove into empty Italy.
- Russia moved last, so the Axis had no reply to the 10th VP.
