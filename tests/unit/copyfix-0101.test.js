"use strict";
// tests/unit/copyfix-0101.test.js — FIXED TEST SET, lane copyfix (owner entry 240, 1 Jan 2027: the customer copy findings H1-H4, H9-H11 and the
// five-package names of ~/Desktop/LENSIQ-review/qa/launch/customer-copy-qa.md). Written and locked (evals-locks/copyfix-0101.sha256) BEFORE the
// product change. Fake values only: a synthetic PromptPay ID built at run time, small prices, a letters PIN. No network, no real price.
// The pay page is run in a vm with a small fake DOM; the switches (pay, slip, paid) are injected here, every shipped switch stays off.
//   H1  the pay page checks which unlock methods are on BEFORE it shows the amount / QR; none = no amount, no QR; only the methods that are on
//   H2  the real unlock length for the context (booth: until handoff / idle reset; personal: the configured hours), before payment and after
//   H3  the booth home QR: labelled as the home page, says the paid access stays on the booth device; the payment QR has its own caption
//   H4  ZH says "选择付款凭证图片" / "已在本机读取", never "上传" as an action
//   H9  help.html / terms.html "all free / free full readings" sentences follow the launch state (legal.js), off = the shipped text
//   H10 compat / report buy button: the same price + availability check as the pay page; unpriced = no active button, the item is kept
//   H11 from compat / report only the matching package (couple / bundle-3); the right return text; a direct single-topic purchase does not
//       promise a page it does not have
//   N   five-package names: one shared localized table (lensiq-rates.js) read by pay.js, lensiq-pay.js and fortune-paid.js; scope separate
//   S   isolation: nav.js, lensiq-config.js, lensiq-pay-unlock.js, privacy.html byte-identical to main; the small-file caps still hold
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const crypto = require("node:crypto");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const sha = f => crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, f))).digest("hex");
const SYNTH = (() => { const b = "12345" + "67890" + "12"; let s = 0; for (let i = 0; i < 12; i++) s += +b[i] * (13 - i); return b + ((11 - (s % 11)) % 10); })();
const PIN = ["pin", "copy", "fix"].join("-");
const PRICES = { full: 20, "single-topic": 10, "bundle-3": 40, couple: 50, tourist: 60, year: null, plus: null };
const KEYS = { full: "full-system", "single-topic": "single-topic", "bundle-3": "bundle-3", couple: "couple", tourist: "tourist" };
const NAMEKEY = { full: "planFull", "single-topic": "planSingle", "bundle-3": "planBundle3", couple: "planCouple", tourist: "planTourist" };
const LANGS = ["th", "en", "zh"];
const SLIP = { th: /สลิป/, en: /slip/i, zh: /凭证/ }, STAFF = { th: /พนักงาน/, en: /staff/i, zh: /工作人员/ };

/* ---------------- a small fake DOM, enough for pay.js and the gate offer ---------------- */
class El {
  constructor(tag) {
    this.tagName = String(tag).toUpperCase(); this.children = []; this.attrs = {}; this.className = ""; this._t = "";
    this.hidden = false; this.ls = {}; this.id = ""; this.parentNode = null;
  }
  get textContent() { return this._t + this.children.map(c => c.textContent).join(""); }
  set textContent(v) { this._t = String(v); this.children = []; }
  appendChild(c) { c.parentNode = this; this.children.push(c); return c; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  addEventListener(t, f) { (this.ls[t] = this.ls[t] || []).push(f); }
  click() { for (const f of this.ls.click || []) f({ preventDefault() {} }); }
  focus() {}
  all(p, out = []) { for (const c of this.children) { if (p(c)) out.push(c); c.all(p, out); } return out; }
}
const byAttr = (root, k, v) => root.all(e => (v === undefined ? k in e.attrs : e.attrs[k] === v));
const one = (root, k, v) => byAttr(root, k, v)[0] || null;
const mem = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); } }; };

/** run pay.js in a vm: opts {search, prices, id, pin, slip, hours, idleMs, store (preset localStorage entries), click: plan to tap} */
function page(o = {}) {
  const ls = mem(), ss = mem(), listeners = {};
  for (const [k, v] of Object.entries(o.store || {})) ls.setItem(k, typeof v === "string" ? v : JSON.stringify(v));
  const payRoot = new El("main"); payRoot.id = "payRoot";
  const html = new El("html"); html.lang = "th";
  const head = { appendChild(s) { if (/qrcode|promptpay/.test(s.attrs.src || "") && s.onload) s.onload(); } };
  const doc = { documentElement: html, body: { className: "" }, head, referrer: "", createElement: t => new El(t), addEventListener() {},
    getElementById: id => (id === "payRoot" ? payRoot : payRoot.all(e => e.id === id)[0] || null) };
  const ctx = { console, URLSearchParams, Date, Math, JSON, Object, Array, Number, String, Promise, Uint8Array, Map, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0 };
  ctx.window = ctx; ctx.self = ctx; vm.createContext(ctx);
  const run = f => vm.runInContext(read(f), ctx, { filename: f });
  run("lensiq-promptpay.js"); run("lensiq-rates.js"); ctx.LQPromptPay.draw = () => {};
  ctx.LENSIQ_PAY_ON = o.on !== false;
  ctx.LENSIQ_PROMPTPAY_ID = o.id === false ? "PROMPTPAY_ID_PLACEHOLDER" : SYNTH;
  ctx.LENSIQ_PRICES = o.prices || PRICES;
  ctx.LENSIQ_STAFF_PIN = o.pin === false ? "STAFF_PIN_PLACEHOLDER" : PIN;
  ctx.LENSIQ_PAY_UNLOCK_HOURS = o.hours || 24;
  ctx.LENSIQ_PAY_SLIP_UNLOCK = o.slip !== false;
  if (o.idleMs) ctx.LENSIQ_BOOTH_IDLE_MS = o.idleMs;
  run("lensiq-pay-unlock.js"); run("lensiq-pay.js"); // loaded before the document exists: no booth timers in the vm
  Object.assign(ctx, { document: doc, localStorage: ls, sessionStorage: ss, location: { search: o.search || "?lang=th", pathname: "/pay/index.html" },
    history: { length: 1, replaceState() {}, back() {} }, close() {}, addEventListener: (t, f) => { (listeners[t] = listeners[t] || []).push(f); } });
  run("pay.js");
  const api = { ctx, root: payRoot, ls, html,
    $: (k, v) => one(payRoot, "data-pay", k) || null, all: k => byAttr(payRoot, "data-pay", k),
    plans: () => byAttr(payRoot, "data-pay-plan").map(b => b.attrs["data-pay-plan"]),
    text: () => payRoot.textContent,
    tap(k) { const b = byAttr(payRoot, "data-pay-plan").find(x => x.attrs["data-pay-plan"] === k); b.click(); },
    lang(l) { ctx.location.search = ctx.location.search.replace(/lang=\w+/, "lang=" + l); for (const f of listeners["lq-lang"] || []) f(); } };
  return api;
}
const T = l => require(path.join(ROOT, "lensiq-pay.js")).TEXT[l];
const search = (lang, extra) => "?lang=" + lang + (extra ? "&" + extra : "");
const unlockedEntry = (k, hours = 24, m = "staff") => ({ [k]: { m, at: Date.now(), exp: Date.now() + hours * 3600 * 1000 } });

/* ---------------- H1 ---------------- */
test("H1 no unlock method: no amount, no QR, the no-path note; the intro names no method", () => {
  for (const l of LANGS) {
    const p = page({ search: search(l, "plan=full"), slip: false, pin: false });
    assert.equal(p.$("amount"), null, l + ": no amount"); assert.equal(p.ctx.document.getElementById("payQr"), null, l + ": no QR");
    assert.equal(p.$("qr-cap"), null, l + ": no QR caption"); assert.ok(p.$("no-path"), l + ": says so");
    assert.equal(p.$("intro").textContent, T(l).introNone, l);
    assert.ok(!SLIP[l].test(p.$("intro").textContent) && !STAFF[l].test(p.$("intro").textContent), l + ": intro names no method");
    assert.ok(!p.text().includes(T(l).scanHint), l + ": no scan instruction");
  }
});

test("H1 only the methods that are on are advertised, before and after the QR", () => {
  for (const l of LANGS) {
    const slip = page({ search: search(l, "plan=full"), slip: true, pin: false }), staff = page({ search: search(l, "plan=full"), slip: false }), both = page({ search: search(l, "plan=full") });
    assert.ok(slip.$("amount") && staff.$("amount") && both.$("amount"), l + ": amount shown when a method works");
    assert.equal(slip.$("intro").textContent, T(l).introSlip); assert.equal(staff.$("intro").textContent, T(l).introStaff); assert.equal(both.$("intro").textContent, T(l).introBoth);
    assert.ok(SLIP[l].test(slip.$("intro").textContent) && !STAFF[l].test(slip.$("intro").textContent), l + ": slip only");
    assert.ok(STAFF[l].test(staff.$("intro").textContent) && !SLIP[l].test(staff.$("intro").textContent), l + ": staff only");
    assert.ok(SLIP[l].test(both.$("intro").textContent) && STAFF[l].test(both.$("intro").textContent), l + ": both");
    assert.equal(byAttr(slip.root, "data-pay", "staff-open").length, 0, l + ": no staff button when staff cannot confirm");
    assert.equal(staff.root.all(e => e.id === "paySlip").length, 0, l + ": no slip input when slips are off");
    assert.equal(slip.$("no-path"), null, l + ": a method works, no warning");
  }
  for (const k of ["introBoth", "introSlip", "introStaff", "introNone", "intro"]) for (const l of LANGS) assert.ok(T(l)[k].length > 8, l + " " + k);
});

/* ---------------- H2 ---------------- */
test("H2 personal device: the configured hours before payment and after unlock", () => {
  const WORD = { th: /ชั่วโมง/, en: /hours/, zh: /小时/ };
  for (const l of LANGS) for (const h of [6, 48]) {
    const before = page({ search: search(l, "plan=full"), hours: h });
    const d = before.$("duration").textContent;
    assert.equal(d, T(l).durPersonal.replace("{h}", String(h)), l + " " + h); assert.match(d, WORD[l]); assert.ok(d.includes(String(h)));
    assert.ok(!/\{/.test(d), "no placeholder left");
    const after = page({ search: search(l, "plan=full"), hours: h, store: { "lq-pay-unlock": unlockedEntry("full", h) } });
    assert.equal(after.$("duration").textContent, d, l + ": shown after unlock too");
    assert.ok(after.$("unlocked"), l + ": unlocked"); assert.ok(!/\{/.test(after.$("unlocked").textContent));
  }
});

test("H2 booth: until handoff or idle reset, not a 24 h end time; unused selections named", () => {
  const WORD = { th: [/ส่งต่อ.*คนถัดไป/, /ยังไม่ได้ใช้/], en: [/next person/, /not used yet/], zh: [/下一位/, /尚未使用/] };
  for (const l of LANGS) for (const ms of [0, 90000]) {
    const o = { search: search(l, "plan=full&booth"), idleMs: ms || undefined }, secs = String((ms || 60000) / 1000);
    const before = page(o), d = before.$("duration").textContent;
    assert.equal(d, T(l).durBooth.replace("{s}", secs), l); for (const re of WORD[l]) assert.match(d, re);
    assert.ok(d.includes(secs) && !d.includes("24"), l + ": the idle seconds, not 24 h");
    const after = page(Object.assign({ store: { "lq-pay-unlock": unlockedEntry("full") } }, o));
    assert.equal(after.$("unlocked").textContent, T(l).unlockedBooth.replace("{s}", secs), l + ": success says when it ends");
    assert.ok(!/:\d\d/.test(after.$("unlocked").textContent), l + ": no end time on the clock");
    assert.equal(after.$("duration").textContent, d);
  }
});

/* ---------------- H3 ---------------- */
test("H3 home QR: the home page, paid access stays on the booth; the payment QR has its own caption", () => {
  const B = require(path.join(ROOT, "pay-booth.js")).TEXT, HAN = /[\u4e00-\u9fff]/, THAI = /[\u0e00-\u0e7f]/;
  const HOME = { th: /หน้าแรก/, en: /home page/i, zh: /首页/ }, KEEP = { th: /ตู้นี้/, en: /booth device/i, zh: /本摊位设备/ }, PAYCAP = { th: /ชำระเงิน/, en: /payment/i, zh: /付款/ };
  for (const l of LANGS) {
    assert.match(B[l].h_cap, HOME[l], l + ": labelled as the home page"); assert.match(B[l].h_keep, KEEP[l], l + ": access stays on the booth device");
    assert.match(T(l).qrCap, PAYCAP[l], l + ": the payment QR says payment"); assert.notEqual(T(l).qrCap, B[l].h_cap);
    assert.ok(!PAYCAP[l].test(B[l].h_cap), l + ": the home caption is not a payment caption");
  }
  assert.ok(!/回家继续查看/.test(JSON.stringify(B.zh)), "the old ZH line is gone"); assert.ok(HAN.test(B.zh.h_keep) && THAI.test(B.th.h_keep) && !THAI.test(B.en.h_keep + B.zh.h_keep));
  assert.match(read("pay-booth.js"), /"home-keep"/, "the panel draws the keep line under the home QR");
  const p = page({ search: search("th", "plan=full") }); assert.equal(p.$("qr-cap").textContent, T("th").qrCap, "pay.js draws the payment caption under the QR");
});

/* ---------------- H4 ---------------- */
test("H4 ZH: choose the receipt image / read on this device, no 上传 as an action", () => {
  const Z = T("zh");
  for (const k of ["intro", "introBoth", "introSlip", "slipTitle", "slipHint", "slipBad", "slipUsed", "slipDone", "noPath"]) assert.ok(!/上传/.test(Z[k]), k);
  assert.match(Z.slipTitle, /选择付款凭证图片/); assert.match(Z.introSlip, /选择付款凭证图片/); assert.match(Z.introBoth, /选择付款凭证图片/);
  assert.match(Z.slipDone, /已在本机读取/); assert.match(Z.localOnly, /已在本机读取/); assert.match(Z.slipUsed, /选择/);
  assert.match(Z.slipHint, /选择/); assert.match(Z.slipBad, /选择/);
  const p = page({ search: search("zh", "plan=full") });
  assert.ok(!/上传/.test(p.text().replace(Z.localOnly, "")), "the ZH page: no upload wording outside the local-only line");
  assert.match(p.text(), /选择付款凭证图片/);
  const done = page({ search: search("zh", "plan=full"), store: { "lq-pay-unlock": unlockedEntry("full", 24, "slip") } });
  assert.match(done.$("slip-done").textContent, /已在本机读取/);
});

/* ---------------- H9 ---------------- */
const OLD = [
  "ดูดวงและเครื่องมือทั่วไปใช้ฟรี และอ่านคำทำนายฉบับเต็มได้โดยไม่ต้องเข้าสู่ระบบ",
  "Fortune and the general tools are free, and you can read the full fortune reading without signing in.",
  "算命和通用工具免费，无需登录即可阅读完整的算命解读。",
  "บริการทั้งหมดใช้ได้ฟรี ยังไม่มีการขายแพ็กเกจ ราคาและโควตาใด ๆ ที่ปรากฏเป็นฉบับร่างเพื่อการวางแผน ไม่ใช่คำเสนอขาย",
  "everything is free to use and no plan is on sale. Any price or quota shown is a draft for planning, not an offer.",
  "所有功能均可免费使用，尚未销售任何套餐。显示的价格或配额均为规划草案，并非要约。"];
function legal(flags, texts) {
  const nodes = texts.map(t => ({ tagName: "P", childNodes: [{ nodeType: 3, nodeValue: "  " + t + " tail" }], get textContent() { return this.childNodes.map(c => c.nodeValue).join(""); } }));
  const doc = { readyState: "complete", documentElement: { lang: "th" }, getElementById: () => null, addEventListener() {},
    querySelectorAll: s => (/(^|[ ,])p\b|note/.test(s) ? nodes : []) };
  const ctx = Object.assign({ document: doc, location: { hash: "" }, addEventListener() {} }, flags); ctx.window = ctx; vm.createContext(ctx);
  vm.runInContext(read("legal.js"), ctx, { filename: "legal.js" });
  return nodes.map(n => n.childNodes[0].nodeValue);
}
test("H9 the free-claim sentences follow the launch state", () => {
  const pages = read("help.html") + read("terms.html");
  for (const s of OLD) assert.ok(pages.includes(s), "still in the shipped pages: " + s.slice(0, 30));
  for (const s of OLD.slice(0, 3)) assert.equal(read("help.html").split(s).length - 1, 1, "help once: " + s.slice(0, 20));
  const off = legal({}, OLD); OLD.forEach((s, i) => assert.equal(off[i], "  " + s + " tail", "switch off: untouched " + i));
  for (const f of [{ LENSIQ_FORTUNE_PAID: false }, { LENSIQ_FORTUNE_PAID: "true" }, { LENSIQ_FORTUNE_PAID: true, LENSIQ_BETA: true }]) {
    const x = legal(f, OLD); OLD.forEach((s, i) => assert.equal(x[i], "  " + s + " tail", JSON.stringify(f) + " " + i));
  }
  const on = legal({ LENSIQ_FORTUNE_PAID: true }, OLD);
  OLD.forEach((s, i) => { assert.ok(!on[i].includes(s), "replaced " + i); assert.ok(on[i].endsWith(" tail") && on[i].startsWith("  "), "the rest of the node kept " + i); });
  const WORDS = [/แพ็กเกจ/, /paid/i, /付费/, /แพ็กเกจ/, /paid/i, /付费/];
  on.forEach((t, i) => { assert.match(t, WORDS[i], "says the depth is paid " + i); assert.ok(!/ฟรีทั้งหมด|everything is free|所有功能均可免费/.test(t), "no all-free claim " + i); });
  on.slice(0, 3).forEach((t, i) => assert.match(t, [/ภาพรวม/, /overview/i, /总览/][i], "the free part is the overview"));
  const again = legal({ LENSIQ_FORTUNE_PAID: true }, on.map(t => t.slice(2, -5))); again.forEach((t, i) => assert.equal(t, on[i], "idempotent " + i));
});

/* ---------------- H10 ---------------- */
function offer(plan, lang, prices, extra) {
  const G = require(path.join(ROOT, "lensiq-gate-pack.js")), R = require(path.join(ROOT, "lensiq-rates.js"));
  const w = Object.assign({ LENSIQ_FORTUNE_PAID: true, LENSIQ_PAY_ON: true, LQPrices: R, LENSIQ_OWNER_VALUES: { prices }, location: { pathname: "/compat.html", search: "" } }, extra || {});
  return { box: G.offer({ createElement: t => new El(t) }, w, plan, lang), G, R, w };
}
test("H10 the buy button needs the same price and availability as the pay page", () => {
  const OWN = { "single-topic": 1, "full-system": 2, "bundle-3": 3, couple: 4, tourist: 5 };
  for (const missing of [null, "couple", "bundle-3"]) for (const l of LANGS) {
    const prices = Object.assign({}, OWN); if (missing) delete prices[missing];
    const R = require(path.join(ROOT, "lensiq-rates.js")), forPay = R.forPay({ LENSIQ_OWNER_VALUES: { prices } });
    const pp = page({ search: search(l), prices: forPay });
    for (const plan of ["couple", "bundle-3"]) {
      const { box } = offer(plan, l, prices), btn = byAttr(box, "data-lq-buy");
      assert.equal(btn.length === 1, pp.plans().includes(plan), l + " " + plan + " (missing " + missing + "): gate button iff the pay page lists it");
      if (!btn.length) {
        const note = one(box, "data-lq-gate-note");
        assert.equal(note.textContent, require(path.join(ROOT, "lensiq-gate-pack.js")).TEXT[l].notForSale, "unavailable status");
        assert.ok(!note.hidden, "status visible"); assert.ok(box.all(e => e.tagName === "BUTTON").length === 0, "no active purchase button");
        assert.ok(box.children[0].textContent.length > 3, "the requested item name is kept");
        assert.equal(box.attrs["data-lq-gate"], plan);
      } else assert.ok(btn[0].textContent.includes(R.label(plan, l, { LENSIQ_OWNER_VALUES: { prices } })), "the button carries the price");
    }
  }
});

/* ---------------- H11 ---------------- */
test("H11 from compat / report only the matching package is offered", () => {
  const cases = [["compat", "", ["couple"]], ["compat", "plan=single-topic", ["couple"]], ["compat", "plan=couple", ["couple"]], ["compat", "plan=full", ["couple"]],
    ["report", "plan=bundle-3", ["bundle-3"]], ["report", "plan=couple", ["couple"]], ["report", "", ["bundle-3", "couple"]], ["report", "plan=single-topic", ["bundle-3", "couple"]]];
  for (const [from, plan, want] of cases) for (const l of LANGS) {
    const p = page({ search: search(l, "from=" + from + (plan ? "&" + plan : "")) });
    assert.deepEqual(p.plans(), want, from + " " + plan + " " + l);
    const asked = /plan=(\S+)/.exec(plan);
    const sel = byAttr(p.root, "data-pay-plan").filter(b => b.attrs["aria-pressed"] === "true").map(b => b.attrs["data-pay-plan"]);
    assert.deepEqual(sel, asked && want.includes(asked[1]) ? [asked[1]] : [], from + " " + plan + ": the requested plan is kept when it matches, else none chosen");
  }
  const reading = page({ search: search("th", "from=zodiac") }); assert.deepEqual(reading.plans(), ["full", "single-topic", "bundle-3", "couple"], "a reading page: unchanged");
  const direct = page({ search: search("th") }); assert.deepEqual(direct.plans(), ["full", "single-topic", "bundle-3", "couple"], "direct: unchanged");
});

test("H11 an unpriced requested package is explained by name, nothing unrelated is offered", () => {
  const R = require(path.join(ROOT, "lensiq-rates.js"));
  for (const l of LANGS) {
    const p = page({ search: search(l, "from=compat&plan=couple"), prices: Object.assign({}, PRICES, { couple: null }) });
    assert.deepEqual(p.plans(), [], l + ": no unrelated package"); const n = p.$("plan-unavailable");
    assert.ok(n, l + ": explanation"); assert.ok(n.textContent.includes(R.NAMES[l].couple), l + ": names the requested item");
    assert.equal(n.textContent, T(l).planUnavailable.replace("{name}", R.NAMES[l].couple)); assert.equal(p.$("amount"), null);
    const r = page({ search: search(l, "from=zodiac&plan=bundle-3"), prices: Object.assign({}, PRICES, { "bundle-3": null }) });
    assert.ok(r.$("plan-unavailable") && r.$("plan-unavailable").textContent.includes(R.NAMES[l]["bundle-3"]), l + ": on a reading page too");
    assert.deepEqual(r.plans(), ["full", "single-topic", "couple"], l + ": the others stay");
  }
  assert.equal(page({ search: search("th", "plan=group") }).$("plan-unavailable"), null, "an old group link: the choose screen, as before");
  assert.equal(page({ search: search("th", "from=zodiac&plan=year") }).$("plan-unavailable"), null, "year is not a launch package");
});

test("H11 success text: the right return page; no pick hint for compat / report; a direct purchase promises no page", () => {
  const U = store => ({ "lq-pay-unlock": store });
  for (const l of LANGS) {
    const c = page({ search: search(l, "from=compat&plan=couple"), store: U(unlockedEntry("couple")) });
    assert.equal(c.$("return-note").textContent, T(l).backCompat); assert.equal(c.$("pick-hint"), null);
    const r = page({ search: search(l, "from=report&plan=bundle-3"), store: U(unlockedEntry("bundle-3")) });
    assert.equal(r.$("return-note").textContent, T(l).backReport); assert.equal(r.$("pick-hint"), null); assert.equal(r.ls.getItem("lq-pay-picks"), null, "nothing assigned to the report page");
    const rc = page({ search: search(l, "from=report&plan=couple"), store: U(unlockedEntry("couple")) });
    assert.equal(rc.$("return-note").textContent, T(l).backReport);
    const d = page({ search: search(l, "plan=single-topic"), store: U(unlockedEntry("single-topic")) });
    assert.equal(d.$("pick-hint").textContent, T(l).pickDirect.replace("{n}", "1")); assert.equal(d.ls.getItem("lq-pay-picks"), null, "direct: nothing assigned");
    assert.equal(d.$("return-note"), null);
    const z = page({ search: search(l, "from=zodiac&plan=single-topic"), store: U(unlockedEntry("single-topic")) });
    assert.equal(z.$("pick-hint").textContent, T(l).pickOne); assert.match(z.ls.getItem("lq-pay-picks"), /zodiac/, "assigned to the page it was bought on");
    const b = page({ search: search(l, "plan=bundle-3"), store: U(unlockedEntry("bundle-3")) });
    assert.equal(b.$("pick-hint").textContent, T(l).pickHint.replace("{n}", "3"));
  }
  const two = page({ search: search("en", "plan=bundle-3"), store: { "lq-pay-unlock": unlockedEntry("bundle-3"), "lq-pay-picks": JSON.stringify({}) } });
  assert.ok(two.$("pick-hint"));
  const KS = ["backCompat", "backReport", "pickDirect", "planUnavailable", "qrCap", "durPersonal", "durBooth", "unlockedBooth"];
  for (const l of LANGS) for (const k of KS) assert.ok(T(l)[k].length > 8, l + " " + k);
});

/* ---------------- N ---------------- */
test("N one shared localized name table; EN never says every group; the scope is its own line", () => {
  const R = require(path.join(ROOT, "lensiq-rates.js")), P = require(path.join(ROOT, "lensiq-pay.js")), F = require(path.join(ROOT, "fortune-paid.js"));
  for (const l of LANGS) for (const [k, t] of Object.entries(KEYS)) {
    assert.ok(R.NAMES[l][t].length > 2, l + " " + t); assert.equal(P.TEXT[l][NAMEKEY[k]], R.NAMES[l][t], l + " lensiq-pay.js " + k); assert.equal(P.planName(k, l), R.NAMES[l][t]);
    assert.ok(R.SCOPE[l][t].length > 8, l + " scope " + t); assert.ok(!R.NAMES[l][t].includes(R.SCOPE[l][t]) && R.NAMES[l][t] !== R.SCOPE[l][t], "scope is a separate line");
  }
  assert.ok(!/every group/i.test(JSON.stringify([R.NAMES.en, R.SCOPE.en, P.TEXT.en])), "EN: no 'every group' in the names, scope or pay texts");
  const f = read("fortune-paid.js"); assert.ok(!/every group/i.test(f.slice(f.indexOf("en: {"), f.indexOf("zh: {", f.indexOf("en: {")))), "fortune-paid.js EN: no 'every group'");
  // pay.js reads the table at draw time: change it, the card follows
  const pg = page({ search: search("en") });
  for (const [k, t] of Object.entries(KEYS)) if (pg.plans().includes(k)) assert.equal(one(pg.root, "data-pay-plan", k).children[0].textContent, R.NAMES.en[t], "pay.js card " + k);
  pg.ctx.LQPrices.NAMES.en["bundle-3"] = "ZZ bundle"; pg.lang("en");
  assert.equal(one(pg.root, "data-pay-plan", "bundle-3").children[0].textContent, "ZZ bundle", "pay.js reads the shared table");
  assert.equal(one(pg.root, "data-pay-plan", "bundle-3").children[1].textContent.length > 0, true);
  // fortune-paid.js: the full offer and the ladder use the same names
  globalThis.LENSIQ_FORTUNE_PAID = true; globalThis.LENSIQ_OWNER_VALUES = { prices: { "single-topic": 1, "full-system": 2 } };
  const keep = { full: R.NAMES.en["full-system"], single: R.NAMES.en["single-topic"] };
  try {
    const sp = l => ({ lang: l, monthly: null, groups: [{ id: "a", title: "A", free: ["x"], paid: ["y"], offerSafe: true }, { id: "b", title: "B", free: ["x"], paid: ["y"], offerSafe: true }] });
    const one1 = l => ({ lang: l, monthly: null, groups: [sp(l).groups[0]] });
    for (const l of LANGS) {
      assert.equal(F.offers(sp(l), l).find(o => o.plan === "full").label, R.NAMES[l]["full-system"], l + ": full offer name");
      assert.equal(F.ladder(l).find(o => o.plan === "full").label, R.NAMES[l]["full-system"], l + ": ladder name");
      const s = F.offers(one1(l), l).find(o => o.plan === "single-topic");
      assert.ok(s.label.startsWith(R.NAMES[l]["single-topic"]) && s.label.includes("A"), l + ": single-topic = product name + the topic: " + s.label);
    }
    R.NAMES.en["full-system"] = "ZZ full"; assert.equal(F.offers(sp("en"), "en").find(o => o.plan === "full").label, "ZZ full", "fortune-paid.js reads the shared table");
  } finally { R.NAMES.en["full-system"] = keep.full; R.NAMES.en["single-topic"] = keep.single; delete globalThis.LENSIQ_FORTUNE_PAID; delete globalThis.LENSIQ_OWNER_VALUES; }
});

/* ---------------- S ---------------- */
test("S isolation and size caps", () => {
  assert.equal(sha("nav.js"), "a845a62e0b65b9957e5bdcfba15b8303a39072ab9e372c1dc0254c347e6fd3f0", "nav.js bytes as on main");
  assert.equal(sha("lensiq-config.js"), "771ec374a7393da5ce4479d7ee3f6c3d4a0ec423caa9cca2e6278ff1de77b626", "lensiq-config.js (shared) unchanged");
  assert.equal(sha("lensiq-pay-unlock.js"), "358136b936174fda00726ef07ec0ba84f7ed83cc4236c2570839cc980dcf6866", "lensiq-pay-unlock.js (reading pages) unchanged");
  assert.equal(sha("privacy.html"), "ea960132a7f24515f941ef91c3dbc8858779daae916a5ad33300d9516093bca1", "privacy.html (near its S1 limit) unchanged");
  assert.ok(Buffer.byteLength(read("lensiq-gate-pack.js")) < 12000, "the gate stays a small file");
  for (const f of ["pay.js", "lensiq-pay.js", "pay-booth.js", "lensiq-gate-pack.js", "lensiq-rates.js", "legal.js", "fortune-paid.js"])
    read(f).split("\n").forEach((ln, i) => { if (ln.length > 400) assert.fail(f + ":" + (i + 1) + " is " + ln.length + " chars"); });
  for (const f of ["pay.js", "lensiq-pay.js", "pay-booth.js", "lensiq-gate-pack.js", "lensiq-rates.js", "legal.js"]) assert.ok(!/\b0[689]\d{8}\b/.test(read(f)), f + ": no phone-shaped number");
  assert.match(read("lensiq-config.js"), /^window\.LENSIQ_FORTUNE_PAID = window\.LENSIQ_FORTUNE_PAID === true;$/m, "the paid switch ships off");
  assert.match(read("lensiq-pay-config.js"), /^W\.LENSIQ_PAY_ON = W\.LENSIQ_PAY_ON === true;$/m, "the pay switch ships off");
});
