// tests/unit/omr-intake-watch.test.js — the pure parts of tools/omr-intake-watch.mjs (owner entry 107: the real-sheet
// measurement runs by itself the minute photos land in ~/LENSIQ-field/intake/omr, numbers only). Locked
// (evals-locks/omr-x.sha256, ~/LENSIQ-field/evals/omr-x/relock8/) BEFORE the watcher code. No photo is involved.
//   - photo set stability: a set is ready only when no photo was added, removed or changed size / time for >= 10 s
//   - KEY.csv must have data rows
//   - a state file records each measured photo set by hash: the same set is measured once, a changed set again
//   - the result text is numbers only: per photo a CODE (the file name only when it is a plain code such as xs-001,
//     otherwise 'h' + 8 hex of its sha256), never a file name with a person's name, never an extension or path
// relock9: the 'no path' check looks for a path (/Users, intake/, LENSIQ-field), not every '/' — the counts are written k/n.
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const load = () => import(pathToFileURL(path.join(__dirname, "..", "..", "tools", "omr-intake-watch.mjs")).href);

test("isPhoto / codeOf: only plain codes are shown; any other name becomes a hash prefix", async () => {
  const { isPhoto, codeOf } = await load();
  for (const f of ["xs-001.jpg", "XS-002.JPEG", "a.png", "b.heic", "c.tif"]) assert.ok(isPhoto(f), f);
  for (const f of ["KEY.csv", "README-TH.md", "RESULT-2026.txt", ".DS_Store", "x.pdf"]) assert.ok(!isPhoto(f), f);
  assert.equal(codeOf("xs-001.jpg"), "xs-001");
  assert.equal(codeOf("XS12.png"), "XS12");
  for (const f of ["สมชาย ใจดี.jpg", "somchai-jaidee.jpg", "IMG_20261211_093000.jpg", "นักเรียน 1.png", "../x.jpg"]) {
    const c = codeOf(f);
    assert.match(c, /^h[0-9a-f]{8}$/, f + " -> " + c);
  }
  assert.equal(codeOf("สมชาย ใจดี.jpg"), codeOf("สมชาย ใจดี.jpg"), "stable");
  assert.notEqual(codeOf("a b.jpg"), codeOf("a c.jpg"));
});

test("stability: ready only after 10 s with the same files, sizes and times", async () => {
  const { snapshot, isStable } = await load();
  const f1 = [{ name: "xs-001.jpg", size: 100, mtimeMs: 1 }];
  let s = snapshot(null, f1, 0);
  assert.ok(!isStable(s, 5000));
  s = snapshot(s, f1, 9000); assert.ok(!isStable(s, 9999), "under 10 s");
  assert.ok(isStable(s, 10000), "10 s unchanged");
  s = snapshot(s, [{ name: "xs-001.jpg", size: 200, mtimeMs: 2 }], 11000); assert.ok(!isStable(s, 15000), "a file grew: wait again");
  assert.ok(isStable(s, 21000));
  s = snapshot(s, [{ name: "xs-001.jpg", size: 200, mtimeMs: 2 }, { name: "xs-002.jpg", size: 5, mtimeMs: 3 }], 22000);
  assert.ok(!isStable(s, 30000), "a photo was added: wait again");
  assert.ok(!isStable(snapshot(null, [], 0), 99999), "no photo: never ready");
});

test("KEY.csv rows and the once-per-set state file", async () => {
  const { keyRows, setHash, seen, markDone } = await load();
  assert.equal(keyRows("sheet_file,q1,q2,q3,q4,q5,...\n"), 0);
  assert.equal(keyRows("sheet_file,q1\nxs-001.jpg,ก\n\n# note\nxs-002.jpg,ข\n"), 2);
  const a = setHash([{ name: "xs-001.jpg", sha: "aa" }, { name: "xs-002.jpg", sha: "bb" }]);
  assert.equal(a, setHash([{ name: "xs-002.jpg", sha: "bb" }, { name: "xs-001.jpg", sha: "aa" }]), "order does not matter");
  assert.notEqual(a, setHash([{ name: "xs-001.jpg", sha: "aa" }, { name: "xs-002.jpg", sha: "bc" }]), "a changed photo is a new set");
  let st = { done: [] };
  assert.ok(!seen(st, a));
  st = markDone(st, a, "RESULT-x.txt", "key1");
  assert.ok(seen(st, a)); assert.equal(st.done.length, 1);
  assert.equal(markDone(st, a, "RESULT-y.txt", "key1").done.length, 1, "the same set is recorded once");
  assert.ok(!seen(st, a, "key2"), "a changed KEY.csv measures the same photos again");
});

test("formatResult: numbers and codes only", async () => {
  const { formatResult } = await load();
  const z = { sheets: 1, refused: 0, rows: 20, flagged: 3, clear: 18, clearFl: 2, empty: 2, emptyFl: 2, amb: 2, ambFl: 1, silent: 1, unknownKey: 0 };
  const res = { photos: 2, keyed: 2, all: { ...z, sheets: 2, rows: 40 }, by: { pen: z, pencil: z }, why: { dark: 1 },
    perPhoto: [{ file: "สมชาย ใจดี.jpg", ink: "pen", ...z }, { file: "xs-002.jpg", ink: "pencil", ...z, refused: 1, why: "dark" }] };
  const t = formatResult(res, { at: "2026-12-11T10:00:00Z", set: "0123456789abcdef", exit: 1 });
  assert.ok(!/สมชาย|ใจดี|\.jpe?g|\.png|\/Users|intake\/|LENSIQ-field/i.test(t), "no person's name, no extension, no path: " + t);
  assert.match(t, /\bh[0-9a-f]{8}\b/); assert.match(t, /\bxs-002\b/);
  assert.match(t, /SILENT 1/); assert.match(t, /exit 1/);
  assert.match(t, /pencil/); assert.match(t, /pen\b/);
  assert.match(t, /empty rows flagged 2\/2/);
  assert.ok(t.split("\n").every(l => l.length < 400), "short lines");
});
