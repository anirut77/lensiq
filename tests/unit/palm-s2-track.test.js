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
  const c = code(read("palm.js"));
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
