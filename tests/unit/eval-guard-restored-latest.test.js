// tests/unit/eval-guard-restored-latest.test.js — pin-7 (Fable re-review of pin-6 3bf8d155: two cases still excused that pin-4 reports).
//   H1 a marked "# repo file" line (repo path = the field path, "field:" naming another field file, e.g. examlab-90 line 39
//      tests/e2e/exam-widths.e2e.mjs -> relock-223/) counted as a later lock of the field path: overwrite the field copy with
//      the repo bytes, put the old bytes in restored-*/ -> pin-6 clean, pin-4 reports.
//   H2 a rollback hidden by a recurring hash: OLD, NEW, OLD, NEW; disk OLD; NEW restored -> pin-6 excused line 4 (a later OLD
//      line exists), pin-4 reports it (once per path and hash, at line 4).
// pin-7 rule (tools/eval-guard.mjs, checkLedger disk check): the restored copy excuses a differing line only when the bytes on
// disk equal the hash of the LATEST UNMARKED (not "# repo file") line for that path in the same lock file, and that line is
// later than the line being excused. pin-5 / pin-6 tests keep passing. Fixtures: a throw-away repo + evals root per test.
// This file is itself locked: evals-locks/eval-guard.sha256 (pin-7).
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
const OLD = "export const v = 1;\n", NEW = "export const v = 2;\n", REL = "export const v = 7;\n";
const stamp = n => `# locked 2026-11-23T16:${String(10 + n).padStart(2, "0")}:00Z (tools/eval-guard.mjs lock, 1 file)\n`; // after LEDGER_FROM

/** @param {string} lockText repo lock file p1.sha256 @param {string} fieldText field locked.sha256 @param {Record<string,string>} field @param {Record<string,string>} [repoFiles] */
function sb(lockText, fieldText, field, repoFiles = {}) {
  const base = realpathSync(mkdtempSync(join(tmpdir(), "lq-evalguard-restored-latest-")));
  const repo = join(base, "repo"), root = join(base, "evals");
  const put = (dir, files) => { for (const [p, c] of Object.entries(files)) { mkdirSync(join(dir, p, ".."), { recursive: true }); writeFileSync(join(dir, p), c); } };
  mkdirSync(join(repo, "evals-locks"), { recursive: true });
  put(repo, repoFiles);
  put(join(repo, "evals-locks"), { "p1.sha256": lockText });
  put(root, { "p1/locked.sha256": fieldText, ...field });
  return { repo, root, done: () => rmSync(base, { recursive: true, force: true }) };
}
const problems = s => G.checkRepoLocks({ repo: s.repo, root: s.root, field: true }).problems;
const differing = s => problems(s).filter(p => /differs on disk/.test(p)).map(p => Number(p.match(/line (\d+):/)[1]));
const blocks = list => list.map(([p, b], i) => stamp(i) + `${sha(b)}  ${p}\n`).join("");

test("H2: OLD, NEW, OLD, NEW; disk OLD; NEW (and OLD) restored -> NEW reported at line 4 (rollback is not hidden by a recurring hash)", () => {
  // the disk check runs once per (phase, path, hash), as in pin-4: NEW (lines 4 and 8) is reported once, at its first line
  const t = blocks([["x.mjs", OLD], ["x.mjs", NEW], ["x.mjs", OLD], ["x.mjs", NEW]]);
  const s = sb(t, t, { "p1/x.mjs": OLD, "p1/restored-1/x.mjs": NEW, "p1/restored-2/x.mjs": OLD });
  try {
    assert.deepEqual(differing(s), [4], problems(s).join("\n"));
    assert.match(problems(s)[0], new RegExp(`differs on disk \\(sha256 ${sha(OLD)}, ledger ${sha(NEW)}\\)`));
  } finally { s.done(); }
});

test("control: OLD, NEW, OLD, NEW; disk NEW; OLD restored -> clean", () => {
  const t = blocks([["x.mjs", OLD], ["x.mjs", NEW], ["x.mjs", OLD], ["x.mjs", NEW]]);
  const s = sb(t, t, { "p1/x.mjs": NEW, "p1/restored-1/x.mjs": OLD });
  try { assert.deepEqual(problems(s), []); } finally { s.done(); }
});

/**
 * examlab-90 shape: an unmarked field line at a repo-looking path (tests/e2e/x.mjs, OLD), later a re-lock into relock-1/ whose
 * "# repo file" line names the same path tests/e2e/x.mjs with "field: .../relock-1/x.mjs" (REL). The repo file holds REL.
 */
function examlab(fieldAt, extraField = {}, laterUnmarked = false) {
  const ref = "~/LENSIQ-field/evals/p1/relock-1/x.mjs";
  const lock = stamp(0) + `${sha(OLD)}  tests/e2e/x.mjs\n` +
    stamp(1) + `${sha(REL)}  relock-1/x.mjs\n${sha(REL)}  tests/e2e/x.mjs  # repo file (same commit as lock; field: ${ref})\n` +
    (laterUnmarked ? stamp(2) + `${sha(REL)}  tests/e2e/x.mjs\n` : "");
  const fieldRec = stamp(0) + `${sha(OLD)}  tests/e2e/x.mjs\n` + stamp(1) + `${sha(REL)}  relock-1/x.mjs\n` +
    (laterUnmarked ? stamp(2) + `${sha(REL)}  tests/e2e/x.mjs\n` : "");
  return sb(lock, fieldRec, { "p1/tests/e2e/x.mjs": fieldAt, "p1/relock-1/x.mjs": REL, ...extraField }, { "tests/e2e/x.mjs": REL });
}

test("examlab shape, untouched field: no problem (baseline of the fixture)", () => {
  const s = examlab(OLD);
  try { assert.deepEqual(problems(s), []); } finally { s.done(); }
});

test("H1: field copy overwritten with the repo bytes, old bytes in restored-zz/ -> reported (a later '# repo file' line is no lock of the field path)", () => {
  const s = examlab(REL, { "p1/restored-zz/x.mjs": OLD });
  try { assert.deepEqual(differing(s), [2], problems(s).join("\n")); } finally { s.done(); }
});

test("H1 control: a later UNMARKED line for the field path with the disk bytes (a real field re-lock) + restored old bytes -> clean", () => {
  const s = examlab(REL, { "p1/restored-zz/x.mjs": OLD }, true);
  try { assert.deepEqual(problems(s), []); } finally { s.done(); }
});

test("the latest unmarked line must be LATER than the excused line and equal the disk bytes (NEW then OLD; disk NEW; OLD restored) -> line 4 reported", () => {
  const t = blocks([["x.mjs", NEW], ["x.mjs", OLD]]);
  const s = sb(t, t, { "p1/x.mjs": NEW, "p1/restored-1/x.mjs": OLD });
  try { assert.deepEqual(differing(s), [4], problems(s).join("\n")); } finally { s.done(); }
});
