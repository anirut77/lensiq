"use strict";
// tests/unit/deep-bazi-enzh-1226.test.js - lane K (owner inbox 218, 2026-12-26): the 154 English + 154 Chinese BaZi deep rows (308), on main 5030da0c.
// Locked before the code and data commits (~/LENSIQ-field/evals/deep-bazi-enzh-1226/, evals-locks/deep-bazi-enzh-1226.sha256).
// No row text in this file. The rows are the team drafts (content/deep/bazi-en-zh-draft, status draft, not reviewed by a native editor or a
// BaZi practitioner); one wording change only: the EN heading of god.QS (3 rows) says "Pressure Star (Qi Sha)", the Thai gloss, because the
// page's own filter (hardLimit) refuses the word "Killings" in a heading. The importer is unchanged (it already knows the system bazi).
// Input: main's rows rebuilt from deep/ (byte for byte) + the 308 drafts: node tools/deep-import.mjs --in X/in --strict --partial --out deep
// then manifest "import" (the 26 rejects and the 125 gaps of main) carried over unchanged, since the rejected rows are not in deep/.
//   E1 308 new rows (154 EN + 154 ZH) by id, area and item; the 18656 rows of main byte-identical
//   E2 own script: ZH text has no Latin letter, EN text has no Thai or Han character; ids end .en / .zh
//   E3 no bazi row rejected; the 26 rejects and the 125 gaps of main unchanged; importer unchanged; the rows pass --strict alone
//   E4 manifest / index follow the files; deep/ within the 36 MiB cap
// RE-LOCK relock1 (2026-12-27, lane S deep-bazi-enzh-fix1-1227; ~/LENSIQ-field/evals/deep-bazi-enzh-1226/relock1/):
//   the pinned EN / ZH digests, zh bytes 162513 -> 162711, byte total 33014344 -> 33079958, deep/ files 33137689 -> 33192934 follow the 12 owner-QA'd rows.
//   Exact values stay exact values; the importer is unchanged; every other row of deep/ byte-identical; nothing loosened. The change itself is locked
//   in tests/unit/deep-bazi-enzh-fix1-1227.test.js. No row text.
// RE-LOCK relock12 (2026-12-31, lane A integ-train-deep-1231, owner order Tum 31 Dec, PARKED 235; ~/LENSIQ-field/evals/deep-bazi-enzh-1226/relock12/):
//   value only: the pinned deep digests / byte totals follow the 168 rows of deep-qa3-1229 (cumulative re-pin patch NEEDS-REPIN-deep-qa3-1229).
//   Exact values stay exact values; no assertion removed, skipped or loosened; no row text.
// RE-LOCK relock13 (2026-12-31, lane A integ-train-deep-b1-1231, owner order Tum 31 Dec; ~/LENSIQ-field/evals/deep-bazi-enzh-1226/relock13/):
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
const NEW = ROWS.filter(([, k]) => k.system === "bazi" && k.lang !== "th"), OLD = ROWS.filter(([, k]) => !(k.system === "bazi" && k.lang !== "th"));
const LANG = l => NEW.filter(([, k]) => k.lang === l);
const G10 = ["BJ", "JC", "SS", "SG", "PC", "ZC", "QS", "ZG", "PY", "ZY"], EL = ["wood", "fire", "earth", "metal", "water"];
const TEXT = r => [r.item_name, r.why, ...r.deep_points, r.time_hint, ...r.actions, ...r.question_hooks];

test("E1 308 new rows (154 EN + 154 ZH); the 18656 rows of main byte-identical", () => {
  assert.equal(NEW.length, 308); assert.equal(LANG("en").length, 154); assert.equal(LANG("zh").length, 154);
  assert.equal(pin(LANG("en")), "XA9igMxovd5QrZ6cHqKCxH"); assert.equal(pin(LANG("zh")), "vbyWUT4mL7TylwO18FX6Sg");
  assert.equal(OLD.length, 18656); assert.equal(pin(OLD), "E1vzEd-gtV563uJ51AQqv3", "main's rows as they were (bazi th included)");
  assert.deepEqual([...new Set(NEW.map(([, k]) => k.orientation))], ["na"]);
  const want = [...Array(10).keys()].map(i => "dm." + i).concat(["str.strong", "str.balanced", "str.weak"], EL.map(e => "el.hi." + e),
    EL.map(e => "el.lo." + e), ["luck.peer", "luck.output", "luck.wealth", "luck.officer", "luck.resource"], G10.map(g => "god." + g));
  for (const lang of ["en", "zh"]) {
    const by = {}, items = {};
    for (const [, k] of LANG(lang)) { by[k.area] = (by[k.area] || 0) + 1; (items[k.item_id] = items[k.item_id] || []).push(k.area); }
    assert.deepEqual(by, { overview: 38, love: 21, work: 33, money: 17, wellbeing: 17, family: 13, study: 15 }, lang);
    assert.deepEqual(Object.keys(items).sort(), want.slice().sort(), lang);
    for (let i = 0; i < 10; i++) assert.equal(items["dm." + i].length, 7, lang + " dm." + i + " has all 7 areas");
    for (const id of Object.keys(items).filter(x => !x.startsWith("dm."))) assert.equal(items[id].length, 3, lang + " " + id);
  }
  const th = new Set(ROWS.filter(([, k]) => k.system === "bazi" && k.lang === "th").map(([r]) => r.row_id));
  for (const [r, k] of NEW) {
    assert.equal(r.row_id, "bazi." + k.item_id + "." + k.area + ".na." + k.lang); assert.equal(r.status, "draft", r.row_id);
    assert.ok(th.has("bazi." + k.item_id + "." + k.area + ".na"), r.row_id + " has its Thai twin");
  }
});

test("E2 own script: ZH text without Latin letters, EN text without Thai or Han; the EN god.QS heading passes the page filter", () => {
  for (const [r, k] of NEW) {
    assert.equal(typeof r.item_name, "string", r.row_id); assert.ok(r.item_name.trim(), r.row_id);
    for (const t of TEXT(r)) {
      assert.equal(typeof t, "string", r.row_id); assert.ok(t.trim(), r.row_id);
      if (k.lang === "zh") assert.doesNotMatch(t, /[A-Za-z]/, r.row_id + " (zh: no Latin letter)");
      if (k.lang === "en") assert.doesNotMatch(t, /[\u0E00-\u0E7F\u3400-\u4DBF\u4E00-\u9FFF]/, r.row_id + " (en: no Thai or Han)");
    }
    assert.match(r.item_th, /[\u0E00-\u0E7F]/, r.row_id + " item_th is the Thai label");
  }
  for (const [r] of LANG("en").filter(([, k]) => k.item_id === "god.QS")) assert.equal(r.item_name, "Ten Gods: Pressure Star (Qi Sha)");
  assert.equal(ROWS.filter(([r, k]) => k.system === "bazi" && /Killings/.test(r.item_name || "")).length, 0);
});

test("E3 no bazi row rejected; the 26 rejects and the 125 gaps of main unchanged; importer unchanged; the 308 rows pass --strict", () => {
  const rej = MAN.import.rejected;
  assert.equal(rej.length, 26);
  assert.equal(rej.filter(x => /^bazi\./.test(x.row_id)).length, 0);
  assert.equal(short(rej.map(x => x.row_id + " " + x.rules.join(",")).join("\n")), "cWi79964Nigkc521pvNsSk");
  assert.equal(MAN.import.missing.length, 125);
  assert.equal(MAN.import.missing.filter(k => /^bazi\./.test(k)).length, 0, "no coverage gap for bazi");
  const have = new Set(ROWS.map(([r]) => r.row_id));
  for (const x of rej) assert.ok(!have.has(x.row_id), x.row_id);
  assert.equal(sha(fs.readFileSync(TOOL)), "bd21784505be645acf0a895d175f4334791b2d9154d2f47a6d45f9740d9a26f0", "importer unchanged since lane C");
  const rows = NEW.map(([r, k]) => ({ ...k, ...r }));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "deep-bazi-enzh-"));
  try {
    fs.writeFileSync(path.join(dir, "deep.jsonl"), rows.map(r => JSON.stringify(r)).join("\n") + "\n");
    const o = spawnSync(process.execPath, [TOOL, "--in", dir, "--strict", "--json"], { encoding: "utf8", timeout: 240000, maxBuffer: 1 << 26 });
    const rep = JSON.parse(o.stdout);
    assert.deepEqual(rep.errors, []);
    assert.equal(rep.accepted, 308); assert.equal(rep.rejectedRows, 0); assert.equal(rep.missing, 0);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  for (const r of rows) assert.doesNotMatch(r.item_name || "", /\bline\s*\d/i, r.row_id);
});

test("E4 manifest / index follow the files; within 36 MiB", () => {
  let total = 0;
  for (const [s, S] of Object.entries(MAN.systems)) for (const [l, L] of Object.entries(S.langs)) for (const [a, f] of Object.entries(L.files)) {
    const b = fs.readFileSync(path.join(DEEP, f.path));
    total += b.length;
    assert.deepEqual([f.bytes, f.sha256], [b.length, sha(b)], f.path);
    assert.equal(INDEX.files[s][l][a], f.path + "?v=" + sha(b).slice(0, 12));
  }
  assert.deepEqual(Object.keys(MAN.systems.bazi.langs), ["th", "en", "zh"]);
  const bytes = l => Object.values(MAN.systems.bazi.langs[l].files).reduce((n, f) => n + f.bytes, 0);
  assert.deepEqual([bytes("th"), bytes("en"), bytes("zh")], [334617, 182175, 162711]);
  for (const l of ["th", "en", "zh"]) assert.equal(MAN.systems.bazi.langs[l].rows, 154, l);
  assert.equal(MAN.totals.rows, 18964); assert.equal(MAN.totals.bytes, total); assert.equal(total, 33077409);
  assert.equal(total - 32725039, 352370, "the bazi EN + ZH files, 182,040 + 162,510 bytes");
  const all = total + ["index.json", "manifest.json"].reduce((n, f) => n + fs.statSync(path.join(DEEP, f)).size, 0);
  assert.equal(all, 33200754); assert.ok(all <= 36 * 1024 * 1024); assert.equal(36 * 1024 * 1024 - all, 4547982);
});
