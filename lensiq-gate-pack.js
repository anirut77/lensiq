/* lensiq-gate-pack.js — compat.html and report.html: basic free, full paid (owner inbox entry 214 (d), 2026-12-25; slot golive 214d).
 * Default OFF: acts only when the paid switch LENSIQ_FORTUNE_PAID is a literal true and the tester link (LENSIQ_BETA) is not set; off, nothing
 * is requested, wrapped or drawn. On: the basic result stays free; the full one needs a package unlocked on this device (lensiq-pay-unlock.js:
 * LENSIQ_PAY_ON and an unexpired "lq-pay-unlock" entry; honour-based like the pay page). compat.html: the full compat reading = "couple"
 * (tierFor wrapped; free two categories + one offer). report.html: the 3-system report = "bundle-3", the couple report = "couple", the year
 * report = "full-year" (not on sale); report.js asks this file and requests it only when switched on. No locked text is ever drawn, no
 * network call, no price here (the text comes from lensiq-rates.js; null = not set). Fails closed. A base tier "free" (crisis / calm) stays
 * free and draws no offer. Browser: window.LQPayGate · Node: module.exports. */
(function (root, factory) {
  const m = factory(root);
  if (typeof module !== "undefined" && module.exports) module.exports = m;
  else { const g = /** @type {any} */ (root); g.LQPayGate = m; m.wire(g); }
})(typeof self !== "undefined" ? self : this, function (/** @type {any} */ root) {
  "use strict";
  const PLANS = { compat: "couple", report_basic: "bundle-3", report_compat: "couple", report_annual: "full-year" };
  const TEXT = {
    th: {
      "name_couple": "ดูคู่ ฉบับเต็ม", "name_bundle-3": "ชุดสามศาสตร์ ฉบับเต็ม", "name_full-year": "ฉบับเต็มพร้อมรายเดือนทั้งปี",
      lead: "ผลพื้นฐานดูได้ฟรี ส่วนฉบับเต็มอยู่ในแพ็กเกจที่ซื้อได้ ยังไม่มีการเปิดข้อความที่ล็อกไว้",
      buy: "ดูฉบับเต็ม", priceUnset: "ราคายังไม่กำหนด",
      notOnSale: "ยังไม่เปิดขาย ระบบสั่งซื้อยังไม่เชื่อมต่อ และไม่มีการเก็บเงิน", notForSale: "รายการนี้ยังไม่เปิดขาย",
      back: "ชำระแล้วกลับมาที่หน้านี้ ฉบับเต็มจะเปิดให้เองบนเครื่องนี้",
      reportMode: "รายงานฉบับย่อดูได้ฟรี ส่วนฉบับเต็มอยู่ในแพ็กเกจที่ซื้อได้", credit: "ฉบับเต็มอยู่ในแพ็กเกจ"
    },
    en: {
      "name_couple": "Couple reading, full", "name_bundle-3": "Three-reading bundle, full", "name_full-year": "Full reading with the year month by month",
      lead: "The basic result is free. The full reading is part of a package you can buy; the locked text is not shown here.",
      buy: "See the full reading", priceUnset: "Price not set yet",
      notOnSale: "Not on sale yet: ordering is not connected and nothing is charged", notForSale: "This item is not on sale yet",
      back: "Paid? Come back to this page and the full reading opens by itself on this device",
      reportMode: "The short report is free. The full report is part of a package you can buy.", credit: "Full report is in a package"
    },
    zh: {
      "name_couple": "双人合盘（完整版）", "name_bundle-3": "三项解读套餐（完整版）", "name_full-year": "完整解读＋全年逐月",
      lead: "基础结果免费，完整解读属于可购买的套餐；被锁定的内容不会显示在此。",
      buy: "查看完整版", priceUnset: "价格尚未设定",
      notOnSale: "尚未开售：订购功能未连接，也不会收费", notForSale: "此项目尚未开售",
      back: "已付款？回到本页，完整版会在本设备上自动打开",
      reportMode: "简版报告免费，完整报告属于可购买的套餐。", credit: "完整报告在套餐中"
    }
  };
  const langOf = (/** @type {any} */ l) => (l === "en" || l === "zh" ? l : "th");
  const pageLang = (/** @type {any} */ w) => { try { return langOf(w.LQI18N && w.LQI18N.lang); } catch (e) { return "th"; } };
  const text = (/** @type {any} */ lang, /** @type {string} */ key) => TEXT[langOf(lang)][/** @type {"lead"} */ (key)] || "";

  /** a literal true, never with the tester link @param {any} w */
  const on = w => !!w && true === w.LENSIQ_FORTUNE_PAID && w.LENSIQ_BETA !== true;
  /** @param {any} w */
  const unlockApi = w => (w && (w.LQPayUnlock || w.LQPay)) || null;
  /** unlocked on this device, pay switch on (anything missing = closed) @param {any} w @param {string} plan */
  function unlocked(w, plan) {
    try {
      const p = unlockApi(w);
      return !!p && typeof p.enabled === "function" && typeof p.isUnlocked === "function" && p.enabled(w) === true && p.isUnlocked(plan) === true;
    } catch (e) { return false; }
  }
  /** off: the base tier; on: "full" only for a base "full" with the plan unlocked @param {any} w @param {any} base @param {string} plan */
  function tier(w, base, plan) {
    if (!on(w) || base !== "full") return base;
    return unlocked(w, plan) ? "full" : "free";
  }
  /** on and not unlocked @param {any} w @param {string} plan */
  const closed = (w, plan) => on(w) && !unlocked(w, plan);
  /** the pay page address (as fortune-paid.js): plan, way back, booth kept @param {string} plan @param {any} w */
  function payUrl(plan, w) {
    const U = w && w.LQPayUnlock, m = /([a-z0-9]+)\.html$/.exec(String((w && w.location && w.location.pathname) || ""));
    let booth = false; try { booth = !!(U && U.atBooth && U.atBooth(w)); } catch (e) { booth = false; }
    return "pay/index.html" + (booth ? "?booth&" : "?") + "plan=" + plan + (m ? "&from=" + m[1] : "");
  }
  /** on sale AND priced, the same check as the pay page (lensiq-rates.js table) @param {any} w @param {string} plan */
  function sellable(w, plan) {
    const P = w && w.LQPrices, e = P && P.PACKAGES && P.PACKAGES[plan];
    return e ? e.enabled === true && (typeof P.sellable !== "function" || P.sellable(plan, w) === true) : plan !== "full-year";
  }
  /** @param {any} w @param {string} plan @param {string} lang */
  function priceText(w, plan, lang) {
    try { const P = w && w.LQPrices; if (P && typeof P.label === "function") return String(P.label(plan, lang, w)); } catch (e) { /* unset */ }
    return text(lang, "priceUnset");
  }

  /** the offer block: name, price text, lead, buy button or note; no locked text @param {any} doc @param {any} w @param {string} plan @param {string} [lang] */
  function offer(doc, w, plan, lang) {
    const l = langOf(lang || pageLang(w)), T = TEXT[l];
    const el = (/** @type {string} */ tag, /** @type {string} */ cls, /** @type {string} */ txt) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
    const box = el("section", "lq-paid-box lq-gate fk-block", "");
    box.setAttribute("data-lq-gate", plan); box.setAttribute("data-lq-upsell", "gate"); box.setAttribute("data-lq-crisis-sales", "");
    const price = priceText(w, plan, l);
    box.appendChild(el("h3", "", T[/** @type {"lead"} */ ("name_" + plan)] || plan));
    box.appendChild(el("p", "lq-paid-price", price));
    const note = el("p", "lq-paid-note", ""); note.setAttribute("data-lq-gate-note", ""); note.setAttribute("role", "status");
    if (!sellable(w, plan)) { note.textContent = T.notForSale; box.appendChild(note); return box; }
    box.appendChild(el("p", "lq-paid-lead", T.lead));
    const b = el("button", "chip lq-paid-buy", T.buy + " · " + price); b.setAttribute("type", "button"); b.setAttribute("data-lq-buy", plan);
    note.hidden = true;
    b.addEventListener("click", () => {
      const p = unlockApi(w);
      let payOn = false; try { payOn = !!p && typeof p.enabled === "function" && p.enabled(w) === true; } catch (e) { payOn = false; }
      if (!payOn) { note.textContent = T.notOnSale; note.hidden = false; return; }
      note.textContent = T.back; note.hidden = false;
      const url = payUrl(plan, w);
      let win = null; try { win = w.open(url, "_blank"); } catch (e) { win = null; }
      if (win) { try { win.opener = null; } catch (e) { /* other window */ } return; }
      try { w.location.assign(url); } catch (e) { /* stay */ }
    });
    box.appendChild(b); box.appendChild(note);
    return box;
  }

  /** request the pay files this page lacks, in order @param {any} w */
  function loadPay(w) {
    const d = w.document; if (!d || !d.createElement) return [];
    const me = d.currentScript, dir = me && me.src ? String(me.src).replace(/[^/]*$/, "") : "";
    const need = [["lensiq-owner-values.js?v=1", !!w.LENSIQ_OWNER_VALUES], ["lensiq-rates.js?v=1", !!w.LQPrices],
      ["lensiq-pay-config.js?v=2", typeof w.LENSIQ_PAY_UNLOCK_HOURS !== "undefined"], ["lensiq-pay-unlock.js?v=1", !!unlockApi(w)]];
    const added = [];
    for (const [f, have] of need) {
      const base = String(f).split("?")[0];
      if (have || (d.querySelector && d.querySelector('script[src*="' + base + '"]'))) continue;
      const s = d.createElement("script"); s.setAttribute("src", dir + f); s.async = false;
      (d.head || d.documentElement).appendChild(s); added.push(f);
    }
    return added;
  }

  /** compat.html: tierFor asks the gate; the offer follows the free categories; back from the pay tab recomputes once @param {any} w */
  function wireCompat(w) {
    const C = w.LQCompat;
    if (!C || typeof C.tierFor !== "function" || C.tierFor.__lqGate) return;
    const orig = C.tierFor, state = { closed: false };
    const wrapped = /** @type {any} */ (function (/** @type {any} */ win) {
      const base = orig.apply(this, arguments), t = tier(win || w, base, PLANS.compat);
      state.closed = base === "full" && t !== "full";
      return t;
    });
    wrapped.__lqGate = true; C.tierFor = wrapped;
    const d = w.document;
    if (!d || typeof w.MutationObserver !== "function") return;
    const sync = () => {
      const r = d.getElementById("cpResult"); if (!r || r.hidden) return;
      const have = r.querySelector("[data-lq-gate]");
      if (state.closed && !have && r.querySelector("[data-compat-overview]")) {
        const box = offer(d, w, PLANS.compat), end = r.querySelector(":scope > .lq-helpline, :scope > .lq-helpline-result");
        if (end) r.insertBefore(box, end); else r.appendChild(box);
      } else if (!state.closed && have) have.remove();
    };
    const start = () => {
      const r = d.getElementById("cpResult"); if (!r) return;
      new w.MutationObserver(sync).observe(r, { childList: true });
    };
    if (d.getElementById("cpResult")) start(); else d.addEventListener("DOMContentLoaded", start, { once: true });
    const back = () => {
      try {
        if (!state.closed || !unlocked(w, PLANS.compat)) return;
        const go = d.getElementById("cpGo"), f = go && go.form;
        if (f && !go.disabled && typeof f.requestSubmit === "function") f.requestSubmit();
      } catch (e) { /* the person taps again */ }
    };
    for (const ev of ["focus", "pageshow", "storage"]) { try { w.addEventListener(ev, back); } catch (e) { /* no events */ } }
  }

  /** the one entry: nothing done unless on @param {any} w */
  function wire(w) {
    if (!on(w)) return false;
    if (w.__lqGateWired) return true;
    w.__lqGateWired = true;
    loadPay(w);
    if (/\/compat\.html$/.test(String((w.location && w.location.pathname) || ""))) wireCompat(w);
    return true;
  }

  return { PLANS, TEXT, on, unlocked, tier, closed, payUrl, sellable, offer, text, wire, pageLang };
});
