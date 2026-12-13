/* lensiq-ux-result.js — one result-page frame for every science (UX round, owner entry 113, spec section 3; slot S3).
 * DISPLAY ONLY. Loaded only while the UX switch is on (window.LQUX.on(), lensiq-ux.js, slot S1, appends this file then); with
 * the switch off the file is never fetched, and if it runs anyway it returns before touching the page.
 * Around each result already on screen (the page's own result element is never changed, moved or re-written) it adds:
 *   top (just before the result):    1. symbol + heading   2. a one-paragraph summary read from the result
 *   the result itself = 3. details:  folded to a short preview by a sibling CSS rule (no attribute on the result); one button
 *                                    opens / folds it; focus moving into it opens it
 *   bottom (just after the result):  4. one advice line read from the result   5. "พลังของวันนี้" (a short positive sentence,
 *                                    <= 60 characters, one per science per day, same index in TH / EN / ZH)
 *                                    6. save / share (the page's existing share card, with the energy sentence as its first line)
 *                                    · again · other science   7. "อยากรู้ลึกกว่านี้": one related science
 *   kiosk (body.fk-kiosk or ?kiosk / ?booth): 6-7 become one "พิมพ์ฉบับย่อ" button (placeholder: it presses the page's own short
 *   print, else its print button; the QR is a later round and is not built)
 * Readings stay byte-identical: the result's markup, text, seeds and the card's own text are untouched (tests/e2e/ux-s3-result.e2e.mjs
 * compares them with the switch on and off). fortune-share.js / fortune-share-card.js keep their bytes: the energy line is added by
 * wrapping LQShare.model at run time, only while this frame is on screen for that result.
 * Crisis / calm state: the frame is hidden (CSS) and adds nothing to the card. Print: the frame is never printed.
 * All TH / EN / ZH text here is a DRAFT for the expert (docs/UX-TEXT-DRAFTS-S3.md). Pure parts are tested in Node:
 * tests/unit/ux-s3-result.test.js. */
(function (root) {
  "use strict";
  const NODE = typeof module !== "undefined" && module.exports && typeof require === "function";
  const N3 = (th, en, zh) => ({ th, en, zh });
  const langOf = l => (l === "en" || l === "zh" ? l : "th");

  /* ---------- words (DRAFT, TH / EN / ZH) ---------- */
  const L = {
    th: { frame: "สรุปผลการดู", result: "ผลการดู", summary: "สรุป", details: "รายละเอียด", open: "อ่านรายละเอียดทั้งหมด", fold: "พับรายละเอียด",
      advice: "คำแนะนำ", energy: "พลังของวันนี้", share: "บันทึก / แชร์", again: "ดูใหม่", other: "ดูศาสตร์อื่น",
      deeper: "อยากรู้ลึกกว่านี้", tryNext: "ลองดู", printShort: "พิมพ์ฉบับย่อ", soon: "เร็วๆ นี้" },
    en: { frame: "Reading summary", result: "Your reading", summary: "Summary", details: "Details", open: "Read all details", fold: "Fold details",
      advice: "Advice", energy: "Today's energy", share: "Save / share", again: "Read again", other: "Another reading",
      deeper: "Want to go deeper?", tryNext: "Try", printShort: "Print short version", soon: "Coming soon" },
    zh: { frame: "解读摘要", result: "你的解读", summary: "摘要", details: "详细内容", open: "阅读全部详情", fold: "收起详情",
      advice: "建议", energy: "今日能量", share: "保存 / 分享", again: "再看一次", other: "看其他占卜",
      deeper: "想了解更深入？", tryNext: "试试", printShort: "打印简版", soon: "即将推出" },
  };

  /* ---------- sciences: name, symbol, related science, energy pool (8 a science; index i is the same sentence in each language) ---------- */
  const SCI = {
    tarot: { name: N3("ไพ่ทาโรต์", "Tarot", "塔罗牌"), icon: "card", related: "iching", pool: N3([
      "วันนี้ฟังเสียงใจตัวเอง แล้วก้าวไปอย่างมั่นคง", "ทุกการเปลี่ยนแปลง มีบทเรียนดี ๆ ซ่อนอยู่", "ใจที่เปิดกว้าง ทำให้เห็นทางใหม่ ๆ",
      "ค่อย ๆ ทำทีละขั้น ก็ไปถึงได้", "วันนี้เหมาะกับการให้กำลังใจตัวเอง", "ความตั้งใจเล็ก ๆ วันนี้ คือก้าวสำคัญ",
      "เชื่อในจังหวะของตัวเอง ไม่ต้องรีบ", "รอยยิ้มของคุณ คือพลังที่ส่งต่อได้"], [
      "Listen to your heart today and step forward steadily.", "Every change carries a good lesson inside.", "An open mind shows you new paths.",
      "One step at a time still gets you there.", "Today is a good day to encourage yourself.", "A small intention today is a big step.",
      "Trust your own pace; there is no rush.", "Your smile is energy you can pass on."], [
      "今天倾听内心，稳稳向前。", "每一次变化，都藏着好的收获。", "敞开心胸，就能看见新的道路。", "一步一步走，也能抵达。",
      "今天适合给自己加油打气。", "今天的小小心愿，是重要的一步。", "相信自己的节奏，不必着急。", "你的笑容，是可以传递的能量。"]) },
    siamsi: { name: N3("เซียมซี", "Siam Si", "求签"), icon: "sticks", related: "tarot", pool: N3([
      "ใจสงบ ทุกอย่างก็ค่อย ๆ คลี่คลาย", "วันนี้ทำดีเล็ก ๆ แล้วใจจะเบาสบาย", "ความอดทนวันนี้ จะผลิดอกในวันหน้า",
      "เริ่มวันด้วยความขอบคุณ แล้ววันจะงดงาม", "คำพูดดี ๆ วันนี้ เปิดประตูมิตรภาพ", "ตั้งใจให้ชัด แล้วเดินไปทีละก้าว",
      "ความเมตตาต่อตัวเอง คือจุดเริ่มที่ดี", "วันนี้มีเรื่องให้ยิ้มได้เสมอ"], [
      "A calm heart lets things unfold gently.", "Do one small kindness today and feel lighter.", "Today's patience will blossom later.",
      "Start the day with thanks and it shines.", "Kind words today open doors to friendship.", "Set a clear intention, then walk step by step.",
      "Kindness to yourself is a good start.", "There is always something to smile about today."], [
      "心静下来，事情自然慢慢明朗。", "今天做一件小善事，心会更轻松。", "今天的耐心，会在日后开花。", "以感恩开始一天，这一天会很美好。",
      "今天的一句好话，能打开友谊之门。", "把心愿想清楚，再一步步前行。", "善待自己，是美好的开始。", "今天总有值得微笑的事。"]) },
    zodiac: { name: N3("12 นักษัตร", "Chinese Zodiac", "十二生肖"), icon: "wheel", related: "horoscope", pool: N3([
      "ปีนี้ของคุณ เริ่มได้ดีจากวันนี้", "พลังธาตุของคุณ พร้อมพาไปข้างหน้า", "วันนี้เหมาะกับการวางแผนเรื่องที่ตั้งใจ",
      "มิตรดี ๆ อยู่ใกล้กว่าที่คิด", "ดูแลตัวเองดี ๆ แล้ววันจะไหลลื่น", "ความขยันวันนี้ คือรากฐานของพรุ่งนี้",
      "ใจเย็นสักนิด แล้วทุกอย่างจะลงตัว", "วันนี้ลองทำสิ่งที่ชอบ ให้ใจมีพลัง"], [
      "A good year can start from today.", "Your element's energy is ready to move you on.", "Today suits planning what you care about.",
      "Good friends are closer than you think.", "Take good care of yourself and the day flows.", "Today's effort is the root of tomorrow.",
      "A little patience and things fall into place.", "Do something you love today to recharge."], [
      "美好的一年，可以从今天开始。", "你的五行能量，正准备带你向前。", "今天适合规划用心的事。", "好朋友比你想象的更近。",
      "好好照顾自己，这一天会很顺。", "今天的努力，是明天的根基。", "多一点耐心，一切都会到位。", "今天做点喜欢的事，为自己充电。"]) },
    horoscope: { name: N3("ดวงวันเดือนปีเกิด", "Birth-date Horoscope", "生辰运势"), icon: "sun", related: "bazi", pool: N3([
      "จุดแข็งในตัวคุณ พร้อมส่องประกายวันนี้", "รู้จักตัวเองมากขึ้น คือพลังที่ดีที่สุด", "วันนี้เหมาะกับการเริ่มนิสัยดี ๆ หนึ่งอย่าง",
      "ความใจดีของคุณ กลับมาหาคุณเสมอ", "ทุกวันคือโอกาสได้เติบโตอีกนิด", "วันนี้ให้เวลากับคนที่คุณรัก",
      "ความตั้งใจของคุณ มีค่ากว่าที่คิด", "หายใจลึก ๆ แล้วเริ่มวันใหม่อย่างสดใส"], [
      "Your strengths are ready to shine today.", "Knowing yourself better is your best energy.", "Today suits starting one good habit.",
      "Your kindness always finds its way back.", "Every day is a chance to grow a little.", "Give some time to the people you love today.",
      "Your effort is worth more than you think.", "Breathe deeply and start the day brightly."], [
      "你的优点，今天正准备闪耀。", "更了解自己，就是最好的能量。", "今天适合开始一个好习惯。", "你的善意，总会回到你身边。",
      "每一天都是成长一点的机会。", "今天把时间留给你爱的人。", "你的用心，比你想象的更有价值。", "深呼吸，明亮地开始新的一天。"]) },
    numbers: { name: N3("เลขมงคล", "Lucky Numbers", "吉祥数字"), icon: "digits", related: "horoscope", pool: N3([
      "ตัวเลขเป็นแค่เครื่องเตือนใจ พลังจริงอยู่ที่คุณ", "วันนี้สื่อสารด้วยใจ แล้วทุกอย่างจะง่ายขึ้น", "จัดระเบียบสิ่งเล็ก ๆ ใจก็โล่งขึ้น",
      "ความตั้งใจที่ชัด ทำให้ทุกก้าวมีความหมาย", "วันนี้ลองทักทายใครสักคนด้วยรอยยิ้ม", "ทำสิ่งที่ทำได้ให้ดีที่สุด แค่นั้นก็พอ",
      "ความมั่นใจของคุณ คือพลังที่ดีที่สุดวันนี้", "วันนี้เหมาะกับการเริ่มต้นใหม่อย่างสบายใจ"], [
      "Numbers are reminders; the real energy is you.", "Speak from the heart today and things get easier.", "Tidy one small thing and your mind feels clearer.",
      "A clear intention gives every step meaning.", "Greet someone with a smile today.", "Do your best with what you can; that is enough.",
      "Your confidence is your best energy today.", "Today suits a fresh, easy-going start."], [
      "数字只是提醒，真正的能量在你自己。", "今天用心沟通，事情会更顺利。", "整理一件小事，心会更清爽。", "目标清楚，每一步都有意义。",
      "今天用微笑问候一个人吧。", "把能做的事做好，就已足够。", "你的自信，是今天最好的能量。", "今天适合轻松地重新开始。"]) },
    iching: { name: N3("อี้จิง", "I Ching", "易经"), icon: "hexagram", related: "tarot", pool: N3([
      "เหมือนสายน้ำ ยืดหยุ่นได้ก็ไปได้ไกล", "รู้จังหวะรอ ก็รู้จังหวะก้าว", "วันนี้ความสมดุลคือกุญแจของคุณ",
      "ทุกการเปลี่ยนผ่าน พาสิ่งใหม่มาเสมอ", "ใจนิ่ง มองเห็นทางชัดขึ้น", "ความจริงใจ คือพลังที่มั่นคงที่สุด",
      "ค่อย ๆ สะสม แล้วจะเติบโตอย่างมั่นคง", "วันนี้เหมาะกับการฟังมากกว่าพูด"], [
      "Like water, flexibility carries you far.", "Knowing when to wait shows when to move.", "Balance is your key today.",
      "Every transition brings something new.", "A still mind sees the way more clearly.", "Sincerity is the steadiest energy.",
      "Build little by little and grow steadily.", "Today suits listening more than speaking."], [
      "如水般柔韧，便能行得更远。", "懂得等待，也就懂得何时前进。", "今天，平衡是你的钥匙。", "每一次转变，都会带来新事物。",
      "心静下来，路就看得更清楚。", "真诚，是最稳定的能量。", "一点一滴累积，稳稳成长。", "今天适合多听少说。"]) },
    dream: { name: N3("ทำนายฝัน", "Dream Interpretation", "解梦"), icon: "moon", related: "tarot", pool: N3([
      "ฝันคือเสียงใจ วันนี้ลองใส่ใจตัวเองอีกนิด", "ตื่นมาพร้อมใจที่สดใส แล้ววันจะดี", "วันนี้ให้ใจได้พักบ้าง แล้วจะมีแรงต่อ",
      "ภาพในฝันชวนให้มองชีวิตอย่างอ่อนโยน", "ทุกเช้าคือหน้ากระดาษใหม่ที่รอคุณ", "วันนี้เหมาะกับการเขียนสิ่งดี ๆ ที่อยากทำ",
      "ความหวังเล็ก ๆ ทำให้วันนี้มีความหมาย", "นอนหลับดี ใจก็ดี วันนี้ก็ดี"], [
      "Dreams speak for the heart; be gentle with yourself.", "Wake up with a bright heart and the day goes well.", "Let your mind rest a little today to recharge.",
      "Your dream invites you to see life gently.", "Every morning is a fresh page waiting for you.", "Today suits writing down one good thing to do.",
      "A small hope gives today its meaning.", "Good sleep, good heart, good day."], [
      "梦是心的声音，今天多关心自己一点。", "带着明亮的心醒来，这一天会很好。", "今天让心休息一下，再出发会更有力。", "梦境邀你温柔地看待生活。",
      "每个早晨都是一张等你书写的新页。", "今天适合写下一件想做的好事。", "小小的希望，让今天更有意义。", "睡得好，心情好，今天也好。"]) },
    luckycolor: { name: N3("สีเสื้อมงคล", "Lucky Colours", "幸运色"), icon: "palette", related: "zodiac", pool: N3([
      "สีที่ใส่วันนี้ ช่วยให้ใจสดใสขึ้น", "แต่งตัวในแบบที่ชอบ แล้วความมั่นใจจะตามมา", "วันนี้ให้สีสันเป็นกำลังใจเล็ก ๆ ของคุณ",
      "ใส่ใจรายละเอียดเล็ก ๆ วันนี้จะดูดีขึ้น", "ความมั่นใจคือเครื่องแต่งกายที่สวยที่สุด", "เลือกสีที่ทำให้ยิ้มได้ แล้วเริ่มวันใหม่",
      "วันนี้ลองเพิ่มสีโปรดสักชิ้น ให้ใจมีพลัง", "สีสวย ใจสบาย วันนี้ก็สดใส"], [
      "Today's colour can brighten your mood.", "Dress the way you like and confidence follows.", "Let colour be a small encouragement today.",
      "Small details make today look even better.", "Confidence is the finest thing you can wear.", "Pick a colour that makes you smile and begin.",
      "Add one favourite colour today for energy.", "Bright colours, easy heart, a bright day."], [
      "今天穿的颜色，让心情更明亮。", "穿出自己喜欢的样子，自信随之而来。", "今天让色彩成为你的小小鼓励。", "留意小细节，今天会更好看。",
      "自信是最美的穿搭。", "选一个让你微笑的颜色，开始新的一天。", "今天加一件喜欢的颜色，为自己充电。", "颜色美，心情好，今天也明亮。"]) },
  };
  /** the "go deeper" pages: science key -> page and name (a science of the table above, or a page the frame does not wrap) */
  const PAGE_OF = { tarot: "tarot.html", siamsi: "tarot.html", zodiac: "zodiac.html", horoscope: "horoscope.html", numbers: "numbers.html",
    iching: "iching.html", dream: "dream.html", luckycolor: "luckycolor.html", bazi: "bazi.html" };
  const EXTRA_NAME = { bazi: N3("แปดอักษร (八字)", "Four Pillars (BaZi)", "八字四柱") };
  /** advice when the result holds no advice line (DRAFT) */
  const ADVICE_FALLBACK = {
    luckycolor: N3("เลือกสีที่ชอบจากรายการ แล้วใส่ด้วยความมั่นใจ", "Pick a colour you like from the list and wear it with confidence.", "从列表中选一个喜欢的颜色，自信地穿上。"),
    any: N3("ลองเลือกหนึ่งข้อจากผลนี้ไปทำวันนี้", "Pick one point from this result to try today.", "从这次结果中选一点，今天就试试。"),
  };

  /** page -> the results it frames. root: the page's result element; sci: science; title: where the heading is (first match);
   *  again: the page's own "again" button; share: the page's own share button; fold: false = no folding (a short result) */
  const PAGES = {
    tarot: [{ root: "#trResult", sci: "tarot", title: "#trSynth h3, #trResTitle", again: "#trAgain", share: "#trShare" },
      { root: "#ssResult", sci: "siamsi", title: "#ssTitle", again: "#ssAgain", share: "#ssShare" }],
    zodiac: [{ root: "#zdResult", sci: "zodiac", title: "#zdResTitle", again: "#zdAgain", share: "#zdShare" }],
    horoscope: [{ root: "#hsResult", sci: "horoscope", title: "#hsResTitle", again: "#hsAgain", share: "#hsShare" }],
    numbers: [{ root: "#nmResult", sci: "numbers", title: "#nmResTitle", again: "#nmAgain", share: "#nmShare" }],
    iching: [{ root: "#icResult", sci: "iching", title: "#icResTitle", again: "#icAgain", share: "#icShare" }],
    dream: [{ root: "#drResult", sci: "dream", title: "#drResTitle", again: "#drAgain", share: "#drShare" }],
    luckycolor: [{ root: "#recBox", sci: "luckycolor", title: ".lc-rec-h", fold: false }],
  };

  /* ---------- pure parts ---------- */
  /** local calendar day YYYY-MM-DD */
  function dayKey(d) {
    d = d instanceof Date && !isNaN(+d) ? d : new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  /** FNV-1a 32-bit */
  function hash(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; }
  /** today's energy sentence: one per science per local day, the same index in every language (deterministic, no randomness) */
  function energyIndex(sci, date) { const P = SCI[sci]; return P ? hash(sci + "|" + dayKey(date)) % P.pool.th.length : -1; }
  function energy(sci, lang, date) { const P = SCI[sci]; if (!P) return ""; return P.pool[langOf(lang)][energyIndex(sci, date)]; }
  const clean = s => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
  /** shorten to n characters at a word / sentence boundary (zh: any character), with an ellipsis */
  function cutText(s, n, lang) {
    s = clean(s); if (s.length <= n) return s;
    lang = langOf(lang);
    if (lang === "zh") { const at = Math.max(s.lastIndexOf("。", n - 1), s.lastIndexOf("，", n - 1)); return (at > n * 0.6 ? s.slice(0, at) : s.slice(0, n - 1)) + "…"; }
    const at = s.lastIndexOf(" ", n - 1);
    return (at > n * 0.5 ? s.slice(0, at) : s.slice(0, n - 1)).replace(/[\s,.;:]+$/, "") + "…";
  }
  const LIMIT = { summary: { th: 240, en: 280, zh: 110 }, advice: { th: 110, en: 130, zh: 50 }, title: { th: 70, en: 80, zh: 30 } };
  function sciName(k, lang) { const S = SCI[k] || null, X = EXTRA_NAME[k] || null; return (S ? S.name : X || N3(k, k, k))[langOf(lang)]; }
  /**
   * The frame's content (pure). o = { sci, lang, title, summary, advice, date, kiosk, hasShare, hasAgain, hasPrint }.
   * actions: the buttons in order; deeper: { href, label } or null (kiosk: none; spec section 3, kiosk replaces items 6-7).
   */
  function frameModel(o) {
    o = o || {};
    const lang = langOf(o.lang), W = L[lang], S = SCI[o.sci];
    if (!S) return null;
    const kiosk = !!o.kiosk;
    const advice = clean(o.advice) ? cutText(o.advice, LIMIT.advice[lang], lang) : (ADVICE_FALLBACK[o.sci] || ADVICE_FALLBACK.any)[lang];
    const actions = kiosk ? (o.hasPrint ? ["printShort"] : [])
      : [].concat(o.hasShare ? ["share"] : [], o.hasAgain ? ["again"] : [], ["other"]);
    const rel = S.related;
    return {
      sci: o.sci, lang, kiosk, icon: S.icon,
      kicker: W.result + " · " + S.name[lang],
      title: cutText(o.title || S.name[lang], LIMIT.title[lang], lang),
      summary: cutText(o.summary || "", LIMIT.summary[lang], lang),
      advice, energy: energy(o.sci, lang, o.date), energyLabel: W.energy,
      actions,
      deeper: kiosk ? null : { href: PAGE_OF[rel], label: W.tryNext + " " + sciName(rel, lang), science: rel },
      words: W,
    };
  }
  /** the card's model with the energy sentence as its first line (fortune-share.js cardModel shape; its other parts unchanged) */
  function withEnergy(m, line) {
    if (!m || !line || !Array.isArray(m.lines) || m.lines[0] === line) return m;
    const lines = [line].concat(m.lines);
    const text = [m.title, m.dateText].concat(m.names || [], lines, m.birthLine ? [m.birthLine] : [], [m.help, m.disclaimer, m.link]).filter(Boolean).join("\n");
    return Object.assign({}, m, { lines, text, energy: line });
  }

  /* ---------- symbols (our own simple drawings, inline SVG, decorative) ---------- */
  const SVG = {
    card: '<rect x="14" y="6" width="36" height="52" rx="5"/><path d="M32 18l3.5 8 8.5.7-6.5 5.6 2 8.3L32 36l-7.5 4.6 2-8.3-6.5-5.6 8.5-.7z"/>',
    sticks: '<path d="M18 30h28l-4 26H22z"/><path d="M24 30l-4-22M30 30l-1-24M35 30l3-23M40 30l6-20"/>',
    wheel: '<circle cx="32" cy="32" r="24"/><circle cx="32" cy="32" r="9"/>' +
      Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6, c = Math.cos(a), s = Math.sin(a); return '<path d="M' + (32 + 12 * c).toFixed(1) + " " + (32 + 12 * s).toFixed(1) + "L" + (32 + 22 * c).toFixed(1) + " " + (32 + 22 * s).toFixed(1) + '"/>'; }).join(""),
    sun: '<circle cx="32" cy="32" r="11"/>' + Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4, c = Math.cos(a), s = Math.sin(a); return '<path d="M' + (32 + 17 * c).toFixed(1) + " " + (32 + 17 * s).toFixed(1) + "L" + (32 + 25 * c).toFixed(1) + " " + (32 + 25 * s).toFixed(1) + '"/>'; }).join(""),
    digits: '<rect x="8" y="12" width="48" height="40" rx="8"/><path d="M20 26l4-3v18M34 25c2-3 9-3 9 2 0 4-9 8-9 14h10"/>',
    hexagram: '<path d="M14 12h36M14 22h15M35 22h15M14 32h36M14 42h15M35 42h15M14 52h36"/>',
    moon: '<path d="M40 10a22 22 0 1 0 14 34A18 18 0 0 1 40 10z"/><path d="M14 14l1.5 3 3 1.5-3 1.5-1.5 3-1.5-3-3-1.5 3-1.5z"/>',
    palette: '<path d="M32 8C18 8 8 18 8 31s10 25 22 25c4 0 5-3 3-6s0-6 4-6h6c8 0 13-5 13-12C56 18 45 8 32 8z"/><circle cx="20" cy="30" r="3.5"/><circle cx="26" cy="19" r="3.5"/><circle cx="38" cy="18" r="3.5"/><circle cx="46" cy="28" r="3.5"/>',
  };
  const svgOf = k => '<svg viewBox="0 0 64 64" width="56" height="56" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">' + (SVG[k] || SVG.card) + "</svg>";

  const api = { L, SCI, PAGES, PAGE_OF, ADVICE_FALLBACK, LIMIT, dayKey, hash, energyIndex, energy, cutText, frameModel, withEnergy, sciName, svgOf };

  /* ================================ browser ================================ */
  if (NODE && !root.document) { module.exports = api; return; }
  // the switch: nothing at all happens unless LQUX says on (the file is not even fetched then; this is the second guard)
  const UX = root.LQUX;
  let isOn = false; try { isOn = !!(UX && typeof UX.on === "function" && UX.on()); } catch (e) { isOn = false; }
  if (!isOn || root.LQUXResult) return;
  root.LQUXResult = api;
  const doc = root.document;
  const page = (root.location.pathname.split("/").pop() || "index.html").replace(/\.html?$/, "") || "index";
  const CONF = PAGES[page];
  if (!CONF) return;
  const on = () => { try { return !!(root.LQUX && root.LQUX.on()); } catch (e) { return false; } };
  const lang = () => { try { const l = root.LQI18N && root.LQI18N.lang; if (l) return langOf(l); } catch (e) { /* none */ } return langOf(String(doc.documentElement.lang || "th").slice(0, 2)); };
  const kiosk = () => !!(doc.body && doc.body.classList.contains("fk-kiosk")) || /[?&](?:kiosk|booth)(?:[=&#]|$)/.test(root.location.search);
  const crisis = () => { const e = doc.documentElement; return e.getAttribute("data-lq-crisis") === "1" || e.hasAttribute("data-lq-calm"); };
  const q = (s, r) => { try { return (r || doc).querySelector(s); } catch (e) { return null; } };
  const vis = e => { if (!e || !e.isConnected) return false; for (let a = e; a; a = a.parentElement) { if (a.hidden) return false; const c = root.getComputedStyle(a); if (c.display === "none" || c.visibility === "hidden") return false; } return true; };
  const txt = e => clean(e ? e.textContent : "");
  const noLabel = e => { if (!e) return ""; const c = e.cloneNode(true); const b = c.querySelector("b, strong"); if (b && c.firstElementChild === b) b.remove(); return clean(c.textContent); };

  /* what the result says (read only) */
  function summaryOf(r, el) {
    if (r.sci === "luckycolor") return [...el.querySelectorAll(".lc-rec-row .lc-rec-t")].slice(0, 2).map(noLabel).filter(Boolean).join(" · ") || txt(el);
    for (const s of ['.fa-section[data-section="overview"] .lq-gist', ".lq-gist", ".fa-summary li"]) { const e = q(s, el); const t = s === ".fa-summary li" ? noLabel(e) : txt(e); if (t.length >= 8) return t; }
    for (const s of ["#ssMeaning", "#ssVerse"]) { const e = r.sci === "siamsi" ? q(s, el) : null; if (txt(e).length >= 8) return txt(e); }
    for (const e of el.querySelectorAll("p")) { const t = txt(e); if (t.length >= 20 && !e.classList.contains("lq-disc-mini")) return t; }
    return "";
  }
  function adviceOf(r, el) {
    const li = el.querySelectorAll(".fa-summary li");
    if (li.length > 1) { const t = noLabel(li[li.length - 1]); if (t.length >= 8) return t; }
    const a = txt(q('.fa-section[data-section="advice"] .lq-gist', el)); if (a.length >= 8) return a;
    return "";
  }
  function titleOf(r, el) {
    for (const s of String(r.title || "").split(",")) { const e = q(s.trim()); if (e && el.contains(e) && txt(e)) return txt(e); }
    return txt(q("h2", el));
  }
  /** the page's own control for this result (fortune-share.js marks its buttons with data-lq-sp-for) */
  const ownShare = r => q('[data-lq-sp="share"][data-lq-sp-for="' + r.root + '"]:not([data-lq-sp-off])') || (r.share ? q(r.share) : null);
  const ownPrint = r => q('[data-lq-sp="print-short"][data-lq-sp-for="' + r.root + '"]:not([data-lq-sp-off])') || q('[data-lq-sp="print"][data-lq-sp-for="' + r.root + '"]:not([data-lq-sp-off])');

  /* ---------- styles ---------- */
  const CSS =
    ".lqux-res{--lqux-ink:#1d1a3a;--lqux-soft:#5b5880;--lqux-bg:#fff;--lqux-line:rgba(103,79,242,.22);--lqux-accent:#5b3fd6;--lqux-energy:#fff7e0;" +
    "color:var(--lqux-ink);font-size:1rem;line-height:1.6;box-sizing:border-box;margin:0 0 .9rem}" +
    ".lqux-res[hidden],.lqux-res [hidden]{display:none!important}" +
    "html[data-lq-crisis] .lqux-res,html[data-lq-calm] .lqux-res{display:none!important}" +
    ".lqux-top{display:grid;grid-template-columns:auto 1fr;gap:.4rem .9rem;align-items:center;background:var(--lqux-bg);border:1px solid var(--lqux-line);border-radius:18px;padding:1rem}" +
    ".lqux-ill{grid-row:span 2;width:64px;height:64px;border-radius:16px;display:grid;place-items:center;color:var(--lqux-accent);background:rgba(103,79,242,.08)}" +
    ".lqux-kick{margin:0;font-size:.82rem;color:var(--lqux-soft);letter-spacing:.01em}" +
    ".lqux-title{margin:0;font-size:1.25rem;line-height:1.35}" +
    ".lqux-sum{grid-column:1/-1;margin:.3rem 0 0}" +
    ".lqux-sum b{display:block;font-size:.82rem;color:var(--lqux-soft);font-weight:600}" +
    // 3. details: the result right after the top part is folded to a preview while the top part says so (no attribute on the result)
    "html:not([data-lq-crisis]):not([data-lq-calm]) .lqux-top[data-fold=\"1\"]+*{max-height:20rem;overflow:hidden;" +
    "-webkit-mask-image:linear-gradient(#000 65%,transparent);mask-image:linear-gradient(#000 65%,transparent)}" +
    ".lqux-bot{display:grid;gap:.7rem;margin-top:.6rem}" +
    ".lqux-fold{justify-self:center}" +
    ".lqux-adv{display:flex;gap:.55rem;align-items:flex-start;margin:0;padding:.7rem .9rem;border-radius:14px;background:rgba(103,79,242,.06);border:1px solid var(--lqux-line)}" +
    ".lqux-adv svg{flex:none;margin-top:.2rem;color:var(--lqux-accent)}.lqux-adv b{font-weight:600;margin-right:.35em}" +
    ".lqux-energy{margin:0;padding:1rem;border-radius:18px;background:var(--lqux-energy);border:1px solid rgba(214,160,40,.45);text-align:center}" +
    ".lqux-energy b{display:block;font-size:.85rem;color:#8a5a00;font-weight:600;margin-bottom:.2rem}" +
    ".lqux-energy span{display:block;font-size:1.12rem;font-weight:600;line-height:1.45}" +
    ".lqux-acts{display:grid;grid-template-columns:1fr 1fr;gap:.55rem}.lqux-acts>:first-child,.lqux-acts>:nth-child(2):last-child{grid-column:1/-1}" +
    ".lqux-acts .btn,.lqux-fold{min-height:44px}" +
    ".lqux-deep{margin:0;padding:.75rem .9rem;border-radius:14px;border:1px dashed var(--lqux-line);display:flex;flex-wrap:wrap;gap:.3rem .6rem;align-items:center;justify-content:space-between}" +
    ".lqux-deep b{font-weight:600}.lqux-deep a{min-height:44px;display:inline-flex;align-items:center;font-weight:600;color:var(--lqux-accent)}" +
    ".lqux-res :focus-visible{outline:3px solid var(--lqux-accent);outline-offset:2px}" +
    "@media (prefers-reduced-motion:no-preference){.lqux-res{animation:lqux-in .35s ease-out}@keyframes lqux-in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}}" +
    "@media (prefers-color-scheme:dark){.lqux-res{--lqux-ink:#eef1ff;--lqux-soft:#b8b5d8;--lqux-bg:#161b36;--lqux-line:rgba(185,171,255,.28);--lqux-accent:#b9abff;--lqux-energy:#2a2440}.lqux-energy b{color:#f3c969}}" +
    "@media print{.lqux-res{display:none!important}.lqux-top+*{max-height:none!important;overflow:visible!important;-webkit-mask-image:none!important;mask-image:none!important}}";
  function ensureStyle() {
    if (doc.getElementById("lqux-res-style") || !doc.head) return;
    const s = doc.createElement("style"); s.id = "lqux-res-style"; s.textContent = CSS; doc.head.appendChild(s);
  }

  /* ---------- build ---------- */
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const ICON_TIP = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z"/></svg>';
  const state = new Map(); // root selector -> { top, bot, key, fold }
  function render(r, el) {
    const m = frameModel({ sci: r.sci, lang: lang(), title: titleOf(r, el), summary: summaryOf(r, el), advice: adviceOf(r, el), date: new Date(),
      kiosk: kiosk(), hasShare: !!ownShare(r), hasAgain: !!(r.again && q(r.again)), hasPrint: !!ownPrint(r) });
    if (!m) return;
    const key = JSON.stringify(m);
    let st = state.get(r.root);
    const fresh = !st;
    if (!st) {
      st = { top: doc.createElement("section"), bot: doc.createElement("div"), key: "", fold: r.fold !== false, text: "" };
      st.top.className = "lqux-res lqux-top"; st.bot.className = "lqux-res lqux-bot";
      for (const e of [st.top, st.bot]) { e.setAttribute("data-lqux-for", r.root); e.setAttribute("data-lq-no-print", ""); }
      st.top.setAttribute("aria-label", m.words.frame);
      st.bot.addEventListener("click", ev => act(r, ev));
      // keyboard focus moving into the folded result opens it (not the page's own focus on its heading, tabindex -1)
      el.addEventListener("focusin", ev => {
        const s = state.get(r.root), f = /** @type {any} */ (ev.target);
        if (f && f.getAttribute && f.getAttribute("tabindex") === "-1") return;
        if (s && s.fold && s.top.getAttribute("data-fold") === "1") setFold(r, false);
      });
      state.set(r.root, st);
    }
    // a new reading folds again
    const t = txt(el); if (!fresh && t !== st.text && r.fold !== false) st.fold = true;
    st.text = t;
    if (el.previousElementSibling !== st.top) el.before(st.top);
    const after = (() => { let a = el; for (let n = el.nextElementSibling; n && n.matches('[data-lq-sp-bar][data-lq-sp-for="' + r.root + '"]'); n = n.nextElementSibling) a = n; return a; })();
    if (after.nextElementSibling !== st.bot) after.after(st.bot);
    st.top.hidden = false; st.bot.hidden = false;
    if (key !== st.key) {
      st.key = key;
      st.top.setAttribute("aria-label", m.words.frame);
      st.top.innerHTML = '<div class="lqux-ill">' + svgOf(m.icon) + '</div><p class="lqux-kick">' + esc(m.kicker) + '</p><h2 class="lqux-title">' + esc(m.title) + "</h2>" +
        (m.summary ? '<p class="lqux-sum"><b>' + esc(m.words.summary) + "</b>" + esc(m.summary) + "</p>" : "");
      const btn = (k, label, cls) => '<button type="button" class="btn ' + cls + ' big" data-lqux-act="' + k + '">' + esc(label) + "</button>";
      const acts = m.actions.map((k, i) => k === "share" ? btn("share", m.words.share, "primary") : k === "again" ? btn("again", m.words.again, "ghost")
        : k === "printShort" ? btn("printShort", m.words.printShort, "primary") : '<a class="btn ghost big" data-lqux-act="other" href="fortune.html">' + esc(m.words.other) + "</a>").join("");
      st.bot.innerHTML = (r.fold !== false ? '<button type="button" class="btn ghost lqux-fold" data-lqux-act="fold" aria-controls="' + esc(el.id || "") + '"></button>' : "") +
        '<p class="lqux-adv">' + ICON_TIP + "<span><b>" + esc(m.words.advice) + "</b>" + esc(m.advice) + "</span></p>" +
        '<p class="lqux-energy" data-lqux-energy><b>' + esc(m.energyLabel) + "</b><span>" + esc(m.energy) + "</span></p>" +
        (acts ? '<div class="lqux-acts">' + acts + "</div>" : "") +
        (m.deeper ? '<p class="lqux-deep"><b>' + esc(m.words.deeper) + '</b><a href="' + esc(m.deeper.href) + '" data-lqux-act="deeper">' + esc(m.deeper.label) + " →</a></p>" : "");
    }
    setFold(r, st.fold);
  }
  function setFold(r, v) {
    const st = state.get(r.root); if (!st) return;
    st.fold = !!v && r.fold !== false;
    if (st.fold) st.top.setAttribute("data-fold", "1"); else st.top.removeAttribute("data-fold");
    const b = st.bot.querySelector('[data-lqux-act="fold"]');
    if (b) { const W = L[lang()]; b.textContent = st.fold ? W.open : W.fold; b.setAttribute("aria-expanded", st.fold ? "false" : "true"); }
  }
  function hide(r) { const st = state.get(r.root); if (st) { st.top.hidden = true; st.bot.hidden = true; st.top.removeAttribute("data-fold"); } }
  function act(r, ev) {
    const t = ev.target && ev.target.closest ? ev.target.closest("[data-lqux-act]") : null; if (!t) return;
    const k = t.getAttribute("data-lqux-act");
    if (k === "fold") { const st = state.get(r.root); setFold(r, !(st && st.fold)); return; }
    if (k === "share") { const b = ownShare(r); if (b) b.click(); return; }
    if (k === "printShort") { const b = ownPrint(r); if (b) b.click(); return; }
    if (k === "again") { const b = r.again ? q(r.again) : null; if (b) b.click(); return; }
    // "other" / "deeper" are plain links
  }

  /* ---------- the share card: + the energy sentence (fortune-share.js model wrapped at run time; its file is unchanged) ---------- */
  let wrapped = null;
  function wrapShare() {
    const S = root.LQShare;
    if (!S || typeof S.model !== "function" || wrapped === S) return;
    wrapped = S;
    const orig = S.model;
    S.model = function (r, inc) {
      const m = orig.apply(this, arguments);
      try {
        const c = r && CONF.find(x => x.root === r.root), st = c && state.get(c.root);
        if (!c || !st || st.top.hidden || !on() || crisis()) return m;
        const W = L[langOf(m.lang)];
        return withEnergy(m, W.energy + " · " + energy(c.sci, m.lang, new Date()));
      } catch (e) { return m; }
    };
  }

  /* ---------- watch ---------- */
  function sync() {
    if (!on()) { for (const r of CONF) hide(r); return; }
    wrapShare();
    for (const r of CONF) {
      const el = q(r.root);
      if (!el || !vis(el) || crisis() || txt(el).length < 8) { hide(r); continue; }
      render(r, el);
    }
  }
  let due = 0;
  const later = () => { if (due) return; due = root.setTimeout(() => { due = 0; try { sync(); } catch (e) { /* the page keeps working */ } }, 120); };
  function start() {
    ensureStyle(); sync();
    const mine = n => { for (let a = n && (n.nodeType === 1 ? n : n.parentElement); a; a = a.parentElement) if (a.classList && a.classList.contains("lqux-res")) return true; return false; };
    try {
      new root.MutationObserver(list => { if (list.some(x => !mine(x.target))) later(); })
        .observe(doc.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["hidden", "class"] });
      new root.MutationObserver(later).observe(doc.documentElement, { attributes: true, attributeFilter: ["data-lq-crisis", "data-lq-calm", "lang"] });
    } catch (e) { /* old browser */ }
    root.addEventListener("lq-lang", later);
    root.addEventListener("lq-crisis", later);
  }
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", start); else start();
})(typeof window !== "undefined" ? window : globalThis);
