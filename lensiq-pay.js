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
 * LQPay.isUnlocked("full" | "single-topic" | "year" | "plus") before it locks a group; the buy button would open pay/index.html. */
(function (root, factory) {
  const m = factory(root);
  if (typeof module !== "undefined" && module.exports) module.exports = m; else /** @type {any} */ (root).LQPay = m;
})(typeof self !== "undefined" ? self : this, function (root) {
  "use strict";
  // the unlock store lives in lensiq-pay-unlock.js (g1c split: reading pages load only that file, never these page texts)
  /** @returns {any} */
  function UNL() {
    const g = /** @type {any} */ (root || {});
    if (g.LQPayUnlock) return g.LQPayUnlock;
    if (typeof module !== "undefined" && module.exports) { const p = "./lensiq-pay-unlock.js"; return require(p); }
    return null;
  }
  const U = UNL();
  const KEY = U.KEY;
  const USED_KEY = U.USED_KEY;
  const PLACEHOLDER_ID = "PROMPTPAY_ID_PLACEHOLDER";
  const PLACEHOLDER_PIN = "STAFF_PIN_PLACEHOLDER";
  const PLANS = ["full", "single-topic", "bundle-3", "couple", "tourist", "year", "plus"];
  /** the packages on sale at launch, in the order the pay page lists them (owner entry 214: the agreed set only; no "1 group") */
  const LAUNCH = ["full", "single-topic", "bundle-3", "couple", "tourist"];
  const MAX_AMOUNT = 9999999.99;
  const SLIP_MAX = 10 * 1024 * 1024;
  const SLIP_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];

  const TEXT = {
    th: {
      title: "ชำระเงินด้วยพร้อมเพย์", offNote: "หน้านี้ยังไม่เปิดให้บริการ", back: "กลับหน้าแรก", backReading: "กลับไปอ่านคำทำนาย",
      intro: "เลือกรายการที่ต้องการ สแกน QR จ่ายผ่านแอปธนาคาร แล้วแนบสลิปหรือให้พนักงานยืนยัน เพื่อปลดล็อกบนเครื่องนี้",
      introBoth: "เลือกรายการที่ต้องการ สแกน QR จ่ายผ่านแอปธนาคาร แล้วแนบสลิปหรือให้พนักงานยืนยัน เพื่อปลดล็อกบนเครื่องนี้",
      introSlip: "เลือกรายการที่ต้องการ สแกน QR จ่ายผ่านแอปธนาคาร แล้วเลือกรูปสลิปเพื่อปลดล็อกบนเครื่องนี้",
      introStaff: "เลือกรายการที่ต้องการ สแกน QR จ่ายผ่านแอปธนาคาร แล้วให้พนักงานยืนยันเพื่อปลดล็อกบนเครื่องนี้",
      introNone: "เลือกรายการเพื่อดูรายละเอียด",
      durPersonal: "ปลดล็อกแล้วใช้ได้ {h} ชั่วโมงบนเครื่องนี้เท่านั้น",
      durBooth: "ที่ตู้นี้ สิทธิ์ใช้ได้จนกว่าจะส่งต่อให้คนถัดไป หรือไม่มีการใช้งานเกิน {s} วินาที แล้วจะถูกล้างทั้งหมด รวมถึงหน้าที่เลือกไว้แต่ยังไม่ได้ใช้",
      unlockedBooth: "ปลดล็อกบนตู้นี้แล้ว ใช้ได้จนกว่าจะส่งต่อให้คนถัดไป หรือไม่มีการใช้งานเกิน {s} วินาที",
      qrCap: "QR นี้ใช้ชำระเงินเท่านั้น (ไม่ใช่หน้าแรกของ LENSIQ)",
      backCompat: "ปลดล็อกแล้ว กลับไปหน้าดูความเข้ากัน ฉบับเต็มจะเปิดให้เองบนเครื่องนี้",
      backReport: "ปลดล็อกแล้ว กลับไปหน้ารายงาน ฉบับเต็มจะเปิดให้เองบนเครื่องนี้",
      pickDirect: "ใช้เปิดหน้าดูดวงได้อีก {n} หน้า: เปิดหน้าดูดวงที่ต้องการ แล้วกดใช้แพ็กเกจกับหน้านั้น",
      planUnavailable: "{name} ยังไม่เปิดขายหรือยังไม่ได้กำหนดราคา จึงยังไม่แสดง QR",
      choose: "เลือกรายการ", planFull: "ดูครบทั้งศาสตร์", planSingle: "ดูเชิงลึก 1 หัวข้อ", planBundle3: "ชุด 3 ศาสตร์", planCouple: "ดูคู่",
        planTourist: "Tourist reading (EN / 中文)", planYear: "ฉบับเต็ม พร้อมรายเดือนทั้งปี",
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
      unlockedMsg: "ปลดล็อกบนเครื่องนี้แล้ว ใช้ได้ถึง {t}", pickHint: "เปิดหน้าดูดวงที่ต้องการ แล้วกดใช้แพ็กเกจกับหน้านั้น (เปิดได้ {n} หน้า ภายในเวลาที่กำหนด)",
        pickOne: "เปิดได้ 1 หน้า: หน้าที่กดซื้อมา", noneListed: "ยังไม่มีรายการเปิดขาย", demoTitle: "ตัวอย่างการปลดล็อก",
      demoLocked: "เลือกรายการและชำระเงิน เนื้อหาตัวอย่างจะแสดงที่นี่", demoUnlocked: "นี่คือเนื้อหาตัวอย่างของรายการที่ปลดล็อกแล้ว บนเครื่องนี้เท่านั้น",
      slipUsed: "สลิปนี้เคยใช้ปลดล็อกบนเครื่องนี้แล้ว กรุณาแนบสลิปของรายการนี้ หรือให้พนักงานช่วยดู",
      slipDone: "ปลดล็อกจากสลิปที่แนบ ระบบยังไม่ได้ตรวจยอดเงินกับธนาคาร",
      noPath: "จุดนี้ยังไม่เปิดวิธีปลดล็อก กรุณาติดต่อพนักงาน"
    },
    en: {
      title: "Pay with PromptPay", offNote: "This page is not open yet.", back: "Back to home", backReading: "Back to your reading",
      intro: "Choose a reading, scan the QR in your banking app, then attach the slip or ask staff to confirm. It unlocks on this device.",
      introBoth: "Choose a reading, scan the QR in your banking app, then attach the slip or ask staff to confirm. It unlocks on this device.",
      introSlip: "Choose a reading, scan the QR in your banking app, then choose the slip image. It unlocks on this device.",
      introStaff: "Choose a reading, scan the QR in your banking app, then ask staff to confirm. It unlocks on this device.",
      introNone: "Choose a reading to see what is available.",
      durPersonal: "Once unlocked it stays open for {h} hours, on this device only.",
      durBooth: "At this booth, access lasts until you hand over to the next person or the booth is idle for {s} seconds. It is then cleared, including any page choices not used yet.",
      unlockedBooth: "Unlocked at this booth. It lasts until you hand over to the next person or the booth is idle for {s} seconds.",
      qrCap: "This QR is for payment only (it is not the LENSIQ home page).",
      backCompat: "Unlocked. Go back to the compatibility page and the full reading opens by itself on this device.",
      backReport: "Unlocked. Go back to the report page and the full report opens by itself on this device.",
      pickDirect: "You can use it on {n} more reading page(s): open the reading page you want and tap to use the package there.",
      planUnavailable: "{name} is not on sale or has no price yet, so no QR is shown.",
      choose: "Choose a reading", planFull: "Full reading, all topics", planSingle: "One topic in depth", planBundle3: "Three-reading bundle", planCouple: "Couple reading",
        planTourist: "Visitor reading", planYear: "Full reading with the year month by month",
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
      unlockedMsg: "Unlocked on this device until {t}", pickHint: "Open the reading page you want and tap to use your package on it (it opens {n} pages before the time is up)",
        pickOne: "It opens 1 page: the one you came from", noneListed: "Nothing is on sale yet", demoTitle: "Unlock demo",
      demoLocked: "Choose a reading and pay. Sample content appears here.", demoUnlocked: "This is sample content for the unlocked reading, on this device only.",
      slipUsed: "This slip has already unlocked a reading on this device. Attach the slip for this reading, or ask staff.",
      slipDone: "Unlocked from the attached slip. The money has not been checked with the bank.",
      noPath: "No way to unlock is open here yet. Please ask staff."
    },
    zh: {
      title: "使用 PromptPay 付款", offNote: "此页面尚未开放。", back: "返回首页", backReading: "返回解读页面",
      intro: "选择项目，用银行 App 扫描二维码付款，再选择付款凭证图片或请工作人员确认，即可在本设备解锁。",
      introBoth: "选择项目，用银行 App 扫描二维码付款，再选择付款凭证图片或请工作人员确认，即可在本设备解锁。",
      introSlip: "选择项目，用银行 App 扫描二维码付款，再选择付款凭证图片，即可在本设备解锁。",
      introStaff: "选择项目，用银行 App 扫描二维码付款，再请工作人员确认，即可在本设备解锁。",
      introNone: "请选择项目，查看可用内容。",
      durPersonal: "解锁后在本设备上有效 {h} 小时，仅限本设备。",
      durBooth: "在本摊位，权限持续到交给下一位使用者，或闲置 {s} 秒为止，之后会全部清除，包括尚未使用的页面选择。",
      unlockedBooth: "已在本摊位解锁，持续到交给下一位使用者，或闲置 {s} 秒为止。",
      qrCap: "此二维码仅用于付款（不是 LENSIQ 首页）。",
      backCompat: "已解锁。返回合盘页面，完整版会在本设备上自动打开。",
      backReport: "已解锁。返回报告页面，完整版会在本设备上自动打开。",
      pickDirect: "还可用于 {n} 个解读页面：打开想看的页面，点按即可在该页使用套餐。",
      planUnavailable: "{name} 尚未开售或尚未设定价格，因此不显示二维码。",
      choose: "选择项目", planFull: "完整解读，所有主题", planSingle: "单一主题深入解读", planBundle3: "三项解读套餐", planCouple: "双人合盘", planTourist: "游客解读", planYear: "完整解读，含全年逐月",
      planPlus: "Plus，每页深度解读", locked: "未解锁", unlocked: "已解锁", cur: "泰铢",
      priceUnset: "价格尚未设定", idLabel: "店铺 PromptPay", idPlaceholder: "示例（尚未设置）",
      placeholderNote: "本页的数值均为示例。价格和收款账户尚未设置，因此不显示二维码，也不会收费。",
      notReadyPrice: "此项目尚未设定价格，因此不显示二维码。", notReadyId: "店铺 PromptPay 尚未设置，因此不显示二维码。",
      payTitle: "扫码付款", amountLabel: "金额", scanHint: "打开银行 App，选择扫码，确认金额后再付款。",
      honest: "本页不会检查款项是否到账，由工作人员在店铺的银行 App 中查看。",
      localOnly: "付款凭证图片已在本机读取，不会上传到任何地方，图片也不会保存；本机只记下一个简短的标记，用来防止同一张凭证重复使用。",
      slipTitle: "选择付款凭证图片", slipHint: "从本设备选择付款凭证图片（不超过 10 MB）", slipBad: "此文件无法使用，请选择不超过 10 MB 的图片（JPEG、PNG、WebP 或 HEIC）。",
      staffBtn: "工作人员确认", pinLabel: "工作人员密码", pinOk: "确认", pinWrong: "密码不正确。", pinLocked: "尝试次数过多，请稍后再试。",
      pinUnset: "尚未设置工作人员密码。",
      unlockedMsg: "已在本设备解锁，有效期至 {t}", pickHint: "打开想看的解读页面，点按即可在该页使用套餐（有效期内可开 {n} 页）", pickOne: "可开 1 页：您来自的那一页", noneListed: "暂无开售项目", demoTitle: "解锁演示",
      demoLocked: "选择项目并付款后，示例内容会显示在这里。", demoUnlocked: "这是已解锁项目的示例内容，仅在本设备显示。",
      slipUsed: "这张付款凭证已在本设备用于解锁过项目。请选择本项目的凭证图片，或请工作人员协助。",
      slipDone: "已在本机读取付款凭证并解锁。系统尚未向银行核对款项。",
      noPath: "此处尚未开放解锁方式，请联系工作人员。"
    }
  };

  const enabled = U.enabled, slipUnlockOn = U.slipUnlockOn;
  const NAMEKEY = /** @type {Record<string, string>} */ ({ full: "planFull", "single-topic": "planSingle", "bundle-3": "planBundle3", couple: "planCouple",
    tourist: "planTourist", year: "planYear", plus: "planPlus" });
  /** @param {any} lang */
  const L = lang => (lang === "en" || lang === "zh" ? lang : "th");

  /** the localized name of a package: the shared table (lensiq-rates.js), else this file's own text @param {string} plan @param {any} lang @param {any} [w] */
  function planName(plan, lang, w) {
    const l = L(lang); let t = null;
    try { t = /** @type {any} */ (w || root || {}).LQPrices || (typeof module !== "undefined" && module.exports ? require("./lensiq-rates.js") : null); } catch (e) { t = null; }
    const n = t && t.NAMES && t.NAMES[l] && t.NAMES[l][(t.LEGACY && t.LEGACY[plan]) || plan];
    return typeof n === "string" && n ? n : TEXT[l][NAMEKEY[plan]] || plan;
  }
  /** hours an unlock lasts on a personal device (LENSIQ_PAY_UNLOCK_HOURS, 1 to 720, default 24: the same rule as the store) @param {any} w */
  function unlockHours(w) { const n = Number(w && w.LENSIQ_PAY_UNLOCK_HOURS); return !(n > 0) || !Number.isFinite(n) ? 24 : Math.min(720, Math.max(1, n)); }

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

  const makeStore = U.makeStore, isUnlocked = U.isUnlocked, unlock = U.unlock, slipUnlock = U.slipUnlock;

  const pinUsable = (/** @type {any} */ cfg) => typeof cfg === "string" && cfg.length >= 4 && cfg !== PLACEHOLDER_PIN;
  /** @param {any} entered @param {any} configured */
  function staffPinOk(entered, configured) {
    if (!pinUsable(configured) || typeof entered !== "string") return false;
    const a = entered.trim(); let d = a.length ^ configured.length;
    for (let i = 0; i < configured.length; i++) d |= (a.charCodeAt(i) || 0) ^ configured.charCodeAt(i);
    return d === 0;
  }
  const PIN_LOCK_KEY = "lq-pay-pin-lock";
  /** the failure count and the lock-until time may live in a store (sessionStorage: kept over a reload, gone with the tab); a store that is
   *  missing, throws or holds junk leaves the guard on memory. Only numbers are stored (count, lock start, lock end): never the PIN, never what was typed.
   *  @param {{now?: () => number, max?: number, lockMs?: number, store?: any}} [o] */
  function makePinGuard(o) {
    const now = (o && o.now) || Date.now, max = (o && o.max) || 5, lockMs = (o && o.lockMs) || 60000;
    const st = o && o.store && typeof o.store.getItem === "function" && typeof o.store.setItem === "function" ? o.store : null;
    let fails = 0, until = 0, since = 0;
    function load() {
      if (!st) return;
      try {
        const j = JSON.parse(st.getItem(PIN_LOCK_KEY) || "null");
        if (j && typeof j === "object") {
          fails = Number.isInteger(j.f) && j.f > 0 ? Math.min(j.f, max) : 0;
          // a lock time must agree with its start (u <= s + lockMs): a record that does not is junk and is ignored, like a missing one
          const ok = typeof j.u === "number" && Number.isFinite(j.u) && j.u > 0 && typeof j.s === "number" && j.u <= j.s + lockMs;
          if (!ok && j.u) fails = 0;
          until = ok ? j.u : 0; since = ok ? j.s : 0;
        }
      } catch (e) { /* no store / junk: keep the memory values */ }
    }
    function save() {
      if (!st) return;
      try {
        if (!fails && !until) st.removeItem(PIN_LOCK_KEY);
        else st.setItem(PIN_LOCK_KEY, JSON.stringify(until ? { f: fails, u: until, s: since } : { f: fails }));
      } catch (e) { /* memory only */ }
    }
    return {
      /** @param {any} entered @param {any} configured @returns {"ok"|"wrong"|"locked"|"unset"} */
      try(entered, configured) {
        if (!pinUsable(configured)) return "unset";
        load();
        const t = now();
        if (until && t < until) return "locked";
        if (until) { until = 0; fails = 0; save(); }
        if (staffPinOk(entered, configured)) { fails = 0; save(); return "ok"; }
        fails++;
        if (fails >= max) { until = t + lockMs; since = t; save(); return "locked"; }
        save();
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

  return { KEY, USED_KEY, PICK_LIMIT: U.PICK_LIMIT, pick: U.pick, picksLeft: U.picksLeft, isPicked: U.isPicked,
    PLANS, LAUNCH, TEXT, PLACEHOLDER_ID, enabled, slipUnlockOn, priceState, priceLabel, idState, qrPayload, makeStore,
    isUnlocked, unlock, slipUnlock, staffPinOk, makePinGuard, slipFileOk, hashBytes, langOf, pinUsable, planName, unlockHours };
});
