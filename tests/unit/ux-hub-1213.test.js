// tests/unit/ux-hub-1213.test.js — owner entry 113 (UX round), slot S1, spec section 1 (hub "วันนี้อยากรู้เรื่องไหน?"). Written and
// locked BEFORE the code (~/LENSIQ-field/evals/ux-hub-1213/). Data and pure rules of lensiq-ux.js (the page behaviour is in
// tests/e2e/ux-hub-1213.e2e.mjs):
//   T1 LQUX.TOPICS: the 8 topics in spec order (life, work, money, love, health, biz, decide, merit), each with an icon and 2-3
//      recommended sciences; every recommended page exists and is one of the science cards of fortune.html ("ดูตามศาสตร์")
//   T2 love recommends the pair readings (horoscope, tarot, compat); health says self-care, not a diagnosis; biz carries the fixed
//      line "ไม่ใช่คำแนะนำทางการเงิน การลงทุนมีความเสี่ยง ควรปรึกษาผู้เชี่ยวชาญ" (+ EN / ZH) and recommends no money page by price
//   T3 LQUX.TEXT th / en / zh: every key in all three; EN and ZH hold no Thai; ZH holds Chinese; the hub title is
//      "วันนี้อยากรู้เรื่องไหน?" and the list title "ดูตามศาสตร์"
//   T4 no price, no currency, no ticker / coin / gold / buy-sell / market-direction words in any language
//   T5 LQUX.BAR: 5 slots in order home, read, today, history, account, each with an href to an existing page and a label in 3 languages
//   T6 LQUX.kiosk(search, shared, bodyClass): ?kiosk / ?booth / LENSIQ_SHARED_DEVICE / a xx-kiosk body class = kiosk (no bar)
//   T7 the file loads without error on a page it does not handle and adds nothing when off (inert)
// RE-LOCK relock1 (2026-12-13, before any counted run): T1 / T5 compare the ids with Array.from(...) instead of .map(...): arrays made
// inside the vm context have another Array.prototype, so assert.deepEqual failed on equal ids. Same ids, same order: not looser.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const THAI = /[฀-๿]/;
const CJK = /[一-鿿]/;

function load({ search = "?dev=1", store = {}, readyState = "loading" } = {}) {
  const added = [];
  const doc = {
    readyState, currentScript: null, addEventListener() {}, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [],
    createElement: tag => ({ tagName: String(tag).toUpperCase(), style: {}, setAttribute() {}, appendChild() {} }),
    documentElement: { classList: { contains: () => false }, lang: "th", appendChild(c) { added.push(c); } },
    head: { appendChild(c) { added.push(c); } }, body: null
  };
  const win = { addEventListener() {}, matchMedia: () => ({ matches: false }) };
  const ctx = { window: win, document: doc, location: { pathname: "/about.html", search, hostname: "localhost" },
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem() {}, removeItem() {} }, navigator: { userAgent: "node" }, setTimeout, clearTimeout };
  vm.createContext(ctx);
  vm.runInContext(read("lensiq-ux.js"), ctx);
  return { win, added };
}
const UX = () => load().win.LQUX;
const ORDER = ["life", "work", "money", "love", "health", "biz", "decide", "merit"];
const FIXED = {
  th: "ไม่ใช่คำแนะนำทางการเงิน การลงทุนมีความเสี่ยง ควรปรึกษาผู้เชี่ยวชาญ",
  en: "Not financial advice. Investing carries risk; please consult a qualified professional.",
  zh: "非理财建议。投资有风险，请咨询专业人士。"
};
const hubCards = () => [...read("fortune.html").matchAll(/<a class="ft-card" href="([a-z0-9-]+\.html)"/g)].map(m => m[1]);
const page = href => href.split("#")[0];

test("T1 eight topics in spec order, 2-3 recommended sciences each, all of them science cards of fortune.html", () => {
  const T = UX().TOPICS;
  assert.ok(Array.isArray(T), "LQUX.TOPICS is an array");
  assert.deepEqual(Array.from(T, t => t.id), ORDER); // Array.from: the vm realm's arrays are not deepEqual to this realm's
  const cards = hubCards();
  assert.ok(cards.length >= 16, "fortune.html science cards: " + cards.length);
  for (const t of T) {
    assert.ok(typeof t.icon === "string" && t.icon.length > 0, t.id + ": icon");
    assert.ok(Array.isArray(t.recs) && t.recs.length >= 2 && t.recs.length <= 3, t.id + ": 2-3 sciences, got " + (t.recs || []).length);
    const pages = t.recs.map(r => page(r.href));
    assert.equal(new Set(pages).size, pages.length, t.id + ": no page twice");
    for (const r of t.recs) {
      assert.match(r.href, /^[a-z0-9-]+\.html(#[a-z0-9-]+)?$/, t.id + ": relative href " + r.href);
      assert.ok(fs.existsSync(path.join(ROOT, page(r.href))), t.id + ": page exists " + r.href);
      assert.ok(cards.includes(page(r.href)), t.id + ": " + r.href + " is a science card of fortune.html");
      assert.ok(typeof r.key === "string" && r.key.length > 0, t.id + ": text key for " + r.href);
    }
  }
});

test("T2 love = pair readings; health = self-care not diagnosis; biz = guidance + the fixed not-financial-advice line", () => {
  const ux = UX(), T = Object.fromEntries(ux.TOPICS.map(t => [t.id, t]));
  for (const p of ["horoscope.html", "tarot.html", "compat.html"]) assert.ok(T.love.recs.some(r => page(r.href) === p), "love recommends " + p);
  assert.match(ux.TEXT.th["topic.health.s"], /ไม่วินิจฉัย|ไม่ใช่การวินิจฉัย/);
  assert.match(ux.TEXT.th["sheet.health.note"], /ไม่ใช่การวินิจฉัย/);
  assert.match(ux.TEXT.th["sheet.health.note"], /แพทย์/);
  for (const l of ["th", "en", "zh"]) assert.equal(ux.TEXT[l]["biz.fixed"], FIXED[l], l + ": fixed line, exact");
  assert.match(ux.TEXT.th["topic.biz.s"], /แนวทาง/);
  assert.ok(!T.biz.recs.some(r => page(r.href) === "numbers.html"), "biz does not send people to lucky numbers");
});

test("T3 every text key in TH / EN / ZH; EN and ZH hold no Thai; ZH holds Chinese; hub and list titles", () => {
  const X = UX().TEXT;
  const keys = Object.keys(X.th);
  assert.ok(keys.length >= 40, "keys: " + keys.length);
  for (const l of ["en", "zh"]) {
    assert.deepEqual(Object.keys(X[l]).sort(), keys.slice().sort(), l + ": same keys as th");
    for (const k of keys) {
      assert.ok(typeof X[l][k] === "string" && X[l][k].trim(), l + " " + k + ": text");
      assert.doesNotMatch(X[l][k], THAI, l + " " + k + ": no Thai: " + X[l][k]);
    }
  }
  for (const k of keys) assert.match(X.th[k], THAI, "th " + k + " is Thai: " + X.th[k]);
  for (const k of keys) assert.match(X.zh[k], CJK, "zh " + k + " is Chinese: " + X.zh[k]);
  assert.equal(X.th["hub.h"], "วันนี้อยากรู้เรื่องไหน?");
  assert.equal(X.th["sci.h"], "ดูตามศาสตร์");
  for (const t of ORDER) for (const s of ["", ".s"]) assert.ok(X.th["topic." + t + s], "topic." + t + s);
  for (const t of UX().TOPICS) for (const r of t.recs) for (const s of ["", ".why"]) assert.ok(X.th[r.key + s], r.key + s);
});

test("T4 no price, currency, ticker, coin, gold, buy-sell or market-direction words in any language", () => {
  const X = UX().TEXT;
  const BAD = /฿|บาท|ราคา|หุ้น|คริปโต|บิตคอยน์|ทองคำ|ซื้อ|ขาย|ขึ้นลง|ตลาดหุ้น|\$|price|bitcoin|crypto|\bstocks?\b|\bgold\b|\bbuy\b|\bsell\b|bull|bear|baht|元|价格|股票|比特币|黄金|买入|卖出|涨|跌/i;
  for (const l of ["th", "en", "zh"]) for (const [k, v] of Object.entries(X[l])) assert.doesNotMatch(v, BAD, l + " " + k + ": " + v);
});

test("T5 bottom bar: 5 slots home, read, today, history, account; existing pages; labels in 3 languages", () => {
  const ux = UX();
  assert.deepEqual(Array.from(ux.BAR, b => b.id), ["home", "read", "today", "history", "account"]);
  for (const b of ux.BAR) {
    assert.ok(fs.existsSync(path.join(ROOT, page(b.href))), b.id + ": " + b.href);
    for (const l of ["th", "en", "zh"]) assert.ok(ux.TEXT[l]["bar." + b.id], l + " bar." + b.id);
    assert.ok(typeof b.icon === "string" && b.icon, b.id + ": icon");
  }
  assert.equal(ux.TEXT.th["bar.home"], "หน้าแรก");
  assert.equal(ux.TEXT.th["bar.read"], "ดูดวง");
  assert.equal(ux.TEXT.th["bar.today"], "วันนี้");
  assert.equal(ux.TEXT.th["bar.history"], "ประวัติ");
  assert.match(ux.TEXT.th["bar.account"], /บัญชี/);
});

test("T6 kiosk rule (no bottom bar): ?kiosk, ?booth, LENSIQ_SHARED_DEVICE, a xx-kiosk body class", () => {
  const k = UX().kiosk;
  assert.equal(typeof k, "function");
  assert.equal(k("", false, ""), false);
  assert.equal(k("?dev=1", false, "x"), false);
  assert.equal(k("?kiosk", false, ""), true);
  assert.equal(k("?dev=1&kiosk=1", false, ""), true);
  assert.equal(k("?booth", false, ""), true);
  assert.equal(k("?kioskx", false, ""), false);
  assert.equal(k("", true, ""), true);
  assert.equal(k("", false, "page th-kiosk"), true);
});

test("T7 inert when off; no error on a page it does not handle when on", () => {
  const off = load({ search: "", readyState: "complete" });
  assert.equal(off.win.LQUX.on(), false);
  assert.equal(off.added.length, 0, "off: nothing added");
  const on = load({ search: "?dev=1", readyState: "complete" });
  assert.equal(on.win.LQUX.on(), true);
});
