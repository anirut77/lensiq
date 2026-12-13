/* lensiq-ux-deck.js — UX round slot S10c (owner entry 123, 2026-12-13 16:30 "tarot art swap APPROVED"): our own Master Hoo
 * tarot deck (ux/images-in/T00-T21) and card back (B04) instead of today's card art, behind the ONE UX switch of owner
 * entry 113 (window.LQUX.on(), lensiq-config.js / lensiq-ux.js). Only the pictures change: card names, meanings, order, seeds and
 * every reading stay byte-identical (this file never reads or writes window.TAROT_KB, tarot.js state, a reading or a seed).
 *
 * Loaded only when the switch is on: no page names this file; lensiq-ux.js (S1) appends it from its MODULES list after
 * slot S10's art module, whose LQArt.DECK / face() / faceSet() name the files (AVIF / WebP + JPEG fallback,
 * steps 240 / 480 px, tools/ux-image-status.py). Switch OFF = never fetched; no request, no DOM. If it runs anyway while
 * LQUX.on() is false it only defines window.LQDeck (pure functions) and touches nothing.
 *
 * Where (fortune pages, <html class="lq-ft">; the hub fortune.html only with S10's preview flag ?art=1, LQArt.allowed()):
 *   tarot.html — card faces in the spread, the reading list, the full-meaning window and the daily card (#trDailyImg); card
 *     backs (.tc-back, the fan .fcard, the deck .tr-deck i) = B04
 *   fortune.html?art=1 — S4's daily card (.lqt-img; its back .lqt-back is already B04 by slot S10's art module)
 *   share card — fortune-share-card.js (bytes unchanged, 1080 x 1350) draws a page's art in its art box; this file lends the
 *     open cards through window.LQShareArt("#trResult" / "#trDailyText"), the page-art hook of fortune-share.js. It does not
 *     touch canvas toBlob or LQShare.model: S7's one-shot wrapper in its brand module stays the only one
 *   print — the print copy (fortune-share.js) clones the result with our <picture>s; nothing here hides them in print
 * Lazy: the page's own <img> is reused (its alt text stays); a face of ours is asked for only when its card is shown (turned
 * over, or outside a card button): a face-down card holds no src at all (no request) until tarot.js turns it over. A card
 * without art of ours (all 56 minor arcana; a major whose file failed the checks) keeps today's file untouched. The blank
 * banner of our faces carries the card's own roman numeral (the same as tarot-kb.js); names stay where the page writes them.
 * Tests: tests/unit/ux-s10c-deck-1213.test.js. Missing art list (Thai): ~/Desktop/LENSIQ-review/ux/TAROT-MINOR-MISSING-TH.md. */
(function (root) {
  "use strict";
  var W = /** @type {any} */ (root);
  var D = /** @type {Document|null} */ (typeof document !== "undefined" ? document : null);
  var ROMAN = ["0", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII",
    "XIX", "XX", "XXI"];
  /** a major arcana file of today's deck: vendor/tarot/mNN.jpg (tarot-kb.js) */
  var MAJOR = /(?:^|\/)vendor\/tarot\/m(\d\d)\.jpg(?:[?#]|$)/;

  var art = function () { return W.LQArt && W.LQArt.DECK ? W.LQArt : null; };
  /** "T05" for vendor/tarot/m05.jpg (00-21), else "" @param {any} s */
  var codeOf = function (s) {
    var m = MAJOR.exec(String(s || "")), n = m ? Number(m[1]) : -1;
    return n >= 0 && n < 22 ? "T" + m[1] : "";
  };
  /** is there a face of ours for this code? @param {any} c */
  var has = function (c) { var a = art(); return !!(a && Object.prototype.hasOwnProperty.call(a.DECK, String(c))); };
  /** "keep" = today's art (no face of ours) · "wait" = ours, card face down (no request) · "show" = ours, swap now
   * @param {any} s the img src @param {boolean} inCard inside a card button (.tcard / .lqt-card) @param {boolean} flipped turned over */
  var decide = function (s, inCard, flipped) {
    var c = codeOf(s);
    if (!c || !has(c)) return "keep";
    return inCard && !flipped ? "wait" : "show";
  };
  /** @param {any} c */
  var numeral = function (c) { var m = /^T(\d\d)$/.exec(String(c || "")), n = m ? Number(m[1]) : -1; return n >= 0 && n < 22 ? ROMAN[n] : ""; };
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

  var LQDeck = { ROMAN: ROMAN, CSS: CSS, codeOf: codeOf, has: has, decide: decide, numeral: numeral, sources: sources, layout: layout,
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
  var CARD = ".tcard,.lqt-card";
  var style = function () {
    if (doc.getElementById("lqdCss") || !doc.head) return;
    var b = back(), t = CSS;
    if (b) t += "html.lqd-on .tc-back,html.lqd-on .fcard,html.lqd-on .tr-deck i{" + b + "}";
    var s = doc.createElement("style"); s.id = "lqdCss"; s.appendChild(doc.createTextNode(t)); doc.head.appendChild(s);
    H.classList.add("lqd-on");
  };
  /** CSS px width of the card that holds img @param {Element} img */
  var widthOf = function (img) {
    var host = img.closest(CARD + ",.md") || img;
    try { var r = host.getBoundingClientRect(); return r && r.width > 0 ? r.width : 0; } catch (e) { return 0; }
  };
  /** put our face on img (the page's own element, alt kept) @param {any} img @param {string} code */
  var show = function (img, code) {
    var card = img.closest(CARD), s = sources(code, widthOf(img));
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
    img.setAttribute("sizes", s.sizes); img.setAttribute("srcset", W.LQArt.faceSet(code, "jpg"));
    img.setAttribute("src", s.fallback);
    img.removeAttribute("data-lqd-src");
    var n = wrap.querySelector(".lqd-num");
    if (n && n.firstChild === null) n.appendChild(doc.createTextNode(numeral(code)));
    wrap.classList.toggle("lqd-rev", card ? card.classList.contains("rev") : img.classList.contains("rev"));
    wrap.setAttribute("data-lqd", code);
    img.setAttribute("data-lqd", code);
  };
  /** one <img> of the page @param {any} img */
  var one = function (img) {
    var cur = img.getAttribute("data-lqd-src") || img.getAttribute("src") || "";
    if (img.hasAttribute("data-lqd") && !img.hasAttribute("data-lqd-src")) return; // ours already
    var card = img.closest(CARD);
    var flipped = !!card && (card.classList.contains("flip") || card.classList.contains("open"));
    var what = decide(cur, !!card && card.classList.contains("tcard"), flipped);
    if (what === "keep") return;
    if (what === "wait") {
      if (img.hasAttribute("src")) { img.setAttribute("data-lqd-src", cur); img.removeAttribute("src"); }
      return;
    }
    show(img, codeOf(cur));
  };
  var scan = function (/** @type {any} */ from) {
    try {
      var r = from && from.querySelectorAll ? from : doc;
      [].forEach.call(r.querySelectorAll('img[src*="vendor/tarot/m"],img[data-lqd-src],img[data-lqd]'), one);
      if (r.matches && r.matches("img")) one(r);
    } catch (e) { /* the deck layer must never break a page */ }
  };

  /* share card: the open cards of the tarot result / the daily card, drawn in the art box of fortune-share-card.js */
  /** @param {string} sel */
  var lend = function (sel) {
    /** @param {any} c @param {number} x @param {number} y @param {number} w @param {number} h */
    return function (c, x, y, w, h) {
      var list = [].filter.call(doc.querySelectorAll(sel), function (/** @type {any} */ im) {
        return im.complete && im.naturalWidth > 0 && !im.hasAttribute("data-lqd-src");
      });
      var boxes = layout(Math.min(list.length, 10), x, y, w, h);
      boxes.forEach(function (b, i) {
        var im = /** @type {any} */ (list[i]), card = im.closest(".tcard"), rev = card ? card.classList.contains("rev") : im.classList.contains("rev");
        // cover the 3:5 box with the whole picture (5-argument drawImage: an <img> with srcset reports density-corrected natural
        // sizes, which the source-rectangle form of some browsers does not apply)
        var code = im.getAttribute("data-lqd") || "", k = Math.max(b.w / im.naturalWidth, b.h / im.naturalHeight);
        var dw = im.naturalWidth * k, dh = im.naturalHeight * k;
        c.save();
        c.beginPath(); if (c.roundRect) c.roundRect(b.x, b.y, b.w, b.h, Math.max(4, b.w * 0.05)); else c.rect(b.x, b.y, b.w, b.h); c.clip();
        if (rev) { c.translate(b.x + b.w / 2, b.y + b.h / 2); c.rotate(Math.PI); c.translate(-(b.x + b.w / 2), -(b.y + b.h / 2)); }
        c.drawImage(im, b.x + (b.w - dw) / 2, b.y + (b.h - dh) / 2, dw, dh);
        if (code && numeral(code)) {
          c.fillStyle = "#4b2a7a"; c.textAlign = "center"; c.textBaseline = "middle";
          c.font = "700 " + Math.round(b.w * 0.075) + "px Georgia, 'Times New Roman', serif";
          c.fillText(numeral(code), b.x + b.w / 2, b.y + b.h * (1 - 0.094 - 0.032));
        }
        c.restore();
        c.save(); c.beginPath(); if (c.roundRect) c.roundRect(b.x, b.y, b.w, b.h, Math.max(4, b.w * 0.05)); else c.rect(b.x, b.y, b.w, b.h);
        c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 2; c.stroke(); c.restore();
      });
    };
  };
  var lendAll = function () {
    try {
      if (typeof W.LQShareArt !== "function") return;
      W.LQShareArt("#trResult", lend("#trResult .tr-read .tcard img"));
      W.LQShareArt("#trDailyText", lend("#trDailyCard img"));
    } catch (e) { /* no share art: the card stays as today */ }
  };

  /** @param {any} n */
  var mine = function (n) {
    var e = n && (n.nodeType === 1 ? n : n.parentElement);
    return !!(e && e.closest && e.closest(".lqd-face"));
  };
  var start = function () {
    try {
      if (!doc.body) return;
      style(); scan(doc); lendAll();
      new W.MutationObserver(function (/** @type {MutationRecord[]} */ list) {
        list.forEach(function (r) {
          if (r.type === "attributes") {
            var t = /** @type {any} */ (r.target);
            if (t.matches && t.matches(CARD)) scan(t);
            return;
          }
          [].forEach.call(r.addedNodes, function (/** @type {any} */ n) { if (n.nodeType === 1 && !mine(n)) scan(n); });
        });
      }).observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
    } catch (e) { /* the deck layer must never break a page */ }
  };
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", start); else start();
})(typeof window !== "undefined" ? window : this);
