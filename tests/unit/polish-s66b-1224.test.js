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
  "fengshui/en/family.json": "3bab5bcf518d72601df09db649f35d1fea1d522f3ff94a1f481fde79e5f68f7d",
  "fengshui/en/love.json": "eb690f2b1ca0c5b3906da5001874e8644d4df1b07f55c8e1195a83914e8de2e1",
  "fengshui/en/money.json": "c0b9705ba2d80fecedf105715c2cb56c50425f79785dc030e0ba678a2700ba99",
  "fengshui/en/study.json": "1933acedc3ad6502959519189695b91c089f38942f1faf21100cc564aebb59d8",
  "fengshui/en/wellbeing.json": "8dad37da975898474814469813f69fceac3f67bfe75420ea606198047a52b722",
  "fengshui/en/work.json": "1bf9ab8e77a0377838248f9ff36cd896525318c138f1e5457f9e6b120ccb484e",
  "fengshui/th/family.json": "d1ff8ca5778d74b4302d6deae2dec1e904730b847c77d1cb3400223104d351f8",
  "fengshui/th/love.json": "9c2c3eddc01091aaaf452b1f34aa35f75a53ec1a83b28ef2db31ef197ef826ff",
  "fengshui/th/money.json": "9a1fe09622d9c744b0ce0d024d3054fa4700bbb5a9b07fdbe4ab3e78f46d84f1",
  "fengshui/th/overview.json": "8a502541f2c5fd2404c2542f5de7074a7497e99a26dea55efe4f644cfd3d4620",
  "fengshui/th/study.json": "c7a083eac207681726f03a56856c94bae9efd9498b371bde17745855a1b5266a",
  "fengshui/th/wellbeing.json": "d93f46478dd0f12909d5ea529a2d395bef087dcdd023f35821d3bc9b320f0ed9",
  "fengshui/th/work.json": "041f5daacf850e971dec16745d8f82d5ab1552583e887672ca512e2924a57f61",
  "fengshui/zh/family.json": "887f076b661a92c5f10712c602c4f4a128bbdfc3755c8508ae08ae3257bf3401",
  "fengshui/zh/love.json": "f0cae987b4baf82275fb9b7f82452cb40bba3c97f0816699ef40be0bf60cb2b2",
  "fengshui/zh/overview.json": "de3ad1b3d8bd905dc87500bee53565bb5ba188421a2cf18b584f4d3a1455e3fa",
  "fengshui/zh/study.json": "da08dc3cda4360e4ab14d44c78e52c0e6c7977a76bd7844bc1c70610eb165672",
  "fengshui/zh/wellbeing.json": "5c639aa257555acf44944788717a95c35ae4c46ce693d7f100fa6ca62f08922a",
  "fengshui/zh/work.json": "9c2f22fcef1843595e3d74b7320ebc253cd62036cca9408a030c3bab19df92b7"
};
const EDITED = { // the two files after the edit (one row each)
  "fengshui/en/overview.json": "ba01d2c6760bc8fa40754f16cc3351ebe627f2673931cbbde8d115aa07464602",
  "fengshui/zh/money.json": "3dff5ed1e214093f4bc648170538fa307eea8884c147a0bc569b09b8cb490e40"
};
// relock4: + the 308 bazi EN / ZH rows (344553 bytes); the 16-byte window is unchanged
const MAIN_TOTAL = 32142514 + 194244 + 333032 + 344550; // main 39b6854c + the 149 fix10 rows (relock1) + the 154 bazi rows (relock2)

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
