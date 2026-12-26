"use strict";
// tests/unit/deep-s42l-1219.test.js — slot S42l, owner entries 179 / 180 / 181 / 182 (standing approval 173 for import counts):
// deep batch 5 (dream, luckycolor, lifegraph, planner, numbers) imported with Codex fix5 (re-id of ambiguous ids, rejects-batch7,
// one final row for each fix3 duplicate id) on top of the S42j procedure. Written and locked BEFORE the tool change and the
// import (~/LENSIQ-field/evals/deep-s42l-1219/, evals-locks/deep-s42l-1219.sha256). R01-R14 and --strict are not loosened; the
// importer rules of the eleven earlier systems are unchanged; deep-s42g K2 / K4 stay as locked (owner 181), so the pet / compat
// re-id rows (full key paths) stay rejected as R02-item. No row text in this file.
//
// The import, reproducible (read-only copies of ~/Desktop/LENSIQ-review/content/deep/ in a scratch folder X):
//   cp content/deep/*-all.jsonl X/base/                                   (16 systems)
//   cp content/deep/fix/{tarot,birth,palm,zodiac}-devnotes.jsonl X/fix/
//   cp content/deep/fix3/*.jsonl X/fix3/
//   cp content/deep/fix4/batch4-r08.jsonl X/fix4/
//   cp content/deep/fix5/*-reid.jsonl content/deep/fix5/*-reid-map.tsv X/reid/
//   cp content/deep/fix5/rejects-batch7.jsonl X/fix5/
//   cp content/deep/fix5/fix3-dupes.jsonl X/fix3dupes/
//   node tools/deep-layers.mjs --in X/base --reid X/reid --layer X/fix --layer X/fix3 --layer X/fix4 --layer X/fix5 --layer X/fix3dupes --out X/merged
//   node tools/deep-import.mjs --in X/merged --strict --partial --out deep --rejects-tsv ux/deep-rejects-batch8.tsv
// (rejects-batch7.jsonl holds 22 rows under the old dream / luckycolor / planner ids that the re-id drops: reported as orphans,
// never added; their re-id rows take their place.)
//   L1 tools/deep-layers.mjs --reid: every base line of an old row id is dropped (duplicated ids too), the re-id rows are added
//      as their own files, then the layers apply; extra / clash / missing / orphan / unreadable are reported, never added
//   L2 the importer knows the 16 systems; batch-5 ids come from the engines' tables (dream-kb.js symbols + topics,
//      lensiq-luckycolor.js, lifecal-kb.js, lensiq-planner(-occ).js, numbers-kb.js); in batch 5 an id that is duplicated or that
//      a deep/ path could name is valid only in its qualified form (sym.ex, sym.money, TOPICS.love / work / money, GOALS.work /
//      money / love, pl.ev.work), the bare form is R02-ambiguous; no valid id of any system can be read in a deep/ path
//   L3 a complete synthetic set of each batch-5 system passes --strict with no coverage gap
//   L4 the committed deep/: the 16 systems, counts of this import, rejected by rule, the 24 pet / compat re-id rows listed as
//      R02-item, no committed row on an ambiguous id, the 9 fix4 ids and the 6 fix3 duplicate ids committed
//   L5 numbers: no lottery wording in any committed row; every committed row passes the CLI with --strict
//   L6 size and shipping: deep/ total within 11.5 MiB, per-file caps of S42a D12; build-site publishes every indexed file;
//      fortune-deep.js draws nothing for the batch-5 systems
// RE-LOCK relock1 (2026-12-19, slot S42i deep-s42i-1219, OWNER-APPROVED: owner inbox entries 176 / 181, "wire the systems with the S42b pattern";
//   ~/LENSIQ-field/evals/deep-s42l-1219/relock1/): L6 dream / lifegraph / numbers resolve to exactly the indexed file and give exactly their own keys
//   (dream: exact id + bare alt; numbers: its own ids only, sym.snake refused) (were null); luckycolor / planner still nothing.
// (rebased on main ad0c1f56 as branch deep-s42n2-1219: this lock keeps every S42m relock2 assertion and adds the S42n ones;
//   the unmerged branch deep-s42n-1219 had them as relock3)
// RE-LOCK relock4 (2026-12-19, slot S42n deep-s42n-1219, OWNER-APPROVED: owner inbox entry 183 (parked 157 option ก: fortune-ai.js in beta on
//   luckycolor / planner, both wired; 3 items per card for palm / face / numbers / taksa); ~/LENSIQ-field/evals/deep-s42l-1219/relock4/): L6
//   luckycolor / planner: fileOf null -> exactly the indexed file,
//   keysOf null -> exact keys (GOALS.support with alt support, pl.ev.move with alt move); numbers {pick: 3} (was {one: true}). Equal or stricter.
// RE-LOCK relock6 (2026-12-20, slot S44b deep-s44b-1220 on main 067d6ead, OWNER APPROVED: owner entry 189 (2026-12-20): EN / ZH deep
//   rows for tarot / birthday / zodiac / palm / face under ?beta=1, per-language R07 table, item_name optional, deep/ cap 17 MiB;
//   ~/LENSIQ-field/evals/deep-s42l-1219/relock6/): L4 Thai counts unchanged (count restricted to th) + EN / ZH counts per system; rows
//   4406 -> 7753; rejected 0 -> 347; byRule {} -> R08 / R09 map; missing 33 -> 378. L6 cap 11.5 MiB -> 17 MiB exactly; per-file caps
//   unchanged.
// RE-LOCK relock7 (2026-12-20, slot S44c deep-s44b-1220 rebuilt on main 38dd8df0 (S45 merged), OWNER APPROVED owner entry 189 + Fable
//   content PASS on 45f7a352; ~/LENSIQ-field/evals/deep-s42l-1219/relock7/): L6 test title only: "within 11.5 MiB" -> "within 17 MiB"
//   (the assertion has been 17 MiB since relock6). No assertion changed.
// RE-LOCK relock8 (2026-12-20, slot S46 deep-s46-1220 on main 0b99931f, owner entry 190 (Codex fixlang, 343 EN / ZH rows rewritten for
//   R08 / R09) + standing approval 173; importer and rules unchanged; ~/LENSIQ-field/evals/deep-s42l-1219/relock8/): L4 rows 7753 -> 7953
//   (Thai unchanged); EN / ZH tarot 888 / 1066 -> 1016 / 1087, birthday 49 / 56 -> 51 / 56, zodiac 73 / 84 -> 74 / 84, palm 226 / 262 ->
//   238 / 266, face 299 / 344 -> 327 / 348; rejected 347 -> 149; byRule R08 / R09 map -> {R04-replace-orphan 2, R08-unsafe 132, R07-deep
//   6, R07-action 3, R09-finance 2, R09-purchase 3, R08-hardlimit 2, R09-medical 1} (R07 of rewritten rows under the unchanged EN / ZH
//   table; 2 fixlang ids naming no base row); missing 378 -> 184. Count-only.
// RE-LOCK relock9 (2026-12-21, slot S47 deep-s47-1221 on main ec17c422, OWNER APPROVED owner entry 191 (2026-12-21): new system compatn,
//   relation-neutral pair rows, Thai only; ~/LENSIQ-field/evals/deep-s42l-1219/relock9/): ALL + compatn (17, last; L2 the importer knows 17 systems);
//   L4 the counts of the S47 import: Thai counts + compatn 136 (the other 16 and EN / ZH unchanged), rows 7953 -> 8089, rejected 149 -> 160, byRule
//   R08-unsafe 132 -> 137, R07-deep 6 -> 7, + R02-ambiguous 6, missing 184 -> 195. Equal or stricter.
// RE-LOCK relock10 (2026-12-21, slot S48 deep-s48-1221 on main 6aa158cd, owner entries 192 / 193 + standing approval 173: Codex fix8 / fixlang2 /
//   fixlang3 import, ~/LENSIQ-field/evals/deep-s42l-1219/relock10/): L4 the counts of the S48 import: Thai counts unchanged, compatn 136 -> 142, EN /
//   ZH [[1016, 1087], [51, 56], [74, 84], [238, 266], [327, 348]] -> [[1091, 1088], [56, 55], [84, 84], [267, 267], [348, 348]], rows 8089 -> 8236,
//   rejected 160 -> 32, byRule = the S48 map (R08-unsafe 11, R07-why 1, R02-item 15, R12-dup-exact 21, R02-ambiguous 6), missing 195 -> 50.
// RE-LOCK relock11 (2026-12-21, slot S49 deep-s49-1221 on main 2a533c7c, owner entry 195 (approved 2026-12-21): EN / ZH rows for astro / iching /
//   compat / compatn, deep/ cap 17 -> 24 MiB; ~/LENSIQ-field/evals/deep-s42l-1219/relock11/): L4 the counts of the S49 import (rows 9594, rejected
//   96, byRule the S49 map, missing 114); L6 size cap 17 -> 24 MiB (owner entry 195), per-file caps unchanged.
// RE-LOCK relock12 (2026-12-22, slot S52 deep-s52-1222 on main 599d4729, OWNER APPROVED owner entry 196: Codex dream EN / ZH rows + fix9 (parked 167
//   items 1, 2, 4, 5, 6); ~/LENSIQ-field/evals/deep-s42l-1219/relock12/): L4 the counts of the S52 import: Thai compatn 142 -> 147 (fix9), tarot EN /
//   ZH 1092 / 1092 and birthday ZH 56 (fix9), rows 9594 -> 10212, rejected 96 -> 120, by rule as imported, missing 114 -> 144. Cap 24 MiB unchanged.
// RE-LOCK relock13 (2026-12-22, slot S54 deep-s54-1222 on main c7a87d05, OWNER APPROVED owner entry 198 (parked 172, 2026-12-22): feng shui deep
//   system 18, Thai only; caps: feng shui files 1.5 MB / 250 KiB gzip, others unchanged, total 32 MiB;
//   ~/LENSIQ-field/evals/deep-s42l-1219/relock13/): L2 / L4 ALL ends with fengshui (eighteen importer / index systems); L4 counts of the S54 import
//   (fengshui Thai 1596, rows 11808, rejected 138, byRule + R08-unsafe 16, R08-hardlimit 3, R09-medical 1, R07-deep 1, missing 171); L6 per-file cap
//   split (fengshui files 1.5 MB raw / 250 KiB gzip, all other files 600 KiB / 150 KiB unchanged), total 24 -> 32 MiB.
// RE-LOCK relock14 (2026-12-22, slot S56 deep-s56-1222 on main dc0414d8, owner entry 199: EN / ZH deep rows for pet, taksa, lek7 and numbers
//   (partial) under ?beta=1, fourteen systems with EN / ZH; ~/LENSIQ-field/evals/deep-s42l-1219/relock14/): L4 counts of the S56 import (rows 13688,
//   rejected 196, byRule = the S56 map with R13-foreign / R12-dup-near / R07-time / R09-certainty: existing rules, missing 799; Thai unchanged); L5
//   numbers rows 624 -> 1360 (Thai 624 unchanged + 368 EN + 368 ZH), the lottery wording class (EN / ZH words included) applies to all of them.
// RE-LOCK relock15 (2026-12-22, slot S57 deep-s57-1222 on main f17e1802, coordinator brief S57, Fable content PASS on lang-team/: team EN / ZH for
//   planner, luckycolor, lifegraph, numbers gaps + feng shui fix10 / new3 under ?beta=1; ~/LENSIQ-field/evals/deep-s42l-1219/relock15/): L4 Thai
//   fengshui 1596 -> 1623 (fix10 + new3), rows 13688 -> 15107, rejected 196 -> 178, byRule = the S57 map, missing 799 -> 274; L5 numbers rows 1360 ->
//   1858 (+ 249 EN / 249 ZH team rows, all through the --strict CLI). Nothing loosened.
// RE-LOCK relock16 (2026-12-23, slot S59 deep-s59-1223 on main 50bc02a3, coordinator brief S59, Fable content PASS on the feng shui EN / ZH team
//   files: feng shui (system 18) EN / ZH under ?beta=1, LANGS_OF all eighteen; ~/LENSIQ-field/evals/deep-s42l-1219/relock16/): rows 15107 -> 18353 (+
//   1623 EN / 1623 ZH feng shui rows; rejected 178, byRule and missing 274 unchanged: 0 new rejects, no new gap). Nothing loosened.
// RE-LOCK relock17 (2026-12-24, slot fix10 deep-fix10-1225, branch integ-deep-fix10-1225 on main 2e6cd963, owner entry 212;
//   ~/LENSIQ-field/evals/deep-s42l-1219/relock17/):
//   the pinned counts, reject / gap lists, id sets and digests follow the import of the CTO-written fixes of the batch-21 rejects: rows 18353 ->
//   18502 (+ 149 EN / ZH; every row of main byte-identical, Thai unchanged), rejected 178 -> 26 (EN / ZH 157 -> 5), missing 274 -> 125. Exact
//   values stay exact values.
//   Nothing loosened.
// RE-LOCK relock18 (2026-12-26, lane C deep-bazi-th-1226, branch integ-deep-bazi-th-1226 on main 13ada87e, owner inbox 216;
//   ~/LENSIQ-field/evals/deep-s42l-1219/relock18/):
//   the pinned system lists, counts, row totals, digests and importer sha follow the import of the 154 Thai BaZi rows (system 19, Thai only): rows 18502
//   -> 18656, rows bytes 32336759 -> 32669791 (deep/ files 32789188 bytes, cap 33554432 unchanged); every row of main byte-identical; the importer changed
//   only by the bazi entries (sha 8d547db1 -> bd217845). Exact values stay exact values; no regex, cap or rule changed; nothing loosened. The change
//   itself is locked in tests/unit/deep-bazi-th-1226.test.js. No row text.
// RE-LOCK relock20 (2026-12-26, lane K deep-bazi-enzh-1226, owner inbox 218; ~/LENSIQ-field/evals/deep-s42l-1219/relock20/):
//   the pinned counts, row totals, byte totals, digests and system / language lists follow the import of the 308 English + Chinese BaZi rows (154 EN +
//   154 ZH, system bazi; rows 18656 -> 18964, rows bytes 32669791 -> 33014344, deep/ files 33137689 bytes under the 36 MiB cap); every row of main byte-identical;
//   the importer is unchanged (sha bd217845). Exact values stay exact values; no regex, cap or rule changed; nothing loosened.
//   L4 rows 18964. The change itself is locked in tests/unit/deep-bazi-enzh-1226.test.js. No row text.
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
const ELEVEN = ["tarot", "birthday", "zodiac", "palm", "face", "astro", "compat", "iching", "pet", "taksa", "lek7"];
const B5 = ["dream", "luckycolor", "lifegraph", "planner", "numbers"];
const ALL = ELEVEN.concat(B5, ["compatn", "fengshui", "bazi"]); // relock9 (S47, owner entry 191), relock13 (S54, owner entry 198), relock18 (lane C)

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "deep-s42l-"));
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
  "ดนตรี ภาพวาด ครอบครัว น้ำใจ รอยยิ้ม กาแฟ ระเบียง สายลม ทะเล ภูเขา ตะเกียง แสงเช้า สมุด ปากกา กระเป๋า จักรยาน สวนหลังบ้าน " +
  "ขนมปัง ผ้าห่ม หน้าต่าง ประตูไม้ ก้อนเมฆ ดวงดาว นาฬิกา บ้านเกิด ชุมชน ห้องสมุด ลานกว้าง ตลาดเช้า สะพาน เรือใบ หมอนอิง").split(" ");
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
const OTHER = AREAS.slice(1);
const pickSet = (system, ids) => ids.flatMap((id, i) => ["overview", OTHER[i % 6], OTHER[(i + 1 + (i >> 1) % 5) % 6]].map(a => row(system, id, a)));
const wrap = rows => rows.map((r, i) => ({ row: r, file: "syn.jsonl", line: i + 1 }));
const nonCoverage = res => res.errors.filter(e => e.rule !== "R05-coverage");

test("L1 deep-layers --reid drops old ids, adds re-id rows, reports problems, then the layers apply", () => {
  const dir = tmp(), B = path.join(dir, "base"), R = path.join(dir, "reid"), L = path.join(dir, "l1"), OUT = path.join(dir, "out");
  for (const d of [B, R, L]) fs.mkdirSync(d);
  fs.writeFileSync(path.join(B, "s-all.jsonl"), [line("s.a", "a0"), line("s.b", "b-first"), line("s.b", "b-second"), line("s.c", "c0"), line("s.d", "d0")].join("\n") + "\n");
  // map: s.b (held twice) -> s.g.b and s.h.b; s.zz is not in the base (orphan), s.g.zz has no row (missing); s.c -> s.d, an id the base keeps
  fs.writeFileSync(path.join(R, "s-reid-map.tsv"), ["s.b\ts.g.b\tkb.js:1", "s.b\ts.h.b\tkb.js:2", "s.zz\ts.g.zz\tkb.js:3", "s.c\ts.d\tkb.js:4"].join("\n") + "\n");
  // re-id rows: the two wanted, one no map names (extra), one on s.d (clash: never added, so s.d also counts missing), one unreadable line
  fs.writeFileSync(path.join(R, "s-reid.jsonl"), [line("s.g.b", "gb"), line("s.h.b", "hb"), line("s.x", "t-x"), line("s.d", "t-d"), "{bad"].join("\n") + "\n");
  // a layer after the re-id: replaces a re-id row; a row under a dropped old id is an orphan
  fs.writeFileSync(path.join(L, "f.jsonl"), [line("s.g.b", "gb2"), line("s.b", "t-old"), line("s.a", "a1")].join("\n") + "\n");
  const o = run(LAYERS, ["--in", B, "--reid", R, "--layer", L, "--out", OUT, "--json"]);
  assert.equal(o.status, 0, o.stderr);
  const rep = JSON.parse(o.stdout);
  assert.deepEqual(fs.readdirSync(OUT).sort(), ["s-all.jsonl", "s-reid.jsonl"]);
  const read = f => fs.readFileSync(path.join(OUT, f), "utf8").split("\n").filter(Boolean);
  assert.deepEqual(read("s-all.jsonl"), [line("s.a", "a1"), line("s.d", "d0")], "s.b (both lines) and s.c dropped, s.d kept");
  assert.deepEqual(read("s-reid.jsonl"), [line("s.g.b", "gb2"), line("s.h.b", "hb")]);
  const q = rep.reid;
  assert.deepEqual([q.maps, q.dropped, q.added, q.extra, q.clash, q.missing, q.orphan, q.unreadable],
    [4, 3, 2, ["s.x"], ["s.d"], ["s.d", "s.g.zz"], ["s.zz"], ["s-reid.jsonl:5"]]);
  assert.deepEqual(rep.layers[0].orphans, ["s.b"]);
  for (const t of ["a0", "b-first", "gb", "hb", "t-x", "t-d", "t-old"]) assert.ok(!o.stdout.includes("\"" + t + "\""), "row text: " + t);
  assert.equal(run(LAYERS, ["--in", B, "--layer", L, "--out", OUT, "--reid"]).status, 2, "--reid without a folder");
});

test("L2 the importer knows 16 systems; batch-5 ids from the engines; qualified forms; no id readable in a deep/ path", async () => {
  const d = await D(), kb = d.loadKB();
  assert.deepEqual(Object.keys(d.SYSTEMS), ALL);
  assert.deepEqual(Object.keys(d.COVER), ALL);
  for (const s of B5) {
    assert.deepEqual(d.SYSTEMS[s].orient, ["na"], s);
    assert.deepEqual(d.COVER[s], { required: ["overview"], count: 3 }, s);
  }
  assert.deepEqual(B5.map(s => d.SYSTEMS[s].noDates), [true, true, false, false, true]);
  assert.deepEqual(B5.map(s => kb[s].ids.length), [108, 33, 32, 84, 218]);
  assert.deepEqual(["tarot", "birthday", "zodiac", "palm", "face", "astro", "compat", "iching", "pet", "taksa", "lek7"].map(s => kb[s].ids.length),
    [78, 8, 12, 87, 115, 69, 49, 70, 51, 128, 21], "the eleven earlier systems keep their ids (relock2, S42m owner 183: compat 47->49, pet 45->51)");
  const DK = require(path.join(ROOT, "dream-kb.js"));
  for (const x of DK.SYMBOLS) if (!["ex", "money"].includes(x.id)) assert.ok(kb.dream.index.has(x.id), x.id);
  for (const id of ["sym.ex", "sym.money", "TOPICS.love", "TOPICS.work", "TOPICS.money", "overall"]) assert.ok(kb.dream.index.has(id), id);
  for (const id of ["GOALS.work", "GOALS.money", "GOALS.love", "support", "sun", "rahu", "brown", "kalakini"]) assert.ok(kb.luckycolor.index.has(id), id);
  for (const id of ["pl.ev.work", "move", "shop", "wedding", "wd.move.1", "car.gen", "phra"]) assert.ok(kb.planner.index.has(id), id);
  for (const id of ["lg.now.care.caution", "lg.maha.8", "lg.luck.resource", "lg.turn.west", "lg.next.money"]) assert.ok(kb.lifegraph.index.has(id), id);
  for (let i = 0; i < 100; i++) { assert.ok(kb.numbers.index.has("pair." + String(i).padStart(2, "0"))); assert.ok(kb.numbers.index.has("sum." + i)); }
  for (const id of ["pair.1", "pair.9", "sum", "kala", "pattern.aabb", "pattern.nozero"]) assert.ok(kb.numbers.index.has(id), id);
  assert.deepEqual([...kb.dream.ambiguous].sort(), ["ex", "love", "money", "work"]);
  assert.deepEqual([...kb.luckycolor.ambiguous].sort(), ["love", "money", "work"]);
  assert.deepEqual([...kb.planner.ambiguous], ["work"]);
  assert.deepEqual([...kb.lifegraph.ambiguous].concat([...kb.numbers.ambiguous]), []);
  const one = r => nonCoverage(d.validate(wrap([r]), { strict: true })).map(e => e.rule);
  for (const [s, id] of [["dream", "ex"], ["dream", "money"], ["dream", "love"], ["luckycolor", "work"], ["planner", "work"]]) {
    const rules = one(row(s, id, "overview"));
    assert.ok(rules.includes("R02-ambiguous") && !rules.includes("R02-item"), s + " " + id);
  }
  for (const [s, id] of [["dream", "sym.snake"], ["luckycolor", "GOALS.support"], ["planner", "pl.ev.move"], ["numbers", "pair.100"], ["numbers", "sum.100"],
    ["lifegraph", "lg.now.care.good"]]) assert.ok(one(row(s, id, "overview")).includes("R02-item"), s + " " + id);
  // no valid id of any system can be read in a deep/ path (S42a D9's rule, now for the system folder's rest)
  const tails = ["index.json", "manifest.json", ...["th", "en", "zh"].flatMap(l => AREAS.map(a => l + "/" + a + ".json"))];
  for (const s of ALL) for (const id of kb[s].ids) for (const t of tails) assert.ok(!t.includes(id + ".") && !t.includes(id + "/"), s + " " + id + " in " + t);
});

test("L3 a complete synthetic set of each batch-5 system passes --strict", async () => {
  const d = await D(), kb = d.loadKB();
  for (const system of B5) {
    const rows = pickSet(system, kb[system].ids);
    const res = d.validate(wrap(rows), { strict: true });
    assert.deepEqual(nonCoverage(res).map(e => e.rule + " " + e.row_id), [], system);
    assert.deepEqual(res.missing, [], system);
    assert.equal(res.accepted.length, rows.length, system);
  }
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

test("L4 the committed deep/: 16 systems, counts, rejects, re-id outcome", async () => {
  const d = await D(), kb = d.loadKB();
  assert.deepEqual(Object.keys(INDEX.files), ALL);
  assert.deepEqual(Object.keys(MAN.systems), ALL);
  const count = s => ROWS.filter(r => r.system === s && r.lang === "th").length; // relock6 (S44b): Thai rows; EN / ZH below
  // relock2 (S42m, owner entry 183 + standing approval 173): the counts of the S42m import (24 compat / pet re-id rows accepted)
  // relock5 (S42p, standing approval owner entry 173; fix6 of owner entry 184): the counts of the S42p import
  // relock9: + compatn; relock13: + fengshui; relock15; relock18: + bazi
  assert.deepEqual(ALL.map(count), [1092, 56, 84, 267, 348, 207, 147, 210, 153, 384, 63, 324, 99, 96, 252, 624, 147, 1623, 154]);
  // relock6 (S44b, OWNER APPROVED entry 189): + the EN / ZH rows of the five systems; the Thai counts above unchanged
  const lc = (s, l) => ROWS.filter(r => r.system === s && r.lang === l).length;
  assert.deepEqual(["tarot", "birthday", "zodiac", "palm", "face"].map(s => [lc(s, "en"), lc(s, "zh")]), [[1092, 1092], [56, 56], [84, 84], [267, 267], [348, 348]]);
  assert.equal(ROWS.length, 18964); // relock12, relock13; relock14 (S56); relock15 (S57); relock16 (S59); relock18: + 154 bazi; relock20
  assert.equal(MAN.totals.rows, 18964); // relock14 (S56); relock15 (S57); relock16 (S59); relock18; relock20
  // relock12, relock13 (+ 18 fengshui); // relock6: EN / ZH rows failing R08 / R09 stay rejected (S46); relock9: + 11 compatn; relock14 (S56); relock15 (S57)
  assert.equal(MAN.import.rejected.length, 26);
  const byRule = {};
  for (const x of MAN.import.rejected) for (const r of x.rules) byRule[r] = (byRule[r] || 0) + 1;
  assert.deepEqual(byRule, { "R09-finance": 4, "R09-purchase": 1, "R02-item": 15, "R12-dup-exact": 20, "R02-ambiguous": 6, "R08-unsafe": 1 }); // relock6, relock9, relock13
  assert.equal(MAN.import.missing.length, 125); // relock12, relock13 (+ 27 fengshui); // relock6: + the EN / ZH coverage gaps; relock9: + 11 compatn keys; relock14 (S56); relock15 (S57)
  const have = new Set(ROWS.map(r => r.row_id)), rej = new Map(MAN.import.rejected.map(x => [x.row_id, x.rules]));
  for (const x of MAN.import.rejected) assert.ok(!have.has(x.row_id), "rejected but committed: " + x.row_id);
  // relock2 (S42m, owner entry 183): the pet / compat re-id rows (full key paths) are accepted: all 24 committed, none listed rejected
  const reidRe = /^pet\.(species|coat|eyes|ears|face|NAMES)\.|^compat\.CAT\./;
  assert.deepEqual([...rej.keys()].filter(id => reidRe.test(id)), []);
  assert.equal([...have].filter(id => reidRe.test(id)).length, 60);
  // no committed row on an ambiguous id; the batch-5 qualified ids are in
  for (const r of ROWS) assert.ok(kb[r.system].index.has(r.item_id) && !(kb[r.system].ambiguous || new Set()).has(r.item_id), r.row_id);
  for (const id of ["dream.sym.money.overview.na", "dream.TOPICS.love.overview.na", "luckycolor.GOALS.work.overview.na", "planner.pl.ev.work.overview.na"]) {
    assert.ok(have.has(id), id);
  }
  // fix4 ids and the six fix3 duplicate ids are committed
  const FIX4 = ["astro.sun.11.love.na", "astro.day.house.5.work.na", "iching.57.work.na", "pet.up.study.na", "pet.curious.study.na", "pet.rat.study.na",
    "taksa.tk.boriwan.8.love.na", "taksa.tk.det.4.overview.na", "taksa.tk.kalakini.5.money.na"];
  const FIX3_DUPES = ["face.eye.dragon.work.na", "face.eye.elephant.overview.na", "palm.life.joined.wellbeing.na", "tarot.cups12.family.reversed",
    "tarot.pentacles04.work.upright", "tarot.wands14.money.upright"];
  for (const id of FIX4.concat(FIX3_DUPES)) { assert.ok(have.has(id), id); assert.ok(!rej.has(id), id); }
});

test("L5 numbers: no lottery wording; every committed row passes the CLI with --strict", () => {
  // relock2 (S42m): the class missed the spelling with mai taikhu + o ang; both spellings, with or without the tone mark
  const LOTTO = /หวย|เลขเด็ด|สลาก|ล[อ็]{1,2}ตเตอร[ีิ]่?|ถูกรางวัล|เสี่ยงโชค|(?:แทง|ซื้อ)เลข|เลขนำโชค|พนัน|lotter|彩票/i;
  const nums = ROWS.filter(r => r.system === "numbers");
  assert.equal(nums.length, 1868); // relock5 (S42p, 173 / 184): pair.1-9 / bare sum dropped (fix6); relock14 (S56): + 368 EN / 368 ZH; relock15: + 249 / 249
  assert.equal(nums.filter(r => r.lang === "th").length, 624); // relock14: Thai unchanged
  for (const r of nums) assert.doesNotMatch(textsOf(r).concat(r.item_th).join(" "), LOTTO, r.row_id);
  const dir = tmp();
  fs.writeFileSync(path.join(dir, "deep.jsonl"), ROWS.map(r => JSON.stringify(r)).join("\n") + "\n");
  const rep = JSON.parse(run(TOOL, ["--in", dir, "--strict", "--json"]).stdout);
  assert.deepEqual(rep.errors.filter(e => e.rule !== "R05-coverage").map(e => e.rule + " " + e.row_id), []);
  assert.equal(rep.accepted, ROWS.length);
});

test("L6 size and shipping: within 17 MiB; per-file caps; every indexed file published; fortune-deep draws nothing for batch 5", async () => {
  let total = 0;
  for (const p of walk(DEEP)) {
    const b = fs.readFileSync(path.join(DEEP, p));
    total += b.length;
    const fs13 = p.startsWith("fengshui/"); // relock13: feng shui files only 1.5 MB raw / 250 KiB gzip (owner entry 198)
    if (p.includes("/")) assert.ok(b.length <= (fs13 ? 1500 * 1000 : 600 * 1024) && zlib.gzipSync(b, { level: 9 }).length <= (fs13 ? 250 : 150) * 1024, p);
  }
  assert.ok(total <= 36 * 1024 * 1024, "deep/ total " + total); // relock13 (owner entry 198): 32 MiB; relock6 (OWNER APPROVED entry 189): 17 MiB exactly
  const B = await import(pathToFileURL(path.join(ROOT, "tools", "build-site.mjs")).href);
  const listed = [];
  for (const [s, L] of Object.entries(INDEX.files)) for (const [l, A] of Object.entries(L)) for (const a of Object.keys(A)) listed.push("deep/" + s + "/" + l + "/" + a + ".json");
  assert.deepEqual(B.publishedFiles(ROOT).filter(f => f.startsWith("deep/")).sort(), ["deep/index.json"].concat(listed).sort());
  // relock1 (S42i, owner entries 176 / 181): dream / lifegraph / numbers are read now (exactly the indexed file, exactly their own keys);
  // luckycolor / planner (no FortuneAI on their pages) still give nothing
  for (const s of B5) for (const a of AREAS) {
    const named = INDEX.files[s].th[a] || null; // relock4 (S42n): all five read now, luckycolor / planner included
    assert.equal(DP.fileOf(INDEX, s, "th", a), named, s + " " + a);
  }
  const two = { domain: "", items: [{ id: "sym.snake" }, { id: "pair.24" }] }, k = (item, alt) => Object.assign({ item, orient: "na", name: "" }, alt ? { alt } : {});
  assert.deepEqual(DP.keysOf({ ...two, domain: "dream" }), { system: "dream", one: true, keys: [k("sym.snake", "snake"), k("pair.24")] });
  assert.deepEqual(DP.keysOf({ ...two, domain: "lifegraph" }), { system: "lifegraph", one: true, keys: [k("sym.snake"), k("pair.24")] });
  assert.deepEqual(DP.keysOf({ ...two, domain: "numbers" }), { system: "numbers", pick: 3, keys: [k("pair.24")] }, "numbers: its own ids only"); // relock4
  // relock4 (S42n): luckycolor / planner exact keys (identity, bare id as alt for GOALS.<goal> / pl.ev.<event>)
  assert.deepEqual(DP.keysOf({ ...two, domain: "luckycolor" }), { system: "luckycolor", one: true, keys: [k("sym.snake"), k("pair.24")] });
  assert.deepEqual(DP.keysOf({ domain: "luckycolor", items: [{ id: "GOALS.support" }] }), { system: "luckycolor", one: true, keys: [k("GOALS.support", "support")] });
  assert.deepEqual(DP.keysOf({ domain: "planner", items: [{ id: "pl.ev.move" }, { id: "wd.move.1" }] }), { system: "planner", one: true, keys: [k("pl.ev.move", "move"), k("wd.move.1")] });
});
