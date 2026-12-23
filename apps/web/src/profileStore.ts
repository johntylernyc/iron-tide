// The player's profile on the web: stored in this browser (localStorage). Signed in, each war (with its line for the
// play-style analytics, never its report) is also sent to the account once (syncProfile).
import { POWERS, type GameState, type PowerId } from "@game/engine";
import { addWar, buildWarReportHtml, emptyProfile, makeFinishedWar, pickViewer, type Profile } from "@game/warbook";
import { world } from "./geo";
import { api, getToken } from "./api";

const KEY = "ironTide.profile.v1";

export function loadProfile(): Profile {
  try { const p = JSON.parse(localStorage.getItem(KEY) ?? "null") as Profile | null; if (p && Array.isArray(p.wars)) return p; } catch { /* corrupt: start over */ }
  return emptyProfile();
}
function saveProfile(p: Profile) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); }
  catch { // quota: keep the results but drop the oldest stored reports
    try { localStorage.setItem(KEY, JSON.stringify({ wars: p.wars.map((w, i) => (i < 2 ? w : { ...w, html: undefined })) })); } catch { /* give up quietly */ }
  }
}

/** Record a finished war for the person at the keyboard. Safe to call repeatedly: a war is added once. Returns the profile. */
export function recordFinishedWar(g: GameState, humans: PowerId[], id: string): Profile {
  const cur = loadProfile();
  const viewer = g.winner ? pickViewer(humans) : null;
  if (!viewer || cur.wars.some((w) => w.id === id)) return cur;
  const finishedAt = new Date().toISOString();
  const html = buildWarReportHtml(g, { viewer, powers: humans, geometry: { w: world.w, h: world.h, land: world.land, regions: world.regions as never }, finishedAt });
  const next = addWar(cur, makeFinishedWar(g, viewer, id, finishedAt, html));
  saveProfile(next);
  return next;
}
export const humansOf = (controllers: Record<PowerId, "human" | "bot">) => POWERS.filter((p) => controllers[p] === "human");

const SENT = "ironTide.profileSent.v1";
const sentIds = (): Set<string> => { try { return new Set(JSON.parse(localStorage.getItem(SENT) ?? "[]") as string[]); } catch { return new Set(); } };
/**
 * Signed in: send the wars this browser hasn't sent yet (POST /me/profile/wars; the server ignores repeats, and a war sent
 * before 0.4.4 gets its line now). Called at sign-in and when a war finishes. iOS and Android: the same rule.
 */
export async function syncProfile(post = (wars: unknown[]) => api("POST", "/me/profile/wars", { wars })): Promise<number> {
  if (!getToken()) return 0;
  const sent = sentIds();
  const todo = loadProfile().wars.filter((w) => !sent.has(w.id));
  if (!todo.length) return 0;
  for (let i = 0; i < todo.length; i += 500) await post(todo.slice(i, i + 500).map(({ html: _, ...w }) => w));
  for (const w of todo) sent.add(w.id);
  try { localStorage.setItem(SENT, JSON.stringify([...sent])); } catch { /* sent again next time; harmless */ }
  return todo.length;
}
