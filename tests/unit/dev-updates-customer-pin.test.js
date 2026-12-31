// RE-LOCK relock93 (2026-12-31, lane S integ-train-seo2-1231, OWNER-APPROVED Tum 31 Dec, PARKED 246): value-only: a second PINS entry [new repo nav.js sha, customer sha] is ADDED (the old entry stays, K3H unchanged); owner-approved 31 Dec, PARKED 246 P1.
//   ~/LENSIQ-field/evals/dev-updates-1207/relock93/REASON.txt
"use strict";
// tests/unit/dev-updates-customer-pin.test.js — parked item 31 (owner entry 93): K3 of dev-updates-customer.test.js compares the
// customer nav.js with main's nav.js only when a main ref exists; CI checks out depth 2 with no main ref, so K3 never compares there,
// and once the hook is on main it compares main with itself (a tautology). This file is the stricter K3: it needs no git ref.
// LOCKED (evals-locks/dev-updates-1207.sha256, relock3) BEFORE it was committed; the locked file dev-updates-customer.test.js is
// unchanged.
//   K3P  for every pinned repo nav.js (sha256 in PINS) the customer bundle's nav.js has EXACTLY the pinned customer sha256. The first
//        pin is main 25a45bb9: its customer nav.js is byte-identical to nav.js at ff135a9c, the last main commit before the devHook
//        existed (so customers load zero extra bytes). A repo nav.js that matches no pin FAILS: add a pin pair in a new relock folder
//        after checking that the customer nav.js differs from the last pinned customer nav.js only by the intended change.
//   K3H  when git history is present, the first pin's customer sha256 is the sha256 of `git show ff135a9c:nav.js` (diagnostic only
//        when history is absent: the pinned hex stands for it).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const crypto = require("node:crypto");
const { spawnSync, execFileSync } = require("node:child_process");

const ROOT = path.join(__dirname, "..", "..");
const sha = (/** @type {Buffer|string} */ b) => crypto.createHash("sha256").update(b).digest("hex");

/** [repo nav.js sha256, customer-bundle nav.js sha256, where the pair comes from] */
const PINS = [
  ["a845a62e0b65b9957e5bdcfba15b8303a39072ab9e372c1dc0254c347e6fd3f0", "9a810b1219e9a576858f5810a346395d7559f8098a6011c97799fca9ecb68f1b",
    "main 25a45bb9 nav.js; customer = nav.js at ff135a9c (last nav.js before the devHook)"],
  ["2cc756dbfd3d60d4d63833266a9fc64a869214710a0e48f9dabcfe195b1b1d5e", "d56c349b8bd51d0f47c835fea2f55556eb138002eea39a85f64cfad265a75337",
    "integ-train-seo2-1231 nav.js: 22 blog pages added to VISIBILITY (owner-approved 31 Dec, PARKED 246 P1); customer = the same file without the devHook"],
];
const PRE_DEV_COMMIT = "ff135a9c";

let built = null;
function build() {
  if (built) return built;
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "lq-cust-pin-"));
  const out = path.join(d, "site");
  const r = spawnSync(process.execPath, [path.join(ROOT, "tools", "build-site.mjs"), "--customer", "--out", out], { cwd: ROOT, encoding: "utf8" });
  built = { r, d, out };
  return built;
}
test.after(() => { if (built) fs.rmSync(built.d, { recursive: true, force: true }); });

test("K3P customer nav.js has the pinned sha256 for the pinned repo nav.js (no git ref needed; unpinned nav.js fails)", () => {
  const { r, out } = build();
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const repoSha = sha(fs.readFileSync(path.join(ROOT, "nav.js")));
  const custSha = sha(fs.readFileSync(path.join(out, "nav.js")));
  const pin = PINS.find(p => p[0] === repoSha);
  assert.ok(pin, "repo nav.js sha256 " + repoSha + " matches no K3 pin: nav.js changed since the last pin, so the customer bytes are not" +
    " proven against a fixed reference. Add [repo sha, customer sha " + custSha + "] in a new relock folder after checking the customer" +
    " nav.js diff against the last pinned one shows only the intended change.");
  assert.equal(custSha, pin[1], "customer nav.js sha256 vs pin (" + pin[2] + ")");
});

test("K3H the first pin's customer sha256 is nav.js at the last commit before the devHook (when history is present)", (t) => {
  let pre = null;
  try { pre = execFileSync("git", ["show", PRE_DEV_COMMIT + ":nav.js"], { cwd: ROOT, stdio: ["ignore", "pipe", "ignore"], maxBuffer: 16 << 20 }); }
  catch { /* shallow checkout */ }
  if (pre === null) { t.diagnostic("no " + PRE_DEV_COMMIT + " in this checkout (shallow CI): the pinned hex stands for it"); return; }
  assert.equal(sha(pre), PINS[0][1]);
  assert.doesNotMatch(pre.toString("utf8"), /devHook|dev-updates|lq-dev/, "the pre-dev nav.js has no dev hook");
});
