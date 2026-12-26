/* bazi-deep.js - lane H (owner inbox 217): the Thai BaZi deep rows on bazi.html, ?beta=1 only. Adds fortune-deep.js (the same file and
 * version the beta block of lensiq-config.js gives the other reading pages) when both the beta flag and the deep switch are on.
 * Otherwise it does nothing: no request, no markup. The page keeps its own reading. Locked test: tests/unit/bazi-deep-wire-1226.test.js. */
(function (W, d) {
  "use strict";
  if (!d || W.LENSIQ_BETA !== true || W.LENSIQ_FORTUNE_DEEP !== true || d.querySelector('script[src*="fortune-deep.js"]')) return;
  var me = d.currentScript, s = d.createElement("script");
  s.src = (me && me.src ? me.src.replace(/[^/]*$/, "") : "") + "fortune-deep.js?v=12";
  s.async = false;
  (d.head || d.documentElement).appendChild(s);
})(window, typeof document === "undefined" ? null : document);
