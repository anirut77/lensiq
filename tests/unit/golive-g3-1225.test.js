"use strict";
// tests/unit/golive-g3-1225.test.js — FIXED TEST SET, slot golive G3 (owner entries 204 / 206 / 211 L1; golive/11 dry run rows 8, 17, 19
// and items 1, 3, 9, 11, 12). Written and locked (evals-locks/golive-g3-1225.sha256) BEFORE the product change. Browser half:
// tests/e2e/golive-g3-1225.e2e.mjs. No real price, PromptPay ID or PIN.
//   G1 booth detection of the unlock check: ?booth / ?kiosk, LENSIQ_SHARED_DEVICE === true or a kiosk body class; nothing else
//   G2 booth unlock lifetime: an unlock ends idleMs after the last use on any booth tab (the unlock itself counts as use); a use in time
//      extends it; end() ends it at once; a clock set back never keeps it; the used-slip list stays (one slip = one unlock, entry 202)
//   G3 the pay switch off or a personal device: nothing is read as ended, nothing is removed, nothing is written
//   G4 in a page: a booth load over an old unlock starts locked; the phone keeps it; trusted use only; "again / next person"
//      (FortuneAI.clearSharedTick right after a trusted use) ends it, the page's own idle call does not (another tab may be in use)
//   G5 the buy button's address: pay/index.html with the tapped plan and the reading page, ?booth only on a shared device
//   G6 Plus (disabled membership) is in no offer, ladder or preview, TH / EN / ZH, with or without a price; the others are unchanged;
//      it comes back only when the price table enables it
//   G7 pay page texts for the way back in TH / EN / ZH; every switch still ships off
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const U = require("../../lensiq-pay-unlock.js");
const KEY = "lq-pay-unlock", USED = "lq-pay-used";

function memStore() {
  const m = new Map();
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); }, _m: m };
}
const at = (search, extra) => Object.assign({ location: { search }, document: { body: { className: "" } } }, extra);

test("G1 booth detection: the shared-device rule, nothing else", () => {
  for (const s of ["?booth", "?kiosk", "?lang=th&booth", "?booth=1", "?kiosk&lang=en"]) assert.equal(U.atBooth(at(s)), true, s);
  for (const s of ["", "?lang=th", "?boothx", "?from=booth", "?mykiosk"]) assert.equal(U.atBooth(at(s)), false, s);
  assert.equal(U.atBooth(at("", { LENSIQ_SHARED_DEVICE: true })), true);
  for (const v of [1, "true", false, undefined]) assert.equal(U.atBooth(at("", { LENSIQ_SHARED_DEVICE: v })), false, String(v));
  assert.equal(U.atBooth(at("", { document: { body: { className: "x fk-kiosk y" } } })), true, "kiosk button on");
  assert.equal(U.atBooth(at("", { document: { body: { className: "kiosk" } } })), false);
  for (const [v, ms] of [[undefined, 60000], [4000, 4000], [1999, 60000], ["abc", 60000]]) assert.equal(U.boothIdleMs({ LENSIQ_BOOTH_IDLE_MS: v }), ms, String(v));
});

function booth(on = true) {
  const w = { t: 1_000_000_000_000, on }, st = memStore();
  const o = { storage: st, now: () => w.t, on: () => w.on };
  const S = U.makeStore({ storage: st, now: () => w.t, hours: 24, on: () => true });
  return { w, st, S, B: U.makeBooth(Object.assign({ idle: () => 60000 }, o)), B2: U.makeBooth(Object.assign({ idle: () => 60000 }, o)) };
}

test("G2 booth: the unlock ends with the customer, not after 24 h; used slips stay used", () => {
  const x = booth(), hash = "ab".repeat(32);
  assert.equal(x.S.slipUnlock("full", hash), "ok");
  x.w.t += 59000; assert.equal(x.B.check(), false); assert.equal(x.S.isUnlocked("full"), true, "still the same customer");
  assert.equal(x.B.touch(), false, "a use in time extends it");
  x.w.t += 59000; assert.equal(x.B2.check(), false, "the other booth tab sees that use"); assert.equal(x.S.isUnlocked("full"), true);
  x.w.t += 1000; assert.equal(x.B2.check(), true, "60 s after the last use: ended");
  assert.equal(x.S.isUnlocked("full"), false); assert.equal(x.st.getItem(KEY), null);
  assert.equal(x.B.check(), false, "nothing left to end");
  assert.equal(x.S.slipUnlock("full", hash), "used", "the next customer cannot use the same slip again");
  // the next customer's first touch after the idle time ends it, it does not extend it
  const y = booth(); y.S.unlock("full", "staff"); y.w.t += 60000;
  assert.equal(y.B.touch(), true); assert.equal(y.S.isUnlocked("full"), false);
  // the end action: at once
  const z = booth(); z.S.unlock("full", "staff"); z.S.unlock("group", "staff");
  assert.equal(z.B.end(), true); assert.equal(z.S.isUnlocked("full") || z.S.isUnlocked("group"), false); assert.equal(z.B.end(), false);
  // a clock set back by hours, a broken store: ended, never kept
  const c = booth(); c.S.unlock("full", "staff"); c.w.t -= 5 * 3600 * 1000; assert.equal(c.B.check(), true, "clock set back");
  const d = booth(); d.st.setItem(KEY, "{not json"); assert.equal(d.B.check(), true, "unreadable store"); assert.equal(d.st.getItem(KEY), null);
  const blocked = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); }, removeItem() { throw new Error("blocked"); } };
  const e = U.makeBooth({ storage: blocked, now: () => 5, idle: () => 60000, on: () => true });
  assert.doesNotThrow(() => { e.touch(); e.check(); e.end(); });
});

test("G3 not a booth, or the pay switch off: nothing removed, nothing written; a booth with no unlock writes nothing", () => {
  const x = booth(false); x.S.unlock("full", "staff"); const before = JSON.stringify([...x.st._m]);
  x.w.t += 10 * 3600 * 1000;
  assert.equal(x.B.touch(), false); assert.equal(x.B.check(), false); assert.equal(x.B.end(), false);
  assert.equal(JSON.stringify([...x.st._m]), before); assert.equal(x.S.isUnlocked("full"), true, "a phone keeps it for the configured hours");
  const y = booth(); y.B.touch(); y.B.check(); assert.equal(y.st._m.size, 0);
});

/** a page world for lensiq-pay-unlock.js: fake clock, listeners, storage shared between worlds */
function world(st, o) {
  const T = { t: o.t || 1_000_000_000_000 }, L = {}, timers = [], events = [];
  const add = (ev, fn) => { (L[ev] = L[ev] || []).push(fn); };
  const win = {
    LENSIQ_PAY_ON: o.payOn !== false, LENSIQ_PAY_UNLOCK_HOURS: 24, localStorage: st, location: { search: o.search || "" },
    document: { body: { className: "" }, addEventListener: add, visibilityState: "visible" }, addEventListener: add,
    setInterval: (fn, ms) => { timers.push({ fn, ms }); return timers.length; }, clearInterval() {}, setTimeout: () => 0, clearTimeout() {},
    Event: class { constructor(type) { this.type = type; } }, dispatchEvent: e => { events.push(e.type); (L[e.type] || []).forEach(f => f(e)); return true; },
    Date: { now: () => T.t }
  };
  if (o.fa) win.FortuneAI = { n: 0, clearSharedTick() { this.n++; return "r"; } };
  win.window = win; win.self = win;
  vm.runInContext(read("lensiq-pay-unlock.js"), vm.createContext(win));
  const fire = (ev, trusted = true) => (L[ev] || []).forEach(f => f({ type: ev, isTrusted: trusted }));
  return { win, T, fire, events, timers, tick: ms => { T.t += ms; timers.forEach(x => x.fn()); } };
}
const token = t => JSON.stringify({ full: { m: "staff", at: t, exp: t + 24 * 3600 * 1000 } });

test("G4 in a page: old unlock gone at a booth load, kept on a phone; idle ends it; trusted use only; next person ends it", () => {
  const t0 = 1_000_000_000_000;
  let st = memStore(); st.setItem(KEY, token(t0)); st.setItem(USED, '["0123456789abcdef"]');
  let w = world(st, { search: "?booth", t: t0 + 61000 });
  assert.equal(st.getItem(KEY), null, "booth load 61 s later: locked"); assert.equal(w.win.LQPayUnlock.isUnlocked("full"), false);
  assert.equal(st.getItem(USED), '["0123456789abcdef"]');
  // the phone: hours, whatever the idle time
  st = memStore(); st.setItem(KEY, token(t0)); w = world(st, { t: t0 + 61000, fa: true });
  w.fire("pointerdown"); w.win.FortuneAI.clearSharedTick(); w.tick(3600 * 1000); w.fire("focus");
  assert.equal(w.win.LQPayUnlock.isUnlocked("full"), true); assert.deepEqual([...st._m.keys()], [KEY], "nothing written on a phone");
  assert.equal(w.timers.length, 0, "no timer on a phone");
  // booth, idle
  st = memStore(); st.setItem(KEY, token(t0)); w = world(st, { search: "?booth", t: t0 + 1000, fa: true });
  assert.equal(w.win.LQPayUnlock.isUnlocked("full"), true);
  w.tick(50000); w.fire("pointerdown"); w.tick(50000); assert.equal(w.win.LQPayUnlock.isUnlocked("full"), true, "touched in time");
  w.fire("pointerdown", false); w.tick(11000);
  assert.equal(st.getItem(KEY), null, "a scripted event does not extend it"); assert.ok(w.events.includes("lq-pay-cleared"));
  // the page's own idle reset calls clearSharedTick with no use before it: another tab may be in use, so the unlock stays
  st = memStore(); w = world(st, { search: "?booth", t: t0, fa: true }); w.fire("pointerdown");
  w.tick(59000); st.setItem(KEY, token(w.T.t)); w.tick(1000);
  assert.equal(w.win.FortuneAI.clearSharedTick(), "r"); assert.equal(w.win.LQPayUnlock.isUnlocked("full"), true, "paid 1 s ago in the pay tab");
  // the person presses "again / next person"
  w.fire("pointerdown"); w.win.FortuneAI.clearSharedTick(); assert.equal(st.getItem(KEY), null, "next person: ended at once");
  assert.equal(w.win.FortuneAI.n, 2, "the page's own function still runs");
  // the public end action
  st.setItem(KEY, token(w.T.t)); w.win.LQPayUnlock.endCustomer(); assert.equal(st.getItem(KEY), null);
  // the pay switch off: untouched
  st = memStore(); st.setItem(KEY, token(t0)); w = world(st, { search: "?booth", t: t0 + 9e6, payOn: false }); w.fire("pointerdown"); w.tick(9e6);
  assert.equal(st.getItem(KEY), token(t0)); assert.equal(w.win.LQPayUnlock.isUnlocked("full"), false);
});

test("G5 the pay page address keeps the plan, the page and ?booth", () => {
  const P = require("../../fortune-paid.js");
  const loc = (pathname, search, extra) => Object.assign(at(search || ""), { LQPayUnlock: U }, extra, { location: { pathname, search: search || "" } });
  assert.equal(P.payUrl("full", loc("/zodiac.html")), "pay/index.html?plan=full&from=zodiac");
  assert.equal(P.payUrl("group", loc("/x/lek7.html", "?lang=en")), "pay/index.html?plan=group&from=lek7");
  assert.equal(P.payUrl("full", loc("/horoscope.html", "?booth&lang=zh")), "pay/index.html?booth&plan=full&from=horoscope");
  assert.equal(P.payUrl("full", loc("/iching.html", "", { LENSIQ_SHARED_DEVICE: true })), "pay/index.html?booth&plan=full&from=iching");
  assert.equal(P.payUrl("full", loc("/")), "pay/index.html?plan=full");
});

test("G6 the disabled Plus is never offered; group / full / year unchanged; back only when the table enables it", () => {
  const P = require("../../fortune-paid.js"), T = require("../../lensiq-rates.js");
  const sp = { lang: "th", monthly: [1, 2], groups: [{ id: "work", title: "W", free: ["a"], paid: ["b", "c"], offerSafe: true }] };
  assert.equal(T.PACKAGES.membership.enabled, false);
  globalThis.LENSIQ_FORTUNE_PAID = true;
  try {
    for (const owner of [null, { prices: { "single-topic": 1, "full-system": 2, membership: 3 } }]) for (const l of ["th", "en", "zh"]) {
      if (owner) globalThis.LENSIQ_OWNER_VALUES = owner; else delete globalThis.LENSIQ_OWNER_VALUES;
      // relock3 (owner entry 214): one paid group = single-topic, no Full, no group, no year; a package with no price (no owner values) is not offered
      assert.deepEqual(P.offers(sp, l).map(o => o.plan), owner ? ["single-topic"] : [], l);
      assert.deepEqual(P.ladder(l, { monthly: true }).map(o => o.plan), owner ? ["full"] : [], l);
      assert.deepEqual(P.ladder(l).map(o => o.plan), owner ? ["full"] : [], l);
      assert.ok(!/Plus/.test(JSON.stringify([P.offers(sp, l), P.preview(sp, l, null)])), l + ": no Plus text");
    }
    T.PACKAGES.membership.enabled = true;
    assert.deepEqual(P.offers(sp, "th").map(o => o.plan), ["single-topic", "plus"]);
    assert.deepEqual(P.ladder("th").map(o => o.plan), ["full", "plus"]);
  } finally { T.PACKAGES.membership.enabled = false; delete globalThis.LENSIQ_FORTUNE_PAID; delete globalThis.LENSIQ_OWNER_VALUES; }
});

test("G7 way-back text in three languages; the idle helper is asked for by pay.js at a booth only; switches ship off", () => {
  const X = require("../../lensiq-pay.js").TEXT;
  assert.match(X.th.backReading, /กลับ.*คำทำนาย/); assert.match(X.en.backReading, /back/i); assert.match(X.zh.backReading, /返回/);
  const js = read("pay.js");
  assert.equal(js.split("lensiq-booth-idle.js?v=").length - 1, 1); assert.match(js, /atBooth\(/);
  assert.ok(!/booth-idle/.test(read("pay/index.html")), "a phone never downloads the idle helper");
  assert.match(read("lensiq-pay-config.js"), /^W\.LENSIQ_PAY_ON = W\.LENSIQ_PAY_ON === true;$/m);
  assert.match(read("lensiq-config.js"), /^window\.LENSIQ_FORTUNE_PAID = window\.LENSIQ_FORTUNE_PAID === true;$/m);
  assert.ok(!/LENSIQ_SHARED_DEVICE\s*=[^=]/.test(read("lensiq-config.js") + read("lensiq-pay-config.js") + read("lensiq-pay-unlock.js")), "no page sets the shared device");
});
