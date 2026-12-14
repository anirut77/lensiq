// tests/unit/lang-codex-1214.test.js — owner entries 130 / 137, slot S19, branch lang-s19-1214. Written and locked BEFORE the
// fixes (~/LENSIQ-field/evals/lang-codex-1214/). The Codex language reports (advisory, reviewed main) were checked one by one
// against the Thai source; this pins the HIGH / MEDIUM items that were real, as TH/EN/ZH string fixes only:
//   L1 hub (fortune.html): zodiac line says partial clash / 偏冲 (not "harmony and clash" / 合冲); lek7 line says total base / 总基;
//      Taksa houses spelled Sri / Det as on the Taksa page; one Chinese name 塔克萨 for Taksa on the hub; Siam Si stick explained
//   L2 I Ching menu text has no "for booths and events" / 适合展位和活动 (not in the Thai)
//   L3 tarot Celtic Cross position 4 never says "Passing away" (Thai: สิ่งที่กำลังผ่านไป, what is passing)
//   L4 horoscope "เลข 7 ตัว" table is not called "Mahabhuta" in English
//   L5 numbers: English examples show the Thai a user must type (1กข 2345 / สมใจ); Chinese plate sum not 整块车牌
//   L6 palm: life line = inner strength (พลังใจ), not "vitality"; Chinese "short life line" carries the same lifespan safeguard as
//      Thai and English (an x line saying it does not show length of life)
//   L7 face reading: วังพลังกาย is the "Energy palace" everywhere in English (no "Health palace"); no "hanging-gallbladder"
//      calque (Thai: จมูกชมพู่); "follow through on what you promise"; Chinese advice "keep feeding curiosity" (not 滋养上停);
//      Chinese palace name 交友宫 without 奴仆宫
//   L8 feng shui: Tian Yi = restoring direction (no "heavenly doctor", no 修复之方); star 1 cure keeps the Thai options (round
//      metal / still water); star 5 keeps the Thai "if it can be postponed" (EN + ZH)
//   L9 life calendar / Taksa: Chinese rivals house (อริ) is not 奴仆宫; Taksa meta has no 凶煞; no "塔克萨的算法";
//      English self-care line is descriptive like the Thai (no "serving you so well")
//   L10 reading data: chicken (ไก่) not "rooster" as the symbol name; pair 36 "suits sales and small businesses";
//      siamsee 6 Chinese punctuation; own-zodiac year keeps "reflection / inner growth" (EN + ZH); report lek7 = 七数九基 · 总基
//   L11 booth run-time text: camera reconnected / disconnected and activity join lines translate fully (no Thai left) in EN + ZH
//   L12 every changed dictionary moved its one ?v (above the old one) on every page that loads it
//   L13 untouched: owner wording kept (fortune.disc.line, "Read it straight" / 直说 control), legal.js / nav.js not part of this
//      batch (checked by the existing K3P / legal tests), no accuracy claim added. L13 passes on main by design (guard).
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const PAGES = fs.readdirSync(ROOT).filter(f => f.endsWith(".html"));
const THAI = /[฀-๿]/;

/** flat key -> value map of an i18n dictionary file (queue, LQI18N.add or module.exports shape) */
function dict(file) {
  const w = { LQI18N_Q: [] }; w.window = w; w.self = w; w.globalThis = w;
  const mod = { exports: {} };
  vm.runInNewContext(read("i18n/" + file), Object.assign(w, { module: mod, exports: mod.exports }), { filename: file });
  const out = {};
  for (const d of [...w.LQI18N_Q, mod.exports]) if (d) for (const l in d) if (d[l] && typeof d[l] === "object") Object.assign(out, d[l]);
  return out;
}

test("L1 hub: zodiac / lek7 / Taksa lines match the Thai terms used on their own pages", () => {
  const en = dict("en-fortune-hub.js"), zh = dict("zh-fortune-hub.js");
  const z = en["fortune.hub.card.zodiac.li1"];
  assert.doesNotMatch(z, /harmony and clash/i); assert.match(z, /partial clash/i); assert.match(z, /supportive years/i);
  assert.doesNotMatch(zh["fortune.hub.card.zodiac.li1"], /合冲/); assert.match(zh["fortune.hub.card.zodiac.li1"], /偏冲/);
  assert.equal(en["fortune.hub.card.lek7.li1"], "Total base and the seven houses");
  assert.doesNotMatch(zh["fortune.hub.card.lek7.li1"], /总和行/); assert.match(zh["fortune.hub.card.lek7.li1"], /总基/);
  assert.match(en["fortune.hub.card.taksa.li1"], /^Sri, Det, Montri and Kalakini/);
  assert.doesNotMatch(zh["fortune.hub.card.horoscope.li1"], /塔沙/); assert.match(zh["fortune.hub.card.horoscope.li1"], /塔克萨/);
  assert.match(zh["fortune.hub.card.horoscope.li1"], /上升星座/);
  assert.match(en["fortune.hub.card.tarot.desc"], /fortune stick/i);
});

test("L2 I Ching menu text has no booth / event claim that the Thai does not make", () => {
  assert.doesNotMatch(dict("en-fortune-iching.js")["iching.desc"], /booth|event/i);
  assert.doesNotMatch(dict("zh-fortune-iching.js")["iching.desc"], /展位|活动/);
});

test("L3 tarot Celtic Cross position 4 does not read as death in English", () => {
  const v = dict("en-fortune-tarot.js")["tarot.pos.celtic.3"];
  assert.doesNotMatch(v, /passing away/i); assert.match(v, /^4 · /); assert.match(v, /passing/i);
});

test("L4 the เลข 7 ตัว table is not called Mahabhuta", () => {
  const v = dict("en-fortune-horoscope.js")["horoscope.x.hSeven"];
  assert.doesNotMatch(v, /mahabhuta/i); assert.match(v, /7-digit/i); assert.match(v, /three bases \+ total/);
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

test("L7 face reading English / Chinese wording", () => {
  const enKb = read("i18n/en-kb-face.js"), enFr = read("i18n/en-fortune-faceread.js");
  for (const [f, s] of [["en-kb-face.js", enKb], ["en-fortune-faceread.js", enFr]]) assert.doesNotMatch(s, /Health palace/i, f);
  assert.match(enKb, /"palace\.jie\.high": \{ n: "a high Energy palace/);
  assert.doesNotMatch(enKb, /gallbladder/i);
  assert.doesNotMatch(enKb, /see through what you promise/); assert.match(enKb, /follow through on what you promise/);
  const zhKb = read("i18n/zh-kb-face.js"), zhFr = read("i18n/zh-fortune-faceread.js");
  assert.doesNotMatch(zhKb, /滋养上停/); assert.match(zhKb, /好奇心/);
  assert.doesNotMatch(zhFr, /奴仆宫/); assert.match(zhFr, /nupu: \{ th: "交友宫"/);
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
  const z5 = zhKb.match(/\n    5: \{([^\n]*)\n/);
  assert.ok(z5, "zh star 5"); assert.match(z5[1], /a: "如果可以延后/);
});

test("L9 life calendar / Taksa wording", () => {
  const zhUi = read("i18n/zh-fortune-lifecal.js"), zhKb = read("i18n/zh-kb-lifecal.js"), enKb = read("i18n/en-kb-lifecal.js");
  assert.doesNotMatch(zhUi, /奴仆宫/); assert.doesNotMatch(zhKb, /奴仆宫/);
  assert.match(zhUi, /"lc\.house\.5": "对手宫"/);
  assert.doesNotMatch(zhUi, /凶煞/);
  assert.doesNotMatch(zhKb, /塔克萨的算法/);
  assert.doesNotMatch(enKb, /serving you so well/);
  assert.match(enKb, /care: \{ favourable: "this is a period when/);
});

test("L10 reading data wording (dream, numbers, siamsee, zodiac, report)", () => {
  const dr = read("i18n/en-kb-dream.js");
  assert.match(dr, /"sym\.chicken": \{"n":"your dream of a chicken","s":"the chicken","o":\["a chicken in a dream/);
  const nu = read("i18n/en-kb-numbers.js");
  assert.doesNotMatch(nu, /small business owners love this pair/); assert.match(nu, /suits sales work and small businesses/);
  assert.doesNotMatch(read("i18n/zh-kb-siamsee.js"), /友善卡住/);
  const enZ = read("i18n/en-kb-zodiac.js"), zhZ = read("i18n/zh-kb-zodiac.js");
  assert.match(enZ, /o: \["this is the year of your own birth animal, which tradition calls Zhi Tai Sui, a year for reflection and growing from within"/);
  assert.match(zhZ, /o: \["这一年是你自己的生肖年，传统上称为值太岁，是自我反省、从内在成长的一年"/);
  const rp = dict("zh-report.js")["rp.part.lek7"];
  assert.equal(rp, "七数九基 · 总基");
});

test("L11 booth run-time lines translate fully in English and Chinese", () => {
  const w = {}; w.window = w; w.self = w;
  const ctx = vm.createContext(w);
  for (const f of ["i18n/zh-rt-common.js", "i18n/zh-rt-booth.js", "i18n/en-rt-common.js", "i18n/en-rt-booth.js", "lensiq-i18n-rt.js"]) vm.runInContext(read(f), ctx, { filename: f });
  const X = w.LQI18N_RTX;
  const lines = ["กล้องกลับมาเชื่อมต่อแล้ว", "Cam B หลุดการเชื่อมต่อ — กล้องที่เหลือยังนับต่อ", "Cam B หลุดการเชื่อมต่อ กด เริ่มกล้อง อีกครั้ง",
    "กล้อง หลุดการเชื่อมต่อ — กล้องที่เหลือยังนับต่อ", "กล้อง หลุดการเชื่อมต่อ กด เริ่มกล้อง อีกครั้ง",
    "บันทึก V12 เข้าร่วม \"Quiz\" แล้ว", "V12 เข้าร่วม \"Quiz\" ไปแล้ว"];
  for (const l of ["en", "zh"]) for (const s of lines) {
    const t = X.tr(s, l);
    assert.ok(!THAI.test(t), `${l}: "${s}" -> "${t}"`);
    if (/V12/.test(s)) { assert.match(t, /V12/); assert.match(t, /Quiz/); }
    if (/Cam B/.test(s)) assert.match(t, /Cam B/);
  }
  const en = read("i18n/en-rt-booth.js"), zh = read("i18n/zh-rt-booth.js");
  for (const k of ["\"กล้องกลับมาเชื่อมต่อแล้ว\"", "\"{a} หลุดการเชื่อมต่อ — กล้องที่เหลือยังนับต่อ\"", "\"{a} หลุดการเชื่อมต่อ กด เริ่มกล้อง อีกครั้ง\"",
    "\"บันทึก {a} เข้าร่วม \\\"{b}\\\" แล้ว\"", "\"{a} เข้าร่วม \\\"{b}\\\" ไปแล้ว\""]) {
    assert.ok(en.includes(k + ":"), "en-rt-booth " + k); assert.ok(zh.includes(k + ":"), "zh-rt-booth " + k);
  }
});

test("L12 every changed dictionary has one ?v above the old one on every page that loads it", () => {
  const OLD = { "fortune-hub": 8, "fortune-iching": 7, "fortune-tarot": 8, "fortune-horoscope": 10, "fortune-numbers": 8, "fortune-palm": 21,
    "fortune-faceread": 20, "fortune-fengshui": 7, "fortune-lifecal": 7, "kb-face": 1, "kb-fengshui": 1, "kb-lifecal": 4, "kb-numbers": 3,
    "kb-palm": 1, "kb-siamsee": 5, "kb-zodiac": 2, "kb-dream": 3, "report": 4, "rt-booth": 3 };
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
  const files = ["en-fortune-hub.js", "zh-fortune-hub.js", "en-fortune-iching.js", "zh-fortune-iching.js", "en-fortune-tarot.js", "en-fortune-horoscope.js",
    "en-fortune-numbers.js", "zh-fortune-numbers.js", "en-fortune-palm.js", "zh-report.js", "en-rt-booth.js", "zh-rt-booth.js"];
  for (const f of files) assert.doesNotMatch(read("i18n/" + f), /\d+(?:\.\d+)?\s*%\s*(?:accura|准确)|accuracy of \d|准确率\s*\d/i, f + " accuracy claim");
});
