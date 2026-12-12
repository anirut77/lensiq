"use strict";
// tests/unit/hall-stand.test.js — exam hall must-do F4: a standing signal at a seat (docs/acceptance/exam-hall.md, "4. A standing
// signal"; slot S5 / exam-1214, 2026-12-13). Written and locked BEFORE the product change
// (~/LENSIQ-field/evals/gate-hall-h/relock-1214a/). Scripted person boxes only (normalised to the frame): no image, no detector,
// and no accuracy claim (accuracy needs the mock exam, sheet A1-A3).
// Rule under test: each seat learns how tall its seated person's box is (the seat's own baseline, from frames with one person
// who is not standing); a person at that seat whose box is clearly taller than the baseline for long enough = "stand" (Watch).
//   S1 one seated person stands up and stays up 7 s: ONE "stand" event at that seat, level watch, after at least DEFAULTS.standMs;
//      no empty / extra / aisle / lean event from it
//   S2 standing up for 3 s and sitting down again: no event (getting up briefly, e.g. to pick something up)
//   S3 walk mode (an invigilator walking the room): no "stand" event
//   S4 everyone stands at once (an announcement, end of the exam): room event, per-seat "stand" suppressed
//   S5 no baseline (the person is tall from the first frame, never seen seated): no "stand" (nothing to compare with)
//   S6 two rows, front camera: a back-row person standing up has the box centre in the seat in front; the box bottom stays in
//      the own seat: "stand" at the own seat, NOT "extra" at the seat in front and not "aisle"
//   S7 the movement-tic accommodation (ticX 2) doubles the time before "stand", like lean
//   S8 the signal exists: hall source, watch level, Thai label with "ยืน"; EN / ZH labels exist and have no Thai; cleanMsg
//      accepts a "stand" event; it is an objective position event (in the evidence-clip list); docs/EXAM.md has its row
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const E = require("../../lensiq-exam.js");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const THAI = /[ก-ฺเ-๛]/;
const STEP = 200;

const seats4 = () => E.gridSeats({ x: 0, y: 0.2, w: 1, h: 0.75 }, 1, 4);
const sit = i => ({ x: 0.25 * i + 0.07, y: 0.45, w: 0.11, h: 0.4, score: 0.9 });
const up = i => ({ x: 0.25 * i + 0.07, y: 0.22, w: 0.11, h: 0.68, score: 0.9 }); // centre still in the seat, 1.7 x the seated height

/** runs frames every STEP ms from t0 to t1 (exclusive); boxesAt(t) -> persons; returns all events */
function run(mon, t0, t1, boxesAt, o) {
  const ev = [];
  for (let t = t0; t < t1; t += STEP) ev.push(...mon.frame(t, { persons: boxesAt(t), phones: [] }, o || {}));
  return ev;
}
const sigs = (ev, s) => ev.filter(e => e.sig === s);

test("S1 a seated person stands up and stays up: one stand event at that seat, watch, after standMs; nothing else", () => {
  const mon = E.createHallMonitor(seats4());
  const ms = E.DEFAULTS.standMs;
  assert.ok(Number.isFinite(ms) && ms >= 3000 && ms <= 15000, "DEFAULTS.standMs " + ms);
  const seated = [0, 1, 2, 3].map(sit);
  const pre = run(mon, 0, 10000, () => seated);
  assert.deepEqual(pre, [], "no event while everyone sits");
  const t0 = 10000;
  const ev = run(mon, t0, t0 + 7000 + ms, () => [sit(0), up(1), sit(2), sit(3)]);
  const st = sigs(ev, "stand");
  assert.equal(st.length, 1, JSON.stringify(ev));
  assert.equal(st[0].seat, "2"); assert.equal(st[0].lvl, "watch");
  assert.ok(st[0].t - t0 >= ms, "fired after " + (st[0].t - t0) + " ms, standMs " + ms);
  assert.deepEqual(ev.filter(e => e.sig !== "stand"), [], "no other event: " + JSON.stringify(ev));
});

test("S2 standing up for 3 s and sitting down: no event", () => {
  const mon = E.createHallMonitor(seats4());
  const seated = [0, 1, 2, 3].map(sit);
  run(mon, 0, 10000, () => seated);
  const ev = run(mon, 10000, 30000, t => (t < 13000 ? [sit(0), up(1), sit(2), sit(3)] : seated));
  assert.deepEqual(ev, [], JSON.stringify(ev));
});

test("S3 walk mode: no stand event", () => {
  const mon = E.createHallMonitor(seats4());
  run(mon, 0, 10000, () => [0, 1, 2, 3].map(sit));
  const ev = run(mon, 10000, 30000, () => [sit(0), up(1), sit(2), sit(3)], { walk: true });
  assert.deepEqual(sigs(ev, "stand"), [], JSON.stringify(ev));
});

test("S4 everyone stands at once: room event, per-seat stand suppressed", () => {
  const mon = E.createHallMonitor(seats4());
  run(mon, 0, 10000, () => [0, 1, 2, 3].map(sit));
  const ev = run(mon, 10000, 10000 + E.DEFAULTS.standMs + 4000, () => [0, 1, 2, 3].map(up));
  assert.ok(sigs(ev, "room").length >= 1, "a room event: " + JSON.stringify(ev));
  assert.deepEqual(sigs(ev, "stand"), [], JSON.stringify(ev));
});

test("S5 no baseline (never seen seated): no stand event", () => {
  const mon = E.createHallMonitor(seats4());
  const ev = run(mon, 0, 30000, () => [0, 1, 2, 3].map(up));
  assert.deepEqual(sigs(ev, "stand"), [], JSON.stringify(ev));
});

test("S6 two rows: a back-row person standing (box centre in the seat in front) = stand at the own seat, not extra / aisle", () => {
  // front camera: row 1 (upper in the image, y 0.3-0.6) is further away, row 2 (y 0.6-0.9) is nearer
  const seats = E.gridSeats({ x: 0, y: 0.3, w: 1, h: 0.6 }, 2, 2, ["A1", "A2", "B1", "B2"]);
  const mon = E.createHallMonitor(seats);
  const far = j => ({ x: 0.5 * j + 0.2, y: 0.33, w: 0.1, h: 0.2, score: 0.9 });
  const near = j => ({ x: 0.5 * j + 0.18, y: 0.62, w: 0.14, h: 0.25, score: 0.9 });
  const nearUp = j => ({ x: 0.5 * j + 0.18, y: 0.2, w: 0.14, h: 0.65, score: 0.9 }); // centre y 0.525 (row 1), bottom 0.85 (row 2)
  run(mon, 0, 10000, () => [far(0), far(1), near(0), near(1)]);
  const ev = run(mon, 10000, 10000 + E.DEFAULTS.standMs + 4000, () => [far(0), far(1), nearUp(0), near(1)]);
  const st = sigs(ev, "stand");
  assert.equal(st.length, 1, JSON.stringify(ev));
  assert.equal(st[0].seat, "B1");
  assert.deepEqual(ev.filter(e => e.sig !== "stand"), [], "no extra / aisle / empty: " + JSON.stringify(ev));
});

test("S7 movement-tic accommodation (ticX 2) doubles the time before stand", () => {
  const ms = E.DEFAULTS.standMs;
  const mon = E.createHallMonitor(seats4(), { profiles: { 2: { ticX: 2 } } });
  run(mon, 0, 10000, () => [0, 1, 2, 3].map(sit));
  const early = run(mon, 10000, 10000 + ms + 1000, () => [sit(0), up(1), sit(2), sit(3)]);
  assert.deepEqual(sigs(early, "stand"), [], "not before 2 x standMs: " + JSON.stringify(early));
  const later = run(mon, 10000 + ms + 1000, 10000 + 2 * ms + 2000, () => [sit(0), up(1), sit(2), sit(3)]);
  assert.equal(sigs(later, "stand").length, 1, JSON.stringify(later));
});

test("S8 the stand signal: hall / watch, labels in TH / EN / ZH (no Thai in EN / ZH), message, clip list, docs", () => {
  const s = E.SIGNALS.stand;
  assert.ok(s, "SIGNALS.stand");
  assert.equal(s.src, "hall"); assert.equal(s.lvl, "watch"); assert.ok(s.w > 0);
  assert.ok(/ยืน/.test(s.th) && /ที่นั่ง/.test(s.th), s.th);
  const dict = lang => { const w = {}; w.window = w; vm.runInNewContext(read(`i18n/${lang}-exam.js`), w); return w.LQI18N_Q[0][lang]; };
  const en = dict("en")["exam.sig.stand"], zh = dict("zh")["exam.sig.stand"];
  assert.ok(en && /stand/i.test(en) && /seat/i.test(en) && !THAI.test(en), "en: " + en);
  assert.ok(zh && /站/.test(zh) && /座位/.test(zh) && !THAI.test(zh), "zh: " + zh);
  const c = E.cleanMsg({ v: 1, type: "ev", room: "R1", t: 1000, node: "abcdefabcdef", src: "hall", seat: "2", sig: "stand", lvl: "watch", dur: 6000 });
  assert.ok(c.ok, JSON.stringify(c));
  const Clip = require("../../lensiq-exam-clip.js");
  assert.ok(Clip.CLIP_SIGS.includes("stand"), "objective position event: in the evidence-clip list");
  assert.ok(/^\| stand \|/m.test(read("docs/EXAM.md")), "docs/EXAM.md signal table has a stand row");
});
