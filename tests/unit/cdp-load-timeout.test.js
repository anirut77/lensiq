// tests/unit/cdp-load-timeout.test.js — parked item 24 (owner entry 93 item 2): CI run 47730318841, shard Chrome 5/5, attempt 1.
// admin-merit-review.e2e.mjs test 2 called page.goto(undefined); Page.navigate threw ("Invalid parameters ... params.url") and goto()
// threw, but the load waiter it had armed BEFORE the navigate call stayed pending. 20 s later (01:43:59.7 -> 01:44:19.7) its timer
// rejected with nobody listening: Node's unhandled rejection ("Error: page load timeout at cdp.mjs:197") killed the whole shard
// process in the middle of admin-seller.e2e.mjs, instead of failing one check. The same happens when Page.navigate / Page.reload
// takes longer than the page timeout (the waiter rejects before goto() awaits it).
// LOCKED (evals-locks/cdp-load-timeout-1207.sha256) BEFORE the fix in tests/e2e/cdp.mjs. RE-LOCK 1 (relock1/, before any cdp.mjs change
// was committed): the first version asked for a new makeLoadWait() and a reworded message, which the locked E7 check of
// tests/unit/cdp-goto-errpage.test.js forbids (it pins the waitLoad / reload source and the "page load timeout" message); this version
// asks for the smallest fix that E7 allows and covers the same failure. On main 25a45bb9 C1-C3 fail, C4 passes.
//   C1 cdp.mjs exports markHandled(p): in a child Node process, a promise passed through it that rejects while nobody awaits it does
//      NOT end the process (control: the same promise without it does, as the CI shard died), and awaiting it later still rejects with
//      the same error. RE-LOCK 2: relock1 counted 'unhandledRejection' events inside node:test, whose own handler fails the test on the
//      control case whatever cdp.mjs does (test defect); the child process is also closer to the real crash.
//   C2 waitLoad() marks its waiter handled before returning it; the "page load timeout" message, the timeout and cancel() are unchanged
//   C3 goto(): when Page.navigate (or anything after it) throws, the waiter is cancelled (its timer stopped) and the error is rethrown
//   C4 nothing is loosened: 20000 ms default, goto() still rejects on errorText and on Chrome's error page, after the load event
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { spawnSync } = require("node:child_process");
const { join } = require("node:path");
const { pathToFileURL } = require("node:url");

const ROOT = join(__dirname, "..", "..");
const SRC = readFileSync(join(ROOT, "tests", "e2e", "cdp.mjs"), "utf8");

/** runs a small ES module in a child Node (default unhandled-rejection mode, as in CI) -> {status, out} */
const CDP_URL = pathToFileURL(join(ROOT, "tests", "e2e", "cdp.mjs")).href;
function child(code) {
  const r = spawnSync(process.execPath, ["--input-type=module", "-e", code], { encoding: "utf8", timeout: 20000 });
  return { status: r.status, out: (r.stdout || "") + (r.stderr || "") };
}
const LATER = "const later = (ms, e) => new Promise((_, rej) => setTimeout(() => rej(e), ms));" +
  "const sleep = ms => new Promise(r => setTimeout(r, ms));";

test("C1 markHandled: an abandoned rejecting waiter no longer kills the process; awaiting it still rejects", () => {
  // control: what killed the shard (an armed waiter nobody awaits rejects 'page load timeout')
  const c = child(LATER + "later(10, new Error('page load timeout')); await sleep(60); console.log('AL' + 'IVE');");
  assert.notEqual(c.status, 0, "control: the process dies: " + c.out);
  assert.doesNotMatch(c.out, /^ALIVE$/m, "the process did not go on");
  assert.match(c.out, /page load timeout/);
  // with markHandled: the process lives on, and a later await still sees the same rejection
  const m = child(`import { markHandled } from ${JSON.stringify(CDP_URL)};` + LATER +
    "const err = new Error('page load timeout'); const p = markHandled(later(10, err)); await sleep(60); console.log('AL' + 'IVE');" +
    "try { await p; console.log('RESOLVED'); } catch (e) { console.log(e === err ? 'SAME-' + 'REJECTION' : 'OTHER'); }");
  assert.equal(m.status, 0, m.out);
  assert.match(m.out, /^ALIVE\nSAME-REJECTION$/m);
});

test("C2 waitLoad() marks its waiter handled; message, timeout and cancel() unchanged", () => {
  const at = SRC.indexOf("const waitLoad = () => {");
  assert.ok(at > 0, "waitLoad found");
  const w = SRC.slice(at, SRC.indexOf("\n    };", at));
  assert.match(w, /const t = setTimeout\(\(\) => rej\(new Error\("page load timeout"\)\), timeout\);/);
  assert.match(w, /cancel = \(\) => \{ clearTimeout\(t\); loadWaiters = loadWaiters\.filter\(f => f !== done\); \}/);
  assert.match(w, /markHandled\(w\);\s*return Object\.assign\(w, \{ cancel \}\);/, "marked before it is returned");
});

test("C3 goto(): a throw from Page.navigate or later cancels the waiter and is rethrown", () => {
  const g = SRC.slice(SRC.indexOf("async function goto("), SRC.indexOf("async function reload("));
  assert.ok(g.length > 0, "goto() found before reload()");
  const tryAt = g.indexOf("try {"), navAt = g.indexOf('await s("Page.navigate"'), catchAt = g.indexOf("} catch (e) { w.cancel(); throw e; }");
  assert.ok(g.indexOf("const w = waitLoad();") >= 0 && g.indexOf("const w = waitLoad();") < tryAt, "waiter armed before the try");
  assert.ok(tryAt > 0 && tryAt < navAt && navAt < catchAt, "Page.navigate inside try, catch cancels and rethrows");
  assert.ok(g.indexOf("if (bad) throw new Error(bad);") < catchAt, "the error-page check is inside the same try");
});

test("C4 nothing loosened: 20000 ms default, errorText and Chrome's error page still reject after the load event", () => {
  assert.match(SRC, /timeout = 20000, isolated = false/);
  const g = SRC.slice(SRC.indexOf("async function goto("), SRC.indexOf("async function reload("));
  assert.match(g, /const nav = await s\("Page\.navigate", \{ url: u \}\);/);
  assert.match(g, /if \(nav && nav\.errorText\) \{ w\.cancel\(\); throw new Error\(await navigationProblem\(s, evaluate, u, nav\)\); \}/);
  assert.match(g, /await w;/);
  assert.match(g, /const bad = await navigationProblem\(s, evaluate, u, nav\);\s*if \(bad\) throw new Error\(bad\);/);
  assert.ok(g.indexOf("await w;") < g.indexOf("const bad ="));
});
