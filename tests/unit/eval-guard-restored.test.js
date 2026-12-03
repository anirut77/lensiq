// tests/unit/eval-guard-restored.test.js — owner-channel entry 42 (pin-5): `eval-guard repo --field` and restored copies.
// Field copies that were overwritten in place (incidents 131, 153, 176, 208, 2026-11-23/24) had their original bytes restored
// from git into ~/LENSIQ-field/evals/<phase>/restored-<commit>/<file name>. The ledger line still names the overwritten path,
// so `repo --field` reported "differs on disk" for good. Rule tested here (tools/eval-guard.mjs, checkLedger disk check):
//   a ledger line whose field path DIFFERS on disk is satisfied by a file <phase folder>/restored-<something>/<same file name>
//   (a regular file directly inside a folder named restored-* that sits directly in the SAME phase folder) whose sha256
//   EQUALS the ledger hash; only then.
// Still reported: no restored copy, a restored copy with another hash, a same-hash copy outside restored-*/ (relockN/, other
// folders), a restored copy in another phase, a restored copy of a different file name, a restored copy that is a symlink
// leading out of the phase folder. A path MISSING on disk is not excused, and the locked.sha256 listing is still required.
// `lock` behaviour is untouched (eval-guard-no-overwrite.test.js). Fixtures: a throw-away repo + evals root per test.
// This file is itself locked: evals-locks/eval-guard.sha256 (pin-5).
const { test, before } = require("node:test");
const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const { pathToFileURL } = require("node:url");

const REPO = join(__dirname, "..", "..");
const GUARD = join(REPO, "tools", "eval-guard.mjs");
let G;
before(async () => { G = await import(pathToFileURL(GUARD).href); });

const sha = b => createHash("sha256").update(b).digest("hex");
const OLD = "export const v = 1;\n"; // the locked bytes (overwritten in the field, restored into restored-<commit>/)
const NOW = "export const v = 2;\n"; // what sits at the field path now (and in the repo)
const ELSE = "export const v = 3;\n";
const STAMP = "# locked 2026-11-23T15:58:39Z (tools/eval-guard.mjs lock, 1 file)\n"; // after LEDGER_FROM

/**
 * Phase p1: field path x.mjs locked with OLD, then overwritten in place with NOW and re-locked (NOW).
 * The repo file tools/x.mjs holds NOW, so the only remaining problem is the field copy of the first block.
 * @param {{rel?: string, field?: Record<string, string>}} [o]
 */
function sb(o = {}) {
  const base = realpathSync(mkdtempSync(join(tmpdir(), "lq-evalguard-restored-")));
  const repo = join(base, "repo"), root = join(base, "evals");
  const rel = o.rel || "x.mjs";
  const put = (dir, files) => { for (const [p, c] of Object.entries(files || {})) { mkdirSync(join(dir, p, ".."), { recursive: true }); writeFileSync(join(dir, p), c); } };
  mkdirSync(join(repo, "evals-locks"), { recursive: true });
  put(repo, { "tools/x.mjs": NOW });
  const ref = `~/LENSIQ-field/evals/p1/${rel}`;
  put(join(repo, "evals-locks"), {
    "p1.sha256": STAMP + `${sha(OLD)}  ${rel}\n${sha(OLD)}  tools/x.mjs  # repo file (same commit as lock; field: ${ref})\n` +
      STAMP.replace("15:58:39", "15:59:03") + `${sha(NOW)}  ${rel}\n${sha(NOW)}  tools/x.mjs  # repo file (same commit as lock; field: ${ref})\n`,
  });
  put(root, {
    "p1/locked.sha256": STAMP + `${sha(OLD)}  ${rel}\n` + STAMP.replace("15:58:39", "15:59:03") + `${sha(NOW)}  ${rel}\n`,
    [`p1/${rel}`]: NOW,
    ...(o.field || {}),
  });
  return { base, repo, root, done: () => rmSync(base, { recursive: true, force: true }) };
}
const field = s => G.checkRepoLocks({ repo: s.repo, root: s.root, field: true }).problems;
const differs = (s, rel = "x.mjs") => field(s).filter(p => p.includes(`field copy ~/LENSIQ-field/evals/p1/${rel} differs on disk`));

test("baseline: without a restored copy the overwritten field path is reported (and only it)", () => {
  const s = sb();
  try {
    const p = field(s);
    assert.equal(p.length, 1, p.join("\n"));
    assert.match(p[0], /evals-locks\/p1\.sha256 line 2: field copy ~\/LENSIQ-field\/evals\/p1\/x\.mjs differs on disk/);
    assert.deepEqual(G.checkRepoLocks({ repo: s.repo }).problems, [], "without --field nothing changes");
  } finally { s.done(); }
});

test("a restored-<commit>/ copy with the ledger hash satisfies the line", () => {
  const s = sb({ field: { "p1/restored-d4797ecc/x.mjs": OLD } });
  try { assert.deepEqual(field(s), []); } finally { s.done(); }
});

test("a restored copy satisfies a line whose field path is in a sub-folder (v2/x.mjs -> restored-<commit>/x.mjs, same phase)", () => {
  const s = sb({ rel: "v2/x.mjs", field: { "p1/restored-faca24d9/x.mjs": OLD } });
  try { assert.deepEqual(field(s), []); } finally { s.done(); }
});

test("only the hash of the restored copy counts: any restored-* folder name, but every line needs its own bytes", () => {
  const s = sb({ field: { "p1/restored-anything/x.mjs": OLD, "p1/restored-other/x.mjs": ELSE } });
  try { assert.deepEqual(field(s), []); } finally { s.done(); }
});

test("still reported: missing restored copy (an empty restored-* folder)", () => {
  const s = sb({ field: { "p1/restored-d4797ecc/NOTE.txt": "restore pending\n" } });
  try { assert.equal(differs(s).length, 1, field(s).join("\n")); } finally { s.done(); }
});

test("still reported: restored copy with a different hash", () => {
  const s = sb({ field: { "p1/restored-d4797ecc/x.mjs": ELSE } });
  try { assert.equal(differs(s).length, 1, field(s).join("\n")); } finally { s.done(); }
});

test("still reported: restored copy with the current (overwritten) bytes, not the ledger bytes", () => {
  const s = sb({ field: { "p1/restored-d4797ecc/x.mjs": NOW } });
  try { assert.equal(differs(s).length, 1, field(s).join("\n")); } finally { s.done(); }
});

test("still reported: same-hash copy outside restored-*/ (relockN/, relock-N/, other folders, phase root under another name)", () => {
  for (const p of ["p1/relock1/x.mjs", "p1/relock-2/x.mjs", "p1/backup/x.mjs", "p1/restored/x.mjs", "p1/xrestored-1/x.mjs",
    "p1/old-restored-1/x.mjs", "p1/x.orig.mjs", "p1/restored-1.mjs"]) {
    const s = sb({ field: { [p]: OLD } });
    try { assert.equal(differs(s).length, 1, `${p}: ${field(s).join("\n")}`); } finally { s.done(); }
  }
});

test("still reported: same-hash copy nested deeper (restored-*/ not directly in the phase folder, or the file not directly in it)", () => {
  for (const p of ["p1/sub/restored-1/x.mjs", "p1/restored-1/sub/x.mjs", "p1/restored-1/restored-2/x.mjs"]) {
    const s = sb({ field: { [p]: OLD } });
    try { assert.equal(differs(s).length, 1, `${p}: ${field(s).join("\n")}`); } finally { s.done(); }
  }
});

test("still reported: restored copy in another phase (sibling phase, parent folder, nested phase of a sub-folder line)", () => {
  for (const p of ["p2/restored-1/x.mjs", "restored-1/x.mjs"]) {
    const s = sb({ field: { [p]: OLD } });
    try { assert.equal(differs(s).length, 1, `${p}: ${field(s).join("\n")}`); } finally { s.done(); }
  }
  // line v2/x.mjs of phase p1: a copy in p1/v2/restored-1/ belongs to phase p1__v2, not p1
  const s = sb({ rel: "v2/x.mjs", field: { "p1/v2/restored-1/x.mjs": OLD } });
  try { assert.equal(differs(s, "v2/x.mjs").length, 1, field(s).join("\n")); } finally { s.done(); }
});

test("still reported: restored copy of a different file name (same bytes)", () => {
  for (const p of ["p1/restored-1/y.mjs", "p1/restored-1/x.v1.mjs", "p1/restored-1/X.mjs", "p1/restored-1/x.mjs.bak"]) {
    const s = sb({ field: { [p]: OLD } });
    try { assert.equal(differs(s).length, 1, `${p}: ${field(s).join("\n")}`); } finally { s.done(); }
  }
});

test("still reported: restored copy that is a symlink to bytes outside the phase folder, or a restored-* symlinked folder", () => {
  const s1 = sb({ field: { "outside/x.mjs": OLD } });
  try {
    mkdirSync(join(s1.root, "p1", "restored-1"), { recursive: true });
    symlinkSync(join(s1.root, "outside", "x.mjs"), join(s1.root, "p1", "restored-1", "x.mjs"));
    assert.equal(differs(s1).length, 1, field(s1).join("\n"));
  } finally { s1.done(); }
  const s2 = sb({ field: { "outside/x.mjs": OLD } });
  try {
    symlinkSync(join(s2.root, "outside"), join(s2.root, "p1", "restored-1"));
    assert.equal(differs(s2).length, 1, field(s2).join("\n"));
  } finally { s2.done(); }
});

test("still reported: a directory named like the file inside restored-*/", () => {
  const s = sb({ field: { "p1/restored-1/x.mjs/inner": OLD } });
  try { assert.equal(differs(s).length, 1, field(s).join("\n")); } finally { s.done(); }
});

test("a restored copy never excuses a field path MISSING on disk", () => {
  const s = sb({ field: { "p1/restored-1/x.mjs": OLD } });
  try {
    rmSync(join(s.root, "p1", "x.mjs"));
    const p = field(s);
    assert.ok(p.some(m => /field copy ~\/LENSIQ-field\/evals\/p1\/x\.mjs missing on disk/.test(m)), p.join("\n"));
  } finally { s.done(); }
});

test("a restored copy does not excuse the locked.sha256 listing", () => {
  const s = sb({ field: { "p1/restored-1/x.mjs": OLD } });
  try {
    writeFileSync(join(s.root, "p1", "locked.sha256"), STAMP + `${sha(NOW)}  x.mjs\n`);
    const p = field(s);
    assert.equal(p.length, 1, p.join("\n"));
    assert.match(p[0], /line 2: field copy ~\/LENSIQ-field\/evals\/p1\/x\.mjs not listed with /);
    assert.doesNotMatch(p[0], /differs on disk/);
  } finally { s.done(); }
});

test("one restored copy satisfies only lines with its hash: two overwritten versions need two copies", () => {
  const V0 = "export const v = 0;\n", T0 = STAMP.replace("15:58:39", "15:50:00"), ref = "~/LENSIQ-field/evals/p1/x.mjs";
  const s = sb({ field: { "p1/restored-1/x.mjs": OLD } });
  try {
    // an older version V0 locked first at the same path (also overwritten since)
    const lf = join(s.repo, "evals-locks", "p1.sha256"), fr = join(s.root, "p1", "locked.sha256");
    writeFileSync(lf, T0 + `${sha(V0)}  x.mjs\n${sha(V0)}  tools/x.mjs  # repo file (same commit as lock; field: ${ref})\n` + readFileSync(lf, "utf8"));
    writeFileSync(fr, T0 + `${sha(V0)}  x.mjs\n` + readFileSync(fr, "utf8"));
    const p = field(s);
    assert.equal(p.length, 1, p.join("\n"));
    assert.match(p[0], new RegExp(`line 2: field copy .*differs on disk .*ledger ${sha(V0)}`));
    mkdirSync(join(s.root, "p1", "restored-0"), { recursive: true });
    writeFileSync(join(s.root, "p1", "restored-0", "x.mjs"), V0);
    assert.deepEqual(field(s), []);
  } finally { s.done(); }
});

test("pin-5 changes `repo --field` only: lock still refuses a field path whose bytes changed in place, restored copy or not", () => {
  const s = sb({ field: { "p1/restored-1/x.mjs": OLD } });
  try {
    // field x.mjs now ELSE: lock must refuse (N1), whatever restored-*/ holds
    writeFileSync(join(s.root, "p1", "x.mjs"), ELSE);
    assert.throws(() => G.lock("p1", ["x.mjs"], { repo: s.repo, root: s.root, log: () => {} }), /changed in place/);
  } finally { s.done(); }
});
