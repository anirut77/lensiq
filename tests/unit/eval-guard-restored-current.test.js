// tests/unit/eval-guard-restored-current.test.js — pin-6 (Fable review of pin-5 d481746d: "stricter or equal" FAILED).
// pin-5 let `repo --field` excuse a ledger line whose field path differs on disk when <phase>/restored-*/<same name> holds the
// ledger hash, whatever now sits at the field path. That excused three things pin-4 reported:
//   (1) one ledger line OLD; the field path holds never-locked bytes; restored-x/ holds OLD;
//   (2) ledger lines OLD then NOW; the field path holds bytes of no ledger line; restored-1/ OLD, restored-2/ NOW;
//   (3) ledger lines OLD then NOW; the field path rolled back to OLD; restored-2/ holds NOW.
// pin-6 rule (tools/eval-guard.mjs, checkLedger disk check): the restored copy excuses the line only when ALSO the bytes NOW at
// the field path equal a hash recorded for that same path on a LATER line of the same lock file (evals-locks/<phase>.sha256):
// the path was legitimately re-locked after the line, and the line's own bytes are kept in restored-*/.
// The 17 pin-5 cases (eval-guard-restored.test.js) keep passing. Fixtures: a throw-away repo + evals root per test.
// This file is itself locked: evals-locks/eval-guard.sha256 (pin-6).
const { test, before } = require("node:test");
const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const { pathToFileURL } = require("node:url");

const REPO = join(__dirname, "..", "..");
const GUARD = join(REPO, "tools", "eval-guard.mjs");
let G;
before(async () => { G = await import(pathToFileURL(GUARD).href); });

const sha = b => createHash("sha256").update(b).digest("hex");
const OLD = "export const v = 1;\n", NOW = "export const v = 2;\n", NEVER = "export const v = 9;\n", V3 = "export const v = 3;\n";
const stamp = n => `# locked 2026-11-23T15:${String(10 + n).padStart(2, "0")}:00Z (tools/eval-guard.mjs lock, 1 file)\n`; // after LEDGER_FROM

/**
 * Phase p1, field-only lines (no repo copy). `blocks` = [[path, bytes], ...] in lock order; the same lines go to the field
 * locked.sha256. `field` = files under the evals root.
 * @param {[string, string][]} blocks @param {Record<string, string>} field
 */
function sb(blocks, field) {
  const base = realpathSync(mkdtempSync(join(tmpdir(), "lq-evalguard-restored-cur-")));
  const repo = join(base, "repo"), root = join(base, "evals");
  const put = (dir, files) => { for (const [p, c] of Object.entries(files)) { mkdirSync(join(dir, p, ".."), { recursive: true }); writeFileSync(join(dir, p), c); } };
  mkdirSync(join(repo, "evals-locks"), { recursive: true });
  const text = blocks.map(([p, b], i) => stamp(i) + `${sha(b)}  ${p}\n`).join("");
  put(join(repo, "evals-locks"), { "p1.sha256": text });
  put(root, { "p1/locked.sha256": text, ...field });
  return { repo, root, done: () => rmSync(base, { recursive: true, force: true }) };
}
const problems = s => G.checkRepoLocks({ repo: s.repo, root: s.root, field: true }).problems;
/** lines (1-based in the lock file: block i's hash line is 2i+2) reported as "differs on disk" */
const differing = s => problems(s).filter(p => /differs on disk/.test(p)).map(p => Number(p.match(/line (\d+):/)[1]));

test("control: OLD then NOW, field NOW, OLD in restored-1/ -> clean (the path was re-locked later to what is on disk)", () => {
  const s = sb([["x.mjs", OLD], ["x.mjs", NOW]], { "p1/x.mjs": NOW, "p1/restored-1/x.mjs": OLD });
  try { assert.deepEqual(problems(s), []); } finally { s.done(); }
});

test("Fable (1): one ledger line OLD, never-locked bytes at the field path, OLD in restored-x/ -> reported", () => {
  const s = sb([["x.mjs", OLD]], { "p1/x.mjs": NEVER, "p1/restored-x/x.mjs": OLD });
  try { assert.deepEqual(differing(s), [2], problems(s).join("\n")); } finally { s.done(); }
});

test("Fable (2): OLD then NOW, field bytes in no ledger line, OLD and NOW in restored-1/ and restored-2/ -> both reported", () => {
  const s = sb([["x.mjs", OLD], ["x.mjs", NOW]], { "p1/x.mjs": NEVER, "p1/restored-1/x.mjs": OLD, "p1/restored-2/x.mjs": NOW });
  try { assert.deepEqual(differing(s), [2, 4], problems(s).join("\n")); } finally { s.done(); }
});

test("Fable (3): OLD then NOW, field rolled back to OLD, NOW in restored-2/ -> the NOW line is reported", () => {
  const s = sb([["x.mjs", OLD], ["x.mjs", NOW]], { "p1/x.mjs": OLD, "p1/restored-1/x.mjs": OLD, "p1/restored-2/x.mjs": NOW });
  try { assert.deepEqual(differing(s), [4], problems(s).join("\n")); } finally { s.done(); }
});

test("the later line must name the SAME path: OLD x.mjs then NOW y.mjs, field x.mjs = NOW, OLD restored -> reported", () => {
  const s = sb([["x.mjs", OLD], ["y.mjs", NOW]], { "p1/x.mjs": NOW, "p1/y.mjs": NOW, "p1/restored-1/x.mjs": OLD });
  try { assert.deepEqual(differing(s), [2], problems(s).join("\n")); } finally { s.done(); }
});

test("the later line must be in the same lock file: a NOW line for x.mjs only in another phase's lock file -> reported", () => {
  const s = sb([["x.mjs", OLD]], { "p1/x.mjs": NOW, "p1/restored-1/x.mjs": OLD });
  try {
    writeFileSync(join(s.repo, "evals-locks", "p2.sha256"), stamp(5) + `${sha(NOW)}  x.mjs\n`);
    mkdirSync(join(s.root, "p2"), { recursive: true });
    writeFileSync(join(s.root, "p2", "x.mjs"), NOW);
    writeFileSync(join(s.root, "p2", "locked.sha256"), stamp(5) + `${sha(NOW)}  x.mjs\n`);
    assert.deepEqual(differing(s), [2], problems(s).join("\n"));
  } finally { s.done(); }
});

test("a field-path hash recorded only on an EARLIER line does not count (V3, OLD, NOW; field V3; OLD, NOW restored)", () => {
  const s = sb([["x.mjs", V3], ["x.mjs", OLD], ["x.mjs", NOW]],
    { "p1/x.mjs": V3, "p1/restored-1/x.mjs": OLD, "p1/restored-2/x.mjs": NOW });
  try { assert.deepEqual(differing(s), [4, 6], problems(s).join("\n")); } finally { s.done(); }
});

test("a later re-lock back to earlier bytes counts (OLD, NOW, OLD; field OLD; NOW restored) -> clean", () => {
  const s = sb([["x.mjs", OLD], ["x.mjs", NOW], ["x.mjs", OLD]], { "p1/x.mjs": OLD, "p1/restored-2/x.mjs": NOW });
  try { assert.deepEqual(problems(s), []); } finally { s.done(); }
});

test("a later line alone never excuses: OLD then NOW, field NOW, no restored copy -> reported", () => {
  const s = sb([["x.mjs", OLD], ["x.mjs", NOW]], { "p1/x.mjs": NOW });
  try { assert.deepEqual(differing(s), [2], problems(s).join("\n")); } finally { s.done(); }
});

test("sub-folder path: v2/x.mjs OLD then NOW, field v2/x.mjs NOW, OLD in restored-1/x.mjs -> clean", () => {
  const s = sb([["v2/x.mjs", OLD], ["v2/x.mjs", NOW]], { "p1/v2/x.mjs": NOW, "p1/restored-1/x.mjs": OLD });
  try { assert.deepEqual(problems(s), []); } finally { s.done(); }
});
