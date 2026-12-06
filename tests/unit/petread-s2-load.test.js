"use strict";
// tests/unit/petread-s2-load.test.js — pet reading, acceptance criterion S2 (docs/acceptance/petread.md row S via fortune-pages.md;
// README S2: first contentful paint <= 3 s, first usable control <= 8 s, camera ready <= 15 s on the docs/SPEED.md profile), load
// order of petread.html. Owner inbox entry 86 item 2, branch pet-face-exam-1206. Written and LOCKED (evals-locks/petread-s2-1206.sha256,
// field copy ~/LENSIQ-field/evals/petread-s2-1206/) BEFORE the product change; it fails on main ade16a4f.
// Cause (the same as palm-90 and fortune-s2-speed): the CSP <meta> turns off Chrome's preload scanner, so the 17 page scripts were
// fetched one at a time as the parser reached them (one 562 ms round trip each on Fast 3G) before #petCamOn worked: first usable
// control 17.2 s on b99825c4 (locked harness tools/petread-s2.mjs, ~/LENSIQ-field/evals/petread-90/results/s2-2026-11-23T19-04-59-126Z.json).
// Guards (structure only; the timing is measured by the locked harness tools/petread-s2.mjs):
//   1. every parser-run script of the <body> (except nav.js itself) and the two files nav.js adds (lensiq-i18n.js and
//      i18n/zh-common.js with nav.js's ?v=) is listed once as <link rel="preload" as="script" href="SAME URL"> in the <body>, after
//      the nav.js tag and before <main (so the first paint is not delayed, as palm.html); no preload without its script; no model;
//   2. one ?v= per file across script and preload tags;
//   3. the script tags keep their order from main ade16a4f exactly, all parser-run (no async, defer, type): the crisis net
//      (lensiq-helpline.js, fortune-crisis.js) and fortune-ai.js keep their places before the pet code. Preloading changes only
//      when a file is fetched, never when it runs.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..", "..");
const html = fs.readFileSync(path.join(ROOT, "petread.html"), "utf8");
const MODEL_RE = /(\.(onnx|ort|tflite|task|wasm|pb|traineddata)(\?|#|$))|(weights_manifest\.json)|(vendor\/models\/)|(-shard\d+)|(model\.json)|(vendor\/tfjs\/)|(face-api)/i;
const base = s => s.split("?")[0];

/** script order on main ade16a4f (file names; a ?v= may change with its file, the order may not) */
const ORDER = ["lensiq-busy.js", "nav.js", "i18n/zh-fortune.js", "i18n/zh-petread.js", "lensiq-config.js", "lensiq-crashguard.js",
  "lensiq-camhelp.js", "lensiq-thai-canon.js", "fortune-read.js", "lensiq-helpline.js", "fortune-crisis.js", "fortune-straight.js",
  "fortune-ai.js", "lensiq-compat-stub.js", "lensiq-pet-kb.js", "lensiq-pet.js", "lensiq-pet-card.js", "petread.js"];

const bodyAt = html.indexOf("<body");
const tags = [...html.matchAll(/<script\b([^>]*)><\/script>/g)].map(m => ({ at: m.index, attrs: m[1], src: (/\ssrc="([^"]+)"/.exec(m[1]) || [])[1] || null }))
  .filter(t => t.src);
const pre = [...html.matchAll(/<link rel="preload" as="script" href="([^"]+)">/g)].map(m => ({ href: m[1], at: m.index }));

test("petread.html: 1. every parser-run body script and nav.js's two files are preloaded once, in <body> after nav.js and before <main", () => {
  const nav = tags.find(t => base(t.src) === "nav.js");
  assert.ok(nav && nav.at > bodyAt && nav.src.includes("?"), "nav.js tag with ?v= in <body>");
  const q = nav.src.slice(nav.src.indexOf("?"));
  const injected = ["lensiq-i18n.js" + q, "i18n/zh-common.js" + q];
  const run = tags.filter(t => t.at > bodyAt && base(t.src) !== "nav.js").map(t => t.src);
  assert.ok(run.length >= 16, "body scripts found: " + run.length);
  const hrefs = pre.map(p => p.href);
  for (const s of run) assert.ok(hrefs.includes(s), "script not preloaded: " + s);
  for (const s of injected) assert.ok(hrefs.includes(s), "nav.js file not preloaded: " + s);
  const main = html.indexOf("<main");
  for (const p of pre) {
    assert.ok(run.includes(p.href) || injected.includes(p.href), "preload without a matching script: " + p.href);
    assert.ok(p.at > nav.at, "preload before the nav.js tag: " + p.href);
    assert.ok(main > 0 && p.at < main, "preload after <main: " + p.href);
    assert.ok(!MODEL_RE.test(p.href), "model preloaded: " + p.href);
  }
  assert.equal(new Set(hrefs).size, hrefs.length, "duplicate preload");
});

test("petread.html: 2. one ?v= per file across script and preload tags", () => {
  const by = new Map();
  for (const u of [...tags.map(t => t.src), ...pre.map(p => p.href)]) {
    const b = base(u);
    if (!by.has(b)) by.set(b, new Set());
    by.get(b).add(u);
  }
  for (const [b, set] of by) assert.equal(set.size, 1, b + " named with more than one URL: " + [...set].join(", "));
});

test("petread.html: 3. script tags keep their order from main ade16a4f, all parser-run (crisis net and fortune-ai.js before the pet code)", () => {
  assert.deepEqual(tags.map(t => base(t.src)), ORDER);
  for (const t of tags) assert.ok(!/\s(async|defer|type)\b/.test(t.attrs), "parser-run tag expected: " + t.src);
});
