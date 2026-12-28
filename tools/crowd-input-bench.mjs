#!/usr/bin/env node
// tools/crowd-input-bench.mjs — speed / accuracy of the crowd counter at the default input (416) vs a 640 input.
// MEASUREMENT TOOLING ONLY: it changes no default, uses no network and writes no frame. It wraps tools/crowd-eval.mjs
// (the existing headless-Chrome harness, which runs the same scripts crowd.html loads) and pools its results.
//
//   node tools/crowd-input-bench.mjs run --clips <dir> --model-file <yolox_nano_640.onnx outside the repo> --out <dir outside the repo>
//       Refuses (exit 2) when a clip of docs/crowd-count/clips.json is missing from --clips (lists them) or when the machine
//       load average (1 min) is >= 6. Runs crowd-eval "run" at the default and at 640, then "bench" at CPU rates 1 and 4,
//       then prints the report. Needs the clips (public Wikimedia Commons sets, never in the repo) and the re-dimensioned ONNX.
//   node tools/crowd-input-bench.mjs report --app <app-counts.json with shipped + @r640 rows> --bench <bench.json> [--json]
//       Pools the stored results against the AI-reviewer reference (docs/crowd-count/ai-reference.csv) and prints a table.
// Reference: "AI reviewer (adjudicated)" rows of the public sets, PRELIMINARY, not a human count.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { loadavg } from "node:os";
import { dirname, join, resolve } from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { AI_SHEET_FILE, loadClips, parseCsv, score } from "./crowd-eval.mjs";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const BUCKETS = [["0-10", 0, 10], ["11-49", 11, 49], ["50+", 50, Infinity]];
const r1 = v => v == null ? null : Math.round(v * 10) / 10;
const r3 = v => v == null ? null : Math.round(v * 1000) / 1000;

function median(a) {
  if (!a.length) return null;
  const s = a.slice().sort((x, y) => x - y);
  return s.length % 2 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
}
/** pairs [{app, ref}] -> pooled error stats; absolute % is over frames with ref > 0; undercount = share of ref > 0 frames with app < ref */
export function pooled(pairs) {
  const p = pairs.filter(x => x.ref > 0), pct = p.map(x => 100 * Math.abs(x.app - x.ref) / x.ref);
  return {
    n: pairs.length, medianAbsPct: r1(median(pct)), meanAbsPct: pct.length ? r1(pct.reduce((s, v) => s + v, 0) / pct.length) : null,
    bias: pairs.length ? r3(pairs.reduce((s, x) => s + x.app - x.ref, 0) / pairs.length) : null,
    undercountRate: p.length ? r3(p.filter(x => x.app < x.ref).length / p.length) : null
  };
}
/** bench.json {variant: {rates: {rate: {median}}}} -> {rate: {msPerCall, countsPerSec}} (null when not benched) */
function speedOf(b) {
  if (!b || !b.rates) return null;
  const out = {};
  for (const [rate, v] of Object.entries(b.rates)) if (v && v.median > 0) out[rate] = { msPerCall: v.median, countsPerSec: r1(1000 / v.median) };
  return Object.keys(out).length ? out : null;
}
/** variants: "shipped" (the default 416) and e.g. "r640" (stored as "<clip>@r640" in app-counts.json) */
export function summarizeVariants({ app, rows, clips, variants, bench = {} }) {
  const out = { reference: "AI reviewer (adjudicated)", note: "PRELIMINARY AI reference on public clips, not a human count", variants: {} };
  for (const v of variants) {
    const per = score(rows, app, clips, { ai: true, variant: v === "shipped" ? "" : v });
    const pairs = Object.values(per).flatMap(c => c.perFrame || []);
    const buckets = {};
    for (const [name, lo, hi] of BUCKETS) buckets[name] = pooled(pairs.filter(p => p.ref >= lo && p.ref <= hi));
    out.variants[v] = { ...pooled(pairs), buckets, speed: speedOf(bench[v]), slowerBy: null };
  }
  const base = out.variants.shipped && out.variants.shipped.speed && out.variants.shipped.speed[1];
  for (const v of variants) {
    const s = out.variants[v].speed && out.variants[v].speed[1];
    out.variants[v].slowerBy = base && s ? r1(s.msPerCall / base.msPerCall) : null;
  }
  return out;
}
/** clips named in the clip list that are not in the folder */
export function missingClips(dir, clips) { return clips.map(c => c.file).filter(f => !existsSync(join(dir, f))); }
/** the machine must be quiet: 1-minute load average under 6 */
export function loadGate(load1, max = 6) { return load1 < max ? { ok: true, reason: "" } : { ok: false, reason: `machine load ${r1(load1)} is not under ${max}` }; }

export function renderMarkdown(s) {
  const f = (x, suf = "") => x == null ? "n/a" : x + suf, vs = Object.entries(s.variants);
  const L = [`Reference: ${s.reference}. ${s.note}.`, "",
    "| Variant | Frames | Median abs error | Mean abs error | Bias (people) | Undercount rate"
      + " | ms/call (CPU x1) | Counts/sec x1 | Counts/sec x4 | Slower than default |",
    "|---|---|---|---|---|---|---|---|---|---|"];
  for (const [v, d] of vs) {
    const u = d.undercountRate == null ? "n/a" : Math.round(100 * d.undercountRate) + " %", sp = d.speed || {};
    const cells = [v, d.n, f(d.medianAbsPct, " %"), f(d.meanAbsPct, " %"), f(d.bias), u, f(sp[1] && sp[1].msPerCall),
      f(sp[1] && sp[1].countsPerSec), f(sp[4] && sp[4].countsPerSec), d.slowerBy == null ? "n/a" : "x" + d.slowerBy];
    L.push("| " + cells.join(" | ") + " |");
  }
  L.push("", "Per reference-count bucket (people in the frame by the reference):", "", "| Variant | Bucket | Frames | Median abs error | Mean abs error | Undercount rate |",
    "|---|---|---|---|---|---|");
  for (const [v, d] of vs) for (const [b, x] of Object.entries(d.buckets))
    L.push(`| ${v} | ${b} | ${x.n} | ${f(x.medianAbsPct, " %")} | ${f(x.meanAbsPct, " %")} | ${x.undercountRate == null ? "n/a" : Math.round(100 * x.undercountRate) + " %"} |`);
  L.push("", "Not measured: a real phone, a human count, memory use, anything outside these public clips. CPU x4 is an emulated slower CPU, not a phone.");
  return L.join("\n");
}

function args(argv) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith("--")) { const k = argv[i].slice(2); o[k] = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : true; } else o._.push(argv[i]);
  }
  return o;
}
function load(o) {
  const clips = loadClips(), rows = parseCsv(readFileSync(join(repo, AI_SHEET_FILE), "utf8"));
  const app = JSON.parse(readFileSync(resolve(o.app), "utf8")), bench = o.bench && existsSync(o.bench) ? JSON.parse(readFileSync(resolve(o.bench), "utf8")) : {};
  return { clips, rows, app, bench };
}
function cmdReport(o) {
  if (!o.app) throw new Error("--app <app-counts.json> is required");
  const s = summarizeVariants({ ...load(o), variants: ["shipped", "r640"] });
  console.log(o.json ? JSON.stringify(s, null, 1) : renderMarkdown(s));
  return s;
}
function cmdRun(o) {
  if (!o.clips || !o["model-file"] || !o.out) throw new Error("--clips <dir> --model-file <640 onnx> --out <dir outside the repo> are required");
  const miss = missingClips(o.clips, loadClips());
  if (miss.length) { console.error(`cannot run: ${miss.length} clip(s) missing from ${o.clips}: ${miss.join(", ")}`); process.exit(2); }
  if (!existsSync(o["model-file"])) { console.error("cannot run: --model-file not found: " + o["model-file"]); process.exit(2); }
  const g = loadGate(loadavg()[0]);
  if (!g.ok) { console.error("cannot run: " + g.reason); process.exit(2); }
  mkdirSync(o.out, { recursive: true });
  const app = join(o.out, "app-input640.json"), bench = join(o.out, "bench-input640.json"), ev = join(repo, "tools", "crowd-eval.mjs");
  const sh = a => execFileSync("node", [ev, ...a], { stdio: "inherit", cwd: repo });
  sh(["run", "--clips", o.clips, "--out", app]);
  sh(["run", "--clips", o.clips, "--out", app, "--model-file", o["model-file"], "--size", "640"]);
  for (const extra of [[], ["--model-file", o["model-file"], "--size", "640"]])
    sh(["bench", "--clips", o.clips, "--clip", "medium_yonge_dundas", "--frames", "30", "--throttle", "1,4", "--out", bench, ...extra]);
  writeFileSync(join(o.out, "load.txt"), `load1 ${r1(loadavg()[0])} at the end of the run\n`);
  return cmdReport({ app, bench, json: o.json });
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const o = args(process.argv.slice(2));
  try { if (o._[0] === "run") cmdRun(o); else if (o._[0] === "report") cmdReport(o); else { console.error("usage: crowd-input-bench.mjs run|report (see the header)"); process.exit(1); } }
  catch (e) { console.error(e.message); process.exit(1); }
}
