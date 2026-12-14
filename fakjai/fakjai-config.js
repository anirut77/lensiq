/* fakjai/fakjai-config.js — ฝากใจ (ชื่อชั่วคราว), the venting-room module (owner entry 115). The module's OWN off switch,
 * separate from the fortune UX switch (LENSIQ_UX_ON / window.LQUX in lensiq-config.js + lensiq-ux.js) and NOT in nav.js.
 *   FAKJAI_ON = false: customers never see the module. Dev mode (?dev=1 on this page, or localStorage "lq-dev" = "1", the
 *   same flag nav.js sets; read only, never written here) shows it. Kiosk / booth links (?kiosk, ?booth) never show it.
 * Off = this file renders the site's off sentence (the same words as nav.js) and loads NOTHING else: no stylesheet, no other
 * script, no storage write. No existing page links to or loads anything under fakjai/, and tools/build-site.mjs does not
 * publish this folder (its allowlist is root files only), so for customers the module is unreachable by construction.
 * No AI and no data leaving the device: the page's CSP has connect-src 'none'. Tests: tests/unit/fakjai-*.test.js. */
(function (root) {
  "use strict";
  /** the module switch (owner entry 115: stays false until the owner launches the module) */
  const FAKJAI_ON = false;
  /** the off sentence, word for word the one nav.js shows on a switched-off page */
  const OFF_SENTENCE = "ระบบนี้ยังไม่เปิดให้บริการ · This service is not available yet. · 此服务尚未开放。";
  const HOME = "หน้าแรก · Home · 首页";
  /** loaded in this order, only when the module is on (the three shared files are the site's own crisis helpers) */
  const SCRIPTS = ["../lensiq-thai-canon.js?v=3", "../fortune-crisis-net.js?v=1", "../lensiq-helpline.js?v=2",
    "fakjai-i18n.js?v=3", "fakjai-lines.js?v=1", "fakjai-stats.js?v=2", "fakjai-store.js?v=3", "fakjai-crisis.js?v=1",
    "fakjai-chat.js?v=1", "fakjai-ai-stub.js?v=1", "fakjai-exercises.js?v=1", "fakjai-ui.js?v=2"];
  const STYLE = "fakjai.css?v=1";

  /** dev mode for this load: ?dev=1, or the device flag "lq-dev" (read only); ?dev=0 turns it off for this load
   *  @param {{search?: string, storage?: any}} [env] */
  function devMode(env) {
    const q = String((env && env.search) || "");
    if (/[?&](kiosk|booth)\b/.test(q)) return false;
    const m = /[?&]dev=([01])\b/.exec(q);
    if (m) return m[1] === "1";
    try { return !!(env && env.storage && env.storage.getItem("lq-dev") === "1"); } catch (e) { return false; }
  }
  /** true only when the switch is on (and the link is not a kiosk / booth link) or dev mode is active
   *  @param {{search?: string, storage?: any}} [env] */
  function on(env) {
    const q = String((env && env.search) || "");
    if (/[?&](kiosk|booth)\b/.test(q)) return false;
    return FAKJAI_ON === true || devMode(env);
  }
  /** off: the off sentence and a home link (textContent only); on: the stylesheet and the scripts, in order
   *  @param {any} win @returns {boolean} on */
  function boot(win) {
    const w = win || root, d = w.document;
    let st = null;
    try { st = w.localStorage; } catch (e) { st = null; }
    const isOn = on({ search: w.location && w.location.search, storage: st });
    if (!d || !d.body) return isOn;
    if (!isOn) {
      const box = d.createElement("div");
      box.id = "lqOff"; box.setAttribute("role", "main"); box.setAttribute("translate", "no");
      const p = d.createElement("p"); p.textContent = OFF_SENTENCE;
      const a = d.createElement("a"); a.setAttribute("href", "../index.html"); a.textContent = HOME;
      box.appendChild(p); box.appendChild(a);
      d.body.appendChild(box);
      return false;
    }
    const link = d.createElement("link"); link.rel = "stylesheet"; link.href = STYLE;
    d.head.appendChild(link);
    for (const src of SCRIPTS) {
      const s = d.createElement("script"); s.src = src; s.async = false;
      d.body.appendChild(s);
    }
    return true;
  }

  const api = { FAKJAI_ON, OFF_SENTENCE, SCRIPTS, STYLE, devMode, on, boot };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else {
    /** @type {any} */ (root).LQFakjaiSwitch = api;
    if (root.document) boot(root);
  }
})(typeof window !== "undefined" ? window : globalThis);
