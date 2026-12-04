/* palm-deps.js — files palm.html no longer runs before its first control (acceptance S2, docs/acceptance/fortune-pages.md row S;
   owner entry 63 item 3, branch fortune-s2-speed). Moved out of palm.js to keep it under its size cap (eslint.config.mjs SIZE_CAPS).
   Browser only: window.PalmDeps = { addScript, trackDep, kbLang }. Loaded parser-run after the crisis scripts, before palm.js;
   nothing here runs until palm.js calls it (after DOMContentLoaded or on a user action). Known limits (review Fable, 2026-12-04):
   a failed zh / en reading-data file is not retried until the next language switch (the Thai text stays meanwhile), and
   en-fortune.js's "English readings unavailable" note, which looks for zh-kb-* tags, can no longer fire on palm. */
(function (root) {
  "use strict";
  /* lensiq-track.js (hand box tracker, about 30 KB) is used only once a hand is looked for, so palm.html has no tag for it (S2,
     fortune-s2-speed): deps() and loadModels() fetch it, detectHands() waits for it. Same URL as on every other page. */
  var addP = {};
  /** one script by URL, added once (same promise for every caller); rejects when it fails or ok() stays false (may be tried again) */
  function addScript(src, ok) {
    if (ok()) return Promise.resolve();
    if (!addP[src]) addP[src] = new Promise(function (res, rej) {
      var sc = document.createElement("script"); sc.src = src; sc.async = true;
      var fail = function () { delete addP[src]; sc.remove(); rej(new Error("load")); };
      sc.onload = function () { if (ok()) res(); else fail(); };
      sc.onerror = fail;
      document.body.appendChild(sc);
    });
    return addP[src];
  }
  function trackDep() { return addScript("lensiq-track.js?v=3", function () { return !!window.LQTrack; }); }
  /* the translated reading data (i18n/zh-kb-palm.js or i18n/en-kb-palm.js, about 34 KB) is used only once a reading is shown, and
     only in Chinese or English, so palm.html has no tag for it (S2, fortune-s2-speed): deps() loads the one for the page language
     before onDeps() renders (the same URLs lensiq-i18n.js used); a file that fails leaves the Thai text, as in lensiq-i18n.js. */
  var KB_LANG = { zh: "i18n/zh-kb-palm.js?v=1", en: "i18n/en-kb-palm.js?v=1" };
  function kbLang() {
    var l = window.LQI18N ? String(window.LQI18N.lang) : "th", src = KB_LANG[l];
    var ok = function () { var z = l === "en" ? window.FORTUNE_EN : window.FORTUNE_ZH; return !!(z && z.palm); };
    if (!src || ok()) return Promise.resolve();
    return addScript(src, ok).catch(function () { /* the Thai text stays */ });
  }
  root.PalmDeps = { addScript: addScript, trackDep: trackDep, kbLang: kbLang };
})(window);
