"use strict";
// tests/unit/fortune-print-signrange3.test.js — second follow-up to the sign-range fix (G1-G4 in fortune-print-signrange.test.js
// and G5-G8 in fortune-print-signrange2.test.js stay as they are). Reviewer re-review of 60f8ea31, "include" off:
//   N1  a typed value / name that is only a piece of the birth date ("สิงหาคม", "August", "April", "สิงหา", "เดือนสิงหาคม") must
//       not break the date phrase first: the whole birth date goes, no day number or "ที่" left (TH / EN / ZH). Only own values
//       that themselves hold a date range are taken out before the date rules (G5 still holds).
//   N2  a range WITH a year is cut only when it holds the birth year (BE or CE); the period label of fortune-period.js
//       ("ช่วงนี้: 7 พ.ย. – 7 ธ.ค. 2569") stays whole even when an end is the birth day-month (TH / EN / ZH)
//   N3  range ends split on any hyphen ("Born Jul 15-Aug 15", "15 Jul -15 Aug"): the birth day-month at an end is seen
//   N4  a birth word (เกิด, วันเกิด, born, birth, birthday, 出生, 生日) just before a no-year range cancels the sign / period label
//       keep; a sign label that holds the word ("ราศีเกิด", "Birth sign", "出生星座") does not
//   N5  the birth date as ISO "1990-08-15" is read as 15 August; a dotted time ("10.30") is never a day-month
const test = require("node:test");
const assert = require("node:assert/strict");
const LP = require("../../fortune-print.js");
const SP = require("../../fortune-share.js");

const off = (t, per) => LP.scrubText(t, per, { include: false, scrub: SP.scrub });
const per = (birth, more) => Object.assign({ birth, names: [], ages: [], typed: [] }, more || {});
const dangling = r => /[–—~～-]\s*$/.test(r) || /^\s*[–—~～-]/.test(r) || /至\s*$/.test(r) || /(?:^|\s)[–—~～-]\s*(?:$|[·(（])/.test(r);

test("N1 a typed value or name that is a piece of the birth date does not break the date phrase (TH / EN / ZH)", () => {
  const TH = per("15 สิงหาคม 2533", { typed: ["20", "8", "สิงหาคม", "2535"] });
  let r = off("คุณเกิด 15 สิงหาคม 2533 ตรงกับวันพุธ", TH);
  assert.ok(!/15|สิงหาคม|2533/.test(r) && r.includes("ตรงกับวันพุธ"), "TH typed month: " + r);
  r = off("เกิดวันพุธที่ 15 สิงหาคม พ.ศ. 2533", TH);
  assert.ok(!/15|ที่|พ\.ศ\.|2533|สิงหาคม/.test(r) && r.includes("เกิดวันพุธ"), "TH ที่ shell: " + r);
  r = off("เกิดวันพุธที่ 15 สิงหาคม พ.ศ. 2533", per("15 สิงหาคม 2533", { names: ["สิงหา"] }));
  assert.ok(!/15|ที่|พ\.ศ\.|2533|สิงหา|คม/.test(r), "TH name สิงหา: " + r);
  r = off("คุณเกิด 15 สิงหาคม 2533", per("15 สิงหาคม 2533", { typed: ["เดือนสิงหาคม"] }));
  assert.ok(!/15|สิงหาคม|2533|คม/.test(r), "TH typed เดือนสิงหาคม: " + r);
  r = off("April was born on 15 April 1990.", per("15 April 1990", { names: ["April"] }));
  assert.ok(!/April|15|1990/.test(r) && r.includes("born"), "EN name April: " + r);
  r = off("Born 15 August 1990 at home", per("15 August 1990", { typed: ["August"] }));
  assert.ok(!/August|15|1990/.test(r) && r.includes("at home"), "EN typed August: " + r);
  r = off("出生于1990年8月15日，周三", per("15日 8月 2533", { typed: ["8月", "20"] }));
  assert.ok(!/1990|8月|15日|年|月/.test(r) && r.includes("周三"), "ZH typed 8月: " + r);
  // G5 still: an own value that holds a range goes whole, first
  const q = "ผมเกิด 15 ส.ค. - 20 ส.ค. จะดีไหม";
  r = off("คำถาม: " + q + " คำตอบ: ดี", per("15 สิงหาคม 2533", { typed: [q, "สิงหาคม"] }));
  assert.ok(!/ผมเกิด|ส\.ค\.|จะดีไหม/.test(r) && r.includes("คำตอบ"), "G5 range in typed: " + r);
});

test("N2 a range with a year that is not the birth year stays whole (fortune-period label), TH / EN / ZH", () => {
  const KEEP = [
    ["ช่วงนี้: 7 พ.ย. – 7 ธ.ค. 2569", per("7 ธันวาคม 2533"), "7 พ.ย. – 7 ธ.ค. 2569"],
    ["This period: 7 Nov – 7 Dec 2026", per("7 December 1990"), "7 Nov – 7 Dec 2026"],
    ["ช่วงนี้: 6 ธ.ค. 2569 – 5 ม.ค. 2570", per("5 มกราคม 2533"), "6 ธ.ค. 2569 – 5 ม.ค. 2570"],
    ["Week of 15 Aug 2027 – 21 Aug 2027", per("15 August 1990"), "15 Aug 2027 – 21 Aug 2027"],
    ["近期：2026年11月7日 – 12月7日", per("7日 12月 2533"), "2026年11月7日 – 12月7日"],
    ["近期：2026年12月6日 – 2027年1月5日", per("5日 1月 2533"), "2026年12月6日 – 2027年1月5日"],
    ["ช่วงนี้: 15 สิงหาคม 2570 – 21 สิงหาคม 2570", per("15 สิงหาคม 2533"), "15 สิงหาคม 2570 – 21 สิงหาคม 2570"],
  ];
  for (const [t, p, keep] of KEEP) assert.ok(off(t, p).includes(keep), `N2 cut: "${t}" -> "${off(t, p)}"`);
  // with the birth year (BE or CE) it still goes whole
  for (const [t, p] of [["15 Jul – 15 Aug 1990", per("15 August 1990")], ["7 พ.ย. – 7 ธ.ค. 2533", per("7 ธันวาคม 2533")],
    ["7 Nov 2026 – 7 Dec 1990", per("7 December 1990")], ["1990年7月15日 – 8月15日", per("15日 8月 2533")],
    ["7 พ.ย. – 7 ธ.ค. 1990", per("7 ธันวาคม 2533")]]) {
    const r = off(t, p);
    assert.ok(!/1990|2533|ธ\.ค\.|Aug|Dec|8月/.test(r) && !dangling(r), `N2 birth-year range left: "${t}" -> "${r}"`);
  }
});

test("N3 range ends split on any hyphen", () => {
  for (const t of ["Born Jul 15-Aug 15", "Born 15 Jul -15 Aug", "Born 15 Jul- 15 Aug"]) {
    const r = off(t, per("15 August 1990"));
    assert.ok(!/Aug|15/.test(r) && !dangling(r), `N3: "${t}" -> "${r}"`);
  }
  const r = off("เกิด 15 ก.ค.-15 ส.ค.", per("15 สิงหาคม 2533"));
  assert.ok(!/ส\.ค\.|15/.test(r) && !dangling(r), "N3 TH: " + r);
});

test("N4 a birth word before a no-year range cancels the label keep; a sign label holding the word does not", () => {
  const GONE = [
    ["เกิดช่วง 15 ก.ค. – 15 ส.ค.", per("15 สิงหาคม 2533")],
    ["วันเกิดของคุณอยู่ในช่วง 1 ส.ค. – 15 ส.ค.", per("15 สิงหาคม 2533")],
    ["You were born in the period 15 Jul – 15 Aug", per("15 August 1990")],
    ["Your birthday falls in the dates 1 Aug – 15 Aug", per("15 August 1990")],
    ["出生日期 7月15日 – 8月15日", per("15日 8月 2533")],
    ["生日期间 8月1日 – 8月15日", per("15日 8月 2533")],
  ];
  for (const [t, p] of GONE) {
    const r = off(t, p);
    assert.ok(!/15\s*(?:ส\.ค\.|Aug)|8月15日/.test(r) && !dangling(r), `N4 birth range kept: "${t}" -> "${r}"`);
  }
  const KEEP = [
    ["ราศีเกิด (อาทิตย์สถิต) ♋ ราศีกรกฎ 28.4° ธาตุน้ำ · ช่วงโดยประมาณ 15 ก.ค. – 15 ส.ค.", per("15 สิงหาคม 2533"), "15 ก.ค. – 15 ส.ค."],
    ["Birth sign (Sun position) ♋ Cancer 28.4° Water element · approx. dates 15 Jul – 15 Aug", per("15 August 1990"), "15 Jul – 15 Aug"],
    ["出生星座（太阳所在） ♋ 巨蟹座 28.4° 水象 · 大约日期 7月15日 – 8月15日", per("15日 8月 2533"), "7月15日 – 8月15日"],
  ];
  for (const [t, p, keep] of KEEP) assert.ok(off(t, p).includes(keep), `N4 sign range cut: "${t}" -> "${off(t, p)}"`);
});

test("N5 ISO birth date and dotted times", () => {
  const p = per("1990-08-15");
  let r = off("Born 15 August 1990", per("15 August 1990"));
  assert.ok(!/15|August/.test(r), r);
  r = off("Born Jul 15 – Aug 15", p);
  assert.ok(!/Aug 15/.test(r) && !dangling(r), "N5 ISO birth, range ending on 15 Aug: " + r);
  // a birth value with a dotted time: the day-month is still 15 August, not "10.30"
  for (const b of ["15 สิงหาคม 2533 10.30", "15 August 1990 10.30"]) {
    const x = off("เกิด 15 ก.ค. – 15 ส.ค. / Born 15 Jul – 15 Aug", per(b));
    assert.ok(!/15\s*(?:ส\.ค\.|Aug)/.test(x) && !dangling(x), `N5 time in the birth value (${b}): ` + x);
  }
  assert.ok(off("ช่วงที่ดี 10 ต.ค. – 30 ต.ค.", per("15 สิงหาคม 2533 10.30")).includes("10 ต.ค. – 30 ต.ค."), "N5 a range on other days stays");
});
