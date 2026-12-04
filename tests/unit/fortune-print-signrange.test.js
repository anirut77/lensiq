"use strict";
// tests/unit/fortune-print-signrange.test.js — FIXED TEST SET, reviewer verdict C on fortune-print 2680633d (2026-12-03), locked
// BEFORE the fix in ~/LENSIQ-field/evals/fortune-print/relock3/ (evals-locks/fortune-print.sha256).
// Defect: with "include" off, the ZH paper printed "水象 · 大约日期 –": the fixed date range of the sign ("7月15日 – 8月15日",
// the same for everyone born under it) was taken out because its day equals the birth day. Contract, TH / EN / ZH:
//   G1  a date RANGE ("<date> – <date>", the sign's fixed range) is printed whole with include off, even when a day or month in it
//       equals the person's; the line keeps its label ("大约日期 7月15日 – 8月15日")
//   G2  the person's own birth date in the same text is still taken out whole (no year, no month name, no broken shell)
//   G3  include on: the text is unchanged
//   G4  never a dangling range: no "–" / "—" left at the end of a text or next to nothing
const test = require("node:test");
const assert = require("node:assert/strict");
const LP = require("../../fortune-print.js");

const CASES = {
  th: { per: { birth: "15 สิงหาคม 2533", names: [], ages: [], typed: [] },
    range: "ธาตุน้ำ · ช่วงโดยประมาณ 15 ก.ค. – 15 ส.ค.", keep: "15 ก.ค. – 15 ส.ค.",
    birth: "เกิดวันพุธที่ 15 สิงหาคม พ.ศ. 2533 (ไม่ระบุเวลา)", gone: ["สิงหาคม", "2533", "พ.ศ."] },
  en: { per: { birth: "15 August 1990", names: [], ages: [], typed: [] },
    range: "Water · approx. dates 15 Jul – 15 Aug", keep: "15 Jul – 15 Aug",
    birth: "Born on Wednesday · 15 August 1990 (birth time unknown)", gone: ["August", "1990"] },
  zh: { per: { birth: "15日 8月 2533", names: [], ages: [], typed: ["15", "8"] },
    range: "水象 · 大约日期 7月15日 – 8月15日", keep: "7月15日 – 8月15日",
    birth: "周三出生 · 1990年8月15日 (出生时间不详)", gone: ["1990", "年8月", "8月15日 ("] },
};
for (const lang of Object.keys(CASES)) {
  const C = CASES[lang];
  test(`G1-G4 [${lang}] the sign's fixed date range stays whole; the birth date still goes`, () => {
    const r = LP.scrubText(C.range, C.per, { include: false });
    assert.ok(r.includes(C.keep), `G1 range kept: "${C.range}" -> "${r}"`);
    assert.ok(!/[–—-]\s*$/.test(r) && !/(?:^|\s)[–—]\s*(?:$|[·(])/.test(r), "G4 dangling dash: " + r);
    const both = LP.scrubText(C.birth + " " + C.range, C.per, { include: false });
    assert.ok(both.includes(C.keep), "G1 range kept next to the birth line: " + both);
    const b = both.replace(C.keep, "");
    for (const g of C.gone) assert.ok(!b.includes(g), `G2 "${g}" left in: ` + both);
    assert.equal(LP.scrubText(C.range, C.per, { include: true }), C.range, "G3 include on");
    // ranges in other forms: en dash, em dash, hyphen with spaces, 至 / ～ in Chinese
    const alt = { th: "ช่วง 15 ก.ค. - 15 ส.ค.", en: "approx. 15 Jul — 15 Aug", zh: "大约 7月15日至8月15日" }[lang];
    const ra = LP.scrubText(alt, C.per, { include: false });
    assert.ok(/\d/.test(ra) && !/(?:^|\s)[–—-]\s*$/.test(ra) && !/至\s*$/.test(ra), "other range form kept whole: " + ra);
  });
}
