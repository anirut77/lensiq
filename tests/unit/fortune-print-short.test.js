"use strict";
// tests/unit/fortune-print-short.test.js — A4 short print ("ฉบับย่อ", owner channel entry 39 item 3), Design A (Fable review of
// 5a4d3e44): the existing print control [data-lq-sp="print"] keeps printing the FULL report (relabelled as the full version);
// a NEW control [data-lq-sp="print-short"] on horoscope / palm / faceread prints 1-2 A4 pages (relabelled from "2-3" after the samples). Written before the build.
// Browser half: tests/e2e/fortune-print-short.e2e.mjs. Pure checks:
//   A1  LQPrint.shortA4(model): figure (when the reading has one), summary, main reading (at most 5 groups, each its own first
//       paragraph cut at a sentence end), the 3-step plan (at most 3 items), the belief notice (the disclaimer line, once: the
//       footer; entry 47 item 4) and the "full version" line; every sentence is the reading's own; far shorter than the full reading; a crisis model gives nothing
//   A2  fortune-share.js: the page map marks short print on horoscope, palm and faceread only; labels "print-short" and
//       "printFull" exist in TH / EN / ZH (Thai script in TH; EN plain ASCII starting with a letter; ZH Han), the same rule the
//       locked S1 check applies to the print button; a click on [data-lq-sp="print-short"] prints with { short: true }
//   A3  crisis / calm: the generic [data-lq-sp] rule hides the short control too, sync() marks it off, and the short print refuses
//   A4  horoscope / palm / faceread: the page's own print button reads as the full version (i18n key fortune.common.printFull,
//       TH / EN / ZH), and still is [data-lq-sp="print"] (the locked R2 / P1 / S5 / entry27 checks press it)
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const LP = require("../../fortune-print.js");

const R = path.join(__dirname, "..", "..");
const SPJ = fs.readFileSync(path.join(R, "fortune-share.js"), "utf8");
const SCRIPT = { th: /[฀-๿]/, en: /^[A-Za-z][\x20-\x7E]*$/, zh: /[一-鿿]/ };
const LINE = {
  th: "เป็นหลักโหราศาสตร์ ซึ่งเป็นความเชื่อส่วนบุคคล โปรดใช้วิจารณญาณ",
  en: "Based on astrological principles, which are a matter of personal belief. Please use your own judgement.",
  zh: "基于命理学原则，属个人信仰，请自行判断。",
};
// each group its own words (the short version leaves out a sentence already printed in the summary, Fable G3)
const para = (n, lang, h) => Array.from({ length: n }, (_, i) => lang === "zh" ? `这是${h || ""}第${i + 1}句很长的解读内容，说明性格和方向。` : `Sentence ${i + 1} of a long reading about ${h || "character"} and direction.`).join(" ");
function model(lang) {
  const g = (h, extra) => Object.assign({ level: 2, heading: h, blocks: [{ t: "p", text: para(12, lang, h) }, { t: "p", text: para(8, lang, h) }] }, extra || {});
  return {
    lang, title: "LENSIQ test", sections: [
      { level: 2, heading: "", blocks: [{ t: "photofig", src: "data:image/png;base64,AAAA", w: 88, alt: "figure", legend: [] }] },
      g(lang === "zh" ? "简要总结" : "Summary"),
      g("Work"), g("Money"), g("Love"), g("Health"), g("Family"), g("Travel"), g("Friends"),
      { level: 2, heading: lang === "zh" ? "留意" : "Be mindful", blocks: [{ t: "p", text: para(3, lang), caution: true }] },
      { level: 2, heading: lang === "zh" ? "建议" : "What to do", blocks: [{ t: "list", ordered: true, items: [1, 2, 3, 4, 5].map(i => ({ label: "Step " + i, text: para(3, lang) })) },
        { t: "advice", items: [{ kind: "colour", label: "Green", hex: "#2e7d32" }] }] },
    ],
  };
}
const textOf = m => JSON.stringify(m.sections || []);

test("A1 shortA4: summary, main reading, 3-step plan, belief notice, full-version line; short; crisis gives nothing", () => {
  assert.equal(typeof LP.shortA4, "function", "LQPrint.shortA4");
  for (const lang of ["th", "en", "zh"]) {
    const full = model(lang), s = LP.shortA4(full);
    assert.ok(s && s.short && Array.isArray(s.sections), lang + " model");
    const secs = s.sections, heads = secs.map(x => x.heading);
    assert.ok(secs.some(x => x.blocks.some(b => b.t === "photofig")), lang + " figure kept");
    assert.ok(heads.includes(lang === "zh" ? "简要总结" : "Summary"), lang + " summary: " + JSON.stringify(heads));
    const main = ["Work", "Money", "Love", "Health", "Family", "Travel", "Friends"].filter(h => heads.includes(h));
    assert.ok(main.length >= 3 && main.length <= 5, lang + " main reading groups " + main.length);
    const plan = secs.find(x => x.heading === (lang === "zh" ? "建议" : "What to do"));
    assert.ok(plan, lang + " plan");
    const list = plan.blocks.find(b => b.t === "list");
    assert.ok(list && list.items.length === 3, lang + " 3 plan steps");
    assert.ok(plan.blocks.some(b => b.t === "advice"), lang + " plan advice (colour) kept");
    const t = textOf(s);
    // the belief notice: the footer of every page, once (inbox entry 47 item 4; it was also a closing paragraph)
    const html = LP.render(s, { size: "A4" });
    assert.equal(html.split(LINE[lang]).length - 1, 1, lang + " belief notice once, in the footer");
    assert.ok(/<p class="lqp-line">/.test(html), lang + " footer line");
    assert.ok(secs.some(x => x.blocks.some(b => b.t === "p" && b.text === LP.RW[lang].moreA4)), lang + " full-version line");
    assert.ok(t.length < textOf(full).length * 0.6, lang + " not shorter: " + t.length + " vs " + textOf(full).length);
    // every paragraph is the start of the reading's own text
    for (const x of secs) for (const b of x.blocks) if (b.t === "p" && x.heading && main.concat(["Summary", "简要总结"]).includes(x.heading)) {
      const src = full.sections.find(y => y.heading === x.heading).blocks[0].text;
      assert.ok(!/…$/.test(b.text) && src.startsWith(b.text) && /[.!?。！？]$/.test(b.text), lang + " own words, to a sentence end: " + b.text.slice(-40));
    }
  }
  assert.deepEqual(LP.shortA4({ crisis: true, sections: [] }), { crisis: true });
  assert.equal(LP.render(LP.shortA4({ crisis: true })), "");
});

test("A2 short print on horoscope / palm / faceread only; labels in TH / EN / ZH; the click prints short", () => {
  const SP = require("../../fortune-share.js");
  for (const p of ["horoscope", "palm", "faceread"]) assert.equal(SP.PAGES[p].shortPrint, true, p);
  for (const p of Object.keys(SP.PAGES)) if (!["horoscope", "palm", "faceread"].includes(p)) assert.ok(!SP.PAGES[p].shortPrint, p + " has no short print");
  for (const lang of ["th", "en", "zh"]) {
    for (const k of ["print-short", "printFull"]) {
      const t = SP.L[lang][k];
      assert.ok(t && SCRIPT[lang].test(t), `${lang} ${k}: ${t}`);
    }
  }
  assert.match(SPJ, /k === "print-short"\) api\.print\(\{ button: b, short: true \}\)/, "click on print-short prints short");
  assert.match(SPJ, /short: o\.short/, "LQShare.print passes short to LQPrint.build");
});

test("A3 crisis / calm hide and refuse the short control", () => {
  assert.match(SPJ, /html\[data-lq-crisis\] \[data-lq-sp\],html\[data-lq-calm\] \[data-lq-sp\]/, "generic hide rule covers [data-lq-sp=print-short]");
  const sync = SPJ.slice(SPJ.indexOf("function sync()"), SPJ.indexOf("function sync()") + 800);
  assert.match(sync, /querySelectorAll\("\[data-lq-sp\], /, "sync marks every [data-lq-sp] off");
  assert.match(sync, /\[data-lq-sp-own\]/, "sync removes our own controls (the short button is ours) when not allowed");
  const PJ = fs.readFileSync(path.join(R, "fortune-print.js"), "utf8");
  assert.match(PJ, /o\.short && m === model \? shortA4\(model\)/, "build prints shortA4 when asked (A4; 80 mm keeps its receipt)");
});

test("A4 the page's own print button reads as the full version and is still the print control", () => {
  const dict = {};
  for (const lang of ["th", "en", "zh"]) {
    const f = fs.readdirSync(path.join(R, "i18n")).filter(n => n.startsWith(lang + "-fortune")).map(n => fs.readFileSync(path.join(R, "i18n", n), "utf8")).join("\n");
    const m = /"fortune\.common\.printFull":\s*"([^"]+)"/.exec(f);
    dict[lang] = m && m[1];
    if (lang !== "th") assert.ok(dict[lang] && SCRIPT[lang].test(dict[lang]), lang + " fortune.common.printFull: " + dict[lang]);
  }
  for (const [p, id] of [["horoscope", "hsPrint"], ["palm", "plPrint"], ["faceread", "frPrint"]]) {
    const h = fs.readFileSync(path.join(R, p + ".html"), "utf8");
    const b = new RegExp('<button[^>]*id="' + id + '"[^>]*>([^<]*)<').exec(h);
    assert.ok(b && /data-i18n="fortune\.common\.printFull"/.test(b[0]) && SCRIPT.th.test(b[1]) && /ฉบับเต็ม/.test(b[1]), p + " " + (b && b[0]));
  }
});
