"use strict";
// tests/unit/omr-s68-1224.test.js — S68, owner entry 207 item 1 (2026-12-24): OMR pilot-ready, the parts outside the reader.
//   (1) printable templates for the pilot: tools/omr-intake.mjs FORMS_PILOT = the five README forms made again with the
//       "pen / 2B pencil" line and, where it fits, the "ไม่ตอบ" box; own exam codes, so an old and a new print are never mixed
//       up; tools/omr-x-templates.mjs prints them to PDF through omr.html's own print button;
//   (2) tools/omr-intake.mjs measures those sheets (KEY.csv cell "ไม่ตอบ" = the student marked the no-answer box: it must be
//       read, unflagged) and reads a photo at the size omr.js reads an uploaded photo (longest side 2400 px, not 1600);
//   (3) omr.html tells the teacher when the chosen format has no room for the "ไม่ตอบ" box (100 questions x 5 choices): before,
//       the sheet was printed without it and nothing said so.
// Written and locked (evals-locks/omr-s68-1224.sha256) BEFORE the code. Synthetic photo only (locked generator, unit-only
// seeds 9800-9899, not in any locked, held-out, break or tune set). Nothing from intake/ is read.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const O = require("../../lensiq-omr.js");
const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const intake = () => import(pathToFileURL(path.join(ROOT, "tools", "omr-intake.mjs")).href);
const layoutOf = f => O.layout({ kind: "box", n: f.n, choices: f.choices, idDigits: 5, labels: f.labels, examCode: f.examCode, noAnswer: !!f.noAnswer });

test("S68 (1) pilot templates: the five README formats, own exam codes, the no-answer box wherever it fits", async () => {
  const { FORMS, FORMS_PILOT } = await intake();
  assert.equal(FORMS.length, 5, "the README forms stay");
  assert.equal(FORMS_PILOT.length, 5);
  const fmt = f => [f.n, f.choices, f.labels, f.cancel].join();
  assert.deepEqual(FORMS_PILOT.map(fmt), FORMS.map(fmt));
  const codes = FORMS.concat(FORMS_PILOT).map(f => f.examCode);
  assert.equal(new Set(codes).size, 10, "every form has its own exam code");
  for (const c of codes) assert.ok(c >= 1 && c <= 4095, "exam code " + c);
  for (const f of FORMS_PILOT) {
    const L = layoutOf(f), fits = !(f.n === 100 && f.choices === 5);
    assert.equal(!!f.noAnswer, fits, `${f.n}x${f.choices}: noAnswer set only where it fits`);
    assert.equal(!!L.noAnswer, fits, `${f.n}x${f.choices}: layout`);
  }
  const tool = read("tools/omr-x-templates.mjs");
  assert.match(tool, /FORMS_PILOT/); assert.match(tool, /printToPDF/); assert.match(tool, /#printArea|printBtn/);
});

test("S68 (2) KEY.csv: 'ไม่ตอบ' is a marked no-answer box; an empty cell stays an empty row", async () => {
  const { truthOf } = await intake();
  assert.deepEqual(truthOf("ไม่ตอบ", "th"), { m: [], amb: false, none: true });
  assert.deepEqual(truthOf(" ไม่ตอบ ", "en"), { m: [], amb: false, none: true });
  assert.deepEqual(truthOf("", "th"), { m: [], amb: false });
  assert.deepEqual(truthOf("ก", "th"), { m: [0], amb: false });
});

test("S68 (2) a photo is measured at the size omr.js reads an uploaded photo", async () => {
  const { PHOTO_SIDE } = await intake();
  const m = read("omr.js").match(/isBox\(exam\(\)\) \? (\d+) : 1600/);
  assert.ok(m, "omr.js photo size");
  assert.equal(PHOTO_SIDE, +m[1]);
  assert.match(read("tools/omr-intake.mjs"), /"-Z", String\(PHOTO_SIDE\)/);
});

test("S68 (2) measure(): a synthetic photo of a pilot form with no-answer marks: read, 0 silent, no extra flag", async () => {
  const { measure, FORMS_PILOT } = await intake();
  const { generatorParts } = await import(pathToFileURL(path.join(ROOT, "tools", "omr-x-break4.mjs")).href);
  const { encodePngRgb } = await import(pathToFileURL(path.join(ROOT, "tools", "omr-x-eval-gen.mjs")).href);
  const G = await generatorParts(), dir = fs.mkdtempSync(path.join(os.tmpdir(), "omr-s68-"));
  try {
    const f = FORMS_PILOT[0], L = layoutOf(f), rng = G.mulberry32(9801), P = new G.Paper(rng);
    G.drawPrinted(P, L, rng);
    // the locked generator draws the choice boxes only: draw the printed no-answer boxes (0.3 mm border) the same way
    for (const b of L.none) for (const [x0, y0, x1, y1] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]])
      P.path([[b.x + x0 * b.s, b.y + y0 * b.s], [b.x + x1 * b.s, b.y + y1 * b.s]], 0.3, [0.13, 0.13, 0.13], 1, rng, 0);
    const key = L.q.map((row, q) => {
      if (q === 3 || q === 12) { G.clearMark(P, L.none[q], "x", rng, L.ring.q); return "ไม่ตอบ"; }
      if (q === 7) return "";
      const a = (q * 3 + 1) % 4; G.clearMark(P, row[a], q % 2 ? "x" : "tick", rng, L.ring.q); return "กขคง"[a];
    });
    const ph = G.photograph(P, "phone", "even", rng);
    fs.writeFileSync(path.join(dir, "xs-001.png"), encodePngRgb(ph.rgb, ph.w, ph.h));
    fs.writeFileSync(path.join(dir, "KEY.csv"), "sheet_file," + key.map((_, i) => "q" + (i + 1)).join(",") + ",ink\nxs-001.png," + key.join(",") + ",pen\n");
    const r = measure(dir);
    assert.equal(r.all.refused, 0, "read: " + JSON.stringify(r.why));
    assert.equal(r.all.rows, 20); assert.equal(r.all.unknownKey, 0); assert.equal(r.all.silent, 0);
    assert.equal(r.all.empty, 1, "only the row left empty is an empty row"); assert.equal(r.all.emptyFl, 1);
    assert.equal(r.all.clearFl - r.all.emptyFl, 0, "no extra flag, no-answer rows included");
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("S68 (3) the 'no room for the no-answer box' line: Thai in omr-x.js, EN / ZH without Thai", () => {
  assert.match(read("omr-x.js"), /noneFit: T => T\("om\.new\.noneFit", "[^"]*ไม่ตอบ/);
  for (const l of ["en", "zh"]) {
    const m = read(`i18n/${l}-omr-x.js`).match(/"om\.new\.noneFit": "((?:[^"\\]|\\.)*)"/);
    assert.ok(m && m[1].length > 10, l);
    assert.ok(!/[\u0E00-\u0E7F]/.test(m[1]), l + " has no Thai");
  }
});
