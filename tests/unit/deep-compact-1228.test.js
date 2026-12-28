"use strict";
// tests/unit/deep-compact-1228.test.js - lane X part 2 (P3, branch integ-deep-compact-1228): stricter than deep-compact-1227 (which compares
// parsed JSON digests): here the expanded file is written back as TEXT in the plain format and must equal main's committed bytes, for every
// one of the 396 area files. Also: the compact form has no loose rows, is smaller for every file, is deterministic, and deep/ stays plain.
// Synthetic nothing: reads the committed deep/ only; prints nothing; no network.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ROOT = path.join(__dirname, "..", "..");
const DEEP = path.join(ROOT, "deep");
const { expand } = require("../../tools/deep-expand.js");
let tool;
const loadTool = async () => tool || (tool = await import("../../tools/deep-compact.mjs"));
/** the plain (v 1) text format of the importer: head without its closing brace, one item per line @param {any} f */
const plainText = f => {
  const { items, ...head } = f;
  return JSON.stringify(head).slice(0, -1) + ',"items":{\n' + Object.entries(items).map(([id, o]) => JSON.stringify(id) + ":" + JSON.stringify(o)).join(",\n") + "\n}}\n";
};

test("Y1 expand(compact(file)) written as plain text equals the committed bytes, all 396 files", async () => {
  const { compact, serialize, walk } = await loadTool();
  const files = walk(DEEP);
  assert.equal(files.length, 396);
  let rows = 0, equal = 0;
  for (const p of files) {
    const bytes = fs.readFileSync(p);
    const f = JSON.parse(bytes.toString("utf8"));
    assert.equal(Buffer.compare(Buffer.from(plainText(f)), bytes), 0, "the plain text format reproduces the committed file: " + path.relative(DEEP, p));
    const back = expand(JSON.parse(serialize(compact(f))));
    if (Buffer.compare(Buffer.from(plainText(back)), bytes) === 0) equal++;
    for (const o of Object.values(f.items)) rows += Object.keys(o).length;
  }
  assert.equal(equal, 396);
  assert.equal(rows, 18964);
});

test("Y2 every compact file is smaller than its plain file, has no loose row, and compaction is deterministic", async () => {
  const { compact, serialize, walk } = await loadTool();
  let saved = 0, loose = 0;
  for (const p of walk(DEEP)) {
    const bytes = fs.readFileSync(p), f = JSON.parse(bytes.toString("utf8"));
    const c = compact(f), t = serialize(c);
    assert.equal(t, serialize(compact(f)), "deterministic: " + path.relative(DEEP, p));
    assert.ok(Buffer.byteLength(t) < bytes.length, "smaller: " + path.relative(DEEP, p));
    assert.equal(c.v, 2);
    saved += bytes.length - Buffer.byteLength(t);
    loose += c._loose;
  }
  assert.equal(loose, 0);
  assert.equal(saved, 2659676, "the measured saving of lane X (area files only)");
});

test("Y3 expand never changes its input and a second expand is a no-op", async () => {
  const { compact, serialize, walk } = await loadTool();
  for (const p of walk(DEEP).filter((x, i) => i % 11 === 0)) {
    const c = JSON.parse(serialize(compact(JSON.parse(fs.readFileSync(p, "utf8")))));
    const snap = JSON.stringify(c), once = expand(c);
    assert.equal(JSON.stringify(c), snap, "input untouched");
    assert.equal(once.v, 1);
    assert.equal(expand(once), once, "a plain file passes through as it is");
  }
});

test("Y4 deep/ and the loader stay as on main: plain files only, nothing reads the helper", () => {
  const { execFileSync } = require("node:child_process");
  const tracked = execFileSync("git", ["ls-files", "-z", "deep"], { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 26 }).split("\0").filter(Boolean);
  assert.ok(tracked.length >= 396);
  const loader = fs.readFileSync(path.join(ROOT, "fortune-deep.js"), "utf8");
  assert.doesNotMatch(loader, /deep-expand|LensiqDeepExpand/);
});
