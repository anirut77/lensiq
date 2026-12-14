/* hoochat/hoochat-bank.js — the ANSWER BANK of "หมอฮู้ตอบ" (owner entry 136, extending 135): validator, importer, picker, slot filler.
 * NO BANK CONTENT SHIPS HERE. Draft banks will arrive as ~/Desktop/LENSIQ-review/chat-bank/*.jsonl (written by Codex, run by the
 * owner, practitioner review still required); tools/hoochat-bank-import.mjs checks them with this file and writes a data file
 * of APPROVED rows only. Drafts are never customer text: pick() skips every row whose status is not "approved" unless the
 * caller asks for drafts (dev mode only, hoochat-core.js).
 *
 * A row (one JSON object per line):
 *   {id, lang: th|en|zh, kind: chart|knowledge|belief|market|health, topic, element: wood|fire|earth|metal|water|any,
 *    state: good|neutral|caution|any, variant: 0-99, title, key, paras: [2-3 strings], try, end, status: draft|approved}
 *   chart rows: topic one of TOPICS; slots allowed: {period_start} {period_end} {good_day} {caution_day} {zodiac} {lucky_color},
 *   filled from the chart facts sheet (hoochat-facts.js), so the 135 post-check holds for bank text too (checked again after
 *   filling). Off-topic rows (knowledge / belief / market / health): topic "general", element and state "any", no slots.
 *   No literal date, year, planet or chart term in a row (they come only from slots); no banned words (prices / currency,
 *   lottery, predictions of death / illness / divorce, buy / sell calls, links / phone numbers, archaic pronouns, animal
 *   sounds, "ห้าม", investment advice / stock predictions such as ลงทุนใน…หุ้น / invest in … stocks / 投资…股); stock price words
 *   (ราคาหุ้น / stock price / 股价, STOCK) only in a market refusal (internal kind "market", offtopic case "stock_price"); EN / ZH
 *   rows carry no Thai; length limits (LIMITS) per part and in total.
 * SOURCE SHAPES (owner entries 138-140; shapeOf / parseJsonl map each to the form above and apply the same rules; no "status" =
 * draft): topic files {topic (Thai or English name), element, state, variant, title, key_line, body (paragraphs split by line
 * breaks), try_this, closing} (+ slot echo fields {"zodiac": "{zodiac}"} only); month.jsonl {element (Thai or English), state, ...}
 * -> topic "month"; compat.jsonl {pair "wood-fire", level smooth | balanced | needs-care, ...} -> topic "compat" + pair (picked
 * only for that pair); offtopic.jsonl {case, variant, reply_th / reply_en / reply_zh, chips} -> short REPLIES (validateReply);
 * affirmations.jsonl {id 1-366, th, en, zh, theme} -> the day's line "พลังของวันนี้" (validateAffirm, pickAffirm).
 * pick(): the most specific approved rows for (lang, kind, topic, element, state), then the variant by a seed of user + date
 * (stable all day; the seed is a hash of the birth date and the day, never stored or sent). Pure; no DOM, no network.
 * Tests: tests/unit/hoochat-bank.test.js, tests/unit/hoochat-bank-shapes.test.js, tests/unit/hoochat-s22-1214.test.js (A1 A2),
 * tests/unit/hoochat-s24-1214.test.js (rule #7 lets honest refusals / disclaimers and investing in yourself through). */
(function (root) {
  "use strict";
  var isNode = typeof module !== "undefined" && module.exports && typeof require === "function";
  var CK = function () { return root.LQHooCheck || (isNode ? require("./hoochat-check.js") : null); };
  var I18N = function () { return root.LQHooI18n || (isNode ? require("./hoochat-i18n.js") : null); };
  var FACTS = function () { return root.LQHooFacts || (isNode ? require("./hoochat-facts.js") : null); };

  var LANGS = ["th", "en", "zh"];
  var KINDS = ["chart", "knowledge", "belief", "market", "health"];
  var TOPICS = ["compat", "love", "business", "family", "study", "work", "money", "health", "decision", "general", "month"];
  var ELEMENTS = ["wood", "fire", "earth", "metal", "water", "any"];
  var STATES = ["good", "neutral", "caution", "any"];
  var STATUS = ["draft", "approved"];
  var SLOTS = ["period_start", "period_end", "good_day", "caution_day", "zodiac", "lucky_color"];
  var FIELDS = ["id", "lang", "kind", "topic", "element", "state", "variant", "title", "key", "paras", "try", "end", "status"];
  var OPTIONAL = ["pair"]; // compat rows only: the two elements of the couple
  var LIMITS = { title: 80, key: 200, para: 400, try: 200, end: 120, total: 1200 };
  /** banned in bank text (drafts for the expert: they lean wide) */
  var BANNED = [
    /฿|(?<!บท)บาท|\bTHB\b|\bUSD\b|\$\s?\d|元|¥|€|£|ราคา(?!หุ้น)|ค่าบริการ|\bprices?\b(?<!stock prices?)|价格|收费/i, // "บทบาท" (role) and "ราคาหุ้น" (a stock-price refusal) are not prices
    /หวย|เลขเด็ด|ลอตเตอรี่|สลาก|เลขเสี่ยงโชค|\blotter(?:y|ies)\b|\blotto\b|\blucky numbers?\b|彩票|中奖/i,
    /(?<!เส้น)ตาย(?!ตัว)|เสียชีวิต|มะเร็ง|โรคร้าย|หย่า|นอกใจ|มีชู้|ล้มละลาย|อุบัติเหตุ|ตั้งครรภ์|\bdeath\b|\bdie\b|\bdying\b|\bcancer\b|\bdivorc\w*|\bbankrupt\w*|\baccidents?\b|\bpregnan\w*|死|癌|离婚|破产|车祸|怀孕/i,
    /ซื้อหุ้น|ขายหุ้น|ซื้อทอง|คริปโต|บิทคอยน์|\b(?:buy|sell)\s+(?:stocks?|shares|gold|crypto|bitcoin)\b|\bbitcoin\b|买股票|卖股票|比特币/i,
    /https?:\/\/|www\.|@[a-z0-9_]{2,}|\d{3}[\s-]?\d{3,}|โทร\s*\d|\bcall\s+\d/i,
    /(?:^|\s)ข้า(?:\s|$)|ข้าพเจ้า|(?<!เ)ท่าน(?!ั)|(?:^|\s)เจ้า(?:\s|$)|เอ็ง|เมี้ยว|เหมียว|ห้าม|\bmeow\b|\bthou\b|\bthee\b|喵/i,
    // investment advice and stock predictions (S22): in EVERY row, market refusals included; an honest refusal / disclaimer
    // ("หมอฮู้บอกไม่ได้ว่าราคาหุ้นจะขึ้น", "I cannot say whether stocks will rise") and investing in yourself are not advice (S24)
    adviceRule(/ลงทุนใน.{0,20}หุ้น|ควรลงทุน|ราคาหุ้น.{0,20}จะ(?:ขึ้น|ลง|พุ่ง|ร่วง|ตก)|หุ้น(?!ส่วน).{0,20}จะ(?:ขึ้น|ลง(?!มือ)|พุ่ง|ร่วง|ตก)|\binvest(?:s|ed|ing)?\s+in\b.{0,30}\b(?:stocks?|shares?|equit(?:y|ies))\b|\bshould\s+invest\b|\bstocks?\s*(?:prices?\s+)?(?:will|are going to|is going to)\s+(?:rise|fall|go up|go down|climb|drop|soar|crash)|投资.{0,10}股|应该投资|股价.{0,6}(?:会|将)|股票.{0,6}(?:会|将)(?:涨|跌|上涨|下跌)/i)
  ];
  /**
   * Rule #7 (S22, S24): refuses a text with an advice / prediction phrase (re) unless it is an HONEST refusal. Strict by design
   * (Fable S24 review: too strict beats too loose). A match is let through only when, in the SAME clause, a disclaiming
   * negation + verb is followed by a LINKING word and then the phrase:
   *   TH  ไม่(ได้)ทำนาย / ไม่บอก / ไม่แนะนำ / ไม่ตอบ / ไม่ฟันธง ... | บอก / ตอบ / ทำนาย / ฟันธง ... ไม่ได้ | ไม่สามารถ ... + ว่า / ได้ว่า
   *       / หรือไม่ right before the phrase ("หมอฮู้บอกไม่ได้ว่าราคาหุ้นจะขึ้น"); between the verb and the link only nothing, or
   *       "<object>หรือ<verb>" ("ไม่ได้ทำนายผลตอบแทนหรือบอกว่าควรลงทุนอะไร")
   *   EN  cannot / can't / do not / don't / does not / will not / won't / never + say / tell / predict / know / guess / forecast /
   *       promise / guarantee / advise / recommend (+ you) + whether / if / that (+ a / the / any / your) right before the phrase
   *   ZH  无法 / 不会 / 不能 / 不 + 判断 / 预测 / 预言 / 保证 / 知道 / 确定 / 回答 (+ 是否) right before the phrase, and the clause
   *       asks both ways (是否 / 会不会 / 能不能 / 是不是 / 还是 / 与否): "我无法判断股价会涨还是会跌"
   * Clause boundaries: . ! ? ; : , and their full-width forms, line breaks, แต่ / และ, a space between Thai words, but / and /
   * yet / so, 但 / 而 / 却. A bare negation right before the phrase opens nothing (no "why not invest", "ทำไมไม่ลงทุน",
   * "为什么不投资"). "ควรลงทุน" / "should invest" / "应该投资" + time / rest / skills / yourself is not advice, but only when the
   * whole text names no stock, share, fund, gold or crypto. Every match counts (one inside a let-through match is part of it).
   * @param {RegExp} re @returns {{source: string, flags: string, test: function(string): boolean}}
   */
  function adviceRule(re) {
    var WINDOW = 64;
    var BOUND = /[.!?;:,\n。！？；：，、]|แต่|และ|(?<=[฀-๿])\s+(?=[฀-๿])|\b(?:but|and|yet|so)\b|但|而|却/gi;
    var TH_VERB = "(?:ทำนาย|บอก|แนะนำ|ตอบ|ฟันธง|ชี้|คาดการณ์|รับรอง)";
    var LINKED = [
      new RegExp("(?:ไม่(?:ได้)?\\s*" + TH_VERB + "(?:[^\\s]{0,12}หรือ" + TH_VERB + ")?|" + TH_VERB + "\\s*ไม่ได้|ไม่สามารถ" + TH_VERB + "ได้)\\s*(?:ว่า|ได้ว่า|หรือไม่)\\s*$"),
      /\b(?:cannot|can['’]t|can\s+not|do\s+not|don['’]t|does\s+not|doesn['’]t|will\s+not|won['’]t|never)\s+(?:say|tell|predict|know|guess|forecast|promise|guarantee|advise|recommend)\s+(?:you\s+)?(?:whether|if|that)\s+(?:(?:a|an|the|any|your|my|our)\s+)?$/i
    ];
    var ZH_NEG = /(?:无法|不会|不能|不)(?:判断|预测|预言|保证|知道|确定|回答)(?:是否)?\s*$/, ZH_BOTH = /是否|会不会|能不能|是不是|还是|与否/;
    var SELF = /^(?:\s*(?:เวลา|แรง|พลัง|ความรู้|ทักษะ|สุขภาพ|ความสัมพันธ์|กับตัวเอง|ในตัวเอง|ให้ตัวเอง|ใน(?:ทักษะ|ความรู้|การเรียน|สุขภาพ|การพัก|ความสัมพันธ์)|กับ(?:สุขภาพ|การพัก|การเรียน|ความสัมพันธ์|ครอบครัว|คนรอบข้าง)))|^\s+(?:time|energy|effort|attention|in\s+(?:yourself|your\s+(?:skills?|health|rest|sleep|learning|growth|relationships?|family|wellbeing|well-being)|rest|sleep|learning|skills?|health|self-care|relationships?))\b|^(?:时间|精力|自己|于自己|在自己)/i;
    var MONEY = /หุ้น|กองทุน|ทอง|คริปโต|บิทคอยน์|stock|share|equit|fund|gold|crypto|bitcoin|股|基金|黄金|币/i;
    /** the clause around a match: [text before it in the clause, text after it in the clause] @param {string} s @param {number} a @param {number} b */
    var clause = function (s, a, b) {
      var pre = s.slice(Math.max(0, a - WINDOW), a), post = s.slice(b, b + WINDOW), m, cut = 0, end = post.length;
      BOUND.lastIndex = 0;
      while ((m = BOUND.exec(pre))) { cut = m.index + m[0].length; if (!m[0].length) BOUND.lastIndex++; }
      BOUND.lastIndex = 0;
      m = BOUND.exec(post); if (m) end = m.index;
      return [pre.slice(cut), post.slice(0, end)];
    };
    var honest = function (/** @type {string} */ pre, /** @type {string} */ hit, /** @type {string} */ post) {
      if (LINKED.some(function (n) { return n.test(pre); })) return true;
      return ZH_NEG.test(pre) && ZH_BOTH.test(hit + post);
    };
    var forSelf = function (/** @type {string} */ hit, /** @type {string} */ post, /** @type {string} */ all) {
      return /^(?:ควรลงทุน|should\s+invest|应该投资)$/i.test(hit) && SELF.test(post) && !MONEY.test(all.replace(hit, "").replace(post, ""))
        && !MONEY.test(post);
    };
    return {
      source: re.source, flags: re.flags,
      /** @param {string} s */
      test: function (s) {
        var g = new RegExp(re.source, re.flags.replace("g", "") + "g"), m, c;
        while ((m = g.exec(s))) {
          c = clause(s, m.index, m.index + m[0].length);
          if (!honest(c[0], m[0], c[1]) && !forSelf(m[0], c[1], s)) return true;
          g.lastIndex = m.index + m[0].length; // a match inside a let-through one is part of it
        }
        return false;
      }
    };
  }
  /** stock price words: allowed ONLY in a market off-topic refusal (offtopic case "stock_price", internal kind "market"; S22) */
  var STOCK = /ราคาหุ้น|\bstocks?\s*prices?\b|股价|股票价格/i;
  var THAI = /[฀-๿]/;

  var str = function (v) { return typeof v === "string" ? v : ""; };
  /** the parts of a row in display order @param {any} r */
  var parts = function (r) { return [str(r.title), str(r.key)].concat(Array.isArray(r.paras) ? r.paras.map(str) : [], [str(r.try), str(r.end)]); };

  /** problems of one row (empty = valid) @param {any} r @returns {string[]} */
  function validateRow(r) {
    var e = [];
    if (!r || typeof r !== "object" || Array.isArray(r)) return ["not an object"];
    Object.keys(r).forEach(function (k) { if (FIELDS.indexOf(k) < 0 && OPTIONAL.indexOf(k) < 0) e.push("unknown field: " + k); });
    FIELDS.forEach(function (k) { if (!(k in r)) e.push("missing field: " + k); });
    if (e.length) return e;
    if (!/^[a-z0-9][a-z0-9_.-]{0,63}$/.test(str(r.id))) e.push("id");
    if (LANGS.indexOf(r.lang) < 0) e.push("lang");
    if (KINDS.indexOf(r.kind) < 0) e.push("kind");
    if (TOPICS.indexOf(r.topic) < 0) e.push("topic");
    if (ELEMENTS.indexOf(r.element) < 0) e.push("element");
    if (STATES.indexOf(r.state) < 0) e.push("state");
    if (!(Number.isInteger(r.variant) && r.variant >= 0 && r.variant <= 99)) e.push("variant");
    if (STATUS.indexOf(r.status) < 0) e.push("status");
    if ("pair" in r && (r.topic !== "compat" || !Array.isArray(r.pair) || r.pair.length !== 2 ||
      r.pair.some(function (x) { return ELEMENTS.indexOf(x) < 0 || x === "any"; }))) e.push("pair: compat rows only, two elements");
    if (r.kind !== "chart" && (r.topic !== "general" || r.element !== "any" || r.state !== "any")) e.push("off-topic rows: topic general, element and state any");
    if (!Array.isArray(r.paras) || r.paras.length < 2 || r.paras.length > 3) e.push("paras: 2-3");
    var P = parts(r);
    if (P.some(function (x) { return typeof x !== "string"; }) || ["title", "key", "try", "end"].some(function (k) { return typeof r[k] !== "string" || !r[k].trim(); }) ||
      (Array.isArray(r.paras) && r.paras.some(function (x) { return typeof x !== "string" || !x.trim(); }))) e.push("empty or non-text part");
    if (e.length) return e;
    if (r.title.length > LIMITS.title) e.push("title too long");
    if (r.key.length > LIMITS.key) e.push("key too long");
    if (r.paras.some(function (x) { return x.length > LIMITS.para; })) e.push("paragraph too long");
    if (r.try.length > LIMITS.try) e.push("try too long");
    if (r.end.length > LIMITS.end) e.push("end too long");
    var all = P.join("\n");
    if (all.length > LIMITS.total) e.push("too long in total");
    if (P.some(function (x) { return /[\r\n#]/.test(x); })) e.push("line breaks or # inside a part");
    var slots = all.match(/\{[^{}]*\}/g) || [];
    slots.forEach(function (s) { var n = s.slice(1, -1); if (SLOTS.indexOf(n) < 0) e.push("slot not allowed: " + s); });
    if (/[{}]/.test(all.replace(/\{[a-z_]+\}/g, ""))) e.push("stray brace");
    if (r.kind !== "chart" && slots.length) e.push("off-topic rows take no slots");
    var bare = all.replace(/\{[a-z_]+\}/g, " ");
    var X = CK().extract(bare);
    if (X.dates.length || X.years.length) e.push("literal date or year (dates come only from slots)");
    if (X.planets.length || X.terms.length) e.push("literal planet or chart term (they come only from slots)");
    e = e.concat(bannedProblems(bare, r.kind === "market"));
    if (r.lang !== "th" && THAI.test(all)) e.push("Thai in an " + r.lang + " row");
    return e;
  }
  /** banned words of a text; stock price words only when market is true (a stock-price refusal) @param {string} bare @param {boolean} market */
  function bannedProblems(bare, market) {
    var e = [], tight = bare.replace(/\s+/g, "");
    BANNED.forEach(function (re, i) { if (re.test(bare) || re.test(tight)) e.push("banned words #" + (i + 1)); });
    if (!market && (STOCK.test(bare) || STOCK.test(tight))) e.push("stock price words outside a stock-price refusal");
    return e;
  }

  /** the text rules shared by every shape (slots allowed or not, literal facts, banned words, Thai in EN / ZH)
   *  @param {string} all @param {string} lang @param {boolean} slotsOk @param {boolean} [market] a stock-price refusal @returns {string[]} */
  function textProblems(all, lang, slotsOk, market) {
    var e = [];
    var slots = all.match(/\{[^{}]*\}/g) || [];
    if (slotsOk) slots.forEach(function (s) { if (SLOTS.indexOf(s.slice(1, -1)) < 0) e.push("slot not allowed: " + s); });
    else if (slots.length) e.push("no slots in this row");
    if (/[{}]/.test(all.replace(/\{[a-z_]+\}/g, ""))) e.push("stray brace");
    var bare = all.replace(/\{[a-z_]+\}/g, " ");
    var X = CK().extract(bare);
    if (X.dates.length || X.years.length) e.push("literal date or year");
    if (X.planets.length || X.terms.length) e.push("literal planet or chart term");
    e = e.concat(bannedProblems(bare, market === true));
    if (lang !== "th" && THAI.test(all)) e.push("Thai in an " + lang + " row");
    if (/[\r\n#]/.test(all)) e.push("line breaks or # inside a part");
    return e;
  }

  // ---- source FILE SHAPES (owner entries 138-140): each source row maps to an internal row, reply or affirmation ----
  var TOPIC_ALIAS = { "ความรัก": "love", "การงาน": "work", "การเงิน": "money", "สุขภาพ/ดูแลตัวเอง": "health", "สุขภาพ": "health",
    "ครอบครัวและคนรอบตัว": "family", "ครอบครัว": "family", "การตัดสินใจ": "decision", "ธุรกิจ-การลงทุน": "business", "ธุรกิจ": "business",
    "การเรียน/สอบ": "study", "การเรียน": "study", "ความเข้ากัน": "compat" };
  ["love", "work", "money", "health", "family", "decision", "business", "study", "compat"].forEach(function (t) { TOPIC_ALIAS[t] = t; });
  var ELEMENT_ALIAS = { "ไม้": "wood", "ไฟ": "fire", "ดิน": "earth", "ทอง": "metal", "โลหะ": "metal", "น้ำ": "water", wood: "wood", fire: "fire", earth: "earth", metal: "metal", water: "water" };
  var LEVELS = { smooth: "good", balanced: "neutral", "needs-care": "caution" };
  var CASES = { general_knowledge: "knowledge", religion_ranking: "belief", stock_price: "market", medical: "health", greeting: "greeting",
    thanks: "thanks", abuse_or_rude: "rude", unclear: "unclear" };
  var THEMES = ["courage", "calm", "love", "work", "money", "health", "gratitude", "growth", "focus", "kindness"];
  var REPLY_LIMITS = { text: 200, chip: 30, chips: 3 };
  var AFFIRM_LIMITS = { th: 120, en: 160, zh: 60 };
  var ANSWER_SRC = ["id", "lang", "status", "variant", "title", "key_line", "body", "try_this", "closing"];

  /** which shape a source row has @param {any} r @returns {string} internal | topic | month | compat | offtopic | affirm | unknown */
  function shapeOf(r) {
    if (!r || typeof r !== "object" || Array.isArray(r)) return "unknown";
    if ("paras" in r && "kind" in r) return "internal";
    if ("case" in r) return "offtopic";
    if ("th" in r && "en" in r && "zh" in r && "theme" in r) return "affirm";
    if ("pair" in r && "level" in r) return "compat";
    if ("body" in r && "element" in r && "state" in r) return "topic" in r ? "topic" : "month";
    return "unknown";
  }
  /** a source answer row (topic / month / compat) as an internal row, or {problems} @param {any} r @param {string} shape */
  function answerOf(r, shape) {
    var e = [], extra = shape === "topic" ? ["topic", "element", "state"] : shape === "month" ? ["element", "state"] : ["pair", "level"];
    Object.keys(r).forEach(function (k) {
      if (ANSWER_SRC.indexOf(k) >= 0 || extra.indexOf(k) >= 0) return;
      if (shape === "topic" && SLOTS.indexOf(k) >= 0) { if (r[k] !== "{" + k + "}") e.push("slot echo field " + k + " must be \"{" + k + "}\""); return; }
      e.push("unknown field: " + k);
    });
    ["variant", "title", "key_line", "body", "try_this", "closing"].concat(extra).forEach(function (k) { if (!(k in r)) e.push("missing field: " + k); });
    if (e.length) return { problems: e };
    var topic = shape === "topic" ? TOPIC_ALIAS[str(r.topic).trim()] : shape === "month" ? "month" : "compat";
    var element = shape === "compat" ? "any" : ELEMENT_ALIAS[str(r.element).trim()];
    var state = shape === "compat" ? LEVELS[r.level] : r.state;
    var pair = shape === "compat" ? str(r.pair).split("-").map(function (x) { return ELEMENT_ALIAS[x.trim()] || "?"; }) : null;
    if (!topic) e.push("topic name: " + str(r.topic));
    if (!element) e.push("element name: " + str(r.element));
    if (shape === "compat" && !state) e.push("level: smooth | balanced | needs-care");
    if (pair && (pair.length !== 2 || pair.indexOf("?") >= 0)) e.push("pair: two elements, e.g. wood-fire");
    if (e.length) return { problems: e };
    var lang = r.lang || "th";
    var row = { id: str(r.id) || [lang, topic, pair ? pair.join("-") : element, state, r.variant].join("-"), lang: lang, kind: "chart", topic: topic,
      element: element, state: state, variant: r.variant, title: r.title, key: r.key_line,
      paras: typeof r.body === "string" ? r.body.split(/\r?\n+/).map(function (x) { return x.trim(); }).filter(Boolean) : r.body,
      try: r.try_this, end: r.closing, status: r.status || "draft" };
    if (pair) row.pair = pair;
    return { row: row };
  }
  /** problems of one short reply (offtopic shape) @param {any} r */
  function validateReply(r) {
    var e = [];
    if (LANGS.indexOf(r.lang) < 0) e.push("lang");
    if (!(r.case in CASES) || CASES[r.case] !== r.kind) e.push("case: " + Object.keys(CASES).join(" | "));
    if (!(Number.isInteger(r.variant) && r.variant >= 0 && r.variant <= 99)) e.push("variant");
    if (STATUS.indexOf(r.status) < 0) e.push("status");
    if (typeof r.text !== "string" || !r.text.trim()) e.push("empty reply");
    else if (r.text.length > REPLY_LIMITS.text) e.push("reply too long");
    if (!Array.isArray(r.chips) || r.chips.length > REPLY_LIMITS.chips || r.chips.some(function (c) { return typeof c !== "string" || !c.trim() || c.length > REPLY_LIMITS.chip; })) e.push("chips: up to 3 short texts");
    if (e.length) return e;
    return textProblems([r.text].concat(r.chips).join(" "), r.lang, false, r.case === "stock_price" && r.kind === "market");
  }
  /** source offtopic row as replies (one per language present), or {problems} @param {any} r */
  function repliesOf(r) {
    var e = [], ok = ["id", "case", "variant", "status", "reply_th", "reply_en", "reply_zh", "chips", "chips_en", "chips_zh"];
    Object.keys(r).forEach(function (k) { if (ok.indexOf(k) < 0) e.push("unknown field: " + k); });
    if (!("variant" in r)) e.push("missing field: variant");
    var langs = LANGS.filter(function (l) { return "reply_" + l in r; });
    if (!langs.length) e.push("missing field: reply_th");
    if (e.length) return { problems: e };
    return { replies: langs.map(function (l) {
      var chips = l === "th" ? r.chips : r["chips_" + l];
      return { id: (str(r.id) || ["off", r.case, r.variant].join("-")) + "-" + l, lang: l, kind: CASES[r.case] || "?", case: r.case, variant: r.variant,
        text: r["reply_" + l], chips: chips === undefined ? [] : chips, status: r.status || "draft" };
    }) };
  }
  /** problems of one affirmation ("พลังของวันนี้") @param {any} r */
  function validateAffirm(r) {
    var e = [], ok = ["id", "th", "en", "zh", "theme", "status"];
    Object.keys(r).forEach(function (k) { if (ok.indexOf(k) < 0) e.push("unknown field: " + k); });
    if (!(Number.isInteger(r.id) && r.id >= 1 && r.id <= 366)) e.push("id: 1-366");
    if (THEMES.indexOf(r.theme) < 0) e.push("theme: " + THEMES.join(" | "));
    if (STATUS.indexOf(r.status) < 0) e.push("status");
    ["th", "en", "zh"].forEach(function (l) {
      var t = r[l];
      if (typeof t !== "string" || !t.trim()) { e.push("empty " + l); return; }
      if (t.length > AFFIRM_LIMITS[l]) e.push(l + " too long");
      if (l === "th" && !THAI.test(t)) e.push("th has no Thai");
      if (l === "en" && !/[A-Za-z]/.test(t)) e.push("en has no English");
      if (l === "zh" && !/[\u4e00-\u9fff]/.test(t)) e.push("zh has no Chinese");
      e = e.concat(textProblems(t, l, false).map(function (x) { return l + ": " + x; }));
    });
    return e;
  }

  /**
   * Parse and check a JSONL text. Returns {rows (valid only), errors: [{line, id, problems}], count, byKey}.
   * Duplicate ids and duplicate (lang, kind, topic, element, state, variant) are errors.
   * @param {string} text @param {{source?: string}} [o]
   */
  function parseJsonl(text, o) {
    var rows = [], replies = [], affirms = [], errors = [], ids = {}, keys = {};
    String(text == null ? "" : text).split(/\r?\n/).forEach(function (line, i) {
      if (!line.trim()) return;
      var r, got = [], kind = "row", p = [];
      try { r = JSON.parse(line); } catch (x) { errors.push({ line: i + 1, id: null, problems: ["not JSON"], source: o && o.source }); return; }
      var shape = shapeOf(r);
      if (shape === "unknown") p = ["unknown row shape (expected a topic / month / compat / offtopic / affirmations row)"];
      else if (shape === "internal") { p = validateRow(r); got = [r]; }
      else if (shape === "offtopic") { var q = repliesOf(r); kind = "reply"; if (q.problems) p = q.problems; else { got = q.replies; got.forEach(function (x) { p = p.concat(validateReply(x)); }); } }
      else if (shape === "affirm") { var a = Object.assign({}, r, { status: r.status || "draft" }); kind = "affirm"; p = validateAffirm(a); got = [a]; }
      else { var m = answerOf(r, shape); if (m.problems) p = m.problems; else { got = [m.row]; p = validateRow(m.row); } }
      if (!p.length) got.forEach(function (x) {
        var k = kind === "reply" ? ["reply", x.lang, x.case, x.variant].join("|") : kind === "affirm" ? "affirm|" + x.id :
          [x.lang, x.kind, x.topic, x.pair ? x.pair.join("-") : x.element, x.state, x.variant].join("|");
        var id = kind + ":" + x.id;
        if (ids[id]) p.push("duplicate id");
        if (keys[k]) p.push("duplicate slot key " + k);
        ids[id] = 1; keys[k] = 1;
      });
      if (p.length) errors.push({ line: i + 1, id: r && (typeof r.id === "string" || typeof r.id === "number") ? r.id : null, problems: p, source: o && o.source });
      else (kind === "reply" ? replies : kind === "affirm" ? affirms : rows).push.apply(kind === "reply" ? replies : kind === "affirm" ? affirms : rows, got);
    });
    var byKey = {};
    rows.forEach(function (r) { var k = r.lang + "|" + r.kind + "|" + r.topic; byKey[k] = (byKey[k] || 0) + 1; });
    replies.forEach(function (r) { var k = r.lang + "|reply|" + r.kind; byKey[k] = (byKey[k] || 0) + 1; });
    if (affirms.length) byKey.affirm = affirms.length;
    return { rows: rows, replies: replies, affirms: affirms, errors: errors, count: rows.length + replies.length + affirms.length, byKey: byKey };
  }

  /** FNV-1a 32-bit hash of a string (the variant seed) @param {string} s */
  function hash(s) {
    var h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return h >>> 0;
  }
  /** the seed of user + date (+ topic): the birth date and the device-local day only @param {string} birthIso @param {string} day @param {string} topic */
  var seedOf = function (birthIso, day, topic) { return hash(String(birthIso) + "|" + String(day) + "|" + String(topic)); };

  /**
   * The row for a question: approved rows (drafts only with o.drafts) of the language and kind; for chart rows the topic,
   * then the most specific element / state tier; the variant by seed. Null when none.
   * @param {any[]} rows @param {{lang: string, kind: string, topic?: string, element?: string, state?: string, seed: number, drafts?: boolean,
   *   usable?: (r: any) => boolean, pair?: string}} o
   */
  /** compat pair match, either order @param {string[]} a @param {string} [b] "wood-fire" */
  var samePair = function (a, b) { if (!b) return false; var x = String(b).split("-"); return x.length === 2 && ((x[0] === a[0] && x[1] === a[1]) || (x[0] === a[1] && x[1] === a[0])); };
  /** the day's affirmation ("พลังของวันนี้"): approved only unless o.drafts; by seed, stable in any order
   *  @param {any[]} list @param {number} seed @param {{drafts?: boolean}} [o] */
  function pickAffirm(list, seed, o) {
    var c = (list || []).filter(function (r) { return r && (o && o.drafts === true || r.status === "approved"); }).sort(function (a, b) { return a.id - b.id; });
    return c.length ? c[(seed >>> 0) % c.length] : null;
  }
  function pick(rows, o) {
    var list = (rows || []).filter(function (r) {
      return r && r.lang === o.lang && r.kind === o.kind && (o.drafts === true || r.status === "approved") && (o.kind !== "chart" || r.topic === o.topic) &&
        (!r.pair || samePair(r.pair, o.pair)) && (!o.usable || o.usable(r));
    });
    if (!list.length) return null;
    var byPair = list.filter(function (r) { return !!r.pair; }); // a compat pair row: its level belongs to the pair, not to the month
    if (byPair.length) { byPair.sort(function (a, b) { return a.variant - b.variant || (a.id < b.id ? -1 : 1); }); return byPair[(o.seed >>> 0) % byPair.length]; }
    var tiers = o.kind === "chart" ? [[o.element, o.state], [o.element, "any"], ["any", o.state], ["any", "any"]] : [["any", "any"]];
    for (var i = 0; i < tiers.length; i++) {
      var t = tiers[i], c = list.filter(function (r) { return r.element === t[0] && r.state === t[1]; });
      if (c.length) {
        c.sort(function (a, b) { return a.variant - b.variant || (a.id < b.id ? -1 : 1); });
        return c[(o.seed >>> 0) % c.length];
      }
    }
    return null;
  }

  /** the slot values of a facts sheet, in its language (null when the sheet has no such fact) @param {any} sheet */
  function slotsOf(sheet) {
    var I = I18N(), F = FACTS(), f = sheet.f, l = sheet.lang;
    var sd = function (iso) { var p = iso.split("-"); return l === "zh" ? +p[1] + "月" + +p[2] + "日" : +p[2] + " " + I.MONTHS[l === "en" ? "en" : "th"].s[+p[1] - 1]; };
    var an = l === "th" ? "ปี" + F.ANIMAL_NAMES.th[f.animal] : l === "en" ? "Year of the " + F.ANIMAL_NAMES.en[f.animal] : "属" + F.ANIMAL_NAMES.zh[f.animal];
    return { period_start: sd(f.flowMonth.from), period_end: sd(f.flowMonth.to), good_day: f.goodDays.length ? sd(f.goodDays[0]) : null,
      caution_day: f.cautionDays.length ? sd(f.cautionDays[0].iso) : null, zodiac: an, lucky_color: F.EL_COLORS[l][f.luckyEl] };
  }
  /** a row as the answer layout text (#cat …), slots filled from the sheet; null when a slot has no value
   *  @param {any} r @param {any} sheet (null for off-topic rows) @param {string} cat the category label */
  function fill(r, sheet, cat) {
    var S = sheet ? slotsOf(sheet) : {}, missing = false;
    var put = function (s) { return s.replace(/\{([a-z_]+)\}/g, function (_, k) { var v = S[k]; if (v == null) { missing = true; return ""; } return v; }); };
    var lines = ["#cat " + cat, "#title " + put(r.title), "#key " + put(r.key)].concat(r.paras.map(function (p) { return "#p " + put(p); }), ["#try " + put(r.try), "#end " + put(r.end)]);
    return missing ? null : lines.join("\n");
  }

  var api = { LANGS: LANGS, KINDS: KINDS, TOPICS: TOPICS, ELEMENTS: ELEMENTS, STATES: STATES, SLOTS: SLOTS, FIELDS: FIELDS, LIMITS: LIMITS, BANNED: BANNED, STOCK: STOCK,
    validateRow: validateRow, validateReply: validateReply, validateAffirm: validateAffirm, shapeOf: shapeOf, parseJsonl: parseJsonl, pickAffirm: pickAffirm,
    TOPIC_ALIAS: TOPIC_ALIAS, ELEMENT_ALIAS: ELEMENT_ALIAS, LEVELS: LEVELS, CASES: CASES, THEMES: THEMES, hash: hash, seedOf: seedOf, pick: pick, slotsOf: slotsOf, fill: fill };
  if (isNode) module.exports = api; else root.LQHooBank = api;
})(typeof window !== "undefined" ? window : globalThis);
