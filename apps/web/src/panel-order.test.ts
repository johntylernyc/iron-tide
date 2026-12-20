// The orders panel adds what a click brings up BELOW it, so nothing the player is about to click moves down (#228).
// The layout itself was measured in a browser (the territory card stays put as units are picked); this keeps the order.
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import { moveHint } from "@game/engine";

const app = fs.readFileSync(new URL("./App.tsx", import.meta.url), "utf8");
const panel = app.slice(app.indexOf('<aside className={`panel'), app.indexOf("</aside>"));
const at = (s: string) => { const i = panel.indexOf(s); expect(i, s).toBeGreaterThan(-1); return i; };

describe("orders panel order (web)", () => {
  it("fixed controls, then the territory card, then destinations, the transport question, the attack plan, the orders", () => {
    const order = [at("<PhaseControls"), at("<MoveRoute"), at("<LocationCard"), at('className="destslot"'), at("Load onto which transport?"), at("<PlanCard"), at("<MoveList")];
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });
  it("the destination list renders into the slot below the territory card", () => {
    expect(at("destSlot={destSlot}")).toBeLessThan(at("<LocationCard"));
    expect(fs.readFileSync(new URL("./MoveRoute.tsx", import.meta.url), "utf8")).toContain("createPortal(list, destSlot)");
  });
  it("the move help keeps every legend line, so picking units doesn't change its height", () => {
    const base = { phase: "combat_move" as const, selected: true, canMoveHere: true, planning: false, verb: "Click" as const };
    expect(moveHint({ ...base, picked: 0 }).legend.map((l) => l.text)).toEqual(moveHint({ ...base, picked: 3 }).legend.map((l) => l.text));
  });
});

describe("orders panel order (iOS)", () => {
  it("in move phases: phase card, territory card, destinations, plan, transport question, orders", () => {
    const swift = fs.readFileSync(new URL("../../ios/IronTide/Sources/UI/PanelView.swift", import.meta.url), "utf8");
    const move = swift.slice(swift.indexOf("if isMovePhase {"), swift.indexOf("else { phaseCard;"));
    const order = ["phaseCard", "locationCard(loc)", "MoveDestinationsView", "planCard(plan)", "boardAskCard(ask)", "plannedOrders"].map((s) => { const i = move.indexOf(s); expect(i, s).toBeGreaterThan(-1); return i; });
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });
});
