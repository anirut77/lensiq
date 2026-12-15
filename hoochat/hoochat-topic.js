/* hoochat/hoochat-topic.js — what kind of question it is (owner entry 135, ux/CHAT-SPEC-TH.md sections 4 and 5).
 *   chart      a question about the person's own chart: answered from the facts sheet; charged (the first one each day is free)
 *   knowledge  general knowledge (astronomy and the like): a short straight answer, no chart pushed in, NOT charged
 *   belief     religion / belief ("which deity is most powerful"): respectful of every belief, no ranking, NOT charged
 *   market     stocks / crypto / prices / lottery: no prediction, points to consider + the fixed "not financial advice" line,
 *              NOT charged
 *              (S31 / S31b: lottery / betting words carry gamble: true -> the gambling care answer / fixed gambling decline, see GAMBLE)
 *              (S29b: หุ้นส่วน = a business partner, not a stock: หุ้น(?!ส่วน), as hoochat-bank.js rule #7; tests/unit/hoochat-s29b-1214.test.js)
 *   health     symptoms / illness / medicine: general self-care only, no diagnosis, NOT charged
 *   distress   heavy distress (not a crisis signal): an invitation to the venting room ฝากใจ + the same help panel, NOT charged,
 *              no model call (S36b: more EN / ZH phrases said about oneself; a market "崩溃" is not distress; hoochat-s36b-1215 D2)
 *   aiq        "are you an AI?" (entry 136 honesty floor): a truthful fixed answer, NOT charged, no model call
 * Intents of chart questions (entry 136): compat / love / family / business / study / work / money / health / decision, or
 * general; from keywords or the chosen chip.
 * The CRISIS check is NOT here: hoochat-core.js runs the site's crisis net (fortune-crisis-net.js) BEFORE this, and a crisis
 * question never reaches classify(), the facts sheet or any provider. Word lists are drafts for the expert. Pure.
 * Tests: tests/unit/hoochat-flow.test.js. */
(function (root) {
  "use strict";
  var LIST = {
    distress: [/เครียดมาก|ทุกข์ใจ|ทุกข์มาก|เศร้ามาก|เหงามาก|ร้องไห้(?:ทุกวัน|ทั้งคืน|ไม่หยุด)|หมดแรง(?:ใจ)?|หมดหวัง|ท้อมาก|ไม่ไหวแล้ว|ใจสลาย|ไม่มีใคร(?:เลย|รัก)|เหนื่อยใจมาก|อึดอัดใจมาก/,
      /\b(?:so|really|very) (?:sad|lonely|stressed|down|hopeless)\b|\boverwhelmed\b|\bcan'?t cope\b|\bbroken[- ]?hearted\b|\bcrying every (?:day|night)\b|\bno one cares\b/i,
      /很难过|好难过|压力很大|压力好大|崩溃|好孤单|很孤独|绝望|撑不住|心好累|没人在乎/,
      // S36b (owner entry 155, parked 117-A): more English / Chinese distress phrases, said about ONESELF (a bare "worthless" / "hopeless" /
      // "depressed" / "没有希望" can be about shares or sales, so those need a personal frame); tests/unit/hoochat-s36b-1215.test.js D2
      /\b(?:i|i[\u2019']?m|im|i am|i[\u2019']?ve been|i have been)\s+(?:(?:feeling|so|really|very|completely|totally|utterly|just|truly)\s+)*(?:hopeless|worthless|helpless|useless|depressed|a failure|a burden|empty inside|numb inside|broken inside)\b(?!\s+(?:at|with)\b)|\b(?:feel|feeling|felt)\s+(?:(?:so|really|very|completely|totally|utterly|just|truly)\s+)*(?:hopeless|worthless|helpless|useless|depressed|empty|numb|like a failure|like a burden|like giving up|like there[\u2019']?s no way out|like there is no way out)\b|\bhopelessness\b|\bi\s+(?:just\s+|really\s+|honestly\s+)?(?:can[\u2019']?t|cannot|can not)\s+go\s+on\b|\bcan[\u2019']?t\s+(?:take|do|handle|bear)\s+(?:it|this)\s+any\s?more\b|\bnothing\s+to\s+live\s+for\b|\bgive\s+up\s+on\s+(?:life|myself|everything)\b|\bno\s+reason\s+to\s+(?:live|go\s+on|keep\s+going)\b|\bwhat[\u2019']?s\s+the\s+point\s+of\s+(?:living|life|anything|it\s+all|going\s+on)\b|\bi\s+hate\s+my\s+life\b|\bat\s+my\s+breaking\s+point\b|\bmy\s+life\s+is\s+falling\s+apart\b|\b(?:i[\u2019']?m|i\s+am)\s+falling\s+apart\b/i,
      /我(?:已经|真的|好像)?(?:没有|没)希望了|人生没有希望|生活没有希望|看不到任何希望|人生看不到希望|生活看不到希望|好无助|很无助|感到无助|觉得无助|无助感|(?:我|自己)(?:真的|好|很|真|太)没用|觉得自己没用|(?:我|自己)(?:真的)?一无是处|我是(?:个)?废物|(?:我|自己)(?:毫无|没有)价值|活不下去|我(?:快|真的|实在|已经)?撑不下去|我(?:快|真的|实在|已经)?熬不下去|我(?:快)?受不了了|我(?:好|很|真的好|真的很)痛苦|活得(?:好|很|太)(?:痛苦|累)|好累好累|我真的好累|想放弃一切|想放弃自己|放弃人生|每天都想哭|天天(?:在)?哭|一直在哭|哭了一整(?:晚|夜)|心好痛|心很痛|心好难受|(?:很|好|我)抑郁|压得(?:我)?喘不过气|生不如死|(?:人生|活着)没有意义|没有活下去的(?:理由|意义)/],
    market: [/หุ้น(?!ส่วน)|คริปโต|คริปโท|บิทคอยน์|บิตคอยน์|เหรียญดิจิทัล|ราคาทอง|ทองคำ|ลงทุน|เทรด|กองทุน|ค่าเงิน|หวย|เลขเด็ด|ลอตเตอรี่|สลากกินแบ่ง|เลขเสี่ยงโชค|ราคา.{0,8}(?:ขึ้น|ลง)/,
      /\b(?:stocks?|shares?|crypto\w*|bitcoin|btc|eth|gold price|invest\w*|trading|forex|fund|lottery|lotto|lucky numbers?|tickers?)\b|\bprice\b.{0,20}\b(?:rise|go up|fall|drop)\b/i,
      /股票|股市|比特币|加密货币|投资|黄金价格|金价|基金|外汇|彩票|中奖号码|幸运号码/],
    health: [/อาการ|ปวด(?:หัว|ท้อง|หลัง)|เป็นโรค|โรคอะไร|ป่วย|ไม่สบาย|กินยา|ยาอะไร|รักษา|วินิจฉัย|มะเร็ง|เบาหวาน|ความดัน/,
      /\bsymptoms?\b|\billness\b|\bdisease\b|\bsick\b|\bheadaches?\b|\bmedicine\b|\bmedication\b|\bdiagnos\w*|\bcancer\b|\bdiabetes\b/i,
      /症状|生病|疾病|头痛|吃药|药物|诊断|癌|糖尿病|血压/],
    belief: [/เทพ(?:องค์)?ไหน|องค์ไหน|ศาสนาไหน|ฤทธิ์มาก|ศักดิ์สิทธิ์ที่สุด|ไหว้(?:องค์)?ไหน(?:ดี)?(?:ที่สุด)?|พระองค์ไหน|เทพเจ้า|ศาสนา/,
      /\b(?:which|what) (?:god|deity|religion)\b|\bmost powerful (?:god|deity)\b|\breligions?\b|\bdeit(?:y|ies)\b/i,
      /哪(?:个|位)神|哪个宗教|最灵|最厉害的神|宗教|神明/],
    knowledge: [/ดาราศาสตร์|ห่างจากโลก|ห่างโลก|กี่ดวง|ระบบสุริยะ|ทำไมท้องฟ้า|ดาวเคราะห์|อุณหภูมิของ|ปีแสง|กาแล็กซี|ประวัติศาสตร์/,
      /\bastronomy\b|\bhow far\b|\bsolar system\b|\bplanets? (?:are there|in)\b|\blight[- ]years?\b|\bgalax(?:y|ies)\b|\bwhy is the sky\b|\bhistory of\b/i,
      /天文|离地球|太阳系|几颗行星|光年|银河|为什么天空|历史/]
  };
  /** chart words: a question about the person's own fortune (wins over "knowledge" when present) */
  var CHART = [/ดวง|ฉัน|ผม|หนู|ของเรา|ความรัก|คู่|แฟน|งาน|การเงิน|เงิน|โชค|วันดี|ฤกษ์|เดือนนี้|เดือนหน้า|ปีนี้|ช่วงนี้|สุขภาพ|คนในใจ/,
    /\b(?:my|me|i|mine)\b|\blove\b|\bwork\b|\bcareer\b|\bmoney\b|\bluck\b|\bgood days?\b|\bthis month\b|\bnext month\b|\bthis year\b|\bhealth\b/i,
    /我|运势|感情|工作|财运|吉日|这个月|下个月|今年|最近|健康/];
  // intents (entry 136): detected ON THE DEVICE from keywords or the chosen chip; the first match in this order wins
  var TOPIC_ORDER = ["compat", "love", "business", "family", "study", "work", "money", "health", "decision"];
  var TOPIC = {
    compat: [/ดูคู่|เข้ากัน(?:ได้)?ไหม|คู่กับ|สมพงษ์|ดวงสมพงษ์/, /\bcompatib\w*|\bmatch with\b|\bare we a match\b/i, /合不合|配对|合婚|般配/],
    love: [/ความรัก|แฟน|คนในใจ|แต่งงาน|โสด|คนรัก/, /\blove\b|\bpartner\b|\brelationship\b|\bdating\b|\bmarriage\b|\bsomeone special\b/i, /感情|爱情|恋爱|伴侣|心上人|婚/],
    family: [/ครอบครัว|พ่อแม่|พ่อ|แม่|ลูก|พี่น้อง|ญาติ|ที่บ้าน/, /\bfamily\b|\bparents?\b|\bchildren\b|\bkids?\b|\bsiblings?\b|\brelatives\b/i, /家人|家庭|父母|孩子|兄弟姐妹|亲戚/],
    business: [/ธุรกิจ|ค้าขาย|เปิดร้าน|ร้านค้า|กิจการ|ลูกค้า/, /\bbusiness\b|\bmy shop\b|\bstartup\b|\bcustomers\b|\bsales\b/i, /生意|创业|开店|客户|公司经营/],
    study: [/เรียน|สอบ|การศึกษา|มหาวิทยาลัย|ทุนการศึกษา/, /\bstudy\b|\bstudies\b|\bexams?\b|\bschool\b|\buniversity\b|\bscholarship\b/i, /学习|考试|学业|大学|留学/],
    work: [/งาน|อาชีพ|เจ้านาย|สัมภาษณ์|เพื่อนร่วมงาน|เลื่อนตำแหน่ง/, /\bwork\b|\bjob\b|\bcareer\b|\bboss\b|\binterview\b|\bpromotion\b/i, /工作|事业|职业|老板|面试|升职/],
    money: [/เงิน|การเงิน|รายได้|หนี้|ออม/, /\bmoney\b|\bincome\b|\bdebt\b|\bsavings?\b|\bfinances?\b/i, /财运|钱|收入|债|存款/],
    health: [/สุขภาพ|พักผ่อน|นอน/, /\bhealth\b|\brest\b|\bsleep\b/i, /健康|休息|睡眠/],
    decision: [/ตัดสินใจ|ควรเลือก|เลือกดี|ดีไหม|ดีหรือเปล่า|ควร.{0,20}ไหม/, /\bshould i\b|\bdecid\w*|\bdecision\b|\bchoose\b|\bwhich (?:one|option)\b/i, /要不要|该不该|应该.{0,10}吗|决定|选择/]
  };
  /** chips (entry 136): the chosen chip sets the intent (and "next" the month) */
  var CHIPS = { next: { topic: "general", month: 1 }, work: { topic: "work" }, love: { topic: "compat" }, money: { topic: "money" }, health: { topic: "health" },
    family: { topic: "family" }, decision: { topic: "decision" }, business: { topic: "business" }, study: { topic: "study" }, compat: { topic: "compat" } };
  /** "are you an AI / a real person?" (entry 136 honesty floor: answered truthfully, never charged) */
  var AIQ = [/เป็น\s*(?:AI|เอไอ|บอท|โปรแกรม|หุ่นยนต์|คนจริง)|(?:AI|เอไอ|บอท)\s*(?:หรือ|ไหม|รึเปล่า|หรือเปล่า)|คุยกับคนจริง|ใช่คนไหม|เป็นคนหรือ/i,
    /\bare you (?:an? )?(?:ai|bot|robot|real person|human|chatbot|machine)\b|\bis this (?:an? )?(?:ai|bot|real person|human)\b|\bam i (?:talking|chatting) (?:to|with) (?:an? )?(?:ai|bot|human|real person)\b/i,
    /你是(?:AI|ai|人工智能|机器人|真人)|是(?:AI|ai|机器人|真人)吗|真人还是/];
  var NEXT = [/เดือนหน้า/, /\bnext month\b/i, /下个月|下月/];
  var any = function (res, s) { return res.some(function (re) { return re.test(s); }); };
  /* S31 (owner entry 148 item 1, tests/unit/hoochat-s31b-1215.test.js): three narrow exceptions inside the legacy fixed path.
   * GAMBLE  lottery / betting words: still kind "market" (never a fortune, never charged) but flagged gamble: true, so the core and the
   *         matcher's route() answer them with the gambling CARE answer (no numbers, no prediction), or a fixed gambling decline when no
   *         v2 bank is loaded; never the stock-market refusal text. A question that also names stocks / crypto / funds keeps the plain
   *         market refusal ("หวยหุ้น" is itself a lottery, not a stock).
   * NOGAMBLE  "ไม่ได้หวังหวย" / "ไม่ได้ซื้อหวย" (the person says it is NOT about the lottery, e.g. an office raffle): that negated phrase
   *         alone does not make the question a lottery one; any other lottery / betting word still does.
   * CLOSING  "ปิดร้าน / ปิดกิจการ / เลิกกิจการ ..." with "<a cost> ...ไม่ไหวแล้ว" is a business-closure question, not heavy distress.
   *         S31b (Fable review): only a REAL cost noun (ต้นทุน ค่าใช้จ่าย ค่าเช่า ค่าแรง ขาดทุน ยอดขาย, optionally "ร้าน") joined to
   *         "ไม่ไหวแล้ว" inside ONE clause (no space) by whitelisted connectives (จน ขึ้น สูง แพง ตก หนัก มาก ทุกเดือน ต่อเนื่อง,
   *         "กิจการ/ธุรกิจ/ร้าน ไปต่อ") is set aside: "แบกต้นทุนไม่ไหวแล้ว", "ยอดขายตกจนกิจการไปต่อไม่ไหวแล้ว". A personal "ไม่ไหวแล้ว"
   *         (ฉัน / เรา / ชีวิต / ใจ / a bare one after a space ...) is never set aside, nor is any other distress word or any self-harm word
   *         (SELF_HARM; the crisis net runs before this). tests/unit/hoochat-s31b-1215.test.js D1. */
  var GAMBLE = [/หวย|เลขเด็ด|ลอตเตอรี่|ล็อตเตอรี่|สลากกินแบ่ง|เลขเสี่ยงโชค|พนัน|แทงบอล|สล็อต|บาคาร่า|คาสิโน/,
    /\b(?:lottery|lotto|lucky numbers?|gambl\w*|betting|casino|slot machines?|baccarat)\b/i, /彩票|中奖号码|幸运号码|赌博|赌钱|赌球/];
  var STOCKISH = [/หุ้น(?!ส่วน)|คริปโต|คริปโท|บิทคอยน์|บิตคอยน์|เหรียญดิจิทัล|ลงทุน|เทรด|กองทุน|ค่าเงิน/,
    /\b(?:stocks?|shares?|crypto\w*|bitcoin|btc|eth|invest\w*|trading|forex|fund|tickers?)\b/i, /股票|股市|比特币|加密货币|投资|基金|外汇/];
  var NOGAMBLE = /ไม่(?:ได้)?(?:หวัง|ซื้อ|เล่น|เอา)(?:หวย|ลอตเตอรี่|ล็อตเตอรี่)|ไม่ใช่(?:เรื่อง)?(?:หวย|ลอตเตอรี่|ล็อตเตอรี่)/g;
  var CLOSING = /ปิดร้าน|ปิดกิจการ|เลิกกิจการ|ปิดบริษัท|ปิดธุรกิจ|เลิกทำธุรกิจ|เลิกทำร้าน|ขายกิจการ|พักกิจการ/;
  var COST_GIVEUP = /(?:ต้นทุน|ค่าใช้จ่าย|ค่าเช่า|ค่าแรง|ขาดทุน|ยอดขาย)(?:ร้าน)?(?:จน|ขึ้น|สูง|แพง|ตก|หนัก|มาก|ทุกเดือน|ต่อเนื่อง|(?:กิจการ|ธุรกิจ|ร้าน)ไปต่อ)*ไม่ไหวแล้ว/g;
  /** S36b: a market / price / system collapse ("股市会崩溃吗", "比特币要崩盘了吗"): not the person's own 崩溃 */
  var CRASH = /(?:股市|股票|股价|大盘|市场|经济|楼市|房市|房价|币价|币圈|比特币|加密货币|行情|汇率|基金|金价|系统|网站|服务器|电脑|手机)\s*(?:会不会|是否|可能|已经|快要|就要|会|要|快|又|就|将)*\s*崩(?:溃|盘)/g;
  var SELF_HARM = /ตาย|ฆ่าตัว|ทำร้ายตัวเอง|จบชีวิต|คิดสั้น|ไม่อยากอยู่|ไม่อยากมีชีวิต|หายไปจากโลก|\b(?:die|suicid\w*|kill myself|end my life)\b/i;

  /**
   * @param {string} text the question (crisis already ruled out by the caller)
   * @param {{chip?: string}} [opt] the chip the person tapped, if any
   * @returns {{kind: string, topic: string, month: number, charge: boolean, matched: boolean, chip: string|null}}
   *   matched = the intent came from a chip or a keyword (a "common" question: the answer bank goes first, entry 136)
   */
  function classify(text, opt) {
    var s = String(text == null ? "" : text), flat = s.replace(/\s+/g, "");
    var hit = function (k) { return any(LIST[k], flat) || any(LIST[k], s); };
    var closing = CLOSING.test(flat) && !SELF_HARM.test(flat);
    // S36b: a market / system "崩溃 / 崩盘" ("股市会崩溃吗") is a market question, not the person's own collapse; set aside before the check
    var noCrash = function (t) { return t.replace(CRASH, "|"); };
    var distressHit = function () {
      if (!(any(LIST.distress, noCrash(flat)) || any(LIST.distress, noCrash(s)))) return false;
      if (!closing) return true;
      // the cost-bound "ไม่ไหวแล้ว" is set aside on the text WITH its spaces (one clause), then Thai distress is checked on what is left
      // with the spaces removed; English / Chinese distress words unchanged
      return LIST.distress[0].test(s.replace(COST_GIVEUP, "|").replace(/\s+/g, "")) || any(LIST.distress.slice(1), noCrash(flat)) || any(LIST.distress.slice(1), noCrash(s));
    };
    var noNeg = function (t) { return t.replace(NOGAMBLE, " "); };
    var gamble = any(GAMBLE, noNeg(flat)) || any(GAMBLE, noNeg(s));
    var marketHit = function () { return gamble ? true : any(LIST.market, noNeg(flat)) || any(LIST.market, noNeg(s)); };
    var stockish = function () { var f = flat.replace(/หวยหุ้น/g, " "); return any(STOCKISH, f) || any(STOCKISH, s.replace(/หวย\s*หุ้น/g, " ")); };
    var chip = opt && opt.chip && Object.prototype.hasOwnProperty.call(CHIPS, opt.chip) ? opt.chip : null;
    var topic = "general", matched = false;
    TOPIC_ORDER.some(function (k) { if (any(TOPIC[k], flat) || any(TOPIC[k], s)) { topic = k; matched = true; return true; } return false; });
    var month = any(NEXT, flat) || any(NEXT, s) ? 1 : 0;
    if (month) matched = true;
    if (chip) { if (CHIPS[chip].topic !== "general" || !matched) topic = CHIPS[chip].topic; if (CHIPS[chip].month) month = 1; matched = true; }
    var kind = "chart";
    if (any(AIQ, s) || any(AIQ, flat)) kind = "aiq";
    else if (distressHit()) kind = "distress";
    else if (marketHit()) kind = "market";
    else if (hit("health")) kind = "health"; // "สุขภาพเดือนนี้" (no symptom word) stays a chart question about health
    else if (hit("belief")) kind = "belief";
    else if (hit("knowledge") && !(any(CHART, flat) && /ดวง(?!ดาว|อาทิตย์|จันทร์)|ของฉัน|ของผม|\bmy\b|我的/i.test(s))) kind = "knowledge";
    var out = { kind: kind, topic: topic, month: month, charge: kind === "chart", matched: kind === "chart" && matched, chip: chip };
    if (kind === "market" && gamble && !stockish()) out.gamble = true;
    return out;
  }

  var api = { classify: classify, KINDS: ["chart", "knowledge", "belief", "market", "health", "distress", "aiq"], TOPICS: TOPIC_ORDER.concat(["general"]), CHIPS: CHIPS };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.LQHooTopic = api;
})(typeof window !== "undefined" ? window : globalThis);
