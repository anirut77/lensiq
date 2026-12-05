// tests/unit/eval-guard-restored-eligible.test.js — pin-8 (Fable ruling on pin-7: residuals F1-F4 need only ADDED lock lines).
// pin-7 excused a differing field line when restored-*/ held its bytes and the disk bytes equalled the LATEST line not marked
// "# repo file" for the path. Lines that pin-4 itself never disk-checks could play that latest line:
//   F1 a hash line with "field:" but a marker spelling variant ("# Repo file", "# repo-file", "# repo  file", "// repo file",
//      bare "(field: ...)", "# field: ...", "# late entry; field: ...") counted as unmarked: H1 revived;
//   F2 a mirrored field path (under a folder named like a repo root folder): one unmarked line added to the REPO lock only;
//   F3 legacy shape: unmarked lines stamped before LEDGER_FROM (OLD X, REL X) + a late-entry line naming OLD at p1/X;
//   F4 a "# repo file" line whose "field:" names its own path, added last.
// pin-8 rule (tools/eval-guard.mjs, checkLedger):
//   - the "latest" line that may excuse is the latest line for the path that pin-4 itself disk-checks: unmarked, no "field:"
//     reference, not a late entry, stamped at or after LEDGER_FROM; and its hash must be listed for the path in the field
//     locked.sha256 (what pin-4's disk check of that line requires);
//   - a hash line with "field:" but without the exact "# repo file" marker is reported by `repo` (with or without --field);
//   - a "field:" reference must name an unmarked line (a marked line cannot be its own field copy).
// pin-4..7 tests keep passing. Fixtures: a throw-away repo + evals root per test. Locked: evals-locks/eval-guard.sha256 (pin-8).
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
const OLD = "export const v = 1;\n", REL = "export const v = 7;\n";
const NEW = n => `# locked 2026-11-23T16:${String(10 + n).padStart(2, "0")}:00Z (tools/eval-guard.mjs lock, 1 file)\n`; // after LEDGER_FROM
const LEG = n => `# locked 2026-11-10T00:${String(10 + n).padStart(2, "0")}:00Z (tools/eval-guard.mjs lock, 1 file)\n`; // before LEDGER_FROM
const X = "tests/e2e/x.mjs", FX = `~/LENSIQ-field/evals/p1/${X}`, FR = "~/LENSIQ-field/evals/p1/relock-1/x.mjs";

/** @param {string} lockText @param {string} fieldText @param {Record<string,string>} field @param {Record<string,string>} repoFiles */
function sb(lockText, fieldText, field, repoFiles) {
  const base = realpathSync(mkdtempSync(join(tmpdir(), "lq-evalguard-eligible-")));
  const repo = join(base, "repo"), root = join(base, "evals");
  const put = (dir, files) => { for (const [p, c] of Object.entries(files)) { mkdirSync(join(dir, p, ".."), { recursive: true }); writeFileSync(join(dir, p), c); } };
  mkdirSync(join(repo, "evals-locks"), { recursive: true });
  put(repo, repoFiles);
  put(join(repo, "evals-locks"), { "p1.sha256": lockText });
  put(root, { "p1/locked.sha256": fieldText, ...field });
  return { repo, root, done: () => rmSync(base, { recursive: true, force: true }) };
}
const problems = s => G.checkRepoLocks({ repo: s.repo, root: s.root, field: true }).problems;
const repoOnly = s => G.checkRepoLocks({ repo: s.repo }).problems;
const differs = (s, line) => problems(s).some(p => p.includes(`p1.sha256 line ${line}: field copy`) && p.includes("differs on disk"));

/** H1 shape with a repo line written as `<REL hash>  tests/e2e/x.mjs  <tail>` */
function h1(tail) {
  const lock = NEW(0) + `${sha(OLD)}  ${X}\n` + NEW(1) + `${sha(REL)}  relock-1/x.mjs\n${sha(REL)}  ${X}  ${tail}\n`;
  const rec = NEW(0) + `${sha(OLD)}  ${X}\n` + NEW(1) + `${sha(REL)}  relock-1/x.mjs\n`;
  return sb(lock, rec, { [`p1/${X}`]: REL, "p1/relock-1/x.mjs": REL, "p1/restored-zz/x.mjs": OLD }, { [X]: REL });
}

test("control: the exact marker (pin-7 H1) -> line 2 reported, the marked line itself is fine", () => {
  const s = h1(`# repo file (same commit as lock; field: ${FR})`);
  try {
    assert.ok(differs(s, 2), problems(s).join("\n"));
    assert.ok(!problems(s).some(p => p.includes("line 5:")), problems(s).join("\n"));
  } finally { s.done(); }
});

test("F1: marker spelling variants on a field: line -> line 2 reported AND the variant line rejected (also without --field)", () => {
  for (const tail of [`# Repo file (field: ${FR})`, `# repo-file (field: ${FR})`, `# repo  file (field: ${FR})`, `// repo file (field: ${FR})`,
    `(field: ${FR})`, `# field: ${FR}`, `# late entry; field: ${FR}`]) {
    const s = h1(tail);
    try {
      assert.ok(differs(s, 2), `${tail}\n${problems(s).join("\n")}`);
      for (const p of [problems(s), repoOnly(s)]) {
        assert.ok(p.some(m => m.includes("p1.sha256 line 5:") && m.includes('"# repo file"')), `${tail}\n${p.join("\n")}`);
      }
    } finally { s.done(); }
  }
});

test("F2: mirrored field path, one unmarked line added to the repo lock only (not the field record) -> line 2 reported", () => {
  const lock = NEW(0) + `${sha(OLD)}  ${X}\n` + `${sha(REL)}  ${X}\n`;
  const rec = NEW(0) + `${sha(OLD)}  ${X}\n`;
  const s = sb(lock, rec, { [`p1/${X}`]: REL, "p1/restored-zz/x.mjs": OLD }, { [X]: REL });
  try { assert.ok(differs(s, 2), problems(s).join("\n")); } finally { s.done(); }
});

test("F2 control: the same added line ALSO in the field record (a real re-lock of the path) -> clean", () => {
  const lock = NEW(0) + `${sha(OLD)}  ${X}\n` + NEW(1) + `${sha(REL)}  ${X}\n`;
  const s = sb(lock, lock, { [`p1/${X}`]: REL, "p1/restored-zz/x.mjs": OLD }, { [X]: REL });
  try { assert.deepEqual(problems(s), []); } finally { s.done(); }
});

test("F3: legacy OLD X, legacy REL X, then a late entry naming OLD at p1/X; field X = REL, OLD restored -> reported", () => {
  const XF = "x.test.js";
  const lock = LEG(0) + `${sha(OLD)}  ${XF}\n` + LEG(1) + `${sha(REL)}  ${XF}\n` +
    `${sha(OLD)}  tests/unit/x.test.js  # repo file (late entry 2026-11-21: field: ~/LENSIQ-field/evals/p1/${XF})\n`;
  const rec = LEG(0) + `${sha(OLD)}  ${XF}\n` + LEG(1) + `${sha(REL)}  ${XF}\n`;
  const s = sb(lock, rec, { [`p1/${XF}`]: REL, "p1/restored-1/x.test.js": OLD }, { "tests/unit/x.test.js": OLD });
  try {
    const p = problems(s);
    assert.ok(p.some(m => m.includes(`field copy ~/LENSIQ-field/evals/p1/${XF} differs on disk`)), p.join("\n"));
  } finally { s.done(); }
});

test("F4: a '# repo file' line naming its own path as field copy, added last -> line 2 reported and the self-reference rejected", () => {
  const lock = NEW(0) + `${sha(OLD)}  ${X}\n` + `${sha(REL)}  ${X}  # repo file (field: ${FX})\n`;
  const rec = NEW(0) + `${sha(OLD)}  ${X}\n` + `${sha(REL)}  ${X}\n`;
  const s = sb(lock, rec, { [`p1/${X}`]: REL, "p1/restored-zz/x.mjs": OLD }, { [X]: REL });
  try {
    assert.ok(differs(s, 2), problems(s).join("\n"));
    assert.ok(repoOnly(s).some(m => m.includes("p1.sha256 line 3:") && m.includes("field:")), repoOnly(s).join("\n"));
  } finally { s.done(); }
});

test("a latest eligible line whose hash the field record does not list for the path does not excuse", () => {
  const lock = NEW(0) + `${sha(OLD)}  x.mjs\n` + NEW(1) + `${sha(REL)}  x.mjs\n`;
  const rec = NEW(0) + `${sha(OLD)}  x.mjs\n` + NEW(1) + `${sha(REL)}  other.mjs\n`;
  const s = sb(lock, rec, { "p1/x.mjs": REL, "p1/other.mjs": REL, "p1/restored-1/x.mjs": OLD }, {});
  try { assert.ok(differs(s, 2), problems(s).join("\n")); } finally { s.done(); }
});

test("control: field-path re-lock written by lock (field line in both records) + restored old bytes -> clean", () => {
  const t = NEW(0) + `${sha(OLD)}  x.mjs\n` + NEW(1) + `${sha(REL)}  x.mjs\n`;
  const s = sb(t, t, { "p1/x.mjs": REL, "p1/restored-1/x.mjs": OLD }, {});
  try { assert.deepEqual(problems(s), []); } finally { s.done(); }
});
