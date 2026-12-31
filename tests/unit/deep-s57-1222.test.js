// RE-LOCK relock93 (2026-12-31, lane S integ-train-seo2-1231, OWNER-APPROVED Tum 31 Dec, PARKED 246): value-only re-pin: nav.js sha256 a845a62e... -> 2cc756db... (22 blog pages added to nav.js VISIBILITY, owner-approved 31 Dec, PARKED 246 P1); no assertion changed.
//   ~/LENSIQ-field/evals/deep-s57-1222/relock93/REASON.txt
// RE-LOCK relock17 (2026-12-31, lane B integ-train-seo-1231, OWNER ORDER Tum 31 Dec: merge train; PARKED 237): value-only re-pin: page count of lensiq-config.js?v=45 101 -> 123 (22 blog pages added); no assertion removed, skipped or loosened.
//   ~/LENSIQ-field/evals/deep-s57-1222/relock17/REASON.txt
"use strict";
// tests/unit/deep-s57-1222.test.js - slot S57, coordinator brief S57 (2026-12-22; Fable content PASS on content/deep/lang-team/): the
// team-written EN / ZH rows for planner, luckycolor, lifegraph and the numbers gaps, plus the Thai fengshui fix10 (--replace) and new3
// rows, on main f17e1802. Written and locked BEFORE the data and the code (~/LENSIQ-field/evals/deep-s57-1222/,
// evals-locks/deep-s57-1222.sha256). No row text in this file.
// Input: main's input + content/deep/lang-team/{numbers,planner,luckycolor,lifegraph}-*.{en,zh}.jsonl and fengshui-new3.jsonl through
// deep-layers --add (photo.* still excluded); fengshui-fix10.jsonl as a --replace folder (row_ids exist in the base):
//   node tools/deep-import.mjs --in X/in --replace X/fix --strict --partial --out deep --rejects-tsv ux/deep-rejects-batch20.tsv
// Team rows fill gaps only: no Codex numbers row (content/deep/lang/) is overridden (the Codex row digest is pinned in T3).
// The importer is unchanged (byte-identical to main: R01-R14, the EN / ZH R07 table, --strict).
//   T1 18 systems, seventeen with th / en / zh; counts per system x language; rejects per system x language x rule; missing; EN / ZH ids
//   T2 caps unchanged (32 MiB; fengshui-only per-file split, every other file 600 KiB / 150 KiB); Thai files as on main except fengshui;
//      the older EN / ZH sets as on main; the new EN / ZH digests
//   T3 rules unchanged: tools/deep-import.mjs as on main; every new row passes the CLI with --strict; fengshui complete (541 ids, no
//      reject, no photo); the Codex numbers rows unchanged
//   T4 fortune-deep: LANGS_OF = seventeen systems; the planner / luckycolor pages and lifegraph / numbers readings draw their own
//      language's rows; fengshui stays Thai-only; switch off draws and fetches nothing
//   T5 shipping: fortune-deep.js?v=11 in the beta block; lensiq-config.js?v=44 on every page; no precache; nav.js / sw.js /
//      compat-ui.js / fengshui.js / petread.js / numbers.js / luckycolor.js / planner.js bytes as on main
// RE-LOCK relock1 (2026-12-23, slot S59 deep-s59-1223 on main 50bc02a3, coordinator brief S59, Fable content PASS on the feng shui EN / ZH team
//   files: feng shui (system 18) EN / ZH under ?beta=1, LANGS_OF all eighteen; ~/LENSIQ-field/evals/deep-s57-1222/relock1/): T1 index languages:
//   fengshui now th / en / zh too, rows 15107 -> 18353 (rejects, missing, every S57 EN / ZH count and id set unchanged); T2 feng shui files 7 -> 21
//   (each still within 1.5 MB / 250 KiB; Thai digests unchanged); T3 the fengshui completeness check reads the Thai rows (same 1623 / 541 / id
//   digest; the EN / ZH rows are pinned by deep-s59-1223); T4 LANGS_OF = the seventeen + fengshui ('fengshui stays Thai-only' becomes 'fengshui holds
//   th / en / zh'); T5 ?v=12 / ?v=45 (pins only). Nothing loosened.
// RE-LOCK relock2 (2026-12-24, slot fix10 deep-fix10-1225, branch integ-deep-fix10-1225 on main 2e6cd963, owner entry 212;
//   ~/LENSIQ-field/evals/deep-s57-1222/relock2/):
//   the pinned counts, reject / gap lists, id sets and digests follow the import of the CTO-written fixes of the batch-21 rejects: rows 18353 ->
//   18502 (+ 149 EN / ZH; every row of main byte-identical, Thai unchanged), rejected 178 -> 26 (EN / ZH 157 -> 5), missing 274 -> 125. Exact
//   values stay exact values.
//   Nothing loosened.
// RE-LOCK relock3 (2026-12-26, lane C deep-bazi-th-1226, branch integ-deep-bazi-th-1226 on main 13ada87e, owner inbox 216;
//   ~/LENSIQ-field/evals/deep-s57-1222/relock3/):
//   the pinned system lists, counts, row totals, digests and importer sha follow the import of the 154 Thai BaZi rows (system 19, Thai only): rows 18502
//   -> 18656, rows bytes 32336759 -> 32669791 (deep/ files 32789188 bytes, cap 33554432 unchanged); every row of main byte-identical; the importer changed
//   only by the bazi entries (sha 8d547db1 -> bd217845). Exact values stay exact values; no regex, cap or rule changed; nothing loosened. The change
//   itself is locked in tests/unit/deep-bazi-th-1226.test.js. No row text. the importer sha pin follows the bazi entries.
// RE-LOCK relock5 (2026-12-26, lane K deep-bazi-enzh-1226, owner inbox 218; ~/LENSIQ-field/evals/deep-s57-1222/relock5/):
//   the pinned counts, row totals, byte totals, digests and system / language lists follow the import of the 308 English + Chinese BaZi rows (154 EN +
//   154 ZH, system bazi; rows 18656 -> 18964, rows bytes 32669791 -> 33014344, deep/ files 33137689 bytes under the 36 MiB cap); every row of main byte-identical;
//   the importer is unchanged (sha bd217845). Exact values stay exact values; no regex, cap or rule changed; nothing loosened.
//   T1 the index has th / en / zh for bazi too (data only), bazi has 154 + 154 rows, rows 18964. The change itself is locked in tests/unit/deep-bazi-enzh-1226.test.js. No row
//   text.
// RE-LOCK relock19 (2026-12-31, lane A integ-train-deep-1231, owner order Tum 31 Dec, PARKED 235; ~/LENSIQ-field/evals/deep-s57-1222/relock19/):
//   value only: the pinned deep digests / byte totals follow the 168 rows of deep-qa3-1229 (cumulative re-pin patch NEEDS-REPIN-deep-qa3-1229).
//   Exact values stay exact values; no assertion removed, skipped or loosened; no row text.
// RE-LOCK relock20 (2026-12-31, lane A integ-train-deep-b1-1231, owner order Tum 31 Dec; ~/LENSIQ-field/evals/deep-s57-1222/relock20/):
//   value only: the pinned deep digests / byte totals follow the 10 PASS Thai rows of deep-jan/batch1 (imported --strict --partial --replace).
//   Exact values stay exact values; the 16-byte window, 36 MiB cap and every assertion text unchanged; nothing loosened; no row text.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const vm = require("node:vm");
const zlib = require("node:zlib");
const crypto = require("node:crypto");
const { execFileSync } = require("node:child_process");

const ROOT = path.join(__dirname, "..", "..");
const DEEP = path.join(ROOT, "deep");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const DP = require(path.join(ROOT, "fortune-deep.js"));
const ALL = ["tarot", "birthday", "zodiac", "palm", "face", "astro", "compat", "iching", "pet", "taksa", "lek7", "dream", "luckycolor", "lifegraph",
  "planner", "numbers", "compatn", "fengshui", "bazi"]; // lane C: bazi (Thai only)
const TEN = ["tarot", "birthday", "zodiac", "palm", "face", "astro", "compat", "iching", "dream", "compatn"];
const FOUR = ["pet", "taksa", "lek7", "numbers"];
const THREE = ["planner", "luckycolor", "lifegraph"];
const SEVENTEEN = TEN.concat(FOUR, THREE);
const json = rel => JSON.parse(fs.readFileSync(path.join(DEEP, rel), "utf8"));
const INDEX = json("index.json"), MAN = json("manifest.json");
const deepFile = rel => json(rel.replace(/\?.*$/, ""));
const ROWS = [];
for (const [system, L] of Object.entries(INDEX.files)) for (const [lang, A] of Object.entries(L)) for (const [area, f] of Object.entries(A)) {
  for (const [id, o] of Object.entries(deepFile(f).items)) for (const [ori, r] of Object.entries(o)) ROWS.push({ system, item_id: id, area, orientation: ori, lang, ...r });
}
const digest = (s, langs) => {
  const L = INDEX.files[s], h = crypto.createHash("sha256");
  for (const l of Object.keys(L).sort()) if (!langs || langs.includes(l)) for (const a of Object.keys(L[l]).sort()) {
    const p = L[l][a].replace(/\?.*$/, "");
    h.update(p + "\0");
    h.update(fs.readFileSync(path.join(DEEP, p)));
  }
  return h.digest("base64url").slice(0, 22);
};
const idDigest = ids => crypto.createHash("sha256").update(ids.slice().sort().join("\n")).digest("base64url").slice(0, 22);
const sha = f => crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, f))).digest("hex");
const items = (s, l) => new Set(ROWS.filter(r => r.system === s && r.lang === l).map(r => r.item_id));

test("T1 18 systems, seventeen with EN / ZH; counts per system x language; rejects per system x language x rule; missing; EN / ZH ids", () => {
  assert.deepEqual(Object.keys(INDEX.files), ALL);
  for (const s of ALL) assert.deepEqual(Object.keys(INDEX.files[s]), SEVENTEEN.concat(["fengshui", "bazi"]).includes(s) ? ["th", "en", "zh"] : ["th"], s); // relock1 (S59); relock5
  const c = (s, l) => ROWS.filter(r => r.system === s && r.lang === l).length;
  assert.deepEqual(ALL.map(s => c(s, "th")), [1092, 56, 84, 267, 348, 207, 147, 210, 153, 384, 63, 324, 99, 96, 252, 624, 147, 1623, 154],
    "Thai as on main except fengshui (fix10 + new3)");
  assert.deepEqual(TEN.map(s => [c(s, "en"), c(s, "zh")]), [[1092, 1092], [56, 56], [84, 84], [267, 267], [348, 348], [207, 207], [147, 147],
    [210, 210], [321, 321], [147, 147]], "the ten older EN / ZH sets unchanged");
  assert.deepEqual(FOUR.map(s => [c(s, "en"), c(s, "zh")]), [[146, 147], [381, 384], [63, 63], [621, 623]]);
  assert.deepEqual(THREE.map(s => [c(s, "en"), c(s, "zh")]), [[252, 252], [99, 99], [96, 96]]);
  assert.deepEqual([c("bazi", "en"), c("bazi", "zh")], [154, 154]); // relock5
  assert.equal(ROWS.length, 18964); assert.equal(MAN.totals.rows, 18964); // relock1 (S59); relock5
  const rej = MAN.import.rejected, by = {};
  assert.equal(rej.length, 26);
  for (const x of rej) {
    const m = /\.(en|zh)$/.exec(x.row_id), k = x.row_id.split(".")[0] + "." + (m ? m[1] : "th");
    by[k] = by[k] || {};
    for (const r of x.rules) by[k][r] = (by[k][r] || 0) + 1;
  }
  assert.deepEqual(by, { "pet.en": { "R09-finance": 1 }, "taksa.en": { "R09-finance": 2 }, "numbers.en": { "R09-finance": 1 },
    "numbers.zh": { "R09-purchase": 1 }, "compatn.th": { "R02-item": 15, "R12-dup-exact": 20, "R02-ambiguous": 6, "R08-unsafe": 1 } }, "as on main minus the 18 fengshui rejects (fix10)");
  const have = new Set(ROWS.map(r => r.row_id));
  for (const x of rej) assert.ok(!have.has(x.row_id), "rejected and absent: " + x.row_id);
  assert.equal(MAN.import.missing.length, 125);
  const ms = {};
  for (const k of MAN.import.missing) { const s = String(k).split(".")[0]; ms[s] = (ms[s] || 0) + 1; }
  assert.deepEqual(ms, { face: 9, pet: 13, taksa: 3, dream: 6, numbers: 94 });
  const old = ROWS.filter(r => r.lang !== "th" && TEN.includes(r.system)).map(r => r.row_id);
  assert.equal(old.length, 5758); assert.equal(idDigest(old), "VHoIri_ekmAXTxZ5D3EfQh", "the older EN / ZH ids unchanged");
  const four = ROWS.filter(r => r.lang !== "th" && FOUR.includes(r.system)).map(r => r.row_id);
  assert.equal(four.length, 2428); assert.equal(idDigest(four), "5Z-3l5QvQOO_6O0nb2aY-x");
  const three = ROWS.filter(r => r.lang !== "th" && THREE.includes(r.system)).map(r => r.row_id);
  assert.equal(three.length, 894); assert.equal(idDigest(three), "ih2osRn7SbVBUKNQUzjRXG");
  // every item with a Thai row now has EN and ZH rows too (numbers, planner, luckycolor, lifegraph)
  for (const s of ["numbers"].concat(THREE)) for (const l of ["en", "zh"]) assert.deepEqual([...items(s, l)].sort(), [...items(s, "th")].sort(), s + " " + l);
  assert.deepEqual(["numbers", "planner", "luckycolor", "lifegraph"].map(s => items(s, "th").size), [208, 84, 33, 32]);
});

test("T2 caps unchanged; Thai (except fengshui) and the older EN / ZH files as on main; the new digests", () => {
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
  assert.equal(fsFiles, 21); // relock1 (S59): 7 areas x th / en / zh
  assert.ok(total <= 36 * 1024 * 1024, "deep/ total " + total);
  assert.ok(total > 26 * 1024 * 1024, "the team EN / ZH rows are in");
  assert.deepEqual(Object.fromEntries(ALL.map(s => [s, digest(s, ["th"])])), { tarot: "Ym_mlCRi8xAUrwa2oupox2", birthday: "VGcjafnwsUJQ1_GVd1uHLG",
    zodiac: "TTdF7TS1VopljOwjHe3COS", palm: "TntvjzMg6OrVPFozCubc3K", face: "guqP6KcS6sLlcB2nXxUHBo", astro: "72hBwLB-RMHWY5hzNYbZUO",
    compat: "ePiMHqMWiMtpJEJtPiPuSW", iching: "-RezjiYycqKvHh2KE6FAn2", pet: "lcL-s5PXc8ylVE6RRkupgv", taksa: "UGv3Oi-W8D0Kb_HYs0M2G1",
    lek7: "NoBeAW51wshPb6fIhmOY8A", dream: "VqupwT-f-5BNxiCv6RcFP4", luckycolor: "sXYM2dWeaZcBMZtZ3yVvsO", lifegraph: "yUeWrcXAOip3JdQYem79KW",
    // relock3 (lane C): + bazi
    planner: "Y0M3xILL4s2y-cxK_hyabn", numbers: "HFFugo9pWe_PthHw3-0dAk", compatn: "MX0DfF-lVDm45U0YT_2syP", fengshui: "YJX_xCjfb2mNgcIfIVSZD4", bazi: "81oDhNkezTGua_T3LQJkDV" },
  "Thai as on main f17e1802 except fengshui (fix10 + new3)");
  assert.deepEqual(Object.fromEntries(TEN.map(s => [s, digest(s, ["en", "zh"])])), { tarot: "Nz0iZLobiDO8PicYWg8zhE",
    birthday: "7aTc16sFemIoqbIEctj_qJ", zodiac: "tZfd40jQZoA7JkBBcp2a11", palm: "_Y1gWbEZT1gKrqDfnwFHzG", face: "4C-Sxgbuy_I8mRn48fLyN5",
    astro: "aYxXPG686AO271SOA_SL-f", compat: "2QQpXgu3NtrFUGCtwop7Eb", iching: "E_xpDNXjGZF60ic8lflAjK", dream: "9DxwORmWGGEFMZ6FtRnTe_",
    compatn: "-LDzTEnIxIDCtk8sinJn31" }, "the ten older EN / ZH sets as on main");
  assert.deepEqual(Object.fromEntries(FOUR.concat(THREE).map(s => [s, digest(s, ["en", "zh"])])), { pet: "QtuZCSP7B4o6HFAeNYQvkU",
    taksa: "RHzR4jLv32j4gChD5IH-lG", lek7: "8F9a_HenISp5jbDfbKZyZJ", numbers: "L-p1pNiopBEzL2EbcStzUc", planner: "k8l6JjLwUSzPe1FSXnhHHw",
    luckycolor: "zpynOzkAJ3NAdUiCjkWlQk", lifegraph: "tdO6v-V7oJRyjyWRGkMzRa" }, "pet / taksa / lek7 as on main; the new four");
});

test("T3 rules unchanged; the new rows pass --strict; fengshui complete; the Codex numbers rows unchanged", () => {
  assert.equal(sha("tools/deep-import.mjs"), "bd21784505be645acf0a895d175f4334791b2d9154d2f47a6d45f9740d9a26f0", "importer as on main, plus the bazi entries (relock3, lane C)");
  const NEW = r => (r.lang !== "th" && (THREE.includes(r.system) || r.system === "numbers")) || r.system === "fengshui";
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "deep-s57-"));
  try {
    const rows = ROWS.filter(NEW);
    fs.writeFileSync(path.join(dir, "deep.jsonl"), rows.map(r => JSON.stringify(r)).join("\n") + "\n");
    let out = "";
    try { out = execFileSync(process.execPath, [path.join(ROOT, "tools", "deep-import.mjs"), "--in", dir, "--strict", "--json"], { encoding: "utf8" }); }
    catch (e) { out = String(e.stdout || ""); }
    const rep = JSON.parse(out);
    assert.deepEqual(rep.errors.filter(e => e.rule !== "R05-coverage").map(e => e.rule + " " + e.row_id), []);
    assert.equal(rep.accepted, rows.length);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  for (const x of MAN.import.rejected) for (const r of x.rules) assert.match(r, /^R(0[1-9]|1[0-4])-[a-z-]+$/, x.row_id);
  for (const r of ROWS.filter(x => x.lang !== "th" && THREE.includes(x.system))) {
    assert.equal(r.status, "draft", r.row_id);
    assert.ok(typeof r.item_name === "string" && r.item_name.trim() !== "", r.row_id);
    assert.ok(r.row_id.endsWith("." + r.lang), r.row_id);
  }
  // fengshui: 541 ids x 3 rows, nothing rejected, nothing missing, no photo.* rows
  const fsr = ROWS.filter(r => r.system === "fengshui" && r.lang === "th"); // relock1 (S59): the Thai rows
  assert.equal(fsr.length, 1623); assert.equal(new Set(fsr.map(r => r.item_id)).size, 541);
  assert.equal(idDigest(fsr.map(r => r.row_id)), "JdKrkQaljkPXXuUE0H9V3t");
  assert.ok(fsr.every(r => !r.item_id.startsWith("photo.")), "photo.* still excluded");
  assert.deepEqual(MAN.import.rejected.filter(x => x.row_id.startsWith("fengshui.")), []);
  assert.deepEqual(MAN.import.missing.filter(k => String(k).startsWith("fengshui.")), []);
  // the Codex numbers rows (EN pair.00-44 / 50-99 + sum.0-29, ZH pair.* + sum.0-24) are byte-for-byte the S56 rows
  const codex = (l, i) => (l === "en" ? (/^pair\.\d\d$/.test(i) && !/^pair\.4[5-9]$/.test(i)) || /^sum\.(\d|1\d|2\d)$/.test(i)
    : /^pair\.\d\d$/.test(i) || /^sum\.(\d|1\d|2[0-4])$/.test(i));
  const cx = [];
  for (const l of ["en", "zh"]) for (const a of fs.readdirSync(path.join(DEEP, "numbers", l)).sort()) {
    const j = json("numbers/" + l + "/" + a);
    for (const id of Object.keys(j.items).sort()) if (codex(l, id)) for (const r of Object.values(j.items[id])) cx.push(l + "|" + a + "|" + id + "|" + JSON.stringify(r));
  }
  assert.equal(cx.length, 746);
  assert.equal(crypto.createHash("sha256").update(cx.join("\n")).digest("base64url").slice(0, 22), "-HuRVOXKQ2e3OIa8YNhqjB", "no Codex row overridden");
});

/* ---------------- fortune-deep.js on stand-in pages (as tests/unit/deep-s56-1222.test.js) ---------------- */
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
  const show = async f => { if (typeof win.LQDeep.show === "function") win.LQDeep.show(container, f); await flush(); }; // switch off: no show()
  const reading = async f => { const res = await FA.interpret(f); for (const h of hooks) h.decorate(container, res, res, {}); await flush(); };
  const paths = () => requests.map(r => new URL(r).pathname.replace(/^\/lq\/deep\//, ""));
  return { container, show, reading, requests, paths };
}

const block = c => c.querySelectorAll(".lq-deep");
const first = (s, l, a) => { const f = deepFile(DP.fileOf(INDEX, s, l, a)); return [f, Object.keys(f.items)[0]]; };

test("T4 fortune-deep: seventeen systems with EN / ZH; planner / luckycolor pages and lifegraph / numbers readings draw their own language", async () => {
  assert.deepEqual(Object.keys(DP.LANGS_OF).sort(), SEVENTEEN.concat(["fengshui", "bazi"]).sort()); // relock1 (S59); relock6 (lane O): + bazi
  for (const s of SEVENTEEN) assert.deepEqual(DP.LANGS_OF[s], ["th", "en", "zh"], s);
  assert.deepEqual(DP.LANGS_OF.fengshui, ["th", "en", "zh"], "relock1 (S59): fengshui holds EN / ZH too");
  const PAGE = ["planner", "luckycolor"];
  for (const [s, area] of [["planner", "work"], ["luckycolor", "love"], ["lifegraph", "money"], ["numbers", "family"]]) {
    for (const lang of ["en", "zh", "th"]) {
      const [f, id] = first(s, lang, area);
      const facts = { domain: s, topic: area, items: [{ id, label: "", strength: 0.9 }] };
      const p = page({ lang });
      if (PAGE.includes(s)) await p.show(facts); else await p.reading(facts);
      const b = block(p.container);
      assert.equal(b.length, 1, s + " " + lang + ": drawn");
      assert.equal(p.paths()[0], "index.json");
      assert.ok(p.paths().slice(1).length >= 1 && p.paths().slice(1).every(x => x.startsWith(s + "/" + lang + "/")), s + " " + lang + ": own files only");
      assert.ok(b[0].textContent.includes(f.items[id].na.why.trim()), s + " " + lang + ": the row");
      const off = page({ lang, on: false });
      if (PAGE.includes(s)) await off.show(facts); else await off.reading(facts);
      assert.equal(block(off.container).length, 0, "switch off"); assert.equal(off.requests.length, 0, "switch off: no request");
    }
  }
  // the numbers gaps team rows filled (kala, a pattern, a high sum) now draw in EN / ZH from their own files
  for (const id of ["kala", "pattern.mirror", "sum.50"]) for (const lang of ["en", "zh"]) {
    const p = page({ lang });
    await p.reading({ domain: "numbers", topic: "overview", items: [{ id, label: "", strength: 0.9 }] });
    assert.equal(block(p.container).length, 1, id + " " + lang);
    assert.ok(p.paths().slice(1).every(x => x.startsWith("numbers/" + lang + "/")), id + " " + lang + ": own files only");
  }
});

test("T5 shipping: fortune-deep.js?v=12 under ?beta=1; lensiq-config.js?v=45 on every page; no precache; file bytes as on main", () => {
  const cfg = read("lensiq-config.js");
  assert.equal((cfg.match(/fortune-deep\.js\?v=\d+/g) || []).join(), "fortune-deep.js?v=12");
  const at = cfg.indexOf("fortune-deep.js?v=12"), beta = cfg.lastIndexOf("beta", at);
  assert.ok(beta > 0 && beta < at, "inside the ?beta=1 block");
  const line = cfg.split("\n").find(l => l.includes("petread") && l.includes("lifegraph|luckycolor|planner|compat"));
  assert.ok(line && /numbers\|taksa\|lek7\|/.test(line) && /\|petread\|fengshui\)\\\.html\$/.test(line), "the page list as on main");
  assert.match(cfg, /LENSIQ_FORTUNE_DEEP/);
  let n = 0;
  for (const f of fs.readdirSync(ROOT).filter(x => x.endsWith(".html")).concat(["tools/cat-pages.mjs", "tools/promo-meta.mjs"])) {
    const t = read(f);
    assert.doesNotMatch(t, /lensiq-config\.js\?v=(?!45\b)\d+/, f);
    n += (t.match(/lensiq-config\.js\?v=45\b/g) || []).length;
  }
  assert.equal(n, 123);
  for (const f of ["nav.js", "sw.js"]) assert.doesNotMatch(read(f), /fortune-deep|deep\//, f + ": no precache");
  const files = ["nav.js", "sw.js", "compat-ui.js", "fengshui.js", "petread.js", "numbers.js", "luckycolor.js", "planner.js"];
  assert.deepEqual(Object.fromEntries(files.map(f => [f, sha(f)])), {
    "nav.js": "2cc756dbfd3d60d4d63833266a9fc64a869214710a0e48f9dabcfe195b1b1d5e", "sw.js": "595bdcf4e45d8ba894ebccbddbdc23b4374866356bef69400f8786da1efb61b6",
    "compat-ui.js": "a9718aac6309b4f7bb9fa4684b4cbfef15ab5b5643e5f50fe56a526f9e87cb5b",
    "fengshui.js": "ac66ff09fbe447789586960c532bc3c9d8013e0f362d47e3c2ca464fbbaa345a",
    "petread.js": "8fbf3f12e74645399e684876e130e2690249648b0de9a0b2f9c5dccf9d8cbf8e",
    "numbers.js": "34dc316ecfab40c50c8c973fa8a04b18afd1f34670f110ae59856177d0470c50",
    "luckycolor.js": "d5b907fe0d80f30f4829eac90a0a7b9cb8df94976fead51b4face407bf8056d5",
    "planner.js": "456073f8657dc98c1ac9a91c1ecf4f4d4421f9901a3104507166f38fa3b38cbd" }, "bytes as on main f17e1802");
});
