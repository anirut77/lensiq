"use strict";
// tests/unit/omr-s63b-1223.test.js — S63b, owner entry 202 (2026-12-23, the owner chose all four options of PARKED 178):
//   (1) the X-sheet prints "ใช้ปากกาหรือดินสอ 2B" (the lightest mark the reader vouches for);
//   (2) an optional per-row "ไม่ตอบ" (no answer) box on the sheet and in the reader;
//   (3) a sheet the photo cannot vouch for is refused and the teacher is asked to retake it. Owner-approved 2026-12-23 to
//       replace the omr-x pipeline pin "every ordinary phone photo is read"; that relock could not be made in this slot (the
//       session's auto mode refused it), so the refusal sits behind an OFF switch: read(..., {retake: true}) / the page
//       flag window.LQ_OMR_RETAKE, both off by default. Without the switch the reader reads as before (pinned below);
//   (4) real sheets (intake/omr) are processed locally, numbers only (tools/omr-intake.mjs; not tested here).
// Written and locked (evals-locks/omr-s63b-1223.sha256) BEFORE the reader / sheet code. Synthetic photos only, drawn with
// the locked generator (tools/omr-x-eval-gen.mjs; its drawing parts through tools/omr-x-break4.mjs generatorParts()) on
// unit-only seeds (base 9300 / 9400, not in any locked or break set). No image is written, opened or sent.
const test = require("node:test");
const assert = require("node:assert/strict");
const O = require("../../lensiq-omr.js");

const tOf = (k, d, v) => String(d).replace(/\{(\w+)\}/g, (m, x) => (v && v[x] != null ? String(v[x]) : m));
function omrx() {
  /** @type {any} */ const g = globalThis;
  const had = "window" in g, old = g.window;
  g.window = {};
  try {
    delete require.cache[require.resolve("../../omr-x.js")];
    require("../../omr-x.js");
    return g.window.LQOMRX;
  } finally { if (had) g.window = old; else delete g.window; }
}
const dict = f => {
  const src = require("node:fs").readFileSync(require("node:path").join(__dirname, "../..", f), "utf8");
  return (k) => { const m = src.match(new RegExp(`"${k.replace(/\./g, "\\.")}":\\s*"((?:[^"\\\\]|\\\\.)*)"`)); return m ? m[1] : null; };
};
const toRgba = ph => {
  const { rgb, w, h } = ph, rgba = new Uint8ClampedArray(w * h * 4);
  for (let p = 0; p < w * h; p++) { rgba[p * 4] = rgb[p * 3]; rgba[p * 4 + 1] = rgb[p * 3 + 1]; rgba[p * 4 + 2] = rgb[p * 3 + 2]; rgba[p * 4 + 3] = 255; }
  return O.toGray(rgba, w, h);
};
const flagged = (r, q) => r.flags[q] === "multi" || r.flags[q] === "unsure";

test("S63b (1): every X-sheet prints 'ใช้ปากกาหรือดินสอ 2B' outside every box; EN / ZH say pen + 2B, with no Thai", () => {
  const X = omrx();
  for (const cancel of ["blackout", "none"]) for (const noAnswer of [false, true]) {
    const e = { title: "T", n: 40, choices: 4, idDigits: 10, labels: "th", examCode: 77, cancel, noAnswer };
    const t = X.sheetText(e, tOf);
    assert.equal(t.pen, "ใช้ปากกาหรือดินสอ 2B");
    const L = O.layout({ kind: "box", n: 40, choices: 4, idDigits: 10, labels: "th", examCode: 77, noAnswer });
    const svg = O.sheetSvg(L, t);
    const m = svg.match(/<text x="([\d.]+)" y="([\d.]+)"[^>]*>ใช้ปากกาหรือดินสอ 2B<\/text>/);
    assert.ok(m, `pen line printed (${cancel}, noAnswer ${noAnswer})`);
    const x = +m[1], y = +m[2];
    // the line (about 40 mm long, 3.4 mm high) touches no choice / student-number / no-answer box
    for (const b of L.q.flat().concat(L.id.flat(), L.none || [])) {
      assert.ok(!(b.x + b.s > x && b.x - b.s < x + 40 && b.y + b.s > y - 3.6 && b.y - b.s < y + 1), `pen line over box ${b.x},${b.y}`);
    }
  }
  const en = dict("i18n/en-omr-x.js"), zh = dict("i18n/zh-omr-x.js");
  assert.match(en("om.sheet.pen") || "", /pen/i); assert.match(en("om.sheet.pen") || "", /2B/);
  assert.match(zh("om.sheet.pen") || "", /2B/);
  for (const k of ["om.sheet.pen", "om.sheet.none", "om.sheet.noneHint", "om.why.retake", "om.flagX.none"]) {
    assert.ok(en(k) && zh(k), "EN / ZH " + k);
    assert.ok(!/[\u0E00-\u0E7F]/.test(en(k) + zh(k)), "no Thai in EN / ZH " + k);
  }
});

test("S63b (2) layout: 'no answer' box per row, right of the choices, inside the markers, clear of every circle zone", () => {
  for (const [n, choices] of [[20, 4], [20, 5], [40, 5], [60, 4], [60, 5], [100, 4], [1, 4], [100, 5]]) {
    const o = { kind: "box", n, choices, idDigits: 5, labels: "en", examCode: 300 };
    const plain = O.layout(o), L = O.layout(Object.assign({}, o, { noAnswer: true }));
    assert.equal(plain.noAnswer, undefined); assert.equal(plain.none, undefined);
    assert.deepEqual(O.layout(Object.assign({}, o, { noAnswer: false })), plain, "noAnswer false = the sheet as before");
    if (n === 100 && choices === 5) { assert.ok(!L.noAnswer && !L.none, "100 x 5 has no room for it: no box at all"); continue; }
    assert.equal(L.noAnswer, true); assert.equal(L.none.length, n);
    L.none.forEach((b, q) => {
      const last = L.q[q][choices - 1];
      assert.equal(b.y, L.q[q][0].y); assert.ok(b.x > last.x + 2 * b.s, "right of the last choice");
      assert.ok(b.x - b.s > 18.5 && b.x + b.s < 191.5 && b.y - b.s > 18.5 && b.y + b.s < 268, "inside the markers");
    });
    assert.ok(L.ring.q >= 3.5, "circle zone >= 3.5 mm: " + L.ring.q);
    const all = L.q.flat().concat(L.none);
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const a = all[i], b = all[j], dx = Math.abs(a.x - b.x), dy = Math.abs(a.y - b.y);
      assert.ok(Math.max(dx, dy) - b.s >= L.ring.q + 0.4, `ring touches the next box at ${a.x},${a.y} / ${b.x},${b.y}`);
    }
  }
});

test("S63b (2) SVG: one more box per row, a 'ไม่ตอบ' heading per column, the hint only on such a sheet, nothing inside a box", () => {
  const X = omrx();
  const e = { title: "T", n: 40, choices: 5, idDigits: 5, labels: "th", examCode: 9, cancel: "blackout", noAnswer: true };
  const t = X.sheetText(e, tOf), L = O.layout({ kind: "box", n: 40, choices: 5, idDigits: 5, labels: "th", examCode: 9, noAnswer: true });
  const svg = O.sheetSvg(L, t), boxes = (svg.match(/fill="none" stroke="#222"/g) || []).length;
  assert.equal(boxes, 40 * 6 + 5 * 10 + 4, "choices + no-answer + student number + 4 legend boxes");
  assert.equal((svg.match(/>ไม่ตอบ</g) || []).length, L.cols, "one 'ไม่ตอบ' heading per column");
  assert.ok(svg.includes(t.noneHint.replace(/"/g, "&quot;")), "hint printed");
  const plain = O.sheetSvg(O.layout({ kind: "box", n: 40, choices: 5, idDigits: 5, labels: "th", examCode: 9 }), t);
  assert.ok(!plain.includes(">ไม่ตอบ<") && !plain.includes(t.noneHint.replace(/"/g, "&quot;")), "no heading / hint without the boxes");
  const texts = [...svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)"/g)].map(m => [+m[1], +m[2]]);
  for (const b of L.q.flat().concat(L.none, L.id.flat())) for (const [x, y] of texts) assert.ok(!(Math.abs(x - b.x) < b.s && Math.abs(y - b.y) < b.s), `text inside box ${b.x},${b.y}`);
});

test("S63b (2) row rule: the no-answer box alone = the student's own 'no answer'; with an answer or a faint mark = flagged", () => {
  const R = (k, nk, c) => O.noneRow(O.boxRow(k.split(""), c || "blackout"), nk, c || "blackout");
  assert.deepEqual(R("EEEE", "M"), { m: [], flag: "", reason: "none" });
  assert.equal(R("EMEE", "M").flag, "multi", "an answer and 'no answer' = two answers");
  assert.equal(R("ELEE", "M").flag, "unsure", "a faint mark next to 'no answer' goes to the teacher");
  assert.deepEqual(R("EMEE", "E"), { m: [1], flag: "", reason: "" }, "no-answer box empty: the row rule as before");
  assert.equal(R("EEEE", "E").flag, "blank", "nothing marked: still a blank (the reader sends it to the teacher)");
  assert.equal(R("EEEE", "L").flag, "unsure"); assert.equal(R("EMEE", "A").flag, "unsure");
  assert.equal(R("EEEE", "K", "none").reason, "none", "teacher does not use cancelling: a filled box is a mark");
  assert.equal(R("EEEE", "K").flag, "unsure", "a cancelled 'no answer' with nothing else goes to the teacher");
});

test("S63b (2) pipeline: a sheet with no-answer boxes (synthetic phone / scan photos, unit seeds)", async () => {
  const { generatorParts } = await import("../../tools/omr-x-break4.mjs");
  const G = await generatorParts();
  for (const [g, base] of [["phone", 9301], ["scan", 9302], ["side", 9303]]) {
    const rng = G.mulberry32(base);
    const L = O.layout({ kind: "box", n: 20, choices: 4, idDigits: 0, labels: "en", examCode: 1234, noAnswer: true });
    const printed = Object.assign({}, L, { q: L.q.map((row, i) => row.concat([L.none[i]])) });
    const P = new G.Paper(rng); G.drawPrinted(P, printed, rng);
    const truth = L.q.map((row, q) => {
      const a = q % 4, kind = ["answer", "none", "both", "empty"][q % 4];
      if (kind === "answer" || kind === "both") G.clearMark(P, row[a], "x", rng, L.ring.q);
      if (kind === "none" || kind === "both") G.clearMark(P, L.none[q], q % 8 < 4 ? "x" : "tick", rng, L.ring.q);
      return { a, kind };
    });
    const shot = toRgbaShot(G, P, g, rng);
    for (const mode of ["blackout", "none"]) {
      const r = O.read(shot.gray, shot.w, shot.h, L, { cancel: mode });
      assert.ok(r.ok, `${g} (${mode}) refused: ${r.why}`);
      truth.forEach((t, q) => {
        if (t.kind === "answer") assert.ok(flagged(r, q) || (r.marks[q].length === 1 && r.marks[q][0] === t.a), `${g} q${q + 1} answer`);
        if (t.kind === "none") assert.ok(flagged(r, q) || (!r.marks[q].length && r.reasons[q] === "none"), `${g} q${q + 1} 'no answer' ${r.flags[q]}`);
        if (t.kind === "both") assert.ok(flagged(r, q), `${g} q${q + 1} answer + 'no answer' not flagged`);
        if (t.kind === "empty") assert.ok(flagged(r, q) && r.reasons[q] === "blank", `${g} q${q + 1} blank not sent to the teacher`);
      });
      const none = truth.filter((t, q) => t.kind === "none" && !flagged(r, q)).length;
      assert.ok(none >= 3, `${g} (${mode}): most 'no answer' rows are read as such (${none}/5)`);
      // the same photo read as a sheet WITHOUT the boxes: a 'no answer' row looks blank and goes to the teacher
      const r2 = O.read(shot.gray, shot.w, shot.h, O.layout({ kind: "box", n: 20, choices: 4, idDigits: 0, labels: "en", examCode: 1234 }), { cancel: mode });
      if (r2.ok) truth.forEach((t, q) => { if (t.kind === "none") assert.ok(flagged(r2, q), `${g} q${q + 1} read without the box: not silent`); });
    }
    // a sheet printed WITHOUT the boxes, read as one that has them: refused (wrong format), not read
    const rng2 = G.mulberry32(base + 50), P2 = new G.Paper(rng2), L0 = O.layout({ kind: "box", n: 20, choices: 4, idDigits: 0, labels: "en", examCode: 1234 });
    G.drawPrinted(P2, L0, rng2); L0.q.forEach(row => G.clearMark(P2, row[1], "x", rng2, L0.ring.q));
    const s2 = toRgbaShot(G, P2, g, rng2), r3 = O.read(s2.gray, s2.w, s2.h, L, { cancel: "blackout" });
    assert.ok(!r3.ok && r3.why === "format", `${g}: sheet without the boxes read as one with them: ${r3.ok ? "read" : r3.why}`);
  }
});
function toRgbaShot(G, P, g, rng) {
  const ph = G.photograph(P, g, "even", rng);
  return { gray: toRgba(ph), w: ph.w, h: ph.h };
}

test("S63b (3) retake: clear photos read; a photo too noisy for a 2B mark refused; a 15-30 % pencil mark always flagged", async () => {
  const { generatorParts } = await import("../../tools/omr-x-break4.mjs");
  const { makeSheet } = await import("../../tools/omr-x-eval-gen.mjs");
  const G = await generatorParts();
  // clear held-out photos of the locked design are read (the page grades them)
  for (const [g, i] of [["scan", 0], ["phone", 1], ["side", 2], ["phone", 0]]) {
    const s = makeSheet(g, "even", i, 9400), gray = toRgba(s.ph);
    const r = O.read(gray, s.ph.w, s.ph.h, s.L, { cancel: "blackout", retake: true });
    assert.ok(r.ok && r.code.match && r.code.examMatch, `${g}-even-${i} (base 9400) refused: ${r.why}`);
  }
  // a very grainy, small sheet cannot show a 2B pencil mark: refused with a retake reason, never read
  for (const [g, ppm, noise] of [["side", 3.4, 40], ["phone", 3.6, 34]]) {
    const rng = G.mulberry32(9310 + noise), L = O.layout({ kind: "box", n: 30, choices: 4, idDigits: 0, labels: "en", examCode: 88 });
    const P = new G.Paper(rng); G.drawPrinted(P, L, rng); L.q.forEach(row => G.clearMark(P, row[0], "x", rng, L.ring.q));
    globalThis.__omrBreak4 = { ppm, noise };
    let ph;
    try { ph = G.photograph(P, g, "even", rng); } finally { globalThis.__omrBreak4 = null; }
    const gray = toRgba(ph), r = O.read(gray, ph.w, ph.h, L, { cancel: "blackout", retake: true });
    assert.ok(!r.ok && ["retake", "dark", "small"].includes(r.why), `${g} ppm ${ppm} noise ${noise}: ${r.ok ? "read" : r.why}`);
    // switch off (the default): a photo only refused for the retake is read as before, and says so in its quality
    const off = O.read(gray, ph.w, ph.h, L, { cancel: "blackout" });
    if (r.why === "retake") assert.ok(off.ok && off.quality.vouch, `${g}: with the switch off the sheet is read, quality.vouch set`);
  }
  // never silent at the promise: on a read photo, a pen answer + a pencil X / tick / circle 15-30 % darker than the paper
  // in another box is flagged (it is at or above the lightest mark the sheet asks for)
  let seen = 0;
  for (const [g, base] of [["phone", 9320], ["side", 9321], ["scan", 9322], ["phone", 9323]]) {
    const rng = G.mulberry32(base), L = O.layout({ kind: "box", n: 30, choices: 4, idDigits: 0, labels: "en", examCode: 99 });
    const P = new G.Paper(rng); G.drawPrinted(P, L, rng);
    const truth = L.q.map((row, q) => {
      const a = Math.floor(rng() * 4); let b = Math.floor(rng() * 3); if (b >= a) b++;
      G.clearMark(P, row[a], rng() < 0.5 ? "x" : "tick", rng, L.ring.q);
      const kind = ["x", "tick", "circle"][q % 3], ink = G.pencilInk(0.15 + rng() * 0.15), wd = 0.3 + rng() * 0.12;
      if (kind === "circle") G.markCircle(P, row[b], rng, ink, wd, 1, 0.45, L.ring.q);
      else (kind === "x" ? G.markX : G.markTick)(P, row[b], rng, ink, wd, 1, 0.45);
      return { a, b };
    });
    const ph = G.photograph(P, g, "even", rng), r = O.read(toRgba(ph), ph.w, ph.h, L, { cancel: "blackout", retake: true });
    if (!r.ok) { assert.ok(["retake", "dark", "small"].includes(r.why), `${g} ${base}: ${r.why}`); continue; }
    seen++;
    truth.forEach((t, q) => assert.ok(flagged(r, q), `${g} ${base} q${q + 1}: pen answer + 15-30 % pencil mark not flagged (kinds ${r.kinds[q].join("")})`));
  }
  assert.ok(seen >= 3, `at least 3 of the 4 clear photos are read (${seen})`);
  // the page has a retake line for the refusal, and its switch is off by default
  const src = require("node:fs").readFileSync(require("node:path").join(__dirname, "../../omr.js"), "utf8");
  assert.match(src, /retake: W\.LQ_OMR_RETAKE === true/);
  const X = omrx();
  assert.match(X.why(tOf).retake, /2B/); assert.match(X.why(tOf).retake, /ถ่ายใหม่/);
});
