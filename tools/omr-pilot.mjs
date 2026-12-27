#!/usr/bin/env node
// tools/omr-pilot.mjs — B1 OMR pilot kit (owner entry 222: "gate 4 needs real sheets, make it easy to get them"). One entry point for
// the person who collects real answer sheets. Everything runs on this Mac; no network, no upload, no photo is opened or copied; only
// numbers are printed (never a file name, extension or path of a photo).
//   node tools/omr-pilot.mjs sheets [outDir]   print-ready A4 PDFs of the five pilot forms (tools/omr-x-templates.mjs: local server + headless Chrome)
//   node tools/omr-pilot.mjs read [--dir D]    NO KEY NEEDED: how many photos the reader accepts / refuses (and why), which form, flagged-row rate
//   node tools/omr-pilot.mjs init-key [--dir D] writes a KEY.csv scaffold (rows commented out with #, so nothing is scored until a row is filled in)
//   node tools/omr-pilot.mjs score [--dir D]   the keyed measure (tools/omr-intake.mjs): silent rows, flag rate, per ink
//   node tools/omr-pilot.mjs run [--dir D]     read, then score when KEY.csv has filled rows
//   node tools/omr-pilot.mjs selftest          renders the five pilot forms, fills and photographs them (synthetic, drawn here), reads them back
// D defaults to ~/LENSIQ-field/intake/omr. Exit: 0 ok · 1 silent rows found / selftest failed · 2 nothing to measure / usage · 3 failure.
import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, existsSync, statSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { FORMS, FORMS_PILOT, loadPhoto } from "./omr-intake.mjs";
const keyRows = text => String(text).split(/\r?\n/).slice(1).filter(l => l.trim() && !l.trim().startsWith("#") && l.split(",")[0].trim()).length;

const HERE = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const O = require("../lensiq-omr.js");
const PHOTO = /\.(jpe?g|png|heic|tiff?)$/i;
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const defaultDir = () => join(homedir(), "LENSIQ-field", "intake", "omr");
const layoutOf = f => O.layout({ kind: "box", n: f.n, choices: f.choices, idDigits: 5, labels: f.labels, examCode: f.examCode, noAnswer: !!f.noAnswer });
const photosOf = dir => readdirSync(dir).filter(f => PHOTO.test(f) && !f.startsWith(".")).sort();

/** keyless read of every photo of a folder: counts only */
export function readOnly(dir) {
  const res = { photos: 0, read: 0, refused: 0, why: {}, forms: {}, rows: 0, flagged: 0, noVouch: 0, sheetsWithFlags: 0 };
  const files = photosOf(dir);
  res.photos = files.length;
  if (!files.length) return res;
  const tmp = mkdtempSync(join(tmpdir(), "omr-pilot-"));
  try {
    files.forEach((file, k) => {
      let rgba, w, h;
      try { ({ rgba, w, h } = loadPhoto(join(dir, file), tmp, k)); } catch { res.refused++; res.why.unreadable = (res.why.unreadable || 0) + 1; return; }
      const gray = O.toGray(rgba, w, h);
      let r = null, form = null;
      for (const f of FORMS.concat(FORMS_PILOT)) {
        const x = O.read(gray, w, h, layoutOf(f), { cancel: f.cancel });
        if (x && x.ok && x.code.match && x.code.examMatch !== false) { r = x; form = f; break; }
        if (!r || (x && x.ok) || (!r.ok && r.why === "format")) r = x;
      }
      if (!form) { res.refused++; const why = r && !r.ok ? r.why : "format"; res.why[why] = (res.why[why] || 0) + 1; return; }
      res.read++; res.forms[form.examCode] = (res.forms[form.examCode] || 0) + 1;
      const fl = r.flags.filter(x => x === "multi" || x === "unsure").length;
      res.rows += form.n; res.flagged += fl; if (fl) res.sheetsWithFlags++;
      if (r.quality && r.quality.vouch) res.noVouch++;
    });
  } finally { rmSync(tmp, { recursive: true, force: true }); }
  return res;
}

/** printable lines of a readOnly result: aggregates only, never a name */
export function summaryLines(r) {
  const pct = (a, b) => (b ? (100 * a / b).toFixed(1) + " %" : "—");
  const out = [`photos ${r.photos}: read ${r.read}, refused ${r.refused} (read rate ${pct(r.read, r.photos)})`];
  if (Object.keys(r.why).length) out.push("refused because: " + JSON.stringify(r.why));
  if (Object.keys(r.forms).length) out.push("forms read (exam code: sheets): " + JSON.stringify(r.forms));
  out.push(`rows ${r.rows}, flagged for the teacher ${r.flagged} (${pct(r.flagged, r.rows)}), sheets with a flag ${r.sheetsWithFlags} of ${r.read}`);
  out.push(`read sheets the photo cannot vouch for a 2B mark on: ${r.noVouch}`);
  return out;
}

/** KEY.csv scaffold: header + one COMMENTED row per photo (omr-intake ignores '#' rows); never overwrites */
export function initKey(dir) {
  const path = join(dir, "KEY.csv");
  if (existsSync(path)) return { created: false, rows: keyRows(readFileSync(path, "utf8")) };
  const files = photosOf(dir);
  const head = ["sheet_file", ...Array.from({ length: 100 }, (_, i) => "q" + (i + 1)), "ink"].join(",");
  writeFileSync(path, head + "\n" + files.map(f => "#" + f).join("\n") + (files.length ? "\n" : ""));
  return { created: true, rows: files.length };
}

/** load the locked synthetic generator unchanged from a temp copy with its drawing functions exported */
async function generator() {
  const src = readFileSync(join(HERE, "omr-x-eval-gen.mjs"), "utf8")
    .replace('require("../lensiq-omr.js")', `require(${JSON.stringify(join(HERE, "..", "lensiq-omr.js"))})`)
    .replace(/\nif \(process\.argv\[1\][\s\S]*$/, "\n") + "\nexport { Paper, drawPrinted, clearMark, photograph };\n";
  const dir = mkdtempSync(join(tmpdir(), "omr-pilot-gen-")), p = join(dir, "gen-parts.mjs");
  writeFileSync(p, src);
  try { return await import(pathToFileURL(p).href); } finally { rmSync(dir, { recursive: true, force: true }); }
}

/** synthetic pilot folder: perForm filled + photographed sheets of each of the five pilot forms, and their KEY.csv (png files) */
export async function synthFolder(dir, { seed = 1228, perForm = 1 } = {}) {
  const G = await generator(), keyLines = [];
  let sheets = 0;
  for (const [fi, f] of FORMS_PILOT.entries()) for (let s = 0; s < perForm; s++) {
    const rng = G.mulberry32(seed + fi * 100 + s), L = layoutOf(f), P = new G.Paper(rng);
    G.drawPrinted(P, L, rng);
    // the locked generator draws the choice boxes only: draw the printed no-answer boxes (0.3 mm border) the same way
    for (const b of f.noAnswer ? L.none : []) for (const [x0, y0, x1, y1] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]])
      P.path([[b.x + x0 * b.s, b.y + y0 * b.s], [b.x + x1 * b.s, b.y + y1 * b.s]], 0.3, [0.13, 0.13, 0.13], 1, rng, 0);
    const letters = { th: "กขคงจ", en: "ABCDE", num: "12345" }[f.labels], key = [];
    for (let q = 0; q < f.n; q++) {
      if (f.noAnswer && q % 11 === 3) { G.clearMark(P, L.none[q], "x", rng, L.ring.q); key.push("ไม่ตอบ"); continue; }
      if (q % 13 === 6) { key.push(""); continue; }
      const a = (q * 3 + 1 + s) % f.choices; G.clearMark(P, L.q[q][a], q % 2 ? "x" : "tick", rng, L.ring.q); key.push(letters[a]);
    }
    const ph = G.photograph(P, "phone", "even", rng), name = `xs-${String(++sheets).padStart(3, "0")}.png`;
    writeFileSync(join(dir, name), G.encodePngRgb(ph.rgb, ph.w, ph.h));
    keyLines.push(`${name},${key.concat(Array(Math.max(0, 100 - key.length)).fill("")).join(",")},pen`);
  }
  writeFileSync(join(dir, "KEY.csv"), ["sheet_file," + Array.from({ length: 100 }, (_, i) => "q" + (i + 1)).join(",") + ",ink", ...keyLines].join("\n") + "\n");
  return { sheets };
}

function runNode(script, args) { return spawnSync(process.execPath, [join(HERE, script), ...args], { stdio: "inherit" }).status; }

async function main() {
  const cmd = process.argv[2], dir = resolve((arg("--dir") || defaultDir()).replace(/^~(?=\/)/, homedir()));
  if (cmd === "sheets") return runNode("omr-x-templates.mjs", process.argv[3] && !process.argv[3].startsWith("--") ? [process.argv[3]] : []);
  if (cmd === "selftest") {
    const d = mkdtempSync(join(tmpdir(), "omr-pilot-self-"));
    try {
      await synthFolder(d, { perForm: 2 });
      const { measure } = await import("./omr-intake.mjs"), m = measure(d), r = readOnly(d);
      console.log("selftest (synthetic pilot sheets, drawn and photographed here):");
      summaryLines(r).forEach(l => console.log("  " + l));
      console.log(`  keyed: sheets ${m.all.sheets}, refused ${m.all.refused}, rows ${m.all.rows}, silent ${m.all.silent}, flagged ${m.all.flagged}`);
      return m.all.silent === 0 && m.all.refused === 0 && r.read === r.photos ? 0 : 1;
    } finally { rmSync(d, { recursive: true, force: true }); }
  }
  if (cmd === "read" || cmd === "run" || cmd === "init-key" || cmd === "score") {
    if (!existsSync(dir) || !statSync(dir).isDirectory()) { console.log("omr-pilot: folder not found (nothing to read yet)"); return 2; }
    if (cmd === "init-key") {
      const k = initKey(dir);
      console.log(k.created ? `KEY.csv scaffold written: ${k.rows} commented row(s)` : `KEY.csv already exists (${k.rows} filled row(s)); not touched`);
      return 0;
    }
    if (cmd !== "score") {
      const r = readOnly(dir);
      if (!r.photos) { console.log("omr-pilot: 0 photos in the folder"); return 2; }
      summaryLines(r).forEach(l => console.log(l));
      if (arg("--json")) writeFileSync(resolve(arg("--json")), JSON.stringify(r, null, 1) + "\n");
      if (cmd === "read") return 0;
    }
    const kp = join(dir, "KEY.csv");
    if (!existsSync(kp) || !keyRows(readFileSync(kp, "utf8"))) {
      console.log("KEY.csv has no filled rows yet: only the read rate above (run init-key, fill the answers, run again)");
      return cmd === "score" ? 2 : 0;
    }
    return runNode("omr-intake.mjs", ["--dir", dir, ...(arg("--json") ? ["--json", resolve(arg("--json").replace(/\.json$/, "") + "-score.json")] : [])]);
  }
  console.error("usage: node tools/omr-pilot.mjs sheets|read|init-key|score|run|selftest [--dir D]"); return 2;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then(c => process.exit(c || 0), e => { console.error("omr-pilot: FAILED — " + String((e && e.message) || e)); process.exit(3); });
}
