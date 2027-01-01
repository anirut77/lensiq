/* lensiq-rates.js — the ONE price table (owner entries 204 / 206, slot golive G2). Read by fortune-paid.js (the offers on a reading)
 * and by the pay page (pay/index.html -> window.LENSIQ_PRICES, read by lensiq-pay-config.js / lensiq-pay.js). Every price here is
 * null = "not set yet" ("ราคายังไม่กำหนด"); the page never shows an invented number. Real numbers never sit in git: the owner keeps
 * them in owner-values.local.json (git-ignored) and tools/owner-values.mjs writes them into the BUILT site's lensiq-owner-values.js
 * at deploy time (docs/OWNER-VALUES.md). This file reads window.LENSIQ_OWNER_VALUES at call time, so load order does not matter.
 *
 * Launch packages (entry 206, per reading, booth and online):
 *   single-topic  one topic in depth                       full-system  the full reading, every topic
 *   bundle-3      three readings (three systems)           couple       a reading for two people
 *   tourist       EN / ZH visitor reading at the booth
 * Not on sale (enabled: false; a price for one is refused by tools/owner-values.mjs; the pay page never sells one):
 *   membership    monthly membership, DESIGN ONLY (docs/MEMBERSHIP-DESIGN.md: needs an auto-charge provider, accounts and
 *                 cancellation terms reviewed by a lawyer; no provider is called anywhere). Credit packs: design note only.
 *   full-year     the full reading with the year month by month (fortune-paid.js "year"; online, only when the result has 12 months)
 *   goal-plan     the goal-based plan (fortune-paid.js "plan", behind its own sub-switch LENSIQ_FORTUNE_PLAN)
 * Older keys (fortune-paid.js PRICES and the pay page's LENSIQ_PRICES) map onto the table (LEGACY below):
 *   full -> full-system · year -> full-year · plus -> membership · plan -> goal-plan
 *   The old "group" key (one group of a reading, "1 หมวด") is NOT a package any more (owner entry 214, 2026-12-25: it unlocked nothing and is not
 *   sold); single-topic is its own key. An old plan=group link on the pay page is ignored (the choose screen shows).
 *   The pay page's "plus" used to mean a 24-hour unlock while fortune-paid.js meant a monthly plan: it is now the membership
 *   key, which is disabled, so the pay page shows it as not set and never sells it.
 * VAT: vatIncluded null = not decided (owner + accountant); true = prices include VAT, false = VAT is added on top. */
(function (root) {
  "use strict";
  /** @type {any} */
  const W = root;
  const isNode = typeof module !== "undefined" && module.exports && typeof require === "function";
  const MAX = 9999999.99; // the PromptPay amount ceiling (same as lensiq-pay.js)
  /** @type {Record<string, {enabled: boolean, where: string[], langs: string[], period?: string, legacy?: string}>} */
  const PACKAGES = {
    "single-topic": { enabled: true, where: ["booth", "online"], langs: ["th", "en", "zh"] },
    "full-system": { enabled: true, where: ["booth", "online"], langs: ["th", "en", "zh"], legacy: "full" },
    "bundle-3": { enabled: true, where: ["booth", "online"], langs: ["th", "en", "zh"] },
    "couple": { enabled: true, where: ["booth", "online"], langs: ["th", "en", "zh"] },
    "tourist": { enabled: true, where: ["booth"], langs: ["en", "zh"] },
    "membership": { enabled: false, where: [], langs: ["th", "en", "zh"], period: "month", legacy: "plus" },
    "full-year": { enabled: false, where: ["online"], langs: ["th", "en", "zh"], legacy: "year" },
    "goal-plan": { enabled: false, where: ["online"], langs: ["th", "en", "zh"], legacy: "plan" }
  };
  const KEYS = Object.keys(PACKAGES);
  /** the committed table: every price null, VAT not decided */
  const TABLE = { currency: "THB", vatIncluded: null, prices: KEYS.reduce((/** @type {any} */ o, k) => { o[k] = null; return o; }, {}) };
  /** older key -> table key */
  const LEGACY = { full: "full-system", year: "full-year", plus: "membership", plan: "goal-plan" };
  /** the ONE localized name of each package (pay.js, lensiq-pay.js and fortune-paid.js read it); what a package covers is its own line, SCOPE */
  const NAMES = {
    th: { "single-topic": "ดูเชิงลึก 1 หัวข้อ", "full-system": "ดูครบทั้งศาสตร์", "bundle-3": "ชุด 3 ศาสตร์", "couple": "ดูคู่",
      "tourist": "Tourist reading (EN / 中文)", "membership": "สมาชิกรายเดือน (ยังไม่เปิด)", "full-year": "ฉบับเต็ม พร้อมรายเดือนทั้งปี", "goal-plan": "แผนตามเป้าหมาย" },
    en: { "single-topic": "One topic in depth", "full-system": "Full reading, all topics", "bundle-3": "Three-reading bundle", "couple": "Couple reading",
      "tourist": "Visitor reading", "membership": "Monthly membership (not open)", "full-year": "Full reading with the year month by month",
      "goal-plan": "Goal-based plan" },
    zh: { "single-topic": "单一主题深入解读", "full-system": "完整解读，所有主题", "bundle-3": "三项解读套餐", "couple": "双人合盘",
      "tourist": "游客解读", "membership": "月度会员（尚未开放）", "full-year": "完整解读＋全年逐月", "goal-plan": "按目标的安排" }
  };
  /** one line of scope per launch package, shown apart from the name */
  const SCOPE = {
    th: { "single-topic": "เลือก 1 หัวข้อ เปิดได้ 1 หน้าดูดวง", "full-system": "เปิดเชิงลึกทุกหัวข้อของหน้าดูดวงที่รองรับ", "bundle-3": "เลือกได้ 3 ศาสตร์ หรือใช้กับรายงานพื้นฐาน",
      "couple": "ดูความเข้ากันของ 2 คน หรือกลุ่ม 3-8 คน", "tourist": "อ่านเป็นภาษาอังกฤษหรือจีน เลือกได้ 3 หน้า เฉพาะที่ตู้" },
    en: { "single-topic": "Pick 1 topic; it opens 1 reading page", "full-system": "Opens the in-depth text of every topic on supported reading pages",
      "bundle-3": "Pick 3 readings, or use it for the basic report", "couple": "Compatibility for 2 people, or a group of 3 to 8",
      "tourist": "Read in English or Chinese; 3 pages; at the booth only" },
    zh: { "single-topic": "选择 1 个主题，可开 1 个解读页面", "full-system": "打开支持页面上所有主题的深入内容", "bundle-3": "可选 3 项解读，或用于基础报告",
      "couple": "2 人合盘，或 3-8 人的小组", "tourist": "英文或中文阅读，可选 3 页，仅限摊位" }
  };
  const NOT_SET = { th: "ราคายังไม่กำหนด", en: "Price not set yet", zh: "价格尚未设定" };
  const CUR = { th: "บาท", en: "THB", zh: "泰铢" };
  const VAT = { th: { true: "รวม VAT แล้ว", false: "ยังไม่รวม VAT" }, en: { true: "VAT included", false: "plus VAT" }, zh: { true: "含增值税", false: "不含增值税" } };

  /** @param {any} l @returns {"th"|"en"|"zh"} */
  const langOf = l => (l === "en" || l === "zh" ? l : "th");
  /** a usable amount: a finite number above 0 up to the ceiling, rounded to 2 decimals; anything else null @param {any} v */
  function amount(v) {
    if (typeof v !== "number" || !isFinite(v) || v <= 0 || v > MAX) return null;
    return Math.round(v * 100) / 100;
  }
  /** the owner values the deploy step injected (lensiq-owner-values.js), or null @param {any} [w] */
  function ownerValues(w) {
    const o = (w || W).LENSIQ_OWNER_VALUES;
    return o && typeof o === "object" ? o : null;
  }
  /** the price of one table key: the owner value when it is a usable amount, else null @param {string} key @param {any} [w] */
  function price(key, w) {
    if (!Object.prototype.hasOwnProperty.call(PACKAGES, key)) return null;
    const o = ownerValues(w), p = o && o.prices && typeof o.prices === "object" ? o.prices : null;
    return p && Object.prototype.hasOwnProperty.call(p, key) ? amount(p[key]) : TABLE.prices[key];
  }
  /** true / false when the owner decided, null when not decided @param {any} [w] */
  function vatIncluded(w) {
    const o = ownerValues(w);
    return o && typeof o.vatIncluded === "boolean" ? o.vatIncluded : TABLE.vatIncluded;
  }
  /** may this key be sold on the pay page? (a launch package with a price) @param {string} key @param {any} [w] */
  function sellable(key, w) {
    const p = PACKAGES[key];
    return !!p && p.enabled && price(key, w) !== null;
  }
  /** the price text: "49 บาท" / "49 THB" / "49 泰铢" style, or the not-set text @param {string} key @param {string} [lang] @param {any} [w] */
  function label(key, lang, w) {
    const l = langOf(lang), n = price(key, w);
    return n === null ? NOT_SET[l] : (Number.isInteger(n) ? String(n) : n.toFixed(2)) + " " + CUR[l];
  }
  /** the VAT note for the page language, or "" while not decided @param {string} [lang] @param {any} [w] */
  function vatNote(lang, w) {
    const v = vatIncluded(w);
    return v === null ? "" : VAT[langOf(lang)][String(v)];
  }
  /** fortune-paid.js keys (full / year / plus / plan, and single-topic) -> price or null @param {any} [w] */
  function forFortune(w) {
    /** @type {any} */
    const out = {};
    for (const k of Object.keys(LEGACY)) out[k] = price(/** @type {any} */ (LEGACY)[k], w);
    out["single-topic"] = price("single-topic", w);
    return out;
  }
  /** the pay page's LENSIQ_PRICES (full / single-topic / bundle-3 / couple / tourist / year / plus): a key that is not on sale
   *  (enabled false) is null @param {any} [w] */
  function forPay(w) {
    /** @type {any} */
    const out = {};
    for (const k of ["full", "single-topic", "bundle-3", "couple", "tourist", "year", "plus"]) {
      const t = /** @type {any} */ (LEGACY)[k] || k; out[k] = PACKAGES[t].enabled ? price(t, w) : null;
    }
    return out;
  }
  /** pay page wiring (runs before lensiq-pay-config.js): fill LENSIQ_PRICES / LENSIQ_PROMPTPAY_ID / LENSIQ_STAFF_PIN from the table
   *  and the owner values, only where nothing was set before; lensiq-pay-config.js then keeps them or puts its placeholders
   *  @param {any} [w] */
  function applyToPay(w) {
    w = w || W;
    const o = ownerValues(w);
    if (w.LENSIQ_PRICES == null) { const p = forPay(w); if (Object.keys(p).some(k => p[k] !== null)) w.LENSIQ_PRICES = p; }
    if (o && w.LENSIQ_PROMPTPAY_ID == null && typeof o.promptpayId === "string" && o.promptpayId.trim()) w.LENSIQ_PROMPTPAY_ID = o.promptpayId.trim();
    if (o && w.LENSIQ_STAFF_PIN == null && typeof o.staffPin === "string" && o.staffPin.trim().length >= 4) w.LENSIQ_STAFF_PIN = o.staffPin.trim();
    return w;
  }

  const api = { TABLE, PACKAGES, KEYS, LEGACY, NAMES, SCOPE, NOT_SET, MAX, amount, price, vatIncluded, sellable, label, vatNote, forFortune, forPay, applyToPay, langOf };
  if (isNode) module.exports = api;
  else {
    W.LQPrices = api;
    // the pay page loads this file with data-lq-prices="pay" (before lensiq-pay-config.js): fill its values from the table
    const cs = W.document && W.document.currentScript;
    if (cs && cs.getAttribute("data-lq-prices") === "pay") applyToPay(W);
  }
})(typeof window !== "undefined" ? window : globalThis);
