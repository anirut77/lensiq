// tests/unit/ux-s4-today.test.js — UX round (owner entry 113), slot S4: free daily card "ของวันนี้" + calendar teaser
// (spec ~/Desktop/LENSIQ-review/ux/UX-SPEC-2026-12-13-TH.md section 4). Written and locked BEFORE the code
// (~/LENSIQ-field/evals/ux-s4-1213/); on main every test fails (lensiq-ux-today.js does not exist) except the O4 guard.
// relock1 (2026-12-13, ux-s4-1213/relock1/, test bug, before the code changes): L1 EN / ZH locked-slot words clashed with the
// locked owner decision 226 label ban (accuracy-removal-223 R5); L1 now also checks every S4 text against that ban.
// relock2 (2026-12-14, ux-s4-1213/relock2/, OWNER-APPROVED: entry 132 item 3, slot S14): the locked slot says EN "Coming soon" /
// ZH "即将推出" (owner overrides decision 226 for this slot only); L1 skips the 226 check for those two EN / ZH slot strings
// only, every other S4 text is still checked. Nothing else changed.
//   R  readings byte-identical: today's card is exactly TR.dailyCard(local date) of tarot.js (the card tarot.html#daily shows),
//      its text is exactly tarot.js's daily-card text sources (TH tarot-kb.js, EN/ZH i18n/*-kb-tarot.js); loading and mounting
//      the module changes nothing in tarot.js / tarot-kb.js output (switch on vs off)
//   S  same day = same card, whatever the time of day; one card per day per device: the device record {d, id, open} only,
//      reopened the same day = opened, next day = closed; a failing storage never throws
//   P  the "วันดี" line and the 7-day calendar come from LQPlanner.plan (lensiq-planner.js, no birth data) for the three
//      general occasions; no day is labelled unlucky (planner rule: good days only); planner works without horoscope-kb.js
//   L  locked "ของดวงคุณ" slot: dashed, lock icon, "เร็วๆ นี้" / "Coming soon" / "即将推出", aria-disabled; NO prices,
//      payment or accounts anywhere in the module; calendar link to planner.html
//   O  inert when LQUX.on() is false: no DOM, no script request; no network API in the file; no page loads it as a plain script
//   H  hooks: LQUX.mountToday(el), LQUX.todayResult(), LQUX.todayReveal (S2), event "lqux:today-open"
//   T  EN / ZH text has no Thai; every key exists in TH / EN / ZH and is listed in docs/UX-TEXT-DRAFTS-S4.md (marked DRAFT)
//   V  lazily loaded scripts use the same ?v as the pages that load them
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..", "..");
const SRC = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const FILE = "lensiq-ux-today.js";
const THAI = /[฀-๿]/;
const load = () => require(path.join(ROOT, FILE));
const TR = require(path.join(ROOT, "tarot.js"));
const KB = require(path.join(ROOT, "tarot-kb.js"));
require(path.join(ROOT, "horoscope.js"));
const PL = require(path.join(ROOT, "lensiq-planner.js"));
/** the reading data of a language as the page has it (window.FORTUNE_EN / FORTUNE_ZH) */
function kbOf(lang) {
  const ctx = { console };
  ctx.window = ctx; ctx.globalThis = ctx;
  vm.runInNewContext(SRC(`i18n/${lang}-kb-tarot.js`), ctx);
  return lang === "en" ? ctx.FORTUNE_EN : ctx.FORTUNE_ZH;
}
const DATES = (() => { const out = []; for (let i = 0; i < 400; i++) out.push(new Date(2026, 0, 1 + i * 2, 9, 30)); return out; })();
const memStore = () => { const m = new Map(); return { m, getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };

test("R1 today's card is exactly TR.dailyCard(local date): same object, same id, same day key", () => {
  const C = load();
  for (const d of DATES) {
    const r = C.result(TR, d);
    assert.equal(r.card, TR.dailyCard(d));
    assert.equal(r.id, TR.dailyCard(d).id);
    assert.equal(r.day, TR.dayKey(d));
  }
});

test("R2 card text = tarot.js daily-card text: TH from tarot-kb.js, EN / ZH from i18n/*-kb-tarot.js (byte for byte)", () => {
  const C = load(), EN = kbOf("en"), ZH = kbOf("zh");
  const cap = t => String(t).charAt(0).toUpperCase() + String(t).slice(1);
  const f = x => (Array.isArray(x) ? x[0] : x);
  for (const c of KB.cards) {
    assert.deepEqual(C.cardText(c, "th", null), { name: c.th, general: c.upright.general, advice: c.advice });
    const e = EN.tarot.items[c.id + ".u"], z = ZH.tarot.items[c.id + ".u"];
    assert.ok(e && z, c.id);
    assert.deepEqual(C.cardText(c, "en", EN), { name: c.en, general: cap(f(e.o)), advice: cap(f(e.a)) });
    assert.deepEqual(C.cardText(c, "zh", ZH), { name: z.s, general: f(z.o), advice: f(z.a) });
  }
});

test("R3 switch on vs off: tarot.js / tarot-kb.js output identical before and after the module is loaded and mounted", async () => {
  const snap = () => JSON.stringify({ kb: KB.cards.map(c => [c.id, c.th, c.upright, c.reversed, c.advice]), d: DATES.map(d => TR.dailyCard(d).id) });
  const before = snap();
  const C = load();
  for (const d of DATES.slice(0, 40)) { C.result(TR, d); C.cardText(TR.dailyCard(d), "th"); C.dayLine(PL, d, "th"); }
  const w = fakeWindow(true);
  await w.ctx.LQUX.mountToday(w.el);
  assert.equal(snap(), before);
  assert.equal(JSON.stringify(w.ctx.TR.dailyCard(new Date(2026, 11, 13))), JSON.stringify(TR.dailyCard(new Date(2026, 11, 13))));
});

test("S1 same day = same card at any time of the day; consecutive days follow tarot.js", () => {
  const C = load();
  for (let i = 0; i < 60; i++) {
    const a = C.result(TR, new Date(2026, 5, 1 + i, 0, 1)), b = C.result(TR, new Date(2026, 5, 1 + i, 23, 59));
    assert.equal(a.id, b.id); assert.equal(a.day, b.day);
  }
});

test("S2 device record: only {d, id, open}; reopened same day = opened, next day / other card = closed; storage errors never throw", () => {
  const C = load(), s = memStore();
  const r = C.result(TR, new Date(2026, 11, 13, 8));
  assert.equal(C.readRec(s, r.day, r.id).open, false);
  assert.equal(C.writeRec(s, r.day, r.id, true), true);
  assert.deepEqual(Object.keys(JSON.parse(s.m.get(C.REC_KEY))).sort(), ["d", "id", "open"]);
  assert.equal(s.m.size, 1);
  assert.equal(C.readRec(s, r.day, r.id).open, true);
  const r2 = C.result(TR, new Date(2026, 11, 13, 22));
  assert.equal(C.readRec(s, r2.day, r2.id).open, true, "same day later = still opened, same card");
  const n = C.result(TR, new Date(2026, 11, 14, 8));
  assert.equal(C.readRec(s, n.day, n.id).open, false, "next day = a new closed card");
  const bad = { getItem() { throw new Error("x"); }, setItem() { throw new Error("x"); } };
  assert.equal(C.readRec(bad, r.day, r.id).open, false);
  assert.equal(C.writeRec(bad, r.day, r.id, true), false);
  s.m.set(C.REC_KEY, "{not json");
  assert.equal(C.readRec(s, r.day, r.id).open, false);
});

test("P1 the day line and the 7-day calendar = LQPlanner.plan (work / shop / move, no birth data)", () => {
  const C = load();
  for (const d of DATES) {
    const y = d.getFullYear(), m = d.getMonth() + 1, dd = d.getDate();
    const evs = ["work", "shop", "move"].filter(ev => PL.plan({ event: ev, from: { y, m, d: dd }, to: { y, m, d: dd } }).length > 0);
    const L = C.dayLine(PL, d, "th");
    assert.equal(L.good, evs.length > 0, TR.dayKey(d));
    assert.deepEqual(L.events, evs);
    assert.equal(L.phra, !!PL.lunarDay(y, m, dd).phra);
  }
  const wk = C.days(PL, new Date(2026, 11, 13), 7);
  assert.equal(wk.length, 7);
  wk.forEach((x, i) => {
    const one = C.days(PL, new Date(2026, 11, 13 + i), 1)[0];
    assert.deepEqual([x.y, x.m, x.d, x.good, x.events], [one.y, one.m, one.d, one.good, one.events]);
    assert.equal(x.wd, new Date(2026, 11, 13 + i).getDay());
  });
});

test("P2 no day is labelled unlucky (planner rule: good days only) in any language", () => {
  const C = load();
  const BAD = /ไม่ดี|อัปมงคล|ร้าย|กาลกิณี|โชคไม่ดี|ห้าม|unlucky|bad day|inauspicious|ominous|不吉|凶|忌/i;
  for (const lang of ["th", "en", "zh"]) for (const d of DATES.slice(0, 120)) assert.doesNotMatch(C.dayLine(PL, d, lang).text, BAD);
  for (const t of [C.TH, C.DICT.en, C.DICT.zh]) for (const v of Object.values(t)) assert.doesNotMatch(v, BAD);
});

test("P3 lensiq-planner.js works in a browser-like context without horoscope-kb.js (the module never loads it)", () => {
  const ctx = { console, Math, Date, JSON, String, Number, Array, Object };
  ctx.window = ctx; ctx.globalThis = ctx;
  vm.runInNewContext(SRC("horoscope.js"), ctx);
  vm.runInNewContext(SRC("lensiq-planner.js"), ctx);
  const a = JSON.stringify(ctx.LQPlanner.plan({ event: "shop", from: { y: 2026, m: 12, d: 1 }, to: { y: 2026, m: 12, d: 31 } }));
  const b = JSON.stringify(PL.plan({ event: "shop", from: { y: 2026, m: 12, d: 1 }, to: { y: 2026, m: 12, d: 31 } }));
  assert.equal(a, b);
  assert.doesNotMatch(Object.values(load().DEPS).join(" "), /horoscope-kb/);
});

const MODEL = lang => {
  const C = load(), d = new Date(2026, 11, 13), r = C.result(TR, d), tx = C.cardText(r.card, lang, lang === "th" ? null : kbOf(lang));
  return { lang, day: r.day, id: r.id, img: r.card.img, name: tx.name, general: tx.general, advice: tx.advice, open: false,
    line: C.dayLine(PL, d, lang), week: C.days(PL, d, 7), dateText: r.day };
};

test("L1 locked slot: dashed, lock icon, 'เร็วๆ นี้' / 'Coming soon' / '即将推出' (owner entry 132: decision 226 overridden for this slot only), aria-disabled, not a link or button; calendar links planner.html", () => {
  const C = load();
  // relock1: EN / ZH say "not available yet" — owner decision 226 (tests/unit/accuracy-removal-223.spec.json labelBanned) bans
  // the product-status labels "Coming soon" / "即将推出" (and "เร็ว ๆ นี้" with a space) in customer text; TH keeps the
  // owner-113 wording "เร็วๆ นี้" exactly
  // relock2 (owner entry 132 item 3): EN "Coming soon" / ZH "即将推出" for this slot only; the other S4 texts keep the 226 check
  const soon = { th: "เร็วๆ นี้", en: "Coming soon", zh: "即将推出" };
  const banned = require(path.join(ROOT, "tests/unit/accuracy-removal-223.spec.json")).labelBanned.map(b => new RegExp(b.re, b.flags || ""));
  const slot = (t, k) => t !== C.TH && (k === "uxt.lock.soon" || k === "uxt.lock.aria");
  for (const t of [C.TH, C.DICT.en, C.DICT.zh]) for (const [k, v] of Object.entries(t)) if (!slot(t, k)) for (const re of banned) assert.doesNotMatch(v, re);
  for (const lang of ["th", "en", "zh"]) {
    const h = C.html(MODEL(lang));
    const lock = /<div class="lqt-lock"[^>]*>([\s\S]*?)<\/div>/.exec(h);
    assert.ok(lock, lang);
    assert.match(lock[0], /aria-disabled="true"/);
    assert.match(lock[1], /<svg class="lqt-lockic"/);
    assert.ok(lock[1].includes(soon[lang]), lang);
    assert.doesNotMatch(lock[1], /<a |<button|href=/);
    assert.match(h, /href="planner\.html"/);
    assert.match(h, /class="lqt-week"/);
    assert.equal((h.match(/<li class="lqt-d/g) || []).length, 7);
  }
  assert.match(C.CSS, /\.lqt-lock\{[^}]*dashed/);
});

test("L2 no prices, payment, coins or accounts anywhere in the module's code and text (comments aside)", () => {
  const s = SRC(FILE).replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "$1");
  assert.doesNotMatch(s, /฿|บาท|ราคา|ชำระ|จ่ายเงิน|สมัครสมาชิก|เหรียญ|THB|USD|\$\s?\d|price|pricing|checkout|payment|subscribe|coin|account\.html|login|sign ?in|价格|付款|元|账户|登录/i);
});

test("O1 inert when LQUX.on() is false: no DOM change, no script request; mountToday / todayResult resolve false / null", async () => {
  const w = fakeWindow(false);
  assert.equal(await w.ctx.LQUX.mountToday(w.el), false);
  assert.equal(await w.ctx.LQUX.todayResult(), null);
  assert.equal(w.el.innerHTML, "", "placeholder untouched");
  assert.deepEqual(w.created, []);
  assert.deepEqual(w.appended, []);
  assert.equal(w.listeners.length, 0);
});

test("O2 no LQUX at all (switch file absent): the module creates no LQUX, no DOM and no request", () => {
  const w = fakeWindow(null);
  assert.equal(w.ctx.LQUX, undefined);
  assert.deepEqual(w.created, []);
  assert.deepEqual(w.appended, []);
});

test("O3 no network API, no absolute URL, no third party; loads only its listed same-origin scripts", () => {
  const s = SRC(FILE);
  assert.doesNotMatch(s, /\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|https?:\/\/|\/\/[a-z0-9-]+\.[a-z]{2,}\//i);
  for (const v of Object.values(load().DEPS)) assert.match(v, /^(?:i18n\/)?[a-z0-9-]+\.js\?v=\d+$/);
});

test("O4 no page runs lensiq-ux-today.js as a plain script (lazy only: loaded by the hub when LQUX.on())", () => {
  for (const p of fs.readdirSync(ROOT).filter(f => f.endsWith(".html"))) {
    for (const m of SRC(p).matchAll(/<script\b[^>]*lensiq-ux-today\.js[^>]*>/g)) assert.match(m[0], /type="text\/lq-lazy"/, p);
  }
});

test("H1 hooks: mountToday renders the card and the result; todayResult = today's card; todayReveal awaited before opening; open event", async () => {
  const w = fakeWindow(true);
  const UX = w.ctx.LQUX;
  assert.equal(typeof UX.mountToday, "function");
  assert.equal(typeof UX.todayResult, "function");
  assert.ok("todayReveal" in UX);
  const today = TR.dailyCard(new Date());
  const res = await UX.todayResult();
  assert.equal(res.id, today.id);
  assert.equal(res.day, TR.dayKey(new Date()));
  assert.equal(res.name, today.th);
  assert.equal(res.general, today.upright.general);
  assert.equal(res.advice, today.advice);
  assert.equal(res.open, false);
  assert.equal(typeof res.line, "string");
  const m = await UX.mountToday(w.el);
  assert.equal(m.id, today.id);
  assert.match(w.el.innerHTML, /class="lqt"/);
  assert.ok(w.el.innerHTML.includes("เร็วๆ นี้"));
  let seen = null;
  UX.todayReveal = r => { seen = r; return Promise.resolve(); };
  await w.click();
  assert.equal(seen && seen.id, today.id, "S2 hook got the result before opening");
  assert.equal(JSON.parse(w.ls.get("lq-ux-today")).open, true);
  assert.ok(w.events.includes("lqux:today-open"));
  assert.ok(w.el.innerHTML.includes(esc(today.upright.general)));
  // reopening (a new page) the same day shows the same opened card
  const w2 = fakeWindow(true, w.ls);
  const r2 = await w2.ctx.LQUX.todayResult();
  assert.equal(r2.open, true); assert.equal(r2.id, today.id);
});

test("T1 EN / ZH text has no Thai; TH / EN / ZH have the same keys; every key listed in docs/UX-TEXT-DRAFTS-S4.md marked DRAFT", () => {
  const C = load();
  const keys = Object.keys(C.TH).sort();
  for (const lang of ["en", "zh"]) {
    assert.deepEqual(Object.keys(C.DICT[lang]).sort(), keys, lang);
    for (const [k, v] of Object.entries(C.DICT[lang])) assert.doesNotMatch(v, THAI, `${lang} ${k}`);
  }
  for (const lang of ["en", "zh"]) for (const d of DATES.slice(0, 60)) assert.doesNotMatch(C.dayLine(PL, d, lang).text, THAI);
  for (const lang of ["en", "zh"]) {
    const h = C.html(MODEL(lang)).replace(/(?:alt|aria-label)="[^"]*"/g, "");
    assert.doesNotMatch(h.replace(/<[^>]+>/g, " "), THAI, lang);
  }
  const doc = SRC("docs/UX-TEXT-DRAFTS-S4.md");
  assert.match(doc, /DRAFT/);
  for (const k of keys) assert.ok(doc.includes("`" + k + "`"), k);
});

test("V1 lazily loaded scripts carry the same ?v as tarot.html / planner.html", () => {
  const D = load().DEPS;
  const vOf = (page, name) => {
    const m = new RegExp(`src="${name.replace(/[.]/g, "\\.")}\\?v=(\\d+)"`).exec(SRC(page));
    return m && +m[1];
  };
  const v = s => +/\?v=(\d+)$/.exec(s)[1];
  assert.equal(v(D.tarotKb), vOf("tarot.html", "tarot-kb.js"));
  assert.equal(v(D.tarot), vOf("tarot.html", "tarot.js"));
  assert.equal(v(D.horoscope), vOf("planner.html", "horoscope.js"));
  assert.equal(v(D.planner), vOf("planner.html", "lensiq-planner.js"));
  assert.equal(v(D.zhKb), vOf("tarot.html", "i18n/zh-kb-tarot.js"));
  assert.equal(v(D.enKb), v(D.zhKb), "lensiq-i18n.js fetches en-kb-* with the zh-kb-* ?v");
});

function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]); }

/** a minimal browser: LQUX with on() = onState (null = no LQUX), deps preloaded as globals, a placeholder [data-lqux-today] */
function fakeWindow(onState, lsMap) {
  const created = [], appended = [], listeners = [], events = [];
  const ls = lsMap || new Map();
  let clickFn = null;
  const btn = { addEventListener: (t, f) => { if (t === "click") clickFn = f; }, focus() {} };
  const el = {
    _h: "",
    get innerHTML() { return this._h; },
    set innerHTML(v) { this._h = v; },
    querySelector(sel) { return sel === ".lqt-card" && this._h.includes("lqt-card") ? btn : sel === ".lqt" && this._h.includes('class="lqt"') ? {} : null; }
  };
  const document = {
    readyState: "complete",
    head: { appendChild: n => { appended.push(n.tagName || "node"); if (n.onload) setTimeout(n.onload, 0); return n; } },
    createElement: t => { created.push(t); return { tagName: t.toUpperCase() }; },
    getElementById: () => null,
    querySelector: s => (s === "[data-lqux-today]" ? el : null),
    addEventListener: (t) => listeners.push(t),
    dispatchEvent: e => { events.push(e.type); return true; }
  };
  const ctx = {
    console, Math, Date, JSON, String, Number, Array, Object, Promise, Error, setTimeout,
    document,
    localStorage: { getItem: k => (ls.has(k) ? ls.get(k) : null), setItem: (k, v) => ls.set(k, String(v)), removeItem: k => ls.delete(k) },
    location: { href: "" },
    addEventListener: t => listeners.push(t),
    CustomEvent: function (type, o) { this.type = type; this.detail = o && o.detail; }
  };
  ctx.window = ctx; ctx.globalThis = ctx;
  if (onState !== null) ctx.LQUX = { on: () => onState };
  if (onState === true) {
    vm.runInNewContext(SRC("tarot-kb.js"), ctx);
    vm.runInNewContext(SRC("tarot.js"), ctx);
    vm.runInNewContext(SRC("horoscope.js"), ctx);
    vm.runInNewContext(SRC("lensiq-planner.js"), ctx);
  }
  const preCreated = created.length, preAppended = appended.length;
  vm.runInNewContext(SRC(FILE), ctx);
  void preCreated; void preAppended;
  return {
    ctx, el, created, appended, listeners, events, ls,
    async click() { assert.ok(clickFn, "card button bound"); clickFn(); await new Promise(r => setTimeout(r, 5)); }
  };
}
