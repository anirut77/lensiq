"use strict";
// tests/unit/fakjai-history-s16-1214.test.js — FIXED TEST SET, slot S16, OWNER DECISION 132-8 for the ฝากใจ (fakjai/) shell:
// chat history is USER-CHOSEN. Locked BEFORE the code (evals-locks/fakjai-history-s16-1214.sha256).
//  S1  default (no choice made): the conversation is kept for THIS TAB ONLY (sessionStorage); rendering the room and talking
//      writes NOTHING to localStorage; a fresh store reads nothing into localStorage either
//  S2  a visible toggle "จำบทสนทนาไว้คุยต่อ" (EN "Keep this conversation to continue later" / ZH "保留对话以便继续"), unticked by
//      default, and a one-tap button "ลบประวัติทั้งหมด" (EN "Delete all history" / ZH "删除全部记录") are on the chat screen
//  S3  toggle ON: the conversation is kept in localStorage on this device only (fj- keys) and a new tab (empty
//      sessionStorage, same localStorage) continues it, with the toggle shown ticked
//  S4  toggle OFF: the device copy and the choice are removed from localStorage (back to tab-only); the conversation stays
//      in this tab
//  S5  "ลบประวัติทั้งหมด" in ONE tap: no fj-* key left in localStorage or sessionStorage (conversation, device copy, choice,
//      consent, stats, AI consent: everything "ลบข้อมูลของฉัน" clears), the conversation is gone from the screen (memory),
//      foreign keys untouched, never clear(); "ลบข้อมูลของฉัน" (deleteAll) also removes the device copy and the choice
//  S6  CRISIS: the crisis flow is unchanged (crisis panel with 1323 / 1669 inside the conversation, input open) and crisis
//      content is NEVER written to localStorage, even with the toggle ON (TH / EN / ZH; also when the toggle is turned on
//      after the crisis, and for the later messages of that conversation); store level: a crisis conversation is never put
//      in localStorage
//  S7  nothing leaves the device: AI_CONSENT_VERSION stays null (gate closed), connect() refuses, the page CSP keeps
//      connect-src 'none', no network API in the module; every store key is an fj- key
//  S8  cache versions bumped (fakjai-store.js?v=2, fakjai-i18n.js?v=3, fakjai-ui.js?v=2, fakjai-config.js?v=2); the new
//      strings are listed as DRAFTS in docs/UX-TEXT-DRAFTS-S16.md; EN / ZH screen text has no Thai
// RE-LOCK 1 (2026-12-14, slot S24, Fable review S16-A "no device copy without the crisis net"): fakjai-store.js changes, so S8
//      expects "fakjai-store.js?v=3" (was ?v=2) and fakjai.html to load "fakjai-config.js?v=3" (was ?v=2). Only those two
//      literals changed; every assertion is as strict.
// The chat screen is run in a vm with a tiny fake DOM (no browser, no network): the real module files, in load order.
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

/** run the chat screen with the real module files (load order of fakjai-config.js, help-line component left out) */
function room({ local, session, lang }) {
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

test("S1 default: the conversation is kept for this tab only; nothing is written to localStorage", async () => {
  // a fresh store: reading writes nothing anywhere
  const St = mod("fakjai-store.js");
  const l0 = fakeStorage(FOREIGN), s0 = fakeStorage();
  const s = St.create({ local: l0, session: s0 });
  s.getConsent(); s.getChat();
  assert.deepEqual([l0.log.set, l0.log.remove, s0.log.set, s0.log.remove], [[], [], [], []], "reading wrote storage");
  // the room, no consent yet: the consent screen, nothing written
  const fresh = fakeStorage(), freshS = fakeStorage();
  const r0 = room({ local: fresh, session: freshS });
  assert.ok(r0.all().some(e => e.classList.contains("fj-card")), "consent screen");
  assert.deepEqual([fresh.log.set, fresh.log.remove, freshS.log.set], [[], [], []], "storage written before any choice");
  // consent given earlier on this device: the chat screen; talking keeps the conversation in sessionStorage only
  const local = fakeStorage(Object.assign({ "fj-consent": CONSENT }, FOREIGN)), session = fakeStorage();
  const r = room({ local, session });
  assert.ok(r.app.querySelector("#fjIn"), "chat screen");
  await r.say(TXT.th.hi);
  await r.say("ก็แค่อยากเล่า");
  assert.equal(r.userMsgs(), 2);
  assert.deepEqual(local.log.set, [], "localStorage written without choosing to keep the conversation: " + local.log.set);
  assert.deepEqual(local.log.remove, []);
  assert.ok(session.map.has("fj-chat") && session.map.get("fj-chat").includes(TXT.th.hi), "conversation in sessionStorage");
  assert.ok(!localText(local).includes(TXT.th.hi), "conversation text in localStorage");
});

test("S2 the toggle and the one-tap delete button are on the chat screen (TH / EN / ZH), toggle unticked by default", () => {
  for (const lang of ["th", "en", "zh"]) {
    const local = fakeStorage({ "fj-consent": CONSENT }), session = fakeStorage();
    const r = room({ local, session, lang });
    const t = r.toggle(TXT[lang].keep);
    assert.ok(t, lang + ": toggle labelled " + TXT[lang].keep);
    assert.equal(t.getAttribute("type"), "checkbox");
    assert.equal(t.checked, false, lang + ": ticked by default");
    assert.ok(r.byText("BUTTON", TXT[lang].del), lang + ": button " + TXT[lang].del);
    assert.equal(r.byText("BUTTON", TXT[lang].del).getAttribute("type"), "button");
    if (lang !== "th") {
      const langBox = r.app.querySelector(".fj-lang");
      for (const e of r.all()) if (!langBox.all().includes(e)) assert.doesNotMatch(e._text, THAI, lang + ": Thai on the chat screen: " + e._text);
    }
    assert.deepEqual(local.log.set, [], lang + ": rendering wrote localStorage");
  }
});

test("S3 toggle ON: the conversation is kept on this device and a new tab continues it", async () => {
  const local = fakeStorage(Object.assign({ "fj-consent": CONSENT }, FOREIGN)), session = fakeStorage();
  const r = room({ local, session });
  await r.say(TXT.th.hi);
  r.toggle(TXT.th.keep).click();
  await tick();
  assert.equal(r.toggle(TXT.th.keep).checked, true, "toggle shown ticked");
  assert.ok(localText(local).includes(TXT.th.hi), "conversation not kept on the device after turning the toggle on");
  await r.say("พรุ่งนี้ค่อยว่ากัน");
  assert.ok(localText(local).includes("พรุ่งนี้ค่อยว่ากัน"), "later messages not kept");
  for (const k of local.map.keys()) assert.ok(k.startsWith("fj-") || k in FOREIGN, "non fj- key written: " + k);
  for (const k of local.log.set) assert.ok(k.startsWith("fj-"), "non fj- key written: " + k);
  // a new tab: empty sessionStorage, same localStorage
  const r2 = room({ local, session: fakeStorage() });
  assert.equal(r2.userMsgs(), 2, "the new tab does not continue the conversation");
  assert.equal(r2.toggle(TXT.th.keep).checked, true, "the choice is remembered on this device");
  // store level, same behaviour
  const St = mod("fakjai-store.js");
  const L = fakeStorage(), S = fakeStorage();
  const s = St.create({ local: L, session: S });
  const c = s.getChat(); c.msgs.push({ r: "u", t: "ZQXKEEP1" }, { r: "b", t: "ok", s: "reflect" });
  s.saveChat(c);
  assert.ok(!localText(L).includes("ZQXKEEP1"), "kept on the device without the choice");
  s.setKeep(true, c);
  assert.equal(s.getKeep(), true);
  assert.ok(localText(L).includes("ZQXKEEP1"));
  const s2 = St.create({ local: L, session: fakeStorage() });
  assert.equal(s2.getChat().msgs[0].t, "ZQXKEEP1");
  assert.equal(s2.getChat().cid, c.cid);
});

test("S4 toggle OFF: the device copy and the choice are removed; the conversation stays in this tab", async () => {
  const local = fakeStorage(Object.assign({ "fj-consent": CONSENT }, FOREIGN)), session = fakeStorage();
  const r = room({ local, session });
  r.toggle(TXT.th.keep).click(); await tick();
  await r.say(TXT.th.hi);
  assert.ok(localText(local).includes(TXT.th.hi));
  r.toggle(TXT.th.keep).click(); await tick();
  assert.equal(r.toggle(TXT.th.keep).checked, false);
  assert.ok(!localText(local).includes(TXT.th.hi), "conversation left on the device after turning the toggle off");
  assert.deepEqual([...local.map.keys()].sort(), ["fj-consent", ...Object.keys(FOREIGN)].sort(), "only the consent and foreign keys remain");
  assert.equal(r.userMsgs(), 1, "the conversation left the screen");
  assert.ok(session.map.get("fj-chat").includes(TXT.th.hi), "the conversation left this tab");
  await r.say("ต่ออีกนิด");
  assert.ok(!localText(local).includes("ต่ออีกนิด"), "written to the device after turning off");
  const r2 = room({ local, session: fakeStorage() });
  assert.equal(r2.userMsgs(), 0, "a new tab still sees the conversation");
  assert.equal(r2.toggle(TXT.th.keep).checked, false);
});

test("S5 one tap on ลบประวัติทั้งหมด wipes both storages' fj-* keys and the screen; delete-my-data clears the new keys too", async () => {
  const local = fakeStorage(Object.assign({ "fj-consent": CONSENT_STATS, "fj-ai-consent": "{\"v\":\"x\",\"ai\":true}", "fj-old-extra": "1" }, FOREIGN));
  const session = fakeStorage({ "lq-fortune-calm": "1" });
  const r = room({ local, session });
  r.toggle(TXT.th.keep).click(); await tick();
  await r.say(TXT.th.hi);
  assert.ok(local.map.has("fj-stats") && session.map.has("fj-chat") && localText(local).includes(TXT.th.hi));
  r.byText("BUTTON", TXT.th.del).click(); // ONE tap: no confirmation step
  await tick();
  for (const st of [local, session]) {
    assert.deepEqual([...st.map.keys()].filter(k => k.startsWith("fj-")), [], "fj keys left");
    assert.equal(st.log.clear, 0, "clear() called");
  }
  assert.deepEqual([...local.map.keys()].sort(), Object.keys(FOREIGN).sort(), "foreign local keys changed");
  assert.deepEqual([...session.map.keys()], ["lq-fortune-calm"]);
  assert.equal(r.userMsgs(), 0, "the conversation is still on the screen");
  assert.ok(!r.app.textContent.includes(TXT.th.hi), "the conversation text is still in memory on the screen");
  // a reload shows nothing of it
  const r2 = room({ local, session });
  assert.ok(!r2.app.textContent.includes(TXT.th.hi));
  // store level: "ลบข้อมูลของฉัน" (deleteAll) also removes the device copy and the choice
  const St = mod("fakjai-store.js");
  const L = fakeStorage(FOREIGN), S = fakeStorage();
  const s = St.create({ local: L, session: S });
  s.setConsent({ main: true, stats: false });
  const c = s.getChat(); c.msgs.push({ r: "u", t: "ZQXDEL" }); s.setKeep(true, c); s.saveChat(c);
  assert.ok(localText(L).includes("ZQXDEL"));
  s.deleteAll();
  for (const st of [L, S]) assert.deepEqual([...st.map.keys()].filter(k => k.startsWith("fj-")), []);
  assert.equal(s.getKeep(), false);
  assert.equal(s.getChat().msgs.length, 0);
});

test("S6 crisis: the crisis flow is unchanged and crisis content never reaches localStorage, even with the toggle ON", async () => {
  for (const lang of ["th", "en", "zh"]) {
    const X = TXT[lang];
    const local = fakeStorage(Object.assign({ "fj-consent": CONSENT }, FOREIGN)), session = fakeStorage();
    const r = room({ local, session, lang });
    r.toggle(X.keep).click(); await tick();
    await r.say(X.hi);
    await r.say(X.crisis);
    // crisis flow first, as before: the panel opens inside the conversation, the input stays open
    const panel = r.app.querySelector("aside.fj-crisis");
    assert.ok(panel && r.app.querySelector("section.fj-chat").all().includes(panel), lang + ": crisis panel inside the conversation");
    assert.ok(panel.all().some(e => e.getAttribute("href") === "tel:1323") && panel.all().some(e => e.getAttribute("href") === "tel:1669"), lang + ": 1323 / 1669");
    const inp = r.win.document.getElementById("fjIn");
    assert.ok(inp && !inp.disabled, lang + ": input closed in the crisis state");
    assert.ok(r.app.textContent.includes(X.crisis), lang + ": the crisis message is not shown in the conversation");
    assert.ok(!localText(local).includes(X.crisisWord), lang + ": crisis content written to localStorage");
    await r.say("ok");
    assert.ok(r.app.querySelector("aside.fj-crisis"), lang + ": panel gone after the next message");
    assert.ok(!localText(local).includes(X.crisisWord), lang + ": crisis content written to localStorage later");
    // turning the toggle off and on again after the crisis still keeps it off the device
    r.toggle(X.keep).click(); await tick();
    r.toggle(X.keep).click(); await tick();
    assert.ok(!localText(local).includes(X.crisisWord), lang + ": crisis content written after re-ticking");
    for (const v of local.map.values()) assert.ok(!v.includes(X.crisisWord), lang + ": crisis content in localStorage");
  }
  // toggle turned on AFTER the crisis
  const local = fakeStorage({ "fj-consent": CONSENT }), session = fakeStorage();
  const r = room({ local, session });
  await r.say(TXT.th.crisis);
  r.toggle(TXT.th.keep).click(); await tick();
  await r.say("ก็ยังอยู่");
  assert.ok(!localText(local).includes(TXT.th.crisisWord), "crisis content written after turning the toggle on");
  // store level: a crisis conversation (flag or crisis / imminent reply) is never put in localStorage
  const St = mod("fakjai-store.js");
  for (const variant of [{ crisis: true, s: "crisis" }, { crisis: false, s: "crisis" }, { crisis: false, s: "imminent" }]) {
    const L = fakeStorage(), S = fakeStorage();
    const s = St.create({ local: L, session: S });
    s.setKeep(true);
    const c = s.getChat();
    c.msgs.push({ r: "u", t: "ZQXSAFE" }, { r: "b", t: "ok", s: "reflect" });
    s.saveChat(c);
    assert.ok(localText(L).includes("ZQXSAFE"), "a normal conversation is kept with the choice");
    c.msgs.push({ r: "u", t: "ZQXCRISIS" }, { r: "b", t: "line", s: variant.s });
    c.crisis = variant.crisis;
    s.saveChat(c);
    assert.ok(!localText(L).includes("ZQXCRISIS"), "crisis conversation in localStorage: " + JSON.stringify(variant));
    s.setKeep(true, c);
    assert.ok(!localText(L).includes("ZQXCRISIS"), "crisis conversation in localStorage after setKeep: " + JSON.stringify(variant));
    assert.equal(L.log.clear + S.log.clear, 0);
  }
});

test("S7 nothing leaves the device: AI gate closed, CSP connect-src 'none', no network code, fj- keys only", () => {
  const AI = mod("fakjai-ai-stub.js");
  assert.equal(AI.AI_CONSENT_VERSION, null);
  assert.equal(AI.ENABLED, false);
  assert.equal(AI.connect(fakeStorage({ "fj-ai-consent": "{\"v\":\"x\",\"ai\":true}" })).ok, false);
  const html = read("fakjai/fakjai.html");
  assert.match(html, /connect-src 'none';/);
  for (const f of readdirSync(DIR).filter(f => f.endsWith(".js"))) {
    const s = readFileSync(join(DIR, f), "utf8");
    assert.doesNotMatch(s, /\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon|importScripts/, f + ": network API");
  }
  const St = mod("fakjai-store.js");
  for (const k of Object.values(St.KEYS)) assert.match(k, /^fj-[a-z]+$/);
  assert.ok(Object.keys(St.KEYS).length >= 5, "new keys listed in KEYS (so delete-my-data names them)");
});

test("S8 versions bumped, drafts listed, EN / ZH have no Thai", () => {
  const C = mod("fakjai-config.js");
  for (const want of ["fakjai-i18n.js?v=3", "fakjai-store.js?v=3", "fakjai-ui.js?v=2"]) assert.ok(C.SCRIPTS.includes(want), "missing " + want);
  assert.match(read("fakjai/fakjai.html"), /<script src="fakjai-config\.js\?v=3"><\/script>/);
  const doc = join(ROOT, "docs", "UX-TEXT-DRAFTS-S16.md");
  assert.ok(existsSync(doc), "docs/UX-TEXT-DRAFTS-S16.md");
  const md = readFileSync(doc, "utf8");
  assert.match(md, /DRAFT/);
  for (const l of ["th", "en", "zh"]) for (const k of ["keep", "del"]) assert.ok(md.includes(TXT[l][k]), "draft list misses " + TXT[l][k]);
  const I = mod("fakjai-i18n.js");
  assert.deepEqual(Object.keys(I.STR.en).sort(), Object.keys(I.STR.th).sort());
  assert.deepEqual(Object.keys(I.STR.zh).sort(), Object.keys(I.STR.th).sort());
  for (const l of ["en", "zh"]) for (const [k, v] of Object.entries(I.STR[l])) assert.doesNotMatch(v, THAI, l + "." + k);
});
