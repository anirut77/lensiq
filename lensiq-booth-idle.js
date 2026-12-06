/* lensiq-booth-idle.js — LQBoothIdle: the booth idle reset for the fortune pages that have no kiosk button (owner inbox entry 78 line b,
 * 2026-12-06: bazi, compat, lek7, lifegraph, petread, report, taksa). Loaded ONLY when the address has ?booth or ?kiosk (the same pattern
 * as FortuneAI.sharedDevice() and the kiosk pages), by the page's own script (lifecal-ui.js, compat-ui.js, petread.js, report.js), so a
 * personal device never downloads it and the page weight without ?booth is unchanged.
 * Rule (same as the kiosk pages, docs/CONFIG-NOTES.md "Shared device / fortune booth"): after the last touch, key or wheel, the page waits
 * idleMs (60 s; a booth may set window.LENSIQ_BOOTH_IDLE_MS, never under 2 s); in the last 15 s a notice says "returning to start in n s —
 * tap the screen to stay"; then the unused consent tick is dropped (FortuneAI.clearSharedTick) and the page starts again clean: every form
 * is reset and the page is reloaded at the same address (reading, typed birth data, names, photo and camera gone; ?booth kept, so the next
 * person gets the same booth). Nothing runs until someone has used the page (a fresh page has nothing to clear), so an unused tick on a page
 * with no reading IS cleared here (kiosk pages: known limit 1). No network call of its own; nothing stored. Node: module.exports.
 */
(function (root) {
  "use strict";
  var RE = /[?&](?:kiosk|booth)(?:[=&#]|$)/;
  var TEXT = {
    th: "กลับหน้าเริ่มต้นใน {n} วินาที — แตะเพื่ออยู่ต่อ",
    en: "Returning to start in {n} s — tap the screen to stay",
    zh: "{n} 秒后返回首页 — 轻触屏幕继续停留"
  };
  /** @param {string|undefined} lang the page language (html lang) @param {number} n seconds left */
  function text(lang, n) {
    var l = String(lang || "th").toLowerCase(), t = l.indexOf("zh") === 0 ? TEXT.zh : l.indexOf("en") === 0 ? TEXT.en : TEXT.th;
    return t.replace("{n}", String(n));
  }
  /** @param {any} w window */
  function idleMs(w) { var v = Number(w.LENSIQ_BOOTH_IDLE_MS); return isFinite(v) && v >= 2000 ? v : 60000; }
  /** start the idle reset on this page; null when the address has no ?booth / ?kiosk @param {any} w window */
  function start(w) {
    w = w || root;
    var d = w.document;
    if (!d || !RE.test(String((w.location && w.location.search) || ""))) return null;
    if (w.__lqBoothIdle) return w.__lqBoothIdle;
    var ms = idleMs(w), timer = null, ticker = null, used = false, done = false, note = null;
    function hide() { if (note) note.hidden = true; }
    function show(n) {
      if (!note) {
        note = d.createElement("div"); note.className = "fk-idle lq-booth-idle"; note.setAttribute("role", "status");
        note.style.cssText = "position:fixed;left:50%;bottom:20px;transform:translateX(-50%);background:#1b2a4a;color:#fff;padding:10px 20px;" +
          "border-radius:99px;z-index:70;font-size:.95rem;max-width:calc(100% - 32px);text-align:center";
        d.body.appendChild(note);
      }
      note.hidden = false; note.textContent = text(d.documentElement && d.documentElement.lang, n);
    }
    function reset() {
      if (done) return; done = true;
      clearTimeout(timer); clearInterval(ticker); hide();
      try { var FA = w.FortuneAI; if (FA && FA.clearSharedTick) FA.clearSharedTick(); } catch (e) { /* the reload drops it anyway */ }
      try { Array.prototype.forEach.call(d.querySelectorAll("form"), function (f) { f.reset(); }); } catch (e) { /* reload still clears */ }
      w.scrollTo(0, 0);
      w.location.replace(String(w.location.href).split("#")[0]);
    }
    function touch() {
      if (done) return;
      used = true;
      clearTimeout(timer); clearInterval(ticker); hide();
      var until = Date.now() + ms;
      var tick = function () { var left = Math.ceil((until - Date.now()) / 1000); if (left <= 15) show(Math.max(left, 0)); };
      ticker = setInterval(tick, 1000); tick();
      timer = setTimeout(reset, ms);
    }
    // only a person counts (isTrusted): a page script that fires its own input / change events never starts or extends the wait
    var onUse = function (/** @type {any} */ e) { if (e && e.isTrusted) touch(); };
    ["pointerdown", "keydown", "wheel", "touchstart", "input"].forEach(function (ev) { d.addEventListener(ev, onUse, { passive: true, capture: true }); });
    w.__lqBoothIdle = { touch: touch, reset: reset, ms: ms, used: function () { return used; } };
    return w.__lqBoothIdle;
  }
  var api = { RE: RE, TEXT: TEXT, text: text, idleMs: idleMs, start: start };
  if (typeof module === "object" && module.exports) module.exports = api;
  else { root.LQBoothIdle = api; start(root); }
})(/** @type {any} */ (typeof window !== "undefined" ? window : this));
