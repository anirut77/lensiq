"use strict";
// tests/unit/deep-s45-1220.test.js — slot S45, owner entry 188 (Codex fix7), standing approval 173 for import outcomes.
// Written and locked BEFORE the import (~/LENSIQ-field/evals/deep-s45-1220/, evals-locks/deep-s45-1220.sha256). R01-R14 and
// --strict are not loosened; the importer and tools/deep-layers.mjs are unchanged. No row text in this file.
//
// The import: the S42p procedure (tests/unit/deep-s42p-1220.test.js header) with one more replacement layer and the fix7 drop list:
//   cp content/deep/fix7/author-words.jsonl content/deep/fix7/rejects-batch9.jsonl X/fix7/
//   cat X/drop-all.txt content/deep/fix7/dropped.txt > X/drop-all7.txt     (its 3 palm ids are already in the S42p list)
//   node tools/deep-layers.mjs <S42p layers> --layer X/fix7 --drop X/drop-all7.txt --out X/merged
//   node tools/deep-import.mjs --in X/merged --strict --partial --out deep --rejects-tsv ux/deep-rejects-batch11.tsv
//   T1 counts unchanged from S42p, nothing rejected
//   T2 the 30 fix7 rows are committed; the author-style phrases fix7 removes are gone from every row
//   T3 digests of every system (tarot / palm / face / dream change; the other twelve keep their S42p bytes)
// RE-LOCK relock1 (2026-12-20, slot S44c deep-s44b-1220 rebuilt on main 38dd8df0 (S45 merged), OWNER APPROVED owner entry 189 + Fable
//   content PASS on 45f7a352; ~/LENSIQ-field/evals/deep-s45-1220/relock1/): T1 Thai counts unchanged (count restricted to th) + EN / ZH
//   counts (tarot 888 / 1066, birthday 49 / 56, zodiac 73 / 84, palm 226 / 262, face 299 / 344); rows 4406 -> 7753; rejected [] -> 347 EN
//   / ZH rows, R08 / R09 only; missing 33 -> 378. T3 PIN (all languages): tarot ZdtTG7r4xDN0gSUJxEYxV2 -> Y6T0TzAnovcTVIIFJevCvA,
//   birthday LmsFNjdUjH90twi2hDlrGJ -> knSPjnXQR-z4kG3Wwag-OR, zodiac ItAhicse1ASoUw_YAByIlY -> cbWGhsBz9iX4MeKiwcWRJP, palm
//   YkCsw7CBsK8tGRxMl8A7Zl -> sIlI5xuqxZAJFH9qVHhbGr, face WEKrb6_SkoKklNrXcQi9Hy -> hym8z4S-T1sKYEcIQkl5WC. T2 unchanged.
// RE-LOCK relock2 (2026-12-20, slot S46 deep-s46-1220 on main 0b99931f, owner entry 190 (Codex fixlang, 343 EN / ZH rows rewritten for
//   R08 / R09) + standing approval 173; importer and rules unchanged; ~/LENSIQ-field/evals/deep-s45-1220/relock2/): T1 rows, EN / ZH
//   counts, rejected 347 -> 149, missing 378 -> 184, the allowed rejected-rule pattern /^R0[89]-/ -> /^(R0[789]-|R04-replace-orphan$)/.
//   T3 digests (all languages): tarot Y6T0TzAnovcTVIIFJevCvA -> SGUNRLUQF7fV3CNR3d22Gx, birthday knSPjnXQR-z4kG3Wwag-OR ->
//   IE7Da1dDVW6fhmGPuOMnWE, zodiac cbWGhsBz9iX4MeKiwcWRJP -> Nec2BwxLRnxy4NiVS5aZdL, palm sIlI5xuqxZAJFH9qVHhbGr ->
//   0vOja3zIRy498KmkNqkIxp, face hym8z4S-T1sKYEcIQkl5WC -> Wso3TR4P1NZH8RDUOYjJrJ. Count / digest only.
// RE-LOCK relock3 (2026-12-21, slot S47 deep-s47-1221 on main ec17c422, OWNER APPROVED owner entry 191 (2026-12-21): new system compatn,
//   relation-neutral pair rows, Thai only; ~/LENSIQ-field/evals/deep-s45-1220/relock3/): ALL + compatn (17, last); T1 Thai counts + compatn 136 (the
//   16 unchanged), rows 7953 -> 8089, rejected 149 -> 160: the 149 EN / ZH rejects as before + 11 Thai compatn rows (R02-ambiguous / R07 / R08 only),
//   missing 184 -> 195; T3 PIN + compatn (the 16 pins unchanged). Equal or stricter.
// RE-LOCK relock4 (2026-12-21, slot S48 deep-s48-1221 on main 6aa158cd, owner entries 192 / 193 + standing approval 173: Codex fix8 / fixlang2 /
//   fixlang3 import, ~/LENSIQ-field/evals/deep-s45-1220/relock4/): T1 the counts of the S48 import (Thai unchanged, compatn 142, rows 8236, rejected
//   32, missing 50); EN / ZH rejects 149 -> 6 (inside the unchanged R07 / R08 / R09 pattern), Thai compatn rejects 11 -> 26 with the pattern WIDENED
//   (listed for Fable): R02-item and R12-dup-exact added; T3 PIN tarot / birthday / zodiac / palm / face / compatn digests follow the import, the
//   other 11 unchanged.
// RE-LOCK relock5 (2026-12-21, slot S49 deep-s49-1221 on main 2a533c7c, OWNER APPROVED owner entry 195 (2026-12-21): EN / ZH rows for astro /
//   iching / compat / compatn; ~/LENSIQ-field/evals/deep-s45-1220/relock5/): T1 Thai counts unchanged, EN / ZH counts of the four added, rows 8236 ->
//   9594, rejected 32 -> 96, EN / ZH rejects 6 -> 70 with the pattern WIDENED (listed for Fable): R02-ambiguous, R10-latin, R14-devnote added;
//   missing 50 -> 114; T3 PIN astro / iching / compat / compatn digests follow the import (Thai files unchanged), the other 13 unchanged.
// RE-LOCK relock6 (2026-12-22, slot S52 deep-s52-1222 on main 599d4729, OWNER APPROVED owner entry 196: Codex dream EN / ZH rows + fix9 (parked 167
//   items 1, 2, 4, 5, 6); ~/LENSIQ-field/evals/deep-s45-1220/relock6/): T1 the counts of the S52 import: Thai compatn 142 -> 147 (fix9), tarot EN /
//   ZH 1092 / 1092 and birthday ZH 56 (fix9), + dream EN / ZH 304 / 303, rows 9594 -> 10212, rejected 96 -> 120 (EN / ZH 70 -> 99 inside the
//   unchanged pattern, Thai compatn 26 -> 21), missing 114 -> 144; T3 PIN tarot / birthday / dream / compatn follow the import, the other 13
//   unchanged.
// RE-LOCK relock7 (2026-12-22, slot S54 deep-s54-1222 on main c7a87d05, OWNER APPROVED owner entry 198 (parked 172, 2026-12-22): feng shui deep
//   system 18, Thai only; caps: feng shui files 1.5 MB / 250 KiB gzip, others unchanged, total 32 MiB; ~/LENSIQ-field/evals/deep-s45-1220/relock7/):
//   T1 ALL + fengshui and the S54 counts (fengshui Thai 1596, rows 11808, rejected 138 = 21 Thai compatn + 18 Thai fengshui (R07 / R08 / R09 only) +
//   the 99 EN / ZH rejects as before, missing 171); T3 PIN + fengshui MQs55KComSWsCFiC6R9uI5, the other digests unchanged.
// RE-LOCK relock8 (2026-12-22, slot S56 deep-s56-1222 on main dc0414d8, owner entry 199: EN / ZH deep rows for pet, taksa, lek7 and numbers (partial)
//   under ?beta=1, fourteen systems with EN / ZH; ~/LENSIQ-field/evals/deep-s45-1220/relock8/): T1 + EN / ZH counts of pet / taksa / lek7 / numbers,
//   rows 13688, rejected 196 (EN / ZH 99 -> 157), the EN / ZH reject rule pattern WIDENED by R12-dup-near / R13-foreign (existing rules; listed for
//   Fable), missing 799; T3 PIN pet / taksa / lek7 / numbers all-language digests follow the import (+ EN / ZH files; Thai unchanged, pinned in
//   deep-s56-1222 T2).
// RE-LOCK relock9 (2026-12-22, slot S57 deep-s57-1222 on main f17e1802, coordinator brief S57, Fable content PASS on lang-team/: team EN / ZH for
//   planner, luckycolor, lifegraph, numbers gaps + feng shui fix10 / new3 under ?beta=1; ~/LENSIQ-field/evals/deep-s45-1220/relock9/): T1 Thai
//   fengshui 1596 -> 1623 (fix10 + new3), numbers EN / ZH 368 -> 617, + planner 252 / 252, luckycolor 99 / 99, lifegraph 96 / 96 EN / ZH, rows 15107,
//   rejected 178, the Thai fengshui rejects 18 -> 0, missing 274; T3 all-language digests of fengshui, numbers, planner, luckycolor, lifegraph follow
//   the S57 import (the other systems unchanged). Nothing loosened.
// RE-LOCK relock10 (2026-12-23, slot S59 deep-s59-1223 on main 50bc02a3, coordinator brief S59, Fable content PASS on the feng shui EN / ZH team
//   files: feng shui (system 18) EN / ZH under ?beta=1, LANGS_OF all eighteen; ~/LENSIQ-field/evals/deep-s45-1220/relock10/): T1 + feng shui EN / ZH
//   1623 / 1623, rows 15107 -> 18353 (Thai counts, rejected 178 and missing 274 unchanged); T3 the all-language feng shui digest follows the S59
//   import (every other system unchanged). Nothing loosened.
// RE-LOCK relock11 (2026-12-24, S66 polish, PARKED 177; ~/LENSIQ-field/evals/deep-s45-1220/relock11/): T3 the all-language feng shui digest
//   follows two one-row content nits in the feng shui EN / ZH files (pin re-pinned to the new exact value; nothing else changed).
// RE-LOCK relock12 (2026-12-24, slot fix10 deep-fix10-1225, branch integ-deep-fix10-1225 on main 2e6cd963, owner entry 212;
//   ~/LENSIQ-field/evals/deep-s45-1220/relock12/):
//   the pinned counts, reject / gap lists, id sets and digests follow the import of the CTO-written fixes of the batch-21 rejects: rows 18353 ->
//   18502 (+ 149 EN / ZH; every row of main byte-identical, Thai unchanged), rejected 178 -> 26 (EN / ZH 157 -> 5), missing 274 -> 125. Exact
//   values stay exact values.
//   Nothing loosened.
// RE-LOCK relock13 (2026-12-26, lane C deep-bazi-th-1226, branch integ-deep-bazi-th-1226 on main 13ada87e, owner inbox 216;
//   ~/LENSIQ-field/evals/deep-s45-1220/relock13/):
//   the pinned system lists, counts, row totals, digests and importer sha follow the import of the 154 Thai BaZi rows (system 19, Thai only): rows 18502
//   -> 18656, rows bytes 32336759 -> 32669791 (deep/ files 32789188 bytes, cap 33554432 unchanged); every row of main byte-identical; the importer changed
//   only by the bazi entries (sha 8d547db1 -> bd217845). Exact values stay exact values; no regex, cap or rule changed; nothing loosened. The change
//   itself is locked in tests/unit/deep-bazi-th-1226.test.js. No row text.
// RE-LOCK relock14 (2026-12-26, lane K deep-bazi-enzh-1226, owner inbox 218; ~/LENSIQ-field/evals/deep-s45-1220/relock14/):
//   the pinned counts, row totals, byte totals, digests and system / language lists follow the import of the 308 English + Chinese BaZi rows (154 EN +
//   154 ZH, system bazi; rows 18656 -> 18964, rows bytes 32669791 -> 33014344, deep/ files 33137689 bytes under the 36 MiB cap); every row of main byte-identical;
//   the importer is unchanged (sha bd217845). Exact values stay exact values; no regex, cap or rule changed; nothing loosened.
//   T1 bazi has 154 EN + 154 ZH rows (new exact line) and the rows are 18964; T3 the digest of bazi covers all languages. The change itself is locked in tests/unit/deep-bazi-
//   enzh-1226.test.js. No row text.
// RE-LOCK relock15 (2026-12-27, lane S deep-bazi-enzh-fix1-1227; ~/LENSIQ-field/evals/deep-s45-1220/relock15/):
//   the per-system digest of bazi (OxST.. -> wxgT..) follows the 12 owner-QA'd BaZi EN / ZH rows.
//   Exact values stay exact values; the importer is unchanged; every other row of deep/ byte-identical; nothing loosened. The change itself is locked
//   in tests/unit/deep-bazi-enzh-fix1-1227.test.js. No row text.
// RE-LOCK relock26 (2026-12-31, lane A integ-train-deep-1231, owner order Tum 31 Dec, PARKED 235; ~/LENSIQ-field/evals/deep-s45-1220/relock26/):
//   value only: the pinned deep digests / byte totals follow the 168 rows of deep-qa3-1229 (cumulative re-pin patch NEEDS-REPIN-deep-qa3-1229).
//   Exact values stay exact values; no assertion removed, skipped or loosened; no row text.
// RE-LOCK relock27 (2026-12-31, lane A integ-train-deep-b1-1231, owner order Tum 31 Dec; ~/LENSIQ-field/evals/deep-s45-1220/relock27/):
//   value only: the pinned deep digests / byte totals follow the 10 PASS Thai rows of deep-jan/batch1 (imported --strict --partial --replace).
//   Exact values stay exact values; the 16-byte window, 36 MiB cap and every assertion text unchanged; nothing loosened; no row text.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const ROOT = path.join(__dirname, "..", "..");
const DEEP = path.join(ROOT, "deep");
const ALL = ["tarot", "birthday", "zodiac", "palm", "face", "astro", "compat", "iching", "pet", "taksa", "lek7", "dream", "luckycolor", "lifegraph",
  "planner", "numbers", "compatn", "fengshui", "bazi"]; // relock13 (lane C), relock3 (S47, owner entry 191), relock7 (S54, owner entry 198)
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
const FIX7 = ["face.zone.lower.family.na", "face.zone.balanced.overview.na", "face.brow.crescent.work.na", "face.mouth.balanced.overview.na",
  "face.brow.note.high.love.na", "face.brow.note.low.work.na", "face.eye.note.wide.work.na", "face.philtrum.short.work.na", "face.chin.balanced.overview.na",
  "face.palace.jie.mid.wellbeing.na", "face.age.44.money.na", "tarot.cups01.money.upright", "tarot.cups07.money.upright", "tarot.m01.money.upright",
  "tarot.swords03.wellbeing.upright", "tarot.swords13.work.upright", "tarot.swords14.money.upright", "tarot.wands07.work.upright",
  "palm.life.short.work.na", "palm.minor.bracelet.no.money.na", "palm.pinky.medium.family.na", "face.mouth.note.up.family.na",
  "face.mouth.lip.lowerFull.family.na", "face.chin.pointed.overview.na", "face.chin.broad.overview.na", "face.chin.pointed.work.na",
  "face.chin.broad.work.na", "face.chin.broad.family.na", "face.chin.pointed.study.na", "dream.sym.ex.overview.na"];

test("T1 Thai counts unchanged from S42p; EN / ZH counts; only EN / ZH R08 / R09 rejects (relock1)", () => {
  assert.deepEqual(Object.keys(INDEX.files), ALL);
  const count = s => ROWS.filter(r => r.system === s && r.lang === "th").length; // relock1 (S44c): the Thai rows, unchanged
  assert.deepEqual(ALL.map(count), [1092, 56, 84, 267, 348, 207, 147, 210, 153, 384, 63, 324, 99, 96, 252, 624, 147, 1623, 154]); // relock3: + compatn; relock7: + fengshui; relock9
  // relock1 (S44c, OWNER APPROVED entry 189): + the EN / ZH rows of the five systems; 347 EN / ZH rows rejected (R08 / R09 only)
  const lc = (s, l) => ROWS.filter(r => r.system === s && r.lang === l).length;
  assert.deepEqual(["tarot", "birthday", "zodiac", "palm", "face"].map(s => [lc(s, "en"), lc(s, "zh")]), [[1092, 1092], [56, 56], [84, 84], [267, 267], [348, 348]]);
  assert.deepEqual(["astro", "iching", "compat", "compatn"].map(s => [lc(s, "en"), lc(s, "zh")]), [[207, 207], [210, 210], [147, 147], [147, 147]]); // relock5
  assert.deepEqual([lc("dream", "en"), lc("dream", "zh")], [321, 321]); // relock6 (S52)
  assert.deepEqual(["pet", "taksa", "lek7", "numbers"].map(s => [lc(s, "en"), lc(s, "zh")]), [[146, 147], [381, 384], [63, 63], [621, 623]]); // relock8 (S56), relock9
  assert.deepEqual(["planner", "luckycolor", "lifegraph"].map(s => [lc(s, "en"), lc(s, "zh")]), [[252, 252], [99, 99], [96, 96]]); // relock9 (S57)
  assert.deepEqual([lc("fengshui", "en"), lc("fengshui", "zh")], [1623, 1623]); // relock10 (S59)
  assert.deepEqual([lc("bazi", "en"), lc("bazi", "zh")], [154, 154]); // relock14
  assert.equal(ROWS.length, 18964); // relock6, relock7; relock8 (S56); relock9 (S57); relock10 (S59); relock14
  assert.equal(MAN.totals.rows, 18964); // relock8 (S56); relock9 (S57); relock10 (S59); relock14
  assert.equal(MAN.import.rejected.length, 26); // relock6, relock7 (+ 18 Thai fengshui); relock3: + 11 Thai compatn rows; relock8 (S56); relock9 (S57)
  const fsr = MAN.import.rejected.filter(x => /^fengshui\..*\.na$/.test(x.row_id)); // relock7 (S54): the Thai fengshui rejects, R07 / R08 / R09 only
  assert.equal(fsr.length, 0); // relock9 (S57): fix10 replaced all 18
  assert.ok(fsr.every(x => x.rules.every(r => /^R0[789]-/.test(r))), "relock7: fengshui rejects");
  const cn = MAN.import.rejected.filter(x => /^compatn\..*\.na$/.test(x.row_id)), enzh = MAN.import.rejected.filter(x => !cn.includes(x) && !fsr.includes(x)); // relock7
  assert.equal(cn.length, 21); // relock4 (S48), relock6 (S52)
  assert.ok(cn.every(x => x.rules.every(r => /^(R0[78]-|R02-ambiguous$|R02-item$|R12-dup-exact$)/.test(r))), "relock3 / relock4: compatn rejects");
  assert.equal(enzh.length, 5); // relock6, relock8
  assert.ok(enzh.every(x => /\.(en|zh)$/.test(x.row_id) &&
    x.rules.every(r => /^(R0[789]-|R04-replace-orphan$|R02-ambiguous$|R10-latin$|R14-devnote$|R12-dup-near$|R13-foreign$)/.test(r)))); // relock5, relock8: widened
  assert.equal(MAN.import.missing.length, 125); // relock6, relock7 (+ 27 fengshui); relock3: + 11 compatn keys; relock8 (S56); relock9 (S57)
});

test("T2 the fix7 rows are committed; the author-style phrases are gone from every row", () => {
  const have = new Set(ROWS.map(r => r.row_id));
  assert.equal(new Set(FIX7).size, 30);
  for (const id of FIX7) assert.ok(have.has(id), id);
  const AUTHOR = ["ความหมายเดิม", "โดยไม่วินิจฉัย", "โดยไม่ชี้นำการลงทุน", "ไม่ใช่การวินิจฉัย"];
  for (const r of ROWS) {
    const t = textsOf(r).join(" ");
    for (const p of AUTHOR) assert.ok(!t.includes(p), r.row_id + ": " + p);
  }
});

test("T3 per-system digests of the S45 import", () => {
  // relock1 (S44c): all languages; tarot / birthday / zodiac / palm / face = the fix7 Thai files + the EN / ZH files
  const PIN = { tarot: "yEJjS4e0iYi7WVsksm5Yga", birthday: "1E1qwXgWY8_vadOUjxSAmO", zodiac: "20TjmJKmfdUIqBdhx0TaSA", palm: "OFWgvzjdAGvX0z-AWPwpTr",
    face: "pn0B27juDbrmOhLIi6yzOx", astro: "WMf1N-LUAPWXG871UprSOc", compat: "jYIdt7rQu582yklvko-CRL", iching: "qW2AQ4-hboSSD1bN3MyNgO",
    pet: "X3yWgtzVlAq_8jgMLvnRHb", taksa: "DOf56nAKXFJWLkPPgzad3L", lek7: "tDHHlWcwVGz24jiIX1LvYl", dream: "pwuxaskZIDYHf1AZdSKdCA",
    luckycolor: "Jxgqv4nYZHqCY-8RdFOoyS", lifegraph: "puquNCuRTEDFZZG77S2TwA", planner: "gDkVFsmzWeyoj3kN8lrzpx", numbers: "jHUZa2xJXTn7GsAaMRbCzO",
    // relock13 (lane C): + bazi; relock3; relock5; relock6: tarot / birthday / dream / compatn; relock7: + fengshui; relock9 (S57)
    compatn: "NEHxP5y9_6uGEXEfFLzdsB", fengshui: "AymgiBjYwvwk9xeozsFlMe", bazi: "NukECtlXrlPGPOddknPMtC" }; // relock14: bazi with its EN / ZH rows
  const got = {};
  for (const [s, L] of Object.entries(INDEX.files)) {
    const h = crypto.createHash("sha256");
    for (const l of Object.keys(L).sort()) for (const a of Object.keys(L[l]).sort()) {
      const p = L[l][a].replace(/\?.*$/, "");
      h.update(p + "\0");
      h.update(fs.readFileSync(path.join(DEEP, p)));
    }
    got[s] = h.digest("base64url").slice(0, 22);
  }
  assert.deepEqual(got, PIN);
});
