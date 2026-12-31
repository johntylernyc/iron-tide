// How often the Axis gets to ten victory points, and how often the Allies take them back below it in time.
import type { DatabaseSync } from "node:sqlite";

export const THREAT_VP = 10;
const SEATS = "JBGAR"; // seat order within a round
const ALLIES = "BAR";
interface Seat { round: number; power: string; axis_vp: number }
export interface GameThreat { first: number | null; crossings: number; denials: number; deniedInRound: number }

/**
 * One game's seats in play order. A crossing is a seat ending at ten or more when the seat before ended below (the game
 * starts from 0); a denial is an Allied seat ending below ten when the seat before ended at ten or more. A crossing is
 * denied before the round check when an Allied seat later in the same round is such a denial.
 */
export function threatOf(seats: Seat[]): GameThreat {
  const out: GameThreat = { first: null, crossings: 0, denials: 0, deniedInRound: 0 };
  let prior = 0, open: number | null = null; // the round of a crossing not yet taken back
  for (const s of seats) {
    if (s.axis_vp >= THREAT_VP) {
      out.first ??= s.round;
      if (prior < THREAT_VP) { out.crossings++; open = s.round; }
    } else if (prior >= THREAT_VP) {
      if (ALLIES.includes(s.power)) { out.denials++; if (open === s.round) out.deniedInRound++; }
      open = null;
    }
    prior = s.axis_vp;
  }
  return out;
}

export function threats(db: DatabaseSync, runId: number): string {
  const run = db.prepare("SELECT * FROM runs WHERE id = ?").get(runId) as Record<string, any> | undefined;
  if (!run) throw new Error("no run " + runId);
  const games = db.prepare("SELECT seed, winner FROM games WHERE run_id = ? AND error IS NULL").all(runId) as { seed: number; winner: string }[];
  const bySeed = new Map<number, Seat[]>(games.map((g) => [g.seed, []]));
  const rows = db.prepare(`SELECT seed, round, power, axis_vp FROM turns WHERE run_id = ? ORDER BY seed, round, instr('${SEATS}', power)`).all(runId) as unknown as (Seat & { seed: number })[];
  for (const r of rows) bySeed.get(r.seed)?.push(r);
  const all = games.map((g) => ({ ...threatOf(bySeed.get(g.seed)!), winner: g.winner }));
  const n = all.length, sum = (f: (t: (typeof all)[number]) => number) => all.reduce((k, t) => k + f(t), 0);
  const firsts = all.flatMap((t) => t.first ?? []).sort((a, b) => a - b), m = firsts.length;
  const median = m ? (firsts[(m - 1) >> 1]! + firsts[m >> 1]!) / 2 : null;
  const crossings = sum((t) => t.crossings), denials = sum((t) => t.denials), denied = sum((t) => t.deniedInRound);
  const of = (k: number, d: number) => `${d ? ((100 * k) / d).toFixed(1) : "-"}% (${k} of ${d})`;
  const per = (k: number) => (n ? (k / n).toFixed(3) : "-");
  return [
    `Run ${runId}: ${run.label} · ${n} games without errors · bots ${run.bots}`,
    ...(run.from_save ? ["  note: a continuation. Seats before the save are not seen, so a game already at ten points counts as a crossing at its first seat."] : []),
    `  Axis at ${THREAT_VP}+ points at any seat's end   ${of(m, n)} of games`,
    `  median round it first happens        ${median ?? "-"} (games where it happens)`,
    `  crossings per game                   ${per(crossings)} (${crossings})`,
    `  Allied denials per game              ${per(denials)} (${denials})`,
    `  crossings denied before round check  ${of(denied, crossings)}`,
    `  games reaching ${THREAT_VP}+ the Axis won       ${of(all.filter((t) => t.first !== null && t.winner === "Axis").length, m)}`,
  ].join("\n");
}
