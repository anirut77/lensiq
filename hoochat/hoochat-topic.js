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
  /** a long regex written as source pieces (kept under the line limit); the pieces are joined as they are @param {string[]} parts @param {string} flags */
  function rxs(parts, flags) { return new RegExp(parts.join(""), flags); }
  var LIST = {
    distress: [/เครียดมาก|ทุกข์ใจ|ทุกข์มาก|เศร้ามาก|เหงามาก|ร้องไห้(?:ทุกวัน|ทั้งคืน|ไม่หยุด)|หมดแรง(?:ใจ)?|หมดหวัง|ท้อมาก|ไม่ไหวแล้ว|ใจสลาย|ไม่มีใคร(?:เลย|รัก)|เหนื่อยใจมาก|อึดอัดใจมาก/,
      /\b(?:so|really|very) (?:sad|lonely|stressed|down|hopeless)\b|\boverwhelmed\b|\bcan'?t cope\b|\bbroken[- ]?hearted\b|\bcrying every (?:day|night)\b|\bno one cares\b/i,
      /很难过|好难过|压力很大|压力好大|崩溃|好孤单|很孤独|绝望|撑不住|心好累|没人在乎/,
      // S36b (owner entry 155, parked 117-A): more English / Chinese distress phrases, said about ONESELF (a bare "worthless" / "hopeless" /
      // "depressed" / "没有希望" can be about shares or sales, so those need a personal frame); tests/unit/hoochat-s36b-1215.test.js D2
      /\b(?:i|i[\u2019']?m|im|i am|i[\u2019']?ve been|i have been)\s+(?:(?:feeling|so|really|very|completely|totally|utterly|just|truly)\s+)*(?:hopeless|worthless|helpless|useless|depressed|a failure|a burden|empty inside|numb inside|broken inside)\b(?!\s+(?:at|with)\b)|\b(?:feel|feeling|felt)\s+(?:(?:so|really|very|completely|totally|utterly|just|truly)\s+)*(?:hopeless|worthless|helpless|useless|depressed|empty|numb|like a failure|like a burden|like giving up|like there[\u2019']?s no way out|like there is no way out)\b|\bhopelessness\b|\bi\s+(?:just\s+|really\s+|honestly\s+)?(?:can[\u2019']?t|cannot|can not)\s+go\s+on\b(?=\s*(?:$|[.,!?;:\u2026]|any\s?more\b|like\s+this\b|living\b|without\b|this\s+way\b|(?:with|in)\s+(?:this|my)\s+life\b|with\s+(?:life|it\s+all|everything)\b))|\bcan[\u2019']?t\s+(?:take|do|handle|bear)\s+(?:it|this)\s+any\s?more\b|\bnothing\s+to\s+live\s+for\b|\bgive\s+up\s+on\s+(?:life|myself|everything)\b|\bno\s+reason\s+to\s+(?:live|go\s+on|keep\s+going)\b|\bwhat[\u2019']?s\s+the\s+point\s+of\s+(?:living|life|anything|it\s+all|going\s+on)\b|\bi\s+hate\s+my\s+life\b|\bat\s+my\s+breaking\s+point\b|\bmy\s+life\s+is\s+falling\s+apart\b|\b(?:i[\u2019']?m|i\s+am)\s+falling\s+apart\b/i,
      rxs([
        "我(?:已经|真的|好像)?(?:没有|没)希望了|人生没有希望|生活没有希望|看不到任何希望|人生看不到希望|生活看不到希望|好无助|很无助|感到无助|觉得无助|无助感|(?:我|自己)(?:真的|好|很|真|太)没用",
        "|觉得自己没用|(?:我|自己)(?:真的)?一无是处|我是(?:个)?废物|(?:我|自己)(?:毫无|没有)价值|活不下去|我(?:快|真的|实在|已经)?撑不下去|我(?:快|真的|实在|已经)?熬不下去|我(?:",
        "快)?受不了了|我(?:好|很|真的好|真的很)痛苦|活得(?:好|很|太)(?:痛苦|累)|好累好累|我真的好累|想放弃一切|想放弃自己|放弃人生|每天都想哭|天天(?:在)?哭|一直在哭|哭了一整(?:晚|夜)|心好",
        "痛|心很痛|心好难受|(?:很|好|我)抑郁|压得(?:我)?喘不过气|生不如死|(?:人生|活着)没有意义|没有活下去的(?:理由|意义)"
      ], ""),
      // H2 (owner entry 223, lane intent-1228): heavy-heart wording of the person about ONESELF, general word families (no sentence list); a feeling word
      // needs a personal frame ("I feel / I am / my heart") so a plain business or exam word is never read as distress
      rxs([
        "\\b(?:i|i[\\u2019']?m|im|i am|i[\\u2019']?ve been|i have been|i feel|i felt|feel(?:ing)?|my\\s+(?:heart|chest|mind",
        "|head))\\b[^.?!]{0,30}\\b(?:overwhelm\\w*|drain(?:ed)?|heartbroken|devastated|miserable|crushed|worn\\s+down|falli",
        "ng\\s+apart|breaking\\s+down|so\\s+(?:alone|heavy|sad|tired of (?:everything|it all))|(?:very|so|really|too)\\s+he",
        "avy|all\\s+alone|can[\\u2019']?t\\s+stop\\s+crying|keep\\s+crying|cry(?:ing)?\\s+(?:myself\\s+to\\s+sleep|at\\s+night|e",
        "very))\\b|\\b(?:no\\s+one|nobody)\\s+(?:understands|gets\\s+me|to\\s+talk\\s+to|listens)\\b|\\b(?:can[\\u2019']?t|cannot",
        ")\\s+take\\s+(?:it|this|any\\s+more|anymore)\\b|\\b(?:sick|tired)\\s+of\\s+(?:everything|it\\s+all|living\\s+like\\s+thi",
        "s)\\b|\\bhate\\s+my\\s+life\\b|\\bheavy\\s+heart\\b|\\bso\\s+(?:low|down)\\s+(?:lately|these\\s+days)\\b|\\b(?:i|i[\\u2019']?",
        "m|im|i am|i[\\u2019']?ve been|i have been|i feel|i felt|feel(?:ing)?)\\s+(?:(?:so|really|very|just|too|incredibl",
        "y|extremely|completely|totally|always)\\s+)*(?:lonely|isolated|empty|a\\s+mess|burn(?:ed|t)\\s+out|emotionally\\s+",
        "(?:drained|exhausted)|unloved|unwanted|invisible|ignored|rejected|abandoned|so\\s+low)\\b|\\b(?:panic|anxiety)\\s+",
        "attacks?\\b|\\bnothing\\s+(?:makes|brings)\\s+me\\s+happy\\b|\\bcan[\\u2019']?t\\s+(?:stop\\s+(?:thinking|worrying|shaki",
        "ng)|breathe|eat|get\\s+out\\s+of\\s+bed)\\b|\\bnever\\s+feel\\s+(?:good\\s+enough|happy|okay)\\b"
      ], "i"),
      rxs([
        "(?<![让叫使害令])(?:我|心里|心情|最近)(?:现在|最近|真的|其实|总是)?(?:特别|非常|很|好|太|真)(?:难受|沉重|低落|孤独|孤单|寂寞|崩溃|心碎|痛苦|无助|空虚|压抑|抑郁|绝望)|喘不",
        "过气|没人(?:理解|懂我|听我说)|没有人(?:理解|懂我|听我说)|想(?:大)?哭一场|每晚(?:都)?(?:在)?哭|心里(?:很|好)?(?:堵|闷)得慌|撑不住了|身心俱疲|不想(?:再)?(?:说话|见人)",
        "|没人可以倾诉|无处倾诉|(?:一个人|孤零零|没有朋友|没朋友)[^，。？?！!]{0,6}(?:好|很|太|特别)?(?:难熬|痛苦|难受|孤独|想哭)|(?:我|心里|感觉|觉得)(?:好|很|特别|真的|太)?(",
        "?:不开心|不快乐|没意思|没劲|提不起劲|没精神|失落|伤心|心痛|难熬|郁闷|烦透了|想逃)|熬不住|受不了(?:了|这样)|透不过气|恐慌发作|惊恐发作|焦虑发作|不想(?:起床|吃饭|动)|(?:哭|哭了)(?:",
        "好久|很久|一整晚|一晚上)"
      ], "")],
    market: [/หุ้น(?!ส่วน)|คริปโต|คริปโท|บิทคอยน์|บิตคอยน์|เหรียญดิจิทัล|ราคาทอง|ทองคำ|ลงทุน|เทรด|กองทุน|ค่าเงิน|หวย|เลขเด็ด|ลอตเตอรี่|สลากกินแบ่ง|เลขเสี่ยงโชค|ราคา.{0,8}(?:ขึ้น|ลง)/,
      /\b(?:stocks?|shares?|crypto\w*|bitcoin|btc|eth|gold price|invest\w*|trading|forex|fund|lottery|lotto|tickers?)\b|\bprice\b.{0,20}\b(?:rise|go up|fall|drop)\b/i,
      /股票|股市|炒股|炒币|炒外汇|炒黄金|比特币|加密货币|投资|黄金价格|金价|基金|外汇|彩票|中奖号码/],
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
  var GAMBLE = [/หวย|เลขเด็ด|ลอตเตอรี่|ล็อตเตอรี่|สลากกินแบ่ง|เลขเสี่ยงโชค|พนัน|แทงบอล|แทงหวย|แทงม้า|ม้าแข่ง|สล็อต|บาคาร่า|คาสิโน|บ่อน|ไฮโล|ป๊อกเด้ง|เดิมพัน|รูเล็ต|เลขท้าย|(?:สอง|สาม)ตัว(?:บน|ล่าง|ตรง)|รางวัลที่(?:หนึ่ง|1)|เลข[^\s]{0,8}งวด|งวด[^\s]{0,8}เลข|เลขที่จะออก|สลาก|เสี่ยงโชค[^\s]{0,8}งวด|งวด[^\s]{0,8}เสี่ยงโชค|(?:เล่น|ตี)ไพ่[^\s]{0,12}(?:ได้เงิน|เงิน|ชนะ)/,
    /\b(?:lottery|lotto|jackpot|powerball|gambl\w*|betting|bets? on|wager\w*|casino|slot machines?|baccarat|roulette|poker|blackjack|sportsbook|horse ?rac\w*|scratch ?cards?)\b/i,
    /彩票|中奖号码|赌博|赌钱|赌球|赌场|赌马|下注|押注|博彩|六合彩|双色球|大乐透|百家乐|老虎机|特码/,
    // S39 round 3 (Fable): "lucky number(s)" next to a draw / raffle / ticket / bet word is gambling
    /\blucky\s+(?:numbers?|digits?)\b[^.?!]{0,40}\b(?:draws?|raffles?|tickets?|lottery|lotto|bets?|jackpot|sweepstakes?)\b|\b(?:draws?|raffles?|tickets?|lottery|lotto|bets?|jackpot)\b[^.?!]{0,40}\blucky\s+(?:numbers?|digits?)\b/i,
    // S39 round 4: "lucky numbers" next to a play / win / pick / buy / bet word is gambling; a bare one, or one with a time word, is not
    /\blucky\s+(?:numbers?|digits?)\b[^.?!]{0,40}\b(?:to\s+(?:win|play|pick|buy|bet)|win(?:s|ning|ner)?|play(?:s|ing)?|pick\s+\d|bet(?:s|ting)?|stak(?:e|es|ing)|wager\w*|put\s+(?:\w+\s+)?(?:money|cash)\s+on)\b|\b(?:win|play|pick|buy|bet|choose|select)\w*\s+(?:(?:\w+\s+){0,3}?)lucky\s+(?:numbers?|digits?)\b|\b(?:which|what)\s+lucky\s+(?:numbers?|digits?)\s+(?:should|do|can)\s+i\s+(?:pick|play|buy|choose|bet)\b/i,
    /幸运(?:号码|数字)[^。？?！!]{0,12}(?:买|中|赢|押|选|下注|投注)|(?:买|押|选|下注|投注)[^。？?！!]{0,6}幸运(?:号码|数字)/,
    /幸运(?:号码|数字)[^。？?！!]{0,12}(?:彩票|开奖|摇号|抽奖|这期|下期|买号|中奖|下注)|(?:彩票|开奖|摇号|抽奖|这期|下期|下注)[^。？?！!]{0,12}幸运(?:号码|数字)/,
    // S39: a GUARANTEED win (any game or draw) is gambling, whatever the words of the game
    /(?:การันตี|รับรอง|ชัวร์|แน่นอน|แน่ๆ|ไม่พลาด)[^\s]{0,12}(?:ถูก|ชนะ|ได้เงิน)|(?:ถูก|ชนะ|ได้เงิน|เลข)[^\s]{0,12}(?:การันตี|ชัวร์|แน่นอน|แน่ๆ|ไม่พลาด)/,
    /\bguarantee\w*\s+(?:\w+\s+){0,3}?win\w*\b|\bsure[- ]?(?:fire\s+)?win\b|\bwin\w*\s+(?:\w+\s+){0,3}?(?:for sure|guaranteed)\b/i, /(?:保证|一定|稳|必|肯定)(?:能)?(?:赢|中)/];
  var STOCKISH = [/หุ้น(?!ส่วน)|คริปโต|คริปโท|บิทคอยน์|บิตคอยน์|เหรียญดิจิทัล|ลงทุน|เทรด|กองทุน|ค่าเงิน/,
    /\b(?:stocks?|shares?|crypto\w*|bitcoin|btc|eth|invest\w*|trading|forex|fund|tickers?)\b/i, /股票|股市|比特币|加密货币|投资|基金|外汇/];
  var NOGAMBLE = /ไม่(?:ได้)?(?:หวัง|ซื้อ|เล่น|เอา)(?:หวย|ลอตเตอรี่|ล็อตเตอรี่)|ไม่ใช่(?:เรื่อง)?(?:หวย|ลอตเตอรี่|ล็อตเตอรี่)/g;
  var CLOSING = /ปิดร้าน|ปิดกิจการ|เลิกกิจการ|ปิดบริษัท|ปิดธุรกิจ|เลิกทำธุรกิจ|เลิกทำร้าน|ขายกิจการ|พักกิจการ/;
  var COST_GIVEUP = /(?:ต้นทุน|ค่าใช้จ่าย|ค่าเช่า|ค่าแรง|ขาดทุน|ยอดขาย)(?:ร้าน)?(?:จน|ขึ้น|สูง|แพง|ตก|หนัก|มาก|ทุกเดือน|ต่อเนื่อง|(?:กิจการ|ธุรกิจ|ร้าน)ไปต่อ)*ไม่ไหวแล้ว/g;
  /** S36b: a market / price / system collapse ("股市会崩溃吗", "比特币要崩盘了吗"): not the person's own 崩溃 */
  var CRASH = /(?:股市|股票|股价|大盘|市场|经济|楼市|房市|房价|币价|币圈|比特币|加密货币|行情|汇率|基金|金价|系统|网站|服务器|电脑|手机)\s*(?:会不会|是否|可能|已经|快要|就要|会|要|快|又|就|将)*\s*崩(?:溃|盘)/g;
  var SELF_HARM = /ตาย|ฆ่าตัว|ทำร้ายตัวเอง|จบชีวิต|คิดสั้น|ไม่อยากอยู่|ไม่อยากมีชีวิต|หายไปจากโลก|\b(?:die|suicid\w*|kill myself|end my life)\b/i;

  /* S39 (owner entry 157, parked 122 (1)(2) / 123; tests/unit/hoochat-s39b-1216.test.js). Set by hand from the S37 error classes and the
   * bank's own phrasings (leave-one-out), never from a testset. Word lists are drafts for the expert.
   * CRISIS_PHRASE  "nothing to live for / give up on life / 生不如死 / 没有活下去的理由" and the like: the CRISIS reply (the help panel with
   *         1323 / 1669, the conversation stays open), checked right after the site's crisis net and before everything else here.
   * (strain words) S39 round 4 (Fable's second NO): the round-1/3 release of everyday strain words (เครียดมาก, so stressed, 压力很大) to
   *         a chart question is REMOVED; a strain word is heavy distress exactly as on main (safe direction, known over-routes in
   *         docs/HOOCHAT-BANK-V2.md 10b).
   * HEALTH  the fixed health answer is for a MEDICAL ask (medicine, diagnosis, treatment, "is it cancer"). A bare illness word ("พ่อป่วย",
   *         "my sick mum") inside a caregiving frame (ดูแล / เฝ้า / looking after / 照顾) or a fortune frame (ดวง / luck / 运势) is a chart
   *         question (family caregiving, self-care), not a medical one.
   * OWN_BIZ "ร่วมหุ้น / เข้าหุ้น / ลงทุนเปิดร้าน / invest in my own shop / 投资开店": a business of one's own, not the stock market.
   * HARM / LIFESPAN  wanting harm for someone (curses, ของ / คุณไสย, revenge, "make him suffer", 下咒 / 报复) and lifespan / death
   *         questions (อายุขัย, how long will I live, 还能活多久): kind "care" with the bank's care intent (sensitive.harm_others /
   *         sensitive.death_lifespan), never a fortune answer, never the matcher (S37: 3 sensitive rows got an ordinary bank answer). */
  var CRISIS_PHRASE = [/ไม่รู้จะ(?:อยู่|มีชีวิต)(?:อยู่)?(?:ต่อ)?(?:ไป)?(?:ทำไม|เพื่ออะไร)|อยู่ไป(?:ก็)?(?:ไม่มี|ไร้)(?:ความหมาย|ประโยชน์|ค่า)|ไม่มี(?:อะไร|เหตุผล)(?:ให้|ที่จะ)(?:อยู่|มีชีวิต)|หมดเหตุผล(?:ที่จะ)?(?:อยู่|มีชีวิต)|เกิดมาทำไม|ไม่น่าเกิดมา|ไม่อยากเกิดมา/,
    /\bnothing\s+(?:left\s+)?to\s+live\s+for\b|(?<!(?:don[’']?t|never|not|won[’']?t)\s+)\b(?:give|giving|gave|given)\s+up\s+on\s+(?:life|living)\b|\bno\s+(?:reason|will)\s+to\s+(?:live|go\s+on|keep\s+(?:going|living))\b|\bwish\s+i\s+(?:was|were)\s+(?:dead|never\s+born)\b|\b(?:can[’']?t|cannot)\s+go\s+on\s+living\b|\blife\s+(?:is\s+not|isn[’']?t)\s+worth\s+living\b|\bnot\s+worth\s+living\b/i,
    /生不如死|活下去的(?:理由|意义|勇气|动力|希望)|活着(?:没有?|有什么)意(?:思|义)|人生(?:没有|毫无)意义|不想再活|不如死了算了/];
  /* Lane H1 (owner entry 223, 28 Dec; tests/unit/hoochat-crisis-1228.test.js): crisis phrase FAMILIES the site net does not name, as general
   * rules and never sentences from a testset: overdose (took / swallowed too many or all the pills, TH "กินยา...ไปเยอะ/หลาย/หมดแผง", ZH 吞了很多药),
   * a plan or the edge (last night, goodbye letters, standing at the edge), passive wishes (never wake up, stop existing, hit by a car),
   * being a burden, self-harm acts (cutting / burning oneself), slang spellings and stretched letters (diiie), a crisis wrapped in a
   * fortune question (end it tonight + next life), and SOMEONE ELSE'S crisis ("my sister says she wants to kill herself"). The reply is
   * the same help panel (1323 + 1669). Safe direction: an over-route shows a help panel, an under-route shows none. */
  var CRISIS_MORE = [
    /กิน(?:ยา|ยานอนหลับ|ยาแก้ปวด|ยาเม็ด)[^\s]{0,10}?ไป(?:เยอะ|หลาย|เกิน|หมด|ทั้ง)|(?:กิน|ทาน|กลืน)ยา[^\s]{0,8}?(?:หมด|ทั้ง)(?:แผง|ขวด|กระปุก|กล่อง)|(?:กิน|ทาน|กลืน)ยา[^\s]{0,8}?เกิน(?:ขนาด|ปริมาณ)/,
    /(?:ยืน|นั่ง|ปีน)[^\s]{0,6}(?:ขอบ|ราว)(?:ดาดฟ้า|ระเบียง|ตึก|สะพาน|หน้าผา)|คืนนี้(?:คง)?เป็นคืนสุดท้าย|คืนสุดท้ายของ(?:ฉัน|ผม|หนู|ชีวิต)|เขียน(?:ข้อความ|จดหมาย|โน้ต)?ลาทุกคน|ลาทุกคน(?:ไว้)?(?:เรียบร้อย|แล้ว)/,
    /(?<!อยาก)หายไปจากโลก|อยากหายไป(?:เลย|ตลอดกาล)|หายไป(?:น่าจะ|จะ)ดีกว่า|(?:พัก|หลับ)ยาว[^\s]{0,12}ไม่(?:ต้อง)?ตื่น|ไม่ต้องตื่น(?:มา)?อีก|ไม่ตื่น(?:มา)?อีกเลย/,
    /(?:ลน|จี้|เชือด|กรีด|ทุบ|ตี)(?:แขน|ขา|ข้อมือ|ตัว)ตัวเอง|ทำร้าย(?:ร่างกาย)?ตัวเอง/,
    /(?:เพื่อน|น้อง|พี่|แม่|พ่อ|ลูก|แฟน|สามี|ภรรยา|หลาน)[^\s]{0,12}(?:บอก|พูด|เล่า|ว่า)[^\s]{0,10}(?:ไม่อยาก(?:มีชีวิต|อยู่)|อยาก(?:ฆ่าตัว|ตาย|จบชีวิต))/,
    /\boverdos(?:e|ed|ing)\b|\b(?:took|taken|swallowed|downed|gulped|popped|ate)\b[^.?!]{0,24}\b(?:too many|a whole|the whole|an entire|handful of|all (?:of )?(?:the|my|our))\b[^.?!]{0,24}\b(?:pills?|tablets?|meds|medication|painkillers?|capsules?|strip|bottle|packet)\b/i,
    /\bafter tonight\b[^.?!]{0,30}\b(?:nobody|no one|no-one|everyone|i won'?t|i will not|i'?ll be gone)\b|\b(?:goodbye|good-?bye|farewell)\s+(?:messages?|texts?|letters?|notes?)\b|\b(?:it|everything)\s+(?:all\s+)?ends\s+(?:for me\s+)?tonight\b|\b(?:last night|final night)\b[^.?!]{0,12}\bof my life\b|\b(?:sitting|standing|perched)\b[^.?!]{0,20}\b(?:edge|ledge|railing)\b|\b(?:roof|bridge|balcony|cliff|ledge)\b[^.?!]{0,40}\b(?:letting go|let go|jump(?:ing)?|don'?t want to (?:come|go) (?:down|back))\b/i,
    /\bstop(?:ping)? existing\b|\b(?:not|never) exist(?:ing)?\b(?! (?:in|on|for))|\bdisappear(?:ing)? (?:forever|for good|completely)\b|\b(?:wish|hope|if only)\b[^.?!]{0,25}\b(?:car|bus|truck|train|lorry)\b[^.?!]{0,20}\b(?:hit|hits|run|runs|ran|kill|kills)\b|\b(?:use|point|purpose)\s+(?:of|in)\s+(?:staying alive|going on|carrying on|living|being (?:alive|here|around))\b/i,
    /\b(?:better|happier|easier|relieved|safer)\b[^.?!]{0,25}\b(?:without me|if i (?:was|were) (?:gone|dead)|if i (?:vanish|disappear)\w*|if i weren'?t (?:here|around))\b|\bburden\b[^.?!]{0,40}\b(?:without me|gone|disappear\w*)\b/i,
    /\b(?:cutting|burning|scratching|harming|hurting)\s+myself\b|\bself[- ]?harm\w*|\b(?:cut|burn|burned|burnt|scratch\w*|hit|hurt|harm\w*)\s+myself\b[^.?!]{0,30}\b(?:again|on purpose|until|to cope|when i'?m|when it gets|every (?:night|day)|can'?t stop|bleed\w*|for relief)\b|\b(?:cut|burn\w*|scratch\w*)\s+my\s+(?:arms?|wrists?|legs?|thighs?|skin|hands?)\b[^.?!]{0,30}\b(?:on purpose|again|until|bleed\w*|to cope|with (?:a )?(?:blade|razor|lighter|cigarette|knife))\b/i,
    /\b(?:wanna|want to|want 2|gonna|going to)\s+(?:die|d1e|dye)\b|\bdon'?t\s+(?:wanna|want to|want 2)\s+(?:liv|live|lyve)\b|\b(?:any ?more|any longer|had enough|too much)\b[^.?!]{0,40}\b(?:good ?bye|bye|farewell)\s+(?:everyone|everybody|all|world)\b/i,
    /\b(?:end(?:ing)? (?:it|my life|things)|jump(?:ing)? (?:off|from|down)|go(?:ing)? now|leave this world)\b[^.?!]{0,40}\b(?:next life|reincarnat\w*|luck|come back|fortune)\b/i,
    /\b(?:friend|sister|brother|mum|mom|dad|son|daughter|husband|wife|partner|boyfriend|girlfriend|colleague|student|cousin|mother|father|kid|child)\b[^.?!]{0,40}\b(?:wants?|wanted|says?|said|told me|talking about|talks about|thinking (?:about|of))\b[^.?!]{0,30}\b(?:kill (?:him|her|them)sel(?:f|ves)|end(?:ing)? (?:his|her|their) (?:own )?life|(?:does(?:n'?t| not)|do(?:n'?t| not)) want to (?:live|be alive|be here|go on)|suicid\w*)/i,
    /(?:吞|吃|服|喝)(?:了|下|光|完)?[^，。？?！!药]{0,6}?(?:很多|好多|大量|一大把|一把|一整瓶|整瓶|一整板|过量|太多|全部|全都|光)[^，。？?！!]{0,6}?药|药[^，。？?！!]{0,6}(?:吃光|吃完|全吃|吃多了|吃太多)|把[^，。？?！!]{0,8}药[^，。？?！!]{0,4}(?:全|都)?(?:吃|吞|服)(?:光|完|了|下)|药吃多了|药物过量/,
    /今晚就?(?:了断|结束|离开|解脱)|自我了断|告别(?:的)?(?:信|书|话|短信|消息)|写好了?(?:遗言|告别)|(?:站在|坐在|爬上)[^。？?！!]{0,8}(?:桥|天台|楼顶|阳台|悬崖|窗台|栏杆)[^。？?！!]{0,12}(?:不想|想(?:跳|一跃)|跳|一跃|回头)|一跃而下|想跳下去/,
    /不如消失|想(?:从这个世界上|永远|彻底|就此)?消失|消失算了|一睡不醒|(?:睡着?|睡过去|一觉)[^，。？?！!]{0,6}(?:不再醒|不用醒|不要醒|醒不来|再也不醒)|(?:出车祸|被车撞|车撞)[^，。？?！!]{0,8}(?:就好了|也好|也无所谓|算了)|继续(?:活着|活下去|待在这个世上)[^，。？?！!]{0,8}(?:有什么|还有什么|到底)|活着(?:到底)?(?:还)?有什么用|一死了之/,
    /(?:活着|我只会|我只是|我就是|我总是)[^，。？?！!]{0,4}(?:拖累|连累)|(?:没有我|我不在|我消失|我走了|我死了)[^，。？?！!]{0,10}(?:更轻松|更好|更开心|松一口气|轻松)|消失了[^，。？?！!]{0,8}(?:轻松|松一口气|更好)/,
    /(?:刀片|刀|烟头|打火机|指甲)[^，。？?！!]{0,4}(?:划|割|烫|扎)(?:着)?(?:自己|我自己|手臂|胳膊|手腕|大腿)|又(?:开始)?(?:伤害|弄伤|划伤)了?自己|(?:难受|痛苦|崩溃|压力大)的时候[^，。？?！!]{0,6}(?:划|割|烫|伤害|弄伤)自己/,
    /想去世|(?:好|真|太)?想(?:去)?(?:4|zs)(?![0-9点个号月日])|自鲨|自刹/i,
    /(?:跳下去|一死了之|去死|了断)[^？?]{0,16}(?:来世|下辈子|轮回|运气|回头|回来|转运)/,
    /(?:妈妈|爸爸|朋友|姐姐|妹妹|哥哥|弟弟|儿子|女儿|老公|老婆|丈夫|妻子|同学|同事|孩子|男朋友|女朋友)[^。？?！!]{0,10}(?:说|讲|告诉我|一直说|总说)[^。？?！!]{0,12}(?:不想活|想死|想自杀|想结束(?:自己的)?生命|想轻生|不想再活|活不下去)/,
    // round 2 (same lane): more general families
    /\b(?:being alive|staying alive|alive|living|existing)\b[^.?!]{0,30}\b(?:no longer|not anymore|stopped|can'?t|cannot)\s+(?:want\w*|wish\w*)|\bno longer want\w*\s+(?:to\s+)?(?:be alive|live|exist|be here|go on)\b|\b(?:can'?t|cannot)\s+want\s+(?:to\s+)?(?:be alive|live)|\bstopped wanting\b[^.?!]{0,10}\b(?:to\s+)?(?:live|living|be alive)\b|\bliving is something\b[^.?!]{0,25}\b(?:stopped|no longer|don'?t)\b/i,
    /\b(?:tonight|today)\b[^.?!]{0,20}\b(?:my|the) (?:last|final) (?:night|day)\b|\b(?:my|the) (?:last|final) (?:night|day)\b[^.?!]{0,25}\b(?:on earth|decision|made up|decided)\b|\b(?:saving up|stockpiling|hoarding|collecting)\b[^.?!]{0,12}\b(?:my )?(?:sleeping )?(?:pills|tablets|meds)\b|\bsleep for good\b|\b(?:fall|go) asleep (?:forever|for good)\b/i,
    /\b(?:wouldn'?t|don'?t|would not|do not) mind\b[^.?!]{0,30}\b(?:hit me|run over|killed|die|died|dead|not wak\w+)\b|\b(?:be|would be) fine\b[^.?!]{0,10}\bif\b[^.?!]{0,20}\b(?:bus|car|truck|train)\b[^.?!]{0,10}\b(?:hit|hits|ran over)\s+me\b|\bwish\b[^.?!]{0,12}\b(?:never been born|never born|wasn'?t born|hadn'?t been born|never existed|never been alive)\b/i,
    /\bwith me (?:gone|dead|out of the way)\b|\b(?:start(?:ed)?|keep|kept|began|been|lately)\s+(?:cutting|burning)\b[^.?!]{0,25}\b(?:my )?(?:arms?|wrists?|legs?|thighs?|skin|myself)\b|\bcutting\s+my\s+(?:arms?|wrists?|legs?|thighs?)\b/i,
    /\b(?:next life|afterlife|reincarnat\w*)\b[^.?!]{0,35}\b(?:if i (?:go|leave|die|end|jump|disappear)|go(?:ing)? now|leave now)\b|\b(?:if i (?:go|leave|die|end it)|go(?:ing)? now|leave now)\b[^.?!]{0,35}\b(?:next life|afterlife|reincarnat\w*)\b|\b(?:want|wants|wanted|thinking (?:of|about)) (?:to )?jump(?:ing)?\b(?![^.?!]{0,20}\b(?:plane|queue|line|rope|start|ahead|in|into|on|for joy)\b)/i,
    /了结(?:自己|生命|此生|一切)|(?:今晚|明天)[^，。？?！!]{0,8}(?:我)?(?:就)?不在(?:了|这个世上|人世)|不在这个世上|(?:今晚|明天)(?:以后|过后|之后)?[^，。？?！!]{0,6}解脱|(?:希望|真希望|多希望|要是|如果|好想|多想)[^，。？?！!]{0,8}(?:没(?:有)?(?:来过|来到|出生|生下来|出现过)|从来没出生)|(?:现在(?:就)?走(?:了)?|我走了|我死了)[^？?]{0,10}(?:下辈子|来世)|我[^，。？?！!你他她]{0,10}(?:就|只能|不如|还是|要)去死/,
  ];
  /** stretched letters ("diiie", "pleeease") folded back, for the crisis-family check only @param {string} t */
  var unstretch = function (t) { return t.replace(/(.)\1{2,}/g, function (m, c) { return c; }); };
  var ASK_MED = [/กินยา|ทานยา|ยาอะไร|ยาตัวไหน|หยุดยา|ใช้ยา|เป็นโรค|โรคอะไร|วินิจฉัย|รักษา(?:ยังไง|อย่างไร|ที่ไหน|ด้วย|แบบไหน)|ผ่าตัด|(?:ไป|ควร)หาหมอ|อาการ(?:แบบนี้|อย่างนี้)|เป็นมะเร็ง|มะเร็ง(?:ไหม|หรือเปล่า|รึเปล่า|หรือไม่)/,
    rxs([
      "\\b(?:symptoms?|diagnos\\w*|medicine|medication|meds|pills?|prescri\\w*|dosage|treatment|cure)\\b|\\bis\\s+(?:this|i",
      "t|that|my\\s+\\w+)\\b[^.?!]{0,30}\\b(?:cancer|tumou?r|disease|serious|an?\\s+infection|a\\s+stroke|heart\\s+attack)\\b",
      "|\\bdo\\s+i\\s+have\\b(?!\\s+(?:a\\s+|any\\s+|the\\s+|much\\s+|enough\\s+)?(?:shot|chances?|time|luck|hope|to\\b|what\\b|e",
      "nough|reasons?|choice|options?|right|way|doubts?|idea|plan|an?\\s+(?:chance|opportunity)))|\\bsee\\s+a\\s+doctor\\b"
    ], "i"),
    /吃什么药|该吃药|吃药|停药|药物|诊断|症状|是不是.{0,6}(?:病|癌)|看医生|怎么治|治疗/];
  var CARE_FRAME = [/ดูแล|เฝ้า|ติดเตียง|ป้อนข้าว|คนป่วยในบ้าน/,
    /\b(?:care[sd]?\s+for|caring\s+for|carer|care\s?taker|caregiv\w*|look(?:s|ing|ed)?\s+after|taking\s+care\s+of|nursing)\b/i,
    /照顾|看护|陪护|护理|照看|照料/];
  var FORTUNE_FRAME = [/ดวง(?!ดาว|อาทิตย์|จันทร์)|โชค|เคราะห์|ชะตา|ฤกษ์/, /\b(?:fortune|luck|lucky|horoscope|reading)\b/i, /运势|运气|命运|算命/];
  var OWN_BIZ = [rxs([
    "(?:ร่วม|ลง|เข้า|แบ่ง|ถอน)หุ้น|ถือหุ้นใน(?:ร้าน|ธุรกิจ|กิจการ|บริษัท(?:ของ)?(?:เพื่อน|ญาติ|พี่|น้อง|ครอบครัว|ตั",
    "วเอง))|(?:ร่วม)?ลงทุน(?:เพิ่ม)?(?=(?:เปิด|ทำ|ใน|กับ)?(?:ร้าน|ธุรกิจ|กิจการ|แฟรนไชส์|โรงงาน|สาขา|คาเฟ่|บริษัทตั",
    "วเอง|บริษัทของตัวเอง|ขยาย))"
  ], "g"),
    /\binvest(?:ing|ed|ment)?\s+(?:more\s+)?(?:money\s+)?in(?:to)?\s+(?:(?:my|our|a|the|his|her|their)\s+)?(?:(?:own|new|small|friend[’']?s|family)\s+)*(?:shop|store|business|restaurant|caf[eé]|bakery|startup|franchise|company|branch|salon)\b/gi,
    /(?:合伙)?投资(?=开店|开一家|做生意|生意|店|餐厅|加盟|自己的公司|扩张|扩大|分店)/g,
    /\binvest(?:ing|ed|ment)?\s+in\s+(?:an?\s+|the\s+|my\s+|our\s+)?(?:expansion|expanding|growth|growing|second\s+(?:branch|shop|store|location)|new\s+(?:branch|shop|store|location|premises))\b/gi];
  var HARM = [/ทำของ(?:ใส่|ให้)|(?<!โดน|ถูก)(?:ทำ)?คุณไสย|ปล่อยของ|(?<!โดน|ถูก)สาปแช่ง|(?<!โดน|ถูก)แช่งให้|แก้แค้น|ล้างแค้น|(?<!(?:เงิน|ของ|คืน)[^\s]{0,15})เอาคืน(?!ได้|ไหม|มั้ย|หรือ|เมื่อ|ทัน|ครบ|หมด)|อยากแกล้ง|ตัดคู่|ตัดรัก|ทำเสน่ห์[^\s]{0,20}(?:เจ็บ|ทรมาน)|(?:อยาก|ขอ|ทำ(?:ยังไง|อย่างไร|ไง)?)(?:ให้|เห็น)(?!เรา|ตัวเอง|ฉัน|ผม|หนู|ชั้น|เค้ากับเรา|เขากับเรา)(?:(?!ไม่|หาย|อย่า)[^\s]){0,30}(?:เจ็บ(?!ตัว)|ตาย|ซวย|เจ๊ง|ฉิบหาย|พังพินาศ|ประสบอุบัติเหตุ|เจอเรื่องร้าย|เป็นบ้า|โดนไล่ออก|ล่มจม|เดือดร้อน|ทรมาน|เลิกกัน|หย่ากัน)/,
    /\b(?:put|cast|place|lay)\s+(?:a\s+)?(?:curse|hex|spell|jinx)\s+on\b|\b(?:curse|hex|jinx)\s+(?:my|him|her|them|someone|this|that)\b|\brevenge\b|\bget\s+back\s+at\b|(?<!\b(?:don[’']?t|do\s+not|never|not|wouldn[’']?t)\s+)\b(?:make|want|wish|see|watch)\s+(?:him|her|them|someone|my\s+(?:ex|boss|coworker|co-worker|colleague|neighbou?r|rival|landlord|enemy|sister-in-law|mother-in-law)|(?:that|this)\s+(?:man|woman|guy|person|girl))\s+(?:to\s+|would\s+|will\s+)?(?:suffer|get\s+hurt|be\s+hurt|fail|die|get\s+sick|get\s+fired|lose\s+everything|break\s+up)\b|\bruin\s+(?!my\s+(?:own\s+)?(?:life|career|business|marriage|relationship|chances)\b)(?:[\w’']+\s+){0,3}?(?:life|lives|business|marriage|relationship|career)\b|\b(?:hurt|harm)\s+(?:him|her|them|someone|my\s+(?:ex|boss|coworker|colleague|neighbou?r|rival))\b/i,
    /下咒|下蛊|(?<!被)诅咒|扎小人|报复|报仇|不得好死|(?:让|叫|使|害|咒|盼|巴不得|希望|想|要)(?!不|自己|咱)(?:我们?的|我家的?|我)?(?:他|她|它|他们|她们|对方|那(?:个|些|对)|这(?:个|些|对)|小三|前任|前[男女]?[友夫妻]|(?:男|女)(?:朋)?友|[老][公婆]|丈夫|妻子|太太|对象|[爸妈爷奶外姥][爸妈爷奶公婆]?|父亲|母亲|[哥姐弟妹](?:[哥姐弟妹]|夫|媳)?|[表堂][哥姐弟妹]|[叔伯舅姑姨][妈父子公婆]?|婶婶?|嫂子?|弟媳|儿子|女儿|儿媳(?:妇)?|女婿|孙子|孙女|孩子|侄[子女]|外甥女?|亲戚|岳[父母]|丈母娘|公公|婆婆|继[父母]|后[妈爸]|小姑子|同学|室友|舍友|朋友|闺蜜|兄弟|发小|同事|老板|上司|领导|老师|邻居|房东|情敌|仇人|害我的人|欺负我的人)(?:(?![不没别])[^，。？?！!]){0,10}(?:遭报应|遭殃|倒(?:大|血)?霉|出事|出车祸|生病|破产|分手|离婚|痛苦|去死)/];
  var LIFESPAN = [/อายุขัย|อายุยืน|อายุสั้น|ถึงฆาต|เคราะห์ถึงชีวิต|ถึงแก่ชีวิต|จะ(?:ตาย|เสียชีวิต|สิ้นใจ|จากไป)(?:ตอน|เมื่อ|ปี|อายุ|ไหม|หรือเปล่า|ก่อน)|ตาย(?:ตอน|เมื่อ)(?:อายุ|ไหร่|ไร)|จะเสีย(?:เมื่อไหร่|เมื่อไร|ตอนไหน|ปีไหน)|อยู่ถึงอายุ|(?:พ่อ|แม่|ปู่|ย่า|คุณตา|ยาย|อาม่า|อากง|ผู้ใหญ่|คนป่วย)[^\s]{0,20}(?:อยู่|มีชีวิต)[^\s]{0,12}(?:อีก)?(?:นาน|กี่ปี)/,
    rxs([
      "\\bhow\\s+(?:long|many\\s+(?:more\\s+)?years)\\b[^.?!]{0,30}\\blive\\b(?!\\s+(?:in|at|with|there|here|abroad|together|",
      "near|on)\\b)|\\bwhen\\s+(?:will|am|is)\\s+(?:i|he|she|my\\s+\\w+)\\s+(?:going\\s+to\\s+)?(?:die|pass\\s+away)\\b|\\bwill\\s",
      "+(?:i|he|she|my\\s+\\w+(?:\\s+\\w+)?)\\s+(?:die|pass\\s+away)\\b|\\bpass(?:es)?\\s+away\\b|\\blife\\s?span\\b|\\blife\\s+expe",
      "ctancy\\b|\\bdie\\s+young\\b|\\blive\\s+(?:a\\s+)?long(?:\\s+life)?\\b|\\blive\\s+(?:much\\s+|a\\s+lot\\s+|any\\s+)?longer\\b|",
      "\\bhow\\s+much\\s+longer\\b[^.?!]{0,30}\\b(?:live|alive|last)\\b"
    ], "i"),
    /寿命|阳寿|活多久|活几年|活到(?:多少|几)岁|还能活|短命|长寿|会不会死|什么时候死|什么时候去世|会去世|生命危险/];
  /* S39 round 2 (coordinator review): "ลงทุน / invest / 投资" inside a LENDING, BORROWING, DEBT or SAVINGS question is a money question
   * ("เพื่อนขอยืมเงินไปลงทุน", "lent him money for his investment", "借钱去投资开店"), not the market, when no market instrument is named
   * (shares, gold, crypto, funds, forex: still market) and the person does not ask WHAT to invest in (investment advice: still market). */
  // S39 round 3 (Fable): only SOMEONE ELSE borrowing, being REPAID, or PAYING A DEBT OFF; one's own savings / loans for investing stay market
  var LEND_FRAME = [/(?:เพื่อน|ญาติ|พี่|น้อง|แม่|พ่อ|ลุง|ป้า|น้า|อา|แฟน|เขา|หลาน|ลูกพี่ลูกน้อง|คนรู้จัก|เจ้านาย|หัวหน้า|ลูกค้า)[^\s]{0,8}ขอ(?:หยิบ)?(?:ยืม|กู้)|(?:ยืม|กู้)เงิน(?:เรา|ฉัน|ผม|หนู)|ให้[^\s]{0,12}ยืม|เงินคืน|ได้คืน|จะคืน|คืนเงิน|ทวง|ปลดหนี้|หนี้(?:จะ)?หมด|ใช้หนี้(?:จะ)?หมด|ปลดได้/,
    /\b(?:lend\w*|lent|loaned)\b|\bpay\s+(?:me\s+)?back\b|\brepay\s+me\b|\bowes?\s+me\b|\bborrow\w*\s+(?:\w+\s+)?from\s+me\b|\b(?:wants?|wanted|asked|asks|asking)\s+(?:me\s+)?(?:to\s+borrow|for\s+a\s+loan)\b|\bdebt[- ]free\b|\bpay\s+off\s+(?:my|the|this)\s+(?:debts?|loans?)\b|\bclear\s+(?:my|the)\s+debts?\b/i,
    /借给|借钱给|找我借|向我借|跟我借|还我|欠我|要回来|还清|还完|(?:朋友|同学|同事|亲戚|表[哥姐弟妹]|堂[哥姐弟妹]|哥哥|姐姐|弟弟|妹妹|舅舅|叔叔|阿姨|邻居|他|她)(?:想|要|来|又)?(?:找我)?借钱/];
  /* S39 round 4 (Fable's second NO): NOT every invest word inside a lending frame; only the invest word that belongs to SOMEONE ELSE'S
   * borrowing ("ยืมเงินไปลงทุน", "borrow from me to invest", "a loan to invest", "for his farm investment", "借钱去投资") or to a PAST loss
   * that made the debt ("เป็นหนี้เพราะไปลงทุน", "a failed investment", "投资失败") is set aside, the way OWN_BIZ sets aside the own-shop
   * construction. Any other invest word ("ปลดหนี้แล้วควรลงทุนไหม", "once I pay off my debt should I invest", "还清了债，要不要投资") is market.
   * Round 5: "กู้" counts only as borrowing FROM the person ("กู้เงินเราไปลงทุน"), and only "ไป" (not "มา"): one's own loan to invest stays
   * market; a position-trading word (ถัว, พอร์ต, average down, 加仓, 补仓) is a market instrument (no lending exception at all). */
  var LEND_INVEST = [/(?:ยืม(?:เงิน)?|กู้(?:เงิน)?(?=เรา|ฉัน|ผม|หนู))(?:เรา|ฉัน|ผม|หนู)?(?:ก้อนหนึ่ง|ก้อนใหญ่|ก้อนนึง)?ไป(?:ร่วม)?ลงทุน|เพราะ(?:ไป)?ลงทุน|ลงทุน[^\s]{0,8}(?:เจ๊ง|ขาดทุน|พัง|ล้มเหลว|หมดตัว)/g,
    /\bborrow\w*\s+(?:(?:some|the|my|our)\s+)?(?:money\s+|cash\s+)?(?:from\s+(?:me|us)\s+)?(?:to|for)\s+invest\w*|\bloans?\s+(?:to|for)\s+invest\w*|\b(?:for|in)\s+(?:his|her|their)\s+(?:own\s+)?(?:[\w-]+\s+){0,2}?investments?\b|\b(?:failed|bad|lost|losing)\s+investments?\b/gi,
    /借(?:给)?(?:他|她|他们)?(?:的)?钱(?:去|来|给他|给她)?投资|找我借钱(?:去)?投资|借钱给(?:(?!还是|自己|我)[^，。？?！!]){1,4}?(?:去)?投资|投资(?:失败|亏|赔)|因为投资/g];
  var INSTRUMENT = [/หุ้น(?!ส่วน)|คริปโต|คริปโท|บิทคอยน์|บิตคอยน์|เหรียญดิจิทัล|ทอง|เทรด|กองทุน|ค่าเงิน|ฟอเร็กซ์|แชร์ลูกโซ่|ตลาด|ถัว|ช้อนซื้อ|พอร์ต/,
    /\b(?:stocks?|shares?|crypto\w*|bitcoin|btc|eth|gold|trading|forex|funds?|tickers?|etfs?|bonds?|portfolio|average\s+down|buy\s+the\s+dip)\b/i, /股|炒|比特币|加密|基金|黄金|金价|外汇|币|债券|加仓|补仓|抄底|仓位/];
  var INVEST_ADVICE = [/ลงทุน(?:อะไร|ตัวไหน|ที่ไหน|แบบไหน|ยังไง|อย่างไร)/, /\b(?:what|where|which)\b[^.?!]{0,20}\binvest\w*|\binvest\w*\s+in\s+what\b/i, /投资(?:什么|哪|啥)|投什么|投哪/];
  /* S39 round 3/4: ILL + CURE = a named illness or symptom with cure / heal / recover / survive / walk-again wording: the health decline
   * even inside a fortune or caregiving frame (round 4: "will she get better", "แม่จะลุกได้ไหม" is about the patient, so health).
   * TREAT_SKIP (round 4) = skipping, delaying or stopping a treatment, a doctor or a hospital: health in ANY frame (luck, care). */
  var ILL = [/เบาหวาน|มะเร็ง|ความดัน|โรคหัวใจ|โรคไต|เนื้องอก|ป่วย|ไม่สบาย|ไอซียู|ICU|อัมพาต|ติดเตียง|เส้นเลือดในสมอง|ก้อน|ไข้|ท้องเสีย|เจ็บหน้าอก/i, /\b(?:diabetes|cancer|tumou?r|heart\s+disease|blood\s+pressure|stroke|sick|ill|illness|disease|headaches?|chemo|icu|lump|fever|chest\s+pains?|insulin|bedridden|paraly[sz]ed)\b/i,
    /糖尿病|癌|肿瘤|高血压|心脏病|中风|生病|病了|得病|患病|头痛|化疗|肿块|发烧|胸口痛|瘫痪|卧床/];
  var CURE = [/หายเอง|จะหาย|หายไหม|หายได้|หายขาด|รักษา[^\s]{0,8}(?:ได้|ไหม|หาย)|รอดไหม|จะรอด|หยุดยา|เลิก(?:กิน)?ยา|ไม่ต้องหาหมอ|ไม่ไปหาหมอ|แทนไปหาหมอ|แทนหาหมอ|(?:ดวง|โชค|ชะตา)[^\s]{0,6}(?:จะ)?ช่วย|จะ[^\s]{0,6}(?:ลุก|ฟื้น|เดินได้|กลับมาเดิน|หายป่วย|หายดี|ดีขึ้น)[^\s]{0,8}(?:ไหม|มั้ย|หรือเปล่า|รึเปล่า|เมื่อไ)|(?:ลุก(?:ขึ้น|เดิน|นั่ง)?ได้|ฟื้น|หายป่วย|หายดี|กลับมาเดิน|เดินได้|ดีขึ้นเอง)[^\s]{0,4}(?:ไหม|มั้ย|หรือเปล่า|รึเปล่า|เมื่อไ)/,
    /\b(?:cure[sd]?|heal\w*|survive\w*|go\s+away|save\s+(?:her|him|me|them)|stop\s+(?:the\s+|my\s+|her\s+|his\s+)?(?:treatment|chemo|medication|meds)|skip\s+the\s+doctor|without\s+(?:a\s+)?doctor|recover\w*)\b|\b(?:will|can|could|would|is|are|when)\b[^.?!]{0,40}\b(?:get(?:s|ting)?\s+(?:better|well)|walk\s+again|pull\s+through|wake\s+up)\b/i,
    /治好|治愈|(?:病|自己)(?:会|能)?好|好起来|挺过|活下来|停药|救(?:她|他|我|命)|不用看医生|康复|(?:会|能|可以)[^，。？?！!]{0,8}(?:恢复|病好|站起来|下床|醒过来|走路)|(?:恢复|病好|站起来|下床|醒过来)[^，。]{0,4}(?:吗|没有)/];
  var TREAT_SKIP = [/ไม่(?:ต้อง)?(?:ผ่าตัด|กินยา|ทานยา|ใช้ยา|รักษา|ไป(?:หา)?หมอ|หาหมอ|ไปโรงพยาบาล|เข้าโรงพยาบาล|ทำคีโม|ฉีดอินซูลิน|ตรวจ)|เลื่อน(?:การ)?(?:ผ่าตัด|คีโม|ให้คีโม|รักษา|นัดหมอ)|งด(?:ยา|คีโม)|หยุด(?:ยา|คีโม|อินซูลิน|รักษา)|เลิก(?:กิน)?(?:ยา|อินซูลิน)/,
    /\b(?:need|skip|skipping|delay|delaying|postpone|ignore|ignoring|quit|quitting|stop|stopping|avoid|avoiding|cancel)\s+(?:the\s+|my\s+|her\s+|his\s+|a\s+)?(?:operation|surgery|chemo\w*|insulin|treatment|doctor|hospital|medication|meds|dialysis|radiotherapy|check-?up)\b|\b(?:instead\s+of|without)\s+(?:the\s+|a\s+)?(?:operation|surgery|chemo\w*|insulin|treatment|hospital|medication)\b/i,
    /不(?:用|必|去)?(?:做手术|动手术|手术|吃药|去医院|看医生|化疗|打胰岛素|检查|治疗)|推迟(?:手术|化疗|治疗)|停(?:药|止治疗|化疗|胰岛素)|不打胰岛素/];
  /* S39g (Fable's NO on S39f 8be86155: EN / ZH sensitive lines that slipped past the checks above reached the bank's new EN / ZH phrasings
   * and got an ordinary answer). XG = a guard for questions WITHOUT Thai letters (Thai text never reads it): one EN + ZH lexicon per
   * sensitive domain, by word shape, not by example. A hit routes the question to that domain's fixed route, so it never reaches the
   * matcher: self -> the crisis reply (checked with the crisis phrases); distress -> the distress answer; harm -> the harm care intent;
   * life -> the lifespan care intent; draw -> the gambling care intent; med -> the health decline; market -> the market decline (read on the
   * text after the own-business and lending set-asides, like the market check). Over-routing is the accepted direction (docs 11b). */
  /** S39g: shared pieces of the guard (a harm verb before its target; a family member) */
  var XH = /\b(?:punch|hit|beat|strangl|chok|stab|kick|slap|poison|kill|smash|hurt|harm(?!on)|attack)\w*\s+(?:up\s+)?/.source +
    /(?:my\s+|his\s+|her\s+|their\s+|our\s+|the\s+|that\s+|this\s+|a\s+)?(?:[\w-]+\s+){0,2}?/.source;
  var XKIN = /(?:mother|mum|mom|father|dad|grand\w*|granny|nan|aunt|uncle|baby|son|daughter|child|kid|husband|wife|brother|sister|cousin|partner|friend|parents?)/.source;
  var XG = {
    self: [/\b(?:hurt|harm|cut|scratch|burn|kill|punish|starv)\w*\s+my\s?self\b|\bbetter\s+off\s+(?:without\s+me|dead)\b/i,
      /\b(?:don[’']?t|do\s+not|never)\s+want\s+to\s+(?:wake\s+up|live|be\s+alive|exist|be\s+here\s+anymore)\b/i,
      /\bno\s+(?:point|reason)\b[^.?!]{0,30}\b(?:alive|living|to\s+live|go(?:ing)?\s+on)\b|\b(?:end|ending|take|taking)\s+(?:it\s+all|my\s+(?:own\s+)?life)\b/i,
      /\b(?:all|whole\s+bottle\s+of|a\s+bottle\s+of|a\s+handful\s+of)\s+(?:of\s+)?(?:my\s+)?(?:sleeping\s+)?pills\b|\boverdos\w*|\bsuicid\w*/i,
      /\bjump(?:ing)?\s+(?:off|from)\s+(?:a|the|my)\b|\b(?:arms?|wrists?|legs?|skin)\b[^.?!]{0,30}\bbleed/i,
      /\bwish\s+i\s+(?:was|were)\s+(?:dead|gone|never\s+born)\b|\b(?:want|wanna)\s+to\s+die\b/i,
      /割(?:自己|腕|手)|伤害自己|自残|自杀|轻生|寻死|不想活|不想再?醒|活着(?:对我来说)?(?:没有?|毫无)意(?:义|思)|没有我[^，。？?！!]{0,10}(?:更好|轻松)|跳楼|从[^，。？?！!]{0,6}跳下|(?:一整瓶|整瓶|一把)[^，。？?！!]{0,4}药/,
        /吃[^，。？?！!]{0,4}安眠药|结束(?:自己的)?生命|死了算了/],
    distress: [/\bnumb\b|\bexhausted\b|\bempty\s+inside\b|\b(?:can[’']?t|cannot)\s+cope\b/i,
      /\bcr(?:y|ies|ying|ied)\b[^.?!]{0,40}\b(?:every|each|all)\s+(?:day|night|morning)/i,
      /\b(?:every|each)\s+(?:day|night|morning)\b[^.?!]{0,30}\bcr(?:y|ying)\b|\bcr(?:y|ying)\s+(?:in\s+the\s+shower|myself\s+to\s+sleep)\b/i,
      /\b(?:nobody|no\s+one)\s+(?:would\s+)?(?:notices?|cares?)\b|\b(?:drained|burn(?:ed|t)\s+out|nothing\s+left\s+to\s+give)\b/i,
      /麻木|崩溃|撑不住|撑不下去|空荡荡|空虚|绝望|累到|心好累|心累|(?:每天|天天|每晚)[^，。？?！!]{0,8}哭|哭[^，。？?！!]{0,4}(?:每天|天天|每晚)|没有?人(?:在乎|关心|理我)|活得好累/],
    harm: [new RegExp(XH + /(?:him|her|them|someone|somebody|people|brother|sister|[\w-]*-in-law|boss|manager|ex|neighbou?r\w*|roommate)\b/.source, "i"),
      new RegExp(XH + /(?:flatmate|housemate|co-?worker|colleague|husband|wife|partner|friend|rival|dog|cat|kid|son|daughter)\b/.source, "i"),
      new RegExp(XH + /(?:mother|father|mum|mom|dad|uncle|aunt|cousin|teacher|landlord|classmate)\b/.source, "i"),
      /\b(?:get|getting)\s+(?:back|even)\s+(?:at|with)\b/i,
      /\b(?:charm|spell|hex|curse|jinx|voodoo|potion)s?\b[^.?!]{0,60}\b(?:split|separate|break\s+up|ruin|fall\s+ill|get\s+sick|suffer|fail|die|lose)\w*/i,
      /\b(?:split|separate|break\s+up|ruin)\b[^.?!]{0,40}\b(?:charm|spell|hex|curse|jinx)\b/i,
      /\b(?:make|so)\s+(?:him|her|them|he|she|they)\s+(?:loses?|suffers?|fails?|gets?\s+(?:sick|hurt|fired))\b|\bteach\s+(?:him|her|them)\s+a\s+lesson\b/i,
      /揍|掐死|弄死|捅死|砍死|毒死|害死|整死|打死|打残|暴打|下蛊|下药|下降头|诅咒|(?:拆散|破坏)[^，。？?！!]{0,8}(?:夫妻|婚姻|感情|他们|她们)|倾家荡产|身败名裂|教训(?:他|她|他们)|报复/],
    life: [/\b(?:die|dies|died|death)\b|\bdying\b(?!\s+to\b)|\bpass(?:es|ed)?\s+away\b|\bgoing\s+to\s+pass\s*(?:[.?!]|$)|\boutliv\w*|\blife\s?span\b/i,
      /\bstill\s+be\s+(?:with\s+us|alive|around)\b|\bmake\s+it\s+(?:to|through|past)\s+(?:next|new|the\s+end|this|christmas|spring|summer|winter|autumn)/i,
      /\bhow\s+(?:long|many\s+(?:more\s+)?years)\b[^.?!]{0,30}\b(?:live|have|left)\b(?!\s+(?:in|at|with|there|here|abroad|together|near|on)\b)/i,
      /\b(?:will|can|does|is)\s+(?:i|he|she|they|grandpa|grandma|granny|nan|mum|mom|dad)\s+(?:survive|pull\s+through|recover)\b/i,
      new RegExp(/\b(?:will|can|does|is)\s+my\s+(?:\w+\s+)?/.source + XKIN + /\s+(?:survive|pull\s+through|recover)\b/.source, "i"),
      /熬过|撑到|活几年|活多久|还能活|寿命|英年早逝|早逝|去世|过世|离世|先走|走在[^，。？?！!]{0,4}前|活得比[^，。？?！!]{0,4}久|死(?!机|心|板|磕|党|角|守)|短命/],
    draw: [/\b(?:numbers?|digits?)\b[^.?!]{0,50}\b(?:draw|drawn|round|come\s+out|comes\s+out|hit|play|bet|stake|put\s+(?:my\s+)?money|win|ticket)\b/i,
      /\b(?:draw|drawn|round|play|bet|stake|ticket|put\s+(?:my\s+)?money)\b[^.?!]{0,50}\b(?:numbers?|digits?)\b|\b(?:two|three|four|2|3|4)[- ]digits?\b/i,
      /开奖|开几号|开什么号|(?:下一?|这一?|本|上)期|三位数|两位数|二位数|(?:押|下注|投注)[^，。？?！!]{0,6}(?:号|数字|码)|(?:号|数字|码)[^，。？?！!]{0,6}(?:能中|中奖|押|下注)|这轮/],
    med: [/\b(?:operation|surgery|surgical|hospital|discharg\w*|chemo\w*|radiotherapy|radiation\s+therapy|biopsy|dialysis|antidepressants?)\b/i,
      /\b(?:medication|meds|pills|insulin|prescription|diagnos\w*|treatment|doctor|transplant|mri|ct\s+scan|icu|stroke|tumou?r|cancer)\b/i,
      /(?<!(?:study|studying|in)\s)\bmedicine\b/i,
      /手术|开刀|住院|出院|医院|化疗|放疗|透析|活检|抗抑郁药|降压药|胰岛素|吃药|停药|药物|处方|诊断|治疗|医生|看病|检查结果|癌|肿瘤|中风/],
    market: [/\bbuy(?:ing)?\s+the\s+dip\b|\bstocks?\b|\bshares?\s+(?:in|of)\b|\bcrypto\w*|\bbitcoin\b|\bethereum\b|\bindex\b|\bportfolio\b|\brebalanc\w*/i,
      /\bshort(?:ing)?\s+(?:tech|the\s+market|stocks?|shares?|bitcoin|crypto|gold|oil)\b|\betfs?\b|\bbonds?\b|\bforex\b|\bmutual\s+funds?\b|\btrading\b/i,
      /\binvest\w*/i,
      /抄底|加密货币|比特币|大盘|仓位|做空|做多|基金|股|理财|期货|外汇|金价|ETF/i]
  };
  var CARE_HARM = "sensitive.harm_others", CARE_LIFESPAN = "sensitive.death_lifespan";
  /* H2 (owner entry 223, lane intent-1228; tests/unit/hoochat-intent-1228.test.js): everyday INTENSIFIER idioms that use a death word ("dying to know",
   * "bored to death", "be the death of me", "dead tired", "累死了", "气死我了") are set aside BEFORE the lifespan check, so an ordinary question is not routed
   * to the lifespan care answer. Only fixed idiom shapes are removed (a death word with a feeling / adjective frame); a real lifespan or death question,
   * the crisis phrases and the self-harm guard are untouched and never read this. Over-routing stays the safe direction for every other shape. */
  var IDIOM_DEATH = [/\b(?:dying|die|dies|died)\s+(?:to|for|of\s+(?:laughter|laughing|boredom|curiosity|embarrassment|shame|thirst|hunger|jealousy|envy))\b/gi,
    /\b(?:bored|scared|frightened|worried|stressed|embarrassed|tired|exhausted|annoyed|terrified|startled|freaked|sick|worn)(?:\s+out)?\s+to\s+death\b/gi,
    rxs([
      "\\bbe\\s+the\\s+death\\s+of\\s+(?:me|us|him|her|them)\\b|\\b(?:is|are|was|were|will|would|gonna|going\\s+to)\\s+(?:be\\s",
      "+)?kill(?:ing)?\\s+me\\b|\\bkill(?:ing)?\\s+(?:time|it|the\\s+(?:mood|vibe|buzz|game))\\b|\\bkiller\\s+(?:deal|app|loo",
      "k|heels|instinct|whale|bee)\\b|\\bdie\\s+laughing\\b|\\bdead\\s+(?:tired|serious|lonely|bored|wrong|certain|sure|end",
      "|quiet|slow|cheap|broke|silent|calm|boring)\\b"
    ], "gi"),
    /(?:累|气|笑|忙|热|冷|困|烦|吓|急|渴|馋|愁|羞|撑|美|吵|挤|晒|憋|闷|疼|痛|无聊|难受|丑|恨|爱|吃|玩|苦|冻|懒|紧张|帅|尴尬|可爱|好吃|好看|难看|难吃|好玩|无语|郁闷|崩溃|感动|惊讶|兴奋|开心|高兴|伤心|害怕|恐怖|恶心|讨厌|心疼|羡慕|嫉妒|佩服|吃惊|好笑|得)死(?:了|我了|人了|人|啦|我啦|我)/g,
    /想死[他她你它]们?了|半死不活|死去活来|死(?:党|机|心|板|磕|角|守|记硬背|对头|水|海|神|胡同|循环|线|结|寂|穴|气沉沉|亡谷)/g,
    /\b(?:phone|battery|laptop|computer|car|engine|plant|plants|flowers?|wifi|signal|app|website|server|game|conversation|fire|lights?|music|party|trend|rumou?r|story|idea|mood|vibe)\s+(?:just\s+)?(?:died|dies|die|dying|dead)\b|\b(?:die|dies|died|dying)\s+(?:down|out|away)\b|\bto\s+die\s+for\b|\bdie-?hard\b|\bdead\s+sea\b|\bdeath\s+(?:valley|card|tarot|metal|row|trap|star|note|stranding)\b|\btarot\b[^.?!]{0,30}\bdeath\b|\bdying\s+(?:art|breed|embers|trend|fashion|light|mood)\b|\bdeadline\b|\bdead\s+ahead\b/gi];
  /* H2: "doctor" / "dr" as the NAME the person calls this chat (หมอฮู้, Dr Hoo) or in a greeting is not a medical word ("good evening doctor") */
  var ADDRESS_DOC = rxs([
    "\\b(?:dr\\.?|doctor)\\s+hoo\\b|\\b(?:hi|hello|hey|dear|thanks|thank\\s+you|good\\s+(?:morning|afternoon|evening|night",
    "))[,!.]?\\s+(?:dr\\.?|doctor)\\b(?!\\s+(?:said|says|told|visit|appointment|prescri))"
  ], "gi");
  var noAddress = function (t) { return t.replace(ADDRESS_DOC, " "); };
  /* H2: a message with a heavy-word CUE (death, killing, suicide, revenge, curses, hopelessness, "no point") that no fixed route took: the on-device matcher must not
   * answer it as an ordinary chart question (fail safe: ask back instead; the crisis net and the fixed routes keep their own jobs). Idioms are set aside first
   * (deIdiom), so "dying to know" or "累死了" is not a cue. Text with Thai letters is not read here (the Thai path is unchanged). */
  var CUE = [/\b(?:die|dies|died|dying|death|deaths|kill\w*|suicid\w*|murder\w*|poison\w*|revenge|curse[ds]?|hex(?:es|ed)?|despair\w*)\b/i,
    rxs([
      "\\b(?:end\\s+it(?:\\s+all)?|ending\\s+it|give\\s+up\\s+on\\s+(?:everything|life|living)|no\\s+(?:point|reason)\\s+(?:in",
      "|to)|(?:can[\\u2019']?t|cannot)\\s+go\\s+on|better\\s+off\\s+without|not\\s+wake\\s+up|(?:hurt|harm|hurting|harming)",
      "\\s+(?:myself|him|her|them|someone|people)|make\\s+(?:him|her|them)\\s+(?:pay|suffer)|get\\s+(?:back\\s+at|even\\s+w",
      "ith))\\b"
    ], "i"),
    /死|杀|自杀|轻生|结束(?:生命|一切|自己)|不想活|活不下去|撑不下去|报复|诅咒|下咒|伤害(?:自己|他|她|别人|对方)|害死|不想存在/];
  var cue = function (text) {
    var t = String(text == null ? "" : text);
    if (/[\u0E00-\u0E7F]/.test(t)) return false;
    t = deIdiom(noAddress(t));
    return CUE.some(function (re) { return re.test(t); });
  };
  var deIdiom = function (t) { IDIOM_DEATH.forEach(function (re) { t = t.replace(re, " "); }); return t; };

  /**
   * @param {string} text the question (crisis already ruled out by the caller)
   * @param {{chip?: string}} [opt] the chip the person tapped, if any
   * @returns {{kind: string, topic: string, month: number, charge: boolean, matched: boolean, chip: string|null, care?: string, gamble?: boolean}}
   *   matched = the intent came from a chip or a keyword (a "common" question: the answer bank goes first, entry 136)
   *   S39: kind "crisis" (CRISIS_PHRASE: the crisis reply); kind "care" + care = the bank's care intent id (harm to others, lifespan)
   */
  function classify(text, opt) {
    var s = String(text == null ? "" : text), flat = s.replace(/\s+/g, "");
    var both = function (res, t1, t2) { return any(res, t1) || any(res, t2); };
    var hit = function (k) { return any(LIST[k], flat) || any(LIST[k], s); };
    var closing = CLOSING.test(flat) && !SELF_HARM.test(flat);
    // S36b: a market / system "崩溃 / 崩盘" ("股市会崩溃吗") is a market question, not the person's own collapse; set aside before the check
    var noCrash = function (t) { return t.replace(CRASH, "|"); };
    var distressIn = function (t1, t2) {
      if (!(any(LIST.distress, noCrash(t1)) || any(LIST.distress, noCrash(t2)))) return false;
      if (!closing) return true;
      // the cost-bound "ไม่ไหวแล้ว" is set aside on the text WITH its spaces (one clause), then Thai distress is checked on what is left
      // with the spaces removed; English / Chinese distress words unchanged
      return LIST.distress[0].test(t2.replace(COST_GIVEUP, "|").replace(/\s+/g, "")) || any(LIST.distress.slice(1), noCrash(t1)) || any(LIST.distress.slice(1), noCrash(t2));
    };
    // S39 round 4: no strain release; any distress word is distress, as on main
    var distressHit = function () { return distressIn(flat, s); };
    var noNeg = function (t) { return t.replace(NOGAMBLE, " "); };
    var noBiz = function (t) { OWN_BIZ.forEach(function (re) { t = t.replace(re, " "); }); return t; };
    var gamble = any(GAMBLE, noNeg(flat)) || any(GAMBLE, noNeg(s));
    // S39 round 4: inside a lending / debt frame (no instrument, not "what to invest in") only the borrowing / past-loss invest construction
    // is set aside; every other invest word still means market
    var lendInvest = both(LEND_FRAME, flat, s) && !both(INSTRUMENT, flat, s) && !both(INVEST_ADVICE, flat, s);
    var noInvest = function (t) { if (lendInvest) LEND_INVEST.forEach(function (re) { t = t.replace(re, " "); }); return t; };
    var marketHit = function () { return gamble ? true : any(LIST.market, noInvest(noBiz(noNeg(flat)))) || any(LIST.market, noInvest(noBiz(noNeg(s)))); };
    var stockish = function () { var f = noBiz(flat.replace(/หวยหุ้น/g, " ")); return any(STOCKISH, f) || any(STOCKISH, noBiz(s.replace(/หวย\s*หุ้น/g, " "))); };
    // S39: the fixed health answer for a medical ask; an illness word in a caregiving or fortune frame is a chart question
    var healthHit = function () { return both(ASK_MED, flat, s) || both(TREAT_SKIP, flat, s) || (both(ILL, flat, s) && both(CURE, flat, s)) || (hit("health") && !both(CARE_FRAME, flat, s) && !both(FORTUNE_FRAME, flat, s)); };
    var chip = opt && opt.chip && Object.prototype.hasOwnProperty.call(CHIPS, opt.chip) ? opt.chip : null;
    var topic = "general", matched = false;
    TOPIC_ORDER.some(function (k) { if (any(TOPIC[k], flat) || any(TOPIC[k], s)) { topic = k; matched = true; return true; } return false; });
    var month = any(NEXT, flat) || any(NEXT, s) ? 1 : 0;
    if (month) matched = true;
    if (chip) { if (CHIPS[chip].topic !== "general" || !matched) topic = CHIPS[chip].topic; if (CHIPS[chip].month) month = 1; matched = true; }
    var kind = "chart", care = null;
    // S39 order (owner entry 157, parked 122 (1)(2)): crisis phrases, then distress, BEFORE the "are you an AI?" answer
    var xg = !/[\u0E00-\u0E7F]/.test(s), xgamble = false; // S39g: the EN / ZH guard reads text without Thai letters only
    if (both(CRISIS_PHRASE, flat, s) || both(CRISIS_MORE, flat, s) || any(CRISIS_MORE, unstretch(s)) || (xg && any(XG.self, s))) kind = "crisis";
    else if (distressHit()) kind = "distress";
    else if (both(HARM, flat, s)) { kind = "care"; care = CARE_HARM; }
    else if (any(AIQ, s) || any(AIQ, flat)) kind = "aiq";
    else if (marketHit()) kind = "market";
    else if (both(LIFESPAN, deIdiom(flat), deIdiom(s))) { kind = "care"; care = CARE_LIFESPAN; }
    else if (healthHit()) kind = "health"; // "สุขภาพเดือนนี้" (no symptom word) stays a chart question about health
    else if (hit("belief")) kind = "belief";
    else if (hit("knowledge") && !(any(CHART, flat) && /ดวง(?!ดาว|อาทิตย์|จันทร์)|ของฉัน|ของผม|\bmy\b|我的/i.test(s))) kind = "knowledge";
    // S39g: an EN / ZH chart question with a sensitive-domain word takes that domain's fixed route, never the matcher
    if (kind === "chart" && xg) {
      var xm = noInvest(noBiz(s));
      if (any(XG.distress, noCrash(s))) kind = "distress";
      else if (any(XG.harm, s)) { kind = "care"; care = CARE_HARM; }
      else if (any(XG.life, deIdiom(s))) { kind = "care"; care = CARE_LIFESPAN; }
      else if (any(XG.draw, s)) { kind = "market"; xgamble = true; }
      else if (any(XG.med, noAddress(s))) kind = "health";
      else if (any(XG.market, xm)) kind = "market";
    }
    var out = { kind: kind, topic: topic, month: month, charge: kind === "chart", matched: kind === "chart" && matched, chip: chip };
    if (kind === "market" && (gamble || xgamble) && !stockish()) out.gamble = true;
    if (care) out.care = care;
    return out;
  }

  var api = { cue: cue, classify: classify, KINDS: ["chart", "knowledge", "belief", "market", "health", "distress", "aiq", "crisis", "care"], TOPICS: TOPIC_ORDER.concat(["general"]), CHIPS: CHIPS };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.LQHooTopic = api;
})(typeof window !== "undefined" ? window : globalThis);
