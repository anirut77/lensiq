// RE-LOCK relock8 (2026-12-31, lane B integ-train-seo-1231, OWNER ORDER Tum 31 Dec: merge train; PARKED 237 or as given): T8 forbidden pattern /\.src\s*=/ exempts exactly the one booth-lang.js loader assignment in lensiq-pay-unlock.js (PARKED 234, owner approved 29 Dec / order 31 Dec); other patterns unchanged; no assertion removed, skipped or loosened.
//   ~/LENSIQ-field/evals/pay-s61-1223/relock8/REASON.txt
"use strict";
// tests/unit/pay-s61-1223.test.js — FIXED TEST SET, slot S61 (owner entry 200 item 1): "Pay-ready" scaffold behind the OFF
// switch LENSIQ_PAY_ON. Written and locked (evals-locks/pay-s61-1223.sha256) BEFORE lensiq-pay.js / lensiq-pay-config.js / pay.js /
// pay/index.html exist. Everything is client side: no backend, no provider, no network, no real PromptPay ID / price / PIN.
//   T1 lensiq-pay-config.js: defaults (switch false, placeholder ID, every price null, placeholder PIN); only a pre-set `true` turns it on
//   T2 price handling: null / 0 / negative / NaN / text = the "not set" state (never a price); a set price is a 2-decimal amount
//   T3 PromptPay payload: placeholder ID -> no payload (no QR); a synthetic valid ID + amount -> EMVCo payload, CRC-16/CCITT-FALSE
//      verified against an independent implementation, amount tag 54, TH / 764
//   T4 unlock store: unlock -> isUnlocked until expiry, then false; revoke; corrupt / blocked storage = locked; bad ids / methods refused
//   T5 switch OFF = no-op: unlock writes nothing and returns false, isUnlocked is false even over a valid stored token
//   T6 staff PIN: placeholder / short / empty PIN never matches; exact PIN matches; lock-out after 5 wrong tries (in memory)
//   T7 slip: file type / size check, hash flag only (no file bytes) in storage
//   T8 nothing leaves the device and nothing existing is touched: no network API in the new JS; no existing page / nav / sw / sitemap names pay
//      relock3 (owner-approved 2026-12-24, entry 204, T2): the fortune readings link the pay page in exactly two ways, checked below:
//      lensiq-config.js loads the unlock check in its LENSIQ_FORTUNE_PAID loader, fortune-paid.js opens pay/index.html
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const PAY = () => require("../../lensiq-pay.js");
const PP = require("../../lensiq-promptpay.js");

// synthetic national-ID-shaped target built at run time (never a literal): body 1..9,0,1,2 + Thai-ID check digit
function syntheticId() {
  const body = "1234567890" + "12";
  let s = 0; for (let i = 0; i < 12; i++) s += +body[i] * (13 - i);
  return body + ((11 - (s % 11)) % 10);
}
function crcRef(str) { // independent CRC-16/CCITT-FALSE
  let c = 0xffff;
  for (const ch of Buffer.from(str, "utf8")) { c ^= ch << 8; for (let k = 0; k < 8; k++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff; }
  return c.toString(16).toUpperCase().padStart(4, "0");
}
function memStore() {
  const m = new Map();
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); }, _m: m };
}
function runConfig(pre) {
  const win = Object.assign({}, pre || {});
  vm.runInNewContext(read("lensiq-pay-config.js"), { window: win });
  return win;
}

test("T1 config defaults: switch OFF, placeholder ID, null prices, placeholder PIN; only a pre-set true turns it on", () => {
  const w = runConfig();
  assert.equal(w.LENSIQ_PAY_ON, false);
  assert.equal(w.LENSIQ_PROMPTPAY_ID, "PROMPTPAY_ID_PLACEHOLDER");
  assert.equal(w.LENSIQ_STAFF_PIN, "STAFF_PIN_PLACEHOLDER");
  assert.deepEqual(Object.keys(w.LENSIQ_PRICES).sort(), ["bundle-3", "couple", "full", "plus", "single-topic", "tourist", "year"]); // relock (owner entry 214): the launch set, no group
  for (const k of Object.keys(w.LENSIQ_PRICES)) assert.equal(w.LENSIQ_PRICES[k], null, k + " is a placeholder (null), never a price");
  assert.equal(w.LENSIQ_PAY_UNLOCK_HOURS, 24);
  assert.equal(runConfig({ LENSIQ_PAY_ON: true }).LENSIQ_PAY_ON, true);
  for (const v of [1, "true", "1", {}, "on"]) assert.equal(runConfig({ LENSIQ_PAY_ON: v }).LENSIQ_PAY_ON, false, String(v));
  // values the owner set before the config runs are kept
  assert.equal(runConfig({ LENSIQ_PROMPTPAY_ID: "x-owner" }).LENSIQ_PROMPTPAY_ID, "x-owner");
  assert.equal(runConfig({ LENSIQ_PRICES: { full: 5 } }).LENSIQ_PRICES.full, 5);
  const src = read("lensiq-pay-config.js");
  assert.ok(!/\d{9,}/.test(src), "no long digit run (phone / ID shaped) in the config");
  assert.ok(!/https?:\/\//.test(src));
});

test("T2 price state: only a finite number above 0 is a price; everything else is the not-set state", () => {
  const P = PAY();
  assert.deepEqual(P.PLANS, ["full", "single-topic", "bundle-3", "couple", "tourist", "year", "plus"]); // relock (owner entry 214)
  for (const v of [null, undefined, 0, -1, NaN, Infinity, "", "99", "abc", {}, [], true]) {
    const s = P.priceState("full", { full: v });
    assert.equal(s.set, false, String(v)); assert.equal(s.amount, null);
  }
  assert.equal(P.priceState("full", null).set, false);
  assert.equal(P.priceState("nope", { nope: 5 }).set, false, "unknown plan");
  const ok = P.priceState("single-topic", { "single-topic": 10.005 });
  assert.equal(ok.set, true); assert.equal(ok.amount, 10.01);
  assert.equal(P.priceState("year", { year: 7 }).amount, 7);
  assert.equal(P.priceState("year", { year: 1e8 }).set, false, "above the PromptPay ceiling");
  // labels: Thai / English / Chinese; the not-set label is visibly a placeholder
  assert.equal(P.priceLabel("full", { full: null }, "th"), "ราคายังไม่กำหนด");
  assert.equal(P.priceLabel("full", { full: null }, "en"), "Price not set yet");
  assert.equal(P.priceLabel("full", { full: null }, "zh"), "价格尚未设定");
  assert.match(P.priceLabel("full", { full: 12 }, "th"), /12/);
  assert.match(P.priceLabel("full", { full: 12 }, "en"), /THB/);
  assert.equal(P.priceLabel("full", {}, "fr"), P.priceLabel("full", {}, "th"), "unknown language falls back to Thai");
  assert.deepEqual(Object.keys(P.TEXT).sort(), ["en", "th", "zh"]);
  const keys = Object.keys(P.TEXT.th).sort();
  assert.deepEqual(Object.keys(P.TEXT.en).sort(), keys); assert.deepEqual(Object.keys(P.TEXT.zh).sort(), keys);
  for (const l of ["en", "zh"]) for (const k of keys) assert.ok(String(P.TEXT[l][k]).length > 0, l + "." + k);
  for (const k of keys) assert.ok(!/[\u0E00-\u0E7F]/.test(P.TEXT.en[k] + P.TEXT.zh[k]), "no Thai inside en / zh: " + k);
});

test("T3 payload: the placeholder ID builds no QR; a synthetic valid ID builds a CRC-correct EMVCo payload", () => {
  const P = PAY();
  assert.equal(P.idState("PROMPTPAY_ID_PLACEHOLDER"), "placeholder");
  assert.equal(P.idState(""), "placeholder"); assert.equal(P.idState(null), "placeholder");
  assert.equal(P.idState("12345"), "invalid");
  assert.equal(P.idState(syntheticId()), "ok");
  assert.equal(P.qrPayload("PROMPTPAY_ID_PLACEHOLDER", 50), null);
  assert.equal(P.qrPayload("12345", 50), null);
  assert.equal(P.qrPayload(syntheticId(), 0), null);
  assert.equal(P.qrPayload(syntheticId(), null), null);
  assert.equal(P.qrPayload(syntheticId(), "50"), null);
  const id = syntheticId();
  const p = P.qrPayload(id, 49.5);
  assert.equal(typeof p, "string");
  assert.equal(p.slice(-4), crcRef(p.slice(0, -4)), "CRC-16/CCITT-FALSE matches an independent implementation");
  assert.ok(p.startsWith("000201"), "payload format indicator");
  assert.ok(p.includes("010212"), "dynamic QR (one-time amount)");
  assert.ok(p.includes("A000000677010111"), "PromptPay application id");
  assert.ok(p.includes("5802TH") && p.includes("5303764"), "country TH, currency 764");
  assert.ok(p.includes("540549.50"), "amount tag 54");
  assert.ok(p.includes("0213" + id), "national ID target (tag 02)");
  const parsed = PP.parse(p);
  assert.equal(parsed.ok, true); assert.equal(parsed.crcOk, true); assert.equal(parsed.amount, 49.5);
  // the placeholder text itself, built the same way, has a valid CRC but is never offered as a QR
  const raw = PP.payload("PROMPTPAY_ID_PLACEHOLDER", 1);
  assert.equal(raw.slice(-4), crcRef(raw.slice(0, -4)));
});

test("T4 unlock store: unlock until expiry, revoke, bad ids / methods, corrupt and blocked storage", () => {
  const P = PAY(); let t = 1_000_000_000_000;
  const st = memStore();
  const S = P.makeStore({ storage: st, now: () => t, hours: 2, on: () => true });
  assert.equal(S.isUnlocked("full"), false);
  assert.equal(S.unlock("full", "staff"), true);
  assert.equal(S.isUnlocked("full"), true);
  assert.equal(S.isUnlocked("group"), false, "per reading");
  assert.equal(S.expiresAt("full"), t + 2 * 3600 * 1000);
  t += 2 * 3600 * 1000 - 1; assert.equal(S.isUnlocked("full"), true, "1 ms before expiry");
  t += 1; assert.equal(S.isUnlocked("full"), false, "at expiry");
  assert.equal(S.expiresAt("full"), null);
  t += 10; assert.equal(S.unlock("group", "slip", { slipHash: "ab".repeat(32) }), true);
  const stored = JSON.parse(st.getItem("lq-pay-unlock"));
  assert.ok(!("full" in stored), "expired entries are pruned on write");
  assert.equal(stored.group.m, "slip"); assert.equal(stored.group.h, "ab".repeat(8), "hash flag only: 16 hex chars");
  assert.equal(S.revoke("group"), true); assert.equal(S.isUnlocked("group"), false);
  for (const bad of ["", " ", "a b", "../x", "x".repeat(65), null, undefined, 5, {}]) { assert.equal(S.unlock(bad, "staff"), false, String(bad)); assert.equal(S.isUnlocked(bad), false); }
  for (const bad of ["demo", "", null, "STAFF", "admin"]) assert.equal(S.unlock("full", bad), false, "method " + String(bad));
  assert.equal(S.isUnlocked("full"), false);
  st.setItem("lq-pay-unlock", "{not json"); assert.equal(S.isUnlocked("full"), false);
  st.setItem("lq-pay-unlock", JSON.stringify({ full: { m: "staff", exp: "soon" } })); assert.equal(S.isUnlocked("full"), false);
  st.setItem("lq-pay-unlock", JSON.stringify({ full: { m: "x", exp: t + 5000 } })); assert.equal(S.isUnlocked("full"), false, "unknown method in storage");
  const blocked = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); }, removeItem() { throw new Error("blocked"); } };
  const B = P.makeStore({ storage: blocked, now: () => t, hours: 2, on: () => true });
  assert.equal(B.isUnlocked("full"), false); assert.equal(B.unlock("full", "staff"), false);
  assert.equal(P.makeStore({ storage: null, now: () => t, on: () => true }).unlock("full", "staff"), false);
  // hours: bad values fall back to 24, clamped to 1..720
  for (const [h, want] of [[undefined, 24], [0, 24], [-3, 24], ["x", 24], [0.5, 1], [5, 5], [9999, 720]]) {
    const s2 = memStore(); const X = P.makeStore({ storage: s2, now: () => t, hours: h, on: () => true });
    X.unlock("full", "staff"); assert.equal(X.expiresAt("full"), t + want * 3600 * 1000, "hours " + String(h));
  }
});

test("T5 switch OFF is a no-op: nothing written, nothing unlocked, even over a valid stored token", () => {
  const P = PAY(); const t = 1_000_000_000_000;
  const st = memStore();
  const OFF = P.makeStore({ storage: st, now: () => t, hours: 2, on: () => false });
  assert.equal(OFF.unlock("full", "staff"), false);
  assert.equal(st._m.size, 0, "no write while OFF");
  const ON = P.makeStore({ storage: st, now: () => t, hours: 2, on: () => true });
  assert.equal(ON.unlock("full", "staff"), true);
  assert.equal(OFF.isUnlocked("full"), false, "OFF never reports unlocked");
  assert.equal(OFF.revoke("full"), false); assert.equal(ON.isUnlocked("full"), true, "OFF revoke left it");
  assert.equal(P.enabled({}), false); assert.equal(P.enabled({ LENSIQ_PAY_ON: 1 }), false); assert.equal(P.enabled({ LENSIQ_PAY_ON: true }), true);
  // the top-level API reads the page globals: with none present (Node) it is OFF
  assert.equal(P.isUnlocked("full"), false); assert.equal(P.unlock("full", "staff"), false);
});

test("T6 staff PIN: placeholder / unset / short never match; exact match; lock-out after five wrong tries", () => {
  const P = PAY();
  for (const pin of ["STAFF_PIN_PLACEHOLDER", "", null, undefined, "123", 4567, {}]) assert.equal(P.staffPinOk("STAFF_PIN_PLACEHOLDER", pin), false, String(pin));
  assert.equal(P.staffPinOk("", "4829"), false);
  assert.equal(P.staffPinOk("4829", "4829"), true);
  assert.equal(P.staffPinOk(" 4829 ", "4829"), true, "trimmed");
  assert.equal(P.staffPinOk("4828", "4829"), false);
  assert.equal(P.staffPinOk("48290", "4829"), false);
  let t = 5000; const G = P.makePinGuard({ now: () => t, max: 5, lockMs: 60000 });
  for (let i = 0; i < 4; i++) { assert.equal(G.try("0000", "4829"), "wrong"); }
  assert.equal(G.try("0000", "4829"), "locked", "fifth wrong try locks");
  assert.equal(G.try("4829", "4829"), "locked", "even the right PIN while locked");
  t += 60000; assert.equal(G.try("4829", "4829"), "ok");
  assert.equal(G.try("0000", "4829"), "wrong", "counter reset after a good PIN");
  assert.equal(G.try("4829", "STAFF_PIN_PLACEHOLDER"), "unset", "no PIN configured");
});

test("T7 slip: type / size check; only a hash flag is kept", async () => {
  const P = PAY();
  assert.equal(P.slipFileOk({ type: "image/jpeg", size: 1000 }), true);
  assert.equal(P.slipFileOk({ type: "image/png", size: 10 * 1024 * 1024 }), true);
  assert.equal(P.slipFileOk({ type: "image/png", size: 10 * 1024 * 1024 + 1 }), false);
  assert.equal(P.slipFileOk({ type: "image/png", size: 0 }), false);
  for (const ty of ["text/html", "application/pdf", "", "image/svg+xml", undefined]) assert.equal(P.slipFileOk({ type: ty, size: 100 }), false, String(ty));
  assert.equal(P.slipFileOk(null), false);
  const h = await P.hashBytes(new Uint8Array([1, 2, 3, 4]).buffer);
  assert.match(h, /^[0-9a-f]{64}$/);
  assert.equal(h, require("node:crypto").createHash("sha256").update(Buffer.from([1, 2, 3, 4])).digest("hex"));
});

test("T8 nothing leaves the device; nothing existing is touched; pay/index.html is inert-by-default and unlisted", () => {
  const files = ["lensiq-pay.js", "lensiq-pay-config.js", "pay.js", "lensiq-pay-unlock.js"]; // relock4: the split-out unlock check too
  for (const f of files) {
    const s = read(f);
    for (const re of [/\bfetch\s*\(/, /XMLHttpRequest/, /sendBeacon/, /WebSocket/, /EventSource/, /importScripts/, /https?:\/\//, /\bnew Image\b/,
      /\.src\s*=(?!\s*\(\/\\\/pay\\\/\/\.test\(String\(w\.location\.pathname\)\) \? \"\.\.\/\" : \"\"\) \+ \"booth-lang\.js\?v=1\";)/])
      assert.ok(!re.test(s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")), f + " must not match " + re);
    assert.ok(!/\b0[689]\d{8}\b/.test(s) && !/\b\d{13}\b/.test(s), f + ": no phone / ID shaped digits");
    assert.ok(!/document\.cookie/.test(s), f + ": no cookies");
  }
  const html = read("pay/index.html");
  assert.match(html, /<meta name="robots" content="noindex, nofollow">/);
  assert.match(html, /connect-src 'self'/); assert.ok(!/connect-src[^;]*https?:/.test(html));
  assert.ok(html.indexOf("lensiq-pay-config.js") > -1 && html.indexOf("lensiq-pay-config.js") < html.indexOf("lensiq-pay.js"), "config first");
  assert.ok(!/qrcode\.js|lensiq-promptpay\.js/.test(html), "QR code libraries are loaded by pay.js only when the switch is ON");
  assert.ok(!/[\u0E00-\u0E7F]/.test(html.replace(/<title[\s\S]*?<\/title>/, "")), "no static Thai: all text comes from lensiq-pay.js TEXT");
  // not listed anywhere: nav, service worker, sitemap, other pages
  for (const f of ["nav.js", "sw.js", "sitemap.xml", "index.html", "pricing.html", "checkout.html"]) {
    assert.ok(!/pay\.html|\bpay\/|lensiq-pay/.test(read(f)), f + " does not name the pay page");
  }
  // relock3 (owner-approved 2026-12-24, entry 204, T2): lensiq-config.js names only the unlock check, only inside its
  // LENSIQ_FORTUNE_PAID loader (after the beta block), and never the page; fortune-paid.js names only pay/index.html, once in code
  const strip = t => t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  const cfg = strip(read("lensiq-config.js")), at = cfg.indexOf("W.LENSIQ_FORTUNE_PAID !== true");
  assert.ok(at > cfg.indexOf("W.LENSIQ_BETA = on;") && cfg.indexOf("W.LENSIQ_BETA = on;") > 0, "the loader follows the beta block");
  assert.ok(!/pay\.html|\bpay\/|(?<![\w-])pay\.(?:js|css)/.test(read("lensiq-config.js")), "lensiq-config.js does not name the pay page");
  const named = [...cfg.matchAll(/lensiq-pay[\w.-]*(?:\?v=\d+)?/g)];
  // relock4 (g1c, owner-approved 2026-12-24 (entry 204) T2): the reading pages get lensiq-pay-unlock.js (no pay-page text), never lensiq-pay.js
  assert.deepEqual(named.map(m => m[0]).sort(), ["lensiq-pay-config.js?v=2", "lensiq-pay-unlock.js", "lensiq-pay-unlock.js?v=1"], "lensiq-config.js: the unlock check only");
  assert.ok(!/lensiq-pay\.js/.test(read("lensiq-config.js")), "lensiq-config.js never names lensiq-pay.js (the pay-page texts)");
  const un = strip(read("lensiq-pay-unlock.js"));
  assert.ok(!/TEXT|PLACEHOLDER|PROMPTPAY|PIN|price|[\u0E00-\u0E7F\u4E00-\u9FFF]/i.test(un), "lensiq-pay-unlock.js: no page text, no price / ID / PIN");
  for (const m of named) assert.ok(m.index > at && m.index < cfg.indexOf("window.LENSIQ_UX_ON ="), "inside the LENSIQ_FORTUNE_PAID loader");
  const fp = read("fortune-paid.js");
  assert.ok(!/pay\.html|lensiq-pay|(?<![\w-])pay\.(?:js|css)/.test(fp), "fortune-paid.js names no pay file but the page");
  assert.ok((fp.match(/\bpay\/[^\s"'`)]*/g) || []).every(x => x === "pay/index.html"), "fortune-paid.js: pay/index.html only");
  assert.equal((strip(fp).match(/["']pay\/index\.html["']/g) || []).length, 1, "fortune-paid.js: pay/index.html once in code");
  const others = fs.readdirSync(ROOT).filter(f => f.endsWith(".html") && true);
  for (const f of others) assert.ok(!/pay\.html|\bpay\/|lensiq-pay/.test(read(f)), f + " does not link the pay page");
  assert.ok(!/pay\.html|lensiq-pay|pay\.js|pay\.css/.test(read("sw.js")));
});
