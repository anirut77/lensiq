// tests/unit/pii-merge-range.test.js — parked item 41: `tools/pii-scan.mjs --range` reads `git log -p`, which prints no diff
// for a merge commit, so lines that only the merge itself brings in (a conflict resolved by typing new text, an "evil merge"
// that edits files while merging) were never scanned. Locked (evals-locks/pii-merge-1207.sha256) BEFORE the fix and shown
// failing on main 0d090aca. Every sample is built at run time so this file holds none.
//   M1 a conflict resolved with a line holding a phone number: the merge is in the range, so the phone is found
//   M2 a merge without conflict that also adds a new file with a phone (git merge --no-commit, edit, commit): found
//   M3 no double report: a clean merge adds nothing of its own, so a phone added by the merged branch's commit is reported
//      once (by that commit), not a second time for the merge
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const { mkdtempSync, rmSync, writeFileSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");

const SCAN = join(__dirname, "..", "..", "tools", "pii-scan.mjs");
const J = (...parts) => parts.join("");
const PHONE = J("08", "1-", "555-", "0123");
const GIT_ENV = { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_SYSTEM: "/dev/null" };
const gitRun = (dir, ...args) => spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.invalid", "-c", "commit.gpgsign=false", ...args],
  { cwd: dir, encoding: "utf8", env: GIT_ENV });
const git = (dir, ...args) => {
  const r = gitRun(dir, ...args);
  assert.equal(r.status, 0, `git ${args.join(" ")}: ${r.stderr}`);
  return r.stdout.trim();
};
const scan = (dir, ...args) => spawnSync(process.execPath, [SCAN, "--repo", dir, ...args], { encoding: "utf8", env: GIT_ENV });
const commitAll = (dir, msg) => { git(dir, "add", "-A", "-f"); git(dir, "commit", "-q", "-m", msg); return git(dir, "rev-parse", "HEAD"); };
/** main: notes.txt "one" -> branch side changes it to "two", main changes it to "three" */
function forked() {
  const dir = mkdtempSync(join(tmpdir(), "pii-merge-"));
  git(dir, "init", "-q", "-b", "main");
  writeFileSync(join(dir, "notes.txt"), "one\n");
  const base = commitAll(dir, "base");
  git(dir, "checkout", "-q", "-b", "side");
  writeFileSync(join(dir, "notes.txt"), "two\n");
  commitAll(dir, "side");
  git(dir, "checkout", "-q", "main");
  return { dir, base };
}

test("M1 a phone typed while resolving a merge conflict is found by --range", () => {
  const { dir } = forked();
  try {
    writeFileSync(join(dir, "notes.txt"), "three\n");
    const before = commitAll(dir, "main");
    assert.notEqual(gitRun(dir, "merge", "-q", "--no-edit", "side").status, 0, "the merge must conflict");
    writeFileSync(join(dir, "notes.txt"), J("call ", PHONE, "\n"));
    commitAll(dir, "merge side");
    assert.equal(git(dir, "rev-list", "--parents", "-n", "1", "HEAD").split(" ").length, 3, "HEAD is a merge commit");
    const r = scan(dir, "--range", `${before}..HEAD`);
    assert.equal(r.status, 1, "the merge's own line must be scanned: " + r.stdout + r.stderr);
    assert.match(r.stdout + r.stderr, /phone\s+notes\.txt/);
    assert.ok(!(r.stdout + r.stderr).includes(PHONE), "the value is never printed");
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("M2 a file added inside a clean merge (merge --no-commit, edit, commit) is found by --range", () => {
  const { dir } = forked();
  try {
    writeFileSync(join(dir, "other.txt"), "main only\n");
    const before = commitAll(dir, "main");
    git(dir, "merge", "-q", "--no-commit", "--no-ff", "side");
    writeFileSync(join(dir, "contact.md"), J("tel ", PHONE, "\n"));
    commitAll(dir, "merge side");
    assert.equal(git(dir, "rev-list", "--parents", "-n", "1", "HEAD").split(" ").length, 3, "HEAD is a merge commit");
    const r = scan(dir, "--range", `${before}..HEAD`);
    assert.equal(r.status, 1, "the file the merge added must be scanned: " + r.stdout + r.stderr);
    assert.match(r.stdout + r.stderr, /phone\s+contact\.md/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("M3 a clean merge does not report the merged branch's line a second time", () => {
  const dir = mkdtempSync(join(tmpdir(), "pii-merge-"));
  try {
    git(dir, "init", "-q", "-b", "main");
    writeFileSync(join(dir, "README.md"), "clean\n");
    commitAll(dir, "base");
    git(dir, "checkout", "-q", "-b", "side");
    writeFileSync(join(dir, "side.md"), J("tel ", PHONE, "\n")); // scanned (and allowed or not) on the side branch's own push
    commitAll(dir, "side");
    git(dir, "checkout", "-q", "main");
    writeFileSync(join(dir, "main.md"), "main\n");
    const before = commitAll(dir, "main");
    git(dir, "merge", "-q", "--no-edit", "--no-ff", "side");
    // before..HEAD = the side commit + the clean merge: the side commit's phone is reported once (by that commit); the
    // merge wrote nothing of its own, so it adds no second report
    const r = scan(dir, "--range", `${before}..HEAD`);
    assert.equal(r.status, 1, r.stdout + r.stderr);
    const hits = (r.stdout + r.stderr).split("\n").filter(l => /phone/.test(l));
    assert.equal(hits.length, 1, "reported once, not again for the merge: " + hits.join(" | "));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
