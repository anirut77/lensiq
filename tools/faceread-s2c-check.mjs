// tools/faceread-s2c-check.mjs — FIXED CHECK "faceread-s2b-1207__split1" (slot S1b option 2, coordinator 2026-12-09: the face page's
// camera ready <= 4 s by a two-phase load). Locked BEFORE the change. Reads the result of the LOCKED harness tools/faceread-s2.mjs (phase
// faceread-s2-1206, not changed) for the commit checked out and passes when:
//   D1 >= 3 counted runs (busy-machine rule of the harness) and the median first usable control is <= 7,700 ms (README S2 8,000 ms
//      with the 0.3 s margin the coordinator set; 21650ee6 measured 7,555);
//   D2 the median camera ready is <= 5,000 ms (owner entry 108, 2026-12-12: was 4,000 ms; RE-LOCK 2) (the press at the first control opens the camera without waiting for the reading files);
//   D3 every counted run ends with a reading shown after the photo (no error stop, no timeout).
// Printed, not judged (bandwidth-bound floor, PARKED 53): the FCP and the time to the reading after the photo.
// tools/faceread-s2b-check.mjs (C1-C3) is unchanged and still applies.
//   node tools/faceread-s2c-check.mjs [--file=<result json>]     exit 0 = pass, 1 = fail, 2 = no result for this commit
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { assertLocked } from "./eval-guard.mjs";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const FIELD = join(homedir(), "LENSIQ-field", "evals", "faceread-s2-1206"), DIR = join(FIELD, "results");
const T = { control: 7700, camera: 5000 };

/** @param {any} out the harness JSON @returns {{pass: boolean, misses: string[], row: any}} */
export function judge(out) {
  const row = out && out.rows && out.rows.find(r => r.path === "faceread.html"), misses = [];
  if (!row) return { pass: false, misses: ["no faceread.html row"], row: null };
  const ok = (row.all || []).filter(r => !r.error && !r.busy);
  if (row.counted < 3 || ok.length < 3) misses.push(`D1 only ${ok.length} counted run(s)`);
  if (!(row.control != null && row.control <= T.control)) misses.push(`D1 control ${row.control} > ${T.control}`);
  if (!(row.camera != null && row.camera <= T.camera)) misses.push(`D2 camera ${row.camera} > ${T.camera}`);
  ok.forEach((r, i) => { if (r.reading == null || r.stop != null) misses.push(`D3 run ${i + 1}: no reading shown (stop: ${r.stop})`); });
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
    if (!mine) { console.error(`faceread-s2c-check: no harness result for HEAD ${head} in ${DIR}; run node tools/faceread-s2.mjs first`); process.exit(2); }
    file = join(DIR, mine);
  }
  const out = JSON.parse(readFileSync(file, "utf8")), j = judge(out), r = j.row || {};
  console.log(`faceread-s2c-check ${file} head ${out.head}: FCP ${r.fcp} (not judged)  control ${r.control}  camera ${r.camera}  reading after photo ${r.reading} (not judged)` +
    `  ${j.pass ? "PASS" : "FAIL: " + j.misses.join("; ")}`);
  process.exitCode = j.pass ? 0 : 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
