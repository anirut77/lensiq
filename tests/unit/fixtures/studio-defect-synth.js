"use strict";
// tests/unit/fixtures/studio-defect-synth.js - SYNTHETIC person masks (no photos, no people) for the studio defect classes of
// owner entry 226 P2. Classes come from the labelled rounds in ACCURACY.md section 11 / 11b: scene kept beside the head (flag,
// chair back), a matte that lost the person's head, a matte that lost the torso. cases(n) is deterministic (seeded).
const W = 520, H = 560;
const fill = (f) => { const a = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) a[y * W + x] = f(x, y) ? 1 : 0; return a; };
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
/** one clean head-and-shoulders mask: head ellipse, neck, sloping shoulders that reach the bottom and both sides' reach */
function clean(r) {
  const fw = 96 + Math.floor(r() * 30), cx = 240 + Math.floor(r() * 40), cy = 150 + Math.floor(r() * 30), chinY = cy + fw * .72;
  const rx = fw * .55, ry = fw * .72, shoulder = 2.3 + r() * .5;
  const head = (x, y) => Math.hypot((x - cx) / rx, (y - cy) / ry) < 1;
  const neck = (x, y) => y > chinY - 8 && y < chinY + fw * .35 && Math.abs(x - cx) < fw * .33;
  const body = (x, y) => y >= chinY + fw * .3 && Math.abs(x - cx) < fw * .4 + (y - chinY - fw * .3) * shoulder;
  const person = (x, y) => head(x, y) || neck(x, y) || body(x, y);
  return { fw, cx, cy, chinY, rx, ry, person, face: { cx, chinX: cx, chinY, eyeY: cy - fw * .1, fw } };
}
const KINDS = ["clean", "flagAttached", "noFace", "noTorso"];
function make(kind, seed) {
  const r = rng(seed * 7919 + KINDS.indexOf(kind) * 104729 + 13), c = clean(r), { fw, cx, cy, chinY, person } = c;
  let f = person;
  if (kind === "flagAttached") { // a block 1.3-2.0 face widths beside the head, above the chin, joined to the head by a strip
    const side = r() < .5 ? -1 : 1, bx0 = cx + side * fw * 1.3, bx1 = cx + side * fw * 1.9, lo = Math.min(bx0, bx1), hi = Math.max(bx0, bx1), y0 = cy - fw * .6, y1 = chinY - fw * .15;
    f = (x, y) => person(x, y) || (x >= lo && x < hi && y >= y0 && y < y1) || (x >= Math.min(cx, lo) && x < Math.max(cx, hi) && y >= cy && y < cy + 10);
  } else if (kind === "noFace") f = (x, y) => person(x, y) && Math.hypot((x - cx) / (c.rx * 1.25), (y - cy) / (c.ry * 1.2)) >= 1;
  else if (kind === "noTorso") f = (x, y) => (person(x, y) && y < chinY + fw * .25) || Math.hypot((x - cx) / (c.rx * 1.3), (y - cy) / (c.ry * 1.3)) < 1;
  // ^ head (big hair) + neck, no shoulders; at least 5 % of the frame so that it is not "empty"
  return { kind, seed, W, H, face: c.face, keep: fill(f) };
}
const cases = (n = 40) => KINDS.flatMap(k => Array.from({ length: n }, (_, i) => make(k, i + 1)));
module.exports = { W, H, KINDS, make, cases, fill };
