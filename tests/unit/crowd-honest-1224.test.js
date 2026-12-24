"use strict";
// tests/unit/crowd-honest-1224.test.js — Crowd S70 (owner entry 207): live numbers follow the same honesty rules as the reports.
// Written and locked (evals-locks/crowd-honest-1224.sha256) BEFORE the product change. Runs the real render() and
// renderHourly() source of crowd.js against a small DOM stub and the real lensiq-crowd.js.
//   H1 counting failed: zone lines show a dash, never the last count or density; the visit total (a record) stays.
//   H2 counting works: zone lines show the count and density as before.
//   H3 dense hour today: the live in / out tile and the visitors-this-hour tile are lower bounds ("≥").
//   H4 dense time in another hour only: in / out (day totals) marked, visitors this hour not; no dense time: no "≥".
//   H5 the busy-hours line marks the average of dense hours only.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const C = require("../../lensiq-crowd.js");

const src = fs.readFileSync(path.join(__dirname, "..", "..", "crowd.js"), "utf8");
const grab = name => { const m = src.match(new RegExp(` {2}function ${name}\\(P\\) \\{[\\s\\S]*?\\n {2}\\}\\n`)); assert.ok(m, name + " found"); return m[0]; };
const helpers = src.match(/ {2}const roleName = [\s\S]*?\n {2}const clampN = [^\n]*\n/);
assert.ok(helpers, "helpers found");
const H = 15, OTHER = 20;
/** a fixed clock (15:30), so an hour change during the run cannot matter */
class FixedDate extends Date { constructor() { super(2026, 11, 24, H, 30); } }

function run({ failed = false, low = [] } = {}) {
  const node = tag => ({ tag, text: "", kids: [], style: {}, hidden: false, setAttribute() {}, append(...a) { this.kids.push(...a); }, appendChild(k) { this.kids.push(k); return k; },
    get textContent() { return this.text; }, set textContent(v) { this.text = String(v); this.kids = []; } });
  const boxes = {}, $ = id => (boxes[id] = boxes[id] || node("div"));
  const T = (key, fb, vars) => String(fb).replace(/\{(\w+)\}/g, (_, k) => (vars && k in vars ? vars[k] : "{" + k + "}"));
  const day = C.ensureDay({ date: "2026-12-24" });
  for (const [h, avg] of [[H, 6], [OTHER, 4]]) { day.hourly.occMs[h] = 120000; day.hourly.occSum[h] = 120000 * avg; day.hourly.peak[h] = 9; day.hourly.uniq[h] = 12; }
  day.in = 15; day.out = 10;
  day.zones.z1 = { visits: 33, dwellSum: 0, dwellN: 0, peak: 7, occSum: 0, occMs: 0 };
  for (const h of low) C.addLow(day, h, h * 60, 5000);
  const ctx = { C, T, $, Date: FixedDate, W: {}, ZC: { fmtClock: () => "10:30", fmtMS: () => "1:00" },
    health: { state: () => ({ failed, kind: failed ? "error" : "", n: failed ? 9 : 0 }) }, denseOn: false, total: 7,
    qual: { estimate: false, small: false, collapse: false }, line: { a: { x: 0, y: 0 }, b: { x: 1, y: 1 } },
    live: new Map([["z1", { count: 7, dens: 1.75, on: false }]]), lastSlow: Infinity, renderSlow() {}, dwellAll: () => 0,
    fmtNet: n => String(n), lastQuarter: () => 0, tile: (k, v) => ({ k, v: String(v), kids: [] }),
    el: (tag, cls, text) => { const e = node(tag); if (text != null) e.textContent = text; return e; }, document: { createElement: node } };
  vm.createContext(ctx);
  vm.runInContext(helpers[0] + grab("render") + grab("renderHourly") + "\n;this.api = { render, renderHourly };", ctx);
  const P = { day, zones: [{ id: "z1", name: "Hall", role: "area" }], zc: { demo: false }, settings: {} };
  ctx.api.render(P); ctx.api.renderHourly(P);
  const tileOf = k => boxes.tiles.kids.find(t => t.k.startsWith(k)).v;
  return { zone: boxes.zoneState.kids[0].text, inout: tileOf("เข้า / ออก"), hour: tileOf("ผู้เข้าชมชั่วโมงนี้"), peaks: boxes.peaks.text };
}
const hh = h => String(h).padStart(2, "0") + ":00";

test("H1 counting failed: the zone line shows a dash, not the last count or density", () => {
  const { zone } = run({ failed: true });
  assert.match(zone, /: — คน/, zone);
  assert.ok(!/\b7 คน/.test(zone) && !zone.includes("1.75"), zone);
  assert.ok(zone.includes("33"), "recorded visits stay: " + zone);
});

test("H2 counting works: count and density shown", () => {
  const { zone } = run();
  assert.ok(zone.includes(": 7 คน") && zone.includes("1.75"), zone);
});

test("H3 dense hour now: in / out and visitors this hour are lower bounds", () => {
  const r = run({ low: [H] });
  assert.equal(r.inout, "≥ 15 / ≥ 10");
  assert.equal(r.hour, "≥ 12");
});

test("H4 dense time in another hour, and no dense time", () => {
  const other = run({ low: [OTHER] });
  assert.equal(other.inout, "≥ 15 / ≥ 10");
  assert.equal(other.hour, "12");
  const none = run();
  assert.equal(none.inout, "15 / 10");
  assert.equal(none.hour, "12");
  assert.ok(!none.peaks.includes("≥"), none.peaks);
});

test("H5 busy-hours line: only dense hours are marked", () => {
  const { peaks } = run({ low: [OTHER] });
  assert.ok(peaks.includes(`${hh(OTHER)} (เฉลี่ย ≥ 4.0 คน)`), peaks);
  assert.ok(peaks.includes(`${hh(H)} (เฉลี่ย 6.0 คน)`), peaks);
});
