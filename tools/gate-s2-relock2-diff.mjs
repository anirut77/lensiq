#!/usr/bin/env node
// tools/gate-s2-relock2-diff.mjs — for the independent reviewer of gate-85 relock-2 (owner inbox entry 30 item 1).
// Compares the two locked field copies of the S2 harness and checks that only the consent-box wait / tick step and the
// self-check field path changed; prints the full diff. It decides nothing: the reviewer reads the diff and writes the verdict.
//   node tools/gate-s2-relock2-diff.mjs        exit 0 = checks hold, 1 = a check failed (listed)
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { assertLocked } from "./eval-guard.mjs";

const F = join(homedir(), "LENSIQ-field", "evals", "gate-85");
const OLD = join(F, "tools", "gate-s2.mjs"), NEW = join(F, "relock-2", "gate-s2.mjs");
assertLocked("gate-85", [OLD, NEW]); // both field copies locked and committed (throws otherwise)
const sha = p => createHash("sha256").update(readFileSync(p)).digest("hex");
const want = { [OLD]: "9fafe8442c082775b91d37a5d0091ef4136e9ed5db8a2d12c8d88a3a6144e859", [NEW]: "408f41adbabf50d90c0a5c449f0c72666347b27673ab95f97f91ac16b3d8b8a6" };
const bad = [];
for (const [p, h] of Object.entries(want)) if (sha(p) !== h) bad.push(`${p}: sha256 ${sha(p)}, locked ${h}`);
const a = readFileSync(OLD, "utf8"), b = readFileSync(NEW, "utf8");
const grab = (s, n) => { const m = s.match(new RegExp(`^(?:export )?const ${n} = [\\s\\S]*?;$`, "m")); return m ? m[0] : null; };
// every constant that defines a target, a threshold or a measured point must be byte-identical
for (const n of ["TARGETS", "BUSY_LOAD", "READS", "big", "CONTROL", "CAM_READY", "SAMPLE", "SAMPLE_READY", "PRESS", "SHOWN"]) {
  if (!grab(a, n) || grab(a, n) !== grab(b, n)) bad.push(`const ${n} differs or is missing`);
}
// main(): identical apart from the field path of the self-check
const main = s => s.slice(s.indexOf("async function main()"));
if (main(a).replace('join(FIELD, "tools", "gate-s2.mjs")', "X") !== main(b).replace('join(FIELD, "relock-2", "gate-s2.mjs")', "X")) bad.push("main() differs beyond the field path");
// poll(): identical
const fn = (s, n) => s.slice(s.indexOf(`async function ${n}(`), s.indexOf("\n}\n", s.indexOf(`async function ${n}(`)));
if (fn(a, "poll") !== fn(b, "poll")) bad.push("poll() differs");
// once(): identical apart from the one added wait / tick line
const onceB = fn(b, "once").split("\n").filter(l => !l.includes("poll(page, ACK_BOXES, cap)")).join("\n");
if (fn(a, "once") !== onceB) bad.push("once() differs beyond the added wait / tick line");
// ACK_CAM: identical apart from the two unconditional clicks replaced by TICK
if (grab(a, "ACK_CAM").replace('document.querySelector("#gkAck1").click(); document.querySelector("#gkAck2").click();', "${TICK}") !== grab(b, "ACK_CAM")) bad.push("ACK_CAM differs beyond the tick");
let diff = "";
try { diff = execFileSync("git", ["diff", "--no-index", "--", OLD, NEW]).toString(); } catch (e) { diff = String(e.stdout || ""); }
console.log(diff);
console.log(bad.length ? "CHECKS FAILED:\n  - " + bad.join("\n  - ") : "checks hold: TARGETS, BUSY_LOAD, READS, big, CONTROL, CAM_READY, SAMPLE, SAMPLE_READY, PRESS, SHOWN, poll() byte-identical; " +
  "main() differs only in the field path; once() only in the added wait / tick line; ACK_CAM only in the tick; the rest of the diff is the new ACKS / ACK_BOXES / TICK constants and comments.");
process.exitCode = bad.length ? 1 : 0;
