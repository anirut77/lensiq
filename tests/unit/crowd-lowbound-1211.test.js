"use strict";
// tests/unit/crowd-lowbound-1211.test.js — Crowd lower-bound marks, follow-up of Fable's review of the peak report (298edf31) and
// the CSV rule "one lower-bound flag per row: 1 = the row includes dense time" (docs/CROWD-ACCURACY.md, Records). Team T2
// crowd-1211; written and locked (evals-locks/crowd-lowbound-1211.sha256) BEFORE the product change. Runs the real report code of
// crowd.js (renderPeak, renderSummary, csv, csvMarketing and the helpers they use) against a tiny DOM stub and the real
// lensiq-crowd.js, as tests/unit/crowd-peak-render.test.js does.
//   L1 printable peak report: in a dense hour's row EVERY count is a lower bound ("≥" on average, peak, visitors, in, out);
//      rows of other hours carry no "≥".
//   L2 day summary (screen and print): when any hour of the day was dense, total visitors and in / out are marked "≥" (as the
//      peak report's total already is); with no dense time the text has no "≥" at all.
//   L3 crowd CSV, the day row (peak, in, out, visitors): its lower-bound flag is 1 when the peak was dense OR any hour was dense
//      (the row's in / out / visitors include that time); 0 when nothing was dense.
//   L4 marketing CSV, summary table (header "ตัวชี้วัด, ค่า, ค่าต่ำสุด (ภาพหนาแน่น)"): the visitors, in and out rows carry the flag
//      (1 when any hour was dense, else 0); the peak row keeps its own flag (dense peak); the hourly table is unchanged.
//   L5 docs/CROWD-ACCURACY.md says which day totals and which row numbers are marked.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const C = require("../../lensiq-crowd.js");

const ROOT = path.join(__dirname, "..", "..");
const src = fs.readFileSync(path.join(ROOT, "crowd.js"), "utf8");
const helpers = src.match(/ {2}const roleName = [\s\S]*?\n {2}const clampN = [^\n]*\n/);
const dwell = src.match(/ {2}function dwellAll\(P\) \{[\s\S]*?\n {2}\}\n/);
const block = src.match(/ {2}function renderPeak\(P\) \{[\s\S]*?(?=\n {2}\/\/ -{10} demo)/);
assert.ok(helpers && dwell && block, "report code found in crowd.js");
const LOW = "ค่าต่ำสุด (ภาพหนาแน่น)";

function load(lang) {
  const boxes = {};
  const mk = () => ({ kids: [], set textContent(v) { this.kids = []; }, appendChild(k) { this.kids.push(k); return k; }, append(...a) { for (const k of a) this.kids.push(k); } });
  const el = (tag, cls, text) => ({ tag, cls, text: text == null ? "" : String(text), kids: [], appendChild(k) { this.kids.push(k); return k; }, append(...a) { for (const k of a) this.kids.push(k); } });
  const T = (key, fb, vars) => String(fb).replace(/\{(\w+)\}/g, (_, k) => (vars && k in vars ? vars[k] : "{" + k + "}"));
  const ctx = { C, T, el, line: null, document: { createElement: tag => el(tag) },
    $: id => (boxes[id] = boxes[id] || mk()), W: { LQI18N: { lang: lang || "th" } },
    ZC: { fmtClock: () => "10:30", fmtMS: () => "1:00", T } };
  vm.createContext(ctx);
  vm.runInContext(helpers[0] + dwell[0] + block[0] + "\n;this.api = { renderPeak, renderSummary, csv, csvMarketing };", ctx);
  return { api: ctx.api, boxes };
}
const flat = n => [n.text, ...(n.kids || []).map(flat)].join("\u0001");
/** a day with five hours of data; `low` = dense hours; in / out per hour so the in / out columns show numbers */
function mkDay(low, peakLow) {
  const d = C.ensureDay({ date: "2026-12-11" });
  for (const [h, avg, peak] of [[9, 1, 2], [10, 6, 8], [11, 5, 7], [12, 4, 6], [13, 2, 3]]) {
    d.hourly.occMs[h] = 120000; d.hourly.occSum[h] = 120000 * avg; d.hourly.peak[h] = peak; d.hourly.uniq[h] = 10 + h; d.hourly.in[h] = 3; d.hourly.out[h] = 2;
  }
  d.in = 15; d.out = 10; d.peak = 8; d.peakAt = Date.UTC(2026, 11, 11, 3, 30); d.peakLow = !!peakLow;
  for (const h of low) C.addLow(d, h, h * 60, 5000);
  return d;
}
const P = day => ({ day, zones: [], settings: { siteName: "Hall" }, log: { items: [] } });
const rowsOf = box => { const out = []; const walk = n => { if (n.tag === "tr") out.push((n.kids || []).map(k => k.text)); for (const k of n.kids || []) walk(k); }; for (const k of box.kids) walk(k); return out; };

test("L1 peak report: every count in a dense hour's row is marked; other rows are not", () => {
  const { api, boxes } = load("th");
  api.renderPeak(P(mkDay([10])));
  const box = Object.values(boxes).find(b => rowsOf(b).length > 1);
  assert.ok(box, "peak table rendered");
  const rows = rowsOf(box).slice(1);
  const dense = rows.find(r => r[1] === "10:00–11:00"), other = rows.filter(r => r[1] !== "10:00–11:00");
  assert.ok(dense, "dense hour listed: " + JSON.stringify(rows));
  assert.deepEqual(dense.slice(2), ["≥ 6.0", "≥ 8", "≥ 20", "≥ 3", "≥ 2"], "dense row: avg, peak, visitors, in, out all lower bounds");
  for (const r of other) assert.ok(!r.join("|").includes("≥"), "row of a clear hour unmarked: " + r.join("|"));
});

test("L2 day summary: totals marked when any hour was dense, untouched otherwise", () => {
  const { api, boxes } = load("th");
  api.renderSummary(P(mkDay([13])));
  const dense = Object.values(boxes).map(b => b.kids.map(flat).join("\u0001")).join("\u0001");
  assert.match(dense, /ผู้เข้าชมรวม \(ประมาณ\)\u0001≥ 105(\u0001|$)/, "total visitors (19+20+21+22+23 = 105) marked: " + dense.slice(0, 400));
  assert.ok(dense.includes("≥ 15 / ≥ 10"), "in / out marked: " + dense.slice(0, 600));
  const { api: a2, boxes: b2 } = load("th");
  a2.renderSummary(P(mkDay([])));
  const clear = Object.values(b2).map(b => b.kids.map(flat).join("\u0001")).join("\u0001");
  assert.ok(!clear.includes("≥"), "no dense time: no lower-bound sign anywhere");
  assert.ok(clear.includes("15 / 10") && /ผู้เข้าชมรวม \(ประมาณ\)\u0001105(\u0001|$)/.test(clear), "plain totals kept");
});

test("L3 crowd CSV day row: flag = dense peak OR any dense hour", () => {
  const { api } = load("th");
  const dayRow = rows => rows.find(r => r[0] === "มากสุดวันนี้");
  const flag = r => r[r.length - 1], lowAt = r => r[r.length - 2];
  let r = dayRow(api.csv(P(mkDay([]))));
  assert.equal(lowAt(r), LOW); assert.equal(flag(r), 0, "nothing dense: 0");
  r = dayRow(api.csv(P(mkDay([12]))));
  assert.equal(flag(r), 1, "a dense hour: the day's in / out / visitors include dense time: 1");
  r = dayRow(api.csv(P(mkDay([], true))));
  assert.equal(flag(r), 1, "dense peak: 1");
  const hourly = api.csv(P(mkDay([12])));
  const hi = hourly.findIndex(x => x[0] === "ชั่วโมง");
  assert.equal(hourly[hi].length, 8, "hourly header unchanged");
});

test("L4 marketing CSV summary: visitors / in / out rows carry the flag; peak row keeps its own", () => {
  const { api } = load("th");
  const find = (rows, k) => rows.find(r => r[0] === k);
  for (const [low, peakLow, want, wantPeak] of [[[], false, 0, 0], [[11], false, 1, 0], [[], true, 0, 1]]) {
    const rows = api.csvMarketing(P(mkDay(low, peakLow)));
    const head = rows.find(r => r[0] === "ตัวชี้วัด");
    assert.deepEqual([...head], ["ตัวชี้วัด", "ค่า", LOW], "summary header unchanged"); // copied out of the vm realm
    for (const k of ["ผู้เข้าชมรวม (ประมาณ)", "เข้าทั้งวัน (เส้นนับ, คน)", "ออกทั้งวัน (เส้นนับ, คน)"]) {
      const r = find(rows, k);
      assert.equal(r.length, 3, k + ": value and flag");
      assert.equal(r[2], want, `${k}: flag ${want} for dense hours ${JSON.stringify(low)}`);
    }
    assert.equal(find(rows, "คนในภาพสูงสุดพร้อมกัน (คน)")[2], wantPeak, "peak row: its own flag");
  }
});

test("L5 docs/CROWD-ACCURACY.md names the marked totals and the per-row flag", () => {
  const md = fs.readFileSync(path.join(ROOT, "docs", "CROWD-ACCURACY.md"), "utf8");
  assert.match(md, /every count in a dense hour's row/i, "peak report rows: every count marked");
  assert.match(md, /total visitors and in \/ out/i, "day summary totals marked");
  assert.match(md, /visitors, in and out rows of the marketing summary/i, "marketing summary rows flagged");
});
