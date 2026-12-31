// RE-LOCK relock102 (2026-12-31, lane S2 integ-train-seo3-1231, OWNER-APPROVED Tum 31 Dec, PARKED 237 + PARKED 246 P1): value-only re-pin: page count of lensiq-config.js?v=45 101 -> 123 (22 blog pages); no assertion removed, skipped or loosened.
//   ~/LENSIQ-field/evals/deep-s47-1221/relock102/REASON.txt
"use strict";
// tests/unit/deep-s47-1221.test.js — slot S47, owner entry 191 (OWNER APPROVED 2026-12-21: parked 163), on main ec17c422.
// Written and locked BEFORE the code (~/LENSIQ-field/evals/deep-s47-1221/, evals-locks/deep-s47-1221.sha256). No row text in this file.
// compatn: the relation-neutral pair rows (Thai only; content/deep/compatn-all.jsonl), a 17th system after numbers, with the same ids
// and the same qualified rule as compat (CAT.money / CAT.work; the bare money / work stay R02-ambiguous). Quality rules R01-R14, the
// EN / ZH table, the caps (17 MiB) and no precache: unchanged. The import (the S46 input + compatn-all.jsonl, --replace fixlang):
//   node tools/deep-import.mjs --in X/in --replace X/fixlang --strict --partial --out deep
//   136 compatn rows pass; 11 are rejected (6 R02-ambiguous bare money.* / work.*, 5 R08-unsafe, 1 R07-deep; Codex queue 99e).
// compat-ui.js deep(): couple -> compat exactly as before (topic love, "couple" last); family / friends / business -> compatn
// (topic family / overview / work, no "couple" item); a group and every other relation: nothing. All behind LENSIQ_FORTUNE_DEEP
// (?beta=1). Group readings stay off (their rows would speak to more than two people: not decided here).
//   N1 importer: SYSTEMS / COVER end with compatn (orientation na, no dates, overview + 2); kb.compatn = kb.compat (ids, ambiguous)
//   N2 committed data: 17 systems, compatn Thai only, 136 rows per area as imported, the 11 rejects and their rules, totals,
//      missing; every other system byte-identical to main ec17c422 (digests); size <= 17 MiB, per-file caps; compatn digest
//   N3 compatn rows are relation-neutral: no romantic-couple word in any text field
//   N4 compat-ui.js deep(): the relation map, exact facts, the gates (switch, crisis, calm, distress, group, unknown)
//   N5 fortune-deep.js: SYSTEM_OF / FILE_RE / fileOf / keysOf for compatn; show() draws compatn rows from compatn/th/<area>.json;
//      EN / ZH draw nothing and fetch nothing; compatn facts never through a FortuneAI reading
//   N6 real compat.js pair readings through the page: couple -> compat rows, family / friends / business -> compatn rows only
//   N7 shipping: fortune-deep.js?v=6 in the beta block, lensiq-config.js?v=39 on every page, compat-ui.js?v=6 on compat.html
// RE-LOCK relock1 (2026-12-21, slot S47, same branch before push; ~/LENSIQ-field/evals/deep-s47-1221/relock1/): format only: one N7 line
//   of 204 characters wrapped to the 200-character rule. No assertion changed.
// RE-LOCK relock2 (2026-12-21, slot S48 deep-s48-1221 on main 6aa158cd, owner entries 192 / 193 + standing approval 173: Codex fix8 / fixlang2 /
//   fixlang3 import, ~/LENSIQ-field/evals/deep-s47-1221/relock2/): N2 compatn 136 -> 142 rows (per area as imported), its id set + CAT.money /
//   CAT.work (fix8), its rejects 11 -> 26 pinned by rule (R08-unsafe 6, R02-ambiguous 6, R02-item 15, R12-dup-exact 21: fix8 re-id'd copies under
//   CAT.<plain category>, not a valid id; thai.year.same.family accepted now), totals 8236 / 32 / 50, compatn missing 11 -> 5, the five EN / ZH
//   systems' and compatn digests follow the import (the 11 others unchanged); N5a CAT.money / CAT.work now reach their exact rows (CAT.money: money /
//   family; CAT.work: overview / work / study), never the bare ambiguous id. Equal or stricter otherwise.
// RE-LOCK relock3 (2026-12-21, slot S49 deep-s49-1221 on main 2a533c7c, OWNER APPROVED owner entry 195 (2026-12-21): EN / ZH rows for astro /
//   iching / compat / compatn drawn under ?beta=1, deep/ cap 17 -> 24 MiB; ~/LENSIQ-field/evals/deep-s47-1221/relock3/): compatn is no longer Thai
//   only: N2 compatn langs th / en / zh, the Thai rows (142, per area) and the 26 Thai rejects exactly as before, + EN / ZH rows 141 / 138 and their
//   15 rejects (R02-ambiguous 12, R08-unsafe 3), totals 9594 / 96 / 114, compatn missing 5 -> 20, cap 24 MiB, digests of astro / compat / iching /
//   compatn follow the import (the 13 others unchanged); N5a fileOf compatn en / zh names its own file (was null); N5b an EN / ZH page draws the
//   compatn rows of its own language (was nothing; also checked in deep-s49-1221 T3), still never through FortuneAI; N7 fortune-deep.js?v=7,
//   lensiq-config.js?v=40. N3 still checks every compatn row (now TH / EN / ZH) for romantic words.
// RE-LOCK relock4 (2026-12-22, slot S52 deep-s52-1222 on main 599d4729, OWNER APPROVED owner entry 196: Codex dream EN / ZH rows + fix9 (parked 167
//   items 1, 2, 4, 5, 6); ~/LENSIQ-field/evals/deep-s47-1221/relock4/): fix9 (parked 167): N2 Thai compatn rows 142 -> 147 (per area as imported; the
//   5 fix9 rows: compatn.CAT.money.overview, bazi.overview, couple.love, vedic.varna.love, vedic.yoni.love), Thai rejects 26 -> 21 pinned by rule
//   (R08-unsafe 6 -> 1: only compatn.money.overview.na left; R12-dup-exact 21 -> 20), EN / ZH compatn rejects unchanged, totals 10212 / 120 / 144,
//   compatn missing 20 -> 15, digests of tarot / birthday / dream / compatn follow the import; N5a CAT.money now also reaches its overview row
//   (fix9); N7 fortune-deep.js?v=8, lensiq-config.js?v=41.
// RE-LOCK relock5 (2026-12-22, slot S54 deep-s54-1222 on main c7a87d05, OWNER APPROVED owner entry 198 (parked 172, 2026-12-22): feng shui deep
//   system 18, Thai only; caps: feng shui files 1.5 MB / 250 KiB gzip, others unchanged, total 32 MiB; ~/LENSIQ-field/evals/deep-s47-1221/relock5/):
//   N1 importer SYSTEMS / COVER keys end with fengshui after compatn; N2 ALL + fengshui, totals rows 11808 / rejected 138 / missing 171 (compatn
//   assertions unchanged), per-file cap split (fengshui files 1.5 MB raw / 250 KiB gzip, all other files 600 KiB / 150 KiB unchanged), total 24 -> 32
//   MiB, digest map + fengshui MQs55KComSWsCFiC6R9uI5 (others unchanged); N7 fortune-deep.js?v=9, lensiq-config.js?v=42.
// RE-LOCK relock6 (2026-12-22, slot S56 deep-s56-1222 on main dc0414d8, owner entry 199: EN / ZH deep rows for pet, taksa, lek7 and numbers (partial)
//   under ?beta=1, fourteen systems with EN / ZH; ~/LENSIQ-field/evals/deep-s47-1221/relock6/): N2 totals of the S56 import (rows 13688, rejected
//   196, missing 799; compatn assertions unchanged), all-language digests of pet / taksa / lek7 / numbers follow the import (+ EN / ZH files; Thai
//   unchanged, pinned in deep-s56-1222 T2), the others unchanged; N7 fortune-deep.js?v=10, lensiq-config.js?v=43.
// RE-LOCK relock7 (2026-12-22, slot S57 deep-s57-1222 on main f17e1802, coordinator brief S57, Fable content PASS on lang-team/: team EN / ZH for
//   planner, luckycolor, lifegraph, numbers gaps + feng shui fix10 / new3 under ?beta=1; ~/LENSIQ-field/evals/deep-s47-1221/relock7/): N2 rows 13688
//   -> 15107, rejected 196 -> 178, missing 799 -> 274 (compatn unchanged), the all-language digests of fengshui, numbers, planner, luckycolor,
//   lifegraph follow the S57 import; N7 fortune-deep.js?v=10 -> ?v=11, lensiq-config.js?v=43 -> ?v=44 (pins only). Nothing loosened.
// RE-LOCK relock8 (2026-12-23, slot S59 deep-s59-1223 on main 50bc02a3, coordinator brief S59, Fable content PASS on the feng shui EN / ZH team
//   files: feng shui (system 18) EN / ZH under ?beta=1, LANGS_OF all eighteen; ~/LENSIQ-field/evals/deep-s47-1221/relock8/): N2 rows 15107 -> 18353
//   (+ 1623 EN / 1623 ZH feng shui rows; rejected 178, missing 274, compatn unchanged), the all-language feng shui digest follows the S59 import; N7
//   fortune-deep.js?v=11 -> ?v=12, lensiq-config.js?v=44 -> ?v=45 (pins only). Nothing loosened.
// RE-LOCK relock9 (2026-12-24, S66 polish, PARKED 177; ~/LENSIQ-field/evals/deep-s47-1221/relock9/): N2 the all-language feng shui digest
//   follows two one-row content nits in the feng shui EN / ZH files (pin re-pinned to the new exact value; nothing else changed).
// RE-LOCK relock10 (2026-12-24, slot fix10 deep-fix10-1225, branch integ-deep-fix10-1225 on main 2e6cd963, owner entry 212;
//   ~/LENSIQ-field/evals/deep-s47-1221/relock10/):
//   the pinned counts, reject / gap lists, id sets and digests follow the import of the CTO-written fixes of the batch-21 rejects: rows 18353 ->
//   18502 (+ 149 EN / ZH; every row of main byte-identical, Thai unchanged), rejected 178 -> 26 (EN / ZH 157 -> 5), missing 274 -> 125. Exact
//   values stay exact values.
//   Nothing loosened.
// RE-LOCK relock11 (2026-12-26, lane C deep-bazi-th-1226, branch integ-deep-bazi-th-1226 on main 13ada87e, owner inbox 216;
//   ~/LENSIQ-field/evals/deep-s47-1221/relock11/):
//   the pinned system lists, counts, row totals, digests and importer sha follow the import of the 154 Thai BaZi rows (system 19, Thai only): rows 18502
//   -> 18656, rows bytes 32336759 -> 32669791 (deep/ files 32789188 bytes, cap 33554432 unchanged); every row of main byte-identical; the importer changed
//   only by the bazi entries (sha 8d547db1 -> bd217845). Exact values stay exact values; no regex, cap or rule changed; nothing loosened. The change
//   itself is locked in tests/unit/deep-bazi-th-1226.test.js. No row text.
// RE-LOCK relock13 (2026-12-26, lane K deep-bazi-enzh-1226, owner inbox 218; ~/LENSIQ-field/evals/deep-s47-1221/relock13/):
//   the pinned counts, row totals, byte totals, digests and system / language lists follow the import of the 308 English + Chinese BaZi rows (154 EN +
//   154 ZH, system bazi; rows 18656 -> 18964, rows bytes 32669791 -> 33014344, deep/ files 33137689 bytes under the 36 MiB cap); every row of main byte-identical;
//   the importer is unchanged (sha bd217845). Exact values stay exact values; no regex, cap or rule changed; nothing loosened.
//   N2 rows 18964. The change itself is locked in tests/unit/deep-bazi-enzh-1226.test.js. No row text.
// RE-LOCK relock14 (2026-12-27, lane S deep-bazi-enzh-fix1-1227; ~/LENSIQ-field/evals/deep-s47-1221/relock14/):
//   the per-system digest of bazi (OxST.. -> wxgT..) follows the 12 owner-QA'd BaZi EN / ZH rows.
//   Exact values stay exact values; the importer is unchanged; every other row of deep/ byte-identical; nothing loosened. The change itself is locked
//   in tests/unit/deep-bazi-enzh-fix1-1227.test.js. No row text.
// RE-LOCK relock27 (2026-12-31, lane A integ-train-deep-1231, owner order Tum 31 Dec, PARKED 235; ~/LENSIQ-field/evals/deep-s47-1221/relock27/):
//   value only: the pinned deep digests / byte totals follow the 168 rows of deep-qa3-1229 (cumulative re-pin patch NEEDS-REPIN-deep-qa3-1229).
//   Exact values stay exact values; no assertion removed, skipped or loosened; no row text.
// RE-LOCK relock28 (2026-12-31, lane A integ-train-deep-b1-1231, owner order Tum 31 Dec; ~/LENSIQ-field/evals/deep-s47-1221/relock28/):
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
const CK = require(path.join(ROOT, "compat-kb.js"));
const AREAS = ["overview", "love", "work", "money", "wellbeing", "family", "study"];
const ALL = ["tarot", "birthday", "zodiac", "palm", "face", "astro", "compat", "iching", "pet", "taksa", "lek7", "dream", "luckycolor", "lifegraph",
  "planner", "numbers", "compatn", "fengshui", "bazi"]; // relock11 (lane C), relock5 (S54, owner entry 198)
const json = rel => JSON.parse(fs.readFileSync(path.join(DEEP, rel), "utf8"));
const INDEX = json("index.json"), MAN = json("manifest.json");
const deepFile = rel => json(rel.replace(/\?.*$/, ""));
const yes = () => true;
const ROWS = [];
for (const [system, L] of Object.entries(INDEX.files)) for (const [lang, A] of Object.entries(L)) for (const [area, f] of Object.entries(A)) {
  for (const [id, o] of Object.entries(deepFile(f).items)) for (const [ori, r] of Object.entries(o)) ROWS.push({ system, item_id: id, area, orientation: ori, lang, ...r });
}
// the reading text; the heading (item_th) is the KB's own label of the signal, shared with compat, and is not scanned
const textsOf = r => [r.why, ...r.deep_points, r.time_hint, ...r.actions, ...r.question_hooks];

test("N1 importer: SYSTEMS / COVER end with compatn; kb.compatn has the ids and ambiguous ids of compat", async () => {
  const d = await D();
  assert.deepEqual(Object.keys(d.SYSTEMS), ALL);
  assert.deepEqual(Object.keys(d.COVER), ALL);
  assert.deepEqual(d.SYSTEMS.compatn, { orient: ["na"], noDates: true });
  assert.deepEqual(d.COVER.compatn, { required: ["overview"], count: 3 });
  const kb = d.loadKB();
  assert.deepEqual(kb.compatn.ids, kb.compat.ids);
  assert.deepEqual([...kb.compatn.ambiguous].sort(), ["money", "work"]);
  for (const id of ["CAT.money", "CAT.work"]) assert.ok(kb.compatn.index.has(id), id);
  for (const id of ["money", "work"]) assert.equal(kb.compatn.index.has(id), false, id);
});

test("N2 committed data: 17 systems, compatn Thai only with 136 rows, its 11 rejects, totals; other systems unchanged; caps", () => {
  assert.deepEqual(Object.keys(INDEX.files), ALL);
  assert.deepEqual(Object.keys(INDEX.files.compatn), ["th", "en", "zh"]); // relock3 (S49)
  assert.deepEqual(["en", "zh"].map(l => ROWS.filter(r => r.system === "compatn" && r.lang === l).length), [147, 147]); // relock3
  const cn = ROWS.filter(r => r.system === "compatn" && r.lang === "th"); // relock3: the Thai rows
  assert.equal(cn.length, 147); // relock2 (S48), relock4 (S52 fix9)
  assert.ok(cn.every(r => r.lang === "th" && r.orientation === "na" && r.status === "draft"));
  assert.deepEqual(AREAS.map(a => cn.filter(r => r.area === a).length), [49, 30, 18, 13, 5, 29, 3]); // relock2, relock4
  const ids = [...new Set(cn.map(r => r.item_id))].sort();
  const want = Object.keys(CK.S).concat(CK.CATS.filter(c => c !== "money" && c !== "work"), ["couple", "team", "thai", "vedic", "western", "bazi"],
    ["CAT.money", "CAT.work"]).sort(); // relock2: + CAT.money / CAT.work (fix8)
  assert.deepEqual(ids, want, "every compat id except CAT.money / CAT.work (rejected, Codex queue 99e)");
  const rej = MAN.import.rejected.filter(x => x.row_id.startsWith("compatn.") && x.row_id.endsWith(".na")); // relock3: the Thai rejects
  const rl = MAN.import.rejected.filter(x => /^compatn\..*\.(en|zh)$/.test(x.row_id)), lby = {}; // relock3: the EN / ZH rejects
  for (const x of rl) for (const r of x.rules) lby[r] = (lby[r] || 0) + 1;
  assert.equal(rl.length, 0); assert.deepEqual(lby, {});
  assert.equal(rej.length + rl.length, MAN.import.rejected.filter(x => x.row_id.startsWith("compatn.")).length);
  // relock2 (S48): 26 compatn rejects, pinned by rule; the R08 ones by id
  assert.equal(rej.length, 21); // relock4
  const cby = {}; for (const x of rej) for (const r of x.rules) cby[r] = (cby[r] || 0) + 1;
  assert.deepEqual(cby, { "R08-unsafe": 1, "R02-ambiguous": 6, "R02-item": 15, "R12-dup-exact": 20 }); // relock4
  assert.deepEqual(rej.filter(x => x.rules.includes("R08-unsafe")).map(x => x.row_id).sort(), [
    "compatn.money.overview.na"]); // relock4: the other five came back through fix9
  assert.ok(rej.filter(x => x.rules.includes("R02-item")).every(x => /^compatn\.CAT\.(communication|values|daily|decisions|longterm)\./.test(x.row_id)));
  const have = new Set(ROWS.map(r => r.row_id));
  for (const x of MAN.import.rejected) assert.ok(!have.has(x.row_id), "rejected and absent: " + x.row_id);
  assert.equal(ROWS.length, 18964); assert.equal(MAN.totals.rows, 18964); // relock4, relock5; relock6 (S56); relock7 (S57); relock8 (S59); relock13
  assert.equal(MAN.import.rejected.length, 26); // relock5: + 18 Thai fengshui; relock6 (S56); relock7 (S57)
  assert.equal(MAN.import.missing.length, 125); // relock5: + 27 fengshui; relock6 (S56); relock7 (S57)
  assert.equal(MAN.import.missing.filter(x => String(x).startsWith("compatn.")).length, 0); // relock3; relock4: the 5 Thai keys filled (fix9)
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
  const digest = s => {
    const L = INDEX.files[s], h = crypto.createHash("sha256");
    for (const l of Object.keys(L).sort()) for (const a of Object.keys(L[l]).sort()) {
      const p = L[l][a].replace(/\?.*$/, "");
      h.update(p + "\0");
      h.update(fs.readFileSync(path.join(DEEP, p)));
    }
    return h.digest("base64url").slice(0, 22);
  };
  assert.deepEqual(Object.fromEntries(ALL.map(s => [s, digest(s)])), { tarot: "yEJjS4e0iYi7WVsksm5Yga", birthday: "1E1qwXgWY8_vadOUjxSAmO",
    zodiac: "20TjmJKmfdUIqBdhx0TaSA", palm: "OFWgvzjdAGvX0z-AWPwpTr", face: "pn0B27juDbrmOhLIi6yzOx", astro: "WMf1N-LUAPWXG871UprSOc",
    compat: "jYIdt7rQu582yklvko-CRL", iching: "qW2AQ4-hboSSD1bN3MyNgO", pet: "X3yWgtzVlAq_8jgMLvnRHb", taksa: "DOf56nAKXFJWLkPPgzad3L",
    lek7: "tDHHlWcwVGz24jiIX1LvYl", dream: "pwuxaskZIDYHf1AZdSKdCA", luckycolor: "Jxgqv4nYZHqCY-8RdFOoyS", lifegraph: "puquNCuRTEDFZZG77S2TwA",
    planner: "gDkVFsmzWeyoj3kN8lrzpx", numbers: "jHUZa2xJXTn7GsAaMRbCzO", compatn: "NEHxP5y9_6uGEXEfFLzdsB",
    fengshui: "AymgiBjYwvwk9xeozsFlMe",
    bazi: "NukECtlXrlPGPOddknPMtC" }, "relock13 (bazi EN / ZH); relock11 (lane C): + bazi; relock3 (S49); relock4: tarot / birthday / dream / compatn follow S52; relock5: + fengshui; relock7 (S57)");
});

test("N3 compatn rows are relation-neutral: no romantic-couple word in any reading text", () => {
  const ROMANCE = new RegExp(["คนรัก", "แฟน", "ชีวิตคู่", "คู่รัก", "สามี", "ภรรยา", "คู่ครอง", "แต่งงาน", "จีบ", "รักใคร่", "โรแมนติก", "คู่ชีวิต",
    "ความรัก"].join("|"));
  const cn = ROWS.filter(r => r.system === "compatn");
  assert.ok(cn.length > 0);
  for (const r of cn) for (const t of textsOf(r)) assert.doesNotMatch(t, ROMANCE, r.row_id);
});

/* ---------------- compat-ui.js deep() with stand-ins (as tests/unit/deep-s42o-1219.test.js) ---------------- */
const bodyOf = (src, start) => { const i = src.indexOf(start); assert.ok(i >= 0, start); return src.slice(i, src.indexOf("\n  }\n", src.indexOf("function deep(", i)) + 4); };
const COMPAT_SRC = bodyOf(read("compat-ui.js"), "  function deep(r, res) {");
function compatDeep({ on = true, crisis = false, calm = false, distress = false, show = true } = {}) {
  const shown = [], W = { LENSIQ_FORTUNE_DEEP: on, LQDeepPage: "old" }, Dc = {};
  if (show) W.LQDeep = { show: (h, f) => shown.push([h, f]) };
  const CR = () => ({ calmOn: () => calm, distress: () => distress });
  const deep = new Function("W", "D", "CR", "crisisOn", COMPAT_SRC + "\nreturn deep;")(W, Dc, CR, () => crisis);
  const host = { nodeType: 1 };
  return { W, shown, host, run: res => { deep(host, res); return shown.length ? shown[shown.length - 1][1] : null; } };
}
const sig = (id, w) => ({ m: "thai", id, cats: ["communication"], pol: "fit", w });
const pairRes = rel => ({ kind: "pair", rel, methods: { thai: { signals: [sig("thai.day.mitr", 2), sig("thai.year.six", 1)] },
  bazi: { signals: [sig("bazi.combo", 2.5)] }, vedic: { signals: [] }, western: { off: true, signals: [] } },
  categories: Object.fromEntries(CK.CATS.map(c => [c, { lean: "fit" }])) });
const SIG_ITEMS = [{ id: "bazi.combo", label: "", strength: 1 }, { id: "thai.day.mitr", label: "", strength: 0.99 }, { id: "thai.year.six", label: "", strength: 0.98 },
  ...CK.CATS.map((c, i) => ({ id: "CAT." + c, label: "", strength: 0.5 - i * 0.01 }))];

test("N4 compat-ui.js deep(): couple -> compat as before; family / friends / business -> compatn; everything else nothing", () => {
  const ok = compatDeep(), f = ok.run(pairRes("couple"));
  assert.deepEqual(f, { domain: "compat", topic: "love", items: SIG_ITEMS.concat([{ id: "couple", label: "", strength: 0.1 }]) }, "couple unchanged");
  assert.deepEqual(ok.W.LQDeepPage, { host: ok.host, facts: f });
  for (const [rel, topic] of [["family", "family"], ["friends", "overview"], ["business", "work"]]) {
    const g = compatDeep(), h = g.run(pairRes(rel));
    assert.deepEqual(h, { domain: "compatn", topic, items: SIG_ITEMS }, rel + ": compatn, no couple item");
    assert.deepEqual(g.W.LQDeepPage, { host: g.host, facts: h }, rel);
  }
  for (const rel of ["partners", "team", "household", "friend", "", undefined, "Couple", "Family", "__proto__", "toString", "hasOwnProperty"]) {
    const g = compatDeep();
    assert.equal(g.run(pairRes(rel)), null, String(rel)); assert.equal(g.W.LQDeepPage, null, rel + ": cleared"); assert.equal(g.shown.length, 0, String(rel));
  }
  for (const rel of ["couple", "family", "friends", "business"]) {
    for (const [o, res, why] of [[{ on: false }, pairRes(rel), "switch off"], [{ on: "true" }, pairRes(rel), "switch not exactly true"],
      [{ crisis: true }, pairRes(rel), "crisis"], [{ calm: true }, pairRes(rel), "calm"], [{ distress: true }, pairRes(rel), "distress"],
      [{}, { kind: "group", rel, categories: {}, pairs: [] }, "a group"], [{}, null, "no reading"]]) {
      const x = compatDeep(o);
      assert.equal(x.run(res), null, rel + " " + why); assert.equal(x.W.LQDeepPage, null, rel + " " + why + ": cleared");
    }
  }
  const late = compatDeep({ show: false });
  late.run(pairRes("friends"));
  assert.equal(late.W.LQDeepPage.facts.domain, "compatn", "fortune-deep not loaded yet: the facts wait in LQDeepPage");
  assert.doesNotMatch(COMPAT_SRC, /innerHTML|fetch|localStorage|sendBeacon|textContent/, "no markup, network or storage");
});

/* ---------------- fortune-deep.js on a stand-in page (as tests/unit/deep-s42o-1219.test.js) ---------------- */
const kk = (item, alt) => Object.assign({ item, orient: "na", name: "" }, alt ? { alt } : {});
const keys = (domain, ids) => DP.keysOf({ domain, topic: "overall", items: ids.map((id, i) => ({ id, label: "", strength: 1 - i * 0.01 })) });
const file = (s, a) => { const f = DP.fileOf(INDEX, s, "th", a); return f ? deepFile(f) : null; };
test("N5a SYSTEM_OF / FILE_RE / fileOf / keysOf: compatn with CAT.<category> and the bare category as alt; every id reaches a row", () => {
  assert.equal(DP.SYSTEM_OF.compatn, "compatn"); assert.equal(DP.SYSTEM_OF.compat, "compat");
  for (const a of AREAS) {
    assert.equal(DP.fileOf(INDEX, "compatn", "th", a), INDEX.files.compatn.th[a], a);
    assert.ok(DP.FILE_RE.test(INDEX.files.compatn.th[a]), a);
    for (const l of ["en", "zh"]) assert.equal(DP.fileOf(INDEX, "compatn", l, a), INDEX.files.compatn[l][a], l + " " + a); // relock3 (S49)
  }
  assert.deepEqual(keys("compatn", ["thai.day.mitr", "CAT.money", "CAT.communication"]), { system: "compatn", one: true,
    keys: [kk("thai.day.mitr"), kk("CAT.money", "money"), kk("CAT.communication", "communication")] });
  const anyArea = k => AREAS.filter(a => DP.rowsFor(file("compatn", a), [k], yes, true).length);
  for (const id of Object.keys(CK.S).concat(CK.CATS.filter(c => c !== "money" && c !== "work").map(c => "CAT." + c))) {
    assert.ok(anyArea(keys("compatn", [id]).keys[0]).length >= 1, "compatn " + id);
  }
  // relock2 (S48): CAT.money / CAT.work rows arrived (fix8): exactly their own rows, never the bare ambiguous id
  for (const [c, want] of [["money", ["overview", "money", "family"]], // relock4: + overview (fix9)
     ["work", ["overview", "work", "study"]]]) {
    assert.deepEqual(anyArea(kk("CAT." + c, c)), want, "CAT." + c);
    for (const a of want) assert.equal(DP.rowsFor(file("compatn", a), [kk("CAT." + c, c)], yes, true)[0].item, "CAT." + c, "CAT." + c + " " + a + " exact");
  }
});

function makeDom() {
  class El {
    constructor(tag) { this.tagName = String(tag).toUpperCase(); this.nodeType = 1; this.children = []; this.attrs = {}; this._t = ""; this.className = ""; this.parentElement = null; }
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
    addEventListener() {}
    get isConnected() { let e = this; while (e.parentElement) e = e.parentElement; return e === docEl; }
    matches(sel) { return sel.split(",").map(s => s.trim()).some(s => (s[0] === "." ? (" " + this.className + " ").includes(" " + s.slice(1) + " ") : this.tagName === s.toUpperCase())); }
    querySelectorAll(sel) { const out = []; const walk = e => { for (const c of e.children) { if (c.matches(sel)) out.push(c); walk(c); } }; walk(this); return out; }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  }
  const docEl = new El("html"), head = docEl.appendChild(new El("head")), body = docEl.appendChild(new El("body"));
  const doc = { documentElement: docEl, head, body, readyState: "complete", currentScript: { src: "https://site.example/lq/fortune-deep.js?v=1" },
    createElement: t => new El(t), getElementById: id => docEl.querySelectorAll("style").find(e => e.id === id) || null,
    querySelectorAll: s => docEl.querySelectorAll(s), addEventListener() {} };
  docEl.attrs.lang = "th";
  return doc;
}
const flush = async () => { for (let i = 0; i < 20; i++) await new Promise(r => setImmediate(r)); };
function page({ lang = "th" } = {}) {
  const doc = makeDom();
  doc.documentElement.lang = lang; doc.documentElement.attrs.lang = lang;
  const requests = [], hooks = [];
  const fetch = url => {
    requests.push(String(url));
    const u = new URL(url), rel = u.pathname.replace(/^\/lq\/deep\//, "");
    const body = u.origin === "https://site.example" && u.pathname.startsWith("/lq/deep/") && fs.existsSync(path.join(DEEP, rel)) ? read("deep/" + rel) : null;
    return Promise.resolve(body === null ? { ok: false, status: 404, json: () => Promise.reject(new Error("404")) } : { ok: true, json: () => Promise.resolve(JSON.parse(body)) });
  };
  const FA = {
    interpret: facts => Promise.resolve({ lang, sections: [{ id: "overview", paragraphs: ["x"] }], domain: facts.domain }),
    registerHooks: h => { hooks.push(h); return () => {}; },
    safety: { isSafe: () => true }, straight: { hardLimit: () => false }, crisis: { allow: () => true }
  };
  const win = { document: doc, location: { href: "https://site.example/lq/compat.html", origin: "https://site.example", pathname: "/lq/compat.html" },
    fetch, FortuneAI: FA, LENSIQ_FORTUNE_DEEP: true, LENSIQ_BETA: true, addEventListener() {} };
  vm.runInNewContext(read("fortune-deep.js"), { window: win, URL, Promise, WeakMap, setInterval, clearInterval, setTimeout, clearTimeout, console });
  const container = doc.body.appendChild(doc.createElement("div"));
  const show = async f => { win.LQDeep.show(container, f); await flush(); };
  const reading = async f => { const res = await FA.interpret(f); for (const h of hooks) h.decorate(container, res, res, {}); await flush(); };
  const paths = () => requests.map(r => new URL(r).pathname.replace(/^\/lq\/deep\//, ""));
  return { container, show, reading, requests, paths };
}
const block = c => c.querySelectorAll(".lq-deep");

test("N5b show(): compatn facts draw compatn rows (the opened area first, one item); EN / ZH their own rows (relock3); never through FortuneAI", async () => {
  for (const [rel, area] of [["family", "family"], ["friends", "overview"], ["business", "work"]]) {
    const f = compatDeep().run(pairRes(rel)), p = page();
    await p.show(f);
    const sec = block(p.container);
    assert.equal(sec.length, 1, rel); assert.equal(sec[0].getAttribute("data-system"), "compatn", rel);
    assert.deepEqual(p.paths(), ["index.json", "compatn/th/" + area + ".json"], rel);
    const want = DP.rowsFor(file("compatn", area), DP.keysOf(f).keys, yes, true);
    assert.equal(want.length, 1, rel + ": the data has a row");
    const items = sec[0].querySelectorAll(".lq-deep-area")[0].querySelectorAll(".lq-deep-item");
    assert.equal(items.length, 1, rel);
    assert.ok(items[0].textContent.includes(file("compatn", area).items[want[0].item].na.why.trim()), rel + ": the strongest item with a row");
    for (const lang of ["en", "zh"]) {
      const q = page({ lang });
      await q.show(f);
      assert.equal(block(q.container).length, 1, rel + " " + lang); // relock3 (S49): EN / ZH compatn drawn
      assert.deepEqual(q.paths(), ["index.json", "compatn/" + lang + "/" + area + ".json"], rel + " " + lang);
    }
    const viaAI = page();
    await viaAI.reading(f);
    assert.equal(block(viaAI.container).length, 0, rel + ": through FortuneAI.interpret nothing"); assert.equal(viaAI.requests.length, 0);
  }
  const c = page();
  await c.show(compatDeep().run(pairRes("couple")));
  assert.equal(block(c.container)[0].getAttribute("data-system"), "compat", "couple still compat");
  assert.ok(c.paths().every(x => !x.startsWith("compatn/")), "couple never fetches compatn");
});

let AE = null;
function astronomy() {
  if (AE) return AE;
  const ctx = {}; ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx);
  vm.runInContext(read("vendor/astronomy-engine/astronomy.browser.min.js"), ctx);
  return (AE = ctx.Astronomy);
}
test("N6 real compat.js pair readings: couple -> compat rows; family / friends / business -> compatn rows; a group nothing", async () => {
  const L = require(path.join(ROOT, "compat.js")), A = astronomy();
  const pa = L.person({ y: 1984, m: 6, d: 9, time: { h: 9, mi: 15 }, tz: 7 }, { astronomy: A });
  const pb = L.person({ y: 1987, m: 2, d: 23, time: null, tz: 7 }, { astronomy: A });
  const pc = L.person({ y: 1958, m: 10, d: 2, time: null, tz: 7 }, { astronomy: A });
  for (const [rel, sys] of [["couple", "compat"], ["family", "compatn"], ["friends", "compatn"], ["business", "compatn"]]) {
    const d = compatDeep(), p = page();
    d.run(L.pair(pa, rel === "family" ? pc : pb, { rel }));
    const f = d.W.LQDeepPage && d.W.LQDeepPage.facts;
    assert.ok(f && f.domain === sys, rel);
    assert.equal(f.items.some(x => x.id === "couple"), rel === "couple", rel + ": the couple item only for a couple");
    const K = DP.keysOf(f), hit = AREAS.filter(a => DP.rowsFor(file(sys, a), K.keys, yes, true).length);
    assert.ok(hit.length >= 3, rel + ": rows in " + hit.join(","));
    await p.show(f);
    assert.equal(block(p.container).length, 1, rel + ": drawn");
    assert.ok(p.paths().slice(1).every(x => x.startsWith(sys + "/th/")), rel + ": only " + sys + " files");
  }
  for (const rel of ["team", "partners", "household"]) {
    const g = compatDeep();
    assert.equal(g.run(L.group([pa, pb, pc], { rel })), null, "group " + rel); assert.equal(g.W.LQDeepPage, null);
  }
});

/* ---------------- shipping ---------------- */
test("N7 shipping: fortune-deep.js?v=12 in the beta block; lensiq-config.js?v=45 on every page; compat-ui.js?v=6 (relock3-relock8)", () => {
  const cfg = read("lensiq-config.js");
  assert.equal((cfg.match(/fortune-deep\.js\?v=\d+/g) || []).join(), "fortune-deep.js?v=12"); // relock3, relock5, relock6, relock7
  const pages = fs.readdirSync(ROOT).filter(f => f.endsWith(".html"));
  let n = 0;
  for (const p of pages) {
    const s = read(p);
    assert.doesNotMatch(s, /lensiq-config\.js\?v=(?!45")/, p); // relock3
    n += (s.match(/lensiq-config\.js\?v=45"/g) || []).length;
  }
  for (const t of ["tools/cat-pages.mjs", "tools/promo-meta.mjs"]) {
    const s = read(t);
    assert.doesNotMatch(s, /lensiq-config\.js\?v=(?!45)/, t); n += (s.match(/lensiq-config\.js\?v=45/g) || []).length; // relock3
  }
  assert.equal(n, 123);
  assert.equal((read("compat.html").match(/compat-ui\.js\?v=\d+/g) || []).join(), "compat-ui.js?v=6");
  for (const f of ["nav.js", "sw.js"]) assert.doesNotMatch(read(f), /compatn|fortune-deep|deep\//, f + ": no precache");
});
