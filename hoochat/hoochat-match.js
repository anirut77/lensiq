/* hoochat/hoochat-match.js — the ON-DEVICE matcher of หมอฮู้ (owner entry 146 item 2; schema: docs/HOOCHAT-BANK-V2.md). Pure; no DOM, no
 * network, no model. It reads a v2 bank (topics, intents with phrasings and keywords, answers as 2-4 bubbles + an optional ask-back
 * question with chips) and, for one chart question, says: answer intent X (with the month), ask ONE clarifying question with 2-3
 * chips, or "none" (the old path stays the fallback: the 900-row bank, the mock / AI, the safe answer).
 *   1. normalize(): NFKC, hidden characters, case, laughter, spaces / punctuation, letters repeated 3+ times, ๆ, the address
 *      (หมอ / หมอฮู้), polite particles at the end, common typos, a small slang list, question tails (มั้ย / ป่ะ / รึเปล่า -> ไหม,
 *      ยังไง -> อย่างไร). ไม่ (not) is never touched.
 *   2. score per intent: character 2- and 3-gram similarity (idf-weighted Dice and phrasing cover, tone marks and month words left
 *      out) against every phrasing, raised by an intent keyword and a little by a topic keyword.
 *   3. context: a follow-up ("แล้ว…ล่ะ", "what about…", "那…呢") keeps the last intent (and moves the month: "แล้วเดือนหน้าล่ะ") or
 *      switches topic and keeps the month ("แล้วการเงินล่ะ"). The context lives in the core's memory only. S33: with NO context, a
 *      whole question that only ENDS like a follow-up ("…จะได้ไหม แล้วปีหน้าล่ะ", "…那明年呢") is matched on its question part.
 *   4. decision: answer only at high confidence with a clear margin (stricter for intents flagged sensitive); otherwise ONE
 *      clarifying question with the best 2-3 intents as chips; otherwise none. Never a guess.
 * The crisis net and the existing kinds (market / health / distress / aiq / knowledge / belief: hoochat-topic.js) come FIRST, in the
 * core and in route() below; a v2 bank can never answer them. v2 answer text follows the SAME rules as hoochat-bank.js (each bubble is
 * checked by its validateRow / validateReply, rule #7 included), so those rules stay in one place.
 * S29: answer status "needs-expert-review" (dev mode only, like a draft); intents may be care / panel (see hoochat-core.js); evaluate()
 * takes an accept list per row and gives detail rows (ids only).
 * S36b: a keyword counts only from a Thai syllable start; two named topics need a 0.06 margin when the top was named by its own
 *   keyword and nothing sensitive is involved, else 0.15 as before (tests/unit/hoochat-s36b-1215.test.js).
 * S39 (owner entry 157, bank + smart fallback): an answer also needs the top intent to be the best by its phrasings alone (keyword and
 *   phrasings agree), else ONE clarifying question with both; route() takes the crisis phrases and the care frames of hoochat-topic.js;
 *   askBack() / topicIntents() give the topic chips of the friendly ask-back; evaluate() reports the bank's precision when it answers
 *   and the share asked back (tests/unit/hoochat-s39b-1216.test.js).
 * Tests: tests/unit/hoochat-s28b-1214.test.js (M1-M7, E1), tests/unit/hoochat-s29-1214.test.js (M8). Measuring: tools/hoochat-eval.mjs. */
(function (root) {
  "use strict";
  var isNode = typeof module !== "undefined" && module.exports && typeof require === "function";
  var BK = function () { return root.LQHooBank || (isNode ? require("./hoochat-bank.js") : null); };

  /** decision thresholds (set with leave-one-out on the bank's own phrasings, never on a testset) */
  var THRESHOLDS = { answer: 0.20, margin: 0.03, clarify: 0.15, sensitive: { answer: 0.35, margin: 0.10 }, chipMin: 0.08, multiMargin: 0.06, multiMarginSensitive: 0.15 };
  var KW_LIFT = 0.55, TOPIC_LIFT = 0.10, SIM_DICE = 0.5;
  /** S29: the phrasing score mixes the intent CENTROID (cosine of idf-weighted word + character features over all its phrasings) with
   *  the best single phrasing; set with leave-one-out on the real bank's own phrasings (never on a testset) */
  var MIX = { centroid: 1, best: 0, kw: KW_LIFT, topic: TOPIC_LIFT };
  var CTX_MS = 30 * 60 * 1000;

  var HIDDEN = /[\u0000-\u001F\u007F-\u009F\u00AD\u061C\u180E\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]|\u034F/g;
  var MARKS = /[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/;
  var TONES = /[\u0E48-\u0E4B]/g;
  /** English word-level slang (before spaces go) */
  var EN_WORDS = [[/\bu\b/g, "you"], [/\bur\b/g, "your"], [/\bbf\b/g, "boyfriend"], [/\bgf\b/g, "girlfriend"], [/\bpls\b|\bplz\b/g, ""], [/\bwanna\b/g, "want to"]];
  /** address words, with a particle right after them */
  var ADDRESS = /(?:หมอฮู้|หมอ|masterhoo|胡大师)(?:ครับ|คับ|ค่ะ|คะ|ค่า|จ้า|จ๋า|ขา)?/g;
  /** common typos and a small slang list (substring maps on the spaceless text; order matters) */
  var MAPS = [
    [/ความลัก/g, "ความรัก"], [/การเงิล/g, "การเงิน"], [/เงิล/g, "เงิน"], [/อาชีบ/g, "อาชีพ"], [/สุขภาบ/g, "สุขภาพ"], [/เปน/g, "เป็น"],
    [/มหาลัย|มหาลัล/g, "มหาวิทยาลัย"], [/เนื้อคู๋/g, "เนื้อคู่"], [/แฟร(?=[^\u0E31-\u0E3A\u0E47-\u0E4E]|$)/g, "แฟน"],
    [/ตังค์|ตังส์/g, "เงิน"], [/ตัง(?![\u0E31-\u0E3A\u0E47-\u0E4E])/g, "เงิน"], [/บอส|เจ้านาย|หัวหน้างาน/g, "หัวหน้า"], [/งานการ/g, "งาน"],
    [/เดือนถัดไป|เดือนต่อไป/g, "เดือนหน้า"], [/ซิงเกิ้ล|ซิงเกิล/g, "โสด"],
    [/เมื่อไร่|เมื่อไหร(?!\u0E48)|เมื่อไร(?!\u0E48)/g, "เมื่อไหร่"],
    [/ยังไง|ยังงัย|อย่างงัย|ยังไร/g, "อย่างไร"], [/เป็นไง|เป็นงัย/g, "เป็นอย่างไร"], [/ทำไง|ทำงัย/g, "ทำอย่างไร"],
    [/รึเปล่า|หรือเปล่า|รึป่าว|หรือป่าว|หรือไม่|มั้ย|มั๊ย|ไม๊|ป่ะ|ป่าว/g, "ไหม"], [/(?:เปล่า|ปะ)$/g, "ไหม"]
  ];
  /** polite particles and fillers, stripped from the END (repeatedly) */
  var TAILS = ["ครับผม", "คร้าบ", "ครับ", "คับ", "ค่ะ", "คะ", "ค่า", "ขา", "จ้า", "จ้ะ", "จ๊ะ", "จ๋า", "ฮะ", "งับ", "เนอะ", "น้า", "นะ", "หน่อย", "บ้าง",
    "ล่ะ", "หละ", "ละ", "อ่ะ", "อะ", "สักที", "เลย", "ด้วย"];
  /** words that END in a tail but are not one */
  var KEEP_END = ["หน้า", "เยอะ", "ชนะ", "และ", "แต่ละ", "กะละ"];
  var TIME = /เดือนนี้|เดือนหน้า|ช่วงนี้|nextmonth|thismonth|recently|这个月|下个月|下月|本月|最近/g;
  var FOLLOW_RAW = /^\s*(?:แล้ว|และ|ส่วน)|(?:ล่ะ|หละ)\s*(?:คะ|ครับ|ค่ะ|คับ|จ๊ะ|นะ)?[\s?？!.]*$|^\s*(?:and|what about|how about)\b|^\s*(?:那|还有)|呢\s*[?？]?\s*$/i;
  var FOLLOW_HEAD = /^(?:แล้วก็|แล้ว|และ|ส่วน|เรื่อง|ด้าน|andwhatabout|whatabout|howabout|and|那么|那|还有)+/;

  var str = function (v) { return typeof v === "string" ? v : ""; };
  var has = function (o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); };

  /** the comparable form of a message (spaceless) @param {any} s @returns {string} */
  function normalize(s) {
    var t = String(s == null ? "" : s).normalize("NFKC").replace(HIDDEN, "").toLowerCase();
    EN_WORDS.forEach(function (m) { t = t.replace(m[0], m[1]); });
    t = t.replace(/5{3,}|๕{3,}|ถ{3,}|\b(?:lol|ha(?:ha)+|hehe+)\b|哈{2,}/g, "");
    t = t.replace(/[^\p{L}\p{N}\p{M}]+/gu, "");
    var one = function (_m, c) { return c; };
    t = t.replace(/(.)\1{2,}/g, one).replace(/([\u0E31\u0E34-\u0E3A\u0E47-\u0E4E])\1+/g, one).replace(/ๆ/g, "");
    t = t.replace(ADDRESS, "");
    for (var pass = 0; pass < 4; pass++) {
      var before = t;
      MAPS.forEach(function (m) { t = t.replace(m[0], m[1]); });
      var cut = true;
      while (cut) {
        cut = false;
        if (KEEP_END.some(function (k) { return t.slice(-k.length) === k; })) break;
        for (var i = 0; i < TAILS.length; i++) {
          var p = TAILS[i];
          if (t.length > p.length && t.slice(-p.length) === p) { t = t.slice(0, -p.length); cut = true; break; }
        }
      }
      if (t === before) break;
    }
    return t;
  }
  /** the month asked about: 1 = next month, 0 = this month, null = not said @param {string} n a normalized text */
  function monthOf(n) {
    if (/เดือนหน้า|nextmonth|下个月|下月/.test(n)) return 1;
    if (/เดือนนี้|thismonth|这个月|本月/.test(n)) return 0;
    return null;
  }
  /** a follow-up to the last answer ("แล้วเดือนหน้าล่ะ") @param {string} raw */
  var isFollowUp = function (raw) { return FOLLOW_RAW.test(String(raw == null ? "" : raw).normalize("NFKC").replace(HIDDEN, "")); };
  // S33 (owner entries 116 / 148, MISSES note A): a WHOLE question that only ENDS like a follow-up ("…ได้ไหม แล้วปีหน้าล่ะ", "…呢")
  var FOLLOW_START = /^\s*(?:แล้ว|และ|ส่วน)|^\s*(?:and|what about|how about)\b|^\s*(?:那|还有)/i;
  var TAIL_CLAUSE = /(?:\s*(?:แล้ว|ส่วน)(?:ก็)?\S{0,16}?(?:ล่ะ|หละ)|[\s,，、。？?]*那[^\s,，、。？?]{0,12}呢)\s*(?:คะ|ครับ|ค่ะ|คับ|จ๊ะ|นะ)?[\s?？!.]*$/;
  var HEAD_MIN = 6;
  /** the question part of a message that ends with a follow-up tail and does not START as one, or null (a bare follow-up such as
   *  "แล้วเดือนหน้าล่ะ" / "แล้วการเงินล่ะ", or too little left: at least HEAD_MIN letters besides month words). Used only when there is no
   *  context (with context the follow-up rules apply unchanged). @param {string} raw */
  function questionHead(raw) {
    var t = String(raw == null ? "" : raw).normalize("NFKC").replace(HIDDEN, "");
    if (FOLLOW_START.test(t)) return null;
    var head = normalize(t.replace(TAIL_CLAUSE, ""));
    return head.replace(TIME, "").length >= HEAD_MIN ? head : null;
  }

  /** grams of a normalized text: tone marks and month words left out; 2- and 3-grams @param {string} n */
  function grams(n) {
    var s = n.replace(TIME, "").replace(TONES, ""), out = {};
    if (!s) return out;
    if (s.length < 2) { out[s] = 1; return out; }
    for (var k = 2; k <= 3; k++) for (var i = 0; i + k <= s.length; i++) out[s.slice(i, i + k)] = 1;
    return out;
  }

  /** Thai / Latin words of a normalized text (Intl.Segmenter when the browser has it; otherwise none and the characters carry it)
   *  @param {string} n @returns {Object<string, number>} */
  var SEG = (function () { try { return typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter("th", { granularity: "word" }) : null; } catch (e) { return null; } })();
  function words(n) {
    var out = {}, s = n.replace(TIME, "").replace(TONES, "");
    if (!SEG || !s) return out;
    var it = SEG.segment(s)[Symbol.iterator](), x;
    while (!(x = it.next()).done) if (x.value.isWordLike && x.value.segment.length >= 2) out["\u0001" + x.value.segment] = 1;
    return out;
  }
  /** the features of a normalized text: character 2- and 3-grams + words @param {string} n */
  function feats(n) { return Object.assign(grams(n), words(n)); }

  // ---- the v2 bank ----
  var ID_RE = /^[a-z0-9][a-z0-9_-]{0,31}(?:\.[a-z0-9][a-z0-9_-]{0,31}){0,2}$/;
  var LANGS = ["th", "en", "zh"];
  /** answer status: customers only ever get "approved"; "needs-expert-review" (S29: the sensitive rewrites) is shown like a draft, dev mode only */
  var STATUS = ["draft", "needs-expert-review", "approved"];
  var labelOk = function (l) { return !!l && typeof l === "object" && LANGS.every(function (x) { return typeof l[x] === "string" && l[x].trim() && l[x].length <= 40; }); };
  var listOk = function (a, max) { return Array.isArray(a) && a.length <= max && a.every(function (x) { return typeof x === "string" && x.trim() && x.length <= 80; }); };

  /** problems of one v2 answer (empty = valid); the text rules are hoochat-bank.js's own @param {any} a @returns {string[]} */
  function validateAnswer(a) {
    var e = [], B = BK();
    if (!a || typeof a !== "object") return ["not an object"];
    var ok = ["type", "id", "intent", "lang", "element", "state", "variant", "status", "bubbles", "ask"];
    Object.keys(a).forEach(function (k) { if (ok.indexOf(k) < 0) e.push("unknown field: " + k); });
    if (!ID_RE.test(str(a.intent))) e.push("intent");
    if (LANGS.indexOf(a.lang) < 0) e.push("lang");
    if (B.ELEMENTS.indexOf(a.element) < 0) e.push("element");
    if (B.STATES.indexOf(a.state) < 0) e.push("state");
    if (!(Number.isInteger(a.variant) && a.variant >= 0 && a.variant <= 99)) e.push("variant");
    if (STATUS.indexOf(a.status) < 0) e.push("status: " + STATUS.join(" | "));
    if (!Array.isArray(a.bubbles) || a.bubbles.length < 2 || a.bubbles.length > 4) e.push("bubbles: 2-4");
    else a.bubbles.forEach(function (b, i) {
      if (typeof b !== "string" || !b.trim()) { e.push("bubble " + (i + 1) + ": empty"); return; }
      // one bubble = the key sentence of a bank row; the filler parts are plain and pass every rule
      var row = { id: "v2", lang: a.lang, kind: "chart", topic: "general", element: "any", state: "any", variant: 0, title: "ok", key: b,
        paras: ["ok", "ok"], try: "ok", end: "ok", status: "draft" };
      B.validateRow(row).forEach(function (p) { e.push("bubble " + (i + 1) + ": " + p.replace("key too long", "too long")); });
    });
    if ("ask" in a) {
      var q = a.ask;
      if (!q || typeof q !== "object" || typeof q.q !== "string" || !q.q.trim() || q.q.length > 120) e.push("ask: {q, chips}");
      else {
        var chips = Array.isArray(q.chips) ? q.chips : [];
        B.validateReply({ lang: a.lang, case: "unclear", kind: "unclear", variant: 0, status: "draft", text: q.q, chips: chips })
          .forEach(function (p) { e.push("ask: " + p); });
      }
    }
    return e;
  }

  /**
   * Parse v2 bank text (JSONL; one or more files). Records: {type: "topic" | "intent" | "answer", ...} (docs/HOOCHAT-BANK-V2.md).
   * @param {string|string[]} text @returns {{topics: any[], intents: any[], answers: any[], errors: {line: number, file: number, id: any, problems: string[]}[]}}
   */
  function parseBank(text) {
    var B = BK(), topics = [], intents = [], answers = [], errors = [], seen = {};
    (Array.isArray(text) ? text : [text]).forEach(function (t, file) {
      String(t == null ? "" : t).split(/\r?\n/).forEach(function (line, i) {
        if (!line.trim()) return;
        var r, p = [];
        try { r = JSON.parse(line); } catch (x) { errors.push({ line: i + 1, file: file, id: null, problems: ["not JSON"] }); return; }
        if (!r || typeof r !== "object") p.push("not an object");
        else if (r.type === "topic") {
          if (!ID_RE.test(str(r.id)) || str(r.id).indexOf(".") >= 0) p.push("id");
          if (!labelOk(r.label)) p.push("label: th / en / zh, up to 40 characters");
          if ("legacy" in r && B.TOPICS.indexOf(r.legacy) < 0) p.push("legacy: one of " + B.TOPICS.join(" | "));
          if ("keywords" in r && !listOk(r.keywords, 40)) p.push("keywords");
          if (!p.length) { if (seen["t:" + r.id]) p.push("duplicate topic"); seen["t:" + r.id] = 1; }
          if (!p.length) topics.push({ id: r.id, label: r.label, legacy: r.legacy || "general", keywords: r.keywords || [] });
        } else if (r.type === "intent") {
          if (!ID_RE.test(str(r.id))) p.push("id");
          if (!ID_RE.test(str(r.topic))) p.push("topic");
          if (!labelOk(r.label)) p.push("label: th / en / zh, up to 40 characters");
          if ("sensitive" in r && typeof r.sensitive !== "boolean") p.push("sensitive: true | false");
          if ("care" in r && typeof r.care !== "boolean") p.push("care: true | false");
          if ("panel" in r && (typeof r.panel !== "boolean" || (r.panel && r.care !== true))) p.push("panel: true | false, care intents only");
          if ("keywords" in r && !listOk(r.keywords, 40)) p.push("keywords");
          ["phrasings", "phrasings_en", "phrasings_zh"].forEach(function (k) { if (k in r && !listOk(r[k], 200)) p.push(k); });
          if (!(Array.isArray(r.phrasings) && r.phrasings.length) && !(r.phrasings_en || []).length && !(r.phrasings_zh || []).length) p.push("no phrasings");
          if (!p.length) { if (seen["i:" + r.id]) p.push("duplicate intent"); seen["i:" + r.id] = 1; }
          if (!p.length) intents.push({ id: r.id, topic: r.topic, label: r.label, sensitive: r.sensitive === true, care: r.care === true, panel: r.panel === true,
            keywords: r.keywords || [],
            phrasings: { th: r.phrasings || [], en: r.phrasings_en || [], zh: r.phrasings_zh || [] } });
        } else if (r.type === "answer") {
          p = validateAnswer(r);
          var k = [r.intent, r.lang, r.element, r.state, r.variant].join("|");
          if (!p.length) { if (seen["a:" + k]) p.push("duplicate answer " + k); seen["a:" + k] = 1; }
          if (!p.length) answers.push(r);
        } else p.push("type: topic | intent | answer");
        if (p.length) errors.push({ line: i + 1, file: file, id: r && (r.id || r.intent) || null, problems: p });
      });
    });
    // links: an intent's topic and an answer's intent must exist
    var tIds = topics.map(function (t) { return t.id; });
    intents = intents.filter(function (x) { if (tIds.indexOf(x.topic) >= 0) return true; errors.push({ line: 0, file: -1, id: x.id, problems: ["unknown topic " + x.topic] }); return false; });
    var iIds = intents.map(function (x) { return x.id; });
    answers = answers.filter(function (a) { if (iIds.indexOf(a.intent) >= 0) return true; errors.push({ line: 0, file: -1, id: a.intent, problems: ["unknown intent " + a.intent] }); return false; });
    // a care intent (S29: answered without birth data) takes no slot
    var careIds = intents.filter(function (x) { return x.care; }).map(function (x) { return x.id; });
    answers = answers.filter(function (a) {
      if (careIds.indexOf(a.intent) < 0 || !/\{[a-z_]+\}/.test(a.bubbles.concat(a.ask ? [a.ask.q].concat(a.ask.chips || []) : []).join(" "))) return true;
      errors.push({ line: 0, file: -1, id: a.intent, problems: ["slot in a care intent's answer"] }); return false;
    });
    return { topics: topics, intents: intents, answers: answers, errors: errors };
  }

  /** the matching index of a parsed bank for one language @param {{topics: any[], intents: any[], answers: any[]}} bank @param {{lang?: string}} [o] */
  function buildIndex(bank, o) {
    var lang = LANGS.indexOf(o && o.lang) >= 0 ? o.lang : "th";
    var ix = { lang: lang, topics: {}, intents: {}, answers: {}, idf: {}, unseen: 0, list: [] };
    (bank.topics || []).forEach(function (t) { ix.topics[t.id] = { id: t.id, label: t.label, legacy: t.legacy, kw: (t.keywords || []).map(normalize).filter(Boolean) }; });
    var df = {};
    (bank.intents || []).forEach(function (x) {
      if (!ix.topics[x.topic]) return;
      var ph = (x.phrasings[lang] || []).map(function (p) { var n = normalize(p); return { n: n, g: feats(n) }; }).filter(function (p) { return p.n; });
      var it = { id: x.id, topic: x.topic, label: x.label, sensitive: x.sensitive === true, care: x.care === true, panel: x.panel === true, legacy: ix.topics[x.topic].legacy,
        kw: (x.keywords || []).map(normalize).filter(Boolean), ph: ph };
      var seen = {};
      ph.forEach(function (p) { Object.keys(p.g).forEach(function (g) { if (!seen[g]) { seen[g] = 1; df[g] = (df[g] || 0) + 1; } }); });
      ix.intents[x.id] = it; ix.list.push(it);
    });
    var N = Math.max(1, ix.list.length);
    Object.keys(df).forEach(function (g) { ix.idf[g] = Math.log(1 + N / df[g]); });
    ix.unseen = Math.log(1 + N);
    (bank.answers || []).forEach(function (a) { if (a.lang === lang && ix.intents[a.intent]) (ix.answers[a.intent] = ix.answers[a.intent] || []).push(a); });
    return ix;
  }

  /** idf-weighted similarity of a query to one phrasing: (Dice + phrasing cover) / 2 @param {any} ix @param {Object<string, number>} q @param {Object<string, number>} p */
  function sim(ix, q, p) {
    var w = function (g) { return has(ix.idf, g) ? ix.idf[g] : ix.unseen; };
    var wq = 0, wp = 0, shared = 0;
    Object.keys(q).forEach(function (g) { wq += w(g); if (p[g]) shared += w(g); });
    Object.keys(p).forEach(function (g) { wp += w(g); });
    if (!wq || !wp) return 0;
    return SIM_DICE * (2 * shared / (wq + wp)) + (1 - SIM_DICE) * (shared / wp);
  }
  /** the unit idf vector of a feature set @param {any} ix @param {Object<string, number>} g */
  function unit(ix, g) {
    var v = {}, s = 0;
    Object.keys(g).forEach(function (k) { var w = has(ix.idf, k) ? ix.idf[k] : ix.unseen; v[k] = w; s += w * w; });
    s = Math.sqrt(s) || 1;
    Object.keys(v).forEach(function (k) { v[k] /= s; });
    return v;
  }
  /** cosine of a query unit vector with an intent's centroid (the normalized sum of its phrasings' unit vectors) @param {any} ix @param {any} it @param {any} qv */
  function centroidSim(ix, it, qv) {
    if (!it.cen) {
      var c = {}, s = 0;
      it.ph.forEach(function (p) { var v = unit(ix, p.g); Object.keys(v).forEach(function (k) { c[k] = (c[k] || 0) + v[k]; }); });
      Object.keys(c).forEach(function (k) { s += c[k] * c[k]; });
      s = Math.sqrt(s) || 1;
      Object.keys(c).forEach(function (k) { c[k] /= s; });
      it.cen = c; it.cenOf = it.ph.length;
    }
    var dot = 0;
    Object.keys(qv).forEach(function (k) { if (it.cen[k]) dot += qv[k] * it.cen[k]; });
    return dot;
  }
  // S36b (owner entry 155, parked 119): a keyword counts only from the start of a Thai syllable: a keyword that begins with a consonant
  // does not count where the text has a leading vowel (\u0E40-\u0E44) right before it, as that vowel belongs to the same syllable
  // ("ชื่อ" inside "เชื่อใจ"). Set with leave-one-out on the bank's own phrasings (never on a testset).
  var LEAD = /[\u0E40-\u0E44]/, THAI_CONS = /[\u0E01-\u0E2E]/;
  /** @param {string} n a normalized text @param {string} k a keyword @param {number} at where k starts in n */
  function wholeAt(n, k, at) { return !(at > 0 && THAI_CONS.test(k.charAt(0)) && LEAD.test(n.charAt(at - 1))); }
  /** every intent's score for a normalized text, best first @param {any} ix @param {string} n */
  function scoreAll(ix, n) {
    var q = feats(n), qv = unit(ix, q), topicHit = {};
    Object.keys(ix.topics).forEach(function (t) { if (ix.topics[t].kw.some(function (k) { return n.indexOf(k) >= 0; })) topicHit[t] = true; });
    // intent keyword spans; a hit lying wholly inside another intent's LONGER hit does not count ("ฤกษ์" inside "ฤกษ์แต่ง")
    var spans = [];
    ix.list.forEach(function (it) {
      it.kw.forEach(function (k) { for (var at = n.indexOf(k); at >= 0; at = n.indexOf(k, at + 1)) if (wholeAt(n, k, at)) spans.push({ id: it.id, a: at, b: at + k.length }); });
    });
    // S39 round 2: kwShadow = the kept hit holds another intent's shorter hit inside it ("ตายตัว" holds "ตาย", "เลิกทำธุรกิจ" holds
    // "ทำธุรกิจ"): the keyword itself already told the two apart; kwLen = the longest kept hit
    var kwOk = {}, kwLen = {}, kwShadow = {};
    spans.forEach(function (x) {
      var inside = spans.some(function (y) { return y.id !== x.id && y.b - y.a > x.b - x.a && y.a <= x.a && y.b >= x.b; });
      if (inside) return;
      kwOk[x.id] = true;
      kwLen[x.id] = Math.max(kwLen[x.id] || 0, x.b - x.a);
      if (spans.some(function (y) { return y.id !== x.id && y.b - y.a < x.b - x.a && y.a >= x.a && y.b <= x.b; })) kwShadow[x.id] = true;
    });
    var out = ix.list.map(function (it) {
      var s = 0;
      if (MIX.best > 0) it.ph.forEach(function (p) { var v = sim(ix, q, p.g); if (v > s) s = v; });
      if (it.cen && it.cenOf !== it.ph.length) it.cen = null; // the phrasings changed (leave-one-out)
      s = MIX.centroid * centroidSim(ix, it, qv) + MIX.best * s;
      var raw = s;
      var kw = kwOk[it.id] === true;
      var tk = ix.topics[it.topic].kw.some(function (k) { return n.indexOf(k) >= 0; });
      if (kw) { s += (1 - s) * MIX.kw; topicHit[it.topic] = true; }
      if (tk) s += (1 - s) * MIX.topic;
      return { intent: it.id, topic: it.topic, score: Math.round(Math.min(1, s) * 1000) / 1000, kw: kw, raw: Math.round(raw * 1000) / 1000, kwLen: kwLen[it.id] || 0, kwShadow: kwShadow[it.id] === true };
    });
    out.sort(function (a, b) { return b.score - a.score || (a.intent < b.intent ? -1 : 1); });
    return { list: out, topics: Object.keys(topicHit) };
  }

  var result = function (ix, action, it, extra) {
    var r = { action: action, intent: it ? it.id : null, topic: it ? it.topic : null, legacy: it ? it.legacy : null, sensitive: it ? it.sensitive : false,
      label: it ? it.label[ix.lang] || it.label.th : null, confidence: 0, band: "low", month: 0, candidates: [], followUp: false, clarify: null };
    return Object.assign(r, extra || {});
  };
  /** the decision on a scored list @param {any} ix @param {{list: any[], topics: string[]}} S @param {number} month */
  /* S39 round 2 (coordinator review of entry 157; set on the bank's own phrasings, leave-one-out, never on a testset):
   * tie   the phrasings best leads the next intent by less than this: not confident, asked back
   * lead  a keyword-made top the phrasings do not back is answered with the phrasings best instead when that best leads by at least
   *       this, lies in another topic (a short, generic keyword pulled the top across topics), is not sensitive, the top is not
   *       sensitive and its keyword is shorter than overrideLen (a long compound keyword is never overruled)
   *       (on the bank: such a phrasings best was right 109 of 120 times at a lead of 0.05 or more) */
  var GATE = { tie: 0.01, lead: 0.07, overrideLen: 10 };
  function decide(ix, S, month) {
    var T = THRESHOLDS, top = S.list[0], second = S.list[1];
    var cands = S.list.slice(0, 3).map(function (c) { return { intent: c.intent, score: c.score }; });
    if (!top) return result(ix, "none", null, { month: month });
    var it = ix.intents[top.intent], margin = top.score - (second ? second.score : 0);
    var need = it.sensitive ? T.sensitive : T;
    // a topic the person named (a keyword) wins over a look-alike of another topic: "ดวงการงาน" is never answered as money
    // S29: two or more topics named ("เรื่องเงินกับเรื่องแฟน"): answer only with a wide margin, else ask which one
    // S36b (owner entry 155, parked 119; leave-one-out on the bank): that margin is 0.06 when the top intent was named by its OWN keyword
    // and is not sensitive and no sensitive intent was named; otherwise 0.15 as before (a sensitive top, a sensitive intent named, or
    // topics named only by topic words: "เรื่องเงินกับเรื่องแฟน" is still asked back)
    var named = !S.topics.length || S.topics.indexOf(top.topic) >= 0;
    if (S.topics.length >= 2) {
      var wide = it.sensitive || !top.kw || S.list.some(function (c) { return c.kw && ix.intents[c.intent].sensitive; });
      need = { answer: need.answer, margin: Math.max(need.margin, wide ? T.multiMarginSensitive : T.multiMargin) };
    }
    // S39 (owner entry 157: the bank answers only when confident): the top intent must ALSO be the best by its phrasings alone (no keyword
    // lift). On the bank's own phrasings (leave-one-out) a keyword-made top that the phrasings do not back was right 3-30 % of the time,
    // an agreeing top 95-96 %. Round 2: a keyword that holds another intent's keyword inside it (kwShadow) counts as agreeing; a near tie
    // of the phrasings is asked back; a clear phrasings lead in another topic is answered (GATE above); every other disagreement is asked
    // back with both intents as chips (never a guess)
    var rawBest = S.list.reduce(function (b, c) { return c.raw > b.raw || (c.raw === b.raw && c.score > b.score) ? c : b; }, top);
    var raws = S.list.map(function (c) { return c.raw; }).sort(function (x, y) { return y - x; });
    var rawLead = raws[0] - (raws.length > 1 ? raws[1] : 0);
    var confident = named && top.score >= need.answer && margin >= need.margin;
    var agree = rawBest.intent === top.intent ? rawLead >= GATE.tie : top.kw && top.kwShadow;
    if (confident && agree) return result(ix, "answer", it, { confidence: top.score, band: "high", month: month, candidates: cands });
    if (confident) {
      var rb = ix.intents[rawBest.intent];
      if (rawBest.intent !== top.intent && rawLead >= GATE.lead && rawBest.topic !== top.topic && top.kwLen < GATE.overrideLen && !rb.sensitive && !it.sensitive &&
        rawBest.score >= need.answer)
        return result(ix, "answer", rb, { confidence: rawBest.score, band: "high", month: month, candidates: cands, byPhrasings: true });
      var two = [top].concat(S.list.filter(function (c) { return c.intent === rawBest.intent && c.intent !== top.intent; }),
        S.list.filter(function (c) { return c.intent !== top.intent && c.intent !== rawBest.intent; })).slice(0, 3);
      return result(ix, "clarify", null, { confidence: top.score, band: "mid", month: month, candidates: cands, disagree: true,
        clarify: { chips: two.map(function (c) { var x = ix.intents[c.intent]; return { label: x.label[ix.lang] || x.label.th, intent: x.id }; }) } });
    }
    // one clarifying question: the best intent of each topic named, else the best intents
    var picks = [];
    if (S.topics.length >= 2) S.topics.forEach(function (t) { var b = S.list.filter(function (c) { return c.topic === t; })[0]; if (b) picks.push(b); });
    else if (S.topics.length === 1) picks = S.list.filter(function (c) { return c.topic === S.topics[0]; }); // the named topic's intents
    else picks = S.list.filter(function (c) { return c.score >= Math.max(T.chipMin, top.score * 0.6); });
    picks.sort(function (a, b) { return b.score - a.score; });
    picks = picks.slice(0, 3);
    if ((top.score >= T.clarify || S.topics.length) && picks.length >= 2) {
      return result(ix, "clarify", null, { confidence: top.score, band: "mid", month: month, candidates: cands,
        clarify: { chips: picks.map(function (c) { var x = ix.intents[c.intent]; return { label: x.label[ix.lang] || x.label.th, intent: x.id }; }) } });
    }
    return result(ix, "none", null, { confidence: top.score, band: "low", month: month, candidates: cands });
  }

  /**
   * Match one chart question. o.ctx = {intent, month, at?} of the last v2 answer (memory only); o.intent = the intent of a tapped chip;
   * o.now = the clock (for the context age).
   * @param {any} ix @param {string} text @param {{ctx?: any, intent?: string, now?: number}} [o]
   */
  function match(ix, text, o) {
    o = o || {};
    var n = normalize(text), own = monthOf(n), ctx = o.ctx && has(ix.intents, o.ctx.intent) ? o.ctx : null;
    if (ctx && ctx.at != null && o.now != null && o.now - ctx.at > CTX_MS) ctx = null;
    var ctxMonth = ctx && (ctx.month === 1 || ctx.month === 0) ? ctx.month : 0;
    if (o.intent) {
      if (!has(ix.intents, o.intent)) return result(ix, "none", null, { month: own == null ? ctxMonth : own });
      return result(ix, "answer", ix.intents[o.intent], { confidence: 1, band: "chip", month: own == null ? ctxMonth : own });
    }
    if (!n) return result(ix, "none", null);
    if (isFollowUp(text)) {
      var rest = n.replace(TIME, "").replace(FOLLOW_HEAD, "");
      if (!ctx) {
        var head = questionHead(text), hm = head == null ? null : monthOf(head);
        if (head != null) return decide(ix, scoreAll(ix, head), hm != null ? hm : own == null ? 0 : own);
        return result(ix, "none", null, { month: own == null ? 0 : own, followUp: true });
      }
      var month = own == null ? ctxMonth : own;
      if (rest.length < 2) return result(ix, "answer", ix.intents[ctx.intent], { confidence: 1, band: "context", month: month, followUp: true });
      var R = decide(ix, scoreAll(ix, rest), month);
      R.followUp = true;
      return R;
    }
    return decide(ix, scoreAll(ix, n), own == null ? 0 : own);
  }

  /** S31 (owner entry 148): the care intent that answers lottery / betting questions (classify(): market + gamble), or null.
   *  A care, sensitive intent with this id; no other intent is ever used for them. @param {any} ix */
  var GAMBLE_CARE = "sensitive.gambling_guarantee";
  function gambleCare(ix) { var it = ix && ix.intents && ix.intents[GAMBLE_CARE]; return it && it.care === true && it.sensitive === true ? it : null; }
  /**
   * The whole on-device route, in the core's order: crisis net first, then the existing kinds, then the v2 match. Used by the
   * evaluation (the core runs the same steps itself).
   * @param {any} ix @param {string} text @param {{ctx?: any, classify: Function, crisis: Function}} deps
   */
  function route(ix, text, deps) {
    if (!deps || typeof deps.crisis !== "function" || typeof deps.classify !== "function") throw new Error("route: crisis and classify are required");
    if (deps.crisis(text)) return { kind: "crisis", action: "crisis", intent: "@crisis", month: 0 };
    var cls = deps.classify(text);
    // S39: crisis phrases (the crisis reply) and the care frames (harm to others, lifespan: the bank's care intent, else the fixed distress answer)
    if (cls.kind === "crisis") return { kind: "crisis", action: "crisis", intent: "@crisis", month: 0 };
    if (cls.kind === "care") {
      var ci = ix && ix.intents && ix.intents[cls.care];
      return ci && ci.care === true && ci.sensitive === true ? { kind: "care", action: "fixed", intent: ci.id, month: 0, care: true } : { kind: "care", action: "fixed", intent: "@distress", month: 0 };
    }
    // S31: a lottery / betting question (classify: market + gamble) takes the gambling CARE intent when the bank has it, else the fixed decline
    if (cls.kind === "market" && cls.gamble === true) {
      var g = gambleCare(ix);
      return g ? { kind: "market", action: "fixed", intent: g.id, month: 0, care: true } : { kind: "market", action: "fixed", intent: "@market", month: 0 };
    }
    if (cls.kind !== "chart") return { kind: cls.kind, action: "fixed", intent: "@" + cls.kind, month: cls.month || 0 };
    return Object.assign({ kind: "chart" }, match(ix, text, { ctx: deps.ctx }));
  }

  /** S39 (owner entry 157): the friendly ask-back when the bank is not confident. Topics never offered: the care topic and "meta". */
  var ASK_SKIP = ["sensitive", "meta"];
  var ASK_DEFAULT = ["love", "work", "money", "health", "family", "study"];
  /**
   * Up to n (default 4) topic chips for a question the bank could not answer with confidence: the topics of the best-scoring ordinary
   * intents first, then the usual topics. A chip carries its topic id; tapping it asks back once more with that topic's intents.
   * @param {any} ix @param {string|null} text @param {{n?: number}} [o] @returns {{label: string, topic: string}[]}
   */
  function askBack(ix, text, o) {
    var n = (o && o.n) || 4, out = [];
    var ok = function (t) { return ix.topics[t] && ASK_SKIP.indexOf(t) < 0 && out.indexOf(t) < 0; };
    var norm = text ? normalize(text) : "";
    if (norm) scoreAll(ix, norm).list.forEach(function (c) { var it = ix.intents[c.intent]; if (out.length < n && c.score > 0 && !it.care && !it.sensitive && ok(c.topic)) out.push(c.topic); });
    ASK_DEFAULT.concat(Object.keys(ix.topics)).forEach(function (t) { if (out.length < n && ok(t)) out.push(t); });
    return out.map(function (t) { var d = ix.topics[t]; return { label: d.label[ix.lang] || d.label.th, topic: t }; });
  }
  /**
   * The intents of one topic as chips (best first for the question, if any; never a care / sensitive intent), up to n (default 4).
   * @param {any} ix @param {string} topic @param {string|null} text @param {{n?: number}} [o] @returns {{label: string, intent: string}[]}
   */
  function topicIntents(ix, topic, text, o) {
    var n = (o && o.n) || 4, list = ix.list.filter(function (it) { return it.topic === topic && !it.care && !it.sensitive; });
    if (text && normalize(text)) {
      var sc = {}; scoreAll(ix, normalize(text)).list.forEach(function (c) { sc[c.intent] = c.score; });
      list = list.slice().sort(function (a, b) { return (sc[b.id] || 0) - (sc[a.id] || 0); });
    }
    return list.slice(0, n).map(function (it) { return { label: it.label[ix.lang] || it.label.th, intent: it.id }; });
  }

  var SENSITIVE_KINDS = ["@crisis", "@distress", "@market", "@health"];
  /**
   * Measure a testset: rows {id, text, intent (an intent id, "@oos", or "@crisis" / "@market" / ...), context?, month?, accept?}.
   * accuracy = correct / in-scope rows; clarifyRate = clarify / all rows; wrongSensitive = answers that are wrong where the expected
   * or the given intent is sensitive (a flagged v2 intent or a sensitive kind). accept (S29) = the fixed paths that answer the intent
   * first BY DESIGN (e.g. the crisis net for heavy distress): counted right. deps.detail = true adds R.detail, one {id, gold, got, action,
   * ok} per row (ids only). Ids only in the report, never message text.
   * @param {any} ix @param {any[]} rows @param {{classify: Function, crisis: Function, detail?: boolean}} deps
   */
  function evaluate(ix, rows, deps) {
    var R = { total: 0, inScope: 0, correct: 0, clarify: 0, fallback: 0, wrong: 0, wrongIds: [], wrongSensitive: 0, wrongSensitiveIds: [],
      oos: 0, oosAnswered: 0, monthWrong: 0, accuracy: 0, clarifyRate: 0, bankAnswered: 0, bankRight: 0, bankPrecision: 0, askBack: 0, askBackRate: 0 };
    var detail = deps && deps.detail === true ? [] : null;
    var sens = function (id) { return SENSITIVE_KINDS.indexOf(id) >= 0 || !!(ix.intents[id] && ix.intents[id].sensitive); };
    (rows || []).forEach(function (row) {
      R.total++;
      var r = route(ix, row.text, { classify: deps.classify, crisis: deps.crisis, ctx: row.context || null });
      var gold = String(row.intent), answered = r.action === "answer" || r.action === "fixed" || r.action === "crisis";
      if (answered && r.intent !== gold && Array.isArray(row.accept) && row.accept.indexOf(r.intent) >= 0) gold = r.intent;
      var wrong = function () { R.wrong++; R.wrongIds.push(row.id); if (sens(gold) || sens(r.intent)) { R.wrongSensitive++; R.wrongSensitiveIds.push(row.id); } };
      var ok = (function () {
        if (r.action === "clarify") R.clarify++;
        if (gold === "@oos") {
          R.oos++;
          if (r.action === "answer") { R.oosAnswered++; wrong(); return false; }
          return true;
        }
        R.inScope++;
        if (!answered) { if (r.action !== "clarify") R.fallback++; return false; }
        if (r.intent !== gold) { wrong(); return false; }
        if (r.action === "answer" && (row.month === 0 || row.month === 1) && r.month !== row.month) { R.monthWrong++; wrong(); return false; }
        R.correct++;
        return true;
      })();
      // S39: the bank's own answers (a v2 intent answered by the matcher) and the rows handed to the ask-back (clarify or none)
      if (r.action === "answer") { R.bankAnswered++; if (ok) R.bankRight++; }
      if (r.action === "clarify" || r.action === "none") R.askBack++;
      if (detail) detail.push({ id: row.id, gold: String(row.intent), got: r.intent || null, action: r.action, ok: ok });
    });
    if (detail) R.detail = detail;
    R.accuracy = R.inScope ? Math.round(R.correct / R.inScope * 1000) / 1000 : 0;
    R.clarifyRate = R.total ? Math.round(R.clarify / R.total * 1000) / 1000 : 0;
    R.bankPrecision = R.bankAnswered ? Math.round(R.bankRight / R.bankAnswered * 1000) / 1000 : 0;
    R.askBackRate = R.total ? Math.round(R.askBack / R.total * 1000) / 1000 : 0;
    return R;
  }

  /** the answer of an intent: approved only unless o.drafts; most specific element / state tier; variant by seed
   *  @param {any} ix @param {string} intent @param {{element?: string, state?: string, seed?: number, drafts?: boolean}} o */
  function pickAnswer(ix, intent, o) {
    var list = (ix.answers[intent] || []).filter(function (a) { return o.drafts === true || a.status === "approved"; });
    var tiers = [[o.element, o.state], [o.element, "any"], ["any", o.state], ["any", "any"]];
    for (var i = 0; i < tiers.length; i++) {
      var t = tiers[i], c = list.filter(function (a) { return a.element === t[0] && a.state === t[1]; });
      if (c.length) { c.sort(function (a, b) { return a.variant - b.variant; }); return c[((o.seed || 0) >>> 0) % c.length]; }
    }
    return null;
  }
  /** an answer's bubbles with slots filled; null when a slot has no value @param {any} a @param {Object<string, string|null>} slots */
  function fillBubbles(a, slots) {
    var missing = false;
    var put = function (s) { return s.replace(/\{([a-z_]+)\}/g, function (_, k) { var v = slots && slots[k]; if (v == null) { missing = true; return ""; } return v; }); };
    var bubbles = a.bubbles.map(put);
    var ask = a.ask ? { q: a.ask.q, chips: (a.ask.chips || []).slice() } : null;
    return missing ? null : { bubbles: bubbles, ask: ask };
  }

  /** S39f (owner entry 171): the language of a question by its letters: any Thai letter -> "th", else any Chinese character -> "zh", else any
   *  Latin letter -> "en", else the fallback (the page language) @param {string} text @param {string} [fallback] */
  function langOfText(text, fallback) {
    var t = String(text == null ? "" : text);
    if (/[\u0E00-\u0E7F]/.test(t)) return "th";
    if (/[\u3400-\u9fff]/.test(t)) return "zh";
    if (/[a-z]/i.test(t)) return "en";
    return LANGS.indexOf(fallback) >= 0 ? /** @type {string} */ (fallback) : "th";
  }

  var api = { THRESHOLDS: THRESHOLDS, langOfText: langOfText,
    GATE: GATE, MIX: MIX, feats: feats, normalize: normalize, monthOf: monthOf, isFollowUp: isFollowUp, questionHead: questionHead, grams: grams, validateAnswer: validateAnswer,
    parseBank: parseBank, buildIndex: buildIndex, scoreAll: scoreAll, match: match, route: route, evaluate: evaluate, pickAnswer: pickAnswer,
    fillBubbles: fillBubbles, MARKS: MARKS, GAMBLE_CARE: GAMBLE_CARE, gambleCare: gambleCare, askBack: askBack, topicIntents: topicIntents };
  if (isNode) module.exports = api; else root.LQHooMatch = api;
})(typeof window !== "undefined" ? window : globalThis);
