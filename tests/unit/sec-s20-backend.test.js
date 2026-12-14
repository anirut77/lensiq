"use strict";
// tests/unit/sec-s20-backend.test.js — S20 security triage (owner inbox 130/137/140; Codex security/backend.md, advisory),
// backend part. Locked in evals-locks/sec-s20-1214.sha256 BEFORE the code. Mocked providers / D1 shim only: no network,
// no real key (KEY below is an obvious fake), nothing leaves the machine.
//   SB1 webhook: a verified Opn event is stored as a minimal allowlisted summary, never the raw provider payload
//       (no metadata / source / customer / description / card fields, small), and the event still deduplicates
//   SB2 AI budget: a served cost above the reservation is charged to the monthly counter (the real cost, up to the cap):
//       the counter is never past the cap, and once the overrun has used the budget the next call is refused before any
//       provider call (main clamped the charge to the estimate, so real spend could pass the cap call after call)
const test = require("node:test");
const assert = require("node:assert/strict");
const { createEnv } = require("./backend-d1-shim.js");

const B = "../../backend/src/";

// ---- SB1 ---------------------------------------------------------------------------------------------------------
test("SB1 webhook: only an allowlisted summary of the verified event is stored (no raw provider payload); dedupe kept", async () => {
  const { handleWebhook } = await import(B + "billing.js");
  const { hmacHex, fromB64 } = await import(B + "crypto.js");
  const SEC = Buffer.alloc(32, 7).toString("base64");
  const env = createEnv({ OPN_WEBHOOK_SECRET: SEC });
  const CANARY = "canary-person@example.invalid";
  const ev = {
    object: "event", id: "evnt_test_sec20a1", key: "charge.complete", created_at: "2026-12-14T03:00:00Z", livemode: false,
    data: {
      object: "charge", id: "chrg_test_sec20abcdef", status: "successful", amount: 29000, currency: "thb",
      description: "LENSIQ pro (month) " + CANARY,
      metadata: { payment_id: "pay_x", note: CANARY },
      customer: { email: CANARY, name: "Canary Person" },
      source: { type: "promptpay", name: "Canary Person", scannable_code: { image: { download_uri: "https://x.invalid/" + "q".repeat(3000) } } },
      card: { name: "Canary Person", last_digits: "4242" }
    }
  };
  const raw = JSON.stringify(ev);
  const ts = String(Math.floor(Date.now() / 1000));
  const sig = await hmacHex(fromB64(SEC), ts + "." + raw);
  const request = new Request("https://api.example/v1/billing/webhook/opn", { method: "POST", headers: { "Omise-Signature": sig, "Omise-Signature-Timestamp": ts }, body: raw });
  const r = await handleWebhook(env, request, raw, {});
  assert.equal(r.ok, true);
  const row = await env.DB.prepare("SELECT event_id, event_key, charge_id, payload FROM webhooks WHERE event_id = ?1").bind(ev.id).first();
  assert.ok(row, "the event row is kept (idempotency)");
  assert.deepEqual([row.event_key, row.charge_id], ["charge.complete", "chrg_test_sec20abcdef"]);
  const p = String(row.payload || "");
  assert.ok(!p.includes(CANARY) && !/Canary Person|4242|download_uri|metadata|customer|description|"source"|"card"/.test(p), "no provider-controlled personal fields stored: " + p.slice(0, 300));
  assert.ok(p.length <= 512, "summary is small, not the raw body (" + p.length + " bytes)");
  assert.notEqual(p, raw.slice(0, 16000), "not the raw payload");
  const o = JSON.parse(p);
  for (const k of Object.keys(o)) assert.ok(["id", "key", "created_at", "livemode", "data"].includes(k), "unexpected top-level key " + k);
  for (const k of Object.keys(o.data || {})) assert.ok(["object", "id", "status", "amount", "currency"].includes(k), "unexpected data key " + k);
  assert.equal(o.id, ev.id);
  assert.equal(o.data.id, "chrg_test_sec20abcdef");
  // the same event again: still answered as already seen / processed, no second row
  const again = await handleWebhook(env, new Request(request.url, { method: "POST", headers: { "Omise-Signature": sig, "Omise-Signature-Timestamp": ts }, body: raw }), raw, {});
  assert.equal(again.duplicate, true);
  assert.equal((await env.DB.prepare("SELECT COUNT(*) AS n FROM webhooks").first()).n, 1);
});

test("SB1b webhook summary helper: odd shapes never smuggle nested objects or long strings into the stored summary", async () => {
  const B1 = await import(B + "billing.js");
  assert.equal(typeof B1.webhookSummary, "function", "billing.js exports webhookSummary(ev)");
  const s = B1.webhookSummary({ id: "evnt_test_x1y2z3", key: { evil: 1 }, created_at: "x".repeat(500), livemode: "yes",
    data: { object: "charge", id: ["a"], status: { s: 1 }, amount: "100", currency: "thb".repeat(50), extra: "no" }, more: "no" });
  const str = JSON.stringify(s);
  assert.ok(str.length <= 512, str);
  assert.ok(!/evil|more|extra|"no"/.test(str), str);
  for (const v of Object.values(s.data || {})) assert.ok(v === null || ["string", "number", "boolean"].includes(typeof v), "scalar only");
  assert.deepEqual(B1.webhookSummary(null), { id: "", key: "", created_at: "", livemode: false, data: null });
});

// ---- SB2 ---------------------------------------------------------------------------------------------------------
const KEY = "sk-ant-test-" + "k".repeat(40);
const SCHEMA = { type: "object", properties: { answer: { type: "string" } }, required: ["answer"], additionalProperties: false };
const build = () => ({ system: "s", text: "t", output: { name: "t", schema: SCHEMA } });
const feat = () => ({ t_s20: { id: "t_s20", status: "live", label: { th: "t", en: "t", zh: "t" }, build } });
const envOf = () => createEnv({ TURNSTILE_SECRET: "ts", TURNSTILE_HOSTNAMES: "site.example", ANTHROPIC_API_KEY: KEY, OPENAI_API_KEY: "o-test" });
const NREQ = { system: "s", text: "t", output: { name: "t", schema: SCHEMA } };
async function configure(env, F, budgetUsd) {
  const { putGateway } = await import(B + "ai/settings.js");
  await putGateway(env.DB, { enabled: true, features: { t_s20: { enabled: true, chain: [{ provider: "openai", model: "gpt-6-luna" }], monthlyBudgetUsd: budgetUsd, maxOutputTokens: 500, timeoutMs: 2000 } } }, { features: F });
}
// reserved model gpt-6-luna (0.10 / 0.50 USD per 1M) but the provider serves gpt-6.1-sol (2 / 10): real cost 1000*2 + 500*10 = 7000 micro-USD
const dearer = () => {
  let calls = 0;
  const a = { id: "x", capabilities: () => ({}), region: () => "r", call: async () => { calls++; return { ok: true, json: { answer: "a" }, model: "gpt-6.1-sol", usage: { inputTokens: 1000, outputTokens: 500 } }; } };
  return { a, calls: () => calls };
};

test("SB2a overrun below the cap: the monthly counter is charged the REAL cost (7000), not the estimate", async () => {
  const env = envOf(), F = feat();
  await configure(env, F, 0.02); // cap 20000 micro-USD
  const d = dearer();
  const { runFeature } = await import(B + "ai/gateway.js");
  const r = await runFeature(env, "t_s20", NREQ, { deps: { aiAdapters: { openai: d.a }, aiFeatures: F } });
  assert.equal(r.ok, true);
  assert.equal(r.costMicros, 7000);
  const { budgetUsed } = await import(B + "ai/db.js");
  assert.equal(await budgetUsed(env.DB, r.month, "t_s20"), 7000, "real spend counted against the cap");
  const al = await env.DB.prepare("SELECT kind, detail FROM alerts").all();
  assert.ok(al.results.some(x => /cost_over_reservation/.test(x.detail)), "overshoot still alerted");
});

test("SB2b overrun past the cap: counter stops AT the cap (never past it) and the next call is refused before the provider", async () => {
  const env = envOf(), F = feat();
  await configure(env, F, 0.003); // cap 3000 micro-USD; one call really costs 7000
  const d = dearer();
  const { runFeature } = await import(B + "ai/gateway.js");
  const r1 = await runFeature(env, "t_s20", NREQ, { deps: { aiAdapters: { openai: d.a }, aiFeatures: F } });
  assert.equal(r1.ok, true);
  const { budgetUsed } = await import(B + "ai/db.js");
  assert.equal(await budgetUsed(env.DB, r1.month, "t_s20"), 3000, "the overrun uses up the rest of the budget, and no more");
  const r2 = await runFeature(env, "t_s20", NREQ, { deps: { aiAdapters: { openai: d.a }, aiFeatures: F } });
  assert.equal(r2.ok, false, "budget used up by the real spend: refused");
  assert.equal(d.calls(), 1, "no second provider call");
  assert.ok(await budgetUsed(env.DB, r2.month, "t_s20") <= 3000, "counter <= cap");
});

test("SB2c settling never lowers below 0 and never raises past the cap (adjustBudget cap argument)", async () => {
  const env = envOf();
  const { reserveBudget, adjustBudget, budgetUsed } = await import(B + "ai/db.js");
  const m = "2026-12-01";
  assert.equal((await reserveBudget(env.DB, m, "f", 100, 1000)).ok, true);
  await adjustBudget(env.DB, m, "f", 5000, 1000);
  assert.equal(await budgetUsed(env.DB, m, "f"), 1000, "clamped at the cap");
  await adjustBudget(env.DB, m, "f", -5000, 1000);
  assert.equal(await budgetUsed(env.DB, m, "f"), 0, "never below 0");
  await adjustBudget(env.DB, m, "f", 0, 1000);
  assert.equal(await budgetUsed(env.DB, m, "f"), 0);
  // no cap argument: the old behaviour (refund / add, floor 0)
  assert.equal((await reserveBudget(env.DB, m, "g", 100, 1000)).ok, true);
  await adjustBudget(env.DB, m, "g", 50);
  assert.equal(await budgetUsed(env.DB, m, "g"), 150);
});
