/* fortune-period-bazi.js: the BaZi period layer ("ดวงช่วงนี้", 流年 / 流月) of bazi.html and report.html (owner inbox 2026-11-21
   entry 86 item 6, entry 78 d; the period audit fortune/PERIOD-LAYER-AUDIT-TH.md row "bazi"). Behind window.LENSIQ_FORTUNE_PERIOD
   (lensiq-config.js, default OFF): the pages fetch this file and fortune-period.js only when the switch is on, so the page weight
   with the switch off does not change.
   Method (Chinese element view, the same sources as the horoscope period block, docs/fortune/PERIOD-RULES-EXPERT.md):
     流年 = the year pillar of the Chinese solar year (立春 to 立春, LQPeriod.solarYear);
     流月 = the month pillar of the Chinese solar month (節 to 節, LQPeriod.solarMonth);
     each pillar's stem element against the Day Master (lifecal.js tenGod: peer / output / wealth / officer / resource) and its
     branch against the birth-year branch (lifecal.js yearRelation). The pillars are lifecal.js's own (LifeCal.bazi at the
     period's middle), so every instant inside one month gives the same facts.
   Text: the period phrase tables below (DRAFTS for the expert) and, for the month's meaning and branch line, horoscope.js
   PERIOD_KB (the reviewed-in-progress month table of the horoscope block). Deterministic: no random seed; same person + same month
   = same text, a new month = new text. Every paragraph passes LQPeriod.clean (hard limits + safety lexicon). No plan, price or
   link. Ranges only, never a single day. */
(function (root) {
  "use strict";
  var isNode = typeof module !== "undefined" && module.exports;
  var need = function (n) { try { return isNode ? require(n) : null; } catch (e) { return null; } };
  var LCm = function () { return root.LifeCal || need("./lifecal.js"); };
  var LPm = function () { return root.LQPeriod || need("./fortune-period.js"); };
  var HSm = function () { return root.HSCore || need("./horoscope.js"); };

  /* period phrase tables (DRAFT, listed in docs/fortune/PERIOD-RULES-EXPERT.md): o = the year for the reader, a = to do,
     n = the year in plain words ({br} the year's animal, {el} its element). Thai text carries no Chinese characters. */
  var PZ = function (th, en, zh) { return { status: "draft", th: { o: th[0], a: th[1], n: th[2] }, en: { o: en[0], a: en[1], n: en[2] }, zh: { o: zh[0], a: zh[1], n: zh[2] } }; };
  var PO = function (th, en, zh) { return { status: "draft", th: { o: th }, en: { o: en }, zh: { o: zh } }; };
  var PN = function (th, en, zh) { return { status: "draft", th: { n: th }, en: { n: en }, zh: { n: zh } }; };
  var PERIOD_KB = {
    year: {
      peer: PZ(["ปีนี้คุณมีเพื่อนร่วมทางมากขึ้น งานที่ทำร่วมกับทีมหรือคนที่คิดคล้ายกันมักไปได้ดี เมื่อแบ่งหน้าที่กันให้ชัด",
          "ตกลงกันให้ชัดว่าใครดูแลส่วนไหน ก่อนเริ่มงานร่วมกัน", "ตามแปดอักษร ปีนี้คือปี{br} ธาตุ{el} ซึ่งเป็นธาตุเดียวกับเจ้าชะตาของคุณ"],
        ["This year you have more companions on the road: work done with a team or like-minded people tends to go well when the duties are clear.",
          "Agree who looks after which part before you start working together.", "In BaZi, this is the year of the {br} (element: {el}), the same element as your Day Master."],
        ["今年你身边同路人多，和团队或志同道合的人一起做事往往顺利，只要分工清楚。", "一起开工之前，先说好谁负责哪一部分。", "按八字看，今年是{br}年，五行属{el}，与你的日主五行相同。"]),
      output: PZ(["ปีนี้ฝีมือและความคิดของคุณได้แสดงออก เหมาะกับการนำเสนอ เขียน สอน หรือเริ่มงานที่ใช้ความถนัดของคุณเอง",
          "เลือกผลงานหนึ่งชิ้นที่อยากให้คนเห็น แล้วค่อย ๆ ทำให้เสร็จ", "ตามแปดอักษร ปีนี้คือปี{br} ธาตุ{el} ซึ่งเจ้าชะตาของคุณเป็นผู้ให้กำเนิด"],
        ["This year your skills and ideas find an outlet: a good time to present, write, teach or start something that uses your own strengths.",
          "Pick one piece of work you would like people to see, and finish it step by step.", "In BaZi, this is the year of the {br} (element: {el}), which your Day Master feeds."],
        ["今年你的才华和想法有机会展现，适合做简报、写作、教学，或开始发挥自己专长的事。", "挑一件想让别人看到的作品，一步一步完成。", "按八字看，今年是{br}年，五行属{el}，由你的日主所生。"]),
      wealth: PZ(["ปีนี้เรื่องรายได้และการจัดการเงินของคุณเด่นขึ้น เป็นจังหวะดีสำหรับการวางแผนการเงินอย่างรอบคอบ มากกว่าการเสี่ยงโชค",
          "ทบทวนรายจ่ายประจำ และกันเงินออมไว้ก่อนใช้", "ตามแปดอักษร ปีนี้คือปี{br} ธาตุ{el} ซึ่งเจ้าชะตาของคุณคุมได้"],
        ["This year income and money management come to the front for you: a good time for careful financial planning rather than taking chances.",
          "Review your regular spending, and set savings aside before you spend.", "In BaZi, this is the year of the {br} (element: {el}), which your Day Master keeps in check."],
        ["今年你的收入和理财比较突出，适合仔细规划财务，稳扎稳打。", "检查一下固定开支，先存钱再花钱。", "按八字看，今年是{br}年，五行属{el}，是你的日主所克。"]),
      officer: PZ(["ปีนี้คุณอาจได้รับหน้าที่และความรับผิดชอบมากขึ้น บางช่วงอาจรู้สึกกดดัน แต่เป็นจังหวะที่ช่วยให้คุณเติบโต เมื่อจัดลำดับงานให้ชัดและพักให้พอ",
          "แบ่งงานใหญ่เป็นขั้นเล็ก ๆ และกันเวลาพักไว้ในตาราง", "ตามแปดอักษร ปีนี้คือปี{br} ธาตุ{el} ซึ่งคุมเจ้าชะตาของคุณ"],
        ["This year you may take on more duties and responsibility. At times it can feel like pressure, yet it helps you grow when you set clear priorities and rest enough.",
          "Break big tasks into small steps, and keep time for rest in your schedule.", "In BaZi, this is the year of the {br} (element: {el}), which keeps your Day Master in check."],
        ["今年你可能承担更多职责，有时会觉得有压力，但只要排好轻重、休息充足，这股压力能帮你成长。", "把大任务拆成小步骤，日程里留出休息时间。", "按八字看，今年是{br}年，五行属{el}，会克制你的日主。"]),
      resource: PZ(["ปีนี้คุณมีแรงหนุนจากผู้ใหญ่และความรู้ใหม่ เหมาะกับการเรียนรู้ ขอคำแนะนำ และดูแลใจตัวเอง",
          "ลงเรียนหรืออ่านเรื่องใหม่สักเรื่อง แล้วจดสิ่งที่ได้", "ตามแปดอักษร ปีนี้คือปี{br} ธาตุ{el} ซึ่งหนุนเจ้าชะตาของคุณ"],
        ["This year support reaches you from mentors and new knowledge: a good time to learn, ask for advice and look after yourself.",
          "Take a course or read up on one new subject, and note what you learn.", "In BaZi, this is the year of the {br} (element: {el}), which feeds your Day Master."],
        ["今年有长辈和新知识给你助力，适合学习、请教，也好好照顾自己的心。", "报一门课或读一个新主题，把收获记下来。", "按八字看，今年是{br}年，五行属{el}，正好生扶你的日主。"])
    },
    // the year's branch against the birth-year branch (lifecal.js yearRelation; neutral = no line)
    yearBranch: {
      clash: PO("ตามความเชื่อ ปีนี้ชงกับปีนักษัตรของคุณ จึงควรใจเย็น ค่อย ๆ ตัดสินใจเรื่องใหญ่ และเผื่อเวลาให้ทุกเรื่อง",
        "In folk belief this year clashes with your animal sign, so stay calm, take big decisions step by step and leave extra time for everything.",
        "按民间说法，今年与你的生肖相冲，宜沉住气，大事慢慢决定，凡事多留些时间。"),
      same: PO("ปีนี้เป็นปีนักษัตรเดียวกับปีเกิดของคุณ ตามความเชื่อเป็นปีที่ควรดูแลตัวเองและการเงินอย่างสม่ำเสมอเป็นพิเศษ",
        "This year is the year of your own animal sign; in folk belief it is a year to look after yourself and your money with extra steadiness.",
        "今年是你的本命年，按民间说法，宜格外稳定地照顾好自己和财务。"),
      harmony: PO("ปีนี้ยังประสานกับปีนักษัตรของคุณ เป็นจังหวะดีสำหรับความร่วมมือและการเริ่มต้นสิ่งใหม่",
        "This year also harmonizes with your animal sign, a good moment for teamwork and new beginnings.",
        "今年也与你的生肖相合，是合作和开始新事情的好时机。"),
      trine: PO("ปีนี้ยังอยู่ในกลุ่มสามประสานกับปีนักษัตรของคุณ เป้าหมายของคุณกับคนรอบตัวจึงไปทางเดียวกันได้ง่าย",
        "This year also sits in the same trine as your animal sign, so your goals and those of the people around you line up more easily.",
        "今年也与你的生肖同属三合，你和身边人的目标更容易一致。"),
      harm: PO("ตามความเชื่อ ปีนี้ไม่ค่อยเข้ากับปีนักษัตรของคุณในเรื่องคนใกล้ตัว จึงควรพูดคุยให้ชัดและรับฟังกันให้มากขึ้น",
        "In folk belief this year sits a little awkwardly with your animal sign where close people are concerned, so talk things through clearly and listen more.",
        "按民间说法，今年与你的生肖相害，和身边人相处宜把话说清楚、多倾听。"),
      punish: PO("ตามความเชื่อ ปีนี้มีแรงเสียดทานกับปีนักษัตรของคุณ จึงควรทำตามกติกาและตรวจรายละเอียดให้รอบคอบ",
        "In folk belief this year brings some friction with your animal sign, so follow the rules and check the details with care.",
        "按民间说法，今年与你的生肖相刑，宜按规矩办事，细节多核对。"),
      "break": PO("ตามความเชื่อ ปีนี้มีแรงกระทบเล็ก ๆ กับปีนักษัตรของคุณ แผนอาจต้องปรับบ้าง จึงควรเผื่อทางเลือกไว้",
        "In folk belief this year gives your animal sign a small jolt; plans may need adjusting, so keep a fallback ready.",
        "按民间说法，今年与你的生肖相破，计划可能要调整，宜预留备选方案。")
    },
    // the month in plain words (the month's meaning o / a comes from horoscope.js PERIOD_KB.rel, same five relations)
    month: {
      peer: PN("ตามแปดอักษร เดือนนี้คือเดือน{br} ธาตุ{el} ซึ่งเป็นธาตุเดียวกับเจ้าชะตาของคุณ", "In BaZi, this is the month of the {br} (element: {el}), the same element as your Day Master.",
        "按八字看，本月是{br}月，五行属{el}，与你的日主五行相同。"),
      output: PN("ตามแปดอักษร เดือนนี้คือเดือน{br} ธาตุ{el} ซึ่งเจ้าชะตาของคุณเป็นผู้ให้กำเนิด", "In BaZi, this is the month of the {br} (element: {el}), which your Day Master feeds.",
        "按八字看，本月是{br}月，五行属{el}，由你的日主所生。"),
      wealth: PN("ตามแปดอักษร เดือนนี้คือเดือน{br} ธาตุ{el} ซึ่งเจ้าชะตาของคุณคุมได้", "In BaZi, this is the month of the {br} (element: {el}), which your Day Master keeps in check.",
        "按八字看，本月是{br}月，五行属{el}，是你的日主所克。"),
      officer: PN("ตามแปดอักษร เดือนนี้คือเดือน{br} ธาตุ{el} ซึ่งคุมเจ้าชะตาของคุณ", "In BaZi, this is the month of the {br} (element: {el}), which keeps your Day Master in check.",
        "按八字看，本月是{br}月，五行属{el}，会克制你的日主。"),
      resource: PN("ตามแปดอักษร เดือนนี้คือเดือน{br} ธาตุ{el} ซึ่งหนุนเจ้าชะตาของคุณ", "In BaZi, this is the month of the {br} (element: {el}), which feeds your Day Master.",
        "按八字看，本月是{br}月，五行属{el}，正好生扶你的日主。")
    }
  };
  // lifecal.js ten god -> horoscope.js PERIOD_KB.rel key (the same five element relations)
  var HS_REL = { peer: "same", output: "output", wealth: "wealth", officer: "power", resource: "resource" };

  /** the period facts of chart B at instant ms: { year: {period, pillar, el, god, rel}, month: {…} } */
  function facts(B, ms) {
    var LC = LCm(), LP = LPm(), m = LP.solarMonth(ms), y = LP.solarYear(ms), d = LP.ictDate(m.anchorMs);
    var P = LC.bazi({ y: d.y, m: d.m, d: d.d, h: 12, mi: 0, tz: 7, noTime: false }).pillars;
    var one = function (per, p) {
      var el = LC.STEM_EL[p.stem];
      return { period: per, pillar: { stem: p.stem, branch: p.branch, zh: p.zh }, el: LC.EL_KEYS[el], god: LC.tenGod(B.dayMaster.el, el), rel: LC.yearRelation(B.pillars.year.branch, p.branch) };
    };
    return { year: one(y, P.year), month: one(m, P.month) };
  }

  /** the period reading of chart B at instant ms in lang: { lang, sections: [year, month, advice], facts: [year pillar, month pillar],
   *  plan: null, period, year }. Synchronous and deterministic (no seed, no clock other than ms). */
  function read(FA, B, ms, lang) {
    var LP = LPm(), HS = HSm(), F = facts(B, ms), L = lang === "en" || lang === "zh" ? lang : "th", sp = L === "zh" ? "" : " ";
    var fill = function (t, v) { return String(t || "").replace(/\{(\w+)\}/g, function (m, k) { return v[k] != null ? v[k] : m; }); };
    var BRN = { th: ["ชวด", "ฉลู", "ขาล", "เถาะ", "มะโรง", "มะเส็ง", "มะเมีย", "มะแม", "วอก", "ระกา", "จอ", "กุน"],
      en: ["Rat", "Ox", "Tiger", "Rabbit", "Dragon", "Snake", "Horse", "Goat", "Monkey", "Rooster", "Dog", "Pig"],
      zh: ["子（鼠）", "丑（牛）", "寅（虎）", "卯（兔）", "辰（龙）", "巳（蛇）", "午（马）", "未（羊）", "申（猴）", "酉（鸡）", "戌（狗）", "亥（猪）"] };
    var vars = function (x) { return { br: BRN[L][x.pillar.branch], el: LP.elName(x.el, L) }; };
    var joinS = function (xs) { return xs.filter(Boolean).join(sp); };
    var cl = function (t) { return LP.clean(FA, t); };
    var Y = PERIOD_KB.year[F.year.god][L], YB = PERIOD_KB.yearBranch[F.year.rel];
    var HK = HS && HS.PERIOD_KB, ME = HK && HK.rel[HS_REL[F.month.god]], MB = HK && HK.branch[F.month.rel];
    var MN = PERIOD_KB.month[F.month.god][L];
    var secs = [
      { id: "year", title: LP.phrase("secYear", L, { range: LP.range(F.year.period, L) }),
        paragraphs: [cl(joinS([Y.o, YB ? YB[L].o : ""])), cl(fill(Y.n, vars(F.year)))].filter(Boolean) },
      { id: "month", title: LP.phrase("secMonth", L, { range: LP.range(F.month.period, L) }),
        paragraphs: [cl(joinS([ME ? ME[L].o : "", MB ? MB[L].o : ""])), cl(fill(MN.n, vars(F.month)))].filter(Boolean) },
      { id: "advice", title: LP.phrase("secAdvice", L),
        paragraphs: [cl(Y.a), ME ? cl(ME[L].a) : "", cl(LP.phrase("closing", L))].filter(function (x, i, a) { return x && a.indexOf(x) === i; }) }
    ].filter(function (s) { return s.paragraphs.length; });
    var fx = [cl(LP.phrase("factYearPillar", L, { gz: F.year.pillar.zh, el: LP.elName(F.year.el, L) })),
      cl(LP.phrase("factMonthPillar", L, { gz: F.month.pillar.zh, el: LP.elName(F.month.el, L) }))].filter(Boolean);
    return { source: "local", mode: "gentle", lang: L, sections: secs, plan: null, facts: fx, period: F.month.period.id, year: F.year.period.id };
  }

  /** the method line of the block, as plain text (the report prints it under its period part) */
  function methodLine(res, lang) {
    var LP = LPm(), L = lang === "en" || lang === "zh" ? lang : "th";
    return [LP.phrase("methodBazi", L), (res.facts || []).join(" · "), LP.phrase("solarMonth", L), LP.phrase("belief", L)].filter(Boolean).join(" · ");
  }

  /** put the block into host (bazi.html, after the base reading). opts: { B (lifecal chart), now (ms), lang, FA, id }.
   *  Nothing unless the switch is on (LQPeriod.enabled()). */
  function mount(host, opts) {
    var LP = LPm();
    if (!host || !LP || !LP.enabled()) return null;
    opts = opts || {};
    var FA = opts.FA || root.FortuneAI, now = opts.now == null ? Date.now() : opts.now, L = opts.lang;
    var res = read(FA, opts.B, now, L), period = LP.solarMonth(now);
    var doc = host.ownerDocument, calm = false;
    try { var CR = root.LQFortuneCrisis; calm = !!(CR && (CR.calmOn(doc) || CR.active(doc))); } catch (e) { calm = false; }
    LP.style(doc);
    host.innerHTML = LP.html({ id: opts.id || "lcPeriod", period: period, lang: L, calm: calm, method: "methodBazi", view: "viewBazi", methodFacts: res.facts });
    host.hidden = false;
    var body = host.querySelector(".lq-period-body");
    var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
    if (body) body.innerHTML = res.sections.map(function (s) { return '<section class="fa-section" data-section="' + esc(s.id) + '"><h4>' + esc(s.title) + "</h4>" +
      s.paragraphs.map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") + "</section>"; }).join("");
    return res;
  }

  var api = { PERIOD_KB: PERIOD_KB, facts: facts, read: read, methodLine: methodLine, mount: mount };
  if (isNode) module.exports = api; else root.LQPeriodBazi = api;
})(typeof window !== "undefined" ? window : globalThis);
