"use strict";
// tests/unit/deep-qa6a-1229.test.js - lane Q4 third pass, batch a (owner entry 230; backlog of PARKED 235), child of integ-deep-qa5-1229 bc3b9d96.
// Locked before the data commit (~/LENSIQ-field/evals/deep-qa6a-1229/, evals-locks/deep-qa6a-1229.sha256). No row text here, only ids, rules and digests.
// Q4 EN/ZH re-sync of Thai-rewritten ids (1178 rows)
// The 1178 rows replace the same row ids (tools/deep-import.mjs --strict --partial --replace, importer unchanged):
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
  // astro/en (17)
  "astro.asc.7.love.na.en", "astro.asc.9.money.na.en", "astro.day.house.1.money.na.en", "astro.day.house.1.overview.na.en",
  "astro.day.house.2.overview.na.en", "astro.day.house.4.overview.na.en", "astro.day.house.7.money.na.en", "astro.day.sun.1.money.na.en",
  "astro.day.sun.10.love.na.en", "astro.day.sun.11.money.na.en", "astro.day.sun.5.money.na.en", "astro.day.sun.8.money.na.en",
  "astro.day.sun.9.money.na.en", "astro.day.sun.9.overview.na.en", "astro.el.earth.money.na.en", "astro.sun.1.money.na.en", "astro.sun.9.money.na.en",
  // astro/zh (16)
  "astro.asc.7.love.na.zh", "astro.asc.9.money.na.zh", "astro.day.house.1.money.na.zh", "astro.day.house.1.overview.na.zh",
  "astro.day.house.2.overview.na.zh", "astro.day.house.4.overview.na.zh", "astro.day.house.7.money.na.zh", "astro.day.sun.1.money.na.zh",
  "astro.day.sun.10.love.na.zh", "astro.day.sun.11.money.na.zh", "astro.day.sun.5.money.na.zh", "astro.day.sun.9.money.na.zh",
  "astro.day.sun.9.overview.na.zh", "astro.el.earth.money.na.zh", "astro.sun.1.money.na.zh", "astro.sun.9.money.na.zh",
  // bazi/en (10)
  "bazi.dm.0.money.na.en", "bazi.dm.1.money.na.en", "bazi.dm.2.money.na.en", "bazi.dm.4.money.na.en", "bazi.dm.5.money.na.en", "bazi.dm.6.money.na.en",
  "bazi.dm.8.love.na.en", "bazi.el.lo.earth.money.na.en", "bazi.god.PC.money.na.en", "bazi.luck.peer.money.na.en",
  // bazi/zh (9)
  "bazi.dm.0.money.na.zh", "bazi.dm.4.money.na.zh", "bazi.dm.5.money.na.zh", "bazi.dm.6.money.na.zh", "bazi.dm.8.love.na.zh", "bazi.dm.8.money.na.zh",
  "bazi.el.lo.earth.money.na.zh", "bazi.god.PC.money.na.zh", "bazi.luck.peer.money.na.zh",
  // birthday/en (38)
  "birthday.thai.day.0.family.na.en", "birthday.thai.day.0.love.na.en", "birthday.thai.day.0.money.na.en", "birthday.thai.day.0.overview.na.en",
  "birthday.thai.day.0.study.na.en", "birthday.thai.day.0.wellbeing.na.en", "birthday.thai.day.0.work.na.en", "birthday.thai.day.1.money.na.en",
  "birthday.thai.day.2.money.na.en", "birthday.thai.day.3.family.na.en", "birthday.thai.day.3.love.na.en", "birthday.thai.day.3.money.na.en",
  "birthday.thai.day.3.overview.na.en", "birthday.thai.day.3.study.na.en", "birthday.thai.day.3.wellbeing.na.en", "birthday.thai.day.3.work.na.en",
  "birthday.thai.day.4.money.na.en", "birthday.thai.day.5.family.na.en", "birthday.thai.day.5.love.na.en", "birthday.thai.day.5.money.na.en",
  "birthday.thai.day.5.overview.na.en", "birthday.thai.day.5.study.na.en", "birthday.thai.day.5.wellbeing.na.en", "birthday.thai.day.5.work.na.en",
  "birthday.thai.day.6.family.na.en", "birthday.thai.day.6.love.na.en", "birthday.thai.day.6.money.na.en", "birthday.thai.day.6.overview.na.en",
  "birthday.thai.day.6.study.na.en", "birthday.thai.day.6.wellbeing.na.en", "birthday.thai.day.6.work.na.en", "birthday.thai.day.7.family.na.en",
  "birthday.thai.day.7.love.na.en", "birthday.thai.day.7.money.na.en", "birthday.thai.day.7.overview.na.en", "birthday.thai.day.7.study.na.en",
  "birthday.thai.day.7.wellbeing.na.en", "birthday.thai.day.7.work.na.en",
  // birthday/zh (34)
  "birthday.thai.day.0.family.na.zh", "birthday.thai.day.0.love.na.zh", "birthday.thai.day.0.overview.na.zh", "birthday.thai.day.0.study.na.zh",
  "birthday.thai.day.0.wellbeing.na.zh", "birthday.thai.day.0.work.na.zh", "birthday.thai.day.2.money.na.zh", "birthday.thai.day.3.family.na.zh",
  "birthday.thai.day.3.love.na.zh", "birthday.thai.day.3.money.na.zh", "birthday.thai.day.3.overview.na.zh", "birthday.thai.day.3.study.na.zh",
  "birthday.thai.day.3.wellbeing.na.zh", "birthday.thai.day.3.work.na.zh", "birthday.thai.day.4.money.na.zh", "birthday.thai.day.5.family.na.zh",
  "birthday.thai.day.5.love.na.zh", "birthday.thai.day.5.overview.na.zh", "birthday.thai.day.5.study.na.zh", "birthday.thai.day.5.wellbeing.na.zh",
  "birthday.thai.day.5.work.na.zh", "birthday.thai.day.6.family.na.zh", "birthday.thai.day.6.love.na.zh", "birthday.thai.day.6.overview.na.zh",
  "birthday.thai.day.6.study.na.zh", "birthday.thai.day.6.wellbeing.na.zh", "birthday.thai.day.6.work.na.zh", "birthday.thai.day.7.family.na.zh",
  "birthday.thai.day.7.love.na.zh", "birthday.thai.day.7.money.na.zh", "birthday.thai.day.7.overview.na.zh", "birthday.thai.day.7.study.na.zh",
  "birthday.thai.day.7.wellbeing.na.zh", "birthday.thai.day.7.work.na.zh",
  // compat/en (9)
  "compat.CAT.money.money.na.en", "compat.bazi.dm.ctrl.money.na.en", "compat.bazi.money.na.en", "compat.decisions.money.na.en",
  "compat.longterm.money.na.en", "compat.thai.money.na.en", "compat.thai.yel.care.money.na.en", "compat.vedic.bhakoot.money.na.en",
  "compat.west.growth.money.na.en",
  // compat/zh (9)
  "compat.CAT.money.money.na.zh", "compat.bazi.dm.ctrl.money.na.zh", "compat.bazi.money.na.zh", "compat.decisions.money.na.zh",
  "compat.longterm.money.na.zh", "compat.thai.money.na.zh", "compat.thai.yel.care.money.na.zh", "compat.vedic.bhakoot.money.na.zh",
  "compat.west.growth.money.na.zh",
  // compatn/en (10)
  "compatn.CAT.money.money.na.en", "compatn.bazi.money.na.en", "compatn.thai.year.clash.family.na.en", "compatn.thai.year.clash.love.na.en",
  "compatn.thai.year.harm.love.na.en", "compatn.thai.year.same.family.na.en", "compatn.thai.year.same.love.na.en", "compatn.thai.year.six.family.na.en",
  "compatn.thai.year.three.love.na.en", "compatn.west.drive.family.na.en",
  // compatn/zh (10)
  "compatn.CAT.money.money.na.zh", "compatn.bazi.money.na.zh", "compatn.thai.year.clash.family.na.zh", "compatn.thai.year.clash.love.na.zh",
  "compatn.thai.year.harm.love.na.zh", "compatn.thai.year.same.family.na.zh", "compatn.thai.year.same.love.na.zh", "compatn.thai.year.six.family.na.zh",
  "compatn.thai.year.three.love.na.zh", "compatn.west.drive.family.na.zh",
  // dream/en (21)
  "dream.TOPICS.money.money.na.en", "dream.ant.money.na.en", "dream.baby.money.na.en", "dream.bag.money.na.en", "dream.bathroom.overview.na.en",
  "dream.elder.money.na.en", "dream.elephant.money.na.en", "dream.fall.money.na.en", "dream.flood.money.na.en", "dream.fruit.money.na.en",
  "dream.gold.money.na.en", "dream.horse.money.na.en", "dream.laugh.money.na.en", "dream.pig.money.na.en", "dream.plane.money.na.en",
  "dream.run.money.na.en", "dream.stairs.money.na.en", "dream.star.money.na.en", "dream.turtle.money.na.en", "dream.win.money.na.en",
  "dream.wind.money.na.en",
  // dream/zh (19)
  "dream.ant.money.na.zh", "dream.baby.money.na.zh", "dream.bag.money.na.zh", "dream.bathroom.overview.na.zh", "dream.elder.money.na.zh",
  "dream.fall.money.na.zh", "dream.flood.money.na.zh", "dream.fruit.money.na.zh", "dream.gold.money.na.zh", "dream.horse.money.na.zh",
  "dream.laugh.money.na.zh", "dream.pig.money.na.zh", "dream.plane.money.na.zh", "dream.run.money.na.zh", "dream.stairs.money.na.zh",
  "dream.star.money.na.zh", "dream.turtle.money.na.zh", "dream.win.money.na.zh", "dream.wind.money.na.zh",
  // face/en (177)
  "face.age.21.study.na.en", "face.age.25.money.na.en", "face.age.31.love.na.en", "face.age.31.overview.na.en", "face.age.31.work.na.en",
  "face.age.35.love.na.en", "face.age.35.overview.na.en", "face.age.35.work.na.en", "face.age.41.overview.na.en", "face.age.41.work.na.en",
  "face.age.44.overview.na.en", "face.age.44.work.na.en", "face.age.48.money.na.en", "face.age.48.overview.na.en", "face.age.48.work.na.en",
  "face.brow.gentle.family.na.en", "face.brow.gentle.love.na.en", "face.brow.gentle.overview.na.en", "face.brow.gentle.work.na.en",
  "face.brow.long.family.na.en", "face.brow.long.love.na.en", "face.brow.long.overview.na.en", "face.brow.long.work.na.en",
  "face.brow.note.high.family.na.en", "face.brow.note.high.love.na.en", "face.brow.note.high.overview.na.en", "face.brow.note.low.money.na.en",
  "face.brow.note.low.overview.na.en", "face.brow.note.low.work.na.en", "face.brow.short.money.na.en", "face.brow.straight.family.na.en",
  "face.brow.straight.work.na.en", "face.brow.sword.family.na.en", "face.brow.sword.love.na.en", "face.brow.sword.overview.na.en",
  "face.brow.sword.work.na.en", "face.brow.willow.family.na.en", "face.brow.willow.love.na.en", "face.brow.willow.overview.na.en",
  "face.brow.willow.work.na.en", "face.chin.balanced.love.na.en", "face.chin.balanced.overview.na.en", "face.chin.balanced.work.na.en",
  "face.chin.broad.overview.na.en", "face.chin.pointed.overview.na.en", "face.eye.balanced.love.na.en", "face.eye.balanced.overview.na.en",
  "face.eye.balanced.work.na.en", "face.eye.deer.love.na.en", "face.eye.deer.work.na.en", "face.eye.note.close.overview.na.en",
  "face.eye.note.close.wellbeing.na.en", "face.eye.note.close.work.na.en", "face.eye.note.wide.overview.na.en", "face.eye.note.wide.study.na.en",
  "face.eye.note.wide.work.na.en", "face.eye.soft.love.na.en", "face.eye.soft.overview.na.en", "face.eye.soft.work.na.en", "face.eye.tiger.love.na.en",
  "face.eye.tiger.overview.na.en", "face.eye.tiger.work.na.en", "face.mountain.level.high.family.na.en", "face.mountain.level.high.overview.na.en",
  "face.mountain.level.high.work.na.en", "face.mountain.level.low.love.na.en", "face.mountain.level.low.overview.na.en",
  "face.mountain.level.low.work.na.en", "face.mountain.level.mid.overview.na.en", "face.mountain.level.mid.study.na.en",
  "face.mountain.level.mid.work.na.en", "face.mouth.balanced.love.na.en", "face.mouth.balanced.overview.na.en", "face.mouth.balanced.work.na.en",
  "face.mouth.cherry.love.na.en", "face.mouth.cherry.overview.na.en", "face.mouth.cherry.study.na.en", "face.mouth.full.family.na.en",
  "face.mouth.full.love.na.en", "face.mouth.full.overview.na.en", "face.mouth.lip.lowerFull.love.na.en", "face.mouth.lip.lowerFull.overview.na.en",
  "face.mouth.lip.upperFull.family.na.en", "face.mouth.lip.upperFull.love.na.en", "face.mouth.lip.upperFull.overview.na.en",
  "face.mouth.moon.love.na.en", "face.mouth.moon.overview.na.en", "face.mouth.moon.work.na.en", "face.mouth.note.level.love.na.en",
  "face.mouth.note.level.overview.na.en", "face.mouth.note.level.wellbeing.na.en", "face.mouth.note.level.work.na.en", "face.mouth.note.up.love.na.en",
  "face.mouth.note.up.overview.na.en", "face.mouth.small.love.na.en", "face.mouth.small.overview.na.en", "face.mouth.small.work.na.en",
  "face.mouth.square.love.na.en", "face.mouth.square.overview.na.en", "face.mouth.square.work.na.en", "face.mouth.wide.love.na.en",
  "face.mouth.wide.overview.na.en", "face.mouth.wide.work.na.en", "face.nose.balanced.money.na.en", "face.nose.balanced.overview.na.en",
  "face.nose.balanced.work.na.en", "face.nose.compact.money.na.en", "face.nose.compact.overview.na.en", "face.nose.compact.work.na.en",
  "face.nose.gall.money.na.en", "face.nose.gall.overview.na.en", "face.nose.gall.work.na.en", "face.nose.lion.money.na.en",
  "face.nose.lion.overview.na.en", "face.nose.lion.work.na.en", "face.nose.refined.money.na.en", "face.nose.refined.overview.na.en",
  "face.nose.refined.work.na.en", "face.nose.tube.money.na.en", "face.nose.tube.overview.na.en", "face.nose.tube.work.na.en",
  "face.palace.caibo.high.overview.na.en", "face.palace.caibo.low.money.na.en", "face.palace.caibo.mid.money.na.en",
  "face.palace.caibo.mid.overview.na.en", "face.palace.fude.high.wellbeing.na.en", "face.palace.fude.low.money.na.en",
  "face.palace.fuqi.high.family.na.en", "face.palace.fuqi.high.love.na.en", "face.palace.fuqi.high.overview.na.en", "face.palace.fuqi.low.family.na.en",
  "face.palace.fuqi.low.love.na.en", "face.palace.fuqi.low.overview.na.en", "face.palace.fuqi.mid.family.na.en", "face.palace.fuqi.mid.love.na.en",
  "face.palace.fuqi.mid.overview.na.en", "face.palace.guanlu.high.money.na.en", "face.palace.jie.high.overview.na.en",
  "face.palace.jie.high.wellbeing.na.en", "face.palace.jie.high.work.na.en", "face.palace.ming.high.love.na.en", "face.palace.ming.high.overview.na.en",
  "face.palace.ming.high.work.na.en", "face.palace.ming.low.work.na.en", "face.palace.tianzhai.high.money.na.en",
  "face.palace.tianzhai.low.money.na.en", "face.palace.tianzhai.low.overview.na.en", "face.palace.tianzhai.mid.money.na.en",
  "face.palace.xiongdi.high.family.na.en", "face.palace.xiongdi.high.overview.na.en", "face.palace.xiongdi.high.work.na.en",
  "face.palace.xiongdi.low.family.na.en", "face.palace.xiongdi.low.overview.na.en", "face.palace.xiongdi.low.work.na.en",
  "face.palace.xiongdi.mid.family.na.en", "face.palace.xiongdi.mid.overview.na.en", "face.palace.xiongdi.mid.work.na.en",
  "face.palace.zinv.high.family.na.en", "face.palace.zinv.high.love.na.en", "face.palace.zinv.high.overview.na.en", "face.palace.zinv.low.family.na.en",
  "face.palace.zinv.low.overview.na.en", "face.palace.zinv.low.study.na.en", "face.palace.zinv.mid.family.na.en", "face.palace.zinv.mid.love.na.en",
  "face.palace.zinv.mid.overview.na.en", "face.philtrum.short.overview.na.en", "face.philtrum.short.wellbeing.na.en", "face.philtrum.short.work.na.en",
  "face.river.level.high.love.na.en", "face.river.level.high.overview.na.en", "face.river.level.high.work.na.en", "face.river.level.low.love.na.en",
  "face.river.level.mid.money.na.en", "face.river.level.mid.overview.na.en", "face.river.level.mid.work.na.en", "face.zone.middle.money.na.en",
  // face/zh (176)
  "face.age.21.study.na.zh", "face.age.25.money.na.zh", "face.age.31.love.na.zh", "face.age.31.overview.na.zh", "face.age.31.work.na.zh",
  "face.age.35.love.na.zh", "face.age.35.overview.na.zh", "face.age.35.work.na.zh", "face.age.41.overview.na.zh", "face.age.41.work.na.zh",
  "face.age.44.money.na.zh", "face.age.44.overview.na.zh", "face.age.44.work.na.zh", "face.age.48.money.na.zh", "face.age.48.overview.na.zh",
  "face.age.48.work.na.zh", "face.brow.gentle.family.na.zh", "face.brow.gentle.love.na.zh", "face.brow.gentle.overview.na.zh",
  "face.brow.gentle.work.na.zh", "face.brow.long.family.na.zh", "face.brow.long.love.na.zh", "face.brow.long.overview.na.zh",
  "face.brow.long.work.na.zh", "face.brow.note.high.family.na.zh", "face.brow.note.high.love.na.zh", "face.brow.note.high.overview.na.zh",
  "face.brow.note.low.money.na.zh", "face.brow.note.low.overview.na.zh", "face.brow.note.low.work.na.zh", "face.brow.short.money.na.zh",
  "face.brow.straight.family.na.zh", "face.brow.straight.work.na.zh", "face.brow.sword.family.na.zh", "face.brow.sword.love.na.zh",
  "face.brow.sword.overview.na.zh", "face.brow.sword.work.na.zh", "face.brow.willow.family.na.zh", "face.brow.willow.love.na.zh",
  "face.brow.willow.overview.na.zh", "face.brow.willow.work.na.zh", "face.chin.balanced.love.na.zh", "face.chin.balanced.overview.na.zh",
  "face.chin.balanced.work.na.zh", "face.chin.broad.overview.na.zh", "face.chin.pointed.overview.na.zh", "face.eye.balanced.love.na.zh",
  "face.eye.balanced.overview.na.zh", "face.eye.balanced.work.na.zh", "face.eye.deer.love.na.zh", "face.eye.deer.work.na.zh",
  "face.eye.note.close.overview.na.zh", "face.eye.note.close.wellbeing.na.zh", "face.eye.note.close.work.na.zh", "face.eye.note.wide.overview.na.zh",
  "face.eye.note.wide.study.na.zh", "face.eye.note.wide.work.na.zh", "face.eye.soft.love.na.zh", "face.eye.soft.overview.na.zh",
  "face.eye.soft.work.na.zh", "face.eye.tiger.love.na.zh", "face.eye.tiger.overview.na.zh", "face.eye.tiger.work.na.zh",
  "face.mountain.level.high.family.na.zh", "face.mountain.level.high.overview.na.zh", "face.mountain.level.high.work.na.zh",
  "face.mountain.level.low.love.na.zh", "face.mountain.level.low.overview.na.zh", "face.mountain.level.low.work.na.zh",
  "face.mountain.level.mid.overview.na.zh", "face.mountain.level.mid.study.na.zh", "face.mountain.level.mid.work.na.zh",
  "face.mouth.balanced.love.na.zh", "face.mouth.balanced.overview.na.zh", "face.mouth.balanced.work.na.zh", "face.mouth.cherry.love.na.zh",
  "face.mouth.cherry.overview.na.zh", "face.mouth.cherry.study.na.zh", "face.mouth.full.family.na.zh", "face.mouth.full.love.na.zh",
  "face.mouth.full.overview.na.zh", "face.mouth.lip.lowerFull.love.na.zh", "face.mouth.lip.lowerFull.overview.na.zh",
  "face.mouth.lip.upperFull.family.na.zh", "face.mouth.lip.upperFull.love.na.zh", "face.mouth.lip.upperFull.overview.na.zh",
  "face.mouth.moon.love.na.zh", "face.mouth.moon.overview.na.zh", "face.mouth.moon.work.na.zh", "face.mouth.note.level.love.na.zh",
  "face.mouth.note.level.overview.na.zh", "face.mouth.note.level.wellbeing.na.zh", "face.mouth.note.level.work.na.zh", "face.mouth.note.up.love.na.zh",
  "face.mouth.note.up.overview.na.zh", "face.mouth.small.love.na.zh", "face.mouth.small.overview.na.zh", "face.mouth.small.work.na.zh",
  "face.mouth.square.love.na.zh", "face.mouth.square.overview.na.zh", "face.mouth.square.work.na.zh", "face.mouth.wide.love.na.zh",
  "face.mouth.wide.overview.na.zh", "face.mouth.wide.work.na.zh", "face.nose.balanced.money.na.zh", "face.nose.balanced.overview.na.zh",
  "face.nose.balanced.work.na.zh", "face.nose.compact.money.na.zh", "face.nose.compact.overview.na.zh", "face.nose.compact.work.na.zh",
  "face.nose.gall.money.na.zh", "face.nose.gall.overview.na.zh", "face.nose.gall.work.na.zh", "face.nose.lion.money.na.zh",
  "face.nose.lion.overview.na.zh", "face.nose.lion.work.na.zh", "face.nose.refined.money.na.zh", "face.nose.refined.overview.na.zh",
  "face.nose.refined.work.na.zh", "face.nose.tube.money.na.zh", "face.nose.tube.overview.na.zh", "face.nose.tube.work.na.zh",
  "face.palace.caibo.high.money.na.zh", "face.palace.caibo.low.money.na.zh", "face.palace.caibo.mid.overview.na.zh",
  "face.palace.fude.high.wellbeing.na.zh", "face.palace.fude.low.money.na.zh", "face.palace.fuqi.high.family.na.zh", "face.palace.fuqi.high.love.na.zh",
  "face.palace.fuqi.high.overview.na.zh", "face.palace.fuqi.low.family.na.zh", "face.palace.fuqi.low.love.na.zh", "face.palace.fuqi.low.overview.na.zh",
  "face.palace.fuqi.mid.family.na.zh", "face.palace.fuqi.mid.love.na.zh", "face.palace.fuqi.mid.overview.na.zh", "face.palace.guanlu.high.money.na.zh",
  "face.palace.jie.high.overview.na.zh", "face.palace.jie.high.wellbeing.na.zh", "face.palace.jie.high.work.na.zh", "face.palace.ming.high.love.na.zh",
  "face.palace.ming.high.overview.na.zh", "face.palace.ming.high.work.na.zh", "face.palace.ming.low.work.na.zh",
  "face.palace.tianzhai.high.money.na.zh", "face.palace.tianzhai.low.money.na.zh", "face.palace.tianzhai.low.overview.na.zh",
  "face.palace.tianzhai.mid.money.na.zh", "face.palace.xiongdi.high.family.na.zh", "face.palace.xiongdi.high.overview.na.zh",
  "face.palace.xiongdi.high.work.na.zh", "face.palace.xiongdi.low.family.na.zh", "face.palace.xiongdi.low.overview.na.zh",
  "face.palace.xiongdi.low.work.na.zh", "face.palace.xiongdi.mid.family.na.zh", "face.palace.xiongdi.mid.overview.na.zh",
  "face.palace.xiongdi.mid.work.na.zh", "face.palace.zinv.high.family.na.zh", "face.palace.zinv.high.love.na.zh",
  "face.palace.zinv.high.overview.na.zh", "face.palace.zinv.low.family.na.zh", "face.palace.zinv.low.overview.na.zh",
  "face.palace.zinv.low.study.na.zh", "face.palace.zinv.mid.family.na.zh", "face.palace.zinv.mid.love.na.zh", "face.palace.zinv.mid.overview.na.zh",
  "face.philtrum.short.overview.na.zh", "face.philtrum.short.wellbeing.na.zh", "face.philtrum.short.work.na.zh", "face.river.level.high.love.na.zh",
  "face.river.level.high.overview.na.zh", "face.river.level.high.work.na.zh", "face.river.level.low.love.na.zh", "face.river.level.mid.money.na.zh",
  "face.river.level.mid.work.na.zh", "face.zone.middle.money.na.zh",
  // fengshui/en (34)
  "fengshui.month.center.8.money.na.en", "fengshui.rec.door.S.money.na.en", "fengshui.room.bath.C.s8.money.na.en",
  "fengshui.room.bath.E.s8.money.na.en", "fengshui.room.bath.NW.s9.family.na.en", "fengshui.room.bath.SE.s8.money.na.en",
  "fengshui.room.bath.SE.s9.money.na.en", "fengshui.room.bed.C.s8.money.na.en", "fengshui.room.bed.N.s8.money.na.en",
  "fengshui.room.bed.NE.s5.family.na.en", "fengshui.room.bed.NE.s8.money.na.en", "fengshui.room.bed.S.s8.money.na.en",
  "fengshui.room.bed.SE.s8.money.na.en", "fengshui.room.bed.SE.s9.money.na.en", "fengshui.room.bed.W.s8.money.na.en",
  "fengshui.room.door.C.s8.money.na.en", "fengshui.room.door.N.s8.money.na.en", "fengshui.room.door.S.s1.money.na.en",
  "fengshui.room.kitchen.S.s8.money.na.en", "fengshui.room.kitchen.SE.s3.money.na.en", "fengshui.room.kitchen.SE.s5.money.na.en",
  "fengshui.room.kitchen.SE.s9.money.na.en", "fengshui.room.living.C.s8.money.na.en", "fengshui.room.living.NE.s8.money.na.en",
  "fengshui.room.living.NW.s8.money.na.en", "fengshui.room.living.SE.s3.money.na.en", "fengshui.room.living.SE.s8.money.na.en",
  "fengshui.room.living.SE.s9.money.na.en", "fengshui.room.living.SW.s8.money.na.en", "fengshui.room.living.W.s8.money.na.en",
  "fengshui.room.work.C.s8.money.na.en", "fengshui.room.work.S.s9.money.na.en", "fengshui.room.work.W.s8.money.na.en",
  "fengshui.year.center.8.money.na.en",
  // fengshui/zh (33)
  "fengshui.month.center.8.money.na.zh", "fengshui.rec.door.S.money.na.zh", "fengshui.room.bath.E.s8.money.na.zh",
  "fengshui.room.bath.NW.s9.family.na.zh", "fengshui.room.bath.SE.s8.money.na.zh", "fengshui.room.bath.SE.s9.money.na.zh",
  "fengshui.room.bed.C.s8.money.na.zh", "fengshui.room.bed.N.s8.money.na.zh", "fengshui.room.bed.NE.s5.family.na.zh",
  "fengshui.room.bed.NE.s8.money.na.zh", "fengshui.room.bed.S.s8.money.na.zh", "fengshui.room.bed.SE.s8.money.na.zh",
  "fengshui.room.bed.SE.s9.money.na.zh", "fengshui.room.bed.W.s8.money.na.zh", "fengshui.room.door.C.s8.money.na.zh",
  "fengshui.room.door.N.s8.money.na.zh", "fengshui.room.door.S.s1.money.na.zh", "fengshui.room.kitchen.S.s8.money.na.zh",
  "fengshui.room.kitchen.SE.s3.money.na.zh", "fengshui.room.kitchen.SE.s5.money.na.zh", "fengshui.room.kitchen.SE.s9.money.na.zh",
  "fengshui.room.living.C.s8.money.na.zh", "fengshui.room.living.NE.s8.money.na.zh", "fengshui.room.living.NW.s8.money.na.zh",
  "fengshui.room.living.SE.s1.money.na.zh", "fengshui.room.living.SE.s3.money.na.zh", "fengshui.room.living.SE.s9.money.na.zh",
  "fengshui.room.living.SW.s8.money.na.zh", "fengshui.room.living.W.s8.money.na.zh", "fengshui.room.work.C.s8.money.na.zh",
  "fengshui.room.work.S.s9.money.na.zh", "fengshui.room.work.W.s8.money.na.zh", "fengshui.year.center.8.money.na.zh",
  // iching/en (14)
  "iching.14.money.na.en", "iching.23.money.na.en", "iching.26.money.na.en", "iching.3.money.na.en", "iching.33.money.na.en", "iching.34.work.na.en",
  "iching.39.money.na.en", "iching.41.money.na.en", "iching.47.money.na.en", "iching.55.money.na.en", "iching.60.money.na.en", "iching.63.money.na.en",
  "iching.7.money.na.en", "iching.9.money.na.en",
  // iching/zh (13)
  "iching.14.money.na.zh", "iching.23.money.na.zh", "iching.26.money.na.zh", "iching.3.money.na.zh", "iching.33.money.na.zh", "iching.34.work.na.zh",
  "iching.39.money.na.zh", "iching.41.money.na.zh", "iching.47.money.na.zh", "iching.55.money.na.zh", "iching.60.money.na.zh", "iching.63.money.na.zh",
  "iching.7.money.na.zh",
  // lek7/en (10)
  "lek7.l7.0.favourable.work.na.en", "lek7.l7.1.caution.money.na.en", "lek7.l7.1.caution.overview.na.en", "lek7.l7.1.caution.work.na.en",
  "lek7.l7.1.favourable.money.na.en", "lek7.l7.1.neutral.money.na.en", "lek7.l7.1.neutral.work.na.en", "lek7.l7.2.caution.overview.na.en",
  "lek7.l7.5.caution.overview.na.en", "lek7.l7.5.caution.work.na.en",
  // lek7/zh (9)
  "lek7.l7.0.favourable.work.na.zh", "lek7.l7.1.caution.money.na.zh", "lek7.l7.1.caution.overview.na.zh", "lek7.l7.1.caution.work.na.zh",
  "lek7.l7.1.neutral.money.na.zh", "lek7.l7.1.neutral.work.na.zh", "lek7.l7.2.caution.overview.na.zh", "lek7.l7.5.caution.overview.na.zh",
  "lek7.l7.5.caution.work.na.zh",
  // lifegraph/en (6)
  "lifegraph.lg.luck.peer.money.na.en", "lifegraph.lg.maha.7.money.na.en", "lifegraph.lg.now.money.favourable.money.na.en",
  "lifegraph.lg.now.money.neutral.family.na.en", "lifegraph.lg.now.money.neutral.money.na.en", "lifegraph.lg.now.money.neutral.overview.na.en",
  // lifegraph/zh (6)
  "lifegraph.lg.luck.peer.money.na.zh", "lifegraph.lg.luck.wealth.money.na.zh", "lifegraph.lg.maha.7.money.na.zh",
  "lifegraph.lg.now.money.neutral.family.na.zh", "lifegraph.lg.now.money.neutral.money.na.zh", "lifegraph.lg.now.money.neutral.overview.na.zh",
  // luckycolor/en (3)
  "luckycolor.GOALS.work.work.na.en", "luckycolor.montri.family.na.en", "luckycolor.red.money.na.en",
  // luckycolor/zh (5)
  "luckycolor.GOALS.work.work.na.zh", "luckycolor.black.money.na.zh", "luckycolor.montri.family.na.zh", "luckycolor.red.money.na.zh",
  "luckycolor.sky.money.na.zh",
  // numbers/en (29)
  "numbers.pair.08.overview.na.en", "numbers.pair.16.money.na.en", "numbers.pair.36.money.na.en", "numbers.pair.38.money.na.en",
  "numbers.pair.56.money.na.en", "numbers.pair.60.money.na.en", "numbers.pair.65.money.na.en", "numbers.pair.68.money.na.en",
  "numbers.pair.72.money.na.en", "numbers.pair.78.money.na.en", "numbers.pair.80.money.na.en", "numbers.pair.86.money.na.en",
  "numbers.pair.87.money.na.en", "numbers.sum.36.money.na.en", "numbers.sum.56.money.na.en", "numbers.sum.56.overview.na.en",
  "numbers.sum.6.money.na.en", "numbers.sum.60.money.na.en", "numbers.sum.65.money.na.en", "numbers.sum.68.money.na.en", "numbers.sum.71.family.na.en",
  "numbers.sum.72.money.na.en", "numbers.sum.76.money.na.en", "numbers.sum.78.money.na.en", "numbers.sum.80.money.na.en", "numbers.sum.84.money.na.en",
  "numbers.sum.85.money.na.en", "numbers.sum.86.money.na.en", "numbers.sum.89.money.na.en",
  // numbers/zh (30)
  "numbers.pair.08.overview.na.zh", "numbers.pair.16.money.na.zh", "numbers.pair.36.money.na.zh", "numbers.pair.38.money.na.zh",
  "numbers.pair.56.money.na.zh", "numbers.pair.60.money.na.zh", "numbers.pair.65.money.na.zh", "numbers.pair.68.money.na.zh",
  "numbers.pair.72.money.na.zh", "numbers.pair.78.money.na.zh", "numbers.pair.80.money.na.zh", "numbers.pair.86.money.na.zh",
  "numbers.pair.87.money.na.zh", "numbers.sum.27.money.na.zh", "numbers.sum.36.money.na.zh", "numbers.sum.56.money.na.zh",
  "numbers.sum.56.overview.na.zh", "numbers.sum.6.money.na.zh", "numbers.sum.60.money.na.zh", "numbers.sum.65.money.na.zh",
  "numbers.sum.68.money.na.zh", "numbers.sum.71.family.na.zh", "numbers.sum.72.money.na.zh", "numbers.sum.76.money.na.zh", "numbers.sum.78.money.na.zh",
  "numbers.sum.80.money.na.zh", "numbers.sum.84.money.na.zh", "numbers.sum.85.money.na.zh", "numbers.sum.86.money.na.zh", "numbers.sum.89.money.na.zh",
  // palm/en (83)
  "palm.bagua.gen.money.na.en", "palm.bagua.xun.money.na.en", "palm.fate.absent.money.na.en", "palm.fate.absent.overview.na.en",
  "palm.fate.absent.work.na.en", "palm.fate.deep.money.na.en", "palm.fate.fromLife.family.na.en", "palm.fate.fromLife.overview.na.en",
  "palm.fate.fromLife.work.na.en", "palm.fate.fromMiddle.money.na.en", "palm.fate.fromMoon.money.na.en", "palm.fate.fromMoon.overview.na.en",
  "palm.fate.fromMoon.work.na.en", "palm.fate.fromWrist.money.na.en", "palm.fate.fromWrist.overview.na.en", "palm.fate.fromWrist.work.na.en",
  "palm.fingerdom.apollo.overview.na.en", "palm.fingerdom.balanced.love.na.en", "palm.fingerdom.balanced.overview.na.en",
  "palm.fingerdom.balanced.work.na.en", "palm.fingerdom.jupiter.overview.na.en", "palm.fingerdom.mercury.overview.na.en",
  "palm.fingerdom.saturn.overview.na.en", "palm.head.gentle.overview.na.en", "palm.head.gentle.study.na.en", "palm.head.long.overview.na.en",
  "palm.head.long.work.na.en", "palm.head.medium.overview.na.en", "palm.head.medium.study.na.en", "palm.head.medium.work.na.en",
  "palm.head.short.overview.na.en", "palm.head.short.work.na.en", "palm.head.sloping.love.na.en", "palm.head.sloping.overview.na.en",
  "palm.head.sloping.work.na.en", "palm.heart.breaks.love.na.en", "palm.heart.breaks.overview.na.en", "palm.heart.breaks.wellbeing.na.en",
  "palm.heart.curved.family.na.en", "palm.heart.curved.love.na.en", "palm.heart.curved.overview.na.en", "palm.heart.deep.family.na.en",
  "palm.heart.deep.love.na.en", "palm.heart.deep.overview.na.en", "palm.heart.endMiddle.love.na.en", "palm.heart.endMiddle.overview.na.en",
  "palm.heart.endMiddle.work.na.en", "palm.heart.faint.love.na.en", "palm.heart.faint.wellbeing.na.en", "palm.heart.straight.love.na.en",
  "palm.heart.straight.overview.na.en", "palm.heart.straight.work.na.en", "palm.minor.money.no.overview.na.en", "palm.minor.money.yes.money.na.en",
  "palm.minor.money.yes.overview.na.en", "palm.minor.sun.yes.overview.na.en", "palm.minor.sun.yes.work.na.en", "palm.pinky.long.money.na.en",
  "palm.pinky.long.overview.na.en", "palm.pinky.long.work.na.en", "palm.pinky.medium.overview.na.en", "palm.pinky.medium.work.na.en",
  "palm.pinky.short.overview.na.en", "palm.spread.close.love.na.en", "palm.spread.close.money.na.en", "palm.spread.close.overview.na.en",
  "palm.spread.medium.love.na.en", "palm.spread.medium.overview.na.en", "palm.spread.medium.work.na.en", "palm.spread.open.overview.na.en",
  "palm.spread.open.work.na.en", "palm.thumbangle.medium.family.na.en", "palm.thumbangle.medium.love.na.en", "palm.thumbangle.medium.overview.na.en",
  "palm.thumbangle.medium.work.na.en", "palm.thumbangle.narrow.love.na.en", "palm.thumbangle.narrow.money.na.en",
  "palm.thumbangle.narrow.overview.na.en", "palm.thumbangle.narrow.wellbeing.na.en", "palm.thumbangle.wide.love.na.en",
  "palm.thumbangle.wide.overview.na.en", "palm.thumbangle.wide.study.na.en", "palm.thumbangle.wide.work.na.en",
  // palm/zh (84)
  "palm.bagua.gen.money.na.zh", "palm.bagua.xun.money.na.zh", "palm.fate.absent.money.na.zh", "palm.fate.absent.overview.na.zh",
  "palm.fate.absent.work.na.zh", "palm.fate.deep.money.na.zh", "palm.fate.fromLife.family.na.zh", "palm.fate.fromLife.overview.na.zh",
  "palm.fate.fromLife.work.na.zh", "palm.fate.fromMiddle.money.na.zh", "palm.fate.fromMoon.money.na.zh", "palm.fate.fromMoon.overview.na.zh",
  "palm.fate.fromMoon.work.na.zh", "palm.fate.fromWrist.money.na.zh", "palm.fate.fromWrist.overview.na.zh", "palm.fate.fromWrist.work.na.zh",
  "palm.fingerdom.apollo.overview.na.zh", "palm.fingerdom.balanced.love.na.zh", "palm.fingerdom.balanced.overview.na.zh",
  "palm.fingerdom.balanced.work.na.zh", "palm.fingerdom.jupiter.overview.na.zh", "palm.fingerdom.mercury.overview.na.zh",
  "palm.fingerdom.saturn.overview.na.zh", "palm.head.gentle.overview.na.zh", "palm.head.gentle.study.na.zh", "palm.head.long.overview.na.zh",
  "palm.head.long.work.na.zh", "palm.head.medium.overview.na.zh", "palm.head.medium.study.na.zh", "palm.head.medium.work.na.zh",
  "palm.head.short.overview.na.zh", "palm.head.short.work.na.zh", "palm.head.sloping.love.na.zh", "palm.head.sloping.overview.na.zh",
  "palm.head.sloping.work.na.zh", "palm.heart.breaks.love.na.zh", "palm.heart.breaks.overview.na.zh", "palm.heart.breaks.wellbeing.na.zh",
  "palm.heart.curved.family.na.zh", "palm.heart.curved.love.na.zh", "palm.heart.curved.overview.na.zh", "palm.heart.deep.family.na.zh",
  "palm.heart.deep.love.na.zh", "palm.heart.deep.overview.na.zh", "palm.heart.endMiddle.love.na.zh", "palm.heart.endMiddle.overview.na.zh",
  "palm.heart.endMiddle.work.na.zh", "palm.heart.faint.love.na.zh", "palm.heart.faint.wellbeing.na.zh", "palm.heart.straight.love.na.zh",
  "palm.heart.straight.overview.na.zh", "palm.heart.straight.work.na.zh", "palm.minor.bracelet.yes.money.na.zh", "palm.minor.money.no.overview.na.zh",
  "palm.minor.money.yes.money.na.zh", "palm.minor.money.yes.overview.na.zh", "palm.minor.sun.yes.overview.na.zh", "palm.minor.sun.yes.work.na.zh",
  "palm.pinky.long.money.na.zh", "palm.pinky.long.overview.na.zh", "palm.pinky.long.work.na.zh", "palm.pinky.medium.overview.na.zh",
  "palm.pinky.medium.work.na.zh", "palm.pinky.short.overview.na.zh", "palm.spread.close.love.na.zh", "palm.spread.close.money.na.zh",
  "palm.spread.close.overview.na.zh", "palm.spread.medium.love.na.zh", "palm.spread.medium.overview.na.zh", "palm.spread.medium.work.na.zh",
  "palm.spread.open.overview.na.zh", "palm.spread.open.work.na.zh", "palm.thumbangle.medium.family.na.zh", "palm.thumbangle.medium.love.na.zh",
  "palm.thumbangle.medium.overview.na.zh", "palm.thumbangle.medium.work.na.zh", "palm.thumbangle.narrow.love.na.zh",
  "palm.thumbangle.narrow.money.na.zh", "palm.thumbangle.narrow.overview.na.zh", "palm.thumbangle.narrow.wellbeing.na.zh",
  "palm.thumbangle.wide.love.na.zh", "palm.thumbangle.wide.overview.na.zh", "palm.thumbangle.wide.study.na.zh", "palm.thumbangle.wide.work.na.zh",
  // pet/en (8)
  "pet.black.love.na.en", "pet.black.overview.na.en", "pet.cat.family.na.en", "pet.cat.overview.na.en", "pet.grey.overview.na.en",
  "pet.pig.money.na.en", "pet.species.dog.money.na.en", "pet.white.wellbeing.na.en",
  // pet/zh (8)
  "pet.black.love.na.zh", "pet.black.overview.na.zh", "pet.cat.family.na.zh", "pet.cat.overview.na.zh", "pet.grey.overview.na.zh",
  "pet.pig.money.na.zh", "pet.species.dog.money.na.zh", "pet.white.wellbeing.na.zh",
  // planner/en (6)
  "planner.car.money.na.en", "planner.contract.overview.na.en", "planner.ordain.overview.na.en", "planner.wd.branch.5.money.na.en",
  "planner.wd.contract.3.overview.na.en", "planner.zHarmony.overview.na.en",
  // planner/zh (6)
  "planner.car.money.na.zh", "planner.contract.overview.na.zh", "planner.ordain.overview.na.zh", "planner.wd.branch.5.money.na.zh",
  "planner.wd.contract.3.overview.na.zh", "planner.zHarmony.overview.na.zh",
  // taksa/en (15)
  "taksa.maha.1.kalakini.money.na.en", "taksa.maha.4.mula.money.na.en", "taksa.maha.6.kalakini.money.na.en", "taksa.maha.6.mula.money.na.en",
  "taksa.maha.7.mula.money.na.en", "taksa.tk.det.1.money.na.en", "taksa.tk.kalakini.2.money.na.en", "taksa.tk.kalakini.6.money.na.en",
  "taksa.tk.mula.2.money.na.en", "taksa.tk.mula.3.money.na.en", "taksa.tk.mula.6.money.na.en", "taksa.tk.mula.7.money.na.en",
  "taksa.tk.sri.6.money.na.en", "taksa.tk.utsaha.2.money.na.en", "taksa.tk.utsaha.8.money.na.en",
  // taksa/zh (15)
  "taksa.maha.1.kalakini.money.na.zh", "taksa.maha.4.mula.money.na.zh", "taksa.maha.6.kalakini.money.na.zh", "taksa.maha.6.mula.money.na.zh",
  "taksa.maha.7.mula.money.na.zh", "taksa.tk.det.1.money.na.zh", "taksa.tk.kalakini.2.money.na.zh", "taksa.tk.kalakini.6.money.na.zh",
  "taksa.tk.mula.2.money.na.zh", "taksa.tk.mula.3.money.na.zh", "taksa.tk.mula.6.money.na.zh", "taksa.tk.mula.7.money.na.zh",
  "taksa.tk.sri.6.money.na.zh", "taksa.tk.utsaha.2.money.na.zh", "taksa.tk.utsaha.8.money.na.zh",
  // tarot/en (69)
  "tarot.cups01.money.upright.en", "tarot.cups03.money.upright.en", "tarot.cups04.money.reversed.en", "tarot.cups05.money.reversed.en",
  "tarot.cups06.money.reversed.en", "tarot.cups06.money.upright.en", "tarot.cups07.money.upright.en", "tarot.cups09.family.reversed.en",
  "tarot.cups09.money.upright.en", "tarot.cups10.money.upright.en", "tarot.cups11.overview.reversed.en", "tarot.cups12.family.reversed.en",
  "tarot.cups13.money.reversed.en", "tarot.cups14.money.reversed.en", "tarot.cups14.money.upright.en", "tarot.m01.money.reversed.en",
  "tarot.m01.money.upright.en", "tarot.m03.money.reversed.en", "tarot.m03.money.upright.en", "tarot.m05.money.upright.en",
  "tarot.m08.family.upright.en", "tarot.m08.money.upright.en", "tarot.m10.money.upright.en", "tarot.m12.money.reversed.en",
  "tarot.m14.money.upright.en", "tarot.m15.money.reversed.en", "tarot.m15.money.upright.en", "tarot.m17.money.reversed.en",
  "tarot.m17.money.upright.en", "tarot.m18.money.reversed.en", "tarot.m19.money.reversed.en", "tarot.m19.money.upright.en",
  "tarot.m20.money.reversed.en", "tarot.m21.money.reversed.en", "tarot.m21.money.upright.en", "tarot.pentacles01.money.reversed.en",
  "tarot.pentacles04.money.reversed.en", "tarot.pentacles04.money.upright.en", "tarot.pentacles04.overview.upright.en",
  "tarot.pentacles07.money.upright.en", "tarot.pentacles08.love.reversed.en", "tarot.pentacles08.money.upright.en",
  "tarot.pentacles09.money.reversed.en", "tarot.pentacles09.money.upright.en", "tarot.pentacles10.money.upright.en",
  "tarot.pentacles11.money.reversed.en", "tarot.pentacles11.money.upright.en", "tarot.pentacles12.money.reversed.en",
  "tarot.pentacles12.money.upright.en", "tarot.swords04.money.reversed.en", "tarot.swords06.money.reversed.en", "tarot.swords07.money.reversed.en",
  "tarot.swords07.money.upright.en", "tarot.swords08.money.reversed.en", "tarot.swords10.money.reversed.en", "tarot.swords10.money.upright.en",
  "tarot.swords14.money.upright.en", "tarot.wands02.money.reversed.en", "tarot.wands03.money.upright.en", "tarot.wands04.money.upright.en",
  "tarot.wands06.money.upright.en", "tarot.wands07.money.upright.en", "tarot.wands08.money.reversed.en", "tarot.wands08.money.upright.en",
  "tarot.wands09.wellbeing.upright.en", "tarot.wands09.work.reversed.en", "tarot.wands12.money.reversed.en", "tarot.wands12.money.upright.en",
  "tarot.wands14.money.upright.en",
  // tarot/zh (70)
  "tarot.cups01.money.upright.zh", "tarot.cups03.money.upright.zh", "tarot.cups04.money.reversed.zh", "tarot.cups05.money.reversed.zh",
  "tarot.cups06.money.reversed.zh", "tarot.cups06.money.upright.zh", "tarot.cups07.money.upright.zh", "tarot.cups09.family.reversed.zh",
  "tarot.cups09.money.upright.zh", "tarot.cups10.money.upright.zh", "tarot.cups11.overview.reversed.zh", "tarot.cups12.family.reversed.zh",
  "tarot.cups13.money.reversed.zh", "tarot.cups14.money.reversed.zh", "tarot.cups14.money.upright.zh", "tarot.m01.money.reversed.zh",
  "tarot.m01.money.upright.zh", "tarot.m03.money.reversed.zh", "tarot.m03.money.upright.zh", "tarot.m05.money.upright.zh",
  "tarot.m08.family.upright.zh", "tarot.m08.money.upright.zh", "tarot.m10.money.upright.zh", "tarot.m12.money.reversed.zh",
  "tarot.m14.money.upright.zh", "tarot.m15.money.reversed.zh", "tarot.m15.money.upright.zh", "tarot.m17.money.reversed.zh",
  "tarot.m17.money.upright.zh", "tarot.m18.money.reversed.zh", "tarot.m19.money.reversed.zh", "tarot.m19.money.upright.zh",
  "tarot.m20.money.reversed.zh", "tarot.m21.money.reversed.zh", "tarot.m21.money.upright.zh", "tarot.pentacles01.money.reversed.zh",
  "tarot.pentacles04.money.reversed.zh", "tarot.pentacles04.money.upright.zh", "tarot.pentacles04.overview.upright.zh",
  "tarot.pentacles06.money.reversed.zh", "tarot.pentacles07.money.upright.zh", "tarot.pentacles08.love.reversed.zh",
  "tarot.pentacles08.money.upright.zh", "tarot.pentacles09.money.reversed.zh", "tarot.pentacles09.money.upright.zh",
  "tarot.pentacles10.money.upright.zh", "tarot.pentacles11.money.reversed.zh", "tarot.pentacles11.money.upright.zh",
  "tarot.pentacles12.money.reversed.zh", "tarot.pentacles12.money.upright.zh", "tarot.swords04.money.reversed.zh", "tarot.swords06.money.reversed.zh",
  "tarot.swords07.money.reversed.zh", "tarot.swords07.money.upright.zh", "tarot.swords08.money.reversed.zh", "tarot.swords10.money.reversed.zh",
  "tarot.swords10.money.upright.zh", "tarot.swords14.money.upright.zh", "tarot.wands02.money.reversed.zh", "tarot.wands03.money.upright.zh",
  "tarot.wands04.money.upright.zh", "tarot.wands06.money.upright.zh", "tarot.wands07.money.upright.zh", "tarot.wands08.money.reversed.zh",
  "tarot.wands08.money.upright.zh", "tarot.wands09.wellbeing.upright.zh", "tarot.wands09.work.reversed.zh", "tarot.wands12.money.reversed.zh",
  "tarot.wands12.money.upright.zh", "tarot.wands14.money.upright.zh",
  // zodiac/en (33)
  "zodiac.animal.0.family.na.en", "zodiac.animal.0.love.na.en", "zodiac.animal.0.money.na.en", "zodiac.animal.0.overview.na.en",
  "zodiac.animal.0.work.na.en", "zodiac.animal.1.family.na.en", "zodiac.animal.1.love.na.en", "zodiac.animal.1.money.na.en",
  "zodiac.animal.1.overview.na.en", "zodiac.animal.1.study.na.en", "zodiac.animal.1.wellbeing.na.en", "zodiac.animal.1.work.na.en",
  "zodiac.animal.10.money.na.en", "zodiac.animal.11.money.na.en", "zodiac.animal.11.overview.na.en", "zodiac.animal.2.money.na.en",
  "zodiac.animal.3.money.na.en", "zodiac.animal.4.money.na.en", "zodiac.animal.5.money.na.en", "zodiac.animal.6.family.na.en",
  "zodiac.animal.6.love.na.en", "zodiac.animal.6.overview.na.en", "zodiac.animal.6.study.na.en", "zodiac.animal.6.work.na.en",
  "zodiac.animal.7.family.na.en", "zodiac.animal.7.love.na.en", "zodiac.animal.7.money.na.en", "zodiac.animal.7.overview.na.en",
  "zodiac.animal.7.study.na.en", "zodiac.animal.7.wellbeing.na.en", "zodiac.animal.7.work.na.en", "zodiac.animal.8.money.na.en",
  "zodiac.animal.9.money.na.en",
  // zodiac/zh (34)
  "zodiac.animal.0.family.na.zh", "zodiac.animal.0.love.na.zh", "zodiac.animal.0.money.na.zh", "zodiac.animal.0.overview.na.zh",
  "zodiac.animal.0.work.na.zh", "zodiac.animal.1.family.na.zh", "zodiac.animal.1.love.na.zh", "zodiac.animal.1.money.na.zh",
  "zodiac.animal.1.overview.na.zh", "zodiac.animal.1.study.na.zh", "zodiac.animal.1.wellbeing.na.zh", "zodiac.animal.1.work.na.zh",
  "zodiac.animal.10.money.na.zh", "zodiac.animal.11.money.na.zh", "zodiac.animal.11.overview.na.zh", "zodiac.animal.2.money.na.zh",
  "zodiac.animal.3.money.na.zh", "zodiac.animal.4.money.na.zh", "zodiac.animal.5.money.na.zh", "zodiac.animal.6.family.na.zh",
  "zodiac.animal.6.love.na.zh", "zodiac.animal.6.money.na.zh", "zodiac.animal.6.overview.na.zh", "zodiac.animal.6.study.na.zh",
  "zodiac.animal.6.work.na.zh", "zodiac.animal.7.family.na.zh", "zodiac.animal.7.love.na.zh", "zodiac.animal.7.money.na.zh",
  "zodiac.animal.7.overview.na.zh", "zodiac.animal.7.study.na.zh", "zodiac.animal.7.wellbeing.na.zh", "zodiac.animal.7.work.na.zh",
  "zodiac.animal.8.money.na.zh", "zodiac.animal.9.money.na.zh",
];
const full = id => { const [r, k] = BY[id]; return { ...k, ...r }; };
const TEXT = r => [r.why, ...r.deep_points, r.time_hint, ...r.actions, ...r.question_hooks];
const CASHFLOW = new RegExp(["โอน", "กันเงิน", "กันงบ", "กันค่า", "วงเงิน", "จัดสรร", "ตัดรายจ่าย", "ตัดงบ", "ลดรายจ่าย", "ตั้งงบ", "แบ่งเก็บ", "ยอดเก็บ",
  "ตั้งเพดาน", "กำหนดงบ", "แบ่งงบ", "ซองออม", "ยอดออม", "ตั้งเป้าหมายเก็บ", "ตั้งยอด", "กำหนดหมวดเงิน", "ตัดเงินอัตโนมัติ"].join("|"));
const OPEN_END = /(หาก|ถ้า|เมื่อ|ก่อน|หลัง|หรือ|และ|ที่)\s*$/;

test("A1 rows are there, every field kept, importer rules accept them, row count unchanged", async () => {
  assert.equal(new Set(REP).size, 1178);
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
  assert.equal(pin(REP.map(id => [BY[id][0]])), "7MDbhQYtsrBSlMhccIvTdV", "the delivered rows");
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
