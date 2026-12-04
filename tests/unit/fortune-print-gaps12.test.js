"use strict";
// tests/unit/fortune-print-gaps12.test.js — fortune-print relock12 (2026-12-04), the two leaks left open after relock10. Written
// before the fix; must fail on 0ef68a0a. Source half (the e2e half, tests/e2e/fortune-print-gaps12.e2e.mjs, checks paper and card):
//   M1  lensiq-merit.js marks the "chosen for your result" line data-lq-derived on the numbers page (it holds the digit sum of the
//       typed number); nav.js loads lensiq-merit.js above ?v=4
//   P1  palm-v2-ui.js writes the nickname of the reading title (#pv2ResTitle) into its own element marked data-lq-typed (never as
//       plain text of the heading); palm-switch-loader.js loads palm-v2-ui.js above
//       ?v=5 and palm.html loads palm-switch-loader.js above ?v=3 (relock13; relock12 looked in palm.html)
//   H   fortune-print.js reads a heading without its [data-lq-typed] parts with OFF; fortune-share.js reads the card gist without them
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..", "..");
const SRC = f => fs.readFileSync(path.join(ROOT, f), "utf8");

test("M1 the merit focus line is data-lq-derived on the numbers page; nav.js loads a new lensiq-merit.js", () => {
  const s = SRC("lensiq-merit.js");
  const i = s.indexOf('"lq-merit-focus"');
  assert.ok(i > 0, "focus line rendered");
  const near = s.slice(Math.max(0, i - 400), i + 400);
  assert.match(near, /data-lq-derived/, "focus line marked data-lq-derived");
  assert.match(near, /numbers/, "on the numbers page");
  const v = /lensiq-merit\.js\?v=(\d+)/.exec(SRC("nav.js"));
  assert.ok(v && +v[1] > 4, "nav.js loads lensiq-merit.js above v4: " + (v && v[0]));
});

test("P1 the palm v2 reading title holds the nickname only inside a data-lq-typed element", () => {
  const s = SRC("palm-v2-ui.js");
  assert.doesNotMatch(s, /pv2ResTitle"\)\.textContent\s*=[^;]*\+\s*nick/, "nickname never written as plain heading text");
  const i = s.indexOf('"#pv2ResTitle"');
  assert.ok(i > 0);
  assert.match(s.slice(i, i + 900), /data-lq-typed/, "nickname element marked data-lq-typed");
  // relock13: palm-v2-ui.js is loaded by palm-switch-loader.js (not palm.html); both steps of the chain must carry a new version
  const v = /palm-v2-ui\.js\?v=(\d+)/.exec(SRC("palm-switch-loader.js"));
  assert.ok(v && +v[1] > 5, "palm-switch-loader.js loads palm-v2-ui.js above v5: " + (v && v[0]));
  const w = [...SRC("palm.html").matchAll(/palm-switch-loader\.js\?v=(\d+)/g)];
  assert.ok(w.length >= 1 && w.every(x => +x[1] > 3), "palm.html loads palm-switch-loader.js above v3: " + w.map(x => x[0]).join(", "));
});

test("H headings (print) and the card gist (share) are read without their data-lq-typed parts with OFF", () => {
  const p = SRC("fortune-print.js");
  assert.match(p, /\/\^H\[1-6\]\$\/\.test\(tag\)\)\s*\{\s*const h = ctx\.label\(headTxt\(e\)\)/, "heading read through headTxt");
  assert.match(p, /const headTxt = /);
  const s = SRC("fortune-share.js");
  assert.match(s, /function gistOf\(r, off\)/, "gistOf knows OFF");
  assert.match(s, /gistOf\(r, !include\)/, "the card model passes OFF");
});
