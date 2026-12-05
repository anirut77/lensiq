// tests/unit/eval-locks-diff-check-chars.test.js — pin-10 (Fable verdict on d9adad29, one blocker).
// tools/eval-locks-diff-check.mjs split lock files on "\n" only; a final added line ending "\r\n" kept its "\r", the hash-line
// regex did not match it, and rules 2-4 never saw the line, while the guard (split on \r?\n) reads it as a normal lock line.
// pin-10: (a) parsing matches the guard (a final "\r" no longer hides a line), and (b) fail closed: any ADDED line holding CR,
// a tab, another control character (NUL, \v, \f, ...), DEL, a byte-order mark or a Unicode line separator (U+0085, U+2028,
// U+2029) is reported, since lock files are plain LF text and the guard may read such a line differently.
const { test, before } = require("node:test");
const assert = require("node:assert/strict");
const { join } = require("node:path");
const { pathToFileURL } = require("node:url");

const TOOL = join(__dirname, "..", "..", "tools", "eval-locks-diff-check.mjs");
let T;
before(async () => { T = await import(pathToFileURL(TOOL).href); });

const H = c => c.repeat(64);
const A = H("a"), B = H("b");
const S1 = "# locked 2026-12-01T00:00:00Z (tools/eval-guard.mjs lock, 1 file)\n";
const S2 = "# locked 2026-12-02T00:00:00Z (tools/eval-guard.mjs lock, 1 file)\n";
const m = o => new Map(Object.entries(o));
const run = (base, head) => T.diffProblems(m(base), m(head));
const BASE = S1 + `${A}  d.dat\n`;
const X = "tests/e2e/x.mjs";
const XBASE = S1 + `${A}  ${X}\n`;

test("blocker: an in-place re-lock whose final line ends CR LF is reported (rule 2), and the CR is reported", () => {
  const p = run({ "p1.sha256": BASE }, { "p1.sha256": BASE + S2 + `${B}  d.dat\r\n` });
  assert.ok(p.some(x => /line 4: d\.dat changed in place/.test(x)), p.join("\n"));
  assert.ok(p.some(x => /line 4: .*(CR|control)/.test(x)), p.join("\n"));
});

test("CR LF final line, rule 3 form (# Repo file variant) and rule 4 form (own-path self-reference) are reported", () => {
  const p3 = run({ "p1.sha256": BASE }, { "p1.sha256": BASE + S2 + `${B}  tools/d.mjs  # Repo file (field: ~/LENSIQ-field/evals/p1/d.dat)\r\n` });
  assert.ok(p3.some(x => /line 4: .*"# repo file"/.test(x)), p3.join("\n"));
  const p4 = run({ "p1.sha256": XBASE }, { "p1.sha256": XBASE + `${B}  ${X}  # repo file (field: ~/LENSIQ-field/evals/p1/${X})\r\n` });
  assert.ok(p4.some(x => /line 3: .*own path/.test(x)), p4.join("\n"));
});

test("CR-only line ends and a CR in the middle of an added line are reported", () => {
  assert.ok(run({ "p1.sha256": BASE }, { "p1.sha256": BASE + S2 + `${B}  d.dat\r` }).length > 0, "CR-only last line");
  assert.ok(run({ "p1.sha256": BASE }, { "p1.sha256": BASE + `# note\r${B}  d.dat\n` }).length > 0, "CR inside a line");
  assert.ok(run({ "p1.sha256": BASE }, { "p1.sha256": BASE + S2 + `${B}  e.dat\r\n# more\r\n` }).length > 0, "CR LF on a new path");
});

test("fail closed on characters the guard may read differently: tab, NUL, \\v, \\f, DEL, BOM, U+0085, U+2028, U+2029", () => {
  for (const [label, line] of [["tab", `${B}\td.dat`], ["NUL", `${B}  e.dat\u0000`], ["VT", `${B}\u000bd.dat`], ["FF", `${B}  e.dat\u000c`],
    ["DEL", `${B}  e.dat\u007f`], ["BOM", `﻿${B}  d.dat`], ["NEL", `${B}  e.dat\u0085`], ["LS", `${B}  d.dat `], ["PS", ` ${B}  d.dat`],
    ["ESC in a comment", "# note \u001b[31m"]]) {
    const p = run({ "p1.sha256": BASE }, { "p1.sha256": BASE + S2 + line + "\n" });
    assert.ok(p.some(x => /line 4: /.test(x)), `${label}: ${p.join("\n")}`);
  }
  // a new lock file starting with a byte-order mark
  assert.ok(run({}, { "p2.sha256": `﻿${S1}${A}  y.json\n` }).length > 0, "BOM at the start of a new file");
});

test("plain additions stay clean: spaces, trailing spaces, non-ASCII text in comments, no final newline", () => {
  assert.deepEqual(run({ "p1.sha256": BASE }, { "p1.sha256": BASE + S2 + `${B}  relock1/d.dat   \n# หมายเหตุ ไทย — note 注\n` }), []);
  assert.deepEqual(run({ "p1.sha256": BASE }, { "p1.sha256": BASE + S2 + `${B}  relock1/d.dat` }), []);
});

test("characters already in the base are not re-judged (only added lines)", () => {
  const base = S1 + `${A}  d.dat\r\n`;
  assert.deepEqual(run({ "p1.sha256": base }, { "p1.sha256": base + S2 + `${B}  relock1/d.dat\n` }), []);
});
