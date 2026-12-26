# Observer log: seed 809, 0.4.8 release candidate (release/0.4.8 30baefe; frozen bot; Moscow 12, Urals 6, Siberia 5, Egypt 3 infantry)

## Round 1
- **Score:** VP Axis 6 / Allies 7 (win at 10). Income J 36, G 36, B 27, A 26, R 16: Axis 72, Allies 69. No power was stuck; round 2 opens with Japan in research.
- **Japan (aggressive, on track):** took Interior China (VP), Indochina, Philippines and Malaya with no losses, 27 to 36. 5 transports and the whole fleet sit off the South China Sea; Indonesia (VP, 3 neutral infantry) is next.
- **US (slow ramp, faster than usual):** took Mexico and Brazil for 6 credits, 21 to 26, and cleared the Atlantic. Lost a carrier and a fighter doing it; the Pacific fleet waits at Panama.
- **UK (the glue, badly hurt):** sank 3 submarines, a destroyer and Germany's only transport, then lost battleship, carrier, fighter, transport and 2 destroyers to the German reply. Left with a cruiser and destroyer in the C. Med and a submarine. India holds 10 infantry; a fighter is in Moscow.
- **Germany (strong early, already wearing down):** took Ukraine and Turkey, 32 to 36, but the Ukraine stack lost 5 tanks, 4 artillery and 3 infantry to Russia's counter, and the whole navy is gone. 2 tanks (one damaged) hold Ukraine.
- **Russia (holding, eventful):** traded 10 infantry (30 cr) for 69 cr of German armour, then retreated. Income is only 16 with Ukraine lost. Moscow has 8 infantry, 5 artillery, 4 tanks and a UK fighter.
- **What decided the round:** two trades. Germany's exposed Ukraine stack was gutted (Allied gain), and the Royal Navy in the Mid-Atlantic and E. Med was sunk (Axis gain). The Atlantic ended empty of Axis ships; Japan was unopposed.
- **Skill effects (player mistakes):**
  - Germany stacked 7 tanks in Ukraine within reach of a 98-100% Russian counter.
  - UK left battleship and carrier where 3 submarines, a cruiser and a destroyer could reach them (Germany quoted 82%).
  - US did not set a loss order, so the carrier died before the fighters and one fighter had nowhere to land.
  - Russia's Urals-to-Volga move was rejected (static AA gun in the group) after endPhase was queued; Volga and Baltic are empty.
- **Structural effects (setup or map):**
  - Japan's four openers all showed 98-100% against 1-2 defenders, and the UK has no counter (no Indian Ocean transport; Malaya is only reachable through neutral Thailand).
  - Mexico and Brazil give the US +5 a turn for 6 credits.
  - Turkey for 3 credits opens Caucasus and the Levant-Egypt route.
  - The UK navy starts inside German submarine and air range.
- **Flagged as unfair or broken (nothing rules-breaking):**
  - Germany called the UK capital-ship loss a harsh swing (about 20 cr lost for 44) and the Mediterranean kills cheap.
  - Default sea loss order: the UK lost a cruiser before the battleship took its free hit; the US lost a carrier before fighters. `odds` gives no warning and `help` omits `lossOrder`.
  - Tooling: a battleship that can shell two landings blocks combat until `bombardTarget` is sent, which `help` omits. A group move with one illegal unit is rejected whole. `moves` with no argument says only "none of your units there". `odds` works only after an attack is declared.
  - Report mismatch: the UK said a destroyer alone sank the E. Med submarine; the log shows transport plus destroyer, both later sunk there by German air.
- **Bot-improvement candidates (player beat the bot's plan):**
  - Japan: skip attacks on 1-credit territories that commit air and armour (Siberia: 5 infantry for 1 cr). Take coastal targets with 2 or fewer defenders that border a VP or 4+ income objective first. Never send cruisers unescorted into a zone an enemy fleet can reach.
  - US: the bot proposed no attacks. Attack an adjacent neutral when the penalty is repaid by its income within 2 turns and odds are 90% or better. Strike an enemy fleet when its value sunk exceeds expected own loss.
  - UK: do not move capital ships into a zone where enemy air and submarines get 60% or better next turn. Never send aircraft at submarine-only zones without a destroyer.
  - Germany: when taking a territory the enemy capital stack can counter at 80% or better, send infantry and artillery with the tanks, or hold the tanks back.
  - Russia: buy infantry and artillery, not 2 tanks, while Moscow is threatened. Counter an adjacent armour stack when odds are 90% or better, and retreat once the remaining trade turns negative.

## Round 2
- **Score:** VP Axis 7 / Allies 7 (win at 10). Income J 45, G 32, B 26, A 26, R 22: Axis 77, Allies 74. No power was stuck; round 3 opens with Japan in research.
- **Japan (aggressive, on track):** took Thailand, Burma, Borneo and Indonesia (VP) for 1 infantry, 36 to 45, and sank the last UK submarine. The UK then cut the Burma stack from 9 units to 1 tank, so the round 3 India assault must come mostly by sea from Java and Bengal.
- **US (slow ramp):** took Argentina (+2, counted from next income) but lost all 3 ground units (16 cr). 3 new transports; 2 loaded transports are 2 moves from France; 28 banked.
- **UK (the glue, active):** the India stack killed 8 of 9 units in Burma (35 cr for 15) and retreated. India holds 8 infantry, 1 artillery, 3 tanks, 1 fighter and an AA gun. 2 fighters sit in Moscow; Egypt has 5 infantry.
- **Germany (wearing down):** took Levant, but lost Ukraine, Baltic, Norway and Finland, 38 to 32. The Caucasus attack killed all 4 defenders, cost 2 tanks, 1 infantry and a fighter, and captured nothing.
- **Russia (holding, fun):** four small wins took income from 14 to 22. 7 infantry and 5 artillery in Moscow, 8 infantry and 2 artillery in Volga. Caucasus (VP) is empty.
- **What decided the round:** the UK's spoiling attack on Burma and Germany's failed Caucasus capture. Both kept the Allies level at 7 VP while Japan gained one.
- **Skill effects (player mistakes):**
  - Germany sent only 3 ground units to Caucasus and took the default loss order, which spent the ground units before the aircraft.
  - Japan left 9 units in Burma next to the 12-unit India stack.
  - US sent 3 ground units at 3 neutral infantry on a "100%" quote and kept none of them.
  - Germany left single infantry in Ukraine and Baltic "as bait"; Russia took both for +5 and Germany has no counter in range.
- **Structural effects (setup or map):**
  - Japan's four attacks all showed 99-100%, and the neutrals returned +8 income for 9 credits.
  - India is capped at 5 builds against Japan's 5 transports, 2 carriers and 5 fighters; the UK puts the fall of India in round 3 at about 98%.
  - Caucasus has no facility within one infantry move, so Russia cannot refill it the turn it is emptied.
  - Norway and Finland (1-2 defenders, next to Moscow) are cheap income for Russia.
- **Flagged as unfair or broken (no rules problem):**
  - `odds` shows only the win chance, not the chance of a ground unit surviving to occupy; this cost Germany a VP and the US its landing force.
  - A transport that loads in support moves loses 1 of its 2 moves, but `moves` still lists 2, and the bot's plan sends it on to a zone the engine rejects.
  - Tooling: `plan` straight after `state` in research shows only the research step. `help` omits `bombardTarget`. `deploy` ignores "n". `moves` with a unit id says "none of your units there". Bare `odds` prints "undefined".
- **Bot-improvement candidates (player beat the bot's plan):**
  - Japan: before buying a facility or research, pay for any adjacent neutral that is a VP or repays its penalty within 2 turns at 95% or better.
  - UK: if a passive defence of a VP falls at 80% or worse next turn, attack the adjacent enemy stack when the trade is positive, and retreat while enough remains to hold. Keep ships out of zones enemy fighters can reach.
  - Russia: take every adjacent territory held by 2 or fewer defenders at 90% or better with the smallest force that wins; do not send the main stack (14 units to Norway) or attack at a loss (Kamchatka into Korea).
  - US: do not pull Atlantic transports through Panama for a neutral; use the transport already on that coast.
  - Germany, where the bot was right: when attacking a VP, send enough ground units that one survives to occupy at 90% or better (the bot's 4 extra units in Caucasus would have taken it). The player was right to keep the Poland stack out of empty Baltic, inside Moscow's counter range.

## Round 3
- **Score:** VP Axis 9 / Allies 5 (win at 10); the Axis stood at 10 until Russia's last attack of the round. Income J 51, G 34, B 19, A 26, R 21: Axis 85, Allies 66. No power was stuck; round 4 opens with Japan in research.
- **Japan (aggressive, ahead):** took India (VP, facility, 14 credits looted) and Russian Far East, 45 to 51, 65 banked. India cost 5 infantry, 2 artillery, 2 tanks and 2 fighters and is held by 3 tanks. 3 new transports off Japan threaten Hawaii and the Western US (2 infantry, 1 tank).
- **US (slow ramp, still not in contact):** no attacks for the third round running. 6 loaded transports in the Atlantic and Caribbean, 3 fighters in the UK; first landing (France or Italy) is due in round 4.
- **UK (the glue, breaking):** lost India and Egypt, 26 to 19, and has only the home facility left. The Egypt infantry attacked Levant at 75%, lost 4 of 5 and retreated. 2 new transports at W. Approaches for France.
- **Germany (wearing down fast):** took Egypt, Ukraine and empty Caucasus to reach 10 VP, then lost 3 tanks, a fighter and a bomber in Volga and all 6 units in Ukraine. No aircraft left; Turkey, Levant and the Danube are empty; Egypt is held by 1 tank.
- **Russia (holding, fun):** retook Caucasus with the only 2 units in reach (55%) and Ukraine with the Moscow stack. Ukraine has 3 infantry, 5 artillery, 3 tanks; Caucasus 1 artillery.
- **What decided the round:** one 55% roll. Two Volga artillery beat 2 German infantry in Caucasus; a miss would have ended the game as an Axis win in round 3.
- **Skill effects (player mistakes):**
  - Germany threw its last armour and both aircraft at the 10-unit Volga stack to shield Caucasus; it killed 8 infantry but left the 2 artillery that retook the city.
  - UK flew the 2 Moscow fighters to the UK and emptied Egypt into Levant, so Egypt fell to 2 units.
  - Russia left Caucasus empty in round 2 and skipped research before seeing the game hung on reach.
  - US, three rounds in, had nothing able to contest a VP on the turn the Axis hit 10.
- **Structural effects (setup or map):**
  - India's 5-build cap makes its round 3 fall close to forced (99% by `odds`), and its loss leaves Egypt beyond any UK build.
  - Three Allied VPs (India, Egypt, Caucasus) can fall in one round, before the US can reach Europe; turn order leaves only Russia to answer.
  - An empty VP city next to a big stack is free to take and cannot be reinforced that turn (Germany's view) or refilled (Russia's).
- **Flagged as unfair or broken:**
  - Possible loophole (US): a transport that has used both moves can still be boarded, so sailing first and loading after avoids the 1-move loading penalty.
  - Round 3 Axis win felt too early (Germany, US, Russia). AA downing 2 of 4 aircraft felt swingy (Japan).
  - Tooling: `state` does not warn that the Axis wins at end of turn. `moves` omits the transport loading cost and whether a fighter can land. Bare `odds` prints "undefined"; `help` omits `bombardTarget`.
- **Bot-improvement candidates (player beat the bot's plan):**
  - Russia: if the enemy holds 10 VP at the start of your turn, first attack the VP with the best capture odds using every unit in reach, before any other attack. The bot sent everything to Ukraine and would have lost on the spot.
  - US: when the Allies are 2 or more VP behind, send all transports toward the nearest enemy VP, not to neutrals (the bot shuttled Mexico's units to Argentina).
  - UK and Germany: mass in or next to the VP to be fought over next turn (W. Approaches and France), rather than a rear zone.

## Round 4
- **Score:** VP Axis 8 / Allies 6 (win at 10), from 9/5. Income J 52, G 20, B 18, A 30, R 33: Axis 72, Allies 81, the first Allied income lead. No power was stuck; round 5 opens with Japan in research.
- **Japan (aggressive, overextended):** took Iran (lost 2 tanks to 6 neutral infantry), Alaska and the Black Sea, then lost Iran's last tank to Russia and 3 transports to one US bomber. 6 units are stranded in Alaska; 5 new tanks sit in India with Iran and Turkey now Russian screens.
- **US (ramp arrived):** first contact. Took France (VP) with all 5 transports, 3 fighters and 2 bombarding ships for 2 infantry; second wave of 6 units in the Sargasso Sea. 26 to 30.
- **UK (the glue, as bait):** took Italy at 100% and lost all 4 units to the counterattack, but that pulled Germany's 4 tanks out of France. 18 income, home facility only.
- **Germany (worn down):** 34 to 20. Retook Italy, lost France, Poland and Danube. 9 infantry and 9 artillery sit in Germany, no aircraft, Egypt (VP) empty.
- **Russia (holding, fun):** 21 to 33 with no battle losses: Poland, Danube, Iran, Turkey. Caucasus now holds 4 units, Ukraine 7.
- **What decided the round:** Germany spent its armour on Italy and its France reinforcement never moved, so the US took France against 4 units. A 40% bomber strike then removed Japan's threat to the Western US.
- **Skill effects (player mistakes):**
  - Germany included the fixed AA gun in a 7-unit move to France; the whole group was rejected and the batched endPhase ran. France fell mainly to this.
  - Japan left 3 transports undefended in bomber range, and attacked Iran expecting bombardment that does not apply overland.
  - Germany's Egypt tank took East Africa and left a VP city empty. UK left 5 credits unspent on a price it misread.
- **Structural effects (setup or map):**
  - Italy (2 infantry, Gibraltar open) and Alaska (1 infantry) are free round 4 captures; Italy changed hands twice in the round.
  - One-unit screens stop whole tank stacks, and the land between big stacks is empty: Russia's +12 was nearly free.
  - Undefended transports (defence 1) fall to a single bomber about 40% of the time.
- **Flagged as unfair or broken:**
  - Russia's submarine was lost to ice in Barents & Kara with no warning in `state`, `moves` or `map`.
  - `help` lists transports at 7; the charge was 5 each. A destroyer cannot escort transports in the attack phase, but a cruiser can by declaring a bombardment.
  - Tooling: one illegal unit rejects a whole group move without stopping a batch. "That ship cannot shell there" does not explain the overland rule. `map` with no location prints "undefined". `moves` cannot preview attack reach before purchases lock. Six neutral infantry killing 2 tanks felt swingy (Japan).
- **Bot-improvement candidates (player beat the bot's plan):**
  - UK and Germany: attack any adjacent enemy VP that `odds` rates 90% or better before any non-VP target (the bot chose neutral Iberia for the UK and Baltic for Germany, and offered no Italy attack either time).
  - US: land on an enemy VP with every transport in range, not a partial force; strike unescorted transports with a spare bomber when losing it costs less than the cargo capacity sunk.
  - Russia: when enemy tanks are 2 moves from a VP, garrison the VP and put 1 unit in each territory on their path (the bot left Caucasus at 1 artillery and Turkey untaken).
  - Japan: the bot's 3 transports, 2 AA and research may have been the better buy; the 5 tanks for Caucasus are now screened. Rule to test: do not buy for a VP push whose path the enemy can block with units already adjacent.

## Round 5
- **Score:** VP Axis 8 / Allies 6 (win at 10), unchanged from round 4 after touching 9/5 mid-round. Income J 54, G 22, B 16, A 30, R 31: Axis 76, Allies 77. No power was stuck; round 6 opens with Japan in research. (UK reported 18; `state` shows 16.)
- **Japan (aggressive, still overextended):** retook Iran, landed 3 tanks in Turkey by sea from India in one turn, took empty Canada. Lost all 4 forward tanks to Russia and Canada to 1 UK infantry. 5 new tanks in India, 13 units in Manchuria, the whole southern fleet in the E. Mediterranean.
- **US (ramp working):** retook France a second time (3 infantry, 3 artillery, 3 fighters, 2 ships) for 1 infantry, killing Germany's last 4 tanks. 12 units in Canada and 5 transports in Grand Banks for Alaska next.
- **UK (the glue):** put 8 units and 2 fighters into US-held France and lost them all, but made Germany pay its whole army. Retook Canada at 33% odds.
- **Germany (worn out):** 27 banked, 22 income. Retook France at 99% but lost all 18 infantry and artillery (72 credits against 43 expected), then the 4 surviving tanks. No armour or aircraft left; Germany holds 10 new infantry and 1 artillery, Italy 3 units, Egypt (VP) empty.
- **Russia (holding, fun):** 31 income. Killed 3 tanks in Turkey for 2 infantry (87%), drew in Iran. Caucasus at 8 units, Ukraine 6, Moscow 5 with 3 new tanks.
- **What decided the round:** France changed hands twice. The joint US/UK stack cost Germany 18 units to clear, and the US answered in the same round against 4 tanks. Russia removed Japan's Turkey landing before Germany's Italy tanks could use it; those tanks died in France anyway.
- **Skill effects (player mistakes):**
  - Japan landed 3 tanks in Turkey next to a Russian stack with no infantry cover: 32 credits lost for 19. Its 1-infantry Canada grab was reversed at once.
  - Germany's France attack was sound at 99% but ran 29 credits worse than expected and left the tanks alone in reach of the US fleet. Egypt is empty for the second round.
  - UK's 8 units in France all died on defence; whether the trade was worth it depends on Germany staying broken.
- **Structural effects (setup or map):**
  - France is open to Germany by land and the Allies by sea, and turn order lets the US answer Germany within the round: it has flipped every turn since round 4.
  - Paired artillery makes an attacking stack stronger than the same stack defending, so reinforcing a contested VP only raises the price.
  - Allies in one territory defend together but attack separately, so a joint landing is strong only until it is hit.
  - A territory emptied by mutual destruction stays with the defender: Iran is Japanese and empty, an open road from India's 5 tanks to Caucasus or Turkey.
- **Flagged as unfair or broken:**
  - Japan: naming three ships for the Turkey bombardment also pulled in the Black Sea cruiser and used its support move.
  - UK: transports that have used both moves can still load and unload in support moves (possible loophole).
  - Swingy: a lone tank in Iran (2 hits, defends at 5) killed 3 Russian units at 96% attacker odds.
  - Tooling: `moves` shows no transport load-and-land reach and no aircraft landing zones; `map` with no location prints "undefined" and `help` does not say a location is needed; `plan` gives only endPhase after a purchase and lists research as advice; `odds` works only after an attack is declared; Sahara's "impassable to armies" shows on some borders only.
- **Bot-improvement candidates (player beat the bot's plan):**
  - Germany: attack an adjacent enemy VP at 90% or better odds with every unit in reach before any non-VP target (the bot sent one tank to South Africa and ended the phase). Second miss on this rule after round 4.
  - Russia: when enemy tanks sit next to a VP you hold, attack them if odds are 80% or better before any attack on a distant VP (the bot chose Italy and ignored 4 tanks beside Caucasus).
  - US: buy ground units up to the capacity of transports returning empty before buying aircraft or research; leave a bomber out of a battle already at 100%; land aircraft where no enemy ground unit can reach.
  - Japan: skip a naval raid when the enemy fleet in range can sink the survivors; hold an even-odds attack until the stack reaches 70%.

## Round 6
- **Score:** VP Axis 8 / Allies 6 (win at 10), unchanged from round 5 after touching 9/5 twice mid-round. Income J 53, G 23, B 20, A 25, R 32: Axis 76, Allies 77. No power was stuck; round 7 opens with Japan in research.
- **Japan (aggressive, trading badly):** took Caucasus with 5 tanks and 3 aircraft but lost 4 tanks (32 credits against 15 expected), and the last tank died to Russia the same round. Took Siberia with 13 units for 4 infantry; 9 units there face 10 infantry in Urals. 5 new tanks in India, fleet in the E. Mediterranean.
- **US (ramp working, one round late):** cleared France from the air (81%) for 1 fighter but could not occupy it. 7 infantry and 3 artillery sit on 5 transports in W. Approaches for round 7. Income fell 30 to 25.
- **UK (the glue):** took Italy (VP) by sea at 100% for 2 infantry, the swing that kept Germany's France capture from being a 10th VP. Income 16 to 20. Its France reinforcement died there.
- **Germany (worn down to a shell):** retook France with 11 units, lost 7 infantry (21 credits against 11 expected), then lost the 4 survivors to US aircraft. Berlin holds 2 infantry, 3 artillery, 1 AA gun, with 5 Russian tanks next door in Danube.
- **Russia (holding, fun):** retook Caucasus at 100% for 1 infantry and blocked Iran with 1 artillery. The Berlin strike (62%) failed: 4 units lost for 2 infantry, tanks retreated.
- **What decided the round:** the UK's Italy landing. Every Axis gain was answered inside the round: Caucasus by Russia, France by US aircraft. Germany and Japan paid about 85 credits for no net VP.
- **Skill effects (player mistakes):**
  - Russia passed up empty France: 1 infantry from Danube was a free VP and 5 income (7/7). It struck Berlin at 62% instead and left Poland, Ukraine and Turkey empty.
  - Japan sent 5 tanks into Caucasus with no infantry to absorb hits, the same error as Turkey in round 5.
  - Germany spent its whole army on France a third time, knowing the US answers in the same round; Berlin is now open.
  - The US moved its army one turn after the air strike, so France was cleared with nothing to occupy it.
- **Structural effects (setup or map):**
  - France has flipped every round since round 4. The US moves right after Germany and before the round-end check, so a German 10th VP there cannot hold.
  - Air alone clears a VP but cannot take it, so an emptied France stays German.
  - A single 5-credit unit in an empty territory stops a whole tank stack (Iran again).
  - Transports load in support moves and still sail 2 zones: Canada to W. Approaches in one turn (US called it generous).
- **Flagged as unfair or broken:**
  - Swingy dice: Caucasus defenders rolled 6 hits from 8 units in round 1 (about 3 expected); Germany rolled 0 hits in France round 1.
  - Tooling: `plan` gives only endPhase with a 100% attack on an adjacent enemy VP available (UK and Germany, a repeat) and shows only the current phase; `odds` with no location prints "undefined: attacker wins 0%" and works only after an attack is declared; `map` with no location prints "undefined"; `moves` shows transport reach only after loading.
- **Bot-improvement candidates (player beat the bot's plan):**
  - UK and Germany: attack an adjacent or sea-reachable enemy VP at 90% or better before any non-VP move (the bot sent the UK to empty Denmark and gave Germany only endPhase). Third round running.
  - Any power: walk 1 unit into an empty enemy VP in reach before any other attack (Russia and France; the bot was not checked here).
  - Japan: keep the fleet where it covers a friendly VP that has no garrison (the bot withdrew it to the Arabian Sea, uncovering Egypt). Its mixed buy against the massed tanks is unproven: the tanks died.
  - Russia: put 1 unit in each empty territory on an enemy tank stack's path to a VP (Iran) before buying an AA gun.

## Round 7
- **Score:** VP Axis 6 / Allies 8 (win at 10), from 8/6; it touched 9/5 twice mid-round. Income J 52, G 4, B 16, A 37, R 39: Axis 56, Allies 92. No power was stuck; round 8 opens with Japan in research. (Germany's player reported income 9; the state shows 4.)
- **Japan (aggressive, overextended):** took Italy by sea (3 tanks, bomber, 4-ship bombardment) and Iran (2 tanks) with no losses, then lost all 5 tanks to Russia and 5 units in Alaska to the US. 5 new tanks in India face 4 Russian units in Iran; Siberia holds 11 units against 14 infantry in Urals.
- **US (ramp paid off):** landed 10 units in Berlin; 2 artillery survived a forecast 100% fight. Looted 14, banked 57, income 25 to 37. Retook Alaska for 1 infantry. 4 infantry afloat for round 8.
- **UK (the glue, weaker turn):** walked 1 infantry into France, then lost 4 infantry on a 21% Berlin landing that killed 2. Income 20 to 16; 3 transports sunk by Japan.
- **Germany (finished):** capital, facility and 14 credits lost; 1 tank left in Turkey, 15 credits it cannot deploy. Retook France at 94% and lost it again within the round.
- **Russia (holding, fun, now on the attack):** took Italy (4 tanks against 3, lost 2), walked 1 tank into empty France, cleared Iran for 1 infantry. Income 32 to 39; holds France, Italy, Poland and Danube.
- **What decided the round:** the US Berlin landing, then Russia moving last and taking two VPs (Italy, France) that nobody could answer before the round-end check.
- **Skill effects (player mistakes):**
  - Germany garrisoned France with 2 artillery as a "decoy" instead of adding them to Berlin; the US ignored it and Berlin fell with 2 attackers left.
  - The UK's 21% Berlin landing traded 12 credits for 6; the 2 kills did help the US, whose fight ended with 2 survivors.
  - Japan left 3 unescorted tanks in Italy beside 5 Russian tanks, and 2 in Iran beside the Caucasus stack: 5 tanks (about 30 credits) for a VP held half a round.
  - The US cleared France with only 2 land units, both lost, so it could not occupy; Russia collected the VP instead.
- **Structural effects (setup or map):**
  - Berlin is attacked by UK, US and Russia between German turns; 23 credits buys 7 units and cannot keep up.
  - A power that loses its only facility keeps credits but cannot deploy, so Germany is out in round 7 of 16.
  - Russia moves last before the VP check; France flipped four times this round (UK, Germany, emptied by the US, Russia).
  - Four-ship bombardment killed 3 of 4 defenders before round 1; one tank per transport limits Japan's landings.
- **Flagged as unfair or broken:**
  - Germany: three enemy turns on Berlin per round feels unrecoverable. US: facility-loss rule "very punishing".
  - Swingy dice: 0 hits from 3 bombardment shots on Berlin; German defenders rolled 4 hits in round 1 (3 expected).
  - Tooling: `plan` missed the adjacent VP attack again (Germany); `moves` prints "none of your units there" for a unit id and does not show transports sailing on to Germany; `deploy` ignores "n" silently; `help` omits automatic bombardment.
- **Bot-improvement candidates (player beat the bot's plan):**
  - US: when a loaded fleet can reach an enemy capital at 90% or better, land everything there before any other VP (the bot split between Italy and France).
  - Japan: land on an enemy VP beside the fleet at 95% or better before any non-VP attack (the bot never took Italy), but only if the landed units survive the reply.
  - Germany and Russia: attack an adjacent enemy VP at 90% or better, and walk 1 unit into an empty enemy VP, before ending combat (the bot gave Germany only endPhase and Russia skipped France). Fourth round running.
  - Russia: attack enemy tanks beside a held VP at 90% or better (Iran at 96%) in the same turn as the VP attack, and send only the tanks needed for 95% (4 of 5 to Italy).

## Round 8
- **Score:** VP Axis 6 / Allies 8 (win at 10), unchanged all round. Income J 54, G 3, B 15, A 37, R 42: Axis 57, Allies 94. No power was stuck; round 9 opens with Japan in research. (Japan reported income 56; that is its bank, the state shows 54.)
- **Japan (aggressive, bleeding material):** retook Iran with 5 tanks (lost 1), took Australia, and emptied Berlin from the air at 99%. Then lost the bomber and 2 fighters in Denmark and all 4 Iran tanks. 13 infantry and 2 artillery in Siberia and 5 new tanks in India are its remaining land threat; the fleet sits idle in the E. Mediterranean.
- **US (ramp complete):** built 5 tanks and 1 infantry in captured Berlin, 4 infantry into France, 7 aircraft massed in Moscow, 9 transports in W. Approaches, 2 new Pacific transports beside 7 units in Alaska. No attacks.
- **UK (the glue, best turn of the game):** landed 4 units on Denmark at 86% and killed 33 credits of Japanese aircraft for 2 infantry, then ferried 2 infantry into empty Berlin to block the German tank.
- **Germany (eliminated in practice):** no units, no capital, income 3. Spent its 15 credits on a facility in empty Egypt (builds 2). Its last tank died in Danube.
- **Russia (holding, fun, on the attack):** won all three fights: Iran (4 tanks against 4, 82%, lost 2), Danube, and neutral Kazakhstan (lost 3 infantry). Income 39 to 42. 3 tanks near empty Egypt, 13 units beside Interior China (1 infantry) and empty Coastal China.
- **What decided the round:** the UK's Berlin garrison plus Germany's botched blitz kept the capital Allied, and Russia destroyed Japan's tanks for the second round running. Allies need 2 VP and three Axis VPs (Egypt, Coastal China, Interior China) hold 1 unit between them.
- **Skill effects (player mistakes):**
  - Germany sent the Berlin blitz as two moves, so the tank stopped in Danube: a 41% shot at the capital and 28 credits never rolled. Player error, not a balance signal.
  - Japan landed 3 aircraft in Denmark with no ground cover beside UK transports (33 credits lost), and again left tanks in Iran inside Russian tank range.
  - Japan left Egypt, Coastal China and Indonesia empty while holding 13 infantry in Siberia; Russia left Italy and Caucasus empty beside Japan's fleet.
- **Structural effects (setup or map):**
  - A captured capital hands over its 11-unit facility: the US now builds tanks in Berlin. Germany stays in the turn order with nothing to move.
  - Losing the only facility costs a full 15 credits to replace at income 3 to 6; there is no way back.
- **Flagged as unfair or broken:**
  - Rules: entering an empty enemy territory silently ends a tank's move and `help` does not say so; the neutral fee is charged at declaration, so credits must be held back at purchase.
  - Tooling: transport plus cargo in one move gives a wrong error ("W. Approaches doesn't border North Sea"); `moves` lists shellable coasts where the order has no effect and says "none of your units there" for unit ids; `map` with no location prints "undefined"; `plan` shows one phase; `odds` needs a declared attack.
- **Bot-improvement candidates (player beat the bot's plan):**
  - UK: land on enemy aircraft that have no ground units with them at 80% or better before ending combat (the bot planned only endPhase; fifth round of a missed adjacent attack). Buy land units, not ships, while transports sit idle.
  - UK and US: put at least 2 units in an empty friendly capital that an enemy unit can reach.
  - Japan: when aircraft alone can empty an enemy-held allied capital at 95% or better and an ally can walk in, do it, but land the aircraft out of enemy landing range.
  - Germany: route a blitz through empty territory to the final target as one move (the bot stopped in Danube).
  - US: keep aircraft in one stack out of enemy fleet range (the bot split them three ways, bombers to Italy). Russia: buy tanks when an enemy VP with 1 defender or fewer is two moves from a facility (the bot wanted 5 artillery).

## Round 9
- **Score:** VP Axis 4 / Allies 10: Allies win. Income J 53, G 1, B 17, A 37, R 43: Axis 54, Allies 97. No power was stuck; the save stops in Russia's deploy phase with the winner set. (Japan reported 58 and Germany 3; those were before the round's losses.)
- **Japan (aggressive to the end, 80 credits unspent):** 13 infantry and 2 artillery took Urals, killing 7 units for 3 infantry and looting 21 of Russia's 42 credits. 3 tanks retook Iran. Interior China was raised to 7 units and Coastal China to 4, but Egypt got nothing.
- **US (ramp complete, set up the win):** 3 bombers emptied Egypt at 98% (lost 1), 4 fighters killed both Iran tanks at 89% (lost 2), and 4 units retook Kamchatka. 5 more tanks built in Berlin.
- **UK (the glue):** no attacks. Ferried 4 units into Moscow against the Urals stack, which freed Russia's Kazakhstan army to attack, and refilled the transports.
- **Germany (eliminated in practice):** 6 credits bought 2 infantry for Egypt; both died to bombers the same round. Income is now 1.
- **Russia (holding, fun, closed the game):** one tank blitzed Turkey, Levant, Egypt; 10 infantry and 3 tanks took Interior China from 7 defenders, with 4 infantry and 3 tanks left.
- **What decided the round:** a three-power sequence the Axis could not answer. The UK covered Moscow, the US emptied Egypt from the air, and Russia, moving last, walked into both VPs just before the VP check.
- **Skill effects (player mistakes):**
  - Japan banked 80 credits and spent 5 units on Urals, a non-VP, while Egypt, two VPs from defeat, relied on Germany's 2 infantry. Its battle fleet and 3 transports sat beside Egypt and landed nothing.
  - Japan defended Interior China with 7 units against a visible 13-unit stack next door, and left tanks in Iran inside enemy range for the third round running.
  - UK misjudged sea distance and left Italy empty; it did not cost anything.
- **Structural effects (setup or map):**
  - Russia moves last, immediately before the VP check, so a final-turn VP grab has no Axis reply. All three Allied powers also move between Germany's deploy and that check.
  - Aircraft can empty a VP that an ally then walks into: 2 infantry (all Germany can afford at income 3) is no defence against 3 bombers.
  - A power without its capital stays in the turn order with no real decisions, while its 11-unit facility builds for the captor.
- **Flagged as unfair or broken:**
  - Japan: capturing a builds-3 facility looted half of Russia's bank. Germany and UK: Germany's turns are hollow; the UK at 15 income is a ferry service. Russia: last-mover advantage at the VP check.
  - Tooling: `map` and `odds` with no location print "undefined" (odds lumps all battles, 0%); `moves` with no location prints "none of your units there"; `plan` shows one phase.
- **Bot-improvement candidates (player beat the bot's plan):**
  - Russia: if capturing the available VPs this turn reaches 10, attack those first with everything that keeps odds at 95% or better (the bot sent 3 tanks to Manchuria and skipped Interior China, ending on 9).
  - US: when an ally moving later can reach an enemy VP, use aircraft to empty it at 90% or better before any non-VP target (the bot bombed transports in the Arabian Sea).
  - UK: garrison a VP capital that an enemy stack borders before landing in non-VP territory (the bot landed 2 units in Siberia); buy infantry while transports have empty slots.
  - Japan: attack enemy tanks adjacent to two of your VPs at 80% or better (the bot left Iran alone). Still missing: never end a turn with an own-side VP empty when the enemy is 2 VP from winning.

## Result
**Allies win in round 9 of 16, by reaching 10 VP (Axis 4).**
1. Germany was strong early but lost Berlin; from then the US built up to 11 units a turn in the captured facility while Germany lived on 1 to 3 income.
2. Japan carried the Axis alone: it took India, Australia, Urals and Iran repeatedly, but lost its aircraft in Denmark and three waves of tanks in Iran.
3. By round 8 the Allies held 8 VP and out-earned the Axis 94 to 57; three Axis VPs had almost no defenders.
4. In round 9 Japan spent its strength on Urals and banked 80 credits; the UK covered Moscow and US bombers emptied Egypt.
5. Russia, moving last, blitzed one tank into Egypt and took Interior China with 13 units, taking the score from 8 to 10 with no Axis reply.
