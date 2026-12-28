// tools/seo-1229-data.mjs — copy for entry 229 (SEO), from seo/fakduang-seo-plan-TH.md section 2 (Thai titles, meta descriptions,
// three questions per page). English and Chinese FAQ lines are translations written for this lane. Titles end with "| LENSIQ"
// (the plan's "| ฝากดวง" suffix is parked: a brand change is the owner's, and tests/unit/promo-basics.test.js requires LENSIQ).
// Used by tools/seo-1229-apply.mjs (one-off writer). No claims beyond what each page does; every answer is hedged or neutral.
export const HEAD = { th: "คำถามที่พบบ่อย", en: "Frequently asked questions", zh: "常见问题" };

// page: { dict: i18n stem, title, meta, faq: 3 x [Qth, Ath, Qen, Aen, Qzh, Azh] }
export const PAGES = {
  fortune: {
    dict: "fortune-hub",
    title: "ดูดวงออนไลน์กับหมอฮู้ รวมศาสตร์ยอดนิยม | LENSIQ",
    meta: "เลือกดูดวงจากวันเกิด เปิดไพ่ ทำนายฝัน หรือดูดวงคู่กับหมอฮู้ อ่านสนุกตามความเชื่อและใช้เป็นคำถามชวนคิด",
    faq: [
      ["เริ่มดูดวงจากอะไรดี?", "ถ้ารู้วันเกิด ลองเริ่มที่ดวงวันเกิดเพื่อดูภาพรวม",
       "Where should I start?", "If you know your birth date, start with the birthday reading for an overview.",
       "从哪里开始比较好？", "如果知道出生日期，可以先从生日运势看整体概况。"],
      ["ไม่รู้เวลาเกิดเล่นอะไรได้บ้าง?", "ลองเปิดไพ่หรือเล่าความฝัน",
       "What can I try without my birth time?", "Try drawing cards or telling a dream.",
       "不知道出生时间可以玩什么？", "可以试试抽牌或讲述梦境。"],
      ["ต้องเปิดกล้องทุกครั้งไหม?", "ไม่ต้อง หน้าไพ่และอี้จิงใช้ได้โดยไม่ต้องถ่ายภาพ",
       "Do I need to turn on the camera every time?", "No. The tarot and I Ching pages work without taking a photo.",
       "每次都要打开摄像头吗？", "不需要。塔罗和易经页面无需拍照即可使用。"]
    ]
  },
  "cat-fortune": {
    dict: "cat",
    title: "คู่มือเลือกศาสตร์ดูดวงไทย จีน และตะวันตก | LENSIQ",
    meta: "หมอฮู้ชวนเทียบศาสตร์ไทย จีน และตะวันตก ดูว่าแต่ละแบบใช้ข้อมูลอะไร เป็นหลักโหราศาสตร์ ซึ่งเป็นความเชื่อส่วนบุคคล โปรดใช้วิจารณญาณ",
    faq: [
      ["อยากรู้ดาวประจำวันเกิดเลือกอะไร?", "เริ่มที่ทักษาไทย",
       "Which one shows the star of my birth day?", "Start with Thai Taksa.",
       "想知道生日对应的星该选哪个？", "从泰国塔克萨（Taksa）开始。"],
      ["อยากดูธาตุจีนไปหน้าไหน?", "เลือกปาจื้อเพื่ออ่านผังห้าธาตุ",
       "Which page covers the Chinese elements?", "Choose Bazi to read the five-element chart.",
       "想看中国五行该去哪一页？", "选择八字来阅读五行命盘。"],
      ["อยากเลือกวันเปิดร้านใช้อะไร?", "ไปที่วางแผนฤกษ์แล้วเทียบกับวันที่พร้อม",
       "What do I use to pick a day to open a shop?", "Go to the auspicious-day planner and compare it with the days you are ready.",
       "想选开店日期用什么？", "前往吉日规划，再对照自己方便的日子。"]
    ]
  },
  horoscope: {
    dict: "fortune-horoscope",
    title: "ดูดวงวันเกิด อ่านพื้นดวงและดวงวันนี้ | LENSIQ",
    meta: "กรอกวันเดือนปีเกิดแล้วอ่านมุมมองจากทักษา ราศี และเลขศาสตร์กับหมอฮู้ ใช้ทบทวนเรื่องที่อยากใส่ใจวันนี้",
    faq: [
      ["ดูดวงวันเกิดใช้ข้อมูลอะไร?", "เริ่มด้วยวัน เดือน และปีเกิด",
       "What information does the birthday reading use?", "It starts with the day, month and year of birth.",
       "生日运势需要什么信息？", "从出生的日、月、年开始。"],
      ["พื้นดวงต่างจากดวงวันนี้อย่างไร?", "พื้นดวงอ่านภาพรวม ส่วนดวงวันนี้เน้นช่วงวันเดียว",
       "How does the base chart differ from today's reading?", "The base chart gives an overview; today's reading focuses on a single day.",
       "本命盘与今日运势有何不同？", "本命盘看整体概况，今日运势只看当天。"],
      ["ทำไมแต่ละศาสตร์อ่านต่างกัน?", "แต่ละตำราใช้ปฏิทินและวิธีตีความต่างกัน",
       "Why do the traditions read differently?", "Each tradition uses its own calendar and way of interpreting.",
       "为什么各门学问解读不同？", "每种传统使用不同的历法和解读方式。"]
    ]
  },
  astro: {
    dict: "fortune-astro",
    title: "คำนวณลัคนา ราศีอาทิตย์และจันทร์แบบตะวันตก | LENSIQ",
    meta: "ใช้วัน เวลา และจังหวัดเกิดเพื่อหาลัคนาและราศีแบบตะวันตก หมอฮู้ชวนอ่านความหมายของทั้งสามตำแหน่งตามความเชื่อ",
    faq: [
      ["Big Three มีอะไรบ้าง?", "ราศีอาทิตย์ ราศีจันทร์ และลัคนา",
       "What are the Big Three?", "The Sun sign, the Moon sign and the rising sign (ascendant).",
       "Big Three 指什么？", "太阳星座、月亮星座和上升星座。"],
      ["ไม่รู้เวลาเกิดดูได้ไหม?", "ควรเว้นการสรุปลัคนาเพราะขึ้นกับเวลาเกิด",
       "Can I use it without my birth time?", "Hold off on concluding the rising sign, because it depends on the birth time.",
       "不知道出生时间可以看吗？", "上升星座取决于出生时间，建议先不要下结论。"],
      ["ทำไมต้องระบุจังหวัด?", "ตำแหน่งที่เกิดใช้คำนวณขอบฟ้าในขณะเกิด",
       "Why do I need to give a province?", "The birthplace is used to work out the horizon at the moment of birth.",
       "为什么要填写省份？", "出生地点用于计算出生时刻的地平线。"]
    ]
  },
  bazi: {
    dict: "fortune-lifecal",
    title: "ดูดวงปาจื้อ ผังแปดอักษรและห้าธาตุ | LENSIQ",
    meta: "จากวันและเวลาเกิด ลองอ่านธาตุเจ้าชะตา สมดุลห้าธาตุ และวัยจรสิบปีกับหมอฮู้ตามตำราจีน",
    faq: [
      ["สี่เสาหมายถึงอะไร?", "เสาปี เดือน วัน และยามเกิด",
       "What are the four pillars?", "The pillars of the year, month, day and hour of birth.",
       "四柱是什么意思？", "指出生的年柱、月柱、日柱和时柱。"],
      ["ทำไมเรียกแปดอักษร?", "แต่ละเสามีสองอักษร รวมเป็นแปด",
       "Why is it called eight characters?", "Each pillar has two characters, eight in all.",
       "为什么叫八字？", "每一柱有两个字，合起来共八个字。"],
      ["วัยจรสิบปีคืออะไร?", "ช่วงเวลาที่ตำราใช้แบ่งการอ่านดวงครั้งละสิบปี",
       "What is a ten-year luck cycle?", "A span the texts use to divide a reading into ten-year periods.",
       "十年大运是什么？", "典籍用来把解读按每十年划分的时间段。"]
    ]
  },
  compat: {
    dict: "compat",
    title: "ดวงสมพงษ์จากวันเกิด ดูดวงคู่และกลุ่ม | LENSIQ",
    meta: "เทียบวันเกิดผ่านศาสตร์ไทย ปาจื้อ พระเวท และตะวันตก ชวนกันคุยเรื่องที่เข้ากันและเรื่องที่อยากปรับ โดยไม่ตัดสินความสัมพันธ์",
    faq: [
      ["ใช้กับเพื่อนได้ไหม?", "ได้ ลองอ่านเป็นคู่หรือทั้งกลุ่ม",
       "Can I use it with friends?", "Yes. Try it as a pair or as a whole group.",
       "可以和朋友一起用吗？", "可以，可以两个人一起看，也可以整个群体一起看。"],
      ["ต้องเตรียมอะไร?", "ใช้วันเกิดของผู้ที่ยินยอมเข้าร่วม",
       "What do I need to prepare?", "The birth dates of people who agree to take part.",
       "需要准备什么？", "需要同意参加者的出生日期。"],
      ["อ่านแล้วไม่เข้ากันต้องทำอย่างไร?", "ถามกันถึงประสบการณ์จริงก่อนสรุปเรื่องความสัมพันธ์",
       "What if the reading says we do not match?", "Talk about your real experience together before drawing any conclusion about the relationship.",
       "解读显示不合怎么办？", "在对关系下结论之前，先聊聊彼此的真实经历。"]
    ]
  },
  dream: {
    dict: "fortune-dream",
    title: "ทำนายฝันตามตำราไทย ค้นความหมายของฝัน | LENSIQ",
    meta: "เล่าฝันสั้น ๆ แล้วสำรวจความหมายตามความเชื่อไทยกว่า 100 สัญลักษณ์ พร้อมรู้จักฝัน 4 ประเภท อ่านตามความเชื่อ ไม่ใช่คำยืนยัน",
    faq: [
      ["จำฝันได้แค่บางส่วนอ่านได้ไหม?", "ได้ เริ่มจากสิ่งที่จำได้ชัดที่สุด",
       "Can I read a dream I only partly remember?", "Yes. Start with what you remember most clearly.",
       "只记得一部分梦也能解读吗？", "可以，从记得最清楚的部分开始。"],
      ["ฝันร้ายจะเกิดจริงไหม?", "ความฝันยืนยันเหตุการณ์ล่วงหน้าไม่ได้",
       "Will a bad dream come true?", "A dream cannot confirm what will happen.",
       "噩梦会成真吗？", "梦境无法预先证实任何事件。"],
      ["มีเลขเด็ดจากฝันไหม?", "หน้านี้อธิบายสัญลักษณ์โดยไม่มีเลขเดิมพัน",
       "Are there lucky numbers from dreams?", "This page explains symbols and gives no betting numbers.",
       "有梦中得来的幸运号码吗？", "本页只解释象征意义，不提供下注号码。"]
    ]
  },
  faceread: {
    dict: "fortune-faceread",
    title: "ดูโหงวเฮ้งใบหน้าจากรูปหรือกล้อง | LENSIQ",
    meta: "เลือกรูปหรือใช้กล้องเพื่อสำรวจความเชื่อเรื่องโหงวเฮ้ง อ่านเพื่อความสนุก งดใช้ตัดสินนิสัยหรือความสามารถ",
    faq: [
      ["ใช้รูปที่ถ่ายไว้ได้ไหม?", "ได้ เลือกรูปของตนเองที่เห็นหน้าชัด",
       "Can I use a photo I already took?", "Yes. Choose a clear photo of yourself.",
       "可以用已拍好的照片吗？", "可以，请选择自己脸部清晰的照片。"],
      ["ควรถ่ายในแสงแบบไหน?", "ใช้แสงด้านหน้าที่สม่ำเสมอ",
       "What lighting should I use?", "Use even light from the front.",
       "应该用什么样的光线拍照？", "使用来自正面、均匀的光线。"],
      ["ดูความน่าเชื่อถือจากหน้าได้ไหม?", "ไม่ได้ ควรพิจารณาจากการกระทำ",
       "Can a face show whether someone is trustworthy?", "No. Judge by actions instead.",
       "能从面相看出一个人是否可信吗？", "不能，应该根据行为来判断。"]
    ]
  },
  fengshui: {
    dict: "fortune-fengshui",
    title: "ฮวงจุ้ยบ้าน คำนวณเลขกัวและดูทิศ | LENSIQ",
    meta: "ลองใช้เข็มทิศ ดูผังดาวประจำปี และหาไอเดียจัดมุมบ้านกับหมอฮู้ เลือกเฉพาะสิ่งที่ปลอดภัยและเหมาะกับพื้นที่",
    faq: [
      ["เลขกัวใช้ทำอะไร?", "ใช้เทียบทิศตามความเชื่อฮวงจุ้ย",
       "What is the Gua number for?", "It is used to match directions according to feng shui belief.",
       "命卦数字有什么用？", "按风水观念用来对照方位。"],
      ["ผังดาวประจำปีใช้ปีเดิมได้ไหม?", "ควรดูปีที่ระบุเพราะผังเปลี่ยนตามปี",
       "Can I reuse last year's annual star chart?", "Use the stated year, because the chart changes every year.",
       "可以沿用往年的流年飞星图吗？", "应看指定年份，因为飞星图每年不同。"],
      ["ต้องรื้อบ้านเพื่อเปลี่ยนทิศไหม?", "ไม่จำเป็น ลองขยับของชิ้นเล็กก่อน",
       "Do I have to rebuild my home to change direction?", "Not necessarily. Try moving small items first.",
       "需要拆改房子来改变方位吗？", "不必，可以先从挪动小物件开始。"]
    ]
  },
  iching: {
    dict: "fortune-iching",
    title: "อี้จิงออนไลน์ โยนเหรียญเสี่ยงทาย 64 กว้า | LENSIQ",
    meta: "โยนสามเหรียญหกครั้งกับหมอฮู้ อ่านกว้า เส้นเปลี่ยน และความหมายตามตำราไว้ทบทวนทางเลือก",
    faq: [
      ["ควรถามแบบไหน?", "ลองถามว่ามีอะไรที่ควรพิจารณาเพิ่ม",
       "What kind of question should I ask?", "Try asking what else is worth considering.",
       "应该怎么提问？", "可以问还有什么值得多考虑的。"],
      ["ทำไมโยนหกครั้ง?", "แต่ละครั้งสร้างหนึ่งเส้นจนครบหกเส้น",
       "Why six throws?", "Each throw makes one line, until there are six lines.",
       "为什么要掷六次？", "每掷一次得一爻，凑满六爻。"],
      ["เส้นเปลี่ยนคืออะไร?", "เส้นที่เปลี่ยนหยินหยางเมื่ออ่านกว้าถัดไป",
       "What is a changing line?", "A line that flips between yin and yang when you read the next hexagram.",
       "变爻是什么？", "在解读下一卦时阴阳互换的那一爻。"]
    ]
  },
  lek7: {
    dict: "fortune-lifecal",
    title: "เลข 7 ตัว 9 ฐาน ผังดวงตามวันเกิด | LENSIQ",
    meta: "สำรวจฐานวัน เดือนจันทรคติ และปีนักษัตร แล้วอ่านคำอธิบายแต่ละภพตามความเชื่อไทยกับหมอฮู้",
    faq: [
      ["เริ่มจากข้อมูลอะไร?", "ใช้วัน เดือน และปีเกิด",
       "What information do I start with?", "The day, month and year of birth.",
       "需要从什么信息开始？", "使用出生的日、月、年。"],
      ["ฐานเดือนใช้เดือนแบบไหน?", "ใช้เดือนตามปฏิทินจันทรคติ",
       "Which kind of month is used for the month base?", "The month of the lunar calendar.",
       "月之位用哪种月份？", "使用农历（阴历）月份。"],
      ["ต่างจากดูเบอร์มงคลอย่างไร?", "ผังนี้ตั้งจากวันเกิด ส่วนเบอร์มงคลอ่านชุดตัวเลข",
       "How is it different from reading lucky numbers?", "This chart is built from the birth date, while lucky numbers read a set of digits.",
       "与看吉祥号码有何不同？", "本命盘依出生日期建立，吉祥号码则解读一组数字。"]
    ]
  },
  lifegraph: {
    dict: "fortune-lifecal",
    title: "กราฟชีวิตตามอายุ ดูงาน เงิน และความรัก | LENSIQ",
    meta: "ตามเส้นกราฟงาน เงิน ความรัก และการดูแลตัวเอง ดูที่มาของแต่ละจุดจากสามศาสตร์ แล้วตั้งคำถามกับแผนชีวิตของคุณ",
    faq: [
      ["กราฟนี้รวมศาสตร์อะไร?", "ทักษา ปาจื้อ และโหราศาสตร์ตะวันตก",
       "Which traditions does this graph combine?", "Taksa, Bazi and Western astrology.",
       "这张图结合了哪些学问？", "塔克萨、八字和西方占星。"],
      ["เริ่มอ่านตรงไหน?", "เลือกอายุที่สนใจแล้วดูทีละเรื่อง",
       "Where do I start reading?", "Pick the age you are interested in and go through one topic at a time.",
       "从哪里开始看？", "选择感兴趣的年龄，再逐项查看。"],
      ["เส้นตกแปลว่าจะมีเรื่องร้ายไหม?", "กราฟบอกอนาคตแน่นอนไม่ได้ ใช้เป็นโอกาสทบทวนแผน",
       "Does a falling line mean something bad will happen?", "The graph cannot tell the future for certain; use it as a chance to review your plans.",
       "曲线下降代表会有坏事吗？", "曲线无法确定未来，可把它当作回顾计划的契机。"]
    ]
  },
  luckycolor: {
    dict: "luckycolor",
    title: "สีเสื้อมงคลวันนี้ เช็กสีงาน เงิน ความรัก | LENSIQ",
    meta: "ส่องสีเสื้อกับหมอฮู้แล้วเทียบสีประจำวันตามทักษาจร เลือกโทนที่ชอบให้เข้ากับงานหรือวันนัดพบ",
    faq: [
      ["ดูสีเรื่องอะไรได้บ้าง?", "การงาน การเงิน และความรัก",
       "What can the colours be checked for?", "Work, money and love.",
       "颜色可以看哪些方面？", "工作、财务和感情。"],
      ["ทำไมสีเปลี่ยนทุกวัน?", "ตารางอิงวันตามหลักทักษาจร",
       "Why does the colour change every day?", "The table follows the day, according to the Taksa transit method.",
       "为什么颜色每天都变？", "这张表按塔克萨流运的规则依日期而定。"],
      ["ไม่มีเสื้อสีตรงทำอย่างไร?", "ใช้เครื่องประดับสีใกล้เคียงหรือเลือกชุดที่มั่นใจ",
       "What if I have no shirt in that colour?", "Use an accessory in a similar colour, or wear what you feel confident in.",
       "没有对应颜色的衣服怎么办？", "可以用相近颜色的配饰，或选自己穿着有自信的衣服。"]
    ]
  },
  numbers: {
    dict: "fortune-numbers",
    title: "เลขมงคล ดูเบอร์มือถือ ทะเบียนรถ บ้านเลขที่ | LENSIQ",
    meta: "ลองอ่านเบอร์โทร ทะเบียนรถ หรือบ้านเลขที่กับหมอฮู้ตามความเชื่อไทย อ่านเป็นแนวคิดตามความเชื่อ ไม่รับรองโชคลาภ",
    faq: [
      ["อ่านเลขอะไรได้บ้าง?", "เช่น เบอร์มือถือ ทะเบียนรถ และบ้านเลขที่",
       "Which numbers can be read?", "For example phone numbers, licence plates and house numbers.",
       "可以解读哪些数字？", "例如手机号码、车牌号和门牌号。"],
      ["ลองด้วยเลขสมมติได้ไหม?", "ได้ เหมาะสำหรับเรียนรู้โดยไม่เปิดเผยเลขจริง",
       "Can I try a made-up number?", "Yes. It suits learning without revealing a real number.",
       "可以用虚构的数字试试吗？", "可以，适合在不透露真实号码的情况下学习。"],
      ["ต้องเปลี่ยนเบอร์ไหม?", "ไม่จำเป็น ตัวเลขรับประกันผลในชีวิตไม่ได้",
       "Do I have to change my number?", "Not necessarily. Numbers cannot guarantee outcomes in life.",
       "需要换号码吗？", "不必，数字无法保证生活中的结果。"]
    ]
  },
  palm: {
    dict: "fortune-palm",
    title: "ดูลายมือออนไลน์จากรูปฝ่ามือ | LENSIQ",
    meta: "หมอฮู้ชวนสำรวจลายมือจากภาพถ่าย อ่านคำตีความตามความเชื่อเพื่อความเพลิดเพลิน",
    faq: [
      ["ควรถ่ายมืออย่างไร?", "กางมือสบาย ๆ ให้เห็นเต็มฝ่ามือ",
       "How should I photograph my hand?", "Spread your hand comfortably so the whole palm shows.",
       "手应该怎么拍？", "自然张开手，让整个手掌都拍到。"],
      ["ภาพมืดควรทำอย่างไร?", "ย้ายไปใกล้แสงธรรมชาติแล้วถ่ายใหม่",
       "What if the photo is dark?", "Move near natural light and take it again.",
       "照片太暗怎么办？", "移到自然光附近重新拍摄。"],
      ["ลายมือบอกอายุขัยได้ไหม?", "ไม่สามารถใช้ยืนยันอายุขัยได้",
       "Can a palm show how long I will live?", "No. It cannot be used to confirm lifespan.",
       "手相能看出寿命吗？", "不能，手相不能用来确认寿命。"]
    ]
  },
  petread: {
    dict: "petread",
    title: "ดูดวงสัตว์เลี้ยง อ่านนิสัยหมาแมวจากรูป | LENSIQ",
    meta: "เลือกรูปและลักษณะของน้อง ลองอ่านเรื่องความชอบ ความผูกพัน และสีมงคลเพื่อความสนุกของคนรักสัตว์",
    faq: [
      ["รองรับสัตว์อะไร?", "สุนัขและแมว",
       "Which animals are supported?", "Dogs and cats.",
       "支持哪些动物？", "狗和猫。"],
      ["ต้องใช้ข้อมูลอะไร?", "รูปน้องและลักษณะที่เลือกตามที่สังเกตเห็น",
       "What information is needed?", "A photo of your pet and the traits you choose from what you observe.",
       "需要提供什么信息？", "宠物的照片，以及根据观察选择的特征。"],
      ["ใช้แทนการสังเกตพฤติกรรมได้ไหม?", "ไม่ได้ ให้ยึดพฤติกรรมจริงของน้องเป็นหลัก",
       "Can it replace watching my pet's behaviour?", "No. Rely on your pet's real behaviour first.",
       "能代替观察宠物的行为吗？", "不能，应以宠物的真实行为为准。"]
    ]
  },
  planner: {
    dict: "planner",
    title: "หาฤกษ์มงคล ขึ้นบ้านใหม่ เปิดร้าน เริ่มงาน | LENSIQ",
    meta: "เทียบวันในสัปดาห์ ข้างขึ้นข้างแรม และวันเกิดเจ้าของ อ่านเหตุผลของแต่ละฤกษ์ก่อนบันทึกลงปฏิทิน",
    faq: [
      ["เลือกฤกษ์เรื่องอะไรได้บ้าง?", "ขึ้นบ้านใหม่ เปิดร้าน หรือเริ่มงาน",
       "What occasions can I pick a day for?", "Moving into a new home, opening a shop or starting work.",
       "可以为哪些事情选日子？", "乔迁新居、开店或开始新工作。"],
      ["เก็บวันที่เลือกไว้ได้ไหม?", "บันทึกลงปฏิทินได้",
       "Can I keep the days I choose?", "You can save them to your calendar.",
       "可以保存选好的日期吗？", "可以保存到日历。"],
      ["วันดีตรงกับวันไม่สะดวกทำอย่างไร?", "เลือกวันที่คนและสถานที่พร้อมก่อน",
       "What if a good day falls on a day I cannot do it?", "Choose a day when the people and the place are ready first.",
       "吉日正好不方便怎么办？", "先选择人和场地都准备好的日子。"]
    ]
  },
  taksa: {
    dict: "fortune-lifecal",
    title: "ดูทักษาวันเกิด ดาวประจำวันและมหาทักษา | LENSIQ",
    meta: "หมอฮู้พาอ่านทักษาไทยตั้งแต่บริวารถึงกาลกิณี พร้อมสำรวจมหาทักษาตามความเชื่อ",
    faq: [
      ["ทักษาเริ่มจากอะไร?", "ดูดาวที่สัมพันธ์กับวันเกิด",
       "What does Taksa start from?", "The planet linked with your birth day.",
       "塔克萨从什么开始？", "从与出生日对应的星开始。"],
      ["ภูมิทั้งแปดมีอะไรบ้าง?", "บริวาร อายุ เดช ศรี มูละ อุตสาหะ มนตรี และกาลกิณี",
       "What are the eight positions?", "Boriwan, Ayu, Det, Si, Mula, Utsaha, Montri and Kalakini.",
       "八个位置分别是什么？", "Boriwan、Ayu、Det、Si、Mula、Utsaha、Montri 和 Kalakini。"],
      ["เห็นคำว่ากาลกิณีต้องกังวลไหม?", "เป็นชื่อภูมิในตำรา ไม่ได้ยืนยันว่าจะเกิดเหตุร้าย",
       "Should the word Kalakini worry me?", "It is the name of a position in the texts and does not confirm that anything bad will happen.",
       "看到 Kalakini 这个词需要担心吗？", "这只是典籍中一个位置的名称，并不表示会发生坏事。"]
    ]
  },
  tarot: {
    dict: "fortune-tarot",
    title: "เปิดไพ่ทาโรต์ประจำวันและเสี่ยงเซียมซี | LENSIQ",
    meta: "ตั้งคำถามในใจแล้วเปิดไพ่จากสำรับ 78 ใบ หรือเลือกเซียมซี 28 ใบกับหมอฮู้ เก็บข้อคิดไว้ทบทวนวันนี้",
    faq: [
      ["ใช้ไพ่สำรับไหน?", "ใช้สำรับ Rider–Waite–Smith",
       "Which deck is used?", "The Rider–Waite–Smith deck.",
       "使用哪一副牌？", "使用莱德-韦特-史密斯（Rider–Waite–Smith）牌组。"],
      ["ถามเรื่องความรักอย่างไรดี?", "ลองถามว่าวันนี้เราอยากสื่อสารอะไรให้ชัดขึ้น",
       "How should I ask about love?", "Try asking what you would like to communicate more clearly today.",
       "问感情问题该怎么问？", "可以问今天想把什么沟通得更清楚。"],
      ["ได้คำตอบไม่ถูกใจต้องเปิดใหม่ไหม?", "ไม่จำเป็น ลองพิจารณาว่าส่วนไหนตรงกับชีวิตจริง",
       "If I do not like the answer, should I draw again?", "Not necessarily. Think about which part fits your real life.",
       "不喜欢结果需要重新抽吗？", "不必，想想哪一部分与现实生活相符。"]
    ]
  },
  zodiac: {
    dict: "fortune-zodiac",
    title: "ดูดวง 12 นักษัตร เช็กปีชงและคู่มงคล | LENSIQ",
    meta: "เช็กปีชงเต็ม ชงร่วม สีและทิศตามความเชื่อจีน หรือเทียบสองนักษัตรเพื่ออ่านเรื่องคู่มงคลกับหมอฮู้",
    faq: [
      ["ดูปีชงต้องรู้อะไร?", "ปีนักษัตรเกิดและปีที่ต้องการดู",
       "What do I need to know to check a clash year?", "Your birth zodiac year and the year you want to check.",
       "查犯太岁需要知道什么？", "出生的生肖年和想查看的年份。"],
      ["ดูคู่มงคลอย่างไร?", "เทียบปีนักษัตรของทั้งสองคน",
       "How do I check a compatible pair?", "Compare the zodiac years of both people.",
       "怎样看生肖配对？", "对照两个人的生肖年。"],
      ["ปีชงต้องงดเริ่มสิ่งใหม่ไหม?", "ไม่จำเป็น ให้ดูความพร้อมและข้อเท็จจริงประกอบ",
       "Should I avoid starting anything new in a clash year?", "Not necessarily. Consider your readiness and the facts as well.",
       "犯太岁的年份要避免开始新事物吗？", "不必，应同时考虑自身准备情况和实际状况。"]
    ]
  },
  report: {
    dict: "report",
    title: "รายงานดวงพื้นฐาน ดวงคู่ และดวงรายปี | LENSIQ",
    meta: "เลือกอ่านรายงานหลายศาสตร์ ดวงคู่ หรือดวงรายเดือนและรายปี เก็บเป็น PDF ไว้ทบทวนส่วนตัวตามความเชื่อ",
    faq: [
      ["อยากอ่านภาพรวมเลือกอะไร?", "เลือกรายงานพื้นฐานหลายศาสตร์",
       "What should I pick for an overview?", "Choose the basic multi-tradition report.",
       "想看整体概况该选什么？", "选择多学问的基础报告。"],
      ["มีรายงานสำหรับสองคนไหม?", "มีรายงานดวงคู่",
       "Is there a report for two people?", "Yes, there is a compatibility report.",
       "有适合两个人的报告吗？", "有，双人运势报告。"],
      ["เก็บไว้อ่านภายหลังได้ไหม?", "บันทึกเป็น PDF หรือพิมพ์ได้",
       "Can I keep it to read later?", "You can save it as a PDF or print it.",
       "可以保存起来以后再看吗？", "可以保存为 PDF 或打印。"]
    ]
  }
};

// ---- helpers shared by tools/seo-1229-apply.mjs (tool pages) and tools/cat-pages.mjs (cat-fortune.html) ----
/** i18n key prefix of a page: seo.<page with _ for ->  */
export const keyOf = page => "seo." + page.replace(/-/g, "_");
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** the visible FAQ section (Thai in the markup, EN / ZH through the dictionaries); promo-meta.mjs builds the JSON-LD from it */
export function faqHtml(page) {
  const k = keyOf(page), f = PAGES[page].faq;
  const rows = f.map((x, i) => `  <h3 data-i18n="${k}.q${i + 1}">${esc(x[0])}</h3>\n  <p data-i18n="${k}.a${i + 1}">${esc(x[1])}</p>`).join("\n");
  return `<!--seo-faq-->\n<section class="seo-faq" id="seoFaq" aria-labelledby="seoFaqH">\n` +
    `  <h2 id="seoFaqH" data-i18n="seo.faq.h">${HEAD.th}</h2>\n${rows}\n</section>\n<!--/seo-faq-->\n`;
}

/** dictionary entries { key: text } of one page for a language ("en" | "zh") */
export function faqKeys(page, lang) {
  const k = keyOf(page), i = lang === "en" ? 2 : 4, out = { "seo.faq.h": HEAD[lang] };
  PAGES[page].faq.forEach((x, n) => { out[`${k}.q${n + 1}`] = x[i]; out[`${k}.a${n + 1}`] = x[i + 1]; });
  return out;
}

/** a self-contained dictionary block appended to an existing i18n/{en,zh}-*.js (does not touch what is there) */
export function dictBlock(page, lang) {
  const body = JSON.stringify({ [lang]: faqKeys(page, lang) }, null, 2).replace(/^/gm, "  ").trimStart();
  return `/* seo-faq-1229: text of the visible FAQ block (tools/seo-1229-data.mjs) */\n(function (root) {\n  "use strict";\n  var dict = ${body};\n` +
    `  if (root.LQI18N && typeof root.LQI18N.add === "function") root.LQI18N.add(dict);\n` +
    `  else (root.LQI18N_Q = root.LQI18N_Q || []).push(dict);\n})(typeof window !== "undefined" ? window : globalThis);\n`;
}
