/* hoochat/hoochat-mock.js — the MOCK provider of "คุยกับหมอฮู้" and the safe answers (owner entry 135: mock replies only until the owner
 * sets a key himself). No network code of any kind: no provider, no key, no address.
 *   send(payload)        -> Promise {ok: true, text}: a fixed-template answer in the answer layout, built ONLY from the facts
 *                           sheet (chart questions) or a fixed guidance text (other kinds). Deterministic.
 *   safe(sheet, cls, l)  -> the safe answer shown when a reply fails the post-check twice: the same sheet-only template, so
 *                           every date / planet / term in it is in the sheet by construction (tested).
 *   fixed(kind, l)       -> the fixed text of a non-chart kind (knowledge / belief / market / health / distress; S31: gamble, the
 *                           lottery / betting decline of hoochat-core.js when no v2 care answer is usable); the fixed
 *                           "not financial advice" / "no diagnosis" lines are added to every market / health answer by
 *                           hoochat-core.js (layout.note), whatever the provider wrote.
 * The layout is plain text, one tagged line per part (the same format the system prompt asks the model for):
 *   #cat <label> · #title <one line> · #key <the one bold sentence> · #p <short paragraph> (2-3) · #try <one thing to try> ·
 *   #end <short closing line>
 * Voice (spec section 3): polite, warm, today's language; calls itself หมอฮู้ (NAMES), calls the person คุณ; no archaic
 * pronouns, no animal sounds; "take care" (ระวัง), never "forbidden" (ห้าม). Text is a DRAFT (docs/UX-TEXT-DRAFTS-S18.md).
 * Tests: tests/unit/hoochat-flow.test.js, tests/unit/hoochat-check.test.js. */
(function (root) {
  "use strict";
  var isNode = typeof module !== "undefined" && module.exports && typeof require === "function";
  var I18N = function () { return root.LQHooI18n || (isNode ? require("./hoochat-i18n.js") : null); };
  var FACTS = function () { return root.LQHooFacts || (isNode ? require("./hoochat-facts.js") : null); };

  /** a date without the year, as the person reads it: 13 ธ.ค. · 13 Dec · 12月13日 @param {string} iso @param {string} l */
  function shortDate(iso, l) {
    var p = iso.split("-"), m = +p[1], d = +p[2], I = I18N();
    if (l === "zh") return m + "月" + d + "日";
    return d + " " + I.MONTHS[l === "en" ? "en" : "th"].s[m - 1];
  }
  var joinDates = function (list, l) {
    var a = list.map(function (x) { return shortDate(x, l); });
    if (l === "zh") return a.join("、");
    if (a.length < 2) return a.join("");
    return a.slice(0, -1).join(", ") + (l === "en" ? " and " : " และ ") + a[a.length - 1];
  };

  var TOPIC_TH = { love: "ความรัก", work: "การงาน", money: "การเงิน", health: "สุขภาพ", general: "ภาพรวม", family: "ครอบครัว", decision: "การตัดสินใจ",
    business: "ธุรกิจ", study: "การเรียน", compat: "ความสัมพันธ์กับคนในใจ" };
  var TOPIC_EN = { love: "love", work: "work", money: "money", health: "health", general: "the overall picture", family: "family", decision: "your decision",
    business: "your business", study: "your studies", compat: "you and someone special" };
  var TOPIC_ZH = { love: "感情", work: "工作", money: "财运", health: "健康", general: "整体运势", family: "家庭", decision: "抉择", business: "生意", study: "学业", compat: "你和心上人" };
  var TRY = {
    th: { love: "เลือกหนึ่งวันจาก {g1} ส่งข้อความสั้นๆ ถามไถ่คนที่คุณคิดถึง", work: "ใช้ {g1} เริ่มงานสำคัญที่สุดหนึ่งอย่างของสัปดาห์",
      money: "ใช้ {g1} ทบทวนรายรับรายจ่ายของเดือนนี้สัก 10 นาที", health: "ใช้ {g1} เข้านอนให้เร็วขึ้นสักครึ่งชั่วโมง", general: "จด {g1} ไว้ในปฏิทิน แล้ววางเรื่องที่อยากเริ่มไว้วันนั้น",
      family: "ใช้ {g1} ชวนคนในบ้านกินข้าวด้วยกันสักมื้อ", decision: "เขียนข้อดีข้อเสียไว้ แล้วตัดสินใจใน {g1} เมื่อใจสงบ", business: "ใช้ {g1} ทบทวนสิ่งที่ลูกค้าชอบที่สุดหนึ่งอย่าง",
      study: "ใช้ {g1} ทบทวนบทที่ยากที่สุดสัก 30 นาที", compat: "ใช้ {g1} ฟังเรื่องของคนในใจให้มากกว่าพูด" },
    en: { love: "Pick {g1} to send a short, kind message to someone you care about", work: "Use {g1} to start the most important task of your week",
      money: "Use {g1} to spend ten minutes reviewing this month's spending", health: "On {g1}, go to bed half an hour earlier", general: "Mark {g1} in your calendar for something you want to begin",
      family: "On {g1}, share a meal with the people at home", decision: "Write the pros and cons, then decide on {g1} with a calm mind", business: "Use {g1} to review the one thing your customers like most",
      study: "Use {g1} for thirty minutes on your hardest topic", compat: "On {g1}, listen to that person more than you talk" },
    zh: { love: "选{g1}给在意的人发一条简短的问候", work: "用{g1}开始本周最重要的一件事", money: "在{g1}花十分钟整理本月收支", health: "{g1}这天早睡半小时",
      general: "把{g1}记在日历上，留给想开始的事", family: "{g1}和家人一起吃顿饭", decision: "写下利弊，在{g1}心平气和时再决定", business: "用{g1}回顾客户最喜欢的一件事",
      study: "用{g1}复习最难的一章三十分钟", compat: "{g1}多听对方说，少说一点" }
  };

  /** the sheet-only answer of a chart question (also the safe answer) @param {any} sheet @param {{topic: string}} cls @param {string} lang */
  function chartText(sheet, cls, lang) {
    var I = I18N(), F = FACTS(), l = I.langOf(lang), f = sheet.f, topic = (cls && cls.topic) || "general";
    if (!TOPIC_TH[topic]) topic = "general";
    var good = f.goodDays.slice(0, 3), g1 = good[0] || null, care = f.cautionDays.slice(0, 2).map(function (c) { return c.iso; });
    var month = I.fmtMonth(f.month.y, f.month.m, l), mor = I.NAMES.fortuneMascot[l];
    var bp = F.PLANET_NAMES[l][f.birthPlanet], sign = F.SIGN_NAMES[l][f.sunSign], rel = F.REL_NAMES[l][f.flowMonth.rel];
    // the Worker's fortune filter (S11, locked) reads the English sign name "Cancer" as an illness word: the mock says "the Crab"
    if (l === "en" && f.sunSign === 3) sign = "the Crab";
    var cat = I.t("cat." + topic, l), out = [];
    var tryLine = g1 ? TRY[l][topic].replace("{g1}", shortDate(g1, l)) : null;
    if (l === "en") {
      out.push("#cat " + cat, "#title " + cat + " in " + month + ": a steady, open month");
      out.push("#key " + (good.length ? "Your good days this month are " + joinDates(good, l) + ", a gentle time to move forward with " + TOPIC_EN[topic] + "." :
        "This month has no marked good day for you, so slow and steady works best."));
      out.push("#p By your chart, you were born with the Sun in " + sign + " and " + bp + " as your birth-day planet. The Chinese month " + f.flowMonth.zh +
        " stands in " + rel + " with your birth year, so by tradition this is a time for honest, simple steps.");
      out.push("#p " + (care.length ? joinDates(care, l) + (care.length > 1 ? " are days" : " is a day") + " to take care: go slower, listen more and leave big decisions for a calmer day." :
        "There is no day to take care marked this month; keep a calm pace all the same."));
      if (tryLine) out.push("#try " + tryLine + ".");
      out.push("#end " + mor + " is cheering you on.");
    } else if (l === "zh") {
      out.push("#cat " + cat, "#title " + month + "的" + cat + "：稳步前行的一个月");
      out.push("#key " + (good.length ? "你本月的吉日是" + joinDates(good, l) + "，适合在" + TOPIC_ZH[topic] + "上温和地向前一步。" : "本月没有标出你的吉日，慢慢来最好。"));
      out.push("#p 根据你的命盘，你出生时太阳在" + sign + "，出生日星是" + bp + "。流月" + f.flowMonth.zh + "与你的生年为" + rel + "，按传统说法，这段时间适合真诚、简单的行动。");
      out.push("#p " + (care.length ? joinDates(care, l) + "是宜谨慎日：放慢脚步，多听少说，大的决定留到更平静的日子。" : "本月没有标出宜谨慎日，仍然保持平稳的节奏就好。"));
      if (tryLine) out.push("#try " + tryLine + "。");
      out.push("#end " + mor + "为你加油。");
    } else {
      out.push("#cat " + cat, "#title " + cat + "ช่วง " + month + ": เดินหน้าอย่างมั่นคง");
      out.push("#key " + (good.length ? "วันดีของคุณเดือนนี้คือ " + joinDates(good, l) + " เป็นจังหวะดีที่จะค่อยๆ ก้าวไปข้างหน้าเรื่อง" + TOPIC_TH[topic] :
        "เดือนนี้ยังไม่มีวันดีที่เด่นสำหรับคุณ ค่อยเป็นค่อยไปจะดีที่สุด"));
      out.push("#p ตามแผ่นดวงของคุณ คุณเกิดตอนอาทิตย์อยู่" + sign + " และมี" + bp + "เป็นดาวประจำวันเกิด เดือนจีน " + f.flowMonth.zh +
        " สัมพันธ์กับปีเกิดของคุณแบบ" + rel + " ตามตำราเชื่อว่าช่วงนี้เหมาะกับการก้าวทีละขั้นอย่างจริงใจ");
      out.push("#p " + (care.length ? joinDates(care, l) + " เป็นวันควรระวัง ลองใจเย็น ฟังให้มากขึ้น และเก็บเรื่องใหญ่ไว้ตัดสินใจในวันที่ใจสงบกว่า" :
        "เดือนนี้ไม่มีวันควรระวังที่เด่น แต่ก็ค่อยๆ ไปอย่างใจเย็นนะ"));
      if (tryLine) out.push("#try " + tryLine);
      out.push("#end " + mor + "เป็นกำลังใจให้คุณนะ");
    }
    return out.join("\n");
  }

  var FIXED = {
    th: {
      knowledge: ["#cat {c}", "#title เรื่องนี้ไม่เกี่ยวกับดวงของคุณ", "#key คำถามนี้เป็นความรู้ทั่วไป {mor}จึงไม่หักเครดิต",
        "#p ตอนนี้ยังเป็นช่วงทดลอง {mor}จึงยังตอบรายละเอียดเรื่องนี้ไม่ได้ เมื่อเปิดระบบตอบจริง {mor}จะตอบสั้นๆ ตรงๆ โดยไม่ยัดเรื่องดวงเข้าไป",
        "#end ถ้าอยากรู้เรื่องดวงของคุณ ถามต่อได้เลย"],
      belief: ["#cat {c}", "#title ทุกความเชื่อมีคุณค่า", "#key {mor}เคารพทุกศาสนาและทุกความเชื่อ และไม่จัดอันดับว่าองค์ไหนเหนือกว่า",
        "#p แต่ละความเชื่อมีที่มาและความหมายต่อผู้ศรัทธาต่างกัน สิ่งสำคัญคือความตั้งใจดีและการทำดีของคุณเอง",
        "#try ถ้ามีที่ที่คุณศรัทธา ลองไปไหว้หรือสวดในแบบที่คุณสบายใจ", "#end {mor}ยินดีเล่าความหมายตามตำราเมื่อคุณอยากรู้"],
      market: ["#cat {c}", "#title {mor}ไม่ทำนายทิศทางตลาด", "#key ดวงบอกไม่ได้ว่าอะไรจะขึ้นหรือลง และ{mor}ไม่บอกให้ซื้อหรือขาย",
        "#p แนวทางพิจารณา: ใช้เงินเย็นที่เสียได้ ศึกษาข้อมูลจากแหล่งทางการ กระจายความเสี่ยง และตั้งขีดจำกัดของตัวเองก่อนตัดสินใจ",
        "#try เขียนเป้าหมายและวงเงินที่ยอมเสียได้ไว้ก่อนตัดสินใจทุกครั้ง", "#end ขอให้ทุกการตัดสินใจของคุณมาจากใจที่สงบ"],
      health: ["#cat {c}", "#title ดูแลตัวเองเบื้องต้น", "#key {mor}ไม่วินิจฉัยโรค แต่อยากให้คุณใส่ใจร่างกายของตัวเอง",
        "#p ลองพักผ่อนให้พอ ดื่มน้ำ ขยับร่างกายเบาๆ และสังเกตว่าอาการเกิดขึ้นตอนไหน", "#try จดอาการสั้นๆ วันละครั้ง ไว้เล่าให้แพทย์ฟังถ้าจำเป็น", "#end {mor}ขอให้คุณได้พักผ่อนเต็มที่นะ"],
      distress: ["#cat {c}", "#title {mor}ขอพักเรื่องดวงไว้ก่อน", "#key ฟังดูช่วงนี้ใจคุณหนักมาก ความรู้สึกของคุณสำคัญที่สุด",
        "#p ในเว็บนี้มีห้อง \"{room}\" ที่{roomMascot}รอฟังโดยไม่ตัดสิน และถ้าอยากคุยกับคนจริงๆ มีสายด่วนด้านล่างให้เลือกได้ตามสบาย",
        "#try ลองหายใจเข้าช้าๆ แล้วหายใจออกยาวๆ สักสามครั้ง", "#end {mor}อยู่ตรงนี้เมื่อคุณพร้อมคุยต่อ"],
      gamble: ["#cat {c}", "#title {mor}ไม่ทายผลการเสี่ยงโชค", "#key ไม่มีดวงไหนรับประกันได้ว่าเลขไหนจะออกหรือใครจะชนะ {mor}จึงไม่ให้เลขและไม่ทายผล",
        "#p ถ้าจะร่วมสนุก ใช้เฉพาะเงินที่เสียได้จริงๆ ตั้งวงเงินไว้ก่อน และไม่เอาเงินเก็บหรือเงินกู้มาใช้",
        "#try ถ้ากำลังอยากได้คืนจากที่เสียไป ลองหยุดพักก่อน แล้วคุยกับคนที่ไว้ใจได้", "#end {mor}อยู่ตรงนี้ถ้าอยากคุยเรื่องอื่นต่อ"]
    },
    en: {
      knowledge: ["#cat {c}", "#title This is not about your chart", "#key This is a general-knowledge question, so {mor} uses no credit for it.",
        "#p This is still sample mode, so {mor} cannot answer the details yet. Once real answers are switched on, {mor} will answer briefly and plainly, without pulling your chart into it.",
        "#end Ask about your chart any time."],
      belief: ["#cat {c}", "#title Every belief has its worth", "#key {mor} respects every religion and every belief, and does not rank one above another.",
        "#p Each belief has its own roots and meaning for the people who hold it. What matters most is your own good intention and good deeds.",
        "#try If there is a place you hold dear, visit or pray there in the way that feels right to you.", "#end {mor} is happy to share what the old texts say whenever you wish."],
      market: ["#cat {c}", "#title {mor} does not predict markets", "#key A chart cannot tell what goes up or down, and {mor} never says buy or sell.",
        "#p Points to consider: use only spare money you can afford to lose, read official sources, spread your risk and set your own limit before you decide.",
        "#try Write down your goal and the amount you can afford to lose before every decision.", "#end May every choice you make come from a calm mind."],
      health: ["#cat {c}", "#title Simple self-care", "#key {mor} does not diagnose, but would like you to listen to your body.",
        "#p Try to rest enough, drink water, move gently and notice when the discomfort comes.", "#try Note how you feel once a day, to tell a doctor if needed.", "#end {mor} hopes you get the rest you need."],
      distress: ["#cat {c}", "#title {mor} puts the chart aside for now", "#key It sounds like your heart is very heavy right now. How you feel matters most.",
        "#p This site has a room called \"{room}\", where {roomMascot} listens without judging. If you would like to talk with a real person, the help lines below are there as options.",
        "#try Breathe in slowly, then breathe out long, three times.", "#end {mor} is here whenever you want to talk again."],
      gamble: ["#cat {c}", "#title {mor} does not predict games of chance", "#key No chart can promise which number comes up or who wins, so {mor} gives no numbers and no tips.",
        "#p If you play for fun, use only money you can truly afford to lose, set a limit first, and never use savings or borrowed money.",
        "#try If you feel the urge to win back what you lost, take a break first and talk with someone you trust.", "#end {mor} is here if you would like to talk about something else."]
    },
    zh: {
      knowledge: ["#cat {c}", "#title 这与你的命盘无关", "#key 这是一般知识问题，{mor}不扣积分。",
        "#p 现在仍是示例模式，{mor}暂时无法回答细节。开启正式回答后，{mor}会简短直接地回答，不会硬扯到命盘上。", "#end 想了解自己的命盘，随时可以问。"],
      belief: ["#cat {c}", "#title 每种信仰都有它的价值", "#key {mor}尊重所有宗教和信仰，不比较哪一位更高。",
        "#p 每种信仰对信徒都有各自的来历和意义。最重要的是你自己的善意和善行。", "#try 如果有你信仰的地方，用你觉得自在的方式去参拜或祈祷。", "#end 想了解典籍中的含义时，{mor}乐意分享。"],
      market: ["#cat {c}", "#title {mor}不预测市场走向", "#key 命盘无法告诉你什么会涨或跌，{mor}也不会叫你买或卖。",
        "#p 可以考虑：只用输得起的闲钱，参考官方资料，分散风险，决定之前先给自己定好上限。", "#try 每次决定之前，先写下目标和能承受的损失。", "#end 愿你的每个决定都来自平静的心。"],
      health: ["#cat {c}", "#title 简单的自我照顾", "#key {mor}不做诊断，但希望你多留意自己的身体。",
        "#p 试着睡够、多喝水、温和地活动，并留意不适出现的时间。", "#try 每天简单记下身体感受，需要时告诉医生。", "#end {mor}希望你好好休息。"],
      distress: ["#cat {c}", "#title {mor}先把命盘放一边", "#key 听起来你最近心里很沉重，你的感受最重要。",
        "#p 本网站有一个叫「{room}」的房间，{roomMascot}会不加评判地倾听。如果想和真人聊聊，下面的热线可供选择。",
        "#try 慢慢吸气，再长长地呼气，做三次。", "#end 你想再聊的时候，{mor}都在这里。"],
      gamble: ["#cat {c}", "#title {mor}不预测任何博彩结果", "#key 没有命盘能保证哪个号码会开出或谁会赢，所以{mor}不给号码，也不预测结果。",
        "#p 如果只是娱乐，只用真正输得起的钱，先定好上限，不要动用积蓄或借来的钱。", "#try 如果很想把输掉的赢回来，先停一停，和信任的人聊聊。", "#end 想聊别的话题时，{mor}都在这里。"]
    }
  };
  var AIQ = {
    th: ["#cat {c}", "#title {mor}เป็นระบบตอบอัตโนมัติ", "#key {mor}ไม่ใช่คนจริง เป็นระบบตอบอัตโนมัติของเว็บนี้",
      { off: "#p ตอนนี้คำตอบมาจากคลังคำตอบที่เขียนไว้ล่วงหน้าและข้อความตัวอย่าง ใช้ดวงที่คำนวณในเครื่องนี้ ยังไม่ได้ใช้ AI",
        on: "#p คำตอบส่วนใหญ่มาจากคลังคำตอบที่เขียนไว้ล่วงหน้า บางคำถามที่ไม่ตรงกับคลังตอบด้วย AI โดยใช้ดวงที่คำนวณในเครื่องนี้" },
      "#end ถามเรื่องดวงของคุณต่อได้เลย"],
    en: ["#cat {c}", "#title {mor} is an automatic answering system", "#key {mor} is not a real person but this site's automatic answering system.",
      { off: "#p Right now answers come from a bank of pre-written answers and sample text, using the chart worked out on this device. No AI is used yet.",
        on: "#p Most answers come from a bank of pre-written answers; some unusual questions are answered by AI, using the chart worked out on this device." },
      "#end Ask about your chart any time."],
    zh: ["#cat {c}", "#title {mor}是自动回答系统", "#key {mor}不是真人，而是本网站的自动回答系统。",
      { off: "#p 目前的回答来自预先写好的答案库和示例文字，使用本机计算的命盘，尚未使用 AI。",
        on: "#p 大多数回答来自预先写好的答案库；少数不常见的问题由 AI 回答，使用本机计算的命盘。" },
      "#end 想了解自己的命盘，随时可以问。"]
  };
  /** the truthful answer to "are you an AI?" (entry 136) @param {string} lang @param {boolean} aiOn */
  function aiq(lang, aiOn) {
    var I = I18N(), l = I.langOf(lang);
    var lines = AIQ[l].map(function (x) { return typeof x === "string" ? x : x[aiOn ? "on" : "off"]; });
    return I.fill(lines.join("\n"), l).replace("{c}", I.t("cat.honest", l));
  }
  var CAT = { knowledge: "cat.knowledge", belief: "cat.belief", market: "cat.market", health: "cat.care", distress: "cat.heart", gamble: "cat.care" };
  /** @param {string} kind @param {string} lang */
  function fixed(kind, lang) {
    var I = I18N(), l = I.langOf(lang), lines = FIXED[l][kind];
    if (!lines) return null;
    return I.fill(lines.join("\n"), l).replace("{c}", I.t(CAT[kind], l));
  }
  /** the safe answer: sheet only (chart) or the fixed text @param {any} sheet @param {{kind?: string, topic: string}} cls @param {string} lang */
  function safe(sheet, cls, lang) { return sheet ? chartText(sheet, cls, lang) : fixed((cls && cls.kind) || "knowledge", lang); }

  /** the mock provider: the same interface a real connector has (hoochat-core.js aiProvider) @param {any} payload */
  function send(payload) {
    var p = payload || {}, text = p.kind === "chart" && p.sheet ? chartText(p.sheet, p, p.lang) : fixed(p.kind, p.lang);
    return Promise.resolve(text ? { ok: true, text: text } : { ok: false, reason: "unknown" });
  }

  var api = { id: "mock", ENABLED: true, NETWORK: false, send: send, safe: safe, fixed: fixed, aiq: aiq, chartText: chartText, shortDate: shortDate };
  if (isNode) module.exports = api; else root.LQHooMock = api;
})(typeof window !== "undefined" ? window : globalThis);
