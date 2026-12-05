// tests/unit/eval-locks-diff-check.test.js — CI rule for evals-locks/*.sha256 against the merge base with main (Fable ruling on
// pin-7: residuals F1-F4 need only ADDED lock lines, and old pre-pin-4 tools in other worktrees can still write them; the
// guard cannot see who wrote a line, so CI checks the diff). tools/eval-locks-diff-check.mjs fails when:
//   (1) an existing evals-locks/*.sha256 line is edited or removed, or a lock file is deleted (append-only);
//   (2) an added unmarked hash line names a path whose previous latest unmarked hash in that lock file differs (N1 in CI:
//       covers stale-branch tools and eval-locks-import, which never ran the no-overwrite check);
//   (3) an added hash line carries "field:" without the exact "# repo file" marker;
//   (4) an added "# repo file" line whose "field:" names its own path (same phase, same path) with a hash that is not the
//       latest unmarked hash of that path.
// Pure function diffProblems(base, head) on Map(name -> text), plus the CLI on real git refs (a throw-away repo).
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
const A = H("a"), B = H("b"), C = H("c");
const S1 = "# locked 2026-12-01T00:00:00Z (tools/eval-guard.mjs lock, 1 file)\n";
const S2 = "# locked 2026-12-02T00:00:00Z (tools/eval-guard.mjs lock, 1 file)\n";
const m = o => new Map(Object.entries(o));
const run = (base, head) => T.diffProblems(m(base), m(head));
const BASE = S1 + `${A}  x.mjs\n${A}  tools/x.mjs  # repo file (same commit as lock; field: ~/LENSIQ-field/evals/p1/x.mjs)\n`;

test("clean: nothing changed; pure appends of new paths, a same-hash re-lock, a new lock file", () => {
  assert.deepEqual(run({ "p1.sha256": BASE }, { "p1.sha256": BASE }), []);
  assert.deepEqual(run({ "p1.sha256": BASE }, { "p1.sha256": BASE + S2 + `${B}  relock1/x.mjs\n` +
    `${B}  tools/x.mjs  # repo file (same commit as lock; field: ~/LENSIQ-field/evals/p1/relock1/x.mjs)\n` }), []);
  assert.deepEqual(run({ "p1.sha256": BASE }, { "p1.sha256": BASE + S2 + `${A}  x.mjs\n` }), []);
  assert.deepEqual(run({}, { "p2.sha256": S1 + `${A}  y.json\n# field only y.json (lock: no repo file uses it)\n` }), []);
  assert.deepEqual(run({ "p1.sha256": BASE }, { "p1.sha256": BASE + "# a comment\n# retired tools/x.mjs reason: gone\n" }), []);
});

test("clean: a base file without a final newline, appended by lock (which adds the newline first)", () => {
  const base = BASE.slice(0, -1);
  assert.deepEqual(run({ "p1.sha256": base }, { "p1.sha256": base + "\n" + S2 + `${B}  relock1/x.mjs\n` }), []);
});

test("clean: another lock file gets the re-lock repo line (marked, other phase's field path)", () => {
  const other = S1 + `${A}  tools/x.mjs  # repo file\n`;
  assert.deepEqual(run({ "p1.sha256": BASE, "p9.sha256": other }, { "p1.sha256": BASE, "p9.sha256": other +
    `${B}  tools/x.mjs  # repo file (re-locked in evals-locks/p1.sha256 at 2026-12-02T00:00:00Z, replaces ${A} of line 2; field: ~/LENSIQ-field/evals/p1/relock1/x.mjs)\n` }), []);
});

test("(1) an existing line edited, removed, or reordered; a lock file deleted", () => {
  const edited = BASE.replace(`${A}  x.mjs`, `${B}  x.mjs`);
  assert.match(run({ "p1.sha256": BASE }, { "p1.sha256": edited }).join("\n"), /p1\.sha256 line 2: .*(edited|removed)/);
  const removed = S1 + `${A}  tools/x.mjs  # repo file (same commit as lock; field: ~/LENSIQ-field/evals/p1/x.mjs)\n`;
  assert.ok(run({ "p1.sha256": BASE }, { "p1.sha256": removed }).length > 0);
  assert.ok(run({ "p1.sha256": BASE }, { "p1.sha256": S1 }).length > 0, "truncated");
  assert.match(run({ "p1.sha256": BASE }, {}).join("\n"), /p1\.sha256.*deleted/);
  const comment = BASE.replace("# locked", "#  locked");
  assert.ok(run({ "p1.sha256": BASE }, { "p1.sha256": comment }).length > 0, "a comment line is a line too");
  assert.ok(run({ "p1.sha256": BASE }, { "p1.sha256": "\n" + BASE }).length > 0, "inserted at the top");
});

test("(2) an added unmarked line re-locks a path in place (previous latest unmarked hash differs)", () => {
  const p = run({ "p1.sha256": BASE }, { "p1.sha256": BASE + S2 + `${B}  x.mjs\n` });
  assert.equal(p.length, 1, p.join("\n"));
  assert.match(p[0], /p1\.sha256 line 5: x\.mjs .*changed in place/);
  // repo-looking mirrored field path (F2 shape): same rule
  const base = S1 + `${A}  tests/e2e/x.mjs\n`;
  assert.equal(run({ "p1.sha256": base }, { "p1.sha256": base + `${B}  tests/e2e/x.mjs\n` }).length, 1);
  // two added lines in one diff: the second re-locks the first in place
  assert.equal(run({}, { "p3.sha256": S1 + `${A}  z.mjs\n` + S2 + `${B}  z.mjs\n` }).length, 1);
  // legacy shape (F3): previous unmarked lines count whatever their stamp; a later marked line does not reset it
  const leg = "# locked 2026-11-10T00:00:00Z\n" + `${A}  x.test.js\n${B}  tests/unit/x.test.js  # repo file\n`;
  assert.equal(run({ "p1.sha256": leg }, { "p1.sha256": leg + `${B}  x.test.js\n` }).length, 1);
  // "./x.mjs" is the same path as "x.mjs"
  assert.equal(run({ "p1.sha256": BASE }, { "p1.sha256": BASE + `${C}  ./x.mjs\n` }).length, 1);
});

test("(3) an added field: line without the exact marker (F1 spellings)", () => {
  for (const tail of ["# Repo file (field: ~/LENSIQ-field/evals/p1/relock1/x.mjs)", "# repo-file (field: ~/LENSIQ-field/evals/p1/relock1/x.mjs)",
    "# repo  file (field: ~/LENSIQ-field/evals/p1/relock1/x.mjs)", "// repo file (field: ~/LENSIQ-field/evals/p1/relock1/x.mjs)",
    "(field: ~/LENSIQ-field/evals/p1/relock1/x.mjs)", "# field: ~/LENSIQ-field/evals/p1/relock1/x.mjs",
    "# late entry; field: ~/LENSIQ-field/evals/p1/relock1/x.mjs"]) {
    const p = run({ "p1.sha256": BASE }, { "p1.sha256": BASE + `${B}  tools/x.mjs  ${tail}\n` });
    assert.ok(p.some(x => /line 4: .*"# repo file"/.test(x)), `${tail}\n${p.join("\n")}`);
  }
});

test("(4) an added marked line naming its own path as field copy with a hash that is not the path's latest unmarked one (F4)", () => {
  const base = S1 + `${A}  tests/e2e/x.mjs\n`;
  const p = run({ "p1.sha256": base }, { "p1.sha256": base + `${B}  tests/e2e/x.mjs  # repo file (field: ~/LENSIQ-field/evals/p1/tests/e2e/x.mjs)\n` });
  assert.equal(p.length, 1, p.join("\n"));
  assert.match(p[0], /line 3: .*own path/);
  // nested phase p1__v2 written as p1/v2: own path too
  const nb = S1 + `${A}  y.mjs\n`;
  assert.equal(run({ "p1__v2.sha256": nb }, { "p1__v2.sha256": nb + `${B}  y.mjs  # repo file (field: ~/LENSIQ-field/evals/p1/v2/y.mjs)\n` }).length, 1);
  // same hash as the latest unmarked line: fine (the field copy really holds those bytes)
  assert.deepEqual(run({ "p1.sha256": base }, { "p1.sha256": base + `${A}  tests/e2e/x.mjs  # repo file (field: ~/LENSIQ-field/evals/p1/tests/e2e/x.mjs)\n` }), []);
  // a field: naming another path or another phase is not a self-reference
  assert.deepEqual(run({ "p1.sha256": base }, { "p1.sha256": base + `${B}  tests/e2e/x.mjs  # repo file (field: ~/LENSIQ-field/evals/p2/tests/e2e/x.mjs)\n` }), []);
});

/** throw-away git repo: commit base files, then head files @param {Record<string,string>} base @param {Record<string,string>} head */
function gitRepo(base, head) {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "lq-locks-diff-")));
  const git = (...a) => execFileSync("git", a, { cwd: dir, stdio: ["ignore", "pipe", "pipe"] }).toString().trim();
  git("init", "-q"); git("config", "user.email", "t@example.invalid"); git("config", "user.name", "t"); git("config", "commit.gpgsign", "false");
  mkdirSync(join(dir, "evals-locks"));
  const write = files => { rmSync(join(dir, "evals-locks"), { recursive: true, force: true }); mkdirSync(join(dir, "evals-locks"));
    for (const [n, t] of Object.entries(files)) writeFileSync(join(dir, "evals-locks", n), t); writeFileSync(join(dir, "README"), String(Math.random())); };
  write(base); git("add", "-A"); git("commit", "-q", "-m", "base");
  const b = git("rev-parse", "HEAD");
  write(head); git("add", "-A"); git("commit", "-q", "-m", "head");
  return { dir, base: b, done: () => rmSync(dir, { recursive: true, force: true }) };
}
const cli = (r, ...a) => spawnSync(process.execPath, [TOOL, "--repo", r.dir, ...a], { encoding: "utf8" });

test("CLI: exit 0 on a clean append, exit 1 with the problems on an edit; --base is required", () => {
  const ok = gitRepo({ "p1.sha256": BASE }, { "p1.sha256": BASE + S2 + `${B}  relock1/x.mjs\n` });
  try { const r = cli(ok, "--base", ok.base); assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /OK/); } finally { ok.done(); }
  const bad = gitRepo({ "p1.sha256": BASE }, { "p1.sha256": BASE.replace(A, B) });
  try { const r = cli(bad, "--base", bad.base); assert.equal(r.status, 1); assert.match(r.stderr, /p1\.sha256 line 2/); } finally { bad.done(); }
  const none = gitRepo({ "p1.sha256": BASE }, { "p1.sha256": BASE });
  try { assert.equal(cli(none).status, 1); assert.equal(cli(none, "--base", "nope-not-a-ref").status, 1); } finally { none.done(); }
});

test("(2) history imported by a re-applied branch: blocks whose '# locked' header is itself added and stamped before the relockN/ rule (2026-11-20) are not re-judged", () => {
  // fortune-print shape: print-report.sha256 is new on the branch and carries the 2026-11-16/17 in-place re-locks
  const hist = "# locked 2026-11-16T17:11:04Z (tools/eval-guard.mjs lock, 1 file)\n" + `${A}  kit.mjs\n` +
    "# locked 2026-11-16T23:19:54Z (tools/eval-guard.mjs lock, 1 file)\n" + `${B}  kit.mjs\n`;
  assert.deepEqual(run({}, { "pr.sha256": hist }), []);
  // the same shape stamped after the rule is judged
  assert.equal(run({}, { "pr.sha256": hist.replace("2026-11-16T23:19:54Z", "2026-11-20T00:00:00Z") }).length, 1);
  // a line added under an OLD header that is already in the base is judged (no new header, no history excuse)
  const base = "# locked 2026-11-16T17:11:04Z (tools/eval-guard.mjs lock, 1 file)\n" + `${A}  kit.mjs\n`;
  assert.equal(run({ "pr.sha256": base }, { "pr.sha256": base + `${B}  kit.mjs\n` }).length, 1);
  // an added line before any header is judged
  assert.equal(run({}, { "pr.sha256": `${A}  kit.mjs\n${B}  kit.mjs\n` }).length, 1);
  // rules (3) and (4) apply whatever the stamp
  assert.equal(run({}, { "pr.sha256": "# locked 2026-11-16T17:11:04Z\n" + `${A}  tools/k.mjs  # Repo file (field: ~/LENSIQ-field/evals/pr/kit.mjs)\n` }).length, 1);
});
