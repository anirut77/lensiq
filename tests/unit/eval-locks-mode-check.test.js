// tests/unit/eval-locks-mode-check.test.js — tools/eval-locks-mode-check.mjs fails when any entry under evals-locks/ is
// not a regular file of git mode 100644 (symlink 120000, executable 100755, submodule 160000, ...). Temp git repos only.
const test = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync, spawnSync } = require("node:child_process");
const { mkdtempSync, rmSync, writeFileSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");

const TOOL = join(__dirname, "..", "..", "tools", "eval-locks-mode-check.mjs");
const git = (cwd, ...a) => execFileSync("git", a, { cwd, encoding: "utf8", env: { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_SYSTEM: "/dev/null" } });

/** repo whose HEAD commit holds `entries` [{mode, path, content, type}] (written with update-index: no filesystem symlinks needed) */
function makeRepo(entries) {
  const dir = mkdtempSync(join(tmpdir(), "lockmode-"));
  git(dir, "init", "-q");
  git(dir, "config", "user.email", "t@example.invalid");
  git(dir, "config", "user.name", "t");
  writeFileSync(join(dir, "README"), "x\n");
  git(dir, "add", "README");
  for (const e of entries) {
    if (e.sha) git(dir, "update-index", "--add", "--cacheinfo", `${e.mode},${e.sha},${e.path}`);
    else {
      const f = join(dir, ".blob");
      writeFileSync(f, e.content ?? "abc  x\n");
      const sha = git(dir, "hash-object", "-w", f).trim();
      git(dir, "update-index", "--add", "--cacheinfo", `${e.mode},${sha},${e.path}`);
    }
  }
  git(dir, "commit", "-q", "-m", "c");
  return dir;
}
const run = (dir, ...args) => spawnSync(process.execPath, [TOOL, "--repo", dir, ...args], { encoding: "utf8" });
const cleanup = d => rmSync(d, { recursive: true, force: true });

test("normal 100644 lock files pass", () => {
  const d = makeRepo([{ mode: "100644", path: "evals-locks/a.sha256" }, { mode: "100644", path: "evals-locks/b.sha256" }]);
  try { const r = run(d); assert.equal(r.status, 0, r.stderr + r.stdout); } finally { cleanup(d); }
});

test("no evals-locks entries at all passes (empty)", () => {
  const d = makeRepo([]);
  try { const r = run(d); assert.equal(r.status, 0, r.stderr + r.stdout); } finally { cleanup(d); }
});

test("a symlink (120000) lock file fails", () => {
  const d = makeRepo([{ mode: "120000", path: "evals-locks/evil.sha256", content: "../elsewhere" }]);
  try {
    const r = run(d);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /evals-locks\/evil\.sha256/);
    assert.match(r.stderr, /120000/);
  } finally { cleanup(d); }
});

test("an executable (100755) lock file fails", () => {
  const d = makeRepo([{ mode: "100755", path: "evals-locks/x.sha256" }]);
  try { const r = run(d); assert.equal(r.status, 1); assert.match(r.stderr, /100755/); } finally { cleanup(d); }
});

test("a submodule (160000) entry fails", () => {
  const d = makeRepo([{ mode: "160000", path: "evals-locks/sub", sha: "1c2d7355eb6b9afd0e78811fb36a671a05a29d24" }]);
  try { const r = run(d); assert.equal(r.status, 1); assert.match(r.stderr, /160000/); } finally { cleanup(d); }
});

test("a symlink in a nested directory fails", () => {
  const d = makeRepo([{ mode: "100644", path: "evals-locks/ok.sha256" }, { mode: "120000", path: "evals-locks/sub/deep.sha256", content: "x" }]);
  try { const r = run(d); assert.equal(r.status, 1); assert.match(r.stderr, /sub\/deep\.sha256/); } finally { cleanup(d); }
});

test("evals-locks itself being a symlink fails", () => {
  const d = makeRepo([{ mode: "120000", path: "evals-locks", content: "elsewhere" }]);
  try { const r = run(d); assert.equal(r.status, 1); assert.match(r.stderr, /120000/); } finally { cleanup(d); }
});

test("a path with a newline / odd bytes is parsed with -z: bad mode still fails, good mode passes", () => {
  const odd = 'evals-locks/a\nb "q" é\t.sha256';
  const bad = makeRepo([{ mode: "120000", path: odd, content: "t" }]);
  const good = makeRepo([{ mode: "100644", path: odd }]);
  try {
    const r = run(bad);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /120000/);
    const r2 = run(good);
    assert.equal(r2.status, 0, r2.stderr + r2.stdout);
  } finally { cleanup(bad); cleanup(good); }
});

test("a newline path cannot hide a second, bad entry behind a fake good line", () => {
  // the path text imitates an ls-tree line; only the real mode counts
  const d = makeRepo([{ mode: "120000", path: "evals-locks/x\n100644 blob abc\ty.sha256", content: "t" }]);
  try { const r = run(d); assert.equal(r.status, 1); } finally { cleanup(d); }
});

test("--ref checks another commit; a bad ref fails closed", () => {
  const d = makeRepo([{ mode: "100644", path: "evals-locks/a.sha256" }]);
  try {
    assert.equal(run(d, "--ref", "HEAD").status, 0);
    const r = run(d, "--ref", "no-such-ref");
    assert.equal(r.status, 1);
    assert.match(r.stderr, /no-such-ref|ls-tree/);
  } finally { cleanup(d); }
});

test("--base also checks the base ref", () => {
  const d = makeRepo([{ mode: "120000", path: "evals-locks/e.sha256", content: "t" }]);
  try {
    git(d, "rm", "-q", "--cached", "evals-locks/e.sha256");
    git(d, "commit", "-q", "-m", "fix");
    assert.equal(run(d).status, 0);
    const r = run(d, "--base", "HEAD~1");
    assert.equal(r.status, 1);
    assert.match(r.stderr, /HEAD~1/);
  } finally { cleanup(d); }
});
