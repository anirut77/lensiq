"use strict";
// tests/unit/fortune-print-signrange4.test.js — third follow-up (Fable review of 5a4d3e44, scrubText FAIL), "include" off.
// G1-G4 (signrange), G5-G8 (signrange2) and N1-N5 (signrange3) stay as they are and must stay green.
//   F1  (blocker, regression vs 60f8ea31) a typed text / name that HOLDS a birth-date piece as an ordinary word ("is August good
//       for my secret surgery?", "… Somchai may fire me", "เดือนสิงหาคมนี้…", name "August Smith") is taken out whole; nothing
//       of it is left on paper
//   F2  a range with a year that is not the birth year is still cut when a birth word is in its clause and an end is the birth
//       day-month; a typed partner date inside a year range goes; the fortune-period labels still stay whole
//   F3  a typed label word + a typed birth day-month inside a range: everything typed goes ("คำถาม: ช่วง 15 ส.ค. – 20 ส.ค." -> "คำถาม:")
const test = require("node:test");
const assert = require("node:assert/strict");
const LP = require("../../fortune-print.js");
const SP = require("../../fortune-share.js");

const off = (t, per) => LP.scrubText(t, per, { include: false, scrub: SP.scrub });
const per = (birth, more) => Object.assign({ birth, names: [], ages: [], typed: [] }, more || {});
const norm = s => String(s).replace(/\s+/g, " ").trim();
const dangling = r => /[–—~～-]\s*$/.test(r) || /^\s*[–—~～-]/.test(r) || /至\s*$/.test(r) || /(?:^|\s)[–—~～-]\s*(?:$|[·(（])/.test(r);

test("F1 a typed text or name holding a birth-date word is taken out whole", () => {
  let q = "is August good for my secret surgery?";
  assert.equal(norm(off("Q: " + q + " A: yes", per("15 August 1990", { typed: [q] }))), "Q: A: yes");
  q = "I dreamt my boss Somchai may fire me";
  let r = off("Q: " + q + " A: yes", per("15 May 1990", { typed: [q] }));
  assert.ok(!/dreamt|boss|Somchai|fire|may/i.test(r) && r.includes("A: yes"), "EN may: " + r);
  q = "เดือนสิงหาคมนี้จะได้งานที่บริษัทลับไหม";
  r = off("คำถาม: " + q + " คำตอบ: ได้", per("15 สิงหาคม 2533", { typed: [q] }));
  assert.ok(!/สิงหาคม|บริษัทลับ|จะได้งาน/.test(r) && r.includes("คำตอบ: ได้"), "TH: " + r);
  assert.equal(norm(off("For August Smith", per("15 August 1990", { names: ["August Smith"] }))), "For");
  q = "march on with the secret plan?";
  r = off("Q: " + q + " A: yes", per("15 March 1990", { typed: [q] }));
  assert.ok(!/secret|plan|march/i.test(r) && r.includes("A: yes"), "EN march: " + r);
  // the birth date itself still goes whole beside typed text
  r = off("คุณเกิด 15 สิงหาคม 2533 · คำถาม: " + "เดือนสิงหาคมนี้จะได้งานที่บริษัทลับไหม", per("15 สิงหาคม 2533", { typed: ["เดือนสิงหาคมนี้จะได้งานที่บริษัทลับไหม"] }));
  assert.ok(!/15|2533|สิงหาคม|บริษัทลับ/.test(r), "TH both: " + r);
});

test("F2 a year range with a birth word and the birth day-month at an end goes; typed partner dates go; period labels stay", () => {
  for (const [t, p] of [["Born 15 August – 3 December 2026", per("15 August 1990")], ["เกิด 15 สิงหาคม – 3 ธันวาคม 2569", per("15 สิงหาคม 2533")],
    ["出生 8月15日 – 2026年12月3日", per("15日 8月 2533")]]) {
    const r = off(t, p);
    assert.ok(!/15\s*(?:August|สิงหาคม)|8月15日|December|ธันวาคม|12月3日/.test(r) && !dangling(r), `F2 birth range kept: "${t}" -> "${r}"`);
  }
  const r = off("Partner window: 20 September 1992 – 25 September 1992", per("15 August 1990", { typed: ["20", "September", "1992"] }));
  assert.ok(!/September|1992|\b20\b/.test(r) && !dangling(r), "F2 typed partner date: " + r);
  // fortune-period.js label() forms stay whole (also with the birth day-month at an end)
  const KEEP = [
    ["ช่วงนี้: 7 พ.ย. – 7 ธ.ค. 2569", per("7 ธันวาคม 2533"), "7 พ.ย. – 7 ธ.ค. 2569"],
    ["This period: 7 Nov – 7 Dec 2026", per("7 December 1990"), "7 Nov – 7 Dec 2026"],
    ["ช่วงนี้: 6 ธ.ค. 2569 – 5 ม.ค. 2570", per("5 มกราคม 2533"), "6 ธ.ค. 2569 – 5 ม.ค. 2570"],
    ["This period: 6 Dec 2026 – 5 Jan 2027", per("5 January 1990"), "6 Dec 2026 – 5 Jan 2027"],
    ["近期：2026年11月7日 – 12月7日", per("7日 12月 2533"), "2026年11月7日 – 12月7日"],
    ["近期：2026年12月6日 – 2027年1月5日", per("5日 1月 2533"), "2026年12月6日 – 2027年1月5日"],
  ];
  for (const [t, p, keep] of KEEP) assert.ok(off(t, p).includes(keep), `F2 period label cut: "${t}" -> "${off(t, p)}"`);
});

test("F3 a typed label word and a typed birth day-month in a range: all typed text goes", () => {
  assert.equal(norm(off("คำถาม: ช่วง 15 ส.ค. – 20 ส.ค.", per("15 สิงหาคม 2533", { typed: ["ช่วง", "15 ส.ค."] }))), "คำถาม:");
  assert.equal(norm(off("Question: dates 15 Aug – 20 Aug", per("15 August 1990", { typed: ["dates", "15 Aug"] }))), "Question:");
});
