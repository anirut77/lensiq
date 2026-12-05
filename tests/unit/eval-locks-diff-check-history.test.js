// tests/unit/eval-locks-diff-check-history.test.js — pin-9 (Fable ruling on eef69aed, one blocker).
// tools/eval-locks-diff-check.mjs rule 2 (no in-place re-lock of a field path) had a history exception for added blocks whose
// "# locked" header is stamped before RELOCK_RULE_FROM. It also applied to EXISTING lock files, so appending a back-dated
// header + an in-place re-lock to a lock file of the base passed CI (and, with the field record and restored-*/, `repo --field`
// too). pin-9: the exception holds only for a lock file ABSENT from the base (re-applied branches such as fortune-print).
// Also: a "# repo file" line never resets the latest unmarked hash of a path, and lock file names with non-ASCII characters
// are read from git (ls-tree -z), not skipped.
const { test, before } = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync, spawnSync } = require("node:child_process");
const { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const { pathToFileURL } = require("node:url");

const REPO = join(__dirname, "..", "..");
const TOOL = join(REPO, "tools", "eval-locks-diff-check.mjs");
let T;
before(async () => { T = await import(pathToFileURL(TOOL).href); });

const H = c => c.repeat(64);
const A = H("a"), B = H("b");
const S1 = "# locked 2026-12-01T00:00:00Z (tools/eval-guard.mjs lock, 1 file)\n";
const S2 = "# locked 2026-12-02T00:00:00Z (tools/eval-guard.mjs lock, 1 file)\n";
const OLDHDR = "# locked 2026-11-19T00:00:00Z (tools/eval-guard.mjs lock, 1 file)\n";
const m = o => new Map(Object.entries(o));
const run = (base, head) => T.diffProblems(m(base), m(head));
const BASE = S1 + `${A}  d.dat\n`;

test("blocker: a back-dated header appended to an EXISTING lock file does not excuse an in-place re-lock", () => {
  const p = run({ "p1.sha256": BASE }, { "p1.sha256": BASE + OLDHDR + `${B}  d.dat\n` });
  assert.equal(p.length, 1, p.join("\n"));
  assert.match(p[0], /p1\.sha256 line 4: d\.dat changed in place/);
});

test("blocker, launder form: back-dated block then a current-stamp block with the same hash -> reported", () => {
  const p = run({ "p1.sha256": BASE }, { "p1.sha256": BASE + OLDHDR + `${B}  d.dat\n` + S2 + `${B}  d.dat\n` });
  assert.ok(p.some(x => /line 4: d\.dat changed in place/.test(x)), p.join("\n"));
});

test("the history exception still holds for a lock file ABSENT from the base (re-applied branch)", () => {
  assert.deepEqual(run({ "p1.sha256": BASE }, { "p1.sha256": BASE, "new.sha256": OLDHDR + `${A}  k.mjs\n` + OLDHDR + `${B}  k.mjs\n` }), []);
});

test("a '# repo file' line never resets the latest unmarked hash of a path (in the base or added)", () => {
  // added marked line, then an added unmarked in-place re-lock
  const p1 = run({ "p1.sha256": BASE }, { "p1.sha256": BASE + S2 + `${B}  d.dat  # repo file\n${B}  d.dat\n` });
  assert.equal(p1.length, 1, p1.join("\n"));
  assert.match(p1[0], /line 5: d\.dat changed in place/);
  // marked line already in the base
  const base = BASE + `${B}  d.dat  # repo file\n`;
  const p2 = run({ "p1.sha256": base }, { "p1.sha256": base + S2 + `${B}  d.dat\n` });
  assert.equal(p2.length, 1, p2.join("\n"));
});

test("CLI --head: a lock file whose name has non-ASCII characters is read, not skipped (an edit is reported)", () => {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "lq-locks-diff-utf8-")));
  try {
    const git = (...a) => execFileSync("git", a, { cwd: dir, stdio: ["ignore", "pipe", "pipe"] }).toString().trim();
    git("init", "-q"); git("config", "user.email", "t@example.invalid"); git("config", "user.name", "t"); git("config", "commit.gpgsign", "false");
    mkdirSync(join(dir, "evals-locks"));
    const f = join(dir, "evals-locks", "pé.sha256");
    writeFileSync(f, BASE); git("add", "-A"); git("commit", "-q", "-m", "base");
    const base = git("rev-parse", "HEAD");
    writeFileSync(f, BASE.replace(A, B)); git("add", "-A"); git("commit", "-q", "-m", "edit");
    const r = spawnSync(process.execPath, [TOOL, "--repo", dir, "--base", base, "--head", "HEAD"], { encoding: "utf8" });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stderr, /line 2: existing line edited or removed/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
