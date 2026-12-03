"use strict";
// tests/unit/ai-consent-246.test.js — owner inbox entry 37, answer 246 ก (assistant, 2026-12-03): the consent to the fortune
// writing assistant (fortune-ai.js, "fa-consent") is asked again on every new reading in kiosk / booth mode and on a fresh
// page load there; it is remembered per device (localStorage) only on personal (non-kiosk) devices. Built behind the existing
// AI switch: customer AI stays OFF (no LENSIQ_API_BASE = no status request, no consent box, nothing sent). Stricter only: the
// consent step is never skipped; a personal device behaves exactly as before.
// Locked BEFORE the change (evals-locks/ai-consent-246.sha256, ~/LENSIQ-field/evals/ai-consent-246/). No network: every fetch
// is a recording stub; the "AI" answers are synthetic. TH / EN / ZH (the writing assistant is Thai-only; EN / ZH never send).
//   C1 personal device: a tick is remembered on the device (localStorage "fa-consent" = "1"), survives a fresh page load, and
//      two Thai readings in a row both go to the writing assistant (unchanged); EN / ZH send nothing (unchanged)
//   C2 shared device (any "<xx>-kiosk" body class of the fortune pages, ?kiosk, ?booth, LENSIQ_SHARED_DEVICE): a consent
//      remembered earlier on the device is NOT used: hasConsent() false, the box starts unticked, a reading sends nothing
//   C3 shared device: a tick covers ONE reading: it is not written to localStorage, the next reading sends again only after a
//      new tick, and the box is unticked once the reading has used it
//   C4 shared device: a page passing useAI:true without a fresh tick sends nothing
//   C5 shared device, fresh page load: a tick given before the reload is gone
//   C6 shared device: the consent box says, in TH / EN / ZH, that the tick covers this reading only and is not kept; a personal
//      device shows no such line
//   C7 the AI switch is untouched: with no LENSIQ_API_BASE (customer default) there is no consent box and no request at all,
//      kiosk or not, even with a tick
//   C8 fengshui (its own checkbox): on a shared device the tick is used for one reading and the box is cleared after it
const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");

const ROOT = join(__dirname, "..", "..");
const FA_SRC = readFileSync(join(ROOT, "fortune-ai.js"), "utf8");
const LANGS = ["th", "en", "zh"];
const KIOSK_CLASSES = ["fk-kiosk", "fr-kiosk", "pl-kiosk", "hs-kiosk", "nm-kiosk", "tr-kiosk", "fs-kiosk", "pb-kiosk"];

function fakeDoc(bodyClass) {
  const node = (tag) => {
    const n = {
      tag, children: [], attrs: {}, className: "", style: {}, _text: "", checked: false, type: "", parent: null, _ls: {},
      set textContent(v) { this._text = String(v); this.children = []; }, get textContent() { return this._text + this.children.map(c => c.textContent).join(" "); },
      appendChild(c) { c.parent = n; n.children.push(c); return c; },
      setAttribute(k, v) { n.attrs[k] = String(v); }, removeAttribute(k) { delete n.attrs[k]; }, getAttribute(k) { return n.attrs[k] ?? null; },
      addEventListener(ev, f) { (n._ls[ev] = n._ls[ev] || []).push(f); },
      dispatch(ev) { (n._ls[ev] || []).forEach(f => f({ target: n })); },
      querySelector(sel) { const want = sel.replace(/^\./, ""); const walk = x => { for (const c of x.children || []) { if (c.className === want) return c; const r = walk(c); if (r) return r; } return null; }; return walk(n); },
      querySelectorAll() { return []; },
      remove() { if (n.parent) n.parent.children = n.parent.children.filter(c => c !== n); },
      get isConnected() { return true; },
      get ownerDocument() { return doc; }
    };
    return n;
  };
  const body = node("body"); body.className = bodyClass || "";
  Object.defineProperty(body, "classList", { value: { contains: c => body.className.split(/\s+/).includes(c) } });
  const doc = { createElement: node, createTextNode: t => ({ tag: "#text", textContent: String(t) }), getElementById: () => null, head: node("head"), body, documentElement: node("html"), readyState: "complete", addEventListener() {} };
  return doc;
}
function memStore(init) {
  const m = new Map(Object.entries(init || {}));
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), map: m };
}
/** a page load: fortune-ai.js in a fresh context; the storage object is passed in so it can outlive the "page" */
function load({ storage, bodyClass = "", search = "", base = "https://api.example.test", lang = "th", shared } = {}) {
  const calls = [];
  const doc = fakeDoc(bodyClass);
  const win = {
    document: doc, setTimeout, clearTimeout, console,
    location: { hostname: "localhost", protocol: "http:", href: "http://localhost/tarot.html" + search, pathname: "/tarot.html", search },
    localStorage: storage || memStore(),
    LQI18N: { lang },
    fetch: async (u, init) => {
      calls.push({ url: String(u), method: (init && init.method) || "GET" });
      if (String(u).endsWith("/api/fortune/status")) return { ok: true, json: async () => ({ enabled: true, model: "synthetic" }) };
      return { ok: false, status: 503, json: async () => ({}) };
    }
  };
  if (base !== undefined) win.LENSIQ_API_BASE = base;
  if (shared !== undefined) win.LENSIQ_SHARED_DEVICE = shared;
  win.window = win;
  vm.runInContext(FA_SRC, vm.createContext(win));
  const FA = win.FortuneAI;
  return {
    win, doc, FA, calls,
    posts: () => calls.filter(c => c.method === "POST" && /\/api\/fortune$/.test(c.url)).length,
    /** a reading as the pages ask for it: useAI = FA.hasConsent() */
    read: (l) => FA.interpret({ domain: "numbers", lang: l || lang, subject: {}, facts: [] }, { useAI: FA.hasConsent(), lang: l || lang }).catch(() => null),
    box: async () => { const c = doc.createElement("div"); const el = await FA.consentControl(c, {}); return { c, el, cb: el ? el.children.find(x => x.tag === "input") : null }; }
  };
}
const SHARED_SETUPS = KIOSK_CLASSES.map(c => ({ bodyClass: c })).concat([{ search: "?kiosk" }, { search: "?kiosk=1" }, { search: "?booth" }, { search: "?x=1&booth=1" }, { shared: true }]);

test("C1 personal device: the tick is remembered per device and used for every Thai reading (unchanged); EN / ZH send nothing", async () => {
  const storage = memStore();
  const a = load({ storage });
  const { cb } = await a.box();
  assert.ok(cb && cb.checked === false, "box starts unticked");
  cb.checked = true; cb.dispatch("change");
  assert.equal(storage.getItem("fa-consent"), "1", "remembered on the device");
  await a.read(); await a.read();
  assert.equal(a.posts(), 2, "two readings, two sends (personal device unchanged)");
  const b = load({ storage });
  assert.equal(b.FA.hasConsent(), true, "a fresh page load on a personal device keeps the consent");
  const bx = await b.box(); assert.equal(bx.cb.checked, true, "box shows the remembered tick");
  await b.read(); assert.equal(b.posts(), 1);
  for (const l of ["en", "zh"]) { const c = load({ storage, lang: l }); await c.read(l); await c.read(l); assert.equal(c.posts(), 0, l + ": the writing assistant is Thai-only"); }
  b.FA.setConsent(false); assert.equal(storage.getItem("fa-consent"), "0", "withdraw still works");
});

for (const s of SHARED_SETUPS) {
  const name = JSON.stringify(s);
  test(`C2 shared device ${name}: a consent remembered earlier on the device is not used`, async () => {
    for (const lang of LANGS) {
      const storage = memStore({ "fa-consent": "1" });
      const t = load(Object.assign({ storage, lang }, s));
      assert.equal(t.FA.hasConsent(), false, lang + ": hasConsent");
      const { cb } = await t.box();
      assert.ok(cb, lang + ": the consent step is shown (AI switch on in this test)");
      assert.equal(cb.checked, false, lang + ": box starts unticked");
      await t.read(lang); await t.read(lang);
      assert.equal(t.posts(), 0, lang + ": nothing sent without a tick on this reading");
      assert.equal(storage.getItem("fa-consent"), "1", lang + ": the personal setting on the device is left as it was");
    }
  });

  test(`C3/C4 shared device ${name}: one tick = one reading; never stored; the box is cleared after use`, async () => {
    const storage = memStore();
    const t = load(Object.assign({ storage }, s));
    const { cb } = await t.box();
    cb.checked = true; cb.dispatch("change");
    assert.equal(storage.getItem("fa-consent"), null, "not written to the device");
    assert.equal(t.FA.hasConsent(), true, "this reading may use it");
    await t.read();
    assert.equal(t.posts(), 1, "the ticked reading is sent");
    assert.equal(t.FA.hasConsent(), false, "used up by that reading");
    assert.equal(cb.checked, false, "the box is unticked for the next reading");
    await t.read();
    assert.equal(t.posts(), 1, "the next reading is not sent without a new tick");
    await t.FA.interpret({ domain: "numbers", lang: "th", subject: {}, facts: [] }, { useAI: true }).catch(() => null);
    assert.equal(t.posts(), 1, "C4 useAI:true from a page without a fresh tick sends nothing");
    cb.checked = true; cb.dispatch("change");
    await t.read();
    assert.equal(t.posts(), 2, "a new tick allows the next reading");
    assert.equal(storage.getItem("fa-consent"), null, "still nothing kept on the device");
    for (const l of ["en", "zh"]) { cb.checked = true; cb.dispatch("change"); await t.read(l); assert.equal(t.posts(), 2, l + ": nothing sent"); assert.equal(t.FA.hasConsent(), false, l + ": the tick is used up by that reading"); }
  });

  test(`C5 shared device ${name}: a fresh page load asks again`, async () => {
    const storage = memStore();
    const a = load(Object.assign({ storage }, s));
    a.FA.setConsent(true);
    assert.equal(a.FA.hasConsent(), true);
    const b = load(Object.assign({ storage }, s));
    assert.equal(b.FA.hasConsent(), false, "gone after the reload");
    const { cb } = await b.box(); assert.equal(cb.checked, false);
    await b.read(); assert.equal(b.posts(), 0);
  });
}

test("C6 shared device: the consent box says the tick covers this reading only and is not kept (TH / EN / ZH); none on a personal device", async () => {
  const want = { th: /ครั้งนี้/, en: /this reading only/i, zh: /仅.*本次|本次.*仅/ };
  const kept = { th: /ไม่(?:ได้)?(?:บันทึก|เก็บ)/, en: /not (?:saved|kept|stored)/i, zh: /不(?:会)?(?:保存|保留|记住)/ };
  for (const lang of LANGS) {
    const t = load({ bodyClass: "tr-kiosk", lang });
    const { el } = await t.box();
    const txt = el.textContent;
    assert.match(txt, want[lang], lang + ": " + txt);
    assert.match(txt, kept[lang], lang + ": " + txt);
    const p = load({ lang });
    const pe = await p.box();
    assert.doesNotMatch(pe.el.textContent, want[lang], lang + ": no shared-device note on a personal device");
  }
});

test("C7 AI switch untouched: no LENSIQ_API_BASE = no consent box and no request, kiosk or not, even with a tick", async () => {
  for (const s of [{}, { bodyClass: "fk-kiosk" }, { search: "?booth" }]) for (const lang of LANGS) {
    const storage = memStore({ "fa-consent": "1" });
    const t = load(Object.assign({ storage, base: "", lang }, s));
    const { el } = await t.box();
    assert.equal(el, null, lang + " " + JSON.stringify(s) + ": no consent box while AI is off");
    t.FA.setConsent(true);
    await t.read(lang);
    await t.FA.interpret({ domain: "numbers", lang, subject: {}, facts: [] }, { useAI: true, lang }).catch(() => null);
    assert.deepEqual(t.calls, [], lang + " " + JSON.stringify(s) + ": no request at all");
  }
  const cfg = readFileSync(join(ROOT, "lensiq-config.js"), "utf8");
  assert.match(cfg, /window\.LENSIQ_API_BASE = window\.LENSIQ_API_BASE \|\| "";/, "customer config keeps the AI base empty");
  assert.doesNotMatch(cfg, /LENSIQ_SHARED_DEVICE\s*=\s*false/, "nothing in the config switches the shared-device rule off");
});

test("C8 fengshui: on a shared device its own tick covers one reading and the box is cleared after it", () => {
  const src = readFileSync(join(ROOT, "fengshui.js"), "utf8");
  const fn = src.slice(src.indexOf("async function readFortune"), src.indexOf("function mountPeriod"));
  assert.match(fn, /AI\.sharedDevice\(\)/, "readFortune asks FortuneAI whether the device is shared");
  assert.match(fn, /AI\.setConsent\(true\)[\s\S]*AI\.interpret\(/, "on a shared device the tick is handed over for this reading, before the reading");
  assert.match(fn, /AI\.interpret\([\s\S]*\$\("#fsConsent"\)\.checked = false/, "the box is cleared after the reading");
  const outside = src.slice(0, src.indexOf("async function readFortune")) + src.slice(src.indexOf("function mountPeriod"));
  assert.match(outside, /\$\("#fsConsent"\)\.checked = false/, "and on a fresh page load (a tick the browser restores is cleared)");
});
