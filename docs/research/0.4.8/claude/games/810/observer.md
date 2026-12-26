# Observer log: seed 810, 0.4.8 release candidate (release/0.4.8 30baefe; frozen bot; Moscow 12, Urals 6, Siberia 5, Egypt 3 infantry)

## Round 1

**Score:** Axis 6 VP, Allies 7 VP (win at 10). Income: Japan 34 (38 banked), UK 28 (32), Germany 32 (34), US 26 (26), Russia 18 (18).

**Tracking**
- Japan (aggressive: yes): took Interior China (VP), the Philippines and Russian Far East, bought 3 transports. Lost the Siberia force (3 inf, 2 art, 1 tank) to Russia's counter and a cruiser in Bengal.
- US (slow ramp: yes): took Brazil and Mexico with no losses (+5 income), 15 land units and 3 transports ready in the east. No contact with the Axis yet.
- UK (the glue: at risk): won all four sea battles, then lost the whole home fleet (battleship, carrier, fighter, destroyer, 2 new transports). Left with 2 cruisers, a destroyer, a transport and a submarine; the round 2 Norway landing is off.
- Germany (strong early: mixed): the North Sea strike was the best move of the round, but 8 tanks died in Ukraine and the Baltic States attack failed. No tanks left; 34 banked, 13 infantry + 4 artillery in Poland.
- Russia (holding, fun: yes): retook Ukraine and Siberia in one turn, income 14 to 18. Moscow is thin (3 inf, 2 art, 2 AA) behind a 19-unit stack in Ukraine.

**What decided the round:** two counter-strikes on exposed stacks. Germany sank about 67 credits of British ships for 1 submarine; Russia destroyed about 77 credits of German armour for 5 infantry.

**Player mistakes (skill)**
- Germany left 8 tanks in Ukraine within reach of the whole Moscow army.
- UK massed its fleet and 2 new transports in the North Sea within reach of 3 submarines and 3 aircraft.
- Japan attacked Bengal with 2 cruisers at 53%, and left a Siberia garrison that Russia could beat at 98%.
- Dice, not skill: Germany's Baltic States attack failed at 98%.

**Setup or map (structural)**
- Russia's eastern stacks (Siberia 5 inf, Far East 3 inf) both fell in round 1 at 99-100%; the 0.4.8 Siberia buff did not hold a turn, though Russia could retake it.
- Germany's only Mediterranean transport dies in the UK opening and Germany has no southern facility, so the sea threat to Egypt ends in round 1.
- The UK home fleet can be sunk at 90% in round 1 if it stays in the North Sea; the UK has no safe zone for new ships next to its capital.

**Flagged as unfair or broken**
- `odds` only works after an attack is declared and moves cannot be taken back (Japan).
- Ships that auto-bombard lose their support move with no warning (Japan); a bombarding ship must be moved separately after the landing, else a vague "Unit can't reach" (US).
- Transports cost the UK 5 credits but `help` lists 7. `map` with no region prints "undefined".
- A transport sharing a zone with an enemy submarine is pulled into the battle and loses its support move (UK).

**Bot-improvement candidates (decision rules)**
- Germany: if enemy ships in one sea zone are worth 3x the expected loss and odds are 85% or more, strike with every submarine and aircraft in range (bot missed the North Sea).
- Russia: if an enemy stack next to Moscow can be destroyed at 95% or more for under half its value, attack it with everything in range, Urals tanks included (bot attacked only Siberia).
- Germany/Japan: do not end a turn with tanks in a territory the enemy can counter at 90% or more; take it with infantry and artillery, or do not take it.
- US: attack an adjacent neutral when the fee is repaid by its income within 2 turns and the units have no other target (bot made no attacks).
- UK: skip neutral Iran while India is threatened; do not place new ships in a zone the enemy can hit at 60% or more.
- Japan: buy transports before AA while home land units outnumber transport capacity.

## Round 2

**Score:** Axis 7 VP, Allies 7 VP (win at 10; Axis touched 8 mid-round while Germany held Moscow). Income: Japan 42 (42 banked), UK 28 (29), Germany 32 (23), US 26 (26), Russia 18 (40).

**Tracking**
- Japan (aggressive: yes): took Indonesia (VP), Borneo and Indochina for 2 infantry, income 34 to 42. Interior China is now held by 1 fighter and 1 bomber only; Coastal China and Korea are empty.
- US (slow ramp: yes): 6 transports, 3 loaded; carrier group in the Azores threatens France, Norway and Italy in round 3. Still no contact with the Axis.
- UK (the glue: failing): lost the whole Burma stack (9 units) and a cruiser; Burma is empty, India has 6 inf, 1 art, 1 fighter, 1 AA. 11 home land units have no ships. Only useful help was 2 infantry to the Caucasus.
- Germany (strong early: wearing down already): took Moscow on a 52% raid, then lost it and 22 credits. 23 banked, 3 tanks, 22 units in Poland facing an emptied Ukraine; Norway and Finland empty with the US due.
- Russia (holding, fun: yes): retook Moscow and the Baltic States for 2 infantry, bank 9 to 40, army (14 units) concentrated in Moscow out of Poland's reach.

**What decided the round:** the Moscow swap. Germany gained 1 VP and 9 credits for a turn; Russia took back the VP and 22 credits, a net 13-credit swing to Russia. In Asia the UK's 58% attack traded 36 credits for 36 but removed the only Allied army near Japan.

**Player mistakes (skill)**
- Russia (round 1) left Moscow with 3 inf, 2 art, 2 AA while 19 units sat in Ukraine; that opened the raid.
- Germany held Moscow with 1 artillery while banking 45 credits next to the Russian army; loot is taken from the bank, so the raid cost more than it earned.
- UK attacked Interior China at 58% (own estimate 52%) with its whole Asian army, and threw the Baltic cruiser at a submarine at 57%.
- Dice: all three German aircraft survived 40% flak at Moscow; the UK lost both of its near-even battles.

**Setup or map (structural)**
- Moscow is reachable in round 2 from Norway and Finland by 3 land units plus aircraft; the 0.4.8 Moscow 12 buff does not help if the army steps into Ukraine.
- Capital loot is swingy: 9 one way and 22 the other in a single round, decided by who banked more.
- UK home army is stranded once the fleet is sunk in round 1: 3 German submarines plus aircraft make rebuilding ships pointless.
- US needs about 3 rounds to reach Europe while the Axis was 2 VP from winning in round 2.

**Flagged as unfair or broken**
- `odds` needs an irreversible declaration (UK, Germany); with no region it prints "undefined: attacker wins 0%" (Russia). Players are writing their own simulators.
- `fight` is refused until every ship beside a landing has a `bombardTarget`; `help` omits that, the `onto` field and the one-heavy-unit transport limit (Japan, US). `deploy` ignores "n" (Germany). `help` says AA guns move 1; the engine says 0 (Russia).

**Bot-improvement candidates (decision rules)**
- Japan: before the enemy's turn, fly aircraft to any stack the adjacent enemy can beat at 90% or more if that drops the odds to 60% or less (bot left Interior China at about 100% for the UK). Do not send destroyers off alone.
- Russia: when retaking the capital, also take any adjacent territory held by 1 unit at 85% or more, then move the main army out of reach of the largest enemy stack (bot attacked Moscow only and bought artillery).
- Germany: raid an enemy capital only if it can be held, or if banked credits are below the loot gained; spend the bank first (bot would not have raided, but also scattered units to France and Finland).
- US: load every transport before it sails and stop one zone from two or more enemy coasts (bot sailed empty transports to Grand Banks).
- UK: buy infantry and a fighter in a VP facility within reach of enemy transports before tanks (bot wanted 2 tanks, mobile AA, artillery).

## Round 3

**VP:** Axis 7, Allies 7 (unchanged). **Income (banked):** Japan 44 (47), UK 26 (28), Germany 32 (35), US 26 (32), Russia 16 (16). No power was stuck; round 4 opens on Japan.

- Japan (aggressive: yes, overreached): took Malaya, Burma, Siberia and a UK submarine free, then lost 3 tanks, 2 infantry, a fighter and a bomber (50 credits) at India on an 84% forecast. Siberia was retaken, so income is 44, not the 45 reported.
- US (slow ramp: yes, first contact failed): Italy landing at 78% lost all six units (39 credits) for 17; Italy is left with 2 artillery. Second wave of 8 units on 4 transports is at Sargasso; 2 empty transports are exposed in the W. Mediterranean.
- UK (the glue: partly): India survived on its AA gun and was refilled to 2 inf, 2 tanks, fighter, AA; Egypt raised to 5 infantry. Home army of 12 still has no ships.
- Germany (strong early, wearing down: yes): Ukraine and the Baltic taken for 1 infantry, but Norway and Finland were lost to single Russian infantry, so income fell back to 32. 21 units sit in Ukraine beside Caucasus (1 infantry).
- Russia (holding, fun: yes): 24 units in Moscow, income 12 to 16, three territories taken with no loss. Player rates Moscow about an 88% hold.

**What decided the round:** two Axis VP defences won on dice. India's AA shot down 2 of 2 aircraft and Italy held at 22% odds, so the Allies kept 7 VP and Japan lost its land strike force, but the US lost its first wave and both of its fighters.

**Player mistakes (skill)**
- Japan unloaded a fourth tank at Malaya before checking India (own estimate 98% with it, 89% without), then pressed on at 25% instead of retreating.
- US continued at 55% after round 1 and attacked with fighters that had no landing spot.
- Germany left Norway and Finland empty for a second round (3 income lost) and stripped Italy's front to 2 artillery after the fight.

**Setup or map (structural)**
- India builds only 5 a turn, so a worn stack cannot be made safe against 3 bombarding ships (UK estimate 10–30% hold next turn).
- Caucasus (VP) borders Ukraine and cannot be held; Russia on 12–16 income can only turtle. Siberia swaps every round against token garrisons.
- UK home army remains stranded: new ships face 3 German aircraft before the US moves.
- AA is swingy before combat: 2 of 2 aircraft downed turned an 84% attack into a loss.

**Flagged as unfair or broken**
- A carrier that moves in support moves does not count as a landing spot, and the attack is allowed with no warning (US lost a fighter).
- `odds` still needs an irreversible declaration (Japan, UK). `help` omits that an unloaded transport cannot reload or move (Japan). `map` and `moves` with no region print "undefined" (UK, US, Russia).
- Report check: Germany described the Ukraine army as 7 inf, 3 art, 4 tanks; the state shows 10 inf, 8 art, 3 tanks.

**Bot-improvement candidates (decision rules)**
- Russia: walk 1 infantry into every empty enemy territory that the enemy cannot retake this turn with more than 1 unit (bot plan not checked past purchases); with a 5-slot capital under a larger stack, buy tanks over AA and artillery.
- UK: keep a VP facility's last fighter home when the adjacent enemy fleet can land next turn; fill all build slots there with the mix that holds best (bot sent the fighter and two ships at the Arabian Sea).
- Germany: when loaded enemy transports are within 2 zones, buy infantry over tanks and garrison each coastal VP (bot bought 2 tanks, 1 infantry). It held France; Italy held only on dice.
- Japan, negative case: the bot skipped India and would have kept 50 credits of units. Rule: commit every available unit to a VP attack before unloading elsewhere, and retreat when odds fall below 40%.

## Round 4

**VP:** Axis 9, Allies 5 (win at 10, held at round end). **Income:** Japan 49 (65 banked), UK 21 (23), Germany 31 (34), US 27 (29), Russia 17 (17).

- Japan (aggressive: yes, and it paid this time): took India at 91% with every unit in reach, losing 1 tank, 2 artillery, 1 infantry for a fighter, 2 tanks, 2 infantry and an AA gun, and looted 14 credits. All 6 carrier fighters and 3 bombarding ships sit in the Bay of Bengal for Egypt; only 1 tank is there to land, and both Chinas, Indonesia and the Philippines are empty.
- US (slow ramp: yes): took neutral Maghreb with 8 units and no loss, and the battleship sank 2 German submarines at 68%. It lost the 2 empty transports left in the W. Mediterranean last round. It is still a turn from any Axis VP.
- UK (the glue: no, it came apart): lost India, then had 14 credits to spend. The Italy landing at 68% lost both infantry and cut Egypt from 5 infantry to 3.
- Germany (strong early, wearing down: not yet): took Caucasus with 3 units and moved 19 units in behind them; France is at 12 units. Income fell from 34 to 31 once Russia retook Volga and Ukraine. The Caucasus army is now cut off from Germany.
- Russia (holding, fun: yes): 8 tanks retook Volga, 3 infantry retook Ukraine (lost 2), and 25 units now sit beside Caucasus. Moscow holds only 2 new tanks.

**What decided the round:** India fell and Caucasus was taken by 3 units, so the Axis is one VP short. Round 5 turns on two fights: Japan at Egypt (3 infantry), and Russia's stack against the 19 German units in Caucasus (Russia's own estimate 99%, Germany's attack on Volga 23%).

**Player mistakes (skill)**
- UK stripped Egypt by 2 infantry for a 68% attack on Italy, and sent a fighter at a submarine it could not hit. US left 2 empty transports in fighter range in round 3; Germany sank them this round.
- Japan skipped Siberia at 90% and left four income territories and two VP with no garrison.

**Setup or map (structural)**
- India fell in round 4 even after the UK refilled it: 5 builds a turn do not hold against 3 bombarding ships. The UK then builds only at home.
- Egypt has no facility, so the tenth VP rests on 3 infantry that nobody can reinforce in time; the US is two turns away.
- Russia moves last, so it always gets a reply before the 10 VP check. Germany and Russia both flagged this, from opposite sides.
- One blocking infantry stops 8 tanks (Germany used it; Russia could not reach Caucasus this turn).

**Flagged as unfair or broken**
- `state` shows neither winter nor Russia's +1 defence (Germany). A fighter-only attack on a submarine is accepted with no warning though `odds` shows 0% (UK). `odds` still needs an irreversible declaration (Japan, UK, Germany, US; three wrote their own simulators). `help` omits bombardTarget, "onto", 3-fighter carriers and the bombard cap (Japan). `odds`, `moves` and `map` with no region print "undefined" (UK, US, Russia).

**Bot-improvement candidates (decision rules)**
- Germany: attack a VP held by 1 unit with the minimum force that wins, move the main army in afterwards, and leave 1 infantry on each path of a larger enemy stack (bot attacked with everything and sent 3 tanks at the Urals).
- Russia: when an enemy army holds a VP next to your capital, kill its 1-unit blockers and park the main stack adjacent, and buy tanks that reach the VP next turn (bot sent 10 units at Baltic and pulled the outposts back).
- US: when the Axis is at 9 VP, land at the nearest staging point to the threatened VP, not at a distant neutral for income (bot chose the Andes).
- Japan: with carrier space and a VP strike next turn, buy fighters over a bomber, tank and AA gun. UK, negative case: the bot's no-attack plan would have kept Egypt at 5 infantry.

## Round 5

**VP:** Axis 8, Allies 6 (Axis touched 10 mid-round; win needs 10 held at round end). **Income:** Japan 52 (52 banked), UK 19 (24), Germany 28 (34), US 31 (38), Russia 15 (15).

- Japan (aggressive: yes, overreached): took Egypt at 99% with 1 tank, 2 fighters and 3 bombarding ships for no loss, and Siberia for 1 infantry. Then flew 4 carrier fighters to Caucasus, where all 4 died. Egypt is held by 1 damaged tank; India has 5 new units behind it.
- US (slow ramp: no longer): landed all 12 ground units on Italy at 100% for 2 infantry lost, its first Axis VP. 10 units hold Italy against France's 9 and Germany's 3 new tanks; a Pacific force sits in the Carolines beside empty Indonesia.
- UK (the glue: marginal): no attack possible. Bought 2 transports and a destroyer to lift the 12-unit home army from round 6, and sent 2 fighters to Volga. Income is down to 19.
- Germany (strong early, wearing down: yes, sharply): lost the whole Caucasus army (7 infantry, 8 artillery, 3 tanks) and Italy in one round; income 31 to 28. It retook Ukraine, bombed Moscow for 3 damage, and has 5 tanks and 2 fighters in the Baltic States beside Moscow.
- Russia (holding, fun: yes): retook Caucasus in 3 rounds, destroying about 125 credits for 79, repaired Moscow and stacked it to 16 units. It lost all 8 tanks, and Urals holds only 2 AA guns.

**What decided the round:** the Axis reached 10 VP on Japan's turn and lost two before the check: the US took Italy from 3 German units, and Russia killed the cut-off Caucasus stack. Germany's main field army is gone, so Japan now carries the Axis.

**Player mistakes (skill)**
- Japan sent 4 fighters into a stack its own sim gave 24% at best to survive, and lost them for nothing. It also took Egypt with one tank when Germany could not reinforce it.
- Germany left 18 units in Caucasus facing an attack it rated 97-100% for Russia, and left Italy on 3 units with 12 US units in landing range.

**Setup or map (structural)**
- Egypt fell to 1 tank and 2 fighters and no ally could reach it the same round (no facility, India gone, Sahara sealed). UK, US, Germany and Japan all noted it.
- Russia and the US both move after Japan, so a tenth VP taken by Japan always faces two replies before the check. This time both replies worked.
- A bomber raid cuts Moscow from 5 builds to 2 unless Russia spends to repair; Russia's income is 15.

**Flagged as unfair or broken**
- `map` shows the Sahara as an ordinary border of Maghreb and Egypt though it is sealed; the US planned a round around it and Japan and Germany both still believed the route was open. `moves` lists coastal land as a cruiser destination and omits carrier moves to catch fighters (UK, Japan). `help` omits `repair` and `lossOrder`, and loss order locks once combat starts (Russia). `odds` needs a declared attack and `map` with no region prints "undefined" (all).

**Bot-improvement candidates (decision rules)**
- US: when the Axis holds 10 VP, put every unit in reach on the one VP you can take at 95%+ and skip neutrals (bot landed 4 on Italy and split the rest to Iberia and the Andes).
- Russia: before a decisive attack, set tanks as first losses when infantry and artillery must hold the territory afterwards, keep back enough infantry to hold the capital, and repair the capital facility before buying (bot: whole stack, default losses, no repair; 76% against 90%).
- UK: if the home army has no lift, buy transports until it can sail (bot: submarine, 1 transport, AA gun). Fly fighters to the allied stack next to the contested VP, not behind it.
- Japan, negative case: do not fly fighters into an allied stack that loses more than 75% of the time even with them.

## Round 6

**VP:** Axis 9, Allies 5 (win needs 10 held at round end). **Income:** Japan 53 (33 banked), UK 16 (21), Germany 26 (29), US 33 (36), Russia 18 (52).

- Japan (aggressive: yes, and better aimed): moved the whole battle fleet through Suez into the E. Mediterranean, sank a Russian destroyer, garrisoned Egypt with 5 units, took South Africa and briefly Urals. No losses on its own turn; lost a submarine, destroyer and 2 transports in the Java Sea afterwards.
- US (slow ramp: no, now the Allied anchor): holds Italy with 12 ground units plus 2 UK fighters, took the empty Philippines, cleared the Java Sea at 99% for 1 destroyer. Did not attack France.
- UK (the glue: tried, failed): landed 6 ground units on France at 85% and lost all of them to 7 German hits in one round (about 3 expected); killed 6 infantry. Fighters retreated to Italy. Income 16.
- Germany (strong early, wearing down: partly recovered): 5 tanks and a bomber took Caucasus for 1 infantry, the ninth Axis VP. France rebuilt to 12 units, 8 new units in Germany. Income still falling, 28 to 26.
- Russia (holding, fun: yes): retook Ukraine, the Baltic States and Urals, looted 33 credits from Japan, and has 10 units in Volga facing the 5 tanks in Caucasus. Moscow holds 1 tank behind a full screen. Bank 52.

**What decided the round:** Germany took Caucasus from the 9 units Russia left there, putting the Axis one VP from winning, and the UK's France landing failed on dice. The Allies' reply for round 7 is Russia's Volga stack against 5 tanks; the Axis threat is Japan's Egypt army landing on Italy or Caucasus under the fleet.

**Player mistakes (skill)**
- Japan took a facility with 1 infantry and left it there with a 66-credit bank: Russia retook it at 97% and seized 33.
- Russia left Caucasus on 5 infantry and 4 artillery with no tanks beside 5 German tanks and a bomber. The US left one empty transport in the W. Mediterranean and one infantry at sea.
- UK's France attack was sound at 85%; the loss was dice, not skill.

**Setup or map (structural)**
- Egypt opens Suez for its holder, so one captured territory let Japan's Pacific fleet into the Mediterranean and shut the US out of Egypt by sea.
- Germany builds only in Germany, two moves from Italy, so it cannot answer a US landing there in the same round.
- Urals changed hands twice in one round for 1 and 3 infantry: 2 AA guns do not defend a facility.

**Flagged as unfair or broken**
- Facility loot takes half the owner's whole bank from a non-capital (Urals: 7 from Russia, then 33 from Japan). Russia and Japan both flagged it.
- `map red_sea` omits the Suez link. `odds` needs a declared attack and may not count bombardment (stayed 85% for the UK). `help` lists transports at 7 credits, charge was 5. `help` omits: one unload territory per transport per turn, no landing from transports onto ground captured that turn, tanks stop on capturing empty territory. `moves` rejects unit ids. `map` with no region prints "undefined".
- Process: the UK copied the save to /tmp to preview moves (every command failed, no dice seen, copy deleted). Germany and Japan used private simulators with random seeds, not the game's dice.

**Bot-improvement candidates (decision rules)**
- Japan: when a strait opens onto an enemy-held sea next to a VP you hold, move the whole fleet through together and garrison that VP from loaded transports (bot: sent a submarine and destroyer, scattered carriers, sailed loaded transports away, left Egypt empty).
- US: when the Axis is one VP short, send every unit in reach to the Allied-held VP it can attack, before any new landing (bot: Azores units to Denmark).
- UK: prefer an 80%+ attack on an enemy VP over a neutral landing (bot: Iberia). Outcome was bad; the rule still stands.
- Germany: buy artillery over infantry when the next two turns are counterattacks, not defence (bot: 6 infantry, 1 artillery, AA gun).
- Negative case, all bots: never capture a facility with a force that cannot hold it while your bank is large.

## Round 7

**VP:** Axis 9, Allies 5 (Axis touched 10 mid-round). **Income (bank):** Japan 52 (55), UK 16 (22), Germany 18 (65), US 31 (35), Russia 31 (31).

- Japan (aggressive: yes, as team play): threw the Egypt army at Italy at 0% to soften it for Germany, blocked the W. Mediterranean with the fleet, flew 4 fighters to Caucasus, took Iran. Egypt and Interior China now stand empty.
- UK (the glue: yes): lifted 8 ground units from the UK through the Baltic and took Germany's capital at 89%, looting 14. Germany retook it and looted 20 back from the UK's 41 bank, so the raid cost the UK credits but cost Germany its whole build.
- Germany (wearing down: yes): retook Germany and took Italy at 74% for the tenth VP, but ended with 1 artillery there, 1 fighter in France, 3 units at home, income 18 and 65 credits it could not spend.
- US (slow ramp: still slow at the point of contact): 31 income and 9 transports, yet only 2 ground units reached France (59%, failed in one round). Took empty Borneo.
- Russia (holding, fun: yes, and decisive): tank took empty Danube, a second tank drove through to take Italy from 1 artillery at 93%. Also Poland and Siberia; income 18 to 31.

**What decided the round:** Germany spent its whole strike force taking Italy and could leave only 1 artillery on it; Russia, moving last, reached it with one tank through an empty Danube. The Axis win was stopped by turn order plus one undefended territory.

**Player mistakes (skill)**
- Germany left Danube empty and Italy on 1 artillery with 5 tanks sitting in Caucasus; one infantry in Danube would have won the game. Earlier it left its capital on 9 units with 4 UK transports in reach.
- The UK left 41 credits banked next to a capital-raid target's counterattack and lost 20. The US had 7 loaded-capable transports in the Atlantic and landed 2 units.
- Japan's 0% sacrifice was sound (raised Germany's odds), but it emptied Egypt, a VP.

**Setup or map (structural)**
- Losing the capital before your own turn removes that turn's build even if retaken; with one facility Germany has no fallback. Income fell 26 to 18 and 65 credits sit idle.
- Two Axis powers attack Italy back to back before the US moves; the W. Mediterranean strait lets one fleet shut the Allies out of Italy and Egypt.
- Fighters cross neutrals from Coastal China to Caucasus in one move, cutting Russia's retake from about 92% to about 1%.

**Flagged as unfair or broken**
- Germany: capital loss costing the full build plus loot "feels harsh". Japan: fighter overflight of neutrals "very strong". US: back-to-back Axis attacks "harsh but not broken". Russia: Caucasus stack very hard to attack.
- Tool: `odds` does not say whether bombardment counts; `odds` with no region prints "undefined: attacker wins 0%"; `help` omits `lossOrder` and tank pass-through after a capture; `endPhase` needs --force at capacity 0. Process: Japan read engine source and, with Germany, used private simulators.

**Bot-improvement candidates (decision rules)**
- Russia: if an enemy VP is two moves away behind an empty territory, capture the empty one with one tank first, then send a second tank through (bot planned Italy without the Danube move).
- UK: when the enemy capital's defence is beatable at 80%+ by transports in reach, load and land rather than buy and wait (bot: submarine, tank, no attack).
- US: when the Axis holds 10 VP, attack a VP, never a non-VP (bot: Denmark). Germany: after taking a VP, land fighters on the weakest VP in enemy reach, not the strongest stack (bot: both to Caucasus).

## Round 8

**VP:** Axis 8, Allies 6 (Axis started the round on 10, fell to 9 on the UK turn and 8 on Russia's). **Income (bank):** Japan 50 (52), UK 21 (23), Germany 20 (21), US 33 (38), Russia 25 (25).

- Japan (aggressive: yes): 6 fighters sank the whole UK Baltic fleet (cruiser, 2 destroyers, 4 transports) for 3 lost; 2 tanks ferried through the Black Sea retook Italy; sank a loaded US transport. Parked 3 fighters in Germany.
- UK (the glue: yes, decisively): with no navy left, loaded 3 infantry and 3 artillery onto US transports in W. Approaches and took France from 1 fighter, breaking the Axis 10.
- Germany (wearing down: yes): spent all 65 on 6 tanks, 1 artillery, 4 infantry at the 11-unit cap; took Danube at 90%; could not contest France; pulled 5 tanks out of Caucasus to Iran.
- US (slow ramp: improving): income 33, garrisoned France with 2 infantry and 2 fighters, sank Japan's stranded cruiser, took empty Indochina; 5 more ground units still a move from Europe.
- Russia (holding, fun: yes): walked 14 units into empty Caucasus for the VP; lost a tank and infantry at Danube on an 83% attack.

**What decided the round:** the UK's landing from allied transports on France, which Japan's fleet kill was meant to prevent, and Germany's choice to abandon Caucasus rather than lose 5 tanks. Two VP swung to the Allies in one round.

**Player mistakes (skill)**
- Germany held France with 1 fighter while on 10 VP, with US transports adjacent. Japan sank the UK fleet but not the US transports that carried the landing.
- Japan's cruiser auto-bombarded Italy, froze, and was sunk alone. Russia sent 2 units to Danube instead of the bot's larger attack and lost both; Poland is now empty.
- Germany leaving Caucasus empty was a forced retreat more than an error: Japan's simulations gave Russia close to 100% there.

**Setup or map (structural)**
- Allied units can ride an ally's transports on their own turn, so sinking one navy does not stop a landing. Fighters overflying neutrals and enemy land killed a 7-ship fleet in one turn.
- Germany's single 11-build facility caps how fast a 65 bank converts to units. US ground units still need about two turns to reach Europe.

**Flagged as unfair or broken**
- Japan: bombardment is automatic with no opt-out and freezes the ship; fighter overflight "very strong". UK: fleet lost between turns; allied-transport landings "very strong". Germany: build cap and capital-loss rule. US and Russia: nothing broken.
- Tool: deploy with "n":6 returned ok but placed 1 unit; `help` lists transports at 7, charge was 5, and omits allied transports, auto-bombard and the no-reload-after-unload rule; `moves` shows "none" in purchase and is unhelpful in support; cargo listed with its transport gives a false "doesn't border" error; `map`/`odds` without a region print "undefined". Process: Japan again used a private simulator and read engine source.

**Bot-improvement candidates (decision rules)**
- UK: when the Axis is at 10 VP, check landings from allied transports adjacent to an enemy VP before ending attack moves (bot: 2 transports, AA gun, no attack, which leaves the Axis on 10).
- Germany: when build slots, not credits, are the limit, buy the highest-value unit per slot (tanks) rather than infantry (bot: 7 infantry, 2 artillery, fighter, AA gun).
- Russia: when an enemy stack sits next to a recaptured VP, garrison the VP with the full stack, not 1 infantry (bot: 1 infantry to Caucasus, 3 tanks to Danube). US: with the Axis one VP short, reinforce the contested VP before chasing lone transports. Japan: do not leave units in a territory the enemy takes at about 100%.

## Round 9

**VP:** Axis 9, Allies 5 (8-6 at the start, 7-7 after the UK turn, 9-5 after Germany's). **Income (bank):** Japan 50 (53), UK 17 (28), Germany 20 (28), US 31 (35), Russia 31 (31). No power is stuck mid-turn; Japan opens round 10.

- Japan (aggressive: yes): 3 Germany-based fighters sank 3 loaded US transports at Azores (5 ground units drowned) for 1 fighter; took Indochina and Siberia; 5 tanks bought at India, 7 there now. Lost 2 tanks in Italy, the Siberia force and a transport.
- UK (the glue: yes, but spent): took Italy from France at 96% and empty Denmark for 7-7, then lost Italy, France and every unit on the continent to Germany. Income fell to 17; 6 new ground units and 3 transports wait at home.
- Germany (wearing down: reversed this round): split 6 tanks and 2 artillery to retake Italy and France at 99-100% each, +2 VP for 1 tank and 3 infantry. Lost Poland and Danube to Russia afterwards; income 20.
- US (slow ramp: yes, and costly): lost the Azores convoy and the France garrison between turns, then failed Indonesia at 62% (4 ground units and a fighter lost, 1 defender left). 8 ground units on 5 transports at Grand Banks, 2 bombers at home.
- Russia (holding, fun: yes): won Siberia, Iran and Poland, walked into empty Danube; income 20 to 31. Caucasus holds 7 infantry, 2 artillery, 4 tanks behind an Iran blocker.

**What decided the round:** Germany retaking two VP in one turn with a stack the Allies could not stop, after Japan's fighters removed the US reinforcements for France. The Axis needs one VP; Caucasus (12 Axis tanks at India) is the target, and Indonesia is held by 1 fighter.

**Player mistakes (skill)**
- UK emptied France to take Italy and threw 1 artillery at Danube at 54%; both VP were back in German hands the same round. Its own simulation said France fell at over 99% either way, so this was a trade of units for one turn of parity.
- US left 3 loaded transports at Azores within reach of fighters based in Germany, and attacked Indonesia at 62% rather than waiting for the carrier.
- Germany left Danube (4 credits, next to Berlin) empty; Japan left 2 tanks in Italy and 5 units in Siberia to die.

**Setup or map (structural)**
- Loaded transports defend at 1 and fighters can strike from an ally's land and recover on carriers that arrive later, so unescorted convoys are free kills. Tanks taking 2 hits make France close to unholdable next to Germany.
- One blocker fully stops a tank stack (Russia used 3 this round). US ground still needs about two turns to reach Europe.

**Flagged as unfair or broken**
- Nothing called broken. Japan: fighter strike plus carrier landing "very strong". UK: German tank stack. US: a fighter that retreats to land cannot rejoin its carrier in support moves. Russia: single-unit blockers very strong for the cost.
- Tool: `deploy` with n>1 returns ok but places 1; `help` lists transports at 7 (charged 5) and omits lossOrder and its lock once combat begins; fighter retreat with "to" set to a sea zone errors; `map` without a region prints "undefined". Process: Japan and UK used private simulators.

**Bot-improvement candidates (decision rules)**
- Germany: when two enemy-held VP are each takeable at 95% or better with a split stack, attack both; also walk 1 infantry into any empty adjacent enemy territory (bot: France only, 3 infantry and an AA gun).
- Japan: against transports with no escort, send fighters, not ships, and keep the fleet together (bot: 2 destroyers to Azores, 5 fighters on a lone infantry, ignored Siberia).
- UK: if a held VP falls at over 95% next turn whatever stays, use the garrison to take another VP instead (bot: destroyer, fighter, no attacks). Russia: place 1-unit blockers on every tank route to a VP stack.

## Round 10

**VP:** Axis 9, Allies 5 (unchanged all round). **Income (bank):** Japan 47 (52), UK 17 (17), Germany 24 (29), US 31 (38), Russia 30 (31). No power is stuck mid-turn; Japan opens round 11 (research phase).

- Japan (aggressive: yes): took the Iran blocker with 7 tanks for 1 infantry, sank all 3 UK transports for no loss, put 1 destroyer at Azores to block the US fleet. Bought 5 more tanks at India. Lost Manchuria afterwards (income 52 to 47).
- UK (the glue: not this round): no attacks, no lift; bought 2 fighters, 1 transport, 1 infantry. Income 17, one transport in the North Sea next to the Japanese fleet.
- Germany (wearing down: holding): retook Poland and Danube at 100% for no loss, then lost Danube again to Russia (2 tanks, 2 infantry). Moved 5 tanks from India to Iran. Berlin has 9 infantry; France has 2 units, Italy 1.
- US (slow ramp: yes): spent its whole turn sinking the Azores destroyer (lost 1 destroyer). 4 loaded transports, battleship and carrier now at Azores; 4 bombers (2 in the UK). No landing yet in round 10.
- Russia (holding, fun: yes): retook Danube and took Manchuria at 89%; income 30. Gave up Caucasus in advance: garrison moved to Ukraine, 1 infantry left.

**What decided the round:** two Axis blockers and one Allied retreat. Japan's destroyer cost the US a full turn against a France held by 2 units, and Germany's 5 tanks made Iran safe, so Russia abandoned Caucasus. The Axis will reach 10 VP on Japan's turn; the game now turns on whether the US (France 2 units, Italy 1) or Russia (empty Interior China, next to Manchuria) takes a VP back before round 11 ends.

**Player mistakes (skill)**
- Japan left Interior China (VP) empty with 2 Russian tanks adjacent in Manchuria, and Manchuria held by 4 infantry only; this is the Allies' cheapest reply to the 10th VP.
- UK left 3 unescorted transports beside the Japanese fleet (a repeat of the US loss in round 9). Germany left Italy with 1 artillery and France with 2 units in reach of 8 US ground units and 4 bombers.
- Russia's withdrawal rests on its own 25% estimate, not a tool figure; it concedes the VP but keeps 13 units for a counterattack.

**Setup or map (structural)**
- A 9-credit destroyer stops a battleship, carrier and 5 transports for a turn; a 3-credit infantry stops 12 tanks. Blockers may enter an empty sea zone only in support moves.
- Caucasus is a VP with no facility, reachable by two Axis powers stacking in Iran on separate turns. Victory is checked at round end, so the Allies, moving last, always get one answer.

**Flagged as unfair or broken**
- Nothing called broken. UK: a fleet parked next to the UK sinks transports between turns, and 17 income goes entirely to rebuilding lift. Japan, US, Russia: single-unit blockers too strong for the cost. Russia: two-power stack in Iran.
- Tool: `map` without a region still prints "undefined"; `help` does not say victory is checked only at round end.

**Bot-improvement candidates (decision rules)**
- Japan: when a VP is takeable next round at 90% or better, spend the whole buy on units that reach it and place 1 ship in the sea zone an enemy invasion fleet must cross (bot: destroyer, 2 transports, AA guns, 3 artillery).
- Germany: retake any territory held by 1 enemy unit at 100%, and move tanks into an ally's forward stack when that turns an enemy counterattack from about 90% to under 20% (bot: no attacks, AA guns).
- US: clear a blocker with overwhelming force and move the loaded fleet into the cleared zone the same turn (bot: 1 destroyer and 1 fighter). Russia: if a VP stack holds under about 30%, leave 1 blocker and keep the army for the counterattack.

## Round 11

**VP:** Axis 10, Allies 4 at round end (10 after Japan, 9 after the UK, 10 after Germany). **Income (bank):** Japan 48 (48), UK 17 (24), Germany 24 (29), US 31 (36), Russia 28 (30). The save shows WINNER Axis; no power is stuck mid-turn.

- Japan (aggressive: yes): took Caucasus at 100% with 12 tanks, then sank the whole US Azores fleet (battleship, carrier, 2 fighters, 4 transports with 8 land units) for 2 carriers, a destroyer and a submarine. Bought 4 fighters and 4 infantry to hold VPs.
- UK (the glue: yes): took France with 1 infantry, 1 artillery and 2 fighters, dropping the Axis to 9. Held it with 1 artillery; both fighters died in Danube.
- Germany (wearing down: no, decisive): retook France with 3 infantry for no loss and destroyed the Danube stack (4 Russian tanks, 3 artillery, 2 UK fighters) for 3 tanks. 5 tanks joined Japan's 12 in Caucasus.
- US (slow ramp: never arrived): no land unit in reach of a VP. 4 bombers sank a cruiser; 12 credits of research found Sonar.
- Russia (holding, fun: out of answers): every VP attack forecast 0%. Lost 2 tanks at Coastal China, took empty Poland.

**What decided the round:** the Azores battle. It removed the only Allied force that could retake France or Italy after Germany moved, so Germany's 3 infantry in France were enough.

**Player mistakes (skill)**
- US parked a loaded invasion fleet beside the Japanese fleet a second time (round 9, then round 11); also a wasted shore bombardment and 12 credits of research.
- Russia gave up Caucasus in round 10 and left 7 units in Danube in reach of 14 German units; its round 11 research (15 credits) could not help.
- UK held France with 1 artillery. Japan left Egypt, India and Indonesia empty, and nobody could punish it this round.

**Setup or map (structural)**
- Victory is checked at round end, but the last mover (Russia) had only stacked VPs nearby, so the "last answer" was empty.
- Troops on an ally's transport cannot land on the carrier's turn: a UK infantry sat beside empty Indonesia on a US transport.
- Caucasus is a VP with no facility that two Axis powers can stack (17 tanks). Germany cannot reinforce France the turn it retakes it.

**Flagged as unfair or broken**
- Nothing called broken. Tool: `lossOrder` is missing from `help` yet moved the Azores odds from 27% to 71%; research attempts were cut from 7 to 3 without warning; bombardment with no landing is accepted silently; `moves` rejects a unit id.
- Disclosure: Russia read the raw save and saw the US's secret research result (says no effect). Japan, US and Russia tested odds on scratch copies, no dice seen.

**Bot-improvement candidates (decision rules)**
- Japan: in a naval battle, lose empty carriers before fighters and warships (27% to 71%). When holding the threshold VP count, buy defenders, not transports and AA guns.
- UK: when the enemy is on the threshold, attack the weakest reachable VP with any landing at 90% or better (bot: fighters at a cruiser, no landing).
- Germany: when on the threshold, destroy the only enemy stack that can reach a VP before attacking elsewhere (bot: Ukraine, AA guns).
- Russia: when the enemy wins at round end and you move last, put everything into the best VP attack (bot: sent tanks to empty Korea).

## Result

**Winner: Axis, 10 VP to 4, at the end of round 11 of 16 (victory-point threshold).**
1. Japan drove a tank army through India and Iran; by round 10 Germany's 5 tanks made Iran safe and Russia abandoned Caucasus.
2. Single-unit blockers (a destroyer at Azores, infantry in front of tanks) cost the US a full turn in round 10 while France sat at 2 units.
3. In round 11 Japan took Caucasus for the 10th VP and sank the US invasion fleet at 71% after reordering casualties.
4. The UK retook France with a 2-unit landing; Germany took it straight back and wiped out Russia's Danube stack.
5. The US had no lift left and Russia faced 0% on every VP, so the Allies' last answers were empty.
