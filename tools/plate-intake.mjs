#!/usr/bin/env node
// tools/plate-intake.mjs — B2 ผ่านไว (licence-plate gate): intake report for the owner's plate photos. Reads the folder
// ~/LENSIQ-field/intake/plates (photos + plates-photo-labels.csv + SOURCES.csv) and prints ONLY aggregate numbers: how many
// photos, how many per capture condition against the target for ~100 photos, image-size bands, how many licence / consent
// lines, and with --score the score of the shipped auto-read path (tools/plate-field-eval.mjs, headless Chrome, numbers only).
// It never prints a file name, a plate text or the folder path, never copies, writes or uploads a photo, never uses the network.
//
//   node tools/plate-intake.mjs [--dir DIR] [--labels CSV] [--score] [--synthetic N] [--max-side PX] [--json]
//
//   --dir DIR     photo folder (default ~/LENSIQ-field/intake/plates); outside the repo (or under field-data/)
//   --labels CSV  labelling sheet (default DIR/plates-photo-labels.csv; template docs/field-pilot/plates-photo-labels.csv).
//                 Optional extra column "conditions": tags separated by ; , e.g. "night;4m;rain;side-angle". Without the column
//                 the category (night, moto, none) is the only condition read.
//   --score       also run the shipped auto-read path on the labelled photos (needs Chrome, disk >= 5 GB, load < 6)
//   --synthetic N synthetic demo-set column of plate-field-eval (default 0 = skip; the intake report is about real photos)
// Condition tags: day night rain backlight side-angle 2m 3m 4m 5m dirty (bent) moto leading-digit none, plus special-red
// special-green special-yellow special-graphic (no target). Exit codes: 0 ok, 2 usage / folder error.
import { closeSync, existsSync, openSync, readFileSync, readSync, readdirSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { extname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import * as PFE from "./plate-field-eval.mjs";

export const DEFAULT_DIR_REL = "LENSIQ-field/intake/plates";
/** photos wanted per condition for a ~100-photo set (a photo can carry several tags, so the numbers overlap) */
export const TARGETS = { day: 40, night: 25, rain: 8, backlight: 8, "side-angle": 10, "2m": 10, "3m": 10, "4m": 10, "5m": 10, dirty: 5, moto: 12, "leading-digit": 10, none: 15 };
export const KNOWN_TAGS = new Set([...Object.keys(TARGETS), "bent", "special-red", "special-green", "special-yellow", "special-graphic"]);
const PHOTO_EXT = new Set([".jpg", ".jpeg", ".png", ".webp"]);
const HEAD_BYTES = 262144;

export function parseArgs(argv, env = process.env) {
  const a = { dir: join(env.HOME || homedir(), DEFAULT_DIR_REL), labels: null, score: false, json: false, synthetic: 0, maxSide: 1920 };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i], v = () => { if (argv[i + 1] == null || argv[i + 1].startsWith("--")) throw new Error(`${k} needs a value`); return argv[++i]; };
    if (k === "--dir") a.dir = v();
    else if (k === "--labels") a.labels = v();
    else if (k === "--score") a.score = true;
    else if (k === "--json") a.json = true;
    else if (k === "--synthetic") a.synthetic = parseInt(v(), 10);
    else if (k === "--max-side") a.maxSide = parseInt(v(), 10);
    else throw new Error(`unknown argument ${k}`);
  }
  if (!(a.synthetic >= 0)) throw new Error("--synthetic must be 0 or more");
  if (!(a.maxSide >= 320)) throw new Error("--max-side must be at least 320");
  a.dir = resolve(a.dir);
  a.labels = resolve(a.labels || join(a.dir, "plates-photo-labels.csv"));
  return a;
}

/** width and height from the first bytes of a PNG / JPEG / WebP, or null (HEIC and junk give null) */
export function imageSize(buf) {
  const b = Buffer.from(buf || []);
  if (b.length >= 24 && b.readUInt32BE(0) === 0x89504e47 && b.toString("latin1", 12, 16) === "IHDR") return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  if (b.length >= 4 && b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) { i++; continue; }
      const m = b[i + 1];
      if (m === 0xff) { i++; continue; }
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) };
      if (m === 0xd8 || (m >= 0xd0 && m <= 0xd7) || m === 0x01) { i += 2; continue; }
      i += 2 + b.readUInt16BE(i + 2);
    }
    return null;
  }
  if (b.length >= 30 && b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") {
    const t = b.toString("latin1", 12, 16);
    if (t === "VP8X") return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
    if (t === "VP8 ") return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
    if (t === "VP8L") { const n = b.readUInt32LE(21); return { w: 1 + (n & 0x3fff), h: 1 + ((n >> 14) & 0x3fff) }; }
  }
  return null;
}
/** long side: small < 1280 px, hd 1280-2559, large >= 2560 (a plate 3 m away needs the pixels) */
export function sizeBand(s) {
  if (!s) return "unknown";
  const m = Math.max(s.w, s.h);
  return m < 1280 ? "small" : m < 2560 ? "hd" : "large";
}

/** labelling sheet -> one row per photo: {file, cat, tags: Set, unknown: [lower-case tags that are not known]} (EXAMPLE and # rows skipped) */
export function readConditions(text) {
  const rows = PFE.parseCsv(text);
  if (!rows.length) return [];
  const head = rows[0].map(h => h.trim().toLowerCase()), col = k => head.indexOf(k);
  if (col("file") < 0 || col("category") < 0) return [];
  const byFile = new Map();
  for (const r of rows.slice(1)) {
    const file = String(r[col("file")] || "").trim(), cat = String(r[col("category")] || "").trim().toLowerCase();
    if (!file || file.startsWith("#") || /^EXAMPLE/i.test(file) || cat === "ignore") continue;
    const p = byFile.get(file) || { file, cat, tags: new Set(), unknown: [] };
    byFile.set(file, p);
    if (cat === "night" || cat === "moto" || cat === "none") p.tags.add(cat);
    const c = col("conditions");
    for (const t0 of c >= 0 ? String(r[c] || "").split(/[;,|]/) : []) {
      const t = t0.trim().toLowerCase();
      if (!t) continue;
      if (!KNOWN_TAGS.has(t)) { if (!p.unknown.includes(t)) p.unknown.push(t); continue; }
      p.tags.add(t === "bent" ? "dirty" : t);
    }
  }
  return [...byFile.values()];
}
/** rows of readConditions -> {photos, byTag, byCategory, unknownTags, gaps: [{tag, have, need}]} (numbers only) */
export function coverage(rows) {
  const byTag = {}, byCategory = {};
  let unknownTags = 0;
  for (const r of rows) {
    byCategory[r.cat] = (byCategory[r.cat] || 0) + 1;
    for (const t of r.tags) byTag[t] = (byTag[t] || 0) + 1;
    unknownTags += r.unknown.length;
  }
  const gaps = Object.entries(TARGETS).map(([tag, need]) => ({ tag, have: byTag[tag] || 0, need })).filter(g => g.have < g.need);
  return { photos: rows.length, byTag, byCategory, unknownTags, gaps };
}

const norm = s => String(s).replace(/[\s\-.]/g, "");
/** refuse output that holds a file name or a plate text (spacing and dashes ignored) */
export function assertNoLeak(text, files = [], plates = []) {
  const t = String(text), tn = norm(t);
  for (const f of files) if (f && t.includes(f)) throw new Error("plate-intake: output leak (a file name) refused");
  for (const p of plates) if (p && norm(p).length >= 4 && tn.includes(norm(p))) throw new Error("plate-intake: output leak (a plate text) refused");
}

function headOf(file) {
  const fd = openSync(file, "r");
  try { const b = Buffer.alloc(HEAD_BYTES), n = readSync(fd, b, 0, HEAD_BYTES, 0); return b.subarray(0, n); } finally { closeSync(fd); }
}

function scoreOf(out) {
  const S = out.summary || {}, all = S["all plates"] || null;
  const pick = s => ({ photos: s.photos, det: s.det, exact: s.after.exact, tapsNeeded: s.tapsNeeded, falseAuto: s.after.false, wrongAuto: s.after.wrong });
  const byCat = {};
  for (const [k, s] of Object.entries(S)) if (k !== "all plates" && k !== "none") byCat[k] = pick(s);
  const unmeasured = Object.entries(byCat).filter(([, s]) => s.photos < 20).map(([k]) => k);
  return { photos: out.n, all: all ? pick(all) : null, none: S.none ? { photos: S.none.photos, falseAuto: S.none.after.false } : null, byCat, unmeasured,
    undecodable: out.failed.length };
}

/**
 * the whole intake. o.evaluate(items, opts) is the browser step of plate-field-eval (injected by the unit test).
 * @returns aggregate numbers only
 */
export async function run(a, o = {}) {
  PFE.checkDir(a.dir, o.root);
  if (!existsSync(a.dir)) throw new Error("photo folder not found (create ~/LENSIQ-field/intake/plates and put the photos + plates-photo-labels.csv there)");
  const names = readdirSync(a.dir).filter(f => statSync(join(a.dir, f)).isFile());
  const photos = names.filter(f => PHOTO_EXT.has(extname(f).toLowerCase())), heicLike = names.filter(f => PFE.CONVERT.has(extname(f).toLowerCase()));
  const sizeBands = { small: 0, hd: 0, large: 0, unknown: 0 };
  for (const f of photos) { try { sizeBands[sizeBand(imageSize(headOf(join(a.dir, f))))]++; } catch { sizeBands.unknown++; } }
  let sources = { rows: 0, withLicence: 0 };
  const sp = join(a.dir, "SOURCES.csv");
  if (existsSync(sp)) {
    const r = PFE.parseCsv(readFileSync(sp, "utf8")), h = (r[0] || []).map(x => x.trim().toLowerCase()), c = h.indexOf("licence_or_consent");
    const body = r.slice(1);
    sources = { rows: body.length, withLicence: c < 0 ? 0 : body.filter(x => String(x[c] || "").trim()).length };
  }
  let rows = [], labelErrors = 0, labelSheet = false, labelFiles = [], plates = [];
  if (existsSync(a.labels)) {
    labelSheet = true;
    const text = readFileSync(a.labels, "utf8");
    PFE.checkLabels(a.labels, text, o.root);
    const parsed = PFE.parseLabels(text);
    labelErrors = parsed.errors.length;
    rows = readConditions(text);
    labelFiles = rows.map(r => r.file);
    plates = [...parsed.photos.values()].flatMap(p => p.plates.map(x => x.text).filter(Boolean));
  }
  const have = new Set([...photos, ...heicLike]);
  const present = rows.filter(r => have.has(r.file));
  const rep = { photos: photos.length, heic: heicLike.length, sizeBands, sources, labelSheet, labelErrors, labelledRows: present.length,
    labelledMissingFile: rows.length - present.length, unlabelled: photos.filter(f => !labelFiles.includes(f)).length,
    coverage: coverage(present), score: null };
  if (a.score) {
    if (!labelSheet) throw new Error("--score needs the labelling sheet (plates-photo-labels.csv)");
    if (labelErrors) throw new Error(`--score: the labelling sheet has ${labelErrors} error line(s); run without --score to see the counts, fix the sheet first`);
    const runEval = o.runEval || PFE.run;
    let out;
    try { out = await runEval({ dir: a.dir, labels: a.labels, source: "field (owner photos)", split: "all", synthetic: a.synthetic, seed: null, maxSide: a.maxSide, detModel: null },
      { evaluate: o.evaluate, root: o.root }); } catch (e) {
      let m = String(e && e.message || e);
      for (const f of [...names, ...labelFiles]) if (f) m = m.split(f).join("<file>");
      for (const p of plates) m = m.split(p).join("<plate>");
      throw new Error("score run failed: " + m.split("\n")[0].slice(0, 160));
    }
    rep.score = scoreOf(out);
  }
  assertNoLeak(JSON.stringify(rep), names, plates);
  return rep;
}

const pct = w => (w && w.p != null ? `${w.x}/${w.n} ${(w.p * 100).toFixed(0)}% (lower bound ${(w.lo * 100).toFixed(0)}%)` : "n/a");
export function formatReport(r) {
  const L = [], c = r.coverage;
  L.push("LENSIQ plate intake (numbers only; no file name, no plate text, nothing copied)");
  L.push(`photos decodable: ${r.photos} · HEIC / RAW (convert to JPEG first): ${r.heic}`
    + ` · size bands small ${r.sizeBands.small} / hd ${r.sizeBands.hd} / large ${r.sizeBands.large} / unknown ${r.sizeBands.unknown}`);
  const sheet = r.labelSheet ? "found" : "NOT found (copy docs/field-pilot/plates-photo-labels.csv next to the photos)";
  L.push(`labelling sheet: ${sheet} · line errors ${r.labelErrors} · labelled photos in folder ${r.labelledRows}`
    + ` · labelled but file missing ${r.labelledMissingFile} · photos without a label ${r.unlabelled}`);
  L.push(`licence / consent lines in the source sheet: ${r.sources.withLicence} of ${r.sources.rows} rows filled`);
  L.push(`coverage vs the ~100-photo target (photo can carry several tags): ${c.photos} labelled photos, ${c.unknownTags} unknown tag(s)`);
  for (const [tag, need] of Object.entries(TARGETS)) {
    const have = c.byTag[tag] || 0;
    L.push(`  ${tag.padEnd(14)} ${String(have).padStart(3)} / ${need}${have >= need ? "  ok" : "  need " + (need - have) + " more"}`);
  }
  if (r.score) {
    const s = r.score, a = s.all;
    L.push(`score of the shipped auto-read path on ${s.photos} labelled photos (${s.undecodable} could not be decoded and are left out)`);
    if (a) L.push(`  all plates: exact auto-read ${pct(a.exact)} · detection ${pct(a.det)} · taps needed ${pct(a.tapsNeeded)} · false auto-reads ${a.falseAuto} · wrong auto-reads ${a.wrongAuto}`);
    for (const [k, v] of Object.entries(s.byCat)) L.push(`  ${k.padEnd(8)} photos ${v.photos} · exact ${pct(v.exact)} · taps ${pct(v.tapsNeeded)}`);
    if (s.none) L.push(`  no-plate photos ${s.none.photos}: false auto-reads ${s.none.falseAuto}`);
    if (s.unmeasured.length) L.push(`  UNMEASURED (fewer than 20 photos, no claim): ${s.unmeasured.join(", ")}`);
  } else L.push("score: not run (add --score; needs Chrome, disk >= 5 GB, load < 6)");
  return L.join("\n");
}

async function main() {
  let a;
  try { a = parseArgs(process.argv.slice(2)); } catch (e) {
    console.error(`plate-intake: ${e.message}\nusage: node tools/plate-intake.mjs [--dir DIR] [--labels CSV] [--score] [--synthetic N] [--max-side PX] [--json]`);
    return 2;
  }
  try {
    const rep = await run(a);
    console.log(a.json ? JSON.stringify(rep, null, 1) : formatReport(rep));
    return 0;
  } catch (e) { console.error("plate-intake:", e && e.message || e); return 2; }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = await main();
