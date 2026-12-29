"use strict";
// tests/unit/deep-qa6d-1229.test.js - lane Q4 third pass, batch d (owner entry 230; backlog of PARKED 235), child of integ-deep-qa5-1229 bc3b9d96.
// Locked before the data commit (~/LENSIQ-field/evals/deep-qa6d-1229/, evals-locks/deep-qa6d-1229.sha256). No row text here, only ids, rules and digests.
// Q4 Thai time_hint fragments completed, fengshui (63 rows)
// The 63 rows replace the same row ids (tools/deep-import.mjs --strict --partial --replace, importer unchanged):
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
  // fengshui/th (63)
  "fengshui.month.center.2.family.na", "fengshui.month.center.3.overview.na", "fengshui.month.center.4.love.na", "fengshui.month.center.4.overview.na",
  "fengshui.month.center.6.overview.na", "fengshui.month.center.6.work.na", "fengshui.month.center.7.overview.na", "fengshui.rec.door.NW.overview.na",
  "fengshui.room.bath.C.s3.overview.na", "fengshui.room.bath.C.s3.work.na", "fengshui.room.bath.C.s4.love.na", "fengshui.room.bath.E.s4.love.na",
  "fengshui.room.bath.E.s9.family.na", "fengshui.room.bath.N.s7.work.na", "fengshui.room.bath.N.s9.overview.na", "fengshui.room.bath.N.s9.work.na",
  "fengshui.room.bath.NE.s3.family.na", "fengshui.room.bath.NE.s3.work.na", "fengshui.room.bath.NE.s6.study.na", "fengshui.room.bath.NE.s6.work.na",
  "fengshui.room.bath.NW.s5.overview.na", "fengshui.room.bath.NW.s9.overview.na", "fengshui.room.bath.NW.s9.work.na",
  "fengshui.room.bath.S.s9.family.na", "fengshui.room.bath.SE.s5.wellbeing.na", "fengshui.room.bath.W.s3.work.na", "fengshui.room.bed.N.s6.work.na",
  "fengshui.room.bed.NW.s7.money.na", "fengshui.room.bed.SE.s5.overview.na", "fengshui.room.bed.SW.s9.work.na", "fengshui.room.bed.W.s9.work.na",
  "fengshui.room.door.E.s2.wellbeing.na", "fengshui.room.door.N.s5.overview.na", "fengshui.room.door.NE.s7.family.na",
  "fengshui.room.door.NE.s8.overview.na", "fengshui.room.door.NE.s9.overview.na", "fengshui.room.door.NE.s9.work.na",
  "fengshui.room.door.NW.s1.work.na", "fengshui.room.door.NW.s2.family.na", "fengshui.room.door.W.s7.family.na", "fengshui.room.door.W.s7.money.na",
  "fengshui.room.door.W.s8.overview.na", "fengshui.room.door.W.s9.overview.na", "fengshui.room.door.W.s9.work.na",
  "fengshui.room.kitchen.N.s3.family.na", "fengshui.room.kitchen.NE.s2.study.na", "fengshui.room.kitchen.SW.s9.overview.na",
  "fengshui.room.kitchen.W.s3.overview.na", "fengshui.room.living.E.s3.family.na", "fengshui.room.living.E.s3.wellbeing.na",
  "fengshui.room.living.E.s4.love.na", "fengshui.room.living.E.s6.overview.na", "fengshui.room.living.E.s7.family.na",
  "fengshui.room.living.N.s9.overview.na", "fengshui.room.living.NW.s3.work.na", "fengshui.room.living.NW.s5.overview.na",
  "fengshui.room.living.W.s9.work.na", "fengshui.room.work.NW.s9.work.na", "fengshui.room.work.S.s4.work.na", "fengshui.room.work.S.s6.work.na",
  "fengshui.room.work.S.s7.work.na", "fengshui.room.work.SE.s7.work.na", "fengshui.room.work.SE.s8.work.na",
];
const full = id => { const [r, k] = BY[id]; return { ...k, ...r }; };
const TEXT = r => [r.why, ...r.deep_points, r.time_hint, ...r.actions, ...r.question_hooks];
const CASHFLOW = new RegExp(["โอน", "กันเงิน", "กันงบ", "กันค่า", "วงเงิน", "จัดสรร", "ตัดรายจ่าย", "ตัดงบ", "ลดรายจ่าย", "ตั้งงบ", "แบ่งเก็บ", "ยอดเก็บ",
  "ตั้งเพดาน", "กำหนดงบ", "แบ่งงบ", "ซองออม", "ยอดออม", "ตั้งเป้าหมายเก็บ", "ตั้งยอด", "กำหนดหมวดเงิน", "ตัดเงินอัตโนมัติ"].join("|"));
const OPEN_END = /(หาก|ถ้า|เมื่อ|ก่อน|หลัง|หรือ|และ|ที่)\s*$/;

test("A1 rows are there, every field kept, importer rules accept them, row count unchanged", async () => {
  assert.equal(new Set(REP).size, 63);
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
  assert.equal(pin(REP.map(id => [BY[id][0]])), "6rKuDWoK-wYs95pn4kaHh7", "the delivered rows");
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
