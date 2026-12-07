"use strict";
// tests/unit/omr-x.test.js — X-sheet (owner inbox entry 89): plain-paper answer sheet with square choice boxes, marked with
// X / tick / circle, a blacked-out box = cancelled (teacher setting). Locked before the reader was measured (lock omr-x).
// Layout (every format inside the markers, boxes and their circle zones never touch, inverted format parity, exam code),
// SVG (escaped, nothing printed inside a box), the row rule for both teacher settings, and the full pipeline on synthetic
// phone / scanner photos drawn by tools/omr-x-eval-gen.mjs with seeds that are NOT in the locked measurement set (base 9000):
// targets of entry 89 — clear marks read right and unflagged >= 99.5 %, every ambiguous row flagged, no silent wrong row;
// a box sheet is refused when read as a bubble sheet or as another exam.
const test = require("node:test");
const assert = require("node:assert/strict");
const O = require("../../lensiq-omr.js");

const FORMATS = [[20, 4], [40, 5], [60, 4], [100, 5], [100, 4], [1, 4]];

test("box layout: inside the markers, boxes and circle zones never touch, letters / exam code / format parity", () => {
  for (const [n, choices] of FORMATS) for (const idDigits of [0, 5, 10]) {
    const L = O.layout({ kind: "box", n, choices, idDigits, labels: "th", examCode: 2741 });
    assert.equal(L.kind, "box"); assert.equal(L.q.length, n); assert.equal(L.letters, "กขคงจ".slice(0, choices));
    const all = L.q.flat().concat(L.id.flat());
    for (const b of all) {
      assert.ok(b.s > 0 && b.x - b.s > 18.5 && b.x + b.s < 191.5 && b.y - b.s > 18.5 && b.y + b.s < 268, `box inside ${n}x${choices}: ${b.x},${b.y}`);
    }
    // a circle around a box (up to L.ring) never reaches the next box
    const pairs = (list, ring) => { for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j], dx = Math.abs(a.x - b.x), dy = Math.abs(a.y - b.y);
      if (dx < 0.01 && dy < 0.01) assert.fail("two boxes at one place");
      if (Math.max(dx, dy) - b.s < ring + 0.4) assert.fail(`ring ${ring} touches the next box at ${a.x},${a.y} / ${b.x},${b.y}`);
    } };
    pairs(L.q.flat(), L.ring.q); pairs(L.id.flat(), L.ring.id);
    const dec = O.decodeBits(L.code.map(c => c.on), "box");
    assert.ok(dec.ok); assert.equal(dec.n, n); assert.equal(dec.choices, choices);
    assert.equal(O.decodeBits(L.code.map(c => c.on)).ok, false, "a box sheet's code fails the bubble parity");
    const ex = O.decodeExam(L.code2.map(c => c.on));
    assert.ok(ex.ok); assert.equal(ex.v, 2741);
  }
  const B = O.layout({ n: 40, choices: 5 });
  assert.equal(B.kind, "bubble");
  assert.equal(O.decodeBits(B.code.map(c => c.on), "box").ok, false, "a bubble sheet's code fails the box parity");
});

test("box SVG: escaped text, 4 markers, a box per choice, nothing printed inside a box, legend follows the setting", () => {
  const L = O.layout({ kind: "box", n: 40, choices: 5, idDigits: 5, labels: "en", examCode: 77 });
  const t = { title: "<b>x</b>&", name: "Name", cls: "Class", date: "Date", id: "ID", fill: "Mark X", codeL: "Exam 0077",
    ex: { x: "X", tick: "tick", circle: "circle", cancel: "cancel" }, cancel: true, footer: "f" };
  const svg = O.sheetSvg(L, t);
  assert.ok(svg.startsWith("<svg") && svg.includes("&lt;b&gt;x&lt;/b&gt;&amp;") && !svg.includes("<b>x</b>"));
  const boxes = (svg.match(/fill="none" stroke="#222"/g) || []).length;
  assert.equal(boxes, 40 * 5 + 5 * 10 + 4, "one box per choice + student-number box + 4 legend boxes");
  // no text element sits inside any choice box
  const texts = [...svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)"/g)].map(m => [+m[1], +m[2]]);
  for (const b of L.q.flat().concat(L.id.flat())) for (const [x, y] of texts) assert.ok(!(Math.abs(x - b.x) < b.s && Math.abs(y - b.y) < b.s), `text inside box ${b.x},${b.y}`);
  assert.ok(!O.sheetSvg(L, Object.assign({}, t, { cancel: false })).includes(">cancel<"), "no cancel legend when the teacher does not use it");
});

test("row rule: blackout (default) vs none — never silent", () => {
  const R = (k, c) => O.boxRow(k.split(""), c);
  assert.deepEqual(R("EMEE", "blackout"), { m: [1], flag: "", reason: "" });
  assert.deepEqual(R("EEEE", "blackout"), { m: [], flag: "blank", reason: "" });
  assert.deepEqual(R("KEME", "blackout"), { m: [2], flag: "", reason: "" }, "cancelled + new answer");
  assert.equal(R("KEME", "none").flag, "multi", "without cancelling, two marked boxes = two answers");
  assert.deepEqual(R("EKEE", "none"), { m: [1], flag: "", reason: "" }, "a filled box is the answer");
  assert.deepEqual(R("EKEE", "blackout"), { m: [], flag: "unsure", reason: "cancel-only" }, "lone blacked-out box is shown to the teacher");
  assert.equal(R("MEME", "blackout").flag, "multi");
  assert.deepEqual(R("ELEE", "blackout"), { m: [], flag: "unsure", reason: "light" });
  assert.deepEqual(R("MLEE", "blackout"), { m: [0], flag: "unsure", reason: "light" }, "a clear mark next to a faint one is still checked");
  assert.deepEqual(R("EAEE", "none"), { m: [], flag: "unsure", reason: "unclear" });
});

test("pipeline: synthetic phone / scanner photos (held-out seeds): read, two answers and lone blacked-out boxes always flagged, wrong format / exam refused", async () => {
  // The entry-89 accuracy targets (clear >= 99.5 %, ambiguous 100 % flagged) are MEASURED on the locked set by
  // tools/omr-x-eval.mjs and reported with their real numbers; this test pins the invariants the reader must keep.
  const G = await import("../../tools/omr-x-eval-gen.mjs");
  const picks = [["phone", "uneven", 0], ["side", "even", 1], ["scan", "even", 0], ["phone", "dim", 2]];
  let two = 0, lone = 0;
  for (const [g, l, i] of picks) {
    const s = G.makeSheet(g, l, i, 9000), { rgb, w, h } = s.ph, rgba = new Uint8ClampedArray(w * h * 4);
    for (let p = 0; p < w * h; p++) { rgba[p * 4] = rgb[p * 3]; rgba[p * 4 + 1] = rgb[p * 3 + 1]; rgba[p * 4 + 2] = rgb[p * 3 + 2]; rgba[p * 4 + 3] = 255; }
    const gray = O.toGray(rgba, w, h);
    for (const mode of ["blackout", "none"]) {
      const r = O.read(gray, w, h, s.L, { cancel: mode });
      assert.ok(r.ok && r.code.match && r.code.examMatch, `${g}-${l}-${i} (${mode}) refused: ${r.why}`);
      s.rows.forEach((row, q) => {
        const flagged = r.flags[q] === "multi" || r.flags[q] === "unsure";
        if (row.cat === "two") { two++; assert.ok(flagged, `${g}-${l}-${i} q${q + 1}: two marks not flagged`); }
        if (row.cat === "fill" && mode === "blackout") { lone++; assert.ok(flagged, `${g}-${l}-${i} q${q + 1}: lone blacked-out box not flagged`); }
        if (row.cat === "cancelx" && mode === "none") assert.ok(flagged, `${g}-${l}-${i} q${q + 1}: cancel + X without cancelling not flagged`);
      });
    }
    const asBubble = O.read(gray, w, h, O.layout({ n: s.L.n, choices: s.L.choices, idDigits: 5 }));
    assert.ok(!asBubble.ok || !asBubble.code.match, "box sheet read as a bubble sheet must be refused");
    const other = O.read(gray, w, h, O.layout({ kind: "box", n: s.L.n, choices: s.L.choices, idDigits: 5, examCode: (s.examCode % 4095) + 1 }));
    assert.ok(!other.ok || other.code.examMatch === false, "another exam's code must be refused");
  }
  assert.ok(two > 5 && lone > 5, `enough rows (${two} two-mark, ${lone} lone blacked-out)`);
});
