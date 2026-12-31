"use strict";
// tests/unit/deep-bazi-th-1226.test.js - lane C (owner inbox 216, 2026-12-26): the 154 Thai BaZi (ปาจื้อ) deep rows (system 19, Thai only),
// on main 13ada87e. Locked before the code and data commits (~/LENSIQ-field/evals/deep-bazi-th-1226/, evals-locks/deep-bazi-th-1226.sha256).
// No row text in this file. The rows are the team drafts (content/deep/bazi-th-draft, status draft, not reviewed by a BaZi practitioner or a
// native Thai editor); they are imported as delivered, never edited; a row that fails a rule is rejected, not changed.
// Input: main's rows rebuilt from deep/ (byte for byte) + the 26 rows rejected on main as last submitted + the 154 drafts:
//   node tools/deep-import.mjs --in X/in --strict --partial --out deep
// The importer change is the three hunks of the draft README: SYSTEMS and COVER get bazi (orientation na, overview + 2 others), and the
// KB gets the bazi item ids from lifecal-kb.js (dm.0-9, str.*, el.hi.*, el.lo.*, luck.*) and god.<BJ JC SS SG PC ZC QS ZG PY ZY>.
//   B1 154 new rows, by id, area and item; every other row of main byte-identical
//   B2 no bazi row rejected; the 26 rejects and the 125 gaps of main unchanged
//   B3 importer changed only by the bazi entries (pinned); the 154 rows pass --strict alone; no developer-note label
//   B4 manifest / index follow the files; deep/ within the unchanged 32 MiB cap
// RE-LOCK relock2 (2026-12-26, lane K deep-bazi-enzh-1226, owner inbox 218; ~/LENSIQ-field/evals/deep-bazi-th-1226/relock2/):
//   the pinned counts, row totals, byte totals, digests and system / language lists follow the import of the 308 English + Chinese BaZi rows (154 EN +
//   154 ZH, system bazi; rows 18656 -> 18964, rows bytes 32669791 -> 33014344, deep/ files 33137689 bytes under the 36 MiB cap); every row of main byte-identical;
//   the importer is unchanged (sha bd217845). Exact values stay exact values; no regex, cap or rule changed; nothing loosened.
//   B1 / B3 count only the Thai bazi rows (system bazi, lang th) and the rows of main other than bazi; B4 the bazi languages are th / en / zh and the totals are those of the
//   import. The change itself is locked in tests/unit/deep-bazi-enzh-1226.test.js. No row text.
// RE-LOCK relock3 (2026-12-27, lane S deep-bazi-enzh-fix1-1227; ~/LENSIQ-field/evals/deep-bazi-th-1226/relock3/):
//   the byte total 33014344 -> 33079958 and deep/ files 33137689 -> 33192934 (zh bytes 162513 -> 162510) follow the 12 owner-QA'd rows.
//   Exact values stay exact values; the importer is unchanged; every other row of deep/ byte-identical; nothing loosened. The change itself is locked
//   in tests/unit/deep-bazi-enzh-fix1-1227.test.js. No row text.
// RE-LOCK relock14 (2026-12-31, lane A integ-train-deep-1231, owner order Tum 31 Dec, PARKED 235; ~/LENSIQ-field/evals/deep-bazi-th-1226/relock14/):
//   value only: the pinned deep digests / byte totals follow the 168 rows of deep-qa3-1229 (cumulative re-pin patch NEEDS-REPIN-deep-qa3-1229).
//   Exact values stay exact values; no assertion removed, skipped or loosened; no row text.
// RE-LOCK relock15 (2026-12-31, lane A integ-train-deep-b1-1231, owner order Tum 31 Dec; ~/LENSIQ-field/evals/deep-bazi-th-1226/relock15/):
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
const BZ = ROWS.filter(([, k]) => k.system === "bazi" && k.lang === "th"), OLD = ROWS.filter(([, k]) => k.system !== "bazi");
const G10 = ["BJ", "JC", "SS", "SG", "PC", "ZC", "QS", "ZG", "PY", "ZY"], EL = ["wood", "fire", "earth", "metal", "water"];

test("B1 154 new Thai rows; every row of main byte-identical", () => {
  assert.equal(BZ.length, 154); assert.equal(pin(BZ), "3rWVhp0klyUqJOlJB61l56");
  assert.equal(OLD.length, 18502); assert.equal(pin(OLD), "fIY-nUSK6cMoEVsD9McEgy", "main's rows as they were");
  assert.deepEqual([...new Set(BZ.map(([, k]) => k.lang + "/" + k.orientation))], ["th/na"]);
  const by = {};
  for (const [, k] of BZ) by[k.area] = (by[k.area] || 0) + 1;
  assert.deepEqual(by, { overview: 38, love: 21, work: 33, money: 17, wellbeing: 17, family: 13, study: 15 });
  const items = {};
  for (const [, k] of BZ) (items[k.item_id] = items[k.item_id] || []).push(k.area);
  const want = [...Array(10).keys()].map(i => "dm." + i).concat(["str.strong", "str.balanced", "str.weak"], EL.map(e => "el.hi." + e),
    EL.map(e => "el.lo." + e), ["luck.peer", "luck.output", "luck.wealth", "luck.officer", "luck.resource"], G10.map(g => "god." + g));
  assert.deepEqual(Object.keys(items).sort(), want.slice().sort());
  for (let i = 0; i < 10; i++) assert.equal(items["dm." + i].length, 7, "dm." + i + " has all 7 areas");
  for (const id of Object.keys(items).filter(x => !x.startsWith("dm."))) assert.equal(items[id].length, 3, id);
  for (const [r, k] of BZ) { assert.equal(r.row_id, "bazi." + k.item_id + "." + k.area + ".na"); assert.equal(r.status, "draft", r.row_id); }
});

test("B2 no bazi row rejected; the 26 rejects and the 125 gaps of main unchanged", () => {
  const rej = MAN.import.rejected;
  assert.equal(rej.length, 26);
  assert.equal(rej.filter(x => /^bazi\./.test(x.row_id)).length, 0);
  assert.equal(short(rej.map(x => x.row_id + " " + x.rules.join(",")).join("\n")), "cWi79964Nigkc521pvNsSk");
  assert.equal(MAN.import.missing.length, 125);
  assert.equal(MAN.import.missing.filter(k => /^bazi\./.test(k)).length, 0, "no coverage gap for bazi");
  const have = new Set(ROWS.map(([r]) => r.row_id));
  for (const x of rej) assert.ok(!have.has(x.row_id), x.row_id);
});

test("B3 importer changed only by bazi; the 154 rows pass --strict; no developer-note label", () => {
  assert.equal(sha(fs.readFileSync(TOOL)), "bd21784505be645acf0a895d175f4334791b2d9154d2f47a6d45f9740d9a26f0");
  const src = fs.readFileSync(TOOL, "utf8");
  assert.equal((src.match(/bazi: \{/g) || []).length, 2, "SYSTEMS and COVER");
  assert.match(src, /bazi: \{ orient: \["na"\], noDates: false \}/);
  assert.match(src, /bazi: \{ required: \["overview"\], count: 3 \}/);
  const rows = BZ.map(([r, k]) => ({ ...k, ...r }));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "deep-bazi-"));
  try {
    fs.writeFileSync(path.join(dir, "deep.jsonl"), rows.map(r => JSON.stringify(r)).join("\n") + "\n");
    const o = spawnSync(process.execPath, [TOOL, "--in", dir, "--strict", "--json"], { encoding: "utf8", timeout: 240000, maxBuffer: 1 << 26 });
    const rep = JSON.parse(o.stdout);
    assert.deepEqual(rep.errors, []);
    assert.equal(rep.accepted, 154); assert.equal(rep.rejectedRows, 0); assert.equal(rep.missing, 0);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  for (const r of rows) assert.doesNotMatch(r.item_name || "", /\bline\s*\d/i, r.row_id);
});

test("B4 manifest / index follow the files; within 36 MiB", () => {
  let total = 0;
  for (const [s, S] of Object.entries(MAN.systems)) for (const [l, L] of Object.entries(S.langs)) for (const [a, f] of Object.entries(L.files)) {
    const b = fs.readFileSync(path.join(DEEP, f.path));
    total += b.length;
    assert.deepEqual([f.bytes, f.sha256], [b.length, sha(b)], f.path);
    assert.equal(INDEX.files[s][l][a], f.path + "?v=" + sha(b).slice(0, 12));
  }
  assert.deepEqual(Object.keys(MAN.systems.bazi.langs), ["th", "en", "zh"]);
  assert.equal(MAN.totals.rows, 18964); assert.equal(MAN.totals.bytes, total); assert.equal(total, 33077409);
  assert.equal(total - 32391138 - 344550, 341721, "the Thai bazi files, 333,901 bytes (+ 344,550 EN / ZH)");
  const all = total + ["index.json", "manifest.json"].reduce((n, f) => n + fs.statSync(path.join(DEEP, f)).size, 0);
  assert.equal(all, 33200754); assert.ok(all <= 36 * 1024 * 1024); assert.equal(36 * 1024 * 1024 - all, 4547982);
});
