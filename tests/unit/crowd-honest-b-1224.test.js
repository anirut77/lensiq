"use strict";
// tests/unit/crowd-honest-b-1224.test.js — Crowd S70 (owner entries 207 / 211), follow-up of crowd-honest-1224: the in / out labels
// drawn beside the counting line on the picture are the same day totals as the live in / out tile, so they follow the same rule.
// Written and locked (evals-locks/crowd-honest-b-1224.sha256) BEFORE the product change. Runs the real draw() source of crowd.js
// against a stub canvas and the real lensiq-crowd.js.
//   L1 dense time in any hour today: both labels are lower bounds ("≥").
//   L2 no dense time today, or no day record yet: plain numbers, no "≥".
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const C = require("../../lensiq-crowd.js");

const src = fs.readFileSync(path.join(__dirname, "..", "..", "crowd.js"), "utf8");
const drawSrc = src.match(/ {2}function draw\(c, P\) \{[\s\S]*?\n {2}\}\n/);
const lowSrc = src.match(/ {2}const anyLowHour = [^\n]*\n/);

function labels(day) {
  assert.ok(drawSrc && lowSrc, "draw() and anyLowHour found");
  const out = [];
  const T = (key, fb, vars) => String(fb).replace(/\{(\w+)\}/g, (_, k) => (vars && k in vars ? vars[k] : "{" + k + "}"));
  const ctx = { C, T, lineDraft: null, line: { a: { x: 0.2, y: 0.5 }, b: { x: 0.8, y: 0.5 }, swap: false } };
  vm.createContext(ctx);
  vm.runInContext(lowSrc[0] + drawSrc[0] + "\n;this.draw = draw;", ctx);
  const P = { day, settings: { heatOverlay: false }, zc: { canvas: { width: 640, height: 360 }, drawPoly() {}, textAt: (c, text) => out.push(text) } };
  ctx.draw({}, P);
  return out;
}
const dayOf = low => {
  const d = C.ensureDay({ date: "2026-12-24" });
  d.in = 15; d.out = 10;
  for (const h of low) C.addLow(d, h, h * 60, 5000);
  return d;
};

test("L1 dense time today: the in / out labels on the picture are lower bounds", () => {
  assert.deepEqual(labels(dayOf([20])), ["เข้า ≥ 15", "ออก ≥ 10"]);
});

test("L2 no dense time today, or no day record: plain numbers", () => {
  assert.deepEqual(labels(dayOf([])), ["เข้า 15", "ออก 10"]);
  assert.deepEqual(labels(null), ["เข้า 0", "ออก 0"]);
});
