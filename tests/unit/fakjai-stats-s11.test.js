"use strict";
// tests/unit/fakjai-stats-s11.test.js — S11 FIXED TEST SET (PARKED-FOR-OWNER item 71, finding S8-A): the keyword counts of
// the ฝากใจ aggregate statistics must be safe against subtraction. A keyword is a yes / no attribute of each conversation,
// so a shown keyword count c also tells total - c (the conversations WITHOUT it): total 25 with keyword 24 points at one
// person. Locked in evals-locks/fakjai-1213.sha256 (relock3/) BEFORE the code; on origin/main 9c1ae196 K1 / K2 fail.
// Consent and storage design are unchanged (fakjai-logic.test.js L1-L5 still hold).
//
//   K1  a keyword count is shown only when both the conversations with it AND those without it are 0 or >= K (20)
//   K2  random populations: for every shown keyword, total - count is 0 or >= 20 (no small group by subtraction)
//   K3  large groups on both sides are still shown exactly; K still cannot be lowered; the rest of the summary unchanged
const test = require("node:test");
const assert = require("node:assert/strict");
const { join } = require("node:path");

const ROOT = join(__dirname, "..", "..");
const mod = () => { const p = join(ROOT, "fakjai", "fakjai-stats.js"); delete require.cache[require.resolve(p)]; return require(p); };
const rec = (o = {}) => Object.assign({ v: 1, period: "2026-12", ageBand: "18-24", gender: "female", topic: "work", keywords: ["work"] }, o);

test("K1 keyword shown only when the groups with AND without it are each 0 or >= 20", () => {
  const S = mod();
  // 24 of 25 say "tired": 25 - 24 = 1 would point at one person -> hidden
  const a = S.aggregate([...Array.from({ length: 24 }, () => rec({ keywords: ["work", "tired"] })), rec({ keywords: ["work"] })]);
  assert.equal(a.total, 25);
  assert.equal(a.byKeyword.tired, undefined, "tired hidden (complement 1)");
  assert.equal(a.byKeyword.work, 25, "everyone has it: complement 0, shown");
  assert.equal(a.someHidden, true);
  // 30 of 45: complement 15 < 20 -> hidden
  const b = S.aggregate([...Array.from({ length: 30 }, () => rec({ keywords: ["stress"] })), ...Array.from({ length: 15 }, () => rec({ keywords: [] }))]);
  assert.equal(b.byKeyword.stress, undefined);
  // 19 of 60: under K -> hidden (unchanged rule)
  const c = S.aggregate([...Array.from({ length: 19 }, () => rec({ keywords: ["sleep"] })), ...Array.from({ length: 41 }, () => rec({ keywords: [] }))]);
  assert.equal(c.byKeyword.sleep, undefined);
});

test("K2 random populations: total - keyword count is 0 or >= 20 for every shown keyword", () => {
  const S = mod();
  let seed = 11;
  const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  for (let run = 0; run < 80; run++) {
    const n = 20 + rnd(120);
    const bias = 1 + rnd(6); // some keywords near-universal, some rare
    const list = Array.from({ length: n }, () => rec({ keywords: S.KEYWORD_IDS.filter((_, i) => rnd(i % 2 ? bias + 1 : 7) !== 0) }));
    const a = S.aggregate(list);
    assert.equal(a.total, n);
    for (const [id, v] of Object.entries(a.byKeyword)) {
      assert.ok(v >= 20, id + " shows " + v);
      const rest = n - v;
      assert.ok(rest === 0 || rest >= 20, `${id}: ${rest} conversation(s) without it could be found by subtraction (total ${n}, shown ${v})`);
    }
  }
});

test("K3 large groups both sides shown exactly; K cannot be lowered; other fields unchanged", () => {
  const S = mod();
  const list = [...Array.from({ length: 30 }, () => rec({ keywords: ["work", "tired"] })), ...Array.from({ length: 25 }, () => rec({ keywords: ["work"] }))];
  const a = S.aggregate(list);
  assert.deepEqual(a.byKeyword, { work: 55, tired: 30 });
  assert.equal(a.total, 55);
  assert.deepEqual(a.byGender, { female: 55 });
  assert.equal(S.aggregate(list, { k: 3 }).k, 20);
  assert.equal(S.aggregate(list, { k: 31 }).byKeyword.tired, undefined, "a higher K hides more");
  assert.deepEqual(S.aggregate(list.slice(0, 19)).byKeyword, {}, "under K in total: nothing");
});
