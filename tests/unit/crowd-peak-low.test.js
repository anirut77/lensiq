"use strict";
// tests/unit/crowd-peak-low.test.js — Crowd leftover (docs/CROWD-ACCURACY.md "Not marked yet: the printable peak report").
// Written and locked BEFORE the product change. The printable peak-hour report must mark numbers that include
// dense-scene time as a lower bound, like the summary and the CSV already do:
//   (relock3: lint fix, regex spaces; relock2: the flags exist only when true, so the locked deepEqual of crowd-report.test.js on old days keeps its shape)
//   peakReport(): each hour row has low = true when that hour has dense time (day.lowH[h] > 0); the busiest zone has
//     low = true when its lowMs > 0; the report has peakLow (day peak reached while dense). Older days: all false.
//   crowd.js renderPeak(): shows "≥ " before low peak numbers and a note line (reusing key cr.sum.low) when any hour is low.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const C = require("../../lensiq-crowd.js");

const src = fs.readFileSync(path.join(__dirname, "..", "..", "crowd.js"), "utf8");
test("peakReport: old day without dense records has no low flags", () => {
  const d = C.ensureDay({ date: "2026-12-08" });
  const rp = C.peakReport(d, []);
  assert.ok(!rp.peakLow);
  for (const r of rp.hours) assert.ok(!r.low);
  assert.equal(rp.zone, null);
});
test("peakReport: hour and zone and day peak carry the dense flag", () => {
  const d = C.ensureDay({ date: "2026-12-08" });
  const z = { id: "z1", name: "A", area: 10 };
  d.zones.z1 = { occMs: 60000, occSum: 60000 * 5, peak: 7, visits: 1, lowMs: 5000 };
  d.peak = 9; d.peakAt = Date.now(); d.peakLow = true;
  C.addLow(d, 10, 0, 5000);
  d.hourly.occMs[10] = 120000; d.hourly.occSum[10] = 120000 * 6; d.hourly.peak[10] = 8;
  d.hourly.occMs[11] = 120000; d.hourly.occSum[11] = 120000 * 3; d.hourly.peak[11] = 4;
  const rp = C.peakReport(d, [z]);
  assert.equal(rp.peakLow, true);
  assert.equal(rp.zone.low, true);
  for (const r of rp.hours) assert.equal(!!r.low, r.h === 10);
  const d2 = C.ensureDay({ date: "2026-12-08" });
  d2.zones.z1 = { occMs: 60000, occSum: 60000, peak: 2, visits: 1 };
  assert.ok(!C.peakReport(d2, [z]).zone.low);
});
test("crowd.js renderPeak marks low numbers and notes dense hours", () => {
  const m = src.match(/function renderPeak\(P\) \{[\s\S]*?\n {2}\}\n/);
  assert.ok(m, "renderPeak found");
  const body = m[0];
  assert.match(body, /p\.low/, "hour rows read the low flag");
  assert.match(body, /"≥ "/, "uses the lower-bound sign");
  assert.match(body, /cr\.sum\.low/, "dense-hours note reuses the summary key");
  assert.match(body, /rp\.zone\.low/, "zone peak marked");
});
