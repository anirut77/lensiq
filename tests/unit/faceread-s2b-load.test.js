// tests/unit/faceread-s2b-load.test.js — FIXED TEST "faceread-s2b-1207" (owner inbox entry 93, branch face-s2b-1207), locked BEFORE the
// product change (evals-locks/faceread-s2b-1207.sha256). The face page's first control is usable at once while its reading files load
// in the background (faceread-deps.js); this is the static half (the browser half: tests/e2e/faceread-s2b.e2e.mjs; output equality:
// tests/unit/faceread-s2b-equal.test.js; timing: tools/faceread-s2b-check.mjs on the locked harness tools/faceread-s2.mjs).
//   L1 faceread.html: vendor/face-api.js, faceread-kb.js and fortune-ai.js (2.3 MB) are <script type="text/lq-lazy"> tags, never
//      parser-run and never preloaded; faceread-deps.js is parser-run right before faceread.js;
//   L2 the crisis net keeps main's order: the parser-run scripts lensiq-config, lensiq-crashguard, fortune-straight, lensiq-thai-canon,
//      fortune-read, lensiq-helpline, fortune-crisis are all still plain <script src> (no async / defer / type), in main's order,
//      and all before faceread-deps.js and faceread.js;
//   L3 the page code of faceread.js runs only through FRDeps.after (never before its files) and loadModels() waits for face-api.js
//      (FRDeps.faceApi) before the timed model load; faceread-deps.js holds actions until then and shows the plain modelFail2 line
//      when a file fails (no page code, no reading);
//   L4 the preparing label of "Open camera" exists in TH / EN / ZH (key faceread.frStartCamPrep), the button is never disabled for it.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const html = read("faceread.html");
const tags = [...html.matchAll(/<script\b([^>]*)><\/script>/g)].map(m => {
  const a = m[1], src = (/\ssrc="([^"]+)"/.exec(a) || [])[1] || "";
  return { src, file: src.split("?")[0], lazy: /\stype="text\/lq-lazy"/.test(a), plain: !/\s(type|async|defer)\b/.test(a), at: m.index };
});
const tag = f => tags.filter(t => t.file === f);

test("L1 the 2.3 MB of reading files are lazy tags; faceread-deps.js runs right before faceread.js", () => {
  for (const f of ["vendor/face-api.js", "faceread-kb.js", "fortune-ai.js"]) {
    assert.equal(tag(f).length, 1, f + " has one tag");
    assert.ok(tag(f)[0].lazy, f + " is a text/lq-lazy tag");
    assert.ok(!new RegExp('<link[^>]+rel="preload"[^>]+' + f.replace(/[./]/g, "\\$&")).test(html), f + " is not preloaded");
  }
  const order = tags.filter(t => !t.lazy).map(t => t.file);
  assert.ok(order.includes("faceread-deps.js") && order.includes("faceread.js"), "both parser-run");
  assert.equal(order.indexOf("faceread.js") - order.indexOf("faceread-deps.js"), 1, "faceread-deps.js right before faceread.js");
  assert.ok(tag("faceread-deps.js")[0].plain && tag("faceread.js")[0].plain);
});

test("L2 the crisis net keeps main's parser-run order, before the page code", () => {
  const NET = ["lensiq-config.js", "lensiq-crashguard.js", "fortune-straight.js", "lensiq-thai-canon.js", "fortune-read.js", "lensiq-helpline.js", "fortune-crisis.js"];
  const run = tags.filter(t => !t.lazy);
  for (const f of NET) { assert.equal(tag(f).length, 1, f + " once"); assert.ok(tag(f)[0].plain, f + " is a plain parser-run <script src>"); }
  assert.deepEqual(run.map(t => t.file).filter(f => NET.includes(f)), NET);
  const deps = run.findIndex(t => t.file === "faceread-deps.js");
  for (const f of NET) assert.ok(run.findIndex(t => t.file === f) < deps, f + " before faceread-deps.js");
});

test("L3 page code only after its files; models wait for face-api.js; a failed file gives the plain line, no reading", () => {
  const js = read("faceread.js"), deps = read("faceread-deps.js");
  assert.match(js, /document\.getElementById\("frApp"\)\) \(window\.FRDeps \? window\.FRDeps\.after : function \(f\) \{ f\(\); \}\)\(function \(\) \{/);
  assert.match(js, /\}\);\n$/, "the page code's wrapper is closed at the end of the file");
  assert.match(js, /modelsP = \(MP \|\| !window\.FRDeps \? Promise\.resolve\(\) : window\.FRDeps\.faceApi\(\)\)\.then\(function \(\) \{ return withTimeout\(/);
  assert.match(deps, /faceread\.eng\.modelFail2/, "the plain failure line (TH / EN / ZH key of main)");
  assert.match(deps, /state = "failed"/);
  assert.match(deps, /stopImmediatePropagation/, "actions before the page code are held, not run without it");
});

test("L4 the preparing label of Open camera in TH / EN / ZH; the button stays enabled", () => {
  const deps = read("faceread-deps.js");
  assert.match(deps, /"faceread\.frStartCamPrep", "เปิดกล้อง · กำลังเตรียม…"/);
  assert.doesNotMatch(deps, /btn\.disabled\s*=/, "the preparing state never disables the button");
  const en = read("i18n/en-fortune-faceread.js"), zh = read("i18n/zh-fortune-faceread.js");
  assert.match(en, /"faceread\.frStartCamPrep": "[^"]*[Pp]reparing[^"]*"/);
  assert.match(zh, /"faceread\.frStartCamPrep": "[^"]*准备[^"]*"/);
});
