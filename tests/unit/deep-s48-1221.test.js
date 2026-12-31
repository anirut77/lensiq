"use strict";
// tests/unit/deep-s48-1221.test.js — slot S48, owner entries 192 (Codex content ready: fix8, fixlang2, fixlang3) + 193 (parked 166
// closed: the love area stays for non-couple compat, no code change), on main 6aa158cd.
// Written and locked BEFORE the data (~/LENSIQ-field/evals/deep-s48-1221/, evals-locks/deep-s48-1221.sha256). No row text in this file.
// The importer and every rule are unchanged (EN / ZH R07 table, R08 / R09, --strict, 17 MiB cap, no precache). The import: the S47
// input (rebuilt from main: the committed rows + the rejected rows as last submitted; reproduces main byte for byte) with one
// --replace folder merged by precedence fixlang3 > fixlang2 (> fixlang, already in the base); fix8 rows whose row_id the base holds
// replace it, the other fix8 rows (new compatn CAT.* ids) are added to the input:
//   node tools/deep-import.mjs --in X/in --replace X/rep --strict --partial --out deep --rejects-tsv ux/deep-rejects-batch15.tsv
// Mechanical id fixes in the merge (reported, no text touched): fixlang3 repeats 3 row ids (the last version is kept); the fixlang3
// row face.chin.broad.family.na.en carries item_id "face.chin.broad" (the item id is "chin.broad"); 12 fixlang2 ZH rows use the old
// lang ids that S44b re-id'd (area social -> the item's own area; chin wide / narrow -> broad / pointed).
//   T1 counts per system x language and compatn; rejects per system x language and by rule; missing keys; the EN / ZH id set
//   T2 no ZH row has the persona name or the polite "you" in any text (ZH addresses with the plain form only); EN question hooks:
//      first-person / second-person counts pinned (as far as mechanically testable)
//   T3 compatn: CAT.money / CAT.work rows present (CAT.money overview still refused, R08); no CAT.<plain category> id committed;
//      fortune-deep reaches CAT.money / CAT.work exactly
//   T4 headings through the real FortuneAI filters (the page's own test for item_name): the Death card and short life line EN headings
//      are accepted; the only refused headings left are the 14 ZH Death card rows (no ZH title delivered; reported for Codex)
//   T5 size within 17 MiB and the per-file caps; per-system digests (Thai files unchanged)
// RE-LOCK relock1 (2026-12-21, slot S49 deep-s49-1221 on main 2a533c7c, OWNER APPROVED owner entry 195 (2026-12-21): EN / ZH rows for astro /
//   iching / compat / compatn, deep/ cap 17 -> 24 MiB; ~/LENSIQ-field/evals/deep-s48-1221/relock1/): T1 Thai and the five's EN / ZH counts
//   unchanged, + EN / ZH counts of the four, rows 8236 -> 9594, rejected 32 -> 96 per system x language and by rule as imported, the EN / ZH rule
//   pattern WIDENED (listed for Fable): R02-ambiguous, R09, R10-latin, R14-devnote added to R07 / R08; missing 50 -> 114 (compatn 5 -> 20); the
//   EN / ZH id set 3688 -> 5046 with its digest; T2 ZH rows 1842 -> 2526 (still no persona name, no polite you), EN hooks 3692 -> 5040, first
//   person 3224 -> 4290, you / your 34 -> 36; T3 the Thai compatn rows (lang th) as before; T4 + astro.en.day.sun.3 (1 EN heading refused by the
//   page filter, reported for Codex); T5 cap 24 MiB, digests of astro / compat / iching / compatn follow the import (Thai unchanged).
// RE-LOCK relock2 (2026-12-22, slot S52 deep-s52-1222 on main 599d4729, OWNER APPROVED owner entry 196: Codex dream EN / ZH rows + fix9 (parked 167
//   items 1, 2, 4, 5, 6); ~/LENSIQ-field/evals/deep-s48-1221/relock2/): T1 the counts of the S52 import: Thai compatn 142 -> 147 (fix9), tarot EN /
//   ZH 1092 / 1092 and birthday ZH 56 (fix9), + dream EN / ZH 304 / 303, rows 9594 -> 10212, rejected 96 -> 120 per system x language and by rule as
//   imported (R09-medical inside the unchanged EN / ZH pattern), missing 114 -> 144 (compatn 20 -> 15), the EN / ZH id set 5046 -> 5659 with its
//   digest; T2 ZH rows 2526 -> 2834 (still no persona name, no polite you), EN hooks 5040 -> 5650, first person 4290 -> 4893, you / your 36
//   unchanged; T3 Thai compatn 147, CAT.money overview now committed (fix9); T4 the ZH Death card headings now pass (fix9), + dream.zh.ancestor (1
//   heading refused, reported for Codex); T5 digests of tarot / birthday / dream / compatn follow the import.
// RE-LOCK relock3 (2026-12-22, slot S54 deep-s54-1222 on main c7a87d05, OWNER APPROVED owner entry 198 (parked 172, 2026-12-22): feng shui deep
//   system 18, Thai only; caps: feng shui files 1.5 MB / 250 KiB gzip, others unchanged, total 32 MiB; ~/LENSIQ-field/evals/deep-s48-1221/relock3/):
//   T1 ALL + fengshui (Thai 1596), rows 11808, rejected 138, per map + fengshui.th 18, by map + R08-unsafe 16, R08-hardlimit 3, R09-medical 1,
//   R07-deep 1 (all fengshui Thai), missing 171; EN / ZH id set unchanged; T5 per-file cap split (fengshui files 1.5 MB raw / 250 KiB gzip, all other
//   files 600 KiB / 150 KiB unchanged), total 24 -> 32 MiB, digest map + fengshui MQs55KComSWsCFiC6R9uI5 (others unchanged).
// RE-LOCK relock4 (2026-12-22, slot S56 deep-s56-1222 on main dc0414d8, owner entry 199: EN / ZH deep rows for pet, taksa, lek7 and numbers (partial)
//   under ?beta=1, fourteen systems with EN / ZH; ~/LENSIQ-field/evals/deep-s48-1221/relock4/): T1 + EN / ZH counts of pet / taksa / lek7 / numbers,
//   rows 13688, rejected 196, per map + the six new system x language keys, by map = the S56 map, the EN / ZH reject rule pattern WIDENED by
//   R12-dup-near / R13-foreign (existing rules; listed for Fable), missing 799, EN / ZH id set 5659 -> 7539; T2 ZH rows 2834 -> 3773, EN hooks 5650
//   -> 7532, first-person 4893 -> 6755, you / your still 36 (the new hooks add none); T5 all-language digests of pet / taksa / lek7 / numbers follow
//   the import (Thai unchanged).
// RE-LOCK relock5 (2026-12-22, slot S57 deep-s57-1222 on main f17e1802, coordinator brief S57, Fable content PASS on lang-team/: team EN / ZH for
//   planner, luckycolor, lifegraph, numbers gaps + feng shui fix10 / new3 under ?beta=1; ~/LENSIQ-field/evals/deep-s48-1221/relock5/): T1 Thai
//   fengshui 1596 -> 1623, numbers EN / ZH 368 -> 617, + planner 252 / 252, luckycolor 99 / 99, lifegraph 96 / 96 EN / ZH, rows 15107, rejected 178
//   (fengshui.th 18 -> gone; every other per-system count unchanged), byRule = the S57 map, missing 274, the EN / ZH id set 7539 -> 8931 with its new
//   digest; T2 ZH rows 3773 -> 4469 (persona / polite-you checks run on all of them), EN hooks 7532 -> 8924, first-person 6755 -> 8077, EN hooks that
//   say you / your 36 -> 37 (one team hook; listed for Fable); T5 all-language digests of fengshui, numbers, planner, luckycolor, lifegraph follow
//   the S57 import. Nothing loosened.
// RE-LOCK relock6 (2026-12-23, slot S59 deep-s59-1223 on main 50bc02a3, coordinator brief S59, Fable content PASS on the feng shui EN / ZH team
//   files: feng shui (system 18) EN / ZH under ?beta=1, LANGS_OF all eighteen; ~/LENSIQ-field/evals/deep-s48-1221/relock6/): T1 + feng shui EN / ZH
//   1623 / 1623, rows 15107 -> 18353 (rejects per system and by rule, missing unchanged), EN / ZH id set 8931 -> 12177 with its new digest; T2 ZH
//   rows 4469 -> 6092 (persona / polite-you checks on all of them, 0 hits), EN hooks 8924 -> 12170, first-person 8077 -> 11049, EN hooks with you /
//   your unchanged at 37 (the feng shui EN hooks add none); T5 the all-language feng shui digest follows the S59 import. Nothing loosened.
// RE-LOCK relock7 (2026-12-24, S66 polish, PARKED 177; ~/LENSIQ-field/evals/deep-s48-1221/relock7/): T5 the all-language feng shui digest
//   follows two one-row content nits in the feng shui EN / ZH files (pin re-pinned to the new exact value; nothing else changed).
// RE-LOCK relock8 (2026-12-24, slot fix10 deep-fix10-1225, branch integ-deep-fix10-1225 on main 2e6cd963, owner entry 212;
//   ~/LENSIQ-field/evals/deep-s48-1221/relock8/):
//   the pinned counts, reject / gap lists, id sets and digests follow the import of the CTO-written fixes of the batch-21 rejects: rows 18353 ->
//   18502 (+ 149 EN / ZH; every row of main byte-identical, Thai unchanged), rejected 178 -> 26 (EN / ZH 157 -> 5), missing 274 -> 125. Exact
//   values stay exact values.
//   Nothing loosened.
// RE-LOCK relock9 (2026-12-26, lane C deep-bazi-th-1226, branch integ-deep-bazi-th-1226 on main 13ada87e, owner inbox 216;
//   ~/LENSIQ-field/evals/deep-s48-1221/relock9/):
//   the pinned system lists, counts, row totals, digests and importer sha follow the import of the 154 Thai BaZi rows (system 19, Thai only): rows 18502
//   -> 18656, rows bytes 32336759 -> 32669791 (deep/ files 32789188 bytes, cap 33554432 unchanged); every row of main byte-identical; the importer changed
//   only by the bazi entries (sha 8d547db1 -> bd217845). Exact values stay exact values; no regex, cap or rule changed; nothing loosened. The change
//   itself is locked in tests/unit/deep-bazi-th-1226.test.js. No row text.
// RE-LOCK relock11 (2026-12-26, lane K deep-bazi-enzh-1226, owner inbox 218; ~/LENSIQ-field/evals/deep-s48-1221/relock11/):
//   the pinned counts, row totals, byte totals, digests and system / language lists follow the import of the 308 English + Chinese BaZi rows (154 EN +
//   154 ZH, system bazi; rows 18656 -> 18964, rows bytes 32669791 -> 33014344, deep/ files 33137689 bytes under the 36 MiB cap); every row of main byte-identical;
//   the importer is unchanged (sha bd217845). Exact values stay exact values; no regex, cap or rule changed; nothing loosened.
//   T1 rows 18964 and the EN / ZH id set (12634, digest); T2 ZH rows 6166 -> 6320; see the next lines for the person counts and digests. The change itself is locked in
//   tests/unit/deep-bazi-enzh-1226.test.js. No row text.
// RE-LOCK relock12 (2026-12-27, lane S deep-bazi-enzh-fix1-1227; ~/LENSIQ-field/evals/deep-s48-1221/relock12/):
//   the per-system digest of bazi (OxST.. -> wxgT..) follows the 12 owner-QA'd BaZi EN / ZH rows.
//   Exact values stay exact values; the importer is unchanged; every other row of deep/ byte-identical; nothing loosened. The change itself is locked
//   in tests/unit/deep-bazi-enzh-fix1-1227.test.js. No row text.
// RE-LOCK relock23 (2026-12-31, lane A integ-train-deep-1231, owner order Tum 31 Dec, PARKED 235; ~/LENSIQ-field/evals/deep-s48-1221/relock23/):
//   value only: the pinned deep digests / byte totals follow the 168 rows of deep-qa3-1229 (cumulative re-pin patch NEEDS-REPIN-deep-qa3-1229).
//   Exact values stay exact values; no assertion removed, skipped or loosened; no row text.
// RE-LOCK relock24 (2026-12-31, lane A integ-train-deep-b1-1231, owner order Tum 31 Dec; ~/LENSIQ-field/evals/deep-s48-1221/relock24/):
//   value only: the pinned deep digests / byte totals follow the 10 PASS Thai rows of deep-jan/batch1 (imported --strict --partial --replace).
//   Exact values stay exact values; the 16-byte window, 36 MiB cap and every assertion text unchanged; nothing loosened; no row text.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");
const crypto = require("node:crypto");
const { pathToFileURL } = require("node:url");

const ROOT = path.join(__dirname, "..", "..");
const DEEP = path.join(ROOT, "deep");
const D = () => import(pathToFileURL(path.join(ROOT, "tools", "deep-import.mjs")).href);
const DP = require(path.join(ROOT, "fortune-deep.js"));
const ALL = ["tarot", "birthday", "zodiac", "palm", "face", "astro", "compat", "iching", "pet", "taksa", "lek7", "dream", "luckycolor", "lifegraph",
  "planner", "numbers", "compatn", "fengshui", "bazi"]; // relock9 (lane C), relock3 (S54, owner entry 198)
const FIVE = ["tarot", "birthday", "zodiac", "palm", "face"];
const AREAS = ["overview", "love", "work", "money", "wellbeing", "family", "study"];
const json = rel => JSON.parse(fs.readFileSync(path.join(DEEP, rel), "utf8"));
const INDEX = json("index.json"), MAN = json("manifest.json");
const ROWS = [];
for (const [system, L] of Object.entries(INDEX.files)) for (const [lang, A] of Object.entries(L)) for (const [area, f] of Object.entries(A)) {
  const j = json(f.replace(/\?.*$/, ""));
  for (const [id, o] of Object.entries(j.items)) for (const [ori, r] of Object.entries(o)) ROWS.push({ system, item_id: id, area, orientation: ori, lang, ...r });
}
const textsOf = r => [r.why, ...r.deep_points, r.time_hint, ...r.actions, ...r.question_hooks, r.item_name || "", r.item_th || ""];

test("T1 counts per system x language and compatn; rejects per system x language and by rule; missing; the EN / ZH id set", () => {
  assert.deepEqual(Object.keys(INDEX.files), ALL);
  const c = (s, l) => ROWS.filter(r => r.system === s && r.lang === l).length;
  assert.deepEqual(ALL.map(s => c(s, "th")), [1092, 56, 84, 267, 348, 207, 147, 210, 153, 384, 63, 324, 99, 96, 252, 624, 147, 1623, 154]); // relock3: + fengshui; relock5
  assert.deepEqual(FIVE.map(s => [c(s, "en"), c(s, "zh")]), [[1092, 1092], [56, 56], [84, 84], [267, 267], [348, 348]]);
  assert.deepEqual(["astro", "iching", "compat", "compatn"].map(s => [c(s, "en"), c(s, "zh")]), [[207, 207], [210, 210], [147, 147], [147, 147]]); // relock1
  assert.deepEqual([c("dream", "en"), c("dream", "zh")], [321, 321]); // relock2 (S52)
  assert.deepEqual(["pet", "taksa", "lek7", "numbers"].map(s => [c(s, "en"), c(s, "zh")]), [[146, 147], [381, 384], [63, 63], [621, 623]]); // relock4 (S56), relock5
  assert.deepEqual(["planner", "luckycolor", "lifegraph"].map(s => [c(s, "en"), c(s, "zh")]), [[252, 252], [99, 99], [96, 96]]); // relock5 (S57)
  assert.deepEqual([c("fengshui", "en"), c("fengshui", "zh")], [1623, 1623]); // relock6 (S59)
  assert.equal(ROWS.length, 18964); assert.equal(MAN.totals.rows, 18964); // relock2, relock3; relock4 (S56); relock5 (S57); relock6 (S59); relock11
  const rej = MAN.import.rejected, per = {}, by = {};
  assert.equal(rej.length, 26); // relock2, relock3; relock4 (S56); relock5 (S57)
  for (const x of rej) {
    const m = /\.(en|zh)$/.exec(x.row_id), k = x.row_id.split(".")[0] + "." + (m ? m[1] : "th");
    per[k] = (per[k] || 0) + 1;
    for (const r of x.rules) by[r] = (by[r] || 0) + 1;
  }
  assert.deepEqual(per, { "pet.en": 1, "taksa.en": 2, "numbers.en": 1, "numbers.zh": 1, "compatn.th": 21 }); // relock2, relock3, relock4; relock5: fengshui.th gone (fix10)
  assert.deepEqual(by, { "R09-finance": 4, "R09-purchase": 1, "R02-item": 15, "R12-dup-exact": 20, "R02-ambiguous": 6, "R08-unsafe": 1 }); // relock2, relock3
  assert.ok(rej.filter(x => /\.(en|zh)$/.test(x.row_id)).every(x => x.rules.every(r => /^(R0[789]-|R02-ambiguous$|R10-latin$|R14-devnote$|R12-dup-near$|R13-foreign$)/.test(r))), // relock4
    "EN / ZH: R07 / R08 / R09 / R02-ambiguous / R10-latin / R14-devnote only (relock1: widened)");
  const have = new Set(ROWS.map(r => r.row_id));
  for (const x of rej) assert.ok(!have.has(x.row_id), "rejected and absent: " + x.row_id);
  assert.equal(MAN.import.missing.length, 125); // relock2, relock3; relock4 (S56); relock5 (S57)
  assert.equal(MAN.import.missing.filter(x => x.startsWith("compatn.")).length, 0); // relock2
  const ids = ROWS.filter(r => r.lang !== "th").map(r => r.row_id).sort();
  assert.equal(ids.length, 12634); // relock2, relock4, relock5, relock6; relock11: + 308 bazi
  assert.equal(crypto.createHash("sha256").update(ids.join("\n")).digest("base64url").slice(0, 22), "uD_GHzqFfmHgn_obck3w_Z"); // relock2, relock4, relock5, relock6; relock11
});

test("T2 ZH: no persona name, no polite you; EN hooks: first-person / second-person counts", () => {
  const zh = ROWS.filter(r => r.lang === "zh");
  assert.equal(zh.length, 6320); // relock2, relock4, relock5, relock6; relock11: + 154 bazi ZH
  for (const r of zh) for (const t of textsOf(r)) {
    assert.doesNotMatch(t, /\u80e1\u5927\u5e08/, r.row_id + ": persona name");
    assert.doesNotMatch(t, /\u60a8/, r.row_id + ": polite you");
  }
  const FIRST = /\b(I|I'm|I've|I'd|I'll|my|me|myself|mine)\b/, SECOND = /\b(you|your|you're|yourself|yours)\b/i;
  const hooks = ROWS.filter(r => r.lang === "en").flatMap(r => r.question_hooks);
  assert.equal(hooks.length, 12628); // relock2, relock4, relock5, relock6; relock11: + 154 bazi EN rows x 2
  assert.equal(hooks.filter(h => FIRST.test(h)).length, 11488, "first-person EN hooks"); // relock4, relock5, relock6; relock11: + 304 of the 308 bazi hooks
  assert.equal(hooks.filter(h => SECOND.test(h)).length, 37, "EN hooks that still say you / your"); // relock5 (S57): + 1 team hook
  for (const s of ["birthday"]) {
    const b = ROWS.filter(r => r.lang === "en" && r.system === s).flatMap(r => r.question_hooks);
    assert.ok(b.filter(h => FIRST.test(h)).length >= b.length - 6, s + ": the rewritten EN hooks are first person");
  }
});

test("T3 compatn: CAT.money / CAT.work rows present; no CAT.<plain category> id; fortune-deep reaches them exactly", async () => {
  const cn = ROWS.filter(r => r.system === "compatn" && r.lang === "th"); // relock1: the Thai rows
  assert.equal(cn.length, 147); // relock2 (fix9)
  const areas = id => cn.filter(r => r.item_id === id).map(r => r.area).sort();
  assert.deepEqual(areas("CAT.money"), ["family", "money", "overview"], "relock2: CAT.money overview came back (fix9)");
  assert.deepEqual(areas("CAT.work"), ["overview", "study", "work"]);
  for (const id of ["money", "work"]) assert.deepEqual(areas(id), [], "the bare ambiguous id never");
  assert.deepEqual(cn.filter(r => /^CAT\./.test(r.item_id) && !/^CAT\.(money|work)$/.test(r.item_id)).map(r => r.row_id), []);
  const kb = (await D()).loadKB();
  for (const r of cn) assert.ok(kb.compatn.index.has(r.item_id), r.row_id);
  const file = a => { const f = DP.fileOf(INDEX, "compatn", "th", a); return f ? json(f.replace(/\?.*$/, "")) : null; };
  for (const [id, a] of [["CAT.money", "money"], ["CAT.work", "work"], ["CAT.work", "overview"]]) {
    const K = DP.keysOf({ domain: "compatn", topic: a, items: [{ id, label: "", strength: 1 }] });
    const got = DP.rowsFor(file(a), K.keys, () => true, true);
    assert.equal(got.length, 1, id + " " + a); assert.equal(got[0].item, id, id + " " + a + ": the exact row");
  }
  assert.deepEqual(AREAS.filter(a => file(a)), AREAS, "compatn has a file per area");
});

test("T4 headings through the real FortuneAI filters: Death card / short life line EN accepted; only the ZH Death card refused", async () => {
  const F = (await D()).loadKB().filters, ok = t => !F.hardLimit(t) && F.isSafe(t);
  const refused = {};
  for (const r of ROWS.filter(x => x.lang !== "th" && typeof x.item_name === "string")) {
    if (!ok(r.item_name)) { const k = r.system + "." + r.lang + "." + r.item_id; refused[k] = (refused[k] || 0) + 1; }
  }
  assert.deepEqual(refused, { "astro.en.day.sun.3": 1, "dream.zh.ancestor": 1 }, "relock2: the ZH Death card title passes (fix9); astro EN / dream ZH (reported)");
  for (const [s, id] of [["tarot", "m13"], ["palm", "life.short"]]) {
    const en = ROWS.filter(r => r.system === s && r.item_id === id && r.lang === "en");
    assert.ok(en.length > 0, s + " " + id);
    for (const r of en) assert.ok(r.item_name.trim() && ok(r.item_name), r.row_id + ": the heading is drawn");
  }
});

test("T5 size within 17 MiB and the per-file caps; per-system digests, Thai files unchanged", () => {
  let total = 0;
  for (const p of fs.readdirSync(DEEP, { recursive: true })) {
    const f = path.join(DEEP, p);
    if (!fs.statSync(f).isFile()) continue;
    const b = fs.readFileSync(f);
    total += b.length;
    const fs3 = String(p).startsWith("fengshui" + path.sep); // relock3: feng shui files only 1.5 MB raw / 250 KiB gzip (owner entry 198)
    if (String(p).includes(path.sep)) assert.ok(b.length <= (fs3 ? 1500 * 1000 : 600 * 1024) && zlib.gzipSync(b, { level: 9 }).length <= (fs3 ? 250 : 150) * 1024, p);
  }
  assert.ok(total <= 36 * 1024 * 1024, "deep/ total " + total); // relock1 (owner entry 195), relock3 (owner entry 198): 32 MiB
  const digest = (s, langs) => {
    const L = INDEX.files[s], h = crypto.createHash("sha256");
    for (const l of Object.keys(L).sort()) if (!langs || langs.includes(l)) for (const a of Object.keys(L[l]).sort()) {
      const p = L[l][a].replace(/\?.*$/, "");
      h.update(p + "\0");
      h.update(fs.readFileSync(path.join(DEEP, p)));
    }
    return h.digest("base64url").slice(0, 22);
  };
  assert.deepEqual(Object.fromEntries(FIVE.map(s => [s, digest(s, ["th"])])), { tarot: "Ym_mlCRi8xAUrwa2oupox2", birthday: "VGcjafnwsUJQ1_GVd1uHLG",
    zodiac: "TTdF7TS1VopljOwjHe3COS", palm: "TntvjzMg6OrVPFozCubc3K", face: "guqP6KcS6sLlcB2nXxUHBo" }, "Thai unchanged");
  assert.deepEqual(Object.fromEntries(ALL.map(s => [s, digest(s)])), { tarot: "yEJjS4e0iYi7WVsksm5Yga", birthday: "1E1qwXgWY8_vadOUjxSAmO",
    zodiac: "20TjmJKmfdUIqBdhx0TaSA", palm: "OFWgvzjdAGvX0z-AWPwpTr", face: "pn0B27juDbrmOhLIi6yzOx", astro: "WMf1N-LUAPWXG871UprSOc",
    compat: "jYIdt7rQu582yklvko-CRL", iching: "qW2AQ4-hboSSD1bN3MyNgO", pet: "X3yWgtzVlAq_8jgMLvnRHb", taksa: "DOf56nAKXFJWLkPPgzad3L",
    lek7: "tDHHlWcwVGz24jiIX1LvYl", dream: "pwuxaskZIDYHf1AZdSKdCA", luckycolor: "Jxgqv4nYZHqCY-8RdFOoyS", lifegraph: "puquNCuRTEDFZZG77S2TwA",
    planner: "gDkVFsmzWeyoj3kN8lrzpx", numbers: "jHUZa2xJXTn7GsAaMRbCzO", compatn: "NEHxP5y9_6uGEXEfFLzdsB",
    fengshui: "AymgiBjYwvwk9xeozsFlMe", bazi: "NukECtlXrlPGPOddknPMtC" }); // relock11: bazi EN / ZH; relock9 (lane C): + bazi; relock3
});
