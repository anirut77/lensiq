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
 *   sounds, "ห้าม"); EN / ZH rows carry no Thai; length limits (LIMITS) per part and in total.
 * pick(): the most specific approved rows for (lang, kind, topic, element, state), then the variant by a seed of user + date
 * (stable all day; the seed is a hash of the birth date and the day, never stored or sent). Pure; no DOM, no network.
 * Tests: tests/unit/hoochat-bank.test.js. */
(function (root) {
  "use strict";
  var isNode = typeof module !== "undefined" && module.exports && typeof require === "function";
  var CK = function () { return root.LQHooCheck || (isNode ? require("./hoochat-check.js") : null); };
  var I18N = function () { return root.LQHooI18n || (isNode ? require("./hoochat-i18n.js") : null); };
  var FACTS = function () { return root.LQHooFacts || (isNode ? require("./hoochat-facts.js") : null); };

  var LANGS = ["th", "en", "zh"];
  var KINDS = ["chart", "knowledge", "belief", "market", "health"];
  var TOPICS = ["compat", "love", "business", "family", "study", "work", "money", "health", "decision", "general"];
  var ELEMENTS = ["wood", "fire", "earth", "metal", "water", "any"];
  var STATES = ["good", "neutral", "caution", "any"];
  var STATUS = ["draft", "approved"];
  var SLOTS = ["period_start", "period_end", "good_day", "caution_day", "zodiac", "lucky_color"];
  var FIELDS = ["id", "lang", "kind", "topic", "element", "state", "variant", "title", "key", "paras", "try", "end", "status"];
  var LIMITS = { title: 80, key: 200, para: 400, try: 200, end: 120, total: 1200 };
  /** banned in bank text (drafts for the expert: they lean wide) */
  var BANNED = [
    /฿|บาท|\bTHB\b|\bUSD\b|\$\s?\d|元|¥|€|£|ราคา|ค่าบริการ|\bprices?\b|价格|收费/i,
    /หวย|เลขเด็ด|ลอตเตอรี่|สลาก|เลขเสี่ยงโชค|\blotter(?:y|ies)\b|\blotto\b|\blucky numbers?\b|彩票|中奖/i,
    /ตาย|เสียชีวิต|มะเร็ง|โรคร้าย|หย่า|นอกใจ|มีชู้|ล้มละลาย|อุบัติเหตุ|ตั้งครรภ์|\bdeath\b|\bdie\b|\bdying\b|\bcancer\b|\bdivorc\w*|\bbankrupt\w*|\baccidents?\b|\bpregnan\w*|死|癌|离婚|破产|车祸|怀孕/i,
    /ซื้อหุ้น|ขายหุ้น|ซื้อทอง|คริปโต|บิทคอยน์|\b(?:buy|sell)\s+(?:stocks?|shares|gold|crypto|bitcoin)\b|\bbitcoin\b|买股票|卖股票|比特币/i,
    /https?:\/\/|www\.|@[a-z0-9_]{2,}|\d{3}[\s-]?\d{3,}|โทร\s*\d|\bcall\s+\d/i,
    /(?:^|\s)ข้า(?:\s|$)|ข้าพเจ้า|(?<!เ)ท่าน(?!ั)|(?:^|\s)เจ้า(?:\s|$)|เอ็ง|เมี้ยว|เหมียว|ห้าม|\bmeow\b|\bthou\b|\bthee\b|喵/i
  ];
  var THAI = /[฀-๿]/;

  var str = function (v) { return typeof v === "string" ? v : ""; };
  /** the parts of a row in display order @param {any} r */
  var parts = function (r) { return [str(r.title), str(r.key)].concat(Array.isArray(r.paras) ? r.paras.map(str) : [], [str(r.try), str(r.end)]); };

  /** problems of one row (empty = valid) @param {any} r @returns {string[]} */
  function validateRow(r) {
    var e = [];
    if (!r || typeof r !== "object" || Array.isArray(r)) return ["not an object"];
    Object.keys(r).forEach(function (k) { if (FIELDS.indexOf(k) < 0) e.push("unknown field: " + k); });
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
    BANNED.forEach(function (re, i) { if (re.test(bare) || re.test(bare.replace(/\s+/g, ""))) e.push("banned words #" + (i + 1)); });
    if (r.lang !== "th" && THAI.test(all)) e.push("Thai in an " + r.lang + " row");
    return e;
  }

  /**
   * Parse and check a JSONL text. Returns {rows (valid only), errors: [{line, id, problems}], count, byKey}.
   * Duplicate ids and duplicate (lang, kind, topic, element, state, variant) are errors.
   * @param {string} text @param {{source?: string}} [o]
   */
  function parseJsonl(text, o) {
    var rows = [], errors = [], ids = {}, keys = {};
    String(text == null ? "" : text).split(/\r?\n/).forEach(function (line, i) {
      if (!line.trim()) return;
      var r;
      try { r = JSON.parse(line); } catch (x) { errors.push({ line: i + 1, id: null, problems: ["not JSON"] }); return; }
      var p = validateRow(r);
      if (!p.length) {
        var k = [r.lang, r.kind, r.topic, r.element, r.state, r.variant].join("|");
        if (ids[r.id]) p.push("duplicate id");
        if (keys[k]) p.push("duplicate slot key " + k);
        ids[r.id] = 1; keys[k] = 1;
      }
      if (p.length) errors.push({ line: i + 1, id: r && typeof r.id === "string" ? r.id : null, problems: p, source: o && o.source });
      else rows.push(r);
    });
    var byKey = {};
    rows.forEach(function (r) { var k = r.lang + "|" + r.kind + "|" + r.topic; byKey[k] = (byKey[k] || 0) + 1; });
    return { rows: rows, errors: errors, count: rows.length, byKey: byKey };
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
   *   usable?: (r: any) => boolean}} o
   */
  function pick(rows, o) {
    var list = (rows || []).filter(function (r) {
      return r && r.lang === o.lang && r.kind === o.kind && (o.drafts === true || r.status === "approved") && (o.kind !== "chart" || r.topic === o.topic) &&
        (!o.usable || o.usable(r));
    });
    if (!list.length) return null;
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

  var api = { LANGS: LANGS, KINDS: KINDS, TOPICS: TOPICS, ELEMENTS: ELEMENTS, STATES: STATES, SLOTS: SLOTS, FIELDS: FIELDS, LIMITS: LIMITS, BANNED: BANNED,
    validateRow: validateRow, parseJsonl: parseJsonl, hash: hash, seedOf: seedOf, pick: pick, slotsOf: slotsOf, fill: fill };
  if (isNode) module.exports = api; else root.LQHooBank = api;
})(typeof window !== "undefined" ? window : globalThis);
