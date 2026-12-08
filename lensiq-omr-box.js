/* lensiq-omr-box.js — LQOMRBOX: the X-sheet (square choice boxes) reader of lensiq-omr.js, split out of it unchanged so
 * lensiq-omr.js stays under its size cap (eslint.config.mjs NEW_FILE_CAPS). Plain JS, no AI, no model, no network.
 * LQOMRBOX(helpers) -> { BOX, PPM_MIN, boxFeatures, boxKind, boxRow, readBoxes, boxLayout, boxSvg } — helpers are
 * lensiq-omr.js's own (apply / sample / solve, the sheet constants, codeBits / examBits, esc); lensiq-omr.js calls this
 * once, routes layout({kind:"box"}) / sheetSvg / read of a box sheet here, and re-exports BOX, PPM_MIN, boxFeatures,
 * boxKind, boxRow on LQOMR in Node, exactly as before.
 * Browser: window.LQOMRBOX (loaded on demand by omr.js loadX(), never by omr.html) · Node: module.exports (lensiq-omr.js requires it).
 */
(function (root) {
  "use strict";
  function make(helpers) {
    const { apply, sample, solve, clampInt, LABELS, CODE, CODE2, codeBits, examBits, A4W, A4H, MC, MARK, BAR, esc } = helpers;
    /** X-sheet (plain paper, entry 89): square choice boxes the student marks with X, a tick or a circle around the box; a box
     * fully blacked out = cancelled (teacher setting). Same markers / bar / format-code row as the bubble sheet, but the
     * parity bit is inverted (a box sheet read as a bubble sheet, or the other way round, is refused as "wrong format"),
     * plus a second code row: the 12-bit exam code (1..4095) + even parity, so a sheet printed for another exam is refused.
     * b = {x, y, r, s}: s = half the box side (mm), r = s (tap / highlight radius); L.ring[q|id] = the outer radius (mm) the
     * reader may look at for a circle drawn around a box without touching the next box. */
    function boxLayout(o) {
      const n = clampInt(o.n, 1, 100, 20), choices = clampInt(o.choices, 4, 5, 4) === 5 ? 5 : 4;
      const idDigits = clampInt(o.idDigits == null ? 5 : o.idDigits, 0, 10, 5);
      const labels = LABELS[o.labels] ? o.labels : "en";
      const examCode = clampInt(o.examCode, 0, 4095, 0);
      const rows = n <= 20 ? 10 : n <= 60 ? 20 : 25, cols = Math.ceil(n / rows);
      const pitchX = 6.8, pitchY = 6.2, s = 2, numW = 10;
      const colW = numW + s + (choices - 1) * pitchX + s, span = 166, slot = span / cols;
      const q = [], qcol = [];
      for (let i = 0; i < n; i++) {
        const c = Math.floor(i / rows), rr = i % rows;
        const x0 = 22 + c * slot + (slot - colW) / 2;
        const y = 102 + rr * pitchY + Math.floor(rr / 5) * 2;
        const row = [];
        for (let k = 0; k < choices; k++) row.push({ x: +(x0 + numW + s + k * pitchX).toFixed(2), y: +y.toFixed(2), r: s, s });
        q.push(row); qcol.push({ col: c, x0: +x0.toFixed(2) });
      }
      // option (b) prototype (owner order inbox 99): one "no answer" box per row, 8.3 mm right of the last choice (one pitch
      // + 1.5 mm gap), same size; only when the sheet has <= 3 answer columns (no room on a 4-column A4 sheet)
      const noAns = !!o.noAns && cols <= 3;
      const na = noAns ? q.map(row => { const b = row[row.length - 1]; return { x: +(b.x + pitchX + 1.5).toFixed(2), y: b.y, r: s, s }; }) : undefined;
      const id = [], idS = 1.9, idPX = 6.4, idPY = 5.8;
      const idX0 = 188 - idS - (idDigits - 1) * idPX;
      for (let d = 0; d < idDigits; d++) {
        const col = [];
        for (let v = 0; v < 10; v++) col.push({ x: +(idX0 + d * idPX).toFixed(2), y: +(37 + v * idPY).toFixed(2), r: idS, s: idS });
        id.push(col);
      }
      const code = codeBits(n, choices, "box").map((b, i) => ({ x: CODE.x + i * CODE.step, y: CODE.y, s: CODE.s, on: b }));
      const code2 = examBits(examCode).map((b, i) => ({ x: CODE2.x + i * CODE.step, y: CODE.y, s: CODE.s, on: b }));
      return { kind: "box", w: A4W, h: A4H, n, choices, idDigits, labels, rows, cols, letters: LABELS[labels].slice(0, choices),
        markers: MC.map(([x, y]) => ({ x, y, s: MARK })), bar: Object.assign({}, BAR), code, code2, examCode, q, qcol, id, noAns, na,
        ring: { q: +(Math.min(pitchX, pitchY) - s - 0.45).toFixed(2), id: +(Math.min(idPX, idPY) - idS - 0.45).toFixed(2) } };
    }
    function boxSvg(L, text) {
      const t = text || {}, o = [], ex = t.ex || {};
      const f = (n, d) => (+n).toFixed(d == null ? 2 : d);
      const th = L.labels === "th" ? " lang=\"th\"" : "";
      const sq = (x, y, s, w) => `<rect x="${f(x - s)}" y="${f(y - s)}" width="${f(2 * s)}" height="${f(2 * s)}" fill="none" stroke="#222" stroke-width="${w || 0.3}"/>`;
      o.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${A4W} ${A4H}" width="${A4W}mm" height="${A4H}mm" class="om-svg om-box" font-family="Prompt, 'Noto Sans Thai', sans-serif">`);
      o.push(`<rect x="0" y="0" width="${A4W}" height="${A4H}" fill="#fff"/>`);
      for (const m of L.markers) o.push(`<rect x="${f(m.x - m.s / 2)}" y="${f(m.y - m.s / 2)}" width="${m.s}" height="${m.s}" fill="#000"/>`);
      o.push(`<rect x="${L.bar.x}" y="${L.bar.y}" width="${L.bar.w}" height="${L.bar.h}" fill="#000"/>`);
      for (const c of L.code.concat(L.code2 || [])) {
        if (c.on) o.push(`<rect x="${f(c.x - c.s / 2)}" y="${f(c.y - c.s / 2)}" width="${c.s}" height="${c.s}" fill="#000"/>`);
        else o.push(`<rect x="${f(c.x - 0.4)}" y="${f(c.y - 0.4)}" width="0.8" height="0.8" fill="#bbb"/>`);
      }
      o.push(`<text x="22" y="27" font-size="5" font-weight="600" fill="#000">${esc(t.title)}</text>`);
      o.push(`<text x="22" y="32.6" font-size="3" fill="#000">${esc(t.codeL)}</text>`);
      const lineEnd = L.idDigits ? L.id[0][0].x - 7 : 188;
      const line = (y, label) => o.push(`<text x="22" y="${y}" font-size="3.4" fill="#000">${esc(label)}</text>` +
        `<line x1="${22 + Math.max(14, String(label || "").length * 1.9)}" y1="${y + 0.8}" x2="${f(lineEnd)}" y2="${y + 0.8}" stroke="#555" stroke-width="0.25"/>`);
      line(40, t.name); line(48, t.cls); line(56, t.date);
      // the instruction wraps at " · " into two lines so it never runs into the student-number grid
      String(t.fill || "").split(" · ").slice(0, 2).forEach((part, i) => o.push(`<text x="22" y="${i ? 67.6 : 64}" font-size="2.9" fill="#000">${esc(part)}</text>`));
      // legend: what counts as an answer (X, tick, circle) and, when the teacher uses it, a blacked-out box = cancelled
      const lg = [[24, "x", ex.x], [46, "tick", ex.tick], [68, "circle", ex.circle]];
      if (t.cancel) lg.push([90, "cancel", ex.cancel]);
      if (L.na) lg.push([t.cancel ? 116 : 90, "na", t.naLegend]);
      for (const [x, kind, label] of lg) {
        const y = 71;
        o.push(sq(x, y, 2));
        if (kind === "x") o.push(`<path d="M${x - 1.6} ${y - 1.6}l3.2 3.2M${x + 1.6} ${y - 1.6}l-3.2 3.2" stroke="#000" stroke-width="0.5" stroke-linecap="round"/>`);
        if (kind === "tick") o.push(`<path d="M${x - 1.6} ${y}l1.2 1.5l2.4 -3.4" fill="none" stroke="#000" stroke-width="0.5" stroke-linecap="round" stroke-linejoin="round"/>`);
        if (kind === "circle") o.push(`<ellipse cx="${x}" cy="${y}" rx="3.3" ry="3.1" fill="none" stroke="#000" stroke-width="0.45"/>`);
        if (kind === "cancel") o.push(`<rect x="${x - 2}" y="${y - 2}" width="4" height="4" fill="#000"/>`);
        if (kind === "na") o.push(`<path d="M${x - 1.6} ${y - 1.6}l3.2 3.2M${x + 1.6} ${y - 1.6}l-3.2 3.2" stroke="#000" stroke-width="0.5" stroke-linecap="round"/>`);
        o.push(`<text x="${x + 4.4}" y="${y + 1.1}" font-size="2.8" fill="#000">${esc(label)}</text>`);
      }
      if (L.idDigits) {
        const x0 = L.id[0][0].x - 3.2;
        o.push(`<text x="${f(x0)}" y="24.6" font-size="3" fill="#000">${esc(t.id)}</text>`);
        for (const col of L.id) o.push(`<rect x="${f(col[0].x - 2.8)}" y="26.2" width="5.6" height="6.4" fill="none" stroke="#555" stroke-width="0.25"/>`);
        for (let v = 0; v < 10; v++) o.push(`<text x="${f(L.id[0][v].x - 4.4)}" y="${f(L.id[0][v].y + 1)}" font-size="2.6" text-anchor="end" fill="#333">${v}</text>`);
        for (const col of L.id) for (const b of col) o.push(sq(b.x, b.y, b.s, 0.25));
      }
      const done = new Set();
      L.q.forEach((row, i) => {
        const col = L.qcol[i];
        if (!done.has(col.col)) {
          done.add(col.col);
          row.forEach((b, k) => o.push(`<text x="${b.x}" y="${f(b.y - 4.6)}" font-size="3" font-weight="600" text-anchor="middle" fill="#000"${th}>${esc(L.letters[k])}</text>`));
        }
        o.push(`<text x="${f(row[0].x - row[0].s - 4.2)}" y="${f(row[0].y + 1.1)}" font-size="3" text-anchor="end" fill="#000">${i + 1}</text>`);
        for (const b of row) o.push(sq(b.x, b.y, b.s));
        if (L.na) {
          const b = L.na[i];
          if (L.qcol.findIndex(c => c.col === col.col) === i) o.push(`<text x="${b.x}" y="${f(b.y - 4.6)}" font-size="2.4" text-anchor="middle" fill="#000">${esc(t.naHead)}</text>`);
          o.push(sq(b.x, b.y, b.s, 0.3).replace('stroke="#222"', 'stroke="#222" stroke-dasharray="0.9 0.5"'));
        }
      });
      o.push(`<text x="22" y="277.4" font-size="2.6" fill="#555">${esc(t.footer)}</text>`);
      o.push("</svg>");
      return o.join("");
    }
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
    // drawn round the box inks sectors on all 4 of its sides (a neighbour's circle reaches one side only).
    const BOX = { relInk: 1.05, relAmb: 0.95, lineMin: 0.03, lineK: 1.6, narrowMax: 99, shadeEdge: 0.1, fitKeep: 0.75, brightClamp: 0, grainMax: 0.048, absFaint: 0.09, mark: 0.04, solid: 0.3, cancel: 0.8, ringInk: 0.28, ringFaint: 0.13, ring: 8, ringAmb: 5, noisyGrain: 0.04, noisyLine: 0.25, weakRel: 1.5, lightRL: 2 / 3, nullMin: 20, secondZ: 7, sdMin: 0.004 };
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
      // a circle drawn round the box crosses all 4 sides; ink on only 3 sides (a neighbour's mark, a shadow) is "unclear"
      const circle = ft.ring >= BOX.ring && ft.dirs >= 4;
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
        // paper noise = the lightest quarter of those boxes, not their median: on a sheet with many marks the median box
        // is itself inked and would lift the threshold over a light second mark
        const t = near.sort((x, y) => x - y);
        return Math.max(BOX.lineMin, BOX.lineK * (t.length ? t[t.length >> 2] : 0));
      };
      // never silent on a grainy photo (grain >= noisyGrain, just under the "dark" refusal): the paper noise lifts the
      // faint-stroke threshold, so a light pencil stroke can sit under it; a stroke counted as a mark whose lines are
      // weaker than any pen / dark pencil X or tick (line < noisyLine, not a circle, not filled) is "unclear".
      const noisy = grain >= BOX.noisyGrain;
      const kindOf = (f, t) => {
        const k = boxKind(f, t);
        // any photo: a mark only just past the ink yardstick (rel < weakRel) whose strokes are under two thirds as dark
        // as the printed border (relLine < lightRL) is a light pencil stroke, not a pen / dark pencil answer: "too light"
        if (k === "M" && f.rel < BOX.weakRel && f.relLine < BOX.lightRL && f.cK < BOX.solid && !(f.ring >= BOX.ring && f.dirs >= 4)) return "L";
        if (!noisy) return k;
        if (k === "M" && f.line < BOX.noisyLine && f.cK < BOX.solid && !(f.ring >= BOX.ring && f.dirs >= 4)) return "A";
        return k;
      };
      const kinds = fq.map((row, q) => { const t = faintAt(q); return row.map(f => kindOf(f, t)); });
      const rows = kinds.map(k => boxRow(k, cancel));
      // option (b) prototype: the no-answer box of each row, read like a choice box
      const fna = L.na ? L.na.map(b => boxFeatures(gray, w, h, H, b, L.ring.q)) : null;
      const naKind = fna ? fna.map((f, q) => kindOf(f, faintAt(q))) : null;
      // a light second mark under the stroke threshold beside one clean answer: the empty paper of THIS sheet = the unmarked
      // boxes of the rows read as one clean answer (median / MAD of peak, the 3 darkest samples after the paper fit, >= nullMin
      // boxes; spread never under sdMin, about one 8-bit grey step: a noise-free picture must not make every pen spill a
      // "mark"); a clean single answer whose other box reaches median + secondZ x spread goes to the teacher as "light"
      const nul = [];
      rows.forEach((r, q) => { if (r.flag === "" && r.m.length === 1) kinds[q].forEach((k, c) => { if (k === "E") nul.push(fq[q][c].peak); }); });
      let paperMed = 0, paperSd = 0;
      if (nul.length >= BOX.nullMin) { paperMed = med(nul); paperSd = Math.max(BOX.sdMin, 1.4826 * med(nul.map(v => Math.abs(v - paperMed)))); }
      const marks = [], flags = [], reasons = [];
      let unsure = 0;
      for (let q = 0; q < kinds.length; q++) {
        const r = rows[q];
        if (paperSd > 0 && r.flag === "" && r.m.length === 1 && (fq[q].some((f, c) => kinds[q][c] === "E" && f.peak >= paperMed + BOX.secondZ * paperSd) ||
          (naKind && naKind[q] === "E" && fna[q].peak >= paperMed + BOX.secondZ * paperSd))) {
          r.flag = "unsure"; r.reason = "light";
        }
        if (naKind) {
          // no-answer box marked: with an answer -> both (teacher); alone on an otherwise empty row -> an explicit blank (not
          // flagged); a light / unclear no-answer mark -> teacher. Not marked: as before (an empty row is still flagged).
          const k = naKind[q];
          if (k === "M" || k === "K") {
            if (r.m.length) { r.flag = "unsure"; r.reason = "both"; }
            else if (r.flag === "blank") { r.flag = ""; r.reason = "na"; }
          } else if (k === "L" || k === "A") { r.flag = r.m.length > 1 ? "multi" : "unsure"; r.reason = r.m.length > 1 ? "" : k === "L" ? "light" : "unclear"; }
        }
        // a blank is never confirmed by the reader: a pencil stroke a little darker than the paper, or a tick hanging over
        // the box edge, can look exactly like an empty box on any photo, so every row read as blank goes to the teacher
        // (no grain or resolution switch to slip under)
        if (r.flag === "blank") { r.flag = "unsure"; r.reason = "blank"; }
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
        flags, reasons, id, idFlags, thr: BOX.relInk, quality };
    }
    return { BOX, PPM_MIN, boxFeatures, boxKind, boxRow, readBoxes, boxLayout, boxSvg };
  }
  if (typeof module === "object" && module.exports) module.exports = make;
  else root.LQOMRBOX = make;
})(typeof window !== "undefined" ? window : globalThis);
