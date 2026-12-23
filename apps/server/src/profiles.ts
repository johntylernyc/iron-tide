// War lines (#261): one per player, war and power, the counts behind the profile's play-style analytics
// (packages/warbook statline.ts). Online wars are added as they finish (accounts.ts recordOnlineWar) and backfilled from
// every finished game's state (scripts/backfill-war-lines.ts); device wars come with their line from the apps.
import type pg from "pg";
import type { GameState, PowerId } from "@game/engine";
import { statLine, type SourcedLine, type StatLine } from "@game/warbook";
import { pool } from "./db";

type Db = pg.Pool | pg.PoolClient;

export async function insertLine(db: Db, userId: string, warId: string, line: StatLine, source: "online" | "device", finishedAt: string) {
  await db.query(
    `insert into war_lines (user_id, war_id, power, source, finished_at, line) values ($1, $2, $3, $4, $5, $6)
     on conflict (user_id, war_id, power) do nothing`, [userId, warId, line.power, source, finishedAt, JSON.stringify(line)]);
}

/** A finished online game's lines, one for every power each player still seated holds. */
export async function recordOnlineLines(db: Db, gameId: string, state: GameState, seats: { power: PowerId; kind: string; user_id: string | null }[], finishedAt: string) {
  for (const s of seats) if (s.kind === "human" && s.user_id) await insertLine(db, s.user_id, `online:${gameId}`, statLine(state, s.power), "online", finishedAt);
}

export async function loadLines(userId: string): Promise<SourcedLine[]> {
  const { rows } = await pool.query("select line, source from war_lines where user_id = $1 order by finished_at", [userId]);
  return rows.map((r) => ({ line: r.line as StatLine, source: r.source }));
}

/**
 * Every finished online war already on a profile (profile_wars, written for the players seated at the end) gets its
 * lines: one for each power the player still holds in it, or the power their profile names once they have left the
 * finished game. Games that ended without a result have no profile_wars row, so they count for nobody. Idempotent.
 */
export async function backfillOnlineLines(db: Db = pool, dryRun = false): Promise<{ wars: number; lines: number }> {
  const { rows } = await db.query(
    `select p.user_id, p.war_id, p.power, p.finished_at, g.id as game_id, g.state from profile_wars p
       join games g on 'online:' || g.id::text = p.war_id
      where p.source = 'online' and g.status = 'finished' and g.state is not null
        and not exists (select 1 from war_lines w where w.user_id = p.user_id and w.war_id = p.war_id)`);
  let lines = 0;
  for (const r of rows) {
    const { rows: held } = await db.query("select power from seats where game_id = $1 and user_id = $2", [r.game_id, r.user_id]);
    const powers: PowerId[] = held.length ? held.map((s) => s.power) : [r.power];
    lines += powers.length;
    if (dryRun) continue;
    for (const p of powers) await insertLine(db, r.user_id, r.war_id, statLine(r.state as GameState, p), "online", (r.finished_at as Date).toISOString());
  }
  return { wars: rows.length, lines };
}
