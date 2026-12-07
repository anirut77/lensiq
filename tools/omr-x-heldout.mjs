#!/usr/bin/env node
// tools/omr-x-heldout.mjs — never-silent gate of the X-sheet reader on seeds nobody tuned on (Fable gate review of
// integ-omr2 d10053a7, 2026-12-07). Written and locked (evals-locks/omr-xfix-1207.sha256) BEFORE the reader fix.
// The seed bases are in ~/LENSIQ-field/evals/omr-xfix-1207/heldout.json (locked):
//   heldout  12 bases drawn at random (python secrets) on 2026-12-07, never used to tune or check anything before;
//   check    Fable's 12 held-out bases of the gate review (they found 4 silent rows per setting there): a check set.
// Per base: the 36 sheets of the locked omr-x design (tools/omr-x-eval-gen.mjs makeSheet: 4 geometries x 3 lights x 3),
// read with lensiq-omr.js read() exactly as omr.js calls it, in both teacher settings, scored with tools/omr-x-eval.mjs
// score() (the locked harness): a row is SILENT when it is ambiguous and not flagged multi / unsure, or clear, read
// wrong and not flagged. Gate (exit 1 otherwise): 0 silent rows and 100 % of ambiguous rows flagged or refused, in
// both settings, on both sets. Reported plainly next to it: sheets refused (and why), clear rows correct over ALL
// rows (refused sheets count as not correct) and over the rows of read sheets only, clear rows flagged.
//   node tools/omr-x-heldout.mjs [--set heldout|check|all] [--json <out.json>]
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { assertLocked } from "./eval-guard.mjs";
import { makeSheet, GEOMETRIES, LIGHTS } from "./omr-x-eval-gen.mjs";
import { score, newAcc, MODES } from "./omr-x-eval.mjs";

const require = createRequire(import.meta.url);
const O = require("../lensiq-omr.js");
const DIR = join(homedir(), "LENSIQ-field", "evals", "omr-xfix-1207");
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };

export function run(sets, per) {
  const out = {};
  for (const [name, bases] of Object.entries(sets)) {
    const R = out[name] = { bases, modes: {} };
    for (const mode of MODES) R.modes[mode] = Object.assign(newAcc(), { readClear: 0, silentRows: [] });
    for (const base of bases) for (const g of GEOMETRIES) for (const l of LIGHTS) for (let i = 0; i < per; i++) {
      const s = makeSheet(g, l, i, base), { rgb, w, h } = s.ph, rgba = new Uint8ClampedArray(w * h * 4);
      for (let p = 0; p < w * h; p++) { rgba[p * 4] = rgb[p * 3]; rgba[p * 4 + 1] = rgb[p * 3 + 1]; rgba[p * 4 + 2] = rgb[p * 3 + 2]; rgba[p * 4 + 3] = 255; }
      const gray = O.toGray(rgba, w, h);
      for (const mode of MODES) {
        const A = R.modes[mode], before = A.silent, r = O.read(gray, w, h, s.L, { cancel: mode });
        const refused = score({ rows: s.rows, idDigits: s.L.idDigits, sid: s.sid }, r, mode, [A]);
        if (!refused) A.readClear += s.rows.filter(x => !x.truth[mode].amb).length;
        if (A.silent > before) s.rows.forEach((row, q) => {
          const t = row.truth[mode], fl = r && r.ok && (r.flags[q] === "multi" || r.flags[q] === "unsure");
          const ok = r && r.ok && r.marks[q].length === t.m.length && r.marks[q].every((v, k) => v === t.m[k]);
          if (!refused && !fl && (t.amb || !ok)) A.silentRows.push(`${base}/${g}-${l}-${i}/q${q + 1} ${row.cat} read ${JSON.stringify(r.marks[q])} flag '${r.flags[q]}' grain ${r.quality.grain}`);
        });
      }
    }
  }
  return out;
}

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop());
if (isMain) {
  assertLocked("omr-xfix-1207", ["heldout.json"]);
  const man = JSON.parse(readFileSync(join(DIR, "heldout.json"), "utf8"));
  const which = arg("--set") || "all", sets = {};
  for (const k of ["heldout", "check"]) if (which === "all" || which === k) sets[k] = man[k];
  const res = run(sets, man.per || 3);
  let pass = true;
  const pct = (k, n) => n ? (100 * k / n).toFixed(2) + " %" : "—";
  for (const [name, R] of Object.entries(res)) for (const mode of MODES) {
    const A = R.modes[mode], ok = A.silent === 0 && A.ambFlagged === A.amb;
    pass = pass && ok;
    console.log(`${ok ? "PASS" : "FAIL"} ${name} (${R.bases.length} bases, ${A.sheets} sheets) cancel=${mode}: silent ${A.silent}, ambiguous flagged ${A.ambFlagged}/${A.amb}` +
      `, refused ${A.refused}/${A.sheets} ${JSON.stringify(A.why)}, clear correct ${A.clearOk}/${A.clear} = ${pct(A.clearOk, A.clear)} of all clear rows` +
      ` (${A.clearOk}/${A.readClear} = ${pct(A.clearOk, A.readClear)} of the rows of read sheets), clear rows flagged ${A.clearFlagged}`);
    for (const s of A.silentRows) console.log("   silent: " + s);
  }
  if (arg("--json")) writeFileSync(arg("--json"), JSON.stringify(res, null, 1));
  process.exit(pass ? 0 : 1);
}
