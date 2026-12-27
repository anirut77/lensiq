"use strict";
// tests/unit/deep-compact-1227.test.js - lane X, owner entry 221 (code freeze: branch only) + PARKED 215 (compaction after launch).
// The deep/ reading library can shrink by a shape change (v 2: positional rows, a per-file string dictionary, derived row_id/status)
// rebuilt at load time by one shared expander (tools/deep-expand.js). This phase proves the helper and the conversion tool on a COPY;
// the committed deep/ stays plain (v 1) and every existing locked test stays untouched. Locked before the code
// (~/LENSIQ-field/evals/deep-compact-1227/, evals-locks/deep-compact-1227.sha256).
//   X1 every row of every deep/ file survives compact -> serialize -> parse -> expand: the sha256 of each row (and of the file) equals
//      the digest of main's committed text; row count 18964, 398 area files
//   X2 the same through files on disk (the CLI writes a scratch copy; the copy expands to main's rows)
//   X3 measured saving: at least 2,000,000 B on the area files, and every language and every system gets smaller
//   X4 the expander passes a plain v 1 file through unchanged, and rebuilds a row it cannot derive from an {x: row} escape
//   X5 the committed deep/ is unchanged in shape: no v 2 file, nothing wired (no page or script reads the helper yet)
//   X6 the tool refuses to write inside its source dir, and the helper holds no network / eval / storage call
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const crypto = require("node:crypto");
const { execFileSync } = require("node:child_process");

const ROOT = path.join(__dirname, "..", "..");
const DEEP = path.join(ROOT, "deep");
const sha = s => crypto.createHash("sha256").update(s).digest("hex");
const { expand } = require("../../tools/deep-expand.js");
let tool;
async function loadTool() { return tool || (tool = await import("../../tools/deep-compact.mjs")); }

function areaFiles(dir, out) {
  out = out || [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) areaFiles(p, out);
    else if (/[\\/](th|en|zh)[\\/][a-z]+\.json$/.test(p)) out.push(p);
  }
  return out.sort();
}
const rowDigests = f => Object.entries(f.items).flatMap(([id, o]) => Object.entries(o).map(([or, r]) => id + "|" + or + "|" + sha(JSON.stringify(r))));

test("X1 every compacted row expands to main's row, digest for digest", async () => {
  const { compact, serialize } = await loadTool();
  const files = areaFiles(DEEP);
  assert.equal(files.length, 398);
  let rows = 0;
  for (const p of files) {
    const orig = JSON.parse(fs.readFileSync(p, "utf8")), back = expand(JSON.parse(serialize(compact(orig))));
    assert.equal(sha(JSON.stringify(back)), sha(JSON.stringify(orig)), p);
    const a = rowDigests(orig), b = rowDigests(back);
    assert.deepEqual(b, a, p);
    rows += a.length;
  }
  assert.equal(rows, 18964);
});

test("X2 the on-disk scratch copy expands to main's rows", async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "deep-compact-"));
  try {
    execFileSync(process.execPath, [path.join(ROOT, "tools", "deep-compact.mjs"), "--src", DEEP, "--out", tmp], { stdio: "pipe", maxBuffer: 1 << 24 });
    const copies = areaFiles(tmp);
    assert.equal(copies.length, 398);
    for (const c of copies) {
      const rel = path.relative(tmp, c), f = JSON.parse(fs.readFileSync(c, "utf8"));
      assert.equal(f.v, 2, rel);
      assert.equal(sha(JSON.stringify(expand(f))), sha(JSON.stringify(JSON.parse(fs.readFileSync(path.join(DEEP, rel), "utf8")))), rel);
    }
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

test("X3 measured saving: >= 2,000,000 B, every language and system smaller", async () => {
  const out = execFileSync(process.execPath, [path.join(ROOT, "tools", "deep-compact.mjs"), "--src", DEEP], { encoding: "utf8", maxBuffer: 1 << 24 });
  const r = JSON.parse(out);
  assert.ok(r.saved >= 2000000, "saved " + r.saved);
  assert.equal(r.before - r.after, r.saved);
  assert.equal(r.loose_rows, 0);
  const keys = Object.keys(r.groups);
  assert.ok(keys.filter(k => k.startsWith("lang:")).length === 3 && keys.filter(k => k.startsWith("system:")).length === 22);
  for (const k of keys) assert.ok(r.groups[k].after < r.groups[k].before, k);
});

test("X4 plain files pass through; an underivable row rides in the {x} escape", async () => {
  const { compact, serialize } = await loadTool();
  const plain = { v: 1, system: "s", lang: "th", area: "love", rows: 1, status: { draft: 1 }, items: {} };
  assert.equal(expand(plain), plain);
  assert.equal(expand(null), null);
  const row = (n, extra) => Object.assign({
    row_id: "s.a.love.na", status: "draft", item_th: "ก", why: "w" + n, deep_points: ["p", "p"], time_hint: "t", actions: ["a"], question_hooks: ["q"],
  }, extra);
  const odd = row(2, { row_id: "other.id", rev: 3 });
  const f = { v: 1, system: "s", lang: "th", area: "love", rows: 2, status: { draft: 2 }, items: { a: { na: row(1) }, b: { na: odd } } };
  const c = compact(f);
  assert.equal(c._loose, 1);
  assert.deepEqual(c.items.b.na, { x: odd });
  assert.equal(JSON.stringify(expand(JSON.parse(serialize(c)))), JSON.stringify(f));
});

test("X5 the committed deep/ is plain and nothing is wired to the helper", () => {
  for (const p of areaFiles(DEEP)) assert.equal(JSON.parse(fs.readFileSync(p, "utf8")).v, 1, p);
  const skip = /^(node_modules|\.git|tests|tools|evals-locks|docs|deep)$/;
  const hits = [];
  (function scan(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (skip.test(e.name)) continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) scan(p);
      else if (/\.(js|mjs|html)$/.test(e.name) && /deep-expand|LensiqDeepExpand/.test(fs.readFileSync(p, "utf8"))) hits.push(path.relative(ROOT, p));
    }
  })(ROOT);
  assert.deepEqual(hits, []);
});

test("X6 the tool never writes into its source dir; the helper is pure", () => {
  assert.throws(() => execFileSync(process.execPath, [path.join(ROOT, "tools", "deep-compact.mjs"), "--src", DEEP, "--out", path.join(DEEP, "x")], { stdio: "pipe" }));
  assert.equal(fs.existsSync(path.join(DEEP, "x")), false);
  const src = fs.readFileSync(path.join(ROOT, "tools", "deep-expand.js"), "utf8");
  assert.doesNotMatch(src, /\b(fetch|XMLHttpRequest|eval|localStorage|sessionStorage|document|import\()\b|new Function/);
});
