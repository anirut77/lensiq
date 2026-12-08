"use strict";
// tests/unit/crowd-peak-render.test.js — Crowd peak report honesty follow-ups (Fable review of 97cfec66). Written and locked
// BEFORE the product change. Runs the real renderPeak() source of crowd.js against a tiny DOM stub and real lensiq-crowd.js.
//   1. zone dense: zone density line "peak d people/m2 (level)" is marked ">= d" and ">= level" when the zone is flagged.
//   2. note line appears whenever any ">=" is printed (hours, zone, or visitors), and not otherwise.
//   3. note lists ALL dense hours of the day in time order (not only the top 3 shown), and total visitors gets ">=" when
//      the day has any dense hour.
//   4. ZH note uses the full-width colon; other languages keep ": ".
//   (relock5: the 0.70 people/m2 level is LOW, not BUSY; no code was run green against relock4)
//   Cases: no dense (identical to main's text), dense top hour, zone only, dense outside top 3, three hours + zone.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const C = require("../../lensiq-crowd.js");

const src = fs.readFileSync(path.join(__dirname, "..", "..", "crowd.js"), "utf8");
const m = src.match(/function renderPeak\(P\) \{[\s\S]*?\n {2}\}\n/);
assert.ok(m, "renderPeak found");

function render(day, zones, lang) {
  const box = { kids: [], set textContent(v) { this.kids = []; }, appendChild(k) { this.kids.push(k); return k; } };
  const el = (tag, cls, text) => ({ tag, cls, text: text == null ? "" : String(text), kids: [], appendChild(k) { this.kids.push(k); return k; }, append(...a) { for (const k of a) this.kids.push(k); } });
  const T = (key, fb, vars) => String(fb).replace(/\{(\w+)\}/g, (_, k) => (vars && k in vars ? vars[k] : "{" + k + "}"));
  const ctx = { C, T, el, line: null, pct: v => v == null ? "—" : Math.round(v * 100) + "%", hh: h => String(h).padStart(2, "0") + ":00",
    levelName: l => ({ low: "LOW", busy: "BUSY", crowded: "CROWDED", critical: "CRIT" })[l] || "", $: () => box, document: null,
    W: { LQI18N: { lang: lang || "th" } } };
  vm.createContext(ctx);
  vm.runInContext(m[0].replace("function renderPeak", "renderPeak = function"), ctx);
  ctx.renderPeak({ day, zones, settings: {} });
  const flat = n => [n.text, ...(n.kids || []).map(flat)].join("\u0001");
  return { text: box.kids.map(flat).join("\u0001"), box };
}
function mkDay(hours, lowHours, zoneLow) {
  const d = C.ensureDay({ date: "2026-12-08" });
  for (const [h, avg, peak] of hours) { d.hourly.occMs[h] = 120000; d.hourly.occSum[h] = 120000 * avg; d.hourly.peak[h] = peak; d.hourly.uniq[h] = 10; }
  for (const h of lowHours) C.addLow(d, h, h * 60, 5000);
  d.zones.z1 = { occMs: 120000, occSum: 120000 * 2, peak: 7, visits: 3, ...(zoneLow ? { lowMs: 4000 } : {}) };
  return d;
}
const Z = [{ id: "z1", name: "Hall", area: 10 }];
const H5 = [[9, 1, 2], [10, 6, 8], [11, 5, 7], [12, 4, 6], [13, 2, 3]];
const hasGE = t => t.includes("≥");
const NOTE = "ช่วงที่ภาพหนาแน่นเกินไป (ตัวเลขเป็นค่าต่ำสุด)";

test("no dense anywhere: no sign, no note", () => {
  const { text } = render(mkDay(H5, [], false), Z, "th");
  assert.ok(!hasGE(text)); assert.ok(!text.includes(NOTE));
  assert.ok(text.includes("สูงสุด 0.70 คน/ตร.ม. (LOW)") || text.includes("0.70"), "plain density kept");
});
test("dense top hour: row marked, note lists it, visitors marked", () => {
  const { text } = render(mkDay(H5, [10], false), Z, "th");
  assert.ok(text.includes("≥ 6.0") && text.includes("≥ 8"));
  assert.ok(text.includes(NOTE + ": 10:00"));
  assert.match(text, /≥ \d+\u0001?/, "has sign");
  assert.ok(/ผู้เข้าชมรวม[^\u0001]*\u0001[^\u0001]*≥ /.test(text) || /≥ 50/.test(text), "visitors lower bound");
});
test("zone only: density and level are lower bounds and the note still appears", () => {
  const { text } = render(mkDay(H5, [], true), Z, "th");
  assert.ok(text.includes("≥ 0.70"), "density marked");
  assert.ok(text.includes("(≥ LOW)"), "level marked");
  assert.ok(text.includes(NOTE), "note present for zone-only");
  assert.ok(!/ผู้เข้าชมรวม[^\u0001]*\u0001[^\u0001]*≥/.test(text), "visitors not marked: no dense hour");
});
test("dense hour outside the top 3: note lists it, rows unmarked, visitors marked", () => {
  const { text } = render(mkDay(H5, [13], false), Z, "th");
  assert.ok(text.includes(NOTE + ": 13:00"));
  assert.ok(!/≥ 6\.0/.test(text));
  assert.ok(text.includes("≥ 50"), "visitors 5 x 10 marked");
});
test("three hours + zone: all dense hours in TIME order, not rank order", () => {
  const { text } = render(mkDay(H5, [13, 11, 10], true), Z, "th");
  assert.ok(text.includes(NOTE + ": 10:00, 11:00, 13:00"), text);
  assert.ok(text.includes("≥ 0.70") && text.includes("(≥ LOW)"));
});
test("note colon: full-width in ZH only", () => {
  const zh = render(mkDay(H5, [10], false), Z, "zh").text;
  assert.ok(zh.includes(NOTE + "：10:00"));
  const en = render(mkDay(H5, [10], false), Z, "en").text;
  assert.ok(en.includes(NOTE + ": 10:00"));
});
test("CROWD-ACCURACY.md describes the report as it is", () => {
  const doc = fs.readFileSync(path.join(__dirname, "..", "..", "docs", "CROWD-ACCURACY.md"), "utf8");
  assert.match(doc, /all dense hours of the day in time order/);
  assert.match(doc, /zone density/);
  assert.match(doc, /total visitors/);
});
