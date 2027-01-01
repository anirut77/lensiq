/* pay.js — pay/index.html controller (S61, owner entry 200 item 1). Client side only: lensiq-pay.js has the logic, this draws it.
 * LENSIQ_PAY_ON not true -> one short note, nothing else: no plan list, no QR library, no storage write.
 * Flow: choose a reading -> QR (only when the PromptPay ID and the price are both set) -> slip (read on this device, only a hash flag
 * kept) or staff PIN -> that reading is unlocked on this device until it expires. Fixed tests: tests/e2e/pay-s61-1223.e2e.mjs.
 * S61c (owner entry 202): the slip upload unlocks (honour-based, one slip = one unlock on this device), shown with an honest note;
 * LENSIQ_PAY_SLIP_UNLOCK false hides the slip step. Fixed tests: tests/e2e/pay-s61c-1223.e2e.mjs.
 * G3 (2026-12-25, entries 204 / 206): the address says which plan was tapped (?plan=) and which reading to go back to (?from=); at a
 * booth (?booth) the idle reset runs here too and the start is drawn again when the unlock ends with the customer; the placeholder note
 * and the demo box show only while something that is sold here has no price, or the ID is not set. Tests: tests/e2e/golive-g3-1225.e2e.mjs. */
(function () {
  "use strict";
  /** @type {any} */
  const W = window;
  const Pay = W.LQPay, root = document.getElementById("payRoot");
  if (!Pay || !root) return;
  const HTML_LANG = { th: "th", en: "en", zh: "zh-Hans" };
  /** copy-fix 0101 (owner entry 240, H11): a customer sent from the compatibility page or a report is offered only the package that page checks */
  const GATE_FROM = /** @type {Record<string, string[]>} */ ({ compat: ["couple"], report: ["couple", "bundle-3"] });
  /** the 5-try staff PIN lock is kept over a reload (sessionStorage: two numbers, no PIN); no / throwing storage = memory only */
  const guard = Pay.makePinGuard({ store: (() => { try { return W.sessionStorage || undefined; } catch (e) { return undefined; } })() });
  const Q = new URLSearchParams(W.location.search), booth = !!W.LQPayUnlock && W.LQPayUnlock.atBooth(W);
  const from = /^[a-z0-9]{1,20}$/.test(Q.get("from") || "") ? Q.get("from") : "";
  /** what the address asked for; a gate page (compat / report) keeps only a matching package @type {string|null} */
  const want = Pay.PLANS.includes(Q.get("plan")) && (!GATE_FROM[from] || GATE_FROM[from].includes(Q.get("plan"))) ? Q.get("plan") : null;
  const only = GATE_FROM[from] ? (want ? [want] : GATE_FROM[from]) : null;
  /** @type {string|null} */
  let plan = want;
  let staffOpen = false, pinMsg = "";
  let qrLibs = 0; // 0 = not asked, 1 = loading, 2 = ready, -1 = failed

  /** @param {string} tag @param {string} [cls] @param {string} [txt] @returns {any} */
  function el(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  /** @param {string} src @param {() => void} done @param {() => void} [failed] */
  function loadScript(src, done, failed) {
    const s = document.createElement("script");
    s.setAttribute("src", src); s.onload = () => done(); s.onerror = failed || (() => { qrLibs = -1; render(); });
    document.head.appendChild(s);
  }
  function needQr() {
    if (qrLibs !== 0) return;
    qrLibs = 1;
    loadScript("../vendor/qrcode-generator/qrcode.js?v=1", () => loadScript("../lensiq-promptpay.js?v=1", () => { qrLibs = 2; render(); }));
  }
  const fmtTime = (/** @type {number} */ ms, /** @type {string} */ l) => {
    try { return new Date(ms).toLocaleString(l === "zh" ? "zh-CN" : l === "en" ? "en-GB" : "th-TH", { dateStyle: "medium", timeStyle: "short" }); }
    catch (e) { return new Date(ms).toISOString(); }
  };

  /** sold here? the price table knows (year and plus are disabled there); without the table every plan counts @param {string} k */
  const sold = k => { const t = W.LQPrices, p = t && t.PACKAGES[t.LEGACY[k] || k]; return p ? p.enabled === true : true; };
  /** listed on this page: the launch set only (owner entry 214), and the visitor reading only at a booth @param {string} k */
  const listed = k => Pay.LAUNCH.includes(k) && sold(k) && (k !== "tourist" || booth) && Pay.priceState(k, W.LENSIQ_PRICES || {}).set; // no price = not listed (entry 214)
  const shown = (/** @type {string} */ k) => listed(k) && (!only || only.includes(k));
  /** a launch package that was asked for but cannot be sold here (no price, not on sale): said by name, the page keeps the item (H10) */
  const missing = want && Pay.LAUNCH.includes(want) && !listed(want) ? want : null;
  if (plan && !listed(plan)) plan = null; // an old plan=group link (or a plan not on sale here): the choose screen
  /** the way back: this tab was opened by the reading, which is still open next to it, so close it; opened in the same tab = one step
   *  back; otherwise (the booth started again, or a bookmark) the link itself opens the page @param {any} T */
  function backLink(T) {
    const a = el("a", "pay-back", from ? T.backReading : T.back), href = "../" + (from || "index") + ".html" + (booth ? "?booth" : "");
    a.setAttribute("href", href); a.setAttribute("data-pay", "back");
    if (from) a.addEventListener("click", (/** @type {any} */ e) => {
      const same = W.history.length > 1;
      if (same && !document.referrer.split(/[?#]/)[0].endsWith("/" + from + ".html")) return;
      e.preventDefault();
      if (same) { W.history.back(); return; }
      W.close(); setTimeout(() => W.location.assign(href), 400);
    });
    return a;
  }

  function render() {
    const lang = Pay.langOf(W), T = Pay.TEXT[lang];
    document.documentElement.lang = HTML_LANG[lang];
    root.textContent = "";
    if (!Pay.enabled(W)) {
      const h = el("h1", "", T.title), p = el("p", "pay-off", T.offNote), a = el("a", "pay-back", T.back);
      p.setAttribute("data-pay", "off"); a.setAttribute("href", "../index.html"); root.appendChild(h); root.appendChild(p); root.appendChild(a); return;
    }
    const slipOn = Pay.slipUnlockOn(W);
    const store = Pay.makeStore({ storage: W.localStorage, hours: W.LENSIQ_PAY_UNLOCK_HOURS, on: () => true, slip: () => slipOn });
    const prices = W.LENSIQ_PRICES || {}, idS = Pay.idState(W.LENSIQ_PROMPTPAY_ID);
    const sample = idS !== "ok";

    // H1: which ways to unlock are on comes first; the intro, the amount and the QR only speak of those
    const staffOk = Pay.pinUsable(W.LENSIQ_STAFF_PIN), anyWay = slipOn || staffOk;
    root.appendChild(el("h1", "", T.title));
    const intro = el("p", "pay-mut", !anyWay ? T.introNone : slipOn && staffOk ? T.introBoth : slipOn ? T.introSlip : T.introStaff); intro.setAttribute("data-pay", "intro"); root.appendChild(intro);
    if (sample) { const n = el("p", "pay-note", T.placeholderNote); n.setAttribute("data-pay", "placeholder-note"); root.appendChild(n); }

    const box = el("div", "pay-box"); box.setAttribute("data-pay", "id");
    box.appendChild(el("span", "pay-mut", T.idLabel + ": "));
    box.appendChild(el("b", "", idS === "placeholder" ? Pay.PLACEHOLDER_ID : idS === "ok" ? String(W.LENSIQ_PROMPTPAY_ID).replace(/.(?=.{3})/g, "•") : "?"));
    if (idS !== "ok") box.appendChild(el("span", "pay-badge", T.idPlaceholder));
    root.appendChild(box);

    root.appendChild(el("h2", "", T.choose));
    if (missing) { const mu = el("p", "pay-msg", T.planUnavailable.replace("{name}", Pay.planName(missing, lang, W))); mu.setAttribute("data-pay", "plan-unavailable"); root.appendChild(mu); }
    if (!Pay.LAUNCH.some(shown)) { const n0 = el("p", "pay-mut", T.noneListed); n0.setAttribute("data-pay", "none-listed"); root.appendChild(n0); }
    const ul = el("ul", "pay-plans");
    for (const k of Pay.LAUNCH.filter(shown)) {
      const li = el("li"), b = el("button", "pay-plan");
      const un = store.isUnlocked(k);
      b.type = "button"; b.setAttribute("data-pay-plan", k); b.setAttribute("data-unlocked", un ? "1" : "0"); b.setAttribute("aria-pressed", String(plan === k));
      b.appendChild(el("span", "pay-name", Pay.planName(k, lang, W)));
      b.appendChild(el("span", "pay-price", Pay.priceLabel(k, prices, lang)));
      b.appendChild(el("span", "pay-state", un ? T.unlocked : T.locked));
      b.addEventListener("click", () => { plan = k; staffOpen = false; pinMsg = ""; render(); });
      li.appendChild(b); ul.appendChild(li);
    }
    root.appendChild(ul);

    const step = el("div"); step.setAttribute("data-pay", "step");
    if (plan) {
      const ps = Pay.priceState(plan, prices);
      // the scope of the chosen package is its own line (the name stays the same everywhere)
      const sc = W.LQPrices && W.LQPrices.SCOPE && W.LQPrices.SCOPE[lang], sk = W.LQPrices && ((W.LQPrices.LEGACY && W.LQPrices.LEGACY[plan]) || plan);
      if (sc && sc[sk]) { const sl = el("p", "pay-mut", sc[sk]); sl.setAttribute("data-pay", "scope"); step.appendChild(sl); }
      // H2: the real length of the unlock for this device: a booth ends it with the customer, a personal device after the configured hours
      const secs = String(Math.round(W.LQPayUnlock.boothIdleMs(W) / 1000));
      const durText = booth ? T.durBooth.replace("{s}", secs) : T.durPersonal.replace("{h}", String(Pay.unlockHours(W)));
      const dur = () => { const d = el("p", "pay-mut", durText); d.setAttribute("data-pay", "duration"); return d; };
      if (store.isUnlocked(plan)) {
        const until = booth ? T.unlockedBooth.replace("{s}", secs) : T.unlockedMsg.replace("{t}", fmtTime(store.expiresAt(plan), lang));
        const m = el("p", "pay-good", until); m.setAttribute("data-pay", "unlocked"); step.appendChild(m);
        step.appendChild(dur());
        // H11: from the compatibility page or a report the package is checked there directly: say where to go back, assign nothing
        const lim = Pay.PICK_LIMIT && Pay.PICK_LIMIT[plan];
        if (GATE_FROM[from]) { const rn = el("p", "pay-mut", from === "compat" ? T.backCompat : T.backReport); rn.setAttribute("data-pay", "return-note"); step.appendChild(rn); }
        else if (lim) {
          // owner entry 214: single-topic opens the one reading it was bought on; bundle-3 / tourist open up to three, chosen on the reading pages
          if (plan === "single-topic" && from) store.pick(plan, from);
          const one = plan === "single-topic" && !!from && store.picksOf(plan).includes(from), left = store.picksLeft(plan); // said only when it is really assigned
          const h = el("p", "pay-mut", one ? T.pickOne : plan === "single-topic" ? T.pickDirect.replace("{n}", String(left)) : T.pickHint.replace("{n}", String(left)));
          h.setAttribute("data-pay", "pick-hint"); step.appendChild(h);
        }
        if (store.methodOf(plan) === "slip") { const n = el("p", "pay-mut", T.slipDone); n.setAttribute("data-pay", "slip-done"); step.appendChild(n); }
      } else if (!ps.set || idS !== "ok") {
        const m = el("p", "pay-msg", !ps.set ? T.notReadyPrice : T.notReadyId); m.setAttribute("data-pay", "not-ready"); step.appendChild(m);
      } else if (!anyWay) {
        const n = el("p", "pay-msg", T.noPath); n.setAttribute("data-pay", "no-path"); step.appendChild(n);
      } else {
        step.appendChild(el("h2", "", T.payTitle));
        step.appendChild(dur());
        const a = el("p", "pay-amount", T.amountLabel + " " + Pay.priceLabel(plan, prices, lang)); a.setAttribute("data-pay", "amount"); step.appendChild(a);
        needQr();
        if (qrLibs === 2) {
          const payload = Pay.qrPayload(W.LENSIQ_PROMPTPAY_ID, /** @type {number} */ (ps.amount));
          if (payload) {
            const wrap = el("div", "pay-qrwrap"), c = document.createElement("canvas");
            c.id = "payQr"; c.setAttribute("data-payload", payload); c.setAttribute("role", "img"); c.setAttribute("aria-label", T.payTitle);
            W.LQPromptPay.draw(c, payload, { scale: 6, margin: 2 });
            wrap.appendChild(c); step.appendChild(wrap);
            const cap = el("p", "pay-mut", T.qrCap); cap.setAttribute("data-pay", "qr-cap"); step.appendChild(cap);
          }
        }
        step.appendChild(el("p", "pay-mut", T.scanHint));
        step.appendChild(el("p", "pay-mut", T.honest));
        if (slipOn) {
          step.appendChild(el("h2", "", T.slipTitle));
          const lab = el("label", "", T.slipHint); lab.setAttribute("for", "paySlip"); step.appendChild(lab);
          const f = document.createElement("input"); f.type = "file"; f.id = "paySlip"; f.accept = "image/*";
          const slipMsg = el("p", "pay-msg"); slipMsg.hidden = true; slipMsg.setAttribute("data-pay", "slip-msg");
          const say = (/** @type {string} */ t) => { slipMsg.textContent = t; slipMsg.hidden = false; };
          f.addEventListener("change", async () => {
            const file = f.files && f.files[0];
            if (!file || !Pay.slipFileOk(file)) { say(T.slipBad); return; }
            try {
              const h = await Pay.hashBytes(await file.arrayBuffer()); f.value = "";
              const r = store.slipUnlock(/** @type {string} */ (plan), h);
              if (r === "ok") render(); else say(r === "used" ? T.slipUsed : T.slipBad);
            } catch (e) { say(T.slipBad); }
          });
          step.appendChild(f); step.appendChild(slipMsg);
          step.appendChild(el("p", "pay-mut", T.localOnly));
        }
        if (staffOk) {
          const sb = el("button", "pay-btn", T.staffBtn); sb.type = "button"; sb.setAttribute("data-pay", "staff-open");
          sb.addEventListener("click", () => { staffOpen = true; render(); const i = document.getElementById("payPin"); if (i) i.focus(); });
          step.appendChild(sb);
          if (staffOpen) {
            const pl = el("label", "", T.pinLabel); pl.setAttribute("for", "payPin"); step.appendChild(pl);
            const pi = document.createElement("input"); pi.type = "password"; pi.id = "payPin"; pi.autocomplete = "off"; pi.inputMode = "numeric"; pi.maxLength = 32;
            step.appendChild(pi);
            const ok = el("button", "pay-btn", T.pinOk); ok.type = "button"; ok.setAttribute("data-pay", "staff-ok");
            const msg = el("p", "pay-msg", pinMsg); msg.setAttribute("data-pay", "pin-msg"); msg.hidden = !pinMsg;
            ok.addEventListener("click", () => {
              const r = guard.try(pi.value, W.LENSIQ_STAFF_PIN);
              if (r === "ok") { store.unlock(/** @type {string} */ (plan), "staff"); pinMsg = ""; staffOpen = false; render(); return; }
              pinMsg = r === "locked" ? T.pinLocked : r === "unset" ? T.pinUnset : T.pinWrong; pi.value = ""; msg.textContent = pinMsg; msg.hidden = false;
            });
            step.appendChild(ok); step.appendChild(msg);
          }
        }
      }
    }
    root.appendChild(step);
    root.appendChild(backLink(T));

    // demo hook: what a reading page would do with LQPay.isUnlocked(id); never shown to a customer
    if (!sample) return;
    const demo = el("div", "pay-box"); demo.setAttribute("data-pay", "demo");
    demo.appendChild(el("b", "", T.demoTitle));
    const open = !!plan && store.isUnlocked(plan);
    const dp = el("p", open ? "pay-good" : "pay-mut", open ? T.demoUnlocked : T.demoLocked); dp.setAttribute("data-pay", open ? "demo-unlocked" : "demo-locked");
    demo.appendChild(dp); root.appendChild(demo);
  }

  W.addEventListener("lq-lang", render);
  if (booth && Pay.enabled(W)) {
    // the next customer starts without a chosen plan: the address keeps ?booth and the way back only
    try { W.history.replaceState(null, "", W.location.pathname + W.location.search.replace(/([?&])plan=[^&]*(&|$)/, (_, a, z) => (z ? a : ""))); } catch (e) { /* keep it */ }
    W.addEventListener("lq-pay-cleared", () => { plan = null; staffOpen = false; pinMsg = ""; render(); });
    // a plan chosen on the reading page counts as use: a customer who walks away now is followed by the reset too
    loadScript("../lensiq-booth-idle.js?v=1", () => { if (plan && W.__lqBoothIdle) W.__lqBoothIdle.touch(); }, () => {});
  }
  // switch ON: the QR + PromptPay libraries are needed to validate the ID, so load them first (OFF loads nothing)
  if (Pay.enabled(W)) needQr(); else render();
})();
