"use strict";
// tests/unit/exam-hall-s2-1225.test.js — Exam hall acceptance sheet (docs/acceptance/exam-hall.md) criterion S2, load order of
// exam-hall.html (S71, branch integ-exam-s71-1225). Locked BEFORE any product change or measurement
// (evals-locks/exam-hall-s2-1225.sha256). The hall page never got the exam-lab fix of 2026-11-20 (exam-s2-load.test.js):
// the CSP <meta> turns off Chrome's preload scanner, so each script waits for its own round trip, and the two TF.js files
// (needed only once a camera is opened) hold back exam-hall.js, so "open camera" does nothing until they have arrived.
//   H1 every page script except TF.js and lensiq-config.js is preloaded in <head>, same URL, before the first script tag; no stray
//      or double preload (re-lock 2: lensiq-config.js, the last script, is NOT preloaded: locked deep-* tests pin its site-wide count)
//   H2 the two TF.js tags stay (exam-face.test.js, unchanged) but are deferred, in order, and not preloaded; no other tag is
//      deferred or async (the page scripts keep their order)
//   H3 exam-hall.js waits for TF.js before it asks LQDetect for a backend, and only on the COCO-SSD path
//   H4 exam-hall.js has a new ?v= (a cached v9 does not wait for TF.js)
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const read = f => fs.readFileSync(path.join(__dirname, "..", "..", f), "utf8");
const html = read("exam-hall.html");
const tags = [...html.matchAll(/<script src="([^"]+)"([^>]*)><\/script>/g)].map(m => ({ src: m[1], attr: m[2].trim() }));
const preloads = [...html.matchAll(/<link rel="preload" as="script" href="([^"]+)">/g)].map(m => m[1]);
const TF = ["vendor/tfjs/tf.es2017.min.js", "vendor/tfjs/tf-backend-wasm.es2017.min.js"];

test("H1 exam-hall.html: every page script except TF.js and the last one is preloaded in <head> with the same URL", () => {
  const last1 = tags[tags.length - 1].src;
  assert.match(last1, /^lensiq-config\.js\?v=/, "lensiq-config.js is the last script (nothing waits for it)");
  const scripts = tags.map(t => t.src).filter(s => !TF.includes(s) && s !== last1);
  assert.ok(scripts.length >= 15, "page scripts found");
  const nav = scripts.find(s => s.startsWith("nav.js?"));
  assert.ok(nav, "nav.js present");
  const q = nav.slice(nav.indexOf("?")), injected = ["lensiq-i18n.js" + q, "i18n/zh-common.js" + q];
  assert.deepEqual([...preloads].sort(), [...scripts, ...injected].sort(), "preloads = page scripts + the two files nav.js adds");
  assert.equal(new Set(preloads).size, preloads.length, "duplicate preload");
  const last = html.lastIndexOf('<link rel="preload"');
  assert.ok(last < html.indexOf("<script src=") && last < html.indexOf("</head>"), "preloads come before the first script tag");
});

test("H2 exam-hall.html: TF.js tags are deferred, in order, never preloaded; nothing else is deferred", () => {
  const tf = tags.filter(t => t.src.includes("vendor/tfjs/"));
  assert.deepEqual(tf, TF.map(src => ({ src, attr: "defer" })));
  assert.ok(!preloads.some(p => /vendor\//.test(p)), "no model or runtime file is preloaded");
  for (const t of tags) if (!TF.includes(t.src)) assert.equal(t.attr, "", t.src + " keeps its place in the order");
});

test("H3 exam-hall.js: TF.js is awaited before LQDetect.tfBackend(), after the YOLOX path has returned", () => {
  const code = read("exam-hall.js").replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`\\])\/\/.*$/gm, "$1"); // code only
  const at = code.indexOf("async function loadDetector");
  assert.ok(at > 0, "loadDetector() found");
  const f = code.slice(at, code.indexOf("async function detect(", at));
  const yolox = f.indexOf('detKind = "yolox"'), wait = f.indexOf("await tfReady()"), backend = f.indexOf("LQDetect.tfBackend()");
  assert.ok(yolox > 0 && wait > yolox && backend > wait, "order: YOLOX path, await tfReady(), tfBackend()");
  assert.ok(!/face-api/.test(code), "exam-hall.js never loads face-api.js");
});

test("H4 exam-hall.html: exam-hall.js ?v= is newer than 9", () => {
  assert.ok(+(html.match(/<script src="exam-hall\.js\?v=(\d+)"/) || [])[1] > 9);
});
