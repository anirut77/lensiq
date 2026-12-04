"use strict";
// tests/unit/fortune-print-signrange6.test.js — Fable review of 83beb7c9, G1 (privacy, blocking), "include" off. Written before the
// fix; must fail on 83beb7c9. K1-K4 (signrange5) stopped bare month pieces and near years from marking a range as typed; but a
// partner's date arrives only as single pieces ("20", "9", "กันยายน", "2535"), so a range holding the partner's birth day-month, or the
// partner's year when it is this year / next year, printed unchanged. Privacy wins over keeping a range:
//   P1  the partner's day-month is passed as a pair (personal.partner, from fortune-share.js personalOf) and treated like the
//       birth day-month: a range with the partner's day-month at an end goes whole, labelled or not (TH / EN / ZH)
//   P2  a range holding the partner's year goes whole, also when that year is this year or next (CE or BE): "Partner window:
//       20 Sep 2026 – 25 Sep 2026" with the partner born 2026 / 2569
//   P3  a single date phrase with the partner's day-month and year goes (no "20" left from "20 กันยายน 2535")
//   P4  K1-K4 still hold (the sign range and the period label with partner pieces but no partner pair at their ends)
//   P5  (Fable G6) "Sep" and "September" are the same month for the partner pair; a name "April Smith" goes, the sign range
//       "Aries (Mar 21 – Apr 19)" stays
//   P6  (Fable G7) a date cut across two parts of a folded screen paragraph is found when the parts are joined first:
//       LQPrint.partsWhole joins and then scrubs
const test = require("node:test");
const assert = require("node:assert/strict");
const LP = require("../../fortune-print.js");
const SP = require("../../fortune-share.js");

const off = (t, per) => LP.scrubText(t, per, { include: false, scrub: SP.scrub });
const per = (birth, more) => Object.assign({ birth, names: [], ages: [], typed: [], partner: [] }, more || {});
const gone = (t, p, bad, what) => { const r = off(t, p); for (const b of bad) assert.ok(!r.includes(b), `${what}: "${b}" left in "${r}"`); return r; };
const keeps = (t, p, keep, what) => assert.ok(off(t, p).includes(keep), `${what}: "${t}" -> "${off(t, p)}"`);
const y = new Date().getFullYear();

test("P1 a range with the partner's day-month at an end goes, TH / EN / ZH, labelled or not", () => {
  const th = per("15 สิงหาคม 2533", { typed: ["20", "9", "กันยายน", "2535"], partner: ["20 กันยายน 2535"] });
  gone("คู่ของคุณ: 20 กันยายน – 25 กันยายน", th, ["กันยายน", "20", "25"], "P1 TH");
  gone("ช่วงโดยประมาณ 20 ก.ย. – 25 ก.ย.", th, ["ก.ย."], "P1 TH labelled");
  const en = per("15 August 1990", { typed: ["20", "5", "May", "1992"], partner: ["20 May 1992"] });
  gone("Partner born May 20 – Jun 1", en, ["May 20", "Jun 1"], "P1 EN");
  const zh = per("15日 8月 2533", { typed: ["20", "9", "9月", "2535"], partner: ["20 9月 2535"] });
  gone("伴侣出生 9月20日 – 9月25日", zh, ["9月20日", "9月25日"], "P1 ZH");
});

test("P2 a range holding the partner's year goes, also this year / next year, CE or BE", () => {
  for (const py of [y, y - 1, y + 1]) {
    const en = per("15 August 1990", { typed: ["20", "9", "September", String(py)], partner: ["20 September " + py] });
    gone(`Partner window: 20 Sep ${py} – 25 Sep ${py}`, en, [String(py), "Sep"], "P2 CE " + py);
    const th = per("15 สิงหาคม 2533", { typed: ["20", "9", "กันยายน", String(py + 543)], partner: ["20 กันยายน " + (py + 543)] });
    gone(`ช่วงของคู่: 1 ต.ค. ${py + 543} – 5 ต.ค. ${py + 543}`, th, [String(py + 543), "ต.ค."], "P2 BE " + (py + 543));
  }
});

test("P3 a single date phrase with the partner's day-month and year goes whole", () => {
  const th = per("15 สิงหาคม 2533", { typed: ["20", "9", "กันยายน", "2535"], partner: ["20 กันยายน 2535"] });
  const r = gone("คู่ของคุณเกิด 20 กันยายน 2535 เป็นคนอบอุ่น", th, ["20", "กันยายน", "2535"], "P3 TH");
  assert.ok(r.includes("เป็นคนอบอุ่น"), "P3 the rest stays: " + r);
});

test("P4 K1-K4 still hold with a partner pair that is not at a range's end", () => {
  const zh = per("15日 8月 2533", { typed: ["7日", "8月", "1月", "2535"], partner: ["7 8月 2535"] });
  keeps("水象 · 大约日期 7月15日 – 8月15日", zh, "7月15日 – 8月15日", "P4 K1 sign range");
  keeps(`近期：${y}年11月7日 – 12月7日`, zh, `${y}年11月7日 – 12月7日`, "P4 K1 period label");
  const en = per("15 August 1990", { typed: ["May", "21", "1992"], partner: ["21 May 1992"] });
  keeps("Taurus · approx. dates Apr 20 – May 20", en, "Apr 20 – May 20", "P4 K2 sign range");
  keeps(`This period: 7 May – 6 Jun ${y + 1}`, en, `7 May – 6 Jun ${y + 1}`, "P4 K2 period label");
  keeps(`This period: 7 Nov – 7 Dec ${y}`, per("15 August 1990", { typed: [String(y)] }), `7 Nov – 7 Dec ${y}`, "P4 K4 typed year, no partner");
});

test("P5 Sep / September are one month for the partner pair; a name 'April Smith' goes, the sign range stays", () => {
  const en = per("15 August 1990", { typed: ["20", "9", "Sep", "1992"], partner: ["20 Sep 1992"] });
  gone("Partner born September 20 – September 25", en, ["September 20", "September 25"], "P5 Sep vs September");
  const en2 = per("15 August 1990", { typed: ["20", "9", "September", "1992"], partner: ["20 September 1992"] });
  gone("Partner: 20 Sep – 25 Sep", en2, ["20 Sep", "25 Sep"], "P5 September vs Sep");
  const n = per("15 August 1990", { names: ["April Smith"] });
  const r = off("For April Smith: Aries (Mar 21 – Apr 19)", n);
  assert.ok(!/April Smith/.test(r) && r.includes("Mar 21 – Apr 19"), "P5 name: " + r);
});

test("P6 parts of a folded paragraph are joined before the scrub (LQPrint.partsWhole)", () => {
  const p = per("15 สิงหาคม 2533");
  const clean = s => off(s, p);
  const parts = ["คุณเกิดวันที่ 15", "สิงหาคม 2533 จึงเป็นคนช่างคิด"];
  assert.equal(typeof LP.partsWhole, "function", "LQPrint.partsWhole");
  const w = LP.partsWhole(parts, "th", clean);
  assert.ok(!/15|สิงหาคม|2533/.test(w), "P6 joined then scrubbed: " + w);
  assert.ok(w.includes("จึงเป็นคนช่างคิด"), "P6 the rest stays: " + w);
  assert.equal(LP.partsWhole(["你的生日在", "8月15日，所以你很细心。"], "zh", s => s), "你的生日在8月15日，所以你很细心。", "P6 zh joins without a space");
});
