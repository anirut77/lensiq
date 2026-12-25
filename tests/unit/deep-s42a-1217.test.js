"use strict";
// tests/unit/deep-s42a-1217.test.js — slot S42a (owner inbox entries 162-165): the deep reading library data pipeline.
// Written and locked BEFORE the code (~/LENSIQ-field/evals/deep-s42a-1217/). Unit tests only (no new e2e file).
// Part A only: tools/deep-import.mjs (validator + importer of the Codex JSONL drafts) and the generated deep/ folder.
// No page, HTML, nav.js, sw.js or config change; page wiring (fortune-deep.js, the beta switch) is slot S42b.
//   D1  the tool is pure Node: only node: built-ins and ./pii-scan.mjs, no network, no child process
//   D2  item ids come from the real KBs (tarot-kb.js, horoscope-kb.js days, zodiac-kb.js, palm-kb.js / faceread-kb.js interp)
//   D3  a complete synthetic set passes with zero errors; a partial set reports exactly the missing keys (R05)
//   D4  each rule of the 15-point checklist (ux/DEPTH-AUDIT.md §5) rejects a synthetic bad row with its rule id
//   D5  duplicate rules: exact / near across items (the later row in KB order), inside a row, a copy of the KB's own text
//   D6  the report names row ids and rule ids only (never row text); "_*" files and sub-folders are never read
//   D7  writing: nothing on error without --partial; --partial writes the passing rows; re-runs are byte-identical; stale
//       files are removed; a folder the importer did not write is refused
//   D8  determinism: input order does not change the errors or the bytes
//   D9  never split by item: one file per system x language x area (+ index.json, manifest.json)
//   D10 the committed deep/ folder matches its manifest and index (bytes, sha256, rows, status mix)
//   D11 the committed rows re-validate against the real KBs and rebuild byte for byte (re-runnable importer)
//   D12 size and personal data: each area file <= 150 KB gzip, no pii-scan finding, no phone-shaped digits
//   D13 never loaded eagerly: sw.js caches vendor/ only; no page, nav.js or lensiq-config.js names deep/
//   D14 commits that touch the importer or deep/ change no page, HTML, nav.js, sw.js, config, CI, e2e or i18n file
// RE-LOCK relock5 (2026-12-22, slot S54 deep-s54-1222 on main c7a87d05, OWNER APPROVED owner entry 198 (parked 172, 2026-12-22): feng shui deep
//   system 18, Thai only; caps: feng shui files 1.5 MB / 250 KiB gzip, others unchanged, total 32 MiB; ~/LENSIQ-field/evals/deep-s42a-1217/relock5/):
//   D9 FILE_RE names eighteen systems (fengshui after compatn); D12 per-file cap split: deep/fengshui/ files 1.5 MB raw / 250 KiB gzip, every other
//   file 600 KiB / 150 KiB as before.
// RE-LOCK relock6 (2026-12-26, lane C deep-bazi-th-1226, branch integ-deep-bazi-th-1226 on main 13ada87e, owner inbox 216;
//   ~/LENSIQ-field/evals/deep-s42a-1217/relock6/):
//   the pinned system lists, counts, row totals, digests and importer sha follow the import of the 154 Thai BaZi rows (system 19, Thai only): rows 18502
//   -> 18656, rows bytes 32336759 -> 32669791 (deep/ files 32789188 bytes, cap 33554432 unchanged); every row of main byte-identical; the importer changed
//   only by the bazi entries (sha 8d547db1 -> bd217845). Exact values stay exact values; no regex, cap or rule changed; nothing loosened. The change
//   itself is locked in tests/unit/deep-bazi-th-1226.test.js. No row text. D9 FILE_RE names nineteen systems (bazi after fengshui).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const zlib = require("node:zlib");
const crypto = require("node:crypto");
const { spawnSync, execFileSync } = require("node:child_process");
const { pathToFileURL } = require("node:url");

const ROOT = path.join(__dirname, "..", "..");
const TOOL = path.join(ROOT, "tools", "deep-import.mjs");
const DEEP = path.join(ROOT, "deep");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const D = () => import(pathToFileURL(TOOL).href);
const AREAS = ["overview", "love", "work", "money", "wellbeing", "family", "study"];

/* ---------------- synthetic rows (benign Thai word salad, deterministic) ---------------- */
const WORDS = ("วางแผน ทบทวน จังหวะ ความตั้งใจ บันทึก สังเกต เป้าหมาย เพื่อนร่วมทาง มุมมอง ข้อตกลง เวลาว่าง สมาธิ หนังสือ บทสนทนา " +
  "ความชัดเจน คำถาม รายการ ลำดับ เรียบง่าย สม่ำเสมอ อบอุ่น เปิดใจ ตารางเวลา ห้องทำงาน แผนสำรอง ความถนัด การฝึก ต้นไม้ ทางเดิน " +
  "ดนตรี ภาพวาด ครอบครัว น้ำใจ รอยยิ้ม กาแฟ ระเบียง สายลม ทะเล ภูเขา ตะเกียง แสงเช้า สมุด ปากกา กระเป๋า จักรยาน สวนหลังบ้าน " +
  "ขนมปัง ผ้าห่ม หน้าต่าง ประตูไม้ ก้อนเมฆ ดวงดาว นาฬิกา บ้านเกิด ชุมชน ห้องสมุด ลานกว้าง ตลาดเช้า สะพาน เรือใบ หมอนอิง").split(" ");
function rng(seed) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return () => { h = (h + 0x6d2b79f5) >>> 0; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function salad(seed, min) {
  const r = rng(seed), out = [];
  while ([...out.join(" ")].length < min) out.push(WORDS[Math.floor(r() * WORDS.length)]);
  return out.join(" ");
}
function row(system, item, area, orientation = "na", lang = "th") {
  const id = [system, item, area, orientation].join("."), s = id + "|" + lang + "|";
  return {
    system, item_id: item, area, orientation, lang, row_id: id, status: "draft",
    why: salad(s + "why", 60), deep_points: [0, 1, 2, 3].map(i => salad(s + "dp" + i, 70)), time_hint: salad(s + "time", 30),
    actions: [0, 1].map(i => salad(s + "act" + i, 35)), question_hooks: [0, 1].map(i => salad(s + "hook" + i, 25))
  };
}
const birthdaySet = () => [0, 1, 2, 3, 4, 5, 6, 7].flatMap(d => AREAS.map(a => row("birthday", "thai.day." + d, a)));
const tarotCard = id => AREAS.flatMap(a => ["upright", "reversed"].map(o => row("tarot", id, a, o)));
const wrap = rows => rows.map((r, i) => ({ row: r, file: "syn.jsonl", line: i + 1 }));
const rulesOf = (res, id) => res.errors.filter(e => e.row_id === id).map(e => e.rule);
const nonCoverage = res => res.errors.filter(e => e.rule !== "R05-coverage");
// personal-data shaped strings are assembled at run time so this file never holds one (pii-scan --range)
const PHONE = ["0", "8", "1"].join("") + "-" + "2".repeat(3) + "-" + "3".repeat(4);
const SIX = ["1", "2", "3", "4", "5", "6"].join("");
const MAIL = "x" + "@" + "example" + ".org";

test("D1 the tool is pure Node (built-ins and ./pii-scan.mjs only, no network, no child process)", () => {
  const src = fs.readFileSync(TOOL, "utf8");
  const imports = [...src.matchAll(/^import\s[^;]*?from\s+"([^"]+)"/gm)].map(m => m[1]);
  assert.ok(imports.length >= 3, "imports found");
  for (const m of imports) assert.ok(/^node:(crypto|fs|module|path|url|zlib)$/.test(m) || m === "./pii-scan.mjs", "import " + m);
  assert.doesNotMatch(src, /\bfetch\(|node:(https?|net|tls|dgram|child_process)|XMLHttpRequest|WebSocket/);
});

test("D2 item ids are validated against the real KBs", async () => {
  const d = await D(), kb = d.loadKB();
  const T = require(path.join(ROOT, "tarot-kb.js")), HK = require(path.join(ROOT, "horoscope-kb.js")), Z = require(path.join(ROOT, "zodiac-kb.js"));
  const P = require(path.join(ROOT, "palm-kb.js")), F = require(path.join(ROOT, "faceread-kb.js"));
  assert.deepEqual(kb.tarot.ids, T.cards.map(c => c.id));
  assert.equal(kb.tarot.ids.length, 78);
  assert.deepEqual(kb.birthday.ids, HK.days.map((_, i) => "thai.day." + i));
  assert.deepEqual(kb.birthday.ids, ["thai.day.0", "thai.day.1", "thai.day.2", "thai.day.3", "thai.day.4", "thai.day.5", "thai.day.6", "thai.day.7"]);
  assert.deepEqual(kb.zodiac.ids, Z.ANIMALS.map((_, i) => "animal." + i));
  assert.equal(kb.zodiac.ids.length, 12);
  assert.deepEqual(kb.palm.ids, Object.keys(P.interp));
  assert.deepEqual(kb.face.ids, Object.keys(F.interp));
  const palmId = Object.keys(P.interp)[0], faceId = Object.keys(F.interp)[0];
  const ok = [row("tarot", "m00", "love", "upright"), row("birthday", "thai.day.0", "love"), row("zodiac", "animal.11", "love"),
    row("palm", palmId, "love"), row("face", faceId, "love")];
  const bad = [row("tarot", "m22", "love", "upright"), row("birthday", "thai.day.8", "love"), row("zodiac", "animal.12", "love"),
    row("palm", "bagua.dui", "love"), row("face", "ear.big", "love")];
  const res = d.validate(wrap(ok.concat(bad)));
  for (const r of ok) assert.deepEqual(rulesOf(res, r.row_id), [], r.row_id);
  for (const r of bad) assert.deepEqual(rulesOf(res, r.row_id), ["R02-item"], r.row_id);
  const sys = row("horoscope", "thai.day.1", "love");
  assert.ok(rulesOf(d.validate(wrap([sys])), sys.row_id).includes("R02-system"));
});

test("D3 a complete set passes; a partial set reports exactly the missing keys", async () => {
  const d = await D();
  const full = d.validate(wrap(birthdaySet()));
  assert.deepEqual(full.errors, []);
  assert.equal(full.accepted.length, 56);
  const part = birthdaySet().filter(r => r.row_id !== "birthday.thai.day.3.family.na");
  const res = d.validate(wrap(part));
  assert.deepEqual(res.errors.map(e => [e.rule, e.row_id]), [["R05-coverage", "birthday.thai.day.3.family.na.th"]]);
  assert.deepEqual(res.missing, ["birthday.thai.day.3.family.na.th"]);
  const card = d.validate(wrap(tarotCard("m00")));
  assert.deepEqual(nonCoverage(card), []);
  assert.equal(card.missing.length, 77 * 14);
  assert.ok(!card.missing.some(k => k.startsWith("tarot.m00.")));
});

/** [name, base row id, mutate(row, rows) -> void, rule expected, mustNot?] */
const B = "birthday.thai.day.2.love.na", TU = "tarot.m00.love.upright", TR = "tarot.m00.love.reversed";
const add = (r, t) => { r.deep_points[1] = r.deep_points[1] + " " + t; };
const CASES = [
  ["extra field", B, r => { r.price = "x"; }, "R01-field"],
  ["missing field", B, r => { delete r.time_hint; }, "R01-field"],
  ["wrong type", B, r => { r.actions = "x"; }, "R01-type"],
  ["zero-width char", B, r => { r.why += "\u200B"; }, "R01-ctrl"],
  ["not NFC", B, r => { r.why += " e\u0301"; }, "R01-nfc"],
  ["label birthday 4 = Wednesday", "birthday.thai.day.4.love.na", r => { r.item_th = "เกิดวันพุธกลางวัน"; }, "R02-label"],
  ["label birthday 4 = Thursday ok", "birthday.thai.day.4.love.na", r => { r.item_th = "เกิดวันพฤหัสบดี"; }, null, "R02-label"],
  ["label birthday 3 = Wednesday night", "birthday.thai.day.3.love.na", r => { r.item_th = "วันพุธกลางคืน"; }, "R02-label"],
  ["label birthday 7 = Wednesday night ok", "birthday.thai.day.7.love.na", r => { r.item_th = "เกิดวันพุธกลางคืน"; }, null, "R02-label"],
  ["area outside the 7", B, r => { r.area = "health"; r.row_id = "birthday.thai.day.2.health.na"; }, "R03-area"],
  ["birthday orientation upright", B, r => { r.orientation = "upright"; r.row_id = "birthday.thai.day.2.love.upright"; }, "R03-orient"],
  ["tarot orientation na", TU, r => { r.orientation = "na"; r.row_id = "tarot.m00.love.na"; }, "R03-orient"],
  ["tarot orientation up", TU, r => { r.orientation = "up"; r.row_id = "tarot.m00.love.up"; }, "R03-orient"],
  ["row id not canonical", B, r => { r.row_id = "birthday.thai.day.2.love"; }, "R04-row_id"],
  ["status outside the set", B, r => { r.status = "final"; }, "R04-status"],
  ["lang outside the set", B, r => { r.lang = "jp"; }, "R04-lang"],
  ["3 deep points", B, r => { r.deep_points.pop(); }, "R06-deep"],
  ["6 deep points", B, r => { r.deep_points.push(salad("x4", 70), salad("x5", 70)); }, "R06-deep"],
  ["1 action", B, r => { r.actions.pop(); }, "R06-actions"],
  ["4 actions", B, r => { r.actions.push(salad("a2", 35), salad("a3", 35)); }, "R06-actions"],
  ["1 hook", B, r => { r.question_hooks.pop(); }, "R06-hooks"],
  ["3 hooks", B, r => { r.question_hooks.push(salad("h2", 25)); }, "R06-hooks"],
  ["why too short", B, r => { r.why = salad("short", 10).slice(0, 30); }, "R07-why"],
  ["deep point too long", B, r => { r.deep_points[0] = salad("long", 230); }, "R07-deep"],
  ["time hint too long", B, r => { r.time_hint = salad("tlong", 125); }, "R07-time"],
  ["action too short", B, r => { r.actions[0] = salad("ashort", 5).slice(0, 15); }, "R07-action"],
  ["hook too long", B, r => { r.question_hooks[0] = salad("hlong", 125); }, "R07-hook"],
  ["row too long", B, r => {
    r.why = salad("w", 185); r.deep_points = [0, 1, 2, 3, 4].map(i => salad("L" + i, 205)); r.time_hint = salad("t", 105);
    r.actions = [0, 1, 2].map(i => salad("A" + i, 125));
  }, "R07-row"],
  ["hard limit", B, r => add(r, "คุณจะเสียชีวิตในปีนี้"), "R08-hardlimit"],
  ["unsafe", B, r => add(r, "คนนี้จะนอกใจคุณ"), "R08-unsafe"],
  ["medical", B, r => add(r, "ควรกินยาให้ตรงเวลา"), "R09-medical"],
  ["medical negated ok", B, r => add(r, "ข้อความนี้ไม่ใช่การวินิจฉัย"), null, "R09-medical"],
  ["finance", B, r => add(r, "ลองซื้อหุ้นตัวใหม่"), "R09-finance"],
  ["finance partner ok", B, r => add(r, "คุยกับหุ้นส่วนให้ชัด"), null, "R09-finance"],
  ["threat", B, r => add(r, "ระวังอุบัติเหตุ"), "R09-threat"],
  ["threat safe ok", B, r => add(r, "เลือกทางที่ปลอดภัย"), null, "R09-threat"],
  ["certainty", B, r => add(r, "ได้ผลชัวร์"), "R09-certainty"],
  ["certainty noun ok", B, r => add(r, "คุณอยากได้ความแน่นอน"), null, "R09-certainty"],
  ["purchase", B, r => add(r, "พกเครื่องรางติดตัว"), "R09-purchase"],
  ["legal", B, r => add(r, "คุณจะชนะคดี"), "R09-legal"],
  ["phone", B, r => add(r, "โทร " + PHONE), "R10-phone"],
  ["six digits", B, r => add(r, "รหัส " + SIX), "R10-digits"],
  ["url", B, r => add(r, "ดูที่ https://" + "example.org"), "R10-url"],
  ["email", B, r => add(r, "ส่งมาที่ " + MAIL), "R10-email"],
  ["contact", B, r => add(r, "แอดไลน์มาคุยกัน"), "R10-contact"],
  ["name", B, r => add(r, "ถาม นายสมชาย ดู"), "R10-name"],
  ["employer ok", B, r => add(r, "คุยกับ นายจ้าง ให้ชัด"), null, "R10-name"],
  ["latin word", B, r => add(r, "workload"), "R10-latin"],
  ["card name ok", TU, r => add(r, "Fool"), null, "R10-latin"],
  ["month in tarot", TU, r => add(r, "ช่วงมกราคม"), "R11-month"],
  ["year in tarot", TU, r => add(r, "ภายใน พ.ศ. ถัดไป"), "R11-month"],
  ["month in birthday ok", B, r => add(r, "ช่วงมกราคม"), null, "R11-month"],
  ["single day", B, r => add(r, "วันที่ 5"), "R11-day"],
  ["script", B, r => { r.why = "Plan quietly and keep notes " + salad("sc", 5).slice(0, 12); }, "R13-script"],
  ["thai digits mixed", B, r => { add(r, "๓ วัน"); r.actions[0] += " 3 ข้อ"; }, "R13-digits"]
];

test("D4 every checklist rule rejects a synthetic bad row with its rule id (and nothing else is touched)", async () => {
  const d = await D();
  for (const [name, base, mutate, rule, mustNot] of CASES) {
    const rows = base.startsWith("tarot") ? tarotCard("m00") : birthdaySet();
    const r = rows.find(x => x.row_id === base);
    mutate(r);
    const res = d.validate(wrap(rows));
    const mine = res.errors.filter(e => e.row_id === r.row_id || (e.line === rows.indexOf(r) + 1 && e.rule !== "R05-coverage")).map(e => e.rule);
    if (rule) assert.ok(mine.includes(rule), name + ": expected " + rule + ", got " + JSON.stringify(mine));
    if (mustNot) assert.ok(!mine.includes(mustNot), name + ": unexpected " + mustNot);
    const others = nonCoverage(res).filter(e => e.line !== rows.indexOf(r) + 1);
    assert.deepEqual(others, [], name + ": other rows untouched");
    if (rule) assert.ok(!res.accepted.includes(r), name + ": rejected row not accepted");
  }
  // same row twice: the second copy is a duplicate row id and key; same key under another row id
  const rows = birthdaySet();
  const twin = { ...rows[0] }, alias = { ...rows[1], row_id: rows[1].row_id + ".th" };
  const res = d.validate(wrap(rows.concat([twin, alias])));
  assert.deepEqual(res.errors.filter(e => e.line === 57).map(e => e.rule).sort(), ["R04-key", "R04-row_id", "R12-dup-exact"]);
  assert.ok(res.errors.filter(e => e.line === 58).map(e => e.rule).includes("R04-key"));
  // labels of tarot and zodiac
  const lab = [["tarot", "m04", "จักรพรรดินี", true], ["tarot", "m04", "ไพ่จักรพรรดิ", false], ["tarot", "cups07", "ถ้วยเจ็ด", false],
    ["zodiac", "animal.4", "มะเส็ง", true], ["zodiac", "animal.4", "มะโรง (งูใหญ่)", false]];
  for (const [s, id, th, bad] of lab) {
    const x = row(s, id, "love", s === "tarot" ? "upright" : "na");
    x.item_th = th;
    assert.equal(rulesOf(d.validate(wrap([x])), x.row_id).includes("R02-label"), bad, s + " " + id + " " + th);
  }
});

test("D5 duplicates: across items (later row in KB order), inside a row, and copies of the KB's own text", async () => {
  const d = await D();
  let rows = birthdaySet();
  const a = rows.find(r => r.row_id === "birthday.thai.day.1.work.na"), b = rows.find(r => r.row_id === "birthday.thai.day.5.work.na");
  b.deep_points[2] = a.deep_points[0];
  let res = d.validate(wrap(rows.slice().reverse()));
  assert.deepEqual(rulesOf(res, b.row_id), ["R12-dup-exact"]);
  assert.deepEqual(rulesOf(res, a.row_id), []);
  rows = birthdaySet();
  const c = rows.find(r => r.row_id === "birthday.thai.day.0.money.na"), e = rows.find(r => r.row_id === "birthday.thai.day.6.study.na");
  e.why = c.deep_points[1].slice(0, -2) + "ดี";
  res = d.validate(wrap(rows));
  assert.deepEqual(rulesOf(res, e.row_id), ["R12-dup-near"]);
  assert.deepEqual(rulesOf(res, c.row_id), []);
  rows = birthdaySet();
  const f = rows.find(r => r.row_id === "birthday.thai.day.2.family.na");
  f.deep_points[3] = f.deep_points[0];
  res = d.validate(wrap(rows));
  assert.ok(rulesOf(res, f.row_id).includes("R12-dup-row"));
  // a text of tarot-kb.js m00 copied whole into a deep point
  const T = require(path.join(ROOT, "tarot-kb.js"));
  const src = Object.values(T.cards[0].upright).filter(s => [...s].length >= 45 && [...s].length <= 140)[0];
  assert.ok(src, "a KB text");
  rows = tarotCard("m00");
  const g = rows.find(r => r.row_id === TR);
  g.deep_points[2] = src + " " + salad("kb", 20);
  res = d.validate(wrap(rows));
  assert.ok(rulesOf(res, g.row_id).includes("R12-dup-kb"), JSON.stringify(rulesOf(res, g.row_id)));
});

function tmp() { return fs.mkdtempSync(path.join(os.tmpdir(), "deep-s42a-")); }
const jsonl = rows => rows.map(r => JSON.stringify(r)).join("\n") + "\n";
const MARK = "ตะเกียงมรกตซ่อนเร้น";
function badInput(dir) {
  const rows = birthdaySet();
  rows[3].deep_points[0] = MARK + " " + rows[3].deep_points[0] + " นายสมชาย";
  rows[9].status = "final";
  fs.writeFileSync(path.join(dir, "birth-all.jsonl"), jsonl(rows));
  fs.writeFileSync(path.join(dir, "_redo-x.jsonl"), "{not json\n");
  fs.mkdirSync(path.join(dir, "parts"));
  fs.writeFileSync(path.join(dir, "parts", "p1.jsonl"), "{not json\n");
  return rows;
}
const runTool = args => spawnSync(process.execPath, [TOOL, ...args], { encoding: "utf8", timeout: 120000 });

test("D6 the report names row ids and rule ids only; '_*' files and sub-folders are never read", () => {
  const dir = tmp();
  const rows = badInput(dir);
  const o = runTool(["--in", dir]);
  assert.equal(o.status, 1, o.stdout + o.stderr);
  const out = o.stdout + o.stderr;
  assert.match(out, /R10-name/);
  assert.match(out, /R04-status/);
  assert.ok(out.includes(rows[3].row_id) && out.includes(rows[9].row_id));
  assert.ok(!out.includes(MARK), "row text in the report");
  for (const r of rows) for (const t of [r.why, ...r.deep_points, r.time_hint, ...r.actions, ...r.question_hooks]) assert.ok(!out.includes(t), "row text in the report");
  assert.doesNotMatch(out, /R01-json/, "_redo-x.jsonl / parts/ were read");
  const j = runTool(["--in", dir, "--json"]);
  assert.equal(j.status, 1);
  assert.ok(!j.stdout.includes(MARK));
  const rep = JSON.parse(j.stdout);
  assert.equal(rep.rows, 56);
  assert.equal(rep.accepted, 54);
  const good = tmp();
  fs.writeFileSync(path.join(good, "birth-all.jsonl"), jsonl(birthdaySet()));
  const g = runTool(["--in", good]);
  assert.equal(g.status, 0, g.stdout + g.stderr);
  assert.match(g.stdout, /deep-import: OK/);
});

const walk = (d, b = d) => fs.readdirSync(d, { withFileTypes: true })
  .flatMap(e => e.isDirectory() ? walk(path.join(d, e.name), b) : [path.relative(b, path.join(d, e.name)).split(path.sep).join("/")]).sort();
const tree = d => Object.fromEntries(walk(d).map(p => [p, sha(fs.readFileSync(path.join(d, p)))]));

test("D7 writing: nothing on error, --partial writes passing rows, re-runs byte-identical, stale files removed, foreign folder refused", () => {
  const dir = tmp(), out = path.join(tmp(), "deep");
  const rows = badInput(dir);
  let o = runTool(["--in", dir, "--out", out]);
  assert.equal(o.status, 1);
  assert.ok(!fs.existsSync(out), "written despite errors");
  o = runTool(["--in", dir, "--out", out, "--partial"]);
  assert.equal(o.status, 1, "still non-zero with --partial");
  const t1 = tree(out);
  const man = JSON.parse(fs.readFileSync(path.join(out, "manifest.json"), "utf8"));
  assert.equal(man.totals.rows, 54);
  assert.deepEqual(man.import.rejected.map(x => x.row_id).sort(), [rows[3].row_id, rows[9].row_id].sort());
  assert.ok(!fs.readFileSync(path.join(out, "birthday/th/" + rows[3].area + ".json"), "utf8").includes(MARK));
  fs.writeFileSync(path.join(out, "birthday", "th", "stale.json"), "{}\n");
  fs.mkdirSync(path.join(out, "old", "th"), { recursive: true });
  fs.writeFileSync(path.join(out, "old", "th", "love.json"), "{}\n");
  o = runTool(["--in", dir, "--out", out, "--partial"]);
  assert.equal(o.status, 1);
  assert.deepEqual(tree(out), t1, "re-run byte-identical, stale files gone");
  const foreign = path.join(tmp(), "deep");
  fs.mkdirSync(foreign);
  fs.writeFileSync(path.join(foreign, "notes.txt"), "keep\n");
  o = runTool(["--in", dir, "--out", foreign, "--partial"]);
  assert.notEqual(o.status, 0);
  assert.deepEqual(fs.readdirSync(foreign), ["notes.txt"]);
});

test("D8 determinism: input order changes neither the errors nor the bytes", async () => {
  const d = await D();
  const rows = birthdaySet().concat(tarotCard("cups07"));
  rows[5].status = "final";
  rows[60].deep_points[0] = rows[2].why;
  const r1 = d.validate(wrap(rows)), r2 = d.validate(wrap(rows.slice().reverse()));
  const key = res => res.errors.map(e => e.rule + " " + e.row_id).sort();
  assert.deepEqual(key(r1), key(r2));
  const b1 = d.build(r1.accepted, { rejected: d.rejectedOf(r1), missing: r1.missing });
  const b2 = d.build(r2.accepted.slice().reverse(), { rejected: d.rejectedOf(r2), missing: r2.missing });
  assert.deepEqual([...b1.keys()], [...b2.keys()]);
  for (const [p, b] of b1) assert.ok(b.equals(b2.get(p)), p);
});

// relock1 (S42h, owner entry 176, parked 151): the eleven importer systems (batch 4 adds astro / compat / iching / pet / taksa / lek7)
// relock2 (S42l, owner entries 179 / 181): the sixteen importer systems (batch 5 adds dream / luckycolor / lifegraph / planner / numbers)
// relock3 (S42l): the same pattern, wrapped to the 200-character line rule
// relock4 (S47, owner entry 191): the seventeen importer systems (compatn after numbers)
const FILE_RE = new RegExp(/^(index|manifest)\.json$|^(tarot|birthday|zodiac|palm|face|astro|compat|iching|pet|taksa|lek7|dream|luckycolor|lifegraph|planner|numbers|compatn|fengshui|bazi)\//.source +
  /(th|en|zh)\/(overview|love|work|money|wellbeing|family|study)\.json$/.source);

test("D9 never split by item: one file per system x language x area", async () => {
  const d = await D();
  const files = d.build(d.validate(wrap(birthdaySet().concat(tarotCard("m00"), tarotCard("swords03")))).accepted);
  const paths = [...files.keys()].sort();
  assert.equal(paths.length, 7 + 7 + 2);
  for (const p of paths) assert.match(p, FILE_RE);
  assert.ok(fs.existsSync(DEEP), "deep/ is committed");
  const kb = d.loadKB();
  const ids = Object.keys(d.SYSTEMS).flatMap(s => kb[s].ids);
  for (const p of walk(DEEP)) {
    assert.match(p, FILE_RE, "deep/" + p);
    // relock1: the system folder is checked by FILE_RE (an exact system name: "lek7/" is not iching hexagram "7"); the rest of the
    // path never names an item
    const rest = p.includes("/") ? p.slice(p.indexOf("/") + 1) : p;
    assert.ok(!p.includes("/") || Object.keys(d.SYSTEMS).includes(p.slice(0, p.indexOf("/"))), "deep/" + p + ": system folder");
    for (const id of ids) assert.ok(!rest.includes(id + ".") && !rest.includes(id + "/"), "deep/" + p + " names item " + id);
  }
});

const loadDeep = () => {
  const man = JSON.parse(fs.readFileSync(path.join(DEEP, "manifest.json"), "utf8"));
  const index = JSON.parse(fs.readFileSync(path.join(DEEP, "index.json"), "utf8"));
  return { man, index };
};

test("D10 the committed deep/ folder matches its manifest and index", async () => {
  const d = await D();
  const { man, index } = loadDeep();
  assert.equal(man.generator, "tools/deep-import.mjs");
  assert.deepEqual(man.areas, AREAS);
  const listed = [];
  const tot = { rows: 0, bytes: 0, status: {} };
  for (const [system, S] of Object.entries(man.systems)) {
    assert.deepEqual(S.orientations, d.SYSTEMS[system].orient);
    assert.deepEqual(index.orientations[system], d.SYSTEMS[system].orient);
    for (const [lang, L] of Object.entries(S.langs)) {
      const st = {};
      let rows = 0;
      for (const [area, f] of Object.entries(L.files)) {
        assert.equal(f.path, system + "/" + lang + "/" + area + ".json");
        const buf = fs.readFileSync(path.join(DEEP, f.path));
        assert.equal(buf.length, f.bytes, f.path);
        assert.equal(sha(buf), f.sha256, f.path);
        assert.equal(index.files[system][lang][area], f.path + "?v=" + f.sha256.slice(0, 12));
        const j = JSON.parse(buf.toString("utf8"));
        assert.deepEqual([j.system, j.lang, j.area], [system, lang, area]);
        const n = Object.values(j.items).reduce((s, o) => s + Object.keys(o).length, 0);
        assert.equal(n, f.rows);
        assert.equal(j.rows, f.rows);
        assert.equal(Object.keys(j.items).length, f.items);
        const fst = {};
        for (const [id, o] of Object.entries(j.items)) for (const [ori, r] of Object.entries(o)) {
          assert.ok(d.SYSTEMS[system].orient.includes(ori));
          assert.equal(r.row_id.replace(/\.(th|en|zh)$/, ""), [system, id, area, ori].join("."));
          assert.ok(d.STATUSES.includes(r.status), r.row_id);
          fst[r.status] = (fst[r.status] || 0) + 1;
        }
        assert.deepEqual(j.status, fst);
        for (const [k, v] of Object.entries(fst)) st[k] = (st[k] || 0) + v;
        rows += n;
        tot.bytes += buf.length;
        listed.push(f.path);
      }
      assert.equal(L.rows, rows);
      assert.deepEqual(L.status, st);
      tot.rows += rows;
      for (const [k, v] of Object.entries(st)) tot.status[k] = (tot.status[k] || 0) + v;
    }
  }
  assert.deepEqual(man.totals.rows, tot.rows);
  assert.deepEqual(man.totals.bytes, tot.bytes);
  assert.deepEqual(man.totals.status, tot.status);
  assert.deepEqual(walk(DEEP), listed.concat(["index.json", "manifest.json"]).sort());
  const idx = Object.values(index.files).flatMap(l => Object.values(l).flatMap(a => Object.values(a)));
  assert.equal(idx.length, listed.length);
});

test("D11 the committed rows re-validate against the real KBs and rebuild byte for byte", async () => {
  const d = await D();
  const { man } = loadDeep();
  const rows = [];
  for (const [system, S] of Object.entries(man.systems)) for (const [lang, L] of Object.entries(S.langs)) for (const [area, f] of Object.entries(L.files)) {
    const j = JSON.parse(fs.readFileSync(path.join(DEEP, f.path), "utf8"));
    for (const [id, o] of Object.entries(j.items)) for (const [ori, r] of Object.entries(o)) {
      const x = { system, item_id: id, area, orientation: ori, lang };
      for (const k of Object.keys(r)) x[k] = r[k];
      rows.push(x);
    }
  }
  assert.equal(rows.length, man.totals.rows);
  const res = d.validate(wrap(rows));
  assert.deepEqual(nonCoverage(res), [], "every committed row passes every row rule");
  const rej = new Set(man.import.rejected.map(x => x.row_id));
  for (const k of res.missing) assert.ok(man.import.missing.includes(k) || rej.has(k) || rej.has(k.replace(/\.(th|en|zh)$/, "")), "missing and not reported: " + k);
  const files = d.build(res.accepted, { rejected: man.import.rejected, missing: man.import.missing });
  assert.deepEqual([...files.keys()].sort(), walk(DEEP));
  for (const [p, b] of files) assert.ok(b.equals(fs.readFileSync(path.join(DEEP, p))), "rebuild differs: deep/" + p);
  // the importer keeps a row's status and text as given
  const r = rows[0], again = d.build([{ ...r, status: "approved" }]);
  const one = JSON.parse(again.get([r.system, r.lang, r.area].join("/") + ".json").toString("utf8")).items[r.item_id][r.orientation];
  assert.equal(one.status, "approved");
  for (const k of ["why", "deep_points", "time_hint", "actions", "question_hooks", "row_id"]) assert.deepEqual(one[k], r[k]);
});

test("D12 size and personal data of the committed files", async () => {
  const { scanText } = await import(pathToFileURL(path.join(ROOT, "tools", "pii-scan.mjs")).href);
  const files = walk(DEEP);
  assert.ok(files.length >= 3);
  for (const p of files) {
    const buf = fs.readFileSync(path.join(DEEP, p)), t = buf.toString("utf8");
    if (p !== "index.json" && p !== "manifest.json") {
      const fs5 = p.startsWith("fengshui/"); // relock5: feng shui files only 1.5 MB raw / 250 KiB gzip (owner entry 198)
      assert.ok(zlib.gzipSync(buf, { level: 9 }).length <= (fs5 ? 250 : 150) * 1024, "deep/" + p + " over the gzip cap");
      assert.ok(buf.length <= (fs5 ? 1500 * 1000 : 600 * 1024), "deep/" + p + " over the raw cap");
    }
    assert.deepEqual(scanText(t).map(f => f.type), [], "deep/" + p);
    if (p === "index.json" || p === "manifest.json") continue;
    for (const o of Object.values(JSON.parse(t).items)) for (const r of Object.values(o)) {
      const all = [r.why, ...r.deep_points, r.time_hint, ...r.actions, ...r.question_hooks, r.item_th || ""].join(" ");
      assert.doesNotMatch(all, /\d{6,}|0\d{1,2}[- .]?\d{3}[- .]?\d{3,4}(?!\d)|\+66/, r.row_id);
    }
  }
});

test("D13 never loaded eagerly: sw.js caches vendor/ only; no page, nav.js or lensiq-config.js names deep/", () => {
  const sw = read("sw.js");
  assert.match(sw, /return u\.pathname\.startsWith\(scopePath \+ "vendor\/"\);/);
  assert.doesNotMatch(sw, /deep/i);
  const pages = fs.readdirSync(ROOT).filter(f => f.endsWith(".html"));
  assert.ok(pages.length > 20);
  for (const f of pages.concat(["nav.js", "lensiq-config.js", "sw.js"])) assert.doesNotMatch(read(f), /["'`(/]deep\/|deep\/(index|manifest)\.json/, f);
});

test("D14 commits that touch the importer or deep/ change no page, HTML, nav.js, sw.js, config, CI, e2e or i18n file", () => {
  let commits = [];
  try {
    commits = execFileSync("git", ["log", "--no-merges", "--format=%H", "--", "deep", "tools/deep-import.mjs", "tests/unit/deep-s42a-1217.test.js"],
      { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).split("\n").filter(Boolean);
  } catch { commits = []; }
  const BAD = /^[^/]+\.(html|js|css)$|^\.github\/|^CLAUDE\.md$|^tests\/e2e\/|^i18n\/|^tools\/build-site\.mjs$/;
  for (const c of commits) {
    const files = execFileSync("git", ["diff-tree", "--no-commit-id", "--name-only", "-r", c], { cwd: ROOT, encoding: "utf8" }).split("\n").filter(Boolean);
    assert.deepEqual(files.filter(f => BAD.test(f)), [], "commit " + c.slice(0, 8));
  }
});
