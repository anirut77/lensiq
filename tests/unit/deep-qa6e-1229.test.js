"use strict";
// tests/unit/deep-qa6e-1229.test.js - lane Q4 third pass, batch e (owner entry 230; backlog of PARKED 235), child of integ-deep-qa5-1229 bc3b9d96.
// Locked before the data commit (~/LENSIQ-field/evals/deep-qa6e-1229/, evals-locks/deep-qa6e-1229.sha256). No row text here, only ids, rules and digests.
// Q4 Thai time_hint fragments completed, tarot (231 rows)
// The 231 rows replace the same row ids (tools/deep-import.mjs --strict --partial --replace, importer unchanged):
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
  // tarot/th (231)
  "tarot.cups01.family.upright", "tarot.cups01.love.reversed", "tarot.cups01.love.upright", "tarot.cups01.work.reversed", "tarot.cups02.family.upright",
  "tarot.cups02.love.reversed", "tarot.cups02.overview.reversed", "tarot.cups02.study.reversed", "tarot.cups03.family.reversed",
  "tarot.cups03.family.upright", "tarot.cups03.love.upright", "tarot.cups03.money.reversed", "tarot.cups03.overview.upright",
  "tarot.cups03.study.reversed", "tarot.cups03.wellbeing.upright", "tarot.cups03.work.reversed", "tarot.cups04.family.reversed",
  "tarot.cups04.work.reversed", "tarot.cups05.money.upright", "tarot.cups06.family.upright", "tarot.cups06.love.reversed", "tarot.cups06.love.upright",
  "tarot.cups06.overview.upright", "tarot.cups07.overview.reversed", "tarot.cups08.work.upright", "tarot.cups09.family.upright",
  "tarot.cups10.family.reversed", "tarot.cups10.love.reversed", "tarot.cups10.wellbeing.reversed", "tarot.cups10.work.reversed",
  "tarot.cups11.overview.upright", "tarot.cups11.wellbeing.reversed", "tarot.cups12.overview.upright", "tarot.cups12.work.reversed",
  "tarot.cups13.family.reversed", "tarot.cups13.love.reversed", "tarot.cups13.work.reversed", "tarot.cups14.love.reversed",
  "tarot.cups14.wellbeing.reversed", "tarot.cups14.work.reversed", "tarot.cups14.work.upright", "tarot.m00.love.reversed", "tarot.m00.love.upright",
  "tarot.m01.family.reversed", "tarot.m01.love.upright", "tarot.m02.family.reversed", "tarot.m02.love.upright", "tarot.m02.overview.reversed",
  "tarot.m02.overview.upright", "tarot.m02.wellbeing.reversed", "tarot.m02.work.reversed", "tarot.m04.family.reversed", "tarot.m04.love.reversed",
  "tarot.m04.study.reversed", "tarot.m04.wellbeing.reversed", "tarot.m04.work.reversed", "tarot.m06.family.reversed", "tarot.m06.overview.reversed",
  "tarot.m06.work.reversed", "tarot.m07.family.reversed", "tarot.m07.study.reversed", "tarot.m07.study.upright", "tarot.m07.work.reversed",
  "tarot.m08.family.reversed", "tarot.m08.overview.reversed", "tarot.m08.wellbeing.reversed", "tarot.m08.work.reversed", "tarot.m08.work.upright",
  "tarot.m09.study.reversed", "tarot.m09.work.reversed", "tarot.m10.family.reversed", "tarot.m10.love.upright", "tarot.m10.overview.reversed",
  "tarot.m10.study.reversed", "tarot.m10.study.upright", "tarot.m10.wellbeing.upright", "tarot.m10.work.reversed", "tarot.m10.work.upright",
  "tarot.m11.family.reversed", "tarot.m11.overview.reversed", "tarot.m11.study.reversed", "tarot.m11.work.reversed", "tarot.m12.love.upright",
  "tarot.m12.wellbeing.upright", "tarot.m13.family.upright", "tarot.m13.love.reversed", "tarot.m14.family.reversed", "tarot.m14.love.reversed",
  "tarot.m14.overview.reversed", "tarot.m14.study.reversed", "tarot.m14.wellbeing.reversed", "tarot.m15.family.reversed", "tarot.m15.love.reversed",
  "tarot.m15.love.upright", "tarot.m15.overview.upright", "tarot.m15.wellbeing.reversed", "tarot.m15.work.upright", "tarot.m16.money.reversed",
  "tarot.m18.family.upright", "tarot.m18.love.upright", "tarot.m19.overview.reversed", "tarot.m19.study.reversed", "tarot.m19.wellbeing.reversed",
  "tarot.m21.love.upright", "tarot.m21.overview.upright", "tarot.m21.study.reversed", "tarot.m21.study.upright", "tarot.m21.wellbeing.upright",
  "tarot.m21.work.reversed", "tarot.pentacles01.study.reversed", "tarot.pentacles02.work.upright", "tarot.pentacles03.love.reversed",
  "tarot.pentacles03.study.reversed", "tarot.pentacles03.wellbeing.reversed", "tarot.pentacles04.family.reversed",
  "tarot.pentacles04.wellbeing.upright", "tarot.pentacles05.love.upright", "tarot.pentacles07.work.upright", "tarot.pentacles08.family.reversed",
  "tarot.pentacles08.family.upright", "tarot.pentacles08.overview.reversed", "tarot.pentacles08.study.reversed", "tarot.pentacles08.work.upright",
  "tarot.pentacles09.overview.upright", "tarot.pentacles09.study.upright", "tarot.pentacles09.work.reversed", "tarot.pentacles10.overview.reversed",
  "tarot.pentacles10.work.reversed", "tarot.pentacles12.wellbeing.reversed", "tarot.pentacles13.family.reversed", "tarot.pentacles13.love.upright",
  "tarot.pentacles13.overview.upright", "tarot.pentacles13.study.reversed", "tarot.pentacles13.wellbeing.reversed", "tarot.pentacles14.love.reversed",
  "tarot.pentacles14.money.reversed", "tarot.pentacles14.overview.reversed", "tarot.pentacles14.study.reversed", "tarot.swords01.family.reversed",
  "tarot.swords01.family.upright", "tarot.swords01.overview.upright", "tarot.swords01.study.reversed", "tarot.swords01.work.reversed",
  "tarot.swords02.love.upright", "tarot.swords02.money.reversed", "tarot.swords02.money.upright", "tarot.swords02.overview.reversed",
  "tarot.swords02.work.upright", "tarot.swords03.love.upright", "tarot.swords04.overview.upright", "tarot.swords06.family.reversed",
  "tarot.swords06.money.upright", "tarot.swords07.family.reversed", "tarot.swords07.love.reversed", "tarot.swords07.work.upright",
  "tarot.swords08.study.reversed", "tarot.swords09.work.reversed", "tarot.swords10.overview.upright", "tarot.swords10.work.upright",
  "tarot.swords11.family.reversed", "tarot.swords11.love.reversed", "tarot.swords11.overview.reversed", "tarot.swords11.study.reversed",
  "tarot.swords11.wellbeing.reversed", "tarot.swords11.wellbeing.upright", "tarot.swords11.work.reversed", "tarot.swords11.work.upright",
  "tarot.swords12.family.upright", "tarot.swords12.work.reversed", "tarot.swords12.work.upright", "tarot.swords13.love.reversed",
  "tarot.swords13.work.reversed", "tarot.swords14.family.reversed", "tarot.swords14.love.upright", "tarot.swords14.work.reversed",
  "tarot.swords14.work.upright", "tarot.wands02.family.upright", "tarot.wands02.overview.reversed", "tarot.wands02.study.reversed",
  "tarot.wands02.wellbeing.reversed", "tarot.wands02.work.reversed", "tarot.wands03.family.reversed", "tarot.wands03.money.reversed",
  "tarot.wands03.wellbeing.upright", "tarot.wands03.work.reversed", "tarot.wands04.family.reversed", "tarot.wands04.family.upright",
  "tarot.wands04.love.reversed", "tarot.wands04.love.upright", "tarot.wands04.money.reversed", "tarot.wands04.overview.reversed",
  "tarot.wands04.overview.upright", "tarot.wands04.study.upright", "tarot.wands04.wellbeing.reversed", "tarot.wands04.work.upright",
  "tarot.wands05.wellbeing.reversed", "tarot.wands06.love.upright", "tarot.wands06.money.reversed", "tarot.wands06.overview.upright",
  "tarot.wands06.work.upright", "tarot.wands07.love.reversed", "tarot.wands07.wellbeing.reversed", "tarot.wands07.work.reversed",
  "tarot.wands08.family.reversed", "tarot.wands08.love.reversed", "tarot.wands08.love.upright", "tarot.wands08.overview.upright",
  "tarot.wands08.wellbeing.reversed", "tarot.wands08.wellbeing.upright", "tarot.wands08.work.upright", "tarot.wands09.love.reversed",
  "tarot.wands10.family.reversed", "tarot.wands10.love.upright", "tarot.wands10.overview.reversed", "tarot.wands10.overview.upright",
  "tarot.wands10.wellbeing.upright", "tarot.wands10.work.upright", "tarot.wands12.family.reversed", "tarot.wands12.love.reversed",
  "tarot.wands12.overview.reversed", "tarot.wands12.wellbeing.reversed", "tarot.wands13.family.reversed", "tarot.wands13.love.upright",
  "tarot.wands13.overview.reversed", "tarot.wands13.study.reversed", "tarot.wands13.work.reversed", "tarot.wands14.family.reversed",
  "tarot.wands14.money.reversed", "tarot.wands14.overview.upright", "tarot.wands14.study.reversed", "tarot.wands14.wellbeing.reversed",
];
const full = id => { const [r, k] = BY[id]; return { ...k, ...r }; };
const TEXT = r => [r.why, ...r.deep_points, r.time_hint, ...r.actions, ...r.question_hooks];
const CASHFLOW = new RegExp(["โอน", "กันเงิน", "กันงบ", "กันค่า", "วงเงิน", "จัดสรร", "ตัดรายจ่าย", "ตัดงบ", "ลดรายจ่าย", "ตั้งงบ", "แบ่งเก็บ", "ยอดเก็บ",
  "ตั้งเพดาน", "กำหนดงบ", "แบ่งงบ", "ซองออม", "ยอดออม", "ตั้งเป้าหมายเก็บ", "ตั้งยอด", "กำหนดหมวดเงิน", "ตัดเงินอัตโนมัติ"].join("|"));
const OPEN_END = /(หาก|ถ้า|เมื่อ|ก่อน|หลัง|หรือ|และ|ที่)\s*$/;

test("A1 rows are there, every field kept, importer rules accept them, row count unchanged", async () => {
  assert.equal(new Set(REP).size, 231);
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
  assert.equal(pin(REP.map(id => [BY[id][0]])), "ODCdtFb_ULLfcHGp3N0Xdl", "the delivered rows");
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
