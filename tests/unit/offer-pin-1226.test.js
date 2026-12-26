"use strict";
// tests/unit/offer-pin-1226.test.js — FIXED TEST SET, phase offer-pin-1226 (owner approval 2026-12-26 (Tum, PARKED 217 item 3), lane Q).
// Pure half; the browser half is tests/e2e/offer-pin-1226.e2e.mjs. Synthetic values only.
//   P1 makePinGuard with a store: five wrong tries lock, and a NEW guard on the same store (a reload) is still locked, the right PIN refused
//   P2 the lock ends with time only (60 s): just before it still holds across a new guard, at 60 s the right PIN works and the count starts at 0
//   P3 wrong-try count persists too: 3 wrong tries, new guard, 2 more wrong tries lock
//   P4 a right PIN clears the stored failure state; the store never holds the PIN, the entered text or any personal data
//   P5 a store that throws (or is missing, or holds garbage) falls back to memory: same behaviour as no store, never an exception
//   P6 a stored lock-until that is far in the future (tampered / clock jump) is capped at the lock time
//   P7 without a store the guard behaves as before (memory only); pay.js hands sessionStorage over and falls back to memory
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Pay = require("../../lensiq-pay.js");

const PIN = ["pin", "unit", "q1226"].join("-");
const clock = () => { let t = 5000000; return { now: () => t, add: ms => { t += ms; } }; };
const memStore = () => {
  const m = new Map();
  return {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: k => { m.delete(k); },
    dump: () => [...m.entries()]
  };
};

test("P1 the lock survives a reload (a new guard on the same store)", () => {
  const c = clock(), st = memStore();
  const g = Pay.makePinGuard({ now: c.now, store: st });
  for (let i = 1; i <= 4; i++) assert.equal(g.try("bad" + i, PIN), "wrong");
  assert.equal(g.try("bad5", PIN), "locked");
  const h = Pay.makePinGuard({ now: c.now, store: st });
  assert.equal(h.try(PIN, PIN), "locked", "the right PIN must be refused after a reload");
  c.add(1000); assert.equal(Pay.makePinGuard({ now: c.now, store: st }).try(PIN, PIN), "locked");
});

test("P2 the lock ends with time only: 60 s", () => {
  const c = clock(), st = memStore();
  const g = Pay.makePinGuard({ now: c.now, store: st, lockMs: 60000 });
  for (let i = 0; i < 5; i++) g.try("x" + i, PIN);
  c.add(59999); assert.equal(Pay.makePinGuard({ now: c.now, store: st }).try(PIN, PIN), "locked");
  c.add(1);
  const h = Pay.makePinGuard({ now: c.now, store: st });
  assert.equal(h.try("wrong", PIN), "wrong", "first try after the lock counts as try 1");
  for (let i = 2; i <= 4; i++) assert.equal(h.try("w" + i, PIN), "wrong");
  assert.equal(h.try("w5", PIN), "locked");
  c.add(60000); assert.equal(Pay.makePinGuard({ now: c.now, store: st }).try(PIN, PIN), "ok");
});

test("P3 the wrong-try count persists across a reload", () => {
  const c = clock(), st = memStore();
  const g = Pay.makePinGuard({ now: c.now, store: st });
  for (let i = 0; i < 3; i++) assert.equal(g.try("bad", PIN), "wrong");
  const h = Pay.makePinGuard({ now: c.now, store: st });
  assert.equal(h.try("bad", PIN), "wrong");
  assert.equal(h.try("bad", PIN), "locked", "3 + 2 wrong tries across a reload = 5");
});

test("P4 a right PIN clears the stored state; the store holds no PIN, no entered text, no personal data", () => {
  const c = clock(), st = memStore();
  const g = Pay.makePinGuard({ now: c.now, store: st });
  for (let i = 0; i < 4; i++) g.try("secret-guess-" + i, PIN);
  const raw = JSON.stringify(st.dump());
  assert.ok(st.dump().length === 1, "one small record");
  assert.ok(!raw.includes(PIN) && !raw.includes("secret-guess"), "no PIN or entered text in the store");
  assert.ok(raw.length < 120, "only a count and a time");
  assert.equal(g.try(PIN, PIN), "ok");
  assert.equal(st.dump().length, 0, "the failure state is cleared on the right PIN");
  for (let i = 0; i < 4; i++) assert.equal(Pay.makePinGuard({ now: c.now, store: st }).try("bad", PIN), "wrong");
});

test("P5 a throwing, missing or garbage store falls back to memory", () => {
  const c = clock();
  const boom = { getItem() { throw new Error("denied"); }, setItem() { throw new Error("denied"); }, removeItem() { throw new Error("denied"); } };
  for (const store of [boom, undefined, null, {}, 7]) {
    const g = Pay.makePinGuard({ now: c.now, store });
    for (let i = 1; i <= 4; i++) assert.equal(g.try("bad" + i, PIN), "wrong");
    assert.equal(g.try("bad5", PIN), "locked");
    assert.equal(g.try(PIN, PIN), "locked");
    c.add(60000); assert.equal(g.try(PIN, PIN), "ok");
  }
  const junk = memStore(); junk.setItem("lq-pay-pin-lock", "{not json"); junk.setItem("x", "1");
  const g = Pay.makePinGuard({ now: c.now, store: junk });
  assert.equal(g.try("bad", PIN), "wrong"); assert.equal(g.try(PIN, PIN), "ok");
  const odd = memStore(); odd.setItem("lq-pay-pin-lock", JSON.stringify({ f: "many", u: "soon" }));
  assert.equal(Pay.makePinGuard({ now: c.now, store: odd }).try(PIN, PIN), "ok");
});

test("P6 a lock-until far in the future is capped at the lock time", () => {
  const c = clock(), st = memStore();
  const g = Pay.makePinGuard({ now: c.now, store: st, lockMs: 60000 });
  for (let i = 0; i < 5; i++) g.try("x" + i, PIN);
  const key = st.dump()[0][0];
  st.setItem(key, JSON.stringify({ f: 5, u: c.now() + 10 * 86400000 }));
  c.add(60001);
  assert.equal(Pay.makePinGuard({ now: c.now, store: st, lockMs: 60000 }).try(PIN, PIN), "ok");
});

test("P7 no store = memory only as before; pay.js passes sessionStorage with a memory fallback", () => {
  const c = clock(), g = Pay.makePinGuard({ now: c.now });
  for (let i = 0; i < 5; i++) g.try("x", PIN);
  assert.equal(g.try(PIN, PIN), "locked");
  assert.equal(Pay.makePinGuard({ now: c.now }).try(PIN, PIN), "ok", "memory only: a new guard knows nothing");
  const src = fs.readFileSync(path.join(__dirname, "../../pay.js"), "utf8");
  assert.match(src, /makePinGuard\(\s*\{[^}]*store/, "pay.js gives the guard a store");
  assert.match(src, /sessionStorage/);
  assert.doesNotMatch(src, /localStorage\.setItem\([^)]*pin/i, "no PIN in localStorage");
});
