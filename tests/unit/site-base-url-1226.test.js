"use strict";
// tests/unit/site-base-url-1226.test.js — FIXED TEST SET, lane M (owner inbox 219): the base URL of the "ดูต่อที่บ้าน" QR is an
// OWNER VALUE, optional key `siteBaseUrl` (camelCase like promptpayId / staffPin; the inbox name site_base_url maps to it).
// Written and locked (evals-locks/site-base-url-1226.sha256) BEFORE the code. Synthetic URL only: https://example.invalid.
//   U1 validate: absent / null / "" = fine and hidden; https accepted; trailing slash stripped; http, query, fragment, credentials,
//      javascript:, relative, non-text refused; the log summary never prints the URL
//   U2 siteBaseUrl() / homeLink(): normalised base; homeLink adds only a plain page name and ?lang=th|en|zh; never booth / kiosk / beta / pin / price
//   R1 take-home card: no QR when empty; QR when set (also through the CLI values file); the QR text has no booth / kiosk / beta / PIN / price
//   R2 hygiene: the template and the built owner-values file are unchanged in shape; render() does not carry the URL; docs name the key;
//      the shared scripts do not mention it; no real domain in the new files
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const OV = () => import("../../tools/owner-values.mjs");
const BC = () => import("../../tools/booth-cards.mjs");
const SYN = "https://example.invalid";
const FORBID = /booth|kiosk|beta|pin|price|promptpay|token|name|birth/i;

test("U1 validate: empty = hidden, https accepted, everything else refused, the URL is never printed", async () => {
  const { validate } = await OV();
  for (const ok of [{}, { siteBaseUrl: null }, { siteBaseUrl: "" }, { siteBaseUrl: SYN }, { siteBaseUrl: SYN + "/" }, { siteBaseUrl: SYN + "/app" }]) {
    assert.equal(validate(ok).ok, true, JSON.stringify(ok));
  }
  for (const bad of ["http://example.invalid", "example.invalid", "//example.invalid", "javascript:alert(1)", "data:text/html,x", "ftp://example.invalid",
    SYN + "?booth=1", SYN + "/?x=1", SYN + "#x", SYN + "/#x", "https://user:pw@example.invalid", "https://user@example.invalid", "https://", " ", "https://exa mple.invalid"]) {
    assert.equal(validate({ siteBaseUrl: bad }).ok, false, bad);
  }
  for (const bad of [5, true, [], {}]) assert.equal(validate({ siteBaseUrl: bad }).ok, false, JSON.stringify(bad));
  const r = validate({ siteBaseUrl: SYN }), e = validate({ siteBaseUrl: "http://example.invalid/secret-path" });
  assert.ok(r.summary.some(s => /^siteBaseUrl: set/.test(s)));
  assert.ok(validate({}).summary.some(s => /^siteBaseUrl: not set/.test(s)));
  assert.ok(!JSON.stringify(r).includes("example.invalid"), "summary has no URL");
  assert.ok(!JSON.stringify(e).includes("example.invalid") && !JSON.stringify(e).includes("secret-path"), "errors have no URL");
});

test("U2 siteBaseUrl() and homeLink(): normalised, no booth / kiosk / beta / PIN / price, only ?lang", async () => {
  const { siteBaseUrl, homeLink } = await OV();
  assert.equal(siteBaseUrl(SYN), SYN);
  assert.equal(siteBaseUrl(SYN + "/"), SYN);
  assert.equal(siteBaseUrl("  " + SYN + "/app/  "), SYN + "/app");
  for (const none of ["", "   ", null, undefined, 5, "http://example.invalid", SYN + "?booth", SYN + "#a", "https://u:p@example.invalid", "javascript:1"]) {
    assert.equal(siteBaseUrl(none), null, String(none));
  }
  assert.equal(homeLink(SYN), SYN + "/");
  assert.equal(homeLink(SYN + "/", "tarot.html", "en"), SYN + "/tarot.html?lang=en");
  assert.equal(homeLink(SYN + "/app", "bazi.html"), SYN + "/app/bazi.html");
  assert.equal(homeLink("", "tarot.html"), null);
  assert.equal(homeLink("http://example.invalid", "tarot.html"), null);
  assert.equal(homeLink(SYN, "../x.html"), null);
  assert.equal(homeLink(SYN, "tarot.html?booth=1"), null);
  assert.equal(homeLink(SYN, "tarot.html", "xx"), null);
  for (const p of [undefined, "tarot.html", "bazi.html"]) for (const l of [undefined, "th", "en", "zh"]) {
    const u = homeLink(SYN, p, l);
    assert.ok(u && !FORBID.test(u.slice(SYN.length)), String(u));
    assert.ok(!/[#@]|\?(?!lang=(th|en|zh)$)/.test(u), String(u));
  }
});

test("R1 take-home card: no QR when empty, a QR of the base URL when set, nothing personal inside", async () => {
  const { buildCards } = await BC(), { matrix } = require("../../lensiq-promptpay.js");
  const base = { promptpayId: "PROMPTPAY_ID_PLACEHOLDER", staffPin: "STAFF_PIN_PLACEHOLDER", vatIncluded: null, prices: {} };
  for (const v of [base, { ...base, siteBaseUrl: "" }, { ...base, siteBaseUrl: null }, { ...base, siteBaseUrl: "http://example.invalid" }]) {
    const h = buildCards(v, {})[1].html;
    assert.ok(!/data-qr/.test(h) && !/<a /i.test(h) && !/href=/i.test(h), "no QR, no link when empty or invalid");
  }
  const set = buildCards({ ...base, siteBaseUrl: SYN + "/" }, {})[1].html;
  assert.match(set, /data-qr/); assert.match(set, /example\.invalid/); assert.ok(!/href=/i.test(set));
  assert.ok(!/DRAFT/.test(set), "a set base URL is not a draft");
  assert.ok(matrix(SYN + "/").size > 0);
  const own = buildCards({ ...base, siteBaseUrl: SYN }, { onlineUrl: "https://other.invalid/" })[1].html;
  assert.match(own, /other\.invalid/, "an explicit --online-url still wins");
  for (const t of [set, own]) assert.ok(!/\?|booth=|kiosk|beta=/i.test((t.match(/<p class="url">[^<]*<\/p>/) || [""])[0]));
});

test("R1b the CLI takes the base URL from the values file; a bad one is refused without printing it", async () => {
  const { main } = await BC(), os = require("node:os");
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "lq-m-")), out = path.join(tmp, "o"), lines = [];
  const run = (obj, extra = []) => { lines.length = 0; return main(["--out", out, "--no-pdf", "--from-env", "LQ_M", ...extra], { log: s => lines.push(s), env: { LQ_M: JSON.stringify(obj) } }); };
  try {
    assert.equal(await run({ siteBaseUrl: SYN }), 0);
    const f = fs.readdirSync(out).find(n => /^take-home/.test(n));
    assert.match(fs.readFileSync(path.join(out, f), "utf8"), /data-qr/);
    assert.ok(!lines.join("\n").includes("example.invalid"), "the log has no URL");
    assert.equal(await run({}), 0);
    assert.ok(!/data-qr/.test(fs.readFileSync(path.join(out, f), "utf8")), "empty = no QR");
    assert.equal(await run({ siteBaseUrl: "http://example.invalid?booth=1" }), 1);
    assert.ok(!lines.join("\n").includes("example.invalid"), "the refusal has no URL");
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

test("R2 hygiene: template and built file unchanged in shape, shared scripts untouched, docs name the key, no real domain", async () => {
  const { render } = await OV();
  assert.deepEqual(Object.keys(JSON.parse(read("owner-values.template.json"))).filter(k => k !== "_comment").sort(), ["prices", "promptpayId", "staffPin", "vatIncluded"]);
  assert.ok(!/siteBaseUrl|site_base_url/.test(render({ siteBaseUrl: SYN, prices: {} })), "the built browser file does not carry it");
  assert.ok(!/siteBaseUrl|site_base_url/.test(read("lensiq-owner-values.js") + read("lensiq-config.js") + read("nav.js") + read("pay-booth.js")));
  const doc = read("docs/OWNER-VALUES.md");
  assert.match(doc, /siteBaseUrl/); assert.match(doc, /site_base_url/);
  const mine = ["tools/owner-values.mjs", "tools/booth-cards.mjs", "docs/OWNER-VALUES.md", "tests/unit/site-base-url-1226.test.js"];
  for (const f of mine) {
    const t = read(f);
    if (f.startsWith("tests/")) { for (const l of t.split("\n")) assert.ok(l.length <= 400, f + " line too long"); continue; } // this file holds bad inputs on purpose
    for (const m of t.match(/https:\/\/[A-Za-z0-9.-]+/g) || []) assert.match(m, /example\.invalid|sample\.example|home\.example|other\.invalid|github\.com|claude\.com|<the|^https:\/\/\.\.\.$/i, f + " " + m);
    if (!f.endsWith(".md")) for (const l of t.split("\n")) assert.ok(l.length <= 400, f + " line too long");
  }
});
