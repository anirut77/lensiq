// @ts-check
// backend/src/ai/admin-store.js — database + encryption + validation of the owner AI admin (lane H8, owner entry 227; migration 0024).
//
//   what      providers the owner configures himself (type, model id, timeout, prices, caps, notes, key), the fallback chain of a
//             FEATURE (today only hoochat_classify), the per-day counters behind the dashboard, and the circuit breaker state.
//   keys      AES-GCM under the master key (Worker secret SECRETS_KEK), a random 12-byte IV per record, the ciphertext bound to the
//             record (AAD "aiadmin:<field>:<id>") so a row moved to another provider does not open. No master key (missing / malformed)
//             = nothing is saved and nothing is opened: the chain does not run (fail closed). A key is never returned: the page sees
//             "has key" and the last 4 characters; extra header VALUES never, only their names.
//   neutral   no provider name here: the type catalogue (adapters/admin-types.js) carries the flags (needsBaseUrl, needsWorkspace, ...).
// All SQL of the feature lives in this file. Nothing here logs.
import { checkBaseUrl, checkHeaders } from "./adapters/custom.js";
import { TYPES, TYPE_IDS, publicTypes } from "./adapters/admin-types.js";
import { fromB64, importKek, encryptString, decryptString } from "../crypto.js";
import { HttpError, now as nowSec } from "../util.js";

export const FEATURES = Object.freeze(["hoochat_classify"]);
export const LIMITS = Object.freeze({ providers: 24, chain: 6, timeoutMin: 500, timeoutMax: 30000, capMax: 1000000, globalCapMax: 10000000, breakerN: 20, breakerMinutes: 1440 });
export const ALL_ROW = "_all";
export const PROBE_MS = 30000;
const ID_RE = /^[a-z][a-z0-9-]{1,30}$/;
const MODEL_RE = /^[A-Za-z0-9][A-Za-z0-9._:/@+-]{0,99}$/;
const KEY_RE = /^[\x21-\x7e]{8,400}$/;

/** @param {string} message @param {string} code @param {number} [status] */
const bad = (message, code, status = 400) => new HttpError(status, message, { code });

/** "ok" | "missing" | "invalid": the master key as the Worker sees it (the value is never shown). @param {any} env */
export function masterKeyState(env) {
  const v = env && env.SECRETS_KEK;
  if (typeof v !== "string" || !v.trim()) return "missing";
  try { return fromB64(v.trim()).length === 32 ? "ok" : "invalid"; } catch { return "invalid"; }
}
/** @param {any} env */
async function kekOf(env) {
  if (masterKeyState(env) !== "ok") return null;
  try { return await importKek(String(env.SECRETS_KEK).trim()); } catch { return null; }
}

/** @param {any} kek @param {string} id @param {"key"|"headers"} field @param {string} plain */
async function seal(kek, id, field, plain) {
  const e = await encryptString(kek, plain, `aiadmin:${field}:${id}`);
  return JSON.stringify({ v: 1, iv: e.iv, ct: e.ct, kek_id: e.kek_id });
}
/** @param {any} kek @param {string} id @param {"key"|"headers"} field @param {string|null} sealed @returns {Promise<string|null>} */
async function unseal(kek, id, field, sealed) {
  if (!kek || !sealed) return null;
  try {
    const e = JSON.parse(sealed);
    if (!e || e.v !== 1 || typeof e.iv !== "string" || typeof e.ct !== "string") return null;
    return await decryptString(kek, { iv: e.iv, ct: e.ct }, `aiadmin:${field}:${id}`);
  } catch { return null; }
}

/** The decrypted secret of one provider (the chain only), or null when absent / unreadable / no master key.
 *  @param {any} env @param {string} id @param {"key"|"headers"} field */
export async function openSecret(env, id, field) {
  const kek = await kekOf(env);
  if (!kek) return null;
  const row = await env.DB.prepare("SELECT key_enc, headers_enc FROM ai_admin_providers WHERE id = ?1").bind(id).first();
  if (!row) return null;
  const plain = await unseal(kek, id, field, field === "key" ? row.key_enc : row.headers_enc);
  if (plain == null) return null;
  if (field === "key") return plain;
  try { return JSON.parse(plain); } catch { return null; }
}

// ---- validation -------------------------------------------------------------------------------------------------------------------
/** @param {any} v @param {number} min @param {number} max */
const isInt = (v, min, max) => typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;
/** @param {any} v @param {number} min @param {number} max */
const isNum = (v, min, max) => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
/** @param {any} o @param {string[]} allowed */
function onlyKeys(o, allowed) {
  if (!o || typeof o !== "object" || Array.isArray(o)) throw bad("invalid request body", "bad_body");
  for (const k of Object.keys(o)) if (!allowed.includes(k)) throw bad("this field is not accepted here", "unknown_field");
}
/** @param {any} id */
export function assertId(id) { if (typeof id !== "string" || !ID_RE.test(id)) throw bad("provider id: 2 to 31 characters, a-z 0-9 and -", "bad_id"); return id; }

const PROVIDER_FIELDS = ["type", "label", "enabled", "model", "timeout_ms", "price_in", "price_out", "daily_cap", "region_note", "base_url", "workspace_id"];

/** Validated provider fields (everything but the secrets). @param {any} id @param {any} input */
export function sanitizeProvider(id, input) {
  assertId(id);
  onlyKeys(input, PROVIDER_FIELDS);
  const t = TYPES[String(input.type)];
  if (typeof input.type !== "string" || !t) throw bad("unknown provider type", "bad_type");
  if (input.base_url !== undefined && !t.needsBaseUrl) throw bad("this field is not accepted here", "unknown_field");
  if (input.workspace_id !== undefined && !t.needsWorkspace) throw bad("this field is not accepted here", "unknown_field");
  const label = input.label === undefined ? "" : input.label;
  if (typeof label !== "string" || label.length > 60 || /[\r\n\0]/.test(label)) throw bad("label: up to 60 characters", "bad_text");
  const note = input.region_note === undefined ? "" : input.region_note;
  if (typeof note !== "string" || note.length > 300 || /[\0]/.test(note)) throw bad("region note: up to 300 characters", "bad_text");
  if (input.enabled !== undefined && typeof input.enabled !== "boolean") throw bad("enabled must be true or false", "bad_field");
  if (typeof input.model !== "string" || !MODEL_RE.test(input.model)) throw bad("model id: letters, digits and . _ : / @ + - (no spaces)", "bad_model");
  const timeout = input.timeout_ms === undefined ? 4000 : input.timeout_ms;
  if (!isInt(timeout, LIMITS.timeoutMin, LIMITS.timeoutMax)) throw bad("timeout: 500 to 30000 ms", "bad_number");
  const pin = input.price_in === undefined ? 0 : input.price_in, pout = input.price_out === undefined ? 0 : input.price_out;
  if (!isNum(pin, 0, 10000) || !isNum(pout, 0, 10000)) throw bad("price per 1M tokens: 0 to 10000", "bad_number");
  const cap = input.daily_cap === undefined ? 0 : input.daily_cap;
  if (!isInt(cap, 0, LIMITS.capMax)) throw bad("daily cap: a whole number 0 to 1000000", "bad_number");
  let baseUrl = "";
  if (t.needsBaseUrl) {
    if (input.base_url === undefined || input.base_url === "") throw bad("a base URL is required for this type", "base_url_required");
    /** @type {any} */
    const c = checkBaseUrl(input.base_url);
    if (!c.ok) {
      const why = c.code === "not_https" ? "the URL must be HTTPS" : c.code === "private_host" ? "this host is private / local: a Worker cannot (and must not) reach it" : "not a valid URL";
      throw bad(why, c.code);
    }
    baseUrl = c.url;
  }
  let ws = "";
  if (t.needsWorkspace) {
    if (typeof input.workspace_id !== "string" || !(t.checkWorkspace ? t.checkWorkspace(input.workspace_id) : true)) throw bad("a valid workspace id is required for this type", "workspace_required");
    ws = input.workspace_id.trim();
  }
  return { type: t.id, label: label.trim(), enabled: input.enabled === true, model: input.model, timeout_ms: timeout, price_in: pin, price_out: pout,
    daily_cap: cap, region_note: note.trim(), base_url: baseUrl, workspace_id: ws };
}

// ---- providers ---------------------------------------------------------------------------------------------------------------------
/** Public, secret-free view of a row. @param {any} r */
function view(r) {
  const t = TYPES[r.type];
  /** @type {string[]} */ let names = [];
  try { const a = JSON.parse(r.header_names || "[]"); if (Array.isArray(a)) names = a.filter(x => typeof x === "string"); } catch { names = []; }
  return {
    id: r.id, type: r.type, label: r.label, type_label: t ? t.label : r.type, enabled: r.enabled === 1, model: r.model, timeout_ms: r.timeout_ms,
    price_in: r.price_in, price_out: r.price_out, daily_cap: r.daily_cap, region_note: r.region_note, base_url: r.base_url, workspace_id: r.workspace_id,
    has_key: !!r.key_enc, last4: r.key_enc ? r.last4 : null, header_names: names, notice: t ? t.notice : null, updated_at: r.updated_at
  };
}
/** @param {any} env @param {string} id */
async function rowOf(env, id) { return env.DB.prepare("SELECT * FROM ai_admin_providers WHERE id = ?1").bind(id).first(); }

/** Creates or replaces the non-secret fields of a provider; a stored key stays. @param {any} env @param {string} id @param {any} input */
export async function saveProvider(env, id, input) {
  const v = sanitizeProvider(id, input);
  const old = await rowOf(env, id);
  if (old && old.type !== v.type) throw bad("the type of a provider cannot change: add a new provider", "type_locked");
  if (!old) {
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM ai_admin_providers").first();
    if (n && Number(n.n) >= LIMITS.providers) throw bad("too many providers", "too_many_providers");
  }
  const t = nowSec();
  await env.DB.prepare(
    "INSERT INTO ai_admin_providers (id, type, label, enabled, model, timeout_ms, price_in, price_out, daily_cap, region_note, base_url, workspace_id, created_at, updated_at) " +
    "VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?13) " +
    "ON CONFLICT (id) DO UPDATE SET label = ?3, enabled = ?4, model = ?5, timeout_ms = ?6, price_in = ?7, price_out = ?8, daily_cap = ?9, region_note = ?10, " +
    "base_url = ?11, workspace_id = ?12, updated_at = ?13"
  ).bind(id, v.type, v.label, v.enabled ? 1 : 0, v.model, v.timeout_ms, v.price_in, v.price_out, v.daily_cap, v.region_note, v.base_url, v.workspace_id, t).run();
  return view(await rowOf(env, id));
}

/** The refusals that need no secret and no database: shape of the key, the headers. Called BEFORE a 6-digit code is used up. @param {any} input */
export function checkSecretInput(input) {
  onlyKeys(input, ["key", "headers"]);
  if (input.key === undefined && input.headers === undefined) throw bad("nothing to save", "nothing_to_save");
  if (input.key !== undefined && (typeof input.key !== "string" || !KEY_RE.test(input.key))) throw bad("this does not look like a key", "invalid_key_format");
  if (input.headers !== undefined && !checkHeaders(input.headers).ok) throw bad("the extra headers are not accepted (names, values, reserved names, at most 8)", "bad_headers");
}

/** One provider as the chain would load it (decrypted key and headers), for the test button. null when it does not exist.
 *  @param {any} env @param {string} id */
export async function loadEntry(env, id) {
  const r = await rowOf(env, id);
  if (!r || !TYPES[r.type]) return null;
  const kek = await kekOf(env);
  const key = (await unseal(kek, id, "key", r.key_enc)) || "";
  const hp = r.headers_enc ? await unseal(kek, id, "headers", r.headers_enc) : null;
  /** @type {Record<string, string>} */ let headers = {};
  if (hp) { try { headers = JSON.parse(hp); } catch { headers = {}; } }
  return { id, type: r.type, enabled: r.enabled === 1, model: r.model, timeout_ms: r.timeout_ms, price_in: r.price_in, price_out: r.price_out, daily_cap: r.daily_cap,
    base_url: r.base_url, workspace_id: r.workspace_id, key, headers, has_key: !!r.key_enc, master_key: !!kek };
}

/** Saves the key and / or the extra headers (encrypted). Needs the master key. @param {any} env @param {string} id @param {any} input */
export async function saveSecret(env, id, input) {
  assertId(id);
  onlyKeys(input, ["key", "headers"]);
  const row = await rowOf(env, id);
  if (!row) throw bad("unknown provider", "not_found", 404);
  const t = TYPES[row.type];
  if (input.headers !== undefined && !(t && t.needsBaseUrl)) throw bad("this field is not accepted here", "unknown_field");
  if (input.key === undefined && input.headers === undefined) throw bad("nothing to save", "nothing_to_save");
  const kek = await kekOf(env);
  if (!kek) throw bad("the server's master key (SECRETS_KEK) is not set", "kek_missing", 503);
  const tm = nowSec();
  if (input.key !== undefined) {
    if (typeof input.key !== "string" || !KEY_RE.test(input.key)) throw bad("this does not look like a key", "invalid_key_format");
    const sealed = await seal(kek, id, "key", input.key);
    if ((await unseal(kek, id, "key", sealed)) !== input.key) throw bad("could not store the key", "store_failed", 500);
    await env.DB.prepare("UPDATE ai_admin_providers SET key_enc = ?1, last4 = ?2, updated_at = ?3 WHERE id = ?4").bind(sealed, input.key.slice(-4), tm, id).run();
  }
  if (input.headers !== undefined) {
    const h = checkHeaders(input.headers);
    if (!h.ok) throw bad("the extra headers are not accepted (names, values, reserved names, at most 8)", "bad_headers");
    const names = Object.keys(h.headers);
    const sealed = names.length ? await seal(kek, id, "headers", JSON.stringify(h.headers)) : null;
    await env.DB.prepare("UPDATE ai_admin_providers SET headers_enc = ?1, header_names = ?2, updated_at = ?3 WHERE id = ?4").bind(sealed, JSON.stringify(names), tm, id).run();
  }
  return view(await rowOf(env, id));
}

/** Clears the key and the headers of a provider. @param {any} env @param {string} id */
export async function deleteSecret(env, id) {
  assertId(id);
  const row = await rowOf(env, id);
  if (!row) throw bad("unknown provider", "not_found", 404);
  await env.DB.prepare("UPDATE ai_admin_providers SET key_enc = NULL, last4 = NULL, headers_enc = NULL, header_names = '[]', updated_at = ?1 WHERE id = ?2").bind(nowSec(), id).run();
  return view(await rowOf(env, id));
}

/** Removes a provider and takes it out of every chain. @param {any} env @param {string} id */
export async function deleteProvider(env, id) {
  assertId(id);
  const row = await rowOf(env, id);
  if (!row) throw bad("unknown provider", "not_found", 404);
  await env.DB.prepare("DELETE FROM ai_admin_providers WHERE id = ?1").bind(id).run();
  await env.DB.prepare("DELETE FROM ai_admin_breaker WHERE provider_id = ?1").bind(id).run();
  const routes = (await env.DB.prepare("SELECT feature, chain FROM ai_admin_routes").all()).results || [];
  for (const r of routes) {
    const chain = parseChain(r.chain);
    if (!chain.includes(id)) continue;
    await env.DB.prepare("UPDATE ai_admin_routes SET chain = ?1, updated_at = ?2 WHERE feature = ?3").bind(JSON.stringify(chain.filter(x => x !== id)), nowSec(), r.feature).run();
  }
  return { ok: true, id };
}

// ---- routes ------------------------------------------------------------------------------------------------------------------------
/** @param {any} s @returns {string[]} */
function parseChain(s) { try { const a = JSON.parse(s); return Array.isArray(a) ? a.filter(x => typeof x === "string") : []; } catch { return []; } }
/** @param {any} r */
const routeView = r => ({ chain: parseChain(r.chain), global_daily_cap: r.global_daily_cap, breaker_n: r.breaker_n, breaker_minutes: r.breaker_minutes, updated_at: r.updated_at });
const DEFAULT_ROUTE = Object.freeze({ chain: /** @type {string[]} */ ([]), global_daily_cap: 0, breaker_n: 3, breaker_minutes: 5, updated_at: 0 });

/** @param {any} env @param {any} feature */
export async function getRoute(env, feature) {
  const r = await env.DB.prepare("SELECT * FROM ai_admin_routes WHERE feature = ?1").bind(feature).first();
  return r ? routeView(r) : { ...DEFAULT_ROUTE };
}

/** @param {any} env @param {any} feature @param {any} input */
export async function saveRoute(env, feature, input) {
  if (typeof feature !== "string" || !FEATURES.includes(feature)) throw bad("unknown feature", "unknown_feature", 404);
  onlyKeys(input, ["chain", "global_daily_cap", "breaker_n", "breaker_minutes"]);
  const chain = input.chain;
  const listOk = Array.isArray(chain) && chain.length <= LIMITS.chain && chain.every(x => typeof x === "string") && new Set(chain).size === chain.length;
  if (!listOk) throw bad("the chain: up to 6 different providers", "bad_chain");
  for (const id of chain) if (!(await rowOf(env, id))) throw bad("the chain names a provider that does not exist", "bad_chain");
  if (!isInt(input.global_daily_cap, 0, LIMITS.globalCapMax) || !isInt(input.breaker_n, 1, LIMITS.breakerN) || !isInt(input.breaker_minutes, 1, LIMITS.breakerMinutes)) {
    throw bad("caps and breaker settings must be whole numbers in range", "bad_number");
  }
  await env.DB.prepare(
    "INSERT INTO ai_admin_routes (feature, chain, global_daily_cap, breaker_n, breaker_minutes, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6) " +
    "ON CONFLICT (feature) DO UPDATE SET chain = ?2, global_daily_cap = ?3, breaker_n = ?4, breaker_minutes = ?5, updated_at = ?6"
  ).bind(feature, JSON.stringify(chain), input.global_daily_cap, input.breaker_n, input.breaker_minutes, nowSec()).run();
  return getRoute(env, feature);
}

/** Everything the admin page shows. The tables may be missing (migration 0024 not applied): then tables_ok is false. @param {any} env */
export async function loadState(env) {
  const out = { master_key: masterKeyState(env), tables_ok: true, for_lawyer: true, features: [...FEATURES], types: publicTypes(), providers: /** @type {any[]} */ ([]),
    routes: /** @type {Record<string, any>} */ ({}), limits: { ...LIMITS } };
  try {
    out.providers = ((await env.DB.prepare("SELECT * FROM ai_admin_providers ORDER BY created_at, id").all()).results || []).map(view);
    for (const f of FEATURES) out.routes[f] = await getRoute(env, f);
  } catch { out.tables_ok = false; for (const f of FEATURES) out.routes[f] = { ...DEFAULT_ROUTE }; }
  return out;
}

/** What the chain needs: the route and each chain member with the decrypted key and headers. null when nothing is saved. @param {any} env @param {string} feature */
export async function loadRunnable(env, feature) {
  const kek = await kekOf(env);
  if (!kek) return null;
  const route = await getRoute(env, feature);
  const entries = [];
  for (const id of route.chain) {
    const r = await rowOf(env, id);
    if (!r || !TYPES[r.type]) continue;
    const t = TYPES[r.type];
    const key = (await unseal(kek, id, "key", r.key_enc)) || "";
    const hp = r.headers_enc ? await unseal(kek, id, "headers", r.headers_enc) : null;
    /** @type {Record<string, string>} */ let headers = {};
    if (hp) { try { headers = JSON.parse(hp); } catch { headers = {}; } }
    const keyOk = !t.keyRequired || !!key;
    entries.push({ id, type: r.type, enabled: r.enabled === 1, usable: r.enabled === 1 && keyOk && !!r.model, model: r.model, timeout_ms: r.timeout_ms, price_in: r.price_in,
      price_out: r.price_out, daily_cap: r.daily_cap, base_url: r.base_url, workspace_id: r.workspace_id, key, headers });
  }
  return { route, entries };
}

// ---- counters, caps, breaker (the chain's database access) ---------------------------------------------------------------------------
/** @param {number} ms */
export const utcDay = ms => new Date(ms).toISOString().slice(0, 10);

/** One call of a provider within its daily cap (or one chain run within the global cap), atomically. cap 0 = refused.
 *  @param {any} env @param {string} day @param {string} feature @param {string} providerId @param {number} cap */
export async function reserve(env, day, feature, providerId, cap) {
  const r = await env.DB.prepare(
    "INSERT INTO ai_admin_usage (day, feature, provider_id, requests) SELECT ?1, ?2, ?3, 1 WHERE 1 <= ?4 " +
    "ON CONFLICT (day, feature, provider_id) DO UPDATE SET requests = ai_admin_usage.requests + 1 WHERE ai_admin_usage.requests + 1 <= ?4 RETURNING requests"
  ).bind(day, feature, providerId, Math.max(0, Math.floor(cap))).first();
  return !!r;
}

/** @param {any} env @param {string} day @param {string} feature @param {string} providerId
 *  @param {{ok?: number, failures?: number, fallbacks?: number, inTokens?: number, outTokens?: number, costMicros?: number, crisis?: number}} d */
export async function addUsage(env, day, feature, providerId, d) {
  const n = (/** @type {any} */ v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
  await env.DB.prepare(
    "INSERT INTO ai_admin_usage (day, feature, provider_id, ok, failures, fallbacks, in_tokens, out_tokens, cost_micros, crisis) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10) " +
    "ON CONFLICT (day, feature, provider_id) DO UPDATE SET ok = ai_admin_usage.ok + ?4, failures = ai_admin_usage.failures + ?5, fallbacks = ai_admin_usage.fallbacks + ?6, " +
    "in_tokens = ai_admin_usage.in_tokens + ?7, out_tokens = ai_admin_usage.out_tokens + ?8, cost_micros = ai_admin_usage.cost_micros + ?9, crisis = ai_admin_usage.crisis + ?10"
  ).bind(day, feature, providerId, n(d.ok), n(d.failures), n(d.fallbacks), n(d.inTokens), n(d.outTokens), n(d.costMicros), n(d.crisis)).run();
}

/** "allow" | "skip" | "probe": the circuit breaker gate (times in epoch milliseconds). A half-open provider lets ONE probe through.
 *  @param {any} env @param {string} id @param {number} t @param {number} n */
export async function breakerGate(env, id, t, n) {
  const row = await env.DB.prepare("SELECT fails, open_until FROM ai_admin_breaker WHERE provider_id = ?1").bind(id).first();
  if (!row) return "allow";
  if (row.open_until > t) return "skip";
  if (row.fails >= n) {
    const c = await env.DB.prepare("UPDATE ai_admin_breaker SET open_until = ?2, updated_at = ?3 WHERE provider_id = ?1 AND open_until <= ?3 RETURNING fails").bind(id, t + PROBE_MS, t).first();
    return c ? "probe" : "skip";
  }
  return "allow";
}
/** @param {any} env @param {string} id @param {number} t */
export async function breakerSuccess(env, id, t) {
  await env.DB.prepare("UPDATE ai_admin_breaker SET fails = 0, open_until = 0, updated_at = ?2 WHERE provider_id = ?1 AND (fails <> 0 OR open_until <> 0)").bind(id, t).run();
}
/** @param {any} env @param {string} id @param {number} t @param {number} n @param {number} minutes */
export async function breakerFailure(env, id, t, n, minutes) {
  const until = t + minutes * 60000;
  await env.DB.prepare(
    "INSERT INTO ai_admin_breaker (provider_id, fails, open_until, updated_at) VALUES (?1, 1, CASE WHEN 1 >= ?2 THEN ?3 ELSE 0 END, ?4) " +
    "ON CONFLICT (provider_id) DO UPDATE SET fails = ai_admin_breaker.fails + 1, open_until = CASE WHEN ai_admin_breaker.fails + 1 >= ?2 THEN ?3 ELSE 0 END, updated_at = ?4"
  ).bind(id, n, until, t).run();
}

// ---- dashboard ---------------------------------------------------------------------------------------------------------------------
/** Numbers only. @param {any} env @param {{days?: any, now?: () => number, feature?: string}} [o] */
export async function dashboard(env, o = {}) {
  const feature = o.feature || "hoochat_classify";
  const d = Number(o.days);
  const days = Number.isFinite(d) ? Math.min(31, Math.max(1, Math.floor(d))) : 7;
  const t = (o.now || Date.now)();
  const to = utcDay(t), from = utcDay(t - (days - 1) * 86400000);
  const rows = (await env.DB.prepare("SELECT * FROM ai_admin_usage WHERE feature = ?1 AND day >= ?2 AND day <= ?3 ORDER BY day, provider_id").bind(feature, from, to).all()).results || [];
  const labels = new Map(((await env.DB.prepare("SELECT id, label FROM ai_admin_providers").all()).results || []).map((/** @type {any} */ r) => [r.id, r.label]));
  /** @type {Map<string, any>} */ const prov = new Map();
  /** @type {Map<string, any>} */ const byDay = new Map();
  const totals = { requests: 0, failures: 0, fallbacks: 0, cost_micros: 0, cost_usd: 0, crisis: 0, rules_only: 0, runs: 0 };
  for (const r of rows) {
    const bd = byDay.get(r.day) || { day: r.day, requests: 0, failures: 0, fallbacks: 0, cost_micros: 0, cost_usd: 0, crisis: 0, rules_only: 0 };
    byDay.set(r.day, bd);
    if (r.provider_id === ALL_ROW) {
      totals.crisis += r.crisis; totals.rules_only += r.failures; totals.runs += r.requests; bd.crisis += r.crisis; bd.rules_only += r.failures;
      continue;
    }
    const p = prov.get(r.provider_id) || { id: r.provider_id, label: labels.get(r.provider_id) || "", requests: 0, ok: 0, failures: 0, fallbacks: 0,
      in_tokens: 0, out_tokens: 0, cost_micros: 0, cost_usd: 0 };
    prov.set(r.provider_id, p);
    for (const k of ["requests", "ok", "failures", "fallbacks", "in_tokens", "out_tokens", "cost_micros"]) p[k] += r[k];
    for (const k of ["requests", "failures", "fallbacks", "cost_micros"]) { totals[/** @type {"requests"} */ (k)] += r[k]; bd[k] += r[k]; }
  }
  for (const p of prov.values()) p.cost_usd = p.cost_micros / 1e6;
  for (const b of byDay.values()) b.cost_usd = b.cost_micros / 1e6;
  totals.cost_usd = totals.cost_micros / 1e6;
  const breakers = (await env.DB.prepare("SELECT provider_id, fails, open_until FROM ai_admin_breaker").all()).results || [];
  const bmap = new Map(breakers.map((/** @type {any} */ b) => [b.provider_id, b]));
  const ids = ((await env.DB.prepare("SELECT id FROM ai_admin_providers ORDER BY id").all()).results || []).map((/** @type {any} */ r) => r.id);
  const breaker = ids.map((/** @type {string} */ id) => { const b = bmap.get(id); return { id, fails: b ? b.fails : 0, open: !!b && b.open_until > t, open_until: b ? b.open_until : 0 }; });
  return { days, from, to, providers: [...prov.values()], by_day: [...byDay.values()], totals, breaker };
}

export { TYPE_IDS };
