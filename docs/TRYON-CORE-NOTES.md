# lensiq-tryon-core.js: notes

The comments of `lensiq-tryon-core.js` moved here word for word (same method as tools/move-comments.mjs; JSDoc type comments and tool
directives stay in the file) so that every page that loads the file carries 7234 bytes less (docs/SPEED.md, S1 headroom,
owner entry 93). No code changed: the file parses to the same syntax tree before and after (acorn, positions dropped; checked
before writing and by tests/unit/headroom-1207.test.js). Each note gives its line in the file before the move and the code it
describes (the code on the same line, or the next code line). New notes for the file go here too.

## L1: `(function (root) {`

```js
/* lensiq-tryon-core.js — Try-On MVP, pure geometry + drawing helpers for tryon.html (docs/TRYON-DESIGN.md T4 subset).
 * Browser: window.LQTryOn · Node: module.exports (tests/unit/tryon-core.test.js).
 *
 * Everything runs on the device. Face-anchored items (glasses, hats, earrings, necklaces) attach to the MediaPipe Face
 * Landmarker 478-point mesh (Face Mesh V2, Apache-2.0, vendored without the facial-movement model:
 * vendor/models/face-landmarker/README.txt). Only these points are read: 33 / 263 (outer eye corners), 127 / 356 (temples),
 * 234 / 454 (face sides, at the ears), 10 (forehead), 152 (chin). No expression, identity or emotion is computed.
 * Pose-anchored garments (owner decision 2026-11-18; front view, one person): MediaPipe Pose Landmarker lite (BlazePose
 * GHUM 3D, Apache-2.0, vendor/models/pose-landmarker/README.txt) gives 33 joint points; bodyAnchors turns the shoulders,
 * hips, knees and ankles into the body OUTLINE points a garment hangs on (neck base, shoulder tips, waist, hip outline,
 * crotch, knee and ankle outline), garmentTargets maps a garment's own anchor points onto them per category (tops /
 * outerwear: hem on the hip line; dresses / skirts: hem on the knee line; trousers: waist, crotch, ankles), and
 * studio-core templateWarpTo + warpRGBA warps the cut-out. Only positions are read: no identity, no size in centimetres,
 * no depth. When the pose engine cannot run, tops fall back to the selfie-mask fit of the studio (item 24).
 * Measured on a synthetic set only (tests/unit/fixtures/tryon-pose-set.js, docs/TRYON-POSE-RESULTS.md).
 *
 *   CATEGORIES               [{id, anchor}] — the same list as backend/src/tryon.js (no underwear / swimwear values)
 *   faceAnchors(pts, W, H)   -> {eyeL, eyeR, mid, roll, templeW, faceW, faceH, forehead, chin, earL, earR, down} | null
 *   place(cat, A, {aspect})  -> {cat, x, y, w, h, rot} (glasses: centre; hats: bottom centre; necklaces: top centre)
 *                               earrings -> [left, right] (top centre of each)
 *   faceForStudio(A)         -> {cx, chinX, chinY, fw, eyeY} for studio-core
 *   MARK / stamp(ctx, W, H)  the preview mark burned into every snapshot
 *   DEMO + drawDemo(kind, colour) built-in drawn demo items (no photo of anything or anyone)
 *   poseFor(poses)           the ONE person's 33 pose points, or null with no person or more than one
 *   bodyAnchors(lms, W, H)   -> {ok, B, across, down, has, neck, shoulderL/R, waistL/R, hipL/R, crotch, knee*, ankle*}
 *                               or {ok: false, reason: "shoulders" | "hips" | "side"}; L / R = image left / right
 *   missingFor(cat, body)    first body part the category needs that is not in the picture (POSE_NEEDS), or null
 *   garmentTargets(cat, body, anchors) -> {ok, targets: [{k, x, y}] in the order of anchors} | {ok: false, reason}
 *   garmentAnchorsFromAlpha(cat, alpha, w, h, SC) anchor points of a cut-out (tops etc.: SC.templateAnchors)
 *   demoGarment(kind) / rasterGarment(g) drawn demo garments as polygons (browser and Node) and their RGBA pixels
 */
```

## L54: `function place(cat, A, { aspect = null } = {}) {`

```js
/** Placement of one item on the face; aspect = item height / width (the item's own image or drawing). */
```

## L68: `const faceForStudio = A => ({ cx: A.mid.x, chinX: A.chin.x, chinY: A.chin.y, fw: A.faceW, eyeY: A.mi`

```js
/** face object for studio-core (measureShoulders / personTargets) */
```

## L72: `function stamp(ctx, W, H) {`

```js
/** Burns the preview mark into a snapshot: a dark band along the bottom edge with the mark in three languages. */
```

## L84: `const DEMO = [`

```js
/* ---------- built-in demo items: simple drawings (no photo), used when no shop catalogue is reachable ---------- */
```

## L97: `function drawDemo(kind, colour) {`

```js
/** Draws a demo item on a new canvas (browser only). Returns the canvas; anchors for tops come from SC.templateAnchors. */
```

## L120: `x.globalCompositeOperation = "source-atop"; x.fillStyle = "rgba(0,0,0,.12)";`

```js
// a little shading so the drape direction reads (inside the shape only)
```

## L128: `const GARMENTS = {`

```js
/* ---------- pose-anchored garments (front view, one person) ---------- */
```

## L129: `const GARMENTS = {`

```js
/** demo garment shapes: polygons in the garment's own pixels; skirts / trousers carry their anchors by construction */
```

## L139: `trousers: { category: "trousers", w: 320, h: 610, polys: [[[60, 10], [260, 10], [280, 600], [185, 60`

```js
// trousers: the inseams open from the crotch in a short curve, then run almost straight down to the hems
```

## L145: `function demoGarment(kind) {`

```js
/** {kind, category, w, h, polys, shade, anchors?} of a demo garment, or null */
```

## L158: `function rasterGarment(g, colour = "#808080") {`

```js
/** RGBA pixels (Uint8ClampedArray) of a demo garment, 2 x 2 samples per pixel; colour "#rrggbb" (default mid grey) */
```

## L173: `const poseFor = poses => (Array.isArray(poses) && poses.length === 1 && Array.isArray(poses[0]) ? po`

```js
/** the ONE person's points; nothing with no person or with more than one (the model card: single person only) */
```

## L175: `function bodyAnchors(lms, W, H) {`

```js
/**
   * Body outline points from the 33 pose joints (front view). Offsets in units of the shoulder-joint distance s and the
   * torso length T (shoulder centre to hip centre), fixed before measuring (mid-points of adult front-view proportions):
   * neck base 0.06 s above the shoulder line; shoulder tips 0.16 s out and 0.04 s up from each joint; hip outline half-width
   * 1.55 x half the hip-joint distance; natural waist at 0.64 T, half-width 0.82 x the hip outline; crotch 0.35 s below the
   * hip centre; knee outline 0.11 s out / 0.09 s in, ankle outline 0.06 s out / 0.05 s in from the joint.
   * A point counts when its visibility is at least 0.5 and it lies in the picture. Left / right = image left / right
   * (sorted across the body), so a mirrored selfie works the same. Side view (s / T < 0.45): refused.
   */
```

## L220: `const missingFor = (cat, body) => ((POSE_NEEDS[cat] || []).find(n => !(body && body.has && body.has[`

```js
/** first body part a category needs that the picture does not show, or null */
```

## L222: `function garmentTargets(cat, body, anchors) {`

```js
/**
   * Garment anchor points (in the garment picture) -> target points on the body, same order as anchors.
   *  tops / outerwear: neck, collar (cl / cr, from their canon u / v), shoulder tips l / r, hem hl / hr on the hip line,
   *    hem half-width = max(hip outline, B / 2 x the garment's hem / shoulder width)  (a boxy top keeps its width)
   *  dresses: as tops, hem on the knee line, half-width = max(knee outline, hip outline, B / 2 x hem / shoulder width)
   *  skirts: wl / wr on the waist outline; hem on the knee line, half-width = max(knee, hip, waist half x hem / waist width)
   *  trousers: wl / wr waist, c crotch, hlo / hli / hri / hro the ankle outline points
   * The length shown is the category's line (hip, knee, ankle), not the item's real length.
   */
```

## L266: `function garmentAnchorsFromAlpha(cat, alpha, w, h, SC) {`

```js
/**
   * Anchor points of a garment cut-out from its alpha (0..1, w x h). tops / outerwear / dresses: SC.templateAnchors.
   * skirts: waistband ends (top row) and hem ends (bottom row). trousers: waistband ends, the four hem edges of the two legs
   * (bottom row) and the crotch (where the inner edges of the legs, followed upwards as straight lines, meet). null when the
   * cut-out has no such shape.
   */
```

## L287: `const A = (x, y) => (x < 0 || x >= w ? 0 : alpha[y * w + x]);`

```js
// inner edges of the two legs, sub-pixel (from the alpha next to the edge), in every row of the legs; a straight line
```

## L288: `const A = (x, y) => (x < 0 || x >= w ? 0 : alpha[y * w + x]);`

```js
// through each (least squares) and the crotch where the two lines meet (the legs meet at a small angle, so single rows
```

## L289: `const A = (x, y) => (x < 0 || x >= w ? 0 : alpha[y * w + x]);`

```js
// would be too coarse)
```

## L305: `const g0 = legs(runs(yg));`

```js
// default: the top of the gap (a crotch that opens in a curve); the meeting point of the two lines only when it lies just
```

## L306: `const g0 = legs(runs(yg));`

```js
// above that row (a sharp, narrow V, where the first open row is too coarse)
```

## L317: `const DRAWABLE = ["glasses", "hats", "earrings", "necklaces", "tops", "outerwear", "dresses", "skirt`

```js
/** categories this page can draw (skirts / trousers since 2026-11-18: lower-body anchors from the pose) */
```

## L319: `const anchorsFor = (faces, W, H) => (Array.isArray(faces) && faces.length === 1 ? faceAnchors(faces[`

```js
/** anchors of the ONE face in the picture; with no face or more than one face nothing is drawn (null) */
```

## L321: `const formStatus = (selected, current) => (selected && selected !== current ? String(selected) : und`

```js
/** back-office form: the status to send — the chosen one, or undefined when empty or unchanged (never "") */
```

## L323: `function parseBaht(v) {`

```js
/** "1,200.50" baht -> 120050 satang; "" -> null; anything else (letters, minus, 3 decimals, symbols) -> NaN */
```
