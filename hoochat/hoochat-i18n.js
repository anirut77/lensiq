/* hoochat/hoochat-i18n.js — "คุยกับหมอฮู้" (owner entry 135, ux/CHAT-SPEC-TH.md): screen text and answer wording, TH / EN / ZH
 * (EN / ZH contain no Thai). DRAFT for the expert and the owner: every key is listed in docs/UX-TEXT-DRAFTS-S18.md.
 * NAMES is the ONE place for names in this module and must equal backend/src/ai/chat-prompts.js NAMES (unit-tested):
 * หมอฮู้ = Master Hoo / 胡大师 (entry 116); the venting room ฝากใจ and its mascot พี่ฮู้ = P'Hoo / 胡哥 (entry 132).
 * Text uses {mor}, {room}, {roomMascot}: a rename is one change here and one in chat-prompts.js.
 * Entry 136 honesty floor: the speaker label is "หมอฮู้ตอบ" (c.bot): no claim that every reply is live AI.
 * S28 (entry 146): t.typing (the typing line), t.all (tap hint), m.clarify (the one clarifying question).
 * No prices anywhere (owner rule): credits are shown as a count of questions only; buying credits is "เร็วๆ นี้". */
(function (root) {
  "use strict";
  var NAMES = {
    brand: { th: "ฝากดวง", en: "FakDuang", zh: "FakDuang" },
    fortuneMascot: { th: "หมอฮู้", en: "Master Hoo", zh: "胡大师" },
    room: { th: "ฝากใจ", en: "FakJai", zh: "FakJai" },
    roomMascot: { th: "พี่ฮู้", en: "P'Hoo", zh: "胡哥" }
  };
  var LANGS = ["th", "en", "zh"];
  /** months: short and long names (index 0 = January) */
  var MONTHS = {
    th: { s: ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."],
      l: ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"] },
    en: { s: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
      l: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"] }
  };
  /** a date as people read it: 13 ก.ค. 1985 · 13 Jul 1985 · 1985年7月13日 (CE years, as in the spec's example)
   *  @param {string} iso @param {string} lang */
  function fmtDate(iso, lang) {
    var p = String(iso).split("-"), y = +p[0], m = +p[1], d = +p[2];
    if (lang === "zh") return y + "年" + m + "月" + d + "日";
    var M = MONTHS[lang === "en" ? "en" : "th"].s[m - 1];
    return d + " " + M + " " + y;
  }
  /** a month and year: ธ.ค. 2026 · Dec 2026 · 2026年12月 @param {number} y @param {number} m @param {string} lang */
  function fmtMonth(y, m, lang) {
    if (lang === "zh") return y + "年" + m + "月";
    return MONTHS[lang === "en" ? "en" : "th"].s[m - 1] + " " + y;
  }

  var STR = {
    th: {
      "title": "คุยกับ{mor}", "sub": "ถามเรื่องดวงของคุณ {mor}อธิบายจากดวงที่คำนวณในเครื่องนี้", "lang": "ภาษา",
      "mock": "โหมดตัวอย่าง: ยังไม่เปิดระบบ AI คำตอบมาจากข้อความตายตัวสำหรับทดสอบหน้าจอ และไม่มีข้อมูลออกจากเครื่องนี้",
      "p.h": "ข้อมูลดวงของคุณ (กรอกครั้งเดียว)",
      "p.why": "{mor}ใช้วันเกิดคำนวณดวงในเครื่องนี้ ไม่ใช้ชื่อ ไม่ใช้รูป",
      "p.date": "วันเกิด", "p.time": "เวลาเกิด (ถ้ารู้)", "p.timeNo": "ไม่รู้เวลาเกิด",
      "p.mem": "จำข้อมูลนี้ไว้ไหม",
      "p.tab": "ใช้แค่แท็บนี้ (ปิดแท็บแล้วหายไป)", "p.dev": "จำไว้ในเครื่องนี้ (แก้หรือลบได้ตลอด)",
      "p.agree": "ฉันยินยอมให้ใช้วันเกิดคำนวณดวงในเครื่องนี้",
      "p.save": "เริ่มคุย", "p.bad": "กรุณากรอกวันเกิดให้ถูกต้องและติ๊กยินยอม",
      "c.ph": "พิมพ์คำถามถึง{mor}", "c.send": "ส่ง", "c.you": "คุณ", "c.bot": "{mor}ตอบ",
      "q.free": "คำถามนี้ฟรี (คำถามแรกของวันนี้)", "q.credit": "คำถามนี้ใช้ 1 เครดิต",
      "q.off": "คำถามทั่วไป ไม่หักเครดิต", "q.dev": "โหมดทดสอบ: ไม่หักเครดิต",
      "q.none": "ใช้คำถามฟรีของวันนี้แล้ว · ระบบเครดิตเร็วๆ นี้ · พรุ่งนี้ถามฟรีได้อีก 1 คำถาม",
      "q.refund": "ตอบไม่สำเร็จ ไม่หักเครดิตหรือสิทธิ์ถามฟรี",
      "a.used": "ข้อมูลที่ใช้: เกิด {date}", "a.edit": "แก้ไข",
      "a.try": "ลองทำ", "a.chips": "ถามต่อ",
      "chip.next": "เดือนหน้า", "chip.work": "การงาน", "chip.love": "ดูคู่กับคนในใจ",
      "chip.next.q": "ดวงเดือนหน้าเป็นอย่างไร", "chip.work.q": "การงานช่วงนี้เป็นอย่างไร", "chip.love.q": "ความรักกับคนในใจช่วงนี้เป็นอย่างไร",
      "cat.love": "ความรัก", "cat.work": "การงาน", "cat.money": "การเงิน", "cat.health": "สุขภาพ", "cat.general": "ภาพรวม",
      "cat.family": "ครอบครัว", "cat.decision": "การตัดสินใจ", "cat.business": "ธุรกิจ", "cat.study": "การเรียน", "cat.compat": "ดูคู่", "cat.honest": "เกี่ยวกับ{mor}",
      "cat.knowledge": "ความรู้ทั่วไป", "cat.belief": "ความเชื่อ", "cat.market": "การเงินการลงทุน", "cat.care": "ดูแลตัวเอง", "cat.heart": "ใจ",
      "fin": "ไม่ใช่คำแนะนำทางการเงิน การลงทุนมีความเสี่ยง ควรปรึกษาผู้เชี่ยวชาญ",
      "health.note": "{mor}ไม่วินิจฉัยโรค ถ้าอาการไม่ดีขึ้น ควรปรึกษาแพทย์หรือเภสัชกร",
      "cr.h": "ถ้าอยากคุยกับคนจริงๆ ตอนนี้", "cr.p": "{mor}ขอหยุดเรื่องดวงไว้ก่อน ตอนนี้คุณสำคัญที่สุด เลือกได้ตามสบาย",
      "cr.room": "ในเว็บนี้มีห้อง \"{room}\" ที่{roomMascot}รอฟังโดยไม่ตัดสิน",
      "need": "ก่อนถามเรื่องดวง กรอกวันเกิดด้านบนก่อนนะ",
      "net": "ตอนนี้ส่งคำถามไม่ได้ ลองโหลดหน้านี้ใหม่อีกครั้ง ถ้าอยากมีคนรับฟังตอนนี้ โทร 1323 (24 ชั่วโมง) ถ้าฉุกเฉินทางการแพทย์ โทร 1669",
      "cr.plain": "อยากมีคนรับฟัง โทร 1323 (24 ชั่วโมง) · เจ็บป่วยฉุกเฉิน โทร 1669",
      "d.h": "ข้อมูลของฉัน", "d.p": "บทสนทนาอยู่ในแท็บนี้เท่านั้น ข้อมูลวันเกิดอยู่ตามที่คุณเลือก",
      "d.del": "ลบข้อมูลทั้งหมดของห้องนี้", "d.done": "ลบแล้ว ไม่มีข้อมูลของห้องนี้เหลือในเครื่องนี้",
      "coming": "เร็วๆ นี้",
      "t.typing": "{mor}กำลังดูดวง…", "t.all": "แตะเพื่อดูทั้งหมด",
      "m.clarify": "ขอถามก่อนนิดนึง คุณอยากรู้เรื่องไหนมากกว่ากัน",
      "m.topics": "{mor}อยากตอบให้ตรงใจ ช่วยเลือกหัวข้อที่ใกล้ที่สุดหน่อยนะ หรือพิมพ์ถามใหม่ก็ได้", "m.pick": "เรื่องไหนในหัวข้อนี้ที่อยากรู้"
    },
    en: {
      "title": "Talk with {mor}", "sub": "Ask about your chart; {mor} explains the chart worked out on this device", "lang": "Language",
      "mock": "Sample mode: AI is not switched on. Answers are fixed sample text for testing the screen, and nothing leaves this device.",
      "p.h": "Your birth details (asked once)",
      "p.why": "{mor} uses your birth date to work out your chart on this device. No name, no photo.",
      "p.date": "Birth date", "p.time": "Birth time (if known)", "p.timeNo": "I don't know my birth time",
      "p.mem": "Keep these details?",
      "p.tab": "This tab only (gone when the tab closes)", "p.dev": "Keep on this device (edit or delete any time)",
      "p.agree": "I agree to my birth date being used to work out my chart on this device",
      "p.save": "Start", "p.bad": "Please enter a valid birth date and tick the agreement",
      "c.ph": "Type your question for {mor}", "c.send": "Send", "c.you": "You", "c.bot": "{mor} answers",
      "q.free": "This question is free (your first question today)", "q.credit": "This question uses 1 credit",
      "q.off": "General question: no credit used", "q.dev": "Test mode: no credit used",
      "q.none": "Today's free question is used · credits coming soon · ask one more free question tomorrow",
      "q.refund": "The answer did not come through: no credit or free question was used",
      "a.used": "Details used: born {date}", "a.edit": "Edit",
      "a.try": "Try this", "a.chips": "Ask next",
      "chip.next": "Next month", "chip.work": "Work", "chip.love": "You and someone special",
      "chip.next.q": "How does next month look for me", "chip.work.q": "How is work looking for me now", "chip.love.q": "How is love looking for me now",
      "cat.love": "Love", "cat.work": "Work", "cat.money": "Money", "cat.health": "Health", "cat.general": "Overview",
      "cat.family": "Family", "cat.decision": "Decisions", "cat.business": "Business", "cat.study": "Study", "cat.compat": "Compatibility", "cat.honest": "About {mor}",
      "cat.knowledge": "General knowledge", "cat.belief": "Beliefs", "cat.market": "Money and investing", "cat.care": "Self-care", "cat.heart": "Feelings",
      "fin": "Not financial advice. Investing carries risk; consult a professional.",
      "health.note": "{mor} does not diagnose. If it does not get better, please see a doctor or pharmacist.",
      "cr.h": "If you want to talk with a real person now", "cr.p": "{mor} puts the chart aside for now: you matter most. These are options, take your time.",
      "cr.room": "This site also has \"{room}\", where {roomMascot} listens without judging.",
      "need": "Before asking about your chart, please enter your birth date above.",
      "net": "The question could not be sent right now. Please reload this page. If you want someone to listen, call 1323 (24 hours). For a medical emergency, call 1669.",
      "cr.plain": "Want someone to listen? Call 1323 (24 hours) · Medical emergency? Call 1669",
      "d.h": "My data", "d.p": "The conversation stays in this tab only. Your birth details are kept the way you chose.",
      "d.del": "Delete all data of this room", "d.done": "Deleted. Nothing of this room is left on this device.",
      "coming": "Coming soon",
      "t.typing": "{mor} is reading your chart…", "t.all": "Tap to see it all",
      "m.clarify": "Quick question first: which of these do you mean?",
      "m.topics": "{mor} wants to get this right: pick the closest topic, or ask again in your own words.", "m.pick": "Which of these would you like to know?"
    },
    zh: {
      "title": "和{mor}聊聊", "sub": "问问你的命盘，{mor}根据本机计算的命盘为你解释", "lang": "语言",
      "mock": "示例模式：尚未开启 AI。回答是用于测试界面的固定示例文字，数据不会离开本机。",
      "p.h": "你的出生资料（只问一次）",
      "p.why": "{mor}只用出生日期在本机计算命盘，不用姓名，不用照片。",
      "p.date": "出生日期", "p.time": "出生时间（如果知道）", "p.timeNo": "不知道出生时间",
      "p.mem": "要记住这些资料吗",
      "p.tab": "只用于此标签页（关闭后消失）", "p.dev": "保存在本机（随时可修改或删除）",
      "p.agree": "我同意使用我的出生日期在本机计算命盘",
      "p.save": "开始", "p.bad": "请输入正确的出生日期并勾选同意",
      "c.ph": "输入你想问{mor}的问题", "c.send": "发送", "c.you": "你", "c.bot": "{mor}回答",
      "q.free": "本题免费（今天的第一个问题）", "q.credit": "本题使用 1 个积分",
      "q.off": "一般问题，不扣积分", "q.dev": "测试模式：不扣积分",
      "q.none": "今天的免费问题已用完 · 积分功能即将推出 · 明天可再免费问一题",
      "q.refund": "回答未成功，未扣积分或免费次数",
      "a.used": "使用的资料：出生于 {date}", "a.edit": "修改",
      "a.try": "试试看", "a.chips": "继续问",
      "chip.next": "下个月", "chip.work": "工作", "chip.love": "和心上人",
      "chip.next.q": "我下个月的运势如何", "chip.work.q": "我最近的工作运如何", "chip.love.q": "我最近的感情运如何",
      "cat.love": "感情", "cat.work": "工作", "cat.money": "财运", "cat.health": "健康", "cat.general": "总体",
      "cat.family": "家庭", "cat.decision": "抉择", "cat.business": "生意", "cat.study": "学业", "cat.compat": "合盘", "cat.honest": "关于{mor}",
      "cat.knowledge": "一般知识", "cat.belief": "信仰", "cat.market": "理财与投资", "cat.care": "照顾自己", "cat.heart": "心情",
      "fin": "不构成财务建议。投资有风险，请咨询专业人士。",
      "health.note": "{mor}不做诊断。如果情况没有好转，请咨询医生或药剂师。",
      "cr.h": "如果现在想和真人聊聊", "cr.p": "{mor}先把命盘放一边，现在你最重要。以下都是选项，慢慢来。",
      "cr.room": "本网站还有「{room}」，{roomMascot}会不加评判地倾听。",
      "need": "问命盘之前，请先在上面填写出生日期。",
      "net": "现在无法发送问题，请重新加载本页。如果想找人倾听，请拨打 1323（24 小时）；医疗急救请拨打 1669。",
      "cr.plain": "想找人倾听？拨打 1323（24 小时）· 医疗急救 拨打 1669",
      "d.h": "我的资料", "d.p": "对话只保存在此标签页。出生资料按你的选择保存。",
      "d.del": "删除本房间的全部资料", "d.done": "已删除，本机不再保留本房间的任何资料。",
      "coming": "即将推出",
      "t.typing": "{mor}正在看你的运势…", "t.all": "点一下查看全部",
      "m.clarify": "先确认一下：你想问的是哪一个？",
      "m.topics": "{mor}想答得准一点：请选最接近的话题，或换个说法再问一次。", "m.pick": "这个话题里你想问哪一个？"
    }
  };

  /** @param {string} lang */
  var langOf = function (lang) { return LANGS.indexOf(lang) >= 0 ? lang : "th"; };
  /** names filled in: {mor} {room} {roomMascot} {brand} @param {string} s @param {string} lang */
  function fill(s, lang) {
    var l = langOf(lang);
    return String(s).replace(/\{(mor|room|roomMascot|brand)\}/g, function (_, k) {
      var key = k === "mor" ? "fortuneMascot" : k;
      return NAMES[key][l];
    });
  }
  /** a screen string with names filled in @param {string} key @param {string} lang @param {Object<string, string>} [vars] */
  function t(key, lang, vars) {
    var l = langOf(lang), s = STR[l][key];
    if (s == null) s = STR.th[key] == null ? key : STR.th[key];
    s = fill(s, l);
    if (vars) Object.keys(vars).forEach(function (k) { s = s.split("{" + k + "}").join(String(vars[k])); });
    return s;
  }

  var api = { NAMES: NAMES, LANGS: LANGS, MONTHS: MONTHS, STR: STR, t: t, fill: fill, langOf: langOf, fmtDate: fmtDate, fmtMonth: fmtMonth };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.LQHooI18n = api;
})(typeof window !== "undefined" ? window : globalThis);
