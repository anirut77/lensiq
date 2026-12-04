"use strict";
// tests/unit/palm-s2-track.test.js — palm reading, acceptance criterion S2 (docs/acceptance/fortune-pages.md row S; README S2: first
// usable control <= 8 s on the docs/SPEED.md profile). Owner entry 63 item 3, branch fortune-s2-speed. Written BEFORE the product change.
// Measured on main 1c2d7355 (tools/fortune-s2.mjs, median of 3): first usable control 8,023 ms against 8,000 ms. The page is bound by
// the bytes the parser waits for on Fast 3G (about 5.5 ms per KB). lensiq-track.js (about 30 KB, the hand box tracker) is used only
// once a hand is looked for in a camera frame or photo, i.e. after the hand model or the fake detector is up, never by the first control.
// Guards (the timing itself is measured by the locked harness; tests/unit/palm-s2-load.test.js still applies unchanged):
//   1. palm.html names lensiq-track.js nowhere (no script tag, no preload), so the camera button does not wait for it;
//   2. palm.js loads it itself with the site's one URL for it (the same lensiq-track.js?v= as every other page), from loadModels() and
//      deps() (so it is fetched early, after DOMContentLoaded), and detectHands() waits for it before it picks the main hand; a file that
//      fails to load leaves the same plain error as the other palm files (palm.eng.loadErr);
//   3. PalmCore.pickHand reads window.LQTrack when it is called (not when palm.js is parsed); in Node it still uses require().
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const code = src => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`\\])\/\/.*$/gm, "$1");

test("palm.html: 1. lensiq-track.js is not a script or preload tag", () => {
  assert.doesNotMatch(read("palm.html"), /lensiq-track\.js/);
});

test("palm.js: 2. loads lensiq-track.js itself, with the site's one URL, before detectHands() picks a hand", () => {
  const urls = new Set();
  for (const f of fs.readdirSync(ROOT).filter(f => f.endsWith(".html"))) for (const m of read(f).matchAll(/lensiq-track\.js\?v=\d+/g)) urls.add(m[0]);
  assert.equal(urls.size, 1, "one lensiq-track.js URL across the html pages: " + [...urls].join(", "));
  const c = code(read("palm.js") + "\n" + read("palm-deps.js"));
  const url = [...urls][0];
  assert.ok(c.includes('"' + url + '"'), "palm.js names " + url);
  assert.equal((c.match(/lensiq-track\.js\?v=\d+/g) || []).filter(u => u !== url).length, 0, "no other lensiq-track.js URL in palm.js");
  const lm = c.slice(c.indexOf("function loadModels"), c.indexOf("function loadModels") + 2500);
  assert.match(lm, /trackDep\(\)/, "loadModels() starts the tracker load");
  const dp = c.slice(c.indexOf("function deps("), c.indexOf("function deps(") + 800);
  assert.match(dp, /trackDep\(\)/, "deps() starts the tracker load");
  const dh = c.slice(c.indexOf("async function detectHands"));
  assert.ok(/await trackDep\(\)/.test(dh.slice(0, 400)), "detectHands() waits for the tracker, first thing");
});

test("palm.js: 3. PalmCore.pickHand reads LQTrack when called; Node still works through require()", () => {
  const c = code(read("palm.js"));
  const ph = c.slice(c.indexOf("function pickHand"), c.indexOf("function pickHand") + 600);
  assert.match(ph, /root\.LQTrack/, "pickHand looks up root.LQTrack at call time");
  const core = require(path.join(ROOT, "palm.js"));
  const r = core.pickHand([{ box: { x: 10, y: 10, w: 50, h: 50 } }, { box: { x: 70, y: 70, w: 20, h: 20 } }], null, 100, 100);
  assert.equal(r.n, 2);
  assert.ok(r.index === 0 || r.index === 1);
});

// Review r1 (coordinator, 2026-12-04):
//   4. palm.js changed, so palm.html names it with a new ?v= (script tag and preload agree): a cached old palm.js would never
//      fetch the tracker;
//   5. the tracker does not gate the reading tables: deps() starts it, but outside the Promise.all that waits for palm-kb.js and
//      fortune-ai.js (a tracker-only failure must not block the manual-tap reading);
//   6. i18n/zh-kb-palm.js (Chinese reading data, about 34 KB) is not a tag in palm.html; palm.js loads the reading data of the
//      page language itself (zh-kb-palm.js for Chinese, en-kb-palm.js for English, the URLs lensiq-i18n.js used for them,
//      ?v=1) inside deps() before onDeps() renders, never in Thai; a file that fails leaves the Thai text (it does not
//      reject deps()); a language switch loads it before re-rendering.
test("palm.html: 4. palm.js has a new ?v= (above 33), the same in the script tag and the preload", () => {
  const h = read("palm.html");
  const urls = [...new Set(h.match(/(?<![\w\/-])palm\.js\?v=\d+/g))];
  assert.equal(urls.length, 1, "one palm.js URL: " + urls.join(", "));
  assert.ok(+urls[0].split("=")[1] > 33, "palm.js ?v= bumped: " + urls[0]);
  assert.ok(h.includes('<script src="' + urls[0] + '"></script>') && h.includes('<link rel="preload" as="script" href="' + urls[0] + '">'));
});

test("palm.js: 5. the tracker is started by deps() outside the Promise.all that gates the reading tables", () => {
  const c = code(read("palm.js"));
  const dp = c.slice(c.indexOf("function deps("), c.indexOf("function deps(") + 1200);
  const all = dp.slice(dp.indexOf("Promise.all(["), dp.indexOf("])", dp.indexOf("Promise.all([")));
  assert.ok(all.length > 0, "Promise.all in deps()");
  assert.doesNotMatch(all, /trackDep/, "trackDep() not inside the Promise.all");
  assert.match(dp, /trackDep\(\)\.catch\(/, "deps() starts trackDep() and ignores its failure there");
});

test("palm: 6. zh-kb-palm.js is loaded by palm.js for zh / en only, inside deps(), and never rejects deps()", () => {
  const h = read("palm.html");
  assert.doesNotMatch(h, /kb-palm\.js/, "palm.html names no zh-kb-palm.js / en-kb-palm.js tag");
  const c = code(read("palm.js") + "\n" + read("palm-deps.js"));
  assert.ok(c.includes('"i18n/zh-kb-palm.js?v=1"') && c.includes('"i18n/en-kb-palm.js?v=1"'), "the two URLs");
  const dp = c.slice(c.indexOf("function deps("), c.indexOf("function deps(") + 1200);
  const all = dp.slice(dp.indexOf("Promise.all(["), dp.indexOf("])", dp.indexOf("Promise.all([")));
  assert.match(all, /kbLang\(\)/, "deps() waits for the language reading data before onDeps()");
  const kl = c.slice(c.indexOf("function kbLang("), c.indexOf("function kbLang(") + 700);
  assert.match(kl, /Promise\.resolve\(\)/, "Thai (or data already there): nothing loaded");
  assert.match(kl, /\.catch\(/, "a failed file leaves the Thai text, does not reject");
  const ll = c.slice(c.indexOf('window.addEventListener("lq-lang"'), c.indexOf('window.addEventListener("lq-lang"') + 300);
  assert.match(ll, /kbLang\(\)/, "a language switch loads the reading data first");
});

// Review r2 (2026-12-04): palm.js stays under its size cap (eslint.config.mjs SIZE_CAPS), so the loader (addScript, trackDep,
// kbLang) lives in palm-deps.js; guards 2 and 6 read palm.js together with palm-deps.js.
//   7. palm-deps.js is a parser-run tag after fortune-crisis.js and right before palm.js, preloaded with the same URL; palm.js
//      takes trackDep and kbLang from window.PalmDeps.
test("palm: 7. palm-deps.js runs after the crisis scripts and right before palm.js; palm.js uses window.PalmDeps", () => {
  const h = read("palm.html");
  const srcs = [...h.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
  const i = srcs.findIndex(s => /^palm-deps\.js\?v=\d+$/.test(s));
  assert.ok(i > 0, "palm-deps.js parser-run tag");
  assert.ok(/^palm\.js\?v=/.test(srcs[i + 1]), "palm.js right after palm-deps.js");
  assert.ok(srcs.findIndex(s => s.startsWith("fortune-crisis.js")) < i, "after fortune-crisis.js");
  assert.ok(h.includes('<link rel="preload" as="script" href="' + srcs[i] + '">'), "preloaded with the same URL");
  assert.match(code(read("palm.js")), /window\.PalmDeps\.trackDep[\s\S]{0,40}window\.PalmDeps\.kbLang/);
});
