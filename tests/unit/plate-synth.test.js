// tests/unit/plate-synth.test.js — LOCAL synthetic Thai licence-plate generator (builder S12, owner inbox entry 121,
// 2026-12-13): tools/plate-synth.mjs (specs: exact known text, plate style colours, augmentation parameters, geometry,
// ground truth, plate-train-prep layout) + tools/plate_synth_render.py (Pillow renderer; its own test is
// tests/python/test_plate_synth_render.py). Locked BEFORE the tools exist (evals-locks/plate-synth-1213.sha256).
// Synthetic plates are for training / robustness ONLY: accuracy is measured only on the owner's real photos.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const zlib = require("node:zlib");

const repo = path.join(__dirname, "..", "..");
const synth = () => import(path.join(repo, "tools", "plate-synth.mjs"));
const prep = () => import(path.join(repo, "tools", "plate-train-prep.mjs"));
const fieldEval = () => import(path.join(repo, "tools", "plate-field-eval.mjs"));
const LQ = require(path.join(repo, "lensiq-plate.js"));
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), "lq-plate-synth-"));

/** a valid W x H grey PNG (no image library) */
function png(W, H) {
  const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = b => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (t, d) => {
    const l = Buffer.alloc(4), c = Buffer.alloc(4), td = Buffer.concat([Buffer.from(t), d]); l.writeUInt32BE(d.length); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]);
  };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 0;
  const raw = Buffer.alloc((W + 1) * H, 128); for (let y = 0; y < H; y++) raw[y * (W + 1)] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}

test("P1 API: exports, version, note that synthetic numbers are never product accuracy", async () => {
  const S = await synth();
  for (const k of ["makeSpecs", "plateText", "groundTruth", "labelsCsv", "findScenes", "checkOut", "syntheticSplit", "writeTrainRoot", "main"])
    assert.equal(typeof S[k], "function", k);
  assert.equal(S.SPEC_VERSION, "plate-synth-v1");
  assert.match(S.SYNTHETIC_NOTE, /synthetic/i);
  assert.match(S.SYNTHETIC_NOTE, /real photos/i);
  assert.match(S.SYNTHETIC_NOTE, /ภาพจริง/);
  assert.match(S.SYNTHETIC_NOTE, /never/i);
  assert.ok(S.DEFAULT_OUT.endsWith(path.join("LENSIQ-review", "plates", "synth")), S.DEFAULT_OUT);
});

test("P2 deterministic: same seed -> identical specs; another seed -> different; count honoured", async () => {
  const S = await synth();
  const a = S.makeSpecs({ seed: 1213, count: 40 }), b = S.makeSpecs({ seed: 1213, count: 40 }), c = S.makeSpecs({ seed: 1214, count: 40 });
  assert.equal(a.length, 40);
  assert.equal(JSON.stringify(a), JSON.stringify(b));
  assert.notEqual(JSON.stringify(a), JSON.stringify(c));
  assert.equal(new Set(a.map(s => s.file)).size, 40, "unique file names");
  for (const s of a) { assert.equal(s.synthetic, true); assert.equal(s.version, "plate-synth-v1"); assert.match(s.file, /\.png$/); }
});

test("P3 exact known text: every key is a valid Thai plate (lensiq-plate.js parse), province is a real one with its Thai line", async () => {
  const S = await synth();
  const specs = S.makeSpecs({ seed: 7, count: 300 });
  const provs = new Map(LQ.PROVINCES.map(p => [p.id, p]));
  for (const s of specs) {
    const moto = s.kind === "moto";
    const r = LQ.parse(s.plate, { moto });
    assert.ok(r.ok && !r.legacy && !r.numeric, `${s.plate} (${s.style}) must parse as a standard ${s.kind} plate`);
    assert.equal(r.key, s.key);
    assert.ok(provs.has(s.province) && s.province !== "betong", s.province);
    assert.equal(s.line2, provs.get(s.province).th, "line 2 = Thai province name");
    if (moto) { assert.equal(s.plate, `${s.line1} ${s.line3}`); assert.ok(/^[1-9][0-9]{0,2}$/.test(s.line3), s.line3); }
    else { assert.equal(s.line3, ""); assert.equal(s.plate, r.line1); assert.equal(s.line1, s.plate); }
  }
  const t = S.plateText("private_car", LQ.rng(5));
  assert.ok(LQ.parse(t.plate).ok && t.key && t.line2 && t.province);
});

test("P4 plate styles: colour classes per Thai rules, kinds, gate categories; unsure rules are not generated", async () => {
  const S = await synth();
  const want = {
    private_car: { kind: "car", bg: "white", fg: "black", category: "white" },
    van: { kind: "car", bg: "white", fg: "blue", category: "blue" },
    pickup: { kind: "car", bg: "white", fg: "green", category: "green" },
    taxi: { kind: "car", bg: "yellow", fg: "black", category: "yellow" },
    moto: { kind: "moto", bg: "white", fg: "black", category: "moto" },
    moto_hire: { kind: "moto", bg: "yellow", fg: "black", category: "moto" }
  };
  assert.deepEqual(Object.keys(S.STYLES).sort(), Object.keys(want).sort());
  for (const [id, w] of Object.entries(want)) {
    const st = S.STYLES[id];
    assert.equal(st.kind, w.kind, id); assert.equal(st.bgName, w.bg, id); assert.equal(st.fgName, w.fg, id); assert.equal(st.category, w.category, id);
    assert.match(st.bg, /^#[0-9a-f]{6}$/); assert.match(st.fg, /^#[0-9a-f]{6}$/);
    assert.match(st.rule, /[ก-๙]/, `${id}: Thai rule text`);
  }
  const specs = S.makeSpecs({ seed: 11, count: 400 });
  assert.deepEqual([...new Set(specs.map(s => s.style))].sort(), Object.keys(want).sort(), "every style appears in 400");
  for (const s of specs) {
    const st = S.STYLES[s.style];
    assert.equal(s.bg, st.bg); assert.equal(s.fg, st.fg); assert.equal(s.kind, st.kind);
    assert.equal(s.category, s.aug.night && s.kind === "car" ? "night" : st.category, "night car plates are labelled night (labelling sheet rule)");
  }
  const only = S.makeSpecs({ seed: 3, count: 30, styles: ["taxi"] });
  assert.ok(only.every(s => s.style === "taxi"));
  assert.throws(() => S.makeSpecs({ seed: 3, count: 2, styles: ["red_dealer"] }), /style/);
});

test("P5 augmentation: every kind occurs, parameters in range, some clean plates, kinds selectable", async () => {
  const S = await synth();
  assert.deepEqual(S.AUG_KINDS, ["angle", "perspective", "blur", "night", "rain", "glare", "dirt", "lowres"]);
  const specs = S.makeSpecs({ seed: 99, count: 400 });
  for (const k of S.AUG_KINDS) assert.ok(specs.some(s => s.aug[k]), `${k} occurs`);
  assert.ok(specs.some(s => S.AUG_KINDS.every(k => !s.aug[k])), "some clean plates");
  for (const { aug: a } of specs) {
    if (a.angle) assert.ok(Math.abs(a.angle.deg) <= 12 && a.angle.deg !== 0);
    if (a.perspective) assert.ok(Math.abs(a.perspective.yaw) <= 0.35 && Math.abs(a.perspective.pitch) <= 0.25);
    if (a.blur) assert.ok(a.blur.sigma > 0 && a.blur.sigma <= 3);
    if (a.night) assert.ok(a.night.scene > 0 && a.night.scene < a.night.plate && a.night.plate <= 1);
    if (a.rain) assert.ok(a.rain.n >= 20 && a.rain.alpha > 0 && a.rain.alpha < 1);
    if (a.glare) assert.ok(a.glare.r > 0 && a.glare.strength > 0 && a.glare.strength <= 1 && a.glare.u >= 0 && a.glare.u <= 1);
    if (a.dirt) assert.ok(a.dirt.n >= 1 && a.dirt.alpha > 0 && a.dirt.alpha < 1);
    if (a.lowres) assert.ok(a.lowres.factor > 0.1 && a.lowres.factor < 1);
  }
  const none = S.makeSpecs({ seed: 99, count: 50, aug: {} });
  assert.ok(none.every(s => S.AUG_KINDS.every(k => !s.aug[k])), "aug: {} = no augmentation");
  const all = S.makeSpecs({ seed: 99, count: 20, aug: Object.fromEntries(S.AUG_KINDS.map(k => [k, 1])) });
  assert.ok(all.every(s => S.AUG_KINDS.every(k => s.aug[k])), "probability 1 = always");
});

test("P6 geometry: the plate quad lies inside the frame, the box bounds the quad, aspect per kind", async () => {
  const S = await synth();
  for (const s of S.makeSpecs({ seed: 5, count: 300 })) {
    const [W, H] = s.frame, [x0, y0, x1, y1] = s.box;
    assert.equal(s.quad.length, 4);
    for (const [x, y] of s.quad) {
      assert.ok(x >= 0 && y >= 0 && x <= W && y <= H, `${s.file}: corner inside the frame`);
      assert.ok(x >= x0 - 1 && x <= x1 + 1 && y >= y0 - 1 && y <= y1 + 1, `${s.file}: box bounds the quad`);
    }
    assert.ok(s.box.every(Number.isInteger) && x1 > x0 && y1 > y0);
    assert.ok(x1 - x0 >= 40, "plate wide enough to carry text");
    const aspect = s.plateSize[0] / s.plateSize[1];
    if (s.kind === "car") assert.ok(Math.abs(aspect - 34 / 15) < 0.05, `car plate 34 x 15 cm (${aspect})`);
    else assert.ok(Math.abs(aspect - 17.2 / 12.2) < 0.05, `motorcycle plate 17.2 x 12.2 cm (${aspect})`);
  }
});

test("P7 ground truth: per-image JSON + labelling sheet in the plate-field-eval / plate-train-prep format", async () => {
  const S = await synth(), F = await fieldEval();
  const specs = S.makeSpecs({ seed: 21, count: 25 });
  const csv = S.labelsCsv(specs);
  assert.equal(csv.split("\n")[0], "file,category,plate,province,x0,y0,x1,y1,split,sure,notes");
  const lab = F.parseLabels(csv);
  assert.deepEqual(lab.errors, []);
  assert.equal(lab.photos.size, 25);
  for (const s of specs) {
    const ph = lab.photos.get(s.file);
    assert.equal(ph.split, "synthetic", "split column = synthetic (never dev / heldout)");
    assert.equal(ph.plates.length, 1);
    assert.equal(ph.plates[0].text, s.plate); assert.equal(ph.plates[0].key, s.key); assert.deepEqual(ph.plates[0].box, s.box);
    assert.equal(ph.plates[0].province, s.province); assert.equal(ph.plates[0].sure, true);
    const g = S.groundTruth(s);
    assert.equal(g.file, s.file); assert.equal(g.plate, s.plate); assert.equal(g.key, s.key); assert.equal(g.line2, s.line2);
    assert.deepEqual(g.box, s.box); assert.deepEqual(g.quad, s.quad); assert.equal(g.style, s.style); assert.equal(g.synthetic, true);
    assert.equal(g.seed, s.seed); assert.deepEqual(g.aug, s.aug); assert.equal(g.note, S.SYNTHETIC_NOTE);
    assert.equal(JSON.stringify(JSON.parse(JSON.stringify(g))), JSON.stringify(g), "plain JSON");
  }
  assert.ok(csv.split("\n").slice(1).filter(Boolean).every(l => /SYNTHETIC/.test(l)), "every row says SYNTHETIC");
});

test("P8 scenes L01-L04 are optional: missing folder -> plain backgrounds; present scenes are used with their size and optional quad", async () => {
  const S = await synth();
  assert.deepEqual(S.findScenes(path.join(tmp(), "no-such-dir")), []);
  const plain = S.makeSpecs({ seed: 2, count: 10, scenes: [] });
  assert.ok(plain.every(s => s.scene === null && s.plainBg && /^#[0-9a-f]{6}$/.test(s.plainBg.ground)));
  const d = tmp();
  fs.writeFileSync(path.join(d, "L01.png"), png(800, 600));
  fs.writeFileSync(path.join(d, "L03.png"), png(1000, 700));
  fs.writeFileSync(path.join(d, "L03.json"), JSON.stringify({ quad: [[400, 500], [600, 500], [600, 588], [400, 588]] }));
  fs.writeFileSync(path.join(d, "X01.png"), png(10, 10));
  const sc = S.findScenes(d);
  assert.deepEqual(sc.map(s => s.code), ["L01", "L03"]);
  assert.deepEqual([sc[0].width, sc[0].height, sc[0].quad], [800, 600, null]);
  assert.deepEqual(sc[1].quad, [[400, 500], [600, 500], [600, 588], [400, 588]]);
  assert.equal(sc[0].file, path.join(d, "L01.png"));
  const specs = S.makeSpecs({ seed: 2, count: 40, scenes: sc });
  assert.ok(specs.every(s => s.scene === "L01" || s.scene === "L03"));
  assert.ok(specs.some(s => s.scene === "L01") && specs.some(s => s.scene === "L03"));
  for (const s of specs) {
    const W = s.scene === "L01" ? 800 : 1000; assert.equal(s.frame[0], W);
    if (s.scene === "L03") for (const [x, y] of s.quad) assert.ok(x >= 380 && x <= 620 && y >= 480 && y <= 608, "plate placed on the blank-plate quad (small jitter)");
    assert.equal(s.sceneFile, path.join(d, `${s.scene}.png`));
  }
});

test("P9 local only: output outside the repo, never the owner's real training folder, never ~/LENSIQ-field/intake", async () => {
  const S = await synth();
  const home = tmp();
  const o = { repo, home };
  assert.throws(() => S.checkOut(path.join(repo, "field-data", "synth"), o), /repo/);
  assert.throws(() => S.checkOut(path.join(home, "LENSIQ-field", "intake"), o), /intake/);
  assert.throws(() => S.checkOut(path.join(home, "LENSIQ-field", "intake", "plates", "x"), o), /intake/);
  assert.throws(() => S.checkOut(path.join(home, "LENSIQ-field", "plates-train"), o), /real|owner/);
  assert.equal(S.checkOut(path.join(home, "Desktop", "LENSIQ-review", "plates", "synth"), o), true);
  assert.throws(() => S.findScenes(path.join(os.homedir(), "LENSIQ-field", "intake")), /intake/);
});

test("P10 no network, no downloads, open font from the repo only", async () => {
  const S = await synth();
  for (const f of ["tools/plate-synth.mjs", "tools/plate_synth_render.py"]) {
    const src = fs.readFileSync(path.join(repo, f), "utf8");
    assert.doesNotMatch(src, /https?:\/\//, `${f}: no URL`);
    assert.doesNotMatch(src, /\bfetch\(|node:https?\b|node:net\b|node:dgram\b|\burllib\b|\brequests\b|\bsocket\b|XMLHttpRequest|WebSocket/, `${f}: no network API`);
    assert.match(src, /real photos/i, `${f}: carries the synthetic-only note`);
  }
  assert.equal(S.FONT.name, "Prompt");
  for (const k of ["thai", "latin", "licence"]) {
    assert.ok(S.FONT[k].startsWith("vendor/fonts/prompt/"), k);
    assert.ok(fs.existsSync(path.join(repo, S.FONT[k])), `${k}: ${S.FONT[k]} is in the repo`);
  }
  assert.match(fs.readFileSync(path.join(repo, S.FONT.licence), "utf8"), /SIL Open Font License/);
});

test("P11 synthetic split: train / val only, never test; plate-train-prep layout via a stub renderer; dataset MANIFEST says synthetic", async () => {
  const S = await synth(), T = await prep();
  const specs = S.makeSpecs({ seed: 31, count: 30 });
  const sp = S.syntheticSplit(specs);
  assert.equal(sp.rule, "synthetic-v1"); assert.equal(sp.synthetic, true);
  assert.equal(Object.keys(sp.files).length, 30);
  assert.ok(Object.values(sp.files).every(v => v === "train" || v === "val"));
  assert.ok(Object.values(sp.files).includes("train"));
  assert.notEqual(sp.rule, T.SPLIT_RULE.version, "never the real held-out split rule");

  const home = tmp(), out = path.join(home, "out"), logs = [];
  let calls = 0;
  const render = async (specFile, dir) => {
    calls++;
    const list = JSON.parse(fs.readFileSync(specFile, "utf8"));
    fs.mkdirSync(path.join(dir, "photos"), { recursive: true });
    for (const s of list) fs.writeFileSync(path.join(dir, "photos", s.file), png(s.frame[0], s.frame[1]));
  };
  const code = await S.main(["--count", "12", "--seed", "4", "--out", out, "--scenes", path.join(home, "none")], { render, log: m => logs.push(m), err: m => logs.push(m), home, repo });
  assert.equal(code, 0, logs.join("\n"));
  assert.equal(calls, 1);
  const photos = fs.readdirSync(path.join(out, "photos")).sort();
  assert.equal(photos.length, 12);
  assert.deepEqual(fs.readdirSync(path.join(out, "blurred")).sort(), photos, "blurred/ = the images (synthetic: nothing to blur)");
  assert.equal(fs.readdirSync(path.join(out, "gt")).filter(f => f.endsWith(".json")).length, 12);
  const F = await fieldEval();
  const lab = F.parseLabels(fs.readFileSync(path.join(out, "labels", "plates-photo-labels.csv"), "utf8"));
  assert.deepEqual(lab.errors, []); assert.equal(lab.photos.size, 12);
  const pv = T.parsePrivacy(fs.readFileSync(path.join(out, "labels", "privacy.json"), "utf8"));
  assert.deepEqual(pv.errors, []); assert.equal(Object.values(pv.files).filter(v => v.checked && v.regions.length === 0).length, 12);
  const man = JSON.parse(fs.readFileSync(path.join(out, "dataset", "MANIFEST.json"), "utf8"));
  assert.equal(man.synthetic, true); assert.equal(man.rule, "synthetic-v1"); assert.equal(man.note, S.SYNTHETIC_NOTE);
  assert.equal(fs.readdirSync(path.join(out, "dataset", "test2017")).filter(f => f.endsWith(".png")).length, 0, "no synthetic image in test");
  const tr = JSON.parse(fs.readFileSync(path.join(out, "dataset", "annotations", "train.json"), "utf8"));
  const va = JSON.parse(fs.readFileSync(path.join(out, "dataset", "annotations", "val.json"), "utf8"));
  assert.equal(tr.images.length + va.images.length, 12);
  assert.equal(tr.annotations.length + va.annotations.length, 12, "one plate box per image");
  assert.equal(JSON.stringify(tr).includes(specsFirstKey(lab)), false, "no plate text in the training files (boxes only)");
  assert.ok(fs.existsSync(path.join(out, "SYNTHETIC-README.txt")));
  assert.match(fs.readFileSync(path.join(out, "SYNTHETIC-README.txt"), "utf8"), /real photos/i);
  assert.ok(!fs.existsSync(path.join(out, "splits")), "never a plate-split-v1 split (that is the owner's locked held-out rule)");

  const bad = await S.main(["--out", path.join(repo, "field-data", "synth-x")], { render, log: () => {}, err: () => {}, home, repo });
  assert.equal(bad, 2, "inside the repo refused");
  assert.ok(!fs.existsSync(path.join(repo, "field-data", "synth-x")));
});
function specsFirstKey(lab) { return [...lab.photos.values()][0].plates[0].key; }
