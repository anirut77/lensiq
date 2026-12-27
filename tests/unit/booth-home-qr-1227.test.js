"use strict";
// tests/unit/booth-home-qr-1227.test.js — FIXED TEST SET, lane R (owner entry 220, 27 Dec): the "ดูต่อที่บ้าน" QR also on the BOOTH SCREEN
// (the booth panel's final state), from the same owner value `siteBaseUrl` as the printed card. Written and locked
// (evals-locks/booth-home-qr-1227.sha256) BEFORE the code. Synthetic address only: https://example.invalid.
//   Q1 owner-values render(): a valid siteBaseUrl reaches the built browser file under the browser key homeUrl (normalised, trailing slash
//      stripped); absent / empty / null writes no key; the validator still refuses http, ?, #, credentials; no other value changes
//   Q2 pay-booth homeUrl(win, lang): hidden (null) for no value, empty, non-text, http, relative, query, hash, credentials, javascript:;
//      shown as base + "/?lang=<lang>" only; never ?booth / ?kiosk / ?beta, whatever the page address or the stored value
//   Q3 captions: TH / EN / ZH, same keys, each in its own language, hedged wording, no guarantee claim
//   Q4 source: the new code reads only the injected value, draws with the in-repo generator (vendor qrcode + LQPromptPay.draw), loads
//      same-origin scripts only, makes no network call; the committed placeholder and shared scripts do not name the key; switches stay OFF
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const strip = t => t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const OV = () => import("../../tools/owner-values.mjs");
const B = () => require("../../pay-booth.js");
const SYN = "https://example.invalid";
const LANGS = ["th", "en", "zh"];
const THAI = /[\u0E00-\u0E7F]/, HAN = /[\u4E00-\u9FFF]/;
const built = txt => { const w = {}; vm.runInNewContext(txt, { window: w }); return w.LENSIQ_OWNER_VALUES; };
const win = v => ({ LENSIQ_OWNER_VALUES: v, location: { search: "?booth&lang=th", origin: "https://x.test" }, document: { referrer: "" } });

test("Q1 render(): siteBaseUrl reaches the built browser file as homeUrl only when valid", async () => {
  const { render, validate } = await OV();
  assert.equal(built(render({ siteBaseUrl: SYN, prices: {} })).homeUrl, SYN);
  assert.equal(built(render({ siteBaseUrl: " " + SYN + "/app/ ", prices: {} })).homeUrl, SYN + "/app");
  for (const none of [{}, { siteBaseUrl: null }, { siteBaseUrl: "" }]) assert.ok(!("homeUrl" in built(render(Object.assign({ prices: {} }, none)))), JSON.stringify(none));
  for (const bad of ["http://example.invalid", SYN + "?booth=1", SYN + "/?kiosk", SYN + "#x", "https://u:p@example.invalid", "javascript:1", "example.invalid"]) {
    assert.equal(validate({ siteBaseUrl: bad }).ok, false, bad);
    assert.ok(!("homeUrl" in built(render({ siteBaseUrl: bad, prices: {} }))), "render never carries an invalid value: " + bad);
  }
  const a = built(render({ prices: { full: null } }));
  let b;
  b = JSON.parse(JSON.stringify(built(render({ siteBaseUrl: SYN, prices: { full: null } })))); delete b.homeUrl; assert.deepEqual(b, JSON.parse(JSON.stringify(a)), "no other value changes");
  assert.ok(!/siteBaseUrl|site_base_url/.test(render({ siteBaseUrl: SYN, prices: {} })));
});

test("Q2 homeUrl(): hidden unless valid; base + /?lang= only; never ?booth / ?kiosk", () => {
  const P = B(); assert.equal(typeof P.homeUrl, "function");
  for (const l of LANGS) assert.equal(P.homeUrl(win({ homeUrl: SYN }), l), SYN + "/?lang=" + l);
  assert.equal(P.homeUrl(win({ homeUrl: SYN + "/app" }), "en"), SYN + "/app/?lang=en");
  assert.equal(P.homeUrl(win({ homeUrl: SYN + "/" }), "zh"), SYN + "/?lang=zh");
  for (const none of [undefined, null, {}, { homeUrl: "" }, { homeUrl: "  " }, { homeUrl: 5 }, { homeUrl: true }, { homeUrl: [] }, { homeUrl: {} },
    { homeUrl: "http://example.invalid" }, { homeUrl: "example.invalid" }, { homeUrl: "//example.invalid" }, { homeUrl: "javascript:alert(1)" },
    { homeUrl: "data:text/html,x" }, { homeUrl: SYN + "?booth=1" }, { homeUrl: SYN + "/?kiosk" }, { homeUrl: SYN + "#x" }, { homeUrl: "https://u:p@example.invalid" },
    { homeUrl: "https://" }, { homeUrl: "https://exa mple.invalid" }, { siteBaseUrl: SYN }]) {
    assert.equal(P.homeUrl(win(none), "th"), null, JSON.stringify(none));
  }
  assert.equal(P.homeUrl({}, "th"), null); assert.equal(P.homeUrl(null, "th"), null);
  const u = P.homeUrl(win({ homeUrl: SYN }), "th");
  assert.ok(!/booth|kiosk|beta|pin|price|token/i.test(u), "no booth / kiosk / beta / PIN / price in the QR address");
  assert.equal(new URL(u).search, "?lang=th");
  assert.equal(P.homeUrl(Object.assign(win({ homeUrl: SYN }), { location: { search: "?booth&kiosk=1&beta=1" } }), "en"), SYN + "/?lang=en", "the page address is never copied");
  assert.equal(P.homeUrl(win({ homeUrl: SYN }), "xx"), SYN + "/?lang=th", "unknown language falls back to th");
});

test("Q3 captions: TH / EN / ZH, own language, hedged", () => {
  const T = B().TEXT;
  for (const l of LANGS) assert.ok(String(T[l].h_cap || "").trim().length > 8, l);
  assert.ok(THAI.test(T.th.h_cap)); assert.ok(HAN.test(T.zh.h_cap)); assert.ok(!THAI.test(T.en.h_cap + T.zh.h_cap));
  assert.match(T.th.h_cap, /ที่บ้าน/); assert.match(T.en.h_cap, /home/i); assert.match(T.zh.h_cap, /在家|回家|家/);
  assert.ok(!/รับประกัน|guarantee|保证|100%|แม่น|accurate/i.test(LANGS.map(l => T[l].h_cap).join(" ")));
});

test("Q4 source: in-repo QR generator, same-origin, no network, nothing new in shared files, switches OFF", () => {
  const js = strip(read("pay-booth.js"));
  assert.match(js, /LQPromptPay\.draw\(/); assert.match(js, /vendor\/qrcode-generator\/qrcode\.js/);
  assert.ok(!/\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|importScripts|https?:\/\/|new Image\b|\.src\s*=/.test(js));
  for (const m of js.matchAll(/setAttribute\("src",\s*"([^"]+)"/g)) assert.match(m[1], /^\.\.\/[a-z/.-]+\.js\?v=\d+$/, "same-origin relative scripts only: " + m[1]);
  assert.ok(!/siteBaseUrl|site_base_url/.test(read("pay-booth.js") + read("lensiq-owner-values.js") + read("lensiq-config.js") + read("nav.js")));
  assert.ok(!/LENSIQ_BOOTH_PANEL\s*=\s*true|LENSIQ_PAY_ON\s*=\s*true/.test(read("lensiq-pay-config.js") + js), "switches stay OFF");
  assert.equal(B().active({ LENSIQ_OWNER_VALUES: { homeUrl: SYN }, location: { search: "?booth" } }), false, "a valid value alone never turns the panel on");
  assert.ok(!/homeUrl/.test(read("lensiq-pay.js") + read("pay.js")), "the pay page itself does not read it");
  assert.match(read("docs/OWNER-VALUES.md"), /booth screen|booth panel/i);
});
