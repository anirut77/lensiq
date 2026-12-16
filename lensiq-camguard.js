/* lensiq-camguard.js — camera guard for in-app browsers and camera failures (owner inbox entry 161, 2026-12-16: a tester opened a
 * shared link and got "no permission to open the camera"; the usual cause is LINE / Facebook / Messenger / Instagram / TikTok's
 * built-in browser, or a refusal that the browser remembers).
 *
 * Loading (speed budget): never loaded by a page directly. lensiq-camera.js (every LQCam page) and lensiq-camhelp.js (checkout,
 * petread) load it on demand: at page load when the user agent is an in-app browser, and after a camera start fails with
 * "no camera" (NotFound) or "camera in use" (NotReadable). A refusal (NotAllowed) is covered by lensiq-camhelp.js, which puts the
 * "how to allow the camera" steps (iPhone, Android Chrome, computer) into the page's own refusal notice.
 *
 * What it shows: one small box in the page flow (never over the page, never hiding the page's own controls, so the
 * "upload a photo instead" path stays where it is):
 *   - in-app browser: "the camera does not work inside this app — tap ⋯ and choose Open in Safari/Chrome" + a copy-link button;
 *     in LINE also a button that reloads the page with openExternalBrowser=1 (LINE then opens it in the phone's browser)
 *   - no camera / camera in use: the next step in one line; it goes away when a camera starts.
 * TH / EN / ZH from TEXT (the box follows the page language). No request, no storage, nothing sent.
 * Pure helpers (inApp, platformOf, errorKind, withExternal, model, TEXT) are exported for node tests
 * (tests/unit/camguard-s40-1216.test.js). */
(function (root) {
  "use strict";
  if (root.LQCamGuard) return;

  // order matters: Messenger and Instagram user agents can also carry Facebook tokens
  const APPS = [
    ["messenger", /FBAN\/Messenger|MessengerForiOS|MessengerLite|Orca-Android|\bMessenger\b/i],
    ["instagram", /\bInstagram\b/i],
    ["line", /\bLine\/\d/i],
    ["tiktok", /TikTok|musical_ly|BytedanceWebview/i],
    ["facebook", /FBAN\/|FBAV\/|FB_IAB|FB4A|FBIOS/i]
  ];
  /** in-app browser name from a user agent, or null @param {any} ua @returns {string|null} */
  function inApp(ua) {
    if (typeof ua !== "string" || !ua) return null;
    for (const [name, rx] of APPS) if (rx.test(ua)) return name;
    return null;
  }
  /** @param {any} ua @returns {"ios"|"android"|"other"} */
  function platformOf(ua) {
    const s = typeof ua === "string" ? ua : "";
    return /iPhone|iPad|iPod/.test(s) ? "ios" : /Android/.test(s) ? "android" : "other";
  }
  /** camera start error -> next-step kind ("denied" | "notfound" | "busy" | "") @param {any} err */
  function errorKind(err) {
    const n = typeof err === "string" ? err : (err && err.name) || "";
    if (/^(NotAllowedError|PermissionDeniedError|SecurityError)$/.test(n)) return "denied";
    if (/^(NotFoundError|DevicesNotFoundError)$/.test(n)) return "notfound";
    if (/^(NotReadableError|TrackStartError|AbortError)$/.test(n)) return "busy";
    return "";
  }
  /** the same address with openExternalBrowser=1 (LINE opens such a link in the phone's browser); query and #hash kept
   * @param {string} href */
  function withExternal(href) {
    const s = String(href || "");
    const h = s.indexOf("#"), hash = h >= 0 ? s.slice(h) : "", base = h >= 0 ? s.slice(0, h) : s;
    const q = base.indexOf("?"), path = q >= 0 ? base.slice(0, q) : base, query = q >= 0 ? base.slice(q + 1) : "";
    const parts = query.split("&").filter(Boolean);
    const i = parts.findIndex(p => /^openExternalBrowser(=|$)/.test(p));
    if (i >= 0 && parts[i] === "openExternalBrowser=1") return s;
    if (i >= 0) parts[i] = "openExternalBrowser=1"; else parts.push("openExternalBrowser=1");
    return path + "?" + parts.join("&") + hash;
  }

  // Wording note: no text here names the camera together with a permission word (allow / อนุญาต / 允许 ...): lensiq-camhelp.js
  // and the iPhone e2e look for the page's own refusal notice by those words and must never take this box for it.
  const TEXT = {
    th: {
      inapp: "เปิดในแอปนี้ใช้กล้องไม่ได้ — กด ⋯ แล้วเลือก 'เปิดใน Safari/Chrome'",
      inappMore: "บางแอปเขียนว่า 'เปิดในเบราว์เซอร์' หรือกดคัดลอกลิงก์ แล้ววางใน Safari หรือ Chrome",
      copy: "คัดลอกลิงก์",
      copied: "คัดลอกลิงก์แล้ว — วางใน Safari หรือ Chrome ได้เลย",
      copyManual: "กดค้างที่ลิงก์ด้านล่างเพื่อคัดลอก",
      line: "เปิดในเบราว์เซอร์ของเครื่อง",
      close: "ปิด",
      notfound: "ไม่พบกล้องในเครื่องนี้ — ใช้มือถือหรือคอมพิวเตอร์ที่มีกล้อง หรือต่อกล้องแล้วโหลดหน้านี้ใหม่",
      busy: "มีแอปอื่นใช้กล้องอยู่ — ปิดแอปหรือแท็บอื่นที่ใช้กล้อง (เช่น วิดีโอคอล) แล้วกดเปิดกล้องอีกครั้ง"
    },
    en: {
      inapp: "The camera doesn't work inside this app — tap ⋯ and choose 'Open in Safari/Chrome'",
      inappMore: "Some apps call it 'Open in browser'. Or copy the link and paste it into Safari or Chrome.",
      copy: "Copy link",
      copied: "Link copied — paste it into Safari or Chrome",
      copyManual: "Press and hold the link below to copy it",
      line: "Open in your phone's browser",
      close: "Close",
      notfound: "No camera found on this device. Use a phone or computer with a camera, or plug one in and reload this page.",
      busy: "Another app is using the camera. Close other apps or tabs that use it (a video call, for example), then start the camera again."
    },
    zh: {
      inapp: "在此应用内无法使用相机——请点按 ⋯，然后选择“在 Safari/Chrome 中打开”",
      inappMore: "有些应用写作“在浏览器中打开”。也可以复制链接，粘贴到 Safari 或 Chrome 中打开。",
      copy: "复制链接",
      copied: "链接已复制——请粘贴到 Safari 或 Chrome 中打开",
      copyManual: "长按下方链接即可复制",
      line: "用手机浏览器打开",
      close: "关闭",
      notfound: "这台设备上没有找到相机。请换用带相机的手机或电脑，或接上摄像头后重新加载此页面。",
      busy: "相机正被其他应用占用。请关闭正在使用相机的其他应用或标签页（例如视频通话），然后重新打开相机。"
    }
  };
  const langOf = l => /^zh/i.test(l || "") ? "zh" : /^en/i.test(l || "") ? "en" : "th";
  /** what the box shows; null = no box @param {string} kind @param {string} lang @param {string} ua */
  function model(kind, lang, ua) {
    const T = TEXT[langOf(lang)];
    if (kind === "inapp") {
      const buttons = [{ act: "copy", label: T.copy }];
      if (inApp(ua) === "line") buttons.push({ act: "line", label: T.line });
      return { kind, title: T.inapp, lines: [T.inappMore], buttons, close: T.close };
    }
    if (kind === "notfound" || kind === "busy") return { kind, title: T[kind], lines: [], buttons: [], close: T.close };
    return null;
  }

  const api = { inApp, platformOf, errorKind, withExternal, model, TEXT };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof document === "undefined" || typeof window === "undefined") return;

  // ---------- page ----------
  const ua = (typeof navigator !== "undefined" && navigator.userAgent) || "";
  const lang = () => langOf((root.LQI18N && root.LQI18N.lang) || document.documentElement.lang || "th");
  /** @type {Record<string, HTMLElement|null>} */
  const boxes = { inapp: null, err: null };
  let errKind = "", errTimer = 0, closedInApp = false, copiedState = "", obs = null;

  function button(label, onClick) {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = label;
    Object.assign(b.style, { minHeight: "44px", padding: "8px 14px", marginRight: "8px", marginTop: "8px", borderRadius: "10px",
      border: "1px solid #b58a00", background: "#fff", color: "#3b2f00", font: "inherit", fontWeight: "600", cursor: "pointer" });
    b.addEventListener("click", onClick);
    return b;
  }
  function build(kind) {
    const m = model(kind, lang(), ua);
    if (!m) return null;
    const d = document.createElement("div");
    d.className = "lq-camguard"; d.dataset.kind = kind; d.dataset.lang = lang();
    d.setAttribute("role", kind === "inapp" ? "note" : "status");
    d.setAttribute("translate", "no"); d.setAttribute("data-i18n-skip", "");
    Object.assign(d.style, { display: "block", boxSizing: "border-box", maxWidth: "720px", margin: "10px auto", padding: "12px 44px 12px 14px",
      borderRadius: "12px", border: "1px solid #e0b400", background: "#fff8dc", color: "#3b2f00", fontSize: "15px", lineHeight: "1.5",
      textAlign: "left", overflowWrap: "anywhere" });
    const t = document.createElement("strong");
    t.textContent = m.title; t.style.display = "block";
    d.appendChild(t);
    for (const line of m.lines) { const p = document.createElement("p"); p.textContent = line; p.style.margin = "4px 0 0"; d.appendChild(p); }
    if (m.buttons.length) {
      const row = document.createElement("div");
      for (const b of m.buttons) row.appendChild(button(b.label, () => act(b.act)));
      d.appendChild(row);
    }
    if (kind === "inapp" && copiedState) d.appendChild(copyNote());
    // close: the box only; the camera page itself stays as it is
    const x = document.createElement("button");
    x.type = "button"; x.textContent = "×"; x.setAttribute("aria-label", m.close); x.title = m.close;
    Object.assign(x.style, { float: "right", marginRight: "-36px", marginTop: "-6px", width: "44px", height: "44px", border: "0",
      background: "transparent", color: "#3b2f00", fontSize: "24px", lineHeight: "1", cursor: "pointer" });
    x.addEventListener("click", () => { if (kind === "inapp") { closedInApp = true; drop("inapp"); } else { errKind = ""; drop("err"); } });
    d.insertBefore(x, d.firstChild);
    return d;
  }
  function copyNote() {
    const T = TEXT[lang()], wrap = document.createElement("div");
    wrap.className = "lq-camguard-copy";
    const p = document.createElement("p");
    p.style.margin = "8px 0 0"; p.setAttribute("aria-live", "polite");
    p.textContent = copiedState === "ok" ? T.copied : T.copyManual;
    wrap.appendChild(p);
    if (copiedState !== "ok") {
      // the address as plain selectable text (not a form field: nothing to type into)
      const u = document.createElement("code");
      u.textContent = location.href;
      Object.assign(u.style, { display: "block", marginTop: "4px", padding: "8px", borderRadius: "8px", background: "#fff", color: "#3b2f00",
        fontSize: "14px", userSelect: "all", webkitUserSelect: "all", wordBreak: "break-all" });
      wrap.appendChild(u);
    }
    return wrap;
  }
  function act(what) {
    if (what === "line") { location.href = withExternal(location.href); return; }
    if (what !== "copy") return;
    const done = ok => { copiedState = ok ? "ok" : "manual"; render("inapp"); };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(location.href).then(() => done(true), () => done(false));
      else done(false);
    } catch { done(false); }
  }
  /** where the box goes: in-app -> top of the main content; error -> just before the camera picture's box */
  function anchor(kind) {
    const main = document.querySelector("main") || document.body;
    if (kind === "err") {
      const v = document.querySelector("video");
      const host = v && v.parentElement;
      if (host && host !== document.body && host !== main && host.parentElement) return { el: host, how: "before" };
    }
    if (main === document.body) {
      const nav = document.getElementById("siteNav");
      if (nav && nav.parentElement === document.body) return { el: nav, how: "after" };
    }
    return { el: main, how: "prepend" };
  }
  function put(d, kind) {
    const a = anchor(kind === "inapp" ? "inapp" : "err");
    if (a.how === "before") a.el.before(d); else if (a.how === "after") a.el.after(d); else a.el.prepend(d);
    // the camera's box may itself be hidden after a failure: then the top of the main content
    const r = d.getBoundingClientRect();
    if (!r.width && !r.height) { const main = document.querySelector("main") || document.body; main.prepend(d); }
  }
  function drop(slot) { const b = boxes[slot]; if (b) b.remove(); boxes[slot] = null; }
  function render(slot) {
    const kind = slot === "inapp" ? (closedInApp ? "" : "inapp") : errKind;
    const old = boxes[slot];
    const d = kind ? build(kind) : null;
    if (!d) { drop(slot); return; }
    if (old && old.isConnected) old.replaceWith(d); else put(d, kind);
    boxes[slot] = d;
    // copy did not work: select the address so the phone's own copy menu is one tap away
    const u = slot === "inapp" && copiedState === "manual" ? d.querySelector(".lq-camguard-copy code") : null;
    if (u) {
      try {
        const sel = getSelection(), r = document.createRange();
        r.selectNodeContents(u); if (sel) { sel.removeAllRanges(); sel.addRange(r); }
      } catch { /* no selection API: the text can still be pressed and held */ }
    }
    watch();
  }
  function watch() {
    if (obs || typeof MutationObserver === "undefined") return;
    // the page language changes: redraw in the new language
    obs = new MutationObserver(() => {
      const l = lang();
      for (const slot of ["inapp", "err"]) { const b = boxes[slot]; if (b && b.dataset.lang !== l) render(slot); }
    });
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  }
  const ready = fn => document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", fn, { once: true }) : fn();

  function showInApp() { if (inApp(ua)) ready(() => render("inapp")); }
  /** @param {string} kind "notfound" | "busy" (other kinds: no box) */
  function showError(kind) {
    if (root.LQDemo && root.LQDemo.on) return;
    if (kind !== "notfound" && kind !== "busy") return;
    clearTimeout(errTimer);
    // a short wait: the camera code tries lower resolutions / another device first, and a start that then works clears this
    // and a page with a camera still live (multi-camera pages: one device unplugged) gets no "no camera" box
    errTimer = setTimeout(() => { if (!anyLive()) { errKind = kind; ready(() => render("err")); } }, 1200);
  }
  function anyLive() {
    for (const v of document.querySelectorAll("video")) {
      const s = /** @type {any} */ (v).srcObject;
      if (s && typeof s.getVideoTracks === "function" && s.getVideoTracks().some(t => t.readyState === "live")) return true;
    }
    return false;
  }
  function clearError() { clearTimeout(errTimer); errTimer = 0; errKind = ""; drop("err"); }

  root.LQCamGuard = Object.assign({}, api, { showInApp, showError, clearError });
  showInApp();
  const pending = root.__lqCamGuardErr;
  if (pending) showError(pending);
})(typeof window !== "undefined" ? window : globalThis);
