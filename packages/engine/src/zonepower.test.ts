import { describe, expect, it } from "vitest";
import { newGame, zonePowerLines, zonePowerStats } from "./index";

const g = newGame(1, { research: false });
const u = (type: string, owner: string, loadedOn?: string) => ({ id: type + owner + (loadedOn ?? ""), type, owner, loc: "x", dmg: 0, moves: 0, from: "x", ...(loadedOn ? { loadedOn } : {}) }) as any;

describe("zone power totals", () => {
  it("sums attack, defense and cost for one side", () => {
    expect(zonePowerLines(g, [u("infantry", "R"), u("infantry", "R"), u("tank", "R"), u("aa_gun", "R")])).toEqual(["Total attack 12 · defense 13 · cost 19"]);
  });
  it("shows one line per side when two sides share a zone", () => {
    const l = zonePowerLines(g, [u("infantry", "R"), u("tank", "G")]);
    expect(l.length).toBe(2);
    expect(l.join()).toMatch(/Allies · attack 3 · defense 4 · cost 3/);
    expect(l.join()).toMatch(/Axis · attack 6 · defense 5 · cost 8/);
  });
  it("troops on a transport add cost but no attack or defense", () => {
    const l = zonePowerLines(g, [u("transport", "G"), u("infantry", "G", "t1"), u("tank", "G", "t1")]);
    expect(l).toEqual([expect.stringMatching(/^Total attack 0 · defense 1 · cost \d+/)]);
    const plain = zonePowerLines(g, [u("transport", "G")])[0]!;
    expect(l[0]).not.toBe(plain);
  });
});

describe("zonePowerStats (#292: inspect card and move tray totals)", () => {
  it("sums attack, defense and cost", () => {
    expect(zonePowerStats(g, [u("infantry", "R"), u("infantry", "R"), u("tank", "R"), u("aa_gun", "R")])).toEqual({ attack: 12, defense: 13, cost: 19 });
  });
  it("is zero for no units", () => {
    expect(zonePowerStats(g, [])).toEqual({ attack: 0, defense: 0, cost: 0 });
  });
  it("adds every side together (the lines split them)", () => {
    const s = zonePowerStats(g, [u("infantry", "R"), u("tank", "G")]);
    expect(s).toEqual({ attack: 9, defense: 9, cost: 11 });
  });
  it("troops on a transport add cost but no attack or defense", () => {
    const ship = zonePowerStats(g, [u("transport", "G")]);
    const loaded = zonePowerStats(g, [u("transport", "G"), u("infantry", "G", "t1")]);
    expect(loaded.attack).toBe(ship.attack);
    expect(loaded.defense).toBe(ship.defense);
    expect(loaded.cost).toBeGreaterThan(ship.cost);
  });
  it("agrees with the one-side line", () => {
    const us = [u("fighter", "J"), u("bomber", "J"), u("infantry", "J")];
    const s = zonePowerStats(g, us);
    expect(zonePowerLines(g, us)).toEqual([`Total attack ${s.attack} · defense ${s.defense} · cost ${s.cost}`]);
  });
});
