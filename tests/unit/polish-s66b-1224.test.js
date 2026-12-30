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
  "fengshui/en/family.json": "ed010d2f1ff89e777bcfefef50e659751b1102e76c1b422abde31a753393a0e5",
  "fengshui/en/love.json": "d9478e65de8bed2560a294eefc6a62bc21370787a8cc178322777cb9c076f834",
  "fengshui/en/money.json": "2292165e1efdd6ad90c83cbddac93b079cf35d914df253519a3c561420a8fd5d",
  "fengshui/en/study.json": "5f3524fed464b1b24e274f9aac8c13e9c6ee891409574e6aa42cc237a2a122e7",
  "fengshui/en/wellbeing.json": "632373d3d104c3a8f54b9cf71c9ca563b0412760953f4e2fa8caa5655ca9819e",
  "fengshui/en/work.json": "d922cd638200269e3818eafb47a6893d8d743f21773a8302a0820048fa4264b2",
  "fengshui/th/family.json": "cf014d6dc4c13d8203a31cb62ddc375c01ae1102bae94e917b79a82c2137c4c8",
  "fengshui/th/love.json": "d9dc3a3f16ab09a2755f860e6e885733a763f0ffd82a6bf3bd8fdfe7bce7b954",
  "fengshui/th/money.json": "a77d1e7d70d8ae13b08cc7e7c7b0efd5b80c7c2eae626f23b327d5e3518ad1bc",
  "fengshui/th/overview.json": "c0ca2a6940a551a1314c88405348f7855ed39bf5618f1bd6594f6010697694bb",
  "fengshui/th/study.json": "08e68fa293dc441691779727ab802deae31e23aab0a506772ea86192d42b33c7",
  "fengshui/th/wellbeing.json": "9b3c88b178bbc04bd8e8f58fc92f78741b88707606a277239b3832c605cb3c1f",
  "fengshui/th/work.json": "5adf466e3e01b7a8efb5e9f309182dedc2c3b4e73c4fa6defe78e52963e2dde3",
  "fengshui/zh/family.json": "46ebcb053e4214ed158dd7d9af4a16ad7e41f62d566dc6e27fe4ba45e1c69ccb",
  "fengshui/zh/love.json": "de2d5cf6e35092b5af686158c3d4ff677077f13b93843dc779d98298c5fc49fd",
  "fengshui/zh/overview.json": "f16e16b1123c89b2e856bc5187b03a953057a0a98fa57e5f9310dd00078310ed",
  "fengshui/zh/study.json": "514d9125a40d482df495aa9043c2a7eced00f1a01f02e788083a059132589e35",
  "fengshui/zh/wellbeing.json": "f23e6daaf00438b42c459bc1df63849efda0f59ed08cc61b659fdf991050acd2",
  "fengshui/zh/work.json": "6f56eca6b07a7696ba1693a5fafbb91d4cf46d2811c45c9414fcb4cf4523933b"
};
const EDITED = { // the two files after the edit (one row each)
  "fengshui/en/overview.json": "824d6be3ca74bbeb3918e43032061dfe5fa02f031f28f553caec25f937db383c",
  "fengshui/zh/money.json": "c349fd714bcb09aa19326fb5a9cec9181f6b6fc8a67e6039db01d8b16cd8cc92"
};
// relock4: + the 308 bazi EN / ZH rows (344553 bytes); the 16-byte window is unchanged
const MAIN_TOTAL = 33317878; // main 39b6854c + the 149 fix10 rows (relock1) + the 154 bazi rows (relock2)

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
