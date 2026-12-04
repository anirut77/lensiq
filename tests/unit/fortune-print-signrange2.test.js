"use strict";
// tests/unit/fortune-print-signrange2.test.js — follow-up to fortune-print-signrange.test.js (G1-G4, locked, unchanged).
// A reviewer found the sign-range fix (ddf86ccb) defective with "include" off:
//   G5  typed text (and names) are taken out whole even when they hold a date range with no year
//   G6  a range whose last date carries a year ("15 Jul – 15 August 1990", "Aug. 1990", "Sept 1990", "August, 1990") is not a
//       fixed range: no part of the birth date (month name, year) is left on paper, and no dangling dash
//   G7  a range with no year is kept only when it sits beside a sign / period label, or when neither end is the birth day-month;
//       a range that starts or ends on the birth day-month with no such label is taken out whole (no dangling dash)
//   G8  still: sign ranges stay in TH / EN / ZH; a lone birth date goes
const test = require("node:test");
const assert = require("node:assert/strict");
const LP = require("../../fortune-print.js");
const SP = require("../../fortune-share.js");

const PER = {
  th: { birth: "15 สิงหาคม 2533", names: ["สมชาย"], ages: [], typed: [] },
  th2: { birth: "15 ส.ค. 2533", names: [], ages: [], typed: [] },
  en: { birth: "15 August 1990", names: [], ages: [], typed: [] },
  zh: { birth: "15日 8月 2533", names: [], ages: [], typed: ["15", "8"] },
};
const off = (t, per) => LP.scrubText(t, per, { include: false, scrub: SP.scrub });
const dangling = r => /[–—~～-]\s*$/.test(r) || /^\s*[–—~～-]/.test(r) || /至\s*$/.test(r) || /^\s*至/.test(r) || /(?:^|\s)[–—~～-]\s*(?:$|[·(（])/.test(r);

test("G5 typed text holding a no-year range is taken out whole (TH / EN), names too", () => {
  const typed = "ผมเกิด 15 ส.ค. - 20 ส.ค. จะดีไหม";
  const r = off("คำถาม: " + typed + " คำตอบ: ดี", { birth: "15 สิงหาคม 2533", typed: [typed], names: [], ages: [] });
  assert.ok(!r.includes("ผมเกิด") && !r.includes("ส.ค.") && !r.includes("จะดีไหม"), "TH typed left in: " + r);
  assert.ok(r.includes("คำตอบ"), r);
  const typedEn = "I was born 15 Aug - 16 Aug cusp, good?";
  const e = off("Q: " + typedEn + " A: yes", { birth: "15 August 1990", typed: [typedEn], names: [], ages: [] });
  assert.ok(!/born|Aug|cusp/.test(e), "EN typed left in: " + e);
  assert.ok(e.includes("yes"), e);
  const z = "我生于7月15日至8月15日之间吗";
  const zr = off("问：" + z + " 答：是", { birth: "15日 8月 2533", typed: [z], names: [], ages: [] });
  assert.ok(!/我生于|7月15日|之间/.test(zr), "ZH typed left in: " + zr);
  // a name that sits right next to a sign range goes; the range stays
  const n = off("สมชาย ธาตุน้ำ · ช่วงโดยประมาณ 15 ก.ค. – 15 ส.ค.", PER.th);
  assert.ok(!n.includes("สมชาย") && n.includes("15 ก.ค. – 15 ส.ค."), n);
});

test("G6 a range ending in the birth year is never kept as a fixed range (EN backtracking forms, TH, ZH)", () => {
  const C = [
    ["en", "15 Jul – 15 August 1990"], ["en", "Jul 15 – August 15, 1990"], ["en", "15 Jul – 15 August, 1990"],
    ["en", "15 Jul – 15 Aug. 1990"], ["en", "15 Jul – 15 Sept 1990"], ["en", "15 Jul – 15 Aug 1990"],
    ["en", "15 Jul – 15th August 1990"], ["en", "15 August 1990 – 15 September"],
    ["th", "15 ก.ค. – 15 สิงหาคม 2533"], ["th", "15 ก.ค. – 15 สิงหาคม พ.ศ. 2533"], ["th", "15 สิงหาคม 2533 – 15 ก.ย."],
    ["zh", "7月15日 – 8月15日1990"], ["zh", "1990年8月15日至8月15日"],
  ];
  for (const [k, t] of C) {
    const r = off(t, PER[k]);
    assert.ok(!/August|Aug|Sept|1990|2533|สิงหาคม|พ\.ศ\.|8月15日/.test(r), `G6 birth part left: "${t}" -> "${r}"`);
    assert.ok(!dangling(r), `G6 dangling range: "${t}" -> "${r}"`);
  }
  // a year that is not the birth year, on a range with no birth day: untouched
  assert.equal(off("Best weeks: 2 Jan – 9 Jan 2027", PER.en), "Best weeks: 2 Jan – 9 Jan 2027");
});

test("G7 a no-year range with the birth day-month at an end goes unless it sits beside a sign / period label", () => {
  const GONE = [
    ["th", "คู่ของคุณ: 15 สิงหาคม – 20 กันยายน"], ["th", "เกิด 15 สิงหาคม ~ 16 สิงหาคม"], ["th", "เกิด 15 สิงหาคม-1 มกราคม"],
    ["th", "เกิด 15 ส.ค. – 15 ส.ค. ปีหน้า"], ["th2", "15 ส.ค. – 20 ก.ย."], ["th", "จาก 15 สิงหาคม - 3 ธันวาคม"],
    ["en", "Birthday: August 15 - August 15 next year"], ["en", "15 August - 20 September"], ["en", "Born 15 August-16 August"],
    ["en", "from 1 August – 15 August"],
    ["zh", "生日8月15日-8月16日"], ["zh", "8月15日 – 8月15日"], ["zh", "8月15日至9月20日"],
  ];
  for (const [k, t] of GONE) {
    const r = off(t, PER[k]);
    assert.ok(!/15\s*(?:สิงหาคม|ส\.ค\.)|(?:August|Aug)\s*15|15\s*(?:August|Aug)|8月15日/.test(r), `G7 birth day-month left: "${t}" -> "${r}"`);
    assert.ok(!dangling(r), `G7 dangling range: "${t}" -> "${r}"`);
  }
  // beside a sign / period label: kept whole, even with the birth day-month at an end
  const KEEP = [
    ["th", "ธาตุน้ำ · ช่วงโดยประมาณ 15 ก.ค. – 15 ส.ค.", "15 ก.ค. – 15 ส.ค."],
    ["th", "ราศีกรกฎ 15 ก.ค. – 15 ส.ค.", "15 ก.ค. – 15 ส.ค."],
    ["en", "Water · approx. dates 15 Jul – 15 Aug", "15 Jul – 15 Aug"],
    ["en", "Leo (Jul 23 – Aug 15)", "Jul 23 – Aug 15"],
    ["en", "Jul 16 – Aug 15 · Fire · Fixed", "Jul 16 – Aug 15"],
    ["zh", "水象 · 大约日期 7月15日 – 8月15日", "7月15日 – 8月15日"],
    ["zh", "狮子座 7月16日 – 8月15日", "7月16日 – 8月15日"],
  ];
  for (const [k, t, keep] of KEEP) assert.ok(off(t, PER[k]).includes(keep), `G7 sign range cut: "${t}" -> "${off(t, PER[k])}"`);
  // neither end is the birth day-month: kept, label or not
  for (const [k, t] of [["th", "ช่วงที่ดี 1 ก.ย. – 20 ก.ย."], ["en", "Good stretch: 1 Sep – 20 Sep"], ["zh", "好时段 9月1日至9月20日"],
    ["th", "คู่ของคุณ: 16 สิงหาคม – 20 กันยายน"]]) {
    const r = off(t, PER[k]);
    assert.ok(/\d.*(?:[–—~～-]|至).*\d/.test(r) && !dangling(r), `G7 other range cut: "${t}" -> "${r}"`);
  }
});

test("G8 still: a lone birth date goes; include on leaves text unchanged", () => {
  assert.ok(!/15|สิงหาคม/.test(off("เกิดวันที่ 15 สิงหาคม", PER.th)), off("เกิดวันที่ 15 สิงหาคม", PER.th));
  assert.ok(!/15|August/.test(off("Born 15 August", PER.en)), off("Born 15 August", PER.en));
  assert.ok(!/15|August/.test(off("Born August 15", PER.en)), off("Born August 15", PER.en));
  assert.ok(!/8月|15/.test(off("出生 8月15日", PER.zh)), off("出生 8月15日", PER.zh));
  const t = "คู่ของคุณ: 15 สิงหาคม – 20 กันยายน";
  assert.equal(LP.scrubText(t, PER.th, { include: true, scrub: SP.scrub }), t);
});
