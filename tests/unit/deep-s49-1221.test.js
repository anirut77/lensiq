// RE-LOCK relock93 (2026-12-31, lane S integ-train-seo2-1231, OWNER-APPROVED Tum 31 Dec, PARKED 246): value-only re-pin: nav.js sha256 a845a62e... -> 2cc756db... (22 blog pages added to nav.js VISIBILITY, owner-approved 31 Dec, PARKED 246 P1); no assertion changed.
//   ~/LENSIQ-field/evals/deep-s49-1221/relock93/REASON.txt
// RE-LOCK relock21 (2026-12-31, lane B integ-train-seo-1231, OWNER ORDER Tum 31 Dec: merge train; PARKED 237): value-only re-pin: page count of lensiq-config.js?v=45 101 -> 123 (22 blog pages added); no assertion removed, skipped or loosened.
//   ~/LENSIQ-field/evals/deep-s49-1221/relock21/REASON.txt
"use strict";
// tests/unit/deep-s49-1221.test.js — slot S49, owner entry 195 (approved 2026-12-21): Codex EN / ZH rows for astro, iching, compat and
// compatn (content/deep/lang/astro-* / iching-* / compat-* / compatn-*), on main 2a533c7c; the deep/ size cap 17 MiB -> 24 MiB (owner
// approved: lazy-loaded per system x language x area, never precached). Written and locked BEFORE the data and the code
// (~/LENSIQ-field/evals/deep-s49-1221/, evals-locks/deep-s49-1221.sha256). No row text in this file.
// The importer and every rule are unchanged (R01-R14, the EN / ZH R07 table, --strict). The import: main's input rebuilt (the committed
// rows + the rejected rows as last submitted; reproduces main byte for byte) + the 96 new lang files through tools/deep-layers.mjs --add:
//   node tools/deep-import.mjs --in X/in --strict --partial --out deep --rejects-tsv ux/deep-rejects-batch16.tsv
// fortune-deep.js: LANGS_OF + astro / iching / compat / compatn (EN / ZH under ?beta=1; LENSIQ_FORTUNE_DEEP stays OFF by default);
// pet and the other systems stay Thai only. compat-ui.js needs no change (its facts are language-free; fortune-deep takes the page
// language, and compat-ui redraws on lq-lang).
//   T1 counts per system x language (Thai unchanged), rejects per system x language and by rule, missing, the EN / ZH id set
//   T2 size within 24 MiB and the per-file caps; every Thai file byte-identical to main; per-system digests
//   T3 fortune-deep: LANGS_OF; EN / ZH astro / iching readings draw their own language's rows (only those files fetched);
//      EN / ZH compat / compatn pages draw their own language's rows; pet / taksa in EN / ZH draw and fetch nothing
//   T4 the new EN / ZH rows: item_name on every row; no ZH polite you or persona name; compatn EN / ZH relation-neutral;
//      headings through the real FortuneAI filters: only one refused (astro EN day.sun.3, reported)
//   T5 shipping: fortune-deep.js?v=7 in the beta block, lensiq-config.js?v=40 on every page; nav.js / sw.js name no deep file
// RE-LOCK relock1 (2026-12-22, slot S52 deep-s52-1222 on main 599d4729, OWNER APPROVED owner entry 196: Codex dream EN / ZH rows + fix9 (parked 167
//   items 1, 2, 4, 5, 6); ~/LENSIQ-field/evals/deep-s49-1221/relock1/): TEN = NINE + dream (EN / ZH, owner entry 196); T1 the counts of the S52
//   import: Thai compatn 142 -> 147 (fix9), tarot EN / ZH 1092 / 1092 and birthday ZH 56 (fix9), + dream EN / ZH 304 / 303, rows 9594 -> 10212,
//   rejected 96 -> 120 per system x language and by rule as imported, missing 114 -> 144, the EN / ZH id set 5046 -> 5659 with its digest; T2 Thai
//   compatn digest follows fix9 (the other 16 Thai unchanged), compatn / tarot / birthday all-language digests follow the import; T3 LANGS_OF names
//   TEN (dream EN / ZH drawing is checked in deep-s52-1222 T4); T5 fortune-deep.js?v=8, lensiq-config.js?v=41. T4 (the four systems of S49)
//   unchanged.
// RE-LOCK relock2 (2026-12-22, slot S54 deep-s54-1222 on main c7a87d05, OWNER APPROVED owner entry 198 (parked 172, 2026-12-22): feng shui deep
//   system 18, Thai only; caps: feng shui files 1.5 MB / 250 KiB gzip, others unchanged, total 32 MiB; ~/LENSIQ-field/evals/deep-s49-1221/relock2/):
//   T1 ALL + fengshui (Thai only, 1596 rows), rows 11808, rejected 138, per map + fengshui.th 18, by map + R08-unsafe 16, R08-hardlimit 3,
//   R09-medical 1, R07-deep 1 (all fengshui Thai), missing 171, EN / ZH id set unchanged; T2 per-file cap split (fengshui files 1.5 MB raw / 250 KiB
//   gzip, all other files 600 KiB / 150 KiB unchanged), total 24 -> 32 MiB, Thai digest map + fengshui MQs55KComSWsCFiC6R9uI5; T5
//   fortune-deep.js?v=9, lensiq-config.js?v=42.
// RE-LOCK relock3 (2026-12-22, slot S56 deep-s56-1222 on main dc0414d8, owner entry 199: EN / ZH deep rows for pet, taksa, lek7 and numbers (partial)
//   under ?beta=1, fourteen systems with EN / ZH; ~/LENSIQ-field/evals/deep-s49-1221/relock3/): T1 the systems holding EN / ZH: ten -> fourteen (TEN
//   + pet / taksa / lek7 / numbers), rows 13688, rejected 196, per map + the six new system x language keys, by map = the S56 map (+ R13-foreign /
//   R12-dup-near / R07-time / R09-certainty: existing rules), missing 799, EN / ZH id set 5659 -> 7539; T3 LANGS_OF fourteen; the Thai-only examples
//   that draw and fetch nothing in EN / ZH are lifegraph / fengshui (pet / taksa hold EN / ZH rows now: asserted in deep-s56-1222 T4); T5
//   fortune-deep.js?v=10, lensiq-config.js?v=43.
// RE-LOCK relock4 (2026-12-22, slot S57 deep-s57-1222 on main f17e1802, coordinator brief S57, Fable content PASS on lang-team/: team EN / ZH for
//   planner, luckycolor, lifegraph, numbers gaps + feng shui fix10 / new3 under ?beta=1; ~/LENSIQ-field/evals/deep-s49-1221/relock4/): T1 TEN +
//   planner, luckycolor, lifegraph (EN / ZH index entries), Thai fengshui 1596 -> 1623, rows 15107, rejected 178 (fengshui.th 18 gone; every other
//   per-system count unchanged), byRule = the S57 map, missing 274, EN / ZH id set 7539 -> 8931 with its new digest; T2 Thai fengshui digest (fix10 +
//   new3; every other Thai file unchanged); T3 LANGS_OF + the three, the Thai-only example is fengshui alone (lifegraph holds EN / ZH now), title:
//   fengshui nothing; T5 ?v=11 / ?v=44 (pins only). Nothing loosened.
// RE-LOCK relock5 (2026-12-23, slot S59 deep-s59-1223 on main 50bc02a3, coordinator brief S59, Fable content PASS on the feng shui EN / ZH team
//   files: feng shui (system 18) EN / ZH under ?beta=1, LANGS_OF all eighteen; ~/LENSIQ-field/evals/deep-s49-1221/relock5/): T1 TEN + fengshui (all
//   eighteen with EN / ZH), rows 15107 -> 18353 (rejects, missing unchanged), EN / ZH id set 8931 -> 12177 with its new digest; T3 LANGS_OF +
//   fengshui; no system is Thai-only any more, so the 'draws and fetches nothing' feng shui case uses ja / fr (same zero-block and zero-request
//   assertions; title says so); T5 ?v=12 / ?v=45 (pins only). Nothing loosened.
// RE-LOCK relock6 (2026-12-24, slot fix10 deep-fix10-1225, branch integ-deep-fix10-1225 on main 2e6cd963, owner entry 212;
//   ~/LENSIQ-field/evals/deep-s49-1221/relock6/):
//   the pinned counts, reject / gap lists, id sets and digests follow the import of the CTO-written fixes of the batch-21 rejects: rows 18353 ->
//   18502 (+ 149 EN / ZH; every row of main byte-identical, Thai unchanged), rejected 178 -> 26 (EN / ZH 157 -> 5), missing 274 -> 125. Exact
//   values stay exact values.
//   Nothing loosened.
// RE-LOCK relock7 (2026-12-26, lane C deep-bazi-th-1226, branch integ-deep-bazi-th-1226 on main 13ada87e, owner inbox 216;
//   ~/LENSIQ-field/evals/deep-s49-1221/relock7/):
//   the pinned system lists, counts, row totals, digests and importer sha follow the import of the 154 Thai BaZi rows (system 19, Thai only): rows 18502
//   -> 18656, rows bytes 32336759 -> 32669791 (deep/ files 32789188 bytes, cap 33554432 unchanged); every row of main byte-identical; the importer changed
//   only by the bazi entries (sha 8d547db1 -> bd217845). Exact values stay exact values; no regex, cap or rule changed; nothing loosened. The change
//   itself is locked in tests/unit/deep-bazi-th-1226.test.js. No row text.
// RE-LOCK relock9 (2026-12-26, lane K deep-bazi-enzh-1226, owner inbox 218; ~/LENSIQ-field/evals/deep-s49-1221/relock9/):
//   the pinned counts, row totals, byte totals, digests and system / language lists follow the import of the 308 English + Chinese BaZi rows (154 EN +
//   154 ZH, system bazi; rows 18656 -> 18964, rows bytes 32669791 -> 33014344, deep/ files 33137689 bytes under the 36 MiB cap); every row of main byte-identical;
//   the importer is unchanged (sha bd217845). Exact values stay exact values; no regex, cap or rule changed; nothing loosened.
//   T1 the index has th / en / zh for bazi too (154 + 154 rows; TEN stays the systems fortune-deep LANGS_OF names, bazi joins in the later lane H step), rows 18964, the EN /
//   ZH id set 12634 ids with its digest. The change itself is locked in tests/unit/deep-bazi-enzh-1226.test.js. No row text.
// RE-LOCK relock23 (2026-12-31, lane A integ-train-deep-1231, owner order Tum 31 Dec, PARKED 235; ~/LENSIQ-field/evals/deep-s49-1221/relock23/):
//   value only: the pinned deep digests / byte totals follow the 168 rows of deep-qa3-1229 (cumulative re-pin patch NEEDS-REPIN-deep-qa3-1229).
//   Exact values stay exact values; no assertion removed, skipped or loosened; no row text.
// RE-LOCK relock24 (2026-12-31, lane A integ-train-deep-b1-1231, owner order Tum 31 Dec; ~/LENSIQ-field/evals/deep-s49-1221/relock24/):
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
const ALL = ["tarot", "birthday", "zodiac", "palm", "face", "astro", "compat", "iching", "pet", "taksa", "lek7", "dream", "luckycolor", "lifegraph",
  "planner", "numbers", "compatn", "fengshui", "bazi"]; // relock7 (lane C), relock2 (S54, owner entry 198)
const NINE = ["tarot", "birthday", "zodiac", "palm", "face", "astro", "compat", "iching", "compatn"];
const FOUR = ["astro", "iching", "compat", "compatn"];
const TEN = NINE.concat(["dream", "pet", "taksa", "lek7", "numbers", "planner", "luckycolor", "lifegraph", "fengshui"]); // relock1, relock3, relock4, relock5 (S59)
const json = rel => JSON.parse(fs.readFileSync(path.join(DEEP, rel), "utf8"));
const INDEX = json("index.json"), MAN = json("manifest.json");
const deepFile = rel => json(rel.replace(/\?.*$/, ""));
const ROWS = [];
for (const [system, L] of Object.entries(INDEX.files)) for (const [lang, A] of Object.entries(L)) for (const [area, f] of Object.entries(A)) {
  for (const [id, o] of Object.entries(deepFile(f).items)) for (const [ori, r] of Object.entries(o)) ROWS.push({ system, item_id: id, area, orientation: ori, lang, ...r });
}
const textsOf = r => [r.why, ...r.deep_points, r.time_hint, ...r.actions, ...r.question_hooks];

test("T1 counts per system x language; rejects per system x language and by rule; missing; the EN / ZH id set", () => {
  assert.deepEqual(Object.keys(INDEX.files), ALL);
  for (const s of ALL) assert.deepEqual(Object.keys(INDEX.files[s]), TEN.concat(["bazi"]).includes(s) ? ["th", "en", "zh"] : ["th"], s); // relock1; relock9: + bazi (data only; TEN = LANGS_OF)
  const c = (s, l) => ROWS.filter(r => r.system === s && r.lang === l).length;
  assert.deepEqual(ALL.map(s => c(s, "th")), [1092, 56, 84, 267, 348, 207, 147, 210, 153, 384, 63, 324, 99, 96, 252, 624, 147, 1623, 154], "Thai: relock1 compatn + 5 (fix9); relock4 fengshui");
  assert.deepEqual(NINE.map(s => [c(s, "en"), c(s, "zh")]), [[1092, 1092], [56, 56], [84, 84], [267, 267], [348, 348], [207, 207], [147, 147], [210, 210],
    [147, 147]]);
  assert.deepEqual([c("dream", "en"), c("dream", "zh")], [321, 321]); // relock1
  assert.deepEqual([c("bazi", "en"), c("bazi", "zh")], [154, 154]); // relock9
  assert.equal(ROWS.length, 18964); assert.equal(MAN.totals.rows, 18964); // relock1, relock2; relock3 (S56); relock4 (S57); relock5 (S59); relock9
  const rej = MAN.import.rejected, per = {}, by = {};
  assert.equal(rej.length, 26); // relock1, relock2; relock3 (S56); relock4 (S57)
  for (const x of rej) {
    const m = /\.(en|zh)$/.exec(x.row_id), k = x.row_id.split(".")[0] + "." + (m ? m[1] : "th");
    per[k] = (per[k] || 0) + 1;
    for (const r of x.rules) by[r] = (by[r] || 0) + 1;
  }
  assert.deepEqual(per, { "pet.en": 1, "taksa.en": 2, "numbers.en": 1, "numbers.zh": 1, "compatn.th": 21 }); // relock1, relock2, relock3; relock4: fengshui.th gone (fix10)
  assert.deepEqual(by, { "R09-finance": 4, "R09-purchase": 1, "R02-item": 15, "R12-dup-exact": 20, "R02-ambiguous": 6, "R08-unsafe": 1 }); // relock1, relock2
  const have = new Set(ROWS.map(r => r.row_id));
  for (const x of rej) assert.ok(!have.has(x.row_id), "rejected and absent: " + x.row_id);
  assert.equal(MAN.import.missing.length, 125); // relock1, relock2; relock3 (S56); relock4 (S57)
  const ids = ROWS.filter(r => r.lang !== "th").map(r => r.row_id).sort();
  assert.equal(ids.length, 12634); // relock1, relock3, relock4, relock5; relock9: + 308 bazi
  assert.equal(crypto.createHash("sha256").update(ids.join("\n")).digest("base64url").slice(0, 22), "uD_GHzqFfmHgn_obck3w_Z"); // relock1, relock3, relock4, relock5; relock9
});

test("T2 size within 24 MiB (owner entry 195) and the per-file caps; Thai files as on main; per-system digests", () => {
  let total = 0;
  for (const p of fs.readdirSync(DEEP, { recursive: true })) {
    const f = path.join(DEEP, p);
    if (!fs.statSync(f).isFile()) continue;
    const b = fs.readFileSync(f);
    total += b.length;
    const fs2 = String(p).startsWith("fengshui" + path.sep); // relock2: feng shui files only 1.5 MB raw / 250 KiB gzip (owner entry 198)
    if (String(p).includes(path.sep)) assert.ok(b.length <= (fs2 ? 1500 * 1000 : 600 * 1024) && zlib.gzipSync(b, { level: 9 }).length <= (fs2 ? 250 : 150) * 1024, p);
  }
  assert.ok(total <= 36 * 1024 * 1024, "deep/ total " + total); // relock2 (owner entry 198): 32 MiB
  assert.ok(total > 17 * 1024 * 1024, "the reason for the raise: over the old cap");
  const digest = (s, langs) => {
    const L = INDEX.files[s], h = crypto.createHash("sha256");
    for (const l of Object.keys(L).sort()) if (!langs || langs.includes(l)) for (const a of Object.keys(L[l]).sort()) {
      const p = L[l][a].replace(/\?.*$/, "");
      h.update(p + "\0");
      h.update(fs.readFileSync(path.join(DEEP, p)));
    }
    return h.digest("base64url").slice(0, 22);
  };
  assert.deepEqual(Object.fromEntries(ALL.map(s => [s, digest(s, ["th"])])), { tarot: "Ym_mlCRi8xAUrwa2oupox2", birthday: "VGcjafnwsUJQ1_GVd1uHLG",
    zodiac: "TTdF7TS1VopljOwjHe3COS", palm: "TntvjzMg6OrVPFozCubc3K", face: "guqP6KcS6sLlcB2nXxUHBo", astro: "72hBwLB-RMHWY5hzNYbZUO",
    compat: "ePiMHqMWiMtpJEJtPiPuSW", iching: "-RezjiYycqKvHh2KE6FAn2", pet: "lcL-s5PXc8ylVE6RRkupgv", taksa: "UGv3Oi-W8D0Kb_HYs0M2G1",
    lek7: "NoBeAW51wshPb6fIhmOY8A", dream: "VqupwT-f-5BNxiCv6RcFP4", luckycolor: "sXYM2dWeaZcBMZtZ3yVvsO", lifegraph: "yUeWrcXAOip3JdQYem79KW",
    planner: "Y0M3xILL4s2y-cxK_hyabn", numbers: "HFFugo9pWe_PthHw3-0dAk", compatn: "MX0DfF-lVDm45U0YT_2syP",
    fengshui: "YJX_xCjfb2mNgcIfIVSZD4", bazi: "81oDhNkezTGua_T3LQJkDV" }, "relock7 (lane C): + bazi; Thai files as on main 2a533c7c; relock1: compatn (fix9); relock2: + fengshui");
  assert.deepEqual(Object.fromEntries(FOUR.map(s => [s, digest(s)])), { astro: "WMf1N-LUAPWXG871UprSOc", iching: "qW2AQ4-hboSSD1bN3MyNgO",
    compat: "jYIdt7rQu582yklvko-CRL", compatn: "NEHxP5y9_6uGEXEfFLzdsB" }); // relock1
  for (const s of ["tarot", "birthday", "zodiac", "palm", "face"]) {
    assert.equal(digest(s), { tarot: "yEJjS4e0iYi7WVsksm5Yga", birthday: "1E1qwXgWY8_vadOUjxSAmO", zodiac: "20TjmJKmfdUIqBdhx0TaSA",
      palm: "OFWgvzjdAGvX0z-AWPwpTr", face: "pn0B27juDbrmOhLIi6yzOx" }[s], s + ": as on main");
  }
});

/* ---------------- compat-ui.js deep() and fortune-deep.js on stand-in pages (as tests/unit/deep-s47-1221.test.js) ---------------- */
const yes = () => true;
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

test("T3 fortune-deep: EN / ZH for the nine systems; astro / iching readings and compat / compatn pages draw their own language; ja / fr nothing", async () => {
  assert.deepEqual(Object.keys(DP.LANGS_OF).sort(), TEN.concat(["bazi"]).sort()); // relock1; relock10 (lane O): + bazi
  for (const s of TEN) assert.deepEqual(DP.LANGS_OF[s], ["th", "en", "zh"], s);
  for (const lang of ["en", "zh"]) {
    for (const s of ["astro", "iching"]) {
      const f = deepFile(DP.fileOf(INDEX, s, lang, "work")), id = Object.keys(f.items)[0];
      const p = page({ lang });
      await p.reading({ domain: s, topic: "work", items: [{ id, label: "", strength: 0.9 }] });
      const b = block(p.container);
      assert.equal(b.length, 1, s + " " + lang + ": drawn");
      assert.equal(p.paths()[0], "index.json");
      assert.ok(p.paths().slice(1).length >= 1 && p.paths().slice(1).every(x => x.startsWith(s + "/" + lang + "/")), s + " " + lang + ": own files only");
      assert.ok(b[0].textContent.includes(f.items[id].na.why.trim()), s + " " + lang + ": the row");
    }
    for (const [rel, sys, area] of [["couple", "compat", "love"], ["family", "compatn", "family"], ["friends", "compatn", "overview"], ["business", "compatn", "work"]]) {
      const facts = compatDeep().run(pairRes(rel)), p = page({ lang });
      await p.show(facts);
      const b = block(p.container);
      assert.equal(b.length, 1, rel + " " + lang); assert.equal(b[0].getAttribute("data-system"), sys, rel + " " + lang);
      assert.deepEqual(p.paths(), ["index.json", sys + "/" + lang + "/" + area + ".json"], rel + " " + lang);
      const want = DP.rowsFor(deepFile(DP.fileOf(INDEX, sys, lang, area)), DP.keysOf(facts).keys, yes, true);
      assert.ok(want.length >= 1 && b[0].textContent.includes(deepFile(DP.fileOf(INDEX, sys, lang, area)).items[want[0].item].na.why.trim()), rel + " " + lang);
    }
    // relock3 (S56): pet / taksa hold EN / ZH rows now; relock4 (S57): lifegraph too; relock5 (S59): fengshui too, no system is
    // Thai-only any more: a language no system holds (ja / fr) draws and fetches nothing
    for (const [domain, id] of [["fengshui", Object.keys(deepFile(INDEX.files.fengshui.th.work).items)[0]]]) {
      const p = page({ lang: lang === "en" ? "ja" : "fr" });
      if (domain === "pet") await p.show({ domain, topic: "overall", items: [{ id, label: "", strength: 1 }] });
      else await p.reading({ domain, topic: "work", items: [{ id, label: "", strength: 1 }] });
      assert.equal(block(p.container).length, 0, domain + " " + lang); assert.equal(p.requests.length, 0, domain + " " + lang + ": no request");
    }
  }
  const th = page();
  await th.show(compatDeep().run(pairRes("friends")));
  assert.deepEqual(th.paths(), ["index.json", "compatn/th/overview.json"], "Thai unchanged");
});

test("T4 the new EN / ZH rows: item_name; no ZH polite you / persona name; compatn relation-neutral; headings through the real filters", async () => {
  const rows = ROWS.filter(r => FOUR.includes(r.system) && r.lang !== "th");
  assert.equal(rows.length, 1422);
  for (const r of rows) {
    assert.ok(typeof r.item_name === "string" && r.item_name.trim(), r.row_id + ": item_name");
    assert.equal(r.row_id, [r.system, r.item_id, r.area, r.orientation, r.lang].join("."));
    if (r.lang === "zh") for (const t of textsOf(r).concat(r.item_name)) { assert.doesNotMatch(t, /\u60a8|\u80e1\u5927\u5e08/, r.row_id); }
  }
  const EN = /\b(lover|lovers|romance|romantic|boyfriend|girlfriend|husband|wife|spouse|marriage|married|dating|soulmate|sweetheart)\b/i;
  const ZH = /恋人|爱人|男友|女友|男朋友|女朋友|丈夫|妻子|老公|老婆|婚姻|结婚|约会|浪漫|情侣|伴侣/;
  for (const r of rows.filter(x => x.system === "compatn")) for (const t of textsOf(r).concat(r.item_name)) assert.doesNotMatch(t, r.lang === "en" ? EN : ZH, r.row_id);
  const F = (await D()).loadKB().filters, ok = t => !F.hardLimit(t) && F.isSafe(t), refused = {};
  for (const r of rows) if (!ok(r.item_name)) { const k = r.system + "." + r.lang + "." + r.item_id; refused[k] = (refused[k] || 0) + 1; }
  assert.deepEqual(refused, { "astro.en.day.sun.3": 1 }, "one heading refused (reported): the row draws without a heading");
  const hooks = rows.filter(r => r.lang === "zh").flatMap(r => r.question_hooks);
  assert.equal(hooks.filter(h => /我/.test(h)).length, hooks.length, "ZH hooks first person");
});

test("T5 shipping: fortune-deep.js?v=12 in the beta block; lensiq-config.js?v=45 on every page; no precache", () => {
  const cfg = read("lensiq-config.js");
  assert.equal((cfg.match(/fortune-deep\.js\?v=\d+/g) || []).join(), "fortune-deep.js?v=12"); // relock3, relock4 // relock2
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
    "compat-ui.js": "a9718aac6309b4f7bb9fa4684b4cbfef15ab5b5643e5f50fe56a526f9e87cb5b" }, "nav.js / sw.js / compat-ui.js bytes as on main 2a533c7c");
});
