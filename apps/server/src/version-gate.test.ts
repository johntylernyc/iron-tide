// Online play needs an app as new as the rules (#226): game and lobby routes answer 426 with the update message to an
// app that sends an older version, or none (every app before 0.3.3). Sign-in, the account and health stay open.
import { beforeAll, afterAll, describe, expect, it } from "vitest";
import { MIN_CLIENT_VERSION, UPDATE_MESSAGE, VERSION_HEADER, versionAtLeast } from "@game/engine";
process.env.NODE_ENV = "test";
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? "postgres://game:game@localhost:5432/game_test";
process.env.AUTH_RATE_LIMIT_PER_MIN = "1000";
const { buildApp } = await import("./index");
const { migrate, pool } = await import("./db");
const { signIn } = await import("./test-helpers");

let app: Awaited<ReturnType<typeof buildApp>>;
let token: string;
beforeAll(async () => {
  await migrate();
  app = await buildApp();
  await app.ready();
  token = (await signIn(app, "gate@version.dev", "Gate")).accessToken;
});
afterAll(async () => { await app.close(); await pool.end(); });

const get = (url: string, version?: string) =>
  app.inject({ method: "GET", url, headers: { authorization: `Bearer ${token}`, ...(version ? { [VERSION_HEADER]: version } : {}) } });

describe("client version gate", () => {
  it("refuses game and lobby routes to an app with no version or an older one", async () => {
    for (const url of ["/games", "/api/games", "/lobbies/open", "/games/00000000-0000-0000-0000-000000000000"]) {
      for (const v of [undefined, "0.4.8", "0.4.7", "0.4.6", "0.4.5", "0.4.4", "0.4.1", "0.3.2", "0.2.9", "junk"]) {
        const r = await get(url, v);
        expect(r.statusCode, `${url} ${v}`).toBe(426);
        expect(r.json()).toEqual({ error: UPDATE_MESSAGE, minVersion: MIN_CLIENT_VERSION });
      }
    }
  });
  it("lets a current app through", async () => {
    expect((await get("/games", MIN_CLIENT_VERSION)).statusCode).toBe(200);
    expect((await get("/games", "0.4.10")).statusCode).toBe(200);
    expect((await get("/games", "1.0")).statusCode).toBe(200);
  });
  it("leaves the account, health and sign-in open to old apps", async () => {
    expect((await get("/me")).statusCode).toBe(200);
    expect((await get("/health")).statusCode).toBe(200);
  });
  it("compares versions by number", () => {
    expect(versionAtLeast("0.3.3", "0.3.3")).toBe(true);
    expect(versionAtLeast("0.3.10", "0.3.3")).toBe(true);
    expect(versionAtLeast("1.0", "0.3.3")).toBe(true);
    expect(versionAtLeast("0.3.2", "0.3.3")).toBe(false);
    expect(versionAtLeast("", "0.3.3")).toBe(false);
    expect(versionAtLeast(undefined, "0.3.3")).toBe(false);
  });
});
