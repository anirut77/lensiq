/* lensiq-beta.js — tester link (owner inbox entry 158, approved 2026-12-16): the "ช่วงทดสอบ ใช้ฟรี" badge and the anonymous
 * feedback box at the end of each reading. Loaded by lensiq-config.js ONLY when this browser opened the site with ?beta=1
 * (window.LENSIQ_BETA === true) and only on the fortune reading pages; a normal visitor never fetches this file.
 * What is sent, and only after the person taps send: page id, reading section id, rating (up / down), the optional comment
 * (at most 300 characters, phone and e-mail shapes removed here and again on the server), page language, app version, time.
 * Nothing else: no reading input, no name, no date, no photo, no device or browser details, no cookie (credentials omitted),
 * no referrer. Sent to <LENSIQ_API_BASE>/v1/beta/feedback when the page sets one, else to the endpoint the public-site build
 * writes into <meta name="lq-beta-feedback"> (owner entry 167, runbook section 4 option B: tools/build-site.mjs, the test
 * Worker only, never in a customer bundle). No endpoint = the box says "not yet" and sends nothing.
 * Crisis net (owner order 2026-11-16 (c), entry 167): the comment box is a free-text field on a fortune page, so it is covered
 * like every other one: data-lq-crisis-live (lensiq-crisis-takeover.js checks it on every keystroke and sets the crisis state),
 * plus its own check on input and again on send. A crisis phrase empties the box, sets the crisis state and sends NOTHING.
 * Hidden while the crisis net or the calm state is on. Locked tests: tests/unit/beta-s38-1216.test.js, tests/e2e/beta-s38-1216.e2e.mjs. */
(function (root) {
  "use strict";
  /** @type {any} */
  var W = root;
  var isNode = typeof module !== "undefined" && module.exports && typeof require === "function";
  var APP_VERSION = "0.10.0-b1";
  var MAX_TEXT = 300;
  var FIELDS = ["page", "section", "rating", "text", "lang", "version", "ts"];
  var TEXT = {
    th: {
      badge: "ช่วงทดสอบ ใช้ฟรี", question: "ตรงใจไหม", up: "ตรงใจ", down: "ไม่ตรงใจ", textLabel: "อยากให้ปรับอะไร (ไม่บังคับ)",
      hint: "อย่าใส่ข้อมูลส่วนตัว", notice: "เก็บคะแนน/ข้อความแบบไม่ระบุตัวตนเพื่อปรับปรุงคำทำนาย", send: "ส่ง", pick: "เลือก 👍 หรือ 👎 ก่อน",
      thanks: "ขอบคุณสำหรับความเห็น", failed: "ส่งไม่สำเร็จ ลองใหม่ภายหลัง", notyet: "ยังส่งความเห็นไม่ได้ในช่วงนี้"
    },
    en: {
      badge: "Test period: free to use", question: "Did this reading feel right?", up: "Feels right", down: "Not quite",
      textLabel: "What should we improve? (optional)", hint: "Please don't include personal details",
      notice: "Ratings and comments are kept anonymously to improve the readings.", send: "Send", pick: "Choose 👍 or 👎 first",
      thanks: "Thank you for your feedback", failed: "Could not send right now. Please try again later.", notyet: "Feedback can't be sent yet."
    },
    zh: {
      badge: "测试期间免费使用", question: "这次解读贴切吗？", up: "贴切", down: "不太贴切", textLabel: "希望改进什么（选填）", hint: "请勿填写个人信息",
      notice: "评分和文字以匿名方式保存，用于改进解读。", send: "发送", pick: "请先选择 👍 或 👎", thanks: "谢谢您的反馈", failed: "暂时无法发送，请稍后再试。",
      notyet: "暂时还不能发送反馈。"
    }
  };
  /** @param {any} l @returns {"th"|"en"|"zh"} */
  var langOf = function (l) { l = String(l || ""); return /^zh/i.test(l) ? "zh" : /^en/i.test(l) ? "en" : "th"; };
  /** phone and e-mail shapes out (the server does the same again) @param {string} s */
  function scrub(s) {
    return String(s || "")
      .replace(/[^\s@<>()"',;:]+@[^\s@<>()"',;:]+\.[A-Za-z]{2,}/g, "[removed]")
      .replace(/\+?\d(?:[\s().\-]*\d){7,}/g, "[removed]");
  }
  /** @param {string} p the location path */
  function pageId(p) {
    var last = String(p || "").split("/").pop() || "index";
    last = last.replace(/\.html$/, "");
    return /^[a-z0-9-]{1,40}$/.test(last) ? last : "unknown";
  }
  /** @param {any} s */
  var sectionId = function (s) { s = String(s || ""); return /^[A-Za-z0-9_-]{1,40}$/.test(s) ? s : "reading"; };
  /** @param {any} w the window @returns {string|null} */
  function endpoint(w) {
    var b = String((w && w.LENSIQ_API_BASE) || "").trim();
    return /^https?:\/\/[^\s/]+/.test(b) ? b.replace(/\/+$/, "") + "/v1/beta/feedback" : null;
  }
  /** the endpoint from the build-time meta (tools/build-site.mjs, public site only): an https origin, or nothing
   *  @param {any} content the meta's content @returns {string|null} */
  function fromMeta(content) {
    var b = String(content || "").trim();
    return /^https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(b) ? endpoint({ LENSIQ_API_BASE: b }) : null;
  }
  /** the payload: these seven fields only, whatever else is handed in; null without a valid rating
   *  @param {{page?: any, section?: any, rating?: any, text?: any, lang?: any}} o */
  function payload(o) {
    o = o || {};
    if (o.rating !== "up" && o.rating !== "down") return null;
    var t = scrub(String(o.text == null ? "" : o.text).trim()).trim().slice(0, MAX_TEXT);
    return { page: String(o.page || "unknown"), section: sectionId(o.section), rating: o.rating, text: t, lang: langOf(o.lang),
      version: APP_VERSION, ts: new Date().toISOString() };
  }
  var api = { APP_VERSION: APP_VERSION, MAX_TEXT: MAX_TEXT, FIELDS: FIELDS, TEXT: TEXT, scrub: scrub, pageId: pageId, sectionId: sectionId,
    endpoint: endpoint, fromMeta: fromMeta, payload: payload };
  if (isNode) { module.exports = api; return; }
  W.LQBeta = api;
  var D = W.document;
  if (!D || W.LENSIQ_BETA !== true) return;

  /* ---------------- page part ---------------- */
  var CSS = ".lq-beta{margin:1em 0 .6em;padding:.8em .95em;border-radius:14px;border:1px solid rgba(103,79,242,.35);background:rgba(103,79,242,.05);" +
    "overflow-wrap:anywhere;font-size:1rem}.lq-beta h3{margin:.35em 0 .4em;font-size:1.05em}.lq-beta-badge{display:inline-block;margin:0;padding:.2em .7em;" +
    "border-radius:999px;background:#2f7d4f;color:#fff;font-size:.86em;font-weight:600}.lq-beta-rates{display:flex;gap:.5em;flex-wrap:wrap;margin:.2em 0 .6em}" +
    ".lq-beta-rate{min-height:44px;min-width:44px;padding:.3em .9em;border-radius:999px}.lq-beta-rate[aria-pressed=true]{outline:2px solid #674ff2}" +
    ".lq-beta label{display:block;margin:.2em 0 .25em;font-weight:600}.lq-beta textarea{width:100%;box-sizing:border-box;min-height:4.5em;font:inherit;" +
    "padding:.45em;border-radius:10px}.lq-beta-hint,.lq-beta-notice{margin:.3em 0;font-size:.86em;opacity:.85}.lq-beta-send{min-height:44px;margin:.4em 0;" +
    "padding:.3em 1.2em;border-radius:999px}.lq-beta-status:empty{display:none}.lq-beta-status{margin:.3em 0;font-weight:600}" +
    "html[data-lq-crisis] .lq-beta,html[data-lq-calm] .lq-beta{display:none!important}";
  var FIXED = { compat: "cpResult", planner: "plResult", report: "rpOut", luckycolor: "recBox" };
  var HELP = ".lq-helpline, .lq-helpline-result";
  var uid = 0;
  var lang = function () { try { return langOf((W.LQI18N && W.LQI18N.lang) || D.documentElement.lang); } catch (e) { return "th"; } };
  /** where this page sends: its API base, else the public-site build's meta; null = nowhere */
  var sendTo = function () {
    var m = D.querySelector('meta[name="lq-beta-feedback"]');
    return endpoint(W) || fromMeta(m && m.getAttribute("content"));
  };
  /* the crisis net on the comment: the same net and the same crisis state as every other free-text field on the page */
  var CR = function () { return W.LQFortuneCrisis || {}; };
  var FAC = function () { return (W.FortuneAI || {}).crisis || {}; };
  var netReady = function () { return !!(CR().check || FAC().check); };
  /** @param {string} t */
  var crisisIn = function (t) { return !!t && !!((CR().check && CR().check(t)) || (FAC().check && FAC().check(t))); };
  /** @param {any} el @param {string} t */
  function crisisOn(el, t) {
    try { if (W.LQCrisisFirst) W.LQCrisisFirst(el, t); } catch (e) { /* the state below still holds */ }
    if (held()) return;
    if (CR().setActive) CR().setActive(D); else if (FAC().setActive) FAC().setActive(D); else D.documentElement.setAttribute("data-lq-crisis", "1");
  }
  var held = function () { var h = D.documentElement; return !!h && (h.hasAttribute("data-lq-crisis") || h.hasAttribute("data-lq-calm")); };
  function style() {
    if (D.getElementById("lq-beta-style") || !D.head) return;
    var s = D.createElement("style"); s.id = "lq-beta-style"; s.textContent = CSS; D.head.appendChild(s);
  }
  /** @param {string} tag @param {string} cls @param {string} [k] */
  function el(tag, cls, k) { var e = D.createElement(tag); if (cls) e.className = cls; if (k) e.setAttribute("data-lq-beta-k", k); return e; }
  /** (re)write every word of one box in the page language @param {any} box */
  function fill(box) {
    var T = /** @type {any} */ (TEXT)[lang()];
    box.setAttribute("aria-label", T.question);
    box.querySelectorAll("[data-lq-beta-k]").forEach(function (/** @type {any} */ e) {
      var k = e.getAttribute("data-lq-beta-k");
      if (k === "hint-ph") e.setAttribute("placeholder", T.hint);
      else if (k === "up" || k === "down") { e.textContent = (k === "up" ? "👍 " : "👎 ") + T[k]; e.setAttribute("aria-label", T[k]); }
      else if (k === "status") { var s = e.getAttribute("data-state"); e.textContent = s ? T[s] : ""; }
      else e.textContent = T[k];
    });
  }
  /** @param {string} section */
  function build(section) {
    var box = el("section", "lq-beta"), id = "lqBetaText" + (++uid), rating = /** @type {string|null} */ (null), busy = false;
    box.setAttribute("data-lq-beta", ""); box.setAttribute("data-section", section); box.setAttribute("data-i18n-skip", "");
    var badge = el("p", "lq-beta-badge", "badge"); badge.setAttribute("data-lq-beta-badge", "");
    var q = el("h3", "lq-beta-q", "question");
    var rates = el("div", "lq-beta-rates"); rates.setAttribute("role", "group");
    var status = el("p", "lq-beta-status", "status"); status.setAttribute("role", "status"); status.setAttribute("data-lq-beta-status", "");
    var say = function (/** @type {string} */ s) { status.setAttribute("data-state", s); fill(box); };
    ["up", "down"].forEach(function (r) {
      var b = el("button", "chip lq-beta-rate", r); /** @type {any} */ (b).type = "button";
      b.setAttribute("data-lq-beta-rate", r); b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", function () {
        rating = r;
        rates.querySelectorAll("[data-lq-beta-rate]").forEach(function (/** @type {any} */ x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        if (status.getAttribute("data-state") === "pick") say("");
      });
      rates.appendChild(b);
    });
    var label = el("label", "", "textLabel"); label.setAttribute("for", id);
    // created right here with createElement("textarea") so the two crisis scanners see it (Fable 136); covered by the net
    var ta = D.createElement("textarea");
    ta.id = id; ta.className = "lq-beta-text"; ta.maxLength = MAX_TEXT; ta.rows = 3; ta.setAttribute("autocomplete", "off");
    ta.setAttribute("data-lq-beta-k", "hint-ph"); ta.setAttribute("data-lq-crisis-live", "");
    ta.addEventListener("input", function () { var t = ta.value; if (crisisIn(t)) { ta.value = ""; crisisOn(ta, t); } });
    var hint = el("p", "lq-beta-hint", "hint"); hint.setAttribute("data-lq-beta-hint", "");
    var send = el("button", "chip lq-beta-send", "send"); /** @type {any} */ (send).type = "button"; send.setAttribute("data-lq-beta-send", "");
    var notice = el("p", "lq-beta-notice", "notice"); notice.setAttribute("data-lq-beta-notice", "");
    send.addEventListener("click", function () {
      if (busy || box.getAttribute("data-sent") === "1") return;
      var typed = ta.value;
      if (held() || crisisIn(typed)) { ta.value = ""; if (typed) crisisOn(ta, typed); return; } // crisis: nothing is sent
      if (typed.trim() && !netReady()) { say("notyet"); return; } // no crisis net on this page: the comment is not sent
      var p = payload({ page: pageId(W.location && W.location.pathname), section: section, rating: rating, text: typed, lang: lang() });
      if (!p) { say("pick"); return; }
      var ep = sendTo();
      if (!ep || typeof W.fetch !== "function") { say("notyet"); return; }
      busy = true; /** @type {any} */ (send).disabled = true;
      W.fetch(ep, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(p), credentials: "omit", cache: "no-store",
        referrerPolicy: "no-referrer", mode: "cors" })
        .then(function (/** @type {any} */ r) {
          if (!r || !r.ok) throw new Error("status");
          box.setAttribute("data-sent", "1"); ta.disabled = true;
          rates.querySelectorAll("button").forEach(function (/** @type {any} */ x) { x.disabled = true; });
          say("thanks");
        })
        .catch(function () { /** @type {any} */ (send).disabled = false; say("failed"); })
        .then(function () { busy = false; });
    });
    [badge, q, rates, label, ta, hint, send, notice, status].forEach(function (e) { box.appendChild(e); });
    if (!sendTo()) status.setAttribute("data-state", "notyet"); // say so up front: no endpoint on this page = nothing can be sent yet
    fill(box);
    return box;
  }
  /** a root holds a reading when it is shown and has some text besides this box and the help line @param {any} r */
  function hasReading(r) {
    if (!r.isConnected || r.hidden || !r.getClientRects().length) return false;
    for (var i = 0; i < r.children.length; i++) {
      var c = r.children[i];
      if (c.classList.contains("lq-beta") || c.matches(HELP)) continue;
      // S58: a Chinese / Japanese / Korean character counts as three (one character carries about a word; the ZH luckycolor rows
      // are 10-28 characters long, so under the 40-character rule they never got the box)
      var s = (c.textContent || "").trim();
      if (s.length + 2 * (s.match(/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\uf900-\ufaff]/g) || []).length > 40) return true;
    }
    return false;
  }
  /** one box per reading root, always last (only the help line may follow) @param {any} r */
  function place(r) {
    var mine = [].slice.call(r.querySelectorAll(".lq-beta"));
    if (held() || !hasReading(r)) { mine.forEach(function (/** @type {any} */ e) { e.remove(); }); return; }
    var box = mine.filter(function (/** @type {any} */ e) { return e.parentElement === r; })[0];
    mine.forEach(function (/** @type {any} */ e) { if (e !== box) e.remove(); });
    if (!box) { style(); box = build(sectionId(r.id)); }
    var tail = null;
    for (var c = r.lastElementChild; c && (c === box || c.matches(HELP)); c = c.previousElementSibling) if (c !== box) tail = c;
    var after = box.nextElementSibling;
    while (after && after.matches(HELP)) after = after.nextElementSibling;
    if (box.parentElement === r && !after) return;
    r.insertBefore(box, tail);
  }
  /** @param {any} r */
  function watch(r) {
    if (!r || r.__lqBeta) return;
    r.__lqBeta = { t: 0 };
    var go = function () { clearTimeout(r.__lqBeta.t); r.__lqBeta.t = setTimeout(function () { try { place(r); } catch (e) { /* keep the page */ } }, 250); };
    r.__lqBeta.go = go;
    try { new MutationObserver(go).observe(r, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "style", "class"] }); } catch (e) { /* none */ }
    go();
  }
  /** the reading root of a rendered container: the nearest "...Result" element around it, else the container @param {any} c */
  function rootOf(c) {
    for (var e = c; e && e !== D.body; e = e.parentElement) if (e.id && /result$/i.test(e.id)) return e;
    return c;
  }
  var HOOK = { decorate: function (/** @type {any} */ c) { try { if (c && c.nodeType === 1) { var r = rootOf(c); watch(r); r.__lqBeta.go(); } } catch (e) { /* keep the reading */ } } };
  try { if (W.FortuneAI && W.FortuneAI.registerHooks) W.FortuneAI.registerHooks(HOOK); else (W.LQFortuneHooks = W.LQFortuneHooks || []).push(HOOK); } catch (e) { /* none */ }
  W.addEventListener("lq-crisis", function () { D.querySelectorAll(".lq-beta").forEach(function (/** @type {any} */ e) { e.remove(); }); });
  W.addEventListener("lq-lang", function () { D.querySelectorAll(".lq-beta").forEach(fill); });
  var start = function () { var id = /** @type {any} */ (FIXED)[pageId(W.location && W.location.pathname)]; if (id) watch(D.getElementById(id)); };
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", start); else start();
})(typeof window !== "undefined" ? window : globalThis);
