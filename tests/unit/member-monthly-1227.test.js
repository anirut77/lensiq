"use strict";
// tests/unit/member-monthly-1227.test.js — FIXED TEST SET, lane V (owner entry 221 freeze: branch only): monthly member behind a NEW
// customer switch LENSIQ_MEMBER_ON (default OFF, never flipped here). Design: docs/MEMBER-MONTHLY.md. Written and locked
// (evals-locks/member-monthly-1227.sha256) BEFORE membership/monthly.js and membership/monthly-config.js exist. Synthetic values
// only; no network, no provider, no price, no legal text.
//   V1 switch: OFF by default (monthly-config.js), only a literal true counts, the name appears in no shipped file or built config
//   V2 price: no price literal in the new files; monthlyPrice() is null with the committed table and takes only owner values
//   V3 entitlement math: active window is [from, until), cancelled keeps paid time, past due adds none, bad records open nothing
//   V4 calendar: addMonths in Asia/Bangkok with end-of-month clamping, renewTerm continues or restarts, cancelled cannot renew
//   V5 composition: free / crisis / per-reading 24h unlock / booth / member; picks of the 5 launch packages are not spent while covered
//   V6 Worker record: subscriptions row (seconds) -> record (ms); only a named monthly plan counts
//   V7 switch OFF: every answer equals the pre-lane behaviour, nothing is read or written
//   V8 isolation: nothing shipped changes (nav.js, shared scripts, build list), no network, no phone-shaped digits
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const crypto = require("node:crypto");
const { execFileSync } = require("node:child_process");
const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const M = () => require("../../membership/monthly.js");
const DAY = 86400000, H = 3600000;
const T0 = Date.UTC(2027, 1, 1);
const FILES = ["membership/monthly.js", "membership/monthly-config.js"];
const rec = (o) => Object.assign({ from: T0, until: T0 + 30 * DAY, cancelled: false, pastDue: false }, o || {});
const ON = { LENSIQ_MEMBER_ON: true };

test("V1 switch: OFF by default, literal true only, named in no shipped file", async () => {
  const win = {};
  vm.runInNewContext(read("membership/monthly-config.js"), { window: win });
  assert.equal(win.LENSIQ_MEMBER_ON, false);
  const pre = { LENSIQ_MEMBER_ON: true };
  vm.runInNewContext(read("membership/monthly-config.js"), { window: pre });
  assert.equal(pre.LENSIQ_MEMBER_ON, true, "the config never overrides a value that is already set");
  assert.equal(M().SWITCH, "LENSIQ_MEMBER_ON");
  assert.equal(M().enabled(win), false);
  for (const v of [undefined, null, false, 0, 1, "true", "1", {}, []]) assert.equal(M().enabled({ LENSIQ_MEMBER_ON: v }), false, String(v));
  assert.equal(M().enabled(null), false);
  assert.equal(M().enabled(ON), true);
  const tracked = execFileSync("git", ["ls-files", "-z"], { cwd: ROOT, encoding: "utf8", maxBuffer: 64 << 20 })
    .split("\0").filter(f => f && /\.(?:html|js|mjs|json|css)$/.test(f) && !/^(membership|tests|node_modules|vendor|deep)\//.test(f) && fs.existsSync(path.join(ROOT, f)));
  assert.ok(tracked.includes("lensiq-config.js") && tracked.includes("lensiq-pay-config.js") && tracked.includes("owner-values.template.json"));
  assert.deepEqual(tracked.filter(f => /LENSIQ_MEMBER_ON|membership\/monthly/.test(read(f))), [], "no shipped file or config names the switch or the module");
  const OV = await import("../../tools/owner-values.mjs");
  assert.doesNotMatch(OV.render({ prices: {} }), /LENSIQ_MEMBER_ON|MEMBER_ON/);
});

test("V2 price: no literal; monthlyPrice() is null with the committed table and uses owner values only", () => {
  for (const f of FILES) {
    const t = read(f);
    assert.doesNotMatch(t, /\d\s*(?:บาท|THB|฿|泰铢)|฿\s*\d/, f);
    assert.doesNotMatch(t, /\b(?:price|amount)\s*[:=]\s*\d/i, f);
  }
  const R = require("../../lensiq-rates.js");
  assert.equal(R.PACKAGES.membership.enabled, false);
  assert.equal(M().monthlyPrice(R, { LENSIQ_OWNER_VALUES: { prices: { membership: 999 } } }), null, "disabled key: never a price");
  assert.equal(M().monthlyPrice(R, {}), null);
  assert.equal(M().monthlyPrice(null, {}), null);
  const fake = (enabled) => ({ PACKAGES: { membership: { enabled } }, price: (k, w) => (w && w.LENSIQ_OWNER_VALUES && w.LENSIQ_OWNER_VALUES.prices[k]) ?? null });
  assert.equal(M().monthlyPrice(fake(false), { LENSIQ_OWNER_VALUES: { prices: { membership: 12.5 } } }), null);
  assert.equal(M().monthlyPrice(fake(true), { LENSIQ_OWNER_VALUES: { prices: { membership: 12.5 } } }), 12.5);
  assert.equal(M().monthlyPrice(fake(true), {}), null);
  for (const bad of [0, -1, NaN, Infinity, "5", null, undefined, {}]) assert.equal(M().monthlyPrice(fake(true), { LENSIQ_OWNER_VALUES: { prices: { membership: bad } } }), null, String(bad));
});

test("V3 entitlement: [from, until) window, cancelled keeps paid time, past due adds none, bad records open nothing", () => {
  const E = M().entitlement, r = rec();
  assert.deepEqual([E(r, r.from - 1).state, E(r, r.from - 1).active], ["scheduled", false]);
  assert.deepEqual([E(r, r.from).state, E(r, r.from).active], ["active", true]);
  assert.deepEqual([E(r, r.until - 1).state, E(r, r.until - 1).active], ["active", true]);
  assert.deepEqual([E(r, r.until).state, E(r, r.until).active], ["expired", false], "the end instant is not covered");
  assert.equal(E(r, r.until + 400 * DAY).state, "expired");
  const c = rec({ cancelled: true });
  assert.deepEqual([E(c, c.from + DAY).state, E(c, c.from + DAY).active], ["cancelled", true]);
  assert.deepEqual([E(c, c.until).state, E(c, c.until).active], ["expired", false]);
  const p = rec({ pastDue: true });
  assert.deepEqual([E(p, p.until - 1).state, E(p, p.until - 1).active], ["past_due", true]);
  assert.deepEqual([E(p, p.until).state, E(p, p.until).active], ["expired", false], "no extra time after a failed renewal");
  assert.equal(E(rec({ cancelled: true, pastDue: true }), T0 + DAY).state, "cancelled");
  assert.equal(E(r, r.from).until, r.until);
  const D = M().daysLeft;
  assert.equal(D(r, r.from), 30); assert.equal(D(r, r.until - 1), 1); assert.equal(D(r, r.until), 0); assert.equal(D(r, r.from - 1), 0);
  assert.equal(D(r, r.until - DAY - 1), 2);
  for (const bad of [null, undefined, 5, "x", [], {}, rec({ from: "1" }), rec({ until: NaN }), rec({ from: 0 }), rec({ until: T0 }), rec({ until: T0 - 1 }),
    rec({ until: T0 + 4000 * DAY }), rec({ from: Infinity }), rec({ cancelled: "true" }), rec({ pastDue: 1 })]) {
    const e = E(bad, T0 + DAY);
    assert.deepEqual([e.state, e.active], ["none", false], JSON.stringify(bad));
  }
  for (const badNow of [undefined, null, NaN, 0, -5, "9", Infinity]) assert.equal(E(r, badNow).active, false, String(badNow));
  assert.equal(M().normalise(rec()).cancelled, false);
  assert.equal(M().normalise(null), null);
});

test("V4 calendar: Bangkok months, end-of-month clamp, renewal continues or restarts, cancelled cannot renew", () => {
  const A = M().addMonths, bkk = (y, mo, d, h, mi) => Date.UTC(y, mo, d, h - 7, mi || 0);
  assert.equal(A(bkk(2027, 0, 15, 10, 30), 1), bkk(2027, 1, 15, 10, 30));
  assert.equal(A(bkk(2027, 0, 31, 10), 1), bkk(2027, 1, 28, 10), "31 Jan + 1 month = 28 Feb");
  assert.equal(A(bkk(2028, 0, 31, 10), 1), bkk(2028, 1, 29, 10), "leap year");
  assert.equal(A(bkk(2027, 2, 31, 23, 59), 1), bkk(2027, 3, 30, 23, 59));
  assert.equal(A(bkk(2027, 11, 15, 8), 1), bkk(2028, 0, 15, 8), "year rollover");
  assert.equal(A(bkk(2027, 0, 31, 1), 1), bkk(2027, 1, 28, 1), "01:00 Bangkok is still the day before in UTC; the Bangkok date counts");
  assert.equal(A(bkk(2027, 5, 10, 12), 12), bkk(2028, 5, 10, 12));
  for (const bad of [0, 13, -1, 1.5, NaN, "1", null]) assert.equal(A(T0, bad), null, String(bad));
  for (const bad of [0, -3, NaN, Infinity, "1", null, undefined]) assert.equal(A(bad, 1), null, String(bad));
  const R = M().renewTerm, r = rec({ from: bkk(2027, 0, 1, 10), until: bkk(2027, 1, 1, 10) });
  const early = R(r, r.until - 3 * DAY);
  assert.deepEqual(early, { from: r.from, until: bkk(2027, 2, 1, 10), cancelled: false, pastDue: false }, "paid before the end: continues from until, no gap, no overlap");
  assert.equal(R(r, r.until - 1).until, bkk(2027, 2, 1, 10));
  const late = R(r, r.until + 5 * DAY);
  assert.deepEqual([late.from, late.until], [r.until + 5 * DAY, A(r.until + 5 * DAY, 1)], "paid after the end: a new period starts when it was paid");
  assert.equal(R(r, r.until).from, r.until, "paid exactly at the end starts a new period then");
  assert.equal(R(rec({ pastDue: true, from: r.from, until: r.until }), r.until - DAY).pastDue, false, "a paid renewal clears past due");
  assert.equal(R(Object.assign({}, r, { cancelled: true }), r.until - DAY), null, "a cancelled membership is not renewed, it needs a new join");
  assert.equal(R(Object.assign({}, r, { cancelled: true }), r.until + DAY), null);
  assert.equal(R(null, T0), null); assert.equal(R(r, NaN), null); assert.equal(R(r, r.until, 0), null);
  const r2 = rec({ from: T0, until: T0 + 60 * DAY });
  assert.equal(R(r2, T0, 12), null, "no prepaying more than about a year ahead: the new end may not be more than 400 days after the payment");
  assert.notEqual(R(r2, T0, 6), null);
  const j = M().joinTerm(T0 + DAY);
  assert.deepEqual([j.from, j.until, j.cancelled, j.pastDue], [T0 + DAY, M().addMonths(T0 + DAY, 1), false, false]);
  assert.equal(M().joinTerm(NaN), null);
  assert.equal(M().entitlement(j, T0 + DAY).state, "active");
});

test("V5 composition: free / crisis / 24h unlock / booth / member; picks are not spent while a member", () => {
  const C = M().canOpen, r = rec(), now = r.from + DAY;
  const q = o => Object.assign({ win: ON, now, rec: r, rid: "fortune-1", paid: true, unlocked: false, crisis: false, booth: false }, o || {});
  assert.deepEqual(C(q({ paid: false, rec: null })), { ok: true, via: "free" });
  assert.deepEqual(C(q({ crisis: true, rec: null })), { ok: true, via: "crisis" });
  assert.deepEqual(C(q({ crisis: true })), { ok: true, via: "crisis" }, "crisis wins, nothing charged");
  assert.deepEqual(C(q({ unlocked: true })), { ok: true, via: "unlock" }, "an open 24 h unlock is used as it is");
  assert.deepEqual(C(q({ unlocked: true, rec: null })), { ok: true, via: "unlock" });
  assert.deepEqual(C(q()), { ok: true, via: "member" });
  assert.deepEqual(C(q({ rec: rec({ cancelled: true }) })), { ok: true, via: "member" }, "cancelled keeps the paid time");
  assert.deepEqual(C(q({ rec: rec({ pastDue: true }) })), { ok: true, via: "member" });
  assert.deepEqual(C(q({ now: r.until })), { ok: false, via: null }, "ended: closed");
  assert.deepEqual(C(q({ now: r.from - 1 })), { ok: false, via: null }, "not started: closed");
  assert.deepEqual(C(q({ rec: null })), { ok: false, via: null });
  assert.deepEqual(C(q({ booth: true })), { ok: false, via: null }, "a shared booth device is never opened by a membership");
  assert.deepEqual(C(q({ booth: true, unlocked: true })), { ok: true, via: "unlock" }, "the booth's own per-reading unlock still works");
  assert.deepEqual(C(q({ rid: "../x" })), { ok: false, via: null });
  assert.deepEqual(C(q({ rid: undefined })), { ok: false, via: null });
  assert.deepEqual(C(q({ now: NaN })), { ok: false, via: null });
  assert.deepEqual(C(q({ paid: undefined, rec: null })), { ok: false, via: null }, "only an explicit paid:false is free");
  const P = M().consumesPick;
  assert.equal(P(q()), false, "covered by the membership: no pick of bundle-3 / tourist / single-topic is spent");
  assert.equal(P(q({ rec: null })), true);
  assert.equal(P(q({ now: r.until })), true, "a membership that ended spends picks as before");
  assert.equal(P(q({ booth: true })), true);
  assert.equal(P(q({ crisis: true })), true, "the crisis state changes no pick count");
  assert.equal(P(q({ paid: false })), true);
  // a membership that ends does not revoke a reading already unlocked for 24 h
  assert.equal(C(q({ now: r.until + H, unlocked: true })).ok, true);
});

test("V6 Worker record: subscriptions row (seconds) -> record (ms); only a named monthly plan counts", () => {
  const F = M().fromSubscriptionRow, S = Math.floor(T0 / 1000);
  const row = o => Object.assign({ status: "active", plan_id: "member-test", period: "month", current_period_start: S, current_period_end: S + 30 * 86400 }, o || {});
  assert.deepEqual(F(row(), ["member-test"]), rec());
  assert.equal(F(row({ status: "cancelled" }), ["member-test"]).cancelled, true);
  assert.equal(F(row({ status: "past_due" }), ["member-test"]).pastDue, true);
  assert.equal(F(row({ status: "expired" }), ["member-test"]), null);
  assert.equal(F(row({ status: "weird" }), ["member-test"]), null);
  assert.equal(F(row({ plan_id: "free" }), ["member-test"]), null);
  assert.equal(F(row({ plan_id: "other" }), ["member-test"]), null);
  assert.equal(F(row({ period: "year" }), ["member-test"]), null, "only a monthly period");
  assert.equal(F(row(), []), null, "no plan named by the owner yet: nothing counts");
  assert.equal(F(row(), undefined), null);
  assert.equal(F(row(), "member-test"), null, "a list of plan ids, not a string");
  assert.equal(F(row({ current_period_end: S }), ["member-test"]), null);
  assert.equal(F(row({ current_period_start: "1" }), ["member-test"]), null);
  assert.equal(F(row({ current_period_end: S + 0.5 }), ["member-test"]), null, "whole seconds only");
  assert.equal(F(null, ["member-test"]), null);
  assert.equal(F(row(), ["member-test"]).from, T0, "seconds became milliseconds");
  const e = M().entitlement(F(row(), ["member-test"]), T0 + DAY);
  assert.deepEqual([e.state, e.active], ["active", true]);
});

test("V7 switch OFF: no member path, nothing read or written, pre-lane answers", () => {
  const C = M().canOpen, r = rec(), now = r.from + DAY;
  for (const win of [undefined, null, {}, { LENSIQ_MEMBER_ON: false }, { LENSIQ_MEMBER_ON: "true" }, { LENSIQ_MEMBER_ON: 1 }]) {
    const q = o => Object.assign({ win, now, rec: r, rid: "fortune-1", paid: true, unlocked: false, crisis: false, booth: false }, o || {});
    assert.deepEqual(C(q()), { ok: false, via: null }, "a live record opens nothing while OFF");
    assert.deepEqual(C(q({ unlocked: true })), { ok: true, via: "unlock" });
    assert.deepEqual(C(q({ paid: false })), { ok: true, via: "free" });
    assert.deepEqual(C(q({ crisis: true })), { ok: true, via: "crisis" });
    assert.equal(M().consumesPick(q()), true, "picks are spent exactly as before");
    assert.equal(M().snapshot(win, r, now).state, "off");
  }
  assert.deepEqual(M().snapshot(ON, r, now), { on: true, state: "active", active: true, until: r.until, daysLeft: 29, renews: true });
  assert.deepEqual(M().snapshot(ON, rec({ cancelled: true }), now).renews, false);
  assert.equal(M().snapshot(ON, null, now).state, "none");
  const src = read("membership/monthly.js");
  assert.doesNotMatch(src, /localStorage|sessionStorage|indexedDB|document\.cookie|Date\.now|new Date\(\)/, "no storage and no clock of its own");
});

test("V8 isolation: nothing shipped changes; no network; no phone-shaped digits", async () => {
  assert.match(crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, "nav.js"))).digest("hex"), /^a845a62e/);
  const B = await import("../../tools/build-site.mjs");
  for (const f of FILES) assert.ok(!B.ALLOW.some(a => a.test(f)), f + " must not be published");
  assert.ok(!B.publishedFiles(ROOT).some(f => f.startsWith("membership/")));
  for (const f of FILES) {
    const t = read(f);
    assert.doesNotMatch(t, /\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|importScripts|require\s*\(|https?:\/\/(?!www\.w3\.org)/, f);
    assert.doesNotMatch(t, /\d{9,}/, f);
    assert.doesNotMatch(t, /0\d[\d\s-]{8,}/, f);
  }
  for (const f of ["lensiq-config.js", "lensiq-pay-config.js", "lensiq-pay.js", "lensiq-pay-unlock.js", "fortune-paid.js", "lensiq-rates.js", "sw.js"]) {
    assert.doesNotMatch(read(f), /LENSIQ_MEMBER_ON|monthly\.js|LQMemberMonthly/, f);
  }
  const R = require("../../lensiq-rates.js");
  assert.equal(R.PACKAGES.membership.enabled, false);
  assert.equal(R.TABLE.prices.membership, null);
  for (const k of ["single-topic", "full-system", "bundle-3", "couple", "tourist"]) assert.equal(R.PACKAGES[k].enabled, true, k);
  assert.ok(typeof M().SWITCH === "string" && M().MAX_TERM_DAYS === 400);
});
