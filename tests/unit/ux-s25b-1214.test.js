"use strict";
// tests/unit/ux-s25b-1214.test.js — S25-A (Fable review of S25, coordinator decision 2026-12-14): the stall rule of the
// lensiq-busy.js double-tap guard (tests/unit/ux-s25-1214.test.js, unchanged and still run) may only replace the tap's
// time when event.timeStamp looks like a DELIVERY stamp (WebKit: the stamp is within ~30 ms of the moment the listener
// runs). A stamp clearly older than "now" is the true time the tap was made (Chrome) and is trusted. Must-run cases
// (times from the first tap; the first tap is painted ~16 ms later; GUARD_MS 400):
//   (a) the page stalls 300 -> 520 ms; a second tap MADE at 480 ms (true stamp) is delivered at 520 ms: it runs
//   (b) stall 300 -> 2300 ms; tap made at 1800 ms (true stamp), delivered at 2300 ms: it runs
//   (c) stall 390 -> 1000 ms; tap made at 900 ms (true stamp), delivered at 1000 ms: it runs
// each whether the browser delivers the tap before or after its own overdue timers. The 8 cases of ux-s25-1214 (the
// WebKit delivery-stamped taps still dropped) are unchanged.
// Known residual (documented, not asserted): a TRUE stamp less than ~30 ms older than the delivery after a stall the
// beat saw is indistinguishable from a delivery stamp and is still treated as queued (dropped inside the window).
// LOCKED (evals-locks/ux-s25b-1214.sha256) before the lensiq-busy.js change.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const SRC = fs.readFileSync(path.join(__dirname, "..", "..", "lensiq-busy.js"), "utf8");

// the fake page of tests/unit/ux-s25-1214.test.js (copied: a locked test file is not a module)
/** a fake page: a controllable clock, timers and frames that run only when the test lets time pass, one plain button */
function page() {
  let T = 1000;
  const timers = [], frames = [];
  let seq = 0;
  const L = { capture: [], bubble: [] };
  const add = (type, fn, opt) => { if (type === "click") L[opt === true || (opt && opt.capture) ? "capture" : "bubble"].push(fn); };
  const win = {
    addEventListener: add,
    navigator: {},
    performance: { now: () => T },
    setTimeout: (fn, ms) => { timers.push({ at: T + Math.max(0, ms || 0), fn, s: seq++ }); return seq; },
    requestAnimationFrame: fn => { frames.push(fn); return 1; }
  };
  win.window = win;
  win.document = { addEventListener: () => {} };
  const ctx = vm.createContext(win);
  vm.runInContext(SRC, ctx);
  const btn = {
    nodeType: 1, tagName: "BUTTON", type: "button", form: null, parentElement: null, isConnected: true,
    getAttribute: () => null, setAttribute: () => {}, removeAttribute: () => {},
    closest: sel => (/(^|,\s*)button(\s*,|$)/.test(sel) ? btn : null),
    matches: () => false
  };
  let runs = 0;
  /** one trusted click on the button, stamped `stamp` (default: now); returns true when the page's listener ran */
  const click = (stamp = T) => {
    let stopped = false;
    const ev = { type: "click", isTrusted: true, timeStamp: stamp, target: btn, preventDefault() {}, stopImmediatePropagation() { stopped = true; } };
    for (const fn of L.capture) { fn(ev); if (stopped) return false; }
    runs++;
    for (const fn of L.bubble) { fn(ev); if (stopped) break; }
    return true;
  };
  /** run every due timer / frame in time order (frames every 16 ms) up to now + ms */
  const pass = ms => {
    const end = T + ms;
    let nextFrame = Math.ceil(T / 16) * 16;
    for (;;) {
      timers.sort((a, b) => a.at - b.at || a.s - b.s);
      const tAt = timers.length ? timers[0].at : Infinity;
      const fAt = frames.length ? Math.max(nextFrame, T) : Infinity;
      const at = Math.min(tAt, fAt);
      if (at > end) break;
      T = Math.max(T, at);
      if (fAt <= tAt) { const fs2 = frames.splice(0); nextFrame = T + 16; for (const f of fs2) f(T); }
      else timers.shift().fn();
    }
    T = end;
  };
  /** the main thread is blocked for ms: time passes, nothing runs */
  const stall = ms => { T += ms; };
  /** overdue timers that the browser runs first after a stall (no frames) */
  const overdue = () => { timers.sort((a, b) => a.at - b.at || a.s - b.s); while (timers.length && timers[0].at <= T) timers.shift().fn(); };
  return { click, pass, stall, overdue, now: () => T, runs: () => runs, GUARD: ctx.LQBusy.GUARD_MS };
}

/** first tap at 0; the page runs normally until `from`, is blocked until `to`, then the second tap (made at `made`,
 * true stamp) is delivered at `to`, before (overdueFirst false) or after the overdue timers */
function scenario(from, to, made, overdueFirst) {
  const p = page();
  const t0 = p.now();
  assert.equal(p.click(), true, "first tap");
  p.pass(from);
  p.stall(to - from);
  if (overdueFirst) p.overdue();
  const ran = p.click(t0 + made);
  return { ran, runs: p.runs() };
}

const CASES = [
  ["(a) stall 300 -> 520 ms, tap made at 480 ms", 300, 520, 480],
  ["(b) stall 300 -> 2300 ms, tap made at 1800 ms", 300, 2300, 1800],
  ["(c) stall 390 -> 1000 ms, tap made at 900 ms", 390, 1000, 900]
];
for (const [name, from, to, made] of CASES) {
  for (const overdueFirst of [false, true]) {
    test(`${name}, true (Chrome) stamp, delivered ${overdueFirst ? "after" : "before"} the overdue timers: the tap RUNS`, () => {
      const r = scenario(from, to, made, overdueFirst);
      assert.equal(r.ran, true, "a tap made after the window (true stamp) was dropped as if it had been queued");
      assert.equal(r.runs, 2);
    });
  }
}

test("the WebKit case of ux-s25-1214 is still dropped (stall 40 -> 640 ms, delivery stamp)", () => {
  const p = page();
  p.click();
  p.pass(40);
  p.stall(600);
  assert.equal(p.click(p.now()), false);
  assert.equal(p.runs(), 1);
});

test("known residual (diagnostic only): true stamp under ~30 ms before delivery after a stall", t => {
  const p = page();
  const t0 = p.now();
  p.click();
  p.pass(300);
  p.stall(220);
  p.overdue();
  const ran = p.click(p.now() - 10);
  t.diagnostic(`stall 300 -> 520 ms, true stamp ${p.now() - 10 - t0} ms (10 ms before delivery): ${ran ? "ran" : "dropped (known residual)"}`);
});
