"use strict";
// tests/unit/fortune-print-gaps10.test.js — fortune-print relock10 (2026-12-04), Fable review of eab2c92d (NO), owner inbox entries
// 63 / 73: with "include personal details" OFF nothing the person typed is printed, and the derived values the owner drops (BaZi day /
// hour pillars, exact ages, degrees) are not printed either; weekday, sign, animal year, element and the Day Master stay.
// Written before the fix; must fail on eab2c92d.
//   G1  a 1-character name the Thai reading writes as "คุณ" + name ("คุณ明", "คุณฮ", "คุณQ", "คุณฬ") is found (paper and share
//       card); "คุณค่า" with a name "ค" is not a hit (a tone mark follows)
//   G2  a name typed with < > { } is found in the form the pages print it (palm.js / faceread.js / fortune-ai.js strip those
//       characters before writing it into the reading): paper and share card
//   G3  OFF: a text holding the person's BaZi day or hour pillar (worked out from the birth date and time), three or more pillars in
//       a row ("庚午 辛巳 庚辰 庚辰"), or an exact age ("อายุ 43 ปี", "ตอน 43 ปี", "43岁", "age 43") is not printed; the Day Master,
//       the month pillar, today's / this month's pillar, durations and the method notes stay; without a birth date (palm, face) an
//       age text stays; ON prints all as before. The BaZi luck-pillar table (ages) and the report's pillar line are marked
//       data-lq-derived at the source
//   G4  numbers: the score breakdown and the sum are marked data-lq-typed="numbers" (their digits do not print); the share card of
//       the numbers page with personal details off has no line holding a number from the typed value
//   G5  report: "จัดทำสำหรับ <name>" is marked data-lq-typed (a name cleared from the field after the report is made is still not
//       printed)
//   D2+ (relock7 follow-up) a synastry orb with a whole number "(2°)" is not printed with OFF; "trine (120°)", "(60°)" stay
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const LP = require("../../fortune-print.js");
const SP = require("../../fortune-share.js");

const ROOT = path.join(__dirname, "..", "..");
const SRC = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const per = (birth, more) => Object.assign({ birth, names: [], ages: [], typed: [], partner: [], free: [] }, more || {});
const OFF = (t, p, lang) => LP.paperText(t, p, { include: false, lang: lang || "th" });
const ON = (t, p, lang) => LP.paperText(t, p, { include: true, lang: lang || "th" });
const card = (page, gist, personal, lang) => SP.cardModel({ page, lang: lang || "th", gist, date: new Date(2026, 11, 4), link: "https://example.test/x.html", personal }).text;

test("G1 a 1-character name written as คุณ + name is found (paper and share card); คุณค่า is not a hit", () => {
  const cases = [
    ["明", "เมื่อวางดาวลงในดวงชาตาของคุณ明 จะเห็นจุดที่ส่งเสริมกันชัดเจน"],
    ["ฮ", "ตามตำราโหราศาสตร์ไทย ดาวสำคัญในดวงของคุณฮมีเรื่องให้อ่านหลายเรื่อง"],
    ["Q", "ดวงชาตาของคุณQอ่านจากวันเกิดและตำแหน่งดาวตามตำราโหราศาสตร์ไทย"],
    ["ฬ", "เมื่อวางดาวลงในดวงชาตาของคุณฬ จะเห็นจุดที่ส่งเสริมกันชัดเจน"],
    ["明", "ซึ่งมือของคุณ明อ่านได้หลายเรื่อง"],
  ];
  const bad = [];
  for (const [nm, t] of cases) {
    const p = per("", { names: [nm], free: [nm] });
    const r = OFF(t, p, "th");
    if (r !== LP.NEUTRAL.th) bad.push(`paper "${t}" -> "${r}"`);
    const c = card("horoscope", t, p);
    if (c.includes("คุณ" + nm)) bad.push(`card ${nm}: ${c.split("\n").find(l => l.includes("คุณ" + nm))}`);
    if (ON(t, p, "th") !== t) bad.push("ON changed: " + t);
  }
  assert.deepEqual(bad, []);
  // not every Thai word after คุณ: "คุณค่า" (a tone mark follows ค), with a name "ค"
  const pk = per("", { names: ["ค"], free: ["ค"] });
  assert.equal(OFF("งานนี้มีคุณค่ามาก", pk, "th"), "งานนี้มีคุณค่ามาก");
  assert.ok(card("horoscope", "งานนี้มีคุณค่ามาก", pk).includes("งานนี้มีคุณค่ามาก"), "card keeps คุณค่า");
});

test("G2 a name typed with < > { } is found as the pages print it (stripped), on paper and on the share card", () => {
  const cases = [["<มานี>", "ตามตำราลายมือ มือของคุณมานีมีลักษณะที่ส่งเสริมกันมากกว่าขัดกัน"], ["ส{ม}ใจqx", "มือของคุณสมใจqxอ่านได้หลายเรื่อง"],
    ["{ทองดี}", "ดูจากโครงหน้าของคุณทองดี ตำราโหงวเฮ้งว่าไว้ดังนี้"]];
  const bad = [];
  for (const [typed, t] of cases) {
    const p = per("", { names: [typed], free: [typed] });
    const r = OFF(t, p, "th");
    if (r !== LP.NEUTRAL.th) bad.push(`paper "${t}" -> "${r}"`);
    const shown = typed.replace(/[<>{}]/g, "");
    if (card("palm", t, p).includes(shown)) bad.push("card holds " + shown);
  }
  assert.deepEqual(bad, []);
});

// birth 15 May 1990 07:30: day pillar 庚辰, hour pillar 庚辰 (year 庚午, month 辛巳); today's pillar on 4 Dec 2026 is 壬子
const TH = per("15 พฤษภาคม 2533 07:30"), EN = per("15 May 1990 07:30"), ZH = per("15日 5月 1990 07:30");
const NOBIRTH = per("");

test("G3 OFF: the person's day / hour pillar, a pillar sequence and exact ages are not printed; Day Master and the rest stay", () => {
  const gone = [
    ["ผลหลักที่ควรจำไว้คือแปดอักษร 庚午 辛巳 庚辰 庚辰 และเจ้าชะตาทอง", TH, "th"],
    ["เสา 庚辰 คือเสายาม ตำราใช้ดูบุตร ศิษย์หรือรุ่นน้อง ความคิดที่ยังไม่ออกดอก", TH, "th"],
    ["จุดที่เด่นที่สุดครั้งนี้คือแปดอักษร 己巳 丙子 丙寅 壬辰 และเจ้าชะตาไฟ", TH, "th"],
    ["แปดอักษร 己巳 丙子 丙寅", NOBIRTH, "th"],
    ["日柱庚辰的日支为配偶宫，主气属印。", ZH, "zh"], ["时柱庚辰主子女、学生晚辈、尚在酝酿的想法和晚年。", ZH, "zh"],
    ["Your day pillar 庚辰 sits on the spouse palace.", EN, "en"],
    ["วัยจร 10 ปี (大运) · เริ่มอายุ 3.1 ปี · เดินทวนเข็ม", TH, "th"],
    ["วัยจรถัดไปเริ่มที่อายุ 43 ปี คือเสา 丙子 ก้านเป็นกลุ่มหน้าที่", TH, "th"],
    ["และช่วงปลายมีภารกิจที่ให้ความหมายตอนอายุ 42 ปี วัยจรสิบปีใหม่เข้าสู่เสา 辛巳", TH, "th"],
    ["การงาน สูงสุดราวอายุ 45 · ควรระวังราวอายุ 94", TH, "th"], ["八字 อายุ 3 · เข้าวัยจร 庚辰 · ช่วงเพื่อนร่วมทาง (比劫)", TH, "th"],
    ["ตอน 43 ปี วัยจรสิบปีของกลุ่มหน้าที่เริ่มต้น", TH, "th"], ["เมื่อ 53 ปี วัยจรสิบปีของกลุ่มทรัพย์ตามมา", TH, "th"],
    ["เส้นกราฟชี้ว่าด้านการงานเด่นที่สุดราวอายุ 45 ปี ช่วงนั้นเหมาะกับการรับบทบาทใหม่", TH, "th"],
    ["43岁时转入大运丙子，天干为官杀。", ZH, "zh"], ["十年大运 · 3.1 岁起运 · 逆行", ZH, "zh"],
    ["Your next 10-year luck pillar begins at age 43 with 丙子.", EN, "en"], ["Peaks around age 45 · take care around age 94", EN, "en"],
  ];
  const bad = [];
  for (const [t, p, lang] of gone) { const r = OFF(t, p, lang); if (r) bad.push(`"${t}" -> "${r}"`); }
  assert.deepEqual(bad, [], "printed with OFF");
  const keep = [
    ["ในส่วนของเจ้าชะตา (日主) พบทองหยาง (เกิง 庚) สะท้อนความเด็ดขาด", TH, "th"], ["ปีมะเมีย ธาตุทอง", TH, "th"],
    ["เสา 辛巳 คือเสาเดือน ที่ตำราให้น้ำหนักมาก", TH, "th"], ["ปาจื้อวันนี้: 壬子 水 น้ำ", TH, "th"],
    ["ธันวาคม (庚子) · เดือนแห่งการบริหารทรัพย์", TH, "th"], ["วัยจร 10 ปี (大运)", TH, "th"], ["ระดับพลังเฉลี่ยทุก 6 ปี (0–100)", TH, "th"],
    ["เสาวัน: จากเลขวันจูเลียน (1 ม.ค. 2000 = 戊午) รอบ 60 วัน", TH, "th"], ["日主庚金（阳金），果断坦率。", ZH, "zh"],
    ["Today's BaZi: 壬子 水 Water", EN, "en"], ["Your Day Master is Yang Metal (庚).", EN, "en"],
    ["อายุ 30 ปีเป็นช่วงทำงาน", NOBIRTH, "th"], ["Walk for 15 minutes a day.", EN, "en"],
  ];
  for (const [t, p, lang] of keep) assert.equal(OFF(t, p, lang), t, "kept: " + t);
  for (const [t, p, lang] of gone) assert.equal(ON(t, p, lang), t, "ON unchanged: " + t);
});

test("G3 structural: the BaZi luck-pillar table and the report's pillar line are marked data-lq-derived", () => {
  const lc = SRC("lifecal-ui.js"), i = lc.indexOf('"lc.luckCap"');
  assert.ok(i >= 0, "lifecal-ui.js: lc.luckCap");
  assert.match(lc.slice(lc.lastIndexOf("\n", i), i), /<table[^']*data-lq-derived/, "lifecal-ui.js: the luck-pillar table (start age, ages) is not marked");
  const rp = SRC("report.js"), j = rp.indexOf('class: "rp-headline"');
  assert.ok(j >= 0, "report.js: rp-headline");
  assert.match(rp.slice(j - 200, j + 200), /data-lq-derived/, "report.js: the pillar headline is not marked");
});

test("G4 numbers: the breakdown and the sum are typed-number blocks; the numbers card drops lines holding a number", () => {
  const nm = SRC("numbers.html");
  assert.match(nm, /data-lq-typed="numbers"[^>]*>\s*<h3 data-i18n="numbers\.h31">|<div class="nm-block" data-lq-typed="numbers">\s*<h3 data-i18n="numbers\.h31">/, "#nmBreak block not marked");
  assert.match(nm, /id="nmSum"[^>]*data-lq-typed="numbers"|data-lq-typed="numbers"[^>]*id="nmSum"/, "#nmSum not marked");
  const gist = "ช่วงนี้เบอร์นี้ช่วยเรื่องการติดต่อและการพูดคุย  สิ่งที่ควรจำไว้คือเบอร์มือถือ คะแนน 52/100 และผลรวม 30";
  const t = card("numbers", gist, per("", { typed: ["0891112233"], free: ["0891112233"] }));
  assert.ok(!/ผลรวม\s*30|52\/100/.test(t), "numbers card holds the sum / score: " + t);
  assert.ok(t.includes("ช่วงนี้เบอร์นี้ช่วยเรื่องการติดต่อ"), "numbers card keeps the line without a number: " + t);
  for (const [lang, g] of [["en", "This number helps you talk to people. Remember: mobile number, score 52/100, sum 30."],
    ["zh", "这个号码有助于沟通。请记住：手机号码，得分52/100，和数30。"]]) {
    const x = card("numbers", g, per("", { typed: ["0891112233"] }), lang);
    assert.ok(!/30|52\/100/.test(x.split("\n").slice(2).join("\n").replace(/1323/g, "")), lang + " numbers card holds the sum: " + x);
  }
});

test("G5 report: the 'prepared for' line is marked data-lq-typed at the source", () => {
  const rp = SRC("report.js"), i = rp.indexOf('class: "rp-for"');
  assert.ok(i >= 0, "report.js: rp-for");
  assert.match(rp.slice(i - 120, i + 200), /"data-lq-typed"/, "report.js: rp-for not marked data-lq-typed");
});

test("D2+ a whole-number synastry orb '(2°)' is not printed with OFF; aspect angles stay", () => {
  const P = per("15 August 1990");
  for (const [t, lang] of [["ดาวศุกร์ของ A มุม 120° ดาวอังคารของ B (2°)", "th"], ["A's Venus trine B's Mars (2°)", "en"], ["A的金星与B的火星拱相（120°） (3°)。", "zh"],
    ["A's Sun square B's Moon (8°).", "en"]]) assert.equal(OFF(t, P, lang), "", "orb printed: " + t);
  for (const t of ["trine (120°)", "sextile (60°)", "square (90°)"]) assert.equal(OFF(t, P, "en"), t, "kept: " + t);
});
