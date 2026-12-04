"use strict";
// tests/unit/fortune-print-short-groups.test.js — Fable review of 83beb7c9, G3 (blocking). Written before the fix; must fail on
// 83beb7c9. The face-reading short sample printed the pointer to an on-screen control ("แนวทางที่ผู้มีความเชื่อนิยมทำ เลือกความเชื่อ
// ของคุณเพื่อดูเฉพาะที่ตรงกัน อ่านได้ฟรี"), the reading's closing disclaimer ("ไม่มีอะไรแน่นอนตายตัว …") in a reading slot, and the
// summary sentence again under "ภาพรวม". Why: the main reading took the first unit of ANY group after the summary; this reading
// had no work / money groups, and its "สิ่งที่ควรทำ" group is all caution parts plus a separate disclaimer paragraph, so the
// disclaimer and the next groups (the beliefs picker, its pointer line) filled the slots. Pure checks on LQPrint.shortA4 with a
// model shaped like fromDom's for that page (reading paragraphs carry the fold's non-enumerable "part" mark):
//   S4  when the reading's paragraphs are marked (fortune-read.js), the main reading is taken only from them: no unmarked
//       paragraph (a disclaimer, a pointer to a control, a page's own note) and no list (a table of palaces) fills a slot;
//       caution parts are skipped; a group with none left is left out
//   S5  the summary sentence is not printed again: a main unit holding it prints without it where it stands at the unit's start
//       or end (Thai) or between sentence marks (EN / ZH); a unit holding it inside a sentence ("前者显示，<summary>。") is skipped
//   S6  without marks (an older page) the main reading is chosen as before
//   S7  (owner inbox entry 54) the summary keeps its label as on screen and on the full A4 ("เด่นที่สุด <sentence>"); a summary
//       without a label prints as before
const test = require("node:test");
const assert = require("node:assert/strict");
const LP = require("../../fortune-print.js");

const part = (text, k, caution) => Object.defineProperty(Object.assign({ t: "p", text }, caution ? { caution: true } : {}), "part", { value: String(k), enumerable: false });
const SUM = "จากธาตุน้ำ คุณมีไหวพริบและแก้สถานการณ์เฉพาะหน้าเก่ง";
function faceModel() {
  return { lang: "th", title: "อ่านโหงวเฮ้ง", sections: [
    { level: 2, heading: "สรุปสั้น", blocks: [{ t: "list", items: [{ label: "เด่นที่สุด", text: SUM }] }] },
    { level: 2, heading: "แผนปรับดวง 3 ข้อ", blocks: [{ t: "list", ordered: true, items: [{ label: "ธาตุน้ำ", text: "เลือกสีน้ำเงิน" }] }] },
    { level: 2, heading: "ภาพรวม", blocks: [part("จุดที่เด่นที่สุดครั้งนี้คือธาตุน้ำ 94%", 0), part("เสริมด้วยธาตุไฟ " + SUM, 0), part("ส่วนห้าภูเขาสมดุลดี", 1, true)] },
    { level: 2, heading: "ตัวตน", blocks: [part("คนหน้ารูปน้ำมีจิตใจอ่อนโยนแต่ไม่อ่อนแอ", 0)] },
    { level: 2, heading: "ความรัก", blocks: [part("เสน่ห์ของคนหน้ารูปน้ำอยู่ที่ความเป็นกันเอง", 0)] },
    { level: 2, heading: "สิ่งที่ควรทำ", blocks: [part("สุดท้ายเป็นข้อแนะนำที่ทำได้จริง", 0, true), part("ตำราแนะนำให้ตั้งเป้าหมาย", 1, true),
      { t: "p", text: "ไม่มีอะไรแน่นอนตายตัว คำอ่านนี้เป็นการวิเคราะห์ตามตำราโหงวเฮ้งและความเชื่อดั้งเดิม" }] },
    { level: 1, heading: "สิ่งที่ทำได้ตามความเชื่อ", blocks: [{ t: "p", text: "แนวทางที่ผู้มีความเชื่อนิยมทำ เลือกความเชื่อของคุณเพื่อดูเฉพาะที่ตรงกัน อ่านได้ฟรี" },
      { t: "p", text: "ตัวเลือกนี้และผลดวงของคุณเก็บอยู่ในเครื่องนี้เท่านั้น ไม่ถูกส่งออกไป" }] },
    { level: 2, heading: "สิบสองวัง (十二宫)", blocks: [{ t: "p", text: "วังเด่นของคุณ: วังทรัพย์ — กดปุ่ม สิบสองวัง ใต้ภาพเพื่อดูตำแหน่ง" }, { t: "list", items: [{ text: "วังชีวิต ละเอียดประณีต" }] }] },
  ] };
}
const mainOf = s => { const i = s.sections.findIndex(x => x.heading === LP.RW.th.main); return s.sections.slice(i + 1).filter(x => x.level === 3); };
const all = s => s.sections.flatMap(x => x.blocks.flatMap(b => b.t === "p" ? [b.text] : b.t === "list" ? b.items.map(i => i.text) : [])).join(" | ");

test("S4 marked reading: the main reading comes only from the reading's own paragraphs", () => {
  const s = LP.shortA4(faceModel()), main = mainOf(s), t = all(s);
  assert.deepEqual(main.map(x => x.heading), ["ภาพรวม", "ตัวตน", "ความรัก"], "main groups: " + JSON.stringify(main.map(x => x.heading)));
  for (const bad of ["เลือกความเชื่อของคุณ", "ไม่มีอะไรแน่นอนตายตัว", "เก็บอยู่ในเครื่องนี้", "กดปุ่ม", "วังชีวิต", "สุดท้ายเป็นข้อแนะนำ"]) assert.ok(!t.includes(bad), "printed: " + bad + " | " + t);
});

test("S5 the summary sentence is printed once", () => {
  const s = LP.shortA4(faceModel()), t = all(s);
  assert.equal(t.split(SUM).length - 1, 1, "summary sentence " + (t.split(SUM).length - 1) + " times: " + t);
  const ov = mainOf(s).find(x => x.heading === "ภาพรวม");
  assert.ok(ov && ov.blocks[0].text === "จุดที่เด่นที่สุดครั้งนี้คือธาตุน้ำ 94% เสริมด้วยธาตุไฟ", "overview without the summary sentence: " + (ov && ov.blocks[0].text));
});

test("S6 without marks the main reading is chosen as before", () => {
  const m = { lang: "en", title: "t", sections: [
    { level: 2, heading: "Summary", blocks: [{ t: "p", text: "You think fast." }] },
    { level: 2, heading: "Work", blocks: [{ t: "p", text: "You work well in a team." }] },
    { level: 2, heading: "Money", blocks: [{ t: "list", items: [{ text: "You save steadily." }] }] },
  ] };
  assert.deepEqual(mainOf(LP.shortA4(m)).map(x => [x.heading, x.blocks[0].text]), [["Work", "You work well in a team."], ["Money", "You save steadily."]]);
});

test("S5b the summary inside a sentence: the unit is skipped, never left broken", () => {
  const zh = "你的脸庞圆润、线条柔和，在面相里归为水形";
  const m = { lang: "zh", title: "t", sections: [
    { level: 2, heading: "简要总结", blocks: [{ t: "list", items: [{ label: "最突出", text: zh }] }] },
    { level: 2, heading: "总览", blocks: [part("这次的重点是水形脸。前者显示，" + zh + "。后者则说明你很自信。", 0), part("你适应力强，观察细腻。", 1)] },
    { level: 2, heading: "性格", blocks: [part("你很有主见。" + zh + "。你相信自己的判断。", 0)] },
  ] };
  const main = mainOf(LP.shortA4(m)).map(x => [x.heading, x.blocks[0].text]);
  assert.deepEqual(main, [["总览", "你适应力强，观察细腻。"], ["性格", "你很有主见。你相信自己的判断。"]]);
});

test("S7 the short summary keeps its label", () => {
  const s = LP.shortA4(faceModel()), sum = s.sections.find(x => x.heading === "สรุปสั้น");
  assert.ok(sum, "no summary");
  const b = sum.blocks[0], items = b.t === "list" ? b.items : [{ text: b.text }];
  assert.equal(items.length, 1);
  assert.deepEqual([items[0].label, items[0].text], ["เด่นที่สุด", SUM], "summary: " + JSON.stringify(b));
  const m = { lang: "en", title: "t", sections: [
    { level: 2, heading: "Summary", blocks: [{ t: "p", text: "You think fast." }] },
    { level: 2, heading: "Work", blocks: [{ t: "p", text: "You work well in a team." }] },
  ] };
  assert.deepEqual(LP.shortA4(m).sections.find(x => x.heading === "Summary").blocks, [{ t: "p", text: "You think fast." }]);
});
