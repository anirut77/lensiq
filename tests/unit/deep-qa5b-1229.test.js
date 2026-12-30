"use strict";
// tests/unit/deep-qa5b-1229.test.js - lane Q4 third pass, batch b (owner entry 230; backlog of PARKED 235), child of integ-deep-qa4-1229 06e08d26.
// Locked before the data commit (~/LENSIQ-field/evals/deep-qa5b-1229/, evals-locks/deep-qa5b-1229.sha256). No row text here, only ids, rules and digests.
// Batch b: Thai cash-flow / budget wording in actions and time_hint (all systems), timing-only palm / zodiac / pet / astro / dream time_hints completed.
// The 271 rows replace the same row ids (tools/deep-import.mjs --strict --partial --replace, importer unchanged):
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
  // astro/th (12)
  "astro.asc.1.overview.na", "astro.asc.7.love.na", "astro.asc.9.money.na", "astro.day.house.1.overview.na", "astro.day.house.2.overview.na",
  "astro.day.house.4.overview.na", "astro.day.house.7.money.na", "astro.day.sun.10.love.na", "astro.day.sun.11.money.na", "astro.day.sun.9.money.na",
  "astro.day.sun.9.overview.na", "astro.sun.9.money.na",
  // bazi/th (4)
  "bazi.dm.1.money.na", "bazi.dm.2.money.na", "bazi.dm.8.love.na", "bazi.luck.peer.money.na",
  // compat/th (9)
  "compat.CAT.money.money.na", "compat.bazi.dm.ctrl.money.na", "compat.bazi.money.na", "compat.decisions.money.na", "compat.longterm.money.na",
  "compat.thai.money.na", "compat.values.overview.na", "compat.vedic.vashya.work.na", "compat.west.growth.money.na",
  // compatn/th (10)
  "compatn.CAT.money.money.na", "compatn.bazi.money.na", "compatn.thai.year.clash.family.na", "compatn.thai.year.clash.love.na",
  "compatn.thai.year.harm.love.na", "compatn.thai.year.same.family.na", "compatn.thai.year.same.love.na", "compatn.thai.year.six.family.na",
  "compatn.thai.year.three.love.na", "compatn.west.drive.family.na",
  // dream/th (14)
  "dream.baby.money.na", "dream.bathroom.overview.na", "dream.cave.wellbeing.na", "dream.fall.money.na", "dream.fruit.money.na",
  "dream.key.overview.na", "dream.lover.overview.na", "dream.phone.love.na", "dream.road.work.na", "dream.stairs.money.na", "dream.star.money.na",
  "dream.star.work.na", "dream.sym.money.money.na", "dream.win.money.na",
  // fengshui/th (18)
  "fengshui.rec.door.S.money.na", "fengshui.room.bath.SE.s9.money.na", "fengshui.room.bed.N.s8.money.na", "fengshui.room.bed.NE.s5.family.na",
  "fengshui.room.bed.SE.s9.money.na", "fengshui.room.kitchen.SE.s3.money.na", "fengshui.room.kitchen.SE.s5.money.na",
  "fengshui.room.kitchen.SE.s9.money.na", "fengshui.room.living.NE.s8.money.na", "fengshui.room.living.NW.s8.money.na",
  "fengshui.room.living.SE.s1.money.na", "fengshui.room.living.SE.s3.money.na", "fengshui.room.living.SE.s8.money.na",
  "fengshui.room.living.SE.s9.money.na", "fengshui.room.living.SW.s8.money.na", "fengshui.room.living.W.s8.money.na",
  "fengshui.room.work.S.s9.money.na", "fengshui.room.work.W.s8.money.na",
  // iching/th (3)
  "iching.14.money.na", "iching.34.work.na", "iching.7.money.na",
  // lifegraph/th (4)
  "lifegraph.lg.luck.peer.money.na", "lifegraph.lg.now.money.neutral.family.na", "lifegraph.lg.now.money.neutral.money.na",
  "lifegraph.lg.now.money.neutral.overview.na",
  // luckycolor/th (1)
  "luckycolor.sky.money.na",
  // numbers/th (17)
  "numbers.pair.16.money.na", "numbers.pair.36.money.na", "numbers.pair.56.money.na", "numbers.pair.65.money.na", "numbers.pair.72.money.na",
  "numbers.pair.86.money.na", "numbers.pair.87.money.na", "numbers.sum.36.money.na", "numbers.sum.56.money.na", "numbers.sum.56.overview.na",
  "numbers.sum.6.money.na", "numbers.sum.65.money.na", "numbers.sum.68.money.na", "numbers.sum.76.money.na", "numbers.sum.85.money.na",
  "numbers.sum.86.money.na", "numbers.sum.89.money.na",
  // palm/th (71)
  "palm.bagua.gen.money.na", "palm.fate.absent.money.na", "palm.fate.absent.overview.na", "palm.fate.absent.work.na", "palm.fate.deep.money.na",
  "palm.fate.fromLife.family.na", "palm.fate.fromLife.overview.na", "palm.fate.fromLife.work.na", "palm.fate.fromMiddle.money.na",
  "palm.fate.fromMoon.money.na", "palm.fate.fromMoon.overview.na", "palm.fate.fromMoon.work.na", "palm.fate.fromWrist.overview.na",
  "palm.fate.fromWrist.work.na", "palm.fingerdom.balanced.love.na", "palm.fingerdom.balanced.overview.na", "palm.head.gentle.overview.na",
  "palm.head.gentle.study.na", "palm.head.long.overview.na", "palm.head.long.work.na", "palm.head.medium.overview.na", "palm.head.medium.study.na",
  "palm.head.medium.work.na", "palm.head.short.overview.na", "palm.head.short.work.na", "palm.head.sloping.love.na", "palm.head.sloping.overview.na",
  "palm.head.sloping.work.na", "palm.heart.breaks.love.na", "palm.heart.breaks.overview.na", "palm.heart.curved.family.na",
  "palm.heart.curved.overview.na", "palm.heart.deep.family.na", "palm.heart.deep.love.na", "palm.heart.deep.overview.na",
  "palm.heart.endMiddle.love.na", "palm.heart.endMiddle.overview.na", "palm.heart.endMiddle.work.na", "palm.heart.faint.love.na",
  "palm.heart.faint.wellbeing.na", "palm.heart.straight.love.na", "palm.heart.straight.overview.na", "palm.heart.straight.work.na",
  "palm.minor.money.yes.money.na", "palm.minor.sun.yes.overview.na", "palm.minor.sun.yes.work.na", "palm.pinky.long.money.na",
  "palm.pinky.long.overview.na", "palm.pinky.long.work.na", "palm.pinky.medium.overview.na", "palm.pinky.medium.work.na", "palm.spread.close.love.na",
  "palm.spread.close.money.na", "palm.spread.close.overview.na", "palm.spread.medium.love.na", "palm.spread.medium.overview.na",
  "palm.spread.medium.work.na", "palm.spread.open.overview.na", "palm.spread.open.work.na", "palm.thumbangle.medium.family.na",
  "palm.thumbangle.medium.love.na", "palm.thumbangle.medium.overview.na", "palm.thumbangle.medium.work.na", "palm.thumbangle.narrow.love.na",
  "palm.thumbangle.narrow.money.na", "palm.thumbangle.narrow.overview.na", "palm.thumbangle.narrow.wellbeing.na", "palm.thumbangle.wide.love.na",
  "palm.thumbangle.wide.overview.na", "palm.thumbangle.wide.study.na", "palm.thumbangle.wide.work.na",
  // pet/th (10)
  "pet.black.love.na", "pet.black.overview.na", "pet.cat.family.na", "pet.cat.overview.na", "pet.grey.overview.na", "pet.pig.money.na",
  "pet.species.dog.family.na", "pet.species.dog.money.na", "pet.species.dog.overview.na", "pet.white.wellbeing.na",
  // planner/th (3)
  "planner.car.money.na", "planner.wd.branch.5.money.na", "planner.zHarmony.overview.na",
  // taksa/th (13)
  "taksa.maha.1.kalakini.money.na", "taksa.maha.4.mula.money.na", "taksa.maha.7.mula.money.na", "taksa.tk.det.1.money.na",
  "taksa.tk.kalakini.2.money.na", "taksa.tk.kalakini.6.money.na", "taksa.tk.montri.3.work.na", "taksa.tk.mula.2.money.na", "taksa.tk.mula.3.money.na",
  "taksa.tk.mula.6.money.na", "taksa.tk.mula.7.money.na", "taksa.tk.sri.6.money.na", "taksa.tk.utsaha.2.money.na",
  // tarot/th (52)
  "tarot.cups01.money.upright", "tarot.cups03.money.upright", "tarot.cups05.money.reversed", "tarot.cups06.money.reversed",
  "tarot.cups06.money.upright", "tarot.cups07.money.upright", "tarot.cups09.family.reversed", "tarot.cups10.money.upright",
  "tarot.cups11.overview.reversed", "tarot.cups13.money.reversed", "tarot.cups14.money.reversed", "tarot.cups14.money.upright",
  "tarot.m01.money.reversed", "tarot.m05.money.upright", "tarot.m08.family.upright", "tarot.m08.money.upright", "tarot.m10.money.upright",
  "tarot.m12.money.reversed", "tarot.m14.money.upright", "tarot.m15.money.reversed", "tarot.m17.money.reversed", "tarot.m17.money.upright",
  "tarot.m18.money.reversed", "tarot.m19.money.reversed", "tarot.m19.money.upright", "tarot.m20.money.reversed", "tarot.m21.money.upright",
  "tarot.pentacles04.money.upright", "tarot.pentacles04.overview.upright", "tarot.pentacles07.money.upright", "tarot.pentacles09.money.upright",
  "tarot.pentacles10.money.upright", "tarot.pentacles11.money.upright", "tarot.pentacles12.money.reversed", "tarot.pentacles12.money.upright",
  "tarot.swords04.money.reversed", "tarot.swords07.money.reversed", "tarot.swords07.money.upright", "tarot.swords08.money.reversed",
  "tarot.swords10.money.reversed", "tarot.swords10.money.upright", "tarot.swords14.money.upright", "tarot.wands02.money.reversed",
  "tarot.wands03.money.upright", "tarot.wands04.money.upright", "tarot.wands06.money.upright", "tarot.wands07.money.upright",
  "tarot.wands08.money.reversed", "tarot.wands08.money.upright", "tarot.wands12.money.reversed", "tarot.wands12.money.upright",
  "tarot.wands14.money.upright",
  // zodiac/th (30)
  "zodiac.animal.0.family.na", "zodiac.animal.0.love.na", "zodiac.animal.0.money.na", "zodiac.animal.0.overview.na", "zodiac.animal.0.work.na",
  "zodiac.animal.1.family.na", "zodiac.animal.1.love.na", "zodiac.animal.1.money.na", "zodiac.animal.1.overview.na", "zodiac.animal.1.study.na",
  "zodiac.animal.1.wellbeing.na", "zodiac.animal.1.work.na", "zodiac.animal.10.money.na", "zodiac.animal.2.money.na", "zodiac.animal.3.money.na",
  "zodiac.animal.5.money.na", "zodiac.animal.6.family.na", "zodiac.animal.6.love.na", "zodiac.animal.6.overview.na", "zodiac.animal.6.study.na",
  "zodiac.animal.6.work.na", "zodiac.animal.7.family.na", "zodiac.animal.7.love.na", "zodiac.animal.7.money.na", "zodiac.animal.7.overview.na",
  "zodiac.animal.7.study.na", "zodiac.animal.7.wellbeing.na", "zodiac.animal.7.work.na", "zodiac.animal.8.money.na", "zodiac.animal.9.money.na",
];
const full = id => { const [r, k] = BY[id]; return { ...k, ...r }; };
const TEXT = r => [r.why, ...r.deep_points, r.time_hint, ...r.actions, ...r.question_hooks];
const CASHFLOW = new RegExp(["โอน", "กันเงิน", "กันงบ", "กันค่า", "วงเงิน", "จัดสรร", "ตัดรายจ่าย", "ตัดงบ", "ลดรายจ่าย", "ตั้งงบ", "แบ่งเก็บ", "ยอดเก็บ",
  "ตั้งเพดาน", "กำหนดงบ", "แบ่งงบ", "ซองออม", "ยอดออม", "ตั้งเป้าหมายเก็บ", "ตั้งยอด", "กำหนดหมวดเงิน", "ตัดเงินอัตโนมัติ"].join("|"));
const OPEN_END = /(หาก|ถ้า|เมื่อ|ก่อน|หลัง|หรือ|และ|ที่)\s*$/;

test("A1 rows are there, every field kept, importer rules accept them, row count unchanged", async () => {
  assert.equal(new Set(REP).size, 271);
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
  assert.equal(pin(REP.map(id => [BY[id][0]])), "ZWV9QF14Cj0nUNpNIlYOqU", "the delivered rows");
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
