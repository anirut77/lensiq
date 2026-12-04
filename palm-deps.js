/* palm-deps.js — files palm.html no longer runs before its first control (acceptance S2, docs/acceptance/fortune-pages.md row S;
   owner entry 63 item 3, branch fortune-s2-speed). Moved out of palm.js to keep it under its size cap (eslint.config.mjs SIZE_CAPS).
   Browser only: window.PalmDeps = { addScript, trackDep }. Loaded parser-run after the crisis scripts, before palm.js;
   nothing here runs until palm.js calls it (after DOMContentLoaded or on a camera / photo action). */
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
  root.PalmDeps = { addScript: addScript, trackDep: trackDep };
})(window);
