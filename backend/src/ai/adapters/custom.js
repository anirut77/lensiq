// @ts-check
// backend/src/ai/adapters/custom.js — "Custom / Local AI" (lane H8, owner entry 227 addendum): any OpenAI-compatible endpoint
// (Ollama, vLLM, LM Studio, the owner's own server) reached over a PUBLIC HTTPS URL or a Cloudflare Tunnel. A Worker cannot reach
// localhost or a private network, so those are refused here as SSRF protection (checkBaseUrl), at save time AND at call time.
//   POST <base URL>/chat/completions   Authorization: Bearer <key>  (only when the owner set a key)   + the owner's extra headers
//   JSON: response_format json_object + the schema in the prompt (the most widely supported mode); the caller validates every answer.
//   Redirects are never followed (postJson sends redirect: "manual"), so an allowed host cannot bounce a request to a private one.
//   DNS rebinding cannot be checked inside a Worker; the platform itself does not connect a Worker to private address space.
import { postJson } from "./common.js";
import { buildBody, parseResponse } from "./oaicompat.js";

/** @typedef {{ok: true, url: string} | {ok: false, code: string}} UrlCheck */

/** @param {string} h dotted-quad @returns {boolean} true when the address is not publicly routable */
function privateV4(h) {
  const p = h.split(".").map(Number);
  const [a, b, c] = p;
  return a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 0 && c === 0) || (a === 192 && b === 168) || (a === 198 && (b === 18 || b === 19)) || a >= 224;
}

/** @param {string} h bracketed IPv6 host as the URL parser prints it @returns {boolean} */
function privateV6(h) {
  const t = h.slice(1, -1).toLowerCase();
  const halves = t.split("::");
  if (halves.length > 2) return true;
  const head = halves[0] ? halves[0].split(":") : [];
  const tail = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  const fill = halves.length === 2 ? 8 - head.length - tail.length : 0;
  const g = [...head, ...Array(Math.max(0, fill)).fill("0"), ...tail].map(x => parseInt(x || "0", 16));
  if (g.length !== 8 || g.some(x => !Number.isFinite(x))) return true;
  const v4 = `${g[6] >> 8}.${g[6] & 255}.${g[7] >> 8}.${g[7] & 255}`;
  const zero5 = g.slice(0, 5).every(x => x === 0);
  if (zero5 && g[5] === 0xffff) return privateV4(v4); // ::ffff:a.b.c.d (IPv4-mapped)
  if (zero5 && g[5] === 0) return g[6] === 0 && g[7] <= 1 ? true : privateV4(v4); // :: and ::1, ::a.b.c.d (IPv4-compatible)
  if (g[0] === 0x64 && g[1] === 0xff9b && g.slice(2, 6).every(x => x === 0)) return privateV4(v4); // NAT64
  if ((g[0] & 0xfe00) === 0xfc00) return true; // fc00::/7 unique local
  if ((g[0] & 0xffc0) === 0xfe80) return true; // fe80::/10 link-local
  if ((g[0] & 0xff00) === 0xff00) return true; // ff00::/8 multicast
  return false;
}

/**
 * The owner-typed base URL: HTTPS only, no credentials / query / fragment, a public host. Returns the URL without a trailing slash.
 * @param {any} input @returns {UrlCheck}
 */
export function checkBaseUrl(input) {
  const raw = typeof input === "string" ? input.trim() : "";
  if (!raw || raw.length > 300) return { ok: false, code: "bad_url" };
  /** @type {URL} */ let u;
  try { u = new URL(raw); } catch { return { ok: false, code: "bad_url" }; }
  if (u.protocol !== "https:") return { ok: false, code: "not_https" };
  if (u.username || u.password) return { ok: false, code: "bad_url" };
  if (u.search || u.hash || raw.includes("?") || raw.includes("#")) return { ok: false, code: "bad_url" };
  if (u.port === "0") return { ok: false, code: "bad_url" };
  const host = u.hostname.toLowerCase();
  if (!host) return { ok: false, code: "bad_url" };
  if (host.startsWith("[")) { if (privateV6(host)) return { ok: false, code: "private_host" }; }
  else if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) { if (privateV4(host)) return { ok: false, code: "private_host" }; }
  else {
    if (!host.includes(".") || host === "localhost" || /\.(localhost|local|internal|lan|home|corp|intranet|localdomain|home\.arpa)$/.test(host)) return { ok: false, code: "private_host" };
    if (/^[\d.]+$/.test(host)) return { ok: false, code: "bad_url" };
  }
  return { ok: true, url: u.origin + (u.pathname === "/" ? "" : u.pathname.replace(/\/+$/, "")) };
}

const RESERVED = new Set(["host", "content-length", "content-type", "connection", "transfer-encoding", "upgrade", "cookie", "authorization", "proxy-authorization", "te", "trailer", "expect"]);
const NAME_RE = /^[A-Za-z0-9][A-Za-z0-9-]{0,63}$/;
export const MAX_HEADERS = 8;

/** Extra request headers of a custom endpoint. @param {any} h @returns {{ok: true, headers: Record<string, string>} | {ok: false, code: string}} */
export function checkHeaders(h) {
  if (h === undefined) return { ok: true, headers: {} };
  if (!h || typeof h !== "object" || Array.isArray(h) || Object.getPrototypeOf(h) !== Object.prototype) return { ok: false, code: "bad_headers" };
  const entries = Object.entries(h);
  if (entries.length > MAX_HEADERS) return { ok: false, code: "bad_headers" };
  /** @type {Record<string, string>} */
  const out = {};
  for (const [k, v] of entries) {
    if (!NAME_RE.test(k) || RESERVED.has(k.toLowerCase()) || /^sec-|^proxy-/i.test(k)) return { ok: false, code: "bad_headers" };
    if (typeof v !== "string" || !v || v.length > 500 || /[\r\n\0]/.test(v)) return { ok: false, code: "bad_headers" };
    out[k] = v;
  }
  return { ok: true, headers: out };
}

/** @param {any} config @returns {string|null} */
export function endpointOf(config) {
  const c = checkBaseUrl(config && config.baseUrl);
  return c.ok ? c.url + "/chat/completions" : null;
}

/** @type {any} */
const CFG = {
  id: "custom",
  region: "owner",
  endpoint: (/** @type {any} */ ctx) => endpointOf(ctx && ctx.config),
  jsonMode: () => "json_object",
  tokenParam: "max_tokens",
  vision: () => false
};

export const adapter = {
  id: "custom",
  /** @param {string} _model */
  capabilities: _model => ({ vision: false, jsonSchema: "json_mode" }),
  region: () => "owner",
  /** @param {any} req @param {any} entry */
  buildBody: (req, entry) => buildBody(CFG, req, entry, {}),
  /** @param {any} req @param {{model: string}} entry @param {{key?: string, timeoutMs: number, fetchImpl?: typeof fetch, signal?: AbortSignal, config?: any}} ctx */
  async call(req, entry, ctx) {
    const url = endpointOf(ctx && ctx.config);
    if (!url) return { ok: false, kind: "bad_request" };
    const hc = checkHeaders(ctx.config && ctx.config.headers);
    if (!hc.ok) return { ok: false, kind: "bad_request" };
    /** @type {Record<string, string>} */
    const headers = { ...hc.headers };
    if (typeof ctx.key === "string" && ctx.key) headers.Authorization = "Bearer " + ctx.key;
    const r = await postJson(ctx.fetchImpl, url, headers, buildBody(CFG, req, entry, ctx), ctx.signal);
    if ("failure" in r) return r.failure;
    try { return parseResponse(CFG, r, entry.model, ctx.key); } catch { return { ok: false, kind: "server_error", unexpected: true }; }
  }
};
