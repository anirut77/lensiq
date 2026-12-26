"use strict";
// tests/unit/golive-214cf-1225.test.js — FIXED TEST SET, slot golive 214cf (owner entry 214 (c)+(f), 2026-12-25): the packages on sale at launch are
// the agreed set only (single-topic, full-system, bundle-3, couple, tourist); the "1 group" plan is not offered or sold anywhere; a reading with only one
// paid group does not offer "Full" (single-topic is enough, so nobody pays more for the same content). Written and locked BEFORE the code. Synthetic
// values only, no network, no real price / PromptPay / PIN.
//   N1 the price table: no legacy "group" key; the pay projection holds the launch set and nothing else is sold
//   N2 the pay page list (lensiq-pay.js): launch ids only; "group" is not a plan (an old plan=group link falls back to the choose screen)
//   N3 offers on a reading: never "group" or "year"; one paid group -> single-topic and no full; two or more -> full; a package with no price is not offered
//   N4 the ladder follows the same rule (no year row, no unpriced row)
//   N5 pay.js / booth cards: no group card or text left; unknown ?plan= is ignored
//   N6 switches stay off
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const R = () => require("../../lensiq-rates.js");
const LAUNCH = ["single-topic", "full-system", "bundle-3", "couple", "tourist"];
const PRICED = { prices: { "single-topic": 31, "full-system": 99, "bundle-3": 120, couple: 80, tourist: 70 } };
const withPaid = (fn, owner = PRICED) => {
  globalThis.LENSIQ_FORTUNE_PAID = true; if (owner) globalThis.LENSIQ_OWNER_VALUES = owner;
  try { return fn(); } finally { delete globalThis.LENSIQ_FORTUNE_PAID; delete globalThis.LENSIQ_OWNER_VALUES; delete globalThis.LQPay; delete globalThis.location; }
};
const grp = (id, n) => ({ id, title: "T-" + id, free: ["a"], paid: Array.from({ length: n }, (_, i) => "p" + i), offerSafe: true });

test("N1 the table: the launch set, no legacy group key, no price", () => {
  const T = R();
  assert.deepEqual(LAUNCH.filter(k => T.PACKAGES[k].enabled), LAUNCH);
  assert.deepEqual(T.KEYS.filter(k => T.PACKAGES[k].enabled), LAUNCH, "nothing else is on sale");
  assert.ok(!("group" in T.LEGACY), "group is not a legacy key any more");
  assert.equal(T.LEGACY.full, "full-system");
  for (const k of T.KEYS) assert.equal(T.TABLE.prices[k], null, k);
  const p = T.forPay();
  assert.ok(!("group" in p));
  for (const k of ["full", "single-topic", "bundle-3", "couple", "tourist"]) assert.ok(k in p && p[k] === null, "pay key " + k);
  assert.equal(p.year, null); assert.equal(p.plus, null);
  const w = { LENSIQ_OWNER_VALUES: { prices: { "single-topic": 11, "full-system": 22, "bundle-3": 33, couple: 44, tourist: 55, membership: 66 } } };
  assert.deepEqual([T.forPay(w).full, T.forPay(w)["single-topic"], T.forPay(w)["bundle-3"], T.forPay(w).couple, T.forPay(w).tourist], [22, 11, 33, 44, 55]);
  assert.equal(T.forPay(w).plus, null, "membership is never sold");
  assert.ok(!("group" in T.forFortune(w)));
});

test("N2 the pay page plans: launch ids only, group is not a plan", () => {
  const P = require("../../lensiq-pay.js");
  assert.ok(!P.PLANS.includes("group"));
  assert.deepEqual(P.LAUNCH, ["full", "single-topic", "bundle-3", "couple", "tourist"]);
  for (const k of P.LAUNCH) assert.ok(P.PLANS.includes(k), k);
  assert.equal(P.priceState("group", { group: 5, full: 5 }).set, false, "an old group price is ignored");
  assert.equal(P.priceState("bundle-3", { "bundle-3": 5 }).set, true);
  for (const l of ["th", "en", "zh"]) {
    for (const k of ["planFull", "planSingle", "planBundle3", "planCouple", "planTourist"]) assert.ok(String(P.TEXT[l][k] || "").length > 2, l + " " + k);
    assert.ok(!("planGroup" in P.TEXT[l]), l + ": no group text");
  }
});

test("N3 offers: never group or year; one paid group = single-topic and no full; no price = no offer", () => {
  const F = require("../../fortune-paid.js");
  withPaid(() => {
    for (const l of ["th", "en", "zh"]) {
      const one = { lang: l, monthly: [1, 2], groups: [grp("work", 2), { id: "love", title: "L", free: ["x"], paid: [], offerSafe: false }] };
      assert.deepEqual(F.offers(one, l).map(o => o.plan), ["single-topic"], l + " one paid group");
      const o1 = F.offers(one, l)[0];
      assert.equal(o1.group, "work"); assert.deepEqual(o1.headings, ["T-work"]); assert.equal(o1.price, 31);
      const two = { lang: l, monthly: [1, 2], groups: [grp("work", 2), grp("love", 1)] };
      assert.deepEqual(F.offers(two, l).map(o => o.plan), ["full"], l + " two paid groups, never a year offer");
      assert.deepEqual(F.offers({ lang: l, groups: one.groups }, l, { crisis: true }), [], "no offer in the crisis state");
    }
    assert.match(F.offers({ lang: "en", groups: [grp("work", 2)] }, "en")[0].priceText, /31/);
    assert.match(F.offers({ lang: "en", groups: [grp("work", 2), grp("love", 2)] }, "en")[0].priceText, /99/);
  });
  withPaid(() => {
    assert.deepEqual(F.offers({ lang: "th", groups: [grp("work", 2)] }, "th"), [], "no price set: single-topic is not offered");
    assert.deepEqual(F.offers({ lang: "th", groups: [grp("work", 2), grp("love", 2)] }, "th"), [], "no price set: full is not offered");
  }, null);
  withPaid(() => assert.deepEqual(F.offers({ lang: "th", groups: [grp("work", 2), grp("love", 2)] }, "th"), [], "single-topic priced only: full is not offered"),
    { prices: { "single-topic": 31 } });
  assert.ok(!/plan === "group"|find\(o => o\.plan === "group"\)/.test(read("fortune-paid.js")), "the in-reading group offer is gone");
});

test("N4 ladder: single-topic instead of full on a one-group reading; no group / year row; no row without a price", () => {
  const F = require("../../fortune-paid.js");
  withPaid(() => {
    for (const l of ["th", "en", "zh"]) {
      assert.deepEqual(F.ladder(l, { single: true }).map(o => o.plan), ["single-topic"], l);
      assert.deepEqual(F.ladder(l, { single: true, monthly: true }).map(o => o.plan), ["single-topic"], l);
      assert.deepEqual(F.ladder(l).map(o => o.plan), ["full"], l);
      assert.deepEqual(F.ladder(l, { monthly: true }).map(o => o.plan), ["full"], l);
      for (const r of F.ladder(l, { single: true })) assert.ok(r.label && r.label !== "undefined", l + " " + r.plan);
    }
    const sp = { lang: "en", monthly: [1], groups: [grp("work", 2)] };
    assert.deepEqual(F.preview(sp, "en", null).ladder.map(o => o.plan), ["single-topic"]);
    assert.deepEqual(F.preview({ lang: "en", groups: [grp("a", 1), grp("b", 1)] }, "en", null).ladder.map(o => o.plan), ["full"]);
  });
  withPaid(() => assert.deepEqual(F.ladder("th", { single: true }), [], "no price, no row"), null);
  withPaid(() => assert.ok(!("group" in F.PRICES)));
});

test("N5 pay page and booth cards: no group card; an old plan=group link is ignored; unpriced packages are not listed", () => {
  const js = read("pay.js");
  assert.ok(!/planGroup|group:/.test(js), "pay.js has no group card");
  assert.match(js, /Pay\.PLANS\.includes\(Q\.get\("plan"\)\)/, "unknown plans fall back to the choose screen");
  assert.match(js, /Pay\.LAUNCH/, "the list is the launch set");
  assert.match(js, /priceState\(k, W\.LENSIQ_PRICES \|\| \{\}\)\.set/, "a package with no price is not listed");
  assert.ok(!/group/i.test(read("tools/booth-cards.mjs")), "the booth cards never sell a group");
  assert.ok(!/planGroup|One group in depth|1 หมวด/.test(read("lensiq-pay.js")), "no group text on the pay page");
  assert.match(read("fortune-paid.js"), /single-topic/);
});

test("N6 switches stay off", () => {
  assert.match(read("lensiq-config.js"), /^window\.LENSIQ_FORTUNE_PAID = window\.LENSIQ_FORTUNE_PAID === true;$/m);
  assert.match(read("lensiq-pay-config.js"), /^W\.LENSIQ_PAY_ON = W\.LENSIQ_PAY_ON === true;$/m);
  assert.ok(!/LENSIQ_BOOTH_PANEL\s*=/.test(read("lensiq-config.js")), "LENSIQ_BOOTH_PANEL is never assigned in lensiq-config.js (it may appear only in lensiq-pay-config.js)");
  assert.equal(R().PACKAGES.membership.enabled, false);
});

/** an in-memory store behind the real unlock module, the clock under the test's control */
function world(t0 = 1_000_000_000_000) {
  const m = new Map(), st = { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) };
  const clock = { t: t0 }, U = require("../../lensiq-pay-unlock.js");
  const S = U.makeStore({ storage: st, now: () => clock.t, hours: 24, on: () => true, slip: () => true });
  return { m, st, clock, S, U };
}

test("N7 picks: single-topic opens only the reading it was used on; bundle-3 / tourist up to three; 24 h; a new purchase starts again", () => {
  const { S, clock, m, U } = world();
  assert.equal(U.PICK_LIMIT["single-topic"], 1); assert.equal(U.PICK_LIMIT["bundle-3"], 3); assert.equal(U.PICK_LIMIT.tourist, 3);
  assert.equal(S.pick("single-topic", "zodiac"), "locked", "nothing bought: nothing to pick");
  assert.equal(S.isPicked("zodiac"), false);
  S.unlock("single-topic", "staff");
  assert.equal(S.picksLeft("single-topic"), 1);
  assert.equal(S.pick("single-topic", "zodiac"), "ok"); assert.equal(S.pick("single-topic", "zodiac"), "dup"); assert.equal(S.pick("single-topic", "tarot"), "full");
  assert.equal(S.isPicked("zodiac"), true); assert.equal(S.isPicked("tarot"), false, "only the reading it was bought on");
  assert.equal(S.picksLeft("single-topic"), 0);
  S.unlock("bundle-3", "staff");
  for (const pg of ["tarot", "iching", "astro"]) assert.equal(S.pick("bundle-3", pg), "ok", pg);
  assert.equal(S.pick("bundle-3", "dream"), "full"); assert.equal(S.isPicked("dream"), false); assert.equal(S.isPicked("astro"), true);
  assert.equal(S.pick("bundle-3", "Bad Id"), "bad"); assert.equal(S.pick("couple", "dream"), "bad", "couple has no picks (it opens compat in the gate pack)");
  S.unlock("tourist", "staff"); assert.equal(S.picksLeft("tourist"), 3);
  // a new purchase of the same package starts again
  clock.t += 1000; S.unlock("bundle-3", "staff"); assert.equal(S.picksLeft("bundle-3"), 3); assert.equal(S.isPicked("astro"), false);
  // 24 hours later everything has expired
  clock.t += 25 * 3600 * 1000; assert.equal(S.isPicked("zodiac"), false); assert.equal(S.picksLeft("bundle-3"), 0);
  assert.ok(m.has(U.PICKS_KEY));
  // garbage in the picks key is read as no picks
  S.unlock("single-topic", "staff"); m.set(U.PICKS_KEY, "{not json"); assert.equal(S.isPicked("zodiac"), false);
});

test("N8 a picked page opens whole, another stays offered; full / year open every page; an old group token opens nothing", () => {
  const F = require("../../fortune-paid.js");
  const one = { lang: "th", groups: [grp("work", 2)] };
  withPaid(() => {
    const w = world(); globalThis.location = { pathname: "/zodiac.html", search: "" };
    const api = { enabled: () => true, isUnlocked: k => w.S.isUnlocked(k), isPicked: p => w.S.isPicked(p), picksLeft: k => w.S.picksLeft(k), pick: (k, p) => w.S.pick(k, p) };
    globalThis.LQPay = api;
    assert.deepEqual(F.offers(one, "th").map(o => o.plan), ["single-topic"]);
    w.S.unlock("single-topic", "staff");
    assert.deepEqual(F.offers(one, "th").map(o => o.plan), ["single-topic"], "bought but not yet used on this page");
    assert.equal(w.S.pick("single-topic", "zodiac"), "ok");
    assert.deepEqual(F.offers(one, "th"), [], "the picked page opens"); assert.equal(F.preview(one, "th", null), null);
    globalThis.location = { pathname: "/tarot.html", search: "" };
    assert.deepEqual(F.offers(one, "th").map(o => o.plan), ["single-topic"], "another page stays locked");
    w.S.unlock("full-x", "staff"); assert.deepEqual(F.offers(one, "th").map(o => o.plan), ["single-topic"], "an unknown id opens nothing");
    w.S.unlock("group", "staff"); assert.deepEqual(F.offers(one, "th").map(o => o.plan), ["single-topic"], "an old group token opens nothing");
    w.S.unlock("full", "staff"); assert.deepEqual(F.offers(one, "th"), [], "full opens every page");
  });
});

test("N9 pay page: single-topic is picked for the page it was bought from; bundle-3 / tourist tell the person to choose; ids are the gate ids", () => {
  const js = read("pay.js"), P = require("../../lensiq-pay.js");
  assert.match(js, /plan === "single-topic" && from\) store\.pick\(plan, from\)/);
  assert.match(js, /pick-hint/);
  for (const l of ["th", "en", "zh"]) for (const k of ["pickHint", "pickOne", "noneListed"]) assert.ok(String(P.TEXT[l][k] || "").length > 4, l + " " + k);
  assert.match(P.TEXT.en.pickHint, /\{n\}/);
  // the ids the compat / report gate (lane 214d) asks for are the plan ids themselves: couple -> compat full, bundle-3 -> the 3-system report
  for (const id of ["couple", "bundle-3"]) assert.ok(P.PLANS.includes(id), id);
  const { S } = world(); S.unlock("couple", "staff"); S.unlock("bundle-3", "staff");
  assert.equal(S.isUnlocked("couple"), true); assert.equal(S.isUnlocked("bundle-3"), true);
});

test("N10 the choose button on a reading page; nothing priced = a plain not-on-sale line", () => {
  const src = read("fortune-paid.js");
  assert.match(src, /data-lq-pick/); assert.match(src, /data-lq-use/); assert.match(src, /data-lq-none/);
  const F = require("../../fortune-paid.js");
  for (const l of ["th", "en", "zh"]) for (const k of ["pickLead", "pickBtn"]) assert.ok(String(F.TEXT[l][k] || "").length > 4, l + " " + k);
});
