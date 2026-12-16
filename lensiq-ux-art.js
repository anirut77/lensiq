/* lensiq-ux-art.js — UX round slot S10 (owner entries 113-117, addendum 2 "IMAGES"): the owner's images on the fortune pages,
 * behind the ONE UX switch of owner entry 113 (window.LQUX.on(), lensiq-config.js / lensiq-ux.js).
 *
 * Loaded only when the switch is on: no page names this file; lensiq-ux.js (S1) appends it from its MODULES list, and
 * lensiq-config.js loads lensiq-ux.js only when LQUX.on() is true. Switch OFF = this file is never fetched and no file under
 * art/ux/ is asked for. If it runs anyway while LQUX.on() is false it only defines window.LQArt (pure functions).
 *
 * Images: tools/ux-images.py encodes ux/images-in/<CODE>.png into art/ux/<name>-<step>.<avif|webp|png|jpg> + manifest.json;
 * tools/ux-image-status.py checks each original (size / alpha / outline), writes the Thai status report and rewrites the WIRED
 * block below (only codes that pass, have a placement and are approved). Tarot faces T (owner entry 123, approved 2026-12-13)
 * never enter WIRED: they go to the DECK block, which only the deck module of slot S10c uses, through face() / faceSet().
 * Every picture is decorative (alt "", aria-hidden), lazy, AVIF / WebP with a PNG (<= 192 px) or JPEG fallback; a code that
 * is not wired keeps today's emoji / CSS art. Readings stay byte-identical: nothing here reads or writes a reading, a seed,
 * a text or the share card; it only adds <picture> elements next to existing icons and CSS backgrounds.
 *
 * Placements (fortune pages, <html class="lq-ft">):
 *   fortune.html (hub) — by default (owner decision 132-5: art/ux is on the TEST site only and the locked S7 test X2, relock2,
 *     accepts its hub codes); ?art=0 (or localStorage "lq-ux-art" = "0") turns it off there: the mascot welcome pose P01 on
 *     the hub, topic tiles P02-P09, science cards and sheet links
 *     S01-S18, daily card back B04
 *   every other fortune page — ritual (S2 dialog.lqr): the mascot P10 (cards) / P11 (other), card backs B04, background B01;
 *     result frame (S3 .lqux-energy): P12; zodiac.html year picker: Z01-Z12
 *   crisis / calm state and print: pictures hidden, the old icons come back
 * Image set 4 (slot S10f, owner entries 126-127; tables APP / LOOK / FACE / BROW / DAY / BUDDHA / SIAMSI, boxes PLACE4):
 *   system pages (no lq-ft) and planner.html — the page title (first h1) gets its app icon AP01-AP36; the cards of the
 *     cat-*.html pages (article.cat-tool) get the icon of the page they open. A page with no such target is left alone (no
 *     element, no style, no listener, no observer: S10 I7 "B2B page: nothing" still holds there)
 *   faceread.html — look cards LK01-LK28 over the SVG of lensiq-look-art.js (the SVG is hidden only once the picture has
 *     loaded, and comes back on error / crisis / print); face shape FS1-FS5 beside the element shape text; brow type
 *     EB1 EB2 EB3 EB5 EB6 in the brow row of the features table (EB4 = thick brows: no measured type, no placement)
 *   tarot.html#siamsee — stage background SM4 (under a dark veil), the mascot SM1 (before the draw) / SM2 (stick fallen),
 *     SM3 at the head of the result
 *   horoscope.html — the day deity DY1-DY8 replaces the letter dot of the hero (day from the hero colour = HSKB.days hex);
 *     the Buddha image of the birth day BD1-BD8 (owner entry 127, respectful placement only) sits beside the existing
 *     buddha / buddhaNote text of the Thai tab (#pn-th), whole (object-fit contain), no radius, no overlay, never a
 *     background, never on a share card (the share canvas of horoscope.js is not touched)
 *   a code that is not wired (failed check, not landed) keeps today's dot / SVG / nothing
 * B2B category heroes (slot S15, owner entry 132.7): the seven cat-*.html pages (main.cat[data-cat]) get their hero G05-G11 at
 *   the top of the page hero (section.pd-hero, before the eyebrow): whole picture (contain, 16:9 box, no crop), lazy,
 *   decorative (alt "", aria-hidden: the page heading names the category), hidden in crisis / calm / print like every picture
 * Mascot animations (slot S17, owner entries 130 + 134; table ANIM, written by tools/ux-images.py --anim): one small animated
 *   WebP per state (128 px, finite loop count), played as the background of the mascot <picture> that is already there, ONLY
 *   while its state lasts, and asked for only when that state starts: ritual step art (dialog.lqr) glow = think AN04, cards =
 *   shuffle AN03, tiles / grid = think AN04, open = cheer AN02 (ANIM_STEP; cup / stick / card stay still: no usable siamsi
 *   file); the hub mascot waves once, AN05 (fortune.html, only with an explicit ?art=1 / stored "1": the locked S7 e2e X2
 *   accepts only the hub codes P01-P09 / S01-S18 / B04 on the default hub). The still pose stays underneath and is
 *   hidden only once the animation has loaded; it comes back after animMs(), on the next step, when the tab is hidden, with
 *   reduced motion (never animated), in crisis / calm and in print. Decorative like the picture it sits on (aria-hidden).
 * Tests: tests/unit/ux-s10-images-1213.test.js, tests/unit/ux-s10f-art4-1213.test.js. Status: ~/Desktop/LENSIQ-review/ux/IMAGE-STATUS-TH.md (tools/ux-image-status.py). */
(function (root) {
  "use strict";
  var W = /** @type {any} */ (root);
  var D = /** @type {Document|null} */ (typeof document !== "undefined" ? document : null);

  /* code: [name, size steps (px, longest side), fallback format] — written by tools/ux-image-status.py --wire */
  /* WIRED:BEGIN (generated from art/ux/manifest.json; do not edit by hand) */
  var WIRED = {
    AP01: ["lensiq-app-ap01", [64, 128], "jpg"],
    AP02: ["lensiq-app-ap02", [64, 128], "jpg"],
    AP03: ["lensiq-app-ap03", [64, 128], "jpg"],
    AP04: ["lensiq-app-ap04", [64, 128], "jpg"],
    AP05: ["lensiq-app-ap05", [64, 128], "jpg"],
    AP06: ["lensiq-app-ap06", [64, 128], "jpg"],
    AP07: ["lensiq-app-ap07", [64, 128], "jpg"],
    AP08: ["lensiq-app-ap08", [64, 128], "jpg"],
    AP09: ["lensiq-app-ap09", [64, 128], "jpg"],
    AP10: ["lensiq-app-ap10", [64, 128], "jpg"],
    AP11: ["lensiq-app-ap11", [64, 128], "jpg"],
    AP12: ["lensiq-app-ap12", [64, 128], "jpg"],
    AP13: ["lensiq-app-ap13", [64, 128], "jpg"],
    AP14: ["lensiq-app-ap14", [64, 128], "jpg"],
    AP15: ["lensiq-app-ap15", [64, 128], "jpg"],
    AP16: ["lensiq-app-ap16", [64, 128], "jpg"],
    AP17: ["lensiq-app-ap17", [64, 128], "jpg"],
    AP18: ["lensiq-app-ap18", [64, 128], "jpg"],
    AP19: ["lensiq-app-ap19", [64, 128], "jpg"],
    AP20: ["lensiq-app-ap20", [64, 128], "jpg"],
    AP21: ["lensiq-app-ap21", [64, 128], "jpg"],
    AP22: ["lensiq-app-ap22", [64, 128], "jpg"],
    AP23: ["lensiq-app-ap23", [64, 128], "jpg"],
    AP24: ["lensiq-app-ap24", [64, 128], "jpg"],
    AP25: ["lensiq-app-ap25", [64, 128], "jpg"],
    AP26: ["lensiq-app-ap26", [64, 128], "jpg"],
    AP27: ["lensiq-app-ap27", [64, 128], "jpg"],
    AP28: ["lensiq-app-ap28", [64, 128], "jpg"],
    AP29: ["lensiq-app-ap29", [64, 128], "jpg"],
    AP30: ["lensiq-app-ap30", [64, 128], "jpg"],
    AP31: ["lensiq-app-ap31", [64, 128], "jpg"],
    AP32: ["lensiq-app-ap32", [64, 128], "jpg"],
    AP33: ["lensiq-app-ap33", [64, 128], "jpg"],
    AP34: ["lensiq-app-ap34", [64, 128], "jpg"],
    AP35: ["lensiq-app-ap35", [64, 128], "jpg"],
    AP36: ["lensiq-app-ap36", [64, 128], "jpg"],
    B01: ["fakduang-bg-b01", [540, 1080], "jpg"],
    B04: ["fakduang-bg-b04", [540, 1080], "jpg"],
    BD1: ["fakduang-buddha-bd1", [160, 320], "jpg"],
    BD2: ["fakduang-buddha-bd2", [160, 320], "jpg"],
    BD3: ["fakduang-buddha-bd3", [160, 320], "jpg"],
    BD4: ["fakduang-buddha-bd4", [160, 320], "jpg"],
    BD5: ["fakduang-buddha-bd5", [160, 320], "jpg"],
    BD6: ["fakduang-buddha-bd6", [160, 320], "jpg"],
    BD7: ["fakduang-buddha-bd7", [160, 320], "jpg"],
    BD8: ["fakduang-buddha-bd8", [160, 320], "jpg"],
    DY1: ["fakduang-deity-dy1", [160, 320], "jpg"],
    DY2: ["fakduang-deity-dy2", [160, 320], "jpg"],
    DY3: ["fakduang-deity-dy3", [160, 320], "jpg"],
    DY4: ["fakduang-deity-dy4", [160, 320], "jpg"],
    DY5: ["fakduang-deity-dy5", [160, 320], "jpg"],
    DY6: ["fakduang-deity-dy6", [160, 320], "jpg"],
    DY7: ["fakduang-deity-dy7", [160, 320], "jpg"],
    DY8: ["fakduang-deity-dy8", [160, 320], "jpg"],
    EB1: ["fakduang-brow-eb1", [128, 256], "jpg"],
    EB2: ["fakduang-brow-eb2", [128, 256], "jpg"],
    EB3: ["fakduang-brow-eb3", [128, 256], "jpg"],
    EB5: ["fakduang-brow-eb5", [128, 256], "jpg"],
    EB6: ["fakduang-brow-eb6", [128, 256], "jpg"],
    FS1: ["fakduang-face-fs1", [160, 320], "jpg"],
    FS2: ["fakduang-face-fs2", [160, 320], "jpg"],
    FS3: ["fakduang-face-fs3", [160, 320], "jpg"],
    FS4: ["fakduang-face-fs4", [160, 320], "jpg"],
    FS5: ["fakduang-face-fs5", [160, 320], "jpg"],
    G05: ["lensiq-cat-g05", [540, 1080], "jpg"],
    G06: ["lensiq-cat-g06", [540, 1080], "jpg"],
    G07: ["lensiq-cat-g07", [540, 1080], "jpg"],
    G08: ["lensiq-cat-g08", [540, 1080], "jpg"],
    G09: ["lensiq-cat-g09", [540, 1080], "jpg"],
    G10: ["lensiq-cat-g10", [540, 1080], "jpg"],
    G11: ["lensiq-cat-g11", [540, 1080], "jpg"],
    LK01: ["lensiq-look-lk01", [128, 256], "jpg"],
    LK02: ["lensiq-look-lk02", [128, 256], "jpg"],
    LK03: ["lensiq-look-lk03", [128, 256], "jpg"],
    LK04: ["lensiq-look-lk04", [128, 256], "jpg"],
    LK05: ["lensiq-look-lk05", [128, 256], "jpg"],
    LK06: ["lensiq-look-lk06", [128, 256], "jpg"],
    LK07: ["lensiq-look-lk07", [128, 256], "jpg"],
    LK08: ["lensiq-look-lk08", [128, 256], "jpg"],
    LK09: ["lensiq-look-lk09", [128, 256], "jpg"],
    LK10: ["lensiq-look-lk10", [128, 256], "jpg"],
    LK11: ["lensiq-look-lk11", [128, 256], "jpg"],
    LK12: ["lensiq-look-lk12", [128, 256], "jpg"],
    LK13: ["lensiq-look-lk13", [128, 256], "jpg"],
    LK14: ["lensiq-look-lk14", [128, 256], "jpg"],
    LK15: ["lensiq-look-lk15", [128, 256], "jpg"],
    LK16: ["lensiq-look-lk16", [128, 256], "jpg"],
    LK17: ["lensiq-look-lk17", [128, 256], "jpg"],
    LK18: ["lensiq-look-lk18", [128, 256], "jpg"],
    LK19: ["lensiq-look-lk19", [128, 256], "jpg"],
    LK20: ["lensiq-look-lk20", [128, 256], "jpg"],
    LK21: ["lensiq-look-lk21", [128, 256], "jpg"],
    LK22: ["lensiq-look-lk22", [128, 256], "jpg"],
    LK23: ["lensiq-look-lk23", [128, 256], "jpg"],
    LK24: ["lensiq-look-lk24", [128, 256], "jpg"],
    LK25: ["lensiq-look-lk25", [128, 256], "jpg"],
    LK26: ["lensiq-look-lk26", [128, 256], "jpg"],
    LK27: ["lensiq-look-lk27", [128, 256], "jpg"],
    LK28: ["lensiq-look-lk28", [128, 256], "jpg"],
    P01: ["mor-hoo-p01", [64, 192, 512], "png"],
    P02: ["mor-hoo-p02", [64, 192, 512], "png"],
    P03: ["mor-hoo-p03", [64, 192, 512], "png"],
    P04: ["mor-hoo-p04", [64, 192, 512], "png"],
    P05: ["mor-hoo-p05", [64, 192, 512], "png"],
    P06: ["mor-hoo-p06", [64, 192, 512], "png"],
    P07: ["mor-hoo-p07", [64, 192, 512], "png"],
    P08: ["mor-hoo-p08", [64, 192, 512], "png"],
    P09: ["mor-hoo-p09", [64, 192, 512], "png"],
    P10: ["mor-hoo-p10", [64, 192, 512], "png"],
    P11: ["mor-hoo-p11", [64, 192, 512], "png"],
    P12: ["mor-hoo-p12", [64, 192, 512], "png"],
    P13: ["mor-hoo-p13", [64, 192, 512], "png"],
    P14: ["mor-hoo-p14", [64, 192, 512], "png"],
    R01: ["fakduang-sign-r01", [64, 192], "png"],
    R02: ["fakduang-sign-r02", [64, 192], "png"],
    R03: ["fakduang-sign-r03", [64, 192], "png"],
    R04: ["fakduang-sign-r04", [64, 192], "png"],
    R05: ["fakduang-sign-r05", [64, 192], "png"],
    R06: ["fakduang-sign-r06", [64, 192], "png"],
    R07: ["fakduang-sign-r07", [64, 192], "png"],
    R08: ["fakduang-sign-r08", [64, 192], "png"],
    R09: ["fakduang-sign-r09", [64, 192], "png"],
    R10: ["fakduang-sign-r10", [64, 192], "png"],
    R11: ["fakduang-sign-r11", [64, 192], "png"],
    R12: ["fakduang-sign-r12", [64, 192], "png"],
    S01: ["fakduang-sci-s01", [64, 192, 512], "png"],
    S02: ["fakduang-sci-s02", [64, 192, 512], "png"],
    S03: ["fakduang-sci-s03", [64, 192, 512], "png"],
    S04: ["fakduang-sci-s04", [64, 192, 512], "png"],
    S05: ["fakduang-sci-s05", [64, 192, 512], "png"],
    S06: ["fakduang-sci-s06", [64, 192, 512], "png"],
    S07: ["fakduang-sci-s07", [64, 192, 512], "png"],
    S08: ["fakduang-sci-s08", [64, 192, 512], "png"],
    S09: ["fakduang-sci-s09", [64, 192, 512], "png"],
    S10: ["fakduang-sci-s10", [64, 192, 512], "png"],
    S11: ["fakduang-sci-s11", [64, 192, 512], "png"],
    S12: ["fakduang-sci-s12", [64, 192, 512], "png"],
    S13: ["fakduang-sci-s13", [64, 192, 512], "png"],
    S14: ["fakduang-sci-s14", [64, 192, 512], "png"],
    S15: ["fakduang-sci-s15", [64, 192, 512], "png"],
    S16: ["fakduang-sci-s16", [64, 192, 512], "png"],
    S17: ["fakduang-sci-s17", [64, 192, 512], "png"],
    S18: ["fakduang-sci-s18", [64, 192, 512], "png"],
    SM1: ["fakduang-siamsi-sm1", [128, 256], "png"],
    SM2: ["fakduang-siamsi-sm2", [128, 256], "png"],
    SM3: ["fakduang-siamsi-sm3", [128, 256], "png"],
    SM4: ["fakduang-siamsi-sm4", [960], "jpg"],
    Z01: ["fakduang-zodiac-z01", [64, 192], "png"],
    Z02: ["fakduang-zodiac-z02", [64, 192], "png"],
    Z03: ["fakduang-zodiac-z03", [64, 192], "png"],
    Z04: ["fakduang-zodiac-z04", [64, 192], "png"],
    Z05: ["fakduang-zodiac-z05", [64, 192], "png"],
    Z06: ["fakduang-zodiac-z06", [64, 192], "png"],
    Z07: ["fakduang-zodiac-z07", [64, 192], "png"],
    Z08: ["fakduang-zodiac-z08", [64, 192], "png"],
    Z09: ["fakduang-zodiac-z09", [64, 192], "png"],
    Z10: ["fakduang-zodiac-z10", [64, 192], "png"],
    Z11: ["fakduang-zodiac-z11", [64, 192], "png"],
    Z12: ["fakduang-zodiac-z12", [64, 192], "png"]
  };
  /* WIRED:END */

  /* tarot faces of our own deck — code: [name, size steps (px, longest side), fallback format, widths (px) of the steps];
   * written by tools/ux-image-status.py --wire; used only by the deck module of slot S10c (this file never shows a face) */
  /* DECK:BEGIN (generated from art/ux/manifest.json; do not edit by hand) */
  var DECK = {
    T00: ["fakduang-tarot-t00", [240, 480], "jpg", [144, 288]],
    T01: ["fakduang-tarot-t01", [240, 480], "jpg", [144, 288]],
    T02: ["fakduang-tarot-t02", [240, 480], "jpg", [144, 288]],
    T03: ["fakduang-tarot-t03", [240, 480], "jpg", [144, 288]],
    T04: ["fakduang-tarot-t04", [240, 480], "jpg", [144, 288]],
    T05: ["fakduang-tarot-t05", [240, 480], "jpg", [144, 288]],
    T06: ["fakduang-tarot-t06", [240, 480], "jpg", [144, 288]],
    T07: ["fakduang-tarot-t07", [240, 480], "jpg", [144, 288]],
    T08: ["fakduang-tarot-t08", [240, 480], "jpg", [144, 288]],
    T09: ["fakduang-tarot-t09", [240, 480], "jpg", [144, 288]],
    T10: ["fakduang-tarot-t10", [240, 480], "jpg", [144, 288]],
    T11: ["fakduang-tarot-t11", [240, 480], "jpg", [144, 288]],
    T12: ["fakduang-tarot-t12", [240, 480], "jpg", [144, 288]],
    T13: ["fakduang-tarot-t13", [240, 480], "jpg", [144, 288]],
    T14: ["fakduang-tarot-t14", [240, 480], "jpg", [144, 288]],
    T15: ["fakduang-tarot-t15", [240, 480], "jpg", [144, 288]],
    T16: ["fakduang-tarot-t16", [240, 480], "jpg", [144, 288]],
    T17: ["fakduang-tarot-t17", [240, 480], "jpg", [144, 288]],
    T18: ["fakduang-tarot-t18", [240, 480], "jpg", [144, 288]],
    T19: ["fakduang-tarot-t19", [240, 480], "jpg", [144, 288]],
    T20: ["fakduang-tarot-t20", [240, 480], "jpg", [144, 288]],
    T21: ["fakduang-tarot-t21", [240, 480], "jpg", [144, 288]],
    TC01: ["fakduang-tarot-tc01", [240, 480], "jpg", [144, 288]],
    TC02: ["fakduang-tarot-tc02", [240, 480], "jpg", [144, 288]],
    TC03: ["fakduang-tarot-tc03", [240, 480], "jpg", [144, 288]],
    TC04: ["fakduang-tarot-tc04", [240, 480], "jpg", [144, 288]],
    TC05: ["fakduang-tarot-tc05", [240, 480], "jpg", [144, 288]],
    TC06: ["fakduang-tarot-tc06", [240, 480], "jpg", [144, 288]],
    TC07: ["fakduang-tarot-tc07", [240, 480], "jpg", [144, 288]],
    TC08: ["fakduang-tarot-tc08", [240, 480], "jpg", [144, 288]],
    TC09: ["fakduang-tarot-tc09", [240, 480], "jpg", [144, 288]],
    TC10: ["fakduang-tarot-tc10", [240, 480], "jpg", [144, 288]],
    TC11: ["fakduang-tarot-tc11", [240, 480], "jpg", [144, 288]],
    TC12: ["fakduang-tarot-tc12", [240, 480], "jpg", [144, 288]],
    TC13: ["fakduang-tarot-tc13", [240, 480], "jpg", [144, 288]],
    TC14: ["fakduang-tarot-tc14", [240, 480], "jpg", [144, 288]],
    TP01: ["fakduang-tarot-tp01", [240, 480], "jpg", [144, 288]],
    TP02: ["fakduang-tarot-tp02", [240, 480], "jpg", [144, 288]],
    TP03: ["fakduang-tarot-tp03", [240, 480], "jpg", [144, 288]],
    TP04: ["fakduang-tarot-tp04", [240, 480], "jpg", [144, 288]],
    TP05: ["fakduang-tarot-tp05", [240, 480], "jpg", [144, 288]],
    TP06: ["fakduang-tarot-tp06", [240, 480], "jpg", [144, 288]],
    TP07: ["fakduang-tarot-tp07", [240, 480], "jpg", [144, 288]],
    TP08: ["fakduang-tarot-tp08", [240, 480], "jpg", [144, 288]],
    TP09: ["fakduang-tarot-tp09", [240, 480], "jpg", [144, 288]],
    TP10: ["fakduang-tarot-tp10", [240, 480], "jpg", [144, 288]],
    TP11: ["fakduang-tarot-tp11", [240, 480], "jpg", [144, 288]],
    TP12: ["fakduang-tarot-tp12", [240, 480], "jpg", [144, 288]],
    TP13: ["fakduang-tarot-tp13", [240, 480], "jpg", [144, 288]],
    TP14: ["fakduang-tarot-tp14", [240, 480], "jpg", [144, 288]],
    TS01: ["fakduang-tarot-ts01", [240, 480], "jpg", [144, 288]],
    TS02: ["fakduang-tarot-ts02", [240, 480], "jpg", [144, 288]],
    TS03: ["fakduang-tarot-ts03", [240, 480], "jpg", [144, 288]],
    TS04: ["fakduang-tarot-ts04", [240, 480], "jpg", [144, 288]],
    TS05: ["fakduang-tarot-ts05", [240, 480], "jpg", [144, 288]],
    TS06: ["fakduang-tarot-ts06", [240, 480], "jpg", [144, 288]],
    TS07: ["fakduang-tarot-ts07", [240, 480], "jpg", [144, 288]],
    TS08: ["fakduang-tarot-ts08", [240, 480], "jpg", [144, 288]],
    TS09: ["fakduang-tarot-ts09", [240, 480], "jpg", [144, 288]],
    TS10: ["fakduang-tarot-ts10", [240, 480], "jpg", [144, 288]],
    TS11: ["fakduang-tarot-ts11", [240, 480], "jpg", [144, 288]],
    TS12: ["fakduang-tarot-ts12", [240, 480], "jpg", [144, 288]],
    TS13: ["fakduang-tarot-ts13", [240, 480], "jpg", [144, 288]],
    TS14: ["fakduang-tarot-ts14", [240, 480], "jpg", [144, 288]],
    TW01: ["fakduang-tarot-tw01", [240, 480], "jpg", [144, 288]],
    TW02: ["fakduang-tarot-tw02", [240, 480], "jpg", [144, 288]],
    TW03: ["fakduang-tarot-tw03", [240, 480], "jpg", [144, 288]],
    TW04: ["fakduang-tarot-tw04", [240, 480], "jpg", [144, 288]],
    TW05: ["fakduang-tarot-tw05", [240, 480], "jpg", [144, 288]],
    TW06: ["fakduang-tarot-tw06", [240, 480], "jpg", [144, 288]],
    TW07: ["fakduang-tarot-tw07", [240, 480], "jpg", [144, 288]],
    TW08: ["fakduang-tarot-tw08", [240, 480], "jpg", [144, 288]],
    TW09: ["fakduang-tarot-tw09", [240, 480], "jpg", [144, 288]],
    TW10: ["fakduang-tarot-tw10", [240, 480], "jpg", [144, 288]],
    TW11: ["fakduang-tarot-tw11", [240, 480], "jpg", [144, 288]],
    TW12: ["fakduang-tarot-tw12", [240, 480], "jpg", [144, 288]],
    TW13: ["fakduang-tarot-tw13", [240, 480], "jpg", [144, 288]],
    TW14: ["fakduang-tarot-tw14", [240, 480], "jpg", [144, 288]]
  };
  /* DECK:END */

  /* mascot animations — code: [name, step (px), frames, frame ms, loops]; written by tools/ux-images.py --anim */
  /* ANIM:BEGIN (generated from art/ux/manifest.json; do not edit by hand) */
  var ANIM = {
    AN02: ["mor-hoo-an02", 128, 6, 120, 3],
    AN03: ["mor-hoo-an03", 128, 6, 120, 4],
    AN04: ["mor-hoo-an04", 128, 6, 120, 4],
    AN05: ["mor-hoo-an05", 128, 6, 120, 3]
  };
  /* ANIM:END */

  var DIR = "art/ux/", PNG_MAX = 192;
  /** topic id of lensiq-ux.js -> pose */
  var TOPIC = { life: "P02", work: "P03", money: "P04", love: "P05", health: "P06", biz: "P07", decide: "P08", merit: "P09" };
  /** page -> science icon (ux/IMAGE-PROMPTS-TH.md section E) */
  var SCI = {};
  ["fortune", "luckycolor", "horoscope", "tarot", "bazi", "taksa", "lifegraph", "report", "iching", "lek7", "zodiac", "astro",
    "fengshui", "dream", "numbers", "palm", "faceread", "petread"].forEach(function (p, i) { /** @type {any} */ (SCI)[p + ".html"] = "S" + (i < 9 ? "0" : "") + (i + 1); });
  var two = function (/** @type {number} */ i) { return (i < 10 ? "0" : "") + i; };
  var ZODIAC = [], SIGNS = [];
  for (var i = 1; i <= 12; i++) { ZODIAC.push("Z" + two(i)); SIGNS.push("R" + two(i)); }
  var POSE = { hub: "P01", shuffle: "P10", think: "P11", result: "P12", empty: "P13", sorry: "P14" };
  /** placement -> [CSS px, kind]; the file is picked for 2x screens (srcset up to 3x) */
  var PLACE = { hub: [56, "icon"], tile: [44, "icon"], sci: [48, "icon"], sheet: [40, "icon"], ritual: [56, "icon"],
    result: [44, "icon"], zodiac: [32, "icon"], back: [150, "back"], bg: [180, "bg"] };

  /** @param {any} c */
  var has = function (c) { return Object.prototype.hasOwnProperty.call(WIRED, String(c)); };
  /** @param {any} c @param {any} fmt */
  var okFmt = function (c, fmt) { var w = /** @type {any} */ (WIRED)[c]; return fmt === "avif" || fmt === "webp" || fmt === w[2]; };
  /** steps a format may use (PNG never above 192) @param {string} c @param {string} fmt */
  var steps = function (c, fmt) {
    var w = /** @type {any} */ (WIRED)[c], z = w[1].slice();
    if (fmt === "png") z = z.filter(function (/** @type {number} */ s) { return s <= PNG_MAX; });
    return z.length ? z : [w[1][0]];
  };
  /** art/ux/<name>-<step>.<fmt>: the smallest step >= 2 x px, else the largest; "" when not wired @param {any} code @param {any} px @param {any} fmt */
  var src = function (code, px, fmt) {
    var c = String(code || "").toUpperCase();
    if (!has(c) || !okFmt(c, fmt)) return "";
    var z = steps(c, fmt), n = z[z.length - 1], want = (Number(px) || 0) * 2;
    for (var k = 0; k < z.length; k++) if (z[k] >= want) { n = z[k]; break; }
    return DIR + /** @type {any} */ (WIRED)[c][0] + "-" + n + "." + fmt;
  };
  /** "<file> <step>w, …" up to the first step >= 3 x px @param {any} code @param {any} px @param {any} fmt */
  var srcset = function (code, px, fmt) {
    var c = String(code || "").toUpperCase();
    if (!has(c) || !okFmt(c, fmt)) return "";
    var z = steps(c, fmt), out = [], cap = (Number(px) || 0) * 3;
    for (var k = 0; k < z.length; k++) {
      out.push(DIR + /** @type {any} */ (WIRED)[c][0] + "-" + z[k] + "." + fmt + " " + z[k] + "w");
      if (z[k] >= cap) break;
    }
    return out.join(", ");
  };
  /* ---------- image set 4 (slot S10f, owner entries 126-127): pure tables and picture data ---------- */
  /** system page -> app icon (ux/image-jobs-4.tsv order) */
  var APP = {};
  ["afterhours", "attendance", "bays", "booth", "cameras", "converter", "creative", "crowd", "customers", "driver", "exam", "exam-hall",
    "exam-lab", "gate", "hr", "insights", "interview", "medicine", "neuro", "nutrition", "omr", "parking", "photobooth", "planner", "qc",
    "queue", "retail", "signage", "store", "studio", "tables", "teamface", "tryon", "village", "case-review", "creative-suite"
  ].forEach(function (p, i) { /** @type {any} */ (APP)[p + ".html"] = "AP" + two(i + 1); });
  /** look card id of lensiq-look-art.js -> illustrated card ("moustache" has none: its SVG stays) */
  var LOOK = {};
  ["brow-arch", "brow-extend", "brow-lift", "brow-define", "brow-fill", "brow-open", "liner-thin", "liner-wing-short", "liner-wing-long",
    "liner-tight", "lip-warm", "lip-center", "lip-matte", "lip-gloss", "hair-open", "hair-cheek", "hair-chin", "hair-colour", "beard-jaw",
    "beard-light", "ear-drop", "ear-hoop", "ear-stud", "ear-angular", "glasses-round", "glasses-rect", "glasses-cat", "necklace-long"
  ].forEach(function (id, i) { /** @type {any} */ (LOOK)[id] = "LK" + two(i + 1); });
  /** faceread element id -> face shape; measured brow type -> brow picture (EB4 thick brows: faceread measures no thickness) */
  var FACE = { wood: "FS1", fire: "FS2", earth: "FS3", metal: "FS4", water: "FS5" };
  var BROW = { straight: "EB1", willow: "EB2", crescent: "EB3", short: "EB5", sword: "EB6" };
  /** index of HSKB.days (Sun, Mon, Tue, Wed day, Thu, Fri, Sat, Wed night) -> day deity / Buddha image of the day */
  var DAY = [], BUDDHA = [];
  for (var d8 = 1; d8 <= 8; d8++) { DAY.push("DY" + d8); BUDDHA.push("BD" + d8); }
  var SIAMSI = { idle: "SM1", fall: "SM2", slip: "SM3", bg: "SM4" };
  /** the only set-4 code ever used as a background */
  var BG4 = ["SM4"];
  /** placement -> [CSS width, CSS height] (px); the file is picked for 2x screens on the longest side */
  var PLACE4 = { app: [40, 40], appcard: [44, 44], look: [64, 64], face: [72, 90], brow: [96, 72], siamsi: [88, 88], slip: [72, 72],
    deity: [84, 105], buddha: [96, 120] };
  /** cat-*.html (main.cat data-cat) -> its category hero (owner entry 124 order); HERO = CSS box (px) of the hero, 16:9 */
  var CAT = { education: "G05", fortune: "G06", health: "G07", hr: "G08", marketing: "G09", security: "G10", studio: "G11" };
  var HERO = [540, 304];
  /** picture data of the hero of a category, or null: every step of the manifest (540 / 1080), JPEG fallback at 540 @param {any} cat */
  var heroPic = function (cat) {
    var c = Object.prototype.hasOwnProperty.call(CAT, String(cat)) ? /** @type {any} */ (CAT)[String(cat)] : "";
    if (!c || !has(c)) return null;
    return { code: c, w: HERO[0], h: HERO[1], avif: srcset(c, HERO[0], "avif"), webp: srcset(c, HERO[0], "webp"), src: src(c, HERO[0] / 2, /** @type {any} */ (WIRED)[c][2]) };
  };
  /** app icon of a link or path (folders, query and hash ignored) @param {any} href */
  var appCode = function (href) {
    var p = String(href || "").split("#")[0].split("?")[0], f = p.slice(p.lastIndexOf("/") + 1);
    return /** @type {any} */ (APP)[f] || "";
  };
  /** index of the day whose hex colour is hex (case and spaces ignored), else -1 @param {any} hex @param {any} days */
  var dayIndex = function (hex, days) {
    var h = String(hex || "").trim().toLowerCase();
    if (!h || !days || !days.length) return -1;
    for (var k = 0; k < days.length; k++) if (days[k] && String(days[k].hex || "").toLowerCase() === h) return k;
    return -1;
  };
  /** picture data of a wired set-4 code in a PLACE4 box, or null @param {any} code @param {any} key */
  var pic4 = function (code, key) {
    var c = String(code || "").toUpperCase(), box = /** @type {any} */ (PLACE4)[String(key)];
    if (!box || !has(c)) return null;
    var px = Math.max(box[0], box[1]);
    return { w: box[0], h: box[1], px: px, avif: srcset(c, px, "avif"), webp: srcset(c, px, "webp"), src: src(c, px, /** @type {any} */ (WIRED)[c][2]) };
  };
  /* styles of the set-4 placements (shared by the fortune pages and the system pages). The Buddha image rule is plain on
   * purpose: whole picture (contain), no radius, no shadow, no overlay, no filter. */
  var CSS4 = ".lqa-app{width:40px;height:40px;margin:0 10px 0 0;vertical-align:middle;border-radius:22%;overflow:hidden}" +
    ".lqa-appcard{width:44px;height:44px;border-radius:22%;overflow:hidden}.cat-top.lqa-has{justify-content:flex-start;align-items:center;gap:12px}" +
    ".lqa-look{display:block;width:64px;height:64px;margin:0 auto;border-radius:12px;overflow:hidden}" +
    "@media screen{html:not([data-lq-crisis]):not([data-lq-calm]) .lq-look-card.lqa-ok>svg{display:none}" +
    "html:not([data-lq-crisis]):not([data-lq-calm]) .lqa-has>.hero-dot{display:none}}" +
    ".lqa-face{float:right;width:72px;height:90px;margin:2px 0 8px 12px;border-radius:8px;overflow:hidden}" +
    ".lqa-brow{display:block;width:96px;height:72px;margin:0 0 4px;border-radius:6px;overflow:hidden}" +
    ".lqa-siamsi{width:88px;height:88px}.lqa-slip{width:72px;height:72px}" +
    ".lqa-deity{width:84px;height:105px;border-radius:10px;overflow:hidden;box-shadow:0 0 0 3px #fff,0 0 0 5px var(--c,#674ff2)}" +
    "@media (max-width:600px){.lqa-deity{width:56px;height:70px}}" +
    "dd.lqa-has{display:flow-root}.lqa-buddha{float:right;width:96px;height:120px;margin:0 0 8px 12px}.lqa-buddha img{object-fit:contain}" +
    ".lqa-pic.lqa-hero{display:block;width:100%;max-width:540px;height:auto;aspect-ratio:540/304;margin:0 auto 14px;border-radius:14px;overflow:hidden}";
  /** @param {any} c */
  var inDeck = function (c) { return Object.prototype.hasOwnProperty.call(DECK, String(c)); };
  /** a deck face file: the smallest step whose width >= 2 x cssW (else the largest); "" when not in DECK or a wrong format
   * @param {any} code @param {any} cssW CSS px width of the card @param {any} fmt */
  var face = function (code, cssW, fmt) {
    var c = String(code || "").toUpperCase(), d = /** @type {any} */ (DECK)[c];
    if (!inDeck(c) || !(fmt === "avif" || fmt === "webp" || fmt === d[2])) return "";
    var k = d[1].length - 1, want = (Number(cssW) || 0) * 2;
    for (var j = 0; j < d[1].length; j++) if (d[3][j] >= want) { k = j; break; }
    return DIR + d[0] + "-" + d[1][k] + "." + fmt;
  };
  /** "<file> <width>w, …" over every step of a deck face @param {any} code @param {any} fmt */
  var faceSet = function (code, fmt) {
    var c = String(code || "").toUpperCase(), d = /** @type {any} */ (DECK)[c];
    if (!inDeck(c) || !(fmt === "avif" || fmt === "webp" || fmt === d[2])) return "";
    return d[1].map(function (/** @type {number} */ st, /** @type {number} */ j) { return DIR + d[0] + "-" + st + "." + fmt + " " + d[3][j] + "w"; }).join(", ");
  };
  /** science icon of a link (folders, query and hash ignored) @param {any} href */
  var sciCode = function (href) {
    var p = String(href || "").split("#")[0].split("?")[0], f = p.slice(p.lastIndexOf("/") + 1);
    return /** @type {any} */ (SCI)[f] || "";
  };
  /** may this page show art? yes, unless the hub (fortune.html) is opted out with ?art=0 / stored "0" @param {any} pathname @param {any} search @param {any} stored */
  var allowed = function (pathname, search, stored) {
    var hub = /(^|\/)fortune\.html$/.test(String(pathname || ""));
    if (!hub) return true;
    var m = /[?&]art=([01])\b/.exec(String(search || ""));
    return m ? m[1] === "1" : stored !== "0";
  };
  var on = function () { try { return !!(W.LQUX && typeof W.LQUX.on === "function" && W.LQUX.on() === true); } catch (e) { return false; } };
  /* ---------- mascot animations (slot S17): pure tables ---------- */
  /** ritual step art class (lensiq-ux-ritual.js "lqr-" + art) -> animation; the hub hello */
  var ANIM_STEP = { "lqr-glow": "AN04", "lqr-cards": "AN03", "lqr-tiles": "AN04", "lqr-grid": "AN04", "lqr-open": "AN02" };
  var ANIM_HUB = "AN05";
  /** @param {any} c */
  var inAnim = function (c) { return Object.prototype.hasOwnProperty.call(ANIM, String(c)); };
  /** art/ux/<name>-<step>.webp of an animation, "" when there is none @param {any} code */
  var animSrc = function (code) {
    var c = String(code || "").toUpperCase(), r = /** @type {any} */ (ANIM)[c];
    return inAnim(c) ? DIR + r[0] + "-" + r[1] + ".webp" : "";
  };
  /** how long it plays (frames x frame ms x loops), 0 when there is none @param {any} code */
  var animMs = function (code) {
    var c = String(code || "").toUpperCase(), r = /** @type {any} */ (ANIM)[c];
    return inAnim(c) ? r[2] * r[3] * r[4] : 0;
  };
  /** the animation of a ritual step art (its class list), "" when the step stays still @param {any} cls */
  var animFor = function (cls) {
    var l = String(cls || "").split(/\s+/);
    for (var k = 0; k < l.length; k++) if (Object.prototype.hasOwnProperty.call(ANIM_STEP, l[k]) && inAnim(/** @type {any} */ (ANIM_STEP)[l[k]])) return /** @type {any} */ (ANIM_STEP)[l[k]];
    return "";
  };
  /** may anything move now? never with reduced motion, on a hidden tab, in crisis or calm @param {any} e */
  var animOk = function (e) { return !!e && !e.reduced && !e.hidden && !e.crisis && !e.calm; };

  W.LQArt = { WIRED: WIRED, TOPIC: TOPIC, SCI: SCI, ZODIAC: ZODIAC, SIGNS: SIGNS, POSE: POSE, PLACE: PLACE, DECK: DECK,
    has: has, src: src, srcset: srcset, face: face, faceSet: faceSet, sciCode: sciCode, allowed: allowed, on: on,
    APP: APP, LOOK: LOOK, FACE: FACE, BROW: BROW, DAY: DAY, BUDDHA: BUDDHA, SIAMSI: SIAMSI, BG4: BG4, PLACE4: PLACE4, CSS4: CSS4,
    appCode: appCode, dayIndex: dayIndex, pic4: pic4, CAT: CAT, HERO: HERO, heroPic: heroPic,
    ANIM: ANIM, ANIM_STEP: ANIM_STEP, ANIM_HUB: ANIM_HUB, animSrc: animSrc, animMs: animMs, animFor: animFor, animOk: animOk };
  if (!D || !on()) return;
  var doc = D, H = doc.documentElement;
  var loc = W.location || {};

  /* ---------- image set 4 on a page (switch on): helpers shared by the system pages and the fortune pages ---------- */
  var BASE = ".lqa-pic{display:inline-block;flex:none;line-height:0}.lqa-pic img{display:block;width:100%;height:100%;object-fit:contain}" +
    "html[data-lq-crisis] .lqa-pic,html[data-lq-calm] .lqa-pic{display:none!important}@media print{.lqa-pic{display:none!important}}";
  /** the set-4 style, once; sys = also the base picture rules (the fortune pages get them from css()) @param {boolean} sys */
  var css4 = function (sys) {
    if (doc.getElementById("lqaCss4") || !doc.head) return;
    var s = doc.createElement("style"); s.id = "lqaCss4"; s.appendChild(doc.createTextNode((sys ? BASE : "") + CSS4)); doc.head.appendChild(s);
  };
  /** a set-4 picture in its PLACE4 box: lazy, decorative; host gets lqa-ok once it has loaded (the look card hides its SVG
   * only then) and keeps today's art if it fails (data-lqa-x: never asked for again on this page)
   * @param {string} code @param {string} key @param {any} host */
  var picture4 = function (code, key, host) {
    var d = /** @type {any} */ (pic4(code, key)), p = doc.createElement("picture");
    p.className = "lqa-pic lqa-p4 lqa-" + key; p.setAttribute("data-lqa", code); p.setAttribute("aria-hidden", "true");
    ["avif", "webp"].forEach(function (f) {
      var s = doc.createElement("source");
      s.setAttribute("type", "image/" + f); s.setAttribute("srcset", d[f]); s.setAttribute("sizes", d.px + "px");
      p.appendChild(s);
    });
    var im = doc.createElement("img");
    im.setAttribute("width", String(d.w)); im.setAttribute("height", String(d.h));
    im.setAttribute("alt", ""); im.setAttribute("loading", "lazy"); im.setAttribute("decoding", "async");
    im.addEventListener("load", function () { host.classList.add("lqa-ok"); });
    im.addEventListener("error", function () {
      host.setAttribute("data-lqa-x", code);
      if (p.parentNode === host) host.removeChild(p);
      host.classList.remove("lqa-has"); host.classList.remove("lqa-ok");
    });
    im.setAttribute("src", d.src);
    p.appendChild(im);
    return p;
  };
  /** put the set-4 picture of code into host (before ref, else first); a code that is not wired removes an old one, so the
   * page shows today's art again; true when a picture is there @param {any} host @param {string} code @param {string} key @param {any} ref */
  var set4 = function (host, code, key, ref) {
    if (!host) return false;
    var had = host.querySelector(":scope > .lqa-p4");
    if (!has(code) || !pic4(code, key)) {
      if (had) { host.removeChild(had); host.classList.remove("lqa-has"); host.classList.remove("lqa-ok"); }
      return false;
    }
    if (host.getAttribute("data-lqa-x") === code) return false;
    if (had) {
      if (had.getAttribute("data-lqa") === code) return true;
      host.removeChild(had); host.classList.remove("lqa-ok");
    }
    host.insertBefore(picture4(code, key, host), ref && ref.parentNode === host ? ref : host.firstChild);
    host.classList.add("lqa-has");
    return true;
  };

  /** the category hero at the top of a cat-*.html page (first child of its section.pd-hero), once; on error it goes and the
   * page stays as it is today (data-lqa-x: never asked for again on this page); true when it is there */
  var setHero = function () {
    var main = doc.querySelector("main.cat[data-cat]"), box = main && main.querySelector(":scope > section.pd-hero");
    var d = box ? heroPic(main.getAttribute("data-cat")) : null;
    if (!box || !d) return false;
    if (box.querySelector(":scope > .lqa-hero")) return true;
    if (box.getAttribute("data-lqa-x") === d.code) return false;
    var p = doc.createElement("picture");
    p.className = "lqa-pic lqa-hero"; p.setAttribute("data-lqa", d.code); p.setAttribute("aria-hidden", "true");
    ["avif", "webp"].forEach(function (f) {
      var s = doc.createElement("source");
      s.setAttribute("type", "image/" + f); s.setAttribute("srcset", d[f]); s.setAttribute("sizes", "(max-width: 572px) calc(100vw - 32px), 540px");
      p.appendChild(s);
    });
    var im = doc.createElement("img");
    im.setAttribute("width", String(d.w)); im.setAttribute("height", String(d.h));
    im.setAttribute("alt", ""); im.setAttribute("loading", "lazy"); im.setAttribute("decoding", "async");
    im.addEventListener("error", function () { box.setAttribute("data-lqa-x", d.code); if (p.parentNode === box) box.removeChild(p); });
    im.setAttribute("src", d.src);
    p.appendChild(im);
    box.insertBefore(p, box.firstChild);
    return true;
  };

  if (!/(^|\s)lq-ft(\s|$)/.test(String(H.className || ""))) {
    /* a system page (no lq-ft): only the app icon of the page title and of the cat-*.html cards. A page with no such target
     * gets nothing at all: no style, no element, no observer */
    var sysScan = function () {
      var n = 0;
      try {
        var h1 = doc.querySelector("h1"), code = appCode(loc.pathname);
        if (h1 && has(code)) { css4(true); if (set4(h1, code, "app", h1.firstChild)) n++; }
        [].forEach.call(doc.querySelectorAll("article.cat-tool"), function (/** @type {any} */ card) {
          var a = card.querySelector("a.sl-go[href]"), top = card.querySelector(".cat-top"), c = a ? appCode(a.getAttribute("href")) : "";
          if (top && has(c)) { css4(true); if (set4(top, c, "appcard", top.firstChild)) n++; }
        });
        if (doc.querySelector("main.cat[data-cat] > section.pd-hero")) { css4(true); if (setHero()) n++; }
      } catch (e) { /* the art layer must never break a page */ }
      return n;
    };
    var sysStart = function () {
      if (!sysScan()) return;
      try {
        // the language switch rewrites the title text (and drops the icon): put it back
        var h1 = doc.querySelector("h1");
        if (h1 && W.MutationObserver) new W.MutationObserver(function () { sysScan(); }).observe(h1, { childList: true });
      } catch (e) { /* the art layer must never break a page */ }
    };
    if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", sysStart); else sysStart();
    return;
  }
  var stored = null;
  try { stored = W.localStorage ? W.localStorage.getItem("lq-ux-art") : null; } catch (e) { stored = null; }
  if (!allowed(loc.pathname, loc.search, stored)) return;

  /* ---------- the page (switch on, art allowed) ---------- */
  /** @param {string} code @param {string} key placement */
  var picture = function (code, key) {
    var px = /** @type {any} */ (PLACE)[key][0], fb = /** @type {any} */ (WIRED)[code][2];
    var p = doc.createElement("picture");
    p.className = "lqa-pic lqa-" + key; p.setAttribute("data-lqa", code); p.setAttribute("aria-hidden", "true");
    ["avif", "webp"].forEach(function (f) {
      var s = doc.createElement("source");
      s.setAttribute("type", "image/" + f); s.setAttribute("srcset", srcset(code, px, f)); s.setAttribute("sizes", px + "px");
      p.appendChild(s);
    });
    var im = doc.createElement("img");
    im.setAttribute("src", src(code, px, fb)); im.setAttribute("width", String(px)); im.setAttribute("height", String(px));
    im.setAttribute("alt", ""); im.setAttribute("loading", "lazy"); im.setAttribute("decoding", "async");
    p.appendChild(im);
    return p;
  };
  /** point an existing <picture> (S7's mascot) at a pose; once per code @param {Element} pic @param {string} code @param {string} key */
  var repoint = function (pic, code, key) {
    if (!has(code) || pic.getAttribute("data-lqa") === code) return;
    var px = /** @type {any} */ (PLACE)[key][0];
    [].forEach.call(pic.querySelectorAll("source"), function (/** @type {Element} */ s) {
      var f = /avif/.test(String(s.getAttribute("type"))) ? "avif" : "webp";
      s.setAttribute("srcset", srcset(code, px, f)); s.setAttribute("sizes", px + "px");
    });
    var im = pic.querySelector("img");
    if (im) im.setAttribute("src", src(code, px, /** @type {any} */ (WIRED)[code][2]));
    pic.setAttribute("data-lqa", code);
  };
  /** add a picture to host once (before ref or first); host gets class lqa-has @param {Element} host @param {string} code @param {string} key @param {Element|null} [ref] */
  var add = function (host, code, key, ref) {
    if (!host || !has(code)) return;
    var had = host.querySelector(":scope > .lqa-pic");
    if (had) { if (had.getAttribute("data-lqa") !== code) host.replaceChild(picture(code, key), had); return; }
    host.insertBefore(picture(code, key), ref && ref.parentNode === host ? ref : host.firstChild);
    host.classList.add("lqa-has");
  };
  /** CSS background of a wired opaque art (B01 / B04) at its 540 step @param {string} code @param {string} key */
  var bg = function (code, key) {
    if (!has(code)) return "";
    var px = /** @type {any} */ (PLACE)[key][0], fb = /** @type {any} */ (WIRED)[code][2];
    var u = function (/** @type {string} */ f) { return 'url("' + src(code, px, f) + '")'; };
    return "background-image:" + u(fb) + ";background-image:image-set(" + u("avif") + ' type("image/avif"),' + u("webp") + ' type("image/webp"),' +
      u(fb) + ' type("image/jpeg"));background-size:cover;background-position:center;';
  };
  var css = function () {
    if (doc.getElementById("lqaCss") || !doc.head) return;
    var back = bg("B04", "back"), sky = bg("B01", "bg");
    var t = ".lqa-pic{display:inline-block;flex:none;line-height:0}.lqa-pic img{display:block;width:100%;height:100%;object-fit:contain}" +
      ".lqa-tile{width:44px;height:44px;margin:-6px 10px -6px -4px}.lqa-sci{width:48px;height:48px}#lqUxSheet a.lqa-has{position:relative;padding-right:64px}.lqa-sheet{position:absolute;right:12px;top:50%;width:40px;height:40px;margin-top:-20px}" +
      ".lqa-zodiac{width:32px;height:32px;margin:0 auto}" +
      "@media screen{html:not([data-lq-crisis]):not([data-lq-calm]) .lqa-has>.lqux-ic,html:not([data-lq-crisis]):not([data-lq-calm]) .lqa-has>.ft-ic," +
      "html:not([data-lq-crisis]):not([data-lq-calm]) .lqa-has>.pd-ic,html:not([data-lq-crisis]):not([data-lq-calm]) .lqa-has>.ft-ill," +
      "html:not([data-lq-crisis]):not([data-lq-calm]) .lqa-has>.zd-emo{display:none}}" +
      "html[data-lq-crisis] .lqa-pic,html[data-lq-calm] .lqa-pic{display:none!important}@media print{.lqa-pic{display:none!important}}" +
      ".lqa-anim{background-size:contain;background-repeat:no-repeat;background-position:center}.lqa-anim img{opacity:0}" +
      "html[data-lq-crisis] .lqa-anim,html[data-lq-calm] .lqa-anim{background-image:none!important}" +
      "html[data-lq-crisis] .lqa-anim img,html[data-lq-calm] .lqa-anim img{opacity:1}" +
      "@media print{.lqa-anim{background-image:none!important}.lqa-anim img{opacity:1}}" +
      "@media (prefers-reduced-motion:reduce){.lqa-anim{background-image:none!important}.lqa-anim img{opacity:1}}";
    if (back) t += "html.lqa-on dialog.lqr .lqr-cards i,html.lqa-on dialog.lqr .lqr-card,html.lqa-on .lqt-back{" + back + "}";
    if (sky) t += "html.lqa-on dialog.lqr:not(.lqa-plain){" + sky.replace(/background-image:/g, "background-image:linear-gradient(#0e1430cc,#0e1430cc),") + "}";
    var stage = bg4(SIAMSI.bg);
    if (stage) t += "@media screen{html.lqa-on:not([data-lq-crisis]):not([data-lq-calm]) #panelSiamsee .ss-stage{" + stage + "}}";
    var s = doc.createElement("style"); s.id = "lqaCss"; s.appendChild(doc.createTextNode(t)); doc.head.appendChild(s);
    H.classList.add("lqa-on");
    css4(false);
  };
  /** the siamsi stage background (SM4, its one 960 step) under a dark veil, so the text and buttons stay readable @param {string} code */
  var bg4 = function (code) {
    if (BG4.indexOf(code) < 0 || !has(code)) return "";
    var fb = /** @type {any} */ (WIRED)[code][2], veil = "linear-gradient(#0e1430b3,#0e1430e6),";
    var u = function (/** @type {string} */ f) { return 'url("' + src(code, 480, f) + '")'; };
    return "background-image:" + veil + u(fb) + ";background-image:" + veil + "image-set(" + u("avif") + ' type("image/avif"),' + u("webp") +
      ' type("image/webp"),' + u(fb) + ' type("image/jpeg"));background-size:cover;background-position:center;';
  };
  /** set-4 placements of the fortune pages (planner title, faceread, siamsi, horoscope) */
  var scan4 = function () {
    var t = doc.querySelector("h1"), ac = appCode(loc.pathname);
    if (t && has(ac)) set4(t, ac, "app", t.firstChild);
    setHero(); // cat-fortune.html is a fortune page (lq-ft): its category hero comes here
    // faceread: illustrated look cards over the SVG (the card id comes from the suggestion rule of lensiq-look.js)
    var LQL = W.LQLook, rules = (LQL && LQL.RULES) || [];
    [].forEach.call(doc.querySelectorAll(".lq-look-item[data-look-id] > .lq-look-card"), function (/** @type {any} */ box) {
      var id = String(box.parentNode.getAttribute("data-look-id")), card = "";
      for (var k = 0; k < rules.length; k++) if (rules[k] && rules[k].id === id) { card = String(rules[k].card || ""); break; }
      set4(box, /** @type {any} */ (LOOK)[card] || "", "look", box.firstChild);
    });
    // faceread: face shape of the element (by its colour in FR_KB) and the measured brow type (by its label in FR_KB)
    var FK = W.FR_KB, el = doc.getElementById("frElement");
    if (el && FK && FK.elements) {
      var col = String(el.style.getPropertyValue("--el") || "").trim().toLowerCase(), fid = "";
      Object.keys(FK.elements).forEach(function (k) { if (col && String(FK.elements[k].color || "").toLowerCase() === col) fid = k; });
      set4(el, /** @type {any} */ (FACE)[fid] || "", "face", doc.getElementById("frElShape"));
    }
    var cell = doc.querySelector("#frFeatures > tr:first-child > td:nth-child(3)");
    if (cell && FK && FK.features && FK.features.brow) {
      var lab = cell.querySelector(":scope > b"), txt = lab ? String(lab.textContent || "").trim() : "", cats = FK.features.brow.cats || {}, bt = "";
      Object.keys(cats).forEach(function (k) { if (txt && String(cats[k].label || "").trim() === txt) bt = k; });
      set4(cell, /** @type {any} */ (BROW)[bt] || "", "brow", lab);
    }
    // siamsi: the mascot shakes (SM1) until the stick has fallen (SM2); SM3 heads the result
    var stage = doc.querySelector("#panelSiamsee .ss-stage");
    if (stage) {
      var fall = doc.getElementById("ssFall"), fallen = !!(fall && !fall.hasAttribute("hidden"));
      set4(stage, fallen && has(SIAMSI.fall) ? SIAMSI.fall : SIAMSI.idle, "siamsi", stage.querySelector(".ss-actions"));
      set4(doc.querySelector("#ssResult .ss-res-head"), SIAMSI.slip, "slip", null);
    }
    // horoscope: the day deity replaces the letter dot of the hero (the day comes from the hero colour = HSKB.days hex)
    var HK = W.HSKB, days = (HK && HK.days) || [], hero = /** @type {any} */ (doc.querySelector("#pn-ov .hero")), di = -1;
    if (hero) {
      di = dayIndex(hero.style.getPropertyValue("--c"), days);
      set4(hero, di >= 0 ? DAY[di] : "", "deity", hero.querySelector(".hero-dot"));
    }
    // horoscope, Thai tab only (#pn-th): the Buddha image of the birth day beside the buddha / buddhaNote text (owner entry
    // 127); skipped when the text names another day's image
    var kv = doc.querySelector("#pn-th dl.kv"), dd = null;
    if (kv) [].forEach.call(kv.querySelectorAll(":scope > dd"), function (/** @type {any} */ x) { if (x.querySelector(":scope > b") && x.querySelector(":scope > small")) dd = x; });
    if (dd) {
      var bn = /** @type {any} */ (dd).querySelector(":scope > b"), name = String(bn.textContent || "").trim(), same = di >= 0;
      days.forEach(function (/** @type {any} */ x, /** @type {number} */ k) { if (k !== di && String(x.buddha || "") === name) same = false; });
      set4(dd, same ? BUDDHA[di] : "", "buddha", /** @type {any} */ (dd).firstChild);
    }
  };

  /* ---------- mascot animations on the page (slot S17) ---------- */
  /** the hub hello only with an explicit art flag (S7 X2 accepts no animation file on the default hub) */
  var wave = /[?&]art=1\b/.test(String(loc.search || "")) || stored === "1";
  var RM = null;
  try { RM = W.matchMedia ? W.matchMedia("(prefers-reduced-motion: reduce)") : null; } catch (e) { RM = null; }
  /** no matchMedia = treated as reduced motion (never animate when unsure) */
  var env = function () {
    return { reduced: !RM || !!RM.matches, hidden: doc.hidden === true || doc.visibilityState === "hidden",
      crisis: H.hasAttribute("data-lq-crisis"), calm: H.hasAttribute("data-lq-calm") };
  };
  /** @type {Array<any>} */
  var playing = [];
  /** back to the still pose @param {any} job */
  var endAnim = function (job) {
    job.off = true; clearTimeout(job.t);
    job.pic.classList.remove("lqa-anim"); job.pic.style.removeProperty("background-image");
    playing = playing.filter(function (j) { return j !== job; });
  };
  /** @param {any} pic */
  var stopAnim = function (pic) { playing.filter(function (j) { return j.pic === pic; }).forEach(endAnim); };
  var stopAll = function () { playing.slice().forEach(endAnim); };
  /** play an animation over a mascot picture: the file is asked for now (the state has just started); the still is hidden
   * only once it has loaded; it ends by itself after animMs() @param {any} pic @param {string} code */
  var playAnim = function (pic, code) {
    var u = animSrc(code);
    if (!pic || !u || !animOk(env())) return;
    stopAnim(pic);
    pic.setAttribute("data-lqa-anim", code);
    var job = { pic: pic, t: 0, off: false }, probe = new W.Image();
    playing.push(job);
    probe.decoding = "async";
    probe.onload = function () {
      if (job.off) return;
      if (!animOk(env())) { endAnim(job); return; }
      pic.style.setProperty("background-image", 'url("' + u + '")');
      pic.classList.add("lqa-anim");
      job.t = setTimeout(function () { endAnim(job); }, animMs(code));
    };
    probe.onerror = function () { if (!job.off) endAnim(job); };
    probe.src = u;
  };
  /** a ritual step starts: its animation (or the still) @param {any} pic @param {any} art the step art element */
  var stepAnim = function (pic, art) {
    if (!pic || !art || art.hasAttribute("data-lqa-step")) return;
    art.setAttribute("data-lqa-step", "");
    stopAnim(pic);
    var c = animFor(art.className);
    if (c) playAnim(pic, c);
  };

  var scan = function () {
    try {
      if (playing.length && !animOk(env())) stopAll();
      var hub = doc.getElementById("lqUxHub");
      if (hub) {
        var hp = hub.querySelector('[data-lqb="hub"] picture');
        if (hp) repoint(hp, POSE.hub, "hub");
        if (hp && wave && !hp.hasAttribute("data-lqa-anim")) playAnim(hp, ANIM_HUB);
        [].forEach.call(hub.querySelectorAll(".lqux-tile[data-topic]"), function (/** @type {Element} */ b) {
          add(b, /** @type {any} */ (TOPIC)[String(b.getAttribute("data-topic"))] || "", "tile", b.querySelector(".lqux-ic"));
        });
      }
      [].forEach.call(doc.querySelectorAll("a.ft-card[href],a.pd-card[href]"), function (/** @type {Element} */ a) {
        add(a, sciCode(a.getAttribute("href")), "sci", a.querySelector(".ft-ic,.pd-ic"));
      });
      [].forEach.call(doc.querySelectorAll("#lqUxSheet a[href]"), function (/** @type {Element} */ a) { add(a, sciCode(a.getAttribute("href")), "sheet", null); });
      [].forEach.call(doc.querySelectorAll("dialog.lqr"), function (/** @type {Element} */ d) {
        var m = d.querySelector(".lqb-ritual");
        if (m) repoint(m, d.querySelector(".lqr-cards,.lqr-card") ? POSE.shuffle : POSE.think, "ritual");
        if (m) stepAnim(m, d.querySelector(".lqr-art > div"));
      });
      [].forEach.call(doc.querySelectorAll(".lqux-energy .lqb-result"), function (/** @type {Element} */ m) { repoint(m, POSE.result, "result"); });
      [].forEach.call(doc.querySelectorAll(".zd-an"), function (/** @type {Element} */ l) {
        var inp = l.querySelector("input[value]"), n = inp ? Number(inp.getAttribute("value")) : -1;
        if (n >= 0 && n < 12) add(l, ZODIAC[n], "zodiac", l.querySelector(".zd-emo"));
      });
      scan4();
    } catch (e) { /* the art layer must never break a page */ }
  };
  /** @param {any} n */
  var mine = function (n) {
    for (var a = n && (n.nodeType === 1 ? n : n.parentElement); a; a = a.parentElement) if (a.classList && a.classList.contains("lqa-pic")) return true;
    return false;
  };
  var timer = 0;
  var later = function () { if (!timer) timer = setTimeout(function () { timer = 0; scan(); }, 50); };
  var start = function () {
    try {
      if (!doc.body) return;
      css(); scan();
      new W.MutationObserver(function (/** @type {MutationRecord[]} */ list) {
        if (list.some(function (r) {
          if (r.type === "attributes") return /** @type {any} */ (r.target).id === "ssFall"; // the siamsi stick fell / was put back
          var l = [].slice.call(r.addedNodes); return l.length && l.some(function (n) { return !mine(n); });
        })) later();
      }).observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });
      W.addEventListener("lqux:hub", later);
      W.addEventListener("lqux:sheet", later);
      // a hidden tab or reduced motion turned on: every animation goes back to its still at once (no resume)
      doc.addEventListener("visibilitychange", function () { if (!animOk(env())) stopAll(); });
      if (RM && typeof RM.addEventListener === "function") RM.addEventListener("change", function (/** @type {any} */ e) { if ((e && e.matches) || !animOk(env())) stopAll(); });
    } catch (e) { /* the art layer must never break a page */ }
  };
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", start); else start();
})(typeof window !== "undefined" ? window : this);
