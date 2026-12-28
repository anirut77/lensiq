// @ts-check
// backend/src/ai/admin-chain.js — runs a FEATURE's fallback chain of the owner AI admin (lane H8, owner entry 227).
//
//   order     the owner's chain, 1st, 2nd, 3rd ...: the first provider that answers a VALID result wins; the rest are not called.
//   skips     disabled / no key / no master key / blocked URL (not called, no failure counted), circuit breaker open, daily cap reached.
//   failure   an adapter failure kind, a timeout, a thrown error or an answer the feature's validator refuses (malformed JSON, extra
//             keys, free text ...): counted, the breaker is told, the next provider is tried (a "fallback" when one later answers).
//   breaker   N consecutive failures open it for M minutes; then ONE half-open probe; a failed probe re-opens it, a good one closes it.
//   caps      per provider per UTC day (calls), and per feature per UTC day (chain runs); 0 = nothing runs. Atomic in the database.
//   cost      estimated from the owner's prices: micro-USD = input x price_in + (output + reasoning) x price_out (USD per 1M tokens).
//   privacy   the request text is handed to the adapter and nowhere else: never stored, never logged. Log lines carry an event name,
//             the provider id the owner chose and a fixed reason. Keys live only in the adapter call.
//   result    {ok:true, value, provider, tried} or {ok:false, reason: "not_configured" | "over_cap" | "all_failed", tried}; the caller then
//             uses its own rules (for ฝากใจ: the rules net + helpline).
// No provider name here: adapters come from adapters/admin-types.js (or deps.adminAdapters, which tests use to inject fakes).
import { checkBaseUrl } from "./adapters/custom.js";
import { TYPES } from "./adapters/admin-types.js";
import { ALL_ROW, addUsage, breakerFailure, breakerGate, breakerSuccess, loadRunnable, masterKeyState, reserve, utcDay } from "./admin-store.js";
import { log } from "../util.js";

/** The one harmless sentence the "test this provider" button sends. */
export const TEST_SAMPLE = "สวัสดี วันนี้อากาศดี";
export const MAX_OUTPUT_TOKENS = 200;

/** micro-USD (USD per 1M tokens = micro-USD per token), rounded up; 0 for anything that is not a finite non-negative number.
 *  @param {any} usage @param {any} priceIn @param {any} priceOut */
export function costMicros(usage, priceIn, priceOut) {
  const f = (/** @type {any} */ v) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : 0);
  const u = usage && typeof usage === "object" ? usage : {};
  const x = f(u.inputTokens) * f(priceIn) + (f(u.outputTokens) + f(u.reasoningTokens)) * f(priceOut);
  return x > 0 ? Math.ceil(x - 1e-9) : 0;
}

/** @param {any} p @returns {number} */
const tokens = p => (typeof p === "number" && Number.isFinite(p) && p > 0 ? Math.floor(p) : 0);

/**
 * One call of one provider. Never throws. @param {any} entry (admin-store loadRunnable entry) @param {any} request @param {(v: any) => any} validate @param {any} deps
 * @returns {Promise<{ok: boolean, value?: any, reason: string, usage?: any, ms: number}>}
 */
export async function callOne(entry, request, validate, deps) {
  const t0 = Date.now();
  const done = (/** @type {any} */ o) => ({ ms: Date.now() - t0, ...o });
  const type = TYPES[entry.type];
  if (!type) return done({ ok: false, reason: "bad_type" });
  const adapter = (deps && deps.adminAdapters && deps.adminAdapters[entry.type]) || type.adapter;
  /** @type {Record<string, any>} */
  const config = {};
  if (type.needsBaseUrl) {
    const c = checkBaseUrl(entry.base_url);
    if (!c.ok) return done({ ok: false, reason: "blocked_url" });
    config.baseUrl = c.url;
    config.headers = entry.headers || {};
  }
  if (type.needsWorkspace) config.workspaceId = entry.workspace_id;
  const controller = new AbortController();
  /** @type {any} */ let timer;
  const timeout = new Promise(res => { timer = setTimeout(() => { controller.abort(); res({ timeout: true }); }, entry.timeout_ms); });
  /** @type {any} */ const ctx = { key: entry.key, timeoutMs: entry.timeout_ms, signal: controller.signal, config, fetchImpl: deps && deps.fetch, pin: true };
  if (deps && deps.loadSdk) ctx.loadSdk = deps.loadSdk;
  try {
    /** @type {any} */
    const r = await Promise.race([Promise.resolve().then(() => adapter.call(request, { model: entry.model }, ctx)), timeout]);
    if (r && r.timeout === true && Object.keys(r).length === 1) return done({ ok: false, reason: "timeout" });
    if (!r || typeof r !== "object") return done({ ok: false, reason: "error" });
    const usage = r.usage && typeof r.usage === "object" ? r.usage : undefined;
    if (r.ok === true) {
      let v = null;
      try { v = validate(r.json); } catch { v = null; }
      return v ? done({ ok: true, value: v, reason: "ok", usage }) : done({ ok: false, reason: "bad_output", usage });
    }
    return done({ ok: false, reason: typeof r.kind === "string" && /^[a-z_]{1,30}$/.test(r.kind) ? r.kind : "error", usage });
  } catch {
    return done({ ok: false, reason: "error" });
  } finally { clearTimeout(timer); }
}

/**
 * Runs the chain of `feature` for one request.
 * @param {any} env
 * @param {{feature: string, request: any, validate: (v: any) => any, deps?: any}} o
 */
export async function runChain(env, o) {
  const { feature, request, validate } = o;
  const deps = o.deps || {};
  const clock = deps.now || Date.now;
  if (!env || !env.DB || masterKeyState(env) !== "ok") return { ok: false, reason: "not_configured" };
  /** @type {any} */ let loaded = null;
  try { loaded = await loadRunnable(env, feature); } catch { loaded = null; }
  if (!loaded || !loaded.entries.some((/** @type {any} */ e) => e.usable)) return { ok: false, reason: "not_configured" };
  const route = loaded.route;
  const t = clock();
  const day = utcDay(t);
  /** @type {{id: string, ok: boolean, reason: string}[]} */
  const tried = [];
  const rulesOnly = async (/** @type {string} */ reason) => {
    try { await addUsage(env, day, feature, ALL_ROW, { failures: 1 }); } catch { /* counters never block the answer */ }
    log("ai.admin.chain", { feature, outcome: "rules_only", reason });
    return { ok: false, reason, tried };
  };
  let allowed = false;
  try { allowed = await reserve(env, day, feature, ALL_ROW, route.global_daily_cap); } catch { allowed = false; }
  if (!allowed) return rulesOnly("over_cap");
  let attempts = 0, capped = 0;
  for (const e of loaded.entries) {
    if (!e.usable) continue;
    const gate = await breakerGate(env, e.id, clock(), route.breaker_n);
    if (gate === "skip") { tried.push({ id: e.id, ok: false, reason: "breaker" }); continue; }
    let within = false;
    try { within = await reserve(env, day, feature, e.id, e.daily_cap); } catch { within = false; }
    if (!within) { tried.push({ id: e.id, ok: false, reason: "cap" }); capped++; continue; }
    attempts++;
    const r = await callOne(e, request, validate, deps);
    const inTokens = tokens(r.usage && r.usage.inputTokens);
    const outTokens = tokens(r.usage && r.usage.outputTokens) + tokens(r.usage && r.usage.reasoningTokens);
    const cost = costMicros(r.usage, e.price_in, e.price_out);
    const failedBefore = tried.length > 0;
    try {
      await addUsage(env, day, feature, e.id, { ok: r.ok ? 1 : 0, failures: r.ok ? 0 : 1, fallbacks: r.ok && failedBefore ? 1 : 0, inTokens, outTokens, costMicros: cost });
      if (r.ok) await breakerSuccess(env, e.id, clock()); else if (r.reason !== "blocked_url") await breakerFailure(env, e.id, clock(), route.breaker_n, route.breaker_minutes);
    } catch { /* counters never block the answer */ }
    tried.push({ id: e.id, ok: r.ok, reason: r.reason });
    if (r.ok) {
      if (r.value && r.value.crisis === true) { try { await addUsage(env, day, feature, ALL_ROW, { crisis: 1 }); } catch { /* count only */ } }
      log("ai.admin.chain", { feature, outcome: failedBefore ? "fallback" : "ok", provider: e.id });
      return { ok: true, value: r.value, provider: e.id, tried };
    }
    log("ai.admin.chain", { feature, outcome: "failed", provider: e.id, reason: r.reason });
  }
  return rulesOnly(attempts === 0 && capped > 0 ? "over_cap" : "all_failed");
}

/**
 * The provider the feature's route calls: the chain behind the {id, classify(input)} interface. Answers the validated value, or
 * {ok:false, reason} (the route then answers its fixed fallback body).
 * @param {any} env @param {any} deps @param {{feature: string, validate: (v: any) => any}} o
 */
export function makeChainProvider(env, deps, o) {
  return {
    id: "admin-chain",
    /** @param {any} input */
    classify: async input => {
      const request = { system: input.system, text: input.text, maxOutputTokens: MAX_OUTPUT_TOKENS, output: { name: o.feature, schema: input.schema } };
      const r = await runChain(env, { feature: o.feature, request, validate: o.validate, deps });
      return r.ok ? r.value : { ok: false, reason: r.reason };
    }
  };
}
