#!/usr/bin/env node
// tools/omr-xb-gen.mjs — PROTOTYPE set for option (b) of owner order inbox 99 slot S2 (coordinator 2026-12-09): the X-sheet
// with one printed "no answer" box per row (ไม่ตอบ), which the student marks when leaving a question blank, so an empty
// answer becomes an explicit mark. SYNTHETIC only: the locked omr-x generator (tools/omr-x-eval-gen.mjs) is loaded
// unchanged (temp copy, its drawing functions exported, removed at once), seeded, no real student data or names.
// Written and locked (evals-locks/omr-xb-1208.sha256, ~/LENSIQ-field/evals/omr-xb-1208/) BEFORE any reader support.
//
// No-answer box (the rule the layout must follow; the harness checks it): for every row q, a box of the same size (half
// side 2 mm) at x = last choice box x + 8.3 mm (one pitch 6.8 + 1.5 mm gap), same y. Only formats with <= 3 answer
// columns (n <= 75) have room for it on A4; 100-question sheets are not part of the prototype.
//
// Row classes (truth is the same in both teacher settings; no blacked-out boxes in this set):
//   clear   x / tick / circle / xblue / tickblue / xpencil in one choice box             -> m [a]
//   na      X or tick in the no-answer box only (pen)                                     -> m [] (explicit blank)
//   forgot  nothing at all (choice boxes and no-answer box empty)                         -> ambiguous (must flag)
//   both    a pen answer AND a mark in the no-answer box                                  -> ambiguous (must flag)
//   light   pencil X / tick 5-15 % darker than paper in one choice box only               -> ambiguous (must flag)
//   lightna the same light mark in the no-answer box only                                 -> ambiguous (must flag)
//   penlight a pen answer + a light 5-15 % second mark in another choice or the no-answer box -> ambiguous (must flag)
//   two     two pen marks in two choice boxes                                             -> ambiguous (must flag)
//   edge    pen tick / X 1.0-2.5 mm off the centre of one choice box ("either": the answer, or flagged)
//   edgepencil the same in pencil 15-45 %                                                 ("either")
//   edgena  a pen tick / X off the centre of the no-answer box ("either": an explicit blank, or flagged)
// Geometry / light: the 4 x 3 cells of the omr-x generator (scan / phone / tilt / side, even / dim / uneven).
//   node tools/omr-xb-gen.mjs --out ~/LENSIQ-field/evals/omr-xb-1208 [--per 3] [--base 12080]
import { createRequire } from "node:module";
import { readFileSync, writeFileSync, unlinkSync, mkdirSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const HERE = dirname(fileURLToPath(import.meta.url));
const O = require("../lensiq-omr.js");
export const NA_DX = 8.3;
export const FORMATS = [{ n: 75, choices: 5, labels: "th" }, { n: 60, choices: 4, labels: "en" }, { n: 40, choices: 5, labels: "num" }, { n: 20, choices: 4, labels: "th" }, { n: 30, choices: 4, labels: "en" }];
export const CLASSES = { x: 14, tick: 8, circle: 8, xblue: 5, tickblue: 3, xpencil: 6, na: 7, natick: 3, forgot: 3, both: 3, light: 4, lightna: 3, penlight: 4, two: 3, edge: 4, edgepencil: 3, edgena: 2 };
const CLEAR = ["x", "tick", "circle", "xblue", "tickblue", "xpencil"];

/** the no-answer box of each row (the rule above) */
export const naBoxes = L => L.q.map(row => { const b = row[row.length - 1]; return { x: +(b.x + NA_DX).toFixed(2), y: b.y, r: b.s, s: b.s }; });

export async function generatorParts() {
  const src = readFileSync(join(HERE, "omr-x-eval-gen.mjs"), "utf8")
    .replace('require("../lensiq-omr.js")', `require(${JSON.stringify(resolve(HERE, "..", "lensiq-omr.js"))})`)
    .replace(/\nif \(process\.argv\[1\][\s\S]*$/, "\n")
    + "\nexport { Paper, drawPrinted, markX, markTick, clearMark, pencilInk, PEN, photograph, encodePngRgb as _png };\n";
  const tmp = join(tmpdir(), `omr-xb-gen-parts-${process.pid}-${Date.now()}.mjs`);
  writeFileSync(tmp, src);
  try { return await import(pathToFileURL(tmp).href); } finally { unlinkSync(tmp); }
}

function pick(rng) {
  const tot = Object.values(CLASSES).reduce((a, b) => a + b, 0);
  let r = rng() * tot;
  for (const [k, v] of Object.entries(CLASSES)) { r -= v; if (r < 0) return k; }
  return "x";
}

/** one prototype sheet; G = generatorParts() */
export function makeSheetB(G, geom, light, i, base) {
  const gi = G.GEOMETRIES.indexOf(geom), li = G.LIGHTS.indexOf(light), combo = gi * G.LIGHTS.length + li;
  const rng = G.mulberry32(base + combo * 100 + i + 1);
  const fmt = FORMATS[(combo + i) % FORMATS.length], examCode = 1 + Math.floor(rng() * 4095);
  const L = O.layout({ kind: "box", n: fmt.n, choices: fmt.choices, idDigits: 5, labels: fmt.labels, examCode, noAns: true });
  const NA = naBoxes(L), P = new G.Paper(rng);
  G.drawPrinted(P, L, rng);
  // the printed no-answer boxes (same line as the choice boxes) + a short label stand-in above each column's first box
  for (const b of NA) for (const [a, c, d, e] of [[-b.s, -b.s, b.s, -b.s], [b.s, -b.s, b.s, b.s], [b.s, b.s, -b.s, b.s], [-b.s, b.s, -b.s, -b.s]])
    P.seg(b.x + a, b.y + c, b.x + d, b.y + e, 0.3, [0.13, 0.13, 0.13], 1, rng, 0);
  const seen = new Set();
  L.qcol.forEach((c, q) => { if (seen.has(c.col)) return; seen.add(c.col); const b = NA[q]; P.seg(b.x - 2, b.y - 5, b.x + 2, b.y - 5, 0.3, [0.08, 0.08, 0.09], 1, rng, 0); });
  const pen = () => G.PEN.black(), wdPen = () => 0.35 + rng() * 0.25;
  const lightMark = (b) => { const d = 0.05 + rng() * 0.10; (rng() < 0.6 ? G.markX : G.markTick)(P, b, rng, G.pencilInk(d), 0.3 + rng() * 0.12, 1, 0.45); return +d.toFixed(3); };
  const edge = (b, inkPen) => {
    const ang = rng() * 2 * Math.PI, off = 1.0 + rng() * 1.5, k = inkPen ? pen() : G.pencilInk(0.15 + rng() * 0.3);
    (rng() < 0.5 ? G.markTick : G.markX)(P, { x: b.x + Math.cos(ang) * off, y: b.y + Math.sin(ang) * off, s: b.s }, rng, k, inkPen ? wdPen() : 0.3 + rng() * 0.12, 1, inkPen ? 0 : 0.45);
  };
  const rows = L.q.map((row, q) => {
    const cls = pick(rng), C = row.length, a = Math.floor(rng() * C), na = NA[q];
    let b = Math.floor(rng() * (C - 1)); if (b >= a) b++;
    let m = [], amb = false, d = null;
    if (CLEAR.includes(cls)) { G.clearMark(P, row[a], cls, rng, L.ring.q); m = [a]; }
    else if (cls === "na") G.markX(P, na, rng, pen(), wdPen(), 1, 0);
    else if (cls === "natick") G.markTick(P, na, rng, pen(), wdPen(), 1, 0);
    else if (cls === "forgot") amb = true;
    else if (cls === "both") { G.clearMark(P, row[a], "x", rng, L.ring.q); (rng() < 0.5 ? G.markX : G.markTick)(P, na, rng, pen(), wdPen(), 1, 0); m = [a]; amb = true; }
    else if (cls === "light") { d = lightMark(row[a]); m = [a]; amb = true; }
    else if (cls === "lightna") { d = lightMark(na); amb = true; }
    else if (cls === "penlight") { G.clearMark(P, row[a], "x", rng, L.ring.q); d = lightMark(rng() < 0.75 ? row[b] : na); m = [a]; amb = true; }
    else if (cls === "two") { G.clearMark(P, row[a], "x", rng, L.ring.q); G.clearMark(P, row[b], "x", rng, L.ring.q); m = [a, b].sort((x, y) => x - y); amb = true; }
    else if (cls === "edge") { edge(row[a], true); m = [a]; amb = "either"; }
    else if (cls === "edgepencil") { edge(row[a], false); m = [a]; amb = "either"; }
    else if (cls === "edgena") { edge(na, true); amb = "either"; }
    return { cat: cls, a, m, amb, d };
  });
  let sid = "";
  L.id.forEach(col => { const v = Math.floor(rng() * 10); sid += v; G.clearMark(P, col[v], "x", rng, L.ring.id); });
  const ph = G.photograph(P, geom, light, rng);
  return { geom, light, fmt, examCode, L, NA, rows, sid, ph };
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
  if (!arg("--out")) { console.error("usage: node tools/omr-xb-gen.mjs --out <folder> [--per 3] [--base 12080]"); process.exit(1); }
  const out = resolve(arg("--out").replace(/^~(?=\/)/, homedir())), per = +(arg("--per") || 3), base = +(arg("--base") || 12080);
  const { assertFreeSpace } = await import("./disk-guard.mjs");
  assertFreeSpace({ minGB: 5, path: homedir(), label: "omr-xb-gen" });
  const G = await generatorParts();
  const man = { set: "omr-xb-1208", made: new Date().toISOString(), base, naDx: NA_DX, source: "synthetic (tools/omr-xb-gen.mjs, seeded; no real student data or names)",
    classes: CLASSES, formats: FORMATS, sheets: [] };
  for (const g of G.GEOMETRIES) for (const l of G.LIGHTS) {
    mkdirSync(join(out, `${g}-${l}`), { recursive: true });
    for (let i = 0; i < per; i++) {
      const s = makeSheetB(G, g, l, i, base), file = `${g}-${l}/${g}-${l}-${String(i + 1).padStart(2, "0")}.png`;
      writeFileSync(join(out, file), G._png(s.ph.rgb, s.ph.w, s.ph.h));
      man.sheets.push({ file, geom: g, light: l, n: s.fmt.n, choices: s.fmt.choices, labels: s.fmt.labels, idDigits: 5, examCode: s.examCode, sid: s.sid, rows: s.rows });
      process.stdout.write(`\r${file}   `);
    }
  }
  writeFileSync(join(out, "manifest.json"), JSON.stringify(man) + "\n");
  console.log(`\nwrote ${man.sheets.length} sheets + manifest.json to ${out}`);
}
