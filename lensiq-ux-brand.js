/* lensiq-ux-brand.js — UX round brand layer (owner entries 114 + 115, slot S7): the consumer fortune brand ฝากดวง and its
 * mascot หมอฮู้, behind the ONE UX switch of owner entry 113 (window.LQUX.on(), lensiq-config.js / lensiq-ux.js).
 *
 * Loaded only when the switch is on: no page names this file; lensiq-ux.js (S1) appends it from its MODULES list, and
 * lensiq-config.js loads lensiq-ux.js only when LQUX.on() is true. Switch OFF = this file is never fetched, no image under
 * art/brand/ is asked for, the favicon, the title and the DOM stay as today. If it runs anyway while LQUX.on() is false it
 * only defines window.LQBrand (pure functions) and touches nothing.
 *
 * The ONE place for the names (TH ฝากดวง / หมอฮู้; EN and ZH "FakDuang" + the mascot name, both DRAFTS for the owner:
 * docs/UX-TEXT-DRAFTS-S7.md). B2B products (OMR, exam, gate, crowd, …) keep LENSIQ: the brand is applied only on fortune pages
 * (<html class="lq-ft">).
 *
 * window.LQBrand (for the other UX slots):
 *   name([lang]) / mascotName([lang])     brand / mascot name in th | en | zh (default: the page language)
 *   mascotSrc(size, fmt)                   "art/brand/mor-hoo-<64|192|512>.<avif|webp|png>" (size rounds up; PNG at most 192)
 *   iconSrc(size, variant, fmt)            the app icon, variant "night" (default) or "cream" (print / kiosk)
 *   mount(el, kind)                        adds หมอฮู้ to el (kind: hub | sheet | ritual | result | any other = append), once;
 *                                          returns the element, or null when the switch is off
 *   brandTitle(title, lang), fortunePage(htmlClass), iconVariant(kiosk), iconSources(kiosk), paintCard(ctx, w, h, img, lang)
 *
 * When on, on fortune pages only:
 *   - title "… | LENSIQ" -> "… | ฝากดวง" (FakDuang in EN / ZH); favicon + apple-touch-icon = the app icon (night; cream in kiosk)
 *   - header logo: the ฝากดวง icon + name (the LENSIQ mark is hidden by CSS, not removed; print uses the cream icon)
 *   - หมอฮู้ on S1's hub topic picker (#lqUxHub) and its bottom sheet heading (#lqUxSheet h2), S2's ritual steps (dialog.lqr),
 *     S3's result frame ("พลังของวันนี้" box .lqux-energy) and the share card (fortune-share-card.js): each hook runs only if that
 *     module's element / object exists (feature detection; no S1-S5 file is edited)
 *   - share card: the header mark (LENSIQ) of the 1080 x 1350 card is painted over with หมอฮู้ + ฝากดวง. fortune-share-card.js
 *     keeps its bytes: LQShare.model is wrapped at run time and arms a one-shot hook on the very next canvas toBlob of that card
 *     (removed again in the same task). Nothing else on the card changes; off = the card is byte-identical to today.
 *   - crisis / calm state: the mascot is hidden; print: the mascot is not printed
 * Readings stay byte-identical: nothing here reads or writes a reading, a seed or the card text. Images are lazy and small
 * (AVIF / WebP, PNG fallback <= 192 px); sizes and bytes: docs/UX-TEXT-DRAFTS-S7.md. Tests: tests/unit/ux-s7-brand-1213.test.js,
 * tests/e2e/ux-s7-brand-1213.e2e.mjs. */
(function (root) {
  "use strict";
  var W = /** @type {any} */ (root);
  var D = /** @type {Document|null} */ (typeof document !== "undefined" ? document : null);

  /* ---------- names and words: the ONE place for every name (owner entries 114-117; a rename is one change here).
   * DRAFT for the owner / expert: EN and ZH names are placeholders until the owner decides; EN and ZH hold no Thai. ---------- */
  var NAMES = {
    brand: { th: "ฝากดวง", en: "FakDuang", zh: "FakDuang" },            // consumer fortune brand (B2B products stay LENSIQ)
    fakjai: { th: "ฝากใจ", en: "FakJai", zh: "FakJai" },                // venting room (S8 module), working name
    "mor-hoo": { th: "หมอฮู้", en: "Master Hoo", zh: "胡大师" },         // fortune mascot (owner entry 116/117)
    "p-hoo": { th: "พี่ฮู้", en: "P'Hoo", zh: "胡哥" }                  // ฝากใจ mascot: same owl, hoodie, no glasses (EN / ZH: owner entry 132)
  };
  /** which names are still drafts, per language */
  var DRAFT = { th: false, en: true, zh: true };
  /** words with {brand} / {mascot} filled from NAMES at run time */
  var TEXT = {
    th: { "logo.aria": "{brand} หน้าแรกดูดวง", "mascot.alt": "{mascot} ผู้ช่วยของ{brand}" },
    en: { "logo.aria": "{brand}, fortune home", "mascot.alt": "{mascot}, the {brand} helper" },
    zh: { "logo.aria": "{brand} 占卜首页", "mascot.alt": "{mascot}，{brand} 的小助手" }
  };
  /** mascot art per mascot id: พี่ฮู้ uses the หมอฮู้ files until V01 lands (tools/ux-images.py) */
  var ART = { "mor-hoo": "mor-hoo", "p-hoo": "mor-hoo" };
  /** poses offered to the slots (art/ux/manifest.json of tools/ux-images.py: code -> name + sizes); no page uses one yet:
   * wiring is slot S10's (mascotPicture(kind, px, code) / poseSrc) */
  var POSES = { P01: { name: "mor-hoo-p01", sizes: [64, 192, 512] }, P02: { name: "mor-hoo-p02", sizes: [64, 192, 512] } };
  /** mascot size in CSS px per placement (the file is picked for 2x screens) */
  var KINDS = { hub: 56, sheet: 28, ritual: 56, result: 44, logo: 28 };

  /* ---------- assets ---------- */
  var DIR = "art/brand/", SIZES = [64, 192, 512], FMT = ["avif", "webp", "png"], PNG_MAX = 192;
  var BASES = ["mor-hoo", "fakduang-icon-night", "fakduang-icon-cream"];
  /** @param {any} s */
  var fit = function (s) { var n = Number(s) || 0; for (var i = 0; i < SIZES.length; i++) if (n <= SIZES[i]) return SIZES[i]; return SIZES[SIZES.length - 1]; };
  /** @param {string} base @param {any} size @param {any} fmt */
  var file = function (base, size, fmt) {
    var f = FMT.indexOf(fmt) >= 0 ? fmt : "png", n = fit(size);
    if (f === "png" && n > PNG_MAX) n = PNG_MAX;
    return DIR + base + "-" + n + "." + f;
  };
  /** @param {any} size @param {any} [fmt] @param {any} [who] mascot id (default mor-hoo) */
  var mascotSrc = function (size, fmt, who) { return file(/** @type {any} */ (ART)[String(who)] || "mor-hoo", size, fmt); };
  /** art/ux/<name>-<n>.<fmt> of a wired pose, or "" @param {any} code @param {any} size @param {any} [fmt] */
  var poseSrc = function (code, size, fmt) {
    var c = String(code || "").toUpperCase(), e = /** @type {any} */ (POSES)[c];
    if (!e) return "";
    var z = e.sizes;
    var f = FMT.indexOf(fmt) >= 0 ? fmt : "png", s = Number(size) || 0, n = z[z.length - 1];
    for (var i = 0; i < z.length; i++) if (s <= z[i]) { n = z[i]; break; }
    if (f === "png") while (n > PNG_MAX && z.indexOf(n) > 0) n = z[z.indexOf(n) - 1];
    return "art/ux/" + e.name + "-" + n + "." + f;
  };
  /** @param {any} size @param {any} [variant] @param {any} [fmt] */
  var iconSrc = function (size, variant, fmt) { return file("fakduang-icon-" + (variant === "cream" ? "cream" : "night"), size, fmt); };
  var ASSETS = [];
  BASES.forEach(function (b) {
    SIZES.forEach(function (n) { FMT.forEach(function (f) { if (!(f === "png" && n > PNG_MAX)) ASSETS.push(DIR + b + "-" + n + "." + f); }); });
  });

  /* ---------- pure rules ---------- */
  /** @param {any} l */
  var langOf = function (l) { var s = String(l || ""); return /^zh/.test(s) ? "zh" : /^en/.test(s) ? "en" : "th"; };
  var pageLang = function () {
    try { return langOf((W.LQI18N && W.LQI18N.lang) || (D && D.documentElement && D.documentElement.lang) || "th"); } catch (e) { return "th"; }
  };
  /** @param {string} id @param {any} l */
  var pick = function (id, l) { return /** @type {any} */ (NAMES)[id][langOf(l === undefined ? pageLang() : l)]; };
  /** name([lang]) = the brand; name("fakjai", [lang]) = another product name of NAMES @param {any} [a] @param {any} [b] */
  var name = function (a, b) { return a === "fakjai" ? pick("fakjai", b) : pick("brand", a); };
  /** mascotName([lang]) = หมอฮู้; mascotName("p-hoo" | "mor-hoo", [lang]) @param {any} [a] @param {any} [b] */
  var mascotName = function (a, b) { return a === "p-hoo" || a === "mor-hoo" ? pick(a, b) : pick("mor-hoo", a); };
  /** @param {string} k @param {any} [l] */
  var tx = function (k, l) {
    var d = /** @type {any} */ (TEXT)[langOf(l === undefined ? pageLang() : l)], t = (d && d[k]) || /** @type {any} */ (TEXT.th)[k] || k;
    return t.replace("{brand}", name(l)).replace("{mascot}", mascotName(l));
  };
  var esc = function (/** @type {string} */ s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); };
  var OLD = new RegExp("\\|\\s*(?:LENSIQ|" + ["th", "en", "zh"].map(function (l) { return esc(NAMES.brand[/** @type {"th"} */ (l)]); }).join("|") + ")\\s*$");
  /** "… | LENSIQ" -> "… | <brand>"; only the trailing brand of a fortune page title; idempotent @param {any} t @param {any} [l] */
  var brandTitle = function (t, l) { return String(t == null ? "" : t).replace(OLD, "| " + name(l)); };
  /** @param {any} cls the <html> class list */
  var fortunePage = function (cls) { return /(^|\s)lq-ft(\s|$)/.test(String(cls || "")); };
  /** @param {any} kiosk */
  var iconVariant = function (kiosk) { return kiosk ? "cream" : "night"; };
  /** <picture> sources of the app icon: kiosk = cream only; else print = cream, screen = night @param {any} kiosk */
  var iconSources = function (kiosk) {
    var set = function (/** @type {string} */ v, /** @type {string} */ media) {
      return [{ media: media, type: "image/avif", srcset: iconSrc(64, v, "avif") }, { media: media, type: "image/webp", srcset: iconSrc(64, v, "webp") }];
    };
    return kiosk ? set("cream", "") : set("cream", "print").concat(set("night", ""));
  };
  var FONT = 'Prompt, "PingFang SC", "Noto Sans SC", "Microsoft YaHei", system-ui, sans-serif';
  /** paints หมอฮู้ + the brand name over the header mark of the share card (fortune-share-card.js draws LENSIQ at x 72-300,
   * y 64-128 on 1080 x 1350); the same background is laid first, nothing outside x 60-480, y 50-142 is touched
   * @param {any} c 2d context @param {number} w @param {number} h @param {any} img a loaded mascot image or null @param {any} l */
  var paintCard = function (c, w, h, img, l) {
    c.save();
    var g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#0e1430"); g.addColorStop(1, "#24195e");
    c.fillStyle = g; c.fillRect(60, 52, 420, 88);
    var rg = c.createRadialGradient(w / 2, 380, 40, w / 2, 380, 560); rg.addColorStop(0, "rgba(103,79,242,.45)"); rg.addColorStop(1, "rgba(14,20,48,0)");
    c.fillStyle = rg; c.fillRect(60, 52, 420, 88);
    var x = 72;
    if (img && img.complete && img.naturalWidth > 0) { c.drawImage(img, 64, 50, 92, 92); x = 166; }
    c.font = "700 40px " + FONT; c.textAlign = "left"; c.textBaseline = "middle"; c.fillStyle = "#fff";
    c.fillText(name(l), x, 96);
    c.restore();
  };
  var on = function () { try { return !!(W.LQUX && typeof W.LQUX.on === "function" && W.LQUX.on() === true); } catch (e) { return false; } };

  /* ---------- DOM pieces (used only when on) ---------- */
  /** @param {string} kind @param {Array<any>} srcs @param {string} png @param {number} px @param {boolean} lazy */
  var picture = function (kind, srcs, png, px, lazy) {
    var d = /** @type {Document} */ (D), p = d.createElement("picture");
    p.className = "lqb-pic lqb-" + kind + (kind === "logo" ? "" : " lqb-m");
    p.setAttribute("data-lqb", kind); p.setAttribute("aria-hidden", "true");
    srcs.forEach(function (s) {
      var e = d.createElement("source");
      if (s.media) e.setAttribute("media", s.media);
      e.setAttribute("type", s.type); e.setAttribute("srcset", s.srcset); p.appendChild(e);
    });
    var i = d.createElement("img");
    i.setAttribute("src", png); i.setAttribute("width", String(px)); i.setAttribute("height", String(px)); i.setAttribute("alt", "");
    i.setAttribute("loading", lazy ? "lazy" : "eager"); i.setAttribute("decoding", "async");
    p.appendChild(i);
    return p;
  };
  /** หมอฮู้ (or a shipped pose such as P01) as a lazy <picture> @param {string} kind @param {number} [size] @param {string} [pose] */
  var mascotPicture = function (kind, size, pose) {
    var px = size || /** @type {any} */ (KINDS)[kind] || 44, n = px * 2;
    /** @param {string} f */
    var src = function (f) { return (pose && poseSrc(pose, n, f)) || mascotSrc(n, f); };
    return picture(kind, [{ type: "image/avif", srcset: src("avif") }, { type: "image/webp", srcset: src("webp") }], src("png"), px, true);
  };
  /** adds หมอฮู้ to el once; null when off @param {any} el @param {string} kind */
  var mount = function (el, kind) {
    if (!on() || !D || !el || typeof el.querySelector !== "function") return null;
    var k = String(kind || "badge");
    var had = el.querySelector('[data-lqb="' + k + '"]');
    if (had) return had;
    var m;
    if (k === "hub") {
      m = D.createElement("figure"); m.className = "lqb-hub lqb-m"; m.setAttribute("data-lqb", "hub"); m.setAttribute("data-i18n-skip", "");
      m.setAttribute("role", "img"); m.setAttribute("data-lqb-aria", "mascot.alt"); m.setAttribute("aria-label", tx("mascot.alt"));
      var p = mascotPicture("hubpic", KINDS.hub); p.removeAttribute("data-lqb"); m.appendChild(p); // poses (P01 …) are wired by S10
      var cap = D.createElement("figcaption"); cap.setAttribute("aria-hidden", "true"); cap.setAttribute("data-lqb-name", "mascot"); cap.textContent = mascotName();
      m.appendChild(cap);
      el.insertBefore(m, el.firstChild);
    } else {
      m = mascotPicture(k);
      if (k === "ritual") { var h = el.querySelector("h2"); el.insertBefore(m, h && h.parentNode === el ? h : el.firstChild); }
      else if (k === "result") el.insertBefore(m, el.firstChild);
      else el.appendChild(m);
    }
    return m;
  };

  var LQBrand = W.LQBrand = {
    NAMES: NAMES, DRAFT: DRAFT, TEXT: TEXT, KINDS: KINDS, ASSETS: ASSETS,
    ART: ART, POSES: POSES, poseSrc: poseSrc,
    on: on, name: name, mascotName: mascotName, mascotSrc: mascotSrc, iconSrc: iconSrc, mount: mount,
    brandTitle: brandTitle, fortunePage: fortunePage, iconVariant: iconVariant, iconSources: iconSources, paintCard: paintCard
  };
  if (!D || !on()) return;

  /* ---------- the page (switch on) ---------- */
  var doc = D, H = doc.documentElement;
  var kioskNow = function () {
    var U = W.LQUX, search = String((W.location && W.location.search) || "");
    if (U && typeof U.kiosk === "function") return !!U.kiosk(search, W.LENSIQ_SHARED_DEVICE === true, doc.body ? doc.body.className : "");
    return /[?&](?:kiosk|booth)(?:[=&#]|$)/.test(search);
  };
  var CSS = "a.logo[data-lqb-logo] .logo-mark,a.logo[data-lqb-logo] .logo-word{display:none}" +
    ".lqb-logo{display:inline-flex;align-items:center;gap:10px;letter-spacing:0}.lqb-word{letter-spacing:.02em}" +
    ".lqb-pic{display:inline-block;flex:none;line-height:0}.lqb-pic img{display:block;width:100%;height:100%;object-fit:contain}" +
    ".lqb-logo .lqb-pic{width:28px;height:28px;border-radius:7px;overflow:hidden}" +
    "#lqUxHub .lqb-hub{float:right;display:flex;flex-direction:column;align-items:center;gap:2px;width:64px;margin:-2px 0 4px 10px}" +
    ".lqb-hub .lqb-pic{width:56px;height:56px}.lqb-hub figcaption{font-size:.72rem;line-height:1.2;font-weight:600;color:inherit;opacity:.9;text-align:center}" +
    "#lqUxHub .lqux-tiles{clear:both}" +
    "#lqUxSheet h2 .lqb-sheet{width:28px;height:28px;margin-left:auto}" +
    ".lqr .lqb-ritual{display:block;width:56px;height:56px;margin:2px auto 0}" +
    ".lqux-energy .lqb-result{display:block;width:44px;height:44px;margin:0 auto 4px}" +
    "html[data-lq-crisis] .lqb-m,html[data-lq-calm] .lqb-m{display:none!important}@media print{.lqb-m{display:none!important}}";
  var css = function () {
    if (doc.getElementById("lqbCss") || !doc.head) return;
    var s = doc.createElement("style"); s.id = "lqbCss"; s.textContent = CSS; doc.head.appendChild(s);
  };

  var applyTitle = function () { var t = brandTitle(doc.title, pageLang()); if (t !== doc.title) doc.title = t; };
  var applyIcon = function () {
    if (!doc.head) return;
    var v = iconVariant(kioskNow());
    /** @param {string} rel @param {string} href */
    var put = function (rel, href) {
      var l = doc.head.querySelector('link[rel~="' + rel + '"]');
      if (!l) { l = doc.createElement("link"); l.setAttribute("rel", rel); doc.head.appendChild(l); }
      if (l.getAttribute("href") !== href) { l.setAttribute("href", href); l.setAttribute("type", "image/png"); l.setAttribute("data-lqb-icon", ""); }
    };
    put("icon", iconSrc(64, v, "png"));
    put("apple-touch-icon", iconSrc(192, v, "png"));
  };
  var applyLogo = function () {
    var a = doc.querySelector("header .logo");
    if (!a) return;
    if (!a.hasAttribute("data-lqb-logo")) {
      var k = kioskNow(), box = doc.createElement("span"), w = doc.createElement("span");
      box.className = "lqb-logo"; box.setAttribute("data-i18n-skip", "");
      box.appendChild(picture("logo", iconSources(k), iconSrc(64, iconVariant(k), "png"), KINDS.logo, false));
      w.className = "lqb-word"; w.setAttribute("data-lqb-name", "brand"); box.appendChild(w);
      a.appendChild(box);
      a.setAttribute("data-lqb-logo", "");
      a.removeAttribute("data-i18n-attr"); // the page translator would put the LENSIQ label back
      a.setAttribute("data-lqb-aria", "logo.aria");
      if (a.getAttribute("href") === "index.html") a.setAttribute("href", "fortune.html");
    }
    words(a);
  };
  /** names and labels in the page language @param {any} scope */
  var words = function (scope) {
    [].forEach.call(scope.querySelectorAll("[data-lqb-name]"), function (/** @type {Element} */ e) {
      var t = e.getAttribute("data-lqb-name") === "mascot" ? mascotName() : name();
      if (e.textContent !== t) e.textContent = t;
    });
    var all = [].slice.call(scope.querySelectorAll("[data-lqb-aria]"));
    if (scope.hasAttribute && scope.hasAttribute("data-lqb-aria")) all.push(scope);
    all.forEach(function (/** @type {Element} */ e) { var t = tx(String(e.getAttribute("data-lqb-aria"))); if (e.getAttribute("aria-label") !== t) e.setAttribute("aria-label", t); });
  };

  /* share card (fortune-share.js / fortune-share-card.js unchanged): see the header comment */
  var wrapped = null, cardImg = /** @type {any} */ (null);
  var cardImage = function () {
    if (cardImg) return cardImg;
    var i = new W.Image(); i.decoding = "async";
    i.onerror = function () { if (!/\.png$/.test(i.src)) i.src = mascotSrc(192, "png"); };
    i.src = mascotSrc(192, "webp");
    cardImg = i; return i;
  };
  var crisis = function () { return H.hasAttribute("data-lq-crisis") || H.hasAttribute("data-lq-calm"); };
  /** @param {any} m the card model just made */
  var armCard = function (m) {
    var P = W.HTMLCanvasElement && W.HTMLCanvasElement.prototype;
    if (!P || typeof P.toBlob !== "function" || P.toBlob.lqb) return;
    var orig = P.toBlob, l = m && m.lang;
    var restore = function () { if (P.toBlob === hook) P.toBlob = orig; };
    /** @type {any} */
    var hook = /** @this {any} */ function (/** @type {any} */ cb, /** @type {any} */ type, /** @type {any} */ q) {
      restore();
      var cv = /** @type {HTMLCanvasElement} */ (this);
      try { if (cv.width === 1080 && cv.height === 1350 && on() && !crisis()) paintCard(cv.getContext("2d"), 1080, 1350, cardImg, l); } catch (e) { /* the card stays as drawn */ }
      return orig.call(cv, cb, type, q);
    };
    hook.lqb = true;
    P.toBlob = hook;
    Promise.resolve().then(restore); // one-shot: gone again before anything else runs
  };
  var wrapShare = function () {
    var S = W.LQShare;
    if (!S || typeof S.model !== "function" || wrapped === S) return;
    wrapped = S; cardImage();
    var orig = S.model;
    S.model = /** @this {any} */ function () {
      var m = orig.apply(this, arguments);
      try { if (on() && !crisis()) armCard(m); } catch (e) { /* the card stays as drawn */ }
      return m;
    };
  };

  var scan = function () {
    try {
      applyTitle(); applyIcon(); applyLogo();
      var hub = doc.getElementById("lqUxHub");
      if (hub) words(/** @type {any} */ (mount(hub, "hub")) || hub);
      var sh = doc.getElementById("lqUxSheet"), h2 = sh && sh.querySelector("h2");
      if (h2) mount(h2, "sheet");
      [].forEach.call(doc.querySelectorAll("dialog.lqr"), function (/** @type {Element} */ d) { mount(d, "ritual"); });
      [].forEach.call(doc.querySelectorAll(".lqux-res .lqux-energy"), function (/** @type {Element} */ e) { mount(e, "result"); });
      wrapShare();
    } catch (e) { /* the brand layer must never break a page */ }
  };
  /** @param {any} n */
  var mine = function (n) {
    for (var a = n && (n.nodeType === 1 ? n : n.parentElement); a; a = a.parentElement) {
      if (a.hasAttribute("data-lqb") || a.classList.contains("lqb-logo")) return true;
    }
    return false;
  };
  /** @param {MutationRecord} r */
  var foreign = function (r) {
    var list = [].slice.call(r.addedNodes).concat([].slice.call(r.removedNodes));
    return !list.length || list.some(function (n) { return !mine(n); });
  };
  var start = function () {
    try {
      if (!doc.body || !fortunePage(H.className)) return;
      css(); scan();
      new W.MutationObserver(function (/** @type {MutationRecord[]} */ list) { if (list.some(foreign)) scan(); }).observe(doc.body, { childList: true, subtree: true });
      var t = doc.querySelector("title");
      if (t) new W.MutationObserver(applyTitle).observe(t, { childList: true, characterData: true, subtree: true });
      W.addEventListener("lqux:hub", scan);
      W.addEventListener("lqux:sheet", scan);
      W.addEventListener("lq-lang", function () { setTimeout(function () { applyTitle(); words(doc); }, 0); });
    } catch (e) { /* the brand layer must never break a page */ }
  };
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", start); else start();
  void LQBrand;
})(typeof window !== "undefined" ? window : this);
