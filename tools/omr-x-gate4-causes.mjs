#!/usr/bin/env node
// tools/omr-x-gate4-causes.mjs — SYNTHETIC diagnostic for break gate 4 (omr-gate4-1229, lane O2). Same sheets, same random draws
// and same scoring as tools/omr-x-break4.mjs (the locked generator through generatorParts()), but it also records, for every
// row, the darkness of the pencil mark (the ink value drawn), its shape and the reader's box features, so the silent rows at
// >= 15 % darkness can be split by cause. No threshold is read from or written to anything; the reader is only observed.
//   node tools/omr-x-gate4-causes.mjs [--sets new4,new3,fable,mine] [--json out.json] [--bases N]
import { createRequire } from "node:module";
import Module from "node:module";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { generatorParts, FMTS, NOISE } from "./omr-x-break4.mjs";
import { assertLocked } from "./eval-guard.mjs";

const require = createRequire(import.meta.url);
const HERE = dirname(fileURLToPath(import.meta.url));
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
// observe the reader: a temp copy of the box module that also hands out faintThresholds (the reader code itself is unchanged)
const boxPath = arg("--box") ? resolve(arg("--box")) : resolve(HERE, "..", "lensiq-omr-box.js"); // --box: another copy of the reader file (before / after runs)
const boxSrc = readFileSync(boxPath, "utf8").replace("return { BOX, PPM_MIN,", "return { faintThresholds, robust, BOX, PPM_MIN,");
const tmpBox = join(tmpdir(), `omr-box-obs-${process.pid}.cjs`);
writeFileSync(tmpBox, boxSrc);
let OBS = null;
const origLoad = Module._load;
Module._load = function (req, parent, ...r) {
  if (/lensiq-omr-box\.js$/.test(req)) {
    const real = require(tmpBox);
    return deps => {
      const api = real(deps);
      const rb = api.readBoxes;
      api.readBoxes = (gray, w, h, L, loc, pts, o) => {
        if (OBS) {
          const fq = L.q.map(row => row.map(b => api.boxFeatures(gray, w, h, loc.H, b, L.ring.q)));
          const fn = L.noAnswer ? L.none.map(b => api.boxFeatures(gray, w, h, loc.H, b, L.ring.q)) : null;
          OBS.fq = fq; OBS.fz = api.faintThresholds(fn ? fq.concat([fn]) : fq);
          // the same per-row faint-line threshold the reader computes (lightest quarter of the 5-row neighbourhood)
          OBS.faintAt = q => { const col = L.qcol[q].col, near = []; for (let k = Math.max(0, q - 2); k <= Math.min(L.n - 1, q + 2);
            k++) if (L.qcol[k].col === col) for (const f of fq[k]) near.push(f.line); const t = near.sort((x, y) => x - y); return Math.max(api.BOX.lineMin,
              api.BOX.lineK * (t.length ? t[t.length >> 2] : 0)); };
        }
        return rb(gray, w, h, L, loc, pts, o);
      };
      return api;
    };
  }
  return origLoad.call(this, req, parent, ...r);
};
delete require.cache[require.resolve("../lensiq-omr.js")]; // load it again, so the observing box module is the one it uses
export const FEAT = ["line", "lineN", "lx", "lr", "rel", "relLine", "c", "cK", "ring", "ringF", "dirs", "dirsF", "border", "ppm", "peak", "edges"];
const O = require("../lensiq-omr.js");

export async function runCauses(sets, log = () => {}) {
  const G0 = await generatorParts();
  let lastD = 0, lastShape = "";
  const G = { ...G0, pencilInk: d => { lastD = d; return G0.pencilInk(d); },
    markX: (...a) => { lastShape = "X"; return G0.markX(...a); }, markTick: (...a) => { lastShape = "tick"; return G0.markTick(...a); },
    markCircle: (...a) => { lastShape = "circle"; return G0.markCircle(...a); } };
  const pen = (P, bx, rng) => { const wd = 0.35 + rng() * 0.25; (rng() < 0.5 ? G.markX : G.markTick)(P, bx, rng, G.PEN.black(), wd, 1, 0); };
  const lightInk = rng => G.pencilInk(0.05 + rng() * 0.25);
  const SC = {
    pen_light: (P, row, a, b, rng) => { pen(P, row[a], rng); (rng() < 0.5 ? G.markX : G.markTick)(P, row[b], rng, lightInk(rng), 0.3 + rng() * 0.12, 1, 0.45);
      return { m: [a], amb: true, b, d: lastD, shape: lastShape }; },
    pen_lightcircle: (P, row, a, b, rng, L) => { pen(P, row[a], rng); G.markCircle(P, row[b], rng, lightInk(rng), 0.3 + rng() * 0.12, 1, 0.45, L.ring.q);
      return { m: [a], amb: true, b, d: lastD, shape: "circle" }; },
    pen_only: (P, row, a, b, rng) => { pen(P, row[a], rng); return { m: [a], amb: false }; }
  };
  const NAMES = Object.keys(SC), out = {};
  for (const [set, bases] of Object.entries(sets)) {
    const R = out[set] = { sheets: 0, refusedSheets: 0, rows: [], raw: [], idSilent: 0, idN: 0 };
    for (const base of bases) {
      for (const [gi, g] of ["scan", "phone", "side"].entries()) for (const [li, l] of ["even", "dim", "uneven"].entries()) for (let fi = 0; fi < FMTS.length; fi++) {
        const rng = G.mulberry32(base + gi * 1000 + li * 100 + fi + 1), fmt = FMTS[fi], examCode = 1 + Math.floor(rng() * 4095);
        const ppmT = 3.0 + rng() * 2.5, noise = NOISE[0] + rng() * (NOISE[1] - NOISE[0]);
        const L = O.layout({ kind: "box", n: fmt.n, choices: fmt.choices, idDigits: fmt.idDigits, labels: fmt.labels, examCode });
        const P = new G.Paper(rng); G.drawPrinted(P, L, rng);
        const rows = L.q.map(row => { const name = NAMES[Math.floor(rng() * NAMES.length)], C = row.length, a = Math.floor(rng() * C);
          let b = Math.floor(rng() * (C - 1)); if (b >= a) b++; return { name, t: SC[name](P, row, a, b, rng, L) }; });
        let sidT = ""; L.id.forEach(col => { const v = Math.floor(rng() * 10); sidT += v; G.clearMark(P, col[v], "x", rng, L.ring.id); });
        globalThis.__omrBreak4 = { ppm: ppmT, noise };
        const ph = G.photograph(P, g, l, rng);
        globalThis.__omrBreak4 = null;
        const { rgb, w, h } = ph, rgba = new Uint8ClampedArray(w * h * 4);
        for (let p = 0; p < w * h; p++) { rgba[p * 4] = rgb[p * 3]; rgba[p * 4 + 1] = rgb[p * 3 + 1]; rgba[p * 4 + 2] = rgb[p * 3 + 2]; rgba[p * 4 + 3] = 255; }
        const gray = O.toGray(rgba, w, h);
        OBS = {};
        const r = O.read(gray, w, h, L, { cancel: "blackout" });
        const obs = OBS; OBS = null;
        const why = !r.ok ? r.why : !r.code.match ? "format" : r.code.examMatch === false ? "exam" : null;
        R.sheets++;
        if (why) { R.refusedSheets++; continue; }
        const qa = r.quality || {}, sheet = { g, l, fmt: fmt.n + "x" + fmt.choices, ppmT: +ppmT.toFixed(2), noise: +noise.toFixed(1), grain: qa.grain, vouch: !!qa.vouch,
          tx: obs.fz && +obs.fz.tx.toFixed(3), tr: obs.fz && +obs.fz.tr.toFixed(3) };
        if (obs.fq && arg("--raw")) R.raw.push({ sheet, truth: rows.map(x => ({ name: x.name, m: x.t.m, b: x.t.b ?? null, d: x.t.d ?? null, shape: x.t.shape ?? null })), pool: obs.fz.pool,
          F: obs.fq.map(row => row.map(f => FEAT.map(k => +(+f[k]).toFixed(5)))), flags: r.flags.slice(), kinds: r.kinds.map(k => k.join("")) });
        if (arg("--dump") && obs.fq) {
          // scratch cache for offline experiments: the sheets with a silent row at >= 15 % darkness, and every 8th other one
          const hs = rows.some((row, q) => row.t.d >= 0.15 && !(r.flags[q] === "multi" || r.flags[q] === "unsure"));
          if (hs || R.sheets % 8 === 0) { const id = `${set}-${R.sheets}`; mkdirSync(arg("--dump"), { recursive: true });
            writeFileSync(join(arg("--dump"), id + ".json"), JSON.stringify({ id, w, h, fi, examCode, hs, truth: rows.map(x => ({ name: x.name, m: x.t.m,
              b: x.t.b ?? null, d: x.t.d ?? null })), flags: r.flags, marks: r.marks }));
            writeFileSync(join(arg("--dump"), id + ".gray"), Buffer.from(Uint8Array.from(gray, v => Math.max(0, Math.min(255, Math.round(v)))))); } }
        rows.forEach((row, q) => {
          const fl = r.flags[q] === "multi" || r.flags[q] === "unsure", ok = same(r.marks[q], row.t.m);
          const silent = !fl && (row.t.amb === true ? true : !ok);
          const rec = { name: row.name, sheet, fl, ok, silent, kinds: r.kinds[q].join(""), d: row.t.d ?? null, shape: row.t.shape ?? null, b: row.t.b ?? null, a: row.t.m[0] };
          if (row.t.b != null && obs.fq) {
            const f = obs.fq[q][row.t.b];
            rec.f = { line: f.line, lineN: f.lineN, lx: f.lx, lr: f.lr, rel: f.rel, relLine: f.relLine, c: f.c, cK: f.cK, ring: f.ring, ringF: f.ringF, dirs: f.dirs,
              dirsF: f.dirsF, border: f.border, ppm: f.ppm, peak: f.peak, thrLine: obs.faintAt(q), tx: obs.fz.tx, tr: obs.fz.tr, ptxt: f.lx / obs.fz.tx, ptr: f.lr / obs.fz.tr };
            rec.penKind = r.kinds[q][row.t.m[0]];
            rec.pencilKind = r.kinds[q][row.t.b];
          }
          R.rows.push(rec);
        });
        for (let d = 0; d < L.idDigits; d++) { R.idN++; if (r.id[d] !== sidT[d] && r.id[d] !== "?" && !r.idFlags[d]) R.idSilent++; }
      }
      log(`  ${set} base ${base} done (${R.sheets} sheets, ${R.rows.length} rows)`);
    }
  }
  return out;
}

export function summarise(R) {
  const S = { sheets: R.sheets, refusedSheets: R.refusedSheets, idSilent: R.idSilent, idN: R.idN, byName: {}, hard: { rows: 0, silent: 0, flagged: 0, kindsSilent: {} },
    light: { rows: 0, silent: 0 } };
  for (const x of R.rows) {
    const N = S.byName[x.name] = S.byName[x.name] || { rows: 0, flagged: 0, right: 0, silent: 0 };
    N.rows++; if (x.fl) N.flagged++; else if (x.ok) N.right++; if (x.silent) N.silent++;
    if (x.d != null) { const H = x.d >= 0.15 ? S.hard : S.light; H.rows++; if (x.silent) { H.silent++; if (H.kindsSilent) H.kindsSilent[x.kinds.replace(/[^A-Z]/g,
      "")] = 0; } if (x.fl && H.flagged != null) H.flagged++; }
  }
  return S;
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  assertLocked("omr-xfix4-1207", ["bases.json"]);
  const man = JSON.parse(readFileSync(join(homedir(), "LENSIQ-field", "evals", "omr-xfix4-1207", "bases.json"), "utf8"));
  const want = (arg("--sets") || "new4,new3,fable,mine").split(","), sets = {}, nb = +(arg("--bases") || 99);
  for (const k of want) sets[k] = man[k].slice(0, nb);
  if (arg("--seeds")) { for (const k of Object.keys(sets)) delete sets[k]; sets.custom = arg("--seeds").split(",").map(Number); }
  const res = await runCauses(sets, s => console.error(s));
  for (const [set, R] of Object.entries(res)) console.log(set, JSON.stringify(summarise(R)));
  if (arg("--json")) writeFileSync(arg("--json"), JSON.stringify(res));
}
