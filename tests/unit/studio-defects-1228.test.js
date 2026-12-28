"use strict";
// tests/unit/studio-defects-1228.test.js - owner entry 226 P2: the three most-named no-outfit defect classes (ACCURACY.md section 11 /
// 11b: scene kept beside the head, a matte that lost the person's head, a matte that lost the torso) are found by the pure checks in
// studio-qa.js. SYNTHETIC masks only (tests/unit/fixtures/studio-defect-synth.js); no photos, no network, no AI.
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const Q = require(path.join(__dirname, "..", "..", "studio-qa.js"));
const S = require("./fixtures/studio-defect-synth.js");
const N = 40;
const run = (c, extra = {}) => Q.noOutfitCheck({ keep: c.keep, W: c.W, H: c.H, face: c.face, ...extra });
const idl = (c, extra = {}) => Q.idLeftovers({ pa: c.keep, W: c.W, H: c.H, face: { cx: c.face.cx, chinY: c.face.chinY, fw: c.face.fw }, ...extra });

test("D1 clean synthetic portraits: noOutfitCheck passes and idLeftovers (with and without the scene option) has no findings", () => {
  for (let i = 1; i <= N; i++) {
    const c = S.make("clean", i);
    assert.equal(run(c).pass, true, "clean " + i + " " + JSON.stringify(run(c).fails));
    assert.equal(idl(c).ok, true, "clean idLeftovers " + i);
    const r = idl(c, { scene: {} });
    assert.equal(r.ok, true, "clean idLeftovers scene " + i);
    assert.deepEqual(r.attached, []);
  }
});

test("D2 scene kept beside the head and joined to the person: found by idLeftovers({scene}) with a mark, hair/skin beside the head still allowed", () => {
  for (let i = 1; i <= N; i++) {
    const c = S.make("flagAttached", i), r = idl(c, { scene: {} });
    assert.equal(r.ok, false, "case " + i);
    assert.equal(r.attached.length, 1, "case " + i);
    const m = r.attached[0]; assert.ok(m.w > 10 && m.h > 10, JSON.stringify(m));
    assert.ok(m.y + m.h <= c.face.chinY + 1, "mark stays above the chin: " + JSON.stringify(m));
    // the same block as hair is not a finding
    const hair = new Float32Array(c.keep); const ok = idl(c, { scene: { hair } }); assert.deepEqual(ok.attached, [], "hair mask excuses it " + i);
  }
  // without the option idLeftovers keeps its old result shape (no attached key is counted)
  assert.equal(idl(S.make("flagAttached", 1)).ok, true);
});

test("D3 a matte that lost the person's head fails both checks as cut-noface (mark on the face area)", () => {
  for (let i = 1; i <= N; i++) {
    const c = S.make("noFace", i), r = run(c);
    assert.equal(r.pass, false, "case " + i);
    assert.ok(r.fails.includes("cut-noface"), "case " + i + " " + JSON.stringify(r.fails));
    const m = r.marks.find(k => k.k === "cut-noface"); assert.ok(m && Math.abs(m.x + m.w / 2 - c.face.cx) < c.face.fw, JSON.stringify(m));
    assert.ok(idl(c).cuts.some(k => k.k === "noface"), "idLeftovers " + i);
  }
});

test("D4 a matte that lost the torso (head and neck only) fails both checks as cut-torso", () => {
  for (let i = 1; i <= N; i++) {
    const c = S.make("noTorso", i), r = run(c);
    assert.equal(r.pass, false, "case " + i);
    assert.ok(r.fails.includes("cut-torso"), "case " + i + " " + JSON.stringify(r.fails));
    assert.ok(idl(c).cuts.some(k => k.k === "torso"), "idLeftovers " + i);
  }
});

test("D5 noOutfitCheck still reports the attached scene exactly as before (hair and skin exceptions unchanged), and a tiny mask is still 'empty' only", () => {
  for (let i = 1; i <= N; i++) { const c = S.make("flagAttached", i), r = run(c); assert.ok(r.fails.includes("attached"), "case " + i); }
  const tiny = S.fill((x, y) => Math.hypot(x - 260, y - 170) < 20);
  assert.deepEqual(Q.noOutfitCheck({ keep: tiny, W: S.W, H: S.H, face: S.make("clean", 1).face }).fails, ["empty"]);
});

test("D6 head-and-shoulders crops that really are short (torso present, ending at the frame bottom) are not 'cut-torso'", () => {
  const c = S.make("clean", 3), keepShort = S.fill((x, y) => c.keep[y * S.W + x] > .5 && y < 420);
  const r = Q.noOutfitCheck({ keep: keepShort, W: S.W, H: S.H, face: c.face });
  assert.ok(!r.fails.includes("cut-torso") && !r.fails.includes("cut-noface"), JSON.stringify(r.fails));
});
