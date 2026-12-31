"use strict";
// tests/unit/deep-qa3-1229.test.js - lane Q3 (Codex full deep audits qa/deep-full/*, owner entry 229 Q3), child of integ-deep-qa1-1228 7f899436.
// Locked before the data commit (~/LENSIQ-field/evals/deep-qa3-1229/, evals-locks/deep-qa3-1229.sha256). No row text here, only ids, rules and digests.
// The 168 rows of ~/Desktop/LENSIQ-review/deep-qa3-1229/ replace the same row ids (tools/deep-import.mjs --strict --replace, importer unchanged):
// the ranked rows of the three Thai reports (108 distinct Thai rows; 4 more were already rewritten by Q1) the English audit's top 30 and the Chinese audit's top 30 (relock1 of this phase, before any data commit: ZH added).
//   A1 ids present, every required field kept, status draft, row count unchanged (18964); the importer's own structure and text rules accept each row
//   A2 banned patterns absent in the rewritten rows (cash-flow instructions in actions / time_hint, transfers, fortune absolutes, "guarantee" wording,
//      unfinished conditionals), English rows carry no unexplained "Maha Taksa" bare label in the rows that audit named
//   A3 every other row byte-identical to the Q1 branch (digest); the 168 delivered rows pinned
//   A4 manifest / index follow the files; deep/ under the 36 MiB cap
// RE-LOCK relock10 (2026-12-31, lane A integ-train-deep-b1-1231, owner order Tum 31 Dec; ~/LENSIQ-field/evals/deep-qa3-1229/relock10/):
//   value only: the pinned deep digests / byte totals follow the 10 PASS Thai rows of deep-jan/batch1 (imported --strict --partial --replace).
//   Exact values stay exact values; the 16-byte window, 36 MiB cap and every assertion text unchanged; nothing loosened; no row text.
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
  "astro.day.house.1.money.na", "astro.day.sun.1.money.na", "astro.day.sun.5.money.na", "astro.day.sun.8.money.na",
  "astro.day.sun.9.money.na", "astro.el.earth.money.na", "astro.sun.1.money.na", "astro.sun.9.money.na", "bazi.dm.0.money.na",
  "bazi.dm.4.money.na", "bazi.el.lo.earth.money.na", "bazi.god.PC.money.na", "compat.thai.yel.care.money.na",
  "compat.vedic.bhakoot.money.na", "dream.TOPICS.money.money.na", "dream.ant.money.na", "dream.bag.money.na", "dream.elder.money.na",
  "dream.elephant.money.na", "dream.flood.money.na", "dream.gold.money.na", "dream.horse.money.na", "dream.pig.money.na",
  "dream.plane.money.na", "dream.run.money.na", "dream.sym.money.money.na", "dream.turtle.money.na", "dream.wind.money.na",
  "face.age.48.money.na", "face.brow.note.low.money.na", "face.nose.gall.money.na", "face.palace.caibo.high.money.na",
  "face.palace.caibo.high.overview.na", "face.palace.caibo.mid.money.na", "face.palace.caibo.mid.overview.na",
  "face.zone.middle.money.na", "fengshui.month.center.8.money.na", "fengshui.room.bath.C.s8.money.na",
  "fengshui.room.bath.E.s8.money.na", "fengshui.room.bath.SE.s8.money.na", "fengshui.room.bed.C.s8.money.na",
  "fengshui.room.bed.NE.s8.money.na", "fengshui.room.bed.S.s8.money.na", "fengshui.room.bed.W.s8.money.na",
  "fengshui.room.door.C.s8.money.na", "fengshui.room.door.N.s8.money.na", "fengshui.room.door.S.s1.money.na",
  "fengshui.room.kitchen.S.s8.money.na", "fengshui.room.living.C.s8.money.na", "fengshui.room.work.C.s8.money.na",
  "fengshui.year.center.8.money.na", "iching.23.money.na", "iching.26.money.na", "iching.3.money.na", "iching.33.money.na",
  "iching.39.money.na", "iching.41.money.na", "iching.47.money.na", "iching.55.money.na", "iching.60.money.na", "iching.63.money.na",
  "iching.9.money.na", "lek7.l7.1.caution.money.na", "lek7.l7.1.favourable.money.na", "lifegraph.lg.luck.wealth.money.na",
  "lifegraph.lg.maha.7.money.na", "lifegraph.lg.now.money.favourable.money.na", "luckycolor.black.money.na",
  "numbers.pair.08.overview.na", "numbers.pair.32.family.na", "numbers.pair.38.money.na", "numbers.pair.60.money.na",
  "numbers.pair.78.money.na", "numbers.pair.80.money.na", "numbers.sum.16.money.na", "numbers.sum.27.money.na",
  "numbers.sum.60.money.na", "numbers.sum.72.money.na", "numbers.sum.78.money.na", "numbers.sum.80.money.na",
  "palm.bagua.xun.money.na", "palm.fingerdom.apollo.overview.na", "palm.fingerdom.jupiter.overview.na",
  "palm.fingerdom.mercury.overview.na", "palm.fingerdom.saturn.overview.na", "palm.minor.bracelet.yes.money.na",
  "palm.minor.money.no.overview.na", "palm.minor.money.yes.overview.na", "palm.pinky.short.overview.na", "palm.spread.close.money.na",
  "planner.contract.overview.na", "planner.wd.contract.3.overview.na", "taksa.maha.2.montri.work.na", "taksa.maha.8.sri.overview.na",
  "taksa.tk.utsaha.8.money.na", "tarot.cups04.money.reversed", "tarot.cups09.money.upright", "tarot.cups12.family.reversed",
  "tarot.m03.money.reversed", "tarot.m03.money.upright", "tarot.m15.money.upright", "tarot.m21.money.reversed",
  "tarot.pentacles01.money.reversed", "tarot.pentacles08.money.upright", "tarot.pentacles09.money.reversed",
  "tarot.pentacles11.money.reversed", "tarot.swords06.money.reversed", "zodiac.animal.6.money.na",
];
const EN_IDS = [
  "bazi.dm.0.family.na.en", "bazi.dm.4.study.na.en", "bazi.dm.5.love.na.en", "bazi.dm.8.money.na.en", "bazi.el.lo.water.love.na.en",
  "dream.ancestor.wellbeing.na.en", "face.age.44.money.na.en", "fengshui.rec.bed.NW.love.na.en", "fengshui.rec.door.E.family.na.en",
  "fengshui.room.bath.NW.s6.family.na.en", "fengshui.room.door.S.s4.study.na.en", "fengshui.room.kitchen.SE.s6.money.na.en",
  "fengshui.room.living.SE.s1.money.na.en", "fengshui.room.living.SE.s6.work.na.en", "fengshui.room.work.E.s2.overview.na.en",
  "lifegraph.lg.luck.wealth.money.na.en", "lifegraph.lg.maha.8.overview.na.en", "lifegraph.lg.next.care.wellbeing.na.en",
  "luckycolor.kalakini.overview.na.en", "luckycolor.sky.money.na.en", "luckycolor.utsaha.study.na.en", "numbers.pair.27.money.na.en",
  "numbers.sum.27.money.na.en", "planner.bdaymerit.birth.family.na.en", "planner.bdaymerit.birth.wellbeing.na.en",
  "planner.bdaymerit.overview.na.en", "planner.contract.money.na.en", "planner.pl.ev.work.study.na.en", "planner.regmarry.love.na.en",
  "planner.zHarmony.love.na.en",
];
const ZH_IDS = [
  "face.river.level.mid.overview.na.zh", "palm.fingerdom.mercury.money.na.zh", "palm.fingerdom.saturn.wellbeing.na.zh",
  "dream.TOPICS.money.money.na.zh", "face.palace.caibo.high.overview.na.zh", "astro.day.sun.8.money.na.zh",
  "planner.wedding.month.love.na.zh", "fengshui.room.bath.W.s6.family.na.zh", "lifegraph.lg.now.money.favourable.money.na.zh",
  "fengshui.room.bath.C.s8.money.na.zh", "numbers.sum.46.money.na.zh", "numbers.sum.43.work.na.zh",
  "luckycolor.kalakini.wellbeing.na.zh", "fengshui.month.center.4.overview.na.zh", "fengshui.room.bath.SE.s6.money.na.zh",
  "fengshui.room.bath.C.s2.wellbeing.na.zh", "fengshui.room.living.SE.s8.money.na.zh", "fengshui.room.bed.N.s1.work.na.zh",
  "lifegraph.lg.now.care.neutral.wellbeing.na.zh", "lifegraph.lg.now.love.favourable.family.na.zh", "planner.wedding.love.na.zh",
  "bazi.dm.3.family.na.zh", "bazi.dm.2.money.na.zh", "bazi.dm.1.money.na.zh", "bazi.dm.3.study.na.zh", "bazi.dm.0.love.na.zh",
  "bazi.dm.0.family.na.zh", "bazi.dm.5.overview.na.zh", "bazi.god.SG.love.na.zh", "numbers.sum.69.love.na.zh",
];
const REP = [...TH_IDS, ...EN_IDS, ...ZH_IDS];
const full = id => { const [r, k] = BY[id]; return { ...k, ...r }; };
const TEXT = r => [r.why, ...r.deep_points, r.time_hint, ...r.actions, ...r.question_hooks];
const CASHFLOW = /โอน|กันเงิน|กันงบ|กันค่า|วงเงิน|จัดสรร|ตัดรายจ่าย|ตัดงบ|ลดรายจ่าย|ตั้งงบ|แบ่งเก็บ|ยอดเก็บ|ตั้งเพดาน|กำหนดงบ|แบ่งงบ|ซองออม|ยอดออม/;
const ABSOLUTE = /(?<!ไม่)แน่นอน|รับรองผล|รับรองว่า|การันตี|ชัวร์|ต้องรวย|รวยแน่/;
const EN_BAD = /\bguarantee[sd]?\b|\bfor sure\b|\bdefinitely\b|\bco-sign/i;

test("A1 the rewritten rows are all there, every field kept, importer rules accept them, row count unchanged", async () => {
  assert.equal(TH_IDS.length, 108); assert.equal(EN_IDS.length, 30); assert.equal(ZH_IDS.length, 30); assert.equal(new Set(REP).size, 168);
  const imp = await import(path.join(__dirname, "..", "..", "tools", "deep-import.mjs"));
  const kb = imp.loadKB();
  for (const id of REP) {
    assert.ok(BY[id], "missing " + id);
    const r = full(id);
    assert.equal(r.status, "draft", id);
    assert.deepEqual(imp.structureRules(r, kb), [], id);
    for (const [f, t] of [["why", r.why], ...r.deep_points.map(t => ["deep", t]), ["time", r.time_hint], ...r.actions.map(t => ["action", t]), ...r.question_hooks.map(t => ["hook", t])]) {
      assert.ok(t.trim() === t && t.length > 0, id);
      const bad = imp.textRules(f, t, r, kb);
      assert.deepEqual(bad.filter(x => !/^W/.test(x)), [], id + " " + f);
    }
  }
  assert.equal(ROWS.length, 18964); assert.equal(MAN.totals.rows, 18964);
});

test("A2 no cash-flow instruction, transfer, absolute or unfinished conditional in the rewritten rows", () => {
  for (const id of TH_IDS) {
    const r = BY[id][0];
    for (const t of r.actions) assert.doesNotMatch(t, CASHFLOW, id + " action");
    assert.doesNotMatch(r.time_hint, CASHFLOW, id + " time_hint");
    for (const t of TEXT(r)) { assert.doesNotMatch(t, ABSOLUTE, id); assert.doesNotMatch(t, /ตั้งโอน|โอนอัตโนมัติ/, id); }
    assert.doesNotMatch(r.time_hint.trim(), /(หาก|ถ้า|เมื่อ|ก่อน|หลัง|หรือ|และ|ที่)\s*$/, "time_hint ends open " + id);
    assert.doesNotMatch(r.time_hint.trim(), /(หาก|ถ้า)\S*$/, id);
  }
  for (const id of EN_IDS) { for (const t of TEXT(BY[id][0])) assert.doesNotMatch(t, EN_BAD, id); }
  for (const id of ZH_IDS) { for (const t of TEXT(BY[id][0])) assert.doesNotMatch(t, /保证|一定会|肯定会|自动转|设好自动|储蓄信封/, id); }
  assert.doesNotMatch(BY["face.palace.caibo.high.overview.na.zh"][0].actions[2], /转|预算/);
  assert.doesNotMatch(BY["astro.day.sun.8.money.na.zh"][0].actions[1], /转账/);
  assert.doesNotMatch(BY["numbers.sum.27.money.na.en"][0].actions[2], /credit limit|guarantee/i);
  assert.match(BY["dream.ancestor.wellbeing.na.en"][0].item_name, /no longer with us/);
  assert.match(BY["face.age.44.money.na.en"][0].why, /shared costs/);
  assert.doesNotMatch(BY["face.age.44.money.na.en"][0].why, /investment/);
  assert.match(BY["lifegraph.lg.maha.8.overview.na.en"][0].item_name, /life-stage cycle/);
  assert.match(BY["luckycolor.kalakini.overview.na.en"][0].why, /Taksa \(/);
  assert.match(BY["bazi.dm.8.money.na.en"][0].actions[1], /due soon/);
});

test("A3 every other row byte-identical to the Q1 branch; the 168 delivered rows pinned", () => {
  const rep = new Set(REP);
  const OTHER = ROWS.filter(([r]) => !rep.has(r.row_id));
  assert.equal(OTHER.length, 18796);
  assert.equal(pin(OTHER), "4PpLnyzdQ9LR6GvzFESVWj", "the other 18796 rows as on integ-deep-qa1-1228 7f899436");
  assert.equal(pin(REP.map(id => [BY[id][0]])), "qTQHK8rNO97W6J3yMDoRnG", "the 168 delivered rows");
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
  assert.equal(MAN.totals.bytes, total); assert.equal(total, 33077409);
  const all = total + ["index.json", "manifest.json"].reduce((n, f) => n + fs.statSync(path.join(DEEP, f)).size, 0);
  assert.equal(all, 33200754); assert.ok(all <= 37748736); assert.equal(37748736 - all, 4547982);
});
