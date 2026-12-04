"use strict";
// tests/unit/fortune-print-gaps16.test.js — fortune-print relock16 (2026-12-05), coordinator after the Fable review of 09cbd0e5.
// Written before the fix; must fail on 09cbd0e5. Pure half (tests/e2e/fortune-print-gaps16.e2e.mjs drives the pages):
//   S1  stale birth data: fortune-share.js keeps the personal data a reading was made from (snapAdd, at result time) and personal()
//       gives the snapshot with the live fields (personalUnion): with the fields emptied, the snapshot birth is the birth; with
//       another date typed, the earlier one is a date pair too. With OFF no paper line holding the earlier birth (date, year BE / CE,
//       time, day pillar, age) prints, TH / EN / ZH, and the card leaves its pillar and year out
//   S2  snapAdd keeps a value typed on ("Bob" -> "Bobby") once, and keeps the earlier value when the field is emptied or changed
//   S3  the lifecal pages write the birth date in the result title inside a data-lq-derived span; print reads a heading without it
//   N1  a name typed with two inner spaces or a tab (also fullwidth) is taken off the card however the reading writes it (one
//       space, none, other case); the OFF paper prints the neutral line for it
// Synthetic values only (no person).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..", "..");
const SRC = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const SP = require(path.join(ROOT, "fortune-share.js"));
const FP = require(path.join(ROOT, "fortune-print.js"));

const BIRTH = { th: "15 พฤษภาคม 2533 07:30", en: "15 May 1990 07:30", zh: "15 5月 1990 07:30" };
const OTHER = { th: "1 พฤษภาคม 2540", en: "1 May 1997", zh: "1 5月 1997" };
const EMPTY = { birth: "", names: [], ages: [], typed: [], partner: [], free: [] };
// lines the pages print from a 15 May 1990 07:30 birth (bazi / lifegraph / report / horoscope / zodiac, adv16 logs)
const LINES = {
  th: ["ผังแปดอักษร · เกิด 15/5/2533", "กิ่งวันของเสา 庚辰 คือวังคู่ครอง ธาตุหลักของกิ่ง", "ภาพรวม 庚辰 และเจ้าชะตาทอง",
    "เดือน 5 → 5 · วัน 15 → 6 · ปี ค.ศ. 1990 → 1 · รวม 12 → 3", "เกิดปีมะเมีย ธาตุทอง (ตรุษจีนปี พ.ศ. 2533 ตรงกับ 27 มกราคม)",
    "八字 อายุ 36 · เข้าวัยจร 庚辰", "เวลาเกิด 07:30 น."],
  en: ["BaZi chart · Born 15/5/1990", "CE year 1990 → 1 · total 12 → 3", "Metal element (Chinese New Year in 1990 fell on 1/27)",
    "Your day pillar 庚辰 sits on the spouse palace.", "The work curve of your life graph (from age 36) rises.", "Born at 07:30 on 15 May."],
  zh: ["八字命盘 · 生于 1990年5月15日", "这次的重点在工作（36岁起）和财运（36岁起）。", "日柱庚辰的日支为配偶宫，主气属印。",
    "五行属金（公元1990年的春节是1月27日）", "公元年 1990 → 1 · 合计 12 → 3"],
};
const off = (t, per, lang) => FP.paperText(t, per, { lang });

for (const lang of ["th", "en", "zh"]) {
  test(`S1 [${lang}] the birth a reading was made from: no OFF line with it prints after the fields are emptied, changed, or emptied then changed`, () => {
    assert.equal(typeof SP.snapAdd, "function", "fortune-share.js exports snapAdd(snapshot, personal)");
    assert.equal(typeof SP.personalUnion, "function", "fortune-share.js exports personalUnion(live, snapshot)");
    const snap = SP.snapAdd(null, Object.assign({}, EMPTY, { birth: BIRTH[lang] }));
    const cases = {
      emptied: SP.personalUnion(EMPTY, snap),
      changed: SP.personalUnion(Object.assign({}, EMPTY, { birth: OTHER[lang] }), snap),
      "emptied then changed": SP.personalUnion(Object.assign({}, EMPTY, { birth: OTHER[lang] + " 21:10" }), SP.snapAdd(snap, EMPTY)),
    };
    const bad = [];
    for (const [k, per] of Object.entries(cases)) {
      for (const t of LINES[lang]) { const p = off(t, per, lang); if (p.includes("1990") || p.includes("2533") || p.includes("庚辰") || p.includes("07:30") || /36/.test(p)) bad.push(`${k}: ${t} -> ${p}`); }
      // the card: the pillar and the year are not on it
      const m = SP.cardModel({ page: "bazi", lang, gist: LINES[lang].slice(1, 3).join(lang === "th" ? "  " : " "), personal: per, include: { birth: false } });
      if (/庚辰|1990|2533/.test(m.lines.join(" "))) bad.push(`${k} card: ${m.lines.join(" | ")}`);
    }
    // emptied: the snapshot birth is the birth (the switch "include" has something to include)
    assert.equal(cases.emptied.birth, BIRTH[lang]);
    // changed: the live birth is the birth, the earlier one is kept as a date pair with its time
    assert.equal(cases.changed.birth, OTHER[lang]);
    assert.ok(cases.changed.partner.includes(BIRTH[lang]), "the earlier birth kept: " + JSON.stringify(cases.changed));
    assert.ok(!bad.length, bad.join("\n"));
  });
}

test("S2 snapAdd: a value typed on replaces the shorter one; an emptied or changed field keeps the earlier value; names stay off the paper", () => {
  let s = SP.snapAdd(null, Object.assign({}, EMPTY, { names: ["Bob"], free: ["Bob"] }));
  s = SP.snapAdd(s, Object.assign({}, EMPTY, { names: ["Bobby"], free: ["Bobby"] }));
  assert.deepEqual(s.names, ["Bobby"]);
  s = SP.snapAdd(s, EMPTY);
  assert.deepEqual(s.names, ["Bobby"], "emptied: kept");
  s = SP.snapAdd(s, Object.assign({}, EMPTY, { names: ["Zed"], free: ["Zed"] }));
  assert.deepEqual(s.names, ["Bobby", "Zed"], "changed: both");
  const per = SP.personalUnion(EMPTY, SP.snapAdd(null, Object.assign({}, EMPTY, { names: ["ทองดีqx"], free: ["ทองดีqx"] })));
  assert.equal(off("ดวงของคุณทองดีqx ปีนี้", per, "th"), FP.NEUTRAL.th);
  const m = SP.cardModel({ page: "horoscope", lang: "th", gist: "ดวงของคุณทองดีqx ปีนี้เด่นเรื่องงาน", personal: per, include: { birth: false } });
  assert.ok(!/ทองดีqx/.test(m.text), m.text);
});

test("S3 lifecal-ui.js: the birth date in the result title is a data-lq-derived span; print reads headings without it; the pages load it above v11", () => {
  const s = SRC("lifecal-ui.js");
  const i = s.indexOf('"lc.bornOn"');
  assert.ok(i > 0);
  const near = s.slice(Math.max(0, i - 400), i + 200);
  assert.match(near, /data-lq-derived/, "the born-on part is marked data-lq-derived");
  assert.doesNotMatch(near, /textContent = T\("lc\.resTitle\.[^;]*lc\.bornOn/, "the title and the birth date are not one text");
  const p = SRC("fortune-print.js");
  assert.match(p, /const TYPED_PART = [^\n]*\[data-lq-derived\]/, "headTxt leaves data-lq-derived parts out");
  for (const h of ["bazi", "lek7", "lifegraph", "taksa"]) {
    const m = /lifecal-ui\.js\?v=(\d+)/.exec(SRC(h + ".html"));
    assert.ok(m && +m[1] > 11, h + ".html loads lifecal-ui.js above v11: " + (m && m[0]));
  }
});

test("N1 a name with two inner spaces / a tab / fullwidth: off the card however the reading writes it; the OFF paper prints the neutral line", () => {
  const bad = [];
  for (const [name, gists] of [
    ["สมใจ  ทดสอบqx", ["ฝ่ามือของคุณสมใจ ทดสอบqxมีเส้นหลักที่ชัดพอจะอ่านได้หลายเรื่อง", "ฝ่ามือของคุณสมใจทดสอบqxมีเส้นหลักที่ชัด"]],
    ["Bob\tSmithqx", ["มองจากส่วนที่เด่นที่สุดบนใบหน้าของคุณBob Smithqx วันนี้", "ใบหน้าของคุณBOB SMITHQX วันนี้", "ใบหน้าของคุณBobSmithqx วันนี้"]],
    ["Bob  Smithqx", ["Your face, Bob Smithqx, shows a calm brow.", "Your face, bob smithqx, shows a calm brow."]],
    ["Ｂｏｂ  Ｓｍｉｔｈｑｘ", ["Your face, Bob Smithqx, shows a calm brow."]],
  ]) {
    const per = Object.assign({}, EMPTY, { names: [name], free: [name] });
    for (const g of gists) {
      const lang = /^[A-Za-z]/.test(g) ? "en" : "th";
      const m = SP.cardModel({ page: "faceread", lang, gist: g, personal: per, include: { birth: false } });
      if (/smithqx|ทดสอบqx/i.test(m.lines.join(" "))) bad.push(`card ${JSON.stringify(name)}: ${m.lines.join(" | ")}`);
      if (off(g, per, lang) !== FP.NEUTRAL[lang]) bad.push(`paper ${JSON.stringify(name)}: ${off(g, per, lang)}`);
    }
  }
  assert.ok(!bad.length, bad.join("\n"));
});
