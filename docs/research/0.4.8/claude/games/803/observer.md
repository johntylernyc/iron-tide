# Observer log: seed 803, setup P1 Russia package (Moscow +2, Urals +2, Far East +2, Siberia +1 infantry), main 1a05168

## Round 1

- **VP:** Axis 7, Allies 7 (win at 10). **Income (banked):** Japan 36 (43), UK 28 (33), Germany 33 (37), US 26 (27), Russia 23 (23). No power was stuck mid-turn; Japan is to play in round 2.
- **Japan, aggressive:** 4 of 4 attacks won, VP 5 to 7 on turn 1 via Indonesia and Interior China, income 27 to 39, then 36 after Russia took Korea. Garrisons are thin: 1 artillery holds the Indonesia VP.
- **US, slow ramp:** took Mexico and Brazil (income 21 to 26) for 1 infantry. Still 2 Atlantic transports and nothing near the war; the Pacific fleet sits at Hawaii.
- **UK, the glue:** sank all German surface ships and the Italian transport, so Egypt is safe from the sea for now. It paid 2 fighters, a cruiser, then the battleship and carrier to German replies. India is stacked (10 infantry plus support) with 2 new transports aimed at Indonesia.
- **Germany, strong early then wearing down:** took Ukraine, Baltic States and Turkey and sank 2 capital ships, but lost both Russian gains the same round and has no surface navy. Income 33. The Poland stack (9 inf, 4 art, 4 tanks, 3 aircraft) is intact; Turkey (6 units) threatens the Caucasus VP.
- **Russia, holding and fun:** 4 of 4 attacks won (Ukraine, Baltic, Finland, Korea), income 14 to 23, lost 4 infantry. The player called the retakes near-certain and clearly enjoyed the trade game.
- **What decided the round:** Japan's two neutral VP grabs levelled VP at 7-7 before any Ally moved, and Russia's counter-attacks wiped out Germany's eastern gains at 100% odds. The extra Moscow and Urals infantry from the P1 package fed those retakes directly.
- **Skill effects (player mistakes):** Germany left 2 to 3 units in each capture next to an 18-unit Moscow stack and lost about 5 units for no lasting income. The UK left the battleship alone in the Baltic and the carrier in reach of 4 submarines, both killed at 100%. The UK sent a destroyer and transport at a submarine in the E. Mediterranean and lost the destroyer. Japan left Korea with 3 units against 5 Russian infantry (92% for Russia).
- **Structural effects (setup or map):** Japan reaches 7 of 10 VP in round 1 because two neutral VP territories fall to small forces. The UK moves before Germany and removes the whole German surface fleet before Germany acts. Germany has no transport and no Mediterranean facility, so Egypt is out of reach by sea. The US starts with a big army and one transport per ocean. The Far East package was skipped by Japan as worthless after scorched earth, so those 2 infantry had no effect.
- **Flagged as unfair or strong:** 3 cruisers shelling a 2-unit landing can kill both defenders before combat (Japan: "very strong"). Cheap neutral VPs may favour the Axis (Japan and the UK both raised it). The Caucasus VP is hard to hold with Germans in Turkey from round 1 (Russia).
- **Flagged as possibly broken:** the UK paid 10 credits for 2 transports where help lists 7 each (discount or stale price, unverified). The US landing stalled after loading at nw_atl until the empty transport was moved ahead. The default loss order gave up 2 fighters and a cruiser to save a battleship.
- **Tool friction:** `moves` rejects unit ids with "none of your units there". `moves`, `odds` and `map` without a region print "undefined: attacker wins 0%" instead of a usage error. `plan` does not pick shelling targets, and `bombardTarget` is missing from help yet blocks every battle until sent.
- **Bot-improvement candidates (players beat the bot's plan):**
  - Japan: if a neutral VP territory is in transport range and shelling ships are free, land there with shelling before taking a non-VP territory worth under 1 credit (the bot chose the Russian Far East and a Bengal sea fight; the player took Indonesia at 74%).
  - Russia: when an enemy capture adjacent to the main stack shows 95% or better odds, attack it with infantry and artillery from that stack and keep tanks back (the bot left the Moscow stack idle and ignored Baltic and Finland).
  - Germany: do not send tanks into a territory the enemy can counter-attack with 3 times the force; take it with the minimum that wins and hold the armour one step back. Also attack any lone enemy capital ship at 95% or better odds (the bot ignored the battleship).
  - US: after buying, attack any adjacent neutral where odds are 95% or better and the fee pays back within 2 turns (the bot planned no attacks with Mexico and Brazil at 100%).
  - UK: buy toward a reachable enemy-held VP held by 1 unit (2 transports at India against Indonesia) instead of a generic destroyer, transport and AA mix.

## Round 2

- **VP:** Axis 8, Allies 6 (win at 10). **Income (banked):** Japan 44 (46), UK 27 (32), Germany 35 (37), US 26 (32), Russia 16 (16). Axis 79, Allies 69. No power was stuck mid-turn; Japan is to play in round 3.
- **Japan, aggressive:** 5 of 5 attacks won (Korea, Thailand, Malaya, Borneo, Arabian Sea), income 36 to 44. Lost 5 infantry, 2 destroyers, then both cruisers to the UK reply. 6 units sit in Thailand facing India; 5 transports, no new facility.
- **US, slow ramp:** no attacks, 3 transports bought (5 in the Atlantic and Caribbean now). The fleet with 2 infantry and 2 tanks is in the Sargasso Sea, 2 moves from France (1 infantry). First landing is round 3 at the earliest.
- **UK, the glue:** 3 of 3 won. Sank Japan's cruisers, retook Burma with 4 infantry, raided the Danube from Egypt for 4 credits (retaken the same round). 3 new fighters make India 7 infantry, 1 artillery, 1 tank, 4 fighters. Lost 3 transports, a cruiser, a destroyer and a submarine; the home army of 10 is idle.
- **Germany, strong early then wearing down:** 5 of 5 won, took the Caucasus VP, Ukraine and the Baltic. Then lost the 7-tank Ukraine stack to Russia. Left: 4 new tanks in Germany, 6 units in the Caucasus, 1 infantry each in France and Italy.
- **Russia, holding and fun:** one battle, 21 units into Ukraine, killed 78 credits for 44 lost (13 infantry, 1 artillery). Income fell 23 to 13, back to 16. Moscow has 7 infantry; Ukraine is held by 4 tanks and 3 artillery with no infantry screen.
- **What decided the round:** Germany's Caucasus capture put the Axis at 8 VP, and Russia's Ukraine counter-attack destroyed the force that would have threatened Moscow in round 3. The P1 package's Moscow and Urals infantry were again the hit-soakers that made that attack possible.
- **Skill effects (player mistakes):** Japan lost 2 fighters and a bomber (33 credits) to a refused landing order in newly captured Thailand; discount Japan's later air weakness. Germany parked 7 tanks next to 21 Russian units (78 credits lost). Russia's R1 retakes left 13 units forward for Germany to kill at 58 credits for 21. The US ran no odds on Argentina. Russia left its tanks unscreened in Ukraine.
- **Structural effects (setup or map):** the Caucasus VP had 2 infantry against a Turkey group in place since round 1, so it falls on schedule whatever Russia does. Japan's neutrals and thin UK land in Southeast Asia fall at 99 to 100%, giving +8 income a round. The US cannot land in Europe before round 3 while the Axis can reach 8 VP in round 2. Four German submarines keep the UK home army out of the war.
- **Flagged as unfair or strong:** capture income pays at the end of the captor's turn, so a 2-infantry raid on a 4-income territory profits even when retaken at once (UK: "may be too generous"). Tanks taking 2 hits make a tank stack tougher than its cost (Russia). Japan's income from cheap neutrals (US, Japan). The US has little say in a fast Axis VP win (US).
- **Flagged as possibly broken:** nothing in the rules. Bot: Germany's plan sent about 30 units at 2 infantry in the Danube and ignored three 99% targets (target-allocation bug). `odds` predicted 29 credits lost against 44 actual, explained by a bad first round (8 hits against 5.7 expected).
- **Tool friction:** `endPhase` gives no warning when aircraft will crash, and a batched script ended the phase after a refused move. `ukShip` and `lossOrder` are missing from help; `moves` hides the free shipping move. `plan` shows only the current phase; `map` without a region prints "undefined".
- **Bot-improvement candidates (players beat the bot's plan):**
  - Germany: cap the force sent at one target at the minimum that gives 95% odds, then assign the rest to the next-best target; always attack an enemy VP territory at 95% or better (the bot stacked 30 units on the Danube and skipped the Caucasus VP).
  - Russia: if the enemy's main armour stack is adjacent and a full-stack attack shows 95% or better, attack with everything and do not split off side targets that cut the main odds (the bot planned no attack at 100%).
  - UK: add any capture that needs no losses at 95% or better and pays 3 or more credits, even if it will be retaken (Burma, Danube); buy fighters at a threatened facility when an enemy fleet is in range.
  - US: when land units waiting at home exceed 4 times transport capacity, spend the whole purchase on transports; load before planning the fleet's move.
  - Japan: skip a forward facility while transports can already carry a full turn's build (5 transports, about 10 units).

## Round 3

- **VP:** Axis 7, Allies 7 (win at 10; was 8-6). **Income (banked):** Japan 47 (50), UK 25 (27), Germany 33 (38), US 33 (33), Russia 12 (14). Axis 80, Allies 70. No power was stuck mid-turn; Japan is to play in round 4.
- **Japan, aggressive:** 3 of 3 won (Burma at 100%, Australia, empty Russian Far East), income 44 to 48, then 47 when Burma fell back. Bought 2 bombers and 6 infantry; 8 units shuttled to Thailand. Lost the whole Burma force (4 tanks, 2 infantry, 2 artillery, 48 credits) to the UK reply. The India plan for round 4 now lacks its land arm.
- **US, slow ramp:** first European landing. Took France (VP, 5 income) from 1 infantry with battleship shelling and no losses, plus neutral Andes. Income 26 to 33, level with Germany. A second wave of 4 units is 2 moves out; 4 units hold France.
- **UK, the glue:** one battle, 13 units from India into Burma, 48 credits killed for 21 lost. India now holds 6 fighters, 2 infantry, 2 artillery and AA against about 16 Japanese units in Thailand and Japan with 5 transports and 2 bombers. Home army of 9 still idle.
- **Germany, strong early then wearing down:** retook Ukraine without loss (7 Russian units, 0 defender hits), took Levant with 2 tanks to threaten Egypt, lost Norway's garrison at Finland and captured nothing there. Lost France and 5 income. Ukraine stack: 5 artillery, 3 infantry, 4 tanks, with 8 new units in Germany.
- **Russia, holding and fun:** no attacks, 5 infantry bought, everything pulled into Moscow (16 infantry, 1 artillery, 2 AA). Income 12. The player said Russia "felt squeezed" and that turtling was the only sensible play, so the fun rating dropped this round.
- **What decided the round:** the US landing in France moved a VP and levelled the score, and the UK's Burma counter-attack removed Japan's land force against India. Germany's free Ukraine win was set up by Russia's unscreened tanks in round 2.
- **Skill effects (player mistakes):** Japan put 4 tanks into Burma next to 13 UK units and 4 fighters (48 credits lost, its second big avoidable loss). Germany held the France VP with 1 infantry while a loaded US fleet sat 2 moves away. Germany's Finland attack at 96% lost both land units and left Norway empty. Russia's 7 unscreened units in Ukraine died for nothing.
- **Structural effects (setup or map):** Russia earns 12 against Germany's 33, so it cannot trade and must sit in Moscow; the P1 package infantry are most of what keeps Moscow safe (16 infantry, winter defence in round 4). Germany's only facility is 3 infantry-turns from Moscow. The US needs about 2 turns per reinforcement wave. Empty Japanese VP territories (Coastal China, Interior China) are out of Allied reach except from Burma. Four German submarines still pin the UK home army.
- **Flagged as unfair or strong:** an attacker cannot pull back after a capture, so a winning stack is exposed to the reply (UK, about Japan's tanks). Lone garrisons give away income and a VP for free (Japan on Australia and the Far East, US on France). Russia's income gap (Russia). Nothing flagged as broken in the rules.
- **Tool friction:** a transport cannot stop part-way in attack moves to load again, and one that has unloaded cannot reload that turn; help covers neither. `bombardTarget` is missing from help and takes `shipId`. `map` uses internal sea ids, shows an unknown id as an empty region and prints "undefined" with no region. There is no odds command for defending a territory.
- **Bot-improvement candidates (players beat the bot's plan):**
  - UK: after a capture, if an enemy stack next to a home facility can be attacked at 95% or better with an expected gain of 20 credits or more, attack it; land the fighters back at the facility, not on another front (the bot planned no attack and sent 4 fighters to Volga).
  - Japan: before assigning units to empty territories, take any adjacent enemy stack at 95% or better; keep the shuttle and fleet at the sea zone next to the front (the bot ignored Burma and sent the fleet back to the East China Sea). Add a check the player missed: do not leave tanks in a capture the enemy can hit at 95%.
  - Germany: never strip a held VP territory of everything but infantry to over-fill an attack already at 100%; send the spare tanks at a 95% target that opens a new enemy VP (Levant, toward Egypt).
  - US: attack with escorts in the plan so shelling counts; buy a destroyer when enemy submarines outnumber escorts on the transport route; load the next wave before moving the fleet (the bot bought 3 transports and AA and moved troops inland).
  - Russia: when income is under half the adjacent enemy's and its stack borders the capital, buy only infantry and pull every unit within one move into the capital (the bot bought a tank and artillery and left the Urals units out).

## Round 4

- **VP:** Axis 7, Allies 7 (win at 10; 8-6 after Germany's turn, then level again). **Income (banked):** Japan 47 (47), UK 23 (26), Germany 34 (46), US 37 (39), Russia 7 (8). Axis 81, Allies 67. No power was stuck mid-turn; Japan is to play in round 5.
- **Japan, aggressive:** landed 9 land units in India with carrier fighters and shelling. Killed the whole garrison (6 fighters, 2 infantry, 2 artillery, AA, about 81 credits) but lost all 9 land units and 1 fighter (about 50), so India stayed British. 2 bombers cleared Burma, which also stayed British. Thailand has no land units; 10 infantry sit in Japan with 7 transports.
- **US, slow ramp:** now the largest Allied income (33 to 37). Sank all 4 German submarines at the Azores for 1 destroyer, took the Italy VP with the lone France tank, and landed 4 units in France. A second wave of 4 is one move out. Spent every credit, so the Argentina attack waits on the 3-credit neutral fee.
- **UK, the glue:** no attacks; the India stack was gone before its turn and Egypt (VP) fell. Bought 2 transports, 1 tank and 3 infantry (India now 1 tank, 3 infantry). With the submarines sunk, the 8 idle home units can finally move in round 5.
- **Germany, strong early then wearing down:** took Egypt (VP) and Urals (facility, 7 credits looted) with 3 tanks, then lost 9 units failing to retake France at a displayed 100%, lost Italy, and lost 12 of 13 units in Ukraine to Russia. Left: 8 infantry and 2 tanks at home, 4 scattered tanks, 2 fighters, 1 bomber, 46 credits banked.
- **Russia, holding and fun:** 17 infantry and 1 artillery hit Ukraine at 91%, killed 66 credits for 36, then retreated 6 units to Moscow (7 infantry, 1 artillery, 2 AA). Income is 7. The player enjoyed the attack-then-retreat decision, but Russia can no longer replace losses.
- **What decided the round:** Germany's failed France attack and the US reply in Italy cancelled the Egypt VP. Japan's India landing killed more than it lost but captured nothing because no land unit survived. Russia's spoiling attack removed the stack that would have hit Moscow once winter ended.
- **Skill effects (player mistakes):** Germany trusted a 100% figure and kept 3 tanks in Ukraine that could have insured France; it also left Italy on 1 infantry beside a US tank. Russia left the Urals facility guarded only by 2 AA guns (income 12 to 7). Japan loaded an artillery where a two-hit tank was available, sent 1 Siberia infantry in after its support failed, and lost its bomber plan to a declared trial move. The UK kept 6 fighters in India with only 4 land units as cover. The US left no credits for the neutral fee.
- **Structural effects (setup or map):** Russia earns 7 against Germany's 34, and the P1 package infantry are again what made the Ukraine attack and the Moscow hold possible. AA guns never hit land units, so an AA-only facility falls to 1 tank for free. Aircraft cannot capture, which saved India and Burma. Captured stacks cannot pull back, so the US Italy tank and France landing are exposed. Japan's two empty China VPs are still reachable only through Burma and India.
- **Flagged as unfair or strong:** cheapest-first defender losses keep fighters (defence 8) alive to the end, so a fighter stack defends far above its count (Japan). Attack-then-retreat is very strong against artillery-heavy stacks (Russia). Russian Winter helps in only 1 German turn in 4, and Russia's income gap (Russia). Wiping out a garrison with only aircraft left wins nothing (Japan: "harsh but clear").
- **Flagged as possibly broken:** the France attack showed 100% with 8 credits expected loss, yet 6 infantry, 1 artillery and 2 tanks all died against 2 infantry and 2 tanks over 7 rounds. Germany read it as rounding and dice and did not check. Worth replaying from the save to test whether `odds` counts two-hit tanks and defender repair correctly.
- **Tool friction:** `odds` works only after a move is declared, and an aircraft's declared move uses its range, so a trial move cannot be undone. `moves` with a unit id prints "none of your units there". `lossOrder`, `ukShip`, the 5-credit UK transport price and the sea option for deploying ships are missing from help. There is no reminder of the neutral fee at purchase and no odds command for defending a territory.
- **Bot-improvement candidates (players beat the bot's plan):**
  - Russia: when the adjacent enemy stack is more than half artillery and the capital would fall to its all-in next turn, attack with everything, then retreat once the remaining enemy can no longer threaten the capital or the survivors are needed to hold it (the bot planned no attack and 1 infantry).
  - Germany: send a spare tank through empty territory to any facility or VP held only by AA guns or by a garrison beatable at 90% or better (Urals, Egypt), but first hold back enough to keep the main VP attack at 95% on a simulation, not on the rounded figure. Do not pull tanks back from a forward stack if that leaves it open to an adjacent enemy stack.
  - Japan: add carrier fighters and any fighter in range to an amphibious attack on a fighter-heavy garrison, and set the loss order so two-hit tanks absorb first (the bot planned the landing with no fighters, at well under the 60% the player got).
  - US: attack any enemy VP held by 1 unit at 90% or better with a unit already adjacent (Italy); buy fighters, not transports, once transports can already carry every unit waiting at home.
  - UK: when 8 or more home units have been idle for 2 rounds and the enemy has no land units within one move of the threatened facility, buy transports before more defenders.

## Round 5

- **VP:** Axis 7 / Allies 7 (win at 10). During the round it ran 7-7, 6-8, 8-6, 7-7. **Income (banked):** Japan 43 (47), UK 30 (33), Germany 34 (21), US 34 (36), Russia 10 (30). No power was stuck mid-turn; the save is at round 6, Japan to play.
- **Japan (aggressive, paused):** a consolidation turn with no attacks. It bought 5 tanks and 1 transport and staged everything for India in R6. It lost the Interior China VP to a single UK tank because the garrison was 1 infantry.
- **US (ramp now paying):** income 28 to 34, level with Germany. It retook Italy with no losses and took Argentina, and has a Pacific raid on empty Australia set up. Hawaii is down to 1 infantry.
- **UK (the glue):** took Interior China (VP) at 92% and empty Poland, which Germany did not retake. India holds 8 infantry and 1 tank but has no AA gun or aircraft against Japan's R6 landing.
- **Germany (wearing down):** retook France and Italy, then lost Italy again and lost 4 tanks plus 20 looted credits in the Urals. It banks 21, the lowest on the board, and Egypt, Caucasus, Ukraine, Volga and the Baltic States are empty.
- **Russia (holding, fun):** 9 infantry and 1 artillery killed 4 unescorted tanks at 98%, a swing of about 52 credits (32 in tanks plus 20 loot) for 12 credits of infantry. Income is still only 10, but 30 is banked and the east is open.
- **What decided the round:** Germany's 4 tanks next to Moscow with no infantry cover. That one battle removed the Moscow threat and Germany's cash lead. Everything else was the France and Italy trade, which netted out to no VP change.
- **Player mistakes (skill):** Japan missed two free bomber raids on India's facility by ending attack moves in the same command that printed the plan, and left 1 infantry on a VP. Germany left tanks uncovered and moved the Egypt tank one space at a time, so it missed South Africa. UK bought no AA gun for India and learned too late that a transport unloads into one territory per turn (Norway missed). US sailed an empty transport to a zone where nobody could board.
- **Structural (setup or map):** France and Italy change hands almost every round because a small landing cannot hold next to Germany's home stack (flagged by both Germany and the US). A 3-credit infantry taking empty Poland pays 4 at once (UK). The 20-credit loot for one 3-income facility is a very large swing (Russia). The P1 Russia package is what made the full Moscow sortie affordable.
- **Flagged as unfair or broken:** nothing broken in the rules. One real trap: the game refuses to end attack moves until an empty transport sent on an attack move loads and lands troops, and `undo` does not help, so a turn could be blocked (US). The move should be refused up front.
- **Tool friction:** `odds` and `map` with no argument print "undefined" (four players). The raid flag, the static AA rule (4 or less on a d10 at every attacking aircraft), one unload territory per transport and declaring a blitz as one move are all missing from help. Japan disclosed seeing the raw rng value in the save and did not use it.
- **Bot-improvement candidates (players beat the bot's plan):**
  - UK: attack any enemy VP held by 1 unit when an adjacent unit wins at 90% or better (Interior China; the bot planned no attack). Send 1 unit, not 2, into an empty income territory.
  - Germany: after planning the main attack, send any unit left over at a second enemy VP it beats at 90% (Italy), and use home infantry as the mass in an adjacent VP attack, not just tanks and aircraft (France).
  - US: add carrier fighters in range to every amphibious attack; attack a neutral only when fighters plus bombardment give a no-loss win; stop buying transports once they already carry every unit waiting at home.
  - Russia: when no enemy land unit can reach the capital before new units deploy, send the whole garrison (the bot's force was 82-92%, the full force 92-98%).
  - Japan: buy land units to fill empty transports before buying more transports. The bot's raid on an AA-less facility was right and the player's skip was wrong, so keep that rule.

## Round 6
- **VP:** Axis 8, Allies 6 (win at 10). Mid-round it reached Axis 9 / Allies 5 after Germany retook Italy; the US took France back.
- **Income (end of round):** Japan 45 (49 banked), UK 24 (33), Germany 33 (42), US 35 (38), Russia 17 (17). No power is stuck mid-turn; Japan opens R7.
- **Japan (aggressive):** retook Interior China (VP) with no loss, then lost all 5 land units at India while killing 8 infantry and a tank. India stayed UK. Bought a carrier, 2 fighters and a destroyer with 10 land units still afloat off Japan.
- **US (slow ramp, now paying off):** took France (VP) in one round with 4 fighters, freed Australia, and has 2 landings staged (Grand Banks, Tasman Sea toward Indonesia). 38 banked.
- **UK (the glue):** rebuilt India to 3 infantry, 2 tanks and an AA gun in one turn, and took Danube, Norway and the Baltic States with single units. Germany took Danube back.
- **Germany (wearing down):** retook Italy and Poland, but lost France again and holds Egypt and Caucasus (both VP) with nothing. Only 4 infantry and 1 tank at home.
- **Russia (holding, fun):** no battles; walked into Volga and Ukraine, income 12 to 17. Moscow has 6 infantry, 2 tanks, 2 AA. Caucasus is open for R7.
- **What decided the round:** the failed India capture. With it the Axis would have ended Germany's turn at 10 VP and needed only to hold through the US turn; the US taking France would still have broken it, so France is the second hinge.
- **Skill effects (player mistakes):**
  - Japan set no loss order at India; its own simulation gave about 95% capture with fighters lost earlier against 56% with land units first.
  - Japan used all transport movement to load in the East China Sea and chained end-of-phase behind the next move, so the next India landing slips to R8.
  - Germany refilled France with 4 infantry and no tank or AA against 4 US fighters in range; it fell in one round.
- **Structural effects (setup or map):**
  - Empty 2 to 5 income territories flip to a single infantry every round (Poland, Danube, Volga, Ukraine, Norway); France and Italy change hands almost every round.
  - A garrison without AA is very weak against massed carrier aircraft plus bombardment (UK's note on India).
  - Russia's recovery leans on the free mass levy (2 infantry) and the R5 loot, on top of the P1 package.
- **Flagged as unfair or broken:** nothing broken. Friction: `odds` shows the chance of winning the battle, not of capturing, which misleads on landings (Japan); `odds` on a failed move only says there is no battle (US); units auto-board the first transport (UK); liberating an ally's territory pays the ally with no warning (UK, US); fighters from Iceland could only land on the carrier after France (US).
- **Bot-improvement candidates (players beat the bot's plan):**
  - Germany: before committing everything to a 1-unit target, check each adjacent enemy VP; if a stack next to it wins at 95% or better, attack it and refill the vacated VP from the capital in support moves (Italy).
  - UK: when the enemy has no ships in range, load idle transports and take every empty enemy territory they reach (Norway, Baltic States); use free shipping to move rear infantry to a threatened VP (India).
  - Russia: take every empty adjacent income territory with 1 infantry, and move the main reserve stack next to an empty enemy VP when the capital cannot be reached in force (Ukraine, Volga toward Caucasus).
  - US: send every fighter in range, not a fixed 3, and bombard with any capital ship adjacent to the landing (France).
  - Japan: do not buy ships while 10 or more land units wait for transport; the bot's land buy was closer, though its facility was not needed.

## Round 7
- **VP:** Axis 6, Allies 8 (win at 10). During the round: 8/6 after the UK, 9/5 after Germany retook France, 7/7 after the US, 6/8 after Russia. The Allies lead for the first time.
- **Income (end of round):** Japan 37 (48 banked), UK 27 (28), Germany 24 (36), US 39 (43), Russia 28 (28). No power is stuck mid-turn; Japan opens R8.
- **Japan (aggressive, paused):** no VP attack this round. It walked into Burma, bombed the Urals facility to 0 builds, and staged 4 infantry and 4 tanks in Thailand with 6 carrier fighters for India in R8. Income fell from 46 to 37 as Indonesia (VP) and Manchuria were lost behind it.
- **US (ramp paid off):** took France and Indonesia (both VP) in one turn, a 4-VP swing, killing 9 German units for 3. France is held by 1 tank and Indonesia by 1 damaged tank; 5 more land units wait in Canada.
- **UK (the glue):** took Poland with no loss (+4 UK, -4 Germany) and put all other income into India, now 6 infantry, 5 tanks and AA. Its own estimate is a 3% hold against Japan's full force.
- **Germany (wearing down fast):** retook France, then lost 6 infantry and 3 tanks there, plus Poland, Danube, Caucasus and its bomber. Income 24, down from 33. Home has 3 infantry, 3 tanks, 2 fighters; Italy and Egypt (both VP) hold 1 unit each.
- **Russia (holding, now gaining):** took Caucasus (VP) and Manchuria with 1 infantry each and Danube at 98%. Income 17 to 28. 8 infantry sit in Ukraine next to Poland and Danube.
- **What decided the round:** the US fighter stack. 6 fighters plus battleship shelling destroyed Germany's refilled France stack, and Germany had left Caucasus empty for Russia. R8 hinges on India: if Japan takes it the score is 7/7; if India holds, Italy or Egypt (1 unit each) can give the Allies 10.
- **Skill effects (player mistakes):**
  - Germany stacked 9 units in France with no AA for the second round running, against 6 US fighters in range, and lost all of them.
  - Germany spent its only bomber on 2 empty transports at 62% and left Caucasus (VP) with no unit.
  - Japan garrisoned Indonesia with 2 infantry and no fleet cover next to a US cruiser and transport, and left Manchuria (5 income) empty.
  - Japan spent a turn staging; its 48 banked credits and 4 empty transports did nothing this round.
- **Structural effects (setup or map):**
  - Empty VP and high-income territories still flip to 1 infantry (Caucasus, Manchuria, Burma); France has changed hands in every recent round.
  - India builds 5 a turn, so the UK cannot out-build a full Japanese landing even with all its income.
  - A facility with no AA can be bombed to 0 builds at no risk (Urals, 3 damage); this hurts small facilities most.
  - Units deploy after support moves, so new AA reaches a front VP a turn late (Germany).
- **Flagged as unfair or broken:** nothing broken. Friction: listing cargo with a loaded transport fails with a misleading "doesn't border" error (Japan); `moves` takes a region and a unit id returns "none of your units there" (Germany, US); risk-free facility bombing (Japan, Russia); the India build cap (UK); 1 artillery in Burma blocks the road to an empty VP (UK).
- **Bot-improvement candidates (players beat the bot's plan):**
  - US: never end the attack phase while an enemy VP in reach is winnable at 70% or better with all fighters and bombardment added (the bot planned no attacks with France at 99%). Buy no transport while 2 or more sit empty.
  - Japan: when 4 or more transports are empty, spend on land units, not a facility or transports. Send every bomber to an AA-less facility in range if it can land safely.
  - UK: at a build-capped facility under threat, fill every slot with tanks first, then infantry; buy no second AA gun for a territory that has one.
  - Russia: send the minimum force that wins at 95% or better into a territory the enemy can counterattack, and put the spare unit in a newly taken VP (1 tank to Danube, 1 to Caucasus).
  - Germany: keep 1 infantry in every owned VP and its neighbours before committing to an attack. Neither the bot nor the player solved France; add "do not stack a VP without AA when 4 or more enemy fighters reach it".

## Round 8
- **VP:** Axis 6, Allies 8 (win at 10). During the round: 7/7 after Japan took India, 7/7 through the UK, Germany and US turns, 6/8 after Russia took Italy.
- **Income (end of round):** Japan 47 (61 banked), UK 22 (26), Germany 18 (28), US 39 (44), Russia 29 (29). No power is stuck mid-turn; Japan opens R9.
- **Japan (aggressive, paid off):** took India (VP) from 6 infantry, 5 tanks and AA for 2 fighters, 3 infantry and 2 tanks, looting 14 credits; retook Manchuria; sank a US cruiser and transport. Indonesia (VP) traded 1 tank + 1 infantry for the US tank and stays US-owned and empty. Income 37 to 47, the highest on the board.
- **US (ramp complete, no captures):** 6 fighters cleared Italy with no loss but could not take it. France now holds 8 fighters, 3 infantry and 2 tanks; 8 land units wait in Canada; a carrier group and loaded transport sit off Indonesia.
- **UK (the glue, now thin):** lost India and 14 credits, income 27 to 22. Put 5 infantry in Poland to pin Germany. No attacks, and no navy beyond 1 new transport.
- **Germany (wearing down, near collapse):** retook Danube, then lost it and 3 tanks to Russia; killed the France tank but lost 2 infantry and a fighter without capturing; lost Italy (VP). Income 24 to 18. Home has 7 infantry, 3 artillery and AA; Egypt holds 1 tank plus a Japanese fighter.
- **Russia (holding, now the closer):** one Caucasus tank ran through empty Turkey into empty Italy (VP); 8 infantry, artillery and a tank destroyed the Danube stack for 2 infantry. Income 29; the Danube stack borders Germany.
- **What decided the round:** the US air strike emptied Italy and Russia, moving last, walked a tank in with no Axis reply before the round-end check. That cancelled Japan's India capture. R9: the Allies need 2 more VPs while holding empty Indonesia and Italy (1 tank); Egypt (1 tank, 1 fighter) is the only soft one, so the second must be India or Germany itself.
- **Skill effects (player mistakes):**
  - Germany sent 2 infantry and 2 fighters at France and won with only a fighter left, so no capture; a third land unit was available.
  - Germany put 3 tanks and 1 infantry into Danube next to Russia's 8-infantry stack and lost them all, and left Italy (VP) with 1 infantry in range of 6 US fighters.
  - Japan attacked Indonesia with 1 tank + 1 infantry and traded out; one more unit would have captured the VP.
  - UK ended its purchase phase in the same command as its buys and left 3 credits unspent (one infantry short).
- **Structural effects (setup or map):**
  - Russia moves last and victory is checked at round end, so a VP Russia takes scores with no Axis reply. An Allied edge built into turn order.
  - India's 5-build cap plus loot on capture: the UK lost 11 units, the facility and 14 credits in one landing and had one capped build in which to answer.
  - Air-only wins do not capture, so 1-unit VP garrisons are cleared by one power and walked into by the next (Italy: US then Russia).
  - The P1 Russia package still shows: Russia fields an 8-unit field stack and reserves in round 8 while Germany is down to 18 income.
- **Flagged as unfair or broken:** nothing broken. Friction: `odds` shows win % but not capture chance (Japan 92% win was 69% or 90% capture by loss order; Germany's "100%" France did not capture); `odds` and `map` with no region print "undefined"; `help` lists UK transports at 7 (they cost 5) and omits `ukShip`; a battleship joins an air-only attack with no bombardment and no message (US); `moves` rejects unit ids; no undo after declaring an attack (Russia). Method note: Japan ran an out-of-checkout script calling the engine forecast on a copy of the state to pick its loss order; it did not read the save's dice or change the save.
- **Bot-improvement candidates (players beat the bot's plan):**
  - Russia: each turn, check every empty enemy VP within a tank's 2 moves (through empty territory) and send 1 tank; take empty income territories on the way (Italy via Turkey; the bot planned Danube only).
  - US: if an enemy VP in fighter range is a 95%+ win at no expected loss, attack it even with no landing force when an ally moves before the enemy and can reach it. Buy no transport while 2 or more are empty.
  - Japan: when attacking a VP, order losses to keep at least 2 land units alive (infantry, tank, then aircraft) and maximise capture chance, not win chance; never leave an empty enemy VP in transport range unattacked.
  - Germany and UK: buy land units, not mobile AA, when the capital already has AA; buy no transport without units to fill it. Send at least 3 land units to any attack meant to capture.

## Round 9
- **VP:** Axis 6, Allies 8 (win at 10). During the round: 7/7 after Japan retook Indonesia, 7/7 through the UK and Germany turns, 6/8 after the US took Egypt; Russia's turn left it unchanged.
- **Income (end of round):** Japan 54 (55 banked), UK 22 (21), Germany 16 (21), US 35 (39), Russia 28 (28). No power is stuck mid-turn; Japan opens R10.
- **Japan (aggressive, still paying off):** retook empty Indonesia (VP), took empty Australia and Siberia (4 tanks + 3 infantry, no loss), and sank the whole US Pacific fleet (carrier, 2 fighters, 2 destroyers, loaded transport) for 2 destroyers + 1 fighter. Income 47 to 54. 6 tanks in India, 7 units loaded in the Yellow Sea.
- **US (slow ramp, now building on the front):** placed a facility in France (5 builds a turn from R10) and took Egypt (VP) with 2 infantry and a battleship shot. Lost its Pacific fleet and Indonesia; income 39 to 35. France holds 9 fighters, 3 tanks, 2 infantry; 6 more land units are afloat.
- **UK (the glue, holding the ring):** no attacks. Poland now has 7 infantry + 1 artillery beside Germany; bought 2 fighters + 2 infantry. Got Egypt back from the US capture. Income 22.
- **Germany (worn down, boxed in):** 9 infantry into the capital (16 infantry, 3 artillery, 2 AA). Its Egypt tank took Turkey, then Russia killed it and the US took the emptied Egypt. Income 18 to 16; Germany now owns nothing defended outside the capital.
- **Russia (holding, fun to play):** retook Turkey with 1 tank + 2 infantry, no loss. Pulled the Urals stack back to Moscow (9 infantry, 4 tanks, 2 artillery, 2 AA), 1 infantry left as blocker. Danube (4 infantry, 3 artillery) still threatens Germany. Income 28.
- **What decided the round:** Germany moved its only Egypt land unit to Turkey, so the US took the VP from a lone Japanese fighter. That cancelled Japan's Indonesia capture and restored the 2-VP Allied lead. R10: the Allies need 2 more VPs, and the only ones in reach are Germany itself (21 units) and Japan's India; the Axis needs 4.
- **Skill effects (player mistakes):**
  - Germany left Egypt (VP) for a 2-income territory it could not hold: net loss of a VP, a tank and 2 income in one round. Called "a deliberate risk"; it was a US amphibious target with a battleship in the E. Mediterranean.
  - US left Indonesia (VP, 4 income) empty for a second round and parked its carrier group in range of 4 fighters and 3 warships with no escort advantage; Japan's 6 hits of 7 were lucky, but the forecast was 94% anyway.
  - Japan left Coastal China and Interior China (both VP) empty; only Siberia's stack and neutral Kazakhstan screen them.
- **Structural effects (setup or map):**
  - US and Russia both move after Germany and before the round-end VP check, with UK following, so Germany can be hit three times before rebuilding. Flagged by Germany, the US and Russia in the same round.
  - Combined Allied income is 85 against Germany's 16; Germany can only turtle, so the European game is a siege with no German counterplay.
  - Fixed AA hits each attacking plane on 4 in 10, which makes the US 9-fighter stack and Japan's bombers nearly useless against capitals and facilities (both players declined air attacks for that reason).
  - The P1 Russia package still shows: Russia holds 17 units in Moscow in round 9, so Japan's 7-unit Siberia force cannot threaten it alone.
- **Flagged as unfair or broken:** nothing broken. Friction: `deploy` accepts "n":9 but silently places 1 unit (Germany); `plan` and `map` with no region print "undefined" (US); `moves` rejects unit ids with "none of your units there" and `help` does not say an unloaded transport cannot move again (Japan); `plan` works one phase at a time, so its support moves undo the front it just fought for (Russia).
- **Bot-improvement candidates (players beat the bot's plan):**
  - Japan: if an enemy fleet is within reach of an owned VP and the attack is 90%+ to win, attack it before anything else; send the whole adjacent stack at a land target, not the minimum; skip bombing raids on any facility with AA.
  - Russia: in support moves, never empty a territory adjacent to an enemy capital or one that screens an owned VP (the bot wanted to move Danube to France and open Italy). Add 1 tank to a 3-infantry attack on a lone unit to win in one round.
  - US: buy no transport while existing ones cover every waiting land unit; with 15+ credits spare and a held territory next to the enemy capital, buy a facility there.
  - UK and Germany: buy no cruiser or transport with no enemy ships in the theatre; when the capital is adjacent to 3 enemy stacks, spend everything on infantry. UK: do not land 2 infantry in a 1-income territory beside a 10+ unit stack.

## Round 10
- **VP:** Axis 6, Allies 8 (win at 10), unchanged from R9. During the round: 7/7 after Japan took Egypt, 7/7 through the UK, Germany and US turns (US retake failed), 6/8 after Russia's tank retook Egypt.
- **Income (end of round):** Japan 58 (74 banked), UK 22 (21), Germany 15 (16), US 35 (41), Russia 26 (26). No power is stuck mid-turn; Japan opens R11 at research.
- **Japan (aggressive, rich but not converting):** took Egypt (VP) with 2 tanks + 1 infantry + battleship, neutral Iran with 5 tanks and 5 aircraft, and Urals with 3 infantry (looted 14 from Russia), all without loss. Lost Egypt and all 3 units there by round end. Bought 5 tanks + 4 infantry; 74 credits unspent.
- **US (slow ramp, stack now real):** France holds 7 tanks, 6 infantry, 2 artillery, 9 fighters. Gambled 1 tank + 2 fighters on Egypt at 79% and lost all three (28 credits), but left 1 damaged tank for Russia to finish.
- **UK (the glue):** no attacks. Poland up to 10 infantry + 1 artillery; 2 fighters sent to Moscow; bought a transport, 2 artillery, 2 infantry for a R11 landing in Germany.
- **Germany (wearing down, but found a tool):** 7 infantry (22 infantry, 3 artillery, 2 AA at home). One-round hit-and-run on Danube killed 4 infantry + 1 artillery for 1 infantry, then retreated to the capital. Income 16 to 15.
- **Russia (holding, fun to play):** 1 infantry took empty Levant, opening the road for the Turkey tank to kill Japan's last Egypt tank (83%). 5 infantry into Moscow (10 infantry, 4 tanks, 2 artillery, 2 AA + 2 UK fighters). Left Urals to Japan.
- **What decided the round:** Egypt changed hands twice. Japan took it with a 3-unit shipment and no follow-up; the failed US attack still stripped it to one tank, and Russia, moving last, retook it before the VP check. Net zero for Japan at a cost of 3 units.
- **Skill effects (player mistakes):**
  - Japan took a VP it could not hold against two Allied turns, while banking 74 credits and leaving Indonesia, Coastal China and Interior China (3 VPs) empty.
  - US attacked at 79% with a single capturing unit and no retreat; a second land unit or waiting for Russia would have saved 28 credits.
  - Russia held Urals (facility) with 1 infantry beside a 7-unit Japanese stack and lost half its bank; UK judged the Germany attack by unit counts without running `odds`.
- **Structural effects (setup or map):**
  - Russia moves last, before the round-end VP check, so it scores or cancels VPs with no Axis reply (flagged by Russia; decided this round).
  - Loot takes half the bank from a power that collects last and is attacked first next round; it makes retaking Urals a liability (Russia).
  - Hit-and-run into the capital is nearly free: retreating units defend home the same turn (Germany). US, Russia and UK still hit Germany three times before it rebuilds (UK).
  - Allied income 83 against Germany's 15: Europe remains a siege. The P1 package still shows in Moscow's 18 units facing Japan's 7 in Siberia and Urals.
- **Flagged as unfair or broken:** nothing broken. Rules friction: fighters counting on a carrier that arrives in support moves cannot `retreat` to that sea zone; no choice of losses, so both hits fell on the only capturing unit (US). Tool friction: `help` lists transports at 7 (UK pays 5) and omits `ukShip`; `map`/`odds` with no region print "undefined"; `odds` shows no one-round result and nothing hints at hit-and-run.
- **Bot-improvement candidates (players beat the bot's plan):**
  - Germany: if a neighbouring enemy stack is weaker than the capital stack, attack with all infantry and artillery for one round and retreat home, when expected kills exceed expected losses and holding would expose the stack.
  - Russia: before a tank attack on a VP, take any empty territory that opens the tank's path with 1 infantry; do not retake a facility that the enemy can recapture next turn (loot risk).
  - Japan: do not move tanks next to a stack that outnumbers them 2 to 1; ship land units at a lightly held VP before bombing ships. UK and US: with no enemy ships in the theatre, buy only land units and keep fighters covering the staging stack.

## Round 11
- **VP:** Axis 6, Allies 8 (win at 10), same as R10 at the check. During the round: 8/6 after Japan took Caucasus and Egypt, 7/7 after the US took Germany, 6/8 after Russia retook Caucasus.
- **Income (end of round):** Japan 59 (63 banked), UK 20 (21), Germany 2 (8, capital lost), US 46 (59), Russia 27 (27). No power is stuck mid-turn; Japan opens R12 at research.
- **Japan (aggressive, finally spending):** spent all 74 (6 tanks, 8 infantry, Urals repair). Took Caucasus (VP), Egypt (VP), Levant and Volga for 1 infantry. Holds Egypt with 2 infantry; lost all 7 Caucasus tanks (56 credits) to Russia. 10 tanks + 2 fighters in Urals; 4 loaded transports heading for Western US (9 infantry there now).
- **US (slow ramp, paid off):** 5 tanks into France, then the whole stack (7 tanks, 6 infantry, 2 artillery, 9 fighters) took Germany at 94% in 3 rounds, losing 15 units incl. 3 fighters to AA. Looted 8. Sent 8 fighters to Moscow; fleet staged for Egypt in R12.
- **UK (the glue, costly):** one-round softening attack on Germany killed 7 infantry and lifted the US odds from about 45% to 94%. Lost 9 infantry + 2 artillery (37 credits against 21). Poland keeps 4 infantry + 1 artillery.
- **Germany (worn down, out):** 5 infantry, no attacks; capital fell with 20 infantry, 3 artillery, 2 AA. Income 2, keeps Denmark and two African territories.
- **Russia (holding, fun to play):** 3 tanks + 1 infantry. Retook Caucasus (97%, killed 7 tanks for 4 infantry + 2 artillery) and Volga, walked into Iran. Moscow: 7 infantry, 3 tanks, 2 artillery, 2 AA + 10 Allied fighters.
- **What decided the round:** the UK-then-US double hit on Germany before it could rebuild, and Russia moving last to cancel Japan's Caucasus VP. Japan's two-VP swing lasted three turns.
- **Skill effects (player mistakes):**
  - Japan left 7 tanks alone in Caucasus with no infantry screen, next to Moscow's stack; taking Levant protected Egypt but not Caucasus.
  - UK expected the whole force to retreat; the 4 sea-landed units could not and died without a hit (about 14 credits wasted).
  - Germany passed on a one-round raid on Poland or Danube (its R10 tool); it would not have changed the 94% attack.
- **Structural effects (setup or map):**
  - UK, US and Russia each hit Germany before it buys again; Allied income 76 against 15 made the fall a matter of timing (flagged by UK, Germany and US).
  - Russia moves last before the VP check: a second straight round with a VP swing and no Axis reply (Japan, Russia).
  - Ten Allied fighters in Moscow free Russia's whole army to attack (Russia). The P1 package shows in the spare infantry that paid for Caucasus.
- **Flagged as unfair or broken:** tool bug: `buy` with "n":0 buys one unit (US). Friction: `help` omits `repair`, the landed-units-cannot-retreat rule and the one-AA-gun-fires-per-territory rule; `retreat` splits a mixed force without warning; `odds` has no one-round forecast; `deploy` one unit at a time; `plan` one phase at a time.
- **Bot-improvement candidates (players beat the bot's plan):**
  - US: with a stack adjacent to the enemy capital, buy units that deploy at the front facility (tanks), not transports or AA; never park fighters in a territory adjacent to an enemy tank stack without ground cover, put them in the threatened capital.
  - Russia: add every tank in reach until a VP attack passes 95%; after it, take the empty or 1-unit territories that block enemy stacks from the VP; never empty an owned VP in support moves (the bot left Italy open).
  - UK (new rule): if an ally moves after you and before the defender rebuilds, attack the capital for one round with overland units only, when it lifts the ally's capture odds above 90%.

## Round 12
- **VP:** Axis 5, Allies 9 (win at 10); was 6/8 at the R11 check. During the round: 7/7 after Japan took Caucasus, 6/8 after the US took Egypt, 5/9 after Russia walked into Caucasus.
- **Income (end of round):** Japan 60 (67 banked), UK 22 (21), Germany 2 (10, capital lost), US 48 (55), Russia 21 (21). No power is stuck mid-turn; Japan opens R13 at research.
- **Japan (aggressive, overstretched):** 7 tanks (3 Urals, 4 India) + 2 infantry. Won all four battles: Volga (10 tanks, no loss), Caucasus (VP; killed 5 tanks for 3 fighters + 1 infantry), Iran, Alaska; took Turkey empty. 10 tanks in Volga threaten Moscow; 7 land units in Alaska. Lost its Mediterranean fleet, Egypt, Turkey, Levant and Caucasus by round end.
- **US (slow ramp, now the main Allied force):** 6 tanks (Germany) + 3 infantry (Western US: 12 infantry + AA). Five wins in one round each: E. Mediterranean (2 carriers + 2 submarines), Black Sea (battleship + transport), Turkey, Levant, and Egypt (VP) taken empty. 8 tanks sit two moves from India.
- **UK (the glue):** fighter + tank + infantry. 2 Moscow fighters cleared Caucasus's last infantry (94%, 1 fighter lost) so Russia could walk in; 4 ground units + 1 fighter into Moscow; 1 infantry to Canada to block an Alaska tank blitz on the US capital.
- **Germany (out):** no units, no facility; passed and banked 10. Holds Denmark and two empty African territories.
- **Russia (holding, fun to play):** 3 tanks + 1 infantry. Took empty Caucasus (VP) with 1 infantry; one-round raid on Urals killed 3 tanks + 1 infantry (27 credits) for 5 infantry (15), then retreated. Moscow: 4 infantry, 6 tanks, 2 artillery, 2 AA + 6 Allied fighters + 4 UK ground units.
- **What decided the round:** Japan's Caucasus VP was cancelled in two steps it could not answer (UK fighters clear it, Russia walks in last), and Egypt fell empty to a 2-unit US landing after the picket fleet sank. Net two VP to the Allies.
- **Skill effects (player mistakes):**
  - Japan left Egypt (VP) empty: it planned to ferry India's troops there in attack moves, which is illegal. It also set attLandLast with only 2 infantry in Caucasus, so 3 fighters died as losses and 1 infantry was left to hold a VP.
  - US lost 1 fighter (10 credits) by moving the carrier first and chaining endPhase; the third fighter ran out of fuel.
  - Japan did not check the bot's attack plan; the 10 Volga tanks have no infantry screen (same error as R11 Caucasus).
- **Structural effects (setup or map):**
  - Russia moves last before the VP check: third straight round with a VP swing and no Axis reply (UK, Russia).
  - Hit-and-run from a capital is very strong: the raiders defend home the same turn (Russia). Allied fighters and UK units in Moscow free the whole Russian army to raid; the P1 package still pays for the infantry spent.
  - Germany is a dead seat for 4+ rounds: a facility costs 15 against 2 income (Germany suggests a small exile or partisan build). A round-16 VP tie goes to total income, which favours the Allies (Japan).
- **Flagged as unfair or broken:** likely engine bug: a fighter was refused a move to Italy as "on a safe landing" on a carrier already holding 2, then destroyed (US). Friction: a transport can load for a landing that is illegal, with the error only after boarding and no undo (Japan); a tank capturing an empty territory loses its second move (Japan); `help` omits `ukShip` and `--force`, lists transports at 7 (UK pays 5); `map` with no region prints "undefined", does not show damaged tanks, and gives no amphibious sequencing help; `odds` has no one-round forecast.
- **Bot-improvement candidates (players beat the bot's plan):**
  - UK: if an ally moves later this round and an enemy-held VP has 2 or fewer defenders, strike it with fighters alone to empty it for the ally's walk-in; move ground units into an allied capital that faces an adjacent enemy tank stack before taking 1-income territories.
  - US: when the fleet outguns an enemy picket, attack it with everything and land on any empty or 1-unit VP or territory behind it in the same turn; buy tanks at a captured front facility, not artillery or AA.
  - Russia: raid an adjacent weaker stack for one round and retreat when expected kills exceed losses and holding would open the capital; keep 1 infantry next to any VP the enemy can retake. Japan: never leave an owned VP empty when the enemy has a loaded transport in range.

## Round 13
- **VP:** Axis 6, Allies 8 (win at 10); was 5/9 at the R12 check. Japan retook Caucasus first in the round and no Ally took it back.
- **Income (end of round):** Japan 57 (33 banked), UK 22 (53), Germany 2 (12, capital lost), US 48 (53), Russia 26 (26). No power is stuck mid-turn; Japan opens R14 at research.
- **Japan (aggressive, overstretched):** 3 tanks + 2 bombers (India), 3 infantry (Urals), infantry + artillery (Japan). Won Turkey (killed 5 US tanks for 1 infantry), Caucasus (VP, 10 tanks, no loss) and Canada. By round end it had lost Turkey's 6 tanks, the Canada force (6 units), Urals with its facility, Volga, Siberia, 2 transports and 32 banked credits.
- **US (slow ramp, now the main Allied force):** 10 infantry at home + 3 tanks in Germany. Won Turkey (10 tanks + 2 fighters killed 6 tanks + 1 infantry for 3 tanks), Canada (12 infantry, lost 6) and the Arabian Sea (battleship sank 2 transports). 7 tanks in Turkey are two moves from India.
- **UK (the glue):** fighter + tank + infantry. Took Urals (3 infantry, lost 1) and empty Volga, both returned to Russia; looted 32 credits; 3 fighters and 1 infantry into Moscow; tank to Egypt.
- **Germany (out):** no units, no facility; passed and banked 12. Dead seat since R11.
- **Russia (holding, fun to play):** 2 tanks + 1 infantry at the recovered Urals. Took empty Siberia and neutral Kazakhstan (5 tanks, lost 2). 3 tanks now sit next to empty Interior China (VP).
- **What decided the round:** Japan's 10-tank stack took Caucasus and nobody attacked it back, so Japan gained 1 VP. Everything else went against Japan: about 12 land units, 2 transports, a facility and half its bank.
- **Skill effects (player mistakes):**
  - Japan banked 65 credits behind a forward facility held by 3 infantry; the loot cost 32. It left Volga and Iran empty, sent 6 units to Canada against 12 US infantry, left 2 transports unescorted, and did not run odds or read the bot's attack plan.
  - Allies did not coordinate on Caucasus: UK left the 10 bare tanks to the US, the US left them to Russia, Russia had only 6 tanks + 1 infantry in reach and declined. 7 Allied fighters sat in Moscow unused against it.
  - Russia paid the neutral fee before it could see odds, and lost 2 tanks (16 credits) for a 1-income territory.
- **Structural effects (setup or map):**
  - Four Allied turns follow Japan's, so any Japanese gain can be answered up to four times before the VP check (Japan, US, Russia). Tank damage persists across those turns, which favours the side with more powers in a row (UK).
  - Loot of half the owner's bank for a 3-income facility is a very large swing and is not in `help` or `odds` (UK).
  - Germany still has nothing to do: a facility costs 15 against 2 income (Germany repeats the exile or partisan build idea).
- **Flagged as unfair or broken:** `odds` and `map` with no region print "undefined" instead of an error (Japan, UK, US); `map` for E. Mediterranean omits the canal link that `moves` allows (US); `odds` works only after the attack is declared and the neutral fee paid (Russia); the neutral-attack message says neighbours reinforce but Mongolia sent nothing (Russia, not verified); empty purchase needs --force (Germany); `state` does not explain damaged tanks (UK). Process: Russia made and deleted a scratch copy of the save without acting on it.
- **Bot-improvement candidates (players beat the bot's plan):**
  - UK: attack an enemy forward facility when capture odds pass 90% and the owner's bank is over 20, before any 1-income grab; put 1 infantry in each empty territory between an enemy tank stack and an allied capital.
  - US: keep carrier fighters within reach of the next VP target, do not retreat the fleet; sink unescorted transports in range of an owned VP.
  - Russia: keep 1 unit in every territory that blocks a two-move tank path to the capital, do not pull it back. Japan: do not park bombers in an empty territory; land them behind ground units.

## Round 14
- **VP:** Axis 4, Allies 10 (win at 10); was 6/8 at the R13 check. The save shows WINNER Allies; Russia's turn stopped at deploy because the game ended, so no power needed finishing.
- **Income (end of round):** Japan 46 (61 banked; it collected 60 on its own turn), UK 23 (25), Germany 2 (14, capital lost), US 47 (52), Russia 38 (44).
- **Japan (aggressive, overstretched):** 4 tanks at India, no research. Won all three attacks at 98-100% odds: Turkey (10 tanks + bomber killed 7 US tanks for 2), Kazakhstan (killed 3 Russian tanks for 1), Arabian Sea (sank the US battleship for 1 fighter); about 100 credits killed for 34. 8 units sailed to the Aleutians. It ended its turn with Caucasus, Interior China, Coastal China, Manchuria and Iran empty.
- **UK (the glue):** 4 tanks + 2 fighters at home. Walked 2 infantry into empty Caucasus (VP, back to Russia) and took Kazakhstan from 2 tanks with no loss, which opened the road to Interior China.
- **Germany (out):** no units, no facility; passed all phases and banked 14. Dead seat since R11.
- **US (slow ramp, main Allied force):** 5 tanks (Germany) + 4 infantry. Sank Japan's cruiser, retook Alaska, blocked the 8 Turkey tanks with 1 tank in Danube and 1 infantry in Levant, and declined an even fight in Turkey that could not add a VP.
- **Russia (holding, fun to play):** 7 infantry. No battles: 2 Urals tanks drove through UK-held Kazakhstan into empty Interior China (10th VP); also took Manchuria and Iran.
- **What decided the round:** Japan won every battle and lost 2 VP. Its 8 tanks in Turkey guarded nothing, while UK and Russia walked into two empty VP territories behind them.
- **Skill effects (player mistakes):**
  - Japan left Caucasus (VP) empty after noting it "will probably fall", and left Interior China (VP) with no unit, relying on 2 tanks in Kazakhstan as a shield. One infantry in each would have kept the game alive at 6/8.
  - Japan sent 8 units toward Western US (8 infantry + AA) for an R15 landing instead of garrisoning VPs it already held.
  - Allies played it well: UK, US and Russia each saw the Interior China route and none wasted units on Turkey.
- **Structural effects (setup or map):**
  - Four Allied turns follow Japan's before the VP check, and Russia moves last, so a walk-in on an empty VP ends the game with no Axis reply (Japan, UK, Russia).
  - With Germany out since R11, Japan alone must hold 6+ VP territories across Asia against four powers; the P1 Russia package kept Moscow and the Urals alive to supply the tanks that won.
  - An exiled power has no build option: facility 15 against income 2, and it cannot build on the turn placed (Germany).
- **Flagged as unfair or broken:** exile dead seat (Germany, repeated); empty purchase needs --force (Germany); an empty transport cannot escort a sea attack (Japan, US; error is clear); `odds` works only after an attack is declared (Japan); `moves` with no region prints "none of your units there" and does not take a unit id (UK, US); `state` does not show tank damage (US). No engine bug reported this round.
- **Bot-improvement candidates (players beat the bot's plan):**
  - UK: before any 1-income grab, attack a territory whose capture gives an ally moving later this round a two-move path to an empty enemy VP; send 2 units, not 1, to retake a VP.
  - US: when an enemy tank stack cannot be beaten at good odds and holds no VP, put 1 unit in each territory on its two-move paths to owned VPs and capitals, and skip the attack.
  - Japan: split aircraft across battles until each reaches about 98% rather than stacking one; but first, leave 1 unit in every owned VP an enemy can reach before the round-end check. Russia: send 2 units to a game-winning walk-in.

## Result
- **Winner:** Allies, 10 VP to 4, at the round 14 check (of 16), by reaching the 10-VP threshold.
- Germany was strong early, then lost its capital in R11 and sat out; from then on Japan was the only Axis power acting.
- The US ramped slowly, then held Germany, France and Italy with tanks and fighters, while UK fighters and infantry kept Moscow safe.
- Japan kept winning battles (Turkey, Caucasus, Kazakhstan) with a 10-tank stack but lost ground, a facility and bank behind it each round.
- In R14 Japan left Caucasus and Interior China empty; the UK retook Caucasus (9) and cleared Kazakhstan.
- Russia, moving last, drove 2 tanks into Interior China for the 10th VP with no battle and no Axis reply.
