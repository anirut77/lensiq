"use strict";
// tests/unit/fortune-print-signrange5.test.js — fourth follow-up (Fable review of 0df830ba), "include" off. Over-cut regression,
// not a leak: the F2 / F3 rule "a range holding a typed value goes whole" also dropped kept ranges when a typed value or name was
// only a date piece or a single character found inside them. 5a4d3e44 kept these whole; they stay whole again:
//   K1  ZH partner entered (typed "7日", "8月", "1月"): the sign range and the period label (partner "1月" inside "11月")
//   K2  EN partner born in May (typed "May", "20"): "Taurus · approx. dates Apr 20 – May 20", "This period: 7 May – 6 Jun 2027"
//   K3  a one-character name ("A", "ก"): "Leo (Jul 23 – Aug 22)", the Thai sign range
//   K4  a typed 4-digit value equal to the period's own year (this year or the next, CE or BE): the period label stays
//   K5  still (F2 / F3): a typed partner date range with its year goes; a typed "15 ส.ค." / "15 Aug" range goes; F1 typed text goes
// Known, left on the safe side: "คนเกิดวันศุกร์ ช่วงนี้: 7 พ.ย. – 7 ธ.ค. 2569" (a birth word and a period label at the clause boundary,
// with the birth day-month at an end) is cut.
const test = require("node:test");
const assert = require("node:assert/strict");
const LP = require("../../fortune-print.js");
const SP = require("../../fortune-share.js");

const off = (t, per) => LP.scrubText(t, per, { include: false, scrub: SP.scrub });
const per = (birth, more) => Object.assign({ birth, names: [], ages: [], typed: [] }, more || {});
const norm = s => String(s).replace(/\s+/g, " ").trim();
const keeps = (t, p, keep, what) => assert.ok(off(t, p).includes(keep), `${what}: "${t}" -> "${off(t, p)}"`);

test("K1 ZH partner date pieces do not drop the sign range or the period label", () => {
  const p = per("15日 8月 2533", { typed: ["7日", "8月", "1月", "2535"] });
  keeps("水象 · 大约日期 7月15日 – 8月15日", p, "7月15日 – 8月15日", "K1 sign range");
  keeps("近期：2026年11月7日 – 12月7日", p, "2026年11月7日 – 12月7日", "K1 period label");
});

test("K2 EN partner born in May: the sign range and the period label stay", () => {
  const p = per("15 August 1990", { typed: ["May", "20", "1992"] });
  keeps("Taurus · approx. dates Apr 20 – May 20", p, "Apr 20 – May 20", "K2 sign range");
  keeps("This period: 7 May – 6 Jun 2027", p, "7 May – 6 Jun 2027", "K2 period label");
  const t = per("15 สิงหาคม 2533", { typed: ["พฤษภาคม", "พ.ค."] });
  keeps("ช่วงนี้: 7 พ.ค. – 6 มิ.ย. 2570", t, "7 พ.ค. – 6 มิ.ย. 2570", "K2 TH period label");
});

test("K3 a one-character name does not drop a range", () => {
  keeps("Leo (Jul 23 – Aug 22)", per("15 August 1990", { names: ["A"] }), "Jul 23 – Aug 22", "K3 EN");
  keeps("ธาตุน้ำ · ช่วงโดยประมาณ 15 ก.ค. – 15 ส.ค.", per("15 สิงหาคม 2533", { names: ["ก"] }), "15 ก.ค. – 15 ส.ค.", "K3 TH");
});

test("K4 a typed year equal to the period's own year does not drop the period label", () => {
  const y = new Date().getFullYear();
  keeps(`This period: 7 Nov – 7 Dec ${y}`, per("15 August 1990", { typed: [String(y)] }), `7 Nov – 7 Dec ${y}`, "K4 CE");
  keeps(`ช่วงนี้: 7 พ.ย. – 7 ธ.ค. ${y + 543}`, per("15 สิงหาคม 2533", { typed: [String(y + 543)] }), `7 พ.ย. – 7 ธ.ค. ${y + 543}`, "K4 BE");
  keeps(`This period: 6 Dec ${y} – 5 Jan ${y + 1}`, per("15 August 1990", { typed: [String(y + 1)] }), `6 Dec ${y} – 5 Jan ${y + 1}`, "K4 next year");
});

test("K5 still: typed partner ranges, typed birth day-month ranges and typed text go", () => {
  const r = off("Partner window: 20 September 1992 – 25 September 1992", per("15 August 1990", { typed: ["20", "September", "1992"] }));
  assert.ok(!/September|1992/.test(r), "K5 partner window: " + r);
  const r2 = off("Partner window: 20 Sep 1992 – 25 Sep 1992", per("15 August 1990", { typed: ["1992"] }));
  assert.ok(!/1992/.test(r2), "K5 typed partner year alone: " + r2);
  assert.equal(norm(off("คำถาม: ช่วง 15 ส.ค. – 20 ส.ค.", per("15 สิงหาคม 2533", { typed: ["ช่วง", "15 ส.ค."] }))), "คำถาม:");
  assert.equal(norm(off("Question: dates 15 Aug – 20 Aug", per("15 August 1990", { typed: ["dates", "15 Aug"] }))), "Question:");
  const q = "is August good for my secret surgery?";
  assert.equal(norm(off("Q: " + q + " A: yes", per("15 August 1990", { typed: [q] }))), "Q: A: yes");
});
