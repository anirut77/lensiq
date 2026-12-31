// RE-LOCK relock93 (2026-12-31, lane S integ-train-seo2-1231, OWNER-APPROVED Tum 31 Dec, PARKED 246): value-only re-pin: nav.js sha256 a845a62e... -> 2cc756db... (22 blog pages added to nav.js VISIBILITY, owner-approved 31 Dec, PARKED 246 P1); no assertion changed.
//   ~/LENSIQ-field/evals/deep-s52-1222/relock93/REASON.txt
// RE-LOCK relock22 (2026-12-31, lane B integ-train-seo-1231, OWNER ORDER Tum 31 Dec: merge train; PARKED 237): value-only re-pin: page count of lensiq-config.js?v=45 101 -> 123 (22 blog pages added); no assertion removed, skipped or loosened.
//   ~/LENSIQ-field/evals/deep-s52-1222/relock22/REASON.txt
"use strict";
// tests/unit/deep-s52-1222.test.js — slot S52, owner entry 196 (READY): Codex dream EN / ZH rows (content/deep/lang/dream-*) and fix9
// (content/deep/fix9/fix9.jsonl: parked 167 items 1, 2, 4, 5, 6; item 3 skipped), on main 599d4729 (S49 merged, deep/ cap 24 MiB).
// Written and locked BEFORE the data and the code (~/LENSIQ-field/evals/deep-s52-1222/, evals-locks/deep-s52-1222.sha256). No row text.
// The importer and every rule are unchanged (R01-R14, the EN / ZH R07 table, --strict). The import: main's input rebuilt (reproduces
// main byte for byte) + the 44 dream lang files through tools/deep-layers.mjs --add, fix9 as the one --replace folder (as fix8):
//   node tools/deep-import.mjs --in X/in --replace X/fix9 --strict --partial --out deep --rejects-tsv ux/deep-rejects-batch17.tsv
// fortune-deep.js: LANGS_OF + dream (EN / ZH under ?beta=1; LENSIQ_FORTUNE_DEEP stays OFF by default).
//   T1 counts per system x language, rejects per system x language x rule, missing, the EN / ZH id set
//   T2 size within 24 MiB and the per-file caps; Thai files as on main except compatn (the 5 fix9 rows added); per-system digests
//   T3 fix9: its 30 ids committed, none rejected; the 5 Thai compatn rows added; the ZH Death card heading now passes the filters
//   T4 fortune-deep: LANGS_OF ten systems; EN / ZH dream readings draw their own language's rows only; pet / taksa nothing
//   T5 the dream EN / ZH rows: item_name; no ZH polite you or persona name; ZH hooks first person; EN hooks never "you";
//      headings through the real filters: two refused (astro EN day.sun.3, dream ZH ancestor; reported)
//   T6 shipping: fortune-deep.js?v=8 in the beta block, lensiq-config.js?v=41 on every page; nav.js / sw.js / compat-ui.js bytes
// RE-LOCK relock1 (2026-12-22, slot S54 deep-s54-1222 on main c7a87d05, OWNER APPROVED owner entry 198 (parked 172, 2026-12-22): feng shui deep
//   system 18, Thai only; caps: feng shui files 1.5 MB / 250 KiB gzip, others unchanged, total 32 MiB; ~/LENSIQ-field/evals/deep-s52-1222/relock1/):
//   T1 ALL + fengshui (Thai only, 1596 rows), rows 11808, rejected 138, by map + fengshui.th {R08-unsafe 16, R08-hardlimit 3, R09-medical 1, R07-deep
//   1}, per map + fengshui.th 18, missing 171, EN / ZH id set unchanged; T2 per-file cap split (fengshui files 1.5 MB raw / 250 KiB gzip, all other
//   files 600 KiB / 150 KiB unchanged), total 24 -> 32 MiB, Thai digest map + fengshui MQs55KComSWsCFiC6R9uI5; T6 fortune-deep.js?v=9,
//   lensiq-config.js?v=42; nav / sw / compat-ui sha pins unchanged.
// RE-LOCK relock2 (2026-12-22, slot S56 deep-s56-1222 on main dc0414d8, owner entry 199: EN / ZH deep rows for pet, taksa, lek7 and numbers (partial)
//   under ?beta=1, fourteen systems with EN / ZH; ~/LENSIQ-field/evals/deep-s52-1222/relock2/): T1 the systems holding EN / ZH: ten -> fourteen (+
//   pet / taksa / lek7 / numbers) with their counts, rows 13688, rejected 196, the system x language x rule map + pet / taksa / numbers EN / ZH
//   entries (R13-foreign / R12-dup-near / R07-time / R09-certainty: existing rules), per map, missing 799, EN / ZH id set 5659 -> 7539; T4 LANGS_OF
//   fourteen; the Thai-only examples that draw and fetch nothing in EN / ZH are lifegraph / fengshui (pet / taksa: asserted in deep-s56-1222 T4); T2
//   the EN / ZH digest map + the four new sets (the ten older ones unchanged); T6 fortune-deep.js?v=10, lensiq-config.js?v=43; nav / sw / compat-ui
//   sha pins unchanged.
// RE-LOCK relock3 (2026-12-22, slot S57 deep-s57-1222 on main f17e1802, coordinator brief S57, Fable content PASS on lang-team/: team EN / ZH for
//   planner, luckycolor, lifegraph, numbers gaps + feng shui fix10 / new3 under ?beta=1; ~/LENSIQ-field/evals/deep-s52-1222/relock3/): T1 TEN +
//   planner, luckycolor, lifegraph, Thai fengshui 1596 -> 1623, numbers EN / ZH 368 -> 617, + 252 / 252, 99 / 99, 96 / 96, rows 15107, rejected 178
//   (fengshui.th gone from both maps; every other entry unchanged), missing 274, EN / ZH id set 7539 -> 8931 with its new digest; T2 Thai fengshui
//   digest (every other Thai file unchanged), EN / ZH digests: numbers follows S57, + planner / luckycolor / lifegraph; T4 LANGS_OF seventeen
//   systems, the Thai-only example is fengshui alone; the stale title (pet / taksa nothing, per the S57 brief) now reads fengshui nothing; T6 ?v=11 /
//   ?v=44 (pins only). Nothing loosened.
// RE-LOCK relock4 (2026-12-23, slot S59 deep-s59-1223 on main 50bc02a3, coordinator brief S59, Fable content PASS on the feng shui EN / ZH team
//   files: feng shui (system 18) EN / ZH under ?beta=1, LANGS_OF all eighteen; ~/LENSIQ-field/evals/deep-s52-1222/relock4/): T1 TEN + fengshui (1623
//   / 1623 EN / ZH), rows 15107 -> 18353 (rejects, missing unchanged), EN / ZH id set 8931 -> 12177 with its new digest; T2 + the feng shui EN / ZH
//   digest (Thai and every other EN / ZH set unchanged); T4 LANGS_OF all eighteen; no system is Thai-only any more, so the 'draws and fetches
//   nothing' feng shui case uses ja / fr (same zero assertions; title updated); T6 ?v=12 / ?v=45 (pins only). Nothing loosened.
// RE-LOCK relock5 (2026-12-24, S66 polish, PARKED 177; ~/LENSIQ-field/evals/deep-s52-1222/relock5/): T2 the feng shui EN / ZH digest
//   follows two one-row content nits in the feng shui EN / ZH files (pin re-pinned to the new exact value; nothing else changed).
// RE-LOCK relock6 (2026-12-24, slot fix10 deep-fix10-1225, branch integ-deep-fix10-1225 on main 2e6cd963, owner entry 212;
//   ~/LENSIQ-field/evals/deep-s52-1222/relock6/):
//   the pinned counts, reject / gap lists, id sets and digests follow the import of the CTO-written fixes of the batch-21 rejects: rows 18353 ->
//   18502 (+ 149 EN / ZH; every row of main byte-identical, Thai unchanged), rejected 178 -> 26 (EN / ZH 157 -> 5), missing 274 -> 125. Exact
//   values stay exact values.
//   Nothing loosened.
// RE-LOCK relock7 (2026-12-26, lane C deep-bazi-th-1226, branch integ-deep-bazi-th-1226 on main 13ada87e, owner inbox 216;
//   ~/LENSIQ-field/evals/deep-s52-1222/relock7/):
//   the pinned system lists, counts, row totals, digests and importer sha follow the import of the 154 Thai BaZi rows (system 19, Thai only): rows 18502
//   -> 18656, rows bytes 32336759 -> 32669791 (deep/ files 32789188 bytes, cap 33554432 unchanged); every row of main byte-identical; the importer changed
//   only by the bazi entries (sha 8d547db1 -> bd217845). Exact values stay exact values; no regex, cap or rule changed; nothing loosened. The change
//   itself is locked in tests/unit/deep-bazi-th-1226.test.js. No row text.
// RE-LOCK relock9 (2026-12-26, lane K deep-bazi-enzh-1226, owner inbox 218; ~/LENSIQ-field/evals/deep-s52-1222/relock9/):
//   the pinned counts, row totals, byte totals, digests and system / language lists follow the import of the 308 English + Chinese BaZi rows (154 EN +
//   154 ZH, system bazi; rows 18656 -> 18964, rows bytes 32669791 -> 33014344, deep/ files 33137689 bytes under the 36 MiB cap); every row of main byte-identical;
//   the importer is unchanged (sha bd217845). Exact values stay exact values; no regex, cap or rule changed; nothing loosened.
//   T1 the index has th / en / zh for bazi too (data only; TEN stays the LANGS_OF systems), bazi has 154 + 154 rows, rows 18964, the EN / ZH id set 12634 ids with its digest;
//   T2 a new exact digest line for the bazi EN / ZH files. The change itself is locked in tests/unit/deep-bazi-enzh-1226.test.js. No row text.
// RE-LOCK relock11 (2026-12-27, lane S deep-bazi-enzh-fix1-1227; ~/LENSIQ-field/evals/deep-s52-1222/relock11/):
//   the digest of the 308 bazi EN / ZH rows (ZGFE.. -> YluA..) follows the 12 owner-QA'd BaZi rows.
//   Exact values stay exact values; the importer is unchanged; every other row of deep/ byte-identical; nothing loosened. The change itself is locked
//   in tests/unit/deep-bazi-enzh-fix1-1227.test.js. No row text.
// RE-LOCK relock24 (2026-12-31, lane A integ-train-deep-1231, owner order Tum 31 Dec, PARKED 235; ~/LENSIQ-field/evals/deep-s52-1222/relock24/):
//   value only: the pinned deep digests / byte totals follow the 168 rows of deep-qa3-1229 (cumulative re-pin patch NEEDS-REPIN-deep-qa3-1229).
//   Exact values stay exact values; no assertion removed, skipped or loosened; no row text.
// RE-LOCK relock25 (2026-12-31, lane A integ-train-deep-b1-1231, owner order Tum 31 Dec; ~/LENSIQ-field/evals/deep-s52-1222/relock25/):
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
  "planner", "numbers", "compatn", "fengshui", "bazi"]; // relock7 (lane C), relock1 (S54, owner entry 198)
const TEN = ["tarot", "birthday", "zodiac", "palm", "face", "astro", "compat", "iching", "dream", "compatn", "pet", "taksa", "lek7", "numbers",
  "planner", "luckycolor", "lifegraph", "fengshui"]; // relock2, relock3 (S57), relock4 (S59)
const json = rel => JSON.parse(fs.readFileSync(path.join(DEEP, rel), "utf8"));
const INDEX = json("index.json"), MAN = json("manifest.json");
const deepFile = rel => json(rel.replace(/\?.*$/, ""));
const ROWS = [];
for (const [system, L] of Object.entries(INDEX.files)) for (const [lang, A] of Object.entries(L)) for (const [area, f] of Object.entries(A)) {
  for (const [id, o] of Object.entries(deepFile(f).items)) for (const [ori, r] of Object.entries(o)) ROWS.push({ system, item_id: id, area, orientation: ori, lang, ...r });
}
const textsOf = r => [r.why, ...r.deep_points, r.time_hint, ...r.actions, ...r.question_hooks];
const digest = (s, langs) => {
  const L = INDEX.files[s], h = crypto.createHash("sha256");
  for (const l of Object.keys(L).sort()) if (!langs || langs.includes(l)) for (const a of Object.keys(L[l]).sort()) {
    const p = L[l][a].replace(/\?.*$/, "");
    h.update(p + "\0");
    h.update(fs.readFileSync(path.join(DEEP, p)));
  }
  return h.digest("base64url").slice(0, 22);
};
const FIX9 = ["tarot.m13.{overview,love,work,money,wellbeing,family,study}.{upright,reversed}.zh", "tarot.m00.money.reversed.zh",
  "tarot.m09.money.upright.zh", "tarot.wands09.work.reversed.zh", "tarot.cups08.love.reversed.zh", "birthday.thai.day.7.work.na.zh",
  "tarot.wands12.wellbeing.reversed.en", "compatn.vedic.varna.love.na", "compatn.vedic.yoni.love.na", "compatn.bazi.overview.na",
  "compatn.couple.love.na", "compatn.CAT.money.{overview,money,family}.na", "compatn.CAT.work.{overview,work,study}.na"].flatMap(function ex(p) {
  const m = /\{([^}]*)\}/.exec(p);
  return m ? m[1].split(",").flatMap(v => ex(p.slice(0, m.index) + v + p.slice(m.index + m[0].length))) : [p];
});

test("T1 counts per system x language; rejects per system x language x rule; missing; the EN / ZH id set", () => {
  assert.deepEqual(Object.keys(INDEX.files), ALL);
  for (const s of ALL) assert.deepEqual(Object.keys(INDEX.files[s]), TEN.concat(["bazi"]).includes(s) ? ["th", "en", "zh"] : ["th"], s); // relock9: + bazi (data only)
  const c = (s, l) => ROWS.filter(r => r.system === s && r.lang === l).length;
  assert.deepEqual(ALL.map(s => c(s, "th")), [1092, 56, 84, 267, 348, 207, 147, 210, 153, 384, 63, 324, 99, 96, 252, 624, 147, 1623, 154], "Thai: compatn + 5; relock3: fengshui");
  assert.deepEqual(TEN.map(s => [c(s, "en"), c(s, "zh")]), [[1092, 1092], [56, 56], [84, 84], [267, 267], [348, 348], [207, 207], [147, 147],
    [210, 210], [321, 321], [147, 147], [146, 147], [381, 384], [63, 63], [621, 623], [252, 252], [99, 99], [96, 96],
    [1623, 1623]]); // relock2, relock3, relock4
  assert.deepEqual([c("bazi", "en"), c("bazi", "zh")], [154, 154]); // relock9
  assert.equal(ROWS.length, 18964); assert.equal(MAN.totals.rows, 18964); // relock1; relock2 (S56); relock3 (S57); relock4 (S59); relock9
  const rej = MAN.import.rejected, by = {};
  assert.equal(rej.length, 26); // relock1; relock2 (S56); relock3 (S57)
  for (const x of rej) {
    const m = /\.(en|zh)$/.exec(x.row_id), k = x.row_id.split(".")[0] + "." + (m ? m[1] : "th");
    by[k] = by[k] || {};
    for (const r of x.rules) by[k][r] = (by[k][r] || 0) + 1;
  }
  assert.deepEqual(by, { "pet.en": { "R09-finance": 1 }, "taksa.en": { "R09-finance": 2 }, "numbers.en": { "R09-finance": 1 },
    "numbers.zh": { "R09-purchase": 1 }, "compatn.th": { "R02-item": 15, "R12-dup-exact": 20, "R02-ambiguous": 6, "R08-unsafe": 1 } }); // relock1, relock2, relock3: fengshui.th gone (fix10)
  const per = {};
  for (const x of rej) { const m = /\.(en|zh)$/.exec(x.row_id), k = x.row_id.split(".")[0] + "." + (m ? m[1] : "th"); per[k] = (per[k] || 0) + 1; }
  assert.deepEqual(per, { "pet.en": 1, "taksa.en": 2, "numbers.en": 1, "numbers.zh": 1, "compatn.th": 21 }); // relock1, relock2, relock3
  const have = new Set(ROWS.map(r => r.row_id));
  for (const x of rej) assert.ok(!have.has(x.row_id), "rejected and absent: " + x.row_id);
  assert.equal(MAN.import.missing.length, 125); // relock1; relock2 (S56); relock3 (S57)
  const ids = ROWS.filter(r => r.lang !== "th").map(r => r.row_id).sort();
  assert.equal(ids.length, 12634); // relock2, relock3, relock4; relock9: + 308 bazi
  assert.equal(crypto.createHash("sha256").update(ids.join("\n")).digest("base64url").slice(0, 22), "uD_GHzqFfmHgn_obck3w_Z"); // relock2, relock3, relock4; relock9
});

test("T2 size within 24 MiB and the per-file caps; Thai files as on main except compatn; per-system digests", () => {
  let total = 0;
  for (const p of fs.readdirSync(DEEP, { recursive: true })) {
    const f = path.join(DEEP, p);
    if (!fs.statSync(f).isFile()) continue;
    const b = fs.readFileSync(f);
    total += b.length;
    const fs1 = String(p).startsWith("fengshui" + path.sep); // relock1: feng shui files only 1.5 MB raw / 250 KiB gzip (owner entry 198)
    if (String(p).includes(path.sep)) assert.ok(b.length <= (fs1 ? 1500 * 1000 : 600 * 1024) && zlib.gzipSync(b, { level: 9 }).length <= (fs1 ? 250 : 150) * 1024, p);
  }
  assert.ok(total <= 36 * 1024 * 1024, "deep/ total " + total); // relock1 (owner entry 198): 32 MiB
  assert.deepEqual(Object.fromEntries(ALL.map(s => [s, digest(s, ["th"])])), { tarot: "Ym_mlCRi8xAUrwa2oupox2", birthday: "VGcjafnwsUJQ1_GVd1uHLG",
    zodiac: "TTdF7TS1VopljOwjHe3COS", palm: "TntvjzMg6OrVPFozCubc3K", face: "guqP6KcS6sLlcB2nXxUHBo", astro: "72hBwLB-RMHWY5hzNYbZUO",
    compat: "ePiMHqMWiMtpJEJtPiPuSW", iching: "-RezjiYycqKvHh2KE6FAn2", pet: "lcL-s5PXc8ylVE6RRkupgv", taksa: "UGv3Oi-W8D0Kb_HYs0M2G1",
    lek7: "NoBeAW51wshPb6fIhmOY8A", dream: "VqupwT-f-5BNxiCv6RcFP4", luckycolor: "sXYM2dWeaZcBMZtZ3yVvsO", lifegraph: "yUeWrcXAOip3JdQYem79KW",
    planner: "Y0M3xILL4s2y-cxK_hyabn", numbers: "HFFugo9pWe_PthHw3-0dAk", compatn: "MX0DfF-lVDm45U0YT_2syP",
    fengshui: "YJX_xCjfb2mNgcIfIVSZD4", bazi: "81oDhNkezTGua_T3LQJkDV" }, "relock7 (lane C): + bazi; Thai as on main 599d4729 but compatn; relock1: + fengshui; relock3: fix10 / new3");
  assert.deepEqual(Object.fromEntries(TEN.map(s => [s, digest(s, ["en", "zh"])])), { tarot: "Nz0iZLobiDO8PicYWg8zhE",
    birthday: "7aTc16sFemIoqbIEctj_qJ", zodiac: "tZfd40jQZoA7JkBBcp2a11", palm: "_Y1gWbEZT1gKrqDfnwFHzG", face: "4C-Sxgbuy_I8mRn48fLyN5",
    astro: "aYxXPG686AO271SOA_SL-f", compat: "2QQpXgu3NtrFUGCtwop7Eb", iching: "E_xpDNXjGZF60ic8lflAjK", dream: "9DxwORmWGGEFMZ6FtRnTe_",
    compatn: "-LDzTEnIxIDCtk8sinJn31", pet: "QtuZCSP7B4o6HFAeNYQvkU", taksa: "RHzR4jLv32j4gChD5IH-lG", lek7: "8F9a_HenISp5jbDfbKZyZJ",
    numbers: "L-p1pNiopBEzL2EbcStzUc", planner: "k8l6JjLwUSzPe1FSXnhHHw", luckycolor: "zpynOzkAJ3NAdUiCjkWlQk",
    lifegraph: "tdO6v-V7oJRyjyWRGkMzRa", fengshui: "9Kq-WFJmjAi3l3uTPg29Za" }, /* relock2, relock3, relock4, relock5 */ "EN / ZH: zodiac / palm / face / astro / compat / iching as on main");
  assert.equal(digest("bazi", ["en", "zh"]), "o68PacJt6Ucfxw4QCq5PrW", "relock9: the 308 bazi EN / ZH rows");
});

test("T3 fix9: its 30 ids committed and none rejected; the 5 Thai compatn rows added; the ZH Death card heading passes the filters", async () => {
  assert.equal(FIX9.length, 30); assert.equal(new Set(FIX9).size, 30);
  const have = new Set(ROWS.map(r => r.row_id)), rej = new Set(MAN.import.rejected.map(x => x.row_id));
  for (const id of FIX9) { assert.ok(have.has(id), id); assert.ok(!rej.has(id), id + " not rejected"); }
  const cn = ROWS.filter(r => r.system === "compatn" && r.lang === "th");
  assert.deepEqual(["overview", "love", "work", "money", "wellbeing", "family", "study"].map(a => cn.filter(r => r.area === a).length),
    [49, 30, 18, 13, 5, 29, 3]);
  const areas = id => cn.filter(r => r.item_id === id).map(r => r.area).sort();
  assert.deepEqual(areas("CAT.money"), ["family", "money", "overview"]); assert.deepEqual(areas("CAT.work"), ["overview", "study", "work"]);
  assert.equal(MAN.import.missing.filter(x => String(x).startsWith("compatn.")).length, 0, "the 5 Thai compatn keys filled");
  const F = (await D()).loadKB().filters, ok = t => !F.hardLimit(t) && F.isSafe(t);
  const m13 = ROWS.filter(r => r.system === "tarot" && r.item_id === "m13" && r.lang === "zh");
  assert.equal(m13.length, 14);
  for (const r of m13) assert.ok(typeof r.item_name === "string" && r.item_name.trim() && ok(r.item_name), r.row_id + ": the heading is drawn");
});

/* ---------------- fortune-deep.js on stand-in pages ---------------- */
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

test("T4 fortune-deep: LANGS_OF eighteen systems (relock2-relock4); EN / ZH dream readings draw their own language's rows; ja / fr nothing", async () => {
  assert.deepEqual(Object.keys(DP.LANGS_OF).sort(), TEN.concat(["bazi"]).sort()); // relock10 (lane O): + bazi
  for (const s of TEN) assert.deepEqual(DP.LANGS_OF[s], ["th", "en", "zh"], s);
  for (const lang of ["en", "zh"]) {
    for (const area of ["work", "love"]) {
      const f = deepFile(DP.fileOf(INDEX, "dream", lang, area)), id = Object.keys(f.items)[0];
      const p = page({ lang });
      await p.reading({ domain: "dream", topic: area, items: [{ id: "sym." + id, label: "", strength: 0.9 }] });
      const b = block(p.container);
      assert.equal(b.length, 1, lang + " " + area + ": drawn");
      assert.equal(p.paths()[0], "index.json");
      assert.ok(p.paths().slice(1).length >= 1 && p.paths().slice(1).every(x => x.startsWith("dream/" + lang + "/")), lang + ": own files only");
      assert.ok(b[0].textContent.includes(f.items[id].na.why.trim()), lang + " " + area + ": the row");
    }
    // relock2 (S56): pet / taksa hold EN / ZH rows now; relock3 (S57): lifegraph too; relock4 (S59): fengshui too, no system is
    // Thai-only any more: a language no system holds (ja / fr) draws and fetches nothing
    for (const [domain, id] of [["fengshui", Object.keys(deepFile(INDEX.files.fengshui.th.work).items)[0]]]) {
      const p = page({ lang: lang === "en" ? "ja" : "fr" });
      if (domain === "pet") await p.show({ domain, topic: "overall", items: [{ id, label: "", strength: 1 }] });
      else await p.reading({ domain, topic: "work", items: [{ id, label: "", strength: 1 }] });
      assert.equal(block(p.container).length, 0, domain + " " + lang); assert.equal(p.requests.length, 0, domain + " " + lang + ": no request");
    }
  }
  const th = page(), f = deepFile(INDEX.files.dream.th.work), id = Object.keys(f.items)[0];
  await th.reading({ domain: "dream", topic: "work", items: [{ id: "sym." + id, label: "", strength: 0.9 }] });
  assert.ok(th.paths().slice(1).every(x => x.startsWith("dream/th/")), "Thai dream unchanged");
});

test("T5 the dream EN / ZH rows: item_name; no ZH polite you / persona name; hooks; headings through the real filters", async () => {
  const rows = ROWS.filter(r => r.system === "dream" && r.lang !== "th");
  assert.equal(rows.length, 642);
  for (const r of rows) {
    assert.ok(typeof r.item_name === "string" && r.item_name.trim(), r.row_id + ": item_name");
    assert.equal(r.row_id, [r.system, r.item_id, r.area, r.orientation, r.lang].join("."));
    if (r.lang === "zh") for (const t of textsOf(r).concat(r.item_name)) assert.doesNotMatch(t, /\u60a8|\u80e1\u5927\u5e08/, r.row_id);
  }
  const zh = rows.filter(r => r.lang === "zh").flatMap(r => r.question_hooks);
  assert.equal(zh.filter(h => /我/.test(h)).length, zh.length, "ZH hooks first person");
  const en = rows.filter(r => r.lang === "en").flatMap(r => r.question_hooks);
  assert.equal(en.filter(h => /\b(you|your|you're|yourself|yours)\b/i.test(h)).length, 0, "EN hooks never say you");
  const F = (await D()).loadKB().filters, ok = t => !F.hardLimit(t) && F.isSafe(t), refused = {};
  for (const r of ROWS.filter(x => x.lang !== "th")) if (!ok(r.item_name)) { const k = r.system + "." + r.lang + "." + r.item_id; refused[k] = (refused[k] || 0) + 1; }
  assert.deepEqual(refused, { "astro.en.day.sun.3": 1, "dream.zh.ancestor": 1 }, "two headings refused (reported): drawn without a heading");
});

test("T6 shipping: fortune-deep.js?v=12 in the beta block; lensiq-config.js?v=45 on every page; no precache; nav / sw / compat-ui bytes", () => {
  const cfg = read("lensiq-config.js");
  assert.equal((cfg.match(/fortune-deep\.js\?v=\d+/g) || []).join(), "fortune-deep.js?v=12"); // relock1, relock2, relock3
  const at = cfg.indexOf("fortune-deep.js?v=12"), beta = cfg.lastIndexOf("beta", at);
  assert.ok(beta > 0 && beta < at, "inside the ?beta=1 block");
  assert.match(cfg, /LENSIQ_FORTUNE_DEEP/);
  let n = 0;
  for (const f of fs.readdirSync(ROOT).filter(x => x.endsWith(".html")).concat(["tools/cat-pages.mjs", "tools/promo-meta.mjs"])) {
    const t = read(f);
    assert.doesNotMatch(t, /lensiq-config\.js\?v=(?!45\b)\d+/, f);
    n += (t.match(/lensiq-config\.js\?v=45\b/g) || []).length;
  }
  assert.equal(n, 123);
  for (const f of ["nav.js", "sw.js"]) assert.doesNotMatch(read(f), /fortune-deep|deep\//, f + ": no precache");
  const sha = f => crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, f))).digest("hex");
  assert.deepEqual(Object.fromEntries(["nav.js", "sw.js", "compat-ui.js"].map(f => [f, sha(f)])), {
    "nav.js": "2cc756dbfd3d60d4d63833266a9fc64a869214710a0e48f9dabcfe195b1b1d5e", "sw.js": "595bdcf4e45d8ba894ebccbddbdc23b4374866356bef69400f8786da1efb61b6",
    "compat-ui.js": "a9718aac6309b4f7bb9fa4684b4cbfef15ab5b5643e5f50fe56a526f9e87cb5b" }, "nav.js / sw.js / compat-ui.js bytes as on main");
});
