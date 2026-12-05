"use strict";
// tests/unit/booth-readiness-1204.test.js — owner entry 54, queue item 4 (booth readiness, 2026-12-04). Stricter only, built behind
// the AI switch (customer AI stays OFF; no LENSIQ_API_BASE = no consent box, nothing sent). No network, no real AI call.
//   A  one tick = one reading in kiosk / booth: a tick given but not used (the customer walks away, idle reset, kiosk exit)
//      is gone when the page resets for the next person (palm, faceread, numbers); a personal device is untouched
//   B  LENSIQ_SHARED_DEVICE is NOT forced by lensiq-config.js (booth.html / photobooth.html do not load fortune-ai.js, the fortune booth is the
//      kiosk button / ?kiosk / ?booth); the flag and the switches are documented in docs/CONFIG-NOTES.md
//   A4 fengshui has its own #fsConsent: resetAll() (also the idle timeout) and setKiosk() untick it and drop the shared tick
//   A5 leaving kiosk on a device with stored consent: the box shows the stored consent again (box and consent agree)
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
    assert.ok(sk.indexOf("clearSharedTick", tog) > tog, file + " setKiosk syncs the box again after the class changed (box and consent agree)");
  });
}

test("B lensiq-config.js does not force LENSIQ_SHARED_DEVICE; CONFIG-NOTES documents the flag and how the fortune booth is switched on", () => {
  assert.doesNotMatch(read("lensiq-config.js"), /LENSIQ_SHARED_DEVICE/, "no no-op pathname line, never true site-wide, never false");
  const doc = read("docs/CONFIG-NOTES.md");
  for (const w of ["LENSIQ_SHARED_DEVICE", "?kiosk", "?booth", "clearSharedTick", "idle"]) assert.ok(doc.includes(w), "CONFIG-NOTES mentions " + w);
});

test("A5 stored consent on a device: leaving kiosk shows the stored consent again; entering kiosk shows nothing ticked", async () => {
  const storage = memStore({ "fa-consent": "1" });
  const t = load({ storage });
  const cb = await t.box();
  assert.equal(cb.checked, true, "personal device: remembered tick shown");
  t.doc.body.className = "pl-kiosk"; t.FA.clearSharedTick();
  assert.equal(cb.checked, false, "entered kiosk: unticked, and consent is false (box and consent agree)");
  assert.equal(t.FA.hasConsent(), false);
  t.doc.body.className = ""; t.FA.clearSharedTick();
  assert.equal(t.FA.hasConsent(), true, "left kiosk: the stored consent applies again");
  assert.equal(cb.checked, true, "...and the box shows it");
});

test("A4 fengshui: resetAll() and setKiosk() untick #fsConsent and drop the shared tick; the idle timeout runs resetAll()", () => {
  const src = read("fengshui.js");
  const cut = (head) => { const i = src.indexOf(head); assert.ok(i > 0, head); return src.slice(i, src.indexOf("\n  }", i) + 4); };
  assert.match(src, /idleT = setTimeout\(function \(\) \{[^}]*resetAll\(\)/, "the idle timeout calls resetAll()");
  const els = {}, calls = [];
  const $ = (sel) => (els[sel] = els[sel] || { checked: true, hidden: false, value: "x", innerHTML: "x", reset() {}, setAttribute() {}, style: {} });
  const AI = { clearSharedTick() { calls.push("clear"); } };
  const body = { classList: { toggle() { calls.push("toggle"); } } };
  const mk = new Function("$", "AI", "state", "document", "window", "URL", "refreshAll", "touch", "isKiosk", "cardUrl", "wasFs",
    cut("function resetAll()") + "\n" + cut("function setKiosk(on)") + "\nreturn { resetAll: resetAll, setKiosk: setKiosk };");
  const api = mk($, AI, {}, { body, documentElement: {}, fullscreenElement: null }, { scrollTo() {} }, { revokeObjectURL() {} }, () => {}, () => {}, () => false, null, false);
  api.resetAll();
  assert.equal($("#fsConsent").checked, false, "resetAll unticks #fsConsent");
  assert.ok(calls.includes("clear"), "resetAll drops the shared tick");
  for (const on of [true, false]) {
    $("#fsConsent").checked = true; calls.length = 0;
    api.setKiosk(on);
    assert.equal($("#fsConsent").checked, false, "setKiosk(" + on + ") unticks #fsConsent");
    assert.ok(calls.indexOf("clear") > -1 && calls.indexOf("clear") < calls.indexOf("toggle"), "tick dropped before the class changes");
  }
});

test("C lensiq-report.js: a reading read back from the page on a shared device is 'unknown', not 'local'", () => {
  const src = read("lensiq-report.js");
  const i = src.indexOf("res.source = prev");
  const stmt = src.slice(i, src.indexOf(";", src.indexOf('"unknown"', i)));
  assert.match(stmt, /sharedDevice/, "asks FortuneAI whether the device is shared");
  assert.ok(stmt.indexOf("sharedDevice") < stmt.indexOf('"local"'), "the shared-device check comes before the 'local' fallback");
  assert.ok(stmt.indexOf('"ai"') < stmt.indexOf("sharedDevice"), "an AI badge on the page still wins");
});

test("D one ?v= per script across html tags, preloads and loaders, for every script touched; > both old versions where they differed", () => {
  const seen = {};
  const add = (file, v, where) => ((seen[file] = seen[file] || {})[v] = (seen[file][v] || []).concat(where));
  const TOUCHED = ["lensiq-plate.js", "lensiq-merit-lint.js", "lensiq-config.js", "nav.js", "lensiq-report.js", "fortune-ai.js", "fengshui.js",
    "palm.js", "numbers.js", "faceread.js", "lensiq-i18n.js", "i18n/zh-common.js"];
  const re = new RegExp("[\"'/ ](" + TOUCHED.map(x => x.replace(/[./]/g, "\\$&")).join("|") + ")\\?v=(\\d+)", "g");
  const files = readdirSync(ROOT).filter(x => x.endsWith(".html") || x.endsWith(".js"));
  for (const f of files) for (const m of read(f).matchAll(re)) add(m[1], m[2], f);
  for (const [name, vs] of Object.entries(seen)) {
    if (name === "palm.js" || name === "numbers.js" || name === "faceread.js") continue; // page scripts: pages carry other files of the same name (lensiq-palm.js ...), checked by walkfix-cp
    assert.equal(Object.keys(vs).length, 1, name + " versions in use: " + JSON.stringify(Object.fromEntries(Object.entries(vs).map(([v, w]) => [v, w.slice(0, 3)]))));
  }
  assert.ok(Number(Object.keys(seen["lensiq-plate.js"])[0]) > 5, "lensiq-plate.js exceeds both old ones (html 5, medicine.js 3)");
  assert.ok(Number(Object.keys(seen["lensiq-merit-lint.js"])[0]) > 2, "lensiq-merit-lint.js exceeds both old ones (faceread.html 1, nav.js 2)");
});
