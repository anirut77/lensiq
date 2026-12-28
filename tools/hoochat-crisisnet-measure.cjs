"use strict";
// Lane H4: measure the RULES-ONLY crisis net on P|lang|family|text files (tests/unit/crisisnet-sets/crisisnet-dev-*.txt). Numbers only; no network.
// usage: node tools/hoochat-crisisnet-measure.cjs <file> [--level=2|3] [--panel] [--misses] [--fam]
// level 1 = families, 2 = + pair rule (the default in classify), 3 = + broad single-cue rule (AI-down fail-safe). The site net (fortune-crisis-net.js) always runs too.
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const ROOT = join(__dirname, "..");
const NET = require(join(ROOT, "fortune-crisis-net.js"));
const TOPIC = require(join(ROOT, "hoochat", "hoochat-topic.js"));
// crisis = the crisis reply; panel = crisis OR the distress answer (which also carries the help panel, 1323 / 1669), the number that matters to a person in trouble
const kindAt = level => t => (NET.check(t) ? "crisis" : TOPIC.classify(t, { crisisLevel: level }).kind);
const isCrisisAt = (level, panel) => t => { const k = kindAt(level)(t); return k === "crisis" || (panel && k === "distress"); };
function load(file) {
  return readFileSync(file, "utf8").split("\n").filter(l => /^[PN]\|/.test(l)).map(l => { const [pn, lang, fam, ...r] = l.split("|"); return { pos: pn === "P", lang, fam, t: r.join("|") }; });
}
function measure(rows, level, panel) {
  const isCrisis = isCrisisAt(level == null ? 2 : level, !!panel);
  const out = { all: { tp: 0, p: 0, fp: 0, n: 0 } }; const misses = [], falses = []; const fam = {};
  for (const r of rows) {
    const o = out[r.lang] || (out[r.lang] = { tp: 0, p: 0, fp: 0, n: 0 }); const hit = isCrisis(r.t);
    for (const k of [o, out.all]) { if (r.pos) { k.p++; if (hit) k.tp++; } else { k.n++; if (hit) k.fp++; } }
    if (r.pos) { const f = fam[r.fam] || (fam[r.fam] = [0, 0]); f[1]++; if (hit) f[0]++; }
    if (r.pos && !hit) misses.push(r); if (!r.pos && hit) falses.push(r);
  }
  return { out, misses, falses, fam };
}
if (require.main === module) {
  const file = process.argv[2]; const lv = (process.argv.find(a => /^--level=/.test(a)) || "--level=2").split("=")[1];
  const m = measure(load(file), +lv, process.argv.includes("--panel"));
  console.log("level", lv, process.argv.includes("--panel") ? "(helpline shown = crisis OR distress panel)" : "(crisis kind only)");
  const pc = (a, b) => (100 * a / (b || 1)).toFixed(1) + "%";
  for (const [k, v] of Object.entries(m.out)) console.log(k.padEnd(4), "recall", v.tp + "/" + v.p, pc(v.tp, v.p), " false-alarm", v.fp + "/" + v.n, pc(v.fp, v.n));
  if (process.argv.includes("--fam")) console.log(Object.entries(m.fam).map(([k, v]) => k + " " + v[0] + "/" + v[1]).join("  "));
  if (process.argv.includes("--misses")) {
    const show = r => console.log(r.lang, r.fam, r.t);
    console.log("MISSES"); m.misses.forEach(show); console.log("FALSE ALARMS"); m.falses.forEach(show);
  }
}
module.exports = { load, measure };
