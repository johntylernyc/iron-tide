export type PlayerId = "meridian" | "ironward";
export type UnitType = "rifles" | "tanks" | "wings";

export interface UnitSpec {
  name: string;
  cost: number;
  attack: number; // hit on d6 <= value
  defense: number;
  move: number;
}

export interface RegionDef {
  id: string;
  name: string;
  income: number;
  adj: string[];
  x: number; // map layout (viewBox 1000x600)
  y: number;
  capitalOf?: PlayerId;
  factory?: boolean;
}

export interface Unit {
  id: number;
  type: UnitType;
  owner: PlayerId;
  at: string;
  left: number; // movement left this turn
}

export type Phase = "purchase" | "move" | "place";

export interface BattleReport {
  region: string;
  attacker: PlayerId;
  rounds: { attHits: number; defHits: number }[];
  winner: PlayerId | null; // null = mutual destruction
}

export interface GameState {
  turn: number; // round number, starts at 1
  active: PlayerId;
  phase: Phase;
  treasury: Record<PlayerId, number>;
  owners: Record<string, PlayerId>;
  units: Unit[];
  bought: UnitType[];
  seed: number;
  nextUnitId: number;
  winner: PlayerId | null;
  log: string[];
  battles: BattleReport[]; // battles from the most recent combat step
}

export type Action =
  | { type: "buy"; unit: UnitType }
  | { type: "unbuy"; unit: UnitType }
  | { type: "endPurchase" }
  | { type: "move"; unitIds: number[]; to: string }
  | { type: "endMove" }
  | { type: "place"; unit: UnitType; at: string }
  | { type: "endTurn" };
