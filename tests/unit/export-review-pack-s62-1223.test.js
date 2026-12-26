"use strict";
// tests/unit/export-review-pack-s62-1223.test.js — slot S62 (owner entry 200 item 2): tools/export-review-pack.mjs writes the
// expert-review pack (one CSV per system x language, UTF-8 with BOM) from deep/. Written and locked before the tool. No row text
// from the real library is asserted; the fixture is tiny and made up.
//   U1 csvCell quotes comma, quote, CR/LF; doubles quotes; plain text stays bare
//   U2 fixture: BOM, exact header (ending ผ่าน,แก้,หมายเหตุ with empty cells), CRLF rows, multi-value cells numbered, order
//   U3 fixture: a language a system lacks gets no file and is named in README.txt; nothing invented
//   U4 deterministic: two runs give byte-identical files
//   U5 real deep/: 54 CSVs (18 systems x 3), each file's data rows = manifest rows for that system x language, total = manifest total
// RE-LOCK relock1 (2026-12-26, lane C deep-bazi-th-1226, branch integ-deep-bazi-th-1226 on main 13ada87e, owner inbox 216;
//   ~/LENSIQ-field/evals/export-review-pack-s62-1223/relock1/):
//   U5 the real library holds 19 systems (bazi, Thai only): 55 CSVs; the two languages bazi lacks are the exact missing list. Nothing loosened.
//   U6 the tool is dependency-free, never launches a browser, never writes inside the repo by default
// RE-LOCK relock2 (2026-12-26, lane K deep-bazi-enzh-1226, owner inbox 218; ~/LENSIQ-field/evals/export-review-pack-s62-1223/relock2/):
//   the pinned counts, row totals, byte totals, digests and system / language lists follow the import of the 308 English + Chinese BaZi rows (154 EN +
//   154 ZH, system bazi; rows 18656 -> 18964, rows bytes 32669791 -> 33014344, deep/ files 33137689 bytes under the 36 MiB cap); every row of main byte-identical;
//   the importer is unchanged (sha bd217845). Exact values stay exact values; no regex, cap or rule changed; nothing loosened.
//   U5 54 -> 57 CSVs (19 systems x 3 languages), every system has all three languages, nothing missing. The change itself is locked in tests/unit/deep-bazi-enzh-1226.test.js.
//   No row text.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const ROOT = path.join(__dirname, "..", "..");
const TOOL = path.join(ROOT, "tools", "export-review-pack.mjs");
const load = () => import(pathToFileURL(TOOL).href);
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "review-pack-"));
const BOM = "\uFEFF";

/** a small RFC-4180 reader for the tests: array of rows of cells */
function parseCsv(text) {
  assert.equal(text.charCodeAt(0), 0xfeff, "BOM first");
  const s = text.slice(1), rows = [];
  let row = [], cell = "", q = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; continue; }
    if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\r" && s[i + 1] === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; i++; }
    else cell += c;
  }
  assert.equal(cell, "", "file ends with a row terminator");
  assert.equal(row.length, 0);
  return rows;
}

function fixture() {
  const d = tmp();
  const put = (rel, obj) => { fs.mkdirSync(path.dirname(path.join(d, rel)), { recursive: true }); fs.writeFileSync(path.join(d, rel), JSON.stringify(obj)); };
  const row = (id, o) => Object.assign({
    row_id: id, status: "draft", item_th: "ไอเทม", why: "เหตุผล, มีจุลภาค", deep_points: ["a \"q\"", "b\nline2"],
    time_hint: "เดือนหน้า", actions: ["x"], question_hooks: ["h1", "h2"],
  }, o || {});
  put("index.json", { v: 1, areas: ["overview", "love"], files: {}, orientations: { alpha: ["na"], beta: ["upright", "reversed"] } });
  const file = (system, lang, area, n, items) => put(`${system}/${lang}/${area}.json`, { v: 1, system, lang, area, rows: n, status: { draft: n }, items });
  file("alpha", "th", "overview", 1, { i1: { na: row("alpha.i1.overview.na") } });
  file("alpha", "th", "love", 1, { i1: { na: row("alpha.i1.love.na") } });
  file("alpha", "zh", "overview", 1, { i1: { na: row("alpha.i1.overview.na", { item_name: "项目", why: "原因", deep_points: ["一"], actions: [], question_hooks: [] }) } });
  file("beta", "th", "overview", 2, { i1: { upright: row("beta.i1.overview.upright"), reversed: row("beta.i1.overview.reversed") } });
  put("manifest.json", { v: 1, areas: ["overview", "love"], systems: {
    alpha: { langs: { th: { rows: 2 }, zh: { rows: 1 } } },
    beta: { langs: { th: { rows: 2 } } } } });
  return d;
}

test("U1 csvCell quoting", async () => {
  const { csvCell } = await load();
  assert.equal(csvCell("plain"), "plain");
  assert.equal(csvCell("a,b"), '"a,b"');
  assert.equal(csvCell('say "hi"'), '"say ""hi"""');
  assert.equal(csvCell("l1\nl2"), '"l1\nl2"');
  assert.equal(csvCell("l1\r\nl2"), '"l1\r\nl2"');
  assert.equal(csvCell(""), "");
  assert.equal(csvCell(undefined), "");
  assert.equal(csvCell("ไทย 中文"), "ไทย 中文");
});

test("U2 fixture: BOM, header, empty reviewer columns, numbered joins, order", async () => {
  const { exportPack, HEADER } = await load();
  const d = fixture(), o = tmp();
  await exportPack({ deepDir: d, outDir: o });
  assert.deepEqual(HEADER.slice(-3), ["ผ่าน", "แก้", "หมายเหตุ"]);
  for (const k of ["row_id", "item", "area", "why", "points", "actions", "hooks"]) assert.ok(HEADER.includes(k), k);
  const raw = fs.readFileSync(path.join(o, "deep-review-alpha-th.csv"), "utf8");
  assert.ok(raw.startsWith(BOM));
  assert.ok(!raw.slice(1).includes("\uFEFF"));
  const rows = parseCsv(raw);
  assert.deepEqual(rows[0], HEADER);
  assert.equal(rows.length, 3);
  assert.deepEqual(rows.map(r => r.length), [HEADER.length, HEADER.length, HEADER.length]);
  const ix = n => HEADER.indexOf(n);
  assert.equal(rows[1][ix("row_id")], "alpha.i1.overview.na");
  assert.equal(rows[2][ix("area")], "love");
  assert.equal(rows[1][ix("points")], '1. a "q"\n2. b\nline2');
  assert.equal(rows[1][ix("hooks")], "1. h1\n2. h2");
  assert.equal(rows[1][ix("why")], "เหตุผล, มีจุลภาค");
  for (const n of ["ผ่าน", "แก้", "หมายเหตุ"]) assert.equal(rows[1][ix(n)], "");
  const zh = parseCsv(fs.readFileSync(path.join(o, "deep-review-alpha-zh.csv"), "utf8"));
  assert.equal(zh[1][ix("item")], "项目");
  assert.equal(zh[1][ix("actions")], "");
  const beta = parseCsv(fs.readFileSync(path.join(o, "deep-review-beta-th.csv"), "utf8"));
  assert.deepEqual(beta.slice(1).map(r => r[ix("row_id")]), ["beta.i1.overview.upright", "beta.i1.overview.reversed"]);
});

test("U3 a missing language gets no file and is listed in README.txt", async () => {
  const { exportPack } = await load();
  const d = fixture(), o = tmp();
  const sum = await exportPack({ deepDir: d, outDir: o });
  const files = fs.readdirSync(o).filter(f => f.endsWith(".csv")).sort();
  assert.deepEqual(files, ["deep-review-alpha-th.csv", "deep-review-alpha-zh.csv", "deep-review-beta-th.csv"]);
  const readme = fs.readFileSync(path.join(o, "README.txt"), "utf8");
  assert.match(readme, /beta[^\n]*en/);
  assert.match(readme, /beta[^\n]*zh/);
  assert.deepEqual(sum.missing.map(m => m.system + ":" + m.lang).sort(), ["alpha:en", "beta:en", "beta:zh"]);
  assert.equal(sum.totalRows, 5);
});

test("U4 deterministic", async () => {
  const { exportPack } = await load();
  const d = fixture(), a = tmp(), b = tmp();
  await exportPack({ deepDir: d, outDir: a });
  await exportPack({ deepDir: d, outDir: b });
  for (const f of fs.readdirSync(a)) assert.deepEqual(fs.readFileSync(path.join(a, f)), fs.readFileSync(path.join(b, f)), f);
});

test("U5 real deep/: 54 CSVs, rows equal the manifest per system x language", async () => {
  const { exportPack } = await load();
  const o = tmp();
  const sum = await exportPack({ deepDir: path.join(ROOT, "deep"), outDir: o });
  const man = JSON.parse(fs.readFileSync(path.join(ROOT, "deep", "manifest.json"), "utf8"));
  const idx = JSON.parse(fs.readFileSync(path.join(ROOT, "deep", "index.json"), "utf8"));
  const systems = Object.keys(man.systems);
  assert.equal(systems.length, 19); // relock1 (lane C): + bazi, Thai only; relock2: th / en / zh
  assert.deepEqual(Object.keys(idx.files).sort(), systems.slice().sort());
  const csvs = fs.readdirSync(o).filter(f => f.endsWith(".csv"));
  assert.equal(csvs.length, 57); // relock1 (lane C): 18 systems x 3 + bazi x 1; relock2: 19 systems x 3
  let total = 0;
  for (const s of systems) for (const l of ["th", "en", "zh"]) { // relock2: bazi has th / en / zh
    const want = man.systems[s].langs[l].rows;
    const rows = parseCsv(fs.readFileSync(path.join(o, `deep-review-${s}-${l}.csv`), "utf8"));
    assert.equal(rows.length - 1, want, `${s} ${l}`);
    assert.equal(new Set(rows.slice(1).map(r => r[0])).size, want, `${s} ${l} row ids unique`);
    total += want;
  }
  assert.equal(total, sum.totalRows);
  assert.deepEqual(sum.missing, []); // relock1 (lane C): bazi was Thai only (missing en, zh); relock2: nothing missing again
});

test("U6 dependency-free, no browser, default output outside the repo", () => {
  const src = fs.readFileSync(TOOL, "utf8");
  const imports = [...src.matchAll(/(?:from\s+|import\()\s*["']([^"']+)["']/g)].map(m => m[1]);
  assert.ok(imports.length > 0);
  for (const i of imports) assert.match(i, /^node:/, i);
  assert.ok(!/playwright|cdp\.mjs|puppeteer/.test(src));
  assert.match(src, /Desktop/);
  assert.ok(src.split("\n").every(l => l.length <= 200));
});
