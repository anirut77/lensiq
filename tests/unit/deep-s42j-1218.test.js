"use strict";
// tests/unit/deep-s42j-1218.test.js — slot S42j, owner entry 177 (standing approval 173 for import-count locks): deep/ re-imported
// with a third replacement layer, content/deep/fix4/batch4-r08.jsonl (the 9 batch-4 rows rejected as R08-unsafe in S42g / S42h,
// rewritten by Codex). Written and locked BEFORE the import (~/LENSIQ-field/evals/deep-s42j-1218/, evals-locks/deep-s42j-1218.sha256).
// R01-R14 and --strict are not loosened; the S42h procedure is unchanged apart from the extra layer. No row text in this file.
//
// The import, reproducible (read-only copies of ~/Desktop/LENSIQ-review/content/deep/ in a scratch folder X, as in S42h):
//   cp content/deep/*-all.jsonl X/base/
//   cp content/deep/fix/{tarot,birth,palm,zodiac}-devnotes.jsonl X/fix/
//   cp content/deep/fix3/*.jsonl X/fix3/
//   cp content/deep/fix4/batch4-r08.jsonl X/fix4/
//   node tools/deep-layers.mjs --in X/base --layer X/fix --layer X/fix3 --layer X/fix4 --out X/merged
//   node tools/deep-import.mjs --in X/merged --strict --partial --out deep --rejects-tsv ux/deep-rejects-batch6.tsv
//   J1 counts of this import per system, total, rejected rows by rule, missing coverage keys
//   J2 the 9 fix4 ids: 6 are committed now, the 3 still refused by the site filter are listed in the manifest as R08-unsafe only
//   J3 the committed fix4 rows pass the importer with --strict (0 row errors) and every text passes the site filters
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const ROOT = path.join(__dirname, "..", "..");
const DEEP = path.join(ROOT, "deep");
const D = () => import(pathToFileURL(path.join(ROOT, "tools", "deep-import.mjs")).href);
// relock1 (S42l, owner entries 173 / 179 / 180 / 182): the sixteen importer systems
const ALL = ["tarot", "birthday", "zodiac", "palm", "face", "astro", "compat", "iching", "pet", "taksa", "lek7", "dream", "luckycolor", "lifegraph",
  "planner", "numbers"];
const FIX4 = ["astro.sun.11.love.na", "astro.day.house.5.work.na", "iching.57.work.na", "pet.up.study.na", "pet.curious.study.na", "pet.rat.study.na",
  "taksa.tk.boriwan.8.love.na", "taksa.tk.det.4.overview.na", "taksa.tk.kalakini.5.money.na"];
// relock1 (S42l, owner entries 180 / 182): fix5 rewrites the three rows fix4 left R08-unsafe; none stays rejected
const STILL_R08 = [];

const json = rel => JSON.parse(fs.readFileSync(path.join(DEEP, rel), "utf8"));
const INDEX = json("index.json"), MAN = json("manifest.json");
function committed() {
  const rows = [];
  for (const [system, L] of Object.entries(INDEX.files)) for (const [lang, A] of Object.entries(L)) for (const [area, f] of Object.entries(A)) {
    const j = json(f.replace(/\?.*$/, ""));
    for (const [id, o] of Object.entries(j.items)) for (const [ori, r] of Object.entries(o)) rows.push({ system, item_id: id, area, orientation: ori, lang, ...r });
  }
  return rows;
}
const ROWS = committed();
const textsOf = r => [r.why, ...r.deep_points, r.time_hint, ...r.actions, ...r.question_hooks];

test("J1 counts of this import", () => {
  assert.deepEqual(Object.keys(INDEX.files), ALL);
  const count = s => ROWS.filter(r => r.system === s).length;
  // relock1 (S42l, standing approval owner entry 173): the counts of the S42l import
  // relock2 (S42m, owner entry 183 + standing approval 173): the counts of the S42m import (24 compat / pet re-id rows accepted)
  // relock3 (S42p, standing approval owner entry 173; fix6 of owner entry 184): the counts of the S42p import
  assert.deepEqual(ALL.map(count), [1092, 56, 84, 267, 348, 207, 147, 210, 153, 384, 63, 324, 99, 96, 252, 624]);
  assert.equal(ROWS.length, 4406);
  assert.equal(MAN.totals.rows, 4406);
  assert.equal(MAN.import.rejected.length, 0);
  const byRule = {};
  for (const x of MAN.import.rejected) for (const r of x.rules) byRule[r] = (byRule[r] || 0) + 1;
  assert.deepEqual(byRule, {});
  assert.equal(MAN.import.missing.length, 33);
  const have = new Set(ROWS.map(r => r.row_id));
  for (const x of MAN.import.rejected) assert.ok(!have.has(x.row_id), "rejected but committed: " + x.row_id);
});

test("J2 the 9 fix4 ids: committed, or listed as R08-unsafe", () => {
  const have = new Set(ROWS.map(r => r.row_id)), rej = new Map(MAN.import.rejected.map(x => [x.row_id, x.rules]));
  for (const id of FIX4) {
    if (STILL_R08.includes(id)) {
      assert.ok(!have.has(id), id + " not committed");
      assert.deepEqual(rej.get(id), ["R08-unsafe"], id);
    } else {
      assert.ok(have.has(id), id + " committed");
      assert.ok(!rej.has(id), id + " not listed as rejected");
    }
  }
});

test("J3 the committed fix4 rows pass --strict and the site filters", async () => {
  const d = await D(), kb = d.loadKB();
  const rows = ROWS.filter(r => FIX4.includes(r.row_id));
  // relock1 (S42l): all 9 fix4 ids are committed
  assert.equal(rows.length, 9);
  const res = d.validate(rows.map((r, i) => ({ row: r, file: "deep", line: i + 1 })), { strict: true });
  assert.deepEqual(res.errors.filter(e => e.rule !== "R05-coverage").map(e => e.rule + " " + e.row_id), []);
  for (const r of rows) for (const t of textsOf(r)) {
    assert.ok(!kb.filters.hardLimit(t), r.row_id);
    assert.ok(kb.filters.isSafe(t), r.row_id);
  }
});
