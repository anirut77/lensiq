"use strict";
// tests/unit/golive-b-1226.test.js — FIXED TEST SET, phase golive-b-1226 (owner inbox 216, lane B: the items the 2026-12-25 dry run listed
// as "not tested"). Pure half; the browser half is tests/e2e/golive-b-1226.e2e.mjs. Synthetic values only, built at run time.
//   U1 makePinGuard: wrong tries 1-4 answer "wrong", the 5th wrong try answers "locked"; the right PIN is refused while locked
//   U2 the lock ends only with time: just before the lock time it still holds, at the lock time the right PIN works and the count starts at 0
//   U3 a right PIN before the 5th wrong try resets the count; an unset or placeholder PIN is "unset" and never counts
//   U4 no answer or message text of the pay page holds the PIN, and the three languages have the same lock texts
const test = require("node:test");
const assert = require("node:assert/strict");
const Pay = require("../../lensiq-pay.js");

const PIN = ["pin", "unit", "b1226"].join("-");
const clock = () => { let t = 1000000; return { now: () => t, add: ms => { t += ms; } }; };

test("U1 five wrong tries lock; the right PIN is refused while locked", () => {
  const c = clock(), g = Pay.makePinGuard({ now: c.now });
  for (let i = 1; i <= 4; i++) assert.equal(g.try("nope" + i, PIN), "wrong", "try " + i);
  assert.equal(g.try("nope5", PIN), "locked");
  assert.equal(g.try(PIN, PIN), "locked");
  c.add(1000); assert.equal(g.try(PIN, PIN), "locked");
});

test("U2 the lock ends with time only, then the count starts at 0", () => {
  const c = clock(), g = Pay.makePinGuard({ now: c.now, lockMs: 60000 });
  for (let i = 0; i < 5; i++) g.try("x" + i, PIN);
  c.add(59999); assert.equal(g.try(PIN, PIN), "locked");
  c.add(1); assert.equal(g.try("wrong", PIN), "wrong", "first try after the lock counts as try 1");
  for (let i = 2; i <= 4; i++) assert.equal(g.try("w" + i, PIN), "wrong");
  assert.equal(g.try("w5", PIN), "locked");
  c.add(60000); assert.equal(g.try(PIN, PIN), "ok");
});

test("U3 a right PIN resets the count; an unset PIN never counts", () => {
  const c = clock(), g = Pay.makePinGuard({ now: c.now });
  for (let r = 0; r < 3; r++) { for (let i = 0; i < 4; i++) assert.equal(g.try("bad", PIN), "wrong"); assert.equal(g.try(PIN, PIN), "ok"); }
  const h = Pay.makePinGuard({ now: c.now });
  for (let i = 0; i < 9; i++) assert.equal(h.try("a", ""), "unset");
  assert.equal(h.try("a", PIN), "wrong");
});

test("U4 the lock and wrong-PIN texts hold no PIN and exist in TH / EN / ZH", () => {
  for (const l of ["th", "en", "zh"]) {
    const T = Pay.TEXT[l];
    for (const k of ["pinWrong", "pinLocked", "pinLabel"]) {
      assert.ok(typeof T[k] === "string" && T[k].length > 3, l + " " + k);
      assert.ok(!T[k].includes(PIN) && !/\d{4}/.test(T[k]), l + " " + k + " shows a PIN-like value");
    }
    assert.notEqual(T.pinLocked, T.pinWrong, l);
  }
});
