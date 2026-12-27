"use strict";
// tests/unit/exam-pilot-1228.test.js — exam hall pilot readiness (owner entry 222, B4): when the camera cannot be opened
// (permission refused, no camera, busy) the exam pages say, in Thai / English / Chinese, what to do next instead of only
// "could not open the camera". Locked BEFORE the code (evals-locks/exam-pilot-1228.sha256). Synthetic: no camera, no photo.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
function dict(lang) { const w = {}; w.window = w; vm.runInNewContext(read(`i18n/${lang}-exam.js`), w); return w.LQI18N_Q[0][lang]; }
const D = { en: dict("en"), zh: dict("zh") };
const KEYS = ["exam.hall.camNext", "exam.lab.camNext"];
const TH_RX = /[\u0E00-\u0E7F]/;

test("P1 both exam pages have a next-step text for a camera that cannot be opened, in en and zh without Thai", () => {
  for (const k of KEYS) for (const l of ["en", "zh"]) {
    assert.ok(D[l][k] && D[l][k].length > 30, `${l} ${k} missing or too short`);
    assert.doesNotMatch(D[l][k], TH_RX, `${l} ${k} has Thai`);
  }
});

test("P2 the Thai default sits in the page script, is used in the camera-failure catch next to camErr, and takes no placeholder", () => {
  for (const [file, key, err] of [["exam-hall.js", "exam.hall.camNext", "exam.hall.camErr"], ["exam-lab.js", "exam.lab.camNext", "exam.lab.camErr"]]) {
    const s = read(file);
    const m = new RegExp(`T\\(\\s*"${key.replace(/\./g, "\\.")}",\\s*"((?:[^"\\\\]|\\\\.)*)"`).exec(s);
    assert.ok(m, `${file}: T("${key}", "<Thai>") is missing`);
    assert.match(m[1], TH_RX, `${file}: Thai default`);
    assert.doesNotMatch(m[1], /\{\w+\}/, `${file}: no placeholder in the next-step text`);
    const at = s.indexOf(`T("${err}"`);
    assert.ok(at > 0, `${file}: camErr call`);
    assert.ok(s.slice(at, at + 400).includes(`T("${key}"`), `${file}: camNext is shown in the same status line as camErr`);
    assert.ok(/catch \(e\) \{\s*console\.warn\(e\)/.test(s.slice(at - 400, at)), `${file}: it is in the startCamera catch`);
  }
});

test("P3 the lab text tells the candidate to ask the invigilator for an alternative and that this costs nothing; the hall text says the page does not watch seats", () => {
  assert.match(D.en["exam.lab.camNext"], /invigilator/i);
  assert.match(D.en["exam.lab.camNext"], /alternative/i);
  assert.match(D.en["exam.lab.camNext"], /right to sit the exam/i);
  assert.match(D.en["exam.hall.camNext"], /not watching the seats/i);
  assert.match(D.en["exam.hall.camNext"], /invigilat/i);
  assert.match(D.zh["exam.lab.camNext"], /监考/);
  assert.match(D.zh["exam.hall.camNext"], /监考/);
});

test("P4 hedged wording: no verdict, guarantee or fear words in the new texts", () => {
  const bad = /\b(cheat\w*|guilty|guarantee\w*|fail the exam|punish\w*|catch\w*)\b|作弊|保证|处罚/i;
  for (const k of KEYS) for (const l of ["en", "zh"]) assert.doesNotMatch(D[l][k], bad, `${l} ${k}`);
});

test("P5 the Thai texts in the page scripts carry no verdict wording either", () => {
  for (const f of ["exam-hall.js", "exam-lab.js"]) {
    const m = /T\(\s*"exam\.(?:hall|lab)\.camNext",\s*"((?:[^"\\]|\\.)*)"/.exec(read(f));
    assert.ok(m, f);
    assert.doesNotMatch(m[1], /รับประกัน|ตัดสิทธิ์/, f);
  }
});

test("P6 the bench tool is in the repo, labels every number synthetic and sends nothing off the machine", () => {
  const s = read("tools/exam-hall-bench.mjs");
  assert.match(s, /synthetic/i);
  assert.match(s, /30/);
  assert.doesNotMatch(s, /\bfetch\(|https?:\/\/(?!localhost|127\.0\.0\.1)/, "no external URL or fetch");
  assert.doesNotMatch(s, /exam-faces|LENSIQ-field\/intake/, "never reads real photos");
});
