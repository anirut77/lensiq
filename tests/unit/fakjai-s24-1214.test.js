"use strict";
// tests/unit/fakjai-s24-1214.test.js — FIXED TEST SET, slot S24 (Fable review S16-A of the ฝากใจ history choice), locked BEFORE the
// code (evals-locks/fakjai-s24-1214.sha256). Dormant: the module switch stays off (FAKJAI_ON false); dev-mode shell only.
//  K1  the crisis-net script failed to load (window.LQCrisisNet missing): with "จำบทสนทนาไว้คุยต่อ" ticked, the conversation is
//      kept for THIS TAB ONLY: no fj-history (device copy) and no conversation text in localStorage, before or after ticking,
//      also for a message the net would have flagged; the conversation is still in sessionStorage; the help lines (1323) are
//      shown all the time, as before; the note under the toggle says "this tab only" (the existing h.cr text, TH / EN / ZH)
//  K2  net missing, a device copy kept earlier (when the net was there) is neither overwritten with the unchecked messages nor
//      read past: it keeps its bytes
//  K3  store level: create({crisisNet: null}) or a net without check() = not ready: setKeep(true) and saveChat() never write
//      fj-history; the same calls with the net (the default) still do (control)
//  K4  control: with the net loaded, the S16 behaviour holds (the device copy is written with the toggle ON)
//  K5  versions: fakjai-store.js?v=3 in the load list, fakjai.html loads fakjai-config.js?v=3; no new strings (80 keys per
//      language); no network code; only fj- keys
const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const { readFileSync, readdirSync, existsSync } = require("node:fs");
const { join } = require("node:path");
const { webcrypto } = require("node:crypto");

const ROOT = join(__dirname, "..", "..");
const DIR = join(ROOT, "fakjai");
const read = f => readFileSync(join(ROOT, f), "utf8");
const mod = n => { const p = join(DIR, n); delete require.cache[require.resolve(p)]; return require(p); };
const THAI = /[฀-๿]/;

/** a Storage stand-in that records every key it is asked about */
function fakeStorage(init) {
  const m = new Map(Object.entries(init || {}));
  const log = { get: [], set: [], remove: [], clear: 0 };
  return {
    log, map: m,
    get length() { return m.size; },
    key(i) { return [...m.keys()][i] ?? null; },
    getItem(k) { log.get.push(k); return m.has(k) ? m.get(k) : null; },
    setItem(k, v) { log.set.push(k); m.set(k, String(v)); },
    removeItem(k) { log.remove.push(k); m.delete(k); },
    clear() { log.clear++; m.clear(); },
  };
}
const FOREIGN = { "lq-dev": "1", "lq-lang": "en", "fortune-last": "{\"a\":1}", "lq-ux": "1" };
const CONSENT = JSON.stringify({ v: 1, main: true, stats: false, ageBand: "unspecified", gender: "unspecified", at: "2026-12-14" });
const CONSENT_STATS = JSON.stringify({ v: 1, main: true, stats: true, ageBand: "18-24", gender: "female", at: "2026-12-14" });

// ---------- a tiny DOM, enough for fakjai-ui.js ----------
class El {
  constructor(tag, text) {
    this.tagName = tag.toUpperCase(); this.children = []; this.attrs = {}; this._text = text == null ? "" : String(text);
    this.listeners = {}; this.parent = null; this.checked = false; this.disabled = false; this.hidden = false; this.value = "";
    this.className = ""; this.id = ""; this.style = {}; this.scrollTop = 0; this.scrollHeight = 0; this.selected = false;
  }
  get classList() {
    const self = this, list = () => self.className.split(/\s+/).filter(Boolean);
    return {
      add(c) { const s = new Set(list()); s.add(c); self.className = [...s].join(" "); },
      remove(c) { self.className = list().filter(x => x !== c).join(" "); },
      contains(c) { return list().includes(c); },
    };
  }
  set textContent(v) { this.children = []; this._text = String(v); }
  get textContent() { return this._text + this.children.map(c => c.textContent).join(""); }
  appendChild(c) { c.parent = this; this.children.push(c); return c; }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === "id") this.id = String(v); if (k === "class") this.className = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(ev, fn) { (this.listeners[ev] = this.listeners[ev] || []).push(fn); }
  fire(ev, extra) { const e = Object.assign({ type: ev, target: this, preventDefault() {}, key: "" }, extra || {}); for (const f of this.listeners[ev] || []) f(e); }
  click() { if (this.tagName === "INPUT" && this.getAttribute("type") === "checkbox") { this.checked = !this.checked; this.fire("change"); } else this.fire("click"); }
  focus() {} scrollIntoView() {}
  requestSubmit() { this.fire("submit"); }
  get form() { let p = this.parent; while (p && p.tagName !== "FORM") p = p.parent; return p; }
  all() { return [this, ...this.children.flatMap(c => c.all())]; }
  matches(sel) {
    if (this.tagName === "#TEXT") return false;
    const m = /^([a-z]*)(?:\.([\w-]+))?(?:#([\w-]+))?(?:\[(\w+)=([\w-]+)\])?$/.exec(sel);
    if (!m) throw new Error("selector " + sel);
    if (m[1] && this.tagName !== m[1].toUpperCase()) return false;
    if (m[2] && !this.classList.contains(m[2])) return false;
    if (m[3] && this.id !== m[3]) return false;
    if (m[4] && this.getAttribute(m[4]) !== m[5]) return false;
    return true;
  }
  querySelector(sel) { return this.all().slice(1).find(e => e.matches(sel)) || null; }
  querySelectorAll(sel) { return this.all().slice(1).filter(e => e.matches(sel)); }
}
const tick = () => new Promise(r => setImmediate(r));

/** run the chat screen with the real module files (load order of fakjai-config.js, help-line component left out; noNet: the
 *  crisis-net script failed to load) */
function room({ local, session, lang, noNet }) {
  const body = new El("body");
  const app = new El("main"); app.id = "fjApp"; app.hidden = true; body.appendChild(app);
  const document = {
    documentElement: { lang: "" }, title: "", body,
    createElement: t => new El(t), createTextNode: t => new El("#text", t),
    getElementById: id => body.all().find(e => e.id === id) || null,
  };
  const win = {
    document, localStorage: local, sessionStorage: session, crypto: webcrypto,
    location: { search: lang ? "?dev=1&lang=" + lang : "?dev=1", href: "https://test.example/fakjai/fakjai.html" },
    matchMedia: () => ({ matches: true }), setTimeout, clearTimeout, console,
  };
  win.window = win;
  vm.createContext(win);
  const C = mod("fakjai-config.js");
  for (const s of C.SCRIPTS) {
    if (s.includes("lensiq-helpline")) continue;
    if (noNet && s.includes("fortune-crisis-net")) continue; // the crisis-net script failed to load
    const f = s.split("?")[0].replace(/^\.\.\//, "");
    const p = f.includes("/") || !f.startsWith("fakjai-") ? join(ROOT, f) : join(DIR, f);
    vm.runInContext(readFileSync(p, "utf8"), win, { filename: f });
  }
  const all = () => app.all();
  const byText = (tag, txt) => all().find(e => e.tagName === tag && e.textContent.trim() === txt) || null;
  /** the checkbox whose label reads exactly txt */
  const toggle = txt => { const l = all().find(e => e.tagName === "LABEL" && e.textContent.trim() === txt); return l ? l.querySelector("input") : null; };
  const say = async text => { const t = document.getElementById("fjIn"); t.value = text; t.form.requestSubmit(); for (let i = 0; i < 5; i++) await tick(); };
  const userMsgs = () => all().filter(e => e.classList.contains("fj-msg") && e.classList.contains("fj-u")).length;
  return { win, app, all, byText, toggle, say, userMsgs };
}
const TXT = {
  th: { keep: "จำบทสนทนาไว้คุยต่อ", del: "ลบประวัติทั้งหมด", hi: "วันนี้เหนื่อยเรื่องงานมาก", crisis: "ไม่ไหวแล้ว อยากตาย", crisisWord: "อยากตาย" },
  en: { keep: "Keep this conversation to continue later", del: "Delete all history", hi: "work was so tiring today", crisis: "I can't go on, I want to die", crisisWord: "want to die" },
  zh: { keep: "保留对话以便继续", del: "删除全部记录", hi: "今天工作好累", crisis: "我撑不下去了，我想死", crisisWord: "想死" },
};
const localText = local => [...local.map.entries()].map(([k, v]) => k + "=" + v).join("\n");

const TH_CR = { th: "บทสนทนานี้จะอยู่ในแท็บนี้เท่านั้น และไม่ถูกเก็บไว้ในเครื่อง", en: "This conversation stays in this tab only and is not kept on this device.",
  zh: "这段对话只保留在这个标签页中，不会保存在这台设备上。" };
const note = r => { const n = r.all().find(e => e.tagName === "P" && e.classList.contains("fj-note") && e.getAttribute("role") === "status"); return n ? n.textContent : ""; };

test("K1 crisis net missing: with the toggle ON the conversation stays in this tab; no fj-history", async () => {
  for (const lang of ["th", "en", "zh"]) {
    const X = TXT[lang];
    // ticked before talking
    const local = fakeStorage(Object.assign({ "fj-consent": CONSENT }, FOREIGN)), session = fakeStorage();
    const r = room({ local, session, lang, noNet: true });
    assert.equal(r.win.LQCrisisNet, undefined, "precondition: the net is missing");
    assert.ok(r.app.querySelector("aside.fj-crisis"), lang + ": help lines shown all the time without the net (as before)");
    r.toggle(X.keep).click(); await tick();
    assert.equal(r.toggle(X.keep).checked, true, lang + ": the toggle still works");
    await r.say(X.hi);
    await r.say(X.crisis);
    assert.ok(!local.map.has("fj-history"), lang + ": fj-history written without the crisis net");
    assert.ok(!local.log.set.includes("fj-history"), lang + ": fj-history set without the crisis net");
    assert.ok(!localText(local).includes(X.hi) && !localText(local).includes(X.crisisWord), lang + ": conversation text in localStorage");
    assert.ok(session.map.get("fj-chat").includes(X.hi), lang + ": the conversation is kept in this tab");
    assert.equal(note(r), TH_CR[lang], lang + ": the note says this tab only");
    assert.ok(r.app.querySelector("aside.fj-crisis"), lang + ": help lines still shown");
    for (const k of local.log.set) assert.ok(k.startsWith("fj-"), "non fj- key written: " + k);
    // ticked after talking
    const local2 = fakeStorage({ "fj-consent": CONSENT }), session2 = fakeStorage();
    const r2 = room({ local: local2, session: session2, lang, noNet: true });
    await r2.say(X.hi);
    r2.toggle(X.keep).click(); await tick();
    await r2.say("ok");
    assert.ok(!local2.map.has("fj-history") && !local2.log.set.includes("fj-history"), lang + ": fj-history written after ticking");
    assert.ok(!localText(local2).includes(X.hi), lang + ": conversation text in localStorage after ticking");
    assert.equal(local2.log.clear + session2.log.clear, 0);
  }
});

test("K2 crisis net missing: a device copy kept earlier keeps its bytes", async () => {
  const St = mod("fakjai-store.js");
  const L = fakeStorage(Object.assign({ "fj-consent": CONSENT }, FOREIGN));
  const s = St.create({ local: L, session: fakeStorage() });
  const c = s.getChat(); c.msgs.push({ r: "u", t: "ZQXEARLIER" }, { r: "b", t: "ok", s: "reflect" });
  s.setKeep(true, c);
  const before = L.map.get("fj-history");
  assert.ok(before && before.includes("ZQXEARLIER"), "precondition: a device copy with the net");
  const r = room({ local: L, session: fakeStorage(), noNet: true });
  await r.say("ZQXUNCHECKED");
  r.toggle(TXT.th.keep).click(); await tick(); r.toggle(TXT.th.keep).click(); await tick(); // off removes it (S16), on again
  assert.ok(!localText(L).includes("ZQXUNCHECKED"), "unchecked message written to localStorage");
  // a second new tab without the net: the earlier copy is not overwritten by a new unchecked message
  const L2 = fakeStorage(Object.assign({ "fj-consent": CONSENT }, FOREIGN));
  const s2 = St.create({ local: L2, session: fakeStorage() });
  const c2 = s2.getChat(); c2.msgs.push({ r: "u", t: "ZQXEARLIER2" }, { r: "b", t: "ok", s: "reflect" });
  s2.setKeep(true, c2);
  const before2 = L2.map.get("fj-history");
  const r2 = room({ local: L2, session: fakeStorage(), noNet: true });
  await r2.say("ZQXUNCHECKED2");
  assert.equal(L2.map.get("fj-history"), before2, "the earlier device copy changed without the net");
  assert.ok(!localText(L2).includes("ZQXUNCHECKED2"));
});

test("K3 store level: no crisis net = no fj-history; with the net it is written (control)", () => {
  const St = mod("fakjai-store.js");
  for (const net of [null, {}, { check: "no" }]) {
    const L = fakeStorage(), S = fakeStorage();
    const s = St.create({ local: L, session: S, crisisNet: net });
    s.setKeep(true);
    assert.equal(s.getKeep(), true, "the choice itself is kept");
    const c = s.getChat(); c.msgs.push({ r: "u", t: "ZQXNONET" }, { r: "b", t: "ok", s: "reflect" });
    s.saveChat(c);
    s.setKeep(true, c);
    assert.ok(!L.map.has("fj-history") && !L.log.set.includes("fj-history"), "fj-history written with net " + JSON.stringify(net));
    assert.ok(!localText(L).includes("ZQXNONET"));
    assert.ok(S.map.get("fj-chat").includes("ZQXNONET"), "tab copy kept");
  }
  const L = fakeStorage(), S = fakeStorage();
  const s = St.create({ local: L, session: S });
  s.setKeep(true);
  const c = s.getChat(); c.msgs.push({ r: "u", t: "ZQXNET" }, { r: "b", t: "ok", s: "reflect" });
  s.saveChat(c);
  assert.ok(L.map.get("fj-history").includes("ZQXNET"), "control: with the net the device copy is written");
  const L3 = fakeStorage();
  const s3 = St.create({ local: L3, session: fakeStorage(), crisisNet: { check: () => false } });
  s3.setKeep(true); const c3 = s3.getChat(); c3.msgs.push({ r: "u", t: "ZQXNET3" }, { r: "b", t: "ok", s: "reflect" }); s3.saveChat(c3);
  assert.ok(L3.map.get("fj-history").includes("ZQXNET3"), "control: a given net with check() is ready");
});

test("K4 control: with the net loaded the toggle keeps the conversation on the device (S16)", async () => {
  const local = fakeStorage({ "fj-consent": CONSENT }), session = fakeStorage();
  const r = room({ local, session });
  assert.equal(typeof r.win.LQCrisisNet.check, "function");
  r.toggle(TXT.th.keep).click(); await tick();
  await r.say(TXT.th.hi);
  assert.ok(local.map.get("fj-history").includes(TXT.th.hi));
  assert.notEqual(note(r), TH_CR.th, "the note says kept on the device");
});

test("K5 versions bumped, no new strings, no network code, fj- keys only", () => {
  const C = mod("fakjai-config.js");
  assert.ok(C.SCRIPTS.includes("fakjai-store.js?v=3"), "fakjai-store.js?v=3");
  assert.match(read("fakjai/fakjai.html"), /<script src="fakjai-config\.js\?v=3"><\/script>/);
  assert.equal(C.FAKJAI_ON, false, "the module stays off");
  const I = mod("fakjai-i18n.js");
  for (const l of ["th", "en", "zh"]) assert.equal(Object.keys(I.STR[l]).length, 80, l + ": no new strings");
  for (const l of ["th", "en", "zh"]) assert.equal(I.STR[l]["h.cr"], TH_CR[l]);
  for (const f of readdirSync(DIR).filter(f => f.endsWith(".js"))) {
    assert.doesNotMatch(readFileSync(join(DIR, f), "utf8"), /\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon|importScripts/, f);
  }
  const St = mod("fakjai-store.js");
  for (const k of Object.values(St.KEYS)) assert.match(k, /^fj-[a-z]+$/);
  assert.equal(existsSync(join(DIR, "fakjai-store.js")), true);
});
