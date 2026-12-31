// RE-LOCK relock93 (2026-12-31, lane S integ-train-seo2-1231, OWNER-APPROVED Tum 31 Dec, PARKED 246): value-only re-pin: nav.js sha256 a845a62e... -> 2cc756db... (22 blog pages added to nav.js VISIBILITY, owner-approved 31 Dec, PARKED 246 P1); no assertion changed.
//   ~/LENSIQ-field/evals/booth-lang-1229/relock93/REASON.txt
"use strict";
// tests/unit/booth-lang-1229.test.js — FIXED TEST SET, phase booth-lang-1229 (bug B1 of golive/30, PARKED 229 option a). Written and locked
// BEFORE booth-lang.js. In kiosk / booth mode the nav (and its TH / EN / ZH switch) is hidden and the pay page has none; the only way to a
// language button was "ออกจากโหมดบูธ", which ends the customer's paid unlock. A small booth-only switcher (booth-lang.js) changes the language
// WITHOUT touching the unlock, the plan or the QR. Fakes only: no browser, no network, no real price / ID / PIN.
//   L1 text: TH / EN / ZH strings for the label and the three buttons, in all three languages
//   L2 reading page (LQI18N): the switch calls setLang, never clearSharedTick / endCustomer, the paid unlock and its store stay
//   L3 pay page (no LQI18N): language stored, ?lang= follows, plan / from / booth stay in the address, the page is told ("lq-lang")
//   L4 shown only in kiosk mode or on the pay page, only at a booth; nothing is drawn otherwise; no nav / exit button is drawn
//   L5 loader in lensiq-pay-unlock.js: only at a booth with the pay switch on (OFF = nothing loaded); the exit button still ends the unlock
//   L6 files: no network / storage-clear code in booth-lang.js, size and line caps, nav.js bytes, shared scripts not grown, switches OFF
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const crypto = require("node:crypto");
const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const U = require("../../lensiq-pay-unlock.js");
const B = require("../../booth-lang.js");
const KEY = "lq-pay-unlock";

function memStore() {
  const m = new Map();
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); }, _m: m };
}
class El {
  constructor(tag) { this.tag = tag; this.attrs = {}; this.children = []; this.style = {}; this.L = {}; this.className = ""; this.textContent = ""; this.hidden = false; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  appendChild(c) { this.children.push(c); return c; }
  addEventListener(ev, fn) { (this.L[ev] = this.L[ev] || []).push(fn); }
  click() { (this.L.click || []).forEach(f => f({ type: "click", isTrusted: true })); }
}
/** a page world: fake document with a body, optional #payRoot, listeners on window, URL history */
function page(o) {
  o = o || {};
  const body = new El("body"); body.className = o.kiosk ? "fk-kiosk" : "";
  const Lw = {}, calls = [], st = memStore();
  if (o.unlock) st.setItem(KEY, JSON.stringify({ full: { m: "staff", at: 1, exp: 9e15 } }));
  const w = {
    location: { search: o.search == null ? "?booth" : o.search, pathname: o.path || "/iching.html" },
    localStorage: st, calls, LENSIQ_PAY_ON: true,
    history: { replaceState: (s, t, url) => { calls.push(["replaceState", url]); const i = url.indexOf("?"); w.location.search = i < 0 ? "" : url.slice(i); } },
    document: { body, head: new El("head"), documentElement: { lang: "th" }, referrer: "", getElementById: id => (id === "payRoot" && o.pay ? new El("main") : null),
      createElement: t => new El(t), addEventListener() {}, querySelector: () => null },
    addEventListener: (ev, fn) => { (Lw[ev] = Lw[ev] || []).push(fn); },
    dispatchEvent: e => { calls.push(["event", e.type, e.detail && e.detail.lang]); (Lw[e.type] || []).forEach(f => f(e)); return true; },
    CustomEvent: class { constructor(type, i) { this.type = type; this.detail = i && i.detail; } },
    FortuneAI: { n: 0, clearSharedTick() { this.n++; calls.push(["clearSharedTick"]); } },
    LQPayUnlock: U
  };
  w.window = w;
  if (o.i18n) w.LQI18N = { lang: "th", setLang(l) { calls.push(["setLang", l]); this.lang = l; w.document.documentElement.lang = l; w.dispatchEvent(new w.CustomEvent("lq-lang", { detail: { lang: l } })); return l; } };
  return { w, body, st, calls, fire: (ev, e) => (Lw[ev] || []).forEach(f => f(e || { type: ev })) };
}
const buttons = box => (box ? box.children.filter(c => c.tag === "button") : []);
const byLang = (box, l) => buttons(box).find(b => b.getAttribute("data-lang") === l);

test("L1 text: the label and TH / EN / ZH buttons exist in all three languages", () => {
  for (const l of ["th", "en", "zh"]) {
    const T = B.TEXT[l];
    assert.ok(T, l);
    for (const k of ["label", "th", "en", "zh"]) assert.ok(typeof T[k] === "string" && T[k].trim().length > 0, l + "." + k);
    assert.equal(new Set([T.th, T.en, T.zh]).size, 3, "three different button names in " + l);
  }
  assert.match(B.TEXT.th.th, /ไทย|TH/); assert.match(B.TEXT.en.en, /EN|English/); assert.match(B.TEXT.zh.zh, /中文|ZH/);
  assert.match(B.TEXT.th.label, /[ก-๙]/); assert.match(B.TEXT.zh.label, /[\u4e00-\u9fff]/); assert.match(B.TEXT.en.label, /[A-Za-z]/);
});

test("L2 reading page: the switch changes the language and keeps the paid unlock (no tick clear, no end)", () => {
  const p = page({ kiosk: true, i18n: true, unlock: true });
  const S = U.makeStore({ storage: p.st, now: () => 5, hours: 24, on: () => true });
  assert.equal(S.isUnlocked("full"), true);
  const h = B.start(p.w); assert.ok(h && h.box, "drawn");
  assert.equal(buttons(h.box).length, 3);
  assert.deepEqual(buttons(h.box).map(b => b.getAttribute("data-lang")), ["th", "en", "zh"]);
  assert.equal(byLang(h.box, "th").getAttribute("aria-pressed"), "true");
  for (const l of ["en", "zh", "th", "en"]) {
    byLang(h.box, l).click();
    assert.equal(p.w.LQI18N.lang, l);
    assert.equal(byLang(h.box, l).getAttribute("aria-pressed"), "true", "pressed follows " + l);
    assert.equal(S.isUnlocked("full"), true, "still unlocked after " + l);
  }
  assert.deepEqual(p.calls.filter(c => c[0] === "setLang").map(c => c[1]), ["en", "zh", "th", "en"]);
  assert.equal(p.calls.some(c => c[0] === "clearSharedTick"), false, "the tick-clear path is never called");
  assert.equal(p.w.FortuneAI.n, 0);
  assert.ok(p.st.getItem(KEY), "the unlock record is still there");
  assert.equal(p.calls.some(c => c[0] === "event" && c[1] === "lq-pay-cleared"), false);
});

test("L3 pay page: no LQI18N: language stored, the address keeps ?booth, plan and from, the pay page hears lq-lang", () => {
  const p = page({ pay: true, path: "/pay/index.html", search: "?booth&plan=full&from=iching&lang=th", unlock: true });
  const h = B.start(p.w); assert.ok(h && h.box, "drawn on the pay page without kiosk mode");
  byLang(h.box, "zh").click();
  assert.equal(p.st.getItem("lq-lang"), "zh");
  assert.match(p.w.location.search, /[?&]booth(&|$)/); assert.match(p.w.location.search, /[?&]plan=full(&|$)/); assert.match(p.w.location.search, /[?&]from=iching(&|$)/);
  assert.match(p.w.location.search, /[?&]lang=zh(&|$)/); assert.doesNotMatch(p.w.location.search, /lang=th/);
  assert.ok(p.calls.some(c => c[0] === "event" && c[1] === "lq-lang" && c[2] === "zh"));
  assert.equal(byLang(h.box, "zh").getAttribute("aria-pressed"), "true");
  byLang(h.box, "en").click();
  assert.match(p.w.location.search, /[?&]lang=en(&|$)/); assert.equal(p.st.getItem("lq-lang"), "en");
  assert.equal(p.calls.some(c => c[0] === "clearSharedTick"), false);
  assert.ok(p.st.getItem(KEY), "unlock untouched");
  // an address without ?lang= gets none added that would hide the stored choice: the stored choice is what the page reads
  const q = page({ pay: true, path: "/pay/index.html", search: "?booth&plan=single-topic" }); const hq = B.start(q.w); byLang(hq.box, "en").click();
  assert.equal(q.st.getItem("lq-lang"), "en"); assert.match(q.w.location.search, /plan=single-topic/); assert.match(q.w.location.search, /[?&]booth(&|$)/);
  // the QR / plan are not touched: nothing in the switcher reads or writes them
  assert.equal(q.calls.filter(c => c[0] === "replaceState").every(c => /booth/.test(c[1]) && /plan=single-topic/.test(c[1])), true);
});

test("L4 shown only in kiosk mode or on the pay page, only at a booth; no nav, no exit button", () => {
  assert.equal(B.shown(page({ kiosk: true }).w), true);
  assert.equal(B.shown(page({ pay: true, path: "/pay/index.html" }).w), true);
  assert.equal(B.shown(page({}).w), false, "a reading page with its nav showing has its own switch");
  const off = page({ kiosk: true, search: "" }); assert.equal(B.start(off.w), null, "no booth address: nothing drawn");
  assert.equal(off.body.children.length, 0);
  const noPay = page({ kiosk: true }); noPay.w.LQPayUnlock = undefined; assert.equal(B.start(noPay.w), null, "pay unlock script absent (switches off): nothing");
  const sw = page({ kiosk: true }); sw.w.LENSIQ_PAY_ON = false; assert.equal(B.start(sw.w), null, "pay switch off: nothing");
  // the nav appears (kiosk left): the group hides itself; back in kiosk it shows again
  const p = page({ kiosk: true, i18n: true }); const h = B.start(p.w);
  assert.equal(h.box.hidden, false); p.body.className = ""; h.refresh(); assert.equal(h.box.hidden, true);
  p.body.className = "fk-kiosk"; h.refresh(); assert.equal(h.box.hidden, false);
  // exactly the three buttons: nothing that navigates or exits
  const all = JSON.stringify(h.box.children.map(c => [c.tag, c.attrs, c.textContent]));
  assert.doesNotMatch(all, /href|exit|ออกจาก|nav|menu/i);
  assert.equal(h.box.getAttribute("role"), "group"); assert.ok(h.box.getAttribute("aria-label"));
  for (const b of buttons(h.box)) { assert.equal(b.getAttribute("type"), "button"); assert.ok(b.getAttribute("lang")); }
  assert.equal(B.start(p.w), h, "starting twice draws once");
  assert.equal(p.body.children.filter(c => c === h.box).length, 1);
});

/** lensiq-pay-unlock.js in a page world with a document that can add a script */
function unlockWorld(o) {
  const L = {}, added = [], st = memStore(), T = { t: 1_000_000_000_000 };
  const add = (ev, fn) => { (L[ev] = L[ev] || []).push(fn); };
  const win = {
    LENSIQ_PAY_ON: o.payOn !== false, LENSIQ_PAY_UNLOCK_HOURS: 24, localStorage: st, location: { search: o.search || "", pathname: o.path || "/iching.html" },
    document: { body: { className: "" }, head: { appendChild: s => { added.push(s); } }, createElement: () => ({}), addEventListener: add, visibilityState: "visible" },
    addEventListener: add, setInterval: () => 1, clearInterval() {}, setTimeout: () => 0, clearTimeout() {},
    Event: class { constructor(type) { this.type = type; } }, dispatchEvent: () => true, Date: { now: () => T.t }
  };
  win.FortuneAI = { n: 0, clearSharedTick() { this.n++; } };
  win.window = win; win.self = win;
  vm.runInContext(read("lensiq-pay-unlock.js"), vm.createContext(win));
  return { win, st, added, T, fire: (ev, trusted = true) => (L[ev] || []).forEach(f => f({ type: ev, isTrusted: trusted })) };
}

test("L5 loader: booth-lang.js is requested only at a booth with the pay switch on; the exit path still ends the unlock", () => {
  let w = unlockWorld({ search: "?booth" });
  assert.equal(w.added.length, 1); assert.equal(w.added[0].src, "booth-lang.js?v=1");
  w = unlockWorld({ search: "?booth&plan=full", path: "/pay/index.html" });
  assert.equal(w.added.length, 1); assert.equal(w.added[0].src, "../booth-lang.js?v=1");
  assert.equal(unlockWorld({ search: "?booth", payOn: false }).added.length, 0, "pay switch OFF: nothing loaded");
  assert.equal(unlockWorld({ search: "" }).added.length, 0, "a phone: nothing loaded");
  assert.equal(unlockWorld({}).added.length, 0);
  // "ออกจากโหมดบูธ" = trusted tap, then FortuneAI.clearSharedTick within 1.5 s: still ends the unlock (and the page's own function runs)
  w = unlockWorld({ search: "?booth" }); const S = U.makeStore({ storage: w.st, now: () => w.T.t, hours: 24, on: () => true });
  S.unlock("full", "staff"); assert.equal(w.win.LQPayUnlock.isUnlocked("full"), true);
  w.fire("pointerdown"); w.win.FortuneAI.clearSharedTick();
  assert.equal(w.st.getItem(KEY), null, "exit still ends the session"); assert.equal(w.win.FortuneAI.n, 1);
  // the source of the exit path is as before
  const k = read("fortune-kit.js");
  assert.match(k, /ex\.addEventListener\("click", function \(\) \{ set\(false\); \}\);/);
  assert.match(k, /function set\(v\) \{\s*tickOnly\(\);/);
  assert.match(read("fortune-kit.css"), /body\.fk-kiosk \.nav,/);
});

test("L6 files: caps, no network / clearing code, nav.js bytes, shared scripts not grown, switches OFF", () => {
  const src = read("booth-lang.js"), code = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
  assert.ok(Buffer.byteLength(src) <= 4200, "booth-lang.js " + Buffer.byteLength(src) + " B");
  for (const f of ["booth-lang.js", "lensiq-pay-unlock.js"]) for (const [i, ln] of read(f).split("\n").entries()) assert.ok(ln.length <= 200, f + ":" + (i + 1) + " " + ln.length);
  for (const re of [/clearSharedTick/, /endCustomer/, /lq-pay-unlock/, /lq-pay-used/, /removeItem/, /\bfetch\s*\(/, /XMLHttpRequest/, /sendBeacon/, /WebSocket/, /\beval\s*\(/, /new Function/, /innerHTML/, /\.reload\s*\(/, /location\.(assign|replace|href\s*=)/, /\.clear\s*\(/])
    assert.doesNotMatch(code, re, "booth-lang.js must not match " + re);
  assert.equal(crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, "nav.js"))).digest("hex"), "2cc756dbfd3d60d4d63833266a9fc64a869214710a0e48f9dabcfe195b1b1d5e");
  assert.ok(fs.statSync(path.join(ROOT, "lensiq-config.js")).size <= 11546, "lensiq-config.js must not grow");
  assert.ok(fs.statSync(path.join(ROOT, "fortune-kit.js")).size <= 28073, "fortune-kit.js must not grow");
  assert.ok(fs.statSync(path.join(ROOT, "lensiq-pay-unlock.js")).size <= 13824 + 420, "the loader line in lensiq-pay-unlock.js stays small");
  // only lensiq-pay-unlock.js names it; no page / shared script loads it directly
  for (const f of fs.readdirSync(ROOT).filter(x => /\.(html|js)$/.test(x) && x !== "booth-lang.js" && x !== "lensiq-pay-unlock.js")) assert.ok(!/booth-lang/.test(read(f)), f);
  assert.ok(!/booth-lang/.test(read("pay/index.html")));
  // the four customer switches still ship OFF
  assert.match(read("lensiq-pay-config.js"), /W\.LENSIQ_PAY_ON = W\.LENSIQ_PAY_ON === true;/);
  assert.match(read("lensiq-config.js"), /window\.LENSIQ_FORTUNE_PAID = window\.LENSIQ_FORTUNE_PAID === true;/);
  assert.match(read("lensiq-config.js"), /window\.LENSIQ_UX_ON = window\.LENSIQ_UX_ON === true;/);
  assert.doesNotMatch(read("lensiq-pay-config.js") + read("lensiq-config.js"), /LENSIQ_BOOTH_PANEL\s*=\s*true/);
});
