/* lensiq-ux-biz.js: the business / investment GUIDANCE topic of the UX round (owner entry 113, spec section 5, slot S5).
   Guidance and cautions only, never a prediction: no ticker, coin, gold, price, amount, market direction or buy / sell wording,
   and a permanent fixed line "not financial advice" in TH / EN / ZH. Every display string lives in DATA below (fixed pools)
   and is a DRAFT for the expert (docs/UX-TEXT-DRAFTS.md, section "S5 business"; tests/unit/ux-s5-biz.test.js).
   The phase of the period (prepare / review / act / rest) is NOT astrology of this file: it is the relation zodiac.js already
   computes (Zodiac.relation) between the birth animal and the branch of the Chinese solar month of the present instant
   (fortune-period.js LQPeriod.solarMonth, the period layer of the fortune pages), grouped exactly as zodiac.js groups its years
   (full clash / co-clash / harmony-trine / neutral). generate() is a pure function: same animal + same period = same text.
   Inert unless window.LQUX.on() (lensiq-ux.js, slot S1): open() then adds no DOM and loads nothing. No page loads this file
   statically; the hub loads it lazily when the switch is on. Worked out on the device; nothing is sent or saved. */
(function (root) {
  "use strict";
  var T = function (th, en, zh) { return { th: th, en: en, zh: zh }; };
  var PHASES = ["prepare", "review", "act", "rest"];
  /* zodiac.js year groups (renderChong): good = harmony / trine, neutral, co-clash = same / harm / punish / break, full = clash */
  var REL_PHASE = { harmony: "act", trine: "act", neutral: "prepare", same: "review", harm: "review", punish: "review", "break": "review", clash: "rest" };
  var CHECK = ["cash", "contract", "partner", "risk", "timing"];
  /* lazy dependencies, with the ?v the fortune pages use (one ?v per script; the unit test compares with zodiac.html) */
  var DEPS = { zodiac: "zodiac.js?v=20", period: "fortune-period.js?v=6" };

  /* ---------- fixed pools (all DRAFT, expert review needed) ---------- */
  var DATA = {
    fixed: T("ไม่ใช่คำแนะนำทางการเงิน การลงทุนมีความเสี่ยง ควรปรึกษาผู้เชี่ยวชาญ",
      "Not financial advice. Investing involves risk; please consult a qualified professional.",
      "这不是理财建议。投资有风险，请咨询专业人士。"),
    ui: {
      title: T("ธุรกิจ-การลงทุน (แนวทาง)", "Business & investing (guidance)", "事业与投资（参考方向）"),
      sub: T("แนวทางพิจารณาตามช่วงเวลา ใช้ประกอบการคิดก่อนตัดสินใจ", "Points to weigh for this period, to help you think before you decide.",
        "按当前时段整理的考虑要点，供你在做决定前参考。"),
      pick: T("ปีนักษัตรของคุณ", "Your animal sign", "你的生肖"),
      pickNone: T("เลือกปีนักษัตร", "Choose your animal sign", "请选择生肖"),
      pickHint: T("ถ้าเกิดช่วงต้นปีก่อนตรุษจีน ให้เลือกนักษัตรของปีก่อนหน้า",
        "If you were born early in the year before Chinese New Year, choose the previous year's animal.", "如果你在农历新年前出生，请选择前一年的生肖。"),
      show: T("ดูแนวทาง", "Show guidance", "查看参考方向"),
      needPick: T("กรุณาเลือกปีนักษัตรก่อน", "Please choose your animal sign first.", "请先选择生肖。"),
      loading: T("กำลังเตรียม…", "Preparing…", "正在准备…"),
      phaseNow: T("ช่วงนี้เหมาะกับ", "This period suits", "这段时间适合"),
      stripLabel: T("สี่ช่วง: เตรียม ทบทวน ลงมือ พัก", "Four modes: prepare, review, act, rest", "四种状态：准备、复盘、行动、休整"),
      checkTitle: T("สิ่งที่ควรพิจารณา", "Things to consider", "需要考虑的事"),
      checkHint: T("ติ๊กได้เพื่อช่วยคิด ไม่มีการบันทึก", "Tick items as you think them through; nothing is saved.", "可以逐项勾选帮助思考，不会保存。"),
      cautionTitle: T("สิ่งที่ควรระวัง", "Things to be careful about", "需要留意的事"),
      mapNote: T("จัดช่วงจากความสัมพันธ์ของนักษัตรเดือนนี้กับนักษัตรของคุณ: ประสาน = ลงมือ · ปกติ = เตรียม · ชงร่วม = ทบทวน · ชงเต็ม = พัก",
        "The mode comes from how this month's animal relates to yours: harmony = act · neutral = prepare · partial clash = review · full clash = rest.",
        "状态依据本月地支与你生肖的关系：相合 = 行动 · 平 = 准备 · 同属相或刑害破 = 复盘 · 相冲 = 休整。"),
      privacy: T("คำนวณในเครื่องนี้ ไม่ส่งและไม่บันทึกข้อมูล", "Worked out on this device; nothing is sent or saved.", "在本机计算，不发送也不保存。"),
      close: T("ปิด", "Close", "关闭"),
      noPhase: T("ยังบอกช่วงไม่ได้ ลองเลือกปีนักษัตรอีกครั้ง", "The mode could not be worked out; please choose your animal sign again.", "暂时无法判断状态，请重新选择生肖。"),
    },
    phase: {
      prepare: { name: T("เตรียม", "Prepare", "准备"), title: T("ช่วงเตรียมตัว", "A time to prepare", "准备期"), lead: [
        T("ช่วงนี้เหมาะกับการเก็บข้อมูลและวางแผนให้รอบด้านก่อนลงมือ", "This period suits gathering information and planning carefully before you start.",
          "这段时间适合收集信息、周全计划，再开始行动。"),
        T("ช่วงนี้เหมาะกับการเตรียมความพร้อม ทั้งตัวเลขในมือ เอกสาร และคนที่จะทำงานด้วย",
          "This period suits getting ready: your figures, your paperwork and the people you will work with.", "这段时间适合做好准备：手头的数字、文件，以及合作的人。")] },
      review: { name: T("ทบทวน", "Review", "复盘"), title: T("ช่วงทบทวน", "A time to review", "复盘期"), lead: [
        T("ช่วงนี้เหมาะกับการทบทวนแผนเดิมและตรวจสิ่งที่ตกลงไว้อีกครั้งก่อนขยับต่อ",
          "This period suits going back over your plan and re-checking what was agreed before moving on.", "这段时间适合回头检视原有计划，再次核对已约定的事项，然后再往前走。"),
        T("ช่วงนี้เหมาะกับการถอยออกมาดูภาพรวม แก้จุดที่ยังไม่ลงตัว แล้วค่อยเดินต่อ",
          "This period suits stepping back to see the whole picture and fixing what is still unsettled before you continue.",
          "这段时间适合退一步看全局，把还没理顺的地方处理好，再继续前进。")] },
      act: { name: T("ลงมือ", "Act", "行动"), title: T("ช่วงลงมือ", "A time to act", "行动期"), lead: [
        T("ช่วงนี้เหมาะกับการเริ่มทำสิ่งที่เตรียมไว้แล้ว โดยยังอยู่ในกรอบที่ตั้งไว้",
          "This period suits starting what you have already prepared, while staying within the limits you set.", "这段时间适合开始推进已经准备好的事，同时守住自己设定的界限。"),
        T("ช่วงนี้เหมาะกับการเดินหน้าเรื่องที่วางแผนรอบคอบแล้ว ทีละขั้น และตรวจผลเป็นระยะ",
          "This period suits moving ahead, step by step, with plans you have thought through, checking progress as you go.",
          "这段时间适合一步一步推进考虑周全的计划，并定期检查进展。")] },
      rest: { name: T("พัก", "Rest", "休整"), title: T("ช่วงพัก", "A time to rest", "休整期"), lead: [
        T("ช่วงนี้เหมาะกับการพักเรื่องใหญ่ไว้ก่อน และดูแลสิ่งที่มีอยู่ให้มั่นคง",
          "This period suits putting big moves on hold and keeping what you already have steady.", "这段时间适合先把大动作放一放，稳住已有的一切。"),
        T("ช่วงนี้เหมาะกับการชะลอ ไม่เร่งตัดสินใจเรื่องสำคัญ และให้เวลากับการคิดทบทวน",
          "This period suits slowing down, not rushing important decisions, and giving yourself time to think.",
          "这段时间适合放慢节奏，不急于做重要决定，给自己留出思考的时间。")] },
    },
    check: {
      cash: { label: T("กระแสเงินสด", "Cash flow", "现金流"),
        q: T("เงินหมุนเวียนพอสำหรับค่าใช้จ่ายจำเป็นหลายเดือนหรือไม่ แม้รายรับจะมาช้ากว่าที่คิด",
          "Is there enough cash for several months of essential costs, even if income arrives later than expected?",
          "即使收入比预期来得晚，手头资金是否足够支付几个月的必要开支？"),
        note: {
          prepare: T("ทำรายรับรายจ่ายให้เห็นภาพชัดก่อนเริ่ม", "Write down income and costs clearly before you begin.", "开始之前，把收支清楚地列出来。"),
          review: T("ตรวจว่ารายจ่ายจริงตรงกับที่วางแผนไว้หรือไม่", "Check whether actual spending matches the plan.", "核对实际支出是否与计划一致。"),
          act: T("กันเงินสำรองไว้แยกก่อนใช้เงินก้อนใหม่", "Set reserves aside before committing new money.", "动用新资金前，先把备用金单独留出来。"),
          rest: T("รักษาเงินสำรองไว้ ไม่ดึงมาใช้กับเรื่องใหม่", "Keep your reserves intact rather than using them for something new.", "守住备用金，不挪去做新的事。") } },
      contract: { label: T("สัญญา", "Contracts", "合同"),
        q: T("อ่านเงื่อนไขครบทุกข้อหรือยัง โดยเฉพาะค่าปรับ การยกเลิก และภาระผูกพัน",
          "Have you read every term, especially penalties, cancellation and long-term obligations?", "每一条条款都读过了吗？尤其是违约责任、解约方式和长期义务。"),
        note: {
          prepare: T("รวบรวมเอกสารและข้อสงสัยไว้ถามให้ชัดก่อนเซ็น", "Collect the documents and list your questions before signing.", "签字前整理好文件，把疑问列出来问清楚。"),
          review: T("อ่านสัญญาเดิมอีกรอบ ดูวันครบกำหนดและเงื่อนไขต่ออายุ", "Reread existing contracts and note end dates and renewal terms.", "重读现有合同，留意到期时间和续约条件。"),
          act: T("ให้ทุกข้อตกลงเป็นลายลักษณ์อักษร และเก็บสำเนาไว้", "Put every agreement in writing and keep a copy.", "所有约定都要落在书面上，并保留副本。"),
          rest: T("ชะลอการเซ็นข้อผูกมัดระยะยาวไว้ก่อน", "Hold off on signing long-term commitments for now.", "暂缓签署长期性的约定。") } },
      partner: { label: T("คู่ค้า", "Counterparties", "合作方"),
        q: T("รู้จักคู่ค้าดีพอหรือยัง ทั้งประวัติการทำงาน และสิ่งที่ตกลงกันไว้",
          "Do you know the other party well enough, including their track record and what you agreed?", "你对合作方够了解吗？包括过往做事的情况和双方的约定。"),
        note: {
          prepare: T("หาข้อมูลคู่ค้าจากหลายแหล่ง ไม่ฟังจากฝ่ายเดียว", "Learn about the other party from several sources, not just one side.", "从多个渠道了解合作方，不只听一面之词。"),
          review: T("คุยกับคู่ค้าเพื่อเคลียร์เรื่องที่ยังค้างอยู่", "Talk with the other party to clear up anything still open.", "和合作方沟通，把悬而未决的事讲清楚。"),
          act: T("แบ่งหน้าที่และความรับผิดชอบให้ชัดตั้งแต่ต้น", "Agree clearly on who does what from the start.", "一开始就把分工和责任讲清楚。"),
          rest: T("รักษาความสัมพันธ์เดิมไว้ ยังไม่ต้องรีบเพิ่มคู่ค้าใหม่", "Look after existing relationships; there is no need to rush into new ones.",
            "维护好现有的合作关系，不必急着增加新的合作方。") } },
      risk: { label: T("ความเสี่ยงที่รับได้", "Acceptable risk", "可承受的风险"),
        q: T("ถ้าผลไม่เป็นอย่างที่หวัง ส่วนที่เสียไปจะกระทบชีวิตประจำวันหรือไม่", "If things do not go as hoped, would the loss affect your everyday life?",
          "如果结果不如预期，损失会影响日常生活吗？"),
        note: {
          prepare: T("ตั้งเพดานไว้ล่วงหน้าว่ารับความเสียหายได้แค่ไหน", "Decide in advance how much loss you could live with.", "事先定好自己最多能承受多少损失。"),
          review: T("ทบทวนว่าความเสี่ยงตอนนี้ยังอยู่ในระดับที่ตั้งไว้หรือไม่", "Check whether the current risk is still within the level you set.", "检查目前的风险是否仍在自己设定的范围内。"),
          act: T("ลงมือในขนาดที่เสียได้ ไม่ทุ่มทั้งหมดในครั้งเดียว", "Act at a size you can afford to lose; do not put everything in at once.", "按能承受损失的规模分步行动，别一次用尽所有资源。"),
          rest: T("ลดภาระที่ไม่จำเป็น และไม่เพิ่มความเสี่ยงใหม่", "Cut unnecessary burdens and avoid taking on new risk.", "减少不必要的负担，不增加新的风险。") } },
      timing: { label: T("เวลาตัดสินใจ", "Decision timing", "决定的时机"),
        q: T("มีเวลาคิดพอหรือไม่ ไม่ถูกเร่งให้ตอบทันที และได้ปรึกษาคนที่ไว้ใจแล้ว",
          "Do you have enough time to think, without being pushed to answer at once, and have you talked to someone you trust?",
          "你有足够的时间考虑吗？没有被催着马上答复，也已经和信任的人商量过？"),
        note: {
          prepare: T("กำหนดวันตัดสินใจไว้ล่วงหน้า เพื่อไม่ให้เตรียมนานเกินไป", "Set a decision date in advance so preparation does not drag on.", "提前定好做决定的日子，避免准备拖得太久。"),
          review: T("เลื่อนการตัดสินใจใหม่ออกไปจนกว่าเรื่องเดิมจะลงตัว", "Put new decisions off until existing matters are settled.", "等原有的事情理顺后再做新的决定。"),
          act: T("ตัดสินใจตามกรอบเวลาที่ตั้งไว้ ไม่เร่งเพราะแรงกดดัน", "Decide within the time frame you set, not faster because of pressure.", "按自己定的时间表做决定，不因压力而仓促。"),
          rest: T("ถ้าไม่จำเป็นต้องตัดสินใจตอนนี้ ให้รอจนพร้อมกว่านี้", "If a decision is not needed now, wait until you are more ready.", "如果现在不是非决定不可，就等更有把握时再说。") } },
    },
    caution: {
      prepare: [
        T("ระวังการเตรียมนานจนไม่มีกำหนดตัดสินใจ", "Be careful not to prepare for so long that no decision is ever made.", "留意不要准备太久而迟迟不做决定。"),
        T("ระวังการเชื่อข้อมูลจากแหล่งเดียว", "Be careful about relying on a single source of information.", "留意不要只相信单一来源的信息。")],
      review: [
        T("ระวังการรับภาระใหม่ระหว่างที่แผนเดิมยังไม่ลงตัว", "Be careful about taking on new commitments while the current plan is still unsettled.",
          "原有计划还没理顺时，留意不要再增加新的负担。"),
        T("ระวังการแก้ปัญหาด้วยอารมณ์ ควรรอให้ใจนิ่งก่อน", "Be careful about fixing problems in the heat of the moment; wait until you are calm.",
          "留意不要带着情绪处理问题，先让自己冷静下来。")],
      act: [
        T("ระวังความมั่นใจที่มากเกินไปจนลืมแผนสำรอง", "Be careful that confidence does not make you forget a back-up plan.", "留意不要因为过于自信而忘了备用方案。"),
        T("ระวังการขยายเกินกรอบที่ตั้งไว้ตั้งแต่ต้น", "Be careful about growing beyond the limits you set at the start.", "留意不要超出一开始设定的范围。")],
      rest: [
        T("ระวังการรับข้อผูกมัดระยะยาวในช่วงที่ยังไม่พร้อม", "Be careful about long-term commitments while you are not ready.", "还没准备好时，留意不要做长期性的承诺。"),
        T("ระวังการตัดสินใจตอนเหนื่อยหรือถูกกดดัน", "Be careful about deciding when you are tired or under pressure.", "留意不要在疲惫或被施压时做决定。")],
      general: [
        T("ระวังข้อเสนอที่อ้างว่าไม่มีความเสี่ยงเลย", "Be careful with offers that claim to carry no risk at all.", "警惕声称毫无风险的提议。"),
        T("ระวังการตัดสินใจเพราะกลัวตกขบวน หรือเพราะคนรอบตัวทำกัน", "Be careful about deciding out of fear of missing out, or because everyone around you is doing it.",
          "留意不要因为怕错过、或因为身边的人都在做就跟着决定。"),
        T("ระวังการนำเงินสำรองฉุกเฉินหรือเงินสำหรับค่าใช้จ่ายจำเป็นมาใช้", "Be careful about using emergency savings or money set aside for essentials.",
          "留意不要动用应急储蓄或必要开支的钱。"),
        T("ระวังการก่อหนี้ใหม่โดยยังไม่ได้คำนวณภาระที่ต้องจ่ายคืน", "Be careful about taking on new debt before working out what you will have to repay.",
          "在算清还款负担之前，留意不要背上新的债务。"),
        T("ระวังการเซ็นเอกสารที่ยังอ่านไม่ครบหรือยังไม่เข้าใจ", "Be careful about signing anything you have not fully read or understood.", "留意不要签署还没读完或没看懂的文件。"),
        T("ระวังคำชวนจากคนที่เพิ่งรู้จัก โดยเฉพาะทางออนไลน์ ที่เร่งให้โอนเงิน", "Be wary of people you have just met, especially online, who rush you to transfer money.",
          "警惕刚认识的人，尤其是网上认识的，催你转账。")],
    },
    animal: [T("ชวด (หนู)", "Rat", "鼠"), T("ฉลู (วัว)", "Ox", "牛"), T("ขาล (เสือ)", "Tiger", "虎"), T("เถาะ (กระต่าย)", "Rabbit", "兔"),
      T("มะโรง (งูใหญ่)", "Dragon", "龙"), T("มะเส็ง (งูเล็ก)", "Snake", "蛇"), T("มะเมีย (ม้า)", "Horse", "马"), T("มะแม (แพะ)", "Goat", "羊"),
      T("วอก (ลิง)", "Monkey", "猴"), T("ระกา (ไก่)", "Rooster", "鸡"), T("จอ (สุนัข)", "Dog", "狗"), T("กุน (หมู)", "Pig", "猪")],
  };

  /* ---------- pure functions ---------- */
  var langOf = function (l, w) {
    if (l === "th" || l === "en" || l === "zh") return l;
    try { var g = (w || root).LQI18N && (w || root).LQI18N.lang; return g === "en" || g === "zh" ? g : "th"; } catch (e) { return "th"; }
  };
  /** the phase of a zodiac.js relation, or null */
  function phaseOf(rel) { return Object.prototype.hasOwnProperty.call(REL_PHASE, rel) ? REL_PHASE[rel] : null; }
  /** FNV-1a of a string, for the variant pick (deterministic; no clock, no random) */
  function hash(s) { var h = 0x811c9dc5; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; }
  /** two distinct items of a pool, picked by the key */
  function pickTwo(pool, key) { var n = pool.length, a = hash(key + "|a") % n, b = (a + 1 + hash(key + "|b") % (n - 1)) % n; return [pool[a], pool[b]]; }
  /**
   * The guidance for one person and one period. opts: { animal 0..11, rel: zodiac.js relation, periodId, lang }.
   * Pure: same input = same output; every text from DATA.
   */
  function generate(opts) {
    opts = opts || {};
    var L = langOf(opts.lang), ph = phaseOf(opts.rel), key = (opts.animal | 0) + "|" + String(opts.periodId || "");
    var out = { lang: L, phase: ph, periodId: String(opts.periodId || ""), rel: ph ? opts.rel : null };
    if (ph) {
      var P = DATA.phase[ph];
      out.phaseName = P.name[L]; out.title = P.title[L]; out.lead = P.lead[hash(key + "|lead") % P.lead.length][L];
    } else out.title = DATA.ui.noPhase[L];
    out.checklist = CHECK.map(function (id) {
      var C = DATA.check[id], o = { id: id, label: C.label[L], question: C.q[L] };
      if (ph) o.note = C.note[ph][L];
      return o;
    });
    var gen = pickTwo(DATA.caution.general, key);
    out.cautions = (ph ? DATA.caution[ph] : []).concat(gen).map(function (c) { return c[L]; });
    out.fixed = DATA.fixed[L];
    return out;
  }
  /** phase of the present period for a birth animal, from zodiac.js and fortune-period.js themselves */
  function compute(animal, ms, Z, P) {
    Z = Z || root.Zodiac; P = P || root.LQPeriod;
    var p = P.solarMonth(ms == null ? Date.now() : ms), rel = Z.relation(animal, p.branch);
    return { period: p, rel: rel, phase: phaseOf(rel) };
  }
  /** every string of the pools, as [{ key, th, en, zh }] (docs, tests, expert pack) */
  function strings() {
    var out = [];
    (function walk(x, k) {
      if (x && typeof x.th === "string" && typeof x.en === "string") { out.push({ key: k, th: x.th, en: x.en, zh: x.zh }); return; }
      if (Array.isArray(x)) x.forEach(function (v, i) { walk(v, k + "." + i); });
      else if (x && typeof x === "object") Object.keys(x).forEach(function (kk) { walk(x[kk], k ? k + "." + kk : kk); });
    })(DATA, "");
    return out;
  }
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  /** markup of a result. opts: { lang, label (period label from LQPeriod.label), method, belief (LQPeriod phrases), idp } */
  function html(res, opts) {
    opts = opts || {}; var L = langOf(opts.lang || res.lang), U = DATA.ui, idp = esc(opts.idp || "lquxBiz");
    var strip = PHASES.map(function (p) {
      var on = p === res.phase;
      return '<li class="lqux-biz-step' + (on ? " is-on" : "") + '"' + (on ? ' aria-current="step"' : "") + ">" + esc(DATA.phase[p].name[L]) + "</li>";
    }).join("");
    var checks = res.checklist.map(function (c) {
      var cid = idp + "-c-" + c.id;
      return '<li class="lqux-biz-check"><input type="checkbox" id="' + cid + '"><label for="' + cid + '"><b>' + esc(c.label) + "</b> " + esc(c.question) + "</label>" +
        (c.note ? '<p class="lqux-biz-note">' + esc(c.note) + "</p>" : "") + "</li>";
    }).join("");
    return '<div class="lqux-biz-res" data-phase="' + esc(res.phase || "") + '">' +
      (res.phase ? '<p class="lqux-biz-now">' + esc(U.phaseNow[L]) + "</p>" : "") +
      '<h3 class="lqux-biz-phase" id="' + idp + '-ph" tabindex="-1">' + esc(res.title) + "</h3>" +
      (opts.label ? '<p class="lqux-biz-label">' + esc(opts.label) + "</p>" : "") +
      '<ol class="lqux-biz-strip" aria-label="' + esc(U.stripLabel[L]) + '">' + strip + "</ol>" +
      (res.lead ? '<p class="lqux-biz-lead">' + esc(res.lead) + "</p>" : "") +
      '<section class="lqux-biz-sec" aria-labelledby="' + idp + '-ck"><h4 id="' + idp + '-ck">' + esc(U.checkTitle[L]) + "</h4>" +
      '<p class="lqux-biz-hint">' + esc(U.checkHint[L]) + '</p><ul class="lqux-biz-checks">' + checks + "</ul></section>" +
      '<section class="lqux-biz-sec" aria-labelledby="' + idp + '-cu"><h4 id="' + idp + '-cu">' + esc(U.cautionTitle[L]) + "</h4>" +
      '<ul class="lqux-biz-cautions">' + res.cautions.map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("") + "</ul></section>" +
      '<p class="lqux-biz-method">' + (opts.method ? esc(opts.method) + " " : "") + esc(U.mapNote[L]) + (opts.belief ? " · " + esc(opts.belief) : "") + "</p>" +
      '<p class="lqux-biz-fixed" data-lqux-biz-fixed role="note">' + esc(res.fixed) + "</p></div>";
  }

  /* ---------- the panel (browser; only when window.LQUX.on()) ---------- */
  var CSS = ".lqux-biz{position:fixed;inset:0;z-index:9000;display:flex;align-items:flex-end;justify-content:center;background:rgba(20,16,40,.45)}" +
    ".lqux-biz-box{box-sizing:border-box;width:100%;max-width:560px;max-height:100%;overflow:auto;background:#fff;color:#1d1b2e;border-radius:18px 18px 0 0;" +
    "padding:16px 16px calc(16px + env(safe-area-inset-bottom,0px));font-size:16px;line-height:1.55}" +
    "@media (min-width:600px){.lqux-biz{align-items:center}.lqux-biz-box{border-radius:18px;max-height:92vh}}" +
    "@media (prefers-reduced-motion:no-preference){.lqux-biz-box{animation:lquxBizIn .22s ease-out}@keyframes lquxBizIn{from{transform:translateY(24px);opacity:0}to{transform:none;opacity:1}}}" +
    ".lqux-biz-box h2,.lqux-biz-box h3,.lqux-biz-box h4,.lqux-biz-box p{text-align:left;letter-spacing:normal}" +
    ".lqux-biz-head{display:flex;align-items:flex-start;gap:8px}.lqux-biz-head h2{flex:1;margin:6px 0 0;padding:0;font-size:1.2em;color:#3a2aa8}" +
    ".lqux-biz-phase:focus{outline:none}" +
    ".lqux-biz-x{min-width:44px;min-height:44px;border:1px solid #c9c2f5;border-radius:12px;background:#f7f5ff;color:#3a2aa8;font:inherit;cursor:pointer}" +
    ".lqux-biz-sub{margin:4px 0 12px;color:#4a4f66}" +
    ".lqux-biz-form{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0;padding:0;border:0;border-radius:0;box-shadow:none;background:none;max-width:none}" +
    ".lqux-biz-form label{width:100%;font-weight:700}" +
    ".lqux-biz-form select{flex:1;min-width:0;min-height:44px;font:inherit;border:1px solid #b9b3df;border-radius:10px;padding:0 8px;background:#fff;color:inherit}" +
    ".lqux-biz-go{min-height:44px;padding:0 18px;border:0;border-radius:10px;background:#674ff2;color:#fff;font:inherit;font-weight:700;cursor:pointer}" +
    ".lqux-biz-hint,.lqux-biz-pick-hint{margin:6px 0;font-size:.88em;color:#4a4f66}.lqux-biz-msg{min-height:1.3em;margin:4px 0;color:#a3341f;font-size:.92em}" +
    ".lqux-biz button:focus-visible,.lqux-biz select:focus-visible,.lqux-biz input:focus-visible{outline:3px solid #674ff2;outline-offset:2px}" +
    ".lqux-biz-res{margin-top:10px;padding:14px;border:1px solid #c9c2f5;border-left:5px solid #674ff2;border-radius:12px;background:#f7f5ff}" +
    ".lqux-biz-now{margin:0;font-size:.9em;color:#4a4f66}.lqux-biz-phase{margin:2px 0 4px;font-size:1.25em;color:#3a2aa8}.lqux-biz-label{margin:0 0 8px;font-weight:700;color:#3a2aa8}" +
    ".lqux-biz-strip{display:flex;gap:6px;margin:8px 0;padding:0;list-style:none}" +
    ".lqux-biz-step{flex:1;text-align:center;padding:6px 2px;border:1px solid #c9c2f5;border-radius:999px;background:#fff;color:#4a4f66;font-size:.9em}" +
    ".lqux-biz-step.is-on{background:#674ff2;border-color:#674ff2;color:#fff;font-weight:700}" +
    ".lqux-biz-sec h4{margin:12px 0 4px;font-size:1.02em}.lqux-biz-checks,.lqux-biz-cautions{margin:4px 0;padding-left:0;list-style:none}" +
    ".lqux-biz-check{display:grid;grid-template-columns:28px 1fr;gap:2px 6px;padding:8px 0;border-top:1px solid #e4e0fb}.lqux-biz-check input{width:22px;height:22px;margin:2px 0 0}" +
    ".lqux-biz-note{grid-column:2;margin:2px 0 0;font-size:.9em;color:#3a2aa8}.lqux-biz-cautions li{position:relative;padding:4px 0 4px 18px}" +
    ".lqux-biz-cautions li::before{content:\"!\";position:absolute;left:2px;font-weight:700;color:#a3341f}" +
    ".lqux-biz-method{margin:10px 0 4px;font-size:.84em;color:#4a4f66}.lqux-biz-privacy{margin:8px 0 0;font-size:.84em;color:#4a4f66}" +
    ".lqux-biz-fixed{margin:12px 0 0;padding:10px 12px;border-radius:10px;background:#fff4e5;border:1px solid #f0c48a;color:#5a3400;font-weight:700;font-size:.95em}";
  var state = null;
  var isOn = function (w) { try { return !!(w && w.LQUX && typeof w.LQUX.on === "function" && w.LQUX.on() === true); } catch (e) { return false; } };
  function loadScript(doc, src) {
    return new Promise(function (ok, fail) {
      var s = doc.createElement("script"); s.src = src; s.async = true; s.onload = function () { ok(); }; s.onerror = function () { fail(new Error(src)); };
      doc.head.appendChild(s);
    });
  }
  function deps(win, doc) {
    var need = [];
    if (!(win.Zodiac && win.Zodiac.relation)) need.push(DEPS.zodiac);
    if (!(win.LQPeriod && win.LQPeriod.solarMonth)) need.push(DEPS.period);
    return need.reduce(function (p, src) { return p.then(function () { return loadScript(doc, src); }); }, Promise.resolve());
  }
  function shell(L, sel) {
    var U = DATA.ui;
    var opts = '<option value="">' + esc(U.pickNone[L]) + "</option>" + DATA.animal.map(function (a, i) {
      return '<option value="' + i + '"' + (String(i) === String(sel) ? " selected" : "") + ">" + esc(a[L]) + "</option>";
    }).join("");
    return '<div class="lqux-biz-box"><div class="lqux-biz-head"><h2 id="lquxBiz-h">' + esc(U.title[L]) + '</h2>' +
      '<button type="button" class="lqux-biz-x" data-lqux-biz-close aria-label="' + esc(U.close[L]) + '">✕</button></div>' +
      '<p class="lqux-biz-sub">' + esc(U.sub[L]) + "</p>" +
      '<form class="lqux-biz-form" novalidate><label for="lquxBiz-a">' + esc(U.pick[L]) + '</label><select id="lquxBiz-a" aria-describedby="lquxBiz-ah">' + opts + "</select>" +
      '<button type="submit" class="lqux-biz-go">' + esc(U.show[L]) + "</button></form>" +
      '<p class="lqux-biz-pick-hint" id="lquxBiz-ah">' + esc(U.pickHint[L]) + "</p>" +
      '<p class="lqux-biz-msg" role="status" aria-live="polite"></p><div class="lqux-biz-out" aria-live="polite"></div>' +
      '<p class="lqux-biz-privacy">' + esc(U.privacy[L]) + "</p>" +
      '<p class="lqux-biz-fixed" data-lqux-biz-fixed role="note">' + esc(DATA.fixed[L]) + "</p></div>";
  }
  function render(focusResult) {
    if (!state) return;
    var st = state, L = langOf(null, st.win), doc = st.doc, out = st.el.querySelector(".lqux-biz-out"), msg = st.el.querySelector(".lqux-biz-msg");
    if (st.animal == null) { out.innerHTML = ""; return; }
    msg.textContent = DATA.ui.loading[L];
    deps(st.win, doc).then(function () {
      if (state !== st) return;
      var P = st.win.LQPeriod, c = compute(st.animal, st.now ? st.now() : Date.now(), st.win.Zodiac, P);
      var res = generate({ animal: st.animal, rel: c.rel, periodId: c.period.id, lang: L });
      // the period block of the fortune pages has no box here: only its label (dated range), method line and belief line
      // (the fixed line closes the panel, so the result does not repeat it)
      var h = html(res, { lang: L, label: P.label(c.period, L), method: P.phrase("methodZodiac", L), belief: P.phrase("belief", L) });
      out.innerHTML = h.replace(/<p class="lqux-biz-fixed"[^>]*>[^<]*<\/p>(<\/div>)$/, "$1");
      msg.textContent = "";
      if (focusResult) { var f = out.querySelector(".lqux-biz-phase"); if (f && f.focus) f.focus(); }
    }).catch(function () { if (state === st) msg.textContent = DATA.ui.noPhase[L]; });
  }
  function draw() {
    var st = state, L = langOf(null, st.win);
    st.el.innerHTML = shell(L, st.animal);
    st.el.setAttribute("lang", L);
    var form = st.el.querySelector("form"), sel = st.el.querySelector("select");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (sel.value === "") { st.animal = null; st.el.querySelector(".lqux-biz-msg").textContent = DATA.ui.needPick[langOf(null, st.win)]; sel.focus(); render(); return; }
      st.animal = +sel.value; render(true);
    });
    st.el.querySelector("[data-lqux-biz-close]").addEventListener("click", close);
    if (st.animal != null) render();
  }
  function onKey(e) {
    if (!state) return;
    if (e.key === "Escape") { e.preventDefault(); close(); return; }
    if (e.key === "Tab") { // keep the focus inside the panel
      var f = Array.prototype.filter.call(state.el.querySelectorAll("button,select,input,[tabindex]"), function (x) { return x.tabIndex >= 0 && !x.disabled; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1], a = state.doc.activeElement;
      if (e.shiftKey && (a === first || !state.el.contains(a))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
    }
  }
  function onLang() { if (state) draw(); }
  /** open the panel. opts: { win, doc, animal, now }. Returns the panel element, or null when the UX switch is off. */
  function open(opts) {
    opts = opts || {};
    var win = opts.win || root;
    if (!isOn(win)) return null;
    var doc = opts.doc || win.document;
    if (!doc || !doc.body) return null;
    if (state) close();
    if (!doc.getElementById("lqux-biz-style")) { var s = doc.createElement("style"); s.id = "lqux-biz-style"; s.textContent = CSS; doc.head.appendChild(s); }
    var el = doc.createElement("div");
    el.className = "lqux-biz"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-labelledby", "lquxBiz-h");
    el.setAttribute("data-lqux-biz", "");
    state = { win: win, doc: doc, el: el, back: doc.activeElement, animal: opts.animal != null && opts.animal >= 0 && opts.animal < 12 ? opts.animal | 0 : null, now: opts.now };
    el.addEventListener("click", function (e) { if (e.target === el) close(); });
    doc.body.appendChild(el);
    draw();
    doc.addEventListener("keydown", onKey, true);
    if (win.addEventListener) win.addEventListener("lq-lang", onLang);
    var sel = el.querySelector("select"); if (sel && sel.focus) sel.focus();
    return el;
  }
  function close() {
    if (!state) return;
    var st = state; state = null;
    st.doc.removeEventListener("keydown", onKey, true);
    if (st.win.removeEventListener) st.win.removeEventListener("lq-lang", onLang);
    if (st.el.parentNode) st.el.parentNode.removeChild(st.el);
    try { if (st.back && st.back.focus) st.back.focus(); } catch (e) { /* gone */ }
  }

  /* declarative hook for the hub (slot S1): any element with data-lqux-open="biz" opens the panel. Only when LQUX.on(): one
     delegated click listener, no element of its own; lensiq-ux.js loads this file on every page, nothing shows until asked */
  function hook(win) {
    try {
      var doc = win && win.document;
      if (!isOn(win) || !doc || !doc.addEventListener || win.__lquxBizHook) return;
      win.__lquxBizHook = true;
      doc.addEventListener("click", function (e) {
        var t = e.target && e.target.closest ? e.target.closest('[data-lqux-open="biz"]') : null;
        if (!t) return;
        e.preventDefault();
        var a = t.getAttribute("data-lqux-animal");
        open({ win: win, doc: doc, animal: a != null && a !== "" ? +a : null });
      });
    } catch (e) { /* no DOM */ }
  }

  var api = { PHASES: PHASES, REL_PHASE: REL_PHASE, FIXED: DATA.fixed, DATA: DATA, DEPS: DEPS, phaseOf: phaseOf, generate: generate, compute: compute,
    strings: strings, html: html, open: open, close: close };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else { root.LQUXBiz = api; hook(root); }
})(typeof window !== "undefined" ? window : globalThis);
