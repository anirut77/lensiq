"use strict";
// tests/unit/deep-qa1-1228.test.js - lane Q1 (Codex deep Thai quality audit qa/deep-th-quality-audit.md, owner entry 228 Q1), on main 13ea5715.
// Locked before the data commit (~/LENSIQ-field/evals/deep-qa1-1228/, evals-locks/deep-qa1-1228.sha256). No row text here, only digests.
// The 222 rows of ~/Desktop/LENSIQ-review/deep-qa1-1228/ replace the same row ids (tools/deep-import.mjs --strict --replace,
// importer unchanged): the audit's first 20 (20 of them), every birthday TH time_hint (56) and every face TH time_hint that was a bare
// "1-3 months" range (155; the two sets overlap the first 20 where the audit names a face or birthday row).
//   A1 row ids present (20 top rows, 56 birthday, 155 face), every required field kept, status draft, rows 18964
//   A2 banned wording absent in the rewritten rows (misleading modifier, fortune absolutes, cash-flow instructions)
//   A3 time_hint templates vary: birthday and face each lose the bare-range and "suitable for" frames, every rewritten hint is
//      distinct, no opener carries more than 15 percent of a set; no th time_hint left unfinished (conditional with no main clause)
//   A4 the first 20: exact delivered text (digest) and the audit's per-rank facts
//   A5 every other row byte-identical to main (digest); replaced rows pinned; manifest / index follow the files; deep/ under the cap
// RE-LOCK relock11 (2026-12-31, lane A integ-train-deep-1231, owner order Tum 31 Dec, PARKED 235; ~/LENSIQ-field/evals/deep-qa1-1228/relock11/):
//   value only: the pinned deep digests / byte totals follow the 168 rows of deep-qa3-1229 (cumulative re-pin patch NEEDS-REPIN-deep-qa3-1229).
//   Exact values stay exact values; no assertion removed, skipped or loosened; no row text.
// RE-LOCK relock12 (2026-12-31, lane A integ-train-deep-b1-1231, owner order Tum 31 Dec; ~/LENSIQ-field/evals/deep-qa1-1228/relock12/):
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
const ROWS = []; // [row as stored, its keys]
for (const [system, L] of Object.entries(INDEX.files)) for (const [lang, A] of Object.entries(L)) for (const [area, f] of Object.entries(A)) {
  for (const [id, o] of Object.entries(json(f.replace(/\?.*$/, "")).items)) for (const [ori, r] of Object.entries(o)) {
    ROWS.push([r, { system, item_id: id, area, orientation: ori, lang }]);
  }
}
const TH = ROWS.filter(([, k]) => k.lang === "th");
const BY = Object.fromEntries(TH.map(([r]) => [r.row_id, r]));
const pin = rows => short(rows.map(([r]) => r.row_id + "\0" + JSON.stringify(r)).sort().join("\n"));
const TEXT = r => [r.why, ...r.deep_points, r.time_hint, ...r.actions, ...r.question_hooks];
const AREAS = ["overview", "love", "work", "money", "wellbeing", "family", "study"];
const TOP = { // rank order: row_id: digest of the text fields of the delivered row
  "face.nose.compact.money.na": "OQKuqQO7fGGgMCZwqj1ECE",
  "bazi.dm.8.money.na": "zbC68JFM-2xLXR81rFfLKg",
  "lek7.l7.1.caution.money.na": "6NWBtCSULk7PA9stNJfzyh",
  "luckycolor.montri.family.na": "3o4z8xT9ikFKqKc521FBxD",
  "palm.fate.fromWrist.money.na": "mWuoxqye4aVOE8EHDBk3dV",
  "face.palace.jie.high.wellbeing.na": "d1xH2OpFf048k3YZkqHe46",
  "fengshui.room.bed.SE.s8.money.na": "NyRRyFCF4kvmFkyhHoCQWG",
  "bazi.dm.5.money.na": "zhwRrO5oo-vDn_qLwzEzR4",
  "bazi.dm.6.money.na": "SsuQWwDiKrxDmt3RhiLBad",
  "face.mouth.square.overview.na": "-VEkSsW0CUIsY_8EWNbYO6",
  "birthday.thai.day.3.overview.na": "vLfQoRNFV-R-d-60Ha2yEJ",
  "birthday.thai.day.3.money.na": "m0-lm6YLBz2hkRJkT_72cx",
  "palm.heart.breaks.wellbeing.na": "cIBRrGtbvngfDLBnCMdCMZ",
  "zodiac.animal.11.overview.na": "61Ue7I8NoulH6yQ9OGScNK",
  "palm.heart.curved.love.na": "AwIGSrb8tile6034fF-k-X",
  "palm.fingerdom.balanced.work.na": "rMXyvwkoajKAeXp_ynFKEi",
  "face.eye.note.wide.study.na": "2z8a1uGvgH526Fzn2_73ij",
  "face.mouth.note.level.work.na": "19E1IS2jzeE8ekD6tnHdSY",
  "face.mouth.full.love.na": "LXhfW5TSUg2X_xkpf3mBU3",
  "birthday.thai.day.4.overview.na": "9wuWrgoKf7C2sEqMiBxixB",
};
const BIRTHDAY = [];
for (let d = 0; d < 8; d++) for (const a of AREAS) BIRTHDAY.push("birthday.thai.day." + d + "." + a + ".na");
const FACE = [ // face.<id>.na rows whose time_hint was a bare one-to-three-month range, plus the two face rows with an unfinished condition
  "age.31.love", "age.31.overview", "age.31.work", "age.35.love", "age.35.overview", "age.35.work", "age.41.overview", "age.41.work", "age.44.money",
  "age.44.overview", "age.44.work", "age.48.overview", "age.48.work", "brow.gentle.family", "brow.gentle.love", "brow.gentle.overview",
  "brow.gentle.work", "brow.long.family", "brow.long.love", "brow.long.overview", "brow.long.work", "brow.note.high.family", "brow.note.high.love",
  "brow.note.high.overview", "brow.note.low.money", "brow.note.low.overview", "brow.note.low.work", "brow.straight.family", "brow.straight.work",
  "brow.sword.family", "brow.sword.love", "brow.sword.overview", "brow.sword.work", "brow.willow.family", "brow.willow.love", "brow.willow.overview",
  "brow.willow.work", "chin.balanced.love", "chin.balanced.overview", "chin.balanced.work", "eye.balanced.love", "eye.balanced.overview",
  "eye.balanced.work", "eye.deer.love", "eye.deer.work", "eye.note.close.overview", "eye.note.close.wellbeing", "eye.note.close.work",
  "eye.note.wide.overview", "eye.note.wide.study", "eye.note.wide.work", "eye.soft.love", "eye.soft.work", "eye.tiger.love", "eye.tiger.overview",
  "eye.tiger.work", "mountain.level.high.family", "mountain.level.high.overview", "mountain.level.high.work", "mountain.level.low.love",
  "mountain.level.low.overview", "mountain.level.low.work", "mountain.level.mid.overview", "mountain.level.mid.work", "mouth.balanced.love",
  "mouth.balanced.overview", "mouth.balanced.work", "mouth.cherry.love", "mouth.cherry.overview", "mouth.cherry.study", "mouth.full.family",
  "mouth.full.love", "mouth.full.overview", "mouth.lip.lowerFull.love", "mouth.lip.lowerFull.overview", "mouth.lip.upperFull.family",
  "mouth.lip.upperFull.love", "mouth.lip.upperFull.overview", "mouth.moon.love", "mouth.moon.overview", "mouth.moon.work", "mouth.note.level.love",
  "mouth.note.level.overview", "mouth.note.level.wellbeing", "mouth.note.level.work", "mouth.note.up.love", "mouth.note.up.overview",
  "mouth.small.love", "mouth.small.overview", "mouth.small.work", "mouth.square.love", "mouth.square.overview", "mouth.square.work",
  "mouth.wide.love", "mouth.wide.overview", "mouth.wide.work", "nose.balanced.money", "nose.balanced.overview", "nose.balanced.work",
  "nose.compact.money", "nose.compact.overview", "nose.compact.work", "nose.gall.money", "nose.gall.overview", "nose.gall.work", "nose.lion.money",
  "nose.lion.overview", "nose.lion.work", "nose.refined.money", "nose.refined.overview", "nose.refined.work", "nose.tube.overview", "nose.tube.work",
  "palace.fuqi.high.family", "palace.fuqi.high.love", "palace.fuqi.high.overview", "palace.fuqi.low.family", "palace.fuqi.low.love",
  "palace.fuqi.low.overview", "palace.fuqi.mid.family", "palace.fuqi.mid.love", "palace.fuqi.mid.overview", "palace.jie.high.overview",
  "palace.jie.high.wellbeing", "palace.jie.high.work", "palace.ming.high.love", "palace.ming.high.overview", "palace.ming.high.work",
  "palace.tianzhai.high.money", "palace.tianzhai.low.money", "palace.xiongdi.high.family", "palace.xiongdi.high.overview",
  "palace.xiongdi.high.work", "palace.xiongdi.low.family", "palace.xiongdi.low.overview", "palace.xiongdi.low.work", "palace.xiongdi.mid.family",
  "palace.xiongdi.mid.overview", "palace.xiongdi.mid.work", "palace.zinv.high.family", "palace.zinv.high.love", "palace.zinv.high.overview",
  "palace.zinv.low.family", "palace.zinv.low.overview", "palace.zinv.mid.family", "palace.zinv.mid.love", "palace.zinv.mid.overview",
  "philtrum.short.overview", "philtrum.short.wellbeing", "philtrum.short.work", "river.level.high.love", "river.level.high.overview",
  "river.level.high.work", "river.level.mid.money", "river.level.mid.overview",
].map(s => "face." + s + ".na");
const REP = [...new Set([...Object.keys(TOP), ...BIRTHDAY, ...FACE])];
const REPROWS = REP.map(id => BY[id]);
const BANNED = /แน่นอน|รับรองผล|รับรองว่า|การันตี|ชัวร์|ต้องรวย|รวยแน่|เครือข่ายของจมูก|จัดนิสัยพัก|ใบเดิม|ความสม่ำเสมออยู่ได้/;
const CASHFLOW = /โอน|กันเงิน|กันงบ|กันค่า|วงเงิน|จัดสรร|ตัดรายจ่าย|ตัดงบ|ลดรายจ่าย|ตั้งงบ|แบ่งเก็บ|ยอดเก็บ/;
const BARE = /^(ภายใน|ใน|ในช่วง|ช่วง|ตลอด)?\s*(1\s*[-–]\s*[23]|หนึ่งถึงสาม|สองถึงสาม)\s*เดือน(นี้|ข้างหน้า)?$/;

test("A1 the rewritten rows are all there with every required field, status draft, row counts unchanged", () => {
  assert.equal(REP.length, 222); assert.equal(Object.keys(TOP).length, 20); assert.equal(BIRTHDAY.length, 64 - 8); // days 0-7 x 7 areas
  assert.equal(FACE.length, 155);
  for (const id of REP) assert.ok(BY[id], "missing " + id);
  for (const r of REPROWS) {
    assert.equal(r.status, "draft", r.row_id); assert.match(r.item_th, /[\u0E00-\u0E7F]/, r.row_id);
    assert.equal(typeof r.why, "string"); assert.ok(r.deep_points.length >= 4 && r.deep_points.length <= 5, r.row_id);
    assert.equal(typeof r.time_hint, "string"); assert.ok(r.actions.length >= 2 && r.actions.length <= 3, r.row_id);
    assert.equal(r.question_hooks.length, 2, r.row_id);
    for (const t of TEXT(r)) assert.ok(t.trim() === t && t.length > 0, r.row_id);
  }
  assert.equal(ROWS.length, 18964); assert.equal(MAN.totals.rows, 18964); assert.equal(TH.length, 6330);
});

test("A2 no banned wording and no cash-flow instruction in the rewritten rows", () => {
  for (const r of REPROWS) {
    for (const t of TEXT(r)) assert.doesNotMatch(t, BANNED, r.row_id);
    assert.doesNotMatch(r.time_hint, CASHFLOW, r.row_id + " time_hint");
  }
  for (const id of Object.keys(TOP)) { // the first 20 carry no cash-flow instruction in an action
    for (const t of BY[id].actions) assert.doesNotMatch(t, CASHFLOW, id);
  }
  assert.doesNotMatch(BY["bazi.dm.8.money.na"].deep_points[2], /กันส่วนเก็บ/);
  for (const d of [2, 3, 4]) for (const t of BY["birthday.thai.day." + d + ".money.na"].actions) assert.doesNotMatch(t, CASHFLOW, "birthday money " + d);
  for (const t of BY["face.mouth.square.overview.na"].actions) assert.doesNotMatch(t, /งบ/, "face.mouth.square actions");
});

test("A3 time_hint templates vary per item, none is a bare range or a 'suitable for' frame, none is unfinished", () => {
  const sets = { birthday: BIRTHDAY, face: FACE };
  for (const [name, ids] of Object.entries(sets)) {
    const hints = ids.map(id => BY[id].time_hint);
    assert.equal(new Set(hints).size, ids.length, name + " every hint distinct");
    for (const h of hints) {
      assert.doesNotMatch(h, BARE, name + ": " + h);
      assert.doesNotMatch(h, /เหมาะกับการ/, name + " frame 1");
      assert.doesNotMatch(h, /หรือเมื่อ|หรือก่อน/, name + " frame 3");
      assert.ok(h.length >= 40 && h.length <= 120, name + " length " + h.length);
      assert.match(h, /ลอง|ดูว่า|ตรวจ|ทบทวน/, name + " carries something to do or watch: " + h);
      assert.doesNotMatch(h, /(หาก|ถ้า|เมื่อ|ก่อน|หลัง|ตอนที่|ช่วงที่|หรือ|และ|ที่)\s*$/, name + " ends open: " + h);
    }
    const open = {}; for (const h of hints) { const k = [...h].slice(0, 12).join(""); open[k] = (open[k] || 0) + 1; }
    assert.ok(Math.max(...Object.values(open)) <= Math.ceil(ids.length * 0.15), name + " opener share " + JSON.stringify(open));
    assert.ok(Object.keys(open).length >= (name === "birthday" ? 24 : 50), name + " distinct openers " + Object.keys(open).length);
  }
  const bd = BIRTHDAY.map(id => BY[id].time_hint); // birthday: the day's own items differ (7 areas x 8 days, no two alike)
  for (let d = 0; d < 8; d++) assert.equal(new Set(AREAS.map(a => BY["birthday.thai.day." + d + "." + a + ".na"].time_hint)).size, 7);
  assert.equal(new Set(bd).size, 56);
  for (const r of REPROWS) { // a conditional opener in a rewritten hint is followed by its main clause
    const m = /^(หาก|ถ้า)\S*\s+\S{3,}/.exec(r.time_hint) || /(หาก|ถ้า)\S*\s+(ลอง|ดู|ตรวจ|เทียบ)/.exec(r.time_hint);
    if (/(หาก|ถ้า)/.test(r.time_hint)) assert.ok(m, "unfinished conditional " + r.row_id);
    assert.doesNotMatch(r.time_hint.trim(), /(หาก|ถ้า)\S*$/, "ends at a conditional " + r.row_id);
  }
  const lc = BY["luckycolor.montri.family.na"].time_hint; assert.doesNotMatch(lc, /หาก/); assert.match(lc, /ลองดู/);
});

test("A4 the first 20 rows: exact delivered text and the audit's facts", () => {
  for (const [id, d] of Object.entries(TOP)) assert.equal(short(JSON.stringify(TEXT(BY[id]))), d, id);
  assert.doesNotMatch(BY["face.nose.compact.money.na"].why, /เครือข่ายของจมูก/);
  assert.doesNotMatch(BY["face.palace.jie.high.wellbeing.na"].why, /จัดนิสัยพัก/);
  assert.doesNotMatch(BY["fengshui.room.bed.SE.s8.money.na"].actions[0], /ใบเดิม/);
  assert.doesNotMatch(BY["palm.fate.fromWrist.money.na"].deep_points[4], /ความสม่ำเสมออยู่ได้/);
  assert.doesNotMatch(BY["bazi.dm.8.money.na"].actions[1], /โอน/);
  assert.doesNotMatch(BY["bazi.dm.5.money.na"].actions[0], /ไม่ต้องอธิบายกับใคร/);
  assert.doesNotMatch(BY["bazi.dm.6.money.na"].actions[0], /เพียงหนึ่งรายการต่อเดือน/);
  assert.equal(BY["face.mouth.square.overview.na"].actions[0].split("ก่อน").length - 1, 1);
  for (const id of ["birthday.thai.day.3.overview.na", "birthday.thai.day.3.money.na"]) {
    const r = BY[id]; assert.ok(r.time_hint !== r.deep_points[r.deep_points.length - 1].slice(0, r.time_hint.length));
    assert.match(r.time_hint, /ลอง/); assert.ok(r.time_hint.length > 40);
  }
  assert.match(BY["face.eye.note.wide.study.na"].time_hint, /สอบ|ส่งงาน/);
  assert.match(BY["face.mouth.note.level.work.na"].time_hint, /ข้อตกลง/);
  assert.match(BY["palm.fingerdom.balanced.work.na"].time_hint, /ส่งมอบ|ตัดสินใจของทีม/);
  assert.match(BY["palm.heart.curved.love.na"].time_hint, /ตอบช้า|เงียบ/);
});

test("A5 every other row byte-identical to main; replaced rows pinned; manifest / index follow the files; deep/ under the 36 MiB cap", () => {
  const rep = new Set(REP);
  const OTHER = ROWS.filter(([r, k]) => !(k.lang === "th" && rep.has(r.row_id)));
  assert.equal(OTHER.length, 18742);
  assert.equal(pin(OTHER), "0AhJ00LuXqY8lCsEDtVoZw", "the other 18742 rows as on main 13ea5715");
  assert.equal(pin(REPROWS.map(r => [r])), "wU77Yp4fq7NPq5G1h7vPLT", "the 222 delivered rows");
  assert.equal(MAN.import.rejected.length, 26); assert.equal(MAN.import.missing.length, 125);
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
