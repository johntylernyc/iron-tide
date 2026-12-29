import { CAPITAL_RULE, FACILITY_COST, OPTION_INFO, POWERS, POWER_ABILITIES, RULES, TECH_INFO, teamOf } from "@game/engine";
import type { Breakthrough, UnitType } from "@game/engine";
import type { Block, Chapter, Rulebook } from "./types";
import {
  N, U, T, nm, unitName, UNIT_ORDER, carrierCap, transportCap, heavyCargo, startIncome, vpRegions, vpTotal, landCount, seaCount,
  neutralCount, garrisonMin, garrisonMax, capitalOf, sealed, iceZones, iceExitText, breakthroughCount, warshipNames, winterList,
  lendLeaseRoutes, and, or, half, ordinal,
} from "./facts";

// The in-game rulebook: shorter than rules/RULES.md, never in conflict with it (#270). Every number is read from the
// engine (facts.ts, RULE_NUMBERS, RULES); the drift check fails on a digit typed into a string here. Each block names the
// rule IDs it states in `rules`.
const p = (text: string, ...rules: string[]): Block => ({ k: "p", text, ...(rules.length ? { rules } : {}) });
const list = (items: string[], ...rules: string[]): Block => ({ k: "list", items, ...(rules.length ? { rules } : {}) });
const tip = (text: string, ...rules: string[]): Block => ({ k: "note", tone: "tip", text, ...(rules.length ? { rules } : {}) });
const warn = (text: string, ...rules: string[]): Block => ({ k: "note", tone: "warn", text, ...(rules.length ? { rules } : {}) });
const B = N.techBonus;
const odds = (n: number) => n <= 0 ? "never hits" : `hits on ${n} or less on a d${N.dice} (${n * (100 / N.dice)}%)`;

/** What each unit does beyond its numbers. Stats and costs in the table come from the engine. */
const UNIT_NOTES: Record<UnitType, string> = {
  infantry: `Cheap and sturdy on defence. Attacks at +${N.artillerySupport} when paired with an artillery.`,
  artillery: `Gives one infantry in the same attack +${N.artillerySupport} attack (one artillery supports one infantry).`,
  tank: `${U.tank.hp} hit points. May blitz: pass through an empty enemy territory and capture it on the way.`,
  aa_gun: `Never moves. Before the first round it fires one die at each attacking aircraft, hitting on ${N.aaGunHitOn} or less, and it fires at each bomber raiding its territory. No attack or defence die, but it can be taken as a casualty.`,
  mobile_aa_gun: `Can go with an attack. Before the first round it fires at enemy aircraft, at most ${N.mobileAaMaxDice} dice, hitting on ${N.mobileAaHitOn} or less, attacking or defending; against bombing raids, at most ${N.mobileAaMaxDice} dice a turn. No attack or defence die, but it can be taken as a casualty.`,
  fighter: "Must land after its moves: on friendly land or a carrier with a free slot.",
  bomber: `Can raid an industrial facility instead of fighting (a d${N.raidDie} of damage). Must land on friendly land; never on a carrier.`,
  submarine: "Fires first and can submerge, unless the enemy has a destroyer. Cannot hit aircraft.",
  destroyer: "Cancels enemy submarine first strike and diving. Its side's aircraft can hit submarines.",
  cruiser: `Fires ${N.bombardShotsPerShip} bombardment shot when your troops land from the sea.`,
  carrier: `Holds ${carrierCap} fighters (Japan: ${N.japanCarrierCapacity}). Cannot attack. Its fighters move on their own.`,
  battleship: `${U.battleship.hp} hit points, repaired at the start of its owner's turn. Fires ${N.bombardShotsPerShip} bombardment shot when your troops land.`,
  transport: `Carries ${transportCap} land units, at most ${N.transportHeavyMax} heavy. Cannot attack, defends poorly, and is lost last in a sea battle.`,
};

const powers = (): Chapter => ({
  id: "basics", title: "The war at a glance", summary: "Powers, teams, income and how the game is won.",
  blocks: [
    p(`Five powers fight in two teams. Each power takes its own turn in this order, and a **round** is one turn for every power. Teams win together, but each power keeps its own credits: they are never shared or transferred, except by Lend-Lease and loot. Each power starts with its starting income in the bank.`, "RULE-POWERS"),
    { k: "table", head: ["Turn", "Power", "Team", "Capital", "Income at start"], rules: ["RULE-POWERS"],
      rows: POWERS.map((id, i) => [String(i + 1), RULES.factions[id].name, RULES.factions[id].team, capitalOf(id), String(startIncome(id))]) },
    p(`**Combat dice.** Every roll is a d${N.dice}. A unit **hits** when it rolls its attack number or lower (attacking) or its defence number or lower (defending). Infantry attack at ${U.infantry.atk}, so they hit on ${U.infantry.atk} or less. Bonuses never lift a number above ${N.hitCap}.`, "RULE-DICE"),
    p(`**The map** has ${landCount} land territories and ${seaCount} sea zones. Moving one territory or one sea zone uses ${N.moveStepCost} movement.`, "RULE-MAP"),
    p(`**Income.** At the end of its own turn a power collects the income of every territory it owns. Credits carry over without limit.`, "RULE-INCOME"),
    p(`**Control.** A territory is yours when you capture it, and stays yours while empty, until an enemy captures it or it goes back to an ally under liberation. Sea zones are never owned.`, "RULE-CONTROL"),
    p(`**Capital cities.** ${CAPITAL_RULE.text}`, ...CAPITAL_RULE.rules),
    p(`**Neutral territories** (${neutralCount}) hold garrisons of ${garrisonMin} to ${garrisonMax} infantry that never move. See Combat for the neutral penalty.`, "RULE-NEUTRALS"),
  ],
});

const turn = (): Chapter => ({
  id: "turn", title: "Phases of a turn", summary: "What you can do, and when.",
  blocks: [
    p("Each turn runs through these phases in order. The panel on the right always shows the current one.", "RULE-TURN-PHASES"),
    p(`**Start of turn** (automatic). Your damaged tanks and battleships are repaired to full, free, wherever they are. Russia's mass levy happens now.`, "RULE-START-OF-TURN", "RULE-TWO-HIT"),
    list([
      ...(T.research ? ["**Research** (optional rule). Pay for attempts at a secret breakthrough."] : []),
      "**Purchase.** Spend credits on units. They wait in reserve until the deploy phase. You can only buy as many units as your facilities can deploy this turn, and you can take a purchase back during this phase. You can also buy or repair industrial facilities now.",
      "**Attack moves.** Move the units that will fight. Every move here must end in an enemy-held or neutral territory, or in a sea zone holding enemy ships. Also allowed now: troops boarding a transport to land this phase, empty transports sailing to pick up your troops for a landing this phase, loaded transports sailing beside an enemy or neutral coast their troops can land on, battleships and cruisers moving beside an enemy or neutral coast to shell a landing there, ships that began the turn sharing a sea zone with enemy ships slipping away to a quiet zone, or attacking them by choosing their own zone, and iced-in ships sailing out. Transports don't set troops down on your own coast now, and attack moves can't end while troops that boarded or sailed in them can still land, or a transport that sailed empty can still take on troops and land them. Fighters and carriers move separately, and every unit of yours in a battle zone fights. A carrier promised to fighters in attack moves catches them in one sea zone, so a fighter can't count on a carrier already promised to another fighter elsewhere; in support moves a carrier may collect fighters along its route. Bombing raids are declared now, not in combat.",
      "**Combat.** Resolve each battle, in any order you choose. Fight round by round or all at once. Nothing moves now, except troops going ashore on a landing you declared, once its sea battle is won.",
      "**Support moves.** Non-combat moves: reposition, reinforce, bring aircraft home. Units that took part in a battle or moved in attack moves this turn cannot move, by any route, imperial shipping included (ships that shelled or slipped away and tanks that blitzed too). Aircraft still fly to a safe landing, unless they moved in attack moves or took part in a battle and already sit on one, or landed in a retreat. Troops aboard a transport that fought where it stood may still unload; troops that boarded or sailed in attack moves and couldn't land stay aboard.",
      "**Deploy.** Place your reserve units at your industrial facilities (ships go in a sea zone beside the facility), and place any facility you bought. You cannot end the turn while a bought unit can still legally be placed. Units with no legal placement are lost, with no refund. A facility you didn't place is refunded.",
      "**Income** (automatic). Collect credits, then check for victory. The next power begins.",
    ], "RULE-PURCHASE", "RULE-ATTACK-MOVES", "R042-17", "RULE-COMBAT-PHASE", "RULE-SUPPORT-MOVES", "R042-15", "RULE-DEPLOY", "R042-03", "RULE-INCOME"),
    tip(`Movement is spent per step. Units never lose movement by being close to enemies.`, "RULE-MAP"),
  ],
});

const units = (): Chapter => ({
  id: "units", title: "Units", summary: "Costs, strength and the special rules of all thirteen units.",
  blocks: [
    p("Attack and defence are the highest number that still hits. Tanks and battleships survive their first hit; damage is repaired at the start of their owner's next turn, so until then the next hit destroys them.", "RULE-UNITS", "RULE-TWO-HIT"),
    { k: "table", head: ["Unit", "Cost", "Atk", "Def", "Move", "Hits", "Special"], rules: ["RULE-UNITS", "R042-07"],
      rows: UNIT_ORDER.map((t) => { const u = U[t]; return [unitName(t), String(u.cost), String(u.atk), String(u.def_), String(u.move), String(u.hp), UNIT_NOTES[t]]; }) },
  ],
});

/** Hand-written nuances per unit. Numbers (cost, odds, movement, hit points, capacity) are generated from the engine. */
const GUIDE: Record<UnitType, { role: string; rule: string; notes: string[] }> = {
  infantry: { role: "The backbone of every army: cheap, and the best defender for its price.", rule: "RULE-INFANTRY", notes: [
    `Moves ${U.infantry.move} territory a turn and can only cross land borders that are open to it.`,
    `An artillery in the same attack lifts its attack by ${N.artillerySupport}, one artillery per infantry.`,
    `Two infantry fill a transport, or one infantry rides with one heavy unit (${or(heavyCargo)}).`,
    `With the Fortified facilities breakthrough, infantry defend at +${B} in territories that hold an industrial facility.`,
  ] },
  artillery: { role: "Weak alone, deadly beside infantry.", rule: "RULE-ARTILLERY", notes: [
    `Each artillery gives **one** infantry fighting in the same attack +${N.artillerySupport} attack. Extra artillery without an infantry partner roll at their own number.`,
    "It only helps when attacking. On defence it is a poor fighter, so keep it behind your infantry.",
    "Counts as a heavy unit for transports: it can share a boat with one infantry, never with another heavy unit.",
  ] },
  tank: { role: "Fast, tough strikers that win open ground.", rule: "RULE-TANK", notes: [
    `${U.tank.hp} hit points: the first hit only damages it, and it is repaired at the start of its owner's turn.`,
    `Moves ${U.tank.move}. **Blitz:** in attack moves a tank can drive through an empty enemy territory, capturing it on the way, and carry on. Only tanks do this, and only if the territory holds no defenders.`,
    `With the Heavy tanks breakthrough it attacks at +${B}. Rivals only learn of this the first time it raises a tank's hit number (not in Blitzkrieg's first round, where it changes nothing).`,
    "Counts as a heavy unit for transports: one infantry plus one tank, never two tanks.",
  ] },
  aa_gun: { role: "Home-territory defence against bombers and fighters. It never moves.", rule: "RULE-AA-GUN", notes: [
    "**Defence only.** It cannot attack and has no movement, so it can never join an assault or board a transport. Its value is the shots it fires before the first round.",
    `Fires **one die at each attacking aircraft** before combat, with no cap on the number of aircraft, hitting on ${N.aaGunHitOn} or less (${N.aaGunHitOn + B} or less with Radar). Aircraft that are hit are removed before they roll.`,
    "Only **one gun fires per side** in a battle (a fixed gun before a mobile one), so a second gun in the same territory adds nothing to the volley.",
    "It also fires at each bomber raiding an industrial facility in its territory, before the bomber rolls for damage. It never moves: no Logistics move, no transport, no imperial shipping.",
    "**Pure anti-air.** It has no defence die in the regular rounds, but a hit can still land on it as a casualty.",
  ] },
  mobile_aa_gun: { role: "A lighter, costlier gun that goes to war with the army.", rule: "RULE-MOBILE-AA", notes: [
    "**Joins assaults.** Unlike the fixed gun it may enter enemy territory with an attacking army, but it does not roll to attack.",
    `Fires **one die at each enemy aircraft in the battle, up to ${N.mobileAaMaxDice} dice**, **whether its side is attacking or defending**, hitting on ${N.mobileAaHitOn} or less (${N.mobileAaHitOn + B} or less with Radar). Defending a facility against bombing raids, it fires at most ${N.mobileAaMaxDice} dice a turn, and only when no fixed gun is there.`,
    "Pure anti-air: no attack or defence die in the regular rounds, though it can still be taken as a casualty.",
    `Moves ${U.mobile_aa_gun.move}, and counts as a heavy unit for transports.`,
    `Costs ${U.mobile_aa_gun.cost} against the fixed gun's ${U.aa_gun.cost}. Buy the fixed gun for home defence and the mobile gun for escorting an advance.`,
  ] },
  fighter: { role: "Long-range air power, strong on defence.", rule: "RULE-FIGHTER", notes: [
    `Moves ${U.fighter.move} (${U.fighter.move + B} with Long-range aircraft). It must land after its moves: see Aircraft landing in Moving units.`,
    "In attack moves a fighter may only go where it still has a safe landing in range afterwards. Kamikaze sorties lifts that limit.",
    "Fighters can hit submarines only when their side has a destroyer in the battle.",
    "Fighters move separately from carriers. A fighter on a defending carrier defends with it.",
    "Anti-air guns fire at it before combat.",
  ] },
  bomber: { role: "The hardest-hitting aircraft, and the only way to cut an enemy's production.", rule: "RULE-BOMBER", notes: [
    `Moves ${U.bomber.move} (${U.bomber.move + B} with Long-range aircraft). It must land on friendly land; it can never land on a carrier.`,
    "**Two ways to use it.** Join an attack and roll to hit like any unit. Or **raid**: choose Bombing raid when moving into an enemy territory with an industrial facility. A raiding bomber stays out of the ground battle. Raids are declared in attack moves only (a bomber flown into a battle zone fights there).",
    `A raid first meets anti-air fire: one gun, a fixed one before a mobile one (a mobile gun fires at most ${N.mobileAaMaxDice} dice a turn). If the bomber survives it rolls a d${N.raidDie} for facility damage, lowering that facility's capacity.`,
    "Defends poorly, so keep fighters or ground troops with it.",
  ] },
  submarine: { role: "Cheap raider that strikes first and hides from the air.", rule: "RULE-SUBMARINE", notes: [
    "**First strike:** fires before the other side rolls each round, and the units it sinks do not fire back.",
    `A destroyer on the other side cancels the first strike and stops it submerging. With Sonar, destroyers also roll +${B} while a submarine is in the battle.`,
    "Cannot hit aircraft. Aircraft cannot hit it unless their own side has a destroyer present.",
    `**Sea passage:** fewer than ${N.seaPassageSubBlock} enemy submarines do not stop your ships sailing through a sea zone.`,
    "Cannot bombard a coast or carry anything.",
  ] },
  destroyer: { role: "Cheap escort and submarine hunter.", rule: "RULE-DESTROYER", notes: [
    "Cancels enemy submarine first strike and diving, and lets its side's aircraft hit submarines.",
    `Moves ${U.destroyer.move}. Defends as well as it attacks, so it is the best value ship for screening transports and carriers.`,
    "Cannot bombard a coast, unlike cruisers and battleships.",
  ] },
  cruiser: { role: "Mid-weight warship that supports landings.", rule: "RULE-CRUISER", notes: [
    `Moves ${U.cruiser.move}.`,
    `**Shore bombardment:** from an adjacent sea zone with no enemy units, it fires ${N.bombardShotsPerShip} shot before the first round of an amphibious landing. Defenders never fire back at the bombardment.`,
    "It must not have fought a sea battle this turn to bombard.",
  ] },
  carrier: { role: "A floating airfield. It cannot attack, so escort it.", rule: "RULE-CARRIER", notes: [
    "Cannot attack. It defends at its listed number, and fighters on it defend with it.",
    `**Holds ${carrierCap} fighters** (Japan's holds ${N.japanCarrierCapacity} when national abilities are on). Only fighters use a slot: bombers never land on a carrier.`,
    "Fighters and carriers move separately in attack moves. Fighters you move into the battle zone fight; fighters held back don't fight, and may land on the carrier in support moves if it survives. An ally's fighters on your carrier ride along and never fight.",
    `If a defending carrier sinks, its fighters get a ${N.carrierRescueMove}-space move in the attacker's support moves to a safe landing, or crash. Fighters of an attacking carrier that sinks are lost unless they have another landing in range.`,
    "A carrier that moves in support moves can catch fighters that attacked. **Carrier must commit:** once a fighter's landing depends on a carrier, the game won't let that carrier sail where the fighter can't reach it, and support moves can't end until it catches a fighter waiting at sea.",
  ] },
  battleship: { role: "The strongest ship afloat. Tough, with heavy guns.", rule: "RULE-BATTLESHIP", notes: [
    `Moves ${U.battleship.move}. ${U.battleship.hp} hit points: the first hit only damages it, and it is repaired at the start of its owner's turn.`,
    `**Shore bombardment:** fires ${N.bombardShotsPerShip} shot before the first round of an amphibious landing, under the same conditions as a cruiser.`,
    "The most expensive unit, so screen it with a destroyer against submarines.",
  ] },
  transport: { role: "Moves troops across the sea. It does not fight.", rule: "RULE-TRANSPORT", notes: [
    "Cannot attack, and defends poorly: protect it with warships. If it sinks, its cargo is lost with it. In a sea battle it is always lost last.",
    `**Capacity: ${transportCap} land units**, as two infantry, or one infantry plus one heavy unit (${or(heavyCargo)}). Never two heavy units. The fixed AA gun never boards.`,
    `**Loading:** in each sea zone it is in, a transport loads free from **one** territory beside it; each extra territory loaded from in that zone costs ${N.extraShoreLoadCost} movement.`,
    "**Unloading:** onto one territory a turn; it cannot move again after unloading. Troops landing in a fight are an amphibious assault and cannot retreat.",
    "In support moves it may sail empty and ferry troops to your own coast in one phase, unless it moved in the attack moves. In attack moves it sails only to make a landing: loaded, or empty to pick up your troops and land them that phase. A loaded transport can be selected on its own, listed by its cargo.",
  ] },
};

const unitGuide = (): Chapter => ({
  id: "unitguide", title: "Unit guide", summary: "Every unit in detail: cost, odds, movement and its special rules.",
  blocks: [
    p("Each entry lists the unit's cost, how it rolls, how far it moves and what makes it different. Numbers come straight from the game rules, so they are always current."),
    ...UNIT_ORDER.flatMap((t): Block[] => {
      const u = U[t]; const g = GUIDE[t];
      const dom = u.dom === "land" ? "Land unit" : u.dom === "air" ? "Aircraft" : "Ship";
      const cap = u.tags.find((x) => x.startsWith("carries_")); const [, n] = cap ? cap.split(":") : [];
      return [
        { k: "h", text: unitName(t), rules: [g.rule] },
        p(`**${dom}.** ${g.role}`),
        { k: "table", head: ["Stat", "Value"], rules: ["RULE-UNITS"], rows: [
          ["Cost", `${u.cost} credits`],
          ["Attack", u.atk ? odds(u.atk) : "Cannot attack"],
          ["Defence", odds(u.def_)],
          ["Movement", `${u.move} per turn`],
          ["Hit points", u.hp > 1 ? `${u.hp} (the first hit damages it; it is repaired at the start of its owner's turn)` : String(u.hp)],
          ...(n ? [["Capacity", `${t === "carrier" ? `${n} fighters` : `${n} land units`}`]] : []),
        ] },
        list(g.notes, g.rule),
      ];
    }),
  ],
});

const movement = (): Chapter => ({
  id: "moving", title: "Moving units", summary: "Land, sea and air movement, sea passage and where aircraft land.",
  blocks: [
    p("**Land units** walk through friendly land at any time. In attack moves a land unit may enter one enemy or neutral territory and stop there, unless it is a tank blitzing through empty enemy land. In support moves land units stay on friendly land.", "RULE-MOVE-LAND"),
    p("**Ships** move through sea zones and through canals their team controls. A ship may stop in a sea zone holding enemy ships only to attack them.", "RULE-MOVE-SEA"),
    p(`**Sea passage.** Your ships may sail through a sea zone whose enemy units are only transports and fewer than ${N.seaPassageSubBlock} submarines (submerged submarines don't count), but may stop there only to attack. Any other enemy warship, or ${N.seaPassageSubBlock} or more submarines, blocks the way.`, "RULE-SEA-PASSAGE"),
    p(`**Aircraft** fly over land and sea, and over impassable borders, but never end a move in the ${and(sealed)}.`, "RULE-MOVE-AIR"),
    p("**Aircraft landing.**", "R042-16"),
    list([
      "In attack moves an aircraft may only go where it still has a safe landing in range afterwards, and after its battle it must land where it was eligible to land. A carrier in the same battle counts where it will be after the battle, whichever moves first.",
      "**Carrier must commit.** Once a fighter's landing depends on a carrier, the game refuses any move of that carrier that leaves the fighter with nowhere to land, and support moves can't end while a fighter waits at sea for a carrier that can still reach it.",
      "Safe landings are your own or an allied carrier with a free slot, your own or allied land, or land an ally captured on an earlier turn. Land captured this turn never counts.",
      `Defending aircraft whose carrier sinks get a ${N.carrierRescueMove}-space move in the attacker's support moves. The game picks the landing: your own carrier or land before an ally's, then the place with the most defence, then the closest. If none is in reach, they crash.`,
      "Attacking aircraft never get that move. An ally's fighter left at sea when your carrier sinks under it sat out the battle, and gets that move too. Defending aircraft on land never move: they fight, and must be destroyed with every other defender for the territory to fall.",
      "**Kamikaze sorties** is the exception: with it, aircraft may attack with no landing in range, and those that can't land are lost.",
    ], "R042-16"),
    p("**Fighters and carriers** move separately in attack moves. Every unit of yours in a battle zone fights, fighters included, and an ally's units there sit out. Fighters held back don't fight; they may land on that carrier in support moves if it survives, or else need another landing in range.", "R042-17"),
  ],
});

const combat = (): Chapter => ({
  id: "combat", title: "Combat and casualties", summary: "How a battle plays out, who picks the losses, and retreating.",
  blocks: [
    list([
      "**Before the first round.** Anti-air guns shoot at attacking aircraft (one gun a side, a fixed gun before a mobile one; a mobile gun with the attackers shoots at defending aircraft), and warships shell a landing. Aircraft hit by anti-air fire are destroyed before they roll.",
      "**Each round.** At sea, submarines strike first every round unless the enemy has a destroyer. Then both sides roll every other unit at once. Each hit removes one hit point. Units destroyed in the round are removed after both sides have rolled, except units sunk by a submarine first strike or killed by anti-air fire or shelling, which never get to roll.",
      "**Casualties.** The attacker sets one loss order for each attack: all of its losses in that battle follow it (cheapest first unless you set another), wherever the units came from. You may also keep your cheapest land unit alive to the last, so a won battle still captures. The defender's losses are automatic and no one can change them: a damaged tank or battleship goes first, then the cheapest unit first. At sea transports are always lost last. Tanks and battleships are damaged by their first hit.",
      "**The battle ends** when one side has no units left, when the attacker retreats, or when the attackers left can't hit any defender left (they fall back). A land attacker captures the territory if at least one land unit survives; aircraft alone never capture.",
      "**Allies.** Allied units defend together, but only the attacking power's own units attack: an ally's units in the battle zone sit out.",
    ], "RULE-COMBAT-SEQUENCE", "RULE-AA-FIRE", "RULE-FIRST-STRIKE", "RULE-CASUALTIES", "RULE-CAPTURE"),
    p("**Attacking in a shared sea zone.** Ships that share a sea zone with enemy units at the start of your turn don't fight there unless you attack. In attack moves, select your ships there and choose their own sea zone, then confirm the attack: every unit of yours there fights as the attacker, deck fighters included, as if it had sailed in, and more units may still join. Not on land, not against submarines that have dived, and not when nothing of yours there can hurt the enemy. Those units stay put for the rest of the attack moves (undo takes the order back), may retreat after a round like any attacker, and have no support moves afterwards. A zone you clear is open to your transports in the support moves.", "R045-01", "RULE-RETREAT", "R042-15"),
    p("**Retreating.** After at least one round the attacker may retreat. Land units go together to one adjacent friendly territory that all of them can reach, even one captured this turn; they never split up. Each aircraft flies to a safe landing of its own within its remaining movement (never land captured this turn): the game picks where the ground units go if it can land there, else the nearest. A fleet may fall back to an adjacent sea zone with no enemy units that isn't frozen, through a canal your team controls too; its aircraft must still be able to land. Aircraft retreating alone may go to any safe landing in range, land or carrier, and fighters never take more deck slots than a carrier has free. Defenders never retreat.", "RULE-RETREAT", "R042-18"),
    warn("Troops that landed from transports cannot retreat: an amphibious assault fights to the end.", "RULE-AMPHIBIOUS"),
    ...(T.loot ? [p(`**Facility loot** (optional rule). Capturing an enemy's industrial facility also seizes ${half(N.lootDivisor)} of that enemy's banked credits, rounded down. Loot never comes from an ally: liberating an ally's facility takes it from the enemy occupier.`, "RULE-LOOT")] : []),
    ...(T.neutral_penalty ? [p(`**Neutral penalty** (optional rule). When your units enter a neutral territory that holds units, in attack moves, you pay ${N.neutralPenalty} credits from your bank right then; with fewer than ${N.neutralPenalty} you cannot make the move. Nothing is refunded if a declared landing never happens. Each neutral next to it that troops could walk to (not across an impassable border) gains ${N.neutralReinforcement} infantry, except a neutral already attacked this turn.`, "R042-04")] : []),
    p("**Empty neutrals.** Moving into a neutral territory with no units captures it on the spot, for free.", "RULE-EMPTY-NEUTRAL"),
  ],
});

const transports = (): Chapter => ({
  id: "transports", title: "Transports and landings", summary: "Loading, sailing and unloading troops.",
  blocks: [
    p(`A transport carries ${transportCap} land units: two infantry, or one infantry and one heavy unit (${or(heavyCargo)}), never two heavy units. The fixed AA gun never boards. Troops board from a coast territory beside the transport's sea zone, and unload onto any coast territory beside it.`, "RULE-TRANSPORT"),
    p(`**Loading costs.** In each sea zone it is in, a transport loads **free from one territory** beside it. Each extra territory it loads from in that zone costs **${N.extraShoreLoadCost} movement** (the transport shuffles from one shore to the next).`, "RULE-TRANSPORT-LOADING"),
    p("**Pickups along the way.** Once the transport has sailed into another sea zone, its first pickup there is free again. Pick up a unit, sail on, pick up another, then unload, all in one turn if it has the movement. In attack moves troops board only to land that phase.", "RULE-TRANSPORT-LOADING"),
    p("**Picking up troops in attack moves.** An empty transport may sail in attack moves to fetch your troops for a landing: it may go only where your troops can board it this phase, and only if from there it can still reach a sea zone beside an enemy or neutral coast. The troops board, it sails on if it must, and they land. Troops can't board if the transport would then have no way left to reach an enemy or neutral coast to land them on. Attack moves can't end while troops can still board and land, or are aboard and can still land. If the landing falls through after they board (another landing takes the coast, or you can't pay to enter the neutral), undo the moves, or end attack moves and they stay aboard. An empty transport that none of your troops can board for a landing any more doesn't keep attack moves from ending.", "R046-01", "RULE-ATTACK-MOVES"),
    tip("The quick load buttons offer every legal mix. Loading by hand (pick the land units, then tap the sea zone) gives the same result."),
    p("**Unloading.** A transport unloads onto one territory per turn, and cannot move or load again after it has unloaded. In attack moves it sails only to make a landing (loaded, or empty to pick troops up), and unloads only to land on enemy or neutral ground. In support moves it may sail empty, and cargo may be set down on your own coast to ferry troops, even from a transport that fought a sea battle where it stood. Troops that boarded or sailed in attack moves and couldn't land stay aboard for the rest of the turn.", "RULE-TRANSPORT-UNLOADING", "RULE-ATTACK-MOVES", "R042-15"),
    p("**Landing in a fight.** If the transport's sea zone holds enemy ships, the landing is declared in attack moves and happens only if that sea battle is won, or ends because the enemy submarines dive and no enemy warships are left there.", "RULE-CONTESTED-LANDING", "R042-19"),
    p(`**Shore bombardment.** When troops land from transports, each of your cruisers and battleships in an adjacent sea zone with no enemy units, that hasn't fought a sea battle or bombarded this turn, fires ${N.bombardShotsPerShip} shot at its attack number before the first round. Hits can't exceed the number of troops landing. Defenders never fire back. Ships never attack land units on their own, and sailing beside an enemy or neutral coast to shell a landing there starts no fight.`, "RULE-BOMBARDMENT", "RULE-AMPHIBIOUS"),
    p("In attack moves you pick the enemy territory you want to shell, and the ship sails to the nearest quiet sea zone beside it; or pick the quiet sea zone yourself, then the coast. A ship that could shell two landings must be told which before any battle is fought.", "RULE-BOMBARDMENT"),
  ],
});

const seaName = nm;
const navy = (): Chapter => ({
  id: "sea", title: "Ships, submarines and carriers", summary: "Sea battles, submarines, destroyers and aircraft at sea.",
  blocks: [
    p("**Submarines.** A submarine fires before anyone else in the round, and the units it sinks never shoot back. A destroyer on the other side cancels that first strike. Submarines cannot hit aircraft.", "RULE-FIRST-STRIKE"),
    p("**Submerging.** After a round at sea, submarines may dive out of the battle, unless the other side has a destroyer. A submerged submarine stays hidden until its owner moves it: it is out of battles and never blocks sea passage, but it still closes Lend-Lease routes.", "RULE-SUBMERGE"),
    p("**Destroyers.** The key counter to submarines. An aircraft cannot hit a submarine unless its own side has a destroyer in the battle. Without one, aircraft hits go to other ships, or are wasted if only submarines remain. If aircraft alone attack submarines alone, the battle ends after its first round and the aircraft fall back; attacking submarines facing only aircraft fall back the same way.", "RULE-AIR-VS-SUBS"),
    p(`**Carriers.** A carrier holds ${carrierCap} fighters (Japan's holds ${N.japanCarrierCapacity} with national abilities on). Fighters and carriers move separately; see Moving units for where aircraft may land and what happens when a carrier sinks.`, "RULE-CARRIER"),
    ...RULES.canals.map((c) => p(`**${c.name}** (optional rule). Ships and aircraft may pass between the ${seaName(c.link[0])} and the ${seaName(c.link[1])}, but only for the team that owns ${nm(c.requires_owner_of)}. The other team's ships go around; its aircraft may still fly over ${nm(c.requires_owner_of)}, at ${N.moveStepCost} more move.`, "RULE-CANALS")),
    ...(T.arctic_winter !== false ? [
      p(`**Seasons.** Each round is one season; the first is Spring ${N.firstYear}, so rounds ${and(winterList)} are winters. The header warns "ice soon" a round ahead. Seasons and Russian Winter apply even with Arctic ice off.`, "RULE-SEASONS"),
      p(`**Arctic ice** (optional rule). In winter the ${and(iceZones)} freeze. No ship may enter them, and only Russia, which plays last in the round, may deploy ships into them. Ships already there cannot attack (unless enemies hold their way out), still defend, and aircraft attack them at +${N.iceAirBonus}. Iced ships may only sail ${N.iceExitMove} step, to their exit sea (${and(iceExitText)}), and are crushed by the ice if they are still there at the end of their owner's support moves, even with no moves left; only a ship trapped by enemies holding its way out is spared. Fighters on a crushed carrier get the one-space rescue move, as if it had sunk. No ship enters the ice, a retreat included. The Arctic convoys carry no Lend-Lease in winter.`, "RULE-ARCTIC-ICE", "R042-13"),
    ] : []),
  ],
});

const land = (): Chapter => ({
  id: "land", title: "Terrain and borders", summary: "Impassable ranges, the sealed Sahara and the open corridors.",
  blocks: [
    ...(T.impassable_borders !== false ? [
      p("**Impassable borders** (optional rule). These land borders cannot be crossed on foot, and a land unit never retreats across one. Aircraft fly over them, and ships are unaffected. They show on the map as dashed ridges, and a territory's card lists its barriers:", "RULE-IMPASSABLE"),
      list(RULES.impassable.map((b) => `**${b.name}**, ${nm(b.link[0])} and ${nm(b.link[1])}. ${b.why}`), "RULE-IMPASSABLE"),
      p("Some corridors are deliberately open, such as the Hindu Kush frontier and the Burma Road, so the powers can still link up. With this option off these borders open, but sealed terrain stays sealed."),
    ] : []),
    ...Object.values(RULES.regions).filter((r) => r.closed).map((r) => p(`**${r.name} is sealed.** No land unit may enter, cross or land there, at any time. Aircraft may overfly it but cannot end a move on it.`, "RULE-SAHARA")),
  ],
});

const facilities = (): Chapter => ({
  id: "facilities", title: "Facilities and bombing raids", summary: "Where units are built, and how bombers cut production.",
  blocks: [
    p(`Units are built **only at industrial facilities**. Each facility can deploy as many units a turn as its territory's income, minus bomb damage. You cannot buy more units than your facilities can deploy.`, "RULE-FACILITIES"),
    p(`**New facilities.** Buy one for ${FACILITY_COST} credits in the purchase phase, then place it in the deploy phase on a land territory you have held since the turn began (not land gained this turn, even land handed back when a capital is retaken), with income ${N.facilityMinIncome} or more, no facility and no enemy units. A facility you don't place is refunded. A new facility produces from the next turn.`, "RULE-FACILITIES", "R042-02"),
    p(`**US facilities.** With national abilities on, a facility on land the US owned at the start of the game can deploy ${N.usFacilityBonus} more units a turn.`, "R042-11"),
    p("**Captured facilities.** A facility that changes hands keeps its damage, and its new owner can deploy there from its next turn. Loot applies.", "RULE-FACILITY-CAPTURE"),
    p(`**Repair.** Repairing damage costs ${N.repairCostPerPoint} credit per point, in the purchase phase.`, "RULE-REPAIR"),
    p(`**Bombing raids.** A bomber may raid an enemy facility instead of fighting: choose Bombing raid when moving in, in the attack moves. There is no raid in the combat phase: a bomber that flew into a battle fights there. The defender's anti-air gun fires first (one gun, a fixed one before a mobile one, and a mobile gun at most ${N.mobileAaMaxDice} dice a turn). If the bomber survives it rolls a d${N.raidDie} for damage. Damage lowers that facility's capacity and can reach ${N.facilityDamageCapMultiple} times its capacity. Raiding bombers stay out of the ground battle.`, "RULE-BOMBING-RAID"),
  ],
});

const research = (): Chapter => ({
  id: "research", title: "Research", summary: "Secret breakthroughs and when rivals learn of them.",
  blocks: T.research ? [
    p(`**Research** (optional rule). Before purchasing, pay ${N.researchCost} credits per attempt (${N.researchCostUS} for the US with national abilities on), up to ${N.researchMaxAttempts} attempts per turn. Each attempt rolls a d${N.dice} and succeeds on ${N.researchHitOn} or less. A success grants a breakthrough you don't yet have, each remaining one equally likely (one in ${breakthroughCount} while all are left). A miss keeps nothing.`, "RULE-RESEARCH", "R042-09"),
    p("**Breakthroughs are secret.** Other powers learn of one only when it is first used in play, and the war diary then records it. Battle odds and the battle screen count only the enemy breakthroughs you have seen, and reveal nothing.", "RULE-RESEARCH"),
    { k: "table", head: ["Breakthrough", "Effect"], rules: (Object.keys(TECH_INFO) as Breakthrough[]).map((b) => TECH_INFO[b].rule),
      rows: (Object.keys(TECH_INFO) as Breakthrough[]).map((b) => [TECH_INFO[b].name, TECH_INFO[b].text.replace(/\{who\}/g, "Your")]) },
  ] : [p("Research is turned off in this ruleset.")],
});

const abilities = (): Chapter => ({
  id: "powers", title: "National abilities", summary: "The edge each power brings (optional rule).",
  blocks: [
    p("When **power abilities** are on, each power has one national edge. This section is generated from the live rules, so it always matches the game.", "RULE-POWER-ABILITIES"),
    ...POWERS.map((id) => p(`**${RULES.factions[id].name}: ${POWER_ABILITIES[id].name}.** ${POWER_ABILITIES[id].text}`, ...POWER_ABILITIES[id].rules)),
    p(`**Lend-Lease routes.** The US pays at the end of its turn, the United Kingdom first, ${N.lendLeasePerRoute} credit per open route and at most ${N.lendLeaseCap} in all; the US keeps the rest of its bonus. "Axis warship" means any Axis ${or(warshipNames)}, submerged submarines included.`, "RULE-LEND-LEASE", "R042-10"),
    list(lendLeaseRoutes.map((r) => `**${r.name}** to ${r.dest}: ${r.conds.join("; ")}.`), "RULE-LEND-LEASE"),
  ],
});

const victory = (): Chapter => ({
  id: "victory", title: "Victory", summary: "Victory points, elimination and the turn limit.",
  blocks: [
    p(`**Victory points.** A team wins by holding **${T.victory_vp} of ${vpTotal} victory points** at the end of a round, from round ${N.vpFromRound}. Reaching the threshold mid-round only marks victory as pending; if you drop below it before the round ends, you do not win. If both teams hold it at round end, more points win, then more income (halved for a lost capital, scorched earth applied), else it is a draw.`, "R042-01"),
    p(`The points are: ${vpRegions.map((r) => r.name).join(", ")}.`, "R042-01"),
    p("**Elimination.** A team whose enemies own no industrial facility at all wins at once.", "RULE-ELIMINATION"),
    p(`**Turn limit.** After round ${T.turn_limit}, the team with the most victory points wins. If they are level, the team with more income wins (each power's territory income, halved for a lost capital, scorched earth applied, without the US bonus); if that is level too, it is a draw.`, "R042-01"),
  ],
});

// #260, 0.4.5: a new-player guide to how each power wins. Strategy, not rules: no rule IDs, and no numbers typed in
// (the drift check). It comes from bot games and agent playtests; the claims reflect the 0.4.9 setup and bots (#317).
const strategy = (): Chapter => ({
  id: "strategy", title: "How each power wins", summary: "A new player's guide: each power's job, and what usually decides the war.",
  blocks: [
    p("This guide comes from thousands of computer games and a series of playtests between strong players on the current setup. It is advice, not rules: every game is different."),
    p("**What decides most wars.** Moscow and the victory points. Moscow holds all game in roughly nine games out of ten, but when it falls, the Axis still wins about nine games in ten. The Axis can also win without it: when no capital falls, the Allies win a little more than half the time, and a little over half of those games end on victory points before the turn limit. Berlin rarely falls to computer players, and when it does the Allies nearly always win. A strong Allied player will still threaten it, so Germany should watch the transports off its coast. Count the points every round."),
    p("**Japan: the hammer.** Japan is the most aggressive power on the board. Take the free victory points first (the neutral territories in China and the islands), then push west toward India and beyond. Build transports to match your tanks, or a factory on the mainland, so your army can reach the front. Keep a few credits in hand to pay the neutral penalty when a neutral victory point is in reach."),
    p("**Germany: strong early, wearing down.** Germany starts with the strongest army in Europe and a small fleet in the Mediterranean. Strike early, but don't throw your army at Moscow at long odds: a failed assault is how Germany loses. Retake any home territory an enemy lands on at once, and keep your victory points garrisoned as the Allies grow stronger. Three of your submarines can reach the US Atlantic fleet in the first round, but it sails with a destroyer, so that strike usually costs more than it sinks: hunt transports instead."),
    p("**The UK: the glue.** The UK holds the line in two places at once: India and Egypt against Japan and Germany, and the Atlantic for the landings in Europe. Use your home army: ship it across with transports, ideally together with the US. Losing India late is the most common way the Allies throw away a winning game. Watch Turkey: once Germany takes it, Egypt is two turns away."),
    p("**The US: the slow, steady ramp.** The US starts small and grows. Buy transports early (some players buy almost nothing else for the first rounds), then land a combined force in Europe. Focusing on the Atlantic leaves the Pacific to Japan, so expect a richer Japan if you do. Keep the destroyer with your Atlantic fleet: it stops submarines firing first and lets your aircraft hit them."),
    p("**Russia: the anvil.** Russia moves last in every round, so it can undo the Axis's last capture before the round ends. It starts with a large army in Moscow, the Urals and Siberia. Don't just sit on it: attack thin German or Japanese territories next door when the odds are good, and retake lost ground. But count what Germany can bring to Moscow next turn before you send troops away: when tanks mass in Ukraine or transports gather in the Baltic, bring the Urals army home and buy infantry. A Russia that survives the early rounds and keeps fighting is usually the reason the Allies win."),
    tip("**For both teams.** Check the odds before every attack, mass your forces rather than trickle them in, land your aircraft before your turn ends, and in the last rounds play for the victory points you can hold."),
  ],
});

const options = (): Chapter => ({
  id: "options", title: "Game options", summary: "The optional rules you can switch when setting up a game.",
  blocks: [{ k: "table", head: ["Option", "What it does"], rules: ["RULE-OPTIONS", ...OPTION_INFO.flatMap((o) => o.rules)], rows: OPTION_INFO.map((o) => [o.label, o.text]) },
    p(`Teams: ${[...new Set(POWERS.map((id) => teamOf(id)))].join(" and ")}. Options are fixed when the game starts. Default: ${T.victory_vp} victory points to win, ${T.turn_limit} rounds.`, "RULE-OPTIONS")],
});

export function buildRulebook(): Rulebook {
  return { chapters: [powers(), turn(), units(), unitGuide(), movement(), combat(), transports(), navy(), land(), facilities(), research(), abilities(), victory(), strategy(), options()] };
}
