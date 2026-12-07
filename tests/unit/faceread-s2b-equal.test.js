// tests/unit/faceread-s2b-equal.test.js — FIXED TEST "faceread-s2b-1207" (owner inbox entry 93, branch face-s2b-1207), locked BEFORE
// the product change (evals-locks/faceread-s2b-1207.sha256). Owner: "do not choose between speed and accuracy": the face page may
// make its first control usable while the reading files load in the background, but the reading must stay exactly what main gives.
// This half proves it for the reading engine (FRCore), on fixed synthetic, non-personal inputs (no photo of anyone):
//   Q1 same output as main: FRCore.analyze(pts, img, age) and FRCore.buildFacts(R, {topic}) for 6 synthetic faces x 4 topics hash
//      (canonical JSON, numbers to 10 significant digits) to the values recorded from main 25a45bb9 (faceread.js + faceread-kb.js);
//   Q2 same output when the reading tables arrive AFTER faceread.js (the page order the S2 change needs: faceread-kb.js loaded in
//      the background): faceread.js runs in a browser-like context with no FR_KB, FR_KB is added later, and the same calls give the
//      same hashes (never a reading without its tables, never a different one). Fails on main (there the reading is null).
//   Q3 same detector and the same settings: the model list, model folder, input sizes and score threshold in faceread.js, and the
//      tier-1 switch in lensiq-config.js, are the lines main has; the model files and face-api.js have main's bytes.
// Inputs: FRCore.synthFace(box) (the page's own synthetic 68-point face) with seeded jitter, and a seeded synthetic picture.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const crypto = require("node:crypto");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const sha = b => crypto.createHash("sha256").update(b).digest("hex");

const { run, CASES } = require("./faceread-s2b-lib.cjs");
// recorded from main 25a45bb9 (node, faceread.js + faceread-kb.js required as in every other unit test)
const MAIN = JSON.parse(fs.readFileSync(path.join(__dirname, "faceread-s2b-golden.json"), "utf8"));

test("Q1 FRCore gives main's output on the fixed synthetic faces (analyze + buildFacts, 6 faces x 4 topics)", () => {
  delete require.cache[require.resolve("../../faceread.js")];
  const got = run(require("../../faceread.js"));
  assert.equal(MAIN.cases.length, CASES.length);
  assert.ok(MAIN.cases.every(c => c.reading), "the recorded main output has a reading for every face");
  assert.deepEqual(got, MAIN.cases);
});

test("Q2 the same output when faceread-kb.js arrives after faceread.js (browser order of the S2 page; no reading without its tables)", () => {
  const ctx = /** @type {any} */ ({ console, Math, JSON, Date });
  ctx.window = ctx; ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(read("faceread.js"), ctx, { filename: "faceread.js" }); // no FR_KB, no require: as in the page before the tables arrive
  assert.ok(ctx.FRCore, "faceread.js defines FRCore without faceread-kb.js");
  vm.runInContext(read("faceread-kb.js"), ctx, { filename: "faceread-kb.js" }); // the tables arrive later
  assert.ok(ctx.FR_KB, "faceread-kb.js defines FR_KB in the page");
  const got = JSON.parse(JSON.stringify(run(ctx.FRCore)));
  assert.deepEqual(got, MAIN.cases);
});

test("Q3 the same detector, model files and settings as main (model 247 decision untouched)", () => {
  const js = read("faceread.js");
  for (const line of [
    "nets = function () { return [faceapi.nets.tinyFaceDetector, faceapi.nets.faceLandmark68Net]; }",
    'return n.loadFromUri("vendor/models/");',
    "new faceapi.TinyFaceDetectorOptions({ inputSize: size || 320, scoreThreshold: 0.45 })",
    "var list = await detectAll(cv, 512); if (!list.length) list = await detectAll(cv, 320);",
    "capt.push(await withTimeout(detectAll(cv, 320), DET_MS * 2, \"DetectTimeout\"), cv.width, cv.height)",
    "MP = window.LENSIQ_FACEREAD_TIER1 === true"
  ]) assert.ok(js.includes(line), "faceread.js keeps: " + line);
  const cfg = read("lensiq-config.js").split("\n").filter(l => /LENSIQ_FACEREAD_TIER1/.test(l) && !/^\s*(\/\/|\*)/.test(l));
  assert.deepEqual(cfg.map(l => l.trim()), MAIN.tier1Lines, "the tier-1 switch line(s) in lensiq-config.js");
  const files = {};
  for (const f of ["vendor/face-api.js"].concat(fs.readdirSync(path.join(ROOT, "vendor/models")).filter(n => /^(tiny_face_detector|face_landmark_68_model)/.test(n)).map(n => "vendor/models/" + n)))
    files[f] = sha(fs.readFileSync(path.join(ROOT, f)));
  assert.deepEqual(files, MAIN.files);
});

