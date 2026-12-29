"use strict";
// tests/unit/deep-qa7a-1229.test.js - lane Q4 fourth pass, batch a (owner entry 230; backlog of PARKED 235), child of integ-deep-qa5-1229 bc3b9d96.
// Locked before the data commit (~/LENSIQ-field/evals/deep-qa7a-1229/, evals-locks/deep-qa7a-1229.sha256). No row text here, only ids, rules and digests.
// EN/ZH re-sync (paired by id) of the 451 Thai time_hint rows rewritten in qa6 batches b-e: tarot 231, fengshui 63, planner 58, others 99; 451 EN + 451 ZH time_hint rows
// The 902 rows replace the same row ids (tools/deep-import.mjs --strict --partial --replace, importer unchanged):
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
  // astro/en (20)
  "astro.day.house.10.overview.na.en", "astro.day.house.11.overview.na.en", "astro.day.house.3.family.na.en", "astro.day.house.3.overview.na.en",
  "astro.day.house.3.wellbeing.na.en", "astro.day.house.6.work.na.en", "astro.day.house.7.love.na.en", "astro.day.house.7.overview.na.en",
  "astro.day.house.8.overview.na.en", "astro.day.house.9.work.na.en", "astro.day.sun.0.overview.na.en", "astro.day.sun.2.work.na.en",
  "astro.day.sun.3.family.na.en", "astro.day.sun.4.overview.na.en", "astro.day.sun.6.love.na.en", "astro.day.sun.7.love.na.en",
  "astro.day.sun.7.work.na.en", "astro.day.sun.8.overview.na.en", "astro.day.sun.8.work.na.en", "astro.saturn.return.work.na.en",
  // astro/zh (20)
  "astro.day.house.10.overview.na.zh", "astro.day.house.11.overview.na.zh", "astro.day.house.3.family.na.zh", "astro.day.house.3.overview.na.zh",
  "astro.day.house.3.wellbeing.na.zh", "astro.day.house.6.work.na.zh", "astro.day.house.7.love.na.zh", "astro.day.house.7.overview.na.zh",
  "astro.day.house.8.overview.na.zh", "astro.day.house.9.work.na.zh", "astro.day.sun.0.overview.na.zh", "astro.day.sun.2.work.na.zh",
  "astro.day.sun.3.family.na.zh", "astro.day.sun.4.overview.na.zh", "astro.day.sun.6.love.na.zh", "astro.day.sun.7.love.na.zh",
  "astro.day.sun.7.work.na.zh", "astro.day.sun.8.overview.na.zh", "astro.day.sun.8.work.na.zh", "astro.saturn.return.work.na.zh",
  // bazi/en (2)
  "bazi.god.PY.study.na.en", "bazi.luck.officer.wellbeing.na.en",
  // bazi/zh (2)
  "bazi.god.PY.study.na.zh", "bazi.luck.officer.wellbeing.na.zh",
  // compat/en (6)
  "compat.bazi.br.care.family.na.en", "compat.daily.family.na.en", "compat.thai.year.same.family.na.en", "compat.vedic.varna.work.na.en",
  "compat.west.structure.work.na.en", "compat.west.sunsun.work.na.en",
  // compat/zh (6)
  "compat.bazi.br.care.family.na.zh", "compat.daily.family.na.zh", "compat.thai.year.same.family.na.zh", "compat.vedic.varna.work.na.zh",
  "compat.west.structure.work.na.zh", "compat.west.sunsun.work.na.zh",
  // compatn/en (1)
  "compatn.thai.year.same.overview.na.en",
  // compatn/zh (1)
  "compatn.thai.year.same.overview.na.zh",
  // dream/en (21)
  "dream.chased.work.na.en", "dream.chicken.work.na.en", "dream.dance.overview.na.en", "dream.fall.overview.na.en", "dream.fall.work.na.en",
  "dream.fly.work.na.en", "dream.food.family.na.en", "dream.food.overview.na.en", "dream.hair.overview.na.en", "dream.hands.love.na.en",
  "dream.house.family.na.en", "dream.merit.family.na.en", "dream.mouse.work.na.en", "dream.move.money.na.en", "dream.pig.love.na.en",
  "dream.pig.overview.na.en", "dream.run.work.na.en", "dream.swim.love.na.en", "dream.swim.work.na.en", "dream.teeth.overview.na.en",
  "dream.travel.overview.na.en",
  // dream/zh (21)
  "dream.chased.work.na.zh", "dream.chicken.work.na.zh", "dream.dance.overview.na.zh", "dream.fall.overview.na.zh", "dream.fall.work.na.zh",
  "dream.fly.work.na.zh", "dream.food.family.na.zh", "dream.food.overview.na.zh", "dream.hair.overview.na.zh", "dream.hands.love.na.zh",
  "dream.house.family.na.zh", "dream.merit.family.na.zh", "dream.mouse.work.na.zh", "dream.move.money.na.zh", "dream.pig.love.na.zh",
  "dream.pig.overview.na.zh", "dream.run.work.na.zh", "dream.swim.love.na.zh", "dream.swim.work.na.zh", "dream.teeth.overview.na.zh",
  "dream.travel.overview.na.zh",
  // face/en (12)
  "face.brow.straight.love.na.en", "face.brow.straight.overview.na.en", "face.chin.broad.family.na.en", "face.chin.broad.work.na.en",
  "face.chin.pointed.study.na.en", "face.chin.pointed.work.na.en", "face.eye.deer.overview.na.en", "face.eye.dragon.overview.na.en",
  "face.mouth.note.up.family.na.en", "face.palace.fude.high.love.na.en", "face.yintang.balanced.work.na.en", "face.yintang.wide.work.na.en",
  // face/zh (12)
  "face.brow.straight.love.na.zh", "face.brow.straight.overview.na.zh", "face.chin.broad.family.na.zh", "face.chin.broad.work.na.zh",
  "face.chin.pointed.study.na.zh", "face.chin.pointed.work.na.zh", "face.eye.deer.overview.na.zh", "face.eye.dragon.overview.na.zh",
  "face.mouth.note.up.family.na.zh", "face.palace.fude.high.love.na.zh", "face.yintang.balanced.work.na.zh", "face.yintang.wide.work.na.zh",
  // fengshui/en (63)
  "fengshui.month.center.2.family.na.en", "fengshui.month.center.3.overview.na.en", "fengshui.month.center.4.love.na.en",
  "fengshui.month.center.4.overview.na.en", "fengshui.month.center.6.overview.na.en", "fengshui.month.center.6.work.na.en",
  "fengshui.month.center.7.overview.na.en", "fengshui.rec.door.NW.overview.na.en", "fengshui.room.bath.C.s3.overview.na.en",
  "fengshui.room.bath.C.s3.work.na.en", "fengshui.room.bath.C.s4.love.na.en", "fengshui.room.bath.E.s4.love.na.en",
  "fengshui.room.bath.E.s9.family.na.en", "fengshui.room.bath.N.s7.work.na.en", "fengshui.room.bath.N.s9.overview.na.en",
  "fengshui.room.bath.N.s9.work.na.en", "fengshui.room.bath.NE.s3.family.na.en", "fengshui.room.bath.NE.s3.work.na.en",
  "fengshui.room.bath.NE.s6.study.na.en", "fengshui.room.bath.NE.s6.work.na.en", "fengshui.room.bath.NW.s5.overview.na.en",
  "fengshui.room.bath.NW.s9.overview.na.en", "fengshui.room.bath.NW.s9.work.na.en", "fengshui.room.bath.S.s9.family.na.en",
  "fengshui.room.bath.SE.s5.wellbeing.na.en", "fengshui.room.bath.W.s3.work.na.en", "fengshui.room.bed.N.s6.work.na.en",
  "fengshui.room.bed.NW.s7.money.na.en", "fengshui.room.bed.SE.s5.overview.na.en", "fengshui.room.bed.SW.s9.work.na.en",
  "fengshui.room.bed.W.s9.work.na.en", "fengshui.room.door.E.s2.wellbeing.na.en", "fengshui.room.door.N.s5.overview.na.en",
  "fengshui.room.door.NE.s7.family.na.en", "fengshui.room.door.NE.s8.overview.na.en", "fengshui.room.door.NE.s9.overview.na.en",
  "fengshui.room.door.NE.s9.work.na.en", "fengshui.room.door.NW.s1.work.na.en", "fengshui.room.door.NW.s2.family.na.en",
  "fengshui.room.door.W.s7.family.na.en", "fengshui.room.door.W.s7.money.na.en", "fengshui.room.door.W.s8.overview.na.en",
  "fengshui.room.door.W.s9.overview.na.en", "fengshui.room.door.W.s9.work.na.en", "fengshui.room.kitchen.N.s3.family.na.en",
  "fengshui.room.kitchen.NE.s2.study.na.en", "fengshui.room.kitchen.SW.s9.overview.na.en", "fengshui.room.kitchen.W.s3.overview.na.en",
  "fengshui.room.living.E.s3.family.na.en", "fengshui.room.living.E.s3.wellbeing.na.en", "fengshui.room.living.E.s4.love.na.en",
  "fengshui.room.living.E.s6.overview.na.en", "fengshui.room.living.E.s7.family.na.en", "fengshui.room.living.N.s9.overview.na.en",
  "fengshui.room.living.NW.s3.work.na.en", "fengshui.room.living.NW.s5.overview.na.en", "fengshui.room.living.W.s9.work.na.en",
  "fengshui.room.work.NW.s9.work.na.en", "fengshui.room.work.S.s4.work.na.en", "fengshui.room.work.S.s6.work.na.en",
  "fengshui.room.work.S.s7.work.na.en", "fengshui.room.work.SE.s7.work.na.en", "fengshui.room.work.SE.s8.work.na.en",
  // fengshui/zh (63)
  "fengshui.month.center.2.family.na.zh", "fengshui.month.center.3.overview.na.zh", "fengshui.month.center.4.love.na.zh",
  "fengshui.month.center.4.overview.na.zh", "fengshui.month.center.6.overview.na.zh", "fengshui.month.center.6.work.na.zh",
  "fengshui.month.center.7.overview.na.zh", "fengshui.rec.door.NW.overview.na.zh", "fengshui.room.bath.C.s3.overview.na.zh",
  "fengshui.room.bath.C.s3.work.na.zh", "fengshui.room.bath.C.s4.love.na.zh", "fengshui.room.bath.E.s4.love.na.zh",
  "fengshui.room.bath.E.s9.family.na.zh", "fengshui.room.bath.N.s7.work.na.zh", "fengshui.room.bath.N.s9.overview.na.zh",
  "fengshui.room.bath.N.s9.work.na.zh", "fengshui.room.bath.NE.s3.family.na.zh", "fengshui.room.bath.NE.s3.work.na.zh",
  "fengshui.room.bath.NE.s6.study.na.zh", "fengshui.room.bath.NE.s6.work.na.zh", "fengshui.room.bath.NW.s5.overview.na.zh",
  "fengshui.room.bath.NW.s9.overview.na.zh", "fengshui.room.bath.NW.s9.work.na.zh", "fengshui.room.bath.S.s9.family.na.zh",
  "fengshui.room.bath.SE.s5.wellbeing.na.zh", "fengshui.room.bath.W.s3.work.na.zh", "fengshui.room.bed.N.s6.work.na.zh",
  "fengshui.room.bed.NW.s7.money.na.zh", "fengshui.room.bed.SE.s5.overview.na.zh", "fengshui.room.bed.SW.s9.work.na.zh",
  "fengshui.room.bed.W.s9.work.na.zh", "fengshui.room.door.E.s2.wellbeing.na.zh", "fengshui.room.door.N.s5.overview.na.zh",
  "fengshui.room.door.NE.s7.family.na.zh", "fengshui.room.door.NE.s8.overview.na.zh", "fengshui.room.door.NE.s9.overview.na.zh",
  "fengshui.room.door.NE.s9.work.na.zh", "fengshui.room.door.NW.s1.work.na.zh", "fengshui.room.door.NW.s2.family.na.zh",
  "fengshui.room.door.W.s7.family.na.zh", "fengshui.room.door.W.s7.money.na.zh", "fengshui.room.door.W.s8.overview.na.zh",
  "fengshui.room.door.W.s9.overview.na.zh", "fengshui.room.door.W.s9.work.na.zh", "fengshui.room.kitchen.N.s3.family.na.zh",
  "fengshui.room.kitchen.NE.s2.study.na.zh", "fengshui.room.kitchen.SW.s9.overview.na.zh", "fengshui.room.kitchen.W.s3.overview.na.zh",
  "fengshui.room.living.E.s3.family.na.zh", "fengshui.room.living.E.s3.wellbeing.na.zh", "fengshui.room.living.E.s4.love.na.zh",
  "fengshui.room.living.E.s6.overview.na.zh", "fengshui.room.living.E.s7.family.na.zh", "fengshui.room.living.N.s9.overview.na.zh",
  "fengshui.room.living.NW.s3.work.na.zh", "fengshui.room.living.NW.s5.overview.na.zh", "fengshui.room.living.W.s9.work.na.zh",
  "fengshui.room.work.NW.s9.work.na.zh", "fengshui.room.work.S.s4.work.na.zh", "fengshui.room.work.S.s6.work.na.zh",
  "fengshui.room.work.S.s7.work.na.zh", "fengshui.room.work.SE.s7.work.na.zh", "fengshui.room.work.SE.s8.work.na.zh",
  // iching/en (2)
  "iching.21.money.na.en", "iching.51.work.na.en",
  // iching/zh (2)
  "iching.21.money.na.zh", "iching.51.work.na.zh",
  // lifegraph/en (6)
  "lifegraph.lg.now.care.favourable.work.na.en", "lifegraph.lg.now.love.caution.love.na.en", "lifegraph.lg.now.love.favourable.family.na.en",
  "lifegraph.lg.now.love.favourable.overview.na.en", "lifegraph.lg.now.money.caution.money.na.en", "lifegraph.lg.now.money.caution.overview.na.en",
  // lifegraph/zh (6)
  "lifegraph.lg.now.care.favourable.work.na.zh", "lifegraph.lg.now.love.caution.love.na.zh", "lifegraph.lg.now.love.favourable.family.na.zh",
  "lifegraph.lg.now.love.favourable.overview.na.zh", "lifegraph.lg.now.money.caution.money.na.zh", "lifegraph.lg.now.money.caution.overview.na.zh",
  // luckycolor/en (10)
  "luckycolor.kalakini.overview.na.en", "luckycolor.kalakini.work.na.en", "luckycolor.mon.work.na.en", "luckycolor.montri.overview.na.en",
  "luckycolor.montri.work.na.en", "luckycolor.mula.money.na.en", "luckycolor.thu.work.na.en", "luckycolor.utsaha.work.na.en",
  "luckycolor.wed.money.na.en", "luckycolor.wed.overview.na.en",
  // luckycolor/zh (10)
  "luckycolor.kalakini.overview.na.zh", "luckycolor.kalakini.work.na.zh", "luckycolor.mon.work.na.zh", "luckycolor.montri.overview.na.zh",
  "luckycolor.montri.work.na.zh", "luckycolor.mula.money.na.zh", "luckycolor.thu.work.na.zh", "luckycolor.utsaha.work.na.zh",
  "luckycolor.wed.money.na.zh", "luckycolor.wed.overview.na.zh",
  // numbers/en (3)
  "numbers.sum.70.overview.na.en", "numbers.sum.73.overview.na.en", "numbers.sum.84.work.na.en",
  // numbers/zh (3)
  "numbers.sum.70.overview.na.zh", "numbers.sum.73.overview.na.zh", "numbers.sum.84.work.na.zh",
  // palm/en (1)
  "palm.finger.ringLonger.love.na.en",
  // palm/zh (1)
  "palm.finger.ringLonger.love.na.zh",
  // pet/en (3)
  "pet.bicolour.love.na.en", "pet.black.family.na.en", "pet.tortie.family.na.en",
  // pet/zh (3)
  "pet.bicolour.love.na.zh", "pet.black.family.na.zh", "pet.tortie.family.na.zh",
  // planner/en (58)
  "planner.bdaymerit.overview.na.en", "planner.bh.boriwan.money.na.en", "planner.bh.boriwan.overview.na.en", "planner.bh.utsaha.work.na.en",
  "planner.branch.money.na.en", "planner.contract.money.na.en", "planner.engage.family.na.en", "planner.engage.overview.na.en",
  "planner.full.study.na.en", "planner.full.work.na.en", "planner.haircut.wellbeing.na.en", "planner.journey.family.na.en",
  "planner.move.overview.na.en", "planner.ordain.family.na.en", "planner.phra.overview.na.en", "planner.pile.money.na.en", "planner.pile.work.na.en",
  "planner.pillar.family.na.en", "planner.pillar.work.na.en", "planner.pl.ev.work.work.na.en", "planner.shop.overview.na.en",
  "planner.shrine.family.na.en", "planner.star.work.na.en", "planner.wd.branch.4.overview.na.en", "planner.wd.branch.5.overview.na.en",
  "planner.wd.contract.4.overview.na.en", "planner.wd.contract.5.work.na.en", "planner.wd.engage.5.love.na.en", "planner.wd.engage.5.overview.na.en",
  "planner.wd.haircut.5.family.na.en", "planner.wd.journey.0.family.na.en", "planner.wd.journey.0.wellbeing.na.en", "planner.wd.journey.1.family.na.en",
  "planner.wd.journey.3.money.na.en", "planner.wd.journey.3.overview.na.en", "planner.wd.journey.3.work.na.en", "planner.wd.journey.4.overview.na.en",
  "planner.wd.journey.4.work.na.en", "planner.wd.launch.1.overview.na.en", "planner.wd.move.3.work.na.en", "planner.wd.move.5.love.na.en",
  "planner.wd.pillar.4.work.na.en", "planner.wd.shop.0.work.na.en", "planner.wd.shop.4.money.na.en", "planner.wd.shop.4.overview.na.en",
  "planner.wd.shop.5.work.na.en", "planner.wd.spirit.3.family.na.en", "planner.wd.wedding.5.family.na.en", "planner.wd.work.1.wellbeing.na.en",
  "planner.wd.work.1.work.na.en", "planner.wd.work.3.study.na.en", "planner.wd.work.3.work.na.en", "planner.wedding.overview.na.en",
  "planner.zHarmony.love.na.en", "planner.zSame.family.na.en", "planner.zSame.work.na.en", "planner.zTrine.family.na.en", "planner.zTrine.work.na.en",
  // planner/zh (58)
  "planner.bdaymerit.overview.na.zh", "planner.bh.boriwan.money.na.zh", "planner.bh.boriwan.overview.na.zh", "planner.bh.utsaha.work.na.zh",
  "planner.branch.money.na.zh", "planner.contract.money.na.zh", "planner.engage.family.na.zh", "planner.engage.overview.na.zh",
  "planner.full.study.na.zh", "planner.full.work.na.zh", "planner.haircut.wellbeing.na.zh", "planner.journey.family.na.zh",
  "planner.move.overview.na.zh", "planner.ordain.family.na.zh", "planner.phra.overview.na.zh", "planner.pile.money.na.zh", "planner.pile.work.na.zh",
  "planner.pillar.family.na.zh", "planner.pillar.work.na.zh", "planner.pl.ev.work.work.na.zh", "planner.shop.overview.na.zh",
  "planner.shrine.family.na.zh", "planner.star.work.na.zh", "planner.wd.branch.4.overview.na.zh", "planner.wd.branch.5.overview.na.zh",
  "planner.wd.contract.4.overview.na.zh", "planner.wd.contract.5.work.na.zh", "planner.wd.engage.5.love.na.zh", "planner.wd.engage.5.overview.na.zh",
  "planner.wd.haircut.5.family.na.zh", "planner.wd.journey.0.family.na.zh", "planner.wd.journey.0.wellbeing.na.zh", "planner.wd.journey.1.family.na.zh",
  "planner.wd.journey.3.money.na.zh", "planner.wd.journey.3.overview.na.zh", "planner.wd.journey.3.work.na.zh", "planner.wd.journey.4.overview.na.zh",
  "planner.wd.journey.4.work.na.zh", "planner.wd.launch.1.overview.na.zh", "planner.wd.move.3.work.na.zh", "planner.wd.move.5.love.na.zh",
  "planner.wd.pillar.4.work.na.zh", "planner.wd.shop.0.work.na.zh", "planner.wd.shop.4.money.na.zh", "planner.wd.shop.4.overview.na.zh",
  "planner.wd.shop.5.work.na.zh", "planner.wd.spirit.3.family.na.zh", "planner.wd.wedding.5.family.na.zh", "planner.wd.work.1.wellbeing.na.zh",
  "planner.wd.work.1.work.na.zh", "planner.wd.work.3.study.na.zh", "planner.wd.work.3.work.na.zh", "planner.wedding.overview.na.zh",
  "planner.zHarmony.love.na.zh", "planner.zSame.family.na.zh", "planner.zSame.work.na.zh", "planner.zTrine.family.na.zh", "planner.zTrine.work.na.zh",
  // taksa/en (2)
  "taksa.maha.2.kalakini.money.na.en", "taksa.maha.4.kalakini.work.na.en",
  // taksa/zh (2)
  "taksa.maha.2.kalakini.money.na.zh", "taksa.maha.4.kalakini.work.na.zh",
  // tarot/en (231)
  "tarot.cups01.family.upright.en", "tarot.cups01.love.reversed.en", "tarot.cups01.love.upright.en", "tarot.cups01.work.reversed.en",
  "tarot.cups02.family.upright.en", "tarot.cups02.love.reversed.en", "tarot.cups02.overview.reversed.en", "tarot.cups02.study.reversed.en",
  "tarot.cups03.family.reversed.en", "tarot.cups03.family.upright.en", "tarot.cups03.love.upright.en", "tarot.cups03.money.reversed.en",
  "tarot.cups03.overview.upright.en", "tarot.cups03.study.reversed.en", "tarot.cups03.wellbeing.upright.en", "tarot.cups03.work.reversed.en",
  "tarot.cups04.family.reversed.en", "tarot.cups04.work.reversed.en", "tarot.cups05.money.upright.en", "tarot.cups06.family.upright.en",
  "tarot.cups06.love.reversed.en", "tarot.cups06.love.upright.en", "tarot.cups06.overview.upright.en", "tarot.cups07.overview.reversed.en",
  "tarot.cups08.work.upright.en", "tarot.cups09.family.upright.en", "tarot.cups10.family.reversed.en", "tarot.cups10.love.reversed.en",
  "tarot.cups10.wellbeing.reversed.en", "tarot.cups10.work.reversed.en", "tarot.cups11.overview.upright.en", "tarot.cups11.wellbeing.reversed.en",
  "tarot.cups12.overview.upright.en", "tarot.cups12.work.reversed.en", "tarot.cups13.family.reversed.en", "tarot.cups13.love.reversed.en",
  "tarot.cups13.work.reversed.en", "tarot.cups14.love.reversed.en", "tarot.cups14.wellbeing.reversed.en", "tarot.cups14.work.reversed.en",
  "tarot.cups14.work.upright.en", "tarot.m00.love.reversed.en", "tarot.m00.love.upright.en", "tarot.m01.family.reversed.en",
  "tarot.m01.love.upright.en", "tarot.m02.family.reversed.en", "tarot.m02.love.upright.en", "tarot.m02.overview.reversed.en",
  "tarot.m02.overview.upright.en", "tarot.m02.wellbeing.reversed.en", "tarot.m02.work.reversed.en", "tarot.m04.family.reversed.en",
  "tarot.m04.love.reversed.en", "tarot.m04.study.reversed.en", "tarot.m04.wellbeing.reversed.en", "tarot.m04.work.reversed.en",
  "tarot.m06.family.reversed.en", "tarot.m06.overview.reversed.en", "tarot.m06.work.reversed.en", "tarot.m07.family.reversed.en",
  "tarot.m07.study.reversed.en", "tarot.m07.study.upright.en", "tarot.m07.work.reversed.en", "tarot.m08.family.reversed.en",
  "tarot.m08.overview.reversed.en", "tarot.m08.wellbeing.reversed.en", "tarot.m08.work.reversed.en", "tarot.m08.work.upright.en",
  "tarot.m09.study.reversed.en", "tarot.m09.work.reversed.en", "tarot.m10.family.reversed.en", "tarot.m10.love.upright.en",
  "tarot.m10.overview.reversed.en", "tarot.m10.study.reversed.en", "tarot.m10.study.upright.en", "tarot.m10.wellbeing.upright.en",
  "tarot.m10.work.reversed.en", "tarot.m10.work.upright.en", "tarot.m11.family.reversed.en", "tarot.m11.overview.reversed.en",
  "tarot.m11.study.reversed.en", "tarot.m11.work.reversed.en", "tarot.m12.love.upright.en", "tarot.m12.wellbeing.upright.en",
  "tarot.m13.family.upright.en", "tarot.m13.love.reversed.en", "tarot.m14.family.reversed.en", "tarot.m14.love.reversed.en",
  "tarot.m14.overview.reversed.en", "tarot.m14.study.reversed.en", "tarot.m14.wellbeing.reversed.en", "tarot.m15.family.reversed.en",
  "tarot.m15.love.reversed.en", "tarot.m15.love.upright.en", "tarot.m15.overview.upright.en", "tarot.m15.wellbeing.reversed.en",
  "tarot.m15.work.upright.en", "tarot.m16.money.reversed.en", "tarot.m18.family.upright.en", "tarot.m18.love.upright.en",
  "tarot.m19.overview.reversed.en", "tarot.m19.study.reversed.en", "tarot.m19.wellbeing.reversed.en", "tarot.m21.love.upright.en",
  "tarot.m21.overview.upright.en", "tarot.m21.study.reversed.en", "tarot.m21.study.upright.en", "tarot.m21.wellbeing.upright.en",
  "tarot.m21.work.reversed.en", "tarot.pentacles01.study.reversed.en", "tarot.pentacles02.work.upright.en", "tarot.pentacles03.love.reversed.en",
  "tarot.pentacles03.study.reversed.en", "tarot.pentacles03.wellbeing.reversed.en", "tarot.pentacles04.family.reversed.en",
  "tarot.pentacles04.wellbeing.upright.en", "tarot.pentacles05.love.upright.en", "tarot.pentacles07.work.upright.en",
  "tarot.pentacles08.family.reversed.en", "tarot.pentacles08.family.upright.en", "tarot.pentacles08.overview.reversed.en",
  "tarot.pentacles08.study.reversed.en", "tarot.pentacles08.work.upright.en", "tarot.pentacles09.overview.upright.en",
  "tarot.pentacles09.study.upright.en", "tarot.pentacles09.work.reversed.en", "tarot.pentacles10.overview.reversed.en",
  "tarot.pentacles10.work.reversed.en", "tarot.pentacles12.wellbeing.reversed.en", "tarot.pentacles13.family.reversed.en",
  "tarot.pentacles13.love.upright.en", "tarot.pentacles13.overview.upright.en", "tarot.pentacles13.study.reversed.en",
  "tarot.pentacles13.wellbeing.reversed.en", "tarot.pentacles14.love.reversed.en", "tarot.pentacles14.money.reversed.en",
  "tarot.pentacles14.overview.reversed.en", "tarot.pentacles14.study.reversed.en", "tarot.swords01.family.reversed.en",
  "tarot.swords01.family.upright.en", "tarot.swords01.overview.upright.en", "tarot.swords01.study.reversed.en", "tarot.swords01.work.reversed.en",
  "tarot.swords02.love.upright.en", "tarot.swords02.money.reversed.en", "tarot.swords02.money.upright.en", "tarot.swords02.overview.reversed.en",
  "tarot.swords02.work.upright.en", "tarot.swords03.love.upright.en", "tarot.swords04.overview.upright.en", "tarot.swords06.family.reversed.en",
  "tarot.swords06.money.upright.en", "tarot.swords07.family.reversed.en", "tarot.swords07.love.reversed.en", "tarot.swords07.work.upright.en",
  "tarot.swords08.study.reversed.en", "tarot.swords09.work.reversed.en", "tarot.swords10.overview.upright.en", "tarot.swords10.work.upright.en",
  "tarot.swords11.family.reversed.en", "tarot.swords11.love.reversed.en", "tarot.swords11.overview.reversed.en", "tarot.swords11.study.reversed.en",
  "tarot.swords11.wellbeing.reversed.en", "tarot.swords11.wellbeing.upright.en", "tarot.swords11.work.reversed.en", "tarot.swords11.work.upright.en",
  "tarot.swords12.family.upright.en", "tarot.swords12.work.reversed.en", "tarot.swords12.work.upright.en", "tarot.swords13.love.reversed.en",
  "tarot.swords13.work.reversed.en", "tarot.swords14.family.reversed.en", "tarot.swords14.love.upright.en", "tarot.swords14.work.reversed.en",
  "tarot.swords14.work.upright.en", "tarot.wands02.family.upright.en", "tarot.wands02.overview.reversed.en", "tarot.wands02.study.reversed.en",
  "tarot.wands02.wellbeing.reversed.en", "tarot.wands02.work.reversed.en", "tarot.wands03.family.reversed.en", "tarot.wands03.money.reversed.en",
  "tarot.wands03.wellbeing.upright.en", "tarot.wands03.work.reversed.en", "tarot.wands04.family.reversed.en", "tarot.wands04.family.upright.en",
  "tarot.wands04.love.reversed.en", "tarot.wands04.love.upright.en", "tarot.wands04.money.reversed.en", "tarot.wands04.overview.reversed.en",
  "tarot.wands04.overview.upright.en", "tarot.wands04.study.upright.en", "tarot.wands04.wellbeing.reversed.en", "tarot.wands04.work.upright.en",
  "tarot.wands05.wellbeing.reversed.en", "tarot.wands06.love.upright.en", "tarot.wands06.money.reversed.en", "tarot.wands06.overview.upright.en",
  "tarot.wands06.work.upright.en", "tarot.wands07.love.reversed.en", "tarot.wands07.wellbeing.reversed.en", "tarot.wands07.work.reversed.en",
  "tarot.wands08.family.reversed.en", "tarot.wands08.love.reversed.en", "tarot.wands08.love.upright.en", "tarot.wands08.overview.upright.en",
  "tarot.wands08.wellbeing.reversed.en", "tarot.wands08.wellbeing.upright.en", "tarot.wands08.work.upright.en", "tarot.wands09.love.reversed.en",
  "tarot.wands10.family.reversed.en", "tarot.wands10.love.upright.en", "tarot.wands10.overview.reversed.en", "tarot.wands10.overview.upright.en",
  "tarot.wands10.wellbeing.upright.en", "tarot.wands10.work.upright.en", "tarot.wands12.family.reversed.en", "tarot.wands12.love.reversed.en",
  "tarot.wands12.overview.reversed.en", "tarot.wands12.wellbeing.reversed.en", "tarot.wands13.family.reversed.en", "tarot.wands13.love.upright.en",
  "tarot.wands13.overview.reversed.en", "tarot.wands13.study.reversed.en", "tarot.wands13.work.reversed.en", "tarot.wands14.family.reversed.en",
  "tarot.wands14.money.reversed.en", "tarot.wands14.overview.upright.en", "tarot.wands14.study.reversed.en", "tarot.wands14.wellbeing.reversed.en",
  // tarot/zh (231)
  "tarot.cups01.family.upright.zh", "tarot.cups01.love.reversed.zh", "tarot.cups01.love.upright.zh", "tarot.cups01.work.reversed.zh",
  "tarot.cups02.family.upright.zh", "tarot.cups02.love.reversed.zh", "tarot.cups02.overview.reversed.zh", "tarot.cups02.study.reversed.zh",
  "tarot.cups03.family.reversed.zh", "tarot.cups03.family.upright.zh", "tarot.cups03.love.upright.zh", "tarot.cups03.money.reversed.zh",
  "tarot.cups03.overview.upright.zh", "tarot.cups03.study.reversed.zh", "tarot.cups03.wellbeing.upright.zh", "tarot.cups03.work.reversed.zh",
  "tarot.cups04.family.reversed.zh", "tarot.cups04.work.reversed.zh", "tarot.cups05.money.upright.zh", "tarot.cups06.family.upright.zh",
  "tarot.cups06.love.reversed.zh", "tarot.cups06.love.upright.zh", "tarot.cups06.overview.upright.zh", "tarot.cups07.overview.reversed.zh",
  "tarot.cups08.work.upright.zh", "tarot.cups09.family.upright.zh", "tarot.cups10.family.reversed.zh", "tarot.cups10.love.reversed.zh",
  "tarot.cups10.wellbeing.reversed.zh", "tarot.cups10.work.reversed.zh", "tarot.cups11.overview.upright.zh", "tarot.cups11.wellbeing.reversed.zh",
  "tarot.cups12.overview.upright.zh", "tarot.cups12.work.reversed.zh", "tarot.cups13.family.reversed.zh", "tarot.cups13.love.reversed.zh",
  "tarot.cups13.work.reversed.zh", "tarot.cups14.love.reversed.zh", "tarot.cups14.wellbeing.reversed.zh", "tarot.cups14.work.reversed.zh",
  "tarot.cups14.work.upright.zh", "tarot.m00.love.reversed.zh", "tarot.m00.love.upright.zh", "tarot.m01.family.reversed.zh",
  "tarot.m01.love.upright.zh", "tarot.m02.family.reversed.zh", "tarot.m02.love.upright.zh", "tarot.m02.overview.reversed.zh",
  "tarot.m02.overview.upright.zh", "tarot.m02.wellbeing.reversed.zh", "tarot.m02.work.reversed.zh", "tarot.m04.family.reversed.zh",
  "tarot.m04.love.reversed.zh", "tarot.m04.study.reversed.zh", "tarot.m04.wellbeing.reversed.zh", "tarot.m04.work.reversed.zh",
  "tarot.m06.family.reversed.zh", "tarot.m06.overview.reversed.zh", "tarot.m06.work.reversed.zh", "tarot.m07.family.reversed.zh",
  "tarot.m07.study.reversed.zh", "tarot.m07.study.upright.zh", "tarot.m07.work.reversed.zh", "tarot.m08.family.reversed.zh",
  "tarot.m08.overview.reversed.zh", "tarot.m08.wellbeing.reversed.zh", "tarot.m08.work.reversed.zh", "tarot.m08.work.upright.zh",
  "tarot.m09.study.reversed.zh", "tarot.m09.work.reversed.zh", "tarot.m10.family.reversed.zh", "tarot.m10.love.upright.zh",
  "tarot.m10.overview.reversed.zh", "tarot.m10.study.reversed.zh", "tarot.m10.study.upright.zh", "tarot.m10.wellbeing.upright.zh",
  "tarot.m10.work.reversed.zh", "tarot.m10.work.upright.zh", "tarot.m11.family.reversed.zh", "tarot.m11.overview.reversed.zh",
  "tarot.m11.study.reversed.zh", "tarot.m11.work.reversed.zh", "tarot.m12.love.upright.zh", "tarot.m12.wellbeing.upright.zh",
  "tarot.m13.family.upright.zh", "tarot.m13.love.reversed.zh", "tarot.m14.family.reversed.zh", "tarot.m14.love.reversed.zh",
  "tarot.m14.overview.reversed.zh", "tarot.m14.study.reversed.zh", "tarot.m14.wellbeing.reversed.zh", "tarot.m15.family.reversed.zh",
  "tarot.m15.love.reversed.zh", "tarot.m15.love.upright.zh", "tarot.m15.overview.upright.zh", "tarot.m15.wellbeing.reversed.zh",
  "tarot.m15.work.upright.zh", "tarot.m16.money.reversed.zh", "tarot.m18.family.upright.zh", "tarot.m18.love.upright.zh",
  "tarot.m19.overview.reversed.zh", "tarot.m19.study.reversed.zh", "tarot.m19.wellbeing.reversed.zh", "tarot.m21.love.upright.zh",
  "tarot.m21.overview.upright.zh", "tarot.m21.study.reversed.zh", "tarot.m21.study.upright.zh", "tarot.m21.wellbeing.upright.zh",
  "tarot.m21.work.reversed.zh", "tarot.pentacles01.study.reversed.zh", "tarot.pentacles02.work.upright.zh", "tarot.pentacles03.love.reversed.zh",
  "tarot.pentacles03.study.reversed.zh", "tarot.pentacles03.wellbeing.reversed.zh", "tarot.pentacles04.family.reversed.zh",
  "tarot.pentacles04.wellbeing.upright.zh", "tarot.pentacles05.love.upright.zh", "tarot.pentacles07.work.upright.zh",
  "tarot.pentacles08.family.reversed.zh", "tarot.pentacles08.family.upright.zh", "tarot.pentacles08.overview.reversed.zh",
  "tarot.pentacles08.study.reversed.zh", "tarot.pentacles08.work.upright.zh", "tarot.pentacles09.overview.upright.zh",
  "tarot.pentacles09.study.upright.zh", "tarot.pentacles09.work.reversed.zh", "tarot.pentacles10.overview.reversed.zh",
  "tarot.pentacles10.work.reversed.zh", "tarot.pentacles12.wellbeing.reversed.zh", "tarot.pentacles13.family.reversed.zh",
  "tarot.pentacles13.love.upright.zh", "tarot.pentacles13.overview.upright.zh", "tarot.pentacles13.study.reversed.zh",
  "tarot.pentacles13.wellbeing.reversed.zh", "tarot.pentacles14.love.reversed.zh", "tarot.pentacles14.money.reversed.zh",
  "tarot.pentacles14.overview.reversed.zh", "tarot.pentacles14.study.reversed.zh", "tarot.swords01.family.reversed.zh",
  "tarot.swords01.family.upright.zh", "tarot.swords01.overview.upright.zh", "tarot.swords01.study.reversed.zh", "tarot.swords01.work.reversed.zh",
  "tarot.swords02.love.upright.zh", "tarot.swords02.money.reversed.zh", "tarot.swords02.money.upright.zh", "tarot.swords02.overview.reversed.zh",
  "tarot.swords02.work.upright.zh", "tarot.swords03.love.upright.zh", "tarot.swords04.overview.upright.zh", "tarot.swords06.family.reversed.zh",
  "tarot.swords06.money.upright.zh", "tarot.swords07.family.reversed.zh", "tarot.swords07.love.reversed.zh", "tarot.swords07.work.upright.zh",
  "tarot.swords08.study.reversed.zh", "tarot.swords09.work.reversed.zh", "tarot.swords10.overview.upright.zh", "tarot.swords10.work.upright.zh",
  "tarot.swords11.family.reversed.zh", "tarot.swords11.love.reversed.zh", "tarot.swords11.overview.reversed.zh", "tarot.swords11.study.reversed.zh",
  "tarot.swords11.wellbeing.reversed.zh", "tarot.swords11.wellbeing.upright.zh", "tarot.swords11.work.reversed.zh", "tarot.swords11.work.upright.zh",
  "tarot.swords12.family.upright.zh", "tarot.swords12.work.reversed.zh", "tarot.swords12.work.upright.zh", "tarot.swords13.love.reversed.zh",
  "tarot.swords13.work.reversed.zh", "tarot.swords14.family.reversed.zh", "tarot.swords14.love.upright.zh", "tarot.swords14.work.reversed.zh",
  "tarot.swords14.work.upright.zh", "tarot.wands02.family.upright.zh", "tarot.wands02.overview.reversed.zh", "tarot.wands02.study.reversed.zh",
  "tarot.wands02.wellbeing.reversed.zh", "tarot.wands02.work.reversed.zh", "tarot.wands03.family.reversed.zh", "tarot.wands03.money.reversed.zh",
  "tarot.wands03.wellbeing.upright.zh", "tarot.wands03.work.reversed.zh", "tarot.wands04.family.reversed.zh", "tarot.wands04.family.upright.zh",
  "tarot.wands04.love.reversed.zh", "tarot.wands04.love.upright.zh", "tarot.wands04.money.reversed.zh", "tarot.wands04.overview.reversed.zh",
  "tarot.wands04.overview.upright.zh", "tarot.wands04.study.upright.zh", "tarot.wands04.wellbeing.reversed.zh", "tarot.wands04.work.upright.zh",
  "tarot.wands05.wellbeing.reversed.zh", "tarot.wands06.love.upright.zh", "tarot.wands06.money.reversed.zh", "tarot.wands06.overview.upright.zh",
  "tarot.wands06.work.upright.zh", "tarot.wands07.love.reversed.zh", "tarot.wands07.wellbeing.reversed.zh", "tarot.wands07.work.reversed.zh",
  "tarot.wands08.family.reversed.zh", "tarot.wands08.love.reversed.zh", "tarot.wands08.love.upright.zh", "tarot.wands08.overview.upright.zh",
  "tarot.wands08.wellbeing.reversed.zh", "tarot.wands08.wellbeing.upright.zh", "tarot.wands08.work.upright.zh", "tarot.wands09.love.reversed.zh",
  "tarot.wands10.family.reversed.zh", "tarot.wands10.love.upright.zh", "tarot.wands10.overview.reversed.zh", "tarot.wands10.overview.upright.zh",
  "tarot.wands10.wellbeing.upright.zh", "tarot.wands10.work.upright.zh", "tarot.wands12.family.reversed.zh", "tarot.wands12.love.reversed.zh",
  "tarot.wands12.overview.reversed.zh", "tarot.wands12.wellbeing.reversed.zh", "tarot.wands13.family.reversed.zh", "tarot.wands13.love.upright.zh",
  "tarot.wands13.overview.reversed.zh", "tarot.wands13.study.reversed.zh", "tarot.wands13.work.reversed.zh", "tarot.wands14.family.reversed.zh",
  "tarot.wands14.money.reversed.zh", "tarot.wands14.overview.upright.zh", "tarot.wands14.study.reversed.zh", "tarot.wands14.wellbeing.reversed.zh",
  // zodiac/en (10)
  "zodiac.animal.11.family.na.en", "zodiac.animal.11.love.na.en", "zodiac.animal.11.study.na.en", "zodiac.animal.11.wellbeing.na.en",
  "zodiac.animal.4.wellbeing.na.en", "zodiac.animal.5.work.na.en", "zodiac.animal.8.overview.na.en", "zodiac.animal.8.work.na.en",
  "zodiac.animal.9.love.na.en", "zodiac.animal.9.study.na.en",
  // zodiac/zh (10)
  "zodiac.animal.11.family.na.zh", "zodiac.animal.11.love.na.zh", "zodiac.animal.11.study.na.zh", "zodiac.animal.11.wellbeing.na.zh",
  "zodiac.animal.4.wellbeing.na.zh", "zodiac.animal.5.work.na.zh", "zodiac.animal.8.overview.na.zh", "zodiac.animal.8.work.na.zh",
  "zodiac.animal.9.love.na.zh", "zodiac.animal.9.study.na.zh",
];
const full = id => { const [r, k] = BY[id]; return { ...k, ...r }; };
const TEXT = r => [r.why, ...r.deep_points, r.time_hint, ...r.actions, ...r.question_hooks];
const CASHFLOW = new RegExp(["โอน", "กันเงิน", "กันงบ", "กันค่า", "วงเงิน", "จัดสรร", "ตัดรายจ่าย", "ตัดงบ", "ลดรายจ่าย", "ตั้งงบ", "แบ่งเก็บ", "ยอดเก็บ",
  "ตั้งเพดาน", "กำหนดงบ", "แบ่งงบ", "ซองออม", "ยอดออม", "ตั้งเป้าหมายเก็บ", "ตั้งยอด", "กำหนดหมวดเงิน", "ตัดเงินอัตโนมัติ"].join("|"));
const OPEN_END = /(หาก|ถ้า|เมื่อ|ก่อน|หลัง|หรือ|และ|ที่)\s*$/;

test("A1 rows are there, every field kept, importer rules accept them, row count unchanged", async () => {
  assert.equal(new Set(REP).size, 902);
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
  assert.equal(pin(REP.map(id => [BY[id][0]])), "HaItK9PHDk1wJo84OTvbxu", "the delivered rows");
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
