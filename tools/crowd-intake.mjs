#!/usr/bin/env node
// tools/crowd-intake.mjs — B3 นับไว (crowd count): intake report for the owner's crowd photos. Reads the folder
// ~/LENSIQ-field/intake/crowd (photos + COUNTS.csv with the hand count + SOURCES.csv) and prints ONLY aggregate numbers: how many
// photos, how many per density band and per capture condition against the target for 20-30 photos, image-size bands, how many
// licence / consent lines, and with --score the count error of the SHIPPED crowd.html detector (the same scripts and options as
// the page, read from lensiq-zonecam.js by tools/crowd-eval.mjs). The product counts people in view: no identification, no
// recognition of anyone, no tracking across photos. This tool never prints a file name or the folder path, never copies, writes
// or uploads a photo, never uses the network.
//
//   node tools/crowd-intake.mjs [--dir DIR] [--counts CSV] [--score] [--json]
//
//   --dir DIR     photo folder (default ~/LENSIQ-field/intake/crowd); outside the repo (or under field-data/)
//   --counts CSV  hand-count sheet (default DIR/COUNTS.csv): columns image_file, people_count_by_hand, note, and the optional
//                 column "conditions": tags separated by ; e.g. "indoor;far;occluded"
//   --score       run the page's detector on the counted photos (needs Chrome, disk >= 5 GB, load < 6)
// Density bands (docs/pilot/PILOT-CROWD.md): sparse 0-10 people (tolerance +-1), medium 11-49 (+-15 %), dense 50+ (+-25 %, OUT OF
// SCOPE of the product today: reported, never counted in the in-scope line). Condition tags: indoor outdoor lowlight far near
// occluded. Exit codes: 0 ok, 2 usage / folder error.
import { assertFreeSpace } from "./disk-guard.mjs";
import { closeSync, existsSync, openSync, readFileSync, readSync, readdirSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { extname, join, relative, resolve, isAbsolute, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { errorStats, pagePipeline } from "./crowd-eval.mjs";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const DEFAULT_DIR_REL = "LENSIQ-field/intake/crowd";
/** photos wanted for a 20-30 photo set (a photo can carry several condition tags, so the tag numbers overlap) */
export const TARGETS = {
  bands: { sparse: 8, medium: 10, dense: 3 },
  tags: { indoor: 6, outdoor: 6, lowlight: 4, far: 6, near: 6, occluded: 4 },
};
const PHOTO_EXT = new Set([".jpg", ".jpeg", ".png", ".webp"]);
const CONVERT_EXT = new Set([".heic", ".heif", ".avif", ".dng", ".tif", ".tiff"]);
const HEAD_BYTES = 262144;

export function parseArgs(argv, env = process.env) {
  const a = { dir: join(env.HOME || homedir(), DEFAULT_DIR_REL), counts: null, score: false, json: false };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i], v = () => { if (argv[i + 1] == null || argv[i + 1].startsWith("--")) throw new Error(`${k} needs a value`); return argv[++i]; };
    if (k === "--dir") a.dir = v();
    else if (k === "--counts") a.counts = v();
    else if (k === "--score") a.score = true;
    else if (k === "--json") a.json = true;
    else throw new Error(`unknown argument ${k}`);
  }
  a.dir = resolve(a.dir);
  a.counts = resolve(a.counts || join(a.dir, "COUNTS.csv"));
  return a;
}

/** photos must not live in the repo, except under the git-ignored field-data/ folder */
export function checkDir(dir, root = repo) {
  const rel = relative(root, resolve(dir));
  const inside = rel === "" || (!rel.startsWith("..") && !isAbsolute(rel));
  if (inside && !(rel === "field-data" || rel.startsWith("field-data/") || rel.startsWith("field-data\\")))
    throw new Error("the photo folder is inside the repo: keep owner photos outside it, or under field-data/ (git-ignored)");
  return true;
}

/** RFC 4180 CSV (quotes, doubled quotes, CRLF, BOM) -> rows of cells */
export function parseCsv(text) {
  const rows = [], s = String(text || "").replace(/^\uFEFF/, "");
  let row = [], cell = "", q = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; continue; }
    if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && s[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(x => String(x).trim() !== ""));
}

/** sparse 0-10, medium 11-49, dense 50+ */
export const bandOf = n => (n <= 10 ? "sparse" : n < 50 ? "medium" : "dense");
/** acceptance band around a hand count: +-1 up to 10 people, +-15 % for 11-49, +-25 % from 50 */
export function tolerance(ref) {
  return ref <= 10 ? 1 : ref < 50 ? 0.15 * ref : 0.25 * ref;
}
export const inScope = band => band !== "dense";

/** counts sheet -> {rows: [{file, hand, band, tags: Set, unknown: n}], badRows, missingColumns} (# rows skipped; bad numbers counted, not echoed) */
export function readCounts(text) {
  const rows = parseCsv(text);
  const out = { rows: [], badRows: 0, missingColumns: false };
  if (!rows.length) { out.missingColumns = true; return out; }
  const head = rows[0].map(h => h.trim().toLowerCase()), col = k => head.indexOf(k);
  if (col("image_file") < 0 || col("people_count_by_hand") < 0) { out.missingColumns = true; return out; }
  const known = new Set([...Object.keys(TARGETS.tags)]);
  for (const r of rows.slice(1)) {
    const file = String(r[col("image_file")] || "").trim();
    if (!file || file.startsWith("#")) continue;
    const raw = String(r[col("people_count_by_hand")] == null ? "" : r[col("people_count_by_hand")]).trim();
    if (!/^\d{1,5}$/.test(raw)) { out.badRows++; continue; }
    const hand = parseInt(raw, 10), tags = new Set();
    let unknown = 0;
    const c = col("conditions");
    for (const t0 of c >= 0 ? String(r[c] || "").split(/[;,|]/) : []) {
      const t = t0.trim().toLowerCase();
      if (!t) continue;
      if (known.has(t)) tags.add(t); else unknown++;
    }
    out.rows.push({ file, hand, band: bandOf(hand), tags, unknown });
  }
  return out;
}

/** rows -> {photos, byBand, byTag, unknownTags, gaps: [{tag, have, need}]} (numbers only) */
export function coverage(rows) {
  const byBand = { sparse: 0, medium: 0, dense: 0 }, byTag = {};
  let unknownTags = 0;
  for (const r of rows) {
    byBand[r.band]++;
    unknownTags += r.unknown;
    for (const t of r.tags) byTag[t] = (byTag[t] || 0) + 1;
  }
  const gaps = [];
  for (const [tag, need] of Object.entries(TARGETS.bands)) if (byBand[tag] < need) gaps.push({ tag, have: byBand[tag], need });
  for (const [tag, need] of Object.entries(TARGETS.tags)) if ((byTag[tag] || 0) < need) gaps.push({ tag, have: byTag[tag] || 0, need });
  return { photos: rows.length, byBand, byTag, unknownTags, gaps };
}

/** [{hand, count, capped?}] -> per band + inScope (sparse + medium) error statistics: n, mae, mape, bias, within (share inside the tolerance) */
export function scoreRows(items) {
  const pick = list => {
    const s = errorStats(list.map(x => ({ app: x.count, ref: x.hand })), tolerance);
    return { ...s, capped: list.filter(x => x.capped).length };
  };
  const out = {};
  for (const b of ["sparse", "medium", "dense"]) out[b] = pick(items.filter(x => bandOf(x.hand) === b));
  out.inScope = pick(items.filter(x => inScope(bandOf(x.hand))));
  return out;
}

/** refuse output that holds a file name */
export function assertNoLeak(text, files = []) {
  const t = String(text);
  for (const f of files) if (f && t.includes(f)) throw new Error("crowd-intake: output leak (a file name) refused");
}

function headOf(file) {
  const fd = openSync(file, "r");
  try { const b = Buffer.alloc(HEAD_BYTES), n = readSync(fd, b, 0, HEAD_BYTES, 0); return b.subarray(0, n); } finally { closeSync(fd); }
}
/** width / height from the first bytes of a PNG or JPEG, or null */
export function imageSize(b) {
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
  }
  return null;
}
/** long side: small < 1280 px, hd 1280-2559, large >= 2560 (people far away need the pixels) */
const sizeBand = s => (!s ? "unknown" : Math.max(s.w, s.h) < 1280 ? "small" : Math.max(s.w, s.h) < 2560 ? "hd" : "large");

/**
 * the whole intake. o.evaluate(items, {dir}) -> [{file, count, capped}] is the browser step (injected by the unit test).
 * @returns aggregate numbers only
 */
export async function run(a, o = {}) {
  checkDir(a.dir, o.root);
  if (!existsSync(a.dir)) throw new Error("photo folder not found (create ~/LENSIQ-field/intake/crowd and put the photos + COUNTS.csv there)");
  const names = readdirSync(a.dir).filter(f => statSync(join(a.dir, f)).isFile());
  const photos = names.filter(f => PHOTO_EXT.has(extname(f).toLowerCase())), heicLike = names.filter(f => CONVERT_EXT.has(extname(f).toLowerCase()));
  const sizeBands = { small: 0, hd: 0, large: 0, unknown: 0 };
  for (const f of photos) { try { sizeBands[sizeBand(imageSize(headOf(join(a.dir, f))))]++; } catch { sizeBands.unknown++; } }
  let sources = { rows: 0, withLicence: 0 };
  const sp = join(a.dir, "SOURCES.csv");
  if (existsSync(sp)) {
    const r = parseCsv(readFileSync(sp, "utf8")), h = (r[0] || []).map(x => x.trim().toLowerCase()), c = h.indexOf("licence_or_consent");
    const body = r.slice(1);
    sources = { rows: body.length, withLicence: c < 0 ? 0 : body.filter(x => String(x[c] || "").trim()).length };
  }
  let parsed = { rows: [], badRows: 0, missingColumns: false }, countsSheet = false;
  if (existsSync(a.counts)) { countsSheet = true; parsed = readCounts(readFileSync(a.counts, "utf8")); }
  const have = new Set([...photos, ...heicLike]);
  const present = parsed.rows.filter(r => have.has(r.file)), listed = new Set(parsed.rows.map(r => r.file));
  const rep = { photos: photos.length, heic: heicLike.length, sizeBands, sources, countsSheet, missingColumns: parsed.missingColumns, badRows: parsed.badRows,
    countedRows: present.length, countedMissingFile: parsed.rows.length - present.length, unlabelled: photos.filter(f => !listed.has(f)).length,
    coverage: coverage(present), score: null };
  if (a.score) {
    if (!countsSheet || parsed.missingColumns) throw new Error("--score needs the hand-count sheet COUNTS.csv (image_file, people_count_by_hand)");
    const items = present.filter(r => photos.includes(r.file));
    const evaluate = o.evaluate || browserEvaluate;
    let res;
    try { res = await evaluate(items.map(r => ({ file: r.file, hand: r.hand })), { dir: a.dir }); } catch (e) {
      let m = String(e && e.message || e).split("\n")[0].slice(0, 160);
      for (const f of names) if (f) m = m.split(f).join("<file>");
      throw new Error("score run failed: " + m);
    }
    const byFile = new Map(res.filter(r => !r.error).map(r => [r.file, r]));
    const done = items.filter(r => byFile.has(r.file)).map(r => ({ hand: r.hand, count: byFile.get(r.file).count, capped: !!byFile.get(r.file).capped }));
    rep.score = { photos: done.length, undecodable: items.length - done.length, ...scoreRows(done) };
  }
  assertNoLeak(JSON.stringify(rep), names);
  return rep;
}

async function browserEvaluate(items, o) {
  const { serve } = await import(pathToFileURL(join(repo, "tools/static-server.mjs")).href);
  const { launch } = await import(pathToFileURL(join(repo, "tests/e2e/cdp.mjs")).href);
  const pipe = pagePipeline();
  const srv = await serve(repo);
  let browser = null;
  try {
    assertFreeSpace({ label: "tools/crowd-intake.mjs" }); // stops with exit 75 when free disk space is under 5 GB
    browser = await launch();
    const page = await browser.newPage(null, { initScripts: ["window.confirm=()=>true;"] });
    await page.goto(`${srv.base}/crowd.html?cpu`);
    await page.waitFor("!!(window.LQDetect && window.LQZones)", 20000);
    await page.evaluate(async () => { const m = await window.LQDetect.loadYolox(); window.__lqModel = m; });
    const results = [];
    for (const it of items) {
      const ext = extname(it.file).toLowerCase().slice(1).replace("jpg", "jpeg");
      let r;
      try {
        const url = `data:image/${ext};base64,` + readFileSync(join(o.dir, it.file)).toString("base64");
        r = await page.evaluate(async (u, pp) => {
          const W = /** @type {any} */ (window), D = W.LQDetect, Z = W.LQZones, el = new Image();
          el.src = u;
          try { await el.decode(); } catch { return { error: "decode" }; }
          const cls = [Z.cocoIndex("person", "yolox")].filter(i => i >= 0);
          const det = await D.detectPeople(W.__lqModel, el, { classes: cls, minScore: pp.minScore, detW: pp.detW, max: pp.max, split: pp.split });
          return { count: det.filter(d => Z.labelOf(d, "yolox") === "person").length, capped: det.length >= pp.max };
        }, url, pipe);
      } catch (e) { r = { error: String(e && e.message || e).slice(0, 80) }; }
      results.push({ file: it.file, ...r });
      process.stderr.write(r.error ? "x" : ".");
    }
    process.stderr.write("\n");
    return results;
  } finally { try { if (browser) await browser.close(); } catch { /* already gone */ } await srv.close(); }
}

const pctOf = x => (x == null ? "n/a" : `${(x * 100).toFixed(0)}%`);
const stat = s => (s.n ? `n ${s.n} · mean abs error ${s.mae} · mean abs % error ${s.mape == null ? "n/a" : s.mape + "%"} · bias ${s.bias} · within tolerance ${pctOf(s.within)}`
  + (s.capped ? ` · at the detector cap ${s.capped}` : "") : "n 0");
export function formatReport(r) {
  const L = [], c = r.coverage;
  L.push("LENSIQ crowd intake (numbers only; no file name, no folder path, nothing copied; counts people in view, no identification)");
  L.push(`photos decodable: ${r.photos} · HEIC / RAW (convert to JPEG first): ${r.heic} · size bands small ${r.sizeBands.small}`
    + ` / hd ${r.sizeBands.hd} / large ${r.sizeBands.large} / unknown ${r.sizeBands.unknown}`);
  const sheet = r.countsSheet ? (r.missingColumns ? "found but columns image_file / people_count_by_hand missing" : "found") : "NOT found (create COUNTS.csv next to the photos)";
  L.push(`hand-count sheet: ${sheet} · unreadable count rows ${r.badRows} · counted photos in folder ${r.countedRows}`
    + ` · counted but file missing ${r.countedMissingFile} · photos without a count ${r.unlabelled}`);
  L.push(`licence / consent lines in the source sheet: ${r.sources.withLicence} of ${r.sources.rows} rows filled`);
  L.push(`coverage vs the 20-30 photo target: ${c.photos} counted photos, ${c.unknownTags} unknown tag(s)`);
  for (const [b, need] of Object.entries(TARGETS.bands)) {
    const have = c.byBand[b];
    const note = b === "dense" ? "  (out of scope: shown to see the limit)" : "";
    L.push(`  band ${b.padEnd(7)} ${String(have).padStart(3)} / ${need}${have >= need ? "  ok" : "  need " + (need - have) + " more"}${note}`);
  }
  for (const [t, need] of Object.entries(TARGETS.tags)) {
    const have = c.byTag[t] || 0;
    L.push(`  ${t.padEnd(12)} ${String(have).padStart(3)} / ${need}${have >= need ? "  ok" : "  need " + (need - have) + " more"}`);
  }
  if (r.score) {
    const s = r.score;
    L.push(`score of the shipped crowd.html detector on ${s.photos} counted photos (${s.undecodable} could not be read and are left out);`
      + " tolerance +-1 up to 10 people, +-15% up to 49, +-25% from 50");
    for (const b of ["sparse", "medium", "dense"]) L.push(`  ${b.padEnd(7)} ${stat(s[b])}${b === "dense" ? "  (out of scope)" : ""}`);
    L.push(`  in scope (sparse + medium) ${stat(s.inScope)}`);
    L.push("  reference line of the pilot proposal: within tolerance >= 70% and bias not below -15%; a still photo is not the site result");
  } else L.push("score: not run (add --score; needs Chrome, disk >= 5 GB, load < 6)");
  return L.join("\n");
}

async function main() {
  let a;
  try { a = parseArgs(process.argv.slice(2)); } catch (e) {
    console.error(`crowd-intake: ${e.message}\nusage: node tools/crowd-intake.mjs [--dir DIR] [--counts CSV] [--score] [--json]`);
    return 2;
  }
  try {
    const rep = await run(a);
    console.log(a.json ? JSON.stringify(rep, null, 1) : formatReport(rep));
    return 0;
  } catch (e) { console.error("crowd-intake:", e && e.message || e); return 2; }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = await main();
