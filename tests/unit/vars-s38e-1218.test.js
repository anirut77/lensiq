// tests/unit/vars-s38e-1218.test.js — FIXED TEST SET "vars-s38e-1218" (locked 2026-12-18 BEFORE the change; copies + sha256 in
// ~/LENSIQ-field/evals/vars-s38e-1218/, evals-locks/vars-s38e-1218.sha256). Owner inbox entry 176 (2026-12-18): the test Worker
// deploy was refused at 68 variables (Workers Free limit 64); no paid plan, reduce variables. Slot S38e removes 7 vars from
// [env.test.vars] of backend/wrangler.toml whose value equals the code default. This set proves, for each one, that the real
// accessor gives the same result with the key ABSENT as with the old test value, and that the old value is the default literal:
//   V1 RAW_EVENT_DAYS "90", WEBHOOK_PAYLOAD_DAYS "90", CSP_REPORT_DAYS "90", MEMBER_LEDGER_DAYS "400", AUDIT_DAYS "400":
//      retentionConfig (backend/src/retention.js, read by the daily purge) is deepEqual with and without each key
//   V2 CSP_REPORT_GLOBAL_DAY "5000": POST /v1/csp-report at global count 5000 (stored) and 5001 (global_cap) behaves the same
//   V3 MERIT_INTEREST_GLOBAL_DAY "100": POST /v1/merit/interest at global count 100 (201) and 101 (429 full) behaves the same
//   V4 the committed [env.test.vars] no longer carries the 7 keys; production (wrangler.production.toml) still sets each one
//      to the same default value
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createEnv, req } = require("./backend-d1-shim.js");

const ROOT = path.join(__dirname, "..", "..");
const B = "../../backend/src/";
const OLD = { RAW_EVENT_DAYS: "90", WEBHOOK_PAYLOAD_DAYS: "90", CSP_REPORT_DAYS: "90", MEMBER_LEDGER_DAYS: "400", AUDIT_DAYS: "400",
  CSP_REPORT_GLOBAL_DAY: "5000", MERIT_INTEREST_GLOBAL_DAY: "100" };
const section = (toml, name) => {
  const i = toml.indexOf("\n" + name + "\n");
  assert.ok(i >= 0, name);
  const rest = toml.slice(i + name.length + 2), m = /^\[/m.exec(rest);
  return m ? rest.slice(0, m.index) : rest;
};

/** env without `key` (the shim's own default for RAW_EVENT_DAYS removed too) */
const without = (key, vars = {}) => { const env = createEnv(vars); delete env[key]; return env; };
/** make the next rate_limits upsert for `key` report `count` (the real code then compares it with its limit) */
function forceCount(env, key, count) {
  const prep = env.DB.prepare.bind(env.DB);
  env.DB.prepare = sql => {
    const st = prep(sql);
    if (!/INSERT INTO rate_limits/.test(sql)) return st;
    const bind = st.bind.bind(st);
    st.bind = (...a) => { const b = bind(...a); if (a[0] === key) b.first = async () => ({ count }); return b; };
    return st;
  };
}

test("V1 retention: each of the 5 day vars, absent == the old test value == the default literal", async () => {
  const { retentionConfig } = await import(B + "retention.js");
  const field = { RAW_EVENT_DAYS: ["rawEventDays", 90], WEBHOOK_PAYLOAD_DAYS: ["webhookPayloadDays", 90], CSP_REPORT_DAYS: ["cspReportDays", 90],
    MEMBER_LEDGER_DAYS: ["memberLedgerDays", 400], AUDIT_DAYS: ["auditDays", 400] };
  for (const [k, [f, def]] of Object.entries(field)) {
    const absent = retentionConfig(without(k)), old = retentionConfig({ ...without(k), [k]: OLD[k] });
    assert.deepEqual(absent, old, k + ": whole retention config identical");
    assert.equal(absent[f], def, k + ": default literal");
    assert.equal(String(def), OLD[k], k + ": the removed test value was the default");
  }
  const src = fs.readFileSync(path.join(ROOT, "backend/src/retention.js"), "utf8");
  for (const [k, [, def]] of Object.entries(field)) assert.match(src, new RegExp("intVar\\(env\\." + k + ", " + def + ", "), k + " read through intVar with this default");
});

test("V2 CSP_REPORT_GLOBAL_DAY: absent behaves exactly like \"5000\" at the cap and one over it", async () => {
  const { handle } = await import(B + "index.js");
  const body = JSON.stringify({ "csp-report": { "document-uri": "https://site.example/account.html", "violated-directive": "img-src",
    "effective-directive": "img-src", "blocked-uri": "https://x.example/a.png" } });
  const run = async (vars, count) => {
    const env = vars ? createEnv(vars) : without("CSP_REPORT_GLOBAL_DAY");
    forceCount(env, "csp:global", count);
    const r = await handle(req("/v1/csp-report", { method: "POST", origin: null, body, headers: { "Content-Type": "application/csp-report" } }), env, {});
    const n = (await env.DB.prepare("SELECT COUNT(*) AS n FROM csp_reports").first()).n;
    return [r.status, n];
  };
  for (const count of [5000, 5001]) assert.deepEqual(await run(null, count), await run({ CSP_REPORT_GLOBAL_DAY: "5000" }, count), "count " + count);
  assert.deepEqual((await run(null, 5000))[1] > 0, true, "at 5000 the report is stored");
  assert.equal((await run(null, 5001))[1], 0, "at 5001 nothing is stored (global cap)");
  assert.match(fs.readFileSync(path.join(ROOT, "backend/src/csp.js"), "utf8"), /intVar\(env\.CSP_REPORT_GLOBAL_DAY, 5000, /);
});

test("V3 MERIT_INTEREST_GLOBAL_DAY: absent behaves exactly like \"100\" at the cap and one over it", async () => {
  const { handle } = await import(B + "index.js");
  const fetch = async (url, init = {}) => {
    if (!/turnstile\/v0\/siteverify$/.test(String(url))) throw new Error("unexpected network call: " + url);
    return new Response(JSON.stringify({ success: new URLSearchParams(String(init.body)).get("response") === "good", action: "merit", hostname: "site.example" }));
  };
  const body = { name: "Tum", channel: "line", contact: "tum_test", item_id: "sample-tb-place-1", date_from: "2027-01-10", date_to: "2027-01-20", consent: true, lang: "th" };
  const base = { MERIT_INTEREST_FORM: "on", TURNSTILE_SECRET: "ts", TURNSTILE_HOSTNAMES: "site.example" };
  const run = async (withVar, count) => {
    const env = withVar ? createEnv({ ...base, MERIT_INTEREST_GLOBAL_DAY: "100" }) : without("MERIT_INTEREST_GLOBAL_DAY", base);
    forceCount(env, "merit:global", count);
    const r = await handle(req("/v1/merit/interest", { method: "POST", body, headers: { "X-Turnstile-Token": "good" } }), env, { fetch });
    const n = (await env.DB.prepare("SELECT COUNT(*) AS n FROM merit_interest").first()).n;
    return [r.status, n];
  };
  for (const count of [100, 101]) assert.deepEqual(await run(false, count), await run(true, count), "count " + count);
  assert.deepEqual(await run(false, 100), [201, 1], "at 100: accepted");
  assert.deepEqual(await run(false, 101), [429, 0], "at 101: full for today, nothing stored");
  assert.match(fs.readFileSync(path.join(ROOT, "backend/src/merit.js"), "utf8"), /intVar\(env\.MERIT_INTEREST_GLOBAL_DAY, 100, /);
});

test("V4 the test deployment no longer sets the 7 keys; production still sets each to the same default value", () => {
  const tv = section(fs.readFileSync(path.join(ROOT, "backend/wrangler.toml"), "utf8"), "[env.test.vars]");
  const pv = section(fs.readFileSync(path.join(ROOT, "backend/wrangler.production.toml"), "utf8"), "[env.production.vars]");
  for (const [k, v] of Object.entries(OLD)) {
    assert.doesNotMatch(tv, new RegExp("^" + k + "\\s*=", "m"), k + " not in [env.test.vars]");
    assert.match(pv, new RegExp("^" + k + " = \"" + v + "\"$", "m"), k + " unchanged in production");
  }
});
