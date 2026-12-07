/* lensiq-omr-box.js — LQOMRBOX: the X-sheet (square choice boxes) reader of lensiq-omr.js, split out of it unchanged so
 * lensiq-omr.js stays under its size cap (eslint.config.mjs NEW_FILE_CAPS). Plain JS, no AI, no model, no network.
 * LQOMRBOX({ apply, sample, solve }) -> { BOX, PPM_MIN, boxFeatures, boxKind, boxRow, readBoxes } — the three helpers are
 * lensiq-omr.js's own (homography point mapping, bilinear gray sample, linear solve); lensiq-omr.js calls this once and
 * re-exports BOX, PPM_MIN, boxFeatures, boxKind, boxRow on LQOMR, exactly as before.
 * Browser: window.LQOMRBOX (load this file BEFORE lensiq-omr.js) · Node: module.exports (lensiq-omr.js requires it).
 */
(function (root) {
  "use strict";
  function make(helpers) {
    const { apply, sample, solve } = helpers;
    // ---------------------------------------------------------------- X-sheet boxes
    // Per box, in sheet mm through the homography: the local paper white is the brightest of 6 points just outside each
    // side (so a shadow edge or a gradient across the box is followed), interpolated across the box, and never darker than
    // the brighter part of the box's own inside (a circle drawn round the box can darken the outside points); ink = relative
    // drop d = 1 - v / white (independent of how bright the light is), minus the paper level inside the box.
    // The printed box border (0.3 mm, black) is the yardstick for "dark": blur and low resolution weaken it exactly as they
    // weaken a pen stroke, so rel = peak / border tells a pen or 2B pencil (rel ~ 1) from a hard / lightly pressed pencil
    // (rel ~ 0.2-0.5) at any distance, angle or focus.
    // Interior grid 15 x 15, kept clear of the printed border by a margin that grows when the photo has few pixels per mm.
    // peak = mean of the 3 darkest samples, c = share darker than half the peak (stroke coverage, any pen colour),
    // cK = share darker than BOX.solid over the whole box, edges = how many of the 4 edge-middle patches are dark (an X or a
    // tick leaves them light; a blacked-out box does not). Ring outside the box (up to ringMax mm): 12 sectors; a circle
    // drawn round the box inks sectors on at least 3 of its 4 sides (a neighbour's circle reaches one side only).
    const BOX = { relInk: 1.05, relAmb: 0.95, lineMin: 0.03, lineK: 1.6, narrowMax: 99, shadeEdge: 0.1, fitKeep: 0.75, brightClamp: 0, grainMax: 0.048, absFaint: 0.09, mark: 0.04, solid: 0.3, cancel: 0.8, ringInk: 0.28, ringFaint: 0.13, ring: 8, ringAmb: 5, noisyGrain: 0.04, noisyRL: 0.175, noisyLine: 0.25 };
    const PPM_MIN = 3.2;
    function boxFeatures(gray, w, h, H, b, ringMax) {
      const s = b.s, at = (u, v) => { const [x, y] = apply(H, b.x + u, b.y + v); return sample(gray, w, h, x, y); };
      const p0 = apply(H, b.x - 1, b.y), p1 = apply(H, b.x + 1, b.y), p2 = apply(H, b.x, b.y - 1), p3 = apply(H, b.x, b.y + 1);
      const ppm = Math.min(Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), Math.hypot(p3[0] - p2[0], p3[1] - p2[1])) / 2;
      const side = (nx, ny) => {
        let m = 0;
        for (const d of [s + 0.45, s + 0.7]) for (const t of [-0.9, 0, 0.9]) m = Math.max(m, at(nx * d + ny * t, ny * d + nx * t));
        return m;
      };
      const wl = side(-1, 0), wr = side(1, 0), wt = side(0, -1), wb = side(0, 1);
      // inside: wide grid (blackout, edge patches) + narrow grid clear of the border (strokes)
      const N = 15, mIn = s - Math.min(1.2, Math.max(0.55, 0.4 + 2.2 / Math.max(0.5, ppm))), mK = s - 0.4;
      const vIn = new Float64Array(N * N), uv = [];
      for (let i = 0, k = 0; i < N; i++) for (let j = 0; j < N; j++, k++) {
        const u = -mIn + 2 * mIn * i / (N - 1), v = -mIn + 2 * mIn * j / (N - 1);
        vIn[k] = at(u, v); uv.push([u, v]);
      }
      const bright = Array.from(vIn).sort((x, y) => x - y)[Math.floor(N * N * 0.8)];
      // corner whites too (brightest of 3 points just outside each corner), then inverse-distance weighting of the 8
      const corner = (sx, sy) => Math.max(at(sx * (s + 0.55), sy * (s + 0.55)), at(sx * (s + 0.55), sy * (s - 0.3)), at(sx * (s - 0.3), sy * (s + 0.55)));
      const W8 = [[-s - 0.6, 0, wl], [s + 0.6, 0, wr], [0, -s - 0.6, wt], [0, s + 0.6, wb],
        [-s - 0.5, -s - 0.5, corner(-1, -1)], [s + 0.5, -s - 0.5, corner(1, -1)], [s + 0.5, s + 0.5, corner(1, 1)], [-s - 0.5, s + 0.5, corner(-1, 1)]];
      const sideMax = Math.max(wl, wr, wt, wb);
      const shade = 1 - Math.min(wl, wr, wt, wb) / Math.max(1, sideMax); // light falling off across the box (shadow edge)
      for (const p of W8) p[2] = Math.max(p[2], sideMax * 0.4); // a corner covered by ink must not drag the paper level down
      const white = (u, v) => {
        let sw = 0, sv = 0;
        for (const [x, y, val] of W8) { const k = 1 / ((u - x) ** 2 + (v - y) ** 2 + 0.25); sw += k; sv += k * val; }
        return Math.max(1, BOX.brightClamp ? Math.max(bright, sv / sw) : sv / sw);
      };
      const ds = Array.from(vIn, (v, k) => 1 - v / white(uv[k][0], uv[k][1]));
      const sorted = ds.slice().sort((x, y) => x - y), base = Math.max(-0.1, Math.min(0.08, sorted[N * N >> 1]));
      // strokes are measured against a plane fitted to the paper inside the box (the lightest 75 % of the samples), so a
      // shadow edge or a light gradient across the box is not taken for a faint mark
      const cut = sorted[Math.floor(N * N * BOX.fitKeep)];
      // quadratic surface (6 terms) through the lightest 75 % of the samples: follows a light gradient or a soft shadow edge
      const AtA = Array.from({ length: 6 }, () => new Array(6).fill(0)), Atb = new Array(6).fill(0);
      const terms = (u, v) => [1, u, v, u * u, u * v, v * v];
      ds.forEach((d, k) => {
        if (d > cut) return;
        const t = terms(uv[k][0], uv[k][1]);
        for (let i = 0; i < 6; i++) { Atb[i] += t[i] * d; for (let j = 0; j < 6; j++) AtA[i][j] += t[i] * t[j]; }
      });
      for (let i = 0; i < 6; i++) AtA[i][i] += 1e-6;
      const coef = solve(AtA, Atb) || [base, 0, 0, 0, 0, 0];
      const res = ds.map((d, k) => { const t = terms(uv[k][0], uv[k][1]); let f = 0; for (let i = 0; i < 6; i++) f += coef[i] * t[i]; return d - Math.min(0.08, f); });
      const rs = res.slice().sort((x, y) => x - y);
      const peak = (rs[N * N - 1] + rs[N * N - 2] + rs[N * N - 3]) / 3;
      let c = 0;
      const half = Math.max(BOX.absFaint, peak / 2);
      for (const d of res) if (d > half) c++;
      // faint strokes: the best short straight run (1.2 mm) through the box, averaged along its length — a pencil line adds
      // up, speckle noise and a shadow edge do not
      const R = (gx, gy) => {
        const x0 = Math.max(0, Math.min(N - 2, Math.floor(gx))), y0 = Math.max(0, Math.min(N - 2, Math.floor(gy))), fx = gx - x0, fy = gy - y0;
        const r = (i, j) => res[i * N + j];
        return (r(x0, y0) * (1 - fx) + r(x0 + 1, y0) * fx) * (1 - fy) + (r(x0, y0 + 1) * (1 - fx) + r(x0 + 1, y0 + 1) * fx) * fy;
      };
      // ridge, not edge: the run must be darker than BOTH parallel runs 0.55 mm either side (a shadow edge is darker on one
      // side only)
      const g2mm = (N - 1) / (2 * mIn), stepMm = 0.2, win = 6;
      const inside = (u, v) => Math.abs(u) <= mIn && Math.abs(v) <= mIn;
      const ridgeMax = (sideOff, skip) => {
        let best = 0;
        for (let ai = 0; ai < 12; ai++) {
          if (skip && skip(ai)) continue;
          const a = ai * Math.PI / 12, dx = Math.cos(a), dy = Math.sin(a);
          for (let off = -mIn + 0.2; off <= mIn - 0.2 + 1e-9; off += 0.2) {
            const c0 = [], cl = [], cr = [];
            for (let t = -mIn * 1.5; t <= mIn * 1.5; t += stepMm) {
              const u = -dy * off + dx * t, v = dx * off + dy * t;
              if (!inside(u, v)) continue;
              const ul = u + dy * sideOff, vl = v - dx * sideOff, ur = u - dy * sideOff, vr = v + dx * sideOff;
              c0.push(R((u + mIn) * g2mm, (v + mIn) * g2mm));
              cl.push(inside(ul, vl) ? R((ul + mIn) * g2mm, (vl + mIn) * g2mm) : null);
              cr.push(inside(ur, vr) ? R((ur + mIn) * g2mm, (vr + mIn) * g2mm) : null);
            }
            for (let i = 0; i + win <= c0.length; i++) {
              let s0 = 0, sl = 0, sr = 0, nl = 0, nr = 0;
              for (let k = i; k < i + win; k++) { s0 += c0[k]; if (cl[k] != null) { sl += cl[k]; nl++; } if (cr[k] != null) { sr += cr[k]; nr++; } }
              if (nl < 3 && nr < 3) continue;
              const side = Math.max(nl >= 3 ? sl / nl : -1, nr >= 3 ? sr / nr : -1), ridge = s0 / win - Math.max(0, side);
              if (ridge > best) best = ridge;
            }
          }
        }
        return best;
      };
      // ridge, not edge: the run must be darker than BOTH parallel runs either side (a shadow edge is darker on one side
      // only); lineN uses runs only 0.35 mm away: a pencil line is narrow, a shadow's soft shoulder is broad
      // a shadow edge crossing the box is a straight line along the light's isophote: when the paper around the box is
      // clearly lighter on one side (shade > BOX.shadeEdge), runs within 30 degrees of that direction are not counted
      const iso = Math.atan2(wb - wt, wr - wl) + Math.PI / 2;
      const nearIso = ai => { let d = Math.abs(((ai * Math.PI / 12 - iso) % Math.PI + Math.PI) % Math.PI); d = Math.min(d, Math.PI - d); return d < Math.PI / 6 + 1e-9; };
      const shade0 = 1 - Math.min(wl, wr, wt, wb) / Math.max(1, Math.max(wl, wr, wt, wb));
      const skip = shade0 > BOX.shadeEdge ? nearIso : null;
      const line = ridgeMax(0.55, skip), lineN = ridgeMax(0.35, skip);
      let cK = 0, nK = 0;
      for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) {
        const u = -mK + 2 * mK * i / 8, v = -mK + 2 * mK * j / 8;
        nK++; if (1 - at(u, v) / white(u, v) - base > BOX.solid) cK++;
      }
      let edges = 0;
      for (const [nx, ny] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        let sum = 0;
        for (const t of [-0.35, 0, 0.35]) { const u = nx * (s - 0.75) + ny * t, v = ny * (s - 0.75) + nx * t; sum += 1 - at(u, v) / white(u, v) - base; }
        if (sum / 3 > BOX.solid) edges++;
      }
      // border yardstick: darkest point across the printed line at 3 places per side, median of the 12
      const bp = [];
      for (const [nx, ny] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const t of [-0.55, 0, 0.55]) {
        let mx = 0;
        for (let e = -0.5; e <= 0.5001; e += 0.1) { const u = nx * (s + e) + ny * t * s, v = ny * (s + e) + nx * t * s; mx = Math.max(mx, 1 - at(u, v) / white(u, v) - base); }
        bp.push(mx);
      }
      bp.sort((x, y) => x - y);
      const border = Math.max(0.15, (bp[5] + bp[6]) / 2);
      const wOut = Math.max(bright, (wl + wr + wt + wb) / 4);
      const sect = new Uint8Array(12), sectF = new Uint8Array(12);
      for (let r = s + 0.9; r <= ringMax + 1e-6; r += 0.3) for (let k = 0; k < 36; k++) {
        const a = (k + 0.5) * Math.PI * 2 / 36, u = r * Math.cos(a), v = r * Math.sin(a);
        if (Math.max(Math.abs(u), Math.abs(v)) < s + 0.45) continue;
        const d = 1 - at(u, v) / wOut, si = Math.floor(k / 3);
        if (d > BOX.ringInk) sect[si] = 1; else if (d > BOX.ringFaint) sectF[si] = 1;
      }
      // sectors 0..11 start at 0 deg (right), y down: right = 11,0 ; bottom = 2,3 ; left = 5,6 ; top = 8,9
      const dirs = a => [[11, 0], [2, 3], [5, 6], [8, 9]].filter(([x, y]) => a[x] || a[y]).length;
      const sf = sect.map((v, i) => v || sectF[i]);
      let ring = 0, ringF = 0;
      for (let i = 0; i < 12; i++) { ring += sect[i]; ringF += sf[i]; }
      const mad = (() => { const a = res.map(Math.abs).sort((x, y) => x - y); return a[a.length >> 1]; })();
      return { c: c / (N * N), cK: cK / nK, edges, peak, rel: peak / border, line, lineN, relLine: line / border, shade, noise: 1.4826 * mad, z: line / Math.max(0.004, 1.4826 * mad), border, ring, ringF, dirs: dirs(sect), dirsF: dirs(sf), ppm };
    }
    /** kind of one box: E empty, M mark (X / tick / circle / partial fill), K blacked out, L too light, A ambiguous */
    function boxKind(ft, faint) {
      const lineThr = faint == null ? BOX.lineMin : faint;
      if (ft.cK >= BOX.cancel && ft.edges === 4) return "K";
      if (ft.cK >= BOX.cancel || (ft.edges === 4 && ft.cK >= 0.6)) return "A";
      const circle = ft.ring >= BOX.ring && ft.dirs >= 3;
      if (ft.rel >= BOX.relInk) return ft.c >= BOX.mark || circle ? "M" : "A";
      if (ft.rel >= BOX.relAmb) return "A";
      if (circle) return "M";
      if (ft.line >= lineThr && ft.lineN <= BOX.narrowMax * ft.line) return "L";
      if (ft.ring >= BOX.ringAmb && ft.dirs >= 3) return "A";
      return "E";
    }
    /** row rule. cancel "blackout" (default): K = cancelled; "none": K counts as an answer. Never silent: any L / A box, a
     * row whose only mark is a blacked-out box (filled as an answer, or cancelled with no new answer?), or two answers
     * -> flagged for the teacher. why: "light" | "unclear" | "cancel-only" | "" */
    function boxRow(kinds, cancel) {
      const m = [], why = [];
      let k = 0;
      kinds.forEach((t, c) => {
        if (t === "M" || (t === "K" && cancel === "none")) m.push(c);
        else if (t === "K") k++;
        else if (t === "L") why.push("light");
        else if (t === "A") why.push("unclear");
      });
      let flag = m.length > 1 ? "multi" : why.length ? "unsure" : !m.length && k ? "unsure" : !m.length ? "blank" : "";
      const reason = m.length > 1 ? "" : why.includes("light") ? "light" : why.length ? "unclear" : !m.length && k ? "cancel-only" : "";
      return { m, flag, reason };
    }
    function readBoxes(gray, w, h, L, loc, pts, o) {
      const cancel = o.cancel === "none" ? "none" : "blackout", H = loc.H;
      const fq = L.q.map(row => row.map(b => boxFeatures(gray, w, h, H, b, L.ring.q)));
      // never silent: below PPM_MIN pixels per mm (paper far away or steeply tilted) a light pencil mark cannot be told from
      // the paper grain, so the sheet is refused with "take it closer / straighter" instead of being read
      const ppm = Math.min(...[].concat(...fq).map(f => f.ppm));
      if (ppm < PPM_MIN) return { ok: false, why: "small", pts, ppm: +ppm.toFixed(2) };
      // never silent, same reason: a dark / grainy photo whose paper noise (median faint-run score of all boxes, scaled for
      // the blur of a small sheet) reaches the level of a light pencil stroke is refused with "add light"
      const allF = [].concat(...fq), medOf = a => { const t = a.slice().sort((x, y) => x - y); return t[t.length >> 1]; };
      const grain = medOf(allF.map(f => f.line)) / Math.min(1, medOf(allF.map(f => f.ppm)) / 5);
      if (grain > BOX.grainMax) return { ok: false, why: "dark", pts, grain: +grain.toFixed(3) };
      // faint-stroke threshold from the paper noise around each row (rows q-2..q+2 of the same column): a dim or shadowed
      // part of the photo is noisier, so it needs a stronger run before a box is called "light"
      const med = a => { const t = a.slice().sort((x, y) => x - y); return t.length ? t[t.length >> 1] : 0; };
      const faintAt = q => {
        const col = L.qcol[q].col, near = [];
        for (let k = Math.max(0, q - 2); k <= Math.min(L.n - 1, q + 2); k++) if (L.qcol[k].col === col) for (const f of fq[k]) near.push(f.line);
        return Math.max(BOX.lineMin, BOX.lineK * med(near));
      };
      // never silent on a grainy photo (grain >= noisyGrain, just under the "dark" refusal): the paper noise lifts the
      // faint-stroke threshold, so a light pencil stroke can sit under it. A box with a stroke-like run above noisyRL of
      // the printed border is "too light" (teacher check) instead of empty, and a stroke counted as a mark whose lines are
      // weaker than any pen / dark pencil X or tick (line < noisyLine, not a circle, not filled) is "unclear".
      const noisy = grain >= BOX.noisyGrain;
      const kindOf = (f, t) => {
        const k = boxKind(f, t);
        if (!noisy) return k;
        if (k === "E" && f.relLine >= BOX.noisyRL) return "L";
        if (k === "M" && f.line < BOX.noisyLine && f.cK < BOX.solid && !(f.ring >= BOX.ring && f.dirs >= 3)) return "A";
        return k;
      };
      const kinds = fq.map((row, q) => { const t = faintAt(q); return row.map(f => kindOf(f, t)); });
      const marks = [], flags = [], reasons = [];
      let unsure = 0;
      for (const row of kinds) {
        const r = boxRow(row, cancel);
        marks.push(r.m); flags.push(r.flag); reasons.push(r.reason);
        if (r.flag === "unsure") unsure++;
      }
      let id = "";
      const idF = L.id.map(col => col.map(b => boxFeatures(gray, w, h, H, b, L.ring.id)));
      const idT = Math.max(BOX.lineMin, BOX.lineK * med([].concat(...idF).map(f => f.line)));
      const idKinds = idF.map(col => col.map(f => kindOf(f, idT)));
      const idFlags = idKinds.map(col => {
        const r = boxRow(col, cancel);
        if (r.m.length === 1) { id += String(r.m[0]); return r.flag; }
        id += "?"; return r.m.length ? "multi" : r.flag === "unsure" ? "unsure" : "blank";
      });
      const quality = { contrast: +(loc.white - loc.black).toFixed(1), gap: 0, orient: +loc.score.toFixed(3), unsure, grain: +grain.toFixed(3), ppm: +ppm.toFixed(2) };
      return { ok: true, H, rot: loc.rot, pts, code: loc.code, kind: "box", cancel, dark: fq.map(r => r.map(f => +f.cK.toFixed(3))), kinds, marks,
        flags, reasons, id, idFlags, thr: BOX.peakInk, quality };
    }
    return { BOX, PPM_MIN, boxFeatures, boxKind, boxRow, readBoxes };
  }
  if (typeof module === "object" && module.exports) module.exports = make;
  else root.LQOMRBOX = make;
})(typeof window !== "undefined" ? window : globalThis);
