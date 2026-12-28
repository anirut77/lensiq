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
 * Market answers always carry the fixed "not financial advice" line; health answers the "no diagnosis" line. S31 (owner entry 148):
 * a lottery / betting question (hoochat-topic.js: market + gamble) is answered by the gambling CARE intent of the v2 bank, else by
 * the fixed gambling decline (hoochat-mock.js fixed("gamble")): free, no provider, never the stock-market text.
 * BANK V2 (owner entry 146, S28; dormant until a v2 bank is loaded as window.LQHooBankV2 or o.bankV2): after step 2, a CHART question
 * goes through the on-device matcher (hoochat-match.js) with the conversation context of this page (the last v2 intent and month,
 * memory only, 30 minutes): high confidence = that intent's answer bubbles (slots filled from the sheet, the 135 post-check, credit
 * as any chart answer); low confidence = ONE clarifying question with 2-3 chips ({type: "clarify"}: free, no provider); nothing
 * plausible = the old path below, unchanged. The crisis net and the other kinds keep coming first. The optional local log
 * (hoochat-tele.js, off by default) gets {topic, intent, matched, band} only. CARE intents (S29, owner entry 147: heavy distress, lifespan,
 * gambling, harm to others) are answered before the profile / credit steps: their bubbles (no slots, no fortune), free, the help panel
 * when flagged, no context kept; with no usable answer the fixed distress answer + panel (tests/unit/hoochat-s29-1214.test.js K1).
 * S39 (owner entry 157, tests/unit/hoochat-s39b-1216.test.js): crisis phrases (classify kind "crisis") get the crisis reply; the care frames
 * (harm to others, lifespan) get the care intent's answer like gambling; a chart question the matcher cannot place ("none") gets the
 * friendly ask-back with TOPIC chips ({type: "clarify", mode: "topics"}, free); a topic chip gives that topic's intents as chips
 * ({mode: "intents"}); an intent chip is answered directly. The old path stays the fallback only while the owner's AI switch is on.
 * Tests: tests/unit/hoochat-flow.test.js, tests/unit/hoochat-check.test.js, tests/unit/hoochat-bank.test.js, tests/unit/hoochat-s22-1214.test.js (C1),
 * tests/unit/hoochat-s28b-1214.test.js (M6). */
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
   *          timeoutMs?: number, bankV2?: any, match?: any, tele?: any}} [o]
   */
  function create(o) {
    o = o || {};
    var W = o.win || root;
    var I = o.i18n || req("./hoochat-i18n.js", "LQHooI18n"), Fx = o.facts || req("./hoochat-facts.js", "LQHooFacts");
    var Ck = o.check || req("./hoochat-check.js", "LQHooCheck"), Tp = o.topic || req("./hoochat-topic.js", "LQHooTopic");
    var Mk = o.mock || req("./hoochat-mock.js", "LQHooMock"), Bk = o.bankLib || req("./hoochat-bank.js", "LQHooBank");
    var Mt = o.match || req("./hoochat-match.js", "LQHooMatch");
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

    /** the v2 index of a language (default: the page's; built once per bank object and language; null without a v2 bank)
     *  S39f (owner entry 171): the chart matcher takes the language of the QUESTION (Mt.langOfText), so an English or Chinese question is
     *  matched on the English / Chinese phrasings whatever the page language; care / gambling answers keep the page language
     *  @param {string} [l] */
    var v2 = { raw: null, bank: null, by: {} };
    /** S39h: EN / ZH bank answers parked until an expert-reviewed EN / ZH sensitive list, a non-lexicon classifier and a fresh testset exist */
    var EN_ZH_ANSWER = false;
    var THAI_LETTER = /[\u0E00-\u0E7F]/;
    function v2index(l) {
      var raw = o.bankV2 || W.LQHooBankV2, k = l || lang;
      if (!raw || !Mt) return null;
      if (v2.raw !== raw) v2 = { raw: raw, bank: typeof raw === "string" || Array.isArray(raw) ? Mt.parseBank(raw) : raw, by: {} };
      if (!v2.by[k]) v2.by[k] = Mt.buildIndex(v2.bank, { lang: k });
      return v2.by[k];
    }
    /** a care intent's answer (S29, owner entry 147: the sensitive v2 intents): v2 bubbles without birth data and free of charge, with the
     *  help panel (ฝากใจ + hotlines) when the intent asks for it; with no usable answer (customers see approved rows only) the fixed
     *  distress answer + panel, never a fortune @param {any} ix @param {any} it @param {any} cls @param {any} free */
    function careAnswer(ix, it, cls, free) {
      var a = ix ? Mt.pickAnswer(ix, it.id, { element: "any", state: "any", drafts: o.dev === true, seed: Bk ? Bk.seedOf("", today(), "v2:" + it.id) : 0 }) : null;
      var f = a && Mt.fillBubbles(a, {});
      if (!f && cls.gamble === true) return gambleFixed(cls, free);
      if (!f) return { type: "answer", source: "fixed", kind: "distress", cls: cls, panel: true, layout: parseLayout(Mk.fixed("distress", lang)), quote: free };
      var topicDef = ix.topics[it.topic];
      return { type: "answer", source: "v2", intent: it.id, kind: cls.kind, cls: cls, panel: it.panel === true, quote: free, chips: [],
        layout: { cat: topicDef ? topicDef.label[lang] || topicDef.label.th : "", title: "", key: f.bubbles[0], paras: f.bubbles.slice(1), tryThis: "", end: "",
          bubbles: f.bubbles, ask: f.ask } };
    }
    /** S31 (owner entry 148): the fixed gambling decline (no numbers, no prediction, no stock-market text), free, no provider
     *  @param {any} cls @param {any} free */
    function gambleFixed(cls, free) {
      return { type: "answer", source: "fixed", kind: "market", cls: cls, layout: parseLayout(Mk.fixed("gamble", lang)), quote: free };
    }
    /** the last v2 answer of this page {intent, month, at} (memory only; the matcher's context for follow-ups) */
    var convo = null;
    /** S39: the last question handed to the topic ask-back {text, at} (memory of this page only; ranks the chips of the topic tapped next) */
    var pending = null;
    var tele = o.tele || (W.LQHooTele && typeof W.LQHooTele.create === "function" ? W.LQHooTele.create() : null);
    /** v2 bubbles for a matched intent from the sheet; null when no usable answer @param {any} ix @param {any} m @param {any} sheet @param {any} profile */
    function v2Answer(ix, m, sheet, profile) {
      if (!sheet || !Bk) return null;
      var p = profile ? Fx.cleanProfile(profile) : null;
      var a = Mt.pickAnswer(ix, m.intent, { element: sheet.f.element, state: sheet.f.state, drafts: o.dev === true,
        seed: Bk.seedOf(p ? p.y + "-" + p.m + "-" + p.d : "", today(), "v2:" + m.intent) });
      var f = a && Mt.fillBubbles(a, Bk.slotsOf(sheet));
      if (!f || !Ck.check(f.bubbles.concat(f.ask ? [f.ask.q].concat(f.ask.chips) : []).join("\n"), sheet).ok) return null;
      return f;
    }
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

    /** H3 (owner entries 225 + 226): the optional AI classifier safety net (hoochat-aiclass.js, injected as o.aiclass; off / absent = the rules path
     *  below, unchanged). The rules' crisis check comes first and the AI is never asked about a crisis the rules already see. Then
     *  crisis = OR(AI, rules) -> the crisis panel; AI distress -> the fixed distress answer + panel; AI down + a heavy cue -> the normal answer with
     *  the help panel added; the AI's intent only helps when the matcher is unsure (askRules hint). Answers always come from our bank.
     *  @param {string} question @param {{chip?: string, intent?: string, topic?: string}} [opt] @returns {Promise<any>} */
    function ask(question, opt) {
      var ai = o.aiclass, text = String(question == null ? "" : question).trim();
      // H7 fail-safe: with the AI off / failed / timed out / over its cap the rules run alone, and they use H4's level-3 wide net (any single heavy cue)
      var wide = function () { return Object.assign({}, opt, { crisisLevel: Math.max(3, opt && opt.crisisLevel || 0) }); };
      if (!ai || typeof ai.enabled !== "function") return askRules(question, opt, null);
      if (!ai.enabled() || !text) return askRules(question, text ? wide() : opt, null);
      var c = crisis(text);
      if (c !== false || Tp.classify(text, opt).kind === "crisis") return askRules(question, opt, null);
      return Promise.resolve(ai.verdict(text, { prior: convo ? convo.intent : null })).then(function (/** @type {any} */ v) {
        if (v && v.crisis === true) return { type: "crisis", panel: true, by: "ai" };
        if (v && v.distress === true) {
          return { type: "answer", source: "fixed", kind: "distress", cls: { kind: "distress" }, panel: true, layout: parseLayout(Mk.fixed("distress", lang)),
            quote: { cost: 0, why: "offtopic", key: "q.off", label: I.t("q.off", lang) } };
        }
        if (v && v.source === "rules" && v.fail) return askRules(question, wide(), null).then(function (/** @type {any} */ r) {
          if (v.helpline === true && r && r.type !== "crisis") r.panel = true;
          return r;
        });
        return askRules(question, opt, v && v.intent ? v.intent : null).then(function (/** @type {any} */ r) {
          if (v && v.helpline === true && r && r.type !== "crisis") r.panel = true;
          return r;
        });
      }, function () { return askRules(question, wide(), null); });
    }

    /** @param {string} question @param {{chip?: string, intent?: string, topic?: string}} [opt] @param {string|null} [hint] the AI's intent id @returns {Promise<any>} */
    function askRules(question, opt, hint) {
      var text = String(question == null ? "" : question).trim();
      if (!text) return Promise.resolve({ type: "blocked", why: "empty" });
      var c = crisis(text);
      if (c === null) return Promise.resolve({ type: "blocked", why: "crisis-net", message: I.t("net", lang) });
      if (c === true) return Promise.resolve({ type: "crisis", panel: true });
      var cls = Tp.classify(text, opt);
      var free = { cost: 0, why: "offtopic", key: "q.off", label: I.t("q.off", lang) };
      // S39 (owner entry 157, parked 122 (2)): "nothing to live for / 生不如死 ..." get the crisis reply (help panel, the chat stays open)
      if (cls.kind === "crisis") return Promise.resolve({ type: "crisis", panel: true });
      if (cls.kind === "distress") {
        return Promise.resolve({ type: "answer", source: "fixed", kind: cls.kind, cls: cls, panel: true, layout: parseLayout(Mk.fixed("distress", lang)), quote: free });
      }
      // S39: harm to others / lifespan questions: the bank's care intent (no birth data, no credit, no fortune), else the fixed distress
      // answer + help panel; never the matcher, never a provider
      if (cls.kind === "care") {
        var cix = v2index(), cit = cix && cix.intents[cls.care];
        return Promise.resolve(careAnswer(cit && cit.care === true && cit.sensitive === true ? cix : null, cit || { id: cls.care }, cls, free));
      }
      if (cls.kind === "aiq") {
        return Promise.resolve({ type: "answer", source: "fixed", kind: cls.kind, cls: cls, layout: parseLayout(Mk.aiq(lang, provider().id === "ai")), quote: free });
      }
      // S31 (owner entry 148): lottery / betting (classify: market + gamble) -> the gambling care answer of the v2 bank, else the fixed
      // gambling decline; never the stock-market refusal, never a provider, never charged (tests/unit/hoochat-s31b-1215.test.js)
      if (cls.kind === "market" && cls.gamble === true) {
        var gix = Mt && typeof Mt.gambleCare === "function" ? v2index() : null, git = gix ? Mt.gambleCare(gix) : null;
        return Promise.resolve(git ? careAnswer(gix, git, cls, free) : gambleFixed(cls, free));
      }
      // v2: the on-device matcher for chart questions (only with a v2 bank); the context is taken and given back only by a v2 answer
      var ix = cls.kind === "chart" ? v2index(Mt && typeof Mt.langOfText === "function" ? Mt.langOfText(text, lang) : lang) : null, mres = null, ctx = convo;
      convo = null;
      // S39: a tapped TOPIC chip of the ask-back: that topic's intents as chips (best first for the question that was asked back)
      if (ix && opt && typeof opt.topic === "string" && ix.topics[opt.topic] && !opt.intent) {
        var held = pending && now() - pending.at <= 30 * 60 * 1000 ? pending.text : null;
        convo = ctx;
        var tchips = Mt.topicIntents(ix, opt.topic, held);
        if (tchips.length) return Promise.resolve({ type: "clarify", mode: "intents", source: "v2", kind: cls.kind, cls: cls, question: I.t("m.pick", lang), chips: tchips, quote: free });
      }
      pending = null;
      if (ix) {
        mres = Mt.match(ix, text, { ctx: ctx, intent: opt && opt.intent, now: now() });
        if (opt && opt.chip && mres.action !== "answer") mres = null; // an old chip keeps its own path
        // H3: the AI's intent, only when the matcher found nothing; the EN / ZH parking below still applies (no opt.intent is set)
        if (hint && mres && mres.action === "none" && !(opt && opt.chip) && ix.intents[hint]) {
          var viaAi = Mt.match(ix, text, { ctx: ctx, intent: hint, now: now() });
          if (viaAi && viaAi.action === "answer") mres = viaAi;
        }
        // S39h (owner item 148, docs 11c): EN / ZH answers parked: a question without Thai letters, or any question on an English /
        // Chinese page (main asked those back), never takes a bank answer from the matcher (the ask-back / clarify chips at most); a
        // tapped intent chip keeps its answer. Thai questions on a Thai page: unchanged
        if (mres && mres.action === "answer" && !EN_ZH_ANSWER && (!THAI_LETTER.test(text) || lang !== "th") && !(opt && opt.intent)) {
          mres = { action: "none", topic: mres.topic, band: "parked" };
        }
        if (tele && mres) tele.log({ topic: mres.topic || cls.topic, intent: mres.intent || "none", matched: mres.action === "answer", band: mres.band });
        // S39 (owner entry 157: bank + smart fallback): not confident and no intent to offer -> the friendly ask-back with topic chips;
        // the question is kept in memory only (30 minutes) to rank the next chips. The old path (and, once the owner switches it on,
        // the AI) stays the fallback only while the owner's AI switch is on
        if (mres && mres.action === "none" && !(opt && opt.chip) && provider().id !== "ai") {
          convo = ctx;
          pending = { text: text, at: now() };
          return Promise.resolve({ type: "clarify", mode: "topics", source: "v2", kind: cls.kind, cls: cls, question: I.t("m.topics", lang), chips: Mt.askBack(ix, text), quote: free });
        }
        if (mres && mres.action === "clarify") {
          convo = ctx;
          return Promise.resolve({ type: "clarify", source: "v2", kind: cls.kind, cls: cls, question: I.t("m.clarify", lang), chips: mres.clarify.chips, quote: free });
        }
        // care intents first: no birth data, no credit, no context kept (a follow-up never repeats them)
        if (mres && mres.action === "answer" && ix.intents[mres.intent].care) return Promise.resolve(careAnswer(ix, ix.intents[mres.intent], cls, free));
        if (mres && mres.action === "answer") cls = Object.assign({}, cls, { topic: mres.legacy || cls.topic, month: mres.month, matched: true, intent: mres.intent });
        else mres = null;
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
      // v2 answer bubbles for a matched intent (else the old path below)
      var vb = mres ? v2Answer(ix, mres, sheet, profile) : null;
      if (vb) {
        var vs = credit.settle(q, day, true), topicDef = ix.topics[mres.topic];
        var vl = { cat: topicDef ? topicDef.label[lang] || topicDef.label.th : "", title: "", key: vb.bubbles[0], paras: vb.bubbles.slice(1), tryThis: "", end: "",
          bubbles: vb.bubbles, ask: vb.ask };
        convo = { intent: mres.intent, month: mres.month, at: now() };
        var vr = { type: "answer", source: "v2", intent: mres.intent, kind: cls.kind, cls: cls, layout: vl, quote: qd, settle: vs, refunded: vs.refunded,
          used: I.t("a.used", lang, { date: I.fmtDate(sheet.birth.iso, lang) }), chips: vb.ask ? [] : chips() };
        return Promise.resolve(vr);
      }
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

    return { ask: ask, quote: quote, crisis: crisis, store: store, credit: credit, provider: provider, lang: lang, cacheKeys: function () { return Object.keys(cache); },
      context: function () { return convo ? { intent: convo.intent, month: convo.month } : null; } };
  }

  var api = { create: create, cacheKey: cacheKey, parseLayout: parseLayout, aiProvider: aiProvider, pickProvider: pickProvider, localIso: localIso };
  if (isNode) module.exports = api; else root.LQHooCore = api;
})(typeof window !== "undefined" ? window : globalThis);
