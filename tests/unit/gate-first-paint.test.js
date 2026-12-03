"use strict";
// tests/unit/gate-first-paint.test.js — load structure of parking.html and village.html for the gate S2 first paint
// (target <= 3000 ms on the emulated mid-range phone profile, measured by the locked harness tools/gate-s2.mjs; this file
// checks structure only). The CSP <meta> turns off Chrome's preload scanner, so scripts were fetched one round trip after
// another (first paint 4780 / 4908 ms, run s2-2026-12-02T21-36-25-542Z). Fix, same approach as gate.html:
//   1. gate.css is inline and verbatim (no render-blocking stylesheet request besides styles.css);
//   2. every script the parser runs before <main> is preloaded once in <head>, before the first script tag;
//   3. every script after </main> is preloaded once, after </main> and before the first of them (after the first paint);
//   4. plain parser-run script tags only; lensiq-demo.js first in <head> (it replaces storage before anything runs), nav.js and
//      the dictionaries before <main>; the demo sample data (lensiq-demo-data.js, i18n/zh-demo.js; ?demo=1 only) moved from
//      <head> to the first scripts after </main>, still before every page script; the other scripts keep their order; the page
//      script last; no preload names a model; no preload without its script.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const MODEL_RE = /(\.(onnx|ort|tflite|task|wasm|pb|traineddata)(\?|#|$))|(vendor\/models\/)/i;

for (const [page, dict, main] of [["parking.html", "i18n/zh-gate-parking.js", "parking.js"], ["village.html", "i18n/zh-gate-village.js", "village.js"]]) {
  test(`${page}: gate.css inline and verbatim, scripts preloaded around <main>, script order unchanged`, () => {
    const html = read(page);
    assert.ok(!/<link rel="stylesheet" href="gate\.css/.test(html), "no gate.css request");
    assert.ok(html.includes("<style>\n" + read("gate.css") + "</style>"), "gate.css inline, byte for byte");
    const headEnd = html.indexOf("</head>"), mainAt = html.indexOf("<main class="), mainEnd = html.lastIndexOf("</main>");
    const tags = [...html.matchAll(/<script\b([^>]*)><\/script>/g)].map(m => ({ at: m.index, attrs: m[1], src: (/\ssrc="([^"]+)"/.exec(m[1]) || [])[1] }));
    for (const t of tags) assert.equal(t.attrs.trim(), `src="${t.src}"`, "plain parser-run tag: " + t.attrs);
    const pre = [...html.matchAll(/<link rel="preload" as="script" href="([^"]+)">/g)].map(m => ({ href: m[1], at: m.index }));
    const early = tags.filter(t => t.at < mainAt).map(t => t.src), late = tags.filter(t => t.at > mainEnd).map(t => t.src);
    assert.equal(tags.length, early.length + late.length, "no script inside <main>");
    assert.ok(early[0].startsWith("lensiq-demo.js"), "lensiq-demo.js runs first");
    assert.ok(early.some(s => s.startsWith("nav.js")) && early.some(s => s.startsWith(dict)), "nav.js and the page dictionary before <main>");
    assert.ok(late[late.length - 1].startsWith(main), "page script last");
    assert.ok(late[0].startsWith("lensiq-demo-data.js") && late[1].startsWith("i18n/zh-demo.js"), "demo sample data first after </main>");
    assert.ok(!early.some(s => /demo-data|zh-demo/.test(s)), "demo sample data not before the first paint");
    const firstScript = tags[0].at, firstLate = tags.find(t => t.at > mainEnd).at;
    for (const s of early) {
      const p = pre.filter(x => x.href === s);
      assert.equal(p.length, 1, "preloaded once: " + s);
      assert.ok(p[0].at < firstScript && p[0].at < headEnd, "early preload in <head> before the first script: " + s);
    }
    for (const s of late) {
      const p = pre.filter(x => x.href === s);
      assert.equal(p.length, 1, "preloaded once: " + s);
      assert.ok(p[0].at > mainEnd && p[0].at < firstLate, "late preload after </main>, before the first late script: " + s);
    }
    for (const p of pre) {
      assert.ok(early.includes(p.href) || late.includes(p.href), "preload without its script: " + p.href);
      assert.ok(!MODEL_RE.test(p.href), "model preloaded: " + p.href);
    }
  });
}
