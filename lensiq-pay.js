/* lensiq-pay.js — LQPay: the client-side "pay-ready" scaffold (S61, owner entry 200 item 1). SWITCHED OFF: window.LENSIQ_PAY_ON === true.
 * Fixed tests: tests/unit/pay-s61-1223.test.js, tests/e2e/pay-s61-1223.e2e.mjs (locked before this file).
 * Everything stays on this device: no backend, no payment provider, no network call, no upload. The QR asks the payer's banking app
 * to transfer an exact amount to the shop's PromptPay ID (lensiq-promptpay.js builds the EMVCo payload + CRC-16). Whether money
 * ARRIVED is still checked by staff in the bank app; a slip or a staff PIN only unlocks the reading on this device, with an expiry.
 * S61c (owner entry 202): a customer slip upload unlocks (honour-based; the owner accepts the risk). One slip = one unlock on this
 * device: its 16-character hash flag goes on a used list (lq-pay-used, newest 200); the image and the full hash are never kept.
 * LENSIQ_PAY_SLIP_UNLOCK false turns the slip path off (staff PIN only). Future automatic check: docs/PAY-SLIP-VERIFY-DESIGN.md.
 * Browser: window.LQPay · Node: module.exports.
 *   enabled(win)                       true only for LENSIQ_PAY_ON === true
 *   priceState(plan, prices)           {set, amount}; a price is a finite number above 0 (null / 0 / text = "not set yet")
 *   priceLabel(plan, prices, lang)     "ราคายังไม่กำหนด" / "Price not set yet" / "价格尚未设定", or "12 บาท" / "THB 12" / "12 泰铢"
 *   idState(id) / qrPayload(id, amt)   "placeholder" | "invalid" | "ok"; the PromptPay payload or null (never a QR from a placeholder)
 *   makeStore({storage, now, hours, on, slip}) -> {isUnlocked(id), unlock(id, method, {slipHash}), slipUnlock(id, hash), revoke(id),
 *                                      expiresAt(id), methodOf(id)}; slipUnlock -> "ok" | "used" | "bad" | "off" | "fail"
 *   slipUnlockOn(win)                  false only for LENSIQ_PAY_SLIP_UNLOCK === false (owner entry 202: slip unlocks by default)
 *   isUnlocked(readingId) / unlock(readingId, method) / slipUnlock(readingId, hash)   the same on this page's localStorage and switches
 *   staffPinOk(entered, configured) / makePinGuard()    staff PIN check (placeholder never matches) and a 5-try lock-out
 *   slipFileOk(file) / hashBytes(buf)  slip image check; sha-256 hex (only a 16-character flag of it is stored, never the file)
 * Integration points for a reading page (not wired in v1, see docs/CONFIG-NOTES.md): fortune-paid.js allowed()/apply() would call
 * LQPay.isUnlocked("full" | "group" | "year" | "plus") before it locks a group; the buy button would open pay/index.html. */
(function (root, factory) {
  const m = factory(root);
  if (typeof module !== "undefined" && module.exports) module.exports = m; else /** @type {any} */ (root).LQPay = m;
})(typeof self !== "undefined" ? self : this, function (root) {
  "use strict";
  const KEY = "lq-pay-unlock";
  const USED_KEY = "lq-pay-used";
  const USED_MAX = 200;
  const PLACEHOLDER_ID = "PROMPTPAY_ID_PLACEHOLDER";
  const PLACEHOLDER_PIN = "STAFF_PIN_PLACEHOLDER";
  const PLANS = ["full", "group", "year", "plus"];
  const METHODS = ["slip", "staff"];
  const MAX_AMOUNT = 9999999.99;
  const SLIP_MAX = 10 * 1024 * 1024;
  const SLIP_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];

  const TEXT = {
    th: {
      title: "ชำระเงินด้วยพร้อมเพย์", offNote: "หน้านี้ยังไม่เปิดให้บริการ", back: "กลับหน้าแรก",
      intro: "เลือกรายการที่ต้องการ สแกน QR จ่ายผ่านแอปธนาคาร แล้วแนบสลิปหรือให้พนักงานยืนยัน เพื่อปลดล็อกบนเครื่องนี้",
      choose: "เลือกรายการ", planFull: "คำทำนายฉบับเต็ม ทุกหมวด", planGroup: "อ่านเชิงลึก 1 หมวด", planYear: "ฉบับเต็ม พร้อมรายเดือนทั้งปี",
      planPlus: "Plus อ่านเชิงลึกทุกหน้า", locked: "ล็อก", unlocked: "ปลดล็อกแล้ว", cur: "บาท",
      priceUnset: "ราคายังไม่กำหนด", idLabel: "พร้อมเพย์ของร้าน", idPlaceholder: "ตัวอย่าง (ยังไม่ได้ตั้งค่า)",
      placeholderNote: "ค่าในหน้านี้เป็นค่าตัวอย่าง ราคาและบัญชีรับเงินยังไม่ถูกตั้งค่า จึงยังไม่แสดง QR และยังไม่มีการเก็บเงิน",
      notReadyPrice: "ยังไม่ได้กำหนดราคารายการนี้ จึงยังไม่แสดง QR", notReadyId: "ยังไม่ได้ตั้งค่าพร้อมเพย์ของร้าน จึงยังไม่แสดง QR",
      payTitle: "สแกนเพื่อชำระ", amountLabel: "ยอดชำระ", scanHint: "เปิดแอปธนาคาร เลือกสแกน QR แล้วตรวจยอดก่อนยืนยัน",
      honest: "ระบบนี้ไม่ได้ตรวจว่าเงินเข้าแล้วหรือยัง พนักงานจะดูในแอปธนาคารของร้าน",
      localOnly: "สลิปอ่านในเครื่องนี้เท่านั้น ไม่ได้อัปโหลดไปที่ใด และไม่เก็บรูปไว้",
      slipTitle: "แนบสลิป", slipHint: "เลือกรูปสลิปจากเครื่อง (ไม่เกิน 10 MB)", slipBad: "ไฟล์นี้ใช้ไม่ได้ เลือกรูปภาพไม่เกิน 10 MB",
      staffBtn: "พนักงานยืนยัน", pinLabel: "รหัสพนักงาน", pinOk: "ยืนยัน", pinWrong: "รหัสไม่ถูกต้อง", pinLocked: "ใส่ผิดหลายครั้ง รอสักครู่แล้วลองใหม่",
      pinUnset: "ยังไม่ได้ตั้งรหัสพนักงาน",
      unlockedMsg: "ปลดล็อกบนเครื่องนี้แล้ว ใช้ได้ถึง {t}", demoTitle: "ตัวอย่างการปลดล็อก",
      demoLocked: "เลือกรายการและชำระเงิน เนื้อหาตัวอย่างจะแสดงที่นี่", demoUnlocked: "นี่คือเนื้อหาตัวอย่างของรายการที่ปลดล็อกแล้ว บนเครื่องนี้เท่านั้น",
      slipUsed: "สลิปนี้เคยใช้ปลดล็อกบนเครื่องนี้แล้ว กรุณาแนบสลิปของรายการนี้ หรือให้พนักงานช่วยดู",
      slipDone: "ปลดล็อกจากสลิปที่แนบ ระบบยังไม่ได้ตรวจยอดเงินกับธนาคาร",
      noPath: "จุดนี้ยังไม่เปิดวิธีปลดล็อก กรุณาติดต่อพนักงาน"
    },
    en: {
      title: "Pay with PromptPay", offNote: "This page is not open yet.", back: "Back to home",
      intro: "Choose a reading, scan the QR in your banking app, then attach the slip or ask staff to confirm. It unlocks on this device.",
      choose: "Choose a reading", planFull: "Full reading, every group", planGroup: "One group in depth", planYear: "Full reading with the year month by month",
      planPlus: "Plus, in depth on every page", locked: "Locked", unlocked: "Unlocked", cur: "THB",
      priceUnset: "Price not set yet", idLabel: "Shop PromptPay", idPlaceholder: "Placeholder (not set up yet)",
      placeholderNote: "The values on this page are placeholders. The price and the receiving account are not set, so no QR is shown and nothing is charged.",
      notReadyPrice: "This reading has no price yet, so no QR is shown.", notReadyId: "The shop PromptPay is not set up yet, so no QR is shown.",
      payTitle: "Scan to pay", amountLabel: "Amount", scanHint: "Open your banking app, choose scan QR, and check the amount before you confirm.",
      honest: "This page does not check that the money arrived. Staff look in the shop's bank app.",
      localOnly: "The slip is read on this device only. It is not uploaded anywhere and the image is not kept.",
      slipTitle: "Attach the slip", slipHint: "Choose the slip image from this device (up to 10 MB)", slipBad: "This file cannot be used. Choose an image up to 10 MB.",
      staffBtn: "Staff confirm", pinLabel: "Staff PIN", pinOk: "Confirm", pinWrong: "That PIN is not right.", pinLocked: "Too many tries. Wait a moment and try again.",
      pinUnset: "No staff PIN is set up yet.",
      unlockedMsg: "Unlocked on this device until {t}", demoTitle: "Unlock demo",
      demoLocked: "Choose a reading and pay. Sample content appears here.", demoUnlocked: "This is sample content for the unlocked reading, on this device only.",
      slipUsed: "This slip has already unlocked a reading on this device. Attach the slip for this reading, or ask staff.",
      slipDone: "Unlocked from the attached slip. The money has not been checked with the bank.",
      noPath: "No way to unlock is open here yet. Please ask staff."
    },
    zh: {
      title: "使用 PromptPay 付款", offNote: "此页面尚未开放。", back: "返回首页",
      intro: "选择项目，用银行 App 扫描二维码付款，再上传付款凭证或请工作人员确认，即可在本设备解锁。",
      choose: "选择项目", planFull: "完整解读，所有类别", planGroup: "单一类别深度解读", planYear: "完整解读，含全年逐月",
      planPlus: "Plus，每页深度解读", locked: "未解锁", unlocked: "已解锁", cur: "泰铢",
      priceUnset: "价格尚未设定", idLabel: "店铺 PromptPay", idPlaceholder: "示例（尚未设置）",
      placeholderNote: "本页的数值均为示例。价格和收款账户尚未设置，因此不显示二维码，也不会收费。",
      notReadyPrice: "此项目尚未设定价格，因此不显示二维码。", notReadyId: "店铺 PromptPay 尚未设置，因此不显示二维码。",
      payTitle: "扫码付款", amountLabel: "金额", scanHint: "打开银行 App，选择扫码，确认金额后再付款。",
      honest: "本页不会检查款项是否到账，由工作人员在店铺的银行 App 中查看。",
      localOnly: "付款凭证仅在本设备读取，不会上传到任何地方，图片也不会保存。",
      slipTitle: "上传付款凭证", slipHint: "从本设备选择凭证图片（不超过 10 MB）", slipBad: "此文件无法使用，请选择不超过 10 MB 的图片。",
      staffBtn: "工作人员确认", pinLabel: "工作人员密码", pinOk: "确认", pinWrong: "密码不正确。", pinLocked: "尝试次数过多，请稍后再试。",
      pinUnset: "尚未设置工作人员密码。",
      unlockedMsg: "已在本设备解锁，有效期至 {t}", demoTitle: "解锁演示",
      demoLocked: "选择项目并付款后，示例内容会显示在这里。", demoUnlocked: "这是已解锁项目的示例内容，仅在本设备显示。",
      slipUsed: "此付款凭证已在本设备解锁过项目。请上传本项目的凭证，或请工作人员协助。",
      slipDone: "已根据上传的付款凭证解锁。系统尚未向银行核对款项。",
      noPath: "此处尚未开放解锁方式，请联系工作人员。"
    }
  };

  /** @param {any} w */
  function enabled(w) { return !!w && w.LENSIQ_PAY_ON === true; }
  /** owner entry 202: a slip unlocks unless the owner sets LENSIQ_PAY_SLIP_UNLOCK = false @param {any} w */
  function slipUnlockOn(w) { return !!w && w.LENSIQ_PAY_SLIP_UNLOCK !== false; }
  /** 16-character lower-case flag of a sha-256 hex, or "" @param {any} h */
  const flagOf = h => (typeof h === "string" && /^[0-9a-f]{16,}$/i.test(h) ? h.slice(0, 16).toLowerCase() : "");
  /** @param {any} lang */
  const L = lang => (lang === "en" || lang === "zh" ? lang : "th");

  /** @param {string} plan @param {any} prices */
  function priceState(plan, prices) {
    const none = { set: false, amount: null };
    if (PLANS.indexOf(plan) < 0 || !prices || typeof prices !== "object") return none;
    const v = prices[plan];
    if (typeof v !== "number" || !Number.isFinite(v) || v <= 0) return none;
    const a = Math.round(v * 100) / 100;
    return a > 0 && a <= MAX_AMOUNT ? { set: true, amount: a } : none;
  }
  /** @param {string} plan @param {any} prices @param {string} [lang] */
  function priceLabel(plan, prices, lang) {
    const l = L(lang), s = priceState(plan, prices);
    if (!s.set) return TEXT[l].priceUnset;
    const n = Number.isInteger(s.amount) ? String(s.amount) : /** @type {number} */ (s.amount).toFixed(2);
    return l === "en" ? TEXT.en.cur + " " + n : n + " " + TEXT[l].cur;
  }

  /** @returns {any} */
  function PP() {
    const g = /** @type {any} */ (root || {});
    if (g.LQPromptPay) return g.LQPromptPay;
    if (typeof module !== "undefined" && module.exports) { const p = "./lensiq-promptpay.js"; return require(p); }
    return null;
  }
  /** @param {any} id */
  function idState(id) {
    const s = String(id == null ? "" : id).trim();
    if (!s || s === PLACEHOLDER_ID) return "placeholder";
    const pp = PP();
    return pp && pp.validTarget(s) ? "ok" : "invalid";
  }
  /** @param {any} id @param {any} amount */
  function qrPayload(id, amount) {
    if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0 || amount > MAX_AMOUNT) return null;
    if (idState(id) !== "ok") return null;
    return PP().payload(String(id).trim(), amount);
  }

  const idOk = (/** @type {any} */ id) => typeof id === "string" && /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,63}$/.test(id);
  const clampHours = (/** @type {any} */ h) => { const n = Number(h); return !(n > 0) || !Number.isFinite(n) ? 24 : Math.min(720, Math.max(1, n)); };

  /** @param {{storage?: any, now?: () => number, hours?: any, on?: () => boolean, slip?: () => boolean}} o */
  function makeStore(o) {
    const storage = o && o.storage, now = (o && o.now) || Date.now, on = (o && o.on) || (() => false), slipOn = (o && o.slip) || (() => true);
    const hours = () => clampHours(o && o.hours);
    function read() {
      try {
        const v = storage ? JSON.parse(storage.getItem(KEY) || "null") : null;
        return v && typeof v === "object" && !Array.isArray(v) ? v : {};
      } catch (e) { return {}; }
    }
    const live = (/** @type {any} */ e, /** @type {number} */ t) => !!e && typeof e === "object" && METHODS.indexOf(e.m) >= 0 && typeof e.exp === "number" && Number.isFinite(e.exp) && e.exp > t;
    function write(/** @type {any} */ map) { try { storage.setItem(KEY, JSON.stringify(map)); return true; } catch (e) { return false; } }
    /** used slip flags on this device (16-hex strings only); unreadable = empty @returns {string[]} */
    function readUsed() {
      try {
        const v = storage ? JSON.parse(storage.getItem(USED_KEY) || "[]") : [];
        return Array.isArray(v) ? v.filter(x => typeof x === "string" && /^[0-9a-f]{16}$/.test(x)) : [];
      } catch (e) { return []; }
    }
    function isUnlocked(/** @type {any} */ id) { return on() && idOk(id) && live(read()[id], now()); }
    function expiresAt(/** @type {any} */ id) { return isUnlocked(id) ? read()[id].exp : null; }
    function methodOf(/** @type {any} */ id) { return isUnlocked(id) ? read()[id].m : null; }
    /** @param {any} id @param {any} hash @returns {"ok"|"used"|"bad"|"off"|"fail"} */
    function slipUnlock(id, hash) {
      if (!on() || !slipOn()) return "off";
      const h = flagOf(hash);
      if (!idOk(id) || !h) return "bad";
      if (!storage) return "fail";
      const used = readUsed();
      if (used.indexOf(h) >= 0) return "used";
      const t = now(), cur = read(), map = /** @type {any} */ ({});
      for (const k of Object.keys(cur)) if (idOk(k) && live(cur[k], t)) map[k] = cur[k];
      for (const k of Object.keys(map)) if (map[k].h === h) return "used";
      used.push(h);
      try { storage.setItem(USED_KEY, JSON.stringify(used.slice(-USED_MAX))); } catch (e) { return "fail"; }
      map[id] = { m: "slip", at: t, exp: t + hours() * 3600 * 1000, h };
      return write(map) ? "ok" : "fail";
    }
    function unlock(/** @type {any} */ id, /** @type {any} */ method, /** @type {any} */ opt) {
      if (method === "slip") return slipUnlock(id, opt && opt.slipHash) === "ok";
      if (!on() || !storage || !idOk(id) || METHODS.indexOf(method) < 0) return false;
      const t = now(), cur = read(), map = /** @type {any} */ ({});
      for (const k of Object.keys(cur)) if (idOk(k) && live(cur[k], t)) map[k] = cur[k];
      map[id] = { m: method, at: t, exp: t + hours() * 3600 * 1000 };
      return write(map);
    }
    function revoke(/** @type {any} */ id) {
      if (!on() || !storage || !idOk(id)) return false;
      const map = read(); delete map[id]; return write(map);
    }
    return { isUnlocked, unlock, slipUnlock, revoke, expiresAt, methodOf };
  }
  function pageStore() {
    const g = /** @type {any} */ (root || {});
    let st = null; try { st = g.localStorage || null; } catch (e) { st = null; }
    return makeStore({ storage: st, hours: g.LENSIQ_PAY_UNLOCK_HOURS, on: () => enabled(g), slip: () => slipUnlockOn(g) });
  }
  /** @param {string} readingId */
  const isUnlocked = readingId => pageStore().isUnlocked(readingId);
  /** @param {string} readingId @param {string} method @param {{slipHash?: string}} [opt] */
  const unlock = (readingId, method, opt) => pageStore().unlock(readingId, method, opt);
  /** @param {string} readingId @param {string} hash */
  const slipUnlock = (readingId, hash) => pageStore().slipUnlock(readingId, hash);

  const pinUsable = (/** @type {any} */ cfg) => typeof cfg === "string" && cfg.length >= 4 && cfg !== PLACEHOLDER_PIN;
  /** @param {any} entered @param {any} configured */
  function staffPinOk(entered, configured) {
    if (!pinUsable(configured) || typeof entered !== "string") return false;
    const a = entered.trim(); let d = a.length ^ configured.length;
    for (let i = 0; i < configured.length; i++) d |= (a.charCodeAt(i) || 0) ^ configured.charCodeAt(i);
    return d === 0;
  }
  /** @param {{now?: () => number, max?: number, lockMs?: number}} [o] */
  function makePinGuard(o) {
    const now = (o && o.now) || Date.now, max = (o && o.max) || 5, lockMs = (o && o.lockMs) || 60000;
    let fails = 0, until = 0;
    return {
      /** @param {any} entered @param {any} configured @returns {"ok"|"wrong"|"locked"|"unset"} */
      try(entered, configured) {
        if (!pinUsable(configured)) return "unset";
        const t = now();
        if (until && t < until) return "locked";
        if (until) { until = 0; fails = 0; }
        if (staffPinOk(entered, configured)) { fails = 0; return "ok"; }
        fails++;
        if (fails >= max) { until = t + lockMs; return "locked"; }
        return "wrong";
      }
    };
  }

  /** @param {any} f */
  function slipFileOk(f) { return !!f && SLIP_TYPES.indexOf(f.type) >= 0 && typeof f.size === "number" && f.size > 0 && f.size <= SLIP_MAX; }
  /** @param {ArrayBuffer} buf */
  async function hashBytes(buf) {
    const g = /** @type {any} */ (root || {});
    let subtle = g.crypto && g.crypto.subtle;
    if (!subtle && typeof require === "function") { const m = "node:crypto"; subtle = require(m).webcrypto.subtle; }
    const d = new Uint8Array(await subtle.digest("SHA-256", buf));
    let s = ""; for (let i = 0; i < d.length; i++) s += d[i].toString(16).padStart(2, "0");
    return s;
  }

  /** page language: ?lang=, then lq-lang, then <html lang> @param {any} w */
  function langOf(w) {
    try { const m = /[?&]lang=(th|en|zh)\b/.exec(w.location.search); if (m) return m[1]; } catch (e) { /* none */ }
    try { const s = w.localStorage.getItem("lq-lang"); if (s === "th" || s === "en" || s === "zh") return s; } catch (e) { /* blocked */ }
    const h = String((w.document && w.document.documentElement.lang) || "");
    return /^zh/i.test(h) ? "zh" : /^en/i.test(h) ? "en" : "th";
  }

  return { KEY, USED_KEY, PLANS, TEXT, PLACEHOLDER_ID, enabled, slipUnlockOn, priceState, priceLabel, idState, qrPayload, makeStore,
    isUnlocked, unlock, slipUnlock, staffPinOk, makePinGuard, slipFileOk, hashBytes, langOf, pinUsable };
});
