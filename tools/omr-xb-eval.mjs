#!/usr/bin/env node
// tools/omr-xb-eval.mjs — gate of the option (b) PROTOTYPE (X-sheet + one printed "no answer" box per row; owner order
// inbox 99 slot S2). Written and locked (evals-locks/omr-xb-1208.sha256) with the set BEFORE any reader support.
// Reads every sheet exactly as omr.js does (toGray -> read(gray, w, h, layout({kind: "box", ..., noAns: true}), {cancel})),
// both teacher settings. The layout must give L.na[q] = the no-answer box of row q at the position tools/omr-xb-gen.mjs
// prints it (checked; exit 2 otherwise, e.g. before the reader knows the box).
// Per row (truth in the manifest / generator):
//   flagged    flag multi / unsure, or any row of a refused sheet
//   silent     ambiguous and not flagged; clear and read != truth and not flagged; "either" and read != truth and not
//              flagged. An explicit blank (no-answer box marked) is CORRECT when read as no answer ([]) without a flag.
//   flag rate  flagged rows / all rows; extra flags = flagged clear rows (answers + explicit blanks) / clear rows
// Gate (exit 1 otherwise), both settings, locked set and --bases (the 12 bases of bases.json, the same 36-cell design):
//   silent 0; every ambiguous row flagged or refused; extra flags on the CLEAR-PHONE subset (phone or side, even light;
//   the omr-x definition) <= 10 %. Reported: per class, per cell, "both" rows (answer + no-answer mark) flagged.
// Numbers only; synthetic sheets; nothing written except --json.
//   node tools/omr-xb-eval.mjs [--bases] [--json <out.json>]
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { assertLocked } from "./eval-guard.mjs";
import { decodePngRgb, MODES } from "./omr-x-eval.mjs";
import { naBoxes, generatorParts, makeSheetB } from "./omr-xb-gen.mjs";

const require = createRequire(import.meta.url);
const O = require("../lensiq-omr.js");
const DIR = join(homedir(), "LENSIQ-field", "evals", "omr-xb-1208");
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
const isClearPhone = (g, l) => (g === "phone" || g === "side") && l === "even";
const acc = () => ({ sheets: 0, refused: 0, rows: 0, flagged: 0, clear: 0, clearFl: 0, amb: 0, ambFl: 0, silent: 0, both: 0, bothFl: 0, silentRows: [] });

export function layoutB(s) {
  const L = O.layout({ kind: "box", n: s.n, choices: s.choices, idDigits: s.idDigits, labels: s.labels, examCode: s.examCode, noAns: true });
  const want = naBoxes(L);
  if (!L.na || L.na.length !== want.length || L.na.some((b, q) => Math.abs(b.x - want[q].x) > 0.01 || Math.abs(b.y - want[q].y) > 0.01))
    throw new Error("layout has no no-answer boxes at the printed position (reader support missing)");
  return L;
}
function add(sheet, r, mode, accs, tag) {
  const refused = !r ? "markers" : !r.ok ? r.why : !r.code.match ? "format" : r.code.examMatch === false ? "exam" : null;
  for (const A of accs) { A.sheets++; if (refused) A.refused++; }
  sheet.rows.forEach((row, q) => {
    const fl = !!refused || r.flags[q] === "multi" || r.flags[q] === "unsure", ok = !refused && same(r.marks[q], row.m);
    const silent = !fl && (row.amb === true || !ok);
    for (const A of accs) {
      A.rows++; if (fl) A.flagged++;
      if (row.amb === true) { A.amb++; if (fl) A.ambFl++; } else if (row.amb === false) { A.clear++; if (fl) A.clearFl++; }
      if (row.cat === "both") { A.both++; if (fl) A.bothFl++; }
      if (silent) { A.silent++; if (A.silentRows.length < 30) A.silentRows.push(`${tag} q${q + 1} ${row.cat}${row.d ? " d" + row.d : ""} truth ${JSON.stringify(row.m)} read ${JSON.stringify(r.marks[q])} flag '${r.flags[q]}'`); }
    }
  });
}
function groups(R, cat, g, l) { return [R.all = R.all || acc(), R[`${g}-${l}`] = R[`${g}-${l}`] || acc(), R[isClearPhone(g, l) ? "CLEAR-PHONE" : "other"] = R[isClearPhone(g, l) ? "CLEAR-PHONE" : "other"] || acc()]; }
function perClass(C, sheet, r, mode) {
  const refused = !r || !r.ok || !r.code.match || r.code.examMatch === false;
  sheet.rows.forEach((row, q) => { const X = C[row.cat] = C[row.cat] || { rows: 0, flagged: 0, silent: 0 }; X.rows++;
    const fl = refused || r.flags[q] === "multi" || r.flags[q] === "unsure"; if (fl) X.flagged++; else if (row.amb === true || !same(r.marks[q], row.m)) X.silent++; });
}

export function lockedSet() {
  const man = JSON.parse(readFileSync(join(DIR, "manifest.json"), "utf8"));
  assertLocked("omr-xb-1208", ["manifest.json", ...man.sheets.map(s => s.file)]);
  const out = {}; for (const mode of MODES) out[mode] = { R: {}, C: {} };
  for (const s of man.sheets) {
    const { rgba, w, h } = decodePngRgb(readFileSync(join(DIR, s.file))), L = layoutB(s), gray = O.toGray(rgba, w, h);
    for (const mode of MODES) { const r = O.read(gray, w, h, L, { cancel: mode }); add(s, r, mode, groups(out[mode].R, null, s.geom, s.light), s.file); perClass(out[mode].C, s, r, mode); }
  }
  return out;
}
export async function basesSet() {
  assertLocked("omr-xb-1208", ["bases.json"]);
  const { bases, per } = JSON.parse(readFileSync(join(DIR, "bases.json"), "utf8")), G = await generatorParts();
  const out = {}; for (const mode of MODES) out[mode] = { R: {}, C: {} };
  for (const base of bases) for (const g of G.GEOMETRIES) for (const l of G.LIGHTS) for (let i = 0; i < (per || 1); i++) {
    const s = makeSheetB(G, g, l, i, base), { rgb, w, h } = s.ph, rgba = new Uint8ClampedArray(w * h * 4);
    for (let p = 0; p < w * h; p++) { rgba[p * 4] = rgb[p * 3]; rgba[p * 4 + 1] = rgb[p * 3 + 1]; rgba[p * 4 + 2] = rgb[p * 3 + 2]; rgba[p * 4 + 3] = 255; }
    const L = layoutB({ n: s.fmt.n, choices: s.fmt.choices, idDigits: 5, labels: s.fmt.labels, examCode: s.examCode }), gray = O.toGray(rgba, w, h);
    for (const mode of MODES) { const r = O.read(gray, w, h, L, { cancel: mode }); add(s, r, mode, groups(out[mode].R, null, g, l), `${base}/${g}-${l}-${i}`); perClass(out[mode].C, s, r, mode); }
  }
  return out;
}
const pct = (k, n) => n ? (100 * k / n).toFixed(1) + " %" : "—";
export function judge(name, res) {
  let pass = true;
  for (const mode of MODES) {
    const { R, C } = res[mode], A = R.all, P = R["CLEAR-PHONE"] || acc();
    const ok = A.silent === 0 && A.ambFl === A.amb && P.clear > 0 && P.clearFl / P.clear <= 0.10;
    pass = pass && ok;
    console.log(`${ok ? "PASS" : "FAIL"} ${name} cancel=${mode}: silent ${A.silent}, ambiguous flagged ${A.ambFl}/${A.amb}, CLEAR-PHONE extra flags ${pct(P.clearFl, P.clear)} (${P.clearFl}/${P.clear}) (gate <= 10 %), ` +
      `CLEAR-PHONE flag rate ${pct(P.flagged, P.rows)}, all flag rate ${pct(A.flagged, A.rows)}, refused ${A.refused}/${A.sheets}, "both" rows flagged ${A.bothFl}/${A.both}`);
    console.log("   per cell (flag rate | extra flags | silent): " + Object.keys(R).filter(k => k.includes("-") && k !== "CLEAR-PHONE").sort().map(k => `${k} ${pct(R[k].flagged, R[k].rows)} | ${pct(R[k].clearFl, R[k].clear)} | ${R[k].silent}`).join("; "));
    console.log("   per class (flagged / rows, silent): " + Object.entries(C).map(([k, X]) => `${k} ${X.flagged}/${X.rows} s${X.silent}`).join("; "));
    for (const s of A.silentRows) console.log("   silent: " + s);
  }
  return pass;
}
const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  let pass; const json = {};
  try {
    json.locked = lockedSet(); pass = judge("locked omr-xb-1208 (36 sheets)", json.locked);
    if (process.argv.includes("--bases")) { json.bases = await basesSet(); pass = judge("bases (12 x 36 sheets)", json.bases) && pass; }
  } catch (e) { console.error(String(/** @type {any} */ (e).message || e)); process.exit(2); }
  if (arg("--json")) writeFileSync(resolve(arg("--json")), JSON.stringify(json, null, 1) + "\n");
  process.exit(pass ? 0 : 1);
}
