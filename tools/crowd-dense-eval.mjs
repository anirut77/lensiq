#!/usr/bin/env node
// tools/crowd-dense-eval.mjs — measures Crowd F6/A4 (owner entry 93): the dense-scene warning of crowd.html
// (LQCrowd.createDenseWatch in lensiq-crowd.js, the same code the page runs on every detector frame) on the LOCKED set in
// ~/LENSIQ-field/evals/crowd-dense-1207/ (frames.json + manifest.json from tools/crowd-dense-gen.mjs, PROTOCOL.md, and
// ladder-shipped.json for the cross-check). Source class: SYNTHETIC (simulated detector output; the cross-check is the real
// detector on synthetic rendered images). Written and locked BEFORE the product change.
// Targets (PROTOCOL.md): 100 % of the dense + crowded scenes raise the warning; 0 sparse / medium scenes raise it.
// Cross-check (reported, no target): the warning on each crowd-ladder image (real YOLOX boxes) next to that level's MAPE.
// Play (PROTOCOL.md): a scene starts from a fresh watch (as after Stop / Start camera) and plays PLAY_FRAMES frames at 5 Hz
// (its frames repeat in order); "warned" = the watch is on at any frame of the window.
//   node tools/crowd-dense-eval.mjs [--json] [--out <file.json>]   exit 0 = targets met, 1 = missed, 2 = refused (not locked)
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { assertLocked, phaseDir } from "./eval-guard.mjs";

export const PHASE = "crowd-dense-1207", PLAY_FRAMES = 10;
const FILES = ["frames.json", "manifest.json", "PROTOCOL.md", "ladder-shipped.json"];

/** fixture box [x, y, w, h (1/1000), score (1/100)] -> the detection the page receives */
export const box = a => ({ x: a[0] / 1000, y: a[1] / 1000, w: a[2] / 1000, h: a[3] / 1000, score: a[4] / 100, label: "person" });

/** play one scene through a fresh watch @returns {{warned: boolean, firstOn: number, onFrames: number}} */
export function playScene(C, frames, n = PLAY_FRAMES) {
  const watch = C.createDenseWatch();
  let firstOn = -1, onFrames = 0;
  for (let i = 0; i < n; i++) {
    const st = watch.push(frames[i % frames.length].map(box));
    if (st.on) { onFrames++; if (firstOn < 0) firstOn = i; }
  }
  return { warned: firstOn >= 0, firstOn, onFrames };
}

function main() {
  const argv = process.argv.slice(2), outArg = argv.indexOf("--out");
  try { assertLocked(PHASE, FILES); } catch (e) { console.error(String(e && e.message || e)); process.exit(2); }
  const dir = phaseDir(PHASE), read = f => JSON.parse(readFileSync(join(dir, f), "utf8"));
  const C = createRequire(import.meta.url)("../lensiq-crowd.js");
  const frames = read("frames.json"), man = read("manifest.json"), ladder = read("ladder-shipped.json");
  const label = new Map(man.scenes.map(s => [s.id, s]));
  const rows = frames.scenes.map(s => {
    const m = label.get(s.id); if (!m) throw new Error("scene not in manifest: " + s.id);
    return { id: s.id, set: s.set, dense: m.dense, people: m.people, meanBoxes: m.meanBoxes, densityLoss: m.densityLoss, ...playScene(C, s.frames) };
  });
  const bySet = {};
  for (const r of rows) { const b = bySet[r.set] || (bySet[r.set] = { scenes: 0, warned: 0, dense: r.dense }); b.scenes++; if (r.warned) b.warned++; }
  const pos = rows.filter(r => r.dense), neg = rows.filter(r => !r.dense);
  const hit = pos.filter(r => r.warned).length, fp = neg.filter(r => r.warned).length;
  const ok = hit === pos.length && fp === 0 && pos.length > 0 && neg.length > 0;
  const levels = {};
  for (const s of ladder.scenes) {
    const k = `${s.cam}-${s.people}`, r = playScene(C, [s.boxes]);
    const L = levels[k] || (levels[k] = { cam: s.cam, people: s.people, images: 0, warned: 0, mape: ladder.levelMAPE[s.cam][String(s.people)] });
    L.images++; if (r.warned) L.warned++;
  }
  const res = { phase: PHASE, source: "synthetic (simulated detector output, tools/crowd-dense-gen.mjs)", generated: new Date().toISOString(),
    playFrames: PLAY_FRAMES, targets: { denseWarned: "100 %", sparseMediumWarned: "0" },
    dense: { scenes: pos.length, warned: hit }, notDense: { scenes: neg.length, warned: fp }, met: ok, bySet, rows,
    crossCheck: { source: "real YOLOX-Nano boxes on the crowd-ladder images (synthetic rendered figures)", levels: Object.values(levels) } };
  if (outArg > 0 && argv[outArg + 1]) writeFileSync(argv[outArg + 1], JSON.stringify(res, null, 1) + "\n");
  if (argv.includes("--json")) console.log(JSON.stringify(res, null, 1));
  else {
    console.log(`crowd-dense-1207 (synthetic): dense + crowded warned ${hit}/${pos.length} (target all) · sparse + medium warned ${fp}/${neg.length} (target 0) -> ${ok ? "MET" : "MISSED"}`);
    for (const [k, b] of Object.entries(bySet)) console.log(`  ${k.padEnd(8)} dense=${b.dense} warned ${b.warned}/${b.scenes}`);
    for (const r of rows.filter(r => r.warned !== r.dense)) console.log(`  WRONG ${r.id}: dense=${r.dense} warned=${r.warned} (people ${r.people}, boxes ${r.meanBoxes})`);
    console.log("cross-check, real detector on crowd-ladder images (no target): level · warned · shipped MAPE");
    for (const L of Object.values(levels)) console.log(`  ${L.cam}-${L.people}`.padEnd(12) + ` ${L.warned}/${L.images}   ${Math.round(L.mape * 100)} %`);
  }
  process.exit(ok ? 0 : 1);
}
if (import.meta.url === `file://${process.argv[1]}`) main();
