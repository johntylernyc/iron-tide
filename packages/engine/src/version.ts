// The app version the clients send with online requests (X-Iron-Tide-Version), and the oldest one the server still
// plays games with. Raise MIN_CLIENT_VERSION when a release changes the rules so older apps can't play along: 0.3.3
// moved buying and placing facilities apart (#226), and @johntylernyc chose no backward compatibility (2026-12-20); 0.4.2
// changed the map (Scandinavia split) and the rules (#270), so older apps can't play online any more; 0.4.5 changed the
// starting setup and added attacks in a shared sea zone (#278); 0.4.6 changed the rules (transport pickups in attack
// moves, R046-01; one loss order per attack, #299); 0.4.8 changed the starting setup (#306), and 0.4.9
// changed it again (India +1 tank, Siberia -1 infantry), so older apps would set up a different game.
// iOS sends its bundle version (MARKETING_VERSION in apps/ios/project.yml), which the release's version commit sets.

export const APP_VERSION = "0.4.9";
export const MIN_CLIENT_VERSION = "0.4.9";
export const VERSION_HEADER = "x-iron-tide-version";
export const UPDATE_MESSAGE = "Update Iron Tide to keep playing online games.";

/** True when `v` (like "0.3.10") is at least `min`. Anything that isn't a version is not. */
export function versionAtLeast(v: string | null | undefined, min: string): boolean {
  const parse = (x: string) => (/^\d+(\.\d+){0,2}$/.test(x) ? x.split(".").map(Number) : null);
  const a = v ? parse(v.trim()) : null, b = parse(min);
  if (!a || !b) return false;
  for (let i = 0; i < 3; i++) { const d = (a[i] ?? 0) - (b[i] ?? 0); if (d) return d > 0; }
  return true;
}
