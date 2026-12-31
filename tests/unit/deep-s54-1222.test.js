// RE-LOCK relock93 (2026-12-31, lane S integ-train-seo2-1231, OWNER-APPROVED Tum 31 Dec, PARKED 246): value-only re-pin: nav.js sha256 a845a62e... -> 2cc756db... (22 blog pages added to nav.js VISIBILITY, owner-approved 31 Dec, PARKED 246 P1); no assertion changed.
//   ~/LENSIQ-field/evals/deep-s54-1222/relock93/REASON.txt
// RE-LOCK relock22 (2026-12-31, lane B integ-train-seo-1231, OWNER ORDER Tum 31 Dec: merge train; PARKED 237): value-only re-pin: page count of lensiq-config.js?v=45 101 -> 123 (22 blog pages added); no assertion removed, skipped or loosened.
//   ~/LENSIQ-field/evals/deep-s54-1222/relock22/REASON.txt
"use strict";
// tests/unit/deep-s54-1222.test.js — slot S54, owner entry 198 (APPROVED parked 172, 2026-12-22): feng shui as deep system 18, Thai only
// (content/deep/fengshui-all.jsonl), on main c7a87d05. Written and locked BEFORE the data and the code (~/LENSIQ-field/evals/deep-s54-1222/,
// evals-locks/deep-s54-1222.sha256). No row text in this file.
// Owner entry 198: (1) the photo.0 .. photo.9 rows are left out before the import (numbered by upload order, not by content): not
// imported, not counted as rejects, not ids of the importer; (2) per-file cap for the feng shui files only 1.5 MB raw / 250 KiB gzip,
// every other system keeps 600 KiB / 150 KiB; deep/ total cap 24 -> 32 MiB (lazy-loaded, never precached). The importer's rules are
// unchanged (R01-R14, the EN / ZH R07 table, --strict); its fengshui id list comes from fengshui-kb.js the way FSCore.buildFacts
// names the items. The import: main's input rebuilt (reproduces main byte for byte) + fengshui.th.jsonl through deep-layers --add:
//   node tools/deep-import.mjs --in X/in --strict --partial --out deep --rejects-tsv ux/deep-rejects-batch18.tsv
// lek7 EN / ZH (owner entry 195 slot) is NOT in this import: the lang files were partial (EN 45 / 63 keys, ZH 30 / 63).
//   T1 18 systems; counts per system x language; rejects per system x language x rule; missing; the EN / ZH id set unchanged
//   T2 caps: deep/ within 32 MiB; feng shui files within 1.5 MB / 250 KiB gzip, every other file within 600 KiB / 150 KiB;
//      the other 17 systems byte-identical to main; the feng shui digest
//   T3 the importer: SYSTEMS / COVER end with fengshui; its 541 ids from fengshui-kb.js; no photo id anywhere
//   T4 fortune-deep: fengshui in SYSTEM_OF / FILE_RE, not in LANGS_OF (Thai only); a Thai feng shui reading draws its own rows; EN / ZH
//      readings and the switch off draw and fetch nothing
//   T5 shipping: fortune-deep.js?v=9 in the beta block, fengshui.html in its page list; lensiq-config.js?v=42 on every page; no
//      precache; nav.js / sw.js / compat-ui.js / fengshui.js bytes as on main
// RE-LOCK relock1 (2026-12-22, slot S56 deep-s56-1222 on main dc0414d8, owner entry 199: EN / ZH deep rows for pet, taksa, lek7 and numbers (partial)
//   under ?beta=1, fourteen systems with EN / ZH; ~/LENSIQ-field/evals/deep-s54-1222/relock1/): T1 the systems holding EN / ZH: ten -> fourteen (+
//   pet / taksa / lek7 / numbers) with their counts, rows 13688, rejected 196, the system x language x rule map + pet / taksa / numbers EN / ZH
//   entries (R13-foreign / R12-dup-near / R07-time / R09-certainty: existing rules), missing 799, EN / ZH id set 5659 -> 7539; T2 all-language
//   digests of pet / taksa / lek7 / numbers follow the import (Thai unchanged, pinned in deep-s56-1222 T2); T4 LANGS_OF fourteen, fengshui still Thai
//   only; T5 fortune-deep.js?v=10, lensiq-config.js?v=43. Feng shui assertions unchanged.
// RE-LOCK relock2 (2026-12-22, slot S57 deep-s57-1222 on main f17e1802, coordinator brief S57, Fable content PASS on lang-team/: team EN / ZH for
//   planner, luckycolor, lifegraph, numbers gaps + feng shui fix10 / new3 under ?beta=1; ~/LENSIQ-field/evals/deep-s54-1222/relock2/): T1 TEN +
//   planner, luckycolor, lifegraph, Thai fengshui 1596 -> 1623, numbers EN / ZH 368 -> 617, + 252 / 252, 99 / 99, 96 / 96, rows 15107, rejected 178
//   (fengshui.th gone: fix10 replaced all 18, so the fengshui reject count 18 -> 0), missing 274 (fengshui 27 -> 0: new3), EN / ZH id set 7539 ->
//   8931 with its new digest; T2 all-language digests of fengshui, numbers, planner, luckycolor, lifegraph follow the S57 import (others unchanged),
//   total floor unchanged; T3 fengshui ids 538 -> 541 (all of them; still no photo id); T4 LANGS_OF seventeen (fengshui still Thai only); T5 ?v=11 /
//   ?v=44 (pins only). Nothing loosened.
// RE-LOCK relock3 (2026-12-23, slot S59 deep-s59-1223 on main 50bc02a3, coordinator brief S59, Fable content PASS on the feng shui EN / ZH team
//   files: feng shui (system 18) EN / ZH under ?beta=1, LANGS_OF all eighteen; ~/LENSIQ-field/evals/deep-s54-1222/relock3/): T1 TEN + fengshui (1623
//   / 1623 EN / ZH), rows 15107 -> 18353 (rejects, missing unchanged), EN / ZH id set 8931 -> 12177 with its new digest; T2 feng shui files 7 -> 21
//   (th / en / zh x 7 areas, each still within 1.5 MB / 250 KiB), the all-language feng shui digest follows S59; T3 the per-row 'lang is th' check
//   becomes 'th / en / zh', with every language now asserted to hold 1623 rows on all 541 ids (stronger per-language check; listed for Fable); T4
//   LANGS_OF all eighteen; EN / ZH feng shui readings now draw their own language's row (was: nothing), ja / fr draw and fetch nothing; T5 ?v=12 /
//   ?v=45 (pins only).
// RE-LOCK relock4 (2026-12-24, S66 polish, PARKED-FOR-OWNER 177; ~/LENSIQ-field/evals/deep-s54-1222/relock4/): comments and the T5 title
//   only: the relock tags now also name relock3 where S59 changed the value (T2 feng shui digest, T5 ?v=12). No assertion, value or pin
//   changed.
// RE-LOCK relock5 (2026-12-24, S66 polish, PARKED 177; ~/LENSIQ-field/evals/deep-s54-1222/relock5/): T2 the all-language feng shui digest
//   follows two one-row content nits in the feng shui EN / ZH files (pin re-pinned to the new exact value; nothing else changed).
// RE-LOCK relock6 (2026-12-24, slot fix10 deep-fix10-1225, branch integ-deep-fix10-1225 on main 2e6cd963, owner entry 212;
//   ~/LENSIQ-field/evals/deep-s54-1222/relock6/):
//   the pinned counts, reject / gap lists, id sets and digests follow the import of the CTO-written fixes of the batch-21 rejects: rows 18353 ->
//   18502 (+ 149 EN / ZH; every row of main byte-identical, Thai unchanged), rejected 178 -> 26 (EN / ZH 157 -> 5), missing 274 -> 125. Exact
//   values stay exact values.
//   Nothing loosened.
// RE-LOCK relock7 (2026-12-26, lane C deep-bazi-th-1226, branch integ-deep-bazi-th-1226 on main 13ada87e, owner inbox 216;
//   ~/LENSIQ-field/evals/deep-s54-1222/relock7/):
//   the pinned system lists, counts, row totals, digests and importer sha follow the import of the 154 Thai BaZi rows (system 19, Thai only): rows 18502
//   -> 18656, rows bytes 32336759 -> 32669791 (deep/ files 32789188 bytes, cap 33554432 unchanged); every row of main byte-identical; the importer changed
//   only by the bazi entries (sha 8d547db1 -> bd217845). Exact values stay exact values; no regex, cap or rule changed; nothing loosened. The change
//   itself is locked in tests/unit/deep-bazi-th-1226.test.js. No row text.
// RE-LOCK relock9 (2026-12-26, lane K deep-bazi-enzh-1226, owner inbox 218; ~/LENSIQ-field/evals/deep-s54-1222/relock9/):
//   the pinned counts, row totals, byte totals, digests and system / language lists follow the import of the 308 English + Chinese BaZi rows (154 EN +
//   154 ZH, system bazi; rows 18656 -> 18964, rows bytes 32669791 -> 33014344, deep/ files 33137689 bytes under the 36 MiB cap); every row of main byte-identical;
//   the importer is unchanged (sha bd217845). Exact values stay exact values; no regex, cap or rule changed; nothing loosened.
//   T1 the index has th / en / zh for bazi too (data only; TEN stays the LANGS_OF systems), bazi has 154 + 154 rows, rows 18964, the EN / ZH id set 12634 ids with its digest;
//   T2 the bazi digest covers all languages. The change itself is locked in tests/unit/deep-bazi-enzh-1226.test.js. No row text.
// RE-LOCK relock11 (2026-12-27, lane S deep-bazi-enzh-fix1-1227; ~/LENSIQ-field/evals/deep-s54-1222/relock11/):
//   the per-system digest of bazi (OxST.. -> wxgT..) follows the 12 owner-QA'd BaZi EN / ZH rows.
//   Exact values stay exact values; the importer is unchanged; every other row of deep/ byte-identical; nothing loosened. The change itself is locked
//   in tests/unit/deep-bazi-enzh-fix1-1227.test.js. No row text.
// RE-LOCK relock24 (2026-12-31, lane A integ-train-deep-1231, owner order Tum 31 Dec, PARKED 235; ~/LENSIQ-field/evals/deep-s54-1222/relock24/):
//   value only: the pinned deep digests / byte totals follow the 168 rows of deep-qa3-1229 (cumulative re-pin patch NEEDS-REPIN-deep-qa3-1229).
//   Exact values stay exact values; no assertion removed, skipped or loosened; no row text.
// RE-LOCK relock25 (2026-12-31, lane A integ-train-deep-b1-1231, owner order Tum 31 Dec; ~/LENSIQ-field/evals/deep-s54-1222/relock25/):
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
  "planner", "numbers", "compatn", "fengshui", "bazi"]; // lane C: bazi (Thai only)
const TEN = ["tarot", "birthday", "zodiac", "palm", "face", "astro", "compat", "iching", "dream", "compatn", "pet", "taksa", "lek7", "numbers",
  "planner", "luckycolor", "lifegraph", "fengshui"]; // relock1, relock2 (S57), relock3 (S59)
const json = rel => JSON.parse(fs.readFileSync(path.join(DEEP, rel), "utf8"));
const INDEX = json("index.json"), MAN = json("manifest.json");
const deepFile = rel => json(rel.replace(/\?.*$/, ""));
const ROWS = [];
for (const [system, L] of Object.entries(INDEX.files)) for (const [lang, A] of Object.entries(L)) for (const [area, f] of Object.entries(A)) {
  for (const [id, o] of Object.entries(deepFile(f).items)) for (const [ori, r] of Object.entries(o)) ROWS.push({ system, item_id: id, area, orientation: ori, lang, ...r });
}
const digest = s => {
  const L = INDEX.files[s], h = crypto.createHash("sha256");
  for (const l of Object.keys(L).sort()) for (const a of Object.keys(L[l]).sort()) {
    const p = L[l][a].replace(/\?.*$/, "");
    h.update(p + "\0");
    h.update(fs.readFileSync(path.join(DEEP, p)));
  }
  return h.digest("base64url").slice(0, 22);
};

test("T1 18 systems; counts per system x language; rejects per system x language x rule; missing; the EN / ZH id set", () => {
  assert.deepEqual(Object.keys(INDEX.files), ALL);
  for (const s of ALL) assert.deepEqual(Object.keys(INDEX.files[s]), TEN.concat(["bazi"]).includes(s) ? ["th", "en", "zh"] : ["th"], s); // relock9: + bazi (data only)
  const c = (s, l) => ROWS.filter(r => r.system === s && r.lang === l).length;
  assert.deepEqual(ALL.map(s => c(s, "th")), [1092, 56, 84, 267, 348, 207, 147, 210, 153, 384, 63, 324, 99, 96, 252, 624, 147, 1623, 154]); // relock2: fix10 / new3
  assert.deepEqual(TEN.map(s => [c(s, "en"), c(s, "zh")]), [[1092, 1092], [56, 56], [84, 84], [267, 267], [348, 348], [207, 207], [147, 147],
    [210, 210], [321, 321], [147, 147], [146, 147], [381, 384], [63, 63], [621, 623], [252, 252], [99, 99], [96, 96],
    [1623, 1623]]); // relock1, relock2, relock3
  assert.deepEqual([c("bazi", "en"), c("bazi", "zh")], [154, 154]); // relock9
  assert.equal(ROWS.length, 18964); assert.equal(MAN.totals.rows, 18964); // relock1 (S56); relock2 (S57); relock3 (S59); relock9
  const rej = MAN.import.rejected, by = {};
  assert.equal(rej.length, 26); // relock1 (S56); relock2 (S57)
  for (const x of rej) {
    const m = /\.(en|zh)$/.exec(x.row_id), k = x.row_id.split(".")[0] + "." + (m ? m[1] : "th");
    by[k] = by[k] || {};
    for (const r of x.rules) by[k][r] = (by[k][r] || 0) + 1;
  }
  assert.deepEqual(by, { "pet.en": { "R09-finance": 1 }, "taksa.en": { "R09-finance": 2 }, "numbers.en": { "R09-finance": 1 },
    "numbers.zh": { "R09-purchase": 1 }, "compatn.th": { "R02-item": 15, "R12-dup-exact": 20, "R02-ambiguous": 6, "R08-unsafe": 1 } }); // relock1; relock2: fengshui.th gone (fix10)
  const fsr = rej.filter(x => x.row_id.startsWith("fengshui."));
  assert.equal(fsr.length, 0); // relock2 (S57): fix10 replaced all 18
  const have = new Set(ROWS.map(r => r.row_id));
  for (const x of rej) assert.ok(!have.has(x.row_id), "rejected and absent: " + x.row_id);
  assert.equal(MAN.import.missing.length, 125); // relock1 (S56); relock2 (S57)
  assert.equal(MAN.import.missing.filter(x => String(x).startsWith("fengshui.")).length, 0); // relock2 (S57): new3
  const ids = ROWS.filter(r => r.lang !== "th").map(r => r.row_id).sort();
  assert.equal(ids.length, 12634); // relock1, relock2, relock3; relock9: + 308 bazi
  assert.equal(crypto.createHash("sha256").update(ids.join("\n")).digest("base64url").slice(0, 22), "uD_GHzqFfmHgn_obck3w_Z", "relock1: + the four new EN / ZH sets; relock2, relock3: team; relock9");
});

test("T2 caps: deep/ within 36 MiB; feng shui files 1.5 MB / 250 KiB gzip, every other file 600 KiB / 150 KiB; digests", () => {
  let total = 0, fsFiles = 0;
  for (const p of fs.readdirSync(DEEP, { recursive: true })) {
    const f = path.join(DEEP, p);
    if (!fs.statSync(f).isFile()) continue;
    const b = fs.readFileSync(f);
    total += b.length;
    if (!String(p).includes(path.sep)) continue;
    const gz = zlib.gzipSync(b, { level: 9 }).length;
    if (String(p).split(path.sep)[0] === "fengshui") { fsFiles++; assert.ok(b.length <= 1500 * 1000 && gz <= 250 * 1024, p); }
    else assert.ok(b.length <= 600 * 1024 && gz <= 150 * 1024, p);
  }
  assert.equal(fsFiles, 21); // relock3 (S59): 7 areas x th / en / zh
  assert.ok(total <= 36 * 1024 * 1024, "deep/ total " + total);
  assert.ok(total > 22 * 1024 * 1024, "the feng shui rows are in");
  const big = deepFile(INDEX.files.fengshui.th.overview);
  assert.ok(Object.keys(big.items).length > 500, "the overview file holds every feng shui item");
  assert.deepEqual(Object.fromEntries(ALL.map(s => [s, digest(s)])), { tarot: "yEJjS4e0iYi7WVsksm5Yga", birthday: "1E1qwXgWY8_vadOUjxSAmO",
    zodiac: "20TjmJKmfdUIqBdhx0TaSA", palm: "OFWgvzjdAGvX0z-AWPwpTr", face: "pn0B27juDbrmOhLIi6yzOx", astro: "WMf1N-LUAPWXG871UprSOc",
    compat: "jYIdt7rQu582yklvko-CRL", iching: "qW2AQ4-hboSSD1bN3MyNgO", pet: "X3yWgtzVlAq_8jgMLvnRHb", taksa: "DOf56nAKXFJWLkPPgzad3L",
    lek7: "tDHHlWcwVGz24jiIX1LvYl", dream: "pwuxaskZIDYHf1AZdSKdCA", luckycolor: "Jxgqv4nYZHqCY-8RdFOoyS", lifegraph: "puquNCuRTEDFZZG77S2TwA",
    // relock7 (lane C): + bazi; relock2; relock3; relock5 (S66b); relock9: the bazi digest covers its EN / ZH files
    planner: "gDkVFsmzWeyoj3kN8lrzpx", numbers: "jHUZa2xJXTn7GsAaMRbCzO", compatn: "NEHxP5y9_6uGEXEfFLzdsB", fengshui: "AymgiBjYwvwk9xeozsFlMe", bazi: "NukECtlXrlPGPOddknPMtC" },
  "the 17 others as on main c7a87d05");
});

test("T3 importer: SYSTEMS / COVER end with fengshui; 541 ids from fengshui-kb.js; no photo id anywhere", async () => {
  const d = await D(), kb = d.loadKB();
  assert.deepEqual(Object.keys(d.SYSTEMS), ALL); assert.deepEqual(Object.keys(d.COVER), ALL);
  assert.deepEqual(d.SYSTEMS.fengshui, { orient: ["na"], noDates: false });
  assert.deepEqual(d.COVER.fengshui, { required: ["overview"], count: 3 });
  const K = kb.fengshui, FK = require(path.join(ROOT, "fengshui-kb.js"));
  assert.equal(K.ids.length, 541); assert.deepEqual([...K.ambiguous], []);
  const n = p => K.ids.filter(i => i.startsWith(p)).length;
  assert.deepEqual([n("year.center."), n("month.center."), n("kua."), n("dir."), n("rec."), n("room.")], [9, 9, 8, 5, 24, 486]);
  assert.equal(n("room."), FK.roomOrder.length * Object.keys(FK.dirs).length * Object.keys(FK.flying).length);
  assert.equal(K.ids.filter(i => /^photo\./.test(i)).length, 0, "photo ids are not importer ids (owner entry 198)");
  const fsRows = ROWS.filter(r => r.system === "fengshui");
  for (const r of fsRows) { // relock3 (S59): + the EN / ZH rows; each language holds all 541 ids (below)
    assert.ok(K.index.has(r.item_id), r.row_id); assert.ok(["th", "en", "zh"].includes(r.lang), r.row_id); assert.equal(r.status, "draft");
    assert.ok(typeof r.item_th === "string" && r.item_th.trim(), r.row_id);
  }
  assert.equal(new Set(fsRows.map(r => r.item_id)).size, 541, "all 541 ids (relock2: new3)");
  for (const l of ["th", "en", "zh"]) { // relock3 (S59): 541 ids x 3 areas in every language
    const L = fsRows.filter(r => r.lang === l);
    assert.equal(L.length, 1623, l); assert.equal(new Set(L.map(r => r.item_id)).size, 541, l);
  }
  const any = s => /(^|\.)photo\./.test(String(s));
  assert.ok(!ROWS.some(r => any(r.row_id)) && !MAN.import.rejected.some(x => any(x.row_id)) && !MAN.import.missing.some(any), "no photo row");
});

/* ---------------- fortune-deep.js on stand-in pages (as tests/unit/deep-s52-1222.test.js) ---------------- */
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
function page({ lang = "th", on = true } = {}) {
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
    fetch, FortuneAI: FA, LENSIQ_FORTUNE_DEEP: on, LENSIQ_BETA: true, addEventListener() {} };
  vm.runInNewContext(read("fortune-deep.js"), { window: win, URL, Promise, WeakMap, setInterval, clearInterval, setTimeout, clearTimeout, console });
  const container = doc.body.appendChild(doc.createElement("div"));
  const show = async f => { win.LQDeep.show(container, f); await flush(); };
  const reading = async f => { const res = await FA.interpret(f); for (const h of hooks) h.decorate(container, res, res, {}); await flush(); };
  const paths = () => requests.map(r => new URL(r).pathname.replace(/^\/lq\/deep\//, ""));
  return { container, show, reading, requests, paths };
}
const block = c => c.querySelectorAll(".lq-deep");

test("T4 fortune-deep: fengshui in SYSTEM_OF / FILE_RE; Thai / EN / ZH readings draw their own rows (relock3); ja / fr and switch off nothing", async () => {
  assert.equal(DP.SYSTEM_OF.fengshui, "fengshui");
  for (const a of Object.keys(INDEX.files.fengshui.th)) assert.ok(DP.FILE_RE.test(INDEX.files.fengshui.th[a]), a);
  assert.deepEqual(Object.keys(DP.LANGS_OF).sort(), TEN.concat(["bazi"]).sort(), "all eighteen (relock3) + bazi (relock10, lane O)");
  for (const area of ["work", "family"]) {
    const f = deepFile(DP.fileOf(INDEX, "fengshui", "th", area)), id = Object.keys(f.items)[0];
    const p = page();
    await p.reading({ domain: "fengshui", topic: area, items: [{ id, label: "", strength: 0.9 }] });
    const b = block(p.container);
    assert.equal(b.length, 1, area + ": drawn");
    assert.equal(p.paths()[0], "index.json");
    assert.ok(p.paths().slice(1).length >= 1 && p.paths().slice(1).every(x => x.startsWith("fengshui/th/")), area + ": own files only");
    assert.ok(b[0].textContent.includes(f.items[id].na.why.trim()), area + ": the row");
    for (const lang of ["en", "zh"]) { // relock3 (S59): feng shui holds EN / ZH rows now: each draws its own language's row
      const g = deepFile(DP.fileOf(INDEX, "fengshui", lang, area)), q = page({ lang });
      await q.reading({ domain: "fengshui", topic: area, items: [{ id, label: "", strength: 0.9 }] });
      assert.equal(block(q.container).length, 1, lang);
      assert.ok(q.paths().slice(1).length >= 1 && q.paths().slice(1).every(x => x.startsWith("fengshui/" + lang + "/")), lang + ": own files only");
      assert.ok(block(q.container)[0].textContent.includes(g.items[id].na.why.trim()), lang + ": the row");
    }
    for (const lang of ["ja", "fr"]) { // relock3: a language no system holds draws and fetches nothing
      const q = page({ lang });
      await q.reading({ domain: "fengshui", topic: area, items: [{ id, label: "", strength: 0.9 }] });
      assert.equal(block(q.container).length, 0, lang); assert.equal(q.requests.length, 0, lang + ": no request");
    }
    const off = page({ on: false });
    await off.reading({ domain: "fengshui", topic: area, items: [{ id, label: "", strength: 0.9 }] });
    assert.equal(block(off.container).length, 0, "switch off"); assert.equal(off.requests.length, 0, "switch off: no request");
  }
});

test("T5 shipping: fortune-deep.js?v=12 for fengshui.html under ?beta=1 (relock1, relock2, relock3); lensiq-config.js?v=45; no precache; file bytes", () => {
  const cfg = read("lensiq-config.js");
  assert.equal((cfg.match(/fortune-deep\.js\?v=\d+/g) || []).join(), "fortune-deep.js?v=12"); // relock1, relock2, relock3
  const at = cfg.indexOf("fortune-deep.js?v=12"), beta = cfg.lastIndexOf("beta", at);
  assert.ok(beta > 0 && beta < at, "inside the ?beta=1 block");
  const line = cfg.split("\n").find(l => l.includes("petread") && l.includes("lifegraph|luckycolor|planner|compat"));
  assert.ok(line && /\|fengshui\)\\\.html\$/.test(line), "fengshui.html in the page list");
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
  assert.deepEqual(Object.fromEntries(["nav.js", "sw.js", "compat-ui.js", "fengshui.js"].map(f => [f, sha(f)])), {
    "nav.js": "2cc756dbfd3d60d4d63833266a9fc64a869214710a0e48f9dabcfe195b1b1d5e", "sw.js": "595bdcf4e45d8ba894ebccbddbdc23b4374866356bef69400f8786da1efb61b6",
    "compat-ui.js": "a9718aac6309b4f7bb9fa4684b4cbfef15ab5b5643e5f50fe56a526f9e87cb5b",
    "fengshui.js": "ac66ff09fbe447789586960c532bc3c9d8013e0f362d47e3c2ca464fbbaa345a" }, "bytes as on main c7a87d05");
});
