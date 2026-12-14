/* hoochat/hoochat-core.js — one question of "หมอฮู้ตอบ" from start to answer (owner entries 135 + 136, ux/CHAT-SPEC-TH.md). Order, fixed:
 *   1. CRISIS FIRST: the site's crisis net (fortune-crisis-net.js window.LQCrisisNet.check, on the text and on its copy with
 *      hidden / full-width characters folded). A signal answers {type: "crisis"} at once: no classify, no facts sheet, no credit,
 *      no bank, no provider. Without the net nothing is sent at all (fail closed: {type: "blocked", why: "crisis-net"}).
 *   2. kind + intent ON THE DEVICE (hoochat-topic.js: keywords or the chosen chip). distress: the fixed invitation to ฝากใจ +
 *      the help panel. "are you an AI?": the truthful fixed answer (entry 136 honesty floor). Neither calls a provider.
 *   3. credit (hoochat-credit.js): shown before sending; a chart question past today's free one with no credit is not sent;
 *      off-topic questions are never charged.
 *   4. chart questions need the profile; the facts sheet (hoochat-facts.js) is built from our own engines.
 *   5. BANK FIRST (entry 136, hoochat-bank.js): a common question (chip or matched intent) and every off-topic question takes
 *      an approved bank row chosen by topic x day-master element x month state x seeded variant, slots filled from the sheet.
 *      (No bank ships yet: the bank is empty until the owner imports reviewed rows; drafts only in dev mode.)
 *   6. otherwise the provider: the MOCK (hoochat-mock.js) unless the owner's AI switch is on (window.LQAIChat.on():
 *      lensiq-ai-chat.js, which no page of this module loads today). The real path is aiProvider(): POST /v1/ai/fortune_chat
 *      through LQAI.run (consent screen, Worker crisis check again, caps fail closed, the same post-check). An AI answer may
 *      be CACHED in memory by (topic, element, state, month) only: no personal text in the key (cacheKey()); the cache is
 *      emptied whenever the profile changes, so one person's answer is never shown to another person on the same page (S22).
 *   7. POST-CHECK (hoochat-check.js) of every chart answer (bank, cache, mock or AI) against its sheet: a failed reply is never
 *      shown; the provider is asked once more; then the answer falls back SILENTLY in the same layout: a bank row, else the
 *      safe answer built from the sheet alone (type "fallback"). A failure, a time-out or a used-up budget falls back the same.
 *   8. the free question / credit is used only after a real answer; a fallback uses nothing (the refund).
 * Market answers always carry the fixed "not financial advice" line; health answers the "no diagnosis" line.
 * Tests: tests/unit/hoochat-flow.test.js, tests/unit/hoochat-check.test.js, tests/unit/hoochat-bank.test.js, tests/unit/hoochat-s22-1214.test.js (C1). */
(function (root) {
  "use strict";
  var isNode = typeof module !== "undefined" && module.exports && typeof require === "function";
  var req = function (n, g) { return root[g] || (isNode ? require(n) : null); };
  var HIDDEN = /[\u0000-\u001F\u007F-\u009F\u00AD\u061C\u180E\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]|\u034F/g;

  /** the conversation reply as the answer layout @param {string} text */
  function parseLayout(text) {
    var L = { cat: "", title: "", key: "", paras: /** @type {string[]} */ ([]), tryThis: "", end: "" }, loose = [];
    String(text == null ? "" : text).split(/\r?\n/).forEach(function (line) {
      var s = line.trim(), m = /^#(cat|title|key|p|try|end)\s+(.*)$/.exec(s);
      if (!s) return;
      if (!m) { loose.push(s); return; }
      if (m[1] === "p") L.paras.push(m[2]); else if (m[1] === "try") L.tryThis = m[2]; else /** @type {any} */ (L)[m[1]] = m[2];
    });
    if (!L.key && !L.paras.length && loose.length) {
      var all = loose.join(" "), cut = all.search(/[.!?。！？]\s|[.!?。！？]$/);
      L.key = cut > 0 ? all.slice(0, cut + 1) : all;
      if (cut > 0 && all.slice(cut + 1).trim()) L.paras.push(all.slice(cut + 1).trim());
    } else L.paras = L.paras.concat(loose);
    L.paras = L.paras.slice(0, 3);
    return L;
  }
  /** the device-local date YYYY-MM-DD of an instant @param {number} ms */
  function localIso(ms) { var d = new Date(ms); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }

  /** the real connector (owner's switch): LQAIChat.ask("fortune", …); never used while LQAIChat.on() is false @param {any} chat */
  function aiProvider(chat) {
    return {
      id: "ai",
      send: function (/** @type {any} */ p) {
        var input = { lang: p.lang, messages: [{ role: "user", text: String(p.question) }] };
        if (p.facts) /** @type {any} */ (input).reading = p.facts;
        return Promise.resolve(chat.ask("fortune", input)).then(function (/** @type {any} */ r) {
          if (r && r.ok && typeof r.reply === "string") return { ok: true, text: r.reply };
          if (r && r.crisis) return { ok: false, crisis: true };
          return { ok: false, reason: (r && r.reason) || "fallback" };
        });
      }
    };
  }
  /** the provider in use: the mock unless the owner's AI switch is on @param {any} W @param {any} mock */
  function pickProvider(W, mock) {
    var chat = W && W.LQAIChat;
    return chat && typeof chat.on === "function" && chat.on() === true && typeof chat.ask === "function" ? aiProvider(chat) : mock;
  }

  /** the cache key of an AI answer: topic, day-master element, month state and month only (entry 136: no personal text)
   *  @param {{topic: string}} cls @param {any} sheet */
  function cacheKey(cls, sheet) { return [cls.topic, sheet.f.element, sheet.f.state, sheet.month.y + "-" + String(sheet.month.m).padStart(2, "0")].join("|"); }

  /**
   * @param {{lang?: string, dev?: boolean, now?: () => number, today?: () => string, store?: any, credit?: any, provider?: any,
   *          crisisNet?: any, facts?: any, check?: any, topic?: any, i18n?: any, mock?: any, bank?: any[], bankLib?: any, win?: any,
   *          timeoutMs?: number}} [o]
   */
  function create(o) {
    o = o || {};
    var W = o.win || root;
    var I = o.i18n || req("./hoochat-i18n.js", "LQHooI18n"), Fx = o.facts || req("./hoochat-facts.js", "LQHooFacts");
    var Ck = o.check || req("./hoochat-check.js", "LQHooCheck"), Tp = o.topic || req("./hoochat-topic.js", "LQHooTopic");
    var Mk = o.mock || req("./hoochat-mock.js", "LQHooMock"), Bk = o.bankLib || req("./hoochat-bank.js", "LQHooBank");
    var store = o.store || req("./hoochat-store.js", "LQHooStore").create();
    var credit = o.credit || req("./hoochat-credit.js", "LQHooCredit").create({ store: store, dev: o.dev === true });
    var now = o.now || function () { return Date.now(); };
    var today = o.today || function () { return localIso(now()); };
    var net = function () { return "crisisNet" in o ? o.crisisNet : W.LQCrisisNet; };
    var provider = function () { return o.provider || pickProvider(W, Mk); };
    var bank = function () { return Array.isArray(o.bank) ? o.bank : Array.isArray(W.LQHooBankData) ? W.LQHooBankData : []; };
    var timeoutMs = o.timeoutMs > 0 ? o.timeoutMs : 20000;
    var lang = I.langOf(o.lang);
    /** AI answers by cacheKey (memory of this page only); emptied whenever the profile changes (S22: never another person's answer) */
    var cache = {};
    /** a hash of the profile the cache belongs to (memory only, never a key, never stored or sent) */
    var cacheOwner = null;
    var ownerOf = function (/** @type {any} */ p) {
      var s = p ? JSON.stringify(p) : "", h = 0x811c9dc5;
      for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
      return (h >>> 0) + ":" + s.length;
    };
    /** empty the cache when the profile is not the one its answers were made for @param {any} p */
    var claimCache = function (p) { var w = ownerOf(p); if (w !== cacheOwner) { cache = {}; cacheOwner = w; } };

    /** the crisis net on the text and on its folded copy; null = the net is missing @param {string} t */
    function crisis(t) {
      var n = net();
      if (!n || typeof n.check !== "function") return null;
      var folded = String(t).normalize("NFKC").replace(HIDDEN, "");
      return !!(n.check(t) || n.check(folded));
    }
    /** the cost shown before sending (no prices: a count of questions only) @param {string} text @param {{chip?: string}} [opt] */
    function quote(text, opt) {
      var c = crisis(text);
      if (c === null || c === true) return { cost: 0, why: "offtopic", blocked: false, key: "q.off", label: I.t("q.off", lang) };
      var q = credit.quote(Tp.classify(text, opt), today());
      return Object.assign({}, q, { label: I.t(q.key, lang) });
    }
    var chips = function () {
      return ["next", "work", "love"].map(function (k) { return { key: k, label: I.t("chip." + k, lang), q: I.t("chip." + k + ".q", lang) }; });
    };
    var catOf = function (cls) { return cls.kind === "chart" ? I.t("cat." + cls.topic, lang) : I.t({ knowledge: "cat.knowledge", belief: "cat.belief", market: "cat.market", health: "cat.care" }[cls.kind], lang); };
    /** a usable bank answer (approved rows; drafts only in dev mode), filled and post-checked; null when none
     *  @param {any} cls @param {any} sheet @param {any} profile */
    function bankText(cls, sheet, profile) {
      var rows = bank();
      if (!rows.length || !Bk) return null;
      var p = profile ? Fx.cleanProfile(profile) : null;
      var seed = Bk.seedOf(p ? p.y + "-" + p.m + "-" + p.d : "", today(), cls.kind + ":" + cls.topic); // user + date (+ intent)
      var r = Bk.pick(rows, { lang: lang, kind: cls.kind, topic: cls.topic, element: sheet ? sheet.f.element : "any", state: sheet ? sheet.f.state : "any",
        seed: seed, drafts: o.dev === true, usable: function (row) { return Bk.validateRow(row).length === 0; } });
      if (!r) return null;
      var t = Bk.fill(r, sheet, catOf(cls));
      if (!t || (sheet && !Ck.check(t, sheet).ok)) return null;
      return t;
    }
    /** a provider call with a time-out (a time-out is a failure) @param {any} P @param {any} payload */
    function sendWithTimeout(P, payload) {
      var timer = null;
      var t = new Promise(function (res) { timer = setTimeout(function () { res({ ok: false, reason: "timeout" }); }, timeoutMs); });
      return Promise.race([Promise.resolve().then(function () { return P.send(payload); }), t]).then(function (r) { clearTimeout(timer); return r; },
        function (e) { clearTimeout(timer); throw e; });
    }

    /** @param {string} question @param {{chip?: string}} [opt] @returns {Promise<any>} */
    function ask(question, opt) {
      var text = String(question == null ? "" : question).trim();
      if (!text) return Promise.resolve({ type: "blocked", why: "empty" });
      var c = crisis(text);
      if (c === null) return Promise.resolve({ type: "blocked", why: "crisis-net", message: I.t("net", lang) });
      if (c === true) return Promise.resolve({ type: "crisis", panel: true });
      var cls = Tp.classify(text, opt);
      var free = { cost: 0, why: "offtopic", key: "q.off", label: I.t("q.off", lang) };
      if (cls.kind === "distress") {
        return Promise.resolve({ type: "answer", source: "fixed", kind: cls.kind, cls: cls, panel: true, layout: parseLayout(Mk.fixed("distress", lang)), quote: free });
      }
      if (cls.kind === "aiq") {
        return Promise.resolve({ type: "answer", source: "fixed", kind: cls.kind, cls: cls, layout: parseLayout(Mk.aiq(lang, provider().id === "ai")), quote: free });
      }
      var profile = store.getProfile();
      claimCache(profile);
      if (cls.kind === "chart" && !profile) return Promise.resolve({ type: "blocked", why: "need-profile", message: I.t("need", lang) });
      var day = today(), q = credit.quote(cls, day);
      var qd = Object.assign({}, q, { label: I.t(q.key, lang) });
      if (q.blocked) return Promise.resolve({ type: "blocked", why: "no-credit", quote: qd, message: I.t("q.none", lang) });
      var sheet = cls.kind === "chart" ? Fx.build(profile, { now: now(), lang: lang, monthOffset: cls.month }) : null;
      if (cls.kind === "chart" && !sheet) return Promise.resolve({ type: "blocked", why: "need-profile", message: I.t("need", lang) });
      var finish = function (/** @type {string} */ type, /** @type {string} */ body, /** @type {string} */ source) {
        var ok = type === "answer", st = credit.settle(q, day, ok), layout = parseLayout(body);
        if (cls.kind === "market") layout.note = I.t("fin", lang);
        if (cls.kind === "health") layout.note = I.t("health.note", lang);
        var r = { type: type, source: source, kind: cls.kind, cls: cls, layout: layout, quote: qd, settle: st, refunded: st.refunded };
        if (st.refunded) /** @type {any} */ (r).refundNote = I.t("q.refund", lang);
        if (sheet) { /** @type {any} */ (r).used = I.t("a.used", lang, { date: I.fmtDate(sheet.birth.iso, lang) }); /** @type {any} */ (r).chips = chips(); }
        return r;
      };
      // the silent fallback: a bank row (any intent tier), else the safe answer from the sheet / the fixed text
      var fallback = function () { var b = bankText(cls, sheet, profile); return finish("fallback", b || Mk.safe(sheet, cls, lang), b ? "bank" : "safe"); };
      // 5. bank first: common chart questions (chip / matched intent) and every off-topic question
      if (cls.kind !== "chart" || cls.matched) {
        var b = bankText(cls, sheet, profile);
        if (b) return Promise.resolve(finish("answer", b, "bank"));
      }
      var P = provider(), isAI = P.id === "ai", key = sheet && isAI ? cacheKey(cls, sheet) : null;
      if (key && cache[key] && Ck.check(cache[key], sheet).ok) return Promise.resolve(finish("answer", cache[key], "cache"));
      var payload = { lang: lang, kind: cls.kind, topic: cls.topic, month: cls.month, question: text, facts: sheet ? sheet.text : null, sheet: sheet };
      var tries = 0;
      var attempt = function () {
        tries++;
        return sendWithTimeout(P, Object.assign({ retry: tries - 1 }, payload)).then(function (/** @type {any} */ r) {
          if (r && r.crisis) { credit.settle(q, day, false); return { type: "crisis", panel: true }; }
          if (!r || r.ok !== true || typeof r.text !== "string" || !r.text.trim()) return fallback();
          if (sheet && !Ck.check(r.text, sheet).ok) return tries < 2 ? attempt() : fallback();
          if (key) cache[key] = r.text;
          return finish("answer", r.text, isAI ? "ai" : "mock");
        }, function () { return fallback(); });
      };
      return attempt();
    }

    return { ask: ask, quote: quote, crisis: crisis, store: store, credit: credit, provider: provider, lang: lang, cacheKeys: function () { return Object.keys(cache); } };
  }

  var api = { create: create, cacheKey: cacheKey, parseLayout: parseLayout, aiProvider: aiProvider, pickProvider: pickProvider, localIso: localIso };
  if (isNode) module.exports = api; else root.LQHooCore = api;
})(typeof window !== "undefined" ? window : globalThis);
