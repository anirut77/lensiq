// tests/unit/eval-guard-no-overwrite.test.js — field overwrite incident 2026-11-23/24 (OWNER-INBOX entry 31 item 2).
// faceread-90 and fortune-90 field copies were re-locked IN PLACE (`cp tools/x.mjs ~/LENSIQ-field/evals/<phase>/` then
// `eval-guard lock <phase> x.mjs`), and tests/report-late.e2e.mjs was moved away from its locked path, although the rule since
// 2026-11-19 is "re-locks use a new relockN/ subfolder; existing field files are never modified". `lock` only hashed what
// was on disk and never compared it with what the phase had already recorded, so nothing stopped it. Rules checked here
// (tools/eval-guard.mjs lock), all STRICTER than before; nothing that was refused before is accepted now:
//   N1 a file whose path is already recorded for the phase (evals-locks/<phase>.sha256 field lines or the field
//      locked.sha256) with a different LATEST hash is refused, writing nothing; the message names the next free relockN/.
//   N2 re-locking the same bytes at the same path stays allowed (nothing on disk changed).
//   N3 every field path recorded for the phase must still exist on disk; a missing one refuses the lock, writing nothing.
//   N4 a brand-new path (for example a new relockN/ folder) locks as before.
// Fixtures: a throw-away repo + evals root per test (root / repo overrides are for tests only).
const { test, before } = require("node:test");
const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const { pathToFileURL } = require("node:url");

const GUARD = join(__dirname, "..", "..", "tools", "eval-guard.mjs");
let G;
before(async () => { G = await import(pathToFileURL(GUARD).href); });

const sha = b => createHash("sha256").update(b).digest("hex");
const A = "export const rule = 1;\n", B = "export const rule = 2;\n", D = '{"n":1}\n';
const STAMP = "# locked 2026-11-23T15:58:39Z (tools/eval-guard.mjs lock, 1 file)\n";

/** repo/ (evals-locks/, repo files) and evals/ (field root) @param {{locks?: Record<string,string>, field?: Record<string,string>, dirs?: string[], repo?: Record<string,string>}} o */
function sb(o = {}) {
  const base = realpathSync(mkdtempSync(join(tmpdir(), "lq-evalguard-noov-")));
  const repo = join(base, "repo"), root = join(base, "evals");
  mkdirSync(join(repo, "evals-locks"), { recursive: true });
  mkdirSync(root, { recursive: true });
  const put = (dir, files) => { for (const [p, c] of Object.entries(files || {})) { mkdirSync(join(dir, p, ".."), { recursive: true }); writeFileSync(join(dir, p), c); } };
  put(join(repo, "evals-locks"), o.locks);
  put(repo, o.repo);
  put(root, o.field);
  for (const d of o.dirs || []) mkdirSync(join(root, d), { recursive: true });
  const read = p => (existsSync(p) ? readFileSync(p, "utf8") : null);
  const snap = phase => [read(join(repo, "evals-locks", `${phase}.sha256`)), read(join(root, phase, "locked.sha256"))];
  return { repo, root, snap, opts: { repo, root, log: () => {} }, done: () => rmSync(base, { recursive: true, force: true }) };
}
/** a phase that locked `rel` with `content` (both records, like `lock` writes them) */
const recorded = (phase, rel, content) => ({
  locks: { [`${phase}.sha256`]: `${STAMP}${sha(content)}  ${rel}\n` },
  fieldRec: { [`${phase}/locked.sha256`]: `${STAMP}${sha(content)}  ${rel}\n` },
});

test("N1: lock refuses a field file whose content differs from the hash already recorded at that path (in-place re-lock)", () => {
  const r = recorded("p1", "harness.mjs", A);
  const s = sb({ locks: r.locks, field: { ...r.fieldRec, "p1/harness.mjs": B } }); // overwritten in place, like faceread-90
  try {
    const before = s.snap("p1");
    assert.throws(() => G.lock("p1", ["harness.mjs=-"], s.opts), err => {
      assert.match(err.message, /harness\.mjs/);
      assert.match(err.message, new RegExp(sha(A)), "names the recorded hash");
      assert.match(err.message, new RegExp(sha(B)), "names the hash now on disk");
      assert.match(err.message, /in place/i);
      assert.match(err.message, /relock1\//, "names the next free relockN/ folder");
      return true;
    });
    assert.deepEqual(s.snap("p1"), before, "nothing written to either lock record");
  } finally { s.done(); }
});

test("N1: the refusal is per path even when the earlier record lives only in the field locked.sha256", () => {
  const r = recorded("p1", "v2/check.mjs", A);
  const s = sb({ field: { ...r.fieldRec, "p1/v2/check.mjs": B } }); // like fortune-90 v2: overwritten 11 s after its lock
  try {
    assert.throws(() => G.lock("p1", ["v2/check.mjs=-"], s.opts), /v2\/check\.mjs[\s\S]*in place/i);
    assert.ok(!existsSync(join(s.repo, "evals-locks", "p1.sha256")), "no repo lock written");
  } finally { s.done(); }
});

test("N1: the comparison is with the LATEST recorded hash (going back to older bytes is also an in-place change)", () => {
  const locks = { "p1.sha256": `${STAMP}${sha(A)}  harness.mjs\n${STAMP}${sha(B)}  harness.mjs\n` };
  const s = sb({ locks, field: { "p1/locked.sha256": locks["p1.sha256"], "p1/harness.mjs": A } });
  try {
    assert.throws(() => G.lock("p1", ["harness.mjs=-"], s.opts), /in place/i);
  } finally { s.done(); }
});

test("N1: the next relockN/ suggestion counts existing relock folders and keeps the latest one's style (relock1/, relock-3/ -> relock-4/)", () => {
  const r = recorded("p1", "harness.mjs", A);
  const s = sb({ locks: r.locks, field: { ...r.fieldRec, "p1/harness.mjs": B }, dirs: ["p1/relock1", "p1/relock-3", "p1/relock-223"] });
  try {
    assert.throws(() => G.lock("p1", ["harness.mjs=-"], s.opts), /next free: ~\/LENSIQ-field\/evals\/p1\/relock-4\//);
  } finally { s.done(); }
});

test("N2: re-locking the same bytes at the same path is still accepted", () => {
  const r = recorded("p1", "harness.mjs", A);
  const s = sb({ locks: r.locks, field: { ...r.fieldRec, "p1/harness.mjs": A } });
  try {
    G.lock("p1", ["harness.mjs=-"], s.opts);
    assert.match(s.snap("p1")[0], new RegExp(`^${sha(A)} {2}harness\\.mjs$`, "m"));
  } finally { s.done(); }
});

test("N3: lock refuses when a path recorded for the phase is missing from disk (moved or deleted field copy)", () => {
  const r = recorded("p1", "tests/late.e2e.mjs", A);
  const s = sb({ locks: r.locks, field: { ...r.fieldRec, "p1/relock1/new.mjs": B } }); // tests/late.e2e.mjs is gone
  try {
    const before = s.snap("p1");
    assert.throws(() => G.lock("p1", ["relock1/new.mjs=-"], s.opts), err => {
      assert.match(err.message, /tests\/late\.e2e\.mjs/);
      assert.match(err.message, /missing/i);
      return true;
    });
    assert.deepEqual(s.snap("p1"), before, "nothing written");
  } finally { s.done(); }
});

test("N3: a '# retired' line in the repo ledger does not excuse a missing field copy (field copies are never removed)", () => {
  const text = `${STAMP}${sha(A)}  tests/late.e2e.mjs\n# retired tests/late.e2e.mjs reason: moved\n`;
  const s = sb({ locks: { "p1.sha256": text }, field: { "p1/locked.sha256": `${STAMP}${sha(A)}  tests/late.e2e.mjs\n`, "p1/late.e2e.mjs": A } });
  try {
    assert.throws(() => G.lock("p1", ["late.e2e.mjs=-"], s.opts), /tests\/late\.e2e\.mjs[\s\S]*missing/i);
  } finally { s.done(); }
});

test("N3: '# repo file' ledger lines name repo paths, not field paths, and are not looked for on disk", () => {
  const locks = { "p1.sha256": `${STAMP}${sha(A)}  harness.mjs\n${sha(A)}  tools/harness.mjs  # repo file (same commit; field: ~/LENSIQ-field/evals/p1/harness.mjs)\n` };
  const s = sb({ locks, field: { "p1/locked.sha256": `${STAMP}${sha(A)}  harness.mjs\n`, "p1/harness.mjs": A, "p1/relock1/data.json": D } });
  try {
    G.lock("p1", ["relock1/data.json=-"], s.opts);
    assert.match(s.snap("p1")[1], new RegExp(`^${sha(D)} {2}relock1/data\\.json$`, "m"));
  } finally { s.done(); }
});

test("N4: a new relockN/ folder next to the untouched original locks as before; the original record is unchanged", () => {
  const r = recorded("p1", "harness.mjs", A);
  const s = sb({ locks: r.locks, field: { ...r.fieldRec, "p1/harness.mjs": A, "p1/relock1/harness.mjs": B } });
  try {
    const [repoBefore, fieldBefore] = s.snap("p1");
    G.lock("p1", ["relock1/harness.mjs=-"], s.opts);
    const [repoAfter, fieldAfter] = s.snap("p1");
    assert.ok(repoAfter.startsWith(repoBefore) && fieldAfter.startsWith(fieldBefore), "append-only");
    assert.match(fieldAfter, new RegExp(`^${sha(B)} {2}relock1/harness\\.mjs$`, "m"));
  } finally { s.done(); }
});

test("N4: the first lock of a new phase (no records yet) is unaffected", () => {
  const s = sb({ field: { "p9/set.json": D } });
  try {
    G.lock("p9", ["set.json"], s.opts);
    assert.match(s.snap("p9")[0], new RegExp(`^${sha(D)} {2}set\\.json$`, "m"));
  } finally { s.done(); }
});

test("N1: the hint keeps the unhyphenated style when the latest relock folder has no hyphen (relock-1/, relock2/ -> relock3/)", () => {
  const r = recorded("p1", "harness.mjs", A);
  const s = sb({ locks: r.locks, field: { ...r.fieldRec, "p1/harness.mjs": B }, dirs: ["p1/relock-1", "p1/relock2"] });
  try {
    assert.throws(() => G.lock("p1", ["harness.mjs=-"], s.opts), /next free: ~\/LENSIQ-field\/evals\/p1\/relock3\//);
  } finally { s.done(); }
});

test("B1: repo-path lines in the FIELD locked.sha256 (marked '# repo file' or legacy unmarked) are not field copies: the phase still locks", () => {
  // like ~/LENSIQ-field/evals/eval-guard/locked.sha256 lines 3, 7, 11 (tests/unit/eval-guard.test.js, not under the phase folder)
  const fieldRec = `${STAMP}${sha(A)}  tests/unit/g.test.js  # repo file  # locked 2026-11-13T14:15:55Z\n${sha(A)}  g.test.js\n` +
    `${STAMP}${sha(B)}  tests/unit/g.test.js\n${sha(B)}  g.test.v2.js\n`;
  const s = sb({ repo: { "tests/unit/g.test.js": B }, field: { "p1/locked.sha256": fieldRec, "p1/g.test.js": A, "p1/g.test.v2.js": B, "p1/pin-4/g.test.js": D } });
  try {
    G.lock("p1", ["pin-4/g.test.js=-"], s.opts);
    assert.match(s.snap("p1")[1], new RegExp(`^${sha(D)} {2}pin-4/g\\.test\\.js$`, "m"));
  } finally { s.done(); }
});

test("B1: a genuine field path recorded in the FIELD locked.sha256 that is missing from disk still refuses (faceread-90 tests/report-late.e2e.mjs)", () => {
  const fieldRec = `${STAMP}${sha(A)}  tests/report-late.e2e.mjs\n${STAMP}${sha(A)}  report-late.e2e.mjs\n`;
  const s = sb({ repo: { "tests/e2e/report-late.e2e.mjs": A }, field: { "p1/locked.sha256": fieldRec, "p1/report-late.e2e.mjs": A, "p1/relock1/x.mjs": B } });
  try {
    assert.throws(() => G.lock("p1", ["relock1/x.mjs=-"], s.opts), /tests\/report-late\.e2e\.mjs[\s\S]*missing/i);
  } finally { s.done(); }
});

test("B1: a field copy at a repo-looking path that EXISTS in the phase folder is still compared (changed in place refuses)", () => {
  const fieldRec = `${STAMP}${sha(A)}  tools/s2.mjs\n`;
  const s = sb({ repo: { "tools/s2.mjs": B }, field: { "p1/locked.sha256": fieldRec, "p1/tools/s2.mjs": B } });
  try {
    assert.throws(() => G.lock("p1", ["tools/s2.mjs"], s.opts), /tools\/s2\.mjs[\s\S]*in place/i);
  } finally { s.done(); }
});

test("B1: a field-record line whose path and hash the repo ledger marks '# repo file' (pending or retired repo file) is a repo line, not a field copy", () => {
  // like beauty-look tests/e2e/style.e2e.mjs (pending) and fortune-honest tests/e2e/crisis-flow-lib.mjs (retired)
  const repoLock = `${STAMP}${sha(A)}  x.e2e.v1.mjs\n${sha(A)}  tests/e2e/x.e2e.mjs  # repo file\n# pending tests/e2e/x.e2e.mjs branch: b1 reason: locked before code\n`;
  const fieldRec = `${STAMP}${sha(A)}  x.e2e.v1.mjs\n${sha(A)}  tests/e2e/x.e2e.mjs\n`;
  const s = sb({ repo: { "tests/e2e/other.mjs": D }, locks: { "p1.sha256": repoLock }, field: { "p1/locked.sha256": fieldRec, "p1/x.e2e.v1.mjs": A, "p1/relock1/y.json": D } });
  try {
    G.lock("p1", ["relock1/y.json=-"], s.opts);
    assert.match(s.snap("p1")[1], new RegExp(`^${sha(D)} {2}relock1/y\\.json$`, "m"));
  } finally { s.done(); }
});

test("B1: the same shape with a DIFFERENT hash (no marked twin) is a field copy and still refuses when missing", () => {
  const repoLock = `${STAMP}${sha(B)}  tests/e2e/x.e2e.mjs  # repo file\n`;
  const fieldRec = `${STAMP}${sha(A)}  tests/e2e/x.e2e.mjs\n`;
  const s = sb({ repo: { "tests/e2e/other.mjs": D }, locks: { "p1.sha256": repoLock }, field: { "p1/locked.sha256": fieldRec, "p1/relock1/y.json": D } });
  try {
    assert.throws(() => G.lock("p1", ["relock1/y.json=-"], s.opts), /tests\/e2e\/x\.e2e\.mjs[\s\S]*missing/i);
  } finally { s.done(); }
});

// Round 2 (Fable "stricter: no"): the B1 excuses must never let a deleted or changed field copy through.
test("R2a: a field copy at a repo-looking path deleted from the field is refused even though the repo has a file there with OTHER bytes", () => {
  const s = sb({ repo: { "tools/s2.mjs": B }, locks: { "p1.sha256": `${STAMP}${sha(A)}  tools/s2.mjs\n` },
    field: { "p1/locked.sha256": `${STAMP}${sha(A)}  tools/s2.mjs\n`, "p1/relock1/y.json": D } });
  try {
    assert.throws(() => G.lock("p1", ["relock1/y.json=-"], s.opts), /tools\/s2\.mjs[\s\S]*missing/i);
  } finally { s.done(); }
});

test("R2a: the same with the line only in the field record", () => {
  const s = sb({ repo: { "tools/s2.mjs": B }, field: { "p1/locked.sha256": `${STAMP}${sha(A)}  tools/s2.mjs\n`, "p1/relock1/y.json": D } });
  try {
    assert.throws(() => G.lock("p1", ["relock1/y.json=-"], s.opts), /tools\/s2\.mjs[\s\S]*missing/i);
  } finally { s.done(); }
});

test("R2b: an unmarked field line with a '# repo file' twin in the repo ledger, whose field copy is deleted and has no other copy, is refused", () => {
  const s = sb({ repo: { "tests/e2e/other.mjs": D }, locks: { "p1.sha256": `${STAMP}${sha(A)}  tests/e2e/x.mjs  # repo file\n` },
    field: { "p1/locked.sha256": `${STAMP}${sha(A)}  tests/e2e/x.mjs\n`, "p1/relock1/y.json": D } });
  try {
    assert.throws(() => G.lock("p1", ["relock1/y.json=-"], s.opts), /tests\/e2e\/x\.mjs[\s\S]*missing/i);
  } finally { s.done(); }
});

test("R2c: a field-record line marked '# repo file' still pins its field copy: changed in place and re-locked is refused", () => {
  const s = sb({ repo: { "tools/s2.mjs": B }, field: { "p1/locked.sha256": `${STAMP}${sha(A)}  tools/s2.mjs  # repo file\n`, "p1/tools/s2.mjs": B } });
  try {
    assert.throws(() => G.lock("p1", ["tools/s2.mjs"], s.opts), /tools\/s2\.mjs[\s\S]*in place/i);
  } finally { s.done(); }
});

test("R2 lift: adding a repo file at the missing field path (faceread-90 tests/report-late.e2e.mjs shape) does not lift the refusal", () => {
  const repoLock = `${STAMP}${sha(A)}  tests/report-late.e2e.mjs\n${sha(A)}  tests/e2e/report-late.e2e.mjs  # repo file (field: ~/LENSIQ-field/evals/p1/tests/report-late.e2e.mjs)\n` +
    `${STAMP}${sha(A)}  report-late.e2e.mjs\n${sha(A)}  tests/e2e/report-late.e2e.mjs  # repo file\n`;
  const fieldRec = `${STAMP}${sha(A)}  tests/report-late.e2e.mjs\n${STAMP}${sha(A)}  report-late.e2e.mjs\n`;
  const s = sb({ repo: { "tests/e2e/report-late.e2e.mjs": A, "tests/report-late.e2e.mjs": B }, locks: { "p1.sha256": repoLock },
    field: { "p1/locked.sha256": fieldRec, "p1/report-late.e2e.mjs": A, "p1/relock1/x.mjs": D } });
  try {
    assert.throws(() => G.lock("p1", ["relock1/x.mjs=-"], s.opts), /tests\/report-late\.e2e\.mjs[\s\S]*missing/i);
  } finally { s.done(); }
});

const LEGACY = "# locked 2026-11-14T00:00:00Z\n"; // before LEDGER_FROM
test("R2 legacy: an old imported ledger line listing a repo file unmarked (no <phase>/tests/ folder ever) does not block the phase (tryon-mvp shape)", () => {
  const rec = `${LEGACY}${sha(A)}  tests/e2e/t.e2e.mjs\n${sha(D)}  set/a.json\n`;
  const s = sb({ repo: { "tests/e2e/t.e2e.mjs": B }, locks: { "p1.sha256": rec }, field: { "p1/locked.sha256": rec, "p1/set/a.json": D, "p1/relock1/y.json": B } });
  try {
    G.lock("p1", ["relock1/y.json=-"], s.opts);
  } finally { s.done(); }
});

test("R2 legacy: the same line stamped after LEDGER_FROM is a field copy and refuses when missing", () => {
  const rec = `${STAMP}${sha(A)}  tests/e2e/t.e2e.mjs\n`;
  const s = sb({ repo: { "tests/e2e/t.e2e.mjs": B }, locks: { "p1.sha256": rec }, field: { "p1/locked.sha256": rec, "p1/relock1/y.json": B } });
  try {
    assert.throws(() => G.lock("p1", ["relock1/y.json=-"], s.opts), /tests\/e2e\/t\.e2e\.mjs[\s\S]*missing/i);
  } finally { s.done(); }
});

test("R2 legacy: a legacy unmarked line whose first folder DOES exist under the phase (a real field sub-folder) still refuses when missing", () => {
  const rec = `${LEGACY}${sha(A)}  tools/s2.mjs\n`;
  const s = sb({ repo: { "tools/s2.mjs": B }, locks: { "p1.sha256": rec }, field: { "p1/locked.sha256": rec, "p1/tools/other.mjs": D, "p1/relock1/y.json": B } });
  try {
    assert.throws(() => G.lock("p1", ["relock1/y.json=-"], s.opts), /tools\/s2\.mjs[\s\S]*missing/i);
  } finally { s.done(); }
});
