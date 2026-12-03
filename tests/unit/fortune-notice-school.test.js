"use strict";
// tests/unit/fortune-notice-school.test.js — owner inbox entry 47 item 3, approved in entry 54: the belief notice on the palm and
// face-reading pages names the page's own school ("ตำราลายมือ" / "ตำราโหงวเฮ้ง"), with EN / ZH to match; every other fortune page
// keeps the astrology line. Written before the change.
//   N1  palm.html / faceread.html: both notice lines (top notice, result mini line) read the page's school line in Thai; the other
//       fortune pages keep the astrology line
//   N2  the page's EN / ZH dictionaries give fortune.disc.line (and the mini / card keys) as the school line, so the notice follows
//       the language; the shared dictionaries keep the astrology line
//   N3  the readings' own disclaimers (palm-kb.js / faceread-kb.js and their EN / ZH data) start with the school line
//   N4  fortune-share.js lineOf(page, lang): the school line on palm / faceread, LINE elsewhere; the share card's disclaimer and
//       the paper report's footer (fortune-print.js render) use it
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const R = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(R, f), "utf8");

const ASTRO = { th: "เป็นหลักโหราศาสตร์ ซึ่งเป็นความเชื่อส่วนบุคคล โปรดใช้วิจารณญาณ",
  en: "Based on astrological principles, which are a matter of personal belief. Please use your own judgement.",
  zh: "基于命理学原则，属个人信仰，请自行判断。" };
const SCHOOL = {
  palm: { th: "เป็นหลักตำราลายมือ ซึ่งเป็นความเชื่อส่วนบุคคล โปรดใช้วิจารณญาณ",
    en: "Based on palm-reading principles, which are a matter of personal belief. Please use your own judgement.",
    zh: "基于手相学原则，属个人信仰，请自行判断。" },
  faceread: { th: "เป็นหลักตำราโหงวเฮ้ง ซึ่งเป็นความเชื่อส่วนบุคคล โปรดใช้วิจารณญาณ",
    en: "Based on face-reading principles, which are a matter of personal belief. Please use your own judgement.",
    zh: "基于面相学原则，属个人信仰，请自行判断。" },
};
const notices = html => [...html.matchAll(/data-i18n="fortune\.disc\.line">([^<]*)</g)].map(m => m[1]);
function dictOf(file) {
  const ctx = { window: {}, LQI18N: null }; ctx.window = ctx; ctx.self = ctx; const got = {};
  ctx.LQI18N = { add: (a, b) => { if (typeof a === "string") Object.assign(got[a] = got[a] || {}, b); else for (const k in a) Object.assign(got[k] = got[k] || {}, a[k]); } };
  vm.runInNewContext(read(file), ctx);
  return { dict: got, ctx };
}

test("N1 the palm / face pages' notice lines name their school; other pages keep the astrology line", () => {
  for (const p of ["palm", "faceread"]) {
    const n = notices(read(p + ".html"));
    assert.equal(n.length, 2, p + ".html notice lines: " + n.length);
    for (const x of n) assert.equal(x, SCHOOL[p].th, p + ".html");
  }
  for (const p of ["horoscope", "zodiac", "tarot"]) for (const x of notices(read(p + ".html"))) assert.equal(x, ASTRO.th, p + ".html");
});

test("N2 the page dictionaries give the school line in EN / ZH; shared ones keep the astrology line", () => {
  for (const p of ["palm", "faceread"]) for (const l of ["en", "zh"]) {
    const { dict } = dictOf(`i18n/${l}-fortune-${p}.js`), d = dict[l] || {};
    assert.equal(d["fortune.disc.line"], SCHOOL[p][l], `${l}-fortune-${p} fortune.disc.line`);
    assert.equal(d[p + ".discMini"], SCHOOL[p][l], `${l}-fortune-${p} ${p}.discMini`);
  }
  for (const l of ["en", "zh"]) assert.equal((dictOf(`i18n/${l}-fortune.js`).dict[l] || {})["fortune.disc.line"], ASTRO[l], `${l}-fortune.js`);
});

test("N3 the readings' own disclaimers start with the school line", () => {
  const kb = (f, name) => { const ctx = {}; ctx.window = ctx; ctx.self = ctx; vm.runInNewContext(read(f), ctx); return ctx[name]; };
  const palm = kb("palm-kb.js", "PALM_KB"), face = kb("faceread-kb.js", "FR_KB");
  assert.ok(palm && face, "kb globals");
  for (const [p, K] of [["palm", palm], ["faceread", face]]) {
    assert.equal(K.disclaimerShort, SCHOOL[p].th, p + " disclaimerShort");
    assert.ok(K.disclaimer.startsWith(SCHOOL[p].th), p + " disclaimer");
  }
  const pe = dictOf("i18n/en-fortune-palm.js").dict.en, pz = dictOf("i18n/zh-fortune-palm.js").dict.zh;
  assert.equal(pe["palm.kb.disclaimerShort"], SCHOOL.palm.en); assert.equal(pz["palm.kb.disclaimerShort"], SCHOOL.palm.zh);
  const fe = dictOf("i18n/en-fortune-faceread.js").ctx.FR_KB_EN, fz = dictOf("i18n/zh-fortune-faceread.js").ctx.FR_KB_ZH;
  assert.equal(fe.disclaimerShort, SCHOOL.faceread.en); assert.ok(fe.disclaimer.startsWith(SCHOOL.faceread.en));
  assert.equal(fz.disclaimerShort, SCHOOL.faceread.zh); assert.ok(fz.disclaimer.startsWith(SCHOOL.faceread.zh));
});

test("N4 lineOf: the school line on palm / face, LINE elsewhere; the share card and the paper footer use it", () => {
  const SP = require("../../fortune-share.js"), LP = require("../../fortune-print.js");
  assert.equal(typeof SP.lineOf, "function");
  for (const l of ["th", "en", "zh"]) {
    assert.deepEqual(SP.LINE[l], ASTRO[l], "LINE " + l);
    for (const p of ["palm", "faceread"]) {
      assert.equal(SP.lineOf(p, l), SCHOOL[p][l], p + " " + l);
      assert.equal(SP.cardModel({ page: p, lang: l, gist: "x" }).disclaimer, SCHOOL[p][l], "card " + p + " " + l);
      const html = LP.render({ lang: l, page: p, title: "t", sections: [{ level: 2, heading: "h", blocks: [{ t: "p", text: "x" }] }] });
      assert.ok(html.includes(SCHOOL[p][l]) && !html.includes(ASTRO[l]), "paper footer " + p + " " + l);
    }
    for (const p of ["horoscope", "tarot", undefined]) assert.equal(SP.lineOf(p, l), ASTRO[l], String(p) + " " + l);
    const html = LP.render({ lang: l, page: "horoscope", title: "t", sections: [{ level: 2, heading: "h", blocks: [{ t: "p", text: "x" }] }] });
    assert.ok(html.includes(ASTRO[l]), "horoscope footer " + l);
  }
});
