#!/usr/bin/env node
// tools/omr-x-eval.mjs — measures the X-sheet reader (lensiq-omr.js read() on a layout({kind: "box"}), exactly as omr.js
// processGray() calls it: RGB -> toGray -> read(gray, w, h, L, {cancel})) on the locked synthetic set made by
// tools/omr-x-eval-gen.mjs. Numbers only; no image is written. Source of every number: synthetic (programmatically drawn
// sheets), not field data.
//
//   node tools/omr-x-eval.mjs [--dir ~/LENSIQ-field/evals/omr-x] [--json <out.json>] [--md <out.md>]
//
// eval-guard first (owner rule 2026-11-13): manifest.json and every PNG it names must be under ~/LENSIQ-field/evals/omr-x/
// with their sha256 committed in evals-locks/omr-x.sha256 at HEAD, or nothing is measured (exit 2).
//
// Per row (question), for each teacher setting (cancel "blackout" = default, and "none"), from the manifest truth:
//   clear row      the expected answer is unambiguous (X, tick, circle, blue pen, dark pencil, empty; plus fill under "none"
//                  and cancel + X under "blackout"). CORRECT = the marks read equal the truth AND the row is not flagged
//                  "multi" / "unsure" (a flagged clear row is teacher work, counted as not correct). A row on a refused
//                  sheet counts as not correct.
//   ambiguous row  two marks, too-light pencil, a lone blacked-out box under "blackout", cancel + X under "none".
//                  FLAGGED = flag "multi" or "unsure" (the page counts it in "needs check"). A refused sheet is flagged
//                  as a whole (the page reads nothing from it and says why).
//   silent wrong   a row whose marks differ from the truth with no multi / unsure flag (clear or ambiguous) — target 0.
// Targets (entry 89): clear correct >= 99.5 %, ambiguous flagged = 100 %. 95 % intervals: Wilson score.
import { createRequire } from "node:module";
import { inflateSync } from "node:zlib";
import { readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { assertLocked } from "./eval-guard.mjs";

const require = createRequire(import.meta.url);
const O = require("../lensiq-omr.js");
export const MODES = ["blackout", "none"];

/** decode the 8-bit RGB, filter-0 PNGs written by omr-x-eval-gen.mjs -> {rgba, w, h} */
export function decodePngRgb(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error("not a PNG");
  let off = 8, w = 0, h = 0; const idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off), type = buf.toString("ascii", off + 4, off + 8), data = buf.subarray(off + 8, off + 8 + len);
    if (type === "IHDR") { w = data.readUInt32BE(0); h = data.readUInt32BE(4); if (data[8] !== 8 || data[9] !== 2) throw new Error("expects 8-bit RGB"); }
    else if (type === "IDAT") idat.push(data);
    else if (type === "IEND") break;
    off += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat)), rgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    if (raw[y * (w * 3 + 1)] !== 0) throw new Error("expects filter 0");
    for (let x = 0; x < w; x++) { const s = y * (w * 3 + 1) + 1 + x * 3, d = (y * w + x) * 4; rgba[d] = raw[s]; rgba[d + 1] = raw[s + 1]; rgba[d + 2] = raw[s + 2]; rgba[d + 3] = 255; }
  }
  return { rgba, w, h };
}
export function wilson(k, n, z = 1.96) {
  if (!n) return [null, null];
  const p = k / n, d = 1 + z * z / n, c = (p + z * z / (2 * n)) / d, m = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d;
  return [Math.max(0, c - m), Math.min(1, c + m)];
}
const pct = (k, n) => n ? (100 * k / n).toFixed(2) : "—";
const ci = (k, n) => { const [a, b] = wilson(k, n); return a == null ? "—" : `${(100 * a).toFixed(2)}–${(100 * b).toFixed(2)}`; };
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

export function newAcc() { return { sheets: 0, refused: 0, why: {}, clear: 0, clearOk: 0, clearFlagged: 0, amb: 0, ambFlagged: 0, silent: 0, ids: 0, idOk: 0, idSilent: 0, ms: [] }; }
/** scores one read result r (or null = refused, with why) against one manifest sheet, into accumulators */
export function score(sheet, r, mode, accs, perCat) {
  const refused = !r ? "markers" : !r.ok ? r.why : !r.code.match ? "format" : r.code.examMatch === false ? "exam" : null;
  for (const A of accs) { A.sheets++; if (refused) { A.refused++; A.why[refused] = (A.why[refused] || 0) + 1; } }
  sheet.rows.forEach((row, q) => {
    const t = row.truth[mode], C = perCat && (perCat[row.cat] = perCat[row.cat] || { clear: 0, clearOk: 0, amb: 0, ambFlagged: 0, silent: 0 });
    const flagged = !refused && (r.flags[q] === "multi" || r.flags[q] === "unsure");
    const ok = !refused && same(r.marks[q], t.m);
    for (const X of C ? accs.concat([C]) : accs) {
      if (t.amb) { X.amb++; if (refused || flagged) X.ambFlagged++; else X.silent++; }
      else { X.clear++; if (ok && !flagged) X.clearOk++; if (flagged) X.clearFlagged++; if (!refused && !ok && !flagged) X.silent++; }
    }
  });
  if (!refused) for (let d = 0; d < sheet.idDigits; d++) {
    const got = r.id[d], ok = got === sheet.sid[d];
    for (const A of accs) { if (A.ids == null) continue; A.ids++; if (ok) A.idOk++; else if (got !== "?" && !r.idFlags[d]) A.idSilent++; }
  }
  return refused;
}

export function measure(dir) {
  const man = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8"));
  const guard = assertLocked("omr-x", ["manifest.json", ...man.sheets.map(s => s.file)]);
  const res = {};
  for (const mode of MODES) res[mode] = { all: newAcc(), by: {}, cats: {} };
  const perSheet = [];
  for (const s of man.sheets) {
    const { rgba, w, h } = decodePngRgb(readFileSync(join(dir, s.file)));
    const L = O.layout({ kind: "box", n: s.n, choices: s.choices, idDigits: s.idDigits, labels: s.labels, examCode: s.examCode });
    for (const mode of MODES) {
      const t0 = process.hrtime.bigint(), gray = O.toGray(rgba, w, h), r = O.read(gray, w, h, L, { cancel: mode }), ms = Number(process.hrtime.bigint() - t0) / 1e6;
      const R = res[mode], key = `${s.geom}-${s.light}`;
      R.by[key] = R.by[key] || newAcc(); R.by["geom:" + s.geom] = R.by["geom:" + s.geom] || newAcc(); R.by["light:" + s.light] = R.by["light:" + s.light] || newAcc();
      const accs = [R.all, R.by[key], R.by["geom:" + s.geom], R.by["light:" + s.light]];
      for (const A of accs) A.ms.push(ms);
      const refused = score(s, r, mode, accs, R.cats);
      if (mode === "blackout") perSheet.push({ file: s.file, refused, ms: +ms.toFixed(1), unsure: r && r.ok ? r.quality.unsure : null });
    }
  }
  return { guard, man, res, perSheet };
}

export function report(out) {
  const rows = [], med = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };
  rows.push(`OMR X-sheet — synthetic locked set (${out.man.sheets.length} sheets), lensiq-omr.js read() as omr.js calls it`);
  rows.push(`eval-guard: phase ${out.guard.phase}, ${out.guard.files.length} files match ${out.guard.lockFile} (commit ${out.guard.lockCommit})`);
  for (const mode of MODES) {
    const R = out.res[mode];
    rows.push("", `### teacher setting cancel = "${mode}"${mode === "blackout" ? " (default)" : ""}`, "");
    rows.push("| group | sheets read | clear rows | clear correct % (95 % CI) | clear rows flagged | ambiguous rows | ambiguous flagged % (95 % CI) | silent wrong rows | ID digits ok / silent wrong | read ms (median) |");
    rows.push("|---|---|---|---|---|---|---|---|---|---|");
    const keys = Object.keys(R.by).sort((a, b) => (a.includes(":") ? 1 : 0) - (b.includes(":") ? 1 : 0) || a.localeCompare(b));
    for (const [name, X] of [...keys.map(k => [k, R.by[k]]), ["ALL", R.all]]) {
      rows.push(`| ${name} | ${X.sheets - X.refused}/${X.sheets}${X.refused ? " (refused: " + Object.entries(X.why).map(([k, v]) => k + " " + v).join(", ") + ")" : ""} | ${X.clear} | ` +
        `${pct(X.clearOk, X.clear)} (${ci(X.clearOk, X.clear)}) | ${X.clearFlagged} | ${X.amb} | ${pct(X.ambFlagged, X.amb)} (${ci(X.ambFlagged, X.amb)}) | ${X.silent} | ` +
        `${X.idOk}/${X.ids} / ${X.idSilent} | ${med(X.ms).toFixed(0)} |`);
    }
    rows.push("", "| row category | clear rows | clear correct % | ambiguous rows | ambiguous flagged % | silent wrong |", "|---|---|---|---|---|---|");
    for (const [c, X] of Object.entries(R.cats)) rows.push(`| ${c} | ${X.clear} | ${pct(X.clearOk, X.clear)} | ${X.amb} | ${pct(X.ambFlagged, X.amb)} | ${X.silent} |`);
  }
  return rows.join("\n");
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname)) {
  const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
  const dir = resolve((arg("--dir") || join(homedir(), "LENSIQ-field", "evals", "omr-x")).replace(/^~(?=\/)/, homedir()));
  let res;
  try { res = measure(dir); } catch (e) { console.error(String(/** @type {any} */ (e).message || e)); process.exit(2); }
  const text = report(res);
  console.log(text);
  if (arg("--md")) writeFileSync(resolve(arg("--md")), text + "\n");
  if (arg("--json")) writeFileSync(resolve(arg("--json")), JSON.stringify({ at: new Date().toISOString(), lock: res.guard.lockCommit, res: res.res, perSheet: res.perSheet }, null, 1) + "\n");
}
