"use strict";
// tests/unit/crowd-dense.test.js — Crowd F6/A4 (owner entry 93): the dense-scene warning. Written and locked
// (evals-locks/crowd-dense-1207.sha256) BEFORE the product change, with the synthetic set it measures
// (tests/fixtures/crowd-dense/ = ~/LENSIQ-field/evals/crowd-dense-1207/frames.json + manifest.json, tools/crowd-dense-gen.mjs).
// Source class of every number here: SYNTHETIC (simulated person-detector output, no images).
// Play rule (PROTOCOL.md, same as tools/crowd-dense-eval.mjs and tests/e2e/crowd-dense.e2e.mjs): each scene starts from a fresh
// watch (Stop / Start camera) and plays 10 frames at 5 Hz, its frames repeating; "warned" = the watch is on at any frame.
// Targets: every dense / crowded scene warns; no sparse / medium scene warns.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const C = require("../../lensiq-crowd.js");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const FIX = "tests/fixtures/crowd-dense/";
const frames = JSON.parse(read(FIX + "frames.json")), man = JSON.parse(read(FIX + "manifest.json"));
const PLAY_FRAMES = 10;
const box = a => ({ x: a[0] / 1000, y: a[1] / 1000, w: a[2] / 1000, h: a[3] / 1000, score: a[4] / 100, label: "person" });
function play(fr) {
  const w = C.createDenseWatch();
  let warned = false;
  for (let i = 0; i < PLAY_FRAMES; i++) if (w.push(fr[i % fr.length].map(box)).on) warned = true;
  return warned;
}

test("the locked set: 4 sets x 8 scenes x 8 frames, synthetic, labels by set, boxes as the page receives them", () => {
  assert.equal(frames.source, "synthetic"); assert.equal(man.source, "synthetic");
  assert.equal(frames.cap, 40); assert.equal(frames.minScore, 0.4); assert.equal(frames.hz, 5);
  assert.equal(frames.scenes.length, 32);
  const label = new Map(man.scenes.map(s => [s.id, s]));
  for (const set of ["sparse", "medium", "dense", "crowded"]) {
    const ss = frames.scenes.filter(s => s.set === set);
    assert.equal(ss.length, 8, set);
    for (const s of ss) {
      const m = label.get(s.id);
      assert.ok(m, s.id); assert.equal(m.set, set); assert.equal(m.dense, set === "dense" || set === "crowded", s.id);
      assert.equal(s.frames.length, 8, s.id);
      for (const f of s.frames) {
        assert.ok(f.length <= 40, s.id + ": at most the page's 40 boxes");
        for (const b of f) assert.ok(b.length === 5 && b[4] >= 40 && b[2] > 0 && b[3] > 0, s.id + " " + JSON.stringify(b));
      }
    }
  }
});

test("targets: every dense / crowded scene raises the warning, no sparse / medium scene does", () => {
  const label = new Map(man.scenes.map(s => [s.id, s.dense]));
  const wrong = [];
  for (const s of frames.scenes) { const w = play(s.frames); if (w !== label.get(s.id)) wrong.push(`${s.id}: dense=${label.get(s.id)} warned=${w}`); }
  assert.deepEqual(wrong, []);
});

test("watch: empty scene never warns; reset() starts over; the cap matches the page's detector cap", () => {
  assert.equal(C.DENSE.cap, 40);
  assert.match(read("lensiq-zonecam.js"), /detectPeople\(model, video, \{[^}]*max: 40[^}]*\}/, "LQZoneCam asks the detector for at most 40 boxes");
  const w = C.createDenseWatch();
  for (let i = 0; i < 20; i++) assert.equal(w.push([]).on, false);
  const crowd = frames.scenes.find(s => s.set === "crowded").frames;
  let on = false;
  for (let i = 0; i < PLAY_FRAMES; i++) on = w.push(crowd[i % crowd.length].map(box)).on || on;
  assert.equal(on, true, "a crowded scene turns it on");
  w.reset();
  assert.equal(w.push([]).on, false, "reset() clears the warning at once");
});

test("page wiring + wording: #crDense alert, TH / EN / ZH text, lower-bound mark", () => {
  const html = read("crowd.html"), js = read("crowd.js");
  assert.match(html, /<p [^>]*id="crDense"[^>]*role="alert"[^>]*hidden><\/p>|<p [^>]*id="crDense"[^>]*hidden[^>]*role="alert"[^>]*><\/p>/);
  assert.match(js, /C\.createDenseWatch\(/);
  assert.match(js, /"cr\.dense\.warn", "ภาพหนาแน่นเกินไป ตัวเลขอาจต่ำกว่าจริง/);
  assert.match(js, /"cr\.dense\.tile", "ภาพหนาแน่นเกินไป ตัวเลขอาจต่ำกว่าจริง"/);
  assert.match(js, /"≥ "/);
  const en = read("i18n/en-crowd.js"), zh = read("i18n/zh-crowd.js");
  for (const k of ["cr.dense.warn", "cr.dense.tile"]) {
    assert.match(en, new RegExp(`"${k.replace(/\./g, "\\.")}": "Scene too crowded: the number may be lower than the real count`), "en " + k);
    assert.match(zh, new RegExp(`"${k.replace(/\./g, "\\.")}": "画面过于拥挤，数字可能低于实际人数`), "zh " + k);
  }
});
