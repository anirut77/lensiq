"use strict";
// tests/unit/deep-fix10-1225.test.js - slot fix10 (owner entry 212, 2026-12-24): the CTO-written fixes of the batch-21 rejects, on main 2e6cd963.
// Locked before the data commit (~/LENSIQ-field/evals/deep-fix10-1225/, evals-locks/deep-fix10-1225.sha256). No row text in this file.
// Input: main's input rebuilt (committed rows + the rejected rows as last submitted; reproduces main's deep/ byte for byte), minus the 72
// bare-id EN / ZH rows re-keyed by fix10 and the 3 R12-dup-near-only rows (entry 212: drop), plus the 72 re-keyed rows (deep-layers --add
// / --drop); content-fixes.jsonl as the --replace folder (82 rows):
//   node tools/deep-import.mjs --in X/in --replace X/rep --strict --partial --out deep
// One delivered row is held back: compatn.CAT.money.overview.na (Thai) would overwrite a row main already ships (fix9).
//   F1 149 new EN / ZH rows, by id; every row of main byte-identical (so no Thai row changed)
//   F2 26 rejects left, exact: 5 EN / ZH rows (R09), 21 superseded Thai compatn duplicates; no bare ambiguous EN / ZH id left; 125 gaps
//   F3 importer unchanged; the new rows pass --strict; no "Line N" label
//   F4 manifest / index follow the files; deep/ within the unchanged 32 MiB cap
// RE-LOCK relock1 (2026-12-26, lane C deep-bazi-th-1226, branch integ-deep-bazi-th-1226 on main 13ada87e, owner inbox 216;
//   ~/LENSIQ-field/evals/deep-fix10-1225/relock1/):
//   the pinned system lists, counts, row totals, digests and importer sha follow the import of the 154 Thai BaZi rows (system 19, Thai only): rows 18502
//   -> 18656, rows bytes 32336759 -> 32669791 (deep/ files 32789188 bytes, cap 33554432 unchanged); every row of main byte-identical; the importer changed
//   only by the bazi entries (sha 8d547db1 -> bd217845). Exact values stay exact values; no regex, cap or rule changed; nothing loosened. The change
//   itself is locked in tests/unit/deep-bazi-th-1226.test.js. No row text. F1 the rows of main other than the 149 fix10 rows are now 18507 (the 18353 of
//   main + the 154 bazi rows), F3 importer sha, F4 totals. First relock of this phase.
// RE-LOCK relock3 (2026-12-26, lane K deep-bazi-enzh-1226, owner inbox 218; ~/LENSIQ-field/evals/deep-fix10-1225/relock3/):
//   the pinned counts, row totals, byte totals, digests and system / language lists follow the import of the 308 English + Chinese BaZi rows (154 EN +
//   154 ZH, system bazi; rows 18656 -> 18964, rows bytes 32669791 -> 33014344, deep/ files 33137689 bytes under the 36 MiB cap); every row of main byte-identical;
//   the importer is unchanged (sha bd217845). Exact values stay exact values; no regex, cap or rule changed; nothing loosened.
//   F1 the rows other than the 149 fix10 rows are now 18815 (18353 + 154 Thai + 308 EN / ZH bazi rows); F4 totals. The change itself is locked in tests/unit/deep-bazi-
//   enzh-1226.test.js. No row text.
// RE-LOCK relock4 (2026-12-27, lane S deep-bazi-enzh-fix1-1227; ~/LENSIQ-field/evals/deep-fix10-1225/relock4/):
//   the byte total 33014344 -> 33079958 and the digest of the other rows (-T07b.. -> 3hCC..) follow the 12 owner-QA'd rows.
//   Exact values stay exact values; the importer is unchanged; every other row of deep/ byte-identical; nothing loosened. The change itself is locked
//   in tests/unit/deep-bazi-enzh-fix1-1227.test.js. No row text.
// RE-LOCK relock15 (2026-12-31, lane A integ-train-deep-1231, owner order Tum 31 Dec, PARKED 235; ~/LENSIQ-field/evals/deep-fix10-1225/relock15/):
//   value only: the pinned deep digests / byte totals follow the 168 rows of deep-qa3-1229 (cumulative re-pin patch NEEDS-REPIN-deep-qa3-1229).
//   Exact values stay exact values; no assertion removed, skipped or loosened; no row text.
// RE-LOCK relock16 (2026-12-31, lane A integ-train-deep-b1-1231, owner order Tum 31 Dec; ~/LENSIQ-field/evals/deep-fix10-1225/relock16/):
//   value only: the pinned deep digests / byte totals follow the 10 PASS Thai rows of deep-jan/batch1 (imported --strict --partial --replace).
//   Exact values stay exact values; the 16-byte window, 36 MiB cap and every assertion text unchanged; nothing loosened; no row text.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const crypto = require("node:crypto");
const { spawnSync } = require("node:child_process");

const ROOT = path.join(__dirname, "..", "..");
const DEEP = path.join(ROOT, "deep");
const TOOL = path.join(ROOT, "tools", "deep-import.mjs");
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

const NEW = { // system.lang: <item_id>.<area>
  "astro.en": "moon.7.overview asc.3.love day.sun.3.love asc.3.family day.sun.3.family",
  "astro.zh": "sun.7.love day.sun.5.money",
  "compat.en": "CAT.money.overview CAT.work.overview CAT.work.work CAT.money.money thai.day.satru.family CAT.money.family CAT.work.study",
  "compat.zh": "thai.day.mitr.overview CAT.money.overview CAT.work.overview vedic.overview thai.year.clash.love vedic.love CAT.work.work " +
    "CAT.money.money thai.money CAT.money.family vedic.family west.growth.study CAT.work.study",
  "iching.en": "line.1.overview line.2.overview line.3.overview line.4.overview line.5.overview line.6.overview line.1.love line.2.love " +
    "20.work line.1.work line.2.work line.3.work line.4.work line.5.work line.6.work line.6.wellbeing line.5.family line.3.study " +
    "line.4.study",
  "iching.zh": "25.overview 57.work line.3.study",
  "pet.en": "eyes.brown.overview face.round.overview snake.overview NAMES.dog.overview eyes.brown.love ears.round.love NAMES.dog.love " +
    "species.dog.money rooster.money face.round.wellbeing eyes.brown.family face.round.family NAMES.dog.family ears.round.study",
  "pet.zh": "whitepaws.overview eyes.brown.overview face.round.overview NAMES.dog.overview eyes.brown.love ears.round.love rabbit.love " +
    "NAMES.dog.love species.dog.money face.round.wellbeing eyes.brown.family face.round.family NAMES.dog.family ears.round.study",
  "taksa.en": "tk.mula.7.overview tk.sri.7.money maha.7.ayu.wellbeing",
  "taksa.zh": "tk.det.2.overview tk.kalakini.1.overview maha.3.det.overview maha.8.montri.overview tk.mula.3.money maha.3.mula.money " +
    "maha.3.kalakini.money tk.ayu.6.wellbeing maha.7.mula.family",
  "dream.en": "pregnant.overview sym.ex.overview ancestor.overview TOPICS.love.overview TOPICS.work.overview TOPICS.money.overview " +
    "sym.ex.love TOPICS.love.love TOPICS.work.work TOPICS.money.work pregnant.money TOPICS.love.money TOPICS.work.money " +
    "TOPICS.money.money sym.ex.wellbeing ancestor.wellbeing ancestor.family",
  "dream.zh": "pregnant.overview sym.ex.overview ancestor.overview TOPICS.love.overview TOPICS.work.overview TOPICS.money.overview " +
    "sym.ex.love phone.love TOPICS.love.love teacher.work TOPICS.work.work TOPICS.money.work pregnant.money TOPICS.love.money " +
    "TOPICS.work.money TOPICS.money.money sym.ex.wellbeing ancestor.wellbeing",
  "numbers.en": "pair.13.overview pair.13.work pair.50.work sum.27.money",
  "numbers.zh": "pair.55.overview pair.59.overview sum.11.overview sum.21.work pair.52.family sum.5.study",
  "compatn.en": "CAT.money.overview CAT.work.overview CAT.work.work CAT.money.money CAT.money.family CAT.work.study",
  "compatn.zh": "thai.day.mitr.overview CAT.money.overview CAT.work.overview CAT.work.work CAT.money.money west.moonmoon.wellbeing " +
    "bazi.br.care.family CAT.money.family CAT.work.study"
};
const IDS = Object.entries(NEW).flatMap(([k, v]) => { const [s, l] = k.split("."); return v.split(" ").map(x => s + "." + x + ".na." + l); });
const FRESH = new Set(IDS);

test("F1 149 new EN / ZH rows; every row of main byte-identical", () => {
  assert.equal(IDS.length, 149); assert.equal(FRESH.size, 149);
  const neu = ROWS.filter(([r]) => FRESH.has(r.row_id)), old = ROWS.filter(([r]) => !FRESH.has(r.row_id));
  assert.equal(neu.length, 149); assert.equal(pin(neu), "wcmqMREC9nd-Mv3k8W4-Rc");
  assert.equal(old.length, 18815); assert.equal(pin(old), "o4vM8Zac8UaDi8V2Ry1qgw", "main's rows as they were, + the 154 Thai + 308 EN / ZH bazi rows (relock1, relock3)");
});

test("F2 the 26 rejects left; no bare ambiguous EN / ZH id; 125 coverage gaps", () => {
  const rej = MAN.import.rejected, tr = rej.filter(x => /\.(en|zh)$/.test(x.row_id)), th = rej.filter(x => !/\.(en|zh)$/.test(x.row_id));
  assert.equal(rej.length, 26);
  assert.deepEqual(Object.fromEntries(tr.map(x => [x.row_id, x.rules])), {
    "pet.spots.money.na.en": ["R09-finance"], "taksa.tk.utsaha.7.work.na.en": ["R09-finance"], "taksa.tk.montri.7.work.na.en": ["R09-finance"],
    "numbers.pair.88.money.na.en": ["R09-finance"], "numbers.pair.48.work.na.zh": ["R09-purchase"] });
  assert.equal(th.length, 21);
  assert.ok(th.every(x => /^compatn\..*\.na$/.test(x.row_id) && x.rules.some(r => r === "R02-item" || r === "R02-ambiguous")));
  assert.equal(MAN.import.missing.length, 125);
  const have = new Set(ROWS.map(([r]) => r.row_id));
  for (const x of rej) assert.ok(!have.has(x.row_id), x.row_id);
});

test("F3 importer unchanged; the new rows pass --strict; no Line N label", () => {
  assert.equal(sha(fs.readFileSync(TOOL)), "bd21784505be645acf0a895d175f4334791b2d9154d2f47a6d45f9740d9a26f0");
  const rows = ROWS.filter(([r]) => FRESH.has(r.row_id)).map(([r, k]) => ({ ...k, ...r }));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "deep-fix10-"));
  try {
    fs.writeFileSync(path.join(dir, "deep.jsonl"), rows.map(r => JSON.stringify(r)).join("\n") + "\n");
    const o = spawnSync(process.execPath, [TOOL, "--in", dir, "--strict", "--json"], { encoding: "utf8", timeout: 240000, maxBuffer: 1 << 26 });
    const rep = JSON.parse(o.stdout);
    assert.deepEqual(rep.errors.filter(e => e.rule !== "R05-coverage").map(e => e.rule + " " + e.row_id), []);
    assert.equal(rep.accepted, 149);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  for (const r of rows) { assert.equal(r.status, "draft", r.row_id); assert.doesNotMatch(r.item_name, /\bline\s*\d/i, r.row_id); }
});

test("F4 manifest / index follow the files; within 36 MiB", () => {
  let total = 0;
  for (const [s, S] of Object.entries(MAN.systems)) for (const [l, L] of Object.entries(S.langs)) for (const [a, f] of Object.entries(L.files)) {
    const b = fs.readFileSync(path.join(DEEP, f.path));
    total += b.length;
    assert.deepEqual([f.bytes, f.sha256], [b.length, sha(b)], f.path);
    assert.equal(INDEX.files[s][l][a], f.path + "?v=" + sha(b).slice(0, 12));
  }
  assert.equal(MAN.totals.rows, 18964); assert.equal(MAN.totals.bytes, total); assert.equal(total, 33077409);
  assert.ok(total + ["index.json", "manifest.json"].reduce((n, f) => n + fs.statSync(path.join(DEEP, f)).size, 0) <= 36 * 1024 * 1024);
});
