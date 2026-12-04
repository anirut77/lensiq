"use strict";
// tests/unit/fortune-print-signrange7.test.js — Fable review of 75677701 (NO), "include" off. Written before the fix; must fail on
// 75677701.
//   H1 (privacy, blocking): the partner's and the person's own day-month still printed in forms other than "d month – d month": a
//      single date with an abbreviated month or no year ("Partner born 5 Sep", "Sep 5", "คู่ของคุณเกิด 5 ก.ย.", "9 月 5 号"), a range
//      with one month for both days ("5 - 9 ก.ย.", "Sep 5–9", "9月20日至25日"), a range with "to" / "ถึง", a numeric "5/9 – 9/9".
//      A two-digit day left a broken shell ("คู่ของคุณ: - 25 ก.ย.", "Partner Sep", "伴侣 日至25日"). The whole date goes, no shell;
//      the sign ranges stay (labels), and the real page line ("(วันเสาร์ · 5 ก.ย. 2535)", horoscope.js compatWho) goes with its
//      partner weekday and its "·" (no "(วันเสาร์ ·)").
//   H2 (claim rule): a birth / partner month "May" took every "may" out ("You may find luck" -> "You find luck": a hedge turned into
//      a certainty). A month word goes only as a date: next to a day / year, after "in / of / born …", or a capitalised "May" that is
//      not a sentence's first word; the modal verb stays.
//   G2 (minor): "Mt." / "Rd." / "Ave." / "Ltd." are not sentence ends; lead-ins "ประกอบด้วย", "อาทิ", "ดังนี้ครับ", "namely", "e.g.",
//      "详见下文", "分别是", "比如说" skip the unit.
const test = require("node:test");
const assert = require("node:assert/strict");
const LP = require("../../fortune-print.js");
const SP = require("../../fortune-share.js");

const off = (t, per) => LP.scrubText(t, per, { include: false, scrub: SP.scrub });
const per = (birth, more) => Object.assign({ birth, names: [], ages: [], typed: [], partner: [] }, more || {});
const gone = (t, p, bad, what) => { const r = off(t, p); for (const b of bad) assert.ok(!(b instanceof RegExp ? b.test(r) : r.includes(b)), `${what}: ${b} left in "${t}" -> "${r}"`); return r; };
const keeps = (t, p, keep, what) => { const r = off(t, p); assert.ok(r.includes(keep), `${what}: "${t}" -> "${r}"`); return r; };

const TH5 = per("15 สิงหาคม 2533", { typed: ["5", "9", "กันยายน", "2535"], partner: ["5 กันยายน 2535"] });
const TH20 = per("15 สิงหาคม 2533", { typed: ["20", "9", "กันยายน", "2535"], partner: ["20 กันยายน 2535"] });
const EN5 = per("15 August 1990", { typed: ["5", "9", "September", "1992"], partner: ["5 September 1992"] });
const EN20 = per("15 August 1990", { typed: ["20", "9", "September", "1992"], partner: ["20 September 1992"] });
const ZH5 = per("15日 8月 2533", { typed: ["5", "9", "9月", "1992"], partner: ["5 9月 1992"] });
const ZH20 = per("15日 8月 2533", { typed: ["20", "9", "9月", "1992"], partner: ["20 9月 1992"] });

test("H1a the partner's single day-month goes whole, any month form (TH / EN / ZH)", () => {
  gone("คู่ของคุณเกิด 5 ก.ย. นิสัยดี", TH5, ["ก.ย.", /\d/], "TH abbr");
  gone("คู่ของคุณเกิด 5 กันยายน นิสัยดี", TH5, ["กันยายน", /\d/], "TH full");
  gone("Partner born 5 Sep, a calm sign.", EN5, ["Sep", /\d/], "EN d Mon");
  gone("Partner born Sep 5, a calm sign.", EN5, ["Sep", /\d/], "EN Mon d");
  gone("Partner born 5th of September.", EN5, ["Sept", /\d/], "EN dth of Month");
  gone("伴侣出生 9 月 5 号，性格温和", ZH5, ["月", "号", /\d/], "ZH 号");
  gone("伴侣出生9月5日，性格温和", ZH5, ["月", "日", /\d/], "ZH 日");
});

test("H1b the partner's ranges with one month, 'to' / 'ถึง', numeric d/m go whole", () => {
  gone("คู่ของคุณ: 5 - 9 ก.ย.", TH5, ["ก.ย.", /\d/, "-"], "TH shared month");
  gone("คู่ของคุณ: 5 ก.ย. ถึง 9 ก.ย.", TH5, ["ก.ย.", /\d/, "ถึง"], "TH ถึง");
  gone("คู่ของคุณ: 5/9 – 9/9", TH5, [/\d/, "–", "/"], "numeric d/m");
  gone("Partner: Sep 5–9", EN5, ["Sep", /\d/, "–"], "EN Mon d–d");
  gone("Partner: 5–9 Sep", EN5, ["Sep", /\d/, "–"], "EN d–d Mon");
  gone("Partner born 5 Sep to 9 Sep", EN5, ["Sep", /\d/, " to"], "EN to");
  gone("伴侣：9月5日至9日", ZH5, ["月", "日", /\d/, "至"], "ZH shared month");
});

test("H1c a two-digit day leaves no shell", () => {
  const a = gone("คู่ของคุณ: 20 - 25 ก.ย.", TH20, ["ก.ย.", /\d/, "-"], "TH 20-25");
  assert.equal(a, "คู่ของคุณ:", "TH 20-25 whole: " + a);
  const b = gone("Partner born 20 Sep", EN20, ["Sep", /\d/], "EN 20 Sep");
  assert.equal(b, "Partner born", "EN 20 Sep whole: " + b);
  gone("伴侣出生 9月20日至25日", ZH20, ["日至", "月", "日", /\d/], "ZH 20至25");
  gone("คู่ของคุณเกิด 20 ก.ย.", TH20, ["ก.ย.", /\d/], "TH 20 abbr");
});

test("H1d the person's own single day-month goes whole", () => {
  gone("คุณเกิด 15 ส.ค. เป็นคนช่างคิด", per("15 สิงหาคม 2533"), ["ส.ค.", /\d/], "TH own abbr");
  gone("Born 15 Aug, you think fast.", per("15 August 1990"), ["Aug", /\d/], "EN own d Mon");
  gone("Born Aug 15th, you think fast.", per("15 August 1990"), ["Aug", /\d/], "EN own Mon dth");
  gone("你出生于 8 月 15 号，思维敏捷", per("15日 8月 2533"), ["月", "号", /\d/], "ZH own");
});

test("H1e the real partner line (horoscope.js compatWho): date, its weekday and '·' go, no '(วันเสาร์ ·)'", () => {
  const th = gone("คุณกับคู่ของคุณ (วันเสาร์ · 5 ก.ย. 2535) — เข้ากันได้ดี", TH5, ["วันเสาร์", "·", "(", ")", /\d/, "ก.ย."], "TH page line");
  assert.ok(th.includes("เข้ากันได้ดี"), "TH rest stays: " + th);
  const th2 = gone("คุณกับคู่ของคุณ (วันพุธ (กลางวัน) · 20 ก.ย. 2535) — เข้ากันได้ดี", TH20, ["วันพุธ", "กลางวัน", "·", /\d/], "TH Wednesday day");
  assert.ok(th2.includes("เข้ากันได้ดี"), "TH2 rest stays: " + th2);
  const en = gone("You and Partner (Saturday · 5 Sep 2535): a good match", EN5, ["Saturday", "·", /\d/, "Sep"], "EN page line");
  assert.ok(en.includes("a good match"), "EN rest stays: " + en);
  const zh = gone("你与对方（周六 · 1992年9月5日）——很合拍", ZH5, ["周六", "·", /\d/, "（", "）"], "ZH page line");
  assert.ok(zh.includes("很合拍"), "ZH rest stays: " + zh);
});

test("H1f sign ranges and other dates stay (labels; not the person's or the partner's day-month)", () => {
  keeps("ช่วงโดยประมาณ 23 ส.ค. – 22 ก.ย.", TH5, "23 ส.ค. – 22 ก.ย.", "TH sign range");
  keeps("Virgo (Aug 23 – Sep 22)", EN5, "Aug 23 – Sep 22", "EN sign range");
  keeps("处女座 · 大约日期 8月23日 – 9月22日", ZH5, "8月23日 – 9月22日", "ZH sign range");
  keeps("สิงห์ (17 ส.ค. – 16 ก.ย.)", per("15 สิงหาคม 2533"), "17 ส.ค. – 16 ก.ย.", "TH own sign range");
  keeps("นัดดีวันที่ 7 ก.ย. นี้", TH5, "7 ก.ย.", "TH another day");
  keeps("A good day: Sep 7.", EN5, "Sep 7", "EN another day");
});

test("H2 the modal 'may' stays; 'May' as a date goes (own month and partner month)", () => {
  const HEDGE = "You may find luck this month. It may rain.";
  const own = per("15 May 1990");
  const partner = per("15 August 1990", { typed: ["20", "5", "May", "1992"], partner: ["20 May 1992"] });
  for (const [p, w] of [[own, "own"], [partner, "partner"]]) {
    assert.equal(off(HEDGE, p), HEDGE, w + ": hedges unchanged");
    assert.equal(off("May you find peace. Things may change.", p), "May you find peace. Things may change.", w + ": sentence-initial modal May");
    keeps("You might be the mayor's friend.", p, "mayor", w + " mayor");
  }
  gone("You were born in May, so you may plan ahead.", own, ["May", "born in"], "own born in May");
  keeps("You were born in May, so you may plan ahead.", own, "you may plan ahead", "own modal after the date");
  gone("Lucky day: May 15.", own, ["May", "15"], "own May 15");
  gone("Partner born May 20; they may surprise you.", partner, ["May", "20"], "partner May 20");
  keeps("Partner born May 20; they may surprise you.", partner, "they may surprise you", "partner modal stays");
  gone("Your partner's month is May.", partner, ["May"], "capitalised month mid-sentence");
});

// G2 minor: abbreviations and lead-ins in the short A4
const printed = (s, lang) => s.sections.filter(x => x.heading !== LP.RW[lang].note).flatMap(x => x.blocks.flatMap(b => b.t === "p" ? [[x.heading, b.text]] : b.t === "list" ? b.items.map(it => [x.heading, it.text]) : []));
test("G2 Mt. / Rd. / Ave. / Ltd. are not sentence ends", () => {
  const long = head => head + " " + Array.from({ length: 30 }, () => "and the reading goes on about the way you work").join(" ");
  for (const head of ["Walk up Mt. Fuji in the morning", "A shop on Main Rd. brings luck", "Fifth Ave. is a good place", "Work with Acme Ltd. this year"]) {
    const m = { lang: "en", title: "t", sections: [
      { level: 2, heading: "Summary", blocks: [{ t: "p", text: "You think fast." }] },
      { level: 2, heading: "X", blocks: [{ t: "p", text: long(head) }] },
      { level: 2, heading: "Y", blocks: [{ t: "p", text: "You work well in a team." }] },
    ] };
    const got = printed(LP.shortA4(m), "en");
    assert.ok(!got.some(x => x[0] === "X"), `"${head}": cut at an abbreviation dot: ${JSON.stringify(got.filter(x => x[0] === "X"))}`);
  }
});

test("G2 lead-ins ประกอบด้วย / อาทิ / ดังนี้ครับ / namely / e.g. / 详见下文 / 分别是 / 比如说 skip the unit", () => {
  const LEAD = { th: ["จุดเด่นของคุณ ประกอบด้วย", "สิ่งที่ควรทำ อาทิ", "สิ่งที่ควรทำมีดังนี้ครับ"], en: ["Your strengths are, namely", "Things to try, e.g."], zh: ["详见下文", "你的优点分别是", "比如说"] };
  const NEXT = { th: "คุณทำงานเป็นทีมได้ดี", en: "You work well in a team.", zh: "你善于团队合作。" };
  const SUMS = { th: "คุณช่างคิดและพูดเก่ง", en: "You think fast.", zh: "你思维敏捷。" };
  for (const lang of ["th", "en", "zh"]) for (const l of LEAD[lang]) {
    const m = { lang, title: "t", sections: [
      { level: 2, heading: lang === "th" ? "สรุปสั้น" : lang === "zh" ? "简要总结" : "Summary", blocks: [{ t: "p", text: SUMS[lang] }] },
      { level: 2, heading: "X", blocks: [{ t: "p", text: l }, { t: "p", text: NEXT[lang] + (lang === "zh" ? "这一点" : " x") }] },
    ] };
    const got = printed(LP.shortA4(m), lang).filter(x => x[0] === "X").map(x => x[1]);
    assert.deepEqual(got, [NEXT[lang] + (lang === "zh" ? "这一点" : " x")], `${lang}: "${l}" skipped`);
  }
});
