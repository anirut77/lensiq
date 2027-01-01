#!/usr/bin/env node
// tools/owner-values.mjs — owner values (PromptPay ID, staff PIN, prices, VAT) that must never sit in git (owner entries 204 / 206,
// golive T3). The owner keeps them in owner-values.local.json (git-ignored; template: owner-values.template.json, placeholders only).
// At deploy time this tool writes them into the BUILT site's lensiq-owner-values.js; the committed lensiq-owner-values.js is a
// placeholder that sets nothing, so the committed code falls back to its placeholders ("ราคายังไม่กำหนด", no QR, no PIN).
//   node tools/owner-values.mjs check  [--file F]            validate; prints only masked shapes, never a value; exit 0 ok, 1 refused
//   node tools/owner-values.mjs inject --out DIR [--file F]  validate, then write DIR/lensiq-owner-values.js (DIR = a built site such as
//                                                            _site/ or a --customer bundle, never the repo itself)
//   --from-env NAME   read the JSON from environment variable NAME instead of a file (for a deploy job that keeps it as a secret)
// Default file: <repo>/owner-values.local.json. A values file inside the repo must be git-ignored and untracked, or it is refused.
// Nothing is sent anywhere; no provider is called. Doc: docs/OWNER-VALUES.md. Locked test: tests/unit/golive-g2-1224.test.js.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const Prices = require("../lensiq-rates.js");
const Pay = require("../lensiq-pay.js");
export const OUT_NAME = "lensiq-owner-values.js";
export const LOCAL_NAME = "owner-values.local.json";
const TOP = ["promptpayId", "staffPin", "vatIncluded", "prices", "siteBaseUrl", "contactUrl", "contactText", "_comment"];

/** the public site base for the "ดูต่อที่บ้าน" QR: a plain https address (no user, query or hash), trailing slash stripped; else null
 *  (key siteBaseUrl; owner inbox 219 calls it site_base_url) @param {any} s @returns {string|null} */
export function siteBaseUrl(s) {
  if (typeof s !== "string") return null;
  const t = s.trim();
  if (!t || /[?#\s]/.test(t)) return null;
  let u; try { u = new URL(t); } catch { return null; }
  if (u.protocol !== "https:" || u.username || u.password || !u.hostname || u.search || u.hash) return null;
  return u.origin + u.pathname.replace(/\/+$/, "");
}

/** the refund / contact channel shown on terms.html and help.html (keys contactUrl, contactText; owner entry 240): an https address without
 *  user, password or spaces / contact text up to 120 characters without markup; else null (pages show "contact the booth staff") @param {any} s */
export function contactUrl(s) {
  if (typeof s !== "string") return null;
  const t = s.trim();
  if (!t || t.length > 300 || /\s/.test(t)) return null;
  let u; try { u = new URL(t); } catch { return null; }
  return u.protocol === "https:" && !u.username && !u.password && u.hostname ? t : null;
}
/** @param {any} s @returns {string|null} */
export function contactText(s) {
  if (typeof s !== "string") return null;
  const t = s.trim();
  return t && t.length <= 120 && !/[<>\u0000-\u001f]/.test(t) ? t : null;
}

/** base + a plain page name + optional ?lang= (th|en|zh) only: never ?booth / ?kiosk / ?beta, a PIN, a price or personal data; else null
 *  @param {any} base @param {string} [page] @param {string} [lang] @returns {string|null} */
export function homeLink(base, page, lang) {
  const b = siteBaseUrl(base);
  if (!b) return null;
  if (page !== undefined && !/^[a-z0-9-]+\.html$/.test(page)) return null;
  if (lang !== undefined && !["th", "en", "zh"].includes(lang)) return null;
  return b + "/" + (page || "") + (lang ? "?lang=" + lang : "");
}

/** masked shape: digits -> #, letters -> x (the value itself is never printed) @param {any} v */
export const mask = v => String(v).replace(/\d/g, "#").replace(/[A-Za-z]/g, "x").replace(/[^#x]/g, "·").slice(0, 24);

/** validate an owner-values object @param {any} o @returns {{ok: boolean, errors: string[], summary: string[]}} */
export function validate(o) {
  const errors = [], summary = [];
  if (!o || typeof o !== "object" || Array.isArray(o)) return { ok: false, errors: ["not a JSON object"], summary };
  for (const k of Object.keys(o)) if (!TOP.includes(k)) errors.push("unknown field " + JSON.stringify(k));
  const id = o.promptpayId;
  if (id !== undefined && id !== null) {
    const st = typeof id === "string" ? Pay.idState(id.trim()) : "invalid";
    if (st === "invalid") errors.push("promptpayId is not a PromptPay ID shape (shape " + mask(id) + ")");
    summary.push("promptpayId: " + (st === "ok" ? "set (" + mask(id) + ")" : "placeholder"));
  } else summary.push("promptpayId: placeholder");
  const pin = o.staffPin;
  if (pin !== undefined && pin !== null) {
    if (typeof pin !== "string") errors.push("staffPin must be text");
    else if (pin.trim() !== "STAFF_PIN_PLACEHOLDER" && pin.trim().length < 4) errors.push("staffPin must be 4 characters or more");
    summary.push("staffPin: " + (typeof pin === "string" && Pay.pinUsable(pin) ? "set (" + pin.trim().length + " characters)" : "placeholder"));
  } else summary.push("staffPin: placeholder");
  if (o.vatIncluded !== undefined && o.vatIncluded !== null && typeof o.vatIncluded !== "boolean") errors.push("vatIncluded must be true, false or null");
  summary.push("vatIncluded: " + (typeof o.vatIncluded === "boolean" ? String(o.vatIncluded) : "not decided"));
  const p = o.prices;
  if (p !== undefined && p !== null) {
    if (typeof p !== "object" || Array.isArray(p)) errors.push("prices must be an object");
    else for (const k of Object.keys(p)) {
      const v = p[k];
      if (!Prices.KEYS.includes(k)) { errors.push("unknown price key " + JSON.stringify(k)); continue; }
      if (v === null) { summary.push("price " + k + ": not set"); continue; }
      if (Prices.amount(v) === null) { errors.push("price " + k + " must be null or a number above 0 up to " + Prices.MAX); continue; }
      if (!Prices.PACKAGES[k].enabled) { errors.push("price " + k + " is not on sale (disabled in lensiq-rates.js): leave it null"); continue; }
      summary.push("price " + k + ": set");
    }
  }
  const sb = o.siteBaseUrl;
  if (sb !== undefined && sb !== null && sb !== "" && !siteBaseUrl(sb)) errors.push("siteBaseUrl must be a plain https address (no user, ? or #)");
  summary.push("siteBaseUrl: " + (siteBaseUrl(sb) ? "set" : "not set (QR hidden)"));
  for (const [key, fn] of [["contactUrl", contactUrl], ["contactText", contactText]]) {
    const v = /** @type {any} */ (o)[key];
    if (v !== undefined && v !== null && v !== "" && !fn(v)) errors.push(key + (key === "contactUrl" ? " must be an https address (no user, no spaces, 300 characters at most)"
      : " must be plain text of 120 characters at most (no < > or line breaks)"));
    summary.push(key + ": " + (fn(v) ? "set" : "not set (pages show the booth-staff wording)"));
  }
  return { ok: errors.length === 0, errors, summary };
}

/** the built lensiq-owner-values.js text for a VALID object (only known fields, trimmed) @param {any} o */
export function render(o) {
  /** @type {any} */
  const out = {};
  if (typeof o.promptpayId === "string" && Pay.idState(o.promptpayId.trim()) === "ok") out.promptpayId = o.promptpayId.trim();
  if (typeof o.staffPin === "string" && Pay.pinUsable(o.staffPin)) out.staffPin = o.staffPin.trim();
  if (typeof o.vatIncluded === "boolean") out.vatIncluded = o.vatIncluded;
  const home = siteBaseUrl(o.siteBaseUrl); // lane R: the booth screen's "ดูต่อที่บ้าน" QR reads it as homeUrl (valid https base only, else no key)
  if (home) out.homeUrl = home;
  if (contactUrl(o.contactUrl)) out.contactUrl = contactUrl(o.contactUrl);
  if (contactText(o.contactText)) out.contactText = contactText(o.contactText);
  out.prices = {};
  for (const k of Prices.KEYS) { const v = o.prices && o.prices[k]; out.prices[k] = Prices.PACKAGES[k].enabled ? Prices.amount(v) : null; }
  return "/* lensiq-owner-values.js — written at deploy time by tools/owner-values.mjs from the owner's git-ignored values; never commit this version. */\n" +
    "(function (W) { W.LENSIQ_OWNER_VALUES = Object.freeze(" + JSON.stringify(out) + "); })(window);\n";
}

/** is a path inside the repo, and if so is it git-ignored and untracked? @param {string} file */
export function repoStatus(file) {
  let real; try { real = realpathSync(file); } catch { real = resolve(file); }
  const rel = relative(realpathSync(repo), real);
  if (rel.startsWith("..") || rel === "" || resolve(rel) === rel) return { inside: false, ignored: false, tracked: false };
  const git = (/** @type {string[]} */ a) => { try { return execFileSync("git", ["-C", repo, ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { return null; } };
  const ignored = git(["check-ignore", "-q", "--no-index", rel]) !== null;
  const tracked = !!git(["ls-files", "--", rel]);
  return { inside: true, ignored, tracked };
}

/** @param {string[]} argv @param {{log?: (s: string) => void, env?: any}} [io] @returns {number} exit code */
export function main(argv, io = {}) {
  const log = io.log || (s => process.stdout.write(s + "\n")), env = io.env || process.env;
  const cmd = argv[0], arg = (/** @type {string} */ n) => { const i = argv.indexOf(n); return i > -1 ? argv[i + 1] : undefined; };
  if (cmd !== "check" && cmd !== "inject") { log("usage: owner-values.mjs check|inject [--out DIR] [--file F | --from-env NAME]"); return 2; }
  let text, from;
  const envName = arg("--from-env");
  if (envName) { text = env[envName]; from = "environment " + envName; if (!text) { log("refused: " + from + " is empty"); return 1; } }
  else {
    const file = resolve(arg("--file") || join(repo, LOCAL_NAME)); from = relative(repo, file).startsWith("..") ? file : relative(repo, file);
    if (!existsSync(file)) { log("refused: no values file " + from + " (copy owner-values.template.json to " + LOCAL_NAME + ")"); return 1; }
    const st = repoStatus(file);
    if (st.inside && (st.tracked || !st.ignored)) { log("refused: " + from + " is inside the repo but " + (st.tracked ? "tracked by git" : "not git-ignored")); return 1; }
    text = readFileSync(file, "utf8");
  }
  let o; try { o = JSON.parse(text); } catch { log("refused: " + from + " is not valid JSON"); return 1; }
  const v = validate(o);
  for (const s of v.summary) log("  " + s);
  if (!v.ok) { for (const e of v.errors) log("refused: " + e); return 1; }
  if (cmd === "check") { log("ok: " + from); return 0; }
  const outArg = arg("--out");
  if (!outArg) { log("refused: inject needs --out DIR (a built site)"); return 2; }
  const out = resolve(outArg);
  let realOut; try { realOut = realpathSync(out); } catch { log("refused: no folder " + outArg); return 1; }
  if (realOut === realpathSync(repo)) { log("refused: --out is the repo itself (the committed placeholder stays as it is)"); return 1; }
  const target = join(realOut, OUT_NAME);
  if (!existsSync(target) || !existsSync(join(realOut, "lensiq-rates.js"))) { log("refused: " + outArg + " is not a built site (no " + OUT_NAME + " / lensiq-rates.js)"); return 1; }
  writeFileSync(target, render(o));
  log("ok: wrote " + join(outArg, OUT_NAME) + " (values not printed)");
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
