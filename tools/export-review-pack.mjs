#!/usr/bin/env node
// tools/export-review-pack.mjs — expert-review pack (slot S62, owner entry 200 item 2): export every deep reading row
// (deep/<system>/<lang>/<area>.json) as one CSV per system x language, for a human expert to mark ผ่าน / แก้ / หมายเหตุ.
//   node tools/export-review-pack.mjs [OUT_DIR] [--deep DIR] [--html-dir DIR]
// OUT_DIR defaults to ~/Desktop/review. Files: deep-review-<system>-<lang>.csv (UTF-8 with BOM, CRLF rows, RFC 4180 quoting;
// list cells numbered "1. ...\n2. ..."), README.txt (counts, languages a system lacks). A system without a language gets no
// file for it (nothing is invented). --html-dir also writes deep-review-<system>.html (print-styled, TH / EN / ZH sections) for
// a PDF print step done outside this tool. Pure Node, no dependency, no network, deterministic (no timestamps).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const LANGS = ["th", "en", "zh"];
export const HEADER = ["row_id", "item", "item_th", "area", "orientation", "why", "points", "actions", "hooks", "time_hint", "status",
  "ผ่าน", "แก้", "หมายเหตุ"];
const BOM = "\uFEFF";

/** one CSV cell: quoted only when it holds a comma, quote, CR or LF; quotes doubled */
export function csvCell(v) {
  const s = v == null ? "" : String(v);
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
const csvLine = cells => cells.map(csvCell).join(",") + "\r\n";
const numbered = a => (Array.isArray(a) ? a : []).map((t, i) => `${i + 1}. ${t}`).join("\n");
const readJson = p => JSON.parse(readFileSync(p, "utf8"));

/** records of one system x language in file order: areas as the index lists them, items as the file lists them */
function recordsOf(deepDir, system, lang, areas, orients) {
  const out = [];
  for (const area of areas) {
    const p = join(deepDir, system, lang, area + ".json");
    if (!existsSync(p)) continue;
    const j = readJson(p);
    for (const itemKey of Object.keys(j.items || {})) {
      const byO = j.items[itemKey];
      const keys = Object.keys(byO).sort((a, b) => (orients.indexOf(a) + 1 || 99) - (orients.indexOf(b) + 1 || 99));
      for (const o of keys) {
        const r = byO[o];
        out.push({ row_id: r.row_id, item: r.item_name || r.item_th || "", item_th: r.item_th || "", area, orientation: o === "na" ? "" : o,
          why: r.why || "", points: numbered(r.deep_points), actions: numbered(r.actions), hooks: numbered(r.question_hooks),
          time_hint: r.time_hint || "", status: r.status || "" });
      }
    }
  }
  return out;
}

const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const LABEL = { th: "ภาษาไทย (TH)", en: "English (EN, draft)", zh: "中文 (ZH, draft)" };
const CSS = `@page{size:A4;margin:14mm 12mm}body{font:10pt/1.45 "Thonburi","Ayuthaya","PingFang SC","Helvetica Neue",Arial,sans-serif;color:#111}
h1{font-size:18pt;margin:0 0 4pt}h2{font-size:14pt;margin:14pt 0 4pt;border-bottom:1.5pt solid #333;page-break-before:always}
h2:first-of-type{page-break-before:avoid}h3{font-size:11pt;margin:10pt 0 2pt;color:#234}
.r{border-top:.5pt solid #999;padding:4pt 0;page-break-inside:avoid}.id{font:8pt Menlo,monospace;color:#555}.b{font-weight:bold}
ol,ul{margin:2pt 0 2pt 16pt;padding:0}.k{color:#555}.t{font-size:9pt;color:#555}`;

function htmlOf(system, byLang) {
  const parts = [`<!doctype html><html lang="th"><head><meta charset="utf-8"><title>deep-review-${esc(system)}</title><style>${CSS}</style></head><body>`,
    `<h1>deep-review-${esc(system)}</h1>`,
    `<p class="t">${LANGS.filter(l => byLang[l]).map(l => LABEL[l] + " " + byLang[l].length + " rows").join(" · ")}</p>`];
  const li = x => `<li>${esc(x.replace(/^\d+\. /, ""))}</li>`;
  const list = (t, a) => (a ? `<div><span class="k">${t}</span><ol>${a.split("\n").map(li).join("")}</ol></div>` : "");
  for (const lang of LANGS) {
    if (!byLang[lang]) continue;
    parts.push(`<h2>${LABEL[lang]}</h2>`);
    let area = null;
    for (const r of byLang[lang]) {
      if (r.area !== area) { area = r.area; parts.push(`<h3>${esc(area)}</h3>`); }
      const ori = r.orientation ? " (" + esc(r.orientation) + ")" : "";
      parts.push(`<div class="r"><div class="id">${esc(r.row_id)}</div><div class="b">${esc(r.item)}${ori}</div>`,
        `<div>${esc(r.why)}</div>${list("points", r.points)}${list("actions", r.actions)}${list("hooks", r.hooks)}`,
        r.time_hint ? `<div class="t">${esc(r.time_hint)}</div>` : "", "</div>");
    }
  }
  parts.push("</body></html>\n");
  return parts.join("\n");
}

/** write the pack. Returns { files, rows: {system: {lang: n}}, totalRows, missing: [{system, lang}] } */
export async function exportPack({ deepDir, outDir, htmlDir } = {}) {
  deepDir = resolve(deepDir || join(dirname(fileURLToPath(import.meta.url)), "..", "deep"));
  outDir = resolve(outDir || join(homedir(), "Desktop", "review"));
  mkdirSync(outDir, { recursive: true });
  if (htmlDir) mkdirSync(htmlDir, { recursive: true });
  const index = readJson(join(deepDir, "index.json"));
  const manifest = readJson(join(deepDir, "manifest.json"));
  const systems = Object.keys(manifest.systems);
  const areas = index.areas || manifest.areas;
  const files = [], rows = {}, missing = [];
  let totalRows = 0;
  for (const system of systems) {
    rows[system] = {};
    const byLang = {};
    for (const lang of LANGS) {
      const recs = existsSync(join(deepDir, system, lang)) ? recordsOf(deepDir, system, lang, areas, (index.orientations || {})[system] || []) : [];
      if (!recs.length) { missing.push({ system, lang }); continue; }
      byLang[lang] = recs;
      rows[system][lang] = recs.length;
      totalRows += recs.length;
      const name = `deep-review-${system}-${lang}.csv`;
      writeFileSync(join(outDir, name), BOM + csvLine(HEADER) + recs.map(r => csvLine(HEADER.map(h => r[h] ?? ""))).join(""));
      files.push(name);
    }
    if (htmlDir && Object.keys(byLang).length) writeFileSync(join(htmlDir, `deep-review-${system}.html`), htmlOf(system, byLang));
  }
  const lines = ["Expert review pack", "", `systems: ${systems.length}   CSV files: ${files.length}   rows: ${totalRows}`, "",
    "system / rows by language (TH EN ZH)"];
  for (const s of systems) lines.push(`  ${s}: ${LANGS.map(l => `${l}=${rows[s][l] ?? "-"}`).join("  ")}`);
  lines.push("", "languages a system lacks on main (no file written):");
  lines.push(...(missing.length ? missing.map(m => `  ${m.system}: ${m.lang}`) : ["  none"]));
  writeFileSync(join(outDir, "README.txt"), lines.join("\n") + "\n");
  return { files, rows, totalRows, missing };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), opt = n => { const i = a.indexOf(n); return i < 0 ? undefined : a.splice(i, 2)[1]; };
  const deepDir = opt("--deep"), htmlDir = opt("--html-dir");
  const sum = await exportPack({ deepDir, htmlDir, outDir: a[0] });
  console.log(`wrote ${sum.files.length} CSV files, ${sum.totalRows} rows; missing ${sum.missing.length}`);
}
