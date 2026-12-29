"use strict";
// tests/unit/deep-qa4-1229.test.js - lane Q4 second pass (owner entry 230; backlog of PARKED 233 / 235), child of integ-deep-qa4-1229 34773a32.
// Locked before the data commit (~/LENSIQ-field/evals/deep-qa4-1229/, evals-locks/deep-qa4-1229.sha256). No row text here, only ids, rules and digests.
// The 75 rows of ~/Desktop/LENSIQ-review/deep-qa4-1229/ replace the same row ids
// (tools/deep-import.mjs --strict --partial --replace, importer unchanged):
// Q1 backlog time_hints, Q1 F-class money rows, Thai cash-flow wording, EN Maha Taksa / Rahu / Taksa glosses, ZH F rows.
//   A1 ids present, every required field kept, status draft, row count unchanged (18964); the importer's own structure and text rules accept each row
//   A2 banned patterns absent in the rewritten rows (cash-flow instructions in actions / time_hint, transfers, fortune absolutes, "guarantee" wording,
//      unfinished conditionals), English rows carry no unexplained "Maha Taksa" bare label in the rows that audit named
//   A3 every other row byte-identical to the Q1 branch (digest); the 168 delivered rows pinned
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
const TH_IDS = [
  "birthday.thai.day.0.money.na", "birthday.thai.day.1.money.na", "birthday.thai.day.5.money.na",
  "birthday.thai.day.6.money.na", "dream.laugh.money.na", "fengshui.room.bath.NW.s9.family.na",
  "luckycolor.GOALS.work.work.na", "luckycolor.red.money.na", "numbers.pair.68.money.na",
  "numbers.sum.71.family.na", "numbers.sum.84.money.na", "pet.species.dog.money.na",
  "planner.ordain.overview.na", "taksa.maha.6.kalakini.money.na", "taksa.maha.6.mula.money.na",
  "tarot.m01.money.upright", "tarot.pentacles04.money.reversed", "tarot.pentacles06.money.reversed",
  "tarot.pentacles08.love.reversed", "tarot.wands09.wellbeing.upright", "tarot.wands09.work.reversed",
  "zodiac.animal.11.money.na", "zodiac.animal.4.money.na",
];
const EN_IDS = [
  "bazi.el.lo.wood.overview.na.en", "compat.bazi.dm.ctrl.overview.na.en", "compatn.bazi.combo.family.na.en",
  "dream.merit.wellbeing.na.en", "face.palace.caibo.high.money.na.en", "fengshui.rec.door.SW.love.na.en",
  "lifegraph.lg.maha.1.family.na.en", "lifegraph.lg.maha.2.love.na.en", "lifegraph.lg.maha.2.work.na.en",
  "lifegraph.lg.maha.3.study.na.en", "lifegraph.lg.maha.4.money.na.en", "lifegraph.lg.maha.6.love.na.en",
  "lifegraph.lg.maha.7.overview.na.en", "lifegraph.lg.maha.8.work.na.en", "lifegraph.lg.now.love.neutral.love.na.en",
  "luckycolor.black.money.na.en", "luckycolor.cream.family.na.en", "luckycolor.grey.overview.na.en",
  "luckycolor.kalakini.work.na.en", "luckycolor.white.overview.na.en", "luckycolor.yellow.love.na.en",
  "numbers.sum.27.family.na.en", "palm.minor.bracelet.yes.money.na.en", "planner.bdaymerit.birth.overview.na.en",
  "planner.bdaymerit.family.na.en", "taksa.maha.1.boriwan.overview.na.en", "taksa.maha.2.montri.work.na.en",
  "taksa.maha.2.mula.family.na.en", "taksa.maha.2.sri.love.na.en", "taksa.maha.4.boriwan.love.na.en",
  "taksa.maha.5.boriwan.work.na.en", "taksa.maha.5.kalakini.study.na.en", "taksa.maha.5.montri.study.na.en",
  "taksa.maha.5.mula.family.na.en", "taksa.maha.5.utsaha.study.na.en", "taksa.maha.6.ayu.wellbeing.na.en",
  "taksa.maha.6.utsaha.work.na.en", "taksa.maha.7.ayu.overview.na.en", "taksa.maha.7.det.money.na.en",
  "taksa.maha.8.boriwan.love.na.en", "taksa.tk.boriwan.8.overview.na.en", "taksa.tk.sri.8.money.na.en",
  "tarot.pentacles06.money.reversed.en", "zodiac.animal.6.money.na.en",
];
const ZH_IDS = [
  "birthday.thai.day.0.money.na.zh", "birthday.thai.day.1.money.na.zh", "birthday.thai.day.5.money.na.zh",
  "birthday.thai.day.6.money.na.zh", "dream.elephant.money.na.zh", "face.palace.caibo.mid.money.na.zh",
  "iching.9.money.na.zh", "lek7.l7.1.favourable.money.na.zh",
];
const REP = [...TH_IDS, ...EN_IDS, ...ZH_IDS];
const full = id => { const [r, k] = BY[id]; return { ...k, ...r }; };
const TEXT = r => [r.why, ...r.deep_points, r.time_hint, ...r.actions, ...r.question_hooks];
const CASHFLOW = new RegExp(["โอน", "กันเงิน", "กันงบ", "กันค่า", "วงเงิน", "จัดสรร", "ตัดรายจ่าย", "ตัดงบ", "ลดรายจ่าย", "ตั้งงบ", "แบ่งเก็บ", "ยอดเก็บ",
  "ตั้งเพดาน", "กำหนดงบ", "แบ่งงบ", "ซองออม", "ยอดออม"].join("|"));
const OPEN_END = /(หาก|ถ้า|เมื่อ|ก่อน|หลัง|หรือ|และ|ที่)\s*$/;

test("A1 rows are there, every field kept, importer rules accept them, row count unchanged", async () => {
  assert.equal(new Set(REP).size, 75);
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

test("A2 no cash-flow wording in actions / time_hint, no open-ended time_hint, EN glosses present", () => {
  for (const id of TH_IDS) {
    const r = BY[id][0];
    for (const t of r.actions) assert.doesNotMatch(t, CASHFLOW, id + " action");
    assert.doesNotMatch(r.time_hint, CASHFLOW, id + " time_hint");
    assert.doesNotMatch(r.time_hint.trim(), OPEN_END, "time_hint ends open " + id);
    assert.doesNotMatch(r.time_hint.trim(), /(หาก|ถ้า)\S*$/, id);
  }
  for (const id of EN_IDS) {
    const r = BY[id][0];
    if (/maha/.test(id)) assert.match(r.item_name, /life-stage cycle/, id);
    for (const t of TEXT(r)) assert.doesNotMatch(t, /\bguarantee[sd]?\b|\bfor sure\b|\bdefinitely\b|\bco-sign|automatic transfer/i, id);
  }
  for (const id of ZH_IDS) for (const t of TEXT(BY[id][0])) assert.doesNotMatch(t, /保证|一定会|肯定会|自动转|储蓄信封/, id);
  assert.match(BY["luckycolor.grey.overview.na.en"][0].why, /Rahu, the shadow planet/);
  assert.match(BY["luckycolor.white.overview.na.en"][0].why, /Taksa color set \(a Thai/);
});

test("A3 every other row byte-identical to the Q3 branch; the delivered rows pinned", () => {
  const rep = new Set(REP);
  const OTHER = ROWS.filter(([r]) => !rep.has(r.row_id));
  assert.equal(OTHER.length, 18964 - REP.length);
  assert.equal(pin(OTHER), "AbV5japF5TfEQZkAvrj60s", "the other rows as on integ-deep-qa3-1229 34773a32");
  assert.equal(pin(REP.map(id => [BY[id][0]])), "8_iDRwJesZ9Q2U3s008whr", "the delivered rows");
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
  assert.equal(MAN.totals.bytes, total); assert.equal(total, 33118241);
  const all = total + ["index.json", "manifest.json"].reduce((n, f) => n + fs.statSync(path.join(DEEP, f)).size, 0);
  assert.equal(all, 33241586); assert.ok(all <= 37748736); assert.equal(37748736 - all, 4507150);
});
