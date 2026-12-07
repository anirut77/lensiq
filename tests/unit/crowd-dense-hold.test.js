"use strict";
// tests/unit/crowd-dense-hold.test.js — Crowd F6/A4 follow-up (Fable review of bcada14e, owner entry 93). Written and locked
// (evals-locks/crowd-dense-b-1207.sha256) BEFORE the product change. Covers:
//   hold: once on, the dense warning stays on for 30 s after the last dense frame unless the scene is clearly sparse and
//     confident (10 frames in a row, >= 20 boxes in them, mean score >= 0.7); a collapse to a few low-score boxes or to no
//     boxes keeps it on for the whole 30 s. The rule thresholds of bcada14e are unchanged.
//   records: dense time per hour / minute kept in new optional fields (lowH, lowM) so old records keep their shape.
//   wording: the warning says capacity alerts may not fire (TH / EN / ZH); new CSV / summary keys exist in EN and ZH.
//   cache: the English dictionary is fetched with the same ?v as zh-crowd.js (one ?v per file).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const C = require("../../lensiq-crowd.js");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const frames = JSON.parse(read("tests/fixtures/crowd-dense/frames.json"));
const box = a => ({ x: a[0] / 1000, y: a[1] / 1000, w: a[2] / 1000, h: a[3] / 1000, score: a[4] / 100, label: "person" });
const crowded = frames.scenes.find(s => s.set === "crowded").frames;
const spread = (n, score) => Array.from({ length: n }, (_, i) => ({ x: 0.05 + i * 0.2, y: 0.3, w: 0.06, h: 0.3, score, label: "person" }));

/** crowded frames at 5 Hz from t = 0 until the watch is on and 10 frames have passed; returns the time of the last frame */
function turnOn(w) {
  let t = 0;
  for (let i = 0; i < 10; i++, t += 200) w.push(crowded[i % crowded.length].map(box), t);
  assert.equal(w.state().on, true, "crowded scene turns the warning on");
  return t - 200;
}

test("thresholds of bcada14e unchanged; hold constants fixed by reasoning (30 s, mean score 0.7, 20 boxes in 10 frames)", () => {
  assert.deepEqual({ ...C.DENSE }, { cap: 40, nearCap: 30, minN: 6, iom: 0.3, overlapShare: 0.55, lowScore: 0.6, lowShare: 0.35,
    onOf: 3, onNeed: 2, offAfter: 10, holdMs: 30000, confScore: 0.7, confBoxes: 20 });
});

test("hold: a collapse to no boxes keeps the warning on for 30 s after the last dense frame, then it goes off", () => {
  const w = C.createDenseWatch(), last = turnOn(w);
  let t = last + 200;
  for (; t < last + 30000; t += 200) assert.equal(w.push([], t).on, true, `still on at +${t - last} ms`);
  for (let i = 0; i < 3; i++, t += 200) w.push([], t);
  assert.equal(w.state().on, false, "off after the 30 s hold");
});

test("hold: a collapse to a few low-confidence boxes keeps it on for the 30 s", () => {
  const w = C.createDenseWatch(), last = turnOn(w);
  for (let t = last + 200; t < last + 30000; t += 200) assert.equal(w.push(spread(4, 0.5), t).on, true, `+${t - last} ms`);
});

test("hold ends early when the scene is clearly sparse and confident (10 frames, mean score >= 0.7)", () => {
  const w = C.createDenseWatch(), last = turnOn(w);
  let t = last + 200, n = 0;
  while (w.push(spread(4, 0.85), t).on) { t += 200; n++; assert.ok(n < 12, "off within 12 confident frames"); }
  assert.ok(n >= 9, "not before 10 clear frames: " + n);
  const w2 = C.createDenseWatch(), l2 = turnOn(w2);
  let on = true;
  for (let i = 1; i <= 20; i++) on = w2.push(spread(1, 0.9), l2 + i * 200).on;
  assert.equal(on, true, "one confident box per frame is too little evidence (20 boxes needed over the 10 frames)");
});

test("without timestamps every frame counts as 200 ms (5 Hz): 150 empty frames = the 30 s hold", () => {
  const w = C.createDenseWatch();
  for (let i = 0; i < 10; i++) w.push(crowded[i % crowded.length].map(box));
  assert.equal(w.state().on, true);
  for (let i = 0; i < 148; i++) assert.equal(w.push([]).on, true, "frame " + i);
  for (let i = 0; i < 3; i++) w.push([]);
  assert.equal(w.state().on, false);
});

test("records: addLow fills optional lowH / lowM; ensureDay keeps valid ones, drops bad ones; newDay shape unchanged; compactDay drops lowM", () => {
  assert.deepEqual(Object.keys(C.newDay("2026-12-07")).sort(), ["conv", "date", "funnel", "heat", "heatH", "hourly", "in", "minutes", "out", "peak", "peakAt", "q15", "zones"]);
  assert.deepEqual(Object.keys(C.newDay("x").hourly).sort(), ["in", "occMs", "occSum", "out", "peak", "uniq"]);
  const d = C.newDay("2026-12-07");
  C.addLow(d, 10, 615, 200); C.addLow(d, 10, 615, 200); C.addLow(d, 11, 660, 0);
  assert.equal(d.lowH.length, 24); assert.equal(d.lowH[10], 400); assert.equal(d.lowH[11], 0); assert.deepEqual(d.lowM, { 615: 400 });
  assert.equal(C.isLowHour(d, 10), true); assert.equal(C.isLowHour(d, 11), false); assert.equal(C.isLowMinute(d, 615), true); assert.equal(C.isLowMinute(d, 616), false);
  const plain = C.ensureDay({ date: "x" });
  assert.ok(!("lowH" in plain) && !("lowM" in plain), "old records get no new fields");
  assert.equal(C.isLowHour(plain, 3), false);
  const bad = C.ensureDay({ date: "x", lowH: [1, 2], lowM: { 5: -1, 6: 30, abc: 4, 2000: 5 } });
  assert.ok(!("lowH" in bad)); assert.deepEqual(bad.lowM, { 6: 30 });
  const c = C.compactDay(JSON.parse(JSON.stringify(d)));
  assert.ok(!("lowM" in c) || Object.keys(c.lowM).length === 0, "the minute map goes with the minutes"); assert.equal(c.lowH[10], 400);
});

test("wording: the dense warning says capacity alerts may not fire (TH / EN / ZH); new keys in EN and ZH, no Thai", () => {
  const js = read("crowd.js");
  assert.match(js, /"cr\.dense\.warn", "ภาพหนาแน่นเกินไป ตัวเลขอาจต่ำกว่าจริง[^"]*การแจ้งเตือนจำนวนสูงสุดของโซนอาจไม่ทำงาน/);
  const load = (f, l) => { const w = {}; w.window = w; vm.runInNewContext(read("i18n/" + f), w); return Object.assign({}, ...w.LQI18N_Q.map(d => d[l] || {})); };
  const en = load("en-crowd.js", "en"), zh = load("zh-crowd.js", "zh");
  assert.match(en["cr.dense.warn"], /^Scene too crowded: the number may be lower than the real count.*capacity alerts may not fire/);
  assert.match(zh["cr.dense.warn"], /^画面过于拥挤，数字可能低于实际人数.*区域人数上限提醒可能不会触发/);
  for (const k of ["cr.csv.low", "cr.sum.low", "cr.sum.lowV"]) {
    assert.ok(en[k] && zh[k], k); assert.ok(!/[ก-๛]/.test(en[k] + zh[k]), k + " no Thai");
    assert.match(js, new RegExp(`T\\("${k.replace(/\./g, "\\.")}", "[^"]*[ก-๛]`), k + " Thai fallback");
  }
  assert.match(js, /T\("cr\.csv\.low", "ค่าต่ำสุด \(ภาพหนาแน่น\)"/);
});

test("cache: the English dictionary is fetched with zh-crowd.js's own ?v (one ?v per file)", () => {
  const html = read("crowd.html"), vs = [...html.matchAll(/i18n\/zh-crowd\.js\?v=(\d+)/g)].map(m => m[1]);
  assert.equal(vs.length, 1, "one zh-crowd.js tag");
  const i18n = read("lensiq-i18n.js");
  assert.match(i18n, /m = \/\^\(\.\*\?i18n\\\/\)zh-\(\[\\w-\]\+\\\.js\)\(\\\?\.\*\)\?\$\/\.exec\(src\)/);
  assert.match(i18n, /var url = m\[1\] \+ l \+ "-" \+ m\[2\] \+ \(m\[3\] \|\| ""\);/, "the query (?v=) of the zh tag is copied to the en URL");
});
