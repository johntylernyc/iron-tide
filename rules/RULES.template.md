# Iron Tide: the rules

{{generated}}

These are the complete rules of Iron Tide, the 0.4.2 rule set. The in-game text (the setup screen, the war report and the in-game rulebook) is a shorter telling of the same rules, and the rules engine plays exactly what is written here. Where the in-game text is shorter, the detail here is just as binding.

Every rule has a stable ID. `R042-NN` IDs are the numbered engine items of the 0.4.2 rules spec; `RULE-…` IDs are every other rule. The in-game text and the engine's tests carry the same IDs, and CI fails if the three sources drift apart.

Every number below is generated from the engine's own values (unit data, game options and `packages/engine/src/ruleConstants.ts`), so it cannot disagree with play. Rules marked *(option)* apply only while that game option is on; every option is on by default.

## 1. Powers and teams

{{rule:RULE-POWERS}}

Five powers fight in two teams, the Axis and the Allies. Each power takes its own turn, in the order below, and a **round** is one turn for every power. Teams win together, but each power keeps its own credits: credits are never shared or transferred, except by Lend-Lease and loot.

{{table:powers}}

Starting income is the sum of the income of the territories the power owns at the start, and each power begins the game with that much in its bank.

Units of the same team may share a territory or sea zone, and they defend it together. Only the active power moves, attacks and buys.

{{rule:RULE-TURN-SKIP}}

A power with no income (its income after any halving for a lost capital, RULE-CAPITALS) and no units is skipped: play passes to the next power. A power that is skipped can return to play if an ally gives a territory back to it (see R042-14).

## 2. The map

{{rule:RULE-MAP}}

The map has {{f.landCount}} land territories and {{f.seaCount}} sea zones. Units move along borders: from a territory to a bordering territory, from a sea zone to a bordering sea zone, and between a coastal territory and the sea zones on its coast. Each step uses {{n.moveStepCost}} movement. Movement is spent per step only; being next to enemy units never costs movement.

Each territory has an owner, an income (credits a turn) and may be worth victory points. Island territories can be reached only by sea or air.

{{rule:RULE-CONTROL}}

A territory belongs to the power that owns it. A power takes a territory by capturing it (RULE-CAPTURE) and keeps it, even when it holds no units there, until an enemy captures it or it goes back to an ally under liberation (R042-14). Sea zones are never owned.

{{rule:RULE-NEUTRALS}}

{{f.neutralCount}} territories start neutral. Each holds a garrison of {{f.garrisonMin}} to {{f.garrisonMax}} neutral infantry that never moves and never attacks. Neutrals belong to neither team. Attacking an occupied neutral triggers the neutral penalty (R042-04); an empty neutral is captured free (RULE-EMPTY-NEUTRAL).

{{rule:RULE-IMPASSABLE}}

*(option)* These {{f.impassableCount}} land borders are impassable: no land unit may cross them, and no land unit retreats across one. Aircraft fly over them and ships are unaffected. They are drawn on the map as dashed ridges.

{{table:impassable}}

Some routes are deliberately left open, such as the Hindu Kush frontier from India to Iran and the Burma Road into China. With the option off, every one of these borders is open; the {{f.sealed}} stays sealed either way (RULE-SAHARA).

{{rule:RULE-SAHARA}}

The {{f.sealed}} is sealed terrain at all times, whatever the options: no land unit may enter, cross, land in or retreat into it. Aircraft may fly over it but may never end a move there.

{{rule:RULE-CANALS}}

*(option, each canal its own)* A canal links two sea zones, but only for the team that owns its land territory. That team's ships and aircraft may pass between the two zones as if they bordered, a fleet retreating from a sea battle included. The other team's ships must go around; its aircraft may still fly over the canal's land territory, which costs them {{n.moveStepCost}} more movement than the canal crossing.

{{table:canals}}

{{rule:RULE-SEASONS}}

Each round is one season. The first round is Spring {{n.firstYear}}, and every {{f.perYearOrdinal}} round is winter: in a {{t.turn_limit}}-round game, rounds {{f.winterRounds}} are winters. Seasons matter only for Arctic ice (RULE-ARCTIC-ICE), the Arctic convoys (RULE-LEND-LEASE) and Russian Winter (RULE-RUSSIAN-WINTER). Seasons and Russian Winter apply whether or not the Arctic ice option is on; the Arctic convoys close in winter only while it is on. The game warns "ice soon" the round before each winter.

{{rule:RULE-ARCTIC-ICE}}

*(option)* In winter rounds the Arctic seas ({{f.iceZones}}) freeze.

- No ship may enter a frozen zone, by any move, a retreat included.
- A ship that is in a frozen zone is **iced in**. It cannot attack, but it defends normally. Aircraft attacking it attack at +{{n.iceAirBonus}}.
- Each frozen zone has one exit sea: {{f.iceExits}}. An iced-in ship may move only {{n.iceExitMove}} step, to its exit sea, in attack moves or support moves.
- An iced-in ship still in a frozen zone at the end of its owner's support moves is **crushed by the ice** and destroyed, even if it had no movement left, carried troops or fought a battle that turn. Troops aboard are lost with it. Fighters on a crushed carrier's deck, an ally's included, are treated as if the carrier had sunk: each gets the one-space rescue move and is lost only if no safe landing is in reach (R042-16).
- If every exit is frozen or held by enemy units, the ship is **trapped**: it fights normally, may attack those units, and is spared by the ice.
- Aircraft are not otherwise affected by ice.

{{rule:R042-13}}

In a winter round, only Russia may deploy new ships into a frozen zone. Russia plays last in the round, so its ships arrive as the winter ends. No other power may deploy ships into a frozen zone.

## 3. Dice and units

{{rule:RULE-DICE}}

All combat uses a d{{n.dice}}. Each unit has an attack and a defence number. A unit **hits** when its roll is at or under its number: its attack number when attacking, its defence number when defending. A number of {{n.dice}} always hits; a unit with no attack or no defence never hits with it. Bonuses add to the number, and no number is ever raised above {{n.hitCap}}.

{{rule:RULE-UNITS}}

{{table:units}}

**Hits** is how many hits destroy the unit. Land units move on land, ships at sea, and aircraft over both.

{{rule:R042-07}}

The bomber attacks at {{u.bomber.atk}} and the fighter at {{u.fighter.atk}}. Their costs and defence are as in the table: the fighter defends at {{u.fighter.def}}, the bomber at {{u.bomber.def}}.

{{rule:RULE-INFANTRY}}

Infantry cost {{u.infantry.cost}}, attack at {{u.infantry.atk}}, defend at {{u.infantry.def}} and move {{u.infantry.move}}. An infantry paired with an artillery attacks at {{f.infantrySupported}} (RULE-ARTILLERY).

{{rule:RULE-ARTILLERY}}

In an attack, each artillery gives **one** infantry in the same battle +{{n.artillerySupport}} attack, so that infantry attacks at {{f.infantrySupported}}. Each infantry can be supported by only one artillery. Artillery without an infantry partner, and infantry without an artillery, roll at their own numbers. Artillery gives no support on defence.

{{rule:RULE-TANK}}

Tanks take {{u.tank.hp}} hits to destroy (RULE-TWO-HIT) and move {{u.tank.move}}. **Blitz:** in attack moves a tank may move through an empty enemy territory, capturing it as it passes, and carry on with its remaining movement. A territory with any defending unit stops the tank. Only tanks blitz.

{{rule:RULE-AA-GUN}}

The AA gun costs {{u.aa_gun.cost}} and has no movement: it never moves, gains no movement from Logistics, can never board a transport and is never carried by imperial shipping. It has no attack or defence die. Before the first round of a battle in its territory, it fires one die at **each** attacking aircraft, hitting on {{n.aaGunHitOn}} or less; each aircraft hit is destroyed before it rolls. It also fires one die at each bomber raiding a facility in its territory (RULE-BOMBING-RAID). It can be taken as a casualty.

{{rule:RULE-MOBILE-AA}}

The mobile AA gun costs {{u.mobile_aa_gun.cost}} and moves {{u.mobile_aa_gun.move}}. It may move with an attack. It has no attack or defence die. Before the first round, attacking or defending, it fires one die at each enemy aircraft in the battle, at most {{n.mobileAaMaxDice}} dice, hitting on {{n.mobileAaHitOn}} or less. Against bombing raids on its territory it fires at most {{n.mobileAaMaxDice}} dice in a turn (RULE-BOMBING-RAID). It can be taken as a casualty, and it counts as a heavy unit on a transport.

{{rule:RULE-FIGHTER}}

Fighters cost {{u.fighter.cost}}, attack at {{u.fighter.atk}}, defend at {{u.fighter.def}} and move {{u.fighter.move}}. A fighter must land after its moves (R042-16), on friendly land or on a carrier with a free slot. Fighters hit submarines only when their side has a destroyer in the battle (RULE-AIR-VS-SUBS).

{{rule:RULE-BOMBER}}

Bombers cost {{u.bomber.cost}}, attack at {{u.bomber.atk}}, defend at {{u.bomber.def}} and move {{u.bomber.move}}. A bomber either joins an attack and rolls like any unit, or raids an industrial facility instead (RULE-BOMBING-RAID). A bomber must land on friendly land; it can never land on, deploy onto or be carried by a carrier.

{{rule:RULE-SUBMARINE}}

Submarines cost {{u.submarine.cost}}, attack at {{u.submarine.atk}}, defend at {{u.submarine.def}} and move {{u.submarine.move}}. They strike first (RULE-FIRST-STRIKE) and can submerge (RULE-SUBMERGE), unless the enemy has a destroyer in the battle. A submarine cannot hit aircraft, and aircraft cannot hit it without a destroyer on their side (RULE-AIR-VS-SUBS). Fewer than {{n.seaPassageSubBlock}} enemy submarines do not block sea passage (RULE-SEA-PASSAGE). Submarines cannot bombard or carry units.

{{rule:RULE-DESTROYER}}

Destroyers cost {{u.destroyer.cost}}, attack at {{u.destroyer.atk}}, defend at {{u.destroyer.def}} and move {{u.destroyer.move}}. A destroyer in a battle cancels the enemy submarines' first strike and their ability to submerge, and lets its own side's aircraft hit submarines.

{{rule:RULE-CRUISER}}

Cruisers cost {{u.cruiser.cost}}, attack at {{u.cruiser.atk}}, defend at {{u.cruiser.def}} and move {{u.cruiser.move}}. A cruiser fires {{n.bombardShotsPerShip}} bombardment shot when your troops land from the sea (RULE-BOMBARDMENT).

{{rule:RULE-CARRIER}}

Carriers cost {{u.carrier.cost}}, defend at {{u.carrier.def}}, move {{u.carrier.move}} and cannot attack. A carrier holds {{f.carrierCap}} fighters ({{n.japanCarrierCapacity}} for Japan, RULE-POWER-JAPAN); only fighters use carrier slots. Fighters on a defending carrier defend with it. Fighters and carriers move separately in attack moves (R042-17). An ally's fighters on the active power's carrier ride along when it moves, into an attack too, and never fight in it (RULE-ALLIED-COMBAT). When a carrier sinks, the fighters on it are handled by R042-16.

{{rule:RULE-BATTLESHIP}}

Battleships cost {{u.battleship.cost}}, attack at {{u.battleship.atk}}, defend at {{u.battleship.def}}, move {{u.battleship.move}} and take {{u.battleship.hp}} hits to destroy (RULE-TWO-HIT). A battleship fires {{n.bombardShotsPerShip}} bombardment shot when your troops land from the sea (RULE-BOMBARDMENT).

{{rule:RULE-TRANSPORT}}

Transports cost {{u.transport.cost}} ({{n.ukTransportCost}} for the UK, RULE-POWER-UK), defend at {{u.transport.def}}, move {{u.transport.move}} and cannot attack. A transport carries {{f.transportCap}} land units, of which at most {{n.transportHeavyMax}} may be heavy ({{f.heavyCargo}}). The AA gun never boards. In a sea battle a transport is always lost after every other unit on its side, whichever army each unit came with. If a transport is destroyed, its cargo is destroyed with it. Loading and unloading follow RULE-TRANSPORT-LOADING and RULE-TRANSPORT-UNLOADING.

{{rule:RULE-TWO-HIT}}

Tanks and battleships take {{u.tank.hp}} hits to destroy. The first hit damages the unit; a damaged unit fights at full strength, but the next hit destroys it. Damage stays through the other powers' turns and is repaired, free and wherever the unit is, at the start of its owner's next turn.

## 4. The turn

{{rule:RULE-TURN-PHASES}}

A turn has six phases, always in this order, with two automatic steps around them:

1. Start of turn (automatic, RULE-START-OF-TURN).
2. Research *(option)* (RULE-RESEARCH).
3. Purchase (RULE-PURCHASE).
4. Attack moves (RULE-ATTACK-MOVES).
5. Combat (RULE-COMBAT-PHASE).
6. Support moves (RULE-SUPPORT-MOVES).
7. Deploy (RULE-DEPLOY).
8. End of turn: income and the victory check (automatic, RULE-INCOME).

{{rule:RULE-START-OF-TURN}}

At the start of a power's turn, its damaged tanks and battleships are repaired (RULE-TWO-HIT). Russia's mass levy then raises its infantry (R042-06).

{{rule:RULE-PURCHASE}}

A power spends credits on units, which wait in reserve until deploy. It can never spend more credits than it has. It may buy only as many units as its facilities can deploy this turn, counting only facilities it has held since the start of the turn. Units can be returned for a full refund during the purchase phase. A power may also buy new facilities (RULE-FACILITIES) and repair damaged ones (RULE-REPAIR) in this phase.

{{rule:RULE-ATTACK-MOVES}}

Only units that will attack move now. Every move must end in an enemy-owned or neutral territory, or in a sea zone holding enemy units. Also allowed in attack moves:

- land units boarding a transport, to land in this phase;
- loaded transports sailing to make a landing: to a sea zone beside an enemy or neutral coast their troops can land on. That sea zone may hold enemy ships (a contested landing, RULE-CONTESTED-LANDING), but a sea zone with enemy ships and no such coast is not a landing;
- cruisers and battleships moving to a sea zone beside an enemy or neutral coast, to shell a landing there (RULE-BOMBARDMENT);
- ships that began the turn sharing a sea zone with enemy units sailing away to a quiet zone, and iced-in ships sailing out to their exit sea (RULE-ARCTIC-ICE);
- ships attacking enemy units that share their sea zone, by moving to the zone they are already in (R045-01);
- empty transports sailing to pick up their own troops for a landing this phase (R046-01).

Transports sail in attack moves only to make a landing: an empty transport sails only to pick up troops that land this phase (R046-01), troops may not be set down on friendly coast, and attack moves cannot end while a transport that took on troops or sailed loaded still has troops aboard that can land. They also cannot end while a transport that sailed empty can still take on troops and land them. Troops with no landing left stay aboard (R042-15). All other movement waits for support moves. Entering an occupied neutral costs the neutral penalty (R042-04).

{{rule:RULE-COMBAT-PHASE}}

Every territory or sea zone where the active power's units moved in against enemy units is a battle, and so is every sea zone where it attacked enemy units sharing the zone with its ships (R045-01). The active power resolves them one at a time, in any order it chooses, round by round or all at once. Bombing raids are resolved when combat begins. No unit moves in the combat phase, except that troops go ashore on a landing declared in attack moves once its sea battle is won (RULE-CONTESTED-LANDING): no new landing is made, no neutral is entered and nothing is paid.

{{rule:RULE-SUPPORT-MOVES}}

Support moves are non-combat moves: repositioning, reinforcing, and aircraft flying to land. A support move never starts a battle: land units move only through and into friendly land, and ships may not enter a sea zone holding enemy ships, except as sea passage allows (RULE-SEA-PASSAGE). The UK's imperial shipping happens in this phase (RULE-POWER-UK).

{{rule:R042-15}}

Units that took part in a battle this turn, or that moved in attack moves, cannot move in support moves, by any route, including imperial shipping. That includes ships that sailed to shell a coast, ships that slipped away from enemy ships or sailed out of the ice, tanks that blitzed and land units that captured empty land. Troops riding a transport that sailed in attack moves moved too.

- **Aircraft** are the exception: their one support move is flying to a safe landing (R042-16). An aircraft that moved in attack moves or took part in a battle, and already sits on a safe landing, stays put, even if it didn't move to get there (a fighter on a carrier deck in a zone its side attacked). One that landed in a retreat cannot move again either.
- **Passengers** aboard a transport that fought a sea battle where it stood (it didn't sail in attack moves) may still unload in support moves: the rule covers the units that fought, not cargo they carried.
- **Troops that sailed and couldn't land.** If troops that sailed, or that boarded in attack moves (R046-01), have no landing left to make, attack moves may end, but they stay aboard for the rest of the turn: no attack, no landing, and no unloading in support moves. No landing is left when their transport can no longer reach an enemy or neutral coast, or the only ones it can reach are occupied neutrals whose penalty can't be paid (R042-04).

{{rule:RULE-DEPLOY}}

The power places its reserve units at its industrial facilities, up to each facility's capacity (RULE-FACILITIES). It may deploy only at facilities it has held since the start of the turn. Land units and aircraft go in the facility's territory; ships go in a sea zone on that territory's coast that holds no enemy ships; a fighter may go onto a friendly carrier in such a zone that has a free slot. Bought facilities are placed now, and a bought facility that is not placed is refunded at the end of the turn.

{{rule:R042-03}}

A power cannot end its deploy phase while any unit in its reserve still has a legal placement. Once no remaining unit can legally be placed (for example, a ship whose only facilities border sea zones holding enemy ships), the turn can end, and those units are forfeit, with no refund.

{{rule:RULE-INCOME}}

At the end of its own turn, a power collects its income: the sum of the income of every territory it owns, less any scorched-earth reduction (R042-05), then halved if it has lost its capital (RULE-CAPITALS). The US then adds its mobilisation bonus, after any halving (RULE-POWER-US). Credits carry over from turn to turn without limit. After income, the game checks for victory (R042-01, RULE-ELIMINATION).

## 5. Movement

{{rule:RULE-MOVE-LAND}}

Land units move up to their movement through friendly land at any time. In attack moves a land unit may enter one enemy-owned or neutral territory and must stop there; a tank may blitz through empty enemy territory first (RULE-TANK). Land units never cross impassable borders (RULE-IMPASSABLE) or enter sealed terrain (RULE-SAHARA). Land units cross water only by transport, or by the UK's imperial shipping.

{{rule:RULE-MOVE-SEA}}

Ships move through sea zones, and through canals their team controls (RULE-CANALS). A ship may stop in a sea zone holding enemy ships only to attack them. A ship may pass through a sea zone holding enemy ships only as sea passage allows.

{{rule:RULE-SEA-PASSAGE}}

A ship may sail through a sea zone whose only enemy units are transports and fewer than {{n.seaPassageSubBlock}} submarines. Submerged submarines are never counted. The ship may stop in that zone only to attack. A sea zone holding any other enemy warship, or {{n.seaPassageSubBlock}} or more enemy submarines, blocks passage: a ship must stop there and attack, or go around.

{{rule:RULE-MOVE-AIR}}

Aircraft move over land and sea, across impassable borders and canals, and over sealed terrain, but they may never end a move in sealed terrain. Fighters move {{u.fighter.move}} and bombers {{u.bomber.move}} ({{n.techBonus}} more each with Long-range aircraft). Every aircraft must land after its turn's moves (R042-16).

{{rule:R042-16}}

**Where attackers may go.** In attack moves an aircraft may only move where it will still have a safe landing in range afterwards, with the movement it has left. After its battle it must land where it was eligible to land when it attacked. A carrier counts as a landing where it is, where it can sail in support moves, or, if it is in the same battle (or can still sail into it in attack moves), where it will be after the battle; the order in which the fighter and the carrier move makes no difference.

**Carrier must commit.** Once a fighter's landing depends on a carrier, that carrier must keep it. The game refuses any move of that carrier, in attack moves or support moves, that would leave the fighter with no safe landing in range, and support moves cannot end while a fighter waits at sea for a carrier that can still sail to it. A move that starts a battle in the carrier's zone counts too: a carrier that fights can't sail in support moves (R042-15), so it can't catch anyone there.

**One promise, one sea zone.** The fighters counting on a carrier, by moves made in attack moves, count on it in one sea zone, and no more of them than its free deck slots. A fighter can't count on a carrier already promised to another fighter in a different sea zone, or whose deck the fighters already counting on it fill: the game refuses that move. In support moves a carrier with movement left may collect fighters along its route: each fighter it catches rides on with it, so it may catch fighters in more than one zone, one move after another. If a game is already stuck this way, support moves may end once no carrier move can catch another waiting fighter. The game warns first, and the fighters left with no landing are lost.

**Safe landings** are, for the aircraft's owner:

- its own carrier, or an allied carrier, with a free slot (fighters only);
- its own land, or allied land;
- land an ally captured on an earlier turn.

Land captured this turn is never a safe landing, by the capturing power or anyone else.

**When a carrier sinks.**

- Defending fighters whose carrier is destroyed get a move of {{n.carrierRescueMove}} space during the attacker's support moves. The engine picks the landing: the aircraft owner's own carrier or land before an ally's, then the landing with the most defence, then the closest. If no safe landing is in reach, they crash and are destroyed.
- Attacking aircraft never get that move. If their carrier sinks, or their planned landing is lost, they must reach another safe landing in range in support moves, or they are lost.
- An ally's fighter left at sea when the active power's carrier sinks under it sat the battle out (RULE-ALLIED-COMBAT), and gets the defenders' {{n.carrierRescueMove}}-space move.
- A carrier crushed by the ice (RULE-ARCTIC-ICE) counts as sunk: the fighters on its deck, an ally's included, get the same {{n.carrierRescueMove}}-space move.
- Fighters that start the game at sea start on their carrier's deck.

**Defending aircraft on land** never retreat or move during the enemy's turn: they fight, and they must be destroyed with every other defender before the territory can be captured.

**Kamikaze sorties** is the one exception (RULE-TECH-KAMIKAZE): with it, aircraft may attack with no safe landing in range, and those that cannot land afterwards are lost.

Aircraft that end support moves with no safe landing are lost.

{{rule:R042-17}}

Fighters and carriers move separately in attack moves. Every unit of the attacking power in a battle zone fights in that battle, fighters included, even those still on a carrier's deck: they roll their attack and can be taken as casualties. An ally's units there sit out (RULE-ALLIED-COMBAT). Fighters held back from the battle zone do not fight. They may land on that carrier in support moves if it survives; if it sinks, they need another safe landing in range.

{{rule:RULE-TRANSPORT-LOADING}}

A transport may load land units from coastal territories beside its sea zone. In each sea zone it is in, loading from **one** territory is free, and each extra territory it loads from in that zone uses {{n.extraShoreLoadCost}} of its movement; after it sails into another sea zone, the first territory there is free again. Land units may board in attack moves only to land in that phase (RULE-ATTACK-MOVES), including aboard a transport that sailed empty to pick them up (R046-01), and in support moves to reposition.

{{rule:RULE-TRANSPORT-UNLOADING}}

A transport unloads into one territory per turn. After it unloads, it cannot move or load again that turn. It may unload in attack moves only for a landing on enemy or neutral land, and in support moves only onto friendly land. Troops landing in an enemy or neutral territory make an amphibious assault (RULE-AMPHIBIOUS). Troops aboard a transport that fought a sea battle where it stood may still unload in support moves; troops that sailed in attack moves may not (R042-15).

{{rule:R046-01}}

In attack moves a transport with none of the active power's troops aboard (empty, or carrying only an ally's troops, which can't land in its attack) may sail to pick troops up for a landing in that phase. It may sail to a sea zone only if:

- troops of the active power can board it there this phase: they stand on, or can still move to, a friendly coast beside that zone with a move left to board (RULE-TRANSPORT-LOADING); and
- from there it can still make a landing: the zone lies beside an enemy or neutral coast the troops could land on, or the transport keeps the moves to sail to one (sailing in among enemy ships ends its move there).

The troops then board, the transport sails on loaded if it must (to a sea zone beside an enemy or neutral coast, RULE-ATTACK-MOVES), and they land, or declare a contested landing (RULE-CONTESTED-LANDING). Attack moves cannot end while troops that boarded in attack moves can still land, or while a transport that sailed empty can still take on troops and land them: make the landing, or undo the moves. In attack moves troops can't board a transport if, once they are aboard, it would have no way left to reach a sea zone beside an enemy or neutral coast to land them on. If the landing is lost after they board (another landing takes the coast, say), they stay aboard (R042-15) and attack moves may end; a transport that sailed empty doesn't hold them up either once none of the active power's troops can board it and still land.

{{rule:RULE-CONTESTED-LANDING}}

If a transport carries troops in a sea zone that holds enemy ships, the landing is declared in attack moves. It happens only after that sea battle: the troops go ashore if the attacker wins the sea battle, and otherwise they stay aboard (and are lost with the transport if it sinks).

{{rule:R042-19}}

If a sea battle ends because the enemy submarines submerge, the declared landings from that zone go ahead, provided no enemy warships remain in the zone.

## 6. Combat

{{rule:R045-01}}

Ships that share a sea zone with enemy units (a stand-off from the setup, or an enemy that sailed in beside them) fight there only if the active power attacks. In attack moves, select ships that began the turn in that zone and choose the zone they are already in as their destination, then confirm the attack like any other attack move. Every unit of the active power in that zone then fights there in the combat phase as an attacker, exactly as if it had sailed in: aircraft on a carrier's deck included, cargo aboard a transport not, and an ally's units there sit out (R042-17, RULE-ALLIED-COMBAT). More units may still move in to join the battle.

- **When it can't.** Only in attack moves, and only at sea: enemy units never share a territory with yours, so there is no stand-off on land. Not where every unit of yours moved in this turn (that battle is already set), where the only enemy units are submerged submarines, which can't be found (RULE-SUBMERGE), nor where nothing of yours can hurt the enemy (transports and carriers don't attack, submarines can't hit aircraft, aircraft can't find submarines without a destroyer, RULE-AIR-VS-SUBS), and not with ships iced in that can't attack (RULE-ARCTIC-ICE). A carrier a fighter counts on to sail and catch it can't attack there either (R042-16).
- **Committed.** Once the attack is ordered, every unit of yours in the zone stays there for the rest of the attack moves, except troops aboard declaring a landing (RULE-CONTESTED-LANDING). The order can be taken back with undo, like any move.
- **The battle** is an ordinary sea battle: submarines strike first and may dive (RULE-FIRST-STRIKE, RULE-SUBMERGE), destroyers spot them (RULE-AIR-VS-SUBS), and the odds forecast covers it. After a round the attacking fleet may retreat like any attacker (RULE-RETREAT): to an adjacent sea zone with no enemy units that isn't frozen.
- **Afterwards.** Units that attacked this way took part in a battle, so they have no support moves (R042-15); troops aboard a transport that fought where it stood may still unload in support moves. A zone cleared this way is open to your transports in the support moves. Lend-Lease routes are unaffected: any Axis warship still in a route's zones closes it (R042-10).

{{rule:RULE-COMBAT-SEQUENCE}}

A battle is fought in rounds.

1. **Before the first round:** anti-air fire (RULE-AA-FIRE), then shore bombardment if troops are landing (RULE-BOMBARDMENT).
2. **Each round:** at sea, submarines strike first unless the enemy has a destroyer (RULE-FIRST-STRIKE). Then both sides roll every other unit at once. Each hit removes one hit from a unit of the other side (RULE-CASUALTIES). Units destroyed in the round are removed after both sides have rolled, except units sunk by a first strike or hit by anti-air fire or bombardment, which are removed before they roll.
3. **After each round:** the attacker may retreat (RULE-RETREAT), and at sea submarines may submerge (RULE-SUBMERGE).
4. The battle ends when one side has no units left in it, when the attacker retreats, or when the attackers left can't hit any defender left: then the attackers fall back, as in a retreat (RULE-AIR-VS-SUBS).

{{rule:RULE-AA-FIRE}}

Only one gun fires per side in a battle: a fixed AA gun if the side has one, otherwise a mobile AA gun. The defender's fixed gun fires one die at every attacking aircraft, hitting on {{n.aaGunHitOn}} or less. A mobile gun fires one die at each enemy aircraft, at most {{n.mobileAaMaxDice}} dice, hitting on {{n.mobileAaHitOn}} or less; a mobile gun with the attackers fires at defending aircraft. Radar raises both numbers by {{n.techBonus}} (RULE-TECH-RADAR). Anti-air fire happens in the first round only, and aircraft it hits are destroyed before they roll. The same limits apply to bombing raids (RULE-BOMBING-RAID).

{{rule:RULE-BOMBARDMENT}}

When attacking land units come ashore from transports, the attacker's cruisers and battleships may shell the territory before the first round. A ship may bombard if it is in a sea zone beside the territory that holds no enemy units, it has not fought a sea battle this turn, and it has not bombarded this turn. Each such ship fires {{n.bombardShotsPerShip}} shot at its attack number. The bombardment can never cause more hits than the number of troops landing. Defenders never fire back at bombarding ships, and the ships stay where they are. A ship that could shell two landings must be assigned to one before any battle is fought. Ships never attack land units except by bombarding a landing, and sailing beside an enemy or neutral coast to shell a landing there starts no fight.

{{rule:RULE-FIRST-STRIKE}}

At sea, unless the other side has a destroyer in the battle, submarines roll first each round, and the units they sink are removed before they can roll.

{{rule:RULE-SUBMERGE}}

After a round at sea, a side's submarines may submerge, leaving the battle, unless the other side has a destroyer in the battle. A submerged submarine stays submerged until its owner moves it. While submerged it takes no part in battles and never blocks sea passage, but it still closes Lend-Lease routes (R042-10).

{{rule:RULE-AIR-VS-SUBS}}

Aircraft cannot hit submarines unless their own side has a destroyer in the battle. Without one, hits rolled by aircraft are assigned only to the other enemy units, and are lost if only submarines remain. If the attackers are only aircraft and the defenders only submarines, with no attacking destroyer, the battle ends after its first round and the aircraft fall back. Attacking submarines facing defenders that are only aircraft (a sunk carrier's fighters, R042-16) fall back the same way, since submarines can't hit aircraft.

{{rule:RULE-CASUALTIES}}

Each hit removes one hit from a unit on the other side; a tank or battleship is damaged by its first hit and destroyed by its second.

- **The attacker** sets one loss order for each attack. All of its losses in that battle follow that order (cheapest first unless the attacker sets another), wherever the units came from: units that moved in from different places, and units that were there already, are lost by the same order.
- **Keep one land unit.** The attacker may choose to keep its cheapest land unit alive until it is the last unit left in the battle, so a won land battle still captures. Each power sets this for its own attacks only.
- **The defender's** losses are automatic: a damaged tank or battleship first, then the cheapest unit first. No power can change that order. (A defence strategy the defender sets is planned for later, #271.)
- At sea, transports are always lost after every other unit on their side.
- An aircraft on a carrier that sinks is handled by R042-16.

{{rule:RULE-CAPTURE}}

An attacker captures a land territory when it wins the battle with at least one land unit alive there. Aircraft alone never capture. Land units moving into an empty enemy or neutral territory capture it without a battle. On capture the territory changes owner at once, subject to liberation (R042-14), loot (RULE-LOOT) and scorched earth (R042-05).

{{rule:RULE-RETREAT}}

After at least one round, the attacker may retreat; defenders never do.

- **On land:** the attacking land units move together to one adjacent friendly territory that all of them can reach, never across an impassable border, and never split up. With no destination chosen, the game picks the one most of them came from. Units that landed from the sea cannot retreat. Each aircraft flies to a safe landing of its own within its remaining movement: the game picks where the ground units go if the aircraft can land there, otherwise the nearest safe landing. A retreat is not allowed if an aircraft has no safe landing in range.
- **At sea:** the attacking fleet moves to an adjacent sea zone with no enemy units that is not frozen (RULE-ARCTIC-ICE), through a canal its team controls if need be (RULE-CANALS). Ships that started the turn in the battle zone cannot retreat. A retreat is not allowed if it would leave any aircraft with nowhere to land: aircraft ride along on a carrier with a free slot or fly to a safe landing in range.
- **Aircraft alone** (no ship or land unit retreating with them), on land or at sea, may retreat to any safe landing within their remaining movement: friendly land as well as a friendly carrier with a free slot. The chosen place is where the aircraft go if they can; the others fly to their nearest safe landing.
- **Deck slots are shared out.** Fighters retreating onto carriers, from a land or a sea battle, never take more slots than a carrier has free: once a deck is full, the next fighter must find another landing, or the retreat is not allowed.

{{rule:R042-18}}

A retreat never puts aircraft on land captured this turn: they fly to another safe landing (RULE-RETREAT). Ground units may retreat to friendly land captured this turn.

{{rule:RULE-AMPHIBIOUS}}

Land units that come ashore from transports into an enemy or neutral territory make an amphibious assault. Shore bombardment supports them (RULE-BOMBARDMENT). They cannot retreat: they fight until the battle ends.

{{rule:RULE-ALLIED-COMBAT}}

Units of allied powers in the same territory or sea zone defend together, as one side. When the active power attacks, only its own units attack, roll and are taken as losses. An ally's units already in the battle zone sit out the battle, and an ally's fighters riding the active power's carrier go with it into an attack but don't fight. An ally's fighter left at sea when that carrier sinks sits out too, then gets the rescue move of R042-16.

## 7. Economy and production

{{rule:RULE-CAPITALS}}

Each power has a capital: {{f.capitals}}. While an enemy holds a power's capital when that power collects income, its territory income is halved, rounded down. The US mobilisation bonus is added after the halving, so it is never halved. A power that retakes its capital collects full income again. Liberation of an ally whose capital is lost follows R042-14.

{{rule:RULE-FACILITIES}}

Units are built only at industrial facilities. The game starts with facilities in {{f.startFacilities}}. A facility's capacity, the number of units it can deploy each turn, is the income of its territory, plus {{n.usFacilityBonus}} for a qualifying US facility (R042-11), minus its bomb damage. A new facility costs {{n.facilityCost}} credits: it is bought in purchase and placed in deploy, and it produces from the owner's next turn. A power may buy one facility for each territory that could take one.

{{rule:R042-02}}

A facility may be placed on any land territory with income of {{n.facilityMinIncome}} or more that the power has held since the start of its turn, that has no facility and that holds no enemy units. Land gained during the turn doesn't qualify, whether captured or handed back when its owner's capital was retaken (R042-14). A facility on a territory with income {{n.facilityMinIncome}} builds {{n.facilityMinIncome}} unit a turn ({{f.usMinCapacity}} for a qualifying US facility).

{{rule:RULE-FACILITY-CAPTURE}}

A facility that changes hands keeps its damage. Its new owner can deploy there from its own next turn, once it has held the facility since that turn began. Capturing an enemy facility also triggers loot (RULE-LOOT).

{{rule:RULE-BOMBING-RAID}}

A bomber may raid an enemy territory's facility instead of fighting: it is declared in attack moves only, and resolved when combat begins. There is no raid in the combat phase: combat follows the orders given in attack moves, so a bomber that flew into a battle zone fights there. Anti-air fire comes first, under the battle limits (RULE-AA-FIRE): one gun fires, a fixed AA gun before a mobile one. A fixed gun fires one die at each raiding bomber; a mobile gun fires one die at each raider, at most {{n.mobileAaMaxDice}} dice in all at that territory's raiders in a turn. A bomber hit is destroyed. A surviving bomber rolls a d{{n.raidDie}}, and the facility takes that much damage. Damage lowers the facility's capacity, and total damage can reach {{n.facilityDamageCapMultiple}} times the facility's undamaged capacity. A raiding bomber stays out of any ground battle in that territory.

{{rule:RULE-REPAIR}}

In purchase, a power may repair damage on its own facilities, at {{n.repairCostPerPoint}} credit per point of damage.

## 8. Rules triggered by play

{{rule:R042-14}}

When a power captures land whose original owner is an ally:

- If that ally holds its capital, the land goes back to the ally at once.
- If the ally has lost its capital, or has nothing left, the liberator keeps the land.
- When the ally's capital is retaken (liberating the capital itself counts), **all** of the ally's original territories held by its allies go back to it at once. Land the ally gained during the game stays with whoever holds it.
- **No units rise** on any liberation, including the liberation of the capital itself.
- Loot stays with the liberator and comes from the enemy occupier, never from an ally (RULE-LOOT).

Example: Germany takes the Caucasus, then Moscow falls. The UK liberates the Caucasus and holds it. When Moscow is retaken, the Caucasus goes back to Russia.

{{rule:RULE-LOOT}}

*(option)* When a power captures a territory with a facility from an enemy, it takes {{f.lootPart}} of that enemy's banked credits, rounded down. Loot never comes from an ally: when a power liberates an ally's facility, the loot comes from the enemy occupier and goes to the liberator.

{{rule:R042-04}}

*(option)* When a power's units enter a neutral territory that holds units, in attack moves, that power pays {{n.neutralPenalty}} credits from its bank at that moment. With fewer than {{n.neutralPenalty}} credits, the move is refused. The penalty is paid once per neutral territory per turn, and it is not refunded if a declared landing never happens. Every neighbouring neutral territory that land units could walk to (not across an impassable border, RULE-IMPASSABLE) then gains {{n.neutralReinforcement}} infantry, **except** a neutral already attacked this turn.

{{rule:RULE-EMPTY-NEUTRAL}}

Land units that move into a neutral territory with no units capture it on the spot, free, with no penalty.

## 9. National abilities

{{rule:RULE-POWER-ABILITIES}}

*(option)* Each power has one national ability. With the option off, none of the rules in this section apply.

{{rule:RULE-POWER-JAPAN}}

**Carrier air groups.** Japanese carriers hold {{n.japanCarrierCapacity}} fighters instead of {{f.carrierCap}}.

{{rule:R042-08}}

Japanese fighters attack at +{{n.japanFighterSeaBonus}} in sea battles. Japanese bombers get no bonus, and Japanese aircraft get no bonus when defending.

{{rule:RULE-POWER-UK}}

**Imperial shipping.** UK transports cost {{n.ukTransportCost}} instead of {{u.transport.cost}}. Once per turn, in support moves, {{n.ukShippingPerTurn}} UK land unit may move between any two coastal UK territories, however far apart, if the destination holds no enemy units. The fixed AA gun never moves, so it is never shipped. A unit that took part in a battle or moved in attack moves this turn cannot be shipped (R042-15). The UK also receives Lend-Lease (RULE-LEND-LEASE).

{{rule:RULE-POWER-GERMANY}}

**Blitzkrieg.** In the first round of a battle, German tanks that started the turn on German-owned land attack at {{n.blitzkriegAttack}} instead of {{u.tank.atk}}. It does not add to Heavy tanks: such a tank attacks at {{n.blitzkriegAttack}} either way.

{{rule:RULE-POWER-US}}

**Arsenal of democracy.**

- **Mobilisation.** From round {{n.usMobilisationStartRound}}, the US collects a bonus of {{n.usMobilisationPerRound}} credit more each round, up to +{{n.usMobilisationCap}}: +{{n.usMobilisationPerRound}} in round {{n.usMobilisationStartRound}}, and +{{n.usMobilisationCap}} from round {{f.usCapRound}}. The bonus is added after any halving for a lost capital, so it is never halved.
- **Lend-Lease** is paid out of the bonus (RULE-LEND-LEASE).
- **Facilities** on land the US owned at the start build more units (R042-11).
- **Research** costs the US {{n.researchCostUS}} credits an attempt instead of {{n.researchCost}}.

{{rule:RULE-LEND-LEASE}}

At the end of each US turn, the US sends {{n.lendLeasePerRoute}} credit down each open route, at most {{n.lendLeaseCap}} credits in all and never more than its mobilisation bonus, the United Kingdom first. The US keeps the rest of the bonus. The routes:

{{table:lendlease}}

{{rule:R042-10}}

Any Axis warship ({{f.warships}}) in a route's sea zones closes that route, submerged submarines included. Transports never close a route. The North Atlantic route therefore closes for any Axis warship, not only German submarines.

{{rule:R042-11}}

A US facility builds {{n.usFacilityBonus}} more units a turn only if it is on land the US owned at the start of the game. A facility the US captures elsewhere gets no bonus.

{{rule:RULE-POWER-RUSSIA}}

**Mass levy, scorched earth and Russian Winter.** Russia's ability has three parts: R042-06, R042-05 and RULE-RUSSIAN-WINTER. Russia also receives Lend-Lease (RULE-LEND-LEASE).

{{rule:R042-06}}

At the start of each Russian turn, each facility Russia holds raises {{n.massLevyPerFacility}} free infantry in its territory, outside the facility's capacity, if the facility is in a territory Russia owned at the start of the game and is not fully bombed out (its damage is less than its capacity). An original facility that Russia retakes raises infantry again; a facility Russia builds on captured land raises none. The new infantry move that turn like any other, Logistics included (R042-12).

{{rule:R042-05}}

Scorched earth applies only to Russia's original territories. A power other than Russia that holds one of them collects {{f.scorchedPart}} its income, rounded up, for as long as it holds it. (Rounding up means a territory with income {{f.lowIncome}} still pays {{f.lowIncomePays}}.) Land Russia captured from others during the game pays its captor in full.

{{rule:RULE-RUSSIAN-WINTER}}

In winter rounds ({{f.winterRounds}}), Russian units defending in a Russian-owned land territory hit {{n.russianWinterBonus}} higher, so infantry defend at {{f.infantryWinterDef}}. This includes Russian aircraft defending there. It does not apply at sea, on attack or to anti-air fire.

## 10. Research

{{rule:RULE-RESEARCH}}

*(option)* In the research phase a power may pay for up to {{n.researchMaxAttempts}} research attempts, at {{n.researchCost}} credits each ({{n.researchCostUS}} for the US with national abilities). Each attempt rolls a d{{n.dice}} and succeeds on {{n.researchHitOn}} or less. Each success grants one breakthrough the power does not yet have; a power holds each breakthrough at most once. A breakthrough is secret: other powers learn of it only when it is first used in play, and the war diary then records it. The battle screen and the battle forecast count only the enemy breakthroughs the player has already seen in use, and looking at them reveals nothing.

{{rule:R042-09}}

Each breakthrough the power does not yet have is equally likely: with all {{f.breakthroughCount}} left, each has a one-in-{{f.breakthroughCount}} chance.

{{table:tech}}

{{rule:RULE-TECH-LONG-RANGE}}

**Long-range aircraft.** The power's fighters and bombers move +{{n.techBonus}}.

{{rule:RULE-TECH-HEAVY-TANKS}}

**Heavy tanks.** The power's tanks attack at +{{n.techBonus}}. It does not add to Blitzkrieg (RULE-POWER-GERMANY): in Blitzkrieg's first round, where the armour changes nothing, it isn't revealed.

{{rule:RULE-TECH-RADAR}}

**Radar.** The power's AA guns hit {{n.techBonus}} higher: the fixed gun on {{f.aaRadar}} or less, the mobile gun on {{f.mobileAaRadar}} or less, in battles and against bombing raids.

{{rule:R042-12}}

**Logistics.** The power's land units that start the turn on its own land get +{{n.techBonus}} movement for the turn, but that extra movement counts only for movement within the power's own land. Russia's mass-levy infantry get it too (R042-06). The fixed AA gun has no movement and gets none.

{{rule:RULE-TECH-SONAR}}

**Sonar.** All of the power's destroyer dice, attacking and defending, get +{{n.techBonus}} while an enemy submarine is in the battle.

{{rule:RULE-TECH-FORTIFIED}}

**Fortified facilities.** The power's infantry defend at +{{n.techBonus}} in any territory with an industrial facility.

{{rule:RULE-TECH-KAMIKAZE}}

**Kamikaze sorties.** The power's aircraft may attack with no safe landing in range afterwards. Those that cannot land after the battle are lost.

## 11. Victory

{{rule:R042-01}}

There are {{f.vpTotal}} victory points (VP), from these territories: {{f.vpList}}.

- **VP win.** A team wins when it holds {{t.victory_vp}} or more VP at the end of a round, checked from round {{n.vpFromRound}}. Reaching {{t.victory_vp}} mid-round only marks victory as pending: a team that drops below it before the round ends does not win. If both teams hold {{t.victory_vp}} at the end of a round, the team with more VP wins; if VP are level, the team with more territory income wins (as for the turn limit, below); if that is level too, the game is a draw.
- **Turn limit.** After round {{t.turn_limit}}, the team with the most VP wins. A VP tie goes to territory income: each power's territory income as it would collect it (halved for a lost capital, scorched earth applied), without the US mobilisation bonus. If that is level too, the game is a draw.

{{rule:RULE-ELIMINATION}}

After any power collects income, a team wins at once if the other team owns no industrial facility at all.

{{rule:R042-20}}

These rules stay as they were before 0.4.2: two-hit units are repaired at the start of their owner's turn (RULE-TWO-HIT); elimination happens when the other team owns no facility at all (RULE-ELIMINATION); Sonar gives all of a destroyer's dice +{{n.techBonus}} while an enemy submarine is in the battle (RULE-TECH-SONAR).

## 12. Game options

{{rule:RULE-OPTIONS}}

These options are set when a game is created and fixed for the whole game.

{{table:options}}

The victory threshold defaults to {{t.victory_vp}} VP and the turn limit to {{t.turn_limit}} rounds.
