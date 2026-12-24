"use strict";
// tests/unit/exam-hall-fix-1225.test.js — two exam hall faults to fix before any mock exam (S71 plan, items 3 and 4; branch
// integ-exam-fix-1225). Locked BEFORE any product change (evals-locks/exam-hall-fix-1225.sha256). Simulated boxes only.
//   C1 createHallMonitor(seats, cfg, prev) takes over the state of prev: a candidate away 60 s -> 200 s still gets one "empty" and
//      one "back" with the whole time away when the monitor is replaced at 120 s
//   C2 replaced more than once, and before "empty" has fired: "empty" comes at its usual time, once
//   C3 a room mute keeps its end time; an extra person inside it stays quiet, and is signalled again after it
//   C4 the new profiles count from the replacement on: "breaks" while away = no "early", and "empty" waits 3 x emptyMs
//   C5 no third argument (a new exam) = nothing carried over; a seat drawn elsewhere, or a new seat, starts new and its
//      neighbours keep their state
//   C6 the seat's learned seated height and the cooldown of a signal already sent are carried over (no second alert)
//   D1 exam-hall.js: monitoring start builds a fresh monitor, profile / seat edits pass the old one on
//   D2 the "detection stopped" texts exist in TH / EN / ZH, name the camera, and never say that all is well
//   D3 ?v= of the changed scripts is raised, the same on every exam page (preload and tag)
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const E = require("../../lensiq-exam.js");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const STEP = 250;
const seats4 = () => E.gridSeats({ x: 0, y: 0.2, w: 1, h: 0.75 }, 1, 4);
const sit = i => ({ x: 0.25 * i + 0.07, y: 0.45, w: 0.11, h: 0.4, score: 0.9 });
const up = i => ({ x: 0.25 * i + 0.07, y: 0.22, w: 0.11, h: 0.68, score: 0.9 });
const ALL = [0, 1, 2, 3].map(sit), NO2 = [0, 2, 3].map(sit);
function run(mon, t0, t1, boxesAt, o) {
  const ev = [];
  for (let t = t0; t < t1; t += STEP) ev.push(...mon.frame(t, { persons: boxesAt(t), phones: [] }, Object.assign({ elapsedMin: 60 }, o || {})));
  return ev;
}
const sigs = (ev, s, seat) => ev.filter(e => e.sig === s && (seat == null || e.seat === seat));
const away = t => (t >= 60000 && t < 200000 ? NO2 : ALL);

test("C1 away 60 s -> 200 s, monitor replaced at 120 s: one empty, one back with the whole time away", () => {
  const a = E.createHallMonitor(seats4(), {});
  const ev = run(a, 0, 120000, away);
  const b = E.createHallMonitor(seats4(), { profiles: { 4: { readAloud: true } } }, a);
  assert.ok(b.state().seats["2"].seen && !b.state().seats["2"].occupied && b.state().seats["1"].occupied, "state right after: " + JSON.stringify(b.state()));
  assert.ok(Math.abs(b.state().seats["2"].emptySince - 60000) <= 1500, "emptySince " + b.state().seats["2"].emptySince);
  ev.push(...run(b, 120000, 215000, away));
  assert.equal(sigs(ev, "empty").length, 1, JSON.stringify(ev));
  const back = sigs(ev, "back", "2");
  assert.equal(back.length, 1, "one back: " + JSON.stringify(ev));
  assert.ok(Math.abs(back[0].dur - 140000) <= 2000, "time away " + back[0].dur);
  assert.deepEqual(ev.filter(e => e.sig !== "empty" && e.sig !== "back"), [], "nothing else");
});

test("C2 replaced three times before empty is due: empty at its usual time, once", () => {
  const plain = run(E.createHallMonitor(seats4(), {}), 0, 100000, away);
  let mon = E.createHallMonitor(seats4(), {});
  const ev = run(mon, 0, 65000, away);
  for (const t of [65000, 70000, 75000]) { mon = E.createHallMonitor(seats4(), {}, mon); ev.push(...run(mon, t, t + 5000, away)); }
  ev.push(...run(mon, 80000, 100000, away));
  assert.deepEqual(ev, plain, "same events as without a replacement");
  assert.equal(sigs(ev, "empty", "2").length, 1);
});

test("C3 a 60 s room mute survives; the muted signal is not raised inside it, and a new one is after it", () => {
  const a = E.createHallMonitor(seats4(), {});
  run(a, 0, 10000, () => ALL);
  a.mute(10000, 60000);
  const b = E.createHallMonitor(seats4(), { profiles: { 1: { breaks: true } } }, a);
  assert.equal(b.suppressedUntil(), 70000);
  const two = [...ALL, { x: 0.25 * 2 + 0.1, y: 0.45, w: 0.11, h: 0.4, score: 0.9 }];
  assert.deepEqual(sigs(run(b, 10000, 60000, () => two), "extra"), [], "quiet inside the muted minute");
  assert.ok(b.state().suppressed >= 1, "counted as suppressed");
  run(b, 60000, 180000, () => ALL);
  assert.ok(sigs(run(b, 180000, 200000, () => two), "extra", "3").length >= 1, "signalled again after the mute");
});

test("C4 the new profile counts from then on: breaks = no early, empty after 3 x emptyMs", () => {
  const early = { elapsedMin: 5 };
  const plain = run(E.createHallMonitor(seats4(), {}), 0, 300000, t => (t >= 60000 ? NO2 : ALL), early);
  assert.equal(sigs(plain, "early", "2").length, 1, "without the accommodation there is an early signal");
  const a = E.createHallMonitor(seats4(), {});
  const ev = run(a, 0, 70000, t => (t >= 60000 ? NO2 : ALL), early);
  const b = E.createHallMonitor(seats4(), { profiles: { 2: { breaks: true } } }, a);
  ev.push(...run(b, 70000, 300000, () => NO2, early));
  assert.equal(sigs(ev, "early").length, 0, JSON.stringify(ev));
  const em = sigs(ev, "empty", "2");
  assert.equal(em.length, 1);
  assert.ok(em[0].dur >= 3 * E.DEFAULTS.emptyMs && em[0].dur < 3 * E.DEFAULTS.emptyMs + 1500, "empty after " + em[0].dur);
});

test("C5 a new exam carries nothing; a redrawn or added seat starts new, its neighbours keep theirs", () => {
  const a = E.createHallMonitor(seats4(), {});
  run(a, 0, 100000, away); a.mute(100000, 60000);
  const fresh = E.createHallMonitor(seats4(), {});
  assert.equal(fresh.suppressedUntil(), -Infinity);
  assert.ok(Object.values(fresh.state().seats).every(s => !s.seen && !s.occupied && s.emptySince == null));
  const s2 = seats4(); s2[2].poly = s2[2].poly.map(p => [p[0], Math.max(0, p[1] - 0.15)]); s2.push({ id: "9", poly: [[0, 0], [0.1, 0], [0.1, 0.1]] });
  const st = E.createHallMonitor(s2, {}, a).state().seats;
  assert.ok(!st["3"].seen && !st["9"].seen, "redrawn and new seat start new");
  assert.ok(st["1"].seen && st["2"].seen && st["2"].emptySince != null, "neighbours keep their state");
});

test("C6 seated height and cooldowns are carried over: a stand alert goes on working and is not sent twice", () => {
  const a = E.createHallMonitor(seats4(), {});
  run(a, 0, 10000, () => ALL);
  const b = E.createHallMonitor(seats4(), {}, a), standing = [sit(0), up(1), sit(2), sit(3)];
  const e1 = run(b, 10000, 20000, () => standing);
  assert.equal(sigs(e1, "stand", "2").length, 1, "the learned height is still known: " + JSON.stringify(e1));
  const c = E.createHallMonitor(seats4(), {}, b);
  assert.deepEqual(run(c, 20000, 40000, () => standing), [], "no second alert for the same standing person");
});

test("D1 exam-hall.js: start = fresh monitor; profile and seat edits hand the old one over", () => {
  const code = read("exam-hall.js").replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`\\])\/\/.*$/gm, "$1");
  assert.equal((code.match(/createHallMonitor\(/g) || []).length, 1, "one place builds the monitor");
  assert.match(code, /if \(monitoring\) \{ scSet\(false\); pcSet\(false\); rebuild\(\);/, "start: nothing carried over");
  assert.equal((code.match(/if \(monitoring\) rebuild\(true\)/g) || []).length, 2, "seat edit and profile message: carried over");
});

test("D2 the detection texts: TH / EN / ZH, name the camera, never 'all well'", () => {
  const src = read("exam-hall.js");
  const dict = l => { const w = {}; w.window = w; vm.runInNewContext(read(`i18n/${l}-exam.js`), w); return w.LQI18N_Q[0][l]; };
  const en = dict("en"), zh = dict("zh");
  const th = k => (new RegExp(`T\\("${k.replace(/\./g, "\\.")}", "([^"]+)"`).exec(src) || [])[1];
  const K = "exam.hall.detStop";
  assert.match(th(K), /หยุด/); assert.match(th(K), /กล้อง/);
  assert.match(en[K], /detection (has )?stopped/i); assert.match(en[K], /camera/i);
  assert.match(zh[K], /检测/); assert.match(zh[K], /停止/); assert.match(zh[K], /摄像头/);
  assert.doesNotMatch([th(K), en[K], zh[K]].join(" "), /ปกติดี|เรียบร้อย|all clear|all good|一切正常/i);
  const R = "exam.hall.detBack";
  assert.ok(th(R) && en[R] && zh[R], "a text for the recovery");
});

test("D3 ?v= raised and equal on every exam page", () => {
  const PAGES = ["exam.html", "exam-lab.html", "exam-dashboard.html", "exam-hall.html"];
  const min = { "lensiq-exam.js": 13, "i18n/zh-exam.js": 15, "exam-hall.js": 11 };
  for (const [f, v] of Object.entries(min)) {
    const seen = PAGES.flatMap(p => [...read(p).matchAll(new RegExp(`(?:src|href)="${f.replace(/[./]/g, "\\$&")}\\?v=(\\d+)"`, "g"))].map(m => +m[1]));
    assert.ok(seen.length >= 2, f + " found");
    assert.equal(new Set(seen).size, 1, f + ": one ?v: " + seen);
    assert.ok(seen[0] >= v, f + " ?v=" + seen[0]);
  }
});
