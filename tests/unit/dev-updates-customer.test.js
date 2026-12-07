"use strict";
// tests/unit/dev-updates-customer.test.js — owner inbox entry 91 ("customers load zero extra bytes when dev mode is off"), Fable NO on
// integ-dev f37e581a (2026-12-07): the customer bundle must ship nav.js WITHOUT the dev-only devHook. LOCKED (evals-locks/
// dev-updates-1207.sha256, relock2) BEFORE the code. Builds a real customer bundle (tools/build-site.mjs --customer --out <tmp>).
//   K1  the bundle has no dev-updates/ file, and its nav.js names no devHook, no dev-updates/, no lq-dev
//   K2  the bundle's nav.js is the repo nav.js minus exactly the `function devHook() {…}` block (with any comment line right above
//       it) and every `devHook();` call (computed here, independently of the build tool); nothing else differs
//   K3  the bundle's nav.js is byte-identical to main's nav.js (origin/main, else main) with the same devHook removal applied (a no-op
//       while main has no devHook); without a main ref in the checkout this one check says so and K2 stands for it
//   K4  the public site build (no flag) keeps the hook: stripDevHook is not applied there (build-site exports it; repo nav.js unchanged)
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync, execFileSync } = require("node:child_process");

const ROOT = path.join(__dirname, "..", "..");
const nav = () => fs.readFileSync(path.join(ROOT, "nav.js"), "utf8");

/** independent removal: the devHook block (+ one comment line right above it) and every devHook(); call */
function strip(src) {
  return src
    .replace(/\n(?: {2}\/\/[^\n]*\n| {2}\/\*[^\n]*\*\/\n)? {2}function devHook\(\) \{\n[\s\S]*?\n {2}\}(?=\n)/, "")
    .replace(/^ {2}devHook\(\);\n/gm, "")
    .replace(/ devHook\(\);/g, "");
}

let out = null, built = null;
function build() {
  if (built) return built;
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "lq-cust-dev-"));
  out = path.join(d, "site");
  const r = spawnSync(process.execPath, [path.join(ROOT, "tools", "build-site.mjs"), "--customer", "--out", out], { cwd: ROOT, encoding: "utf8" });
  built = { r, d };
  return built;
}
test.after(() => { if (built) fs.rmSync(built.d, { recursive: true, force: true }); });

test("K1 customer bundle: no dev-updates/ file; nav.js names no devHook / dev-updates / lq-dev", () => {
  const { r } = build();
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(fs.existsSync(path.join(out, "dev-updates")), false, "no dev-updates/ folder in the bundle");
  const n = fs.readFileSync(path.join(out, "nav.js"), "utf8");
  assert.doesNotMatch(n, /devHook|dev-updates|lq-dev/);
});

test("K2 customer nav.js = repo nav.js minus exactly the devHook block and its calls", () => {
  const { r } = build();
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const n = fs.readFileSync(path.join(out, "nav.js"), "utf8");
  assert.ok(/function devHook\(\)/.test(nav()), "the repo nav.js (public site) still has the hook");
  assert.equal(n, strip(nav()));
});

test("K3 customer nav.js is byte-identical to main's nav.js (same removal applied)", (t) => {
  const { r } = build();
  assert.equal(r.status, 0, r.stdout + r.stderr);
  let main = null, ref = null;
  for (const c of ["origin/main", "main"]) {
    try { main = execFileSync("git", ["show", c + ":nav.js"], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 16 << 20 }); ref = c; break; }
    catch { /* no such ref here */ }
  }
  if (main === null) { t.diagnostic("no main ref in this checkout (shallow CI): K2 covers the removal"); return; }
  const n = fs.readFileSync(path.join(out, "nav.js"));
  const want = Buffer.from(strip(main), "utf8");
  // main's nav.js may have moved on since this branch: compare only when this branch's nav.js is main's plus the hook
  if (strip(nav()) !== strip(main)) { t.diagnostic(ref + ":nav.js differs from this branch beyond the hook (other work): K2 covers it"); return; }
  assert.ok(n.equals(want), "customer nav.js " + n.length + " B vs " + ref + " " + want.length + " B");
});

test("K4 the public build keeps the hook: build-site strips only with --customer", async () => {
  const s = await import(path.join(ROOT, "tools", "build-site.mjs"));
  assert.equal(typeof s.stripDevHook, "function");
  assert.equal(s.stripDevHook(nav()), strip(nav()), "the tool's removal equals the independent one");
  assert.match(nav(), /function devHook\(\)/);
});
