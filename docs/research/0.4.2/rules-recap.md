## At a glance

These are the rules as the engine plays them on the 0.4.2 research branch, read from the code rather than the docs. Nothing has been changed for this recap.

- **The base game is simple:** d10 dice, 13 units, 6 phases, 10 of 13 VP held at the end of a round (today from round 4), or after round 16 the most income (*approved: the most VP*).
- **Each power has one national ability, but several do more than one thing:**
  - US: 3 parts (mobilisation, Lend-Lease, facilities and research);
  - Russia: 3 parts (mass levy, scorched earth, Russian Winter);
  - UK: 2 parts (cheaper transports, imperial shipping);
  - Japan: 2 parts (bigger carriers, air bonus at sea);
  - Germany: 1 part (Blitzkrieg).
- **About 30 rules change what happens because of something a player did:** a capital falling, liberation, loot, scorched earth, the neutral penalty, Arctic ice, canals, sea passage, landing rules, submarines, retreats, facility bombing, Lend-Lease routes, and 7 research breakthroughs.
- **About 20 interactions are surprising or misbehave,** and **14 places say one thing in the game text and do another in the code.** The approved changes below add 10 more corrections. Those two lists are where the complexity actually bites.

**0.4.2 so far** (approved; nothing below is new beyond it):
- sea passage;
- 14 new coastlines and 3 land borders;
- Denmark, Finland and Iceland split out;
- scorched earth at 0, then half (*being replaced by a flat half, see below*);
- the neutral penalty taken from income (*being replaced: paid from the bank at the moment of the attack, see below*);
- bombardment at 1 shot per ship, capped at the troops landing.

**Approved, not yet in the engine:**
- Italy becomes a VP; Ukraine does not. That makes 14 VP in play; the threshold stays at 10 for now, pending a test.
- The 10-VP win counts from the start of the game, not from round 4.
- After round 16, **the most VP wins**, with income as the tiebreak when VP are level (today: the most income).
- You can't end your turn while any bought unit still has a legal placement (today unplaced units are lost). Once none of the remaining units can legally be placed (for example, a ship whose facility borders only seas holding enemy ships), the turn can end and those units are forfeit, with no refund.
- **Bombers attack higher than fighters:** bomber attack 7, fighter attack 6 (today the fighter has 7 and the bomber 6). Costs and defence are unchanged: the fighter keeps defence 8.
- **Lend-Lease routes** close only for Axis warships (subs, destroyers, cruisers, carriers, battleships), submerged subs included. Transports never close a route. This applies to every Lend-Lease sea zone, so the North Atlantic route now closes for any Axis warship, not only German subs.
- **Even breakthrough odds:** each remaining breakthrough is equally likely.
- **All attackers fight.** Fighters and carriers move separately in attack moves; every unit that ends in a battle zone attacks, deck fighters included.
- **Penalties settle when the action happens.** Nothing is deferred for the table to remember next turn. *Neutral penalty (approved): when your units enter an occupied neutral in attack moves, you pay 3 credits from your bank right then. If you don't have 3, you can't make the move. A declared landing that never happens has still been paid for.*
- **No support moves after battle.** Units that took part in a battle can't move in support moves; today any movement they have left can be used. *Assumed: aircraft still fly to land, under the landing rule below.*
- **Liberation.** If the ally has nothing left or has lost its capital, liberated land goes to the liberator's team until the ally's capital is restored. When it is restored, every territory the liberator holds that the ally owned at the start of the game goes back to the ally at once. Land the ally gained during the game stays with the liberator. Liberating the capital itself counts as the restoration. Loot stays with the liberator. *Example: Germany takes the Caucasus, then Moscow falls. The UK liberates the Caucasus and holds it. When Moscow is retaken, the Caucasus goes back to Russia.* No units rise when land is liberated while the ally has lost its capital. *Open: do 2 infantry still rise when the capital itself is liberated?*
- **Aircraft landing.**
  - **Where attackers land:** aircraft must land where they were eligible to land during attack moves. If a carrier was needed to catch them, that carrier must move there. Safe landings are your own or an allied carrier, your own or allied land, or land an ally captured on its own earlier turn. Land captured this turn never counts.
  - **When they're lost:** only if their carrier is destroyed in combat. *Defending* aircraft whose carrier sinks get a 1-space move during the attacker's support moves, and the engine picks the landing spot for them. If none is in reach, they crash and are forfeit. *Attacking* aircraft never get that move: if their carrier sinks or their landing spot is lost, they're lost.
  - **Defending aircraft on land** never retreat or move: they fight, and the invader must destroy them, with every other defender, to take the territory. The engine already works this way.
  - **Kamikaze** stays the exception: with it, aircraft may attack with no landing in range, and survivors that can't land are lost.
  - **Landing choice:** when several spots are in reach, the engine picks your own carrier or land before an ally's, then the spot with the most defence, then the closest.
- **Japan's air bonus:** only fighters get +1, and only when attacking in sea battles (today all Japanese aircraft attacking at sea get it).
- **Mass levy:** only facilities in Russia's original territories raise infantry; one Russia retakes raises again, and one it builds on captured land raises nothing. Fully bombed-out facilities never raise anything.
- **Sub-dive landings:** if a sea battle ends because the enemy subs dive, the declared landing goes ahead.
- **Retreats onto fresh captures:** a retreat that would put aircraft on land captured this turn is refused.
- Facilities can go on any land territory that has income, not only income 2 or more. A 1-income facility builds 1 unit (3 for the US). (Russia's mass levy follows its own rule above.)
- Scorched earth becomes one flat rule: **half the income, rounded up**, for as long as the land is held, and **only on Russia's original territories**. With rounding up, a 1-income territory still pays 1.

## The standard rules in brief

| Topic | Rule |
|---|---|
| Dice | One d10 per unit; it hits on a roll at or under its number. Modifiers cap at 10. |
| Turn order | Japan, United Kingdom, Germany, United States, Russia. A power with no income and no units is skipped. |
| Phases | Six phases: research (if the option is on), purchase, attack moves, combat, support moves, deploy. Two automatic steps bracket them. **Start of turn:** your damaged tanks and battleships are repaired to full, free and wherever they are, and Russia's mass levy happens. **End of turn:** income is collected. |
| Income | Collected at the **end of your own turn**: the sum of your territories, halved if an enemy holds your capital, then the US bonus. Credits carry over. (Today a neutral-attack debt also comes off here; *approved:* the penalty is paid from the bank on entry instead, so there's no debt.) |
| Purchase | Only as many units as your facilities can place this turn. Refunds are allowed during purchase. |
| Facilities | 15 credits. Buy in purchase, place in deploy, on land you held all turn with income 2+ (*approved: any income, not yet in the engine*). Produces from next turn. Capacity = the territory's income (+2 for the US), minus bomb damage. |
| Deploy | Only at facilities held since your turn began. Ships go to a clear adjacent sea; fighters can go onto an adjacent carrier. **Units left unplaced are lost** (*approved: you can't end the turn while any unit can still legally be placed; units that can't be placed are forfeit; not yet in the engine*). |
| Land moves | Walk through friendly land at any time. In attack moves, enter one enemy or neutral territory and stop, unless you're a tank blitzing through empty enemy land. Support moves stay on friendly land. |
| Sea moves | Through sea zones and open canals. Stop in an enemy-held zone only to attack. |
| Air moves | Over anything, but can't stop in the Sahara. An attack needs a landing still in range afterwards. Aircraft with nowhere to land after support moves are lost (*approved: replaced by the aircraft-landing rule above; not yet in the engine*). |
| Combat | On land, AA fires first, then bombardment if it's a landing. At sea, subs strike first every round unless the enemy has a destroyer. Then both sides roll at once. The attacker sets a loss order; **the defender's losses are automatic, cheapest first** (*planned later: a player-set defence strategy, #271*). The attacker may retreat after a round; defenders never do. |
| Capture | Win with a land unit alive, or walk into empty enemy or neutral land. |
| Victory | 10 VP held at the end of a round, today from round 4 (*approved: from round 1, not yet in the engine*). If both teams qualify: more VP, then income. A team wins outright if the other team owns no facility. After round 16, the code today gives the win to more total income (*approved: the most VP wins, income breaks a tie; not yet in the engine*). |

## Units

| Unit | Cost | Attack | Defence | Move | Hits | Special |
|---|---|---|---|---|---|---|
| Infantry | 3 | 3 | 4 | 1 | 1 | +2 attack when paired with an artillery |
| Artillery | 5 | 5 | 3 | 1 | 1 | Boosts one attacking infantry by +2 |
| Tank | 8 | 6 | 5 | 2 | 2 | Blitz through empty enemy land, capturing it |
| AA gun | 5 | 0 | 0 | 0 | 1 | Never moves. One die per attacking aircraft, hits on 4 or less, in the first round only; also fires at raiding bombers |
| Mobile AA | 7 | 0 | 0 | 1 | 1 | Hits on 3 or less, at most 3 dice; can go with an attack |
| Fighter | 10 | 7 | 8 | 4 | 1 | Must land; can use carriers. *Approved: attack 6 (the bomber gets 7)* |
| Bomber | 13 | 6 | 2 | 6 | 1 | Must land; raids facilities (d6 damage) |
| Submarine | 8 | 5 | 3 | 2 | 1 | Strikes first and can submerge unless the enemy has a destroyer; can't hit aircraft |
| Destroyer | 9 | 5 | 5 | 3 | 1 | Cancels sub first strike and diving; lets your aircraft hit subs |
| Cruiser | 12 | 6 | 6 | 3 | 1 | 1 bombardment shot |
| Carrier | 16 | 0 | 4 | 2 | 1 | Holds 2 fighters (Japan: 3). Today its aircraft are lost if it sinks. *Approved, not yet in the engine:* if a defending carrier is destroyed, its surviving fighters get a 1-space move in support moves to land safely, or crash. Attacking fighters get no such move |
| Battleship | 20 | 8 | 8 | 2 | 2 | 1 bombardment shot (2 before 0.4.2) |
| Transport | 7 | 0 | 1 | 2 | 1 | 2 land units, at most 1 heavy; dies last; can't move again after unloading |

## The five powers

### Japan · Axis, plays 1st · starts at income 27 · capital Tokyo
- **Carrier air groups.** Carriers hold 3 fighters. Today all Japanese aircraft get +1 when attacking in sea battles, with no bonus on defence. *Approved: only fighters, attacking only. The code changes (bombers lose the bonus), and the game text ("+1 in sea battles") is corrected to match.*
- Nothing else in the rules singles Japan out.

### United Kingdom · Allies, plays 2nd · starts at income 28 · capital London
- **Imperial shipping.** Transports cost 5 instead of 7.
- **Once per turn, in support moves,** one UK land unit can jump between any two UK coastal territories, however far apart. Today that includes a unit that fought this turn. *Approved: a unit that took part in a battle can't be shipped; not yet in the engine.*
- **Receives 1 credit of Lend-Lease** from the US while the North Atlantic route is open.

### Germany · Axis, plays 3rd · starts at income 32 · capital Berlin
- **Blitzkrieg.** In the first round of a battle, German tanks that started the turn on German land attack at 7. *It doesn't stack with Heavy tanks: both give 7.*
- **German submarines close the US-to-UK Lend-Lease route** while they're in the North Sea, North Atlantic or Western Approaches, even when submerged. *Approved: any Axis warship there closes it, not only German subs.*

### United States · Allies, plays 4th · starts at income 23 · capital Washington
- **Mobilisation.** +1 income per round from round 2, up to +6, never halved by capital loss.
- **Lend-Lease** is paid out of that bonus, up to 4 credits a turn, UK first. The US keeps the rest. In practice this is why the US ramp is hard to see. The four routes:
  - **North Atlantic → UK:** closed by any German sub in the North Sea, North Atlantic or Western Approaches (*approved: any Axis warship*).
  - **Arctic convoys → Russia:** closed in winter, or by any Axis unit in the Barents Sea (*approved: Axis warships only*).
  - **Persian corridor → Russia:** open only while the Allies own Iran (neutral at the start) and Russia owns the Caucasus.
  - **Pacific route → Russia:** open only while Russia owns the Russian Far East and no Axis unit is in the Okhotsk Sea or North Pacific (*approved: Axis warships only*).
- **Facilities** the US owns, anywhere, build 2 more units each.
- **Research** costs 4 instead of 5.

### Russia · Allies, plays 5th · starts at income 19 · capital Moscow
- **Mass levy.** At the start of each Russian turn, every facility Russia holds raises 1 free infantry, without using capacity. Today that includes captured and fully bombed-out facilities. *Approved: a facility raises infantry only if it's in a territory Russia owned at the start of the game, so an original facility Russia retakes raises again, and one Russia builds on captured land raises nothing. Fully bombed-out facilities never raise anything. Not yet in the engine.*
- **Scorched earth (0.4.2).** Land captured from Russia pays the captor nothing at the first collection, then half for as long as it's held. It stops only when Russia gets it back. *Approved: one flat rule, half rounded up, on Russia's original territories only.*
- **Russian Winter.** In rounds 4, 8, 12 and 16, Russian defenders on Russian land hit 1 higher, so infantry defend at 5. Aircraft defending there get it too.
- **Receives up to 3 credits of Lend-Lease,** paid at the end of the US turn.

## Exceptions triggered by play

| What happens | Trigger | Effect |
|---|---|---|
| Capital lost | An enemy holds your capital at your income time | Income halved (the US bonus is added after, so it's never halved) |
| Liberation | You take land whose original owner is your ally | It goes back to that ally, even one with nothing left (*approved: if the ally has nothing left or has lost its capital, the liberator holds the land; when the capital is retaken, all of the ally's original territories return to it*) |
| The people rise | A liberation while the ally doesn't hold its capital (including liberating the capital itself) | 2 of the ally's infantry appear there (*approved: none when liberating other land while the capital is lost; open: when the capital itself is liberated*) |
| Loot | You take a territory with a facility from an enemy | You get half of that enemy's banked credits. Loot never comes from an ally. When you liberate an ally's facility, the loot comes from the enemy occupier and goes to you, the liberator (approved) |
| Scorched earth | Anyone except Russia takes land from Russia (*approved: only Russia's original territories*) | 0 at the first collection, then half, until Russia retakes it (*approved: half the income, rounded up, for as long as it's held*) |
| Neutral penalty | Your units move into a neutral territory with units | 3 credits off this turn's income, once per territory. Every neutral *next to it* gains 1 infantry (*approved: pay 3 from your bank as you enter, or you can't enter*) |
| Empty neutral | You move into a neutral territory with no units | Captured on the spot, free |
| Arctic ice | Winter rounds, with the Arctic ice option on | No ships may enter the three Arctic zones. Ships already there may only step out to the exit sea, can't attack, and are crushed if they stay. Aircraft attack at +1 there. The Arctic convoy route is closed |
| Canals | Panama: hold Central America. Suez: hold Egypt | The controlling team's ships and aircraft pass |
| Impassable borders | On by default | 8 land borders are closed to armies; the Sahara is always sealed |
| Sea passage (0.4.2) | A route crosses a zone holding only enemy transports and fewer than 3 subs | Ships sail through, but can only stop there to attack |
| Fresh captures | Land taken this turn | Aircraft can't land there; aircraft left there are lost (*approved: fresh captures never count as a landing, so attack moves can't plan on them*) |
| One-way sorties | An attack that leaves an aircraft with nowhere to land | Refused, unless you have the Kamikaze breakthrough |
| Carrier catch | A fighter ends at sea with no deck room | Allowed if your own carrier can still reach it in support moves; otherwise it's lost (*approved: the carrier must move there*) |
| Transport done | It has unloaded | It can't move or load again this turn |
| Contested landing | Troops aboard in a zone with enemy ships | The landing is declared now and happens only if that sea battle is won (*approved: also if it ends because the enemy subs dive*) |
| Amphibious assault | Troops came off a transport | Bombardment fires (1 shot a ship, capped at the troops landing). Landed troops can't retreat |
| Subs submerge | After a round at sea, if the enemy has no destroyer | The subs leave the battle |
| Aircraft vs subs | No destroyer on the aircraft's side | Aircraft hits can't touch subs. Air-only attacks on subs fall back at once |
| Naval retreat | The attacker retreats at sea | To an adjacent clear zone. Not allowed if any aircraft would be stranded |
| Land retreat | The attacker retreats on land | To adjacent friendly land; units that landed from ships stay (*approved: a retreat that would put aircraft on land captured this turn is refused*) |
| Facility bombing | A bomber raid | AA fires first, then d6 damage (capped at twice capacity). Repairs cost 1 credit a point |
| Facility captured | It changes hands | The new owner can deploy there from its next turn. Damage carries over. Loot applies |
| Allied units together | Allies share a battle location | They fight together |
| Two-hit damage | A tank or battleship takes one hit and survives | It stays damaged through the other powers' turns, so the next hit kills it. At the start of its owner's next turn it is repaired to full, for free and anywhere |
| Hub elimination | After any income | A team wins if the other team owns no facility |

### Research breakthroughs
Each attempt costs 5 credits (4 for the US), up to 3 a turn, and succeeds on a d10 of 2 or less. Breakthroughs are secret until first used. **The pick isn't even:** with all 7 left, Long-range, Radar and Sonar come up 20% each, and the others 10% each. *Approved: each remaining breakthrough equally likely (1 in 7 with all left); not yet in the engine.*

| Breakthrough | Effect |
|---|---|
| Long-range aircraft | Aircraft move +1 |
| Heavy tanks | Tanks attack +1 |
| Radar | AA guns hit 1 higher (fixed 5, mobile 4), in battles and against raids |
| Logistics | Land units that start on your own land get +1 move for the turn, usable anywhere |
| Sonar | Destroyers roll +1 on attack and defence whenever an enemy sub is in the battle |
| Fortified facilities | Infantry defend +1 in any territory with a facility |
| Kamikaze | Aircraft may attack with nowhere to land; survivors that can't land are lost |

## Where the rules surprise

These are interactions that are easy to miss, or that behave oddly. They're listed so you can judge them; no fixes are proposed here.

1. **Scorched earth sticks to the wrong land** (*fixed by the approved flat rule, once it's built*). It triggers whenever the previous owner was Russia, so Germany retaking its *own* territory from Russia also gets 0, then half. Land Russia once took from a neutral keeps paying half to whoever holds it, until Russia retakes it.
2. **Loot from liberation goes to the liberator,** not to the ally who gets the land back. The loot always comes from the enemy occupier, never from the ally (*approved: this stays*).
3. **Submerged subs stay submerged** until their owner moves them. They're invisible to battles and to sea passage, but a submerged German sub still closes the US-to-UK Lend-Lease route (*approved: that's intended; submerged subs close routes*).
4. **Lend-Lease is closed by any Axis unit,** even a lone transport or a submerged sub (*approved: only Axis warships close a route, submerged subs included; transports never do*).
5. **Subs diving can end a sea battle,** but troops declared to land from that zone are still cancelled (*approved: the landing goes ahead, because a submerged sub can't block an amphibious assault. Assumed: it goes ahead whenever no enemy warships are left in the zone, even if the attacker has only transports left*).
6. **Fighters that sail with their carrier into a sea battle** as the attacker stay aboard today: they don't roll and can't be hit, and they die if the carrier sinks. Fighters on a *defending* carrier already defend, at 8, and can be lost. *Approved: fighters and carriers move separately in attack moves, and every unit that ends in the battle zone attacks. Fighters roll their attack and can be taken as losses. A fighter fights only if it's ordered into the battle zone: fighters held back don't fight, and may land on that carrier in support moves if it survives. Assumed: if the carrier sinks, held-back fighters need another safe landing in range, and get no rescue move.*
7. **The defender has no control of its losses.** It's always cheapest first. A damaged tank or battleship is always the defender's next loss, before any undamaged unit. (*planned later: a player-set defence strategy, #271*)
8. **The neutral penalty only applies to occupied neutrals.** The reinforcements go to the *neighbours*, including a neutral already attacked this turn, so its odds change. The charge applies even if a declared landing never happens. (*Default: keep, with a warning.*)
9. **Aircraft retreating from a land battle** may end on land captured this turn and then be lost. (*approved: land captured this turn never counts as a landing, and a retreat that would put aircraft on it is refused outright. Assumed: ground units may still retreat to friendly land captured this turn*)
10. **Imperial shipping ignores movement already used,** so a unit that attacked can still be shipped (*approved: units that took part in a battle can't move in support moves, including by imperial shipping*).
11. **Mass levy works at captured and bombed-out facilities,** and adds units beyond capacity (*approved: only facilities in Russia's original territories that aren't fully bombed out raise infantry*).
12. **The US +2 facility capacity follows US ownership** (a captured German facility gets it too), and it doubles into the bomb-damage cap.
13. **Ships can be deployed into a frozen Arctic sea.** Moscow now borders it. (*Default: not while it's frozen.*)
14. **Breakthrough odds are uneven** (see Research breakthroughs above) (*approved: even odds*).
15. **The turn-limit winner** is decided on income, which leaves out the US bonus (*approved: replaced by the most VP, with income as the tiebreak*).

## Corrections so the rules agree everywhere

The in-game text, `rules/RULES.md` (the detailed rules behind the in-game help menu) and the engine are one rule set. Once these corrections are made, none of the three may ever disagree with the others (#270). Players mostly read the in-game text; RULES.md has the full detail, and that detail is just as binding. Every row says which side changes. *Default* means my proposal, pending your call.

| Topic | Game text says | Code does | Correction |
|---|---|---|---|
| Japan's air bonus | +1 in sea battles | All aircraft, +1 on attack only | **Code and text:** fighters only, attacking only (approved) |
| Mass levy | Every facility Russia holds | Every facility, including captured and bombed-out ones | **Code:** only facilities in Russia's original territories that aren't fully bombed out (approved) |
| Scorched earth | "A Russian territory" | Any land captured from Russia; 0, then half | **Both:** a flat half, rounded up, on Russia's original territories (approved) |
| Bombardment (0.4.2) | Battleships fire 2 shots | 1 shot, capped at the troops landing | **Text** follows the approved change |
| Sea passage (0.4.2) | Not mentioned; the refusal message still says enemy ships block | Transports and fewer than 3 subs don't block | **Text**, including the refusal message |
| Neutral penalty | Up to 3 credits | 3 credits off this turn's income | **Both:** pay 3 from the bank when entering, or you can't enter (approved) |
| Defender losses | "In the order their owner set" | Always cheapest first | **Text** says cheapest first until #271 adds the setting |
| US facilities | Facilities in US territories | Any facility the US owns | *Default:* **text** (any facility the US owns) |
| Lend-Lease | Three simple routes | Extra conditions on each | *Default:* **text** documents the conditions; **code:** only warships close a route (approved) |
| Logistics | +1 inside your own territory | +1 for units starting on your land, usable anywhere | *Default:* **text** |
| Sonar | Destroyers hit subs at +1 | All destroyer dice +1 whenever a sub is present | *Default:* **code**, so only shots at subs get +1 |
| Elimination | Holding none of the other team's facilities | The other team owns no facility at all | *Default:* **text** |
| Transport cargo | Includes the AA gun | A fixed AA gun can't move | *Default:* **text**: drop the AA gun |
| Arctic ice | Partial | Crushing, a one-step exit and +1 for aircraft | *Default:* **text** documents all three |
| Victory | 10 of 13 VP, checked from round 4; income decides at round 16 | Same | **Code and text:** Italy becomes a VP (10 of 14), checked from round 1; at round 16 the most VP wins, income breaks a tie (approved) |
| Facilities | Income 2 or more | Same | **Code and text:** any land with income (approved) |
| Deploy | Unplaced units are lost | Same | **Code and text:** can't end the turn while a unit can still be placed; units that can't be placed are forfeit (approved) |
| Support moves | Not stated | Units that fought keep any movement left; imperial shipping ignores movement | **Code and text:** units that fought can't move in support moves, including by imperial shipping (approved) |
| Aircraft landing | Aircraft with nowhere to land are lost | Same, plus losses on fresh captures and at sea | **Code and text:** the aircraft-landing rule above (approved) |
| Attacking deck fighters | Not stated | They sit out | **Code and text:** every unit in the battle zone attacks (approved) |
| Bomber and fighter | Fighter attack 7, bomber 6 | Same | **Code and text:** bomber 7, fighter 6 (approved) |
| Breakthrough odds | Not stated | Uneven | **Code and text:** even odds (approved) |
| Liberation | Returns to the ally | Same | **Code and text:** if the ally has nothing left or has lost its capital, the liberator holds the land; retaking the capital returns all the ally's original territories (approved) |
| Sub-dive landings | Not stated | Landings cancelled | **Code and text:** the landing goes ahead (approved) |

**Keeping them in step.** These safeguards cover all three sources:
- **Every rule gets an ID.** The in-game text, the matching RULES.md section and the engine's test all carry it.
- **One source for the numbers.** The in-game text and RULES.md are both built from the values the engine uses: costs, shots, bonuses and thresholds.
- **CI checks all three.** It fails if a rule ID is missing from any source, if any number differs, or if a rule's engine test fails.
- **RULES.md is brought fully current first.** Today it's the v0.3 draft, with the wrong map size and incomes, no bought facilities, the old raid rule, no Kamikaze and the old ability names. Every ruling then lands in all three places in the same change.

## Still to decide

**Defaults waiting on your call.** These are rows in the corrections table above.
- US facilities: any facility the US owns (change the text).
- Lend-Lease conditions: write them into the text.
- Logistics: units starting on your land, usable anywhere (change the text).
- Sonar: only shots at subs get +1 (change the code).
- Elimination: the other team owns no facility (change the text).
- Transport cargo: drop the AA gun from the text.
- Arctic ice: write crushing, the one-step exit and the air bonus into the text.
- Ships deployed into a frozen Arctic sea: not allowed while it's frozen (change the code).
- Neutral reinforcements landing on a neutral already attacked this turn: keep the rule, and show a warning that the odds have changed.

**Open questions in approved rules:**
- **Round-16 tiebreak:** which income breaks a VP tie: territory income only (as the code counts it today), or including the US mobilisation bonus?
- **Liberation:** when the capital itself is liberated, do 2 of the ally's infantry still rise there? (No units rise when other land is liberated.)

**Assumptions to confirm:**
- Aircraft still fly to land after a battle, despite "no support moves after battle".
- A landing goes ahead when subs dive whenever no enemy warships are left in the zone, even if the attacker has only transports left.
- Ground units may still retreat to friendly land captured this turn (only aircraft are refused).
- Fighters held back from a carrier's attack, if the carrier sinks, need another safe landing in range, and get no rescue move.

## Test-only switches

The research branch has switches the balance harness uses to compare old and new rules. They're off by default, players never see them, and they wouldn't ship:
- `open_sea_lanes`
- `us_ramp_start`, `us_ramp_cap`
- `old_scorched`, `old_bombard`, `old_neutral`
- `limit_vp_first`
- `no_russian_winter`

**Options players do see,** with their defaults:
- research: on;
- national abilities: on;
- loot: on;
- neutral penalty: on;
- Panama and Suez canals: on;
- impassable borders: on;
- Arctic ice: on;
- 10 VP to win;
- 16 rounds.
