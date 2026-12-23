import Fastify from "fastify";
import { MIN_CLIENT_VERSION, UPDATE_MESSAGE, VERSION_HEADER, versionAtLeast } from "@game/engine";
import { clientAddress } from "./clientaddr";
import cors from "@fastify/cors";
import rateLimit from "@fastify/rate-limit";
import { LOCK, exclusively, migrate, pool } from "./db";
import { backfillOnlineLines } from "./profiles";
import { registerPlayerRoutes } from "./players";
import { endOldMapGames, notifyEnded, passOverdue, pruneActionRequests, registerRoutes, warnGraceEnding, warnSoon } from "./games";
import { registerAccountRoutes } from "./accounts";
import { registerRealtime } from "./realtime";
import { registerSafetyRoutes, retryReportNotifications } from "./safety";
import { retryAppleRevocations } from "./apple";
import { moderationRetentionTick } from "./chat-moderation";
import { safeError } from "./background";
import { logPath } from "./logpath";
import { scheduledBanPurge } from "./moderation";
import { registerLobbyRoutes } from "./lobby";
import { registerAnalyticsRoutes } from "./analytics";
import { registerPushRoutes } from "./push";
import { registerCommunityRoute, registerPrivacyRoute } from "./privacy";
import fastifyStatic from "@fastify/static";
import compress from "@fastify/compress";
import zlib from "node:zlib";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** CORS_ORIGINS: comma-separated list of allowed browser origins. Unset (dev, tests) allows any origin. */
function corsOrigins(): true | string[] {
  const list = (process.env.CORS_ORIGINS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  return list.length ? list : true;
}

/**
 * Which proxies to believe about the client's address (Fastify trustProxy). Only the one we are directly connected to:
 * Railway's edge. The edge appends the address it saw to X-Forwarded-For and keeps whatever the client sent before it,
 * so only the right-most entry is real; trusting every hop (`true`) made req.ip the left-most, client-written entry,
 * and a client could dodge every per-address limit (sign-in included) by sending a new X-Forwarded-For each time.
 * Trusting hop 0 only makes req.ip that right-most entry. Railway publishes no stable address range for its edge, so
 * this trusts the connected peer by position, not by address (Fastify ignores a bare hop count: it fails closed).
 * If Railway ever puts a second proxy that appends to X-Forwarded-For between the edge and us, req.ip would become
 * that proxy's address and every player would share one bucket; see docs/SERVER.md. Staging showed exactly that, so the
 * rate limits now key on Railway's X-Real-IP instead (clientAddress in clientaddr.ts); req.ip is only its fallback.
 */
export const trustRailwayEdge = (_address: string, hop: number) => hop === 0;

/** `logStream` (tests) turns the request log on and sends it there. */
/** Routes that play games: they need an app at least MIN_CLIENT_VERSION (the /api prefix is already stripped). */
const GATED = /^\/(games|lobbies|invites|matchmaking)(\/|\?|$)/;

export async function buildApp(opts: { logStream?: { write(line: string): void } } = {}) {
  const serializers = {
    req: (req: { method: string; url: string }) => ({ method: req.method, url: logPath(req.url) }),
    res: (res: { statusCode: number }) => ({ statusCode: res.statusCode }),
  };
  const app = Fastify({
    // The web app calls the API under /api (same origin as the page); the routes themselves live at the root.
    rewriteUrl: (req) => { const u = req.url ?? "/"; return u === "/api" || u.startsWith("/api/") || u.startsWith("/api?") ? u.slice(4) || "/" : u; },
    // Behind Railway's edge: the client address is the edge's entry in X-Forwarded-For (trustRailwayEdge), used only
    // in memory for rate limits.
    trustProxy: trustRailwayEdge,
    // Never log IPs, user agents, auth headers or query strings: method, path (push tokens and account ids redacted,
    // see logpath.ts) and status only.
    logger: opts.logStream ? { serializers, stream: opts.logStream } : process.env.NODE_ENV === "test" ? false : { serializers },
  });
  await app.register(cors, { origin: corsOrigins() });
  // Online play needs an app as new as the rules (packages/engine/src/version.ts): older apps get 426 with the update
  // message on every game and lobby route. Sign-in, the account (including deleting it), friends, blocks and health
  // stay open, so an old app can still reach its account and see why it can't play.
  app.addHook("onRequest", async (req, reply) => {
    if (req.method === "OPTIONS" || !GATED.test(req.url)) return;
    const v = req.headers[VERSION_HEADER];
    if (!versionAtLeast(Array.isArray(v) ? v[0] : v, MIN_CLIENT_VERSION)) return reply.code(426).send({ error: UPDATE_MESSAGE, minVersion: MIN_CLIENT_VERSION });
  });
  // Game views are large JSON (300 KB late in a war) that compresses about 15x. Brotli at quality 4 is cheap on CPU;
  // small replies are sent as they are. The live socket (/ws) is an upgrade, never a reply, so it is untouched.
  await app.register(compress, {
    global: true, threshold: 1024, encodings: ["br", "gzip"],
    brotliOptions: { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 } },
  });
  await app.register(rateLimit, {
    global: true,
    max: Number(process.env.RATE_LIMIT_PER_MIN ?? 300),
    timeWindow: "1 minute",
    allowList: (req) => req.url === "/health" || req.url === "/privacy" || req.url === "/community" || (!!webDir && isWebFile(req.url)),
    // The client address (Railway's X-Real-IP; see clientaddr.ts). Kept in memory only, never logged or stored.
    keyGenerator: clientAddress,
  });
  app.get("/health", async (_req, reply) => {
    try { await pool.query("select 1"); return { ok: true }; }
    catch { return reply.code(503).send({ ok: false }); }
  });
  registerRoutes(app);
  registerAccountRoutes(app);
  registerPlayerRoutes(app);
  registerSafetyRoutes(app);
  registerLobbyRoutes(app);
  registerAnalyticsRoutes(app);
  registerPushRoutes(app);
  registerPrivacyRoute(app);
  registerCommunityRoute(app);
  await registerRealtime(app);
  // The web app itself (apps/web/dist), when this server is built with it (the Docker image is).
  if (webDir) await app.register(fastifyStatic, { root: webDir, wildcard: false, index: ["index.html"], maxAge: "1h", preCompressed: true, setHeaders: webCacheHeaders });
  return app;
}

/**
 * Vite's /assets files have a content hash in their name, so a browser may keep them for good; index.html is checked on
 * every load so a new release is picked up. Everything else (models, textures) keeps the one-hour default.
 */
export function webCacheHeaders(reply: { header(name: string, value: string): unknown }, filePath: string) {
  const rel = filePath.split(path.sep).join("/");
  if (/\/assets\/[^/]+$/.test(rel)) reply.header("cache-control", "public, max-age=31536000, immutable");
  else if (rel.endsWith("/index.html")) reply.header("cache-control", "no-cache");
}

/** Where the built web app is, if this server serves it: WEB_DIR, or ./web beside the bundle. */
const webDir = (() => {
  const dir = process.env.WEB_DIR ?? path.join(path.dirname(fileURLToPath(import.meta.url)), "web");
  return process.env.NODE_ENV !== "test" && fs.existsSync(path.join(dir, "index.html")) ? dir : null;
})();
const isWebFile = (url: string) => url === "/" || url.startsWith("/?") || /^\/(assets|battle2d|pieces|tex|glyphs|env|models)\//.test(url) || /^\/[\w.-]+\.(html|ico|png|svg|webmanifest|txt)$/.test(url);

async function main() {
  const cmd = process.argv[2];
  if (cmd === "migrate") {
    const n = await migrate(console.log);
    console.log(n ? `applied ${n} migration(s)` : "schema up to date");
    await pool.end();
    return;
  }
  if (cmd === "backfill-lines") {
    // Operator command: war lines for every finished online war on a profile (also done once at boot). --dry-run counts.
    await migrate(console.log);
    const { backfillOnlineLines } = await import("./profiles");
    const r = await backfillOnlineLines(pool, process.argv.includes("--dry-run"));
    console.log(`${process.argv.includes("--dry-run") ? "would add" : "added"} ${r.lines} line(s) for ${r.wars} war(s)`);
    await pool.end();
    return;
  }
  if (cmd === "moderation") {
    // Operator commands (railway run / railway ssh only: there are no HTTP routes for moderation).
    const { runModeration } = await import("./moderation");
    const code = await runModeration(process.argv.slice(3));
    await pool.end();
    process.exit(code);
  }
  await migrate(console.log);
  // Once, at boot: a game an older server started on the old map during the deploy ends as migration 21's did.
  const ended = await endOldMapGames().catch((e) => { console.error(`old-map check failed: ${safeError(e)}`); return []; });
  if (ended.length) console.log(`ended ${ended.length} game(s) still on the old map`);
  const app = await buildApp();
  // Every instance ticks, but only the one holding the advisory lock does the work.
  let lastPrune = 0, linesFilled = false;
  const tick = async () => {
    try {
      await exclusively(LOCK.timers, async () => {
        await passOverdue(); await warnSoon(); await warnGraceEnding();
        // The push owed to the players of a game that ended without a result (migration 21: the 0.4.2 update).
        await notifyEnded().catch((e) => app.log.error(`ended notice failed: ${safeError(e)}`));
        // Retries with backoff: moderator emails about chat reports, Sign in with Apple revocations still owed.
        await retryReportNotifications().catch((e) => app.log.error(`report notify retry failed: ${safeError(e)}`));
        await retryAppleRevocations().catch((e) => app.log.error(`apple revoke retry failed: ${safeError(e)}`));
        // With BAN_RETENTION_PURGE=1 (set on Railway): deletes bans that ended more than BAN_RETENTION_DAYS (90) ago.
        await scheduledBanPurge().catch((e) => app.log.error(`ban purge failed: ${safeError(e)}`));
        await pool.query("delete from used_id_tokens where expires_at < now()").catch(() => {});
        // With MODERATION_PURGE=on (set on Railway): drops hidden chat messages' originals after MODERATION_RETENTION_DAYS (90).
        await moderationRetentionTick().catch((e) => app.log.error(`moderation purge failed: ${safeError(e)}`));
        // Hourly: request ids kept for retries (a retry comes within minutes) go after two days.
        if (Date.now() - lastPrune > 3600_000) {
          lastPrune = Date.now();
          await pruneActionRequests().catch((e) => app.log.error(`request id prune failed: ${safeError(e)}`));
        }
        // Once per boot: war lines for finished online wars that have none (0.4.4, #261). Idempotent.
        if (!linesFilled) {
          linesFilled = true;
          const r = await backfillOnlineLines().catch((e) => { app.log.error(`war line backfill failed: ${safeError(e)}`); return null; });
          if (r?.lines) app.log.info(`war lines: added ${r.lines} for ${r.wars} war(s)`);
        }
      });
    }
    catch (e) { app.log.error(e); }
  };
  const timer = setInterval(tick, 15_000);
  const port = Number(process.env.PORT ?? 3001);
  await app.listen({ port, host: "0.0.0.0" });
  const stop = async () => { clearInterval(timer); await app.close(); await pool.end(); process.exit(0); };
  process.on("SIGTERM", stop);
  process.on("SIGINT", stop);
}

if (process.env.NODE_ENV !== "test") {
  main().catch((err) => { console.error(err); process.exit(1); });
}
