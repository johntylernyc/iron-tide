# Observer log: seed 807, setup P4-S+M (Moscow +2, Urals +2, Siberia +3, Egypt +1 infantry), frozen bot rc1 2086bb0

## Round 1

**Score:** VP Axis 6, Allies 7 (win at 10). Income: Japan 36 (was 27), UK 29, Germany 32 (34 banked), US 26 (was 21), Russia 18 (was 15).

**Tracking**
- Japan, aggressive: yes. Four land wins (Philippines, Indochina, Interior China VP, Russian Far East), +9 income, 5 transports afloat, Indonesia VP next.
- US, slow ramp: yes. Took Brazil and Mexico (+5 income), fleet gathered in the Caribbean, landings planned for round 3.
- UK, the glue: yes. Cleared the Baltic and both Mediterranean zones, took Levant, 11 infantry in India. But both new Atlantic transports were sunk the same round.
- Germany, strong early then wearing down: wearing down far too early. Lost the whole surface navy before moving, then 8 tanks and 4 artillery in Ukraine. Left with 4 tanks.
- Russia, holding and fun: ahead of target. Retook Ukraine and killed 87 cr of German units for 27 cr.

**What decided the round:** the Ukraine exchange. Germany put 8 tanks, 4 artillery and 1 infantry next to the Moscow stack; Russia counterattacked at a forecast 100% and destroyed all of it.

**Player mistakes (skill)**
- Germany: massed its armour in Ukraine with 1 infantry as cover. The bot's plan (7 tanks plus aircraft) had the same exposure.
- Russia: two support moves were rejected because they included AA guns, so 7 infantry and 2 artillery stayed in Urals and Moscow holds only 3 infantry, 2 artillery. Discount this in round 2.
- UK: budgeted transports at 7 when UK pays 5. Japan: committed to Bay of Bengal before seeing it was 52%.

**Setup or map (structural)**
- UK moves before Germany and sinks the German Baltic and Mediterranean ships at no risk (Baltic forecast 100%). Germany starts its first turn with no destroyer or transport at sea.
- The extra Moscow infantry in P4-S+M make the round 1 Ukraine counterattack a certain win; this setup may over-correct on the eastern front.
- 5 German Atlantic submarines sink any UK transport built in round 1, and the US has no Atlantic destroyer to answer.
- Americas neutrals are very cheap for the US: 3 cr each, near-certain, +5 income a turn.

**Flagged unfair or broken:** Germany called the UK's pre-emptive naval wipe "harsh". Tool faults: `odds` only works after an irreversible declare; bombardment target must be chosen before any battle (not in `help`); `plan` suggests changes to moves already made; `deploy` ignores `n`; `map` with no region prints "undefined"; `help` lists aa_gun as "m1" though it cannot move.

**Bot-improvement candidates**
- Neutrals (US, UK): attack a neutral when the fee is 3 cr, win odds are 90% or more and the income repays the fee within 2 rounds. The bot planned none; players gained +5 (US) and +1 (UK).
- Exposure (Germany, both bot and player failed): before moving armour next to an enemy stack, forecast the counterattack; if it wins at 70% or more, send only what the infantry cover can protect, or don't go.
- Air vs submarines (US): never plan aircraft against submarines without a destroyer in the attack. The bot planned a battleship and fighter on the Azores submarine.
- Transports (Japan, UK): with idle land units at a coastal capital, buy transports before tanks or mobile AA; split new transports across zones so one submarine attack can't sink them all.

## Round 2

**Score:** VP Axis 7, Allies 7 (win at 10). Income: Japan 45 (47 banked), UK 28, Germany 33 (36 banked), US 28 (30 banked), Russia 18.

**Tracking**
- Japan, aggressive: yes. Took Indonesia (VP), Thailand, Borneo, Malaya and Burma for 9 cr of neutral fees; income 36 to 45 after the UK retook Burma and killed the 7-unit stack there.
- US, slow ramp: yes. Took Argentina by air, 6 transports afloat, 6 land units and the main fleet in Sargasso, two moves from France.
- UK, the glue: holding Asia, broken in the Atlantic. Burma retaken and India holds 7 infantry, but the battleship, carrier, cruiser and all 3 new transports are sunk. The UK has one destroyer and one transport left.
- Germany, strong early then wearing down: recovered. Retook Ukraine and killed Russia's field army (16 units), took Turkey, sank 5 UK ships for nothing. But only 4 artillery and 4 tanks hold Ukraine, and France has 1 infantry.
- Russia, holding and fun: holding. Lost the field army, took Norway & Sweden and Finland (Germany -3), Moscow has 13 infantry, 4 artillery.

**What decided the round:** two one-sided trades. Germany's Ukraine counterattack (about 98%) removed every Russian tank, and 3 submarines sank 51 cr of UK ships with no loss and no defender hits in 2 rounds (lucky, but forecast to be very profitable anyway).

**Player mistakes (skill)**
- Russia (round 1): left the whole field army in Ukraine in reach of Germany's counterattack. UK: built 3 transports beside 3 German submarines with one damaged battleship and no destroyer as cover, and spent all 30 cr so it could not pay the Congo fee.
- Japan: left 7 units in Burma beside India's 14; new fighters in Japan cannot reach India. Germany: France left on 1 infantry on the belief that the US cannot land there in round 3; the US reports it can.

**Setup or map (structural)**
- Ukraine is a kill zone: each side has now lost a whole army there to the next mover. It rewards whoever attacks second, not better play.
- Submarines against a fleet with no destroyer take free first strikes and aircraft cannot hit back. The UK cannot build in the Atlantic in rounds 1 or 2.
- Neutrals are underpriced: Japan paid 9 cr for +8 income and a VP; the US paid 3 cr for +2. Caucasus (VP) cannot be reinforced from Moscow or Urals in one move.

**Flagged unfair or broken:** Japan and the US both called neutrals too cheap; Germany called submarine first strike very strong. Tool faults: the submarine forecast reads "wins 0%, loses 100%" for a hugely profitable attack (misleads players and probably the bot); a transport loading from two territories loses a move with no warning; `odds` needs an irreversible declare; `odds` and `map` with no argument print "undefined"; `help` omits submerge; `moves` given a unit id says "none of your units there"; `map` omits the Panama canal link; "neighbouring neutrals reinforce" is announced but Argentina got none. Process: Russia briefly copied the save to /tmp, ran nothing on it and deleted it.

**Bot-improvement candidates**
- Neutrals (Japan, Germany, US; second round running): pay the 3 cr fee when win odds are 95% or more and the territory is a VP or repays the fee in 2 rounds; reserve the fee before buying. Use aircraft plus 1 or 2 land units so transports stay on their main route (US, Argentina).
- Cheap captures (Russia): attack any adjacent enemy territory held by 2 or fewer units when odds are 80% or more and the attackers are not needed to hold the capital. The bot planned no attacks.
- Submarine raids (Germany): score a naval attack by expected credits killed minus lost, not by win percentage, when the only survivors would be units that cannot be hit.
- Purchases (UK, Germany, Russia): the bot wanted tanks and mobile AA in all three; players bought infantry to cover the stack an enemy can reach next turn.

## Round 3

**Score:** VP Axis 8, Allies 6 (win at 10). Income: Japan 47 (48 banked), UK 26 (34 banked), Germany 33 (37 banked), US 29, Russia 18. Round 4 has started, Japan to play; no power was stuck.

**Tracking**
- Japan, aggressive: yes, and overreached. Retook Burma (killed 9 units, lost 4), took Siberia, sank a loaded UK transport in the Red Sea, then lost all 6 units of the India landing at a forecast 94%.
- US, slow ramp: ramp finished. Took Maghreb; 12 land units on 6 transports with two carrier groups sit in the Central Atlantic and Azores, able to hit Italy or France in round 4.
- UK, the glue: yes. India held (7 infantry, 1 fighter, AA), 3 German submarines sunk by 1 destroyer and 2 fighters, both fighters landed in Moscow. Home army of 11 units still has no transports.
- Germany, strong early then wearing down: peak reach, thin behind it. Took Caucasus (VP), Levant and Baltic at no loss, but lost Ukraine, Baltic and all 3 submarines; Italy (VP) has 1 infantry.
- Russia, holding and fun: holding. Retook Ukraine and Baltic for 1 infantry, 12 units massed in Volga next to Caucasus.

**What decided the round:** Germany's free Caucasus capture made it 8-6, and Japan's failed India landing kept it from 9. The UK's 42% submarine hunt came off with no loss, which removed Germany's Atlantic threat before the US crossing.

**Player mistakes (skill)**
- Japan: split one force across Burma and India, and resolved India with mode "all", so it could not withdraw after a bad first round.
- Germany: left 1 tank in Baltic and 1 infantry in Ukraine as "bait" that Russia took for +5 income; Italy left on 1 infantry with 12 US land units in range.
- Russia: 2 infantry on a VP (Caucasus) beside 4 German artillery and a bomber. UK: none this round; the submarine attack was a good credit trade at poor win odds.

**Setup or map (structural)**
- Caucasus (VP) cannot be reached from Moscow or Urals in one move, so it falls cheaply (second round flagged). Round-end VP check with Russia last gives the Allies the final reply.
- Japan earns 47 to the UK's 26 and India builds only 5 a turn; the +1 Egypt infantry has not changed Egypt (2 infantry facing 2 tanks in Turkey and 4 units in Levant).
- An empty transport can sail, load, return and unload in one support phase (Japan to Thailand), which makes Japan's reinforcement near-instant.

**Flagged unfair or broken:** submarines swing from dominant to helpless on one destroyer (Germany); empty territories are free income (Germany); neutral Maghreb nearly free at 3 cr (US). Tool faults: `deploy` ignores "n" and places one unit per call; `odds` needs an irreversible declare and shows only win/lose for submarine fights; the India battle line did not show bombardment results; a cruiser named to bombard stayed in Sargasso and did not fire, with no warning (the log confirms only the battleship fired); the tank that took empty Baltic had no move left despite move 2; the empty-sea-zone error does not say transports go first; `map` with no argument prints "undefined"; `state` reads as if the Axis moves last.

**Bot-improvement candidates**
- Submarine hunts (UK): when a destroyer and aircraft can reach enemy submarines, attack if expected credits killed exceed expected credits lost, whatever the win percentage. The bot planned no attack.
- Split captures (Germany, Russia): size each attack to about 95% and send the surplus to other adjacent empty or 1-unit territories. The bot sent everything at one target and ignored free Levant and Ukraine.
- Purchases (UK, Germany, Russia; third round running): buy infantry for the stack an enemy can reach next turn, not tanks and mobile AA.
- Urgency (US): when the enemy is within 2 VP of winning, route transports at the nearest enemy VP, not at a neutral (the bot wanted Andes via Panama).

## Round 4

**Score:** VP Axis 9, Allies 5 (win at 10). Income: Japan 52 (69 banked), UK 19 (24 banked), Germany 27 (37 banked), US 33 (35 banked), Russia 22 (24 banked). Round 5 has started, Japan to play; no power was stuck.

**Tracking**
- Japan, aggressive: yes, and it paid. Took India (VP, facility, 17 cr loot) at 95% for 2 infantry, 2 artillery and a bomber, then flew 5 fighters into German Caucasus. Carriers and a transport sit in the Arabian Sea.
- US, slow ramp: now the Allied striker. Took Italy (VP) with 3 infantry, 4 fighters and bombardment at no loss; 7 loaded units in W. Mediterranean and 6 more at Azores.
- UK, the glue: fading. Lost India and Egypt in one round, income down from 26 to 19, no attack made. Bought 3 transports for a round-5 Channel landing; both fighters went home from Moscow.
- Germany, strong early then wearing down: yes. Took Egypt (VP) and Ukraine, briefly reaching 10 VP, then lost Italy, Ukraine and empty Poland. Income fell from 33 to 27.
- Russia, holding and fun: holding. Retook Ukraine at 100%, walked into Poland (+4), income 18 to 22. Did not attack Caucasus.

**What decided the round:** the Axis reached 10 VP mid-round (India, then Egypt), and the US capture of 3-infantry Italy pulled it back to 9 before the round-end check. Japan's 5 fighters in Caucasus stopped Russia's 12-unit Volga stack from trying a second reply.

**Player mistakes (skill)**
- Germany: held Italy with 3 infantry while 13 infantry sat next door in France, which cost the win this round; also left Poland empty (-4 income).
- Russia: left the submarine in Barents and lost it to ice. Japan: none of note. UK: none this round; Egypt was past saving.
- US: Italy is held by 3 infantry beside Germany's 16-unit France stack, so Germany can retake it in round 5 and reach 10 again unless the Allies take another VP.

**Setup or map (structural)**
- The +1 Egypt infantry did nothing: Egypt has no facility in reach and fell to 5 units at over 99%. India builds 5 a turn against Japan's 52 income and 3 bombarding ships.
- Caucasus, Egypt, Ukraine: thinly held VPs and border lands change hands for almost nothing (third round flagged for Caucasus).
- Turn order gives the US and Russia the last reply before the VP check, which is all that kept the game alive.

**Flagged unfair or broken:** AA hitting each aircraft on 4 of 10 (Japan); fighters that fought landing 2 spaces on in an ally's front-line VP (Japan, Russia); capture taking the whole bank, 17 cr at India (UK); a 10 VP race the US must answer every turn (US). Tool faults: `odds` and `map` with no argument print "undefined" and `odds` adds a false 0% line; `odds` needs an irreversible declare; `moves` shows "none" for units that can move; `deploy` places one unit per call; the captured-facility build ban shows only at deploy, after purchase; `map` shows Sahara as a normal border of Maghreb and Egypt but no move is possible; no ice warning for the Barents submarine.

**Bot-improvement candidates**
- Target value (Japan): rank targets by VP + income + facility + enemy bank, and prefer the one only this power can reach; leave a VP an ally can take alone (Egypt) to that ally. The bot ignored India for Egypt and the Urals.
- Ally VP defence (Japan): after combat, land fighters in an allied VP that an enemy stack borders if that lowers the enemy's odds below about 30%. The bot chose safe Levant.
- Sized attacks (Germany, Russia; second round running): send only enough for about 95%, then use the surplus on other targets and empty territories (Poland) or to hold a threatened VP. The bot sent 15 units at 2 defenders.
- Lost causes (UK): if a territory falls at over 95% even with reinforcement, do not fly aircraft into it. The bot wanted both fighters in Egypt.
- Thin holds (US): garrison a captured VP with the minimum when the enemy can retake it whatever is sent, and keep the loaded force for the next strike. The bot piled everything into Italy.

## Round 5

**Score:** VP Axis 10, Allies 4 (win at 10). Income: Japan 52 (52 banked), UK 19 (24), Germany 37 (37), US 29 (32), Russia 15 (16). Game over: Axis win at the round-5 check. Russia's turn stopped in its deploy phase when the winner was declared; no power was stuck and I took no action.

**Tracking**
- Japan, aggressive: yes, and decisive. Took 3-infantry Italy with 1 tank shipped from India through Suez, 5 Caucasus fighters and 2 cruisers, at no loss; 7 fighters then held Caucasus.
- US, slow ramp: arrived in force (15 land units, 4 fighters) but split it over France and Italy. It killed all 22 defenders and captured neither.
- UK, the glue: yes for one turn. Retook Italy from Japan's lone tank (10 to 9 VP), then lost all 5 units to Germany. Income 19.
- Germany, strong early then wearing down: strong again. Retook Italy, Poland and Ukraine, income 27 to 37, but lost its whole western army (22 units) to the US.
- Russia, holding and fun: neither by the end. Income fell from 22 to 15, and its only move was a 1% attack on Caucasus that lost all 14 units.

**What decided the round:** the US won both battles with only fighters left, so France and Italy stayed German while empty. Russia, moving last, could reach only Caucasus, which 7 Japanese fighters and a German fighter and bomber defended.

**Player mistakes (skill)**
- US: split the force (its own figures: about 92% France, 85% Italy, about 100% for everything at France) and did not set attLandLast, so tanks died before fighters. Either fix alone keeps the game alive.
- Germany (round 4, paid for now) and US (round 4): Italy held by 3 infantry twice. Russia: spent 15 cr on research on the last turn.

**Setup or map (structural)**
- The P4-S+M infantry (Moscow, Urals, Siberia) never reached a VP: Caucasus is out of one infantry move from Moscow and Urals. The extra Egypt infantry did nothing (round 4).
- Italy changed hands three times in one round; thin VPs flip for almost nothing (fourth round flagged).
- Ally fighters defending at 8 in a front-line VP make Caucasus depend on Japan, not Germany. Suez opens to all Axis ships once Germany holds Egypt.
- Only capitals build in Europe, so Germany cannot reinforce France or Italy in the turn it retakes them.

**Flagged unfair or broken:** attLandLast is off by default, locked once combat starts and missing from `help`; `odds` counts an air-only win as a win and seems to leave out bombardment; the report says "Victory at France" with Germany still the owner (US). An emptied VP still counts for its old owner (Russia). Tool faults: `map` with no argument prints "undefined"; `moves` takes a location and prints "none" without one; `deploy` places one unit per call; `odds` needs a declared attack. Process notes: Russia printed every power's breakthrough lists from the save (all empty) and tested odds on a /tmp copy; Germany's shell function clashed with a `git add` alias (calls failed, nothing changed).

**Bot-improvement candidates**
- VP emergency (Russia, UK, US): if the enemy holds the winning VP count and this power moves before the check, attack the reachable enemy VP with the best capture odds, however low; never spend the turn on a non-VP target. The bot sent Russia to Ukraine and gave the UK no attack.
- Capture, not kill (US): when attacking a VP, set attLandLast and score the attack by the chance a land unit survives, not by the chance the defenders die.
- One sure VP over two likely (US): when one VP is enough to stop a loss, mass on the single target with the best capture odds.
- Winning VP (Japan): if one capture reaches the VP threshold, take it before any income target. The bot wanted the Urals and a facility.
- Clear the threat (Germany): attack the enemy stack bordering a threatened VP if that raises the hold odds (8% to 98% for Caucasus), and buy infantry over AA when a VP hold is in doubt.

## Result

**Winner: Axis, by holding 10 VP at the end of round 5 of 16.**
1. Japan took India and Germany took Egypt in round 4, putting the Axis on 10 VP; only a US capture of Italy kept the game going.
2. In round 5 Japan retook 3-infantry Italy with one tank, 5 fighters and 2 cruisers, back to 10.
3. The UK landed 6 units and took Italy (9), and Germany retook it with 14 units while also clearing Ukraine and Poland (10).
4. The US attacked France and Italy together and killed all 22 defenders, but only its fighters survived, so it captured neither.
5. Russia's 1% attack on Caucasus lost all 14 units to the Axis aircraft there, and the round ended with the Axis on 10.
