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
 * H2 (owner entry 223, lane intent-1228; tests/unit/hoochat-intent-1228.test.js): for the EN and ZH indexes the matcher no longer uses the Thai
 *   spaceless character grams: lexNormalize() gives word tokens (English: contractions, stop words, light stems, synonym FAMILIES such as
 *   boyfriend / girlfriend / lover; Chinese: particles dropped, the same kind of families), features are word uni+bigrams (EN) or character uni+bigrams
 *   and words (ZH), keywords come from the per-language keywords_en / keywords_zh of "extend" records (whole words only), and the decision uses its
 *   own thresholds (LEX). The Thai index is untouched (buildIndex(bank, {lang, lex: false}) also gives the old path for en / zh). Set with
 *   leave-one-out on the bank's own phrasings and on the builder's own dev sets, never on the locked blind testset.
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
  function questionHeadText(raw) {
    var t = String(raw == null ? "" : raw).normalize("NFKC").replace(HIDDEN, "");
    if (FOLLOW_START.test(t)) return null;
    var text = t.replace(TAIL_CLAUSE, ""), head = normalize(text);
    return head.replace(TIME, "").length >= HEAD_MIN ? text : null;
  }
  function questionHead(raw) { var h = questionHeadText(raw); return h == null ? null : normalize(h); }
  /** H2: the scoring text of a message for an index: the Thai spaceless form, or the lexical token string of an English / Chinese index */
  function prepFor(ix, text) { return ix && ix.lex ? lexNormalize(text, ix.lang) : normalize(text); }
  var FOLLOW_LEAD_LEX = /^\s*(?:and then|and what about|and how about|what about|how about|and|then|so|那么|那|还有)\s*/i;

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

  // ---- H2: the lexical path of the English and Chinese indexes ----
  /** English stop words (pronouns, articles, prepositions, light verbs); question words, negations and modals are KEPT: they carry the intent */
  var EN_STOP = {};
  ("a an the i me my mine myself we our us you your yours he him his she her hers it its they them their am are is was were be been being do does did " +
    "have has had of in on at for with about as by from to and or but this that these those there here just really very please some any so than then " +
    "also too get got gonna going im ive id ill thats whats").split(" ").forEach(function (w) { EN_STOP[w] = 1; });
  /** English synonym FAMILIES: every word of a row folds to its first entry (general vocabulary, never a test sentence) */
  var EN_FAMILIES = [
    ["lover", "boyfriend", "girlfriend", "bf", "gf", "lover", "sweetheart", "fiance", "fiancee", "darling", "babe", "significant other", "other half", "man i am seeing", "boyfriends", "girlfriends"],
    ["ex", "ex", "exboyfriend", "exgirlfriend", "former partner", "former lover", "old flame", "exes"],
    ["spouse", "spouse", "husband", "wife", "hubby", "partner in life"],
    ["marry", "marry", "married", "marriage", "wedding", "wed", "weddings", "nuptials", "tie the knot", "get hitched"],
    ["job", "job", "jobs", "employment", "career", "occupation", "profession", "vocation", "livelihood", "workplace"],
    ["work", "work", "working", "works", "worked"],
    ["boss", "boss", "manager", "supervisor", "superior", "bosses", "employer", "line manager", "higher up", "higherup"],
    ["colleague", "colleague", "colleagues", "coworker", "coworkers", "workmate", "workmates", "teammate", "teammates", "associate"],
    ["resign", "resign", "quit", "quitting", "resignation", "hand in my notice", "leave my job", "switch jobs", "change jobs", "jump ship"],
    ["pay", "pay", "salary", "wage", "wages", "raise", "pay rise", "pay raise", "income", "earnings", "remuneration"],
    ["promotion", "promotion", "promoted", "promote", "move up the ladder", "climb the ladder", "advance", "advancement", "upgrade"],
    ["money", "money", "cash", "funds", "finances", "financial", "finance", "wallet", "savings", "wealth", "fortune in money", "monetary", "income"],
    ["debt", "debt", "debts", "loan", "loans", "owe", "owed", "owing", "arrears", "liabilities", "credit card bills"],
    ["borrow", "borrow", "borrowed", "borrowing", "lend", "lent", "lending", "loan out"],
    ["business", "business", "businesses", "company", "startup", "venture", "enterprise", "firm", "store", "shop", "stall", "restaurant", "cafe", "outlet", "brand", "trade"],
    ["partner", "partner", "partners", "cofounder", "co founder", "associate in business", "business associate", "business partner"],
    ["sales", "sales", "revenue", "turnover", "customers", "orders", "takings", "business is slow", "profits"],
    ["close", "close", "shut", "shut down", "wind up", "fold", "closing", "closure", "stop trading", "give up"],
    ["contract", "contract", "agreement", "deal", "paperwork", "sign", "signing", "signed"],
    ["home", "home", "house", "houses", "flat", "apartment", "condo", "condominium", "residence", "dwelling", "property", "properties", "land", "plot", "place to live"],
    ["move", "move", "moving", "relocate", "relocating", "relocation", "shift", "move out", "change address", "resettle", "emigrate", "immigrate", "migrate"],
    ["abroad", "abroad", "overseas", "foreign", "another country", "other country", "foreign country", "overseas"],
    ["buy", "buy", "buying", "acquire", "invest in", "splash out"],
    ["sell", "sell", "selling", "sold", "sale", "put on the market", "offload", "market my"],
    ["mother", "mother", "mom", "mum", "mama", "mommy", "mummy", "mothers"],
    ["father", "father", "dad", "papa", "daddy", "fathers"],
    ["parent", "parent", "parents", "elders", "elderly", "old folks", "grandparents", "grandfather", "grandmother", "grandma", "grandpa", "relatives", "aging", "ageing"],
    ["child", "child", "children", "kid", "kids", "son", "daughter", "baby", "babies", "toddler", "little one", "youngster", "boy", "girl"],
    ["sibling", "sibling", "siblings", "brother", "brothers", "sister", "sisters", "bro", "sis"],
    ["inlaws", "inlaws", "inlaw", "in laws", "in law", "mother in law", "father in law", "his family", "her family", "his parents", "her parents", "their family", "his mother", "her mother", "his folks", "her folks"],
    ["pregnant", "pregnant", "pregnancy", "conceive", "conception", "expecting", "have a baby", "trying for a baby", "start a family", "have kids", "become a parent"],
    ["sick", "sick", "ill", "unwell", "illness", "disease", "bedridden", "patient", "poorly", "ailing", "diseased"],
    ["care", "care", "caring", "caregiver", "caregiving", "caretaker", "look after", "looking after", "take care of", "nurse", "nursing", "tend", "carer"],
    ["sleep", "sleep", "sleeping", "insomnia", "sleepless", "awake", "tossing and turning", "cant sleep", "restless nights", "night", "slept"],
    ["stress", "stress", "stressed", "pressure", "anxious", "anxiety", "tense", "strained", "burnout", "burned out", "overwork", "worry", "worried", "nervous"],
    ["accident", "accident", "accidents", "mishap", "mishaps", "injury", "injuries", "injured", "collision", "crash", "careful", "caution", "cautious", "watch out", "be careful", "precaution", "precautions", "risky"],
    ["single", "single", "alone", "no partner", "unattached", "solo", "lonely love", "dateless"],
    ["meet", "meet", "meeting", "encounter", "find love", "find a partner", "find someone", "soulmate", "true love", "the one", "mr right", "mrs right"],
    ["cheat", "cheat", "cheating", "cheated", "unfaithful", "affair", "infidelity", "betray", "betrayal", "betrayed", "third person", "third party", "another woman", "another man", "other woman", "other man", "two timing", "seeing someone else", "faithful", "loyal", "disloyal", "lying"],
    ["argue", "argue", "arguing", "argument", "arguments", "quarrel", "quarrels", "quarrelling", "fight", "fights", "fighting", "row", "bicker", "bickering", "clash", "squabble", "conflict", "conflicts", "beef", "tension"],
    ["distance", "distance", "long distance", "far apart", "faraway", "far away", "apart", "separated by distance", "different cities", "different countries", "ldr"],
    ["crush", "crush", "secretly like", "secret admirer", "admire", "have a thing for", "secretly in love", "unrequited"],
    ["feel", "think of me", "thinks of me", "fond of", "into me", "likes me", "like me", "attracted to me", "have feelings for", "feelings for me", "does he like", "does she like", "interested in me"],
    ["breakup", "breakup", "break up", "breaking up", "broke up", "split up", "separate", "separation", "end it", "walk away", "let go", "leave him", "leave her", "call it quits", "part ways", "end the relationship"],
    ["return", "return", "come back", "comes back", "get back together", "reunite", "reunion", "reconcile", "reconciliation", "rekindle", "back together", "returns", "returned", "patch up", "make up", "makes up"],
    ["lucky", "lucky", "luck", "fortunate", "auspicious", "propitious", "fortune", "good fortune", "blessed", "favorable", "favourable", "blessing", "blessings", "charmed"],
    ["number", "number", "numbers", "digit", "digits", "licence plate", "license plate", "plate", "phone number"],
    ["color", "color", "colour", "colors", "colours", "shade", "hue", "tint", "tone"],
    ["merit", "merit", "make merit", "temple", "monk", "monks", "pray", "prayer", "shrine", "ritual", "rituals", "offering", "offerings", "karma", "incense", "worship", "pagoda", "blessings"],
    ["charm", "charm", "amulet", "talisman", "lucky charm", "mascot", "crystal", "gemstone", "bracelet", "pendant", "jewelry", "jewellery", "trinket", "ornament"],
    ["dream", "dream", "dreams", "dreamed", "dreamt", "dreaming", "nightmare", "nightmares"],
    ["exam", "exam", "exams", "test", "tests", "examination", "finals", "midterm", "quiz", "entrance exam", "school test"],
    ["study", "study", "studies", "studying", "learn", "learning", "school", "college", "university", "education", "homework", "class", "classes", "lessons", "course work"],
    ["major", "major", "degree", "faculty", "field of study", "subject", "course of study", "discipline", "specialty", "programme", "program"],
    ["scholarship", "scholarship", "scholarships", "grant", "bursary", "bursaries", "funding", "financial aid", "stipend", "fellowship", "sponsorship"],
    ["focus", "focus", "focused", "concentrate", "concentration", "attention", "distracted", "distraction", "zone out", "mind wanders", "wandering", "daydream", "absent minded", "attentive", "stay on task"],
    ["interview", "interview", "interviews", "interviewer", "recruiter", "hiring", "audition", "screening", "application for a job"],
    ["unemployed", "unemployed", "out of work", "jobless", "laid off", "layoff", "no job", "between jobs", "job hunt", "job hunting", "job search", "looking for work", "looking for a job", "redundant", "fired", "unemployment", "workless", "without a job"],
    ["transfer", "transfer", "transferred", "reassigned", "reassign", "posted", "secondment", "relocated by my company", "another branch", "other branch", "another office", "different office", "assignment"],
    ["trip", "trip", "trips", "travel", "traveling", "travelling", "vacation", "holiday", "journey", "tour", "getaway", "flight", "voyage", "tourism", "go on a trip"],
    ["timing", "timing", "time to start", "when to start", "kick off"],
    ["year", "year", "years", "annual", "yearly", "12 months", "twelve months", "new year", "the year ahead", "coming year", "year ahead", "next year"],
    ["bad", "bad", "unlucky", "setback", "setbacks", "slump", "bad patch", "rough patch", "low patch", "downturn", "everything going wrong", "nothing goes right", "jinx", "cursed", "bad luck", "streak", "rough stretch", "bad stretch"],
    ["feng", "feng shui", "fengshui", "direction", "orientation", "facing", "layout", "arrangement", "arrange", "position my bed", "where to place", "energy flow", "qi"],
    ["name", "name", "names", "rename", "nickname", "naming", "title for a baby", "call my baby", "call the baby", "name for"],
    ["personality", "personality", "character", "strengths", "weaknesses", "traits", "nature", "good at", "talents", "talent", "flaws", "qualities", "temperament", "disposition", "weak spots", "strong points"],
    ["lost", "lost", "directionless", "confused", "aimless", "uncertain", "unsure", "adrift", "stuck", "no direction", "purpose", "meaning of life", "purposeless"],
    ["robot", "robot", "bot", "machine", "ai", "artificial intelligence", "chatbot", "human", "real person", "automated", "algorithm", "computer", "program that replies"],
    ["accurate", "accurate", "accuracy", "reliable", "reliability", "trustworthy", "credible", "precise", "correct", "believable", "reasons behind", "basis", "how does it work", "how this works", "how it works", "method", "science", "evidence", "proof"],
    ["again", "again", "another way", "differently", "alternative", "another reading", "different reading", "second opinion", "another angle", "another view", "rephrase", "reinterpret", "re interpret", "new interpretation", "other interpretation"],
    ["hello", "hello", "hi", "hey", "hiya", "howdy", "greetings", "good morning", "good evening", "good afternoon", "yo", "sup"],
    ["thanks", "thanks", "thank", "thx", "thankyou", "cheers", "appreciate", "appreciated", "grateful", "ta", "tysm", "thank you"],
    ["confusing", "confusing", "dont understand", "do not understand", "didnt understand", "not understand", "lost me", "unclear", "go over my head", "over my head", "explain more simply", "simpler", "what do you mean", "i dont get it", "not clear", "make sense"],
    ["windfall", "windfall", "unexpected money", "prize", "prizes", "bonus", "jackpot", "lucky draw", "raffle", "contest", "giveaway", "lottery win", "sudden wealth", "surprise payout", "unplanned cash", "free money", "payout"],
    ["owed", "owed", "pay back", "repay", "repaid", "repayment", "paid back", "recover", "recoverable", "money back", "get back my money", "get it back", "refund", "unpaid", "outstanding", "overdue", "avoid paying", "default"],
    ["sell", "market value", "buyer", "buyers", "listing", "listed", "for sale"]
  ];
  var EN_FOLD = (function () {
    var m = {};
    EN_FAMILIES.forEach(function (fam) {
      var head = fam[0].replace(/[^a-z0-9]+/g, "");
      fam.slice(1).forEach(function (w) { var k = w.toLowerCase().replace(/[^a-z0-9 ]+/g, "").replace(/\s+/g, " ").trim(); if (k && !has(m, k)) m[k] = head; });
      if (!has(m, head)) m[head] = head;
    });
    return m;
  })();
  var EN_PHRASES = Object.keys(EN_FOLD).filter(function (k) { return k.indexOf(" ") >= 0; }).sort(function (a, b) { return b.length - a.length; });
  /** a light English stemmer (the same on both sides, so stems need not be words) @param {string} w */
  function enStem(w) {
    if (w.length <= 3) return w;
    if (/ies$/.test(w) && w.length > 4) w = w.slice(0, -3) + "y";
    else if (/(?:ss|us|is)$/.test(w)) return w;
    else if (/(?:ches|shes|xes|sses|zes)$/.test(w)) w = w.slice(0, -2);
    else if (/s$/.test(w)) w = w.slice(0, -1);
    if (w.length > 5 && /ing$/.test(w)) { w = w.slice(0, -3); if (/(.)\1$/.test(w) && !/(?:ll|ss|zz)$/.test(w)) w = w.slice(0, -1); }
    else if (w.length > 4 && /ed$/.test(w)) { w = w.slice(0, -2); if (/(.)\1$/.test(w) && !/(?:ll|ss|zz)$/.test(w)) w = w.slice(0, -1); }
    if (w.length > 4 && /e$/.test(w)) w = w.slice(0, -1);
    if (w.length > 3 && /y$/.test(w)) w = w.slice(0, -1) + "i";
    return w;
  }
  /** Chinese particles dropped (they end questions and carry no topic) and families folded (longest first) */
  var ZH_DROP = /[的了吗呢吧啊呀嘛哦啦么哈嗯哎唉喔呐]/g;
  var ZH_FAMILIES = [
    ["对象", "男朋友", "女朋友", "男友", "女友", "男票", "女票", "对象", "恋人", "情人", "另一半", "伴侣", "爱人", "心上人", "意中人"],
    ["前任", "前任", "前男友", "前女友", "前夫", "前妻", "旧爱"],
    ["配偶", "老公", "老婆", "丈夫", "妻子", "先生", "太太", "配偶", "夫妻", "夫妇"],
    ["结婚", "结婚", "成婚", "嫁人", "嫁给", "娶", "婚礼", "婚宴", "办婚礼", "步入婚姻", "领证", "登记", "完婚", "出嫁", "结为夫妻", "成家"],
    ["工作", "工作", "职业", "事业", "职位", "岗位", "上班", "就业", "职场"],
    ["老板", "老板", "上司", "领导", "上级", "主管", "经理", "boss"],
    ["同事", "同事", "同僚", "团队成员", "队友"],
    ["辞职", "辞职", "离职", "跳槽", "炒老板", "换工作", "转行", "另谋高就", "不干了", "递辞呈", "辞呈", "炒鱿鱼"],
    ["涨薪", "涨薪", "加薪", "涨工资", "升薪", "提薪", "薪水", "薪资", "工资", "收入", "薪酬"],
    ["升职", "升职", "晋升", "升迁", "提拔", "升官", "高升"],
    ["钱", "钱", "金钱", "资金", "财运", "财务", "经济", "财富", "财", "手头", "存款", "进账", "现金"],
    ["债", "债务", "负债", "欠款", "欠债", "借款", "欠钱", "欠", "债", "贷款", "信用卡"],
    ["生意", "生意", "公司", "创业", "店", "商店", "店铺", "铺子", "餐厅", "咖啡店", "企业", "事业单位", "门店", "买卖", "开店", "品牌", "开公司"],
    ["合伙", "合伙人", "合伙", "搭档", "合作伙伴", "股东", "合作人"],
    ["营业额", "销量", "销售", "业绩", "客人", "客流", "订单", "营收", "营业额", "顾客"],
    ["停业", "关店", "倒闭", "收摊", "结束生意", "歇业", "清盘"],
    ["合同", "合同", "合约", "协议", "签约", "签字", "签署", "签订"],
    ["房子", "房子", "房", "住宅", "公寓", "楼盘", "房产", "房屋", "住房", "新房", "旧房", "物业", "地皮", "土地", "宅"],
    ["搬家", "搬家", "迁居", "乔迁", "搬迁", "搬新家", "搬进", "换住处", "搬走", "移居", "搬到", "迁往", "搬去"],
    ["国外", "国外", "海外", "外国", "出国", "国外工作", "异国", "境外", "异乡"],
    ["买", "买", "购买", "入手", "购入", "购置", "买入", "置办", "添置", "置业"],
    ["卖", "卖", "出售", "出手", "转让", "脱手", "变卖", "售出", "卖掉", "挂牌"],
    ["妈妈", "妈妈", "母亲", "老妈", "妈", "娘", "家母"],
    ["爸爸", "爸爸", "父亲", "老爸", "爸", "家父"],
    ["父母", "父母", "爸妈", "双亲", "长辈", "老人", "二老", "老人家", "爷爷", "奶奶", "外公", "外婆", "祖父", "祖母", "家里的老人"],
    ["孩子", "孩子", "小孩", "儿子", "女儿", "宝宝", "小朋友", "娃", "子女", "儿女", "宝贝", "幼儿", "子嗣", "后代"],
    ["兄弟姐妹", "兄弟姐妹", "哥哥", "姐姐", "弟弟", "妹妹", "兄妹", "姐妹", "兄弟", "手足", "兄姐", "哥", "姐", "弟", "妹"],
    ["婆家", "婆家", "岳父岳母", "公婆", "岳父", "岳母", "婆婆", "对方家人", "对方父母", "男友家人", "他家人", "她家人", "他妈妈", "他母亲", "对方家里", "女朋友家里", "男朋友的家人", "男朋友家人"],
    ["怀孕", "怀孕", "怀上", "备孕", "有宝宝", "要孩子", "生孩子", "当妈妈", "当爸爸", "怀上孩子", "想生", "生宝宝", "有喜", "要小孩", "想要孩子", "想要小孩"],
    ["生病", "生病", "患病", "卧床", "病人", "有病", "重病", "病重", "病榻", "病患", "不舒服"],
    ["照顾", "照顾", "照料", "护理", "看护", "照护", "陪护", "服侍", "侍奉", "赡养", "关照", "调养", "养生", "保养", "关心"],
    ["失眠", "失眠", "睡不着", "睡不好", "睡眠", "睡眠差", "整夜", "难以入睡", "彻夜", "睡不安稳", "夜里醒", "睡不踏实", "睡眠不好"],
    ["压力", "压力", "焦虑", "紧张", "压力大", "紧绷", "心累", "烦躁", "精神紧绷", "高压", "操心"],
    ["意外", "意外", "事故", "受伤", "小心", "提防", "谨慎", "防范", "留意", "注意安全", "危险", "出事", "格外谨慎", "容易受伤"],
    ["单身", "单身", "脱单", "没对象", "孤身", "光棍", "没有对象", "母胎单身", "独身"],
    ["遇到", "遇到", "遇见", "碰到", "邂逅", "找对象", "找到对象", "真命天子", "真命天女", "对的人", "有缘人", "桃花", "姻缘", "缘分", "恋爱", "谈恋爱", "红鸾", "良缘", "合适的人"],
    ["出轨", "出轨", "劈腿", "外遇", "背叛", "第三者", "小三", "偷吃", "不忠", "脚踏两条船", "红杏出墙", "有外心", "隐瞒"],
    ["吵架", "吵架", "争吵", "争执", "吵", "吵得", "拌嘴", "闹矛盾", "矛盾", "冲突", "闹翻", "不和", "斗嘴", "吵闹", "闹别扭", "冷战"],
    ["异地", "异地", "异地恋", "远距离", "距离太远", "相隔两地", "两地", "分隔两地", "异国恋", "隔着"],
    ["暗恋", "暗恋", "偷偷喜欢", "暗自喜欢", "单恋", "默默喜欢", "悄悄喜欢", "暗暗喜欢"],
    ["好感", "好感", "喜欢我", "有感觉", "在意我", "对我有意思", "感觉", "在乎", "心意", "想法", "怎么想", "喜不喜欢", "暧昧", "是认真的", "认真", "心思"],
    ["分手", "分手", "放手", "离开", "分开", "断了", "结束这段", "结束关系", "离开他", "离开她", "了断", "不再联系", "散了", "一刀两断", "放下", "分了"],
    ["复合", "复合", "回头", "回来", "重新在一起", "和好", "回到我身边", "重归于好", "破镜重圆", "吃回头草", "挽回", "再续前缘", "回心转意"],
    ["吉利", "吉利", "幸运", "吉祥", "运气", "福气", "好运", "吉", "福", "旺", "开运", "招财", "转运", "运势", "走运"],
    ["数字", "数字", "号码", "数目", "号", "手机号", "车牌"],
    ["颜色", "颜色", "色彩", "色", "色调", "配色", "穿什么色"],
    ["积德", "积德", "祈福", "功德", "做善事", "烧香", "拜拜", "寺庙", "庙", "供养", "法事", "拜佛", "上香", "供奉", "还愿", "求神", "祭拜", "拜神", "善事", "行善", "僧人", "和尚", "庙里"],
    ["护身符", "护身符", "吉祥物", "手串", "水晶", "摆件", "饰品", "挂件", "平安符", "开运饰品", "物件", "小物件", "貔貅", "佛珠", "戴什么", "带什么", "手链", "玉"],
    ["梦", "梦", "做梦", "梦见", "梦到", "解梦", "噩梦", "梦境", "梦想"],
    ["考试", "考试", "考", "测验", "高考", "期末考", "考核", "测试", "应试", "统考", "考场", "应考", "笔试", "会考", "月考"],
    ["学习", "学习", "读书", "念书", "功课", "上课", "学业", "学校", "上学", "课业", "作业", "温习", "复习", "学习成绩", "成绩", "读"],
    ["专业", "专业", "学科", "系", "院系", "方向", "选专业", "报考", "科系", "学系", "志愿", "学位"],
    ["奖学金", "奖学金", "助学金", "资助", "助学", "奖励金", "补助", "奖助", "助学贷款", "津贴"],
    ["专注", "专注", "注意力", "集中", "分心", "走神", "专心", "静不下心", "不集中", "心不在焉", "注意力不集中", "开小差", "没法集中"],
    ["面试", "面试", "应聘", "面谈", "招聘", "录取", "求职面试", "笔试面试", "投简历", "简历", "试镜"],
    ["失业", "失业", "待业", "找工作", "求职", "没工作", "下岗", "被裁", "被辞退", "无业", "找事做", "裁员", "找活", "失去工作"],
    ["调动", "调动", "调职", "外派", "调岗", "调去", "派驻", "分公司", "另一个地方上班", "调到", "换岗位", "被派到", "转调", "异动"],
    ["旅行", "旅行", "旅游", "出游", "出行", "出门", "度假", "出远门", "游玩", "行程", "旅程", "出差", "远行", "观光", "走一趟"],
    ["吉时", "吉时", "时辰", "良辰", "时机", "吉日", "黄道吉日", "好日子", "良辰吉日", "日子", "择日", "选日子", "日期", "挑日子", "时间点", "好时间"],
    ["明年", "明年", "来年", "新的一年", "下一年", "新年", "今后一年", "往后一年"],
    ["低谷", "低谷", "背运", "倒霉", "不顺", "走霉运", "低潮", "霉运", "诸事不顺", "什么都不顺", "运势低", "坎坷", "逆境", "走下坡", "衰"],
    ["风水", "风水", "朝向", "方位", "布局", "格局", "坐向", "摆放", "大门", "床位", "摆设", "气场", "方向"],
    ["名字", "名字", "取名", "起名", "改名", "名称", "乳名", "小名", "命名", "姓名", "取个名"],
    ["性格", "性格", "优点", "缺点", "个性", "品性", "脾气", "特点", "长处", "短处", "擅长", "不足", "天性", "特质", "性情", "人品"],
    ["迷茫", "迷茫", "迷惘", "困惑", "没方向", "找不到方向", "不知所措", "不知道怎么办", "茫然", "彷徨", "无所适从", "没有方向", "看不到出路", "不清楚自己想要什么", "迷失"],
    ["机器人", "机器人", "人工智能", "ai", "机器", "真人", "程序", "智能", "chatgpt", "电脑"],
    ["准", "准", "准不准", "可信", "靠谱", "可靠", "可信吗", "准确", "灵不灵", "灵验", "有依据", "依据", "原理", "怎么运作", "怎么算", "怎么得出", "怎么来的", "科学", "运作"],
    ["再", "再", "换一种", "换个角度", "换个说法", "另一个角度", "不同角度", "别的看法", "重新解读", "换种方式", "另一种", "重新", "换个", "不同的解释", "再讲一次", "再说一遍", "别的解读"],
    ["你好", "你好", "您好", "嗨", "哈喽", "早上好", "晚上好", "下午好", "早安", "午安", "晚安", "在吗", "hello", "hi", "hey"],
    ["谢谢", "谢谢", "多谢", "感谢", "谢啦", "谢谢你", "非常感谢", "感激", "太谢谢", "thanks", "thx", "辛苦了"],
    ["没听懂", "没听懂", "不懂", "没明白", "看不懂", "听不懂", "不明白", "搞不懂", "没看懂", "说清楚", "不太懂", "解释一下", "说简单", "简单一点", "什么意思", "没懂", "不理解"],
    ["意外之财", "意外之财", "横财", "中奖", "奖金", "大奖", "抽奖", "彩金", "奖品", "天降", "不劳而获", "红包", "偏财", "福利"],
    ["要回", "要回", "收回", "追回", "拿回", "讨回", "还钱", "还款", "归还", "不还", "拖欠", "欠我", "借出", "借给", "追债", "要账", "收账", "拖欠货款", "还给我", "回款"]
  ];
  var ZH_PAIRS = (function () {
    var out = [];
    ZH_FAMILIES.forEach(function (fam) { fam.slice(1).forEach(function (w) { if (w !== fam[0] && /[\u3400-\u9fff]/.test(w)) out.push([w, fam[0]]); }); });
    // longest first, so "男朋友" is folded before "男友" and "前男友" before "男朋友"
    out.sort(function (a, b) { return b[0].length - a[0].length; });
    return out;
  })();
  var LEX_TIME_EN = /\b(?:next month|this month|nextmonth|thismonth|recently|these days|lately|right now|at the moment|nowadays)\b/g;

  /**
   * H2: the comparable token string of a message for an English / Chinese index (never for Thai). English: words (contractions opened,
   * address words and stop words dropped, month words dropped, synonym families folded, light stems), joined by spaces. Chinese: particles
   * dropped, synonym families folded, joined without spaces. @param {any} text @param {string} lang @returns {string}
   */
  function lexNormalize(text, lang) {
    var t = String(text == null ? "" : text).normalize("NFKC").replace(HIDDEN, "").toLowerCase();
    if (lang === "zh") {
      t = t.replace(/5{3,}|哈{2,}/g, "").replace(/(?:胡大师|大师|masterhoo)/g, "").replace(/下个月|下月|这个月|本月|最近|近期|这段时间|近来|最近一段时间/g, "");
      t = t.replace(/[^\p{L}\p{N}]+/gu, "");
      ZH_PAIRS.forEach(function (p) { if (t.indexOf(p[0]) >= 0) t = t.split(p[0]).join(p[1]); });
      return t.replace(ZH_DROP, "");
    }
    t = t.replace(/\bu\b/g, "you").replace(/\bur\b/g, "your").replace(/\bpls\b|\bplz\b/g, " ").replace(/\bwanna\b/g, "want to").replace(/\bgonna\b/g, "going to");
    t = t.replace(/can[’']?t\b/g, "cannot").replace(/won[’']?t\b/g, "will not").replace(/n[’']t\b/g, " not").replace(/[’']/g, "");
    t = t.replace(/\b(?:hoo|dr|doctor|master hoo|masterhoo)\b/g, " ").replace(LEX_TIME_EN, " ");
    t = " " + t.replace(/[^a-z0-9\u00c0-\u024f]+/g, " ").replace(/\s+/g, " ").trim() + " ";
    EN_PHRASES.forEach(function (ph) { if (t.indexOf(ph) >= 0) t = t.split(" " + ph + " ").join(" " + EN_FOLD[ph] + " "); });
    var out = [];
    t.trim().split(" ").forEach(function (w) {
      if (!w) return;
      var f = has(EN_FOLD, w) ? EN_FOLD[w] : w;
      if (EN_STOP[f] === 1 && f === w) return;
      if (has(EN_FOLD, f)) { out.push(EN_FOLD[f]); return; }
      var s = enStem(f);
      out.push(has(EN_FOLD, s) ? EN_FOLD[s] : s);
    });
    return out.join(" ");
  }
  /** the features of a lexNormalize() string: English word uni+bigrams; Chinese character uni+bigrams (and words when the browser segments Chinese)
   *  @param {string} n @param {string} lang @returns {Object<string, number>} */
  var SEG_ZH = (function () { try { return typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter("zh", { granularity: "word" }) : null; } catch (e) { return null; } })();
  function lexFeats(n, lang) {
    var out = {};
    if (!n) return out;
    if (lang === "zh") {
      var chars = Array.from(n);
      chars.forEach(function (c, i) {
        if (/[\u3400-\u9fff]/.test(c)) out["\u0002" + c] = 1;
        if (i + 1 < chars.length) out[c + chars[i + 1]] = 1;
      });
      if (SEG_ZH) { var it = SEG_ZH.segment(n)[Symbol.iterator](), x; while (!(x = it.next()).done) if (x.value.isWordLike && x.value.segment.length >= 2) out["\u0001" + x.value.segment] = 1; }
      return out;
    }
    var ws = n.split(" ");
    ws.forEach(function (w, i) { out[w] = 1; if (i + 1 < ws.length) out[w + " " + ws[i + 1]] = 1; });
    return out;
  }
  /** the decision thresholds of the lexical path (set with leave-one-out on the bank's own phrasings and the builder's dev set A) */
  /** a message the lexical path recognises almost nothing of (best score below this) may still get the old path's ONE clarifying question */
  var LEX_VAGUE = 0.04;
  var LEXMIX = { centroid: 1, best: 0, kw: KW_LIFT, topic: TOPIC_LIFT };
  var LEX = { answer: 0.12, margin: 0.03, rawMin: 0.10, agreeRatio: 0.6, weakRaw: 0.12, clarify: 0.12, sensitive: { answer: 0.35, margin: 0.10 }, chipMin: 0.08, multiMargin: 0.06, multiMarginSensitive: 0.15 };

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
    var B = BK(), topics = [], intents = [], answers = [], errors = [], seen = {}, extendsList = [];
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
            keywords: r.keywords || [], keywordsEn: [], keywordsZh: [],
            phrasings: { th: r.phrasings || [], en: r.phrasings_en || [], zh: r.phrasings_zh || [] } });
        } else if (r.type === "extend") {
          // H2: more matching data for an EXISTING intent (keywords and phrasings per language); never for a sensitive / care intent
          var okE = ["type", "intent", "keywords", "keywords_en", "keywords_zh", "phrasings", "phrasings_en", "phrasings_zh", "note"];
          Object.keys(r).forEach(function (k) { if (okE.indexOf(k) < 0) p.push("unknown field: " + k); });
          if (!ID_RE.test(str(r.intent))) p.push("intent");
          ["keywords", "keywords_en", "keywords_zh"].forEach(function (k) { if (k in r && !listOk(r[k], 80)) p.push(k); });
          ["phrasings", "phrasings_en", "phrasings_zh"].forEach(function (k) { if (k in r && !listOk(r[k], 200)) p.push(k); });
          if (!p.length) extendsList.push({ r: r, line: i + 1, file: file });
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
    // H2: extend records merge into their intent (an unknown or a sensitive / care intent is an error: those routes stay with the fixed paths)
    extendsList.forEach(function (e) {
      var x = intents.filter(function (y) { return y.id === e.r.intent; })[0];
      if (!x) { errors.push({ line: e.line, file: e.file, id: e.r.intent, problems: ["extend: unknown intent"] }); return; }
      if (x.sensitive || x.care) { errors.push({ line: e.line, file: e.file, id: e.r.intent, problems: ["extend: never a sensitive / care intent"] }); return; }
      x.keywords = x.keywords.concat(e.r.keywords || []); x.keywordsEn = x.keywordsEn.concat(e.r.keywords_en || []); x.keywordsZh = x.keywordsZh.concat(e.r.keywords_zh || []);
      ["th", "en", "zh"].forEach(function (l) { x.phrasings[l] = x.phrasings[l].concat(e.r[l === "th" ? "phrasings" : "phrasings_" + l] || []); });
    });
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
    var lex = lang !== "th" && !(o && o.lex === false);
    var ix = { lang: lang, lex: lex, T: lex ? LEX : THRESHOLDS, mix: lex ? LEXMIX : MIX, topics: {}, intents: {}, answers: {}, idf: {}, unseen: 0, list: [] };
    var prep = function (p) { return lex ? lexNormalize(p, lang) : normalize(p); };
    var featsOf = function (n) { return lex ? lexFeats(n, lang) : feats(n); };
    (bank.topics || []).forEach(function (t) { ix.topics[t.id] = { id: t.id, label: t.label, legacy: t.legacy, kw: lex ? [] : (t.keywords || []).map(normalize).filter(Boolean) }; });
    var df = {};
    (bank.intents || []).forEach(function (x) {
      if (!ix.topics[x.topic]) return;
      var ph = (x.phrasings[lang] || []).map(function (p) { var n = prep(p); return { n: n, g: featsOf(n) }; }).filter(function (p) { return p.n; });
      var it = { id: x.id, topic: x.topic, label: x.label, sensitive: x.sensitive === true, care: x.care === true, panel: x.panel === true, legacy: ix.topics[x.topic].legacy,
        kw: (lex ? (lang === "en" ? x.keywordsEn : x.keywordsZh) || [] : x.keywords || []).map(prep).filter(Boolean), ph: ph };
      var seen = {};
      ph.forEach(function (p) { Object.keys(p.g).forEach(function (g) { if (!seen[g]) { seen[g] = 1; df[g] = (df[g] || 0) + 1; } }); });
      ix.intents[x.id] = it; ix.list.push(it);
    });
    var N = Math.max(1, ix.list.length);
    Object.keys(df).forEach(function (g) { ix.idf[g] = Math.log(1 + N / df[g]); });
    ix.unseen = Math.log(1 + N);
    (bank.answers || []).forEach(function (a) { if (a.lang === lang && ix.intents[a.intent]) (ix.answers[a.intent] = ix.answers[a.intent] || []).push(a); });
    if (lex) ix.old = buildIndex(bank, { lang: lang, lex: false });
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
  /** H2: where a keyword sits in a lexNormalize() string, as [from, to] character spans. English: its words in order as whole words, up to 2 other
   *  words between two of them ("open my own small shop" holds "open business"). Chinese: a substring; "A*B" = A, then B within 8 characters. */
  function lexKwSpans(lang, n, k) {
    var out = [], at, i;
    if (lang === "zh") {
      var parts = k.split("*");
      for (at = n.indexOf(parts[0]); at >= 0; at = n.indexOf(parts[0], at + 1)) {
        var end = at + parts[0].length, ok = true;
        for (i = 1; i < parts.length && ok; i++) { var nx = n.indexOf(parts[i], end); if (nx < 0 || nx - end > 8) ok = false; else end = nx + parts[i].length; }
        if (ok) out.push([at, end]);
      }
      return out;
    }
    var qt = n.split(" "), kt = k.split(" "), pos = [], c = 0;
    qt.forEach(function (w) { pos.push(c); c += w.length + 1; });
    for (i = 0; i < qt.length; i++) {
      if (qt[i] !== kt[0]) continue;
      var last = i, j = 1;
      for (; j < kt.length; j++) {
        var f = -1;
        for (var g = last + 1; g <= last + 3 && g < qt.length; g++) if (qt[g] === kt[j]) { f = g; break; }
        if (f < 0) break;
        last = f;
      }
      if (j === kt.length) out.push([pos[i], pos[last] + qt[last].length]);
    }
    return out;
  }
  /** cosine of two unit vectors */
  function cosOf(a, b) { var d = 0; Object.keys(a).forEach(function (k) { if (b[k]) d += a[k] * b[k]; }); return d; }
  /** every intent's score for a normalized text, best first @param {any} ix @param {string} n */
  function scoreAll(ix, n) {
    var q = ix.lex ? lexFeats(n, ix.lang) : feats(n), qv = unit(ix, q), topicHit = {};
    // H2: English keywords are whole words (padded with spaces); Chinese keywords are substrings of the folded text
    Object.keys(ix.topics).forEach(function (t) { if (ix.topics[t].kw.some(function (k) { return n.indexOf(k) >= 0; })) topicHit[t] = true; });
    // intent keyword spans; a hit lying wholly inside another intent's LONGER hit does not count ("ฤกษ์" inside "ฤกษ์แต่ง")
    var spans = [];
    ix.list.forEach(function (it) {
      it.kw.forEach(function (k) {
        if (ix.lex) { var weakK = ix.lang === "en" ? k.indexOf(" ") < 0 : k.length <= 2; lexKwSpans(ix.lang, n, k).forEach(function (sp) { spans.push({ id: it.id, a: sp[0], b: sp[1], weak: weakK }); }); return; }
        for (var at = n.indexOf(k); at >= 0; at = n.indexOf(k, at + 1)) if (wholeAt(n, k, at)) spans.push({ id: it.id, a: at, b: at + k.length });
      });
    });
    // S39 round 2: kwShadow = the kept hit holds another intent's shorter hit inside it ("ตายตัว" holds "ตาย", "เลิกทำธุรกิจ" holds
    // "ทำธุรกิจ"): the keyword itself already told the two apart; kwLen = the longest kept hit
    var kwOk = {}, kwLen = {}, kwShadow = {}, kwStrong = {};
    spans.forEach(function (x) {
      var inside = spans.some(function (y) { return y.id !== x.id && y.b - y.a > x.b - x.a && y.a <= x.a && y.b >= x.b; });
      if (inside) return;
      kwOk[x.id] = true;
      if (!x.weak) kwStrong[x.id] = true;
      kwLen[x.id] = Math.max(kwLen[x.id] || 0, x.b - x.a);
      if (spans.some(function (y) { return y.id !== x.id && y.b - y.a < x.b - x.a && y.a >= x.a && y.b <= x.b; })) kwShadow[x.id] = true;
    });
    var out = ix.list.map(function (it) {
      var s = 0;
      var MX = ix.mix || MIX;
      if (MX.best > 0) it.ph.forEach(function (p) { var v = ix.lex ? cosOf(qv, p.u || (p.u = unit(ix, p.g))) : sim(ix, q, p.g); if (v > s) s = v; });
      if (it.cen && it.cenOf !== it.ph.length) it.cen = null; // the phrasings changed (leave-one-out)
      s = MX.centroid * centroidSim(ix, it, qv) + MX.best * s;
      var raw = s;
      var kw = kwOk[it.id] === true;
      var tk = ix.topics[it.topic].kw.some(function (k) { return n.indexOf(k) >= 0; });
      if (kw) { s += (1 - s) * MX.kw; topicHit[it.topic] = true; }
      if (tk) s += (1 - s) * MX.topic;
      return { intent: it.id, topic: it.topic, score: Math.round(Math.min(1, s) * 1000) / 1000, kw: kw, raw: Math.round(raw * 1000) / 1000, kwLen: kwLen[it.id] || 0, kwShadow: kwShadow[it.id] === true, kwStrong: kwStrong[it.id] === true };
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
    var T = ix.T || THRESHOLDS, top = S.list[0], second = S.list[1];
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
    var confident = named && top.score >= need.answer && margin >= need.margin && !(ix.lex && !top.kwStrong && top.raw < (T.rawMin || 0));
    var agree = rawBest.intent === top.intent ? rawLead >= GATE.tie : top.kw && top.kwShadow;
    // H2: on the lexical path a specific keyword (several words / three or more Chinese characters) whose own phrasings score is close to the phrasings best agrees
    if (!agree && ix.lex && top.kwStrong && ((T.agreeRatio && top.raw >= T.agreeRatio * rawBest.raw) || rawBest.raw < (T.weakRaw || 0))) agree = true;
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
  var TP = function () { try { return root.LQHooTopic || (isNode ? require("./hoochat-topic.js") : null); } catch (e) { return null; } };
  function match(ix, text, o) {
    var R = matchCore(ix, text, o);
    // H2: a heavy-word cue (death, killing, revenge, hopelessness: hoochat-topic.js cue()) that no fixed route took is never answered as an ordinary
    // chart question on the English / Chinese index: ask back instead (fail safe). A tapped chip is the person's own choice and stays.
    if (ix && ix.lex && R.action === "answer" && !(o && o.intent)) {
      var tp = TP();
      if (tp && typeof tp.cue === "function" && tp.cue(text)) return result(ix, "none", null, { month: R.month, abstain: "cue", confidence: R.confidence });
    }
    // H2: when the lexical path recognises almost nothing (a vague message), the old character-gram path may still ask ONE clarifying question (typos, near words); it never answers
    if (ix && ix.lex && ix.old && R.action === "none" && R.confidence < LEX_VAGUE && !(o && o.intent)) {
      var R2 = matchCore(ix.old, text, o);
      if (R2.action === "clarify") return R2;
    }
    return R;
  }
  function matchCore(ix, text, o) {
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
        var headText = questionHeadText(text), head = headText == null ? null : normalize(headText), hm = head == null ? null : monthOf(head);
        if (head != null) return decide(ix, scoreAll(ix, ix.lex ? prepFor(ix, headText) : head), hm != null ? hm : own == null ? 0 : own);
        return result(ix, "none", null, { month: own == null ? 0 : own, followUp: true });
      }
      var month = own == null ? ctxMonth : own;
      if (rest.length < 2) return result(ix, "answer", ix.intents[ctx.intent], { confidence: 1, band: "context", month: month, followUp: true });
      var R = decide(ix, scoreAll(ix, ix.lex ? prepFor(ix, String(text).replace(FOLLOW_LEAD_LEX, "")) : rest), month);
      R.followUp = true;
      return R;
    }
    return decide(ix, scoreAll(ix, prepFor(ix, text)), own == null ? 0 : own);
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
    var norm = text ? prepFor(ix, text) : "";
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
    if (text && prepFor(ix, text)) {
      var sc = {}; scoreAll(ix, prepFor(ix, text)).list.forEach(function (c) { sc[c.intent] = c.score; });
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

  var api = { LEXMIX: LEXMIX, lexKwSpans: lexKwSpans, THRESHOLDS: THRESHOLDS, langOfText: langOfText,
    GATE: GATE, MIX: MIX, LEX: LEX, lexNormalize: lexNormalize, lexFeats: lexFeats, questionHeadText: questionHeadText, feats: feats, normalize: normalize, monthOf: monthOf, isFollowUp: isFollowUp, questionHead: questionHead, grams: grams, validateAnswer: validateAnswer,
    parseBank: parseBank, buildIndex: buildIndex, scoreAll: scoreAll, match: match, route: route, evaluate: evaluate, pickAnswer: pickAnswer,
    fillBubbles: fillBubbles, MARKS: MARKS, GAMBLE_CARE: GAMBLE_CARE, gambleCare: gambleCare, askBack: askBack, topicIntents: topicIntents };
  if (isNode) module.exports = api; else root.LQHooMatch = api;
})(typeof window !== "undefined" ? window : globalThis);
