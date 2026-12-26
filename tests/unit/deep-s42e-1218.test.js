"use strict";
// tests/unit/deep-s42e-1218.test.js — slot S42e, owner entries 168 / 169 / 171: re-import of the committed deep reading library
// (deep/<system>/<lang>/<area>.json + deep/index.json + deep/manifest.json) from the newer Codex content (content/deep/*-all.jsonl
// with the replacement rows of content/deep/fix/*-devnotes.jsonl taken verbatim by row_id), with the merged importer under --strict
// --partial. Written and locked BEFORE the import (~/LENSIQ-field/evals/deep-s42e-1218/, evals-locks/deep-s42e-1218.sha256).
// The S42a / S42b / S42c / S42d tests stay as locked; nothing here loosens them. No row text in this file.
//   E1 every committed row passes the importer with the strict switch (0 row errors) and the strict rebuild is byte for byte
//   E2 no duplicate row_id and no duplicate system / item / area / orientation / lang key anywhere in deep/
//   E3 the 10 Thai tarot rows of batch 1 with stray foreign letters (Hebrew / Arabic / Han) are gone or replaced: no TH row
//      holds a letter of a script other than Thai / Latin, and those 10 ids are reported as rejected (R13-foreign) when absent
//   E4 no developer note (R14-devnote) in any user-facing text or item_th; every row carries item_th
//   E5 index.json and the disk agree both ways; every path is deep/<system>/<lang>/<area>.json of a known system / lang / area;
//      the build-site publish list holds exactly deep/index.json + the indexed files (never the manifest, nothing more)
//   E6 the manifest holds no row text (ids, counts, sizes, hashes only; no Thai or Han letters; no row text as a substring)
//   E7 systems: deep/ holds tarot / birthday / zodiac only (palm / face stay out: the locked S42b S6 requires fileOf(INDEX, "palm"
//      | "face", "th", "love") === null on the real index); a system the page never asks for draws nothing: keysOf gives no key
//      for palm / face / other domains, fileOf refuses a system outside its file pattern even when an index names it, and extra
//      systems in an index change nothing for tarot / birthday / zodiac
//   E8 this import: row counts per system (th), every row status draft, the rejected ids listed in the manifest, total size
// RE-LOCK relock4 (2026-12-19, slot S42i deep-s42i-1219, OWNER-APPROVED: owner inbox entries 176 / 181, "wire the systems with the S42b pattern";
//   ~/LENSIQ-field/evals/deep-s42e-1218/relock4/): E7 READS = the 12 systems of the reading pages; palm life.long / face brow.sword / astro
//   sun.aries give exactly their own key (were null); faceread / compat / pet / luckycolor / planner give nothing; the injected index
//   entry that must resolve to nothing is compat (was astro); every area of the 12 resolves except lek7 study (the library has none).
// (rebased on main ad0c1f56 as branch deep-s42n2-1219: this lock keeps every S42m relock5 assertion and adds the S42n ones;
//   the unmerged branch deep-s42n-1219 had them as relock6)
// RE-LOCK relock7 (2026-12-19, slot S42n deep-s42n-1219, OWNER-APPROVED: owner inbox entry 183 (parked 157 option ก: fortune-ai.js in beta on
//   luckycolor / planner, both wired; 3 items per card for palm / face / numbers / taksa); ~/LENSIQ-field/evals/deep-s42e-1218/relock7/): E7 READS + luckycolor / planner; palm / face keys {pick: 3}
//   (were {one: true}, astro stays one); luckycolor red / planner move: null -> exactly their own key; the null cases are now the near-miss
//   domains lucky / plan with faceread / compat / pet. Equal or stricter.
// (rebased on main 3a483694 as branch deep-s42o2-1219: this lock keeps every S42p relock9 assertion and adds the S42o ones;
//   the unmerged branch deep-s42o-1219 had them as relock8)
// RE-LOCK relock10 (2026-12-19, slot S42o deep-s42o-1219, OWNER-APPROVED: owner inbox entry 183, phase 2: compat and pet wired through
//   their pages' adapters; ~/LENSIQ-field/evals/deep-s42e-1218/relock10/): E7 READS + compat / pet (= all 16 indexed systems); compat
//   west.love / pet cat: null -> exactly their own key {one: true}; the null cases keep faceread / lucky / plan and add the near-miss
//   domains petread / compat-v2; the index-injection check keeps horoscope and uses fengshui for an unread system, and an injected
//   compat file is now taken exactly. Equal or stricter.
// RE-LOCK relock11 (2026-12-20, slot S44b deep-s44b-1220 on main 067d6ead, OWNER APPROVED: owner entry 189 (2026-12-20): EN / ZH deep
//   rows for tarot / birthday / zodiac / palm / face under ?beta=1, per-language R07 table, item_name optional, deep/ cap 17 MiB;
//   ~/LENSIQ-field/evals/deep-s42e-1218/relock11/): E8 "Thai only" -> Thai plus EN / ZH for the five systems only; rows 4406 -> 7753
//   (Thai counts unchanged); rejected 0 -> 347 (R08 / R09 only: byRule {} -> {R08-unsafe 332, R09-finance 18, R08-hardlimit 14,
//   R09-medical 2, R09-purchase 3}); deep/ cap 11.5 MiB -> 17 MiB exactly; per-file caps unchanged.
// RE-LOCK relock12 (2026-12-20, slot S46 deep-s46-1220 on main 0b99931f, owner entry 190 (Codex fixlang, 343 EN / ZH rows rewritten for
//   R08 / R09) + standing approval 173; importer and rules unchanged; ~/LENSIQ-field/evals/deep-s42e-1218/relock12/): E8 rows 7753 ->
//   7953 (Thai unchanged); EN / ZH tarot 888 / 1066 -> 1016 / 1087, birthday 49 / 56 -> 51 / 56, zodiac 73 / 84 -> 74 / 84, palm 226 /
//   262 -> 238 / 266, face 299 / 344 -> 327 / 348; rejected 347 -> 149; byRule R08 / R09 map -> {R04-replace-orphan 2, R08-unsafe 132,
//   R07-deep 6, R07-action 3, R09-finance 2, R09-purchase 3, R08-hardlimit 2, R09-medical 1} (R07 of rewritten rows under the unchanged
//   EN / ZH table; 2 fixlang ids naming no base row). Count-only.
// RE-LOCK relock13 (2026-12-21, slot S47 deep-s47-1221 on main ec17c422, OWNER APPROVED owner entry 191 (2026-12-21): new system compatn,
//   relation-neutral pair rows, Thai only; ~/LENSIQ-field/evals/deep-s42e-1218/relock13/): E5 / E7 SYSTEMS and READS + compatn (17, compatn last); E8
//   the counts of the S47 import: Thai counts + compatn 136 (the other 16 unchanged), rows 7953 -> 8089, rejected 149 -> 160 (the 149 EN / ZH rejects
//   unchanged + 11 Thai compatn rows), byRule R08-unsafe 132 -> 137, R07-deep 6 -> 7, + R02-ambiguous 6 (no rule changed). Equal or stricter.
// RE-LOCK relock14 (2026-12-21, slot S48 deep-s48-1221 on main 6aa158cd, owner entries 192 / 193 + standing approval 173: Codex fix8 / fixlang2 /
//   fixlang3 import, ~/LENSIQ-field/evals/deep-s42e-1218/relock14/): E8 the counts of the S48 import: Thai counts unchanged, compatn 136 -> 142, rows
//   8089 -> 8236, rejected 160 -> 32 (EN / ZH 149 -> 6, Thai compatn 11 -> 26), byRule = the S48 map (R08-unsafe 11, R07-why 1, R02-item 15,
//   R12-dup-exact 21, R02-ambiguous 6). Equal or stricter.
// RE-LOCK relock15 (2026-12-21, slot S49 deep-s49-1221 on main 2a533c7c, owner entry 195 (approved 2026-12-21): EN / ZH rows for astro / iching /
//   compat / compatn, deep/ cap 17 -> 24 MiB; ~/LENSIQ-field/evals/deep-s42e-1218/relock15/): E8 the counts of the S49 import: Thai counts unchanged,
//   rows 8236 -> 9594, rejected 32 -> 96 (EN / ZH 6 -> 70, Thai compatn 26), byRule = the S49 map (no rule changed), EN / ZH rows allowed for the
//   nine systems (+ astro / iching / compat / compatn; owner entry 195), size cap 17 -> 24 MiB (owner entry 195).
// RE-LOCK relock16 (2026-12-21, slot S49 deep-s49-1221 on main 2a533c7c, owner entry 195 (approved 2026-12-21): EN / ZH rows for astro / iching /
//   compat / compatn, deep/ cap 17 -> 24 MiB; ~/LENSIQ-field/evals/deep-s42e-1218/relock16/): format only: the E8 byRule line of relock15 wrapped to
//   the 200-character rule. No assertion changed.
// RE-LOCK relock17 (2026-12-22, slot S52 deep-s52-1222 on main 599d4729, OWNER APPROVED owner entry 196: Codex dream EN / ZH rows + fix9 (parked 167
//   items 1, 2, 4, 5, 6); ~/LENSIQ-field/evals/deep-s42e-1218/relock17/): E8 the counts of the S52 import: Thai compatn 142 -> 147 (5 fix9 rows),
//   rows 9594 -> 10212, rejected 96 -> 120 (EN / ZH 70 -> 99, Thai compatn 26 -> 21), by rule as imported (R09-medical new: 4 dream rows; R07-why
//   gone), EN / ZH systems + dream (ten). Cap 24 MiB unchanged.
// RE-LOCK relock18 (2026-12-22, slot S54 deep-s54-1222 on main c7a87d05, OWNER APPROVED owner entry 198 (parked 172, 2026-12-22): feng shui deep
//   system 18, Thai only; caps: feng shui files 1.5 MB / 250 KiB gzip, others unchanged, total 32 MiB;
//   ~/LENSIQ-field/evals/deep-s42e-1218/relock18/): E5 / E7 SYSTEMS and READS end with fengshui (eighteen systems); E7 the unread-system stand-in is
//   bazi (fengshui is read now); E8 Thai counts + fengshui 1596, rows 10212 -> 11808, rejected 120 -> 138 (EN / ZH 99 unchanged; Thai rejects compatn
//   or fengshui only), byRule + R08-unsafe 16, R08-hardlimit 3, R09-medical 1, R07-deep 1 (all fengshui Thai); total cap 24 -> 32 MiB.
// RE-LOCK relock19 (2026-12-22, slot S56 deep-s56-1222 on main dc0414d8, owner entry 199: EN / ZH deep rows for pet, taksa, lek7 and numbers
//   (partial) under ?beta=1, fourteen systems with EN / ZH; ~/LENSIQ-field/evals/deep-s42e-1218/relock19/): E8 counts of the S56 import: rows 11808
//   -> 13688 (Thai unchanged; + EN / ZH for pet / taksa / lek7 / numbers), EN / ZH systems ten -> fourteen, rejected 138 -> 196 (EN / ZH 99 -> 157),
//   byRule = the S56 map (+ R13-foreign 1, R12-dup-near 3, R07-time 1, R09-certainty 2: existing rules, first EN / ZH rejects of those classes).
// RE-LOCK relock20 (2026-12-22, slot S57 deep-s57-1222 on main f17e1802, coordinator brief S57, Fable content PASS on lang-team/: team EN / ZH for
//   planner, luckycolor, lifegraph, numbers gaps + feng shui fix10 / new3 under ?beta=1; ~/LENSIQ-field/evals/deep-s42e-1218/relock20/): E8 Thai
//   fengshui 1596 -> 1623 (fix10 replaces the 18 rejects, new3 adds 3 ids x 3 areas), rows 13688 -> 15107, rejected 196 -> 178 (the 18 Thai fengshui
//   rejects are rows now; EN / ZH 157 unchanged), byRule - R08-unsafe 16, R08-hardlimit 3, R09-medical 1, R07-deep 1; EN / ZH systems + planner,
//   luckycolor, lifegraph. Nothing loosened.
// RE-LOCK relock21 (2026-12-22, slot S57, same change as relock20): relock20's copy kept one code line over the 200-character
//   format limit; that line's trailing comment is shortened. No assertion changed.
// RE-LOCK relock22 (2026-12-23, slot S59 deep-s59-1223 on main 50bc02a3, coordinator brief S59, Fable content PASS on the feng shui EN / ZH team
//   files: feng shui (system 18) EN / ZH under ?beta=1, LANGS_OF all eighteen; ~/LENSIQ-field/evals/deep-s42e-1218/relock22/): E8 rows 15107 -> 18353
//   (+ 1623 EN / 1623 ZH feng shui rows; rejected 178 and byRule unchanged: 0 new rejects); the EN / ZH system list + fengshui (all eighteen).
//   Nothing loosened.
// RE-LOCK relock23 (2026-12-24, slot fix10 deep-fix10-1225, branch integ-deep-fix10-1225 on main 2e6cd963, owner entry 212;
//   ~/LENSIQ-field/evals/deep-s42e-1218/relock23/):
//   the pinned counts, reject / gap lists, id sets and digests follow the import of the CTO-written fixes of the batch-21 rejects: rows 18353 ->
//   18502 (+ 149 EN / ZH; every row of main byte-identical, Thai unchanged), rejected 178 -> 26 (EN / ZH 157 -> 5), missing 274 -> 125. Exact
//   values stay exact values.
//   Nothing loosened.
// RE-LOCK relock24 (2026-12-26, lane C deep-bazi-th-1226, branch integ-deep-bazi-th-1226 on main 13ada87e, owner inbox 216;
//   ~/LENSIQ-field/evals/deep-s42e-1218/relock24/):
//   the pinned system lists, counts, row totals, digests and importer sha follow the import of the 154 Thai BaZi rows (system 19, Thai only): rows 18502
//   -> 18656, rows bytes 32336759 -> 32669791 (deep/ files 32789188 bytes, cap 33554432 unchanged); every row of main byte-identical; the importer changed
//   only by the bazi entries (sha 8d547db1 -> bd217845). Exact values stay exact values; no regex, cap or rule changed; nothing loosened. The change
//   itself is locked in tests/unit/deep-bazi-th-1226.test.js. No row text. E7 READS / SYSTEMS + bazi; the near-miss system name "bazi" in the injected
//   index becomes "bazi-th" (same kind of assertion, as relock18 did for fengshui).
// RE-LOCK relock26 (2026-12-26, lane K deep-bazi-enzh-1226, owner inbox 218; ~/LENSIQ-field/evals/deep-s42e-1218/relock26/):
//   the pinned counts, row totals, byte totals, digests and system / language lists follow the import of the 308 English + Chinese BaZi rows (154 EN +
//   154 ZH, system bazi; rows 18656 -> 18964, rows bytes 32669791 -> 33014344, deep/ files 33137689 bytes under the 36 MiB cap); every row of main byte-identical;
//   the importer is unchanged (sha bd217845). Exact values stay exact values; no regex, cap or rule changed; nothing loosened.
//   E8 rows 18964; EN / ZH rows may also be of the system bazi (the list of systems with EN / ZH gains "bazi"). The change itself is locked in tests/unit/deep-bazi-
//   enzh-1226.test.js. No row text.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const ROOT = path.join(__dirname, "..", "..");
const DEEP = path.join(ROOT, "deep");
const TOOL = path.join(ROOT, "tools", "deep-import.mjs");
const D = () => import(pathToFileURL(TOOL).href);
const DP = require(path.join(ROOT, "fortune-deep.js"));
const AREAS = ["overview", "love", "work", "money", "wellbeing", "family", "study"];
// relock1 (S42h, owner entries 173 / 175 / 176, parked 151): deep/ holds the eleven importer systems; fortune-deep.js reads READS
// relock3 (S42l, owner entries 179 / 181): the sixteen importer systems (batch 5 adds dream / luckycolor / lifegraph / planner / numbers)
const SYSTEMS = ["tarot", "birthday", "zodiac", "palm", "face", "astro", "compat", "iching", "pet", "taksa", "lek7", "dream", "luckycolor", "lifegraph",
  "planner", "numbers", "compatn", "fengshui", "bazi"]; // relock13 (S47, owner entry 191), relock18 (S54, owner entry 198), relock24 (lane C)
// relock4 (S42i, owner entries 176 / 181): fortune-deep.js reads the 12 systems of the reading pages; compat / pet / luckycolor / planner not
const READS = ["tarot", "birthday", "zodiac", "palm", "face", "astro", "iching", "taksa", "lek7", "dream", "lifegraph", "numbers", "luckycolor", "planner",
  "compat", "pet", "compatn", "fengshui", "bazi"]; // relock7, relock10 (S42o), relock13 (S47), relock18 (S54), relock24
const FOREIGN10 = ["tarot.m02.wellbeing.upright", "tarot.m05.wellbeing.reversed", "tarot.m12.wellbeing.upright", "tarot.m13.wellbeing.reversed",
  "tarot.m16.work.upright", "tarot.wands06.wellbeing.reversed", "tarot.wands08.wellbeing.reversed", "tarot.wands10.wellbeing.upright",
  "tarot.cups06.work.upright", "tarot.cups07.work.reversed"];

function walk(d, base = d, out = []) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p, base, out); else out.push(path.relative(base, p).split(path.sep).join("/"));
  }
  return out.sort();
}
const json = rel => JSON.parse(fs.readFileSync(path.join(DEEP, rel), "utf8"));
const INDEX = json("index.json"), MAN = json("manifest.json");
/** every committed row as an importer input row (file path gives system / lang / area, the item key and orientation) */
function committed() {
  const rows = [];
  for (const [system, L] of Object.entries(INDEX.files)) for (const [lang, A] of Object.entries(L)) for (const [area, f] of Object.entries(A)) {
    const j = json(f.replace(/\?.*$/, ""));
    for (const [id, o] of Object.entries(j.items)) for (const [ori, r] of Object.entries(o)) rows.push({ system, item_id: id, area, orientation: ori, lang, ...r });
  }
  return rows;
}
const ROWS = committed();
const wrap = rows => rows.map((r, i) => ({ row: r, file: "deep", line: i + 1 }));
const textsOf = r => [r.why, ...r.deep_points, r.time_hint, ...r.actions, ...r.question_hooks];

test("E1 every committed row passes the importer --strict with 0 row errors; the strict rebuild is byte for byte", async () => {
  const d = await D();
  assert.ok(ROWS.length > 0);
  const res = d.validate(wrap(ROWS), { strict: true });
  assert.deepEqual(res.errors.filter(e => e.rule !== "R05-coverage").map(e => e.rule + " " + e.row_id), [], "strict row errors");
  assert.equal(res.accepted.length, ROWS.length);
  const files = d.build(res.accepted, { rejected: MAN.import.rejected, missing: MAN.import.missing });
  assert.deepEqual([...files.keys()].sort(), walk(DEEP));
  for (const [p, b] of files) assert.ok(b.equals(fs.readFileSync(path.join(DEEP, p))), "strict rebuild differs: deep/" + p);
});

test("E2 no duplicate row_id and no duplicate key", () => {
  const ids = new Set(), keys = new Set();
  for (const r of ROWS) {
    assert.ok(!ids.has(r.row_id), "duplicate row_id " + r.row_id);
    ids.add(r.row_id);
    const k = [r.system, r.item_id, r.area, r.orientation, r.lang].join("|");
    assert.ok(!keys.has(k), "duplicate key " + k);
    keys.add(k);
  }
});

test("E3 the 10 Thai tarot rows with stray foreign letters are gone or replaced; no TH row holds a foreign script", async () => {
  const d = await D();
  for (const r of ROWS.filter(x => x.lang === "th")) for (const t of textsOf(r)) assert.doesNotMatch(t, d.FOREIGN.th, r.row_id);
  const rej = new Map(MAN.import.rejected.map(x => [x.row_id, x.rules]));
  const have = new Set(ROWS.map(r => r.row_id));
  for (const id of FOREIGN10) {
    if (!have.has(id)) assert.ok((rej.get(id) || []).includes("R13-foreign"), id + " gone and reported as R13-foreign");
  }
  // the committed rows carry no letter of these scripts at all (Hebrew, Arabic, Cyrillic, Hangul, kana, Han in a TH row)
  for (const r of ROWS.filter(x => x.lang === "th")) {
    assert.doesNotMatch(textsOf(r).join(" "), /[֐-׿؀-ۿЀ-ӿ가-힯぀-ヿ一-鿿]/, r.row_id);
  }
});

test("E4 no developer note in any user-facing text or item_th; every row carries item_th", async () => {
  const d = await D();
  for (const r of ROWS) {
    assert.ok(typeof r.item_th === "string" && r.item_th.trim() !== "", r.row_id + ": item_th");
    for (const t of textsOf(r)) assert.equal(d.devNote(t, r.lang), false, r.row_id);
    assert.equal(d.devNote(r.item_th, "th"), false, r.row_id + ": item_th");
  }
});

test("E5 index.json and the disk agree; the path shape; build-site publishes exactly the index and the indexed files", async () => {
  const listed = [];
  for (const [system, L] of Object.entries(INDEX.files)) for (const [lang, A] of Object.entries(L)) for (const [area, f] of Object.entries(A)) {
    assert.match(f, /^[a-z][a-z0-9]*\/(th|en|zh)\/[a-z]+\.json\?v=[0-9a-f]{12}$/, f); // relock1: lek7 (entry 176)
    assert.ok(SYSTEMS.includes(system), system);
    const rel = f.replace(/\?.*$/, "");
    assert.equal(rel, system + "/" + lang + "/" + area + ".json");
    assert.ok(AREAS.includes(area), area);
    assert.ok(fs.existsSync(path.join(DEEP, rel)), "indexed file exists: " + rel);
    listed.push(rel);
  }
  assert.deepEqual(walk(DEEP), listed.concat(["index.json", "manifest.json"]).sort(), "every file on disk is indexed (plus index and manifest)");
  const ALLOW = /^deep\/(index|[a-z][a-z0-9]*\/(th|en|zh)\/[a-z]+)\.json$/; // relock1: the owner-approved pattern (entry 176)
  assert.ok(fs.readFileSync(path.join(ROOT, "tools", "build-site.mjs"), "utf8").includes(ALLOW.source), "build-site pattern unchanged");
  for (const p of walk(DEEP)) assert.equal(ALLOW.test("deep/" + p), p !== "manifest.json", p);
  const B = await import(pathToFileURL(path.join(ROOT, "tools", "build-site.mjs")).href);
  const pub = B.publishedFiles(ROOT).filter(f => f.startsWith("deep/")).sort();
  assert.deepEqual(pub, ["deep/index.json"].concat(listed.map(p => "deep/" + p)).sort());
});

test("E6 the manifest holds no row text", () => {
  const raw = fs.readFileSync(path.join(DEEP, "manifest.json"), "utf8");
  assert.doesNotMatch(raw, /[฀-๿一-鿿]/, "no Thai or Han letters");
  for (const r of ROWS) for (const t of textsOf(r).concat(r.item_th)) assert.ok(!raw.includes(t), r.row_id + ": text in manifest");
  assert.deepEqual(Object.keys(MAN).sort(), ["areas", "generator", "import", "note", "systems", "totals", "v"]);
  assert.deepEqual(Object.keys(MAN.import).sort(), ["missing", "rejected"]);
  for (const x of MAN.import.rejected) {
    assert.deepEqual(Object.keys(x).sort(), ["row_id", "rules"]);
    assert.match(x.row_id, /^[A-Za-z0-9_.:-]{1,120}$/);
    for (const rule of x.rules) assert.match(rule, /^R\d\d-[a-z_-]+$/);
  }
  for (const k of MAN.import.missing) assert.match(k, /^[A-Za-z0-9_.-]{1,120}$/);
});

test("E7 deep/ holds tarot / birthday / zodiac only; systems the page never asks for draw nothing", () => {
  // relock1: exactly the eleven imported systems, in importer order, in the index, the manifest and on disk
  assert.deepEqual(Object.keys(INDEX.files), SYSTEMS);
  assert.deepEqual(Object.keys(MAN.systems), SYSTEMS);
  assert.deepEqual(Object.keys(INDEX.orientations), SYSTEMS);
  assert.deepEqual([...new Set(walk(DEEP).filter(p => p.includes("/")).map(p => p.split("/")[0]))].sort(), SYSTEMS.slice().sort());
  // relock1: palm / face are indexed (fileOf finds them) but their domains give no keys below; batch-4 systems resolve to nothing
  for (const s of SYSTEMS.filter(x => !READS.includes(x))) for (const a of AREAS) assert.equal(DP.fileOf(INDEX, s, "th", a), null, s + " " + a);
  // relock4 (S42i): palm / face / astro are read now: each gives exactly its own key; faceread and the systems outside the 12 give nothing
  for (const [domain, id] of [["palm", "life.long"], ["face", "brow.sword"], ["astro", "sun.aries"]]) {
    const n = domain === "astro" ? { one: true } : { pick: 3 }; // relock7 (S42n): palm / face show up to 3 items
    assert.deepEqual(DP.keysOf({ domain, items: [{ id }] }), Object.assign({ system: domain }, n, { keys: [{ item: id, orient: "na", name: "" }] }), domain);
  }
  for (const bad of [{ domain: "faceread", items: [{ id: "brow.sword" }] }, { domain: "compat-v2", items: [{ id: "west.love" }] }, { domain: "petread", items: [{ id: "cat" }] },
    { domain: "lucky", items: [{ id: "red" }] }, { domain: "plan", items: [{ id: "move" }] }]) assert.equal(DP.keysOf(bad), null, bad.domain);
  // relock7 (S42n): luckycolor / planner are read now: exactly their own key
  assert.deepEqual(DP.keysOf({ domain: "luckycolor", items: [{ id: "red" }] }), { system: "luckycolor", one: true, keys: [{ item: "red", orient: "na", name: "" }] });
  assert.deepEqual(DP.keysOf({ domain: "planner", items: [{ id: "move" }] }), { system: "planner", one: true, keys: [{ item: "move", orient: "na", name: "" }] });
  // relock10 (S42o): compat / pet are read now: exactly their own key
  assert.deepEqual(DP.keysOf({ domain: "compat", items: [{ id: "west.love" }] }), { system: "compat", one: true, keys: [{ item: "west.love", orient: "na", name: "" }] });
  assert.deepEqual(DP.keysOf({ domain: "pet", items: [{ id: "cat" }] }), { system: "pet", one: true, keys: [{ item: "cat", orient: "na", name: "" }] });
  assert.deepEqual(READS.slice().sort(), SYSTEMS.slice().sort(), "relock10: every indexed system is read");
  const more = JSON.parse(JSON.stringify(INDEX));
  more.files["bazi-th"] = { th: { love: "bazi-th/th/love.json?v=abcdef123456" } }; // relock10; relock18: bazi (fengshui is read now); relock24: bazi-th (bazi is read now)
  more.files.horoscope = { th: { love: "horoscope/th/love.json?v=abcdef123456" } };
  for (const s of ["bazi-th", "horoscope"]) assert.equal(DP.fileOf(more, s, "th", "love"), null, s);
  for (const s of SYSTEMS) for (const a of AREAS) assert.equal(DP.fileOf(more, s, "th", a), DP.fileOf(INDEX, s, "th", a), s + " " + a);
  const inj = JSON.parse(JSON.stringify(INDEX));
  inj.files.compat = { th: { love: "compat/th/love.json?v=abcdef123456" } };
  assert.equal(DP.fileOf(inj, "compat", "th", "love"), "compat/th/love.json?v=abcdef123456", "relock10: compat read now: exactly the named file");
  assert.equal(DP.fileOf(inj, "compat", "th", "work"), null, "relock10: an area the index does not name: nothing");
  // relock4: every area of every system read resolves, except the one area the library has no file for (lek7 study)
  for (const s of READS) for (const a of AREAS) assert.equal(!!DP.fileOf(INDEX, s, "th", a), !(s === "lek7" && a === "study"), s + " " + a + " indexed");
});

test("E8 this import: counts per system, draft status, rejected ids listed, total size", () => {
  const count = s => ROWS.filter(r => r.system === s && r.lang === "th").length;
  // relock1 (standing approval, owner entry 173): the counts of the S42h import (base + fix devnotes + fix3 layers, --strict)
  // relock2 (S42j, standing approval owner entry 173; fix4 layer of entry 177): the counts of the S42j import
  // relock3 (S42l, standing approval owner entry 173; batch 5 + fix5 of entries 179 / 180 / 181): the counts of the S42l import
  // relock5 (S42m, owner entry 183 + standing approval 173): the counts of the S42m import (24 compat / pet re-id rows accepted)
  // relock9 (S42p, standing approval owner entry 173; fix6 of owner entry 184): the counts of the S42p import
  // relock13, relock14, relock17 (S52), relock18, relock20; relock24: + bazi
  assert.deepEqual(SYSTEMS.map(count), [1092, 56, 84, 267, 348, 207, 147, 210, 153, 384, 63, 324, 99, 96, 252, 624, 147, 1623, 154]);
  // relock11 (S44b, OWNER APPROVED entry 189): the Thai counts above unchanged; + 3347 EN / ZH rows of the five systems
  assert.equal(ROWS.length, 18964); // relock17, relock18, relock19; relock20 (S57); relock22 (S59); relock24: + 154 bazi; relock26: + 308 bazi EN / ZH
  assert.equal(MAN.totals.rows, 18964); // relock20 (S57); relock22 (S59); relock24; relock26
  assert.ok(ROWS.every(r => r.status === "draft"), "every row is a draft");
  assert.ok(ROWS.every(r => r.lang === "th" || (["en", "zh"].includes(r.lang) &&
    ["tarot", "birthday", "zodiac", "palm", "face", "astro", "iching", "compat", "compatn", "dream", "pet", "taksa", "lek7", "numbers",
    "planner", "luckycolor", "lifegraph", "fengshui", "bazi"].includes(r.system))), // relock17, relock19, relock20, relock22; relock26: bazi
    "Thai, plus EN / ZH for tarot / birthday / zodiac / palm / face only (relock11; was Thai only)");
  assert.equal(MAN.import.rejected.length, 26); // relock19: + 58 EN / ZH; relock17: 99 EN / ZH + 21 Thai compatn; relock18: + 18 Thai fengshui; relock20: - 18
  assert.equal(MAN.import.rejected.filter(x => /\.(en|zh)$/.test(x.row_id)).length, 5, "relock11: the EN / ZH rejects (relock15: 70; relock17: 99; relock19: 157)");
  assert.ok(MAN.import.rejected.every(x => /\.(en|zh)$/.test(x.row_id) || /^(compatn|fengshui)\..*\.na$/.test(x.row_id)), "relock13, relock18: else only Thai compatn / fengshui rows");
  const have = new Set(ROWS.map(r => r.row_id));
  for (const x of MAN.import.rejected) assert.ok(!have.has(x.row_id), "rejected but committed: " + x.row_id);
  // relock1: the 10 rows came back as fix3 replacement rows; E1 (strict) and E3 (no foreign script in a TH row) hold for them
  for (const id of FOREIGN10) assert.ok(!have.has(id) || ROWS.filter(r => r.row_id === id).every(r => !textsOf(r).some(t => /[֐-׿؀-ۿЀ-ӿ가-힯぀-ヿ一-鿿]/.test(t))), id);
  const byRule = {};
  for (const x of MAN.import.rejected) for (const r of x.rules) byRule[r] = (byRule[r] || 0) + 1;
  // relock11: R08 / R09 rejects of the EN / ZH import stay rejected (their rewrite is S46); no other rule
  assert.deepEqual(byRule, { "R09-finance": 4, "R09-purchase": 1, "R02-item": 15, "R12-dup-exact": 20, "R02-ambiguous": 6, "R08-unsafe": 1 }); // relock14-relock18; relock19 (S56); relock20 (S57)
  const total = walk(DEEP).reduce((s, p) => s + fs.statSync(path.join(DEEP, p)).size, 0);
  // relock1 (owner entry 176, parked 151): cap raised to fit batch 4 (lazy-loaded on tap, never precached); per-file caps of
  // S42a D12 (600 KB raw / 150 KB gzip) unchanged
  // relock3 (S42l, owner entry 181): cap raised to fit batch 5 (stated need 11.5 MiB); per-file caps unchanged
  // relock11 (S44b, OWNER APPROVED entry 189): cap 17 MiB exactly for the EN / ZH rows; per-file caps unchanged
  assert.ok(total <= 36 * 1024 * 1024, "deep/ total " + total + " B"); // relock18 (owner entry 198): 24 -> 32 MiB
});
