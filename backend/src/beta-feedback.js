// @ts-check
// backend/src/beta-feedback.js — anonymous feedback of the public tester link (owner inbox entry 158, approved 2026-12-16).
// The tester's browser (lensiq-beta.js, only after ?beta=1) sends one rating per reading:
//
//   POST /v1/beta/feedback  {page, section, rating: "up"|"down", text?, lang: "th"|"en"|"zh", version, ts}
//                           exactly these keys (anything else, e.g. a name, a date or a photo, is refused with 400);
//                           text at most 300 characters; phone and e-mail shapes are replaced by "[removed]" before storing
//                           -> 201 {ok: true}
//
// OFF unless BETA_FEEDBACK = "test" (only the TEST deployment lensiq-api-test may carry it; the customer template and
// production never do): off = 404 beta_feedback_off before any database access. The route must also be in PUBLIC_ROUTES of
// [env.test.vars]: tools/beta-feedback-enable.mjs prepares both lines (not applied in the repo).
// Not behind the tester code (public testers have none); bounded by the per-caller and per-day limits below and by the
// deployment's DAILY_REQUEST_CAP / D1_WRITE_BUDGET.
// Stored: the payload fields + a random id + the time it was received (for retention). NOT stored: the IP address, the
// user agent, the caller hash (the rate limit uses the day-salted caller hash in rate_limits only, purged after a day), any
// account or member id. Purged BETA_FEEDBACK_DAYS (180) after it was received (retention.js).
import { randomId } from "./crypto.js";
import { callerHash, hitAll } from "./store.js";
import { BKK_OFFSET, HttpError, intVar, log, now } from "./util.js";

export const BETA_FEEDBACK_PATH = "/v1/beta/feedback";
export const BETA_FEEDBACK_OFF_BODY = Object.freeze({ error: "beta feedback is not enabled on this deployment", code: "beta_feedback_off" });
/** Per caller per hour. */
export const BETA_FEEDBACK_CALLER_HOUR = 20;
export const MAX_TEXT = 300;

/** @param {any} env */
export const betaFeedbackEnabled = env => String(env && env.BETA_FEEDBACK != null ? env.BETA_FEEDBACK : "").trim() === "test";
/** @param {any} env */
export const betaFeedbackDays = env => intVar(env && env.BETA_FEEDBACK_DAYS, 180, 7, 3650);
/** @param {any} env */
const globalDay = env => intVar(env && env.BETA_FEEDBACK_GLOBAL_DAY, 1000, 1, 20000);

/** phone and e-mail shapes out (the page does the same before sending); digits 0-9 and Thai digits ๐-๙, alone or mixed
 *  (Fable note C, slot S38c); an opening "(" before the number goes with it @param {string} s */
export function scrubContact(s) {
  return String(s)
    .replace(/[^\s@<>()"',;:]+@[^\s@<>()"',;:]+\.[A-Za-z]{2,}/g, "[removed]")
    .replace(/\+?\(?[0-9\u0E50-\u0E59](?:[\s().\-]*[0-9\u0E50-\u0E59]){7,}/g, "[removed]");
}

const RULES = /** @type {Record<string, RegExp>} */ ({
  page: /^[a-z0-9-]{1,40}$/,
  section: /^[A-Za-z0-9_-]{1,40}$/,
  rating: /^(up|down)$/,
  lang: /^(th|en|zh)$/,
  version: /^[0-9a-z][0-9a-z.-]{0,23}$/,
  ts: /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d{1,3})?Z$/
});
const KEYS = [...Object.keys(RULES), "text"];
const bad = (/** @type {string} */ why) => new HttpError(400, "invalid feedback: " + why, { code: "beta_feedback_invalid" });

/** Validates a body; returns the row values. Throws 400.
 * @param {any} body @returns {{page: string, section: string, rating: string, lang: string, version: string, ts: string, text: string|null}} */
export function cleanFeedback(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) throw bad("body");
  for (const k of Object.keys(body)) if (!KEYS.includes(k)) throw bad("unknown field " + String(k).slice(0, 24));
  /** @type {Record<string, string>} */
  const out = {};
  for (const [k, re] of Object.entries(RULES)) {
    const v = body[k];
    if (typeof v !== "string" || !re.test(v)) throw bad(k);
    out[k] = v;
  }
  if (!Number.isFinite(Date.parse(out.ts))) throw bad("ts");
  let text = null;
  if (body.text != null) {
    if (typeof body.text !== "string") throw bad("text");
    if (body.text.length > MAX_TEXT) throw bad("text too long");
    text = scrubContact(body.text.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")).trim() || null;
  }
  return { page: out.page, section: out.section, rating: out.rating, lang: out.lang, version: out.version, ts: out.ts, text };
}

/** POST /v1/beta/feedback (the router checked the switch and the Origin) @param {any} env @param {Request} request @param {any} body */
export async function submitFeedback(env, request, body) {
  const v = cleanFeedback(body);
  const who = await callerHash(env, request, "beta_feedback");
  const t = now();
  const lim = await hitAll(env.DB, [
    { key: "betafb:" + who, limit: BETA_FEEDBACK_CALLER_HOUR, win: 3600 },
    { key: "betafb:day", limit: globalDay(env), win: 86400, offset: BKK_OFFSET }
  ], t);
  if (!lim.ok) throw new HttpError(429, "too many feedback messages — please try again later", { code: "rate_limited", retryAfter: lim.retryAfter });
  await env.DB.prepare("INSERT INTO beta_feedback (id, page, section, rating, text, lang, app_version, client_ts, created_at) " +
    "VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)")
    .bind(randomId(12), v.page, v.section, v.rating, v.text, v.lang, v.version, v.ts, t).run();
  log("beta.feedback", { rating: v.rating }); // a counter only: never the text
  return { ok: true };
}
