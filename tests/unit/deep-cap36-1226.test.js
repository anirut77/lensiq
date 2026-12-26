"use strict";
// tests/unit/deep-cap36-1226.test.js - owner approval 2026-12-26 (Tum, in session; inbox 218 option b): the deep/ reading-library size
// cap goes from 32 MiB (33,554,432 B) to 36 MiB (37,748,736 B). Value only; compaction waits until after launch.
// Locked before the cap relocks (~/LENSIQ-field/evals/deep-cap36-1226/, evals-locks/deep-cap36-1226.sha256).
//   C1 the cap is exactly 36 MiB = 37748736 B (tools/deep-import.mjs has no size cap constant of its own: the cap lives in the locked tests)
//   C2 deep/ (every file, index and manifest included) is within the cap and still has headroom
//   C3 no locked deep test still pins the old 32 MiB cap as a limit
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..", "..");
const DEEP = path.join(ROOT, "deep");
const CAP = 37748736;

function deepBytes(dir) {
  let n = 0;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    n += e.isDirectory() ? deepBytes(p) : fs.statSync(p).size;
  }
  return n;
}

test("C1 the cap is exactly 36 MiB = 37748736 bytes", () => {
  assert.equal(36 * 1024 * 1024, CAP);
  assert.equal(CAP - 32 * 1024 * 1024, 4 * 1024 * 1024);
});

test("C2 deep/ is within the cap", () => {
  const all = deepBytes(DEEP);
  assert.ok(all > 0);
  assert.ok(all <= CAP, "deep/ total " + all + " B");
  assert.ok(CAP - all > 0);
});

test("C3 no locked deep test pins the old 32 MiB cap as a limit", () => {
  const dir = path.join(ROOT, "tests", "unit");
  const bad = [];
  for (const f of fs.readdirSync(dir)) {
    if (!/^(deep-|polish-s66b).*\.test\.js$/.test(f) || f === "deep-cap36-1226.test.js") continue;
    const code = fs.readFileSync(path.join(dir, f), "utf8").split("\n").filter(l => !/^\s*\/\//.test(l)).join("\n");
    if (/<=\s*32\s*\*\s*1024\s*\*\s*1024/.test(code) || /33554432/.test(code)) bad.push(f);
  }
  assert.deepEqual(bad, []);
});
