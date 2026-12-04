"use strict";
// tests/unit/fortune-s2-load.test.js — Fortune acceptance sheet (docs/acceptance/fortune-pages.md row S; README S2: first contentful
// paint <= 3 s and first usable control <= 8 s on the docs/SPEED.md profile), load order of fortune.html (hub) and luckycolor.html.
// Owner entry 63 item 3, branch fortune-s2-speed. Written BEFORE the product change.
// Cause (the same as palm-90 and examlab-s2): the CSP <meta> turns off Chrome's preload scanner, so each page script is fetched only
// when the parser reaches it (one 562 ms round trip each on Fast 3G). On main 1c2d7355 the hub fetched 12 scripts and luckycolor 15
// scripts that way, one after the other, before the first control worked (hub 9.6 s, luckycolor 11.7 s; harness tools/fortune-s2.mjs).
// Guards (structure only; the timing is measured by the locked harness tools/fortune-s2.mjs):
//   1. every script tag of the page and the two files nav.js adds (lensiq-i18n.js and i18n/zh-common.js with nav.js's ?v=) is listed
//      once as <link rel="preload" as="script" href="SAME URL"> in <head>, before the first script tag; no preload without its
//      script; no model file preloaded (the ONNX runtime script of luckycolor is a parser-run page script, so it is preloaded like
//      the others; its .wasm binary is not);
//   2. one ?v= per file: every tag (script and preload) naming the same file uses the same URL;
//   3. the script tags keep their order from main 1c2d7355 exactly (the crisis net, fortune-crisis.js, lensiq-helpline.js and
//      fortune-notice.js, keeps its place before the page code; nothing becomes async, defer or lazy), so preloading changes only
//      when a file is fetched, never when it runs.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const MODEL_RE = /(\.(onnx|ort|tflite|task|wasm|pb|traineddata)(\?|#|$))|(weights_manifest\.json)|(vendor\/models\/)|(-shard\d+)|(model\.json)|(vendor\/tfjs\/)|(face-api)/i;
const base = s => s.split("?")[0];

/** script order on main 1c2d7355 (file names; the ?v= may change with a file, the order may not) */
const ORDER = {
  "fortune.html": ["lensiq-busy.js", "fortune-entry.js", "nav.js", "i18n/zh-fortune.js", "i18n/zh-fortune-hub.js", "i18n/zh-products.js",
    "lensiq-config.js", "lensiq-thai-canon.js", "fortune-notice.js", "lensiq-crashguard.js", "lensiq-helpline.js", "fortune-crisis.js"],
  "luckycolor.html": ["lensiq-busy.js", "nav.js", "i18n/zh-luckycolor.js", "lensiq-config.js", "lensiq-crashguard.js", "lensiq-camera.js",
    "vendor/ort/ort.wasm.min.js", "photobooth-hq.js", "lensiq-luckycolor.js", "lensiq-thai-canon.js", "fortune-notice.js", "lensiq-helpline.js",
    "fortune-crisis.js", "fortune-period.js", "luckycolor.js"],
};

for (const page of Object.keys(ORDER)) {
  const html = read(page);
  const tags = [...html.matchAll(/<script\b([^>]*)><\/script>/g)].map(m => ({ at: m.index, attrs: m[1], src: (/\ssrc="([^"]+)"/.exec(m[1]) || [])[1] || null }))
    .filter(t => t.src);
  const pre = [...html.matchAll(/<link rel="preload" as="script" href="([^"]+)">/g)].map(m => ({ href: m[1], at: m.index }));

  test(page + ": 1. every script and nav.js's two files are preloaded once in <head>, before the first script tag", () => {
    const scripts = tags.map(t => t.src);
    const nav = scripts.find(s => base(s) === "nav.js");
    assert.ok(nav && nav.includes("?"), "nav.js with ?v=");
    const q = nav.slice(nav.indexOf("?"));
    const injected = ["lensiq-i18n.js" + q, "i18n/zh-common.js" + q];
    const hrefs = pre.map(p => p.href);
    const first = tags[0].at, head = html.indexOf("</head>");
    for (const s of scripts.filter(s => !MODEL_RE.test(s))) assert.ok(hrefs.includes(s), "script not preloaded: " + s);
    for (const s of injected) assert.ok(hrefs.includes(s), "nav.js file not preloaded: " + s);
    for (const p of pre) {
      assert.ok(scripts.includes(p.href) || injected.includes(p.href), "preload without a matching script: " + p.href);
      assert.ok(p.at < first && p.at < head, "preload not in <head> before the first script tag: " + p.href);
      assert.ok(!MODEL_RE.test(p.href), "model preloaded: " + p.href);
    }
    assert.equal(new Set(hrefs).size, hrefs.length, "duplicate preload");
  });

  test(page + ": 2. one ?v= per file across script and preload tags", () => {
    const by = new Map();
    for (const u of [...tags.map(t => t.src), ...pre.map(p => p.href)]) {
      const b = base(u);
      if (!by.has(b)) by.set(b, new Set());
      by.get(b).add(u);
    }
    for (const [b, set] of by) assert.equal(set.size, 1, b + " named with more than one URL: " + [...set].join(", "));
  });

  test(page + ": 3. script tags keep their order from main 1c2d7355, all parser-run (crisis net before the page code)", () => {
    assert.deepEqual(tags.map(t => base(t.src)), ORDER[page]);
    for (const t of tags) assert.ok(!/\s(async|defer|type)\b/.test(t.attrs), "parser-run tag expected: " + t.src);
  });
}
