# Observer log: seed 800, setup live 0.4.7 (main 1a05168), five-agent game

## Round 1
- VP: Axis 7 / Allies 7 (win at 10). Income (banked): J 33 (38) · B 28 (32) · G 31 (34) · A 26 (26) · R 24 (24). State checked after the round: round 2, Japan to play, research phase; nobody stuck mid-turn.
- Japan (aggressive: yes). 4 of 4 attacks won for 2 infantry; took Interior China and Indonesia (both neutral VPs) plus Philippines and Russian Far East. Income 27 to 38, then back to 33 when Russia took Manchuria.
- UK (the glue: partly). Won all four sea battles and gutted the German surface navy, built at India (Burma stack 8 inf, 1 art, 1 tank). Then lost its carrier, cruiser and battleship to Germany's reply. Royal Navy is now 1 cruiser, 1 destroyer, 1 sub, 3 transports.
- Germany (strong early: yes, on land). 4 tanks bought; Poland holds 8 inf, 4 art, 7 tanks. Lost both fighters and the Ukraine bait (4 inf, 4 art). Navy is 4 submarines; air force is 1 bomber.
- US (slow ramp: yes). Took Mexico and Brazil (income 21 to 26), 18 land units staged in Eastern US with 3 transports. No contact with either Axis power yet.
- Russia (holding, fun: yes). 3 of 3 attacks won: Ukraine retaken, Finland and Manchuria taken, income 15 to 24. Moscow 11 inf, 7 art. Thin behind the front: Volga and Siberia empty, Urals only AA.
- What decided the round: Japan's two uncontested neutral VPs (Axis 5 to 7), and the UK-Germany naval exchange, which left both powers almost without surface ships.
Skill effects (player mistakes)
- UK left lossOrder unset and lost both fighters before the cruiser; then parked carrier + cruiser in the Baltic and the battleship in the North Sea inside German air and sub reach.
- Japan left 2 fighters in Manchuria behind 1 infantry (an 89% attack for Russia): lost both fighters and 5 income.
- Germany traded 2 fighters for the carrier and cruiser, and fed 4 inf + 4 art into Ukraine as bait that Russia took for 3 infantry.
Structural effects (setup or map)
- Japan can take two neutral VPs in round 1 at 77%+ odds for a 6-credit penalty, leaving the Axis 3 VP short before any Ally moves. Flagged by Japan and the US.
- UK moves before Germany and can sink most of the German surface fleet plus two subs before Germany's first turn. Flagged by Germany.
- Two-hit tanks at 8 credits look better value than any other land unit (Germany). Japan income 38 against the US's 21 at the US's first turn (US).
- Rough edges: default loss order spends fighters before cruisers; unplaced units are forfeit while unplaced facilities are refunded (UK).
- Tool faults (play.mjs, not the game): `odds` with no location reports an "undefined" battle at 0%; `odds` counts shelling ships before they are assigned; `map` with no region prints "undefined [undefined]"; `moves <unit id>` is rejected.
Bot-improvement candidates
- Neutral VP grab (Japan, US): attack a neutral when odds are 75%+ and it gives a VP or repays the 3-credit penalty within one turn of income. The bot attacked no neutrals as the US and skipped Indonesia as Japan.
- Bait, not stack (Germany): before moving the main stack into a territory, simulate the enemy's full counterattack; if the stack loses, send only the minimum force that wins and hold armour one step back.
- Blitz blocker (Russia): never empty a territory that sits between enemy tanks and your capital; leave 1 infantry.
- Fleet exposure (UK, Germany): do not end a naval move in a sea zone where enemy air plus subs in range win at 60%+; the UK's Baltic move failed this test, and the bot's battleship-to-Baltic plan would have too.
- Lift first (Japan): when 10+ land units sit on the capital island without transport, buy transports ahead of AA.

## Round 2
- VP: Axis 7 / Allies 7. Income (banked): J 39 (39) · B 27 (29) · G 32 (36) · A 26 (27) · R 16 (17). State checked after the round: round 3, Japan to play, research phase; nobody stuck mid-turn.
- Japan (aggressive: yes, and overextended). Took Malaya and Manchuria without loss, but lost 8 land units, a fighter and a bomber at Burma (96% forecast) and 2 cruisers + 1 destroyer in the Arabian Sea (97%). Interior China holds 2 infantry; Coastal China (VP) is empty.
- UK (the glue: no, pinned). No attacks; everything went to India (7 inf, 5 tanks, AA) against Japan's Malaya force and 5 transports. Passed up a ~99% capture of Interior China (1 VP). The home army is stranded: no transports, 4 German subs in the North Sea.
- Germany (strong early: yes). Retook Ukraine with 6 inf, 7 art, 11 tanks, killing 8 infantry for 2; took Baltic States. Ukraine stack is 7 inf, 7 art, 11 tanks, one step from Moscow. Poland is empty; France holds 2 infantry.
- US (slow ramp: yes). Still no contact. Battleship, carrier and 3 full transports (3 tanks, 3 inf) at Grand Banks, one turn from France or the UK.
- Russia (holding: no; fun: doubtful). Took Norway & Sweden, then abandoned Moscow for Urals (9 inf, 7 art, 3 tanks), leaving 1 infantry + 2 AA in the capital. Income 24 to 16.
- What decided the round: Germany's 11-tank stack in Ukraine made Russia give up Moscow without a fight (Axis VP 8 expected in round 3), and Japan's two failed 96%+ battles cost it the force that would have pressed India.
Skill effects (player mistakes)
- Japan and Germany each spent to within 2 credits and could not pay the 3-credit neutral penalty for a planned attack (Thailand/Indochina; Turkey).
- Japan resolved Burma with mode "all" after round 1 instead of round by round, giving up the retreat that would have saved the fighter and bomber.
- UK's India-first choice left a 1-VP, 4-income target at 2 infantry untouched; defensible, but it leaves the Allies with no VP answer to Moscow.
- The US bought before asking for the bot's purchase plan, so there is no purchase comparison this round.
Structural effects (setup or map)
- Russia cannot hold Moscow by round 3: tanks absorb one free hit each and repair every turn (11 free hits per battle), infantry are one-step, and Moscow deploys 5 a turn. Russia's own estimate was ~100% loss with every unit present. Flagged as unfair by Russia; single game, simplified simulation.
- Japan threatens India with nearly everything by round 2 while India builds 5 a turn; the UK has no slack for anything else (UK).
- The US needs two turns to cross even with the fleet staged; Japan earns 39 to its 26. Lend-Lease paid 1 credit with 1 of 4 routes open (US).
- To verify: two misses at 96% and 97% in one turn. Check `odds` against the engine's combat on those two setups (known fault: `odds` counts shelling ships before they are assigned).
- Tool faults (play.mjs): `moves` with no unit or region prints only "none of your units there"; `moves` drops neutral targets the power cannot afford without saying why; purchase gives no reminder of the neutral penalty.
Bot-improvement candidates
- Penalty reserve (Japan, Germany): if a neutral attack at 75%+ is available this turn, hold back 3 credits in purchase.
- Keep the fleet together (US): do not split escorts across two sea zones when one zone can carry every loaded transport; move as one stack and load all transports full.
- Capital triage (Russia): if the enemy's full attack on the capital wins at 90%+ even with every reachable unit defending, withdraw the army one step and leave 1 infantry, rather than feed it in.
- Casualty padding (Russia): add 1-2 infantry to a tank attack when they are in range, so losses fall on 3-credit units.
- Counter-threat defence (UK): skip a cheap capture when moving the attackers drops a VP facility's hold odds below 50%. Do not send a lone cruiser at a sub where 3+ enemy subs and a bomber can reply.
- Bomber range sanity (Germany): do not end a bomber's move in an ally's far theatre (the bot wanted Germany's bomber in Manchuria).

## Round 3
- VP: Axis 7 / Allies 7 (peaked Axis 8 / Allies 6 after Germany's turn). Income (banked): J 42 (47) · B 31 (31) · G 33 (47) · A 31 (33) · R 4 (4, capital lost). State checked after the round: round 4, Japan to play, research phase; nobody stuck mid-turn.
- Japan (aggressive: yes, and efficient this time). Took Thailand, Indochina and Borneo (neutrals) for 3 infantry and 9 credits, plus empty Siberia and Burma with 1 infantry each. Income 39 to 47, then 42 after the UK's reply. Did not attack India (7 inf, 5 tanks, AA).
- UK (the glue: yes, first time). Retook Burma (3 inf vs 1) and took Indonesia by sea with shelling (VP, no losses). India holds 6 inf, 4 tanks, 2 fighters, AA. Home army (8 inf, 2 art, 1 tank) still stranded.
- Germany (strong early: yes; wearing down: starting). Took Moscow (8 credits looted), Caucasus and Turkey without loss. Then lost France, and Russia's counterattack cut the Moscow stack from 5 inf, 6 art, 11 tanks to 11 tanks, 1 art.
- US (slow ramp: ending). First contact: took France with 3 tanks, 3 inf, 2 carrier fighters and battleship shelling, losing 3 infantry. Only 3 tanks hold it; 2 more transports and a bomber bought.
- Russia (holding: no; fun: doubtful). Threw 12 inf, 7 art, 5 tanks at Moscow at 66%; round 1 went 10 hits to 11, odds fell to 24%, retreated. Urals holds 4 inf, 7 art, 5 tanks, 2 AA. Income 4.
- What decided the round: Moscow and Caucasus fell for nothing (Axis +2 VP) and the Allies took both VPs back at the edges (France, Indonesia), each against 2 defenders. The trade keeps VP level but leaves Russia out of the game.
Skill effects (player mistakes)
- Germany listed an immobile AA gun in its France reinforcement; the whole move was rejected after a batched endPhase had closed the phase. France fell with 2 inf + 2 fighters. Germany's own call: player error, not balance.
- Russia set no lossOrder, so 11 infantry died while its 5 tanks never took their free hits. Effect on the 66% not measured.
- Russia emptied Moscow in round 2, then attacked it in round 3: the same army defending might have cost Germany more. Single game; not tested.
- Japan left Indonesia (VP) at 1 inf + 1 art inside reach of the UK's India transport.
Structural effects (setup or map)
- Two-hit tanks: 11 tanks give 11 free hits every battle. Third round running a player has flagged this (Germany R1, Russia R2 and R3).
- Capital loss leaves Russia on 4 income with a 3-build facility; it has no route back. Flagged as unfair by Russia.
- Neutrals are cheap for Japan: 3 credits plus about 1 infantry buys +2 income for good (Japan).
- A transport that unloads stays "unloaded" until its owner's next turn, so allies cannot reuse it (US, from engine code). UK home army stranded since round 1 (UK).
- Tool faults (play.mjs): one bad unit rejects a whole move with no partial apply; escorts cannot sail with a transport in attack moves and the error does not say what works; help omits lossOrder; `plan` truncates long unit lists; `odds` needs a declared attack; `map` with an unknown region prints an empty entry. Repeats: `odds`/`map` "undefined", `moves <unit id>`.
Bot-improvement candidates
- Neutral income grab (Japan): attack a neutral at 75%+ when its income repays the 3-credit fee within 2 turns, and reserve the fee in purchase. The bot planned none of three.
- Lightly held VP (UK, US): attack any VP territory within transport reach held by 2 or fewer units when odds are 80%+; commit carrier fighters and shelling ships to the landing. The bot planned no UK attack and left both US fighters out.
- Split for a second VP (Germany): when the main attack wins at 95%+ without them, peel off the minimum force that takes an adjacent VP at 80%+.
- Walk-in blocker (Japan): move 1 infantry into an empty territory that lies on an enemy tank's blitz path.
- Lift over AA (Japan, US): skip the facility or mobile AA when existing transports already carry a full turn's builds; with 10+ units waiting for ships, buy range (bomber) or transports.

## Round 4
- VP: Axis 9 / Allies 5 (win at 10; 7-7 at the start, 8-6 after Japan, 9-5 after Germany). Income (banked): J 46 (49) · B 27 (32) · G 42 (45) · A 26 (28) · R 1 (3, capital lost). State checked after the round: round 5, Japan to play, research phase; nobody stuck mid-turn.
- Japan (aggressive: yes, and patient). 3 of 3 attacks won: retook Indonesia (VP) with shelling, sank the UK Bengal squadron (cruiser, destroyer, transport) for 1 sub, took Burma (lost 1 inf + 2 art; 13 credits against about 4 expected). Thailand holds 6 inf, 5 art, 4 tanks; 2 bombers bought. Held off India as a clear underdog.
- UK (the glue: in Asia only). Retook Burma (2 inf + 2 fighters vs 1 art) to block the tank road to India; India holds 8 inf, 1 art, 4 tanks, 2 fighters, AA. Bought 2 transports for the home army, stranded since round 1. No navy left in Asia.
- Germany (strong early: yes; wearing down: not yet). Retook France (VP) with 5 inf, 4 tanks and the bomber for no loss; destroyed Russia's last army at Urals (12 tanks + 1 art vs 18 units, 7 tanks lost); took neutral Levant and empty Volga. Income 33 to 42. Lost all 3 submarines; the east is thin (Moscow 2 inf, Volga and Caucasus 1 each).
- US (slow ramp: yes, a turn late). Sank the 3 German subs for no loss and passed on France (only 2 units could land). 5 full transports (5 inf, 5 art) at Grand Banks; carrier, 2 fighters and 1 tank + 1 inf off Italy (1 inf); 2 more transports behind.
- Russia (holding: no; fun: no). No land units, no facility, 1 income. Its one destroyer screens the US carrier. Nothing to decide on its turn.
- What decided the round: Germany's France and Urals wins. France put the Axis on 9 VP and Urals removed Russia, so the Allies must take a VP back in round 5 or block Egypt (2 inf) and India at once.
Skill effects (player mistakes)
- The US left France on 3 tanks with no infantry in round 3; Germany took it back for nothing. The round-3 landing bought one turn of VP for 3 infantry and 3 tanks.
- The UK left the Bengal squadron in reach of Japan's fleet after the Indonesia landing: a cruiser, destroyer and transport for 1 sub, and Indonesia with them.
- Germany gave up all 3 subs in the Norwegian Sea to close the Arctic route. Cheap for Germany, but it now has no navy to contest the US crossing.
- Egypt (VP) has sat on 2 infantry all game; no Ally has reinforced it and it is now the Axis's winning target.
Structural effects (setup or map)
- Russia is out by round 4: 1 income, no units, no facility. Flagged by Russia, Germany and the US. Fourth round running that two-hit tanks are named as the cause (Urals: 12 tanks beat 18 units).
- UK gains in Asia do not last: Japan undid Burma and Indonesia in one turn, and India has no cheap way to cover Indonesia once the squadron is gone (Japan, UK).
- Shelling against small garrisons: 2 ships scored 2 hits on a 2-unit garrison before round one (Japan).
- US reinforcements take about two turns to reach Europe; Axis 9 VP in round 4 leaves no slack (US). UK home troops had no legal move even with 3 US transports alongside (UK, repeat).
- To verify: the UK paid 10 credits for 2 transports where help says 7 each (help text or price table wrong). Tool faults (play.mjs), all repeats: `odds` and `map` without a region print "undefined"; `moves <unit id>` needs a location.
Bot-improvement candidates
- Hold what you take (Germany): send enough infantry with a VP capture to survive the enemy's best reply landing; the bot sent 3 tanks + bomber to France and no infantry.
- One unit, one battle (Germany): the bot listed the same bomber for France and Urals. Assign each unit to one attack before scoring plans.
- Blitz-road blocker by attack (UK): if a 1-2 unit enemy blocker sits between an enemy tank stack and your VP facility, retake it at 80%+ with fighters that can fly home. The bot planned no attack and bought tanks and mobile AA instead of infantry and lift.
- Use everything on a free kill (US): add the battleship and bomber to a sea attack when no better target exists; do not send a lone bomber at a defended capital or park aircraft in an empty territory.
- Units over facility (Japan): skip a new facility when existing transports can deliver this turn's builds to the front next turn.

## Round 5
- VP: Axis 8 / Allies 6 (win at 10; 9-5 at the start, 8-6 after the UK took Italy, 9-5 after Germany retook it, 8-6 after the US took France). Income (banked): J 46 (48) · B 27 (35) · G 40 (46) · A 31 (33) · R 0 (4, capital lost). State checked after the round: round 6, Japan to play, research phase; nobody stuck mid-turn.
- Japan (aggressive: yes, and it cost the army). Took Burma with everything (1 inf lost), held off India at 25-30%, and parked 6 inf, 6 art, 4 tanks next to India's 8 inf, 4 tanks, 2 fighters. The UK destroyed the whole stack. Japan's mainland army is now 4 inf, 2 art in Thailand and 2 inf in Coastal China; the fleet and 7 transports are intact.
- UK (the glue: yes, best round so far). 3 of 3 attacks won: Italy (VP) by sea, Levant, and Burma at 71% (2 tanks and 2 fighters left). India is safe for at least two rounds. Italy and Levant were both lost again to Germany.
- Germany (wearing down: yes). Retook Italy and Levant and walked into Norway and Finland, then lost France and 8 inf + 3 tanks to the US. Income 45 to 40. Home stack is 4 inf, 2 art, 2 tanks; 8 tanks are spread from Turkey to Ukraine.
- US (slow ramp: arrived). Took France (VP) with everything at about 98%: 48 credits killed for 28 lost. 3 art + 1 tank hold it; 2 fighters block Egypt; 2 loaded transports wait at the Azores.
- Russia (holding: no; fun: no). One destroyer, 0 income, no facility. Moved the destroyer to screen the Azores transports.
- What decided the round: the UK's Burma attack removed Japan's only army that could reach a 10th VP, and the US took France. The Axis fell from one VP short with two live targets (India, Egypt) to 8 VP with one (Egypt, now held by 2 US fighters).
Skill effects (player mistakes)
- Japan left 16 units in Burma without the fighters or fleet able to defend them, next to a stack that the tool rated 71% to win. Waiting one turn in Thailand, or attacking Burma with a screen only, would have kept the army.
- Germany stacked 8 inf + 3 tanks in France with 5 loaded US transports, 3 fighters, a bomber and a battleship in reach, and lost the lot. The UK's Italy landing did not thin France after all; Germany retook Italy from its own reserve.
- Egypt (VP) was empty when the UK turn ended: the UK spent its Levant pair on a territory it could not hold. Only the US fighters closed the walk-in.
- France is held by 3 art + 1 tank against Germany's 4 inf, 2 art, 2 tanks, bomber and the Italy stack: likely retaken in round 6.
Structural effects (setup or map)
- Russia has no decisions for 11 more rounds: no land, and credits are useless without a facility (Russia, US, Germany). A minor or exile rule was suggested.
- Two-hit tanks, fifth round running: 4 tanks + 2 fighters finished 4 tanks + 2 art at Burma after all infantry were gone (UK).
- Egypt cannot be reinforced by land from West Africa (Sahara border impassable), so a VP sits on whatever arrives by sea or air (UK, US, Germany).
- Transports that unload cannot sail back the same turn, so each US transport delivers every second turn (US). A transport loading from two shores loses its remaining move, even in support moves (Japan).
- Tool faults (play.mjs): research prints "funded research" with no result; "no movement left" is the only message for the two-shore rule; `moves` prints "none" for an impassable border; a group move fails if one unit is already at the target; `map` with no region prints "undefined"; an empty purchase needs --force.
Bot-improvement candidates
- Pre-empt the stack (UK): when an enemy stack next to your VP facility will take it at 80%+ next turn and you can attack it now at 65%+, buy units that can attack this turn's builds' worth next turn (tanks, infantry at that facility) and attack first. The bot bought 3 transports, mobile AA and 1 artillery.
- Do not park in reach (Japan, as a negative): after a capture, score the enemy's best counterattack on the stack; if it wins at 60%+, leave a 1-2 unit screen and pull the rest back. The bot planned no attack at all, which also fails: it never opens the road.
- Mass on the VP (US): do not split a landing between two targets when the split drops the VP attack below 80%; the bot's Moscow raid left France at about 52% against 98% with everything.
- Fill the ships you have (US): with 8 transports and fewer land units than seats, buy infantry and tanks, not more transports or mobile AA.
- Block the winning walk-in (US, bot's own idea kept): when the enemy is 1-2 VP from winning and an empty VP is in reach, land aircraft or units there before anything else.
- Open the next VP (Germany): prefer a 1-unit attack on the territory that borders an empty enemy VP (Levant for Egypt) over adding that unit to an attack that already wins at 95%+.

## Round 6
- VP: Axis 10 / Allies 4 (win at 10; 9-5 after Japan took India, 10-4 after Germany retook France). Income (banked): J 51 (68) · B 22 (23) · G 45 (45) · A 26 (29) · R 0 (5, capital lost). State checked: round 6, WINNER Axis; the tool still shows "Russia to play, phase deploy", which is the finished game, not a stuck turn. Nothing was run.
- Japan (aggressive: yes, and it won the game). Took India (VP) by sea at 75% with 5 inf, 2 art, 5 aircraft and 2 ships shelling; lost 3 inf + 1 fighter, killed 8 units, looted 17 UK credits. Sent 2 fighters to Italy and garrisoned Interior China.
- UK (the glue: broke). 18 credits after the loot. The 2 Burma tanks hit India at 51% and died; 4 infantry ferried to France were destroyed there. No army left in Asia.
- Germany (wearing down: no, recovered). Retook France with 7 tanks, 2 art, 4 inf (lost the 4 inf, killed 8 units). Egypt at 98% ended in mutual destruction: empty, still UK-owned. Income 40 to 45.
- US (slow ramp: too slow by one turn). Only reply was Italy at 4%; all attackers lost. France (7 tanks, 2 art) was worse. 16 new units sit in Eastern US and Canada.
- Russia (holding: no; fun: no). One destroyer, no purchase, no attack. Moved last in the deciding round with nothing to do.
- What decided the round: a 75% India landing with strong dice, then France held by 3 art + 1 tank + 4 UK inf against 7 German tanks. Both VPs moved in one round and the only Ally who moves afterwards with an army had 4 land units afloat.
Skill effects (player mistakes)
- UK left India on 2 inf, 3 tanks, 2 fighters and an AA gun in reach of 7 transports and two carriers, after sending its tanks forward to Burma in round 5.
- US staged 2 loaded transports at the Azores in round 5, one sea move short of Moscow (2 inf + 1 art); it also skipped research before checking that this was the last turn.
- France was held with artillery, the worst defenders per credit, and the UK added 4 infantry to a stack that still lost to 7 two-hit tanks. Coastal China and Indonesia (Axis VPs) were empty and no Ally could reach them.
Structural effects (setup or map)
- Turn order J, B, G, A, R: a late Axis VP gain can only be answered by the US, whose ships deliver every second turn, and by an exiled Russia with no units (US, Russia).
- Capital-style loot on a VP facility: India's fall cost the UK its army, its Asian facility and 17 credits at once (UK, Russia). To verify: is loot meant to apply to a non-capital?
- Two-hit tanks, sixth round running: 7 tanks retook France losing only infantry. Egypt still cannot be reinforced by land (UK).
- To verify: `odds` gave 98% for bomber + tank + artillery against 2 fighters listed at d8, and the result was mutual destruction (Germany).
- Tool faults (play.mjs): `odds` without a region prints "undefined"; `moves <unit id>` says "none of your units there"; `moves` shows "none" for empty transports in attack moves; state shows a power "to play" after the winner is declared.
Bot-improvement candidates
- Last-chance rule (US): if the enemy holds the winning VP count at the start of your turn and no ally with an army moves after you, attack the best-odds enemy VP with everything, whatever the odds. The bot planned Norway, a Germany raid and 3 transports, which concedes.
- Reach and lift for a VP landing (Japan): when a VP is in transport range, buy fighters and infantry that can join or follow the landing; the bot wanted 4 tanks, mobile AA and 1 artillery. Then garrison each own VP an enemy unit can reach this round (Interior China against the Burma tanks).
- Counterattack reserve (Germany): one VP from winning, buy tanks at the capital to retake any VP lost this round; skip research and AA. The bot wanted research, 7 inf and 2 AA.
- Infantry to hold (UK): reinforce a held VP with infantry, not artillery; buy a fighter that reaches both the capital and the front over a third transport.

## Result
Winner: Axis, by holding 10 VP at the end of round 6 (of 16).
- Germany removed Russia by round 4 (Moscow, Urals, Caucasus), which put the Axis on 8-9 VP with two live targets, India and Egypt.
- Round 5 looked like the Allied turn: the UK destroyed Japan's Burma stack and the US took France, cutting the Axis to 8.
- Japan answered from the sea, not the land: its intact fleet and 7 transports took India at 75% with good dice (VP 9).
- The UK's 51% counterattack on India failed, and Germany's 7 tanks retook France from a thin artillery garrison (VP 10).
- The US had 4 land units in reach and lost a 4% attack on Italy; Russia had one destroyer. No Ally could take a VP back.
