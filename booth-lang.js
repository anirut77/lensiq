/* booth-lang.js — TH / EN / ZH buttons for booth mode (bug B1, PARKED 229 a). Changes the language ONLY: never clearSharedTick / endCustomer,
 * never the unlock, plan or QR. Loaded only by lensiq-pay-unlock.js at a booth with the pay switch on. Tests: booth-lang-1229.test.js. */
(function (root, factory) {
  const m = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = m;
  else { /** @type {any} */ (root).LQBoothLang = m; m.start(root); }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const N = { th: "ไทย", en: "EN", zh: "中文" };
  const TEXT = { th: Object.assign({ label: "ภาษา" }, N), en: Object.assign({ label: "Language" }, N), zh: Object.assign({ label: "语言" }, N) };
  const LANGS = ["th", "en", "zh"];
  const CSS = "position:fixed;left:16px;bottom:16px;z-index:70;gap:6px;padding:6px;border-radius:99px;background:#1b2a4a";
  const BTN = "min-width:56px;min-height:48px;border-radius:99px;border:2px solid #fff;font:700 1rem sans-serif";
  const BOOTH = /[?&](?:kiosk|booth)(?:[=&#]|$)/;
  function atBooth(w) {
    const loc = w.location || {}, ref = String(w.document.referrer || "");
    return w.LENSIQ_SHARED_DEVICE === true || BOOTH.test(String(loc.search || "")) || (!!loc.origin && ref.indexOf(loc.origin + "/") === 0 && BOOTH.test(ref));
  }
  function current(w) {
    const I = w.LQI18N, m = /[?&]lang=(th|en|zh)\b/.exec(String(w.location.search || ""));
    if (I && LANGS.indexOf(I.lang) >= 0) return I.lang;
    if (m) return m[1];
    try { const s = w.localStorage.getItem("lq-lang"); if (LANGS.indexOf(s) >= 0) return s; } catch (e) { /* blocked */ }
    const h = String(w.document.documentElement.lang || "").slice(0, 2); return LANGS.indexOf(h) >= 0 ? h : "th";
  }
  function shown(w) {
    const d = w.document;
    return !!d.getElementById("payRoot") || / fk-kiosk /.test(" " + d.body.className + " ");
  }
  function pick(w, l) {
    if (LANGS.indexOf(l) < 0) return;
    if (w.LQI18N && w.LQI18N.setLang) { w.LQI18N.setLang(l); return; }
    try { w.localStorage.setItem("lq-lang", l); } catch (e) { /* blocked */ }
    const s = String(w.location.search || "");
    if (/[?&]lang=/.test(s)) { try { w.history.replaceState(null, "", w.location.pathname + s.replace(/([?&]lang=)[^&#]*/, "$1" + l)); } catch (e) { /* keep */ } }
    try { w.dispatchEvent(new w.CustomEvent("lq-lang", { detail: { lang: l } })); } catch (e) { /* no event */ }
  }
  function start(w) {
    const d = w && w.document;
    if (!d || w.LENSIQ_PAY_ON !== true || !w.LQPayUnlock || !atBooth(w)) return null;
    if (w.__lqBoothLang) return w.__lqBoothLang;
    if (!d.body) { d.addEventListener("DOMContentLoaded", () => { start(w); }); return null; }
    const box = d.createElement("div"); box.className = "lq-booth-lang"; box.style.cssText = CSS; box.setAttribute("role", "group");
    /** @type {any[]} */ const btns = [];
    for (const l of LANGS) {
      const b = d.createElement("button");
      b.setAttribute("type", "button"); b.setAttribute("data-lang", l); b.setAttribute("lang", l);
      b.style.cssText = BTN; b.addEventListener("click", () => { pick(w, l); refresh(); });
      box.appendChild(b); btns.push(b);
    }
    function refresh() {
      const c = current(w), T = /** @type {any} */ (TEXT)[c] || TEXT.th;
      box.setAttribute("aria-label", T.label); box.hidden = !shown(w); box.style.display = box.hidden ? "none" : "flex";
      for (const b of btns) {
        const l = b.getAttribute("data-lang"), on = l === c;
        b.textContent = T[l]; b.setAttribute("aria-pressed", on ? "true" : "false");
        b.style.background = on ? "#fff" : "#1b2a4a"; b.style.color = on ? "#1b2a4a" : "#fff";
      }
    }
    d.body.appendChild(box); refresh();
    w.addEventListener("lq-lang", refresh);
    try { new w.MutationObserver(refresh).observe(d.body, { attributes: true, attributeFilter: ["class"] }); } catch (e) { /* no observer */ }
    return (w.__lqBoothLang = { box, refresh });
  }
  return { TEXT, shown, pick, start, current };
});
