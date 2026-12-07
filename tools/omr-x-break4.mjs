#!/usr/bin/env node
// tools/omr-x-break4.mjs — BREAK gate 4 of the X-sheet reader (omr-xfix4-1207, after the xfix3 gate left one silent row:
// pen answer + a light second mark, side-uneven, 3.62 px/mm, grain 0.032). Written and locked
// (evals-locks/omr-xfix4-1207.sha256) BEFORE the reader fix.
// Family "a pen answer + a second LIGHT mark" at controlled resolution and paper noise:
//   pen_light       pen X or tick in one box + a pencil X or tick 5-30 % darker than paper in another (must be flagged)
//   pen_lightcircle pen X or tick in one box + a pencil circle 5-30 % darker than paper round another (must be flagged)
//   pen_only        the pen X or tick alone (control: read right, or flagged; a wrong unflagged read is silent)
// Every sheet: target resolution 3.0-5.5 px/mm and photo noise drawn so the reader's grain lands about 0.02-0.05; scan,
// phone, side; even, dim, uneven light; 5 formats (30x4 no ID, 75x5 10-digit ID, 10x5, 100x4, 50x5). The locked
// generator (tools/omr-x-eval-gen.mjs) is loaded unchanged from disk; only its temp copy gets two hooks in photograph():
// the sheet size in pixels (sheet height = ppm x 297 mm, frame enlarged when needed) and the noise amplitude.
// Bases in ~/LENSIQ-field/evals/omr-xfix4-1207/bases.json (locked): new4 = 12 bases drawn with node crypto on 2026-12-07,
// never used before (gate + the locked 36-sheet design); new3 / fable / mine = earlier sets, check sets only.
// Gate (exit 1 otherwise): 0 silent rows in every case, both teacher settings, every set run; 0 wrong ID digits without a
// flag; on the 36-sheet design (new4) 0 silent and 100 % of ambiguous rows flagged or refused.
//   node tools/omr-x-break4.mjs [--sets new4,new3,fable,mine] [--json <out.json>]
import { createRequire } from "node:module";
import { readFileSync, writeFileSync, unlinkSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { assertLocked } from "./eval-guard.mjs";

const require = createRequire(import.meta.url);
const HERE = dirname(fileURLToPath(import.meta.url));
const O = require("../lensiq-omr.js");
const DIR = join(homedir(), "LENSIQ-field", "evals", "omr-xfix4-1207");
const MODES = ["blackout", "none"];
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

function patch(src, from, to) { if (!src.includes(from)) throw new Error("generator patch point missing: " + from); return src.replace(from, to); }
/** the locked generator, unchanged except two hooks in photograph() (temp copy, removed at once) */
export async function generatorParts() {
  let src = readFileSync(join(HERE, "omr-x-eval-gen.mjs"), "utf8")
    .replace('require("../lensiq-omr.js")', `require(${JSON.stringify(resolve(HERE, "..", "lensiq-omr.js"))})`)
    .replace(/\nif \(process\.argv\[1\][\s\S]*$/, "\n");
  src = patch(src, "const w = tilt ? 900 : side ? 1600 : scan ? 1240 : 1200, h = tilt ? 1600 : side ? 1200 : scan ? 1754 : 1600;",
    "let w = tilt ? 900 : side ? 1600 : scan ? 1240 : 1200, h = tilt ? 1600 : side ? 1200 : scan ? 1754 : 1600;\n  const B4 = globalThis.__omrBreak4; if (B4) { const f = Math.max(1, B4.ppm * 297 * 1.12 / Math.max(w, h)); w = Math.round(w * f); h = Math.round(h * f); }");
  src = patch(src, "let rot = scan ?", "if (B4) sheetH = B4.ppm * 297;\n  let rot = scan ?");
  src = patch(src, "const noise = scan ? 4 :", "let noise = scan ? 4 :");
  src = patch(src, "  const out = [new Float32Array(w * h)", "  if (B4) noise = B4.noise;\n  const out = [new Float32Array(w * h)");
  src += "\nexport { Paper, drawPrinted, markX, markTick, markCircle, clearMark, pencilInk, PEN, photograph };\n";
  const tmp = join(tmpdir(), `omr-x-gen-b4-${process.pid}.mjs`);
  writeFileSync(tmp, src);
  try { return await import(pathToFileURL(tmp).href); } finally { unlinkSync(tmp); }
}

export const FMTS = [{ n: 30, choices: 4, labels: "en", idDigits: 0 }, { n: 75, choices: 5, labels: "num", idDigits: 10 }, { n: 10, choices: 5, labels: "th", idDigits: 3 },
  { n: 100, choices: 4, labels: "en", idDigits: 5 }, { n: 50, choices: 5, labels: "th", idDigits: 8 }];
// photo noise amplitude (8-bit levels) -> reader grain about 0.02-0.05 (measured on blank synthetic sheets before locking)
export const NOISE = [6, 22];

function scenarios(G) {
  const pen = (P, bx, rng) => { const wd = 0.35 + rng() * 0.25; (rng() < 0.5 ? G.markX : G.markTick)(P, bx, rng, G.PEN.black(), wd, 1, 0); };
  const lightInk = rng => G.pencilInk(0.05 + rng() * 0.25);
  return {
    pen_light: (P, row, a, b, rng) => { pen(P, row[a], rng); (rng() < 0.5 ? G.markX : G.markTick)(P, row[b], rng, lightInk(rng), 0.3 + rng() * 0.12, 1, 0.45); return { m: [a], amb: true }; },
    pen_lightcircle: (P, row, a, b, rng, L) => { pen(P, row[a], rng); G.markCircle(P, row[b], rng, lightInk(rng), 0.3 + rng() * 0.12, 1, 0.45, L.ring.q); return { m: [a], amb: true }; },
    pen_only: (P, row, a, b, rng) => { pen(P, row[a], rng); return { m: [a], amb: false }; }
  };
}

export async function runBreak4(sets, log = () => {}) {
  const G = await generatorParts(), SC = scenarios(G), NAMES = Object.keys(SC), out = {};
  for (const [set, bases] of Object.entries(sets)) {
    const R = out[set] = { bases, sheets: 0, refused: {}, id: { n: 0, ok: 0, silent: 0 }, sc: {}, band: {}, silent: [], q: [] };
    for (const base of bases) {
      for (const [gi, g] of ["scan", "phone", "side"].entries()) for (const [li, l] of ["even", "dim", "uneven"].entries()) for (let fi = 0; fi < FMTS.length; fi++) {
        const rng = G.mulberry32(base + gi * 1000 + li * 100 + fi + 1), fmt = FMTS[fi], examCode = 1 + Math.floor(rng() * 4095);
        const ppmT = 3.0 + rng() * 2.5, noise = NOISE[0] + rng() * (NOISE[1] - NOISE[0]);
        const L = O.layout({ kind: "box", n: fmt.n, choices: fmt.choices, idDigits: fmt.idDigits, labels: fmt.labels, examCode });
        const P = new G.Paper(rng); G.drawPrinted(P, L, rng);
        const rows = L.q.map(row => { const name = NAMES[Math.floor(rng() * NAMES.length)], C = row.length, a = Math.floor(rng() * C); let b = Math.floor(rng() * (C - 1)); if (b >= a) b++; return { name, t: SC[name](P, row, a, b, rng, L) }; });
        let sidT = ""; L.id.forEach(col => { const v = Math.floor(rng() * 10); sidT += v; G.clearMark(P, col[v], "x", rng, L.ring.id); });
        globalThis.__omrBreak4 = { ppm: ppmT, noise };
        const ph = G.photograph(P, g, l, rng);
        globalThis.__omrBreak4 = null;
        const { rgb, w, h } = ph, rgba = new Uint8ClampedArray(w * h * 4);
        for (let p = 0; p < w * h; p++) { rgba[p * 4] = rgb[p * 3]; rgba[p * 4 + 1] = rgb[p * 3 + 1]; rgba[p * 4 + 2] = rgb[p * 3 + 2]; rgba[p * 4 + 3] = 255; }
        const gray = O.toGray(rgba, w, h);
        for (const mode of MODES) {
          const r = O.read(gray, w, h, L, { cancel: mode });
          const why = !r.ok ? r.why : !r.code.match ? "format" : r.code.examMatch === false ? "exam" : null;
          const qa = r.quality || {}, band = `ppm ${ppmT < 3.5 ? "3.0-3.5" : ppmT < 4.5 ? "3.5-4.5" : "4.5-5.5"}`;
          if (mode === "blackout") { R.sheets++; if (why) R.refused[why] = (R.refused[why] || 0) + 1; R.q.push({ base, g, l, fmt: fmt.n + "x" + fmt.choices, ppmT: +ppmT.toFixed(2), noise: +noise.toFixed(1), ppm: qa.ppm, grain: qa.grain ?? r.grain, why }); }
          const B = R.band[band + " | " + mode] = R.band[band + " | " + mode] || { sheets: 0, refused: 0, clear: 0, clearOk: 0, amb: 0, ambFlagged: 0, silent: 0 };
          B.sheets++; if (why) B.refused++;
          rows.forEach((row, q) => {
            const X = R.sc[row.name + " | " + mode] = R.sc[row.name + " | " + mode] || { rows: 0, refusedRows: 0, flagged: 0, right: 0, silent: 0 };
            X.rows++;
            if (why) { X.refusedRows++; return; }
            const fl = r.flags[q] === "multi" || r.flags[q] === "unsure", ok = same(r.marks[q], row.t.m);
            if (row.t.amb === true) { B.amb++; if (fl) B.ambFlagged++; } else { B.clear++; if (!fl && ok) B.clearOk++; }
            if (fl) { X.flagged++; return; }
            const silent = row.t.amb === true ? true : !ok;
            if (ok) X.right++;
            if (silent) { X.silent++; B.silent++; R.silent.push(`${row.name} | ${mode}: base ${base} ${g}-${l} ${fmt.n}x${fmt.choices} q${q + 1} truth ${JSON.stringify(row.t.m)} read ${JSON.stringify(r.marks[q])} flag '${r.flags[q]}' kinds ${r.kinds[q].join("")} grain ${qa.grain} ppm ${qa.ppm} (target ${ppmT.toFixed(2)}, noise ${noise.toFixed(1)})`); }
          });
          if (!why && mode === "blackout") for (let d = 0; d < L.idDigits; d++) { R.id.n++; if (r.id[d] === sidT[d]) R.id.ok++; else if (r.id[d] !== "?" && !r.idFlags[d]) R.id.silent++; }
        }
      }
      log(`  ${set} base ${base} done (${R.sheets} sheets, silent so far ${R.silent.length})`);
    }
  }
  return out;
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  assertLocked("omr-xfix4-1207", ["bases.json"]);
  const man = JSON.parse(readFileSync(join(DIR, "bases.json"), "utf8"));
  const want = (arg("--sets") || "new4,new3,fable,mine").split(","), sets = {};
  for (const k of want) sets[k] = man[k];
  const res = await runBreak4(sets, s => console.log(s));
  let pass = true;
  const pct = (k, n) => n ? (100 * k / n).toFixed(2) + " %" : "—";
  for (const [set, R] of Object.entries(res)) {
    const silent = Object.values(R.sc).reduce((s, X) => s + X.silent, 0), ok = silent === 0 && R.id.silent === 0;
    pass = pass && ok;
    const gr = R.q.map(x => x.grain).filter(Number.isFinite).sort((a, b) => a - b), at = p => gr.length ? gr[Math.floor(p * (gr.length - 1))] : null;
    console.log(`${ok ? "PASS" : "FAIL"} break4 ${set} (${R.bases.length} bases, ${R.sheets} sheets, refused ${JSON.stringify(R.refused)}): silent rows ${silent}; ID digits ${R.id.ok}/${R.id.n}, unflagged wrong ${R.id.silent}; reader grain p10/p50/p90 ${at(0.1)}/${at(0.5)}/${at(0.9)}`);
    for (const [k, X] of Object.entries(R.sc).sort()) console.log(`   ${k.padEnd(28)} rows ${X.rows} (refused sheets ${X.refusedRows}) flagged ${X.flagged} unflagged-right ${X.right} SILENT ${X.silent}`);
    for (const [k, B] of Object.entries(R.band).sort()) console.log(`   ${k.padEnd(24)} sheets ${B.sheets} refused ${B.refused} (${pct(B.refused, B.sheets)}); ambiguous flagged ${B.ambFlagged}/${B.amb}; clear correct on read sheets ${B.clearOk}/${B.clear} = ${pct(B.clearOk, B.clear)}; SILENT ${B.silent}`);
    for (const s of R.silent.slice(0, 40)) console.log("   silent: " + s);
  }
  let std = null;
  if (want.includes("new4")) {
    const { run } = await import("./omr-x-heldout.mjs");
    std = run({ new4: man.new4 }, 3);
    for (const mode of MODES) {
      const A = std.new4.modes[mode], ok = A.silent === 0 && A.ambFlagged === A.amb;
      pass = pass && ok;
      console.log(`${ok ? "PASS" : "FAIL"} 36-sheet design, new4 bases (${A.sheets} sheets) cancel=${mode}: silent ${A.silent}, ambiguous flagged ${A.ambFlagged}/${A.amb}, refused ${A.refused}/${A.sheets} ${JSON.stringify(A.why)}, clear correct ${A.clearOk}/${A.clear} = ${pct(A.clearOk, A.clear)} of all clear rows (${A.clearOk}/${A.readClear} = ${pct(A.clearOk, A.readClear)} of the rows of read sheets), clear rows flagged ${A.clearFlagged}`);
      for (const s of A.silentRows) console.log("   silent: " + s);
    }
  }
  if (arg("--json")) writeFileSync(arg("--json"), JSON.stringify({ break: res, design: std }, null, 1));
  process.exit(pass ? 0 : 1);
}
