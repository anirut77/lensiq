// tests/unit/pii-range.test.js — parked item 6 (owner entry 93 item 3): the CI "No personal data" range step scanned the FULL
// history on the first push of a new integ-* ref (event.before = all zeros) and failed closed on old synthetic fixtures, so the
// coordinator had to push every integ-* branch twice. The base of the range is now resolved by tools/pii-range.mjs. LOCKED
// (evals-locks/pii-range-1207.sha256) BEFORE tools/pii-range.mjs exists; on main 25a45bb9 every test here fails (no module).
//   P1  push, usable before (normal push, or a force-push whose old tip still exists)  -> before..HEAD, any ref (main unchanged)
//   P2  push of refs/heads/integ-* with an all-zero before (new ref) or an old tip that is gone (force-push)
//       -> merge-base(origin/main, HEAD)..HEAD; when HEAD is on main (merge-base = HEAD) -> the tip commit, never an empty range
//   P3  every other push without a usable before (new non-integ ref, force-push of any other branch, integ-* with no merge-base,
//       look-alike refs such as refs/tags/integ-x or refs/heads/x/integ-y) -> "" = full history (fail closed, as before)
//   P4  pull_request -> base sha..HEAD, no base -> full history; workflow_dispatch -> merge-base, = HEAD -> tip, none -> full
//   P5  a base that is not a hex sha is never used (no option or range injection); a base equal to HEAD becomes the tip commit
//   P6  CLI on a real git repo: a new integ-* ref resolves to the merge-base, so a personal-data line added on the integ branch
//       is still in the scanned range, while a commit already on main is not; a new other ref prints nothing (full history)
//   P7  ci.yml pii job: the range step gets its base from tools/pii-range.mjs with event, before, PR base and ref passed by env,
//       keeps the full-history fallback, and never uses a base equal to HEAD
const { test, before } = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const { mkdtempSync, readFileSync, rmSync, writeFileSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const { pathToFileURL } = require("node:url");

const REPO = join(__dirname, "..", "..");
const TOOL = join(REPO, "tools", "pii-range.mjs");
let R;
before(async () => { R = await import(pathToFileURL(TOOL).href); });

const H = c => c.repeat(40);
const HEAD = H("a"), MB = H("b"), OLD = H("c"), PAR = H("d"), PR = H("e");
const ZERO = "0".repeat(40);
/** facts as the CLI gathers them; override per case */
const f = o => ({ event: "push", before: OLD, beforeIsCommit: true, prBase: "", ref: "refs/heads/main", head: HEAD, mergeBase: MB, headParent: PAR, ...o });
const base = o => R.resolvePiiBase(f(o)).base;

test("P1 a push with a usable before scans before..HEAD on every ref (main unchanged)", () => {
  for (const ref of ["refs/heads/main", "refs/heads/integ-1207", "refs/heads/health-1207"]) {
    assert.equal(base({ ref }), OLD, ref);
  }
  assert.equal(base({ ref: "refs/heads/integ-x", before: OLD, beforeIsCommit: true }), OLD, "force-push whose old tip exists");
});

test("P2 integ-*: new ref (zero before) or force-push with the old tip gone -> merge-base; on main -> tip commit", () => {
  for (const ref of ["refs/heads/integ-1207", "refs/heads/integ-health-a", "refs/heads/integ-x.y_z"]) {
    assert.equal(base({ ref, before: ZERO, beforeIsCommit: false }), MB, ref + " new ref");
    assert.equal(base({ ref, before: "", beforeIsCommit: false }), MB, ref + " empty before");
    assert.equal(base({ ref, before: OLD, beforeIsCommit: false }), MB, ref + " force-push, old tip gone");
  }
  assert.equal(base({ ref: "refs/heads/integ-1207", before: ZERO, beforeIsCommit: false, mergeBase: HEAD }), PAR, "integ = main: tip");
  assert.equal(base({ ref: "refs/heads/integ-1207", before: ZERO, beforeIsCommit: false, mergeBase: HEAD, headParent: "" }), "",
    "integ = main and a root commit: full history");
});

test("P3 every other push without a usable before keeps the full history (fail closed)", () => {
  const refs = ["refs/heads/main", "refs/heads/health-1207", "refs/heads/feature/integ-x", "refs/tags/integ-1207",
    "refs/heads/integ", "refs/heads/integ-", "refs/heads/Integ-1207", "integ-1207", ""];
  for (const ref of refs) {
    assert.equal(base({ ref, before: ZERO, beforeIsCommit: false }), "", "new ref " + JSON.stringify(ref));
    assert.equal(base({ ref, before: OLD, beforeIsCommit: false }), "", "force-push " + JSON.stringify(ref));
  }
  assert.equal(base({ ref: "refs/heads/integ-1207", before: ZERO, beforeIsCommit: false, mergeBase: "" }), "", "no merge-base");
  assert.equal(base({ ref: "refs/heads/integ-1207", before: ZERO, beforeIsCommit: false, mergeBase: null }), "", "no merge-base (null)");
});

test("P4 pull_request and workflow_dispatch keep their rules", () => {
  assert.equal(base({ event: "pull_request", prBase: PR }), PR);
  assert.equal(base({ event: "pull_request", prBase: "" }), "");
  assert.equal(base({ event: "workflow_dispatch", ref: "refs/heads/x" }), MB);
  assert.equal(base({ event: "workflow_dispatch", mergeBase: HEAD }), PAR, "on main itself: the tip commit");
  assert.equal(base({ event: "workflow_dispatch", mergeBase: "" }), "");
});

test("P5 a non-hex base is never used; the base is never HEAD itself", () => {
  for (const bad of ["--all", "HEAD", "main", "a..b", OLD + " x", "-" + OLD.slice(1), "g".repeat(40)]) {
    assert.equal(base({ before: bad }), "", "before " + bad);
    assert.equal(base({ event: "pull_request", prBase: bad }), "", "PR base " + bad);
    assert.equal(base({ ref: "refs/heads/integ-1", before: ZERO, beforeIsCommit: false, mergeBase: bad }), "", "merge-base " + bad);
  }
  assert.equal(base({ before: HEAD }), PAR, "before = HEAD (empty range) -> the tip commit");
  assert.equal(base({ before: HEAD, headParent: "" }), "", "before = HEAD on a root commit -> full history");
  assert.equal(base({ event: "pull_request", prBase: HEAD }), PAR, "PR base = HEAD -> the tip commit");
  const r = R.resolvePiiBase(f({ ref: "refs/heads/integ-1207", before: ZERO, beforeIsCommit: false }));
  assert.equal(typeof r.why, "string");
  assert.ok(r.why.length > 0);
});

const GIT_ENV = { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_SYSTEM: "/dev/null" };
const git = (dir, ...args) => {
  const r = spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.invalid", "-c", "commit.gpgsign=false", ...args],
    { cwd: dir, encoding: "utf8", env: GIT_ENV });
  assert.equal(r.status, 0, `git ${args.join(" ")}: ${r.stderr}`);
  return r.stdout.trim();
};
const cli = (dir, env) => spawnSync(process.execPath, [TOOL, "--main", "main"], { cwd: dir, encoding: "utf8", env: { ...GIT_ENV, ...env } });

test("P6 CLI on a real repo: new integ-* ref -> merge-base (integ commits in range, main commits not); other new ref -> full", () => {
  const dir = mkdtempSync(join(tmpdir(), "lq-pii-range-"));
  try {
    git(dir, "init", "-q", "-b", "main");
    writeFileSync(join(dir, "a.txt"), "one\n"); git(dir, "add", "."); git(dir, "commit", "-q", "-m", "m1");
    writeFileSync(join(dir, "a.txt"), "two\n"); git(dir, "commit", "-q", "-am", "m2");
    const m2 = git(dir, "rev-parse", "HEAD");
    git(dir, "checkout", "-q", "-b", "integ-1207");
    writeFileSync(join(dir, "b.txt"), "x\n"); git(dir, "add", "."); git(dir, "commit", "-q", "-m", "i1");
    const i1 = git(dir, "rev-parse", "HEAD");
    writeFileSync(join(dir, "b.txt"), "y\n"); git(dir, "commit", "-q", "-am", "i2");
    const r = cli(dir, { EVENT: "push", BEFORE: ZERO, PR_BASE: "", REF: "refs/heads/integ-1207" });
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout.trim(), m2, "merge-base with main");
    const inRange = git(dir, "rev-list", r.stdout.trim() + "..HEAD").split("\n");
    assert.ok(inRange.includes(i1), "the first integ commit is scanned");
    assert.ok(!inRange.includes(m2), "main's commit is not rescanned");
    const o = cli(dir, { EVENT: "push", BEFORE: ZERO, PR_BASE: "", REF: "refs/heads/health-1207" });
    assert.equal(o.status, 0, o.stderr);
    assert.equal(o.stdout.trim(), "", "a new non-integ ref: full history");
    const n = cli(dir, { EVENT: "push", BEFORE: i1, PR_BASE: "", REF: "refs/heads/integ-1207" });
    assert.equal(n.stdout.trim(), i1, "normal push");
    const g = cli(dir, { EVENT: "push", BEFORE: "f".repeat(40), PR_BASE: "", REF: "refs/heads/integ-1207" });
    assert.equal(g.stdout.trim(), m2, "force-push whose old tip is not in the clone");
    const g2 = cli(dir, { EVENT: "push", BEFORE: "f".repeat(40), PR_BASE: "", REF: "refs/heads/health-1207" });
    assert.equal(g2.stdout.trim(), "", "force-push of another branch: full history");
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("P7 ci.yml: the range step takes its base from tools/pii-range.mjs and keeps the fail-closed fallback", () => {
  const ci = readFileSync(join(REPO, ".github", "workflows", "ci.yml"), "utf8");
  const job = ci.slice(ci.indexOf("\n  pii:"), ci.indexOf("\n  python:"));
  assert.ok(job.length > 100, "pii job found");
  assert.match(job, /name: No personal data \(tracked files \+ pushed commits\)/, "required job name unchanged");
  assert.match(job, /base=\$\(node tools\/pii-range\.mjs[^\n]*\)/, "base from the tested resolver");
  for (const v of ["EVENT: ${{ github.event_name }}", "BEFORE: ${{ github.event.before }}",
    "PR_BASE: ${{ github.event.pull_request.base.sha }}", "REF: ${{ github.ref }}"]) assert.ok(job.includes(v), v);
  assert.match(job, /node tools\/pii-scan\.mjs --range HEAD\s*$/m, "full-history fallback");
  assert.match(job, /if \[ -z "\$base" \]/);
  assert.match(job, /\[ "\$base" = "\$head" \]/);
  assert.match(job, /fetch-depth: 0/);
  assert.doesNotMatch(job, /\$\{\{[^}]*\}\}[^\n]*pii-range/, "no expression is interpolated into the command line");
});
