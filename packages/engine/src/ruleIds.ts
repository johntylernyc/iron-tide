/**
 * Every rule of Iron Tide has a stable ID (#270). `R042-NN` IDs are the numbered engine items of the 0.4.2 rules spec
 * (docs/research/0.4.2/rules-spec.md); `RULE-…` IDs are everything else. The same ID is carried by:
 *   - rules/RULES.md, as a heading (always);
 *   - the in-game text (info.ts, reveal.ts, the rulebook), as `rules` metadata, when `game` is true;
 *   - an engine test (a `*.test.ts` file in packages/engine/src with the ID in an `it(...)` or `describe(...)` title), when `test` is true.
 * packages/rulebook/src/ruletext.test.ts fails if any source is missing an ID it must carry, or names an unknown one.
 */
export interface RuleId { id: string; title: string; game: boolean; test?: boolean }

// Every rule has a behaviour test (0.4.2 verification, #270): `test` defaults to true, and the drift check holds it.
const r = (id: string, title: string, game = true, test = true): RuleId => ({ id, title, game, ...(test ? { test } : {}) });

export const RULE_IDS: RuleId[] = [
  // Powers and map
  r("RULE-POWERS", "Powers, teams and turn order"),
  r("RULE-TURN-SKIP", "Powers with nothing left", false, true),
  r("RULE-MAP", "The map"),
  r("RULE-CONTROL", "Control of territory"),
  r("RULE-NEUTRALS", "Neutral territories"),
  r("RULE-IMPASSABLE", "Impassable borders"),
  r("RULE-SAHARA", "Sealed terrain"),
  r("RULE-CANALS", "Canals"),
  r("RULE-SEASONS", "Seasons", true, true),
  r("RULE-ARCTIC-ICE", "Arctic ice", true, true),
  r("R042-13", "Frozen-sea deploys", true, true),
  // Dice and units
  r("RULE-DICE", "Dice and hit numbers", true, true),
  r("RULE-UNITS", "Unit table", true, true),
  r("R042-07", "Bomber and fighter attack", true, true),
  r("RULE-INFANTRY", "Infantry"),
  r("RULE-ARTILLERY", "Artillery", true, true),
  r("RULE-TANK", "Tank", true, true),
  r("RULE-AA-GUN", "AA gun", true, true),
  r("RULE-MOBILE-AA", "Mobile AA gun", true, true),
  r("RULE-FIGHTER", "Fighter"),
  r("RULE-BOMBER", "Bomber"),
  r("RULE-SUBMARINE", "Submarine"),
  r("RULE-DESTROYER", "Destroyer"),
  r("RULE-CRUISER", "Cruiser"),
  r("RULE-CARRIER", "Aircraft carrier", true, true),
  r("RULE-BATTLESHIP", "Battleship"),
  r("RULE-TRANSPORT", "Transport", true, true),
  r("RULE-TWO-HIT", "Two-hit units and repair"),
  // Turn
  r("RULE-TURN-PHASES", "Phases of a turn"),
  r("RULE-START-OF-TURN", "Start of turn"),
  r("RULE-PURCHASE", "Purchase"),
  r("RULE-ATTACK-MOVES", "Attack moves", true, true),
  r("RULE-COMBAT-PHASE", "Combat phase", true, true),
  r("RULE-SUPPORT-MOVES", "Support moves"),
  r("R042-15", "No support moves after a battle or an attack move", true, true),
  r("RULE-DEPLOY", "Deploy"),
  r("R042-03", "Deploy every unit that can be placed", true, true),
  r("RULE-INCOME", "Income"),
  // Movement
  r("RULE-MOVE-LAND", "Land movement"),
  r("RULE-MOVE-SEA", "Sea movement"),
  r("RULE-SEA-PASSAGE", "Sea passage", true, true),
  r("RULE-MOVE-AIR", "Air movement"),
  r("R042-16", "Aircraft landing", true, true),
  r("R042-17", "Attackers: every unit in the battle zone fights", true, true),
  r("RULE-TRANSPORT-LOADING", "Loading transports"),
  r("RULE-TRANSPORT-UNLOADING", "Unloading transports", true, true),
  r("R046-01", "Picking up troops in attack moves", true, true),
  r("RULE-CONTESTED-LANDING", "Contested landings"),
  r("R042-19", "Sub-dive landings", true, true),
  r("R045-01", "Attack in a shared sea zone", true, true),
  // Combat
  r("RULE-COMBAT-SEQUENCE", "Battle sequence"),
  r("RULE-AA-FIRE", "Anti-air fire", true, true),
  r("RULE-BOMBARDMENT", "Shore bombardment", true, true),
  r("RULE-FIRST-STRIKE", "Submarine first strike", true, true),
  r("RULE-SUBMERGE", "Submerging"),
  r("RULE-AIR-VS-SUBS", "Aircraft against submarines"),
  r("RULE-CASUALTIES", "Casualties", true, true),
  r("RULE-CAPTURE", "Capturing territory"),
  r("RULE-RETREAT", "Retreats", true, true),
  r("R042-18", "Retreats onto fresh captures", true, true),
  r("RULE-AMPHIBIOUS", "Amphibious assaults"),
  r("RULE-ALLIED-COMBAT", "Allies fighting together", false, true),
  // Economy
  r("RULE-CAPITALS", "Capital cities", true, true),
  r("RULE-FACILITIES", "Industrial facilities", true, true),
  r("R042-02", "Facilities on any land with income", true, true),
  r("RULE-FACILITY-CAPTURE", "Captured facilities", true, true),
  r("RULE-BOMBING-RAID", "Bombing raids", true, true),
  r("RULE-REPAIR", "Facility repair"),
  // Exceptions
  r("R042-14", "Liberation", true, true),
  r("RULE-LOOT", "Facility loot", true, true),
  r("R042-04", "Neutral penalty", true, true),
  r("RULE-EMPTY-NEUTRAL", "Empty neutrals"),
  // National abilities
  r("RULE-POWER-ABILITIES", "National abilities"),
  r("RULE-POWER-JAPAN", "Japan: Carrier air groups", true, true),
  r("R042-08", "Japan's air bonus: fighters attacking at sea", true, true),
  r("RULE-POWER-UK", "United Kingdom: Imperial shipping", true, true),
  r("RULE-POWER-GERMANY", "Germany: Blitzkrieg", true, true),
  r("RULE-POWER-US", "United States: Arsenal of democracy", true, true),
  r("RULE-LEND-LEASE", "Lend-Lease", true, true),
  r("R042-10", "Lend-Lease routes close for Axis warships", true, true),
  r("R042-11", "US facility capacity on original US land", true, true),
  r("RULE-POWER-RUSSIA", "Russia: Mass levy, scorched earth and Russian Winter"),
  r("R042-06", "Mass levy", true, true),
  r("R042-05", "Scorched earth", true, true),
  r("RULE-RUSSIAN-WINTER", "Russian Winter", true, true),
  // Research
  r("RULE-RESEARCH", "Research", true, true),
  r("R042-09", "Even breakthrough odds", true, true),
  r("RULE-TECH-LONG-RANGE", "Long-range aircraft"),
  r("RULE-TECH-HEAVY-TANKS", "Heavy tanks"),
  r("RULE-TECH-RADAR", "Radar", true, true),
  r("R042-12", "Logistics", true, true),
  r("RULE-TECH-SONAR", "Sonar"),
  r("RULE-TECH-FORTIFIED", "Fortified facilities", true, true),
  r("RULE-TECH-KAMIKAZE", "Kamikaze sorties"),
  // Victory
  r("R042-01", "Victory", true, true),
  r("RULE-ELIMINATION", "Elimination"),
  r("R042-20", "Rules kept unchanged in 0.4.2", false, true),
  // Options
  r("RULE-OPTIONS", "Game options"),
];

/**
 * Rule IDs that must be named by an engine test but aren't yet, because the 0.4.2 engine change is in progress on
 * feat/042-engine. The drift check ratchets: an ID listed here that an engine test now names fails the check until it
 * is removed from this list. Empty this list as each engine item lands with its test.
 */
export const ENGINE_TEST_PENDING: string[] = [];

export const ruleById = (id: string) => RULE_IDS.find((x) => x.id === id);
