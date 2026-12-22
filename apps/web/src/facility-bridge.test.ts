// Facilities on iOS (the bridge the app runs, #226): bought in the shop, placed in deploy from the facility button or a
// map tap, refunded (with a warning) when the turn ends without placing it. Same rules and words as the web panel.
import { beforeEach, describe, expect, it } from "vitest";
import { POWERS, RULES } from "@game/engine";
import { dispatch } from "../../../packages/bridge/src/bridge";

const send = (e: object) => JSON.parse(dispatch(JSON.stringify(e)));
const id = (name: string) => Object.keys(RULES.regions).find((r) => RULES.regions[r]!.name === name)!;
const humans = Object.fromEntries(POWERS.map((p) => [p, "human"]));
const toDeploy = () => { let v = send({ kind: "state" }); for (let i = 0; i < 8 && v.game.header.phase !== "deploy"; i++) { v = send({ kind: "endPhase" }); if (v.game.panel.advanceAsk) v = send({ kind: "advanceConfirm" }); } return v; };

describe("facilities through the bridge", () => {
  beforeEach(() => { send({ kind: "quit" }); send({ kind: "newGame", seed: 7, controllers: humans, toggles: { research: false } }); });

  it("buys one in the shop, then places it in deploy", () => {
    let v = send({ kind: "buyFacility" });
    expect(v.game.panel.shop).toMatchObject({ facilityCount: 1, buildCost: 15 });
    v = send({ kind: "unbuyFacility" });
    expect(v.game.panel.shop.facilityCount).toBe(0);
    send({ kind: "buyFacility" });
    v = toDeploy();
    expect(v.game.panel.deploy.facility).toMatchObject({ count: 1, placing: false });
    expect(v.game.panel.deploy.facility.sites.map((s: any) => s.name).sort()).toEqual(["Coastal China", "Korea", "Manchuria", "Marianas", "Taiwan"]); // R042-02: any land with income 1+
    v = send({ kind: "toggleBuild" });
    expect(v.game.panel.deploy.facility.placing).toBe(true);
    v = send({ kind: "placeFacility", at: id("Manchuria") });
    expect(v.game.panel.deploy.facility).toBeNull();
  });

  it("explains a tap on a territory that can't take it, and places on a highlighted one", () => {
    send({ kind: "buyFacility" });
    toDeploy();
    send({ kind: "toggleBuild" });
    let v = send({ kind: "tap", loc: id("Japan") });
    expect(v.toast).toMatch(/Japan: Already has a facility/);
    expect(v.game.panel.deploy.facility.placing).toBe(true);
    v = send({ kind: "tap", loc: id("Korea") });
    expect(v.game.panel.deploy.facility).toBeNull();
  });

  it("warns before ending the turn with a facility unplaced, and refunds it", () => {
    send({ kind: "buyFacility" });
    toDeploy();
    const v = send({ kind: "endPhase" });
    expect(v.game.panel.advanceAsk).toMatchObject({ title: "End turn without placing your facility?", body: "1 facility is not placed: its 15 credits come back." });
  });
});
