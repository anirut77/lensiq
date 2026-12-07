// tools/faceread-s2b-check.mjs — FIXED CHECK "faceread-s2b-1207" (owner inbox entry 93, branch face-s2b-1207), locked BEFORE the product
// change (evals-locks/faceread-s2b-1207.sha256). Reads the result of the LOCKED harness tools/faceread-s2.mjs (phase faceread-s2-1206,
// not changed) for the commit checked out and passes when:
//   C1 >= 3 counted runs (busy-machine rule of the harness) and the median first usable control is <= 8,000 ms (README S2);
//   C2 the median camera ready is <= 15,000 ms (the harness's camera target, unchanged): the held press opens the camera in time;
//   C3 every counted run ends with a reading shown after the photo (no error stop, no timeout): the background load never ends in a
//      missing or silent reading.
// Printed, not judged here (reported to the owner with the numbers): the FCP (head CSS + nav.js, not touched by this change; main
// 25a45bb9 measured 3,200 ms on 2026-12-07 before any change) and the time to the reading after the photo (on the harness the photo is
// given the moment the control is usable, so it now includes the background download).
// RE-LOCK 1 (phase faceread-s2b-1207__relock1, after the first harness run on 9af216a7): the repo rule of tests/unit/eval-guard.test.js
// (a tool that reads ~/LENSIQ-field/evals imports eval-guard.mjs and calls assertLocked) was not met; main() now asserts the locked
// harness set first. No check, target or threshold changed.
//   node tools/faceread-s2b-check.mjs [--file=<result json>]     exit 0 = pass, 1 = fail, 2 = no result for this commit
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { assertLocked } from "./eval-guard.mjs";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const FIELD = join(homedir(), "LENSIQ-field", "evals", "faceread-s2-1206"), DIR = join(FIELD, "results");
const T = { control: 8000, camera: 15000 };

/** @param {any} out the harness JSON @returns {{pass: boolean, misses: string[], row: any}} */
export function judge(out) {
  const row = out && out.rows && out.rows.find(r => r.path === "faceread.html"), misses = [];
  if (!row) return { pass: false, misses: ["no faceread.html row"], row: null };
  const ok = (row.all || []).filter(r => !r.error && !r.busy);
  if (row.counted < 3 || ok.length < 3) misses.push(`C1 only ${ok.length} counted run(s)`);
  if (!(row.control != null && row.control <= T.control)) misses.push(`C1 control ${row.control} > ${T.control}`);
  if (!(row.camera != null && row.camera <= T.camera)) misses.push(`C2 camera ${row.camera} > ${T.camera}`);
  ok.forEach((r, i) => { if (r.reading == null || r.stop != null) misses.push(`C3 run ${i + 1}: no reading shown (stop: ${r.stop})`); });
  return { pass: !misses.length, misses, row };
}

function main() {
  // the results judged come from the locked harness set (phase faceread-s2-1206: the harness copy and the photo, unchanged)
  assertLocked("faceread-s2-1206", [join(FIELD, "tools", "faceread-s2.mjs"), join(FIELD, "london-001_03.jpg")]);
  const fileArg = process.argv.slice(2).find(a => a.startsWith("--file="));
  const head = execFileSync("git", ["rev-parse", "--short", "HEAD"], { cwd: repo }).toString().trim();
  let file = fileArg ? fileArg.slice(7) : null;
  if (!file) {
    const mine = readdirSync(DIR).filter(f => /^s2-.*\.json$/.test(f)).sort().reverse()
      .find(f => { try { return JSON.parse(readFileSync(join(DIR, f), "utf8")).head === head; } catch { return false; } });
    if (!mine) { console.error(`faceread-s2b-check: no harness result for HEAD ${head} in ${DIR}; run node tools/faceread-s2.mjs first`); process.exit(2); }
    file = join(DIR, mine);
  }
  const out = JSON.parse(readFileSync(file, "utf8")), j = judge(out), r = j.row || {};
  console.log(`faceread-s2b-check ${file} head ${out.head}: FCP ${r.fcp} (not judged)  control ${r.control}  camera ${r.camera}  reading after photo ${r.reading} (not judged)` +
    `  ${j.pass ? "PASS" : "FAIL: " + j.misses.join("; ")}`);
  process.exitCode = j.pass ? 0 : 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
