/* pay-booth.js — LQPayBooth: the booth operator panel on pay/index.html (owner entry 211 backlog, slot B1). SWITCHED OFF:
 * window.LENSIQ_BOOTH_PANEL === true, AND the pay switch LENSIQ_PAY_ON, AND a booth address (?booth / ?kiosk here or on the reading page
 * that opened this one, or LENSIQ_SHARED_DEVICE). A customer's own phone never shows it.
 * A VIEW ONLY: it reads what pay.js has drawn and shows one large status, the reading + amount and the next action. Its buttons only
 * scroll to, or press, what is already on the page. It never touches prices, the PIN value or the unlock store, and sends nothing.
 * The status never says that money arrived: only staff can see that, in the shop's bank app. In EN / ZH a Thai line is added for the staff.
 * Fixed tests: tests/unit/booth-b1-1225.test.js, tests/e2e/booth-b1-1225.e2e.mjs. Browser: window.LQPayBooth · Node: module.exports.
 *   active(win)   show the panel here?      stateOf(shown) -> "choose" | "stop" | "pay" | "pin" | "check" | "done" */
(function (root, factory) {
  const m = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = m;
  else { /** @type {any} */ (root).LQPayBooth = m; m.start(root); }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const BOOTH = /[?&](?:kiosk|booth)(?:[=&#]|$)/;
  const STEPS = ["choose", "pay", "pin", "done"];
  const TEXT = {
    th: {
      label: "แผงพนักงานหน้าตู้", next: "ทำต่อ",
      s_choose: "รอเลือกรายการ", s_stop: "รายการนี้ยังขายไม่ได้", s_pay: "รอลูกค้าจ่าย", s_pin: "ใส่รหัสพนักงาน", s_check: "ปลดล็อกจากสลิป ต้องตรวจเงิน", s_done: "ปลดล็อกแล้ว",
      n_choose: "ให้ลูกค้าแตะรายการที่ต้องการ", n_stop: "เลือกรายการอื่น หรือแจ้งผู้ดูแลร้าน",
      n_pay: "ลูกค้าจ่ายแล้ว ให้ดูยอดเข้าในแอปธนาคารของร้านก่อน แล้วแตะพนักงานยืนยัน",
      n_pin: "ใส่รหัสเมื่อเห็นยอดเข้าในแอปธนาคารแล้วเท่านั้น",
      n_check: "เปิดแอปธนาคารของร้าน ดูว่ายอดและเวลาตรงกัน ระบบยังไม่ได้ตรวจให้", n_done: "ให้ลูกค้ากลับไปหน้าคำทำนายเพื่ออ่านต่อ",
      b_qr: "ไปที่ QR", b_staff: "พนักงานยืนยัน", b_list: "ไปที่รายการ", h_cap: "สแกนเพื่อเปิดหน้าแรกของ LENSIQ ที่บ้าน", h_keep: "สิทธิ์ที่ซื้อยังอยู่ที่เครื่องของตู้นี้ ไม่ติดไปกับ QR นี้",
      t_choose: "เลือก", t_pay: "จ่าย", t_pin: "ยืนยัน", t_done: "อ่าน"
    },
    en: {
      label: "Booth staff panel", next: "Next",
      s_choose: "Choose a reading", s_stop: "Not on sale yet", s_pay: "Waiting for payment", s_pin: "Enter the staff PIN", s_check: "Unlocked by slip: check the money", s_done: "Unlocked",
      n_choose: "Tap the reading you would like.", n_stop: "Choose another reading, or ask the staff.",
      n_pay: "Scan the QR and pay. Staff then look in the shop's bank app and confirm.",
      n_pin: "Staff: enter the PIN only after you see the amount in the bank app.",
      n_check: "Staff: open the shop's bank app and compare the amount and time. Nothing has been checked yet.",
      n_done: "Go back to the reading page to read on.",
      b_qr: "Show the QR", b_staff: "Staff confirm", b_list: "Show the list",
      h_cap: "Scan to open the LENSIQ home page at home", h_keep: "Paid access stays on this booth device. This QR does not carry it.",
      t_choose: "Choose", t_pay: "Pay", t_pin: "Confirm", t_done: "Read"
    },
    zh: {
      label: "摊位工作人员面板", next: "下一步",
      s_choose: "请选择项目", s_stop: "此项目尚未开售", s_pay: "等待付款", s_pin: "请输入工作人员密码", s_check: "凭证已解锁，请核对款项", s_done: "已解锁",
      n_choose: "请点选想看的项目。", n_stop: "请选择其他项目，或询问工作人员。",
      n_pay: "请扫码付款，再由工作人员在店铺的银行 App 中查看并确认。",
      n_pin: "工作人员：在银行 App 中看到款项后才输入密码。",
      n_check: "工作人员：请打开店铺的银行 App，核对金额和时间。系统尚未核对。",
      n_done: "请返回解读页面继续阅读。",
      b_qr: "查看二维码", b_staff: "工作人员确认", b_list: "查看项目", h_cap: "扫码，在家打开 LENSIQ 首页", h_keep: "已购买的权限仅保留在本摊位设备上，此二维码不会带走。",
      t_choose: "选择", t_pay: "付款", t_pin: "确认", t_done: "阅读"
    }
  };

  /** ?booth / ?kiosk on this page or on the same-site page that opened it, or a shared device @param {any} w */
  function atBooth(w) {
    if (w.LENSIQ_SHARED_DEVICE === true) return true;
    const loc = w.location || {}, ref = String((w.document && w.document.referrer) || "");
    if (BOOTH.test(String(loc.search || ""))) return true;
    return !!loc.origin && ref.indexOf(loc.origin + "/") === 0 && BOOTH.test(ref);
  }
  /** @param {any} w */
  const active = w => !!w && w.LENSIQ_BOOTH_PANEL === true && w.LENSIQ_PAY_ON === true && atBooth(w);

  /** the "see more at home" address from the owner value the deploy step injected (key homeUrl): a plain https base, no user / ? / #; the QR text
   *  is that base + "/?lang=" only (never the booth address of this page); null = nothing is shown @param {any} w @param {string} lang @returns {string|null} */
  function homeUrl(w, lang) {
    const v = w && w.LENSIQ_OWNER_VALUES, s = v && typeof v === "object" ? v.homeUrl : null;
    if (typeof s !== "string" || !s.trim() || /[?#\s]/.test(s.trim())) return null;
    let u; try { u = new URL(s.trim()); } catch (e) { return null; }
    if (u.protocol !== "https:" || u.username || u.password || !u.hostname || u.search || u.hash) return null;
    return u.origin + u.pathname.replace(/\/+$/, "") + "/?lang=" + (lang === "en" || lang === "zh" ? lang : "th");
  }

  /** @param {{plan?: string|null, notReady?: boolean, noPath?: boolean, staff?: boolean, pin?: boolean, unlocked?: boolean, slip?: boolean}} s */
  function stateOf(s) {
    if (!s.plan) return "choose";
    if (s.unlocked) return s.slip ? "check" : "done";
    if (s.notReady || s.noPath) return "stop";
    return s.pin ? "pin" : "pay";
  }

  /** draw the panel above #payRoot and keep it in step with what pay.js draws @param {any} w */
  function start(w) {
    const d = w.document, page = d && d.getElementById("payRoot");
    if (!page || !active(w)) return;
    const css = d.createElement("link");
    css.setAttribute("rel", "stylesheet"); css.setAttribute("href", "../pay-booth.css?v=1"); d.head.appendChild(css);
    d.documentElement.classList.add("pay-booth-on");
    const box = d.createElement("section"); box.id = "payBooth"; box.className = "pb";
    page.parentNode.insertBefore(box, page);
    const $ = (/** @type {string} */ s) => page.querySelector(s);
    /** @param {string} tag @param {string} cls @param {string} txt @param {string} [key] */
    const el = (tag, cls, txt, key) => { const e = d.createElement(tag); e.className = cls; e.textContent = txt; if (key) e.setAttribute("data-pb", key); return e; };
    /** @param {string} sel @param {string} [block] */
    const show = (sel, block) => { const e = $(sel); if (e) e.scrollIntoView({ block: block || "center" }); };
    let last = "", libs = w.qrcode && w.LQPromptPay ? 2 : 0; // libs: the in-repo QR generator (0 not asked, 1 loading, 2 ready, -1 failed)
    /** load the in-repo QR files, same folder as the pay page's own (nothing is fetched from elsewhere) */
    function needLibs() {
      if (libs !== 0) return;
      libs = 1;
      /** @param {string} src @param {() => void} ok */
      const add = (src, ok) => { const s = d.createElement("script"); s.setAttribute("src", src); s.onload = ok; s.onerror = () => { libs = -1; last = ""; draw(); }; d.head.appendChild(s); };
      add("../vendor/qrcode-generator/qrcode.js?v=1", () => add("../lensiq-promptpay.js?v=1", () => { libs = 2; last = ""; draw(); }));
    }

    function draw() {
      const plan = $('[data-pay-plan][aria-pressed="true"]'), amount = $('[data-pay="amount"]');
      const name = plan ? (plan.querySelector(".pay-name") || plan).textContent : "";
      const st = stateOf({ plan: plan && plan.getAttribute("data-pay-plan"), notReady: !!$('[data-pay="not-ready"]'), noPath: !!$('[data-pay="no-path"]') && !$('[data-pay="staff-open"]'),
        staff: !!$('[data-pay="staff-open"]'), pin: !!$("#payPin"), unlocked: !!$('[data-pay="unlocked"]'), slip: !!$('[data-pay="slip-done"]') });
      const h = String(d.documentElement.lang || ""), lang = /^zh/.test(h) ? "zh" : /^en/.test(h) ? "en" : "th";
      const T = /** @type {any} */ (TEXT[lang]), qr = !!$("#payQr"), staff = !!$('[data-pay="staff-open"]');
      const home = st === "done" ? homeUrl(w, lang) : null;
      if (home) needLibs();
      const sig = [st, lang, name, amount && amount.textContent, qr, staff, home, libs].join("|");
      if (sig === last) return; // nothing to say again (the status is read aloud when it changes)
      last = sig;
      box.textContent = ""; box.setAttribute("data-state", st); box.setAttribute("aria-label", T.label);

      const ol = el("ol", "pb-steps", ""), at = STEPS.indexOf(st === "check" ? "pin" : st === "stop" ? "choose" : st);
      STEPS.forEach((k, i) => { const li = el("li", i < at ? "pb-past" : i === at ? "pb-now" : "", T["t_" + k]); if (i === at) li.setAttribute("aria-current", "step"); ol.appendChild(li); });
      box.appendChild(ol);
      const live = el("div", "pb-live", ""); live.setAttribute("role", "status");
      live.appendChild(el("p", "pb-status", T["s_" + st], "status"));
      if (plan) live.appendChild(el("p", "pb-what", name + (amount ? " · " + amount.textContent : ""), "what"));
      const next = el("p", "pb-next", T["n_" + st], "next"); live.appendChild(next);
      if (lang !== "th") { const t = el("p", "pb-th", TEXT.th[/** @type {"n_pay"} */ ("n_" + st)]); t.lang = "th"; live.appendChild(t); }
      box.appendChild(live);

      const row = el("div", "pb-row", "");
      /** @param {string} key @param {string} cls @param {() => void} go */
      const btn = (key, cls, go) => { const b = el("button", cls, T["b_" + key], key); b.setAttribute("type", "button"); b.addEventListener("click", go); row.appendChild(b); };
      if (st === "pay" && qr) btn("qr", "pb-btn", () => show("#payQr"));
      if (st === "pay" && staff) btn("staff", "pb-btn pb-main", () => { const b = $('[data-pay="staff-open"]'); if (b) b.click(); show("#payPin"); });
      if (st !== "pay" && st !== "pin") btn("list", "pb-btn", () => show(".pay-plans", "start"));
      if (row.children.length) box.appendChild(row);
      if (home && libs === 2) { // the take-home QR: only with a valid value and a drawn code (else nothing, no gap)
        const c = d.createElement("canvas"), fig = el("div", "pb-home", "");
        try { w.LQPromptPay.draw(c, home, { scale: 4, margin: 2 }); } catch (e) { fig.className = ""; }
        if (fig.className) {
          c.className = "pb-homeqr"; c.setAttribute("data-pb", "home-qr"); c.setAttribute("data-url", home); c.setAttribute("role", "img"); c.setAttribute("aria-label", T.h_cap);
          fig.appendChild(c); fig.appendChild(el("p", "pb-homecap", T.h_cap, "home-cap")); fig.appendChild(el("p", "pb-homecap", T.h_keep, "home-keep")); box.appendChild(fig);
        }
      }
      // the phone panel is sticky: whatever is scrolled to stops below it
      d.documentElement.style.setProperty("--pb-h", box.offsetHeight + "px");
    }
    new w.MutationObserver(draw).observe(page, { childList: true, subtree: true });
    const size = () => d.documentElement.style.setProperty("--pb-h", box.offsetHeight + "px");
    css.onload = size; w.addEventListener("resize", size);
    draw();
  }
  return { TEXT, active, stateOf, homeUrl, start };
});
