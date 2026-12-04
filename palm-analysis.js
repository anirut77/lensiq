/* palm-analysis (this file) — ดูลายมือ: the photo-analysis half of PalmCore, moved unchanged out of palm.js (S2, owner entry 74 item 3,
   branch fortune-s2-palm-1205): image filters (local contrast, multi-scale ridge filter, skin mask), line tracing and detection,
   line measures and classes, the reading, FortuneAI facts, mounts and the two-hand comparison. Nothing a reading says changed.
   palm.html has no tag for it: palm.js fetches it after DOMContentLoaded (deps(), the same moment as palm-kb.js and fortune-ai.js),
   so the camera button does not wait for it; the read button and the photo path wait for deps(). In Node palm.js requires it.
   Pure functions, no DOM: module.exports = make; in the browser it calls window.PalmCore.attach(make), which adds every name
   below to PalmCore (callers are unchanged). make(B, KB, clamp, sigmoid): B = PalmCore of palm.js (the hand geometry half). */
(function (root) {
  "use strict";
  function make(B, KB, clamp, sigmoid) {
  var dist = B.dist, round = B.round, spline = B.spline, resample = B.resample, LINE_IDS = B.LINE_IDS, TEMPLATES = B.TEMPLATES, NORMS = B.NORMS;
  var lineRead = B.lineRead, fateUserNone = B.fateUserNone, measureHand = B.measureHand, handElement = B.handElement, fingerZ = B.fingerZ;
  var fingerCat = B.fingerCat, thumbCat = B.thumbCat, thumbAngleCat = B.thumbAngleCat, pinkyCat = B.pinkyCat, spreadCat = B.spreadCat, fingerDom = B.fingerDom;

  /* ================= ประมวลผลภาพ: ความคมชัดเฉพาะที่ + ตัวกรองเส้น (Hessian หลายสเกล) ================= */
  function grayFrom(data, w, h) {
    var g = new Float32Array(w * h);
    for (var i = 0, j = 0; i < g.length; i++, j += 4) g[i] = 0.3 * data[j] + 0.59 * data[j + 1] + 0.11 * data[j + 2];
    return g;
  }
  function gaussBlur(src, w, h, sigma) {
    var r = Math.max(1, Math.ceil(sigma * 3)), k = new Float32Array(2 * r + 1), s = 0, i, x, y;
    for (i = -r; i <= r; i++) { k[i + r] = Math.exp(-i * i / (2 * sigma * sigma)); s += k[i + r]; }
    for (i = 0; i < k.length; i++) k[i] /= s;
    var tmp = new Float32Array(w * h), out = new Float32Array(w * h);
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      var acc = 0; for (i = -r; i <= r; i++) { var xx = x + i; xx = xx < 0 ? 0 : xx >= w ? w - 1 : xx; acc += src[y * w + xx] * k[i + r]; }
      tmp[y * w + x] = acc;
    }
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      var ac = 0; for (i = -r; i <= r; i++) { var yy = y + i; yy = yy < 0 ? 0 : yy >= h ? h - 1 : yy; ac += tmp[yy * w + x] * k[i + r]; }
      out[y * w + x] = ac;
    }
    return out;
  }
  /** ปรับความคมชัดเฉพาะที่ (คล้าย CLAHE): (I − ค่าเฉลี่ยรอบ ๆ) ÷ ส่วนเบี่ยงเบนรอบ ๆ, จำกัดค่าไว้ ±clip */
  function localContrast(g, w, h, r, clip) {
    r = r || 12; clip = clip || 3;
    var I = new Float64Array((w + 1) * (h + 1)), I2 = new Float64Array((w + 1) * (h + 1)), x, y;
    for (y = 0; y < h; y++) { var row = 0, row2 = 0; for (x = 0; x < w; x++) { var v = g[y * w + x]; row += v; row2 += v * v; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + row;
      I2[(y + 1) * (w + 1) + x + 1] = I2[y * (w + 1) + x + 1] + row2; } }
    var out = new Float32Array(w * h);
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      var x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1), y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1), n = (x1 - x0) * (y1 - y0);
      var S = I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0];
      var S2 = I2[y1 * (w + 1) + x1] - I2[y0 * (w + 1) + x1] - I2[y1 * (w + 1) + x0] + I2[y0 * (w + 1) + x0];
      var mean = S / n, sd = Math.sqrt(Math.max(0, S2 / n - mean * mean));
      out[y * w + x] = clamp((g[y * w + x] - mean) / (sd + 4), -clip, clip);
    }
    return out;
  }
  /** ตัวกรองร่องมืด (valley) หลายสเกล: ค่าลักษณะเฉพาะของ Hessian λ1 > 0 (ขวางเส้น) และ |λ2| เล็ก (ตามเส้น)
      คืน { resp: 0–1 (หารด้วยเปอร์เซ็นไทล์ 98), dir: มุมของแนวเส้น (เรเดียน) } */
  function ridgeFilter(g, w, h, sigmas, mask) {
    sigmas = sigmas || [1.5, 2.2, 3.2];
    var resp = new Float32Array(w * h), dir = new Float32Array(w * h);
    sigmas.forEach(function (sg) {
      var L = gaussBlur(g, w, h, sg), s2 = sg * sg;
      for (var y = 1; y < h - 1; y++) for (var x = 1; x < w - 1; x++) {
        var i = y * w + x;
        var a = L[i - 1] - 2 * L[i] + L[i + 1], c = L[i - w] - 2 * L[i] + L[i + w];
        var b = (L[i - w - 1] + L[i + w + 1] - L[i - w + 1] - L[i + w - 1]) / 4;
        var tmp = Math.sqrt((a - c) * (a - c) + 4 * b * b), l1 = (a + c + tmp) / 2, l2 = (a + c - tmp) / 2;
        var r = s2 * (l1 - 0.6 * Math.abs(l2));
        if (r > resp[i]) {
          resp[i] = r;
          // เวกเตอร์ลักษณะเฉพาะของ λ1 = แนวขวางเส้น → แนวเส้นตั้งฉาก
          var nx, ny; if (Math.abs(b) > 1e-9) { nx = b; ny = l1 - a; } else if (a >= c) { nx = 1; ny = 0; } else { nx = 0; ny = 1; }
          dir[i] = Math.atan2(ny, nx) + Math.PI / 2;
        }
      }
    });
    if (mask) for (var j = 0; j < resp.length; j++) if (!mask[j]) resp[j] = 0;
    var R0 = { resp: resp, dir: dir, w: w, h: h };
    // ปรับสเกล: เส้นจริงมีสัดส่วนพิกเซลน้อย จึงอิงทั้งเปอร์เซ็นไทล์ 99.5 และระดับพื้นผิว (มัธยฐาน × 5)
    var p50 = percentile(resp, 0.5), p995 = percentile(resp, 0.995), p = Math.max(p995, p50 * 5) || 1;
    for (var k = 0; k < resp.length; k++) resp[k] = Math.min(1, resp[k] / p);
    R0.p50 = p50; R0.p995 = p995;
    return R0;
  }
  function percentile(arr, q) {
    var s = []; for (var i = 0; i < arr.length; i += 3) if (arr[i] > 0) s.push(arr[i]);
    if (!s.length) return 0;
    s.sort(function (a, b) { return a - b; });
    return s[Math.min(s.length - 1, Math.floor(s.length * q))];
  }
  function sample(R, x, y) {
    if (x < 0 || y < 0 || x > R.w - 1.001 || y > R.h - 1.001) return 0;
    var x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, i = y0 * R.w + x0, r = R.resp;
    return r[i] * (1 - fx) * (1 - fy) + r[i + 1] * fx * (1 - fy) + r[i + R.w] * (1 - fx) * fy + r[i + R.w + 1] * fx * fy;
  }
  function dirAt(R, x, y) { var xi = clamp(Math.round(x), 0, R.w - 1), yi = clamp(Math.round(y), 0, R.h - 1); return R.dir[yi * R.w + xi]; }
  /** หน้ากากเฉพาะผิวมือ (YCbCr แบบหลวม ๆ) — ลดเส้นหลอกจากฉากหลัง */
  function skinMask(data, w, h) {
    var m = new Uint8Array(w * h);
    for (var i = 0, j = 0; i < m.length; i++, j += 4) {
      var r = data[j], g = data[j + 1], b = data[j + 2];
      var cb = 128 - 0.1687 * r - 0.3313 * g + 0.5 * b, cr = 128 + 0.5 * r - 0.4187 * g - 0.0813 * b, yy = 0.299 * r + 0.587 * g + 0.114 * b;
      m[i] = (yy > 40 && cr > 128 && cr < 185 && cb > 70 && cb < 135 && r > b) ? 1 : 0;
    }
    // กัดขอบเข้า 4 px เพื่อตัดขอบมือ (ขั้นบันไดความสว่าง) ออก
    var out = new Uint8Array(w * h), r0 = 4;
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var ok = m[y * w + x];
      for (var d = 1; ok && d <= r0; d++) ok = (x - d >= 0 && m[y * w + x - d]) && (x + d < w && m[y * w + x + d]) && (y - d >= 0 && m[(y - d) * w + x]) && (y + d < h && m[(y + d) * w + x]);
      out[y * w + x] = ok ? 1 : 0;
    }
    return out;
  }

  /** ไล่หาร่องตามแม่แบบ: จุดตัวอย่าง N จุดบนแม่แบบ, ลองเลื่อนตามแนวตั้งฉาก ±band, เลือกทางที่ผลรวมความแรงสูงสุดและเรียบ
      ทำงานในพิกัดพิกเซลของภาพมาตรฐาน (tplPx = จุดควบคุมแม่แบบในพิกเซล) */
  function traceAlong(R, tplPx, bandPx, opt) {
    opt = opt || {};
    var N = opt.n || 40, K = Math.max(3, Math.round(bandPx)), step = opt.step || 1, maxJump = opt.maxJump || 2, lam = opt.smooth == null ? 0.04 : opt.smooth;
    var base = resample(spline(tplPx, 80), N), offs = [];
    for (var k = -K; k <= K; k += step) offs.push(k);
    var nrm = base.map(function (p, i) {
      var a = base[Math.max(0, i - 1)], b = base[Math.min(N - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1;
      return { t: [tx / l, ty / l], n: [-ty / l, tx / l] };
    });
    var S = offs.length, score = [], back = [];
    var unary = function (i, j) {
      var p = [base[i][0] + nrm[i].n[0] * offs[j], base[i][1] + nrm[i].n[1] * offs[j]];
      var r = sample(R, p[0], p[1]);
      if (r <= 0) return { v: 0, p: p };
      var d = dirAt(R, p[0], p[1]), ca = Math.abs(Math.cos(d) * nrm[i].t[0] + Math.sin(d) * nrm[i].t[1]);
      // ลงโทษการเบี่ยงจากแม่แบบเล็กน้อย
      return { v: r * (0.35 + 0.65 * ca * ca) - 0.0025 * Math.abs(offs[j]) / K, p: p };
    };
    /** @type {any[][]} */
    var U = [];
    for (var i = 0; i < N; i++) { U.push([]); for (var j = 0; j < S; j++) U[i].push(unary(i, j)); }
    score.push(U[0].map(function (u) { return u.v; })); back.push(new Int16Array(S));
    for (i = 1; i < N; i++) {
      var sc = new Float32Array(S), bk = new Int16Array(S);
      for (j = 0; j < S; j++) {
        var best = -1e9, bj = j;
        for (var d = -maxJump; d <= maxJump; d++) {
          var q = j + d; if (q < 0 || q >= S) continue;
          var v = score[i - 1][q] - lam * Math.abs(d);
          if (v > best) { best = v; bj = q; }
        }
        sc[j] = best + U[i][j].v; bk[j] = bj;
      }
      score.push(sc); back.push(bk);
    }
    var jEnd = 0; for (j = 1; j < S; j++) if (score[N - 1][j] > score[N - 1][jEnd]) jEnd = j;
    var idx = new Array(N); idx[N - 1] = jEnd;
    for (i = N - 1; i > 0; i--) idx[i - 1] = back[i][idx[i]];
    var path = [], str = [];
    for (i = 0; i < N; i++) { path.push(U[i][idx[i]].p); str.push(Math.max(0, sample(R, U[i][idx[i]].p[0], U[i][idx[i]].p[1]))); }
    return { path: path, strength: str };
  }
  /** ช่วงที่เส้นปรากฏจริง: ทำให้เรียบ, หาช่วงต่อเนื่องที่แรงพอ, นับช่วงขาด */
  var TRACE = { thr: 0.2, minRun: 3, gapMin: 3 };
  function analyzeStrength(str, thr) {
    thr = thr == null ? TRACE.thr : thr;
    var n = str.length, sm = str.map(function (v, i) { return (str[Math.max(0, i - 1)] + v + str[Math.min(n - 1, i + 1)]) / 3; });
    var on = sm.map(function (v) { return v >= thr; });
    var first = -1, last = -1, i, run = 0;
    for (i = 0; i < n; i++) { run = on[i] ? run + 1 : 0; if (run >= TRACE.minRun) { first = i - run + 1; break; } }
    run = 0;
    for (i = n - 1; i >= 0; i--) { run = on[i] ? run + 1 : 0; if (run >= TRACE.minRun) { last = i + run - 1; break; } }
    if (first < 0 || last < first) return { first: -1, last: -1, coverage: 0, breaks: 0, mean: 0 };
    var cnt = 0, gaps = 0, g = 0, sum = 0;
    for (i = first; i <= last; i++) {
      sum += sm[i];
      if (on[i]) { cnt++; if (g >= TRACE.gapMin) gaps++; g = 0; } else g++;
    }
    return { first: first, last: last, coverage: cnt / n, span: (last - first + 1) / n, breaks: gaps, mean: sum / (last - first + 1) };
  }
  /** ตรวจเส้นหลักทั้งสี่ → จุดควบคุม 5 จุดต่อเส้น (u, v) + ความมั่นใจ
      ถ้าหลักฐานไม่ถึงเกณฑ์ของตัวตรวจเอง (เส้นชีวิต/สมอง/หัวใจ: conf < LINE_MIN_CONF = ระดับ "ไม่ชัด" บนปุ่มเลือกเส้น;
      เส้นวาสนา: coverage < 0.3 หรือ span < 0.35) เส้นนั้นได้สถานะ "ไม่ชัดในภาพนี้": present = false, unclear = true
      ไม่วาดเป็นเส้นที่ตรวจพบ ไม่นำไปอ่าน และไม่สร้างเส้นแทนจากแม่แบบ (owner decision 163 ก, 2026-11-19)
      cp ของเส้นที่ไม่ชัด = จุดแม่แบบ ใช้เป็นจุดเริ่มให้ผู้ใช้ลากวางเองเท่านั้น
      opt.honest (palm v2, owner order 2026-11-19; ใช้เมื่อ LENSIQ_PALM_V2 เปิด): ไม่บังคับ present และไม่ยึดจุดเริ่ม/ความยาวขั้นต่ำ
      ทุกเส้นใช้เกณฑ์เดียวกับเส้นวาสนา เส้นที่ไม่ผ่านได้ notFound = true (ไม่พบในภาพ ≠ มือไม่มีเส้น) · ค่าเริ่มต้น = สถานะ "ไม่ชัด" ข้างบน */
  var LINE_MIN_CONF = 0.3;
  /** a finger stroke (canonical px) snapped to crease evidence within radiusPx; where the photo shows no crease the stroke stays */
  function snapTrace(R, pathPx, radiusPx) {
    var tr = traceAlong(R, pathPx, radiusPx, { n: 24 }), base = resample(spline(pathPx, 80), 24);
    return tr.path.map(function (q, i) { return tr.strength[i] >= TRACE.thr ? q : base[i]; });
  }
  function detectLines(R, F, opt) {
    var honest = !!(opt && opt.honest);
    var out = {};
    LINE_IDS.forEach(function (id) {
      var T = TEMPLATES[id], tplPx = T.pts.map(F.uvToPx);
      var bandPx = T.band * F.opt.s;
      var tr = traceAlong(R, tplPx, bandPx, { n: 40 });
      var st = analyzeStrength(tr.strength);
      var N = tr.path.length, a, b, conf = round(clamp(st.coverage * 1.3, 0, 1), 2), auto = { coverage: round(st.coverage, 3), breaks: st.breaks, mean: round(st.mean, 3), conf: conf };
      var present = st.first >= 0 && (honest || id === "fate" ? st.coverage >= 0.3 && st.span >= 0.35 : conf >= LINE_MIN_CONF);
      if (honest) { a = st.first < 0 ? 0 : st.first; b = st.last < 0 ? N - 1 : st.last; } // palm v2: every line uses the fate rule; a failed line is notFound
      else if (!present) { out[id] = { cp: T.pts.map(function (q) { return [q[0], q[1]]; }), present: false, unclear: true, auto: auto }; return; }
      // เส้นชีวิต/สมอง/หัวใจที่ตรวจพบ: จุดเริ่มยึดตามแม่แบบ (ขอบมือมักจาง) และยาวอย่างน้อยครึ่งแม่แบบ; เส้นวาสนา: ช่วงที่พบจริง
      else if (id === "fate") { a = st.first; b = st.last; } else { a = Math.min(st.first, Math.round(N * (id === "heart" ? 0.2 : 0.15))); b = Math.max(st.last, Math.round(N * 0.5)); }
      var seg = tr.path.slice(a, b + 1);
      if (seg.length < 2) seg = tr.path;
      var cp = resample(seg, 5).map(function (p) { var q = F.pxToUV(p); return [round(q[0], 4), round(q[1], 4)]; });
      out[id] = honest ? { cp: cp, present: present, notFound: !present, auto: auto } : { cp: cp, present: true, auto: auto };
    });
    return out;
  }

  /* ================= วัดค่าจากเส้น (หลังผู้ใช้ปรับแล้ว) ================= */
  /** ความยาว/ความโค้งในหน่วย "ความกว้างฝ่ามือ" (u = 1 = ระยะโคนนิ้วชี้→ก้อย, v ปรับด้วยสัดส่วนฝ่ามือ asp) */
  function measureLine(id, cp, asp, R, F) {
    var phys = function (q) { return [q[0], q[1] * asp]; };
    var sp = spline(cp, 60), ph = sp.map(phys), len = 0;
    for (var i = 1; i < ph.length; i++) len += dist(ph[i - 1], ph[i]);
    var c0 = ph[0], c1 = ph[ph.length - 1], chord = dist(c0, c1) || 1e-6, dev = 0;
    ph.forEach(function (p) { var d = Math.abs((c1[0] - c0[0]) * (c0[1] - p[1]) - (c0[0] - p[0]) * (c1[1] - c0[1])) / chord; if (d > dev) dev = d; });
    var depth = null, breaks = 0;
    if (R && F) {
      var str = resample(sp.map(F.uvToPx), 40).map(function (p) { return sample(R, p[0], p[1]); });
      var srt = str.slice().sort(function (a, b) { return a - b; });
      depth = srt[Math.floor(srt.length * 0.5)];
      var g = 0;
      str.forEach(function (v) { if (v < TRACE.thr * 0.6) g++; else { if (g >= TRACE.gapMin) breaks++; g = 0; } });
    }
    var maxU = Math.max.apply(null, sp.map(function (p) { return p[0]; })), minU = Math.min.apply(null, sp.map(function (p) { return p[0]; }));
    return { length: len, curv: dev / chord, start: cp[0], end: cp[cp.length - 1], maxU: maxU, minU: minU, depth: depth, breaks: breaks, sp: sp };
  }
  var LT = { deep: 0.42, faint: 0.2, lifeWide: 0.34, lifeLong: 0.86, joined: 0.09, headStraight: 13, headSloping: 27, headLong: 0.8, headShort: 0.56,
    heartIndex: 0.06, heartBetween: 0.24, heartCurved: 0.07, fateLong: 0.28 };
  function depthCat(d) { return d == null ? null : d >= LT.deep ? "deep" : d < LT.faint ? "faint" : "medium"; }
  /** จัดหมวดเส้นทั้งหมด: lines = {id: {cp, present, unclear}} — เส้นที่ไม่ชัด (present false) ไม่ถูกวัดและไม่ถูกอ่าน */
  function classifyLines(lines, asp, R, F) {
    var M = {}, C = {};
    // a line "not found in the photo" (v2 honest mode) or unclear is neither measured nor read; it is not "absent" either
    LINE_IDS.forEach(function (id) { if (lineRead(lines[id]) && !lines[id].notFound) M[id] = measureLine(id, lines[id].cp, asp, R, F); });
    var L = M.life, H = M.head, Ht = M.heart, Ft = M.fate;
    if (L) {
      var lcats = [L.maxU >= LT.lifeWide ? "wide" : "close", L.end[1] >= LT.lifeLong ? "long" : "short"];
      var ld = depthCat(L.depth); if (ld === "deep" || ld === "faint") lcats.push(ld);
      if (L.breaks > 0) lcats.push("breaks");
      if (H) lcats.push(dist([L.start[0], L.start[1] * asp], [H.start[0], H.start[1] * asp]) < LT.joined ? "joined" : "separate");
      C.life = lcats;
    }
    if (H) {
      var ang = Math.atan2((H.end[1] - H.start[1]) * asp, Math.abs(H.end[0] - H.start[0]) || 1e-6) * 180 / Math.PI;
      H.angle = ang;
      var hc = [ang < LT.headStraight ? "straight" : ang < LT.headSloping ? "gentle" : "sloping", H.end[0] >= LT.headLong ? "long" : H.end[0] < LT.headShort ? "short" : "medium"];
      var hd = depthCat(H.depth); if (hd === "deep" || hd === "faint") hc.push(hd);
      if (H.breaks > 0) hc.push("breaks");
      C.head = hc;
    }
    if (Ht) {
      // ปลายด้านนิ้วชี้ = จุดที่ u น้อยที่สุด
      var eu = Ht.minU;
      var tc = [eu < LT.heartIndex ? "endIndex" : eu < LT.heartBetween ? "endBetween" : "endMiddle", Ht.curv >= LT.heartCurved ? "curved" : "straight"];
      var td = depthCat(Ht.depth); if (td === "deep" || td === "faint") tc.push(td);
      if (Ht.breaks > 0) tc.push("breaks");
      C.heart = tc;
    }
    if (fateUserNone(lines.fate)) C.fate = ["absent"];
    else if (Ft) {
      var bot = Ft.start[1] >= Ft.end[1] ? Ft.start : Ft.end, top = bot === Ft.start ? Ft.end : Ft.start;
      var fc = [bot[1] < 0.72 ? "fromMiddle" : bot[0] < 0.33 ? "fromLife" : bot[0] > 0.62 ? "fromMoon" : "fromWrist"];
      if (top[1] <= LT.fateLong) fc.push("long");
      if (depthCat(Ft.depth) === "deep") fc.push("deep");
      if (Ft.breaks > 0) fc.push("breaks");
      C.fate = fc;
    }
    return { m: M, cats: C };
  }

  /* ================= สร้างคำอ่าน ================= */
  function buildReading(o) {
    var E = KB.elements[o.el.top.id], second = KB.elements[o.el.second.id];
    var C = o.lc.cats, minor = o.minor || {}, mounts = o.mounts || [];
    var has = function (id, c) { return (C[id] || []).indexOf(c) >= 0; };
    var lineRows = LINE_IDS.filter(function (id) { return C[id]; }).map(function (id) {
      var def = KB.lines[id];
      return { id: id, th: def.th, cn: def.cn, color: def.color, about: def.about, items: C[id].map(function (c) { return { cat: c, label: def.cats[c].label, meaning: def.cats[c].meaning }; }) };
    });
    var fc = fingerCat(o.hm), tcat = thumbCat(o.hm);
    var S = KB.summary;
    var pers = [E.personality];
    if (has("head", "sloping")) pers.push(KB.lines.head.cats.sloping.meaning);
    else if (has("head", "straight")) pers.push(KB.lines.head.cats.straight.meaning);
    if (has("life", "wide")) pers.push(KB.lines.life.cats.wide.meaning);
    pers.push(KB.fingers[fc].meaning);
    var work = [E.work];
    if (has("head", "straight")) work.push(S.work["head.straight"]);
    else if (has("head", "sloping")) work.push(S.work["head.sloping"]); else if (has("head", "gentle")) work.push(S.work["head.gentle"]);
    if (C.fate) work.push(has("fate", "absent") ? S.work["fate.absent"] : S.work["fate.present"]);
    var money = [E.money];
    if (has("head", "long")) money.push(S.money["head.long"]); else if (has("head", "short")) money.push(S.money["head.short"]);
    if (minor.money === true) money.push(S.money["minor.money"]);
    if (minor.sun === true) money.push(S.money["minor.sun"]);
    var love = [E.love];
    if (has("heart", "curved")) love.push(S.love["heart.curved"]); else if (has("heart", "straight")) love.push(S.love["heart.straight"]);
    if (minor.marriage === true) love.push(S.love["minor.marriage"]);
    var minorRows = Object.keys(KB.minor).filter(function (k) { return minor[k] === true || minor[k] === false; }).map(function (k) {
      var d = KB.minor[k]; return { id: k, th: d.th, seen: minor[k], meaning: minor[k] ? d.yes : d.no };
    });
    var mountRows = mounts.filter(function (k) { return KB.mounts[k]; }).map(function (k) { var d = KB.mounts[k]; return { id: k, th: d.th, meaning: d.meaning }; });
    var tips = [E.tip];
    if (mountRows.length) tips.push("จุดเด่นของคุณอยู่ที่" + mountRows[0].th + " — " + mountRows[0].meaning + " ลองใช้พลังด้านนี้ให้เต็มที่");
    tips.push(KB.generalTips[(o.seed || 0) % KB.generalTips.length]);
    var side = o.isDominant == null ? null : (o.isDominant ? KB.sides.dominant : KB.sides.other);
    var ta = thumbAngleCat(o.hm), pk = pinkyCat(o.hm), fd = fingerDom(o.hm), spc = spreadCat(o.hm);
    var est = o.est ? o.est.ranked.map(function (r) { var d = KB.mounts[r.id], bg = KB.bagua[KB.mountBagua[r.id]];
      return { id: r.id, th: d.th, under: d.under, level: r.level, top: o.est.top.indexOf(r.id) >= 0,
        meaning: d.meaning, bagua: bg ? { id: KB.mountBagua[r.id], th: bg.th, cn: bg.cn, theme: bg.theme } : null }; }) : [];
    return {
      thumbAngle: ta === "na" ? null : { cat: ta, label: KB.thumbAngle[ta].label, meaning: KB.thumbAngle[ta].meaning },
      pinky: { cat: pk, label: KB.pinky[pk].label, meaning: KB.pinky[pk].meaning },
      fingerDom: { cat: fd.id, label: KB.fingerDom[fd.id].label, planet: KB.fingerDom[fd.id].planet, meaning: KB.fingerDom[fd.id].meaning },
      spread: spc === "na" ? null : { cat: spc, label: KB.spread[spc].label, meaning: KB.spread[spc].meaning },
      mountsEst: est,
      element: E, second: second, elementId: o.el.top.id, lines: lineRows,
      finger: { cat: fc, label: KB.fingers[fc].label, meaning: KB.fingers[fc].meaning },
      thumb: { cat: tcat, label: KB.thumb[tcat].label, meaning: KB.thumb[tcat].meaning },
      personality: pers.join(" "), work: work.join(" "), money: money.join(" "), love: love.join(" "),
      minor: minorRows, mounts: mountRows, tips: tips, colors: E.colors, side: side,
      highlights: [E.traits[0], C.head ? KB.lines.head.th + ": " + KB.lines.head.cats[C.head[0]].label : E.traits[1],
        C.heart ? KB.lines.heart.th + ": " + KB.lines.heart.cats[C.heart[0]].label : E.traits[2]]
    };
  }

  /** วิเคราะห์ครบชุด (หลังมีเส้นที่ผู้ใช้ยืนยันแล้ว) */
  function analyze(o) {
    var hm = measureHand(o.hand), el = handElement(hm);
    var lc = classifyLines(o.lines, o.F ? o.F.asp : hm.palmL / hm.palmW, o.R || null, o.F || null);
    var est = KB ? estimateMounts(hm, lc, o.R || null, o.F || null) : null;
    var reading = KB ? buildReading({ el: el, hm: hm, lc: lc, est: est, minor: o.minor, mounts: o.mounts, isDominant: o.isDominant, seed: o.seed }) : null;
    // เส้นที่ "ไม่ชัดในภาพนี้": แสดงสถานะเท่านั้น ไม่มีคำอ่าน
    var unclear = LINE_IDS.filter(function (id) { return o.lines[id] && !lineRead(o.lines[id]) && !fateUserNone(o.lines[id]); });
    return { hm: hm, el: el, lc: lc, mounts: est, side: o.side || null, reading: reading, unclear: unclear };
  }

  /** สถิติแบบไม่ระบุตัวตน (localStorage "palm-stats") — รับ/คืนออบเจ็กต์ ไม่แตะ storage เอง */
  function addStat(st, type, now) {
    st = st && typeof st === "object" ? st : {};
    var d = new Date(now || Date.now());
    var day = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    var out = { v: 1, total: (st.total || 0) + 1, types: Object.assign({ earth: 0, air: 0, fire: 0, water: 0 }, st.types || {}), days: Object.assign({}, st.days || {}) };
    out.types[type] = (out.types[type] || 0) + 1;
    out.days[day] = (out.days[day] || 0) + 1;
    return out;
  }

  /* ================= ข้อเท็จจริงสำหรับ FortuneAI (สัญญาข้อมูลใน fortune-ai.js) =================
     แปลงผล analyze() → facts { domain:"palm", topic, subject, headline, items[], extras }
     ความหมายมาจาก KB.interp (หลายสำนวนต่อหัวข้อ) evidence เติมค่าที่วัดได้จริงจาก KB.evidence
     strength 0..1 จากค่า z ของรูปมือ/ความชัดของเส้น/ข้อมูลที่ผู้ใช้ยืนยัน + เพิ่มให้หมวดที่ตรงหัวข้อที่เลือก
     opt = { topic, nickname, minor, mounts, side: "left"|"right", isDominant } */
  var TOPIC_IDS = ["overall", "love", "work", "money"];
  var fx = function (v, d) { return typeof v === "number" && isFinite(v) ? v.toFixed(d == null ? 2 : d) : "—"; };
  var tpl = function (s, vars) { return String(s || "").replace(/\{(\w+)\}/g, function (_, k) { return vars[k] == null ? "" : String(vars[k]); }); };
  var rel = function (zv, hi, lo) { var a = Math.abs(zv); return a < 0.5 ? "ใกล้ค่าทั่วไป" : (zv > 0 ? hi : lo) + (a >= 1.5 ? "กว่าค่าทั่วไปชัดเจน" : "กว่าค่าทั่วไป"); };
  /** ตัดคำออกตัวที่ขึ้นต้นสำนวน เพราะตัวเรียบเรียงเติมคำออกตัวเองอยู่แล้ว (กันซ้ำ "ว่ากันว่าว่ากันว่า") */
  var HEDGE_RE = new RegExp("^(?:ตามตำรา(?:ลายมือ(?:จีน|ญี่ปุ่น|ตะวันตก|ไทย)?|จีน|ญี่ปุ่น|ตะวันตก)?|ตามความเชื่อ(?:จีน|ไทย|ญี่ปุ่น)?|ว่ากันว่า|เชื่อกันว่า|" +
    "คนโบราณ(?:มอง|เชื่อ|ถือ)ว่า|หมอดู(?:ลายมือ)?(?:จีน|ญี่ปุ่น|ไทย|ตะวันตก)?(?:มอง|เชื่อ|ถือ)ว่า|ในศาสตร์ลายมือ(?:นั้น)?)\\s*");
  var unhedge = function (t) { var u = String(t).replace(HEDGE_RE, ""); return u.length >= 20 && u !== t ? u.replace(/^(?:ว่า|,)\s*/, "") : t; };
  var DEPTH_W = { deep: "ลึกชัด", faint: "บางเบา", medium: "ปานกลาง" };
  var SHAPE_Z = 0.5; // ตรงกับเกณฑ์ของ rel(): |z| < 0.5 = "ใกล้ค่าทั่วไป"
  function buildFacts(R, opt) {
    opt = opt || {};
    var I = (KB && KB.interp) || {}, EV = (KB && KB.evidence) || {}, hm = R.hm, el = R.el, C = R.lc.cats, M = R.lc.m, items = [];
    var topic = TOPIC_IDS.indexOf(opt.topic) >= 0 ? opt.topic : "overall";
    var add = function (id, group, label, evidence, strength, only) {
      var src = I[id]; if (!src) return;
      var meanings = {};
      Object.keys(src).forEach(function (t) { if (!only || only.indexOf(t) >= 0) meanings[t] = src[t].map(unhedge); });
      var tags = Object.keys(meanings); if (!tags.length) return;
      if (topic !== "overall" && meanings[topic]) strength += 0.15;
      items.push({ id: id, group: group, label: label, evidence: evidence || "", strength: Math.round(clamp(strength, 0.05, 1) * 100) / 100, tags: tags, meanings: meanings });
    };
    var E = KB.elements[el.top.id], E2 = KB.elements[el.second.id];
    add("element." + el.top.id, "ธาตุประจำมือ", "มือธาตุ" + E.th, tpl(EV.element, { palmRatio: fx(hm.palmRatio), fingerPct: fx(hm.fingerRatio * 100, 0) }), 0.6 + el.top.pct / 250);
    if (el.second.pct >= 15) add("element." + el.second.id, "ธาตุรอง", "ธาตุรองอย่างธาตุ" + E2.th, "ธาตุรอง " + el.second.pct + "%", 0.2 + el.second.pct / 300, ["personality", "social", "work"]);
    // รูปฝ่ามือ/นิ้ว: แยกเป็นข้อเฉพาะเมื่อค่าห่างค่าทั่วไปพอ (|z| ≥ SHAPE_Z) — ถ้าใกล้ค่าทั่วไป คำว่า "ทรงยาว/ทรงเหลี่ยม"
    // จะขัดกับหลักฐาน "ใกล้ค่าทั่วไป" (ธาตุประจำมือยังสรุปรูปมือไว้แล้ว)
    if (Math.abs(el.zp) >= SHAPE_Z) add("shape.palm." + el.palmShape, "รูปฝ่ามือ", el.palmShape === "long" ? "ฝ่ามือทรงยาว" : "ฝ่ามือทรงเหลี่ยม",
      tpl(EV["shape.palm"], { palmRatio: fx(hm.palmRatio), rel: rel(el.zp, "ยาว", "สั้น") }), clamp(0.22 + 0.14 * Math.abs(el.zp), 0.2, 0.7));
    if (Math.abs(el.zf) >= SHAPE_Z) add("shape.fingers." + el.fingerShape, "นิ้วมือ", el.fingerShape === "long" ? "นิ้วเรียวยาว" : "นิ้วสั้นกระชับ",
      tpl(EV["shape.fingers"], { fingerPct: fx(hm.fingerRatio * 100, 0), rel: rel(el.zf, "ยาว", "สั้น") }), clamp(0.22 + 0.14 * Math.abs(el.zf), 0.2, 0.7));
    if (opt.isDominant != null) {
      var sd = opt.isDominant ? "dominant" : "other";
      add("side." + sd, "มือที่อ่าน", KB.sides[sd].th, tpl(EV.side, { hand: opt.side === "left" ? "มือซ้าย" : "มือขวา", th: KB.sides[sd].th }), 0.3);
    }
    var BASE = { wide: 0.6, close: 0.55, long: 0.5, short: 0.45, straight: 0.62, gentle: 0.55, sloping: 0.66, medium: 0.4, endIndex: 0.64, endBetween: 0.58, endMiddle: 0.58, curved: 0.6,
      deep: 0.5, faint: 0.42, breaks: 0.44, joined: 0.46, separate: 0.46, absent: 0.38, fromWrist: 0.58, fromLife: 0.58, fromMoon: 0.6, fromMiddle: 0.55 };
    var pct = function (v) { return fx(v * 100, 0); };
    var lineEv = function (id, c, mm) {
      var th = KB.lines[id].th;
      if (c === "absent" || !mm) return "คุณระบุว่ามองไม่เห็นเส้นวาสนาชัด";
      if (c === "deep" || c === "faint") return mm.depth == null ? "" : "ความชัดของร่อง" + th + " " + fx(mm.depth) + " จาก 1 ถือว่า" + DEPTH_W[c];
      if (c === "breaks") return "พบช่วงขาดหรือเส้นต่อ " + mm.breaks + " ช่วงตามแนว" + th;
      if (id === "life" && (c === "wide" || c === "close")) return "เส้นชีวิตโค้งออกไปถึง " + pct(mm.maxU) + "% ของความกว้างฝ่ามือ";
      if (id === "life" && (c === "joined" || c === "separate") && M.head)
        return "จุดเริ่มเส้นชีวิตห่างจากเส้นสมอง " + pct(dist([mm.start[0], mm.start[1] * asp], [M.head.start[0], M.head.start[1] * asp])) + "% ของความกว้างฝ่ามือ";
      if (id === "head" && mm.angle != null && (c === "straight" || c === "gentle" || c === "sloping")) return "เส้นสมองลาดลง " + fx(mm.angle, 0) + " องศา";
      if (id === "heart" && /^end/.test(c)) return "ปลายเส้นหัวใจห่างจากขอบฝั่งนิ้วชี้ " + pct(Math.max(0, mm.minU)) + "% ของความกว้างฝ่ามือ";
      if (id === "heart") return "ความโค้งของเส้นหัวใจ " + pct(mm.curv) + "% ของช่วงเส้น";
      // ยาว/สั้น จัดจากตำแหน่งปลายเส้น จึงบอกตำแหน่งปลายเส้น (ไม่ใช่ "ยาว x เท่า" ซึ่งอ่านแล้วขัดกับหมวด "สั้น")
      if (id === "life" && (c === "long" || c === "short") && mm.end)
        return "ปลายเส้นชีวิตลงไปถึง " + pct(mm.end[1]) + "% ของความยาวฝ่ามือ ถือว่า" + (c === "long" ? "ลงไปลึกใกล้ข้อมือ" : "จบก่อนถึงข้อมือ");
      if (id === "head" && (c === "long" || c === "short" || c === "medium") && mm.end)
        return "ปลายเส้นสมองไปถึง " + pct(mm.end[0]) + "% ของความกว้างฝ่ามือ ถือว่า" + (c === "long" ? "ยาว" : c === "short" ? "สั้น" : "ยาวปานกลาง");
      if (id === "fate" && c === "long" && mm.start && mm.end) return "เส้นวาสนาขึ้นไปเกือบถึงโคนนิ้ว เหลือห่างเพียง " + pct(Math.min(mm.start[1], mm.end[1])) + "% ของความยาวฝ่ามือ";
      return "ความยาว" + th + " " + fx(mm.length) + " เท่าของความกว้างฝ่ามือ";
    };
    var asp = opt.asp || hm.palmL / hm.palmW;
    LINE_IDS.forEach(function (id) {
      if (!C[id]) return;
      var def = KB.lines[id], mm = M[id];
      C[id].forEach(function (c) {
        var cat = def.cats[c]; if (!cat) return;
        add(id + "." + c, def.th, def.th + "แบบ" + cat.label.replace(/^ปลายเส้น/, "").replace(/\//g, "หรือ"), lineEv(id, c, mm), BASE[c] == null ? 0.45 : BASE[c]);
      });
    });
    var fc = fingerCat(hm), tc = thumbCat(hm);
    add("finger." + fc, "นิ้วชี้กับนิ้วนาง", KB.fingers[fc].label, tpl(EV.finger, { indexPct: fx(hm.indexRing * 100, 0) }), fc === "equal" ? 0.32 : 0.48);
    if (tc !== "na") add("thumb." + tc, "นิ้วโป้ง", KB.thumb[tc].label, tpl(EV.thumb, { thumbPct: fx(hm.thumbRatio * 100, 0) }), tc === "medium" ? 0.3 : 0.46);
    var ta = thumbAngleCat(hm);
    if (ta !== "na") add("thumbangle." + ta, "มุมนิ้วโป้ง", KB.thumbAngle[ta].label, tpl(EV.thumbAngle, { deg: fx(hm.thumbAngle, 0) }), ta === "medium" ? 0.3 : 0.5);
    var pk = pinkyCat(hm);
    add("pinky." + pk, "นิ้วก้อย", KB.pinky[pk].label, tpl(EV.pinky, { pct: fx(hm.pinkyRing * 100, 0) }), pk === "medium" ? 0.26 : 0.46);
    var fdm = fingerDom(hm), FD = KB.fingerDom[fdm.id];
    add("fingerdom." + fdm.id, "นิ้วเด่น", FD.label,
      fdm.id === "balanced" ? "นิ้วทั้งสี่ยาวใกล้ค่าทั่วไป" : tpl(EV.fingerDom, { finger: FD.finger, pct: fx(hm.fingers[fdm.finger] * 100, 0), rel: rel(fdm.z, "ยาว", "สั้น") }),
      fdm.id === "balanced" ? 0.3 : clamp(0.36 + 0.08 * fdm.z, 0.36, 0.64));
    var spc = spreadCat(hm);
    if (spc !== "na") add("spread." + spc, "ระยะห่างนิ้ว", KB.spread[spc].label, tpl(EV.spread, { deg: fx(hm.spread, 0) }), spc === "medium" ? 0.24 : 0.42);
    var minor = opt.minor || {};
    Object.keys(KB.minor).forEach(function (k) {
      if (minor[k] !== true && minor[k] !== false) return;
      var d = KB.minor[k];
      add("minor." + k + "." + (minor[k] ? "yes" : "no"), "เส้นรอง", d.th.replace(/\s*\(.*\)/, "") + (minor[k] ? "ซึ่งเห็นชัด" : "ซึ่งยังไม่เด่น"),
        tpl(EV.minor, { th: d.th.replace(/\s*\(.*\)/, ""), seen: minor[k] ? "เห็นชัด" : "ยังไม่เห็นชัด" }), minor[k] ? 0.6 : 0.28);
    });
    // เนิน: ที่ผู้ใช้เลือก + ที่ประเมินจากภาพ (รหัสเดียวกัน รวมหลักฐาน) แล้วต่อด้วยตำแหน่งแปดทิศของเนินแรก ๆ
    var chosen = (opt.mounts || []).filter(function (k) { return KB.mounts[k]; }), est = R.mounts ? R.mounts.top : [];
    var mids = chosen.concat(est.filter(function (k) { return chosen.indexOf(k) < 0 && KB.mounts[k]; }));
    mids.forEach(function (k) {
      var d = KB.mounts[k], picked = chosen.indexOf(k) >= 0, e = est.indexOf(k) >= 0, lvl = R.mounts ? R.mounts.level[k] : null;
      var ev = [picked ? tpl(EV.mount, { th: d.th, under: d.under }) : "", e && lvl != null ? tpl(EV.mountEst, { th: d.th, level: lvl }) : ""].filter(Boolean).join(" · ");
      add("mount." + k, "เนินบนฝ่ามือ", d.th + (picked ? "อิ่มเด่น" : "ค่อนข้างเด่น"), ev, picked ? (e ? 0.62 : 0.55) : clamp(0.3 + (lvl || 50) / 400, 0.3, 0.52));
    });
    var palaces = [];
    mids.slice(0, 2).forEach(function (k) { var b = KB.mountBagua && KB.mountBagua[k]; if (b && palaces.indexOf(b) < 0 && I["bagua." + b]) palaces.push(b); });
    palaces.forEach(function (b, i) {
      var B = KB.bagua[b];
      add("bagua." + b, "ผังแปดทิศ", "ตำแหน่ง" + B.th, tpl(EV.bagua, { area: B.area, th: B.th + " " + B.cn }), i ? 0.3 : 0.38);
    });
    // โหมดดูทั้งสองมือ: มือที่สองได้หัวข้อ "เทียบสองมือ" ให้ตัวเรียบเรียงเล่าเชื่อมกับมือแรก
    if (opt.compare && opt.compare.first) {
      var cm = compareHands(opt.compare.first, R), sm = cm.similar ? "same" : "shift";
      add("compare." + sm, "เทียบสองมือ", cm.similar ? "สองมือคล้ายกัน" : "สองมือต่างกันอย่างน่าสนใจ",
        tpl(EV.compare, { a: opt.compare.sideA || "มือแรก", b: opt.compare.sideB || "มือที่สอง" }) + " เหมือนกัน " + cm.same + " จาก " + cm.total + " หัวข้อ", 0.66);
    }
    // short = ชื่อย่อที่ตัวเรียบเรียงใช้หลังเอ่ยชื่อเต็มครั้งแรก เช่น "เส้นหัวใจแบบค่อนข้างตรง" → "เส้นหัวใจ"
    items.forEach(function (it) {
      var sh = it.label.replace(/(แบบ|ซึ่ง|อิ่มเด่น|ค่อนข้าง|ยาวใกล้เคียง|ทรง|สั้นกระชับ|ยาวเรียว).*$/, "").trim();
      if (sh && sh !== it.label && sh.length >= 3) it.short = sh;
    });
    var subject = {}, nick = String(opt.nickname || "").replace(/[<>{}]/g, "").trim().slice(0, 24);
    if (nick) subject.nickname = nick;
    return {
      domain: "palm", topic: topic, subject: subject,
      headline: "มือธาตุ" + E.th + " " + el.top.pct + "% เสริมด้วยธาตุ" + E2.th,
      items: items,
      extras: { luckyColors: E.colors.map(function (c) { return c.name; }), tips: [E.tip] }
    };
  }

  /* ================= เนิน (ประเมินจากภาพ) + ผังแปดทิศ ================= */
  var MOUNT_IDS = ["jupiter", "saturn", "sun", "mercury", "venus", "moon", "mars"];
  /** คะแนนความเด่นของเนินทั้งเจ็ด: นิ้วที่ตรงกับเนิน (ตำราตะวันตก: นิ้วยาว ↔ เนินใต้นิ้วเด่น), รูปเส้นรอบเนิน
      (เส้นชีวิตโค้งกว้าง ↔ เนินศุกร์, เส้นสมองลาดลง ↔ เนินจันทร์, ช่องกลางมือกว้าง ↔ ที่ราบอังคาร) และความเรียบของผิวในภาพ (เส้นยิบน้อย = อิ่ม)
      คืน { ranked: [{id, score, level}], level: {id: 0..100}, top: [id…] (1–2 เนิน) } */
  function estimateMounts(hm, lc, R, F) {
    var z = fingerZ(hm), M = (lc && lc.m) || {}, sc = {};
    var tz = hm.thumbRatio == null ? 0 : (hm.thumbRatio - NORMS.thumb) / NORMS.thumbSd;
    var az = hm.thumbAngle == null ? 0 : (hm.thumbAngle - NORMS.thumbAngle) / NORMS.thumbAngleSd;
    var pz = (hm.pinkyRing - NORMS.pinkyRing) / NORMS.pinkyRingSd, zp = (hm.palmRatio - NORMS.palm) / NORMS.palmSd;
    sc.jupiter = z.index; sc.saturn = z.middle; sc.sun = z.ring; sc.mercury = 0.6 * z.pinky + 0.4 * pz;
    sc.venus = 0.4 * tz + (M.life ? clamp((M.life.maxU - 0.3) / 0.05, -2.5, 2.5) * 0.6 : 0);
    sc.moon = 0.3 * zp + (M.head && M.head.angle != null ? clamp((M.head.angle - 20) / 9, -2.5, 2.5) * 0.7 : 0);
    var gap = 0;
    if (M.head && M.heart) {
      var vAt = function (sp) { var b = sp[0]; sp.forEach(function (q) { if (Math.abs(q[0] - 0.5) < Math.abs(b[0] - 0.5)) b = q; }); return b[1]; };
      gap = clamp(((vAt(M.head.sp) - vAt(M.heart.sp)) - 0.24) / 0.07, -2.5, 2.5);
    }
    sc.mars = 0.35 * az + 0.25 * tz + 0.4 * gap;
    if (R && F) { // ความเรียบของผิว: ค่าตอบสนองเส้นเฉลี่ยรอบตำแหน่งเนิน (น้อย = เรียบ/อิ่ม) เทียบกับเนินอื่น
      var tex = {}, vals = [];
      MOUNT_IDS.forEach(function (k) {
        var c = KB && KB.mounts[k] ? KB.mounts[k].pos : [0.5, 0.5], s = 0, n = 0;
        for (var du = -0.08; du <= 0.081; du += 0.04) for (var dv = -0.06; dv <= 0.061; dv += 0.03) { var px = F.uvToPx([c[0] + du, c[1] + dv]); s += sample(R, px[0], px[1]); n++; }
        tex[k] = s / n; vals.push(tex[k]);
      });
      var mu = vals.reduce(function (a, b) { return a + b; }, 0) / vals.length, sd = Math.sqrt(vals.reduce(function (a, b) { return a + (b - mu) * (b - mu); }, 0) / vals.length) || 1;
      MOUNT_IDS.forEach(function (k) { sc[k] += 0.4 * clamp(-(tex[k] - mu) / sd, -2, 2); });
    }
    var level = {}, ranked = MOUNT_IDS.map(function (k) { var l = Math.round(100 * sigmoid(sc[k] * 0.9)); level[k] = l; return { id: k, score: round(sc[k], 3), level: l }; })
      .sort(function (a, b) { return b.score - a.score; });
    var top = ranked.filter(function (r) { return r.score >= 0.45; }).slice(0, 2).map(function (r) { return r.id; });
    if (!top.length) top = [ranked[0].id];
    return { ranked: ranked, level: level, top: top };
  }

  /* ================= เทียบสองมือ (ศักยภาพที่ติดตัว ↔ สิ่งที่สร้างขึ้นเอง) ================= */
  /** a = ผล analyze() ของมือที่ติดตัว (ไม่ถนัด), b = ของมือที่สร้างเอง (ถนัด) → แถวเทียบ + ร้อยละที่เหมือน */
  function compareHands(a, b) {
    var rows = [], lab = function (id, c) { return KB.lines[id] && KB.lines[id].cats[c] ? KB.lines[id].cats[c].label : c; };
    var push = function (key, th, va, vb, ta, tb) { rows.push({ key: key, th: th, a: ta, b: tb, same: va === vb }); };
    var ea = a.el.top.id, eb = b.el.top.id;
    push("element", "ธาตุประจำมือ", ea, eb, "ธาตุ" + KB.elements[ea].th, "ธาตุ" + KB.elements[eb].th);
    LINE_IDS.forEach(function (id) {
      var ca = (a.lc.cats[id] || [])[0], cb = (b.lc.cats[id] || [])[0];
      if (ca && cb) push(id, KB.lines[id].th, ca, cb, lab(id, ca), lab(id, cb));
    });
    var fa = fingerCat(a.hm), fb = fingerCat(b.hm);
    push("finger", "นิ้วชี้กับนิ้วนาง", fa, fb, KB.fingers[fa].label, KB.fingers[fb].label);
    var da = fingerDom(a.hm).id, db = fingerDom(b.hm).id;
    push("fingerDom", "นิ้วเด่น", da, db, KB.fingerDom[da].label, KB.fingerDom[db].label);
    var ta = thumbAngleCat(a.hm), tb = thumbAngleCat(b.hm);
    if (ta !== "na" && tb !== "na") push("thumbAngle", "มุมนิ้วโป้ง", ta, tb, KB.thumbAngle[ta].label, KB.thumbAngle[tb].label);
    var ma = a.mounts ? a.mounts.top[0] : null, mb = b.mounts ? b.mounts.top[0] : null;
    if (ma && mb) push("mount", "เนินที่เด่น", ma, mb, KB.mounts[ma].th, KB.mounts[mb].th);
    var same = rows.filter(function (r) { return r.same; }).length;
    return { rows: rows, same: same, total: rows.length, similarity: rows.length ? round(same / rows.length, 3) : 1, similar: rows.length ? same / rows.length >= 0.6 : true };
  }
  /** ย่อหน้าเทียบสองมือ (เชิงบวก) — opt = { sideA: "มือซ้าย", sideB: "มือขวา", seed } → { title, paragraphs, cmp } */
  function buildComparison(a, b, opt) {
    opt = opt || {};
    var C = KB.compare, cmp = compareHands(a, b), seed = (opt.seed || 0) >>> 0, k = 0;
    var pick = function (arr) { var v = arr[(seed + 7 * k++) % arr.length]; return v; };
    var A = opt.sideA || "มือที่ติดตัว", B = opt.sideB || "มือที่สร้างเอง";
    var V = { a: A, b: B };
    var P = [tpl(pick(C.intro), V)], el = cmp.rows[0];
    P.push(el.same ? tpl(pick(C.sameEl), { el: KB.elements[a.el.top.id].th }) : tpl(pick(C.diffEl), { a: A, b: B, elA: KB.elements[a.el.top.id].th, elB: KB.elements[b.el.top.id].th }));
    var lr = cmp.rows.filter(function (r) { return LINE_IDS.indexOf(r.key) >= 0; });
    var diff = lr.filter(function (r) { return !r.same; }).slice(0, 2), same = lr.filter(function (r) { return r.same; }).slice(0, diff.length ? 1 : 2);
    diff.forEach(function (r) { P.push(tpl(pick(C.diffLine), { line: r.th, a: A, b: B, ca: r.a.replace(/^ปลายเส้น/, ""), cb: r.b.replace(/^ปลายเส้น/, "") })); });
    same.forEach(function (r) { P.push(tpl(pick(C.sameLine), { line: r.th })); });
    var mr = cmp.rows.filter(function (r) { return r.key === "mount"; })[0];
    if (mr) P.push(mr.same ? tpl(pick(C.sameMounts), { ma: mr.a }) : tpl(pick(C.mounts), { ma: mr.a, mb: mr.b }));
    P.push(pick(C.closing));
    return { title: C.title, paragraphs: P, cmp: cmp };
  }

  return {
    buildFacts: buildFacts, TOPIC_IDS: TOPIC_IDS, TRACE: TRACE, LT: LT, MOUNT_IDS: MOUNT_IDS, estimateMounts: estimateMounts, compareHands: compareHands,
    buildComparison: buildComparison, grayFrom: grayFrom, gaussBlur: gaussBlur, localContrast: localContrast, ridgeFilter: ridgeFilter, skinMask: skinMask,
    sample: sample, traceAlong: traceAlong, analyzeStrength: analyzeStrength, detectLines: detectLines, LINE_MIN_CONF: LINE_MIN_CONF, snapTrace: snapTrace,
    measureLine: measureLine, classifyLines: classifyLines, buildReading: buildReading, analyze: analyze, addStat: addStat,
    /** PalmCore.setKB hands the reading tables over here too */
    setKB: function (k) { KB = k || KB; }
  };
  }
  if (typeof module !== "undefined" && module.exports) module.exports = make;
  else if (root.PalmCore && root.PalmCore.attach) root.PalmCore.attach(make);
})(typeof window !== "undefined" ? window : globalThis);
