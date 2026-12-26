# Observer log: seed 811, 0.4.8 release candidate (release/0.4.8 30baefe; frozen bot; Moscow 12, Urals 6, Siberia 5, Egypt 3 infantry)

## Round 1

**Score:** VP Axis 7, Allies 7 (win at 10). Income: Japan 31 (40 banked), UK 28, Germany 31 (36 banked), US 26, Russia 30. Axis 62, Allies 84.
**Tracking**
- Japan: aggressive as intended. Took 4 territories, 2 of them VPs (Interior China, Indonesia), peaked at 39 income, then lost Manchuria and Korea (back to 31).
- US: slow ramp. Took Mexico and Brazil (21 to 26); 17 land units and 3 transports in the east, nothing reaches Europe before round 3.
- UK: not the glue yet. Atlantic fleet gone (battleship, carrier, 2 fighters, cruiser, destroyer, transport); 1 cruiser and 1 submarine left. The Burma stack (8 infantry, 1 artillery, 1 tank) is its only lever.
- Germany: strong at sea, already wearing down on land. Lost Ukraine, Norway, Finland, 5 submarines, its transport and a fighter; 6 tanks intact in Poland.
- Russia: holding and clearly fun. Four attacks won, income 16 to 30, Caucasus reinforced.
**What decided the round:** Russia's counterattacks (Ukraine, Norway, Finland, Manchuria, Korea) cancelled Japan's neutral grabs, and 3 German submarines sank the unescorted UK carrier group.
**Skill effects (player mistakes)**
- Japan left Korea empty and Manchuria at 5 units beside 8 Russian infantry: cost 8 income.
- Germany left 2 tanks alone in Ukraine, token garrisons in Norway and Finland, and lost the Baltic States attack at 86%.
- UK parked a damaged battleship, carrier and 2 fighters with no destroyer, and lost a cruiser to a lone submarine.
**Structural effects (setup or map)**
- Japan reaches 2 neutral VPs on turn 1 for 3 credits each against 3 infantry; Axis is at 7 of 10 VP before any Ally moves (flagged by Japan, UK, US).
- The 3-credit neutral fee pays back in 1 to 2 turns (Mexico, Brazil, Turkey); every human took neutrals, the bot takes none.
- Russia can nearly double its income in round 1 at 95-100% odds when the Axis border is thin (flagged by Russia; partly Axis play).
- Fighters cannot hit submarines, so a carrier group with no destroyer dies to them (expected loss 4 credits against 35). Swingy, and not in `help`.
**Flagged as broken (tooling, not rules):** `map`, `moves` and `odds` with no region print "undefined" or nothing; `odds` showed the submarine strike on the carrier as 0%.
**Bot-improvement candidates**
- Neutrals: attack when win odds are at least 75% and the territory repays the fee within 2 turns or is a VP (Indonesia, Mexico, Brazil, Turkey).
- Japan: skip 1-credit Russian raids when the same units can take a VP. Germany: keep tanks out of a territory where the enemy counterattack wins 90%+, and send submarines at capital ships with no destroyer.
- Russia: walk a spare infantry into any empty enemy territory (Korea, +3); buy infantry and artillery, not tanks, when a 95%+ retake is on offer; keep forward garrisons.

## Round 2

**Score:** VP Axis 7, Allies 7 (win at 10). Income: Japan 36 (45 banked), UK 31, Germany 35, US 28, Russia 15. Axis 71, Allies 74 (round 1: 62 to 84).
**Tracking**
- Japan: aggressive, and it overreached. Retook Manchuria and Korea, took Malaya and built a Coastal China factory (peak 40), then lost its whole land air force and the Interior China VP. No bomber, 2 new fighters, mainland held by 5 units.
- US: slow ramp as intended. Took Argentina (26 to 28); 6 land units with battleship and carrier are at Grand Banks, first landing possible in round 3, 3 more transports behind.
- UK: became the glue this round. The Burma stack took Interior China (VP, 28 to 31), destroying about 73 credits for 29. Only 2 tanks hold it, and India has 5 land units.
- Germany: strong early, not worn down yet. Won all three attacks (Ukraine, Baltic States, Caucasus VP), 31 to 35, 6 tanks intact beside Moscow. No navy left to speak of, and France holds 4 units against the US landing.
- Russia: holding, less fun. Income 30 to 15, no attack possible, everything pulled into Moscow (17 infantry, 5 artillery, 3 tanks, 2 AA). Norway, Finland, Urals and Far East are empty.
**What decided the round:** two VP swaps that cancelled out (UK took Interior China, Germany took Caucasus), and Germany killing 15 Russian units for 5, which halved Russia's income.
**Skill effects (player mistakes)**
- Japan parked 3 fighters and the bomber in Interior China beside 10 British units, and left Coastal China (VP, new factory) and Indochina empty.
- Russia's round 1 forward stacks (Ukraine 9 units, Caucasus 6) sat in reach of Germany's full army and were all wiped out.
- US sent the Panama cruiser to the Peru Current for a bombardment that never happened (partly a tooling fault, below).
**Structural effects (setup or map)**
- Eastern front swings are very large: Russia went 16, 30, 15 in two rounds, and all five forward garrisons that were attacked died (flagged by Germany and Russia).
- Moscow builds 5 a turn with 6 German tanks adjacent, so Russia's only real option is to turtle from round 2 (flagged by Russia).
- Empty territories pay full income, so stripping Norway and Finland costs nothing while Germany has no transport (flagged by Russia).
- Eastern US to the UK is 3 sea zones and transports move 2, so no US landing before round 3 (flagged by US). Neutrals stay near-free income (Argentina +2 a turn for 3 credits).
**Flagged as broken (tooling, not rules):** `moves` lists land regions for ships, and a cruiser "moved" to Argentina returned ok but stopped in the Peru Current without bombarding; `bombardTarget` is missing from `help`; `moves` shows no friendly destinations during attack moves; `map` with no region still prints "undefined". Nobody flagged a rule as unfair.
**Bot-improvement candidates**
- Aircraft landing (Japan, Germany): never end a turn with aircraft in a territory the enemy can attack at 60%+ odds; the bot shared Japan's error class (planes onto a lone destroyer, a fighter to Siberia). UK rule: attack when odds are 85%+ and enemy losses are worth 2x own.
- Japan: retake a territory worth 3+ income at 90%+ odds before any 1-credit raid or new transport buy.
- Germany: after land attacks are declared, cancel naval sorties and commit aircraft to the land battle with the highest VP or kill value.
- US: keep all transports in the Atlantic until the first European landing. Russia: when the capital is adjacent to an enemy stack it cannot beat, buy by hits per build slot (tanks, infantry), not AA.

## Round 3

**Score:** VP Axis 7, Allies 7 (win at 10). Income: Japan 39 (43 banked), UK 31, Germany 36, US 28, Russia 12 (13 banked). Axis 75, Allies 71 (round 2: 71 to 74). No power was stuck mid-turn; round 4 opens with Japan.
**Tracking**
- Japan: aggressive, and trading rather than gaining. Won all three attacks (Interior China VP, neutral Borneo +2, Arabian Sea) and walked into the Far East, peaking at 43 and VP 8-6, then lost Interior China again and both tanks. Coastal China now holds 7 land units and 2 fighters.
- US: slow ramp, still no battle in three rounds. 6 land units and a fighter are in the UK, 6 more are loaded at Grand Banks, 9 transports are in the Atlantic; a 12-unit France landing is set for round 4.
- UK: the glue again. Retook Interior China (VP) at 1 infantry for 2 tanks, which undid Japan's whole VP gain. India has 2 fighters, 2 tanks, 2 infantry; the 12-unit home army is still idle.
- Germany: strong, not yet wearing down. One cheap attack (Volga, 35 to 36); 24 units with 9 tanks sit in Ukraine, France is up to 8 units and a fighter, and 4 units are in Turkey for Levant then Egypt.
- Russia: holding, and the least fun seat. Income 12, one naval trade, 34 units in Moscow. Its own estimate is that a full German attack in round 4 wins about 62%.
**What decided the round:** nothing moved the score. Interior China changed hands twice more (four times in two rounds), and Germany and Russia both declined the Moscow fight, so the round was a build-up for round 4 (France landing, Moscow, Interior China).
**Skill effects (player mistakes)**
- Japan held a recaptured VP with 2 tanks (1 damaged) beside the Burma and India stack, the same thin garrison it had just beaten, and lost 16 credits of tanks for 3. It also paid a cruiser and destroyer for the Arabian Sea, then lost the surviving cruiser to one Russian destroyer.
- US ruled out Iberia without running `odds`. UK has bought no transports, so 12 home units have not moved in three rounds.
- Russia and Germany both played the Moscow standoff correctly on their own numbers (42% for a Russian all-in on Ukraine).
**Structural effects (setup or map)**
- Interior China is a VP that neither side can hold: whoever attacks wins against the survivors of the last battle (flagged by UK and Japan).
- Moscow at 12 income against Germany's 36 leaves Russia one sensible play, turtling (flagged by Russia); Germany calls the same stack a turtle nobody can profitably break. The 0.4.8 Moscow 12 setup has held it through round 3.
- The US cannot land a decisive force before round 4 (3 sea zones, transports move 2), so it has no fight in rounds 1 to 3 (flagged by US).
- Empty territories and lightly held neutrals are near-free income: Far East +1 unopposed, Borneo +2 for 3 credits (flagged by Japan). Germany moves right after the UK, so unescorted UK transports die before loading (flagged by UK).
**Flagged as broken (tooling, not rules):** a carrier transport that unloads in attack moves cannot reposition later, and `help` does not say so; `moves` still lists land regions for ships; `odds` and `map` with no region print "undefined"; `map` with an unknown id prints an empty region. Nobody flagged a rule as unfair.
**Bot-improvement candidates**
- All five players skipped the bot's research roll and mobile AA gun. Rule: no research or AA purchase while any front has a battle within 2 turns that more land units would swing.
- Russia: when the capital is adjacent to a larger enemy stack, fill every build slot with infantry (most hits and defence per slot), and stay in if detaching 4 or more units lifts the enemy's capital odds above 50%.
- Russia, navy: trade a spare destroyer for a lone enemy ship that is closing a Lend-Lease route.
- Japan: add adjacent spare infantry to any attack as first losses, bombard every amphibious assault, and deploy the full factory quota to the mainland factory while a VP is contested next to it.
- Aircraft landing (UK, Japan): land in the nearest territory no enemy can attack this round, not beside an enemy stack (the bot chose Volga and Interior China).
- US: buy transports and escorts until the land units waiting at home fit in one lift, and keep every warship in the Atlantic until the first landing.

## Round 4
**VP:** Axis 6 / Allies 8 (was 8 / 6). **Income:** Japan 43, UK 27, Germany 31, US 37, Russia 7. Game continues; round 5 has started (Japan, research).
**Tracking**
- Japan, aggressive: on profile. Retook Interior China, has both carriers, the battleship and 3 part-loaded transports aimed at India for round 5. Burma fell to it and was retaken by the UK the same round.
- US, slow ramp: ramp is over. First landing took France (10 land units, 3 fighters, bombardment) and Italy with one spare transport; a third wave of 6 units is one turn out.
- UK, the glue: on profile. Retook Burma to block the road to India, stacked India (9 units, 2 fighters) and bought its first 2 transports for a round 5 reinforcement of France.
- Germany, strong then wearing down: the wear arrived in one round. Income 36 to 31, France and Italy lost, and the eastern army is down to one bomber. It still took Urals and looted 6.
- Russia, holding and fun: no longer holding. Income 7, Moscow has 2 infantry and 2 AA against 2 infantry, 1 tank and a bomber in reach.
**What decided the round:** the US landing (a 4-VP swing) and the Ukraine battle. Russia attacked 33 units into 30 at 50% and lost in round 9 with one German bomber left; both armies are gone (Germany about 154 credits, Russia 124).
**Skill effects (player mistakes)**
- Germany spent all 36 credits, so it could not pay the 3-credit neutral fee and lost the Levant attack (Egypt slips to about round 6). It left Italy on 1 infantry and Poland and Danube empty, and stranded 1 infantry aboard by trying to split a transport.
- Russia fought rounds 3 to 9 in one `all` command at 89%, with no recheck and no retreat considered. UK left 5 credits unspent by budgeting transports at 7 (it pays 5, imperial shipping, in `ruleConstants.ts`).
- Germany declining Moscow at about 68% under winter was sound; it turned Russia's Ukraine odds from 88% to 16% on its own numbers, though the tool gave Russia 50%.
**Structural effects (setup or map)**
- Russia at 7 income against Germany's 31 has two options by round 4, a coin-flip or a slow death (flagged by Russia). Winter defence covers round 4 only, so waiting was worse. The 0.4.8 Moscow 12 setup bought one more round, not a different outcome.
- Interior China changed hands again, and Burma twice in one round: Japan's Bay of Bengal fleet bombards free and the UK has no navy to answer (flagged by Japan and UK).
- The UK moves between the US and Germany, so a US landing is reinforced before any counterattack (flagged by US as favouring the Allies).
**Flagged as unfair or broken:** no rule. Tooling: `help` omits the UK transport price, the one-territory unload limit, the extra-shore load cost and the winter bonus; `odds` does not say whether bombardment is counted; `deploy` ignores "n" but replies "ok"; `map` with no region prints "undefined"; loot arrives after attack moves, so it cannot pay a same-turn neutral fee.
**Bot-improvement candidates**
- All five again skipped the bot's research roll and mobile AA gun (same rule as round 3).
- US: when an enemy VP within transport range holds 1 unit or fewer, send one spare transport at it in the same turn as the main landing; keep the battleship with the landing to bombard and screen, and do not detach the fleet (the bot wanted the Baltic).
- UK: retake a 1 to 2 unit blocker territory on the only land road to a VP when odds are above 70%, and land the fighters on that VP (the bot made no attack and sent them to the Urals).
- Germany: keep the cheapest pending neutral fee unspent in the purchase phase; garrison any VP within 2 sea zones of loaded enemy transports with at least 3 units.
- Russia: if the capital's odds of falling next round exceed 90% and an all-in is at 40% or better, attack this round, and recheck odds each combat round.

## Round 5
**VP:** Axis 7 / Allies 7 (was 6 / 8; 8 / 6 mid-round before the US retook Italy). **Income:** Japan 46, UK 26, Germany 34, US 37, Russia 1 (capital lost). Game continues; round 6 has started (Japan, research).
**Tracking**
- Japan, aggressive: on profile but overreached. Took Burma and neutral Thailand, then lost the India assault (62% forecast): 7 land units and 3 fighters gone. 4 tanks, 1 artillery and 3 fighters remain against India's 2 infantry.
- US, slow ramp: now the Allied engine. Retook Italy, sank the German Baltic fleet, put 6 more units and a facility in France (13 Allied land units, 2 fighters).
- UK, the glue: on profile but stretched. Shipped 4 units to France and killed the Ukraine bomber; India is down to 2 infantry and judged lost.
- Germany, strong then wearing down: took Moscow (94%) and Italy, then lost Italy and its whole Baltic fleet the same round. 19 units sit in Germany, with 43 banked, for France in round 6.
- Russia, holding and fun: neither. Capital lost before its turn; one submarine, 6 credits, 1 income, no facility.
**What decided the round:** Moscow fell to 6 units because round 4's Ukraine all-in left it 2 infantry; the US retook Italy before the end-of-round VP check, so Germany's two captures netted one VP.
**Skill effects (player mistakes)**
- Japan attacked a VP with AA at 62% and committed all 4 fighters; AA shot down 2 and a third was lost in the fight. Waiting a round for the Burma and Thailand tanks would have given a far better attack.
- UK landed its surviving fighter in Moscow at 94% to fall, and it died there. Emptying India of fighters conceded the VP rather than making Japan pay again.
- Germany took Italy with 3 artillery and no infantry screen, so one US transport retook it; it left the Baltic fleet in reach of a battleship and 2 fighters and lost cruiser, destroyer and transport.
**Structural effects (setup or map)**
- Russia without a capital has no decisions: 1 income, the mass levy needs a facility, a facility costs 15 (flagged by Russia as a dull seat from round 5 of 16). The Moscow 12 setup delayed the fall to round 5, not beyond.
- India cannot be held once 2 carriers and a battleship sit in Bengal: 5-build cap, no UK navy there (flagged by UK).
- Turn order: the US moves after Germany and VP counts at round end, so the US can retake a VP before it scores (flagged by US as favouring the Allies).
- A retaken Moscow would not bring back Caucasus, so the Allied path to 10 runs through empty Interior China or Indonesia.
**Flagged as unfair or broken:** no rule. Transports that unload cannot move that turn (Japan, second time). Tooling: an attack move with a warship bound for an empty sea zone rejects the whole group without naming the ship; `odds` and `map` with no region print "undefined"; `moves` with no region says "none of your units there"; `odds` does not say if bombardment counts; `help` omits the UK transport price and the two-heavy-units transport limit.
**Bot-improvement candidates**
- All five skipped research and the mobile AA gun again (same rule as rounds 3 and 4).
- Germany: when an enemy capital holds 3 or fewer defenders, route every unit in reach (transport cargo, adjacent garrisons) to it before any side target, and keep the cruiser for bombardment rather than a submarine hunt (81% rose to 94%; the bot sent the transport to Finland).
- US: once a beachhead VP holds 8 or more land units and reinforcements take 2 or more turns by sea, buy a facility there instead of a transport; retake any VP held by units with no infantry in the same round it falls.
- UK: when a VP's fall next round is above 90% whatever is deployed, deploy only a 2-infantry blocker there and send the rest to the contested front (the bot bought 3 transports and 2 AA guns and attacked neutral Iberia).
- Japan: concentrate on one VP rather than raids (the bot spread to Siberia and Australia), but do not commit fighters against AA below about 75%; wait for the next wave.

## Round 6
**VP:** Axis 8 / Allies 6 (was 7 / 7; 9 / 5 after Japan and through Germany's turn, one short of an Axis win). **Income:** Japan 53 (69 banked), UK 21 (26), Germany 21 (9), US 43 (63), Russia 10 (19). Game continues; round 7 has started (Japan, research). No power was stuck mid-turn.
**Tracking**
- Japan, aggressive: fully on profile and now the whole Axis threat. Took India and Egypt in one turn at 100% with no losses; 4 tanks sit in Egypt, the fleet in the Red Sea, 4 new fighters in Coastal China.
- US, slow ramp: ramped. Richest Allied power, retook Moscow by sea, took Danube and Norway, added 2 fighters to France; 6 more units at sea.
- UK, the glue: on profile. Lost India and Egypt and its 15 banked, but its 6 units into France (two loads on US transports) cut Germany's odds there from about 82% to under 10%.
- Germany, strong then wearing down: worn down. Income 34 to 21, looted twice (16 and 8), Moscow, Urals, Danube and Norway lost; 23 units sit in Germany with 9 credits.
- Russia, holding and fun: back in play but thin. Capital restored by the US, took Urals with the levy infantry; 10 income, 3 infantry, few decisions.
**What decided the round:** the UK moved before Germany and stacked France, so Germany had no VP to take at 9; then the US landed on Moscow, which Germany had left with 6 infantry and no Baltic navy.
**Skill effects (player mistakes)**
- Germany garrisoned Moscow with 6 infantry in bombardment reach of a 4-transport US fleet, and deployed 2 more there instead of at home; it cost a VP, 16 credits and Russia's return. Its blockers of 1 infantry in Danube and Poland's 3 units did not hold the Italy road.
- UK left Egypt at 5 infantry with no AA or fighter against a known 2-carrier fleet; it could not afford more after the India loot, so this is partly structural.
- US holds Italy with 2 artillery and no infantry, the same error it punished Germany for in round 5; Japan's 4 tanks in Egypt can reach it through Suez in round 7.
**Structural effects (setup or map)**
- Thailand and Burma tanks boarding in Bengal and landing in Egypt in one turn is a very long reach, and the UK has no fleet east of Suez to contest it (flagged by Japan and UK). Egypt +1 infantry made no difference: 5 infantry fell at 100%.
- Turn order again: the US moves after Germany and before the VP check, and the UK reinforces France before Germany can attack (flagged by Germany).
- Capital recapture is a large swing: half the occupier's bank looted plus full restoration (flagged by US). Loot arrives after the purchase phase, so Russia could not spend it (flagged by Russia).
**Flagged as unfair or broken:** no rule. UK: capital-style loot on India takes the bank as well as the income; borrowing allied transports is legal but strong and absent from `help`; `state` does not show which transports have unloaded. US: a mixed ship and aircraft group move to land fails with only "Unit can't reach"; ships must sail first, then be sent to bombard. Japan: `map` with no region still prints "undefined".
**Bot-improvement candidates**
- All five skipped research and the mobile AA gun again (same rule as rounds 3 to 5).
- Japan: when the front is 3 or more moves from the nearest facility, buy fighters over infantry, and move carriers with the invasion fleet rather than leaving them in the staging sea (the bot kept them in Bengal).
- UK: when the enemy is 1 VP short, send every unit in transport range, on idle allied transports too, to the VP whose fall odds are highest before any raid; raid only empty territories with infantry (the bot split tanks to Poland and Norway and sent nothing to France).
- US: if an enemy-held capital within one sea move holds no fighters or AA and odds exceed 90%, land on it with the infantry already ashore and replace them with this turn's deployment (the bot bought tanks and an AA gun and planned research).
- Germany: keep a 1-infantry blocker on each road to the capital stack rather than emptying them (the bot pulled Denmark and Danube in); Russia: buy infantry over artillery when the only job is holding the capital, and take the facility territory the enemy cannot reach back.

## Round 7
**ROUND NOT PLAYED: Japan is soft-locked in its attack moves (combat_move); UK, Germany, US and Russia have not moved.** The observer ran `bot turn --as J` as instructed; it stopped at its first action (destroyer u276 to W. Mediterranean) with "Only in the combat phase" and left the save byte-identical. The save needs a harness fix before round 7 can go on.
**VP:** Axis 8 / Allies 6 (unchanged). **Income:** Japan 54 (1 banked), UK 20 (26), Germany 21 (9), US 43 (63), Russia 10 (19). Japan spent 68 on 4 fighters, 2 transports, 1 tank, 2 infantry; none deployed.
**Tracking** (Japan's partial turn only; the other four are as at the end of round 6)
- Japan, aggressive: on profile. Took empty East Africa; Italy (3 tanks, battleship, fighter against 2 US artillery) and Turkey (tank, cruiser, 2 fighters against 1 UK tank) are declared at 100% and not fought. Italy would make it Axis 9.
- US, slow ramp: no move. Richest power (63 banked), 6 units afloat in Grand Banks; Italy still has 2 artillery and no infantry.
- UK, the glue: no move. 9 units in France, 1 tank in Turkey facing Caucasus (1 German infantry).
- Germany, wearing down: no move. 24 land units in Germany, 9 banked.
- Russia, holding: no move. 2 infantry in Moscow under 6 US units, 1 in Urals.
**What decided the round:** nothing yet. One landing order did: infantry u390 took East Africa from transport u394, which left transport u418 (infantry u392, artillery u360) in the Red Sea with no enemy coast, and Arabia's 3-credit neutral fee out of reach on 1 credit.
**Skill effects (player mistakes)**
- Japan sailed two loaded transports to a sea with one enemy coast and landed them in separate moves, and spent down to 1 credit before moving. Its own fix: land both loads in one move, or keep 3 credits for a neutral.
- US left Italy without infantry for a second round; the 100% attack on it is the result.
**Structural effects (setup or map, rules and tools)**
- The engine lets a landing capture the only coast another loaded transport needs, then refuses endPhase ("land them on enemy or neutral ground, or undo the moves"). With no working undo this ends the game, not just the turn.
- `play.mjs undo` prints "ok" and changes nothing; `bot phase` and `bot turn` cannot recover from the state.
- The Bengal to Red Sea reach noted in round 6 still stands: Japan's fleet is in the E. Mediterranean in round 7.
**Flagged as unfair or broken:** Japan: the soft-lock above; it asks the engine to warn or refuse, or let stranded troops stay aboard, and play.mjs to support undo. Russia: `map` with no region prints "undefined" (third round running).
**Ways to unblock (orchestrator's choice, from Japan):** restore a save from before the Bengal boarding, or put u418, u360 and u392 back at Bengal or India, then rerun Japan and the other four. Japan's plan is in notes-J.md.
**Bot-improvement candidates**
- Japan beat the bot's plan on targets, not execution: the bot wanted a destroyer raid into the W. Mediterranean and a tank to South Africa; Japan sent all 3 tanks at the VP. Rule: when a VP in reach is held with no infantry and odds are above 90%, send every unit in reach there before any raid.
- Bot and engine rule: before sailing a loaded transport in attack moves, count enemy or affordable neutral coasts on the target sea; send at most one transport per coast unless the loads land in one move.

## Round 8
**ROUND NOT PLAYED: the save is still at round 7, Japan to play, combat_move. No power moved; this is the second pass lost to the same soft-lock.** The observer ran `bot turn --as J` again as instructed: it stopped at its first action (destroyer u276 to W. Mediterranean) with "Only in the combat phase"; the save checksum is unchanged (d3d199d7).
**VP:** Axis 8 / Allies 6 (unchanged). **Income:** Japan 54 (1 banked), UK 20 (26), Germany 21 (9), US 43 (63), Russia 10 (19). Japan's 68 credits of purchases (4 fighters, 2 transports, 1 tank, 2 infantry) are still undeployed.
**Tracking** (no change since the round 7 entry; positions are end of round 6 plus Japan's partial turn)
- Japan, aggressive: on profile but stuck. Italy (3 tanks, battleship, fighter against 2 US artillery) and Turkey are declared at 100% and unfought; Italy would make it Axis 9.
- US, slow ramp: no move. 63 banked, 6 units afloat in Grand Banks, Italy still without infantry.
- UK, the glue: no move. 9 units in France, 1 tank in Turkey.
- Germany, wearing down: no move. 24 land units at home, 9 banked.
- Russia, holding: no move. 2 infantry in Moscow under 6 US units, 1 in Urals.
**What decided the round:** the harness, not play. Transport u418 (infantry u392, artillery u360) is in the Red Sea with 0 moves and no enemy coast after u390 took East Africa; Arabia costs 3 and Japan has 1, so endPhase is refused.
**Skill effects (player mistakes):** none new. Japan's round 7 error stands (two loaded transports to a one-coast sea, landed in separate moves, bank spent to 1).
**Structural effects (rules and tools)**
- Engine: `unlandedReason` (packages/engine/src/query.ts, about line 605) blocks endPhase for troops that boarded in attack moves even when no landing is left; troops that sailed already loaded are exempt. Fix either way: let stranded troops stay aboard, or refuse the landing that takes the last coast.
- Tools: `bot` and `plan` do not see the block and fail with the misleading "Only in the combat phase"; `play.mjs` has no working undo; `unbuy` only works in the purchase phase.
- Workflow: the round loop keeps dispatching all five players on a save that cannot advance. Rounds 9 to 16 will repeat this result until the save is repaired.
**Flagged as unfair or broken:** all five players flagged the soft-lock; Japan added the engine location above. No player hand-edited the save.
**To unblock (orchestrator's or John's choice; the observer did not edit the save):** restore a save from before the Bengal boarding, or put u418, u360 and u392 back at Bengal or India, then rerun round 7 from Japan. Japan's plan is in notes-J.md.
**Bot-improvement candidates:** none new (no play). Round 7's rule stands: before sailing a loaded transport in attack moves, count enemy or affordable neutral coasts on the target sea and send at most one transport per coast unless the loads land in one move.

## Round 9
**ROUND NOT PLAYED: the save is still at round 7, Japan to play, combat_move. No power moved; this is the third pass lost to the same soft-lock.** The observer ran `bot turn --as J` again as instructed; see the last line of this section for the result.
**VP:** Axis 8 / Allies 6 (unchanged, no winner). **Income:** Japan 54 (1 banked), UK 20 (26), Germany 21 (9), US 43 (63), Russia 10 (19). Japan's round 7 purchases (4 fighters, 2 transports, 1 tank, 2 infantry) are still undeployed.
**Tracking** (no change since the round 7 entry; positions are end of round 6 plus Japan's partial turn)
- Japan, aggressive: on profile but stuck. Italy (3 tanks, fighter against 2 US artillery) and Turkey (tank, 2 fighters against 1 UK tank) are declared and unfought; Italy would make it Axis 9.
- US, slow ramp: no move. 63 banked, 6 units afloat in Grand Banks, Italy still without infantry.
- UK, the glue: no move. 9 units in France, 1 tank in Turkey, 26 banked.
- Germany, wearing down: no move. 24 land units at home, 9 banked. Its notes-G.md plan predates the US retaking Moscow and Danube and needs redoing when play resumes.
- Russia, holding: no move. 2 infantry in Moscow beside 6 US units, 1 in Urals; its round 7 plan (levy, infantry at Moscow and Urals, then Volga and Caucasus) stands.
**What decided the round:** the harness, not play. Transport u418 (infantry u392, artillery u360) is in the Red Sea with 0 moves and no enemy coast after u390 took East Africa; Arabia costs 3 and Japan has 1, so endPhase is refused.
**Skill effects (player mistakes):** none new. Japan's round 7 error stands (two loaded transports to a one-coast sea, landed in separate moves, bank spent to 1).
**Structural effects (rules and tools):** none new. Engine: `unlandedReason` (packages/engine/src/query.ts, about line 605) has no exemption for troops that boarded in attack moves and have no landing left. Tools: `bot` and `plan` fail with the misleading "Only in the combat phase"; `plan --as B` is accepted on Japan's turn; `play.mjs undo` does nothing. Workflow: the round loop keeps dispatching on a save that cannot advance.
**Flagged as unfair or broken:** all five players flagged the soft-lock again. Japan asks that no more rounds be dispatched on this save. No player hand-edited it.
**To unblock (orchestrator's or John's choice; the observer did not edit the save):** restore a save from before the Bengal boarding, or put u418, u360 and u392 back at Bengal or India, then rerun round 7 from Japan. Rounds 10 to 16 will repeat this result otherwise.
**Bot-improvement candidates:** none new (no play). Round 7's rule stands: before sailing a loaded transport in attack moves, count enemy or affordable neutral coasts on the target sea and send at most one transport per coast unless the loads land in one move.
**Bot turn result this pass:** `bot turn --as J` stopped at its first action (destroyer u276 to W. Mediterranean) with "Only in the combat phase"; the save checksum is unchanged (d3d199d7).

## Round 10
**ROUND NOT PLAYED: the save is still at round 7, Japan to play, combat_move. No power moved; this is the fourth pass lost to the same soft-lock.** The observer ran `bot turn --as J` again as instructed; see the last line of this section for the result.
**VP:** Axis 8 / Allies 6 (unchanged, no winner). **Income:** Japan 54 (1 banked), UK 20 (26), Germany 21 (9), US 43 (63), Russia 10 (19). Japan's round 7 purchases (4 fighters, 2 transports, 1 tank, 2 infantry) are still undeployed.
**Tracking** (no change since the round 7 entry; positions are end of round 6 plus Japan's partial turn)
- Japan, aggressive: on profile but stuck. Italy (3 tanks, fighter against 2 US artillery) and Turkey (tank, 2 fighters against 1 UK tank) are declared and unfought; Italy would make it Axis 9.
- US, slow ramp: no move. 63 banked, Italy still without infantry, 6 units in Moscow.
- UK, the glue: no move. 9 units in France, 1 tank in Turkey, 26 banked.
- Germany, wearing down: no move. 24 land units at home, 9 banked; its notes-G.md plan needs redoing when play resumes.
- Russia, holding: no move. 2 infantry in Moscow beside 6 US units, 1 in Urals; its round 7 plan stands.
**What decided the round:** the harness, not play. Transport u418 (infantry u392, artillery u360) is in the Red Sea with no enemy coast after u390 took East Africa; Arabia costs 3 and Japan has 1, so endPhase is refused.
**Skill effects (player mistakes):** none new. Japan's round 7 error stands (two loaded transports to a one-coast sea, landed in separate moves, bank spent to 1).
**Structural effects (rules and tools):** none new. Engine: `unlandedReason` (packages/engine/src/query.ts, about line 605) has no exemption for troops that boarded in attack moves and have no landing left. Tools: `bot` and `plan` fail with the misleading "Only in the combat phase"; `play.mjs undo` does nothing. Workflow: the round loop keeps dispatching on a save that cannot advance.
**Flagged as unfair or broken:** all five players flagged the soft-lock again. Japan asks again that no more rounds be dispatched on this save, and names the rules problem: the engine lets a landing take the last coast a loaded transport needs, then refuses to end the phase. No player hand-edited the save.
**To unblock (orchestrator's or John's choice; the observer did not edit the save):** restore a save from before the Bengal boarding, or put u418, u360 and u392 back at Bengal or India, then rerun round 7 from Japan. Rounds 11 to 16 will repeat this result otherwise.
**Bot-improvement candidates:** none new (no play). Round 7's rule stands: before sailing a loaded transport in attack moves, count enemy or affordable neutral coasts on the target sea and send at most one transport per coast unless the loads land in one move.
**Bot turn result this pass:** `bot turn --as J` stopped at its first action (destroyer u276 to W. Mediterranean) with "Only in the combat phase"; the save checksum is unchanged (md5 f3162dcc).

## Round 11
**ROUND NOT PLAYED: the save is still at round 7, Japan to play, combat_move. No power moved; this is the fifth pass lost to the same soft-lock.** The observer ran `bot turn --as J` again as instructed; see the last line of this section for the result.
**VP:** Axis 8 / Allies 6 (unchanged, no winner). **Income:** Japan 54 (1 banked), UK 20 (26), Germany 21 (9), US 43 (63), Russia 10 (19). Japan's round 7 purchases (4 fighters, 2 transports, 1 tank, 2 infantry) are still undeployed.
**Tracking** (no change since the round 7 entry; positions are end of round 6 plus Japan's partial turn)
- Japan, aggressive: on profile but stuck. Italy (3 tanks, fighter against 2 US artillery) and Turkey (tank, 2 fighters against 1 UK tank) are declared and unfought; Italy would make it Axis 9.
- US, slow ramp: no move. 63 banked, Italy still without infantry, 6 units in Moscow.
- UK, the glue: no move. 9 units in France, 1 tank in Turkey, 26 banked.
- Germany, wearing down: no move. 24 land units at home, 9 banked; its notes-G.md plan needs redoing when play resumes.
- Russia, holding: no move. 2 infantry in Moscow beside 6 US units, 1 in Urals; its round 7 plan stands.
**What decided the round:** the harness, not play. Transport u418 (infantry u392, artillery u360) is in the Red Sea with no enemy coast after u390 took East Africa; Arabia costs 3 and Japan has 1, so endPhase is refused.
**Skill effects (player mistakes):** none new. Japan's round 7 error stands (two loaded transports to a one-coast sea, landed in separate moves, bank spent to 1).
**Structural effects (rules and tools):** none new. Engine: it allows a landing that takes the last coast another loaded transport needs, then `unlandedReason` (packages/engine/src/query.ts, about line 605) refuses to end the phase. Tools: `bot` and `plan` fail with the misleading "Only in the combat phase"; `play.mjs undo` does nothing. Workflow: the round loop keeps dispatching on a save that cannot advance.
**Flagged as unfair or broken:** all five players flagged the soft-lock again, and all five ask that dispatch stop on this save. Japan asks that game 811 be left out of balance results unless repaired; the US asks that rounds 7 onward not count as played. No player hand-edited the save.
**To unblock (orchestrator's or John's choice; the observer did not edit the save):** restore a save from before the Bengal boarding, or put u418, u360 and u392 back at Bengal or India, then rerun round 7 from Japan. Rounds 12 to 16 will repeat this result otherwise.
**Bot-improvement candidates:** none new (no play). Round 7's rule stands: before sailing a loaded transport in attack moves, count enemy or affordable neutral coasts on the target sea and send at most one transport per coast unless the loads land in one move.
**Bot turn result this pass:** `bot turn --as J` failed again with "Only in the combat phase"; the save checksum is unchanged (md5 f3162dcc).

## Round 12
**ROUND NOT PLAYED: the save is still at round 7, Japan to play, combat_move. No power moved; this is the sixth pass lost to the same soft-lock.** The observer ran `bot turn --as J` again as instructed; see the last line of this section for the result.
**VP:** Axis 8 / Allies 6 (unchanged, no winner). **Income:** Japan 54 (1 banked), UK 20 (26), Germany 21 (9), US 43 (63), Russia 10 (19). Japan's round 7 purchases (4 fighters, 2 transports, 1 tank, 2 infantry) are still undeployed.
**Tracking** (no change since the round 7 entry; positions are end of round 6 plus Japan's partial turn)
- Japan, aggressive: on profile but stuck. Italy (3 tanks, fighter against 2 US artillery) and Turkey (tank, 2 fighters against 1 UK tank) are declared and unfought; Italy would make it Axis 9.
- US, slow ramp: no move. 63 banked, Italy still without infantry, 6 units in Moscow.
- UK, the glue: no move. 9 units in France, 1 tank in Turkey, 26 banked.
- Germany, wearing down: no move. 24 land units at home, 9 banked; its notes-G.md plan is out of date (US holds Moscow and Danube Basin, UK holds Turkey).
- Russia, holding: no move. 2 infantry in Moscow beside 6 US units, 1 in Urals; its round 7 plan stands.
**What decided the round:** the harness, not play. Transport u418 (infantry u392, artillery u360) is in the Red Sea with no enemy coast after u390 took East Africa; Arabia costs 3 and Japan has 1, so endPhase is refused.
**Skill effects (player mistakes):** none new. Japan's round 7 error stands (two loaded transports to a one-coast sea, landed in separate moves, bank spent to 1).
**Structural effects (rules and tools):** none new. Engine: it allows a landing that takes the last coast another loaded transport needs, then `unlandedReason` (packages/engine/src/query.ts, about line 605) refuses to end the phase. Tools: `bot` and `plan` fail with the misleading "Only in the combat phase"; `play.mjs undo` does nothing. Workflow: the round loop keeps dispatching on a save that cannot advance.
**Flagged as unfair or broken:** all five players flagged the soft-lock again and ask that dispatch stop on game 811. Japan asks that the game be left out of balance results unless repaired; the others ask that rounds 7 onward not count as played. No player hand-edited the save.
**To unblock (orchestrator's or John's choice; the observer did not edit the save):** restore a save from before the Bengal boarding, or put u418, u360 and u392 back at Bengal or India, then rerun round 7 from Japan. Rounds 13 to 16 will repeat this result otherwise.
**Bot-improvement candidates:** none new (no play). Round 7's rule stands: before sailing a loaded transport in attack moves, count enemy or affordable neutral coasts on the target sea and send at most one transport per coast unless the loads land in one move.
**Bot turn result this pass:** `bot turn --as J` failed again with "Only in the combat phase"; the save checksum is unchanged (md5 f3162dcc).

## Round 13
**ROUND NOT PLAYED: the save is still at round 7, Japan to play, combat_move. No power moved; this is the seventh pass lost to the same soft-lock.** The observer ran `bot turn --as J` again as instructed; see the last line of this section for the result.
**VP:** Axis 8 / Allies 6 (unchanged, no winner). **Income:** Japan 54 (1 banked), UK 20 (26), Germany 21 (9), US 43 (63), Russia 10 (19). Japan's round 7 purchases (4 fighters, 2 transports, 1 tank, 2 infantry) are still undeployed.
**Tracking** (no change since the round 7 entry; positions are end of round 6 plus Japan's partial turn)
- Japan, aggressive: on profile but stuck. Italy (3 tanks, fighter against 2 US artillery) and Turkey (tank, 2 fighters against 1 UK tank) are declared and unfought; Italy would make it Axis 9.
- US, slow ramp: no move. 63 banked, Italy still without infantry, 6 units in Moscow.
- UK, the glue: no move. 9 units in France, 1 tank in Turkey, 26 banked.
- Germany, wearing down: no move. 24 land units at home, 9 banked; its notes-G.md plan is out of date (US holds Moscow and Danube Basin, UK holds Turkey).
- Russia, holding: no move. 2 infantry in Moscow beside 6 US units, 1 in Urals; its round 7 plan stands.
**What decided the round:** the harness, not play. Transport u418 (infantry u392, artillery u360) is in the Red Sea with no enemy coast after u390 took East Africa; Arabia costs 3 and Japan has 1, so endPhase is refused.
**Skill effects (player mistakes):** none new. Japan's round 7 error stands (two loaded transports to a one-coast sea, landed in separate moves, bank spent to 1).
**Structural effects (rules and tools):** none new. Engine: it allows a landing that takes the last coast another loaded transport needs, then `unlandedReason` (packages/engine/src/query.ts, about line 605) refuses to end the phase. Tools: `bot` and `plan` fail with the misleading "Only in the combat phase"; `play.mjs undo` does nothing. Workflow: the round loop keeps dispatching on a save that cannot advance.
**Flagged as unfair or broken:** all five players flagged the soft-lock again and ask that dispatch stop on game 811 and that rounds 7 onward not count in balance results. Japan retried endPhase and landings in Arabia, Egypt and East Africa; all were refused. No player hand-edited the save.
**To unblock (orchestrator's or John's choice; the observer did not edit the save):** restore a save from before the Bengal boarding, or put u418, u360 and u392 back at Bengal or India, then rerun round 7 from Japan. Rounds 14 to 16 will repeat this result otherwise.
**Bot-improvement candidates:** none new (no play). Round 7's rule stands: before sailing a loaded transport in attack moves, count enemy or affordable neutral coasts on the target sea and send at most one transport per coast unless the loads land in one move.
**Bot turn result this pass:** `bot turn --as J` failed again with "Only in the combat phase"; the save checksum is unchanged (md5 f3162dcc).

## Round 14
**ROUND NOT PLAYED: the save is still at round 7, Japan to play, combat_move. No power moved; this is the eighth pass lost to the same soft-lock.** The observer ran `bot turn --as J` again as instructed; see the last line of this section for the result.
**VP:** Axis 8 / Allies 6 (unchanged, no winner). **Income:** Japan 54 (1 banked), UK 20 (26), Germany 21 (9), US 43 (63), Russia 10 (19). Japan's round 7 purchases (4 fighters, 2 transports, 1 tank, 2 infantry) are still undeployed.
**Tracking** (no change since the round 7 entry; positions are end of round 6 plus Japan's partial turn)
- Japan, aggressive: on profile but stuck. Italy (3 tanks, fighter against 2 US artillery) and Turkey (tank, 2 fighters against 1 UK tank) are declared and unfought; Italy would make it Axis 9.
- US, slow ramp: no move. 63 banked, Italy still without infantry, 6 units in Moscow.
- UK, the glue: no move. 9 units in France, 1 tank in Turkey, 26 banked.
- Germany, wearing down: no move. 24 land units at home, 9 banked; its notes-G.md plan is out of date (US holds Moscow and Danube Basin, UK holds Turkey).
- Russia, holding: no move. 2 infantry in Moscow beside 6 US units, 1 in Urals; its round 7 plan stands.
**What decided the round:** the harness, not play. Transport u418 (infantry u392, artillery u360) is in the Red Sea with no enemy coast after u390 took East Africa; Arabia costs 3 and Japan has 1, so endPhase is refused.
**Skill effects (player mistakes):** none new. Japan's round 7 error stands (two loaded transports to a one-coast sea, landed in separate moves, bank spent to 1).
**Structural effects (rules and tools):** none new. Engine: it allows a landing that takes the last coast another loaded transport needs, then `unlandedReason` (packages/engine/src/query.ts, about line 605) refuses to end the phase. Tools: `bot` and `plan` fail with the misleading "Only in the combat phase"; `play.mjs undo` does nothing. Workflow: the round loop keeps dispatching on a save that cannot advance.
**Flagged as unfair or broken:** all five players flagged the soft-lock again and ask that dispatch stop on game 811 and that rounds 7 onward not count in balance results. Japan retried endPhase, landing in Arabia, sailing u418 on and `bot turn`; all were refused. No player hand-edited the save.
**To unblock (orchestrator's or John's choice; the observer did not edit the save):** restore a save from before the Bengal boarding, or put u418, u360 and u392 back at Bengal or India, then rerun round 7 from Japan. Rounds 15 and 16 will repeat this result otherwise.
**Bot-improvement candidates:** none new (no play). Round 7's rule stands: before sailing a loaded transport in attack moves, count enemy or affordable neutral coasts on the target sea and send at most one transport per coast unless the loads land in one move.
**Bot turn result this pass:** `bot turn --as J` failed again with "Only in the combat phase"; the save checksum is unchanged (md5 f3162dcc).

## Round 15
**ROUND NOT PLAYED: the save is still at round 7, Japan to play, combat_move. No power moved; this is the ninth pass lost to the same soft-lock.** The observer ran `bot turn --as J` again as instructed; see the last line of this section for the result.
**VP:** Axis 8 / Allies 6 (unchanged, no winner). **Income:** Japan 54 (1 banked), UK 20 (26), Germany 21 (9), US 43 (63), Russia 10 (19). Japan's round 7 purchases (4 fighters, 2 transports, 1 tank, 2 infantry) are still undeployed.
**Tracking** (no change since the round 7 entry; positions are end of round 6 plus Japan's partial turn)
- Japan, aggressive: on profile but stuck. Italy (3 tanks, fighter against 2 US artillery) and Turkey (tank, 2 fighters against 1 UK tank) are declared and unfought; Italy would make it Axis 9.
- US, slow ramp: no move. 63 banked, Italy still without infantry, 6 units in Moscow.
- UK, the glue: no move. 9 units in France, 1 tank in Turkey, 26 banked.
- Germany, wearing down: no move. 24 land units at home, 9 banked; its notes-G.md plan is out of date (US holds Moscow and Danube Basin, UK holds Turkey).
- Russia, holding: no move. 2 infantry in Moscow beside 6 US units, 1 in Urals; its round 7 plan stands.
**What decided the round:** the harness, not play. Transport u418 (infantry u392, artillery u360) is in the Red Sea with no enemy coast after u390 took East Africa; Arabia costs 3 and Japan has 1, so endPhase is refused.
**Skill effects (player mistakes):** none new. Japan's round 7 error stands (two loaded transports to a one-coast sea, landed in separate moves, bank spent to 1).
**Structural effects (rules and tools):** none new. Engine: it allows a landing that takes the last coast another loaded transport needs, then `unlandedReason` (packages/engine/src/query.ts, about line 605) refuses to end the phase. Tools: `bot` and `plan` fail with the misleading "Only in the combat phase"; `play.mjs undo` does nothing. Workflow: the round loop keeps dispatching on a save that cannot advance.
**Flagged as unfair or broken:** all five players flagged the soft-lock again and ask that dispatch stop on game 811 and that rounds 7 onward not count in balance results. Japan retried endPhase, landing u392+u360 in Arabia and `bot turn`; all were refused. No player hand-edited the save.
**To unblock (orchestrator's or John's choice; the observer did not edit the save):** restore a save from before the Bengal boarding, or put u418, u360 and u392 back at Bengal or India, then rerun round 7 from Japan. Round 16 will repeat this result otherwise.
**Bot-improvement candidates:** none new (no play). Round 7's rule stands: before sailing a loaded transport in attack moves, count enemy or affordable neutral coasts on the target sea and send at most one transport per coast unless the loads land in one move.
**Bot turn result this pass:** `bot turn --as J` failed again with "Only in the combat phase"; the save checksum is unchanged (md5 f3162dcc).

## Round 16
**ROUND NOT PLAYED: the save is still at round 7, Japan to play, combat_move. No power moved; this is the tenth and last pass lost to the same soft-lock.** The observer ran `bot turn --as J` again as instructed; see the last line of this section for the result.
**VP:** Axis 8 / Allies 6 (unchanged, no winner). **Income:** Japan 54 (1 banked), UK 20 (26), Germany 21 (9), US 43 (63), Russia 10 (19). Japan's round 7 purchases (4 fighters, 2 transports, 1 tank, 2 infantry) are still undeployed.
**Tracking** (no change since the round 7 entry; positions are end of round 6 plus Japan's partial turn)
- Japan, aggressive: on profile but stuck. Italy (3 tanks, fighter against 2 US artillery) and Turkey (tank, 2 fighters against 1 UK tank) are declared and unfought; Italy would make it Axis 9.
- US, slow ramp: no move. 63 banked, Italy still without infantry, 6 units in Moscow.
- UK, the glue: no move. 9 units in France, 1 tank in Turkey, 26 banked.
- Germany, wearing down: no move. 24 land units at home, 9 banked; its notes-G.md is out of date (it lists Moscow and Danube Basin as German; the Allies retook both in round 6).
- Russia, holding: no move. 2 infantry in Moscow beside 6 US units, 1 in Urals; its round 7 plan stands.
**What decided the round:** the harness, not play. Transport u418 (infantry u392, artillery u360) is in the Red Sea with no enemy coast after u390 took East Africa; Arabia costs 3 and Japan has 1, so endPhase is refused.
**Skill effects (player mistakes):** none new. Japan's round 7 error stands (two loaded transports to a one-coast sea, landed in separate moves, bank spent to 1).
**Structural effects (rules and tools):** none new. Engine: it allows a landing that takes the last coast another loaded transport needs, then `unlandedReason` (packages/engine/src/query.ts, about line 605) refuses to end the phase. Tools: `bot` and `plan` fail with the misleading "Only in the combat phase"; `play.mjs undo` does nothing. Workflow: the round loop dispatched ten passes on a save that could not advance.
**Flagged as unfair or broken:** all five players flagged the soft-lock again and ask that rounds 7 to 16 not count in balance results. Japan retried endPhase, landing u392+u360 in Arabia and in East Africa, and `bot turn`; all were refused. The US notes it never got to spend 63 credits. No player hand-edited the save.
**To unblock (orchestrator's or John's choice; the observer did not edit the save):** restore a save from before the Bengal boarding, or put u418, u360 and u392 back at Bengal or India, then rerun from Japan's round 7.
**Bot-improvement candidates:** none new (no play). Round 7's rule stands: before sailing a loaded transport in attack moves, count enemy or affordable neutral coasts on the target sea and send at most one transport per coast unless the loads land in one move.
**Bot turn result this pass:** `bot turn --as J` failed again with "Only in the combat phase"; the save checksum is unchanged (md5 f3162dcc).

## Result
**No result: game 811 is void, not finished.** The 16 dispatched passes are used up, but the save stopped at round 7 with no winner (Axis 8 / Allies 6, win at 10).
- Rounds 1 to 6 were played in full; rounds 7 to 16 were never played.
- Japan's round 7 Red Sea landing stranded loaded transport u418, and the engine then refused to end the phase.
- No tool could recover it: `undo`, `bot turn` and `plan` all failed, and nobody edited the save.
- Do not count this game as an Axis win, an Allied win or a 16-round draw in the balance data.
- To get a result from seed 811, restore a pre-Bengal-boarding save and replay from Japan's round 7.
