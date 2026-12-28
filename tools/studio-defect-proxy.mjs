#!/usr/bin/env node
// tools/studio-defect-proxy.mjs - owner entry 226 P2. Prints NUMBERS ONLY (no images are read, written or shown).
//   Part A: the committed no-outfit defect rates, recomputed from the committed labels (tests/bench/studio-labels-r11.json,
//           AI-rated, one non-independent rater, public-domain portraits that are NOT in this repo). Not a re-measurement.
//   Part B: a deterministic proxy on SYNTHETIC masks (tests/unit/fixtures/studio-defect-synth.js): how many of N synthetic cases of
//           each defect class the pure checks find, before (baseline studio-qa.js) and after (this tree), and the false-alarm rate on
//           clean synthetic portraits. It measures detection of a drawn defect, not the share of real photos with a visible defect.
//   node tools/studio-defect-proxy.mjs [--n=40] [--baseline=<git ref, default 13ea5715>]
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), ".."), require = createRequire(import.meta.url);
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith("--" + k + "=")); return a ? a.slice(k.length + 3) : d; };
const N = +arg("n", 40), REF = arg("baseline", "13ea5715");
const pct = (k, n) => (n ? (100 * k / n).toFixed(1) : "-") + "% (" + k + "/" + n + ")";

// ---- Part A
const L = JSON.parse(readFileSync(join(ROOT, "tests/bench/studio-labels-r11.json"), "utf8")).labels;
const ids = Object.keys(L), split = id => (id[0] === "d" ? "dev" : "test");
console.log("PART A: committed AI-rated labels, round 11, public-domain portraits (not in the repo; not re-rated here)");
for (const [name, key] of [["studio no-outfit (new background + retouch)", "none"], ["photo booth no-outfit 1-inch ID photo", "pbNone"]]) {
  const row = s => { const r = ids.filter(i => s === "all" || split(i) === s); return pct(r.filter(i => L[i][key] === 1).length, r.length); };
  console.log(`  ${name}: test ${row("test")}; dev ${row("dev")}; all ${row("all")}`);
}

// ---- Part B
const dir = mkdtempSync(join(tmpdir(), "sdp-")), basePath = join(dir, "studio-qa-baseline.js");
writeFileSync(basePath, execFileSync("git", ["show", REF + ":studio-qa.js"], { cwd: ROOT, maxBuffer: 64 << 20 }));
const QB = require(basePath), QA = require(join(ROOT, "studio-qa.js")), S = require(join(ROOT, "tests/unit/fixtures/studio-defect-synth.js"));
const studio = Q => c => !Q.noOutfitCheck({ keep: c.keep, W: c.W, H: c.H, face: c.face }).pass;
const booth = Q => c => !Q.idLeftovers({ pa: c.keep, W: c.W, H: c.H, face: { cx: c.face.cx, chinY: c.face.chinY, fw: c.face.fw }, scene: {} }).ok;
console.log(`\nPART B: synthetic masks, ${N} per class, baseline = studio-qa.js at ${REF}; "found" = the check flags the case`);
console.log("  class                       studio before -> after        photo booth review before -> after");
for (const kind of S.KINDS) {
  const cs = Array.from({ length: N }, (_, i) => S.make(kind, i + 1)), c = f => cs.filter(f).length;
  const label = kind === "clean" ? "clean (false alarms)" : kind;
  console.log(`  ${label.padEnd(26)} ${pct(c(studio(QB)), N)} -> ${pct(c(studio(QA)), N)}     ${pct(c(booth(QB)), N)} -> ${pct(c(booth(QA)), N)}`);
}
