"use strict";
// tests/unit/faceread-s2-load.test.js — face reading, acceptance criterion S2 (docs/acceptance/faceread.md row S; README S2: first
// contentful paint <= 3 s, first usable control <= 8 s, camera ready <= 15 s on the docs/SPEED.md profile, plus "reading shown <= 8 s
// after the photo"), load order of faceread.html. Owner inbox entries 86 item 2 / 87 T2 ("face S2 the palm way"), branch
// pet-face-exam-1206. Written and LOCKED (evals-locks/faceread-s2-1207.sha256, field ~/LENSIQ-field/evals/faceread-s2-1207/) BEFORE
// the product change; it fails on 070f4897.
// RE-LOCK 1 (phase faceread-s2-1207-r1, before any measurement and before the product commit): faceread.js is at its eslint size cap
// (SIZE_CAPS 1540 code lines, never raised), so the loader could only be added by moving the suggestions box and the customer form
// (unchanged) into faceread-leads.js. That file is a fourth text/lq-lazy tag, so the crisis escape guard's page-script walk still reads
// it, and deps() loads it with the other two. The only change to the guards: LAZY gains faceread-leads.js (guards 1, 3 apply to it
// as to the others) and guard 4 also asks deps() to load it. Nothing else is loosened.
// Cause (the same as palm-90): the CSP <meta> turns off Chrome's preload scanner, so the 24 page scripts were fetched one round trip
// at a time, and the parser waited for vendor/face-api.js (1.33 MB, used only by the detector), fortune-ai.js (0.58 MB, used only to
// compose a reading) and faceread-kb.js (0.50 MB, the reading tables) before "open camera" worked: about 3.3 MB of script first.
// Guards (structure only; the timing is measured by the locked harness tools/faceread-s2.mjs, phase faceread-s2-1206):
//   1. every parser-run script of the <body> (except nav.js itself) and the two files nav.js adds is preloaded once, in the <body>
//      after the nav.js tag and before <main; no preload of a model, face-api.js or the two other lazy files; none without its script;
//   2. one ?v= per file across script and preload tags;
//   3. the parser-run tags keep their order from main ade16a4f with the three lazy files taken out (crisis net lensiq-helpline.js and
//      fortune-crisis.js before faceread.js), none async / defer / typed; vendor/face-api.js, fortune-ai.js and faceread-kb.js are
//      each named once, as <script type="text/lq-lazy"> tags after faceread.js;
//   4. faceread.js loads them itself: deps() (faceread-kb.js and fortune-ai.js) right after DOMContentLoaded and started at once;
//      loadModels(), the one gate before any camera reading or photo reading, waits for deps() first and loads face-api.js only on the
//      face-api path, before LQDetect.tfBackend(); FRCore takes the reading tables at call time (root.FR_KB), so a reading made after
//      the lazy load uses the same tables; the AI consent control and FortuneAI are taken up only once deps() is done;
//   5. in Node, FRCore still reads faceread-kb.js by require and analyze() gives a reading (the unit and consistency tests use it).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const html = read("faceread.html");
const MODEL_RE = /(\.(onnx|ort|tflite|task|wasm|pb|traineddata)(\?|#|$))|(weights_manifest\.json)|(vendor\/models\/)|(-shard\d+)|(model\.json)|(vendor\/tfjs\/)|(face-api)/i;
const LAZY = ["vendor/face-api.js", "fortune-ai.js", "faceread-kb.js", "faceread-leads.js"];
const base = s => s.split("?")[0];
const code = src => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`\\])\/\/.*$/gm, "$1");

/** parser-run script order on main ade16a4f, the three lazy files taken out */
const ORDER = ["lensiq-busy.js", "nav.js", "i18n/zh-fortune.js", "i18n/zh-fortune-faceread.js", "i18n/zh-kb-face.js", "lensiq-config.js",
  "lensiq-track.js", "lensiq-crashguard.js", "lensiq-camera.js", "lensiq-detect.js", "fortune-straight.js", "lensiq-thai-canon.js",
  "fortune-read.js", "lensiq-helpline.js", "fortune-crisis.js", "lensiq-merit-lint.js", "lensiq-look-lint.js", "lensiq-look-art.js",
  "lensiq-look-preview.js", "lensiq-look.js", "lensiq-capture-hint.js", "faceread.js"];

const bodyAt = html.indexOf("<body");
const tags = [...html.matchAll(/<script\b([^>]*)><\/script>/g)].map(m => {
  const attrs = m[1];
  return { at: m.index, attrs, src: (/\ssrc="([^"]+)"/.exec(attrs) || [])[1] || null, type: (/\stype="([^"]+)"/.exec(attrs) || [])[1] || null };
}).filter(t => t.src);
const run = tags.filter(t => !t.type);
const pre = [...html.matchAll(/<link rel="preload" as="script" href="([^"]+)">/g)].map(m => ({ href: m[1], at: m.index }));

test("faceread.html: 1. every parser-run body script and nav.js's two files are preloaded once, after nav.js and before <main", () => {
  const nav = run.find(t => base(t.src) === "nav.js");
  assert.ok(nav && nav.at > bodyAt && nav.src.includes("?"), "nav.js tag with ?v= in <body>");
  const q = nav.src.slice(nav.src.indexOf("?"));
  const injected = ["lensiq-i18n.js" + q, "i18n/zh-common.js" + q];
  const body = run.filter(t => t.at > bodyAt && base(t.src) !== "nav.js").map(t => t.src);
  assert.ok(body.length >= 19, "body scripts found: " + body.length);
  const hrefs = pre.map(p => p.href);
  for (const s of body) assert.ok(hrefs.includes(s), "script not preloaded: " + s);
  for (const s of injected) assert.ok(hrefs.includes(s), "nav.js file not preloaded: " + s);
  const main = html.indexOf("<main");
  for (const p of pre) {
    assert.ok(body.includes(p.href) || injected.includes(p.href), "preload without a matching parser-run script: " + p.href);
    assert.ok(p.at > nav.at, "preload before the nav.js tag: " + p.href);
    assert.ok(main > 0 && p.at < main, "preload after <main: " + p.href);
    assert.ok(!MODEL_RE.test(p.href) && !LAZY.includes(base(p.href)), "model or lazy file preloaded: " + p.href);
  }
  assert.equal(new Set(hrefs).size, hrefs.length, "duplicate preload");
});

test("faceread.html: 2. one ?v= per file across script and preload tags", () => {
  const by = new Map();
  for (const u of [...tags.map(t => t.src), ...pre.map(p => p.href)]) {
    const b = base(u);
    if (!by.has(b)) by.set(b, new Set());
    by.get(b).add(u);
  }
  for (const [b, set] of by) assert.equal(set.size, 1, b + " named with more than one URL: " + [...set].join(", "));
});

test("faceread.html: 3. parser-run order from main (crisis net before faceread.js); face-api.js, fortune-ai.js, faceread-kb.js, faceread-leads.js only as text/lq-lazy after faceread.js", () => {
  assert.deepEqual(run.map(t => base(t.src)), ORDER);
  for (const t of run) assert.ok(!/\s(async|defer)\b/.test(t.attrs), "parser-run tag expected: " + t.src);
  const fr = run.find(t => base(t.src) === "faceread.js");
  for (const f of LAZY) {
    const t = tags.filter(x => base(x.src) === f);
    assert.equal(t.length, 1, f + " named exactly once");
    assert.equal(t[0].type, "text/lq-lazy", f + " is a text/lq-lazy tag");
    assert.ok(t[0].at > fr.at, f + " after faceread.js");
  }
  for (const t of tags.filter(x => x.type)) assert.ok(LAZY.includes(base(t.src)), "no other typed script tag: " + t.src);
});

test("faceread.js: 4. deps() after DOMContentLoaded; loadModels() waits for deps() and loads face-api.js before tfBackend(); FRCore takes FR_KB at call time", () => {
  const c = code(read("faceread.js"));
  assert.match(c, /text\/lq-lazy/, "faceread.js reads the text/lq-lazy tags");
  const d = c.slice(c.indexOf("function deps("), c.indexOf("function deps(") + 1200);
  assert.ok(c.includes("function deps("), "deps()");
  assert.match(d, /domReady/, "deps() waits for DOMContentLoaded");
  assert.match(d, /faceread-kb/, "deps() loads faceread-kb.js");
  assert.match(d, /fortune-ai/, "deps() loads fortune-ai.js");
  assert.match(d, /faceread-leads/, "deps() loads faceread-leads.js");
  assert.match(c, /var domReady = new Promise\([\s\S]{0,200}DOMContentLoaded/, "domReady resolves on DOMContentLoaded");
  assert.match(c, /\n\s*deps\(\)\.catch\(/, "deps() is started at once");
  const lm = c.slice(c.indexOf("function loadModels()"), c.indexOf("function loadModels()") + 2500);
  assert.match(lm.slice(0, 200), /return deps\(\)\.then\(/, "loadModels() waits for deps() first");
  const fa = lm.search(/face-api/), tb = lm.indexOf("LQDetect.tfBackend()");
  assert.ok(fa >= 0 && tb > fa, "loadModels() loads face-api.js before LQDetect.tfBackend()");
  const core = c.slice(0, c.indexOf("window.FRCore"));
  for (const fn of ["function ageArea(", "function buildReading(", "function analyze(", "function buildFacts("]) {
    const body = core.slice(core.indexOf(fn), core.indexOf(fn) + 300);
    assert.match(body, /kb\(\)/, fn + " takes the tables at call time (kb())");
  }
  assert.match(core, /function kb\(\) \{[^}]*root\.FR_KB/, "kb() reads root.FR_KB when the tables arrive later");
  const od = c.slice(c.indexOf("function onDeps("), c.indexOf("function onDeps(") + 1500);
  assert.match(od, /FA = window\.FortuneAI/, "FortuneAI taken up in onDeps()");
  assert.match(od, /consentControl/, "the AI consent control is set up in onDeps()");
  assert.match(od, /KB0 = window\.FR_KB/, "the page's tables taken up in onDeps()");
});

test("faceread.js: 5. in Node FRCore still reads faceread-kb.js and analyze() gives a reading", () => {
  const FR = require(path.join(ROOT, "faceread.js"));
  assert.equal(typeof FR.analyze, "function");
  const pts = [];
  // a plain frontal 68-point face (iBUG layout), enough for analyze() to classify
  const jaw = [[0, 0], [1, 20], [4, 40], [9, 58], [17, 74], [28, 86], [40, 94], [52, 98], [64, 100], [76, 98], [88, 94], [100, 86], [111, 74], [119, 58], [124, 40], [127, 20], [128, 0]];
  jaw.forEach(p => pts.push([p[0] + 36, p[1] + 60]));
  [[20, -14], [28, -18], [36, -19], [44, -18], [52, -15], [76, -15], [84, -18], [92, -19], [100, -18], [108, -14]].forEach(p => pts.push([p[0] + 36, p[1] + 60]));
  [[64, 0], [64, 10], [64, 20], [64, 30], [54, 36], [59, 38], [64, 39], [69, 38], [74, 36]].forEach(p => pts.push([p[0] + 36, p[1] + 60]));
  [[30, 2], [36, -1], [42, -1], [48, 3], [42, 5], [36, 5], [80, 3], [86, -1], [92, -1], [98, 2], [92, 5], [86, 5]].forEach(p => pts.push([p[0] + 36, p[1] + 60]));
  [[46, 60], [53, 56], [59, 54], [64, 55], [69, 54], [75, 56], [82, 60], [75, 66], [69, 68], [64, 68], [59, 68], [53, 66], [49, 60], [59, 58], [64, 58], [69, 58], [79, 60], [69, 63], [64, 63], [59, 63]].forEach(p => pts.push([p[0] + 36, p[1] + 60]));
  assert.equal(pts.length, 68);
  const R = FR.analyze(pts, null, 30);
  assert.ok(R && R.el && R.el.top && R.reading, "a reading from the Node KB");
});
