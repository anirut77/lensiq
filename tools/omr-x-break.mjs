#!/usr/bin/env node
// tools/omr-x-break.mjs — BREAK gate of the X-sheet reader (omr-xfix3-1207, after Fable's second gate review of
// integ-omrfix 46ac5cf2). Written and locked (evals-locks/omr-xfix3-1207.sha256) BEFORE the reader fix.
// Marks the locked generator never makes, drawn with its own paper / pen / pencil / photograph model (the locked
// tools/omr-x-eval-gen.mjs is loaded unchanged; only its internal drawing functions are exposed to this script):
//   light_05_10 / light_10_15 / light_15_20   pencil X or tick 5-20 % darker than paper (must be flagged)
//   light_30_45                                mid pencil (read as the answer or flagged)
//   edge_x_pen / edge_tick_pen                 pen X / tick centred 1.0-2.5 mm off the box centre (box half side 2 mm)
//   edge_x_pencil / edge_tick_pencil           the same in pencil 15-45 % darker than paper
//                                              (edge: read as the answer or flagged; anything else unflagged is silent)
//   small_dash, pen_plus_light, two_small, half_circle, x, empty   Fable's other scenarios and controls
// Sheet formats the generator never makes: 30x4 no ID, 75x5 with a 10-digit ID, 10x5 3-digit, 100x4 5-digit, 50x5
// 8-digit; scan, phone, side; even, dim, uneven light. Bases in ~/LENSIQ-field/evals/omr-xfix3-1207/bases.json (locked):
//   new   12 bases drawn with python secrets on 2026-12-07, never used by anyone before -> also run through the locked
//         36-sheet design (tools/omr-x-heldout.mjs run()) as a held-out set
//   fable Fable's 12 bases of the second gate review (check set), mine = omr-xfix2-1207 heldout2 (check set)
// Gate (exit 1 otherwise): 0 silent rows in every scenario, both teacher settings, every set; 0 wrong student-number
// digits without a flag; on the 36-sheet design 0 silent and 100 % of ambiguous rows flagged or refused.
//   node tools/omr-x-break.mjs [--sets new,fable,mine] [--json <out.json>]
import { createRequire } from "node:module";
import { readFileSync, writeFileSync, unlinkSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { assertLocked } from "./eval-guard.mjs";

const require = createRequire(import.meta.url);
const HERE = dirname(fileURLToPath(import.meta.url));
const O = require("../lensiq-omr.js");
const DIR = join(homedir(), "LENSIQ-field", "evals", "omr-xfix3-1207");
const MODES = ["blackout", "none"];
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

/** the locked generator, unchanged, with its drawing functions exported (temp copy, removed at once) */
async function generatorParts() {
  const src = readFileSync(join(HERE, "omr-x-eval-gen.mjs"), "utf8")
    .replace('require("../lensiq-omr.js")', `require(${JSON.stringify(resolve(HERE, "..", "lensiq-omr.js"))})`)
    .replace(/\nif \(process\.argv\[1\][\s\S]*$/, "\n")
    + "\nexport { Paper, drawPrinted, markX, markTick, clearMark, pencilInk, PEN, photograph };\n";
  const tmp = join(tmpdir(), `omr-x-gen-parts-${process.pid}.mjs`);
  writeFileSync(tmp, src);
  try { return await import(pathToFileURL(tmp).href); } finally { unlinkSync(tmp); }
}

const FMTS = [{ n: 30, choices: 4, labels: "en", idDigits: 0 }, { n: 75, choices: 5, labels: "num", idDigits: 10 }, { n: 10, choices: 5, labels: "th", idDigits: 3 },
  { n: 100, choices: 4, labels: "en", idDigits: 5 }, { n: 50, choices: 5, labels: "th", idDigits: 8 }];

function scenarios(G) {
  const light = (lo, hi) => (P, row, a, b, rng) => { (rng() < 0.6 ? G.markX : G.markTick)(P, row[a], rng, G.pencilInk(lo + rng() * (hi - lo)), 0.3 + rng() * 0.12, 1, 0.45); return { m: [a], amb: true }; };
  const edge = (draw, ink) => (P, row, a, b, rng) => {
    const bx = row[a], ang = rng() * 2 * Math.PI, off = 1.0 + rng() * 1.5;
    const k = ink === "pen" ? G.PEN.black() : G.pencilInk(0.15 + rng() * 0.3);
    draw(P, { x: bx.x + Math.cos(ang) * off, y: bx.y + Math.sin(ang) * off, s: bx.s }, rng, k, ink === "pen" ? 0.35 + rng() * 0.25 : 0.3 + rng() * 0.12, 1, ink === "pen" ? 0 : 0.45);
    return { m: [a], amb: "edge" };
  };
  return {
    light_05_10: light(0.05, 0.10), light_10_15: light(0.10, 0.15), light_15_20: light(0.15, 0.20),
    light_30_45: (P, row, a, b, rng) => { (rng() < 0.6 ? G.markX : G.markTick)(P, row[a], rng, G.pencilInk(0.30 + rng() * 0.15), 0.3 + rng() * 0.12, 1, 0.45); return { m: [a], amb: "either" }; },
    edge_x_pen: edge(G.markX, "pen"), edge_tick_pen: edge(G.markTick, "pen"), edge_x_pencil: edge(G.markX, "pencil"), edge_tick_pencil: edge(G.markTick, "pencil"),
    small_dash: (P, row, a, b, rng) => { const bx = row[a], l = 0.5 + rng() * 0.6, an = rng() * Math.PI, ox = (rng() - 0.5) * 1.6, oy = (rng() - 0.5) * 1.6; P.seg(bx.x + ox - Math.cos(an) * l, bx.y + oy - Math.sin(an) * l, bx.x + ox + Math.cos(an) * l, bx.y + oy + Math.sin(an) * l, 0.4 + rng() * 0.2, G.PEN.black(), 1, rng, 0); return { m: [a], amb: "either" }; },
    pen_plus_light: (P, row, a, b, rng) => { G.markX(P, row[a], rng, G.PEN.black(), 0.4, 1, 0); G.markX(P, row[b], rng, G.pencilInk(0.15 + rng() * 0.15), 0.3 + rng() * 0.12, 1, 0.45); return { m: [a], amb: true }; },
    two_small: (P, row, a, b, rng) => { G.markX(P, row[a], rng, G.PEN.black(), 0.4, 1, 0); const bx = row[b]; G.markX(P, { x: bx.x, y: bx.y, s: bx.s * 0.45 }, rng, G.PEN.black(), 0.35, 1, 0); return { m: [a, b].sort((x, y) => x - y), amb: true }; },
    half_circle: (P, row, a, b, rng) => { const bx = row[a], r = bx.s + 1.1, a0 = rng() * 2 * Math.PI, sw = 2 * Math.PI * (0.6 + rng() * 0.2), pts = []; for (let i = 0; i <= 36; i++) { const t = a0 + sw * i / 36; pts.push([bx.x + r * Math.cos(t), bx.y + r * Math.sin(t)]); } P.path(pts, 0.45, G.PEN.black(), 1, rng, 0); return { m: [a], amb: "either" }; },
    x: (P, row, a, b, rng, L) => { G.clearMark(P, row[a], "x", rng, L.ring.q); return { m: [a], amb: false }; },
    empty: () => ({ m: [], amb: false })
  };
}

export async function runBreak(sets) {
  const G = await generatorParts(), SC = scenarios(G), NAMES = Object.keys(SC), out = {};
  for (const [set, bases] of Object.entries(sets)) {
    const R = out[set] = { bases, sheets: 0, refused: {}, id: { n: 0, ok: 0, silent: 0 }, sc: {}, silent: [] };
    for (const base of bases) for (const [gi, g] of ["scan", "phone", "side"].entries()) for (const [li, l] of ["even", "dim", "uneven"].entries()) for (let fi = 0; fi < FMTS.length; fi++) {
      const rng = G.mulberry32(base + gi * 1000 + li * 100 + fi + 1), fmt = FMTS[fi], examCode = 1 + Math.floor(rng() * 4095);
      const L = O.layout({ kind: "box", n: fmt.n, choices: fmt.choices, idDigits: fmt.idDigits, labels: fmt.labels, examCode });
      const P = new G.Paper(rng); G.drawPrinted(P, L, rng);
      const rows = L.q.map(row => { const name = NAMES[Math.floor(rng() * NAMES.length)], C = row.length, a = Math.floor(rng() * C); let b = Math.floor(rng() * (C - 1)); if (b >= a) b++; return { name, t: SC[name](P, row, a, b, rng, L) }; });
      let sidT = ""; L.id.forEach(col => { const v = Math.floor(rng() * 10); sidT += v; G.clearMark(P, col[v], "x", rng, L.ring.id); });
      const ph = G.photograph(P, g, l, rng), { rgb, w, h } = ph, rgba = new Uint8ClampedArray(w * h * 4);
      for (let p = 0; p < w * h; p++) { rgba[p * 4] = rgb[p * 3]; rgba[p * 4 + 1] = rgb[p * 3 + 1]; rgba[p * 4 + 2] = rgb[p * 3 + 2]; rgba[p * 4 + 3] = 255; }
      const gray = O.toGray(rgba, w, h);
      for (const mode of MODES) {
        const r = O.read(gray, w, h, L, { cancel: mode });
        const why = !r.ok ? r.why : !r.code.match ? "format" : r.code.examMatch === false ? "exam" : null;
        if (mode === "blackout") { R.sheets++; if (why) R.refused[why] = (R.refused[why] || 0) + 1; }
        rows.forEach((row, q) => {
          const X = R.sc[row.name + " | " + mode] = R.sc[row.name + " | " + mode] || { rows: 0, refusedRows: 0, flagged: 0, right: 0, silent: 0 };
          X.rows++;
          if (why) { X.refusedRows++; return; }
          const fl = r.flags[q] === "multi" || r.flags[q] === "unsure", ok = same(r.marks[q], row.t.m);
          if (fl) { X.flagged++; return; }
          const silent = row.t.amb === true ? true : !ok;
          if (ok) X.right++;
          if (silent) { X.silent++; R.silent.push(`${row.name} | ${mode}: base ${base} ${g}-${l} ${fmt.n}x${fmt.choices} q${q + 1} truth ${JSON.stringify(row.t.m)} read ${JSON.stringify(r.marks[q])} flag '${r.flags[q]}' kinds ${r.kinds[q].join("")} grain ${r.quality.grain} ppm ${r.quality.ppm}`); }
        });
        if (!why && mode === "blackout") for (let d = 0; d < L.idDigits; d++) { R.id.n++; if (r.id[d] === sidT[d]) R.id.ok++; else if (r.id[d] !== "?" && !r.idFlags[d]) R.id.silent++; }
      }
    }
  }
  return out;
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  assertLocked("omr-xfix3-1207", ["bases.json"]);
  const man = JSON.parse(readFileSync(join(DIR, "bases.json"), "utf8"));
  const want = (arg("--sets") || "new,fable,mine").split(","), sets = {};
  for (const k of want) sets[k] = man[k];
  const res = await runBreak(sets);
  let pass = true;
  for (const [set, R] of Object.entries(res)) {
    const silent = Object.values(R.sc).reduce((s, X) => s + X.silent, 0), ok = silent === 0 && R.id.silent === 0;
    pass = pass && ok;
    console.log(`${ok ? "PASS" : "FAIL"} break ${set} (${R.bases.length} bases, ${R.sheets} sheets, refused ${JSON.stringify(R.refused)}): silent rows ${silent}; ID digits ${R.id.ok}/${R.id.n}, unflagged wrong ${R.id.silent}`);
    for (const [k, X] of Object.entries(R.sc).sort()) console.log(`   ${k.padEnd(28)} rows ${X.rows} (refused sheets ${X.refusedRows}) flagged ${X.flagged} unflagged-right ${X.right} SILENT ${X.silent}`);
    for (const s of R.silent.slice(0, 40)) console.log("   silent: " + s);
  }
  let std = null;
  if (want.includes("new")) {
    const { run } = await import("./omr-x-heldout.mjs");
    std = run({ new: man.new }, 3);
    for (const mode of MODES) {
      const A = std.new.modes[mode], ok = A.silent === 0 && A.ambFlagged === A.amb;
      pass = pass && ok;
      const pct = (k, n) => n ? (100 * k / n).toFixed(2) + " %" : "—";
      console.log(`${ok ? "PASS" : "FAIL"} 36-sheet design, new bases (${A.sheets} sheets) cancel=${mode}: silent ${A.silent}, ambiguous flagged ${A.ambFlagged}/${A.amb}, refused ${A.refused}/${A.sheets} ${JSON.stringify(A.why)}, clear correct ${A.clearOk}/${A.clear} = ${pct(A.clearOk, A.clear)} of all clear rows (${A.clearOk}/${A.readClear} = ${pct(A.clearOk, A.readClear)} of the rows of read sheets), clear rows flagged ${A.clearFlagged}`);
      for (const s of A.silentRows) console.log("   silent: " + s);
    }
  }
  if (arg("--json")) writeFileSync(arg("--json"), JSON.stringify({ break: res, design: std }, null, 1));
  process.exit(pass ? 0 : 1);
}
