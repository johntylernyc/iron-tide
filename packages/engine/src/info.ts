import { CAPITALS, CAPITAL_NAMES, POWERS, RULES, SEA_NAMES } from "./data";
import { ICE_EXIT } from "./query";
import { RULE_NUMBERS as N } from "./ruleConstants";
import { listAnd, ordinal, part } from "./ruleText";
import type { PowerId, Toggles } from "./types";

// Every number in this file comes from the engine (RULES, RULE_NUMBERS): the drift check (packages/rulebook/src/ruletext.test.ts)
// fails on a digit typed into a string here. `rules` names the rule IDs (rules/RULES.md) each text states.
const nm = (id: string) => RULES.regions[id]?.name ?? SEA_NAMES[id] ?? id;
const U = RULES.units;
const carrierCap = Number(U.carrier.tags.find((t) => t.startsWith("carries_air:"))!.split(":")[1]);
const sealedName = listAnd(Object.values(RULES.regions).filter((r) => r.closed).map((r) => r.name));
const iceExits = listAnd(Object.entries(ICE_EXIT).map(([z, out]) => `${nm(z)} to the ${listAnd(out.map(nm))}`));

/** Plain-language help for every optional rule on the new-game screen. One source for web and iOS. */
export type OptionKey = "research" | "power_abilities" | "loot" | "neutral_penalty" | "panama_canal" | "suez_canal" | "impassable_borders" | "arctic_winter";

export const OPTION_INFO: { key: OptionKey; label: string; text: string; rules: string[] }[] = [
  { key: "research", label: "Research breakthroughs", rules: ["RULE-RESEARCH", "R042-09"],
    text: `Spend ${N.researchCost} credits an attempt (${N.researchCostUS} for the US when power abilities are on), up to ${N.researchMaxAttempts} a turn, to roll for a permanent breakthrough such as heavy tanks or radar. An attempt succeeds on a d${N.dice} roll of ${N.researchHitOn} or less, and each breakthrough you don't have yet is equally likely. A breakthrough stays secret until its owner first uses it in play: battle forecasts count only the enemy breakthroughs you have seen.` },
  { key: "power_abilities", label: "Power abilities", rules: ["RULE-POWER-ABILITIES"],
    text: "Each power gets one national edge, such as Russia's mass levy or Japan's carrier air groups. The new-game screen and the war report list them." },
  { key: "loot", label: "Facility loot", rules: ["RULE-LOOT"],
    text: `Capturing an enemy's industrial facility also seizes ${part(N.lootDivisor)} of that enemy's banked credits, rounded down. Loot never comes from an ally: liberating an ally's facility takes it from the enemy occupier.` },
  { key: "neutral_penalty", label: "Neutral attack penalty", rules: ["R042-04", "RULE-EMPTY-NEUTRAL"],
    text: `When your units enter a neutral territory that holds units, in attack moves, you pay ${N.neutralPenalty} credits from your bank at once. With fewer than ${N.neutralPenalty} credits you can't make the move, and nothing is refunded if a declared landing never happens. Each neutral territory next to it that troops could walk to (not across an impassable border) gains ${N.neutralReinforcement} infantry, except one already attacked this turn. An empty neutral territory is captured free.` },
  { key: "panama_canal", label: "Panama canal", rules: ["RULE-CANALS"],
    text: `Ships and aircraft may pass between the Caribbean and the Pacific, but only for the team that owns ${nm("isthmus")}. The other team's aircraft may still fly over ${nm("isthmus")}, at ${N.moveStepCost} more move.` },
  { key: "suez_canal", label: "Suez canal", rules: ["RULE-CANALS"],
    text: `Ships and aircraft may pass between the Mediterranean and the Red Sea, but only for the team that owns ${nm("nile_delta")}. The other team's aircraft may still fly over ${nm("nile_delta")}, at ${N.moveStepCost} more move.` },
  { key: "impassable_borders", label: "Impassable terrain", rules: ["RULE-IMPASSABLE"],
    text: `Mountain ranges, deserts and jungles that armies cannot cross on foot (the Himalaya, the edges of the ${sealedName} and others). Aircraft and ships are not blocked. Turn it off to open those borders; the ${sealedName} itself stays sealed to land units either way.` },
  { key: "arctic_winter", label: "Arctic winter ice", rules: ["RULE-SEASONS", "RULE-ARCTIC-ICE", "R042-13"],
    text: `Every ${ordinal(N.roundsPerYear)} round is winter, and the Arctic seas freeze: no ship may enter them, and only Russia, which plays last in the round, may deploy ships into them. Ships already there cannot attack, but still defend, and aircraft attack them at +${N.iceAirBonus}. Each ice sea drains to one open sea (${iceExits}): iced ships may only sail out there, ${N.iceExitMove} step, and are crushed by the ice if they are still there at the end of their owner's support moves, unless they are trapped: if an enemy holds that exit they fight normally and are spared. Fighters on a crushed carrier get the one-space rescue move, as if it had sunk. The Arctic convoys carry no Lend-Lease in winter. Seasons and Russian Winter apply even with this option off.` },
];

const capitalList = listAnd(POWERS.map((p) => CAPITAL_NAMES[p] === nm(CAPITALS[p]) ? CAPITAL_NAMES[p] : `${CAPITAL_NAMES[p]} (${nm(CAPITALS[p])})`));

/** The capital-city rule, in plain words. One source for the rulebook, the setup screens and the bridge. */
export const CAPITAL_RULE = {
  title: "Capital cities",
  rules: ["RULE-CAPITALS", "R042-14"],
  text: `Every power has a capital: ${capitalList}. While an enemy holds a power's capital, that power collects only ${part(N.capitalLossDivisor)} of its territory income, rounded down (the US mobilisation bonus is added afterwards and never halved). While a power has lost its capital, or has nothing left, an ally that liberates one of its territories keeps it. When the capital is retaken, all of that power's original territories go back to it at once; land it gained during the game stays with whoever holds it. No units rise on any liberation.`,
};

/** What each power's national ability does (active only when the Power abilities option is on). */
export const POWER_ABILITIES: Record<PowerId, { name: string; text: string; rules: string[] }> = {
  G: { name: "Blitzkrieg", rules: ["RULE-POWER-GERMANY"],
    text: `In the first round of a battle, German tanks that started the turn on German-owned land attack at ${N.blitzkriegAttack} instead of ${U.tank.atk}. It does not add to Heavy tanks: the tank attacks at ${N.blitzkriegAttack} either way, so the armour stays secret in that round.` },
  J: { name: "Carrier air groups", rules: ["RULE-POWER-JAPAN", "R042-08"],
    text: `Japanese carriers hold ${N.japanCarrierCapacity} fighters instead of ${carrierCap}, and Japanese fighters attack at +${N.japanFighterSeaBonus} in sea battles. Bombers, and aircraft defending, get no bonus.` },
  B: { name: "Imperial shipping", rules: ["RULE-POWER-UK", "R042-15"],
    text: `Transports cost ${N.ukTransportCost} instead of ${U.transport.cost}. Once per turn, in the support move, ${N.ukShippingPerTurn} UK land unit that has not taken part in a battle or moved in the attack moves this turn (never the fixed AA gun) may sail between two coastal UK territories, however far apart, if the destination holds no enemy units.` },
  A: { name: "Arsenal of democracy", rules: ["RULE-POWER-US", "RULE-LEND-LEASE", "R042-10", "R042-11"],
    text: `From round ${N.usMobilisationStartRound}, US income grows by ${N.usMobilisationPerRound} each round, up to +${N.usMobilisationCap}, and this bonus is never halved. Each US turn the US pays Lend-Lease out of that bonus, up to ${N.lendLeaseCap} credits: ${N.lendLeasePerRoute} to the UK while the North Atlantic route is open, and ${N.lendLeasePerRoute} to Russia for each open route (Arctic convoys, Persian corridor, Pacific route). Any Axis warship in a route's sea zones closes it, submerged submarines included; transports never do. Industrial facilities on land the US owned at the start build ${N.usFacilityBonus} more units each turn, and research costs ${N.researchCostUS} credits instead of ${N.researchCost}.` },
  R: { name: "Mass levy, scorched earth and Russian Winter", rules: ["RULE-POWER-RUSSIA", "R042-06", "R042-05", "RULE-RUSSIAN-WINTER"],
    text: `At the start of each Russian turn, every facility Russia holds in a territory it owned at the start of the game raises ${N.massLevyPerFacility} free infantry, unless the facility is fully bombed out (with Logistics they get its extra move too). Any power other than Russia holding one of Russia's original territories, ally or enemy, collects only ${part(N.scorchedEarthDivisor)} its income, rounded up, for as long as it holds it. In winter rounds (every ${ordinal(N.roundsPerYear)} round) Russian defenders on Russian-held land hit ${N.russianWinterBonus} higher, so infantry defend at ${U.infantry.def_ + N.russianWinterBonus} (anti-air fire is unchanged).` },
};

export const optionInfo = (key: keyof Toggles) => OPTION_INFO.find((o) => o.key === key);

/** The move-phase coach shown in the side panel: three steps with the current one lit, and what the map highlights mean.
 * One source of wording for web and iOS (the map colours are the same on both: white selected, green sources, orange dashed
 * destinations with their move cost). UI text only: no rule is decided here. */
/** `legend` always has all three lines, so the help keeps its height as units are picked (#228); `on` is false for the
 * highlights not on the map yet (the apps dim them). */
export interface MoveHint { title: string; step: 1 | 2 | 3; steps: string[]; legend: { kind: "sel" | "src" | "tgt"; text: string; on: boolean }[]; note: string }
export function moveHint(o: { phase: "combat_move" | "noncombat"; selected: boolean; canMoveHere: boolean; picked: number; planning: boolean; verb: "Click" | "Tap";
  /** Name of the place the picked units stand in: step 1 then reads "Selected 9 units in Manchuria" (the selected place may be the destination). */
  source?: string | null }): MoveHint {
  const attack = o.phase === "combat_move";
  const step = o.picked > 0 ? 3 : o.canMoveHere ? 2 : 1;
  const legend: MoveHint["legend"] = [
    { kind: "sel", text: "White outline: the place you selected", on: true },
    { kind: "src", text: "Green outline: where your picked units are", on: o.picked > 0 },
    { kind: "tgt", text: "Orange dashed: where the picked units can go (the small number is the moves it costs)", on: o.picked > 0 },
  ];
  return {
    title: `${attack ? "Attack moves" : "Support moves"}: how to move`,
    step,
    steps: [
      o.picked > 0 && o.source ? `Selected ${o.picked} unit${o.picked === 1 ? "" : "s"} in ${o.source}`
        : o.picked === 0 && o.selected && !o.canMoveHere ? "Nothing of yours can move from here: select another territory or sea zone with your units" : "Select a territory or sea zone with your units",
      `Choose units: + on a row, or Select all`,
      o.planning ? "Check the odds, then Confirm attack or Cancel" : `${o.verb} a highlighted destination on the map`,
    ],
    legend,
    note: attack
      ? "Moving into an enemy territory, or a sea zone with enemy ships, is an attack: every unit you move into the battle zone fights. Transports sail now only to make a landing: loaded, beside a coast their troops can land on, or empty, to pick up your troops and land them. A carrier promised in attack moves catches fighters in one sea zone; in support moves it may collect fighters along its route. Bombing raids are declared now, not in combat. You see the odds before you confirm, and can cancel."
      : "Support moves never start a fight. Units that fought or moved in the attack moves this turn stay put, except aircraft that still need to fly to a safe landing: an aircraft that fought or moved and already sits on one stays put too. Aircraft must end where they can land (a red ✈! marks one that can't).",
  };
}
