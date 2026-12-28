"use strict";
// tests/unit/omr-gate4-1229.test.js — lane O2 (OWNER-INBOX 229, 29 Dec 2026): attack the silent break-gate-4 rows whose pencil mark is
// 15 % or more darker than the paper (the 2B promise; 360 of 33,187 rows after S67, SYNTHETIC sheets only, tools/omr-x-gate4-causes.mjs
// splits them by cause), WITHOUT changing any threshold: break gate 4's 5 % floor, the flag gate's 10 %, every BOX constant that already
// exists, the retake switch (OFF) and every earlier OMR lock stay as they are. Measured before the fix (this file's seeds, current
// reader, numbers only): circle family 66 silent of 480 rows, pen-only 47 flagged of 390 rows. The cause found: on 3 in 4 of the
// remaining rows the light circle's score lr sits at 0.6-1.0 x the photo's noise threshold tr (the weakest side of the ring sinks
// into the grain) while faint ink is plainly there in 3+ ring sectors; such a box is "too light" (flagged), not empty.
// Written and locked (evals-locks/omr-gate4-1229.sha256) BEFORE the reader code. Synthetic photos only, unit-only seeds 9700-9915 (no
// locked, held-out, break or tune set uses them). No image is written, opened or sent; no network.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path");
const O = require("../../lensiq-omr.js");
const root = p => path.join(__dirname, "../..", p);

const toGray = ph => {
  const { rgb, w, h } = ph, rgba = new Uint8ClampedArray(w * h * 4);
  for (let p = 0; p < w * h; p++) { rgba[p * 4] = rgb[p * 3]; rgba[p * 4 + 1] = rgb[p * 3 + 1]; rgba[p * 4 + 2] = rgb[p * 3 + 2]; rgba[p * 4 + 3] = 255; }
  return O.toGray(rgba, w, h);
};
const flagged = (r, q) => r.flags[q] === "multi" || r.flags[q] === "unsure";
/** 16 grainy low-resolution phone photos (break gate 4 conditions); fam "circle" = pen answer + 15-30 % pencil circle round another box, "pen" = pen answer alone */
async function family(fam) {
  const { generatorParts } = await import("../../tools/omr-x-break4.mjs");
  const G = await generatorParts();
  let read = 0, rows = 0, silent = 0, fl = 0, wrong = 0;
  for (let i = 0; i < 16; i++) {
    const rng = G.mulberry32(9700 + i + (fam === "pen" ? 200 : 0)), g = i % 2 ? "side" : "phone", l = i % 4 < 2 ? "even" : "uneven";
    const L = O.layout({ kind: "box", n: 30, choices: 4, idDigits: 0, labels: "en", examCode: 700 + i });
    const P = new G.Paper(rng); G.drawPrinted(P, L, rng);
    const truth = L.q.map(row => {
      const a = Math.floor(rng() * 4); let b = Math.floor(rng() * 3); if (b >= a) b++;
      G.clearMark(P, row[a], rng() < 0.5 ? "x" : "tick", rng, L.ring.q);
      if (fam === "circle") G.markCircle(P, row[b], rng, G.pencilInk(0.15 + rng() * 0.15), 0.3 + rng() * 0.12, 1, 0.45, L.ring.q);
      return a;
    });
    globalThis.__omrBreak4 = { ppm: 3.4 + rng() * 0.8, noise: 16 + rng() * 6 };
    let ph;
    try { ph = G.photograph(P, g, l, rng); } finally { globalThis.__omrBreak4 = null; }
    const r = O.read(toGray(ph), ph.w, ph.h, L, { cancel: "blackout" });
    if (!r.ok) continue;
    read++;
    truth.forEach((a, q) => {
      rows++;
      if (flagged(r, q)) { fl++; return; }
      if (fam === "circle") silent++; else if (r.marks[q].join() !== String(a)) wrong++;
    });
  }
  return { read, rows, silent, fl, wrong };
}

test("O2 (1) a 15-30 % pencil circle next to a pen answer, grainy phone photos: silent rows fall from 66 / 480 to at most 50", async () => {
  const c = await family("circle");
  assert.equal(c.read, 16, "all 16 photos are read (as before)");
  assert.equal(c.rows, 480);
  assert.ok(c.silent <= 50, `silent rows ${c.silent} / ${c.rows} (before the fix: 66)`);
});

test("O2 (2) no gate gets worse: pen answers alone are never read wrong and unflagged, flagged rows rise by at most 5 of 390", async () => {
  const p = await family("pen");
  assert.equal(p.read, 13, "the same 13 of 16 photos are read (as before)");
  assert.equal(p.rows, 390);
  assert.equal(p.wrong, 0, "a pen-only row read wrong and not flagged");
  assert.ok(p.fl <= 52, `pen-only rows flagged ${p.fl} / ${p.rows} (before the fix: 47)`);
});

test("O2 (3) clear phone photos of the locked design (unit seeds): 0 silent, extra flags on clear rows still <= 10 %", async () => {
  const { makeSheet } = await import("../../tools/omr-x-eval-gen.mjs");
  let clear = 0, extra = 0;
  for (const [g, i] of [["phone", 0], ["phone", 1], ["side", 0], ["side", 1], ["phone", 2], ["side", 2]]) {
    const s = makeSheet(g, "even", i, 9900), gray = toGray(s.ph);
    for (const mode of ["blackout", "none"]) {
      const r = O.read(gray, s.ph.w, s.ph.h, s.L, { cancel: mode });
      assert.ok(r.ok && r.code.match && r.code.examMatch, `${g}-even-${i} (base 9900, ${mode}) refused: ${r.why}`);
      s.rows.forEach((row, q) => {
        const t = row.truth[mode], f = flagged(r, q), ok = r.marks[q].length === t.m.length && r.marks[q].every((v, k) => v === t.m[k]);
        if (t.amb) { assert.ok(f, `${g}-even-${i} q${q + 1} (${mode}): ambiguous row not flagged`); return; }
        assert.ok(f || ok, `${g}-even-${i} q${q + 1} (${mode}): clear row read wrong and not flagged`);
        if (r.reasons[q] === "blank") return;
        clear++; if (f) extra++;
      });
    }
  }
  assert.ok(extra <= 0.1 * clear, `extra flags on clear rows ${extra} / ${clear}`);
});

test("O2 (4) nothing was moved: every existing BOX constant, the gate-4 floor and noise, and the OFF retake switch are as they were", () => {
  const was = { relInk: 1.05, relAmb: 0.95, lineMin: 0.03, lineK: 1.6, narrowMax: 99, shadeEdge: 0.1, fitKeep: 0.75, brightClamp: 0, grainMax: 0.048,
    absFaint: 0.09, mark: 0.04, solid: 0.3, cancel: 0.8, ringInk: 0.28, ringFaint: 0.13, ring: 8, ringAmb: 5, noisyGrain: 0.04, noisyLine: 0.25,
    weakRel: 1.5, lightRL: 2 / 3, faintK: 5, sigX: 0.0015, sigR: 0.0006, floor: 0.15, vouchX: 1.27, vouchR: 0.42, layoutMin: 0.17, ringFaintN: 8, ringFaintDirs: 2 };
  for (const [k, v] of Object.entries(was)) assert.equal(O.BOX[k], v, "BOX." + k);
  assert.equal(O.PPM_MIN, 3.2);
  const b4 = fs.readFileSync(root("tools/omr-x-break4.mjs"), "utf8");
  assert.ok(b4.includes("G.pencilInk(0.05 + rng() * 0.25)"), "gate 4 floor (5 % to 30 %)");
  assert.ok(b4.includes("export const NOISE = [6, 22];"));
  assert.ok(b4.includes("silent === 0 && R.id.silent === 0"));
  assert.match(fs.readFileSync(root("omr.js"), "utf8"), /retake: W\.LQ_OMR_RETAKE === true/);
});

test("O2 (5) the soft light-circle rule exists, as two new constants, and the page fetches the new reader file", () => {
  assert.equal(O.BOX.ringSoftR, 0.6);
  assert.equal(O.BOX.ringSoftN, 3);
  const js = fs.readFileSync(root("omr.js"), "utf8");
  assert.ok(js.includes("lensiq-omr-box.js?v=4"), "omr.js asks for lensiq-omr-box.js?v=4");
  assert.ok(!js.includes("lensiq-omr-box.js?v=3"));
});

test("O2 (6) the cause tool exists and exports its two functions (synthetic only, observes the reader, changes nothing)", async () => {
  const src = fs.readFileSync(root("tools/omr-x-gate4-causes.mjs"), "utf8");
  assert.match(src, /export async function runCauses/);
  assert.match(src, /export function summarise/);
  assert.ok(!/fetch\(|https?:\/\/|XMLHttpRequest/.test(src.replace(/^\/\/.*$/gm, "")), "no network call");
});
