"use strict";
// tests/unit/deep-s42d-1217.test.js — slot S42d (owner entry 169): tools/deep-import.mjs rejects rows whose user-facing text
// holds a developer note (rule id R14-devnote). Written and locked BEFORE the code (~/LENSIQ-field/evals/deep-s42d-1217/).
// Unit tests only. The S42a and S42c tests stay as locked; deep/ is not re-imported in this slot.
//   H1  real leak shapes in TH rows: a file name ("horoscope-kb.js"), a line number ("บรรทัด 90", "บรรทัดที่ 12", Thai digits,
//       "line 90"), an index expression ("days[5]", "[3]"), a path ("content/deep/palm"), and the Thai dev words ดัชนี,
//       อาร์เรย์, รีโป, คลังความรู้ are R14-devnote, also when the row holds no Latin letter (R10-latin cannot see them)
//   H2  Latin dev words in TH rows (repo, repository, index, KB, json, schema, TODO, TBD, FIXME) are R14-devnote too
//   H3  every user-facing field is checked: why, each deep point, time_hint, each action, each question hook, item_th
//   H4  EN / ZH rows: file names, paths, [digits], line numbers (line 12, 第12行), repo / repository / TODO / TBD / FIXME / JSON
//       and the Thai dev words are R14-devnote; ordinary English ("index finger", "and/or", "life line", "one line a day")
//       is not
//   H5  false-positive guards: ordinary Thai (หนึ่งบรรทัด, สามบรรทัด, เขียน 3 บรรทัด, บรรทัดฐาน, จัดไฟล์, ทีละบรรทัด),
//       qid-shaped hooks and the benign synthetic sets pass with no error at all
//   H6  the report (text and --json) names rule ids and row ids only, never the leaked text
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { pathToFileURL } = require("node:url");

const ROOT = path.join(__dirname, "..", "..");
const TOOL = path.join(ROOT, "tools", "deep-import.mjs");
const D = () => import(pathToFileURL(TOOL).href);
const AREAS = ["overview", "love", "work", "money", "wellbeing", "family", "study"];
const R = "R14-devnote";

/* ---------------- synthetic rows (benign word salad, deterministic) ---------------- */
const WORDS = {
  th: ("วางแผน ทบทวน จังหวะ ความตั้งใจ บันทึก สังเกต เป้าหมาย เพื่อนร่วมทาง มุมมอง ข้อตกลง เวลาว่าง สมาธิ หนังสือ บทสนทนา " +
    "ความชัดเจน คำถาม รายการ ลำดับ เรียบง่าย สม่ำเสมอ อบอุ่น เปิดใจ ตารางเวลา ห้องทำงาน แผนสำรอง ความถนัด การฝึก ต้นไม้ ทางเดิน " +
    "ดนตรี ภาพวาด ครอบครัว น้ำใจ รอยยิ้ม กาแฟ ระเบียง สายลม ทะเล ภูเขา ตะเกียง แสงเช้า สมุด ปากกา กระเป๋า จักรยาน สวนหลังบ้าน " +
    "ขนมปัง ผ้าห่ม หน้าต่าง ประตูไม้ ก้อนเมฆ ดวงดาว นาฬิกา บ้านเกิด ชุมชน ห้องสมุด ลานกว้าง ตลาดเช้า สะพาน เรือใบ หมอนอิง").split(" "),
  en: ("plan review rhythm intention notebook notice goal companion viewpoint agreement spare focus book conversation clarity " +
    "question list order simple steady warm open schedule workroom backup strength practice tree path music painting kindness " +
    "smile coffee balcony breeze sea mountain lantern pen bag bicycle garden bread blanket window door cloud star clock hometown " +
    "community library square bridge sailboat cushion meadow river pebble candle teapot letter postcard").split(" "),
  zh: ("计划 回顾 节奏 意图 笔记 观察 目标 伙伴 视角 约定 空闲 专注 书本 对话 清晰 问题 清单 顺序 简单 稳定 温暖 开放 时间表 书房 " +
    "备选 擅长 练习 树木 小路 音乐 画作 善意 微笑 咖啡 阳台 微风 大海 山峰 灯笼 晨光 本子 钢笔 背包 自行车 后院 面包 毛毯 窗户 " +
    "木门 云朵 星星 时钟 故乡 社区 图书馆 广场 小桥 帆船 靠垫 草地 河流 石子 蜡烛 茶壶 信件 明信片").split(" ")
};
function rng(seed) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return () => { h = (h + 0x6d2b79f5) >>> 0; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function salad(seed, min, lang = "th") {
  const r = rng(seed), out = [], W = WORDS[lang];
  while ([...out.join(" ")].length < min) out.push(W[Math.floor(r() * W.length)]);
  return out.join(" ");
}
function row(system, item, area, orientation = "na", lang = "th") {
  const base = [system, item, area, orientation].join("."), s = base + "|" + lang + "|";
  return {
    system, item_id: item, area, orientation, lang, row_id: lang === "th" ? base : base + "." + lang, status: "draft",
    why: salad(s + "why", 60, lang), deep_points: [0, 1, 2, 3].map(i => salad(s + "dp" + i, 70, lang)), time_hint: salad(s + "time", 30, lang),
    actions: [0, 1].map(i => salad(s + "act" + i, 35, lang)), question_hooks: [0, 1].map(i => salad(s + "hook" + i, 25, lang))
  };
}
const birthdaySet = () => [0, 1, 2, 3, 4, 5, 6, 7].flatMap(d => AREAS.map(a => row("birthday", "thai.day." + d, a)));
const wrap = rows => rows.map((r, i) => ({ row: r, file: "syn.jsonl", line: i + 1 }));
const rulesOf = (res, id) => res.errors.filter(e => e.row_id === id).map(e => e.rule);
const lineRules = (res, line) => res.errors.filter(e => e.line === line && e.rule !== "R05-coverage").map(e => e.rule);
const nonCoverage = res => res.errors.filter(e => e.rule !== "R05-coverage");
const add = (r, t) => { r.deep_points[1] = r.deep_points[1] + " " + t; };
const B = "birthday.thai.day.2.love.na";
function tmp() { return fs.mkdtempSync(path.join(os.tmpdir(), "deep-s42d-")); }
const jsonl = rows => rows.map(r => JSON.stringify(r)).join("\n") + "\n";
const runTool = args => spawnSync(process.execPath, [TOOL, ...args], { encoding: "utf8", timeout: 120000 });
const TH = s => s.replace(/[0-9]/g, c => String.fromCharCode(0x0E50 + Number(c)));

/** one TH birthday set with t appended to B's second deep point @returns {Promise<{res: any, rules: string[]}>} */
async function inSet(t) {
  const d = await D(), rows = birthdaySet();
  add(rows.find(x => x.row_id === B), t);
  const res = d.validate(wrap(rows));
  return { res, rules: rulesOf(res, B) };
}

// real leaks seen in content/deep batch 2 (shapes only) and the other shapes of entry 169
const TH_LEAKS = [
  ["file + line", "ตามที่ระบุใน horoscope-kb.js บรรทัด 90"],
  ["index expression", "ชื่อวันตรงกับ days[5] ของรายการ"],
  ["bare bracket index", "ดูลำดับ [3] ในรายการ"],
  ["line, ที่ form", "ตามบรรทัดที่ 12 ของรายการ"],
  ["line in Thai digits", "ตามบรรทัด " + TH("90") + " ของรายการ"],
  ["line, English", "ตาม line 90 ของรายการ"],
  ["json file", "ข้อมูลจาก deep.json ชุดเดิม"],
  ["markdown file", "ตามบันทึกใน NOTES.md ชุดเดิม"],
  ["jsonl file", "ตามแถวใน palm-all.jsonl ชุดเดิม"],
  ["mjs file", "ตามเครื่องมือ deep-import.mjs ชุดเดิม"],
  ["html file", "ตามหน้า tarot.html ชุดเดิม"],
  ["path", "ตามโฟลเดอร์ content/deep/palm ชุดเดิม"]
];
const TH_WORDS = [["ดัชนี", "ผูกดัชนีเจ็ดกับชื่อวันพุธกลางคืน"], ["อาร์เรย์", "กำหนดวันศุกร์ตามอาร์เรย์ของวัน"], ["รีโป", "ใช้ป้ายชื่อเต็มตามคลังของรีโป"],
  ["คลังความรู้", "ยึดลำดับสัตว์ในคลังความรู้ของระบบ"]];

test("H1 real leak shapes in TH rows are R14-devnote (and the row is rejected)", async () => {
  for (const [name, t] of TH_LEAKS.concat(TH_WORDS)) {
    const { res, rules } = await inSet(t);
    assert.ok(rules.includes(R), name + ": " + JSON.stringify(rules));
    assert.ok(!res.accepted.some(x => x.row_id === B), name + ": rejected");
    assert.equal(nonCoverage(res).filter(e => e.row_id !== B).length, 0, name + ": other rows untouched");
  }
  // Thai dev words carry no Latin letter: R10-latin cannot see them, R14 does
  for (const [name, t] of TH_WORDS) {
    const { rules } = await inSet(t);
    assert.ok(!rules.includes("R10-latin"), name);
    assert.ok(rules.includes(R), name);
  }
});

test("H2 Latin dev words in TH rows are R14-devnote", async () => {
  for (const w of ["repo", "repository", "index", "KB", "kb", "json", "JSON", "schema", "TODO", "TBD", "FIXME"]) {
    const { rules } = await inSet("ดูเพิ่มที่ " + w + " ก่อน");
    assert.ok(rules.includes(R), w + ": " + JSON.stringify(rules));
  }
});

test("H3 every user-facing field is checked (why, deep point, time hint, action, hook, item_th)", async () => {
  const d = await D();
  const leak = "ตาม horoscope-kb.js บรรทัด 90";
  const set = {
    why: r => { r.why += " " + leak; },
    deep0: r => { r.deep_points[0] += " " + leak; },
    deep3: r => { r.deep_points[3] += " " + leak; },
    time: r => { r.time_hint += " ดัชนี"; },
    action0: r => { r.actions[0] += " days[5]"; },
    action1: r => { r.actions[1] += " รีโป"; },
    hook0: r => { r.question_hooks[0] += " ดัชนี"; },
    hook1: r => { r.question_hooks[1] += " [3]"; },
    item_th: r => { r.item_th = "เกิดวันอังคาร ดัชนี"; }
  };
  for (const [name, f] of Object.entries(set)) {
    const rows = birthdaySet(), r = rows.find(x => x.row_id === B);
    f(r);
    const res = d.validate(wrap(rows));
    assert.ok(rulesOf(res, B).includes(R), name + ": " + JSON.stringify(rulesOf(res, B)));
    assert.ok(!res.accepted.some(x => x.row_id === B), name);
  }
  // a clean item_th passes
  const rows = birthdaySet(), r = rows.find(x => x.row_id === B);
  r.item_th = "เกิดวันอังคาร";
  assert.deepEqual(rulesOf(d.validate(wrap(rows)), B), []);
});

test("H4 EN / ZH rows: file names, paths, [digits], line numbers and repo/TODO words are R14-devnote", async () => {
  const d = await D();
  const one = r => lineRules(d.validate(wrap([r])), 1);
  for (const lang of ["en", "zh"]) assert.deepEqual(one(row("birthday", "thai.day.2", "love", "na", lang)), [], lang + " baseline");
  const en = ["see horoscope-kb.js for this", "taken from days[5] of the list", "item [3] of the list", "as noted on line 90 above",
    "as noted at lines 12-14 above", "kept in the repo for now", "kept in the repository for now", "TODO rewrite this point",
    "TBD after review", "FIXME later", "read from the JSON data", "stored under content/deep/palm today", "listed in NOTES.md today",
    "ดัชนี", "รีโป"];
  for (const t of en) {
    const r = row("birthday", "thai.day.2", "love", "na", "en");
    add(r, t);
    assert.ok(one(r).includes(R), "en: " + t + ": " + JSON.stringify(one(r)));
  }
  const zh = ["见 horoscope-kb.js 文件", "来自 days[5] 列表", "见第12行", "见 [3] 项", "存放于 content/deep/palm 目录", "TODO 稍后", "见 repo 说明"];
  for (const t of zh) {
    const r = row("birthday", "thai.day.2", "love", "na", "zh");
    add(r, t);
    assert.ok(one(r).includes(R), "zh: " + t + ": " + JSON.stringify(one(r)));
  }
  // ordinary English stays clean
  const ok = ["point your index finger toward the goal", "the index of a good book helps you find a page", "you and/or a friend",
    "the life line runs long and steady", "write one line a day in a notebook", "read it line by line", "a story on every line"];
  for (const t of ok) {
    const r = row("birthday", "thai.day.2", "love", "na", "en");
    add(r, t);
    assert.deepEqual(one(r), [], "en ordinary: " + t);
  }
});

test("H5 false-positive guards: ordinary Thai, qid hooks and the benign sets pass with no error", async () => {
  const d = await D();
  const ok = ["เขียนสรุปหนึ่งบรรทัดก่อนนอน", "จดสามบรรทัดว่าอะไรใช้พลัง", "เขียน 3 บรรทัด ก่อนพัก", "ยึดบรรทัดฐานของตัวเอง",
    "จัดไฟล์งานให้เป็นระเบียบ", "อ่านทีละบรรทัดอย่างช้า ๆ", "ใช้เวลา 15 นาที ทุกเช้า", "วางรายการสามข้อ (เรียงตามลำดับ)"];
  for (const t of ok) {
    const { res, rules } = await inSet(t);
    assert.deepEqual(rules, [], t + ": " + JSON.stringify(rules));
    assert.equal(res.accepted.length, 56, t);
  }
  // qid-shaped hooks are not dev notes
  const rows = birthdaySet();
  rows.forEach((r, i) => { r.question_hooks = ["birthday.love_q" + (i % 9), "birthday.work_q" + (i % 7)]; });
  const q = d.validate(wrap(rows));
  assert.ok(!q.errors.some(e => e.rule === R), JSON.stringify(q.errors.filter(e => e.rule === R).slice(0, 3)));
  // the plain synthetic sets (TH, EN, ZH) have no error at all
  for (const lang of ["th", "en", "zh"]) {
    const set = [0, 1, 2, 3, 4, 5, 6, 7].flatMap(x => AREAS.map(a => row("birthday", "thai.day." + x, a, "na", lang)));
    const res = d.validate(wrap(set));
    assert.deepEqual(res.errors, [], lang);
    assert.equal(res.accepted.length, 56, lang);
  }
});

test("H6 the report names rule ids and row ids only, never the leaked text", () => {
  const dir = tmp(), rows = birthdaySet();
  const leaks = ["ตาม horoscope-kb.js บรรทัด 90", "ชื่อวันตรงกับ days[5] ของรายการ", "ใช้ป้ายชื่อเต็มตามคลังของรีโป", "ผูกดัชนีเจ็ดกับชื่อวัน"];
  const hit = [3, 17, 29, 44];
  hit.forEach((k, i) => add(rows[k], leaks[i]));
  const en = row("birthday", "thai.day.2", "love", "na", "en");
  add(en, "kept in the repo at line 90");
  fs.writeFileSync(path.join(dir, "birth-all.jsonl"), jsonl(rows.concat([en])));
  for (const args of [["--in", dir], ["--in", dir, "--json"], ["--in", dir, "--strict"]]) {
    const o = runTool(args), out = o.stdout + o.stderr;
    assert.equal(o.status, 1, args.join(" "));
    assert.match(out, /R14-devnote/);
    for (const k of hit) assert.ok(out.includes(rows[k].row_id), rows[k].row_id);
    assert.ok(out.includes(en.row_id));
    for (const t of ["horoscope-kb", "days[", "รีโป", "ดัชนี", "บรรทัด", "line 90", "kept in the repo"]) assert.ok(!out.includes(t), "row text in the report: " + t);
    for (const r of rows.concat([en])) for (const t of [r.why, ...r.deep_points, r.time_hint, ...r.actions, ...r.question_hooks]) assert.ok(!out.includes(t));
  }
});
