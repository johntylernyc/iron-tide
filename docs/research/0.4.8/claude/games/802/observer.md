# Observer log: seed 802, setup live 0.4.7 (main 1a05168)

## Round 1

- **VP:** Axis 6 / Allies 7 (win at 10). **Income:** Japan 37, UK 28, Germany 36, US 26, Russia 19. Banked: J 38, B 29, G 40, A 26, R 20.
- **Japan (aggressive, on track):** took Interior China (VP), Indochina, Borneo, Philippines for 2 infantry and 9cr in fees; income 37 is the highest on the board. Manchuria is thin (inf, tank, fighter) against 5 Soviet infantry in Siberia and the Far East.
- **US (slow ramp, as expected):** took Mexico and Brazil (+5 income), bought 2 transports. No landing in Europe before about R3: 1 starting transport, Europe 3 sea moves away against a transport's 2.
- **UK (glue, but naval losses):** sank 3 German subs, a destroyer and the only German transport, then lost 2 cruisers, 2 destroyers and a transport. Left with battleship, carrier, 1 sub. India is solid (12 inf, 2 art, tank, AA).
- **Germany (strong early, already worn down):** won all six attacks, then lost its whole tank force in Ukraine. Now 3 tanks, 4 fighters/bomber; France, Italy, Denmark, Finland hold 1 infantry each.
- **Russia (holding, fun):** retook Ukraine with 14 inf, 3 art, 4 tanks: lost 7 infantry (21cr), killed 7 tanks, 3 inf, 4 art (85cr). Caucasus (VP) has 2 infantry next to German Turkey (3 inf, 2 art, tank).
- **What decided the round:** the Ukraine exchange. Germany's R1 gain was wiped out and its armour is gone before R2; that swing outweighs everything else.
- **Player mistakes (skill):** Germany stacked 7 tanks in Ukraine within reach of nearly every Russian unit. UK left small Mediterranean and North Sea groups where Germany, moving next, could kill them, and sent a lone destroyer at a sub with a transport that could not fight. Japan sailed a transport before loading it.
- **Structural (setup/map):** neutrals are cheap: 3cr plus about 1 infantry for +2 to +3 income a turn; seven fell in R1 (J 3, G 2, A 2). German subs start inside British sea zones. US starts with 1 transport. Turn order lets Germany punish every exposed UK ship. Russia also got 2 free infantry (mass levy) in R1.
- **Flagged unfair or broken:** `odds` showed 78% win / 0% loss for E. Med although the destroyer could be lost for nothing (a forced fall-back counts as a draw). Battles are blocked until `bombardTarget` is set, even unrelated land battles, and `help` does not list it. `plan` in the research phase shows only research. `odds` and `map` with no argument print "undefined"; `moves` with a unit id prints "none of your units there".
- **Fairness note:** Japan ran the bot's full turn on a copy of the save before acting and saw its dice results, so Japan R1 is not strictly blind. Germany's dice ran hot (0 hits taken in four of six battles).
- **Bot-improvement candidates (decision rules):**
  1. Russia: if an enemy stack sits in a territory that most of your land units can reach and the forecast is a near-certain win with a favourable credit trade, attack it with everything in range instead of raiding elsewhere. The bot planned a Manchuria raid and ignored Ukraine.
  2. Germany: before ending an attack, count the units the next enemy can bring against the captured territory; if the stack cannot survive, send fewer high-value units or add infantry as cover. The bot sent tanks and aircraft alone.
  3. US, Japan, Germany: attack an adjacent 2-3 infantry neutral when the win chance is near certain and the fee is repaid within two turns of income. The US bot planned no attacks at all.
  4. UK: do not send capital ships into a zone the next enemy can hit with more air and subs than they can absorb; hunt isolated subs instead of the all-in Baltic attack.
  5. Japan: prefer a neutral worth 2 that lies on the route to a VP (Borneo, towards Indonesia) over exposed 1-income Soviet territories.

## Round 2

- **VP:** Axis 8 / Allies 6 (win at 10). **Income:** Japan 41, UK 27, Germany 36, US 26, Russia 21. Banked: J 45, B 32, G 39, A 26, R 22.
- **Japan (aggressive, ahead of schedule):** won all five attacks: Indonesia (VP), Thailand, Malaya, Burma, and the UK sub. Lost 4 infantry. Fleet and 3 transports sit in the Java Sea, one move from India. Lost Burma (to UK) and Korea (to 1 Russian infantry) afterwards; Philippines, Coastal China and Indochina are empty.
- **US (slow ramp, still no contact):** no attack possible. Bought 3 transports; 6 land units, battleship and carrier are at Grand Banks for a France or Iberia landing in R3, with 6 more units staged in Canada.
- **UK (glue, working):** cleared the North Sea (lost 1 fighter, battleship damaged), retook Burma without loss, stacked India to 13 inf, 2 art, tank, AA. 2 new transports allow a R3 landing in France, Denmark or Norway. East and South Africa are empty.
- **Germany (strong early, now hollow):** destroyed Russia's Ukraine army (73cr) but lost every ground unit sent (65cr), so Ukraine stayed Russian. Took Caucasus (VP). Has 5 fighters and a bomber but only 12 infantry, 5 artillery and 1 tank on the whole board; Poland, Danube, Turkey and Iberia are empty.
- **Russia (holding, but thin):** the Caucasus counter-attack (90% forecast) lost all 7 units. Took Baltic States, Finland and Korea. Moscow has 3 inf, 2 tanks, 2 AA; Ukraine, Volga and Siberia are empty.
- **What decided the round:** two VPs changed hands for the Axis (Indonesia, Caucasus), and both eastern-front armies were destroyed in Ukraine. The Axis needs 2 more VPs; Egypt (4 inf), Moscow and India are the candidates.
- **Player mistakes (skill):** Russia committed Moscow's garrison to Baltic and Finland before the Caucasus result was known (its own admission). Germany left no ground unit to hold Ukraine and stripped Poland, Danube and Turkey. Japan left a lone artillery in Burma and no garrison on Korea or the Philippines. UK ended purchases with 4cr unspent.
- **Dice (neither skill nor setup):** Russia lost a 90% attack; Germany lost 65cr in Ukraine against 43cr forecast.
- **Structural (setup/map):** Axis reached 8 of 10 VP in R2 before the US could affect either front, and the US has no Pacific transport. Neutrals remain cheap: Japan paid 6cr in fees and about 3 infantry for +6 income and a VP. Russia's AA guns cannot move, and German aircraft reach Moscow from Germany.
- **Flagged unfair or broken:** UK paid 10cr for 2 transports while `help` lists 7 each (unverified whether intended). `odds` does not show the chance of winning a battle without capturing (air-only survivors). `plan` truncates long lines. `moves` with a unit id, or with no territory, prints "none of your units there".
- **Bot-improvement candidates (decision rules):**
  1. Japan: when a neutral VP territory worth 4 is reachable by transport at near-certain odds, take it before raiding 1-income islands or Soviet territories. The bot planned New Guinea and the Far East and skipped Indonesia.
  2. Germany: if the enemy's only mobile army is in reach and the forecast is above 90%, attack it rather than adding aircraft to a battle already near certain. Add: keep at least one ground unit alive (stop or retreat) so the territory is captured.
  3. Russia: use idle capital infantry on adjacent 1-infantry territories at 97% or better, but only after the round's main battle has resolved, and never below the garrison needed against enemy units in range.
  4. US: buy transports until lift matches idle land units at home (bot bought a mobile AA gun with about 20 units idle); stage walkers in the territory touching the staging sea zone.
  5. UK: when an enemy transport fleet is within two moves of a VP territory with a facility, buy infantry there rather than tanks.

## Round 3

- **VP:** Axis 7 / Allies 7 (win at 10). **Income:** Japan 45, UK 26, Germany 25, US 31, Russia 24. Banked: J 46, B 34, G 37, A 31, R 24.
- **Japan (aggressive, unchecked):** took empty East Africa with 6 units, plus Burma and Korea, no losses (4 hits to 0 in Burma). Built a facility in Interior China and 3 fighters. Egypt (4 UK infantry, VP) falls in R4 unless reinforced; Burma was lost again to the UK. Coastal China (VP) is empty.
- **US (slow ramp, now arrived):** first contact in R3: took France (VP) with 6 land units, no losses, and holds it with 3 inf, 2 tanks, 1 art. Wave B (6 units) lands in R4, wave C (9 units) waits in Canada. Bought 2 Pacific transports.
- **UK (the glue):** took France first at 97%, which cost Germany 6 units and forced it to spend its air force retaking it; retook Burma. India holds 11 inf, 3 tanks, AA. Egypt cannot be reinforced.
- **Germany (worn down):** income fell from 36 to 25. Retook France for one turn, then lost it to the US; lost 3 fighters, a tank, an artillery and 2 infantry to Russia. Left with 2 fighters and a bomber, 8 units in Berlin, 1 infantry each in Italy, Danube and Denmark. Caucasus (VP) holds 2 fighters and 2 artillery.
- **Russia (holding, fun):** won all three attacks (Volga, Norway, Poland), trading 12cr for 46cr; income 16 to 24. No German land unit can reach Moscow in R4. The 2 tanks in Poland are exposed to Berlin.
- **What decided the round:** France changed hands three times and ended American, and Russia killed 3 fighters on the ground in Poland. Germany's air force, its only remaining offensive arm, is now half gone.
- **Player mistakes (skill):** Germany parked 3 fighters in Poland behind 1 infantry; sent 1 infantry to Finland and won without capturing; lost the Volga tank by misreading movement (capturing ends the move); held France with 2 infantry against a known US landing. UK left East Africa and South Africa empty, which let Japan land beside Egypt unopposed.
- **Structural (setup/map):** Egypt has no facility and no UK lift in reach, so a Japanese landing in East Africa cannot be answered. Japan's income (45) is close to Germany and Russia combined. Germany's rebuilt ground units need about two turns to reach the eastern front. Fixed AA in Moscow makes an air-led assault about 64% at 55cr loss (Germany's own estimate).
- **Flagged unfair or broken:** nothing called unfair. Tool and help gaps: transports cost 5cr but `help` lists 7; `odds` shows 100% with no warning when only aircraft would survive (no capture); `moves` does not say a tank stops on capturing an empty territory; ships next to a coast bombard only if moved "to" the land territory; `help` omits `bombardTarget`, one unload territory per transport, and that an empty carrier cannot sail in attack moves; `odds` with no territory prints "undefined".
- **Fairness note:** Russia declared moves on a copy of the save to read odds; no battles were fought there, so no dice were previewed.
- **Bot-improvement candidates (decision rules):**
  1. UK, Russia: never end attack moves without scoring every reachable enemy territory; attack when the forecast is 70% or better and the credit trade is favourable, and always at 90% or better on a VP territory. The bots planned no attacks and passed up 97% (France), 94-100% (Volga), 89% (Norway) and 73% (Poland).
  2. Any power: aircraft on the ground with fewer than 2 land units as cover are a priority target; conversely, never land aircraft in a territory that enemy land units can reach unless the cover survives the forecast attack. The UK bot wanted both fighters in empty Ukraine.
  3. Germany: size each attack to the defender (2 infantry and 2 fighters against one tank) and use the remaining aircraft on a second battle or on defending a VP. The bot sent all 6 aircraft at one tank.
  4. US: add available fighters to a landing when they can return to a carrier; keep staged troops moving towards the front (the bot walked Canada's troops back and diverted loaded transports to West Africa); no mobile AA while lift is short.
  5. Japan: after a facility purchase, buy fighters (defend at 8, reach the front by air) rather than more transports when existing lift already exceeds the land units waiting.

## Round 4
- **VP:** Axis 6 / Allies 8 (win at 10). **Income:** Japan 50, UK 23, Germany 17, US 41, Russia 21. Banked for R5: J 51, B 24, G 30, A 47, R 21.
- **Japan (aggressive):** took Egypt (VP), the Russian Far East, South Africa and Siberia (Russia retook Siberia). Lost all 5 land units in Burma to a 5-of-6 defence roll, so Burma stayed UK. 7 tanks, 5 fighters and a bomber are massed in Thailand and Interior China against India, with 3 empty transports in the Bay of Bengal.
- **US (slow ramp, now arriving):** took Italy (VP), Danube and Iberia for 1 infantry; income 31 to 41. Wave B is in France, wave C is loaded at Grand Banks, and a 4-unit raid with a carrier is at Hawaii.
- **UK (the glue):** took Denmark without loss, put 4 land units and 2 fighters into the US stack in France, blocked Burma with 1 infantry, and shipped Canada's infantry to India (15 infantry, 4 tanks, AA).
- **Germany (wearing down):** income 17, no aircraft left, 3 tanks in Poland and 13 land units in Berlin. Retook Poland and Ukraine, then lost Ukraine, Italy, Danube, Denmark and Caucasus in the same round.
- **Russia (holding, fun):** won all three attacks in one round each, retook Caucasus (VP), Ukraine and Siberia for 1 infantry; income 15 to 21. Baltic, Volga and Finland are empty.
- **What decided the round:** Germany lost two VPs (Italy, Caucasus) and its last three aircraft in one round, which more than offset Japan's Egypt. The Axis went from 8 VP to 6, and Japan is now the only Axis power able to attack.
- **Player mistakes (skill):** Germany attacked Volga on the tool's 89% (its own estimate with a ground survivor was 32%), lost 2 artillery and a fighter, and left its last fighter and bomber in Caucasus with no land cover. Germany held Italy (VP) with 1 infantry beside a US stack. Japan kept 3 tanks out of Burma; one would probably have captured it. The US misread the transport price (7cr) and left 4cr unspent.
- **Structural (setup/map):** Japan's income (50) is three times Germany's and exceeds the UK and Russia combined. India builds only 5 units a turn against 8 Japanese aircraft and a fleet in reach. Berlin cannot reinforce Italy in one infantry move. Egypt fell with no UK answer, as flagged in R3.
- **Flagged unfair or broken:** nothing called unfair. Tool and help gaps:
  - `odds` counts aircraft-only wins as wins with no warning that they do not capture (Japan at Burma, Germany at Volga).
  - `help` omits `ukShip` and lists transports at 7cr while the UK pays 5cr.
  - `help` does not say that aircraft retreating onto friendly ground count as landed and cannot fly on in support moves.
  - A fighter-and-battleship group move to Denmark failed with "Unit can't reach Denmark", though the same units moved separately were accepted.
  - Loaded transports could not sail to W. Approaches in attack moves once Iberia was captured.
  - `map` with no territory prints "undefined".
- **Fairness note:** Russia again read odds by declaring moves on copies of the save; no battles were fought there.
- **Bot-improvement candidates (decision rules):**
  1. US, Russia: attack every reachable VP territory at 90% or better, and any territory held only by aircraft. The bots passed up Italy and Danube (both 100%) and Caucasus (94%).
  2. Germany: counter-attack exposed enemy armour next to the capital when the trade is favourable (Poland: 2 tanks killed for 2 infantry); buy infantry and artillery, not a tank and mobile AA, when an enemy stack of 10 or more sits next to the capital.
  3. UK: send only the units an attack needs and keep the rest in a defended stack (2 to Denmark, 4 to France; the bot sent all 7 beside Berlin). Put 1 infantry in any empty territory on an enemy tank's path to a VP. Buy infantry where a facility's build cap, not credits, is the limit.
  4. Japan: land by sea when cruisers or a battleship can bombard; include at least one spare land unit in any attack that aircraft would otherwise win alone.
  5. US: buy fighters when a carrier is within reach of the front and lift is the bottleneck.

## Round 5
- **VP:** Axis 6 / Allies 8 (win at 10), unchanged. **Income:** Japan 51, UK 23, Germany 13, US 41, Russia 24. Banked for R6: J 52, B 30, G 21, A 43, R 24.
- **Japan (aggressive):** took Burma and Siberia without loss (the UK retook Burma), and raided Italy from the Red Sea: killed both US tanks but lost its only land unit there, so no capture. 11 tanks and 5 fighters sit in Thailand and Interior China for India in R6; both carriers and 3 cruisers are in the E. Mediterranean. Coastal China and Indonesia (both VP) are empty, and Japan itself holds 3 infantry and 1 fighter.
- **US (slow ramp, now arriving):** retook Danube (1 artillery left holding it), refilled Italy with 2 land units and 2 fighters, landed 6 more units in France, and has 7 loaded at Grand Banks. The Pacific raid (3 infantry, 1 tank, carrier) is at Wake, in reach of Japan and the Philippines.
- **UK (the glue):** retook Burma and killed Germany's last 3 tanks in Poland by sea, each for 4 infantry. India has 15 infantry, 2 tanks, 1 fighter and AA; Burma is a 3-unit blocker. The UK capital holds only an AA gun.
- **Germany (wearing down):** 30 credits on 10 infantry; retook Poland and Danube without loss, then lost both again with all 8 units in them. Income 13, no tanks or aircraft, 15 infantry in Berlin.
- **Russia (holding, fun):** took Poland for 1 infantry at 90%, moved the Moscow stack to Ukraine; income 21 to 24. Caucasus (VP) has 1 infantry and Moscow 2 tanks.
- **What decided the round:** nothing moved on VP. Poland changed hands three times and Danube twice, and Germany ended with neither and 11 units lost (3 tanks, 6 infantry, 2 artillery). Japan's Italy raid was the one chance to move VP and failed for want of a second land unit.
- **Player mistakes (skill):** Japan sent 1 land unit to an Italy held by 2 tanks, the same aircraft-only-win error as Burma in R4. Germany put 3 infantry and 1 artillery into each of Poland and Danube where Allied stacks could reach them, and lost both groups. The UK left its capital with no land units; Japan left two VPs empty with a US raid at Wake.
- **Structural (setup/map):** Germany began the turn on 13 income against Japan's 51 and the US's 41 and can only defend. India's 5-unit build cap faces 50+ Japanese income; the UK puts a full attack at about 50/50. Holding Egypt lets Japan's fleet raid Italy and still return for India.
- **Flagged unfair or broken:** nothing called unfair; Germany called its position lopsided. Tool gaps:
  - `odds` counts an aircraft-only win as a win with no warning that it does not capture (third report).
  - `odds` forecasts ran low: the UK lost 12cr twice against 8 and 4 expected, the US 11cr against 6, all at "100%".
  - `odds` with no territory prints "undefined: attacker wins 0%" instead of an error (UK, Russia).
  - Naming aboard cargo in the same move as its transport fails with "troops can't board there"; moving only the transport works.
  - `help` still omits `ukShip`.
- **Bot-improvement candidates (decision rules):**
  1. Japan: size each attack to the defender and spend the surplus on other battles (the bot sent 6 aircraft and 4 tanks at 1 infantry in Burma and attacked nowhere else); never commit fewer than 2 land units to a VP capture.
  2. UK: when a facility's build cap is the limit and an enemy stack is adjacent, fill the cap with infantry plus one fighter, not tanks and artillery; land fighters in the largest friendly stack, not behind 2 infantry.
  3. Germany: with an enemy stack of 8 or more beside the capital, buy infantry only and skip research; still attack adjacent territories at 95% or better when the attackers are cheap (the bot planned no attacks).
  4. US: buy to fill the transports already at the home port, plus fighters for a carrier in reach; send an idle fleet with loaded transports towards thinly held enemy VPs, not back home.
  5. Russia: spend every credit, and move the capital stack forward to the front territory once no enemy land unit can reach the capital.

## Round 6
- **VP:** Axis 6 / Allies 8 (win at 10); mid-round it was 7-7 after India fell. **Income:** Japan 50, UK 19, Germany 11, US 47, Russia 25. Banked for R7: J 73, B 20, G 15, A 50, R 25.
- **Japan (aggressive):** took India by sea in 3 rounds (6 tanks, 3 infantry, 8 fighters, a bomber, 4 bombard shots; tool 88%), killing 15 infantry, 2 tanks and a fighter for 3 tanks, 3 infantry and 3 fighters, and looting 15 credits. Retook Burma without loss. Then lost Indonesia (VP), the Philippines and Siberia undefended. Fleet with 4 empty transports is in the Arabian Sea for Italy in R7; 73 credits banked.
- **US (slow ramp, now leading):** took Indonesia and the Philippines unopposed, retook Danube, sank a submarine, bought 4 fighters. 10 land units and 2 fighters in France, 4 land units and 2 fighters in Italy, a battleship and transport off Egypt, a carrier group in the Celebes Sea for Coastal China. Income 47.
- **UK (the glue, broken):** lost India and its whole bank, so 15 credits bought 5 infantry at home. Walked into empty Turkey (+2, blocks the Caucasus route). Income 19; fleet in the North Sea to load for Berlin.
- **Germany (worn down):** 7 infantry into Berlin (19 infantry + AA). Took Danube at 99% and lost it again the same round. Income 11, no tanks or aircraft.
- **Russia (holding, fun):** retook Siberia with 5 infantry, no loss; bought 2 fighters; massed 7 infantry, 3 artillery and 3 tanks in Poland beside Berlin. Income 25.
- **What decided the round:** Japan won the biggest battle of the game and still ended a VP down, because Indonesia sat empty for a second round with a US raid two zones away. Net: India for Indonesia, plus 3 Japanese fighters and 6 land units lost.
- **Player mistakes (skill):** Japan left Indonesia empty (flagged in R5) while landing 5 new infantry in Japan; one would have held it against an unsupported landing. Japan tried to load a tank and an artillery on one transport (illegal). Germany put 2 infantry in Danube inside reach of 4 US fighters and lost them. The UK left Italy to US units alone.
- **Structural (setup/map):** India's build cap of 5 cannot match 50+ Japanese income, and capital-style looting took the whole UK bank. Germany on 11 income against the US's 47 can only sit in Berlin. Units that walk to a port cannot board the same turn, which slows the US.
- **Flagged unfair or broken:** the UK called India's fall unfair in effect (cap of 5 a turn); Germany and Russia called Germany's position lopsided. Tool gaps:
  - An empty transport moved in attack moves blocks `endPhase` until it lands troops, and the error says to undo, which the tool lacks: a possible soft lock (Japan).
  - `odds` works only after an attack is declared, and declarations cannot be undone (Japan, Germany, Russia).
  - `map`, `moves` and `odds` with no territory id print "undefined"; `help` still omits `ukShip` (fourth report).
  - `map` on a sea zone does not list zones within two moves, so reachable empty VPs are missed (US).
- **Bot-improvement candidates (decision rules):**
  1. UK, all: move 1 infantry into any empty enemy territory that is adjacent and unreachable by an enemy counter-stack (the bot missed free Turkey).
  2. Germany: with an enemy stack beside the capital, spend every credit on infantry (7 against the bot's tank and artillery).
  3. US: buy fighters when transports at home already have cargo waiting (the bot wanted 3 more transports); size sub hunts to 1 destroyer plus aircraft.
  4. Russia: buy units that can reach the target next turn (fighters reach Berlin in R7, new tanks in R8); mass beside the enemy capital when an ally's stack is on its other side, not disperse.
  5. Japan: after an attack, keep aircraft and carriers within range of the next VP target, and garrison every VP within two sea zones of an enemy transport.

## Round 7
- **VP:** Axis 7 / Allies 7 (win at 10); 8-6 Axis after Japan's turn, until the UK retook Italy. **Income:** Japan 54, UK 23, Germany 11, US 39, Russia 25. Banked for R8: J 54, B 25, G 11, A 43, R 25.
- **Japan (aggressive):** four attacks in one turn. Took Italy by sea (2 infantry, 2 artillery, 2 fighters killed for 1 tank), retook Indonesia free, sank the whole US Celebes carrier group (carrier, cruiser, destroyer, 2 fighters, 2 transports) for 3 destroyers and a submarine, and lost Siberia at 96% odds in mutual destruction. Bought 5 transports, 7 land units and a facility in Egypt.
- **US (slow ramp, stalled):** no attack. Lost its Pacific fleet, Indonesia and its Italy garrison before moving. Bought a facility in France, 2 fighters and 5 infantry; 15 land units and 4 fighters in France, 4 fighters in Norway. Income fell from 47 to 39.
- **UK (the glue):** retook Italy at 100% (4 infantry, 1 artillery, 2 fighters against 2 tanks) for 1 infantry, and left 3 infantry and 1 artillery there. 5 infantry shipped to France. Income 23.
- **Germany (worn down):** 5 more infantry; Berlin holds 24 infantry + AA. No attacks, income 11.
- **Russia (holding, fun):** no attack; 2 fighters and 2 infantry bought, 2 fighters to Poland, Siberia re-occupied beside Manchuria (1 infantry). Income 25.
- **What decided the round:** Japan's four-way strike turned 6-8 into 8-6, and the UK's cheap Italy recapture levelled it at 7-7. All three Allies passed on Berlin, each waiting for the others to go first.
- **Player mistakes (skill):** Japan loaded one transport from two shores, so its tank and infantry missed Italy and the VP was held by 2 tanks only. The US left a carrier group in reach of the Japanese fleet and Italy with 4 land units. Manchuria (5 income) has 1 infantry beside 2 Russian units. No Ally ran a joint Berlin plan: 13 Russian and 20 US/UK land units sat beside 24 infantry.
- **Structural (setup/map):** Germany on 11 income can only stack Berlin, a static standoff that needs two or three Allied powers attacking in sequence. A VP taken by an Axis ally reverts to Germany, so Japan pays for Italy and Germany gets the income. Italy changes hands every round for 1 or 2 units. Eastern US fighters reach Norway but not France.
- **Flagged unfair or broken:** Germany, the US and Russia all called Germany's position lopsided or a stalemate. Tool gaps:
  - `moves` and `help` do not warn that loading from a second shore costs a sea move (Japan).
  - A loaded transport in attack moves blocks `endPhase` until it lands, and the error suggests an undo the tool lacks (Japan, second report).
  - `odds` needs a declared attack, so Germany, the US and Russia all did hand maths (third round reported).
  - `deploy` ignores a count and places one unit; `state` shows a damaged tank that `map` does not; `help` omits `ukShip` (fifth report) and lists transports at 7 when the UK pays 5.
  - `moves` with a unit id says "none of your units there" instead of asking for a region id (US).
- **Bot-improvement candidates (decision rules):**
  1. Japan: after sizing the planned attacks, send surplus units to every enemy VP that is empty or held by 4 or fewer units in transport range (the bot skipped Italy and Indonesia and sent all 4 carrier fighters to one sea battle).
  2. UK: do not buy transports while 3 sit empty at home; buy cargo. When retaking a VP inside reach of an enemy fleet, add adjacent ground units so 3 or more stay as garrison.
  3. Germany: with enemy stacks on two sides of the capital, buy infantry only (5 for 15 against the bot's tank and artillery).
  4. US: once a continental VP with a build slot is held, buy a facility there instead of tanks and transports; land loaded transports at the front the turn they arrive.
  5. Russia: buy units that reach the enemy capital next turn (fighters, not tanks); keep the forward stack adjacent to the capital when an ally's stack is on its other side (the bot retreated to the Baltic States).

## Round 8
- **VP 7-7.** Income: Japan 58 (58 banked), UK 21 (22), Germany 11 (13), US 37 (42), Russia 25 (25). No territory changed sides except Turkey and the Philippines (both to Japan).
- **Tracking:** Japan aggressive but sloppy: took Turkey and the Philippines, failed at the Caucasus, now has 5 tanks in Egypt and 2 in Turkey. US slow ramp finally landed: a 23-unit strike on Berlin from France and Norway. UK the glue: garrisoned France and Italy so the US could attack, but lost its Turkey force. Germany worn to 1 infantry + AA in Berlin on 11 income. Russia holding no longer: it spent its whole Poland stack and 4 fighters (about 100 cr) on Berlin and has 5 infantry in Moscow.
- **What decided the round:** Berlin survived two attacks by one infantry. US one round (27 -> 19, 8 kills against about 11.5 expected), then Russia at 47% declared odds lost everything with 1 defender left. The UK moves before Germany in R9 with 3 infantry + 2 artillery in France, so Berlin should fall unless Japan intervenes.
- **Player mistakes (skill):**
  - Japan sent 1 land unit to the Caucasus (second time at a VP) and lost a 10 cr fighter by grouping its landing with units that could not move.
  - Russia committed on a hand estimate of 82% (assumed weaker AA), saw 47% only after declaring, and pressed on at 45% instead of retreating.
  - UK lost 4 land units and a fighter at Turkey on a 97% attack (0 hits in round 2): dice, not a mistake.
- **Structural:** Germany is a static Berlin stack on 11 income for the fourth round running; nothing it can buy stops a US + Russia sequence, and it passed on empty Danube (+4) to keep one more defender. Japan at 58 income against 11 means the Axis rests on one power.
- **Flagged as unfair or broken:**
  - `odds` needs a declared, irreversible attack (fourth round reported; UK, Germany, US and Russia all hand-simulated). It shows 100% when losing the lone land unit means no capture, labels Berlin "undefined", and cannot estimate a one-round attack with retreat or an ally's follow-up.
  - Fixed AA hits each attacking aircraft on 4 or less (5 of 12 fighters shot down at Berlin) and is not in `help`; `help` also omits `lossOrder`, worth about 8 points of odds.
  - Retreating an all-aircraft force gives no landing choice (auto-landed in India, both carriers left empty); `endPhase` does not warn before an aircraft is lost; bombarding cruisers in the Black Sea cannot leave; a rejected grouped order drops the valid moves in it.
- **Bot-improvement candidates (decision rules):**
  1. US/Russia: when an ally moves next and can reach the same capital, attack for one round and retreat if the combined two-attack odds are above 90%, even when the solo odds are under 10% (the bot never makes this attack).
  2. Russia: attack the enemy capital over a side target (the bot chose Turkey) when an ally has just cut its stack and another ally moves before the defender rebuilds; set tanks first in loss order when artillery pairs with infantry.
  3. UK: with 3 empty transports, buy cargo, not transports; refill a VP emptied by an attack in the same turn.
  4. US: with 7 transports, buy units that reach the target next turn from the forward base (fighters, artillery in France), not more transports or AA.
  5. Japan: spend on reaching VPs (Caucasus, Moscow) before 1-income targets (the bot sent 3 tanks at Australia's single infantry); never attack a VP with one land unit.

## Round 9
- **VP 7-7** (8-6 after Japan's turn, back to 7-7 when Berlin fell). Income: Japan 58 (62 banked), UK 42 (49), Germany 0 (7, capital lost), US 33 (39), Russia 18 (18).
- **Tracking:** Japan aggressive and overextended: took the Caucasus, Ukraine and Siberia, then lost its whole Black Sea fleet and the 4 Ukraine tanks. US slow ramp now pays: 10 fighters sank the fleet, and France holds 17 land units with 5 empty transports in the W. Mediterranean. UK the glue and now the second economy: took Berlin, Poland, Danube and Turkey, income 21 -> 42. Germany is out: no territory, no units, turn skipped. Russia holding and fun: 26 cr of infantry, then a 99% counterattack.
- **What decided the round:** Japan left Berlin at 1 infantry + AA and parked 2 carriers, 2 cruisers and 5 transports in the Black Sea under 3 fighters. The UK took Berlin for 1 infantry; the US traded 8 fighters (80 cr) for the fleet and its 3 fighters; Russia killed 4 tanks (32 cr) for 1 infantry. Japan keeps the Caucasus VP but lost its sea lift to Italy and its Moscow strike force.
- **Player mistakes (skill):**
  - Japan put 4 tanks in Ukraine with no infantry next to Russia's 9 infantry, and left a fleet inside reach of 8 fighters in France with thin air cover.
  - Japan sent 1 tank through Danube and Poland: it gave Germany 8 income for part of a round, then died, and the territories went to the UK.
  - UK emptied Australia (2 income, 3 Japanese infantry already loaded in the Celebes Sea); Danube and Turkey are held by 1 infantry each.
- **Structural:**
  - Turn order J, B, G, A, R gives Germany no turn between Russia's R8 attack and the UK's R9 attack, so a capital cut to 1 unit cannot rebuild.
  - A power with no capital and no units has no turn and nothing to do for the rest of the game; only an ally's liberation brings it back.
  - The Axis is one power: Japan 58 income against Allies 93 combined. Japan's capital sits on 1 infantry + AA, but no Ally has a Pacific fleet.
- **Flagged as unfair or broken:**
  - With two landings in reach, ships block every fight (even Siberia's) until `bombardTarget` is sent, and `help` omits it (Japan).
  - An empty carrier cannot move in attack moves to give a fighter a landing spot, with no warning (UK).
  - `odds` needs a declared attack (fifth round reported); `odds` and `map` without a region id print "undefined" results instead of a usage error; `deploy` places one unit at a time.
  - The bot plan shows purchases only, not attacks (UK).
- **Bot-improvement candidates (decision rules):**
  1. Russia: attack any adjacent enemy stack with no infantry when odds are 90% or more and the kill is worth more than 3x the expected loss (the bot planned no attack; the player killed 32 cr for 3).
  2. US: when an enemy fleet is in fighter range and its air cover is under a third of your fighters, strike it with all fighters (the bot sent the French army toward Moscow and empty transports to the Arctic).
  3. Japan: use idle tanks at a facility for the nearest VP or the enemy capital's neighbours (the bot left Egypt's 5 tanks idle and raided France with a bomber), but never leave tanks without infantry next to a larger enemy stack.
  4. UK/US: with empty transports at home, buy cargo to fill them, not more transports or AA (third round the bot got this wrong).
  5. UK: when an enemy tank stack is 2 moves from a VP, put 1 infantry in each empty territory on the path.

## Round 10
- **VP 7-7** all round. Income at end of round: Japan 58 (36 banked), UK 42 (43), Germany 0 (7, capital lost, turn skipped), US 33 (37), Russia 18 (54).
- **Tracking:** Japan aggressive and still overextended: took Ukraine and Urals, lost both in the same round with 4 tanks, 3 transports and 35 cr of bank. US slow ramp is now the Allied strike arm: 5 tanks + 2 fighters cleared Ukraine, 8 fighters and 7 empty transports sit in France/Italy/W. Mediterranean. UK the glue: 4 fighters + 3 infantry built in Berlin, 6 units ferried to Poland, Turkey aimed at the Caucasus. Germany out, no turn. Russia holding and fun: retook Urals for no loss and holds the largest bank of any Ally.
- **What decided the round:** move order. UK, US and Russia all move between two Japanese turns, so each Japanese gain was answered before Japan could reinforce it: UK sank the Black Sea transports, US killed the Ukraine tanks (35 cr for 32), Russia retook Urals and looted 35. Japan's Moscow threat is down to 4 fighters + 1 bomber in a Caucasus with no ground units.
- **Player mistakes (skill):**
  - Japan repeated the round 9 error: 4 tanks + 1 infantry in Ukraine inside reach of the US France stack, and 3 empty transports unescorted in the Black Sea.
  - Japan took Urals with 71 cr banked and left 1 infantry + 1 artillery to hold it next to 6 Moscow infantry: the 9 cr it looted cost 35.
  - Japan left the Caucasus VP with aircraft only; neither the UK (Turkey, 4 infantry) nor Russia attacked it this round, a missed 8-6 for the Allies.
  - UK holds its capital with 1 AA gun. Safe only while Japan has no Atlantic lift.
- **Structural:**
  - Loot scales with the victim's bank, not the territory: a 3-income facility held by 2 units moved 35 cr, nearly twice Russia's income. It arrives after purchase, so it sits exposed for a full round.
  - Transports can sail out, load, sail back and unload in one support phase (UK moved 6 units UK to Poland), so an island capital reinforces the front with no delay.
  - One Axis power at 58 income against 93 Allied; three Allied turns answer every Japanese move. Germany still has no way back in.
- **Flagged as unfair or broken:**
  - Loot swing and timing (Russia); facilities captured this turn cannot take deployments (Russia).
  - `moves` lists nothing outside move phases, so attacks cannot be checked before buying (Japan); `odds` still needs a declared attack (sixth round reported, US).
  - `help` omits `lossOrder` and that transports are lost last at sea (US); grouped transport loading fails unless the split is 1 heavy + 1 infantry per ship (Japan); `moves` without a region prints "none of your units there" (UK).
- **Bot-improvement candidates (decision rules):**
  1. Russia: when retaking a territory an enemy stack can counterattack, attack with the minimum force that wins at 95% or more, then move the rest in as support, and land aircraft in the capital (the bot sent all 6 Moscow infantry and split 1 infantry to Ukraine and the fighter to Volga).
  2. UK: buy the unit that can reach an enemy VP next turn from the forward factory (fighters from Berlin reach the Caucasus); buy AA only when enemy aircraft can reach the stack (the bot wanted 4 tanks + 2 AA).
  3. US: with 7 empty transports, buy no transports or AA (fourth round the bot got this wrong); skip a landing when the escort cannot reach the sea zone, since transports are lost last.
  4. Japan: before buying, count enemy bank + units that move before your next turn; do not take a lootable territory you cannot hold with a bank above about 30 cr. Buy blockers for a VP facility under transport threat (the bot bought a battleship but no block at Egypt).

## Round 11
- **VP Axis 5 / Allies 9** at round end (7-7 at the start; win at 10). Income: Japan 58 (31 banked), UK 42 (41), Germany 0 (7, capital lost, no turn), US 32 (68), Russia 20 (20).
- **Tracking:** Japan aggressive and now collapsing in the west: lost Egypt (VP, 48 cr of units, 30 cr loot) and gave up the Caucasus VP, while taking Australia and Hawaii for +3 income. US slow ramp has become the decisive arm: 6 transports put 12 ground units + 4 fighters into Egypt. UK the glue: walked 1 infantry into the Caucasus, cleared Iran, massed Turkey and Ukraine. Germany out. Russia holding and fun: 5 tanks bought, Urals at 5 infantry + 3 tanks, no attack needed.
- **What decided the round:** Japan chose to save 53 cr of aircraft over the Caucasus VP, and its Egypt stack (5 infantry, artillery, tank, 2 fighters) was too small for a 7-transport US landing. Two VPs changed hands in one Allied sequence, again between two Japanese turns. India (1 infantry + 2 artillery) is the 10th VP and is in reach through empty Iran.
- **Player mistakes (skill):**
  - Japan set no loss order at Urals: all ground units died first, so a won battle captured nothing (10 cr of kills short of a facility and loot).
  - UK did the same at Iran: 3 infantry dead, 5 fighters left, Iran cleared but unowned.
  - Japan left the Caucasus VP empty next to 4 UK infantry, and split one transport between two landings (1 infantry stuck aboard).
  - Japan sent 4 India infantry to Egypt, so it lost them and left India with 3 units.
  - US holds Egypt with 6 artillery and no infantry or air, next to Japan's Red Sea fleet and 2 transports.
- **Structural:**
  - Default loss order removes every ground unit before aircraft, so air-heavy attacks win and fail to capture. Two players hit it this round.
  - Loot again: 30 cr moved on a 2-income territory, and it arrives after purchase.
  - Move order still lets three Allied powers answer each Japanese turn; 94 Allied income against 58.
  - A power with no capital and no units has no turns left (Germany since round 9).
- **Flagged as unfair or broken:**
  - `help` omits `lossOrder`, and loss orders lock once any combat starts (Japan, UK). `odds` reports 100% win without the chance that no ground unit survives (UK).
  - Neutral reinforcement appears only after the attack is declared (UK). `moves` hid Kazakhstan at 0 credits with no reason given (Russia).
  - Aircraft can hold a territory with no ground unit (Russia); fighters cannot land in a territory captured this turn (US). Germany's agent is launched for empty turns (Germany).
- **Bot-improvement candidates (decision rules):**
  1. US: with 6+ loaded-capable transports in range of an enemy VP facility, land everything on it when odds are 90% or more; buy tanks at the forward factory, never transports or AA (fifth round the bot wanted transports + AA).
  2. UK: when an enemy VP is empty of ground units and you have infantry adjacent, walk 1 infantry in before any other attack. Buy only units that reach the next VP in 2 turns when no enemy threatens the factory (bot wanted 2 AA).
  3. Japan: defend a VP facility under transport threat with at least the enemy's liftable unit count, or abandon it and keep the bank under 30 cr; never move the defenders of one VP to another that will still fall.
  4. All: before an attack with aircraft, set the loss order so at least 1 ground unit dies last when capture is the goal.

## Round 12
- **VP Axis 4 / Allies 10** at round end (5-9 at the start; win at 10). Income: Japan 53 (31 banked), UK 44 (47), Germany 0 (7, capital lost, no turn), US 33 (38), Russia 25 (55). Game over: Allies win.
- **Tracking:** Japan aggressive to the end: took empty New Zealand and Canada and stacked India (15 units), but left Interior China, a VP facility, on 3 infantry. US slow ramp finished as the set-up arm: paid 3 cr and 3 fighters to open Kazakhstan, retook Canada and East Africa. UK the glue: 5 fighters sank the Red Sea battleship and cruiser (32 cr, no loss), took Iran, massed Turkey and the Caucasus. Germany out (no turn since round 9). Russia holding, then the winning blow: 3 tanks + 2 fighters took Interior China.
- **What decided the round:** Japan defended the VP the Allies were massing against (India) and not the one two tank moves from Urals. The US opened the neutral in between and Russia, moving last, captured the 10th VP with no Japanese reply possible.
- **Player mistakes (skill):**
  - Japan put 3 of 7 new infantry in Interior China and spent a tank + infantry on Canada, which 8 US infantry retook at no loss; Urals had held 3 tanks since round 11.
  - Japan left the battleship and cruiser in the Red Sea in reach of 5 UK fighters, with no air cover.
  - Russia set fighters to die first and lost both (20 cr) in a 100% battle; one tank surviving was enough to capture.
  - US skipped India without running `odds`; it did not matter this time.
- **Structural:**
  - A neutral can be opened by one ally and used by the next in the same round, so a VP behind a neutral buffer is not protected. Japan gets no turn in between.
  - Russia moves last: a 10th VP it takes ends the game at once. Three Allied powers (102 income) act between Japanese turns (53).
  - Loot again: 30 cr for a 4-income territory.
  - Germany's agent is still launched each round for a power with no turn.
- **Flagged as unfair or broken:**
  - `odds` with no region and one battle declared prints "undefined: attacker wins 0%" (UK). `help` omits `ukShip`, `lossOrder`, and that `map` and `moves` need a region id (UK, US).
  - Walking into empty neutral Iran cost no 3 cr fee, while Kazakhstan did (UK, US): check whether a cleared neutral should still charge. The neutral fee must be saved at purchase (US).
  - No in-game way to signal an ally about a set-up (US). Russia saw the bot's purchase and support plans but not its attack plan.
- **Bot-improvement candidates (decision rules):**
  1. US/UK: if a neutral is the only gap between an ally's tanks and an enemy VP, and that ally moves before the enemy, take the neutral this turn (the bot planned only Canada and East Africa).
  2. Japan: each turn, for every VP count enemy units that can reach it before your next turn, including through neutrals an enemy can open; garrison to beat that force before any expansion (the bot wanted a Brazil landing and to ship India's artillery out).
  3. Russia: buy units that reach the front within 2 turns (fighter, tank), not artillery and mobile AA, when no enemy can reach Moscow.
  4. UK/US: at 9 VP, buy no transports or AA; buy fighters and tanks that reach the nearest enemy VP (sixth round the bot wanted transports + AA).

## Result
- **Winner: Allies, 10 VP to 4, at the end of round 12 of 16** (VP threshold reached when Russia captured Interior China).
- Germany was strong early, then lost Berlin and had no turns from round 9; the UK held the centre and took over Germany's income.
- Japan carried the Axis alone, reaching 7-7 by round 10 with gains in Egypt, the Caucasus and the Pacific on up to 61 income.
- Round 11 turned it: a 7-transport US landing retook Egypt and the UK walked into the empty Caucasus, two VPs in one Allied sequence.
- Round 12: UK fighters sank the Red Sea fleet, the US opened neutral Kazakhstan, and 3 Russian tanks from Urals took Interior China from 3 infantry.
- The pattern throughout: three Allied powers act between Japanese turns, and loot of about 30 cr per capture kept funding the side that was already ahead.
