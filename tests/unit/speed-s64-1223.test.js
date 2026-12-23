"use strict";
// tests/unit/speed-s64-1223.test.js — FIXED TEST SET, slot S64 (owner entry 200 item 4, mobile speed), on main 239d7a4a.
// Written and locked (~/LENSIQ-field/evals/speed-s64-1223/, evals-locks/speed-s64-1223.sha256) BEFORE the code change.
// Measured (docs: ~/Desktop/LENSIQ-review/speed-s64-2026-12-23.md): under ?beta=1 the "no period method" line of tarot / dream (and
// every page that carries <p data-lq-period-none hidden>) was unhidden only at DOMContentLoaded and became the LCP element at
// about 2.2 s (EN 2.4 s) against 0.9 s without it. The element is already parsed when fortune-period.js runs, so it is shown at
// once and again at DOMContentLoaded and on lq-lang.
//   1  fortune-period.js: while the document is still loading, an element that is already in the DOM is filled and shown AT ONCE;
//      the DOMContentLoaded and lq-lang handlers stay (late elements, language change)
//   2  the switch stays the only gate: with LENSIQ_FORTUNE_PERIOD off nothing is filled or shown, before or after DOMContentLoaded
//   3  after DOMContentLoaded or when the document is not loading: unchanged (filled and shown)
//   4  cache: the nine pages that load fortune-period.js name ONE url for it (preload + script) and it is ?v=7
//   5  privacy / budget guards of the speed pass stay: sw.js does not name deep/; fortune-deep.js fetches only after a reading
//      (no fetch at load), and no page preloads a deep/ file
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");

function sandbox({ readyState, on }) {
  const els = [{ hidden: true, textContent: "", _k: "draw", getAttribute() { return this._k; } }];
  const handlers = { dcl: [], win: {} };
  const doc = { readyState, documentElement: { lang: "th" },
    querySelectorAll: sel => (/data-lq-period-none/.test(sel) ? els : []),
    addEventListener: (t, f) => { if (t === "DOMContentLoaded") handlers.dcl.push(f); } };
  const win = { document: doc, LENSIQ_FORTUNE_PERIOD: on, addEventListener: (t, f) => { handlers.win[t] = f; }, Math, Date };
  win.window = win;
  vm.runInNewContext(read("fortune-period.js"), win, { filename: "fortune-period.js" });
  return { els, handlers, doc };
}

test("1 loading: an element already in the DOM is filled and shown at once; DOMContentLoaded and lq-lang handlers stay", () => {
  const s = sandbox({ readyState: "loading", on: true });
  assert.equal(s.els[0].hidden, false, "shown at script run, not at DOMContentLoaded");
  assert.ok(s.els[0].textContent.length > 10, "filled with the no-method line");
  assert.equal(s.handlers.dcl.length, 1, "DOMContentLoaded handler kept");
  assert.equal(typeof s.handlers.win["lq-lang"], "function", "lq-lang handler kept");
  s.els[0].hidden = true; s.els[0].textContent = "";
  s.handlers.dcl[0]();
  assert.equal(s.els[0].hidden, false, "the DOMContentLoaded pass still fills late elements");
});

test("2 switch off: nothing is filled or shown at any time", () => {
  const s = sandbox({ readyState: "loading", on: false });
  assert.equal(s.els[0].hidden, true); assert.equal(s.els[0].textContent, "");
  s.handlers.dcl.forEach(f => f());
  assert.equal(s.els[0].hidden, true); assert.equal(s.els[0].textContent, "");
});

test("3 not loading: filled and shown once, as before", () => {
  const s = sandbox({ readyState: "interactive", on: true });
  assert.equal(s.els[0].hidden, false); assert.ok(s.els[0].textContent.length > 10);
});

test("4 cache: the nine pages name fortune-period.js?v=7 in preload and script, one url each", () => {
  const pages = fs.readdirSync(ROOT).filter(f => f.endsWith(".html") && /fortune-period\.js/.test(read(f)));
  assert.equal(pages.length, 9, "pages: " + pages.join(","));
  for (const f of pages) {
    const urls = [...read(f).matchAll(/["'](fortune-period\.js[^"']*)["']/g)].map(m => m[1]);
    assert.ok(urls.length >= 1, f);
    assert.deepEqual([...new Set(urls)], ["fortune-period.js?v=7"], f);
  }
});

test("5 guards: deep/ is never precached or preloaded, and fortune-deep.js does not fetch at load", () => {
  assert.doesNotMatch(read("sw.js"), /deep\//, "sw.js names deep/");
  for (const f of fs.readdirSync(ROOT).filter(f => f.endsWith(".html"))) assert.doesNotMatch(read(f), /(preload|prefetch)[^>]*deep\//, f);
  const src = read("fortune-deep.js");
  assert.match(src, /function get\(rel\)/);
  assert.doesNotMatch(src, /^\s*get\(/m, "no top-level get() call: the fetch starts from draw() after a reading");
});
