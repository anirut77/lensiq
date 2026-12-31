"use strict";
// tests/unit/polish-s66b-1224.test.js — S66 polish (PARKED-FOR-OWNER 177, no owner decision needed): two feng shui content nits.
//   EN rule: a room for receiving guests is called the living / reception room, not "guest room" (s00 rec.door.S overview, point 2);
//   ZH rule: belongings are 财物, not 钱财 (s00 room.bath.C.s7 money, why). Written and locked (evals-locks/polish-s66b-1224.sha256)
//   BEFORE the data edit, with the relocks of the seven deep tests whose feng shui digests follow it. No row text in this file.
//   P1 no EN feng shui row says "guest room"; no ZH feng shui row says 钱财; the two edited rows still hold every field
//   P2 only those two files changed: the other 19 feng shui files byte-identical to main 39b6854c; the two new files pinned
//   P3 manifest / index follow the two files (bytes, sha256, ?v = sha256[0..12]); deep/ total grows by at most 16 bytes
// RE-LOCK relock1 (2026-12-24, slot fix10 deep-fix10-1225, branch integ-deep-fix10-1225 on main 2e6cd963, owner entry 212;
//   ~/LENSIQ-field/evals/polish-s66b-1224/relock1/):
//   P3 the base total + 194244 bytes (the 149 new fix10 rows, no feng shui row); the 16-byte window and every feng shui pin unchanged.
//   Nothing loosened.
// RE-LOCK relock2 (2026-12-26, lane C deep-bazi-th-1226, branch integ-deep-bazi-th-1226 on main 13ada87e, owner inbox 216;
//   ~/LENSIQ-field/evals/polish-s66b-1224/relock2/):
//   P3 the base total + 333032 bytes (the 154 Thai BaZi rows, no feng shui row); the 16-byte window and every feng shui pin unchanged. Nothing loosened.
// RE-LOCK relock4 (2026-12-26, lane K deep-bazi-enzh-1226, owner inbox 218; ~/LENSIQ-field/evals/polish-s66b-1224/relock4/):
//   the pinned counts, row totals, byte totals, digests and system / language lists follow the import of the 308 English + Chinese BaZi rows (154 EN +
//   154 ZH, system bazi; rows 18656 -> 18964, rows bytes 32669791 -> 33014344, deep/ files 33137689 bytes under the 36 MiB cap); every row of main byte-identical;
//   the importer is unchanged (sha bd217845). Exact values stay exact values; no regex, cap or rule changed; nothing loosened.
//   P3 the base total gains the 344553 bytes of the 308 bazi EN / ZH rows (no feng shui row); the 16-byte window and every feng shui pin unchanged. The change itself is
//   locked in tests/unit/deep-bazi-enzh-1226.test.js. No row text.
// RE-LOCK relock5 (2026-12-27, lane S deep-bazi-enzh-fix1-1227; ~/LENSIQ-field/evals/polish-s66b-1224/relock5/):
//   MAIN_TOTAL follows the zh bytes 162513 -> 162510 (rows bytes 33014344 -> 33014341) of the 12 owner-QA'd BaZi rows.
//   Exact values stay exact values; the importer is unchanged; every other row of deep/ byte-identical; nothing loosened. The change itself is locked
//   in tests/unit/deep-bazi-enzh-fix1-1227.test.js. No row text.
// RE-LOCK relock16 (2026-12-31, lane A integ-train-deep-1231, owner order Tum 31 Dec, PARKED 235; ~/LENSIQ-field/evals/polish-s66b-1224/relock16/):
//   value only: the pinned deep digests / byte totals follow the 168 rows of deep-qa3-1229 (cumulative re-pin patch NEEDS-REPIN-deep-qa3-1229).
//   Exact values stay exact values; no assertion removed, skipped or loosened; no row text.
// RE-LOCK relock18 (2026-12-31, lane D integ-train-deep2-1231, owner order Tum 31 Dec, PARKED 248; ~/LENSIQ-field/evals/polish-s66b-1224/relock18/):
//   value only: MAIN_TOTAL 33069589 -> 33079958 (real deep/ rows bytes of deep-qa1 + deep-qa3); the 16-byte window and the 36 MiB cap are unchanged.
// RE-LOCK relock20 (2026-12-31, lane D integ-train-deep2-b1-1231, owner order Tum 31 Dec, PARKED 248; ~/LENSIQ-field/evals/polish-s66b-1224/relock20/):
//   value only: the pinned deep digests / byte totals follow the 10 PASS Thai rows of deep-jan/batch1; MAIN_TOTAL 33079958 -> 33077409 (real deep/ rows bytes).
//   Exact values stay exact values; the 16-byte window, 36 MiB cap and every assertion text unchanged; nothing loosened; no row text.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const ROOT = path.join(__dirname, "..", "..");
const DEEP = path.join(ROOT, "deep");
const AREAS = ["overview", "love", "work", "money", "wellbeing", "family", "study"];
const rel = (l, a) => "fengshui/" + l + "/" + a + ".json";
const buf = p => fs.readFileSync(path.join(DEEP, p));
const sha = p => crypto.createHash("sha256").update(buf(p)).digest("hex");
const rows = (l, a) => Object.entries(JSON.parse(buf(rel(l, a)).toString("utf8")).items).flatMap(([id, o]) => Object.values(o).map(r => [id, r]));
const text = r => [r.why, r.time_hint, ...(r.deep_points || []), ...(r.actions || []), ...(r.question_hooks || [])].join("\n");

const MAIN = { // sha256 on main 39b6854c
  "fengshui/en/family.json": "55a4ddf4782961bdc61457affdd3b4ce1bd456808da214578535c64e4c1a22c9",
  "fengshui/en/love.json": "b84b3248a040758497f1c32dc600de78249c76b11979896112f66dde63453739",
  "fengshui/en/money.json": "6c0011e32c9ff7193668535e5a2adf7ef0b04846c4e7fe52095f0136e6696288",
  "fengshui/en/study.json": "f23c4e171dace26a6c1a03dcf54a31c611c94f5bfa33aa634b6f2c3eb1b943a9",
  "fengshui/en/wellbeing.json": "8dad37da975898474814469813f69fceac3f67bfe75420ea606198047a52b722",
  "fengshui/en/work.json": "e83e60644efbd8ff7012000243519e070522f9363a2683dd5eacb75065161e95",
  "fengshui/th/family.json": "d1ff8ca5778d74b4302d6deae2dec1e904730b847c77d1cb3400223104d351f8",
  "fengshui/th/love.json": "9c2c3eddc01091aaaf452b1f34aa35f75a53ec1a83b28ef2db31ef197ef826ff",
  "fengshui/th/money.json": "8d217310fd2057c02e1baba2fcc274da71388dd0252ccc29713afb4aafb83cd5",
  "fengshui/th/overview.json": "8a502541f2c5fd2404c2542f5de7074a7497e99a26dea55efe4f644cfd3d4620",
  "fengshui/th/study.json": "c7a083eac207681726f03a56856c94bae9efd9498b371bde17745855a1b5266a",
  "fengshui/th/wellbeing.json": "d93f46478dd0f12909d5ea529a2d395bef087dcdd023f35821d3bc9b320f0ed9",
  "fengshui/th/work.json": "041f5daacf850e971dec16745d8f82d5ab1552583e887672ca512e2924a57f61",
  "fengshui/zh/family.json": "56e99aa03af251196a9509d489c2c657079a51911eb85a88d47861e73917db67",
  "fengshui/zh/love.json": "f0cae987b4baf82275fb9b7f82452cb40bba3c97f0816699ef40be0bf60cb2b2",
  "fengshui/zh/overview.json": "326ae2919cc0fb06e33cca19b4bbc11ffe5b9b2cb8dcfc8ad582f711e97aba79",
  "fengshui/zh/study.json": "da08dc3cda4360e4ab14d44c78e52c0e6c7977a76bd7844bc1c70610eb165672",
  "fengshui/zh/wellbeing.json": "b45419bf122566a5df34f5bfeca90595bde538d18a17c7c2e56452087a38914b",
  "fengshui/zh/work.json": "a16706f9c6f39b0bfb29c60a710a47b010e4547124ce871411713d2c21280346"
};
const EDITED = { // the two files after the edit (one row each)
  "fengshui/en/overview.json": "ad12a19995604eb5119ccdcde16e7d5ba217b4147c0419eb93754f4a9a8438a5",
  "fengshui/zh/money.json": "098a0c5ba5b7adf33d97fafd051951e0dcfa59d1c5bb585651a1f3cb0192727a"
};
// relock4: + the 308 bazi EN / ZH rows (344553 bytes); the 16-byte window is unchanged
const MAIN_TOTAL = 33077409; // main 39b6854c + the 149 fix10 rows (relock1) + the 154 bazi rows (relock2)

test("P1 no EN feng shui row says 'guest room'; no ZH feng shui row says 钱财; the two edited rows keep every field", () => {
  let en = 0, zh = 0;
  for (const a of AREAS) {
    for (const [id, r] of rows("en", a)) { en++; assert.ok(!/guest\s*room/i.test(text(r)), "EN " + id + " " + a); }
    for (const [id, r] of rows("zh", a)) { zh++; assert.ok(!text(r).includes("钱财"), "ZH " + id + " " + a); }
  }
  assert.equal(en, 1623); assert.equal(zh, 1623);
  const one = (l, a, id) => rows(l, a).filter(([i]) => i === id).map(([, r]) => r);
  for (const [l, a, id] of [["en", "overview", "rec.door.S"], ["zh", "money", "room.bath.C.s7"]]) {
    const r = one(l, a, id);
    assert.equal(r.length, 1, id);
    assert.equal(r[0].row_id, "fengshui." + id + "." + a + ".na." + l); assert.equal(r[0].status, "draft");
    assert.deepEqual([r[0].deep_points.length, r[0].actions.length, r[0].question_hooks.length], [4, 3, 2], id);
    for (const k of ["item_th", "item_name", "why", "time_hint"]) assert.ok(typeof r[0][k] === "string" && r[0][k].trim(), id + " " + k);
  }
});

test("P2 only the two edited files changed: the other 19 feng shui files byte-identical to main 39b6854c; the two new files pinned", () => {
  const all = ["th", "en", "zh"].flatMap(l => AREAS.map(a => rel(l, a))).sort();
  assert.deepEqual(all, Object.keys(MAIN).concat(Object.keys(EDITED)).sort());
  assert.deepEqual(Object.fromEntries(Object.keys(MAIN).map(p => [p, sha(p)])), MAIN);
  assert.deepEqual(Object.fromEntries(Object.keys(EDITED).map(p => [p, sha(p)])), EDITED);
});

test("P3 manifest / index follow the two files; deep/ total grows by at most 16 bytes and stays within 36 MiB", () => {
  const man = JSON.parse(buf("manifest.json").toString("utf8")), idx = JSON.parse(buf("index.json").toString("utf8"));
  for (const p of Object.keys(EDITED)) {
    const [, l, a] = p.replace(/\.json$/, "").split("/"), f = man.systems.fengshui.langs[l].files[a];
    assert.deepEqual([f.path, f.bytes, f.sha256], [p, buf(p).length, sha(p)], p);
    assert.equal(idx.files.fengshui[l][a], p + "?v=" + sha(p).slice(0, 12), p);
  }
  let total = 0;
  for (const p of fs.readdirSync(DEEP, { recursive: true })) {
    const f = path.join(DEEP, p);
    if (fs.statSync(f).isFile() && String(p).includes(path.sep)) total += fs.statSync(f).size;
  }
  assert.equal(man.totals.bytes, total);
  assert.ok(total >= MAIN_TOTAL && total - MAIN_TOTAL <= 16, "deep/ rows bytes " + MAIN_TOTAL + " -> " + total);
  assert.ok(total + buf("index.json").length + buf("manifest.json").length <= 36 * 1024 * 1024, "deep/ within 36 MiB");
});
