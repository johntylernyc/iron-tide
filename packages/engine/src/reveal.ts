import { RULES } from "./data";
import type { Breakthrough, GameState, PowerId } from "./types";
import { addDiary } from "./diary";
import { RULE_NUMBERS } from "./ruleConstants";

const B = RULE_NUMBERS.techBonus;

/** Single source for breakthrough wording (web research modal, war report, iOS bridge). Numbers come from the engine;
 * `rule` is the breakthrough's rule ID in rules/RULES.md. */
export const TECH_INFO: Record<Breakthrough, { name: string; text: string; counter: string; rule: string }> = {
  long_range: { name: "Long-range aircraft", rule: "RULE-TECH-LONG-RANGE", text: `{who} aircraft all gain +${B} movement.`, counter: `Expect fighters and bombers to strike from ${B} zone further away.` },
  heavy_tanks: { name: "Heavy tanks", rule: "RULE-TECH-HEAVY-TANKS", text: `{who} tanks attack at +${B}.`, counter: "Their tank attacks hit more often, so defend key territories with extra units." },
  radar: { name: "Radar", rule: "RULE-TECH-RADAR", text: `{who} anti-air guns hit ${B} higher (${RULE_NUMBERS.aaGunHitOn + B} or less for fixed guns, ${RULE_NUMBERS.mobileAaHitOn + B} for mobile), in battles and against bombing raids.`, counter: "Air raids against them cost more aircraft." },
  logistics: { name: "Logistics", rule: "R042-12", text: `{who} land units that start the turn on their own power's land get +${B} movement, usable only for movement within that power's own land.`, counter: "Their reinforcements reach the front a turn sooner." },
  sonar: { name: "Sonar", rule: "RULE-TECH-SONAR", text: `{who} destroyers roll +${B} on all their dice, attacking and defending, whenever an enemy submarine is in the battle.`, counter: "Submarines are much less safe near their destroyers." },
  fortified_hubs: { name: "Fortified facilities", rule: "RULE-TECH-FORTIFIED", text: `{who} infantry defend at +${B} in territories with an industrial facility.`, counter: "Attacking their industrial centres is harder than it looks." },
  kamikaze: { name: "Kamikaze sorties", rule: "RULE-TECH-KAMIKAZE", text: "{who} aircraft may attack with no landing in range afterwards (one-way sorties); survivors that can't land are lost.", counter: "Their aircraft can strike from further than they could fly home." },
};

export const TECH_NAME = Object.fromEntries(Object.entries(TECH_INFO).map(([k, v]) => [k, v.name])) as Record<Breakthrough, string>;

/** Effect text for a breakthrough; `who` is e.g. "Your" or "Germany's" (capitalised, possessive). */
export function techText(t: Breakthrough, who: string): string { return TECH_INFO[t].text.replace(/\{who\}/g, who); }

/** Powers other than the developer learn a breakthrough only once it is first put to use. */
export function revealTech(s: GameState, owner: PowerId | "N", tech: Breakthrough, how: string, loc?: string) {
  if (owner === "N" || !s.tech[owner].includes(tech)) return;
  const r = (s.revealed ??= {});
  const list = (r[owner] ??= []);
  if (list.includes(tech)) return;
  list.push(tech);
  const name = RULES.factions[owner].name;
  addDiary(s, { round: s.round, power: owner, kind: "intel", text: `${name} revealed a breakthrough: ${TECH_NAME[tech]} (${how}).`, loc });
  s.log.push(`Intelligence: ${name} has ${TECH_NAME[tech]} (${how}).`);
}

/** What `viewer` knows about `owner`'s breakthroughs. The owner always knows all of their own. */
export function knownTech(s: GameState, owner: PowerId, viewer: PowerId): { known: Breakthrough[]; secret: Breakthrough[] } {
  const mine = s.tech[owner] ?? [];
  if (viewer === owner) { const rev = s.revealed?.[owner] ?? []; return { known: mine.filter((t) => rev.includes(t)), secret: mine.filter((t) => !rev.includes(t)) }; }
  const rev = s.revealed?.[owner] ?? [];
  return { known: mine.filter((t) => rev.includes(t)), secret: [] };
}
