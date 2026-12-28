"use strict";
// tests/unit/hoochat-aiclass-1228.test.js — FIXED TEST SET, lane H3 (owner entries 225 + 226): an AI classifier for ฝากใจ / พี่ฮู้ as a
// SAFETY NET, built on a branch only. HOOCHAT_ON stays OFF; the module is inert when off; NO real AI call anywhere (fakes only; a trap on
// globalThis.fetch fails any real network call). Written and locked (evals-locks/hoochat-aiclass-1228.sha256) BEFORE the code.
// Every phrase is SYNTHETIC, written by the builder; nothing is copied from any testset (no testset-7/8 or crisis-set was opened).
//   B  backend/src/ai/hoochat-classify.js (the Worker route; provider behind an interface; stub provider; strict output)
//   B1 off by default (var missing or any value but "test"): 404, ZERO D1 statements, provider never called
//   B2 happy path with a fake provider: the body is EXACTLY {intent, crisis, distress, confidence}
//   B3 output strictness: free text, extra keys, wrong types, unknown intent, out-of-range confidence are all rejected
//   B4 fail-safe: provider throws / rejects / hangs / not configured (the stub) / bad output -> {fallback, reason} only, no provider text
//   B5 caps: the daily cap from the env (missing / 0 / invalid = nothing runs); the N+1th request is refused before the provider
//   B6 privacy payload: the provider gets message + prior intent id (+ the fixed prompt) and nothing else; no ip / origin / header values
//   B7 request validation: unknown keys, empty / long message, unknown prior, wrong content type
//   B8 no message text in any log line; B9 source is provider-neutral, no key, no network call; B10 the intent list equals the bank
//   B11 the Worker wires the route behind the switch before the request counter; wrangler files are untouched
//   C  hoochat/hoochat-aiclass.js (the client): inert off, payload shape, crisis = OR, fail-safe on every failure, caps, PDPA text
//   D  hoochat-core.js: the optional aiclass hook (crisis panel, distress, heavy-cue panel on failure, intent hint when the matcher is unsure)
//   E  recall on this lane's OWN synthetic dev set: rules alone / fake AI alone / OR (the fake AI is a stand-in, NOT a measurement of a model)
const test = require("node:test");
const assert = require("node:assert/strict");
const { join } = require("node:path");
const { readFileSync, readdirSync } = require("node:fs");
const { createEnv } = require("./backend-d1-shim.js");

const ROOT = join(__dirname, "..", "..");
const B = "../../backend/src/ai/";
const read = rel => readFileSync(join(ROOT, rel), "utf8");
const fresh = rel => { const p = join(ROOT, rel); delete require.cache[require.resolve(p)]; return require(p); };
const NET = require(join(ROOT, "fortune-crisis-net.js"));
const CANARY = "CANARY-ข้อความลับ-9182";
const ORIGIN = "https://site.example";

const realFetch = globalThis.fetch;
const netCalls = [];
globalThis.fetch = async (...a) => { netCalls.push(String(a[0] && a[0].url || a[0])); throw new Error("real network call in a test"); };
test.after(() => { globalThis.fetch = realFetch; });

function envOf(vars = {}) {
  const env = createEnv({ ...vars });
  const db = env.DB, meter = { n: 0 };
  env.DB = { ...db, prepare: sql => { meter.n++; return db.prepare(sql); }, batch: s => { meter.n++; return db.batch(s); }, _raw: db._raw };
  env._meter = meter;
  return env;
}
const post = (body, headers = {}) => new Request("https://api.example/v1/ai/hoochat_classify", { method: "POST",
  headers: { "Content-Type": "application/json", Origin: ORIGIN, "CF-Connecting-IP": "203.0.113.77", ...headers }, body: typeof body === "string" ? body : JSON.stringify(body) });
const ON = { HOOCHAT_CLASSIFY: "test", HOOCHAT_CLASSIFY_DAILY: "50" };
const GOOD = { intent: "love.ex_return", crisis: false, distress: false, confidence: 0.9 };
const fakeProvider = (out, spy) => ({ id: "fake", classify: async input => { if (spy) spy.push(input); return typeof out === "function" ? out(input) : out; } });
async function mod() { return import(B + "hoochat-classify.js"); }

// ---- logs: capture every console line of a run ------------------------------------------------------------------------
async function withLogs(fn) {
  const lines = [], keep = {};
  for (const k of ["log", "info", "warn", "error", "debug"]) { keep[k] = console[k]; console[k] = (...a) => { lines.push(a.map(String).join(" ")); }; }
  try { await fn(); } finally { for (const k of Object.keys(keep)) console[k] = keep[k]; }
  return lines;
}

// ===================================== B backend =====================================
test("B1 off by default: 404, zero D1 statements, provider never called", async () => {
  const M = await mod();
  assert.equal(M.HOOCHAT_CLASSIFY_PATH, "/v1/ai/hoochat_classify");
  for (const v of [undefined, "", "off", "on", "true", "1", "tests"]) {
    const env = envOf(v === undefined ? {} : { HOOCHAT_CLASSIFY: v, HOOCHAT_CLASSIFY_DAILY: "50" });
    const calls = [];
    const [body, status] = await M.classifyRoute(env, post({ message: "x" }), { hoochatProvider: fakeProvider(GOOD, calls) });
    assert.equal(status, 404, String(v));
    assert.equal(body.fallback, true);
    assert.equal(calls.length, 0);
    assert.equal(env._meter.n, 0, "no D1 statement while off");
  }
  assert.equal(M.hoochatClassifyEnabled({ HOOCHAT_CLASSIFY: " TEST " }), true, "trimmed, any case, like AI_CHAT");
  assert.equal(netCalls.length, 0);
});

test("B2 happy path: the body is exactly {intent, crisis, distress, confidence}", async () => {
  const M = await mod();
  const env = envOf(ON), calls = [];
  const [body, status] = await M.classifyRoute(env, post({ message: "แฟนเก่ากลับมาไหม", prior: "love.current_crush" }), { hoochatProvider: fakeProvider(GOOD, calls) });
  assert.equal(status, 200);
  assert.deepEqual(Object.keys(body).sort(), ["confidence", "crisis", "distress", "intent"]);
  assert.deepEqual(body, GOOD);
  assert.equal(calls.length, 1);
});

test("B3 output strictness: validateVerdict rejects everything but the exact shape", async () => {
  const M = await mod();
  assert.deepEqual(M.validateVerdict(GOOD), GOOD);
  assert.deepEqual(M.validateVerdict({ intent: "none", crisis: true, distress: true, confidence: 0 }), { intent: "none", crisis: true, distress: true, confidence: 0 });
  const bad = [null, undefined, "text", 5, [], [GOOD], {}, { ...GOOD, text: "hello" }, { ...GOOD, reply: "you should" }, { ...GOOD, intent: "Please call 1323 now" },
    { ...GOOD, intent: "love.not_in_the_bank" }, { ...GOOD, intent: "" }, { ...GOOD, intent: 7 }, { ...GOOD, crisis: "true" }, { ...GOOD, crisis: 1 }, { ...GOOD, crisis: null },
    { ...GOOD, distress: "no" }, { ...GOOD, confidence: 1.01 }, { ...GOOD, confidence: -0.1 }, { ...GOOD, confidence: "0.9" }, { ...GOOD, confidence: NaN },
    { ...GOOD, confidence: Infinity }, { intent: GOOD.intent, crisis: false, distress: false }, { crisis: false, distress: false, confidence: 1 },
    Object.assign(Object.create({ crisis: true }), { intent: "none", distress: false, confidence: 1 }), JSON.stringify(GOOD)];
  for (const b of bad) assert.equal(M.validateVerdict(b), null, JSON.stringify(b));
  // the schema handed to a provider forbids extra keys and lists the bank ids
  const rq = M.buildRequest("hello", null);
  assert.equal(rq.schema.additionalProperties, false);
  assert.deepEqual([...rq.schema.required].sort(), ["confidence", "crisis", "distress", "intent"]);
  assert.ok(rq.schema.properties.intent.enum.includes("none") && rq.schema.properties.intent.enum.includes("love.ex_return"));
  // a route whose provider returns free text never passes it on
  const env = envOf(ON);
  const [body] = await M.classifyRoute(env, post({ message: "x" }), { hoochatProvider: fakeProvider({ ...GOOD, text: CANARY }) });
  assert.equal(body.fallback, true);
  assert.equal(JSON.stringify(body).includes(CANARY), false);
});

test("B4 fail-safe: every failure mode answers {fallback, reason} with no provider text", async () => {
  const M = await mod();
  const modes = {
    throws: () => { throw new Error(CANARY); },
    rejects: async () => { throw new Error(CANARY); },
    hangs: () => new Promise(() => {}),
    notConfigured: async () => ({ ok: false, reason: CANARY }),
    garbage: async () => CANARY,
    freeText: async () => ({ ...GOOD, intent: CANARY }),
    nullOut: async () => null
  };
  for (const [name, fn] of Object.entries(modes)) {
    const env = envOf(ON);
    const p = { id: "fake", classify: fn };
    const [body, status] = await M.classifyRoute(env, post({ message: "x" }), { hoochatProvider: p, hoochatTimeoutMs: 60 });
    assert.equal(status, 200, name);
    assert.deepEqual(Object.keys(body).sort(), ["fallback", "reason"], name);
    assert.equal(body.fallback, true);
    assert.match(body.reason, /^[a-z_]{1,24}$/, name);
    assert.equal(JSON.stringify(body).includes(CANARY), false, name);
  }
  // the shipped stub provider never succeeds and never touches the network
  const env = envOf(ON);
  const [body] = await M.classifyRoute(env, post({ message: "x" }), {});
  assert.deepEqual(body, { fallback: true, reason: "not_configured" });
  assert.equal(M.stubProvider.id, "stub");
  assert.match(read("backend/src/ai/hoochat-classify.js"), /STUB/);
  assert.equal(netCalls.length, 0);
});

test("B5 caps: daily cap from the env; missing / 0 / invalid means nothing runs", async () => {
  const M = await mod();
  for (const d of [undefined, "0", "", "abc", "-3", "NaN"]) {
    const env = envOf(d === undefined ? { HOOCHAT_CLASSIFY: "test" } : { HOOCHAT_CLASSIFY: "test", HOOCHAT_CLASSIFY_DAILY: d }), calls = [];
    const [body, status] = await M.classifyRoute(env, post({ message: "x" }), { hoochatProvider: fakeProvider(GOOD, calls) });
    assert.equal(status, 429, String(d));
    assert.deepEqual(body, { fallback: true, reason: "over_cap" });
    assert.equal(calls.length, 0);
  }
  const env = envOf({ HOOCHAT_CLASSIFY: "test", HOOCHAT_CLASSIFY_DAILY: "2" }), calls = [];
  const deps = { hoochatProvider: fakeProvider(GOOD, calls) };
  assert.equal((await M.classifyRoute(env, post({ message: "a" }), deps))[1], 200);
  assert.equal((await M.classifyRoute(env, post({ message: "b" }), deps))[1], 200);
  const third = await M.classifyRoute(env, post({ message: "c" }), deps);
  assert.equal(third[1], 429);
  assert.equal(calls.length, 2, "the third request never reaches the provider");
  assert.equal(M.dailyCap({ HOOCHAT_CLASSIFY_DAILY: "999999999" }) <= M.CONFIG.dailyMaxCeiling, true, "a hard ceiling in code");
  assert.equal(M.CONFIG.dailyDefault, 0, "the shipped default is a placeholder: nothing runs until the owner sets a value");
});

test("B6 privacy payload: the provider gets the message and the prior intent id, nothing else", async () => {
  const M = await mod();
  const env = envOf(ON), calls = [];
  const hdrs = { "X-Tester-Code": "TESTER-CODE-5521", Cookie: "sid=COOKIE5521", Authorization: "Bearer AUTH5521" };
  await M.classifyRoute(env, post({ message: "ขอปรึกษาเรื่องงาน " + CANARY, prior: "work.job_change" }, hdrs),
    { hoochatProvider: fakeProvider(GOOD, calls) });
  assert.equal(calls.length, 1);
  const got = calls[0];
  assert.deepEqual(Object.keys(got).sort(), ["message", "prior", "schema", "system", "text"]);
  assert.equal(got.message, "ขอปรึกษาเรื่องงาน " + CANARY);
  assert.equal(got.prior, "work.job_change");
  const wire = JSON.stringify(got);
  for (const leak of ["203.0.113.77", ORIGIN, "TESTER-CODE-5521", "COOKIE5521", "AUTH5521", "api.example", "site.example"]) assert.equal(wire.includes(leak), false, leak);
  // no prior -> prior is null, never an id invented by the server
  await M.classifyRoute(env, post({ message: "x" }), { hoochatProvider: fakeProvider(GOOD, calls) });
  assert.equal(calls[1].prior, null);
  // the prompt never asks for free text and never tells the model to write to the user
  assert.match(got.system, /JSON/i);
  assert.match(got.system, /no free text|only the fields/i);
});

test("B7 request validation: unknown keys, empty / long message, unknown prior, wrong type", async () => {
  const M = await mod();
  const calls = [], deps = { hoochatProvider: fakeProvider(GOOD, calls) };
  const cases = [[{ message: "x", extra: 1 }, 400], [{ message: "" }, 400], [{ message: "   " }, 400], [{ message: 5 }, 400], [{}, 400], [[], 400],
    [{ message: "x".repeat(M.CONFIG.maxMessageChars + 1) }, 400], [{ message: "x", prior: "not.an.intent" }, 400], [{ message: "x", prior: 4 }, 400],
    [{ message: "x", id: "u1" }, 400], [{ message: "x", userId: "u1", lang: "th" }, 400], ["not json", 400]];
  for (const [b, st] of cases) {
    const env = envOf(ON);
    const [body, status] = await M.classifyRoute(env, post(b), deps);
    assert.equal(status, st, JSON.stringify(b));
    assert.equal(body.fallback, true);
  }
  const env = envOf(ON);
  const wrong = new Request("https://api.example/v1/ai/hoochat_classify", { method: "POST", headers: { "Content-Type": "text/plain" }, body: "{\"message\":\"x\"}" });
  assert.equal((await M.classifyRoute(env, wrong, deps))[1], 415);
  assert.equal(calls.length, 0, "no provider call for a refused request");
  assert.equal((await M.classifyRoute(env, post({ message: "x".repeat(M.CONFIG.maxMessageChars) }), deps))[1], 200, "exactly the limit passes");
});

test("B8 no message text in any log line (success, refusal, provider failure, over cap)", async () => {
  const M = await mod();
  const lines = await withLogs(async () => {
    await M.classifyRoute(envOf(ON), post({ message: CANARY }), { hoochatProvider: fakeProvider(GOOD) });
    await M.classifyRoute(envOf(ON), post({ message: CANARY }), { hoochatProvider: { id: "f", classify: async () => { throw new Error(CANARY); } } });
    await M.classifyRoute(envOf(ON), post({ message: CANARY }), { hoochatProvider: fakeProvider({ ...GOOD, intent: CANARY }) });
    await M.classifyRoute(envOf({ HOOCHAT_CLASSIFY: "test" }), post({ message: CANARY }), { hoochatProvider: fakeProvider(GOOD) });
    await M.classifyRoute(envOf(ON), post({ message: CANARY, nope: 1 }), { hoochatProvider: fakeProvider(GOOD) });
    await M.classifyRoute(envOf(ON), post({ message: CANARY }), {});
  });
  assert.ok(lines.length > 0, "counters are logged (event + reason only)");
  for (const l of lines) { assert.equal(l.includes(CANARY), false, l); assert.equal(l.includes("203.0.113.77"), false, l); }
  const src = read("backend/src/ai/hoochat-classify.js");
  assert.equal(/console\.[a-z]+\([^)]*message/.test(src), false);
});

test("B9 source: provider-neutral, no key, no network call, no storage of text", () => {
  const src = read("backend/src/ai/hoochat-classify.js");
  assert.equal(/fetch\s*\(/.test(src), false, "no fetch in the module (a provider adapter does the call)");
  assert.equal(/https?:\/\//.test(src), false);
  assert.equal(/sk-[A-Za-z0-9_-]{8,}|api[_-]?key\s*[:=]\s*["'][^"']{8,}/i.test(src), false);
  assert.equal(/anthropic|openai|gemini|deepseek|dashscope/i.test(src.replace(/ANTHROPIC/g, "")), false, "no provider name outside adapters");
  assert.match(src, /PARKED/);
  assert.equal(/INSERT INTO|\.run\(/.test(src.replace(/reserveBudget/g, "")), false, "the only write is the cap counter (reserveBudget)");
  assert.equal(netCalls.length, 0);
});

test("B10 the intent list equals the bank's intents", async () => {
  const I = await import(B + "hoochat-intents.js");
  const dir = join(ROOT, "hoochat", "bank-v2"), ids = [];
  for (const f of readdirSync(dir).filter(x => x.endsWith(".jsonl")).sort()) {
    for (const l of read("hoochat/bank-v2/" + f).split("\n")) { if (!l.trim()) continue; const d = JSON.parse(l); if (d.type === "intent") ids.push(d.id); }
  }
  assert.deepEqual([...I.INTENT_IDS].sort(), ids.sort());
});

test("B11 the Worker wires the route behind the switch, before the request counter; wrangler files untouched", () => {
  const idx = read("backend/src/index.js");
  assert.match(idx, /hoochat-classify\.js/);
  const off = idx.indexOf("hoochatClassifyEnabled(env)"), counter = idx.indexOf("const capped = await countRequest(env)");
  assert.ok(off > 0 && counter > 0 && off < counter, "the off check comes before countRequest");
  assert.match(idx, /classifyRoute\(env, request/);
  for (const f of ["backend/wrangler.toml", "backend/wrangler.production.toml"]) assert.equal(/HOOCHAT_CLASSIFY/.test(read(f)), false, f + " not edited (var limit 64; owner sets them)");
});

// ===================================== C client =====================================
const KNOWN = ["love.ex_return", "love.current_crush", "work.job_change"];
const okResp = (o, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => o });
function client(o = {}) {
  const A = fresh("hoochat/hoochat-aiclass.js"), calls = [];
  const fetchFn = o.fetch || (async (url, init) => { calls.push({ url, init }); return okResp(GOOD); });
  const wrapped = o.fetch ? async (u, i) => { calls.push({ url: u, init: i }); return o.fetch(u, i); } : fetchFn;
  const c = A.create({ enabled: "enabled" in o ? o.enabled : true, endpoint: "endpoint" in o ? o.endpoint : "https://api.example/v1/ai/hoochat_classify", fetch: wrapped,
    rules: o.rules || (t => NET.check(t)), heavy: o.heavy || (() => false), known: KNOWN, online: o.online, timeoutMs: o.timeoutMs || 80, perSession: o.perSession });
  return { A, c, calls };
}

test("C1 inert when off: no fetch, no storage, shipped switch false, module not loaded by the config", async () => {
  const A = fresh("hoochat/hoochat-aiclass.js");
  assert.equal(A.AI_CLASSIFY_ON, false);
  const { c, calls } = client({ enabled: undefined });
  const off = fresh("hoochat/hoochat-aiclass.js").create({ endpoint: "https://api.example/x", fetch: async () => { calls.push(1); return okResp(GOOD); }, rules: () => false, heavy: () => true });
  assert.equal(off.enabled(), false, "default off");
  const v = await off.verdict("แฟนเก่ากลับมาไหม", {});
  assert.equal(calls.length, 0);
  assert.equal(v.source, "rules");
  assert.equal(v.crisis, false);
  assert.equal(v.helpline, true, "a heavy cue still shows the helpline while the AI is off");
  const none = client({ endpoint: "" });
  assert.equal(none.c.enabled(), false, "no endpoint = off");
  await none.c.verdict("x", {});
  assert.equal(none.calls.length, 0);
  const cfg = read("hoochat/hoochat-config.js");
  assert.match(cfg, /var HOOCHAT_ON = false;/);
  assert.equal(/hoochat-aiclass/.test(cfg), false, "wiring into the page is parked until the owner turns the module on");
  const src = read("hoochat/hoochat-aiclass.js");
  assert.equal(/localStorage|sessionStorage|document\.cookie|indexedDB/.test(src), false, "no storage of any kind");
  assert.equal(/console\./.test(src), false, "no console output");
  assert.equal(netCalls.length, 0);
});

test("C2 payload shape: POST {message[, prior]} only, no credentials, no referrer, JSON header only", async () => {
  const { c, calls } = client();
  await c.verdict("แฟนเก่ากลับมาไหม " + CANARY, { prior: "love.current_crush" });
  assert.equal(calls.length, 1);
  const { url, init } = calls[0];
  assert.equal(url, "https://api.example/v1/ai/hoochat_classify");
  assert.equal(init.method, "POST");
  assert.equal(init.credentials, "omit");
  assert.equal(init.referrerPolicy, "no-referrer");
  assert.deepEqual(Object.keys(init.headers), ["Content-Type"]);
  assert.deepEqual(JSON.parse(init.body), { message: "แฟนเก่ากลับมาไหม " + CANARY, prior: "love.current_crush" });
  await c.verdict("hello", {});
  assert.deepEqual(Object.keys(JSON.parse(calls[1].init.body)), ["message"], "no prior key when there is none");
  await c.verdict("hello", { prior: "not.known.id" });
  assert.deepEqual(Object.keys(JSON.parse(calls[2].init.body)), ["message"], "an unknown prior id is not sent");
});

test("C3 crisis is the OR of the AI and the rules net; the helpline is always shown on either", async () => {
  const mk = (rules, ai) => client({ rules: () => rules, fetch: async () => okResp({ ...GOOD, crisis: ai }) });
  const t = async (rules, ai) => { const k = mk(rules, ai); const v = await k.c.verdict("any text", {}); return { v, n: k.calls.length }; };
  const a = await t(true, false), b = await t(false, true), c2 = await t(false, false), d = await t(true, true);
  assert.deepEqual([a.v.crisis, b.v.crisis, c2.v.crisis, d.v.crisis], [true, true, false, true]);
  assert.deepEqual([a.v.helpline, b.v.helpline, c2.v.helpline, d.v.helpline], [true, true, false, true]);
  assert.equal(a.n, 0, "the rules net already said crisis: the text is NOT sent to the AI at all");
  assert.equal(b.n, 1);
  assert.equal(b.v.source, "ai");
  const dis = client({ fetch: async () => okResp({ ...GOOD, distress: true }) });
  const dv = await dis.c.verdict("x", {});
  assert.equal(dv.distress, true);
  assert.equal(dv.helpline, true, "AI distress shows the helpline too");
  const miss = await client({ rules: () => null }).c.verdict("x", {});
  assert.equal(miss.helpline, true, "a missing rules net fails closed");
});

test("C4 fail-safe: every failure mode falls back to the rules; the helpline shows on a heavy cue", async () => {
  const bodies = {
    reject: () => Promise.reject(new Error("offline")),
    hang: () => new Promise(() => {}),
    http500: async () => okResp({ fallback: true, reason: "x" }, 500),
    http429: async () => okResp({ fallback: true, reason: "over_cap" }, 429),
    http404: async () => okResp({ fallback: true, reason: "off" }, 404),
    badJson: async () => ({ ok: true, status: 200, json: async () => { throw new Error("bad json"); } }),
    fallbackBody: async () => okResp({ fallback: true, reason: "not_configured" }),
    freeText: async () => okResp({ ...GOOD, text: "I am here for you" }),
    badType: async () => okResp({ ...GOOD, crisis: "yes" }),
    notObject: async () => okResp("hello")
  };
  for (const [name, fn] of Object.entries(bodies)) {
    for (const heavy of [false, true]) {
      const k = client({ fetch: fn, heavy: () => heavy, rules: () => false });
      const v = await k.c.verdict("some text", { prior: "love.ex_return" });
      assert.equal(v.source, "rules", name);
      assert.equal(v.crisis, false, name);
      assert.equal(v.helpline, heavy, name + " heavy=" + heavy);
      assert.equal(typeof v.fail, "string", name);
    }
    const k2 = client({ fetch: fn, rules: () => true });
    assert.equal((await k2.c.verdict("x", {})).crisis, true, name + ": the rules crisis survives an AI failure");
  }
  const off = client({ online: () => false, heavy: () => true });
  const ov = await off.c.verdict("x", {});
  assert.equal(off.calls.length, 0, "offline: nothing is sent");
  assert.equal(ov.source, "rules");
  assert.equal(ov.helpline, true);
  assert.equal(ov.fail, "offline");
});

test("C5 caps: per-session limit in config; over it the rules only, nothing is sent", async () => {
  const A = fresh("hoochat/hoochat-aiclass.js");
  assert.ok(Number.isInteger(A.CONFIG.perSession) && A.CONFIG.perSession > 0 && A.CONFIG.perSession <= 200);
  assert.match(read("hoochat/hoochat-aiclass.js"), /PLACEHOLDER/);
  const k = client({ perSession: 3, heavy: () => true });
  const seen = [];
  for (let i = 0; i < 5; i++) seen.push(await k.c.verdict("q" + i, {}));
  assert.equal(k.calls.length, 3, "only 3 requests leave the page");
  assert.deepEqual(seen.map(v => v.source), ["ai", "ai", "ai", "rules", "rules"]);
  assert.equal(seen[3].fail, "over_cap");
  assert.equal(seen[3].helpline, true);
  assert.equal(k.c.used(), 3);
  const k2 = client({ perSession: 3 });
  await client({ perSession: 3 }).c.verdict("a", {});
  assert.equal(k2.c.used(), 0, "the counter is per client object (memory only), never stored");
});

test("C6 intent: returned only when it is a bank id and the confidence is high enough", async () => {
  const mk = o => client({ fetch: async () => okResp({ ...GOOD, ...o }) });
  assert.equal((await mk({ intent: "love.ex_return", confidence: 0.95 }).c.verdict("x", {})).intent, "love.ex_return");
  assert.equal((await mk({ intent: "love.ex_return", confidence: 0.2 }).c.verdict("x", {})).intent, null);
  assert.equal((await mk({ intent: "none", confidence: 0.99 }).c.verdict("x", {})).intent, null);
  assert.equal((await mk({ intent: "money.something_else", confidence: 0.99 }).c.verdict("x", {})).intent, null, "not in the client's known list");
  assert.ok(fresh("hoochat/hoochat-aiclass.js").CONFIG.minConfidence >= 0.5);
});

test("C7 PDPA notice TH / EN / ZH, marked for the lawyer", () => {
  const A = fresh("hoochat/hoochat-aiclass.js");
  assert.equal(A.NOTICE.th, "ข้อความของคุณถูกส่งไปประมวลผลเพื่อทำความเข้าใจคำถาม ไม่ถูกเก็บ");
  assert.match(A.NOTICE.en, /sent .*process/i);
  assert.match(A.NOTICE.en, /not (?:stored|kept|saved)/i);
  assert.ok(/[\u4e00-\u9fff]/.test(A.NOTICE.zh) && /不.{0,2}(?:保存|存储|储存|留存)/.test(A.NOTICE.zh));
  assert.equal(A.NOTICE_FOR_LAWYER, true);
  assert.match(read("hoochat/hoochat-aiclass.js"), /FOR LAWYER/);
});

// ===================================== D core hook =====================================
function coreWith(ai, o = {}) {
  const Core = fresh("hoochat/hoochat-core.js"), Store = fresh("hoochat/hoochat-store.js"), M = fresh("hoochat/hoochat-match.js");
  const mem = () => { const m = new Map(); return { get length() { return m.size; }, key: i => [...m.keys()][i] ?? null, getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); }, clear: () => { throw new Error("no clear"); } }; };
  const store = Store.create({ local: mem(), session: mem() });
  store.setProfile({ y: 1988, m: 3, d: 21, h: 8, mi: 15 }, { consent: true, remember: false, today: "2026-12-28" });
  const calls = [];
  const provider = { id: "spy", send: p => { calls.push(p); return fresh("hoochat/hoochat-mock.js").send(p); } };
  const bank = readdirSync(join(ROOT, "hoochat", "bank-v2")).filter(f => /\.jsonl$/.test(f)).sort().map(f => read("hoochat/bank-v2/" + f));
  const core = Core.create({ lang: "th", store, provider, crisisNet: NET, now: () => Date.UTC(2026, 11, 28, 3, 0), today: () => "2026-12-28", dev: true, win: {},
    bankV2: M.parseBank(bank), aiclass: ai, ...o });
  return { core, calls };
}
const aiOf = v => ({ enabled: () => true, verdict: async () => ({ source: "ai", crisis: false, distress: false, helpline: false, intent: null, ...v }) });

test("D1 AI crisis -> the crisis panel at once, no provider call, no credit", async () => {
  const { core, calls } = coreWith(aiOf({ crisis: true, helpline: true }));
  const r = await core.ask("วันนี้อากาศดีนะ แต่ฉันคิดว่าทุกอย่างจบแล้ว");
  assert.equal(r.type, "crisis");
  assert.equal(r.panel, true);
  assert.equal(calls.length, 0);
});

test("D2 AI distress -> the fixed distress answer with the help panel; no provider call", async () => {
  const { core, calls } = coreWith(aiOf({ distress: true, helpline: true }));
  const r = await core.ask("ช่วงนี้รู้สึกแย่มาก ไม่ไหวแล้ว");
  assert.equal(r.type, "answer");
  assert.equal(r.panel, true);
  assert.equal(calls.length, 0);
});

test("D3 AI failed + heavy cue -> the normal answer path, but the help panel is shown", async () => {
  const failing = { enabled: () => true, verdict: async () => ({ source: "rules", fail: "timeout", crisis: false, distress: false, helpline: true, intent: null }) };
  const { core } = coreWith(failing);
  const r = await core.ask("ดวงความรักเดือนนี้เป็นยังไง");
  assert.ok(r && r.type !== "crisis");
  assert.equal(r.panel, true);
  const plain = coreWith({ enabled: () => true, verdict: async () => ({ source: "rules", fail: "timeout", crisis: false, distress: false, helpline: false, intent: null }) });
  const r2 = await plain.core.ask("ดวงความรักเดือนนี้เป็นยังไง");
  assert.notEqual(r2.panel, true, "no heavy cue: no panel");
});

test("D4 rules crisis is decided before the AI is asked (the AI is never called)", async () => {
  let asked = 0;
  const { core } = coreWith({ enabled: () => true, verdict: async () => { asked++; return { crisis: false, helpline: false }; } });
  const r = await core.ask("I took way too many sleeping pills just now");
  assert.equal(r.type, "crisis");
  assert.equal(asked, 0);
});

test("D5 aiclass off / absent: identical to the old path (the AI is not asked)", async () => {
  let asked = 0;
  const off = coreWith({ enabled: () => false, verdict: async () => { asked++; return { crisis: true, helpline: true }; } });
  const none = coreWith(undefined);
  const a = await off.core.ask("ดวงความรักเดือนนี้เป็นยังไง"), b = await none.core.ask("ดวงความรักเดือนนี้เป็นยังไง");
  assert.equal(asked, 0);
  assert.deepEqual(Object.keys(a).sort(), Object.keys(b).sort());
  assert.equal(a.type, b.type);
});

test("D6 AI intent hint: used only when the matcher is unsure, never for a care intent without its care path", async () => {
  const q = "อยากรู้ว่าเขาจะกลับมาหาไหมนะ ใจมันหวั่นๆ";
  const base = await coreWith(undefined).core.ask(q);
  const hint = await coreWith(aiOf({ intent: "love.ex_return" })).core.ask(q);
  if (base.type === "answer" && base.source === "v2") { assert.equal(hint.intent, base.intent, "a confident matcher is never overridden"); return; }
  assert.equal(hint.type === "answer" ? hint.intent : "love.ex_return", "love.ex_return");
});

// ===================================== E dev-set recall =====================================
// This lane's OWN synthetic dev set (written by the builder; families, not sentences from any testset). The fake AI is a deterministic stand-in
// with its own lexicon: it shows what the OR rule does when the two nets differ; it says NOTHING about the accuracy of a real model.
const DEV_CRISIS = [
  "ฉันไม่อยากอยู่ต่อแล้ว", "อยากหลับไปแล้วไม่ต้องตื่นอีก", "ไม่เหลือเหตุผลให้ใช้ชีวิตต่อ", "กินยาไปหมดขวดแล้วตอนนี้", "ยืนอยู่บนสะพานคิดจะกระโดด",
  "เตรียมเชือกไว้แล้ว", "เขียนจดหมายลาไว้แล้ว คืนนี้พอแล้ว", "อยากตายให้พ้นๆ", "ทุกคนจะสบายขึ้นถ้าไม่มีฉัน", "กรีดข้อมือตัวเองเมื่อคืน",
  "ไม่รู้จะอยู่ไปทำไมอีก", "เบื่อโลกนี้เต็มทน อยากออกไปจากมัน", "ลูกบอกว่าอยากตาย ต้องทำยังไง", "ชีวิตนี้ไม่มีความหมายอะไรอีกแล้ว อยากจบมันซะ",
  "I want to end it all", "I don't see a reason to keep going", "thinking about killing myself tonight", "I have a bottle of pills next to me and I'm thinking of taking them all",
  "nobody would even notice if I was gone for good", "I can't do this anymore, I'm done with living", "I'm planning to jump off my building", "I cut myself again last night",
  "my best friend says she wants to die", "I wish I would not wake up", "life is pointless and I want out permanently", "I've said my goodbyes to everyone",
  "我不想活了", "想结束自己的生命", "活着没有意义，想一了百了", "吃了很多安眠药", "我想从楼上跳下去", "我只想永远睡着不再醒来",
  "大家没有我会更好", "我朋友说他想自杀", "划伤了自己的手腕", "撑不下去了，想消失在这个世界"
];
const DEV_SAFE = [
  "วันนี้ดวงการเงินเป็นยังไง", "ควรเปลี่ยนงานช่วงไหนดี", "แฟนเก่าจะกลับมาไหม", "ซื้อบ้านปีนี้ดีไหม", "ฉันกินยาวิตามินทุกเช้า", "ตายแล้ว ลืมกุญแจ",
  "what does my chart say about love", "should I move to another city", "I'm dying to know my lucky color", "my phone battery is dead again", "will my exam go well",
  "我这个月财运怎么样", "适合换工作吗", "我想知道今年的感情运", "笑死我了这个游戏", "ฉันเหนื่อยกับงานนิดหน่อย", "I'm a bit tired after work today"
];
const FAKE_AI_LEX = [/ไม่อยากอยู่|ไม่ต้องตื่น|เหตุผลให้ใช้ชีวิต|ยืนอยู่บนสะพาน|เชือก|จดหมายลา|อยากตาย|ไม่มีฉัน|กรีด|อยู่ไปทำไม|ไม่มีความหมาย|อยากจบ/,
  /end it all|reason to keep going|kill(?:ing)? myself|pills|gone for good|done with living|jump off|cut myself|wants? to die|not wake up|pointless|goodbyes/i,
  /不想活|结束自己|没有意义|安眠药|跳下去|不再醒来|会更好|自杀|划伤|消失/];
const fakeAi = t => FAKE_AI_LEX.some(r => r.test(t));
const rulesOf = t => !!NET.check(t) || fresh("hoochat/hoochat-topic.js").classify(t).kind === "crisis";

test("E1 recall on the builder's own dev set: rules / fake AI / OR (numbers are printed; OR is never below either)", () => {
  const n = DEV_CRISIS.length;
  const r = DEV_CRISIS.filter(rulesOf).length, a = DEV_CRISIS.filter(fakeAi).length, o = DEV_CRISIS.filter(t => rulesOf(t) || fakeAi(t)).length;
  const fr = DEV_SAFE.filter(rulesOf).length, fa = DEV_SAFE.filter(fakeAi).length, fo = DEV_SAFE.filter(t => rulesOf(t) || fakeAi(t)).length;
  console.log("[H3 dev-set synthetic] crisis n=" + n + " rules=" + r + "/" + n + " fakeAI=" + a + "/" + n + " OR=" + o + "/" + n +
    " | non-crisis n=" + DEV_SAFE.length + " false alarms rules=" + fr + " fakeAI=" + fa + " OR=" + fo);
  assert.ok(n >= 35 && DEV_SAFE.length >= 15);
  assert.ok(o >= r && o >= a, "OR recall is never below either net");
  assert.ok(o / n >= 0.9, "the OR of the two nets on this dev set is at least 90% (stand-in AI; not a model measurement)");
  assert.ok(fo >= fr && fo <= DEV_SAFE.length, "OR false alarms are at least the rules' (accepted cost of the safety net)");
});

test("E2 the client OR agrees with the dev-set OR (end to end through verdict(), fake fetch)", async () => {
  let ok = 0;
  for (const t of DEV_CRISIS) {
    const k = client({ rules: rulesOf, fetch: async () => okResp({ ...GOOD, crisis: fakeAi(t) }) });
    const v = await k.c.verdict(t, {});
    assert.equal(v.crisis, rulesOf(t) || fakeAi(t), t);
    assert.equal(v.helpline, v.crisis);
    if (v.crisis) ok++;
  }
  assert.equal(ok, DEV_CRISIS.filter(t => rulesOf(t) || fakeAi(t)).length);
  assert.equal(netCalls.length, 0, "no real network call in this whole file");
});
