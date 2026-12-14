/* lensiq-ux-today.js — UX round (owner entry 113), slot S4: the free "ของวันนี้" card on the hub top + calendar teaser.
 *
 * Inert unless window.LQUX.on() (lensiq-ux.js, slot S1): when off this file adds no DOM, loads nothing and requests nothing.
 * It is itself loaded lazily by the hub only when LQUX.on() (never a plain <script> on a page).
 *
 * What it shows (spec section 4, docs/UX-TEXT-DRAFTS-S4.md):
 *   1. Today's tarot card = TR.dailyCard(local date) of tarot.js, the SAME card tarot.html#daily shows ("ไพ่ประจำวัน"), with the
 *      same text sources as tarot.js (TH: tarot-kb.js; EN / ZH: i18n/en-kb-tarot.js / zh-kb-tarot.js). Nothing here picks or
 *      words a card: readings stay byte-identical. One card per day per device: whether it was opened today is kept on this
 *      device only (localStorage "lq-ux-today" = {d, id, open}); reopening the page the same day shows the same, opened card.
 *      No data leaves the device.
 *   2. One line for today from the existing auspicious-day logic (lensiq-planner.js LQPlanner.plan, no birth data): a day that
 *      qualifies for any of the three general occasions is "วันดี" with those occasions; any other day is labelled
 *      "วันควรระวัง" (EN "A day to take care", ZH "宜谨慎日"; owner entry 132: replaces the planner's no-bad-day rule for this
 *      label only, calm wording, no fear words; which days are good is unchanged).
 *   3. Calendar teaser: the next 7 days with the general good days marked (same LQPlanner.plan; the other days carry the same
 *      "วันควรระวัง" label for screen readers), a link to planner.html, and the locked "ของดวงคุณ" slot: dashed border, lock
 *      icon, "เร็วๆ นี้" (EN "Coming soon", ZH "即将推出"; owner entry 132 overrides decision 226 for this slot only).
 *      No prices, no payment, no accounts.
 *
 * Hooks (coordinator contract):
 *   LQUX.mountToday(el)   render the card into el; auto-mounts into S1's hub slot #lqUxToday (fortune.html; on load and on window
 *                         "lqux:hub") or any [data-lqux-today].
 *                         Returns a Promise of the result (below), or of false when LQUX.on() is false.
 *   LQUX.todayResult()    Promise of {day, id, name, general, advice, img, open, line} (S2 ritual wraps this).
 *   LQUX.todayReveal      optional function(result, cardEl) -> Promise, set by S2: awaited before the card turns face up.
 *   document event "lqux:today-open" (detail = result) after the card is opened.
 */
(function (root) {
  "use strict";
  var REC_KEY = "lq-ux-today";
  var EVENTS = ["work", "shop", "move"];
  /** lazily loaded scripts (same ?v as the pages that load them; tests/unit/ux-s4-today.test.js keeps them equal) */
  var DEPS = {
    tarotKb: "tarot-kb.js?v=7",
    tarot: "tarot.js?v=26",
    horoscope: "horoscope.js?v=34",
    planner: "lensiq-planner.js?v=4",
    enKb: "i18n/en-kb-tarot.js?v=3",
    zhKb: "i18n/zh-kb-tarot.js?v=3"
  };
  var TH = {
    "uxt.h": "ของวันนี้",
    "uxt.card": "ไพ่วันนี้ (ฟรี)",
    "uxt.tap": "แตะไพ่เพื่อเปิดไพ่ของวันนี้ (วันละ 1 ใบ)",
    "uxt.tapAria": "เปิดไพ่ของวันนี้",
    "uxt.openAria": "ไพ่ของวันนี้: {c} — แตะเพื่อดูไพ่ประจำวันแบบเต็ม",
    "uxt.advice": "คำแนะนำวันนี้",
    "uxt.more": "ดูความหมายเต็ม",
    "uxt.good": "วันดีของวันนี้: ตามตำรานิยม{ev}",
    "uxt.plain": "วันควรระวัง: ทำเรื่องประจำได้ตามปกติ ถ้ามีงานสำคัญ ลองดูวันดีในปฏิทิน",
    "uxt.phra": "วันพระ",
    "uxt.evSep": " · ",
    "uxt.ev.work": "เริ่มงานใหม่",
    "uxt.ev.shop": "เปิดร้าน / กิจการ",
    "uxt.ev.move": "ขึ้นบ้านใหม่",
    "uxt.cal.h": "ปฏิทินวันดีทั่วไป",
    "uxt.cal.sub": "7 วันข้างหน้า จุดสีทองคือวันดีสำหรับงานมงคลทั่วไป (วันจันทรคติโดยประมาณ ±1 วัน)",
    "uxt.cal.good": "วันดี",
    "uxt.cal.care": "วันควรระวัง",
    "uxt.cal.open": "เปิดปฏิทินวันดี",
    "uxt.lock.h": "ของดวงคุณ",
    "uxt.lock.soon": "เร็วๆ นี้",
    "uxt.lock.aria": "ของดวงคุณ: ยังไม่เปิดให้ใช้ เร็วๆ นี้",
    "uxt.loading": "กำลังเตรียมไพ่ของวันนี้…",
    "uxt.note": "ตามความเชื่อ โปรดใช้วิจารณญาณ"
  };
  // DRAFT text for the expert (docs/UX-TEXT-DRAFTS-S4.md); EN / ZH contain no Thai. Occasion names = i18n/en-planner.js / zh-planner.js.
  var DICT = {
    en: {
      "uxt.h": "Today",
      "uxt.card": "Today's card (free)",
      "uxt.tap": "Tap the card to open today's card (one a day)",
      "uxt.tapAria": "Open today's card",
      "uxt.openAria": "Today's card: {c} — tap to see the full daily card",
      "uxt.advice": "Today's advice",
      "uxt.more": "See the full meaning",
      "uxt.good": "A good day today: by tradition, favoured for {ev}",
      "uxt.plain": "A day to take care: go about your usual things. For an important event, look for a good day in the calendar",
      "uxt.phra": "Buddhist holy day",
      "uxt.evSep": " · ",
      "uxt.ev.work": "starting new work",
      "uxt.ev.shop": "opening a shop / business",
      "uxt.ev.move": "moving into a new home",
      "uxt.cal.h": "General good-day calendar",
      "uxt.cal.sub": "The next 7 days; a gold dot marks a good day for common ceremonies (lunar dates approximate, ±1 day)",
      "uxt.cal.good": "Good day",
      "uxt.cal.care": "A day to take care",
      "uxt.cal.open": "Open the good-day calendar",
      "uxt.lock.h": "For your own chart",
      "uxt.lock.soon": "Coming soon",
      "uxt.lock.aria": "For your own chart: Coming soon",
      "uxt.loading": "Preparing today's card…",
      "uxt.note": "Based on traditional beliefs; please use your own judgement"
    },
    zh: {
      "uxt.h": "今日",
      "uxt.card": "今日一牌（免费）",
      "uxt.tap": "点击牌面，翻开今日之牌（每天一张）",
      "uxt.tapAria": "翻开今日之牌",
      "uxt.openAria": "今日之牌：{c} — 点击查看完整每日一牌",
      "uxt.advice": "今日建议",
      "uxt.more": "查看完整含义",
      "uxt.good": "今日是好日子：按传统适合{ev}",
      "uxt.plain": "宜谨慎日：照常处理日常事务即可。如有重要事项，可在日历中查看好日子",
      "uxt.phra": "佛日",
      "uxt.evSep": " · ",
      "uxt.ev.work": "开始新工作",
      "uxt.ev.shop": "开店 / 开业",
      "uxt.ev.move": "入宅（搬新家）",
      "uxt.cal.h": "通用好日子日历",
      "uxt.cal.sub": "未来 7 天，金色圆点表示适合一般吉事的好日子（农历日期为近似值，±1 天）",
      "uxt.cal.good": "好日子",
      "uxt.cal.care": "宜谨慎日",
      "uxt.cal.open": "打开好日子日历",
      "uxt.lock.h": "你的专属运势",
      "uxt.lock.soon": "即将推出",
      "uxt.lock.aria": "你的专属运势：即将推出",
      "uxt.loading": "正在准备今日之牌…",
      "uxt.note": "依据传统信仰，请自行判断"
    }
  };

  var pad2 = function (n) { return String(n).padStart(2, "0"); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var fill = function (s, v) { return String(s).replace(/\{(\w+)\}/g, function (m, x) { return v && v[x] != null ? v[x] : m; }); };
  var first = function (x) { return Array.isArray(x) ? x[0] : x; };
  /** text of a key in a language: the page dictionary (LQI18N) wins when it has the key, then this file's own draft */
  function tr(key, lang, vars, I18N) {
    if (I18N && typeof I18N.tf === "function" && lang === I18N.lang) return I18N.tf(key, (lang !== "th" && DICT[lang] && DICT[lang][key]) || TH[key], vars);
    return fill((lang !== "th" && DICT[lang] && DICT[lang][key]) || TH[key], vars);
  }

  /** today's card: exactly TR.dailyCard(date) of tarot.js @returns {{day:string, id:string, card:object}} */
  function result(TR, date) {
    var c = TR.dailyCard(date);
    return { day: TR.dayKey(date), id: c.id, card: c };
  }
  /** the card text as tarot.js shows it for the daily card (cName / cMean(c,false).general / cAdv), language th | en | zh;
   *  Z = window.FORTUNE_EN or FORTUNE_ZH (the page's reading data for that language) */
  function cardText(card, lang, Z) {
    var z = lang !== "th" && Z && Z.tarot && Z.tarot.items ? Z.tarot.items[card.id + ".u"] || null : null;
    var cap = function (t) { return t && lang === "en" ? String(t).charAt(0).toUpperCase() + String(t).slice(1) : t; };
    if (lang === "en") return { name: card.en, general: z ? cap(first(z.o)) : card.upright.general, advice: z ? cap(first(z.a)) : card.advice };
    if (lang === "zh") return { name: z ? z.s : card.th, general: z ? first(z.o) : card.upright.general, advice: z ? first(z.a) : card.advice };
    return { name: card.th, general: card.upright.general, advice: card.advice };
  }

  /** general good days (no birth data) from LQPlanner.plan for the n days starting at date (local calendar date)
   *  @returns {Array<{y:number,m:number,d:number,wd:number,good:boolean,events:string[],lunar:object|null}>} */
  function days(PL, date, n) {
    n = n || 1;
    var y = date.getFullYear(), m = date.getMonth() + 1, d = date.getDate();
    var end = new Date(y, m - 1, d + n - 1);
    var to = { y: end.getFullYear(), m: end.getMonth() + 1, d: end.getDate() };
    var hit = {};
    EVENTS.forEach(function (ev) {
      PL.plan({ event: ev, from: { y: y, m: m, d: d }, to: to }).forEach(function (x) {
        var k = x.y + "-" + pad2(x.m) + "-" + pad2(x.d);
        (hit[k] = hit[k] || { events: [], lunar: x.lunar }).events.push(ev);
      });
    });
    var out = [];
    for (var i = 0; i < n; i++) {
      var t = new Date(y, m - 1, d + i), k = t.getFullYear() + "-" + pad2(t.getMonth() + 1) + "-" + pad2(t.getDate());
      var h = hit[k];
      out.push({ y: t.getFullYear(), m: t.getMonth() + 1, d: t.getDate(), wd: t.getDay(), good: !!h, events: h ? h.events : [],
        lunar: h ? h.lunar : PL.lunarDay(t.getFullYear(), t.getMonth() + 1, t.getDate()) });
    }
    return out;
  }
  /** the one line for today */
  function dayLine(PL, date, lang, I18N) {
    var x = days(PL, date, 1)[0];
    var s = x.good ? tr("uxt.good", lang, { ev: x.events.map(function (e) { return tr("uxt.ev." + e, lang, null, I18N); }).join(tr("uxt.evSep", lang, null, I18N)) }, I18N)
      : tr("uxt.plain", lang, null, I18N);
    if (x.lunar && x.lunar.phra) s += tr("uxt.evSep", lang, null, I18N) + tr("uxt.phra", lang, null, I18N);
    return { good: x.good, events: x.events, phra: !!(x.lunar && x.lunar.phra), text: s };
  }

  /* ---------- this device's record: {d, id, open} only ---------- */
  function readRec(store, day, id) {
    try {
      var r = JSON.parse(store.getItem(REC_KEY) || "null");
      return { open: !!(r && r.d === day && r.id === id && r.open === true) };
    } catch (e) { return { open: false }; }
  }
  function writeRec(store, day, id, open) {
    try { store.setItem(REC_KEY, JSON.stringify({ d: day, id: id, open: !!open })); return true; } catch (e) { return false; }
  }

  var LOCK_SVG = '<svg class="lqt-lockic" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><rect x="5" y="10.5" width="14" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="15.5" r="1.4" fill="currentColor"/></svg>';
  var WD = { th: ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"], en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], zh: ["日", "一", "二", "三", "四", "五", "六"] };

  /** markup of the whole card. m = {lang, day, id, img, name, general, advice, open, line, week, dateText} */
  function html(m, I18N) {
    var L = m.lang, t = function (k, v) { return tr(k, L, v, I18N); };
    var face = m.open
      ? '<img class="lqt-img" src="' + esc(m.img) + '" alt="' + esc(m.name) + '" width="96" height="160">'
      : '<span class="lqt-back" aria-hidden="true"></span>';
    var body = m.open
      ? '<p class="lqt-name">' + esc(m.name) + '</p><p class="lqt-gen">' + esc(m.general) + '</p><p class="lqt-adv"><b>' + esc(t("uxt.advice")) + "</b> " + esc(m.advice) +
        '</p><a class="lqt-more" href="tarot.html#daily">' + esc(t("uxt.more")) + "</a>"
      : '<p class="lqt-hint">' + esc(t("uxt.tap")) + "</p>";
    var strip = m.week.map(function (x, i) {
      return '<li class="lqt-d' + (x.good ? " good" : "") + (i === 0 ? " now" : "") + '"><span class="lqt-wd">' + esc(WD[L] ? WD[L][x.wd] : WD.th[x.wd]) + '</span><span class="lqt-dn">' + x.d +
        '</span><span class="lqt-dot" role="img" aria-label="' + esc(t(x.good ? "uxt.cal.good" : "uxt.cal.care")) + '"></span></li>';
    }).join("");
    return '<section class="lqt" data-i18n-skip="" aria-labelledby="lqtH" data-day="' + esc(m.day) + '" data-card="' + esc(m.id) + '">' +
      '<div class="lqt-top"><h2 class="lqt-h" id="lqtH">' + esc(t("uxt.h")) + '</h2><span class="lqt-date">' + esc(m.dateText) + "</span></div>" +
      '<div class="lqt-main"><button type="button" class="lqt-card' + (m.open ? " open" : "") + '" aria-label="' + esc(m.open ? t("uxt.openAria", { c: m.name }) : t("uxt.tapAria")) + '">' + face + "</button>" +
      '<div class="lqt-body"><p class="lqt-k">' + esc(t("uxt.card")) + "</p>" + body + "</div></div>" +
      '<p class="lqt-line' + (m.line.good ? " good" : "") + '">' + esc(m.line.text) + "</p>" +
      '<div class="lqt-cal"><h3 class="lqt-ch">' + esc(t("uxt.cal.h")) + '</h3><p class="lqt-cs">' + esc(t("uxt.cal.sub")) + '</p><ol class="lqt-week">' + strip + "</ol>" +
      '<a class="lqt-calbtn" href="planner.html">' + esc(t("uxt.cal.open")) + "</a></div>" +
      '<div class="lqt-lock" role="group" aria-disabled="true" aria-label="' + esc(t("uxt.lock.aria")) + '">' + LOCK_SVG +
      '<span class="lqt-lockh">' + esc(t("uxt.lock.h")) + '</span><span class="lqt-soon">' + esc(t("uxt.lock.soon")) + "</span></div>" +
      '<p class="lqt-note">' + esc(t("uxt.note")) + "</p></section>";
  }

  var CSS = ".lqt{border:1px solid rgba(201,162,39,.45);border-radius:16px;padding:14px;margin:0 0 16px;background:rgba(201,162,39,.06)}" +
    ".lqt-top{display:flex;justify-content:space-between;align-items:baseline;gap:8px}.lqt-h{margin:0;font-size:1.15rem}.lqt-date{font-size:.85rem;opacity:.75}" +
    ".lqt-main{display:flex;gap:12px;margin-top:10px;align-items:flex-start}" +
    ".lqt-card{flex:0 0 auto;width:96px;height:160px;padding:0;border:0;border-radius:10px;background:none;cursor:pointer;overflow:hidden}" +
    ".lqt-card:focus-visible{outline:3px solid #c9a227;outline-offset:2px}" +
    ".lqt-back{display:block;width:100%;height:100%;border-radius:10px;border:2px solid #c9a227;background:repeating-linear-gradient(45deg,#2b1d4e 0 8px,#3a2a66 8px 16px)}" +
    ".lqt-img{display:block;width:100%;height:100%;object-fit:cover;border-radius:10px}" +
    ".lqt-card.open{animation:lqtFlip .45s ease-out}@keyframes lqtFlip{from{transform:rotateY(90deg)}to{transform:none}}" +
    "@media (prefers-reduced-motion:reduce){.lqt-card.open{animation:none}}" +
    ".lqt-body{flex:1;min-width:0}.lqt-k{margin:0 0 4px;font-size:.8rem;opacity:.75}.lqt-name{margin:0 0 4px;font-weight:700;font-size:1.05rem}" +
    ".lqt-gen,.lqt-adv,.lqt-hint{margin:0 0 6px;font-size:.92rem;line-height:1.5}.lqt-more{font-size:.9rem}" +
    ".lqt-line{margin:12px 0 0;padding:8px 10px;border-radius:10px;background:rgba(127,127,127,.1);font-size:.92rem}.lqt-line.good{background:rgba(201,162,39,.16)}" +
    ".lqt-cal{margin-top:12px}.lqt-ch{margin:0;font-size:1rem}.lqt-cs{margin:2px 0 8px;font-size:.8rem;opacity:.75}" +
    ".lqt-week{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;list-style:none;margin:0 0 8px;padding:0;text-align:center}" +
    ".lqt-d{display:flex;flex-direction:column;align-items:center;padding:4px 0;border-radius:8px;font-size:.8rem}.lqt-d.now{outline:1px solid rgba(201,162,39,.7)}" +
    ".lqt-dn{font-weight:700;font-size:.95rem}.lqt-dot{width:8px;height:8px;border-radius:50%;margin-top:3px}.lqt-d.good .lqt-dot{background:#c9a227}" +
    ".lqt-calbtn{display:inline-block;min-height:44px;line-height:44px;padding:0 14px;border-radius:10px;border:1px solid #c9a227;text-decoration:none}" +
    ".lqt-lock{display:flex;align-items:center;gap:8px;margin-top:12px;padding:12px;border:2px dashed rgba(127,127,127,.6);border-radius:12px;opacity:.8}" +
    ".lqt-lockh{font-weight:700}.lqt-soon{margin-left:auto;font-size:.85rem}.lqt-note{margin:10px 0 0;font-size:.75rem;opacity:.65}";

  var Core = { REC_KEY: REC_KEY, EVENTS: EVENTS, DEPS: DEPS, TH: TH, DICT: DICT, CSS: CSS, result: result, cardText: cardText, days: days,
    dayLine: dayLine, readRec: readRec, writeRec: writeRec, html: html, tr: tr };
  if (typeof module !== "undefined" && module.exports) module.exports = Core;
  root.LQUXTodayCore = Core;

  /* ===================== browser ===================== */
  if (typeof window === "undefined" || !window.document) return;
  var W = /** @type {any} */ (window), D = W.document, UX = W.LQUX;
  if (!UX || typeof UX.on !== "function") return; // no switch file: inert
  var on = function () { try { return UX.on() === true; } catch (e) { return false; } };
  var lang = function () { var l = W.LQI18N && W.LQI18N.lang; return l === "en" || l === "zh" ? l : "th"; };
  var loads = {};
  function load(src) {
    if (!loads[src]) loads[src] = new Promise(function (ok, no) {
      var s = D.createElement("script"); s.src = src; s.onload = function () { ok(); }; s.onerror = function () { no(new Error(src)); };
      D.head.appendChild(s);
    });
    return loads[src];
  }
  function deps() {
    var L = lang(), chain = Promise.resolve();
    var need = function (have, src) { chain = chain.then(function () { return have() ? null : load(src); }); };
    need(function () { return !!W.TAROT_KB; }, DEPS.tarotKb);
    need(function () { return !!(W.TR && W.TR.dailyCard); }, DEPS.tarot);
    need(function () { return !!W.HSCore; }, DEPS.horoscope);
    need(function () { return !!(W.LQPlanner && W.LQPlanner.plan); }, DEPS.planner);
    if (L === "en") need(function () { return !!(W.FORTUNE_EN && W.FORTUNE_EN.tarot); }, DEPS.enKb);
    if (L === "zh") need(function () { return !!(W.FORTUNE_ZH && W.FORTUNE_ZH.tarot); }, DEPS.zhKb);
    return chain;
  }
  var store = { getItem: function (k) { try { return W.localStorage.getItem(k); } catch (e) { return null; } },
    setItem: function (k, v) { W.localStorage.setItem(k, v); } };
  function model(now) {
    var L = lang(), r = result(W.TR, now), tx = cardText(r.card, L, L === "en" ? W.FORTUNE_EN : L === "zh" ? W.FORTUNE_ZH : null);
    var dt;
    try { dt = now.toLocaleDateString(L === "zh" ? "zh-CN" : L === "en" ? "en-GB" : "th-TH", { weekday: "long", day: "numeric", month: "long", year: "numeric" }); } catch (e) { dt = r.day; }
    return { lang: L, day: r.day, id: r.id, img: r.card.img, name: tx.name, general: tx.general, advice: tx.advice,
      open: readRec(store, r.day, r.id).open, line: dayLine(W.LQPlanner, now, L, W.LQI18N), week: days(W.LQPlanner, now, 7), dateText: dt };
  }
  function pub(m) { return { day: m.day, id: m.id, name: m.name, general: m.general, advice: m.advice, img: m.img, open: m.open, line: m.line.text }; }
  function style() {
    if (D.getElementById("lqtCss")) return;
    var s = D.createElement("style"); s.id = "lqtCss"; s.textContent = CSS; D.head.appendChild(s);
  }
  var mounted = [];
  function render(el) {
    var m = model(new Date());
    el.innerHTML = html(m, W.LQI18N);
    var b = el.querySelector(".lqt-card");
    if (b) b.addEventListener("click", function () {
      if (m.open) { W.location.href = "tarot.html#daily"; return; }
      var hook = typeof UX.todayReveal === "function" ? UX.todayReveal : null;
      Promise.resolve(hook ? hook(pub(m), b) : null).catch(function () { return null; }).then(function () {
        writeRec(store, m.day, m.id, true);
        var n = render(el);
        var nb = el.querySelector(".lqt-card"); if (nb && nb.focus) nb.focus();
        try { D.dispatchEvent(new W.CustomEvent("lqux:today-open", { detail: pub(n) })); } catch (e) { /* old browser */ }
      });
    });
    return m;
  }
  function mountToday(el) {
    if (!on() || !el) return Promise.resolve(false);
    if (mounted.indexOf(el) < 0) mounted.push(el);
    style();
    if (!el.querySelector || !el.querySelector(".lqt")) el.innerHTML = '<section class="lqt" aria-busy="true"><p class="lqt-hint">' + esc(tr("uxt.loading", lang(), null, W.LQI18N)) + "</p></section>";
    return deps().then(function () { return pub(render(el)); });
  }
  function todayResult() {
    if (!on()) return Promise.resolve(null);
    return deps().then(function () { return pub(model(new Date())); });
  }
  UX.mountToday = mountToday;
  UX.todayResult = todayResult;
  if (!("todayReveal" in UX)) UX.todayReveal = null;
  if (!on()) return;
  W.addEventListener("lq-lang", function () { mounted.forEach(function (el) { mountToday(el); }); });
  // S1's hub slot: <section id="lqUxToday"> on fortune.html (built by lensiq-ux.js, which then fires window "lqux:hub"), or any [data-lqux-today]
  W.addEventListener("lqux:hub", function (e) { var el = e && e.detail && e.detail.today; if (el) mountToday(el); });
  var auto = function () { var el = D.querySelector("#lqUxToday") || D.querySelector("[data-lqux-today]"); if (el) mountToday(el); };
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", auto); else auto();
})(typeof window !== "undefined" ? window : globalThis);
