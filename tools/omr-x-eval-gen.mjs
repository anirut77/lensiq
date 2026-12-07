#!/usr/bin/env node
// tools/omr-x-eval-gen.mjs — builds the locked X-sheet set (owner inbox entry 89, 2026-12-07): SYNTHETIC photos of the
// plain-paper answer sheet (lensiq-omr.js layout({kind: "box"}): 4 corner markers, orientation bar, format code, exam code,
// square choice boxes, student-number boxes), marked by a simulated hand and "photographed". No real student data, no
// names, no photos of people: every answer, student number and stroke comes from a seeded random generator.
//
//   node tools/omr-x-eval-gen.mjs --out ~/LENSIQ-field/evals/omr-x [--per 3]
//     writes <out>/<geometry>-<light>/<geometry>-<light>-NN.png (8-bit RGB PNG) + <out>/manifest.json (truth per row)
//     then lock BEFORE measuring:  node tools/eval-guard.mjs lock omr-x manifest.json <every png> ...  (tools/omr-x-eval.mjs)
//
// Row categories (truth for both teacher settings: cancel = "blackout" (default) and "none"):
//   clear in both settings      x (black pen), tick, circle (drawn around the box), xblue / tickblue (blue ballpoint),
//                               xpencil (dark 2B pencil, grainy), empty
//   fill      one box blacked out / scribbled over: "none" -> that box is the answer (clear); "blackout" -> a cancelled box
//             and no other mark: ambiguous (filled as an answer, or cancelled with no new answer) -> must be flagged
//   cancelx   one box blacked out + an X in another: "blackout" -> the X (clear); "none" -> two answers, must be flagged
//   two       X in two boxes: must be flagged (both settings)
//   light     an X or a tick in hard / lightly pressed pencil (15-30 % darker than the paper, grainy): must be flagged
// Geometry: scan (flatbed, white surround, < 1 degree), phone (straight-ish, 3-7 degrees, mild keystone), tilt (phone held
//   at 25-45 degrees: top edge 60-80 % of the bottom, foreshortening, blur, 900 x 1600 frame), side (phone held sideways:
//   sheet turned 85-95 or 265-275 degrees in a 1600 x 1200 frame).
// Light: even (bright), dim (35-55 % brightness, more noise), uneven (strong gradient + a soft-edged hand / phone shadow
//   at 35-60 % over 20-50 % of the sheet).
// Formats cycle: 100 x 5 (ก-จ), 60 x 4 (A-D), 40 x 5 (1-5), 20 x 4 (ก-ง); 5 student-number digits; exam code 1..4095.
// Deterministic: seed = base + combo * 100 + sheet index (mulberry32); the locked set uses base 7000.
import { createRequire } from "node:module";
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";

const require = createRequire(import.meta.url);
const O = require("../lensiq-omr.js");

export const GEOMETRIES = ["scan", "phone", "tilt", "side"];
export const LIGHTS = ["even", "dim", "uneven"];
export const FORMATS = [{ n: 100, choices: 5, labels: "th" }, { n: 60, choices: 4, labels: "en" }, { n: 40, choices: 5, labels: "num" }, { n: 20, choices: 4, labels: "th" }];
export const CATS = { x: 18, tick: 12, circle: 12, xblue: 8, tickblue: 4, xpencil: 8, empty: 10, fill: 7, cancelx: 7, two: 6, light: 8 };
const KS = 6; // px per mm of the paper raster

export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// ------------------------------------------------------------------ PNG (8-bit RGB, filter 0)
const crcTable = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(buf) { let c = 0xffffffff; for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]), crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
export function encodePngRgb(rgb, w, h) {
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; Buffer.from(rgb.buffer, rgb.byteOffset + y * w * 3, w * 3).copy(raw, y * (w * 3 + 1) + 1); }
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw, { level: 6 })), chunk("IEND", Buffer.alloc(0))]);
}

// ------------------------------------------------------------------ paper raster (reflectance 0..1 per channel)
class Paper {
  constructor(rng) {
    this.W = Math.round(O.A4W * KS); this.H = Math.round(O.A4H * KS);
    this.c = [new Float32Array(this.W * this.H), new Float32Array(this.W * this.H), new Float32Array(this.W * this.H)];
    const tint = [0.965 + rng() * 0.02, 0.96 + rng() * 0.02, 0.945 + rng() * 0.025];
    for (let k = 0; k < 3; k++) this.c[k].fill(tint[k]);
  }
  /** multiply ink (rgb reflectance 0..1) with coverage a at pixel */
  dab(i, ink, a) { for (let k = 0; k < 3; k++) this.c[k][i] *= 1 - a * (1 - ink[k]); }
  rect(x, y, w, h, ink) {
    for (let yy = Math.round(y * KS); yy < Math.round((y + h) * KS); yy++) for (let xx = Math.round(x * KS); xx < Math.round((x + w) * KS); xx++)
      if (xx >= 0 && yy >= 0 && xx < this.W && yy < this.H) this.dab(yy * this.W + xx, ink, 1);
  }
  /** anti-aliased stroke segment, width wd mm; grain: share of pixels randomly lightened (pencil) */
  seg(x0, y0, x1, y1, wd, ink, op, rng, grain) {
    const r = wd / 2, minX = Math.floor((Math.min(x0, x1) - r - 0.3) * KS), maxX = Math.ceil((Math.max(x0, x1) + r + 0.3) * KS);
    const minY = Math.floor((Math.min(y0, y1) - r - 0.3) * KS), maxY = Math.ceil((Math.max(y0, y1) + r + 0.3) * KS);
    const dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy || 1e-9;
    for (let yy = Math.max(0, minY); yy <= Math.min(this.H - 1, maxY); yy++) for (let xx = Math.max(0, minX); xx <= Math.min(this.W - 1, maxX); xx++) {
      const px = (xx + 0.5) / KS, py = (yy + 0.5) / KS, t = clamp(((px - x0) * dx + (py - y0) * dy) / L2, 0, 1);
      const d = Math.hypot(px - (x0 + t * dx), py - (y0 + t * dy));
      let a = clamp((r - d) * KS + 0.5, 0, 1) * op;
      if (a <= 0) continue;
      if (grain) a *= 1 - grain * rng();
      this.dab(yy * this.W + xx, ink, a);
    }
  }
  /** hand-drawn polyline through points, with wobble */
  path(pts, wd, ink, op, rng, grain) {
    for (let i = 1; i < pts.length; i++) this.seg(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], wd, ink, op, rng, grain);
  }
}
function wobbly(x0, y0, x1, y1, rng, amp) {
  const n = 7, out = [], nx = -(y1 - y0), ny = x1 - x0, l = Math.hypot(nx, ny) || 1, ph = rng() * 6.28, bend = (rng() - 0.5) * amp * 2;
  for (let i = 0; i <= n; i++) {
    const t = i / n, off = bend * Math.sin(Math.PI * t) + amp * 0.35 * Math.sin(ph + t * 9);
    out.push([x0 + (x1 - x0) * t + nx / l * off, y0 + (y1 - y0) * t + ny / l * off]);
  }
  return out;
}

// ------------------------------------------------------------------ printed sheet
function glyph(P, x, y, w, h, rng, ink) { // a short run of pseudo-letters (text stand-in): 2-4 strokes per letter
  const n = Math.max(1, Math.round(w / (h * 0.62)));
  for (let i = 0; i < n; i++) {
    const gx = x + i * w / n, gw = w / n * 0.75;
    for (let k = 0, m = 2 + Math.floor(rng() * 3); k < m; k++)
      P.seg(gx + rng() * gw, y - rng() * h, gx + rng() * gw, y - rng() * h, h * 0.11, ink, 1, rng, 0);
  }
}
const BLACK = [0.08, 0.08, 0.09], GRAY = [0.32, 0.32, 0.33];
function drawPrinted(P, L, rng) {
  for (const m of L.markers) P.rect(m.x - m.s / 2, m.y - m.s / 2, m.s, m.s, BLACK);
  P.rect(L.bar.x, L.bar.y, L.bar.w, L.bar.h, BLACK);
  for (const c of L.code.concat(L.code2)) if (c.on) P.rect(c.x - c.s / 2, c.y - c.s / 2, c.s, c.s, BLACK); else P.rect(c.x - 0.4, c.y - 0.4, 0.8, 0.8, [0.73, 0.73, 0.73]);
  const box = (b, wd) => { const s = b.s; for (const [a, c, d, e] of [[-s, -s, s, -s], [s, -s, s, s], [s, s, -s, s], [-s, s, -s, -s]]) P.seg(b.x + a, b.y + c, b.x + d, b.y + e, wd, [0.13, 0.13, 0.13], 1, rng, 0); };
  glyph(P, 22, 27, 70, 4, rng, BLACK); glyph(P, 22, 32.6, 30, 2.4, rng, BLACK);
  const lineEnd = L.idDigits ? L.id[0][0].x - 7 : 188;
  for (const y of [40, 48, 56]) { glyph(P, 22, y, 13, 2.8, rng, BLACK); P.seg(36, y + 0.8, lineEnd, y + 0.8, 0.25, GRAY, 1, rng, 0); }
  glyph(P, 22, 64, 95, 2.4, rng, BLACK);
  // legend: X, tick, circle, blacked-out box
  for (const [x, kind] of [[24, "x"], [46, "tick"], [68, "circle"], [90, "cancel"]]) {
    const y = 71; box({ x, y, s: 2 }, 0.3);
    if (kind === "x") { P.seg(x - 1.6, y - 1.6, x + 1.6, y + 1.6, 0.5, BLACK, 1, rng, 0); P.seg(x + 1.6, y - 1.6, x - 1.6, y + 1.6, 0.5, BLACK, 1, rng, 0); }
    if (kind === "tick") { P.seg(x - 1.6, y, x - 0.4, y + 1.5, 0.5, BLACK, 1, rng, 0); P.seg(x - 0.4, y + 1.5, x + 2, y - 1.9, 0.5, BLACK, 1, rng, 0); }
    if (kind === "circle") { const pts = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.2832; pts.push([x + 3.3 * Math.cos(a), y + 3.1 * Math.sin(a)]); } P.path(pts, 0.45, BLACK, 1, rng, 0); }
    if (kind === "cancel") P.rect(x - 2, y - 2, 4, 4, BLACK);
    glyph(P, x + 4.4, y + 1.1, 10, 2.2, rng, BLACK);
  }
  if (L.idDigits) {
    glyph(P, L.id[0][0].x - 3.2, 24.6, 20, 2.2, rng, BLACK);
    for (const col of L.id) { const x = col[0].x - 2.8; for (const [a, b, c, d] of [[0, 0, 5.6, 0], [5.6, 0, 5.6, 6.4], [5.6, 6.4, 0, 6.4], [0, 6.4, 0, 0]]) P.seg(x + a, 26.2 + b, x + c, 26.2 + d, 0.25, GRAY, 1, rng, 0); }
    for (let v = 0; v < 10; v++) glyph(P, L.id[0][v].x - 5.9, L.id[0][v].y + 1, 1.5, 1.9, rng, [0.2, 0.2, 0.2]);
    for (const col of L.id) for (const b of col) box(b, 0.25);
  }
  const done = new Set();
  L.q.forEach((row, i) => {
    const col = L.qcol[i];
    if (!done.has(col.col)) { done.add(col.col); for (const b of row) glyph(P, b.x - 1, b.y - 4.6, 2, 2.2, rng, BLACK); }
    const w = String(i + 1).length * 1.7;
    glyph(P, row[0].x - row[0].s - 4.2 - w, row[0].y + 1.1, w, 2.2, rng, BLACK);
    for (const b of row) box(b, 0.3);
  });
  glyph(P, 22, 277.4, 80, 1.9, rng, [0.33, 0.33, 0.33]);
}

// ------------------------------------------------------------------ hand marks
const PEN = { black: () => [0.1, 0.1, 0.12], blue: rng => [0.14 + rng() * 0.08, 0.24 + rng() * 0.1, 0.62 + rng() * 0.12] };
function pencilInk(d) { return [1 - d, 1 - d, 1 - d * 0.97]; }
function markX(P, b, rng, ink, wd, op, grain) {
  const s = b.s, a = s * (0.6 + rng() * 0.45), ox = (rng() - 0.5) * 0.8, oy = (rng() - 0.5) * 0.8, j = () => (rng() - 0.5) * 0.7;
  P.path(wobbly(b.x + ox - a + j(), b.y + oy - a + j(), b.x + ox + a + j(), b.y + oy + a + j(), rng, 0.25), wd, ink, op, rng, grain);
  P.path(wobbly(b.x + ox + a + j(), b.y + oy - a + j(), b.x + ox - a + j(), b.y + oy + a + j(), rng, 0.25), wd, ink, op, rng, grain);
}
function markTick(P, b, rng, ink, wd, op, grain) {
  const s = b.s, k = 0.8 + rng() * 0.45, ox = (rng() - 0.5) * 0.6, oy = (rng() - 0.5) * 0.6;
  const p0 = [b.x + ox - 0.85 * s * k, b.y + oy - 0.05 * s * k], p1 = [b.x + ox - 0.2 * s * k, b.y + oy + 0.7 * s * k], p2 = [b.x + ox + 1.0 * s * k, b.y + oy - 1.0 * s * k];
  P.path(wobbly(p0[0], p0[1], p1[0], p1[1], rng, 0.12), wd, ink, op, rng, grain);
  P.path(wobbly(p1[0], p1[1], p2[0], p2[1], rng, 0.25), wd, ink, op, rng, grain);
}
function markCircle(P, b, rng, ink, wd, op, grain, ringMax) {
  const rx = b.s + 1.0 + rng() * (ringMax - b.s - 1.15), ry = b.s + 1.0 + rng() * (ringMax - b.s - 1.15);
  const ox = (rng() - 0.5) * 0.3, oy = (rng() - 0.5) * 0.3, a0 = rng() * 6.283, sweep = 6.283 * (0.93 + rng() * 0.17), rot = rng() * 3.14, pts = [];
  for (let i = 0; i <= 48; i++) {
    const t = a0 + sweep * i / 48, r = 1 + 0.04 * Math.sin(t * 3 + a0), u = rx * r * Math.cos(t), v = ry * r * Math.sin(t);
    pts.push([b.x + ox + u * Math.cos(rot) - v * Math.sin(rot), b.y + oy + u * Math.sin(rot) + v * Math.cos(rot)]);
  }
  P.path(pts, wd, ink, op, rng, grain);
}
function markFill(P, b, rng) { // blacked out: dense scribble or solid fill, pen or soft pencil
  const s = b.s + 0.15, pen = rng() < 0.6, ink = pen ? (rng() < 0.7 ? PEN.black() : PEN.blue(rng)) : pencilInk(0.7 + rng() * 0.15);
  if (rng() < 0.35) { P.rect(b.x - s, b.y - s, 2 * s, 2 * s, ink); return; }
  const ang = rng() * 3.14, step = 0.35 + rng() * 0.2, wd = 0.55 + rng() * 0.3, c = Math.cos(ang), sn = Math.sin(ang);
  for (let t = -s * 1.45; t <= s * 1.45; t += step) {
    const p = [], q = [];
    for (const e of [-1.6 * s, 1.6 * s]) p.push([b.x + c * e - sn * t, b.y + sn * e + c * t]);
    // clip to the box (+ a little spill)
    const clipPt = ([x, y]) => [clamp(x, b.x - s - 0.2, b.x + s + 0.2), clamp(y, b.y - s - 0.2, b.y + s + 0.2)];
    q.push(clipPt(p[0]), clipPt(p[1]));
    P.seg(q[0][0], q[0][1], q[1][0], q[1][1], wd, ink, 0.97, rng, pen ? 0 : 0.25);
  }
}
/** one clear answer mark of the given category in box b */
function clearMark(P, b, cat, rng, ringMax) {
  const wd = 0.35 + rng() * 0.25;
  if (cat === "x") markX(P, b, rng, PEN.black(), wd, 1, 0);
  else if (cat === "tick") markTick(P, b, rng, PEN.black(), wd, 1, 0);
  else if (cat === "circle") markCircle(P, b, rng, rng() < 0.7 ? PEN.black() : PEN.blue(rng), wd, 1, 0, ringMax);
  else if (cat === "xblue") markX(P, b, rng, PEN.blue(rng), wd, 0.9, 0);
  else if (cat === "tickblue") markTick(P, b, rng, PEN.blue(rng), wd, 0.9, 0);
  else if (cat === "xpencil") markX(P, b, rng, pencilInk(0.6 + rng() * 0.15), 0.4 + rng() * 0.2, 1, 0.3);
}
function pick(rng) {
  const tot = Object.values(CATS).reduce((a, b) => a + b, 0);
  let r = rng() * tot;
  for (const [k, v] of Object.entries(CATS)) { r -= v; if (r < 0) return k; }
  return "x";
}
const CLEAR = ["x", "tick", "circle", "xblue", "tickblue", "xpencil"];
/** marks the sheet; returns per row {cat, boxes, truth: {blackout: {m:[...], amb}, none: {m:[...], amb}}} and the student number */
function fillSheet(P, L, rng) {
  const rows = [];
  L.q.forEach((row) => {
    const cat = pick(rng), C = row.length, a = Math.floor(rng() * C);
    let b = Math.floor(rng() * (C - 1)); if (b >= a) b++;
    let t;
    if (cat === "empty") t = { blackout: { m: [], amb: false }, none: { m: [], amb: false } };
    else if (CLEAR.includes(cat)) { clearMark(P, row[a], cat, rng, L.ring.q); t = { blackout: { m: [a], amb: false }, none: { m: [a], amb: false } }; }
    else if (cat === "fill") { markFill(P, row[a], rng); t = { blackout: { m: [], amb: true }, none: { m: [a], amb: false } }; }
    else if (cat === "cancelx") {
      markFill(P, row[a], rng); clearMark(P, row[b], rng() < 0.7 ? "x" : "xblue", rng, L.ring.q);
      t = { blackout: { m: [b], amb: false }, none: { m: [a, b].sort((x, y) => x - y), amb: true } };
    } else if (cat === "two") {
      clearMark(P, row[a], "x", rng, L.ring.q); clearMark(P, row[b], rng() < 0.5 ? "x" : "tick", rng, L.ring.q);
      const m = [a, b].sort((x, y) => x - y); t = { blackout: { m, amb: true }, none: { m, amb: true } };
    } else { // light pencil
      const d = 0.15 + rng() * 0.15, wd = 0.3 + rng() * 0.12;
      if (rng() < 0.6) markX(P, row[a], rng, pencilInk(d), wd, 1, 0.45); else markTick(P, row[a], rng, pencilInk(d), wd, 1, 0.45);
      t = { blackout: { m: [a], amb: true }, none: { m: [a], amb: true } };
    }
    rows.push({ cat, a, b: cat === "cancelx" || cat === "two" ? b : null, truth: t });
  });
  let sid = "";
  L.id.forEach(col => {
    const v = Math.floor(rng() * 10); sid += v;
    const r = rng(); clearMark(P, col[v], r < 0.6 ? "x" : r < 0.8 ? "tick" : "xblue", rng, L.ring.id);
  });
  return { rows, sid };
}

// ------------------------------------------------------------------ "photograph"
function photograph(P, geom, light, rng) {
  const scan = geom === "scan", tilt = geom === "tilt", side = geom === "side";
  const w = tilt ? 900 : side ? 1600 : scan ? 1240 : 1200, h = tilt ? 1600 : side ? 1200 : scan ? 1754 : 1600;
  const cx = w / 2 + (rng() - 0.5) * w * 0.04, cy = h / 2 + (rng() - 0.5) * h * 0.03;
  let sheetH = scan ? 1740 : tilt ? 1050 + rng() * 180 : side ? 1080 + rng() * 80 : 1380 + rng() * 120;
  let rot = scan ? (rng() - 0.5) * 1.6 : tilt ? (rng() - 0.5) * 16 : side ? (rng() < 0.5 ? 90 : 270) + (rng() - 0.5) * 10 : (rng() < 0.5 ? -1 : 1) * (3 + rng() * 4);
  const sw = sheetH * 210 / 297;
  const base = [[-sw / 2, -sheetH / 2], [sw / 2, -sheetH / 2], [sw / 2, sheetH / 2], [-sw / 2, sheetH / 2]];
  if (tilt) {
    const top = 0.6 + rng() * 0.2, fore = 0.74 + rng() * 0.14, lean = (rng() - 0.5) * 0.12 * sw;
    for (const p of base) p[1] *= fore;
    base[0][0] = base[0][0] * top + lean; base[1][0] = base[1][0] * top + lean;
  } else if (!scan) {
    const top = 0.9 + rng() * 0.08;
    base[0][0] *= top; base[1][0] *= top;
    for (const p of base) { p[0] += (rng() - 0.5) * sw * 0.03; p[1] += (rng() - 0.5) * sheetH * 0.02; }
  }
  const ra = rot * Math.PI / 180;
  let corners = null;
  for (let sc = 1; sc > 0.4; sc *= 0.97) {
    corners = base.map(([x, y]) => [cx + sc * (x * Math.cos(ra) - y * Math.sin(ra)), cy + sc * (x * Math.sin(ra) + y * Math.cos(ra))]);
    if (corners.every(([x, y]) => x > w * 0.015 && x < w * 0.985 && y > h * 0.015 && y < h * 0.985)) break;
  }
  const inv = O.homography(corners, [[0, 0], [O.A4W, 0], [O.A4W, O.A4H], [0, O.A4H]]);
  // light: level, gradient, shadow; colour cast of the light
  const level = light === "dim" ? 0.35 + rng() * 0.2 : scan ? 1 : 0.88 + rng() * 0.1;
  const gx = (rng() - 0.5) * (light === "uneven" ? 0.7 : scan ? 0 : 0.25), gy = (rng() - 0.5) * (light === "uneven" ? 0.7 : scan ? 0 : 0.25);
  const cast = scan ? [1, 1, 1] : [1 + (rng() - 0.5) * 0.08, 1, 1 + (rng() - 0.5) * 0.1];
  let shadow = null;
  if (light === "uneven") {
    const ang = rng() * 6.283, nx = Math.cos(ang), ny = Math.sin(ang), share = 0.2 + rng() * 0.3;
    const reach = (Math.abs(nx) * sw + Math.abs(ny) * sheetH) / 2;
    shadow = { nx, ny, off: reach * (1 - 2 * share), dark: 0.35 + rng() * 0.25, soft: 12 + rng() * 40 };
  }
  const noise = scan ? 4 : light === "dim" ? 14 : 8, table = scan ? [0.97, 0.97, 0.97] : [0.25 + rng() * 0.2, 0.2 + rng() * 0.15, 0.15 + rng() * 0.12];
  const out = [new Float32Array(w * h), new Float32Array(w * h), new Float32Array(w * h)];
  const sub = [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]];
  const samp = (ch, u, v) => {
    const X = u * KS - 0.5, Y = v * KS - 0.5, x0 = Math.floor(X), y0 = Math.floor(Y), fx = X - x0, fy = Y - y0, C = P.c[ch];
    const at = (x, y) => C[clamp(y, 0, P.H - 1) * P.W + clamp(x, 0, P.W - 1)];
    return (at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy) + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy;
  };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const acc = [0, 0, 0];
    for (const [ox, oy] of sub) {
      const [u, v] = O.apply(inv, x + ox, y + oy);
      if (u >= 0 && v >= 0 && u < O.A4W && v < O.A4H) for (let k = 0; k < 3; k++) acc[k] += samp(k, u, v);
      else for (let k = 0; k < 3; k++) acc[k] += table[k] * (0.9 + 0.2 * Math.sin(x * 0.03 + k) * Math.sin(y * 0.021));
    }
    let f = 238 * level * (1 + gx * (x / w - 0.5) * 2 + gy * (y / h - 0.5) * 2);
    if (shadow) { const d = (x - cx) * shadow.nx + (y - cy) * shadow.ny - shadow.off; f *= 1 - (1 - shadow.dark) * clamp(0.5 + d / shadow.soft, 0, 1); }
    for (let k = 0; k < 3; k++) out[k][y * w + x] = acc[k] / 4 * f * cast[k] + 6;
  }
  const passes = scan ? 0 : tilt ? 2 : 1;
  for (let p = 0; p < passes; p++) for (let k = 0; k < 3; k++) {
    const src = out[k], o = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let s = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < w && yy < h) { s += src[yy * w + xx]; n++; } }
      o[y * w + x] = s / n;
    }
    out[k] = o;
  }
  const nr = mulberry32(Math.floor(rng() * 1e9)), rgb = new Uint8Array(w * h * 3);
  for (let i = 0; i < w * h; i++) { const n = (nr() - 0.5) * noise; for (let k = 0; k < 3; k++) rgb[i * 3 + k] = clamp(Math.round(out[k][i] + n + (nr() - 0.5) * noise * 0.5), 0, 255); }
  return { rgb, w, h, corners: corners.map(p => p.map(v => +v.toFixed(1))), meta: { rot: +rot.toFixed(2), level: +level.toFixed(2), shadow: !!shadow, noise } };
}

/** one sheet: combo index (geometry x light), sheet index, seed base (locked set: 7000) */
export function makeSheet(geom, light, i, base) {
  const gi = GEOMETRIES.indexOf(geom), li = LIGHTS.indexOf(light), combo = gi * LIGHTS.length + li;
  const rng = mulberry32((base == null ? 7000 : base) + combo * 100 + i + 1);
  const fmt = FORMATS[(combo + i) % FORMATS.length], examCode = 1 + Math.floor(rng() * 4095);
  const L = O.layout({ kind: "box", n: fmt.n, choices: fmt.choices, idDigits: 5, labels: fmt.labels, examCode });
  const P = new Paper(rng);
  drawPrinted(P, L, rng);
  const f = fillSheet(P, L, rng);
  const ph = photograph(P, geom, light, rng);
  return { geom, light, fmt, examCode, L, rows: f.rows, sid: f.sid, ph };
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname)) {
  const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
  if (!arg("--out")) { console.error("usage: node tools/omr-x-eval-gen.mjs --out <folder> [--per 3] [--base 7000]"); process.exit(1); }
  const out = resolve(arg("--out").replace(/^~(?=\/)/, homedir()));
  const per = +(arg("--per") || 3), base = +(arg("--base") || 7000);
  const { assertFreeSpace } = await import("./disk-guard.mjs");
  assertFreeSpace({ minGB: 5, path: homedir(), label: "omr-x-eval-gen" });
  const manifest = { set: "omr-x", made: new Date().toISOString(), base,
    source: "synthetic (tools/omr-x-eval-gen.mjs, seeded; no real student data or names)", ks: KS, geometries: GEOMETRIES, lights: LIGHTS, cats: CATS, sheets: [] };
  for (const g of GEOMETRIES) for (const l of LIGHTS) {
    mkdirSync(join(out, `${g}-${l}`), { recursive: true });
    for (let i = 0; i < per; i++) {
      const s = makeSheet(g, l, i, base), file = `${g}-${l}/${g}-${l}-${String(i + 1).padStart(2, "0")}.png`;
      writeFileSync(join(out, file), encodePngRgb(s.ph.rgb, s.ph.w, s.ph.h));
      manifest.sheets.push({ file, geom: g, light: l, n: s.fmt.n, choices: s.fmt.choices, labels: s.fmt.labels, idDigits: 5, examCode: s.examCode,
        w: s.ph.w, h: s.ph.h, sid: s.sid, rows: s.rows, corners: s.ph.corners, photo: s.ph.meta });
      process.stdout.write(`\r${file}   `);
    }
  }
  writeFileSync(join(out, "manifest.json"), JSON.stringify(manifest) + "\n");
  console.log(`\nwrote ${manifest.sheets.length} sheets + manifest.json to ${out}`);
}
