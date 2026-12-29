// A power whose own capital is in enemy hands sends everything in reach to retake it, the guards of another victory
// city included, when the troops free to leave are not enough (0.4.9 research: a British landing on Berlin in round 3
// was kept in 43 games of 100, with France's garrison one march away and never sent).
import { describe, expect, it } from "vitest";
import { apply, botAction, def, facilityMap, newGame, powerTeam, RULES, type GameState, type PowerId, type UnitType } from "./index";

function board(active: PowerId) {
  const s = newGame(1, { research: false });
  s.units = [];
  s.active = active;
  s.phase = "combat_move";
  s.round = 3;
  s.heldHubs = Object.keys(facilityMap(s)).filter((id) => s.owners[id] === active);
  let n = 0;
  const add = (owner: PowerId | "N", loc: string, type: UnitType, count = 1) => {
    for (let i = 0; i < count; i++) {
      const id = `t${n++}`, m = def(type).move;
      s.units.push({ id, type, owner, loc, dmg: 0, moves: m, m0: m, from: loc } as GameState["units"][number]);
    }
  };
  const garrison = () => {
    for (const r of Object.keys(RULES.regions)) {
      if (s.owners[r] !== "N" && powerTeam(s.owners[r] as PowerId) === powerTeam(active)) continue;
      if (!s.units.some((u) => u.loc === r)) add(s.owners[r] as PowerId, r, "infantry", 25);
    }
  };
  return { s, add, garrison };
}
/** Plays the attack moves strictly and counts the units sent to each place. */
function sentIn(s0: GameState) {
  const sent: Record<string, number> = {};
  let s = s0;
  for (let i = 0; i < 200 && s.phase === "combat_move" && s.active === s0.active; i++) {
    const a = botAction(s);
    if (a.type === "move") sent[a.to] = (sent[a.to] ?? 0) + a.unitIds.length;
    s = apply(s, a);
  }
  return sent;
}

describe("Bot: buy for a capital a landing would take", () => {
  /** Germany about to buy, its army away, Berlin thinly held. */
  const buying = (landing: boolean) => {
    const { s, add } = board("G");
    s.phase = "purchase";
    s.credits.G = 30;
    s.reserve.G = [];
    add("G", "rhineland", "infantry", 3);
    add("G", "vistula", "tank", 6);
    add("B", "brit_isles", "infantry", 8);
    add("B", "brit_isles", "tank", 3);
    if (landing) add("B", "ne_atl", "transport", 5);
    const bought: UnitType[] = [];
    let x = s;
    for (let i = 0; i < 40 && x.phase === "purchase"; i++) {
      const a = botAction(x);
      if (a.type === "buy") bought.push(a.unit);
      x = apply(x, a);
    }
    return bought;
  };
  it("Germany buys infantry when British transports stand beside an army in reach of Berlin", () => {
    const bought = buying(true);
    expect(bought.length).toBeGreaterThanOrEqual(8);
    expect(bought.every((u) => u === "infantry")).toBe(true);
  });
  it("Japan buys infantry for a threatened Tokyo before tanks or a new factory", () => {
    const { s, add } = board("J");
    s.phase = "purchase";
    s.credits.J = 60;
    s.reserve.J = [];
    add("J", "rising_isles", "infantry", 2);
    const sea = RULES.regions.rising_isles!.coast![0]!;
    add("A", sea, "transport", 4);
    add("A", sea, "destroyer", 2);
    for (const b of s.units.filter((u) => u.owner === "A" && u.type === "transport")) for (let i = 0; i < 2; i++) {
      add("A", sea, "tank", 1);
      (s.units[s.units.length - 1] as { loadedOn?: string }).loadedOn = b.id;
    }
    const bought: string[] = [];
    let x = s;
    for (let i = 0; i < 40 && x.phase === "purchase"; i++) {
      const a = botAction(x);
      bought.push(a.type === "buy" ? a.unit : a.type);
      x = apply(x, a);
    }
    expect(bought.filter((u) => u === "infantry").length).toBeGreaterThanOrEqual(5);
    // a factory may follow once the capital's own is full; it does not come first
    expect(bought.indexOf("buyFacility") === -1 || bought.indexOf("buyFacility") >= 5).toBe(true);
    expect(bought.slice(0, 5).every((u) => u === "infantry")).toBe(true);
  });
  it("and buys as usual against an army at the land border, one passenger at sea or not", () => {
    const { s, add } = board("G");
    s.phase = "purchase";
    s.credits.G = 30;
    s.reserve.G = [];
    add("G", "rhineland", "infantry", 3);
    s.owners.vistula = "R";
    add("R", "vistula", "infantry", 12);
    add("R", "vistula", "tank", 4);
    add("B", "baltic", "transport", 1);
    add("B", "baltic", "infantry", 1);
    (s.units[s.units.length - 1] as { loadedOn?: string }).loadedOn = s.units[s.units.length - 2]!.id;
    const bought: UnitType[] = [];
    let x = s;
    for (let i = 0; i < 40 && x.phase === "purchase"; i++) {
      const a = botAction(x);
      if (a.type === "buy") bought.push(a.unit);
      x = apply(x, a);
    }
    expect(bought.length).toBeGreaterThan(0);
    expect(bought.every((u) => u === "infantry")).toBe(false);
  });
  it("and buys as usual when the same power's army at the border takes the capital without its one boatload", () => {
    const { s, add } = board("G");
    s.phase = "purchase";
    s.credits.G = 30;
    s.reserve.G = [];
    add("G", "rhineland", "infantry", 3);
    s.owners.vistula = "R";
    add("R", "vistula", "infantry", 12);
    add("R", "vistula", "tank", 4);
    add("R", "baltic", "transport", 1);
    add("R", "baltic", "infantry", 1);
    (s.units[s.units.length - 1] as { loadedOn?: string }).loadedOn = s.units[s.units.length - 2]!.id;
    const bought: UnitType[] = [];
    let x = s;
    for (let i = 0; i < 40 && x.phase === "purchase"; i++) {
      const a = botAction(x);
      if (a.type === "buy") bought.push(a.unit);
      x = apply(x, a);
    }
    expect(bought.length).toBeGreaterThan(0);
    expect(bought.every((u) => u === "infantry")).toBe(false);
  });
  it("and buys as usual when no transports are there", () => {
    expect(buying(false).every((u) => u === "infantry")).toBe(false);
  });
});

describe("Bot: retake your own capital", () => {
  /** A US landing force afloat off France: the reason the bot keeps France's guard at home. */
  const usAfloat = (s: GameState, add: (o: PowerId, loc: string, t: UnitType, n?: number) => void, sea = RULES.regions.gaulmark!.coast![0]!) => {
    add("A", sea, "transport", 3);
    add("A", sea, "destroyer", 1);
    const boats = s.units.filter((u) => u.owner === "A" && u.type === "transport");
    for (const b of boats) for (let i = 0; i < 2; i++) {
      add("A", sea, "infantry", 1);
      (s.units[s.units.length - 1] as { loadedOn?: string }).loadedOn = b.id;
    }
  };
  it("Germany sends France's garrison at Berlin when nothing else can reach, a US landing force offshore or not", () => {
    const { s, add, garrison } = board("G");
    s.owners.rhineland = "B";
    add("B", "rhineland", "infantry", 4);
    add("G", "gaulmark", "infantry", 6);
    add("G", "gaulmark", "artillery", 2);
    usAfloat(s, add);
    garrison();
    expect(sentIn(s).rhineland ?? 0).toBeGreaterThanOrEqual(7);
  });
  it("and leaves France's guard alone when the capital is its own", () => {
    const { s, add, garrison } = board("G");
    add("G", "rhineland", "infantry", 3);
    add("G", "gaulmark", "infantry", 5);
    add("G", "gaulmark", "artillery", 2);
    garrison();
    expect(sentIn(s).rhineland ?? 0).toBe(0);
  });
  it("calls only as many of France's guards as the retake needs", () => {
    const { s, add, garrison } = board("G");
    s.owners.rhineland = "B";
    add("B", "rhineland", "infantry", 1);
    add("G", "gaulmark", "infantry", 10);
    add("G", "gaulmark", "artillery", 2);
    usAfloat(s, add, "med_w"); // in reach of France, not of Berlin
    garrison();
    const sent = sentIn(s).rhineland ?? 0;
    expect(sent).toBeGreaterThanOrEqual(2);
    expect(sent).toBeLessThan(12);
  });
  it("does not throw France's garrison at a Berlin it cannot take", () => {
    const { s, add, garrison } = board("G");
    s.owners.rhineland = "B";
    add("B", "rhineland", "infantry", 20);
    add("G", "gaulmark", "infantry", 5);
    garrison();
    expect(sentIn(s).rhineland ?? 0).toBe(0);
  });
});
