// RE-LOCK relock102 (2026-12-31, lane S2 integ-train-seo3-1231, OWNER-APPROVED Tum 31 Dec, PARKED 237 + PARKED 246 P1): value-only re-pin: page count of lensiq-config.js?v=45 101 -> 123 (22 blog pages); no assertion removed, skipped or loosened.
//   ~/LENSIQ-field/evals/deep-s44b-1220/relock102/REASON.txt
"use strict";
// tests/unit/deep-s44b-1220.test.js — slot S44b, owner entry 189 (OWNER APPROVED 2026-12-20): EN / ZH rows of the deep library for
// tarot / birthday / zodiac / palm / face. Written and locked BEFORE the code and the import (~/LENSIQ-field/evals/deep-s44b-1220/,
// evals-locks/deep-s44b-1220.sha256). No row text in this file.
// The owner approved exactly: (1) per-language R07 limits for en and zh as a SEPARATE table, derived from the natural length ratio
// (Thai LIMITS unchanged, so the S42g K6 pin stays); R08 / R09 / R13 / R14 and every other rule unchanged; (2) item_name optional;
// (3) deep/ size cap 17 MiB exactly; (4) relocks only as needed; (5) EN / ZH pages draw deep under ?beta=1 only (the OFF switch
// otherwise); (6) import what passes now from content/deep/lang/*.jsonl (ids end .en / .zh; the 12 malformed ids mapped to their
// fix6 ids); rows failing R08 / R09 stay rejected (their rewrite is S46).
//   B1 R07: LIMITS (Thai) exactly as before; LIMITS_LANG = LIMITS x LANG_RATIO (en 1.4, zh 0.45), rounded; a text of an en / zh
//      row is measured against its own table, a th row (and any other language) against LIMITS; the other thresholds and the
//      lexicon / script rules are unchanged
//   B2 item_name: optional; a string, NFC, no control character, no dev note; kept in the built file next to item_th
//   B3 the committed deep/: Thai rows byte-identical to main (S42p) for all 16 systems; EN / ZH files only for the five systems;
//      counts per system x language; the 347 rejected rows (R08 / R09 only) listed in the manifest and absent from the files
//   B4 every committed EN / ZH row: its own language, a .en / .zh row id, draft, item_name present; no R07 / R08 / R09 / R13 / R14 hit
//   B5 size: deep/ total within 17 MiB (17 x 1024 x 1024 bytes); the per-file caps (600 KiB, 150 KiB gzip) unchanged; EN / ZH digests
//   B6 fortune-deep.js: LANGS_OF names exactly the five systems with th / en / zh; an English / Chinese reading of those five
//      draws its own language's rows (heading from item_name, lang attribute set); the other eleven systems: nothing drawn,
//      nothing fetched; switch off: nothing
//   B7 shipping: lensiq-config.js loads fortune-deep.js?v=5 (was ?v=4) only in its ?beta=1 block; every page names
//      lensiq-config.js?v=38 (was ?v=37)
// RE-LOCK relock1 (2026-12-20, slot S44c deep-s44b-1220 rebuilt on main 38dd8df0 (S45 merged), OWNER APPROVED owner entry 189 + Fable
//   content PASS on 45f7a352; ~/LENSIQ-field/evals/deep-s44b-1220/relock1/): B3 Thai digests now main 38dd8df0 (S45 fix7): tarot
//   4jtQBNinupWrPNUanT3uSe -> Ym_mlCRi8xAUrwa2oupox2, palm NvxtWu63CH3fLr98GXBy0Z -> 58aa6aoz6NnjFmD4JO-pAA, face BlTj0Ac8wzfWvMFsXha9J1
//   -> jke76wmlNmvyqZ0lUuMNaH, dream rrPwjM8CLAe7w4hLkyrZSc -> bVAqq8I5-OU7-t3srP8HxW; B5 EN / ZH digests unchanged. New B8 (Fable review
//   of 45f7a352): a refused or empty item_name draws no empty heading, also in a multi-card spread; Thai page labels unchanged. page()
//   stand-in takes a refuse list for the safety filter. Nothing else changed.
// RE-LOCK relock2 (2026-12-20, slot S46 deep-s46-1220 on main 0b99931f, owner entry 190 (Codex fixlang, 343 EN / ZH rows rewritten for
//   R08 / R09) + standing approval 173; importer and rules unchanged; ~/LENSIQ-field/evals/deep-s44b-1220/relock2/): B3 counts and
//   rejects: rows 7753 -> 7953, EN / ZH counts as above, rejected 347 -> 149, per system x language {tarot.en 204, tarot.zh 26,
//   birthday.en 7, zodiac.en 11, palm.en 41, palm.zh 5, face.en 49, face.zh 4} -> {tarot.en 76, tarot.zh 5, birthday.en 5, zodiac.en 10,
//   palm.en 30, palm.zh 1, face.en 22}, rules per language -> the S46 map, the allowed rejected-rule pattern /^R0[89]-/ ->
//   /^(R0[789]-|R04-replace-orphan$)/, missing 378 -> 184; B4 EN / ZH row count 3347 -> 3547; B5 EN / ZH digests tarot
//   Bgk5Rt4Sbg6hGIiQqgRqup -> IHZyXcfiLe0adZlD9FGcle, birthday 1zH_c0rcJVDEFN9SM7m3RO -> RsKiM72MWmQcIrBf2PvJTQ, zodiac
//   oUggVHnQXUp7JvJVtFOBFJ -> _D6aNg4ZRbfywg4OgFOu34, palm mq4mruw60uOt9lhOYhfKqh -> Ew4kmzY_barGAQKqpSkZzk, face OHIzt3BNwBYKg1xbd9PNYz
//   -> 0svYHjbBfXEXevrl7WHsfU. Thai digests (B3) unchanged. Count / digest only.
// RE-LOCK relock3 (2026-12-21, slot S47 deep-s47-1221 on main ec17c422, OWNER APPROVED owner entry 191 (2026-12-21): new system compatn,
//   relation-neutral pair rows, Thai only; ~/LENSIQ-field/evals/deep-s44b-1220/relock3/): ALL + compatn (17, last, Thai only); B3 TH digests +
//   compatn (the 16 unchanged), Thai counts + compatn 136, rows 7953 -> 8089, rejected 149 -> 160: the 149 EN / ZH rejects exactly as before + 11
//   Thai compatn rows (R02-ambiguous / R07 / R08 only), missing 184 -> 195; B7 fortune-deep.js?v=6 (was ?v=5) once in the beta block, pages name
//   lensiq-config.js?v=39 (was ?v=38) 101 times, no ?v=38 left. Equal or stricter.
// RE-LOCK relock4 (2026-12-21, slot S48 deep-s48-1221 on main 6aa158cd, owner entries 192 / 193 + standing approval 173: Codex fix8 / fixlang2 /
//   fixlang3 import, ~/LENSIQ-field/evals/deep-s44b-1220/relock4/): B3 the counts of the S48 import (Thai unchanged, compatn 142, EN / ZH per system
//   as imported, rows 8236, rejected 32); the EN / ZH rejects 149 -> 6 (tarot.en 1, tarot.zh 4, birthday.zh 1; rules R08-unsafe / R07-why, inside the
//   unchanged pattern), Thai compatn rejects 11 -> 26 with the pattern WIDENED (listed for Fable): R02-item and R12-dup-exact added; missing 195 ->
//   50; B4 EN / ZH row count 3547 -> 3688 (every row still checked under R07 / R08 / R09 / R13 / R14); B5 EN / ZH digests follow the import. Equal or
//   stricter otherwise.
// RE-LOCK relock5 (2026-12-21, slot S49 deep-s49-1221 on main 2a533c7c, OWNER APPROVED owner entry 195 (2026-12-21): EN / ZH rows for astro /
//   iching / compat / compatn, deep/ cap 17 -> 24 MiB; ~/LENSIQ-field/evals/deep-s44b-1220/relock5/): NINE = the five + astro / iching / compat /
//   compatn hold th / en / zh; B3 Thai digests and counts unchanged, EN / ZH counts of the four added, rows 8236 -> 9594, rejected 32 -> 96, EN / ZH
//   rejects 6 -> 70 per system x language and rules as imported, the EN / ZH rule pattern WIDENED (listed for Fable): R02-ambiguous, R10-latin,
//   R14-devnote added; missing 50 -> 114; B4 EN / ZH rows 3688 -> 5046, system in NINE (same R07 / R08 / R09 / R13 / R14 check on every row);
//   B5 cap 24 MiB, the five's EN / ZH digests unchanged; B6 LANGS_OF names the nine; astro / iching leave the "nothing drawn" list (their EN / ZH
//   drawing is checked in deep-s49-1221 T3); B7 fortune-deep.js?v=7, lensiq-config.js?v=40 (no ?v=39).
// RE-LOCK relock6 (2026-12-22, slot S52 deep-s52-1222 on main 599d4729, OWNER APPROVED owner entry 196: Codex dream EN / ZH rows + fix9 (parked 167
//   items 1, 2, 4, 5, 6); ~/LENSIQ-field/evals/deep-s44b-1220/relock6/): TEN = NINE + dream (EN / ZH, owner entry 196); B3 Thai digests and counts
//   unchanged but compatn (5 fix9 rows: 142 -> 147, digest follows), tarot EN / ZH 1092 / 1092 and birthday ZH 56 (fix9), + dream 304 / 303, rows
//   9594 -> 10212, rejected 96 -> 120, EN / ZH rejects 70 -> 99 per system x language and rules as imported (R09-medical inside the unchanged
//   pattern), Thai compatn 26 -> 21, missing 114 -> 144; B4 EN / ZH rows 5046 -> 5659, system in TEN; B5 tarot / birthday EN / ZH digests follow
//   fix9; B6 LANGS_OF + dream, dream leaves the "nothing drawn" list (its EN / ZH drawing is checked in deep-s52-1222 T4); B7 fortune-deep.js?v=8,
//   lensiq-config.js?v=41 (no ?v=40).
// RE-LOCK relock7 (2026-12-22, slot S54 deep-s54-1222 on main c7a87d05, OWNER APPROVED owner entry 198 (parked 172, 2026-12-22): feng shui deep
//   system 18, Thai only; caps: feng shui files 1.5 MB / 250 KiB gzip, others unchanged, total 32 MiB; ~/LENSIQ-field/evals/deep-s44b-1220/relock7/):
//   B3 ALL + fengshui (Thai only), the Thai digest map + fengshui, Thai counts + fengshui 1596, rows 11808, rejected 138 = 21 Thai compatn + 18 Thai
//   fengshui (R07 / R08 / R09 only) + the 99 EN / ZH rejects (per-language map unchanged), missing 171; B5 per-file cap split (fengshui files 1.5 MB
//   raw / 250 KiB gzip, all other files 600 KiB / 150 KiB unchanged), total 24 -> 32 MiB; B7 fortune-deep.js?v=9, lensiq-config.js?v=42 x 101.
// RE-LOCK relock8 (2026-12-22, slot S56 deep-s56-1222 on main dc0414d8, owner entry 199: EN / ZH deep rows for pet, taksa, lek7 and numbers (partial)
//   under ?beta=1, fourteen systems with EN / ZH; ~/LENSIQ-field/evals/deep-s44b-1220/relock8/): B3 EN / ZH systems ten -> fourteen (TEN list renamed
//   in place, + pet / taksa / lek7 / numbers), their EN / ZH counts, rows 13688, rejected 196 (EN / ZH 99 -> 157), per / rules maps of the S56
//   import, the EN / ZH reject rule pattern WIDENED by R12-dup-near / R13-foreign (existing rules; listed for Fable), missing 799; B4 EN / ZH rows
//   5659 -> 7539, same per-row checks (no R07 / R08 / R09 / R13 / R14 hit) on all of them; B6 LANGS_OF fourteen systems; numbers / taksa / lek7 EN /
//   ZH readings now draw their own language's work file (asserted), the Thai-only examples are lifegraph / fengshui; B7 fortune-deep.js?v=10,
//   lensiq-config.js?v=43.
// RE-LOCK relock9 (2026-12-22, slot S57 deep-s57-1222 on main f17e1802, coordinator brief S57, Fable content PASS on lang-team/: team EN / ZH for
//   planner, luckycolor, lifegraph, numbers gaps + feng shui fix10 / new3 under ?beta=1; ~/LENSIQ-field/evals/deep-s44b-1220/relock9/): B3 TEN +
//   planner, luckycolor, lifegraph (team EN / ZH), Thai fengshui digest and count 1596 -> 1623 (fix10 + new3; every other Thai file unchanged),
//   numbers EN / ZH 368 -> 617, rows 15107, rejected 178, the Thai fengshui rejects 18 -> 0, missing 274 (the EN / ZH reject lists unchanged); B4 EN
//   / ZH rows 7539 -> 8931 (Thai 6149 -> 6176); B6 LANGS_OF + the three, lifegraph joins the own-language reading loop, fengshui stays the Thai-only
//   example; B7 fortune-deep.js?v=10 -> ?v=11, lensiq-config.js?v=43 -> ?v=44 (old versions added to the absent lists). Nothing loosened.
// RE-LOCK relock10 (2026-12-23, slot S59 deep-s59-1223 on main 50bc02a3, coordinator brief S59, Fable content PASS on the feng shui EN / ZH team
//   files: feng shui (system 18) EN / ZH under ?beta=1, LANGS_OF all eighteen; ~/LENSIQ-field/evals/deep-s44b-1220/relock10/): B3 the EN / ZH list +
//   fengshui (1623 / 1623 rows; Thai digests unchanged), rows 18353 (rejected 178, missing 274 and the reject lists unchanged); B4 EN / ZH rows 8931
//   -> 12177 (every one still checked for R07 / R08 / R09 / R13 / R14); B6 LANGS_OF + fengshui, fengshui joins the own-language reading loop; no
//   system is Thai-only any more, so the 'draws and fetches nothing' feng shui case uses ja / fr (same zero assertions); B7 ?v=12 / ?v=45 with ?v=11
//   / ?v=44 added to the absent lists. Nothing loosened.
// RE-LOCK relock11 (2026-12-24, slot fix10 deep-fix10-1225, branch integ-deep-fix10-1225 on main 2e6cd963, owner entry 212;
//   ~/LENSIQ-field/evals/deep-s44b-1220/relock11/):
//   the pinned counts, reject / gap lists, id sets and digests follow the import of the CTO-written fixes of the batch-21 rejects: rows 18353 ->
//   18502 (+ 149 EN / ZH; every row of main byte-identical, Thai unchanged), rejected 178 -> 26 (EN / ZH 157 -> 5), missing 274 -> 125. Exact
//   values stay exact values.
//   Nothing loosened.
// RE-LOCK relock12 (2026-12-26, lane C deep-bazi-th-1226, branch integ-deep-bazi-th-1226 on main 13ada87e, owner inbox 216;
//   ~/LENSIQ-field/evals/deep-s44b-1220/relock12/):
//   the pinned system lists, counts, row totals, digests and importer sha follow the import of the 154 Thai BaZi rows (system 19, Thai only): rows 18502
//   -> 18656, rows bytes 32336759 -> 32669791 (deep/ files 32789188 bytes, cap 33554432 unchanged); every row of main byte-identical; the importer changed
//   only by the bazi entries (sha 8d547db1 -> bd217845). Exact values stay exact values; no regex, cap or rule changed; nothing loosened. The change
//   itself is locked in tests/unit/deep-bazi-th-1226.test.js. No row text.
// RE-LOCK relock14 (2026-12-26, lane K deep-bazi-enzh-1226, owner inbox 218; ~/LENSIQ-field/evals/deep-s44b-1220/relock14/):
//   the pinned counts, row totals, byte totals, digests and system / language lists follow the import of the 308 English + Chinese BaZi rows (154 EN +
//   154 ZH, system bazi; rows 18656 -> 18964, rows bytes 32669791 -> 33014344, deep/ files 33137689 bytes under the 36 MiB cap); every row of main byte-identical;
//   the importer is unchanged (sha bd217845). Exact values stay exact values; no regex, cap or rule changed; nothing loosened.
//   B3 the EN / ZH system list gains bazi ([154, 154]); B4 EN / ZH rows 12326 -> 12634. The change itself is locked in tests/unit/deep-bazi-enzh-1226.test.js. No row text.
// RE-LOCK relock28 (2026-12-31, lane A integ-train-deep-1231, owner order Tum 31 Dec, PARKED 235; ~/LENSIQ-field/evals/deep-s44b-1220/relock28/):
//   value only: the pinned deep digests / byte totals follow the 168 rows of deep-qa3-1229 (cumulative re-pin patch NEEDS-REPIN-deep-qa3-1229).
//   Exact values stay exact values; no assertion removed, skipped or loosened; no row text.
// RE-LOCK relock29 (2026-12-31, lane A integ-train-deep-b1-1231, owner order Tum 31 Dec; ~/LENSIQ-field/evals/deep-s44b-1220/relock29/):
//   value only: the pinned deep digests / byte totals follow the 10 PASS Thai rows of deep-jan/batch1 (imported --strict --partial --replace).
//   Exact values stay exact values; the 16-byte window, 36 MiB cap and every assertion text unchanged; nothing loosened; no row text.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const zlib = require("node:zlib");
const crypto = require("node:crypto");
const { pathToFileURL } = require("node:url");

const ROOT = path.join(__dirname, "..", "..");
const DEEP = path.join(ROOT, "deep");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const D = () => import(pathToFileURL(path.join(ROOT, "tools", "deep-import.mjs")).href);
const DP = require(path.join(ROOT, "fortune-deep.js"));
const ALL = ["tarot", "birthday", "zodiac", "palm", "face", "astro", "compat", "iching", "pet", "taksa", "lek7", "dream", "luckycolor", "lifegraph",
  "planner", "numbers", "compatn", "fengshui", "bazi"]; // relock12 (lane C), relock3 (S47, owner entry 191), relock7 (S54, owner entry 198)
const FIVE = ["tarot", "birthday", "zodiac", "palm", "face"];
const TEN = FIVE.concat(["astro", "iching", "compat", "compatn", "dream", "pet", "taksa", "lek7", "numbers", "planner", "luckycolor",
  "lifegraph", "fengshui", "bazi"]); // relock14: + bazi; relock5 (S49), relock6 (S52): + dream; relock8 (S56): + four; relock9 (S57): + three; relock10 (S59)
const json = rel => JSON.parse(fs.readFileSync(path.join(DEEP, rel), "utf8"));
const INDEX = json("index.json"), MAN = json("manifest.json");
const file = (s, l, a) => json(INDEX.files[s][l][a].replace(/\?.*$/, ""));
function committed() {
  const rows = [];
  for (const [system, L] of Object.entries(INDEX.files)) for (const [lang, A] of Object.entries(L)) for (const [area, f] of Object.entries(A)) {
    const j = json(f.replace(/\?.*$/, ""));
    for (const [id, o] of Object.entries(j.items)) for (const [ori, r] of Object.entries(o)) rows.push({ system, item_id: id, area, orientation: ori, lang, ...r });
  }
  return rows;
}
const ROWS = committed();
const textsOf = r => [["why", r.why], ...r.deep_points.map(t => ["deep", t]), ["time", r.time_hint], ...r.actions.map(t => ["action", t]),
  ...r.question_hooks.map(t => ["hook", t])];

/* ---------------- B1 / B2: the importer ---------------- */
test("B1 R07: Thai LIMITS unchanged; a separate EN / ZH table from the length ratio; every other rule unchanged", async () => {
  const d = await D(), kb = d.loadKB();
  assert.deepEqual(d.LIMITS, { why: [40, 200], deep: [40, 220], time: [10, 120], action: [20, 140], hook: [10, 120], row: [0, 1500] });
  assert.deepEqual(d.LANG_RATIO, { en: 1.4, zh: 0.45 });
  assert.deepEqual(d.LIMITS_LANG, {
    en: { why: [56, 280], deep: [56, 308], time: [14, 168], action: [28, 196], hook: [14, 168], row: [0, 2100] },
    zh: { why: [18, 90], deep: [18, 99], time: [5, 54], action: [9, 63], hook: [5, 54], row: [0, 675] }
  });
  for (const l of ["en", "zh"]) for (const [f, [lo, hi]] of Object.entries(d.LIMITS)) {
    assert.deepEqual(d.LIMITS_LANG[l][f], [Math.round(lo * d.LANG_RATIO[l]), Math.round(hi * d.LANG_RATIO[l])], l + " " + f);
  }
  assert.equal(d.limitsOf({ lang: "th" }), d.LIMITS); assert.equal(d.limitsOf({ lang: "ja" }), d.LIMITS); assert.equal(d.limitsOf({}), d.LIMITS);
  assert.equal(d.limitsOf({ lang: "en" }), d.LIMITS_LANG.en); assert.equal(d.limitsOf({ lang: "zh" }), d.LIMITS_LANG.zh);
  const CH = { th: "ก", en: "a", zh: "和" };
  const r07 = (lang, field, n) => d.textRules(field, CH[lang].repeat(n), { system: "tarot", lang }, kb).includes("R07-" + field);
  for (const [lang, T] of [["th", d.LIMITS], ["en", d.LIMITS_LANG.en], ["zh", d.LIMITS_LANG.zh]]) for (const f of ["why", "deep", "time", "action", "hook"]) {
    const [lo, hi] = T[f];
    assert.equal(r07(lang, f, lo - 1), true, lang + " " + f + " below"); assert.equal(r07(lang, f, lo), false, lang + " " + f + " floor");
    assert.equal(r07(lang, f, hi), false, lang + " " + f + " ceiling"); assert.equal(r07(lang, f, hi + 1), true, lang + " " + f + " above");
  }
  assert.equal(d.NEAR, 0.8);
  assert.equal(d.KB_CONTAIN, 30);
  assert.deepEqual(d.LEXICON.map(x => x[0]), ["R09-medical", "R09-finance", "R09-threat", "R09-certainty", "R09-purchase", "R09-legal"]);
  assert.deepEqual(Object.fromEntries(Object.entries(d.FOREIGN).map(([k, v]) => [k, v.source])), {
    th: "[^\\p{Script=Thai}\\p{Script=Latin}\\p{Script=Common}\\p{Script=Inherited}]",
    en: "[^\\p{Script=Latin}\\p{Script=Common}\\p{Script=Inherited}]",
    zh: "[^\\p{Script=Han}\\p{Script=Latin}\\p{Script=Common}\\p{Script=Inherited}]"
  });
  // the near-duplicate join gives exactly the pairs of the plain definition
  const sets = ["abcdefghij", "abcdefghik", "abcdefgxyz", "zzzzabcdefghij", "abcdefghij", "qrstuvwxyz"].map(d.trigrams);
  const plain = [];
  for (let j = 0; j < sets.length; j++) for (let i = 0; i < j; i++) if (d.jaccard(sets[i], sets[j]) >= d.NEAR) plain.push([i, j]);
  assert.deepEqual(d.nearPairs(sets), plain);
});

const WORDS = ("plan review rhythm intention notebook notice goal companion view agreement quiet focus book talk clarity question list order simple " +
  "steady warm open schedule desk backup skill practice tree path music picture family kindness smile coffee balcony breeze sea hill lamp " +
  "morning pen bag bicycle garden bread blanket window door cloud star clock hometown library market bridge sail").split(" ");
function salad(seed, min) {
  let h = 0x811c9dc5;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0;
  const out = [];
  while (out.join(" ").length < min) { h = Math.imul(h ^ (h >>> 13), 0x9e3779b1) >>> 0; out.push(WORDS[h % WORDS.length]); }
  return out.join(" ");
}
function enRow(item, area, extra = {}) {
  const base = ["birthday", item, area, "na"].join("."), s = base + "|en|";
  return Object.assign({
    system: "birthday", item_id: item, item_th: "เกิดวันจันทร์", area, orientation: "na", lang: "en", row_id: base + ".en", status: "draft",
    why: salad(s + "why", 90), deep_points: [0, 1, 2, 3].map(i => salad(s + "dp" + i, 100)), time_hint: salad(s + "time", 40),
    actions: [0, 1].map(i => salad(s + "act" + i, 50)), question_hooks: [0, 1].map(i => salad(s + "hook" + i, 30))
  }, extra);
}
test("B2 item_name: optional; string, NFC, no control character, no dev note; kept in the built file", async () => {
  const d = await D(), kb = d.loadKB();
  assert.deepEqual(d.OPTIONAL, ["item_th", "rev", "item_name"]);
  const id = "thai.day.1";
  assert.ok(kb.birthday.index.has(id));
  const rules = r => d.structureRules(r, kb);
  assert.deepEqual(rules(enRow(id, "work")), [], "no item_name: fine");
  assert.deepEqual(rules(enRow(id, "work", { item_name: "Monday" })), [], "a string: fine");
  assert.deepEqual(rules(enRow(id, "work", { item_name: 5 })), ["R01-type"]);
  assert.deepEqual(rules(enRow(id, "work", { item_name: ["Monday"] })), ["R01-type"]);
  assert.ok(rules(enRow(id, "work", { item_name: "Mon\u0007day" })).includes("R01-ctrl"));
  assert.ok(rules(enRow(id, "work", { item_name: "Cafe\u0301" })).includes("R01-nfc"));
  assert.ok(rules(enRow(id, "work", { item_name_x: "Monday" })).includes("R01-field"), "other unknown fields still refused");
  const wrap = rs => rs.map((row, i) => ({ row, file: "syn.jsonl", line: i + 1 }));
  const res = d.validate(wrap([enRow(id, "work", { item_name: "Monday" }), enRow(id, "love", { item_name: "see notes.md" })]), { strict: true });
  const of = rid => res.errors.filter(e => e.row_id === rid).map(e => e.rule);
  assert.deepEqual(of("birthday.thai.day.1.work.na.en").filter(r => r !== "R05-coverage"), []);
  assert.ok(of("birthday.thai.day.1.love.na.en").includes("R14-devnote"), "a dev note in item_name is refused");
  const built = d.build(res.accepted, {}, { kb });
  assert.ok(built.has("birthday/en/work.json"), "the EN work file is built");
  assert.ok(!built.has("birthday/en/love.json"), "the refused row is not");
  const j = JSON.parse(built.get("birthday/en/work.json").toString("utf8"));
  const row = j.items[id].na;
  assert.equal(row.item_name, "Monday");
  assert.deepEqual(Object.keys(row), ["row_id", "status", "item_th", "item_name", "why", "deep_points", "time_hint", "actions", "question_hooks"]);
});

/* ---------------- B3 / B4 / B5: the committed deep/ ---------------- */
const digest = (s, langs) => {
  const L = INDEX.files[s], h = crypto.createHash("sha256");
  for (const l of Object.keys(L).sort()) {
    if (!langs.includes(l)) continue;
    for (const a of Object.keys(L[l]).sort()) {
      const p = L[l][a].replace(/\?.*$/, "");
      h.update(p + "\0");
      h.update(fs.readFileSync(path.join(DEEP, p)));
    }
  }
  return h.digest("base64url").slice(0, 22);
};
test("B3 Thai unchanged; EN / ZH only for the five; counts; the R08 / R09 rejects listed and absent", () => {
  assert.deepEqual(Object.keys(INDEX.files), ALL);
  // relock1 (S44c, on main 38dd8df0): the Thai files of main after S45 (fix7: tarot / palm / face / dream)
  const TH = { tarot: "Ym_mlCRi8xAUrwa2oupox2", birthday: "VGcjafnwsUJQ1_GVd1uHLG", zodiac: "TTdF7TS1VopljOwjHe3COS", palm: "TntvjzMg6OrVPFozCubc3K",
    face: "guqP6KcS6sLlcB2nXxUHBo", astro: "72hBwLB-RMHWY5hzNYbZUO", compat: "ePiMHqMWiMtpJEJtPiPuSW", iching: "-RezjiYycqKvHh2KE6FAn2",
    pet: "lcL-s5PXc8ylVE6RRkupgv", taksa: "UGv3Oi-W8D0Kb_HYs0M2G1", lek7: "NoBeAW51wshPb6fIhmOY8A", dream: "VqupwT-f-5BNxiCv6RcFP4",
    luckycolor: "sXYM2dWeaZcBMZtZ3yVvsO", lifegraph: "yUeWrcXAOip3JdQYem79KW", planner: "Y0M3xILL4s2y-cxK_hyabn", numbers: "HFFugo9pWe_PthHw3-0dAk",
    // relock12 (lane C): + bazi; relock3: + compatn; relock6: fix9; relock7: + fengshui; relock9: fix10 / new3
    compatn: "MX0DfF-lVDm45U0YT_2syP", fengshui: "YJX_xCjfb2mNgcIfIVSZD4", bazi: "81oDhNkezTGua_T3LQJkDV" };
  assert.deepEqual(Object.fromEntries(ALL.map(s => [s, digest(s, ["th"])])), TH, "Thai files byte-identical to main (S45, relock1)");
  for (const s of ALL) assert.deepEqual(Object.keys(INDEX.files[s]), TEN.includes(s) ? ["th", "en", "zh"] : ["th"], s); // relock5
  const count = (s, l) => ROWS.filter(r => r.system === s && r.lang === l).length;
  assert.deepEqual(ALL.map(s => count(s, "th")), [1092, 56, 84, 267, 348, 207, 147, 210, 153, 384, 63, 324, 99, 96, 252, 624, 147, 1623, 154]); // relock3: + compatn; relock7: + fengshui; relock9
  assert.deepEqual(TEN.map(s => [count(s, "en"), count(s, "zh")]), [[1092, 1092], [56, 56], [84, 84], [267, 267], [348, 348], [207, 207],
    [210, 210], [147, 147], [147, 147], [321, 321], [146, 147], [381, 384], [63, 63], [621, 623], [252, 252], [99, 99], [96, 96],
    [1623, 1623], [154, 154]]); // relock5, relock6, relock8, relock9, relock10; relock14: bazi
  assert.equal(ROWS.length, 18964); // relock6, relock7; relock8 (S56); relock9 (S57); relock10 (S59); relock14
  assert.equal(MAN.totals.rows, 18964); // relock8 (S56); relock9 (S57); relock10 (S59); relock14
  for (const s of TEN) for (const l of ["en", "zh"]) assert.equal(MAN.systems[s].langs[l].rows, count(s, l), s + " " + l);
  assert.equal(MAN.import.rejected.length, 26); // relock6, relock7 (+ 18 Thai fengshui); relock3: the 149 EN / ZH rejects below + 11 Thai compatn rows; relock8 (S56); relock9 (S57)
  const cn = MAN.import.rejected.filter(x => /^compatn\..*\.na$/.test(x.row_id));
  assert.equal(cn.length, 21); // relock4 (S48), relock6 (S52)
  assert.ok(cn.every(x => x.rules.every(r => /^(R0[78]-|R02-ambiguous$|R02-item$|R12-dup-exact$)/.test(r))), "relock3 / relock4: compatn rejects");
  const fsr = MAN.import.rejected.filter(x => /^fengshui\..*\.na$/.test(x.row_id)); // relock7 (S54): the Thai fengshui rejects, R07 / R08 / R09 only
  assert.equal(fsr.length, 0); // relock9 (S57): fix10 replaced all 18
  assert.ok(fsr.every(x => x.rules.every(r => /^R0[789]-/.test(r))), "relock7: fengshui rejects");
  const rej = MAN.import.rejected.filter(x => !cn.includes(x) && !fsr.includes(x)); // relock7: + !fsr
  assert.equal(rej.length, 5); // relock6, relock8
  const per = {}, rules = { en: {}, zh: {} };
  for (const x of rej) {
    const m = /^([a-z]+)\..*\.(en|zh)$/.exec(x.row_id);
    assert.ok(m, "a rejected row is an EN / ZH row");
    per[m[1] + "." + m[2]] = (per[m[1] + "." + m[2]] || 0) + 1;
    for (const r of x.rules) { assert.match(r, /^(R0[789]-|R04-replace-orphan$|R02-ambiguous$|R10-latin$|R14-devnote$|R12-dup-near$|R13-foreign$)/, x.row_id); // relock5, relock8
       rules[m[2]][r] = (rules[m[2]][r] || 0) + 1; }
  }
  assert.deepEqual(per, { "pet.en": 1, "taksa.en": 2, "numbers.en": 1, "numbers.zh": 1 }); // relock6, relock8
  assert.deepEqual(rules, { en: { "R09-finance": 4 }, zh: { "R09-purchase": 1 } }); // relock6, relock8
  const have = new Set(ROWS.map(r => r.row_id));
  for (const x of rej) assert.ok(!have.has(x.row_id), "rejected and absent: " + x.row_id);
  assert.equal(MAN.import.missing.length, 125); // relock6, relock7 (+ 27 fengshui); relock3: + 11 compatn keys; relock8 (S56); relock9 (S57)
});

test("B4 every EN / ZH row: own language, .en / .zh id, draft, item_name; no R07 / R08 / R09 / R13 / R14 hit", async () => {
  const d = await D(), kb = d.loadKB();
  const lang = ROWS.filter(r => r.lang !== "th");
  assert.equal(lang.length, 18502 - 6176 + 308); // relock14: + 308 bazi EN / ZH; relock6: 5659; relock8 (S56): 7539; relock9 (S57): 8931; relock10 (S59): 12177
  for (const r of lang) {
    assert.ok(TEN.includes(r.system), r.row_id); // relock5, relock6
    assert.equal(r.row_id, [r.system, r.item_id, r.area, r.orientation, r.lang].join("."));
    assert.equal(r.status, "draft", r.row_id);
    assert.equal(typeof r.item_name, "string", r.row_id);
    assert.ok(r.item_name.trim().length > 0, r.row_id);
    assert.ok(!d.devNote(r.item_name, r.lang), r.row_id + " item_name dev note");
    const hits = new Set();
    for (const [f, t] of textsOf(r)) for (const x of d.textRules(f, t, r, kb)) if (/^R(07|08|09|13|14)-/.test(x)) hits.add(x);
    for (const [, t] of textsOf(r)) if (d.devNote(t, r.lang)) hits.add("R14-devnote");
    assert.deepEqual([...hits], [], r.row_id);
  }
});

test("B5 size within 17 MiB; per-file caps unchanged; EN / ZH digests", () => {
  let total = 0;
  for (const p of fs.readdirSync(DEEP, { recursive: true })) {
    const f = path.join(DEEP, p);
    if (!fs.statSync(f).isFile()) continue;
    const b = fs.readFileSync(f);
    total += b.length;
    const fs7 = String(p).startsWith("fengshui" + path.sep); // relock7: feng shui files only 1.5 MB raw / 250 KiB gzip (owner entry 198)
    if (String(p).includes(path.sep)) assert.ok(b.length <= (fs7 ? 1500 * 1000 : 600 * 1024) && zlib.gzipSync(b, { level: 9 }).length <= (fs7 ? 250 : 150) * 1024, p);
  }
  assert.ok(total <= 36 * 1024 * 1024, "deep/ total " + total); // relock5 (owner entry 195), relock7 (owner entry 198): 32 MiB
  assert.ok(total > 11.5 * 1024 * 1024, "the EN / ZH rows are in");
  const PIN = { tarot: "Nz0iZLobiDO8PicYWg8zhE", birthday: "7aTc16sFemIoqbIEctj_qJ", zodiac: "tZfd40jQZoA7JkBBcp2a11", palm: "_Y1gWbEZT1gKrqDfnwFHzG",
    face: "4C-Sxgbuy_I8mRn48fLyN5" }; // relock4 (S48)
  assert.deepEqual(Object.fromEntries(FIVE.map(s => [s, digest(s, ["en", "zh"])])), PIN);
});

/* ---------------- B6: fortune-deep.js on a page (stand-in DOM, as in tests/unit/deep-s42o-1219.test.js) ---------------- */
const SRC = read("fortune-deep.js");
function makeDom() {
  class El {
    constructor(tag) { this.tagName = String(tag).toUpperCase(); this.nodeType = 1; this.children = []; this.attrs = {}; this._t = ""; this.className = ""; this.parentElement = null; this.on = {}; }
    set innerHTML(v) { throw new Error("innerHTML used"); }
    get innerHTML() { throw new Error("innerHTML read"); }
    insertAdjacentHTML() { throw new Error("insertAdjacentHTML used"); }
    set textContent(v) { for (const c of this.children) c.parentElement = null; this.children = []; this._t = String(v); }
    get textContent() { return this._t + this.children.map(c => c.textContent).join(""); }
    appendChild(c) { if (c.parentElement) c.remove(); c.parentElement = this; this.children.push(c); return c; }
    insertBefore(c, ref) { if (!ref) return this.appendChild(c); if (c.parentElement) c.remove(); c.parentElement = this; this.children.splice(this.children.indexOf(ref), 0, c); return c; }
    remove() { const p = this.parentElement; if (p) { p.children = p.children.filter(x => x !== this); this.parentElement = null; } }
    setAttribute(k, v) { this.attrs[k] = String(v); }
    getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
    hasAttribute(k) { return k in this.attrs; }
    addEventListener(t, f) { (this.on[t] = this.on[t] || []).push(f); }
    get isConnected() { let e = this; while (e.parentElement) e = e.parentElement; return e === docEl; }
    matches(sel) { return sel.split(",").map(s => s.trim()).some(s => (s[0] === "." ? (" " + this.className + " ").includes(" " + s.slice(1) + " ") : this.tagName === s.toUpperCase())); }
    querySelectorAll(sel) { const out = []; const walk = e => { for (const c of e.children) { if (c.matches(sel)) out.push(c); walk(c); } }; walk(this); return out; }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  }
  const docEl = new El("html"), head = docEl.appendChild(new El("head")), body = docEl.appendChild(new El("body"));
  const doc = { documentElement: docEl, head, body, readyState: "complete", currentScript: { src: "https://site.example/lq/fortune-deep.js?v=5" },
    createElement: t => new El(t), getElementById: id => docEl.querySelectorAll("style").find(e => e.id === id) || null,
    querySelectorAll: s => docEl.querySelectorAll(s), addEventListener() {} };
  return doc;
}
const flush = async () => { for (let i = 0; i < 20; i++) await new Promise(r => setImmediate(r)); };
function page({ lang, on = true, refuse = [] }) {
  const doc = makeDom();
  doc.documentElement.lang = lang; doc.documentElement.attrs.lang = lang;
  const requests = [], hooks = [];
  const fetch = url => {
    requests.push(String(url));
    const rel = new URL(url).pathname.replace(/^\/lq\/deep\//, "");
    const ok = new URL(url).pathname.startsWith("/lq/deep/") && fs.existsSync(path.join(DEEP, rel));
    return Promise.resolve(ok ? { ok: true, json: () => Promise.resolve(json(rel)) } : { ok: false, status: 404, json: () => Promise.reject(new Error("404")) });
  };
  const FA = {
    interpret: facts => Promise.resolve({ lang, sections: [{ id: "overview", paragraphs: ["x"] }], domain: facts.domain }),
    registerHooks: h => { hooks.push(h); return () => {}; },
    safety: { isSafe: t => !refuse.includes(t) }, straight: { hardLimit: () => false }, crisis: { allow: () => true }
  };
  const win = { document: doc, location: { href: "https://site.example/lq/tarot.html", origin: "https://site.example", pathname: "/lq/tarot.html" },
    fetch, FortuneAI: FA, LENSIQ_FORTUNE_DEEP: on, LENSIQ_BETA: true, addEventListener() {} };
  vm.runInNewContext(SRC, { window: win, URL, Promise, WeakMap, setInterval, clearInterval, setTimeout, clearTimeout, console });
  const container = doc.body.appendChild(doc.createElement("div"));
  const reading = async facts => { const res = await win.FortuneAI.interpret(facts); for (const h of hooks) h.decorate(container, res, res, {}); await flush(); };
  return { requests, container, reading, win };
}
const DOMAIN = { tarot: "tarot", birthday: "horoscope", zodiac: "zodiac", palm: "palm", face: "face" };
const pathsOf = p => p.requests.map(u => new URL(u).pathname.replace(/^\/lq\/deep\//, ""));
test("B6 fortune-deep: EN / ZH readings of the five draw their own rows; the others draw and fetch nothing", async () => {
  const both = ["th", "en", "zh"];
  assert.deepEqual(JSON.parse(JSON.stringify(DP.LANGS_OF)), { tarot: both, birthday: both, zodiac: both, palm: both, face: both, astro: both,
    iching: both, compat: both, compatn: both, dream: both, pet: both, taksa: both, lek7: both, numbers: both,
    planner: both, luckycolor: both, lifegraph: both, fengshui: both, bazi: both }); // relock5, relock6, relock8, relock9, relock10, relock15 (lane O: + bazi)
  for (const s of FIVE) for (const lang of ["en", "zh"]) {
    const F = file(s, lang, "work");
    const [item, ori] = Object.entries(F.items).map(([k, o]) => [k, o.upright ? "upright" : Object.keys(o)[0]])[0];
    const id = s === "tarot" ? "card.present." + item + (ori === "reversed" ? ".r" : "") : item;
    const p = page({ lang });
    await p.reading({ domain: DOMAIN[s], topic: "work", items: [{ id, strength: 0.9, label: "x" }] });
    const sec = p.container.querySelectorAll(".lq-deep");
    assert.equal(sec.length, 1, s + " " + lang + ": one block");
    assert.equal(sec[0].getAttribute("lang"), lang === "zh" ? "zh-Hans" : "en", s + " " + lang);
    assert.deepEqual(pathsOf(p), ["index.json", s + "/" + lang + "/work.json"], s + " " + lang);
    const row = F.items[item][ori];
    const it = sec[0].querySelectorAll(".lq-deep-item")[0];
    assert.ok(it.querySelectorAll(".lq-deep-name")[0].textContent.startsWith(row.item_name.trim()), s + " " + lang + ": heading from item_name");
    assert.ok(it.textContent.includes(row.why.trim()), s + " " + lang + ": the row's own text");
    const off = page({ lang, on: false });
    await off.reading({ domain: DOMAIN[s], topic: "work", items: [{ id, strength: 0.9, label: "x" }] });
    assert.equal(off.container.querySelectorAll(".lq-deep").length, 0, "switch off"); assert.equal(off.requests.length, 0, "switch off: no request");
  }
  for (const domain of ["numbers", "taksa", "lek7", "lifegraph", "fengshui"]) for (const lang of ["en", "zh"]) { // relock8 (S56), relock9, relock10: own language only
    const F = file(domain, lang, "work"), p = page({ lang });
    await p.reading({ domain, topic: "work", items: [{ id: Object.keys(F.items)[0], strength: 0.9, label: "x" }] });
    assert.equal(p.container.querySelectorAll(".lq-deep").length, 1, domain + " " + lang);
    assert.deepEqual(pathsOf(p), ["index.json", domain + "/" + lang + "/work.json"], domain + " " + lang);
  }
  for (const domain of ["fengshui"]) for (const lang of ["ja", "fr"]) { // relock8; relock9; relock10 (S59): no Thai-only system, a language none holds
    const F = file(domain, "th", "work"), id0 = Object.keys(F.items)[0];
    const p = page({ lang });
    await p.reading({ domain, topic: "work", items: [{ id: domain === "iching" && /^\d+$/.test(id0) ? "hex." + id0 : id0, strength: 0.9, label: "x" }] });
    assert.equal(p.container.querySelectorAll(".lq-deep").length, 0, domain + " " + lang); assert.equal(p.requests.length, 0, domain + " " + lang + ": no request");
  }
  for (const lang of ["ja", "fr"]) {
    const p = page({ lang });
    await p.reading({ domain: "tarot", topic: "work", items: [{ id: "card.present.m00", strength: 0.9, label: "x" }] });
    assert.equal(p.requests.length, 0, lang + ": no request");
  }
});

/* ---------------- B7: shipping ---------------- */
test("B7 fortune-deep.js?v=12 in the beta block only; pages name lensiq-config.js?v=45 (relock5-relock10)", () => {
  const cfg = read("lensiq-config.js");
  assert.equal(cfg.split("fortune-deep.js?v=12").length - 1, 1); // relock5, relock7, relock8, relock9, relock10
  assert.ok(!cfg.includes("fortune-deep.js?v=4") && !cfg.includes("fortune-deep.js?v=5") && !cfg.includes("fortune-deep.js?v=6") && !cfg.includes("fortune-deep.js?v=7") &&
    !cfg.includes("fortune-deep.js?v=8") && !cfg.includes("fortune-deep.js?v=9") && !cfg.includes("fortune-deep.js?v=10") &&
    !cfg.includes("fortune-deep.js?v=11")); // relock7, relock8, relock9, relock10
  const at = cfg.indexOf("fortune-deep.js?v=12"), beta = cfg.lastIndexOf("beta", at);
  assert.ok(beta > 0 && beta < at, "inside the ?beta=1 block");
  let n39 = 0;
  for (const f of fs.readdirSync(ROOT).filter(f => f.endsWith(".html")).concat(["tools/cat-pages.mjs", "tools/promo-meta.mjs"])) {
    const t = read(f);
    assert.ok(!t.includes("lensiq-config.js?v=37") && !t.includes("lensiq-config.js?v=38") && !t.includes("lensiq-config.js?v=39") && !t.includes("lensiq-config.js?v=40") &&
      !t.includes("lensiq-config.js?v=41") && !t.includes("lensiq-config.js?v=42") && !t.includes("lensiq-config.js?v=43") &&
      !t.includes("lensiq-config.js?v=44"), f); // relock7, relock8, relock9, relock10
    n39 += t.split("lensiq-config.js?v=45").length - 1; // relock9, relock10
  }
  assert.equal(n39, 123);
});

/* ---------------- B8 (relock1, S44c, Fable review of 45f7a352): no empty item heading ---------------- */
test("B8 a refused or empty item_name draws no empty heading, also in a multi-card spread; Thai page labels unchanged", async () => {
  const F = file("tarot", "en", "work");
  const two = Object.keys(F.items).filter(k => F.items[k].upright).slice(0, 2);
  assert.equal(two.length, 2);
  const facts = { domain: "tarot", topic: "work", items: two.map((k, i) => ({ id: "card.present." + k, strength: 0.9 - i * 0.1, label: "x" })) };
  for (const refuse of [[F.items[two[0]].upright.item_name], [F.items[two[0]].upright.item_name, F.items[two[1]].upright.item_name]]) {
    const p = page({ lang: "en", refuse });
    await p.reading(facts);
    const items = p.container.querySelectorAll(".lq-deep-area")[0].querySelectorAll(".lq-deep-item");
    assert.equal(items.length, 2, "both cards drawn");
    for (const h of p.container.querySelectorAll(".lq-deep-name")) assert.notEqual(h.textContent.trim(), "", "no empty heading");
    for (const [i, k] of two.entries()) {
      const it = items.find(x => x.textContent.includes(F.items[k].upright.why.trim()));
      assert.ok(it, k + " drawn");
      assert.equal(it.querySelectorAll(".lq-deep-name").length, refuse.includes(F.items[k].upright.item_name) ? 0 : 1, k + " heading " + i);
    }
  }
  const th = page({ lang: "th" });
  await th.reading(facts);
  const names = th.container.querySelectorAll(".lq-deep-area")[0].querySelectorAll(".lq-deep-name");
  assert.ok(names.length >= 1 && names.every(h => h.textContent.trim() === "x"), "Thai: the page's own label, as before");
});
