"use strict";
// tests/unit/fortune-print-nousertext.test.js — owner inbox entry 63 item 2 (2026-12-04): "change the design, not the filter".
// Written before the change; must fail on 80d9a7f3. With "include personal details" OFF the paper never tries to clean free text:
//   U1  no user-typed text at all (question, names, partner names, notes, a phone number): a text that holds one is not printed;
//       a neutral line in the page language is printed instead (LQPrint.NEUTRAL th / en / zh), never the typed text
//   U2  every H1 / G1 example of signrange6 / signrange7 (and Fable's list) is not on paper: the sentence holding the person's or
//       the partner's date is not printed at all (no date piece, no shell, no partner weekday); no birth / partner date anywhere
//   U3  the month-name word filter does not run over generated sentences: "You may find luck this month. It may rain." stays intact
//       with a May birth month (own and partner); "May you find peace." stays
//   U4  generated sentences without personal data print unchanged (sign ranges with their label, the period label, other dates)
//   U5  ON: every text prints as it is (as before)
//   U6  fromDom wiring: OFF goes through LQPrint.paperText (no scrubText over generated text); the short A4 and the 80 mm
//       receipt are built from that model, so they carry no typed text and no personal date either
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const LP = require("../../fortune-print.js");

const per = (birth, more) => Object.assign({ birth, names: [], ages: [], typed: [], partner: [] }, more || {});
const OFF = (t, p, lang) => LP.paperText(t, p, { include: false, lang: lang || "en" });
const ON = (t, p, lang) => LP.paperText(t, p, { include: true, lang: lang || "en" });

const TH5 = per("15 สิงหาคม 2533", { typed: ["5", "9", "กันยายน", "2535"], partner: ["5 กันยายน 2535"] });
const TH20 = per("15 สิงหาคม 2533", { typed: ["20", "9", "กันยายน", "2535"], partner: ["20 กันยายน 2535"] });
const EN5 = per("15 August 1990", { typed: ["5", "9", "September", "1992"], partner: ["5 September 1992"] });
const EN20 = per("15 August 1990", { typed: ["20", "9", "September", "1992"], partner: ["20 September 1992"] });
const ZH5 = per("15日 8月 2533", { typed: ["5", "9", "9月", "1992"], partner: ["5 9月 1992"] });
const ZH20 = per("15日 8月 2533", { typed: ["20", "9", "9月", "1992"], partner: ["20 9月 1992"] });
const y = new Date().getFullYear();

// [text, personal, lang, pieces that must not be on paper]
const H1G1 = [
  ["คู่ของคุณเกิด 5 ก.ย. นิสัยดี", TH5, "th", ["5 ก.ย.", "ก.ย."]],
  ["คู่ของคุณเกิด 5 กันยายน นิสัยดี", TH5, "th", ["กันยายน"]],
  ["Partner born 5 Sep, a calm sign.", EN5, "en", ["5 Sep", "Sep"]],
  ["Partner born Sep 5, a calm sign.", EN5, "en", ["Sep 5", "Sep"]],
  ["Partner born 5th of September.", EN5, "en", ["September"]],
  ["伴侣出生 9 月 5 号，性格温和", ZH5, "zh", ["9 月 5 号", "月", "号"]],
  ["伴侣出生9月5日，性格温和", ZH5, "zh", ["9月5日", "月"]],
  ["คู่ของคุณ: 5 - 9 ก.ย.", TH5, "th", ["ก.ย."]],
  ["คู่ของคุณ: 5 ก.ย. ถึง 9 ก.ย.", TH5, "th", ["ก.ย.", "ถึง"]],
  ["คู่ของคุณ: 5/9 – 9/9", TH5, "th", ["5/9", "9/9"]],
  ["Partner: Sep 5–9", EN5, "en", ["Sep"]],
  ["Partner: 5–9 Sep", EN5, "en", ["Sep"]],
  ["Partner born 5 Sep to 9 Sep", EN5, "en", ["Sep"]],
  ["伴侣：9月5日至9日", ZH5, "zh", ["月", "至"]],
  ["คู่ของคุณ: 20 - 25 ก.ย.", TH20, "th", ["ก.ย.", "25"]],
  ["Partner born 20 Sep", EN20, "en", ["Sep", "20"]],
  ["伴侣出生 9月20日至25日", ZH20, "zh", ["日至", "月", "25"]],
  ["คู่ของคุณเกิด 20 ก.ย.", TH20, "th", ["ก.ย.", "20"]],
  ["คุณเกิด 15 ส.ค. เป็นคนช่างคิด", per("15 สิงหาคม 2533"), "th", ["ส.ค.", "15"]],
  ["Born 15 Aug, you think fast.", per("15 August 1990"), "en", ["Aug", "15"]],
  ["Born Aug 15th, you think fast.", per("15 August 1990"), "en", ["Aug", "15"]],
  ["你出生于 8 月 15 号，思维敏捷", per("15日 8月 2533"), "zh", ["月", "号", "15"]],
  ["คุณกับคู่ของคุณ (วันเสาร์ · 5 ก.ย. 2535) — เข้ากันได้ดี", TH5, "th", ["วันเสาร์", "ก.ย.", "2535"]],
  ["คุณกับคู่ของคุณ (วันพุธ (กลางวัน) · 20 ก.ย. 2535) — เข้ากันได้ดี", TH20, "th", ["วันพุธ", "ก.ย.", "2535"]],
  ["You and Partner (Saturday · 5 Sep 2535): a good match", EN5, "en", ["Saturday", "Sep", "2535"]],
  ["你与对方（周六 · 1992年9月5日）——很合拍", ZH5, "zh", ["周六", "1992", "9月5日"]],
  // signrange6 P1-P3, P5 (G1)
  ["คู่ของคุณ: 20 กันยายน – 25 กันยายน", TH20, "th", ["กันยายน", "20", "25"]],
  ["ช่วงโดยประมาณ 20 ก.ย. – 25 ก.ย.", TH20, "th", ["ก.ย."]],
  ["Partner born May 20 – Jun 1", per("15 August 1990", { typed: ["20", "5", "May", "1992"], partner: ["20 May 1992"] }), "en", ["May 20", "Jun 1"]],
  ["伴侣出生 9月20日 – 9月25日", per("15日 8月 2533", { typed: ["20", "9", "9月", "2535"], partner: ["20 9月 2535"] }), "zh", ["9月20日", "9月25日"]],
  ["คู่ของคุณเกิด 20 กันยายน 2535 เป็นคนอบอุ่น", TH20, "th", ["20", "กันยายน", "2535"]],
  ["Partner born September 20 – September 25", per("15 August 1990", { typed: ["20", "9", "Sep", "1992"], partner: ["20 Sep 1992"] }), "en", ["September"]],
  ["Partner: 20 Sep – 25 Sep", EN20, "en", ["20 Sep", "25 Sep"]],
  ["Partner window: 20 Sep 2026 – 25 Sep 2026", per("15 August 1990", { typed: ["20", "9", "September", "2026"], partner: ["20 September 2026"] }), "en", ["Sep", "2026"]],
  [`ช่วงของคู่: 1 ต.ค. ${y + 543} – 5 ต.ค. ${y + 543}`, per("15 สิงหาคม 2533", { typed: ["20", "9", "กันยายน", String(y + 543)], partner: ["20 กันยายน " + (y + 543)] }), "th", [String(y + 543), "ต.ค."]],
  // entry27 E5 birth lines
  ["เกิดวันพุธที่ 15 สิงหาคม พ.ศ. 2533 (ไม่ระบุเวลา)", per("15 สิงหาคม 2533"), "th", ["15", "สิงหาคม", "2533", "พ.ศ."]],
  ["คุณเกิดวันที่ 15 ส.ค. 2533 ตรงกับวันพุธ", per("15 สิงหาคม 2533"), "th", ["15", "ส.ค.", "2533"]],
  ["ปีเกิด พ.ศ. 2533 (ค.ศ. 1990) ปีมะเมีย", per("15 สิงหาคม 2533"), "th", ["2533", "1990"]],
  ["วันเกิด 15/08/2533", per("15 สิงหาคม 2533"), "th", ["15/08", "2533"]],
  ["Born on Wednesday · 15 August 1990 (birth time unknown)", per("15 August 1990"), "en", ["15", "August", "1990"]],
  ["You were born on the 15th of August 1990, a Wednesday.", per("15 August 1990"), "en", ["15th", "August", "1990"]],
  ["Birth date 1990-08-15", per("15 August 1990"), "en", ["1990", "08-15"]],
  ["周三出生 · 1990年8月15日 (出生时间不详)", per("15 8月 1990"), "zh", ["1990", "8月", "15"]],
  ["你出生于公元1990年8月15日，星期三。", per("15 8月 1990"), "zh", ["1990", "8月", "15", "公元"]],
  ["You were born in May, so you may plan ahead.", per("15 May 1990"), "en", ["May", "born in"]],
  ["Lucky day: May 15.", per("15 May 1990"), "en", ["May", "15"]],
];

test("U2 every H1 / G1 example: the date-bearing sentence is not on paper (OFF), TH / EN / ZH", () => {
  assert.equal(typeof LP.paperText, "function", "LQPrint.paperText(text, personal, { include, lang })");
  const bad = [];
  for (const [t, p, lang, pieces] of H1G1) {
    const r = OFF(t, p, lang);
    for (const b of pieces) if (r.includes(b)) bad.push(`"${t}" -> "${r}" (${b})`);
    // not cleaned: the sentence goes whole (what is left is never a broken piece of it)
    if (r && t.includes(r) && r !== t && r.length < t.length && !/[.。!?！？]$/.test(r)) bad.push(`"${t}" -> "${r}" (a cleaned piece of the sentence)`);
  }
  assert.deepEqual(bad, []);
});

test("U2 only the sentence holding the date goes (EN / ZH); the other sentences of the text print unchanged", () => {
  assert.equal(OFF("Partner born 5 Sep, a calm sign. You work well together.", EN5, "en"), "You work well together.");
  assert.equal(OFF("你做事踏实。伴侣出生9月5日，性格温和。你们很合拍。", ZH5, "zh"), "你做事踏实。你们很合拍。");
  // Thai has no sentence mark: the whole text holding the date is not printed
  assert.equal(OFF("คู่ของคุณเกิด 5 ก.ย. นิสัยดี เข้ากันได้ดี", TH5, "th"), "");
});

test("U1 user-typed text (question, name, partner name, note, phone) is not printed; a neutral line is, TH / EN / ZH", () => {
  for (const lang of ["th", "en", "zh"]) assert.ok(LP.NEUTRAL && String(LP.NEUTRAL[lang] || "").length >= 8, "LQPrint.NEUTRAL." + lang);
  assert.equal(LP.NEUTRAL.th, "(ข้อมูลที่คุณกรอกไม่ถูกพิมพ์เพื่อความเป็นส่วนตัว)");
  const p = per("15 August 1990", { names: ["Somjaiqx"], typed: ["Will I pass the exam in March?", "Tonkhaoqx", "081-234-5678", "note: bring the red pen"] });
  const cases = [
    ["Your question: Will I pass the exam in March?", "en"], ["Somjaiqx, your reading is calm.", "en"], ["คุณ Somjaiqx เป็นคนใจดี", "th"],
    ["你与 Tonkhaoqx 很合拍。", "zh"], ["Call 0812345678 for luck", "en"], ["Note: note: bring the red pen", "en"],
  ];
  for (const [t, lang] of cases) {
    const r = OFF(t, p, lang);
    assert.equal(r, LP.NEUTRAL[lang], `"${t}" -> "${r}"`);
  }
  // a name or partner name is never cleaned out of a generated sentence (which would print the rest of it): the neutral line
  assert.equal(OFF("Somjaiqx and Tonkhaoqx (Saturday · 5 Sep 1992): a good match.", Object.assign({}, EN5, { names: ["Somjaiqx"], typed: EN5.typed.concat(["Tonkhaoqx"]) }), "en"), LP.NEUTRAL.en);
});

test("U3 no month-word filter over generated sentences: the modal 'may' stays with a May birth / partner month", () => {
  const HEDGE = "You may find luck this month. It may rain.";
  const own = per("15 May 1990");
  const partner = per("15 August 1990", { typed: ["20", "5", "May", "1992"], partner: ["20 May 1992"] });
  for (const [p, w] of [[own, "own"], [partner, "partner"]]) {
    assert.equal(OFF(HEDGE, p, "en"), HEDGE, w + ": hedges unchanged");
    assert.equal(OFF("May you find peace. Things may change.", p, "en"), "May you find peace. Things may change.", w);
    assert.equal(OFF("You might be the mayor's friend.", p, "en"), "You might be the mayor's friend.", w);
    assert.equal(OFF("March forward with care in August.", p, "en"), "March forward with care in August.", w + ": month words with no date");
  }
});

test("U4 generated text without personal data prints unchanged (sign ranges, period label, other dates)", () => {
  const keep = [
    ["ช่วงโดยประมาณ 23 ส.ค. – 22 ก.ย.", TH5, "th"], ["Virgo (Aug 23 – Sep 22)", EN5, "en"], ["处女座 · 大约日期 8月23日 – 9月22日", ZH5, "zh"],
    ["สิงห์ (17 ส.ค. – 16 ก.ย.)", per("15 สิงหาคม 2533"), "th"], ["นัดดีวันที่ 7 ก.ย. นี้", TH5, "th"], ["A good day: Sep 7.", EN5, "en"],
    ["水象 · 大约日期 7月15日 – 8月15日", per("15日 8月 2533"), "zh"], [`This period: 7 Nov – 7 Dec ${y}`, per("15 August 1990"), "en"],
    ["ช่วงเดือน มี.ค.–เม.ย. ควรระวังการเดินทาง", per("15 สิงหาคม 2533"), "th"], ["Best days: 12 January 2027", per("15 August 1990"), "en"],
    ["吉日：2027年1月12日", per("15 8月 1990"), "zh"], ["Aries (Mar 21 – Apr 19)", per("15 August 1990", { names: ["April Smith"] }), "en"],
    ["คนเกิดวันพุธมักพูดเก่ง", per("15 สิงหาคม 2533"), "th"],
  ];
  for (const [t, p, lang] of keep) assert.equal(OFF(t, p, lang), t, "kept: " + t);
});

test("U5 ON: every text prints as it is", () => {
  const p = Object.assign({}, EN5, { names: ["Somjaiqx"] });
  for (const [t, q, lang] of H1G1) assert.equal(ON(t, q, lang), t);
  assert.equal(ON("Somjaiqx, your reading is calm.", p, "en"), "Somjaiqx, your reading is calm.");
});

test("U6 fromDom: OFF goes through paperText (no scrubText over generated text); short A4 and 80 mm come from that model", () => {
  const src = fs.readFileSync(path.join(__dirname, "..", "..", "fortune-print.js"), "utf8");
  const i = src.indexOf("function fromDom"), body = src.slice(i, src.indexOf("\n  }\n", i));
  assert.ok(/paperText\(/.test(body), "fromDom calls paperText");
  assert.ok(!/scrubText\([^)]*include:\s*false/.test(body), "fromDom still runs scrubText with include off");
  // a model as fromDom builds it with OFF: the receipt and the short version print only what the model holds
  const p = per("15 August 1990", { names: ["Somjaiqx"], typed: ["5", "9", "September", "1992", "Tonkhaoqx"], partner: ["5 September 1992"] });
  const raw = [["Summary", ["You think fast and plan well. You may find luck this month.", "Somjaiqx, your reading is calm."]],
    ["Love", ["Partner born 5 Sep, a calm sign. You work well together and listen to each other."]],
    ["Work", ["You work steadily and take responsibility."]], ["Money", ["Born on Wednesday · 15 August 1990 (birth time unknown)", "Spend with care this season."]],
    ["Health", ["Rest well and keep a steady routine."]], ["Your plan: what to do", ["Plan your week.", "Call Tonkhaoqx about the trip."]]];
  const model = { page: "horoscope", lang: "en", title: "T", date: new Date(), sections: raw.map(([h, ps]) => ({ level: 2, heading: h,
    blocks: ps.map(t => ({ t: "p", text: OFF(t, p, "en") })).filter(b => b.text) })) };
  for (const m of [model, LP.shortA4(model), LP.receipt(model)]) {
    const html = LP.render(m, { size: "A4" });
    for (const b of ["Somjaiqx", "Tonkhaoqx", "Sep", "1990", "1992", "August"]) assert.ok(!html.includes(b), b + " on paper");
    assert.ok(html.includes("You may find luck this month."), "the hedge is on paper");
  }
});

// Coordinator follow-up (gap 7a): a sentence that echoes a number taken from the birth or partner date (the day of month in a
// "from day 15" / "วันที่ 15" / "15日" reduction, a calculation line holding the date's numbers, an age worked out from the birth
// year) is not printed when OFF; derived results that do not give the date back ("เลขวันเกิด 6") still print
test("U7 a sentence echoing a birth-derived number (day of month, calculation, age) is not printed (OFF)", () => {
  const nowY = new Date().getFullYear(), age = nowY - 1990;
  const TH = per("15 สิงหาคม 2533"), EN = per("15 August 1990"), ZH = per("15 8月 1990");
  const gone = [
    ["จากวันที่ 15 ลดเหลือหลักเดียว (ยกเว้น 11, 22)", TH, "th"], ["วันที่ 15 ของเดือนเกิดบอกว่าคุณใจดี", TH, "th"],
    ["From day 15, reduced to one digit (except 11, 22).", EN, "en"], ["You were born on the 15th, a calm day.", EN, "en"],
    ["由出生日15日化为个位数（11、22除外）。", ZH, "zh"], ["你生于15号，性格温和。", ZH, "zh"],
    ["วิธีคิด: เดือน 8 → · วัน 15 → · ปี → · รวม 15 →", TH, "th"], ["Method: month 8 + day 15 + year = 33 → 6", EN, "en"],
    [`อายุ ${age} ปี เป็นช่วงสร้างฐาน`, TH, "th"], [`At ${age} years old you build a base.`, EN, "en"], [`你今年${age}岁，正是打基础的时候。`, ZH, "zh"],
    [`อายุ ${age - 1} ปี เป็นช่วงสร้างฐาน`, TH, "th"],
    ["คู่ของคุณเกิดวันที่ 5 จึงใจเย็น", TH5, "th"], ["Your partner's day 5 makes them calm.", EN5, "en"],
  ];
  const bad = [];
  for (const [t, p, lang] of gone) { const r = OFF(t, p, lang); if (r) bad.push(`"${t}" -> "${r}"`); }
  assert.deepEqual(bad, [], "printed");
  const keep = [
    ["เลขวันเกิด 6", TH, "th"], ["Birthday Number 6", EN, "en"], ["生日数字 6", ZH, "zh"], ["ช่วงที่ 3 ของคำทำนาย", TH, "th"],
    ["นัดดีวันที่ 7 ก.ย. นี้", TH, "th"], ["A good day: Sep 7.", EN, "en"], ["吉日：2027年1月12日", ZH, "zh"],
    ["ทำได้ 15 นาทีต่อวันก็พอ", TH, "th"], ["เสาเดือน: ลองจิจูดดวงอาทิตย์ 142.13° → เดือนที่ 7 (เปลี่ยนทุก 30° ที่ 315°, 345°, 15° …)", TH, "th"], ["Walk for 15 minutes a day.", EN, "en"],
  ];
  for (const [t, p, lang] of keep) assert.equal(OFF(t, p, lang), t, "kept: " + t);
  for (const [t, p, lang] of gone) assert.equal(ON(t, p, lang), t, "ON unchanged: " + t);
});

// Fable review of aaa96d61 (NO): typed text still printed. Structural fix: elements that render typed input or values derived
// from it carry data-lq-typed and are left out whole with OFF (fromDom); the text match is only a second layer, on normalised text
// (NFKC, whitespace collapsed, zero-width removed, case-insensitive), on the free values personal() lists (per.free: text fields,
// names; any length, a 1-character value as a word), the page's own reformatting and clipping included
test("U8 second layer: normalised, any length, reformatted or clipped typed values are found (OFF)", () => {
  const free = v => per("15 August 1990", { free: [].concat(v) });
  const hit = [
    ["Your name, Jo, brings luck.", free("JO"), "en"], ["李 的运势平稳。", free("李"), "zh"], ["J · calm and kind", free("J"), "en"],
    ["คุณ บ เป็นคนใจดี", free("บ"), "th"], ["คุณสมใจดีมาก", free("สมใจ"), "th"],
    ["Your question: will I pass the exam", free("Will I\npass  the\u200b exam"), "en"],
    ["ชื่อ นำ ใจดี", free("น\u0E4D\u0E32"), "th"], ["ทะเบียน 1กข 2345 เลขดี", free("1กข2345"), "th"],
    ["บ้านเลขที่ 99/1 อยู่ทิศดี", free("99/1"), "th"], ["Account 4589 is calm.", free("4589"), "en"], ["House 120 faces east.", free("120"), "en"],
    ["คุณAbcdefghijklmnopqrstuvwx อ่านว่าใจเย็น", free("Abcdefghijklmnopqrstuvwxyz1234"), "th"],
  ];
  const bad = [];
  for (const [t, p, lang] of hit) { const r = OFF(t, p, lang); if (r !== LP.NEUTRAL[lang]) bad.push(`"${t}" -> "${r}"`); }
  assert.deepEqual(bad, [], "typed value printed");
  // a 1-character value is a word: not every letter inside other words
  for (const [t, p, lang] of [["Just a calm day.", free("J"), "en"], ["李子很甜。", free("李"), "zh"], ["Plan 1205 later", free("120"), "en"]]) assert.equal(OFF(t, p, lang), t, "kept: " + t);
});

test("U9 fromDom leaves out every [data-lq-typed] element whole with OFF (one neutral line), and reads it as before with ON", () => {
  const src = fs.readFileSync(path.join(__dirname, "..", "..", "fortune-print.js"), "utf8");
  const i = src.indexOf("function fromDom"), body = src.slice(i, src.indexOf("\n  }\n", i));
  assert.ok(/data-lq-typed/.test(body), "fromDom knows data-lq-typed");
  const SRC = f => fs.readFileSync(path.join(__dirname, "..", "..", f), "utf8");
  // marked at the source: the horoscope name line, name-number letters, partner block; the numbers page's typed number / name,
  // its digit / letter strip, pairs, patterns, kala letters and goals
  assert.ok(/id="hsResSub"[^>]*data-lq-typed|data-lq-typed[^>]*id="hsResSub"/.test(SRC("horoscope.html")), "#hsResSub");
  assert.ok(/id="hsCompat"[^>]*data-lq-typed|data-lq-typed[^>]*id="hsCompat"/.test(SRC("horoscope.html")), "#hsCompat");
  assert.ok(/id=\\?"hsNameOut\\?"[^>]*data-lq-typed|data-lq-typed[^>]*id=\\?"hsNameOut/.test(SRC("horoscope.js")), "#hsNameOut");
  const nm = SRC("numbers.html");
  for (const id of ["nmResNum", "nmPairsBlock", "nmPatBlock", "nmKala", "nmGoals"]) assert.ok(new RegExp('id="' + id + '"[^>]*data-lq-typed|data-lq-typed[^>]*id="' + id + '"').test(nm), "#" + id);
  assert.ok(/<div class="nm-block" data-lq-typed>\s*<div class="nm-strip" id="nmStrip">/.test(nm), "#nmStrip block");
  // the numbers page's reading is written from the typed number: its texts with a digit (pairs with positions) are not printed
  assert.ok(/id="nmNarr"[^>]*data-lq-typed="numbers"/.test(nm), "#nmNarr data-lq-typed=numbers");
  // personal() lists the free values (text fields and names, any length) apart from the date fields
  assert.ok(/free:\s*\[\]/.test(SRC("fortune-share.js")), "fortune-share.js personalOf returns free");
});
