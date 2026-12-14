// tests/unit/lang-codex-1214.test.js — owner entries 130 / 137, slot S19, branch lang-s19-1214. Written and locked BEFORE the
// fixes (~/LENSIQ-field/evals/lang-codex-1214/; relock1 = this version, see relock1/REASON.txt). The Codex language reports
// (advisory, reviewed main) were checked one by one against the Thai source; this pins the HIGH / MEDIUM items that were real,
// as TH/EN/ZH string fixes only, on pages whose bytes are NOT pinned by an existing test (fixes whose dictionary is loaded by a
// byte-pinned page — fortune.html, tarot.html, lek7.html, horoscope.html, faceread.html, teamface.html, booth.html — cannot move
// their ?v, so they were skipped and listed for the owner in ~/Desktop/LENSIQ-review/codex-reports/TRIAGE-LANG-TH.md):
//   L2 I Ching dictionary text has no "for booths and events" / 适合展位和活动 (not in the Thai)
//   L5 numbers: English examples show the Thai a user must type (1กข 2345 / สมใจ); Chinese plate sum not 整块车牌
//   L6 palm: life line = inner strength (พลังใจ), not "vitality"; Chinese "short life line" carries the same lifespan safeguard as
//      Thai and English (an x line saying it does not show length of life)
//   L8 feng shui: Tian Yi = restoring direction (no "heavenly doctor", no 修复之方); star 1 cure keeps the Thai options (round
//      metal / still water); star 5 keeps the Thai "if it can be postponed" (EN + ZH)
//   L10 reading data: chicken (ไก่) not "rooster" as the symbol name; pair 36 "suits sales and small businesses"; own-zodiac year
//      keeps "reflection / inner growth" (EN + ZH); report lek7 = 七数九基 · 总基
//   L12 every changed dictionary moved its one ?v (above the old one) on every page that loads it
//   L13 untouched: owner wording kept (fortune.disc.line, "Read it straight" / 直说 control), no accuracy claim added.
//      L13 passes on main by design (guard).
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const PAGES = fs.readdirSync(ROOT).filter(f => f.endsWith(".html"));

/** flat key -> value map of an i18n dictionary file (queue, LQI18N.add or module.exports shape) */
function dict(file) {
  const w = { LQI18N_Q: [] }; w.window = w; w.self = w; w.globalThis = w;
  const mod = { exports: {} };
  vm.runInNewContext(read("i18n/" + file), Object.assign(w, { module: mod, exports: mod.exports }), { filename: file });
  const out = {};
  for (const d of [...w.LQI18N_Q, mod.exports]) if (d) for (const l in d) if (d[l] && typeof d[l] === "object") Object.assign(out, d[l]);
  return out;
}

test("L2 I Ching menu text has no booth / event claim that the Thai does not make", () => {
  assert.doesNotMatch(dict("en-fortune-iching.js")["iching.desc"], /booth|event/i);
  assert.doesNotMatch(dict("zh-fortune-iching.js")["iching.desc"], /展位|活动/);
});

test("L5 numbers: English examples show what the user must type in Thai; Chinese plate sum wording", () => {
  const en = dict("en-fortune-numbers.js"), zh = dict("zh-fortune-numbers.js");
  assert.match(en["numbers.ph.plate"], /1กข 2345/); assert.doesNotMatch(en["numbers.ph.plate"], /KK/);
  assert.match(en["numbers.ph.name"], /สมใจ/); assert.doesNotMatch(en["numbers.ph.name"], /Somjai/);
  assert.doesNotMatch(zh["numbers.bd.plateSum"], /整块/); assert.match(zh["numbers.bd.plateSum"], /\{s\}.*\{g\}/);
});

test("L6 palm: life line = inner strength; Chinese short life line carries the lifespan safeguard", () => {
  const v = dict("en-fortune-palm.js")["palm.kb.lines.life.about"];
  assert.match(v, /inner strength/i); assert.doesNotMatch(v, /vitality/i);
  const zh = read("i18n/zh-kb-palm.js");
  const m = zh.match(/"life\.short":\s*\{([\s\S]*?)\}/);
  assert.ok(m, "zh-kb-palm life.short entry");
  assert.match(m[1], /\bx:\s*"[^"]*寿命[^"]*"/, "zh life.short has an x line about lifespan");
});

test("L8 feng shui: Tian Yi wording; star 1 and star 5 keep the Thai options / conditions", () => {
  const zhUi = read("i18n/zh-fortune-fengshui.js"), zhKb = read("i18n/zh-kb-fengshui.js"), enKb = read("i18n/en-kb-fengshui.js");
  assert.doesNotMatch(zhUi + zhKb, /修复之方/);
  assert.doesNotMatch(enKb, /heavenly doctor/i);
  assert.match(enKb, /items\["dir\.tianyi"\] = \{ n: "your Tian Yi direction \(restoring energy\)"/);
  const STAR = enKb.slice(enKb.indexOf("var STAR = {"));
  assert.ok(STAR.length < enKb.length, "en STAR table");
  const star = n => { const m = STAR.match(new RegExp("\\n    " + n + ": \\{([\\s\\S]*?)\\},?\\n    " + (n + 1) + ": \\{")); assert.ok(m, "en star " + n); return m[1]; };
  assert.match(star(1), /still water/); assert.match(star(1), /round metal/);
  const s5 = star(5);
  assert.match(s5, /t: "[^"]*if you can[^"]*"/); assert.match(s5, /a: "[^"]*if it can wait[^"]*"/i);
  const z5 = zhKb.match(/\n {4}5: \{([^\n]*)\n/);
  assert.ok(z5, "zh star 5"); assert.match(z5[1], /a: "如果可以延后/);
});

test("L10 reading data wording (dream, numbers, zodiac, report)", () => {
  const dr = read("i18n/en-kb-dream.js");
  assert.match(dr, /"sym\.chicken": \{"n":"your dream of a chicken","s":"the chicken","o":\["a chicken in a dream/);
  const nu = read("i18n/en-kb-numbers.js");
  assert.doesNotMatch(nu, /small business owners love this pair/); assert.match(nu, /suits sales work and small businesses/);
  const enZ = read("i18n/en-kb-zodiac.js"), zhZ = read("i18n/zh-kb-zodiac.js");
  assert.match(enZ, /o: \["this is the year of your own birth animal, which tradition calls Zhi Tai Sui, a year for reflection and growing from within"/);
  assert.match(zhZ, /o: \["这一年是你自己的生肖年，传统上称为值太岁，是自我反省、从内在成长的一年"/);
  const rp = dict("zh-report.js")["rp.part.lek7"];
  assert.equal(rp, "七数九基 · 总基");
});
test("L12 every changed dictionary has one ?v above the old one on every page that loads it", () => {
  const OLD = { "fortune-iching": 7, "fortune-numbers": 8, "fortune-palm": 21, "fortune-fengshui": 7, "kb-fengshui": 1, "kb-numbers": 3,
    "kb-palm": 1, "kb-zodiac": 2, "kb-dream": 3, "report": 4 };
  for (const [name, old] of Object.entries(OLD)) {
    const seen = new Set(); let pages = 0;
    for (const p of PAGES) {
      const re = new RegExp('i18n/zh-' + name + '\\.js(\\?v=(\\d+))?["\']', "g"); let m, hit = false;
      while ((m = re.exec(read(p)))) { hit = true; assert.ok(m[2], `${p}: zh-${name}.js without ?v`); seen.add(Number(m[2])); }
      if (hit) pages++;
    }
    assert.ok(pages > 0, `zh-${name}.js is loaded somewhere`);
    assert.equal(seen.size, 1, `zh-${name}.js: one ?v (${[...seen]})`);
    assert.ok([...seen][0] > old, `zh-${name}.js ?v ${[...seen][0]} > ${old}`);
  }
});

test("L13 owner wording kept: disclaimer line, straight-mode control label; no accuracy claim added", () => {
  const RD = require("../../fortune-read.js");
  assert.equal(RD.LINE.en, "Based on astrological principles, which are a matter of personal belief. Please use your own judgement.");
  assert.equal(RD.LINE.zh, "基于命理学原则，属个人信仰，请自行判断。");
  for (const f of ["en-fortune.js", "zh-fortune.js"]) assert.equal(dict(f)["fortune.disc.line"], RD.LINE[f.slice(0, 2)], f + " fortune.disc.line");
  for (const f of fs.readdirSync(path.join(ROOT, "i18n")).filter(f => /^(?:zh|en)-kb-.+\.js$/.test(f))) require(path.join(ROOT, "i18n", f));
  const ST = require("../../fortune-ai.js").straight;
  assert.match(ST.text("en").label, /Read it straight/); assert.match(ST.text("zh").label, /直说/);
  const files = ["en-fortune-iching.js", "zh-fortune-iching.js", "en-fortune-numbers.js", "zh-fortune-numbers.js", "en-fortune-palm.js", "zh-report.js",
    "en-kb-fengshui.js", "zh-kb-fengshui.js", "en-kb-numbers.js", "en-kb-zodiac.js", "zh-kb-zodiac.js", "en-kb-dream.js"];
  for (const f of files) assert.doesNotMatch(read("i18n/" + f), /\d+(?:\.\d+)?\s*%\s*(?:accura|准确)|accuracy of \d|准确率\s*\d/i, f + " accuracy claim");
});
