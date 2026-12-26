# Observer log: seed 808, setup P4-S+M (Moscow +2, Urals +2, Siberia +3, Egypt +1 infantry), frozen bot rc1 2086bb0

## Round 1
- **VP:** Axis 6, Allies 7 (win at 10). **Income:** Japan 34, UK 29, Germany 29, US 23, Russia 21. Axis 63, Allies 73.
- **Japan (aggressive: yes).** Took Interior China (VP), Russian Far East and the Philippines; income 27 to 34. Has 5 transports and the fleet massed for Indonesia (VP). Manchuria is thin.
- **US (slow ramp: yes).** Took Mexico (+2), bought 2 transports, moved 7 land units to Canada. No pressure on the Axis yet.
- **UK (the glue: partly).** Won all five attacks, stripped Germany's surface fleet and only transport, took Levant, stacked 9 units in Burma. Then lost its whole North Sea fleet.
- **Germany (strong early: mixed).** Sank about 60 credits of UK ships for 1 fighter, but took and lost Ukraine and lost Norway and Finland. Income 34 to 29. Its 11 tanks are intact.
- **Russia (holding, fun: yes).** Won four attacks, income 15 to 21, 17 units in Moscow, Ukraine retaken and held by 6 units. Also got 2 free infantry from the mass levy.
- **What decided the round:** turn order. The UK moved before Germany and removed its navy; Germany then removed the UK's Atlantic fleet. No Axis or UK transports are left in Europe, and Russia gained 3 territories unopposed.
- **Skill effects (player mistakes):**
  - UK left a damaged battleship, carrier and 2 new transports in the North Sea in range of 3 submarines and 3 aircraft (99% for Germany). The player named the risk and accepted it.
  - US lost the Brazil capture by not setting a loss order; Japan under-manned Borneo and all 3 bombarding cruisers missed. Both ended in mutual destruction.
  - Germany's Ukraine attack held for one turn only: 7 units lost for 5 Russian units.
- **Structural effects (setup or map):**
  - Germany loses its Baltic, North Sea and Mediterranean ships before its first turn. With no transport it cannot retake Norway or Finland except through Moscow, so both are near-free Russian income (flagged by Russia and Germany).
  - Attacking a neutral reinforces its walkable neighbours: Interior China added 1 infantry each to Indochina and Thailand, pushing Japan to sea routes.
  - No Panama sea link, so US Pacific ships cannot reach the Atlantic (flagged by US).
  - The P4-S+M infantry mattered: Moscow sent 11 units at Ukraine and still holds 17; Siberia fell back to the Urals intact.
- **Flagged as unfair or broken:**
  - A mutual-destruction landing on a neutral costs 3 credits and leaves it empty for anyone (Borneo, Brazil). Japan called it harsh.
  - `odds` counts a win when no land unit survives to capture (98% Brazil, 96% Borneo); the default loss order kills land units before aircraft.
  - Help text lists UK transports at 7, actual cost 5. A transport plus destroyer move was refused ("nothing can hurt the enemy") though the bot's plan listed it. `map` and `odds` with no region print "undefined"; `moves` with unit ids answers "none of your units there".
- **Bot-improvement candidates (player beat the bot's plan):**
  - Germany: if an enemy fleet in range holds a damaged capital ship or unescorted transports and odds are 90% or more, hit it before committing aircraft to a land battle. The bot ignored the fleet.
  - Germany: keep tanks out of a territory where the enemy's full counterattack wins more than 60%; take it with infantry and artillery. The bot sent 7 tanks into Ukraine.
  - Russia: attack any adjacent enemy territory with 2 or fewer defenders that the enemy cannot reinforce by land or sea. The bot ignored Norway and Finland.
  - US: attack an adjacent neutral when land units outnumber it 3 to 1 and its income repays the 3 credits within the game. The bot left Mexico alone.
  - Unproven: UK holding Burma forward with 9 units where the bot pulls back to India; judge after Japan's round 2.

## Round 2
- **VP:** Axis 7, Allies 7 (win at 10). **Income:** Japan 42, UK 30, Germany 34, US 26, Russia 15. Axis 76, Allies 71 (the Axis now leads; it trailed 63 to 73).
- **Japan (aggressive: yes).** Four captures for 1 infantry: Indonesia (VP), Malaya, Borneo, Siberia. Income 34 to 42, a factory in Coastal China, 6 transports, fleet in the Java Sea facing India.
- **US (slow ramp: yes).** Took empty Brazil (+3), bought 3 transports (6 in the Atlantic), 31 credits banked. Carrier group at Grand Banks, 7 land units in Canada for a round 3 France landing (France holds 2 infantry).
- **UK (the glue: partly).** Took Congo and Maghreb (+2), bought 2 fighters, pulled Burma back to India (16 units). No transports at home, so 11 land units in the UK sit idle.
- **Germany (strong early: yes).** Won all four attacks for 3 infantry. Retook Ukraine with 23 units (5 infantry, 7 artillery, 11 tanks), took Turkey and the Baltic States, sank Russia's submarine. Income 29 to 34.
- **Russia (holding: yes; fun: no this round).** Income 21 to 15. Bought 7 infantry, made no attacks, pulled back to Moscow (37 units). The player called it a forced turtle with no real choices.
- **What decided the round:** Germany's single tank stack in Ukraine and Japan's near-free sweep of the southern Pacific. Both Axis powers gained income while Russia lost 6.
- **Skill effects (player mistakes):**
  - Russia's round 1 Ukraine garrison (6 units) was left in reach of 24 and died for 1 German infantry.
  - UK's round 1 fleet loss is still costing it: no transports, so its home army cannot move.
  - Japan left its bomber alone in Coastal China; US left France untouched for another round. Both minor.
- **Structural effects (setup or map):**
  - Germany reaches Moscow's border with 11 tanks and 7 artillery in round 2; Russia earns 15 and can place only 5 units a turn in Moscow. Russia's own rough simulation gives Germany about 50% on Moscow (unverified; ignores AA).
  - UK Pacific territories hold 1 infantry each with no navy nearby, and Indonesia's 3 infantry died to bombardment before firing. Japan's expansion is close to unopposed.
  - Every UK shipyard sea zone is in reach of the 3 German submarines, so rebuilding transports is unsafe.
  - The P4-S+M infantry: Moscow's extra 2 are part of the 37; Siberia's extra 3 had already withdrawn, so Siberia fell to 4 units. Egypt holds 1 infantry with Germany in Turkey.
- **Flagged as unfair or broken:**
  - Turkey may be too cheap (Germany): 3 credits and 2 infantry open the Caucasus, Levant and Egypt.
  - A neutral emptied by mutual destruction is free to the next arrival (Borneo to Japan, Brazil to the US), with no 3-credit fee.
  - A transport that unloads without moving is locked for the turn (US). The bot's plan routes ships Caribbean to Gulf of Panama, a sea link `map` does not show.
  - Tool: help omits `bombardTarget`; `state` hides an empty neutral; `map` with no region prints "undefined".
- **Bot-improvement candidates (player beat the bot's plan):**
  - Japan: prefer a VP neutral in landing range over non-VP ones when bombardment plus landing odds are 80% or more. The bot skipped Indonesia for Australia and Thailand.
  - UK: attack an adjacent neutral with idle land units when odds are 60% or more and no enemy can reach those units next turn. The bot planned no attacks.
  - Germany: merge all tanks into one stack that survives the enemy capital's full counterattack, not a partial group; and take any adjacent territory with 1 defender at no expected loss (Baltic States). Also garrison each emptied home territory with 1 infantry.
  - Russia: do not send units forward when the enemy stack next to the capital has 40% or more to take it. The bot sent 2 tanks alone into the Baltic.
  - Round 1 "unproven" item settled for the bot: the UK left Burma for India, as the bot wanted.

## Round 3

- **VP:** Axis 7 / Allies 7 (Axis touched 8 on Caucasus; the US took France back to 7). **Income:** Japan 44, UK 28, Germany 28, US 31, Russia 19. (UK's reported 33 and Germany's 36 predate Germany retaking Danube and the US and Russian captures.)
- **Tracking:**
  - Japan: aggressive but overreached. Killed India's 16-unit stack and still did not take it; now has no aircraft at all. Biggest economy, 45 banked.
  - US: the ramp arrived. France taken, 6 more units at the Azores, 2 at Grand Banks, Pacific fleet moving to the Atlantic. Pacific side is 1 infantry each.
  - UK: glue with little to glue. 2 fighters to Moscow, a Danube raid that lasted one turn, 54 banked, 11 land units still stuck at home with no transports.
  - Germany: wearing down. Income 28, lost France, Ukraine, Baltic and all 3 submarines; main stack now in Caucasus and Turkey aiming at Egypt, not Moscow.
  - Russia: holding and enjoying it. 3 wins from 3, income 13 to 19, Moscow at 17 infantry, 6 tanks, 2 artillery plus 2 UK fighters.
- **What decided the round:** the US fleet sank 3 submarines at 60% odds with no loss, which opened France and cancelled Germany's Caucasus VP. Germany gave up on Moscow (own estimate 9%) and turned south.
- **Skill effects (player mistakes):**
  - Japan lost its last 2 fighters (20 credits) by landing them in newly captured Burma with `endPhase` batched in the same command. Discount this for balance. It also committed aircraft to India before checking transport reach, so 1 tank and 1 infantry went to Indochina and no land unit survived to take the VP.
- **Structural effects (setup or map):**
  - Turn order: the US and Russia move after Germany and before the round-end VP check, so the Allies can break an Axis 10 every round (flagged by both the US and Russia).
  - P4-S+M infantry did its job: Russia's turtle makes a frontal Moscow attack hopeless by round 3. Egypt's +1 leaves only 2 infantry against 7 tanks, a fighter and a bomber in Turkey. India's 16 units died to one landing with 4 bombardment shots.
- **Flagged as unfair or broken:**
  - Big stacks favour the attacker heavily (Russia, Germany); tank 2-hit damage lands on one tank at a time, so tank stacks are weaker than they look.
  - Clearing a territory with only aircraft left does not capture it; `odds` gives a win chance but not whether a land unit survives to capture. Boarding from two territories costs a transport a sea move (not in help). Submarines do not dive automatically in the tool.
  - Tool: `map` omits the Suez and Panama links that `moves` allows; `map` with no region still prints "undefined"; `plan` and `moves` are empty in the research phase.
- **Bot-improvement candidates (player beat the bot's plan):**
  - US: never send aircraft into a battle where every defender is a submarine unless a friendly destroyer is in it. The bot wanted 3 fighters there. Also buy transports before bombers while land units at home exceed transport capacity (the bot wanted 2 bombers).
  - UK: when a facility's garrison is gone and the enemy has 70% or more against anything buildable there, buy only a 1-infantry blocker and spend elsewhere. The bot wanted 3 tanks and an AA gun in India.
  - Germany: keep tanks that can reach an enemy VP territory next turn at 60% or more; do not spend them garrisoning a territory already taken (Danube). Garrison the capital when an enemy landing force is within one move.
  - Russia: keep tanks and artillery in the capital while the enemy main stack is within 2 moves. The bot sent them all to the Baltic.
  - Counter-example, bot was right: its support move sent Japan's fighters to a legal friendly field (Turkey). Tool candidate: reject `endPhase` in a batch when a landing order failed.

## Round 4
- **VP:** Axis 9 / Allies 5 (peaked at Axis 10 / Allies 4 after Germany's turn). **Income:** Japan 49 (78 banked), UK 21 (30), Germany 27 (41), US 30 (33), Russia 23 (23). No power was stuck mid-turn; round 5 has started with Japan to play.
- **Tracking:**
  - Japan, aggressive and on plan: took India (VP, 27 credits looted) and Siberia, cleared the Arabian Sea, and has a fleet with 4 empty transports off Egypt plus a 6-unit landing group aimed at Western USA. It is rich (78 banked) but thin on land in Asia.
  - US, slow ramp but decisive this round: its first real landing broke the Axis 10. Only 1 artillery holds Italy, and 4 units lost a turn to a scripting slip.
  - UK, the glue but fading: took Italy briefly, bought 5 transports to lift 10 home units in R5. It has lost India and Egypt and income is down to 21.
  - Germany, at its peak and now wearing down: won five battles and reached 10 VP, then lost all 8 Italy tanks and both eastern blockers (7 artillery, 1 infantry). 41 banked, income 27.
  - Russia, holding and fun: three 100% attacks, Poland walked into, income 13 to 23, 6 tanks in Siberia facing Manchuria, 5 infantry in Volga facing Caucasus (VP, 1 infantry).
- **What decided the round:** one battle. The US landing on Italy (6 land units, 3 fighters, 1 battleship shot against 8 tanks) won at 41% by the tool, with 1 artillery left to capture. A loss there ends the game as an Axis win in round 4.
- **Skill effects (player mistakes):**
  - Germany split 15 tanks 7/8 with no infantry in Italy and put its estimate of holding Italy at 95%; the tool said 59% for the defender. It also left artillery with little or no infantry cover in Ukraine and Volga beside a 26-unit Moscow stack (Russia counts 40 credits lost for 9).
  - Japan left 2 tanks alone in Siberia in reach of 6 Russian tanks. The UK held India with 1 infantry while banking 54 credits. The US sailed 2 transports empty after a failed boarding order.
- **Structural effects (setup or map):**
  - Turn order again: the US and Russia move after Germany and before the VP check, so an Axis 10 must survive two Allied turns (flagged by Germany, the US and Russia).
  - Turkey borders Italy, so Caucasus tanks reach a VP city in one move. One blocker each in Ukraine and Volga seals Caucasus from Moscow's tanks. P4-S+M: Egypt's +1 infantry did not matter (2 infantry fell to 4 infantry and 2 artillery); Moscow's stack is what retook three territories.
- **Flagged as unfair or broken:**
  - Loot: losing India's 1-infantry garrison cost the UK all 27 banked credits though London was never threatened (UK and Japan both flagged it). Loot arrives after the purchase phase.
  - The default loss order kills land units first, so a landing can win with only aircraft and capture nothing (15% capture against 40% with a chosen order); `odds` does not warn.
  - Tool: `act` applies only the first JSON argument and prints "ok" for an array it ignores; `map` and `odds` with no region print "undefined"; help lists transports at 7 credits, they cost 5; a failed order does not stop later orders in a script.
- **Bot-improvement candidates (player beat the bot's plan):**
  - UK: if a transport can load, move and unload on an enemy VP territory this turn at 90% or more, attack. The bot planned no attack because it routed the transport to pick up in med_e first. Also buy transports until lift equals the land units at home (bot: 3 transports, AA gun, artillery), and place them in a sea zone that already has a friendly escort.
  - US: in a landing, set the loss order so the last survivor is a land unit (aircraft die before the last land unit). The bot's default order gave 15% to capture against 40%.
  - Russia: when several adjacent enemy territories each show 95% or more with a split force, attack all of them, and walk 1 infantry into any empty enemy territory. The bot wanted one attack on Ukraine with everything.
  - Japan: when one stack already has 95% or more on a target, send the other stacks to a second target (Burma stack to India, coastal tanks to Siberia at 86%). But do not leave fewer than 3 units next to a larger enemy tank stack. Germany: never leave artillery without at least equal infantry next to a larger enemy stack, and leave 1 infantry in Poland.

## Round 5
- **VP:** Axis 9 / Allies 5 at the round-end check. Axis reached 10 twice (after Japan's turn and after Germany's) and was broken twice. **Income:** Japan 50 (50 banked), UK 20 (26), Germany 27 (36), US 25 (27), Russia 29 (29). No power was stuck mid-turn; round 6 has started with Japan in its research phase.
- **Tracking:**
  - Japan, aggressive and now the Axis engine: sailed the India fleet through Suez to take Italy, took Alaska, sank the UK Mediterranean fleet, and has 7 land units, 4 transports and a carrier one move from Western USA. It lost the 5-unit Italy force and 4 cruisers over the round.
  - US, slow ramp, now in position: sank 2 cruisers, put 9 infantry, a tank and 2 fighters in Western USA, and has 7 units in Maghreb beside 3 transports. It took no VP and its income fell from 30 to 25.
  - UK, the glue: a 10-unit landing retook Italy from Japan and broke the first Axis 10. It then lost all 10 units and its Mediterranean warships; 5 empty transports remain and income is 20.
  - Germany, wearing down: retook Italy with 7 tanks but lost Caucasus, Poland and Danube in one Russian turn. Income is flat at 27 and it faces Russia on a three-territory front.
  - Russia, holding and fun: three wins at 96-100%, Caucasus VP back, income 19 to 29, 14 units in reserve in Ukraine.
- **What decided the round:** Caucasus, held by 1 German infantry beside 20 Russian infantry. Germany had 10 VP after its turn and Russia's 5 Volga infantry took Caucasus with no loss. One more blocker tier there and the Axis wins in round 5.
- **Skill effects (player mistakes):**
  - Germany bought 7 infantry and 4 artillery in Germany and moved 8 infantry to France, but sent nothing to Caucasus, the one VP it knew would fall. Its Poland attack fed 3 infantry to Russia's counter.
  - Japan left 5 units and no fleet cover in Italy in reach of the UK's 5 transports. The UK left 5 empty transports in W. Mediterranean. The US ran no odds on Italy (7 tanks, 2 infantry) or France.
- **Structural effects (setup or map):**
  - Turn order, third round running: the US and Russia move after Germany and before the VP check (flagged by Japan, Germany, the US and Russia). Italy changed hands three times in one round and each holder lost its garrison.
  - Suez lets Japan's Indian Ocean fleet reach Italy in one turn once Egypt is Axis. Caucasus cannot be reinforced from Germany in one turn, while Volga and Ukraine both border it. P4-S+M: Russia's extra infantry supplied the stack that retook three territories; Egypt's +1 is no longer a factor.
- **Flagged as unfair or broken:**
  - `map` omits the Suez link (Red Sea to E. Mediterranean) and lists Sahara as a normal border of Egypt though a move there is refused as sealed. `moves` for boarded troops does not show landing targets before the ships sail.
  - `map` and `odds` with no region print "undefined"; `moves` in the purchase phase says "none of your units there". The US lost 18 credits of destroyers where the tool expected 11.
  - Correction to round 4: transports cost 7, as help says (Japan's 78-credit purchase only adds up at 7).
- **Bot-improvement candidates (player beat the bot's plan):**
  - Japan: when the Axis is at 9 VP, score every enemy VP territory reachable by load, sail, unload (canal links included) and attack the best one at 90% or more before any non-VP landing. The bot scattered the troops to South Africa, Madagascar and East Africa and missed Italy (1 artillery).
  - UK: when the enemy holds 10 VP, a 90%+ attack on any VP territory outranks every other move; search board, sail 2, land from the capital. The bot planned no attack.
  - Russia: split a stack over every adjacent target that keeps 95% or more, and keep a reserve at the hub; do not empty the hub into the captured territory. Germany and Russia: buy infantry and artillery, not tanks, when the adjacent enemy stack is larger. Germany: never fly a bomber to an empty territory next to an enemy stack.
  - US: garrison a VP territory directly when an enemy landing force with transports is one move away. The bot moved the defence to Canada and raided Denmark.

## Round 6
- **VP:** Axis 8 / Allies 6 (win at 10). Axis touched 9 mid-round; the US took Italy back. Game continues; Japan opens round 7.
- **Income (banked):** Japan 51 (53) · UK 18 (20) · Germany 27 (37) · US 29 (32) · Russia 26 (26).
- **Tracking:**
  - Japan: aggressive and still richest, but overextended. 11 land units sit in Alaska facing 16 land units and 2 fighters in W. USA; the E. Mediterranean fleet (about 65 credits) is gone.
  - US: ramp has arrived. Three wins in one turn (Italy, Canada, the fleet), income 29, second-largest economy.
  - UK: the glue, and passive this round. No attack; 10 land units, 2 fighters and 5 transports staged for France next turn.
  - Germany: wearing down. Won every battle but income is back to 27 after Italy and Poland fell; Danube holds 6 tanks, 3 infantry, 2 artillery.
  - Russia: holding and gaining. Retook Poland, walked into Turkey, income 20 to 26; Ukraine holds 19 units opposite Danube.
- **What decided the round:** the US turn. Italy (1 German infantry) fell to 6 units, and a 66% naval battle removed Japan's Mediterranean fleet, so the Axis lost a VP and its sea route to Egypt in one turn.
- **Skill effects:** Germany left Italy, a VP, with 1 infantry beside 3 US transports on purpose, planning a tank retake that Russia's Ukraine stack now threatens. Japan parked a fleet in the E. Mediterranean in reach of a US battleship group. The US left a carrier and 2 loaded transports at Azores in range of German aircraft (4 land units drowned). The UK and Russia each skipped running `odds` on their main decision (France, Danube).
- **Structural effects:** turn order again. Germany and Japan cannot answer the US and Russian turns before the VP check, so a 9th or 10th VP must survive two Allied turns; Germany declined Caucasus for that reason (about 100% retake). P4-S+M: Russia's extra infantry feeds the Ukraine stack and the Urals garrison that keeps Japan out of Siberia in force; Egypt's +1 is no factor.
- **Flagged as unfair or broken:**
  - Germany: no reply before the VP check "feels harsh". The US benefits from the same rule and says so.
  - US: unescorted transports look very fragile, and the turn news does not explain why a bomber and a fighter sank a carrier and 2 loaded transports.
  - Tools: `map`, `plan` and `odds` with no region print "undefined" (four players). Deploy silently ignores "n" and places one unit.
- **Bot-improvement candidates:**
  - Germany: each turn, score air strikes on loaded transports in range; attack when the cargo plus hulls are worth more than the expected air losses. The bot missed Azores (2 transports, 4 land units, a carrier for 1 fighter).
  - US: attack an enemy fleet holding 3 or more transports at 60% odds or better when it is the enemy's only link to a VP territory. Do not move a VP garrison out while an enemy landing force is adjacent; use rear infantry plus aircraft for the counter-attack. The bot skipped the fleet and emptied W. USA into Canada.
  - Russia: take any undefended territory with 1 infantry when it also blocks an enemy tank path to a VP (Turkey). Never move tanks beside a stack three times their size for 1 credit (Siberia).
  - UK: do not load transports into a sea zone in range of enemy aircraft without an escort or fighter cover; stage one move back instead.
  - Japan and Germany: no mixed AA-gun and transport purchases while a land front is short of units; the bot's buys were scattered on all five powers.

## Round 7
- **VP:** Axis 9 / Allies 5 (win at 10). Mid-round it read 7 / 7 after the UK took France; Germany retook France and Italy. Game continues; Japan opens round 8. No power was stuck mid-turn.
- **Income (banked):** Japan 51 (53) · UK 17 (24) · Germany 28 (36) · US 25 (29) · Russia 30 (30).
- **Tracking:**
  - Japan: aggressive and richest. Took Hawaii, moved 13 infantry, 2 artillery, 4 tanks and 2 fighters into Siberia for Urals in R8 and Moscow in R9, and put 4 infantry in Egypt. It lost the whole Alaska pin (7 units).
  - US: ramp stalled. Income fell 29 to 25 (Italy and Hawaii lost); cleared Alaska at 91%, and has 9 land units in E. USA with 8 transports one to two turns from Europe.
  - UK: the glue. Its staged landing took France at 100% (8 German infantry killed), but only 1 infantry and 4 artillery held it and Germany retook it in the same round.
  - Germany: strong again this round. Three one-round wins (France, Italy, Poland) at 99-100%, then lost Poland and Danube to Russia; income ends at 28. Berlin holds 9 infantry and 2 artillery beside 15 Russian units in Poland.
  - Russia: holding and gaining. Income 30, the second-largest; retook Poland with no loss and Danube for 1 infantry. Moscow holds 10 infantry, 4 artillery, 2 tanks and 2 AA guns against the Siberia stack.
- **What decided the round:** Germany's three-way split. It turned 7 / 7 into 9 / 5 in one turn, and neither the US nor Russia had a VP territory in reach to answer before the VP check.
- **Skill effects:** Germany left France with infantry only while 5 UK transports sat one move away. The UK's 5 losses left a garrison too thin to hold. Japan left the Alaska pin (2 infantry, 2 artillery, 3 tanks) in reach of US aircraft and lost all of it for 3 US infantry; it also judged W. USA from unit counts without running `odds`. Germany's 5 Poland "blockers" died without killing a Russian unit. Japan and the US did not check the bot's plan for later phases.
- **Structural effects:** France and Italy change hands almost every round because small attacks beat VP garrisons in one round and artillery-heavy garrisons defend badly. US help for Europe takes about two turns by sea, so Italy fell before it arrived. Russia moving last can undo German gains but could not reach a VP. P4-S+M: the extra Moscow and Urals infantry is what lets Russia pull 6 infantry back and still field 15 units in Poland; Siberia's +3 did not stop Japan walking in; Egypt's +1 is no factor.
- **Flagged as unfair or broken:**
  - Turn order: the US says answering Japan and Germany before the VP check favours the Allies; Russia says moving last at Axis 9 VP is a big advantage.
  - Russia: AA guns cannot move, so the 2 in Urals will probably be lost. UK: defender dice were above average (5 hits against 3.2 expected). No rules bugs reported.
  - Tools: `map` with no region prints "undefined" (Germany, Russia). `moves` lists nothing for warships and only pick-up routes for empty transports, with no reason given. `plan` does not explain its choices.
- **Bot-improvement candidates:**
  - UK: search sail, board and unload in one phase. When that gives a 90%+ landing on a VP territory, do it. The bot planned no attack and sent both fighters to Italy.
  - Germany: when several adjacent targets each keep 95%+ with part of the stack, split across them, VP territories first, and leave 1 infantry in the vacated hub as a blocker. The bot sent all 11 Danube units into France and would have left Italy and Poland to the enemy.
  - Russia: put tanks into an attack when the captured stack must survive a counter-attack; keep the blocker in front of a VP (Turkey for Caucasus) and attack with other units. When an enemy stack three times the garrison is adjacent, withdraw to the capital and leave 1 blocker (Urals).
  - Japan and US: buy units that match a live front or fill waiting transports (tanks and fighters for Siberia; infantry and artillery pairs for 5 transports). No research and no AA guns or mixed buys while a front is short. Japan: take a VP-free island at 100% when the transports are idle (Hawaii).

## Round 8
- **VP:** Axis 9 / Allies 5 (win at 10). Mid-round it read 8 / 6 after the UK took France; Germany retook it. Game continues; Japan opens round 9. No power was stuck mid-turn.
- **Income (banked):** Japan 57 (73) · UK 14 (21) · Germany 29 (36) · US 25 (30) · Russia 25 (25).
- **Tracking:**
  - Japan: aggressive and far the richest. Four one-round wins (Urals, Alaska, Turkey, Australia); 13 infantry, 2 artillery and 4 tanks sit in Urals with 5 fighters and 2 tanks in Siberia and 3 new bombers in Coastal China, all aimed at Moscow in R9. Japan itself holds only an AA gun.
  - US: slow ramp, now arriving. Retook Alaska; 5 loaded transports (5 infantry, 5 artillery) with battleship and carrier are one move from France, four of them also from Italy; bomber in the UK.
  - UK: the glue, but shrinking (income 14). Took France at 100% for the third time and lost it again the same round; 8 new infantry and 5 transports are ready to repeat it.
  - Germany: wearing down. All 11 new infantry went to Berlin (20 infantry, 2 artillery); it attacked with 5 tanks only and has 2 left, in France. Italy is empty and Danube was lost again.
  - Russia: holding. Gave up the Poland stack position, put 15 infantry, 4 artillery, 8 tanks and 2 AA guns in Moscow, left a 6-unit reserve in the Baltic States and blockers in Volga and Caucasus. Income fell 30 to 25.
- **What decided the round:** nothing was settled; both sides set up R9. Germany declined the 10th VP (tanks through Turkey into Caucasus) because Russia's 8 tanks would retake it before the VP check. Russia chose Moscow over Berlin. R9 turns on Japan's Moscow attack (Russia estimates about 50%) against Allied landings on France (2 tanks) and empty Italy.
- **Skill effects:** Japan left a transport alone in the E. Mediterranean and lost it to one cruiser; it also emptied Japan and Hawaii. The UK again held France with 4 units, too few to survive 3 tanks. Germany left Italy empty with four loaded US transports at the Azores, which the US says can reach it (Germany judged them out of range). Russia kept 1 infantry and 2 AA guns in Urals and lost 15 credits of loot.
- **Structural effects:** France changed hands twice more: a thin garrison always falls before it can be reinforced. Russia moving last makes a 10th VP next to its armour close to unholdable, so the Axis needs Moscow itself or a VP out of Russian reach. Immobile AA guns and loot make a lost facility cost double. Moscow's 5-unit build cap limits the defence. P4-S+M: the extra Moscow infantry is why Moscow is about 50% and not 99%; the Urals and Siberia infantry did not slow Japan.
- **Flagged as unfair or broken:**
  - Turn order: Germany, the US and Russia all say the Allies get an unanswered reply before each VP check.
  - Germany: damaged tanks are taken as losses first by default, so tank attacks cost more than the odds suggest. Russia: Urals loot was half its bank. No rules bugs reported.
  - Tools: `map` and `odds` with no region print "undefined" (four players). `map red_sea` shows no canal link to the E. Mediterranean. `moves` lists nothing for empty transports and does not warn that loading from two territories leaves 1 move. `plan` misses board-and-land attacks without saying so.
- **Bot-improvement candidates:**
  - Japan: when a captured territory borders an enemy stack, move in enough to survive the counter-attack, not the minimum to win (bot sent 5 infantry to Urals). Buy units that can reach the enemy capital next round (bombers, tanks), not battleships and AA guns.
  - UK and US: when the enemy is one VP from winning, take any VP territory available at 90%+ and aim all transports at one, including sail, board and land in one turn (bot planned no UK attack and sent the US to West Africa).
  - Germany: if the enemy's best attack on the capital is above 40%, spend the whole purchase on infantry there and attack only with tanks and aircraft. Skip a VP capture the enemy can retake at 90%+ before the VP check.
  - Russia: if an adjacent enemy stack beats the capital at 50%+, pull tanks and infantry back to it and leave 1-infantry blockers on tank paths to VPs (bot left everything in Poland and bought 3 units, not 5).

## Round 9
- **VP:** Axis 9 / Allies 5 (win at 10). The Axis reached 10 twice in the round (Japan took Moscow; Germany retook France) and was knocked back twice (UK, then US, took France). Game continues; Japan opens round 10. No power was stuck mid-turn.
- **Income (banked):** Japan 61 (74) · UK 13 (19) · Germany 28 (37) · US 30 (34) · Russia 8 (22, capital lost).
- **Tracking:**
  - Japan: aggressive, and it paid off. Took Moscow and New Zealand, but the Moscow force is down to 5 tanks; 3 tanks in Urals and 4 bombers behind. Japan itself still holds only an AA gun.
  - US: the slow ramp has arrived. Holds France with 5 artillery; 3 more loaded transports at the Azores, a carrier with 2 fighters in the Western Atlantic, and income up from 25 to 30.
  - UK: the glue. Took France a fourth time (8 infantry lost to Germany's counter), which forced Germany to empty Berlin; 7 new infantry and 5 transports are ready again.
  - Germany: worn down. Lost 2 tanks and then 10 units in France, plus 3 in Caucasus; Berlin has 7 infantry and 3 artillery, with Russian artillery in Poland next door.
  - Russia: no longer holding. Lost 29 units, its only facility and 12 credits; 7 units remain. It still took Poland and blocked the tank paths to Caucasus.
- **What decided the round:** Japan won Moscow at about 54% after flak shot down 7 of 10 aircraft. The Axis did not win because France was held by 2 tanks, then by a stack the US could beat at 99% with bombardment. Three Allied powers moved after Japan and before the VP check.
- **Skill effects:** Germany's Caucasus loss order (bomber after artillery) left nothing to capture an empty VP territory; with France lost anyway it would have been the 10th VP only if Russia failed to retake it. Germany held France with 2 tanks and Italy with nothing of its own. Japan won with a thin remainder and left its capital empty. Russia did not run odds on retaking Moscow (probably right: 7 units against 5 tanks).
- **Structural effects:** France changed hands three times in one round; whoever lands last before the check holds it. One AA gun fires at every attacking aircraft at 40%, so 5 credits killed 7 aircraft. Losing a capital removes the facility, all deployment, most income and the bank at once, and a new facility cannot build the turn it is placed. P4-S+M: the extra Moscow infantry made the battle close (54–69%) but did not hold it.
- **Flagged as unfair or broken:**
  - Turn order: all five players note the Allies get unanswered replies before the VP check (Japan, Germany and the US call it Allied-favouring).
  - Russia: capital loss leaves no comeback. Japan: the second AA gun adds no fire. Germany: loss orders lock once combat begins. No rules bugs reported.
  - Tools: `map` and `moves` with no region print "undefined" or nothing useful; `moves` with a unit id says only "none of your units there"; `help` does not mention loss orders or the lock.
- **Bot-improvement candidates:**
  - Japan: attack the capital now if the defender can add more units next round than you can; set losses to take fighters before tanks when the capture needs ground units. Buy tanks and bombers that reach the front next turn (bot bought a battleship and AA guns).
  - UK and US: with the enemy at 10 VP, land everything on the weakest VP territory at 90%+, and buy infantry and artillery to refill transports (bot bought a destroyer and a mobile AA gun, and sent the UK fighters to Danube).
  - Germany: when no enemy land unit can reach the capital before new units deploy, use the capital stack to retake an adjacent VP (bot left 20 infantry idle and ignored France). In a loss order, keep one ground unit alive behind the aircraft.
  - Russia: attack with artillery and keep infantry as 1-unit blockers on every tank path to a VP (bot's Poland attack would have emptied Ukraine and opened Caucasus).

## Round 10
- **VP:** Axis 8 / Allies 6 (win at 10), down from Axis 9 / Allies 5: the US took Italy. Game continues; Japan opens round 11 (research phase). No power was stuck mid-turn.
- **Income (banked):** Japan 65 (65) · UK 13 (14) · Germany 29 (33) · US 34 (38) · Russia 2 (25, capital lost).
- **Tracking:**
  - Japan: aggressive, now the whole Axis offence. Took Volga, Baltic States and Ukraine without loss; 9 tanks ring empty Caucasus, 6 new fighters and 4 bombers sit in Moscow and Urals. Japan itself holds 1 infantry and an AA gun; Coastal China, Interior China and Indonesia are empty.
  - US: the ramp is paying. Took Italy, sank 2 Japanese transports, income 34. But it lost 3 loaded transports (6 units) to one bomber, and 4 new Pacific transports cannot strike before round 12.
  - UK: still the glue, on defence this round. 7 infantry and 2 fighters hold France; no attack was made (see skill effects).
  - Germany: worn down but stable. 9 infantry, 2 tanks and the bomber in Berlin, 5 infantry and 3 artillery in Poland; it attacked only where it was free (Poland, the Azores transports).
  - Russia: eliminated in practice. No land units, no facility, 2 income, 25 credits it cannot spend; its one destroyer screens the UK transports.
- **What decided the round:** Two 1-infantry Russian blockers (Volga, Ukraine) kept 8 tanks out of empty Caucasus, so the Axis stayed at 9. Germany judged France about even and passed. The US then took Italy at a forecast 95% by boarding artillery in France and landing next door with battleship and cruiser bombardment.
- **Skill effects:** The UK ended its attack phase by accident after miscounting sea range, and lost a 4-infantry landing on Italy. The US left 3 loaded transports unescorted in bomber range (45 credits lost to a 13-credit bomber at 42%). Germany moved 4 units into Italy and lost them all, and left Danube empty. The US took its 5 artillery out of France to hit Italy, so France now has only UK units and Italy only 3 artillery.
- **Structural effects:** Unescorted loaded transports defend at 1 and take their cargo with them. A capital-less power with no facility cannot deploy at all, and a new facility cannot build the turn it is placed. The Pacific crossing takes two turns, so Japan can empty its home VP territories. Three Allied powers move after Japan before each VP check. P4-S+M: the extra infantry is all gone; it delayed Moscow one round and supplied the blockers that saved Caucasus this round.
- **Flagged as unfair or broken:**
  - Turn order: Japan and Germany again say the Allies get the last move before the VP check.
  - Transports: Germany and the US both call one bomber killing 3 transports and 6 units harsh. US: board-and-land into a neighbouring territory to unlock bombardment is legal but gamey.
  - Russia: banked credits are useless after capital loss. Japan: a tank entering empty Finland lost its remaining movement, which the help text does not mention. No rules bugs reported.
  - Tools: `moves` shows "none" for infantry that can board and land the same turn; `odds` works only after an attack is declared and moves cannot be undone; `map` with no region prints "undefined"; ending purchase with nothing bought needs `--force`.
- **Bot-improvement candidates:**
  - Japan: when 1-unit blockers sit on every path to an empty VP, split the tanks to clear all of them this turn instead of massing on one target, and buy aircraft that reach an enemy-held VP from the forward facility next turn (bot bought artillery, infantry and AA guns and sent nearly everything to the Baltics).
  - Germany: attack any unescorted loaded transport stack in bomber range when the cargo is worth 3 times the bomber, even below 50% (bot sent the bomber to Poland). Skip a VP attack that is about even when losing it empties the capital.
  - US: with the enemy at 9 VP, take a VP territory at 90%+ rather than a non-VP landing, and count bombardment from a board-and-land (bot went to West Africa and sent a lone bomber at Germany). Never end a move with loaded transports in bomber range without an escort.
  - UK and Russia: buy infantry and artillery to refill empty transports before warships (bot wanted a destroyer and a tank); move a spare warship onto unescorted friendly transports in bomber range (bot left the destroyer with the strong fleet).

## Round 11
- **VP:** Axis 10 / Allies 4 (win at 10). The Axis started the round on 9, reached 11 after Germany's turn, and the US took France back. The state shows WINNER Axis; no power was stuck mid-turn.
- **Income (banked):** Japan 65 (66) · UK 13 (14) · Germany 35 (40) · US 31 (35) · Russia 0 (26, capital lost).
- **Tracking:**
  - Japan: aggressive to the end and the deciding power. 8 aircraft and 2 tanks destroyed the UK's France stack (7 infantry, 2 fighters) for 2 tanks; tanks walked into empty Caucasus and Norway.
  - US: the slow ramp came one round late. It retook France (forecast 81%) and Hawaii, with 10 more units loaded on both coasts, but Italy was 3 sea zones away.
  - UK: the glue with nothing left to hold. It landed 3 infantry and 2 artillery in empty France to make Germany pay for it; they cost Germany 3 infantry.
  - Germany: worn down but enough. 2 tanks and the bomber took Italy from 3 artillery; 9 infantry took France; 11 new infantry went to Berlin (16 infantry, 3 artillery there).
  - Russia: eliminated. No territory, no land units, income 0; one destroyer and a turn with no decision.
- **What decided the round:** Japan's air strike on France removed the only Allied stack near the western VP territories. Germany then took Italy and France in one turn (11 VP), so the Allies had to retake two VP territories and the US could reach only one.
- **Skill effects:** The US left Italy with 3 artillery and no infantry in round 10, and the UK left France inside range of 8 Japanese aircraft with no AA gun. Japan lost both tanks in France, so the win took a German follow-up; Germany set its loss order to keep the tanks and captured Italy.
- **Structural effects:** Japan's aircraft built in Moscow reach France in one turn and land in Berlin, so the eastern front's fall turns straight into pressure on the west. A power with no capital and no facility cannot deploy at all (Russia, 26 credits). US reinforcements need two turns to cross. P4-S+M: the extra infantry was gone by round 10 and had no effect on this round.
- **Flagged as unfair or broken:**
  - UK: 8 aircraft based in Berlin can wreck a stack and lose only 2 tanks. Japan and Germany: the Allies still move last before the VP check (it did not save them here).
  - Russia: a full turn with no decision; banked credits and the +1 Lend-Lease credit are unusable. US: nothing it could do after 11 VP would stop the win.
  - Tools: `odds` says "attacker wins 100%" when no ground unit will survive to capture; `deploy` ignores "n" and places one unit; `moves` and `map` with no region print nothing useful, and `moves` lists nothing for troops aboard; `plan` did not mention the threat to France; ending an empty purchase needs `--force`. No rules bugs reported.
- **Bot-improvement candidates:**
  - Japan: at 9 VP, buy aircraft at the forward facility that reach an enemy VP next turn, and attack the largest enemy stack in reach of a VP rather than the weakest VP (bot bought a battleship, 5 artillery and 2 AA guns).
  - Germany: when an ally has emptied an adjacent VP, take it and any second VP held only by artillery the same turn; put aircraft before ground units in the loss order when a capture is needed.
  - UK and US: with the enemy at 9 VP or more, land every unit on a reachable VP territory, empty or held (bot went to West Africa for 1 income, and sent a lone bomber at Germany).

## Result
**Axis win in round 11, 10 VP to 4, at the round-end VP check.**
1. Japan took Moscow and then every Russian territory, reaching 65 income; the P4-S+M infantry delayed Moscow by one round.
2. Russian 1-infantry blockers and the US capture of Italy held the Axis at 8 to 9 VP through round 10.
3. In round 11 Japan's 8 aircraft destroyed the UK stack in France and its tanks took empty Caucasus and Norway, leaving Russia with nothing.
4. Germany took Italy and France in one turn for 11 VP, keeping its tanks alive to capture.
5. The US retook France but could not reach a second VP territory, and Russia had no land units, so the Axis held 10.
