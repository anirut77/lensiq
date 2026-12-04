"use strict";
// tests/unit/fortune-print-gaps14.test.js — fortune-print relock14 (2026-12-05), Fable review of f9cb2704 (NO). Written before the
// fix; must fail on f9cb2704. "include personal details" OFF unless said.
//   B2  share card: with personal details off and a birth date known, no line holding a BaZi pillar (庚午 辛巳 庚辰 / the person's own
//       day or hour pillar) is on the card, TH / EN / ZH; with personal details on the card still holds it; the card model of a
//       result reads the gist without data-lq-typed parts when the dialog's include object has birth off (fortune-share.js api.model)
//   B3  the birth text as the pages write it with a month word: ZH "15 五月 2533 07:30" (report), "15 5月 2533 07:30" (bazi /
//       lifegraph / lek7 / taksa), "15日 5月 2533 07:30" (horoscope); EN "15 Month 5 2533 07:30" (bazi / lifegraph / lek7 / taksa),
//       "15 May 2533 07:30"; TH "15 พฤษภาคม 2533 07:30": the person's day / hour pillar worked out from it is not printed with OFF
//       (paperText); "十一月" / "十二月" / "Month 11" / "Month 12" are read as November / December, not January / February
//   B3k a pillar that is not the person's (today's 壬子) still prints
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const LP = require("../../fortune-print.js");
const SP = require("../../fortune-share.js");

const ROOT = path.join(__dirname, "..", "..");
const SRC = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const per = (birth, more) => Object.assign({ birth, names: [], ages: [], typed: [], partner: [], free: [] }, more || {});
const OFF = (t, p, lang) => LP.paperText(t, p, { include: false, lang });
const ON = (t, p, lang) => LP.paperText(t, p, { include: true, lang });
const GZ = /[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]/;
// worked out here on its own (Julian day number, 2000-01-01 = 戊午; hour stem by 五鼠遁)
const STEMS = "甲乙丙丁戊己庚辛壬癸", BR = "子丑寅卯辰巳午未申酉戌亥";
const jdn = (y, m, d) => { const a = Math.floor((14 - m) / 12), y2 = y + 4800 - a, m2 = m + 12 * a - 3; return d + Math.floor((153 * m2 + 2) / 5) + 365 * y2 + Math.floor(y2 / 4) - Math.floor(y2 / 100) + Math.floor(y2 / 400) - 32045; };
const dayIdx = (y, m, d) => (((jdn(y, m, d) - 2451545 + 54) % 60) + 60) % 60;
const dayP = (y, m, d) => { const i = dayIdx(y, m, d); return STEMS[i % 10] + BR[i % 12]; };
const hourP = (y, m, d, h) => { const i = dayIdx(y, m, d), b = Math.floor(((h * 60 + 60) % 1440) / 120); return STEMS[((i % 10) % 5 * 2 + b) % 10] + BR[b]; };

test("B2 share card OFF: no BaZi pillar line when a birth date is known (TH / EN / ZH); ON keeps it", () => {
  const cases = [
    ["th", "15 พฤษภาคม 2533 07:30", "จุดที่เด่นที่สุดครั้งนี้คือแปดอักษร 庚午 辛巳 庚辰 และเจ้าชะตาทอง"],
    ["th", "15 พฤษภาคม 2533 07:30", "เสา 庚辰 คือเสายาม ตำราใช้ดูบุตร ศิษย์หรือรุ่นน้อง"],
    ["en", "15 May 2533 07:30", "Your chart reads 庚午 辛巳 庚辰, with Metal as the Day Master."],
    ["en", "15 Month 5 2533 07:30", "Luck pillar 庚辰 12–18 brings steady work."],
    ["zh", "15 五月 2533 07:30", "八字为庚午 辛巳 庚辰，日主为金。"],
    ["zh", "15 5月 2533 07:30", "日柱庚辰，代表你自己。"],
  ];
  const bad = [];
  for (const [lang, birth, gist] of cases) {
    const m = SP.cardModel({ page: "report", lang, gist, date: new Date(2026, 11, 5), link: "https://example.test/x.html", personal: per(birth), include: { birth: false } });
    if (GZ.test(m.text)) bad.push(`${lang} OFF card: ${m.lines.join(" | ")}`);
    const on = SP.cardModel({ page: "report", lang, gist, date: new Date(2026, 11, 5), link: "https://example.test/x.html", personal: per(birth), include: { birth: true } });
    if (!on.text.includes("庚辰")) bad.push(`${lang} ON card lost the pillar: ${on.lines.join(" | ")}`);
  }
  assert.deepEqual(bad, []);
});

test("B2 the card model of a result reads OFF from the dialog's include object (birth off), not from its being an object", () => {
  const s = SRC("fortune-share.js");
  const i = s.indexOf("api.model = function");
  assert.ok(i > 0);
  const body = s.slice(i, i + 900);
  assert.match(body, /\.birth/, "api.model reads include.birth");
  assert.match(body, /gistOf\(r, !include\)/, "gistOf is given OFF");
});

test("B3 the person's day / hour pillar from every birth form the pages write is not printed with OFF (TH / EN / ZH)", () => {
  const d = dayP(1990, 5, 15), h = hourP(1990, 5, 15, 7); // 庚辰, 庚辰
  assert.equal(d, "庚辰"); assert.equal(h, "庚辰");
  const forms = [
    ["th", "15 พฤษภาคม 2533 07:30", `เสา ${d} คือเสาวัน ตำราใช้ดูตัวเราและคู่ครอง`],
    ["en", "15 May 2533 07:30", `Day pillar ${d} stands for you and your partner.`],
    ["en", "15 Month 5 2533 07:30", `Luck pillar ${d} 12–18 brings steady work.`],
    ["en", "15 Month 5 2533 07:30", `Hour pillar ${h} stands for children and late plans.`],
    ["zh", "15 五月 2533 07:30", `日柱${d}，代表你自己。`],
    ["zh", "15 五月 2533 07:30", `时柱${h}，代表子女与晚年。`],
    ["zh", "15 5月 2533 07:30", `日柱${d}，代表你自己。`],
    ["zh", "15日 5月 2533 07:30", `日柱${d}，代表你自己。`],
  ];
  const bad = [];
  for (const [lang, birth, t] of forms) {
    const r = OFF(t, per(birth), lang);
    if (r.includes(d) || r.includes(h)) bad.push(`${lang} "${birth}": "${t}" -> "${r}"`);
    if (ON(t, per(birth), lang) !== t) bad.push(`${lang} ON changed: ${t}`);
  }
  assert.deepEqual(bad, []);
});

test("B3 十一月 / 十二月 / Month 11 / Month 12 are November / December", () => {
  const bad = [];
  for (const [lang, birth, y, m, dd] of [["zh", "3 十二月 2533 21:10", 1990, 12, 3], ["zh", "20 十一月 2533 21:10", 1990, 11, 20],
    ["en", "3 Month 12 2533 21:10", 1990, 12, 3], ["en", "20 Month 11 2533 21:10", 1990, 11, 20], ["zh", "3 二月 2533 21:10", 1990, 2, 3]]) {
    const d = dayP(y, m, dd), t = lang === "zh" ? `日柱${d}，代表你自己。` : `Day pillar ${d} stands for you.`;
    const r = OFF(t, per(birth), lang);
    if (r.includes(d)) bad.push(`${birth}: day pillar ${d} kept: ${r}`);
  }
  assert.deepEqual(bad, []);
});

test("B3k a pillar that is not the person's (today's 壬子) still prints", () => {
  for (const [lang, birth, t] of [["en", "15 Month 5 2533 07:30", "Today's pillar 壬子 favours rest."], ["zh", "15 五月 2533 07:30", "今日干支壬子，宜休息。"]]) {
    assert.equal(OFF(t, per(birth), lang), t, `${lang}: ${t}`);
  }
});
