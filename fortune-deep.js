/* fortune-deep.js — the deep reading library on the reading pages (owner inbox 162 / 163 / 164 / 170, slot S42b). OFF switch.
 * Switch: window.LENSIQ_FORTUNE_DEEP === true (lensiq-config.js, default false). Only the ?beta=1 tester block turns it on, and
 * only that block loads this file (the reading pages of SYSTEM_OF: tarot / horoscope / zodiac, S42i: palm / faceread / astro /
 * iching / dream / numbers / taksa / lek7 / lifegraph; never kiosk / booth, never a customer bundle). A normal
 * visitor never fetches this file or any deep/*.json, and the page stays exactly as it is.
 * Data: deep/index.json + deep/<system>/<lang>/<area>.json, written by tools/deep-import.mjs (S42a). One file per area, never per
 * item, so a request tells the server only the area. Only systems, languages and areas named in the index are fetched; a missing
 * system, language, area, item or row = nothing drawn for it (the page keeps its own reading). Every row in a file is a row the
 * importer accepted; the row's status is display data only and is never used as a gate.
 * Wiring: FortuneAI.interpret is wrapped to remember which facts made which result (in memory only, never sent or stored); a
 * FortuneAI render hook then draws the block after the reading: the chosen area open, every other area as a closed <details>
 * whose file is fetched when it is opened. Beta (LENSIQ_BETA): the full reading, nothing locked, no price (fortune-paid.js beta
 * rule). Otherwise (the switch set by hand): the short summary (why) + ONE deep point as a teaser + every caution-like point (rule
 * a: a caution is never held back) + the time window + the actions; no other area, no offer, no price.
 * Safety: every string is inserted with textContent (never innerHTML), question hooks are plain text (never links), every string
 * passes FortuneAI's hard-limit and safety filters or is dropped; the crisis / calm state draws nothing and removes the block.
 * Network: same-origin GET of deep/*.json only (credentials same-origin, no body, no query besides the index's ?v=).
 * S42i (owner entries 176 / 181): the nine systems above with the S42b pattern; one strongest item that has a row per area (tarot:
 * up to 5 cards); an unknown-language reading draws nothing and fetches nothing.
 * S44b (owner entry 189, OWNER APPROVED 2026-12-20): tarot / birthday / zodiac / palm / face also hold EN / ZH rows (LANGS_OF); an
 * English / Chinese reading of those five draws its own language's rows (the heading from item_name), every other system Thai only.
 * S42n (owner entry 183): luckycolor / planner (no FortuneAI reading: the page hands its facts to LQDeep.show, and the beta block
 * loads fortune-ai.js there so the filters work); palm / face / numbers / taksa show up to 3 items per area, each with its heading.
 * S49 (owner entry 195, approved 2026-12-21): EN / ZH rows for astro, iching, compat and compatn (LANGS_OF); pet and the others
 * stay Thai only. S52 (owner entry 196): dream holds EN / ZH rows too.
 * S54 (owner entry 198, approved 2026-12-22): fengshui (Thai only) through fengshui.html's FortuneAI reading.
 * S56 (owner entry 199): EN / ZH rows for pet, taksa, lek7 and numbers (numbers partial) (LANGS_OF, fourteen systems).
 * S57 (team EN / ZH, Fable content pass): planner, luckycolor and lifegraph EN / ZH too (LANGS_OF, seventeen systems).
 * S59 (team EN / ZH, Fable content pass): feng shui EN / ZH too (LANGS_OF, all eighteen systems).
 * Lane C (owner inbox 216, 2026-12-26): bazi (Thai only, 154 rows): SYSTEM_OF / FILE_RE name it; no page asks for it yet, so nothing is drawn.
 * S47 (owner entry 191, OWNER APPROVED 2026-12-21): compatn, the relation-neutral pair rows (Thai only), for family / friends /
 * business pair readings; compat stays the couple library. Same ids as compat (CAT.<category> with the bare category as alt).
 * S42o (owner entry 183, phase 2): compat (pair readings) and petread hand their facts to LQDeep.show the same way; their
 * pages already load fortune-ai.js. Pet zodiac cards (NAMES.*) are never asked for: their rows speak to the owner.
 * Locked tests: tests/unit/deep-s42b-1217.test.js, deep-s42i-1219.test.js, deep-s42n-1219.test.js, deep-s42o-1219.test.js. */
(function (root) {
  "use strict";
  /** @type {any} */
  var W = root;
  var isNode = typeof module !== "undefined" && module.exports && typeof require === "function";
  var AREAS = ["overview", "love", "work", "money", "wellbeing", "family", "study"];
  var LANGS = ["th", "en", "zh"];
  /** page facts domain -> deep library system */
  var SYSTEM_OF = { tarot: "tarot", horoscope: "birthday", zodiac: "zodiac", palm: "palm", face: "face", astro: "astro", iching: "iching", dream: "dream",
    numbers: "numbers", taksa: "taksa", lek7: "lek7", lifegraph: "lifegraph", luckycolor: "luckycolor", planner: "planner",
    compat: "compat", pet: "pet", compatn: "compatn", fengshui: "fengshui", bazi: "bazi" };
  /** the page's own id prefix the library leaves out (the exact id is tried first, then the bare one) */
  var ALT = { dream: /^sym\./, planner: /^pl\.ev\./, luckycolor: /^GOALS\./, compat: /^CAT\./, compatn: /^CAT\./,
    pet: /^(species|coat|marks|eyes|ears|face|size|energy)\./ };
  /** the languages each system's library holds (S44, owner entry 189): EN / ZH rows for these five, Thai only for the others; a
   *  reading in a language its system does not hold draws nothing and fetches nothing. S49 (owner entry 195, 2026-12-21): astro,
   *  iching, compat and compatn hold EN / ZH rows too; S52 (owner entry 196, 2026-12-22): dream too */
  var LANGS_OF = { tarot: LANGS, birthday: LANGS, zodiac: LANGS, palm: LANGS, face: LANGS, astro: LANGS, iching: LANGS, compat: LANGS, compatn: LANGS,
    dream: LANGS, pet: LANGS, taksa: LANGS, lek7: LANGS, numbers: LANGS,
    planner: LANGS, luckycolor: LANGS, lifegraph: LANGS, fengshui: LANGS, bazi: LANGS };
  /** up to 3 items per area (owner entry 183); the other S42i systems 1 */
  var PICK = { palm: 3, face: 3, numbers: 3, taksa: 3 };
  var MAX = { why: 400, point: 400, time: 240, action: 300, hook: 240, label: 80, points: 5, actions: 3, hooks: 2, cards: 5, cand: 24 };
  var FILE_RE = new RegExp("^(tarot|birthday|zodiac|palm|face|astro|iching|dream|numbers|taksa|lek7|lifegraph|luckycolor|planner|compat|pet|compatn|fengshui|bazi)\\/(th|en|zh)\\/" +
    "(overview|love|work|money|wellbeing|family|study)\\.json(\\?v=[0-9a-f]{6,64})?$");
  var ITEM_RE = /^[A-Za-z0-9._-]{1,48}$/;
  /** a tarot position item of tarot.js buildFacts: card.<position>.<card id>[.r]; card ids m00-m21 and the four suits 01-14 */
  var CARD_RE = /^card\.[A-Za-z0-9_-]+\.(m(?:[01]\d|2[01])|(?:wands|cups|swords|pentacles)(?:0[1-9]|1[0-4]))(\.r)?$/;
  var INVISIBLE = /[\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff]/; // zero-width and direction marks (control characters: by code below)
  var TEXT = {
    th: {
      title: "อ่านเจาะลึก", note: "ตามตำรา โปรดใช้วิจารณญาณ", why: "ที่มา", points: "ประเด็นเจาะลึก", time: "จังหวะเวลา",
      actions: "สิ่งที่ลองทำได้", hooks: "คำถามที่อาจอยากถามต่อ", reversed: "กลับหัว", teaser: "ตัวอย่างประเด็นเจาะลึก 1 ข้อ",
      empty: "ยังไม่มีรายละเอียดด้านนี้สำหรับผลของคุณ", loading: "กำลังโหลด…",
      "area.overview": "ภาพรวม", "area.love": "ความรัก", "area.work": "การงาน", "area.money": "การเงิน", "area.wellbeing": "สุขภาพใจและกาย",
      "area.family": "ครอบครัว", "area.study": "การเรียน"
    },
    en: {
      title: "In-depth reading", note: "By tradition; please use your own judgement", why: "Why", points: "In-depth points", time: "Timing",
      actions: "Things you can try", hooks: "Questions you may want to ask next", reversed: "reversed", teaser: "One in-depth point as a sample",
      empty: "No detail for this area for your result yet", loading: "Loading…",
      "area.overview": "Overview", "area.love": "Love", "area.work": "Work", "area.money": "Money", "area.wellbeing": "Wellbeing",
      "area.family": "Family", "area.study": "Study"
    },
    zh: {
      title: "深入解读", note: "依传统说法，请自行判断", why: "缘由", points: "深入要点", time: "时机", actions: "可以尝试", hooks: "接下来可以问的问题",
      reversed: "逆位", teaser: "深入要点示例一条", empty: "您的结果暂时还没有这一方面的细节", loading: "正在加载…",
      "area.overview": "总览", "area.love": "感情", "area.work": "工作", "area.money": "财运", "area.wellbeing": "身心状态", "area.family": "家庭",
      "area.study": "学业"
    }
  };

  /* ---------------- pure part (also used by the unit test) ---------------- */
  /** th / en / zh; any other language -> null (nothing drawn) @param {any} l @returns {"th"|"en"|"zh"|null} */
  var langOf = function (l) { l = String(l || ""); return /^zh/i.test(l) ? "zh" : /^en/i.test(l) ? "en" : /^th/i.test(l) ? "th" : null; };
  /** the page's topic -> one of the 7 areas (overall -> overview; anything unknown -> overview) @param {any} topic */
  function areaOf(topic) {
    var t = String(topic || "");
    if (t === "overall" || t === "general") return "overview";
    return AREAS.indexOf(t) >= 0 ? t : "overview";
  }
  /** the chosen area first, then the other areas in the fixed order @param {string} first */
  function areaOrder(first) { var a = areaOf(first); return [a].concat(AREAS.filter(function (x) { return x !== a; })); }
  /** which library rows a reading's facts point at: {system, keys: [{item, orient}]} or null (another page, the period layer,
   *  a pair reading, no matching item). Tarot: up to MAX.cards cards, the strongest positions, kept in spread order.
   *  @param {any} facts */
  function keysOf(facts) {
    if (!facts || typeof facts !== "object" || !Array.isArray(facts.items)) return null;
    var system = Object.prototype.hasOwnProperty.call(SYSTEM_OF, facts.domain) ? /** @type {any} */ (SYSTEM_OF)[facts.domain] : null;
    if (!system || facts.variant || facts.periodKB || facts.periodLead) return null;
    var one = !/^(tarot|birthday|zodiac)$/.test(system), ai = false;
    // numbers.js: the facts sent with AI consent carry a bare "sum" and positional pair ids (pair.1 = the first pair, not digits)
    if (system === "numbers") facts.items.forEach(function (/** @type {any} */ it) { if (it && it.id === "sum") ai = true; });
    /** @type {Array<{item: string, orient: string, name: string, alt?: string, w: number, i: number}>} */
    var out = [], seen = {};
    facts.items.forEach(function (/** @type {any} */ it, /** @type {number} */ i) {
      var id = String((it && it.id) || ""), m, k = null;
      if (system === "tarot" && (m = CARD_RE.exec(id))) k = { item: m[1], orient: m[2] ? "reversed" : "upright" };
      else if (system === "birthday" && (m = /^thai\.day\.([0-7])$/.exec(id))) k = { item: "thai.day." + m[1], orient: "na" };
      else if (system === "zodiac" && (m = /^animal\.(\d|1[01])$/.exec(id))) k = { item: "animal." + m[1], orient: "na" };
      else if (system === "numbers") { if (ai ? /^(pattern\.[a-z]+|kala)$/.test(id) : /^(pair\.\d\d|sum\.\d+|pattern\.[a-z]+|kala)$/.test(id)) k = { item: id, orient: "na" }; }
      else if (system === "iching") k = { item: id.replace(/^hex\./, ""), orient: "na" };
      else if (system === "dream" && (m = /^theme\.(.+)$/.exec(id))) k = { item: "TOPICS." + m[1], orient: "na" };
      else if (one) k = { item: id, orient: "na", alt: ALT[system] ? id.replace(ALT[system], "") : "" };
      if (!k || !ITEM_RE.test(k.item) || seen[k.item + "|" + k.orient]) return;
      seen[k.item + "|" + k.orient] = 1;
      var x = { item: k.item, orient: k.orient, name: str(it.label, MAX.label, function () { return true; }), w: typeof it.strength === "number" ? it.strength : 0, i: i };
      if (k.alt && k.alt !== k.item) /** @type {any} */ (x).alt = k.alt;
      out.push(x);
    });
    if (!out.length) return null;
    // tarot: the strongest cards, in spread order; S42i systems: every candidate, strongest first (the area file's first row is drawn)
    var keep = out.slice().sort(function (a, b) { return b.w - a.w || a.i - b.i; }).slice(0, system === "tarot" ? MAX.cards : one ? MAX.cand : 1), n = PICK[system] || 1;
    if (!one) keep.sort(function (a, b) { return a.i - b.i; });
    var K = { system: system, keys: keep.map(function (x) { var y = { item: x.item, orient: x.orient, name: x.name }; if (x.alt) /** @type {any} */ (y).alt = x.alt; return y; }) };
    if (one) /** @type {any} */ (K)[n > 1 ? "pick" : "one"] = n > 1 ? n : true;
    return K;
  }
  /** the file of one system / lang / area named by the index, or null (never a path the index does not name)
   *  @param {any} index @param {string} system @param {string} lang @param {string} area */
  function fileOf(index, system, lang, area) {
    if (!index || index.v !== 1 || !index.files || typeof index.files !== "object") return null;
    var own = Object.prototype.hasOwnProperty, s = own.call(index.files, system) ? index.files[system] : null;
    var l = s && typeof s === "object" && own.call(s, lang) ? s[lang] : null;
    var f = l && typeof l === "object" && own.call(l, area) ? l[area] : null;
    if (typeof f !== "string" || !FILE_RE.test(f)) return null;
    var m = FILE_RE.exec(f);
    return m && m[1] === system && m[2] === lang && m[3] === area ? f : null;
  }
  /** a library file as fetched: kept only when it is the file asked for @param {any} j @param {string} system @param {string} lang @param {string} area */
  function validFile(j, system, lang, area) {
    return !!j && typeof j === "object" && j.v === 1 && j.system === system && j.lang === lang && j.area === area &&
      !!j.items && typeof j.items === "object" && !Array.isArray(j.items);
  }
  /** @param {any} s @param {number} max @param {(t: string) => boolean} ok */
  function str(s, max, ok) {
    if (typeof s !== "string") return "";
    var t = "";
    for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); t += c < 32 || c === 127 || INVISIBLE.test(s.charAt(i)) ? " " : s.charAt(i); }
    t = t.replace(/\s+/g, " ").trim();
    if (!t || [].slice.call(t).length > max) return "";
    return ok(t) ? t : "";
  }
  /** @param {any} a @param {number} n @param {number} max @param {(t: string) => boolean} ok */
  function list(a, n, max, ok) {
    var out = [];
    if (!Array.isArray(a)) return out;
    for (var i = 0; i < a.length && out.length < n; i++) { var t = str(a[i], max, ok); if (t && out.indexOf(t) < 0) out.push(t); }
    return out;
  }
  /** one row as display data: strings only, capped, filtered; null when nothing is left. status is never read here.
   *  @param {any} row @param {(t: string) => boolean} ok */
  function cleanRow(row, ok) {
    if (!row || typeof row !== "object" || Array.isArray(row)) return null;
    var r = { label: str(typeof row.item_name === "string" ? row.item_name : row.item_th, MAX.label, ok), why: str(row.why, MAX.why, ok), points: list(row.deep_points, MAX.points, MAX.point, ok),
      time: str(row.time_hint, MAX.time, ok), actions: list(row.actions, MAX.actions, MAX.action, ok), hooks: list(row.question_hooks, MAX.hooks, MAX.hook, ok) };
    return r.why || r.points.length ? r : null;
  }
  /** the rows of one area file for the reading's keys, in the keys' order; limit: true = the first key that has a row, n = the first n
   *  distinct items with a row (the exact id first, then alt, the bare id) @param {any} file
   *  @param {Array<{item: string, orient: string, name?: string, alt?: string}>} keys @param {(t: string) => boolean} ok @param {boolean|number} [limit] */
  function rowsFor(file, keys, ok, limit) {
    var own = Object.prototype.hasOwnProperty, out = [], cap = limit === true ? 1 : typeof limit === "number" && limit > 0 ? limit : Infinity, got = {};
    for (var i = 0; i < keys.length && out.length < cap; i++) {
      var k = keys[i], id = own.call(file.items, k.item) ? k.item : k.alt && own.call(file.items, k.alt) ? k.alt : "";
      if (!id || !ITEM_RE.test(id) || got[id + "|" + k.orient]) continue;
      got[id + "|" + k.orient] = 1;
      var it = file.items[id];
      if (!it || typeof it !== "object" || !own.call(it, k.orient)) continue;
      var r = cleanRow(it[k.orient], ok);
      if (r) out.push({ item: id, orient: k.orient, name: k.name || "", row: r });
    }
    return out;
  }
  /** "full" in beta (nothing locked, no price), "free" otherwise @param {any} w */
  var modeOf = function (w) { return w && w.LENSIQ_BETA === true ? "full" : "free"; };
  /** the free view of one row: why + the first point that is not caution-like as the teaser + every caution-like point (never held
   *  back, rule a) + time + actions. isCaution: the caller's caution test (fortune-paid's split when loaded). @param {any} r
   *  @param {(t: string) => boolean} isCaution */
  function freeView(r, isCaution) {
    var teaser = null, keep = [];
    for (var i = 0; i < r.points.length; i++) {
      var p = r.points[i];
      if (isCaution(p)) keep.push(p);
      else if (teaser === null) { teaser = p; keep.push(p); }
    }
    return { label: r.label, why: r.why, points: keep, time: r.time, actions: r.actions, hooks: [] };
  }

  var api = { AREAS: AREAS, LANGS: LANGS, LANGS_OF: LANGS_OF, SYSTEM_OF: SYSTEM_OF, MAX: MAX, TEXT: TEXT, FILE_RE: FILE_RE, langOf: langOf, areaOf: areaOf, areaOrder: areaOrder,
    keysOf: keysOf, fileOf: fileOf, validFile: validFile, cleanRow: cleanRow, rowsFor: rowsFor, modeOf: modeOf, freeView: freeView };
  if (isNode) { module.exports = api; return; }
  W.LQDeep = api;
  var D = W.document;
  if (!D || W.LENSIQ_FORTUNE_DEEP !== true) return;

  /* ---------------- page part (switch on only) ---------------- */
  var me = /** @type {any} */ (D.currentScript);
  var BASE = (me && me.src ? String(me.src).replace(/[^/]*$/, "") : "") + "deep/";
  var FACTS = new WeakMap();
  /** @type {Record<string, Promise<any>>} */
  var CACHE = {};
  var FA = function () { return W.FortuneAI || null; };
  /** the reading's own filters (rule d of fortune-paid): no FortuneAI = nothing passes @param {string} t */
  var ok = function (t) {
    var F = FA();
    try { return !!(F && F.safety && F.straight && !F.straight.hardLimit(t) && F.safety.isSafe(t)); } catch (e) { return false; }
  };
  var held = function () { var h = D.documentElement; return !!h && (h.hasAttribute("data-lq-crisis") || h.hasAttribute("data-lq-calm")); };
  var allowed = function () {
    var F = FA();
    try { return !held() && !(F && F.crisis && F.crisis.allow && !F.crisis.allow("paid", D)); } catch (e) { return false; }
  };
  /** same-origin GET of one deep/ path; resolves null on any failure (no throw, no console error of ours) @param {string} rel */
  function get(rel) {
    if (Object.prototype.hasOwnProperty.call(CACHE, rel)) return CACHE[rel];
    var p;
    try {
      var u = new URL(BASE + rel, W.location.href);
      if (u.origin !== W.location.origin || typeof W.fetch !== "function") p = Promise.resolve(null);
      else {
        p = W.fetch(u.href, { method: "GET", credentials: "same-origin", cache: "default", redirect: "error", referrerPolicy: "same-origin" })
          .then(function (/** @type {any} */ r) { return r && r.ok ? r.json() : null; })
          .catch(function () { return null; });
      }
    } catch (e) { p = Promise.resolve(null); }
    CACHE[rel] = p;
    return p;
  }
  /** the rows of one area for one reading, or [] @param {any} K @param {string} lang @param {string} area */
  function load(K, lang, area) {
    return get("index.json").then(function (index) {
      var f = fileOf(index, K.system, lang, area);
      if (!f) return [];
      return get(f).then(function (j) { return validFile(j, K.system, lang, area) ? rowsFor(j, K.keys, ok, K.one === true || K.pick) : []; });
    }).catch(function () { return []; });
  }
  /** caution-like points: fortune-paid's own split (rule a) when it is loaded, else none @param {string} lang */
  var cautionTest = function (lang) {
    return function (/** @type {string} */ t) {
      try {
        var P = W.LQPaid, sp = P && P.split ? P.split({ lang: lang, sections: [{ id: "deep", paragraphs: [t] }] }, { lang: lang }) : null;
        return !!(sp && sp.groups && sp.groups[0] && sp.groups[0].free.length);
      } catch (e) { return false; }
    };
  };
  /** @param {string} tag @param {string} [cls] @param {string} [text] */
  function el(tag, cls, text) { var e = D.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  /** @param {any} host @param {string} cls @param {string} head @param {string[]} items */
  function ul(host, cls, head, items) {
    if (!items.length) return;
    host.appendChild(el("p", "lq-deep-k", head));
    var u = el("ul", cls);
    items.forEach(function (t) { u.appendChild(el("li", "", t)); });
    host.appendChild(u);
  }
  /** one area's rows into host @param {any} host @param {any[]} rows @param {any} T @param {string} mode @param {string} lang @param {boolean} many */
  function fillArea(host, rows, T, mode, lang, many) {
    if (!rows.length) { host.appendChild(el("p", "lq-deep-empty", T.empty)); return; }
    var caut = cautionTest(lang);
    rows.forEach(function (x) {
      var r = mode === "full" ? x.row : freeView(x.row, caut), box = el("div", "lq-deep-item");
      box.setAttribute("data-lq-deep-item", "");
      // Fable note B: the heading is the page's own item name (its KB label, e.g. a card name the filters would refuse as data text);
      // the library's item_th (filtered) only when the page gave none or the reading is not in Thai (the page labels are Thai)
      var label = (lang === "th" && x.name) || r.label;
      var name = label + (x.orient === "reversed" && label && label.indexOf(T.reversed) < 0 ? " (" + T.reversed + ")" : "");
      if (name) box.appendChild(el("h5", "lq-deep-name", name)); // S44c: never an empty heading (a refused or missing item_name)
      if (r.why) { box.appendChild(el("p", "lq-deep-k", T.why)); box.appendChild(el("p", "lq-deep-why", r.why)); }
      ul(box, "lq-deep-points", mode === "full" ? T.points : T.teaser, r.points);
      if (r.time) { box.appendChild(el("p", "lq-deep-k", T.time)); box.appendChild(el("p", "lq-deep-time", r.time)); }
      ul(box, "lq-deep-actions", T.actions, r.actions);
      ul(box, "lq-deep-hooks", T.hooks, r.hooks);
      host.appendChild(box);
    });
  }
  var CSS = ".lq-deep{margin:1em 0;padding:.8em .95em;border-radius:14px;border:1px solid rgba(103,79,242,.3);background:rgba(103,79,242,.04);" +
    "overflow-wrap:anywhere}.lq-deep h3{margin:.2em 0 .3em;font-size:1.08em}.lq-deep h4{margin:.6em 0 .3em;font-size:1em}" +
    ".lq-deep h5{margin:.5em 0 .2em;font-size:.98em}.lq-deep-note{margin:0 0 .4em;font-size:.86em;opacity:.85}.lq-deep-k{margin:.45em 0 .1em;" +
    "font-weight:600;font-size:.92em}.lq-deep p{margin-top:.1em}.lq-deep ul{margin:.15em 0 .4em;padding-left:1.3em}.lq-deep li{margin:.2em 0}" +
    ".lq-deep details{margin:.35em 0;border-top:1px solid rgba(103,79,242,.18);padding-top:.3em}.lq-deep summary{cursor:pointer;min-height:44px;" +
    "display:flex;align-items:center;font-weight:600}.lq-deep-empty{opacity:.8;font-size:.9em}" +
    "html[data-lq-crisis] .lq-deep,html[data-lq-calm] .lq-deep{display:none!important}";
  function style() {
    if (D.getElementById("lq-deep-style") || !D.head) return;
    var s = D.createElement("style"); s.id = "lq-deep-style"; s.textContent = CSS; D.head.appendChild(s);
  }
  /** draw the block for one rendered reading @param {any} container @param {any} K @param {string} lang @param {string} first */
  function draw(container, K, lang, first) {
    var tok = (container.__lqDeepTok = (container.__lqDeepTok || 0) + 1), T = /** @type {any} */ (TEXT)[lang], mode = modeOf(W);
    var order = areaOrder(first), many = K.pick > 1 || (!K.one && K.keys.length > 1);
    load(K, lang, order[0]).then(function (rows) {
      if (tok !== container.__lqDeepTok || !container.isConnected || !rows.length || !allowed()) return; // nothing for the chosen area: no block
      style();
      var sec = el("section", "lq-deep");
      sec.setAttribute("data-lq-deep", ""); sec.setAttribute("data-system", K.system); sec.setAttribute("data-mode", mode);
      sec.setAttribute("data-i18n-skip", ""); sec.setAttribute("lang", lang === "zh" ? "zh-Hans" : lang);
      sec.appendChild(el("h3", "lq-deep-title", T.title));
      sec.appendChild(el("p", "lq-deep-note", T.note));
      var open = el("div", "lq-deep-area"); open.setAttribute("data-area", order[0]);
      open.appendChild(el("h4", "", T["area." + order[0]]));
      fillArea(open, rows, T, mode, lang, many);
      sec.appendChild(open);
      if (mode === "full") order.slice(1).forEach(function (a) {
        var d = el("details", "lq-deep-area"), done = false;
        d.setAttribute("data-area", a);
        d.appendChild(el("summary", "", T["area." + a]));
        var body = el("div", "lq-deep-body"); d.appendChild(body);
        d.addEventListener("toggle", function () {
          if (!d.open || done) return;
          done = true; body.textContent = T.loading;
          load(K, lang, a).then(function (r2) { body.textContent = ""; if (allowed()) fillArea(body, r2, T, mode, lang, many); });
        });
        sec.appendChild(d);
      });
      [].slice.call(container.querySelectorAll(".lq-deep")).forEach(function (/** @type {any} */ e) { e.remove(); });
      var help = [].slice.call(container.children).filter(function (/** @type {any} */ e) { return e.matches && e.matches(".lq-helpline, .lq-helpline-result"); })[0];
      if (help) container.insertBefore(sec, help); else container.appendChild(sec);
    });
  }
  /** FortuneAI render hook @param {any} c @param {any} result */
  function decorate(c, result) {
    if (!c || c.nodeType !== 1) return;
    var f = result && !result.crisis && result.source !== "support" ? FACTS.get(result) : null;
    // compat / pet facts come only from their pages' adapters (LQDeep.show), never through a FortuneAI reading
    paint(c, f && !/^(compat|compatn|pet)$/.test(f.domain) ? f : null, result && result.lang);
  }
  /** clear the host's block, then draw for facts (null = nothing) @param {any} c @param {any} facts @param {any} l */
  function paint(c, facts, l) {
    [].slice.call(c.querySelectorAll(".lq-deep")).forEach(function (/** @type {any} */ e) { e.remove(); });
    c.__lqDeepTok = (c.__lqDeepTok || 0) + 1;
    var K = facts && allowed() ? keysOf(facts) : null;
    if (!K) return;
    var lang = langOf(l || (W.LQI18N && W.LQI18N.lang) || D.documentElement.lang);
    // S44: Thai for every system; EN / ZH only where the library holds them (LANGS_OF); anything else draws and fetches nothing
    if (!lang || (Object.prototype.hasOwnProperty.call(LANGS_OF, K.system) ? LANGS_OF[K.system] : ["th"]).indexOf(lang) < 0) return;
    draw(c, K, lang, areaOf(facts.topic));
  }
  /** a page without a FortuneAI reading (luckycolor / planner; S42o: compat, petread's own reading) hands over its facts and its host: LQDeep.show(host, facts); the
   *  latest one set before this file ran is window.LQDeepPage {host, facts} @param {any} host @param {any} facts */
  W.LQDeep.show = function (host, facts) {
    try { if (host && host.nodeType === 1 && facts && /^(luckycolor|planner|compat|compatn|pet)$/.test(facts.domain)) paint(host, facts, ""); } catch (e) { /* keep the page */ }
  };
  var HOOK = { decorate: function (/** @type {any} */ c, /** @type {any} */ orig) { try { decorate(c, orig); } catch (e) { /* keep the reading */ } } };
  /** remember facts -> result (memory only) and register the hook, once FortuneAI exists */
  function wire() {
    var F = FA();
    if (!F || typeof F.interpret !== "function") return false;
    if (!F.interpret.__lqDeep) {
      var orig = F.interpret, w = /** @this {any} @param {any} facts */ function (facts) {
        var p = orig.apply(this, arguments);
        try {
          return Promise.resolve(p).then(function (res) {
            try { if (res && typeof res === "object" && facts && typeof facts === "object") FACTS.set(res, facts); } catch (e) { /* none */ }
            return res;
          });
        } catch (e) { return p; }
      };
      /** @type {any} */ (w).__lqDeep = true;
      Object.keys(orig).forEach(function (k) { if (!(k in w)) /** @type {any} */ (w)[k] = orig[k]; });
      F.interpret = w;
    }
    try { if (F.registerHooks) F.registerHooks(HOOK); } catch (e) { /* none */ }
    return true;
  }
  var poll = function () { var n = 0, t = setInterval(function () { if (wire() || ++n > 40) clearInterval(t); }, 250); };
  try {
    if (!wire()) {
      if (typeof W.LQFortuneAIReady === "function") W.LQFortuneAIReady(function () { if (!wire()) poll(); });
      else poll();
    }
  } catch (e) { /* the page keeps its reading */ }
  try { var pg = W.LQDeepPage; if (pg) W.LQDeep.show(pg.host, pg.facts); } catch (e) { /* none */ }
  W.addEventListener("lq-crisis", function () { [].slice.call(D.querySelectorAll(".lq-deep")).forEach(function (/** @type {any} */ e) { e.remove(); }); });
})(typeof window !== "undefined" ? window : globalThis);
