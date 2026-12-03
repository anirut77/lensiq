"use strict";
// tests/unit/fortune-print-entry27.test.js — FIXED TEST SET, owner inbox 2026-11-21 entry 27 items 5-7 (print output), written
// and locked BEFORE the build in ~/LENSIQ-field/evals/fortune-print/relock2/ (sha256 in evals-locks/fortune-print.sha256).
// Browser half: tests/e2e/fortune-print-entry27.e2e.mjs. Pure checks on fortune-print.js, TH / EN / ZH:
//   E5  birth date with "include" off: a date that holds birth data is never printed broken ("เกิดวันพุธที่ 15 พ.ศ."): the paper
//       shows the full date (include on: the text is unchanged) or no part of it (no month, no year in BE or CE, no era word
//       without its year, no day number left from it, no 年 / 月 / 日 shell); dates that are not birth data stay (planner ranges)
//   E6  footer / header: no web address on paper (no http, ://, localhost, 127.0.0.1, github.io, .html, www.), whatever the
//       model's link is; the footer prints the brand (LENSIQ) and the date, and the disclaimer line, as before. The fallback
//       print view in fortune-share.js prints no address either
//   E7a the same heading twice in a row (a tab named "ภาพรวม" and its first group "ภาพรวม") is printed once; every block is kept
//   E7b 80 mm short receipt: LQPrint.receipt(model) keeps the figure, a summary, exactly three key lines (from three different
//       groups), the plan (at most three items, its colour / icon advice kept) and a line that the full report prints on A4;
//       every printed sentence is the reading's own text (a prefix of it); the receipt holds at most a fifth of the full text;
//       rendered on 80 mm it keeps the disclaimer footer; a crisis model gives no receipt; the full model is unchanged
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ROOT = path.join(__dirname, "..", "..");
const LP = require("../../fortune-print.js");
const SP = require("../../fortune-share.js");

const LANGS = ["th", "en", "zh"];
const DATE = new Date(2026, 11, 3, 9, 30);
const LINE = {
  th: "เป็นหลักโหราศาสตร์ ซึ่งเป็นความเชื่อส่วนบุคคล โปรดใช้วิจารณญาณ",
  en: "Based on astrological principles, which are a matter of personal belief. Please use your own judgement.",
  zh: "基于命理学原则，属个人信仰，请自行判断。",
};
// re-lock (owner inbox entry 54, item 3 of entry 47): the palm page names its own school instead of astrology; the E7b receipt
// is a palm model, so its footer must carry exactly this line and not the astrology line
const PALM_LINE = {
  th: "เป็นหลักตำราลายมือ ซึ่งเป็นความเชื่อส่วนบุคคล โปรดใช้วิจารณญาณ",
  en: "Based on palm-reading principles, which are a matter of personal belief. Please use your own judgement.",
  zh: "基于手相学原则，属个人信仰，请自行判断。",
};

/* ---------------- E5 ---------------- */
// what fortune-share.js personal() reads from the horoscope form (day, month option text, year) and the result's own lines
const BIRTH = {
  th: { per: { birth: "15 สิงหาคม 2533", names: [], ages: [], typed: [] }, month: ["สิงหาคม", "ส.ค."],
    lines: ["เกิดวันพุธที่ 15 สิงหาคม พ.ศ. 2533 (ไม่ระบุเวลา)", "เกิดวันพุธที่ 15 สิงหาคม พ.ศ. 2533 เวลา 08:30 น.",
      "คุณเกิดวันที่ 15 ส.ค. 2533 ตรงกับวันพุธ", "ปีเกิด พ.ศ. 2533 (ค.ศ. 1990) ปีมะเมีย", "วันเกิด 15/08/2533"] },
  en: { per: { birth: "15 August 1990", names: [], ages: [], typed: [] }, month: ["August", "Aug"],
    lines: ["Born on Wednesday · 15 August 1990 (birth time unknown)", "Born on Wednesday · August 15, 1990 08:30",
      "You were born on the 15th of August 1990, a Wednesday.", "Year of birth 1990 (BE 2533), year of the Horse", "Birth date 1990-08-15"] },
  zh: { per: { birth: "15 8月 1990", names: [], ages: [], typed: [] }, month: ["8月"],
    lines: ["周三出生 · 1990年8月15日 (出生时间不详)", "周三出生 · 1990年8月15日 08:30", "你出生于公元1990年8月15日，星期三。",
      "出生年份 1990年（佛历 2533），属马", "出生日期 1990-08-15"] },
};
const ERA = /(?:พ\.\s?ศ\.|ค\.\s?ศ\.|\bB\.?E\.?\b|\bC\.?E\.?\b|\bA\.?D\.?\b|公元|佛历)(?!\s*\d)/;
function brokenOrLeft(out, lang) {
  const bad = [];
  for (const y of ["2533", "1990"]) if (out.includes(y)) bad.push("year " + y);
  for (const m of BIRTH[lang].month) if (out.includes(m)) bad.push("month " + m);
  if (ERA.test(out)) bad.push("era word without its year");
  if (/(?<![\d:])15(?![\d:])/.test(out)) bad.push("day number 15 left");
  if (lang === "zh" && /(?<!\d)年\s*\d|\d\s*年|\d{1,2}\s*月|月\s*\d{1,2}\s*[日号]/.test(out)) bad.push("年 / 月 / 日 shell");
  if (/ที่\s*(?:\(|$|·)|ที่\s*\d{1,2}\s*(?:\(|$|·)/.test(out)) bad.push("ที่ shell");
  if (/[/-]\s*(?:$|\s)|(?:^|\s)[/-]/.test(out.replace(/\s·\s/g, " "))) bad.push("separator shell");
  return bad;
}
for (const lang of LANGS) {
  test(`E5 [${lang}] a date holding birth data: full (include on) or no part of it (include off), never broken`, () => {
    assert.equal(typeof LP.scrubText, "function", "LQPrint.scrubText(text, personal, { include })");
    const B = BIRTH[lang];
    for (const line of B.lines) {
      const off = LP.scrubText(line, B.per, { include: false });
      const bad = brokenOrLeft(off, lang);
      assert.deepEqual(bad, [], `include off: "${line}" -> "${off}"`);
      assert.ok(off.trim().length > 0, "the rest of the line stays: " + line);
      assert.equal(LP.scrubText(line, B.per, { include: true }), line, "include on: the full date, unchanged");
    }
    // the weekday reading itself is not a date and stays
    assert.ok(/พุธ|Wednesday|周三|星期三/.test(LP.scrubText(B.lines[0], B.per, { include: false })), "the weekday stays");
  });
}
test("E5 dates that are not birth data stay (planner ranges, today's date)", () => {
  const per = BIRTH.th.per;
  for (const s of ["ช่วงเดือน มี.ค.–เม.ย. ควรระวังการเดินทาง", "วันที่ 3 ธันวาคม 2569 เป็นวันดี", "ฤกษ์วันที่ 12 มกราคม พ.ศ. 2570"]) {
    assert.equal(LP.scrubText(s, per, { include: false }), s, "kept: " + s);
  }
  assert.equal(LP.scrubText("Best days: 12 January 2027", BIRTH.en.per, { include: false }), "Best days: 12 January 2027");
  assert.equal(LP.scrubText("吉日：2027年1月12日", BIRTH.zh.per, { include: false }), "吉日：2027年1月12日");
});
test("E5 fromDom uses the whole-date rule for every printed text (include off)", () => {
  const src = fs.readFileSync(path.join(ROOT, "fortune-print.js"), "utf8");
  const body = src.slice(src.indexOf("function fromDom"), src.indexOf("function fromDom") + 4000);
  assert.ok(/scrubText\(/.test(body), "fromDom's clean() calls scrubText");
});

/* ---------------- E6 ---------------- */
const URLISH = /https?:|:\/\/|localhost|127\.0\.0\.1|github\.io|\.html\b|www\./i;
const model = (lang, extra) => Object.assign({
  page: "horoscope", lang, title: SP.pageName("horoscope", lang), date: DATE, link: "http://127.0.0.1:56020/horoscope.html",
  sections: [
    { level: 1, heading: { th: "ภาพรวม", en: "Overview", zh: "总览" }[lang], blocks: [] },
    { level: 2, heading: { th: "ภาพรวม", en: "Overview", zh: "总览" }[lang], blocks: [{ t: "p", text: "First paragraph." }, { t: "p", text: "Second paragraph." }] },
    { level: 2, heading: "B", blocks: [{ t: "p", text: "Text B." }] },
  ],
}, extra || {});
const textOf = html => html.replace(/<style[\s\S]*?<\/style>/g, "").replace(/<svg[\s\S]*?<\/svg>/g, "").replace(/<[^>]+>/g, " ");
for (const lang of LANGS) {
  test(`E6 [${lang}] no web address on paper; the footer has the brand and the date`, () => {
    for (const link of ["http://127.0.0.1:56020/horoscope.html", "https://anirut77.github.io/lensiq/horoscope.html", "horoscope.html", "http://localhost:8080/x.html"]) {
      for (const size of ["A4", "A5", "80mm", "auto"]) {
        const html = LP.render(model(lang, { link }), { size });
        assert.ok(!URLISH.test(textOf(html)), `${size} ${link}: address on paper: ` + (URLISH.exec(textOf(html)) || [])[0]);
        assert.ok(!URLISH.test(html.replace(/data:image\/[^"]+/g, "")), `${size}: address in the report markup`);
        const foot = (/<tfoot>([\s\S]*?)<\/tfoot>/.exec(html) || [])[1] || "";
        assert.ok(foot.includes("LENSIQ"), "brand in the footer");
        assert.ok(foot.includes(SP.dateText(DATE, lang)), "date in the footer");
        assert.ok(foot.includes(LINE[lang]), "disclaimer line in the footer");
      }
    }
  });
}
test("E6 the fallback print view (fortune-share.js buildPrint) prints no address", () => {
  const src = fs.readFileSync(path.join(ROOT, "fortune-share.js"), "utf8");
  const i = src.indexOf("function buildPrint"), body = src.slice(i, src.indexOf("\n  }\n", i));
  assert.ok(i > 0 && body.length > 200, "buildPrint found");
  assert.ok(!/linkOf\(\)|location\.(?:href|origin)/.test(body), "buildPrint prints the page address");
  assert.ok(/lq-pr-foot[\s\S]{0,200}LENSIQ/.test(body), "buildPrint's footer names the brand");
});

/* ---------------- E7a ---------------- */
for (const lang of LANGS) {
  test(`E7a [${lang}] the same heading twice in a row is printed once; every block is kept`, () => {
    assert.equal(typeof LP.mergeHeads, "function", "LQPrint.mergeHeads(sections)");
    const m = model(lang);
    const merged = LP.mergeHeads(m.sections);
    const H = m.sections[0].heading;
    assert.equal(merged.filter(s => s.heading === H).length, 1, "one section titled " + H);
    assert.equal(merged.reduce((a, s) => a + s.blocks.length, 0), 3, "all blocks kept");
    const html = LP.render(Object.assign({}, m, { sections: merged }), { size: "A4" });
    assert.equal((html.match(new RegExp(">" + H + "</h[2-4]>", "g")) || []).length, 1, "heading printed once");
    const heads = [...html.matchAll(/<h[2-4][^>]*data-lqp-h[^>]*>([^<]*)<\/h[2-4]>/g)].map(x => x[1]);
    for (let i = 1; i < heads.length; i++) assert.notEqual(heads[i], heads[i - 1], "two equal headings in a row");
    // the same title in two different places (not in a row) stays: each belongs to its own group
    const apart = LP.mergeHeads([{ level: 1, heading: "X", blocks: [{ t: "p", text: "a" }] }, { level: 2, heading: "Y", blocks: [{ t: "p", text: "b" }] },
      { level: 2, heading: "X", blocks: [{ t: "p", text: "c" }] }]);
    assert.equal(apart.length, 3, "headings apart are both kept");
  });
}

/* ---------------- E7b ---------------- */
const LONG = {
  th: i => `ช่วงที่ ${i} ของคำทำนาย อ่านว่าเป็นคนตั้งใจทำงาน มีความรับผิดชอบสูง และเข้ากับคนรอบตัวได้ดี ` + "ข้อความอธิบายเพิ่มเติมของส่วนนี้ ".repeat(14),
  en: i => `Part ${i} of the reading. You work steadily and take responsibility. ` + "More words that explain this part of the reading. ".repeat(12),
  zh: i => `解读第${i}部分。你做事踏实，责任心强。` + "这一部分的更多说明文字。".repeat(14),
};
const PLAN_H = { th: "แผนสิ่งที่ควรทำ", en: "Your plan: what to do", zh: "行动建议" };
const CAUTION_H = { th: "สิ่งที่ควรระวัง", en: "Things to be mindful of", zh: "需要留意的事项" };
function bigModel(lang) {
  const secs = [{ level: 2, heading: "", blocks: [{ t: "photofig", src: "data:image/png;base64,iVBORw0KGgo=", legend: [{ label: "L", cue: "c" }], neutral: "#f3f3f3" }] }];
  for (let i = 1; i <= 14; i++) secs.push({ level: i % 4 === 1 ? 1 : 2, heading: "H" + i, blocks: [{ t: "p", text: LONG[lang](i) }, { t: "p", text: LONG[lang](i + 100) }, { t: "list", items: [1, 2, 3, 4].map(k => ({ text: LONG[lang](k) })) }] });
  secs.splice(6, 0, { level: 2, heading: CAUTION_H[lang], blocks: [{ t: "p", text: LONG[lang](50), caution: true }] });
  secs.push({ level: 2, heading: PLAN_H[lang], blocks: [{ t: "list", ordered: true, items: [1, 2, 3, 4, 5, 6].map(k => ({ label: "S" + k, text: LONG[lang](k + 10) })) },
    { t: "advice", icons: ["colour", "direction"], sw: [{ hex: "#dc2626", name: "red" }], note: "belief" }] });
  return { page: "palm", lang, title: SP.pageName("palm", lang), date: DATE, link: "", sections: secs };
}
const allText = m => (m.sections || []).flatMap(s => [s.heading || ""].concat((s.blocks || []).flatMap(b => b.t === "p" ? [b.text] : b.t === "list" ? b.items.flatMap(it => [it.label || "", it.text || ""]) : []))).join(" ");
for (const lang of LANGS) {
  test(`E7b [${lang}] 80 mm short receipt: figure, summary, 3 key lines, plan, belief notice; the reading's own words`, () => {
    assert.equal(typeof LP.receipt, "function", "LQPrint.receipt(model)");
    const full = bigModel(lang), before = JSON.stringify(full);
    const r = LP.receipt(full);
    assert.equal(JSON.stringify(full), before, "the full model is not changed");
    const secs = r.sections;
    assert.ok(secs.length >= 4 && secs.length <= 6, "a handful of parts: " + secs.length);
    assert.equal(secs[0].blocks[0].t, "photofig", "the figure comes first");
    const fullText = allText(full);
    const own = s => { const t = String(s).replace(/…$/, "").trim(); return !t || fullText.includes(t); };
    // summary
    const sum = secs[1];
    assert.ok(sum.blocks.length === 1 && sum.blocks[0].t === "p" && sum.blocks[0].text.length >= 20, "a summary paragraph");
    assert.ok(own(sum.blocks[0].text), "summary is the reading's own text");
    // three key lines from three different groups, none of them the caution group
    const key = secs.find(s => s.heading === LP.RW[lang].key);
    assert.ok(key, "key lines heading in " + lang);
    const items = key.blocks[0].items;
    assert.equal(items.length, 3, "exactly three key lines");
    assert.equal(new Set(items.map(it => it.label)).size, 3, "from three different groups");
    for (const it of items) { assert.ok(own(it.text), "key line is the reading's own: " + it.text.slice(0, 40)); assert.ok(it.label !== CAUTION_H[lang], "not the caution group"); }
    // the plan
    const plan = secs.find(s => s.heading === PLAN_H[lang]);
    assert.ok(plan, "the plan is kept");
    const pl = plan.blocks.find(b => b.t === "list");
    assert.ok(pl && pl.items.length >= 1 && pl.items.length <= 3, "plan: at most three steps");
    for (const it of pl.items) assert.ok(own(it.text), "plan step is the reading's own");
    assert.ok(plan.blocks.some(b => b.t === "advice"), "the plan's colour / icon advice is kept");
    // the full report on A4 line, in this language
    const last = secs[secs.length - 1].blocks[0];
    assert.ok(last.t === "p" && last.text === LP.RW[lang].more && /A4/.test(last.text), "the full-report line");
    // short
    const rt = allText(r).length, ft = fullText.length;
    assert.ok(rt <= ft / 5, `receipt text ${rt} <= a fifth of the full ${ft}`);
    // rendered on 80 mm: receipt style, disclaimer footer, no address
    const html = LP.render(r, { size: "80mm" });
    assert.ok(/class="lqp lqp--r80/.test(html), "80 mm style");
    const rfoot = (/<tfoot>([\s\S]*?)<\/tfoot>/.exec(html) || [])[1] || "";
    assert.ok(rfoot.includes(PALM_LINE[lang]) && !rfoot.includes(LINE[lang]), "belief notice (disclaimer) on the receipt");
    assert.ok(!URLISH.test(textOf(html)), "no address on the receipt");
    for (const s of ["RW"]) for (const k of ["summary", "key", "plan", "more"]) assert.ok(String(LP[s][lang][k] || "").trim(), `${s}.${k} in ${lang}`);
  });
}
test("E7b a crisis model gives no receipt; a model with little text still prints what it has", () => {
  for (const lang of LANGS) {
    assert.equal(LP.render(LP.receipt(Object.assign(bigModel(lang), { crisis: true })), { size: "80mm" }), "", "crisis: nothing");
    const small = LP.receipt({ page: "tarot", lang, title: "T", date: DATE, sections: [{ level: 2, heading: "A", blocks: [{ t: "p", text: "Only this." }] }] });
    assert.ok(allText(small).includes("Only this."), "the only text is kept");
  }
  const src = fs.readFileSync(path.join(ROOT, "fortune-print.js"), "utf8");
  assert.ok(/size === "80mm" && !o\.full \? receipt\(model\) : model/.test(src), "build(): 80 mm prints the receipt unless { full: true }");
});
