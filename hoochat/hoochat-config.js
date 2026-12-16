/* hoochat/hoochat-config.js — "คุยกับหมอฮู้" (owner entry 135, ux/CHAT-SPEC-TH.md): the module's OWN off switch, like ฝากใจ's, and NOT in
 * nav.js (K3P hash pin) or lensiq-config.js.
 *   HOOCHAT_ON = false: customers never see the module. Dev mode (?dev=1 on this page, or localStorage "lq-dev" = "1", the same
 *   flag nav.js sets; read only, never written here) shows it with MOCK answers. Kiosk / booth links never show it.
 *   Real AI is a second, separate switch that only the owner turns on (window.LENSIQ_AI_CHAT, lensiq-ai-chat.js, after he sets
 *   a key, caps and AI_CHAT on the TEST Worker: ux/AI-OWNER-STEPS-TH.md). This module does not load lensiq-ai-chat.js, so
 *   even in dev mode every answer is the mock's, and the page's CSP (connect-src 'none') blocks any request.
 * Off = this file renders the site's off sentence (the same words as nav.js) and loads NOTHING else: no stylesheet, no other
 * script, no storage read or write. No existing page links to or loads anything under hoochat/, and tools/build-site.mjs
 * does not publish this folder (its allowlist is root files only): for customers the module is unreachable (zero bytes).
 * Tests: tests/unit/hoochat-flow.test.js (W2). */
(function (root) {
  "use strict";
  /** the module switch (stays false until the owner launches it) */
  var HOOCHAT_ON = false;
  /** the off sentence, word for word the one nav.js shows on a switched-off page */
  var OFF_SENTENCE = "ระบบนี้ยังไม่เปิดให้บริการ · This service is not available yet. · 此服务尚未开放。";
  var HOME = "หน้าแรก · Home · 首页";
  /** loaded in this order, only when the module is on: the site's crisis helpers, the engines of the facts sheet, the module */
  var SCRIPTS = ["../lensiq-thai-canon.js?v=3", "../fortune-crisis-net.js?v=1", "../lensiq-helpline.js?v=2",
    "../horoscope-kb.js?v=6", "../horoscope.js?v=34", "../lifecal.js?v=7", "../astro-kb.js?v=3", "../astro.js?v=19", "../zodiac-kb.js?v=3",
    "../zodiac.js?v=20", "../lensiq-planner.js?v=4", "../fortune-period.js?v=6",
    "hoochat-i18n.js?v=3", "hoochat-facts.js?v=1", "hoochat-check.js?v=1", "hoochat-topic.js?v=5", "hoochat-store.js?v=1",
    "hoochat-credit.js?v=1", "hoochat-mock.js?v=2", "hoochat-bank.js?v=1", "hoochat-match.js?v=5", "hoochat-deliver.js?v=1", "hoochat-tele.js?v=1",
    "hoochat-core.js?v=5", "hoochat-ui.js?v=3"];
  var STYLE = "hoochat.css?v=2";

  /** dev mode for this load: ?dev=1, or the device flag "lq-dev" (read only); ?dev=0 turns it off for this load
   *  @param {{search?: string, storage?: any}} [env] */
  function devMode(env) {
    var q = String((env && env.search) || "");
    if (/[?&](kiosk|booth)\b/.test(q)) return false;
    var m = /[?&]dev=([01])\b/.exec(q);
    if (m) return m[1] === "1";
    try { return !!(env && env.storage && env.storage.getItem("lq-dev") === "1"); } catch (e) { return false; }
  }
  /** true only when the switch is on (not on a kiosk / booth link) or dev mode is active @param {{search?: string, storage?: any}} [env] */
  function on(env) {
    var q = String((env && env.search) || "");
    if (/[?&](kiosk|booth)\b/.test(q)) return false;
    return HOOCHAT_ON === true || devMode(env);
  }
  /** off: the off sentence and a home link (textContent only); on: the stylesheet and the scripts, in order @param {any} win */
  function boot(win) {
    var w = win || root, d = w.document, st = null;
    try { st = w.localStorage; } catch (e) { st = null; }
    var isOn = on({ search: w.location && w.location.search, storage: st });
    if (!d || !d.body) return isOn;
    if (!isOn) {
      var box = d.createElement("div");
      box.id = "lqOff"; box.setAttribute("role", "main"); box.setAttribute("translate", "no");
      var p = d.createElement("p"); p.textContent = OFF_SENTENCE;
      var a = d.createElement("a"); a.setAttribute("href", "../index.html"); a.textContent = HOME;
      box.appendChild(p); box.appendChild(a);
      d.body.appendChild(box);
      return false;
    }
    w.LQHooDev = devMode({ search: w.location && w.location.search, storage: st });
    var link = d.createElement("link"); link.rel = "stylesheet"; link.href = STYLE;
    d.head.appendChild(link);
    SCRIPTS.forEach(function (src) { var s = d.createElement("script"); s.src = src; s.async = false; d.body.appendChild(s); });
    return true;
  }

  var api = { HOOCHAT_ON: HOOCHAT_ON, OFF_SENTENCE: OFF_SENTENCE, SCRIPTS: SCRIPTS, STYLE: STYLE, devMode: devMode, on: on, boot: boot };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else { root.LQHooSwitch = api; if (root.document) boot(root); }
})(typeof window !== "undefined" ? window : globalThis);
