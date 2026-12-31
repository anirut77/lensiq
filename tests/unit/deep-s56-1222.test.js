// RE-LOCK relock93 (2026-12-31, lane S integ-train-seo2-1231, OWNER-APPROVED Tum 31 Dec, PARKED 246): value-only re-pin: nav.js sha256 a845a62e... -> 2cc756db... (22 blog pages added to nav.js VISIBILITY, owner-approved 31 Dec, PARKED 246 P1); no assertion changed.
//   ~/LENSIQ-field/evals/deep-s56-1222/relock93/REASON.txt
// RE-LOCK relock19 (2026-12-31, lane B integ-train-seo-1231, OWNER ORDER Tum 31 Dec: merge train; PARKED 237): value-only re-pin: page count of lensiq-config.js?v=45 101 -> 123 (22 blog pages added); no assertion removed, skipped or loosened.
//   ~/LENSIQ-field/evals/deep-s56-1222/relock19/REASON.txt
"use strict";
// tests/unit/deep-s56-1222.test.js — slot S56, owner entry 199 (2026-12-22; Codex out of credits: import what exists now): EN / ZH deep rows
// for pet, taksa, lek7 and numbers (numbers partial: 25 EN + 25 ZH Codex files of 44 each), on main dc0414d8. Written and locked BEFORE
// the data and the code (~/LENSIQ-field/evals/deep-s56-1222/, evals-locks/deep-s56-1222.sha256). No row text in this file.
// Input: main's input (reproduces main byte for byte) + content/deep/lang/{pet,taksa,lek7,numbers}-*.{en,zh}.jsonl through deep-layers
// --add (nothing from content/deep/lang-team/):
//   node tools/deep-import.mjs --in X/in --strict --partial --out deep --rejects-tsv ux/deep-rejects-batch19.tsv
// The importer is unchanged (byte-identical to main: R01-R14, the EN / ZH R07 table, --strict). Thai files byte-identical to main.
//   T1 18 systems, fourteen with th / en / zh; counts per system x language; rejects per system x language x rule; missing; EN / ZH ids
//   T2 caps unchanged (32 MiB; fengshui-only per-file split, every other file 600 KiB / 150 KiB); Thai files and the ten older EN / ZH
//      sets as on main; the four new EN / ZH digests
//   T3 rules unchanged: tools/deep-import.mjs as on main; every new EN / ZH row passes the CLI with --strict; the new rejects name
//      R01-R14 rule ids only
//   T4 fortune-deep: LANGS_OF = fourteen systems; EN / ZH readings of taksa / lek7 / numbers and the pet page draw their own language's
//      rows; Thai unchanged; an EN item with no row draws nothing; switch off draws and fetches nothing
//   T5 shipping: fortune-deep.js?v=10 in the beta block; lensiq-config.js?v=43 on every page; no precache; nav.js / sw.js /
//      compat-ui.js / fengshui.js / petread.js / numbers.js bytes as on main
// RE-LOCK relock1 (2026-12-22, slot S57 deep-s57-1222 on main f17e1802, coordinator brief S57, Fable content PASS on lang-team/: team EN / ZH for
//   planner, luckycolor, lifegraph, numbers gaps + feng shui fix10 / new3 under ?beta=1; ~/LENSIQ-field/evals/deep-s56-1222/relock1/): the EN / ZH
//   system list (FOURTEEN) + planner, luckycolor, lifegraph (seventeen); T1 Thai fengshui 1596 -> 1623, numbers EN / ZH 368 -> 617, rows 15107,
//   rejected 178 (fengshui.th gone: fix10; every other entry unchanged), missing 274 (numbers 602 -> 104, fengshui 27 -> 0), the four EN / ZH id set
//   1880 -> 2378 with its new digest (the ten older sets unchanged), numbers EN / ZH items 125 -> 208 = the Thai item set (was: Codex pair / sum ids
//   only); T2 Thai fengshui digest, numbers EN / ZH digest (Codex rows pinned byte for byte in deep-s57-1222 T3); T4 LANGS_OF seventeen, sum.50 now
//   draws in EN / ZH too (own files only); T5 ?v=11 / ?v=44 (pins only). Nothing loosened.
// RE-LOCK relock2 (2026-12-23, slot S59 deep-s59-1223 on main 50bc02a3, coordinator brief S59, Fable content PASS on the feng shui EN / ZH team
//   files: feng shui (system 18) EN / ZH under ?beta=1, LANGS_OF all eighteen; ~/LENSIQ-field/evals/deep-s56-1222/relock2/): the EN / ZH system list
//   + fengshui (all eighteen: T1 index languages, T4 LANGS_OF); T1 rows 15107 -> 18353 (rejects, missing, the older EN / ZH id sets unchanged); T2
//   feng shui files 7 -> 21 (th / en / zh x 7 areas, each still within 1.5 MB / 250 KiB; Thai digests unchanged); T5 ?v=12 / ?v=45 (pins only).
//   Nothing loosened.
// RE-LOCK relock3 (2026-12-24, slot fix10 deep-fix10-1225, branch integ-deep-fix10-1225 on main 2e6cd963, owner entry 212;
//   ~/LENSIQ-field/evals/deep-s56-1222/relock3/):
//   the pinned counts, reject / gap lists, id sets and digests follow the import of the CTO-written fixes of the batch-21 rejects: rows 18353 ->
//   18502 (+ 149 EN / ZH; every row of main byte-identical, Thai unchanged), rejected 178 -> 26 (EN / ZH 157 -> 5), missing 274 -> 125. Exact
//   values stay exact values.
//   Nothing loosened.
// RE-LOCK relock4 (2026-12-26, lane C deep-bazi-th-1226, branch integ-deep-bazi-th-1226 on main 13ada87e, owner inbox 216;
//   ~/LENSIQ-field/evals/deep-s56-1222/relock4/):
//   the pinned system lists, counts, row totals, digests and importer sha follow the import of the 154 Thai BaZi rows (system 19, Thai only): rows 18502
//   -> 18656, rows bytes 32336759 -> 32669791 (deep/ files 32789188 bytes, cap 33554432 unchanged); every row of main byte-identical; the importer changed
//   only by the bazi entries (sha 8d547db1 -> bd217845). Exact values stay exact values; no regex, cap or rule changed; nothing loosened. The change
//   itself is locked in tests/unit/deep-bazi-th-1226.test.js. No row text. the importer sha pin follows the bazi entries.
// RE-LOCK relock6 (2026-12-26, lane K deep-bazi-enzh-1226, owner inbox 218; ~/LENSIQ-field/evals/deep-s56-1222/relock6/):
//   the pinned counts, row totals, byte totals, digests and system / language lists follow the import of the 308 English + Chinese BaZi rows (154 EN +
//   154 ZH, system bazi; rows 18656 -> 18964, rows bytes 32669791 -> 33014344, deep/ files 33137689 bytes under the 36 MiB cap); every row of main byte-identical;
//   the importer is unchanged (sha bd217845). Exact values stay exact values; no regex, cap or rule changed; nothing loosened.
//   T1 the index has th / en / zh for bazi too (data only), bazi has 154 + 154 rows, rows 18964; T2 a new exact digest line for the bazi EN / ZH files. The change itself is
//   locked in tests/unit/deep-bazi-enzh-1226.test.js. No row text.
// RE-LOCK relock8 (2026-12-27, lane S deep-bazi-enzh-fix1-1227; ~/LENSIQ-field/evals/deep-s56-1222/relock8/):
//   the digest of the 308 bazi EN / ZH rows (ZGFE.. -> YluA..) follows the 12 owner-QA'd BaZi rows.
//   Exact values stay exact values; the importer is unchanged; every other row of deep/ byte-identical; nothing loosened. The change itself is locked
//   in tests/unit/deep-bazi-enzh-fix1-1227.test.js. No row text.
// RE-LOCK relock21 (2026-12-31, lane A integ-train-deep-1231, owner order Tum 31 Dec, PARKED 235; ~/LENSIQ-field/evals/deep-s56-1222/relock21/):
//   value only: the pinned deep digests / byte totals follow the 168 rows of deep-qa3-1229 (cumulative re-pin patch NEEDS-REPIN-deep-qa3-1229).
//   Exact values stay exact values; no assertion removed, skipped or loosened; no row text.
// RE-LOCK relock22 (2026-12-31, lane A integ-train-deep-b1-1231, owner order Tum 31 Dec; ~/LENSIQ-field/evals/deep-s56-1222/relock22/):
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
const FOURTEEN = TEN.concat(FOUR, ["planner", "luckycolor", "lifegraph", "fengshui"]); // relock1 (S57), relock2 (S59): eighteen now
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

test("T1 18 systems, fourteen with EN / ZH; counts per system x language; rejects per system x language x rule; missing; EN / ZH ids", () => {
  assert.deepEqual(Object.keys(INDEX.files), ALL);
  for (const s of ALL) assert.deepEqual(Object.keys(INDEX.files[s]), FOURTEEN.concat(["bazi"]).includes(s) ? ["th", "en", "zh"] : ["th"], s); // relock6: + bazi
  const c = (s, l) => ROWS.filter(r => r.system === s && r.lang === l).length;
  assert.deepEqual(ALL.map(s => c(s, "th")), [1092, 56, 84, 267, 348, 207, 147, 210, 153, 384, 63, 324, 99, 96, 252, 624, 147, 1623, 154], "Thai unchanged; relock1: fengshui fix10 / new3");
  assert.deepEqual(TEN.map(s => [c(s, "en"), c(s, "zh")]), [[1092, 1092], [56, 56], [84, 84], [267, 267], [348, 348], [207, 207], [147, 147],
    [210, 210], [321, 321], [147, 147]], "the ten older EN / ZH sets unchanged");
  assert.deepEqual(FOUR.map(s => [c(s, "en"), c(s, "zh")]), [[146, 147], [381, 384], [63, 63], [621, 623]]); // relock1
  assert.deepEqual([c("bazi", "en"), c("bazi", "zh")], [154, 154]); // relock6
  assert.equal(ROWS.length, 18964); assert.equal(MAN.totals.rows, 18964); // relock1 (S57); relock2 (S59); relock6
  const rej = MAN.import.rejected, by = {};
  assert.equal(rej.length, 26); // relock1 (S57)
  for (const x of rej) {
    const m = /\.(en|zh)$/.exec(x.row_id), k = x.row_id.split(".")[0] + "." + (m ? m[1] : "th");
    by[k] = by[k] || {};
    for (const r of x.rules) by[k][r] = (by[k][r] || 0) + 1;
  }
  assert.deepEqual(by, { "pet.en": { "R09-finance": 1 }, "taksa.en": { "R09-finance": 2 }, "numbers.en": { "R09-finance": 1 },
    "numbers.zh": { "R09-purchase": 1 }, "compatn.th": { "R02-item": 15, "R12-dup-exact": 20, "R02-ambiguous": 6, "R08-unsafe": 1 } }); // relock1: fengshui.th gone (fix10)
  const have = new Set(ROWS.map(r => r.row_id));
  for (const x of rej) assert.ok(!have.has(x.row_id), "rejected and absent: " + x.row_id);
  assert.equal(MAN.import.missing.length, 125); // relock1 (S57)
  const ms = {};
  for (const k of MAN.import.missing) { const s = String(k).split(".")[0]; ms[s] = (ms[s] || 0) + 1; }
  assert.deepEqual(ms, { face: 9, pet: 13, taksa: 3, dream: 6, numbers: 94 }); // relock1
  const old = ROWS.filter(r => r.lang !== "th" && TEN.includes(r.system)).map(r => r.row_id);
  assert.equal(old.length, 5758); assert.equal(idDigest(old), "VHoIri_ekmAXTxZ5D3EfQh", "the older EN / ZH ids unchanged");
  const neu = ROWS.filter(r => r.lang !== "th" && FOUR.includes(r.system)).map(r => r.row_id);
  assert.equal(neu.length, 2428); assert.equal(idDigest(neu), "5Z-3l5QvQOO_6O0nb2aY-x"); // relock1
  // numbers was partial (owner entry 199); relock1 (S57): the team rows fill every gap, so EN / ZH hold every Thai numbers item
  const items = l => new Set(ROWS.filter(r => r.system === "numbers" && r.lang === l).map(r => r.item_id));
  const en = items("en"), zh = items("zh"), th = items("th");
  assert.equal(en.size, 208); assert.equal(zh.size, 208);
  assert.deepEqual([...en].sort(), [...th].sort()); assert.deepEqual([...zh].sort(), [...th].sort());
});

test("T2 caps unchanged; Thai and the older EN / ZH files as on main; the new EN / ZH digests", () => {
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
  assert.equal(fsFiles, 21); // relock2 (S59): 7 areas x th / en / zh
  assert.ok(total <= 36 * 1024 * 1024, "deep/ total " + total);
  assert.ok(total > 24 * 1024 * 1024, "the new EN / ZH rows are in");
  assert.deepEqual(Object.fromEntries(ALL.map(s => [s, digest(s, ["th"])])), { tarot: "Ym_mlCRi8xAUrwa2oupox2", birthday: "VGcjafnwsUJQ1_GVd1uHLG",
    zodiac: "TTdF7TS1VopljOwjHe3COS", palm: "TntvjzMg6OrVPFozCubc3K", face: "guqP6KcS6sLlcB2nXxUHBo", astro: "72hBwLB-RMHWY5hzNYbZUO",
    compat: "ePiMHqMWiMtpJEJtPiPuSW", iching: "-RezjiYycqKvHh2KE6FAn2", pet: "lcL-s5PXc8ylVE6RRkupgv", taksa: "UGv3Oi-W8D0Kb_HYs0M2G1",
    lek7: "NoBeAW51wshPb6fIhmOY8A", dream: "VqupwT-f-5BNxiCv6RcFP4", luckycolor: "sXYM2dWeaZcBMZtZ3yVvsO", lifegraph: "yUeWrcXAOip3JdQYem79KW",
    // relock4 (lane C): + bazi; relock6: the bazi digest covers its EN / ZH files
    planner: "Y0M3xILL4s2y-cxK_hyabn", numbers: "HFFugo9pWe_PthHw3-0dAk", compatn: "MX0DfF-lVDm45U0YT_2syP", fengshui: "YJX_xCjfb2mNgcIfIVSZD4", bazi: "81oDhNkezTGua_T3LQJkDV" },
  "Thai as on main dc0414d8; relock1: fengshui");
  assert.equal(digest("bazi", ["en", "zh"]), "o68PacJt6Ucfxw4QCq5PrW", "relock6: the 308 bazi EN / ZH rows");
  assert.deepEqual(Object.fromEntries(TEN.map(s => [s, digest(s, ["en", "zh"])])), { tarot: "Nz0iZLobiDO8PicYWg8zhE",
    birthday: "7aTc16sFemIoqbIEctj_qJ", zodiac: "tZfd40jQZoA7JkBBcp2a11", palm: "_Y1gWbEZT1gKrqDfnwFHzG", face: "4C-Sxgbuy_I8mRn48fLyN5",
    astro: "aYxXPG686AO271SOA_SL-f", compat: "2QQpXgu3NtrFUGCtwop7Eb", iching: "E_xpDNXjGZF60ic8lflAjK", dream: "9DxwORmWGGEFMZ6FtRnTe_",
    compatn: "-LDzTEnIxIDCtk8sinJn31" }, "the ten older EN / ZH sets as on main");
  assert.deepEqual(Object.fromEntries(FOUR.map(s => [s, digest(s, ["en", "zh"])])), { pet: "QtuZCSP7B4o6HFAeNYQvkU", taksa: "RHzR4jLv32j4gChD5IH-lG",
    lek7: "8F9a_HenISp5jbDfbKZyZJ", numbers: "L-p1pNiopBEzL2EbcStzUc" }); // relock1
});

test("T3 rules unchanged: the importer as on main; the new EN / ZH rows pass --strict; rejects name R01-R14 rules only", () => {
  assert.equal(sha("tools/deep-import.mjs"), "bd21784505be645acf0a895d175f4334791b2d9154d2f47a6d45f9740d9a26f0", "importer as on main, plus the bazi entries (relock4, lane C)");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "deep-s56-"));
  try {
    const rows = ROWS.filter(r => r.lang !== "th" && FOUR.includes(r.system));
    fs.writeFileSync(path.join(dir, "deep.jsonl"), rows.map(r => JSON.stringify(r)).join("\n") + "\n");
    let out = "";
    try { out = execFileSync(process.execPath, [path.join(ROOT, "tools", "deep-import.mjs"), "--in", dir, "--strict", "--json"], { encoding: "utf8" }); }
    catch (e) { out = String(e.stdout || ""); }
    const rep = JSON.parse(out);
    assert.deepEqual(rep.errors.filter(e => e.rule !== "R05-coverage").map(e => e.rule + " " + e.row_id), []);
    assert.equal(rep.accepted, rows.length);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  for (const x of MAN.import.rejected) for (const r of x.rules) assert.match(r, /^R(0[1-9]|1[0-4])-[a-z-]+$/, x.row_id);
  for (const r of ROWS.filter(x => x.lang !== "th" && FOUR.includes(x.system))) {
    assert.equal(r.status, "draft", r.row_id);
    assert.ok(typeof r.item_name === "string" && r.item_name.trim() !== "", r.row_id);
    assert.ok(r.row_id.endsWith("." + r.lang), r.row_id);
  }
});

/* ---------------- fortune-deep.js on stand-in pages (as tests/unit/deep-s54-1222.test.js) ---------------- */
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

test("T4 fortune-deep: fourteen systems with EN / ZH; taksa / lek7 / numbers readings and the pet page draw their own language", async () => {
  assert.deepEqual(Object.keys(DP.LANGS_OF).sort(), FOURTEEN.concat(["bazi"]).sort()); // relock7 (lane O): + bazi
  for (const s of FOURTEEN) assert.deepEqual(DP.LANGS_OF[s], ["th", "en", "zh"], s);
  for (const [s, area] of [["taksa", "work"], ["lek7", "love"], ["numbers", "money"], ["pet", "overview"]]) {
    for (const lang of ["en", "zh", "th"]) {
      const [f, id] = first(s, lang, area);
      const facts = { domain: s, topic: area, items: [{ id, label: "", strength: 0.9 }] };
      const p = page({ lang });
      if (s === "pet") await p.show(facts); else await p.reading(facts);
      const b = block(p.container);
      assert.equal(b.length, 1, s + " " + lang + ": drawn");
      assert.equal(p.paths()[0], "index.json");
      assert.ok(p.paths().slice(1).length >= 1 && p.paths().slice(1).every(x => x.startsWith(s + "/" + lang + "/")), s + " " + lang + ": own files only");
      assert.ok(b[0].textContent.includes(f.items[id].na.why.trim()), s + " " + lang + ": the row");
      const off = page({ lang, on: false });
      if (s === "pet") await off.show(facts); else await off.reading(facts);
      assert.equal(block(off.container).length, 0, "switch off"); assert.equal(off.requests.length, 0, "switch off: no request");
    }
  }
  // relock1 (S57): sum.50 (a team row now) draws in every language, from its own language's files
  for (const lang of ["en", "zh", "th"]) {
    const p = page({ lang });
    await p.reading({ domain: "numbers", topic: "overview", items: [{ id: "sum.50", label: "", strength: 0.9 }] });
    assert.equal(block(p.container).length, 1, "sum.50 " + lang);
    assert.ok(p.paths().slice(1).every(x => x.startsWith("numbers/" + lang + "/")), "sum.50 " + lang + ": own files only");
  }
});

test("T5 shipping: fortune-deep.js?v=12 under ?beta=1; lensiq-config.js?v=45 on every page; no precache; file bytes as on main", () => {
  const cfg = read("lensiq-config.js");
  assert.equal((cfg.match(/fortune-deep\.js\?v=\d+/g) || []).join(), "fortune-deep.js?v=12"); // relock1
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
  assert.deepEqual(Object.fromEntries(["nav.js", "sw.js", "compat-ui.js", "fengshui.js", "petread.js", "numbers.js"].map(f => [f, sha(f)])), {
    "nav.js": "2cc756dbfd3d60d4d63833266a9fc64a869214710a0e48f9dabcfe195b1b1d5e", "sw.js": "595bdcf4e45d8ba894ebccbddbdc23b4374866356bef69400f8786da1efb61b6",
    "compat-ui.js": "a9718aac6309b4f7bb9fa4684b4cbfef15ab5b5643e5f50fe56a526f9e87cb5b",
    "fengshui.js": "ac66ff09fbe447789586960c532bc3c9d8013e0f362d47e3c2ca464fbbaa345a",
    "petread.js": "8fbf3f12e74645399e684876e130e2690249648b0de9a0b2f9c5dccf9d8cbf8e",
    "numbers.js": "34dc316ecfab40c50c8c973fa8a04b18afd1f34670f110ae59856177d0470c50" }, "bytes as on main dc0414d8");
});
