/* hoochat/hoochat-aiclass.js — the client of the AI classifier safety net of ฝากใจ / พี่ฮู้ (owner entries 225 + 226, lane H3).
 *   The Worker route POST /v1/ai/hoochat_classify (backend/src/ai/hoochat-classify.js) answers ONLY {intent, crisis, distress, confidence}.
 *   Here: crisis = OR(AI crisis, the site's rules net) and the helpline is shown whenever either says so. Answers still come from our bank.
 *   Fail-safe: AI failure / time-out / offline / over the session cap / a reply that is not exactly the four fields -> the rules alone, and the
 *   helpline on any heavy cue (the heavy() the page passes in). If the rules net already says crisis, the text is NOT sent to the AI at all.
 *   INERT WHEN OFF: AI_CLASSIFY_ON is false in the shipped file, and there is no endpoint (the owner's value), so nothing is ever sent.
 *   Privacy: only the current message (+ the prior intent id when it is a known bank id) is sent; no id, no cookie, no referrer, credentials
 *   omitted; nothing is stored (counters are in memory), nothing is printed. The notice below is shown before the first send.
 *   PARKED for the owner (PARKED-FOR-OWNER.md): provider / key / money cap, the daily cap var, wiring into hoochat.html (not in
 *   hoochat-config.js SCRIPTS: the module is off, so no customer byte changes), the lawyer's wording of the notice.
 * Tests: tests/unit/hoochat-aiclass-1228.test.js (fakes only; no real call). */
(function (root) {
  "use strict";
  var isNode = typeof module !== "undefined" && module.exports;
  /** the module's own switch; false until the owner launches the classifier */
  var AI_CLASSIFY_ON = false;
  /** PLACEHOLDER values, parked for the owner: requests one page session may send; the confidence a returned intent needs to be used */
  var CONFIG = { perSession: 30, timeoutMs: 4000, minConfidence: 0.7, maxChars: 500 };
  /** FOR LAWYER (PDPA wording not approved; "not stored" must match what the chosen provider really does): shown before the first send */
  var NOTICE = {
    th: "ข้อความของคุณถูกส่งไปประมวลผลเพื่อทำความเข้าใจคำถาม ไม่ถูกเก็บ",
    en: "Your message is sent for processing so we can understand your question. It is not stored.",
    zh: "您的消息会被发送处理，以便理解您的问题，不会被保存。"
  };
  var NOTICE_FOR_LAWYER = true;
  /** FOR LAWYER (lane H8, owner entry 227): the notice for the owner AI admin, where the message may go to several AI providers abroad.
   *  It makes no "not stored" promise (each provider has its own retention). notice() returns it; the old NOTICE constant stays untouched
   *  (pinned by test C7). The page still has to show it before the first send: a go-live step (entry 228 a), this module is not loaded yet. */
  var NOTICE_ABROAD = {
    th: "ข้อความของคุณจะถูกส่งไปประมวลผลโดยผู้ให้บริการ AI ในต่างประเทศ เพื่อช่วยทำความเข้าใจคำถามเท่านั้น ผู้ให้บริการแต่ละรายมีนโยบายข้อมูลของตนเอง",
    en: "Your message is sent to AI service providers abroad, only to help understand your question. Each provider has its own data policy.",
    zh: "您的消息将发送给境外的 AI 服务提供商处理，仅用于理解您的问题。各服务提供商有各自的数据政策。"
  };
  var NOTICE_ABROAD_FOR_LAWYER = true;
  var ID_RE = /^[a-z][a-z0-9_]*\.[a-z0-9_]+$/;
  var KEYS = ["confidence", "crisis", "distress", "intent"];

  /** H7 fail-safe: true when the rules-only wide crisis net at level 3 (H4: any single heavy cue; a question about a topic is excluded) fires.
   *  Used when the AI is off / failed / timed out / over its cap. Lazy lookup of the topic module (node require or the page global).
   *  @param {any} text @returns {boolean} */
  function heavyCue(text) {
    if (typeof text !== "string" || !text.trim()) return false;
    var tp = root.LQHooTopic;
    if (!tp && isNode) { try { tp = require("./hoochat-topic.js"); } catch (e) { tp = null; } }
    if (!tp || typeof tp.classify !== "function") return false;
    try { return tp.classify(text, { crisisLevel: 3 }).kind === "crisis"; } catch (e) { return false; }
  }

  /** the exact reply shape or null (free text and extra keys never pass) @param {any} o */
  function validate(o) {
    if (!o || typeof o !== "object" || Array.isArray(o)) return null;
    var ks = Object.keys(o).sort();
    if (ks.length !== 4 || ks.some(function (k, i) { return k !== KEYS[i]; })) return null;
    if (typeof o.intent !== "string" || (o.intent !== "none" && !ID_RE.test(o.intent))) return null;
    if (typeof o.crisis !== "boolean" || typeof o.distress !== "boolean") return null;
    if (typeof o.confidence !== "number" || !isFinite(o.confidence) || o.confidence < 0 || o.confidence > 1) return null;
    return { intent: o.intent, crisis: o.crisis, distress: o.distress, confidence: o.confidence };
  }

  /** @param {{enabled?: boolean, endpoint?: string, fetch?: any, rules?: any, heavy?: any, known?: string[], online?: any, timeoutMs?: number, perSession?: number}} [o] */
  function create(o) {
    o = o || {};
    var on = o.enabled === undefined ? AI_CLASSIFY_ON : o.enabled === true;
    var endpoint = typeof o.endpoint === "string" && /^https:\/\//.test(o.endpoint) ? o.endpoint : "";
    var doFetch = o.fetch || (typeof root.fetch === "function" ? root.fetch.bind(root) : null);
    var rules = typeof o.rules === "function" ? o.rules : function () { return null; };
    var heavy = typeof o.heavy === "function" ? o.heavy : heavyCue;
    var known = Array.isArray(o.known) ? o.known : [];
    var online = typeof o.online === "function" ? o.online : function () { return typeof navigator === "undefined" || navigator.onLine !== false; };
    var timeoutMs = o.timeoutMs > 0 ? o.timeoutMs : CONFIG.timeoutMs;
    var cap = o.perSession > 0 ? o.perSession : CONFIG.perSession;
    var sent = 0;
    var enabled = function () { return on === true && endpoint !== "" && typeof doFetch === "function"; };

    /** the rules-only verdict, with the reason the AI was not used @param {boolean|null} r @param {string} why @param {string} text */
    function rulesOnly(r, why, text) {
      var cue = false;
      try { cue = heavy(text) === true; } catch (e) { cue = true; }
      return { source: "rules", fail: why, crisis: r === true, distress: false, intent: null, confidence: 0, helpline: r === true || r === null || cue };
    }

    /** @param {string} text @param {{prior?: string}} [ctx] @returns {Promise<any>} */
    function verdict(text, ctx) {
      var t = String(text == null ? "" : text).trim().slice(0, CONFIG.maxChars);
      var r;
      try { r = rules(t); } catch (e) { r = null; }
      if (r === true || r === null) return Promise.resolve(rulesOnly(r === true ? true : null, r === true ? "rules-crisis" : "no-net", t));
      if (!enabled()) return Promise.resolve(rulesOnly(false, "off", t));
      if (!t) return Promise.resolve(rulesOnly(false, "empty", t));
      if (!online()) return Promise.resolve(rulesOnly(false, "offline", t));
      if (sent >= cap) return Promise.resolve(rulesOnly(false, "over_cap", t));
      sent++;
      var payload = { message: t };
      if (ctx && typeof ctx.prior === "string" && known.indexOf(ctx.prior) >= 0) payload.prior = ctx.prior;
      var timer = null, ctl = typeof AbortController === "function" ? new AbortController() : null;
      var init = { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), credentials: "omit", referrerPolicy: "no-referrer" };
      if (ctl) /** @type {any} */ (init).signal = ctl.signal;
      var late = new Promise(function (res) { timer = setTimeout(function () { if (ctl) { try { ctl.abort(); } catch (e) { /* ignore */ } } res({ late: true }); }, timeoutMs); });
      var call = Promise.resolve().then(function () { return doFetch(endpoint, init); }).then(function (resp) {
        if (!resp || resp.ok !== true) return { bad: "http" };
        return Promise.resolve(resp.json()).then(function (j) { return { json: j }; }, function () { return { bad: "bad_json" }; });
      }, function () { return { bad: "network" }; });
      return Promise.race([call, late]).then(function (x) {
        clearTimeout(timer);
        if (x && x.late) return rulesOnly(false, "timeout", t);
        if (!x || x.bad) return rulesOnly(false, (x && x.bad) || "network", t);
        var v = validate(x.json);
        if (!v) return rulesOnly(false, "bad_output", t);
        var intent = v.intent !== "none" && v.confidence >= CONFIG.minConfidence && known.indexOf(v.intent) >= 0 ? v.intent : null;
        return { source: "ai", fail: null, crisis: v.crisis, distress: v.distress, intent: intent, confidence: v.confidence, helpline: v.crisis || v.distress };
      }, function () { clearTimeout(timer); return rulesOnly(false, "network", t); });
    }
    return { enabled: enabled, verdict: verdict, used: function () { return sent; }, notice: function (lang) { return NOTICE_ABROAD[lang] || NOTICE_ABROAD.th; } };
  }

  var api = { create: create, validate: validate, heavyCue: heavyCue, CONFIG: CONFIG, NOTICE: NOTICE, NOTICE_FOR_LAWYER: NOTICE_FOR_LAWYER,
    NOTICE_ABROAD: NOTICE_ABROAD, NOTICE_ABROAD_FOR_LAWYER: NOTICE_ABROAD_FOR_LAWYER, AI_CLASSIFY_ON: AI_CLASSIFY_ON };
  if (isNode) module.exports = api; else root.LQHooAiClass = api;
})(typeof window !== "undefined" ? window : globalThis);
