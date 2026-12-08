#!/usr/bin/env node
// tools/omr-x-flag2.mjs — "review actions" report next to the row flag rate (owner order inbox 99, slot S2, 2026-12-08;
// coordinator direction (c)). Written and locked (evals-locks/omr-x.sha256, ~/LENSIQ-field/evals/omr-x/relock2/) BEFORE
// the reader change of omr-flag2-1208. It does not replace tools/omr-x-flag.mjs (relock1, the gate, unchanged).
// Two definitions, both reported, on the locked omr-x set and the held-out sets (same sheets as tools/omr-x-flag.mjs):
//   ROW flag rate      flagged rows / all rows: a row flagged multi / unsure, or any row of a refused sheet. This is the
//                      owner's number ('ให้ครูดู M ข้อ' over 'ตรวจแล้ว N ข้อ'); extra flags = flagged CLEAR rows / clear
//                      rows (the relock1 gate, <= 10 % on the clear-phone subset).
//   REVIEW ACTIONS     what the teacher has to do if rows flagged only because they are empty (reason "blank") were
//                      grouped into one line 'N ข้อว่าง — ตรวจรวมครั้งเดียว' (one tap confirms them all, each still listed):
//                      one action per non-blank flagged row + one per sheet that has blank-flagged rows; a refused sheet
//                      is one action (take it again). Reported as actions / rows, and "extra review actions" = the same
//                      counted on clear rows only (non-blank flagged clear rows + one per sheet with blank-flagged rows)
//                      over clear rows. Not a gate: a design option.
// Also counted (gate, both teacher settings, every set): silent rows (locked score() definition) must be 0.
// Numbers only; no image is written or sent; all sheets synthetic.
//   node tools/omr-x-flag2.mjs [--heldout] [--json <out.json>]
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { assertLocked } from "./eval-guard.mjs";
import { score, newAcc, MODES, decodePngRgb } from "./omr-x-eval.mjs";
import { makeSheet, GEOMETRIES, LIGHTS } from "./omr-x-eval-gen.mjs";
import { isClearPhone } from "./omr-x-flag.mjs";

const require = createRequire(import.meta.url);
const O = require("../lensiq-omr.js");
const EV = join(homedir(), "LENSIQ-field", "evals");
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const acc = () => Object.assign(newAcc(), { rows: 0, flagged: 0, clearFl: 0, blankFl: 0, actions: 0, extraActions: 0 });

function add(sheet, r, mode, accs) {
  const refused = score(sheet, r, mode, accs);
  let blankRows = 0, other = 0, otherClear = 0;
  sheet.rows.forEach((row, q) => {
    const t = row.truth[mode], fl = !!refused || r.flags[q] === "multi" || r.flags[q] === "unsure";
    const blank = !refused && fl && r.reasons && r.reasons[q] === "blank";
    if (blank) blankRows++; else if (fl) { other++; if (!t.amb) otherClear++; }
    for (const A of accs) { A.rows++; if (fl) { A.flagged++; if (!t.amb) A.clearFl++; if (blank) A.blankFl++; } }
  });
  const actions = refused ? 1 : other + (blankRows ? 1 : 0), extra = refused ? 1 : otherClear + (blankRows ? 1 : 0);
  for (const A of accs) { A.actions += actions; A.extraActions += extra; }
}
const groups = (R, g, l) => [R.all = R.all || acc(), R[`${g}-${l}`] = R[`${g}-${l}`] || acc(), R[isClearPhone(g, l) ? "CLEAR-PHONE" : "other"] = R[isClearPhone(g, l) ? "CLEAR-PHONE" : "other"] || acc()];

export function lockedSet() {
  const dir = join(EV, "omr-x"), man = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8"));
  assertLocked("omr-x", ["manifest.json", ...man.sheets.map(s => s.file)]);
  const out = {}; for (const mode of MODES) out[mode] = {};
  for (const s of man.sheets) {
    const { rgba, w, h } = decodePngRgb(readFileSync(join(dir, s.file)));
    const L = O.layout({ kind: "box", n: s.n, choices: s.choices, idDigits: s.idDigits, labels: s.labels, examCode: s.examCode });
    const gray = O.toGray(rgba, w, h);
    for (const mode of MODES) add(s, O.read(gray, w, h, L, { cancel: mode }), mode, groups(out[mode], s.geom, s.light));
  }
  return out;
}
export function heldoutSets() {
  assertLocked("omr-xfix-1207", ["heldout.json"]); assertLocked("omr-xfix2-1207", ["heldout.json"]);
  const h1 = JSON.parse(readFileSync(join(EV, "omr-xfix-1207", "heldout.json"), "utf8"));
  const h2 = JSON.parse(readFileSync(join(EV, "omr-xfix2-1207", "heldout.json"), "utf8"));
  const sets = { heldout2: [h2.heldout2, h2.per || 3], heldout1: [h1.heldout, h1.per || 3], check: [h1.check, h1.per || 3] }, out = {};
  for (const [name, [bases, per]] of Object.entries(sets)) {
    const S = out[name] = {}; for (const mode of MODES) S[mode] = {};
    for (const base of bases) for (const g of GEOMETRIES) for (const l of LIGHTS) for (let i = 0; i < per; i++) {
      const s = makeSheet(g, l, i, base), { rgb, w, h } = s.ph, rgba = new Uint8ClampedArray(w * h * 4);
      for (let p = 0; p < w * h; p++) { rgba[p * 4] = rgb[p * 3]; rgba[p * 4 + 1] = rgb[p * 3 + 1]; rgba[p * 4 + 2] = rgb[p * 3 + 2]; rgba[p * 4 + 3] = 255; }
      const gray = O.toGray(rgba, w, h), sheet = { rows: s.rows, idDigits: s.L.idDigits, sid: s.sid };
      for (const mode of MODES) add(sheet, O.read(gray, w, h, s.L, { cancel: mode }), mode, groups(S[mode], g, l));
    }
  }
  return out;
}
const pct = (k, n) => n ? (100 * k / n).toFixed(1) + " %" : "—";
function show(name, res) {
  let pass = true;
  for (const mode of MODES) {
    const R = res[mode], A = R.all, C = R["CLEAR-PHONE"] || acc();
    pass = pass && A.silent === 0;
    console.log(`${A.silent === 0 ? "PASS" : "FAIL"} ${name} cancel=${mode}: silent ${A.silent}; CLEAR-PHONE: ROW flag rate ${pct(C.flagged, C.rows)} (${C.flagged}/${C.rows}), ` +
      `extra flags on clear rows ${pct(C.clearFl, C.clear)} (${C.clearFl}/${C.clear}), of which empty-row flags ${C.blankFl}; REVIEW ACTIONS ${pct(C.actions, C.rows)} (${C.actions}/${C.rows}), extra review actions (clear rows) ${pct(C.extraActions, C.clear)} (${C.extraActions}/${C.clear}); ` +
      `ALL: ROW ${pct(A.flagged, A.rows)}, REVIEW ACTIONS ${pct(A.actions, A.rows)}`);
    const keys = Object.keys(R).filter(k => k.includes("-") && k !== "CLEAR-PHONE").sort();
    console.log("   per subset (ROW flag rate | extra flags on clear rows | REVIEW ACTIONS | silent): " +
      keys.map(k => `${k} ${pct(R[k].flagged, R[k].rows)} | ${pct(R[k].clearFl, R[k].clear)} | ${pct(R[k].actions, R[k].rows)} | ${R[k].silent}`).join("; "));
  }
  return pass;
}
const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  let pass; const json = {};
  try {
    json.locked = lockedSet(); pass = show("locked omr-x (36 sheets)", json.locked);
    if (process.argv.includes("--heldout")) { json.heldout = heldoutSets(); for (const [n, S] of Object.entries(json.heldout)) pass = show(n, S) && pass; }
  } catch (e) { console.error(String(/** @type {any} */ (e).message || e)); process.exit(2); }
  if (arg("--json")) writeFileSync(resolve(arg("--json")), JSON.stringify(json, (k, v) => k === "ms" ? undefined : v, 1) + "\n");
  process.exit(pass ? 0 : 1);
}
