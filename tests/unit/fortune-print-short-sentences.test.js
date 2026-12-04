"use strict";
// tests/unit/fortune-print-short-sentences.test.js — A4 short print, owner inbox entry 47 (short A4 samples). Written before the fix.
// The samples of 500eb6b9 printed dangling lead-ins ("ความรัก: ในความสัมพันธ์ใกล้ชิด มีจุดที่ควรรู้ดังนี้", "ตัวตน: … สำหรับวันเกิดพุธ"),
// a Thai paragraph cut mid-sentence ("การงาน: … มือธาตุน้ำตีความได้ว่าในทีม", the owner's Q2 truncation defect) and the belief notice
// twice on the last page (the "หมายเหตุ" section and the footer). Pure checks on LQPrint.shortA4 / render:
//   B1  no printed paragraph ends in a lead-in: TH "ดังนี้" / "ต่อไปนี้" / ":" / a last phrase "สำหรับ…" / a bare connective;
//       EN "as follows" / "the following" / ":" / "and" / "but" / "with"; ZH "如下" / "以下" / "："; the section takes its next unit
//   B2  no paragraph is cut mid-sentence: each printed paragraph is a whole unit of the reading (a paragraph or a list item), that
//       unit without its lead-in clause, or its start up to a sentence mark (. ! ? 。！？); never "…"; a Thai unit over the limit
//       without a sentence mark is not cut (a space also parts Thai phrases): the next unit that fits is taken, and with none the
//       section is left out
//   B3  the belief notice is printed once (the footer on every page), not again in the closing "หมายเหตุ" section; the closing
//       section keeps the "full version" line
//   B4  a lead-in clause in front of a statement is left out: "ด้านการเงิน ตำราโหราศาสตร์อ่านไว้ดังนี้ วันเกิดพุธบ่งบอกว่า…" prints
//       "วันเกิดพุธบ่งบอกว่า…"
// The browser half (TH / EN / ZH, every page with the short paper): tests/e2e/fortune-print-short-sentences.e2e.mjs.
const test = require("node:test");
const assert = require("node:assert/strict");
const LP = require("../../fortune-print.js");
require("../../fortune-share.js"); // render() takes the footer line from it

const LEADIN = {
  th: [/(?:ดังนี้|ต่อไปนี้|ได้แก่|เช่น|[:：])$/, /(?:^|\s)(?:สำหรับ|เกี่ยวกับ|ในเรื่อง)\S*$/, /(?:และ|แต่|หรือ|กับ|ว่า|คือ|โดย|เพราะ|ซึ่ง)$/],
  en: [/(?:as follows|the following|below|including|includes?|such as|for example)[.:,]?$/i, /[:：]$/, /\b(?:and|but|with|or)[.,]?$/i],
  zh: [/(?:如下|以下|包括|例如|比如)[。：:，,]?$/, /[：:]$/],
};
const leadIn = (t, lang) => LEADIN[lang].some(r => r.test(String(t).trim()));
const ENDS = { th: /[.!?]$/, en: /[.!?]$/, zh: /[。！？]$/ };
const TH_LONG = Array.from({ length: 8 }, () => "ด้านการงาน มีจุดที่ใช้ได้จริงอยู่หลายข้อ มือธาตุน้ำตีความได้ว่าในทีม คุณเป็นคนที่ช่วยประสานให้ทุกคนเข้าใจกัน").join(" ");
const EN_LONG = Array.from({ length: 12 }, (_, i) => `Sentence ${i + 1} of a long reading about your work and the way you lead a team.`).join(" ");
const ZH_LONG = Array.from({ length: 12 }, (_, i) => `这是第${i + 1}句关于工作和团队合作方式的较长解读内容。`).join("");
const DATA = {
  th: {
    sum: "สรุปสั้น", summary: "เด่นที่สุด จากวันเกิดพุธ คุณช่างคิด ช่างพูด และเรียนรู้สิ่งใหม่ได้เร็ว",
    self: ["ตัวตน", "เรื่องตัวตนและความคิด ดูจากวันเกิดพุธกับธาตุน้ำหยางเป็นหลัก สำหรับวันเกิดพุธ", "คุณช่างคิด ช่างพูด และเรียนรู้ได้ไว"],
    love: ["ความรัก", "ในความสัมพันธ์ใกล้ชิด มีจุดที่ควรรู้ดังนี้", "คุณให้ความสำคัญกับการพูดคุยกันตรง ๆ"],
    money: ["การเงิน", "ด้านการเงิน ตำราโหราศาสตร์อ่านไว้ดังนี้ วันเกิดพุธบ่งบอกว่าคุณมีรายได้จากหลายช่องทาง", "วันเกิดพุธบ่งบอกว่าคุณมีรายได้จากหลายช่องทาง"],
    work: ["การงาน", TH_LONG, "คุณทำงานเป็นทีมได้ดีและรับฟังคนอื่น"],
    health: ["สุขภาพ", TH_LONG],
    plan: "แผนปรับดวง 3 ข้อ",
  },
  en: {
    sum: "Summary", summary: "Most of all, you think fast, talk well and learn new things quickly.",
    self: ["Who you are", "Who you are is read from your birth day and element, and", "You are curious and quick to speak your mind."],
    love: ["Love", "In close relationships, here is what to know:", "You value talking things through openly."],
    money: ["Money", "For money, the texts read as follows: People born on Wednesday earn from several sources.", "People born on Wednesday earn from several sources."],
    work: ["Work", EN_LONG, null],
    health: ["Health", "Your health reading goes as follows"],
    plan: "What to do",
  },
  zh: {
    sum: "简要总结", summary: "最突出的是，你思维敏捷，善于表达，学习新事物很快。",
    self: ["性格", "性格和思维方面，主要看出生日和五行，对于", "你好奇心强，心直口快。"],
    love: ["感情", "在亲密关系中，有几点值得了解如下：", "你重视坦诚的沟通。"],
    money: ["财运", "财运方面，命理书中写道如下：周三出生的人收入来源多样。", "周三出生的人收入来源多样。"],
    work: ["事业", ZH_LONG, null],
    health: ["健康", "健康方面的解读如下"],
    plan: "建议",
  },
};
function model(lang) {
  const d = DATA[lang], p = text => ({ t: "p", text });
  return {
    lang, title: "LENSIQ test", sections: [
      { level: 2, heading: d.sum, blocks: [p(d.summary)] },
      { level: 2, heading: d.self[0], blocks: [p(d.self[1]), { t: "list", ordered: false, items: [{ label: "", text: d.self[2] }] }] },
      { level: 2, heading: d.love[0], blocks: [p(d.love[1]), p(d.love[2])] },
      { level: 2, heading: d.money[0], blocks: [p(d.money[1])] },
      { level: 2, heading: d.work[0], blocks: [p(d.work[1])].concat(d.work[2] ? [p(d.work[2])] : []) },
      { level: 2, heading: d.health[0], blocks: [p(d.health[1])] },
      { level: 2, heading: d.plan, blocks: [{ t: "list", ordered: true, items: [1, 2, 3].map(i => ({ label: "", text: d.summary.slice(0, 20) + " " + i })) }] },
    ],
  };
}
const units = m => m.sections.flatMap(s => s.blocks.flatMap(b => b.t === "p" ? [b.text] : b.t === "list" ? b.items.map(it => it.text) : []));
const isNote = (s, lang) => s.heading === LP.RW[lang].note;
const printed = (s, lang) => s.sections.filter(x => !isNote(x, lang)).flatMap(x => x.blocks.flatMap(b => b.t === "p" ? [[x.heading, b.text]] : b.t === "list" ? b.items.map(it => [x.heading, it.text]) : []));

test("B1 no printed paragraph ends in a lead-in (ดังนี้ / as follows / 如下 / ':' / a bare connective / 'สำหรับ…')", () => {
  for (const lang of ["th", "en", "zh"]) {
    const d = DATA[lang], s = LP.shortA4(model(lang));
    for (const [h, t] of printed(s, lang)) assert.ok(!leadIn(t, lang), `${lang} ${h}: lead-in printed: "${t}"`);
    const of = h => printed(s, lang).filter(x => x[0] === h).map(x => x[1]);
    assert.deepEqual(of(d.love[0]), [d.love[2]], lang + " love takes the statement after the lead-in");
    assert.deepEqual(of(d.self[0]), [d.self[2]], lang + " self takes the list item after the lead-in");
  }
});

test("B2 no paragraph is cut mid-sentence; a Thai unit over the limit is not cut; never '…'", () => {
  for (const lang of ["th", "en", "zh"]) {
    const d = DATA[lang], m = model(lang), s = LP.shortA4(m), src = units(m);
    for (const [h, t] of printed(s, lang)) {
      assert.ok(!/…$/.test(t), `${lang} ${h}: "…" cut: ${t.slice(-40)}`);
      const whole = src.includes(t) || src.some(u => u.endsWith(" " + t) || u.endsWith("：" + t) || u.endsWith(":" + t));
      const atEnd = ENDS[lang].test(t) && src.some(u => u.startsWith(t));
      assert.ok(whole || atEnd, `${lang} ${h}: not a whole unit or a sentence end: "${t.slice(-60)}"`);
    }
    const of = h => printed(s, lang).filter(x => x[0] === h).map(x => x[1]);
    if (lang === "th") {
      assert.deepEqual(of(d.work[0]), [d.work[2]], "th work: the long unit is not cut, the next whole unit is taken");
      assert.ok(!s.sections.some(x => x.heading === d.health[0]), "th health: only a unit over the limit, the section is left out");
    } else {
      assert.equal(of(d.work[0]).length, 1, lang + " work printed");
      assert.ok(ENDS[lang].test(of(d.work[0])[0]), lang + " work ends at a sentence end");
      assert.ok(!s.sections.some(x => x.heading === d.health[0]), lang + " health: only a lead-in, the section is left out");
    }
  }
});

test("B3 the belief notice prints once (the footer), the closing section keeps the full-version line", () => {
  for (const lang of ["th", "en", "zh"]) {
    const s = LP.shortA4(model(lang)); // the line comes from fortune-share.js through render's footer
    const note = s.sections.find(x => isNote(x, lang));
    assert.ok(note && note.blocks.some(b => b.t === "p" && b.text === LP.RW[lang].moreA4), lang + " full-version line kept");
    const html = LP.render(s, { size: "A4" }), foot = (/<p class="lqp-line">([^<]+)<\/p>/.exec(html) || [])[1];
    assert.ok(foot && foot.length > 10, lang + " footer line");
    assert.equal(html.split(foot).length - 1, 1, lang + " belief notice printed " + (html.split(foot).length - 1) + " times");
  }
});

test("B4 a lead-in clause in front of a statement is left out", () => {
  for (const lang of ["th", "en", "zh"]) {
    const d = DATA[lang], s = LP.shortA4(model(lang));
    assert.deepEqual(printed(s, lang).filter(x => x[0] === d.money[0]).map(x => x[1]), [d.money[2]], lang + " money");
  }
});

test("B5 the parts of one screen paragraph (the read-more fold, data-lq-para) are joined again before choosing", () => {
  const part = (text, k) => Object.defineProperty({ t: "p", text }, "part", { value: k, enumerable: false });
  const cases = {
    th: [["ลักษณะมือ", ["คนมือธาตุน้ำมีจินตนาการสูง ชอบเพลง", "หนัง หรืองานศิลปะที่แตะใจ"]], "คนมือธาตุน้ำมีจินตนาการสูง ชอบเพลง หนัง หรืองานศิลปะที่แตะใจ"],
    en: [["Hand type", ["Water hands imagine a lot and love music,", "films and art that touches the heart."]], "Water hands imagine a lot and love music, films and art that touches the heart."],
    zh: [["手型", ["水型手想象力丰富，喜欢音乐、", "电影和打动人心的艺术。"]], "水型手想象力丰富，喜欢音乐、电影和打动人心的艺术。"],
  };
  for (const lang of ["th", "en", "zh"]) {
    const [[h, parts], whole] = cases[lang], m = model(lang);
    m.sections.splice(2, 0, { level: 2, heading: h, blocks: parts.map(t => part(t, "0")) });
    const got = printed(LP.shortA4(m), lang).filter(x => x[0] === h).map(x => x[1]);
    assert.deepEqual(got, [whole], lang + " parts joined");
    // parts of different paragraphs are not joined (each is a whole paragraph of its own)
    const m2 = model(lang);
    m2.sections.splice(2, 0, { level: 2, heading: h, blocks: [part(parts[0], "0"), part(parts[1], "1")] });
    const g2 = printed(LP.shortA4(m2), lang).filter(x => x[0] === h).map(x => x[1]);
    assert.deepEqual(g2, [parts[0]], lang + " different paragraphs stay apart");
    // a part's advice box between two parts does not end the paragraph
    const m3 = model(lang);
    m3.sections.splice(2, 0, { level: 2, heading: h, blocks: [part(parts[0], "0"), { t: "advice", sw: [{ hex: "#1e40af", name: "blue" }] }, part(parts[1], "0")] });
    assert.deepEqual(printed(LP.shortA4(m3), lang).filter(x => x[0] === h).map(x => x[1]), [whole], lang + " parts joined across an advice box");
  }
});

// Fable review of 83beb7c9, G2 (blocking): a dot that ends an abbreviation or a number is not a sentence end. A unit that has
// no real sentence end within the limit is skipped, never cut at such a dot.
test("B6 no cut at an abbreviation or number dot (พ.ศ. / 10.30 น. / ก.ค. / No. / Dr. / vs.)", () => {
  const long = (lang, head) => head + " " + Array.from({ length: 30 }, () => lang === "en" ? "and the reading goes on about the way you work" : "และคำอ่านยังต่อไปเรื่องวิธีทำงานของคุณ").join(" ");
  const cases = {
    th: ["คุณเริ่มงานนี้ตั้งแต่ปี พ.ศ. 2500 แล้ว", "นัดสำคัญเวลา 10.30 น. ของทุกวัน", "ช่วง 15 ก.ค. ถึง 15 ส.ค. เป็นช่วงดี"],
    en: ["Look at palace No. 5 on the chart", "Dr. Smith vs. Jones is a match of minds", "Around 10.30 a.m. your energy is high"],
  };
  for (const lang of ["th", "en"]) for (const head of cases[lang]) {
    const m = { lang, title: "t", sections: [
      { level: 2, heading: lang === "th" ? "สรุปสั้น" : "Summary", blocks: [{ t: "p", text: lang === "th" ? "คุณช่างคิด" : "You think fast." }] },
      { level: 2, heading: "X", blocks: [{ t: "p", text: long(lang, head) }] },
      { level: 2, heading: "Y", blocks: [{ t: "p", text: lang === "th" ? "คุณทำงานเป็นทีมได้ดี" : "You work well in a team." }] },
    ] };
    const got = printed(LP.shortA4(m), lang);
    for (const [h, t] of got) assert.ok(!/(?:พ\.ศ|น|ก\.ค|ส\.ค|No|Dr|vs|a\.m|\d)\.$/.test(t), `${lang} ${h}: cut at an abbreviation dot: "${t.slice(-40)}"`);
    assert.ok(!got.some(x => x[0] === "X"), `${lang}: the unit with no real sentence end is skipped: ${JSON.stringify(got.filter(x => x[0] === "X"))}`);
  }
});

// Fable G4: more lead-in words ("ได้แก่", "เช่น", "including", "包括") end a unit that only points at what follows
test("B7 lead-in words ได้แก่ / เช่น / including / 包括 at the end skip the unit", () => {
  const LEAD = { th: ["จุดเด่นของคุณ ได้แก่", "สิ่งที่ควรทำ เช่น"], en: ["Your strengths include, including"], zh: ["你的优点包括"] };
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
