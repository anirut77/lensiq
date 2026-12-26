"use strict";
// tests/unit/deep-s42h-1218.test.js — slot S42h, owner entries 173 / 175 / 176: deep/ re-imported with all eleven systems (tarot,
// birthday, zodiac, palm, face + batch 4: astro, compat, iching, pet, taksa, lek7) from the Codex base files and two replacement
// layers (content/deep/fix/*-devnotes.jsonl, then content/deep/fix3/*.jsonl), under --strict --partial. Written and locked
// BEFORE the tool change and the import (~/LENSIQ-field/evals/deep-s42h-1218/, evals-locks/deep-s42h-1218.sha256). The S42a-S42g
// tests stay as locked or take the owner-approved relocks of entry 176 (S42a D9, S42b S6, S42e E5 / E7 / E8 + the build-site
// pattern for lek7); R01-R14 and --strict are not loosened. No row text in this file.
//
// The import, reproducible (read-only copies of ~/Desktop/LENSIQ-review/content/deep/ in a scratch folder X):
//   cp content/deep/*-all.jsonl X/base/            (tarot birth zodiac palm face astro compat iching pet taksa lek7)
//   cp content/deep/fix/{tarot,birth,palm,zodiac}-devnotes.jsonl X/fix/   (fix/face-devnotes.jsonl does not parse: its rows are
//                                                    joined by a literal backslash-n; fix3/face-devnotes.jsonl is its re-save)
//   cp content/deep/fix3/*.jsonl X/fix3/
//   node tools/deep-layers.mjs --in X/base --layer X/fix --layer X/fix3 --out X/merged
//   node tools/deep-import.mjs --in X/merged --strict --partial --out deep --rejects-tsv ux/deep-rejects-batch5.tsv
// (content/deep/fix/*-rejects-*.jsonl are not a layer: 113 of their 139 ids are replaced again by fix3, the coordinator's job
// names fix devnotes + fix3 only.)
//   H1 tools/deep-layers.mjs: layers in order (a later layer wins), one layer holding different rows for one id is a conflict
//      (that layer leaves the id as it was, reported), identical repeats count once, orphans are reported and never added,
//      unreadable lines are reported, lines no layer replaces keep their own bytes (duplicated base ids too), replacement lines
//      are copied verbatim; the report holds ids, files, lines and counts only
//   H2 the importer's manifest also names the coverage gaps that rejected rows leave (the gaps of the accepted rows alone), so
//      every gap of the committed rows is reported (S42a D11 on overview + 2 systems); validate() and the report are unchanged
//   H3 the committed deep/: exactly the eleven systems in index, manifest and on disk, in importer order; counts of this import
//   H4 every committed row passes the importer CLI with --strict (0 row errors); no duplicate row_id / key; every row a draft
//      in Thai with item_th; no developer note; no foreign script in a TH row; the manifest holds no row text
//   H5 shipping: build-site publishes exactly deep/index.json + every indexed file (lek7 included: the approved pattern), never
//      the manifest, nothing for a customer bundle; sw.js / pages / nav.js / lensiq-config.js never name deep/
//   H6 fortune-deep.js reads only its own systems: the six batch-4 systems draw nothing (fileOf null even though indexed); palm /
//      face / other domains give no keys (keysOf null), so the pages draw nothing new
// RE-LOCK relock3 (2026-12-19, slot S42i deep-s42i-1219, OWNER-APPROVED: owner inbox entries 176 / 181, "wire the systems with the S42b pattern";
//   ~/LENSIQ-field/evals/deep-s42h-1218/relock3/): H6 astro / iching / taksa / lek7 resolve to exactly the indexed file and palm / face / astro / iching /
//   taksa / lek7 give exactly their own keys (were null); faceread / compat / pet / petread / lifecal still nothing.
// (rebased on main ad0c1f56 as branch deep-s42n2-1219: this lock keeps every S42m relock4 assertion and adds the S42n ones;
//   the unmerged branch deep-s42n-1219 had them as relock5)
// RE-LOCK relock6 (2026-12-19, slot S42n deep-s42n-1219, OWNER-APPROVED: owner inbox entry 183 (parked 157 option ก: fortune-ai.js in beta on
//   luckycolor / planner, both wired; 3 items per card for palm / face / numbers / taksa); ~/LENSIQ-field/evals/deep-s42h-1218/relock6/): H6 palm /
//   face / taksa keys {pick: 3} (were {one: true}); astro /
//   iching / lek7 stay {one: true}; the same three exact keys. Nothing else changed.
// (rebased on main 3a483694 as branch deep-s42o2-1219: this lock keeps every S42p relock8 assertion and adds the S42o ones;
//   the unmerged branch deep-s42o-1219 had them as relock7)
// RE-LOCK relock9 (2026-12-19, slot S42o deep-s42o-1219, OWNER-APPROVED: owner inbox entry 183, phase 2: compat and pet wired through
//   their pages' adapters; ~/LENSIQ-field/evals/deep-s42h-1218/relock9/): H6 compat / pet resolve to exactly the indexed file (were
//   null) and give exactly the same three keys {one: true} (were null); faceread / petread / lifecal still nothing, plus the near-miss
//   compat-v2. Equal or stricter.
// RE-LOCK relock10 (2026-12-20, slot S44b deep-s44b-1220 on main 067d6ead, OWNER APPROVED: owner entry 189 (2026-12-20): EN / ZH deep
//   rows for tarot / birthday / zodiac / palm / face under ?beta=1, per-language R07 table, item_name optional, deep/ cap 17 MiB;
//   ~/LENSIQ-field/evals/deep-s42h-1218/relock10/): H3 Thai counts unchanged + EN / ZH counts per system (tarot 888 / 1066, birthday 49 /
//   56, zodiac 73 / 84, palm 226 / 262, face 299 / 344; none elsewhere); rows 4406 -> 7753; rejected 0 -> 347 (R08 / R09 only); missing
//   33 -> 378. H4 lang "th" -> th, or en / zh for the five systems with a non-empty item_name free of dev notes; dev-note and script
//   rules per the row's own language (devNote(t, lang), FOREIGN[lang]); item_th still required.
// RE-LOCK relock11 (2026-12-20, slot S46 deep-s46-1220 on main 0b99931f, owner entry 190 (Codex fixlang, 343 EN / ZH rows rewritten for
//   R08 / R09) + standing approval 173; importer and rules unchanged; ~/LENSIQ-field/evals/deep-s42h-1218/relock11/): H3 rows 7753 ->
//   7953 (Thai unchanged); EN / ZH tarot 888 / 1066 -> 1016 / 1087, birthday 49 / 56 -> 51 / 56, zodiac 73 / 84 -> 74 / 84, palm 226 /
//   262 -> 238 / 266, face 299 / 344 -> 327 / 348; rejected 347 -> 149; byRule R08 / R09 map -> {R04-replace-orphan 2, R08-unsafe 132,
//   R07-deep 6, R07-action 3, R09-finance 2, R09-purchase 3, R08-hardlimit 2, R09-medical 1} (R07 of rewritten rows under the unchanged
//   EN / ZH table; 2 fixlang ids naming no base row); missing 378 -> 184. Count-only.
// RE-LOCK relock12 (2026-12-20, slot S46, same change as relock11; ~/LENSIQ-field/evals/deep-s42h-1218/relock12/): format only, the H3
//   byRule line wrapped to the 200-character limit. No value or assertion changed.
// RE-LOCK relock13 (2026-12-21, slot S47 deep-s47-1221 on main ec17c422, OWNER APPROVED owner entry 191 (2026-12-21): new system compatn,
//   relation-neutral pair rows, Thai only; ~/LENSIQ-field/evals/deep-s42h-1218/relock13/): ALL + compatn (17, last); H3 the counts of the S47 import:
//   Thai counts + compatn 136 (the other 16 and EN / ZH unchanged), rows 7953 -> 8089, rejected 149 -> 160, byRule R08-unsafe 132 -> 137, R07-deep 6
//   -> 7, + R02-ambiguous 6, missing 184 -> 195 (11 compatn keys). Equal or stricter.
// RE-LOCK relock14 (2026-12-21, slot S48 deep-s48-1221 on main 6aa158cd, owner entries 192 / 193 + standing approval 173: Codex fix8 / fixlang2 /
//   fixlang3 import, ~/LENSIQ-field/evals/deep-s42h-1218/relock14/): H3 the counts of the S48 import: Thai counts unchanged, compatn 136 -> 142, EN /
//   ZH [[1016, 1087], [51, 56], [74, 84], [238, 266], [327, 348]] -> [[1091, 1088], [56, 55], [84, 84], [267, 267], [348, 348]], rows 8089 -> 8236,
//   rejected 160 -> 32, byRule = the S48 map (R08-unsafe 11, R07-why 1, R02-item 15, R12-dup-exact 21, R02-ambiguous 6), missing 195 -> 50.
// RE-LOCK relock15 (2026-12-21, slot S49 deep-s49-1221 on main 2a533c7c, owner entry 195 (approved 2026-12-21): EN / ZH rows for astro / iching /
//   compat / compatn, deep/ cap 17 -> 24 MiB; ~/LENSIQ-field/evals/deep-s42h-1218/relock15/): H3 the counts of the S49 import: Thai counts and the
//   five's EN / ZH unchanged, + EN / ZH astro 202 / 205, compat 140 / 134, iching 191 / 207, compatn 141 / 138 (owner entry 195; no EN / ZH row
//   elsewhere), rows 9594, rejected 96, byRule the S49 map, missing 114; H4 EN / ZH rows allowed for the nine systems, each still checked (item_name,
//   no dev note, --strict).
// RE-LOCK relock16 (2026-12-22, slot S52 deep-s52-1222 on main 599d4729, OWNER APPROVED owner entry 196: Codex dream EN / ZH rows + fix9 (parked 167
//   items 1, 2, 4, 5, 6); ~/LENSIQ-field/evals/deep-s42h-1218/relock16/): H3 the counts of the S52 import: Thai compatn 142 -> 147 (5 fix9 rows),
//   tarot EN / ZH 1091 / 1088 -> 1092 / 1092 and birthday ZH 55 -> 56 (fix9), + dream EN / ZH 304 / 303, rows 9594 -> 10212, rejected 96 -> 120, by
//   rule as imported, missing 114 -> 144; H4 dream added to the EN / ZH systems (ten; every row still checked by the CLI --strict).
// RE-LOCK relock17 (2026-12-22, slot S54 deep-s54-1222 on main c7a87d05, OWNER APPROVED owner entry 198 (parked 172, 2026-12-22): feng shui deep
//   system 18, Thai only; caps: feng shui files 1.5 MB / 250 KiB gzip, others unchanged, total 32 MiB;
//   ~/LENSIQ-field/evals/deep-s42h-1218/relock17/): H3 ALL ends with fengshui (eighteen systems), Thai counts + fengshui 1596, rows 10212 -> 11808,
//   rejected 120 -> 138, byRule + R08-unsafe 16, R08-hardlimit 3, R09-medical 1, R07-deep 1 (all fengshui Thai), missing 144 -> 171; EN / ZH counts
//   unchanged. H4 per-file cap split: fengshui files 1.5 MB raw / 250 KiB gzip, every other file 600 KiB / 150 KiB unchanged.
// RE-LOCK relock18 (2026-12-22, slot S56 deep-s56-1222 on main dc0414d8, owner entry 199: EN / ZH deep rows for pet, taksa, lek7 and numbers
//   (partial) under ?beta=1, fourteen systems with EN / ZH; ~/LENSIQ-field/evals/deep-s42h-1218/relock18/): H3 the S56 import: + EN / ZH counts of
//   pet / taksa / lek7 / numbers (FOUR list extended, other EN / ZH counts unchanged), rows 13688, rejected 196, byRule = the S56 map (+ R13-foreign
//   / R12-dup-near / R07-time / R09-certainty: existing rules), missing 799; H4 EN / ZH allowed for the fourteen systems.
// RE-LOCK relock19 (2026-12-22, slot S57 deep-s57-1222 on main f17e1802, coordinator brief S57, Fable content PASS on lang-team/: team EN / ZH for
//   planner, luckycolor, lifegraph, numbers gaps + feng shui fix10 / new3 under ?beta=1; ~/LENSIQ-field/evals/deep-s42h-1218/relock19/): H3 Thai
//   fengshui 1596 -> 1623, numbers EN / ZH 368 -> 617, + planner 252 / 252, luckycolor 99 / 99, lifegraph 96 / 96 EN / ZH (FOUR list extended; other
//   EN / ZH counts unchanged), rows 15107, rejected 178, byRule = the S57 map (the four fengshui rule counts gone), missing 274; H4 EN / ZH allowed
//   for the seventeen systems. Nothing loosened.
// RE-LOCK relock20 (2026-12-23, slot S59 deep-s59-1223 on main 50bc02a3, coordinator brief S59, Fable content PASS on the feng shui EN / ZH team
//   files: feng shui (system 18) EN / ZH under ?beta=1, LANGS_OF all eighteen; ~/LENSIQ-field/evals/deep-s42h-1218/relock20/): H3 the EN / ZH list +
//   fengshui with 1623 / 1623 rows (other EN / ZH counts unchanged), rows 15107 -> 18353 (rejected 178, byRule, missing 274 unchanged); H4 EN / ZH
//   allowed for all eighteen systems (every row still through --strict and the dev-note / foreign-script checks). Nothing loosened.
// RE-LOCK relock21 (2026-12-24, slot fix10 deep-fix10-1225, branch integ-deep-fix10-1225 on main 2e6cd963, owner entry 212;
//   ~/LENSIQ-field/evals/deep-s42h-1218/relock21/):
//   the pinned counts, reject / gap lists, id sets and digests follow the import of the CTO-written fixes of the batch-21 rejects: rows 18353 ->
//   18502 (+ 149 EN / ZH; every row of main byte-identical, Thai unchanged), rejected 178 -> 26 (EN / ZH 157 -> 5), missing 274 -> 125. Exact
//   values stay exact values.
//   Nothing loosened.
// RE-LOCK relock22 (2026-12-26, lane C deep-bazi-th-1226, branch integ-deep-bazi-th-1226 on main 13ada87e, owner inbox 216;
//   ~/LENSIQ-field/evals/deep-s42h-1218/relock22/):
//   the pinned system lists, counts, row totals, digests and importer sha follow the import of the 154 Thai BaZi rows (system 19, Thai only): rows 18502
//   -> 18656, rows bytes 32336759 -> 32669791 (deep/ files 32789188 bytes, cap 33554432 unchanged); every row of main byte-identical; the importer changed
//   only by the bazi entries (sha 8d547db1 -> bd217845). Exact values stay exact values; no regex, cap or rule changed; nothing loosened. The change
//   itself is locked in tests/unit/deep-bazi-th-1226.test.js. No row text.
// RE-LOCK relock23 (2026-12-26, lane K deep-bazi-enzh-1226, owner inbox 218; ~/LENSIQ-field/evals/deep-s42h-1218/relock23/):
//   the pinned counts, row totals, byte totals, digests and system / language lists follow the import of the 308 English + Chinese BaZi rows (154 EN +
//   154 ZH, system bazi; rows 18656 -> 18964, rows bytes 32669791 -> 33014344, deep/ files 33137689 bytes under the 36 MiB cap); every row of main byte-identical;
//   the importer is unchanged (sha bd217845). Exact values stay exact values; no regex, cap or rule changed; nothing loosened.
//   H3 bazi joins the systems with EN / ZH rows ([154, 154]) and the row totals are 18964; H4 the EN / ZH own-script rule covers bazi. The change itself is locked in
//   tests/unit/deep-bazi-enzh-1226.test.js. No row text.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const zlib = require("node:zlib");
const { spawnSync } = require("node:child_process");
const { pathToFileURL } = require("node:url");

const ROOT = path.join(__dirname, "..", "..");
const DEEP = path.join(ROOT, "deep");
const TOOL = path.join(ROOT, "tools", "deep-import.mjs");
const LAYERS = path.join(ROOT, "tools", "deep-layers.mjs");
const D = () => import(pathToFileURL(TOOL).href);
const DP = require(path.join(ROOT, "fortune-deep.js"));
const AREAS = ["overview", "love", "work", "money", "wellbeing", "family", "study"];
// relock2 (S42l, owner entries 179 / 181): the sixteen importer systems
const ALL = ["tarot", "birthday", "zodiac", "palm", "face", "astro", "compat", "iching", "pet", "taksa", "lek7", "dream", "luckycolor", "lifegraph",
  "planner", "numbers", "compatn", "fengshui", "bazi"]; // relock13 (S47, owner entry 191), relock17 (S54, owner entry 198), relock22 (lane C)
const NEW = ["astro", "compat", "iching", "pet", "taksa", "lek7"];

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "deep-s42h-"));
const run = (tool, args) => spawnSync(process.execPath, [tool, ...args], { encoding: "utf8", timeout: 240000 });
const line = (id, t) => JSON.stringify({ row_id: id, why: t });
function walk(d, base = d, out = []) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p, base, out); else out.push(path.relative(base, p).split(path.sep).join("/"));
  }
  return out.sort();
}

/* ---------------- synthetic rows (benign Thai word salad, deterministic) ---------------- */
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

test("H1 tools/deep-layers.mjs: later layer wins, conflicts and orphans reported, untouched lines keep their bytes", () => {
  const dir = tmp(), B = path.join(dir, "base"), L1 = path.join(dir, "l1"), L2 = path.join(dir, "l2"), OUT = path.join(dir, "out");
  for (const d of [B, L1, L2]) fs.mkdirSync(d);
  // base: a, b, c, d, a duplicated id x (two different lines), and a line with spacing the tool must keep as is
  const base = [line("a", "a0"), line("b", "b0"), line("c", "c0"), line("x", "x-first"), line("x", "x-second"), "{ \"row_id\": \"d\",  \"why\": \"d0\" }"];
  fs.writeFileSync(path.join(B, "s-all.jsonl"), base.join("\n") + "\n");
  fs.writeFileSync(path.join(B, "_skip.jsonl"), line("a", "never") + "\n");
  // layer 1: a and b replaced, c replaced twice with different text (conflict), an orphan, an unreadable line
  fs.writeFileSync(path.join(L1, "f1.jsonl"), [line("a", "a1"), line("b", "b1"), line("c", "c1"), line("zz", "orphan")].join("\n") + "\n");
  fs.writeFileSync(path.join(L1, "f2.jsonl"), [line("c", "c1-other"), "{broken"].join("\n") + "\n");
  // layer 2: a again (later wins), b twice identical (counts once), spacing kept verbatim
  const a2 = "{\"row_id\":\"a\",   \"why\":\"a2\"}";
  fs.writeFileSync(path.join(L2, "g.jsonl"), [a2, line("b", "b2"), line("b", "b2")].join("\n") + "\n");
  const o = run(LAYERS, ["--in", B, "--layer", L1, "--layer", L2, "--out", OUT, "--json"]);
  assert.equal(o.status, 0, o.stderr);
  const rep = JSON.parse(o.stdout);
  assert.deepEqual(fs.readdirSync(OUT), ["s-all.jsonl"]);
  const got = fs.readFileSync(path.join(OUT, "s-all.jsonl"), "utf8").split("\n").filter(Boolean);
  assert.deepEqual(got, [a2, line("b", "b2"), line("c", "c0"), line("x", "x-first"), line("x", "x-second"), base[5]]);
  assert.equal(rep.base, 6);
  assert.deepEqual(rep.layers.map(r => [r.rows, r.replaced, r.conflicts, r.orphans, r.unreadable]),
    [[6, 2, ["c"], ["zz"], ["f2.jsonl:2"]], [3, 2, [], [], []]]);
  for (const t of ["a0", "a1", "a2", "b1", "c1", "orphan", "x-first"]) assert.ok(!o.stdout.includes("\"" + t + "\""), "row text in the report: " + t);
  const plain = run(LAYERS, ["--in", B, "--layer", L1, "--out", OUT]);
  assert.equal(plain.status, 0);
  assert.match(plain.stdout, /conflict c /);
  assert.ok(!plain.stdout.includes("c1-other"));
  assert.equal(run(LAYERS, ["--in", B, "--out", OUT, "--layer"]).status, 2, "a --layer without a folder is a usage error");
  fs.writeFileSync(path.join(OUT, "keep.txt"), "x");
  assert.equal(run(LAYERS, ["--in", B, "--layer", L1, "--out", OUT]).status, 2, "refuses an out folder holding other files");
});

test("H2 the manifest names the coverage gaps that rejected rows leave; validate() and the report unchanged", async () => {
  const d = await D(), kb = d.loadKB(), ids = kb.palm.ids.slice(0, 6), OTHER = AREAS.slice(1);
  const rows = ids.flatMap((id, i) => ["overview", OTHER[i % 6], OTHER[(i + 2) % 6]].map(a => row("palm", id, a)));
  const bad = rows.find(r => r.item_id === ids[2] && r.area !== "overview");
  bad.deep_points[0] += " ดูไฟล์ notes.md"; // R14: the row is rejected, its area is a gap of the accepted rows
  const dir = tmp(), IN = path.join(dir, "in"), OUT = path.join(dir, "deep");
  fs.mkdirSync(IN);
  fs.writeFileSync(path.join(IN, "palm-all.jsonl"), rows.map(r => JSON.stringify(r)).join("\n") + "\n");
  const res = d.validate(rows.map((r, i) => ({ row: r, file: "palm-all.jsonl", line: i + 1 })), { strict: true });
  const o = run(TOOL, ["--in", IN, "--out", OUT, "--strict", "--partial", "--json"]);
  assert.equal(o.status, 1);
  const rep = JSON.parse(o.stdout);
  assert.equal(rep.missing, res.missing.length, "the report counts the input's gaps as before");
  const man = JSON.parse(fs.readFileSync(path.join(OUT, "manifest.json"), "utf8"));
  const gap = "palm." + ids[2] + ".any2.na.th";
  assert.ok(!res.missing.includes(gap), "validate(): the rejected row still counts as present");
  assert.deepEqual(man.import.missing.slice(0, res.missing.length), res.missing, "the input's gaps first, as before");
  assert.ok(man.import.missing.includes(gap), "the gap left by the rejected row is named");
  assert.deepEqual(d.coverageMissing(res.accepted, kb).filter(k => !res.missing.includes(k)), man.import.missing.slice(res.missing.length));
  assert.equal(new Set(man.import.missing).size, man.import.missing.length, "no key twice");
  assert.deepEqual(man.import.rejected.map(x => x.row_id), [bad.row_id]);
  for (const t of [bad.why, ...bad.deep_points]) assert.ok(!o.stdout.includes(t) && !JSON.stringify(man).includes(t));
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

test("H3 deep/ holds exactly the eleven systems; counts of this import", () => {
  assert.deepEqual(Object.keys(INDEX.files), ALL);
  assert.deepEqual(Object.keys(INDEX.orientations), ALL);
  assert.deepEqual(Object.keys(MAN.systems), ALL);
  assert.deepEqual([...new Set(walk(DEEP).filter(p => p.includes("/")).map(p => p.split("/")[0]))].sort(), ALL.slice().sort());
  const count = s => ROWS.filter(r => r.system === s && r.lang === "th").length; // relock10 (S44b): the Thai rows; EN / ZH below
  // relock1 (S42j, standing approval owner entry 173; fix4 layer of entry 177): the counts of the S42j import
  // relock2 (S42l, standing approval owner entry 173; batch 5 + fix5 of entries 179 / 180 / 181): the counts of the S42l import
  // relock4 (S42m, owner entry 183 + standing approval 173): the counts of the S42m import (24 compat / pet re-id rows accepted)
  // relock8 (S42p, standing approval owner entry 173; fix6 of owner entry 184): the counts of the S42p import
  // relock13: + compatn; relock16 (S52): 147; relock17, relock19: fengshui; relock22: + bazi
  assert.deepEqual(ALL.map(count), [1092, 56, 84, 267, 348, 207, 147, 210, 153, 384, 63, 324, 99, 96, 252, 624, 147, 1623, 154]);
  // relock10 (S44b, OWNER APPROVED entry 189): + the EN / ZH rows of tarot / birthday / zodiac / palm / face (nothing else changed)
  const lc = (s, l) => ROWS.filter(r => r.system === s && r.lang === l).length;
  assert.deepEqual(["tarot", "birthday", "zodiac", "palm", "face"].map(s => [lc(s, "en"), lc(s, "zh")]), [[1092, 1092], [56, 56], [84, 84], [267, 267], [348, 348]]); // relock16
  const FOUR = ["astro", "compat", "iching", "compatn", "dream", "pet", "taksa", "lek7", "numbers", "planner", "luckycolor",
    "lifegraph", "fengshui", "bazi"]; // relock23: + bazi; relock15 (S49), relock16 (S52): + dream; relock18 (S56); relock19 (S57); relock20 (S59)
  assert.deepEqual(FOUR.map(s => [lc(s, "en"), lc(s, "zh")]), [[207, 207], [147, 147], [210, 210], [147, 147], [321, 321], [146, 147], [381, 384], [63, 63], [621, 623],
    [252, 252], [99, 99], [96, 96], [1623, 1623], [154, 154]]); // relock18, relock19, relock20; relock23: bazi
  assert.equal(ROWS.filter(r => r.lang !== "th" && !["tarot", "birthday", "zodiac", "palm", "face"].concat(FOUR).includes(r.system)).length, 0);
  assert.equal(ROWS.length, 18964); // relock16, relock17, relock18; relock19 (S57); relock20 (S59); relock22: + 154 bazi; relock23: + 308
  assert.equal(MAN.totals.rows, 18964); // relock19 (S57); relock20 (S59); relock22; relock23
  assert.equal(MAN.import.rejected.length, 26); // relock16 (S52), relock17 (+ 18 fengshui Thai), relock18 (+ 58 EN / ZH); relock19 (S57)
  const byRule = {};
  for (const x of MAN.import.rejected) for (const r of x.rules) byRule[r] = (byRule[r] || 0) + 1;
  assert.deepEqual(byRule, { "R09-finance": 4, "R09-purchase": 1, "R02-item": 15, "R12-dup-exact": 20, "R02-ambiguous": 6, "R08-unsafe": 1 },
    "relock10 / S46: R08 / R09, R07 of rewritten rows, 2 replace orphans; relock17: fengshui");
  assert.equal(MAN.import.missing.length, 125); // relock16 (S52), relock17 (+ 27 fengshui), relock18 (S56: numbers partial); relock19 (S57)
  const have = new Set(ROWS.map(r => r.row_id));
  for (const x of MAN.import.rejected) assert.ok(!have.has(x.row_id), "rejected but committed: " + x.row_id);
});

test("H4 every committed row passes the CLI with --strict; no duplicates; drafts in Thai with item_th; no dev note; manifest clean", async () => {
  const d = await D(), dir = tmp();
  fs.writeFileSync(path.join(dir, "deep.jsonl"), ROWS.map(r => JSON.stringify(r)).join("\n") + "\n");
  const o = run(TOOL, ["--in", dir, "--strict", "--json"]);
  const rep = JSON.parse(o.stdout);
  assert.deepEqual(rep.errors.filter(e => e.rule !== "R05-coverage").map(e => e.rule + " " + e.row_id), []);
  assert.equal(rep.accepted, ROWS.length);
  const ids = new Set(), keys = new Set();
  for (const r of ROWS) {
    const k = [r.system, r.item_id, r.area, r.orientation, r.lang].join("|");
    assert.ok(!ids.has(r.row_id) && !keys.has(k), "duplicate " + r.row_id);
    ids.add(r.row_id); keys.add(k);
    assert.equal(r.status, "draft");
    // relock10 (S44b, OWNER APPROVED entry 189): Thai, or EN / ZH for the five systems with item_name; each row's own script rule
    assert.ok(r.lang === "th" || (["en", "zh"].includes(r.lang) && ["tarot", "birthday", "zodiac", "palm", "face", "astro", "compat", "iching", "compatn", "dream", "pet", "taksa", "lek7",
      "numbers", "planner", "luckycolor", "lifegraph", "fengshui", "bazi"].includes(r.system)), // relock18, relock19, relock20; relock23: bazi
      r.row_id); // relock15, relock16 (+ dream)
    if (r.lang !== "th") assert.ok(typeof r.item_name === "string" && r.item_name.trim() !== "" && !d.devNote(r.item_name, r.lang), r.row_id);
    assert.ok(typeof r.item_th === "string" && r.item_th.trim() !== "", r.row_id);
    for (const t of textsOf(r)) { assert.equal(d.devNote(t, r.lang), false, r.row_id); assert.doesNotMatch(t, d.FOREIGN[r.lang], r.row_id); }
    assert.equal(d.devNote(r.item_th, "th"), false, r.row_id);
  }
  const raw = fs.readFileSync(path.join(DEEP, "manifest.json"), "utf8");
  assert.doesNotMatch(raw, /[฀-๿一-鿿]/);
  for (const r of ROWS) for (const t of textsOf(r)) assert.ok(!raw.includes(t), r.row_id);
  // size: every area file within the S42a D12 caps; total stated in the S42e E8 relock
  for (const p of walk(DEEP)) if (p.includes("/")) {
    const b = fs.readFileSync(path.join(DEEP, p));
    const fs17 = p.startsWith("fengshui/"); // relock17: feng shui files only 1.5 MB raw / 250 KiB gzip (owner entry 198)
    assert.ok(b.length <= (fs17 ? 1500 * 1000 : 600 * 1024) && zlib.gzipSync(b, { level: 9 }).length <= (fs17 ? 250 : 150) * 1024, p);
  }
});

test("H5 build-site publishes exactly the index and the indexed files (lek7 included), never the manifest", async () => {
  const B = await import(pathToFileURL(path.join(ROOT, "tools", "build-site.mjs")).href);
  const src = fs.readFileSync(path.join(ROOT, "tools", "build-site.mjs"), "utf8");
  assert.ok(src.includes("/^deep\\/(index|[a-z][a-z0-9]*\\/(th|en|zh)\\/[a-z]+)\\.json$/,"), "the owner-approved pattern (entry 176)");
  const listed = [];
  for (const [s, L] of Object.entries(INDEX.files)) for (const [l, A] of Object.entries(L)) for (const [a, f] of Object.entries(A)) {
    assert.equal(f.replace(/\?.*$/, ""), s + "/" + l + "/" + a + ".json");
    listed.push("deep/" + s + "/" + l + "/" + a + ".json");
  }
  assert.ok(listed.some(p => p.startsWith("deep/lek7/")));
  const pub = B.publishedFiles(ROOT).filter(f => f.startsWith("deep/")).sort();
  assert.deepEqual(pub, ["deep/index.json"].concat(listed).sort());
  assert.deepEqual(B.customerFiles(B.publishedFiles(ROOT)).filter(f => f.startsWith("deep/")), []);
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  assert.doesNotMatch(sw, /deep/i, "not precached");
  for (const f of fs.readdirSync(ROOT).filter(n => n.endsWith(".html")).concat(["nav.js", "lensiq-config.js"])) {
    assert.doesNotMatch(fs.readFileSync(path.join(ROOT, f), "utf8"), /["'`(/]deep\/|deep\/(index|manifest)\.json/, f);
  }
});

test("H6 fortune-deep.js reads only its own systems: batch-4 systems and palm / face draw nothing", () => {
  // relock3 (S42i, owner entries 176 / 181): astro / iching / taksa / lek7 / palm / face are read now (exactly the indexed file, exactly
  // their own keys); compat / pet and every domain outside the 12 still give nothing
  for (const s of NEW) for (const a of AREAS) {
    const named = INDEX.files[s].th[a] || null; // relock9 (S42o): compat / pet read too
    assert.equal(DP.fileOf(INDEX, s, "th", a), named, s + " " + a);
  }
  for (const s of ["tarot", "birthday", "zodiac"]) for (const a of AREAS) assert.ok(DP.fileOf(INDEX, s, "th", a), s + " " + a);
  const three = [{ item: "x.y", orient: "na", name: "" }, { item: "brown", orient: "na", name: "" }, { item: "1", orient: "na", name: "" }];
  for (const domain of ["palm", "face", "astro", "iching", "taksa", "lek7", "compat", "pet"]) { // relock9: + compat / pet
    const n = ["palm", "face", "taksa"].includes(domain) ? { pick: 3 } : { one: true }; // relock6 (S42n): up to 3 items for palm / face / taksa
    assert.deepEqual(DP.keysOf({ domain, items: [{ id: "x.y" }, { id: "brown" }, { id: "1" }] }), Object.assign({ system: domain }, n, { keys: three }), domain);
  }
  for (const domain of ["faceread", "compat-v2", "petread", "lifecal"]) { // relock9: compat / pet read now (above)
    assert.equal(DP.keysOf({ domain, items: [{ id: "x.y" }, { id: "brown" }, { id: "1" }] }), null, domain);
  }
});
