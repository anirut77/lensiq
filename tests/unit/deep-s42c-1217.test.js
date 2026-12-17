"use strict";
// tests/unit/deep-s42c-1217.test.js — slot S42c: importer gaps of tools/deep-import.mjs (parked item 139 N1-N5, batch 2 report).
// Written and locked BEFORE the code (~/LENSIQ-field/evals/deep-s42c-1217/). Unit tests only. The S42a test
// (tests/unit/deep-s42a-1217.test.js) stays as locked; nothing here loosens it. deep/ is not re-imported in this slot.
//   G1 N1  phone shapes written in Thai digits (๐-๙), alone or mixed with 0-9, are rejected like ASCII ones (R10-phone), with
//          the separator / length rule of backend/src/beta-feedback.js scrubContact; a Thai-digit run of 6+ is R10-digits
//   G2 N2  foreign script: an EN row may hold Latin only (no Thai, Han, ...), a ZH row Han + Latin only (no Thai, Cyrillic,
//          Hangul, ...): R13-foreign. A TH row holding another script (Han, Cyrillic, Arabic, Hebrew, Hangul, kana) is counted
//          as warning W13-foreign by default and rejected (R13-foreign) with the strict switch: the committed deep/ holds 10 such
//          TH rows and the locked S42a D11 requires every committed row to pass, so the default cannot reject them until the
//          next re-import. item_th (a Thai label) is not part of the script check.
//   G3 N3  "__proto__" / "constructor" / "prototype" (and other Object.prototype names) as system, item_id, row_id, area,
//          orientation, lang, status, a JSON key or a file name never crash the importer: the row is rejected, the others pass,
//          nothing is polluted
//   G4 N4  item_th: required with the strict switch (R02-item_th), counted as warning W02-item_th by default (the locked S42a
//          D2/D3 rows carry no item_th and must pass)
//   G5 N5  coverage per system: tarot / birthday / zodiac keep all 7 areas; palm / face are delivered as "overview" plus two
//          other areas chosen per item (content/deep batch 2: the two others differ between items), so an item needs
//          "overview" and 3 distinct areas of the 7; missing keys name <system>.<id>.overview... or <system>.<id>.any<k>...
//   G6 N5  status is never trusted from the input: every accepted row leaves validate() as "draft" (the input object is not
//          changed), a row that claimed expert / approved is counted as warning W04-status; written files hold draft only
//   G7     the report (text and --json) still names rule ids and row ids only, never row text, for the new rules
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
function tmp() { return fs.mkdtempSync(path.join(os.tmpdir(), "deep-s42c-")); }
const jsonl = rows => rows.map(r => JSON.stringify(r)).join("\n") + "\n";
const runTool = args => spawnSync(process.execPath, [TOOL, ...args], { encoding: "utf8", timeout: 120000 });

// digit runs are assembled at run time so this file never holds a phone-shaped literal (pii-scan --range)
const rep = (c, n) => String(c).repeat(n);
const TH = s => s.replace(/[0-9]/g, c => String.fromCharCode(0x0E50 + Number(c)));
const SHAPES = () => [
  ["thai dashes", TH(["0", "8", "1"].join("") + "-" + rep(2, 3) + "-" + rep(3, 4))],
  ["thai spaces", TH(["0", "9"].join("") + rep(4, 1) + " " + rep(5, 3) + " " + rep(6, 4))],
  ["thai dots", TH(["0", "6"].join("") + rep(1, 1) + "." + rep(7, 3) + "." + rep(8, 4))],
  ["thai parenthesis", TH("(" + ["0", "2"].join("") + ") " + rep(4, 3) + " " + rep(9, 4))],
  ["thai country code", TH("+" + rep(6, 2) + " " + rep(8, 1) + rep(1, 1) + " " + rep(2, 3) + " " + rep(5, 4))],
  ["thai no separator", TH(["0", "8"].join("") + rep(9, 8))],
  ["mixed thai and ascii", TH(["0", "8", "1"].join("")) + "-" + rep(2, 3) + "-" + TH(rep(3, 4))]
];

test("G1 N1 phone shapes in Thai digits are rejected like ASCII ones (scrubContact's rule)", async () => {
  const d = await D();
  const { scrubContact } = await import(pathToFileURL(path.join(ROOT, "backend", "src", "beta-feedback.js")).href);
  for (const [name, s] of SHAPES()) {
    assert.notEqual(scrubContact("x " + s + " x"), "x " + s + " x", name + ": the server scrub removes this shape");
    const rows = birthdaySet(), r = rows.find(x => x.row_id === B);
    add(r, "จดไว้ " + s);
    const res = d.validate(wrap(rows));
    assert.ok(rulesOf(res, B).includes("R10-phone"), name + ": " + JSON.stringify(rulesOf(res, B)));
    assert.ok(!res.accepted.some(x => x.row_id === B), name + ": rejected");
    assert.equal(nonCoverage(res).filter(e => e.row_id !== B).length, 0, name + ": other rows untouched");
  }
  // a Thai-digit run of 6+ without phone separators is R10-digits like an ASCII one
  let rows = birthdaySet(), r = rows.find(x => x.row_id === B);
  add(r, "รหัส " + TH(rep(1, 3) + rep(2, 3)));
  assert.ok(rulesOf(d.validate(wrap(rows)), B).includes("R10-digits"));
  // a small Thai number is fine
  rows = birthdaySet(); r = rows.find(x => x.row_id === B);
  add(r, "ใช้เวลา " + TH("3") + " วัน และอีก " + TH("12") + " นาที");
  const ok = d.validate(wrap(rows));
  assert.deepEqual(rulesOf(ok, B), []);
  assert.equal(ok.accepted.length, 56);
});

const FOREIGN = { han: "分钟", cyrillic: "план", arabic: "خطة", hebrew: "תכנית", hangul: "계획", kana: "けいかく" };

test("G2 N2 foreign script: EN rows Latin only, ZH rows Han + Latin only (R13-foreign)", async () => {
  const d = await D();
  const one = (r, opts) => d.validate(wrap([r]), opts);
  // clean EN and ZH rows pass every row rule
  for (const lang of ["en", "zh"]) {
    const r = row("birthday", "thai.day.2", "love", "na", lang);
    assert.deepEqual(lineRules(one(r), 1), [], lang + " baseline");
  }
  const cases = [["en", "ทบทวน"], ["en", FOREIGN.han], ["en", TH("3")], ["en", FOREIGN.cyrillic], ["en", FOREIGN.hangul],
    ["zh", "ทบทวน"], ["zh", TH("3")], ["zh", FOREIGN.cyrillic], ["zh", FOREIGN.arabic], ["zh", FOREIGN.hangul], ["zh", FOREIGN.hebrew]];
  for (const [lang, t] of cases) {
    const r = row("birthday", "thai.day.2", "love", "na", lang);
    add(r, t);
    const res = one(r);
    assert.ok(lineRules(res, 1).includes("R13-foreign"), lang + " + " + t + ": " + JSON.stringify(lineRules(res, 1)));
    assert.equal(res.accepted.length, 0);
  }
  // ZH may keep an allowed card name in Latin; EN may keep Thai only in item_th (the Thai label)
  const z = row("tarot", "m00", "love", "upright", "zh");
  add(z, "Fool");
  assert.ok(!lineRules(one(z), 1).includes("R13-foreign"));
  const e = row("birthday", "thai.day.4", "love", "na", "en");
  e.item_th = "เกิดวันพฤหัสบดี";
  assert.deepEqual(lineRules(one(e), 1), []);
});

test("G2 N2 foreign script in TH rows: warning by default, rejected with the strict switch", async () => {
  const d = await D();
  for (const [name, t] of Object.entries(FOREIGN)) {
    const rows = birthdaySet(), r = rows.find(x => x.row_id === B);
    add(r, t);
    const lax = d.validate(wrap(rows));
    assert.deepEqual(nonCoverage(lax), [], name + ": default keeps the row (committed deep/ holds such rows; S42a D11)");
    assert.equal(lax.warnings["W13-foreign"], 1, name + ": counted");
    const strict = d.validate(wrap(rows), { strict: true });
    const rr = rulesOf(strict, B);
    assert.ok(rr.includes("R13-foreign"), name + ": " + JSON.stringify(rr));
    assert.ok(!strict.accepted.some(x => x.row_id === B), name + ": rejected");
  }
  // Thai text with Thai digits and an allowed Latin card name is not foreign
  const rows = [row("tarot", "m00", "love", "upright")];
  add(rows[0], "Fool " + TH("3") + " ข้อ");
  const s = d.validate(wrap(rows), { strict: true });
  assert.ok(!lineRules(s, 1).includes("R13-foreign"));
  assert.ok(!(s.warnings["W13-foreign"] > 0));
  // the CLI switch
  const dir = tmp(), bd = birthdaySet();
  add(bd[10], FOREIGN.cyrillic);
  fs.writeFileSync(path.join(dir, "birth-all.jsonl"), jsonl(bd));
  const lax = runTool(["--in", dir]);
  assert.equal(lax.status, 0, lax.stdout + lax.stderr);
  assert.match(lax.stdout, /warning W13-foreign: 1/);
  const st = runTool(["--in", dir, "--strict"]);
  assert.equal(st.status, 1, st.stdout + st.stderr);
  assert.match(st.stdout, /R13-foreign/);
});

const PROTO = ["__proto__", "constructor", "prototype", "toString", "hasOwnProperty", "valueOf"];

test("G3 N3 Object.prototype names never crash the importer: the row is rejected, the others pass", async () => {
  const d = await D(), palmId = d.loadKB().palm.ids[0];
  const protoKeys = () => Object.getOwnPropertyNames(Object.prototype).sort();
  const before = protoKeys();
  const bad = [];
  // palm rows, so no bad row shares a key or a text with the 56 good birthday rows
  const mk = (field, v, rule) => { const r = row("palm", palmId, "overview"); r[field] = v; bad.push([r, rule, field + "=" + v]); };
  for (const p of PROTO) {
    mk("system", p, "R02-system");
    mk("item_id", p, "R02-item");
    mk("row_id", p, "R04-row_id");
    mk("area", p, "R03-area");
    mk("orientation", p, "R03-orient");
    mk("lang", p, "R04-lang");
    mk("status", p, "R04-status");
  }
  for (const [r, rule, name] of bad) {
    let res;
    assert.doesNotThrow(() => { res = d.validate(wrap([r])); }, name);
    assert.ok(lineRules(res, 1).includes(rule), name + ": " + JSON.stringify(lineRules(res, 1)));
    assert.equal(res.accepted.length, 0, name);
  }
  const good = birthdaySet();
  let all;
  assert.doesNotThrow(() => { all = d.validate(wrap(good.concat(bad.map(b => b[0])))); });
  assert.equal(all.accepted.length, 56);
  for (let i = 0; i < bad.length; i++) assert.ok(lineRules(all, 57 + i).length > 0, bad[i][2] + " rejected in a full set");
  assert.doesNotThrow(() => d.build(all.accepted, { rejected: d.rejectedOf(all), missing: all.missing }));
  // a JSON line with an own "__proto__" key is an extra field
  const own = JSON.stringify(row("birthday", "thai.day.2", "love")).replace(/^\{/, '{"__proto__":{"polluted":1},');
  const p = d.parseJsonl(own + "\n", "x.jsonl");
  assert.equal(p.rows.length, 1);
  assert.ok(lineRules(d.validate(p.rows), 1).includes("R01-field"));
  // through the CLI, with prototype names as file names too: exit 1 (errors), no crash, the good rows written
  const dir = tmp(), out = path.join(tmp(), "deep");
  fs.writeFileSync(path.join(dir, "prototype.jsonl"), jsonl(good)); // ("_*" files are never read)
  fs.writeFileSync(path.join(dir, "constructor.jsonl"), jsonl(bad.map(b => b[0])) + own + "\n");
  const o = runTool(["--in", dir, "--out", out, "--partial"]);
  assert.equal(o.status, 1, o.stdout + o.stderr);
  assert.doesNotMatch(o.stdout + o.stderr, /TypeError|ReferenceError|\n\s+at /);
  assert.match(o.stdout, /prototype\.jsonl: 56 rows, 56 accepted, 0 rejected/);
  assert.equal(JSON.parse(fs.readFileSync(path.join(out, "manifest.json"), "utf8")).totals.rows, 56);
  const j = runTool(["--in", dir, "--json"]);
  assert.equal(j.status, 1);
  assert.equal(JSON.parse(j.stdout).accepted, 56);
  // in process too: nothing leaks into Object.prototype
  const logs = [];
  const r = d.run(["--in", dir, "--json"], x => logs.push(x));
  assert.equal(r.code, 1);
  assert.deepEqual(protoKeys(), before);
  assert.equal(({}).polluted, undefined);
});

/** item_th of birthday day i that passes the S42a label rule */
function itemTh(i) {
  const HK = require(path.join(ROOT, "horoscope-kb.js"));
  return "เกิดวัน" + HK.weekdayNames[i === 7 ? 3 : i] + (i === 7 ? "กลางคืน" : "");
}

test("G4 N4 item_th: required with the strict switch, a counted warning by default", async () => {
  const d = await D();
  const lax = d.validate(wrap(birthdaySet()));
  assert.deepEqual(lax.errors, []);
  assert.equal(lax.warnings["W02-item_th"], 56);
  const strict = d.validate(wrap(birthdaySet()), { strict: true });
  assert.equal(strict.accepted.length, 0);
  for (const r of birthdaySet()) assert.ok(rulesOf(strict, r.row_id).includes("R02-item_th"), r.row_id);
  const labelled = birthdaySet().map(r => ({ ...r, item_th: itemTh(Number(r.item_id.split(".")[2])) }));
  const ok = d.validate(wrap(labelled), { strict: true });
  assert.deepEqual(ok.errors, []);
  assert.equal(ok.accepted.length, 56);
  assert.ok(!(ok.warnings["W02-item_th"] > 0));
  // palm / face have no label table: any non-empty item_th satisfies the switch
  const kb = d.loadKB(), palm = row("palm", kb.palm.ids[0], "overview");
  assert.ok(lineRules(d.validate(wrap([palm]), { strict: true }), 1).includes("R02-item_th"));
  palm.item_th = "เส้นลายมือ";
  assert.deepEqual(lineRules(d.validate(wrap([palm]), { strict: true }), 1), []);
  // the CLI switch
  const dir = tmp();
  fs.writeFileSync(path.join(dir, "birth-all.jsonl"), jsonl(birthdaySet()));
  assert.equal(runTool(["--in", dir]).status, 0);
  const o = runTool(["--in", dir, "--strict"]);
  assert.equal(o.status, 1);
  assert.match(o.stdout, /error R02-item_th: 56/);
});

/** palm / face rows: overview + two other areas per item, chosen per item like the delivered batch */
const OTHER = AREAS.slice(1);
const pickSet = (system, ids) => ids.flatMap((id, i) => ["overview", OTHER[i % 6], OTHER[(i + 1 + (i >> 1) % 5) % 6]].map(a => row(system, id, a)));

test("G5 N5 coverage per system: palm / face need overview + 3 distinct areas per item; the others keep 7", async () => {
  const d = await D(), kb = d.loadKB();
  for (const system of ["palm", "face"]) {
    const ids = kb[system].ids;
    const rows = pickSet(system, ids);
    assert.equal(rows.length, ids.length * 3);
    const full = d.validate(wrap(rows));
    assert.deepEqual(nonCoverage(full), [], system);
    assert.deepEqual(full.missing, [], system + ": three areas per item is complete");
    assert.equal(full.accepted.length, rows.length);
    const id = ids[5], mine = rows.filter(r => r.item_id === id);
    // one of the two others gone
    let res = d.validate(wrap(rows.filter(r => r !== mine[2])));
    assert.deepEqual(res.missing, [system + "." + id + ".any2.na.th"]);
    assert.deepEqual(res.errors.map(e => [e.rule, e.row_id]), [["R05-coverage", system + "." + id + ".any2.na.th"]]);
    // overview gone
    res = d.validate(wrap(rows.filter(r => r !== mine[0])));
    assert.deepEqual(res.missing, [system + "." + id + ".overview.na.th"]);
    // the whole item gone
    res = d.validate(wrap(rows.filter(r => r.item_id !== id)));
    assert.deepEqual(res.missing, ["overview", "any1", "any2"].map(k => system + "." + id + "." + k + ".na.th"));
    // a fourth area is fine; an area outside the 7 does not count
    res = d.validate(wrap(rows.concat([row(system, id, mine[1].area === "study" ? "family" : "study")])));
    assert.deepEqual(res.missing, []);
    const social = row(system, id, "social");
    res = d.validate(wrap(rows.filter(r => r !== mine[2]).concat([social])));
    assert.ok(rulesOf(res, social.row_id).includes("R03-area"));
    assert.deepEqual(res.missing, [system + "." + id + ".any2.na.th"]);
  }
  // tarot / birthday / zodiac keep all seven areas
  const z = kb.zodiac.ids.flatMap(id => AREAS.map(a => row("zodiac", id, a)));
  assert.deepEqual(d.validate(wrap(z)).errors, []);
  const zres = d.validate(wrap(z.filter(r => r.row_id !== "zodiac.animal.7.study.na")));
  assert.deepEqual(zres.missing, ["zodiac.animal.7.study.na.th"]);
  const b3 = birthdaySet().filter(r => !(r.item_id === "thai.day.1" && ["family", "wellbeing", "study", "money"].includes(r.area)));
  assert.equal(d.validate(wrap(b3)).missing.length, 4, "birthday is not on the 3-area rule");
});

test("G6 N5 status is assigned by the importer (draft), never taken from the input", async () => {
  const d = await D();
  const rows = birthdaySet();
  rows[3].status = "approved";
  rows[20].status = "expert";
  rows[40].status = "approved";
  const res = d.validate(wrap(rows));
  assert.deepEqual(res.errors, []);
  assert.equal(res.accepted.length, 56);
  assert.ok(res.accepted.every(r => r.status === "draft"));
  assert.equal(res.warnings["W04-status"], 3);
  assert.equal(rows[3].status, "approved", "the input object is not changed");
  const files = d.build(res.accepted);
  const man = JSON.parse(files.get("manifest.json").toString("utf8"));
  assert.deepEqual(man.totals.status, { draft: 56 });
  // through the CLI
  const dir = tmp(), out = path.join(tmp(), "deep");
  fs.writeFileSync(path.join(dir, "birth-all.jsonl"), jsonl(rows));
  const o = runTool(["--in", dir, "--out", out]);
  assert.equal(o.status, 0, o.stdout + o.stderr);
  assert.match(o.stdout, /warning W04-status: 3/);
  const m = JSON.parse(fs.readFileSync(path.join(out, "manifest.json"), "utf8"));
  assert.deepEqual(m.totals.status, { draft: 56 });
  for (const a of AREAS) assert.doesNotMatch(fs.readFileSync(path.join(out, "birthday", "th", a + ".json"), "utf8"), /"status":"(approved|expert)"/);
});

test("G7 the report names rule ids and row ids only for the new rules (never row text)", () => {
  const dir = tmp(), rows = birthdaySet();
  const [, phone] = SHAPES()[0];
  add(rows[2], "จดไว้ " + phone);
  add(rows[9], FOREIGN.hangul);
  add(rows[30], FOREIGN.han);
  const en = row("birthday", "thai.day.2", "love", "na", "en");
  add(en, "ทบทวนตะเกียง");
  fs.writeFileSync(path.join(dir, "birth-all.jsonl"), jsonl(rows.concat([en])));
  for (const args of [["--in", dir], ["--in", dir, "--json"], ["--in", dir, "--strict"], ["--in", dir, "--strict", "--json"]]) {
    const o = runTool(args), out = o.stdout + o.stderr;
    assert.equal(o.status, 1, args.join(" "));
    assert.match(out, /R10-phone/);
    assert.match(out, /R13-foreign/);
    assert.ok(out.includes(rows[2].row_id) && out.includes(en.row_id));
    if (args.includes("--strict")) assert.ok(out.includes(rows[9].row_id) && out.includes(rows[30].row_id));
    assert.ok(!out.includes(phone) && !/[๐-๙]/.test(out), "digits of a row in the report");
    for (const t of Object.values(FOREIGN).concat(["ทบทวนตะเกียง"])) assert.ok(!out.includes(t), "row text in the report");
    for (const r of rows.concat([en])) for (const t of [r.why, ...r.deep_points, r.time_hint, ...r.actions, ...r.question_hooks]) assert.ok(!out.includes(t));
  }
});
