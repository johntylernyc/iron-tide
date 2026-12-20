// The games list, friends and the socket-down game poll run on everyWhileVisible: a background tab sends nothing, and
// coming back catches up once if a run was missed.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { everyWhileVisible } from "./visible";

let shown = true;
const listeners: (() => void)[] = [];
beforeEach(() => {
  vi.useFakeTimers();
  shown = true;
  listeners.length = 0;
  vi.stubGlobal("document", {
    get visibilityState() { return shown ? "visible" : "hidden"; },
    addEventListener: (_: string, f: () => void) => listeners.push(f),
    removeEventListener: (_: string, f: () => void) => { const i = listeners.indexOf(f); if (i >= 0) listeners.splice(i, 1); },
  });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
const setShown = (v: boolean) => { shown = v; for (const f of [...listeners]) f(); };

describe("everyWhileVisible", () => {
  it("runs on its interval while the page is visible", () => {
    const fn = vi.fn();
    const stop = everyWhileVisible(fn, 15_000);
    vi.advanceTimersByTime(45_000);
    expect(fn).toHaveBeenCalledTimes(3);
    stop();
    vi.advanceTimersByTime(60_000);
    expect(fn).toHaveBeenCalledTimes(3);
    expect(listeners).toHaveLength(0);
  });
  it("sends nothing from a hidden tab and catches up once on return", () => {
    const fn = vi.fn();
    everyWhileVisible(fn, 15_000);
    setShown(false);
    vi.advanceTimersByTime(10 * 60_000);
    expect(fn).not.toHaveBeenCalled();
    setShown(true);
    expect(fn).toHaveBeenCalledTimes(1);
  });
  it("does not catch up after a quick tab switch", () => {
    const fn = vi.fn();
    everyWhileVisible(fn, 15_000);
    vi.advanceTimersByTime(5_000);
    setShown(false);
    setShown(true);
    expect(fn).not.toHaveBeenCalled();
  });
});
