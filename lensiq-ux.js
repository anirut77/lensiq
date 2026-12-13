/* lensiq-ux.js — UX round (owner entry 113, slot S1). The ONE customer switch: window.LQUX.on() is true only when
 * window.LENSIQ_UX_ON (lensiq-config.js, default false) is true OR dev mode is active (?dev=1, or localStorage "lq-dev" = "1"
 * as nav.js devHook writes it; ?dev=0 wins). lensiq-config.js defines the same LQUX.on() on every page and loads this file
 * only when it is on (never a static page tag), so customers get no extra request. Everything here is inert when off.
 * When on, this file lazy-appends the sibling UX modules, once each, in this order (MODULES below is the ONE place to add a name;
 * each module exits at once on pages it does not handle):
 *   lensiq-ux-result.js?v=1 (S3 result frame) · lensiq-ux-ritual.js?v=1 (S2 ritual) · lensiq-ux-today.js?v=1 (S4 daily card)
 *   · lensiq-ux-biz.js?v=1 (S5 business-guidance topic)
 * Notes: docs/CONFIG-NOTES.md. */
(function () {
  "use strict";
  var W = /** @type {any} */ (window);
  var MODULES = ["lensiq-ux-result.js?v=1", "lensiq-ux-ritual.js?v=1", "lensiq-ux-today.js?v=1", "lensiq-ux-biz.js?v=1"];
  var dev = function () {
    try { var m = /[?&]dev=([01])\b/.exec(String(location.search || "")); return m ? m[1] === "1" : localStorage.getItem("lq-dev") === "1"; } catch (e) { return false; }
  };
  var LQUX = W.LQUX = W.LQUX || /** @type {any} */ ({});
  if (typeof LQUX.on !== "function") LQUX.on = function () { return W.LENSIQ_UX_ON === true || dev(); };
  if (!LQUX.on() || typeof document === "undefined") return;
  LQUX.modules = MODULES.slice();
  var me = /** @type {HTMLScriptElement|null} */ (document.currentScript);
  var dir = me && me.src ? me.src.replace(/[^/]*$/, "") : "";
  MODULES.forEach(function (/** @type {string} */ f) {
    if (document.querySelector('script[src*="' + f.split("?")[0] + '"]')) return;
    var s = document.createElement("script");
    s.src = dir + f;
    s.async = false;
    (document.head || document.documentElement).appendChild(s);
  });
})();
