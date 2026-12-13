/* fakjai/fakjai-stats.js — ฝากใจ anonymous aggregate statistics: the SCHEMA and a LOCAL aggregator (owner entry 115,
 * CONCEPT-TH.md "ข้อมูล"). Nothing here sends anything anywhere: it only builds records and counts them in memory.
 *   A record (one per conversation, kept only after the separate stats consent) holds ONLY: schema version, month
 *   ("YYYY-MM"), age band, gender (if the person gave it, else "unspecified"), topic, and keyword ids from a FIXED list.
 *   Raw text is never stored: makeRecord() reads the conversation to find keyword ids and returns ids only.
 *   aggregate(): one-way counts per field. A cell under K = 20 is hidden; when the hidden cells of a field add up to less
 *   than K, more cells are hidden (smallest first) until they reach K, so no small group can be found by subtraction.
 *   Keywords (S11, item 71 finding S8-A): a keyword is a yes / no attribute, so its count also tells the conversations
 *   WITHOUT it (total - count). Each keyword is treated as the two-cell partition {with, without} and suppressed like a
 *   field: shown only when both cells are 0 or >= K.
 *   K can be raised, never lowered. Sending the counts to an agency needs an agreement first (owner); not built.
 * Pure (no DOM, no storage, no network). Tests: tests/unit/fakjai-logic.test.js, tests/unit/fakjai-stats-s11.test.js. */
(function (root) {
  "use strict";
  const K = 20;
  const V = 1;
  const AGE_BANDS = ["13-17", "18-24", "25-34", "35-44", "45-54", "55+", "unspecified"];
  const GENDERS = ["female", "male", "other", "unspecified"];
  const TOPICS = ["work", "study", "family", "love", "friends", "money", "health", "self", "loss", "other"];
  /** fixed keyword vocabulary: id -> topic + the words that count it (matched locally; only the id is ever kept).
   *  "crisis_signal" is set from the crisis net, never from a word list. @type {Record<string, {topic: string, th: string[], en: string[], zh: string[]}>} */
  const KEYWORDS = {
    tired: { topic: "self", th: ["เหนื่อย", "ล้า", "หมดแรง"], en: ["tired", "exhausted", "worn out"], zh: ["累", "疲惫"] },
    stress: { topic: "self", th: ["เครียด", "กดดัน"], en: ["stress", "pressure"], zh: ["压力", "焦虑"] },
    lonely: { topic: "self", th: ["เหงา", "โดดเดี่ยว", "ไม่มีใคร"], en: ["lonely", "alone"], zh: ["孤独", "寂寞"] },
    worry: { topic: "self", th: ["กังวล", "กลัว"], en: ["worried", "anxious", "afraid"], zh: ["担心", "害怕"] },
    sleep: { topic: "health", th: ["นอนไม่หลับ", "หลับไม่ลง"], en: ["can't sleep", "cannot sleep", "insomnia"], zh: ["失眠", "睡不着"] },
    work: { topic: "work", th: ["งาน", "เจ้านาย", "หัวหน้า", "ออฟฟิศ"], en: ["work", "job", "boss", "office"], zh: ["工作", "老板", "上班"] },
    study: { topic: "study", th: ["สอบ", "เรียน", "การบ้าน", "เกรด"], en: ["exam", "school", "study", "grades"], zh: ["考试", "学习", "成绩"] },
    family: { topic: "family", th: ["พ่อ", "แม่", "ครอบครัว", "ที่บ้าน"], en: ["family", "parents", "mom", "dad"], zh: ["家人", "父母", "爸爸", "妈妈"] },
    breakup: { topic: "love", th: ["อกหัก", "เลิกกัน", "แฟน"], en: ["breakup", "broke up", "boyfriend", "girlfriend"], zh: ["分手", "男朋友", "女朋友"] },
    friends: { topic: "friends", th: ["เพื่อน"], en: ["friend"], zh: ["朋友"] },
    money: { topic: "money", th: ["เงิน", "หนี้"], en: ["money", "debt"], zh: ["钱", "债"] },
    loss: { topic: "loss", th: ["สูญเสีย", "เสียชีวิต", "จากไปแล้ว"], en: ["passed away", "grief", "lost my"], zh: ["去世", "失去"] },
    crisis_signal: { topic: "self", th: [], en: [], zh: [] },
  };
  const KEYWORD_IDS = Object.keys(KEYWORDS);
  const FIELDS = ["v", "period", "ageBand", "gender", "topic", "keywords"];
  /** the schema, as data (for the docs and the expert) */
  const SCHEMA = Object.freeze({
    version: V, k: K,
    fields: {
      v: "schema version (number)", period: "month YYYY-MM", ageBand: AGE_BANDS.join(" | "), gender: GENDERS.join(" | ") + " (only if given)",
      topic: TOPICS.join(" | "), keywords: "ids from the fixed list: " + KEYWORD_IDS.join(", "),
    },
    never: ["raw text", "names", "contact details", "device or network ids", "exact time", "location"],
  });

  /** true when r has exactly the schema's fields and every value is from the schema (so no free text can ride along)
   *  @param {any} r */
  function validRecord(r) {
    if (!r || typeof r !== "object" || Array.isArray(r)) return false;
    const keys = Object.keys(r);
    if (keys.length !== FIELDS.length || !FIELDS.every(f => keys.includes(f))) return false;
    if (r.v !== V || typeof r.period !== "string" || !/^\d{4}-(0[1-9]|1[0-2])$/.test(r.period)) return false;
    if (!AGE_BANDS.includes(r.ageBand) || !GENDERS.includes(r.gender) || !TOPICS.includes(r.topic)) return false;
    if (!Array.isArray(r.keywords) || r.keywords.length > KEYWORD_IDS.length) return false;
    return r.keywords.every((/** @type {any} */ k, /** @type {number} */ i) => KEYWORD_IDS.includes(k) && r.keywords.indexOf(k) === i);
  }
  /** keyword ids found in the texts (fixed list only) @param {string[]} texts */
  function keywordsIn(texts) {
    const t = (texts || []).map(x => String(x == null ? "" : x)).join("\n").toLowerCase();
    return KEYWORD_IDS.filter(id => { const w = KEYWORDS[id]; return w.th.concat(w.en, w.zh).some(x => t.includes(x.toLowerCase())); });
  }
  /** the topic: the life area (work, family, ...) with the most keyword hits (ties: list order); feelings alone ("self":
   *  tired, stressed, lonely, worried) only when no life area was named; else "other" @param {string[]} ids */
  function topicOf(ids) {
    /** @type {Record<string, number>} */ const n = {};
    for (const id of ids) { const tp = KEYWORDS[id] && KEYWORDS[id].topic; if (tp && id !== "crisis_signal") n[tp] = (n[tp] || 0) + 1; }
    let best = "other", max = 0;
    for (const tp of TOPICS) if (tp !== "self" && (n[tp] || 0) > max) { best = tp; max = n[tp]; }
    return max ? best : n.self ? "self" : "other";
  }
  /** a schema record from one conversation: ids and bands only, never the text
   *  @param {{texts?: string[], ageBand?: string, gender?: string, crisis?: boolean, now?: Date}} o */
  function makeRecord(o) {
    const now = o && o.now instanceof Date ? o.now : new Date();
    const ids = keywordsIn((o && o.texts) || []);
    if (o && o.crisis && !ids.includes("crisis_signal")) ids.push("crisis_signal");
    const kw = KEYWORD_IDS.filter(id => ids.includes(id));
    const r = {
      v: V,
      period: now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0"),
      ageBand: o && AGE_BANDS.includes(String(o.ageBand)) ? String(o.ageBand) : "unspecified",
      gender: o && GENDERS.includes(String(o.gender)) ? String(o.gender) : "unspecified",
      topic: topicOf(kw),
      keywords: kw,
    };
    return validRecord(r) ? r : null;
  }
  /** one field's counts with small cells hidden (primary: n < k; secondary: hide the smallest shown cells until the hidden
   *  total is 0 or at least k). Hidden cells are left out. @param {Record<string, number>} counts @param {number} k */
  function suppress(counts, k) {
    const cells = Object.keys(counts).map(c => [c, counts[c]]).filter(x => x[1] > 0);
    const hidden = new Set(cells.filter(x => x[1] < k).map(x => x[0]));
    let sum = cells.filter(x => hidden.has(x[0])).reduce((a, x) => a + /** @type {number} */ (x[1]), 0);
    const shown = cells.filter(x => !hidden.has(x[0])).sort((a, b) => /** @type {number} */ (a[1]) - /** @type {number} */ (b[1]));
    while (sum > 0 && sum < k && shown.length) { const x = /** @type {any[]} */ (shown.shift()); hidden.add(x[0]); sum += x[1]; }
    /** @type {Record<string, number>} */ const out = {};
    for (const x of cells) if (!hidden.has(x[0])) out[x[0]] = /** @type {number} */ (x[1]);
    return { out, hid: hidden.size > 0 };
  }
  /** the anonymous summary of local records. Invalid records are ignored. Every count shown is >= k.
   *  @param {any[]} records @param {{k?: number}} [o] */
  function aggregate(records, o) {
    const k = Math.max(K, Number(o && o.k) || K);
    const list = (records || []).filter(validRecord);
    const n = list.length;
    /** @param {(r: any) => string[]} f */
    const count = f => { /** @type {Record<string, number>} */ const c = {}; for (const r of list) for (const v of f(r)) c[v] = (c[v] || 0) + 1; return c; };
    const parts = {
      byPeriod: suppress(count(r => [r.period]), k), byAgeBand: suppress(count(r => [r.ageBand]), k),
      byGender: suppress(count(r => [r.gender]), k), byTopic: suppress(count(r => [r.topic]), k),
    };
    const kwc = count(r => r.keywords);
    /** @type {Record<string, number>} */ const byKeyword = {};
    let kwHidden = false;
    // complementary suppression: {with, without} must each be 0 or >= k, else total - count would point at a small group
    for (const id of Object.keys(kwc)) {
      const p = suppress({ with: kwc[id], without: n - kwc[id] }, k);
      if (p.out.with !== undefined) byKeyword[id] = kwc[id]; else kwHidden = true;
    }
    const enough = n >= k;
    /** @param {{out: Record<string, number>}} p */
    const show = p => (enough ? p.out : {});
    return {
      v: V, k, total: enough ? n : null,
      byPeriod: show(parts.byPeriod), byAgeBand: show(parts.byAgeBand), byGender: show(parts.byGender), byTopic: show(parts.byTopic),
      byKeyword: enough ? byKeyword : {},
      someHidden: !enough ? n > 0 : (kwHidden || Object.keys(parts).some(p => /** @type {any} */ (parts)[p].hid)),
    };
  }

  const api = { K, V, AGE_BANDS, GENDERS, TOPICS, KEYWORDS, KEYWORD_IDS, FIELDS, SCHEMA, validRecord, keywordsIn, topicOf, makeRecord, suppress, aggregate };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else /** @type {any} */ (root).LQFakjaiStats = api;
})(typeof window !== "undefined" ? window : globalThis);
