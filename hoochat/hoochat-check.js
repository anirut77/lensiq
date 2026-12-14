/* hoochat/hoochat-check.js — the POST-CHECK of "คุยกับหมอฮู้" (owner entry 135, ux/CHAT-SPEC-TH.md section 1: "ห้ามเพิ่มวันที่/ดาว/มุม
 * ที่ไม่มีในแผ่น (ตรวจหลังตอบ: วันที่ทุกตัวในคำตอบต้องอยู่ในแผ่น)").
 * Every DATE (TH / EN / ZH / numeric forms, ranges such as 13–15 ธ.ค.), every YEAR (CE or BE), every PLANET (ดาว…, Sun, 太阳 …)
 * and every chart TERM (zodiac signs, Chinese zodiac animals named as a year / month, BaZi pillars such as 丙午) found in a reply
 * must be in the facts sheet (hoochat-facts.js: its dates / years / planets / terms, or the ALLOW line of its text). Anything
 * else is a problem and the reply is not shown: the page asks once more, then shows the safe answer built from the sheet
 * alone (hoochat-core.js); the Worker answers invalid_output and the page falls back the same way (backend/src/ai/chat.js).
 * Weekday names (วันจันทร์, Monday, 星期一) are not planets. Clock times (09:30) and ages are not dates. Pure; no DOM, no network.
 * Shared by the page and the Worker (one source). Tests: tests/unit/hoochat-check.test.js. */
(function (root) {
  "use strict";
  var HEADER = "FACTS v1";
  var TH_MONTHS = [["ม.ค.", "มกราคม", "มกรา"], ["ก.พ.", "กุมภาพันธ์", "กุมภา"], ["มี.ค.", "มีนาคม", "มีนา"], ["เม.ย.", "เมษายน", "เมษา"],
    ["พ.ค.", "พฤษภาคม", "พฤษภา"], ["มิ.ย.", "มิถุนายน", "มิถุนา"], ["ก.ค.", "กรกฎาคม", "กรกฎา"], ["ส.ค.", "สิงหาคม", "สิงหา"],
    ["ก.ย.", "กันยายน", "กันยา"], ["ต.ค.", "ตุลาคม", "ตุลา"], ["พ.ย.", "พฤศจิกายน", "พฤศจิกา"], ["ธ.ค.", "ธันวาคม", "ธันวา"]];
  var EN_MONTHS = ["jan(?:uary)?", "feb(?:ruary)?", "mar(?:ch)?", "apr(?:il)?", "may", "june?", "july?", "aug(?:ust)?", "sep(?:t(?:ember)?)?", "oct(?:ober)?",
    "nov(?:ember)?", "dec(?:ember)?"];
  var esc = function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); };
  var TH_ALT = [];
  TH_MONTHS.forEach(function (names, i) { names.forEach(function (n) { TH_ALT.push({ re: esc(n).replace(/\\\./g, "\\.?\\s?"), m: i + 1, len: n.length }); }); });
  TH_ALT.sort(function (a, b) { return b.len - a.len; });
  var TH_MON = "(" + TH_ALT.map(function (x) { return x.re; }).join("|") + ")";
  var EN_MON = "(" + EN_MONTHS.join("|") + ")\\.?";
  var DASH = "\\s*(?:-|–|—|ถึง|to|至|到|~)\\s*";
  var YEAR = "(\\d{4})";
  var RE = {
    th: new RegExp("(\\d{1,2})(?:" + DASH + "(\\d{1,2}))?\\s*" + TH_MON + "(?:\\s*(?:พ\\.\\s?ศ\\.|ค\\.\\s?ศ\\.)?\\s*" + YEAR + ")?", "g"),
    enDM: new RegExp("\\b(\\d{1,2})(?:st|nd|rd|th)?(?:" + DASH + "(\\d{1,2})(?:st|nd|rd|th)?)?\\s+(?:of\\s+)?" + EN_MON + "(?:,?\\s+" + YEAR + ")?", "gi"),
    enMD: new RegExp("\\b" + EN_MON + "\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:" + DASH + "(\\d{1,2})(?:st|nd|rd|th)?)?\\b(?:,?\\s+" + YEAR + ")?", "gi"),
    zh: /(?:(\d{4})\s*年\s*)?(\d{1,2})\s*月\s*(\d{1,2})\s*(?:[日号號])?(?:\s*(?:-|–|—|至|到|~)\s*(?:(\d{1,2})\s*月\s*)?(\d{1,2})\s*[日号號])?/g,
    ymd: /(?<![\d.])(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?![\d])/g,
    dmy: /(?<![\d.:])(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})(?![\d])/g,
    year: /(?<![\d:.,/-])(\d{4})(?![\d:])/g
  };
  /** Thai / Arabic-Indic / full-width digits as 0-9 @param {string} s */
  var digits = function (s) {
    return s.replace(/[๐-๙]/g, function (c) { return String(c.charCodeAt(0) - 0x0E50); })
      .replace(/[０-９]/g, function (c) { return String(c.charCodeAt(0) - 0xFF10); });
  };
  /** a year as CE: BE (2443–2643) minus 543; 2-digit years are BE short forms (69 -> 2569 -> 2026) or CE (26 -> 2026)
   *  @param {string|number|undefined} y @returns {number|null} */
  function ceYear(y) {
    if (y == null || y === "") return null;
    var n = +y;
    if (String(y).length === 2) n = n >= 43 ? 2500 + n - 543 : 2000 + n;
    if (n >= 2443 && n <= 2643) n -= 543;
    return n;
  }
  var pad2 = function (n) { return String(n).padStart(2, "0"); };
  /** @param {number|null} y @param {number} m @param {number} d */
  var dateKey = function (y, m, d) { return (y == null ? "" : y + "-") + pad2(m) + "-" + pad2(d); };
  var thMonth = function (s) {
    var flat = s.replace(/[\s.]/g, "");
    for (var j = 0; j < TH_MONTHS.length; j++) if (TH_MONTHS[j].some(function (n) { return n.replace(/[\s.]/g, "") === flat; })) return j + 1;
    return 0;
  };
  var enMonth = function (s) { var k = s.toLowerCase().slice(0, 3); return ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"].indexOf(k) + 1; };

  /** dates found in a text: {y: number|null, m, d}[] (a range gives both ends; years are CE) @param {string} text */
  function findDates(text) {
    var s = digits(String(text == null ? "" : text)), out = [];
    var add = function (y, m, d) { m = +m; d = +d; if (m >= 1 && m <= 12 && d >= 1 && d <= 31) out.push({ y: ceYear(y), m: m, d: d }); };
    var x;
    RE.th.lastIndex = 0;
    while ((x = RE.th.exec(s))) { var mth = thMonth(x[3]); if (mth) { add(x[4], mth, x[1]); if (x[2]) add(x[4], mth, x[2]); } }
    RE.enDM.lastIndex = 0;
    while ((x = RE.enDM.exec(s))) { var me = enMonth(x[3]); add(x[4], me, x[1]); if (x[2]) add(x[4], me, x[2]); }
    RE.enMD.lastIndex = 0;
    while ((x = RE.enMD.exec(s))) { var mm = enMonth(x[1]); add(x[4], mm, x[2]); if (x[3]) add(x[4], mm, x[3]); }
    RE.zh.lastIndex = 0;
    while ((x = RE.zh.exec(s))) { add(x[1], x[2], x[3]); if (x[5]) add(x[1], x[4] || x[2], x[5]); }
    RE.ymd.lastIndex = 0;
    while ((x = RE.ymd.exec(s))) add(x[1], x[2], x[3]);
    RE.dmy.lastIndex = 0;
    while ((x = RE.dmy.exec(s))) add(x[3], x[2], x[1]);
    return out;
  }
  /** 4-digit years found in a text, as CE (1900–2100 CE or 2443–2643 BE; other 4-digit numbers are not years) @param {string} text */
  function findYears(text) {
    var s = digits(String(text == null ? "" : text)), out = [], x;
    RE.year.lastIndex = 0;
    while ((x = RE.year.exec(s))) {
      var n = +x[1];
      if ((n >= 1900 && n <= 2100) || (n >= 2443 && n <= 2643)) { var c = ceYear(n); if (out.indexOf(c) < 0) out.push(c); }
    }
    return out;
  }

  // planets: Thai only with ดาว / ดวง / พระ in front (a bare อาทิตย์ / จันทร์ is a weekday), weekday phrases removed first
  var TH_WEEKDAY = /วัน(?:ที่\s*\d+\s*)?(?:อาทิตย์|จันทร์|อังคาร|พุธ|พฤหัส(?:บดี)?|ศุกร์|เสาร์)/g;
  var TH_PLANET = [["sun", /(?:ดวง|พระ)อาทิตย์|ดาวอาทิตย์/], ["moon", /(?:ดวง|พระ)จันทร์|ดาวจันทร์/], ["mars", /ดาวอังคาร|พระอังคาร/],
    ["mercury", /ดาวพุธ|พระพุธ/], ["jupiter", /ดาวพฤหัส|พระพฤหัส/], ["venus", /ดาวศุกร์|พระศุกร์/], ["saturn", /ดาวเสาร์|พระเสาร์/],
    ["rahu", /ราหู/], ["ketu", /เกตุ/], ["uranus", /มฤตยู|ยูเรนัส/], ["neptune", /เนปจูน/], ["pluto", /พลูโต/]];
  var EN_PLANET = /\b(sun|moon|mercury|venus|mars|jupiter|saturn|rahu|ketu|uranus|neptune|pluto)\b/gi;
  var ZH_PLANET = [["sun", /太阳|太陽/], ["moon", /月亮|月球|太阴|太陰/], ["mercury", /水星/], ["venus", /金星/], ["mars", /火星/], ["jupiter", /木星/],
    ["saturn", /土星/], ["rahu", /罗睺|羅睺/], ["ketu", /计都|計都/], ["uranus", /天王星/], ["neptune", /海王星/], ["pluto", /冥王星/]];
  /** planet keys named in a text @param {string} text */
  function findPlanets(text) {
    var s = String(text == null ? "" : text), out = [];
    var add = function (k) { if (out.indexOf(k) < 0) out.push(k); };
    var th = s.replace(/\s+/g, "").replace(TH_WEEKDAY, " ");
    TH_PLANET.forEach(function (p) { if (p[1].test(th)) add(p[0]); });
    var x; EN_PLANET.lastIndex = 0;
    while ((x = EN_PLANET.exec(s))) add(x[1].toLowerCase());
    ZH_PLANET.forEach(function (p) { if (p[1].test(s)) add(p[0]); });
    return out;
  }

  var SIGN_KEYS = ["aries", "taurus", "gemini", "cancer", "leo", "virgo", "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces"];
  var TH_SIGN = ["เมษ", "พฤษภ", "เมถุน", "กรกฎ", "สิงห์", "กันย์", "ตุลย์", "พิจิก", "ธนู", "มังกร", "กุมภ์", "มีน"];
  var ZH_SIGN = ["白羊", "金牛", "双子", "巨蟹", "狮子", "处女", "天秤", "天蝎", "射手", "摩羯", "水瓶", "双鱼"];
  var ANIMAL_KEYS = ["rat", "ox", "tiger", "rabbit", "dragon", "snake", "horse", "goat", "monkey", "rooster", "dog", "pig"];
  var TH_ANIMAL = ["ชวด", "ฉลู", "ขาล", "เถาะ", "มะโรง", "มะเส็ง", "มะเมีย", "มะแม", "วอก", "ระกา", "จอ", "กุน"];
  var EN_ANIMAL = ["rat", "ox", "tiger", "rabbit", "dragon", "snake", "horse", "goat", "monkey", "rooster", "dog", "pig"];
  var ZH_ANIMAL = ["鼠", "牛", "虎", "兔", "龙", "蛇", "马", "羊", "猴", "鸡", "狗", "猪"];
  var TH_SIGN_RE = new RegExp("ราศี(" + TH_SIGN.slice().sort(function (a, b) { return b.length - a.length; }).join("|") + ")", "g");
  var EN_SIGN_RE = new RegExp("\\b(" + SIGN_KEYS.join("|") + ")\\b", "gi");
  var ZH_SIGN_RE = new RegExp("(" + ZH_SIGN.join("|") + ")座", "g");
  var TH_ANIMAL_RE = new RegExp("(?:ปี|เดือน|นักษัตร)(" + TH_ANIMAL.slice().sort(function (a, b) { return b.length - a.length; }).join("|") + ")", "g");
  var EN_ANIMAL_RE = new RegExp("\\b(?:(?:year|month) of the\\s+(" + EN_ANIMAL.join("|") + ")|(" + EN_ANIMAL.join("|") + ")\\s+(?:year|month))\\b", "gi");
  var ZH_ANIMAL_RE = new RegExp("属(" + ZH_ANIMAL.join("|") + ")|(" + ZH_ANIMAL.join("|") + ")(?:年|月)", "g");
  var PILLAR_RE = /([甲乙丙丁戊己庚辛壬癸])([子丑寅卯辰巳午未申酉戌亥])/g;
  /** chart terms named in a text: "sign:<key>", "animal:<key>", "pillar:<stem><branch>" @param {string} text */
  function findTerms(text) {
    var s = String(text == null ? "" : text), th = s.replace(/\s+/g, ""), out = [], x;
    var add = function (k) { if (out.indexOf(k) < 0) out.push(k); };
    TH_SIGN_RE.lastIndex = 0; while ((x = TH_SIGN_RE.exec(th))) add("sign:" + SIGN_KEYS[TH_SIGN.indexOf(x[1])]);
    EN_SIGN_RE.lastIndex = 0; while ((x = EN_SIGN_RE.exec(s))) add("sign:" + x[1].toLowerCase());
    ZH_SIGN_RE.lastIndex = 0; while ((x = ZH_SIGN_RE.exec(s))) add("sign:" + SIGN_KEYS[ZH_SIGN.indexOf(x[1])]);
    TH_ANIMAL_RE.lastIndex = 0; while ((x = TH_ANIMAL_RE.exec(th))) add("animal:" + ANIMAL_KEYS[TH_ANIMAL.indexOf(x[1])]);
    EN_ANIMAL_RE.lastIndex = 0; while ((x = EN_ANIMAL_RE.exec(s))) add("animal:" + (x[1] || x[2]).toLowerCase());
    ZH_ANIMAL_RE.lastIndex = 0; while ((x = ZH_ANIMAL_RE.exec(s))) add("animal:" + ANIMAL_KEYS[ZH_ANIMAL.indexOf(x[1] || x[2])]);
    PILLAR_RE.lastIndex = 0; while ((x = PILLAR_RE.exec(s))) add("pillar:" + x[1] + x[2]);
    return out;
  }

  /** the allowed sets of a sheet object, or of a sheet TEXT (its ALLOW line); null when the text is not a facts sheet
   *  @param {any} sheet @returns {{dates: string[], years: number[], planets: string[], terms: string[]}|null} */
  function allowOf(sheet) {
    if (sheet && typeof sheet === "object" && Array.isArray(sheet.dates)) {
      return { dates: sheet.dates.slice(), years: (sheet.years || []).map(Number), planets: (sheet.planets || []).slice(), terms: (sheet.terms || []).slice() };
    }
    var t = String(sheet == null ? "" : sheet);
    if (t.indexOf(HEADER) !== 0) return null;
    var line = t.split("\n").filter(function (l) { return l.indexOf("ALLOW ") === 0; }).pop();
    if (!line) return { dates: [], years: [], planets: [], terms: [] };
    var get = function (k) { var m = new RegExp("(?:^|[ ;])" + k + "=([^;]*)").exec(line); return m && m[1].trim() ? m[1].trim().split(",") : []; };
    return { dates: get("dates"), years: get("years").map(Number), planets: get("planets"), terms: get("terms") };
  }

  /** every date / year / planet / term of a reply, as found @param {string} reply */
  function extract(reply) {
    return { dates: findDates(reply), years: findYears(reply), planets: findPlanets(reply), terms: findTerms(reply) };
  }

  /**
   * The post-check. sheet: a facts sheet object (hoochat-facts.js build()) or its text. Returns {ok, problems}; a problem is
   * {type: "date" | "year" | "planet" | "term" | "sheet", value}. Without a usable sheet nothing can be checked: not ok.
   * @param {string} reply @param {any} sheet
   */
  function check(reply, sheet) {
    var A = allowOf(sheet), problems = [];
    if (!A) return { ok: false, problems: [{ type: "sheet", value: "no facts sheet" }] };
    var X = extract(reply);
    var md = A.dates.map(function (iso) { return iso.slice(5); });
    X.dates.forEach(function (d) {
      var ok = d.y == null ? md.indexOf(dateKey(null, d.m, d.d)) >= 0 : A.dates.indexOf(dateKey(d.y, d.m, d.d)) >= 0;
      if (!ok) problems.push({ type: "date", value: dateKey(d.y, d.m, d.d) });
    });
    X.years.forEach(function (y) { if (A.years.indexOf(y) < 0) problems.push({ type: "year", value: String(y) }); });
    X.planets.forEach(function (p) { if (A.planets.indexOf(p) < 0) problems.push({ type: "planet", value: p }); });
    X.terms.forEach(function (k) { if (A.terms.indexOf(k) < 0) problems.push({ type: "term", value: k }); });
    return { ok: problems.length === 0, problems: problems };
  }
  /** problem labels for the Worker's verify(): the category only (nothing taken from the reply), one per category; [] when the
   *  reading is not a facts sheet @param {string} reply @param {string} reading */
  function factsProblems(reply, reading) {
    if (String(reading == null ? "" : reading).indexOf(HEADER) !== 0) return [];
    var out = [];
    check(reply, reading).problems.forEach(function (p) { var l = "not in the facts sheet: " + p.type; if (out.indexOf(l) < 0) out.push(l); });
    return out;
  }

  var api = { HEADER: HEADER, check: check, extract: extract, allowOf: allowOf, factsProblems: factsProblems, findDates: findDates, findYears: findYears,
    findPlanets: findPlanets, findTerms: findTerms, ceYear: ceYear };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.LQHooCheck = api;
})(typeof window !== "undefined" ? window : globalThis);
