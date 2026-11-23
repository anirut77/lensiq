"use strict";
// tests/unit/gate-85-plate.test.js — Gate acceptance sheet (docs/acceptance/gate.md, locked 2026-11-18) must-do 7
// "Numbers-only and legacy plates", parser half. FIXED TEST written and locked (evals-locks/gate-85.sha256) BEFORE any
// product change of branch gate-85 (base origin/main 190f0e79). Source: synthetic strings, no image.
//   - numbers-only plates (Thai commercial / public-transport plates, two-digit group + four digits, e.g. "70-1234") parse
//     as ok with numeric: true, keep a stable key, print as "70-1234"; Thai digits and spaces are accepted;
//   - legacy one-consonant plates ("ก 1234") parse as ok with legacy: true (already on main; kept as a guard);
//   - neither kind is ever picked by the OCR line picker (fromOcr): the system never offers them on its own, the guard
//     types them and confirms (CLAUDE.md: a person confirms every plate read); a motorcycle plate is never numbers-only;
//   - the old rejections stay: "1234", "12345", "07-1234", "70-123", "70-12345".
const test = require("node:test");
const assert = require("node:assert/strict");
const P = require("../../lensiq-plate.js");

test("numbers-only plates: ok + numeric, stable key, printed with the dash", () => {
  for (const s of ["70-1234", "70 1234", "70–1234", "๗๐-๑๒๓๔", " 70-1234 "]) {
    const p = P.parse(s);
    assert.equal(p.ok, true, s);
    assert.equal(p.numeric, true, s);
    assert.equal(p.legacy, false, s);
    assert.equal(p.key, "701234", s);
    assert.equal(p.line1, "70-1234", s);
    assert.equal(p.letters, "", s);
  }
  assert.equal(P.format("701234"), "70-1234");
  assert.equal(P.format("10-0001"), "10-0001");
  assert.equal(P.parse("99-9999").ok, true);
});

test("numbers-only: malformed strings and motorcycles are still refused", () => {
  for (const s of ["1234", "12345", "1234567", "07-1234", "70-123", "70-12345", "7-1234", "70-0000", "ABC123", "70-12a4"]) {
    assert.equal(P.parse(s).ok, false, s);
  }
  assert.equal(P.parse("70-1234", { moto: true }).ok, false, "a motorcycle plate always has letters");
});

test("letter plates keep their flags: numeric false; legacy one-consonant plates ok + legacy", () => {
  const a = P.parse("1กข 2345");
  assert.equal(a.ok, true); assert.equal(a.numeric, false); assert.equal(a.legacy, false);
  const l = P.parse("ก 1234");
  assert.equal(l.ok, true); assert.equal(l.legacy, true); assert.equal(l.numeric, false);
  assert.equal(l.line1, "ก 1234"); assert.equal(P.format("ก1234"), "ก 1234");
});

test("the OCR line picker never offers a numbers-only or a legacy plate on its own", () => {
  const L = (text, p = 0.95) => ({ text, conf: p, chars: [...text].map(c => ({ c, p })) });
  assert.equal(P.fromOcr([L("70-1234"), L("กรุงเทพมหานคร")]), null);
  assert.equal(P.fromOcr([L("701234")]), null);
  assert.equal(P.fromOcr([L("ก 1234"), L("ชลบุรี")]), null);
  assert.equal(P.fromOcr([L("1กข 2345"), L("70-1234")]).key, "1กข2345", "a letter plate on the frame is still read");
});
