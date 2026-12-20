// Turn emails are a fallback for push: one goes only when no push reached a device of the player, unless they chose
// "Always"; never when they turned turn emails off. Older apps' notify on/off keeps working.
import { beforeAll, afterAll, describe, expect, it } from "vitest";
import { generateKeyPairSync } from "node:crypto";
process.env.NODE_ENV = "test";
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? "postgres://game:game@localhost:5432/game_test";
process.env.AUTH_RATE_LIMIT_PER_MIN = "1000";
const { privateKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
process.env.APNS_KEY = privateKey.export({ type: "pkcs8", format: "pem" }).toString();
process.env.APNS_KEY_ID = "ABC123DEFG";
process.env.APNS_TEAM_ID = "K2D5T4JT6T";
const { buildApp } = await import("./index");
const { migrate, pool } = await import("./db");
const { setPushSender, pushesSettled } = await import("./push");
const { wantsEmail, warnSoon } = await import("./games");
const { caller, signIn } = await import("./test-helpers");

let app: Awaited<ReturnType<typeof buildApp>>;
let call: ReturnType<typeof caller>;
const sent: { token: string; payload: any }[] = [];
let status = 200;
type S = Awaited<ReturnType<typeof signIn>>;
let ann: S, ben: S;

beforeAll(async () => {
  await migrate();
  await pool.query("truncate users, games, outbox, email_codes, devices cascade");
  app = await buildApp();
  await app.ready();
  call = caller(app);
  setPushSender(async (_env, token, payload) => { sent.push({ token, payload }); return status; });
  ann = await signIn(app, "ann@mail.dev", "Ann");
  ben = await signIn(app, "ben@mail.dev", "Ben");
});
afterAll(async () => { await app.close(); await pool.end(); });

const me = async (s: S) => (await call("GET", "/me", s.accessToken)).body.user;
const patch = (s: S, body: object) => call("PATCH", "/me", s.accessToken, body);

describe("wantsEmail", () => {
  it("emails when no push arrived, always when asked, never when off", () => {
    const seat = (notify: boolean | null, email_when_push: boolean | null, email: string | null = "x@y.z") => ({ email, notify, email_when_push });
    expect(wantsEmail(seat(true, false), 0)).toBe(true);
    expect(wantsEmail(seat(true, false), 1)).toBe(false);
    expect(wantsEmail(seat(true, true), 1)).toBe(true);
    expect(wantsEmail(seat(false, true), 0)).toBe(false);
    expect(wantsEmail(seat(null, null), 0)).toBe(true); // an older row: the default
    expect(wantsEmail(seat(true, true, null), 0)).toBe(false); // no address
  });
});

describe("the setting", () => {
  it("defaults to email only without push, and keeps older apps' notify switch working", async () => {
    expect(await me(ann)).toMatchObject({ notify: true, email_turns: "fallback" });
    expect((await patch(ann, { emailTurns: "always" })).status).toBe(200);
    expect(await me(ann)).toMatchObject({ notify: true, email_turns: "always" });
    // an older app turns it off and on again: back to what it was
    await patch(ann, { notify: false });
    expect(await me(ann)).toMatchObject({ notify: false, email_turns: "never" });
    await patch(ann, { notify: true });
    expect(await me(ann)).toMatchObject({ notify: true, email_turns: "always" });
    await patch(ann, { emailTurns: "never" });
    expect(await me(ann)).toMatchObject({ notify: false, email_turns: "never" });
    await patch(ann, { emailTurns: "fallback" });
    expect(await me(ann)).toMatchObject({ notify: true, email_turns: "fallback" });
    expect((await patch(ann, { emailTurns: "sometimes" })).status).toBe(400);
  });
});

describe("the deadline reminder", () => {
  let gameId = "";
  const remind = async () => {
    await pool.query("update games set warned = false, turn_deadline = now() + interval '1 minute' where id = $1", [gameId]);
    sent.length = 0;
    await pool.query("delete from outbox");
    expect(await warnSoon()).toBeGreaterThanOrEqual(1);
    await pushesSettled();
    const mails = (await pool.query("select to_email, subject from outbox where subject like 'Reminder%'")).rows;
    return { push: sent.filter((s) => s.payload.kind === "reminder"), mail: mails.filter((m) => m.to_email === "ann@mail.dev") };
  };
  beforeAll(async () => {
    const g = (await call("POST", "/lobbies", ann.accessToken, { name: "Reminders", players: 2, hostGroup: 1 })).body; // Ann: Axis, Japan first
    await call("POST", "/lobbies/join", ben.accessToken, { code: g.inviteCode });
    gameId = g.id;
  });
  it("with a working device: a push and no email", async () => {
    await call("POST", "/me/devices", ann.accessToken, { token: "cd".repeat(32) });
    const r = await remind();
    expect(r.push).toHaveLength(1);
    expect(r.push[0]!.payload.aps.alert.title).toBe("Your turn is waiting");
    expect(r.mail).toHaveLength(0);
  });
  it("when Apple turns the push down: the email", async () => {
    status = 410; // the token is dead (and forgotten)
    const r = await remind();
    status = 200;
    expect(r.mail).toHaveLength(1);
  });
  it("with no device: the email", async () => {
    const r = await remind();
    expect(r.push).toHaveLength(0);
    expect(r.mail).toHaveLength(1);
  });
  it("set to Always: both", async () => {
    await call("POST", "/me/devices", ann.accessToken, { token: "ef".repeat(32) });
    await patch(ann, { emailTurns: "always" });
    const r = await remind();
    expect(r.push).toHaveLength(1);
    expect(r.mail).toHaveLength(1);
  });
  it("set to Never: nothing, as before (the reminder was only ever an email)", async () => {
    await patch(ann, { emailTurns: "never" });
    const r = await remind();
    expect(r.push).toHaveLength(0);
    expect(r.mail).toHaveLength(0);
  });
});
