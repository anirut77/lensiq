/* hoochat/hoochat-facts.js — the "chart facts sheet" of "คุยกับหมอฮู้" (owner entry 135, ux/CHAT-SPEC-TH.md section 1).
 *
 * DETERMINISTIC and ENGINE-SOURCED: every fact comes from the site's own engines, never from the AI and never from a clock or
 * a random number inside this file (the caller passes `now`):
 *   พื้นดวงไทย   lifecal.js LifeCal.taksa (birth-day planet) · horoscope.js HSCore.sunRasi (Thai sidereal Sun sign)
 *   ราศีตะวันตก  astro.js Astro.chart (tropical Sun; Moon only when the birth time is known)
 *   ปาจื้อ       lifecal.js LifeCal.bazi (four pillars, Day Master)
 *   นักษัตร      zodiac.js Zodiac.zodiacYearOf (Chinese New Year boundary)
 *   เลขศาสตร์    horoscope.js HSCore.lifePath / birthdayNumber
 *   เลข 7 ตัว 9 ฐาน  lifecal.js LifeCal.lek7 (total)
 *   กราฟชีวิต     lifecal.js LifeCal.mahaAt (the มหาทักษา period of the present age)
 *   ช่วงเวลา      fortune-period.js LQPeriod.solarYear / solarMonth (流年 / 流月) with their pillars from LifeCal.bazi, the month's
 *               relation to the birth-year animal (Zodiac.relation), good days (lensiq-planner.js LQPlanner.plan, "work", the
 *               person's birth weekday + animal) and "วันควรระวัง" (owner entry 132 item 2: the existing planner rules — the
 *               birth weekday's กาลกิณี day, or the day's branch clashing with the birth-year animal), each with its date.
 * Only what is needed leaves in the sheet: no name, no photo, no place; the birth date and time are needed for the chart.
 * The sheet ends with an ALLOW line (dates, years, planets, terms) that the post-check (hoochat-check.js, also used by the
 * Worker: backend/src/ai/chat.js) holds every reply to. Text <= 2000 characters (the fortune room's reading limit).
 * Tests: tests/unit/hoochat-facts.test.js. */
(function (root) {
  "use strict";
  var isNode = typeof module !== "undefined" && module.exports && typeof require === "function";
  var need = function (n, g) { return root[g] || (isNode ? require(n) : null); };
  var I18N = function () { return need("./hoochat-i18n.js", "LQHooI18n"); };
  /** the engines (browser globals or Node modules) */
  function engines() {
    return { HS: need("../horoscope.js", "HSCore"), LC: need("../lifecal.js", "LifeCal"), AS: need("../astro.js", "Astro"),
      ZD: need("../zodiac.js", "Zodiac"), PL: need("../lensiq-planner.js", "LQPlanner"), LP: need("../fortune-period.js", "LQPeriod") };
  }
  /** the engine functions this sheet reads (documentation and tests) */
  var SOURCES = ["LifeCal.taksa", "LifeCal.mahaAt", "LifeCal.bazi", "LifeCal.lek7", "HSCore.sunRasi", "HSCore.lifePath", "HSCore.birthdayNumber",
    "HSCore.bhumiOf", "HSCore.branchRel", "HSCore.dayPillarJDN", "Astro.chart", "Zodiac.zodiacYearOf", "Zodiac.relation",
    "LQPlanner.plan", "LQPeriod.solarYear", "LQPeriod.solarMonth", "LQPeriod.ictDate"];

  /** planet keys by the Thai planet number (1 = Sun … 8 = Rahu, 9 = Ketu) */
  var PLANET_KEYS = [null, "sun", "moon", "mars", "mercury", "jupiter", "venus", "saturn", "rahu", "ketu"];
  var PLANET_NAMES = {
    th: { sun: "ดวงอาทิตย์", moon: "ดวงจันทร์", mars: "ดาวอังคาร", mercury: "ดาวพุธ", jupiter: "ดาวพฤหัสบดี", venus: "ดาวศุกร์", saturn: "ดาวเสาร์", rahu: "ราหู", ketu: "เกตุ" },
    en: { sun: "Sun", moon: "Moon", mars: "Mars", mercury: "Mercury", jupiter: "Jupiter", venus: "Venus", saturn: "Saturn", rahu: "Rahu", ketu: "Ketu" },
    zh: { sun: "太阳", moon: "月亮", mars: "火星", mercury: "水星", jupiter: "木星", venus: "金星", saturn: "土星", rahu: "罗睺", ketu: "计都" }
  };
  var SIGN_KEYS = ["aries", "taurus", "gemini", "cancer", "leo", "virgo", "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces"];
  var SIGN_NAMES = {
    th: ["ราศีเมษ", "ราศีพฤษภ", "ราศีเมถุน", "ราศีกรกฎ", "ราศีสิงห์", "ราศีกันย์", "ราศีตุลย์", "ราศีพิจิก", "ราศีธนู", "ราศีมังกร", "ราศีกุมภ์", "ราศีมีน"],
    en: ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"],
    zh: ["白羊座", "金牛座", "双子座", "巨蟹座", "狮子座", "处女座", "天秤座", "天蝎座", "射手座", "摩羯座", "水瓶座", "双鱼座"]
  };
  var ANIMAL_KEYS = ["rat", "ox", "tiger", "rabbit", "dragon", "snake", "horse", "goat", "monkey", "rooster", "dog", "pig"];
  var ANIMAL_NAMES = {
    th: ["ชวด", "ฉลู", "ขาล", "เถาะ", "มะโรง", "มะเส็ง", "มะเมีย", "มะแม", "วอก", "ระกา", "จอ", "กุน"],
    en: ["Rat", "Ox", "Tiger", "Rabbit", "Dragon", "Snake", "Horse", "Goat", "Monkey", "Rooster", "Dog", "Pig"],
    zh: ["鼠", "牛", "虎", "兔", "龙", "蛇", "马", "羊", "猴", "鸡", "狗", "猪"]
  };
  /** colours of the five elements (the usual Chinese element colours; the lucky colour = the colour of the chart's first
   *  favourable element, LifeCal.bazi favour[0]) */
  var EL_COLORS = { th: ["เขียว", "แดง", "เหลือง", "ขาว", "น้ำเงิน"], en: ["green", "red", "yellow", "white", "blue"], zh: ["绿色", "红色", "黄色", "白色", "蓝色"] };
  /** the month's state for the answer bank (entry 136): the 流月 branch against the birth-year animal (Zodiac.relation) */
  var STATE_OF = { harmony: "good", trine: "good", same: "good", neutral: "neutral", clash: "caution", harm: "caution", punish: "caution", break: "caution" };
  var EL_KEYS = ["wood", "fire", "earth", "metal", "water"];
  var EL_NAMES = { th: ["ไม้", "ไฟ", "ดิน", "ทอง", "น้ำ"], en: ["Wood", "Fire", "Earth", "Metal", "Water"], zh: ["木", "火", "土", "金", "水"] };
  var REL_NAMES = {
    th: { clash: "ชง", same: "ปีเดียวกัน", harmony: "หกประสาน", trine: "สามประสาน", harm: "ไห่", punish: "เฮ้ง", break: "ผั่ว", neutral: "ปกติ" },
    en: { clash: "clash", same: "same sign", harmony: "six harmony", trine: "three harmony", harm: "harm", punish: "punishment", break: "break", neutral: "neutral" },
    zh: { clash: "冲", same: "同属", harmony: "六合", trine: "三合", harm: "害", punish: "刑", break: "破", neutral: "平" }
  };
  var WEEKDAY_NAMES = {
    th: ["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์"],
    en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
    zh: ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"]
  };
  var L = {
    th: { birth: "วันเกิด", time: "เวลา", noTime: "ไม่ทราบเวลาเกิด", thai: "พื้นดวงไทย", bp: "ดาวประจำวันเกิด", rasi: "อาทิตย์สถิต (นิรายนะ)",
      west: "ราศีตะวันตก", sunIn: "อาทิตย์", moonIn: "จันทร์", bazi: "ปาจื้อ", y: "ปี", mo: "เดือน", d: "วัน", h: "ยาม", dm: "เจ้าวัน", el: "ธาตุ",
      zodiac: "นักษัตร", yearOf: "ปี", lucky: "สีมงคล", state: "สภาพเดือนนี้", st: { good: "ดี", neutral: "กลางๆ", caution: "ควรระวัง" }, num: "เลขศาสตร์", lp: "เลขชีวิต", bn: "เลขวันเกิด", lek7: "เลข 7 ตัว 9 ฐาน", total: "ผลรวม",
      life: "กราฟชีวิต (มหาทักษา)", age: "อายุ", flowY: "流年", flowM: "流月", withBirth: "กับปีเกิด", monthOf: "เดือน",
      good: "วันดี", caution: "วันควรระวัง", why: "ตามตำราฤกษ์ของเว็บนี้", kala: "กาลกิณีของวันเกิด", clash: "ชงกับปีเกิด", to: "ถึง", none: "ไม่มี", born: "เกิดวัน" },
    en: { birth: "Birth date", time: "time", noTime: "birth time unknown", thai: "Thai base chart", bp: "birth-day planet", rasi: "Sun (sidereal)",
      west: "Western signs", sunIn: "Sun", moonIn: "Moon", bazi: "BaZi", y: "year", mo: "month", d: "day", h: "hour", dm: "Day Master", el: "element",
      zodiac: "Chinese zodiac", yearOf: "Year of the", lucky: "lucky colour", state: "this month", st: { good: "good", neutral: "neutral", caution: "take care" }, num: "Numerology", lp: "life path", bn: "birthday number", lek7: "Thai 7-number chart", total: "total",
      life: "Life graph (Maha Taksa)", age: "age", flowY: "流年 (year)", flowM: "流月 (month)", withBirth: "with birth year", monthOf: "month of the",
      good: "Good days", caution: "Days to take care", why: "by this site's day rules", kala: "birth weekday's Kalakini", clash: "clashes with birth year", to: "to", none: "none", born: "born on a" },
    zh: { birth: "出生日期", time: "时间", noTime: "出生时间不详", thai: "泰式本命", bp: "出生日星", rasi: "太阳（恒星黄道）",
      west: "西洋星座", sunIn: "太阳", moonIn: "月亮", bazi: "八字", y: "年", mo: "月", d: "日", h: "时", dm: "日主", el: "五行",
      zodiac: "生肖", yearOf: "属", lucky: "幸运色", state: "本月状态", st: { good: "顺", neutral: "平", caution: "宜谨慎" }, num: "数字学", lp: "生命灵数", bn: "生日数", lek7: "泰式七数九宫", total: "总和",
      life: "人生曲线（大塔沙）", age: "年龄", flowY: "流年", flowM: "流月", withBirth: "与生年", monthOf: "月",
      good: "吉日", caution: "宜谨慎日", why: "按本站择日规则", kala: "出生日的凶位日", clash: "与生年相冲", to: "至", none: "无", born: "出生于" }
  };

  var pad2 = function (n) { return String(n).padStart(2, "0"); };
  var isoOf = function (y, m, d) { return y + "-" + pad2(m) + "-" + pad2(d); };
  var uniq = function (a) { var o = []; a.forEach(function (x) { if (x != null && o.indexOf(x) < 0) o.push(x); }); return o; };

  /** a profile as the sheet needs it, or null when it is not a real date (no name, no place: never read)
   *  @param {any} p @returns {{y: number, m: number, d: number, h: number|null, mi: number|null}|null} */
  function cleanProfile(p) {
    if (!p || typeof p !== "object") return null;
    var y = +p.y, m = +p.m, d = +p.d;
    if (!(y >= 1900 && y <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31)) return null;
    var dt = new Date(Date.UTC(y, m - 1, d));
    if (dt.getUTCMonth() !== m - 1) return null;
    var h = p.h == null || p.h === "" ? null : +p.h, mi = p.mi == null || p.mi === "" ? null : +p.mi;
    if (h != null && !(h >= 0 && h <= 23 && mi != null && mi >= 0 && mi <= 59)) { h = null; mi = null; }
    if (h == null) mi = null;
    return { y: y, m: m, d: d, h: h, mi: mi };
  }

  /** the machine facts (indices / keys / ISO dates), language-free @param {any} profile @param {{now: number, monthOffset?: number}} o */
  function compute(profile, o) {
    var E = engines(), b = cleanProfile(profile);
    if (!b) return null;
    var now = +o.now, off = o.monthOffset === 1 ? 1 : 0;
    var today = E.LP.ictDate(now);
    var hasTime = b.h != null;
    var bb = { y: b.y, m: b.m, d: b.d, h: hasTime ? b.h : 12, mi: hasTime ? b.mi : 0, tz: 7 };
    // Thai base: birth-day planet (Thai day changes at 06:00 when the time is known; without it LifeCal counts noon: noTime)
    var T = E.LC.taksa(hasTime ? bb : { y: b.y, m: b.m, d: b.d, noTime: true });
    var birthPlanet = T.birth.planet; // 1..8 (8 = Rahu: Wednesday night)
    var rasi = E.HS.sunRasi(E.HS.julianDay(b.y, b.m, b.d, bb.h + bb.mi / 60) - 7 / 24).index;
    // Western
    var ch = E.AS.chart({ y: b.y, m: b.m, d: b.d, time: hasTime ? { h: b.h, mi: b.mi } : null, tz: 7 });
    var sunSign = ch.sun.sign, moonSign = hasTime ? ch.moon.sign : null;
    // BaZi (no hour pillar without the time)
    var B = E.LC.bazi(bb), P = B.pillars;
    var pillars = { year: P.year.zh, month: P.month.zh, day: P.day.zh, hour: hasTime ? P.hour.zh : null };
    // Chinese zodiac (Chinese New Year boundary)
    var Z = E.ZD.zodiacYearOf(b.y, b.m, b.d, "chinese");
    // numbers
    var lifePath = E.HS.lifePath(b.y, b.m, b.d).value, bday = E.HS.birthdayNumber(b.d);
    var lek7 = E.LC.lek7(hasTime ? bb : { y: b.y, m: b.m, d: b.d, noTime: true }).total;
    // life graph: the Maha Taksa period of the present age (whole years at today's date)
    var age = today.y - b.y - ((today.m < b.m || (today.m === b.m && today.d < b.d)) ? 1 : 0);
    var maha = E.LC.mahaAt(T, Math.max(0, age));
    // the month the question is about (this month, or next month for a "next month" question), in Thai time
    var ty = today.y, tm = today.m + off;
    if (tm > 12) { tm -= 12; ty += 1; }
    var mid = Date.UTC(ty, tm - 1, 15, 5); // noon of the 15th in Thai time
    var sy = E.LP.solarYear(mid), sm = E.LP.solarMonth(mid);
    var ya = E.LP.ictDate(sy.anchorMs), ma = E.LP.ictDate(sm.anchorMs);
    var flowYear = E.LC.bazi({ y: ya.y, m: ya.m, d: ya.d, h: 12, mi: 0, tz: 7 }).pillars.year;
    var flowMonth = E.LC.bazi({ y: ma.y, m: ma.m, d: ma.d, h: 12, mi: 0, tz: 7 }).pillars.month;
    var flowRel = E.ZD.relation(Z.animal, flowMonth.branch);
    // good days and days to take care in that Gregorian month
    var plannerPlanet = T.birth.rahuNight ? 7 : T.birth.weekday; // planner: birth weekday 0..6, 7 = Wednesday night
    var last = new Date(Date.UTC(ty, tm, 0)).getUTCDate();
    var good = E.PL.plan({ event: "work", from: { y: ty, m: tm, d: 1 }, to: { y: ty, m: tm, d: last }, owners: [{ planet: plannerPlanet, animal: Z.animal }] })
      .slice().sort(function (a, c) { return c.score - a.score || a.d - c.d; }).slice(0, 6)
      .map(function (x) { return isoOf(x.y, x.m, x.d); }).sort();
    var caution = [];
    for (var d = 1; d <= last && caution.length < 8; d++) {
      var wd = E.HS.weekday(ty, tm, d), why = [];
      if (E.HS.bhumiOf(plannerPlanet, wd) === "kalakini") why.push("kala");
      if (E.HS.branchRel(Z.animal, E.HS.dayPillarJDN(E.HS.jdn(ty, tm, d)).branch) === "clash") why.push("clash");
      if (why.length) caution.push({ iso: isoOf(ty, tm, d), why: why });
    }
    return {
      v: 1, asOf: today.iso, month: { y: ty, m: tm, offset: off },
      birth: { iso: isoOf(b.y, b.m, b.d), time: hasTime ? pad2(b.h) + ":" + pad2(b.mi) : null, weekday: E.HS.weekday(b.y, b.m, b.d) },
      birthPlanet: PLANET_KEYS[birthPlanet], rasi: rasi, sunSign: sunSign, moonSign: moonSign,
      pillars: pillars, dayMaster: { zh: B.dayMaster.zh, el: B.dayMaster.el }, element: EL_KEYS[B.dayMaster.el],
      luckyEl: Array.isArray(B.favour) && B.favour.length ? B.favour[0] : B.dayMaster.el, state: STATE_OF[flowRel] || "neutral",
      animal: Z.animal, zodiacYear: Z.year, lifePath: lifePath, birthdayNumber: bday, lek7Total: lek7,
      maha: { planet: PLANET_KEYS[maha.planet], from: maha.from, to: maha.to }, age: age,
      flowYear: { zh: flowYear.zh, branch: flowYear.branch, from: E.LP.ictDate(sy.startMs).iso, to: E.LP.ictDate(sy.endMs).iso },
      flowMonth: { zh: flowMonth.zh, branch: flowMonth.branch, from: E.LP.ictDate(sm.startMs).iso, to: E.LP.ictDate(sm.endMs).iso, rel: flowRel },
      goodDays: good, cautionDays: caution
    };
  }

  /** the allowed sets of a sheet (what a reply may mention) @param {any} f */
  function allowOf(f) {
    var dates = uniq([f.birth.iso, f.asOf, f.flowYear.from, f.flowYear.to, f.flowMonth.from, f.flowMonth.to]
      .concat(f.goodDays, f.cautionDays.map(function (c) { return c.iso; }))).sort();
    var years = uniq(dates.map(function (x) { return +x.slice(0, 4); }).concat([f.zodiacYear, f.month.y])).sort(function (a, b) { return a - b; });
    var planets = uniq(["sun", f.moonSign != null ? "moon" : null, f.birthPlanet, f.maha.planet]);
    var terms = uniq([
      "sign:" + SIGN_KEYS[f.sunSign], f.moonSign != null ? "sign:" + SIGN_KEYS[f.moonSign] : null, "sign:" + SIGN_KEYS[f.rasi],
      "animal:" + ANIMAL_KEYS[f.animal], "animal:" + ANIMAL_KEYS[f.flowYear.branch], "animal:" + ANIMAL_KEYS[f.flowMonth.branch],
      "pillar:" + f.pillars.year, "pillar:" + f.pillars.month, "pillar:" + f.pillars.day, f.pillars.hour ? "pillar:" + f.pillars.hour : null,
      "pillar:" + f.flowYear.zh, "pillar:" + f.flowMonth.zh
    ]);
    return { dates: dates, years: years, planets: planets, terms: terms };
  }

  /** the sheet as text for the model, in the person's language (one fact per line; ends with the ALLOW line)
   *  @param {any} f @param {any} allow @param {string} lang */
  function render(f, allow, lang) {
    var I = I18N(), l = I.langOf(lang), W = L[l], D = function (iso) { return I.fmtDate(iso, l); };
    var sep = l === "zh" ? "：" : ": ", dot = " · ";
    var pn = function (k) { return PLANET_NAMES[l][k]; };
    var an = function (i) { return l === "th" ? "ปี" + ANIMAL_NAMES.th[i] : l === "en" ? ANIMAL_NAMES.en[i] : "属" + ANIMAL_NAMES.zh[i]; };
    var mn = function (i) { return l === "th" ? "เดือน" + ANIMAL_NAMES.th[i] : l === "en" ? W.monthOf + " " + ANIMAL_NAMES.en[i] : ANIMAL_NAMES.zh[i] + W.monthOf; };
    var lines = [];
    lines.push("FACTS v1" + dot + f.asOf + dot + l);
    lines.push(W.birth + sep + D(f.birth.iso) + " (" + W.born + " " + WEEKDAY_NAMES[l][f.birth.weekday] + ")" + dot + (f.birth.time ? W.time + " " + f.birth.time : W.noTime));
    lines.push(W.thai + sep + W.bp + " " + pn(f.birthPlanet) + dot + W.rasi + " " + SIGN_NAMES[l][f.rasi]);
    lines.push(W.west + sep + W.sunIn + " " + SIGN_NAMES[l][f.sunSign] + (f.moonSign != null ? dot + W.moonIn + " " + SIGN_NAMES[l][f.moonSign] : ""));
    var pp = [W.y + " " + f.pillars.year, W.mo + " " + f.pillars.month, W.d + " " + f.pillars.day];
    if (f.pillars.hour) pp.push(W.h + " " + f.pillars.hour);
    lines.push(W.bazi + sep + pp.join(", ") + dot + W.dm + " " + f.dayMaster.zh + " (" + W.el + " " + EL_NAMES[l][f.dayMaster.el] + ")" + dot +
      W.lucky + " " + EL_COLORS[l][f.luckyEl] + " (" + EL_NAMES[l][f.luckyEl] + ")");
    lines.push(W.zodiac + sep + an(f.animal) + " (" + f.zodiacYear + ")");
    lines.push(W.num + sep + W.lp + " " + f.lifePath + dot + W.bn + " " + f.birthdayNumber + dot + W.lek7 + " " + W.total + " " + f.lek7Total);
    lines.push(W.life + sep + W.age + " " + f.maha.from + "–" + f.maha.to + " " + pn(f.maha.planet));
    lines.push(W.flowY + sep + f.flowYear.zh + " (" + an(f.flowYear.branch) + ") " + D(f.flowYear.from) + " " + W.to + " " + D(f.flowYear.to));
    lines.push(W.flowM + sep + f.flowMonth.zh + " (" + mn(f.flowMonth.branch) + ") " + D(f.flowMonth.from) + " " + W.to + " " + D(f.flowMonth.to) + dot +
      W.withBirth + " " + REL_NAMES[l][f.flowMonth.rel] + dot + W.state + " " + W.st[f.state]);
    var monthName = I.fmtMonth(f.month.y, f.month.m, l);
    lines.push(W.good + " " + monthName + " (" + W.why + ")" + sep + (f.goodDays.length ? f.goodDays.map(D).join(", ") : W.none));
    lines.push(W.caution + " " + monthName + sep + (f.cautionDays.length ? f.cautionDays.map(function (c) {
      return D(c.iso) + " (" + c.why.map(function (k) { return W[k]; }).join(", ") + ")";
    }).join(", ") : W.none));
    lines.push("ALLOW dates=" + allow.dates.join(",") + "; years=" + allow.years.join(",") + "; planets=" + allow.planets.join(",") + "; terms=" + allow.terms.join(","));
    return lines.join("\n");
  }

  /**
   * The facts sheet. profile {y, m, d, h?, mi?} (anything else, such as a name, is never read); o.now (ms, required: no clock
   * is read here); o.lang th | en | zh; o.monthOffset 0 (this month) | 1 (next month). Null for an invalid date.
   * @param {any} profile @param {{now: number, lang?: string, monthOffset?: number}} o
   */
  function build(profile, o) {
    if (!o || !isFinite(+o.now)) throw new Error("hoochat-facts: now is required");
    var f = compute(profile, o);
    if (!f) return null;
    var lang = I18N().langOf(o.lang), allow = allowOf(f);
    return { v: 1, lang: lang, asOf: f.asOf, month: f.month, birth: f.birth, f: f, dates: allow.dates, years: allow.years, planets: allow.planets,
      terms: allow.terms, text: render(f, allow, lang) };
  }

  var api = { build: build, compute: compute, cleanProfile: cleanProfile, SOURCES: SOURCES, PLANET_KEYS: PLANET_KEYS, PLANET_NAMES: PLANET_NAMES,
    SIGN_KEYS: SIGN_KEYS, SIGN_NAMES: SIGN_NAMES, EL_KEYS: EL_KEYS, EL_NAMES: EL_NAMES, EL_COLORS: EL_COLORS, STATE_OF: STATE_OF, ANIMAL_KEYS: ANIMAL_KEYS, ANIMAL_NAMES: ANIMAL_NAMES, WEEKDAY_NAMES: WEEKDAY_NAMES, REL_NAMES: REL_NAMES };
  if (isNode) module.exports = api; else root.LQHooFacts = api;
})(typeof window !== "undefined" ? window : globalThis);
