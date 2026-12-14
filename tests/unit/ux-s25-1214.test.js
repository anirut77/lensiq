"use strict";
// tests/unit/ux-s25-1214.test.js — S25 (2026-12-14): the double-tap guard of lensiq-busy.js on a page whose main thread
// stalls right after the first tap was painted. Found from the WebKit-only CI flake buttons-webkit-2 / medicine.html
// ("two taps 120 ms apart ran the click listener 2 time(s)", run 49240870032, e769050f). Reproduced locally in Playwright
// WebKit (iPhone 13, 375 px): with a 600 ms stall after the first tap's paint, the second tap SENT 122 ms after the first
// arrives with event.timeStamp = its delivery time (after the stall), not the time it was made, so made - shown >= 400 ms
// and the guard let it through (5 of 5 runs; 0 of 6 without the stall). Chrome stamps the time the input was made.
// Rule locked here: a second real tap on the same plain action button that was queued while the page was blocked inside
// the GUARD_MS window after the first tap was shown is dropped, whether the browser delivers it before or after its own
// overdue timers; and the window does not grow otherwise (a tap made after the window, with or without an earlier stall,
// still runs). LOCKED (evals-locks/ux-s25-1214.sha256) before the lensiq-busy.js change.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const SRC = fs.readFileSync(path.join(__dirname, "..", "..", "lensiq-busy.js"), "utf8");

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

test("GUARD_MS is still 400 ms (the window this test is about)", () => {
  assert.equal(page().GUARD, 400);
});

test("no stall: a second tap 120 ms after the first is dropped (unchanged)", () => {
  const p = page();
  assert.equal(p.click(), true);
  p.pass(120);
  assert.equal(p.click(), false, "second tap within the window ran");
  assert.equal(p.runs(), 1);
});

test("no stall: a second tap 600 ms after the first runs (the window does not grow)", () => {
  const p = page();
  p.click();
  p.pass(600);
  assert.equal(p.click(), true, "a tap after the window was dropped");
  assert.equal(p.runs(), 2);
});

test("stall after the first tap was shown, second tap queued in it, delivered BEFORE the overdue timers: dropped", () => {
  const p = page();
  p.click();
  p.pass(40); // the first tap's result is painted (frame + timeout)
  p.stall(600); // the page is blocked; the second tap (made ~120 ms after the first) waits in the queue
  // WebKit stamps the queued tap with its delivery time (now), not the time it was made
  assert.equal(p.click(p.now()), false, "a tap queued while the page was blocked ran the listener a second time");
  assert.equal(p.runs(), 1);
});

test("stall after the first tap was shown, second tap queued in it, delivered AFTER the overdue timers: dropped", () => {
  const p = page();
  p.click();
  p.pass(40);
  p.stall(600);
  p.overdue();
  assert.equal(p.click(p.now() + 1), false, "a tap queued while the page was blocked ran the listener a second time");
  assert.equal(p.runs(), 1);
});

test("a long stall (1.2 s) does not let the queued tap through either", () => {
  const p = page();
  p.click();
  p.pass(40);
  p.stall(1200);
  assert.equal(p.click(p.now()), false);
  p.overdue();
  assert.equal(p.runs(), 1);
});

test("an earlier stall does not block a tap made well after it, outside the window", () => {
  const p = page();
  p.click();
  p.pass(40);
  p.stall(600);
  p.overdue();
  p.pass(500); // the page runs normally again for 500 ms, then the user taps on purpose
  assert.equal(p.click(), true, "a deliberate tap 500 ms after the stall ended was dropped");
  assert.equal(p.runs(), 2);
});

test("a stall before the first tap was shown keeps the existing hold rule (dropped until shown, then 400 ms)", () => {
  const p = page();
  p.click();
  p.stall(300); // the first tap's own work blocks the page before anything is painted
  assert.equal(p.click(p.now()), false);
  p.pass(40);
  p.pass(500);
  assert.equal(p.click(), true);
  assert.equal(p.runs(), 2);
});
