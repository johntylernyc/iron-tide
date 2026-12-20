// Timers that only run while the page is visible: a background tab sends nothing, and coming back catches up at once
// when a run was missed (the same rule as Open games, openPoll.ts).

export const pageVisible = () => typeof document === "undefined" || document.visibilityState !== "hidden";

export interface VisibleTimerOptions { visible?: () => boolean; now?: () => number }

/** Calls `fn` every `ms` while the page is visible. Returns a stop function. */
export function everyWhileVisible(fn: () => void, ms: number, o: VisibleTimerOptions = {}): () => void {
  const visible = o.visible ?? pageVisible;
  const now = o.now ?? Date.now;
  let last = now();
  const run = () => { last = now(); fn(); };
  const t = setInterval(() => { if (visible()) run(); }, ms);
  const onVisible = () => { if (visible() && now() - last >= ms) run(); };
  if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisible);
  return () => {
    clearInterval(t);
    if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisible);
  };
}
