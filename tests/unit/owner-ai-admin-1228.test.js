"use strict";
// tests/unit/owner-ai-admin-1228.test.js — FIXED TEST SET, lane H8 (owner entry 227 + addendum): an OWNER ADMIN BACK-OFFICE for AI providers
// (many providers, a fallback chain per feature, caps, circuit breaker, encrypted keys, dashboard), built on a branch only. Everything is OFF
// until the owner sets the master key secret and saves a provider + chain himself. NO real AI call or network call anywhere: a trap on
// globalThis.fetch fails any real call; every provider is a fake. Written and locked (evals-locks/owner-ai-admin-1228.sha256) BEFORE the code.
// Every key below is SYNTHETIC (built at run time from pieces; not shaped like any real provider key). No testset / crisis-set was opened.
//   A  adapters + provider catalogue (10 types incl. xAI and Custom / Local AI; per-provider country notice TH / EN / ZH)
//   B  SSRF + custom endpoint rules (HTTPS only, private / loopback / link-local / metadata hosts blocked, header rules)
//   C  auth: every admin route needs the existing owner session (missing / wrong token = 401, reviewer = denied, CSRF, re-auth for secrets)
//   D  keys: AES-GCM envelope under the master key, random IV per record, never returned (last 4 only), fail closed without the master key
//   E  chain: order, fallback on failure / timeout / malformed output / over cap, per-provider and global caps, nothing runs at cap 0
//   F  circuit breaker open / half-open with a fake clock
//   G  cost meter maths + dashboard (requests, failures, fallbacks, cost, crisis count as a number only)
//   H  the /v1/ai/hoochat_classify route runs the chain (stub stays the default; injected provider wins; output stays the 4 fields)
//   I  test button (fixed sample only, rate limited) and privacy (no text / key in any log line)
//   J  admin page admin/ai.html (noindex, not linked, no external scripts, Thai + English labels, works without network)
//   K  PDPA texts (customer notice "AI service providers abroad", per-provider notice) marked FOR LAWYER
//   L  hygiene: migration + health probe, provider names only under adapters/, no secret / phone-shaped digits in the new files
const test = require("node:test");
// one frozen clock for the TOTP generator and the Worker (tests/unit/totp-clock.js); Date only (setTimeout stays real)
require("./totp-clock.js").freeze();
const assert = require("node:assert/strict");
const vm = require("node:vm");
const { join } = require("node:path");
const { readFileSync, existsSync, readdirSync } = require("node:fs");
const { createEnv, req } = require("./backend-d1-shim.js");

const ROOT = join(__dirname, "..", "..");
const B = "../../backend/src/";
const read = rel => readFileSync(join(ROOT, rel), "utf8");
const CANARY = "CANARY-ข้อความลับ-7741";
const PW = "correct horse battery staple";
const TOKEN = "bootstrap-" + "t".repeat(40);
const KEK = Buffer.alloc(32, 9).toString("base64");
const KEK2 = Buffer.alloc(32, 5).toString("base64");
const keyOf = id => "fake-" + id + "-" + "Q7".repeat(14);
const ORIGIN = "https://site.example";

const realFetch = globalThis.fetch;
const netCalls = [];
globalThis.fetch = async (...a) => { netCalls.push(String((a[0] && a[0].url) || a[0])); throw new Error("real network call in a test"); };
test.after(() => { globalThis.fetch = realFetch; });

const mod = f => import(B + f);
const GOOD = { intent: "love.ex_return", crisis: false, distress: false, confidence: 0.9 };
const CRISIS = { intent: "none", crisis: true, distress: true, confidence: 0.95 };
const okAd = (json, usage, spy) => ({
  id: "fake",
  call: async (r, e, c) => {
    if (spy) spy.push({ r, e, c });
    return { ok: true, json: typeof json === "function" ? json(r) : json, model: e.model, usage: usage || { inputTokens: 100, outputTokens: 10 } };
  }
});
const badAd = (kind, spy) => ({ id: "fake", call: async (r, e, c) => { if (spy) spy.push({ r, e, c }); return { ok: false, kind }; } });
const hangAd = spy => ({ id: "fake", call: (r, e, c) => { if (spy) spy.push({ r, e, c }); return new Promise(() => {}); } });
const throwAd = () => ({ id: "fake", call: async () => { throw new Error("boom " + CANARY); } });
const REQ = { system: "SYS", text: "Message:\n" + CANARY, maxOutputTokens: 80, output: { name: "hoochat_classify", schema: { type: "object" } } };

async function withLogs(fn) {
  const lines = [], keep = {};
  for (const k of ["log", "info", "warn", "error", "debug"]) { keep[k] = console[k]; console[k] = (...a) => { lines.push(a.map(String).join(" ")); }; }
  try { await fn(); } finally { for (const k of Object.keys(keep)) console[k] = keep[k]; }
  return lines;
}

// ---- an owner session on the real Worker (same shape as backend-ai-keys.test.js) -----------------------------------------------------------
let DEPS = {};
async function owner(vars = {}, { totp = true } = {}) {
  const index = await mod("index.js"), crypto = await mod("crypto.js");
  const env = createEnv({ ADMIN_BOOTSTRAP_TOKEN: TOKEN, SECRETS_KEK: KEK, ...vars });
  const raw = async (path, o = {}) => { const r = await index.handle(req("/admin/api" + path, o), env, DEPS); let j = null; try { j = await r.clone().json(); } catch { /* none */ } return { r, j }; };
  await raw("/bootstrap", { method: "POST", body: { token: TOKEN, username: "owner", password: PW } });
  const l = await raw("/login", { method: "POST", body: { username: "owner", password: PW, mode: "bearer" } });
  const Authorization = "Bearer " + l.j.token;
  const call = (path, o = {}) => raw(path, { ...o, headers: { Authorization, ...(o.headers || {}) } });
  let secret = null;
  const fresh = async () => { await env.DB.prepare("UPDATE admin_users SET totp_last_step = 0").run(); return crypto.totpAt(crypto.base32Decode(secret), Math.floor(Date.now() / 1000 / 30)); };
  if (totp) {
    const s = await call("/totp/setup", { method: "POST", body: { password: PW } });
    secret = s.j.secret;
    await call("/totp/enable", { method: "POST", body: { code: await fresh() } });
  }
  return { env, call, raw, fresh, index };
}
const PROV = (over = {}) => ({ type: "openai", enabled: true, model: "model-x", timeout_ms: 500, price_in: 0.5, price_out: 2, daily_cap: 100, region_note: "synthetic", ...over });
/** configure providers straight through the store (fast); ids in order = the chain */
async function configure(env, specs, route = {}) {
  const S = await mod("ai/admin-store.js");
  for (const [id, over, noKey] of specs) {
    await S.saveProvider(env, id, PROV(over));
    if (!noKey) await S.saveSecret(env, id, { key: keyOf(id) });
  }
  await S.saveRoute(env, "hoochat_classify", { chain: specs.map(s => s[0]), global_daily_cap: 1000, breaker_n: 3, breaker_minutes: 5, ...route });
  return S;
}
const run = async (env, deps, request = REQ) => {
  const C = await mod("ai/admin-chain.js"), H = await mod("ai/hoochat-classify.js");
  return C.runChain(env, { feature: "hoochat_classify", request, validate: H.validateVerdict, deps });
};
const bareEnv = vars => createEnv({ SECRETS_KEK: KEK, ...vars });

// ===================================== A adapters + catalogue =====================================
test("A1 the catalogue has the ten types, each with an adapter and a TH / EN / ZH country notice", async () => {
  const T = await mod("ai/adapters/admin-types.js");
  const want = ["openai", "anthropic", "gemini", "xai", "deepseek", "dashscope", "kimi", "zai", "openrouter", "custom"];
  assert.deepEqual([...T.TYPE_IDS].sort(), [...want].sort());
  for (const id of want) {
    const t = T.TYPES[id];
    assert.equal(typeof t.adapter.call, "function", id + " adapter");
    for (const l of ["th", "en", "zh"]) assert.ok(typeof t.notice[l] === "string" && t.notice[l].length > 20, id + " notice " + l);
    assert.match(t.notice.th, /[ก-๙]/); assert.match(t.notice.zh, /[㐀-鿿]/); assert.ok(!/[ก-๙]/.test(t.notice.en));
    assert.ok(typeof t.label === "string" && t.label);
  }
  assert.equal(T.TYPES.custom.needsBaseUrl, true);
  assert.equal(T.TYPES.dashscope.needsWorkspace, true);
});

test("A2 xAI adapter: its own https host, key only in the Authorization header, strict JSON request", async () => {
  const X = await mod("ai/adapters/xai.js");
  assert.match(X.ENDPOINT, /^https:\/\/[a-z0-9.-]+\/v1\/chat\/completions$/);
  const seen = [];
  const answer = { model: "m", choices: [{ finish_reason: "stop", message: { content: JSON.stringify(GOOD) } }], usage: { prompt_tokens: 7, completion_tokens: 3 } };
  const fetchImpl = async (url, init) => { seen.push({ url, init }); return new Response(JSON.stringify(answer), { status: 200 }); };
  const K = keyOf("xai");
  const r = await X.adapter.call(REQ, { model: "grok-synthetic" }, { key: K, timeoutMs: 500, fetchImpl });
  assert.equal(r.ok, true); assert.deepEqual(r.json, GOOD); assert.equal(r.usage.inputTokens, 7);
  assert.equal(seen[0].url, X.ENDPOINT);
  assert.equal(seen[0].init.headers.Authorization, "Bearer " + K);
  assert.ok(!seen[0].init.body.includes(K), "the key is not in the body");
});

test("A3 custom adapter: user base URL + /chat/completions, optional key, extra headers, redirects not followed", async () => {
  const C = await mod("ai/adapters/custom.js");
  const seen = [];
  const answer = { choices: [{ finish_reason: "stop", message: { content: JSON.stringify(GOOD) } }], usage: { prompt_tokens: 1, completion_tokens: 1 } };
  const mk = status => async (url, init) => { seen.push({ url, init }); return new Response(JSON.stringify(answer), { status }); };
  const cfg = { baseUrl: "https://ai.example.org/v1", headers: { "X-Tenant": "t-1" } };
  let r = await C.adapter.call(REQ, { model: "local-m" }, { key: "", timeoutMs: 500, fetchImpl: mk(200), config: cfg });
  assert.equal(r.ok, true);
  assert.equal(seen[0].url, "https://ai.example.org/v1/chat/completions");
  assert.equal(seen[0].init.headers["X-Tenant"], "t-1");
  assert.ok(!("Authorization" in seen[0].init.headers), "no key = no Authorization header");
  assert.equal(seen[0].init.redirect, "manual");
  r = await C.adapter.call(REQ, { model: "local-m" }, { key: keyOf("c"), timeoutMs: 500, fetchImpl: mk(200), config: { baseUrl: "https://ai.example.org/v1/" } });
  assert.equal(seen[1].url, "https://ai.example.org/v1/chat/completions", "trailing slash handled");
  assert.equal(seen[1].init.headers.Authorization, "Bearer " + keyOf("c"));
  r = await C.adapter.call(REQ, { model: "local-m" }, { key: "", timeoutMs: 500, fetchImpl: mk(302), config: cfg });
  assert.equal(r.ok, false, "a redirect is a failure, never followed");
  const n = seen.length;
  r = await C.adapter.call(REQ, { model: "m" }, { key: "", timeoutMs: 500, fetchImpl: mk(200), config: { baseUrl: "http://ai.example.org/v1" } });
  assert.equal(r.ok, false); assert.equal(seen.length, n, "http:// is never requested");
  r = await C.adapter.call(REQ, { model: "m" }, { key: "", timeoutMs: 500, fetchImpl: mk(200), config: { baseUrl: "https://127.0.0.1/v1" } });
  assert.equal(r.ok, false); assert.equal(seen.length, n, "a loopback host is never requested");
});

// ===================================== B SSRF + custom endpoint rules =====================================
test("B1 checkBaseUrl: HTTPS only; loopback, private, link-local, metadata and numeric-trick hosts are refused", async () => {
  const C = await mod("ai/adapters/custom.js");
  const bad = [
    "http://ai.example.org/v1", "ftp://ai.example.org", "ws://ai.example.org", "//ai.example.org", "ai.example.org", "", "   ", "https://",
    "https://localhost/v1", "https://LOCALHOST:8443/v1", "https://app.localhost/", "https://127.0.0.1/", "https://127.1.2.3:11434/v1", "https://0.0.0.0/",
    "https://10.0.0.5/v1", "https://10.255.255.255/", "https://172.16.0.1/", "https://172.31.255.254/", "https://192.168.1.10/v1", "https://169.254.169.254/latest/meta-data",
    "https://100.64.0.1/", "https://198.18.0.1/", "https://192.0.0.1/", "https://224.0.0.1/", "https://255.255.255.255/", "https://240.0.0.1/",
    "https://2130706433/", "https://0x7f000001/", "https://0177.0.0.1/", "https://127.1/", "https://0/",
    "https://[::1]/v1", "https://[::]/", "https://[fe80::1]/", "https://[fc00::1]/", "https://[fd12:3456::1]/", "https://[ff02::1]/", "https://[::ffff:127.0.0.1]/", "https://[::ffff:10.0.0.1]/", "https://[::ffff:a9fe:a9fe]/",
    "https://metadata.google.internal/", "https://printer.local/", "https://nas.internal/v1", "https://box.lan/", "https://svc.cluster.local/",
    "https://user:pw@ai.example.org/v1", "https://user@ai.example.org/v1", "https://ai.example.org/v1?key=1", "https://ai.example.org/v1#x", "https://ai.example.org:0/v1", "https://ai.example.org:99999/v1"
  ];
  for (const u of bad) { const r = C.checkBaseUrl(u); assert.equal(r.ok, false, "must refuse: " + JSON.stringify(u)); assert.equal(typeof r.code, "string"); }
  assert.equal(C.checkBaseUrl("http://ai.example.org/v1").code, "not_https");
  assert.equal(C.checkBaseUrl("https://localhost/v1").code, "private_host");
  assert.equal(C.checkBaseUrl("https://10.0.0.5/v1").code, "private_host");
  const good = ["https://ai.example.org/v1", "https://ai.example.org", "https://tunnel-abc.trycloudflare.com/v1", "https://api.example.co.th:8443/openai/v1",
    "https://93.184.216.34/v1", "https://[2606:4700:4700::1111]/v1", "https://xn--r8jz45g.example/v1"];
  for (const u of good) { const r = C.checkBaseUrl(u); assert.equal(r.ok, true, "must accept: " + u); assert.ok(r.url.startsWith("https://")); }
  assert.equal(C.checkBaseUrl("https://ai.example.org/v1/").url, "https://ai.example.org/v1", "trailing slash trimmed");
});

test("B2 checkHeaders: token names, no CR / LF, no reserved names, no key overrides, at most 8", async () => {
  const C = await mod("ai/adapters/custom.js");
  assert.deepEqual(C.checkHeaders({ "X-Tenant": "a", "X-Other": "b" }), { ok: true, headers: { "X-Tenant": "a", "X-Other": "b" } });
  assert.equal(C.checkHeaders({}).ok, true);
  for (const h of [{ Host: "x" }, { "Content-Length": "1" }, { "content-type": "text/plain" }, { Authorization: "Bearer x" }, { Cookie: "a=b" }, { "Transfer-Encoding": "chunked" },
    { "bad name": "x" }, { "X-A": "line\r\nInjected: 1" }, { "X-A": "a\nb" }, { "X-A": "x".repeat(501) }, { "": "x" }, { "X-A": 5 }, [], "x", null,
    Object.fromEntries(Array.from({ length: 9 }, (_, i) => ["X-H" + i, "v"]))]) {
    assert.equal(C.checkHeaders(h).ok, false, "must refuse " + JSON.stringify(h).slice(0, 60));
  }
});

// ===================================== C auth =====================================
const ROUTES = [
  ["GET", "/ai-admin/state"], ["GET", "/ai-admin/dashboard"], ["PUT", "/ai-admin/providers/p1"], ["DELETE", "/ai-admin/providers/p1"],
  ["PUT", "/ai-admin/providers/p1/secret"], ["DELETE", "/ai-admin/providers/p1/secret"], ["POST", "/ai-admin/providers/p1/test"], ["PUT", "/ai-admin/routes/hoochat_classify"]
];
test("C1 every AI admin route: no token = 401, a wrong token = 401, a reviewer-only list does not contain them, nothing is public", async () => {
  const o = await owner();
  for (const [m, p] of ROUTES) {
    const none = await o.raw(p, { method: m, body: m === "GET" || m === "DELETE" ? undefined : {} });
    assert.equal(none.r.status, 401, m + " " + p + " without a token");
    for (const bad of ["Bearer " + "z".repeat(43), "Bearer short", "Basic abc", "Bearer " + "A".repeat(200)]) {
      const w = await o.raw(p, { method: m, body: m === "GET" || m === "DELETE" ? undefined : {}, headers: { Authorization: bad } });
      assert.equal(w.r.status, 401, m + " " + p + " with a wrong token");
    }
    const pub = await o.index.handle(req(p.replace("/ai-admin", "/v1/ai-admin"), { method: m }), o.env, DEPS);
    assert.ok([404, 405].includes(pub.status) || pub.status === 403, "no public twin of " + p + ": " + pub.status);
  }
  const { reviewerAllowed } = await mod("index.js");
  for (const [m, p] of ROUTES) assert.equal(reviewerAllowed(m, p), false, "a reviewer account may not use " + p);
  assert.equal(netCalls.length, 0);
});

test("C2 with the cookie session an unsafe request needs the CSRF token; a signed-in owner reads the state", async () => {
  const o = await owner();
  const l = await o.raw("/login", { method: "POST", body: { username: "owner", password: PW, totp: await o.fresh() } });
  const cookie = (l.r.headers.get("Set-Cookie") || "").split(";")[0];
  if (cookie) {
    const noCsrf = await o.raw("/ai-admin/providers/p1", { method: "PUT", body: PROV(), headers: { Cookie: cookie } });
    assert.equal(noCsrf.r.status, 403, "CSRF missing");
    const ok = await o.raw("/ai-admin/state", { headers: { Cookie: cookie } });
    assert.equal(ok.r.status, 200);
  }
  const st = await o.call("/ai-admin/state");
  assert.equal(st.r.status, 200);
  assert.equal(st.j.master_key, "ok");
  assert.equal(st.j.types.length, 10);
});

test("C3 secrets (key, headers) need the password AND a fresh code in that request, and 2-step on; other writes need a re-auth", async () => {
  const o = await owner();
  await o.call("/ai-admin/providers/p1", { method: "PUT", body: { ...PROV(), password: PW, totp: await o.fresh() } });
  const body = { key: keyOf("p1") };
  assert.equal((await o.call("/ai-admin/providers/p1/secret", { method: "PUT", body })).r.status, 403, "no password");
  const noTotp = await o.call("/ai-admin/providers/p1/secret", { method: "PUT", body: { ...body, password: PW } });
  assert.ok([401, 403].includes(noTotp.r.status), "password alone is not enough: " + noTotp.r.status);
  const wrong = await o.call("/ai-admin/providers/p1/secret", { method: "PUT", body: { ...body, password: "x".repeat(14), totp: await o.fresh() } });
  assert.ok([401, 403].includes(wrong.r.status), "wrong password: " + wrong.r.status);
  assert.equal((await o.call("/ai-admin/providers/p1/secret", { method: "PUT", body: { ...body, password: PW, totp: await o.fresh() } })).r.status, 200);
  assert.equal((await o.call("/ai-admin/providers/p2", { method: "PUT", body: PROV() })).r.status, 403, "a config write without re-auth is refused");
  const n = await owner({}, { totp: false });
  const r = await n.call("/ai-admin/providers/p1/secret", { method: "PUT", body: { key: keyOf("p1"), password: PW, totp: "123456" } });
  assert.equal(r.r.status, 403); assert.equal(r.j.code, "owner_totp_required");
});

// ===================================== D keys =====================================
test("D1 a saved key is AES-GCM encrypted under the master key with a random IV per record; the plaintext is nowhere at rest", async () => {
  const S = await mod("ai/admin-store.js");
  const env = bareEnv();
  await S.saveProvider(env, "a1", PROV()); await S.saveProvider(env, "a2", PROV());
  const K = "same-key-for-both-" + "Z9".repeat(10);
  await S.saveSecret(env, "a1", { key: K }); await S.saveSecret(env, "a2", { key: K });
  const rows = (await env.DB.prepare("SELECT id, key_enc, last4 FROM ai_admin_providers ORDER BY id").all()).results;
  const e1 = JSON.parse(rows[0].key_enc), e2 = JSON.parse(rows[1].key_enc);
  for (const e of [e1, e2]) { assert.ok(e.iv && e.ct && e.kek_id); assert.equal(Buffer.from(e.iv, "base64").length, 12); assert.ok(!JSON.stringify(e).includes(K)); }
  assert.notEqual(e1.iv, e2.iv, "random IV per record"); assert.notEqual(e1.ct, e2.ct);
  assert.equal(rows[0].last4, K.slice(-4));
  const dump = JSON.stringify((await env.DB.prepare("SELECT * FROM ai_admin_providers").all()).results);
  assert.ok(!dump.includes(K) && !dump.includes(K.slice(0, 12)), "no plaintext in any column");
  assert.equal(await S.openSecret(env, "a1", "key"), K, "round trip");
  // bound to the record: the ciphertext of a1 does not open as a2
  await env.DB.prepare("UPDATE ai_admin_providers SET key_enc = ?1 WHERE id = 'a2'").bind(rows[0].key_enc).run();
  assert.equal(await S.openSecret(env, "a2", "key"), null, "moved ciphertext is unreadable");
  // another master key: unreadable, never wrong
  assert.equal(await S.openSecret({ ...env, SECRETS_KEK: KEK2 }, "a1", "key"), null);
});

test("D2 no master key (missing or malformed): saving a key is 503 and stores nothing; nothing is ever decrypted; the chain does not run", async () => {
  const S = await mod("ai/admin-store.js");
  for (const kek of [undefined, "", "not base64 !!", Buffer.alloc(16, 1).toString("base64")]) {
    const env = createEnv(kek === undefined ? {} : { SECRETS_KEK: kek });
    assert.notEqual(S.masterKeyState(env), "ok");
    await S.saveProvider(env, "a1", PROV());
    await assert.rejects(() => S.saveSecret(env, "a1", { key: keyOf("a1") }), e => e.status === 503 && e.extra && e.extra.code === "kek_missing");
    const row = await env.DB.prepare("SELECT key_enc, last4 FROM ai_admin_providers WHERE id = 'a1'").first();
    assert.equal(row.key_enc, null); assert.equal(row.last4, null);
    const spy = [];
    await S.saveRoute(env, "hoochat_classify", { chain: ["a1"], global_daily_cap: 10, breaker_n: 3, breaker_minutes: 5 });
    const r = await run(env, { adminAdapters: { openai: okAd(GOOD, null, spy) }, now: () => 1e12 });
    assert.equal(r.ok, false); assert.equal(r.reason, "not_configured"); assert.equal(spy.length, 0);
  }
  // keys stored while the master key was there are not used once it is gone (fail closed)
  const env = bareEnv();
  await configure(env, [["a1"]]);
  const spy = [];
  const gone = { ...env, SECRETS_KEK: undefined };
  const r = await run(gone, { adminAdapters: { openai: okAd(GOOD, null, spy) }, now: () => 1e12 });
  assert.equal(r.ok, false); assert.equal(spy.length, 0);
  const r2 = await run(env, { adminAdapters: { openai: okAd(GOOD, null, spy) }, now: () => 1e12 });
  assert.equal(r2.ok, true, "with the master key it runs"); assert.equal(spy.length, 1);
});

test("D3 the key (and extra header values) never appear in any response, audit line or log; the admin sees last 4 and header names only", async () => {
  const o = await owner();
  const K = "key-" + "Rk4".repeat(12) + "wxyz", HV = "header-secret-" + "Hv".repeat(10);
  const lines = await withLogs(async () => {
    const p = await o.call("/ai-admin/providers/c1", { method: "PUT", body: { ...PROV({ type: "custom", base_url: "https://ai.example.org/v1" }), password: PW, totp: await o.fresh() } });
    assert.equal(p.r.status, 200, JSON.stringify(p.j));
    const s = await o.call("/ai-admin/providers/c1/secret", { method: "PUT", body: { key: K, headers: { "X-Auth-Extra": HV }, password: PW, totp: await o.fresh() } });
    assert.equal(s.r.status, 200, JSON.stringify(s.j));
    const seen = [JSON.stringify(s.j), JSON.stringify(p.j)];
    for (const path of ["/ai-admin/state", "/ai-admin/dashboard", "/audit", "/ai/keys", "/me"]) { const g = await o.call(path); seen.push(JSON.stringify(g.j)); }
    for (const t of seen) { assert.ok(!t.includes(K) && !t.includes(K.slice(0, 12)) && !t.includes(HV), "leak"); }
    const st = (await o.call("/ai-admin/state")).j.providers.find(x => x.id === "c1");
    assert.equal(st.has_key, true); assert.equal(st.last4, K.slice(-4)); assert.deepEqual(st.header_names, ["X-Auth-Extra"]);
    for (const k of ["key", "key_enc", "headers", "headers_enc"]) assert.ok(!(k in st), k + " must not be in the public view");
  });
  assert.ok(!lines.join("\n").includes(K) && !lines.join("\n").includes(HV));
  const audit = JSON.stringify((await o.env.DB.prepare("SELECT * FROM audit_log").all()).results);
  assert.ok(!audit.includes(K) && !audit.includes(HV) && /ai\.admin/.test(audit), "audited, without the secret");
});

test("D4 removing the secret clears key and headers; deleting a provider removes it from the chain", async () => {
  const S = await mod("ai/admin-store.js");
  const env = bareEnv();
  await configure(env, [["a1"], ["a2"]]);
  await S.deleteSecret(env, "a1");
  const row = await env.DB.prepare("SELECT key_enc, last4, headers_enc, header_names FROM ai_admin_providers WHERE id = 'a1'").first();
  assert.deepEqual([row.key_enc, row.last4, row.headers_enc], [null, null, null]);
  await S.deleteProvider(env, "a1");
  assert.equal(await env.DB.prepare("SELECT id FROM ai_admin_providers WHERE id = 'a1'").first(), null);
  assert.deepEqual((await S.loadState(env)).routes.hoochat_classify.chain, ["a2"]);
});

test("D5 validation: ids, models, numbers, unknown fields, custom URL, dashscope workspace, chain members", async () => {
  const S = await mod("ai/admin-store.js");
  const env = bareEnv();
  const code = async p => { try { await p; return "ok"; } catch (e) { return (e.extra && e.extra.code) || String(e.status); } };
  assert.equal(await code(S.saveProvider(env, "Bad Id", PROV())), "bad_id");
  assert.equal(await code(S.saveProvider(env, "a1", PROV({ type: "nope" }))), "bad_type");
  assert.equal(await code(S.saveProvider(env, "a1", PROV({ model: "has space" }))), "bad_model");
  assert.equal(await code(S.saveProvider(env, "a1", PROV({ model: "" }))), "bad_model");
  assert.equal(await code(S.saveProvider(env, "a1", PROV({ timeout_ms: 10 }))), "bad_number");
  assert.equal(await code(S.saveProvider(env, "a1", PROV({ price_in: -1 }))), "bad_number");
  assert.equal(await code(S.saveProvider(env, "a1", PROV({ daily_cap: 1.5 }))), "bad_number");
  assert.equal(await code(S.saveProvider(env, "a1", PROV({ key: "abc" }))), "unknown_field", "a key never travels in the provider body");
  assert.equal(await code(S.saveProvider(env, "a1", PROV({ region_note: "x".repeat(301) }))), "bad_text");
  assert.equal(await code(S.saveProvider(env, "c1", PROV({ type: "custom" }))), "base_url_required");
  assert.equal(await code(S.saveProvider(env, "c1", PROV({ type: "custom", base_url: "http://ai.example.org" }))), "not_https");
  assert.equal(await code(S.saveProvider(env, "c1", PROV({ type: "custom", base_url: "https://192.168.0.2" }))), "private_host");
  assert.equal(await code(S.saveProvider(env, "a1", PROV({ base_url: "https://ai.example.org" }))), "unknown_field", "base_url only for custom");
  assert.equal(await code(S.saveProvider(env, "d1", PROV({ type: "dashscope" }))), "workspace_required");
  assert.equal(await code(S.saveProvider(env, "d1", PROV({ type: "dashscope", workspace_id: "ws-ok1" }))), "ok");
  assert.equal(await code(S.saveProvider(env, "c2", PROV({ type: "custom", base_url: "https://ai.example.org/v1" }))), "ok");
  assert.equal(await code(S.saveProvider(env, "c3", PROV({ type: "custom", base_url: "https://ai2.example.org/v1" }))), "ok", "several custom entries are allowed");
  assert.equal(await code(S.saveRoute(env, "nope", { chain: [], global_daily_cap: 1, breaker_n: 3, breaker_minutes: 5 })), "unknown_feature");
  assert.equal(await code(S.saveRoute(env, "hoochat_classify", { chain: ["ghost"], global_daily_cap: 1, breaker_n: 3, breaker_minutes: 5 })), "bad_chain");
  assert.equal(await code(S.saveRoute(env, "hoochat_classify", { chain: ["c2", "c2"], global_daily_cap: 1, breaker_n: 3, breaker_minutes: 5 })), "bad_chain");
  assert.equal(await code(S.saveRoute(env, "hoochat_classify", { chain: ["c2", "c3", "d1"], global_daily_cap: 1, breaker_n: 0, breaker_minutes: 5 })), "bad_number");
  assert.equal(await code(S.saveRoute(env, "hoochat_classify", { chain: ["c2", "c3", "d1"], global_daily_cap: 5, breaker_n: 2, breaker_minutes: 1 })), "ok");
  const ids = Array.from({ length: 30 }, (_, i) => "p" + (i + 10));
  let last = "ok"; for (const id of ids) { last = await code(S.saveProvider(env, id, PROV())); if (last !== "ok") break; }
  assert.equal(last, "too_many_providers", "bounded");
});

// ===================================== E chain =====================================
test("E1 chain order: the first usable provider answers and the others are not called", async () => {
  const env = bareEnv();
  await configure(env, [["p1"], ["p2"], ["p3"]]);
  const s1 = [], s2 = [], s3 = [];
  const r = await run(env, { adminAdapters: { openai: okAd(GOOD, null, s1) }, now: () => 1e12 });
  assert.equal(r.ok, true); assert.deepEqual(r.value, GOOD); assert.equal(r.provider, "p1");
  assert.equal(s1.length, 1); assert.equal(s1[0].e.model, "model-x"); assert.equal(s1[0].c.key, keyOf("p1"));
  assert.ok(s2.length === 0 && s3.length === 0);
  // the order follows the chain, not the ids: reorder and the new first answers
  const S = await mod("ai/admin-store.js");
  await S.saveRoute(env, "hoochat_classify", { chain: ["p3", "p1", "p2"], global_daily_cap: 1000, breaker_n: 3, breaker_minutes: 5 });
  const used = [];
  const ad = { call: async (rq, e, c) => { used.push(c.key); return { ok: true, json: GOOD, model: e.model, usage: { inputTokens: 1, outputTokens: 1 } }; } };
  const r2 = await run(env, { adminAdapters: { openai: ad }, now: () => 1e12 });
  assert.equal(r2.provider, "p3"); assert.deepEqual(used, [keyOf("p3")]);
});

test("E2 fallback: failure kind, timeout, thrown error, malformed output (extra key, free text, wrong type) each move to the next provider", async () => {
  const bads = {
    kind: badAd("server_error"), rate: badAd("rate_limited"), timeout: hangAd(), thrown: throwAd(),
    extraKey: okAd({ ...GOOD, reply: "hello" }), freeText: okAd("here is a long free text answer"), wrongType: okAd({ ...GOOD, confidence: "0.9" }),
    badIntent: okAd({ ...GOOD, intent: "made.up" }), nullish: okAd(null), arr: okAd([GOOD]), outOfRange: okAd({ ...GOOD, confidence: 7 })
  };
  for (const [name, bad] of Object.entries(bads)) {
    const env = bareEnv();
    await configure(env, [["p1", { type: "openai" }], ["p2", { type: "gemini" }]]);
    const lines = await withLogs(async () => {
      const r = await run(env, { adminAdapters: { openai: bad, gemini: okAd(GOOD) }, now: () => 1e12 });
      assert.equal(r.ok, true, name); assert.equal(r.provider, "p2", name); assert.deepEqual(r.value, GOOD);
      assert.deepEqual(r.tried.map(t => t.id), ["p1", "p2"], name);
      assert.equal(r.tried[0].ok, false);
    });
    assert.ok(!lines.join("\n").includes(CANARY), name + ": no text in logs");
    const d = (await (await mod("ai/admin-store.js")).dashboard(env, { days: 1, now: () => 1e12 }));
    assert.equal(d.totals.fallbacks, 1, name); assert.equal(d.totals.failures, 1, name);
  }
});

test("E3 all providers failing, or none usable: {ok:false} with a fixed reason; no provider text ever comes back", async () => {
  const env = bareEnv();
  await configure(env, [["p1", { type: "openai" }], ["p2", { type: "gemini" }, true], ["p3", { type: "kimi", enabled: false }]]);
  const spy = [];
  const r = await run(env, { adminAdapters: { openai: badAd("server_error", spy), gemini: okAd(GOOD, null, spy), kimi: okAd(GOOD, null, spy) }, now: () => 1e12 });
  assert.equal(r.ok, false); assert.equal(r.reason, "all_failed");
  assert.equal(spy.length, 1, "no key (p2) and disabled (p3) are skipped, never called");
  assert.deepEqual(Object.keys(r).sort().filter(k => k !== "tried"), ["ok", "reason"]);
  const e2 = bareEnv();
  assert.equal((await run(e2, { now: () => 1e12 })).reason, "not_configured", "nothing saved = not configured");
  const e3 = bareEnv(); await configure(e3, [["p1", {}, true]]);
  assert.equal((await run(e3, { adminAdapters: { openai: okAd(GOOD) }, now: () => 1e12 })).ok, false, "enabled but without a key does not run");
});

test("E4 per-provider daily cap: over it the provider is skipped (fallback), the next day it runs again; cap 0 = nothing runs", async () => {
  const env = bareEnv();
  await configure(env, [["p1", { type: "openai", daily_cap: 2 }], ["p2", { type: "gemini", daily_cap: 100 }]]);
  const s1 = [], s2 = [];
  let t = Date.UTC(2027, 0, 5, 10, 0, 0);
  const deps = () => ({ adminAdapters: { openai: okAd(GOOD, null, s1), gemini: okAd(GOOD, null, s2) }, now: () => t });
  const who = [];
  for (let i = 0; i < 4; i++) who.push((await run(env, deps())).provider);
  assert.deepEqual(who, ["p1", "p1", "p2", "p2"]);
  assert.equal(s1.length, 2, "p1 never called past its cap"); assert.equal(s2.length, 2);
  t = Date.UTC(2027, 0, 6, 0, 0, 5);
  assert.equal((await run(env, deps())).provider, "p1", "a new UTC day resets the cap");
  const z = bareEnv();
  await configure(z, [["p1", { daily_cap: 0 }]]);
  const sp = [];
  const r = await run(z, { adminAdapters: { openai: okAd(GOOD, null, sp) }, now: () => t });
  assert.equal(r.ok, false); assert.equal(r.reason, "over_cap"); assert.equal(sp.length, 0);
});

test("E5 global daily cap per feature: the N+1th chain run is refused before any provider; cap 0 = nothing runs", async () => {
  const env = bareEnv();
  await configure(env, [["p1"]], { global_daily_cap: 3 });
  const sp = [];
  const t = Date.UTC(2027, 0, 5, 10, 0, 0);
  const out = [];
  for (let i = 0; i < 5; i++) out.push(await run(env, { adminAdapters: { openai: okAd(GOOD, null, sp) }, now: () => t }));
  assert.deepEqual(out.map(r => r.ok), [true, true, true, false, false]);
  assert.equal(out[3].reason, "over_cap"); assert.equal(sp.length, 3);
  const z = bareEnv(); await configure(z, [["p1"]], { global_daily_cap: 0 });
  const r = await run(z, { adminAdapters: { openai: okAd(GOOD, null, sp) }, now: () => t });
  assert.equal(r.reason, "over_cap"); assert.equal(sp.length, 3);
});

test("E6 concurrent runs never overshoot a cap", async () => {
  const env = bareEnv();
  await configure(env, [["p1", { daily_cap: 5 }]], { global_daily_cap: 1000 });
  const sp = [];
  const t = Date.UTC(2027, 0, 5, 10, 0, 0);
  const all = await Promise.all(Array.from({ length: 12 }, () => run(env, { adminAdapters: { openai: okAd(GOOD, null, sp) }, now: () => t })));
  assert.equal(all.filter(r => r.ok).length, 5); assert.equal(sp.length, 5);
});

test("E7 the request the provider gets is the provider-neutral one and the adapter context carries timeout and the config only", async () => {
  const env = bareEnv();
  const S = await mod("ai/admin-store.js");
  await S.saveProvider(env, "c1", PROV({ type: "custom", base_url: "https://ai.example.org/v1", timeout_ms: 1234, model: "local-1" }));
  await S.saveSecret(env, "c1", { headers: { "X-Tenant": "t9" } });
  await S.saveProvider(env, "d1", PROV({ type: "dashscope", workspace_id: "ws-77" }));
  await S.saveSecret(env, "d1", { key: keyOf("d1") });
  await S.saveRoute(env, "hoochat_classify", { chain: ["c1", "d1"], global_daily_cap: 10, breaker_n: 3, breaker_minutes: 5 });
  const spy = [];
  const bad = badAd("server_error", spy);
  const r = await run(env, { adminAdapters: { custom: bad, dashscope: okAd(GOOD, null, spy) }, now: () => 1e12 });
  assert.equal(r.provider, "d1");
  assert.equal(spy[0].c.timeoutMs, 1234); assert.equal(spy[0].e.model, "local-1");
  assert.deepEqual(spy[0].c.config, { baseUrl: "https://ai.example.org/v1", headers: { "X-Tenant": "t9" } });
  assert.equal(spy[0].c.key || "", "", "a custom endpoint without a key gets none");
  assert.equal(spy[1].c.config.workspaceId, "ws-77");
  assert.deepEqual(spy[0].r, REQ);
  assert.ok(spy[0].c.signal && typeof spy[0].c.signal.aborted === "boolean", "an abort signal is passed");
});

test("E8 a custom entry whose stored URL is not allowed (tampered row) is refused at call time and counts as a failure", async () => {
  const env = bareEnv();
  const S = await mod("ai/admin-store.js");
  await S.saveProvider(env, "c1", PROV({ type: "custom", base_url: "https://ai.example.org/v1" }));
  await S.saveProvider(env, "p2", PROV({ type: "openai" })); await S.saveSecret(env, "p2", { key: keyOf("p2") });
  await S.saveRoute(env, "hoochat_classify", { chain: ["c1", "p2"], global_daily_cap: 10, breaker_n: 3, breaker_minutes: 5 });
  for (const u of ["http://ai.example.org/v1", "https://127.0.0.1/v1", "https://169.254.169.254/x"]) {
    await env.DB.prepare("UPDATE ai_admin_providers SET base_url = ?1 WHERE id = 'c1'").bind(u).run();
    const spy = [];
    const r = await run(env, { adminAdapters: { custom: okAd(GOOD, null, spy), openai: okAd(GOOD) }, now: () => 1e12 });
    assert.equal(spy.length, 0, "never called for " + u); assert.equal(r.provider, "p2");
  }
});

// ===================================== F breaker =====================================
test("F1 circuit breaker: N failures open it for M minutes, then one half-open probe; a failed probe re-opens, a good one closes (fake clock)", async () => {
  const env = bareEnv();
  await configure(env, [["p1", { type: "openai" }], ["p2", { type: "gemini" }]], { breaker_n: 2, breaker_minutes: 3 });
  const s1 = [], s2 = [];
  let t = Date.UTC(2027, 0, 5, 10, 0, 0), mode = "fail";
  const fine = { ok: true, json: GOOD, model: "m", usage: { inputTokens: 1, outputTokens: 1 } };
  const p1 = { call: async (r, e, c) => { s1.push(t); return mode === "fail" ? { ok: false, kind: "server_error" } : fine; } };
  const go = () => run(env, { adminAdapters: { openai: p1, gemini: okAd(GOOD, null, s2) }, now: () => t });
  await go(); await go();
  assert.equal(s1.length, 2, "two failures");
  t += 60 * 1000; await go();
  assert.equal(s1.length, 2, "open: p1 skipped after 1 minute"); assert.equal(s2.length, 3, "p2 serves meanwhile");
  t += 2 * 60 * 1000 - 1; await go();
  assert.equal(s1.length, 2, "still open 1 ms before the 3 minutes are over");
  t += 2; const probe = await go();
  assert.equal(s1.length, 3, "half-open: one probe after M minutes"); assert.equal(probe.provider, "p2", "the failed probe falls back");
  t += 1000; await go();
  assert.equal(s1.length, 3, "a failed probe re-opens at once");
  t += 3 * 60 * 1000 + 1; mode = "ok";
  const good = await go();
  assert.equal(s1.length, 4); assert.equal(good.provider, "p1", "the good probe answers and closes the breaker");
  t += 10; await go(); assert.equal(s1.length, 5, "closed: p1 is used again");
  const d = await (await mod("ai/admin-store.js")).dashboard(env, { days: 1, now: () => t });
  assert.equal(d.breaker.find(b => b.id === "p1").open, false);
});

test("F2 only one probe at a time: runs during a half-open probe skip the provider", async () => {
  const env = bareEnv();
  await configure(env, [["p1", { type: "openai" }], ["p2", { type: "gemini" }]], { breaker_n: 1, breaker_minutes: 1 });
  let t = Date.UTC(2027, 0, 5, 10, 0, 0);
  const calls = [];
  let release;
  const slow = { call: (r, e, c) => { calls.push(t); return new Promise(res => { release = () => res({ ok: true, json: GOOD, model: "m", usage: { inputTokens: 1, outputTokens: 1 } }); }); } };
  await run(env, { adminAdapters: { openai: badAd("server_error"), gemini: okAd(GOOD) }, now: () => t });
  t += 61 * 1000;
  const first = run(env, { adminAdapters: { openai: slow, gemini: okAd(GOOD) }, now: () => t });
  await new Promise(r => setTimeout(r, 30));
  const second = await run(env, { adminAdapters: { openai: slow, gemini: okAd(GOOD) }, now: () => t });
  assert.equal(second.provider, "p2"); assert.equal(calls.length, 1, "the second run did not probe");
  release(); assert.equal((await first).provider, "p1");
});

test("F3 the breaker is per provider and shared by the features; a success resets the failure count", async () => {
  const env = bareEnv();
  await configure(env, [["p1"]], { breaker_n: 3, breaker_minutes: 5 });
  let t = Date.UTC(2027, 0, 5, 10, 0, 0), mode = "fail";
  const ad = { call: async () => (mode === "fail" ? { ok: false, kind: "timeout" } : { ok: true, json: GOOD, model: "m", usage: { inputTokens: 1, outputTokens: 1 } }) };
  const go = () => run(env, { adminAdapters: { openai: ad }, now: () => t });
  await go(); await go(); mode = "ok"; assert.equal((await go()).ok, true);
  mode = "fail"; await go(); await go();
  mode = "ok"; assert.equal((await go()).ok, true, "2 + success + 2 failures never reached 3 in a row");
  const row = await env.DB.prepare("SELECT fails, open_until FROM ai_admin_breaker WHERE provider_id = 'p1'").first();
  assert.equal(row.fails, 0); assert.equal(row.open_until, 0);
});

// ===================================== G cost + dashboard =====================================
test("G1 costMicros maths: input x price_in + (output + reasoning) x price_out per 1M tokens, rounded up, never negative or NaN", async () => {
  const C = await mod("ai/admin-chain.js");
  assert.equal(C.costMicros({ inputTokens: 1000, outputTokens: 200 }, 0.5, 2), 900);
  assert.equal(C.costMicros({ inputTokens: 1000, outputTokens: 200, reasoningTokens: 100 }, 0.5, 2), 1100);
  assert.equal(C.costMicros({ inputTokens: 1, outputTokens: 0 }, 0.3, 0), 1, "rounded up");
  assert.equal(C.costMicros({ inputTokens: 1000000, outputTokens: 1000000 }, 3, 15), 18000000);
  assert.equal(C.costMicros({ inputTokens: 100, outputTokens: 100 }, 0, 0), 0);
  for (const bad of [null, undefined, {}, { inputTokens: NaN, outputTokens: -5 }, { inputTokens: "9", outputTokens: Infinity }]) assert.equal(C.costMicros(bad, 1, 1), 0);
  assert.equal(C.costMicros({ inputTokens: 10, outputTokens: 10 }, NaN, -1), 0);
});

test("G2 dashboard: requests / failures / fallbacks / tokens / estimated cost per provider and total, crisis as a number; no text anywhere", async () => {
  const env = bareEnv();
  await configure(env, [["p1", { type: "openai", price_in: 0.5, price_out: 2, label: "A" }], ["p2", { type: "gemini", price_in: 1, price_out: 4, label: "B" }]]);
  const t = Date.UTC(2027, 0, 5, 10, 0, 0);
  const u = { inputTokens: 1000, outputTokens: 200 };
  const answers = [GOOD, CRISIS, GOOD];
  let i = 0;
  const lines = await withLogs(async () => {
    for (let k = 0; k < 3; k++) await run(env, { adminAdapters: { openai: { call: async (r, e) => ({ ok: true, json: answers[i++], model: e.model, usage: u }) }, gemini: okAd(GOOD) }, now: () => t });
    await run(env, { adminAdapters: { openai: badAd("server_error"), gemini: okAd(GOOD, u) }, now: () => t }); // fallback to p2
  });
  assert.ok(!lines.join("\n").includes(CANARY));
  const S = await mod("ai/admin-store.js");
  const d = await S.dashboard(env, { days: 1, now: () => t });
  const p1 = d.providers.find(p => p.id === "p1"), p2 = d.providers.find(p => p.id === "p2");
  assert.deepEqual([p1.requests, p1.failures, p1.fallbacks, p1.in_tokens, p1.out_tokens], [4, 1, 0, 3000, 600]);
  assert.deepEqual([p2.requests, p2.failures, p2.fallbacks, p2.in_tokens, p2.out_tokens], [1, 0, 1, 1000, 200]);
  assert.equal(p1.cost_usd, 3 * 900 / 1e6); assert.equal(p2.cost_usd, 1800 / 1e6 + 0 * 1);
  assert.equal(d.totals.requests, 5); assert.equal(d.totals.failures, 1); assert.equal(d.totals.fallbacks, 1);
  assert.equal(d.totals.cost_usd, (3 * 900 + 1800) / 1e6);
  assert.equal(d.totals.crisis, 1); assert.equal(typeof d.totals.crisis, "number");
  assert.equal(d.totals.rules_only, 0);
  const s = JSON.stringify(d);
  assert.ok(!s.includes(CANARY) && !s.includes("love.ex_return"), "numbers only: no intent, no text");
  assert.deepEqual(d.by_day.map(x => x.day), ["2027-01-05"]);
});

test("G3 a run where nobody answered counts as rules-only; the dashboard window is bounded", async () => {
  const env = bareEnv();
  await configure(env, [["p1"]]);
  const t = Date.UTC(2027, 0, 5, 10, 0, 0);
  await run(env, { adminAdapters: { openai: badAd("auth") }, now: () => t });
  const S = await mod("ai/admin-store.js");
  assert.equal((await S.dashboard(env, { days: 7, now: () => t })).totals.rules_only, 1);
  assert.equal((await S.dashboard(env, { days: 9999, now: () => t })).days, 31);
  assert.equal((await S.dashboard(env, { days: 0, now: () => t })).days, 1);
  const o = await owner();
  assert.equal((await o.call("/ai-admin/dashboard?days=abc")).r.status, 200);
});

// ===================================== H classify route =====================================
const post = body => new Request("https://api.example/v1/ai/hoochat_classify", { method: "POST", headers: { "Content-Type": "application/json", Origin: ORIGIN }, body: JSON.stringify(body) });
const ON = { HOOCHAT_CLASSIFY: "test", HOOCHAT_CLASSIFY_DAILY: "50" };
async function classify(env, deps, body = { message: "x ข้อความทดสอบ " + CANARY }) { const H = await mod("ai/hoochat-classify.js"); return H.classifyRoute(env, post(body), deps); }

test("H1 default: no chain saved = the stub answers not_configured (nothing runs); an injected provider still wins; switch off = 404 before D1", async () => {
  const env = bareEnv(ON);
  let [b, s] = await classify(env, { now: () => 1e12 });
  assert.deepEqual([s, b.fallback, b.reason], [200, true, "not_configured"]);
  await configure(env, [["p1"]]);
  const sp = [];
  [b, s] = await classify(env, { now: () => 1e12, hoochatProvider: { id: "inj", classify: async () => ({ ...GOOD, intent: "none" }) }, adminAdapters: { openai: okAd(GOOD, null, sp) } });
  assert.equal(s, 200); assert.equal(b.intent, "none"); assert.equal(sp.length, 0, "an injected provider wins over the chain");
  const off = bareEnv({ HOOCHAT_CLASSIFY: "off" }); let n = 0; const db = off.DB; off.DB = { ...db, prepare: q => { n++; return db.prepare(q); } };
  [b, s] = await classify(off, { now: () => 1e12 });
  assert.equal(s, 404); assert.equal(n, 0);
});

test("H2 the route runs the chain: 4 fields only; fallback on a failing first provider; crisis from the AI is passed on", async () => {
  const env = bareEnv(ON);
  await configure(env, [["p1", { type: "openai" }], ["p2", { type: "gemini" }]]);
  const sp = [];
  let [b, s] = await classify(env, { now: () => 1e12, adminAdapters: { openai: badAd("overloaded", sp), gemini: okAd(CRISIS, null, sp) } });
  assert.equal(s, 200); assert.deepEqual(b, CRISIS); assert.deepEqual(Object.keys(b).sort(), ["confidence", "crisis", "distress", "intent"]);
  assert.equal(sp.length, 2);
  assert.ok(sp[0].r.text.includes(CANARY), "the provider gets the message");
  const noKeys = JSON.stringify(sp.map(x => x.r));
  assert.ok(!noKeys.includes(keyOf("p1")));
  [b, s] = await classify(env, { now: () => 1e12, adminAdapters: { openai: okAd({ ...GOOD, reply: "advice text" }), gemini: okAd({ ...GOOD, note: "x" }) } });
  assert.deepEqual([s, b.fallback, b.reason], [200, true, "all_failed"]);
  assert.ok(!JSON.stringify(b).includes("advice text"), "no provider text reaches the client");
});

test("H3 all providers down / off / over cap = the rules + helpline path: a fixed fallback body, never an error status", async () => {
  const env = bareEnv(ON);
  await configure(env, [["p1", { daily_cap: 1 }]]);
  const ad = { openai: okAd(GOOD) };
  let r = await classify(env, { now: () => 1e12, adminAdapters: ad });
  assert.equal(r[1], 200);
  r = await classify(env, { now: () => 1e12, adminAdapters: ad });
  assert.deepEqual([r[1], r[0].fallback, r[0].reason], [200, true, "over_cap"]);
  r = await classify(env, { now: () => 1e12, adminAdapters: { openai: hangAd() }, hoochatTimeoutMs: 50 });
  assert.equal(r[0].fallback, true);
  assert.deepEqual(Object.keys(r[0]).sort(), ["fallback", "reason"]);
});

test("H4 the route's own daily cap semantics are unchanged: HOOCHAT_CLASSIFY_DAILY missing / 0 = 429 over_cap; N+1th refused", async () => {
  const env = bareEnv({ HOOCHAT_CLASSIFY: "test" });
  await configure(env, [["p1"]]);
  const ad = { openai: okAd(GOOD) };
  let r = await classify(env, { now: () => 1e12, adminAdapters: ad });
  assert.deepEqual([r[1], r[0].reason], [429, "over_cap"]);
  const e2 = bareEnv({ HOOCHAT_CLASSIFY: "test", HOOCHAT_CLASSIFY_DAILY: "2" });
  await configure(e2, [["p1"]]);
  const st = []; for (let i = 0; i < 3; i++) st.push((await classify(e2, { now: () => 1e12, adminAdapters: ad }))[1]);
  assert.deepEqual(st, [200, 200, 429]);
});

test("H5 end to end through the Worker with the owner's own chain: saved through the admin API, used by the public route, dashboard counts it", async () => {
  DEPS = { adminAdapters: { openai: okAd(CRISIS), gemini: okAd(GOOD) } };
  try {
    const o = await owner(ON);
    const put = async (id, body) => o.call("/ai-admin/providers/" + id, { method: "PUT", body: { ...body, password: PW, totp: await o.fresh() } });
    assert.equal((await put("p1", PROV({ type: "openai" }))).r.status, 200);
    assert.equal((await o.call("/ai-admin/providers/p1/secret", { method: "PUT", body: { key: keyOf("p1"), password: PW, totp: await o.fresh() } })).r.status, 200);
    const rbody = { chain: ["p1"], global_daily_cap: 10, breaker_n: 3, breaker_minutes: 5, password: PW, totp: await o.fresh() };
    const rt = await o.call("/ai-admin/routes/hoochat_classify", { method: "PUT", body: rbody });
    assert.equal(rt.r.status, 200, JSON.stringify(rt.j));
    const res = await o.index.handle(post({ message: "สวัสดีค่ะ" }), o.env, DEPS);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), CRISIS);
    const d = await o.call("/ai-admin/dashboard?days=1");
    assert.equal(d.j.totals.requests, 1); assert.equal(d.j.totals.crisis, 1);
  } finally { DEPS = {}; }
});

// ===================================== I test button + privacy =====================================
test("I1 the test button sends one fixed harmless sample only (nothing from the request), returns a verdict of ok/fail, never provider text", async () => {
  const sp = [];
  DEPS = { adminAdapters: { openai: okAd({ ...GOOD, intent: "none" }, null, sp), gemini: okAd({ ...GOOD, reply: "free text " + CANARY }, null, sp), kimi: badAd("auth", sp) } };
  try {
    const o = await owner();
    const C = await mod("ai/admin-chain.js");
    for (const [id, type] of [["p1", "openai"], ["p2", "gemini"], ["p3", "kimi"]]) {
      await o.call("/ai-admin/providers/" + id, { method: "PUT", body: { ...PROV({ type }), password: PW, totp: await o.fresh() } });
      await o.call("/ai-admin/providers/" + id + "/secret", { method: "PUT", body: { key: keyOf(id), password: PW, totp: await o.fresh() } });
    }
    const t1 = await o.call("/ai-admin/providers/p1/test", { method: "POST", body: { message: CANARY, text: CANARY } });
    assert.equal(t1.r.status, 200, JSON.stringify(t1.j));
    assert.equal(t1.j.ok, true); assert.equal(typeof t1.j.ms, "number");
    assert.ok(sp[0].r.text.includes(C.TEST_SAMPLE) && !sp[0].r.text.includes(CANARY), "only the fixed sample");
    const t2 = await o.call("/ai-admin/providers/p2/test", { method: "POST" });
    assert.equal(t2.j.ok, false); assert.equal(t2.j.reason, "bad_output"); assert.ok(!JSON.stringify(t2.j).includes(CANARY));
    const t3 = await o.call("/ai-admin/providers/p3/test", { method: "POST" });
    assert.deepEqual([t3.j.ok, t3.j.reason], [false, "auth"]);
    assert.deepEqual(Object.keys(t1.j).sort(), ["ms", "ok", "reason"]);
    assert.equal((await o.call("/ai-admin/providers/nope/test", { method: "POST" })).r.status, 404);
    await o.call("/ai-admin/providers/p4", { method: "PUT", body: { ...PROV(), password: PW, totp: await o.fresh() } });
    assert.equal((await o.call("/ai-admin/providers/p4/test", { method: "POST" })).j.reason, "key_missing");
  } finally { DEPS = {}; }
});

test("I2 the test button is rate limited (10 an hour) and does not use the chain's caps or breaker", async () => {
  DEPS = { adminAdapters: { openai: badAd("server_error") } };
  try {
    const o = await owner();
    await o.call("/ai-admin/providers/p1", { method: "PUT", body: { ...PROV({ daily_cap: 0 }), password: PW, totp: await o.fresh() } });
    await o.call("/ai-admin/providers/p1/secret", { method: "PUT", body: { key: keyOf("p1"), password: PW, totp: await o.fresh() } });
    const st = [];
    for (let i = 0; i < 12; i++) st.push((await o.call("/ai-admin/providers/p1/test", { method: "POST" })).r.status);
    assert.deepEqual(st.slice(0, 10), Array(10).fill(200)); assert.equal(st[10], 429);
    const b = await o.env.DB.prepare("SELECT fails FROM ai_admin_breaker WHERE provider_id = 'p1'").first();
    assert.ok(!b || b.fails === 0, "test failures do not trip the breaker of live traffic");
  } finally { DEPS = {}; }
});

test("I3 no message text, key or header value in any log line of a whole run (chain, classify route, admin calls)", async () => {
  const env = bareEnv(ON);
  const S = await mod("ai/admin-store.js");
  const HV = "hdr-" + "Pq".repeat(12);
  const lines = await withLogs(async () => {
    await S.saveProvider(env, "c1", PROV({ type: "custom", base_url: "https://ai.example.org/v1" }));
    await S.saveSecret(env, "c1", { key: keyOf("c1"), headers: { "X-A": HV } });
    await S.saveProvider(env, "p2", PROV({ type: "gemini" })); await S.saveSecret(env, "p2", { key: keyOf("p2") });
    await S.saveRoute(env, "hoochat_classify", { chain: ["c1", "p2"], global_daily_cap: 10, breaker_n: 1, breaker_minutes: 1 });
    for (const a of [throwAd(), badAd("timeout"), okAd({ ...GOOD, x: CANARY }), hangAd()]) {
      await classify(env, { now: () => 1e12, adminAdapters: { custom: a, gemini: okAd(CRISIS) }, hoochatTimeoutMs: 600 });
    }
  });
  const all = lines.join("\n");
  for (const secret of [CANARY, keyOf("c1"), keyOf("p2"), HV, "ข้อความทดสอบ"]) assert.ok(!all.includes(secret), "log leak: " + secret.slice(0, 8));
  assert.ok(/ai\.admin|hoochat\.classify/.test(all), "something is logged (event names only)");
});

// ===================================== J admin page =====================================
const PAGE = () => read("admin/ai.html"), SCRIPT = () => read("admin/ai.js");
test("J1 admin/ai.html: noindex, no external script / style / font / image, only its own script, CSP meta, Thai primary with English labels", () => {
  const h = PAGE();
  assert.match(h, /<meta name="robots" content="[^"]*noindex[^"]*"/i); assert.match(h, /nofollow/i);
  assert.match(h, /<html lang="th"/); assert.match(h, /<title>[^<]*[ก-๙][^<]*<\/title>/);
  assert.match(h, /http-equiv="Content-Security-Policy"/); assert.match(h, /default-src 'none'/); assert.match(h, /connect-src 'self'/); assert.match(h, /script-src 'self'/);
  const srcs = [...h.matchAll(/\s(?:src|href)="([^"]+)"/g)].map(m => m[1]);
  for (const s of srcs) assert.ok(!/^(?:[a-z]+:)?\/\//i.test(s) && !/^https?:/i.test(s), "external reference: " + s);
  assert.deepEqual([...h.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)].map(m => m[1]), ["/admin/ai.js"], "one own script, no CDN");
  assert.ok(!/<script(?![^>]*\ssrc=)[^>]*>[^<]/.test(h), "no inline script");
  for (const w of ["Provider", "Model", "Daily cap", "Fallback", "Test", "Dashboard"]) assert.ok(h.includes(w) || SCRIPT().includes(w), "English label " + w);
  assert.match(h, /[ก-๙]{3,}/);
  assert.match(h, /HTTPS/); assert.match(h, /Cloudflare/); assert.match(h, /localhost/i, "the local-AI note names localhost");
  assert.match(h, /ต่างประเทศ/, "PDPA: text goes abroad");
});

test("J2 the page script: own origin only, textContent not innerHTML, no eval / storage of secrets, key fields cleared, fixed API paths", () => {
  const j = SCRIPT();
  assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(|new Function|importScripts/.test(j));
  assert.ok(!/https?:\/\//.test(j.replace(/\/\/ .*$/gm, "")), "no absolute URL in the script");
  assert.ok(!/localStorage|sessionStorage|indexedDB/.test(j), "nothing is stored in the browser");
  assert.match(j, /\/admin\/api\/ai-admin\//); assert.match(j, /credentials:\s*["']same-origin["']|credentials:\s*["']include["']/); assert.match(j, /X-CSRF-Token/);
  assert.match(j, /\.value\s*=\s*["']{2}/, "secret inputs are cleared after use");
  assert.ok(!/console\.(log|info|debug|warn|error)/.test(j), "nothing is logged");
});

test("J3 the page is not linked from any customer page, nav, sitemap, robots or service worker; not in the public site build", async () => {
  const names = readdirSync(ROOT);
  for (const n of names.filter(n => /\.(html|xml|txt|webmanifest)$/.test(n) || n === "nav.js" || n === "sw.js" || n === "lensiq-config.js" || n === "lensiq-golive.js")) {
    const t = read(n);
    assert.ok(!/admin\/ai(?:\.html|\.js)?\b|ai-admin/.test(t), n + " must not mention the AI admin page");
  }
  assert.ok(!/ai-admin|admin\/ai/.test(read("tools/build-site.mjs")));
  const { ALLOW } = await import(join(ROOT, "tools", "build-site.mjs"));
  for (const f of ["admin/ai.html", "admin/ai.js"]) assert.ok(!ALLOW.some(re => re.test(f)), f + " must not be published with the customer site");
  const crypto = require("node:crypto");
  assert.equal(crypto.createHash("sha256").update(readFileSync(join(ROOT, "nav.js"))).digest("hex").slice(0, 8), "a845a62e", "nav.js bytes untouched");
});

test("J4 the Worker serves the page from its own origin with noindex headers; build-admin copies it; the admin routes are mounted", async () => {
  const { ADMIN_ASSETS, ADMIN_PAGE_HEADERS, handle } = await mod("index.js");
  assert.ok(ADMIN_ASSETS.has("/admin/ai.html") && ADMIN_ASSETS.has("/admin/ai.js"));
  assert.match(read("backend/scripts/build-admin.mjs"), /admin\/ai\.html/); assert.match(read("backend/scripts/build-admin.mjs"), /admin\/ai\.js/);
  assert.match(ADMIN_PAGE_HEADERS["Content-Security-Policy"], /script-src 'self'/);
  const env = { ...createEnv(), ASSETS: { fetch: async u => new Response("<!doctype html>x", { status: 200, headers: { "Content-Type": "text/html" } }) } };
  const r = await handle(new Request("https://admin.example/admin/ai.html"), env, {});
  assert.equal(r.status, 200); assert.match(r.headers.get("X-Robots-Tag") || "", /noindex/); assert.equal(r.headers.get("X-Frame-Options"), "DENY");
});

test("J5 the page works without a network: every call rejects -> the status says so in Thai, nothing throws, no secret field is filled", async () => {
  const els = {};
  const mkEl = id => {
    const el = { id, children: [], attrs: {}, style: {}, value: "", textContent: "", hidden: false, disabled: false, listeners: {},
      classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
      appendChild(c) { this.children.push(c); return c; }, append(...c) { this.children.push(...c); }, replaceChildren(...c) { this.children = c; },
      setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k] ?? null; }, removeAttribute(k) { delete this.attrs[k]; },
      addEventListener(t, f) { (this.listeners[t] = this.listeners[t] || []).push(f); }, remove() {}, focus() {}, reset() {}, close() {}, showModal() {},
      querySelector: () => null, querySelectorAll: () => [] };
    return el;
  };
  const doc = { readyState: "complete", getElementById: id => (els[id] = els[id] || mkEl(id)), createElement: t => mkEl(t),
    createTextNode: t => ({ textContent: String(t) }), querySelector: () => null, querySelectorAll: () => [],
    addEventListener(t, f) { if (t === "DOMContentLoaded") f(); }, body: mkEl("body"), documentElement: mkEl("html") };
  const calls = [];
  const offline = async (u, i) => { calls.push(String(u)); throw new TypeError("Failed to fetch"); };
  const location = { origin: "https://admin.example", href: "https://admin.example/admin/ai.html" };
  const win = { document: doc, location, fetch: offline, addEventListener() {}, setTimeout, clearTimeout };
  win.window = win;
  const errors = [];
  win.onerror = e => errors.push(e);
  vm.runInNewContext(SCRIPT(), { ...win, console: { log() {}, error() {}, warn() {} } });
  await new Promise(r => setTimeout(r, 60));
  assert.ok(calls.length >= 1, "it tried to load the state");
  assert.ok(calls.every(u => u.startsWith("/admin/api/ai-admin/") || u.startsWith("https://admin.example/admin/api/ai-admin/")), "own origin only: " + calls.join(","));
  const status = (els.aiStatus && els.aiStatus.textContent) || "";
  assert.match(status, /[ก-๙]/, "a Thai message is shown: " + JSON.stringify(status));
  assert.equal(errors.length, 0);
  for (const e of Object.values(els)) if (/key|totp|password/i.test(e.id)) assert.equal(e.value, "", e.id);
});

// ===================================== K PDPA =====================================
test("K1 customer notice: the new text names AI service providers abroad in TH / EN / ZH, is marked FOR LAWYER, and the old H3 text is untouched", () => {
  const A = require(join(ROOT, "hoochat", "hoochat-aiclass.js"));
  assert.ok(A.NOTICE_ABROAD, "NOTICE_ABROAD exists");
  assert.match(A.NOTICE_ABROAD.th, /ผู้ให้บริการ AI ในต่างประเทศ/);
  assert.match(A.NOTICE_ABROAD.en, /AI service providers abroad/i);
  assert.ok(/AI/.test(A.NOTICE_ABROAD.zh) && /(境外|国外|海外)/.test(A.NOTICE_ABROAD.zh) && /服务提供商|服务商/.test(A.NOTICE_ABROAD.zh), A.NOTICE_ABROAD.zh);
  for (const l of ["th", "en", "zh"]) {
    assert.ok(A.NOTICE_ABROAD[l].length < 400);
    assert.ok(!/ไม่ถูกเก็บ|not stored|不保存|不存储/i.test(A.NOTICE_ABROAD[l]), "no retention promise that depends on the provider");
  }
  assert.equal(A.NOTICE_ABROAD_FOR_LAWYER, true);
  assert.equal(A.NOTICE.th, "ข้อความของคุณถูกส่งไปประมวลผลเพื่อทำความเข้าใจคำถาม ไม่ถูกเก็บ", "the H3 pinned text is not edited here (parked)");
});

test("K2 per-provider notices name the country; the state API returns them with the types; the Custom type says the owner's server decides", async () => {
  const T = await mod("ai/adapters/admin-types.js");
  const us = ["openai", "anthropic", "xai"], cn = ["deepseek", "dashscope", "kimi", "zai"];
  for (const id of us) assert.match(T.TYPES[id].notice.en + T.TYPES[id].notice.th, /United States|US\b|สหรัฐ/);
  for (const id of cn) assert.match(T.TYPES[id].notice.en + T.TYPES[id].notice.th, /China|Chinese|Singapore|จีน|สิงคโปร์/);
  assert.match(T.TYPES.custom.notice.en, /your own|owner/i);
  for (const id of T.TYPE_IDS) assert.ok(T.TYPES[id].noticeForLawyer === true || T.NOTICE_FOR_LAWYER === true, id + " marked FOR LAWYER");
  const o = await owner();
  const st = (await o.call("/ai-admin/state")).j;
  for (const t of st.types) { assert.ok(t.notice && t.notice.th && t.notice.en && t.notice.zh); assert.ok(t.id && t.label); }
  assert.equal(st.for_lawyer, true);
});

// ===================================== L hygiene =====================================
const NEWFILES = ["backend/src/ai/admin-store.js", "backend/src/ai/admin-chain.js", "backend/src/ai/admin-routes.js", "backend/src/ai/adapters/xai.js", "backend/src/ai/adapters/custom.js",
  "backend/src/ai/adapters/admin-types.js", "backend/migrations/0024_ai_admin.sql", "admin/ai.html", "admin/ai.js", "docs/ADMIN-AI.md"];
test("L1 migration 0024: tables, listed in health.js with probes, no key column in plaintext, rollback note", async () => {
  const f = "backend/migrations/0024_ai_admin.sql";
  assert.ok(existsSync(join(ROOT, f)));
  const sql = read(f);
  for (const t of ["ai_admin_providers", "ai_admin_routes", "ai_admin_usage", "ai_admin_breaker"]) assert.match(sql, new RegExp("CREATE TABLE IF NOT EXISTS " + t + "\\b"));
  assert.match(sql, /key_enc TEXT/); assert.ok(!/\bapi_key\b|\bkey TEXT|secret TEXT/i.test(sql)); assert.match(sql, /Rollback/i);
  const { MIGRATIONS, deepHealth } = await mod("health.js");
  assert.equal(MIGRATIONS.indexOf("0024_ai_admin.sql"), MIGRATIONS.indexOf("0023_beta_feedback.sql") + 1);
  assert.match(read("backend/src/health.js"), /\["0024_ai_admin\.sql",\s*"SELECT [^"]*FROM ai_admin_providers/);
  assert.deepEqual(MIGRATIONS, readdirSync(join(ROOT, "backend", "migrations")).filter(x => x.endsWith(".sql")).sort());
  const h = await deepHealth(createEnv({}));
  assert.equal(h.ok, true, JSON.stringify(h));
});

test("L2 provider names and hosts only under backend/src/ai/adapters/ (the repo lint guard still passes); the new core files are provider-neutral", async () => {
  const { scan } = await import(join(ROOT, "tools", "check-ai-providers.mjs"));
  assert.deepEqual(scan(ROOT), []);
  for (const f of ["backend/src/ai/admin-store.js", "backend/src/ai/admin-chain.js", "backend/src/ai/admin-routes.js"]) {
    const t = read(f);
    assert.ok(!/https?:\/\/[a-z0-9.-]+\.[a-z]{2,}/i.test(t.replace(/^\s*(\/\/|\*).*$/gm, "")), f + " has a URL literal");
    assert.ok(!/\bfetch\s*\(/.test(t), f + " does not call fetch itself");
  }
});

test("L3 no secret-shaped string, phone-shaped digits, e-mail or real host in the new files; no wrangler / CSP / _headers change", () => {
  for (const f of NEWFILES) {
    if (!existsSync(join(ROOT, f))) continue;
    const t = read(f);
    assert.ok(!/\bsk-[A-Za-z0-9_-]{12,}|AIza[0-9A-Za-z_-]{20,}|\bxai-[A-Za-z0-9]{16,}|-----BEGIN [A-Z ]*KEY|eyJ[A-Za-z0-9_-]{30,}\./.test(t), f + " carries a key-shaped string");
    assert.ok(!/(?<![\d.])0\d{8,9}(?![\d.])|\+66\d{8,9}|(?<!\d)\d{3}[- ]\d{3}[- ]\d{4}(?!\d)/.test(t), f + " carries a phone-shaped number");
    assert.ok(!/[\w.+-]+@[\w-]+\.[a-z]{2,}/i.test(t), f + " carries an e-mail address");
  }
  for (const f of ["backend/wrangler.toml", "backend/wrangler.production.toml"]) assert.ok(!/AI_ADMIN|ai_admin|ai-admin/i.test(read(f)), f + " untouched: the owner sets secrets himself");
  assert.ok(!existsSync(join(ROOT, "_headers")) || !/ai-admin|admin\/ai/.test(read("_headers")));
});

test("L4 the docs name the secret, the migration and the commands; no real key in them", () => {
  const d = read("docs/ADMIN-AI.md");
  const words = ["SECRETS_KEK", "wrangler secret put", "0024_ai_admin", "/admin/ai.html", "HOOCHAT_CLASSIFY", "HTTPS", "Cloudflare Tunnel", "FOR LAWYER"];
  for (const w of words) assert.ok(d.includes(w), "docs mention " + w);
  assert.ok(!/\bsk-[A-Za-z0-9_-]{12,}/.test(d));
});

test("L5 no real network call was made by any test above", () => { assert.deepEqual(netCalls, []); });
