// RE-LOCK relock181 (2027-01-02, lane fix2 integ-train-seo6-0102, owner approval 2 Jan 2027):
//   merge of the SEO train onto stack2 (relock163 header comments + relock174 privacy pin); value-only, no assertion changed.
// RE-LOCK relock174 (2027-01-02, lane fix2 integ-golive-stack2-0102, owner approval 2 Jan 2027, PARKED 255):
//   value-only re-pin (G7): privacy.html sha256 f4f1354b... -> d6f080ac... (legal.js ?v=7 -> ?v=8).
// RE-LOCK relock137 (2027-01-01, lane legal integ-golive-legal-0101, OWNER ORDER entry 240 addendum, legal-draft text swap):
//   value-only re-pin: sha256 of privacy.html ea960132... -> f4f1354b...; no assertion removed, skipped or loosened.
//   ~/LENSIQ-field/evals/golive-214d-1225/relock137/REASON.txt
// RE-LOCK relock112 (2027-01-01, lane copyfix integ-golive-copyfix-0101, OWNER ORDER entry 240: customer-copy bug fixes): value-only re-pin: sha256 of
//   fortune-paid.js 61f29fab... -> 8320169d...; no assertion removed, skipped or loosened.
//   ~/LENSIQ-field/evals/golive-214d-1225/relock112/REASON.txt
// RE-LOCK relock93 (2026-12-31, lane S integ-train-seo2-1231, OWNER-APPROVED Tum 31 Dec, PARKED 246): value-only re-pin: nav.js sha256 a845a62e... -> 2cc756db... (22 blog pages added to nav.js VISIBILITY, owner-approved 31 Dec, PARKED 246 P1); no assertion changed.
//   ~/LENSIQ-field/evals/golive-214d-1225/relock93/REASON.txt
// RE-LOCK relock11 (2026-12-31, lane B integ-train-seo-1231, OWNER ORDER Tum 31 Dec: merge train; PARKED 237 or as given): value-only re-pin: sha256 of lensiq-pay-unlock.js a60b1799... -> 358136b9... (one booth-lang.js loader line added); lane B integ-train-booth-1231, PARKED 234 approved; no assertion removed, skipped or loosened.
//   ~/LENSIQ-field/evals/golive-214d-1225/relock11/REASON.txt
"use strict";
// RE-LOCK relock1 (2026-12-25, test defect, product unchanged): G3 asserted G.closed(a.w, "bundle-3") === false AFTER the 25 h clock jump,
// when that unlock has expired; the assertion now runs right after the unlock, before the jump (see ~/LENSIQ-field/evals/golive-214d-1225/relock1/REASON.txt).
// tests/unit/golive-214d-1225.test.js — FIXED TEST SET: compat and report.html, basic free / full paid (owner inbox entry 214 (d),
// 2026-12-25; docs: golive/11-dry-run item 7 / 8). Written and locked (evals-locks/golive-214d-1225.sha256) BEFORE lensiq-gate-pack.js
// exists. Synthetic values only; no network, no price, no provider. The page-level states are in tests/e2e/golive-214d-1225.e2e.mjs.
//   G1  switch: the gate is on only when LENSIQ_FORTUNE_PAID is exactly true and the tester link (LENSIQ_BETA) is not set
//   G2  plans: compat -> couple, the basic 3-system report -> bundle-3, the couple report -> couple, the year report -> full-year
//   G3  tier(): switch off = the base tier unchanged; a base "free" (crisis / calm) stays free with no offer; on = "full" only
//       when the pay switch is on AND this plan is unlocked on this device (bundle-3 does not open couple); expiry closes it again
//   G4  pay address: pay/index.html?plan=<plan>&from=<page> (same pattern as fortune-paid.js), "?booth&" at a booth
//   G5  wiring: switch off = nothing requested, nothing wrapped; on = the four pay files requested once, compat tierFor wrapped once
//   G6  texts: TH / EN / ZH, same keys, no digits and no price in the text itself
//   G7  isolation: nav.js / lensiq-config.js / lensiq-rates.js / compat.js / compat-ui.js / pay files unchanged; no price in the table;
//       compat.html loads the gate once (after compat.js); report.html loads it never (report.js requests it only when switched on)
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const sha = f => crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, f))).digest("hex");
const G = require(path.join(ROOT, "lensiq-gate-pack.js"));
const U = require(path.join(ROOT, "lensiq-pay-unlock.js"));

const mem = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); } }; };
/** a window-like object with the real unlock store on a memory storage */
function win(over, t0) {
  const storage = mem(), now = { t: t0 || 1.7e12 };
  const w = Object.assign({ LENSIQ_FORTUNE_PAID: true, LENSIQ_PAY_ON: true, location: { pathname: "/lq/compat.html", search: "" } }, over || {});
  const store = U.makeStore({ storage, now: () => now.t, hours: 24, on: () => w.LENSIQ_PAY_ON === true, slip: () => true });
  w.LQPayUnlock = Object.assign({}, U, { isUnlocked: store.isUnlocked, enabled: ww => ww.LENSIQ_PAY_ON === true });
  return { w, store, now };
}

test("G1 switch: only a literal true, never with the tester link", () => {
  assert.equal(G.on({ LENSIQ_FORTUNE_PAID: true }), true);
  for (const v of [undefined, false, "true", 1, null]) assert.equal(G.on({ LENSIQ_FORTUNE_PAID: v }), false, String(v));
  assert.equal(G.on({}), false);
  assert.equal(G.on({ LENSIQ_FORTUNE_PAID: true, LENSIQ_BETA: true }), false, "tester link: nothing locked");
  assert.equal(G.on(null), false);
});

test("G2 plans", () => {
  assert.deepEqual(Object.assign({}, G.PLANS), { compat: "couple", report_basic: "bundle-3", report_compat: "couple", report_annual: "full-year" });
  const R = require(path.join(ROOT, "lensiq-rates.js"));
  for (const p of Object.values(G.PLANS)) assert.ok(Object.prototype.hasOwnProperty.call(R.PACKAGES, p), p + " is a table key");
  assert.equal(R.PACKAGES["full-year"].enabled, false, "the year report is not on sale");
});

test("G3 tier: off unchanged; free stays free; on = full only with this plan unlocked", () => {
  const off = win({ LENSIQ_FORTUNE_PAID: false });
  off.store.unlock("couple", "staff");
  assert.equal(G.tier(off.w, "full", "couple"), "full", "switch off: base tier passes through (even with an unlock)");
  assert.equal(G.tier(off.w, "free", "couple"), "free");
  const a = win();
  assert.equal(G.tier(a.w, "full", "couple"), "free", "on, nothing bought: free");
  assert.equal(G.tier(a.w, "free", "couple"), "free", "crisis / calm base: free");
  a.store.unlock("bundle-3", "staff");
  assert.equal(G.tier(a.w, "full", "couple"), "free", "bundle-3 does not open couple");
  assert.equal(G.tier(a.w, "full", "bundle-3"), "full");
  assert.equal(G.closed(a.w, "bundle-3"), false);
  a.store.unlock("couple", "slip", { slipHash: "a".repeat(64) });
  assert.equal(G.tier(a.w, "full", "couple"), "full");
  assert.equal(G.tier(a.w, "free", "couple"), "free", "a base free is never raised");
  a.now.t += 25 * 3600 * 1000;
  assert.equal(G.tier(a.w, "full", "couple"), "free", "expired: closed again");
  const noPay = win({ LENSIQ_PAY_ON: false });
  assert.equal(G.tier(noPay.w, "full", "couple"), "free", "pay switch off: nothing can be unlocked, so the full reading stays closed");
  assert.equal(G.tier({ LENSIQ_FORTUNE_PAID: true }, "full", "couple"), "free", "no unlock file: fail closed");
  assert.equal(G.closed(win().w, "bundle-3"), true);
  assert.equal(G.closed(off.w, "bundle-3"), false, "switch off: never closed");
  assert.equal(G.closed(win({ LENSIQ_BETA: true }).w, "bundle-3"), false, "tester link: never closed");
});

test("G4 pay address", () => {
  assert.equal(G.payUrl("couple", { location: { pathname: "/lq/compat.html" } }), "pay/index.html?plan=couple&from=compat");
  assert.equal(G.payUrl("bundle-3", { location: { pathname: "/report.html" } }), "pay/index.html?plan=bundle-3&from=report");
  const b = { location: { pathname: "/compat.html" }, LQPayUnlock: { atBooth: () => true } };
  assert.equal(G.payUrl("couple", b), "pay/index.html?booth&plan=couple&from=compat");
});

function stubWin(over) {
  const added = [];
  const doc = {
    head: { appendChild: e => { added.push(e.getAttribute("src")); return e; } },
    createElement: () => { const a = {}; return { setAttribute: (k, v) => { a[k] = v; }, getAttribute: k => a[k], set src(v) { a.src = v; }, get src() { return a.src; } }; },
    querySelector: () => null, getElementById: () => null, currentScript: null, readyState: "complete", addEventListener() {}
  };
  const calls = [];
  const orig = function () { calls.push([].slice.call(arguments)); return "full"; };
  const w = Object.assign({ document: doc, location: { pathname: "/lq/compat.html", search: "" }, LQCompat: { tierFor: orig }, addEventListener() {} }, over || {});
  return { w, added, orig, calls };
}

test("G5 wiring: off = nothing; on = pay files once, compat wrapped once", () => {
  const off = stubWin({ LENSIQ_FORTUNE_PAID: false });
  assert.equal(G.wire(off.w), false);
  assert.deepEqual(off.added, []);
  assert.equal(off.w.LQCompat.tierFor, off.orig, "tierFor not wrapped");
  const on = stubWin({ LENSIQ_FORTUNE_PAID: true });
  assert.equal(G.wire(on.w), true);
  const names = on.added.map(s => String(s).replace(/\?.*$/, ""));
  assert.deepEqual(names, ["lensiq-owner-values.js", "lensiq-rates.js", "lensiq-pay-config.js", "lensiq-pay-unlock.js"]);
  assert.equal(typeof on.w.LQCompat.tierFor, "function");
  assert.ok(on.w.LQCompat.tierFor.__lqGate, "wrapped");
  G.wire(on.w);
  assert.equal(on.added.length, 4, "wired once");
  assert.equal(on.w.LQCompat.tierFor.__lqGate, true);
  // the wrapper: no unlock file yet (still loading) = free; the original is called with the same arguments
  assert.equal(on.w.LQCompat.tierFor(on.w, "CR", "DOC"), "free");
  assert.deepEqual(on.calls[0], [on.w, "CR", "DOC"]);
  const bt = stubWin({ LENSIQ_FORTUNE_PAID: true, LENSIQ_BETA: true });
  assert.equal(G.wire(bt.w), false, "tester link: not wired");
  assert.deepEqual(bt.added, []);
  const have = stubWin({ LENSIQ_FORTUNE_PAID: true, LENSIQ_OWNER_VALUES: {}, LQPrices: {}, LENSIQ_PAY_UNLOCK_HOURS: 24, LQPayUnlock: {} });
  G.wire(have.w);
  assert.deepEqual(have.added, [], "files already on the page are not requested again");
  // the wrapper with a real unlock
  const a = win();
  const s = stubWin({ LENSIQ_FORTUNE_PAID: true, LQPayUnlock: a.w.LQPayUnlock, LENSIQ_PAY_ON: true, LENSIQ_OWNER_VALUES: {}, LQPrices: {}, LENSIQ_PAY_UNLOCK_HOURS: 24 });
  G.wire(s.w);
  assert.equal(s.w.LQCompat.tierFor(s.w), "free");
  a.store.unlock("couple", "staff");
  assert.equal(s.w.LQCompat.tierFor(s.w), "full");
});

test("G6 texts: three languages, same keys, no digits", () => {
  const T = G.TEXT, keys = Object.keys(T.th).sort();
  assert.ok(keys.length >= 6, "keys: " + keys);
  for (const l of ["en", "zh"]) assert.deepEqual(Object.keys(T[l]).sort(), keys, l);
  for (const l of ["th", "en", "zh"]) for (const k of keys) {
    const s = String(T[l][k]);
    assert.ok(s.trim().length > 1, l + "." + k);
    assert.ok(!/[0-9฿]/.test(s), l + "." + k + " has no digit or price sign");
    assert.ok(!/ตาย|ฆ่า|หวย|ลงทุน|รับประกัน|guarantee|lottery|invest|die\b|death|彩票|保证/i.test(s), l + "." + k + " no banned claim");
  }
  assert.match(T.en.lead, /couple|two|reading/i);
});

test("G7 isolation", () => {
  assert.equal(sha("nav.js"), "2cc756dbfd3d60d4d63833266a9fc64a869214710a0e48f9dabcfe195b1b1d5e", "nav.js bytes");
  assert.equal(sha("lensiq-config.js"), "771ec374a7393da5ce4479d7ee3f6c3d4a0ec423caa9cca2e6278ff1de77b626", "lensiq-config.js bytes (must not grow)");
  assert.equal(sha("compat.js"), "4562ab59e4ba8b5bc1d11ef11edf8b90ba9f42f83b65778419345db9eb737c9d");
  assert.equal(sha("compat-ui.js"), "a9718aac6309b4f7bb9fa4684b4cbfef15ab5b5643e5f50fe56a526f9e87cb5b");
  assert.equal(sha("lensiq-pay-unlock.js"), "358136b936174fda00726ef07ec0ba84f7ed83cc4236c2570839cc980dcf6866");
  assert.equal(sha("fortune-paid.js"), "8320169d16b19e8f3842eedc2ef4152500541b90e9341db59bf019c74f8fa56b");
  assert.equal(sha("privacy.html"), "d6f080ac1d9b09e6b0114267465c99003f0c15432e0a94f7c9d3f1e3c6cb2b57", "privacy.html must not grow");
  assert.equal(sha("pay/index.html"), "bd1b8e4ef17baac77614230311828d9ada5c57693fd56bf0dc089a3aa87c8d29", "pay page untouched by this slot");
  const R = require(path.join(ROOT, "lensiq-rates.js"));
  for (const k of R.KEYS) assert.equal(R.TABLE.prices[k], null, k + " price stays null");
  const html = read("compat.html");
  assert.equal((html.match(/lensiq-gate-pack\.js/g) || []).length, 1, "compat.html loads the gate once");
  assert.ok(html.indexOf('src="compat.js') < html.indexOf('src="lensiq-gate-pack.js'), "after compat.js");
  assert.ok(html.indexOf('src="lensiq-gate-pack.js') < html.indexOf('src="compat-ui.js'), "before compat-ui.js (it asks tierFor only on a tap)");
  assert.ok(!/lensiq-gate-pack/.test(read("report.html")), "report.html does not name the gate (S1 request budget)");
  const rj = read("report.js");
  assert.equal((rj.match(/lensiq-gate-pack\.js/g) || []).length, 1, "report.js requests it once");
  assert.match(rj, /LENSIQ_FORTUNE_PAID === true[^\n]*lensiq-gate-pack\.js|lensiq-gate-pack\.js[^\n]*LENSIQ_FORTUNE_PAID === true/, "only when switched on");
  assert.ok(!/LENSIQ_FORTUNE_PAID\s*=/.test(read("lensiq-gate-pack.js")), "the gate never sets a switch");
  assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|WebSocket/.test(read("lensiq-gate-pack.js")), "no network call");
  assert.ok(!/\b\d{9,}\b/.test(read("lensiq-gate-pack.js")), "no phone-shaped digits");
  assert.ok(Buffer.byteLength(read("lensiq-gate-pack.js")) < 12000, "small file");
});
