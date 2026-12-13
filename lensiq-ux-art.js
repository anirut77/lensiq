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
 *   fortune.html (hub) — ONLY with the preview flag ?art=1 (or localStorage "lq-ux-art" = "1"; ?art=0 wins), because the
 *     locked S7 test (tests/e2e/ux-s7-brand-1213.e2e.mjs X2) allows only the S7 brand-folder mascot files on the dev hub until the
 *     coordinator / owner decide: the mascot welcome pose P01 on the hub, topic tiles P02-P09, science cards and sheet links
 *     S01-S18, daily card back B04
 *   every other fortune page — ritual (S2 dialog.lqr): the mascot P10 (cards) / P11 (other), card backs B04, background B01;
 *     result frame (S3 .lqux-energy): P12; zodiac.html year picker: Z01-Z12
 *   crisis / calm state and print: pictures hidden, the old icons come back
 * Tests: tests/unit/ux-s10-images-1213.test.js. Status: ~/Desktop/LENSIQ-review/ux/IMAGE-STATUS-TH.md (tools/ux-image-status.py). */
(function (root) {
  "use strict";
  var W = /** @type {any} */ (root);
  var D = /** @type {Document|null} */ (typeof document !== "undefined" ? document : null);

  /* code: [name, size steps (px, longest side), fallback format] — written by tools/ux-image-status.py --wire */
  /* WIRED:BEGIN (generated from art/ux/manifest.json; do not edit by hand) */
  var WIRED = {
    B04: ["fakduang-bg-b04", [540, 1080], "jpg"],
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
    T04: ["fakduang-tarot-t04", [240, 480], "jpg", [144, 288]],
    T05: ["fakduang-tarot-t05", [240, 480], "jpg", [144, 288]],
    T06: ["fakduang-tarot-t06", [240, 480], "jpg", [144, 288]],
    T07: ["fakduang-tarot-t07", [240, 480], "jpg", [144, 288]],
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
    TP02: ["fakduang-tarot-tp02", [240, 480], "jpg", [144, 288]],
    TP03: ["fakduang-tarot-tp03", [240, 480], "jpg", [144, 288]],
    TP04: ["fakduang-tarot-tp04", [240, 480], "jpg", [144, 288]],
    TP05: ["fakduang-tarot-tp05", [240, 480], "jpg", [144, 288]],
    TP06: ["fakduang-tarot-tp06", [240, 480], "jpg", [144, 288]],
    TP07: ["fakduang-tarot-tp07", [240, 480], "jpg", [144, 288]],
    TP08: ["fakduang-tarot-tp08", [240, 480], "jpg", [144, 288]],
    TP09: ["fakduang-tarot-tp09", [240, 480], "jpg", [144, 288]],
    TP11: ["fakduang-tarot-tp11", [240, 480], "jpg", [144, 288]],
    TP12: ["fakduang-tarot-tp12", [240, 480], "jpg", [144, 288]],
    TP13: ["fakduang-tarot-tp13", [240, 480], "jpg", [144, 288]],
    TS01: ["fakduang-tarot-ts01", [240, 480], "jpg", [144, 288]],
    TS02: ["fakduang-tarot-ts02", [240, 480], "jpg", [144, 288]],
    TS03: ["fakduang-tarot-ts03", [240, 480], "jpg", [144, 288]],
    TS04: ["fakduang-tarot-ts04", [240, 480], "jpg", [144, 288]],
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
  /** may this page show art? the hub (fortune.html) only with the preview flag @param {any} pathname @param {any} search @param {any} stored */
  var allowed = function (pathname, search, stored) {
    var hub = /(^|\/)fortune\.html$/.test(String(pathname || ""));
    if (!hub) return true;
    var m = /[?&]art=([01])\b/.exec(String(search || ""));
    return m ? m[1] === "1" : stored === "1";
  };
  var on = function () { try { return !!(W.LQUX && typeof W.LQUX.on === "function" && W.LQUX.on() === true); } catch (e) { return false; } };

  W.LQArt = { WIRED: WIRED, TOPIC: TOPIC, SCI: SCI, ZODIAC: ZODIAC, SIGNS: SIGNS, POSE: POSE, PLACE: PLACE, DECK: DECK,
    has: has, src: src, srcset: srcset, face: face, faceSet: faceSet, sciCode: sciCode, allowed: allowed, on: on };
  if (!D || !on()) return;
  var doc = D, H = doc.documentElement;
  if (!/(^|\s)lq-ft(\s|$)/.test(String(H.className || ""))) return;
  var stored = null;
  try { stored = W.localStorage ? W.localStorage.getItem("lq-ux-art") : null; } catch (e) { stored = null; }
  var loc = W.location || {};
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
      "html[data-lq-crisis] .lqa-pic,html[data-lq-calm] .lqa-pic{display:none!important}@media print{.lqa-pic{display:none!important}}";
    if (back) t += "html.lqa-on dialog.lqr .lqr-cards i,html.lqa-on dialog.lqr .lqr-card,html.lqa-on .lqt-back{" + back + "}";
    if (sky) t += "html.lqa-on dialog.lqr:not(.lqa-plain){" + sky.replace(/background-image:/g, "background-image:linear-gradient(#0e1430cc,#0e1430cc),") + "}";
    var s = doc.createElement("style"); s.id = "lqaCss"; s.appendChild(doc.createTextNode(t)); doc.head.appendChild(s);
    H.classList.add("lqa-on");
  };

  var scan = function () {
    try {
      var hub = doc.getElementById("lqUxHub");
      if (hub) {
        var hp = hub.querySelector('[data-lqb="hub"] picture');
        if (hp) repoint(hp, POSE.hub, "hub");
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
      });
      [].forEach.call(doc.querySelectorAll(".lqux-energy .lqb-result"), function (/** @type {Element} */ m) { repoint(m, POSE.result, "result"); });
      [].forEach.call(doc.querySelectorAll(".zd-an"), function (/** @type {Element} */ l) {
        var inp = l.querySelector("input[value]"), n = inp ? Number(inp.getAttribute("value")) : -1;
        if (n >= 0 && n < 12) add(l, ZODIAC[n], "zodiac", l.querySelector(".zd-emo"));
      });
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
        if (list.some(function (r) { var l = [].slice.call(r.addedNodes); return l.length && l.some(function (n) { return !mine(n); }); })) later();
      }).observe(doc.body, { childList: true, subtree: true });
      W.addEventListener("lqux:hub", later);
      W.addEventListener("lqux:sheet", later);
    } catch (e) { /* the art layer must never break a page */ }
  };
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", start); else start();
})(typeof window !== "undefined" ? window : this);
