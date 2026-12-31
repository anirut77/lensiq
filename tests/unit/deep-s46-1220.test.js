"use strict";
// tests/unit/deep-s46-1220.test.js — slot S46, owner entry 190 (Codex fixlang: 343 EN / ZH rows rewritten for R08 / R09), on main 0b99931f.
// Written and locked BEFORE the import (~/LENSIQ-field/evals/deep-s46-1220/, evals-locks/deep-s46-1220.sha256). No row text in this file.
// The importer and every rule are unchanged (the owner-approved EN / ZH R07 table of S44b / S44c stays as is); --strict --partial.
// The import: the S44c input (S45 Thai rows + the S44b EN / ZH lang files) with content/deep/fixlang/r08-*.jsonl as --replace:
//   node tools/deep-import.mjs --in X/in --replace X/fixlang --strict --partial --out deep --rejects-tsv ux/deep-rejects-batch13.tsv
//   341 rows replace their rejected originals; 2 fixlang row ids name no base row (R04-replace-orphan, not imported); a rewritten
//   row that still fails a rule stays rejected, as do the 6 rejected rows fixlang does not cover.
//   T1 counts per system x language (Thai unchanged), rejects per system x language and by rule, the committed EN / ZH id set
//   T2 every committed EN / ZH row clean under R07 / R08 / R09 / R13 / R14; no rejected id committed
//   T3 size within 17 MiB and the per-file caps; per-system digests (Thai files unchanged)
// RE-LOCK relock1 (2026-12-21, slot S47 deep-s47-1221 on main ec17c422, OWNER APPROVED owner entry 191 (2026-12-21): new system compatn,
//   relation-neutral pair rows, Thai only; ~/LENSIQ-field/evals/deep-s46-1220/relock1/): ALL + compatn (17, last); T1 Thai counts + compatn 136 (the
//   16 and EN / ZH unchanged), rows 7953 -> 8089, rejected 149 -> 160: the 149 EN / ZH rejects exactly as before (per system x language, by rule, the
//   2 orphans) + 11 Thai compatn rows (R02-ambiguous / R07 / R08 only), missing 184 -> 195, the EN / ZH id-set digest unchanged. Equal or stricter.
// RE-LOCK relock2 (2026-12-21, slot S48 deep-s48-1221 on main 6aa158cd, owner entries 192 / 193 + standing approval 173: Codex fix8 / fixlang2 /
//   fixlang3 import, ~/LENSIQ-field/evals/deep-s46-1220/relock2/): T1 the counts of the S48 import (Thai unchanged, compatn 142, EN / ZH per system
//   as imported, rows 8236, rejected 32, missing 50); EN / ZH rejects 149 -> 6 (tarot.en 1, tarot.zh 4, birthday.zh 1; R08-unsafe 5, R07-why 1;
//   inside the unchanged pattern), no replace orphan left (the 2 fixlang orphans came back with their fixed ids in fixlang3), Thai compatn rejects 11
//   -> 26 with the pattern WIDENED (listed for Fable): R02-item and R12-dup-exact added; the EN / ZH id set 3547 -> 3688 with its digest; T3 the
//   all-language digests of the five follow the import (Thai unchanged). T2 unchanged (every EN / ZH row still clean).
// RE-LOCK relock3 (2026-12-21, slot S49 deep-s49-1221 on main 2a533c7c, OWNER APPROVED owner entry 195 (2026-12-21): EN / ZH rows for astro /
//   iching / compat / compatn, deep/ cap 17 -> 24 MiB; ~/LENSIQ-field/evals/deep-s46-1220/relock3/): T1 Thai and the five's EN / ZH counts unchanged,
//   EN / ZH counts of the four added, rows 8236 -> 9594, rejected 32 -> 96, EN / ZH rejects 6 -> 70 per system x language and by rule as imported,
//   the EN / ZH rule pattern WIDENED (listed for Fable): R02-ambiguous, R10-latin, R14-devnote added; missing 50 -> 114; the EN / ZH id set 3688 ->
//   5046 with its digest; T3 cap 24 MiB (digests of the five unchanged). T2 unchanged (every EN / ZH row, now 5046, still clean).
// RE-LOCK relock4 (2026-12-22, slot S52 deep-s52-1222 on main 599d4729, OWNER APPROVED owner entry 196: Codex dream EN / ZH rows + fix9 (parked 167
//   items 1, 2, 4, 5, 6); ~/LENSIQ-field/evals/deep-s46-1220/relock4/): T1 the counts of the S52 import: Thai compatn 142 -> 147 (fix9), tarot EN /
//   ZH 1092 / 1092 and birthday ZH 56 (fix9), + dream EN / ZH 304 / 303, rows 9594 -> 10212, rejected 96 -> 120, EN / ZH rejects 70 -> 99 per system
//   x language and by rule as imported (R09-medical inside the unchanged pattern), Thai compatn 26 -> 21, missing 114 -> 144, the EN / ZH id set 5046
//   -> 5659 with its digest; T3 tarot / birthday all-language digests follow fix9. T2 unchanged (every EN / ZH row, now 5659, still clean).
// RE-LOCK relock5 (2026-12-22, slot S54 deep-s54-1222 on main c7a87d05, OWNER APPROVED owner entry 198 (parked 172, 2026-12-22): feng shui deep
//   system 18, Thai only; caps: feng shui files 1.5 MB / 250 KiB gzip, others unchanged, total 32 MiB; ~/LENSIQ-field/evals/deep-s46-1220/relock5/):
//   T1 ALL + fengshui and the S54 counts (fengshui Thai 1596, rows 11808, rejected 138 = 21 Thai compatn + 18 Thai fengshui (R07 / R08 / R09 only) +
//   the 99 EN / ZH rejects with their per-language and by-rule maps unchanged, missing 171); T3 per-file cap split (fengshui files 1.5 MB raw / 250
//   KiB gzip, all other files 600 KiB / 150 KiB unchanged), total 24 -> 32 MiB.
// RE-LOCK relock6 (2026-12-22, slot S56 deep-s56-1222 on main dc0414d8, owner entry 199: EN / ZH deep rows for pet, taksa, lek7 and numbers (partial)
//   under ?beta=1, fourteen systems with EN / ZH; ~/LENSIQ-field/evals/deep-s46-1220/relock6/): T1 + EN / ZH counts of pet / taksa / lek7 / numbers,
//   rows 13688, rejected 196 (EN / ZH 99 -> 157), per / by maps of the S56 import, the EN / ZH reject rule pattern WIDENED by R12-dup-near /
//   R13-foreign (existing rules; listed for Fable), missing 799, EN / ZH id set 5659 -> 7539 (the older 5659 pinned unchanged in deep-s56-1222 T1).
// RE-LOCK relock7 (2026-12-22, slot S57 deep-s57-1222 on main f17e1802, coordinator brief S57, Fable content PASS on lang-team/: team EN / ZH for
//   planner, luckycolor, lifegraph, numbers gaps + feng shui fix10 / new3 under ?beta=1; ~/LENSIQ-field/evals/deep-s46-1220/relock7/): T1 Thai
//   fengshui 1596 -> 1623 (fix10 + new3), numbers EN / ZH 368 -> 617, + planner 252 / 252, luckycolor 99 / 99, lifegraph 96 / 96 EN / ZH, rows 15107,
//   rejected 178, the Thai fengshui rejects 18 -> 0, missing 274, the EN / ZH id set 7539 -> 8931 with its new digest (the EN / ZH rejects per system
//   and by rule unchanged). T2 then checks every new EN / ZH row under R07 / R08 / R09 / R13 / R14. Nothing loosened.
// RE-LOCK relock8 (2026-12-23, slot S59 deep-s59-1223 on main 50bc02a3, coordinator brief S59, Fable content PASS on the feng shui EN / ZH team
//   files: feng shui (system 18) EN / ZH under ?beta=1, LANGS_OF all eighteen; ~/LENSIQ-field/evals/deep-s46-1220/relock8/): T1 + feng shui EN / ZH
//   1623 / 1623, rows 15107 -> 18353 (rejects per system and by rule, missing unchanged), the EN / ZH id set 8931 -> 12177 with its new digest; T2
//   then checks every feng shui EN / ZH row under R07 / R08 / R09 / R13 / R14. Nothing loosened.
// RE-LOCK relock9 (2026-12-24, slot fix10 deep-fix10-1225, branch integ-deep-fix10-1225 on main 2e6cd963, owner entry 212;
//   ~/LENSIQ-field/evals/deep-s46-1220/relock9/):
//   the pinned counts, reject / gap lists, id sets and digests follow the import of the CTO-written fixes of the batch-21 rejects: rows 18353 ->
//   18502 (+ 149 EN / ZH; every row of main byte-identical, Thai unchanged), rejected 178 -> 26 (EN / ZH 157 -> 5), missing 274 -> 125. Exact
//   values stay exact values.
//   Nothing loosened.
// RE-LOCK relock10 (2026-12-26, lane C deep-bazi-th-1226, branch integ-deep-bazi-th-1226 on main 13ada87e, owner inbox 216;
//   ~/LENSIQ-field/evals/deep-s46-1220/relock10/):
//   the pinned system lists, counts, row totals, digests and importer sha follow the import of the 154 Thai BaZi rows (system 19, Thai only): rows 18502
//   -> 18656, rows bytes 32336759 -> 32669791 (deep/ files 32789188 bytes, cap 33554432 unchanged); every row of main byte-identical; the importer changed
//   only by the bazi entries (sha 8d547db1 -> bd217845). Exact values stay exact values; no regex, cap or rule changed; nothing loosened. The change
//   itself is locked in tests/unit/deep-bazi-th-1226.test.js. No row text.
// RE-LOCK relock12 (2026-12-26, lane K deep-bazi-enzh-1226, owner inbox 218; ~/LENSIQ-field/evals/deep-s46-1220/relock12/):
//   the pinned counts, row totals, byte totals, digests and system / language lists follow the import of the 308 English + Chinese BaZi rows (154 EN +
//   154 ZH, system bazi; rows 18656 -> 18964, rows bytes 32669791 -> 33014344, deep/ files 33137689 bytes under the 36 MiB cap); every row of main byte-identical;
//   the importer is unchanged (sha bd217845). Exact values stay exact values; no regex, cap or rule changed; nothing loosened.
//   T1 bazi has 154 EN + 154 ZH rows (new exact line), rows 18964, the committed EN / ZH id set (12634 ids) with its digest. The change itself is locked in tests/unit/deep-
//   bazi-enzh-1226.test.js. No row text.
// RE-LOCK relock21 (2026-12-31, lane A integ-train-deep-1231, owner order Tum 31 Dec, PARKED 235; ~/LENSIQ-field/evals/deep-s46-1220/relock21/):
//   value only: the pinned deep digests / byte totals follow the 168 rows of deep-qa3-1229 (cumulative re-pin patch NEEDS-REPIN-deep-qa3-1229).
//   Exact values stay exact values; no assertion removed, skipped or loosened; no row text.
// RE-LOCK relock22 (2026-12-31, lane A integ-train-deep-b1-1231, owner order Tum 31 Dec; ~/LENSIQ-field/evals/deep-s46-1220/relock22/):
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
const ALL = ["tarot", "birthday", "zodiac", "palm", "face", "astro", "compat", "iching", "pet", "taksa", "lek7", "dream", "luckycolor", "lifegraph",
  "planner", "numbers", "compatn", "fengshui", "bazi"]; // relock10 (lane C), relock1 (S47, owner entry 191), relock5 (S54, owner entry 198)
const FIVE = ["tarot", "birthday", "zodiac", "palm", "face"];
const json = rel => JSON.parse(fs.readFileSync(path.join(DEEP, rel), "utf8"));
const INDEX = json("index.json"), MAN = json("manifest.json");
const ROWS = [];
for (const [system, L] of Object.entries(INDEX.files)) for (const [lang, A] of Object.entries(L)) for (const [area, f] of Object.entries(A)) {
  const j = json(f.replace(/\?.*$/, ""));
  for (const [id, o] of Object.entries(j.items)) for (const [ori, r] of Object.entries(o)) ROWS.push({ system, item_id: id, area, orientation: ori, lang, ...r });
}
const textsOf = r => [["why", r.why], ...r.deep_points.map(t => ["deep", t]), ["time", r.time_hint], ...r.actions.map(t => ["action", t]),
  ...r.question_hooks.map(t => ["hook", t])];

test("T1 counts per system x language; rejects per system x language and by rule; the committed EN / ZH id set", () => {
  assert.deepEqual(Object.keys(INDEX.files), ALL);
  const c = (s, l) => ROWS.filter(r => r.system === s && r.lang === l).length;
  assert.deepEqual(ALL.map(s => c(s, "th")), [1092, 56, 84, 267, 348, 207, 147, 210, 153, 384, 63, 324, 99, 96, 252, 624, 147, 1623, 154]); // relock1: + compatn; relock5: + fengshui; relock7
  assert.deepEqual(FIVE.map(s => [c(s, "en"), c(s, "zh")]), [[1092, 1092], [56, 56], [84, 84], [267, 267], [348, 348]]);
  assert.deepEqual(["astro", "iching", "compat", "compatn"].map(s => [c(s, "en"), c(s, "zh")]), [[207, 207], [210, 210], [147, 147], [147, 147]]); // relock3
  assert.deepEqual([c("dream", "en"), c("dream", "zh")], [321, 321]); // relock4 (S52)
  assert.deepEqual(["pet", "taksa", "lek7", "numbers"].map(s => [c(s, "en"), c(s, "zh")]), [[146, 147], [381, 384], [63, 63], [621, 623]]); // relock6 (S56), relock7
  assert.deepEqual(["planner", "luckycolor", "lifegraph"].map(s => [c(s, "en"), c(s, "zh")]), [[252, 252], [99, 99], [96, 96]]); // relock7 (S57)
  assert.deepEqual([c("fengshui", "en"), c("fengshui", "zh")], [1623, 1623]); // relock8 (S59)
  assert.deepEqual([c("bazi", "en"), c("bazi", "zh")], [154, 154]); // relock12
  assert.equal(ROWS.length, 18964); // relock4, relock5; relock6 (S56); relock7 (S57); relock8 (S59); relock12
  assert.equal(MAN.totals.rows, 18964); // relock6 (S56); relock7 (S57); relock8 (S59); relock12
  assert.equal(MAN.import.rejected.length, 26); // relock4, relock5 (+ 18 Thai fengshui); relock1: + 11 Thai compatn rows; relock6 (S56); relock7 (S57)
  const cn = MAN.import.rejected.filter(x => /^compatn\..*\.na$/.test(x.row_id));
  assert.equal(cn.length, 21); // relock2 (S48), relock4 (S52)
  assert.ok(cn.every(x => x.rules.every(r => /^(R0[78]-|R02-ambiguous$|R02-item$|R12-dup-exact$)/.test(r))), "relock1 / relock2: compatn rejects");
  const fsr = MAN.import.rejected.filter(x => /^fengshui\..*\.na$/.test(x.row_id)); // relock5 (S54): the Thai fengshui rejects, R07 / R08 / R09 only
  assert.equal(fsr.length, 0); // relock7 (S57): fix10 replaced all 18
  assert.ok(fsr.every(x => x.rules.every(r => /^R0[789]-/.test(r))), "relock5: fengshui rejects");
  const rej = MAN.import.rejected.filter(x => !cn.includes(x) && !fsr.includes(x)), per = {}, by = {}; // relock5: + !fsr
  assert.equal(rej.length, 5); // relock4, relock6
  for (const x of rej) {
    const m = /^([a-z]+)\..*\.(en|zh)$/.exec(x.row_id);
    assert.ok(m, "only EN / ZH rows rejected");
    per[m[1] + "." + m[2]] = (per[m[1] + "." + m[2]] || 0) + 1;
    for (const r of x.rules) { // relock3: + R02-ambiguous / R10-latin / R14-devnote
      assert.match(r, /^(R04-replace-orphan|R07-|R08-|R09-|R02-ambiguous$|R10-latin$|R14-devnote$|R12-dup-near$|R13-foreign$)/, x.row_id); by[r] = (by[r] || 0) + 1; // relock6
    }
  }
  assert.deepEqual(per, { "pet.en": 1, "taksa.en": 2, "numbers.en": 1, "numbers.zh": 1 }); // relock4, relock6
  assert.deepEqual(by, { "R09-finance": 4, "R09-purchase": 1 }); // relock4, relock6
  assert.deepEqual(rej.filter(x => x.rules.includes("R04-replace-orphan")).map(x => x.row_id).sort(),
    []); // relock2: the 2 fixlang orphans came back with fixed ids (fixlang3)
  assert.equal(MAN.import.missing.length, 125); // relock4, relock5 (+ 27 fengshui); relock1: + 11 compatn keys; relock6 (S56); relock7 (S57)
  const ids = ROWS.filter(r => r.lang !== "th").map(r => r.row_id).sort();
  assert.equal(ids.length, 12634); // relock4, relock6, relock7, relock8; relock12: + 308 bazi
  assert.equal(crypto.createHash("sha256").update(ids.join("\n")).digest("base64url").slice(0, 22), "uD_GHzqFfmHgn_obck3w_Z"); // relock4, relock6, relock7, relock8; relock12
});

test("T2 every committed EN / ZH row is clean under R07 / R08 / R09 / R13 / R14; no rejected id committed", async () => {
  const d = await D(), kb = d.loadKB();
  for (const r of ROWS.filter(x => x.lang !== "th")) {
    const hits = new Set();
    for (const [f, t] of textsOf(r)) for (const x of d.textRules(f, t, r, kb)) if (/^R(07|08|09|13|14)-/.test(x)) hits.add(x);
    for (const [, t] of textsOf(r)) if (d.devNote(t, r.lang)) hits.add("R14-devnote");
    for (const [, t] of textsOf(r)) { if (kb.filters.hardLimit(t)) hits.add("hardLimit"); if (!kb.filters.isSafe(t)) hits.add("isSafe"); }
    assert.deepEqual([...hits], [], r.row_id);
  }
  const have = new Set(ROWS.map(r => r.row_id));
  for (const x of MAN.import.rejected) assert.ok(!have.has(x.row_id), "rejected and absent: " + x.row_id);
});

test("T3 size within 24 MiB (relock3) and the per-file caps; per-system digests, Thai files unchanged", () => {
  let total = 0;
  for (const p of fs.readdirSync(DEEP, { recursive: true })) {
    const f = path.join(DEEP, p);
    if (!fs.statSync(f).isFile()) continue;
    const b = fs.readFileSync(f);
    total += b.length;
    const fs5 = String(p).startsWith("fengshui" + path.sep); // relock5: feng shui files only 1.5 MB raw / 250 KiB gzip (owner entry 198)
    if (String(p).includes(path.sep)) assert.ok(b.length <= (fs5 ? 1500 * 1000 : 600 * 1024) && zlib.gzipSync(b, { level: 9 }).length <= (fs5 ? 250 : 150) * 1024, p);
  }
  assert.ok(total <= 36 * 1024 * 1024, "deep/ total " + total); // relock3 (owner entry 195), relock5 (owner entry 198): 32 MiB
  const digest = (s, langs) => {
    const L = INDEX.files[s], h = crypto.createHash("sha256");
    for (const l of Object.keys(L).sort()) if (langs.includes(l)) for (const a of Object.keys(L[l]).sort()) {
      const p = L[l][a].replace(/\?.*$/, "");
      h.update(p + "\0");
      h.update(fs.readFileSync(path.join(DEEP, p)));
    }
    return h.digest("base64url").slice(0, 22);
  };
  assert.deepEqual(Object.fromEntries(FIVE.map(s => [s, digest(s, ["th"])])), { tarot: "Ym_mlCRi8xAUrwa2oupox2", birthday: "VGcjafnwsUJQ1_GVd1uHLG",
    zodiac: "TTdF7TS1VopljOwjHe3COS", palm: "TntvjzMg6OrVPFozCubc3K", face: "guqP6KcS6sLlcB2nXxUHBo" }, "Thai unchanged");
  assert.deepEqual(Object.fromEntries(FIVE.map(s => [s, digest(s, ["th", "en", "zh"])])), { tarot: "yEJjS4e0iYi7WVsksm5Yga", birthday: "1E1qwXgWY8_vadOUjxSAmO",
    zodiac: "20TjmJKmfdUIqBdhx0TaSA", palm: "OFWgvzjdAGvX0z-AWPwpTr", face: "pn0B27juDbrmOhLIi6yzOx" });
});
