// node --test scripts/
import { test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "firebase-distribute.py");
const PROJECT_NUMBER = "220934040701";
const APP_ID = `1:${PROJECT_NUMBER}:android:7a34b5948e3b819318d514`;
const APP_RES = `projects/${PROJECT_NUMBER}/apps/${APP_ID}`;

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

function sendJson(res, status, payload, extraHeaders = {}) {
  const body = payload === null ? Buffer.alloc(0) : Buffer.from(JSON.stringify(payload));
  const headers = { ...extraHeaders };
  if (payload !== null) {
    headers["Content-Type"] = "application/json";
    headers["Content-Length"] = String(body.length);
  }
  res.writeHead(status, headers);
  res.end(body);
}

async function withMockServer(handler, fn) {
  const server = http.createServer(handler);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    return await fn(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

function runScript(env) {
  return new Promise((resolve, reject) => {
    const child = spawn("python3", [SCRIPT], {
      env: { ...process.env, ...env },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (d) => { stdout += d.toString("utf8"); });
    child.stderr.on("data", (d) => { stderr += d.toString("utf8"); });
    child.on("error", reject);
    child.on("close", (code) => resolve({ code, stdout, stderr }));
  });
}

async function withFixtures(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "firebase-distribute-test-"));
  const apkPath = path.join(dir, "app-release.apk");
  const gsPath = path.join(dir, "google-services.json");
  fs.writeFileSync(apkPath, Buffer.from("fake-apk-bytes"));
  fs.writeFileSync(
    gsPath,
    JSON.stringify({
      client: [
        {
          client_info: {
            mobilesdk_app_id: APP_ID,
            android_client_info: { package_name: "com.johntyler.irontide" },
          },
        },
      ],
    }),
  );
  try {
    return await fn({
      ACCESS_TOKEN: "ya29.test_token_123",
      FIREBASE_PROJECT_NUMBER: PROJECT_NUMBER,
      GOOGLE_SERVICES_JSON: gsPath,
      APK_PATH: apkPath,
      UPLOAD_FILENAME: "iron-tide-0.4.3.apk",
      TESTER_GROUPS: "testers,qa",
      RELEASE_NOTES: "Tester build notes",
      POLL_INTERVAL_SECONDS: "0.01",
    });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

test("uploads APK, polls until done, updates release notes, and distributes", async () => {
  await withFixtures(async (baseEnv) => {
    const calls = [];
    let polls = 0;

    await withMockServer(async (req, res) => {
      const body = await readBody(req);
      calls.push({ method: req.method, url: req.url, auth: req.headers.authorization, body });

      if (req.method === "POST" && req.url === `/upload/v1/${APP_RES}/releases:upload`) {
        assert.equal(req.headers["x-goog-upload-protocol"], "raw");
        assert.equal(req.headers["x-goog-upload-file-name"], "iron-tide-0.4.3.apk");
        assert.equal(body.toString("utf8"), "fake-apk-bytes");
        return sendJson(res, 200, { name: `${APP_RES}/releases/rel99/operations/op123` });
      }
      if (req.method === "GET" && req.url === `/v1/${APP_RES}/releases/rel99/operations/op123`) {
        polls += 1;
        if (polls === 1) {
          return sendJson(res, 200, { name: `${APP_RES}/releases/rel99/operations/op123`, done: false });
        }
        return sendJson(res, 200, {
          name: `${APP_RES}/releases/rel99/operations/op123`,
          done: true,
          response: {
            result: "RELEASE_CREATED",
            release: {
              name: `${APP_RES}/releases/rel99`,
              firebaseConsoleUri: "https://console.firebase.google.com/project/iron-tide-518212/appdistribution",
            },
          },
        });
      }
      if (req.method === "PATCH" && req.url === `/v1/${APP_RES}/releases/rel99?updateMask=releaseNotes.text`) {
        assert.deepEqual(JSON.parse(body.toString("utf8")), { releaseNotes: { text: "Tester build notes" } });
        return sendJson(res, 200, { name: `${APP_RES}/releases/rel99` });
      }
      if (req.method === "POST" && req.url === `/v1/${APP_RES}/releases/rel99:distribute`) {
        assert.deepEqual(JSON.parse(body.toString("utf8")), { groupAliases: ["testers", "qa"] });
        return sendJson(res, 200, {});
      }
      sendJson(res, 404, { error: `unexpected ${req.method} ${req.url}` });
    }, async (baseUrl) => {
      const result = await runScript({ ...baseEnv, FIREBASE_API_BASE: baseUrl });
      assert.equal(result.code, 0, result.stderr);
      assert.deepEqual(
        calls.map((c) => c.method),
        ["POST", "GET", "GET", "PATCH", "POST"],
      );
      for (const c of calls) {
        assert.equal(c.auth, "Bearer ya29.test_token_123");
      }
      assert.match(result.stdout, /Release ready \(RELEASE_CREATED\)/);
      assert.match(result.stdout, /Updated release notes\./);
      assert.match(result.stdout, /Distributed to tester groups: testers, qa/);
    });
  });
});

test("recovers from transient 5xx responses while polling", async () => {
  await withFixtures(async (baseEnv) => {
    let polls = 0;

    await withMockServer(async (req, res) => {
      await readBody(req);
      if (req.method === "POST" && req.url === `/upload/v1/${APP_RES}/releases:upload`) {
        return sendJson(res, 200, { name: `${APP_RES}/releases/-/operations/op456` });
      }
      if (req.method === "GET" && req.url === `/v1/${APP_RES}/releases/-/operations/op456`) {
        polls += 1;
        if (polls <= 2) {
          return sendJson(res, 503, { error: { message: "backend unavailable" } });
        }
        return sendJson(res, 200, {
          name: `${APP_RES}/releases/-/operations/op456`,
          done: true,
          response: {
            result: "RELEASE_UNMODIFIED",
            release: { name: `${APP_RES}/releases/rel456` },
          },
        });
      }
      if (req.method === "POST" && req.url === `/v1/${APP_RES}/releases/rel456:distribute`) {
        return sendJson(res, 200, {});
      }
      sendJson(res, 404, { error: `unexpected ${req.method} ${req.url}` });
    }, async (baseUrl) => {
      const result = await runScript({
        ...baseEnv,
        RELEASE_NOTES: "",
        TESTER_GROUPS: "testers",
        FIREBASE_API_BASE: baseUrl,
      });
      assert.equal(result.code, 0, result.stderr);
      assert.equal(polls, 3);
      assert.match(result.stderr, /Transient poll error \(1\/3\)/);
      assert.match(result.stderr, /Transient poll error \(2\/3\)/);
      assert.match(result.stdout, /RELEASE_UNMODIFIED/);
    });
  });
});

test("fails after three consecutive 5xx responses while polling", async () => {
  await withFixtures(async (baseEnv) => {
    let polls = 0;

    await withMockServer(async (req, res) => {
      await readBody(req);
      if (req.method === "POST" && req.url === `/upload/v1/${APP_RES}/releases:upload`) {
        return sendJson(res, 200, { name: `${APP_RES}/releases/-/operations/op500` });
      }
      if (req.method === "GET" && req.url === `/v1/${APP_RES}/releases/-/operations/op500`) {
        polls += 1;
        return sendJson(res, 503, { error: { message: "still down" } });
      }
      sendJson(res, 404, { error: `unexpected ${req.method} ${req.url}` });
    }, async (baseUrl) => {
      const result = await runScript({ ...baseEnv, FIREBASE_API_BASE: baseUrl });
      assert.notEqual(result.code, 0);
      assert.equal(polls, 3);
      assert.match(result.stderr, /failed with HTTP 503/);
    });
  });
});

test("refuses an app ID from another project", async () => {
  await withFixtures(async (baseEnv) => {
    const result = await runScript({
      ...baseEnv,
      GOOGLE_SERVICES_JSON: "",
      FIREBASE_APP_ID: "1:999999999999:android:deadbeef",
    });
    assert.notEqual(result.code, 0);
    assert.match(result.stderr, /FIREBASE_APP_ID/);
  });
});

test("refuses a non-loopback FIREBASE_API_BASE", async () => {
  await withFixtures(async (baseEnv) => {
    const result = await runScript({
      ...baseEnv,
      FIREBASE_API_BASE: "https://evil.example",
    });
    assert.notEqual(result.code, 0);
    assert.match(result.stderr, /untrusted FIREBASE_API_BASE/);
  });
});

test("refuses HTTP redirects", async () => {
  await withFixtures(async (baseEnv) => {
    await withMockServer(async (req, res) => {
      await readBody(req);
      sendJson(res, 302, null, { Location: "https://evil.example/steal" });
    }, async (baseUrl) => {
      const result = await runScript({ ...baseEnv, FIREBASE_API_BASE: baseUrl });
      assert.notEqual(result.code, 0);
      assert.match(result.stderr, /Unexpected redirect/);
    });
  });
});
