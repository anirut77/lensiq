"use strict";
// tests/unit/booth-readiness-1204.test.js — owner entry 54, queue item 4 (booth readiness, 2026-12-04). Stricter only, built behind
// the AI switch (customer AI stays OFF; no LENSIQ_API_BASE = no consent box, nothing sent). No network, no real AI call.
//   A  one tick = one reading in kiosk / booth: a tick given but not used (the customer walks away, idle reset, kiosk exit)
//      is gone when the page resets for the next person (palm, faceread, numbers); a personal device is untouched
//   B  LENSIQ_SHARED_DEVICE is true on the booth pages in lensiq-config.js (a deployment can still pre-set it)
//   C  lensiq-report.js: a reading read back from the page on a shared device is labelled "unknown", never "local"
//      (the tick was used up, so hasConsent() is false although the writing assistant may have written the reading)
//   D  one ?v= per script across every html page, preload tag and script loader, and a script loaded by a loader is never
//      older than the page's own tag (lensiq-plate.js: medicine.js v3 vs html v5)
//   Decision (entry 54 d): lensiq-demo.js (v1, 11 pages) and gate.css (v4, gate-notice.html) had COMMENT-ONLY edits on 2026-12-03; a cached
//   copy differs only in a comment, so they are NOT bumped (a bump would re-download them on every page for no behaviour change).
const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const { readFileSync, readdirSync } = require("node:fs");
const { join } = require("node:path");

const ROOT = join(__dirname, "..", "..");
const read = f => readFileSync(join(ROOT, f), "utf8");
const FA_SRC = read("fortune-ai.js");

function fakeDoc(bodyClass) {
  const node = (tag) => {
    const n = {
      tag, children: [], attrs: {}, className: "", style: {}, _text: "", checked: false, type: "", parent: null, _ls: {},
      set textContent(v) { this._text = String(v); this.children = []; }, get textContent() { return this._text + this.children.map(c => c.textContent).join(" "); },
      appendChild(c) { c.parent = n; n.children.push(c); return c; },
      setAttribute(k, v) { n.attrs[k] = String(v); }, removeAttribute(k) { delete n.attrs[k]; }, getAttribute(k) { return n.attrs[k] ?? null; },
      addEventListener(ev, f) { (n._ls[ev] = n._ls[ev] || []).push(f); },
      dispatch(ev) { (n._ls[ev] || []).forEach(f => f({ target: n })); },
      querySelector(sel) {
        const want = sel.replace(/^\./, "");
        const walk = x => { for (const c of x.children || []) { if (c.className === want) return c; const r = walk(c); if (r) return r; } return null; };
        return walk(n);
      },
      querySelectorAll() { return []; },
      remove() { if (n.parent) n.parent.children = n.parent.children.filter(c => c !== n); },
      get isConnected() { return true; },
      get ownerDocument() { return doc; }
    };
    return n;
  };
  const body = node("body"); body.className = bodyClass || "";
  Object.defineProperty(body, "classList", { value: { contains: c => body.className.split(/\s+/).includes(c) } });
  const doc = {
    createElement: node, createTextNode: t => ({ tag: "#text", textContent: String(t) }), getElementById: () => null,
    head: node("head"), body, documentElement: node("html"), readyState: "complete", addEventListener() {}
  };
  return doc;
}
function memStore(init) {
  const m = new Map(Object.entries(init || {}));
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), map: m };
}
function load({ storage, bodyClass = "" } = {}) {
  const calls = [], doc = fakeDoc(bodyClass);
  const win = {
    document: doc, setTimeout, clearTimeout, console, LENSIQ_API_BASE: "https://api.example.test", LQI18N: { lang: "th" },
    location: { hostname: "localhost", protocol: "http:", href: "http://localhost/palm.html", pathname: "/palm.html", search: "" },
    localStorage: storage || memStore(),
    fetch: async (u, init) => {
      calls.push({ url: String(u), method: (init && init.method) || "GET" });
      if (String(u).endsWith("/api/fortune/status")) return { ok: true, json: async () => ({ enabled: true, model: "synthetic" }) };
      return { ok: false, status: 503, json: async () => ({}) };
    }
  };
  win.window = win;
  vm.runInContext(FA_SRC, vm.createContext(win));
  const FA = win.FortuneAI;
  return {
    FA, doc, calls, posts: () => calls.filter(c => c.method === "POST" && /\/api\/fortune$/.test(c.url)).length,
    read: () => FA.interpret({ domain: "numbers", lang: "th", subject: {}, facts: [] }, { useAI: FA.hasConsent(), lang: "th" }).catch(() => null),
    box: async () => { const c = doc.createElement("div"); const el = await FA.consentControl(c, {}); return el.children.find(x => x.tag === "input"); }
  };
}

test("A1 shared device: an unused tick is cleared by FortuneAI.clearSharedTick(): box unticked, nothing sent for the next person", async () => {
  const t = load({ bodyClass: "pl-kiosk" });
  assert.equal(typeof t.FA.clearSharedTick, "function", "FortuneAI.clearSharedTick exists");
  const cb = await t.box();
  cb.checked = true; cb.dispatch("change");
  assert.equal(t.FA.hasConsent(), true, "the tick counts before the reset");
  t.FA.clearSharedTick();
  assert.equal(cb.checked, false, "the box is unticked");
  assert.equal(t.FA.hasConsent(), false, "no consent left for the next person");
  await t.read(); assert.equal(t.posts(), 0, "the next reading sends nothing");
});

test("A2 personal device: clearSharedTick() leaves the remembered consent and the box alone", async () => {
  const storage = memStore({ "fa-consent": "1" });
  const t = load({ storage });
  const cb = await t.box();
  assert.equal(cb.checked, true);
  t.FA.clearSharedTick();
  assert.equal(storage.getItem("fa-consent"), "1", "stored consent untouched");
  assert.equal(cb.checked, true, "box untouched");
  assert.equal(t.FA.hasConsent(), true);
});

for (const [file, fn, cls] of [["palm.js", "reset", "pl-kiosk"], ["faceread.js", "reset", "fr-kiosk"], ["numbers.js", "reset", "nm-kiosk"]]) {
  test(`A3 ${file}: reset() and leaving kiosk mode clear the unused tick (before the kiosk class is dropped)`, () => {
    const src = read(file);
    const i = src.indexOf("function " + fn + "()"); assert.ok(i > 0, "reset found");
    const body = src.slice(i, src.indexOf("\n  }", i));
    assert.match(body, /clearSharedTick/, file + " reset() clears the shared-device tick");
    const k = src.indexOf("function setKiosk(on)"); assert.ok(k > 0);
    const sk = src.slice(k, src.indexOf("\n  }", k));
    const clr = sk.indexOf("clearSharedTick"), tog = sk.indexOf("classList.toggle(\"" + cls + "\"");
    assert.ok(clr > -1 && tog > -1 && clr < tog, file + " setKiosk clears the tick before the class changes (the shared-device test reads that class)");
  });
}

test("B LENSIQ_SHARED_DEVICE is true on the booth pages; other pages keep the default (false unless a deployment sets it)", () => {
  const cfg = read("lensiq-config.js");
  const run = (pathname, pre) => {
    const document = { documentElement: { lang: "th" }, addEventListener() {}, readyState: "complete", body: null, querySelector() { return null; }, getElementById() { return null; } };
    const win = { location: { pathname, search: "", hostname: "example.test" }, document, addEventListener() {}, localStorage: memStore(), console };
    if (pre !== undefined) win.LENSIQ_SHARED_DEVICE = pre;
    win.window = win;
    try { vm.runInContext(cfg, vm.createContext(win)); } catch (e) { /* only the assignment matters */ }
    return win.LENSIQ_SHARED_DEVICE;
  };
  assert.equal(run("/booth.html"), true);
  assert.equal(run("/photobooth.html"), true);
  assert.equal(run("/index.html"), false, "a personal-device page: default false");
  assert.equal(run("/index.html", true), true, "a deployment can pre-set it true");
  assert.doesNotMatch(cfg, /LENSIQ_SHARED_DEVICE\s*=\s*false\s*;/, "never forced off");
});

test("C lensiq-report.js: a reading read back from the page on a shared device is 'unknown', not 'local'", () => {
  const src = read("lensiq-report.js");
  const i = src.indexOf("res.source = prev");
  const stmt = src.slice(i, src.indexOf(";", src.indexOf('"unknown"', i)));
  assert.match(stmt, /sharedDevice/, "asks FortuneAI whether the device is shared");
  assert.ok(stmt.indexOf("sharedDevice") < stmt.indexOf('"local"'), "the shared-device check comes before the 'local' fallback");
  assert.ok(stmt.indexOf('"ai"') < stmt.indexOf("sharedDevice"), "an AI badge on the page still wins");
});

test("D one ?v= per script across html tags, preloads and script loaders; a loader never loads an older file than the page tag", () => {
  const seen = {};
  const add = (file, v, where) => ((seen[file] = seen[file] || {})[v] = (seen[file][v] || []).concat(where));
  for (const f of readdirSync(ROOT).filter(x => x.endsWith(".html"))) {
    const html = read(f);
    for (const m of html.matchAll(/(?:<script\b[^>]*\ssrc|<link\b[^>]*\shref)="(lensiq-plate\.js)\?v=(\d+)"/g)) add(m[1], m[2], f);
  }
  for (const f of readdirSync(ROOT).filter(x => x.endsWith(".js"))) for (const m of read(f).matchAll(/["'](lensiq-plate\.js)\?v=(\d+)["']/g)) add(m[1], m[2], f);
  const v = Object.keys(seen["lensiq-plate.js"]);
  assert.equal(v.length, 1, "lensiq-plate.js versions in use: " + JSON.stringify(seen["lensiq-plate.js"]));
  assert.ok(Number(v[0]) > 5, "the one version exceeds both old ones (html 5, medicine.js 3): v" + v[0]);
});
