"use strict";
// tests/unit/deep-qa5a-1229.test.js - lane Q4 third pass, batch a (owner entry 230; backlog of PARKED 235), child of integ-deep-qa4-1229 06e08d26.
// Locked before the data commit (~/LENSIQ-field/evals/deep-qa5a-1229/, evals-locks/deep-qa5a-1229.sha256). No row text here, only ids, rules and digests.
// Batch a: Thai timing-only / recurring-frame rewrites (birthday, face), lek7 time_hints, face cash-flow wording.
// The 214 rows replace the same row ids (tools/deep-import.mjs --strict --partial --replace, importer unchanged):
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
  // birthday/th (32)
  "birthday.thai.day.0.money.na", "birthday.thai.day.2.money.na", "birthday.thai.day.2.wellbeing.na", "birthday.thai.day.3.family.na",
  "birthday.thai.day.3.love.na", "birthday.thai.day.3.money.na", "birthday.thai.day.3.overview.na", "birthday.thai.day.3.study.na",
  "birthday.thai.day.3.wellbeing.na", "birthday.thai.day.3.work.na", "birthday.thai.day.4.money.na", "birthday.thai.day.5.family.na",
  "birthday.thai.day.5.love.na", "birthday.thai.day.5.money.na", "birthday.thai.day.5.overview.na", "birthday.thai.day.5.study.na",
  "birthday.thai.day.5.wellbeing.na", "birthday.thai.day.5.work.na", "birthday.thai.day.6.family.na", "birthday.thai.day.6.love.na",
  "birthday.thai.day.6.money.na", "birthday.thai.day.6.overview.na", "birthday.thai.day.6.study.na", "birthday.thai.day.6.wellbeing.na",
  "birthday.thai.day.6.work.na", "birthday.thai.day.7.family.na", "birthday.thai.day.7.love.na", "birthday.thai.day.7.money.na",
  "birthday.thai.day.7.overview.na", "birthday.thai.day.7.study.na", "birthday.thai.day.7.wellbeing.na", "birthday.thai.day.7.work.na",
  // face/th (172)
  "face.age.21.study.na", "face.age.25.money.na", "face.age.31.love.na", "face.age.31.overview.na", "face.age.31.work.na", "face.age.35.love.na",
  "face.age.35.overview.na", "face.age.35.work.na", "face.age.41.overview.na", "face.age.41.work.na", "face.age.44.money.na", "face.age.44.overview.na",
  "face.age.44.work.na", "face.age.48.money.na", "face.age.48.overview.na", "face.age.48.work.na", "face.brow.gentle.family.na",
  "face.brow.gentle.love.na", "face.brow.gentle.overview.na", "face.brow.gentle.work.na", "face.brow.long.family.na", "face.brow.long.love.na",
  "face.brow.long.overview.na", "face.brow.long.work.na", "face.brow.note.high.family.na", "face.brow.note.high.love.na",
  "face.brow.note.high.overview.na", "face.brow.note.low.money.na", "face.brow.note.low.overview.na", "face.brow.note.low.work.na",
  "face.brow.short.money.na", "face.brow.straight.family.na", "face.brow.straight.work.na", "face.brow.sword.family.na", "face.brow.sword.love.na",
  "face.brow.sword.overview.na", "face.brow.sword.work.na", "face.brow.willow.family.na", "face.brow.willow.love.na", "face.brow.willow.overview.na",
  "face.chin.balanced.love.na", "face.chin.balanced.overview.na", "face.chin.balanced.work.na", "face.chin.broad.overview.na",
  "face.chin.pointed.overview.na", "face.eye.balanced.love.na", "face.eye.balanced.overview.na", "face.eye.balanced.work.na", "face.eye.deer.love.na",
  "face.eye.deer.work.na", "face.eye.note.close.overview.na", "face.eye.note.close.wellbeing.na", "face.eye.note.close.work.na",
  "face.eye.note.wide.overview.na", "face.eye.note.wide.study.na", "face.eye.note.wide.work.na", "face.eye.soft.love.na", "face.eye.soft.overview.na",
  "face.eye.tiger.love.na", "face.eye.tiger.work.na", "face.mountain.level.high.family.na", "face.mountain.level.high.overview.na",
  "face.mountain.level.high.work.na", "face.mountain.level.low.love.na", "face.mountain.level.low.overview.na", "face.mountain.level.low.work.na",
  "face.mountain.level.mid.overview.na", "face.mountain.level.mid.study.na", "face.mountain.level.mid.work.na", "face.mouth.balanced.love.na",
  "face.mouth.balanced.overview.na", "face.mouth.balanced.work.na", "face.mouth.cherry.love.na", "face.mouth.cherry.study.na",
  "face.mouth.full.family.na", "face.mouth.full.love.na", "face.mouth.full.overview.na", "face.mouth.lip.lowerFull.love.na",
  "face.mouth.lip.lowerFull.overview.na", "face.mouth.lip.upperFull.family.na", "face.mouth.lip.upperFull.love.na",
  "face.mouth.lip.upperFull.overview.na", "face.mouth.moon.love.na", "face.mouth.moon.overview.na", "face.mouth.note.level.love.na",
  "face.mouth.note.level.overview.na", "face.mouth.note.level.wellbeing.na", "face.mouth.note.up.love.na", "face.mouth.note.up.overview.na",
  "face.mouth.small.love.na", "face.mouth.small.overview.na", "face.mouth.square.love.na", "face.mouth.square.overview.na", "face.mouth.square.work.na",
  "face.mouth.wide.love.na", "face.mouth.wide.overview.na", "face.mouth.wide.work.na", "face.nose.balanced.money.na", "face.nose.balanced.overview.na",
  "face.nose.balanced.work.na", "face.nose.compact.money.na", "face.nose.compact.overview.na", "face.nose.compact.work.na", "face.nose.gall.money.na",
  "face.nose.gall.work.na", "face.nose.lion.money.na", "face.nose.lion.overview.na", "face.nose.lion.work.na", "face.nose.refined.money.na",
  "face.nose.refined.overview.na", "face.nose.refined.work.na", "face.nose.tube.money.na", "face.nose.tube.work.na",
  "face.palace.caibo.high.overview.na", "face.palace.caibo.low.money.na", "face.palace.caibo.low.overview.na", "face.palace.caibo.mid.money.na",
  "face.palace.caibo.mid.overview.na", "face.palace.fude.high.wellbeing.na", "face.palace.fude.low.money.na", "face.palace.fumu.low.study.na",
  "face.palace.fuqi.high.family.na", "face.palace.fuqi.high.love.na", "face.palace.fuqi.high.overview.na", "face.palace.fuqi.low.family.na",
  "face.palace.fuqi.low.love.na", "face.palace.fuqi.low.overview.na", "face.palace.fuqi.mid.family.na", "face.palace.fuqi.mid.love.na",
  "face.palace.fuqi.mid.overview.na", "face.palace.guanlu.high.money.na", "face.palace.jie.high.overview.na", "face.palace.jie.high.wellbeing.na",
  "face.palace.jie.high.work.na", "face.palace.jie.mid.work.na", "face.palace.ming.high.love.na", "face.palace.ming.high.overview.na",
  "face.palace.ming.high.work.na", "face.palace.ming.low.overview.na", "face.palace.ming.low.work.na", "face.palace.qianyi.low.overview.na",
  "face.palace.tianzhai.low.overview.na", "face.palace.tianzhai.mid.money.na", "face.palace.xiongdi.high.family.na",
  "face.palace.xiongdi.high.overview.na", "face.palace.xiongdi.high.work.na", "face.palace.xiongdi.low.family.na",
  "face.palace.xiongdi.low.overview.na", "face.palace.xiongdi.low.work.na", "face.palace.xiongdi.mid.family.na", "face.palace.xiongdi.mid.overview.na",
  "face.palace.xiongdi.mid.work.na", "face.palace.zinv.high.family.na", "face.palace.zinv.high.love.na", "face.palace.zinv.high.overview.na",
  "face.palace.zinv.low.family.na", "face.palace.zinv.low.overview.na", "face.palace.zinv.low.study.na", "face.palace.zinv.mid.family.na",
  "face.palace.zinv.mid.love.na", "face.palace.zinv.mid.overview.na", "face.philtrum.short.overview.na", "face.philtrum.short.wellbeing.na",
  "face.philtrum.short.work.na", "face.river.level.high.love.na", "face.river.level.high.overview.na", "face.river.level.high.work.na",
  "face.river.level.low.love.na", "face.river.level.mid.money.na", "face.river.level.mid.overview.na", "face.river.level.mid.work.na",
  "face.zone.middle.money.na",
  // lek7/th (10)
  "lek7.l7.0.favourable.work.na", "lek7.l7.1.caution.money.na", "lek7.l7.1.caution.overview.na", "lek7.l7.1.caution.work.na",
  "lek7.l7.1.favourable.money.na", "lek7.l7.1.neutral.money.na", "lek7.l7.1.neutral.work.na", "lek7.l7.2.caution.overview.na",
  "lek7.l7.5.caution.overview.na", "lek7.l7.5.caution.work.na",
];
const full = id => { const [r, k] = BY[id]; return { ...k, ...r }; };
const TEXT = r => [r.why, ...r.deep_points, r.time_hint, ...r.actions, ...r.question_hooks];
const CASHFLOW = new RegExp(["โอน", "กันเงิน", "กันงบ", "กันค่า", "วงเงิน", "จัดสรร", "ตัดรายจ่าย", "ตัดงบ", "ลดรายจ่าย", "ตั้งงบ", "แบ่งเก็บ", "ยอดเก็บ",
  "ตั้งเพดาน", "กำหนดงบ", "แบ่งงบ", "ซองออม", "ยอดออม", "ตั้งเป้าหมายเก็บ", "ตั้งยอด", "กำหนดหมวดเงิน", "ตัดเงินอัตโนมัติ"].join("|"));
const OPEN_END = /(หาก|ถ้า|เมื่อ|ก่อน|หลัง|หรือ|และ|ที่)\s*$/;

test("A1 rows are there, every field kept, importer rules accept them, row count unchanged", async () => {
  assert.equal(new Set(REP).size, 214);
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
  assert.equal(pin(REP.map(id => [BY[id][0]])), "vVUXm6qKNtcocZZdwuOHyg", "the delivered rows");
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
