"use strict";
// tests/unit/deep-s42p-1220.test.js — slot S42p, owner entry 184 (Codex fix6), standing approval 173 for import counts.
// Written and locked BEFORE the tool change and the import (~/LENSIQ-field/evals/deep-s42p-1220/, evals-locks/deep-s42p-1220.sha256).
// R01-R14 and --strict are not loosened; the importer is unchanged. No row text in this file.
//
// The import, reproducible (read-only copies of ~/Desktop/LENSIQ-review/content/deep/ in scratch folders X):
//   the S42l folders (base, fix, fix3, fix4, fix5, fix3dupes) as in tests/unit/deep-s42l-1219.test.js, and
//   cp content/deep/fix5/*-reid.jsonl content/deep/fix5/*-reid-map.tsv content/deep/fix6/numbers-pairs.jsonl X/reid/
//   cp content/deep/fix6/numbers-pairs-map.tsv X/reid/numbers-pairs-reid-map.tsv      (its header line is skipped)
//   cp content/deep/fix6/rejects-batch8.jsonl X/fix6rej/
//   cp content/deep/fix6/clean-*.jsonl X/fix6clean/
//   cat content/deep/fix6/dropped.txt X/superseded.txt > X/drop-all.txt
//     superseded.txt: the 12 malformed row ids that rejects-batch8 re-issues under corrected row ids (same text: left in, each
//     pair is an R12 duplicate and the corrected palm rows are rejected): palm.minor.sun.yes / palm.minor.marriage.no /
//     palm.pinky.long / palm.pinky.medium / face.mouth.note.up / face.mouth.lip.lowerFull .social.na, face.chin.narrow.{overview,
//     work,study}.na, face.chin.wide.{overview,work,family}.na
//   node tools/deep-layers.mjs --in X/base --reid X/reid --layer X/fix --layer X/fix3 --layer X/fix4 --layer X/fix5 \
//     --layer X/fix3dupes --add X/fix6rej --layer X/fix6clean --drop X/drop-all.txt --out X/merged
//   node tools/deep-import.mjs --in X/merged --strict --partial --out deep --rejects-tsv ux/deep-rejects-batch10.tsv
// The numbers-pairs re-id map moves the three bare "sum" rows to sum.45 / sum.14 / sum.56 row ids that already hold rows: re-id
// clash, so the bare rows are dropped and the existing rows are kept (not overwritten).
//   P1 tools/deep-layers.mjs: --add (a layer that adds the row ids it does not find), --drop FILE (after every layer), a header
//      line in a re-id map or a drop list is skipped; --layer unchanged
//   P2 the committed deep/: counts per system, nothing rejected, coverage gaps; numbers pair.1-9 and the bare "sum" rows gone,
//      sum.45 / sum.14 / sum.56 kept; the 15 rejects-batch8 rows committed, the 12 superseded ids neither committed nor listed
//   P3 writer / developer wording: the four systems Codex cleaned (birthday, zodiac, palm, pet) hold none of the author-style
//      phrases removed there; no row anywhere names the content bank or a day code (ordinary uses of คลัง, such as stock in a
//      store room or a treasury, stay allowed)
//   P4 size: deep/ total within 11.5 MiB; per-file caps of S42a D12; digests of the six systems fix6 changed
// RE-LOCK relock2 (2026-12-20, slot S44b deep-s44b-1220 on main 067d6ead, OWNER APPROVED: owner entry 189 (2026-12-20): EN / ZH deep
//   rows for tarot / birthday / zodiac / palm / face under ?beta=1, per-language R07 table, item_name optional, deep/ cap 17 MiB;
//   ~/LENSIQ-field/evals/deep-s42p-1220/relock2/): P2 Thai counts unchanged (count restricted to th) + EN / ZH counts; rows 4406 -> 7753;
//   rejected [] -> 347 rows, every one EN / ZH with R08 / R09 rules only; missing 33 -> 378. P4 cap 11.5 MiB -> 17 MiB exactly; PIN (all
//   languages) birthday LmsFNjdUjH90twi2hDlrGJ -> knSPjnXQR-z4kG3Wwag-OR, zodiac ItAhicse1ASoUw_YAByIlY -> cbWGhsBz9iX4MeKiwcWRJP, palm
//   NvxtWu63CH3fLr98GXBy0Z -> 9eqOb8q7L67MiHd9q25bQa, face BlTj0Ac8wzfWvMFsXha9J1 -> TUnW7-Khb3V72BNOHRK2lB; dream / numbers unchanged.
// RE-LOCK relock3 (2026-12-20, slot S44c deep-s44b-1220 rebuilt on main 38dd8df0 (S45 merged), OWNER APPROVED owner entry 189 + Fable
//   content PASS on 45f7a352; ~/LENSIQ-field/evals/deep-s42p-1220/relock3/): P4 PIN (all languages) on main 38dd8df0: palm
//   9eqOb8q7L67MiHd9q25bQa -> sIlI5xuqxZAJFH9qVHhbGr, face TUnW7-Khb3V72BNOHRK2lB -> hym8z4S-T1sKYEcIQkl5WC, dream rrPwjM8CLAe7w4hLkyrZSc
//   -> SoxMHYZgoodx83j97TPIgu (the S45 relock1 value); test title "within 11.5 MiB" -> "within 17 MiB" (the assertion has been 17 MiB
//   since relock2). Digest / title only.
// RE-LOCK relock4 (2026-12-20, slot S46 deep-s46-1220 on main 0b99931f, owner entry 190 (Codex fixlang, 343 EN / ZH rows rewritten for
//   R08 / R09) + standing approval 173; importer and rules unchanged; ~/LENSIQ-field/evals/deep-s42p-1220/relock4/): P2 rows, EN / ZH
//   counts, rejected 347 -> 149, missing 378 -> 184, the allowed rejected-rule pattern /^R0[89]-/ -> /^(R0[789]-|R04-replace-orphan$)/.
//   P4 digests birthday / zodiac / palm / face as in deep-s42m relock7. Count / digest only.
// RE-LOCK relock5 (2026-12-21, slot S47 deep-s47-1221 on main ec17c422, OWNER APPROVED owner entry 191 (2026-12-21): new system compatn,
//   relation-neutral pair rows, Thai only; ~/LENSIQ-field/evals/deep-s42p-1220/relock5/): ALL + compatn (17, last); P2 the counts of the S47 import:
//   Thai counts + compatn 136 (the other 16 and EN / ZH unchanged), rows 7953 -> 8089, rejected 149 -> 160 (the EN / ZH rejects as before + 11 Thai
//   compatn rows under R02-ambiguous / R07 / R08 only), missing 184 -> 195. Equal or stricter.
// RE-LOCK relock6 (2026-12-21, slot S48 deep-s48-1221 on main 6aa158cd, owner entries 192 / 193 + standing approval 173: Codex fix8 / fixlang2 /
//   fixlang3 import, ~/LENSIQ-field/evals/deep-s42p-1220/relock6/): P2 the counts of the S48 import (Thai unchanged, compatn 142, EN / ZH per system,
//   rows 8236, rejected 32: EN / ZH 6, Thai compatn 26, missing 50); the compatn reject-rule pattern WIDENED (listed for Fable): R02-item and
//   R12-dup-exact added (fix8 re-id'd copies of committed rows, CAT.<plain category> not a valid id); the EN / ZH pattern unchanged; P4 PIN digests
//   of birthday / zodiac / palm / face follow the import (fixlang2 / fixlang3), dream / numbers unchanged.
// RE-LOCK relock7 (2026-12-21, slot S49 deep-s49-1221 on main 2a533c7c, owner entry 195 (approved 2026-12-21): EN / ZH rows for astro / iching /
//   compat / compatn, deep/ cap 17 -> 24 MiB; ~/LENSIQ-field/evals/deep-s42p-1220/relock7/): P2 the counts of the S49 import (Thai unchanged, rows
//   9594, rejected 96: EN / ZH 6 -> 70, Thai compatn 26, missing 114); the EN / ZH reject-rule pattern WIDENED (listed for Fable): R02-ambiguous
//   (bare compat / compatn money / work ids in EN / ZH), R10-latin (Latin letters in 4 ZH compat rows) and R14-devnote (18 EN iching line rows)
//   added; P4 cap 17 -> 24 MiB (owner entry 195), digests of the six unchanged.
// RE-LOCK relock8 (2026-12-22, slot S52 deep-s52-1222 on main 599d4729, OWNER APPROVED owner entry 196: Codex dream EN / ZH rows + fix9 (parked 167
//   items 1, 2, 4, 5, 6); ~/LENSIQ-field/evals/deep-s42p-1220/relock8/): P2 the counts of the S52 import: Thai compatn 142 -> 147 (fix9), tarot EN /
//   ZH 1092 / 1092 and birthday ZH 56 (fix9), rows 9594 -> 10212, rejected 96 -> 120 (EN / ZH 70 -> 99 inside the unchanged pattern, Thai compatn 26
//   -> 21), missing 114 -> 144; P4 birthday / dream digests follow the import (birthday ZH: fix9; dream: + EN / ZH), the other four unchanged.
// RE-LOCK relock9 (2026-12-22, slot S54 deep-s54-1222 on main c7a87d05, OWNER APPROVED owner entry 198 (parked 172, 2026-12-22): feng shui deep
//   system 18, Thai only; caps: feng shui files 1.5 MB / 250 KiB gzip, others unchanged, total 32 MiB; ~/LENSIQ-field/evals/deep-s42p-1220/relock9/):
//   P2 ALL + fengshui and the S54 counts (fengshui Thai 1596, rows 11808, rejected 138 = 99 EN / ZH + 21 Thai compatn + 18 Thai fengshui, the
//   fengshui rejects R07 / R08 / R09 only; missing 171); P4 per-file cap split (fengshui files 1.5 MB raw / 250 KiB gzip, all other files 600 KiB /
//   150 KiB unchanged), total 24 -> 32 MiB; the six digests unchanged.
// RE-LOCK relock10 (2026-12-22, slot S56 deep-s56-1222 on main dc0414d8, owner entry 199: EN / ZH deep rows for pet, taksa, lek7 and numbers
//   (partial) under ?beta=1, fourteen systems with EN / ZH; ~/LENSIQ-field/evals/deep-s42p-1220/relock10/): P2 counts of the S56 import (rows 13688,
//   rejected 196, EN / ZH rejects 99 -> 157, missing 799); the EN / ZH reject rule pattern WIDENED by R12-dup-near and R13-foreign (existing rules
//   R12 / R13, first EN / ZH rejects of those classes, owner entry 199 import; listed for Fable); P4 numbers digest follows the import (+ its EN / ZH
//   files; Thai unchanged, pinned in deep-s56-1222 T2), the other five unchanged.
// RE-LOCK relock11 (2026-12-22, slot S57 deep-s57-1222 on main f17e1802, coordinator brief S57, Fable content PASS on lang-team/: team EN / ZH for
//   planner, luckycolor, lifegraph, numbers gaps + feng shui fix10 / new3 under ?beta=1; ~/LENSIQ-field/evals/deep-s42p-1220/relock11/): P2 Thai
//   fengshui 1596 -> 1623, rows 13688 -> 15107, rejected 196 -> 178, the Thai fengshui rejects 18 -> 0 (fix10 replaced all 18; the sum check still
//   covers every reject), missing 799 -> 274; P4 numbers all-language digest follows the S57 import (+ team EN / ZH; Thai unchanged). Nothing
//   loosened.
// RE-LOCK relock12 (2026-12-23, slot S59 deep-s59-1223 on main 50bc02a3, coordinator brief S59, Fable content PASS on the feng shui EN / ZH team
//   files: feng shui (system 18) EN / ZH under ?beta=1, LANGS_OF all eighteen; ~/LENSIQ-field/evals/deep-s42p-1220/relock12/): P2 rows 15107 -> 18353
//   (+ 1623 EN / 1623 ZH feng shui rows; rejected 178, missing 274 and every reject group unchanged). Nothing loosened.
// RE-LOCK relock13 (2026-12-24, slot fix10 deep-fix10-1225, branch integ-deep-fix10-1225 on main 2e6cd963, owner entry 212;
//   ~/LENSIQ-field/evals/deep-s42p-1220/relock13/):
//   the pinned counts, reject / gap lists, id sets and digests follow the import of the CTO-written fixes of the batch-21 rejects: rows 18353 ->
//   18502 (+ 149 EN / ZH; every row of main byte-identical, Thai unchanged), rejected 178 -> 26 (EN / ZH 157 -> 5), missing 274 -> 125. Exact
//   values stay exact values.
//   Nothing loosened.
// RE-LOCK relock14 (2026-12-26, lane C deep-bazi-th-1226, branch integ-deep-bazi-th-1226 on main 13ada87e, owner inbox 216;
//   ~/LENSIQ-field/evals/deep-s42p-1220/relock14/):
//   the pinned system lists, counts, row totals, digests and importer sha follow the import of the 154 Thai BaZi rows (system 19, Thai only): rows 18502
//   -> 18656, rows bytes 32336759 -> 32669791 (deep/ files 32789188 bytes, cap 33554432 unchanged); every row of main byte-identical; the importer changed
//   only by the bazi entries (sha 8d547db1 -> bd217845). Exact values stay exact values; no regex, cap or rule changed; nothing loosened. The change
//   itself is locked in tests/unit/deep-bazi-th-1226.test.js. No row text.
// RE-LOCK relock16 (2026-12-26, lane K deep-bazi-enzh-1226, owner inbox 218; ~/LENSIQ-field/evals/deep-s42p-1220/relock16/):
//   the pinned counts, row totals, byte totals, digests and system / language lists follow the import of the 308 English + Chinese BaZi rows (154 EN +
//   154 ZH, system bazi; rows 18656 -> 18964, rows bytes 32669791 -> 33014344, deep/ files 33137689 bytes under the 36 MiB cap); every row of main byte-identical;
//   the importer is unchanged (sha bd217845). Exact values stay exact values; no regex, cap or rule changed; nothing loosened.
//   P2 rows 18964. The change itself is locked in tests/unit/deep-bazi-enzh-1226.test.js. No row text.
// RE-LOCK relock26 (2026-12-31, lane A integ-train-deep-1231, owner order Tum 31 Dec, PARKED 235; ~/LENSIQ-field/evals/deep-s42p-1220/relock26/):
//   value only: the pinned deep digests / byte totals follow the 168 rows of deep-qa3-1229 (cumulative re-pin patch NEEDS-REPIN-deep-qa3-1229).
//   Exact values stay exact values; no assertion removed, skipped or loosened; no row text.
// RE-LOCK relock27 (2026-12-31, lane A integ-train-deep-b1-1231, owner order Tum 31 Dec; ~/LENSIQ-field/evals/deep-s42p-1220/relock27/):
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

const ROOT = path.join(__dirname, "..", "..");
const DEEP = path.join(ROOT, "deep");
const LAYERS = path.join(ROOT, "tools", "deep-layers.mjs");
const ALL = ["tarot", "birthday", "zodiac", "palm", "face", "astro", "compat", "iching", "pet", "taksa", "lek7", "dream", "luckycolor", "lifegraph",
  "planner", "numbers", "compatn", "fengshui", "bazi"]; // relock14 (lane C), relock5 (S47, owner entry 191), relock9 (S54, owner entry 198)
const line = (id, t) => JSON.stringify({ row_id: id, why: t });
const run = args => spawnSync(process.execPath, [LAYERS, ...args], { encoding: "utf8", timeout: 120000 });

test("P1 deep-layers --add, --drop and header lines", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "deep-s42p-")), B = path.join(dir, "base"), A = path.join(dir, "add"), C = path.join(dir, "clean");
  const R = path.join(dir, "reid"), OUT = path.join(dir, "out"), DROP = path.join(dir, "drop.txt");
  for (const d of [B, A, C, R]) fs.mkdirSync(d);
  fs.writeFileSync(path.join(B, "s-all.jsonl"), [line("s.a", "a0"), line("s.b", "b0"), line("s.c", "c0"), line("s.c", "c1"), line("s.d", "d0"), line("s.e", "e0")].join("\n") + "\n");
  // re-id map with a header line; s.e -> s.d clashes (kept), s.e dropped
  fs.writeFileSync(path.join(R, "s-reid-map.tsv"), "old_row_id\tnew_row_id\tfile:line\ns.e\ts.d\tkb.js:1\n");
  fs.writeFileSync(path.join(R, "s-x.jsonl"), line("s.d", "t-clash") + "\n");
  // --add: replaces s.a, adds s.n (own file), a conflict for s.q (two rows) is neither added nor applied
  fs.writeFileSync(path.join(A, "fix.jsonl"), [line("s.a", "t-a1"), line("s.n", "t-n"), line("s.q", "t-q1"), line("s.q", "t-q2")].join("\n") + "\n");
  // a plain layer after it: s.n can be replaced now; s.z is an orphan (never added by --layer)
  fs.writeFileSync(path.join(C, "c.jsonl"), [line("s.n", "t-n2"), line("s.z", "t-z")].join("\n") + "\n");
  // drop list with a header line: s.c (both lines) dropped, s.y not found
  fs.writeFileSync(DROP, "row_id\treason\ns.c\tpositional only\ns.y\tgone\n");
  const o = run(["--in", B, "--reid", R, "--add", A, "--layer", C, "--drop", DROP, "--out", OUT, "--json"]);
  assert.equal(o.status, 0, o.stderr);
  const rep = JSON.parse(o.stdout);
  assert.deepEqual(fs.readdirSync(OUT).sort(), ["fix.jsonl", "s-all.jsonl", "s-x.jsonl"]);
  const read = f => fs.readFileSync(path.join(OUT, f), "utf8").split("\n").filter(Boolean);
  assert.deepEqual(read("s-all.jsonl"), [line("s.a", "t-a1"), line("s.b", "b0"), line("s.d", "d0")]);
  assert.deepEqual(read("fix.jsonl"), [line("s.n", "t-n2")]);
  assert.deepEqual(read("s-x.jsonl"), []);
  assert.deepEqual([rep.reid.maps, rep.reid.dropped, rep.reid.clash, rep.reid.orphan], [1, 1, ["s.d"], []]);
  assert.deepEqual([rep.layers[0].replaced, rep.layers[0].added, rep.layers[0].conflicts, rep.layers[0].orphans], [1, ["s.n"], ["s.q"], []]);
  assert.deepEqual([rep.layers[1].replaced, rep.layers[1].orphans, rep.layers[1].added], [1, ["s.z"], undefined]);
  assert.deepEqual(rep.drop, { listed: 2, dropped: 2, missing: ["s.y"] });
  for (const t of ["a0", "t-a1", "t-n", "t-q1", "t-clash", "t-z"]) assert.ok(!o.stdout.includes("\"" + t + "\""), "row text: " + t);
  // an added row whose file name is also a base file name is refused
  fs.writeFileSync(path.join(A, "s-all.jsonl"), line("s.m", "t-m") + "\n");
  assert.notEqual(run(["--in", B, "--add", A, "--out", OUT]).status, 0);
  assert.equal(run(["--in", B, "--layer", C, "--out", OUT, "--drop"]).status, 2, "--drop without a file");
  assert.equal(run(["--in", B, "--layer", C, "--out", OUT, "--drop", path.join(dir, "none.txt")]).status, 2, "--drop with a missing file");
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
const FIX = ["palm.life.short.work.na", "palm.minor.sun.yes.study.na", "palm.minor.marriage.no.family.na", "palm.minor.bracelet.no.money.na",
  "palm.pinky.long.family.na", "palm.pinky.medium.family.na", "face.mouth.note.up.family.na", "face.mouth.lip.lowerFull.family.na",
  "face.chin.pointed.overview.na", "face.chin.broad.overview.na", "face.chin.pointed.work.na", "face.chin.broad.work.na", "face.chin.broad.family.na",
  "face.chin.pointed.study.na", "dream.sym.ex.overview.na"];
const SUPERSEDED = ["palm.minor.sun.yes.social.na", "palm.minor.marriage.no.social.na", "palm.pinky.long.social.na", "palm.pinky.medium.social.na",
  "face.mouth.note.up.social.na", "face.mouth.lip.lowerFull.social.na", "face.chin.narrow.overview.na", "face.chin.wide.overview.na",
  "face.chin.narrow.work.na", "face.chin.wide.work.na", "face.chin.wide.family.na", "face.chin.narrow.study.na"];

test("P2 the committed deep/: counts, no rejects, numbers positional rows gone, fix rows in", () => {
  assert.deepEqual(Object.keys(INDEX.files), ALL);
  const count = s => ROWS.filter(r => r.system === s && r.lang === "th").length; // relock2 (S44b): Thai rows; EN / ZH below
  assert.deepEqual(ALL.map(count), [1092, 56, 84, 267, 348, 207, 147, 210, 153, 384, 63, 324, 99, 96, 252, 624, 147, 1623, 154]); // relock5: + compatn; relock9: + fengshui; relock11
  // relock2 (S44b, OWNER APPROVED entry 189): + the EN / ZH rows of the five systems; the Thai counts above unchanged
  const lc = (s, l) => ROWS.filter(r => r.system === s && r.lang === l).length;
  assert.deepEqual(["tarot", "birthday", "zodiac", "palm", "face"].map(s => [lc(s, "en"), lc(s, "zh")]), [[1092, 1092], [56, 56], [84, 84], [267, 267], [348, 348]]);
  assert.equal(ROWS.length, 18964); // relock8, relock9; relock10 (S56); relock11 (S57); relock12 (S59); relock16
  assert.equal(MAN.totals.rows, 18964); // relock10 (S56); relock11 (S57); relock12 (S59); relock16
  // relock8, relock9 (+ 18 fengshui); // relock2: EN / ZH rows failing R08 / R09 stay rejected (S46); relock5: + 11 compatn; relock10 (S56); relock11 (S57)
  assert.equal(MAN.import.rejected.length, 26);
  const enzh = MAN.import.rejected.filter(x => /\.(en|zh)$/.test(x.row_id)), cn = MAN.import.rejected.filter(x => /^compatn\..*\.na$/.test(x.row_id)); // relock5
  assert.equal(enzh.length, 5); assert.equal(cn.length, 21); // relock6, relock7, relock8 (S52), relock10 (S56)
  const fsr = MAN.import.rejected.filter(x => /^fengshui\..*\.na$/.test(x.row_id)); // relock9 (S54): R07 / R08 / R09 only; relock11 (S57): none left
  assert.equal(fsr.length, 0); assert.equal(enzh.length + cn.length + fsr.length, MAN.import.rejected.length);
  assert.ok(fsr.every(x => x.rules.every(r => /^R0[789]-/.test(r))));
  assert.ok(enzh.every(x => x.rules.every(r => /^(R0[789]-|R04-replace-orphan$|R02-ambiguous$|R10-latin$|R14-devnote$|R12-dup-near$|R13-foreign$)/.test(r))));
  // relock7: + R02-ambiguous / R10-latin / R14-devnote; relock10 (S56): + R12-dup-near / R13-foreign
  assert.ok(cn.every(x => x.rules.every(r => /^(R0[78]-|R02-ambiguous$|R02-item$|R12-dup-exact$)/.test(r))), "relock5 / relock6: compatn rejects (+ R02-item / R12-dup-exact)");
  assert.equal(MAN.import.missing.length, 125); // relock8, relock9 (+ 27 fengshui); // relock2: + the EN / ZH coverage gaps; relock5: + 11 compatn keys; relock10 (S56); relock11 (S57)
  // numbers: pair.1-9 (27 rows, dropped.txt) and the three bare "sum" rows are gone; their keys are coverage gaps now
  assert.deepEqual(ROWS.filter(r => r.system === "numbers" && /^(pair\.[1-9]|sum)$/.test(r.item_id)).map(r => r.row_id), []);
  for (const id of ["pair.1", "pair.5", "pair.9", "sum"]) assert.ok(MAN.import.missing.includes("numbers." + id + ".overview.na.th"), id);
  const have = new Set(ROWS.map(r => r.row_id));
  for (const id of ["numbers.sum.45.overview.na", "numbers.sum.14.work.na", "numbers.sum.56.money.na"]) assert.ok(have.has(id), id + " kept");
  for (const id of ["numbers.pair.01.overview.na", "numbers.pair.10.overview.na"]) assert.ok(have.has(id), id + ": two-digit pairs untouched");
  for (const id of FIX) assert.ok(have.has(id), id);
  for (const id of SUPERSEDED) assert.ok(!have.has(id), id);
});

test("P3 writer / developer wording is gone where Codex cleaned it; ordinary words stay allowed", () => {
  const FOUR = ["birthday", "zodiac", "palm", "pet"];
  const AUTHOR = ["โดยไม่วินิจฉัย", "โดยไม่ชี้นำการลงทุน", "ความหมายเดิม", "คำอ่านนี้", "ในคำอ่าน", "รหัส"];
  for (const r of ROWS.filter(x => FOUR.includes(x.system))) {
    const t = textsOf(r).join(" ");
    for (const p of AUTHOR) assert.ok(!t.includes(p), r.row_id + ": " + p);
  }
  // naming the content bank or a day code, anywhere (precise forms only: "stock in the store room" or "treasury" are not matched)
  const BANK = /รหัสวัน|(?:ใช้|อ้าง|อ้างอิง|ตาม)รหัส|คลัง(?:วันเกิด|ความหมาย|ระบุ|นี้|เป็น|ที่|เพื่อ|\s*คือ)|จากคลัง/;
  for (const r of ROWS) assert.doesNotMatch(textsOf(r).join(" "), BANK, r.row_id);
  assert.doesNotMatch("เทียบยอดของในคลังกับใบส่งของ คลังทรัพย์", BANK, "ordinary uses stay allowed");
});

test("P4 size within 17 MiB and the per-file caps; the six changed systems' digests", () => {
  let total = 0;
  for (const p of fs.readdirSync(DEEP, { recursive: true })) {
    const f = path.join(DEEP, p);
    if (!fs.statSync(f).isFile()) continue;
    const b = fs.readFileSync(f);
    total += b.length;
    const fs9 = String(p).startsWith("fengshui" + path.sep); // relock9: feng shui files only 1.5 MB raw / 250 KiB gzip (owner entry 198)
    if (String(p).includes(path.sep)) assert.ok(b.length <= (fs9 ? 1500 * 1000 : 600 * 1024) && zlib.gzipSync(b, { level: 9 }).length <= (fs9 ? 250 : 150) * 1024, p);
  }
  assert.ok(total <= 36 * 1024 * 1024, "deep/ total " + total); // relock9 (owner entry 198): 32 MiB; relock2 (OWNER APPROVED entry 189): 17 MiB exactly
  // relock1 (S45, 173 / 188): palm / face / dream digests follow the S45 import (fix7)
  // relock2 (S44b, entry 189) + relock3 (S44c, on main 38dd8df0): all languages; palm / face = fix7 Thai + EN / ZH, dream = fix7
  const PIN = { birthday: "1E1qwXgWY8_vadOUjxSAmO", zodiac: "20TjmJKmfdUIqBdhx0TaSA", palm: "OFWgvzjdAGvX0z-AWPwpTr", face: "pn0B27juDbrmOhLIi6yzOx",
    dream: "pwuxaskZIDYHf1AZdSKdCA", numbers: "jHUZa2xJXTn7GsAaMRbCzO" }; // relock11 (S57): + team EN / ZH
  const got = {};
  for (const s of Object.keys(PIN)) {
    const L = INDEX.files[s], h = crypto.createHash("sha256");
    for (const l of Object.keys(L).sort()) for (const a of Object.keys(L[l]).sort()) {
      const p = L[l][a].replace(/\?.*$/, "");
      h.update(p + "\0");
      h.update(fs.readFileSync(path.join(DEEP, p)));
    }
    got[s] = h.digest("base64url").slice(0, 22);
  }
  assert.deepEqual(got, PIN);
});
