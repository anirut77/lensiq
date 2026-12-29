"use strict";
// tests/unit/deep-qa6c-1229.test.js - lane Q4 third pass, batch c (owner entry 230; backlog of PARKED 235), child of integ-deep-qa5-1229 bc3b9d96.
// Locked before the data commit (~/LENSIQ-field/evals/deep-qa6c-1229/, evals-locks/deep-qa6c-1229.sha256). No row text here, only ids, rules and digests.
// Q4 Thai time_hint fragments completed, planner (58 rows)
// The 58 rows replace the same row ids (tools/deep-import.mjs --strict --partial --replace, importer unchanged):
//   A1 ids present, every required field kept, status draft, row count unchanged (18964); the importer's own structure and text rules accept each row
//   A2 banned patterns absent in the rewritten rows (cash-flow instructions in actions / time_hint, unfinished time_hint, fortune absolutes)
//   A3 the delivered rows pinned (digest); no other row of this batch's files changed in the id set
//   A4 manifest / index follow the files; deep/ under the 36 MiB cap
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const DEEP = path.join(__dirname, "..", "..", "deep");
const json = p => JSON.parse(fs.readFileSync(path.join(DEEP, p), "utf8"));
const sha = b => crypto.createHash("sha256").update(b).digest("hex");
const short = s => crypto.createHash("sha256").update(s).digest("base64url").slice(0, 22);
const INDEX = json("index.json"), MAN = json("manifest.json");
const ROWS = [];
for (const [system, L] of Object.entries(INDEX.files)) for (const [lang, A] of Object.entries(L)) for (const [area, f] of Object.entries(A)) {
  for (const [id, o] of Object.entries(json(f.replace(/\?.*$/, "")).items)) for (const [ori, r] of Object.entries(o)) {
    ROWS.push([r, { system, item_id: id, area, orientation: ori, lang }]);
  }
}
const BY = Object.fromEntries(ROWS.map(([r, k]) => [r.row_id, [r, k]]));
const pin = rows => short(rows.map(([r]) => r.row_id + "\0" + JSON.stringify(r)).sort().join("\n"));
const REP = [
  // planner/th (58)
  "planner.bdaymerit.overview.na", "planner.bh.boriwan.money.na", "planner.bh.boriwan.overview.na", "planner.bh.utsaha.work.na",
  "planner.branch.money.na", "planner.contract.money.na", "planner.engage.family.na", "planner.engage.overview.na", "planner.full.study.na",
  "planner.full.work.na", "planner.haircut.wellbeing.na", "planner.journey.family.na", "planner.move.overview.na", "planner.ordain.family.na",
  "planner.phra.overview.na", "planner.pile.money.na", "planner.pile.work.na", "planner.pillar.family.na", "planner.pillar.work.na",
  "planner.pl.ev.work.work.na", "planner.shop.overview.na", "planner.shrine.family.na", "planner.star.work.na", "planner.wd.branch.4.overview.na",
  "planner.wd.branch.5.overview.na", "planner.wd.contract.4.overview.na", "planner.wd.contract.5.work.na", "planner.wd.engage.5.love.na",
  "planner.wd.engage.5.overview.na", "planner.wd.haircut.5.family.na", "planner.wd.journey.0.family.na", "planner.wd.journey.0.wellbeing.na",
  "planner.wd.journey.1.family.na", "planner.wd.journey.3.money.na", "planner.wd.journey.3.overview.na", "planner.wd.journey.3.work.na",
  "planner.wd.journey.4.overview.na", "planner.wd.journey.4.work.na", "planner.wd.launch.1.overview.na", "planner.wd.move.3.work.na",
  "planner.wd.move.5.love.na", "planner.wd.pillar.4.work.na", "planner.wd.shop.0.work.na", "planner.wd.shop.4.money.na",
  "planner.wd.shop.4.overview.na", "planner.wd.shop.5.work.na", "planner.wd.spirit.3.family.na", "planner.wd.wedding.5.family.na",
  "planner.wd.work.1.wellbeing.na", "planner.wd.work.1.work.na", "planner.wd.work.3.study.na", "planner.wd.work.3.work.na",
  "planner.wedding.overview.na", "planner.zHarmony.love.na", "planner.zSame.family.na", "planner.zSame.work.na", "planner.zTrine.family.na",
  "planner.zTrine.work.na",
];
const full = id => { const [r, k] = BY[id]; return { ...k, ...r }; };
const TEXT = r => [r.why, ...r.deep_points, r.time_hint, ...r.actions, ...r.question_hooks];
const CASHFLOW = new RegExp(["โอน", "กันเงิน", "กันงบ", "กันค่า", "วงเงิน", "จัดสรร", "ตัดรายจ่าย", "ตัดงบ", "ลดรายจ่าย", "ตั้งงบ", "แบ่งเก็บ", "ยอดเก็บ",
  "ตั้งเพดาน", "กำหนดงบ", "แบ่งงบ", "ซองออม", "ยอดออม", "ตั้งเป้าหมายเก็บ", "ตั้งยอด", "กำหนดหมวดเงิน", "ตัดเงินอัตโนมัติ"].join("|"));
const OPEN_END = /(หาก|ถ้า|เมื่อ|ก่อน|หลัง|หรือ|และ|ที่)\s*$/;

test("A1 rows are there, every field kept, importer rules accept them, row count unchanged", async () => {
  assert.equal(new Set(REP).size, 58);
  const imp = await import(path.join(__dirname, "..", "..", "tools", "deep-import.mjs"));
  const kb = imp.loadKB();
  for (const id of REP) {
    assert.ok(BY[id], "missing " + id);
    const r = full(id);
    assert.equal(r.status, "draft", id);
    assert.deepEqual(imp.structureRules(r, kb), [], id);
    for (const [f, t] of [["why", r.why], ...r.deep_points.map(t => ["deep", t]), ["time", r.time_hint], ...r.actions.map(t => ["action", t]), ...r.question_hooks.map(t => ["hook", t])]) {
      assert.ok(t.trim() === t && t.length > 0, id);
      assert.deepEqual(imp.textRules(f, t, r, kb).filter(x => !/^W/.test(x)), [], id + " " + f);
    }
  }
  assert.equal(ROWS.length, 18964); assert.equal(MAN.totals.rows, 18964);
});

test("A2 no cash-flow wording in the rewritten Thai actions / time_hint, no open-ended time_hint, no absolutes", () => {
  for (const id of REP) {
    const r = BY[id][0], k = BY[id][1];
    if (k.lang === "th") {
      for (const t of r.actions) assert.doesNotMatch(t, CASHFLOW, id + " action");
      assert.doesNotMatch(r.time_hint, CASHFLOW, id + " time_hint");
      assert.doesNotMatch(r.time_hint.trim(), OPEN_END, "time_hint ends open " + id);
      assert.ok(r.time_hint.length >= 40, "time_hint is a full sentence " + id);
    }
    for (const t of TEXT(r)) assert.doesNotMatch(t, /\bguarantee[sd]?\b|\bfor sure\b|\bdefinitely\b|รับประกัน|แน่นอนว่า|ต้องรวย|ชัวร์|保证|一定会|肯定会/i, id);
  }
});

test("A3 the delivered rows are pinned", () => {
  assert.equal(pin(REP.map(id => [BY[id][0]])), "U0WpdNaBCqDnlg89YCnaSI", "the delivered rows");
  assert.equal(MAN.import.rejected.length, 26); assert.equal(MAN.import.missing.length, 125);
});

test("A4 manifest / index follow the files; deep/ under the 36 MiB cap", () => {
  let total = 0;
  for (const [s, S] of Object.entries(MAN.systems)) for (const [l, L] of Object.entries(S.langs)) for (const [a, f] of Object.entries(L.files)) {
    const b = fs.readFileSync(path.join(DEEP, f.path));
    total += b.length;
    assert.deepEqual([f.bytes, f.sha256], [b.length, sha(b)], f.path);
    assert.equal(INDEX.files[s][l][a], f.path + "?v=" + sha(b).slice(0, 12));
  }
  assert.equal(MAN.totals.bytes, total);
  const all = total + ["index.json", "manifest.json"].reduce((n, f) => n + fs.statSync(path.join(DEEP, f)).size, 0);
  assert.ok(all <= 37748736, "deep/ over the cap");
});
