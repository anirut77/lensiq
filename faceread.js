/* อ่านโหงวเฮ้ง — อ่านโหงวเฮ้งจากจุดบนใบหน้า 68 จุด (face-api) ตามความเชื่อ
   ประมวลผลในเบราว์เซอร์ทั้งหมด ไม่ส่งและไม่บันทึกภาพ
   ส่วนแรก (FRCore) เป็นฟังก์ชันล้วน ทดสอบใน Node ได้:  const FR = require("./faceread.js")
   ส่วนหลัง (UI) ทำงานเฉพาะในเบราว์เซอร์

   ดัชนีจุด 68 จุด (iBUG/dlib) ในภาพ: 0–16 กรอบหน้า (0 = ขอบซ้ายของภาพ, 8 = ปลายคาง), 17–21 คิ้วซ้ายภาพ, 22–26 คิ้วขวาภาพ,
   27–30 สันจมูก (30 = ปลายจมูก), 31–35 ฐานจมูก/ปีกจมูก (33 = กึ่งกลาง), 36–41 ตาซ้ายภาพ, 42–47 ตาขวาภาพ,
   48–59 ริมฝีปากนอก (48/54 = มุมปาก, 51 = ขอบบนกลาง, 57 = ขอบล่างกลาง), 60–67 ริมฝีปากใน (62 = บนใน, 66 = ล่างใน) */
(function (root) {
  "use strict";
  var KB = root.FR_KB || (typeof require === "function" ? require("./faceread-kb.js") : null), kb = function () { return KB || (KB = root.FR_KB || null); }; // kb(): faceread-kb.js may arrive after this file (S2, faceread-deps.js)
  var LQT = root.LQTrack || (typeof require === "function" ? require("./lensiq-track.js") : null);

  /* ================= เรขาคณิตพื้นฐาน ================= */
  var dist = function (a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  var mid = function (a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
  var meanPt = function (ps) { var x = 0, y = 0; ps.forEach(function (p) { x += p[0]; y += p[1]; }); return [x / ps.length, y / ps.length]; };
  var range = function (a, b) { var r = []; for (var i = a; i <= b; i++) r.push(i); return r; };
  var pick = function (pts, idx) { return idx.map(function (i) { return pts[i]; }); };
  /** มุม (องศา) ที่จุด b ระหว่าง a–b–c */
  function angleAt(a, b, c) {
    var v1 = [a[0] - b[0], a[1] - b[1]], v2 = [c[0] - b[0], c[1] - b[1]];
    var cos = (v1[0] * v2[0] + v1[1] * v2[1]) / (Math.hypot(v1[0], v1[1]) * Math.hypot(v2[0], v2[1]) || 1);
    return Math.acos(Math.max(-1, Math.min(1, cos))) * 180 / Math.PI;
  }
  var clamp = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };
  var round = function (v, d) { var k = Math.pow(10, d == null ? 2 : d); return Math.round(v * k) / k; };

  /** กรอบอ้างอิง: จุดกึ่งกลางระหว่างตา, มุมเอียง (roll), ระยะระหว่างรูม่านตา (IPD) */
  function frame(pts) {
    var L = meanPt(pick(pts, range(36, 41))), R = meanPt(pick(pts, range(42, 47)));
    var theta = Math.atan2(R[1] - L[1], R[0] - L[0]);
    return { c: mid(L, R), theta: theta, ipd: dist(L, R) || 1, eyeL: L, eyeR: R };
  }
  /** แปลงจุดภาพ → พิกัดมาตรฐาน (หมุนให้ตาอยู่แนวนอน, หน่วย = IPD, จุดกำเนิด = กึ่งกลางระหว่างตา, y ชี้ลง) */
  function toAligned(F, p) {
    var dx = p[0] - F.c[0], dy = p[1] - F.c[1], c = Math.cos(-F.theta), s = Math.sin(-F.theta);
    return [(dx * c - dy * s) / F.ipd, (dx * s + dy * c) / F.ipd];
  }
  function toImage(F, q) {
    var x = q[0] * F.ipd, y = q[1] * F.ipd, c = Math.cos(F.theta), s = Math.sin(F.theta);
    return [x * c - y * s + F.c[0], x * s + y * c + F.c[1]];
  }
  function align(pts) { var F = frame(pts); return { F: F, a: pts.map(function (p) { return toAligned(F, p); }) }; }

  /** ท่าศีรษะ: roll (องศา), yaw (−1..1 ประมาณจากความไม่สมมาตรของระยะปลายจมูกถึงขอบหน้าสองข้าง) */
  function headPose(pts) {
    var A = align(pts), a = A.a;
    var dl = Math.abs(a[30][0] - (a[0][0] + a[1][0] + a[2][0]) / 3), dr = Math.abs((a[14][0] + a[15][0] + a[16][0]) / 3 - a[30][0]);
    return { roll: A.F.theta * 180 / Math.PI, yaw: (dl - dr) / (dl + dr || 1) };
  }

  /** เฉลี่ยจุดจากหลายเฟรม (ตัดเฟรมที่เบี่ยงจากค่ามัธยฐานมากที่สุด 20% ออก) */
  function averageLandmarks(list) {
    if (!list.length) return null;
    if (list.length === 1) return list[0].map(function (p) { return p.slice(); });
    var n = list[0].length;
    var med = range(0, n - 1).map(function (i) {
      var xs = list.map(function (l) { return l[i][0]; }).sort(function (a, b) { return a - b; });
      var ys = list.map(function (l) { return l[i][1]; }).sort(function (a, b) { return a - b; });
      var m = Math.floor(xs.length / 2); return [xs[m], ys[m]];
    });
    var scored = list.map(function (l) { var e = 0; for (var i = 0; i < n; i++) e += dist(l[i], med[i]); return { l: l, e: e }; })
      .sort(function (a, b) { return a.e - b.e; });
    var keep = scored.slice(0, Math.max(1, Math.ceil(scored.length * 0.8))).map(function (s) { return s.l; });
    return range(0, n - 1).map(function (i) { return meanPt(keep.map(function (l) { return l[i]; })); });
  }

  /* ================= แนวผม (ไม่มีในจุด 68 จุด) =================
     สุ่มสีผิวหน้าผากเหนือหว่างคิ้ว (YCbCr) แล้วไล่ขึ้นตามแนวตั้งฉากกับแนวตา
     จนแถบตัวอย่างมีสัดส่วนพิกเซลที่คล้ายผิวต่ำกว่า 45% ติดกัน 4 แถว = แนวผม
     ตรวจความสมเหตุสมผล: ความสูงหน้าผาก (คิ้ว→แนวผม) ต้องอยู่ 0.65–1.45 เท่าของส่วนกลาง (คิ้ว→ฐานจมูก)
     ถ้าไม่ผ่าน (หน้าม้า หมวก ศีรษะล้าน แสงไม่พอ) ใช้ค่ามาตรฐาน = ส่วนกลาง × 0.81 (มัธยฐานของชุดสอบเทียบ n=25) และระบุว่า "ประมาณการ" */
  var HAIR = { minRatio: 0.65, maxRatio: 1.45, fallbackRatio: 0.81, skinFrac: 0.45, run: 4, dC: 11, dY: 48 };
  function ycc(d, i) {
    var r = d[i], g = d[i + 1], b = d[i + 2];
    return [0.299 * r + 0.587 * g + 0.114 * b, 128 - 0.168736 * r - 0.331264 * g + 0.5 * b, 128 + 0.5 * r - 0.418688 * g - 0.081312 * b];
  }
  function samplePx(img, x, y) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= img.width || y >= img.height) return null;
    return ycc(img.data, (y * img.width + x) * 4);
  }
  function estimateHairline(img, pts) {
    var A = align(pts), F = A.F, a = A.a;
    var browY = meanPt(pick(a, range(17, 26)))[1], middle = a[33][1] - browY;
    var fallback = function (reason) {
      return { point: toImage(F, [a[27][0], browY - middle * HAIR.fallbackRatio]), upper: middle * HAIR.fallbackRatio, estimated: true, reason: reason };
    };
    if (!img || !img.data) return fallback("ไม่มีข้อมูลภาพ");
    var cx = (a[21][0] + a[22][0]) / 2, step = 1 / F.ipd; // 1 พิกเซลในหน่วย IPD
    // สีผิวอ้างอิง: บริเวณเหนือหว่างคิ้ว 0.12–0.3 IPD
    var ref = [], s, t, k;
    for (t = 0.12; t <= 0.3; t += 0.03) for (k = -0.2; k <= 0.2; k += 0.05) {
      var p = toImage(F, [cx + k, browY - t]); s = samplePx(img, p[0], p[1]); if (s) ref.push(s);
    }
    if (ref.length < 10) return fallback("ภาพไม่ครอบคลุมหน้าผาก");
    var r0 = [0, 1, 2].map(function (j) { return ref.reduce(function (q, v) { return q + v[j]; }, 0) / ref.length; });
    // ผิวทั่วไปมี Cb≈77–127, Cr≈133–173 ถ้าบริเวณนี้ไม่ใช่ผิว (เช่น หน้าม้าปิด) ใช้ค่ามาตรฐาน
    if (r0[1] < 70 || r0[1] > 135 || r0[2] < 128 || r0[2] > 180) return fallback("หน้าผากถูกปิดหรือแสงไม่พอ");
    var low = 0;
    for (t = 0.3; t < middle * HAIR.maxRatio + 0.2; t += step) {
      var hit = 0, tot = 0;
      for (k = -0.3; k <= 0.3001; k += 0.06) {
        var q = toImage(F, [cx + k, browY - t]); s = samplePx(img, q[0], q[1]);
        if (!s) { tot = 0; break; }
        tot++;
        if (Math.abs(s[1] - r0[1]) < HAIR.dC && Math.abs(s[2] - r0[2]) < HAIR.dC && Math.abs(s[0] - r0[0]) < HAIR.dY) hit++;
      }
      if (!tot) return fallback("แนวผมอยู่นอกภาพ");
      if (hit / tot < HAIR.skinFrac) { if (++low >= HAIR.run) { var up = t - (HAIR.run - 1) * step; return check(up); } }
      else low = 0;
    }
    return fallback("ไม่พบขอบแนวผม");
    function check(up) {
      var ratio = up / middle;
      if (ratio < HAIR.minRatio || ratio > HAIR.maxRatio) return fallback("ตำแหน่งที่พบไม่สมเหตุสมผล");
      return { point: toImage(F, [cx, browY - up]), upper: up, estimated: false, reason: "พบขอบผิว→ผม" };
    }
  }

  /* ================= การวัด ================= */
  /** คืนค่าสัดส่วนทั้งหมด (หน่วย IPD หรือไม่มีหน่วย) — hair = ผลจาก estimateHairline (ถ้ามี) */
  function measure(pts, hair) {
    var A = align(pts), a = A.a, F = A.F;
    var eyeW = (dist(a[36], a[39]) + dist(a[42], a[45])) / 2;
    var eyeH = (dist(a[37], a[41]) + dist(a[38], a[40]) + dist(a[43], a[47]) + dist(a[44], a[46])) / 4;
    var innerEye = dist(a[39], a[42]);
    var browY = meanPt(pick(a, range(17, 26)))[1];
    var middle = a[33][1] - browY, lower = a[8][1] - a[33][1];
    var upper, upperEst;
    if (hair && hair.point && !hair.estimated) { upper = browY - toAligned(F, hair.point)[1]; upperEst = false; }
    else { upper = middle * HAIR.fallbackRatio; upperEst = true; }
    var total = upper + middle + lower;
    var fullW = dist(a[0], a[16]), cheekW = dist(a[1], a[15]), jawW = dist(a[4], a[12]), chinW = dist(a[6], a[10]), browSpan = dist(a[17], a[26]);
    var mouthW = dist(a[48], a[54]);
    var lipC = mid(a[62], a[66]), corners = mid(a[48], a[54]);
    var pose = headPose(pts);
    // ----- ค่าเสริมสำหรับสิบสองวัง / ห้าภูเขา / ชนิดอวัยวะ -----
    var mx = (a[27][0] + a[30][0] + a[33][0] + a[8][0]) / 4; // แนวกึ่งกลางหน้า
    var half = function (i) { return Math.abs(a[i][0] - mx); };
    var cheekL = ((half(1) + half(2)) / 2) / (((half(4) + half(5)) / 2) || 1e-6);   // โหนกแก้มฝั่งซ้ายภาพ ÷ กรามฝั่งเดียวกัน
    var cheekR = ((half(15) + half(14)) / 2) / (((half(12) + half(11)) / 2) || 1e-6);
    var arch = function (h, idx, t) { // ความโก่งของคิ้ว: จุดที่สูงเหนือเส้นตรงหัวคิ้ว→หางคิ้วมากที่สุด ÷ ความยาวคิ้ว
      var A = a[h], B = a[t], best = 0, dx = (B[0] - A[0]) || 1e-6;
      idx.forEach(function (i) { var yc = A[1] + (B[1] - A[1]) * (a[i][0] - A[0]) / dx; best = Math.max(best, yc - a[i][1]); });
      return best / (dist(A, B) || 1e-6);
    };
    var eyeWL = dist(a[36], a[39]), eyeWR = dist(a[42], a[45]);
    return {
      ipdPx: F.ipd, roll: pose.roll, yaw: pose.yaw,
      upper: upper, middle: middle, lower: lower, upperEstimated: upperEst,
      upperShare: upper / total, middleShare: middle / total, lowerShare: lower / total, mlRatio: middle / (lower || 1),
      lengthRatio: total / fullW,             // ความยาวหน้า (แนวผม→คาง) / ความกว้างหน้า (0–16)
      jawRatio: jawW / cheekW,                // ความกว้างกราม (4–12) / ความกว้างโหนกแก้ม (1–15)
      foreheadRatio: browSpan / jawW,         // ช่วงคิ้ว (17–26) แทนความกว้างหน้าผาก / กราม
      chinWidth: chinW / cheekW,              // ความกว้างคาง (6–10) / โหนกแก้ม
      chinAngle: angleAt(a[6], a[8], a[10]),  // มุมที่ปลายคาง ยิ่งน้อยยิ่งแหลม
      jawCorner: (angleAt(a[2], a[4], a[6]) + angleAt(a[10], a[12], a[14])) / 2, // มุมกราม ยิ่งน้อยยิ่งเหลี่ยม
      browEye: ((dist(a[17], a[21]) + dist(a[22], a[26])) / 2) / eyeW, // ความยาวคิ้ว / ความยาวตา
      browGap: (((a[37][1] + a[38][1]) / 2 - (a[19][1] + a[20][1]) / 2) + ((a[43][1] + a[44][1]) / 2 - (a[23][1] + a[24][1]) / 2)) / 2, // คิ้ว→เปลือกตาบน (IPD)
      browRise: ((a[21][1] - a[17][1]) + (a[22][1] - a[26][1])) / 2, // หางคิ้วสูงกว่าหัวคิ้ว (+) (IPD)
      interBrow: dist(a[21], a[22]) / eyeW,   // หว่างคิ้ว (อิ้นตึ๊ง) / ความยาวตา
      eyeAspect: eyeW / (eyeH || 1e-6),       // ความยาวตา / ความสูงตา
      eyeGap: innerEye / eyeW,                // หัวตาถึงหัวตา / ความยาวตา (ทั่วไป ≈ 1)
      noseLen: dist(a[27], a[33]),            // ความยาวจมูก 27→33 (IPD)
      alarWidth: dist(a[31], a[35]) / innerEye, // ฐานจมูก 31–35 / ระยะหัวตา
      philtrum: dist(a[33], a[51]),           // ร่องใต้จมูก 33→51 (IPD)
      philtrumShare: dist(a[33], a[51]) / (lower || 1),
      mouthW: mouthW,                         // ความกว้างปาก 48–54 (IPD)
      lipUpper: dist(a[51], a[62]), lipLower: dist(a[66], a[57]),
      lipTotal: dist(a[51], a[62]) + dist(a[66], a[57]),
      mouthTilt: (lipC[1] - corners[1]) / mouthW, // มุมปากสูงกว่ากึ่งกลางปาก (+) = ยกขึ้น
      // ----- ค่าเสริม -----
      cheekL: cheekL, cheekR: cheekR, cheekProm: (cheekL + cheekR) / 2,               // ห้าภูเขา: โหนกแก้ม (1–2 / 14–15) เทียบกราม (4–5 / 11–12)
      browArch: (arch(21, [18, 19, 20], 17) + arch(22, [23, 24, 25], 26)) / 2,       // ความโก่งคิ้ว
      eyeTilt: ((a[39][1] - a[36][1]) + (a[42][1] - a[45][1])) / 2 / eyeW,           // หางตาสูงกว่าหัวตา (+)
      underEye: (a[31][1] + a[35][1]) / 2 - (a[40][1] + a[41][1] + a[46][1] + a[47][1]) / 4, // ใต้ตา→ปีกจมูก (IPD) — วังบุตร
      templeW: ((a[36][0] - a[0][0]) + (a[16][0] - a[45][0])) / 2,                  // หางตา→ขอบหน้า (IPD) — วังคู่ครอง
      noseBridge: dist(a[27], a[30]) / (middle || 1),                               // สันจมูก 27→30 ÷ ส่วนกลาง — วังพลังกาย
      foreheadH: upper / (middle || 1),                                             // ความสูงหน้าผาก ÷ ส่วนกลาง — วังการงาน
      templeSpan: browSpan / (fullW || 1),                                          // ช่วงคิ้ว ÷ ความกว้างหน้า — วังวาสนา
      browAsym: Math.abs((a[19][1] + a[20][1]) / 2 - (a[23][1] + a[24][1]) / 2),     // ระดับคิ้วซ้าย–ขวาต่างกัน (IPD) — วังบุพการี
      jawLowW: dist(a[5], a[11]) / cheekW,                                          // คางส่วนข้าง 5–11 ÷ โหนกแก้ม — วังบริวาร
      lipRatio: dist(a[51], a[62]) / (dist(a[66], a[57]) || 1e-6),                  // ริมฝีปากบน ÷ ล่าง
      mouthAsym: Math.abs(a[48][1] - a[54][1]) / mouthW,
      alarAsym: Math.abs(dist(a[33], a[31]) - dist(a[33], a[35])) / (dist(a[31], a[35]) || 1e-6),
      eyeAsym: Math.abs(eyeWL - eyeWR) / eyeW
    };
  }

  /* ================= ค่าอ้างอิง (NORMS) — สอบเทียบด้วย pipeline ของหน้านี้เอง =================
     ที่มา: ภาพหน้าตรงทางการของเจ้าหน้าที่รัฐบาลสหรัฐฯ (สาธารณสมบัติ, Wikimedia Commons) 39 ภาพ
       หลากหลายเชื้อสาย: เอเชียตะวันออก/ตะวันออกเฉียงใต้ 15 (รวมผู้มีเชื้อสายไทย 1), เอเชียใต้ 5, ละตินอเมริกา 5,
       แอฟริกัน 4, ยุโรป 8, ชนพื้นเมืองอเมริกัน 1, หญิง 17 / ชาย 22
     ขั้นตอน: อัปโหลดเข้า faceread.html ใน headless Chrome (WASM, ไม่ใช้ WebGL) → เก็บค่า measure() ของแต่ละภาพ
       ตัดภาพที่ไม่ผ่านตรวจคุณภาพ (หันข้าง/เอียง) ออก 6 ภาพ เหลือ n = 33
       ค่าที่ขึ้นกับแนวผม (lengthRatio, *Share, foreheadH) ใช้เฉพาะภาพที่ตรวจพบแนวผม n = 25
     รูปแบบ [มัธยฐาน, IQR/1.349] (ค่าเบี่ยงเบนแบบทนค่าผิดปกติ) แล้วแปลงเป็นค่า z = (x − มัธยฐาน) / ค่าเบี่ยงเบน
     หมายเหตุ: จุด 68 จุดของ face-api ถูกดึงเข้าหารูปหน้าเฉลี่ยค่อนข้างมาก ค่าเบี่ยงเบนของกรอบหน้าจึงแคบ
     ตัวอย่างยังเล็กและเป็นภาพถ่ายสตูดิโอ ไม่ใช่ค่าประชากร — เป็นค่าตั้งต้นตามความเชื่อเท่านั้น */
  var NORMS = {
    lengthRatio: [1.324, 0.063], jawRatio: [0.837, 0.0066], foreheadRatio: [0.963, 0.0197], chinWidth: [0.537, 0.0065],
    chinAngle: [134.2, 6.95], jawCorner: [153.2, 1.72], lowerShare: [0.359, 0.0145], upperShare: [0.286, 0.0183], middleShare: [0.356, 0.0233],
    mlRatio: [1.002, 0.081],
    browEye: [1.652, 0.0375], browGap: [0.309, 0.0289], browRise: [-0.063, 0.0263], browArch: [0.163, 0.0166], interBrow: [1.526, 0.0405],
    eyeAspect: [3.509, 0.175], eyeGap: [1.612, 0.0144], eyeTilt: [0.0587, 0.0214], underEye: [0.639, 0.0437], templeW: [0.471, 0.0241],
    noseLen: [0.723, 0.0347], alarWidth: [0.661, 0.0251], noseBridge: [0.539, 0.022], philtrumShare: [0.176, 0.017],
    mouthW: [0.973, 0.0633], lipTotal: [0.209, 0.016], lipRatio: [0.539, 0.0574], mouthTilt: [0.073, 0.0439],
    cheekProm: [1.276, 0.0108], cheekL: [1.279, 0.0188], cheekR: [1.278, 0.0172], foreheadH: [0.81, 0.102], templeSpan: [0.789, 0.01],
    jawLowW: [0.701, 0.0091], browAsym: [0.0037, 0.0038], mouthAsym: [0.0104, 0.0077], alarAsym: [0.018, 0.0148], eyeAsym: [0.0229, 0.0191]
  };
  /** ค่า z ของค่าที่วัด k (หรือค่า v ที่ส่งมา) เทียบ NORMS ตัดที่ ±2.5 */
  var zOf = function (k, v) { var n = NORMS[k]; return clamp((v - n[0]) / n[1], -2.5, 2.5); };
  var z = function (m, k) { return zOf(k, m[k]); };

  /* ================= เกณฑ์จัดหมวด (แก้ไขได้) =================
     ค่าดิบตั้งจากเปอร์เซ็นไทล์ของชุดสอบเทียบ (ประมาณ P25/P75 หรือ P10/P90) ส่วนชนิดอวัยวะใช้ค่า z จาก NORMS */
  var T = {
    browHigh: 0.335, browLow: 0.29,                                                  // ระยะคิ้ว→ตา P75/P25
    eyeWide: 1.635, eyeClose: 1.585,                                                 // ระยะหัวตา ÷ ความยาวตา ≈P90/P10 (จุดตาของ face-api แคบกว่าตาจริง)
    mouthUp: 0.09,                                                                   // มุมปากยก ≈P75 (มัธยฐาน 0.073 เพราะภาพทางการมักยิ้ม)
    browGapWide: 1.56, browGapNarrow: 1.5,                                           // อิ้นตึ๊ง P75/P25
    philLong: 0.19, philShort: 0.163,                                                // ร่องใต้จมูก ÷ ส่วนล่าง P75/P25
    chinBroad: 0.541, chinPointed: 0.532, chinAngleBroad: 138, chinAnglePointed: 128.5, // คาง P75/P25
    zoneDom: 0.8,   // ค่า z ของสัดส่วนสามส่วนที่ถือว่า "เด่น"
    typeZ: 0.6,     // ค่า z ที่ถือว่าลักษณะชัด (ใช้จัดชนิดคิ้ว/ตา/จมูก/ปาก)
    tiltZ: 0.3,     // ค่า z ของหางตาที่ถือว่า "ชี้ขึ้น/ลาดลง" (ต่ำกว่านี้ = ระดับเดียวกับหัวตา)
    palaceZ: 0.45   // ค่า z แบ่งวังเป็น 3 ระดับ (≈ แบ่งสามส่วนเท่า ๆ กันถ้าการแจกแจงปกติ)
  };


  /* ชนิดอวัยวะจากรูปร่างที่วัดได้ (เป็นตัวแทนโดยประมาณ — ความหนาคิ้ว ชั้นตา แววตา สันจมูกด้านข้าง วัดจากจุด 68 จุดไม่ได้) */
  function browType(m) {
    var L = z(m, "browEye"), A = z(m, "browArch"), R = z(m, "browRise"), t = T.typeZ;
    if (L <= -1.5 * t) return "short";            // คิ้วสั้นกระชับ
    if (R >= 1.5 * t && A < t) return "sword";     // หางคิ้วชี้ขึ้น เส้นตรง = คิ้วดาบ 剑眉
    if (A >= 1.5 * t) return "crescent";           // โก่งชัด = คิ้วพระจันทร์เสี้ยว 新月眉
    if (L >= t && A >= 0) return "willow";         // ยาวโค้งอ่อน = คิ้วใบหลิว 柳叶眉
    if (A <= -1.2 * t) return "straight";          // แทบไม่โก่ง = คิ้วตรง 一字眉
    if (R <= -1.5 * t) return "gentle";            // หางคิ้วลาดลงนุ่ม = คิ้วเมตตา
    if (L >= 1.5 * t) return "long";               // ยาวเกินตา = คิ้วยาว 长眉
    return "balanced";
  }
  function eyeType(m) {
    // เกณฑ์หางตา (T.tiltZ) ใช้ค่าเดียวกับคำบรรยายหลักฐาน ("หางตาชี้ขึ้น/ลาดลง/ระดับ") ใน buildFacts
    // เพื่อให้ชื่อชนิดตา คำอธิบาย และค่าที่วัดได้ไม่ขัดกัน (เช่น ตาเสือ = แนวตาระดับ จึงต้องไม่ลาดลง)
    var S = z(m, "eyeAspect"), U = z(m, "eyeTilt"), t = T.typeZ, u = T.tiltZ;
    if (S >= t && U >= u) return "phoenix";        // ยาว หางตาชี้ขึ้น = ตาหงส์ 丹凤眼
    if (S >= t && U <= -u) return "elephant";      // ยาว หางตาลาด = ตาช้าง 象眼
    if (S >= t) return "dragon";                   // ยาว แนวตาระดับ = ตามังกร 龙眼
    if (S <= -t && U >= u) return "deer";          // กลม หางตาชี้ขึ้น = ตากวาง 鹿眼
    if (S <= -t && U <= -u) return "soft";         // กลม หางตาลาด = ตาอ่อนโยน (ตาเมตตา)
    if (S <= -t) return "tiger";                   // กลมโต แนวตาระดับ = ตาเสือ 虎眼
    return "balanced";
  }
  function noseType(m) {
    var A = z(m, "alarWidth"), L = z(m, "noseLen"), t = T.typeZ;
    if (A >= 0.7 * t && L >= 0.7 * t) return "gall";  // ปีกจมูกอิ่ม สันยาว = จมูกถุงน้ำดีแขวน/ชมพู่ 悬胆鼻
    if (A >= 1.2 * t) return "lion";                  // ปีกจมูกกว้างเด่น = จมูกสิงห์ 狮鼻
    if (L >= 1.2 * t) return "tube";                  // สันยาวตรง = จมูกกระบอก 截筒鼻
    if (A <= -1.2 * t) return "refined";              // ปีกจมูกเรียว
    if (L <= -1.2 * t) return "compact";              // จมูกกะทัดรัด
    return "balanced";
  }
  function mouthType(m) {
    var W = z(m, "mouthW"), F = z(m, "lipTotal"), U = z(m, "mouthTilt"), t = T.typeZ;
    if (U >= 1.3 * t && Math.abs(W) < 1.5 * t) return "moon";  // มุมปากโค้งขึ้น = ปากจันทร์หงาย 仰月口
    if (W >= t && F >= 0.7 * t) return "square";               // กว้างและอิ่ม = ปากสี่เหลี่ยม 四字口
    if (W >= 1.3 * t) return "wide";
    if (W <= -t && F >= 0.5 * t) return "cherry";              // เล็กแต่อิ่ม = ปากเชอร์รี่ 樱桃口
    if (W <= -1.3 * t) return "small";
    if (F >= 1.3 * t) return "full";
    return "balanced";
  }

  function classify(m) {
    var browNote = m.browGap >= T.browHigh ? "high" : m.browGap <= T.browLow ? "low" : null;
    var eyeNote = m.eyeGap >= T.eyeWide ? "wide" : m.eyeGap <= T.eyeClose ? "close" : "normal";
    var mouthNote = m.mouthTilt >= T.mouthUp ? "up" : "level";
    var lipNote = m.lipRatio >= NORMS.lipRatio[0] + NORMS.lipRatio[1] ? "upperFull" : m.lipRatio <= NORMS.lipRatio[0] - NORMS.lipRatio[1] ? "lowerFull" : "even";
    var yintang = m.interBrow >= T.browGapWide ? "wide" : m.interBrow <= T.browGapNarrow ? "narrow" : "balanced";
    var philtrum = m.philtrumShare >= T.philLong ? "long" : m.philtrumShare <= T.philShort ? "short" : "balanced";
    // คาง: ใช้ทั้งความกว้างและมุมปลายคาง แต่ห้ามจัดเป็น "กว้างมน" เมื่อความกว้างวัดได้แคบชัด (และกลับกัน)
    // เกณฑ์ ±0.5 ของค่า z ความกว้างตรงกับคำบรรยายหลักฐาน "คางกว้าง/แคบกว่าค่ากลาง"
    var zCW = z(m, "chinWidth");
    var chin = (m.chinWidth >= T.chinBroad || m.chinAngle >= T.chinAngleBroad) && m.chinAngle > T.chinAnglePointed && zCW > -0.5 ? "broad"
      : (m.chinWidth <= T.chinPointed || m.chinAngle <= T.chinAnglePointed) && zCW < 0.5 ? "pointed" : "balanced";
    // สามส่วน: เทียบสัดส่วนกับมัธยฐานของชุดสอบเทียบ (ไม่ใช่เทียบกันตรง ๆ เพราะแนวคิ้วจาก landmark ทำให้ส่วนบนสั้นกว่าเสมอ)
    var shares = { upper: m.upperShare, middle: m.middleShare, lower: m.lowerShare }, dom = null, zs;
    if (!m.upperEstimated) {
      zs = { upper: z(m, "upperShare"), middle: z(m, "middleShare"), lower: z(m, "lowerShare") };
      var best = Object.keys(zs).sort(function (x, y) { return zs[y] - zs[x]; })[0];
      if (zs[best] >= T.zoneDom) dom = best;
    } else { // แนวผมเป็นค่าประมาณการ: เทียบได้เฉพาะส่วนกลางกับส่วนล่าง
      var zml = z(m, "mlRatio"); zs = { middle: zml, lower: -zml };
      dom = zml >= T.zoneDom ? "middle" : zml <= -T.zoneDom ? "lower" : null;
    }
    return {
      brow: { cat: browType(m), note: browNote }, eye: { cat: eyeType(m), note: eyeNote }, nose: { cat: noseType(m) },
      mouth: { cat: mouthType(m), note: mouthNote, lip: lipNote }, ear: { cat: "na" },
      yintang: { cat: yintang }, philtrum: { cat: philtrum }, chin: { cat: chin },
      zones: { balanced: !dom, dominant: dom, shares: shares, z: zs }
    };
  }

  /* ================= สิบสองวัง (十二宫) =================
     แต่ละวังใช้ค่าที่วัดได้เป็น "ตัวแทน" (proxy) ของขนาด/ความกว้าง/ความอิ่มของบริเวณนั้น
     ระดับ: high = เด่นชัด, mid = สมดุล, low = ละเอียดประณีต (ทุกระดับมีความหมายเชิงบวก — ข้อความอยู่ใน KB.palaces)
     keys: [[ค่าใน measure, น้ำหนัก]] น้ำหนักลบ = ยิ่งน้อยยิ่งเด่น */
  var PALACES = [
    { id: "ming",     keys: [["interBrow", 1]] },                    // 命宫 หว่างคิ้ว (印堂) 21–22
    { id: "caibo",    keys: [["alarWidth", 0.7], ["noseLen", 0.5]] }, // 财帛宫 ปลายจมูก/ปีกจมูก 30–35
    { id: "xiongdi",  keys: [["browEye", 1]] },                      // 兄弟宫 คิ้ว 17–26
    { id: "fuqi",     keys: [["templeW", 1]] },                      // 夫妻宫 หางตา (奸门) นอก 36/45
    { id: "zinv",     keys: [["underEye", 1]] },                     // 子女宫 ใต้ตา (泪堂)
    { id: "jie",      keys: [["noseBridge", 1]] },                   // 山根 สันจมูกช่วงบน 27–28 (นำเสนอเป็น "พลังกาย" เชิงบวกเท่านั้น)
    { id: "qianyi",   keys: [["foreheadRatio", 1]] },                // 迁移宫 มุมหน้าผากด้านบน (驿马)
    { id: "nupu",     keys: [["jawLowW", 1]] },                      // 奴仆宫 คางด้านข้าง (地阁 สองข้าง) 5–7 / 9–11
    { id: "guanlu",   keys: [["foreheadH", 1]], hair: true },        // 官禄宫 กลางหน้าผาก (中正)
    { id: "tianzhai", keys: [["browGap", 1]] },                      // 田宅宫 เปลือกตาบน/ช่องคิ้ว–ตา
    { id: "fude",     keys: [["templeSpan", 1]] },                   // 福德宫 เหนือหางคิ้ว
    { id: "fumu",     keys: [["browAsym", -1]] }                     // 父母宫 日月角 เหนือหัวคิ้วสองข้าง (ใช้ความสมดุลซ้าย–ขวา)
  ];
  function palaceScores(m, light) {
    return PALACES.map(function (P, i) {
      var s = 0, w2 = 0;
      P.keys.forEach(function (k) { s += k[1] * z(m, k[0]); w2 += k[1] * k[1]; });
      var zz = s / Math.sqrt(w2), est = !!(P.hair && m.upperEstimated);
      if (est) zz = 0;
      var lv = zz >= T.palaceZ ? "high" : zz <= -T.palaceZ ? "low" : "mid";
      return { id: P.id, n: i + 1, z: zz, level: lv, estimated: est, value: m[P.keys[0][0]], key: P.keys[0][0], light: light ? light[P.id] || null : null };
    });
  }
  /** วังเด่น 3 อันดับ (ใช้ในการ์ดแชร์) — ไม่นับวังที่เป็นค่าประมาณการ */
  function topPalaces(ps, n) {
    return ps.filter(function (p) { return !p.estimated; }).slice().sort(function (a, b) { return b.z - a.z; }).slice(0, n || 3);
  }

  /* ================= ห้าภูเขา สี่สายน้ำ (五岳四渎) =================
     ห้าภูเขา: หน้าผาก=ภูเขาใต้ (南岳衡山), จมูก=ภูเขากลาง (中岳嵩山), โหนกแก้มสองข้าง=ภูเขาตะวันออก/ตะวันตก (东岳泰山/西岳华山),
               คาง=ภูเขาเหนือ (北岳恒山) — ตำราถือว่าภูเขากลางควรมีภูเขารอบด้าน "โอบอุ้ม" อย่างสมดุล
     สี่สายน้ำ: ตา (河渎), จมูก (济渎), ปาก (淮渎), หู (江渎 — ภาพหน้าตรงไม่เห็น จึงข้าม) — ตำราชอบสายน้ำที่ "ชัด ยาว และสมดุล" */
  var sd = function (xs) { var mu = xs.reduce(function (s, v) { return s + v; }, 0) / xs.length; return Math.sqrt(xs.reduce(function (s, v) { return s + (v - mu) * (v - mu); }, 0) / xs.length); };
  function mountains(m) {
    var list = [
      { id: "south", z: m.upperEstimated ? 0 : z(m, "foreheadH"), estimated: !!m.upperEstimated },
      { id: "center", z: (z(m, "noseLen") + z(m, "alarWidth")) / Math.SQRT2 },
      { id: "east", z: zOf("cheekProm", m.cheekL) },   // ฝั่งซ้ายของภาพ
      { id: "west", z: zOf("cheekProm", m.cheekR) },   // ฝั่งขวาของภาพ
      { id: "north", z: (z(m, "chinWidth") + z(m, "lowerShare") * (m.upperEstimated ? 0 : 1)) / (m.upperEstimated ? 1 : Math.SQRT2) }
    ];
    var spread = sd(list.map(function (x) { return x.z; }));
    var lr = Math.abs(m.cheekL - m.cheekR) / NORMS.cheekL[1]; // ความต่างโหนกแก้มซ้าย–ขวา (หน่วยค่าเบี่ยงเบน)
    var score = Math.round(clamp(100 - 14 * spread - 6 * lr, 45, 99));
    var lead = list.filter(function (x) { return !x.estimated; }).sort(function (a, b) { return b.z - a.z; })[0];
    return { list: list, score: score, spread: spread, lead: lead.id, level: score >= 82 ? "high" : score >= 68 ? "mid" : "low" };
  }
  function rivers(m) {
    var f = function (v) { return Math.round(clamp(v, 45, 99)); };
    var list = [
      { id: "eye",   score: f(98 - 8 * Math.abs(z(m, "eyeGap")) - 9 * Math.max(0, z(m, "eyeAsym"))) },
      { id: "nose",  score: f(98 - 7 * Math.abs(z(m, "alarWidth")) - 9 * Math.max(0, z(m, "alarAsym"))) },
      { id: "mouth", score: f(98 - 6 * Math.abs(z(m, "mouthW")) - 9 * Math.max(0, z(m, "mouthAsym")) + 3 * Math.max(0, z(m, "mouthTilt"))) },
      { id: "ear",   score: null }
    ];
    var ok = list.filter(function (r) { return r.score != null; });
    var avg = Math.round(ok.reduce(function (s, r) { return s + r.score; }, 0) / ok.length);
    return { list: list, score: avg, level: avg >= 85 ? "high" : avg >= 72 ? "mid" : "low" };
  }

  /* ================= บริเวณบนใบหน้า (พิกัดมาตรฐาน หน่วย IPD) =================
     ใช้ทั้งวาดซ้อนบนภาพ และสุ่มค่าความสว่าง — คืน { id: [polygon, ...] } */
  function regions(a, upper) {
    var browY = meanPt(pick(a, range(17, 26)))[1], hairY = browY - upper, fh = upper;
    var P = function (x, y) { return [x, y]; };
    var rect = function (x0, y0, x1, y1) { return [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)]; };
    var lerp = function (p, q, t) { return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; };
    var sh = function (p, dy) { return [p[0], p[1] + dy]; };
    var mx = (a[27][0] + a[33][0]) / 2;
    var browPoly = function (ids) { var top = ids.map(function (i) { return sh(a[i], -0.07); }), bot = ids.slice().reverse().map(function (i) { return sh(a[i], 0.06); }); return top.concat(bot); };
    var underEye = function (lid, o, inn) { return lid.map(function (i) { return sh(a[i], 0.04); }).concat([sh(a[inn], 0.28), sh(a[o], 0.28)]); };
    var lidGap = function (brow, lid) { return brow.map(function (i) { return sh(a[i], 0.07); }).concat(lid.map(function (i) { return sh(a[i], -0.04); })); };
    var R = {
      ming: [rect(a[21][0] + 0.04, Math.min(a[21][1], a[22][1]) - 0.24, a[22][0] - 0.04, a[27][1] - 0.04)],
      caibo: [[a[31], P(a[31][0] + 0.02, a[29][1]), P(a[35][0] - 0.02, a[29][1]), a[35], a[34], a[33], a[32]]],
      xiongdi: [browPoly([17, 18, 19, 20, 21]), browPoly([22, 23, 24, 25, 26])],
      fuqi: [rect(a[0][0] + 0.05, a[36][1] - 0.2, a[36][0] - 0.07, a[36][1] + 0.12), rect(a[45][0] + 0.07, a[45][1] - 0.2, a[16][0] - 0.05, a[45][1] + 0.12)],
      zinv: [underEye([36, 41, 40, 39], 36, 39), underEye([42, 47, 46, 45], 42, 45)],
      jie: [rect(a[27][0] - 0.09, a[27][1] - 0.02, a[27][0] + 0.09, a[28][1] + 0.04)],
      qianyi: [rect(a[17][0] - 0.02, hairY + 0.06, a[18][0] + 0.02, hairY + fh * 0.42), rect(a[25][0] - 0.02, hairY + 0.06, a[26][0] + 0.02, hairY + fh * 0.42)],
      nupu: [[a[4], a[5], a[6], lerp(a[6], a[48], 0.4), lerp(a[4], a[48], 0.4)], [a[12], a[11], a[10], lerp(a[10], a[54], 0.4), lerp(a[12], a[54], 0.4)]],
      guanlu: [rect(mx - 0.17, hairY + fh * 0.32, mx + 0.17, hairY + fh * 0.68)],
      tianzhai: [lidGap([17, 18, 19, 20, 21], [39, 38, 37, 36]), lidGap([22, 23, 24, 25, 26], [45, 44, 43, 42])],
      fude: [rect(a[17][0] + 0.02, browY - fh * 0.42, a[19][0] - 0.02, Math.min(a[18][1], a[17][1]) - 0.1), rect(a[24][0] + 0.02, browY - fh * 0.42, a[26][0] - 0.02, Math.min(a[25][1], a[26][1]) - 0.1)],
      fumu: [rect(a[19][0] + 0.02, hairY + fh * 0.1, mx - 0.19, hairY + fh * 0.4), rect(mx + 0.19, hairY + fh * 0.1, a[24][0] - 0.02, hairY + fh * 0.4)]
    };
    // แผนที่อายุ (百岁流年) — ใช้บริเวณเดียวกันประกอบกัน
    var eyeL = range(36, 41).map(function (i) { return a[i]; }), eyeR = range(42, 47).map(function (i) { return a[i]; });
    var cheekL = [a[1], a[2], lerp(a[2], a[31], 0.45), lerp(a[1], a[39], 0.45)], cheekR = [a[15], a[14], lerp(a[14], a[35], 0.45), lerp(a[15], a[42], 0.45)];
    R.age = {
      ear: [rect(a[0][0] - 0.28, a[0][1] - 0.1, a[0][0] - 0.04, a[2][1] + 0.1), rect(a[16][0] + 0.04, a[16][1] - 0.1, a[16][0] + 0.28, a[14][1] + 0.1)],
      top: [rect(mx - 0.22, hairY, mx + 0.22, hairY + fh * 0.32)],
      upside: R.qianyi.concat(R.fumu),
      midfh: R.guanlu.concat(R.ming),
      brow: R.xiongdi,
      eye: [eyeL, eyeR],
      root: R.jie,
      bridge: [rect(a[28][0] - 0.09, a[28][1], a[29][0] + 0.09, a[30][1] - 0.04), cheekL, cheekR],
      tip: R.caibo,
      phil: [[a[32], a[33], a[34], a[52], a[51], a[50]]],
      mouth: [range(48, 59).map(function (i) { return a[i]; }), [a[31], lerp(a[31], a[48], 0.8), lerp(a[48], a[4], 0.25)], [a[35], lerp(a[35], a[54], 0.8), lerp(a[54], a[12], 0.25)]],
      chin: [[a[4]].concat(range(5, 12).map(function (i) { return a[i]; })).concat([lerp(a[12], a[54], 0.5), a[57], lerp(a[4], a[48], 0.5)])],
      rim: [range(0, 16).map(function (i) { return a[i]; }).concat([P(a[16][0], hairY), P(a[0][0], hairY)])]
    };
    return R;
  }
  function inPoly(p, poly) {
    var c = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if (((yi > p[1]) !== (yj > p[1])) && (p[0] < (xj - xi) * (p[1] - yi) / ((yj - yi) || 1e-9) + xi)) c = !c;
    }
    return c;
  }
  /** ความสว่าง (Y) เฉลี่ยในแต่ละวังเทียบกับทั้งใบหน้า — ใช้เป็นตัวแทน "ความผ่องใส" แบบสัมพัทธ์
     (เทียบกับหน้าตัวเองเสมอ จึงไม่ขึ้นกับสีผิว) คืน { id: { rel, even } } */
  function regionLight(img, F, R) {
    if (!img || !img.data) return null;
    var lumaIn = function (polys) {
      var vals = [];
      polys.forEach(function (poly) {
        var xs = poly.map(function (p) { return p[0]; }), ys = poly.map(function (p) { return p[1]; });
        var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
        var st = Math.max(0.02, Math.max(x1 - x0, y1 - y0) / 14);
        for (var y = y0; y <= y1; y += st) for (var x = x0; x <= x1; x += st) {
          if (!inPoly([x, y], poly)) continue;
          var q = toImage(F, [x, y]), s = samplePx(img, q[0], q[1]); if (s) vals.push(s[0]);
        }
      });
      return vals;
    };
    var face = lumaIn(R.age.rim).sort(function (a, b) { return a - b; });
    if (face.length < 20) return null;
    var ref = face[Math.floor(face.length / 2)] || 1, out = {};
    PALACES.forEach(function (P) {
      var v = lumaIn(R[P.id]); if (v.length < 4) return;
      var mu = v.reduce(function (s, x) { return s + x; }, 0) / v.length;
      out[P.id] = { rel: mu / ref, even: 1 - Math.min(1, sd(v) / (mu || 1)) };
    });
    return out;
  }
  var lightLabel = function (L) { return !L ? null : L.rel >= 1.04 ? "bright" : L.even >= 0.9 ? "even" : "depth"; };

  /* ================= คะแนนห้าธาตุ =================
     ใช้ค่า z ของสัดส่วนรูปหน้า แล้วแปลงเป็น % ด้วย softmax
     ไม้: หน้ายาว กรามแคบ | ไฟ: หน้าผากกว้างกว่ากราม คางแหลม | ดิน: ช่วงล่างยาว กรามและคางกว้าง
     ทอง: กรามกว้าง มุมกรามเหลี่ยม สัดส่วนกลาง ๆ | น้ำ: หน้าสั้นกลม คางมน มุมกรามโค้ง */
  var ELEMENTS = ["wood", "fire", "earth", "metal", "water"];
  function elementScores(m) {
    var zL = z(m, "lengthRatio"), zJ = z(m, "jawRatio"), zF = z(m, "foreheadRatio"), zW = z(m, "chinWidth"),
      zC = z(m, "chinAngle"), zK = z(m, "jawCorner"), zLo = z(m, "lowerShare");
    var raw = {
      wood: 1.3 * zL - 0.4 * zJ - 0.2 * zLo - 0.2 * zC,
      fire: 0.9 * zF - 0.8 * zC - 0.4 * zJ - 0.4 * zW,
      earth: 0.7 * zLo + 0.6 * zJ + 0.6 * zW - 0.3 * zL,
      metal: 0.9 * zJ - 0.8 * zK - 0.4 * Math.abs(zL) + 0.2 * zW - 0.2 * zC,
      water: -1.1 * zL + 0.6 * zC + 0.6 * zK + 0.2 * zW - 0.2 * zLo
    };
    var ex = {}, sum = 0;
    ELEMENTS.forEach(function (k) { ex[k] = Math.exp(1.2 * raw[k]); sum += ex[k]; });
    var ranked = ELEMENTS.map(function (k) { return { id: k, pct: Math.round(ex[k] / sum * 100), score: raw[k] }; })
      .sort(function (a, b) { return b.score - a.score; });
    return { raw: raw, ranked: ranked, top: ranked[0], second: ranked[1], z: { lengthRatio: zL, jawRatio: zJ, foreheadRatio: zF, chinWidth: zW, chinAngle: zC, jawCorner: zK, lowerShare: zLo } };
  }

  function ageArea(age) {
    if (!kb() || !(age >= 1)) return null;
    for (var i = 0; i < KB.ageMap.length; i++) if (age >= KB.ageMap[i].from && age <= KB.ageMap[i].to) return KB.ageMap[i];
    return null;
  }

  /** ประกอบคำทำนาย (เชิงบวกทั้งหมด) จากผลจัดหมวด — ext = { palaces, mountains, rivers } (ไม่บังคับ) */
  function buildReading(m, cls, el, age, ext) {
    var E = kb().elements[el.top.id], E2 = KB.elements[el.second.id], f = KB.features, p = KB.points, z_ = KB.zones;
    var c = function (feat, k) { return f[feat].cats[cls[feat].cat][k]; };
    var pc = function (pt, k) { return p[pt].cats[cls[pt].cat][k]; };
    var zoneText = cls.zones.dominant ? z_[cls.zones.dominant].dominant : z_.balanced;
    var eyeNote = f.eye.notes[cls.eye.note];
    var browNote = cls.brow.note ? f.brow.notes[cls.brow.note] : "";
    var aa = ageArea(age);
    ext = ext || {};
    var pal = function (id) { var q = (ext.palaces || []).filter(function (x) { return x.id === id; })[0]; return q && KB.palaces[id] ? KB.palaces[id].levels[q.level] : ""; };
    var tops = ext.palaces ? topPalaces(ext.palaces, 3) : [];
    return {
      element: E, elementId: el.top.id, second: E2, secondId: el.second.id,
      overview: E.overview + " และมีพลังธาตุ" + E2.th + "เสริม (" + E2.traits[0] + ") " + zoneText +
        (ext.mountains ? " " + KB.mountains.levels[ext.mountains.level] : ""),
      work: E.work + " คิ้วของคุณเป็นแบบ" + c("brow", "label") + " " + c("brow", "meaning") + " และอิ้นตึ๊งแบบ" + pc("yintang", "label") + " " + pc("yintang", "meaning") +
        (pal("guanlu") ? " วังการงาน: " + pal("guanlu") : ""),
      money: E.money + " จมูกแบบ" + c("nose", "label") + " " + c("nose", "meaning") + (pal("caibo") ? " วังทรัพย์: " + pal("caibo") : ""),
      love: E.love + " ดวงตาแบบ" + c("eye", "label") + " " + c("eye", "meaning") + " ส่วนปากแบบ" + c("mouth", "label") + " " + c("mouth", "meaning") +
        (pal("fuqi") ? " วังคู่ครอง: " + pal("fuqi") : ""),
      notes: [browNote, eyeNote, f.mouth.notes[cls.mouth.note], f.mouth.lipNotes[cls.mouth.lip]].filter(Boolean),
      tips: [E.tip, f.nose.tip, p.yintang.tip, f.mouth.tip].filter(Boolean),
      colors: E.colors,
      topPalaces: tops.map(function (q) { return KB.palaces[q.id].th; }),
      age: aa
    };
  }

  /** ตรวจคุณภาพภาพก่อนอ่าน: light = { mean, lr } จาก lightStats */
  var Q = { minFacePx: 110, minFaceFrac: 0.16, yaw: 0.14, roll: 9, lumaLo: 65, lumaHi: 215, lr: 38 };
  /** n = จำนวนใบหน้าที่พบในภาพ (ไม่ส่ง = ไม่ตรวจ) — อ่านได้ทีละคนเท่านั้น */
  function quality(det, frameW, frameH, light, n) {
    var items = [];
    if (!det) return [{ id: "face", ok: false, label: "พบใบหน้า", tip: "ให้ใบหน้าอยู่ในกรอบวงรี" }];
    items.push({ id: "face", ok: true, label: "พบใบหน้า" });
    if (n != null) items.push({ id: "single", ok: n === 1, label: "มีใบหน้าเดียวในกรอบ", tip: "พบ " + n + " ใบหน้า ให้อยู่คนเดียวในกรอบ" });
    var w = det.box.width, frac = w / Math.min(frameW, frameH);
    items.push({ id: "size", ok: w >= Q.minFacePx && frac >= Q.minFaceFrac, label: "ใบหน้าใหญ่พอ", tip: "ขยับเข้าใกล้กล้องอีกนิด" });
    if (!det.pts) return items;
    var pose = headPose(det.pts);
    items.push({ id: "yaw", ok: Math.abs(pose.yaw) <= Q.yaw, label: "หันหน้าตรง", tip: "มองตรงเข้ากล้อง ไม่หันซ้าย–ขวา" });
    items.push({ id: "roll", ok: Math.abs(pose.roll) <= Q.roll, label: "ศีรษะไม่เอียง", tip: "ตั้งศีรษะให้ตรง" });
    if (light) items.push({ id: "light", ok: light.mean >= Q.lumaLo && light.mean <= Q.lumaHi && light.lr <= Q.lr, label: "แสงสว่างพอและสม่ำเสมอ",
      tip: light.mean < Q.lumaLo ? "เพิ่มแสงด้านหน้า" : light.mean > Q.lumaHi ? "แสงจ้าเกินไป" : "แสงด้านข้างไม่เท่ากัน หันเข้าหาแสง" });
    return items;
  }
  /* ================= หลายใบหน้าในภาพ: เลือกคนเดียว และล็อกไว้ระหว่างเก็บเฟรม ================= */
  /** เลือกใบหน้าหลักจาก list = [{box:{x,y,width,height}, score, pts}] (พิกัดพิกเซล)
      prevBox (ปกติ 0..1) ที่ IoU ≥ 0.3 = คนเดิม, ไม่เช่นนั้น = ใบหน้าใหญ่สุด → {index, n, continuity, boxN} */
  function pickFace(list, prevBox, W, H, opts) {
    list = list || [];
    var boxes = list.map(function (d) { return LQT.toNorm(d.box, W, H); });
    var o = Object.assign({ minIou: 0.3, prefer: "largest" }, opts || {});
    var p = LQT.pickPrimary(boxes, prevBox || null, o);
    return { index: p.index, n: p.n, continuity: p.continuity, boxN: p.index >= 0 ? boxes[p.index] : null };
  }
  /** ตัวเก็บเฟรมตอนอ่าน: ล็อกกรอบจากเฟรมดีเฟรมแรก แล้วรับเฉพาะเฟรมที่ใบหน้ามี IoU ≥ minIou กับกรอบนั้น
      จึงไม่เฉลี่ยจุดของสองคนเข้าด้วยกัน. accept(det) = เกณฑ์เฟรมดี (เช่น ท่าศีรษะ) */
  function createCapture(opts) {
    var o = Object.assign({ minIou: 0.3, accept: null }, opts || {});
    var st = { frames: [], dets: [], lockBox: null, skipped: 0 };
    st.push = function (list, W, H) {
      var p = pickFace(list, st.lockBox, W, H, { minIou: o.minIou, lockOnly: !!st.lockBox });
      if (p.index < 0) { if (list && list.length) st.skipped++; return null; }
      var d = list[p.index];
      if (!d.pts || (o.accept && !o.accept(d))) return null;
      if (!st.lockBox) st.lockBox = p.boxN;
      st.frames.push(d.pts); st.dets.push(d);
      return d;
    };
    st.average = function () { return averageLandmarks(st.frames); };
    return st;
  }
  /** ใบหน้าตรงสมมาตร 68 จุดในกรอบ box (px) — ใช้กับตัวตรวจจับจำลองในการทดสอบเท่านั้น */
  function synthFace(box) {
    var ring = function (cx, cy, rx, ry, k, a0) { return range(0, k - 1).map(function (i) { var t = a0 + i * 2 * Math.PI / k; return [cx - rx * Math.cos(t), cy - ry * Math.sin(t)]; }); };
    var u = [];
    for (var i = 0; i <= 16; i++) u.push([0.5 - 0.46 * Math.cos(Math.PI * i / 16), 0.35 + 0.6 * Math.sin(Math.PI * i / 16)]);
    for (i = 0; i < 5; i++) u.push([0.15 + i * 0.0675, 0.28]);
    for (i = 0; i < 5; i++) u.push([0.58 + i * 0.0675, 0.28]);
    for (i = 0; i < 4; i++) u.push([0.5, 0.38 + i * 0.075]);
    for (i = 0; i < 5; i++) u.push([0.42 + i * 0.04, 0.65]);
    u = u.concat(ring(0.32, 0.4, 0.07, 0.025, 6, 0), ring(0.68, 0.4, 0.07, 0.025, 6, 0), ring(0.5, 0.8, 0.15, 0.05, 12, 0), ring(0.5, 0.8, 0.1, 0.015, 8, 0));
    var w = box.width != null ? box.width : box.w, h = box.height != null ? box.height : box.h;
    return u.map(function (q) { return [box.x + q[0] * w, box.y + q[1] * h]; });
  }

  /** ความสว่างเฉลี่ยในกรอบหน้า และผลต่างครึ่งซ้าย–ขวา */
  function lightStats(img, box) {
    var sL = 0, nL = 0, sR = 0, nR = 0, N = 20;
    for (var i = 0; i < N; i++) for (var j = 0; j < N; j++) {
      var x = box.x + box.width * (0.15 + 0.7 * i / (N - 1)), y = box.y + box.height * (0.15 + 0.7 * j / (N - 1));
      var s = samplePx(img, x, y); if (!s) continue;
      if (i < N / 2) { sL += s[0]; nL++; } else { sR += s[0]; nR++; }
    }
    var mL = nL ? sL / nL : 0, mR = nR ? sR / nR : 0;
    return { mean: (sL + sR) / ((nL + nR) || 1), lr: Math.abs(mL - mR) };
  }

  /** คำอธิบายค่าที่วัดได้ (ใช้ใน "ดูวิธีคำนวณ") */
  var METRICS = [
    ["lengthRatio", "ความยาวหน้า ÷ ความกว้างหน้า", "(แนวผม→คาง 8) ÷ (จุด 0–16)"],
    ["jawRatio", "กราม ÷ โหนกแก้ม", "(4–12) ÷ (1–15)"],
    ["foreheadRatio", "ช่วงคิ้ว (แทนหน้าผาก) ÷ กราม", "(17–26) ÷ (4–12)"],
    ["chinWidth", "คาง ÷ โหนกแก้ม", "(6–10) ÷ (1–15)"],
    ["chinAngle", "มุมปลายคาง (องศา)", "มุม 6–8–10"],
    ["jawCorner", "มุมกราม (องศา)", "เฉลี่ยมุม 2–4–6 และ 10–12–14"],
    ["upperShare", "สัดส่วนส่วนบน", "แนวผม→แนวคิ้ว ÷ ทั้งหน้า"],
    ["middleShare", "สัดส่วนส่วนกลาง", "แนวคิ้ว→ฐานจมูก 33 ÷ ทั้งหน้า"],
    ["lowerShare", "สัดส่วนส่วนล่าง", "ฐานจมูก 33→คาง 8 ÷ ทั้งหน้า"],
    ["browEye", "ความยาวคิ้ว ÷ ความยาวตา", "(17–21, 22–26) ÷ (36–39, 42–45)"],
    ["browGap", "ระยะคิ้ว→เปลือกตา (IPD)", "19/20→37/38 และ 23/24→43/44"],
    ["browRise", "หางคิ้วสูงกว่าหัวคิ้ว (IPD)", "y(21)−y(17), y(22)−y(26)"],
    ["interBrow", "หว่างคิ้ว ÷ ความยาวตา", "(21–22) ÷ ความยาวตา"],
    ["eyeAspect", "ความยาวตา ÷ ความสูงตา", "(36–39) ÷ (37–41, 38–40)"],
    ["eyeGap", "ระยะหัวตา ÷ ความยาวตา", "(39–42) ÷ ความยาวตา"],
    ["noseLen", "ความยาวจมูก (IPD)", "27→33"],
    ["alarWidth", "ฐานจมูก ÷ ระยะหัวตา", "(31–35) ÷ (39–42)"],
    ["philtrumShare", "ร่องใต้จมูก ÷ ส่วนล่าง", "(33→51) ÷ (33→8)"],
    ["mouthW", "ความกว้างปาก (IPD)", "48–54"],
    ["lipTotal", "ความหนาริมฝีปากบน+ล่าง (IPD)", "(51→62) + (66→57)"],
    ["mouthTilt", "มุมปากยก (+) ÷ ความกว้างปาก", "กึ่งกลาง 62/66 เทียบ 48/54"],
    ["browArch", "ความโก่งคิ้ว ÷ ความยาวคิ้ว", "จุด 18–20 เหนือเส้น 17→21 (และ 23–25 เหนือ 22→26)"],
    ["eyeTilt", "หางตาสูงกว่าหัวตา (+) ÷ ความยาวตา", "y(39)−y(36), y(42)−y(45)"],
    ["lipRatio", "ริมฝีปากบน ÷ ล่าง", "(51→62) ÷ (66→57)"],
    ["cheekL", "โหนกแก้มซ้ายภาพ ÷ กราม (ภูเขาตะวันออก)", "ครึ่งกว้างที่ 1–2 ÷ ที่ 4–5 จากแนวกึ่งกลาง"],
    ["cheekR", "โหนกแก้มขวาภาพ ÷ กราม (ภูเขาตะวันตก)", "ครึ่งกว้างที่ 14–15 ÷ ที่ 11–12"],
    ["foreheadH", "ความสูงหน้าผาก ÷ ส่วนกลาง (วังการงาน)", "แนวผม→แนวคิ้ว ÷ แนวคิ้ว→33"],
    ["templeW", "หางตา→ขอบหน้า IPD (วังคู่ครอง)", "x(36)−x(0), x(16)−x(45)"],
    ["underEye", "ใต้ตา→ปีกจมูก IPD (วังบุตร)", "เปลือกตาล่าง 40/41/46/47 → 31/35"],
    ["noseBridge", "สันจมูก ÷ ส่วนกลาง (วังพลังกาย)", "27→30 ÷ คิ้ว→33"],
    ["templeSpan", "ช่วงคิ้ว ÷ ความกว้างหน้า (วังวาสนา)", "(17–26) ÷ (0–16)"],
    ["jawLowW", "คางส่วนข้าง ÷ โหนกแก้ม (วังบริวาร)", "(5–11) ÷ (1–15)"],
    ["browAsym", "ระดับคิ้วซ้าย–ขวาต่างกัน IPD (วังบุพการี)", "|y(19,20) − y(23,24)|"],
    ["eyeAsym", "ความต่างความยาวตาซ้าย–ขวา", "|36–39 − 42–45| ÷ ความยาวตา"],
    ["alarAsym", "ความต่างปีกจมูกซ้าย–ขวา", "|33→31 − 33→35| ÷ 31–35"],
    ["mouthAsym", "ความต่างระดับมุมปาก", "|y(48) − y(54)| ÷ ความกว้างปาก"],
    ["yaw", "การหันซ้าย–ขวา (0 = ตรง)", "ระยะปลายจมูก 30 ถึงขอบหน้าสองข้าง"],
    ["roll", "ศีรษะเอียง (องศา)", "แนวตาซ้าย–ขวา"]
  ];

  /** สถิติแบบไม่ระบุตัวตน (localStorage "fr-stats") — รับ/คืนออบเจ็กต์ ไม่แตะ storage เอง */
  function addStat(st, el, now) {
    st = st && typeof st === "object" ? st : {};
    var d = new Date(now || Date.now());
    var day = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    var out = { v: 1, total: (st.total || 0) + 1, el: Object.assign({ wood: 0, fire: 0, earth: 0, metal: 0, water: 0 }, st.el || {}), days: Object.assign({}, st.days || {}), first: st.first || d.toISOString(), last: d.toISOString() };
    out.el[el] = (out.el[el] || 0) + 1;
    out.days[day] = (out.days[day] || 0) + 1;
    return out;
  }

  /* ================= ฟอร์มรับข้อมูลลูกค้า (ต้องยินยอม) — localStorage "fr-leads" =================
     เก็บเฉพาะชื่อเล่น ช่องทางติดต่อ ธาตุ เวลา และข้อความยินยอมที่ผู้ใช้เห็น ไม่เก็บภาพหรือค่าใบหน้า */
  function addLead(list, e, now) {
    list = Array.isArray(list) ? list.slice() : [];
    var nick = String(e && e.nick || "").trim().slice(0, 40), contact = String(e && e.contact || "").trim().slice(0, 80);
    if (!nick || !contact) return { ok: false, list: list, error: "กรอกชื่อเล่นและช่องทางติดต่อ" };
    if (!(e && e.consent === true)) return { ok: false, list: list, error: "กรุณาติ๊กยินยอมก่อนส่ง" };
    list.push({ ts: new Date(now || Date.now()).toISOString(), nick: nick, contact: contact, element: e.element || "", consent: String(e.consentText || "").slice(0, 300) });
    return { ok: true, list: list };
  }
  /** CSV (UTF-8 + BOM ให้ Excel อ่านภาษาไทยได้) กันสูตร (=,+,-,@) ด้วยการเติม ' นำหน้า */
  function leadsToCsv(list) {
    var cell = function (v) { v = String(v == null ? "" : v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
    var rows = [["เวลา", "ชื่อเล่น", "ช่องทางติดต่อ", "ธาตุ", "ข้อความยินยอม"]].concat((list || []).map(function (l) { return [l.ts, l.nick, l.contact, l.element, l.consent]; }));
    return "\ufeff" + rows.map(function (r) { return r.map(cell).join(","); }).join("\r\n");
  }

  /** วิเคราะห์ครบชุด: pts (68 จุดในพิกัดภาพ), img (ImageData-like สำหรับหาแนวผมและความสว่างแต่ละวัง) */
  function analyze(pts, img, age) {
    // จุดบนใบหน้าเสีย (เช่น เฟรมที่ตัวตรวจจับคืนจุดซ้อนกันหมด) → แจ้งให้ถ่ายใหม่ แทนที่จะได้ค่า NaN ในคำทำนาย
    if (!Array.isArray(pts) || pts.length < 68) throw new Error("ต้องมีจุดบนใบหน้า 68 จุด");
    for (var q = 0; q < 68; q++) if (!pts[q] || !isFinite(pts[q][0]) || !isFinite(pts[q][1])) throw new Error("ตำแหน่งจุดบนใบหน้าไม่สมบูรณ์ ลองถ่ายใหม่");
    var ec = function (a) { var x = 0, y = 0; for (var k = a; k < a + 6; k++) { x += pts[k][0]; y += pts[k][1]; } return [x / 6, y / 6]; };
    var eL = ec(36), eR = ec(42);
    if (!(Math.hypot(eR[0] - eL[0], eR[1] - eL[1]) > 4)) throw new Error("ใบหน้าเล็กหรือไม่ชัดพอ ลองถ่ายใหม่ให้เห็นหน้าตรงและชัด");
    var hair = estimateHairline(img, pts);
    var m = measure(pts, hair);
    var cls = classify(m);
    var el = elementScores(m);
    var A = align(pts), reg = regions(A.a, m.upper);
    var light = regionLight(img, A.F, reg);
    var pals = palaceScores(m, light);
    var mt = mountains(m), rv = rivers(m);
    var reading = kb() ? buildReading(m, cls, el, age, { palaces: pals, mountains: mt, rivers: rv }) : null;
    return { hair: hair, m: m, cls: cls, el: el, palaces: pals, mountains: mt, rivers: rv, regions: reg, light: light, reading: reading };
  }

  /* ================= ข้อเท็จจริงสำหรับ FortuneAI (สัญญาข้อมูลใน fortune-ai.js) =================
     แปลงผล analyze() → facts { domain:"face", topic, subject, headline, items[], extras }
     ความหมายแต่ละหมวดมาจาก KB.interp (หลายสำนวนต่อหัวข้อ) ส่วน evidence เติมค่าที่วัดได้จริงจาก KB.evidence
     strength 0..1 จากค่า z (ยิ่งห่างค่ากลางยิ่งเด่น) + เพิ่มให้หมวดที่ตรงกับหัวข้อที่ผู้ใช้เลือก */
  var TOPIC_IDS = ["overall", "love", "work", "money"];
  var fx = function (v, d) { return typeof v === "number" && isFinite(v) ? v.toFixed(d == null ? 2 : d) : "—"; };
  var tpl = function (s, vars) { return String(s || "").replace(/\{(\w+)\}/g, function (_, k) { return vars[k] == null ? "" : String(vars[k]); }); };
  var plain = function (s) { return String(s || "").replace(/\s*\([^)]*\)\s*/g, " ").replace(/\s+/g, " ").trim(); };
  /** คำบอกระดับเทียบค่ากลาง เช่น rel(1.2, "กว้าง", "แคบ") → "กว้างกว่าค่ากลาง" */
  var rel = function (zv, hi, lo) { var a = Math.abs(zv); return a < 0.5 ? "ใกล้ค่ากลาง" : (zv > 0 ? hi : lo) + (a >= 1.5 ? "กว่าค่ากลางชัดเจน" : "กว่าค่ากลาง"); };
  /** ตัดคำออกตัว ("ตามตำรา", "ว่ากันว่า" ...) ที่ขึ้นต้นสำนวน เพราะตัวเรียบเรียงเติมคำออกตัวให้เองอยู่แล้ว (กันซ้ำ "ว่ากันว่าว่ากันว่า") */
  var HEDGE_RE = /^(?:ตามตำรา(?:โหงวเฮ้ง|ลายมือ(?:จีน|ญี่ปุ่น|ตะวันตก)?|จีน)?|ตามความเชื่อ(?:จีน|ไทย)?|ว่ากันว่า|เชื่อกันว่า|คนโบราณ(?:มอง|เชื่อ|ถือ)ว่า|ในศาสตร์โหงวเฮ้ง(?:นั้น)?|หมอดู(?:ลายมือ)?(?:จีน|ญี่ปุ่น|ไทย)?(?:มอง|เชื่อ)ว่า)\s*/;
  var unhedge = function (t) { var u = String(t).replace(HEDGE_RE, ""); return u.length >= 20 && u !== t ? u.replace(/^(?:ว่า|,)\s*/, "") : t; };
  var zStrength = function (zs, base) { var mx = 0; zs.forEach(function (v) { if (isFinite(v)) mx = Math.max(mx, Math.abs(v)); }); return clamp((base == null ? 0.32 : base) + 0.16 * mx, 0.2, 0.92); };
  var PAL_PART = { ming: ["หว่างคิ้ว", "กว้าง", "แคบ"], caibo: ["ปลายและปีกจมูก", "อิ่ม", "เรียว"], xiongdi: ["คิ้ว", "ยาว", "สั้น"], fuqi: ["ช่วงหางตาถึงขมับ", "กว้าง", "แคบ"],
    zinv: ["บริเวณใต้ตา", "กว้าง", "กระชับ"], jie: ["สันจมูกช่วงบน", "ยาว", "สั้น"], qianyi: ["มุมหน้าผาก", "กว้าง", "แคบ"], nupu: ["คางสองข้าง", "กว้าง", "เรียว"],
    guanlu: ["หน้าผาก", "สูง", "ต่ำ"], tianzhai: ["ช่องระหว่างคิ้วกับตา", "กว้าง", "แคบ"], fude: ["บริเวณเหนือหางคิ้ว", "กว้าง", "แคบ"], fumu: ["ระดับคิ้วซ้าย–ขวา", "สมดุล", "ต่างกันมาก"] };
  /* ---------- ความสอดคล้องระหว่างคำบรรยายรูปร่างกับค่าที่วัดได้ ----------
     คำบรรยายหลักฐานใช้เกณฑ์ |z| ≥ 0.5 ("…กว่าค่ากลาง") และหางตาใช้ T.tiltZ — ชุดกฎด้านล่างใช้เกณฑ์เดียวกัน
     ถ้าสำนวนในคลังพูดถึงรูปร่างที่ตรงข้ามกับค่าที่วัดได้ สำนวนนั้นจะไม่ถูกใช้ (กฎเดียวกันนี้ใช้ในชุดทดสอบ) */
  var shapeWordOf = function (sz) { return sz >= T.typeZ ? "เรียวยาว" : sz <= -T.typeZ ? "ค่อนข้างกลม" : "สมส่วน"; };
  var tiltWordOf = function (tz) { return tz >= T.tiltZ ? "ชี้ขึ้น" : tz <= -T.tiltZ ? "ลาดลงนุ่ม ๆ" : "อยู่ระดับเดียวกับหัวตา"; };
  var SHAPE_RULES = [
    // [รูปแบบคำ, ค่าที่วัด, เงื่อนไขที่ถือว่าขัดกัน]
    [/ตา(?:ที่)?กลม|ดวงตากลม|ตากลมโต/, "eyeAspect", function (v) { return v >= T.typeZ; }],
    [/(?:ดวง)?ตา(?:ที่)?เรียวยาว|ตายาว/, "eyeAspect", function (v) { return v <= -T.typeZ; }],
    [/แนวตาระดับ|แนวหางตา(?:ระดับ|สมดุล)|ทั้งความยาวและแนวหางตา/, "eyeTilt", function (v) { return Math.abs(v) >= T.tiltZ; }],
    [/หางตาชี้ขึ้น/, "eyeTilt", function (v) { return v < T.tiltZ; }],
    [/หางตาลาด/, "eyeTilt", function (v) { return v > -T.tiltZ; }],
    [/คิ้ว(?:ที่)?ยาว|ยาวเกินตา|คิ้วยาวโค้ง/, "browEye", function (v) { return v <= -0.5; }],
    [/คิ้ว(?:ที่)?สั้น|คิ้วกระชับ/, "browEye", function (v) { return v >= 0.5; }],
    [/คิ้ว(?:ที่)?โก่ง|โก่งโค้ง/, "browArch", function (v) { return v <= -0.5; }],
    [/คิ้วตรง|เส้นคิ้ว(?:ค่อนข้าง)?ตรง|ที่เส้นตรง/, "browArch", function (v) { return v >= 0.5; }],
    [/สัน(?:จมูก)?ยาว|จมูกยาว/, "noseLen", function (v) { return v <= -0.5; }],
    [/จมูก(?:ที่)?(?:สั้น|กะทัดรัด)/, "noseLen", function (v) { return v >= 0.5; }],
    [/ปีกจมูก(?:ที่)?(?:กว้าง|อิ่ม|ใหญ่)/, "alarWidth", function (v) { return v <= -0.5; }],
    [/ปีกจมูก(?:ที่)?(?:แคบ|เรียว)|จมูกเรียว/, "alarWidth", function (v) { return v >= 0.5; }],
    [/ปาก(?:ที่)?กว้าง/, "mouthW", function (v) { return v <= -0.5; }],
    [/ปาก(?:ที่)?เล็ก/, "mouthW", function (v) { return v >= 0.5; }],
    [/ริมฝีปาก(?:ที่)?(?:อิ่ม|หนา)|ปากอิ่ม|เล็กแต่ริมฝีปากอิ่ม/, "lipTotal", function (v) { return v <= -0.5; }],
    [/ริมฝีปาก(?:ที่)?บาง/, "lipTotal", function (v) { return v >= 0.5; }],
    [/คาง(?:ที่)?(?:กว้าง|มนกว้าง|อิ่ม)/, "chinWidth", function (v) { return v <= -0.5; }],
    [/คาง(?:ที่)?(?:เรียว|แหลม)|คางเรียวลง/, "chinWidth", function (v) { return v >= 0.5; }],
    [/ใบหน้า(?:ที่)?กลม|หน้ากลม/, "lengthRatio", function (v) { return v >= 0.5; }],
    [/ใบหน้า(?:ที่)?ยาว|โครงหน้ายาว|หน้ายาว/, "lengthRatio", function (v) { return v <= -0.5; }],
    [/กราม(?:ที่)?(?:กว้าง|หนักแน่น)|กรามและคางหนักแน่น|ช่วงล่างกว้าง/, "jawRatio", function (v) { return v <= -0.5; }],
    [/หน้าผาก(?:ที่)?กว้าง/, "foreheadRatio", function (v) { return v <= -0.5; }]
  ];
  /** true เมื่อสำนวน text บรรยายรูปร่างที่ขัดกับค่า z ที่วัดได้ (zm = { ชื่อค่า: z }) */
  function contradicts(text, zm) {
    text = String(text || "").replace(/ร่องใต้จมูก|ใต้จมูก/g, "ร่อง"); // "ร่องใต้จมูกยาว" ไม่ใช่ "จมูกยาว"
    for (var i = 0; i < SHAPE_RULES.length; i++) {
      var R = SHAPE_RULES[i], v = zm[R[1]];
      if (typeof v === "number" && R[0].test(text) && R[2](v)) return true;
    }
    return false;
  }
  var MT_PART = { south: "หน้าผาก", center: "จมูก", east: "โหนกแก้มซ้ายภาพ", west: "โหนกแก้มขวาภาพ", north: "คาง" };
  function buildFacts(R, opt) {
    opt = opt || {};
    var I = (kb() && KB.interp) || {}, EV = (KB && KB.evidence) || {}, m = R.m, cls = R.cls, items = [];
    var topic = TOPIC_IDS.indexOf(opt.topic) >= 0 ? opt.topic : "overall";
    var add = function (id, group, label, evidence, strength, only) {
      var src = I[id]; if (!src) return;
      var meanings = {};
      Object.keys(src).forEach(function (t) {
        if (only && only.indexOf(t) < 0) return;
        // ตัดสำนวนที่บรรยายรูปร่างขัดกับค่าที่วัดได้จริง (เช่น "ตากลม" ทั้งที่วัดได้ว่าตาเรียวยาว)
        var keep = src[t].filter(function (x) { return !contradicts(x, Zm); }).map(unhedge);
        if (keep.length) meanings[t] = keep;
      });
      var tags = Object.keys(meanings); if (!tags.length) return;
      if (topic !== "overall" && meanings[topic]) strength += 0.15;
      items.push({ id: id, group: group, label: label, evidence: evidence || "", strength: Math.round(clamp(strength, 0.05, 1) * 100) / 100, tags: tags, meanings: meanings });
    };
    var Zr = function (k) { return zOf(k, m[k]); }, Zm = {};
    Object.keys(NORMS).forEach(function (k) { if (typeof m[k] === "number" && isFinite(m[k])) Zm[k] = Zr(k); });
    if (m.upperEstimated) { delete Zm.lengthRatio; delete Zm.upperShare; delete Zm.foreheadH; }
    var E = KB.elements[R.el.top.id], E2 = KB.elements[R.el.second.id];
    add("element." + R.el.top.id, "ธาตุประจำรูปหน้า", "ธาตุ" + E.th, tpl(EV.element, { lengthRatio: fx(m.lengthRatio), jawPct: fx(m.jawRatio * 100, 0) }), 0.62 + R.el.top.pct / 250);
    if (R.el.second.pct >= 12) add("element." + R.el.second.id, "ธาตุรอง", "ธาตุรองอย่างธาตุ" + E2.th, "ธาตุรอง " + R.el.second.pct + "%", 0.22 + R.el.second.pct / 300, ["personality", "social", "work"]);
    var Z = cls.zones;
    add("zone." + (Z.dominant || "balanced"), "สามส่วนของใบหน้า",
      Z.dominant ? { upper: "ใบหน้าส่วนบนเด่น", middle: "ใบหน้าส่วนกลางเด่น", lower: "ใบหน้าส่วนล่างเด่น" }[Z.dominant] : "ใบหน้าสามส่วนสมดุล",
      tpl(EV.zone, { upper: Math.round(m.upperShare * 100), middle: Math.round(m.middleShare * 100), lower: Math.round(m.lowerShare * 100) }),
      Z.dominant ? zStrength([Z.z[Z.dominant]], 0.36) : 0.4);
    var F = KB.features, lab = function (f) { return plain(F[f].cats[cls[f].cat].label); };
    add("brow." + cls.brow.cat, "คิ้ว", lab("brow"), tpl(EV.brow, { browEye: fx(m.browEye), lenRel: rel(Zr("browEye"), "ยาว", "สั้น"), archRel: rel(Zr("browArch"), "มาก", "น้อย") }),
      cls.brow.cat === "balanced" ? 0.34 : zStrength([Zr("browEye"), Zr("browArch"), Zr("browRise")]));
    if (cls.brow.note) add("brow.note." + cls.brow.note, "คิ้ว", cls.brow.note === "high" ? "คิ้วอยู่ห่างตา" : "คิ้วอยู่ใกล้ตา", tpl(EV["brow.note"], { rel: rel(Zr("browGap"), "กว้าง", "แคบ") }), zStrength([Zr("browGap")], 0.2));
    var tz = Zr("eyeTilt"), sz = Zr("eyeAspect");
    add("eye." + cls.eye.cat, "ดวงตา", lab("eye"), tpl(EV.eye, { eyeAspect: fx(m.eyeAspect, 1), shapeWord: shapeWordOf(sz), tiltWord: tiltWordOf(tz) }),
      cls.eye.cat === "balanced" ? 0.34 : zStrength([Zr("eyeAspect"), tz]));
    if (cls.eye.note !== "normal") add("eye.note." + cls.eye.note, "ดวงตา", cls.eye.note === "wide" ? "ระยะห่างระหว่างตากว้าง" : "ระยะห่างระหว่างตาชิด", tpl(EV["eye.note"], { eyeGap: fx(m.eyeGap) }), zStrength([Zr("eyeGap")], 0.2));
    add("nose." + cls.nose.cat, "จมูก", lab("nose"), tpl(EV.nose, { lenRel: rel(Zr("noseLen"), "ยาว", "สั้น"), alarRel: rel(Zr("alarWidth"), "กว้าง", "แคบ") }),
      cls.nose.cat === "balanced" ? 0.36 : zStrength([Zr("noseLen"), Zr("alarWidth")], 0.36));
    add("mouth." + cls.mouth.cat, "ปาก", lab("mouth"), tpl(EV.mouth, { mouthW: fx(m.mouthW), lipRel: rel(Zr("lipTotal"), "อิ่ม", "บาง") }),
      cls.mouth.cat === "balanced" ? 0.34 : zStrength([Zr("mouthW"), Zr("lipTotal"), Zr("mouthTilt")]));
    add("mouth.note." + cls.mouth.note, "ปาก", cls.mouth.note === "up" ? "มุมปากยกขึ้น" : "มุมปากเรียบตรง", tpl(EV["mouth.note"], { tiltPct: fx(Math.max(0, m.mouthTilt) * 100, 0) }), zStrength([Zr("mouthTilt")], 0.18));
    if (cls.mouth.lip !== "even") add("mouth.lip." + cls.mouth.lip, "ปาก", cls.mouth.lip === "upperFull" ? "ริมฝีปากบนอิ่ม" : "ริมฝีปากล่างอิ่มกว่าริมฝีปากบน", tpl(EV["mouth.lip"], { lipPct: fx(m.lipRatio * 100, 0) }), 0.26);
    var P = KB.points;
    add("yintang." + cls.yintang.cat, "อิ้นตึ๊ง", P.yintang.cats[cls.yintang.cat].label, tpl(EV.yintang, { interBrow: fx(m.interBrow) }), zStrength([Zr("interBrow")], 0.3));
    add("philtrum." + cls.philtrum.cat, "ร่องใต้จมูก", P.philtrum.cats[cls.philtrum.cat].label, tpl(EV.philtrum, { philPct: fx(m.philtrumShare * 100, 0) }), zStrength([Zr("philtrumShare")], 0.24));
    add("chin." + cls.chin.cat, "คาง", P.chin.cats[cls.chin.cat].label, tpl(EV.chin, { chinAngle: fx(m.chinAngle, 0), widthRel: rel(Zr("chinWidth"), "กว้าง", "แคบ") }), zStrength([Zr("chinWidth"), Zr("chinAngle")], 0.3));
    (R.palaces || []).forEach(function (p) {
      if (p.estimated) return;
      var K = KB.palaces[p.id], pp = PAL_PART[p.id] || [K.th, "เด่น", "กระชับ"];
      add("palace." + p.id + "." + p.level, "สิบสองวัง", K.th, tpl(EV.palace, { part: pp[0], rel: rel(p.z, pp[1], pp[2]) }), clamp(0.24 + 0.16 * Math.abs(p.z), 0.2, 0.85));
    });
    if (R.mountains) {
      var lead = R.mountains.list.filter(function (x) { return x.id === R.mountains.lead; })[0];
      var mtTh = KB.mountains.items[R.mountains.lead].th.split(" · ");
      add("mountain.lead." + R.mountains.lead, "ห้าภูเขา", mtTh[0] + "บริเวณ" + (mtTh[1] || "").replace(/\s*\(.*$/, ""), tpl(EV["mountain.lead"], { part: MT_PART[R.mountains.lead], score: R.mountains.score }), zStrength([lead ? lead.z : 0], 0.34));
      add("mountain.level." + R.mountains.level, "ห้าภูเขา", "ความสมดุลของห้าภูเขา", tpl(EV["mountain.level"], { score: R.mountains.score }), 0.3);
    }
    if (R.rivers) add("river.level." + R.rivers.level, "สี่สายน้ำ", "ความกลมกลืนของสี่สายน้ำ", tpl(EV["river.level"], { score: R.rivers.score }), 0.28);
    var aa = ageArea(opt.age);
    if (aa) add("age." + aa.from, "แผนที่อายุ", "ช่วงวัยที่ตรงกับตำแหน่ง" + aa.th, tpl(EV.age, { age: opt.age, th: aa.th }), 0.62);
    // short = ชื่อย่อที่ตัวเรียบเรียงใช้หลังเอ่ยชื่อเต็มครั้งแรก (ไม่บังคับ)
    var SHORT = { "brow.note": "ระยะคิ้วกับตา", "eye.note": "ระยะห่างของดวงตา", "mouth.note": "มุมปาก", "mouth.lip": "ริมฝีปาก", "mountain.level": "ห้าภูเขา", "river.level": "สี่สายน้ำ", "age": "ช่วงวัยนี้" };
    items.forEach(function (it) {
      var k = it.id.split(".").slice(0, 2).join("."), sh = SHORT[k] || SHORT[it.id.split(".")[0]];
      if (!sh && /^element\./.test(it.id)) sh = it.label.replace(/^ธาตุรองอย่าง/, "");
      if (!sh && /^zone\./.test(it.id)) sh = it.label.replace(/เด่น$|สมดุล$/, "");
      if (!sh && /^mountain\.lead/.test(it.id)) sh = it.label.split("บริเวณ")[0];
      if (sh && sh !== it.label) it.short = sh;
    });
    var tops = topPalaces(R.palaces || [], 1);
    var subject = {}, nick = String(opt.nickname || "").replace(/[<>{}]/g, "").trim().slice(0, 24);
    if (nick) subject.nickname = nick;
    if (aa) subject.ageBand = "ช่วงวัย " + aa.from + (aa.to >= 120 ? "+ ปี" : "–" + aa.to + " ปี");
    return {
      domain: "face", topic: topic, subject: subject,
      headline: "ธาตุ" + E.th + " " + R.el.top.pct + "% เสริมด้วยธาตุ" + E2.th,
      items: items,
      extras: { luckyColors: E.colors.map(function (c) { return c.name.replace(/\s*\(.*\)/, ""); }), tips: [E.tip].concat(tops.length ? [KB.palaces[tops[0].id].tip] : []) }
    };
  }

  var FRCore = {
    buildFacts: buildFacts, TOPIC_IDS: TOPIC_IDS, contradicts: contradicts, SHAPE_RULES: SHAPE_RULES,
    dist: dist, angleAt: angleAt, frame: frame, toAligned: toAligned, toImage: toImage, align: align, headPose: headPose,
    averageLandmarks: averageLandmarks, estimateHairline: estimateHairline, measure: measure, classify: classify,
    elementScores: elementScores, buildReading: buildReading, ageArea: ageArea, quality: quality, lightStats: lightStats,
    pickFace: pickFace, createCapture: createCapture, synthFace: synthFace,
    analyze: analyze, addStat: addStat, round: round, NORMS: NORMS, zOf: zOf, engine: "faceapi",
    palaceScores: palaceScores, topPalaces: topPalaces, mountains: mountains, rivers: rivers, regions: regions, regionLight: regionLight, lightLabel: lightLabel, inPoly: inPoly,
    browType: browType, eyeType: eyeType, noseType: noseType, mouthType: mouthType, addLead: addLead, leadsToCsv: leadsToCsv, PALACES: PALACES, THRESH: T, HAIR: HAIR, QUALITY: Q, METRICS: METRICS, ELEMENTS: ELEMENTS
  };
  if (typeof module !== "undefined" && module.exports) module.exports = FRCore;
  root.FRCore = FRCore;
})(typeof window !== "undefined" ? window : globalThis);

/* ===================================================================================== */
/* ================================== ส่วนติดต่อผู้ใช้ ================================== */
/* ===================================================================================== */
if (typeof window !== "undefined" && typeof document !== "undefined" && document.getElementById("frApp")) (window.FRDeps ? window.FRDeps.after : function (f) { f(); })(function () { // S2: runs once its files are here (faceread-deps.js)
  "use strict";
  // MP: the tier-1 face model (lensiq-face-mesh68.js) when window.LENSIQ_FACEREAD_TIER1 is on (lensiq-config.js; off), else face-api.js
  var FR = window.FRCore, KB0 = window.FR_KB, KB = KB0, MP = window.LENSIQ_FACEREAD_TIER1 === true, meshLm = null;
  /* ---------- i18n: T() = ข้อความตามภาษา (ไทยเป็นค่าเริ่มต้น) / KB จีนจาก i18n/zh-fortune-faceread.js (FR_KB_ZH) ซ้อนบน KB ไทย ---------- */
  var T = function (k, th, v) { return window.LQI18N ? LQI18N.tf(k, th, v) : th.replace(/\{(\w+)\}/g, function (m, x) { return v && v[x] != null ? v[x] : m; }); };
  var isZh = function () { return !!(window.LQI18N && LQI18N.lang === "zh"); };
  var overlay = function (base, over) {
    if (over == null) return base;
    if (Array.isArray(base)) return base.map(function (b, i) { return overlay(b, Array.isArray(over) ? over[i] : undefined); });
    if (base && typeof base === "object") {
      var o = {}; Object.keys(base).forEach(function (k) { o[k] = overlay(base[k], over[k]); }); return o;
    }
    return typeof over === typeof base || base == null ? over : base;
  };
  var kbZh = null, kbEn = null;
  var isEnL = function () { return !!(window.LQI18N && LQI18N.lang === "en"); };
  // English: FR_KB_EN from i18n/en-fortune-faceread.js (same shape as FR_KB_ZH), so page extras are not left in Thai
  function kbFor() {
    if (isEnL() && window.FR_KB_EN) return kbEn || (kbEn = overlay(KB0, window.FR_KB_EN));
    if (!isZh() || !window.FR_KB_ZH) return KB0; return kbZh || (kbZh = overlay(KB0, window.FR_KB_ZH));
  }
  var $ = function (s) { return document.querySelector(s); }; KB = kbFor(); // S2: the language may have switched (its "lq-lang") before this code ran
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var HTTPS_MSG = "บนมือถือต้องเปิดผ่าน https:// — ดูวิธีในหน้า ระบบทั้งหมด";
  var STATS_KEY = "fr-stats", PREF_KEY = "fr-prefs", FRAMES = 10, IDLE_MS = 60000;
  var lsGet = function (k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  var lsSet = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* โหมดส่วนตัว */ } };

  var video = $("#frVideo"), cam = $("#frCam"), ov = $("#frOverlay"), octx = ov.getContext("2d");
  var btnCam = $("#frStartCam"), btnRead = $("#frRead"), fileIn = $("#frFile"), qcList = $("#frQc"), countEl = $("#frCount");
  var resultSec = $("#frResult"), resCanvas = $("#frResCanvas");
  var ready = false, busy = false, looping = false, lastQ = null, lockPrev = null, current = null, forceRead = null;
  var prefs = Object.assign({ stats: true, photoOnCard: false, reco: !!(KB.recommend && KB.recommend.enabled), leads: !!(KB.leads && KB.leads.enabled) },
    lsGet(PREF_KEY, {}), { photoOnCard: false }); // the photo switch is in the share dialog now (fortune-share.js), off each time

  function engine(msg, cls) { engState = null; var e = $("#frEngine"); e.textContent = msg; e.className = "fr-engine " + (cls || ""); }
  /** ข้อความสถานะแบบมีคีย์: จำไว้เพื่อแปลใหม่เมื่อสลับภาษา */
  var engState = null;
  function engineT(k, th, v, cls) { engine(T(k, th, v), cls); engState = [k, th, v, cls]; }

  /* ---------- กล้อง (LQCam.create จาก lensiq-camera.js: สำรองข้อจำกัดเป็นขั้น, จำกล้องที่เลือก, พักเมื่อซ่อนหน้า) ---------- */
  /** ปุ่มสลับกล้อง + ตัวเลือกกล้อง (แสดงเมื่อมีกล้อง ≥ 2 ตัว) วางทับมุมขวาบนของกรอบกล้อง */
  function mountCamCtl(host, c, onError) {
    var box = document.createElement("div"); box.className = "cam-ctl"; box.hidden = true;
    var flipL = esc(T("faceread.cam.flip", "สลับกล้องหน้า/หลัง"));
    box.innerHTML = '<button type="button" class="cam-flip" aria-label="' + flipL + '" title="' + flipL + '"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h11l-3-3M20 16H9l3 3"/></svg><span>' + esc(T("faceread.cam.flipShort", "สลับกล้อง")) + '</span></button><select class="cam-pick" aria-label="' + esc(T("faceread.cam.pick", "เลือกกล้อง")) + '"></select>';
    host.append(box);
    var flip = box.querySelector(".cam-flip"), pickEl = box.querySelector(".cam-pick");
    var run = function (p) { box.classList.add("busy"); p.catch(function (e) { if (e && e.name !== "AbortError" && onError) onError(e); }).finally(function () { box.classList.remove("busy"); }); };
    flip.onclick = function () { run(c.flip()); };
    pickEl.onchange = function () { run(c.start(pickEl.value)); };
    return function render() {
      var fl = T("faceread.cam.flip", "สลับกล้องหน้า/หลัง"); flip.setAttribute("aria-label", fl); flip.title = fl;
      flip.querySelector("span").textContent = T("faceread.cam.flipShort", "สลับกล้อง"); pickEl.setAttribute("aria-label", T("faceread.cam.pick", "เลือกกล้อง"));
      var devs = c.devices.filter(function (d) { return d.deviceId; });
      box.hidden = devs.length < 2;
      pickEl.innerHTML = devs.map(function (d, i) { return '<option value="' + esc(d.deviceId) + '">' + esc(d.label || T("faceread.cam.n", "กล้อง {n}", { n: i + 1 })) + "</option>"; }).join("");
      if (c.deviceId) pickEl.value = c.deviceId;
    };
  }
  function showHttpsNote(before) {
    if (window.isSecureContext || document.querySelector(".https-note")) return;
    var p = document.createElement("p"); p.className = "https-note"; p.setAttribute("role", "alert");
    p.innerHTML = esc(T("faceread.httpsA", "บนมือถือต้องเปิดผ่าน")) + ' <b>https://</b> ' + esc(T("faceread.httpsB", "— ดูวิธีในหน้า")) + ' <a href="cameras.html">' + esc(T("faceread.httpsLink", "ระบบทั้งหมด")) + '</a>';
    before.before(p);
  }
  var camErr = function (e) {
    LQCam.logError(e);
    if (e.name === "Insecure") showHttpsNote($("#frEngine"));
    var m = { Insecure: ["faceread.eng.https", HTTPS_MSG], NotAllowedError: ["faceread.eng.denied", "ไม่ได้รับอนุญาตให้ใช้กล้อง — ใช้ปุ่ม อัปโหลดรูป แทนได้"], NotFoundError: ["faceread.eng.notFound", "ไม่พบกล้อง — ใช้ปุ่ม อัปโหลดรูป แทนได้"], NotReadableError: ["faceread.eng.busyCam", "กล้องถูกโปรแกรมอื่นใช้อยู่"] }[e.name];
    if (m) engineT(m[0], m[1], null, "err");
    else if (LQCam.errorText && !isZh()) engine(LQCam.errorText(e), "err");
    else engineT("faceread.eng.camFail", "เปิดกล้องไม่ได้: {msg}", { msg: e.message || e.name }, "err");
  };
  function layoutCam() {
    var vw = video.videoWidth, vh = video.videoHeight; if (!vw) return;
    if (ov.width !== vw || ov.height !== vh) { ov.width = vw; ov.height = vh; }
    cam.style.aspectRatio = vw + " / " + vh;
  }
  var renderCamCtl = function () {};
  var camera = LQCam.create(video, {
    facing: "user", ideal: { width: 1280, height: 720 },
    onChange: function (c, ev) {
      if (ev.type === "devices") { renderCamCtl(); return; }
      cam.classList.toggle("mirror", c.mirrored); cam.classList.toggle("live", c.active); layoutCam();
      if (ev.type === "started" && c.active) { lockPrev = null; startLoop(); }
      if (ev.type === "ended") engineT("faceread.eng.ended", "สัญญาณกล้องหลุด — กดเปิดกล้องอีกครั้ง", null, "err");
    },
    onError: function (c, e) { if (e && e.name !== "AbortError") camErr(e); }
  });
  renderCamCtl = mountCamCtl(cam, camera, camErr);
  video.addEventListener("resize", layoutCam);

  /* ---------- โมเดล (WebGL → WASM → CPU; ?cpu ข้าม WebGL) ---------- */
  // iOS 2026-11-15 (owner report: the camera opened but nothing was detected): every failure of the model or the live
  // detector ends in either a working detector or a plain TH/EN/ZH line with the photo upload as the way forward, and the
  // camera is stopped; the page never leaves a live camera that does nothing. Backup = ONE backend switch per camera start:
  // to WASM (to CPU only when the page already runs on WASM, or WASM is not registered); no further switch after that.
  // Tapping "open camera" again after the message re-arms the detector (ready) and allows one switch again.
  // Limits: model download 30 s, one detection 8 s, 3 errors in a row. Locked test: tests/e2e/faceread-webkit.e2e.mjs.
  var FAKE = !!(window.LQDetect && LQDetect.isTest()); // ?fakedet บน localhost: ตัวตรวจจับจำลองสำหรับทดสอบ ไม่โหลดโมเดล
  // iBUG 68: index of each point's mirror image (jaw, brows, nose, eyes, mouth) — used by the test seam above
  var FLIP68 = [16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0, 26, 25, 24, 23, 22, 21, 20, 19, 18, 17, 27, 28, 29, 30, 35, 34, 33, 32, 31, 45, 44, 43, 42, 47, 46, 39, 38, 37, 36, 41, 40, 54, 53, 52, 51, 50, 49, 48, 59, 58, 57, 56, 55, 64, 63, 62, 61, 60, 67, 66, 65];
  var MODEL_MS = 30000, DET_MS = 8000, ERR_MAX = 3, modelsP = null, backendNow = null, switched = false, detGen = 0, useCanvas = false, glLost = false;
  var withTimeout = LQDetect.withTimeout, failKind = LQDetect.failKind, nets = function () { return [faceapi.nets.tinyFaceDetector, faceapi.nets.faceLandmark68Net]; };
  var loadNets = function () { return Promise.all(nets().map(function (n) { return n.loadFromUri("vendor/models/"); })); };
  var TRY = " — ปิดแท็บอื่นแล้วกด เปิดกล้อง อีกครั้ง หรือใช้ปุ่ม อัปโหลดรูป แทน", NET = " — ตรวจอินเทอร์เน็ตแล้วกด เปิดกล้อง อีกครั้ง หรือใช้ปุ่ม อัปโหลดรูป แทน";
  var FAIL = { oom: "หน่วยความจำของเครื่องไม่พอสำหรับวิเคราะห์ใบหน้าสด" + TRY, detStop: "การวิเคราะห์ใบหน้าสดหยุดทำงานบนเครื่องนี้" + TRY,
    modelSlow: "เตรียมการอ่านใบหน้านานเกินไป" + NET, modelFail2: "เตรียมการอ่านใบหน้าไม่สำเร็จ" + NET, noGl: "เครื่องนี้เปิดตัวอ่านใบหน้าไม่ได้ ลองเปิดหน้านี้ด้วย Safari หรือ Chrome รุ่นล่าสุด",
    readFail2: "อ่านไม่สำเร็จ (วิเคราะห์หยุดหรือช้าเกินไป) — กด อ่านโหงวเฮ้ง อีกครั้ง หรือใช้ อัปโหลดรูป" }, failLine = function (id) { engineT("faceread.eng." + id, FAIL[id], null, "err"); };
  /** a lost WebGL context (iOS drops it under memory pressure) is handled by the live loop */
  function watchGl() { glLost = false; if (backendNow === "webgl") LQDetect.watchContextLost(function () { console.warn("faceread: WebGL context lost"); glLost = true; }); }
  // tier 1 (MP): lensiq-face-mesh68.js + the vendored MediaPipe model; create(null, FR) also switches FR to that model's calibration
  function loadModels() {
    if (FAKE) { ready = true; engineT("faceread.eng.fake", "พร้อมใช้งาน (ตัวตรวจจับจำลองสำหรับทดสอบ)", null, "ok"); return Promise.resolve("fake"); }
    if (!modelsP) modelsP = (MP || !window.FRDeps ? Promise.resolve() : window.FRDeps.faceApi()).then(function () { return withTimeout(MP ? (window.LQFaceMesh68 ? Promise.resolve() : addScript("lensiq-face-mesh68.js?v=1")).then(function () { return window.LQFaceMesh68.create(null, FR); }).then(function (lm) { meshLm = lm; return "mp"; }) : LQDetect.tfBackend().then(function (b) { return loadNets().then(function () { return b; }); }), MODEL_MS, "ModelTimeout"); }).then(function (b) { // S2: face-api.js first (FRDeps.faceApi), then the timed model load as before
      ready = true; backendNow = b; watchGl(); if (b === "webgl" || MP) engineT("faceread.eng.ready", "พร้อมใช้งาน", { b: b.toUpperCase() }, "ok");
      else engineT("faceread.eng.readySlow", "พร้อมใช้งาน (เครื่องนี้อาจอ่านผลช้ากว่าปกติเล็กน้อย)", { b: b.toUpperCase() }, "ok"); return b;
    }).catch(function (e) { console.error(e); modelsP = null; var x = /** @type {any} */ (e instanceof Error ? e : new Error(String(e))); x.lqModel = true; throw x; });
    return modelsP;
  }
  var modelMsg = function (e) { failLine(e && e.lqNoGl ? "noGl" : { oom: "oom", timeout: "modelSlow" }[failKind(e)] || "modelFail2"); }; // noGl: tier-1 model cannot run here
  /** no stale "face OK" / enabled Read button while the detector is not running */
  function invalidate() { lastQ = null; btnRead.disabled = true; octx.clearRect(0, 0, ov.width, ov.height); renderQc([{ id: "face", ok: false, label: "พบใบหน้า", tip: "ให้อยู่ในกรอบวงรี" }]); }
  /** stops the camera and the loop; the Start button comes back (the photo upload stays) */
  function stopLive() { looping = false; detGen++; invalidate(); camera.stop(); btnRead.hidden = true; btnCam.hidden = false; btnCam.disabled = false; }
  /** the live detector failed for good: a plain line, no live camera */
  function liveDead(kind) { ready = false; stopLive(); failLine(kind === "oom" ? "oom" : "detStop"); }
  /** one switch to the backup backend (models reloaded on it), else liveDead */
  async function recover(e) {
    ready = false; detGen++; invalidate(); var kind = failKind(e), next = switched || MP ? null : LQDetect.nextBackend(backendNow);
    console.warn("faceread: live detector failed (" + kind + ")" + (next ? ", switching to " + next : ""), e);
    if (!next) return liveDead(kind);
    switched = true; engineT("faceread.eng.switching", "กำลังเปลี่ยนไปใช้วิธีที่ช้ากว่าแต่ใช้ได้กับเครื่องนี้ รอสักครู่...");
    try {
      await withTimeout(LQDetect.switchBackend(next, { dispose: nets(), reload: loadNets }), MODEL_MS, "ModelTimeout");
      backendNow = next; watchGl(); ready = true; if (camera.active) engineT("faceread.eng.switched", "กล้องพร้อม (เครื่องนี้อาจอ่านช้ากว่าปกติ) — จัดใบหน้าในวงรี แล้วกด อ่านโหงวเฮ้ง", null, "ok");
    } catch (e2) { console.error(e2); modelsP = null; var k2 = failKind(e2); liveDead(k2 === "other" ? kind : k2); }
  }
  /** ทุกใบหน้าในภาพ → [{box:{x,y,width,height}, score, pts}] (พิกัดพิกเซลของ input) */
  async function detectAll(input, size) {
    var W = input.videoWidth || input.width, H = input.videoHeight || input.height;
    if (FAKE) {
      var fk = LQDetect.fake(camera.deviceId || "c1", performance.now()) || [];
      return fk.map(function (d) {
        var box = { x: d.x * W, y: d.y * H, width: d.w * W, height: d.h * H }, flip = input !== video && camera.mirrored;
        if (flip) box.x = W - box.x - box.width; // เฟรมที่ถ่ายถูกกลับด้านแล้ว
        // a test face may bring its own 68 points (0..1); on a mirrored copy they are flipped and renumbered like a real detector would
        var pts = Array.isArray(d.pts) && d.pts.length === 68 ? (flip ? FLIP68.map(function (i) { return [W - d.pts[i][0] * W, d.pts[i][1] * H]; })
          : d.pts.map(function (p) { return [p[0] * W, p[1] * H]; })) : FR.synthFace(box);
        return { box: box, score: d.score, pts: pts };
      });
    }
    if (MP) return meshLm.faces(input); // tier 1: box + 68 points in one pass; a failure there is said with the plain model line
    // .run(): face-api's task.then(ok) ignores the reject handler, so `await task` never settles when detection throws (iOS fault)
    var rs = await faceapi.detectAllFaces(input, new faceapi.TinyFaceDetectorOptions({ inputSize: size || 320, scoreThreshold: 0.45 })).withFaceLandmarks().run();
    return rs.map(function (r) {
      var b = r.detection.box;
      return { box: { x: b.x, y: b.y, width: b.width, height: b.height }, score: r.detection.score, pts: r.landmarks.positions.map(function (p) { return [p.x, p.y]; }) };
    });
  }

  /* ---------- ตรวจคุณภาพสด + วงรีนำทาง ---------- */
  var probe = document.createElement("canvas");
  function grabFrame(target, mirror) {
    var w = video.videoWidth, h = video.videoHeight;
    target.width = w; target.height = h;
    var c = target.getContext("2d", { willReadFrequently: true });
    c.save(); if (mirror) { c.translate(w, 0); c.scale(-1, 1); } c.drawImage(video, 0, 0, w, h); c.restore();
    return c;
  }
  /** คำแนะนำในรายการตรวจ (FRCore.quality ส่งเป็นภาษาไทย) → คีย์แปล */
  var QC_TIP = { "ให้ใบหน้าอยู่ในกรอบวงรี": "faceread.qc.face.tip", "เปิดกล้องหรืออัปโหลดรูป": "faceread.qc.face.tip0", "ขยับเข้าใกล้กล้องอีกนิด": "faceread.qc.size.tip",
    "มองตรงเข้ากล้อง ไม่หันซ้าย–ขวา": "faceread.qc.yaw.tip", "ตั้งศีรษะให้ตรง": "faceread.qc.roll.tip", "เพิ่มแสงด้านหน้า": "faceread.qc.light.dark",
    "แสงจ้าเกินไป": "faceread.qc.light.bright", "แสงด้านข้างไม่เท่ากัน หันเข้าหาแสง": "faceread.qc.light.side" };
  var qcTip = function (q) {
    if (q.id === "single") { var n = (String(q.tip).match(/\d+/) || [""])[0]; return T("faceread.qc.single.tip", "พบ {n} ใบหน้า ให้อยู่คนเดียวในกรอบ", { n: n }); }
    return QC_TIP[q.tip] ? T(QC_TIP[q.tip], q.tip) : q.tip;
  };
  var lastQc = [{ id: "face", ok: false, label: "พบใบหน้า", tip: "เปิดกล้องหรืออัปโหลดรูป" }];
  function renderQc(items) {
    lastQc = items;
    qcList.innerHTML = items.map(function (q) {
      return '<li class="' + (q.ok ? "ok" : "no") + '"><span class="dot" aria-hidden="true">' + (q.ok ? "✓" : "!") + "</span><span>" + esc(T("faceread.qc." + q.id, q.label)) + (q.ok || !q.tip ? "" : ' <small>— ' + esc(qcTip(q)) + "</small>") + "</span></li>";
    }).join("");
  }
  function qOk(items) { return items.length > 1 && items.every(function (q) { return q.ok || q.id === "light"; }); }
  /* ---------- face capture guide (owner order 2026-11-16, item A; lensiq-facecap.js, loaded when the camera starts) ----------
     Bank-style: an oval sized for a face at about 30-40 cm, ONE live instruction at a time (TH/EN/ZH), green when every check
     passes, 3-2-1 then an automatic capture while the face holds still (restarts if it moves), a manual capture button
     whenever exactly one face is found. Rear camera = "photograph someone else": consent tick first, wording for the person
     holding the phone. Numbers only: no picture is stored or sent; no liveness, identity or emotion check. docs/FACE-CAPTURE.md */
  var fcapP = null, fc = null, mode = "self";
  function addScript(src) { return new Promise(function (res, rej) { var s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
  function loadFaceCap() {
    if (!fcapP) fcapP = addScript("lensiq-facecap.js?v=2").catch(function () { fcapP = null; throw Object.assign(new Error("face guide script did not load"), { name: "NetworkError" }); });
    return fcapP.then(function () { fc = fc || LQFaceCap.controller({ cam: cam, canvas: ov, count: countEl, button: btnRead, busy: function () { return busy || readHeld(); }, fire: capture }); fc.setMode(mode); });
  }
  function hideHint() { if (fc) fc.hide(); }
  async function startLoop() {
    if (looping) return; looping = true; var errs = 0, noFaceSince = 0;
    while (camera.active && looping) {
      if (!busy && ready && fc && video.videoWidth) {
        var gen = detGen, now = performance.now(); try {
          if (glLost) throw Object.assign(new Error("WebGL context lost"), { name: "ContextLost" }); var W = video.videoWidth, H = video.videoHeight, input = video;
          // a phone that hands the detector blank <video> pictures: after 8 s without a face, detect on a canvas copy
          if (useCanvas && !FAKE) { grabFrame(probe, false); input = probe; }
          var list = await withTimeout(detectAll(input, 224), DET_MS, "DetectTimeout"); if (gen !== detGen || !looping) throw new Error("stale frame (detector reset)");
          errs = 0; if (list.length || FAKE || useCanvas) noFaceSince = 0; else if (!noFaceSince) noFaceSince = now;
          else if (now - noFaceSince > 8000) { useCanvas = true; console.info("faceread: no face from <video> for 8 s, detecting on a canvas copy"); }
          var pk = FR.pickFace(list, lockPrev, W, H), det = pk.index >= 0 ? list[pk.index] : null; lockPrev = pk.boxN;
          var img = fc.read(input, W, H, det), bx = det && det.box; // only the region around the face (D3): read, never kept
          lastQ = FR.quality(det, W, H, bx ? FR.lightStats(img, { x: bx.x - img.x0, y: bx.y - img.y0, width: bx.width, height: bx.height }) : null, list.length);
          if (!busy) { renderQc(lastQ); fc.frame(det, list, img, W, H, now); }
        } catch (e) { console.warn(e); if (gen === detGen && looping && (failKind(e) !== "other" || ++errs >= ERR_MAX)) { errs = 0; await recover(e); } }
      }
      await sleep(250);
    }
    looping = false; hideHint();
  }

  /* ---------- selfie or someone else (rear camera; consent tick first) ---------- */
  var modeSelf = $("#frModeSelf"), modeOther = $("#frModeOther"), consentBox = $("#frConsent"), consentOk = $("#frConsentOk");
  var askConsent = function () { engineT("faceread.eng.needConsent", "ถ่ายให้คนอื่น: ขอความยินยอมจากเจ้าตัวก่อน ติ๊กช่องยินยอม แล้วกด เปิดกล้อง", null, "ok"); };
  function setMode(m) {
    if (m !== mode) { mode = m; if (m === "other") consentOk.checked = false; }
    modeSelf.setAttribute("aria-pressed", String(mode === "self")); modeOther.setAttribute("aria-pressed", String(mode === "other"));
    consentBox.hidden = mode !== "other";
    if (!btnCam.hidden) btnCam.disabled = mode === "other" && !consentOk.checked;
    if (fc) fc.setMode(mode);
    btnRead.dataset.i18n = mode === "other" ? "faceread.frReadOther" : "faceread.frRead"; btnRead.textContent = T(btnRead.dataset.i18n, "อ่านโหงวเฮ้ง");
  }
  modeSelf.addEventListener("click", function () { if (busy || mode === "self") return; var wasLive = camera.active; setMode("self"); if (wasLive) { stopLive(); hideHint(); btnCam.click(); } });
  modeOther.addEventListener("click", function () { if (busy || mode === "other") return; if (camera.active) { stopLive(); hideHint(); } setMode("other"); askConsent(); });
  // consent withdrawn while the back camera is on (or reading): camera off at once, count cancelled, nothing read (review D1)
  consentOk.addEventListener("change", function () { if (mode === "other" && !consentOk.checked && (camera.active || busy)) { stopLive(); hideHint(); askConsent(); } setMode(mode); });
  /** a back camera reached any other way (the flip control, the camera list) without the consent tick is closed at once */
  camera.listen(function (c, ev) { if (ev.type !== "started" || !c.active) return;
    if (c.facing === "environment" && !(mode === "other" && consentOk.checked)) { stopLive(); hideHint(); setMode("other"); askConsent(); }
    else if (c.facing !== "environment" && mode === "other") setMode("self"); });

  btnCam.addEventListener("click", async function () {
    if (mode === "other" && !consentOk.checked) return setMode(mode); else btnCam.disabled = true;
    engineT("faceread.eng.opening", "กำลังเปิดกล้อง รอสักครู่...");
    try {
      // speed pass 2026-11-14: models (and the face guide script) are fetched only once the camera is open
      // LQCam's public start(id) takes no facing; flip() opens the other side (start("", {face}) inside) when the facing differs
      var want = mode === "other" ? "environment" : "user"; await (camera.facing === want ? camera.start() : camera.flip());
      // closed again at once = a back camera without the consent tick
      if (!camera.active) return; engineT("faceread.eng.loading", "กำลังเตรียมการอ่านใบหน้า รอสักครู่...");
      // never a live camera without a detector; a retry after liveDead() re-arms the detector (the models are still loaded)
      try { await Promise.all([loadModels(), loadFaceCap()]); } catch (e) { stopLive(); modelMsg(e); return; } ready = true; switched = false; $("#frCamHint").hidden = true;
      if (mode === "other") engineT("faceread.eng.camReadyRear", "กล้องหลังพร้อม — เล็งให้ใบหน้าของเขาอยู่ในวงรี พอวงรีเป็นสีเขียว จะนับ 3-2-1 แล้วถ่ายให้เอง", null, "ok");
      else engineT("faceread.eng.camReadyAuto", "กล้องพร้อม — จัดใบหน้าให้อยู่ในวงรี พอวงรีเป็นสีเขียว จะนับ 3-2-1 แล้วถ่ายให้เอง หรือกด อ่านโหงวเฮ้ง", null, "ok");
      btnCam.hidden = true; btnRead.hidden = false; } catch (e) { camErr(e); btnCam.disabled = false; setMode(mode); }
  }); // D-13: the camera-off control (#frStopCam) shows while the start button is hidden (faceread.css)
  $("#frStopCam").addEventListener("click", function () { if (busy) return; stopLive(); hideHint(); octx.clearRect(0, 0, ov.width, ov.height); setMode(mode);
    engineT("faceread.eng.camOff", "ปิดกล้องแล้ว — กด เปิดกล้อง เพื่อใช้ต่อ หรืออัปโหลดรูป", null, "ok"); });

  /* ---------- capture: automatic after 3-2-1, or the manual button at once; ~10 frames of the same face are averaged ---------- */
  async function capture() {
    if (busy || readHeld() || !camera.active) return;
    busy = true; btnRead.disabled = true; touch(); if (fc) fc.auto.hold(); var offGreen = !(fc && LQFaceCap.green(fc.state));
    try {
      countEl.textContent = T("faceread.count.reading", "กำลังอ่าน..."); countEl.classList.add("small"); countEl.hidden = false;
      // ล็อกคนแรกที่ผ่านเกณฑ์ แล้วเก็บเฉพาะเฟรมของคนนั้น (ไม่เฉลี่ยจุดของสองคนเข้าด้วยกัน)
      var capt = FR.createCapture({ minIou: 0.3, accept: function (d) { var pose = FR.headPose(d.pts); return Math.abs(pose.yaw) <= FR.QUALITY.yaw * 1.3 && Math.abs(pose.roll) <= FR.QUALITY.roll * 1.3; } });
      var frames = capt.frames, snaps = [];
      for (var i = 0; i < FRAMES + 4 && frames.length < FRAMES; i++) {
        var cv = document.createElement("canvas"); grabFrame(cv, camera.mirrored);
        var d = capt.push(await withTimeout(detectAll(cv, 320), DET_MS * 2, "DetectTimeout"), cv.width, cv.height);
        if (d) snaps.push({ cv: cv, d: d });
        countEl.textContent = T("faceread.count.pct", "กำลังอ่าน {p}%", { p: Math.round(frames.length / FRAMES * 100) });
      }
      if (mode === "other" && !consentOk.checked) return askConsent(); // consent withdrawn during the reading: nothing shown or counted, the consent line stays (N2)
      if (frames.length < 4) { if (capt.skipped) engineT("faceread.eng.otherFace", "มีใบหน้าอื่นเข้ามาในกรอบ ให้อยู่คนเดียวแล้วลองอีกครั้ง", null, "err"); else engineT("faceread.eng.unstable", "ยังจับใบหน้าได้ไม่นิ่งพอ ลองมองตรงและอยู่นิ่ง ๆ อีกครั้ง", null, "err"); return; }
      var snap = snaps[Math.floor(snaps.length / 2)], rear = mode === "other"; showResult(snap.cv, capt.average(), snap.d.box, function () { if (!offGreen && rear) engineT("faceread.eng.rearDone", "ถ่ายเสร็จแล้ว ถ้าจะถ่ายคนต่อไป ขอความยินยอมจากเจ้าตัวและติ๊กช่องยินยอมใหม่", null, "ok"); // the lines after the reading: after it is drawn, when it waited for phase 2
        if (offGreen) engineT("faceread.eng.notGreen", "ถ่ายก่อนวงรีเป็นสีเขียว ผลอาจคลาดเคลื่อน", null, "err"); }); // review D4
    } catch (e) { console.error(e); if (failKind(e) === "oom") failLine("oom"); else failLine("readFail2"); }
    finally { countEl.hidden = true; countEl.classList.remove("small"); busy = false; btnRead.disabled = readHeld() || !(fc && fc.manualOk());
      // rear mode: one tick = one person (review D2); the next person needs a new tick and a new start
      if (mode === "other") { consentOk.checked = false; if (camera.active) { stopLive(); hideHint(); } setMode(mode); } } }
  btnRead.addEventListener("click", function () { capture(); });

  /* ---------- อัปโหลดรูป ---------- */
  fileIn.addEventListener("change", async function () {
    var f = fileIn.files && fileIn.files[0]; fileIn.value = "";
    if (!f) return;
    touch();
    engineT("faceread.eng.uploading", "กำลังอ่านรูป รอสักครู่...");
    try {
      await loadModels();
      var url = URL.createObjectURL(f), img = new Image();
      await new Promise(function (res, rej) { img.onload = res; img.onerror = function () { rej(new Error(T("faceread.eng.badFile", "เปิดไฟล์รูปไม่ได้"))); }; img.src = url; });
      var sc = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight));
      var cv = document.createElement("canvas"); cv.width = Math.round(img.naturalWidth * sc); cv.height = Math.round(img.naturalHeight * sc);
      cv.getContext("2d", { willReadFrequently: true }).drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(url);
      var list = await detectAll(cv, 512); if (!list.length) list = await detectAll(cv, 320);
      var pk = FR.pickFace(list, null, cv.width, cv.height), d = pk.index >= 0 ? list[pk.index] : null;
      var light = d ? FR.lightStats(cv.getContext("2d").getImageData(0, 0, cv.width, cv.height), d.box) : null;
      var q = FR.quality(d, cv.width, cv.height, light, list.length);
      renderQc(q);
      if (!d) { engineT("faceread.eng.noFace", "ไม่พบใบหน้าในรูปนี้ ลองใช้รูปหน้าตรงที่เห็นใบหน้าชัด", null, "err"); return; }
      if (!qOk(q)) {
        engineT("faceread.eng.notPass", "รูปนี้ยังไม่ผ่านเกณฑ์ (ดูรายการตรวจด้านล่าง) ผลอาจคลาดเคลื่อน", null, "err");
        forceRead = function () { showResult(cv, d.pts, d.box); };
        $("#frForce").hidden = false;
        return;
      }
      showResult(cv, d.pts, d.box, function () { engineT("faceread.eng.photoOk", "อ่านรูปเรียบร้อย", null, "ok"); });
    } catch (e) { console.error(e); if (e && e.lqModel) modelMsg(e); else engineT("faceread.eng.photoFail", "อ่านรูปไม่สำเร็จ: {msg}", { msg: e.message || e }, "err"); }
  });
  $("#frForce").addEventListener("click", function () { $("#frForce").hidden = true; if (forceRead) forceRead(); forceRead = null; });

  /* ---------- แสดงผล ---------- */
  /* S1b: every reading (read button, automatic capture, photo, read anyway) waits here for phase 2 (faceread-deps.js). Owner entry 112
     A / B: only the latest waiting reading is drawn, once (keyed afterFull); while it waits the line says "preparing your reading" and
     the read button stays off (a failed phase 2 frees it: a new read tries phase 2 again); once drawn, the line it replaced comes back,
     then the route's own line (after). */
  var readPrev = null, PREP = ["faceread.eng.prepReading", "กำลังเตรียมคำทำนาย รอสักครู่..."]; function readHeld() { return !!window.FRDeps && window.FRDeps.waiting; }
  window.addEventListener("lq-fr-full", function (e) { if (readPrev && /** @type {CustomEvent} */ (e).detail === "loading") engineT(PREP[0], PREP[1]); else if (readPrev && camera.active && !busy) btnRead.disabled = readHeld() || !(fc && fc.manualOk()); });
  function showResult(cv, pts, box, after) { if (window.FRDeps && !window.FRDeps.full) { readPrev = readPrev || engState || ["", ""]; btnRead.disabled = true; if (window.FRDeps.fullState !== "failed") engineT(PREP[0], PREP[1]);
      return window.FRDeps.afterFull(function () { if (engState && engState[0] === PREP[0]) engineT(readPrev[0], readPrev[1], readPrev[2], readPrev[3]); readPrev = null; showResult(cv, pts, box, after); if (camera.active && !busy) btnRead.disabled = !(fc && fc.manualOk()); }, "read"); } $("#frForce").hidden = true;
    var img = cv.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, cv.width, cv.height);
    var ageV = parseInt($("#frAge").value, 10);
    var R = FR.analyze(pts, img, ageV >= 1 && ageV <= 120 ? ageV : null);
    current = { cv: cv, pts: pts, box: box, R: R, age: ageV >= 1 && ageV <= 120 ? ageV : null, narr: null }; if (window.LQSnap) window.LQSnap(); // print / share (relock18)
    drawResultImage(resCanvas, cv, pts, R);
    renderReading(R);
    narrate(false);
    if (prefs.stats) { lsSet(STATS_KEY, FR.addStat(lsGet(STATS_KEY, null), R.el.top.id)); renderStats(); }
    resultSec.hidden = false;
    $("#frCardImg").hidden = true;
    resultSec.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    $("#frResTitle").focus({ preventScroll: true });
    touch(); if (after) after();
  }

  /* ---------- คำทำนายโดยละเอียด (FortuneAI: เรียบเรียงในเครื่อง หรือ Claude AI เมื่อเซิร์ฟเวอร์เปิดและผู้ใช้ยินยอม) ---------- */
  // S1b: fortune-ai.js is phase 2 (faceread-deps.js): FA is set again, with the AI consent control, once it is in and before any reading
  var FA = window.FortuneAI || null;
  var TOPICS = [["overall", "ภาพรวม"], ["love", "ความรัก"], ["work", "การงาน"], ["money", "การเงิน"]];
  var topic = "overall", narrToken = 0, narrPress = 0;
  function renderTopics() {
    document.querySelectorAll("[data-topics]").forEach(function (box) {
      box.innerHTML = TOPICS.map(function (t) { return '<button type="button" role="radio" data-topic="' + t[0] + '" aria-checked="' + (t[0] === topic) + '">' + esc(T("faceread.topic." + t[0], t[1])) + "</button>"; }).join("");
    });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-topic]"); if (!b) return;
    if (b.dataset.topic === topic) return;
    topic = b.dataset.topic; renderTopics(); touch();
    if (current) narrate(false);
  });
  renderTopics();
  /** แสดงผลแบบย่อเมื่อ fortune-ai.js ไม่มี renderSections (เช่น โหลดไม่สำเร็จ) */
  function renderPlain(box, res) {
    box.innerHTML = (res.sections || []).map(function (sc) {
      return '<section class="fa-section"><h3>' + esc(sc.title || "") + "</h3>" + (sc.paragraphs || []).map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") + "</section>";
    }).join("");
  }
  /** ตัวสำรองเมื่อไม่มี FortuneAI เลย: ใช้ข้อความเดิมจาก buildReading */
  function legacyResult(R) {
    var rd = R.reading;
    return { source: "local", sections: [{ id: "overview", title: T("faceread.legacy.overview", "ภาพรวม"), paragraphs: [rd.overview] }, { id: "work", title: T("faceread.legacy.work", "การงาน"), paragraphs: [rd.work] },
      { id: "money", title: T("faceread.legacy.money", "การเงิน"), paragraphs: [rd.money] }, { id: "love", title: T("faceread.legacy.love", "ความรัก & มิตรภาพ"), paragraphs: [rd.love] }] };
  }
  function narrate(again) {
    if (!current) return;
    var my = ++narrToken, box = $("#frNarr"), btn = $("#frRegen"), R = current.R;
    var facts = current.facts = FR.buildFacts(R, { topic: topic, nickname: $("#frNick").value, age: current.age }); if (window.LQSnap) window.LQSnap({ again: true }); // the nickname as it is now (relock19)
    var useAI = !!(FA && FA.hasConsent && FA.hasConsent());
    box.setAttribute("aria-busy", "true"); btn.disabled = true;
    if (!box.firstChild || useAI) box.innerHTML = '<p class="fa-loading">' + esc(useAI ? T("faceread.narr.ai", "กำลังให้ผู้ช่วยเขียนคำทำนาย (Claude โดย Anthropic) เรียบเรียง...") : T("faceread.narr.local", "รอสักครู่ คำทำนายกำลังจะขึ้น...")) + "</p>";
    // owner inbox 19 / entry 20: wording seed = the facts + Thai-date month + press index (on the device; nothing stored or sent)
    // press index: 0 on a new reading / topic / name, +1 per press of "again" (the n-th press = the n-th wording)
    var press = again ? ++narrPress : (narrPress = 0), seed = FA && FA.seedFor ? FA.seedFor(["faceread", topic, facts], "m") : 0, p;
    if (press && FA && FA.seedFor) seed = FA.seedFor([seed, press], "m"); p = !FA ? Promise.resolve(legacyResult(R)) : FA.interpret(facts, { useAI: useAI, seed: seed });
    p.catch(function (e) { console.error(e); return FA && FA.compose ? FA.compose(facts, { seed: seed }) : legacyResult(R); }).then(function (res) {
      if (my !== narrToken || !current) return;
      current.narr = res;
      if (FA && FA.renderSections) FA.renderSections(box, res, { aiBadge: false }); else renderPlain(box, res);
      // owner entry 23 (2026-11-23): no AI label on the result; the consent step names the writing assistant
      var src = $("#frSrc"); src.textContent = ""; src.hidden = true; src.classList.toggle("ai", res.source === "ai");
      box.removeAttribute("aria-busy"); btn.disabled = false;
    });
  }
  $("#frRegen").addEventListener("click", function () { touch(); narrate(true); });
  $("#frNick").addEventListener("change", function () { if (current) narrate(false); });
  (window.FRDeps ? window.FRDeps.afterFull : function (/** @type {() => void} */ f) { f(); })(function () { FA = window.FortuneAI || null; if (FA && FA.consentControl) FA.consentControl($("#frConsent"), { onChange: function () { if (current) narrate(false); } }).catch(function () { /* ไม่มีเซิร์ฟเวอร์ AI — ใช้ในเครื่อง */ }); });

  /** ดึง 2–3 ประโยคสั้น (≤ max ตัวอักษร) จากคำทำนายที่เรียบเรียงแล้ว สำหรับการ์ดแชร์
      หาสำนวนจาก KB ที่ปรากฏจริงในภาพรวม/หัวข้อแรก ๆ ตามลำดับที่อ่าน แล้วตัดที่ช่องว่างระหว่างวลีให้สั้นลง */
  var CARD_HEDGE = /^(?:ตามตำรา(?:แล้ว)?|ตามความเชื่อ(?:แล้ว)?|ในความเชื่อ|ว่ากันว่า|เชื่อกันว่า|ดูเหมือนว่า|มีแนวโน้มว่า)\s*(?:บอกว่า|หมายถึง|หมายความว่า|มักตีความว่า)?\s*/;
  function shortClause(m, max) {
    var seg = String(m).replace(CARD_HEDGE, "").split(/\s+/).filter(Boolean), c = "";
    for (var i = 0; i < seg.length && c.length < 20; i++) { var nx = c ? c + " " + seg[i] : seg[i]; if (nx.length > max) break; c = nx; }
    return c.length >= 20 && !/[0-9()%]/.test(c) && !/(?:แบบนี้|อย่างนี้|ทรงนี้|ของคุณ|ว่า|ที่|และ|หรือ|เช่น|ค่อย ๆ|กับ|ให้)$/.test(c) ? c : "";
  }
  function keySentences(res, n, max, facts) {
    var secs = (res && res.sections) || [], out = [];
    var text = secs.filter(function (x) { return x.id !== "advice"; }).slice(0, 4).map(function (x) { return (x.paragraphs || []).join(" "); }).join(" ");
    var found = [];
    ((facts && facts.items) || []).forEach(function (it) {
      Object.keys(it.meanings || {}).forEach(function (k) {
        it.meanings[k].forEach(function (m) { var c = String(m).trim().replace(/[.。\s]+$/, ""), at = text.indexOf(c); if (at >= 0) found.push({ at: at, m: c }); });
      });
    });
    found.sort(function (a, b) { return a.at - b.at; });
    found.forEach(function (f) { if (out.length >= n) return; var c = shortClause(f.m, max); if (c && out.indexOf(c) < 0) out.push(c); });
    if (out.length < 2 && res && res.source === "ai") secs.slice(0, 2).forEach(function (x) { (x.paragraphs || []).forEach(function (p) { if (out.length < n) { var c = shortClause(p, max); if (c && out.indexOf(c) < 0) out.push(c); } }); });
    return out;
  }

  /** ภาพผล: ครอปรอบใบหน้า แล้วซ้อนภาพตามโหมด
     zones = แถบสามส่วน + เส้นห้าอวัยวะ + ป้ายจุดสำคัญ | palaces = สิบสองวัง | mountains = ห้าภูเขาสี่สายน้ำ | ages = แผนที่อายุ */
  var OVL_CAP_TH = {
    zones: "แถบสี = สามส่วนของใบหน้า · เส้น = ห้าอวัยวะ · ป้าย = จุดสำคัญ",
    palaces: "หมายเลข = สิบสองวัง (ตรงกับรายการด้านล่าง) · สีทอง = วังเด่น 3 อันดับ",
    mountains: "วงกลม = ห้าภูเขา (หน้าผาก จมูก โหนกแก้ม คาง) · เส้นฟ้า = สายน้ำ (ตา จมูก ปาก)",
    ages: "ตัวเลข = อายุเริ่มต้นของแต่ละช่วงในแผนที่อายุ · สีทอง = ช่วงวัยของคุณ (เมื่อกรอกอายุ)"
  };
  var OVL_CAP = function (mode) { return T("faceread.ovl." + mode, OVL_CAP_TH[mode]); };
  /** ช่วงอายุใน R.reading.age มาจาก KB ไทย — เทียบด้วยอายุเริ่ม (KB จีนเป็นออบเจ็กต์คนละตัว) */
  var sameAge = function (a, g) { return !!(a && g && a.from === g.from); };
  var ageOf = function (a) { if (!a) return null; for (var i = 0; i < KB.ageMap.length; i++) if (KB.ageMap[i].from === a.from) return KB.ageMap[i]; return a; };
  var ovlMode = "zones";
  /* opts (print, 2026-11-17): width px (re-drawn from the landmarks), photo: false = neutral outline, print: true = B/W-safe dashes + boxed labels */
  var NEUTRAL = "#f3f3f6", PRINT_DASH = { contour: [], brow: [], eye: [2, 7], nose: [16, 9], mouth: [24, 8, 4, 8] },
    PRINT_INK = { contour: "#6b7280", brow: "#5b21b6", eye: "#0e7490", nose: "#b45309", mouth: "#be123c", rule: "#6b7280" };
  function drawResultImage(canvas, src, pts, R, mode, opts) {
    mode = mode || ovlMode; opts = opts || {}; var k = (opts.width || 900) / 900, photoOn = opts.photo !== false, prn = !!opts.print;
    var F = FR.frame(pts), a = pts.map(function (p) { return FR.toAligned(F, p); });
    var browY = (function () { var s = 0; for (var i = 17; i <= 26; i++) s += a[i][1]; return s / 10; })();
    var hairY = browY - R.m.upper, noseY = a[33][1], chinY = a[8][1];
    var xs = a.map(function (p) { return p[0]; }), minX = Math.min.apply(null, xs), maxX = Math.max.apply(null, xs);
    // กรอบครอป (หน่วย IPD) สัดส่วน 4:5
    var top = hairY - 0.45, bot = chinY + 0.3, h = bot - top, w = Math.max(h * 0.8, (maxX - minX) + 1.6), cxA = (minX + maxX) / 2;
    h = w / 0.8; top = (top + bot) / 2 - h / 2;
    var W = Math.round(900 * k), H = Math.round(1125 * k), s = W / w; canvas.width = W; canvas.height = H;
    var c = canvas.getContext("2d");
    c.save();
    c.fillStyle = photoOn ? "#0e1430" : NEUTRAL; c.fillRect(0, 0, W, H);
    if (photoOn) {
      c.translate(W / 2, -top * s); c.scale(s / F.ipd, s / F.ipd); c.translate(-cxA * F.ipd, 0); c.rotate(-F.theta); c.translate(-F.c[0], -F.c[1]);
      c.imageSmoothingQuality = "high"; c.drawImage(src, 0, 0);
    }
    c.restore();
    var P = function (q) { return [W / 2 + (q[0] - cxA) * s, (q[1] - top) * s]; };
    var fs = Math.round(W / 34);
    c.font = "500 " + fs + "px Prompt, system-ui, sans-serif"; c.textBaseline = "middle";
    var line = function (idx, close, color, lw, grp) {
      c.beginPath(); idx.forEach(function (i, j) { var p = P(a[i]); if (j) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); if (close) c.closePath();
      if (prn && grp) { color = photoOn ? color : PRINT_INK[grp]; c.setLineDash(PRINT_DASH[grp].map(function (d) { return d * k; }));
        if (photoOn) { c.strokeStyle = "rgba(14,20,48,.7)"; c.lineWidth = ((lw || 3) + 3) * k; c.lineJoin = "round"; c.stroke(); } }
      c.strokeStyle = color; c.lineWidth = (lw || 3) * k * (prn && grp ? 1.25 : 1); c.lineJoin = "round"; c.stroke(); c.setLineDash([]);
    };
    var poly = function (pl, fill, stroke, lw) {
      c.beginPath(); pl.forEach(function (q, k) { var p = P(q); if (k) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath();
      if (fill) { c.fillStyle = fill; c.fill(); }
      if (stroke) { c.strokeStyle = stroke; c.lineWidth = (lw || 2) * k; c.lineJoin = "round"; c.stroke(); }
    };
    var centroid = function (pl) { var x = 0, y = 0; pl.forEach(function (q) { x += q[0]; y += q[1]; }); return P([x / pl.length, y / pl.length]); };
    var badge = function (x, y, text, bg, fg, r) {
      r = r || fs * 0.62; c.font = "600 " + Math.round(r * 1.05) + "px Prompt, system-ui, sans-serif";
      var tw = Math.max(r * 2, c.measureText(text).width + r * 0.9);
      c.fillStyle = bg; c.beginPath(); if (c.roundRect) c.roundRect(x - tw / 2, y - r, tw, r * 2, r); else c.arc(x, y, r, 0, Math.PI * 2); c.fill();
      c.strokeStyle = "rgba(14,20,48,.55)"; c.lineWidth = 1.5 * k; c.stroke();
      c.fillStyle = fg; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(text, x, y + 1); c.textAlign = "left";
    };
    var rg = function (x, y) { var r = []; for (var i = x; i <= y; i++) r.push(i); return r; };
    if (photoOn) { c.fillStyle = mode === "zones" ? "rgba(14,20,48,.18)" : "rgba(14,20,48,.34)"; c.fillRect(0, 0, W, H); }
    else { // outline, no photo
      var hl = P([(a[0][0] + a[16][0]) / 2, hairY]), j0 = P(a[0]), j16 = P(a[16]); c.beginPath(); rg(0, 16).forEach(function (i, j) { var q = P(a[i]); c[j ? "lineTo" : "moveTo"](q[0], q[1]); });
      c.quadraticCurveTo(j16[0] + (j16[0] - hl[0]) * 0.15, hl[1], hl[0], hl[1]); c.quadraticCurveTo(j0[0] - (hl[0] - j0[0]) * 0.15, hl[1], j0[0], j0[1]);
      c.strokeStyle = PRINT_INK.contour; c.lineWidth = 4 * k; c.stroke(); }

    if (mode === "palaces") {
      var tops = FR.topPalaces(R.palaces, 3).map(function (p) { return p.id; });
      R.palaces.forEach(function (p) {
        var hot = tops.indexOf(p.id) >= 0, polys = R.regions[p.id];
        polys.forEach(function (pl) { poly(pl, hot ? "rgba(250,204,21,.30)" : "rgba(34,211,238,.18)", hot ? "#facc15" : "rgba(165,243,252,.9)", hot ? 3 : 2); });
      });
      R.palaces.forEach(function (p) {
        var hot = tops.indexOf(p.id) >= 0;
        R.regions[p.id].forEach(function (pl) { var q = centroid(pl); badge(q[0], q[1], String(p.n), hot ? "#facc15" : "#fff", "#0e1430"); });
      });
      return;
    }
    if (mode === "mountains") {
      line(rg(0, 16), false, "rgba(255,255,255,.5)", 2);
      var RV = function (idx) { line(idx, true, "#67e8f9", 4); };
      RV(rg(36, 41)); RV(rg(42, 47)); RV(rg(48, 59)); line([27, 28, 29, 30], false, "#67e8f9", 4); line([31, 32, 33, 34, 35], false, "#67e8f9", 4);
      var mid = function (i, j) { return [(a[i][0] + a[j][0]) / 2, (a[i][1] + a[j][1]) / 2]; };
      var cx = (a[27][0] + a[33][0]) / 2;
      var spots = {
        south: [cx, hairY + R.m.upper * 0.45], center: mid(29, 30),
        east: [a[1][0] * 0.62 + a[39][0] * 0.38, (a[1][1] + a[29][1]) / 2], west: [a[15][0] * 0.62 + a[42][0] * 0.38, (a[15][1] + a[29][1]) / 2],
        north: [a[8][0], (a[8][1] * 0.6 + a[57][1] * 0.4)]
      };
      var lab = { south: T("faceread.mt.south", "ใต้ · หน้าผาก"), center: T("faceread.mt.center", "กลาง · จมูก"), east: T("faceread.mt.east", "ตะวันออก"), west: T("faceread.mt.west", "ตะวันตก"), north: T("faceread.mt.north", "เหนือ · คาง") };
      var lead = R.mountains.lead;
      R.mountains.list.forEach(function (mt) {
        var p = P(spots[mt.id]), rr = s * (0.16 + 0.03 * Math.max(-1.5, Math.min(1.5, mt.z)));
        c.beginPath(); c.arc(p[0], p[1], rr, 0, Math.PI * 2);
        c.fillStyle = mt.id === lead ? "rgba(250,204,21,.32)" : "rgba(196,181,253,.25)"; c.fill();
        c.strokeStyle = mt.id === lead ? "#facc15" : "#c4b5fd"; c.lineWidth = (mt.id === lead && prn ? 6 : 3) * k; c.stroke();
        badge(p[0], p[1] + rr + fs * 0.75, lab[mt.id], mt.id === lead ? "#facc15" : "rgba(255,255,255,.95)", "#0e1430", fs * 0.5);
      });
      return;
    }
    if (mode === "ages") {
      var ages = R.regions.age, cur = ageOf(R.reading.age);
      KB.ageMap.forEach(function (g) {
        if (g.region === "rim") return;
        var on = sameAge(cur, g);
        (ages[g.region] || []).forEach(function (pl) { poly(pl, on ? "rgba(250,204,21,.35)" : "rgba(255,255,255,.07)", on ? "#facc15" : "rgba(255,255,255,.45)", on ? 4 : 1.5); });
      });
      if (cur && cur.region === "rim") poly(ages.rim[0], null, "#facc15", 5);
      KB.ageMap.forEach(function (g) {
        if (g.region === "rim") return;
        var on = sameAge(cur, g), pl = (ages[g.region] || [])[0]; if (!pl) return;
        var q = centroid(pl);
        if (g.region === "bridge") q = centroid(ages.bridge[0]);
        badge(q[0], q[1], g.from + (on ? "–" + g.to : ""), on ? "#facc15" : "rgba(255,255,255,.92)", "#0e1430", fs * (on ? 0.6 : 0.46));
      });
      if (cur) badge(W / 2, H - fs * 1.4, T("faceread.ages.badge", "ช่วงวัยของคุณ: {th} ({from}–{to} ปี)", { th: cur.th, from: cur.from, to: cur.to >= 120 ? "100+" : cur.to }), "#facc15", "#0e1430", fs * 0.6);
      return;
    }
    // zones (ค่าเริ่มต้น)
    var x0 = P([minX - 0.12, 0])[0], x1 = P([maxX + 0.12, 0])[0];
    var bands = [[hairY, browY, "rgba(103,79,242,.16)", T("faceread.band.upper", "บน")], [browY, noseY, "rgba(34,211,238,.14)", T("faceread.band.middle", "กลาง")], [noseY, chinY, "rgba(240,180,60,.16)", T("faceread.band.lower", "ล่าง")]];
    c.font = "500 " + fs + "px Prompt, system-ui, sans-serif";
    bands.forEach(function (b, i) {
      var y0 = P([0, b[0]])[1], y1 = P([0, b[1]])[1];
      if (photoOn) { c.fillStyle = b[2]; c.fillRect(x0, y0, x1 - x0, y1 - y0); }
      c.strokeStyle = photoOn ? "rgba(255,255,255,.55)" : PRINT_INK.rule; c.lineWidth = 2 * k; c.setLineDash(i === 0 && R.m.upperEstimated ? [10 * k, 8 * k] : []);
      c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y0); c.stroke(); c.setLineDash([]);
      var share = Math.round([R.m.upperShare, R.m.middleShare, R.m.lowerShare][i] * 100);
      pill(c, b[3] + " " + share + "%", 14 * k, (y0 + y1) / 2, fs * 0.85, "left", "rgba(14,20,48,.78)", "#fff");
    });
    var yc = P([0, chinY])[1]; c.strokeStyle = photoOn ? "rgba(255,255,255,.55)" : PRINT_INK.rule; c.beginPath(); c.moveTo(x0, yc); c.lineTo(x1, yc); c.stroke();
    line(rg(0, 16), false, "rgba(255,255,255,.75)", 3, "contour");
    line(rg(17, 21), false, "#c4b5fd", 3, "brow"); line(rg(22, 26), false, "#c4b5fd", 3, "brow");
    line(rg(36, 41), true, "#67e8f9", 3, "eye"); line(rg(42, 47), true, "#67e8f9", 3, "eye");
    line(rg(27, 30), false, "#fcd34d", 3, "nose"); line([31, 32, 33, 34, 35], false, "#fcd34d", 3, "nose");
    line(rg(48, 59), true, "#fda4af", 3, "mouth");
    var mp = function (i, j) { return [(a[i][0] + a[j][0]) / 2, (a[i][1] + a[j][1]) / 2]; };
    var labels = [
      [[a[27][0], hairY], R.m.upperEstimated ? T("faceread.lbl.hairEst", "แนวผม (ประมาณการ)") : T("faceread.lbl.hair", "แนวผม"), "R"],
      [mp(21, 22), T("faceread.lbl.yintang", "อิ้นตึ๊ง"), "L"],
      [a[33], T("faceread.lbl.nose", "จมูก (ทรัพย์)"), "R"],
      [mp(33, 51), T("faceread.lbl.philtrum", "ร่องใต้จมูก"), "L"],
      [a[54], T("faceread.lbl.mouth", "มุมปาก"), "R"],
      [a[8], T("faceread.lbl.chin", "คาง"), "L"]
    ];
    c.font = "500 " + fs + "px Prompt, system-ui, sans-serif";
    labels.forEach(function (l) {
      var p = P(l[0]), right = l[2] === "R", lx = right ? W - 14 * k : 14 * k;
      c.strokeStyle = photoOn ? "rgba(255,255,255,.8)" : PRINT_INK.rule; c.lineWidth = 2 * k;
      c.beginPath(); c.arc(p[0], p[1], 6 * k, 0, Math.PI * 2); c.fillStyle = photoOn ? "#22d3ee" : "#0e1430"; c.fill();
      var tw = c.measureText(l[1]).width + fs, ex = right ? lx - tw : lx + tw;
      c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(ex, p[1]); c.stroke();
      pill(c, l[1], lx, p[1], fs * 0.85, right ? "right" : "left", "rgba(255,255,255,.95)", "#0e1430", prn);
    });
  }
  function setOverlay(mode) {
    ovlMode = mode;
    document.querySelectorAll(".fr-ovl button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.mode === mode ? "true" : "false"); });
    $("#frOvlCap").textContent = OVL_CAP(mode);
    if (current) drawResultImage(resCanvas, current.cv, current.pts, current.R, mode);
  }
  document.querySelectorAll(".fr-ovl button").forEach(function (b) { b.addEventListener("click", function () { touch(); setOverlay(b.dataset.mode); }); });
  // print figure (fortune-print.js LQPrint.figure): the overlay on screen re-drawn from the landmarks in memory, on this device only
  (window.LQPrintFig = window.LQPrintFig || {})["#frResult"] = function (o) {
    return current && current.R && window.LQPrint ? window.LQPrint.figure(o, { page: "faceread", mode: ovlMode, neutral: NEUTRAL,
      alt: $("#frResCanvas").getAttribute("aria-label"), draw: function (cv, op) { drawResultImage(cv, current.cv, current.pts, current.R, ovlMode, op); },
      head: ["frElName", "frElPct", "frElShape"], cap: "frOvlCap", consent: ["frConsent", "frConsentLine"] }) : null; };
  function pill(c, text, x, y, size, align, bg, fg, boxed) {
    c.font = "500 " + Math.round(size) + "px Prompt, system-ui, sans-serif";
    var w = c.measureText(text).width + size, h = size * 1.6, x0 = align === "right" ? x - w : x;
    c.fillStyle = boxed ? "#ffffff" : bg; c.beginPath();
    if (c.roundRect) c.roundRect(x0, y - h / 2, w, h, h / 2); else c.rect(x0, y - h / 2, w, h);
    c.fill(); if (boxed) { c.strokeStyle = "#0e1430"; c.lineWidth = Math.max(1.5, size / 14); c.setLineDash([]); c.stroke(); }
    c.fillStyle = boxed ? "#0e1430" : fg; c.textAlign = "left"; c.textBaseline = "middle"; c.fillText(text, x0 + size / 2, y + 1);
  }

  /** เหตุผลที่แนวผมเป็นค่าประมาณการ (FRCore ส่งเป็นภาษาไทย) → คีย์แปล */
  var HAIR_R = { "ไม่มีข้อมูลภาพ": "faceread.hair.r.noImg", "ภาพไม่ครอบคลุมหน้าผาก": "faceread.hair.r.cover", "หน้าผากถูกปิดหรือแสงไม่พอ": "faceread.hair.r.blocked",
    "แนวผมอยู่นอกภาพ": "faceread.hair.r.out", "ไม่พบขอบแนวผม": "faceread.hair.r.none", "ตำแหน่งที่พบไม่สมเหตุสมผล": "faceread.hair.r.odd" };
  var fmt = function (v, d) { return typeof v === "number" ? (Math.round(v * Math.pow(10, d)) / Math.pow(10, d)).toFixed(d) : String(v); };
  var zTxt = function (zv) { return Math.abs(zv) < 0.05 ? "z 0.0" : "z " + (zv > 0 ? "+" : "−") + fmt(Math.abs(zv), 1); };
  function renderReading(R) {
    var rd = R.reading, E = KB.elements[R.el.top.id], E2 = KB.elements[R.el.second.id], cls = R.cls, m = R.m;
    $("#frElement").style.setProperty("--el", E.color);
    $("#frElement").style.setProperty("--el-soft", E.soft);
    $("#frElName").textContent = T("faceread.el.name", "ธาตุ{el}", { el: E.th });
    // the balance in words, not a percentage (owner inbox entries 47 item 5 / 54); the bars below keep the numbers
    $("#frElPct").textContent = R.el.second.pct >= 15 ? T("faceread.el.balance", "เด่น เสริมด้วยธาตุ{el}", { el: E2.th }) : T("faceread.el.balanceOne", "เด่นชัด");
    $("#frElShape").textContent = E.shape;
    $("#frElSecond").innerHTML = T("faceread.el.second", "ธาตุรอง: <b>{el}</b> {pct}%", { el: esc(E2.th), pct: R.el.second.pct });
    $("#frElBars").innerHTML = R.el.ranked.map(function (r) {
      var e = KB.elements[r.id];
      return '<div class="elbar"><span>' + esc(e.th) + '</span><i style="--w:' + r.pct + '%;--c:' + e.color + '"></i><b>' + r.pct + "%</b></div>";
    }).join("");
    $("#frElTraits").innerHTML = E.traits.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("");

    // สิบสองวัง
    var PK = KB.palaces, tops = FR.topPalaces(R.palaces, 3);
    $("#frPalTop").innerHTML = T("faceread.pal.top", "วังเด่นของคุณ: {list} — กดปุ่ม <b>สิบสองวัง</b> ใต้ภาพเพื่อดูตำแหน่ง", { list: tops.map(function (p) { return "<b>" + esc(PK[p.id].th) + "</b>"; }).join(" · ") });
    $("#frPalaces").innerHTML = R.palaces.map(function (p) {
      var K = PK[p.id], hot = tops.some(function (t) { return t.id === p.id; }), lt = FR.lightLabel(p.light);
      return '<li class="pal ' + p.level + (hot ? " hot" : "") + '"><span class="pal-n" aria-hidden="true">' + p.n + "</span><div>" +
        '<div class="pal-h"><b>' + esc(K.th) + "</b>" + (K.cn && K.cn !== K.th ? ' <span class="cn">' + esc(K.cn) + "</span>" : "") +
        '<span class="pal-lv">' + esc(KB.palaceLevels[p.level]) + "</span>" + (p.estimated ? '<span class="est">' + esc(T("faceread.pal.est", "ประมาณการ")) + "</span>" : "") +
        (lt ? '<span class="pal-lt">' + esc(KB.lightLabels[lt]) + "</span>" : "") + "</div>" +
        '<p class="pal-w">' + esc(T("faceread.pal.measure", "{where} · วัดจาก {proxy} = {v} ({z})", { where: K.where, proxy: K.proxy, v: fmt(p.value, p.key === "browAsym" ? 3 : 2), z: p.estimated ? T("faceread.pal.noHair", "ไม่พบแนวผม ใช้ค่ากลาง") : zTxt(p.z) })) + "</p>" +
        "<p>" + esc(K.levels[p.level]) + '</p><p class="pal-tip">' + esc(T("faceread.pal.tip", "เคล็ด: {tip}", { tip: K.tip })) + "</p></div></li>";
    }).join("");
    $("#frPalNote").textContent = T("faceread.pal.note", "{high} / {mid} / {low} = บริเวณนั้นเด่น ใกล้ค่ากลาง หรือกระชับกว่าค่ากลาง ทุกระดับมีความหมายดีในแบบของตัวเอง", { high: KB.palaceLevels.high, mid: KB.palaceLevels.mid, low: KB.palaceLevels.low }) + " · " +
      (R.light ? T("faceread.pal.lightNote", "ป้ายความสว่าง: {note}", { note: KB.lightNote }) : "");

    // ห้าภูเขา สี่สายน้ำ
    var MT = KB.mountains, RV = KB.rivers, pct = function (zv) { return Math.round(Math.max(6, Math.min(100, 50 + zv * 20))); };
    $("#frMtScore").textContent = R.mountains.score;
    $("#frMountains").innerHTML = R.mountains.list.map(function (x) {
      var K = MT.items[x.id];
      return '<li class="' + (x.id === R.mountains.lead ? "lead" : "") + '"><span><b>' + esc(K.th) + '</b> <span class="cn">' + esc(K.cn) + "</span><small>" + esc(K.meaning) + "</small></span>" +
        '<i class="mbar" style="--w:' + pct(x.z) + '%"></i><em>' + (x.estimated ? esc(T("faceread.mt.est", "ประมาณการ")) : zTxt(x.z)) + "</em></li>";
    }).join("");
    $("#frMtText").textContent = MT.levels[R.mountains.level] + (isZh() ? "" : " ") + MT.lead[R.mountains.lead];
    $("#frRvScore").textContent = R.rivers.score;
    $("#frRivers").innerHTML = R.rivers.list.map(function (x) {
      var K = RV.items[x.id];
      return '<li><span><b>' + esc(K.th) + '</b> <span class="cn">' + esc(K.cn) + "</span><small>" + esc(K.meaning) + "</small></span>" +
        (x.score == null ? '<i class="mbar off"></i><em>—</em>' : '<i class="mbar" style="--w:' + x.score + '%"></i><em>' + x.score + "</em>") + "</li>";
    }).join("");
    $("#frRvText").textContent = RV.levels[R.rivers.level];

    // ตารางห้าอวัยวะ + จุดสำคัญ
    var f = KB.features, p = KB.points;
    var row = function (name, val, cat) { return "<tr><th scope=\"row\">" + esc(name) + "</th><td>" + val + "</td><td><b>" + esc(cat.label) + "</b>" + (cat.how ? "<br><small>" + esc(cat.how) + "</small>" : "") + "</td><td>" + esc(cat.meaning) + "</td></tr>"; };
    var rows = [
      row(T("faceread.f.brow", "คิ้ว"), T("faceread.f.brow.v", "ยาว {len}× ของตา<br>โก่ง {arch} · หางคิ้ว {rise}", { len: fmt(m.browEye, 2), arch: fmt(m.browArch, 3), rise: (m.browRise >= 0 ? "+" : "") + fmt(m.browRise, 3) }), f.brow.cats[cls.brow.cat]),
      row(T("faceread.f.eye", "ตา"), T("faceread.f.eye.v", "ยาว/สูง {asp}<br>หางตา {tilt} · ระยะหัวตา {gap}×", { asp: fmt(m.eyeAspect, 2), tilt: (m.eyeTilt >= 0 ? "+" : "") + fmt(m.eyeTilt, 3), gap: fmt(m.eyeGap, 2) }), f.eye.cats[cls.eye.cat]),
      row(T("faceread.f.nose", "จมูก"), T("faceread.f.nose.v", "ยาว {len} IPD<br>ฐาน {alar}× ระยะหัวตา", { len: fmt(m.noseLen, 2), alar: fmt(m.alarWidth, 2) }), f.nose.cats[cls.nose.cat]),
      row(T("faceread.f.mouth", "ปาก"), T("faceread.f.mouth.v", "กว้าง {w} IPD<br>ริมฝีปาก {lip} IPD · บน/ล่าง {ratio}", { w: fmt(m.mouthW, 2), lip: fmt(m.lipTotal, 2), ratio: fmt(m.lipRatio, 2) }), f.mouth.cats[cls.mouth.cat]),
      row(T("faceread.f.ear", "หู"), "—", f.ear.cats.na),
      row(T("faceread.f.yintang", "อิ้นตึ๊ง (หว่างคิ้ว)"), T("faceread.f.yintang.v", "{v}× ความยาวตา", { v: fmt(m.interBrow, 2) }), p.yintang.cats[cls.yintang.cat]),
      row(T("faceread.f.philtrum", "ร่องใต้จมูก"), T("faceread.f.philtrum.v", "{v}% ของส่วนล่าง", { v: fmt(m.philtrumShare * 100, 0) }), p.philtrum.cats[cls.philtrum.cat]),
      row(T("faceread.f.corner", "มุมปาก"), (m.mouthTilt >= 0 ? "+" : "") + fmt(m.mouthTilt, 3), { label: cls.mouth.note === "up" ? T("faceread.f.corner.up", "มุมปากยกขึ้น") : T("faceread.f.corner.level", "มุมปากเรียบตรง"), meaning: f.mouth.notes[cls.mouth.note].split(": ")[1] }),
      row(T("faceread.f.chin", "คาง"), T("faceread.f.chin.v", "มุม {a}°<br>กว้าง {w}× โหนกแก้ม", { a: fmt(m.chinAngle, 0), w: fmt(m.chinWidth, 2) }), p.chin.cats[cls.chin.cat])
    ];
    $("#frFeatures").innerHTML = rows.join("");

    // สามส่วน
    var Z = KB.zones, zs = [["upper", m.upperShare], ["middle", m.middleShare], ["lower", m.lowerShare]];
    $("#frZones").innerHTML = zs.map(function (zz) {
      var k = zz[0], dom = cls.zones.dominant === k;
      return '<div class="zone' + (dom ? " dom" : "") + '"><div class="zbar"><i style="--w:' + Math.round(zz[1] * 100 / 0.5) + '%"></i></div><div><b>' + esc(Z[k].th) + "</b> " + Math.round(zz[1] * 100) + "%" +
        (k === "upper" && m.upperEstimated ? ' <span class="est">' + esc(T("faceread.zone.est", "ประมาณการ")) + "</span>" : "") + "<small>" + esc(Z[k].age) + " · " + esc(Z[k].theme) + "</small></div></div>";
    }).join("");
    $("#frZoneText").textContent = (cls.zones.dominant ? Z[cls.zones.dominant].dominant : Z.balanced) + (isZh() ? "" : " ") +
      T("faceread.zone.cmp", "(เทียบกับค่ากลางของชุดสอบเทียบ{est})", { est: m.upperEstimated ? T("faceread.zone.cmpEst", " · แนวผมเป็นค่าประมาณการ จึงเทียบเฉพาะส่วนกลางกับส่วนล่าง") : "" });

    // แผนที่อายุ
    var aa = rd.age;
    $("#frAges").innerHTML = KB.ageMap.map(function (g) {
      var on = sameAge(aa, g);
      return '<li class="' + (on ? "on" : "") + '"><b>' + esc(g.to >= 120 ? T("faceread.age.plus", "{from}+ ปี", { from: g.from }) : T("faceread.age.range", "{from}–{to} ปี", { from: g.from, to: g.to })) + "</b><span>" + esc(g.th) + "</span>" +
        (on ? '<p>' + esc(g.msg) + '</p><p class="pos">' + esc(T("faceread.age.pos", "ตำแหน่ง: {pos}", { pos: g.pos })) + "</p>" : "") + "</li>";
    }).join("");
    $("#frAgeHint").textContent = aa ? T("faceread.age.hintOn", "ไฮไลต์ช่วงวัยปัจจุบันของคุณ — กดปุ่ม แผนที่อายุ ใต้ภาพเพื่อดูตำแหน่งบนใบหน้า") : T("faceread.age.hintOff", "กรอกอายุ (ไม่บังคับ) ก่อนอ่าน เพื่อดูตำแหน่งที่เด่นในช่วงวัยของคุณ (ตำราย่อ 100 ตำแหน่งเป็น 13 ช่วง)");

    // เคล็ดเสริมดวง & สีมงคล
    var palTip = tops.length ? [PK[tops[0].id].th + (isZh() ? "：" : ": ") + PK[tops[0].id].tip] : [];
    var tips = [E.tip, f.nose.tip, p.yintang.tip, f.mouth.tip].filter(Boolean);
    $("#frTips").innerHTML = tips.concat(palTip, KB.generalTips.slice(0, 1)).map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("");
    $("#frColors").innerHTML = E.colors.map(function (c) { return '<li><i style="background:' + c.hex + '"></i>' + esc(c.name) + "</li>"; }).join("");

    renderReco(R);
    // แนะนำการแต่งลุค (lensiq-look.js): ผู้ใหญ่เท่านั้น ซ่อนเมื่อระบบดูแลภาวะวิกฤตทำงาน ไม่เก็บภาพ ไม่ผูกกับสินค้า
    var W8 = /** @type {any} */ (window); if (W8.LQLook) W8.LQLook.render($("#frLook"), R);
    renderLeadForm();

    // วิธีคำนวณ
    $("#frHairNote").textContent = T("faceread.hair", "แนวผม: {v}", { v: R.hair.estimated
      ? T("faceread.hair.est", "ประมาณการ ({reason}) ใช้ความสูงหน้าผาก = ส่วนกลาง × {r} (ค่ามัธยฐานของชุดสอบเทียบ)", { reason: HAIR_R[R.hair.reason] ? T(HAIR_R[R.hair.reason], R.hair.reason) : R.hair.reason, r: FR.HAIR.fallbackRatio })
      : T("faceread.hair.found", "ตรวจพบจากการเปลี่ยนสีผิว→ผม (YCbCr)") });
    $("#frRaw").innerHTML = FR.METRICS.map(function (mm) {
      var v = m[mm[0]], zv = FR.NORMS[mm[0]] ? FR.zOf(mm[0], v) : null;
      return "<tr><td>" + esc(T("faceread.m." + mm[0], mm[1])) + "</td><td class=\"num\">" + fmt(v, mm[0] === "chinAngle" || mm[0] === "jawCorner" || mm[0] === "roll" ? 1 : 3) + "</td><td>" + esc(T("faceread.m." + mm[0] + ".p", mm[2])) + (zv != null ? "<br><small>z = " + fmt(zv, 2) + " (" + esc(T("faceread.raw.median", "ค่ากลาง {v}", { v: FR.NORMS[mm[0]][0] })) + ")</small>" : "") + "</td></tr>";
    }).join("");
    $("#frScoreRaw").innerHTML = R.el.ranked.map(function (r) { return "<li>" + esc(T("faceread.score.el", "{el}: คะแนน {s} → {pct}%", { el: KB.elements[r.id].th, s: fmt(r.score, 2), pct: r.pct })) + "</li>"; }).join("") +
      "<li>" + esc(T("faceread.score.mt", "ห้าภูเขา: 100 − 14×(ส่วนเบี่ยงเบนของค่า z ทั้งห้า = {sd}) − 6×(ความต่างโหนกแก้มซ้าย–ขวา) → {score}", { sd: fmt(R.mountains.spread, 2), score: R.mountains.score })) + "</li>" +
      "<li>" + esc(T("faceread.score.rv", "สี่สายน้ำ: {how} → {score}", { how: KB.rivers.how, score: R.rivers.score })) + "</li>";
    var zz = function (k) { return zTxt(FR.zOf(k, m[k])); };
    $("#frTypeHow").innerHTML = [
      T("faceread.how.brow", "ชนิดคิ้ว: ความยาวคิ้ว÷ตา ({a}), ความโก่ง ({b}), หางคิ้วสูง/ต่ำ ({c}) — วัดความหนาและเส้นขนคิ้วไม่ได้", { a: zz("browEye"), b: zz("browArch"), c: zz("browRise") }),
      T("faceread.how.eye", "ชนิดตา: ยาว÷สูง ({a}), หางตาชี้ขึ้น ({b}) — วัดชั้นตาและแววตาไม่ได้", { a: zz("eyeAspect"), b: zz("eyeTilt") }),
      T("faceread.how.nose", "ชนิดจมูก: ปีกจมูก ({a}), ความยาว ({b}) — ความโด่งต้องมองด้านข้าง จึงไม่ได้วัด", { a: zz("alarWidth"), b: zz("noseLen") }),
      T("faceread.how.mouth", "ชนิดปาก: ความกว้าง ({a}), ความอิ่ม ({b}), มุมปาก ({c})", { a: zz("mouthW"), b: zz("lipTotal"), c: zz("mouthTilt") }),
      T("faceread.how.rule", "เกณฑ์: |z| ≥ {t} ถือว่าลักษณะชัด, วังแบ่ง 3 ระดับที่ z = ±{p}", { t: FR.THRESH.typeZ, p: FR.THRESH.palaceZ })
    ].map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("");
  }

  /* ---------- ของแนะนำตามธาตุ (ตั้งค่าได้ใน KB.recommend และแผงตั้งค่า) ---------- */
  function renderReco(R) {
    var RC = KB.recommend, box = $("#frReco");
    if (!RC || !prefs.reco || !R) { box.hidden = true; return; }
    var E = KB.elements[R.el.top.id], items = (RC.items && RC.items[R.el.top.id]) || [];
    box.hidden = !items.length;
    box.style.setProperty("--el", E.color);
    $("#frRecoTitle").textContent = T("faceread.reco.title", "{title} · ธาตุ{el}{brand}", { title: RC.title, el: E.th, brand: RC.brand ? " — " + RC.brand : "" });
    $("#frRecoList").innerHTML = items.map(function (it) {
      return '<li><span class="reco-tag">' + esc(it.tag || "") + "</span><b>" + esc(it.name) + "</b><small>" + esc(it.desc || "") + "</small></li>";
    }).join("");
    $("#frRecoPromo").textContent = RC.promo || "";
    $("#frRecoPromo").hidden = !RC.promo;
    $("#frRecoNote").textContent = RC.note || "";
  }

  /* ---------- ฟอร์มรับข้อมูล (ปิดเป็นค่าเริ่มต้น ต้องติ๊กยินยอม) ---------- */
  var LEADS_KEY = "fr-leads", LD = KB.leads || {};
  function renderLeadTexts() {
    LD = KB.leads || {};
    $("#frLeadTitle").textContent = LD.title || "";
    $("#frLeadLead").textContent = LD.lead || "";
    $("#frLeadNickL").textContent = LD.nick || "ชื่อเล่น";
    $("#frLeadContactL").textContent = LD.contact || "ช่องทางติดต่อ";
    $("#frLeadConsentT").textContent = LD.consent || "";
  }
  renderLeadTexts();
  var LEAD_ERR = { "กรอกชื่อเล่นและช่องทางติดต่อ": "faceread.lead.err.empty", "กรุณาติ๊กยินยอมก่อนส่ง": "faceread.lead.err.consent" };
  function renderLeadForm() {
    $("#frLead").hidden = !prefs.leads || !current;
    $("#frLeadMsg").textContent = ""; $("#frLeadMsg").className = "fr-lead-msg";
  }
  $("#frLeadForm").addEventListener("submit", function (e) {
    e.preventDefault(); touch();
    var r = FR.addLead(lsGet(LEADS_KEY, []), { nick: $("#frLeadNick").value, contact: $("#frLeadContact").value, consent: $("#frLeadConsent").checked, consentText: LD.consent, element: current ? KB.elements[current.R.el.top.id].th : "" });
    var msg = $("#frLeadMsg");
    if (!r.ok) { msg.textContent = LEAD_ERR[r.error] ? T(LEAD_ERR[r.error], r.error) : r.error; msg.className = "fr-lead-msg err"; return; }
    lsSet(LEADS_KEY, r.list);
    this.reset(); msg.textContent = LD.thanks || T("faceread.lead.saved", "บันทึกแล้ว"); msg.className = "fr-lead-msg ok";
    renderLeadCount();
  });
  function renderLeadCount() { var n = lsGet(LEADS_KEY, []).length; $("#frLeadCount").textContent = T("faceread.lead.count", "ข้อมูลลูกค้าในเครื่องนี้: {n} รายการ", { n: n }); $("#frLeadsCsv").disabled = !n; }
  $("#frSetReco").checked = !!prefs.reco;
  $("#frSetLeads").checked = !!prefs.leads;
  $("#frSetReco").addEventListener("change", function () { prefs.reco = this.checked; lsSet(PREF_KEY, prefs); if (current) renderReco(current.R); });
  $("#frSetLeads").addEventListener("change", function () { prefs.leads = this.checked; lsSet(PREF_KEY, prefs); renderLeadForm(); });
  $("#frLeadsCsv").addEventListener("click", function () {
    var csv = FR.leadsToCsv(lsGet(LEADS_KEY, []));
    if (isZh()) { var nl = csv.indexOf("\r\n"), head = T("faceread.csv.head", "").split(","); // หัวตารางภาษาจีน (ข้อมูลแต่ละแถวไม่เปลี่ยน)
      if (head.length === 5) csv = "\ufeff" + head.map(function (h) { return '"' + h + '"'; }).join(",") + (nl >= 0 ? csv.slice(nl) : ""); }
    var blob = new Blob([csv], { type: "text/csv;charset=utf-8" }), u = URL.createObjectURL(blob);
    var a = document.createElement("a"); a.href = u; a.download = "lensiq-faceread-leads.csv"; document.body.append(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(u); }, 1000);
  });
  $("#frLeadsClear").addEventListener("click", function () { if (confirm(T("faceread.lead.clearQ", "ลบข้อมูลลูกค้าทั้งหมดในเครื่องนี้?"))) { try { localStorage.removeItem(LEADS_KEY); } catch (e) { /* ไม่เป็นไร */ } renderLeadCount(); } });
  renderLeadCount();

  /* ---------- การ์ดแชร์ 1080×1350 ---------- */
  function wrapTh(c, text, maxW) {
    var segs = (typeof Intl !== "undefined" && Intl.Segmenter) ? Array.from(new Intl.Segmenter(isZh() ? "zh" : "th", { granularity: "word" }).segment(text), function (s) { return s.segment; }) : text.split("");
    var lines = [], cur = "";
    segs.forEach(function (sg) { if (c.measureText(cur + sg).width > maxW && cur) { lines.push(cur.trim()); cur = sg.trimStart(); } else cur += sg; });
    if (cur.trim()) lines.push(cur.trim());
    return lines;
  }
  /** โหมดจีน: ประโยคเด่นของการ์ดจาก i18n/zh-kb-face.js (หมวดที่เด่นที่สุดก่อน) — ไม่ใช้สำนวนไทยในการ์ดภาษาจีน */
  function zhKeySentences(facts, n) {
    var ZI = (window.FORTUNE_ZH && window.FORTUNE_ZH.face && window.FORTUNE_ZH.face.items) || {}, out = [];
    ((facts && facts.items) || []).slice().sort(function (a, b) { return b.strength - a.strength; }).forEach(function (it) {
      if (out.length >= n) return;
      var z = ZI[it.id]; if (!z) return;
      var f = ["o", "p", "c", "w", "l", "m"].filter(function (k) { return z[k]; })[0]; if (!f) return;
      var t = [].concat(z[f])[0];
      if (t && t.length <= 30 && out.indexOf(t) < 0) out.push(t);
    });
    return out;
  }
  async function makeCard() {
    var R = current.R, E = KB.elements[R.el.top.id], E2 = KB.elements[R.el.second.id];
    try { await Promise.all([document.fonts.load("700 60px Prompt"), document.fonts.load("500 30px Prompt"), document.fonts.load("400 30px Prompt")]); } catch (e) { /* ใช้ฟอนต์ระบบ */ }
    var W = 1080, H = 1350, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    var c = cv.getContext("2d"), F = isZh() ? "Prompt, \"PingFang SC\", \"Noto Sans SC\", \"Microsoft YaHei\", system-ui, sans-serif" : "Prompt, system-ui, sans-serif";
    var g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#0e1430"); g.addColorStop(1, "#1e2a5a");
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // แสงสีธาตุ
    var rg = c.createRadialGradient(W / 2, 470, 40, W / 2, 470, 520); rg.addColorStop(0, E.color + "88"); rg.addColorStop(1, "rgba(14,20,48,0)");
    c.fillStyle = rg; c.fillRect(0, 0, W, H);
    // โลโก้
    c.save(); c.translate(72, 64);
    c.fillStyle = "#fff"; c.strokeStyle = "#22d3ee"; c.lineWidth = 4; c.lineCap = "round";
    c.beginPath(); if (c.roundRect) c.roundRect(0, 0, 60, 60, 18); else c.rect(0, 0, 60, 60); c.fillStyle = "rgba(255,255,255,.08)"; c.fill();
    c.beginPath(); [[14, 24, 14, 14, 24, 14], [46, 24, 46, 14, 36, 14], [14, 36, 14, 46, 24, 46], [46, 36, 46, 46, 36, 46]].forEach(function (q) { c.moveTo(q[0], q[1]); c.lineTo(q[2], q[3]); c.lineTo(q[4], q[5]); }); c.stroke();
    c.beginPath(); c.arc(30, 30, 8, 0, Math.PI * 2); c.fillStyle = "#8b78ff"; c.fill();
    c.restore();
    c.textBaseline = "middle"; c.textAlign = "left";
    c.font = "700 40px " + F; c.fillStyle = "#fff"; c.fillText("LENS", 148, 96); var lw = c.measureText("LENS").width; c.fillStyle = "#a99bff"; c.fillText("IQ", 148 + lw, 96);
    c.textAlign = "right"; c.font = "500 34px " + F; c.fillStyle = "#c9d0ea"; c.fillText(T("faceread.card.title", "อ่านโหงวเฮ้ง"), W - 72, 96);
    // วงกลมธาตุ / รูป
    var cy = 460, r = 210;
    c.beginPath(); c.arc(W / 2, cy, r + 14, 0, Math.PI * 2); c.fillStyle = E.color; c.fill();
    c.save(); c.beginPath(); c.arc(W / 2, cy, r, 0, Math.PI * 2); c.clip();
    if (prefs.photoOnCard) { c.drawImage(resCanvas, 0, resCanvas.height * 0.08, resCanvas.width, resCanvas.width, W / 2 - r, cy - r, r * 2, r * 2); }
    else {
      c.fillStyle = "#0e1430"; c.fillRect(W / 2 - r, cy - r, r * 2, r * 2);
      drawElementGlyph(c, R.el.top.id, W / 2, cy, r * 0.62, E.color);
    }
    c.restore();
    c.textAlign = "center"; c.fillStyle = "#fff";
    c.font = "700 92px " + F; c.fillText(T("faceread.card.el", "ธาตุ{el}", { el: E.th }), W / 2, 770);
    c.font = "400 34px " + F; c.fillStyle = "#c9d0ea";
    c.fillText(T("faceread.card.sub", "{pct}% · ธาตุรอง{el} {pct2}%", { pct: R.el.top.pct, el: E2.th, pct2: R.el.second.pct }), W / 2, 850);
    // 2–3 ประโยคเด่นจากคำทำนายที่เรียบเรียงแล้ว (สำรอง: จุดเด่นของธาตุ)
    var en = current.narr && current.narr.lang === "en" && window.FortuneAI && window.FortuneAI.en; // English result: lines from the English text
    var keys = en ? window.FortuneAI.en.keyLines(current.narr, 3, 60) : isZh() ? zhKeySentences(current.facts, 3) : keySentences(current.narr, 5, 60, current.facts), drawn = 0;
    if (!keys.length) keys = E.traits.slice(0, 3);
    c.font = "400 33px " + F;
    var y = 912;
    keys.forEach(function (t) {
      var ls = wrapTh(c, t, W - 260); if (ls.length > 2) { ls = ls.slice(0, 2); ls[1] = ls[1].replace(/.$/, "…"); }
      var h = ls.length * 44 + 26;
      if (drawn >= 3 || y + h > 1158) return;
      drawn++;
      c.fillStyle = "rgba(255,255,255,.08)"; c.beginPath(); if (c.roundRect) c.roundRect(110, y, W - 220, h, 26); else c.rect(110, y, W - 220, h); c.fill();
      c.fillStyle = "#fff"; ls.forEach(function (l, i) { c.fillText(l, W / 2, y + 35 + i * 44); });
      y += h + 14;
    });
    // วังเด่น (สิบสองวัง)
    var topPal = FR.topPalaces(R.palaces || [], 3).map(function (q) { return KB.palaces[q.id].th; });
    if (topPal.length) {
      c.font = "500 32px " + F; c.fillStyle = "#facc15";
      wrapTh(c, T("faceread.card.pal", "วังเด่น: {list}", { list: topPal.join(" · ") }), W - 160).slice(0, 1).forEach(function (l) { c.fillText(l, W / 2, 1188); });
    }
    // สีมงคล
    c.font = "400 30px " + F; c.fillStyle = "#c9d0ea";
    var colTxt = T("faceread.card.colors", "สีมงคล: {list}", { list: E.colors.map(function (q) { return q.name.replace(/ \(.+\)|（.+）/, ""); }).join(" · ") });
    c.fillText(colTxt, W / 2, 1246);
    c.font = "400 24px " + F; c.fillStyle = "#8f9bc4";
    wrapTh(c, T("faceread.card.foot", "{disc} · ประมวลผลในเครื่อง ไม่บันทึกภาพ", { disc: KB.disclaimerShort }), W - 160).forEach(function (l, i) { c.fillText(l, W / 2, 1296 + i * 30); });
    return cv;
  }
  function drawElementGlyph(c, id, x, y, s, col) {
    c.save(); c.translate(x, y); c.strokeStyle = col; c.fillStyle = col; c.lineWidth = s * 0.09; c.lineCap = "round"; c.lineJoin = "round";
    c.beginPath();
    if (id === "wood") { c.moveTo(0, s); c.lineTo(0, -s); c.moveTo(0, -s * 0.2); c.lineTo(-s * 0.55, -s * 0.7); c.moveTo(0, s * 0.25); c.lineTo(s * 0.55, -s * 0.25); c.stroke(); }
    else if (id === "fire") { c.moveTo(0, -s); c.bezierCurveTo(s * 0.9, -s * 0.2, s * 0.7, s, 0, s); c.bezierCurveTo(-s * 0.7, s, -s * 0.9, -s * 0.2, 0, -s); c.stroke(); }
    else if (id === "earth") { c.rect(-s * 0.8, -s * 0.55, s * 1.6, s * 1.1); c.moveTo(-s * 0.8, 0); c.lineTo(s * 0.8, 0); c.stroke(); }
    else if (id === "metal") { c.arc(0, 0, s * 0.85, 0, Math.PI * 2); c.moveTo(s * 0.4, 0); c.arc(0, 0, s * 0.4, 0, Math.PI * 2); c.stroke(); }
    else { c.moveTo(0, -s); c.bezierCurveTo(s * 0.4, -s * 0.3, s * 0.75, s * 0.1, s * 0.75, s * 0.35); c.arc(0, s * 0.35, s * 0.75, 0, Math.PI); c.bezierCurveTo(-s * 0.75, s * 0.1, -s * 0.4, -s * 0.3, 0, -s); c.stroke(); }
    c.restore();
  }
  var cardUrl = null;
  // #frShare / #frPrint: the shared share and print of fortune-share.js (owner order 2026-11-16). The card's "include my photo"
  // switch lives in the share dialog and is off each time it opens (it replaced the remembered #frPhotoCard box); without the
  // photo the card shows the element glyph. makeCard above stays for the page's own tests.
  if (window.LQShareArt) window.LQShareArt("#frResult", function (c, x, y, w, h) {
    if (!current) return;
    var id = current.R.el.top.id, col = KB.elements[id].color, r = h / 2 - 12;
    c.beginPath(); c.arc(x + w / 2, y + h / 2, r + 10, 0, Math.PI * 2); c.fillStyle = col; c.fill();
    c.beginPath(); c.arc(x + w / 2, y + h / 2, r, 0, Math.PI * 2); c.fillStyle = "#0e1430"; c.fill();
    drawElementGlyph(c, id, x + w / 2, y + h / 2, r * 0.62, col);
  });
  $("#frAgain").addEventListener("click", reset);


  function reset() { if (window.LQSnapReset) window.LQSnapReset(); // next person / idle (relock18)
    resultSec.hidden = true; current = null; if (FA && FA.clearSharedTick) FA.clearSharedTick(); // kiosk / booth: an unused tick does not carry over (entry 54)
    var ctx = resCanvas.getContext("2d"); ctx.clearRect(0, 0, resCanvas.width, resCanvas.height);
    $("#frCardImg").hidden = true; if (cardUrl) { URL.revokeObjectURL(cardUrl); cardUrl = null; }
    if (document.body.classList.contains("fr-kiosk")) $("#frAge").value = "";
    $("#frNick").value = ""; narrToken++; $("#frNarr").innerHTML = ""; // ชื่อเล่นไม่เก็บ ล้างทุกครั้งที่เริ่มคนถัดไป
    $("#frStage").scrollIntoView({ block: "start" });
    if (ready) engineT("faceread.eng.next", "พร้อมอ่านคนถัดไป", null, "ok"); else engineT("faceread.eng.readyShort", "พร้อมใช้งาน", null, "ok");
  }

  /* ---------- สถิติบูธ (ไม่ระบุตัวตน) ---------- */
  function renderStats() {
    var st = lsGet(STATS_KEY, null), box = $("#frStats");
    if (!st || !st.total) { box.innerHTML = '<p class="muted">' + esc(T("faceread.stats.empty", "ยังไม่มีการอ่านในเครื่องนี้")) + "</p>"; return; }
    var today = (function () { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); })();
    box.innerHTML = '<p class="stat-n">' + T("faceread.stats.total", "<b>{n}</b> ครั้ง <small>(วันนี้ {d})</small>", { n: st.total, d: st.days[today] || 0 }) + "</p>" +
      FR.ELEMENTS.map(function (k) { var n = st.el[k] || 0, e = KB.elements[k]; return '<div class="elbar"><span>' + esc(e.th) + '</span><i style="--w:' + Math.round(n / st.total * 100) + "%;--c:" + e.color + '"></i><b>' + n + "</b></div>"; }).join("");
  }
  $("#frStatsOn").checked = !!prefs.stats;
  $("#frStatsOn").addEventListener("change", function () { prefs.stats = this.checked; lsSet(PREF_KEY, prefs); });
  $("#frStatsClear").addEventListener("click", function () { if (confirm(T("faceread.stats.clearQ", "ล้างสถิติการอ่านในเครื่องนี้?"))) { try { localStorage.removeItem(STATS_KEY); } catch (e) { /* ไม่เป็นไร */ } renderStats(); } });
  renderStats();

  /* ---------- โหมดบูธ: เต็มจอ ปุ่มใหญ่ กลับหน้าเริ่มอัตโนมัติเมื่อไม่มีการใช้งาน 60 วินาที ---------- */
  var idleT = null, idleTick = null, wasFs = false; var kioskFromUrl = false; // kioskFromUrl: set only while the address enters kiosk mode
  function touch() {
    clearTimeout(idleT); clearInterval(idleTick);
    var el = $("#frIdle"); el.hidden = true;
    if (!document.body.classList.contains("fr-kiosk") || resultSec.hidden) return;
    var until = Date.now() + IDLE_MS;
    idleTick = setInterval(function () {
      var left = Math.ceil((until - Date.now()) / 1000);
      if (left <= 15) { el.hidden = false; el.textContent = T("faceread.idle", "กลับหน้าเริ่มต้นใน {s} วินาที — แตะเพื่ออยู่ต่อ", { s: left }); }
    }, 1000);
    idleT = setTimeout(function () { clearInterval(idleTick); el.hidden = true; reset(); }, IDLE_MS);
  }
  ["pointerdown", "keydown", "wheel", "touchstart"].forEach(function (ev) { document.addEventListener(ev, function () { if (document.body.classList.contains("fr-kiosk")) touch(); }, { passive: true }); });
  function setKiosk(on) {
    if (FA && FA.clearSharedTick) FA.clearSharedTick(); // one tick = one reading: an unused tick does not carry over (entry 54)
    document.body.classList.toggle("fr-kiosk", on);
    if (FA && FA.clearSharedTick) FA.clearSharedTick(); // box shows the consent that applies in the new mode
    $("#frKiosk").setAttribute("aria-pressed", on ? "true" : "false");
    $("#frKioskExit").hidden = !on;
    if (on) {
      var de = document.documentElement;
      if (de.requestFullscreen && !document.fullscreenElement) de.requestFullscreen().then(function () { wasFs = true; }).catch(function () { /* iOS ไม่รองรับ ใช้โหมดบูธได้ปกติ */ });
      if (!camera.active && !kioskFromUrl) btnCam.click(); // from ?booth / ?kiosk: no camera at page load, the person presses the camera button
      $("#frStage").scrollIntoView({ block: "start" });
    } else if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () {});
    touch();
  }
  $("#frKiosk").addEventListener("click", function () { setKiosk(!document.body.classList.contains("fr-kiosk")); });
  $("#frKioskExit").addEventListener("click", function () { setKiosk(false); });
  document.addEventListener("fullscreenchange", function () { if (!document.fullscreenElement && wasFs) { wasFs = false; setKiosk(false); } });
  if (/[?&](?:kiosk|booth)(?:[=&#]|$)/.test(String(location.search || ""))) { kioskFromUrl = true; setKiosk(true); kioskFromUrl = false; } // owner decision 2026-12-04 (inbox 63 item 5): ?booth / ?kiosk = kiosk mode, so the idle reset runs

  // แหล่งอ้างอิงและข้อความจาก KB
  function renderStatic() {
    $("#frElNote").textContent = KB.elementsNote;
    $("#frOvlCap").textContent = OVL_CAP(ovlMode);
  }
  renderStatic();
  renderQc(lastQc);

  /* ---------- สลับภาษา: แปลข้อความที่ JS เขียนใหม่ทั้งหมด และเรียบเรียงคำทำนายใหม่จากข้อเท็จจริงชุดเดิม ---------- */
  window.addEventListener("lq-lang", function () {
    KB = kbFor();
    if (engState) engineT(engState[0], engState[1], engState[2], engState[3]);
    renderQc(lastQc); renderTopics(); renderStatic(); renderLeadTexts(); renderLeadCount(); renderStats();
    var hn = document.querySelector(".https-note"); if (hn) { hn.remove(); showHttpsNote($("#frEngine")); }
    renderCamCtl();
    if (current) {
      drawResultImage(resCanvas, current.cv, current.pts, current.R);
      renderReading(current.R);
      narrate(false);
    }
  });

  // speed pass 2026-11-14: no model download at page load; the models load when the camera opens or a photo is chosen
  // (test mode ?fakedet loads no model at all, so it is ready at once)
  if (!window.isSecureContext) showHttpsNote($("#frEngine"));
  if (FAKE) loadModels().catch(function () {});
  else engine("", "ok"); // owner order 2026-11-15 item 1: no idle technical status; the status line speaks only while loading or on a failure
  window.__fr = { get current() { return current; }, makeCard: makeCard, reset: reset, narrate: narrate, keySentences: keySentences }; // ใช้ทดสอบ
});
