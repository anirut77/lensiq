/* lensiq-ux-deck.js — UX round slot S10c (owner entries 123 + 124, 2026-12-13): our own Master Hoo tarot deck (images
 * T00-T21 = major arcana, TW / TC / TS / TP 01-14 = wands / cups / swords / pentacles, 01 Ace ... 10, 11 Page, 12 Knight,
 * 13 Queen, 14 King) and card back (B04) instead of today's card art, behind the ONE UX switch of owner entry 113
 * (window.LQUX.on(), lensiq-config.js / lensiq-ux.js). Only the pictures change: card names, meanings, order, seeds and every
 * reading stay byte-identical (this file never reads or writes window.TAROT_KB, tarot.js state, a reading or a seed).
 *
 * Loaded only when the switch is on: no page names this file; lensiq-ux.js (S1) appends it from its MODULES list after
 * slot S10's art module, whose LQArt.DECK / face() / faceSet() name the files (AVIF / WebP + JPEG fallback, steps 240 / 480 px,
 * tools/ux-image-status.py). Switch OFF = never fetched; no request, no DOM. If it runs anyway while LQUX.on() is false it
 * only defines window.LQDeck (pure functions) and touches nothing.
 *
 * A card whose own art exists uses it; every other card keeps today's vendor file (the vendor deck is NOT removed: the owner
 * retires it once all 78 own cards exist). Where (fortune pages, <html class="lq-ft">; the hub fortune.html only with S10's
 * preview flag ?art=1, LQArt.allowed()):
 *   tarot.html cards (tarot.js buttons .tcard: spread, reading list, daily card) — CSS only: a stylesheet rule per own card
 *     paints our face over the page's <img> (CSS content image) once the card is turned over (.flip), and the card's numeral on
 *     the blank banner (::after). The markup inside #trResult stays byte-identical (locked ux-s3-result X2 compares it ON / OFF);
 *     a face-down card matches no rule, so its face of ours is never asked for (lazy). Backs (.tc-back, fan, deck) = B04
 *   the full-meaning window (.md) and S4's hub daily card (.lqt-card) — the page's own <img> (alt kept) moves into a <picture>
 *   share card — fortune-share-card.js (bytes unchanged, 1080 x 1350) draws a page's art in its art box; this file lends the
 *     open cards through window.LQShareArt("#trResult" / "#trDailyText"), the page-art hook of fortune-share.js, with the same
 *     files the page already shows (no extra request). It does not touch canvas toBlob or LQShare.model: S7's one-shot wrapper
 *     in its brand module stays the only one
 *   print — page print uses the same CSS (no print rule hides it)
 * Tests: tests/unit/ux-s10c-deck-1213.test.js. Missing art list (Thai, tools/tarot-missing.py):
 * ~/Desktop/LENSIQ-review/ux/TAROT-MINOR-MISSING-TH.md. */
(function (root) {
  "use strict";
  var W = /** @type {any} */ (root);
  var D = /** @type {Document|null} */ (typeof document !== "undefined" ? document : null);
  var ROMAN = ["0", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII",
    "XIX", "XX", "XXI"];
  /** a major arcana file of today's deck: vendor/tarot/mNN.jpg (tarot-kb.js) */
  var MAJOR = /(?:^|\/)vendor\/tarot\/m(\d\d)\.jpg(?:[?#]|$)/;
  /** a minor arcana file: vendor/tarot/<suit>NN.jpg, NN 01 Ace ... 14 King (tarot-kb.js) -> TW / TC / TS / TP NN */
  var MINOR = /(?:^|\/)vendor\/tarot\/(wands|cups|swords|pentacles)(\d\d)\.jpg(?:[?#]|$)/;
  var SUIT = { wands: "W", cups: "C", swords: "S", pentacles: "P" }, FILE = { W: "wands", C: "cups", S: "swords", P: "pentacles" };

  var art = function () { return W.LQArt && W.LQArt.DECK ? W.LQArt : null; };
  /** "T05" for vendor/tarot/m05.jpg (00-21), else "" @param {any} s */
  var codeOf = function (s) {
    var m = MAJOR.exec(String(s || "")), n = m ? Number(m[1]) : -1;
    return n >= 0 && n < 22 ? "T" + m[1] : "";
  };
  /** the own-art code of any card file: T05 (major) or TW01 / TC14 / TS07 / TP10 (minor), else "" @param {any} s */
  var cardOf = function (s) {
    var c = codeOf(s);
    if (c) return c;
    var m = MINOR.exec(String(s || "")), n = m ? Number(m[2]) : 0;
    return n >= 1 && n <= 14 ? "T" + SUIT[/** @type {string} */ (m[1])] + m[2] : "";
  };
  /** today's vendor file name of a code: T05 -> m05.jpg, TW01 -> wands01.jpg @param {string} c */
  var fileOf = function (c) {
    var m = /^T(?:(\d\d)|([WCSP])(\d\d))$/.exec(String(c || ""));
    return !m ? "" : m[1] ? "m" + m[1] + ".jpg" : FILE[/** @type {string} */ (m[2])] + m[3] + ".jpg";
  };
  /** is there a face of ours for this code? @param {any} c */
  var has = function (c) { var a = art(); return !!(a && Object.prototype.hasOwnProperty.call(a.DECK, String(c))); };
  /** "keep" = today's art (no face of ours) · "wait" = ours, card face down (no request) · "show" = ours, swap now
   * @param {any} s the img src @param {boolean} inCard inside a card button (.tcard / .lqt-card) @param {boolean} flipped turned over */
  var decide = function (s, inCard, flipped) {
    var c = cardOf(s);
    if (!c || !has(c)) return "keep";
    return inCard && !flipped ? "wait" : "show";
  };
  /** @param {any} c */
  var numeral = function (c) {
    var m = /^T(\d\d)$/.exec(String(c || "")), n = m ? Number(m[1]) : -1;
    if (n >= 0 && n < 22) return ROMAN[n];
    var k = /^T[WCSP](\d\d)$/.exec(String(c || "")), p = k ? Number(k[1]) : 0;
    return p >= 2 && p <= 10 ? ROMAN[p] : ""; // pips 2-10 carry their numeral; Ace and court cards none (no words on the card)
  };
  /** sources of a face for a card cssW px wide @param {any} c @param {any} cssW */
  var sources = function (c, cssW) {
    var a = art();
    if (!a || !has(c)) return null;
    var w = Math.round(Number(cssW) || 0);
    return { avif: a.faceSet(c, "avif"), webp: a.faceSet(c, "webp"), fallback: a.face(c, w || 120, "jpg"), sizes: (w > 0 ? w : 120) + "px" };
  };
  /** n cards (3:5) side by side, centred in the box x, y, w, h (the art box of the share card) @param {number} n
   * @param {number} x @param {number} y @param {number} w @param {number} h */
  var layout = function (n, x, y, w, h) {
    n = Math.max(0, Math.floor(n));
    if (!n) return [];
    var gap = n > 1 ? Math.min(24, w * 0.02) : 0, ch = h, cw = ch * 0.6;
    if (n * cw + (n - 1) * gap > w) { cw = (w - (n - 1) * gap) / n; ch = cw / 0.6; }
    var x0 = x + (w - (n * cw + (n - 1) * gap)) / 2, y0 = y + (h - ch) / 2, out = [];
    for (var i = 0; i < n; i++) out.push({ x: x0 + i * (cw + gap), y: y0, w: cw, h: ch });
    return out;
  };
  var on = function () { try { return !!(W.LQUX && typeof W.LQUX.on === "function" && W.LQUX.on() === true); } catch (e) { return false; } };
  /** card back (B04) as a CSS background, "" when B04 is not wired */
  var back = function () {
    var a = art();
    if (!a || !a.has("B04")) return "";
    var u = function (/** @type {string} */ f) { return 'url("' + a.src("B04", 150, f) + '")'; };
    return "background:" + u("jpg") + " center/cover no-repeat,#0e1430;background:image-set(" + u("avif") + ' type("image/avif"),' + u("webp") +
      ' type("image/webp"),' + u("jpg") + ' type("image/jpeg")) center/cover no-repeat,#0e1430;';
  };
  /* banner of our faces: about 84-92 % of the card height; numerals in the deck's violet */
  var CSS = ".lqd-face{position:relative;display:block;width:100%;height:100%;container-type:inline-size}" +
    ".lqd-pic{display:block;width:100%;height:100%}.lqd-pic img{display:block;width:100%;height:100%;object-fit:cover}" +
    ".md .lqd-face,.md .lqd-pic{height:auto}.md .lqd-pic img{height:auto;object-fit:contain}" +
    ".lqd-num{position:absolute;left:20%;right:20%;bottom:9.4%;height:6.4%;display:flex;align-items:center;justify-content:center;" +
    "font:700 10px/1 Georgia,'Times New Roman',serif;font-size:7.5cqw;letter-spacing:.04em;color:#4b2a7a;pointer-events:none}" +
    "html.lqd-on .lqd-rev{transform:rotate(180deg)}html.lqd-on .tcard.rev .lqd-face img,html.lqd-on .lqd-rev img{transform:none}" +
    "@media print{.lqd-face,.lqd-pic,.lqd-pic img{-webkit-print-color-adjust:exact;print-color-adjust:exact}}";

  var LQDeck = { ROMAN: ROMAN, CSS: CSS, codeOf: codeOf, cardOf: cardOf, fileOf: fileOf, has: has, decide: decide, numeral: numeral, sources: sources, layout: layout,
    back: back, on: on };
  W.LQDeck = LQDeck;
  if (!D || !on() || !art()) return;
  var doc = D, H = doc.documentElement;
  if (!/(^|\s)lq-ft(\s|$)/.test(String(H.className || ""))) return;
  var stored = null;
  try { stored = W.localStorage ? W.localStorage.getItem("lq-ux-art") : null; } catch (e) { stored = null; }
  var loc = W.location || {};
  if (!art().allowed(loc.pathname, loc.search, stored)) return;

  /* ---------- the page (switch on, art allowed) ---------- */
  var A = /** @type {any} */ (art());
  /** CSS content image of a face at a step (240 small cards, 480 the big daily card) @param {string} c @param {number} px */
  var content = function (c, px) {
    var u = function (/** @type {string} */ f) { return 'url("' + A.face(c, px, f) + '")'; };
    return "content:" + u("jpg") + ";content:image-set(" + u("avif") + ' type("image/avif"),' + u("webp") + ' type("image/webp"),' + u("jpg") + ' type("image/jpeg"))';
  };
  var faceCss = function () {
    var t = "html.lqd-on .tcard .tc-face{container-type:inline-size}" +
      "html.lqd-on .tcard .tc-face::after{position:absolute;left:20%;right:20%;bottom:9.4%;height:6.4%;display:flex;align-items:center;" +
      "justify-content:center;font:700 10px/1 Georgia,'Times New Roman',serif;font-size:7.5cqw;letter-spacing:.04em;color:#4b2a7a;pointer-events:none}" +
      "html.lqd-on .tcard.rev .tc-face::after{bottom:auto;top:9.4%;transform:rotate(180deg)}";
    Object.keys(A.DECK).sort().forEach(function (c) {
      var f = '[src$="tarot/' + fileOf(c) + '"]', n = numeral(c);
      t += "html.lqd-on .tcard.flip .tc-face img" + f + "{" + content(c, 60) + "}";
      t += "html.lqd-on #trDailyCard.flip .tc-face img" + f + "{" + content(c, 200) + "}";
      if (n) t += "html.lqd-on .tcard.flip .tc-face:has(> img" + f + ')::after{content:"' + n + '"}';
    });
    return t;
  };
  var style = function () {
    if (doc.getElementById("lqdCss") || !doc.head) return;
    var b = back(), t = CSS + faceCss();
    if (b) t += "html.lqd-on .tc-back,html.lqd-on .fcard,html.lqd-on .tr-deck i{" + b + "}";
    var s = doc.createElement("style"); s.id = "lqdCss"; s.appendChild(doc.createTextNode(t)); doc.head.appendChild(s);
    H.classList.add("lqd-on");
  };
  /** CSS px width of the box that holds img @param {Element} img */
  var widthOf = function (img) {
    var host = img.closest(".md,.lqt-card") || img;
    try { var r = host.getBoundingClientRect(); return r && r.width > 0 ? r.width : 0; } catch (e) { return 0; }
  };
  /** the full-meaning window / the hub daily card: put our face on the page's own img (alt kept) @param {any} img @param {string} code */
  var show = function (img, code) {
    var s = sources(code, widthOf(img));
    if (!s) return;
    var wrap = img.parentElement && img.parentElement.classList.contains("lqd-pic") ? img.parentElement.parentElement : null;
    if (!wrap) {
      wrap = doc.createElement("span"); wrap.className = "lqd-face";
      var pic = doc.createElement("picture"); pic.className = "lqd-pic";
      ["avif", "webp"].forEach(function (f) { var so = doc.createElement("source"); so.setAttribute("type", "image/" + f); pic.appendChild(so); });
      var num = doc.createElement("span"); num.className = "lqd-num"; num.setAttribute("aria-hidden", "true");
      img.parentNode.insertBefore(wrap, img);
      pic.appendChild(img); wrap.appendChild(pic); wrap.appendChild(num);
    }
    var so2 = wrap.querySelectorAll("source");
    so2[0].setAttribute("srcset", s.avif); so2[0].setAttribute("sizes", s.sizes);
    so2[1].setAttribute("srcset", s.webp); so2[1].setAttribute("sizes", s.sizes);
    img.setAttribute("loading", "lazy"); img.setAttribute("decoding", "async");
    img.setAttribute("sizes", s.sizes); img.setAttribute("srcset", A.faceSet(code, "jpg"));
    img.setAttribute("src", s.fallback);
    var n = wrap.querySelector(".lqd-num");
    if (n && n.firstChild === null && numeral(code)) n.appendChild(doc.createTextNode(numeral(code)));
    wrap.classList.toggle("lqd-rev", img.classList.contains("rev"));
    wrap.setAttribute("data-lqd", code);
    img.setAttribute("data-lqd", code);
  };
  /** @param {any} img */
  var one = function (img) {
    if (img.hasAttribute("data-lqd")) return; // ours already
    var cur = img.getAttribute("src") || "";
    if (decide(cur, false, true) === "show") show(img, cardOf(cur));
  };

  /* the share card draws the same files the page shows (CSS face of a turned-over card: already fetched -> cache) */
  var cache = /** @type {any} */ ({});
  /** @param {string} code @param {number} px */
  var faceImage = function (code, px) {
    var key = code + "@" + px;
    if (cache[key]) return cache[key];
    var fmts = ["avif", "webp", "jpg"], i = new W.Image();
    i.decoding = "async";
    i.onerror = function () { fmts.shift(); if (fmts.length) i.src = A.face(code, px, fmts[0]); };
    i.src = A.face(code, px, fmts[0]);
    cache[key] = i; return i;
  };
  /** turned-over cards of the page: their own face images, ready for the share card */
  var prime = function () {
    [].forEach.call(doc.querySelectorAll(".tcard.flip .tc-face img[src]"), function (/** @type {any} */ im) {
      var c = cardOf(im.getAttribute("src"));
      if (c && has(c)) faceImage(c, im.closest("#trDailyCard") ? 200 : 60);
    });
  };
  /** @param {string} sel @param {number} px */
  var lend = function (sel, px) {
    /** @param {any} c @param {number} x @param {number} y @param {number} w @param {number} h */
    return function (c, x, y, w, h) {
      var list = [];
      [].forEach.call(doc.querySelectorAll(sel), function (/** @type {any} */ im) {
        var code = cardOf(im.getAttribute("src")), own = code && has(code) ? faceImage(code, px) : null, pic = own && own.complete && own.naturalWidth > 0 ? own : im;
        if (pic.complete && pic.naturalWidth > 0) list.push({ pic: pic, code: pic === own ? code : "", rev: !!(im.closest(".tcard.rev")) });
      });
      layout(Math.min(list.length, 10), x, y, w, h).forEach(function (b, i) {
        var it = list[i], k = Math.max(b.w / it.pic.naturalWidth, b.h / it.pic.naturalHeight), dw = it.pic.naturalWidth * k, dh = it.pic.naturalHeight * k;
        var r = Math.max(4, b.w * 0.05), box = function () { c.beginPath(); if (c.roundRect) c.roundRect(b.x, b.y, b.w, b.h, r); else c.rect(b.x, b.y, b.w, b.h); };
        c.save(); box(); c.clip();
        if (it.rev) { c.translate(b.x + b.w / 2, b.y + b.h / 2); c.rotate(Math.PI); c.translate(-(b.x + b.w / 2), -(b.y + b.h / 2)); }
        c.drawImage(it.pic, b.x + (b.w - dw) / 2, b.y + (b.h - dh) / 2, dw, dh); // 5-argument form: covers the 3:5 box
        if (it.code && numeral(it.code)) {
          c.fillStyle = "#4b2a7a"; c.textAlign = "center"; c.textBaseline = "middle";
          c.font = "700 " + Math.round(b.w * 0.075) + "px Georgia, 'Times New Roman', serif";
          c.fillText(numeral(it.code), b.x + b.w / 2, b.y + b.h * (1 - 0.094 - 0.032));
        }
        c.restore();
        c.save(); box(); c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 2; c.stroke(); c.restore();
      });
    };
  };
  var lendAll = function () {
    try {
      if (typeof W.LQShareArt !== "function") return;
      W.LQShareArt("#trResult", lend("#trResult .tr-read .tcard img", 60));
      W.LQShareArt("#trDailyText", lend("#trDailyCard img", 200));
    } catch (e) { /* no share art: the card stays as today */ }
  };

  var scan = function () {
    try {
      [].forEach.call(doc.querySelectorAll('.md img[src*="vendor/tarot/"],.lqt-card img[src*="vendor/tarot/"]'), one);
      prime();
    } catch (e) { /* the deck layer must never break a page */ }
  };
  /** @param {any} n */
  var mine = function (n) {
    var e = n && (n.nodeType === 1 ? n : n.parentElement);
    return !!(e && e.closest && e.closest(".lqd-face"));
  };
  var timer = 0;
  var later = function () { if (!timer) timer = setTimeout(function () { timer = 0; scan(); }, 30); };
  var start = function () {
    try {
      if (!doc.body) return;
      style(); scan(); lendAll();
      new W.MutationObserver(function (/** @type {MutationRecord[]} */ list) {
        // the hub card / full-meaning window: swap at once (before the browser fetches today's file); turned-over cards: prime
        if (list.some(function (r) { return r.type === "childList" && [].some.call(r.addedNodes, function (/** @type {any} */ n) { return n.nodeType === 1 && !mine(n); }); })) scan();
        else if (list.some(function (r) { var t = /** @type {any} */ (r.target); return r.type === "attributes" && t.classList && t.classList.contains("tcard"); })) later();
      }).observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
    } catch (e) { /* the deck layer must never break a page */ }
  };
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", start); else start();
})(typeof window !== "undefined" ? window : this);
