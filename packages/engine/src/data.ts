import type { PlayerId, RegionDef, UnitSpec, UnitType } from "./types";

// Original setting and numbers: two rival blocs on a fictional continent.
export const PLAYERS: PlayerId[] = ["meridian", "ironward"];
export const PLAYER_NAMES: Record<PlayerId, string> = {
  meridian: "Meridian League",
  ironward: "Ironward Pact",
};

export const UNIT_SPECS: Record<UnitType, UnitSpec> = {
  rifles: { name: "Rifles", cost: 3, attack: 1, defense: 2, move: 1 },
  tanks: { name: "Tanks", cost: 5, attack: 3, defense: 2, move: 2 },
  wings: { name: "Wings", cost: 8, attack: 4, defense: 3, move: 3 },
};
export const UNIT_TYPES: UnitType[] = ["rifles", "tanks", "wings"];

const raw: RegionDef[] = [
  { id: "westfen", name: "Westfen", income: 3, adj: ["highmarch"], x: 90, y: 300 },
  { id: "highmarch", name: "Highmarch", income: 6, adj: ["westfen", "coldcoast", "stonegate", "middlerift"], x: 250, y: 300, capitalOf: "meridian", factory: true },
  { id: "coldcoast", name: "Coldcoast", income: 2, adj: ["highmarch", "middlerift"], x: 230, y: 120 },
  { id: "stonegate", name: "Stonegate", income: 3, adj: ["highmarch", "ashplain", "southreach"], x: 230, y: 470, factory: true },
  { id: "southreach", name: "Southreach", income: 2, adj: ["stonegate", "ashplain"], x: 100, y: 530 },
  { id: "middlerift", name: "Middlerift", income: 3, adj: ["highmarch", "coldcoast", "ashplain", "redvale", "northhold"], x: 480, y: 190 },
  { id: "ashplain", name: "Ashplain", income: 3, adj: ["stonegate", "southreach", "middlerift", "redvale", "eastmoor", "dunemark"], x: 490, y: 400 },
  { id: "redvale", name: "Redvale", income: 3, adj: ["middlerift", "ashplain", "kharovia", "northhold", "eastmoor"], x: 700, y: 290 },
  { id: "kharovia", name: "Kharovia", income: 6, adj: ["redvale", "northhold", "eastmoor", "ashplain"], x: 860, y: 300, capitalOf: "ironward", factory: true },
  { id: "northhold", name: "Northhold", income: 2, adj: ["middlerift", "redvale", "kharovia"], x: 760, y: 110 },
  { id: "eastmoor", name: "Eastmoor", income: 3, adj: ["ashplain", "redvale", "kharovia", "dunemark"], x: 760, y: 470, factory: true },
  { id: "dunemark", name: "Dunemark", income: 2, adj: ["ashplain", "eastmoor"], x: 890, y: 540 },
];

// Make adjacency symmetric.
export const REGIONS: RegionDef[] = raw.map((r) => ({ ...r, adj: [...r.adj] }));
for (const r of REGIONS)
  for (const a of r.adj) {
    const o = REGIONS.find((q) => q.id === a)!;
    if (!o.adj.includes(r.id)) o.adj.push(r.id);
  }
export const REGION_BY_ID: Record<string, RegionDef> = Object.fromEntries(REGIONS.map((r) => [r.id, r]));

export const START_OWNERS: Record<string, PlayerId> = {
  westfen: "meridian", highmarch: "meridian", coldcoast: "meridian", stonegate: "meridian", southreach: "meridian",
  middlerift: "meridian", ashplain: "ironward",
  redvale: "ironward", kharovia: "ironward", northhold: "ironward", eastmoor: "ironward", dunemark: "ironward",
};

export const START_UNITS: { owner: PlayerId; at: string; type: UnitType; n: number }[] = [
  { owner: "meridian", at: "highmarch", type: "rifles", n: 4 },
  { owner: "meridian", at: "highmarch", type: "tanks", n: 2 },
  { owner: "meridian", at: "middlerift", type: "rifles", n: 2 },
  { owner: "meridian", at: "stonegate", type: "rifles", n: 2 },
  { owner: "meridian", at: "stonegate", type: "wings", n: 1 },
  { owner: "meridian", at: "westfen", type: "rifles", n: 1 },
  { owner: "ironward", at: "kharovia", type: "rifles", n: 4 },
  { owner: "ironward", at: "kharovia", type: "tanks", n: 2 },
  { owner: "ironward", at: "ashplain", type: "rifles", n: 2 },
  { owner: "ironward", at: "eastmoor", type: "rifles", n: 2 },
  { owner: "ironward", at: "eastmoor", type: "wings", n: 1 },
  { owner: "ironward", at: "dunemark", type: "rifles", n: 1 },
];
export const START_TREASURY = 12;
