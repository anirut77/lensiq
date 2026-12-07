#!/usr/bin/env node
// tools/crowd-dense-gen.mjs — Crowd F6/A4 (owner entry 93): the LOCKED SYNTHETIC dense / sparse set for the dense-scene
// warning. Deterministic (fixed seeds, no Math.random, no clock): running it twice writes byte-identical files.
//
//   node tools/crowd-dense-gen.mjs --out <dir>          write frames.json + manifest.json into <dir>
//   node tools/crowd-dense-gen.mjs --calibrate          print the simulated detector on the crowd-ladder levels (recall,
//                                                       mean score, overlap) next to the real YOLOX numbers it was tuned to
//
// What it is: SYNTHETIC person-detector OUTPUT, not pictures. No image of anyone is drawn, read or stored. For each scene,
// people are placed on a floor seen by a camera (the "near" shop / entrance camera and the "far" event / plaza camera of the
// crowd-ladder protocol: same depths, field of view, person heights 1.55-1.90 m, minimum spacing), the share of each
// person hidden by people in front is computed from simple silhouettes (head + body), and a simulated detector turns them
// into the boxes the page receives from LQDetect.detectPeople: normalised {x, y, w, h, score}, scores >= minScore 0.4,
// at most 40 boxes (the page's cap), duplicate boxes merged (IoU >= 0.6). Per frame people sway a little and the detector
// is re-drawn, so the frames of one scene differ the way live frames do.
//
// The simulated detector was calibrated (--calibrate) to the REAL YOLOX-Nano outputs measured on the locked crowd-ladder
// set (synthetic rendered images, 65 images, ~/Desktop/LENSIQ-review/crowd/ladder-results.json): recall per density level,
// mean score and the share of overlapping boxes. Source label for every number from this set: synthetic.
//
// Sets (8 scenes each, 8 frames per scene, 5 Hz):
//   sparse    1-6 people, near or far camera, spacing >= 1.2 m            dense = false
//             (sparse and medium: people stand apart, everyone >= 70 % visible in the picture: placement rule MIN_VIS_APART)
//   medium    near 6-9 people (spacing >= 1.4 m) / far 12-24 people (spacing >= 0.9 m)   dense = false
//   dense     far 45-320 people (0.08-0.55 per m²), spacing >= 0.4 m     dense = true
//   crowded   near 50-160 people (1.2-4.0 per m²), heavy overlap         dense = true
// manifest.json: per scene the ground truth (people placed, people whose head is >= 50 % visible), the simulated count
// (mean boxes per frame), the undercount and the label. The label is the set's (decided before generation); the generator
// refuses to write a set whose label disagrees with the simulated count (dense = false: against the same people standing
// alone the mean count loses at most max(1 person, 15 %) and every frame has < 30 boxes; dense = true: it loses more), so
// the label means "crowding makes the count (un)reliable".
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const GEN_VERSION = 1;
export const CAP = 40, MIN_SCORE = 0.4, HZ = 5, FRAMES = 8, PER_SET = 8;
export const SETS = ["sparse", "medium", "dense", "crowded"];
/** sparse / medium scenes: people stand apart, everyone at least this share visible in the picture (placement rule) */
export const MIN_VIS_APART = 0.7;

/** mulberry32: small seeded PRNG @param {number} a */
export function rng(a) {
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
/** @param {() => number} r */
const gauss = r => { let u = 0; while (u === 0) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); };
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// Cameras (crowd-ladder PROTOCOL.md): near = entrance / shop camera, far = event / plaza camera. A 1.7 m person at the
// nearest depth is hNear of the frame height; the floor in view widens with depth (fov = metres of width per metre of depth).
export const CAMS = {
  near: { dMin: 3.75, dMax: 9, hNear: 408 / 720, fov: 1.2, footNear: 0.985, footFar: 0.42 },
  far: { dMin: 7.94, dMax: 30, hNear: 193 / 720, fov: 1.4, footNear: 0.985, footFar: 0.3 }
};
const ASPECT = 1280 / 720, W_RATIO = 0.34; // frame width / height; a person box is ~0.34 of its height wide in pixels (ladder median)

/** floor area in view, m² @param {keyof CAMS} cam */
export function floorArea(cam) { const c = CAMS[cam]; return c.fov / 2 * (c.dMax ** 2 - c.dMin ** 2); }

/** place n people (uniform per m² of floor, minimum spacing in metres) and project them; minVis > 0 (sparse / medium
 * scenes: people standing apart) also rejects a position that would leave anyone less than minVis visible in the picture
 * @param {keyof CAMS} cam */
export function place(cam, n, spacing, r, minVis = 0) {
  const c = CAMS[cam], pts = [];
  let tries = 0;
  while (pts.length < n && tries < n * 4000) {
    tries++;
    const d = Math.sqrt(c.dMin ** 2 + r() * (c.dMax ** 2 - c.dMin ** 2)); // pdf ∝ d: uniform over the floor trapezoid
    const X = (r() - 0.5) * c.fov * d;
    if (pts.some(p => Math.hypot(p.X - X, p.d - d) < spacing)) continue;
    const cand = { d, X, hm: 1.55 + 0.35 * r() };
    if (minVis > 0) {
      const all = [...pts, cand], vz = visibility(all.map(p => boxOf(cam, p)), all.map(p => p.d));
      if (vz.some(v => v.vis < minVis)) continue;
    }
    pts.push(cand);
  }
  if (pts.length < n) throw new Error(`cannot place ${n} people at ${spacing} m spacing (${cam})`);
  return pts;
}

/** normalised person box (x, y = top-left) at a sway offset @param {keyof CAMS} cam */
export function boxOf(cam, p, sx = 0, sy = 0) {
  const c = CAMS[cam];
  const h = c.hNear * (c.dMin / p.d) * (p.hm / 1.7), w = W_RATIO * h / ASPECT;
  const foot = c.footFar + (c.footNear - c.footFar) * (1 / p.d - 1 / c.dMax) / (1 / c.dMin - 1 / c.dMax); // 1/depth perspective
  const cx = 0.5 + p.X / (c.fov * p.d) + sx;
  return { x: cx - w / 2, y: foot - h + sy, w, h };
}

// silhouette: head (top 14 %, middle 40 % of the width) + body (14-100 %, middle 75 %)
const inSil = (b, x, y) => {
  const u = (x - b.x) / b.w, v = (y - b.y) / b.h;
  if (v < 0 || v > 1 || u < 0 || u > 1) return false;
  return v < 0.14 ? Math.abs(u - 0.5) < 0.2 : Math.abs(u - 0.5) < 0.375;
};
/** visible share of each figure and of its head (people nearer the camera hide the ones behind) */
export function visibility(boxes, depths) {
  const order = boxes.map((_, i) => i);
  return order.map(i => {
    const b = boxes[i], front = order.filter(j => depths[j] < depths[i] && overlaps(boxes[j], b));
    let tot = 0, vis = 0, ht = 0, hv = 0;
    for (let gy = 0; gy < 14; gy++) for (let gx = 0; gx < 8; gx++) {
      const x = b.x + (gx + 0.5) / 8 * b.w, y = b.y + (gy + 0.5) / 14 * b.h;
      if (!inSil(b, x, y)) continue;
      const hid = front.some(j => inSil(boxes[j], x, y)), head = (gy + 0.5) / 14 < 0.14;
      tot++; if (!hid) vis++;
      if (head) { ht++; if (!hid) hv++; }
    }
    return { vis: tot ? vis / tot : 1, head: ht ? hv / ht : 1 };
  });
}
const overlaps = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
export function iou(a, b) {
  const iw = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)), ih = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  const i = iw * ih; return i / (a.w * a.h + b.w * b.h - i);
}

// Simulated detector (calibrated with --calibrate against the real YOLOX outputs on the crowd-ladder set).
export const SIM = { pBase: 0.95, visLo: 0.1, visHi: 0.6, crowdK: 0.02, kMax: 30, nbR: 3, smallH: 0.085, smallP: 0.9, s0: 0.85,
  sVis: 0.4, sCrowd: 0.008, sNoise: 0.06, nms: 0.4, jitter: 0.03 };

/** neighbours: people whose foot point is within SIM.nbR box heights (crowding confuses the detector even without occlusion) */
function neighbours(boxes) {
  return boxes.map((b, i) => {
    let k = 0; const fx = b.x + b.w / 2, fy = b.y + b.h;
    for (let j = 0; j < boxes.length; j++) if (j !== i) {
      const o = boxes[j]; if (Math.hypot((o.x + o.w / 2 - fx) * ASPECT, o.y + o.h - fy) < SIM.nbR * b.h) k++;
    }
    return k;
  });
}

/** one frame of detector output for a scene @returns {{x:number,y:number,w:number,h:number,score:number}[]} */
export function detectFrame(cam, people, r) {
  const boxes = people.map(p => boxOf(cam, p, 0.004 * gauss(r), 0.002 * gauss(r)));
  const vz = visibility(boxes, people.map(p => p.d)), nb = neighbours(boxes), out = [];
  boxes.forEach((b, i) => {
    const v = vz[i].vis, k = nb[i];
    let p = SIM.pBase * clamp((v - SIM.visLo) / (SIM.visHi - SIM.visLo), 0, 1) * Math.exp(-SIM.crowdK * Math.min(k, SIM.kMax));
    if (b.h < SIM.smallH) p *= SIM.smallP;
    if (r() >= p) return;
    const score = clamp(SIM.s0 - SIM.sVis * (1 - v) - SIM.sCrowd * Math.min(k, 20) + SIM.sNoise * gauss(r), 0.05, 0.97);
    if (score < MIN_SCORE) return;
    const j = () => SIM.jitter * b.h * gauss(r);
    out.push({ x: b.x + j() / ASPECT, y: b.y + j(), w: b.w * (1 + 0.05 * gauss(r)), h: b.h * (1 + 0.04 * gauss(r)), score });
  });
  out.sort((a, b) => b.score - a.score);
  const kept = [];
  for (const d of out) if (!kept.some(k => iou(k, d) >= SIM.nms)) kept.push(d);
  return kept.slice(0, CAP).map(d => {
    const x = clamp(d.x, 0, 1), y = clamp(d.y, 0, 1);
    return { x, y, w: clamp(d.w, 0.001, 1 - x), h: clamp(d.h, 0.001, 1 - y), score: d.score };
  });
}

/** the scene plan: fixed before generation (set, camera, people, spacing) */
export function plan() {
  const out = [];
  const add = (set, i, cam, n, spacing) => out.push({ id: `${set}-${String(i).padStart(2, "0")}`, set, cam, n, spacing,
    minVis: set === "sparse" || set === "medium" ? MIN_VIS_APART : 0, seed: 9301 * (SETS.indexOf(set) + 1) + 101 * i });
  [1, 2, 3, 4, 5, 6, 3, 5].forEach((n, i) => add("sparse", i, i % 2 ? "far" : "near", n, 1.2));
  [6, 12, 8, 16, 7, 20, 9, 24].forEach((n, i) => add("medium", i, i % 2 ? "far" : "near", n, i % 2 ? 0.9 : 1.4));
  [45, 55, 70, 90, 120, 160, 240, 320].forEach((n, i) => add("dense", i, "far", n, 0.4));
  [50, 60, 75, 90, 105, 120, 140, 160].forEach((n, i) => add("crowded", i, "near", n, 0.4));
  return out;
}

const r3 = v => Math.round(v * 1000);
/** generate every scene @returns {{frames: object, manifest: object}} */
export function generate() {
  const scenes = [], rows = [];
  for (const s of plan()) {
    const r = rng(s.seed), people = place(s.cam, s.n, s.spacing, r, s.minVis);
    const base = people.map(p => boxOf(s.cam, p)), vz = visibility(base, people.map(p => p.d));
    const frames = [];
    for (let f = 0; f < FRAMES; f++) {
      const moved = people.map(p => ({ ...p, X: p.X + 0.05 * gauss(r), d: clamp(p.d + 0.05 * gauss(r), CAMS[s.cam].dMin, CAMS[s.cam].dMax) }));
      frames.push(detectFrame(s.cam, moved, r).map(d => [r3(d.x), r3(d.y), r3(d.w), r3(d.h), Math.round(d.score * 100)]));
    }
    const counts = frames.map(f => f.length), mean = counts.reduce((a, b) => a + b, 0) / FRAMES;
    const dense = s.set === "dense" || s.set === "crowded", under = 1 - mean / s.n;
    const heads = vz.filter(v => v.head >= 0.5).length;
    // density loss: the count against what the same detector finds when nobody is near anyone (each person alone: no
    // occlusion, no neighbours). The near camera's drawn-figure miss rate (crowd-ladder: ~20 % of isolated near figures
    // missed) is a detector limit at any density, not a crowd effect, so the label looks at the loss on top of it.
    const iso = base.reduce((a, b) => a + SIM.pBase * (b.h < SIM.smallH ? SIM.smallP : 1), 0);
    const miss = iso - mean, tol = Math.max(1, 0.15 * iso); // reliable: loses at most 15 % (at least 1 person of slack)
    const okLabel = dense ? miss > tol : miss <= tol && Math.max(...counts) < 30;
    if (!okLabel) throw new Error(`${s.id}: label dense=${dense} disagrees with the simulated undercount ${(under * 100).toFixed(1)} % (counts ${counts})`);
    scenes.push({ id: s.id, set: s.set, frames });
    rows.push({ id: s.id, set: s.set, dense, cam: s.cam, seed: s.seed, people: s.n, perM2: Math.round(s.n / floorArea(s.cam) * 1000) / 1000,
      headsVisible50: heads, spacingM: s.spacing, minVisible: s.minVis, boxesPerFrame: counts, meanBoxes: Math.round(mean * 100) / 100,
      undercount: Math.round(under * 1000) / 1000, isolatedExpected: Math.round(iso * 100) / 100,
      densityLoss: Math.round((1 - mean / iso) * 1000) / 1000 });
  }
  const about = "Crowd F6/A4 dense-scene warning set. SYNTHETIC simulated person-detector output (no images, no real people), " +
    "generated by tools/crowd-dense-gen.mjs v" + GEN_VERSION + " with fixed seeds. Boxes: [x, y, w, h] in 1/1000 of the frame (top-left " +
    "origin), score in 1/100; at most " + CAP + " boxes per frame, scores >= " + MIN_SCORE + "; frames play at " + HZ + " Hz and repeat.";
  return {
    frames: { v: 1, about, source: "synthetic", hz: HZ, cap: CAP, minScore: MIN_SCORE, scenes },
    manifest: { v: 1, about, source: "synthetic", generator: "tools/crowd-dense-gen.mjs", genVersion: GEN_VERSION, sim: SIM, cams: CAMS,
      label: "dense = true: the detector cannot count this scene reliably (set dense / crowded; the simulated count loses more than " +
        "max(1 person, 15 %) against the same people standing alone = densityLoss); dense = false: sparse / medium, loses at most that " +
        "and < 30 boxes in every frame", scenes: rows }
  };
}

// ---------- calibration against the real detector on the crowd-ladder levels ----------
// Real YOLOX-Nano 416 (page pipeline) on the locked crowd-ladder images, from ladder-tables.md / ladder-results.json:
// recall (IoU 0.5), mean score and share of boxes overlapping another (intersection >= 30 % of the smaller box).
export const LADDER = {
  near: { 5: [0.72, 0.79, 0.28], 10: [0.74, 0.78, 0.25], 20: [0.61, 0.73, 0.47], 40: [0.38, 0.68, 0.57], 80: [0.15, 0.61, 0.54], 160: [0.05, 0.57, 0.5] },
  far: { 5: [0.96, 0.79, 0], 10: [0.9, 0.79, 0], 20: [0.86, 0.76, 0], 40: [0.72, 0.71, 0.08], 80: [0.44, 0.68, 0.04], 160: [0.21, 0.66, 0.08], 320: [0.07, 0.64, 0.11] }
};
export function overlapShare(boxes) {
  if (!boxes.length) return 0;
  let n = 0;
  for (let i = 0; i < boxes.length; i++) {
    const a = boxes[i];
    if (boxes.some((b, j) => {
      if (j === i) return false;
      const iw = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)), ih = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
      return iw * ih >= 0.3 * Math.min(a.w * a.h, b.w * b.h);
    })) n++;
  }
  return n / boxes.length;
}
export function calibrate() {
  const lines = ["cam   n    recall sim/real   mean score sim/real   overlap sim/real   boxes sim"];
  for (const cam of /** @type {(keyof CAMS)[]} */ (["near", "far"])) for (const [n, real] of Object.entries(LADDER[cam])) {
    let rec = 0, sc = 0, scN = 0, ov = 0, bx = 0;
    for (let s = 0; s < 10; s++) {
      const r = rng(77 + s * 13 + Number(n)), people = place(cam, Number(n), 0.4, r), d = detectFrame(cam, people, r);
      rec += Math.min(d.length, Number(n)) / Number(n); bx += d.length; ov += overlapShare(d);
      for (const b of d) { sc += b.score; scN++; }
    }
    lines.push(`${cam.padEnd(5)} ${n.padEnd(4)} ${(rec / 10).toFixed(2)} / ${real[0].toFixed(2)}        ${(sc / Math.max(1, scN)).toFixed(2)} / ${real[1].toFixed(2)}            ${(ov / 10).toFixed(2)} / ${real[2].toFixed(2)}        ${(bx / 10).toFixed(1)}`);
  }
  return lines.join("\n");
}

const stable = o => JSON.stringify(o, null, 0).replace(/\],\[/g, "],\n[") + "\n";
if (import.meta.url === `file://${process.argv[1]}`) {
  const a = process.argv.slice(2);
  if (a[0] === "--calibrate") console.log(calibrate());
  else if (a[0] === "--out" && a[1]) {
    const { frames, manifest } = generate();
    mkdirSync(a[1], { recursive: true });
    writeFileSync(join(a[1], "frames.json"), stable(frames));
    writeFileSync(join(a[1], "manifest.json"), JSON.stringify(manifest, null, 1) + "\n");
    const by = s => manifest.scenes.filter(x => x.set === s);
    for (const s of SETS) console.log(s.padEnd(8), by(s).map(x => `${x.people}->${x.meanBoxes}`).join("  "));
    console.log("wrote", join(a[1], "frames.json"), join(a[1], "manifest.json"));
  } else { console.error("usage: node tools/crowd-dense-gen.mjs --out <dir> | --calibrate"); process.exit(2); }
}
