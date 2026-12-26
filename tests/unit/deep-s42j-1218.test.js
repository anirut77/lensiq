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
// RE-LOCK relock4 (2026-12-20, slot S44b deep-s44b-1220 on main 067d6ead, OWNER APPROVED: owner entry 189 (2026-12-20): EN / ZH deep
//   rows for tarot / birthday / zodiac / palm / face under ?beta=1, per-language R07 table, item_name optional, deep/ cap 17 MiB;
//   ~/LENSIQ-field/evals/deep-s42j-1218/relock4/): J1 Thai counts unchanged (count restricted to th) + EN / ZH counts per system; rows
//   4406 -> 7753; rejected 0 -> 347; byRule {} -> {R08-unsafe 332, R09-finance 18, R08-hardlimit 14, R09-medical 2, R09-purchase 3};
//   missing 33 -> 378.
// RE-LOCK relock5 (2026-12-20, slot S46 deep-s46-1220 on main 0b99931f, owner entry 190 (Codex fixlang, 343 EN / ZH rows rewritten for
//   R08 / R09) + standing approval 173; importer and rules unchanged; ~/LENSIQ-field/evals/deep-s42j-1218/relock5/): J1 rows 7753 -> 7953
//   (Thai unchanged); EN / ZH tarot 888 / 1066 -> 1016 / 1087, birthday 49 / 56 -> 51 / 56, zodiac 73 / 84 -> 74 / 84, palm 226 / 262 ->
//   238 / 266, face 299 / 344 -> 327 / 348; rejected 347 -> 149; byRule R08 / R09 map -> {R04-replace-orphan 2, R08-unsafe 132, R07-deep
//   6, R07-action 3, R09-finance 2, R09-purchase 3, R08-hardlimit 2, R09-medical 1} (R07 of rewritten rows under the unchanged EN / ZH
//   table; 2 fixlang ids naming no base row); missing 378 -> 184. Count-only.
// RE-LOCK relock6 (2026-12-21, slot S47 deep-s47-1221 on main ec17c422, OWNER APPROVED owner entry 191 (2026-12-21): new system compatn,
//   relation-neutral pair rows, Thai only; ~/LENSIQ-field/evals/deep-s42j-1218/relock6/): ALL + compatn (17, last); J1 the counts of the S47 import:
//   Thai counts + compatn 136 (the other 16 and EN / ZH unchanged), rows 7953 -> 8089, rejected 149 -> 160, byRule R08-unsafe 132 -> 137, R07-deep 6
//   -> 7, + R02-ambiguous 6, missing 184 -> 195. Equal or stricter.
// RE-LOCK relock7 (2026-12-21, slot S48 deep-s48-1221 on main 6aa158cd, owner entries 192 / 193 + standing approval 173: Codex fix8 / fixlang2 /
//   fixlang3 import, ~/LENSIQ-field/evals/deep-s42j-1218/relock7/): J1 the counts of the S48 import: Thai counts unchanged, compatn 136 -> 142, EN /
//   ZH [[1016, 1087], [51, 56], [74, 84], [238, 266], [327, 348]] -> [[1091, 1088], [56, 55], [84, 84], [267, 267], [348, 348]], rows 8089 -> 8236,
//   rejected 160 -> 32, byRule = the S48 map (R08-unsafe 11, R07-why 1, R02-item 15, R12-dup-exact 21, R02-ambiguous 6), missing 195 -> 50.
// RE-LOCK relock8 (2026-12-21, slot S49 deep-s49-1221 on main 2a533c7c, owner entry 195 (approved 2026-12-21): EN / ZH rows for astro / iching /
//   compat / compatn, deep/ cap 17 -> 24 MiB; ~/LENSIQ-field/evals/deep-s42j-1218/relock8/): J1 the counts of the S49 import: Thai and the five's EN
//   / ZH unchanged, rows 8236 -> 9594, rejected 32 -> 96, byRule the S49 map (no rule changed), missing 50 -> 114.
// RE-LOCK relock9 (2026-12-22, slot S52 deep-s52-1222 on main 599d4729, OWNER APPROVED owner entry 196: Codex dream EN / ZH rows + fix9 (parked 167
//   items 1, 2, 4, 5, 6); ~/LENSIQ-field/evals/deep-s42j-1218/relock9/): J1 the counts of the S52 import: Thai compatn 142 -> 147 (fix9), tarot EN /
//   ZH 1092 / 1092 and birthday ZH 56 (fix9), rows 9594 -> 10212, rejected 96 -> 120, by rule as imported, missing 114 -> 144.
// RE-LOCK relock10 (2026-12-22, slot S54 deep-s54-1222 on main c7a87d05, OWNER APPROVED owner entry 198 (parked 172, 2026-12-22): feng shui deep
//   system 18, Thai only; caps: feng shui files 1.5 MB / 250 KiB gzip, others unchanged, total 32 MiB;
//   ~/LENSIQ-field/evals/deep-s42j-1218/relock10/): J1 counts of the S54 import: ALL + fengshui (Thai 1596), rows 10212 -> 11808, rejected 120 ->
//   138, byRule + R08-unsafe 16, R08-hardlimit 3, R09-medical 1, R07-deep 1 (all fengshui Thai), missing 144 -> 171. Counts only.
// RE-LOCK relock11 (2026-12-22, slot S56 deep-s56-1222 on main dc0414d8, owner entry 199: EN / ZH deep rows for pet, taksa, lek7 and numbers
//   (partial) under ?beta=1, fourteen systems with EN / ZH; ~/LENSIQ-field/evals/deep-s42j-1218/relock11/): J1 counts of the S56 import: rows 11808
//   -> 13688 (Thai unchanged), rejected 138 -> 196, byRule = the S56 map (+ R13-foreign / R12-dup-near / R07-time / R09-certainty: existing rules),
//   missing 171 -> 799. Counts only.
// RE-LOCK relock12 (2026-12-22, slot S57 deep-s57-1222 on main f17e1802, coordinator brief S57, Fable content PASS on lang-team/: team EN / ZH for
//   planner, luckycolor, lifegraph, numbers gaps + feng shui fix10 / new3 under ?beta=1; ~/LENSIQ-field/evals/deep-s42j-1218/relock12/): J1 Thai
//   fengshui 1596 -> 1623 (fix10 + new3), rows 13688 -> 15107, rejected 196 -> 178, byRule = the S57 map (the four fengshui rule counts gone),
//   missing 799 -> 274. Nothing loosened.
// RE-LOCK relock13 (2026-12-23, slot S59 deep-s59-1223 on main 50bc02a3, coordinator brief S59, Fable content PASS on the feng shui EN / ZH team
//   files: feng shui (system 18) EN / ZH under ?beta=1, LANGS_OF all eighteen; ~/LENSIQ-field/evals/deep-s42j-1218/relock13/): rows 15107 -> 18353 (+
//   1623 EN / 1623 ZH feng shui rows; rejected 178, byRule and missing 274 unchanged: 0 new rejects, no new gap). Nothing loosened.
// RE-LOCK relock14 (2026-12-24, slot fix10 deep-fix10-1225, branch integ-deep-fix10-1225 on main 2e6cd963, owner entry 212;
//   ~/LENSIQ-field/evals/deep-s42j-1218/relock14/):
//   the pinned counts, reject / gap lists, id sets and digests follow the import of the CTO-written fixes of the batch-21 rejects: rows 18353 ->
//   18502 (+ 149 EN / ZH; every row of main byte-identical, Thai unchanged), rejected 178 -> 26 (EN / ZH 157 -> 5), missing 274 -> 125. Exact
//   values stay exact values.
//   Nothing loosened.
// RE-LOCK relock15 (2026-12-26, lane C deep-bazi-th-1226, branch integ-deep-bazi-th-1226 on main 13ada87e, owner inbox 216;
//   ~/LENSIQ-field/evals/deep-s42j-1218/relock15/):
//   the pinned system lists, counts, row totals, digests and importer sha follow the import of the 154 Thai BaZi rows (system 19, Thai only): rows 18502
//   -> 18656, rows bytes 32336759 -> 32669791 (deep/ files 32789188 bytes, cap 33554432 unchanged); every row of main byte-identical; the importer changed
//   only by the bazi entries (sha 8d547db1 -> bd217845). Exact values stay exact values; no regex, cap or rule changed; nothing loosened. The change
//   itself is locked in tests/unit/deep-bazi-th-1226.test.js. No row text.
// RE-LOCK relock16 (2026-12-26, lane K deep-bazi-enzh-1226, owner inbox 218; ~/LENSIQ-field/evals/deep-s42j-1218/relock16/):
//   the pinned counts, row totals, byte totals, digests and system / language lists follow the import of the 308 English + Chinese BaZi rows (154 EN +
//   154 ZH, system bazi; rows 18656 -> 18964, rows bytes 32669791 -> 33014344, deep/ files 33137689 bytes under the 36 MiB cap); every row of main byte-identical;
//   the importer is unchanged (sha bd217845). Exact values stay exact values; no regex, cap or rule changed; nothing loosened.
//   J1 rows 18964. The change itself is locked in tests/unit/deep-bazi-enzh-1226.test.js. No row text.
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
  "planner", "numbers", "compatn", "fengshui", "bazi"]; // relock6 (S47, owner entry 191), relock10 (S54, owner entry 198), relock15 (lane C)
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
  const count = s => ROWS.filter(r => r.system === s && r.lang === "th").length; // relock4 (S44b): Thai rows; EN / ZH below
  // relock1 (S42l, standing approval owner entry 173): the counts of the S42l import
  // relock2 (S42m, owner entry 183 + standing approval 173): the counts of the S42m import (24 compat / pet re-id rows accepted)
  // relock3 (S42p, standing approval owner entry 173; fix6 of owner entry 184): the counts of the S42p import
  // relock6: + compatn; relock10: + fengshui; relock12; relock15: + bazi
  assert.deepEqual(ALL.map(count), [1092, 56, 84, 267, 348, 207, 147, 210, 153, 384, 63, 324, 99, 96, 252, 624, 147, 1623, 154]);
  // relock4 (S44b, OWNER APPROVED entry 189): + the EN / ZH rows of the five systems; the Thai counts above unchanged
  const lc = (s, l) => ROWS.filter(r => r.system === s && r.lang === l).length;
  assert.deepEqual(["tarot", "birthday", "zodiac", "palm", "face"].map(s => [lc(s, "en"), lc(s, "zh")]), [[1092, 1092], [56, 56], [84, 84], [267, 267], [348, 348]]);
  assert.equal(ROWS.length, 18964); // relock9, relock10; relock11 (S56); relock12 (S57); relock13 (S59); relock15: + 154 bazi; relock16
  assert.equal(MAN.totals.rows, 18964); // relock11 (S56); relock12 (S57); relock13 (S59); relock15; relock16
  // relock9, relock10 (+ 18 fengshui); // relock4: EN / ZH rows failing R08 / R09 stay rejected (S46); relock6: + 11 compatn; relock11 (S56); relock12 (S57)
  assert.equal(MAN.import.rejected.length, 26);
  const byRule = {};
  for (const x of MAN.import.rejected) for (const r of x.rules) byRule[r] = (byRule[r] || 0) + 1;
  assert.deepEqual(byRule, { "R09-finance": 4, "R09-purchase": 1, "R02-item": 15, "R12-dup-exact": 20, "R02-ambiguous": 6, "R08-unsafe": 1 }); // relock4, relock6, relock10
  assert.equal(MAN.import.missing.length, 125); // relock9, relock10 (+ 27 fengshui); // relock4: + the EN / ZH coverage gaps; relock6: + 11 compatn keys; relock11 (S56); relock12 (S57)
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
