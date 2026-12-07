# studio-core.js: notes

The comments of `studio-core.js` moved here word for word (same method as tools/move-comments.mjs; JSDoc type comments and tool
directives stay in the file) so that every page that loads the file carries 82518 bytes less (docs/SPEED.md, S1 headroom,
owner entry 93). No code changed: the file parses to the same syntax tree before and after (acorn, positions dropped; checked
before writing and by tests/unit/headroom-1207.test.js). Each note gives its line in the file before the move and the code it
describes (the code on the same line, or the next code line). New notes for the file go here too.

## L1: `(function (root) {`

```js
/* studio-core.js — ฟังก์ชันประมวลผลภาพล้วน (ไม่มี DOM) สำหรับ "สตูดิโอแต่งชุด AI" (studio.html) และรูปติดบัตร (photobooth.js)
 * Browser: window.StudioCore · Node: module.exports (ทดสอบใน tests/unit/studio.test.js)
 *
 * ทุกอย่างประมวลผลบนเครื่อง ด้วย JS ล้วนบน typed array (ไม่ใช้ WebGL) — ภาพ RGBA = Uint8ClampedArray, mask/alpha = Float32Array 0..1
 *
 * เทคนิคและแหล่งอ้างอิง (เขียนใหม่จากแนวคิด/บทความ ไม่ได้คัดลอกโค้ด; ไม่มีโค้ด GPL ในไฟล์นี้):
 *  - Guided Filter — K. He, J. Sun, X. Tang, "Guided Image Filtering", ECCV 2010 / TPAMI 2013 (เกลาขอบ alpha + ผิวเนียนแบบรักษาขอบ)
 *  - Foreground estimation แบบหยาบไปละเอียด — แนวคิดจาก Germer et al., "Fast Multi-Level Foreground Estimation" (2020),
 *    github.com/pymatting/pymatting (MIT) — ลบสีฉากเดิมที่ติดขอบผม (color decontamination)
 *  - Laplacian pyramid blending — P. Burt & E. Adelson, "A Multiresolution Spline with Application to Image Mosaics" (1983);
 *    ตัวอย่างการสอน github.com/twyunting/Laplacian-Pyramids, github.com/rayryeng/laplacianBlend
 *  - Color transfer ใน CIE L*a*b* — E. Reinhard et al., "Color Transfer between Images" (2001); github.com/jrosebr1/color_transfer (MIT)
 *  - Thin-plate spline warp — F. Bookstein (1989); การใช้ TPS ดัดชุดให้เข้ารูปตัวคนแบบ CP-VTON (Wang et al., ECCV 2018) /
 *    VITON-HD (github.com/shadow2496/VITON-HD) แต่ที่นี่ใช้จุดยึด (คาง ไหล่ซ้าย ไหล่ขวา) แทนโมเดลเรียนรู้
 *  - Frequency separation / high-pass skin smoothing — github.com/YuAo/YUCIHighPassSkinSmoothing (MIT) — ที่นี่ใช้ guided filter เป็น low-pass
 *  - Light wrap — Nuke LightWrap / Natron LightWrap docs (natron.readthedocs.io) — แสงฉากหลังซึมเข้าขอบตัวคน (screen blend)
 *  - Gray-world white balance (Buchsbaum 1980) และการวัด noise ด้วย median absolute deviation ของ Laplacian (Immerkær 1996) เพื่อเติม grain ให้ตรงกัน
 */
```

## L25: `function boxFilter(src, w, h, r) {`

```js
// =====================================================================
```

## L26: `function boxFilter(src, w, h, r) {`

```js
// ฟิลเตอร์พื้นฐาน
```

## L27: `function boxFilter(src, w, h, r) {`

```js
// =====================================================================
```

## L28: `function boxFilter(src, w, h, r) {`

```js
/** ค่าเฉลี่ยในหน้าต่าง (2r+1)^2 แบบ O(N) แยกแกน ขอบภาพหารด้วยจำนวนจุดจริง */
```

## L43: `const col = new Float64Array(w);`

```js
// แกนตั้ง: ผลรวมสะสมรายคอลัมน์ เดินทีละแถว (อ่านหน่วยความจำต่อเนื่อง เร็วกว่าเดินทีละคอลัมน์หลายเท่า)
```

## L55: `const blur3 = (a, w, h, r) => boxFilter(boxFilter(boxFilter(a, w, h, r), w, h, r), w, h, r);`

```js
/** เบลอเกือบเกาส์เซียน: box filter 3 รอบ */
```

## L58: `function guidedFilter(I, p, w, h, r, eps) {`

```js
/** Guided filter (He et al.): q = mean(a)·I + mean(b), a = cov(I,p)/(var(I)+eps) */
```

## L76: `function refineMatte(rgba, alpha, w, h, { r = 2, eps = 1e-4, k = 1.6, lo = .04, hi = .97 } = {}) {`

```js
// =====================================================================
```

## L77: `function refineMatte(rgba, alpha, w, h, { r = 2, eps = 1e-4, k = 1.6, lo = .04, hi = .97 } = {}) {`

```js
// Matte: เกลาขอบ + ประมาณสีตัวคน
```

## L78: `function refineMatte(rgba, alpha, w, h, { r = 2, eps = 1e-4, k = 1.6, lo = .04, hi = .97 } = {}) {`

```js
// =====================================================================
```

## L79: `function refineMatte(rgba, alpha, w, h, { r = 2, eps = 1e-4, k = 1.6, lo = .04, hi = .97 } = {}) {`

```js
/**
   * เกลา alpha ให้ตามขอบจริงของภาพ (guided filter บนภาพ luma) แล้วปรับความคม และลบจุดรบกวนเล็ก ๆ
   * opt: r (รัศมี ~ อัตราขยาย mask), eps, k (ความคมรอบ 0.5), lo/hi (ค่าที่ต่ำ/สูงกว่านี้ตัดเป็น 0/1)
   */
```

## L93: `function estimateForeground(rgba, alpha, w, h, { radii = null, half = null } = {}) {`

```js
/**
   * ประมาณสีของ foreground F ที่ขอบ จากสมการ matting I = aF + (1-a)B:
   *  1) F̂, B̂ แบบเรียบ = ค่าเฉลี่ยของพิกเซลที่เกือบทึบ / เกือบใส หลายระดับ หยาบ -> ละเอียด (ระดับหยาบเป็นค่าเริ่มต้นของระดับถัดไป)
   *  2) แก้สมการหา F = (I - (1-a)B̂)/a เมื่อ a ไม่เล็กเกินไป ผสมกับ F̂ เมื่อ a เล็ก
   * คืน RGBA (สี = F, alpha = a*255) — พิกเซลทึบ (a ≥ .98) คงสีเดิม
   */
```

## L100: `if (half == null ? w * h > 250000 && !radii : half) return estimateForegroundHalf(rgba, alpha, w, h)`

```js
// ภาพใหญ่: คำนวณสีพื้นหน้า/หลังแบบเบลอที่ความละเอียดครึ่งหนึ่ง (เป็นสนามสีที่เรียบอยู่แล้ว) แล้วขยายกลับ — เร็วขึ้น ~3 เท่า
```

## L131: `function borderKeyAlpha(rgba, w, h, { t0 = 10, t1 = 28 } = {}) {`

```js
/**
   * alpha สำรองเมื่อโมเดล matting ใช้ไม่ได้: ระยะสี (L*a*b*) จากสีฉากที่ขอบภาพ (ซ้าย/ขวา/บน) — ใช้ได้ดีกับฉากเรียบ
   * คืน Float32Array 0..1 (ยังควรผ่าน refineMatte)
   */
```

## L139: `const rowBg = new Array(h);`

```js
// ฉากไล่สี: ใช้สีฉากของแถวเดียวกันจากขอบซ้าย/ขวา ผสมกับค่ากลาง
```

## L154: `const LIN = new Float32Array(256);`

```js
// =====================================================================
```

## L155: `const LIN = new Float32Array(256);`

```js
// สี: sRGB <-> CIE L*a*b* (D65), สถิติ, Reinhard transfer, gray world
```

## L156: `const LIN = new Float32Array(256);`

```js
// =====================================================================
```

## L175: `function estimateForegroundHalf(rgba, alpha, w, h) {`

```js
/** ค่าเฉลี่ย/ส่วนเบี่ยงเบนมาตรฐานของ L*a*b* ในบริเวณ mask (> thr) หรือทั้งภาพ; step = สุ่มทุก step พิกเซล */
```

## L220: `function reinhardTransfer(rgba, w, h, mask, src, dst, { strength = 1, channels = [0, 1, 2], maxGain `

```js
/**
   * Reinhard color transfer: lab' = (lab - src.mean) * dst.std/src.std + dst.mean  ผสมตาม mask*strength
   * opt.channels = ช่องที่จะโอน (เช่น [0] เฉพาะความสว่าง), opt.maxGain จำกัดอัตราขยาย std
   * คืน RGBA ใหม่ (พิกเซลนอก mask เหมือนเดิมทุกบิต)
   */
```

## L239: `function grayWorld(rgba, w, h, mask = null, { step = 2, lo = .8, hi = 1.25, neutral = false } = {}) `

```js
/** gray-world: ค่าเฉลี่ย R,G,B ของบริเวณ (mask หรือทั้งภาพ) และ gain ที่ทำให้เป็นสีเทา (จำกัดช่วง) */
```

## L241: `const pass = nz => {`

```js
// neutral: ใช้เฉพาะพิกเซลที่สีอ่อน (น่าจะเป็นสีเทา/ขาวในฉาก) — กันเสื้อสีสดหรือผิวทำให้สมดุลเพี้ยน (แนวคิด "gray pixels")
```

## L247: `if (r > 250 && g > 250 && b > 250) continue;`

```js
// ข้ามจุดสว่างจ้า (clipped)
```

## L260: `function applyGains(rgba, w, h, gains, { mask = null, strength = 1, exposure = 1 } = {}) {`

```js
/** คูณสีด้วย gain ต่อช่อง (ตาม mask*strength) + ถนอมไฮไลต์ (knee ที่ 0.85) */
```

## L275: `const K5 = [1 / 16, 4 / 16, 6 / 16, 4 / 16, 1 / 16];`

```js
// =====================================================================
```

## L276: `const K5 = [1 / 16, 4 / 16, 6 / 16, 4 / 16, 1 / 16];`

```js
// Laplacian pyramid blending (Burt & Adelson)
```

## L277: `const K5 = [1 / 16, 4 / 16, 6 / 16, 4 / 16, 1 / 16];`

```js
// =====================================================================
```

## L297: `function pyrUp(src, w2, h2, w, h) {`

```js
/** ขยาย x2 แบบ bilinear (พิกัดจุดกึ่งกลางตรงกับ pyrDown ที่สุ่มที่พิกเซลคู่) */
```

## L311: `function laplacianBlend(A, B, M, w, h, levels = 4) {`

```js
/**
   * ผสม A กับ B ด้วย mask M (น้ำหนักของ B) หลายความถี่: ความถี่ต่ำผสมนุ่ม (ไม่มีรอยต่อสี/แสง) ความถี่สูงคมตาม mask
   * A, B = อาร์เรย์ของช่อง (Float32Array ต่อช่อง) ขนาด w*h; คืนอาร์เรย์ช่องที่ผสมแล้ว
   */
```

## L322: `const top = maxL - 1, t = gm[top];`

```js
// ระดับหยาบสุด: ผสม gaussian โดยตรง
```

## L340: `function solve(A, b) {`

```js
// =====================================================================
```

## L341: `function solve(A, b) {`

```js
// Warp: similarity + thin-plate spline
```

## L342: `function solve(A, b) {`

```js
// =====================================================================
```

## L343: `function solve(A, b) {`

```js
/** แก้ระบบสมการเชิงเส้น (Gaussian elimination + partial pivot) */
```

## L355: `function tpsFit(from, to, lambda = 0) {`

```js
/**
   * Thin-plate spline ที่ส่ง from[i] -> to[i] พอดี (lambda = 0) หรือเรียบขึ้น (lambda > 0)
   * คืน { map(x,y) -> {x,y} } ต้องมีอย่างน้อย 3 จุดที่ไม่อยู่บนเส้นตรงเดียวกัน
   */
```

## L375: `function similarity(p1, p2, q1, q2) {`

```js
/** similarity (หมุน+ย่อขยาย+เลื่อน) ที่ส่ง p1->q1, p2->q2 */
```

## L382: `function warpRGBA(src, sw, sh, dw, dh, inv, { step = 8, box = null } = {}) {`

```js
/**
   * ดัดภาพ: สำหรับทุกพิกเซลปลายทาง (dw×dh) หา src = inv(x,y) แล้วสุ่มแบบ bilinear (นอกภาพ = โปร่งใส)
   * inv คำนวณบนกริดทุก step พิกเซล แล้ว interpolate (step = 1 = คำนวณทุกพิกเซล)
   * box = {x0,y0,x1,y1} จำกัดบริเวณปลายทางเพื่อความเร็ว
   */
```

## L408: `const w00 = (1 - tx) * (1 - ty) * src[i00 + 3], w10 = tx * (1 - ty) * src[i10 + 3], w01 = (1 - tx) *`

```js
// สุ่มแบบ premultiplied alpha เพื่อไม่ให้สีของพิกเซลโปร่งใสซึมเข้าขอบ
```

## L418: `function runAt(alpha, w, y, x0, thr = .5) {`

```js
// =====================================================================
```

## L419: `function runAt(alpha, w, y, x0, thr = .5) {`

```js
// รูปทรงตัวคน/ชุด จาก silhouette
```

## L420: `function runAt(alpha, w, y, x0, thr = .5) {`

```js
// =====================================================================
```

## L421: `function runAt(alpha, w, y, x0, thr = .5) {`

```js
/** ช่วงทึบต่อเนื่องในแถว y ที่ผ่าน x0 (เดินจาก x0 ออกไปสองข้าง) */
```

## L425: `let best = null;`

```js
// ไม่ทึบตรงกลาง: หาจุดทึบที่ใกล้ที่สุดภายในระยะ 6% ของความกว้าง
```

## L434: `function spanAt(alpha, w, y, thr = .5) {`

```js
/** ช่วงทึบทั้งหมดของแถว (ซ้ายสุด–ขวาสุด) */
```

## L441: `function shouldersFromProfile(profile, cx, y0, y1, fw, w) {`

```js
/**
   * ไหล่ซ้าย/ขวา: แต่ละข้างคือแถวแรกใต้คอที่ขอบด้านนั้นห่างจากแกนกลาง ≥ 85% ของระยะมากสุด (ในช่วง 2.2 เท่าความกว้างหน้า)
   * profile(y) -> {l, r} | null ; คืน {left, right, neck:{y, l, r}, ok}
   */
```

## L449: `const early = valid.filter(r => r.y <= y0 + fw * .7);`

```js
// คอ = แถวที่แคบที่สุดในช่วงต้น (0–0.7 ความกว้างหน้า ใต้จุดเริ่ม)
```

## L463: `function estimateBody(alpha, w, h, face) {`

```js
/**
   * ประมาณคอและไหล่ของผู้ถ่ายจาก alpha ของตัวคน (face = {cx, chinY, fw})
   * ใช้ช่วงทึบที่ผ่านแกนกลาง (ไม่รวมแขน/วัตถุที่แยกออกไป) จำกัดความกว้างไหล่ 2.0–3.6 เท่าความกว้างหน้า
   */
```

## L474: `const fix = (p, sgn) => { const d = clamp(sgn * (p.x - cx), fw * 1.0, fw * 1.8); return { x: cx + sg`

```js
// จำกัดสัดส่วนให้สมจริง (ภาพครอปชิดไหล่ หรือ matte เพี้ยน)
```

## L481: `function garmentShoulders(alpha, w, h, chin, fw) {`

```js
/** จุดไหล่ของชุด (alpha ของชุด, จุดคาง chin, ความกว้างหน้าอ้างอิง fw) — ใช้นิยามเดียวกับ estimateBody จึงจับคู่กันได้ */
```

## L491: `function headFromMatte(alpha, w, h) {`

```js
/**
   * ประมาณศีรษะจาก matte เมื่อไม่มี landmark: ศีรษะ = ก้อนบนสุด คาง = แถวที่แคบสุด (คอ) ใต้ส่วนที่กว้างที่สุดของศีรษะ
   * คืน {cx, eyeY, chinY, fw, faceH, angle:0} | null
   */
```

## L505: `if (wd > maxW * 1.4) break;`

```js
// ถึงไหล่แล้ว
```

## L512: `function jawCurve(face) {`

```js
/** เส้นคาง y(x) จาก landmark 68 จุด (0–16) หรือวงรีโดยประมาณ ใช้กำหนด "ศีรษะอยู่หน้าคอเสื้อ" */
```

## L526: `function headMask(alpha, w, h, face, feather = 2) {`

```js
/** mask ศีรษะ+ผม (ส่วนของตัวคนที่อยู่เหนือเส้นคาง) — ขอบนุ่ม feather px */
```

## L536: `function fillPoly(m, w, h, pts, v) {`

```js
// =====================================================================
```

## L537: `function fillPoly(m, w, h, pts, v) {`

```js
// รีทัช
```

## L538: `function fillPoly(m, w, h, pts, v) {`

```js
// =====================================================================
```

## L539: `function fillPoly(m, w, h, pts, v) {`

```js
/** เติม polygon (scanline even-odd) ลง Float32Array */
```

## L552: `function skinLikelihood(r, g, b) {`

```js
/** ความน่าจะเป็นว่าเป็นสีผิว (YCbCr แบบนุ่ม — Chai & Ngan 1999) 0..1 */
```

## L555: `if (y < 35 || cr < 136) return 0;`

```js
// ต้องมีความแดงอมส้มพอ (กันสีขาว/เทาเป็นผิว)
```

## L560: `function faceMasks(rgba, w, h, face, alpha = null) {`

```js
/**
   * mask บริเวณใบหน้า: { skin, eyes, underEye, mouth } (Float32Array w*h) จาก landmark 68 จุด หรือวงรีจาก face
   * skin = หน้า+หน้าผาก ลบ ตา คิ้ว ปาก รูจมูก × ความเป็นสีผิว × alpha
   */
```

## L571: `fillPoly(skin, w, h, [P[4], P[8], P[12], { x: P[12].x, y: P[8].y + faceH * .5 }, { x: P[4].x, y: P[8`

```js
// บริเวณคอใต้คาง (ผิวที่เห็นเหนือคอเสื้อ)
```

## L586: `const ya = Math.max(0, Math.floor(face.eyeY - fw * 1.5)), yb = Math.min(h, Math.ceil(face.chinY + fw`

```js
// เบลอเฉพาะแถบแถวรอบใบหน้า (mask อยู่ในบริเวณนี้ทั้งหมด) — เร็วกว่าเบลอทั้งภาพหลายเท่า
```

## L595: `function smoothSkin(rgba, w, h, mask, { strength = .5, radius = 6, eps = .0036, keep = .3, blemish =`

```js
/**
   * ผิวเนียนแบบ frequency separation: low = guided filter (รักษาขอบ), high = I - low
   * out = I + (low - I)·m·s·(1 - keep)  → พื้นผิวผิวคงอยู่บางส่วน; พิกเซลที่ mask = 0 ไม่เปลี่ยนแม้แต่บิตเดียว
   * blemish > 0: จุดเล็กที่มืดกว่าบริเวณรอบ ๆ (สิว/ฝ้า) แทนด้วย low-pass เต็มที่
   */
```

## L602: `let x0 = w, y0 = h, x1 = -1, y1 = -1;`

```js
// ทำงานเฉพาะกรอบที่ mask > 0 เพื่อความเร็ว
```

## L616: `if (blemish > 0) {`

```js
// จุดด่าง: luma ต่ำกว่าค่าเฉลี่ยบริเวณกว้าง (รัศมี 2r) เกินเกณฑ์
```

## L621: `lows.forEach((lo, c) => { const wl = boxFilter(lo, cw, ch, radius); lows[c] = { lo, wl }; });`

```js
// ค่าแทน = ค่าเฉลี่ยกว้างของ low-pass (ลบจุด ไม่ใช่แค่ทำให้นุ่ม)
```

## L636: `function adjustRegion(rgba, w, h, mask, { dL = 0, contrast = 0, bShift = 0, onlyBright = 0 } = {}) {`

```js
/** ปรับความสว่าง/คอนทราสต์เฉพาะบริเวณ (ตา ใต้ตา ฟัน) ใน L*a*b*: dL บวก, contrast รอบค่าเฉลี่ย, bShift ลดสีเหลือง */
```

## L653: `function skinKeepMask(rgba, w, h, skin, box, k = 3) {`

```js
/** ความใกล้เคียงสีผิวของผู้ถ่าย (ระยะ L*a*b* เทียบค่าเฉลี่ย/ส่วนเบี่ยงเบนของผิว) 0..1 เฉพาะกรอบ box (นอกกรอบ = 1) */
```

## L660: `const d = Math.hypot((L[0] - skin.mean[0]) / (sd[0] * 2), (L[1] - skin.mean[1]) / sd[1], (L[2] - ski`

```js
// ความสว่างให้คลาดได้มาก (เงาที่คอ) สีให้คลาดได้น้อย
```

## L667: `function sharpen(rgba, w, h, amount, { radius = 1, protect = null } = {}) {`

```js
/** Unsharp mask: out = I + amount·(I - blur) · (1 - protect) */
```

## L678: `function estimateNoise(rgba, w, h, mask = null, step = 2) {`

```js
// =====================================================================
```

## L679: `function estimateNoise(rgba, w, h, mask = null, step = 2) {`

```js
// ผสานชุดเข้ากับภาพ
```

## L680: `function estimateNoise(rgba, w, h, mask = null, step = 2) {`

```js
// =====================================================================
```

## L681: `function estimateNoise(rgba, w, h, mask = null, step = 2) {`

```js
/** ระดับ noise (σ ของ luma 0..255) จาก median absolute Laplacian ในบริเวณ mask (Immerkær) */
```

## L683: `if (w * h > 400000 && step < 4) step = 4;`

```js
// ภาพใหญ่: สุ่มห่างขึ้น (ค่ามัธยฐานเสถียรอยู่แล้ว)
```

## L692: `return vals[vals.length >> 1] / .6745 / Math.sqrt(20);`

```js
// σ ของ Laplacian 5 จุด = √20·σ
```

## L694: `function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed `

```js
/** สุ่มแบบกำหนดค่าเริ่มได้ (mulberry32) */
```

## L696: `function addGrain(rgba, w, h, mask, sigma, seed = 7) {`

```js
/** เติม grain แบบเกาส์เซียน (ความสว่างเท่านั้น) σ ตาม mask — ให้ชุดมี noise เท่ากับภาพถ่ายจริง */
```

## L708: `function harmonizeGarment(rgba, w, h, user, ref = {}, opt = {}) {`

```js
/**
   * ปรับชุด (RGBA ในพิกัดภาพผลลัพธ์) ให้เข้ากับแสงของภาพ:
   *  user = { gray:[r,g,b] (gray-world ของภาพผู้ถ่าย), faceLum, skin: labStats ผิวผู้ถ่าย, lr: [lumซ้าย, lumขวา], noise, cx, fw }
   *  ref  = { gray (gray-world ของชุดต้นฉบับ หรือ null = เป็นกลาง), faceLum (ของนายแบบ หรือ null) }
   * ขั้นตอน: สมดุลแสงสี (ตามสีแสงของภาพ) → ความสว่าง → เงาทิศทางซ้าย/ขวา → สีผิวส่วนคอ/อกของนายแบบให้เป็นผิวผู้ถ่าย → grain
   */
```

## L715: `let x0 = w, y0 = h, x1 = -1, y1 = -1;`

```js
// ทำเฉพาะกรอบที่มีชุด (เร็วขึ้นมากเมื่อชุดกินพื้นที่ส่วนหนึ่งของภาพ) — ผลเหมือนทำทั้งภาพ (พิกเซลนอกชุดโปร่งใส)
```

## L731: `if (user.gray) {`

```js
// 1) สีของแสง: ให้ชุดมี "สีแสง" เดียวกับภาพ (ครึ่งหนึ่งของความต่าง เพื่อไม่ให้ชุดขาวเปลี่ยนสี)
```

## L735: `let ex = 1;`

```js
// 2) ความสว่างโดยรวม: เทียบผิวหน้าผู้ถ่ายกับนายแบบ (ชุดจากรูปจริง) หรือค่ากลาง 165 (ชุดภาพวาด)
```

## L741: `if (user.lr && user.fw) {`

```js
// 3) แสงเข้าทางด้านเดียวกับใบหน้า
```

## L754: `if (user.skin && ref.hasSkin !== false) {`

```js
// 4) ผิวที่ติดมากับชุด (คอวี/คอนายแบบ) → Reinhard ไปยังสีผิวผู้ถ่าย
```

## L763: `if (user.noise) {`

```js
// 5) grain
```

## L771: `if (mono) { const y = .299 * out[i * 4] + .587 * out[i * 4 + 1] + .114 * out[i * 4 + 2]; out[i * 4] `

```js
// ภาพขาวดำ: ชุดเป็นขาวดำด้วย
```

## L776: `function contactShadow(garmentAlpha, w, h, face, { chin = .35, collar = .3 } = {}) {`

```js
/**
   * เงาสัมผัส: (1) เงาใต้คางบนคอ — เริ่มจากเส้นคางแล้วจางลงด้านล่าง (ไม่เป็นแถบทึบ) (2) ambient occlusion ที่คอบริเวณขอบคอเสื้อ
   * คืน Float32Array ความมืด 0..1 (คูณ (1 - shade) กับสี)
   */
```

## L790: `const r = Math.max(2, Math.round(fw * .03)), ya = Math.max(0, Math.floor(face.chinY - fw * .3)), yb `

```js
// เฉพาะแถบรอบคอเสื้อ (คางลงไป ~1.3 หน้า) — ไม่ต้องเบลอทั้งภาพ
```

## L800: `const lwCache = { bg: null, r: 0, n: 0, B: null };`

```js
/** Light wrap: ขอบ foreground รับแสงจากฉากหลังที่เบลอ (screen blend) — คืน RGBA ใหม่ */
```

## L808: `if (!(lwCache.bg === bgRGBA && lwCache.r === radius && lwCache.n === n)) {`

```js
// ฉากหลังเบลอ: แคชตามอาร์เรย์ฉาก+รัศมี (เปลี่ยนชุดไม่ต้องเบลอฉากใหม่) และฉากสีเดียวไม่ต้องเบลอเลย
```

## L821: `function blurredBackground(rgba, alpha, w, h, radius) {`

```js
/** ภาพฉากเดิมแบบเบลอ (ลบตัวคนออกด้วยการเฉลี่ยถ่วงน้ำหนัก 1-alpha) */
```

## L825: `const fill = blur3(den, w, h, radius * 2);`

```js
// ช่วยเติมตรงกลางที่ถูกตัวคนบังทั้งหมด
```

## L835: `const PARSE_LABELS = ["background", "skin", "l_brow", "r_brow", "l_eye", "r_eye", "eye_g", "l_ear", `

```js
// =====================================================================
```

## L836: `const PARSE_LABELS = ["background", "skin", "l_brow", "r_brow", "l_eye", "r_eye", "eye_g", "l_ear", `

```js
// แยกส่วนใบหน้า/ผม/คอ/เสื้อ (face parsing) และลำดับชั้นภาพ
```

## L837: `const PARSE_LABELS = ["background", "skin", "l_brow", "r_brow", "l_eye", "r_eye", "eye_g", "l_ear", `

```js
// =====================================================================
```

## L838: `const PARSE_LABELS = ["background", "skin", "l_brow", "r_brow", "l_eye", "r_eye", "eye_g", "l_ear", `

```js
/*
   * โมเดล: BiSeNet face parsing (CelebAMask-HQ 19 คลาส) — github.com/yakhyo/face-parsing (MIT; สถาปัตยกรรมจาก
   * zllrunning/face-parsing.PyTorch, MIT) แปลงเป็น ONNX แล้ว quantize น้ำหนักเป็น uint8 (vendor/models/faceparse-bisenet-r18-q8.onnx)
   * อินพุต: ภาพครอปสี่เหลี่ยมรอบใบหน้า 512×512 (normalize ImageNet) เอาต์พุต: logits [19,512,512]
   */
```

## L844: `const PARSE_GROUPS = { head: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 18], hair: [17], neck: [14]`

```js
/** กลุ่มคลาส: head = ใบหน้า+หู+ต่างหู+แว่น+หมวก (อยู่หน้าชุด), hair (อยู่หน้าชุด), neck (อยู่หลังชุด), cloth = เสื้อเดิม+สร้อยคอ (ซ่อน) */
```

## L847: `function parseCrop(face, k = 3) {`

```js
/** กรอบครอป (สี่เหลี่ยมจัตุรัส) สำหรับ parser: ด้าน k×ความกว้างหน้า ศูนย์กลางใต้ตา (ให้ครอบผมยาวถึงไหล่) */
```

## L852: `function parseGroups(logits, n, C = 19) {`

```js
/** softmax ต่อพิกเซล แล้วรวมความน่าจะเป็นตามกลุ่ม: logits = Float32Array [C, n] (C = 19) → {head, hair, neck, cloth, bg} */
```

## L864: `function cropToImage(map, S, crop, W, H, outside = 0) {`

```js
/** ขยาย map S×S ของครอปกลับเป็นพิกัดภาพ W×H (bilinear) — นอกครอป = outside */
```

## L879: `function multiclassGroups(runs, W, H, face) {`

```js
/**
   * รวมผลโมเดล 6 คลาส (MediaPipe Selfie Multiclass: 0 bg, 1 hair, 2 body-skin, 3 face-skin, 4 clothes, 5 others) หลายรอบ
   * runs = [{prob [6*S*S] CHW, S, rect {x,y,w,h}}] เรียงจากหยาบ (ทั้งภาพ) ไปละเอียด (ครอปศีรษะ) — รอบหลังทับรอบก่อนภายในกรอบ
   * (ขอบกรอบผสมนุ่ม) แล้วจัดกลุ่มแบบมีเงื่อนไขว่าเป็นตัวคน (หารด้วย 1 - bg; ขอบนอกตัวคนใช้ alpha จาก MODNet อยู่แล้ว):
   *   head = ผิวหน้า (รวมหู) + เครื่องประดับใกล้ศีรษะ (ต่างหู แว่น หมวก — ไม่กลายเป็นรู), hair = ผม,
   *   neck = ผิวกายบริเวณคอ, cloth = เสื้อเดิม + เครื่องประดับที่อก (สร้อย) , skin = ผิวกายส่วนอื่น (มือ/แขน)
   */
```

## L895: `const d = Math.min(R.x <= 0 ? 1e9 : x - R.x, R.y <= 0 ? 1e9 : y - R.y, R.x + R.w >= W ? 1e9 : R.x + `

```js
// น้ำหนัก: เต็มภายใน ลดลงที่ขอบกรอบ (ขอบภาพจริงไม่นับ) — รอบละเอียดแทนที่รอบหยาบ
```

## L900: `const bw = wsum[i] ? w * .7 : 1;`

```js
// รอบละเอียดถ่วง 70% (ไม่ทับทั้งหมด -> ไม่มีรอยต่อตรงที่ขอบกรอบ) และผมใช้ค่าสูงสุด (ผมยาวบนเสื้อสีเข้มที่รอบหยาบพลาด)
```

## L917: `const nearHead = Math.max(smooth((fw * .08 - dy) / (fw * .12)) * smooth((fw * 1.25 - dx) / (fw * .2)`

```js
// เครื่องประดับใกล้ศีรษะ (ต่างหูห้อยถึงใต้คางเล็กน้อย แว่น หมวก) = ศีรษะ; ต่ำกว่านั้น (สร้อย/เข็มกลัด) = เสื้อ
```

## L918: `const nearHead = Math.max(smooth((fw * .08 - dy) / (fw * .12)) * smooth((fw * 1.25 - dx) / (fw * .2)`

```js
// ต่างหูอยู่ข้างแก้ม/ใต้ติ่งหู (|dx| > 0.4 หน้า) ส่วนสร้อยคออยู่กลางใต้คาง
```

## L920: `const inNeck = smooth((fw * .62 - dx) / (fw * .12)) * smooth((fw * 1.3 - dy) / (fw * .2)) * (y > jy(`

```js
// คอ: ผิวกายใต้คาง ในแนวกึ่งกลาง (มือ/แขนที่อยู่ไกล = skin)
```

## L922: `const isP = smooth((.55 - acc[i]) / .2);`

```js
// ผ้าคลุมศีรษะ/หมวกผ้า (คลาส clothes เหนือระดับปาก) = ศีรษะ
```

## L923: `const isP = smooth((.55 - acc[i]) / .2);`

```js
// ผ้าคลุมศีรษะ/หมวกผ้า (เหนือแนวคาง) — คัดเฉพาะส่วนที่ต่อกับผ้าเหนือระดับตาด้านล่าง (ปกเสื้อสูงไม่ต่อขึ้นไป จึงไม่ถูกนับ)
```

## L924: `const isP = smooth((.55 - acc[i]) / .2);`

```js
// ข้อจำกัด: ชายผ้าที่คลุมลงใต้คางยังถูกแทนด้วยชุดใหม่ (เสื้อเดิมต่อเนื่องกับผ้าคลุม แยกด้วยคลาสไม่ได้)
```

## L925: `const isP = smooth((.55 - acc[i]) / .2);`

```js
// ต้องเป็น "คน" จริงตามโมเดล (พื้นหลังรวม < 0.5): เป้ชุดอวกาศ/พนักเก้าอี้ที่รอบละเอียดบอกว่าเป็นฉาก ไม่ใช่ผ้าคลุมศีรษะ
```

## L931: `{`

```js
// เครื่องประดับ/วัตถุ "others" ใกล้ศีรษะ ต้องแตะใบหน้า (ต่างหู แว่น) หรือคลุมกระหม่อม (หมวก) — เป้/พนักเก้าอี้ข้างศีรษะที่มีผมคั่น = ไม่ใช่ศีรษะ
```

## L941: `{`

```js
// ผ้าคลุมศีรษะ/หมวก ต้องต่อกับส่วนเหนือระดับตา — ปกเสื้อสูง (ทรงโบราณ) ที่ไม่ต่อขึ้นไปถึงศีรษะ กลับเป็นเสื้อเดิม (ซ่อน)
```

## L945: `for (let y = 0; y < Math.min(H, Math.round(face.eyeY - fw * .35)); y++) for (let x = Math.max(0, Mat`

```js
// เมล็ด: เหนือกระหม่อม (|dx| < 0.45 หน้า, สูงกว่าตา 0.35 หน้า) — หมวก/ผ้าคลุมผมคลุมศีรษะจากด้านบน;
```

## L946: `for (let y = 0; y < Math.min(H, Math.round(face.eyeY - fw * .35)); y++) for (let x = Math.max(0, Mat`

```js
// เป้/พนักเก้าอี้/ปกเสื้อสูงที่อยู่ข้างศีรษะ (มีผมคั่น) ไม่ใช่เครื่องประดับศีรษะ
```

## L951: `{`

```js
// คอต้องต่อกับใต้คาง (ผิวที่โมเดลทายผิดบนเสื้อสีเข้ม/ฉาก = เสื้อเดิม ซ่อนไว้)
```

## L963: `function headwearExtend(rgba, alpha, P, W, H, face) {`

```js
/**
   * ผ้าคลุมศีรษะ (ฮิญาบ/ผ้าโพก) ที่คลุมลงใต้คาง: โมเดลแยกส่วนให้ผ้าใต้คางเป็น "เสื้อ" (ต่อเนื่องกับเสื้อเดิม) — ถ้าไม่แก้จะถูกตัดตรงที่คาง
   *  1) แบบสีของผ้าคลุม = ฮิสโตแกรม RGB (8×8×8) จากผ้าคลุมเหนือคางที่ยืนยันแล้ว (P.hw) เทียบกับเสื้อเดิมช่วงล่างของภาพ
   *  2) อัตราส่วนความน่าจะเป็น (เฉลี่ยในหน้าต่าง ~0.08 หน้า เพราะผ้าลายมีหลายสี) → ขยายพื้นที่จากผ้าคลุมเหนือคางลงมา (ต่อเนื่องเท่านั้น)
   *  3) ปิด/เปิด (morphology) + เติมรูเล็ก → ย้ายจาก "เสื้อ" ไปเป็น "ศีรษะ" (วางหน้าชุดใหม่ ทั้งผืน ไม่ตัดที่คาง)
   * คืน Float32Array (ผ้าคลุมส่วนใต้คาง 0..1) หรือ null ถ้าไม่มีผ้าคลุมศีรษะ
   */
```

## L974: `{`

```js
// ผ้าคลุม/หมวกส่วนที่ต่ำกว่าระดับตา ต้องมีสีที่พบในส่วนเหนือตา (ผืนเดียวกัน) — ปกโค้ทสีเข้มข้างเคราที่ต่อกับผมขาว
```

## L975: `{`

```js
// (โมเดลทายผมเป็น "ผ้า") ไม่ใช่ผ้าคลุมศีรษะ -> คืนเป็นเสื้อเดิม
```

## L981: `let ml = 0, chroma = 0; for (let y = 0; y < Math.round(face.eyeY); y++) for (let x = 0; x < W; x++) `

```js
// ภาพขาวดำ: ฮิสโตแกรมสีแยกไม่ออก ใช้ความสว่างเฉลี่ยของผ้าเหนือตาแทน (ผมขาวที่ทายเป็นผ้า vs ปกโค้ทดำ)
```

## L993: `const y0 = Math.max(0, cy - Math.round(fw * .15)), y1 = Math.min(H, cy + Math.round(fw * 2.8)), rows`

```js
// ความน่าจะเป็นผ้าคลุมรายพิกเซล (ใต้คาง) แล้วเฉลี่ยในหน้าต่าง
```

## L999: `const Lr = new Float32Array(W * rows), L2 = new Float32Array(W * rows);`

```js
// ความเป็นลายผ้า: ส่วนเบี่ยงเบนความสว่างเฉพาะที่ — ปกสูทเรียบสีเดียวกับสีพื้นของผ้าคลุม ไม่ถูกนับเป็นผ้าคลุม
```

## L1005: `const i = y * W + x; if (alpha[i] < .5 || P.head[i] - P.hw[i] > .5) continue;`

```js
// ใบหน้าไม่ใช่ผ้า
```

## L1012: `const bx0 = Math.max(0, Math.round(cx - fw * 1.8)), bx1 = Math.min(W - 1, Math.round(cx + fw * 1.8))`

```js
// morphology เฉพาะแถบรอบผ้าคลุม (ไม่ทั้งภาพ — เร็วขึ้น)
```

## L1018: `for (let y = Math.round(face.chinY + fw * .6); y < y1; y++) for (let x = bx0; x <= bx1; x++) { const`

```js
// สีเสื้อเดิมที่ติดมา (ปกสูทเรียบใต้ผ้าคลุม): ส่วนที่เรียบไม่มีลาย ลึกกว่าคาง 0.6 หน้า ไม่ใช่ผ้าคลุม
```

## L1028: `function hairCleanup(rgba, alpha, P, W, H, face) {`

```js
/**
   * "ผม" ใต้คางที่สีเหมือนเสื้อเดิมมากกว่าผมบนศีรษะ (ปกโค้ทสีเข้มที่โมเดลทายเป็นผม ข้างคอ) -> เสื้อเดิม (ซ่อนใต้ชุดใหม่)
   * แบบสี = ฮิสโตแกรม RGB ของผมเหนือระดับตา เทียบเสื้อเดิมช่วงล่างของภาพ; ย้ายเฉพาะที่ชัดเจน (อัตราส่วน < 0.3 หลังเฉลี่ยหน้าต่าง)
   * ผมดำบนสูทดำ (แยกด้วยสีไม่ได้) คงเป็นผมเหมือนเดิม — คืนจำนวนพิกเซลที่ย้าย
   */
```

## L1044: `const rb = Math.max(1, Math.round(fw * .04)), pm = boxFilter(boxFilter(pr, W, rows, rb), W, rows, rb`

```js
// กรองกล่อง 2 รอบ (ไม่เกิดรอยตัดเป็นสี่เหลี่ยม)
```

## L1048: `function parsePersonProb(run, W, H) {`

```js
/** ความน่าจะเป็น "เป็นตัวคน" (1 - background) ของผลรอบทั้งภาพ ขยายเป็น W×H (bilinear) */
```

## L1061: `function fillMatteFromParse(raw, run, W, H, pp = null) {`

```js
/**
   * อุดรูใน matte: ภายในตัวคนที่โมเดลแยกส่วนมั่นใจมาก (> 0.85, หดขอบเข้า ~1.5 พิกเซลของกริด 256) แต่ MODNet ให้ค่าต่ำ
   * (ใบหน้าในภาพขาวดำเก่า เสื้อสีเข้มบนฉากมืด) — ขอบนอกยังมาจาก MODNet + guided filter; จำกัดในกรอบรอบตัวคนหลัก
   */
```

## L1072: `const r = Math.max(2, Math.round(Math.max(W / run.S, H / run.S) * 1.5)), on = new Uint8Array(n); for`

```js
// กร่อนขอบเข้า r พิกเซล (distance transform — O(n) แทน min filter O(n·r))
```

## L1078: `function fillFaceMatte(alpha, W, H, face) {`

```js
/** alpha = max(alpha, รูปหน้าจาก landmark 68 จุด หดเข้า 6% ขอบนุ่ม) */
```

## L1087: `function dilate01(on, W, H, r, y0 = 0) {`

```js
/** ขยายมาสก์ 0/1 (Uint8) ด้วย max filter แยกแกนรัศมี r เฉพาะแถว y0.. -> Float32Array 0/1 (เร็วกว่าเบลอทั้งภาพ) */
```

## L1094: `function blur3Rows(a, W, H, r, y0) {`

```js
/** blur3 เฉพาะแถว y0.. (ส่วนบนคืน 0) */
```

## L1099: `function minFilter(m, W, H, r) {`

```js
/** min filter แยกแกน (กร่อนมาสก์) */
```

## L1106: `function faceFromParse(run, W, H) {`

```js
/** ประมาณใบหน้าจากผลแยกส่วน (เมื่อหา landmark ไม่ได้): กรอบของผิวหน้า (รวมหู) ก้อนใหญ่สุด */
```

## L1122: `function clothShading(rgba, alpha, layers, W, H, face, { lowAmt = .8, detAmt = .9 } = {}) {`

```js
/**
   * แสงเงาจริงจากเสื้อเดิม (ให้ชุดใหม่ดูเป็นภาพถ่าย): ใช้ความสว่างของ "ผ้าสีหลัก" ของเสื้อเดิม (กลุ่มสีที่พบมากสุด เช่น ตัวสูท
   * ไม่รวมเชิ้ตขาว/เนคไท -> ไม่มีรอยปกเดิมโผล่) แบบ normalized convolution:
   *   low  = แสงรวม (ด้านข้าง/ใต้แขนมืด) จากเบลอใหญ่ 0.35 หน้า, detail = รอยยับจริง (เบลอ 0.012 / 0.06 หน้า — ตัดลายผ้าละเอียดทิ้ง)
   * คืน Float32Array ตัวคูณ (1 = ไม่เปลี่ยน) หรือ null ถ้าไม่มีผ้าพอ
   */
```

## L1133: `const key = (a, b) => (Math.round(a / 6) + 50) * 101 + Math.round(b / 6) + 50, hist = new Map();`

```js
// กลุ่มสีหลัก: โหมดของ (a,b) ใน histogram หยาบ + ช่วง L ที่พบมากสุดในกลุ่มนั้น
```

## L1146: `const W2 = Math.ceil(W / 2), H2 = Math.ceil((H - y0) / 2), m2 = new Float32Array(W2 * H2), L2 = new `

```js
// normalized convolution ที่ความละเอียดครึ่งหนึ่ง (สนามแสงเงาเรียบอยู่แล้ว) แล้วขยายกลับแบบ bilinear
```

## L1151: `const [lA, lB] = nb(Math.max(4, Math.round(fw * .35 / 2.2))), [mA, mB] = nb(Math.max(2, Math.round(f`

```js
// รอยยับกว้าง (0.03 / 0.15 หน้า) — เส้นบาง ๆ เช่น ขอบปกเดิม ตะเข็บ ลายผ้า ถูกเบลอหายไป ไม่เป็นรอยเสื้อเดิมบนชุดใหม่
```

## L1154: `const trust = smooth((Lmed - 12) / 20); lowAmt *= .35 + .65 * trust; detAmt *= trust;`

```js
// ผ้าเดิมสีดำ/มืดมาก: ข้อมูลแสงเงาเป็น noise เสียส่วนใหญ่ -> ลดน้ำหนักลง (L* 12 = ไม่ใช้, 32 ขึ้นไป = เต็ม)
```

## L1160: `if (cover > 0) { det[i] = clamp((fA[i] / Math.max(1e-3, fB[i]) + 12) / (mA[i] / Math.max(1e-3, mB[i]`

```js
// อัตราส่วนแบบมีพื้น (+12 L*): ผ้าสีเข้มมาก (L* ~10–20) ไม่ขยาย noise จนเป็นด่าง
```

## L1163: `const tex = ec ? e / ec : 0, dA = detAmt * clamp(1 - (tex - .02) / .025, 0, 1);`

```js
// ผ้าลายหยาบ (ทวีด/ถัก): พลังงานรายละเอียดสูง = ลายผ้า ไม่ใช่รอยยับ -> ลดน้ำหนัก
```

## L1174: `function distanceInside(mask, W, H, thr = .5) {`

```js
/** ระยะ (พิกเซล) จากจุดในมาสก์ถึงขอบที่ใกล้ที่สุด — chamfer 3-4 สองรอบ (ประมาณ Euclidean) */
```

## L1194: `function canonShoulder(u, v) {`

```js
/** โครงร่างไหล่มาตรฐาน (หน่วยมาตรฐาน: N = โคนคอ, ไหล่กว้าง 3.0) — ใช้แทนขอบไหล่จริงเฉพาะส่วนที่ผมบังอยู่ */
```

## L1200: `function edt(on, W, H, { l = true, r = true, t = true, b = true } = {}) {`

```js
/**
   * ระยะ (พิกเซล) จากจุดในมาสก์ (on[i] = 1) ถึงจุดนอกมาสก์ที่ใกล้สุด — chamfer 3-4 สองรอบ (ประมาณ Euclidean ±8%)
   * borders = ขอบภาพที่ถือว่าเป็น "นอกมาสก์" {l, r, t, b} (ค่าเริ่มต้น: ทุกด้าน) — ตัวคนที่ล้นขอบล่างของภาพไม่ถูกกร่อนจากขอบล่าง
   */
```

## L1223: `function dilateR(on, W, H, r) { const inv = new Uint8Array(on.length); for (let i = 0; i < on.length`

```js
/** morphology บนมาสก์ 0/1 (Uint8Array) ด้วยโครงสร้างวงกลมรัศมี r (ผ่าน distance transform — O(n) ไม่ขึ้นกับ r) */
```

## L1226: `const closeR = (on, W, H, r) => erodeR(dilateR(on, W, H, r), W, H, r);`

```js
/** ปิด (เติมร่อง/ช่องแคบ) และเปิด (ลบติ่งบาง ๆ) */
```

## L1229: `function fillHoles(on, W, H, maxArea, force = null) {`

```js
/**
   * เติมรูภายในมาสก์: ก้อนพื้นหลังที่ไม่แตะขอบ ซ้าย/ขวา/บน ของภาพ และเล็กกว่า maxArea พิกเซล (ช่องว่างจริงระหว่างแขนกับลำตัวที่ใหญ่กว่านี้คงไว้)
   * ขอบล่างไม่นับเป็น "ภายนอก" (ตัวคนล้นขอบล่างของภาพ) — คืน Uint8Array ใหม่
   */
```

## L1250: `function componentFrom(on, W, H, seed) {`

```js
/** ก้อนที่ต่อกับจุดเมล็ดใด ๆ ในกรอบ seed {x0,y0,x1,y1} (4-connected) — คืน Uint8Array */
```

## L1257: `function shoulderTop(u, side = null) {`

```js
/**
   * ขอบบนของไหล่ (หน่วยมาตรฐาน v ที่ |u|) ตามโครงร่างไหล่มาตรฐาน + ค่าชดเชยรายข้าง side = {l:[c0,c1], r:[c0,c1]}
   * (ไหล่ซ้าย/ขวาของคนจริงลาดไม่เท่ากัน: c0 = เลื่อนขึ้นลง, c1 = ความลาดเพิ่มต่อหน่วยระยะจากแกนกลาง)
   */
```

## L1267: `function downK(a, W, H, k) { if (k === 2) return half2(a, W, H); const w = Math.ceil(W / k), h = Mat`

```js
/**
   * มาสก์ตัดชุด (silhouette ของชุด) จากตัวคนจริง แต่ทนต่อ matte ที่ผิดพลาด:
   *  1) ตัวคน (ไม่รวมใบหน้า/ผ้าคลุมศีรษะ; ผมนับได้ — ชุดอยู่ใต้ผม) ที่โมเดลแยกส่วนยืนยันว่าเป็นคน (pp) — ตัดเศษฉาก (ธง/เสา) ที่ MODNet ติดมา
   *  2) ไม่สูงกว่าแนวไหล่ที่วัดได้รายข้าง (ใต้ผมยาวไหล่ไม่ "ยก" ขึ้นถึงคาง) และไม่กว้างเกินโครงร่างคน (ชุดอวกาศ/เก้าอี้ ไม่กลายเป็นชุดก้อนใหญ่)
   *  3) morphology: ปิดร่อง → เติมรูเล็ก (กระดุม/สร้อย/เงา) → เปิด (ลบติ่งบาง) → เฉพาะก้อนหลักที่ต่อกับลำตัว → เกลาเส้นขอบให้เรียบ (ไม่มีชายเสื้อเป็นคลื่น)
   *  4) ตัวคนที่ล้นขอบล่างของภาพ: ชุดยาวถึงขอบภาพ (เติมช่องว่างที่เปิดออกด้านล่าง)
   * คืน { clip, form } — form = ความนูนของลำตัว/แขน (หน่วยมาตรฐาน) จากระยะถึงขอบ
   */
```

## L1275: `function downK(a, W, H, k) { if (k === 2) return half2(a, W, H); const w = Math.ceil(W / k), h = Mat`

```js
/** ย่อครึ่ง (เฉลี่ย 2×2) / ขยายสองเท่า (bilinear) สำหรับงาน morphology ที่ไม่ต้องละเอียดระดับพิกเซล */
```

## L1276: `function downK(a, W, H, k) { if (k === 2) return half2(a, W, H); const w = Math.ceil(W / k), h = Mat`

```js
/** ย่อ k เท่า (เฉลี่ย k×k) / ขยาย k เท่า (bilinear) */
```

## L1293: `if (W * H > 300000 && !opt.full) {`

```js
// ภาพใหญ่: คำนวณที่ความละเอียดครึ่งหนึ่ง (รูปร่างชุดเรียบอยู่แล้ว) แล้วขยายกลับ — เร็วขึ้น ~4 เท่า
```

## L1310: `const hq = Math.max(2, Math.round(s * .2)), hairOut = (x, y, sd) => { for (let k = 2; k <= hq; k += `

```js
// ตัวคนข้างคอที่มีผมยาวอยู่ด้านนอก (ปกเสื้อเดิมตั้งระหว่างผมกับคอ): ชุดคลุมได้ — ไม่มีช่องฉากหลังระหว่างผมกับคอ
```

## L1312: `const hu = Math.max(2, Math.round(s * .3)), hairAbove = (x, y) => { for (let k = 2; k <= hu; k += 2)`

```js
// ตัวคนใต้ปลายผมยาว (ผมคลุมไหล่ลงมา): ชุดต้องอยู่ใต้ผมด้วย ไม่มีช่องฉากหลังระหว่างปลายผมกับไหล่ชุด
```

## L1317: `if (k && !hr) continue;`

```js
// ใบหน้า/ผ้าคลุมศีรษะ/มือที่อยู่หน้าชุด ไม่ใช่ส่วนที่ชุดคลุม (มือจัดการแยก)
```

## L1319: `if (pp && pp[i] < .2 && au > 1.3) continue;`

```js
// matte ติดฉากด้านข้าง (ธง/เสา): โมเดลแยกส่วนบอกว่าไม่ใช่คน — ใช้เฉพาะนอกแนวลำตัว (โมเดลพลาดบนผ้าสีเข้มกลางตัวได้)
```

## L1321: `if (au > nw + .06 && v < shoulderTop(u, side) - .07 && !(au < .6 && v > shoulderTop(u, side) - .17 &`

```js
// เหนือแนวไหล่ — ยกเว้นตัวคนข้างคอที่ไม่ใช่ผม (ปกเสื้อเดิมตั้งสูง): ถ้าไม่คลุมจะเห็นฉากหลังเป็นรูระหว่างผมกับคอเสื้อ
```

## L1324: `const env = 1.68 - .1 * smooth((v - 1.0) / 1.5); if (au > env) continue;`

```js
// กว้างเกินคน (ชุดอวกาศ/หมวกที่ถือ ไม่ทำให้ชุดพองเป็นถุง)
```

## L1325: `if (hr && (au > 1.62 || a < .5)) continue;`

```js
// ผมยาวที่ตกนอกไหล่: ไม่มีชุดใต้ผม
```

## L1328: `for (let y = Math.max(yTop, Math.round(N.y)); y < H; y++) for (let x = Math.max(0, Math.round(N.x - `

```js
// แกนลำตัวขั้นต่ำ (|u| < 1.0 ใต้แนวไหล่ ลงถึงขอบล่าง): ลำตัวคนต้องมีอยู่จริงแม้ matte หาย (ผ้าคลุมไหล่/ขนสัตว์สีดำบนฉากมืด)
```

## L1335: `const midHole = comp => { let su = 0, bot = false, x0 = W, x1 = 0; for (const i of comp) { const x =`

```js
// รูใหญ่กลางลำตัว (เชิ้ตขาว/เสื้อในที่ matte พลาด) ก็เติม — ช่องว่างจริงระหว่างแขนกับลำตัวอยู่ด้านข้าง (|u| > 0.8)
```

## L1336: `const midHole = comp => { let su = 0, bot = false, x0 = W, x1 = 0; for (const i of comp) { const x =`

```js
// + ช่องที่เปิดออกขอบล่างของภาพ (ระหว่างหมวกที่ถือ/ถุงมือกับลำตัว) — ไม่ทำให้ชายชุดเป็นหยัก/หนวด
```

## L1340: `{`

```js
// หัวไหล่มน (ไม่เป็นมุมกล่องจากบ่าเสริมของสูทเดิม): เปิดด้วยรัศมีใหญ่เฉพาะช่วงไหล่ด้านนอก
```

## L1348: `on = componentFrom(on, W, H, { x0: N.x - s * .5, x1: N.x + s * .5, y0: N.y + s * .3, y1: N.y + s * 1`

```js
// ก้อนหลัก: ต่อกับลำตัวใต้โคนคอ
```

## L1350: `{`

```js
// ด้านข้างของชุดเรียบตามแนวตั้ง (ผ้าทิ้งตัว): ขอบซ้าย/ขวารายแถว (ใต้รักแร้) -> median + เฉลี่ยตามแนวตั้ง แล้วเติมช่วงระหว่างขอบ
```

## L1351: `{`

```js
// ยกเว้นช่องว่างจริงขนาดใหญ่ระหว่างแขนกับลำตัว (รูที่ไม่ถูกเติมข้างบน) — ไม่มีชายเสื้อ/ข้างเสื้อเป็นคลื่นตามเศษ matte
```

## L1364: `const t = smooth((y - yA) / Math.max(1, s * .35));`

```js
// ต่อจากช่วงไหล่แบบนุ่ม
```

## L1370: `const yb = Math.max(yTop, H - 1 - Math.max(2, Math.round(H * .04)));`

```js
// ชายล่าง: คอลัมน์ที่มีชุดภายใน 4% ของความสูงจากขอบล่าง -> ยาวถึงขอบภาพ (ไม่มีชายเสื้อหยัก/ลอย)
```

## L1373: `const f = new Float32Array(n); for (let i = 0; i < n; i++) f[i] = on[i];`

```js
// เกลาเส้นขอบ: เบลอแล้วตัดที่ 0.5 (ความโค้งเรียบ) แล้วขอบนุ่ม ~1 พิกเซล
```

## L1385: `function handsNearGarment(hands, clip, W, H, r) {`

```js
/** มือ (ก้อน > .5) ที่มีส่วนใดอยู่ห่างจากชุด (clip > .5) ไม่เกิน r พิกเซล — ก้อนที่ลอยนอกชุดถูกตัดทิ้ง (คืน Float32Array หรือ null) */
```

## L1393: `if (tn >= comp.length * .35 && comp.length >= r * r * 2) { any = true; for (const i of comp) out[i] `

```js
// ต้องอยู่บน/ติดชุดอย่างน้อย 35% ของก้อน (มือที่วางบนตัว/ปลายแขนเสื้อ) — มือที่ยื่นออกไปถือวัตถุนอกลำตัวถูกตัด
```

## L1397: `const keepNear = dilateR(Uint8Array.from(out, v => v > 0 ? 1 : 0), W, H, 2), far = dilateR(on, W, H,`

```js
// ส่วนที่ยื่นออกไปไกลจากชุดมาก (> 2.5r — ปลายถุงมือ/วัตถุที่ถือ) ตัดออก; ส่วนที่ติดชุดคงไว้ทั้งหมด
```

## L1402: `function armModel(clip, hands, W, H, fit, face) {`

```js
/**
   * โครงแขน (หน่วยมาตรฐานของชุด: N = โคนคอ, u = ข้าง, v = ลง) จากเงาชุด clip + มือที่เห็น (hands)
   *  ไหล่ (v 0.35) → ศอก (v ~2.5, ชิดขอบนอกของเงาตัว) → ข้อมือ: ถ้าเห็นมือ แขนท่อนล่างชี้จากศอกไปข้อมือ (ปลายก้อนมือฝั่งศอก)
   *  มือที่อยู่สูงกว่าศอกและออกด้านข้าง (กอดอก) มาจากศอกฝั่งตรงข้าม; มือต่ำ (ประสานมือ/วางบนโต๊ะ) มาจากศอกฝั่งเดียวกัน
   *  ไม่เห็นมือ: แขนตกตรงลงถึงขอบภาพ
   * คืน [{side, S, E, Wr, w:[ไหล่, ศอก, ข้อมือ], hand, d:{u,v} ทิศแขนท่อนล่าง}] เรียงลำดับการวาด (แขนที่อยู่บนสุดวาดท้าย)
   */
```

## L1414: `const edgeU = (sd, v) => { let last = null; for (let u = 0; u <= 2.3; u += .5 / s + .004) { const a `

```js
// ขอบนอกของเงาตัวที่ระดับ v (เดินออกจากแกนกลาง) — null ถ้าล้นขอบภาพ/ไม่มีตัว
```

## L1417: `if (vBot < 2.2) return [];`

```js
// ภาพครอปชิด (ขอบล่างของภาพอยู่เหนือระดับศอก): แขนส่วนใหญ่อยู่นอกภาพ — ไม่สร้างโครงแขน (ใช้ตะเข็บแขนมาตรฐาน)
```

## L1426: `const n = W * H, lab = new Int32Array(n).fill(-1), comps = [];`

```js
// ก้อนมือ (4-connected, ค่า > .5) ในพิกัดมาตรฐาน
```

## L1440: `if (sd && h.c.v < vE - .15 && Math.abs(h.c.u) > .45) sd = -sd;`

```js
// กอดอก: มือวางบนแขนอีกข้าง
```

## L1459: `function neckMeasure(alpha, layers, W, H, face) {`

```js
/**
   * วัดคอจริงสำหรับวางคอเสื้อ: ครึ่งความกว้างคอ (พิกเซล) และระดับขอบบนของเสื้อเดิมข้างคอ (คอเสื้อใหม่ต้องคลุมถึง)
   * คืน { half, ySide, yCenter } (ySide/yCenter = null ถ้าวัดไม่ได้)
   */
```

## L1483: `function handsMask(rgba, alpha, skinP, W, H, face, { mono = false } = {}) {`

```js
/**
   * มือ/แขนเปลือย (วางหน้าชุดใหม่): ผิวกาย (parser) ต่ำกว่าคาง 0.9 หน้า เป็นก้อน ๆ
   *  - ตัดก้อนที่ต่อขึ้นไปถึงแนวเริ่ม (y0) ใกล้แกนกลาง = ผิวอกในคอวีลึก (ต้องถูกชุดใหม่คลุม ไม่ใช่ "มือ")
   *  - ตัดก้อนเล็กกว่า 2% ของ (ความกว้างหน้า)² (จุดผิวที่ทายผิดบนเสื้อเดิม)
   * คืน Float32Array (0..1) หรือ null
   */
```

## L1503: `const strip = Math.abs(sx / comp.length - cx) < fw * .45 && (by1 - top) > (bx1 - bx0) * 1.3;`

```js
// แถบแนวตั้งกลางอก (เสื้อในสีเนื้อ/ผิวในช่องเสื้อเปิด) ไม่ใช่มือ: มือเป็นก้อนกว้าง ไม่ใช่แถบยาวตรงกลางลำตัว
```

## L1505: `let far = false;`

```js
// สีต้องใกล้ผิวหน้าของคนเดียวกัน (แถบสีแดง/ส้มของชุดเดิมที่ผ่านเกณฑ์ "สีผิว" ไม่ใช่มือ) — ภาพขาวดำข้าม
```

## L1516: `const inCrop = (crop, x, y) => x >= crop.x && x < crop.x + crop.side && y >= crop.y && y < crop.y + `

```js
/** ภายในครอปหรือไม่ (ใช้ร่วมกับ cropToImage) */
```

## L1519: `function heuristicParse(rgba, alpha, W, H, face) {`

```js
/**
   * แยกส่วนแบบ heuristic (สำรองเมื่อโหลดโมเดล parsing ไม่ได้): จัดกลุ่มสีผม vs เสื้อเดิม ใน L*a*b* โดยใช้ landmark กำหนดบริเวณเก็บตัวอย่าง
   *  - ผม: ตัวอย่างเหนือหน้าผากและข้างแก้ม (ที่ไม่ใช่สีผิว) · เสื้อ: ตัวอย่างที่อก/ไหล่ · คอ: สีผิวใต้คางใกล้แกนกลาง
   * คืน {head, hair, neck, cloth} (Float32Array W*H, 0..1 — ยังไม่คูณ alpha)
   */
```

## L1556: `if (y < face.eyeY) ph = Math.max(ph, .9);`

```js
// เหนือระดับตา (นอกใบหน้า) = ผม
```

## L1564: `function contourSlivers(keep, neck, hair, body, Fo, W, H, face, hwx = null) {`

```js
/**
   * ชั้นของตัวคนจากผล parsing (ความน่าจะเป็นในพิกัดภาพ; นอกครอป: เหนือเส้นคาง = ศีรษะ, ใต้ = เสื้อ)
   *  keepS = ศีรษะ+ผม (วางหน้าชุด), neckS = คอ (วางหลังชุด), hairS = ผม, bodyS = ส่วนที่เหลือ (เสื้อเดิม/แขน — ถูกชุดใหม่แทนที่)
   *  เกลาขอบ keep ด้วย guided filter ตามภาพ (รอยต่อผม/เสื้อเดิม คมตามขอบจริง)
   */
```

## L1577: `const rest = new Uint8Array(bw * bh); for (let k = 0; k < bw * bh; k++) rest[k] = on[k] && !kill[k] `

```js
// ก้อนเล็กที่อยู่นอกโครงหน้า (หลัง opening แล้ว) — เศษข้างหู/ขอบกราม
```

## L1583: `if (comp.length < lim && comp.some(k => near[k])) for (const k of comp) kill[k] = 1;`

```js
// ต่อกับหน้าเพียงเล็กน้อย/ไม่ต่อ และเล็ก = เศษ (ผมก้อนใหญ่/หู ต่อกับผมด้านบน จึงใหญ่กว่าเกณฑ์)
```

## L1589: `const k = y * bw + x; if (!kill[k]) continue; const i = (y + y0) * W + x + x0; if (hwx && hwx[i] > .`

```js
// ผ้าคลุมศีรษะ: ชายผ้าบางไม่ใช่เศษ
```

## L1592: `for (let y = 1; y < bh - 1; y++) for (let x = 1; x < bw - 1; x++) {`

```js
// ขอบจาง ๆ รอบส่วนที่ตัด (keep < .5) ไม่ทิ้งเป็นเส้นบาง
```

## L1601: `let Fo = null; const cxF = face.chinX != null ? face.chinX : face.cx;`

```js
// โครงหน้าตาม landmark (กราม + คิ้วยกขึ้น) ขยาย 3% — ผิวนอกโครงนี้ที่ต่ำกว่าระดับติ่งหู = ด้านข้างคอในเงา ไม่ใช่ใบหน้า
```

## L1607: `let hasHw = false; if (P.hwx) { let c = 0; for (let i = 0; i < n; i += 3) if (P.hwx[i] > .5) c += 3;`

```js
// ผิวใต้กราม: กลางคางต้องเป็นสีผิว (เคราคงไว้); ข้างกรามรวมผิวในเงา (มืด อิ่มตัวต่ำ) — ผ้า/ลายสีอื่น (ผ้าคลุม) ไม่ตัด
```

## L1608: `let hasHw = false; if (P.hwx) { let c = 0; for (let i = 0; i < n; i += 3) if (P.hwx[i] > .5) c += 3;`

```js
// มีผ้าคลุมศีรษะ (ฮิญาบ) คลุมข้างกราม: ไม่ใช้กฎตัดใต้กราม (ชายผ้าสีเข้ม/ลายสีผิวถูกตัดเป็นรูขาว)
```

## L1611: `const underLowerJaw = (x, y) => { const Pj = face.P; let bi = 0, bd = 1e18; for (let k = 0; k < 17; `

```js
// ใต้ "กรามล่าง" เท่านั้น: จุดกรามที่ใกล้ที่สุดเป็น P4–P12 (ใต้คาง/มุมกราม) — ข้างกรามบน (P0–3, P13–16 ติดหู) ไม่ตัด
```

## L1612: `const underLowerJaw = (x, y) => { const Pj = face.P; let bi = 0, bd = 1e18; for (let k = 0; k < 17; `

```js
// ตัดตามแนวตั้งเดิมทำให้ผิวระหว่างแก้มกับหูหายเป็นร่อง หูกลายเป็น "แผ่นห้อย" แยกจากหน้า (r05) หรือติ่งหูถูกตัดเป็นเส้นตรง (r18)
```

## L1619: `if (y > Math.max(jy(x), face.chinY) + face.fw * (Math.abs(x - (face.chinX != null ? face.chinX : fac`

```js
// ใต้แนวคาง ส่วนที่วางหน้าชุดมีได้เฉพาะผม (กันจุดสีเสื้อเดิมที่โมเดลทายผิดเป็น "ผิว" โผล่บนชุด)
```

## L1620: `if (y > Math.max(jy(x), face.chinY) + face.fw * (Math.abs(x - (face.chinX != null ? face.chinX : fac`

```js
// ใต้คาง: เฉพาะผ้าคลุมศีรษะที่ยืนยันแล้ว — และเครา (ศีรษะที่ไม่ใช่สีผิว ใกล้กลางคาง) ลงได้ถึง 0.75 หน้า (ไม่ตัดเคราเป็นเส้นตรง)
```

## L1622: `else if (face.P && x > face.P[2].x && x < face.P[14].x && y > jy(x) + face.fw * .1 && !(P.acc && P.a`

```js
// ผิวใต้แนวกราม (ตาม landmark) คือคอในเงา ไม่ใช่ใบหน้า -> ไปชั้นคอ (หลังชุด) — ยกเว้นเครื่องประดับ (ต่างหู)
```

## L1623: `else if (face.P && x > face.P[2].x && x < face.P[14].x && y > jy(x) + face.fw * .1 && !(P.acc && P.a`

```js
// เฉพาะแนวคอ (|dx| < ~0.37 หน้า ไล่นุ่ม): ข้างกราม/ใต้หูคงเป็นศีรษะ — ไม่มีขอบตัดตรงแนวตั้งบนผม/แก้มที่ปลายกราม
```

## L1625: `if (Fo && !hasHw && h > 0 && !Fo[i] && y > face.eyeY && underLowerJaw(x, y) && y < face.chinY + face`

```js
// ผิวข้างกรามใต้แนว landmark (นอกแถบคอ) = ด้านข้างคอในเงา ไม่ใช่ใบหน้า — ตัดออก ให้ขอบหน้าโค้งตามกราม (ไม่ใช่ขอบล่างแบนกว้าง + บากเป็นขั้นที่ปลายกราม)
```

## L1630: `{`

```js
// ผมใต้คางต้องต่อเนื่องกับผมบนศีรษะ (flood fill) — ก้อนที่โมเดลทายผิดบนไหล่/เสื้อเดิม ถูกตัดทิ้ง
```

## L1634: `const fx0 = face.cx - face.fw * .4, fx1 = face.cx + face.fw * .4;`

```js
// เมล็ด: ใบหน้า + ศีรษะเหนือระดับตา (ผมที่แยกเป็นปอยเหนือหน้าก็ยังนับ) — ก้อนที่อยู่ใต้คางแต่ไม่ต่อกับศีรษะจะถูกตัด
```

## L1638: `const yl = Math.max(0, Math.floor(face.eyeY)), near = dilate01(seen, W, H, Math.max(2, Math.round(fa`

```js
// ส่วนที่ไม่ต่อกับศีรษะ (ทั้งก้อนชัดและขอบจาง ๆ) ใต้คาง = ไม่ใช่ผม — คงไว้เฉพาะรอบ ๆ ก้อนที่ต่อกับศีรษะ
```

## L1642: `if (face.P && face.P.length >= 68) {`

```js
// ใบหน้าจาก landmark (หดเข้า 10%) ที่เป็นสีผิว ต้องอยู่หน้าชุดเสมอ — กันรูบนใบหน้าเมื่อ parser พลาด (ภาพวาด/แสงแปลก)
```

## L1649: `if (Fo) contourSlivers(keep, neck, hair, body, Fo, W, H, face, P.hwx || null);`

```js
// เศษบาง/เกาะเล็กติดขอบหน้า (เส้นขาวข้างกราม เศษข้างหู): นอกโครงหน้า ต่ำกว่าระดับตา — ตัดส่วนที่หายไปเมื่อ opening รัศมี 1.5% หน้า และก้อนเล็ก < 0.01 fw²
```

## L1651: `const fw = face.fw, bx = { x0: Math.max(0, Math.floor(face.cx - fw * 2)), x1: Math.min(W, Math.ceil(`

```js
// guided filter บนกรอบรอบศีรษะ (ขอบผม/เสื้อเดิมตามขอบภาพ) — นอกกรอบคงเดิม
```

## L1660: `const edge = 1 - Math.abs(keep[i] - .5) * 2; keep[i] = keep[i] + (v - keep[i]) * Math.min(1, edge * `

```js
// ใช้ค่าที่เกลาเฉพาะบริเวณรอยต่อ (ค่าเดิมไม่ชัดเจน) — ภายในศีรษะ/ภายนอกไม่เปลี่ยน
```

## L1668: `const SHOULDER_PRIOR = { lo: 2.5, hi: 3.3, mid: 2.9 };`

```js
/**
   * วัดไหล่จาก silhouette (ไม่รวมศีรษะ ผม คอ) — ทนต่อผมยาวคลุมไหล่และแขนกอดอก:
   *  1) ขอบบนของไหล่ที่ระยะ 0.7–1.45 เท่าความกว้างหน้าจากแกนกลาง ทั้งสองข้าง (ข้ามจุดที่มีผมอยู่ติดด้านบน)
   *  2) fit เส้นตรง y = a + b·(x - cx) → มุมเอียงไหล่ (จำกัด ±15°)
   *  3) ความกว้างไหล่ = ช่วงทึบที่ผ่านแกนกลาง ณ แถวเดลตอยด์ (ไม่รวมผม) จำกัด 2.5–3.3 เท่าความกว้างหน้า (ค่าก่อนหน้า 2.9)
   * คืน {N, s, theta, width, measured, l, r, chin(=N), samples}
   */
```

## L1696: `const both = S.filter(p => p.sd < 0).length >= 2 && S.filter(p => p.sd > 0).length >= 2;`

```js
// เอียงได้เฉพาะเมื่อเห็นไหล่ทั้งสองข้าง ข้างละ ≥ 2 จุด (ภาพครอปชิด/จุดเดียวข้างหนึ่ง ทำให้มุมเพี้ยนถึงขีดจำกัด)
```

## L1699: `return { b: bb, a: my - bb * mx };`

```js
// ไหล่ลาดเป็นรูป ^ สมมาตร: ถ้ามีข้างเดียวใช้ค่าเฉลี่ยเป็นระดับไหล่ (ไม่เอียง)
```

## L1710: `a = clamp(a, chinY + fw * .35, chinY + fw * .8);`

```js
// แนวไหล่ต่ำกว่าคางอย่างน้อย 0.35 หน้า (ไม่เป็น 'หัวโต' ไหล่ชิดคาง); โคนคอไม่ต่ำกว่าคาง 0.8 หน้า (ปกชุดอวกาศ/บ่าเสริมใหญ่ ไม่ทำให้คอยาวผิดจริง)
```

## L1711: `const yw = Math.round(a + (C.deltoidY - C.lineY) * fw), widths = [];`

```js
// ความกว้างไหล่ ณ แถวเดลตอยด์
```

## L1731: `if (width > 3.8 * fw && !cropped) width = 3.0 * fw;`

```js
// กว้างเกินคนมาก (> 3.8 หน้า: ชุดอวกาศ/เสื้อคลุมหนา) — ไหล่จริงอยู่ข้างใน ใช้ความกว้างปกติแทนขีดบน (ชุดใหม่ไม่บวม)
```

## L1740: `function sideOffsets(samples, N, s, theta) {`

```js
/**
   * ค่าชดเชยแนวไหล่รายข้าง (หน่วยมาตรฐาน) จากจุดขอบบนของไหล่ที่วัดได้: residual = v_จริง - shoulderTop(u) ต่อข้าง
   * fit c0 + c1·(|u| - 1) (≥ 2 จุด) หรือ c0 อย่างเดียว (1 จุด); ข้างที่ผมบังทั้งหมดใช้ค่าความลาดของอีกข้าง (ไหล่คนสมมาตรโดยประมาณ)
   * คืน {l:[c0,c1], r:[c0,c1]} (จำกัด |c0| ≤ 0.2, |c1| ≤ 0.25)
   */
```

## L1759: `function templateAnchors(alpha, W, H) {`

```js
/**
   * จุดยึดอัตโนมัติของเทมเพลตชุดจากรูปถ่าย (PNG พื้นใส: ชุดวางราบ/หุ่นล่องหน/ตัดจากรูปคน) จาก alpha ของชุด
   * คืนรายการ [{x, y, u, v, k}] — (x, y) ในภาพเทมเพลต, (u, v) ตำแหน่งในพิกัดมาตรฐานของตัวคน (N = โคนคอ, ไหล่กว้าง 3.0)
   *  neck  = ก้นช่องคอด้านหน้า (จุดต่ำสุดของขอบบนช่วงกลาง)      -> (0, -0.05)
   *  cl/cr = ปลายปกคอซ้าย/ขวา (จุดสูงสุดของขอบบนสองข้างช่องคอ)   -> (∓0.33, -0.22)
   *  l/r   = ปลายไหล่ (ขอบบนเริ่มชันลงเป็นแขนเสื้อ)              -> (∓1.45, 0.25)
   *  hl/hr = มุมชายเสื้อ                                           -> (∓1.5, v ตามสัดส่วนจริงของเทมเพลต)
   * คืน null ถ้าไม่พบชุด
   */
```

## L1774: `let cx = (x0 + x1) / 2, bw = 0;`

```js
// แกนกลาง: กึ่งกลางของแถวกว้างสุดในช่วงบน 35%
```

## L1778: `let nx = cx, ny = -1; for (let x = Math.round(cx - Wg * .15); x <= Math.round(cx + Wg * .15); x++) {`

```js
// ช่องคอ: จุดลึกสุดของขอบบนในช่วงกลาง ±0.15 ความกว้าง
```

## L1780: `const peak = sd => { let bx = nx, by = Infinity; for (let k = 1; k < Wg * .3; k++) { const x = nx + `

```js
// ปลายปกคอ: จุดสูงสุดของขอบบนระหว่างช่องคอถึง 0.3 ความกว้างออกไป
```

## L1783: `const tip = (c, sd) => { const st = Math.max(2, Math.round(Wg * .01)); let x = c.x + sd * Wg * .12, `

```js
// ปลายไหล่: เดินออกจากปลายปก หาตำแหน่งแรกที่ขอบบนชัน (> 1.2 ต่อพิกเซล) หรือขอบนอกสุด
```

## L1795: `function templateWarp(anchors, fit, { side = null, drop = 0, lambda = .02 } = {}) {`

```js
/**
   * ฟังก์ชันย้อนกลับ (พิกัดภาพผลลัพธ์ -> พิกัดเทมเพลต) สำหรับดัดเทมเพลตลงตัวคนด้วย thin-plate spline:
   * จุดยึดแต่ละจุดมี (u, v) มาตรฐาน -> ตำแหน่งบนตัวคน = fit (N, s, theta) + ค่าชดเชยแนวไหล่รายข้าง (side) + ระดับคอเสื้อ (drop)
   * คืน { inv, targets }
   */
```

## L1811: `function templateWarpTo(anchors, targets, { lambda = .02 } = {}) {`

```js
/**
   * ดัดเทมเพลตไปยังจุดเป้าหมายรายจุด (item 24): targets[i] = ตำแหน่งบนภาพของ anchors[i] (คอ ปก ไหล่ ชายเสื้อ)
   * ใช้ทั้งจุดที่วัดจากตัวคน (personTargets) และจุดที่ผู้ใช้ลาก — thin-plate spline ผ่านทุกจุด (เรียบเล็กน้อยตาม lambda)
   * คืน { inv, targets } แบบเดียวกับ templateWarp
   */
```

## L1822: `function personTargets(anchors, fit, alpha, W, H, face, { side = null, hair = null, keep = null } = `

```js
/**
   * จุดเป้าหมายของชุดบนตัวคนรายจุด (item 24) แทนการวางแบบ ย่อ/หมุน/เลื่อน อย่างเดียว:
   *  - ปลายไหล่ซ้าย/ขวา: เดินตามขอบบนของตัวคน (ไม่นับผม) ในแนวไหล่ ออกจากคอ จนขอบเริ่มชันลงเป็นแขน (ความชัน > 2)
   *    หรือสุดตัวคน — นิยามเดียวกับปลายไหล่ของเทมเพลต (templateAnchors) จึงจับคู่กันได้ ผมบังไหล่ = ใช้ค่าเดิม
   *  - คอ/ปก: เลื่อนตามแกนกลางคอจริง (เส้นตรงผ่านกึ่งกลางคอทุกแถว ต่อถึงระดับโคนคอ) — ระดับความสูงคงตามแนวไหล่ที่วัดได้
   *  - มุมชายเสื้อ: ขอบนอกของตัวคนที่แถวเดิมของมุมชายเสื้อ (ภาพครอปจนตัวคนชนขอบภาพ / ชายเสื้อนอกภาพ = ใช้ค่าเดิม)
   * จุดที่วัดไม่ได้ใช้ตำแหน่งจาก templateWarp(anchors, fit, {side}) (src "canon")
   * คืน { targets: [{x, y, k, src: "measured" | "canon"}] } เรียงตาม anchors
   */
```

## L1837: `const cx0 = face.chinX != null ? face.chinX : face.cx, mids = [];`

```js
// คอ: กึ่งกลางคอทุกแถวระหว่างใต้คางถึงเหนือโคนคอ -> เส้นตรง x = a + b·y ที่ระดับโคนคอ (คอ/ปกเลื่อนตามแนวนอน)
```

## L1848: `const st = 2, topAt = u => { for (let v = -fw * .6; v <= fw * 1.8; v += 1) { const p = img(u, v); if`

```js
// ปลายไหล่: ขอบบนในแนวไหล่ (u ออกจากคอ, v ลง) จนชันลงเป็นแขน (> 2) หรือสุดตัวคน; ผมอยู่ติดเหนือขอบบน = วัดไม่ได้ ใช้ค่าเดิม
```

## L1859: `for (const [k, sd] of /** @type {[string, number][]} */ ([["hl", -1], ["hr", 1]])) {`

```js
// มุมชายเสื้อ: ขอบนอกของตัวคนที่แถวเดิม (เดินจากแกนกลางลำตัวออกไป); ตัวคนชนขอบภาพ = ไม่รู้ความกว้างจริง ใช้ค่าเดิม
```

## L1868: `function fitFromTargets(T, canon = null) {`

```js
/** จากจุดยึด 3 จุด (chin = โคนคอ N, l/r = บนไหล่) -> {N, s, theta} (ใช้กับจุดที่ผู้ใช้ลาก) */
```

## L1875: `const WEAR = { k: .42, t: .7 };`

```js
/**
   * คอ (ชั้นหลังชุด) แบบรูปทรงเรขาคณิต: ทรงกระบอกจากใต้กราม (กึ่งกลางกราม) ลงไปกึ่งกลางคอเสื้อ (N) บานออกเป็นกล้ามเนื้อบ่าช่วงท้าย
   *  - ภายในรูปทรงเท่านั้น (ไม่มี "กล่อง" ผิวด้านข้างจากผล parsing ที่เป็นสี่เหลี่ยม/เงาฉาก)
   *  - ใช้ผิวคอจริงเฉพาะพิกเซลที่ parser บอกว่าเป็นคอ และสีใกล้ผิวหน้า (ในภาพสี: สี a*b* ใกล้; ความสว่างคลาดได้มากเพราะเงา)
   *    สร้อยคอ/เม็ดลูกปัด/ปกเสื้อเดิม (ไม่ใช่ผิว) ถูกแทนด้วยผิวที่สร้าง — ไม่มีเศษสร้อยค้างบนคอ
   *  - ผิวที่สร้าง: สีอ้างอิงรายแถวจากผิวคอจริง (หรือผิวหน้ามืดลงเมื่อไม่เห็นคอ) × เงาทรงกระบอก × เงาใต้คาง + grain
   * คืน { rgba, alpha, yb, lb, rb, yCollar }
   */
```

## L1883: `const WEAR = { k: .42, t: .7 };`

```js
// คอใต้หู (กล้ามเนื้อข้างคอ): ครึ่งความกว้าง = k × ระยะ P1–P15 (ระดับติ่งหู) เรียวลงสู่ขนาดคอปกติภายใน t × หน้า
```

## L1889: `const cxJaw = P && P.length >= 17 ? (P[3].x + P[13].x) / 2 * .5 + P[8].x * .5 : (face.chinX != null `

```js
// แกนคออยู่ใต้กะโหลก (กึ่งกลางระหว่างมุมกราม) ไม่ใช่ใต้ปลายคาง — หน้าหันข้าง คางเลื่อนไป แต่คอไม่เลื่อนตาม
```

## L1891: `const jx0 = P && P.length >= 17 ? Math.min(P[4].x, P[12].x) : -1e9, jx1 = P && P.length >= 17 ? Math`

```js
// ขอบบนของคอ: ใต้แนวกรามภายในช่วงกราม; นอกช่วงกราม (ใต้หู/หลังกราม) เริ่มที่ระดับคาง — ไม่มีแผ่นคอโผล่ข้างแก้ม/ใต้หู
```

## L1893: `const yLobe = P && P.length >= 17 ? Math.max(P[3].y, P[13].y) : face.chinY - fw * .12;`

```js
// นอกช่วงกราม (ใต้หู): คอข้างเริ่มที่ระดับติ่งหู — อยู่ใต้ศีรษะ (keep) จึงเห็นเฉพาะช่องระหว่างหู/ผมกับบ่า (เดิมเป็นฉากโผล่ หูเหมือนแผ่นห้อย)
```

## L1901: `const hairSide = sd => { if (!hair || !P || P.length < 17) return false; let c = 0, t = 0; const cxc`

```js
// ข้างที่ผมยาวบังข้างกราม: คอกว้างแบบเดิม (คอกว้างถึงใต้หูจะโผล่เป็นแผ่นเงาเข้มระหว่างปลายผมกับบ่า)
```

## L1906: `const c = cxJaw + clamp(fit.N.x - cxJaw, -fw * .12, fw * .12) * smooth(t);`

```js
// คอตั้งตรงเป็นหลัก: เลื่อนไปทางกลางคอเสื้อได้ไม่เกิน 0.12 หน้า (ไม่เป็นแถบคอเฉียงยาวเมื่อหน้าหันข้าง)
```

## L1907: `const c = cxJaw + clamp(fit.N.x - cxJaw, -fw * .12, fw * .12) * smooth(t);`

```js
// เรียวเล็กน้อยใต้คาง (0.9 เท่า) บานออกสู่บ่า — ไม่เป็นแท่งสี่เหลี่ยม
```

## L1910: `let h0 = h; if (wEar0 > h0) h0 += (wEar0 - h0) * (1 - smooth((y - yAng) / (fw * .4)));`

```js
// ช่วงบนใต้มุมกราม คอกว้างถึงใต้หู (กล้ามเนื้อข้างคอ) แล้วเรียวลงสู่ขนาดปกติภายใน 0.4 หน้า
```

## L1915: `const real = new Float32Array(n);`

```js
// ผิวคอจริงที่เชื่อได้: parser = คอ, สีใกล้ผิวหน้า, ไม่ใช่ผม
```

## L1923: `let s1 = 0, s2 = 0, sc = 0; for (let dy = -2; dy <= 2; dy += 2) for (let dx = -2; dx <= 2; dx += 2) `

```js
// ปกขาว/ฉากสว่างที่ทายเป็นคอ (สว่างกว่าผิวหน้ามาก) หรือสร้อยสีเข้ม (มืดกว่าผิวมาก) = ไม่ใช่ผิว
```

## L1924: `let s1 = 0, s2 = 0, sc = 0; for (let dy = -2; dy <= 2; dy += 2) for (let dx = -2; dx <= 2; dx += 2) `

```js
// ภาพขาวดำ: แยกด้วยสีไม่ได้ — ยอมให้มืดกว่าผิวหน้าน้อยกว่า (เสื้อ/ปกเดิมสีเข้มไม่ถูกนับเป็นคอจริง)
```

## L1925: `let s1 = 0, s2 = 0, sc = 0; for (let dy = -2; dy <= 2; dy += 2) for (let dx = -2; dx <= 2; dx += 2) `

```js
// ผิวเรียบ: ส่วนเบี่ยงเบนความสว่างเฉพาะที่ (5×5) ต่ำ — ผ้าทวีด/ลูกปัด/ลายเสื้อเดิม มีลายสูง ไม่ใช่ผิวคอ
```

## L1933: `const rows = yEnd - yS + 1, ref = [0, 1, 2].map(() => new Float32Array(rows)), wr = new Float32Array`

```js
// สีอ้างอิงรายแถว (ค่าเฉลี่ยผิวจริงในแถว เบลอตามแนวตั้ง); แถวที่ไม่เห็นคอใช้ค่าจากแถวที่ใกล้สุด
```

## L1942: `let low = null; {`

```js
// ไม่เห็นคอจริงเลย (คอเสื้อสูง/เทอร์เทิลเน็ก): ใช้สีผิวหน้าส่วนล่าง (แก้มล่าง/คาง) ของคนนั้นเอง — ไม่ใช่ค่าเฉลี่ยทั้งหน้าคูณมืด
```

## L1953: `for (let j = 0; j < rows; j++) if (!wr[j]) { const k = j > lastJ && lastJ >= 0 ? lastJ : j < firstJ `

```js
// แถวที่ไม่เห็นคอ: ใกล้แถวที่เห็น ใช้สีแถวนั้น; ห่างออกไป (> 0.1 หน้า) ไล่เข้าหาสีผิวหน้าส่วนล่าง — คอจริงที่เห็นเพียงแถบเล็กในเงา ไม่ลามเป็นทั้งแท่งคอสีเข้ม
```

## L1956: `for (let j = 0; j < rows; j++) {`

```js
// สีอ้างอิงต้องเป็นผิว: ดึง a*b* เข้าหาผิวหน้า, ความสว่างอยู่ในช่วง 0.55–1.02 เท่าผิวหน้า (กันคอเทา/ม่วง/ดำ)
```

## L1964: `if (!seeAny && low) for (let j = 0; j < rows; j++) { const q = labToRgb(...(() => { const L = rgbToL`

```js
// เห็นคอจริงเพียงแถบเล็ก (เงาเหนือคอเสื้อเต่า): ไม่ใช้สีแถบนั้นลามทั้งคอ — ใช้สีผิวหน้าส่วนล่างทุกแถว (เงา/ไล่แสงมาจาก cyl + chinSh)
```

## L1966: `const cx = face.chinX != null ? face.chinX : face.cx, dx0 = Math.max(0, Math.round(cx - fw * .4)), d`

```js
// ลายผิวจริง (ไม่ใช่สีเรียบ): รายละเอียดความถี่สูงของผิวช่วงคาง/แก้มล่าง (luma - ค่าเฉลี่ยเฉพาะที่) นำมาวางบนคอที่สร้าง
```

## L1977: `const cyl = seeAny ? .6 + .4 * Math.pow(Math.max(0, 1 - u * u), .45) : .74 + .26 * Math.pow(Math.max`

```js
// ทรงกระบอก: ข้างคอมืดลง; ใต้คางอยู่ในเงา (มากขึ้นเมื่อไม่เห็นคอจริงเลย)
```

## L1978: `const cyl = seeAny ? .6 + .4 * Math.pow(Math.max(0, 1 - u * u), .45) : .74 + .26 * Math.pow(Math.max`

```js
// ทรงกระบอก (ข้างคอมืดชัด) + เงาใต้กรามไล่ยาว + ลายผิวจริง — คอไม่เป็นแผ่นสีเรียบ
```

## L1979: `const cyl = seeAny ? .6 + .4 * Math.pow(Math.max(0, 1 - u * u), .45) : .74 + .26 * Math.pow(Math.max`

```js
// ไม่เห็นคอจริง: เงาข้างคอเบากว่า + ไล่ความสว่างตามแนวตั้ง (ใต้คางมืดกว่าเล็กน้อย สว่างขึ้นสู่คอเสื้อ) — ไม่เป็นแผ่นสีเข้มเรียบ
```

## L1992: `function removeStrayIslands(keepA, cover, W, H, minArea) {`

```js
/**
   * ลบเกาะเล็กที่หลุดจากตัว (เศษถุงมือ/วัตถุ/สีชุดเดิม): ก้อน 4-connected ของ keep (> .5) ที่ไม่ต่อกับก้อนใหญ่สุดของ "ตัวคนในผลลัพธ์"
   * (keep ∪ ชุด ∪ คอ) และเล็กกว่า minArea พิกเซล -> keep = 0 (แก้ในตัว) คืนจำนวนพิกเซลที่ลบ
   */
```

## L2011: `function fillNeckGaps(neck, keepA, frontA, W, H, face, yEnd, skinRGB = null, hairA = null, src = nul`

```js
/**
   * ปิดช่องฉากหลังระหว่างกราม/ผมกับคอเสื้อ: ในแถบจากคางถึงขอบบนชุด (|dx| < 0.65 หน้า) พิกเซลที่ไม่มีอะไรคลุม แต่มีสิ่งคลุมทั้งซ้ายและขวา
   * -> เติมเป็นคอ (สีเฉลี่ยของคอในแถวนั้น หรือผิวมืดลง = เงาในร่องคอเสื้อ) แก้ neck.rgba/alpha ในตัว คืนจำนวนพิกเซลที่เติม
   */
```

## L2016: `const fw = face.fw, cx = Math.round(face.chinX != null ? face.chinX : face.cx), y0 = Math.max(0, Mat`

```js
// เติมเฉพาะ "รู" 2 มิติที่ปิดล้อมในช่วงคอ (ฉากโผล่เป็นรอยบาก/ช่องเล็กระหว่างคอ-คาง-ปกเสื้อ) ที่ขอบส่วนใหญ่เป็นผิวคอ/หน้า
```

## L2017: `const fw = face.fw, cx = Math.round(face.chinX != null ? face.chinX : face.cx), y0 = Math.max(0, Mat`

```js
// ช่องที่มีผมเป็นขอบ (ฉากจริงระหว่างผมยาวกับคอ) หรือเปิดออกด้านข้าง ไม่เติม — เดิมเติมทีละแถวทำให้เกิดแถบน้ำตาลเป็นเส้น ๆ
```

## L2036: `const hairHole = eHair > eAll * .25;`

```js
// รูที่ผมยาวเป็นขอบด้านหนึ่ง (ระหว่างผมกับคอ ปิดด้วยชุดด้านล่าง): ในภาพจริงเป็นเงาคอ/ไหล่ ไม่ใช่ฉากสว่าง — เติมเป็นเงา
```

## L2039: `let sr = 0, sg = 0, sb = 0, sn = 0;`

```js
// สีเงา: ผิวคอเฉลี่ยรอบรู มืดลงเล็กน้อย
```

## L2043: `for (const k of comp) {`

```js
// รูข้างผม: ใช้พิกเซลจริงของภาพเดิม (คอ/ไหล่ในเงาจริง) ถ้าเป็นผิวหรือเงามืด — ไม่เป็นแผ่นสีเรียบ
```

## L2049: `if (hairHole && src) for (const k of comp) { const cx0 = k % bw + xa, cy0 = ((k / bw) | 0) + y0; for`

```js
// ขอบรู 2 พิกเซล (ขอบจางของผม/คอ) เติมด้วย — ไม่เหลือเส้นฉากบาง ๆ รอบส่วนที่เติม
```

## L2058: `function restoreNeckSides(neck, keepA, frontA, src, srcA, W, H, face, yEnd, hairA = null) {`

```js
/**
   * ข้างคอจริงจากภาพเดิม: ช่องฉากระหว่างคอ-หู/ผม-คอเสื้อ (ใต้ระดับติ่งหู ถึงคอเสื้อ) ที่ภาพเดิมเป็นตัวคน (alpha สูง) และเป็นผิว/เงามืด
   * เติมด้วยพิกเซลจริงของภาพเดิม (คอข้าง/เงาใต้หู) โดยงอกจากขอบคอ/ศีรษะออกไปไม่เกิน 0.3 หน้า — ไม่เป็นช่องฉากหรือหู "แผ่นห้อย"
   */
```

## L2068: `const ok = i => { if (srcA[i] < .85) return false; const r = src[i * 4], g = src[i * 4 + 1], b = src`

```js
// ผิว/เงาผิว (มืดแต่ยังอมแดง ไม่ใช่ดำ/เทาเป็นกลางของเสื้อคอเต่า) หรือผม — ตัวคนตาม matte เดิม
```

## L2080: `const r = Math.max(1, Math.round(fw * .012)), Mo = dilateR(erodeR(M, bw, bh, r), bw, bh, r);`

```js
// opening + ก้อนเล็ก: ไม่ทิ้งเส้นบาง/จุดกระจาย (ขอบผม ขอบเสื้อเดิม)
```

## L2087: `let under = 0; const up = Math.round(fw * .12);`

```js
// ต้อง "ห้อยใต้" ศีรษะ/คอ (มีหัว/คอ/ส่วนที่เติมเหนือขึ้นไปภายใน 0.12 หน้า) — เศษข้างคอเสื้อที่โผล่ขึ้นจากบ่า ไม่เติม
```

## L2095: `function hairShadow(hairA, W, H, fw, { dy = .03, r = .03, amount = .35 } = {}) {`

```js
/** เงาผมที่ตกลงบนชุด: เบลอ mask ผม แล้วเลื่อนลงตามทิศแสง */
```

## L2097: `let yTop = H; for (let i = 0; i < hairA.length; i++) if (hairA[i] > .01) { yTop = Math.floor(i / W);`

```js
// แถวบนสุดที่มีผม -> เบลอเฉพาะช่วงนั้นลงไป
```

## L2105: `function composeLayers({ w, h, bg, person, keepA, neck = null, back = null, front = null, under = nu`

```js
/**
   * รวมภาพตามลำดับชั้นของสตูดิโอจริง: ฉาก → ปกหลังคอ (back) → คอ (neck) → ชุด (front) → ศีรษะ+ผม (keep)
   *  person = สีตัวคน (ประมาณ foreground แล้ว), keepA = alpha ของศีรษะ+ผม, neck = {rgba, alpha}, back/front = RGBA ของชุดในพิกัดภาพ
   *  neckShade = เงาบนคอ (ใต้คาง + ขอบคอเสื้อ), gShade = เงาผมบนชุด, under = {rgba, alpha} ตัวคนเดิมใต้ชุด (เมื่อไม่ซ่อนเสื้อเดิม)
   * คืน { rgba, fgAlpha }
   */
```

## L2126: `function coverLayer(W, H, face, fit, { color = [43, 45, 51], light = { x: -.2 }, noise = 1.5, collar`

```js
/**
   * ชั้น "คอสูง" (แบบปิดรอยต่อคอ): ผ้าถักคอเต่าวางระหว่างคอกับตัวชุด (ทับคอที่สร้าง อยู่ใต้ตัวชุดและศีรษะ)
   * ขอบบนซ่อนอยู่ใต้แนวกราม 0.06 หน้า (ศีรษะวางทับ) กว้างถึงมุมกราม/ใต้หู แล้วเรียวลงสู่ช่องคอเสื้อ — ช่อง/บาก/เส้นตัดข้างกรามและใต้หู
   * กลายเป็นผ้าแทนฉากหรือคอที่สร้าง  (รอบ 10: ACCURACY.md §11 วัดผลแยก)
   *  color = [r,g,b] ของผ้า, light.x = ทิศแสงจากใบหน้า (-1..1), noise = grain เท่าภาพจริง
   * คืน { rgba, alpha } ขนาด W×H (ฟังก์ชันล้วน)
   */
```

## L2137: `const hwTop = clamp((half || fw * .29) * 1.12, fw * .28, fw * .36);`

```js
// กว้างเท่าคอ (ไม่ใช่เท่ากราม — ผ้ากว้างถึงกรามดูเป็นเฝือกคอ) ขอบบนไม่สูงกว่ามุมกราม (ไม่โผล่ข้างแก้ม/หู)
```

## L2151: `const dF = (y - fold) / (fw * .03), crease = dF > 0 && dF < 2.5 ? 1 - .18 * Math.exp(-dF * 1.2) : dF`

```js
// ขอบพับของคอเต่า: เส้นเงาใต้รอยพับ และขอบพับสว่างกว่าเล็กน้อย
```

## L2159: `function mergeCover(neck, cover, n) {`

```js
/** วางชั้น cover ทับชั้นคอ (คอที่สร้าง + ผ้า) — แก้ neck ในที่ (rgba/alpha) */
```

## L2164: `let CRC_T = null;`

```js
// ---------- ข้อมูลกำกับไฟล์ส่งออก (ป้าย "ภาพจำลองชุด") ----------
```

## L2171: `function pngWithText(bytes, entries) {`

```js
/**
   * แทรกข้อความลงไฟล์ PNG หลัง IHDR: entries = [[keyword, text], ...] — ข้อความ ASCII ใช้ tEXt, ข้อความอื่น (ไทย/จีน) ใช้ iTXt (UTF-8)
   * คืน Uint8Array ใหม่ (ไฟล์ที่ไม่ใช่ PNG คืนค่าเดิม)
   */
```

## L2180: `const data = ascii ? new Uint8Array([...kw, 0, ...tx]) : new Uint8Array([...kw, 0, 0, 0, 0, 0, ...tx`

```js
// iTXt: ไม่บีบอัด ไม่ระบุภาษา
```

## L2189: `function pngTexts(bytes) {`

```js
/** อ่านข้อความ tEXt/iTXt จาก PNG: คืน { keyword: text } */
```

## L2199: `function jpegWithComment(bytes, text) {`

```js
/** แทรกส่วน COM (ข้อความ ASCII) หลัง SOI ของไฟล์ JPEG */
```

## L2206: `function applyMatteEdits(alpha, edit) {`

```js
/** แก้ alpha ด้วยแปรง: edit > 0 = คืนตัวคน, < 0 = ลบ (ค่า -1..1) */
```

## L2213: `function brush(edit, w, h, cx, cy, r, value, hardness = .6) {`

```js
/** วาดแปรงวงกลมขอบนุ่มลง edit (value = +1 คืน, -1 ลบ) */
```

## L2222: `function labelComps(on, W, H) {`

```js
/**
   * เก็บกวาดเศษที่ matte ติดมาสำหรับภาพแบบไม่ใส่ชุด / รูปติดบัตร (round 11) — แก้ keep (0..1) ในตัว คืน { parse, islands, faint, mainFrac }
   *  1) parse (เฉพาะเมื่อส่ง pp — หน้าเว็บไม่ส่ง: บนภาพจริง 62 คน โมเดล 6 คลาสให้สูท/เสื้อสีเข้มเป็นฉาก ทำให้ลำตัวเป็นรู):
   *     ส่วนที่ matte ว่าเป็นคน แต่โมเดลแยกส่วน (pp = ความน่าจะเป็นว่าเป็นคน จาก parsePersonProb) มั่นใจว่าเป็นฉาก (< 0.12)
   *     นอกวงศีรษะและไม่ใช่ผม — ธง เก้าอี้ ฉากที่ต่อกับตัว — เฉพาะก้อนที่หนา (หดขอบ r แล้วยังเหลือ ≥ 0.03 หน้า²) ไม่แตะขอบตัวคนบาง ๆ
   *  2) islands: ก้อนที่ไม่ต่อกับตัวหลัก เล็กกว่า 35% ของตัวหลัก (เดิม: < 0.15 หน้า²)
   *  3) faint: เส้น/เงาจาง (keep < 0.5) ที่อยู่ห่างจากตัวหลักเกิน r — เส้นขอบลอย ๆ ที่ removeStrayIslands ไม่เห็น
   *  mainFrac = พื้นที่ตัวหลัก / ภาพ (ต่ำมาก = ตัดพื้นหลังล้มเหลว ผู้เรียกตัดสินใจเอง)
   */
```

## L2231: `function labelComps(on, W, H) {`

```js
/** ติดป้ายก้อน 4 ทิศของมาสก์ 0/1 (เร็ว: สแต็ก Int32Array ไม่สร้างอาร์เรย์ต่อพิกเซล) -> { lab, sizes } */
```

## L2249: `const f = Math.max(1, Math.ceil(Math.max(W, H) / 400)), w = Math.ceil(W / f), h = Math.ceil(H / f), `

```js
// ตัดสินบนกริดหยาบ (ด้านยาว ≤ 400 ช่อง) แล้วใช้กับทุกพิกเซล — เร็วพอสำหรับภาพทำงาน ~1.2 MP (แคชใน studio.js safeKeep)
```

## L2264: `const on = new Uint8Array(m); for (let c = 0; c < m; c++) on[c] = kMax[c] > .5 && !(rm && rm[c] && p`

```js
// ก้อนหลัก (มีใบหน้า) + ก้อนใหญ่ ≥ 35% ของก้อนหลัก; ที่เหลือที่อยู่ห่างก้อนเหล่านี้เกิน 2r ช่อง = เศษ/เส้นจาง
```
