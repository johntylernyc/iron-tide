// Signed in, each war on this browser goes to the account once, with its line for the play-style analytics (#261).
import { beforeEach, describe, expect, it } from "vitest";
import { botTurn, newGame } from "@game/engine";

const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
const { recordFinishedWar, syncProfile } = await import("./profileStore");

function finished(seed: number) {
  let s = newGame(seed);
  for (let i = 0; i < 400 && !s.winner; i++) s = botTurn(s);
  return s;
}

const g7 = finished(7), g3 = finished(3);

describe("syncProfile", () => {
  beforeEach(() => store.clear());
  it("sends nothing signed out, then each war once, with its line and without its report", async () => {
    const sent: any[][] = [];
    const post = async (wars: unknown[]) => { sent.push(wars as any[]); };
    recordFinishedWar(g7, ["G"], "w1");
    expect(await syncProfile(post)).toBe(0);
    store.set("ironTide.token", "token");
    expect(await syncProfile(post)).toBe(1);
    expect(sent[0]![0]).toMatchObject({ id: "w1", power: "G", line: { power: "G", v: 1 } });
    expect(sent[0]![0].html).toBeUndefined();
    expect(await syncProfile(post)).toBe(0);
    recordFinishedWar(g3, ["J"], "w2");
    expect(await syncProfile(post)).toBe(1);
    expect(sent[1]!.map((w) => w.id)).toEqual(["w2"]);
  });
  it("keeps a war to send again when the upload fails", async () => {
    store.set("ironTide.token", "token");
    recordFinishedWar(g7, ["G"], "w1");
    await expect(syncProfile(async () => { throw new Error("offline"); })).rejects.toThrow();
    expect(await syncProfile(async () => {})).toBe(1);
  });
});
