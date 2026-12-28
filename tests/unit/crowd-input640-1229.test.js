"use strict";
// tests/unit/crowd-input640-1229.test.js — tools/crowd-input-bench.mjs (lane C2, OWNER-INBOX 229): measurement tooling only.
// Tiny SYNTHETIC fixture (invented numbers, no clip, no image): pooled error %, always-undercount rate, buckets by
// reference count, counts/sec from bench medians, the missing-clip and load gates, and "no default change / no network".
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..", "..");
const tool = () => import(path.join(ROOT, "tools", "crowd-input-bench.mjs"));

const clips = [{ id: "sp", file: "sp.mp4", crowd: "sparse" }, { id: "md", file: "md.mp4", crowd: "medium" }];
const ref = (video, t, n) => ({ video, frame_time_s: String(t), people_in_frame: String(n), people_in_zone: String(n), counter_name: "AI reviewer (adjudicated)" });
const rows = [[0, 2], [1, 4], [2, 5], [3, 10]].map(([t, n]) => ref("sp", t, n)).concat([[0, 20], [2, 30], [4, 40], [6, 12]].map(([t, n]) => ref("md", t, n)));
const smp = (ts, vs) => ({ samples: ts.map((t, i) => ({ t, raw: vs[i], shown: vs[i], zone: vs[i] })) });
const app = { clips: {
  sp: smp([0, 1, 2, 3], [1, 2, 5, 7]), md: smp([0, 2, 4, 6], [10, 15, 30, 12]),
  "sp@r640": smp([0, 1, 2, 3], [2, 4, 5, 9]), "md@r640": smp([0, 2, 4, 6], [18, 27, 42, 12])
} };
const bench = { shipped: { rates: { 1: { median: 125, p90: 130 }, 4: { median: 500, p90: 510 } } }, r640: { rates: { 1: { median: 400, p90: 410 }, 4: { median: 1600, p90: 1620 } } } };

test("pooled error: median / mean absolute %, bias and the always-undercount rate per variant", async () => {
  const { summarizeVariants } = await tool();
  const s = summarizeVariants({ app, rows, clips, variants: ["shipped", "r640"], bench });
  const d = s.variants.shipped, w = s.variants.r640;
  assert.equal(d.n, 8); assert.equal(d.medianAbsPct, 40); assert.equal(d.meanAbsPct, 31.9); assert.equal(d.undercountRate, 0.75);
  assert.equal(w.n, 8); assert.equal(w.medianAbsPct, 2.5); assert.equal(w.meanAbsPct, 4.4); assert.equal(w.undercountRate, 0.375);
  assert.ok(d.bias < 0 && w.bias < 0, "both undercount on average");
  assert.equal(s.reference, "AI reviewer (adjudicated)", "the reference is named, not called a human count");
});

test("buckets by reference count per frame: 0-10, 11-49, 50+ (empty bucket is null, not 0)", async () => {
  const { summarizeVariants } = await tool();
  const b = summarizeVariants({ app, rows, clips, variants: ["shipped"], bench }).variants.shipped.buckets;
  assert.deepEqual(Object.keys(b), ["0-10", "11-49", "50+"]);
  assert.equal(b["0-10"].n, 4); assert.equal(b["0-10"].medianAbsPct, 40); assert.equal(b["0-10"].meanAbsPct, 32.5);
  assert.equal(b["11-49"].n, 4); assert.equal(b["11-49"].medianAbsPct, 37.5); assert.equal(b["11-49"].meanAbsPct, 31.3);
  assert.equal(b["50+"].n, 0); assert.equal(b["50+"].medianAbsPct, null); assert.equal(b["50+"].undercountRate, null);
});

test("speed: ms per call and counts/sec from the bench medians, at each CPU rate; ratio against the default", async () => {
  const { summarizeVariants } = await tool();
  const s = summarizeVariants({ app, rows, clips, variants: ["shipped", "r640"], bench });
  assert.equal(s.variants.shipped.speed[1].msPerCall, 125); assert.equal(s.variants.shipped.speed[1].countsPerSec, 8);
  assert.equal(s.variants.r640.speed[1].msPerCall, 400); assert.equal(s.variants.r640.speed[1].countsPerSec, 2.5);
  assert.equal(s.variants.r640.speed[4].countsPerSec, 0.6); assert.equal(s.variants.shipped.speed[4].countsPerSec, 2);
  assert.equal(s.variants.r640.slowerBy, 3.2); assert.equal(s.variants.shipped.slowerBy, 1);
});

test("a variant with no bench or no clips is reported as not measured, never as zero", async () => {
  const { summarizeVariants } = await tool();
  const s = summarizeVariants({ app: { clips: {} }, rows, clips, variants: ["shipped", "r640"], bench: {} });
  assert.equal(s.variants.shipped.n, 0); assert.equal(s.variants.shipped.medianAbsPct, null);
  assert.equal(s.variants.shipped.speed, null); assert.equal(s.variants.r640.slowerBy, null);
});

test("markdown report: a table with both variants, the reference named, and the not-measured line", async () => {
  const { summarizeVariants, renderMarkdown } = await tool();
  const md = renderMarkdown(summarizeVariants({ app, rows, clips, variants: ["shipped", "r640"], bench }));
  assert.match(md, /\| shipped \|/); assert.match(md, /\| r640 \|/);
  assert.match(md, /AI reviewer/); assert.match(md, /not a human count/i);
  assert.match(md, /Not measured/);
  assert.match(md, /40 %/); assert.match(md, /2\.5/);
});

test("gates: missing clips are listed; load >= 6 refuses", async () => {
  const { missingClips, loadGate } = await tool();
  const m = missingClips(path.join(ROOT, "no-such-clip-dir"), clips);
  assert.deepEqual(m, ["sp.mp4", "md.mp4"]);
  assert.deepEqual(missingClips(path.join(ROOT, "docs", "crowd-count"), [{ file: "clips.json" }]), []);
  assert.equal(loadGate(1.7).ok, true); assert.equal(loadGate(5.99).ok, true);
  assert.equal(loadGate(6).ok, false); assert.match(loadGate(7.2).reason, /load/);
});

test("measurement tooling only: no network, no model-file inside the repo, shipped default untouched", () => {
  const src = fs.readFileSync(path.join(ROOT, "tools", "crowd-input-bench.mjs"), "utf8");
  assert.ok(!/\bfetch\(|https?:\/\/|node:https?|node:net\b/.test(src.replace(/\/\/.*$/gm, "")), "no network use");
  const zc = fs.readFileSync(path.join(ROOT, "lensiq-zonecam.js"), "utf8"), det = fs.readFileSync(path.join(ROOT, "lensiq-detect.js"), "utf8");
  assert.ok(!/640/.test(det.replace(/\/\/.*$/gm, "")), "detector default does not mention 640");
  assert.ok(!/inputSize|yolox_nano_640/.test(zc), "page default is not switched to 640");
  assert.ok(fs.existsSync(path.join(ROOT, "vendor", "models", "yolox", "yolox_nano_416.onnx")), "the vendored model is still the 416 one");
});
