import type { WarLedger, BattleRecord } from "./war";
export type PowerId = "J" | "B" | "G" | "A" | "R";
export type Team = "Axis" | "Allies";
export type Owner = PowerId | "N";
export type Phase = "research" | "purchase" | "combat_move" | "combat" | "noncombat" | "deploy";
export type UnitType =
  | "infantry" | "artillery" | "tank" | "aa_gun" | "mobile_aa_gun" | "fighter" | "bomber"
  | "submarine" | "destroyer" | "cruiser" | "carrier" | "battleship" | "transport";
export type Breakthrough = "long_range" | "heavy_tanks" | "radar" | "logistics" | "sonar" | "fortified_hubs" | "kamikaze";

export interface UnitDef {
  cost: number; atk: number; def_: number; move: number; hp: number;
  dom: "land" | "air" | "sea"; tags: string[];
}
export interface RegionDef {
  name: string; owner: Owner; income: number; vp: number; hub: boolean;
  terrain: string; coast: string[];
  /** Sealed terrain (the Sahara): no land unit may enter, cross or land there; aircraft may only overfly it. */
  closed?: boolean;
}
export interface Toggles {
  research: boolean; power_abilities: boolean; loot: boolean; neutral_penalty: boolean;
  panama_canal: boolean; suez_canal: boolean;
  /** Closed land borders (mountains, desert, jungle). Missing in old saves = on. */
  impassable_borders?: boolean;
  /** The Arctic Ocean freezes every fourth round. Missing in old saves = on. */
  arctic_winter?: boolean; victory_vp: number; turn_limit: number;
}

export interface Unit {
  id: string; type: UnitType; owner: Owner; loc: string;
  dmg: number;            // damage taken (two-HP units)
  moves: number;          // movement left this turn
  m0?: number;            // movement allowance at the start of this turn
  from: string;           // where it started this turn (retreat target)
  loadedOn?: string;      // transport / carrier id
  raiding?: boolean;      // on a bombing raid (or has raided): stays out of the ground battle
  raidPending?: boolean;  // declared a raid in the attack moves; resolved when combat begins
  unloaded?: boolean;
  landPlan?: string;      // cargo: landing declared in the attack moves from a sea zone that holds enemy ships; it goes ashore only if that sea battle is won
  offloaded?: boolean;    // transport that unloaded cargo this turn: it cannot move again
  loadedFrom?: string[];  // transport: the territories it took cargo from in its current sea zone (the first is free, each extra costs 1 move; cleared when it sails)
  landedAt?: string;      // transport: the one territory it put cargo ashore in this turn
  bombarded?: boolean;    // already shelled a coast this turn
  submerged?: boolean;    // submarine hidden below the waves: out of battles, never blocks sea lanes; surfaces when its owner moves it
  navalFought?: boolean;  // fought a sea battle this turn (cannot bombard)
  fought?: boolean;       // took part in a battle this turn (or shelled one): no support moves except aircraft flying to land (R042-15)
  attackMoved?: boolean;  // moved in this turn's attack moves (cargo riding a transport that sailed too): no support moves (R042-15, ruling 9)
  foreign?: number;       // land units: moves spent this turn outside the owner's own land (Logistics' +1 counts only within it, R042-12)
}
/** One strategic bombing raid, as shown in the combat panel and the report. */
export interface RaidReport {
  loc: string; power: PowerId; unitId: string;
  aaNeed?: number; aaRoll?: number; shotDown: boolean;
  dice?: number; damage: number; capacity: number; max: number;
}
export interface DieRoll { unitId: string; type: UnitType; owner: Owner; need: number; roll: number; hit: boolean; note?: string; targetId?: string }
export interface Casualty { unitId: string; type: UnitType; owner: Owner; fate: "destroyed" | "damaged"; /** Cargo only: the ship it went down aboard. */ aboard?: string }
export interface UnitSnap { id: string; type: UnitType; owner: Owner; dmg: number }
export interface PreEvent { kind: "aa" | "bombard" | "first_strike"; label: string; side: "attacker" | "defender"; rolls: DieRoll[]; casualties: Casualty[] }
export interface RoundDetail {
  n: number; pre: PreEvent[]; attRolls: DieRoll[]; defRolls: DieRoll[]; attCas: Casualty[]; defCas: Casualty[];
  attLeft: UnitSnap[]; defLeft: UnitSnap[];
  /** Land units lost aboard a ship (a transport) sunk this round. They took no hit, so they are not in attCas/defCas. Absent when none. */
  attCargo?: Casualty[]; defCargo?: Casualty[];
}
/** destination -> the attacker's one loss order for that attack, first to die first (RULE-CASUALTIES, #299). Saves from
 * before 0.4.6 hold one order per army origin instead (`Record<from, UnitType[]>`); combat.ts lossOrderAt reads both. */
export type LossOrders = Record<string, UnitType[]>;
/** The active power's own casualty choices as attacker (RULE-CASUALTIES). `defOrder` is kept for old saves and ignored:
 * the defender's losses are always automatic, cheapest first. */
export interface CasualtyPolicy { attLandLast: boolean; attOrder: "cheap" | "costly"; defOrder: "cheap" | "costly" }
export interface BattleInfo {
  amphibFrom?: string; round: number; done: boolean; raidDone?: boolean; /** The war ledger has counted this battle's result. */ counted?: boolean;
  start?: { att: UnitSnap[]; def: UnitSnap[] }; history?: RoundDetail[];
}
export interface BattleReport {
  loc: string; attacker: PowerId; /** Game round the battle was fought in (absent in old saves). */ round?: number; rounds: number; outcome: "attacker_won" | "defender_won" | "retreated" | "stalemate" | "ongoing" | "draw";
  lines: string[];
  start?: { att: UnitSnap[]; def: UnitSnap[] }; history?: RoundDetail[]; amphib?: boolean;
}
export type DiaryKind = "round" | "income" | "research" | "purchase" | "move" | "battle" | "capture" | "raid" | "industry" | "deploy" | "intel" | "note";
export interface DiaryEntry {
  round: number; power: PowerId; kind: DiaryKind; text: string;
  loc?: string; to?: string;
  only?: PowerId;         // private note: only this power may read it
  result?: "won" | "lost" | "draw" | "retreated" | "ongoing";
}
/** Snapshot taken at the end of each power's turn (for trends). */
/** Dice a power has rolled: hits scored against the hits its target numbers predicted (in tenths of a hit, so it stays integer). */
/** A power's running war profit: net value won in battle (enemy value destroyed minus own value lost), plus credits looted. */
export interface ProfitTally { battles: number; net: number; loot: number }
export interface LuckTally { dice: number; hits: number; expTenths: number }
export interface RoundStat { round: number; power: PowerId; income: number; regions: number; vp: number; units: number; value: number; credits: number; luck?: number }
export interface ResearchAttempt { roll: number; hit: boolean; tech?: Breakthrough }
export interface ResearchResult { id: number; round: number; power: PowerId; cost: number; attempts: ResearchAttempt[] }
export type ChatChannel = "all" | "team";
export interface ChatMessage { id: number; round: number; from: PowerId; channel: ChatChannel; text: string; at: number }
export interface GameState {
  version: 1;
  toggles: Toggles;
  rng: number;
  round: number;
  active: PowerId;
  phase: Phase;
  credits: Record<PowerId, number>;
  reserve: Record<PowerId, UnitType[]>;
  owners: Record<string, Owner>;
  takenThisTurn?: string[]; // territories the active power captured this turn (aircraft can't land there yet)
  gainedThisTurn?: string[]; // land any power gained this turn: captures, and land handed back when a capital is retaken (R042-02: facilities need land held since the turn began)
  /** Facilities bought this turn and not yet placed (they are placed in deploy; any left are refunded, #226). */
  facilityReserve?: Partial<Record<PowerId, number>>;
  /** Facilities placed this turn: they produce from the next turn. */
  newFacilities?: string[];
  units: Unit[];
  nextId: number;
  tech: Record<PowerId, Breakthrough[]>;
  raidLog?: RaidReport[];  // raids resolved by the active power this turn
  bombardPick?: Record<string, string>; // ship id -> landing it shells (only matters when two landings are in reach)
  lossOrders?: LossOrders;   // attacker casualty order per attack (destination), wherever the units came from
  revealed?: Partial<Record<PowerId, Breakthrough[]>>; // breakthroughs other powers have seen in use
  heldHubs: string[];
  deployed: Record<string, number>;
  incomeDamage: Record<string, number>;
  /** Unused since 0.4.2: scorched earth is worked out from who holds Russia's original land (R042-05). Old saves may carry it. */
  noIncome?: Record<string, boolean>;
  /** Occupied neutrals attacked this turn: the penalty is paid once each, and they gain no reinforcements (R042-04). */
  neutralPaid: string[];
  battles: Record<string, BattleInfo>;
  /** R045-01: sea zones the active power attacked in place this turn (its ships moved to their own zone), where it already had units beside enemy units. Cleared when combat ends. */
  engaged?: string[];
  ukSeaUsed: boolean;
  researchTried: boolean;
  /** The active power's casualty choices; each power keeps its own (`policies`), loaded at the start of its turn. */
  policy: CasualtyPolicy;
  policies?: Partial<Record<PowerId, Pick<CasualtyPolicy, "attLandLast">>>;
  winner: Team | "draw" | null;
  winReason?: string;
  /** Alliances holding the victory-point threshold right now; they win only if they still hold it when the round ends. */
  vpPending?: Team[];
  lastReport?: BattleReport;
  log: string[];
  diary?: DiaryEntry[];
  /** How many of the oldest diary entries were dropped to keep it short (absent: none). Entry i is number diaryCut + i. */
  diaryCut?: number;
  history?: RoundStat[];
  /** Dice luck per power over the whole game (see luck.ts). Missing in old saves = nothing rolled yet. */
  luck?: Partial<Record<PowerId, LuckTally>>;
  /** War profit per power over the whole game (see profit.ts). Missing in old saves = nothing yet. */
  profit?: Partial<Record<PowerId, ProfitTally>>;
  /** Whole-war ledger per power: credits spent, units lost, battles against each opponent (see war.ts). Missing in old saves. */
  war?: WarLedger;
  /** One compact record per finished battle, for the end-of-war recaps (see war.ts). Missing in old saves. */
  warBattles?: BattleRecord[];
  /** In-game chat. Team messages are only shown to the sender's alliance. */
  chat?: ChatMessage[];
  /** Outcome of the most recent research phase, for the UI. Attempts are independent: a miss keeps nothing, but spent credits are the only loss. */
  lastResearch?: ResearchResult;
  /** Industrial facilities: the only places units can be deployed. damage lowers capacity until repaired. */
  facilities?: Record<string, { damage: number }>;
}

export type Action =
  | { type: "research"; attempts: number }
  | { type: "buy"; unit: UnitType; n: number }
  | { type: "unbuy"; unit: UnitType; n: number }
  | { type: "move"; unitIds: string[]; to: string; onto?: string; lossOrder?: UnitType[]; raid?: boolean }
  | { type: "fight"; loc: string; mode: "round" | "all" }
  | { type: "retreat"; loc: string; to?: string }
  | { type: "submerge"; loc: string; side: "attacker" | "defender" }
  | { type: "chat"; from: PowerId; channel: ChatChannel; text: string }
  /** Buy an industrial facility (purchase phase); it is placed in deploy with placeFacility (#226). */
  | { type: "buyFacility" }
  /** Take back a facility bought this purchase phase (its credits come back). */
  | { type: "unbuyFacility" }
  | { type: "placeFacility"; at: string }
  /** Removed in 0.3.3: refused (facilities are bought, then placed in deploy). Kept so old saves and clients get a clear error. */
  | { type: "buildFacility"; at: string }
  | { type: "repair"; at: string; points: number }
  /** Removed in 0.4.2 (ruling 16, #270): refused. Raids are declared in attack moves (a move with `raid`). Kept so old clients get a clear error. */
  | { type: "raid"; unitId: string }
  | { type: "deploy"; unit: UnitType; at: string; sea?: string }
  | { type: "ukShip"; unitId: string; to: string }
  | { type: "policy"; policy: Partial<CasualtyPolicy> }
  | { type: "bombardTarget"; shipId: string; loc: string }
  | { type: "lossOrder"; loc: string; order: UnitType[] }
  | { type: "endPhase" };

export class EngineError extends Error {}
