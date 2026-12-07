// tests/unit/admin-me-csrf.test.js — admin.js write path vs. GET /me, which rotates the session's CSRF token on the Worker
// (parked item 39; Fable's review of integ-health3 ada9fa34). Locked (evals-locks/admin-me-csrf-1208.sha256) BEFORE the
// timeout / newest-token change and shown failing on main's admin.js (no fix). call() is loaded from admin.js itself (the
// text between `var when = ...` and the re-auth dialog) with a stubbed fetch; nothing else of the page runs.
//   C1 a write clicked before the /me reply is sent once, only after the reply, with the NEW token
//   C2 /me failing (network error) -> the held write still goes, once
//   C3 /me slow (300 ms) -> the write is held until the reply
//   C4 /me never answering -> the write is held at 1 s but sent by 8 s (no write held forever)
//   C5 two writes and a GET during /me: the GET goes at once, the writes after the reply, in order, with the new token
//   C6 no /me in flight -> a write is sent in the same tick
//   C7 Bearer mode (no CSRF) -> a write is never held by /me
//   C8 two /me calls, the first answering last: the newest token is kept (also through the callers' `me.csrf` assignment)
//   C9 no unhandled promise rejection in any of the above
const { test, mock } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");

const SRC = readFileSync(join(__dirname, "..", "..", "admin.js"), "utf8");
const from = SRC.indexOf("\n", SRC.indexOf("  var when = function")) + 1, to = SRC.indexOf("  /** Password (+ TOTP when on) dialog");
const BODY = SRC.slice(from, to);
const unhandled = [];
process.on("unhandledRejection", e => unhandled.push(String(e && e.message || e)));

function load(mode = "cookie") {
  const state = { mode, token: mode === "bearer" ? "tok" : "", csrf: mode === "cookie" ? "old" : "", me: null };
  const sent = [];
  const fetch = (url, init) => {
    const rec = { path: url.replace("https://api.test/admin/api", ""), method: init.method, csrf: init.headers["X-CSRF-Token"], auth: init.headers.Authorization };
    sent.push(rec);
    return new Promise((res, rej) => {
      rec.reply = (json, status = 200) => res(new Response(JSON.stringify(json), { status, headers: { "Content-Type": "application/json" } }));
      rec.fail = () => rej(new TypeError("network down"));
    });
  };
  const API = { enabled: () => true, url: p => "https://api.test" + p, base: () => "https://api.test" };
  const call = new Function("state", "API", "fetch", "askReauth", "device", "G", BODY + "\nreturn call;")(
    state, API, fetch, () => Promise.resolve(null), { get: () => "" }, (k, t) => t);
  /** what a page caller does with a /me reply (enter(), loaders.security, signIn) */
  const me = () => call("/me").then(j => { if (j.csrf) state.csrf = j.csrf; return j; });
  return { call, me, state, sent };
}
const flush = async () => { for (let i = 0; i < 8; i++) await new Promise(r => setImmediate(r)); };
const POST = { method: "POST", body: { a: 1 } };

test("C0 call() is found in admin.js", () => { assert.ok(BODY.includes("function call(path, o)"), "call() source slice"); });

test("C1 write before the /me reply: sent once, after the reply, with the new token", async () => {
  const P = load(), m = P.me(), w = P.call("/reviewers", POST);
  await flush();
  assert.deepEqual(P.sent.map(s => s.path), ["/me"], "the write waits for /me");
  P.sent[0].reply({ csrf: "new" });
  await flush();
  assert.deepEqual(P.sent.map(s => s.path), ["/me", "/reviewers"]);
  assert.equal(P.sent[1].csrf, "new");
  P.sent[1].reply({ ok: true });
  assert.deepEqual(await w, { ok: true });
  await m;
  assert.equal(P.sent.length, 2, "sent once");
});

test("C2 /me failing: the held write still goes, once", async () => {
  const P = load(), m = P.me().catch(() => "caller handled"), w = P.call("/reviewers", POST);
  await flush();
  assert.equal(P.sent.length, 1);
  P.sent[0].fail();
  await flush();
  assert.deepEqual(P.sent.map(s => s.path), ["/me", "/reviewers"]);
  assert.equal(P.sent[1].csrf, "old");
  P.sent[1].reply({ ok: true });
  await w; assert.equal(await m, "caller handled");
  assert.equal(P.sent.length, 2);
});

test("C3 /me slow (300 ms): the write is held until the reply", async () => {
  const P = load(), m = P.me(), w = P.call("/merit/items/x1", { method: "PUT", body: {} });
  await new Promise(r => setTimeout(r, 300));
  assert.equal(P.sent.length, 1, "still held after 300 ms");
  P.sent[0].reply({ csrf: "slow-new" });
  await flush();
  assert.equal(P.sent[1].csrf, "slow-new");
  P.sent[1].reply({ ok: true });
  await w; await m;
});

test("C4 /me never answering: held at 1 s, sent by 8 s", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const P = load();
    P.me().catch(() => {});
    const w = P.call("/reviewers", POST);
    await flush();
    mock.timers.tick(1000); await flush();
    assert.equal(P.sent.length, 1, "held while /me may still answer");
    mock.timers.tick(7000); await flush();
    assert.deepEqual(P.sent.map(s => s.path), ["/me", "/reviewers"], "not held forever");
    P.sent[1].reply({ ok: true });
    await w;
  } finally { mock.timers.reset(); }
});

test("C5 two writes and a GET during /me: GET at once, writes after the reply in order", async () => {
  const P = load(), m = P.me();
  const w1 = P.call("/reviewers", POST), g = P.call("/reviewers"), w2 = P.call("/reviewers/r1/disable", { method: "POST", body: {} });
  await flush();
  assert.deepEqual(P.sent.map(s => s.method + " " + s.path), ["GET /me", "GET /reviewers"]);
  P.sent[1].reply({ list: [] });
  P.sent[0].reply({ csrf: "n2" });
  await flush();
  assert.deepEqual(P.sent.slice(2).map(s => s.method + " " + s.path + " " + s.csrf), ["POST /reviewers n2", "POST /reviewers/r1/disable n2"]);
  P.sent[2].reply({ ok: 1 }); P.sent[3].reply({ ok: 2 });
  await Promise.all([w1, g, w2, m]);
});

test("C6 no /me in flight: a write is sent in the same tick", async () => {
  const P = load(), w = P.call("/reviewers", POST);
  assert.equal(P.sent.length, 1, "fetch called synchronously");
  assert.equal(P.sent[0].csrf, "old");
  P.sent[0].reply({ ok: true }); await w;
});

test("C7 Bearer mode: a write is never held by /me", async () => {
  const P = load("bearer"), m = P.me(), w = P.call("/reviewers", POST);
  assert.deepEqual(P.sent.map(s => s.path), ["/me", "/reviewers"]);
  assert.equal(P.sent[1].auth, "Bearer tok");
  assert.equal(P.sent[1].csrf, undefined);
  P.sent[1].reply({ ok: true }); P.sent[0].reply({ csrf: null });
  await w; await m;
});

test("C8 two /me calls, the first answering last: the newest token is kept", async () => {
  const P = load(), m1 = P.me(), m2 = P.me();
  await flush();
  P.sent[1].reply({ csrf: "B-newest" });
  await flush();
  P.sent[0].reply({ csrf: "A-older" });
  await m1; await m2; await flush();
  assert.equal(P.state.csrf, "B-newest", "the older reply must not overwrite the newer token");
  const w = P.call("/reviewers", POST);
  await flush();
  assert.equal(P.sent[2].csrf, "B-newest");
  P.sent[2].reply({ ok: true }); await w;
});

test("C9 no unhandled promise rejection", async () => {
  await flush();
  assert.deepEqual(unhandled, []);
});
