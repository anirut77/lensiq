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
  "fengshui/en/family.json": "7d97ce5335b36453aa39067a31f3e9ed3325a6645af1dbb4e68c61f048290478",
  "fengshui/en/love.json": "f3212a634faff94daab27e5e68c791399ad78b63c5b90d68879acece6346f9ef",
  "fengshui/en/money.json": "a731ec803496783bc5aabc2cbc8b275104d4c7cc9768e25f42a7faf39b1bc87f",
  "fengshui/en/study.json": "8e97a7d6ecbae7aa8c58522ec62f182a63f76be955ff51c23dd54bab90f1e461",
  "fengshui/en/wellbeing.json": "2cfaa7c6077027b2748c5a6be1748e34e2df8b7fa2e0d72f0d88987d5d9bb375",
  "fengshui/en/work.json": "7afe7a75423922dd39984183ee363a8c05e86a373aa53efe84286648feb2d1e2",
  "fengshui/th/family.json": "8ab46a5b3fbf77dd011ad2ad5230b6b9a05a3ad26af0fc4b9a7e14297ea0a52b",
  "fengshui/th/love.json": "b644b297472daa242a73ecc280219f1e3074f21ab5065c3ca2efdf453f2313fa",
  "fengshui/th/money.json": "9199103fe52c80c8bd7b630f6d7bbbc58ec2e7d5e3a9babee483070175b0812f",
  "fengshui/th/overview.json": "4c981a3982ceb4502b67c5425d4ea1ca30923bde02c083cb5e894651ac3d4b27",
  "fengshui/th/study.json": "50296943f5644d87ffa3398d21724ed10f110f57c6c32290bca1eeda23e11bc3",
  "fengshui/th/wellbeing.json": "c99b37c9b56e50c31f6795eb48f062e70586a98ee358947779a953e78bb4d0e0",
  "fengshui/th/work.json": "972f0bc5c6f924fcf833ad0e1352f9389abd4a7a85e7ca55822fab75c5f2dcf6",
  "fengshui/zh/family.json": "e7c25392c6b84372f765683c85952948cbdf678750b3635058f6361ed9104996",
  "fengshui/zh/love.json": "b84c7be7701a1e22a51f373e7003034ff315f45c60d3c554adabbcf8cba13833",
  "fengshui/zh/overview.json": "0a2c70a2da8240d9f4c395c5107d14d811392eb82c5ae2b39716ea0d9efd643a",
  "fengshui/zh/study.json": "8bc18f56d251916fdf345b5afe183f591ac31013e9f93aa6765d625ce260c056",
  "fengshui/zh/wellbeing.json": "27a92fc8f2f31f72b97e71fecbc62eb5a06e6ce56547d826ac66b4643c2e6de5",
  "fengshui/zh/work.json": "fa9e4f66196ca8376ad2abfb6707116b8e70fc8c93f60702cf40a7991b23e66f"
};
const EDITED = { // the two files after the edit (one row each)
  "fengshui/en/overview.json": "a5dbf6e9fea41cd2cf89e5473c3a34451eed48585682887c9158acef89ddd682",
  "fengshui/zh/money.json": "b2476867e05654ec0febdd26d8b8abd6917b5e33b0ea50821e35768852f75b35"
};
// relock4: + the 308 bazi EN / ZH rows (344553 bytes); the 16-byte window is unchanged
const MAIN_TOTAL = 33311167; // main 39b6854c + the 149 fix10 rows (relock1) + the 154 bazi rows (relock2)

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
