// tests/unit/faceread-s2b-lib.cjs — fixed inputs and the output hash of tests/unit/faceread-s2b-equal.test.js (locked with it, phase
// faceread-s2b-1207). Synthetic and non-personal: FRCore.synthFace(box) faces with seeded jitter and a seeded gradient picture.
"use strict";
const crypto = require("node:crypto");
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
/** seeded LCG in [0, 1) */
function rng(seed) { let s = seed >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }
/** a synthetic picture W x H (RGBA): a warm gradient with seeded noise; no person in it */
function picture(seed, W, H) {
  const r = rng(seed), data = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, n = Math.floor(r() * 24);
    data[i] = 120 + Math.floor(80 * x / W) + n; data[i + 1] = 90 + Math.floor(60 * y / H) + n; data[i + 2] = 70 + n; data[i + 3] = 255;
  }
  return { width: W, height: H, data };
}
const CASES = [
  { seed: 11, box: { x: 150, y: 150, width: 180, height: 230 }, age: null, jit: 1.5 },
  { seed: 23, box: { x: 120, y: 170, width: 240, height: 280 }, age: 25, jit: 3 },
  { seed: 37, box: { x: 170, y: 140, width: 150, height: 210 }, age: 61, jit: 2 },
  { seed: 41, box: { x: 140, y: 160, width: 200, height: 200 }, age: 40, jit: 4 },
  { seed: 53, box: { x: 160, y: 130, width: 170, height: 260 }, age: 8, jit: 2.5 },
  { seed: 67, box: { x: 130, y: 180, width: 220, height: 240 }, age: 95, jit: 1 }
];
const TOPICS = ["overall", "love", "work", "money"];
/** canonical JSON: sorted keys, numbers to 10 significant digits, typed arrays as arrays */
function canon(v) {
  if (typeof v === "number") return isFinite(v) ? JSON.stringify(Number(v.toPrecision(10))) : JSON.stringify(String(v));
  if (v == null || typeof v !== "object") return JSON.stringify(v === undefined ? null : v);
  if (ArrayBuffer.isView(v)) v = Array.from(/** @type {any} */ (v));
  if (Array.isArray(v)) return "[" + v.map(canon).join(",") + "]";
  return "{" + Object.keys(v).sort().filter(k => v[k] !== undefined && typeof v[k] !== "function").map(k => JSON.stringify(k) + ":" + canon(v[k])).join(",") + "}";
}
/** the hashes of every case with an FRCore */
function run(FR) {
  return CASES.map(c => {
    const r = rng(c.seed), pts = FR.synthFace(c.box).map(p => [p[0] + (r() - 0.5) * 2 * c.jit, p[1] + (r() - 0.5) * 2 * c.jit]);
    const R = FR.analyze(pts, picture(c.seed, 480, 600), c.age);
    const facts = TOPICS.map(t => FR.buildFacts(R, { topic: t, nickname: "ทดสอบ", age: c.age }));
    return { R: sha(canon(R)).slice(0, 16), facts: sha(canon(facts)).slice(0, 16), top: R.el.top.id, reading: !!R.reading };
  });
}
module.exports = { run, canon, CASES, TOPICS, picture, rng };
