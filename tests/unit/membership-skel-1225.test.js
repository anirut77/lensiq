"use strict";
// tests/unit/membership-skel-1225.test.js — FIXED TEST SET: membership + credit-pack code skeleton (owner entries 206 / 211,
// docs/MEMBERSHIP-DESIGN.md). Written and locked (evals-locks/membership-skel-1225.sha256) BEFORE membership/config.js,
// membership/entitlements.js, membership/demo.html and membership/demo.js exist. Synthetic values only; no network, no provider,
// no price, no legal text.
//   M1  switch: OFF by default, only a literal true turns it on; config holds null for every owner decision
//   M2  switch off: every change is refused with "off" and the storage is never read or written; the free part stays free
//   M3  states: free -> package -> expired; free -> membership active -> expired; precedence
//   M4  membership: renew, cancel at period end, no renewal after cancel, past due gives no extra time, bad dates refused
//   M5  credits: grant / consume / refund; never below zero; one reading is charged once; nothing charged while covered
//   M6  double spend: a repeated operation id changes nothing; the same id with other content is refused; one refund per consume
//   M7  clock: setting the clock back never revives anything, a small skew is not reported, an invalid clock is refused,
//       a wrong future clock is repaired only by an injected trusted clock (stub: none by default)
//   M8  store: versioned schema, survives a reload, corrupt / newer / tampered data opens nothing and is never overwritten
//   M9  store: a write from another tab between read and write is not lost; a failing storage reports "fail"
//   M10 crisis: nothing locked, nothing charged, no badge, no offer; booth: no membership or credits on a shared device
//   M11 purchase is a stub: always "not_connected"; no offer without a price
//   M12 isolation: no shipped file refers to the skeleton, the site build does not publish it, the price table's membership key
//       is still disabled, no network API / price / provider URL in the skeleton files
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { execFileSync } = require("node:child_process");
const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const M = () => require("../../membership/entitlements.js");
const DAY = 86400000, T0 = Date.UTC(2027, 1, 1);
const FILES = ["membership/config.js", "membership/entitlements.js", "membership/demo.html", "membership/demo.js"];

function mem(init) {
  const m = new Map(Object.entries(init || {}));
  return { m, reads: 0, writes: 0, getItem(k) { this.reads++; return m.has(k) ? m.get(k) : null; }, setItem(k, v) { this.writes++; m.set(k, String(v)); } };
}
/** a store with a hand-moved clock */
function rig(opt) {
  const clock = { t: T0 }, storage = (opt && opt.storage) || mem();
  const make = more => M().makeStore(Object.assign({ storage, now: () => clock.t, on: () => true }, opt || {}, more || {}, { storage }));
  return { clock, storage, make, s: make() };
}
const code = r => r.code;

test("M1 switch off by default, literal true only; owner decisions are null", () => {
  const win = {};
  vm.runInNewContext(read("membership/config.js"), { window: win });
  assert.equal(win.LENSIQ_MEMBERSHIP_ON, false);
  const cfg = JSON.parse(JSON.stringify(win.LENSIQ_MEMBERSHIP));
  assert.deepEqual(cfg, { provider: null, monthlyPrice: null, creditPacks: null, creditExpiryDays: null, refundPolicy: null, termsUrl: null });
  assert.equal(M().enabled(win), false);
  for (const v of [undefined, null, false, 0, 1, "true", "1", {}, []]) assert.equal(M().enabled({ LENSIQ_MEMBERSHIP_ON: v }), false, String(v));
  assert.equal(M().enabled(null), false);
  assert.equal(M().enabled({ LENSIQ_MEMBERSHIP_ON: true }), true);
});

test("M2 switch off: refused, storage untouched, free part still free", () => {
  for (const on of [undefined, () => false, () => 1, () => "true"]) {
    const storage = mem(), s = M().makeStore({ storage, now: () => T0, on });
    assert.equal(code(s.activate("a1", T0, T0 + 30 * DAY)), "off");
    assert.equal(code(s.grant("g1", 5)), "off");
    assert.equal(code(s.consume("c1", "r1")), "off");
    assert.equal(code(s.syncClock()), "off");
    const n = s.snapshot();
    assert.deepEqual([n.on, n.state, n.credits], [false, "free", 0]);
    assert.deepEqual(s.canRead("r1", { paid: false }), { ok: true, via: "free" });
    assert.deepEqual(s.canRead("r1", { paid: true }), { ok: false, via: null });
    assert.deepEqual([storage.reads, storage.writes], [0, 0]);
  }
});

test("M3 states and precedence", () => {
  const { clock, s } = rig();
  assert.equal(s.snapshot().state, "free");
  assert.equal(code(s.addPackage("p1", "r1", T0 + DAY)), "ok");
  assert.equal(s.snapshot().state, "package");
  assert.deepEqual(s.canRead("r1", { paid: true }), { ok: true, via: "package" });
  assert.equal(s.canRead("r2", { paid: true }).ok, false, "a package opens its own reading only");
  assert.equal(code(s.activate("a1", T0, T0 + 30 * DAY)), "ok");
  let n = s.snapshot();
  assert.deepEqual([n.state, n.membership, n.until, n.renews], ["membership_active", "active", T0 + 30 * DAY, true]);
  assert.deepEqual(s.canRead("r2", { paid: true }), { ok: true, via: "membership" });
  clock.t = T0 + 30 * DAY; // the end moment itself is outside the paid time
  n = s.snapshot();
  assert.deepEqual([n.state, n.membership, n.renews], ["membership_expired", "expired", false]);
  assert.equal(s.canRead("r2", { paid: true }).ok, false);
  assert.equal(s.canRead("r1", { paid: true }).ok, false, "the package ended too");
  assert.equal(code(s.addPackage("p2", "r3", clock.t + DAY)), "ok");
  assert.equal(s.snapshot().state, "package", "a live package is shown before an expired membership");
  assert.equal(code(s.activate("a2", clock.t, clock.t + 30 * DAY)), "ok");
  assert.equal(s.snapshot().state, "membership_active");
});

test("M4 membership: renew, cancel, past due, bad dates", () => {
  const { clock, s } = rig(), end = T0 + 30 * DAY;
  assert.equal(code(s.renew("r0", end)), "no_membership");
  assert.equal(code(s.cancel("x0")), "no_membership");
  for (const [f, u] of [[T0, T0], [T0, T0 - 1], [T0, NaN], [NaN, end], [T0, T0 + 500 * DAY], ["1", end]]) assert.equal(code(s.activate("bad", f, u)), "bad", `${f} ${u}`);
  assert.equal(s.snapshot().state, "free");
  assert.equal(code(s.activate("a1", T0, end)), "ok");
  assert.equal(code(s.activate("a2", T0, end + DAY)), "already_active");
  assert.equal(code(s.renew("n1", end)), "bad", "a renewal must extend the end");
  assert.equal(code(s.pastDue("d1")), "ok");
  let n = s.snapshot();
  assert.deepEqual([n.state, n.membership, n.until], ["membership_active", "past_due", end], "past due keeps the paid time and adds none");
  assert.equal(code(s.renew("n2", end + 30 * DAY)), "ok");
  assert.equal(s.snapshot().membership, "active");
  clock.t = end + DAY;
  assert.equal(s.snapshot().state, "membership_active");
  assert.equal(code(s.cancel("x1")), "ok");
  n = s.snapshot();
  assert.deepEqual([n.state, n.membership, n.until, n.renews], ["membership_active", "cancelled", end + 30 * DAY, false]);
  assert.equal(code(s.renew("n3", end + 60 * DAY)), "cancelled", "no renewal after cancel");
  clock.t = end + 30 * DAY;
  assert.equal(s.snapshot().state, "membership_expired");
  // a membership that starts later opens nothing yet
  const b = rig();
  assert.equal(code(b.s.activate("f1", T0 + 5 * DAY, T0 + 35 * DAY)), "ok");
  assert.equal(b.s.snapshot().state, "free");
  b.clock.t = T0 + 5 * DAY;
  assert.equal(b.s.snapshot().state, "membership_active");
});

test("M5 credits: grant, consume, refund, never below zero", () => {
  const { clock, s } = rig();
  assert.equal(code(s.consume("c0", "r1")), "no_credit");
  for (const n of [0, -1, 1.5, NaN, Infinity, "5", null, 1001]) assert.equal(code(s.grant("gx", n)), "bad", String(n));
  assert.equal(code(s.grant("g1", 2)), "ok");
  assert.equal(s.snapshot().credits, 2);
  assert.equal(s.snapshot().state, "free", "credits alone open nothing until one is used");
  assert.equal(s.canRead("r1", { paid: true }).ok, false);
  assert.equal(code(s.consume("c1", "r1")), "ok");
  assert.deepEqual(s.canRead("r1", { paid: true }), { ok: true, via: "credit" });
  assert.equal(code(s.consume("c2", "r1")), "covered", "the same reading is not charged twice");
  assert.equal(s.snapshot().credits, 1);
  assert.equal(code(s.consume("c3", "r2")), "ok");
  assert.equal(code(s.consume("c4", "r3")), "no_credit");
  assert.equal(s.snapshot().credits, 0);
  assert.equal(code(s.refund("f1", "c3")), "ok");
  assert.equal(s.snapshot().credits, 1);
  assert.equal(s.canRead("r2", { paid: true }).ok, false, "a refunded reading closes again");
  assert.equal(code(s.consume("c5", "r2")), "ok", "and can be bought again under a new id");
  s.grant("g2", 1); s.activate("a1", clock.t, clock.t + 30 * DAY); s.addPackage("p1", "r9", clock.t + 60 * DAY);
  assert.equal(code(s.consume("c6", "r8")), "covered", "an active member is not charged");
  clock.t += 31 * DAY;
  assert.equal(code(s.consume("c7", "r9")), "covered", "a live package is not charged");
  assert.equal(code(s.consume("c8", "r8")), "ok");
  assert.equal(s.snapshot().credits, 0);
  for (const id of ["", "a b", "x".repeat(65), null, 5, {}, "__proto__"]) assert.equal(code(s.consume("c9", id)), "bad", String(id));
});

test("M6 double-spend guards", () => {
  const { s } = rig();
  assert.equal(code(s.grant("g1", 3)), "ok");
  const again = s.grant("g1", 3);
  assert.deepEqual([again.ok, again.code], [true, "duplicate"]);
  assert.equal(s.snapshot().credits, 3);
  const other = s.grant("g1", 4);
  assert.deepEqual([other.ok, other.code], [false, "id_conflict"]);
  assert.equal(code(s.consume("g1", "r1")), "id_conflict");
  assert.equal(code(s.consume("c1", "r1")), "ok");
  assert.equal(code(s.consume("c1", "r1")), "duplicate");
  assert.equal(code(s.consume("c1", "r2")), "id_conflict");
  assert.equal(s.snapshot().credits, 2);
  assert.equal(code(s.refund("f1", "nope")), "not_found");
  assert.equal(code(s.refund("f1", "g1")), "not_found", "only a consume can be refunded");
  assert.equal(code(s.refund("f1", "c1")), "ok");
  assert.equal(code(s.refund("f1", "c1")), "duplicate");
  assert.equal(code(s.refund("f2", "c1")), "already_refunded");
  assert.equal(code(s.consume("c1", "r1")), "duplicate", "a replayed consume after a refund does not reopen or charge");
  assert.equal(s.canRead("r1", { paid: true }).ok, false);
  assert.equal(s.snapshot().credits, 3);
});

test("M7 clock guards", () => {
  const { clock, s, storage, make } = rig();
  s.activate("a1", T0, T0 + 30 * DAY); s.grant("g1", 1);
  clock.t = T0 + 10 * DAY; s.snapshot();
  clock.t -= 60000;
  assert.equal(s.snapshot().clock, "ok", "one minute back is normal drift");
  clock.t = T0 + 31 * DAY;
  assert.equal(s.snapshot().state, "membership_expired");
  clock.t = T0 + DAY; // set back after the end was seen
  let n = make().snapshot();
  assert.deepEqual([n.state, n.clock], ["membership_expired", "back"]);
  for (const bad of [NaN, Infinity, -1, "x", undefined]) {
    clock.t = bad;
    assert.equal(code(s.grant("g-bad", 1)), "clock", String(bad));
    assert.equal(s.snapshot().state, "free", "an invalid clock opens nothing timed");
    assert.equal(s.snapshot().clock, "invalid");
  }
  // wrong future clock: fails closed, repaired only by a trusted clock
  const b = rig(); b.s.activate("a1", T0, T0 + 30 * DAY);
  b.clock.t = T0 + 900 * DAY; assert.equal(b.s.snapshot().state, "membership_expired");
  b.clock.t = T0 + DAY; assert.equal(b.s.snapshot().state, "membership_expired");
  assert.equal(code(b.s.syncClock()), "not_connected");
  assert.equal(code(b.make({ trustedNow: () => NaN }).syncClock()), "clock");
  assert.equal(code(b.make({ trustedNow: () => T0 + DAY }).syncClock()), "ok");
  assert.equal(b.s.snapshot().state, "membership_active");
  assert.equal(b.s.snapshot().clock, "ok");
  assert.ok(storage.writes > 0);
});

test("M8 versioned store: reload, corrupt, newer, tampered", () => {
  const { s, storage, make, clock } = rig(), K = M().KEY;
  s.grant("g1", 2); s.consume("c1", "r1"); s.activate("a1", T0, T0 + 30 * DAY);
  const raw = storage.m.get(K), doc = JSON.parse(raw);
  assert.equal(doc.v, M().SCHEMA);
  assert.equal(M().SCHEMA, 1);
  assert.deepEqual([make().snapshot().credits, make().snapshot().state, make().snapshot().store], [1, "membership_active", "ok"]);
  const tamper = f => { const d = JSON.parse(raw); f(d); return JSON.stringify(d); };
  const bad = {
    text: "{not json", nul: "null", arr: "[]", noVersion: tamper(d => { delete d.v; }), old: tamper(d => { d.v = 0; }),
    log: tamper(d => { d.log = {}; }), seen: tamper(d => { d.seen = "x"; }), type: tamper(d => { d.log[0].t = "gift"; }),
    n: tamper(d => { d.log[0].n = 1e9; }), dropGrant: tamper(d => { d.log.shift(); }), dup: tamper(d => { d.log.push(d.log[0]); })
  };
  for (const [name, text] of Object.entries(bad)) {
    const st = mem({ [K]: text }), t = M().makeStore({ storage: st, now: () => clock.t, on: () => true }), n = t.snapshot();
    assert.deepEqual([n.state, n.credits, n.store], ["free", 0, "corrupt"], name);
    assert.equal(code(t.grant("g9", 1)), "corrupt", name);
    assert.equal(st.m.get(K), text, name + ": kept as it was");
  }
  const newer = tamper(d => { d.v = 2; }), st = mem({ [K]: newer }), t = M().makeStore({ storage: st, now: () => clock.t, on: () => true });
  assert.deepEqual([t.snapshot().state, t.snapshot().store, code(t.grant("g9", 1))], ["free", "newer", "newer"]);
  assert.equal(st.m.get(K), newer);
  const empty = mem(); M().makeStore({ storage: empty, now: () => T0, on: () => true }).snapshot();
  assert.equal(empty.writes, 0, "looking at an empty store writes nothing");
});

test("M9 two tabs and failing storage", () => {
  const { storage, clock, s } = rig(), K = M().KEY;
  s.grant("g1", 1);
  // another tab spends the last credit between this tab's read and its write
  const tabB = M().makeStore({ storage, now: () => clock.t, on: () => true });
  let armed = true, seen = 0;
  const racing = { getItem(k) { const v = storage.getItem(k); if (armed && ++seen === 1) { armed = false; assert.equal(code(tabB.consume("cB", "rB")), "ok"); } return v; },
    setItem: (k, v) => storage.setItem(k, v) };
  const tabA = M().makeStore({ storage: racing, now: () => clock.t, on: () => true });
  assert.equal(code(tabA.consume("cA", "rA")), "no_credit");
  assert.equal(s.snapshot().credits, 0);
  assert.equal(s.canRead("rB", { paid: true }).ok, true);
  // a store that changes on every read never settles
  let i = 0; const base = storage.m.get(K);
  const restless = { getItem: () => base + " ".repeat(++i), setItem() { throw new Error("must not write"); } };
  assert.equal(code(M().makeStore({ storage: restless, now: () => clock.t, on: () => true }).grant("g2", 1)), "conflict");
  const full = { getItem: () => null, setItem() { throw new Error("quota"); } };
  assert.equal(code(M().makeStore({ storage: full, now: () => T0, on: () => true }).grant("g1", 1)), "fail");
  const silent = { getItem: () => null, setItem() { /* drops the write */ } };
  assert.equal(code(M().makeStore({ storage: silent, now: () => T0, on: () => true }).grant("g1", 1)), "fail");
  const none = M().makeStore({ storage: null, now: () => T0, on: () => true });
  assert.equal(code(none.grant("g1", 1)), "fail");
  assert.deepEqual([none.snapshot().state, none.snapshot().store], ["free", "unavailable"]);
  const blocked = M().makeStore({ storage: { getItem() { throw new Error("blocked"); }, setItem() {} }, now: () => T0, on: () => true });
  assert.deepEqual([blocked.snapshot().store, code(blocked.grant("g1", 1))], ["unavailable", "fail"]);
});

test("M10 crisis and booth", () => {
  let crisis = false;
  const { s, storage } = rig({ crisis: () => crisis });
  s.grant("g1", 1); s.activate("a1", T0, T0 + DAY);
  assert.equal(s.display().badge, "membership_active");
  crisis = true;
  assert.deepEqual(s.canRead("r1", { paid: true }), { ok: true, via: "crisis" });
  const w = storage.writes;
  assert.equal(code(s.consume("c1", "r1")), "crisis");
  assert.equal(code(s.grant("g2", 1)), "crisis");
  assert.equal(code(s.requestPurchase("membership")), "crisis");
  assert.equal(storage.writes, w);
  assert.deepEqual(s.display(), { badge: null, credits: null, offer: false });
  assert.equal(code(s.cancel("x1")), "ok", "cancelling is never blocked");
  assert.equal(code(M().makeStore({ storage: mem(), now: () => T0, on: () => true, crisis: () => { throw new Error("x"); } }).grant("g", 1)), "crisis", "unknown = crisis");
  const bs = mem(), booth = M().makeStore({ storage: bs, now: () => T0, on: () => true, booth: () => true });
  for (const r of [booth.grant("g1", 1), booth.activate("a1", T0, T0 + DAY), booth.consume("c1", "r1")]) assert.equal(code(r), "booth");
  assert.deepEqual([booth.snapshot().state, bs.reads, bs.writes], ["free", 0, 0]);
});

test("M11 purchase is a stub, no offer", () => {
  const { s } = rig();
  for (const k of ["membership", "credits", "anything", undefined]) assert.deepEqual(s.requestPurchase(k), { ok: false, code: "not_connected" });
  assert.deepEqual(s.display(), { badge: null, credits: 0, offer: false });
});

test("M12 isolation: nothing shipped changes", async () => {
  const tracked = execFileSync("git", ["ls-files", "-z", "--", "*.html", "*.js", "*.mjs", "*.json", "*.css"], { cwd: ROOT, encoding: "utf8", maxBuffer: 64 << 20 })
    .split("\0").filter(f => f && !/^(membership|tests|node_modules)\//.test(f) && fs.existsSync(path.join(ROOT, f)));
  assert.ok(tracked.includes("fortune-paid.js") && tracked.includes("sw.js"));
  const re = /LENSIQ_MEMBERSHIP|LQMembership|membership\/(?:config|entitlements|demo)\b/;
  assert.deepEqual(tracked.filter(f => !/^(vendor|deep)\//.test(f) && re.test(read(f))), []);
  const B = await import("../../tools/build-site.mjs");
  for (const f of FILES) assert.ok(!B.ALLOW.some(a => a.test(f)), f + " must not be published");
  assert.ok(!B.publishedFiles(ROOT).some(f => f.startsWith("membership/")));
  const R = require("../../lensiq-rates.js");
  assert.equal(R.PACKAGES.membership.enabled, false);
  assert.equal(R.TABLE.prices.membership, null);
  assert.ok(!R.KEYS.some(k => /credit/.test(k)));
  for (const f of FILES) {
    const t = read(f);
    assert.doesNotMatch(t, /\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|importScripts|https?:\/\/(?!www\.w3\.org)/, f);
    assert.doesNotMatch(t, /\d\s*(?:บาท|THB|฿|泰铢)|฿\s*\d/, f);
    assert.doesNotMatch(t, /\d{9,}/, f);
  }
  const html = read("membership/demo.html");
  assert.match(html, /connect-src 'none'/);
  assert.match(html, /noindex/);
  assert.doesNotMatch(read("membership/demo.js"), /localStorage|LENSIQ_MEMBERSHIP_ON\s*=/, "the demo keeps everything in memory and never flips the switch");
});
