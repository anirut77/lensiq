/* ราศีตะวันตก (Big Three: อาทิตย์ · จันทร์ · ลัคนา) — LENSIQ
   ส่วนบน: ฟังก์ชันล้วน — ทดสอบใน Node
     ดวงอาทิตย์: HSCore.sunLongitude (Meeus บทที่ 25, ~0.01°)
     ดวงจันทร์: Meeus บทที่ 47 ตัดเหลือพจน์หลัก 34 พจน์ + นิวเทชันอย่างง่าย (ความคลาดเคลื่อน ~0.02° ≈ 2–3 นาทีของเวลา)
     ลัคนา: HSCore.ascendant (เวลาดาราคติกรีนิช Meeus บทที่ 12 + สูตรลัคนามาตรฐาน)
   ส่วนล่าง: UI ในเบราว์เซอร์ (ทำงานเมื่อพบ #asApp) — วัน เวลา และสถานที่เกิดคำนวณในเครื่อง ไม่ส่งและไม่บันทึก
   ตามความเชื่อ (โปรดใช้วิจารณญาณ) ไม่ใช่การพยากรณ์ทางวิทยาศาสตร์ */
(function (root) {
  "use strict";
  var KB = root.ASTRO_KB || (typeof require === "function" ? require("./astro-kb.js") : null);
  var HS = root.HSCore || (typeof require === "function" ? require("./horoscope.js") : null);
  var D2R = Math.PI / 180, sin = function (d) { return Math.sin(d * D2R); };
  var norm360 = function (x) { x %= 360; return x < 0 ? x + 360 : x; };
  var mod = function (a, n) { return ((a % n) + n) % n; };

  // Meeus ตาราง 47.A: [D, M, M', F, Σl (หน่วย 1e-6 องศา)]
  var MOON_TERMS = [
    [0, 0, 1, 0, 6288774], [2, 0, -1, 0, 1274027], [2, 0, 0, 0, 658314], [0, 0, 2, 0, 213618], [0, 1, 0, 0, -185116], [0, 0, 0, 2, -114332],
    [2, 0, -2, 0, 58793], [2, -1, -1, 0, 57066], [2, 0, 1, 0, 53322], [2, -1, 0, 0, 45758], [0, 1, -1, 0, -40923], [1, 0, 0, 0, -34720],
    [0, 1, 1, 0, -30383], [2, 0, 0, -2, 15327], [0, 0, 1, 2, -12528], [0, 0, 1, -2, 10980], [4, 0, -1, 0, 10675], [0, 0, 3, 0, 10034],
    [4, 0, -2, 0, 8548], [2, 1, -1, 0, -7888], [2, 1, 0, 0, -6766], [1, 0, -1, 0, -5163], [1, 1, 0, 0, 4987], [2, -1, 1, 0, 4036],
    [2, 0, 2, 0, 3994], [4, 0, 0, 0, 3861], [2, 0, -3, 0, 3665], [0, 1, -2, 0, -2689], [2, 0, -1, 2, -2602], [2, -1, -2, 0, 2390],
    [1, 0, 1, 0, -2348], [2, -2, 0, 0, 2236], [0, 1, 2, 0, -2120], [0, 2, 0, 0, -2069]
  ];
  /** ลองจิจูดปรากฏของดวงจันทร์ (องศา, สายนะ) จาก JDE (TT) */
  function moonLongitude(jde) {
    var T = (jde - 2451545) / 36525, T2 = T * T, T3 = T2 * T, T4 = T3 * T;
    var Lp = 218.3164477 + 481267.88123421 * T - 0.0015786 * T2 + T3 / 538841 - T4 / 65194000;
    var D = 297.8501921 + 445267.1114034 * T - 0.0018819 * T2 + T3 / 545868 - T4 / 113065000;
    var M = 357.5291092 + 35999.0502909 * T - 0.0001536 * T2 + T3 / 24490000;
    var Mp = 134.9633964 + 477198.8675055 * T + 0.0087414 * T2 + T3 / 69699 - T4 / 14712000;
    var F = 93.272095 + 483202.0175233 * T - 0.0036539 * T2 - T3 / 3526000 + T4 / 863310000;
    var E = 1 - 0.002516 * T - 0.0000074 * T2;
    var A1 = 119.75 + 131.849 * T, A2 = 53.09 + 479264.29 * T;
    var sl = 0;
    MOON_TERMS.forEach(function (t) { var e = Math.abs(t[1]) === 1 ? E : Math.abs(t[1]) === 2 ? E * E : 1; sl += t[4] * e * sin(t[0] * D + t[1] * M + t[2] * Mp + t[3] * F); });
    sl += 3958 * sin(A1) + 1962 * sin(Lp - F) + 318 * sin(A2);
    var Om = 125.04452 - 1934.136261 * T;
    return norm360(Lp + sl / 1e6 - 0.00478 * sin(Om));
  }
  var ttFromUT = function (jd) { return jd + HS.deltaT(2000 + (jd - 2451545) / 365.25) / 86400; };
  var signOf = function (lon) { return Math.floor(norm360(lon) / 30); };
  var pos = function (lon) { return { lon: lon, sign: signOf(lon), deg: lon % 30 }; };
  function sunAt(jdUT) { return pos(HS.sunLongitude(ttFromUT(jdUT))); }
  function moonAt(jdUT) { return pos(moonLongitude(ttFromUT(jdUT))); }
  /** inp: {y,m,d (ค.ศ.), time:{h,mi}|null, tz (ชม.), lat, lon} */
  function chart(inp) {
    var tz = inp.tz == null ? 7 : inp.tz, t = inp.time, h = t ? t.h + t.mi / 60 : 12;
    var jd = HS.julianDay(inp.y, inp.m, inp.d, h) - tz / 24;
    var sun = sunAt(jd), moon = moonAt(jd), asc = null, notes = [];
    if (t && inp.lat != null && inp.lon != null && Math.abs(inp.lat) < 66) asc = pos(HS.ascendant(jd, inp.lat, inp.lon));
    var moonAlt = null, sunAlt = null;
    if (!t) {
      var j0 = HS.julianDay(inp.y, inp.m, inp.d, 0) - tz / 24, j1 = j0 + 1439 / 1440;
      var m0 = moonAt(j0).sign, m1 = moonAt(j1).sign, s0 = sunAt(j0).sign, s1 = sunAt(j1).sign;
      if (m0 !== m1) { moonAlt = [m0, m1]; notes.push("moon"); }
      if (s0 !== s1) { sunAlt = [s0, s1]; notes.push("sun"); }
    }
    var w = { fire: 0, earth: 0, air: 0, water: 0 }, md = { cardinal: 0, fixed: 0, mutable: 0 };
    [[sun, 3], [moon, 2], [asc, 2]].forEach(function (x) { if (!x[0]) return; var S = KB.SIGNS[x[0].sign]; w[S.el] += x[1]; md[S.mode] += x[1]; });
    var dom = Object.keys(w).sort(function (a, b) { return w[b] - w[a]; })[0];
    var domMode = Object.keys(md).sort(function (a, b) { return md[b] - md[a]; })[0];
    return { input: inp, jd: jd, sun: sun, moon: moon, asc: asc, moonAlt: moonAlt, sunAlt: sunAlt, notes: notes, elements: w, modes: md, dominant: dom, dominantMode: domMode };
  }
  /** ราศีอาทิตย์จากวันที่อย่างเดียว (เที่ยงวัน เวลาไทย) */
  function sunSignOf(y, m, d, tz) { return chart({ y: y, m: m, d: d, time: { h: 12, mi: 0 }, tz: tz == null ? 7 : tz }).sun.sign; }
  /** ดวงจันทร์วันนี้ เทียบราศีอาทิตย์ → เรือน 0..11 */
  function daily(sunSign, now) {
    now = now || new Date();
    var jd = now.getTime() / 86400000 + 2440587.5, moon = moonAt(jd);
    return { moon: moon, house: mod(moon.sign - sunSign, 12) };
  }
  var signName = function (i) { return "ราศี" + KB.SIGNS[i].th; };

  /* ---------- facts ---------- */
  function buildFacts(C, topic) {
    var S = KB.SIGNS[C.sun.sign], M = KB.SIGNS[C.moon.sign], items = [];
    items.push({ id: "sun." + C.sun.sign, group: "ราศีอาทิตย์ (ตัวตน)", label: "ดวงอาทิตย์ใน" + signName(C.sun.sign) + " (" + S.en + ")", short: "ราศีอาทิตย์", evidence: S.kw.join(" "),
      strength: 0.96, tags: ["personality", "work", "money", "love", "social", "advice"], meanings: { personality: S.p.slice(), work: S.w.slice(), money: S.m.slice(), love: S.l.slice(), social: S.s.slice(), advice: [S.a] } });
    var mm = { personality: [M.moon[0]], love: [M.moon[1]], advice: [M.a] };
    items.push({ id: "moon." + C.moon.sign, group: "ราศีจันทร์ (อารมณ์)", label: "ดวงจันทร์ใน" + signName(C.moon.sign) + " (" + M.en + ")", short: "ราศีจันทร์", evidence: C.moonAlt ? "ดวงจันทร์ย้ายราศีในวันเกิด" : "",
      strength: C.moonAlt ? 0.72 : 0.88, tags: Object.keys(mm), meanings: mm });
    if (C.asc) {
      var A = KB.SIGNS[C.asc.sign], am = { social: A.rise.slice(), personality: [A.rise[0]] };
      items.push({ id: "asc." + C.asc.sign, group: "ราศีลัคนา (ภาพลักษณ์)", label: "ลัคนาใน" + signName(C.asc.sign) + " (" + A.en + ")", short: "ลัคนา", strength: 0.84, tags: Object.keys(am), meanings: am });
    }
    var E = KB.ELEMENTS[C.dominant], md = KB.MODES[C.dominantMode];
    items.push({ id: "el." + C.dominant, group: "ธาตุเด่น", label: E.th + "เด่นในดวง", short: E.th, evidence: E.kw, strength: 0.7, tags: ["overview", "advice"], meanings: { overview: E.o.slice(), advice: [E.a] } });
    items.push({ id: "mode." + C.dominantMode, group: "คุณภาพของราศี", label: md.th, short: md.th.split(" ")[0], strength: 0.6, tags: ["personality"], meanings: { personality: [md.o] } });
    if (C.sun.sign === C.moon.sign) items.push({ id: "same.sun.moon", group: "จุดเด่น", label: "อาทิตย์และจันทร์อยู่ราศีเดียวกัน", short: "อาทิตย์กับจันทร์", strength: 0.75, tags: ["overview"], meanings: { overview: ["ดวงอาทิตย์และดวงจันทร์อยู่ราศีเดียวกัน ความคิดกับความรู้สึกของคุณจึงไปในทางเดียวกันอย่างชัดเจน"] } });
    return { domain: "astro", topic: topic || "overall", subject: {}, headline: "อาทิตย์" + S.th + " · จันทร์" + M.th + (C.asc ? " · ลัคนา" + KB.SIGNS[C.asc.sign].th : ""), items: items };
  }
  function dailyFacts(sunSign, D, topic) {
    var H = KB.HOUSES[D.house], S = KB.SIGNS[sunSign], Mo = KB.SIGNS[D.moon.sign];
    return {
      domain: "astro", topic: topic || "overall", subject: {}, headline: "ดวงจันทร์วันนี้ใน" + signName(D.moon.sign),
      items: [
        { id: "day.house." + D.house, group: "ดวงวันนี้", label: "ดวงจันทร์ผ่าน" + H.th + " ของชาว" + signName(sunSign), short: "ดวงจันทร์วันนี้", strength: 0.95, tags: ["overview", "advice", "timing"], meanings: { overview: [H.o], advice: [H.a], timing: ["อารมณ์ของวันนี้ได้กลิ่นอายของ" + signName(D.moon.sign) + " คือ" + Mo.kw.join(" ") ] } },
        { id: "day.sun." + sunSign, group: "ราศีของคุณ", label: "ชาว" + signName(sunSign), short: signName(sunSign), strength: 0.7, tags: ["work", "love", "money"], meanings: { work: [S.w[0]], love: [S.l[0]], money: [S.m[0]] } }
      ]
    };
  }

  /* item 177: the closed "สิ่งที่ควรระวัง" section on astro.html — only the Saturn return for now (within 1.2 years of a return, the
     same window as lifecal-kb.js; LifeCal.SATURN_RETURNS); transits, retrogrades and hard aspects need planet positions (not built) */
  var SATURN_RETURNS = [29.5, 58.9, 88.4];
  var ageOn = function (inp, now) { return (Date.UTC(now.y, now.m - 1, now.d) - Date.UTC(inp.y, inp.m - 1, inp.d)) / 864e5 / 365.2425; };
  var saturnNear = function (inp, now) { var a = ageOn(inp, now); return SATURN_RETURNS.filter(function (x) { return Math.abs(a - x) <= 1.2; })[0]; };
  function cautionItems(inp, now) { return saturnNear(inp, now) === undefined ? [] : [{ id: "saturn.return", tone: "caution", strength: 0.8 }]; }
  function cautionPeriod(inp, now) {
    var x = saturnNear(inp, now);
    if (x === undefined) return null;
    var r = Math.floor(x - 1.2) + "–" + Math.ceil(x + 1.2);
    return { span: "years", th: "ช่วงอายุราว " + r + " ปี", en: "About age " + r, zh: "约 " + r + " 岁" };
  }

  /* period phrase table (DRAFT for the expert pack): the transiting Sun as a solar house from the natal Sun sign; o = the period, a = to do.
     Entry 27 item 2 (2026-12-03): what the period means for the reader first, the house after it */
  var Z = function (th, en, zh) { return { status: "draft", th: { o: th[0], a: th[1] }, en: { o: en[0], a: en[1] }, zh: { o: zh[0], a: zh[1] } }; };
  var PERIOD_KB = [
      Z(["ช่วงนี้ตัวคุณเองเป็นจุดสนใจ เป็นจังหวะเหมาะกับการเริ่มต้นใหม่ ตามตำราตะวันตก ดวงอาทิตย์กำลังผ่านราศีของคุณเอง", "เลือกเรื่องหนึ่งที่อยากเริ่มแล้วลงมือในช่วงนี้"],
        ["You yourself are in focus this period, a time suited to fresh starts. In Western astrology, the Sun is passing through your own sign.",
          "Pick one thing you want to begin and make a start this period."],
        ["这段时间焦点在你自己身上，适合重新开始。按西方占星的说法，太阳正经过你自己的星座。", "挑一件想开始的事，在这段时间动手。"]),
      Z(["ช่วงนี้เรื่องเงิน รายรับ และสิ่งที่คุณให้คุณค่าจะเด่นขึ้น ตามตำราตะวันตก ดวงอาทิตย์กำลังผ่านเรือนที่ 2 นับจากราศีของคุณ", "ทบทวนรายรับรายจ่ายและตั้งงบที่ทำได้จริง"],
        ["Money, income and what you value come to the fore for you this period. In Western astrology, the Sun is passing through your second house.", "Review what comes in and goes out, and set a budget you can keep."],
        ["这段时间你的金钱、收入和你重视的东西更受关注。按西方占星的说法，太阳正经过你的第二宫。", "看看收支情况，定一个做得到的预算。"]),
      Z(["ช่วงนี้การพูดคุย การเรียนรู้ และการเดินทางใกล้ ๆ ของคุณจะเด่นขึ้น ตามตำราตะวันตก ดวงอาทิตย์กำลังผ่านเรือนที่ 3 นับจากราศีของคุณ", "เขียนหรือคุยเรื่องที่ค้างในใจให้ชัด และเรียนสิ่งใหม่สักเรื่อง"],
        ["Conversations, learning and short trips come to the fore for you this period. In Western astrology, the Sun is passing through your third house.", "Write or talk through what has been on your mind, and learn one new thing."],
        ["这段时间你的沟通、学习和短途出行更受关注。按西方占星的说法，太阳正经过你的第三宫。", "把心里的事写下来或说清楚，再学一样新东西。"]),
      Z(["ช่วงนี้บ้าน ครอบครัว และพื้นที่ส่วนตัวของคุณจะเด่นขึ้น ตามตำราตะวันตก ดวงอาทิตย์กำลังผ่านเรือนที่ 4 นับจากราศีของคุณ", "จัดมุมบ้านให้สบายขึ้น และใช้เวลากับคนในบ้าน"],
        ["Home, family and your private space come to the fore this period. In Western astrology, the Sun is passing through your fourth house.",
          "Make a corner of your home more comfortable, and spend time with the people you live with."],
        ["这段时间你的家庭、家人和个人空间更受关注。按西方占星的说法，太阳正经过你的第四宫。", "把家里一个角落整理得舒服些，多陪陪家人。"]),
      Z(["ช่วงนี้ความคิดสร้างสรรค์ ความสนุก และความรักของคุณจะเด่นขึ้น ตามตำราตะวันตก ดวงอาทิตย์กำลังผ่านเรือนที่ 5 นับจากราศีของคุณ", "ให้เวลากับงานอดิเรกหรือคนที่คุณรัก"],
        ["Creativity, enjoyment and romance come to the fore for you this period. In Western astrology, the Sun is passing through your fifth house.", "Give time to a hobby or to someone you love."],
        ["这段时间你的创意、乐趣和感情更受关注。按西方占星的说法，太阳正经过你的第五宫。", "给爱好或心爱的人留出时间。"]),
      Z(["ช่วงนี้งานประจำ ระเบียบชีวิต และการดูแลตัวเองของคุณจะเด่นขึ้น ตามตำราตะวันตก ดวงอาทิตย์กำลังผ่านเรือนที่ 6 นับจากราศีของคุณ", "จัดตารางงานให้เป็นระบบ และพักผ่อนให้พอ"],
        ["Daily work, routines and looking after yourself come to the fore this period. In Western astrology, the Sun is passing through your sixth house.", "Put your task list in order, and get enough rest."],
        ["这段时间你的日常工作、作息和照顾自己更受关注。按西方占星的说法，太阳正经过你的第六宫。", "把工作安排得有条理，也要休息够。"]),
      Z(["ช่วงนี้คู่ครอง หุ้นส่วน และการตกลงร่วมกันจะเด่นขึ้นในชีวิตคุณ ตามตำราตะวันตก ดวงอาทิตย์กำลังผ่านเรือนที่ 7 นับจากราศีของคุณ", "ฟังมุมมองของอีกฝ่ายก่อนสรุป และคุยเรื่องที่ต้องตกลงกันให้ชัด"],
        ["Partners, partnerships and shared agreements come to the fore for you this period. In Western astrology, the Sun is passing through your seventh house.",
          "Hear the other side before you conclude, and talk agreements through clearly."],
        ["这段时间你的伴侣、合作和共同约定更受关注。按西方占星的说法，太阳正经过你的第七宫。", "先听对方的看法再下结论，需要约定的事说清楚。"]),
      Z(["ช่วงนี้เรื่องเงินที่ใช้ร่วมกับคนอื่น ความไว้ใจ และการทบทวนอย่างลึกซึ้งจะเด่นขึ้นสำหรับคุณ ตามตำราตะวันตก ดวงอาทิตย์กำลังผ่านเรือนที่ 8 นับจากราศีของคุณ", "จัดการเรื่องเงินที่ใช้ร่วมกับคนอื่นให้โปร่งใส"],
        ["Money you share with others, trust and taking a deeper look at things come to the fore for you this period. In Western astrology, the Sun is passing through your eighth house.", "Keep any money you share with others clear and open."],
        ["这段时间你和别人共用的钱、信任和深入反思更受关注。按西方占星的说法，太阳正经过你的第八宫。", "和别人共用的钱，账目要清楚透明。"]),
      Z(["ช่วงนี้การเรียนรู้ การเดินทางไกล และมุมมองใหม่ของคุณจะเด่นขึ้น ตามตำราตะวันตก ดวงอาทิตย์กำลังผ่านเรือนที่ 9 นับจากราศีของคุณ", "อ่าน เรียน หรือวางแผนเดินทางที่อยากไปมานาน"],
        ["Study, long journeys and new outlooks come to the fore for you this period. In Western astrology, the Sun is passing through your ninth house.", "Read, study, or plan the trip you have wanted to take for a long time."],
        ["这段时间你的学习、远行和新视野更受关注。按西方占星的说法，太阳正经过你的第九宫。", "读书、学习，或计划一直想去的旅行。"]),
      Z(["ช่วงนี้การงาน หน้าที่ต่อสังคม และชื่อเสียงของคุณจะเด่นขึ้น ตามตำราตะวันตก ดวงอาทิตย์กำลังผ่านเรือนที่ 10 นับจากราศีของคุณ", "ทำงานสำคัญให้คนเห็นผล และคุยเรื่องเป้าหมายกับหัวหน้าหรือทีม"],
        ["Career, your public role and your reputation come to the fore this period. In Western astrology, the Sun is passing through your tenth house.", "Let your important work be seen, and talk about goals with your manager or team."],
        ["这段时间你的事业、社会角色和名声更受关注。按西方占星的说法，太阳正经过你的第十宫。", "把重要的工作做出成果，和上司或团队聊聊目标。"]),
      Z(["ช่วงนี้เพื่อน กลุ่ม และความหวังระยะยาวของคุณจะเด่นขึ้น ตามตำราตะวันตก ดวงอาทิตย์กำลังผ่านเรือนที่ 11 นับจากราศีของคุณ", "ติดต่อเพื่อนหรือกลุ่มที่สนใจเรื่องเดียวกัน"],
        ["Friends, groups and your long-term hopes come to the fore this period. In Western astrology, the Sun is passing through your eleventh house.", "Reach out to friends or a group that shares your interests."],
        ["这段时间你的朋友、团体和长远的心愿更受关注。按西方占星的说法，太阳正经过你的第十一宫。", "联系朋友，或兴趣相同的团体。"]),
      Z(["ช่วงนี้เป็นจังหวะพักและทบทวนเงียบ ๆ ของคุณก่อนเริ่มรอบใหม่ ตามตำราตะวันตก ดวงอาทิตย์กำลังผ่านเรือนที่ 12 นับจากราศีของคุณ", "เก็บงานที่ค้างให้เรียบร้อย และให้เวลาพักกับตัวเอง"],
        ["This period is a quieter time for you to rest and reflect before a new round begins. In Western astrology, the Sun is passing through your twelfth house.",
          "Tidy up unfinished work, and give yourself time to rest."],
        ["这段时间是你在新一轮开始前休息和反思的安静时段。按西方占星的说法，太阳正经过你的第十二宫。", "把未完成的事收尾，给自己留出休息时间。"]),
    ];

  /* period layer (owner inbox 2026-11-21 entries 19/26; fortune-period.js): the Sun's tropical sign of the period
     (LQPeriod.signPeriod(ms).sign) as a solar house counted from the natal Sun sign, read with the reviewed house lines
     (KB.HOUSES; the day wording is read as the period by the frame). Existing code only: no other planet (decision 236). */
  function periodFacts(sunSign, period, opts) {
    opts = opts || {};
    var h = mod(period.sign - sunSign, 12), H = KB.HOUSES[h];
    return { domain: "astro", topic: opts.topic || "overall", subject: {}, headline: "", extras: {},
      items: [
        { id: "day.house." + h, group: "ดวงช่วงนี้", label: "ดวงอาทิตย์ผ่าน" + H.th + " ของชาว" + signName(sunSign), short: "ช่วงนี้", strength: 0.95, tags: ["overview", "advice"],
          meanings: { overview: [H.o], advice: [H.a] } }
      ],
      periodKB: { table: "astro", key: h, entry: PERIOD_KB[h] }, periodLead: [{ key: "factSunSign", vars: { sign: period.sign, house: h + 1 } }] };
  }

  var AS = { moonLongitude: moonLongitude, sunAt: sunAt, moonAt: moonAt, chart: chart, sunSignOf: sunSignOf, daily: daily, signOf: signOf, signName: signName,
    buildFacts: buildFacts, dailyFacts: dailyFacts, periodFacts: periodFacts, PERIOD_KB: PERIOD_KB, ttFromUT: ttFromUT, MOON_TERMS: MOON_TERMS };
  AS.SATURN_RETURNS = SATURN_RETURNS; AS.cautionItems = cautionItems; AS.cautionPeriod = cautionPeriod;
  if (typeof module !== "undefined" && module.exports) module.exports = AS;
  root.Astro = AS;
})(typeof window !== "undefined" ? window : globalThis);

/* ================================ UI ================================ */
if (typeof window !== "undefined" && typeof document !== "undefined" && document.getElementById("asApp")) (function () {
  "use strict";
  var AS = window.Astro, KB = window.ASTRO_KB, FK = window.FortuneKit, HS = window.HSCore, HSKB = window.HSKB, $ = FK.$, esc = FK.esc;
  var st = { chart: null, sign: null };
  var EL_COL = { fire: "#e8590c", earth: "#8d6e3f", air: "#1c7ed6", water: "#5f3dc4" };
  var g = function (i) { return KB.SIGNS[i].gl + "︎"; };
  /* i18n: ภาษาไทยอยู่ในโค้ด ภาษาจีนอยู่ใน i18n/zh-fortune-astro.js (ข้อความ UI) และ i18n/zh-kb-astro.js (ความหมายราศี) */
  var T = function (k, th, v) { return window.LQI18N ? window.LQI18N.tf(k, th, v) : th.replace(/\{(\w+)\}/g, function (m, x) { return v && v[x] != null ? v[x] : m; }); };
  var isZh = function () { return !!(window.LQI18N && window.LQI18N.lang === "zh"); };
  /** ข้อความจากคลังภาษาจีน (zh-kb-astro) เมื่ออยู่ในโหมดจีน ไม่เช่นนั้นใช้ภาษาไทย */
  var isEn = function () { return !!(window.LQI18N && window.LQI18N.lang === "en"); };
  // อังกฤษ: คลัง i18n/en-kb-astro.js (โครงสร้างเดียวกับ zh-kb-astro.js) แทนข้อความไทยในการ์ด
  var zk = function (key, field, th) {
    if (!isZh() && !isEn()) return th;
    var D = isEn() ? window.FORTUNE_EN && window.FORTUNE_EN.astro : window.FORTUNE_ZH && window.FORTUNE_ZH.astro, it = D && D.items[key], v = it && it[field];
    if (v == null) return th;
    v = Array.isArray(v) ? v[0] : v;
    if (!isEn()) return v;
    // ชื่อ (n) ใช้กลางประโยค "passing through your sixth house" จึงตัด "the " นำหน้า ไม่ขึ้นต้นตัวใหญ่
    return field === "n" ? String(v).replace(/^the /i, "") : String(v).charAt(0).toUpperCase() + String(v).slice(1);
  };
  var sn = function (i) { return T("astro.sign." + i, KB.SIGNS[i].th); };              // ชื่อราศีสั้น
  var sName = function (i) { return T("astro.signName", "ราศี{s}", { s: sn(i) }); };     // "ราศีเมษ" / "白羊座"
  var elName = function (k) { return T("astro.el." + k, KB.ELEMENTS[k].th); };
  var modeName = function (k) { return T("astro.mode." + k, KB.MODES[k].th); };
  var kwList = function (i) { return isZh() ? T("astro.kw." + i, KB.SIGNS[i].kw.join(" · ")).split(" · ") : KB.SIGNS[i].kw; };

  var tabs = [["tabChart", "panelChart"], ["tabSigns", "panelSigns"]];
  function selectTab(id, focus) {
    tabs.forEach(function (t) { var b = document.getElementById(t[0]), on = t[0] === id; b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1; document.getElementById(t[1]).hidden = !on; if (on && focus) b.focus(); });
  }
  tabs.forEach(function (t, i) {
    var b = document.getElementById(t[0]);
    b.addEventListener("click", function () { selectTab(t[0]); });
    b.addEventListener("keydown", function (e) { var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (d) { e.preventDefault(); selectTab(tabs[(i + d + tabs.length) % tabs.length][0], true); } });
  });

  function fillSelects() {
    var dv = $("#asDay").value, mv = $("#asMonth").value, pv = $("#asProv").value;
    $("#asDay").innerHTML = '<option value="">' + esc(T("astro.optDay", "วันที่")) + "</option>" + Array.from({ length: 31 }, function (_, i) { return '<option value="' + (i + 1) + '">' + esc(T("astro.dayN", "{d}", { d: i + 1 })) + "</option>"; }).join("");
    $("#asMonth").innerHTML = '<option value="">' + esc(T("astro.optMonth", "เดือน")) + "</option>" + HSKB.months.map(function (m, i) { return '<option value="' + (i + 1) + '">' + esc(T("astro.month." + (i + 1), m)) + "</option>"; }).join("");
    $("#asProv").innerHTML = HSKB.provinces.map(function (p, i) { return '<option value="' + i + '">' + esc(T("astro.prov." + i, p[0])) + "</option>"; }).join("") + '<option value="custom">' + esc(T("astro.provCustom", "กำหนดละติจูด/ลองจิจูดเอง")) + "</option>";
    $("#asDay").value = dv; $("#asMonth").value = mv; if (pv) $("#asProv").value = pv;
  }
  fillSelects();
  $("#asProv").addEventListener("change", function () { $("#asLatLon").hidden = this.value !== "custom"; });
  $("#asNoTime").addEventListener("change", function () { $("#asTime").disabled = this.checked; if (this.checked) $("#asTime").value = ""; });

  var stats = FK.statsPanel({
    box: "asStats", toggle: "asStatsOn", clear: "asStatsClear", key: "as-stats", prefKey: "as-prefs",
    render: function (s) { var nm = function (k) { return KB.SIGNS[k] ? sn(k) : k; }; return '<p class="fk-small">' + esc(T("astro.statSun", "ราศีอาทิตย์")) + "</p>" + FK.bars(s.sun, s.total, nm, 5) + '<p class="fk-small">' + esc(T("astro.statMoon", "ราศีจันทร์")) + "</p>" + FK.bars(s.moon, s.total, nm, 3); }
  });

  function wheel(C) {
    var cx = 160, cy = 160, R = 150, r = 112, out = [];
    // วงราศี: เมษเริ่มทางซ้าย (มุม 180°) ทวนเข็มนาฬิกาตามธรรมเนียมแผนภูมิ
    var pt = function (lon, rad) { var a = (180 - lon) * Math.PI / 180; return [cx + rad * Math.cos(a), cy - rad * Math.sin(a)]; };
    for (var i = 0; i < 12; i++) {
      var a0 = pt(i * 30, R), a1 = pt(i * 30, r), mid = pt(i * 30 + 15, (R + r) / 2), S = KB.SIGNS[i];
      out.push('<line x1="' + a0[0].toFixed(1) + '" y1="' + a0[1].toFixed(1) + '" x2="' + a1[0].toFixed(1) + '" y2="' + a1[1].toFixed(1) + '" stroke="#c9d0ea"/>');
      out.push('<text x="' + mid[0].toFixed(1) + '" y="' + mid[1].toFixed(1) + '" text-anchor="middle" dominant-baseline="central" font-size="17" fill="' + EL_COL[S.el] + '">' + g(i) + "</text>");
    }
    out.unshift('<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" fill="#fff" stroke="#b9c1dd"/><circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="#f5f7fc" stroke="#b9c1dd"/>');
    var mark = function (p, sym, col, rad, lbl) {
      if (!p) return;
      var q = pt(p.lon, rad), e = pt(p.lon, r);
      out.push('<line x1="' + cx + '" y1="' + cy + '" x2="' + e[0].toFixed(1) + '" y2="' + e[1].toFixed(1) + '" stroke="' + col + '" stroke-width="1.5" opacity=".5"/>');
      var qx = q[0].toFixed(1), qy = q[1].toFixed(1);
      out.push('<circle cx="' + qx + '" cy="' + qy + '" r="' + (lbl ? 19 : 15) + '" fill="' + col + '"/>' +
        '<text x="' + qx + '" y="' + qy + '" text-anchor="middle" dominant-baseline="central" font-size="16" fill="#fff" font-weight="600">' + sym + "</text>");
    };
    mark(C.sun, "☉︎", "#e8590c", 88); mark(C.moon, "☽︎", "#5f3dc4", 62); mark(C.asc, "ASC", "#0891b2", 34, true); // ป้าย ASC 16 หน่วย (≥ 12 px ที่จอ 320 px) ในวงใหญ่ขึ้น
    var aria = T("astro.wheelAria", "แผนภูมิราศี: อาทิตย์{sun} จันทร์{moon}", { sun: sn(C.sun.sign), moon: sn(C.moon.sign) }) + (C.asc ? T("astro.wheelAriaAsc", " ลัคนา{asc}", { asc: sn(C.asc.sign) }) : "");
    return '<svg class="as-wheel" viewBox="0 0 320 320" role="img" aria-label="' + esc(aria) + '">' + out.join("") + "</svg>";
  }
  function bigCard(role, p, sub, alt) {
    if (!p) return '<div class="as-big muted"><p class="as-role">' + esc(role) + '</p><p class="as-gl">?</p><p>' + esc(T("astro.noAsc", "ระบุเวลาและสถานที่เกิดเพื่อคำนวณลัคนา")) + "</p></div>";
    var S = KB.SIGNS[p.sign];
    return '<div class="as-big" style="--c:' + EL_COL[S.el] + '"><p class="as-role">' + esc(role) + '</p><p class="as-gl" aria-hidden="true">' + g(p.sign) + "</p><h3>" + esc(sName(p.sign)) + ' <small lang="en">' + S.en + "</small></h3><p class=\"fk-small\">" + Math.floor(p.deg) + "° · " + esc(elName(S.el)) + "</p>" + (alt ? '<p class="as-alt">' + esc(alt) + "</p>" : "") + '<p class="as-sub">' + esc(sub) + "</p></div>";
  }
  function dateErr(y, m, d, th) {
    if (!(y >= 1900 && y <= 2100)) return T("astro.err.year", th);
    if (!(m >= 1 && m <= 12)) return T("astro.err.month", th);
    return T("astro.err.day", th);
  }
  function readInput() {
    var d = +$("#asDay").value, m = +$("#asMonth").value, raw = $("#asYear").value.trim();
    var era = document.querySelector('input[name="asEra"]:checked').value, y = HS.toCE(+raw, era), err = HS.validateDate(y, m, d);
    if (err) return { err: dateErr(y, m, d, err) };
    var tm = /^(\d{1,2}):(\d{2})/.exec($("#asTime").value || ""), time = !$("#asNoTime").checked && tm ? { h: +tm[1], mi: +tm[2] } : null;
    var lat, lon, pv = $("#asProv").value;
    if (pv === "custom") { lat = parseFloat($("#asLat").value); lon = parseFloat($("#asLon").value); if (!isFinite(lat) || !isFinite(lon) || Math.abs(lat) > 66 || Math.abs(lon) > 180) return { err: T("astro.err.latlon", "ละติจูด/ลองจิจูดไม่ถูกต้อง (ละติจูดไม่เกิน ±66°)") }; }
    else { var P = HSKB.provinces[+pv]; lat = P[1]; lon = P[2]; }
    return { y: y, m: m, d: d, time: time, tz: +$("#asTz").value, lat: lat, lon: lon };
  }
  $("#asForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var inp = readInput(); $("#asMsg").textContent = inp.err || "";
    if (inp.err) return;
    showChart(AS.chart(inp));
  });
  var topicOf = function (id) { return (FK.readings[id] || {}).topic || "overall"; };
  /** quiet = วาดใหม่ตอนเปลี่ยนภาษา (ไม่นับสถิติ ไม่ย้ายโฟกัส ไม่รีเซ็ตเวลาบูธ) */
  /* item 177: the closed "สิ่งที่ควรระวัง" section after the natal reading, only inside the Saturn-return window (nothing unless
     LENSIQ_FORTUNE_CAUTIONS and LENSIQ_FORTUNE_CAUTIONS_CN_WEST are on) */
  function mountCaution(C) {
    var LQC = window.LQFortuneCaution, wrap = $("#asReadWrap");
    if (!LQC || !wrap) return;
    var t = new Date(), now = { y: t.getFullYear(), m: t.getMonth() + 1, d: t.getDate() }, items = AS.cautionItems(C.input, now);
    if (!items.length) return;
    var host = document.createElement("div");
    host.id = "asCaution";
    wrap.appendChild(host);
    if (!LQC.mount(host, { domain: "astro", facts: { items: items }, period: AS.cautionPeriod(C.input, now) })) wrap.removeChild(host);
  }
  function showChart(C, quiet) {
    st.chart = C;
    var alt = function (a) { return a ? T("astro.moonAlt", "วันนั้นดวงจันทร์ย้ายจากราศี{a}ไปราศี{b} ระบุเวลาเกิดเพื่อความแม่นยำ", { a: sn(a[0]), b: sn(a[1]) }) : ""; };
    $("#asResult").hidden = false;
    $("#asWheel").innerHTML = wheel(C);
    $("#asBig").innerHTML = bigCard(T("astro.roleSun", "☉ ราศีอาทิตย์ · ตัวตน"), C.sun, kwList(C.sun.sign).join(" · "), C.sunAlt ? T("astro.sunAlt", "วันนั้นดวงอาทิตย์ย้ายราศีพอดี ระบุเวลาเกิดเพื่อความแม่นยำ") : "") +
      bigCard(T("astro.roleMoon", "☽ ราศีจันทร์ · อารมณ์"), C.moon, zk("moon." + C.moon.sign, "p", KB.SIGNS[C.moon.sign].moon[0]), alt(C.moonAlt)) +
      bigCard(T("astro.roleAsc", "ASC ลัคนา · ภาพลักษณ์"), C.asc, C.asc ? zk("asc." + C.asc.sign, "c", KB.SIGNS[C.asc.sign].rise[0]) : "");
    var tot = 0; Object.keys(C.elements).forEach(function (k) { tot += C.elements[k]; });
    $("#asBal").innerHTML = "<h3>" + esc(T("astro.balance", "สมดุลธาตุ")) + "</h3>" + Object.keys(C.elements).map(function (k) { return '<div class="elbar"><span>' + esc(elName(k)) + '</span><i style="--w:' + Math.round(C.elements[k] / tot * 100) + "%;--c:" + EL_COL[k] + '"></i><b>' + C.elements[k] + "</b></div>"; }).join("") +
      '<p class="fk-small">' + esc(T("astro.domLabel", "ธาตุเด่น:")) + " <b>" + esc(elName(C.dominant)) + "</b> · " + esc(modeName(C.dominantMode)) + " " + esc(T("astro.weights", "(น้ำหนัก อาทิตย์ 3 · จันทร์ 2 · ลัคนา 2)")) + "</p>";
    var tp = quiet ? topicOf("asRd") : "overall";
    $("#asReadWrap").innerHTML = FK.readingBlock("asRd", T("astro.rdTitle", "คำทำนายตามแผนภูมิเกิด"), true, tp);
    FK.bindReading("asRd", "astro", function (topic) { return AS.buildFacts(C, topic); }, { withTopics: true, topic: tp, period: "base" });
    mountPeriod(C);
    mountCaution(C);
    renderDaily(C.sun.sign, "#asDaily", "asDayRd", quiet);
    if (quiet) return;
    stats.add({ sun: C.sun.sign, moon: C.moon.sign, asc: C.asc ? C.asc.sign : null });
    $("#asResTitle").focus(); kiosk.touch();
  }
  /* period layer "ดวงช่วงนี้" (fortune-period.js; only when LQPeriod.enabled()): the Sun's sign of this period as a house from the natal Sun */
  function mountPeriod(C) {
    var LP = window.LQPeriod, wrap = $("#asReadWrap");
    if (!LP || !LP.enabled() || !wrap) return;
    var host = document.createElement("div"), L0 = window.LQI18N && String(window.LQI18N.lang), lang = L0 === "zh" || L0 === "en" ? L0 : "th", period = LP.signPeriod(Date.now());
    host.id = "asPeriodHost"; wrap.appendChild(host);
    LP.mount(host, { id: "asPeriod", period: period, lang: lang, FA: window.FortuneAI, domain: "astro", topic: "overall", method: "methodAstro",
      factsFn: function (rng) { return AS.periodFacts(C.sun.sign, period, { topic: "overall", rng: rng }); } });
  }
  function renderDaily(sign, sel, rid, quiet) {
    var D = AS.daily(sign), H = KB.HOUSES[D.house], hk = "house." + D.house, tp = quiet ? topicOf(rid) : "overall";
    $(sel).innerHTML = '<div class="fk-block"><h3>' + esc(T("astro.dailyH", "ดวงวันนี้ของชาว{sign}", { sign: sName(sign) })) + "</h3><p>" +
      esc(T("astro.dailyMoon1", "ดวงจันทร์วันนี้อยู่ราศี")) + "<b>" + esc(sn(D.moon.sign)) + "</b> " + g(D.moon.sign) + " " + esc(T("astro.dailyMoon2", "— ผ่าน")) + "<b>" + esc(zk(hk, "n", H.th)) + "</b>" + esc(T("astro.dailyMoon3", " นับจากราศีของคุณ")) + "</p><p>" + esc(zk(hk, "o", H.o)) +
      '</p><p class="fk-small">' + esc(T("astro.dailyNote", "ดวงจันทร์ย้ายราศีทุก 2–3 วัน คำทำนายรายวันจึงเปลี่ยนตาม")) + "</p></div>" + FK.readingBlock(rid, T("astro.dailyRdTitle", "คำทำนายวันนี้"), true, tp);
    FK.bindReading(rid, "astro", function (topic) { return AS.dailyFacts(sign, D, topic); }, { withTopics: true, topic: tp, period: "d" });
  }
  function reset() { $("#asResult").hidden = true; $("#asCardImg").hidden = true; $("#asForm").reset(); $("#asTime").disabled = false; $("#asLatLon").hidden = true; st.chart = null; }
  $("#asAgain").addEventListener("click", function () { FK.dropTick(); reset(); $("#asForm").scrollIntoView({ block: "start" }); });
  $("#asPrint").addEventListener("click", function () { window.print(); });
  $("#asShare").addEventListener("click", function () {
    var C = st.chart; if (!C) return;
    var lines = (FK.readings.asRd || {}).lines || [], trio = [["☉", C.sun], ["☽", C.moon], ["ASC", C.asc]].filter(function (x) { return x[1]; });
    var E = C.dominant;
    FK.share(this, {
      kind: T("astro.cardKind", "ราศีตะวันตก"), glow: "rgba(34,211,238,.32)", artH: 360,
      title: trio.map(function (x) { return sn(x[1].sign); }).join(" · "), sub: T("astro.cardSub", "อาทิตย์ · จันทร์") + (C.asc ? T("astro.cardSubAsc", " · ลัคนา") : ""),
      msgs: (lines.length >= 2 ? lines.slice(0, 2) : [zk("sun." + C.sun.sign, "p", KB.SIGNS[C.sun.sign].p[0]), zk("moon." + C.moon.sign, "p", KB.SIGNS[C.moon.sign].moon[0])]).concat([T("astro.cardDom", "ธาตุเด่น: {el} — {kw}", { el: elName(E), kw: T("astro.elkw." + E, KB.ELEMENTS[E].kw) })]),
      foot: T("astro.cardFoot", KB.disclaimerShort + " · ราศีแบบสายนะ (Tropical)"),
      art: function (c, x, y, w, h) {
        var n = trio.length, cw = 220, gap = 30, x0 = x + (w - (n * cw + (n - 1) * gap)) / 2;
        trio.forEach(function (t, i) {
          var S = KB.SIGNS[t[1].sign], xx = x0 + i * (cw + gap);
          FK.rr(c, xx, y + 20, cw, h - 40, 28); c.fillStyle = "rgba(255,255,255,.09)"; c.fill();
          c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#a5f3fc"; c.font = "600 34px Prompt, sans-serif"; c.fillText(t[0], xx + cw / 2, y + 70);
          c.fillStyle = "#fff"; c.font = "120px 'Segoe UI Symbol','Apple Symbols','Noto Sans Symbols',serif"; c.fillText(S.gl + "︎", xx + cw / 2, y + 180);
          c.font = "600 40px Prompt, sans-serif"; c.fillStyle = "#f3c969"; c.fillText(sn(t[1].sign), xx + cw / 2, y + 290);
        });
      }
    }, "lensiq-astro.jpg", $("#asCardImg"), T("astro.shareTitle", "ราศีตะวันตก — LENSIQ"));
  });

  /* ราศีทั้ง 12 (เลือกราศีอาทิตย์เร็ว ๆ) */
  function renderGrid() {
    $("#asSignGrid").innerHTML = KB.SIGNS.map(function (S, i) { return '<button type="button" class="as-sign" data-i="' + i + '" aria-pressed="' + String(st.sign === i) + '" style="--c:' + EL_COL[S.el] + '"><span class="as-gl" aria-hidden="true">' + g(i) + "</span><b>" + esc(sn(i)) + "</b><small>" + esc(T("astro.dates." + i, S.dates)) + "</small></button>"; }).join("");
  }
  function showSign(i, quiet) {
    var S = KB.SIGNS[i]; st.sign = i;
    document.querySelectorAll(".as-sign").forEach(function (x) { x.setAttribute("aria-pressed", String(+x.dataset.i === i)); });
    $("#asSignRes").hidden = false;
    $("#asSignRes").innerHTML = '<div class="fk-block"><h2 tabindex="-1" id="asSignTitle">' + g(i) + " " + esc(sName(i)) + ' <small lang="en">' + S.en + '</small></h2><p class="fk-small">' + esc(T("astro.dates." + i, S.dates)) + " · " + esc(elName(S.el)) + " · " + esc(modeName(S.mode)) + " · " + esc(T("astro.rulerLabel", "ดาวเจ้าเรือน{r}", { r: T("astro.ruler." + i, S.ruler) })) + '</p><ul class="fk-chips">' + kwList(i).map(function (k) { return "<li>" + esc(k) + "</li>"; }).join("") + "</ul><p>" + esc(zk("sun." + i, "p", S.p[0])) + "</p></div><div id=\"asSignDaily\"></div>";
    renderDaily(i, "#asSignDaily", "asSignDayRd", quiet);
    if (quiet) return;
    stats.add({ sun: i, quick: 1 });
    $("#asSignTitle").focus();
  }
  renderGrid();
  $("#asSignGrid").addEventListener("click", function (e) {
    var b = e.target.closest(".as-sign"); if (!b) return;
    showSign(+b.dataset.i);
  });

  var kiosk = FK.kiosk({ toggle: "asKiosk", exit: "asKioskExit", idle: "asIdle", busy: function () { return !$("#asResult").hidden || !$("#asSignRes").hidden; }, reset: function () { reset(); $("#asSignRes").hidden = true; st.sign = null; selectTab("tabChart"); } });
  // citation list: back office / docs only (owner order 2026-11-12, tools/fortune-sources.mjs)
  // เปลี่ยนภาษา: วาดข้อความที่สร้างจาก JS ใหม่ทั้งหมด และเรียบเรียงคำทำนายใหม่ (facts เดิม ภาษาใหม่)
  window.addEventListener("lq-lang", function (e) {
    if (e && e.detail && e.detail.init && !isZh()) return;
    fillSelects(); renderGrid(); stats.render(); $("#asMsg").textContent = "";
    if (st.chart && !$("#asResult").hidden) showChart(st.chart, true);
    if (st.sign != null && !$("#asSignRes").hidden) showSign(st.sign, true);
  });
  if (location.hash === "#signs") selectTab("tabSigns");
  window.__as = { state: st, showChart: showChart };
})();
