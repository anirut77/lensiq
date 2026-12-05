"use strict";
// tests/unit/fortune-print-derived.test.js — owner inbox entry 73 (2026-12-04): derived chart values when personal details are OFF.
// Written before the change; must fail on 92d6f2c8 merged into main (integ-print-1205 merge commit).
//   D1  KEEP with OFF: weekday of birth, zodiac sign, Chinese animal year, element (and ordinary numbers / generic angles)
//   D2  DROP with OFF: the Sun longitude in degrees ("142.13°") and every other exact degree the pages work out from the birth
//       data (sign degree, lagna degree, ASC / Sun / Moon degree, true-solar-time longitude): marked data-lq-derived; the synastry
//       orb "(2.3°)" by text (relock7: compat's result HTML is locked byte-identical to main)
//   D3  the forms Fable rated low (review of 92d6f2c8), birth 15 Aug 1990 07:30, partner 5 Sep 1992, OFF: "9/5" (month/day),
//       "'92" / "'90", "92年" / "90年", "九月五日" / "八月十五日", "วัย 36" / "虚岁37" / "周岁36", "7:30" vs "07:30" both ways,
//       "day number is 15": the text holding one is not printed
//   D4  ON: every text above prints as it is
//   D6  a text stating the lagna / ascendant sign ("ลัคนาในราศีสิงห์", "ascendant is in Leo", "上升星座：狮子座") is not printed with OFF
//   D5  structural (no text matching): the horoscope, astro and BaZi-family pages mark the day and hour pillars, lagna / ascendant,
//       exact degrees and the birth-year dates (Lunar New Year, month-5 change, Lichun of the birth year) with data-lq-derived;
//       fortune-print.js leaves every [data-lq-derived] element out with OFF (inline parts silently, a DL value with its label,
//       table cells, blocks) and keeps them with ON
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const LP = require("../../fortune-print.js");

const ROOT = path.join(__dirname, "..", "..");
const per = (birth, more) => Object.assign({ birth, names: [], ages: [], typed: [], partner: [] }, more || {});
const OFF = (t, p, lang) => LP.paperText(t, p, { include: false, lang: lang || "en" });
const ON = (t, p, lang) => LP.paperText(t, p, { include: true, lang: lang || "en" });
const y = new Date().getFullYear(), AGE = y - 1990;

const TH = per("15 สิงหาคม 2533 07:30", { typed: ["5", "9", "กันยายน", "2535"], partner: ["5 กันยายน 2535"] });
const EN = per("15 August 1990 07:30", { typed: ["5", "9", "September", "1992"], partner: ["5 September 1992"] });
const ZH = per("15日 8月 1990 07:30", { typed: ["5", "9", "9月", "1992"], partner: ["5 9月 1992"] });
const EN_T = per("15 August 1990 7:30");

test("D1 OFF keeps the weekday of birth, the zodiac sign, the Chinese animal year and the element", () => {
  const keep = [
    ["เกิดวันพุธ ราศีกรกฎ ปีมะเมีย ธาตุน้ำ", TH, "th"], ["ราศีเกิด (ไทย) · ♋ ราศีกรกฎ · ธาตุน้ำ · อบอุ่น", TH, "th"],
    ["ปีนักษัตร · ปีมะเมีย · ม้า · ธาตุทอง", TH, "th"],
    ["Born on a Wednesday, a Cancer, in a Horse year; your element is Water.", EN, "en"],
    ["周三出生，巨蟹座，属马，五行属水。", ZH, "zh"],
    ["ทำได้ 15 นาทีต่อวันก็พอ", TH, "th"], ["Walk for 15 minutes a day.", EN, "en"], ["มุมนิ้วโป้ง 45° กางกว้าง", TH, "th"],
    ["เสาปี: เปลี่ยนที่ลี่ชุน (อาทิตย์ลองจิจูด 315°)", TH, "th"], ["Life path 6, a carer.", EN, "en"],
  ];
  for (const [t, p, lang] of keep) assert.equal(OFF(t, p, lang), t, "kept: " + t);
});

test("D2 OFF drops every exact degree the pages print from the birth data: by its marking (entry 73: no text matching)", () => {
  // paperText leaves degree text alone (palm / face angles and method notes print); the pages mark each degree value worked out
  // from the birth data, and fromDom leaves the marked element out with OFF (e2e N10 reads the paper)
  const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
  const spots = [["horoscope.js", "P.sunRasi.deg.toFixed(1)"], ["horoscope.js", "lag.deg.toFixed(1)"], ["horoscope.js", "b.sunLon.toFixed(2)"],
    ["astro.js", "Math.floor(p.deg)"], ["lifecal-ui.js", '"lc.solarUsed"']];
  for (const [f, key] of spots) {
    const src = read(f), i = src.indexOf(key);
    assert.ok(i >= 0, f + ": missing " + key);
    const line = src.slice(src.lastIndexOf("\n", i) + 1, src.indexOf("\n", i));
    assert.match(line, /data-lq-derived/, f + ": the degree value " + key + " is not marked data-lq-derived");
  }
  assert.equal(OFF("มุมนิ้วโป้ง 45° กางกว้าง", TH, "th"), "มุมนิ้วโป้ง 45° กางกว้าง");
  // compat (relock7): the synastry orb, "(2.3°)" after an aspect, is worked out from both births; the compat result HTML must stay
  // byte-identical to main (locked compat-v2 O1), so it is not marked: a text holding a bracketed exact degree is not printed
  for (const [t, p, lang] of [["ดาวศุกร์ของ A มุม 120° ดาวอังคารของ B (2.3°)", TH, "th"], ["A's Venus trine (120°) B's Mars (2.3°).", EN, "en"],
    ["A的金星与B的火星拱相（120°） (2.3°)。", ZH, "zh"]]) assert.equal(OFF(t, p, lang), "", "orb printed: " + t);
  assert.equal(OFF("trine (120°)", EN, "en"), "trine (120°)");
});

test("D3 OFF: the forms Fable rated low are not printed", () => {
  const gone = [
    ["Partner born 9/5.", EN, "en"], ["Partner born 5/9.", EN, "en"], ["คู่ของคุณเกิด 9/5", TH, "th"],
    ["Born in '90, you plan ahead.", EN, "en"], ["Partner born in ’92.", EN, "en"], ["Partner born in '92.", EN, "en"],
    ["伴侣92年出生。", ZH, "zh"], ["你90年出生。", ZH, "zh"],
    ["伴侣九月五日出生。", ZH, "zh"], ["你八月十五日出生。", ZH, "zh"], ["你出生于八月十五号。", ZH, "zh"],
    ["วัย " + AGE + " เหมาะเริ่มงานใหม่", TH, "th"], ["虚岁" + (AGE + 1) + "，运势平稳。", ZH, "zh"], ["周岁" + AGE + "，运势平稳。", ZH, "zh"],
    ["เกิดเวลา 7:30 น.", TH, "th"], ["Born at 7:30.", EN, "en"], ["Born at 07:30.", EN_T, "en"], ["Born at 7.30 am.", EN, "en"],
    ["Your day number is 15.", EN, "en"], ["The day number is 15, a strong start.", EN, "en"], ["Day number: 15.", EN, "en"],
  ];
  for (const [t, p, lang] of gone) assert.equal(OFF(t, p, lang), "", "not printed: " + t + " -> " + OFF(t, p, lang));
  // and what is not the person's stays
  const keep = [["Room 9/12 is on the left.", EN, "en"], ["A 7:45 start works well.", EN, "en"], ["九月是好月份。", ZH, "zh"], ["วัย 20 ปีเป็นช่วงเรียนรู้", TH, "th"]];
  for (const [t, p, lang] of keep) assert.equal(OFF(t, p, lang), t, "kept: " + t);
});

test("D6 OFF: a text stating the lagna / ascendant sign is not printed; a heading or the 'enter your birth time' note stays", () => {
  const gone = [["ลัคนาในราศีสิงห์ เป็นคนมีเสน่ห์", TH, "th"], ["ลัคนา ราศีสิงห์ 12.3°", TH, "th"], ["Your ascendant is in Leo.", EN, "en"],
    ["Rising sign: Leo, warm first impressions.", EN, "en"], ["上升星座：狮子座。", ZH, "zh"]];
  for (const [t, p, lang] of gone) assert.equal(OFF(t, p, lang), "", "not printed: " + t + " -> " + OFF(t, p, lang));
  const keep = [["ราศีและลัคนา (แบบไทย นิรายนะ)", TH, "th"], ["ใส่เวลาเกิดเพื่อคำนวณลัคนา", TH, "th"], ["Sign and ascendant (Thai, sidereal)", EN, "en"]];
  for (const [t, p, lang] of keep) assert.equal(OFF(t, p, lang), t, "kept: " + t);
});

test("D4 ON: every text prints as it is", () => {
  for (const [t, p, lang] of [["Partner born 9/5.", EN, "en"], ["Born at 07:30.", EN_T, "en"], ["ราศีกรกฎ 28.4°", TH, "th"], ["你八月十五日出生。", ZH, "zh"]]) {
    assert.equal(ON(t, p, lang), t);
  }
});

test("D5 structural: derived chart values are marked in the markup and left out whole with OFF", () => {
  const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
  const hs = read("horoscope.js"), as = read("astro.js"), lc = read("lifecal-ui.js"), fp = read("fortune-print.js");
  const near = (src, key, re, what) => {
    const i = src.indexOf(key); assert.ok(i >= 0, "missing " + key);
    assert.match(src.slice(Math.max(0, i - 400), i + 400), re, what);
  };
  // horoscope: the Sun's degree and the lagna value, the day / hour pillar cells, the pillar line, the birth-year dates, how1 / how2
  near(hs, "P.sunRasi.deg.toFixed(1)", /data-lq-derived/, "horoscope: the Sun degree is not marked");
  near(hs, "lag.deg.toFixed(1)", /data-lq-derived/, "horoscope: the lagna value is not marked");
  near(hs, '"horoscope.x.fLagna", "ลัคนา")), P.lagna', /data-lq-derived/, "horoscope: the lagna fact card is not marked");
  near(hs, '"horoscope.x.lagnaHow"', /data-lq-derived/, "horoscope: the lagna coordinates line is not marked");
  near(hs, '"horoscope.x.pillarLine"', /data-lq-derived/, "horoscope: the pillar line (day / hour pillar) is not marked");
  near(hs, '"horoscope.x.how1"', /data-lq-derived/, "horoscope: the birth year's Lichun date is not marked");
  near(hs, '"horoscope.x.how2"', /data-lq-derived/, "horoscope: the Sun longitude at birth is not marked");
  near(hs, '"horoscope.x.cnyNote"', /data-lq-derived/, "horoscope: the birth year's Lunar New Year date is not marked");
  near(hs, '"horoscope.x.thaiYearNote"', /data-lq-derived/, "horoscope: the birth year's month-5 date is not marked");
  assert.match(hs, /function pillarCell\([^)]*\)\s*\{[\s\S]{0,900}data-lq-derived/, "horoscope: day / hour pillar cells are not marked");
  // astro: the degree on each big card and the ascendant card
  near(as, "Math.floor(p.deg)", /data-lq-derived/, "astro: the degree is not marked");
  near(as, '"astro.roleAsc"', /data-lq-derived/, "astro: the ascendant card is not marked");
  // BaZi family (bazi, lek7, lifegraph, taksa): day / hour pillar columns, the true-solar-time line
  near(lc, '"lc.solarUsed"', /data-lq-derived/, "lifecal: the true-solar-time line (longitude °) is not marked");
  near(lc, "lc-pillars", /data-lq-derived/, "lifecal: the day / hour pillar columns are not marked");
  // the print path
  assert.match(fp, /\[data-lq-derived\]/, "fortune-print.js does not read data-lq-derived");
  assert.match(fp, /derivedEl/, "fortune-print.js has no derived-element rule");
});
