#!/usr/bin/env node
// tools/omr-x-heldout2.mjs — second never-silent gate of the X-sheet reader (omr-xfix-1207, 2026-12-07). The first held-out
// set (tools/omr-x-heldout.mjs, evals-locks/omr-xfix-1207.sha256) FAILED once after the faf42847 fix (2 silent rows with
// cancel=blackout, 1 with cancel=none) and is spent: its failures were looked at. This gate was written and locked
// (evals-locks/omr-xfix2-1207.sha256) BEFORE the next fix, with 12 NEW random bases in
// ~/LENSIQ-field/evals/omr-xfix2-1207/heldout.json (key "heldout2"); the spent set ("heldout1") and Fable's set ("check")
// are run again as regression sets. Same sheets, reading and scoring as tools/omr-x-heldout.mjs (its run()).
// Gate (exit 1 otherwise): 0 silent rows and 100 % of ambiguous rows flagged or refused, both settings, every set.
//   node tools/omr-x-heldout2.mjs [--set heldout2|heldout1|check|all] [--json <out.json>]
import { readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { assertLocked } from "./eval-guard.mjs";
import { run } from "./omr-x-heldout.mjs";
import { MODES } from "./omr-x-eval.mjs";

const DIR = join(homedir(), "LENSIQ-field", "evals", "omr-xfix2-1207");
const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
assertLocked("omr-xfix2-1207", ["heldout.json"]);
const man = JSON.parse(readFileSync(join(DIR, "heldout.json"), "utf8"));
const which = arg("--set") || "all", sets = {};
for (const k of ["heldout2", "heldout1", "check"]) if (which === "all" || which === k) sets[k] = man[k];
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
