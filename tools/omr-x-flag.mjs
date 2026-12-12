#!/usr/bin/env node
// tools/omr-x-flag.mjs — FLAG-RATE gate of the X-sheet reader (owner inbox entry 98, 2026-12-08 07:45). Written and locked
// (evals-locks/omr-x.sha256, ~/LENSIQ-field/evals/omr-x/relock1/) BEFORE any reader or result-screen change.
// Owner, entry 98: "the teacher always reviews the sheet again, and the system must highlight every row it is not sure
// about. Rule: 0 silent errors (locked, unchanged) + uncertain rows highlighted for the teacher. Drop the requirement that
// clear marks reach 99.5% with no flag; instead report the flag rate. Target: on clear phone photos, flagged rows <= 10% of
// all rows (xfix4 flags every row: not usable)."
//
// Read exactly as omr.js calls it (RGB -> toGray -> read(gray, w, h, L, {cancel})), scored with the locked harness
// tools/omr-x-eval.mjs score(). Per row, both teacher settings (cancel "blackout" = default, "none"):
//   silent        ambiguous and not flagged multi / unsure, or clear, read wrong and not flagged (target 0, unchanged)
//   flagged       flag multi / unsure, or any row of a refused sheet (the page shows the whole sheet as "take it again")
//   flag rate     flagged rows / all rows  = the "ให้ครูดู M ข้อ" share of the result screen; reported on every subset
//   extra flags   flagged CLEAR rows (read right or wrong) / clear rows: the teacher work the photo did not need
// The synthetic sets plant ambiguous rows (two marks, too-light pencil, blacked-out box, cancel + X) in about 21 % of all
// rows, on purpose, and every one of them MUST be flagged; so on these sets "flagged rows / all rows" cannot fall to 10 %
// and is reported, not gated. The gated number is the rate of flags on CLEAR rows, i.e. the flag rate a sheet of clear
// answers (a normal class) would show.
// CLEAR PHONE PHOTO subset — taken from the labels of the locked set (tools/omr-x-eval-gen.mjs), not tuned: geometry
// "phone" (straight-ish phone photo) or "side" (phone held sideways), light "even" (bright). Not in it: scan (not a phone
// photo), tilt (phone at 25-45 degrees, blurred, foreshortened), dim, uneven (shadow).
// Gate (exit 1 otherwise), both teacher settings:
//   locked omr-x set (36 sheets):           silent 0; ambiguous 100 % flagged; extra flags on the clear-phone subset <= 10 %
//   --heldout (omr-xfix-1207 heldout + check, omr-xfix2-1207 heldout2 / heldout1 / check: the same 36-sheet design on
//   locked seed bases, 3 sheets per base and cell): silent 0; ambiguous 100 % flagged; extra flags on the clear-phone
//   subset <= 10 % on heldout2 (the newest bases); reported on the others.
// relock10 (owner entry 108, 2026-12-12 07:27, decided parked 48; record lock-records/OWNER-OMR-FLAG-GROUP-APPROVAL-2026-12-12.md):
// "blank rows go in their own group 'ข้อว่าง N ข้อ' with ONE button 'ยืนยันว่างทั้งหมด'; the teacher still sees every blank row;
// blank rows are NEVER auto-confirmed; other uncertain rows stay highlighted one by one; '0 silent' stays locked (break gates
// 3/4 unchanged). Report the flag rate EXCLUDING the blank group separately (and including, for comparison)."
//   BLANK GROUP   a row of a sheet that was read (not refused) whose reader reason is "blank" (flag "blank", or "unsure" with
//                 reason "blank"): exactly the rows omr.js lists under 'ข้อว่าง N ข้อ'. They stay flagged rows for silent and
//                 ambiguous-flagged (the teacher must still tap; nothing is confirmed without that tap).
//   extra flags EXCLUDING the blank group = flagged clear rows outside the blank group / clear rows outside the blank group
//                 (blank-group rows leave the numerator AND the denominator). This is the ONLY change of the gate: the <= 10 %
//                 limit now applies to it; the old rate (blank group included) is still printed next to it, for comparison.
//   Also printed, not gated: blank-group rows, and how many of them carry a mark in the truth (clear or ambiguous): the rows a
//   single 'ยืนยันว่างทั้งหมด' tap would record as empty if the teacher does not look.
// Unchanged: silent 0, ambiguous 100 % flagged or refused, the clear-phone subset, the sets, the 10 % figure, every other gate.
// Numbers only; no image is written, opened from intake/ or sent anywhere.
//   node tools/omr-x-flag.mjs [--heldout] [--json <out.json>]
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { assertLocked } from "./eval-guard.mjs";
import { score, newAcc, MODES, decodePngRgb } from "./omr-x-eval.mjs";
import { makeSheet, GEOMETRIES, LIGHTS } from "./omr-x-eval-gen.mjs";

const require = createRequire(import.meta.url);
const O = require("../lensiq-omr.js");
const EV = join(homedir(), "LENSIQ-field", "evals");
export const EXTRA_MAX = 0.10;
export const isClearPhone = (geom, light) => (geom === "phone" || geom === "side") && light === "even";
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };

const acc = () => Object.assign(newAcc(), { rows: 0, flagged: 0, clearFl: 0, blank: 0, clearBlank: 0, markedBlank: 0 });
/** a row omr.js puts in the blank group (entry 108): read sheet, reader reason "blank" */
export const inBlankGroup = (r, q) => !!r && r.flags[q] !== "multi" && (r.flags[q] === "blank" || !!r.reasons && r.reasons[q] === "blank");
/** scores one read into the accumulators (locked score()) and adds the flag counts */
function add(sheet, r, mode, accs) {
  const refused = score(sheet, r, mode, accs);
  sheet.rows.forEach((row, q) => {
    const t = row.truth[mode], fl = !!refused || r.flags[q] === "multi" || r.flags[q] === "unsure" || r.flags[q] === "blank";
    const bg = !refused && inBlankGroup(r, q);
    for (const A of accs) {
      A.rows++; if (fl) { A.flagged++; if (!t.amb) A.clearFl++; }
      if (bg) { A.blank++; if (!t.amb) A.clearBlank++; if (t.m.length) A.markedBlank++; }
    }
  });
}
/** extra flags on clear rows with the blank group left out of numerator and denominator (entry 108) */
export const extraExBlank = C => (C.clear - C.clearBlank) ? (C.clearFl - C.clearBlank) / (C.clear - C.clearBlank) : 1;
function groups(R, geom, light) {
  const key = (k) => (R[k] = R[k] || acc());
  return [key("all"), key(`${geom}-${light}`), key(isClearPhone(geom, light) ? "CLEAR-PHONE" : "other")];
}

export function lockedSet() {
  const dir = join(EV, "omr-x"), man = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8"));
  assertLocked("omr-x", ["manifest.json", ...man.sheets.map(s => s.file)]);
  const out = {};
  for (const mode of MODES) out[mode] = {};
  for (const s of man.sheets) {
    const { rgba, w, h } = decodePngRgb(readFileSync(join(dir, s.file)));
    const L = O.layout({ kind: "box", n: s.n, choices: s.choices, idDigits: s.idDigits, labels: s.labels, examCode: s.examCode });
    const gray = O.toGray(rgba, w, h);
    for (const mode of MODES) add(s, O.read(gray, w, h, L, { cancel: mode }), mode, groups(out[mode], s.geom, s.light));
  }
  return out;
}

export function heldoutSets() {
  assertLocked("omr-xfix-1207", ["heldout.json"]);
  assertLocked("omr-xfix2-1207", ["heldout.json"]);
  const h1 = JSON.parse(readFileSync(join(EV, "omr-xfix-1207", "heldout.json"), "utf8"));
  const h2 = JSON.parse(readFileSync(join(EV, "omr-xfix2-1207", "heldout.json"), "utf8"));
  const sets = { heldout2: [h2.heldout2, h2.per || 3], heldout1: [h1.heldout, h1.per || 3], check: [h1.check, h1.per || 3] };
  const out = {};
  for (const [name, [bases, per]] of Object.entries(sets)) {
    const S = out[name] = {};
    for (const mode of MODES) S[mode] = {};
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
/** prints one set; returns pass. gateExtra: the clear-phone extra-flag limit applies */
export function judge(name, res, gateExtra) {
  let pass = true;
  for (const mode of MODES) {
    const R = res[mode], A = R.all, C = R["CLEAR-PHONE"] || acc();
    const ex = extraExBlank(C);
    const ok = A.silent === 0 && A.ambFlagged === A.amb && (!gateExtra || ex <= EXTRA_MAX);
    pass = pass && ok;
    console.log(`${ok ? "PASS" : "FAIL"} ${name} cancel=${mode}: silent ${A.silent}, ambiguous flagged ${A.ambFlagged}/${A.amb}, ` +
      `clear-phone extra flags EXCLUDING the blank group ${C.clearFl - C.clearBlank}/${C.clear - C.clearBlank} = ${pct(C.clearFl - C.clearBlank, C.clear - C.clearBlank)}` +
      `${gateExtra ? " (gate <= 10 %)" : " (reported)"}, INCLUDING ${C.clearFl}/${C.clear} = ${pct(C.clearFl, C.clear)} (comparison), ` +
      `clear-phone flag rate excl. blank group ${C.flagged - C.blank}/${C.rows - C.blank} = ${pct(C.flagged - C.blank, C.rows - C.blank)}, incl. ${C.flagged}/${C.rows} = ${pct(C.flagged, C.rows)}, ` +
      `all flag rate excl. ${A.flagged - A.blank}/${A.rows - A.blank} = ${pct(A.flagged - A.blank, A.rows - A.blank)}, incl. ${A.flagged}/${A.rows} = ${pct(A.flagged, A.rows)}, refused ${A.refused}/${A.sheets}`);
    console.log(`   blank group (reported): all ${A.blank} rows, ${A.markedBlank} with a mark in the truth (${A.blank - A.clearBlank} ambiguous); clear-phone ${C.blank} rows, ${C.markedBlank} with a mark`);
    const keys = Object.keys(R).filter(k => k.includes("-") && k !== "CLEAR-PHONE").sort();
    console.log("   per subset (flag rate | extra flags on clear rows | silent | refused): " +
      keys.map(k => `${k} ${pct(R[k].flagged, R[k].rows)} | ${pct(R[k].clearFl, R[k].clear)} | ${R[k].silent} | ${R[k].refused}/${R[k].sheets}`).join("; "));
  }
  return pass;
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  let pass, json = {};
  try {
    json.locked = lockedSet();
    pass = judge("locked omr-x (36 sheets)", json.locked, true);
    if (process.argv.includes("--heldout")) {
      json.heldout = heldoutSets();
      for (const [name, S] of Object.entries(json.heldout)) pass = judge(name, S, name === "heldout2") && pass;
    }
  } catch (e) { console.error(String(/** @type {any} */ (e).message || e)); process.exit(2); }
  if (arg("--json")) writeFileSync(resolve(arg("--json")), JSON.stringify(json, (k, v) => k === "ms" ? undefined : v, 1) + "\n");
  process.exit(pass ? 0 : 1);
}
