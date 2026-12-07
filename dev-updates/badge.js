/* dev-updates/badge.js — dev-only "updated" dots (owner inbox entries 91 + 92, 2026-12-07). Loaded ONLY by nav.js devHook when this
 * device turned dev mode on (?dev=1 once, or opening /dev-updates/: localStorage lq-dev = "1"); never with ?kiosk / ?booth,
 * never in a customer bundle (tools/build-site.mjs leaves dev-updates/ out). Customer pages load none of this.
 * Reads dev-updates/updates.json (tools/dev-updates.mjs, written at build time) and puts a small round blue dot (9 px, no text,
 * absolutely positioned: nothing on the page moves) at the top-right corner of each hub / menu card whose page, or one of whose
 * pages, this device has not opened in its current version, and next to the page title on the first visit of a new version.
 * Opening a page records its version as seen (localStorage lq-dev-seen, this device and browser only); a newer version brings
 * the dot back. Date + what changed: the dot's hover title, and /dev-updates/. Hidden in print and from screen readers.
 * Node: module.exports (pure helpers, tests/unit/dev-updates.test.js). */
(function (root) {
  "use strict";
  var FLAG = "lq-dev", SEEN = "lq-dev-seen", KIOSK = /[?&](kiosk|booth)\b/;
  /** "new" (never opened here) | "updated" (an older version was opened) | "seen" (this version was opened) */
  function status(e, seen, page) { var s = seen && seen[page]; return !s ? "new" : e && s === e.v ? "seen" : "updated"; }
  /** a card for `page` shows a dot when the page, or one of the pages its own cards link to, is not seen in this version */
  function hot(m, seen, page) {
    var P = (m && m.pages) || {}, e = P[page];
    if (!e) return false;
    var un = function (/** @type {string} */ p) { return !!P[p] && status(P[p], seen, p) !== "seen"; };
    return un(page) || (e.children || []).some(un);
  }
  var STR = {
    th: { own: "อัปเดต {d}: {w}", kids: "ยังไม่ได้เปิด {n} หน้าในส่วนนี้ (ล่าสุด {d}: {w})" },
    en: { own: "Updated {d}: {w}", kids: "{n} page(s) here not opened yet (latest {d}: {w})" },
    zh: { own: "更新于 {d}：{w}", kids: "此处有 {n} 个页面尚未打开（最新 {d}：{w}）" }
  };
  var api = { FLAG: FLAG, SEEN: SEEN, KIOSK: KIOSK, STR: STR, status: status, hot: hot };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; return; }
  root.LQDevBadge = api;

  var D = document, LS = null, here = (D.currentScript && /** @type {HTMLScriptElement} */ (D.currentScript).src) || location.href;
  try { LS = root.localStorage; if (LS.getItem(FLAG) !== "1") return; } catch (e) { return; }
  if (KIOSK.test(location.search) || D.documentElement.hasAttribute("data-lq-dev-index")) return;
  var lang = (/[?&]lang=(th|en|zh)\b/.exec(location.search) || [])[1] || LS.getItem("lq-lang") || "th";
  if (!STR[lang]) lang = "th";
  var page = (location.pathname.split("/").pop() || "index.html").toLowerCase();

  function readSeen() { try { var o = JSON.parse(LS.getItem(SEEN) || "{}"); return o && typeof o === "object" ? o : {}; } catch (e) { return {}; } }
  function date(e) {
    if (!e.date) return e.v;
    try { return new Date(e.date).toLocaleDateString(lang === "zh" ? "zh-CN" : lang === "en" ? "en-GB" : "th-TH", { day: "numeric", month: "short", year: "numeric" }); }
    catch (x) { return String(e.date).slice(0, 10); }
  }
  function what(e) { return (lang === "th" ? e.th || e.subject : e.subject) || e.v; }
  function fill(s, o) { return s.replace(/\{(\w)\}/g, function (_, k) { return o[k]; }); }
  function tip(m, seen, p) {
    var P = m.pages, e = P[p];
    if (status(e, seen, p) !== "seen") return fill(STR[lang].own, { d: date(e), w: what(e) });
    var kids = (e.children || []).filter(function (c) { return P[c] && status(P[c], seen, c) !== "seen"; })
      .sort(function (a, b) { return String(P[b].date || "").localeCompare(String(P[a].date || "")); });
    return fill(STR[lang].kids, { n: kids.length, d: date(P[kids[0]]), w: what(P[kids[0]]) });
  }
  function css() {
    if (D.getElementById("lqDevCss")) return;
    var st = D.createElement("style");
    st.id = "lqDevCss";
    st.textContent = ".lqdd{position:absolute;width:9px;height:9px;border-radius:50%;background:#2563eb;box-shadow:0 0 0 2px #fff;" +
      "pointer-events:auto;z-index:2;margin:0;padding:0;border:0}" +
      ".lqdd-a{position:relative;display:inline-block;width:0;height:0;vertical-align:top;line-height:0;margin:0;padding:0}" +
      ".lqdd-a>.lqdd{left:5px;top:.2em}.lqdd-a.lqdd-s>.lqdd{left:-15px}" +
      "@media print{.lqdd,.lqdd-a{display:none!important}}";
    (D.head || D.documentElement).appendChild(st);
  }
  function dot(title) {
    var s = D.createElement("span");
    s.className = "lqdd"; s.title = title;
    s.setAttribute("aria-hidden", "true"); s.setAttribute("data-html2canvas-ignore", "");
    return s;
  }
  /** a zero-size inline anchor holding the dot, at the end of `el` (start when the end has no room): no reflow */
  function inline(el, title) {
    var d = getComputedStyle(el).display;
    if (/flex|grid/.test(d)) { el = /** @type {HTMLElement} */ (el.lastElementChild); if (!el || /flex|grid/.test(getComputedStyle(el).display)) return null; }
    var a = D.createElement("span"), w = D.documentElement.scrollWidth;
    a.className = "lqdd-a"; a.setAttribute("aria-hidden", "true"); a.appendChild(dot(title));
    el.appendChild(a);
    if (D.documentElement.scrollWidth > w) { a.classList.add("lqdd-s"); el.insertBefore(a, el.firstChild); }
    return a;
  }
  function textHit(host, d) {
    var b = d.getBoundingClientRect(), w = D.createTreeWalker(host, NodeFilter.SHOW_TEXT), t;
    while ((t = w.nextNode())) {
      if (!t.textContent || !t.textContent.trim()) continue;
      var r = D.createRange(); r.selectNodeContents(t);
      var q = r.getClientRects();
      for (var i = 0; i < q.length; i++) if (b.left < q[i].right && b.right > q[i].left && b.top < q[i].bottom && b.bottom > q[i].top) return true;
    }
    return false;
  }
  /** the dot at the top-right corner of a card: inside the corner, or on the corner when text is there */
  function corner(host, title) {
    if (host.querySelector(":scope > .lqdd")) return;
    var cs = getComputedStyle(host);
    if (cs.position === "static") {
      var pos = [].some.call(host.querySelectorAll("*"), function (/** @type {Element} */ x) { return /absolute|fixed/.test(getComputedStyle(x).position); });
      if (pos) { var h = host.querySelector("h2, h3, h4, b, strong"); if (h) inline(/** @type {HTMLElement} */ (h), title); return; }
      host.style.position = "relative"; host.setAttribute("data-lqdd-rel", "");
    }
    var d = dot(title);
    d.style.top = "4px"; d.style.right = "4px";
    host.appendChild(d);
    if (d.getBoundingClientRect().width && textHit(host, d)) { d.style.top = "-4px"; d.style.right = "-4px"; }
  }
  var CARD = ".pd-card, .cat-card, .cat-tool, .ft-card, .app";
  function target(a) {
    var h = a.getAttribute("href") || "";
    if (/^[a-z][a-z0-9+.-]*:|^\/\/|^#/i.test(h)) return null;
    return (h.split(/[?#]/)[0].split("/").pop() || "").toLowerCase();
  }
  function apply(m) {
    if (!m || !m.pages) return;
    var P = m.pages, seen = readSeen(), me = P[page];
    css();
    if (me && status(me, seen, page) !== "seen") {
      var h1 = D.querySelector("main h1") || D.querySelector("h1");
      if (h1) inline(/** @type {HTMLElement} */ (h1), fill(STR[lang].own, { d: date(me), w: what(me) }));
    }
    if (me) { seen[page] = me.v; try { LS.setItem(SEEN, JSON.stringify(seen)); } catch (e) { /* storage full / blocked */ } }
    [].forEach.call(D.querySelectorAll("a[href]"), function (/** @type {HTMLAnchorElement} */ a) {
      var p = target(a);
      if (!p || !P[p] || !hot(m, seen, p)) return;
      var inNav = a.closest("header.nav, #siteNav");
      if (inNav) {
        if (a.closest(".lq-crumbs, .logo")) return;
        var b = a.querySelector("b");
        if (b) { if (!b.querySelector(".lqdd-a")) inline(b, tip(m, seen, p)); }
        else if (/\bnav-link\b/.test(a.className) && !a.querySelector(".lqdd-a")) inline(a, tip(m, seen, p));
        return;
      }
      var host = /** @type {HTMLElement|null} */ (a.matches(CARD) ? a : a.closest(CARD));
      if (host) corner(host, tip(m, seen, p));
    });
  }
  function go() {
    fetch(new URL("updates.json", here).href, { cache: "no-cache", credentials: "same-origin" })
      .then(function (r) { return r.ok ? r.json() : null; }).then(apply).catch(function () { /* no manifest: no dots */ });
  }
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", go); else go();
})(typeof window !== "undefined" ? window : this);
