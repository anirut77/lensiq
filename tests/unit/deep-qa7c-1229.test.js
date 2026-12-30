"use strict";
// tests/unit/deep-qa7c-1229.test.js - lane Q4 fourth pass, batch c (owner entry 230; backlog of PARKED 235), child of integ-deep-qa5-1229 bc3b9d96.
// Locked before the data commit (~/LENSIQ-field/evals/deep-qa7c-1229/, evals-locks/deep-qa7c-1229.sha256). No row text here, only ids, rules and digests.
// EN repeated openings R1-R10 varied, 6 desynced birthday EN/ZH time_hints re-synced to their Thai, 5 zodiac Thai timing-only time_hints completed with EN/ZH, face.palace.tianzhai.high.love Thai fragment completed
// The 62 rows replace the same row ids (tools/deep-import.mjs --strict --partial --replace, importer unchanged):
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
  // astro/en (4)
  "astro.day.house.3.family.na.en", "astro.day.house.7.money.na.en", "astro.day.house.8.overview.na.en", "astro.day.house.9.money.na.en",
  // birthday/en (20)
  "birthday.thai.day.0.family.na.en", "birthday.thai.day.0.overview.na.en", "birthday.thai.day.0.study.na.en", "birthday.thai.day.0.wellbeing.na.en",
  "birthday.thai.day.0.work.na.en", "birthday.thai.day.1.family.na.en", "birthday.thai.day.1.study.na.en", "birthday.thai.day.1.work.na.en",
  "birthday.thai.day.3.family.na.en", "birthday.thai.day.3.love.na.en", "birthday.thai.day.3.study.na.en", "birthday.thai.day.4.family.na.en",
  "birthday.thai.day.4.love.na.en", "birthday.thai.day.4.money.na.en", "birthday.thai.day.4.overview.na.en", "birthday.thai.day.4.wellbeing.na.en",
  "birthday.thai.day.5.family.na.en", "birthday.thai.day.6.love.na.en", "birthday.thai.day.6.money.na.en", "birthday.thai.day.6.overview.na.en",
  // birthday/zh (6)
  "birthday.thai.day.1.family.na.zh", "birthday.thai.day.1.study.na.zh", "birthday.thai.day.1.work.na.zh", "birthday.thai.day.4.family.na.zh",
  "birthday.thai.day.4.love.na.zh", "birthday.thai.day.4.wellbeing.na.zh",
  // dream/en (3)
  "dream.ancestor.wellbeing.na.en", "dream.boat.love.na.en", "dream.merit.wellbeing.na.en",
  // face/en (3)
  "face.eye.balanced.overview.na.en", "face.palace.tianzhai.high.love.na.en", "face.zone.lower.overview.na.en",
  // face/th (1)
  "face.palace.tianzhai.high.love.na",
  // face/zh (2)
  "face.eye.balanced.overview.na.zh", "face.palace.tianzhai.high.love.na.zh",
  // fengshui/en (3)
  "fengshui.rec.door.SE.money.na.en", "fengshui.room.door.S.s4.study.na.en", "fengshui.room.living.S.s6.family.na.en",
  // palm/en (5)
  "palm.bagua.kun.love.na.en", "palm.fate.deep.money.na.en", "palm.head.deep.work.na.en", "palm.head.straight.study.na.en",
  "palm.minor.marriage.yes.family.na.en",
  // zodiac/en (5)
  "zodiac.animal.4.family.na.en", "zodiac.animal.4.study.na.en", "zodiac.animal.4.work.na.en", "zodiac.animal.5.love.na.en",
  "zodiac.animal.5.study.na.en",
  // zodiac/th (5)
  "zodiac.animal.4.family.na", "zodiac.animal.4.study.na", "zodiac.animal.4.work.na", "zodiac.animal.5.love.na", "zodiac.animal.5.study.na",
  // zodiac/zh (5)
  "zodiac.animal.4.family.na.zh", "zodiac.animal.4.study.na.zh", "zodiac.animal.4.work.na.zh", "zodiac.animal.5.love.na.zh",
  "zodiac.animal.5.study.na.zh",
];
const full = id => { const [r, k] = BY[id]; return { ...k, ...r }; };
const TEXT = r => [r.why, ...r.deep_points, r.time_hint, ...r.actions, ...r.question_hooks];
const CASHFLOW = new RegExp(["โอน", "กันเงิน", "กันงบ", "กันค่า", "วงเงิน", "จัดสรร", "ตัดรายจ่าย", "ตัดงบ", "ลดรายจ่าย", "ตั้งงบ", "แบ่งเก็บ", "ยอดเก็บ",
  "ตั้งเพดาน", "กำหนดงบ", "แบ่งงบ", "ซองออม", "ยอดออม", "ตั้งเป้าหมายเก็บ", "ตั้งยอด", "กำหนดหมวดเงิน", "ตัดเงินอัตโนมัติ"].join("|"));
const OPEN_END = /(หาก|ถ้า|เมื่อ|ก่อน|หลัง|หรือ|และ|ที่)\s*$/;

test("A1 rows are there, every field kept, importer rules accept them, row count unchanged", async () => {
  assert.equal(new Set(REP).size, 62);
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
  assert.equal(pin(REP.map(id => [BY[id][0]])), "Kdyy7GtIXRclB8RFU1dHWM", "the delivered rows");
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
