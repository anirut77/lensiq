"use strict";
// tests/unit/omr-s67-1224.test.js — S67, owner entry 203 (2026-12-24): targeted fix for the break-gate-4 rows that are still
// silent at or above the 2B promise (a pencil mark 15 % or more darker than the paper). Measured before the fix (synthetic,
// break4 set new4, main 39b6854c, numbers only): 145 such rows per teacher setting, 143 of them a light pencil CIRCLE round
// another box next to a pen answer, all on photos the reader cannot vouch for (quality.vouch set; the retake refusal is
// OFF): the circle's score lr (its weakest side) stays under that photo's noise threshold, although faint ink lies round
// most of the box; on a sheet where many boxes carry such a circle, those boxes also sit in the "empty" pool and lift the
// threshold. Pinned here: the SHAPE of a light circle (faint ink in 8+ of the 12 ring sectors, on 2+ sides) is never read as
// an empty box, on any photo. The fix must not loosen anything: break gates 3 / 4, the locked
// omr-x flag gate (<= 10 % extra flags on clear phone photos) and every earlier OMR lock stay as they are; the retake switch
// stays off; break gate 4's 5 % floor is not changed (owner decision, PARKED 184 item 2).
// Written and locked (evals-locks/omr-s67-1224.sha256) BEFORE the reader code. Synthetic photos only, drawn with the locked
// generator (tools/omr-x-eval-gen.mjs; its drawing parts through tools/omr-x-break4.mjs generatorParts()) on unit-only seeds
// 9600-9699 (not in any locked, held-out, break or tune set). No image is written, opened or sent.
const test = require("node:test");
const assert = require("node:assert/strict");
const O = require("../../lensiq-omr.js");

const toGray = ph => {
  const { rgb, w, h } = ph, rgba = new Uint8ClampedArray(w * h * 4);
  for (let p = 0; p < w * h; p++) { rgba[p * 4] = rgb[p * 3]; rgba[p * 4 + 1] = rgb[p * 3 + 1]; rgba[p * 4 + 2] = rgb[p * 3 + 2]; rgba[p * 4 + 3] = 255; }
  return O.toGray(rgba, w, h);
};
const flagged = (r, q) => r.flags[q] === "multi" || r.flags[q] === "unsure";
/** a grainy, low-resolution phone photo (break gate 4 conditions: 3.4-4.2 px/mm, photo noise 16-22) */
function shoot(G, P, g, l, rng) {
  globalThis.__omrBreak4 = { ppm: 3.4 + rng() * 0.8, noise: 16 + rng() * 6 };
  let ph;
  try { ph = G.photograph(P, g, l, rng); } finally { globalThis.__omrBreak4 = null; }
  return { gray: toGray(ph), w: ph.w, h: ph.h };
}

test("S67 (1) a 15-30 % pencil circle round a box next to a pen answer, on EVERY row, grainy small photos, retake off", async () => {
  const { generatorParts } = await import("../../tools/omr-x-break4.mjs");
  const G = await generatorParts();
  let read = 0, rows = 0, silent = 0;
  for (let i = 0; i < 8; i++) {
    const rng = G.mulberry32(9610 + i), g = i % 2 ? "side" : "phone", l = i % 4 < 2 ? "even" : "uneven";
    const L = O.layout({ kind: "box", n: 30, choices: 4, idDigits: 0, labels: "en", examCode: 610 + i });
    const P = new G.Paper(rng); G.drawPrinted(P, L, rng);
    L.q.forEach(row => {
      const a = Math.floor(rng() * 4); let b = Math.floor(rng() * 3); if (b >= a) b++;
      G.clearMark(P, row[a], rng() < 0.5 ? "x" : "tick", rng, L.ring.q);
      G.markCircle(P, row[b], rng, G.pencilInk(0.15 + rng() * 0.15), 0.3 + rng() * 0.12, 1, 0.45, L.ring.q);
    });
    const s = shoot(G, P, g, l, rng), r = O.read(s.gray, s.w, s.h, L, { cancel: "blackout" });
    if (!r.ok) { assert.ok(["dark", "small"].includes(r.why), `${g}-${l} ${9610 + i}: refused ${r.why}`); continue; }
    read++;
    // the shape of a light circle: faint ink in 8+ of the 12 ring sectors on 2+ sides is never read as an empty box
    L.q.forEach((row, q) => row.forEach((b, c) => {
      const f = O.boxFeatures(s.gray, s.w, s.h, r.H, b, L.ring.q);
      if (f.ringF >= 8 && f.dirsF >= 2) assert.notEqual(r.kinds[q][c], "E", `${g}-${l} ${9610 + i} q${q + 1} box ${c}: faint ring (${f.ringF} sectors, ${f.dirsF} sides) read empty`);
    }));
    L.q.forEach((row, q) => { rows++; if (!flagged(r, q)) silent++; });
  }
  assert.ok(read >= 4, `at least 4 of the 8 photos are read (${read})`);
  // before the fix about 3 rows in 4 were silent on such sheets; now at most 1 in 5
  assert.ok(silent <= 0.2 * rows, `silent rows ${silent} / ${rows}`);
});

test("S67 (2) no new teacher work for clean rows: pen answers alone on the same grainy photos are read right or flagged", async () => {
  const { generatorParts } = await import("../../tools/omr-x-break4.mjs");
  const G = await generatorParts();
  let rows = 0, fl = 0;
  for (let i = 0; i < 4; i++) {
    const rng = G.mulberry32(9640 + i), g = i % 2 ? "side" : "phone";
    const L = O.layout({ kind: "box", n: 30, choices: 4, idDigits: 0, labels: "en", examCode: 640 + i });
    const P = new G.Paper(rng); G.drawPrinted(P, L, rng);
    const truth = L.q.map(row => { const a = Math.floor(rng() * 4); G.clearMark(P, row[a], rng() < 0.5 ? "x" : "tick", rng, L.ring.q); return a; });
    const s = shoot(G, P, g, "even", rng), r = O.read(s.gray, s.w, s.h, L, { cancel: "blackout" });
    if (!r.ok) continue;
    truth.forEach((a, q) => {
      rows++;
      if (flagged(r, q)) { fl++; return; }
      assert.deepEqual(r.marks[q], [a], `${g} ${9640 + i} q${q + 1}: pen answer read wrong and not flagged`);
    });
  }
  assert.ok(rows >= 60, `at least 2 photos read (${rows} rows)`);
  assert.ok(fl <= 0.1 * rows, `pen-only rows flagged ${fl} / ${rows} (<= 10 %)`);
});

test("S67 (3) clear phone photos of the locked design (held-out unit seeds): 0 silent, extra flags on clear rows <= 10 %", async () => {
  const { makeSheet } = await import("../../tools/omr-x-eval-gen.mjs");
  let clear = 0, extra = 0;
  for (const [g, i] of [["phone", 0], ["phone", 1], ["side", 0], ["side", 1], ["phone", 2], ["side", 2]]) {
    const s = makeSheet(g, "even", i, 9650), gray = toGray(s.ph);
    for (const mode of ["blackout", "none"]) {
      const r = O.read(gray, s.ph.w, s.ph.h, s.L, { cancel: mode });
      assert.ok(r.ok && r.code.match && r.code.examMatch, `${g}-even-${i} (base 9650, ${mode}) refused: ${r.why}`);
      s.rows.forEach((row, q) => {
        const t = row.truth[mode], f = flagged(r, q), ok = r.marks[q].length === t.m.length && r.marks[q].every((v, k) => v === t.m[k]);
        if (t.amb) { assert.ok(f, `${g}-even-${i} q${q + 1} (${mode}): ambiguous row not flagged`); return; }
        assert.ok(f || ok, `${g}-even-${i} q${q + 1} (${mode}): clear row read wrong and not flagged`);
        if (r.reasons[q] === "blank") return; // the blank group (relock10): counted apart
        clear++; if (f) extra++;
      });
    }
  }
  assert.ok(extra <= 0.1 * clear, `extra flags on clear rows ${extra} / ${clear}`);
  // the retake refusal stays behind its OFF switch
  const src = require("node:fs").readFileSync(require("node:path").join(__dirname, "../../omr.js"), "utf8");
  assert.match(src, /retake: W\.LQ_OMR_RETAKE === true/);
});
