// tests/unit/cdp-load-timeout.test.js — parked item 24 (owner entry 93 item 2): CI run 47730318841, shard Chrome 5/5, attempt 1.
// admin-merit-review.e2e.mjs test 2 called page.goto(undefined); Page.navigate threw ("Invalid parameters ... params.url") and goto()
// threw, but the load waiter it had armed BEFORE the navigate call stayed pending. 20 s later (01:43:59.7 -> 01:44:19.7) its timer
// rejected with nobody listening: Node's unhandled rejection ("Error: page load timeout at cdp.mjs:197") killed the whole shard
// process in the middle of admin-seller.e2e.mjs, instead of failing one check. The same happens when Page.navigate / Page.reload
// takes longer than the page timeout (the waiter rejects before goto() awaits it).
// LOCKED (evals-locks/cdp-load-timeout-1207.sha256) BEFORE the fix in tests/e2e/cdp.mjs; on main 25a45bb9 L1-L3 fail (L4 passes there: it guards what must not change).
//   L1 cdp.mjs exports makeLoadWait(add, remove, timeoutMs, url): a waiter nobody awaits rejects WITHOUT an unhandled rejection
//      event; awaiting it later still rejects, with a message that starts "page load timeout" (tests/e2e/load-diag.mjs classifies on
//      it), names the URL and the time limit, and says the file can be retried
//   L2 cancel() stops the timer and removes the waiter: it never rejects; the load event resolves it and removes it
//   L3 goto() and reload() build their waiter with makeLoadWait and cancel it when Page.navigate / Page.reload throws (the error
//      still propagates: a failed navigation is still a failure)
//   L4 nothing is loosened: the page timeout default stays 20000 ms, goto() still rejects on errorText and on Chrome's error page
const { test, before } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { pathToFileURL } = require("node:url");

const ROOT = join(__dirname, "..", "..");
const SRC = readFileSync(join(ROOT, "tests", "e2e", "cdp.mjs"), "utf8");
let C;
before(async () => { C = await import(pathToFileURL(join(ROOT, "tests", "e2e", "cdp.mjs")).href); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const URL_ = "http://127.0.0.1:8123/admin.html";

/** runs fn while counting process 'unhandledRejection' events (the test runner's own handler is kept) */
async function countUnhandled(fn) {
  let n = 0;
  const on = () => { n++; };
  process.on("unhandledRejection", on);
  try { await fn(); await sleep(30); } finally { process.off("unhandledRejection", on); }
  return n;
}

test("L1 an abandoned load waiter rejects without an unhandled rejection; awaiting it later still fails with a retry-able message", async () => {
  assert.equal(typeof C.makeLoadWait, "function", "cdp.mjs exports makeLoadWait");
  const list = new Set();
  let w;
  const n = await countUnhandled(async () => {
    w = C.makeLoadWait(f => list.add(f), f => list.delete(f), 25, URL_);
    assert.equal(list.size, 1, "waiter registered");
    await sleep(60); // the timer fires while nobody awaits the waiter (the CI crash)
  });
  assert.equal(n, 0, "no unhandled rejection");
  assert.equal(list.size, 0, "a timed-out waiter is removed");
  await assert.rejects(w, e => {
    assert.match(e.message, /^page load timeout/);
    assert.ok(e.message.includes(URL_), "names the URL: " + e.message);
    assert.match(e.message, /25 ms/);
    assert.match(e.message, /retr(y|ied)/i);
    return true;
  });
});

test("L2 cancel() never rejects and removes the waiter; the load event resolves it", async () => {
  const list = new Set();
  const w = C.makeLoadWait(f => list.add(f), f => list.delete(f), 20, URL_);
  let settled = null;
  w.then(() => { settled = "resolved"; }, () => { settled = "rejected"; });
  w.cancel();
  assert.equal(list.size, 0);
  await sleep(50);
  assert.equal(settled, null, "a cancelled waiter neither resolves nor rejects");
  const w2 = C.makeLoadWait(f => list.add(f), f => list.delete(f), 1000, URL_);
  for (const f of [...list]) f();
  await w2;
  assert.equal(list.size, 0, "resolved waiter removed");
});

/** body of a function in cdp.mjs, from its header to the next line that closes it at the same indent */
function body(head) {
  const at = SRC.indexOf(head);
  assert.ok(at >= 0, "found: " + head);
  const indent = SRC.slice(SRC.lastIndexOf("\n", at) + 1, at);
  const end = SRC.indexOf("\n" + indent + "}", at);
  return SRC.slice(at, end > 0 ? end : at + 1200);
}

test("L3 goto() and reload() use makeLoadWait and cancel the waiter when the navigate / reload call throws", () => {
  const g = body("async function goto(");
  assert.match(g, /makeLoadWait\(|waitLoad\(/);
  assert.match(SRC, /const waitLoad = [^\n]*makeLoadWait\(/, "waitLoad builds on makeLoadWait");
  assert.match(g, /try \{ [^\n]*Page\.navigate[^\n]*\} catch \(e\) \{ w\.cancel\(\); throw e; \}/, "goto: navigate throws -> cancel, rethrow");
  const r = body("async function reload(");
  assert.match(r, /try \{ [^\n]*Page\.reload[^\n]*\} catch \(e\) \{ w\.cancel\(\); throw e; \}/, "reload: reload throws -> cancel, rethrow");
});

test("L4 nothing loosened: 20000 ms default, errorText and Chrome's error page still reject", () => {
  assert.match(SRC, /timeout = 20000, isolated = false/);
  const g = body("async function goto(");
  assert.match(g, /if \(nav && nav\.errorText\) \{ w\.cancel\(\); throw new Error\(await navigationProblem\(/);
  assert.match(g, /await w;/);
  assert.match(g, /const bad = await navigationProblem\(s, evaluate, u, nav\);\s*if \(bad\) throw new Error\(bad\);/);
});
