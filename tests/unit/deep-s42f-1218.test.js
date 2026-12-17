"use strict";
// tests/unit/deep-s42f-1218.test.js — slot S42f: small importer improvements of tools/deep-import.mjs (parked items 139 / 147).
// Written and locked BEFORE the code (~/LENSIQ-field/evals/deep-s42f-1218/, evals-locks/deep-s42f-1218.sha256). Unit tests
// only; deep/ is not re-imported in this slot. The S42a-S42e tests stay as locked; nothing here loosens them. No row text and
// no personal-data shaped literal in this file.
//   F1 the committed deep/ passes the CLI with the strict switch: 0 row-level errors (coverage of absent keys aside)
//   F2 a file whose rows are separated by the two characters backslash + n (not a real line break) fails loudly with rule
//      R01-literal-newline and a hint (never one opaque R01-json); a real broken line stays R01-json; never row text
//   F3 --replace DIR: full replacement rows of DIR replace same-row_id rows of the base input before validation; the report
//      counts them (replaced); a replacement row_id absent from the base is an error R04-replace-orphan (not imported);
//      "_" files and sub-folders of DIR are never read; a replacement row is checked like any row; --out writes the replacement
//   F4 --rejects-tsv FILE: a ux-style reject list (row_id, rule, reason; Thai short reasons) of real row-level rejections only
//      (no R05-coverage line, nothing for systems absent from the input), written only to the path given, never row text
//   F5 rows sharing a row_id are no longer merged in the report: rejectedOf keeps one entry per input row (file:line), the
//      rejected count and the manifest list both rows; output stays independent of input order
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { pathToFileURL } = require("node:url");

const ROOT = path.join(__dirname, "..", "..");
const TOOL = path.join(ROOT, "tools", "deep-import.mjs");
const DEEP = path.join(ROOT, "deep");
const D = () => import(pathToFileURL(TOOL).href);
const AREAS = ["overview", "love", "work", "money", "wellbeing", "family", "study"];

/* ---------------- synthetic rows (benign Thai word salad, deterministic; same generator as S42a) ---------------- */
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
function texts(s) {
  return { why: salad(s + "why", 60), deep_points: [0, 1, 2, 3].map(i => salad(s + "dp" + i, 70)), time_hint: salad(s + "time", 30),
    actions: [0, 1].map(i => salad(s + "act" + i, 35)), question_hooks: [0, 1].map(i => salad(s + "hook" + i, 25)) };
}
function row(system, item, area, orientation = "na", lang = "th") {
  const id = [system, item, area, orientation].join(".");
  return { system, item_id: item, area, orientation, lang, row_id: id, status: "draft", ...texts(id + "|" + lang + "|") };
}
/** the same key with other (fresh) text: a full replacement row */
const fresh = (r, tag = "rep") => ({ ...r, ...texts(r.row_id + "|" + tag + "|") });
const birthdaySet = () => [0, 1, 2, 3, 4, 5, 6, 7].flatMap(d => AREAS.map(a => row("birthday", "thai.day." + d, a)));
const tarotCard = id => AREAS.flatMap(a => ["upright", "reversed"].map(o => row("tarot", id, a, o)));
const wrap = rows => rows.map((r, i) => ({ row: r, file: "syn.jsonl", line: i + 1 }));
const textsOf = r => [r.why, ...r.deep_points, r.time_hint, ...r.actions, ...r.question_hooks];
const MARK = "ตะเกียงมรกตซ่อนเร้น";
/** a row-level error that never depends on other rows: a person-name prefix (R10-name) plus a marker that must not leak */
const spoil = r => { r.deep_points[0] = MARK + " " + r.deep_points[0] + " นายสมชาย"; return r; };

function tmp() { return fs.mkdtempSync(path.join(os.tmpdir(), "deep-s42f-")); }
const jsonl = rows => rows.map(r => JSON.stringify(r)).join("\n") + "\n";
const runTool = (args, cwd) => spawnSync(process.execPath, [TOOL, ...args], { encoding: "utf8", timeout: 180000, cwd: cwd || ROOT });
const noText = (out, rows) => {
  assert.ok(!out.includes(MARK), "row text in the output");
  for (const r of rows) for (const t of textsOf(r)) assert.ok(!out.includes(t), "row text in the output");
};
const listing = d => fs.readdirSync(d).sort();

/* ---------------- F1 ---------------- */

function committed() {
  const json = rel => JSON.parse(fs.readFileSync(path.join(DEEP, rel), "utf8"));
  const index = json("index.json"), rows = [];
  for (const [system, L] of Object.entries(index.files)) for (const [lang, A] of Object.entries(L)) for (const [area, f] of Object.entries(A)) {
    const j = json(f.replace(/\?.*$/, ""));
    for (const [id, o] of Object.entries(j.items)) for (const [ori, r] of Object.entries(o)) rows.push({ system, item_id: id, area, orientation: ori, lang, ...r });
  }
  return rows;
}

test("F1 the committed deep/ passes the CLI with the strict switch (0 row-level errors)", () => {
  const rows = committed(), dir = tmp();
  assert.ok(rows.length > 0);
  fs.writeFileSync(path.join(dir, "deep.jsonl"), jsonl(rows));
  const o = runTool(["--in", dir, "--strict", "--json"]);
  const rep = JSON.parse(o.stdout);
  assert.deepEqual(rep.errors.filter(e => e.rule !== "R05-coverage").map(e => e.rule + " " + e.row_id), []);
  assert.equal(rep.accepted, rows.length);
  assert.equal(rep.rejectedRows, 0);
});

/* ---------------- F2 ---------------- */

test("F2 rows joined by a literal backslash-n fail loudly with R01-literal-newline and a hint, never row text", () => {
  const dir = tmp(), rows = birthdaySet(), extra = tarotCard("m00").slice(0, 8);
  fs.writeFileSync(path.join(dir, "birth-all.jsonl"), jsonl(rows));
  // 8 rows on one physical line, joined by the two characters "\" + "n" (as in face-devnotes.jsonl)
  fs.writeFileSync(path.join(dir, "glued.jsonl"), extra.map(r => JSON.stringify(r)).join("\\n") + "\\n");
  // one row followed by a literal \n, then a real line break, then one plainly broken line
  fs.writeFileSync(path.join(dir, "mixed.jsonl"), JSON.stringify(extra[0]) + "\\n\n" + "{not json\n");
  for (const args of [["--in", dir], ["--in", dir, "--json"], ["--in", dir, "--strict"]]) {
    const o = runTool(args), out = o.stdout + o.stderr;
    assert.equal(o.status, 1, args.join(" "));
    assert.doesNotMatch(out, /TypeError|ReferenceError|\n\s+at /);
    noText(out, rows.concat(extra));
    assert.ok(!out.includes(extra[0].row_id) && !out.includes(extra[7].row_id), "a row id read out of an unparsed line");
    if (args.includes("--json")) {
      const rep = JSON.parse(o.stdout);
      const lit = rep.errors.filter(e => e.rule === "R01-literal-newline");
      assert.deepEqual(lit.map(e => e.file + ":" + e.line).sort(), ["glued.jsonl:1", "mixed.jsonl:1"]);
      for (const e of lit) {
        assert.equal(e.row_id, null);
        assert.equal(typeof e.hint, "string");
        assert.ok(e.hint.length >= 20, "a hint that says what to do");
        assert.match(e.hint, /\\n/, "the hint names the literal \\n");
      }
      assert.deepEqual(rep.errors.filter(e => e.rule === "R01-json").map(e => e.file + ":" + e.line), ["mixed.jsonl:2"]);
      assert.equal(rep.byRule["R01-literal-newline"], 2);
      assert.equal(rep.accepted, 56);
      assert.equal(rep.files["glued.jsonl"].rejected, 1);
    } else {
      assert.match(out, /R01-literal-newline/);
      assert.match(out, /glued\.jsonl:1/);
      assert.match(out, /hint/i);
    }
  }
  // a file with real line breaks is untouched by the new rule
  const good = tmp();
  fs.writeFileSync(path.join(good, "birth-all.jsonl"), jsonl(birthdaySet()));
  const g = runTool(["--in", good]);
  assert.equal(g.status, 0, g.stdout + g.stderr);
  assert.doesNotMatch(g.stdout, /R01-literal-newline/);
});

/* ---------------- F3 ---------------- */

test("F3 --replace DIR replaces same-row_id rows before validation, counts them, reports orphans", () => {
  const base = tmp(), rep = tmp(), out = path.join(tmp(), "deep");
  const rows = birthdaySet();
  spoil(rows[3]);
  spoil(rows[20]);
  fs.writeFileSync(path.join(base, "birth-all.jsonl"), jsonl(rows));
  const fix3 = fresh(rows[3]), fix20 = fresh(rows[20]);
  fs.writeFileSync(path.join(rep, "birth-devnotes.jsonl"), jsonl([fix3, fix20]));
  fs.writeFileSync(path.join(rep, "_draft.jsonl"), "{not json\n");
  fs.mkdirSync(path.join(rep, "old"));
  fs.writeFileSync(path.join(rep, "old", "x.jsonl"), "{not json\n");
  // without --replace: the two spoiled rows are rejected
  let o = runTool(["--in", base, "--json"]);
  assert.equal(o.status, 1);
  assert.equal(JSON.parse(o.stdout).accepted, 54);
  // with --replace: every row passes, the report counts 2 replaced rows, the replaced text is written
  o = runTool(["--in", base, "--replace", rep, "--json"]);
  assert.equal(o.status, 0, o.stdout + o.stderr);
  let r = JSON.parse(o.stdout);
  assert.equal(r.accepted, 56);
  assert.equal(r.rows, 56);
  assert.equal(r.replaced, 2);
  assert.deepEqual(r.errors, []);
  noText(o.stdout, [rows[3], rows[20], fix3, fix20]);
  o = runTool(["--in", base, "--replace", rep]);
  assert.equal(o.status, 0);
  assert.match(o.stdout, /replaced\D{0,20}2/i);
  noText(o.stdout + o.stderr, [rows[3], fix3]);
  o = runTool(["--in", base, "--replace", rep, "--out", out]);
  assert.equal(o.status, 0, o.stdout + o.stderr);
  const f3 = fs.readFileSync(path.join(out, "birthday/th/" + rows[3].area + ".json"), "utf8");
  assert.ok(f3.includes(JSON.stringify(fix3.why)) && !f3.includes(MARK));
  // a replacement row is checked like any other row: a spoiled replacement is rejected under its own file
  const rep2 = tmp(), bad = spoil(fresh(rows[3], "again"));
  fs.writeFileSync(path.join(rep2, "fix.jsonl"), jsonl([bad, fix20]));
  o = runTool(["--in", base, "--replace", rep2, "--json"]);
  assert.equal(o.status, 1);
  r = JSON.parse(o.stdout);
  assert.equal(r.accepted, 55);
  assert.equal(r.replaced, 2);
  assert.deepEqual(r.errors.filter(e => e.rule === "R10-name").map(e => e.row_id + " " + e.file), [rows[3].row_id + " " + r.errors.find(e => e.rule === "R10-name").file]);
  assert.match(r.errors.find(e => e.rule === "R10-name").file, /fix\.jsonl/);
  noText(o.stdout, [bad]);
  // an orphan: a replacement row_id the base does not hold is an error and is not imported
  const rep3 = tmp(), orphan = row("birthday", "thai.day.3", "love"), other = row("tarot", "m00", "love", "upright");
  const base2 = tmp();
  fs.writeFileSync(path.join(base2, "birth-all.jsonl"), jsonl(birthdaySet().filter(x => x.row_id !== orphan.row_id)));
  fs.writeFileSync(path.join(rep3, "fix.jsonl"), jsonl([fix20, orphan, other]));
  o = runTool(["--in", base2, "--replace", rep3, "--json"]);
  assert.equal(o.status, 1, o.stdout + o.stderr);
  r = JSON.parse(o.stdout);
  const orph = r.errors.filter(e => e.rule === "R04-replace-orphan");
  assert.deepEqual(orph.map(e => e.row_id).sort(), [orphan.row_id, other.row_id].sort());
  for (const e of orph) assert.match(String(e.file), /fix\.jsonl/);
  assert.equal(r.replaced, 1);
  assert.equal(r.accepted, 55, "orphans are not imported");
  assert.equal(r.rows, 55);
  o = runTool(["--in", base2, "--replace", rep3]);
  assert.equal(o.status, 1);
  assert.match(o.stdout, /R04-replace-orphan/);
  noText(o.stdout + o.stderr, [orphan, other, fix20]);
  // a missing replacement folder is a usage error, never a stack trace
  o = runTool(["--in", base, "--replace", path.join(rep, "nope")]);
  assert.notEqual(o.status, 0);
  assert.doesNotMatch(o.stdout + o.stderr, /\n\s+at /);
});

/* ---------------- F4 ---------------- */

const THAI = /[\u0E01-\u0E4E]/;

test("F4 --rejects-tsv FILE: row_id / rule / Thai reason for real row-level rejections only, only at the path given", () => {
  const dir = tmp(), cwd = tmp(), outDir = tmp(), file = path.join(outDir, "rejects.tsv");
  const rows = birthdaySet().filter(r => r.item_id !== "thai.day.5"); // 7 coverage keys missing
  spoil(rows[3]);
  rows[9].status = "final";
  const card = tarotCard("m00").slice(0, 4); // tarot present but mostly missing: lots of coverage keys
  spoil(card[1]);
  fs.writeFileSync(path.join(dir, "birth-all.jsonl"), jsonl(rows));
  fs.writeFileSync(path.join(dir, "tarot-all.jsonl"), jsonl(card) + "{not json\n");
  const beforeIn = listing(dir), beforeCwd = listing(cwd);
  const o = runTool(["--in", dir, "--rejects-tsv", file], cwd);
  assert.equal(o.status, 1, o.stdout + o.stderr);
  assert.deepEqual(listing(dir), beforeIn, "nothing written into --in");
  assert.deepEqual(listing(cwd), beforeCwd, "nothing written into the working folder");
  assert.deepEqual(listing(outDir), ["rejects.tsv"]);
  const tsv = fs.readFileSync(file, "utf8");
  noText(tsv, rows.concat(card));
  const lines = tsv.split("\n");
  assert.equal(lines[0], "row_id\trule\treason");
  assert.equal(lines[lines.length - 1], "", "ends with a line break");
  const body = lines.slice(1, -1).map(l => l.split("\t"));
  for (const c of body) {
    assert.equal(c.length, 3, c.join("|"));
    assert.ok(c[0] && c[1] && c[2]);
    assert.ok(THAI.test(c[2]), "Thai reason for " + c[1]);
    assert.ok([...c[2]].length <= 120, "short reason");
    assert.notEqual(c[1], "R05-coverage");
  }
  assert.ok(!/R05/.test(tsv), "no coverage noise");
  assert.ok(!/zodiac|palm|face/.test(tsv), "nothing for systems absent from the input");
  const got = body.map(c => c[0] + " " + c[1]).sort();
  assert.deepEqual(got, [rows[3].row_id + " R10-name", rows[9].row_id + " R04-status", card[1].row_id + " R10-name", "tarot-all.jsonl:5 R01-json"].sort());
  // same rows and rules as the report (minus coverage)
  const j = JSON.parse(runTool(["--in", dir, "--json"]).stdout);
  assert.deepEqual(j.errors.filter(e => e.rule !== "R05-coverage").map(e => (e.row_id || e.file + ":" + e.line) + " " + e.rule).sort(), got);
  // no flag: no file anywhere
  const o2 = runTool(["--in", dir], cwd);
  assert.equal(o2.status, 1);
  assert.deepEqual(listing(cwd), beforeCwd);
  assert.deepEqual(listing(dir), beforeIn);
  // a clean input writes the header only
  const good = tmp(), f2 = path.join(outDir, "clean.tsv");
  fs.writeFileSync(path.join(good, "birth-all.jsonl"), jsonl(birthdaySet()));
  assert.equal(runTool(["--in", good, "--rejects-tsv", f2]).status, 0);
  assert.equal(fs.readFileSync(f2, "utf8"), "row_id\trule\treason\n");
  // an orphan replacement and a literal-newline file are row-level rejections too
  const rep = tmp(), f3 = path.join(outDir, "rep.tsv"), orphan = row("zodiac", "animal.1", "love");
  fs.writeFileSync(path.join(rep, "fix.jsonl"), jsonl([orphan]));
  fs.writeFileSync(path.join(good, "glued.jsonl"), card.map(r => JSON.stringify(r)).join("\\n"));
  assert.equal(runTool(["--in", good, "--replace", rep, "--rejects-tsv", f3]).status, 1);
  const t3 = fs.readFileSync(f3, "utf8").split("\n").slice(1, -1).map(l => l.split("\t"));
  assert.deepEqual(t3.map(c => c[0] + " " + c[1]).sort(), ["glued.jsonl:1 R01-literal-newline", orphan.row_id + " R04-replace-orphan"].sort());
  for (const c of t3) assert.ok(THAI.test(c[2]));
  noText(fs.readFileSync(f3, "utf8"), card.concat([orphan]));
});

/* ---------------- F5 ---------------- */

test("F5 rows sharing a row_id are counted one by one (no merge in rejectedOf, the report or the manifest)", async () => {
  const d = await D();
  const rows = birthdaySet();
  spoil(rows[3]);
  const twin = fresh(rows[3], "twin");
  twin.status = "final";
  const all = rows.concat([twin]);
  const res = d.validate(wrap(all));
  const rj = d.rejectedOf(res);
  const mine = rj.filter(x => x.row_id === rows[3].row_id);
  assert.equal(mine.length, 2, JSON.stringify(rj));
  assert.equal(rj.length, 2);
  // which twin carries the duplicate rules depends on the input position (S42a rule); the count does not
  const res2 = d.validate(wrap(all.slice().reverse()));
  assert.equal(d.rejectedOf(res2).length, 2);
  assert.equal(d.rejectedOf(d.validate(wrap(all))).length, 2);
  // rows of one id with identical rules stay two entries, in a stable order
  const same = rows.concat([JSON.parse(JSON.stringify(rows[3]))]);
  const rs = d.rejectedOf(d.validate(same.map((r, i) => ({ row: r, file: i < 56 ? "a.jsonl" : "b.jsonl", line: i + 1 }))));
  assert.equal(rs.filter(x => x.row_id === rows[3].row_id).length, 2, JSON.stringify(rs));
  const b1 = d.build(res.accepted, { rejected: rj, missing: res.missing });
  const man = JSON.parse(b1.get("manifest.json").toString("utf8"));
  assert.equal(man.import.rejected.filter(x => x.row_id === rows[3].row_id).length, 2);
  // the CLI: rejected rows counted per input row; per-file numbers agree
  const dir = tmp(), out = path.join(tmp(), "deep");
  fs.writeFileSync(path.join(dir, "birth-all.jsonl"), jsonl(all));
  const o = runTool(["--in", dir, "--json", "--out", out, "--partial"]);
  assert.equal(o.status, 1);
  const r = JSON.parse(o.stdout);
  assert.equal(r.rows, 57);
  assert.equal(r.accepted, 55);
  assert.equal(r.rejectedRows, 2);
  assert.equal(r.files["birth-all.jsonl"].rejected, 2);
  const m = JSON.parse(fs.readFileSync(path.join(out, "manifest.json"), "utf8"));
  assert.equal(m.import.rejected.length, 2);
  noText(o.stdout + fs.readFileSync(path.join(out, "manifest.json"), "utf8"), [rows[3], twin]);
  const t = runTool(["--in", dir]);
  assert.match(t.stdout, /57 row\(s\), 55 accepted, 2 rejected/);
});
