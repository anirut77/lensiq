"use strict";
// tests/unit/gate-s69-1224.test.js — S69 (owner entry 207): LENSIQ Gate honesty fixes, pure rules. FIXED TEST, written and
// locked (evals-locks/gate-s69-1224.sha256) BEFORE the product change. Synthetic plates only.
//   U1 the correction audit stays verifiable after retention removed its oldest entries: auditVerify(chain, base) and
//      auditAppend(chain, entry, base), base = {seq, hash} of the last entry retention removed;
//   U2 with a base, every tamper case is still found (edited, removed at the front / middle, reordered, wrong base);
//   U3 without a base nothing changes: a chain that does not start at 1 is still reported as broken;
//   U4 a visitor the guard refused never entered: no overstay; a refusal does not hide a visitor who is inside.
const test = require("node:test");
const assert = require("node:assert/strict");
const P = require("../../lensiq-plate.js");
const R = require("../../gate-rules.js");

const chainOf = n => {
  let c = [];
  for (let i = 0; i < n; i++) c = c.concat(P.auditAppend(c, { ref: "ev" + i, field: "plate", from: "กข" + i, to: "กข1" + i, by: "op", at: 1000 + i }));
  return c;
};
const baseOf = e => ({ seq: e.seq, hash: e.hash });

test("U1 audit chain: verifies and grows after the oldest entries were removed by retention", () => {
  const c = chainOf(5), base = baseOf(c[1]), tail = c.slice(2);
  assert.deepEqual(P.auditVerify(tail, base), { ok: true, bad: null });
  const e = P.auditAppend(tail, { ref: "x", field: "plate", from: "a", to: "b", by: "op", at: 2000 }, base);
  assert.equal(e.seq, 6);
  assert.deepEqual(P.auditVerify(tail.concat(e), base), { ok: true, bad: null });
  // every entry removed: the next one goes on from the base instead of starting a second chain at 1
  const all = baseOf(c[4]);
  assert.deepEqual(P.auditVerify([], all), { ok: true, bad: null });
  const f = P.auditAppend([], { ref: "y", field: "plate", from: "a", to: "b", by: "op", at: 3000 }, all);
  assert.equal(f.seq, 6);
  assert.equal(f.prev, c[4].hash);
  assert.deepEqual(P.auditVerify([f], all), { ok: true, bad: null });
});

test("U2 audit chain with a base: edited, removed, reordered entries and a wrong base are still found", () => {
  const c = chainOf(6), base = baseOf(c[1]), tail = c.slice(2);
  assert.deepEqual(P.auditVerify([tail[0], { ...tail[1], to: "ขข9" }, ...tail.slice(2)], base), { ok: false, bad: 4 }, "edited");
  assert.equal(P.auditVerify(tail.slice(1), base).ok, false, "first remaining entry removed");
  assert.equal(P.auditVerify([tail[0], ...tail.slice(2)], base).ok, false, "middle entry removed");
  assert.equal(P.auditVerify([tail[1], tail[0], ...tail.slice(2)], base).ok, false, "reordered");
  assert.equal(P.auditVerify(tail, { seq: 2, hash: "00000000" }).ok, false, "wrong base hash");
  assert.equal(P.auditVerify(tail, baseOf(c[0])).ok, false, "wrong base position");
});

test("U3 audit chain without a base: unchanged", () => {
  const c = chainOf(3);
  assert.deepEqual(P.auditVerify(c), { ok: true, bad: null });
  assert.equal(P.auditVerify(c.slice(1)).ok, false, "a chain that does not start at 1 is reported");
  assert.equal(P.auditAppend([], { ref: "a", field: "plate", at: 1 }).seq, 1);
  assert.equal(P.auditAppend([], { ref: "a", field: "plate", at: 1 }).prev, "0");
});

test("U4 overstay: a refused visitor is not inside; a refusal does not hide one who is", () => {
  const MIN = 60000, T0 = 1700000000000, p = { code: "V-AAAAAA", house: "9", from: T0, to: T0 + 60 * MIN };
  const ev = (dir, how, m) => ({ pass: p.code, dir, how, opened: how !== "refused" && how !== "logged", at: T0 + m * MIN });
  const over = evs => R.overstays([p], evs, T0 + 200 * MIN).length;
  assert.equal(over([ev("in", "refused", 5)]), 0, "refused at the gate");
  assert.equal(over([ev("in", "guard", 5)]), 1, "control: entered and still inside");
  assert.equal(over([ev("in", "guard", 5), ev("out", "refused", 50)]), 1, "exit refused: still inside");
  assert.equal(over([ev("in", "guard", 5), ev("out", "guard", 50)]), 0, "control: left");
  assert.equal(over([ev("in", "guard", 5), ev("out", "guard", 50), ev("in", "refused", 55)]), 0, "left, then refused");
  assert.equal(over([ev("in", "logged", 5)]), 1, "control: logged without opening is unchanged");
});
