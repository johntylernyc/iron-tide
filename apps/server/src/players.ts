// The profile's play-style analytics (#261): the player's war lines rolled up for every scope and source, percentiles
// against every qualified player's online wars, and another player's profile for anyone they share a game with or are
// friends with (John, 2026-12-21: profiles can be viewed by other signed-in players; never across a block).
import type { FastifyInstance, FastifyRequest } from "fastify";
import { buildPopulation, profileAnalytics, summarize, type Baseline, type Population, type ProfileAnalytics, type StatLine } from "@game/warbook";
import { pool } from "./db";
import { AuthError, sessionFromRequest } from "./auth";
import { eitherBlocked } from "./safety";
import { REF_OR_ID, resolveRef } from "./refs";
import { shownHandle, shownName } from "./names";
import { loadLines } from "./profiles";
import { reliabilityOf } from "./accounts";

/** How long a population snapshot is used before it is built again from every online line. */
export const POPULATION_MAX_AGE_MS = 3600_000;
type Snapshot = { at: number; population: Population; baseline: Baseline };
let snapshot: Snapshot | null = null;
let building: Promise<Snapshot> | null = null;

/** Every player's online lines, grouped: the percentiles' population and Income+'s baseline. Built at most hourly. */
export async function population(now = Date.now()): Promise<Snapshot> {
  if (snapshot && now - snapshot.at < POPULATION_MAX_AGE_MS) return snapshot;
  building ??= (async () => {
    const { rows } = await pool.query("select user_id, line from war_lines where source = 'online' order by user_id");
    const byPlayer = new Map<string, StatLine[]>();
    for (const r of rows) byPlayer.set(r.user_id, [...(byPlayer.get(r.user_id) ?? []), r.line as StatLine]);
    const built: Snapshot = { at: Date.now(), ...buildPopulation([...byPlayer.values()]) };
    snapshot = built;
    return built;
  })().finally(() => { building = null; });
  return building;
}
/** Tests: the next call builds the snapshot again. */
export const resetPopulation = () => { snapshot = null; };

/** A player's analytics. Others see online wars only: device wars are the player's own word. */
export async function analyticsOf(userId: string, own: boolean): Promise<ProfileAnalytics> {
  const lines = (await loadLines(userId)).filter((l) => own || l.source === "online");
  const { population: pop, baseline } = await population();
  const out = profileAnalytics(lines, pop, baseline);
  return own ? out : { online: out.online, all: {} };
}

export function registerPlayerRoutes(app: FastifyInstance) {
  /**
   * Another player's profile: their record, reliability rates and online play-style analytics. `id` is the reference
   * the viewer has for them (a game's seats, the friends list: refs.ts), so it resolves only among players the viewer
   * shares a game with or is friends with. Blocked either way, or anyone else: 404.
   */
  app.get("/players/:id/profile", { config: { rateLimit: { max: Number(process.env.PROFILE_RATE_LIMIT_PER_MIN ?? 60), timeWindow: "1 minute" } } },
    async (req: FastifyRequest<{ Params: { id: string } }>, reply) => {
      const s = await sessionFromRequest(req);
      if (!s) throw new AuthError(401, "Sign in first");
      const me = s.user.id, ref = req.params.id;
      if (!REF_OR_ID.test(ref)) return reply.code(404).send({ error: "No such player" });
      const { rows } = await pool.query(
        `select distinct o.user_id as id from seats m join seats o on o.game_id = m.game_id
          where m.user_id = $1 and o.user_id is not null and o.user_id <> $1
         union select case when f.a = $1 then f.b else f.a end from friendships f where (f.a = $1 or f.b = $1) and f.status = 'accepted'`, [me]);
      const id = resolveRef(me, ref, rows.map((r) => r.id as string));
      if (!id || id === me || (await eitherBlocked(me, id))) return reply.code(404).send({ error: "No such player" });
      const { rows: [u] } = await pool.query("select id, name, shown_name, handle, shown_handle, avatar from users where id = $1", [id]);
      if (!u) return reply.code(404).send({ error: "No such player" });
      const { rows: wars } = await pool.query("select power, team, result from profile_wars where user_id = $1 and source = 'online'", [id]);
      return {
        player: { name: shownName(u), handle: shownHandle(u), avatar: u.avatar },
        summary: summarize({ wars: wars.map((w) => ({ ...w, id: "", finishedAt: "", rounds: 0, winner: "", reason: "" })) }),
        reliability: await reliabilityOf(id),
        analytics: await analyticsOf(id, false),
      };
    });
}
