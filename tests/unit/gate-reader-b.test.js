// tests/unit/gate-reader-b.test.js — Gate path B (owner inbox entry 82, 2026-12-06): the browser plate reader measurement
// harness tools/gate-reader-b.mjs. Written and locked BEFORE the harness measured anything (phase gate-reader-b,
// evals-locks/gate-reader-b.sha256). What it pins:
//   1. the candidate list carries a licence + training-data verdict per model, read at primary sources, and nothing from
//      Ultralytics / AGPL / GPL-lineage weights is a candidate (owner rule; LICENSES/TIERS.md C34 to C36);
//   2. a model file may enter the repo only when it is tier 1 AND small; downloads stay under 100 MB in total;
//   3. the run refuses (exit 75) while free disk < 5 GB, load >= 10 or another heavy job runs (one heavy job at a time);
//   4. the fast-plate-ocr input packing and output decoding (pure), and the Thai-plate score of a Latin-only recogniser;
//   5. the comparison rule, fixed before measuring: accuracy first, speed second; a tier-2 winner is never "shippable".
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const repo = path.join(__dirname, "..", "..");
const B = () => import(path.join(repo, "tools", "gate-reader-b.mjs"));
const GIB = 1024 ** 3, MIB = 1024 ** 2;

// the published plate config of cct-xs-v2-global (github.com/ankandrew/cnn-ocr-lp release "arg-plates",
// cct_xs_v2_global_plate_config.yaml, read 2026-12-06; MIT repository); regions list shortened
const FPO_CFG = `# Config for Latin-alphabet plates

# Max number of plate slots supported. This represents the number of model classification heads.
max_plate_slots: 10
# All the possible character set for the model output.
alphabet: '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_'
# Padding character for plates which length is smaller than MAX_PLATE_SLOTS. It should still be present in the alphabet.
pad_char: '_'
# Image height which is fed to the model.
img_height: 64
# Image width which is fed to the model.
img_width: 128
# Keep the aspect ratio of the input image.
keep_aspect_ratio: false
# Interpolation method used for resizing the input image.
interpolation: linear
# Input image color mode. Use 'grayscale' for single-channel input or 'rgb' for 3-channel input.
image_color_mode: rgb
plate_regions: [ 'Albania', 'Andorra', 'Argentina',
                 'Thailand', 'Turkey', 'Unknown' ]
`;

test("candidates: every model has a licence verdict, a training-data statement and a primary source", async () => {
  const { CANDIDATES } = await B();
  assert.ok(Array.isArray(CANDIDATES) && CANDIDATES.length >= 3);
  for (const c of CANDIDATES) {
    assert.match(c.id, /^[a-z0-9-]+$/, c.id);
    assert.ok(["det", "ocr"].includes(c.kind), c.id);
    assert.ok(["1", "2-U", "2-NC", "3"].includes(c.tier), `${c.id}: tier ${c.tier}`);
    assert.ok(c.codeLicence && c.weightsLicence && c.data, `${c.id}: licence / data statement missing`);
    assert.ok(Array.isArray(c.sources) && c.sources.length && c.sources.every(u => /^https:\/\//.test(u)), `${c.id}: primary source URL`);
    assert.match(c.tiersRow, /^C\d+$/, `${c.id}: row in LICENSES/TIERS.md`);
    assert.ok(Number.isInteger(c.bytes) && c.bytes > 0, `${c.id}: size in bytes`);
  }
});

test("candidates: nothing AGPL / Ultralytics / GPL-lineage is measurable, and the tier is recorded in LICENSES/TIERS.md", async () => {
  const { CANDIDATES } = await B();
  const tiers = fs.readFileSync(path.join(repo, "LICENSES", "TIERS.md"), "utf8");
  for (const c of CANDIDATES) {
    const banned = /agpl|ultralytics|gpl/i.test(c.codeLicence + " " + c.weightsLicence + " " + (c.lineage || ""));
    if (banned) assert.equal(c.measure, false, `${c.id}: GPL / AGPL lineage must not be measured`);
    if (c.tier === "3") assert.equal(c.measure, false, `${c.id}: tier 3 is never run`);
    assert.ok(new RegExp(`\\| ${c.tiersRow} \\|`).test(tiers), `${c.id}: ${c.tiersRow} missing from LICENSES/TIERS.md`);
  }
  // fast-plate-ocr global models: code MIT, training data not documented -> 2-U, not tier 1
  const fpo = CANDIDATES.filter(c => /^fpo-/.test(c.id));
  assert.ok(fpo.length >= 2);
  for (const c of fpo) { assert.equal(c.kind, "ocr"); assert.equal(c.tier, "2-U"); assert.equal(c.codeLicence, "MIT"); }
});

test("repo gate: a model file enters the repo only when tier 1 and at most 10 MB", async () => {
  const { tierAllowsRepo, RULE } = await B();
  assert.equal(RULE.repoModelMaxBytes, 10 * MIB);
  assert.equal(tierAllowsRepo({ id: "a", tier: "1", bytes: 3 * MIB }).ok, true);
  assert.equal(tierAllowsRepo({ id: "b", tier: "2-U", bytes: 3 * MIB }).ok, false);
  assert.equal(tierAllowsRepo({ id: "c", tier: "2-NC", bytes: 1 }).ok, false);
  assert.equal(tierAllowsRepo({ id: "d", tier: "3", bytes: 1 }).ok, false);
  assert.equal(tierAllowsRepo({ id: "e", tier: "1", bytes: 10 * MIB + 1 }).ok, false);
  assert.ok(tierAllowsRepo({ id: "b", tier: "2-U", bytes: 1 }).reasons.join(" ").includes("tier"));
});

test("repo gate: no fast-plate-ocr / YOLOv9 / open-image-models weight file is tracked in the repo", () => {
  const walk = (d, out = []) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if ([".git", "node_modules"].includes(e.name)) continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p, out); else out.push(path.relative(repo, p));
    }
    return out;
  };
  const bad = walk(repo).filter(f => /(cct_(xs|s)_|global_mobile_vit|yolo-?v9|open-image-models|rf-detr).*\.(onnx|keras|tflite|pt)$/i.test(f));
  assert.deepEqual(bad, []);
});

test("download budget: the planned downloads stay under 100 MB in total", async () => {
  const { downloadPlan, CANDIDATES, RULE } = await B();
  assert.equal(RULE.downloadCapBytes, 100 * MIB);
  const ids = CANDIDATES.filter(c => c.measure).map(c => c.id);
  const p = downloadPlan(ids);
  assert.equal(p.ok, true, p.reasons.join("; "));
  assert.ok(p.bytes < 100 * MIB);
  assert.equal(downloadPlan(["no-such-model"]).ok, false);
  const big = downloadPlan(ids, { extra: [{ id: "x", bytes: 100 * MIB }] });
  assert.equal(big.ok, false);
  // a candidate that must not be measured is refused even when small
  const banned = CANDIDATES.find(c => !c.measure);
  if (banned) assert.equal(downloadPlan([banned.id]).ok, false);
});

test("preflight: refuses under 5 GB free, at load >= 10, or with another heavy job; passes otherwise", async () => {
  const { preflight, RULE } = await B();
  assert.equal(RULE.minFreeGB, 5);
  assert.equal(RULE.loadLimit, 10);
  const ok = preflight({ freeBytes: 6 * GIB, load: 4.2, otherHeavy: 0 });
  assert.equal(ok.ok, true, ok.reasons.join("; "));
  const disk = preflight({ freeBytes: 3 * GIB, load: 4.2, otherHeavy: 0 });
  assert.equal(disk.ok, false); assert.match(disk.reasons.join(" "), /disk/i);
  assert.equal(preflight({ freeBytes: 5 * GIB - 1, load: 1, otherHeavy: 0 }).ok, false);
  assert.equal(preflight({ freeBytes: 5 * GIB, load: 1, otherHeavy: 0 }).ok, true);
  const load = preflight({ freeBytes: 9 * GIB, load: 10, otherHeavy: 0 });
  assert.equal(load.ok, false); assert.match(load.reasons.join(" "), /load/i);
  const job = preflight({ freeBytes: 9 * GIB, load: 1, otherHeavy: 1 });
  assert.equal(job.ok, false); assert.match(job.reasons.join(" "), /heavy job/i);
  // an unknown reading never passes
  assert.equal(preflight({ freeBytes: null, load: 1, otherHeavy: 0 }).ok, false);
  assert.equal(preflight({ freeBytes: 9 * GIB, load: NaN, otherHeavy: 0 }).ok, false);
});

test("CLI run: exits 75 and runs nothing when preflight fails", async () => {
  const { main } = await B();
  const calls = [], logs = [];
  const code = await main(["run", "--split", "heldout"], {
    freeBytes: () => 3 * GIB, load: () => 4, otherHeavy: () => 0,
    log: m => logs.push(m), measure: async () => { calls.push("measure"); return {}; }
  });
  assert.equal(code, 75);
  assert.deepEqual(calls, []);
  assert.match(logs.join("\n"), /disk/i);
});

test("CLI plan: prints the verdicts and the stop point without network or model files", async () => {
  const { main } = await B();
  const logs = [];
  const code = await main(["plan"], { freeBytes: () => 3 * GIB, load: () => 4, otherHeavy: () => 0, log: m => logs.push(m) });
  assert.equal(code, 0);
  const out = logs.join("\n");
  assert.match(out, /fpo-cct-xs-v2/);
  assert.match(out, /2-U/);
  assert.match(out, /blocked/i);
});

test("fast-plate-ocr config: the published YAML parses (alphabet, slots, size, regions)", async () => {
  const { parseFpoConfig } = await B();
  const c = parseFpoConfig(FPO_CFG);
  assert.equal(c.max_plate_slots, 10);
  assert.equal(c.alphabet, "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_");
  assert.equal(c.pad_char, "_");
  assert.equal(c.img_height, 64);
  assert.equal(c.img_width, 128);
  assert.equal(c.keep_aspect_ratio, false);
  assert.equal(c.image_color_mode, "rgb");
  assert.deepEqual(c.plate_regions, ["Albania", "Andorra", "Argentina", "Thailand", "Turkey", "Unknown"]);
  assert.throws(() => parseFpoConfig("alphabet: 'AB'\n"), /pad_char|max_plate_slots|img_/);
});

test("packNHWC: RGBA -> NHWC tensor, uint8 or float32, rgb or grayscale", async () => {
  const { packNHWC } = await B();
  const rgba = new Uint8ClampedArray([10, 20, 30, 255, 40, 50, 60, 255]); // 2 x 1
  const u = packNHWC(rgba, 2, 1, { channels: 3, dtype: "uint8" });
  assert.deepEqual(u.dims, [1, 1, 2, 3]);
  assert.ok(u.data instanceof Uint8Array);
  assert.deepEqual([...u.data], [10, 20, 30, 40, 50, 60]);
  const f = packNHWC(rgba, 2, 1, { channels: 3, dtype: "float32" });
  assert.ok(f.data instanceof Float32Array);
  assert.deepEqual([...f.data], [10, 20, 30, 40, 50, 60]);
  const g = packNHWC(rgba, 2, 1, { channels: 1, dtype: "uint8" });
  assert.deepEqual(g.dims, [1, 1, 2, 1]);
  assert.deepEqual([...g.data], [(10 * 77 + 20 * 150 + 30 * 29) >> 8, (40 * 77 + 50 * 150 + 60 * 29) >> 8]);
  assert.throws(() => packNHWC(rgba, 3, 1, { channels: 3, dtype: "uint8" }), /size/);
});

test("fpoDecode: argmax per slot, pad stripped, confidence = mean of kept slots; both output shapes", async () => {
  const { fpoDecode, parseFpoConfig } = await B();
  const cfg = parseFpoConfig(FPO_CFG), A = cfg.alphabet.length, S = cfg.max_plate_slots;
  const want = "AB1234";
  const probs = new Float32Array(S * A);
  for (let s = 0; s < S; s++) {
    const ch = s < want.length ? want[s] : "_", k = cfg.alphabet.indexOf(ch);
    for (let a = 0; a < A; a++) probs[s * A + a] = a === k ? 0.9 : 0.1 / (A - 1);
  }
  const r3 = fpoDecode(probs, [1, S, A], cfg);
  assert.equal(r3.text, want);
  assert.ok(Math.abs(r3.conf - 0.9) < 1e-6);
  assert.equal(r3.chars.length, want.length);
  const r2 = fpoDecode(probs, [1, S * A], cfg);
  assert.equal(r2.text, want);
  assert.throws(() => fpoDecode(probs, [1, S + 1, A], cfg), /shape/);
});

test("Thai score: a Latin-only recogniser cannot read a Thai plate exactly; digits are scored apart", async () => {
  const { thaiScore, reachable, labelDigits, parseFpoConfig } = await B();
  const { alphabet } = parseFpoConfig(FPO_CFG);
  assert.equal(reachable("6กจ8759", alphabet), false);
  assert.equal(reachable("01524", alphabet), true);
  assert.equal(labelDigits("6กจ 8759"), "68759");
  const s = thaiScore("6KJ8759", "6กจ8759", alphabet);
  assert.deepEqual(s, { reachable: false, exact: false, digitsExact: true, thaiChars: 2 });
  assert.equal(thaiScore("08759", "6กจ8759", alphabet).digitsExact, false);
  assert.deepEqual(thaiScore("01524", "01524", alphabet), { reachable: true, exact: true, digitsExact: true, thaiChars: 0 });
  assert.equal(thaiScore("", "6กจ8759", alphabet).digitsExact, false);
});

test("ceiling: share of labels a Latin-only alphabet can reach exactly (pure, from the label sheet)", async () => {
  const { exactCeiling, parseFpoConfig } = await B();
  const { alphabet } = parseFpoConfig(FPO_CFG);
  const r = exactCeiling(["6กจ8759", "1กข2345", "01524", "ญข4052"], alphabet);
  assert.deepEqual(r, { n: 4, reachable: 1, withThai: 3 });
});

test("decision rule gate-reader-b-v1 (fixed before measuring): accuracy first, speed second, tier gate", async () => {
  const { decide, RULE } = await B();
  assert.equal(RULE.version, "gate-reader-b-v1");
  const base = { exact: 4, det: 10, taps: 14, falseNone: 0, falsePlate: 0, wrong: 1, msMedian: 3000 };
  // more exact reads wins even when slower
  let d = decide(base, { ...base, exact: 5, msMedian: 5000 }, { candTier: "1" });
  assert.equal(d.winner, "cand"); assert.equal(d.shippable, true);
  // fewer exact reads loses even when much faster
  d = decide(base, { ...base, exact: 3, msMedian: 500 }, { candTier: "1" });
  assert.equal(d.winner, "base");
  // any extra false or wrong auto-read loses first
  for (const k of ["falseNone", "falsePlate", "wrong"]) {
    d = decide(base, { ...base, exact: 9, [k]: base[k] + 1 }, { candTier: "1" });
    assert.equal(d.winner, "base", k);
  }
  // equal exact: detection, then taps decide
  assert.equal(decide(base, { ...base, det: 11 }, { candTier: "1" }).winner, "cand");
  assert.equal(decide(base, { ...base, det: 9, msMedian: 100 }, { candTier: "1" }).winner, "base");
  assert.equal(decide(base, { ...base, taps: 13 }, { candTier: "1" }).winner, "cand");
  // equal accuracy: strictly faster wins, a tie keeps today's pipeline
  assert.equal(decide(base, { ...base, msMedian: 2999 }, { candTier: "1" }).winner, "cand");
  assert.equal(decide(base, { ...base }, { candTier: "1" }).winner, "base");
  // missing time never wins on speed
  assert.equal(decide(base, { ...base, msMedian: null }, { candTier: "1" }).winner, "base");
  // a tier-2 winner is measured but never shippable in a customer build
  d = decide(base, { ...base, exact: 6 }, { candTier: "2-U" });
  assert.equal(d.winner, "cand"); assert.equal(d.shippable, false); assert.match(d.note, /tier/i);
  // keeping today's pipeline is always shippable as it is today (no change)
  assert.equal(decide(base, { ...base, exact: 0 }, { candTier: "2-U" }).shippable, true);
});
