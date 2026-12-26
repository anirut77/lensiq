// tests/unit/lang-s23c-1214.test.js — slot S23c, branch lang-s23c-1214 off origin/integ-train-1214c (main 45277179 + S24c + S26).
// Written and locked BEFORE the fixes (~/LENSIQ-field/evals/lang-s23c-1214/). Replaces the unmerged lang-s23-1214 test of branches
// lang-s23-1214 / lang-s23b-1214: S23b failed train CI because its face-reading EN strings reach the camera-route reading text
// that tests/e2e/faceread-s2b-split.e2e.mjs (X2 / X7) pins by hash. All face-reading hunks (EN and ZH) are DROPPED here and S11
// keeps the four face-reading dictionaries byte-for-byte as on main, so every faceread-s2b* e2e reading hash is unchanged.
// The S19 Codex language batch (lang-codex-1214) had to skip real EN/ZH fixes whose dictionaries load on byte-pinned pages; owner
// inbox entry 132 item 5 approved labelled relocks of those ?v / hash pins. EN/ZH strings only: Thai text and reading logic never
// change.
//   S1 tarot Celtic Cross position 4 never says "Passing away" (Thai: 4 · สิ่งที่กำลังผ่านไป, what is passing); ZH kept 正在过去的事
//   S2 siamsee 6 Chinese overview is punctuated as the Thai's separate clauses (ผู้คนเมตตา / เรื่องติดขัดคลี่คลาย)
//   S3 horoscope "เลข 7 ตัว (3 ฐาน + ผลรวม)" table is not called "Mahabhuta" in English
//   S4 hub (fortune.html) card lines use the terms of their own pages: partial clash / 偏冲, total base / 总基, Sri, 塔克萨,
//      上升星座, Siam Si fortune stick; face-reading card line "Five features" (Thai: ห้าอวัยวะ สิบสองวัง ช่วงวัย)
//   S5 life calendar / Taksa: Chinese rivals house (อริ) is 对手宫 not 奴仆宫; Taksa meta lists the page's bhumi names (no 凶煞);
//      turn line names the Maha Taksa planet change (เปลี่ยนดาวมหาทักษา, no "塔克萨的算法"); English self-care line is
//      descriptive like the Thai (no "serving you so well"); Chinese solar-time line says 均时差 (Thai: สมการเวลา), not 时差方程
//   S7 booth run-time lines (camera reconnected / disconnected, also with the default name กล้อง, activity join) translate fully
//      in EN + ZH (no Thai left)
//   S8 S19-B drift: Chinese pair 36 says it suits sales work and small businesses (เหมาะกับงานขายและธุรกิจรายย่อย), not "small
//      business owners like it"; Chinese star 1 cure keeps the Thai still-water option (หรือภาพน้ำนิ่ง)
//   S9 every changed dictionary moved its one ?v (above the old one) on every page that loads it
//   S11 face-reading dictionaries (en/zh-kb-face.js, en/zh-fortune-faceread.js) keep main's bytes (e2e reading-hash pins)
//   S12 Thai sources unchanged (sha256 as on main), each changed page differs from main only in i18n ?v literals; booth notice /
//      consent entries kept; owner wording kept; no accuracy claim added. S11 and S12 pass on main by design (guards).
// RE-LOCK relock6 (2026-12-26, lane H integ-bazi-deep-wire-1226r on main 5468c256, OWNER-APPROVED 2026-12-26 via the coordinator;
//   ~/LENSIQ-field/evals/lang-s23c-1214/relock6/): S12 pin only: the sha256 of lifecal-ui.js re-pinned to its new bytes (one beta-only
//   line that loads fortune-deep.js?v=12 on the bazi page; no Thai text changed). No assertion changed, no pin removed.
// RE-LOCK relock5 (2026-12-20, slot S43e2 integ-ux-s43e2-1220 on main ba6d06d9, OWNER-APPROVED: owner inbox entry 187, parked 161;
//   ~/LENSIQ-field/evals/lang-s23c-1214/relock5/): S12 pin only: the sha256 of lifecal-ui.js re-pinned to its new bytes (two colour
//   maps for the lifegraph badges and the bazi earth + metal letters, darkened the minimum for WCAG AA; the pz() line wrapped; no
//   Thai source text and no logic changed). No assertion changed, no pin removed. (relock3 / relock4 belong to the unmerged branch
//   integ-ux-s43e-1220 and are not used here.)
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const sha = s => crypto.createHash("sha256").update(s).digest("hex");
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

test("S1 tarot Celtic Cross position 4 does not read as death in English", () => {
  assert.match(read("tarot-kb.js"), /key: "past", th: "4 · สิ่งที่กำลังผ่านไป"/, "Thai source");
  const v = dict("en-fortune-tarot.js")["tarot.pos.celtic.3"];
  assert.doesNotMatch(v, /passing away/i); assert.equal(v, "4 · What is passing");
  assert.equal(dict("zh-fortune-tarot.js")["tarot.pos.celtic.3"], "4 · 正在过去的事");
});

test("S2 siamsee 6 Chinese overview keeps the Thai clauses apart", () => {
  const zh = read("i18n/zh-kb-siamsee.js");
  assert.doesNotMatch(zh, /友善卡住/);
  assert.match(zh, /"siamsee\.6":\{[^\n]*"o":"这是心想事成的时期，人们待你友善，卡住的事也会化解"/);
});

test("S3 the เลข 7 ตัว table is not called Mahabhuta", () => {
  const v = dict("en-fortune-horoscope.js")["horoscope.x.hSeven"];
  assert.doesNotMatch(v, /mahabhuta/i); assert.equal(v, "Thai 7-digit table (three bases + total)");
});

test("S4 hub: card lines match the Thai terms used on their own pages", () => {
  const en = dict("en-fortune-hub.js"), zh = dict("zh-fortune-hub.js");
  const z = en["fortune.hub.card.zodiac.li1"];
  assert.doesNotMatch(z, /harmony and clash/i); assert.match(z, /partial clash/i); assert.match(z, /supportive years/i);
  assert.doesNotMatch(zh["fortune.hub.card.zodiac.li1"], /合冲/); assert.match(zh["fortune.hub.card.zodiac.li1"], /偏冲/);
  assert.equal(en["fortune.hub.card.lek7.li1"], "Total base and the seven houses");
  assert.equal(zh["fortune.hub.card.lek7.li1"], "总基和七个宫位");
  assert.match(en["fortune.hub.card.taksa.li1"], /^Sri, Det, Montri and Kalakini/);
  assert.doesNotMatch(zh["fortune.hub.card.horoscope.li1"], /塔沙/); assert.match(zh["fortune.hub.card.horoscope.li1"], /塔克萨/);
  assert.match(zh["fortune.hub.card.horoscope.li1"], /上升星座/);
  assert.match(en["fortune.hub.card.tarot.desc"], /fortune stick/i);
  assert.match(read("fortune.html"), /data-i18n="fortune\.hub\.card\.faceread\.li2">ห้าอวัยวะ สิบสองวัง ช่วงวัย</, "Thai source");
  assert.equal(en["fortune.hub.card.faceread.li2"], "Five features, 12 palaces, age points");
});

test("S5 life calendar / Taksa wording", () => {
  const zhUi = read("i18n/zh-fortune-lifecal.js"), zhKb = read("i18n/zh-kb-lifecal.js"), enKb = read("i18n/en-kb-lifecal.js");
  assert.doesNotMatch(zhUi, /奴仆宫/); assert.doesNotMatch(zhKb, /奴仆宫/);
  assert.match(zhUi, /"lc\.house\.5": "对手宫"/);
  assert.match(zhKb, /\{ n: "对手宫", f: "w"/);
  assert.doesNotMatch(zhUi, /凶煞/);
  assert.match(dict("zh-fortune-lifecal.js")["taksa.metaDesc"], /随从、寿、威权、吉祥、根基、勤勉、辅佐、忌星/);
  assert.doesNotMatch(zhKb, /塔克萨的算法/); assert.match(zhKb, /taksa: "[^"]*大塔克萨换星/);
  assert.doesNotMatch(enKb, /serving you so well/);
  assert.match(enKb, /care: \{ favourable: "this is a period when/);
  assert.ok(read("lifecal-ui.js").includes("· สมการเวลา {e} นาที)"), "Thai source");
  const su = dict("zh-fortune-lifecal.js")["lc.solarUsed"];
  assert.doesNotMatch(su, /时差方程/); assert.match(su, /· 均时差 \{e\} 分钟）$/);
});

test("S7 booth run-time lines translate fully in English and Chinese", () => {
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
  for (const k of ["\"กล้องกลับมาเชื่อมต่อแล้ว\"", "\"กล้อง หลุดการเชื่อมต่อ — กล้องที่เหลือยังนับต่อ\"", "\"กล้อง หลุดการเชื่อมต่อ กด เริ่มกล้อง อีกครั้ง\"", "\"{a} หลุดการเชื่อมต่อ — กล้องที่เหลือยังนับต่อ\"", "\"{a} หลุดการเชื่อมต่อ กด เริ่มกล้อง อีกครั้ง\"",
    "\"บันทึก {a} เข้าร่วม \\\"{b}\\\" แล้ว\"", "\"{a} เข้าร่วม \\\"{b}\\\" ไปแล้ว\""]) {
    assert.ok(en.includes(k + ":"), "en-rt-booth " + k); assert.ok(zh.includes(k + ":"), "zh-rt-booth " + k);
  }
  const bj = read("booth.js"); // the Thai the lines come from (booth.js unchanged, see S12)
  assert.ok(bj.includes("engine(\"กล้องกลับมาเชื่อมต่อแล้ว\", \"ok\")"));
  assert.ok(bj.includes("หลุดการเชื่อมต่อ${anyActive() ? \" — กล้องที่เหลือยังนับต่อ\" : \" กด เริ่มกล้อง อีกครั้ง\"}"));
  assert.ok(bj.includes("`บันทึก ${id} เข้าร่วม \"${act}\" แล้ว`") && bj.includes("`${id} เข้าร่วม \"${act}\" ไปแล้ว`"));
});

test("S8 S19-B drift: Chinese pair 36 and star 1 follow the Thai", () => {
  assert.match(read("numbers-kb.js"), /"36": \["G", \["money", "love"\], "คู่ขยันได้ทรัพย์", \[[^\]]*"เหมาะกับงานขายและธุรกิจรายย่อย"\]\]/);
  const n36 = read("i18n/zh-kb-numbers.js").match(/\n {4}"36": \{([^\n]*)\n/);
  assert.ok(n36, "zh pair 36"); assert.doesNotMatch(n36[1], /小本经营者喜欢/); assert.match(n36[1], /m: "[^"]*适合销售工作和小本生意"/);
  assert.match(read("fengshui-kb.js"), /cure: "เสริมด้วยธาตุโลหะ \(สีขาว\/เงิน ของโลหะทรงกลม\) หรือภาพน้ำนิ่ง/);
  const s1 = read("i18n/zh-kb-fengshui.js").match(/\n {4}1: \{ n: "一白星"([^\n]*)\n/);
  assert.ok(s1, "zh star 1"); assert.match(s1[1], /a: "[^"]*圆形金属物[^"]*静水[^"]*"/);
});

test("S9 every changed dictionary has one ?v above the old one on every page that loads it", () => {
  const OLD = { "fortune-tarot": 8, "kb-siamsee": 5, "fortune-horoscope": 10, "fortune-hub": 8, "fortune-lifecal": 7, "kb-lifecal": 4,
    "rt-booth": 4, "kb-numbers": 4, "kb-fengshui": 2 };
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

test("S11 face-reading dictionaries keep main's bytes (the faceread-s2b* e2e reading hashes depend on them)", () => {
  const FACE = {
    "i18n/en-kb-face.js": "38247f8a95245efbb841ed82a4238c15e2f341ea8fb7cf99a125b0ce42c80a69",
    "i18n/zh-kb-face.js": "55c1cdfd28947362902acb08ed44dd11a64cf186c552aa563bcb1e5b79530008",
    "i18n/en-fortune-faceread.js": "6e8f30a14a172f3b3b00a82316ec8232fa683fdd9dad64e81affa9bcd0ce8a17",
    "i18n/zh-fortune-faceread.js": "281cbdf22f5f72c64a0ef0b737b27c4a6c2d5a95a360827da084f2a7dd76d3c9",
  };
  for (const [f, h] of Object.entries(FACE)) assert.equal(sha(read(f)), h, f + " as on main 45277179");
});

test("S12 Thai sources and page text unchanged; owner wording kept; no accuracy claim added", () => {
  const SRC = {
    "tarot-kb.js": "2925fc289569f90a2673bc57c606ddbbee58bba890b610fd3832bab121a3d308",
    "horoscope.js": "cee462f9c98b250ac86e6c8e2ac67a75fc54cd806e77b30edd53eb3bf53d8865",
    "lifecal-kb.js": "cc77127b4299beffe43a6e353fe9e6f2de74eef1269dd4ffe38ad6906143e8ce",
    "faceread-kb.js": "b65212dfd6254a6e5bb8b9e4aa2171e0c727829ba50ce80ffd3dc5b321716e1d",
    "booth.js": "f2522a829b53e904a63ab6dc51e9b76c6ba6e19354f712c0236b956af513d928",
    "numbers-kb.js": "9ac151e1b2a317db739a176e0bad26f8f1e66f8317711a9a00f1b65aa590127f",
    "fengshui-kb.js": "db5476cde4d6f1cbce1df91f4f91b59d1db5c403520b29993902f7c33829b8e7",
    "lensiq-i18n-rt.js": "73cef8236c03e077abfad69dea4a6cc5f29e016ed3caf4e0b000640ec8730bc0",
    "lensiq-i18n.js": "d74615120907a10c82320eb8ed34ebdbf0b157ed97550459dba5cee3ddd15bcc",
    // relock5 (S43e2, owner entry 187): pin only: badge / earth + metal letter colours darkened for AA, no Thai text or logic change
    "lifecal-ui.js": "4e2d335d74eed03c545da1e8856bde15032c0d1f90f69b17cbe177b4d4974f5f",
  };
  for (const [f, h] of Object.entries(SRC)) assert.equal(sha(read(f)), h, f + " as on main 45277179 (Thai source / logic)");
  // the pages: bytes as on main once every ?v literal is set aside (only ?v may move; also keeps S25b lensiq-busy.js ?v=5 apart)
  const PG = {
    "tarot.html": "99fcc585c990c02b5bccef519bcd5b554be2dd4fb1641f5db27d4880362c83f7",
    "horoscope.html": "4118a31b50eec26aa3dc24dbcff9db14ab0748377f459c4ba707b1eeb66dff5f",
    "fortune.html": "a041ee219f3e1430d8c75f1f4e3e2c501f6bd61d0e81fc9e44c5f7f6e9ceea39",
    "bazi.html": "fbdac020bb36ad37b30a3dc4f737c757dfa29b6d7d83f098560a7c4c37378dcb",
    "lek7.html": "3a51ce0b03bdfa190ec2dd415464f666fb42fe1a68e804e9931b3ad0004e546c",
    "lifegraph.html": "a562159b15a763dccfffe79f4a93c6cdd1b0df6c12ed0bd968f07ce4e82e1050",
    "taksa.html": "191fad754c8cf355e0a3718491f5987bbf16ce7415f2a59b2a1e5bccb1e78ed9",
    "report.html": "b569c34ddf5479d14e998f5ca2f21137f73462a5a300723de2f57a8ff3425b13",
    "faceread.html": "4413bc966ac3cfcd390105f21abb41fd6e836b90bab3d2ddc2091d5712720eb1",
    "teamface.html": "28391900dcfa9d01c02b67e3ac6d43a0f6f31b08990e9c7940cb89b38a10409b",
    "booth.html": "293105d43e4d5601d7ee6e396121039e0e19b8da5a9f053e2a2b8e49fbe24292",
    "numbers.html": "87d82bb7c7f2856f416ef0673e831de58d645f184d428e2ed6c7b2c6226adc98",
    "fengshui.html": "77215bc6ff7dd56e7dbd2416bba875474d32aa649fb8429b3d20dbe289b90610",
  };
  for (const [f, h] of Object.entries(PG)) assert.equal(sha(read(f).replace(/\?v=\d+/g, "")), h, f + " differs from main only in ?v literals");
  // booth run-time dictionaries: only the seven S7 lines are added; every existing entry (notice / consent / PDPA lines included) as on main
  const NEW = new Set(["กล้องกลับมาเชื่อมต่อแล้ว", "กล้อง หลุดการเชื่อมต่อ — กล้องที่เหลือยังนับต่อ", "กล้อง หลุดการเชื่อมต่อ กด เริ่มกล้อง อีกครั้ง", "{a} หลุดการเชื่อมต่อ — กล้องที่เหลือยังนับต่อ", "{a} หลุดการเชื่อมต่อ กด เริ่มกล้อง อีกครั้ง",
    "บันทึก {a} เข้าร่วม \"{b}\" แล้ว", "{a} เข้าร่วม \"{b}\" ไปแล้ว"]);
  const RT = { en: "a3eda8d4931b7a30c1d2a1d7c0230e18325dc2d3f84f9baf1258bea3cc340fe8", zh: "378e0c7a0b59e5d1d0346ddc3caf930d391f3286ad2e2e8b8b3316640d0346a2" };
  for (const [l, h] of Object.entries(RT)) {
    const w = {}; w.window = w; vm.runInNewContext(read("i18n/" + l + "-rt-booth.js"), w);
    const d = w.LQI18N_RT[0];
    assert.equal(sha(JSON.stringify(Object.keys(d).filter(k => !NEW.has(k)).sort().map(k => [k, d[k]]))), h, l + "-rt-booth.js existing entries as on main");
  }
  const RD = require("../../fortune-read.js");
  assert.equal(RD.LINE.en, "Based on astrological principles, which are a matter of personal belief. Please use your own judgement.");
  assert.equal(RD.LINE.zh, "基于命理学原则，属个人信仰，请自行判断。");
  for (const f of ["en-fortune.js", "zh-fortune.js"]) assert.equal(dict(f)["fortune.disc.line"], RD.LINE[f.slice(0, 2)], f + " fortune.disc.line");
  const files = ["en-fortune-tarot.js", "zh-kb-siamsee.js", "en-fortune-horoscope.js", "en-fortune-hub.js", "zh-fortune-hub.js", "zh-fortune-lifecal.js",
    "zh-kb-lifecal.js", "en-kb-lifecal.js", "en-rt-booth.js",
    "zh-rt-booth.js", "zh-kb-numbers.js", "zh-kb-fengshui.js"];
  for (const f of files) assert.doesNotMatch(read("i18n/" + f), /\d+(?:\.\d+)?\s*%\s*(?:accura|准确)|accuracy of \d|准确率\s*\d/i, f + " accuracy claim");
});
