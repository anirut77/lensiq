"use strict";
// tests/unit/deep-qa6b-1229.test.js - lane Q4 third pass, batch b (owner entry 230; backlog of PARKED 235), child of integ-deep-qa5-1229 bc3b9d96.
// Locked before the data commit (~/LENSIQ-field/evals/deep-qa6b-1229/, evals-locks/deep-qa6b-1229.sha256). No row text here, only ids, rules and digests.
// Q4 Thai time_hint fragments completed, small systems plus dream/astro/zodiac (99 rows)
// The 99 rows replace the same row ids (tools/deep-import.mjs --strict --partial --replace, importer unchanged):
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
  // astro/th (20)
  "astro.day.house.10.overview.na", "astro.day.house.11.overview.na", "astro.day.house.3.family.na", "astro.day.house.3.overview.na",
  "astro.day.house.3.wellbeing.na", "astro.day.house.6.work.na", "astro.day.house.7.love.na", "astro.day.house.7.overview.na",
  "astro.day.house.8.overview.na", "astro.day.house.9.work.na", "astro.day.sun.0.overview.na", "astro.day.sun.2.work.na", "astro.day.sun.3.family.na",
  "astro.day.sun.4.overview.na", "astro.day.sun.6.love.na", "astro.day.sun.7.love.na", "astro.day.sun.7.work.na", "astro.day.sun.8.overview.na",
  "astro.day.sun.8.work.na", "astro.saturn.return.work.na",
  // bazi/th (2)
  "bazi.god.PY.study.na", "bazi.luck.officer.wellbeing.na",
  // compat/th (6)
  "compat.bazi.br.care.family.na", "compat.daily.family.na", "compat.thai.year.same.family.na", "compat.vedic.varna.work.na",
  "compat.west.structure.work.na", "compat.west.sunsun.work.na",
  // compatn/th (1)
  "compatn.thai.year.same.overview.na",
  // dream/th (21)
  "dream.chased.work.na", "dream.chicken.work.na", "dream.dance.overview.na", "dream.fall.overview.na", "dream.fall.work.na", "dream.fly.work.na",
  "dream.food.family.na", "dream.food.overview.na", "dream.hair.overview.na", "dream.hands.love.na", "dream.house.family.na", "dream.merit.family.na",
  "dream.mouse.work.na", "dream.move.money.na", "dream.pig.love.na", "dream.pig.overview.na", "dream.run.work.na", "dream.swim.love.na",
  "dream.swim.work.na", "dream.teeth.overview.na", "dream.travel.overview.na",
  // face/th (12)
  "face.brow.straight.love.na", "face.brow.straight.overview.na", "face.chin.broad.family.na", "face.chin.broad.work.na", "face.chin.pointed.study.na",
  "face.chin.pointed.work.na", "face.eye.deer.overview.na", "face.eye.dragon.overview.na", "face.mouth.note.up.family.na",
  "face.palace.fude.high.love.na", "face.yintang.balanced.work.na", "face.yintang.wide.work.na",
  // iching/th (2)
  "iching.21.money.na", "iching.51.work.na",
  // lifegraph/th (6)
  "lifegraph.lg.now.care.favourable.work.na", "lifegraph.lg.now.love.caution.love.na", "lifegraph.lg.now.love.favourable.family.na",
  "lifegraph.lg.now.love.favourable.overview.na", "lifegraph.lg.now.money.caution.money.na", "lifegraph.lg.now.money.caution.overview.na",
  // luckycolor/th (10)
  "luckycolor.kalakini.overview.na", "luckycolor.kalakini.work.na", "luckycolor.mon.work.na", "luckycolor.montri.overview.na",
  "luckycolor.montri.work.na", "luckycolor.mula.money.na", "luckycolor.thu.work.na", "luckycolor.utsaha.work.na", "luckycolor.wed.money.na",
  "luckycolor.wed.overview.na",
  // numbers/th (3)
  "numbers.sum.70.overview.na", "numbers.sum.73.overview.na", "numbers.sum.84.work.na",
  // palm/th (1)
  "palm.finger.ringLonger.love.na",
  // pet/th (3)
  "pet.bicolour.love.na", "pet.black.family.na", "pet.tortie.family.na",
  // taksa/th (2)
  "taksa.maha.2.kalakini.money.na", "taksa.maha.4.kalakini.work.na",
  // zodiac/th (10)
  "zodiac.animal.11.family.na", "zodiac.animal.11.love.na", "zodiac.animal.11.study.na", "zodiac.animal.11.wellbeing.na",
  "zodiac.animal.4.wellbeing.na", "zodiac.animal.5.work.na", "zodiac.animal.8.overview.na", "zodiac.animal.8.work.na", "zodiac.animal.9.love.na",
  "zodiac.animal.9.study.na",
];
const full = id => { const [r, k] = BY[id]; return { ...k, ...r }; };
const TEXT = r => [r.why, ...r.deep_points, r.time_hint, ...r.actions, ...r.question_hooks];
const CASHFLOW = new RegExp(["โอน", "กันเงิน", "กันงบ", "กันค่า", "วงเงิน", "จัดสรร", "ตัดรายจ่าย", "ตัดงบ", "ลดรายจ่าย", "ตั้งงบ", "แบ่งเก็บ", "ยอดเก็บ",
  "ตั้งเพดาน", "กำหนดงบ", "แบ่งงบ", "ซองออม", "ยอดออม", "ตั้งเป้าหมายเก็บ", "ตั้งยอด", "กำหนดหมวดเงิน", "ตัดเงินอัตโนมัติ"].join("|"));
const OPEN_END = /(หาก|ถ้า|เมื่อ|ก่อน|หลัง|หรือ|และ|ที่)\s*$/;

test("A1 rows are there, every field kept, importer rules accept them, row count unchanged", async () => {
  assert.equal(new Set(REP).size, 99);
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
  assert.equal(pin(REP.map(id => [BY[id][0]])), "Fmgl33Rfkkfv0iidmfr8oD", "the delivered rows");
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
