// tests/unit/e2e-shard-budget.test.js — the CI e2e shard split must fail FAST and PLAINLY when it can no longer be trusted,
// instead of a Linux shard silently running into the 75-min job limit (2026-11-23: shard 1/4 was cancelled at 75 min on
// main runs 45185541444 and 45226675553 while every test passed; 87 e2e files had no measured weight, so the split put too
// much on shard 1). tools/e2e-shards.mjs budgetProblems() / --budget report: (a) any Linux e2e file with no measured weight
// in tests/e2e/shard-weights.json, (b) any Linux shard whose planned seconds (its fixed CI steps + its files) exceed the
// limit. WebKit files (macOS shard, --mac-last) are not balanced and are not reported for (a).
// RE-LOCK relock5 (phone-quality, 2026-12-09, owner inbox 99 slot S3b; ~/LENSIQ-field/evals/phone-quality/relock5/NOTE.txt): the
// repo check used a stale 5-shard split with no time limit. It now reads the real split from .github/workflows/ci.yml (the Linux
// matrix, the i/N of its --shard call and the WebKit shard N/N must agree) and holds every Linux shard of that split, fixed CI
// steps included, to the owner's 50-min target (owner inbox 99 S3: "every shard is <= 50 min"), with a measured weight for every
// Linux file. Every earlier assertion is kept (the repo check still expects no problem at all); nothing else changes.
const test = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");

const load = () => import("../../tools/e2e-shards.mjs");
const TOOL = join(__dirname, "..", "..", "tools", "e2e-shards.mjs");
const CI_FILE = join(__dirname, "..", "..", ".github", "workflows", "ci.yml");
// owner inbox 99 slot S3 (2026-12-08): every Linux e2e shard job planned at 50 min or less (the 75-min job timeout is unchanged)
const MAX_SHARD_MIN = 50;

/** the CI split as wired in ci.yml: Linux matrix shards 1..L run --shard=i/N --mac-last with N = L + 1, the WebKit job runs N/N
 * @returns {{linux: number, total: number}} */
function ciSplit() {
  const ci = readFileSync(CI_FILE, "utf8");
  const job = ci.slice(ci.indexOf("\n  e2e:\n"), ci.indexOf("\n  e2e-webkit-mac:"));
  const mx = /\n\s+shard: \[([\d,\s]+)\]/.exec(job);
  assert.ok(mx, "ci.yml e2e job has a shard matrix");
  const list = mx[1].split(",").map(x => Number(x.trim()));
  const linux = list.length;
  assert.deepEqual(list, Array.from({ length: linux }, (_, i) => i + 1), "matrix is 1..L");
  const run = /--shard=\$\{\{ matrix\.shard \}\}\/(\d+) --mac-last/.exec(job);
  assert.ok(run, "the Linux shards run --shard=i/N --mac-last");
  const total = Number(run[1]);
  assert.equal(total, linux + 1, "N = Linux shards + the macOS shard");
  const mac = ci.slice(ci.indexOf("\n  e2e-webkit-mac:"), ci.indexOf("\n  e2e-shards:"));
  assert.match(mac, new RegExp(`--shard=${total}/${total} --mac-last`), "the WebKit job runs the last shard N/N");
  return { linux, total };
}

test("budgetProblems: no problem when every Linux file is weighted and every shard is within the limit", async () => {
  const m = await load();
  const files = ["a.e2e.mjs", "b.e2e.mjs", "c.e2e.mjs", "d.e2e.mjs", "x-webkit.e2e.mjs"];
  const sec = { "a.e2e.mjs": 100, "b.e2e.mjs": 100, "c.e2e.mjs": 100, "d.e2e.mjs": 100, "x-webkit.e2e.mjs": 50 };
  assert.deepEqual(m.budgetProblems(files, sec, 3, { macLast: true, base: [0, 0], maxSec: 200 }), []);
});

test("budgetProblems: a Linux file with no measured weight is reported by name with the refresh command; WebKit files are not", async () => {
  const m = await load();
  const files = ["a.e2e.mjs", "b.e2e.mjs", "new-one.e2e.mjs", "y-webkit.e2e.mjs"];
  const sec = { "a.e2e.mjs": 100, "b.e2e.mjs": 100 };
  const p = m.budgetProblems(files, sec, 3, { macLast: true, maxSec: 10000 });
  assert.equal(p.length, 1, JSON.stringify(p));
  assert.match(p[0], /new-one\.e2e\.mjs/);
  assert.doesNotMatch(p[0], /y-webkit/);
  assert.match(p[0], /no measured weight/);
  assert.match(p[0], /--weights-from/);
  // zero or negative is not a measurement either
  const z = m.budgetProblems(["a.e2e.mjs", "b.e2e.mjs"], { "a.e2e.mjs": 0, "b.e2e.mjs": 5 }, 2, { maxSec: 10000 });
  assert.equal(z.length, 1);
  assert.match(z[0], /a\.e2e\.mjs/);
});

test("budgetProblems: a shard planned over the limit is reported with its number and minutes; exactly at the limit passes", async () => {
  const m = await load();
  const files = ["a.e2e.mjs", "b.e2e.mjs"];
  const sec = { "a.e2e.mjs": 3900, "b.e2e.mjs": 600 };
  assert.deepEqual(m.budgetProblems(files, sec, 2, { maxSec: 3900 }), []);
  const p = m.budgetProblems(files, sec, 2, { maxSec: 3899 });
  assert.equal(p.length, 1, JSON.stringify(p));
  assert.match(p[0], /shard 1\/2/);
  assert.match(p[0], /65 min/);
  assert.match(p[0], /3900 s/);
  assert.match(p[0], /limit/);
});

test("budgetProblems: the fixed CI steps (base) count toward a shard's plan", async () => {
  const m = await load();
  const files = ["a.e2e.mjs", "b.e2e.mjs", "z-webkit.e2e.mjs"];
  const sec = { "a.e2e.mjs": 3000, "b.e2e.mjs": 3000, "z-webkit.e2e.mjs": 9999 };
  assert.deepEqual(m.budgetProblems(files, sec, 3, { macLast: true, base: [0, 0], maxSec: 3000 }), []);
  const p = m.budgetProblems(files, sec, 3, { macLast: true, base: [601, 0], maxSec: 3000 });
  assert.equal(p.length, 1, JSON.stringify(p));
  assert.match(p[0], /shard 1\/3/);
  // the macOS shard is not held to the Linux limit
  assert.ok(!p.some(x => /shard 3\/3/.test(x)));
});

test("repo: every Linux e2e file has a measured weight in tests/e2e/shard-weights.json", async () => {
  const m = await load();
  // RE-LOCK relock5: the real CI split from ci.yml (was a fixed 5) and the 50-min target (was no limit)
  const { linux, total } = ciSplit();
  const base = m.baseFor(total, true);
  assert.ok(Array.isArray(base) && base.length === linux, `shard-weights.json "base" is for the CI split (${total} shards, --mac-last): ` + JSON.stringify(base));
  const p = m.budgetProblems(m.allFiles(), m.weights(), total, { macLast: true, base, maxSec: MAX_SHARD_MIN * 60 });
  assert.deepEqual(p, []);
});

test("repo (relock5): the CLI budget for the CI split read from ci.yml passes at the 50-min target", () => {
  const { total } = ciSplit();
  const ok = execFileSync(process.execPath, [TOOL, "--budget", String(total), "--mac-last", `--max-min=${MAX_SHARD_MIN}`], { encoding: "utf8" });
  assert.match(ok, new RegExp(`OK .* within ${MAX_SHARD_MIN} min`));
});

test("CLI --budget: exits 1 with a plain message over the limit, 0 within it", () => {
  let out = "", code = 0;
  try { execFileSync(process.execPath, [TOOL, "--budget", "5", "--mac-last", "--max-min=1"], { encoding: "utf8", stdio: "pipe" }); }
  catch (e) { code = e.status; out = String(e.stdout) + String(e.stderr); }
  assert.equal(code, 1);
  assert.match(out, /shard 1\/5 is planned at \d+ min/);
  assert.match(out, /FAILED/);
  const ok = execFileSync(process.execPath, [TOOL, "--budget", "5", "--mac-last", "--max-min=100000"], { encoding: "utf8" });
  assert.match(ok, /OK/);
});
