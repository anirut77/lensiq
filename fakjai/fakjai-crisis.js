/* fakjai/fakjai-crisis.js — ฝากใจ crisis routing. The crisis SIGNAL is the site's own crisis net (fortune-crisis-net.js,
 * window.LQCrisisNet.check: one pattern source for the whole site, not copied or changed here). This file only adds:
 *   imminent  the person says it is happening now / has the means at hand (CONCEPT-TH.md: speak more directly, put the thing
 *             away, be near someone); counted only with a crisis signal now or earlier in this conversation
 *   meds      a question about medicine or treatment: answered "a professional can answer this better", then back to listening
 * The panel itself stays inside the conversation (fakjai-ui.js); nothing here stops the chat. Pure (no DOM, no storage). */
(function (root) {
  "use strict";
  const NETMOD = typeof module !== "undefined" && module.exports && typeof require === "function" ? require("../fortune-crisis-net.js") : null;
  /** @returns {any} */
  const net = () => NETMOD || /** @type {any} */ (root).LQCrisisNet || null;
  const CANON = (/** @type {any} */ s) => { const n = net(); return n && n.canon ? n.canon(s) : String(s == null ? "" : s).normalize("NFC"); };
  const IMMINENT = {
    th: /กำลังจะ|ตอนนี้เลย|ตอนนี้จะ|อยู่ในมือ|ถือ(?:มัน)?อยู่|เตรียม(?:ไว้|ของ)?(?:แล้ว|พร้อม)|ยืนอยู่(?:บน|ริม)|มี(?:มีด|ยา|เชือก|ของ)[^\s]{0,10}(?:อยู่|ในมือ|ตรงนี้|ข้างตัว)/,
    en: /\b(?:right now|about to|in my hands?|i have (?:the|a|my) (?:knife|rope|pills|blade|gun)|standing on (?:the|a) (?:edge|roof|bridge|ledge)|it'?s ready|tonight)\b/i,
    zh: /现在就|马上就|就要|在手里|手上有|准备好了|今晚|站在(?:楼顶|桥上|边上)/,
  };
  const MEDS = {
    th: /(?:กิน|ทาน|หยุด|เลิก|ลด|เพิ่ม|เปลี่ยน)ยา|ยา(?:นอนหลับ|คลายเครียด|ต้านเศร้า|ระงับ)|การรักษา|หาหมอ|จิตแพทย์/,
    en: /\b(?:meds?|medication|medicine|pills?|antidepressants?|dosage|dose|prescription|therapy|treatment|psychiatrist)\b/i,
    zh: /吃药|停药|药物|治疗|处方|医生|心理医生/,
  };
  /** @param {any} text @param {{inCrisis?: boolean}} [o] @returns {{crisis: boolean, imminent: boolean, meds: boolean}} */
  function route(text, o) {
    const n = net(), t = CANON(text);
    const crisis = !!(n && typeof n.check === "function" && n.check(t));
    const flat = t.replace(/\s+/g, "");
    const now = IMMINENT.th.test(flat) || IMMINENT.en.test(t) || IMMINENT.zh.test(flat);
    const imminent = (crisis || !!(o && o.inCrisis)) && now;
    const meds = !crisis && (MEDS.th.test(flat) || MEDS.en.test(t) || MEDS.zh.test(flat));
    return { crisis, imminent, meds };
  }
  /** the net is there (the page loaded fortune-crisis-net.js) */
  const ready = () => { const n = net(); return !!(n && typeof n.check === "function"); };

  const api = { route, ready, IMMINENT, MEDS };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else /** @type {any} */ (root).LQFakjaiCrisis = api;
})(typeof window !== "undefined" ? window : globalThis);
