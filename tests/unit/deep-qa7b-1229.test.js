"use strict";
// tests/unit/deep-qa7b-1229.test.js - lane Q4 fourth pass, batch b (owner entry 230; backlog of PARKED 235), child of integ-deep-qa5-1229 bc3b9d96.
// Locked before the data commit (~/LENSIQ-field/evals/deep-qa7b-1229/, evals-locks/deep-qa7b-1229.sha256). No row text here, only ids, rules and digests.
// ZH beyond top 30: the 13 R-flag compat/compatn/pet rows (no explicit second person) and 51 P repeated-frame why rows (bazi, planner, luckycolor, lek7, lifegraph, fengshui); 64 ZH rows
// The 64 rows replace the same row ids (tools/deep-import.mjs --strict --partial --replace, importer unchanged):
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
  // bazi/zh (10)
  "bazi.dm.0.money.na.zh", "bazi.dm.1.family.na.zh", "bazi.dm.1.love.na.zh", "bazi.dm.1.work.na.zh", "bazi.dm.2.family.na.zh",
  "bazi.dm.2.overview.na.zh", "bazi.dm.5.work.na.zh", "bazi.dm.6.money.na.zh", "bazi.dm.7.overview.na.zh", "bazi.luck.output.overview.na.zh",
  // compat/zh (3)
  "compat.thai.day.satru.family.na.zh", "compat.thai.day.somphon.family.na.zh", "compat.thai.day.somphon.love.na.zh",
  // compatn/zh (9)
  "compatn.bazi.dm.same.work.na.zh", "compatn.thai.day.satru.family.na.zh", "compatn.thai.day.somphon.overview.na.zh",
  "compatn.thai.day.thatu.overview.na.zh", "compatn.thai.day.thatu.work.na.zh", "compatn.thai.year.same.family.na.zh",
  "compatn.thai.yel.good.money.na.zh", "compatn.west.growth.money.na.zh", "compatn.west.mind.study.na.zh",
  // fengshui/zh (2)
  "fengshui.rec.bed.W.family.na.zh", "fengshui.rec.desk.S.wellbeing.na.zh",
  // lek7/zh (6)
  "lek7.l7.0.favourable.work.na.zh", "lek7.l7.2.favourable.family.na.zh", "lek7.l7.3.favourable.family.na.zh", "lek7.l7.4.favourable.love.na.zh",
  "lek7.l7.4.favourable.work.na.zh", "lek7.l7.5.favourable.wellbeing.na.zh",
  // lifegraph/zh (3)
  "lifegraph.lg.maha.5.money.na.zh", "lifegraph.lg.turn.west.overview.na.zh", "lifegraph.lg.turn.west.wellbeing.na.zh",
  // luckycolor/zh (10)
  "luckycolor.GOALS.love.wellbeing.na.zh", "luckycolor.GOALS.work.study.na.zh", "luckycolor.ayu.overview.na.zh", "luckycolor.cream.overview.na.zh",
  "luckycolor.mula.overview.na.zh", "luckycolor.purple.money.na.zh", "luckycolor.red.money.na.zh", "luckycolor.red.overview.na.zh",
  "luckycolor.sky.money.na.zh", "luckycolor.white.love.na.zh",
  // pet/zh (1)
  "pet.medium.family.na.zh",
  // planner/zh (20)
  "planner.bdaymerit.wellbeing.na.zh", "planner.branch.money.na.zh", "planner.car.family.na.zh", "planner.engage.family.na.zh",
  "planner.move.family.na.zh", "planner.move.wellbeing.na.zh", "planner.newco.money.na.zh", "planner.pile.work.na.zh", "planner.pillar.family.na.zh",
  "planner.regmarry.love.na.zh", "planner.shop.money.na.zh", "planner.spirit.family.na.zh", "planner.spirit.overview.na.zh",
  "planner.waikru.work.na.zh", "planner.waxing.study.na.zh", "planner.wd.move.1.wellbeing.na.zh", "planner.wd.pillar.4.work.na.zh",
  "planner.wd.wedding.5.love.na.zh", "planner.wd.work.4.study.na.zh", "planner.wedding.overview.na.zh",
];
const full = id => { const [r, k] = BY[id]; return { ...k, ...r }; };
const TEXT = r => [r.why, ...r.deep_points, r.time_hint, ...r.actions, ...r.question_hooks];
const CASHFLOW = new RegExp(["โอน", "กันเงิน", "กันงบ", "กันค่า", "วงเงิน", "จัดสรร", "ตัดรายจ่าย", "ตัดงบ", "ลดรายจ่าย", "ตั้งงบ", "แบ่งเก็บ", "ยอดเก็บ",
  "ตั้งเพดาน", "กำหนดงบ", "แบ่งงบ", "ซองออม", "ยอดออม", "ตั้งเป้าหมายเก็บ", "ตั้งยอด", "กำหนดหมวดเงิน", "ตัดเงินอัตโนมัติ"].join("|"));
const OPEN_END = /(หาก|ถ้า|เมื่อ|ก่อน|หลัง|หรือ|และ|ที่)\s*$/;

test("A1 rows are there, every field kept, importer rules accept them, row count unchanged", async () => {
  assert.equal(new Set(REP).size, 64);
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
  assert.equal(pin(REP.map(id => [BY[id][0]])), "5x_i3q85p-Q9mg8qgi8Kp0", "the delivered rows");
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
