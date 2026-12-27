#!/usr/bin/env node
// tools/omr-intake.mjs — NUMBERS ONLY on the owner's real X-sheet photos in ~/LENSIQ-field/intake/omr/ (README-TH.md there:
// no agent opens or views a photo, nothing is sent anywhere). Each photo is converted on this Mac with macOS `sips` into a
// private temp folder (BMP, longest side 2400 px — the size omr.js reads an uploaded photo at), read with lensiq-omr.js exactly as omr.js does
// (toGray -> read(gray, w, h, layout, {cancel})), and deleted at once. Only counts are printed: no image, no crop, no row
// content, no student number.
// The sheet format is found from the printed format / exam code: the 5 printed forms of the README are tried in turn
// (20q 4ch th blackout 0101, 40q 5ch en blackout 2207, 60q 4ch th blackout 3150, 100q 5ch th blackout 4011, 100q 4ch num
// none 0518), then the 5 pilot forms (FORMS_PILOT: the same formats with the pen / 2B line and the "ไม่ตอบ" box, own exam
// codes; tools/omr-x-templates.mjs prints them).
// KEY.csv: sheet_file,q1,q2,... with ก-จ / A-E / 1-5; '?' = made ambiguous on purpose (must be flagged); empty = left
// blank; 'ไม่ตอบ' = the student marked the no-answer box (a clear row: read as no answer, unflagged); 'ก/ข' (several) = must
// be flagged. Optional column 'ink' (pen | pencil | mixed); else SOURCES.csv 'note' is searched
// for pen / pencil / ปากกา / ดินสอ; otherwise "unknown".
// Per row: flagged = multi / unsure or a refused sheet; silent = must-flag row not flagged, or a clear row read wrong and
// not flagged. Flag rate = flagged rows / all rows; extra flags = flagged clear rows / clear rows (relock1 definitions).
// Empty rows: today's reader flags every empty row (it cannot tell an empty box from a very light mark), so they are
// reported apart: "extra flags" are counted over the NON-EMPTY clear rows (the <= 10 % line) and the all-rows flag rate
// and the empty-row flags are printed next to it, so both numbers are visible.
// An 8-bit RGB PNG is decoded directly (no sips needed; the unit test uses this); any other photo goes through sips.
//   node tools/omr-intake.mjs [--dir ~/LENSIQ-field/intake/omr] [--json <out.json>]
//   exit 0 = measured, 0 silent · 1 = measured, silent rows found · 2 = nothing to measure (no KEY.csv / no keyed photo)
//        3 = the script failed (error printed; no number is valid)
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { decodePngRgb } from "./omr-x-eval.mjs";

const require = createRequire(import.meta.url);
const O = require("../lensiq-omr.js");
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const DIR = resolve((arg("--dir") || join(homedir(), "LENSIQ-field", "intake", "omr")).replace(/^~(?=\/)/, homedir()));
export const FORMS = [
  { n: 20, choices: 4, labels: "th", cancel: "blackout", examCode: 101 }, { n: 40, choices: 5, labels: "en", cancel: "blackout", examCode: 2207 },
  { n: 60, choices: 4, labels: "th", cancel: "blackout", examCode: 3150 }, { n: 100, choices: 5, labels: "th", cancel: "blackout", examCode: 4011 },
  { n: 100, choices: 4, labels: "num", cancel: "none", examCode: 518 }];
// S68 (owner entry 207): the pilot prints. Same five formats with the "no answer" box (no room for it on 100 x 5) and their own
// exam codes, so a sheet of the earlier prints is never read with the pilot layout or the other way round.
export const FORMS_PILOT = [102, 2208, 3151, 4012, 519].map((examCode, i) =>
  Object.assign({}, FORMS[i], { examCode, noAnswer: !(FORMS[i].n === 100 && FORMS[i].choices === 5) }));
/** longest side of a measured photo = what omr.js reads an uploaded X-sheet photo at */
export const PHOTO_SIDE = 2400;
const LETTERS = { th: ["ก", "ข", "ค", "ง", "จ"], en: ["A", "B", "C", "D", "E"], num: ["1", "2", "3", "4", "5"] };

/** BMP (24 / 32 bit, uncompressed or bitfields) -> RGBA */
export function decodeBmp(buf) {
  if (buf.toString("ascii", 0, 2) !== "BM") throw new Error("not a BMP");
  const off = buf.readUInt32LE(10), w = buf.readInt32LE(18), hRaw = buf.readInt32LE(22), bpp = buf.readUInt16LE(28), h = Math.abs(hRaw);
  if (bpp !== 24 && bpp !== 32) throw new Error("BMP bpp " + bpp);
  const stride = Math.ceil(w * bpp / 32) * 4, rgba = new Uint8ClampedArray(w * h * 4), bp = bpp / 8;
  for (let y = 0; y < h; y++) {
    const row = off + (hRaw > 0 ? h - 1 - y : y) * stride;
    for (let x = 0; x < w; x++) { const s = row + x * bp, d = (y * w + x) * 4; rgba[d] = buf[s + 2]; rgba[d + 1] = buf[s + 1]; rgba[d + 2] = buf[s]; rgba[d + 3] = 255; }
  }
  return { rgba, w, h };
}
export function parseCsv(text) {
  const rows = [];
  for (const line of text.split(/\r?\n/)) { if (!line.trim()) continue; const out = []; let cur = "", q = false;
    for (let i = 0; i < line.length; i++) { const ch = line[i]; if (q) { if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
      else if (ch === '"') q = true; else if (ch === ",") { out.push(cur.trim()); cur = ""; } else cur += ch; }
    out.push(cur.trim()); rows.push(out); }
  return rows;
}
/** truth of one key cell for a form: {m, amb} (+ none: the no-answer box is marked) or null when unknown */
export function truthOf(cell, labels) {
  const v = String(cell == null ? "" : cell).trim();
  if (v === "?") return { m: null, amb: true };
  if (v === "ไม่ตอบ") return { m: [], amb: false, none: true };
  if (v === "" || v === "-") return { m: [], amb: false };
  const parts = v.split(/[/|;\s]+/).filter(Boolean), L = LETTERS[labels];
  const m = parts.map(p => { const i = L.indexOf(p.toUpperCase()); return i >= 0 ? i : L.indexOf(p); });
  if (m.some(i => i < 0)) return null;
  return m.length > 1 ? { m: m.sort((a, b) => a - b), amb: true } : { m, amb: false };
}
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
const acc = () => ({ sheets: 0, refused: 0, rows: 0, flagged: 0, clear: 0, clearFl: 0, empty: 0, emptyFl: 0, amb: 0, ambFl: 0, silent: 0, unknownKey: 0 });
/** RGBA of one photo: 8-bit RGB PNG directly, anything else through macOS sips (BMP, longest side PHOTO_SIDE) in tmp */
export function loadPhoto(path, tmp, k) {
  if (/\.png$/i.test(path)) { try { return decodePngRgb(readFileSync(path)); } catch { /* not 8-bit RGB: sips below */ } }
  const out = join(tmp, `p${k}.bmp`);
  execFileSync("sips", ["-s", "format", "bmp", "-Z", String(PHOTO_SIDE), path, "--out", out], { stdio: "ignore" });
  try { return decodeBmp(readFileSync(out)); } finally { rmSync(out, { force: true }); }
}

export function measure(dir) {
  if (!existsSync(join(dir, "KEY.csv"))) return null;
  const key = parseCsv(readFileSync(join(dir, "KEY.csv"), "utf8")), head = key[0] || [], body = key.slice(1).filter(r => r[0] && !r[0].startsWith("#"));
  const inkCol = head.indexOf("ink"), qCols = head.map((h, i) => [h, i]).filter(([h]) => /^q\d+$/.test(h)).map(([h, i]) => [+h.slice(1) - 1, i]);
  const src = existsSync(join(dir, "SOURCES.csv")) ? parseCsv(readFileSync(join(dir, "SOURCES.csv"), "utf8")).slice(1) : [];
  const inkOf = (file, row) => { const v = inkCol >= 0 ? String(row[inkCol] || "").toLowerCase() : ""; if (v) return v;
    const s = src.find(r => r[0] === file), n = s ? String(s[3] || "").toLowerCase() : "";
    return /pencil|ดินสอ/.test(n) && /pen\b|ปากกา/.test(n) ? "mixed" : /pencil|ดินสอ/.test(n) ? "pencil" : /pen\b|ปากกา/.test(n) ? "pen" : "unknown"; };
  const photos = readdirSync(dir).filter(f => /\.(jpe?g|png|heic|tiff?)$/i.test(f)).sort();
  // noVouch (S63b): read sheets whose photo cannot vouch for a 2B mark (refused "retake" once that switch is on), and the
  // silent rows found on them, so both numbers (switch off / on) can be told apart
  const res = { photos: photos.length, keyed: 0, all: acc(), by: {}, why: {}, perPhoto: [], noVouch: 0, noVouchSilent: 0 };
  if (!photos.length) return res;
  const tmp = mkdtempSync(join(tmpdir(), "omr-intake-"));
  try {
    photos.forEach((file, k) => {
      const row = body.find(r => r[0] === file); if (!row) return;
      res.keyed++;
      const { rgba, w, h } = loadPhoto(join(dir, file), tmp, k);
      const gray = O.toGray(rgba, w, h);
      let r = null, form = null;
      for (const f of FORMS.concat(FORMS_PILOT)) {
        const L = O.layout({ kind: "box", n: f.n, choices: f.choices, idDigits: 5, labels: f.labels, examCode: f.examCode, noAnswer: !!(/** @type {any} */ (f).noAnswer) });
        const x = O.read(gray, w, h, L, { cancel: f.cancel });
        if (x && x.ok && x.code.match && x.code.examMatch !== false) { r = x; form = f; break; }
        if (!r || (x && x.ok) || (!r.ok && r.why === "format")) r = x; // another form's layout says "format": keep the real reason
      }
      const ink = inkOf(file, row), one = Object.assign(acc(), { file, ink }), A = [res.all, res.by[ink] = res.by[ink] || acc(), one];
      const refused = !form ? (r && !r.ok ? r.why : "format") : null;
      if (refused) one.why = refused;
      const nv = !refused && !!(r.quality && r.quality.vouch), before = res.all.silent;
      if (nv) { res.noVouch++; one.noVouch = true; }
      res.perPhoto.push(one);
      for (const X of A) { X.sheets++; if (refused) X.refused++; }
      if (refused) res.why[refused] = (res.why[refused] || 0) + 1;
      const n = form ? form.n : Math.max(0, ...qCols.map(([q]) => q + 1));
      for (const [q, ci] of qCols) {
        if (q >= n) continue;
        const t = truthOf(row[ci], form ? form.labels : "th");
        if (!t) { for (const X of A) X.unknownKey++; continue; }
        const fl = !!refused || r.flags[q] === "multi" || r.flags[q] === "unsure";
        const ok = !refused && t.m && same(r.marks[q], t.m);
        for (const X of A) {
          X.rows++; if (fl) X.flagged++;
          if (t.amb) { X.amb++; if (fl) X.ambFl++; else X.silent++; }
          else { X.clear++; if (fl) X.clearFl++; else if (!ok) X.silent++; if (!t.m.length && !t.none) { X.empty++; if (fl) X.emptyFl++; } }
        }
      }
      if (nv) res.noVouchSilent += res.all.silent - before;
    });
  } finally { rmSync(tmp, { recursive: true, force: true }); }
  return res;
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname)) {
  let res;
  try { res = measure(DIR); } catch (e) { console.error("omr-intake: FAILED — " + String(/** @type {any} */ (e).message || e)); process.exit(3); }
  if (!res) { console.log("omr-intake: no KEY.csv"); process.exit(2); }
  if (!res.photos || !res.keyed) { console.log(`omr-intake: ${res.photos} photo(s), ${res.keyed} with a KEY.csv row — nothing to measure yet`); process.exit(2); }
  const pct = (k, n) => n ? (100 * k / n).toFixed(1) + " %" : "—";
  for (const [name, X] of [["ALL", res.all], ...Object.entries(res.by)]) {
    console.log(`${name}: sheets ${X.sheets} (refused ${X.refused}), rows ${X.rows}, SILENT ${X.silent}, must-flag rows flagged ${X.ambFl}/${X.amb}, ` +
      `flag rate (all rows) ${pct(X.flagged, X.rows)} (${X.flagged}/${X.rows}), extra flags on non-empty clear rows ${pct(X.clearFl - X.emptyFl, X.clear - X.empty)} ` +
      `(${X.clearFl - X.emptyFl}/${X.clear - X.empty}) — <= 10 %: ${X.clear - X.empty && (X.clearFl - X.emptyFl) / (X.clear - X.empty) <= 0.10 ? "yes" : "no"}, ` +
      `empty rows flagged ${X.emptyFl}/${X.empty}, extra flags on all clear rows ${pct(X.clearFl, X.clear)}` +
      (X.unknownKey ? `, key cells not understood ${X.unknownKey}` : ""));
  }
  if (Object.keys(res.why).length) console.log("refused: " + JSON.stringify(res.why));
  console.log(`read sheets whose photo cannot vouch for a 2B mark (refused "retake" when that switch is on): ${res.noVouch}, ` +
    `silent rows on them ${res.noVouchSilent}`);
  if (arg("--json")) writeFileSync(resolve(arg("--json")), JSON.stringify(res, null, 1) + "\n");
  process.exit(res.all.silent ? 1 : 0);
}
