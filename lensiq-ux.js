/* lensiq-ux.js — UX round (owner entry 113, slot S1). The ONE customer switch: window.LQUX.on() is true only when
 * window.LENSIQ_UX_ON (lensiq-config.js, default false) is true OR dev mode is active (?dev=1, or localStorage "lq-dev" = "1"
 * as nav.js devHook writes it; ?dev=0 wins). lensiq-config.js defines the same LQUX.on() on every page and loads this file
 * only when it is on (never a static page tag), so customers get no extra request. Everything here is inert when off.
 * When on, this file lazy-appends the sibling UX modules, once each, in this order (MODULES below is the ONE place to add a name;
 * each module exits at once on pages it does not handle):
 *   lensiq-ux-result.js?v=1 (S3 result frame) · lensiq-ux-ritual.js?v=1 (S2 ritual) · lensiq-ux-today.js?v=1 (S4 daily card)
 *   · lensiq-ux-biz.js?v=1 (S5 business-guidance topic)
 * S1 (spec section 1), when on:
 *   fortune.html: today slot <section id="lqUxToday"> (empty; S4 fills it; hidden while empty), hub #lqUxHub "วันนี้อยากรู้เรื่องไหน?"
 *     with 8 topic tiles, bottom sheet dialog#lqUxSheet (2-3 sciences per topic), "ดูตามศาสตร์" (#lqUxSci) above the existing
 *     science cards; the old lead / goal blocks are hidden. Events for other slots: window "lqux:hub" (hub built) and
 *     "lqux:sheet" {detail: {topic, list}} (sheet built; append extra links to detail.list).
 *   every fortune page (<html class="lq-ft">): mobile bottom bar nav#lqUxBar, 5 slots; never in kiosk / booth.
 * Texts TH / EN / ZH are DRAFTS for the expert: docs/UX-TEXT-DRAFTS.md. Notes: docs/CONFIG-NOTES.md. */
(function () {
  "use strict";
  var W = /** @type {any} */ (window);
  var MODULES = ["lensiq-ux-brand.js?v=1", "lensiq-ux-result.js?v=1", "lensiq-ux-ritual.js?v=1", "lensiq-ux-today.js?v=1", "lensiq-ux-biz.js?v=1", "lensiq-ux-art.js?v=2", "lensiq-ux-deck.js?v=1"];
  var dev = function () {
    try { var m = /[?&]dev=([01])\b/.exec(String(location.search || "")); return m ? m[1] === "1" : localStorage.getItem("lq-dev") === "1"; } catch (e) { return false; }
  };
  var LQUX = W.LQUX = W.LQUX || /** @type {any} */ ({});
  if (typeof LQUX.on !== "function") LQUX.on = function () { return W.LENSIQ_UX_ON === true || dev(); };
  if (!LQUX.on()) return;

  /** @param {string} id @param {string} icon @param {string[][]} recs [href, key] */
  var topic = function (id, icon, recs) { return { id: id, icon: icon, recs: recs.map(function (r) { return { href: r[0], key: "rec." + id + "." + r[1] }; }) }; };
  var TOPICS = [
    topic("life", "🌟", [["horoscope.html", "horo"], ["lifegraph.html", "graph"], ["palm.html", "palm"]]),
    topic("work", "💼", [["iching.html", "iching"], ["faceread.html", "face"], ["bazi.html", "bazi"]]),
    topic("money", "💰", [["numbers.html", "num"], ["fengshui.html", "fs"], ["zodiac.html", "zodiac"]]),
    topic("love", "💞", [["horoscope.html", "horo"], ["tarot.html", "tarot"], ["compat.html", "compat"]]),
    topic("health", "🌿", [["luckycolor.html", "color"], ["lifegraph.html", "graph"], ["taksa.html", "taksa"]]),
    topic("biz", "📊", [["iching.html", "iching"], ["planner.html", "plan"], ["bazi.html", "bazi"]]),
    topic("decide", "⚖️", [["iching.html", "iching"], ["tarot.html#siamsee", "siamsee"], ["planner.html", "plan"]]),
    topic("merit", "🙏", [["luckycolor.html", "color"], ["zodiac.html", "zodiac"], ["planner.html", "plan"]])
  ];
  var BAR = [
    { id: "home", icon: "🏠", href: "fortune.html" }, { id: "read", icon: "🔮", href: "fortune.html#lqUxHub" },
    { id: "today", icon: "☀️", href: "fortune.html#lqUxToday" }, { id: "history", icon: "🕘", href: "account.html#history" },
    { id: "account", icon: "👤", href: "account.html" }
  ];
  /* DRAFT texts (expert review): docs/UX-TEXT-DRAFTS.md lists every key */
  var TEXT = {
    th: {
      "hub.h": "วันนี้อยากรู้เรื่องไหน?", "hub.lead": "เลือกเรื่องที่อยากรู้ แล้วเราจะแนะนำศาสตร์ที่เหมาะให้", "today.aria": "ของวันนี้",
      "topic.life": "ภาพรวมชีวิต", "topic.life.s": "ภาพใหญ่ของช่วงนี้",
      "topic.work": "การงาน", "topic.work.s": "งาน โอกาส และจังหวะ",
      "topic.money": "การเงิน", "topic.money.s": "รายรับ รายจ่าย และการวางแผน",
      "topic.love": "ความรัก", "topic.love.s": "คนโสด คนมีคู่ และคู่ที่ใช่",
      "topic.health": "สุขภาพ", "topic.health.s": "ดูแลตัวเอง ไม่วินิจฉัย",
      "topic.biz": "ธุรกิจ-การลงทุน", "topic.biz.s": "แนวทางพิจารณา ไม่ใช่คำทำนาย",
      "topic.decide": "ตัดสินใจ /\nควรระวัง", "topic.decide.s": "ช่วยคิดก่อนเลือก",
      "topic.merit": "เสริมดวง /\nทำบุญ", "topic.merit.s": "สีมงคล วันดี และการทำบุญ",
      "sheet.lead": "ศาสตร์ที่เหมาะกับเรื่องนี้", "sheet.close": "ปิด", "sheet.all": "ดูทุกศาสตร์",
      "sheet.health.note": "เป็นแนวทางดูแลตัวเองตามความเชื่อ ไม่ใช่การวินิจฉัย หากไม่สบายควรพบแพทย์",
      "sheet.decide.note": "ใช้ประกอบการคิดเท่านั้น การตัดสินใจเป็นของคุณเสมอ",
      "sheet.biz.note": "แนวทางพิจารณา ไม่ใช่คำทำนาย", "sheet.biz.more": "ดูแนวทางธุรกิจ-การลงทุน",
      "biz.fixed": "ไม่ใช่คำแนะนำทางการเงิน การลงทุนมีความเสี่ยง ควรปรึกษาผู้เชี่ยวชาญ",
      "sci.h": "ดูตามศาสตร์", "sci.lead": "รู้อยู่แล้วว่าอยากดูศาสตร์ไหน เลือกได้เลย",
      "bar.aria": "เมนูหลัก", "bar.home": "หน้าแรก", "bar.read": "ดูดวง", "bar.today": "วันนี้", "bar.history": "ประวัติ", "bar.account": "บัญชี",
      "rec.life.horo": "ดวงวันเดือนปีเกิด", "rec.life.horo.why": "ภาพรวมจากวัน เวลา และที่เกิด",
      "rec.life.graph": "กราฟชีวิต", "rec.life.graph.why": "เส้นพลังแต่ละด้านตามช่วงอายุ",
      "rec.life.palm": "ดูลายมือ", "rec.life.palm.why": "เส้นหลักบนฝ่ามือของคุณ",
      "rec.work.iching": "อี้จิง", "rec.work.iching.why": "ถามเรื่องงานที่กำลังตัดสินใจ",
      "rec.work.face": "อ่านโหงวเฮ้ง", "rec.work.face.why": "จุดแข็งในการทำงานจากใบหน้า",
      "rec.work.bazi": "ปาจื้อ", "rec.work.bazi.why": "ธาตุประจำตัวและช่วงวัย 10 ปี",
      "rec.money.num": "เลขมงคล", "rec.money.num.why": "เบอร์โทร ทะเบียนรถ เลขบ้าน",
      "rec.money.fs": "ฮวงจุ้ย", "rec.money.fs.why": "ทิศและมุมในบ้านที่ช่วยเรื่องเงิน",
      "rec.money.zodiac": "12 นักษัตร", "rec.money.zodiac.why": "ดวงการเงินรายปีตามปีเกิด",
      "rec.love.horo": "ดวงคู่จากวันเกิด", "rec.love.horo.why": "เทียบดวงสองคนแบบละเอียด",
      "rec.love.tarot": "ไพ่ทาโรต์", "rec.love.tarot.why": "ถามเรื่องหัวใจ เลือกไพ่เอง",
      "rec.love.compat": "ดวงสมพงษ์", "rec.love.compat.why": "เทียบสองคนหรือทั้งกลุ่ม",
      "rec.health.color": "สีเสื้อมงคล", "rec.health.color.why": "เลือกสีให้ใจสบายวันนี้",
      "rec.health.graph": "กราฟชีวิต", "rec.health.graph.why": "ช่วงที่ควรพักและดูแลตัวเอง",
      "rec.health.taksa": "ทักษา", "rec.health.taksa.why": "ดาวประจำวันเกิดของคุณ",
      "rec.biz.iching": "อี้จิง", "rec.biz.iching.why": "ทบทวนเรื่องที่กำลังจะตัดสินใจ",
      "rec.biz.plan": "วางแผนฤกษ์", "rec.biz.plan.why": "หาวันเริ่มงานหรือเปิดร้าน",
      "rec.biz.bazi": "ปาจื้อ", "rec.biz.bazi.why": "ช่วงเวลาที่ควรเตรียม ทบทวน หรือพัก",
      "rec.decide.iching": "อี้จิง", "rec.decide.iching.why": "ตั้งคำถามแล้วโยนเหรียญ",
      "rec.decide.siamsee": "เซียมซี", "rec.decide.siamsee.why": "เสี่ยงทายเรื่องที่ค้างใจ",
      "rec.decide.plan": "วางแผนฤกษ์", "rec.decide.plan.why": "เลือกวันที่เหมาะกับเรื่องสำคัญ",
      "rec.merit.color": "สีเสื้อมงคล", "rec.merit.color.why": "สีมงคลประจำวันนี้",
      "rec.merit.zodiac": "12 นักษัตร", "rec.merit.zodiac.why": "ปีชงและสีเสริมดวง",
      "rec.merit.plan": "วางแผนฤกษ์", "rec.merit.plan.why": "วันดีสำหรับทำบุญ"
    },
    en: {
      "hub.h": "What would you like to know today?", "hub.lead": "Pick a topic and we will suggest the readings that suit it", "today.aria": "Today",
      "topic.life": "Life overview", "topic.life.s": "The big picture right now",
      "topic.work": "Work", "topic.work.s": "Jobs, chances and timing",
      "topic.money": "Money", "topic.money.s": "Income, spending and planning",
      "topic.love": "Love", "topic.love.s": "Single, together, good matches",
      "topic.health": "Wellbeing", "topic.health.s": "Self-care, not a diagnosis",
      "topic.biz": "Business & investing", "topic.biz.s": "Points to consider, not predictions",
      "topic.decide": "Decisions & cautions", "topic.decide.s": "Think it through first",
      "topic.merit": "Luck & merit", "topic.merit.s": "Lucky colours, good days, merit",
      "sheet.lead": "Readings that suit this topic", "sheet.close": "Close", "sheet.all": "See all readings",
      "sheet.health.note": "Self-care ideas based on belief, not a diagnosis. If you feel unwell, please see a doctor.",
      "sheet.decide.note": "Use it to help you think. The decision is always yours.",
      "sheet.biz.note": "Points to consider, not predictions", "sheet.biz.more": "See the business & investing guide",
      "biz.fixed": "Not financial advice. Investing carries risk; please consult a qualified professional.",
      "sci.h": "Browse by reading", "sci.lead": "Already know which reading you want? Pick it here",
      "bar.aria": "Main menu", "bar.home": "Home", "bar.read": "Readings", "bar.today": "Today", "bar.history": "History", "bar.account": "Account",
      "rec.life.horo": "Birth chart", "rec.life.horo.why": "The overview from your birth date, time and place",
      "rec.life.graph": "Life graph", "rec.life.graph.why": "Energy lines by age",
      "rec.life.palm": "Palm reading", "rec.life.palm.why": "The main lines of your palm",
      "rec.work.iching": "I Ching", "rec.work.iching.why": "Ask about a work decision",
      "rec.work.face": "Face reading", "rec.work.face.why": "Strengths at work from your face",
      "rec.work.bazi": "BaZi", "rec.work.bazi.why": "Your element and 10-year phases",
      "rec.money.num": "Lucky numbers", "rec.money.num.why": "Phone, licence plate, house number",
      "rec.money.fs": "Feng shui", "rec.money.fs.why": "Directions and corners at home",
      "rec.money.zodiac": "Chinese zodiac", "rec.money.zodiac.why": "The year ahead for money by birth year",
      "rec.love.horo": "Couple chart", "rec.love.horo.why": "Two birth charts compared in detail",
      "rec.love.tarot": "Tarot", "rec.love.tarot.why": "Ask your heart, pick your cards",
      "rec.love.compat": "Compatibility", "rec.love.compat.why": "Two people or a whole group",
      "rec.health.color": "Lucky colour", "rec.health.color.why": "A colour to feel at ease today",
      "rec.health.graph": "Life graph", "rec.health.graph.why": "Times to rest and look after yourself",
      "rec.health.taksa": "Taksa", "rec.health.taksa.why": "The planet of your birth day",
      "rec.biz.iching": "I Ching", "rec.biz.iching.why": "Review a decision you are about to make",
      "rec.biz.plan": "Auspicious dates", "rec.biz.plan.why": "A day to start work or open a shop",
      "rec.biz.bazi": "BaZi", "rec.biz.bazi.why": "Times to prepare, review or rest",
      "rec.decide.iching": "I Ching", "rec.decide.iching.why": "Ask a question, toss the coins",
      "rec.decide.siamsee": "Siam Si sticks", "rec.decide.siamsee.why": "A question on your mind",
      "rec.decide.plan": "Auspicious dates", "rec.decide.plan.why": "A suitable day for something important",
      "rec.merit.color": "Lucky colour", "rec.merit.color.why": "Today's lucky colours",
      "rec.merit.zodiac": "Chinese zodiac", "rec.merit.zodiac.why": "Clash years and supporting colours",
      "rec.merit.plan": "Auspicious dates", "rec.merit.plan.why": "Good days to make merit"
    },
    zh: {
      "hub.h": "今天想了解什么？", "hub.lead": "选一个话题，我们为你推荐合适的占卜", "today.aria": "今日",
      "topic.life": "人生总览", "topic.life.s": "近期的大方向",
      "topic.work": "事业", "topic.work.s": "工作、机会与时机",
      "topic.money": "财运", "topic.money.s": "收支与规划",
      "topic.love": "爱情", "topic.love.s": "单身、恋爱与合适的人",
      "topic.health": "健康", "topic.health.s": "自我照顾，并非诊断",
      "topic.biz": "经营与投资", "topic.biz.s": "参考思路，并非预测",
      "topic.decide": "抉择与提醒", "topic.decide.s": "做决定前理一理",
      "topic.merit": "开运与行善", "topic.merit.s": "幸运色、吉日与行善",
      "sheet.lead": "适合这个话题的占卜", "sheet.close": "关闭", "sheet.all": "查看全部占卜",
      "sheet.health.note": "依据信仰的自我照顾建议，并非诊断。身体不适请就医。",
      "sheet.decide.note": "仅供思考参考，决定始终由你自己做。",
      "sheet.biz.note": "参考思路，并非预测", "sheet.biz.more": "查看经营与投资参考",
      "biz.fixed": "非理财建议。投资有风险，请咨询专业人士。",
      "sci.h": "按占卜浏览", "sci.lead": "已经知道想看哪一种？直接选择",
      "bar.aria": "主菜单", "bar.home": "首页", "bar.read": "占卜", "bar.today": "今日", "bar.history": "记录", "bar.account": "账户",
      "rec.life.horo": "生辰命盘", "rec.life.horo.why": "依出生日期、时间与地点看总览",
      "rec.life.graph": "人生曲线", "rec.life.graph.why": "各方面运势随年龄的变化",
      "rec.life.palm": "看手相", "rec.life.palm.why": "你手掌上的主要掌纹",
      "rec.work.iching": "易经", "rec.work.iching.why": "问一问正在考虑的工作决定",
      "rec.work.face": "面相", "rec.work.face.why": "从面相看工作优势",
      "rec.work.bazi": "八字", "rec.work.bazi.why": "五行与十年大运",
      "rec.money.num": "吉祥数字", "rec.money.num.why": "电话、车牌、门牌号码",
      "rec.money.fs": "风水", "rec.money.fs.why": "家中有助财运的方位与角落",
      "rec.money.zodiac": "十二生肖", "rec.money.zodiac.why": "按出生年看全年财运",
      "rec.love.horo": "双人命盘", "rec.love.horo.why": "详细比较两人的命盘",
      "rec.love.tarot": "塔罗牌", "rec.love.tarot.why": "问问内心，自己选牌",
      "rec.love.compat": "合婚配对", "rec.love.compat.why": "两人或整个群组",
      "rec.health.color": "幸运穿衣色", "rec.health.color.why": "选一种让今天心情舒畅的颜色",
      "rec.health.graph": "人生曲线", "rec.health.graph.why": "适合休息与照顾自己的时期",
      "rec.health.taksa": "泰式星曜", "rec.health.taksa.why": "你出生日的守护星",
      "rec.biz.iching": "易经", "rec.biz.iching.why": "回顾即将做出的决定",
      "rec.biz.plan": "择吉日", "rec.biz.plan.why": "挑选开工或开店的日子",
      "rec.biz.bazi": "八字", "rec.biz.bazi.why": "适合准备、回顾或休息的时期",
      "rec.decide.iching": "易经", "rec.decide.iching.why": "提出问题，掷出铜钱",
      "rec.decide.siamsee": "求签", "rec.decide.siamsee.why": "心中挂念的事",
      "rec.decide.plan": "择吉日", "rec.decide.plan.why": "为重要的事选个合适的日子",
      "rec.merit.color": "幸运穿衣色", "rec.merit.color.why": "今日幸运色",
      "rec.merit.zodiac": "十二生肖", "rec.merit.zodiac.why": "犯太岁之年与开运色",
      "rec.merit.plan": "择吉日", "rec.merit.plan.why": "适合行善积德的吉日"
    }
  };
  /** kiosk / booth (same rule as fortune-ai.js sharedDevice): no bottom bar @param {string} search @param {boolean} shared @param {string} bodyClass */
  var kiosk = function (search, shared, bodyClass) {
    return shared === true || /[?&](?:kiosk|booth)(?:[=&#]|$)/.test(String(search || "")) || /(?:^|\s)[a-z]{2}-kiosk(?:\s|$)/.test(String(bodyClass || ""));
  };
  LQUX.TOPICS = TOPICS; LQUX.BAR = BAR; LQUX.TEXT = TEXT; LQUX.kiosk = kiosk; LQUX.modules = MODULES.slice();
  if (typeof document === "undefined") return;

  var me = /** @type {HTMLScriptElement|null} */ (document.currentScript);
  var dir = me && me.src ? me.src.replace(/[^/]*$/, "") : "";
  MODULES.forEach(function (/** @type {string} */ f) {
    if (document.querySelector('script[src*="' + f.split("?")[0] + '"]')) return;
    var s = document.createElement("script");
    s.src = dir + f;
    s.async = false;
    (document.head || document.documentElement).appendChild(s);
  });

  var D = document;
  var lang = function () { var l = String((W.LQI18N && W.LQI18N.lang) || (D.documentElement && D.documentElement.lang) || "th"); return /^zh/.test(l) ? "zh" : /^en/.test(l) ? "en" : "th"; };
  /** @param {string} k */
  var tx = function (k) { var d = TEXT[lang()]; return (d && d[k]) || TEXT.th[k] || k; };
  /** text with "\n" = a preferred line break (<br>) @param {Element} e @param {string} v */
  var put = function (e, v) {
    e.textContent = "";
    if (!e.classList.contains("lqux-t")) v = String(v).replace(/\n/g, " "); // a tile title only
    String(v).split("\n").forEach(function (part, i) { if (i) e.appendChild(D.createElement("br")); e.appendChild(D.createTextNode(part)); });
  };
  /** @param {string} tag @param {string} [cls] @param {string} [key] */
  var el = function (tag, cls, key) {
    var e = D.createElement(tag);
    if (cls) e.className = cls;
    if (key) { e.setAttribute("data-lqux-t", key); put(e, tx(key)); }
    return e;
  };
  /** @param {Element|Document} root */
  var fill = function (root) {
    [].forEach.call(root.querySelectorAll("[data-lqux-t]"), function (/** @type {Element} */ e) { put(e, tx(String(e.getAttribute("data-lqux-t")))); });
    [].forEach.call(root.querySelectorAll("[data-lqux-aria]"), function (/** @type {Element} */ e) { e.setAttribute("aria-label", tx(String(e.getAttribute("data-lqux-aria")))); });
  };
  /** @param {string} name @param {any} [detail] */
  var emit = function (name, detail) { try { W.dispatchEvent(new W.CustomEvent(name, { detail: detail })); } catch (e) { /* old browser: no event */ } };

  var CSS = "#lqUxToday:empty{display:none}#lqUxToday{margin:0 0 16px}" +
    ".lqux-hub{margin:0 0 22px}.lqux-hub h2{margin:0 0 4px;font-size:1.35rem;line-height:1.3;color:inherit}.lqux-hub>p{margin:0 0 12px;color:inherit;opacity:.85;font-size:.92rem}" +
    ".lqux-tiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}@media(min-width:760px){.lqux-tiles{grid-template-columns:repeat(4,minmax(0,1fr))}}" +
    ".lqux-tile{display:grid;grid-template-columns:30px minmax(0,1fr);grid-template-rows:auto auto;column-gap:8px;row-gap:4px;align-items:center;min-height:76px;padding:12px;" +
    "border:1px solid #e3defa;border-radius:16px;background:#fff;color:#1d1a3a;font:inherit;text-align:left;cursor:pointer;box-shadow:0 2px 8px rgba(29,26,58,.06)}" +
    ".lqux-tile:hover{border-color:#b9adf3}.lqux-tile:focus-visible,.lqux-bar a:focus-visible,.lqux-sheet :focus-visible{outline:3px solid #4b36c9;outline-offset:2px}" +
    ".lqux-ic{display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:9px;background:#f1edff;font-size:1.05rem}" +
    ".lqux-t{font-weight:700;font-size:.95rem;line-height:1.25;overflow-wrap:anywhere}.lqux-s{grid-column:1/-1;font-size:.8rem;line-height:1.35;color:#5a6280}" +
    ".lqux-sheet{box-sizing:border-box;width:100%;max-width:560px;max-height:85vh;margin:auto auto 0;padding:8px 18px calc(18px + env(safe-area-inset-bottom));border:0;" +
    "border-radius:20px 20px 0 0;background:#fff;color:#1d1a3a;overflow:auto}.lqux-sheet::backdrop{background:rgba(14,20,48,.45)}" +
    ".lqux-grab{width:40px;height:4px;margin:4px auto 10px;border-radius:2px;background:#d6d1ee}" +
    ".lqux-sheet h2{display:flex;align-items:center;gap:8px;margin:0 0 2px;font-size:1.2rem}.lqux-sheet .lqux-lead{margin:0 0 10px;color:#5a6280;font-size:.9rem}" +
    ".lqux-recs{display:grid;gap:8px;margin:0 0 10px;padding:0;list-style:none}" +
    "a.lqux-rec{display:flex;flex-direction:column;min-height:48px;padding:10px 14px;border:1px solid #e3defa;border-radius:14px;color:#1d1a3a;text-decoration:none}" +
    "a.lqux-rec b{font-size:1rem}a.lqux-rec span{font-size:.84rem;color:#5a6280}a.lqux-rec:hover{border-color:#b9adf3;background:#faf9ff}" +
    ".lqux-note{margin:0 0 8px;padding:8px 12px;border-radius:12px;background:#fff7e6;color:#6b4a00;font-size:.85rem;line-height:1.45}" +
    ".lqux-fixed{margin:0 0 8px;padding:8px 12px;border-radius:12px;background:#fdeaea;color:#8a2219;font-size:.85rem;font-weight:700;line-height:1.45}" +
    ".lqux-row{display:flex;gap:10px;align-items:center;justify-content:space-between}.lqux-row a{color:#4b36c9;font-size:.9rem}" +
    ".lqux-close{min-height:44px;min-width:88px;padding:0 16px;border:1px solid #d6d1ee;border-radius:12px;background:#fff;color:#1d1a3a;font:inherit;cursor:pointer}" +
    ".lqux-sci{margin:8px 0 4px}" +
    ".lqux-more{display:block;width:100%;min-height:48px;margin:0 0 10px;border:0;border-radius:14px;background:#4b36c9;color:#fff;font:inherit;font-weight:700;cursor:pointer}" +
    ".lqux-bar{display:none}@media(max-width:759.98px){.lqux-bar{position:fixed;left:0;right:0;bottom:0;z-index:58;display:flex;box-sizing:border-box;" +
    "height:calc(60px + env(safe-area-inset-bottom));" +
    "padding:0 4px env(safe-area-inset-bottom);border-top:1px solid #e3defa;background:#fff;box-shadow:0 -2px 10px rgba(29,26,58,.08)}" +
    "body[data-lqux-bar]{padding-bottom:calc(60px + env(safe-area-inset-bottom))}" +
    "body[data-lqux-bar] .lq-readbar{bottom:calc(60px + env(safe-area-inset-bottom));padding-bottom:8px}}" +
    ".lqux-bar a{flex:1 1 0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-width:0;color:#5a6280;font-size:.72rem;line-height:1.2;text-decoration:none}" +
    ".lqux-bar a span{font-size:1.2rem;line-height:1}.lqux-bar a[aria-current=page]{color:#4b36c9;font-weight:700}" +
    "body[class*=-kiosk] .lqux-bar{display:none!important}body[class*=-kiosk][data-lqux-bar]{padding-bottom:0}" +
    "body[class*=-kiosk][data-lqux-bar] .lq-readbar{bottom:0;padding-bottom:calc(8px + env(safe-area-inset-bottom))}" +
    "@media print{.lqux-bar,.lqux-sheet,.lqux-hub{display:none!important}body[data-lqux-bar]{padding-bottom:0}}" +
    "@media(prefers-reduced-motion:no-preference){.lqux-sheet[open]{animation:lqux-up .22s ease-out}@keyframes lqux-up{from{opacity:0}to{opacity:1}}}";
  var css = function () {
    if (D.getElementById("lquxCss") || !D.head) return;
    var s = el("style"); s.id = "lquxCss"; s.textContent = CSS; D.head.appendChild(s);
  };

  /** @type {HTMLDialogElement|null} */ var sheet = null;
  /** @type {HTMLElement|null} */ var opener = null;
  /** @param {any} t */
  var openSheet = function (t) {
    if (!sheet) {
      sheet = /** @type {HTMLDialogElement} */ (el("dialog", "lqux-sheet"));
      sheet.id = "lqUxSheet"; sheet.setAttribute("aria-labelledby", "lqUxSheetH"); sheet.setAttribute("data-i18n-skip", "");
      sheet.addEventListener("close", function () { if (opener && opener.isConnected) opener.focus(); });
      sheet.addEventListener("click", function (/** @type {MouseEvent} */ e) { if (e.target === sheet) /** @type {HTMLDialogElement} */ (sheet).close(); });
      D.body.appendChild(sheet);
    }
    var s = sheet;
    s.textContent = "";
    s.setAttribute("data-topic", t.id);
    s.appendChild(el("div", "lqux-grab"));
    var h = el("h2"); h.id = "lqUxSheetH";
    var ic = el("span"); ic.setAttribute("aria-hidden", "true"); ic.textContent = t.icon;
    h.appendChild(ic); h.appendChild(el("span", "", "topic." + t.id)); s.appendChild(h);
    s.appendChild(el("p", "lqux-lead", "sheet.lead"));
    if (t.id === "health" || t.id === "decide" || t.id === "biz") s.appendChild(el("p", "lqux-note", "sheet." + t.id + ".note"));
    var ul = el("ul", "lqux-recs");
    t.recs.forEach(function (/** @type {any} */ r) {
      var li = el("li"), a = /** @type {HTMLAnchorElement} */ (el("a", "lqux-rec"));
      a.href = r.href; a.appendChild(el("b", "", r.key)); a.appendChild(el("span", "", r.key + ".why"));
      li.appendChild(a); ul.appendChild(li);
    });
    s.appendChild(ul);
    if (t.id === "biz" && W.LQUXBiz) { // S5 (lensiq-ux-biz.js) opens its guide from [data-lqux-open="biz"]; this sheet closes first
      var more = el("button", "lqux-more", "sheet.biz.more"); more.setAttribute("type", "button"); more.setAttribute("data-lqux-open", "biz");
      more.addEventListener("click", function () { opener = null; s.close(); });
      s.appendChild(more);
    }
    if (t.id === "biz") s.appendChild(el("p", "lqux-fixed", "biz.fixed"));
    var row = el("div", "lqux-row"), all = /** @type {HTMLAnchorElement} */ (el("a", "", "sheet.all"));
    all.href = "#lqUxSci";
    all.addEventListener("click", function () { s.close(); });
    var x = el("button", "lqux-close", "sheet.close"); x.setAttribute("type", "button");
    x.addEventListener("click", function () { s.close(); });
    row.appendChild(all); row.appendChild(x); s.appendChild(row);
    emit("lqux:sheet", { topic: t.id, list: ul, sheet: s });
    if (typeof s.showModal === "function") { if (!s.open) s.showModal(); } else s.setAttribute("open", "");
    var first = s.querySelector("a.lqux-rec");
    if (first) /** @type {HTMLElement} */ (first).focus();
  };

  var hub = function () {
    var body = D.querySelector(".ft-body");
    if (!body || D.getElementById("lqUxHub") || !D.querySelector(".ft-grid .ft-card")) return;
    var today = el("section", "lqux-today"); today.id = "lqUxToday"; today.setAttribute("data-lqux-aria", "today.aria"); today.setAttribute("aria-label", tx("today.aria"));
    var sec = el("section", "lqux-hub"); sec.id = "lqUxHub"; sec.setAttribute("aria-labelledby", "lqUxHubH"); sec.setAttribute("data-i18n-skip", "");
    var h = el("h2", "", "hub.h"); h.id = "lqUxHubH"; sec.appendChild(h);
    sec.appendChild(el("p", "", "hub.lead"));
    var grid = el("div", "lqux-tiles");
    TOPICS.forEach(function (t) {
      var b = el("button", "lqux-tile"); b.setAttribute("type", "button"); b.setAttribute("data-topic", t.id); b.setAttribute("aria-haspopup", "dialog");
      var ic = el("span", "lqux-ic"); ic.setAttribute("aria-hidden", "true"); ic.textContent = t.icon;
      b.appendChild(ic); b.appendChild(el("span", "lqux-t", "topic." + t.id)); b.appendChild(el("span", "lqux-s", "topic." + t.id + ".s"));
      b.addEventListener("click", function () { opener = b; openSheet(t); });
      grid.appendChild(b);
    });
    sec.appendChild(grid);
    body.insertBefore(sec, body.firstChild);
    body.insertBefore(today, sec);
    [].forEach.call(body.querySelectorAll(".pd-lead, .ft-guide"), function (/** @type {HTMLElement} */ e) { e.hidden = true; });
    var all = D.getElementById("pdAllH") || body.querySelector(".ft-grid");
    if (all && all.parentNode) {
      var sh = el("h2", "lqux-sci", "sci.h"); sh.id = "lqUxSci"; sh.setAttribute("data-i18n-skip", "");
      var sp = el("p", "lqux-sci-lead", "sci.lead"); sp.setAttribute("data-i18n-skip", "");
      all.parentNode.insertBefore(sh, all); all.parentNode.insertBefore(sp, all);
      if (all.id === "pdAllH") /** @type {HTMLElement} */ (all).hidden = true;
    }
    LQUX.hubReady = true;
    emit("lqux:hub", { today: today, hub: sec });
  };

  var bar = function () {
    var h = D.documentElement;
    if (!h || !h.classList.contains("lq-ft") || !D.body || D.getElementById("lqUxBar")) return;
    if (kiosk(location.search, W.LENSIQ_SHARED_DEVICE === true, D.body.className)) return;
    var n = el("nav", "lqux-bar"); n.id = "lqUxBar"; n.setAttribute("data-lqux-aria", "bar.aria"); n.setAttribute("aria-label", tx("bar.aria")); n.setAttribute("data-i18n-skip", "");
    var here = /(^|\/)fortune\.html$/.test(location.pathname);
    BAR.forEach(function (b) {
      var a = /** @type {HTMLAnchorElement} */ (el("a")); a.href = b.href; a.setAttribute("data-bar", b.id);
      var ic = el("span"); ic.setAttribute("aria-hidden", "true"); ic.textContent = b.icon;
      a.appendChild(ic); a.appendChild(el("b", "", "bar." + b.id));
      /** @type {HTMLElement} */ (a.lastChild).style.fontWeight = "inherit";
      if (b.id === "home" && here) a.setAttribute("aria-current", "page");
      n.appendChild(a);
    });
    D.body.appendChild(n);
    D.body.setAttribute("data-lqux-bar", "");
  };

  var start = function () {
    try {
      if (!D.body) return;
      if (!D.querySelector(".ft-body") && !(D.documentElement && D.documentElement.classList.contains("lq-ft"))) return;
      css(); hub(); bar();
      W.addEventListener("lq-lang", function () { fill(D); if (sheet && sheet.open) fill(sheet); });
      if (lang() !== "th") fill(D);
    } catch (e) { /* the UX layer must never break a page */ }
  };
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", start); else start();
})();
