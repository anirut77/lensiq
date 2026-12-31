"use strict";
// tests/unit/deep-s42m-1219.test.js — slot S42m, OWNER APPROVED entry 183 (2026-12-19, parked 156 option ก), standing approval 173
// for import counts: compat and pet accept the full key-path ids of Codex fix5 (content/deep/fix5/{pet,compat}-reid-map.tsv), so
// the 24 re-id rows (pet 18, compat 6) that S42l left rejected as R02-item are committed. Written and locked BEFORE the tool
// change and the import (~/LENSIQ-field/evals/deep-s42m-1219/, evals-locks/deep-s42m-1219.sha256). R01-R14 and --strict are not
// loosened; the importer rules of the other fourteen systems are unchanged. No row text in this file.
//
// The import: the S42l procedure unchanged (command sequence in tests/unit/deep-s42l-1219.test.js), rejects list
// ux/deep-rejects-batch9.tsv.
//   M1 compat / pet use the qualified-id rule of batch 5 with the groups of their KB tables: compat CAT.money / CAT.work, pet
//      species.dog / NAMES.dog, coat.brown / eyes.brown, ears.round / face.round are valid; the bare forms stay R02-ambiguous;
//      a qualified form the KB does not hold is R02-item; id counts compat 49, pet 51; the other systems' ids unchanged
//   M2 the committed deep/: compat 147, pet 153 (the 24 re-id rows in, none listed rejected), 4421 rows, 15 rejected by rule,
//      17 missing keys; no committed row on a bare ambiguous id
//   M3 the fourteen other systems' files are byte-identical to the S42l import (digest per system)
//   M4 the committed compat / pet rows pass the CLI with --strict and the site filters; deep/ total within 11.5 MiB and the
//      per-file caps of S42a D12; fortune-deep.js still draws nothing for compat / pet
// (rebased on main 3a483694 as branch deep-s42o2-1219: this lock keeps every S42p relock2 assertion and adds the S42o ones;
//   the unmerged branch deep-s42o-1219 had them as relock1)
// RE-LOCK relock3 (2026-12-19, slot S42o deep-s42o-1219, OWNER-APPROVED: owner inbox entry 183, phase 2: compat and pet wired through
//   their pages' adapters; ~/LENSIQ-field/evals/deep-s42m-1219/relock3/): M4 fortune-deep.js resolves compat / pet to exactly the
//   indexed file of every area (was null) and the qualified ids reach their exact rows; the rows, filters, size and caps checks are
//   unchanged. Equal or stricter.
// RE-LOCK relock5 (2026-12-20, slot S44b deep-s44b-1220 on main 067d6ead, OWNER APPROVED: owner entry 189 (2026-12-20): EN / ZH deep
//   rows for tarot / birthday / zodiac / palm / face under ?beta=1, per-language R07 table, item_name optional, deep/ cap 17 MiB;
//   ~/LENSIQ-field/evals/deep-s42m-1219/relock5/): M2 Thai counts unchanged (count restricted to th) + EN / ZH counts; rows 4406 -> 7753;
//   rejected 0 -> 347; byRule {} -> R08 / R09 map; missing 33 -> 378. M3 PIN (all languages) tarot 4jtQBNinupWrPNUanT3uSe ->
//   IpEtVLCskprmFfRVVK1pVP, birthday LmsFNjdUjH90twi2hDlrGJ -> knSPjnXQR-z4kG3Wwag-OR, zodiac ItAhicse1ASoUw_YAByIlY ->
//   cbWGhsBz9iX4MeKiwcWRJP, palm NvxtWu63CH3fLr98GXBy0Z -> 9eqOb8q7L67MiHd9q25bQa, face BlTj0Ac8wzfWvMFsXha9J1 -> TUnW7-Khb3V72BNOHRK2lB
//   (Thai files byte-identical: deep-s44b B3). M4 cap 11.5 MiB -> 17 MiB exactly.
// RE-LOCK relock6 (2026-12-20, slot S44c deep-s44b-1220 rebuilt on main 38dd8df0 (S45 merged), OWNER APPROVED owner entry 189 + Fable
//   content PASS on 45f7a352; ~/LENSIQ-field/evals/deep-s42m-1219/relock6/): M3 PIN (all languages) on main 38dd8df0 (S45 fix7 + S44b EN
//   / ZH): tarot IpEtVLCskprmFfRVVK1pVP -> Y6T0TzAnovcTVIIFJevCvA, palm 9eqOb8q7L67MiHd9q25bQa -> sIlI5xuqxZAJFH9qVHhbGr, face
//   TUnW7-Khb3V72BNOHRK2lB -> hym8z4S-T1sKYEcIQkl5WC, dream rrPwjM8CLAe7w4hLkyrZSc -> SoxMHYZgoodx83j97TPIgu (the S45 relock4 value);
//   birthday / zodiac unchanged from relock5. Digest-only; no count or assertion changed.
// RE-LOCK relock7 (2026-12-20, slot S46 deep-s46-1220 on main 0b99931f, owner entry 190 (Codex fixlang, 343 EN / ZH rows rewritten for
//   R08 / R09) + standing approval 173; importer and rules unchanged; ~/LENSIQ-field/evals/deep-s42m-1219/relock7/): M2 rows 7753 -> 7953
//   (Thai unchanged); EN / ZH tarot 888 / 1066 -> 1016 / 1087, birthday 49 / 56 -> 51 / 56, zodiac 73 / 84 -> 74 / 84, palm 226 / 262 ->
//   238 / 266, face 299 / 344 -> 327 / 348; rejected 347 -> 149; byRule R08 / R09 map -> {R04-replace-orphan 2, R08-unsafe 132, R07-deep
//   6, R07-action 3, R09-finance 2, R09-purchase 3, R08-hardlimit 2, R09-medical 1} (R07 of rewritten rows under the unchanged EN / ZH
//   table; 2 fixlang ids naming no base row); missing 378 -> 184. M3 digests (all languages): tarot Y6T0TzAnovcTVIIFJevCvA ->
//   SGUNRLUQF7fV3CNR3d22Gx, birthday knSPjnXQR-z4kG3Wwag-OR -> IE7Da1dDVW6fhmGPuOMnWE, zodiac cbWGhsBz9iX4MeKiwcWRJP ->
//   Nec2BwxLRnxy4NiVS5aZdL, palm sIlI5xuqxZAJFH9qVHhbGr -> 0vOja3zIRy498KmkNqkIxp, face hym8z4S-T1sKYEcIQkl5WC -> Wso3TR4P1NZH8RDUOYjJrJ
//   (the other systems unchanged). Count / digest only.
// RE-LOCK relock8 (2026-12-21, slot S47 deep-s47-1221 on main ec17c422, OWNER APPROVED owner entry 191 (2026-12-21): new system compatn,
//   relation-neutral pair rows, Thai only; ~/LENSIQ-field/evals/deep-s42m-1219/relock8/): ALL + compatn (17, last); M1 kb ids + compatn 49 (the ids
//   of compat); M2 the counts of the S47 import: Thai counts + compatn 136 (the other 16 and EN / ZH unchanged), rows 7953 -> 8089, rejected 149 ->
//   160, byRule R08-unsafe 132 -> 137, R07-deep 6 -> 7, + R02-ambiguous 6, missing 184 -> 195, still no compat / pet row rejected; M3 PIN + compatn
//   (the 14 pins unchanged). Equal or stricter.
// RE-LOCK relock9 (2026-12-21, slot S48 deep-s48-1221 on main 6aa158cd, owner entries 192 / 193 + standing approval 173: Codex fix8 / fixlang2 /
//   fixlang3 import, ~/LENSIQ-field/evals/deep-s42m-1219/relock9/): M2 the counts of the S48 import: Thai counts unchanged, compatn 136 -> 142, EN /
//   ZH [[1016, 1087], [51, 56], [74, 84], [238, 266], [327, 348]] -> [[1091, 1088], [56, 55], [84, 84], [267, 267], [348, 348]], rows 8089 -> 8236,
//   rejected 160 -> 32, byRule = the S48 map (R08-unsafe 11, R07-why 1, R02-item 15, R12-dup-exact 21, R02-ambiguous 6), missing 195 -> 50. M3 PIN
//   tarot / birthday / zodiac / palm / face / compatn digests follow the import, the other 11 unchanged.
// RE-LOCK relock10 (2026-12-21, slot S49 deep-s49-1221 on main 2a533c7c, owner entry 195 (approved 2026-12-21): EN / ZH rows for astro / iching /
//   compat / compatn, deep/ cap 17 -> 24 MiB; ~/LENSIQ-field/evals/deep-s42m-1219/relock10/): M2 the counts of the S49 import (rows 9594, rejected
//   96, byRule the S49 map, missing 114); the no-compat / pet-reject check now covers Thai rows (the new EN / ZH compat rows go through the importer
//   like every EN / ZH row; 20 rejected); M3 PIN astro / iching / compatn all-language digests follow the import (+ EN / ZH files), the others
//   unchanged; M4 size cap 17 -> 24 MiB.
// RE-LOCK relock11 (2026-12-22, slot S52 deep-s52-1222 on main 599d4729, OWNER APPROVED owner entry 196: Codex dream EN / ZH rows + fix9 (parked 167
//   items 1, 2, 4, 5, 6); ~/LENSIQ-field/evals/deep-s42m-1219/relock11/): M2 the counts of the S52 import: Thai compatn 142 -> 147 (fix9), tarot EN /
//   ZH 1092 / 1092 and birthday ZH 56 (fix9), rows 9594 -> 10212, rejected 96 -> 120, by rule as imported, missing 114 -> 144; M3 PIN tarot /
//   birthday / dream / compatn follow the import (tarot / birthday EN / ZH and compatn Thai: fix9; dream: + EN / ZH), the other ten unchanged.
// RE-LOCK relock12 (2026-12-22, slot S54 deep-s54-1222 on main c7a87d05, OWNER APPROVED owner entry 198 (parked 172, 2026-12-22): feng shui deep
//   system 18, Thai only; caps: feng shui files 1.5 MB / 250 KiB gzip, others unchanged, total 32 MiB;
//   ~/LENSIQ-field/evals/deep-s42m-1219/relock12/): M1 / M2 ALL + fengshui (M1 its 541 KB ids) and the S54 counts (fengshui Thai 1596, rows 11808,
//   rejected 138, byRule + R08-unsafe 16, R08-hardlimit 3, R09-medical 1, R07-deep 1, missing 171); M3 PIN + fengshui MQs55KComSWsCFiC6R9uI5, the
//   other digests unchanged; M4 per-file cap split (fengshui files 1.5 MB raw / 250 KiB gzip, all other files 600 KiB / 150 KiB unchanged), total 24
//   -> 32 MiB.
// RE-LOCK relock13 (2026-12-22, slot S56 deep-s56-1222 on main dc0414d8, owner entry 199: EN / ZH deep rows for pet, taksa, lek7 and numbers
//   (partial) under ?beta=1, fourteen systems with EN / ZH; ~/LENSIQ-field/evals/deep-s42m-1219/relock13/): M2 counts of the S56 import (rows 13688,
//   rejected 196, byRule = the S56 map with R13-foreign / R12-dup-near / R07-time / R09-certainty: existing rules, missing 799; compat / pet re-id
//   assertions unchanged); M3 PIN taksa / lek7 / numbers all-language digests follow the import (+ their EN / ZH files; Thai files unchanged, pinned
//   in deep-s56-1222 T2), the others unchanged.
// RE-LOCK relock14 (2026-12-22, slot S57 deep-s57-1222 on main f17e1802, coordinator brief S57, Fable content PASS on lang-team/: team EN / ZH for
//   planner, luckycolor, lifegraph, numbers gaps + feng shui fix10 / new3 under ?beta=1; ~/LENSIQ-field/evals/deep-s42m-1219/relock14/): M2 Thai
//   fengshui 1596 -> 1623 (fix10 + new3), rows 13688 -> 15107, rejected 196 -> 178, byRule = the S57 map (the four fengshui rule counts gone),
//   missing 799 -> 274; M3 all-language digests of fengshui (Thai fix10 + new3), numbers (+ team EN / ZH), planner / luckycolor / lifegraph (+ team
//   EN / ZH) follow the S57 import; the other systems unchanged. Nothing loosened.
// RE-LOCK relock15 (2026-12-23, slot S59 deep-s59-1223 on main 50bc02a3, coordinator brief S59, Fable content PASS on the feng shui EN / ZH team
//   files: feng shui (system 18) EN / ZH under ?beta=1, LANGS_OF all eighteen; ~/LENSIQ-field/evals/deep-s42m-1219/relock15/): M2 rows 15107 -> 18353
//   (+ 1623 EN / 1623 ZH feng shui rows; rejected 178, byRule, missing 274 unchanged); M3 the all-language feng shui digest follows the S59 import
//   (Thai files unchanged; every other system unchanged). Nothing loosened.
// RE-LOCK relock16 (2026-12-24, S66 polish, PARKED 177; ~/LENSIQ-field/evals/deep-s42m-1219/relock16/): M3 the all-language feng shui digest
//   follows two one-row content nits in the feng shui EN / ZH files (pin re-pinned to the new exact value; nothing else changed).
// RE-LOCK relock17 (2026-12-24, slot fix10 deep-fix10-1225, branch integ-deep-fix10-1225 on main 2e6cd963, owner entry 212;
//   ~/LENSIQ-field/evals/deep-s42m-1219/relock17/):
//   the pinned counts, reject / gap lists, id sets and digests follow the import of the CTO-written fixes of the batch-21 rejects: rows 18353 ->
//   18502 (+ 149 EN / ZH; every row of main byte-identical, Thai unchanged), rejected 178 -> 26 (EN / ZH 157 -> 5), missing 274 -> 125. Exact
//   values stay exact values.
//   Nothing loosened.
// RE-LOCK relock18 (2026-12-26, lane C deep-bazi-th-1226, branch integ-deep-bazi-th-1226 on main 13ada87e, owner inbox 216;
//   ~/LENSIQ-field/evals/deep-s42m-1219/relock18/):
//   the pinned system lists, counts, row totals, digests and importer sha follow the import of the 154 Thai BaZi rows (system 19, Thai only): rows 18502
//   -> 18656, rows bytes 32336759 -> 32669791 (deep/ files 32789188 bytes, cap 33554432 unchanged); every row of main byte-identical; the importer changed
//   only by the bazi entries (sha 8d547db1 -> bd217845). Exact values stay exact values; no regex, cap or rule changed; nothing loosened. The change
//   itself is locked in tests/unit/deep-bazi-th-1226.test.js. No row text.
// RE-LOCK relock20 (2026-12-26, lane K deep-bazi-enzh-1226, owner inbox 218; ~/LENSIQ-field/evals/deep-s42m-1219/relock20/):
//   the pinned counts, row totals, byte totals, digests and system / language lists follow the import of the 308 English + Chinese BaZi rows (154 EN +
//   154 ZH, system bazi; rows 18656 -> 18964, rows bytes 32669791 -> 33014344, deep/ files 33137689 bytes under the 36 MiB cap); every row of main byte-identical;
//   the importer is unchanged (sha bd217845). Exact values stay exact values; no regex, cap or rule changed; nothing loosened.
//   M2 rows 18964; M3 the digest of bazi (all languages). The change itself is locked in tests/unit/deep-bazi-enzh-1226.test.js. No row text.
// RE-LOCK relock21 (2026-12-27, lane S deep-bazi-enzh-fix1-1227; ~/LENSIQ-field/evals/deep-s42m-1219/relock21/):
//   the per-system digest of bazi (OxST.. -> wxgT..) follows the 12 owner-QA'd BaZi EN / ZH rows.
//   Exact values stay exact values; the importer is unchanged; every other row of deep/ byte-identical; nothing loosened. The change itself is locked
//   in tests/unit/deep-bazi-enzh-fix1-1227.test.js. No row text.
// RE-LOCK relock32 (2026-12-31, lane A integ-train-deep-1231, owner order Tum 31 Dec, PARKED 235; ~/LENSIQ-field/evals/deep-s42m-1219/relock32/):
//   value only: the pinned deep digests / byte totals follow the 168 rows of deep-qa3-1229 (cumulative re-pin patch NEEDS-REPIN-deep-qa3-1229).
//   Exact values stay exact values; no assertion removed, skipped or loosened; no row text.
// RE-LOCK relock33 (2026-12-31, lane A integ-train-deep-b1-1231, owner order Tum 31 Dec; ~/LENSIQ-field/evals/deep-s42m-1219/relock33/):
//   value only: the pinned deep digests / byte totals follow the 10 PASS Thai rows of deep-jan/batch1 (imported --strict --partial --replace).
//   Exact values stay exact values; the 16-byte window, 36 MiB cap and every assertion text unchanged; nothing loosened; no row text.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const zlib = require("node:zlib");
const crypto = require("node:crypto");
const { spawnSync } = require("node:child_process");
const { pathToFileURL } = require("node:url");

const ROOT = path.join(__dirname, "..", "..");
const DEEP = path.join(ROOT, "deep");
const TOOL = path.join(ROOT, "tools", "deep-import.mjs");
const D = () => import(pathToFileURL(TOOL).href);
const DP = require(path.join(ROOT, "fortune-deep.js"));
const AREAS = ["overview", "love", "work", "money", "wellbeing", "family", "study"];
const ALL = ["tarot", "birthday", "zodiac", "palm", "face", "astro", "compat", "iching", "pet", "taksa", "lek7", "dream", "luckycolor", "lifegraph",
  "planner", "numbers", "compatn", "fengshui", "bazi"]; // relock8 (S47, owner entry 191), relock12 (S54, owner entry 198), relock18 (lane C)
const QUALIFIED = { compat: ["CAT.money", "CAT.work"], pet: ["species.dog", "NAMES.dog", "coat.brown", "eyes.brown", "ears.round", "face.round"] };
const BARE = { compat: ["money", "work"], pet: ["brown", "dog", "round"] };

/* ---------------- synthetic rows (benign Thai word salad, deterministic; as deep-s42h / s42l) ---------------- */
const WORDS = ("วางแผน ทบทวน จังหวะ ความตั้งใจ บันทึก สังเกต เป้าหมาย เพื่อนร่วมทาง มุมมอง ข้อตกลง เวลาว่าง สมาธิ หนังสือ บทสนทนา " +
  "ความชัดเจน คำถาม รายการ ลำดับ เรียบง่าย สม่ำเสมอ อบอุ่น เปิดใจ ตารางเวลา ห้องทำงาน แผนสำรอง ความถนัด การฝึก ต้นไม้ ทางเดิน " +
  "ดนตรี ภาพวาด ครอบครัว น้ำใจ รอยยิ้ม กาแฟ ระเบียง สายลม ทะเล ภูเขา ตะเกียง แสงเช้า สมุด ปากกา กระเป๋า จักรยาน สวนหลังบ้าน").split(" ");
function rng(seed) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return () => { h = (h + 0x6d2b79f5) >>> 0; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function salad(seed, min) {
  const r = rng(seed), out = [];
  while ([...out.join(" ")].length < min) out.push(WORDS[Math.floor(r() * WORDS.length)]);
  return out.join(" ");
}
function row(system, item, area) {
  const base = [system, item, area, "na"].join("."), s = base + "|";
  return { system, item_id: item, item_th: "รายการทดสอบ", area, orientation: "na", lang: "th", row_id: base, status: "draft",
    why: salad(s + "why", 60), deep_points: [0, 1, 2, 3].map(i => salad(s + "dp" + i, 70)), time_hint: salad(s + "time", 30),
    actions: [0, 1].map(i => salad(s + "act" + i, 35)), question_hooks: [0, 1].map(i => salad(s + "hook" + i, 25)) };
}
const wrap = rows => rows.map((r, i) => ({ row: r, file: "syn.jsonl", line: i + 1 }));
const nonCoverage = res => res.errors.filter(e => e.rule !== "R05-coverage");

test("M1 compat / pet: the full key-path ids are valid, bare ids stay ambiguous, the other systems' ids unchanged", async () => {
  const d = await D(), kb = d.loadKB();
  // relock8: + compatn (the ids of compat); relock12: + fengshui; relock18: + bazi (38 ids)
  assert.deepEqual(ALL.map(s => kb[s].ids.length), [78, 8, 12, 87, 115, 69, 49, 70, 51, 128, 21, 108, 33, 32, 84, 218, 49, 541, 38]);
  for (const s of ["compat", "pet"]) {
    assert.deepEqual(kb[s].ids.filter(id => QUALIFIED[s].includes(id)).sort(), QUALIFIED[s].slice().sort(), s);
    assert.deepEqual([...kb[s].ambiguous].sort(), BARE[s], s);
    assert.equal(new Set(kb[s].ids).size, kb[s].ids.length, s + ": unique");
  }
  const one = r => nonCoverage(d.validate(wrap([r]), { strict: true })).map(e => e.rule);
  for (const s of ["compat", "pet"]) {
    for (const id of QUALIFIED[s]) assert.deepEqual(one(row(s, id, "overview")), [], s + " " + id);
    for (const id of BARE[s]) {
      const rules = one(row(s, id, "overview"));
      assert.ok(rules.includes("R02-ambiguous") && !rules.includes("R02-item"), s + " " + id);
    }
  }
  for (const [s, id] of [["pet", "eyes.dog"], ["pet", "species.brown"], ["pet", "NAMES.cat"], ["compat", "CAT.love"], ["compat", "S.money"], ["pet", "cat.dog"]]) {
    assert.ok(one(row(s, id, "overview")).includes("R02-item"), s + " " + id);
  }
  // the other ids of compat / pet keep their bare form
  for (const id of ["cat", "black", "tabby", "rat", "secret", "up", "fold"]) assert.ok(kb.pet.index.has(id), id);
  for (const id of ["communication", "values", "daily", "decisions", "longterm", "couple", "team"]) assert.ok(kb.compat.index.has(id), id);
});

/* ---------------- the committed deep/ ---------------- */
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
const REID = r => (QUALIFIED[r.system] || []).includes(r.item_id);

test("M2 the committed deep/: compat / pet re-id rows in; counts; rejects by rule", () => {
  assert.deepEqual(Object.keys(INDEX.files), ALL);
  const count = s => ROWS.filter(r => r.system === s && r.lang === "th").length; // relock5 (S44b): Thai rows; EN / ZH below
  // relock2 (S42p, standing approval owner entry 173; fix6 of owner entry 184): the counts of the S42p import
  // relock8: + compatn; relock12: + fengshui; relock14; relock18: + bazi
  assert.deepEqual(ALL.map(count), [1092, 56, 84, 267, 348, 207, 147, 210, 153, 384, 63, 324, 99, 96, 252, 624, 147, 1623, 154]);
  // relock5 (S44b, OWNER APPROVED entry 189): + the EN / ZH rows of the five systems; the Thai counts above unchanged
  const lc = (s, l) => ROWS.filter(r => r.system === s && r.lang === l).length;
  assert.deepEqual(["tarot", "birthday", "zodiac", "palm", "face"].map(s => [lc(s, "en"), lc(s, "zh")]), [[1092, 1092], [56, 56], [84, 84], [267, 267], [348, 348]]);
  assert.equal(ROWS.length, 18964); // relock11, relock12; relock13 (S56); relock14 (S57); relock15 (S59); relock18: + 154 bazi; relock20
  assert.equal(MAN.totals.rows, 18964); // relock13 (S56); relock14 (S57); relock15 (S59); relock18; relock20
  const reid = ROWS.filter(REID);
  assert.deepEqual([reid.filter(r => r.system === "pet").length, reid.filter(r => r.system === "compat").length], [42, 18]);
  for (const s of ["compat", "pet"]) for (const id of QUALIFIED[s]) assert.ok(ROWS.some(r => r.system === s && r.item_id === id && r.area === "overview"), s + " " + id);
  // relock11, relock12 (+ 18 fengshui); // relock5: EN / ZH rows failing R08 / R09 stay rejected (S46); relock8: + 11 compatn; relock13 (S56); relock14 (S57)
  assert.equal(MAN.import.rejected.length, 26);
  const byRule = {};
  for (const x of MAN.import.rejected) for (const r of x.rules) byRule[r] = (byRule[r] || 0) + 1;
  assert.deepEqual(byRule, { "R09-finance": 4, "R09-purchase": 1, "R02-item": 15, "R12-dup-exact": 20, "R02-ambiguous": 6, "R08-unsafe": 1 }); // relock5, relock8, relock12
  // relock10 (S49): Thai rows only (the new EN / ZH compat rows go through the importer like every other EN / ZH row)
  assert.deepEqual(MAN.import.rejected.filter(x => /^(pet|compat)\./.test(x.row_id) && !/\.(en|zh)$/.test(x.row_id)), [], "no Thai compat / pet row rejected");
  assert.equal(MAN.import.missing.length, 125); // relock11, relock12 (+ 27 fengshui); // relock5: + the EN / ZH coverage gaps; relock8: + 11 compatn keys; relock13 (S56); relock14 (S57)
  const have = new Set(ROWS.map(r => r.row_id));
  for (const x of MAN.import.rejected) assert.ok(!have.has(x.row_id), "rejected but committed: " + x.row_id);
  for (const s of ["compat", "pet"]) for (const r of ROWS.filter(x => x.system === s)) assert.ok(!BARE[s].includes(r.item_id), r.row_id);
});

test("M3 the fourteen other systems' files are byte-identical to the S42l import", () => {
  // relock2 (S42p, 173 / 184): birthday / zodiac / palm / face / dream / numbers digests follow the S42p import (fix6); the other eight unchanged
  // relock4 (S45, 173 / 188): tarot / palm / face / dream digests follow the S45 import (fix7)
  // relock5 (S44b, entry 189) + relock6 (S44c, on main 38dd8df0): all languages; tarot / palm / face = fix7 Thai + EN / ZH, dream = fix7
  const PIN = { tarot: "yEJjS4e0iYi7WVsksm5Yga", birthday: "1E1qwXgWY8_vadOUjxSAmO", zodiac: "20TjmJKmfdUIqBdhx0TaSA", palm: "OFWgvzjdAGvX0z-AWPwpTr",
    face: "pn0B27juDbrmOhLIi6yzOx", astro: "WMf1N-LUAPWXG871UprSOc", iching: "qW2AQ4-hboSSD1bN3MyNgO", taksa: "DOf56nAKXFJWLkPPgzad3L",
    lek7: "tDHHlWcwVGz24jiIX1LvYl", dream: "pwuxaskZIDYHf1AZdSKdCA", luckycolor: "Jxgqv4nYZHqCY-8RdFOoyS", lifegraph: "puquNCuRTEDFZZG77S2TwA",
    planner: "gDkVFsmzWeyoj3kN8lrzpx", numbers: "jHUZa2xJXTn7GsAaMRbCzO", compatn: "NEHxP5y9_6uGEXEfFLzdsB",
    // relock18 (lane C): + bazi; relock8; relock11 (S52); relock12 (S54); relock13 (S56); relock14 (S57): fengshui / numbers / the three
    fengshui: "AymgiBjYwvwk9xeozsFlMe", bazi: "NukECtlXrlPGPOddknPMtC" }; // relock20: bazi with its EN / ZH rows
  const got = {};
  for (const [s, L] of Object.entries(INDEX.files)) {
    if (s === "pet" || s === "compat") continue;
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

test("M4 compat / pet rows pass --strict and the site filters; size; fortune-deep reads compat / pet exactly (relock3)", async () => {
  const d = await D(), kb = d.loadKB();
  const rows = ROWS.filter(r => r.system === "compat" || r.system === "pet");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "deep-s42m-"));
  fs.writeFileSync(path.join(dir, "deep.jsonl"), rows.map(r => JSON.stringify(r)).join("\n") + "\n");
  const o = spawnSync(process.execPath, [TOOL, "--in", dir, "--strict", "--json"], { encoding: "utf8", timeout: 240000 });
  const rep = JSON.parse(o.stdout);
  assert.deepEqual(rep.errors.filter(e => e.rule !== "R05-coverage").map(e => e.rule + " " + e.row_id), []);
  assert.equal(rep.accepted, rows.length);
  for (const r of rows.filter(REID)) for (const t of textsOf(r)) {
    assert.ok(!kb.filters.hardLimit(t), r.row_id);
    assert.ok(kb.filters.isSafe(t), r.row_id);
  }
  let total = 0;
  for (const p of fs.readdirSync(DEEP, { recursive: true })) {
    const f = path.join(DEEP, p);
    if (!fs.statSync(f).isFile()) continue;
    const b = fs.readFileSync(f);
    total += b.length;
    const fs12 = String(p).startsWith("fengshui" + path.sep); // relock12: feng shui files only 1.5 MB raw / 250 KiB gzip (owner entry 198)
    if (String(p).includes(path.sep)) assert.ok(b.length <= (fs12 ? 1500 * 1000 : 600 * 1024) && zlib.gzipSync(b, { level: 9 }).length <= (fs12 ? 250 : 150) * 1024, p);
  }
  assert.ok(total <= 36 * 1024 * 1024, "deep/ total " + total); // relock12 (owner entry 198): 32 MiB; relock5 (OWNER APPROVED entry 189): 17 MiB exactly
  // relock3 (S42o, owner entry 183 phase 2): read now: exactly the indexed file; the qualified ids reach their exact rows
  for (const s of ["compat", "pet"]) for (const a of AREAS) assert.equal(DP.fileOf(INDEX, s, "th", a), INDEX.files[s].th[a], s + " " + a);
  for (const s of ["compat", "pet"]) for (const id of QUALIFIED[s].filter(x => !/^NAMES\./.test(x))) {
    const K = DP.keysOf({ domain: s, items: [{ id, strength: 1 }] });
    const a = AREAS.find(x => K && DP.rowsFor(JSON.parse(fs.readFileSync(path.join(DEEP, DP.fileOf(INDEX, s, "th", x).replace(/\?.*$/, "")), "utf8")), K.keys, () => true, true).length);
    assert.ok(a, s + " " + id + " reaches a row");
    const j = JSON.parse(fs.readFileSync(path.join(DEEP, DP.fileOf(INDEX, s, "th", a).replace(/\?.*$/, "")), "utf8"));
    assert.equal(DP.rowsFor(j, K.keys, () => true, true)[0].item, id, s + " " + id + ": the exact qualified row");
  }
});
