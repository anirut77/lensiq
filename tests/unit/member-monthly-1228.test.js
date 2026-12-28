"use strict";
// tests/unit/member-monthly-1228.test.js — FIXED TEST SET, lane V part 2 (P3, branch integ-member-monthly-1228): edge cases on top of the
// locked member-monthly-1227 set (which stays untouched). Expiry boundaries, renewal date maths in Asia/Bangkok (also under other process
// time zones), double purchase, cancel/refund path (there is none: pure logic only), flag OFF = zero behaviour change, no price value in
// git, no personal data in a record or snapshot. Synthetic values only; no network, no price, no legal text.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { execFileSync } = require("node:child_process");
const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const M = () => require("../../membership/monthly.js");
const DAY = 86400000, H = 3600000;
const bkk = (y, mo, d, h, mi, s) => Date.UTC(y, mo, d, (h || 0) - 7, mi || 0, s || 0);
const ON = { LENSIQ_MEMBER_ON: true };
const rec = o => Object.assign({ from: bkk(2027, 1, 1, 10), until: bkk(2027, 2, 1, 10), cancelled: false, pastDue: false }, o || {});

test("W1 expiry: exact instants, scheduled start, daysLeft rounds up, snapshot agrees", () => {
  const r = rec(), E = M().entitlement;
  assert.equal(E(r, r.until - 1).active, true);
  assert.equal(E(r, r.until).active, false);
  assert.equal(E(r, r.until + 1).state, "expired");
  assert.equal(E(r, r.from - 1).state, "scheduled");
  assert.equal(E(r, r.from - 1).until, r.until, "a scheduled record still reports its end");
  assert.equal(M().daysLeft(r, r.until - 1), 1, "one millisecond left is still one day");
  assert.equal(M().daysLeft(r, r.until - DAY), 1);
  assert.equal(M().daysLeft(r, r.until - DAY - 1), 2);
  assert.equal(M().daysLeft(r, r.until), 0);
  const s = M().snapshot(ON, r, r.until);
  assert.deepEqual([s.state, s.active, s.daysLeft, s.renews], ["expired", false, 0, false]);
  const s2 = M().snapshot(ON, r, r.until - 1);
  assert.deepEqual([s2.state, s2.active, s2.daysLeft, s2.renews], ["active", true, 1, true]);
  assert.equal(M().snapshot(ON, rec({ pastDue: true }), r.from + DAY).renews, true, "past due: the renewal is still expected");
  assert.equal(M().snapshot(ON, rec({ cancelled: true }), r.from + DAY).renews, false);
  assert.equal(M().canOpen({ win: ON, now: r.until, rec: r, rid: "r1", paid: true }).ok, false);
  assert.equal(M().canOpen({ win: ON, now: r.until - 1, rec: r, rid: "r1", paid: true }).ok, true);
  // a record that is valid but older than a year behaves as expired, never as active
  assert.equal(E(r, r.until + 900 * DAY).active, false);
});

test("W2 renewal dates in Asia/Bangkok: month ends, leap day, chain drift is bounded, midnight is Bangkok midnight", () => {
  const A = M().addMonths;
  assert.equal(A(bkk(2027, 0, 30, 9), 1), bkk(2027, 1, 28, 9), "30 Jan + 1 = 28 Feb");
  assert.equal(A(bkk(2027, 0, 29, 9), 1), bkk(2027, 1, 28, 9));
  assert.equal(A(bkk(2028, 0, 29, 9), 1), bkk(2028, 1, 29, 9), "29 Jan 2028 + 1 = 29 Feb (leap)");
  assert.equal(A(bkk(2028, 1, 29, 9), 12), bkk(2029, 1, 28, 9), "29 Feb + 12 months = 28 Feb");
  assert.equal(A(bkk(2027, 7, 31, 9), 1), bkk(2027, 8, 30, 9), "31 Aug + 1 = 30 Sep");
  assert.equal(A(bkk(2027, 10, 30, 9), 3), bkk(2028, 1, 29, 9), "30 Nov + 3 = 29 Feb 2028");
  assert.equal(A(bkk(2027, 0, 1, 0, 0, 0), 1), bkk(2027, 1, 1, 0, 0, 0), "Bangkok midnight stays Bangkok midnight");
  assert.equal(A(bkk(2027, 0, 1, 0, 0, 0), 1), Date.UTC(2027, 0, 31, 17), "which is 17:00 UTC the day before");
  assert.equal(A(bkk(2027, 0, 1, 23, 59, 59) + 999, 1), bkk(2027, 1, 1, 23, 59, 59) + 999, "seconds and milliseconds are kept");
  // 12 one-month renewals chained from 31 Jan: the day clamps and may drift down, never up, never skips a month
  let t = bkk(2027, 0, 31, 9), prev = t;
  for (let i = 0; i < 12; i++) {
    const n = A(t, 1);
    assert.ok(n > prev && n - prev <= 31 * DAY && n - prev >= 28 * DAY, "step " + i);
    prev = t = n;
  }
  assert.equal(new Date(t + 7 * H).getUTCDate() <= 31, true);
  // the join day-of-month anchors: joining on the 31st for 12 months at once is the same date the next year
  assert.equal(A(bkk(2027, 0, 31, 9), 12), bkk(2028, 0, 31, 9));
  // 12 months in one go equals the calendar date, not 12 chained clamps
  assert.notEqual(A(A(bkk(2027, 0, 31, 9), 1), 11), A(bkk(2027, 0, 31, 9), 12), "chained clamping can differ from one jump (documented drift)");
});

test("W3 renewal maths does not depend on the machine's time zone (no daylight saving in Bangkok)", () => {
  const probe = `const M=require(${JSON.stringify(path.join(ROOT, "membership/monthly.js"))});` +
    "const out=[];for(const [y,m,d] of [[2027,0,31],[2027,2,13],[2027,2,27],[2027,9,30],[2027,10,6],[2028,1,29]])" +
    "out.push(M.addMonths(Date.UTC(y,m,d,3,15,0),1),M.addMonths(Date.UTC(y,m,d,3,15,0),6));console.log(JSON.stringify(out));";
  const outs = ["Asia/Bangkok", "UTC", "America/New_York", "Europe/London", "Pacific/Auckland"].map(tz =>
    execFileSync(process.execPath, ["-e", probe], { encoding: "utf8", env: Object.assign({}, process.env, { TZ: tz }) }).trim());
  assert.equal(new Set(outs).size, 1, "same answers under every process TZ");
  const arr = JSON.parse(outs[0]);
  assert.equal(arr[0], Date.UTC(2027, 1, 28, 3, 15), "31 Jan 10:15 Bangkok + 1 month = 28 Feb 10:15 Bangkok");
});

test("W4 double purchase: paying twice never loses or double-counts time, never shortens", () => {
  const R = M().renewTerm, J = M().joinTerm, A = M().addMonths;
  const r = rec(), at = r.from + 5 * DAY;
  const once = R(r, at), twice = R(once, at + 1000);
  assert.equal(once.until, A(r.until, 1));
  assert.equal(twice.until, A(once.until, 1), "a second payment adds a second month after the first");
  assert.equal(twice.from, r.from, "the period start is kept");
  assert.ok(twice.until > once.until && once.until > r.until, "never shortens");
  // same payment instant replayed against the ORIGINAL record gives the same answer (pure: no hidden state)
  assert.deepEqual(R(r, at), once);
  assert.deepEqual(R(r, at), R(r, at));
  assert.deepEqual(r, rec(), "the input record is not changed");
  // many early payments stop at about a year ahead
  let x = r, steps = 0;
  while (steps < 40) { const n = R(x, at); if (n === null) break; x = n; steps++; }
  assert.ok(steps >= 11 && steps <= 14, "stops after roughly a year of prepaid months, got " + steps);
  assert.ok(x.until - at <= M().MAX_TERM_DAYS * DAY);
  // joining twice at the same instant gives equal records (a caller de-duplicates by payment ref; the logic has no state)
  assert.deepEqual(J(at), J(at));
  assert.equal(J(at).until, A(at, 1));
  // paying after expiry restarts from payment, not from the old end (no free back-dating)
  const lateAt = r.until + 20 * DAY, back = R(r, lateAt);
  assert.equal(back.from, lateAt);
  assert.ok(back.from > r.until, "the gap is not paid for and not given");
  assert.equal(M().entitlement(back, r.until + 10 * DAY).active, false, "inside the gap there is no access");
  // a past-due record paid in time is cleared; not paid in time stays closed after until
  assert.equal(R(rec({ pastDue: true }), r.until - DAY).pastDue, false);
  assert.equal(M().entitlement(rec({ pastDue: true }), r.until).active, false);
  // a bad third argument never grants time
  for (const bad of [0, 13, -1, 1.5, "1", NaN]) assert.equal(R(r, at, bad), null, String(bad));
  assert.equal(R(r, at, undefined).until, once.until, "undefined months = 1");
});

test("W5 cancel and refund: no refund or charge path exists in code; cancel keeps paid time only; OFF opens nothing", () => {
  const m = M();
  assert.deepEqual(Object.keys(m).sort(), ["MAX_TERM_DAYS", "SWITCH", "addMonths", "canOpen", "consumesPick", "daysLeft", "enabled", "entitlement",
    "fromSubscriptionRow", "joinTerm", "monthlyPrice", "normalise", "renewTerm", "snapshot"], "the public surface: no refund, charge, cancel or send function");
  const src = read("membership/monthly.js");
  assert.doesNotMatch(src, /refund|chargeback|charge\s*\(|payment\s*\(|stripe|omise|opn|promptpay|webhook/i);
  const c = rec({ cancelled: true }), now = c.from + 3 * DAY;
  assert.deepEqual(m.canOpen({ win: ON, now, rec: c, rid: "r1", paid: true }), { ok: true, via: "member" }, "cancel keeps the paid time");
  assert.equal(m.canOpen({ win: ON, now: c.until, rec: c, rid: "r1", paid: true }).ok, false, "and ends exactly at until");
  assert.equal(m.renewTerm(c, now), null, "a cancelled record is not extended, before or after the end");
  assert.equal(m.renewTerm(c, c.until + DAY), null);
  assert.deepEqual(m.snapshot(ON, c, now).renews, false);
  // a refunded period arrives from the Worker as status expired / unknown: it opens nothing
  const S = Math.floor(rec().from / 1000), row = s => ({ status: s, plan_id: "p", period: "month", current_period_start: S, current_period_end: S + 86400 * 30 });
  for (const s of ["refunded", "expired", "canceled", "ended", "", null, undefined]) assert.equal(m.fromSubscriptionRow(row(s), ["p"]), null, String(s));
  // OFF by default: cancel / refund states change nothing either
  for (const win of [undefined, {}, { LENSIQ_MEMBER_ON: false }]) {
    assert.deepEqual(m.snapshot(win, c, now), { on: false, state: "off", active: false, until: null, daysLeft: 0, renews: false });
    assert.equal(m.canOpen({ win, now, rec: c, rid: "r1", paid: true }).ok, false);
  }
  assert.equal(m.canOpen({ win: ON, now, rec: c, rid: "r1", paid: true, crisis: true }).via, "crisis", "crisis help is never behind a membership");
});

test("W6 flag OFF = zero behaviour change: same answers as a build without the module, whatever the record", () => {
  const m = M(), recs = [null, rec(), rec({ cancelled: true }), rec({ pastDue: true }), { from: 1, until: 2 }, "x"];
  const nows = [0, rec().from - 1, rec().from, rec().until, NaN, undefined];
  for (const win of [undefined, null, {}, { LENSIQ_MEMBER_ON: false }, { LENSIQ_MEMBER_ON: "true" }, { LENSIQ_MEMBER_ON: 1 }, { LENSIQ_MEMBER_ON: [true] }])
    for (const r of recs) for (const now of nows) for (const booth of [true, false, undefined]) {
      const base = { win, now, rec: r, rid: "reading-1", booth };
      assert.deepEqual(m.canOpen(Object.assign({ paid: true }, base)), { ok: false, via: null });
      assert.deepEqual(m.canOpen(Object.assign({ paid: true, unlocked: true }, base)), { ok: true, via: "unlock" });
      assert.deepEqual(m.canOpen(Object.assign({ paid: false }, base)), { ok: true, via: "free" });
      assert.deepEqual(m.canOpen(Object.assign({ paid: true, crisis: true }, base)), { ok: true, via: "crisis" });
      assert.equal(m.consumesPick(Object.assign({ paid: true }, base)), true);
      assert.equal(m.snapshot(win, r, now).on, false);
    }
  assert.deepEqual(m.canOpen(), { ok: false, via: null });
  assert.deepEqual(m.canOpen(null), { ok: false, via: null });
  assert.equal(m.consumesPick(), true);
  // the shipped switch file only sets false, once, and never overwrites
  const w = {}; vm.runInNewContext(read("membership/monthly-config.js"), { window: w });
  assert.equal(w.LENSIQ_MEMBER_ON, false);
  assert.deepEqual(Object.keys(w), ["LENSIQ_MEMBER_ON"], "the config sets nothing else");
  for (const v of [true, false, "x", 0]) { const p = { LENSIQ_MEMBER_ON: v }; vm.runInNewContext(read("membership/monthly-config.js"), { window: p }); assert.equal(p.LENSIQ_MEMBER_ON, v); }
  // loading the module changes no global in a browser-like context except its own name
  const ctx = { self: {} }; ctx.self = ctx; vm.runInNewContext(read("membership/monthly.js"), ctx);
  assert.deepEqual(Object.keys(ctx).sort(), ["LQMemberMonthly", "self"]);
});

test("W7 no price values in git: new files, design doc, rates table and owner template", () => {
  const tracked = execFileSync("git", ["ls-files", "membership/monthly.js", "membership/monthly-config.js", "docs/MEMBER-MONTHLY.md"], { cwd: ROOT, encoding: "utf8" }).split("\n").filter(Boolean);
  assert.deepEqual(tracked.sort(), ["docs/MEMBER-MONTHLY.md", "membership/monthly-config.js", "membership/monthly.js"]);
  for (const f of tracked) {
    const t = read(f);
    assert.doesNotMatch(t, /\d[\d,.]*\s*(?:บาท|baht|THB|฿|泰铢|฿)|(?:฿|THB|\$)\s*\d/i, f);
    assert.doesNotMatch(t, /\b(?:price|amount|fee|cost)\s*[:=]\s*\d/i, f);
  }
  const R = require("../../lensiq-rates.js");
  assert.equal(R.TABLE.prices.membership, null, "no membership price committed");
  assert.equal(R.PACKAGES.membership.enabled, false);
  assert.equal(R.price("membership", {}), null);
  assert.doesNotMatch(JSON.stringify(JSON.parse(read("owner-values.template.json")).prices || {}), /"membership"\s*:\s*\d/);
  assert.equal(M().monthlyPrice(R, {}), null);
  assert.equal(M().monthlyPrice(R, { LENSIQ_OWNER_VALUES: { prices: { membership: 1 } } }), null, "the table key is off: an owner value alone is not enough");
});

test("W8 privacy: a record and a snapshot hold dates and flags only; extra personal fields are dropped", () => {
  const m = M();
  const dirty = Object.assign(rec(), { email: "a@example.invalid", name: "N", phone: "x", userId: "u", card: "c", token: "t", birth: "1990-01-01" });
  assert.deepEqual(Object.keys(m.normalise(dirty)).sort(), ["cancelled", "from", "pastDue", "until"]);
  const S = Math.floor(rec().from / 1000);
  const row = { status: "active", plan_id: "p", period: "month", current_period_start: S, current_period_end: S + 86400 * 30,
    email: "a@example.invalid", user_id: "u", card_last4: "1", provider_token: "t" };
  assert.deepEqual(Object.keys(m.fromSubscriptionRow(row, ["p"])).sort(), ["cancelled", "from", "pastDue", "until"]);
  assert.deepEqual(Object.keys(m.snapshot(ON, dirty, rec().from + DAY)).sort(), ["active", "daysLeft", "on", "renews", "state", "until"]);
  for (const k of Object.keys(m.renewTerm(dirty, rec().from + DAY))) assert.ok(["from", "until", "cancelled", "pastDue"].includes(k));
  for (const k of Object.keys(m.joinTerm(rec().from))) assert.ok(["from", "until", "cancelled", "pastDue"].includes(k));
  const out = JSON.stringify([m.snapshot(ON, dirty, rec().from + DAY), m.normalise(dirty), m.entitlement(dirty, rec().from + DAY)]);
  assert.doesNotMatch(out, /example|"N"|"u"|1990|card|token/);
  // the reading id is never echoed back, and a hostile id opens nothing
  assert.doesNotMatch(JSON.stringify(m.canOpen({ win: ON, now: rec().from + DAY, rec: dirty, rid: "reading-1", paid: true })), /reading-1/);
  for (const rid of ["", " ", "a b", "<script>", "../x", "a".repeat(65), null, 5]) {
    assert.equal(m.canOpen({ win: ON, now: rec().from + DAY, rec: rec(), rid, paid: true }).ok, false, String(rid));
  }
  // the module reads no clock, storage or network and writes nothing
  const src = read("membership/monthly.js") + read("membership/monthly-config.js");
  assert.doesNotMatch(src, /localStorage|sessionStorage|indexedDB|document\.|Date\.now|new Date\(\)|fetch\s*\(|XMLHttpRequest|sendBeacon|console\./);
  // the design doc lists what the device may keep: no name, email, card or phone
  assert.match(read("docs/MEMBER-MONTHLY.md"), /no card, no provider token, no name/);
  assert.doesNotMatch(read("docs/MEMBER-MONTHLY.md") + src, /\b0[689]\d[\s-]?\d{3}[\s-]?\d{4}\b|\b\d{10,13}\b/, "no phone- or id-shaped digits");
});
