/* faceread-deps.js — FRDeps: the face page's first control is usable at once; its reading files load in the background (S2, README S2
 * "first usable control <= 8 s", docs/acceptance/faceread.md row S; owner inbox entry 93: "do not choose between speed and accuracy").
 * Parser-run on faceread.html, after the crisis net and before faceread.js. The reading files are <script type="text/lq-lazy"> tags
 * (the browser neither fetches nor runs them): the detector helpers (lensiq-detect.js, lensiq-capture-hint.js), faceread-kb.js (reading tables), fortune-ai.js (composer), the look modules and vendor/face-api.js
 * (detector runtime). lensiq-camera.js stays a plain parser-run tag (locked walkfix-cp A5, owner order inbox 99 S1; 59 KB, preloaded).
 * Nothing else about the reading changes: the same files, the same model, the same settings.
 *
 *   After DOMContentLoaded the page files (all but face-api.js) are fetched in the page's order; when they have run, the page code of
 *   faceread.js runs (FRDeps.after(fn)) with every global it had on main, then face-api.js is fetched (not on the tier-1 path, not
 *   with the ?fakedet test detector). The model weights still load only when the camera opens or a photo is chosen (docs/SPEED.md).
 *   Until then "Open camera" (#frStartCam) is usable (shown, enabled) and says it is preparing (TH / EN / ZH, key
 *   faceread.frStartCamPrep). A press on a page button meanwhile is HELD and replayed once the page code runs; a chosen photo too.
 *   The weights wait for face-api.js (FRDeps.faceApi(), used by faceread.js loadModels()).
 *   A file that fails: no page code runs without its files, held actions are dropped, and the plain line "could not get ready ...
 *   check the connection and tap Open camera again, or use Upload photo" (faceread.eng.modelFail2) is shown; the next press or photo
 *   tries again. Never a reading without its files.
 *   The files that add to every reading by wrapping FortuneAI (lensiq-merit.js: the "what believers do" block; lensiq-report.js,
 *   lensiq-member.js, lensiq-fortune-hook.js) are in place before the page code runs, as on main: window.LQFortuneAIReady(fn) (from
 *   fortune-read.js; lensiq-merit.js waits with it) runs fn once fortune-ai.js has run on this page, before the page code; a held
 *   press or photo (which may draw a reading at once) is replayed WRAP_MS after the page code, so the files that look for FortuneAI
 *   every 250 ms have wrapped it first. The page code itself runs at once (before the window load event, as on main).
 *   Network order (owner inbox 101, slot S1; the same files, model and settings): with no action face-api.js follows the page files
 *   (the camera needs only those: a press on "Open camera" is not slowed); a chosen photo needs both, so it requests face-api.js at
 *   once and the two downloads overlap (it still runs after the page files: scripts run in the order they are added). With the test
 *   detector (?fakedet on this machine, LQDetect.isTest's rule) or the tier-1 model it is not requested, as before. When the detector will run
 *   on the TF.js WebAssembly engine (no WebGL, or ?cpu / ?nogl: LQDetect.tfBackend's order), a chosen photo preloads the engine file at
 *   once, a press on "Open camera" once the page files are in (the one TF.js picks: SIMD when the browser validates it, never the threaded build outside
 *   cross-origin isolation); TF.js's own fetch then takes it from the preload. Nothing is fetched for it before a user action.
 * Tests: tests/unit/faceread-s2b-load.test.js, tests/unit/faceread-s2b-equal.test.js, tests/e2e/faceread-s2b.e2e.mjs,
 *   tests/e2e/faceread-s2b-lang.e2e.mjs, tests/e2e/faceread-s2b-merit.e2e.mjs, tests/e2e/faceread-s2b-net.e2e.mjs. */
(function (root) {
  "use strict";
  var d = root && root.document;
  if (!d || root.FRDeps) return;
  var app = d.getElementById("frApp"), btn = d.getElementById("frStartCam"), eng = d.getElementById("frEngine");
  if (!app || !btn) return;
  // page files in faceread.html order, run in that order as on main (look-lint reads LQMeritLint when it runs); face-api.js comes after
  // the page code; i18n/zh-kb-face.js is a lazy tag of the language switch (lensiq-i18n.js) and of the reading (fortune-depth ready())
  var PAGE = [/(^|\/)lensiq-detect\.js(\?|$)/, /(^|\/)fortune-ai\.js(\?|$)/, /(^|\/)lensiq-merit-lint\.js(\?|$)/,
    /(^|\/)lensiq-look-lint\.js(\?|$)/, /(^|\/)lensiq-look-art\.js(\?|$)/, /(^|\/)lensiq-look-preview\.js(\?|$)/, /(^|\/)lensiq-look\.js(\?|$)/,
    /(^|\/)faceread-kb\.js(\?|$)/, /(^|\/)lensiq-capture-hint\.js(\?|$)/];
  var FACEAPI = /(^|\/)vendor\/face-api\.js(\?|$)/;
  var HOLD = "button, [role=button]:not(label), [role=tab]";
  var FAIL_TH = "เตรียมการอ่านใบหน้าไม่สำเร็จ — ตรวจอินเทอร์เน็ตแล้วกด เปิดกล้อง อีกครั้ง หรือใช้ปุ่ม อัปโหลดรูป แทน";
  var state = "idle", pageFn = null, ran = false, held = [], loads = {}, faP = null, failShown = "";
  // FortuneAI wrappers: LQFortuneAIReady waiters (until fortune-ai.js has run here), and how to see that a loaded wrapper has wrapped
  // (the polling wrappers look every 250 ms: WRAP_MS later each one still looking has wrapped; timers run in due order)
  var WRAP_MS = 300, faWait = /** @type {Array<() => void>|null} */ ([]), faReady0 = root.LQFortuneAIReady;
  root.LQFortuneAIReady = function (/** @type {() => void} */ fn) { if (faWait && !root.FortuneAI) faWait.push(fn); else (faReady0 || function (/** @type {() => void} */ f) { f(); })(fn); };
  function faSettle() {
    if (!faWait || !root.FortuneAI) return;
    for (var a = faWait, i = (faWait = null, 0); i < a.length; i++) { try { a[i](); } catch (e) { setTimeout(function () { throw e; }); } }
  }
  var T = function (k, th) { return root.LQI18N && root.LQI18N.tf ? root.LQI18N.tf(k, th) : th; };
  var lazySrc = function (re) {
    var tags = d.querySelectorAll('script[type="text/lq-lazy"]');
    for (var i = 0; i < tags.length; i++) if (re.test(tags[i].getAttribute("src") || "")) return String(tags[i].getAttribute("src"));
    return "";
  };
  /** one script, once; ordered with the other page files. A dropped connection (a phone network, a busy server) is tried again twice,
   *  0.5 s and 1 s later; then it rejects (and the next action may try again). A retried file runs after the others: only
   *  lensiq-look-lint.js reads another file when it runs (LQMeritLint), which nav.js also loads, earlier, at DOMContentLoaded. */
  /** @param {string} src @param {boolean} [low] fetch at low priority (the idle prefetch) */
  function load(src, low) {
    if (!src) return Promise.reject(new Error("faceread: lazy tag missing"));
    if (!loads[src]) loads[src] = new Promise(function (res, rej) {
      var tries = 0;
      (function go() {
        var sc = d.createElement("script"); sc.src = src; sc.async = false; if (low) sc.setAttribute("fetchpriority", "low");
        sc.onload = function () { res(); };
        sc.onerror = function () {
          sc.remove();
          if (++tries < 3) { setTimeout(go, 500 * tries); return; }
          delete loads[src]; rej(new Error("faceread: not loaded: " + src));
        };
        (d.head || d.documentElement).appendChild(sc);
      })();
    });
    return loads[src];
  }
  var q = function () { try { return new URLSearchParams(root.location.search); } catch (e) { return new URLSearchParams(""); } };
  // LQDetect.isTest()'s rule, usable before lensiq-detect.js has arrived
  var testDet = function () { return /^(localhost|127\.0\.0\.1)$/.test(root.location.hostname) && q().has("fakedet"); };
  var noFaceApi = function () { return root.LENSIQ_FACEREAD_TIER1 === true || testDet(); };
  /** the TF.js WebAssembly engine file, preloaded once at the first press / photo when the detector will use that engine */
  var wasmDone = false, camWasm = false;
  function warmWasm() {
    if (wasmDone || noFaceApi()) return;
    wasmDone = true;
    var gl = false;
    try { var c = d.createElement("canvas"); gl = !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { gl = false; }
    if (gl && !q().has("cpu") && !q().has("nogl")) return; // WebGL first: the engine file is not used
    if (root.crossOriginIsolated) return; // the threaded build may be picked there: leave the choice to TF.js
    var simd = false;
    try { simd = WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11])); } catch (e) { simd = false; }
    var l = d.createElement("link"); l.rel = "preload"; l.as = "fetch"; l.crossOrigin = "anonymous";
    l.href = "vendor/" + (simd ? "tfjs-backend-wasm-simd.wasm" : "tfjs-backend-wasm.wasm");
    (d.head || d.documentElement).appendChild(l);
  }
  /** the button's preparing label (TH / EN / ZH through its data-i18n key, so a language switch keeps it) */
  function prep(on) {
    if (on === btn.hasAttribute("data-lq-prep")) return;
    btn.toggleAttribute("data-lq-prep", on);
    btn.setAttribute("data-i18n", on ? "faceread.frStartCamPrep" : "faceread.frStartCam");
    btn.textContent = on ? T("faceread.frStartCamPrep", "เปิดกล้อง · กำลังเตรียม…") : T("faceread.frStartCam", "เปิดกล้อง");
  }
  function failLine() {
    if (!eng) return;
    failShown = T("faceread.eng.modelFail2", FAIL_TH); eng.textContent = failShown; eng.className = "fr-engine err";
  }
  function clearFail() { if (eng && failShown && eng.textContent === failShown) { eng.textContent = ""; eng.className = "fr-engine ok"; } failShown = ""; }
  function release() {
    for (var a = held.splice(0), i = 0; i < a.length; i++) {
      a[i].el.removeAttribute("data-lq-fr-wait");
      try { a[i].run(); } catch (e) { setTimeout(function () { throw e; }); }
    }
  }
  function runPage() {
    if (ran || !pageFn || state !== "page") return;
    ran = true; var fn = pageFn; pageFn = null;
    try { fn(); } finally {
      if (noFaceApi()) prep(false); else api.faceApi().then(function () { prep(false); }, function () { prep(false); failLine(); });
      // a held press / photo waits WRAP_MS more (it may draw a reading at once); with nothing held the page is live at once
      if (camWasm) warmWasm();
      if (held.length) setTimeout(release, WRAP_MS);
    }
  }
  function start() {
    if (state === "loading" || state === "page") return;
    state = "loading"; clearFail(); if (!ran) prep(true);
    var srcs = PAGE.map(lazySrc), jobs = [];
    for (var i = 0; i < srcs.length; i++) jobs.push(load(srcs[i]));
    // OPTION B (branch face8-1211 only, owner entry 107; not for merge): face-api.js prefetched in the idle time after the first control,
    // at low priority (it still runs after the page files); a failed prefetch is tried again by the next faceApi() (page code, a photo)
    if (!ran && !noFaceApi()) (root.requestIdleCallback || function (/** @type {Function} */ f) { return setTimeout(f, 1); })(function () {
      api.faceApi(true).catch(function () { /* the page code / a photo asks again */ }); }, { timeout: 1000 });
    Promise.all(jobs).then(function () { faSettle(); state = "page"; runPage(); }, function (e) {
      console.error(e); state = "failed";
      for (var a = held.splice(0), j = 0; j < a.length; j++) a[j].el.removeAttribute("data-lq-fr-wait");
      prep(false); failLine();
    });
  }
  var api = {
    /** faceread.js page code: runs once the page files have run (at once when they already have) */
    after: function (fn) { pageFn = fn; runPage(); },
    /** the detector runtime (vendor/face-api.js); resolved at once when it is there or not used (tier-1 / test detector) */
    /** @param {boolean} [low] */
    faceApi: function (low) {
      if (root.faceapi || noFaceApi()) return Promise.resolve();
      if (!faP) faP = load(lazySrc(FACEAPI), low).then(function () { if (!root.faceapi) throw new Error("faceread: face-api.js did not define faceapi"); },
        function (e) { faP = null; throw e; });
      return faP;
    },
    get state() { return state; }
  };
  root.FRDeps = api;
  // a press on "Open camera" or a chosen photo: the detector is about to load (any time; added before the hold listeners below, which stop the event)
  // (a camera press before the page files are in waits for them first: the camera itself needs only those)
  d.addEventListener("click", function (e) { var t = /** @type {any} */ (e.target); if (t && t.closest && t.closest("#frStartCam")) { if (ran) warmWasm(); else camWasm = true; } }, true);
  d.addEventListener("change", function (e) { var t = /** @type {any} */ (e.target); if (!t || t.id !== "frFile") return; warmWasm();
    if (state === "loading" || state === "page") api.faceApi().catch(function () { /* shown when the page code asks for it (runPage) */ }); }, true);
  /** a press on a page button, or a chosen photo, before the page code runs: held, replayed once it has run; a failed load is tried again */
  d.addEventListener("click", function (e) {
    if (ran) return;
    var t = /** @type {any} */ (e.target), el = t && t.closest ? t.closest(HOLD) : null;
    if (!el || !app.contains(el) || el.disabled) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (!el.hasAttribute("data-lq-fr-wait")) { el.setAttribute("data-lq-fr-wait", ""); held.push({ el: el, run: function () { if (el.isConnected) el.click(); } }); }
    if (state === "failed") start();
  }, true);
  d.addEventListener("change", function (e) {
    var inp = /** @type {any} */ (e.target);
    if (ran || !inp || inp.id !== "frFile") return;
    e.stopImmediatePropagation();
    var f = inp.files && inp.files[0];
    if (!f) return;
    held = held.filter(function (a) { return a.el !== inp; });
    held.push({ el: inp, run: function () {
      var dt = new DataTransfer(); dt.items.add(f); inp.files = dt.files; inp.dispatchEvent(new Event("change", { bubbles: true }));
    } });
    if (state === "failed") start();
  }, true);
  root.addEventListener("lq-lang", function () { if (failShown && eng && eng.textContent === failShown) failLine(); });
  prep(true);
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", start, { once: true }); else start();
})(typeof window !== "undefined" ? window : null);
