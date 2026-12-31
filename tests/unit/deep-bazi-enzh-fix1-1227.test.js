"use strict";
// tests/unit/deep-bazi-enzh-fix1-1227.test.js - lane S (owner QA of the BaZi EN / ZH rows, 2026-12-27), on main 19a86c77.
// Locked before the data commit (~/LENSIQ-field/evals/deep-bazi-enzh-fix1-1227/, evals-locks/deep-bazi-enzh-fix1-1227.sha256).
// No row text in this file, only digests. The 12 rows of content/deep/bazi-enzh-fix1/content-fixes.jsonl replace the same row ids
// (tools/deep-import.mjs --strict --replace, importer unchanged); all 12 pass --strict (including the page filter isSafe).
//   S1 the 12 replaced rows: exact text (digest of the text fields of the delivered row), same row ids, status draft
//   S2 row counts unchanged (154 th / en / zh, 18964 rows); every other row of deep/ byte-identical to main (digest)
//   S3 no Thai letter in the text of any EN or ZH row; the held-back word 意外 is gone from the ZH god.ZC overview row
//   S4 manifest / index follow the files; deep/ under the 36 MiB cap
// RE-LOCK relock11 (2026-12-31, lane A integ-train-deep-1231, owner order Tum 31 Dec, PARKED 235; ~/LENSIQ-field/evals/deep-bazi-enzh-fix1-1227/relock11/):
//   value only: the pinned deep digests / byte totals follow the 168 rows of deep-qa3-1229 (cumulative re-pin patch NEEDS-REPIN-deep-qa3-1229).
//   Exact values stay exact values; no assertion removed, skipped or loosened; no row text.
// RE-LOCK relock12 (2026-12-31, lane A integ-train-deep-b1-1231, owner order Tum 31 Dec; ~/LENSIQ-field/evals/deep-bazi-enzh-fix1-1227/relock12/):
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
const pin = rows => short(rows.map(([r]) => r.row_id + "\0" + JSON.stringify(r)).sort().join("\n"));
const TEXT = r => [r.item_name, r.why, ...r.deep_points, r.time_hint, ...r.actions, ...r.question_hooks];
const FIX = { // row_id: digest of the text fields of the delivered row
  "bazi.dm.1.overview.na.zh": "1SKSnLk-Av5jH8VFETVCfQ",
  "bazi.dm.3.love.na.zh": "5bWCVFZYXpQw6uN_ElTPMi",
  "bazi.dm.4.wellbeing.na.zh": "KpIFHyv6o3vSqHjAmD-iTk",
  "bazi.dm.8.overview.na.en": "7yM5hVdNIGONbxeoU_aOQB",
  "bazi.el.hi.water.work.na.en": "V7NbG0tvGhuh1cAaOlyZ0U",
  "bazi.el.hi.water.overview.na.zh": "sFt4oFuX90OFvBVoZxibL2",
  "bazi.el.lo.earth.money.na.zh": "0YYvb-jPaKErD4EadlMsni",
  "bazi.luck.peer.money.na.zh": "Y-Ed57lMHhmRKlxCkkj6zn",
  "bazi.god.BJ.work.na.en": "JHauX4FVRmxa1lRgCKtVFL",
  "bazi.god.JC.work.na.en": "jLigbJqbfnbiwSHJ85AWOb",
  "bazi.god.JC.money.na.zh": "o7nHis0Nvj7EKQVoRcXLRz",
  "bazi.god.ZC.overview.na.zh": "gePDfwx8tqQsML3i68rJwH",
};
const FIXED = ROWS.filter(([r]) => r.row_id in FIX), OTHER = ROWS.filter(([r]) => !(r.row_id in FIX));
const BAZI = l => ROWS.filter(([, k]) => k.system === "bazi" && k.lang === l);

test("S1 the 12 replaced rows hold the delivered text exactly, on their own row ids, status draft", () => {
  assert.equal(FIXED.length, 12);
  assert.deepEqual(FIXED.map(([r]) => r.row_id).sort(), Object.keys(FIX).sort());
  for (const [r, k] of FIXED) {
    assert.equal(short(JSON.stringify(TEXT(r))), FIX[r.row_id], r.row_id);
    assert.equal(r.row_id, "bazi." + k.item_id + "." + k.area + ".na." + k.lang);
    assert.equal(r.status, "draft", r.row_id);
    assert.equal(k.system, "bazi"); assert.match(r.item_th, /[\u0E00-\u0E7F]/, r.row_id + " item_th stays the Thai label");
  }
  assert.equal(FIXED.filter(([, k]) => k.lang === "en").length, 4);
  assert.equal(FIXED.filter(([, k]) => k.lang === "zh").length, 8);
});

test("S2 row counts unchanged (154 th / en / zh); every other row byte-identical to main", () => {
  assert.equal(ROWS.length, 18964); assert.equal(MAN.totals.rows, 18964);
  for (const l of ["th", "en", "zh"]) { assert.equal(BAZI(l).length, 154, l); assert.equal(MAN.systems.bazi.langs[l].rows, 154, l); }
  assert.equal(OTHER.length, 18952);
  assert.equal(pin(OTHER), "HpZVBJLS-D05Z9Ivs9-Qil", "the other 18952 rows as on main 19a86c77");
  assert.equal(pin(BAZI("th")), "3rWVhp0klyUqJOlJB61l56", "the 154 Thai rows untouched");
  assert.equal(pin(BAZI("en")), "XA9igMxovd5QrZ6cHqKCxH"); assert.equal(pin(BAZI("zh")), "vbyWUT4mL7TylwO18FX6Sg");
  assert.equal(MAN.import.rejected.length, 26); assert.equal(MAN.import.missing.length, 125);
});

test("S3 no Thai letter in the text of an EN or ZH row; the ZH god.ZC overview row no longer holds 意外", () => {
  for (const [r, k] of ROWS) {
    if (k.lang === "th") continue;
    for (const t of TEXT(r)) assert.doesNotMatch(String(t), /[\u0E00-\u0E7F]/, r.row_id);
  }
  const zc = ROWS.find(([r]) => r.row_id === "bazi.god.ZC.overview.na.zh")[0];
  for (const t of TEXT(zc)) assert.ok(!t.includes("意外"), "ZC overview zh");
  for (const [r] of FIXED.filter(([, k]) => k.lang === "en")) for (const t of TEXT(r)) assert.doesNotMatch(t, /deadline/i, r.row_id);
});

test("S4 manifest / index follow the files; bytes pinned; deep/ under the 36 MiB cap", () => {
  let total = 0;
  for (const [s, S] of Object.entries(MAN.systems)) for (const [l, L] of Object.entries(S.langs)) for (const [a, f] of Object.entries(L.files)) {
    const b = fs.readFileSync(path.join(DEEP, f.path));
    total += b.length;
    assert.deepEqual([f.bytes, f.sha256], [b.length, sha(b)], f.path);
    assert.equal(INDEX.files[s][l][a], f.path + "?v=" + sha(b).slice(0, 12));
  }
  const bytes = l => Object.values(MAN.systems.bazi.langs[l].files).reduce((n, f) => n + f.bytes, 0);
  assert.deepEqual([bytes("th"), bytes("en"), bytes("zh")], [334617, 182175, 162711]);
  assert.equal(MAN.totals.bytes, total); assert.equal(total, 33077409);
  const all = total + ["index.json", "manifest.json"].reduce((n, f) => n + fs.statSync(path.join(DEEP, f)).size, 0);
  assert.equal(all, 33200754); assert.ok(all <= 37748736); assert.equal(37748736 - all, 4547982);
});
