"use strict";
// tests/unit/deep-s46-1220.test.js — slot S46, owner entry 190 (Codex fixlang: 343 EN / ZH rows rewritten for R08 / R09), on main 0b99931f.
// Written and locked BEFORE the import (~/LENSIQ-field/evals/deep-s46-1220/, evals-locks/deep-s46-1220.sha256). No row text in this file.
// The importer and every rule are unchanged (the owner-approved EN / ZH R07 table of S44b / S44c stays as is); --strict --partial.
// The import: the S44c input (S45 Thai rows + the S44b EN / ZH lang files) with content/deep/fixlang/r08-*.jsonl as --replace:
//   node tools/deep-import.mjs --in X/in --replace X/fixlang --strict --partial --out deep --rejects-tsv ux/deep-rejects-batch13.tsv
//   341 rows replace their rejected originals; 2 fixlang row ids name no base row (R04-replace-orphan, not imported); a rewritten
//   row that still fails a rule stays rejected, as do the 6 rejected rows fixlang does not cover.
//   T1 counts per system x language (Thai unchanged), rejects per system x language and by rule, the committed EN / ZH id set
//   T2 every committed EN / ZH row clean under R07 / R08 / R09 / R13 / R14; no rejected id committed
//   T3 size within 17 MiB and the per-file caps; per-system digests (Thai files unchanged)
// RE-LOCK relock1 (2026-12-21, slot S47 deep-s47-1221 on main ec17c422, OWNER APPROVED owner entry 191 (2026-12-21): new system compatn,
//   relation-neutral pair rows, Thai only; ~/LENSIQ-field/evals/deep-s46-1220/relock1/): ALL + compatn (17, last); T1 Thai counts + compatn 136 (the
//   16 and EN / ZH unchanged), rows 7953 -> 8089, rejected 149 -> 160: the 149 EN / ZH rejects exactly as before (per system x language, by rule, the
//   2 orphans) + 11 Thai compatn rows (R02-ambiguous / R07 / R08 only), missing 184 -> 195, the EN / ZH id-set digest unchanged. Equal or stricter.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");
const crypto = require("node:crypto");
const { pathToFileURL } = require("node:url");

const ROOT = path.join(__dirname, "..", "..");
const DEEP = path.join(ROOT, "deep");
const D = () => import(pathToFileURL(path.join(ROOT, "tools", "deep-import.mjs")).href);
const ALL = ["tarot", "birthday", "zodiac", "palm", "face", "astro", "compat", "iching", "pet", "taksa", "lek7", "dream", "luckycolor", "lifegraph",
  "planner", "numbers", "compatn"]; // relock1 (S47, owner entry 191)
const FIVE = ["tarot", "birthday", "zodiac", "palm", "face"];
const json = rel => JSON.parse(fs.readFileSync(path.join(DEEP, rel), "utf8"));
const INDEX = json("index.json"), MAN = json("manifest.json");
const ROWS = [];
for (const [system, L] of Object.entries(INDEX.files)) for (const [lang, A] of Object.entries(L)) for (const [area, f] of Object.entries(A)) {
  const j = json(f.replace(/\?.*$/, ""));
  for (const [id, o] of Object.entries(j.items)) for (const [ori, r] of Object.entries(o)) ROWS.push({ system, item_id: id, area, orientation: ori, lang, ...r });
}
const textsOf = r => [["why", r.why], ...r.deep_points.map(t => ["deep", t]), ["time", r.time_hint], ...r.actions.map(t => ["action", t]),
  ...r.question_hooks.map(t => ["hook", t])];

test("T1 counts per system x language; rejects per system x language and by rule; the committed EN / ZH id set", () => {
  assert.deepEqual(Object.keys(INDEX.files), ALL);
  const c = (s, l) => ROWS.filter(r => r.system === s && r.lang === l).length;
  assert.deepEqual(ALL.map(s => c(s, "th")), [1092, 56, 84, 267, 348, 207, 147, 210, 153, 384, 63, 324, 99, 96, 252, 624, 136]); // relock1: + compatn
  assert.deepEqual(FIVE.map(s => [c(s, "en"), c(s, "zh")]), [[1016, 1087], [51, 56], [74, 84], [238, 266], [327, 348]]);
  assert.equal(ROWS.length, 8089); // relock1
  assert.equal(MAN.totals.rows, 8089);
  assert.equal(MAN.import.rejected.length, 160); // relock1: + 11 Thai compatn rows
  const cn = MAN.import.rejected.filter(x => /^compatn\..*\.na$/.test(x.row_id));
  assert.equal(cn.length, 11); assert.ok(cn.every(x => x.rules.every(r => /^(R0[78]-|R02-ambiguous$)/.test(r))), "relock1: compatn rejects");
  const rej = MAN.import.rejected.filter(x => !cn.includes(x)), per = {}, by = {};
  assert.equal(rej.length, 149);
  for (const x of rej) {
    const m = /^([a-z]+)\..*\.(en|zh)$/.exec(x.row_id);
    assert.ok(m, "only EN / ZH rows rejected");
    per[m[1] + "." + m[2]] = (per[m[1] + "." + m[2]] || 0) + 1;
    for (const r of x.rules) { assert.match(r, /^(R04-replace-orphan|R07-|R08-|R09-)/, x.row_id); by[r] = (by[r] || 0) + 1; }
  }
  assert.deepEqual(per, { "tarot.en": 76, "tarot.zh": 5, "birthday.en": 5, "zodiac.en": 10, "palm.en": 30, "palm.zh": 1, "face.en": 22 });
  assert.deepEqual(by, { "R04-replace-orphan": 2, "R08-unsafe": 132, "R07-deep": 6, "R07-action": 3, "R09-finance": 2, "R09-purchase": 3,
    "R08-hardlimit": 2, "R09-medical": 1 });
  assert.deepEqual(rej.filter(x => x.rules.includes("R04-replace-orphan")).map(x => x.row_id).sort(),
    ["face.chin.wide.family.na.en", "palm.minor.marriage.no.social.na.en"]);
  assert.equal(MAN.import.missing.length, 195); // relock1: + 11 compatn keys
  const ids = ROWS.filter(r => r.lang !== "th").map(r => r.row_id).sort();
  assert.equal(ids.length, 3547);
  assert.equal(crypto.createHash("sha256").update(ids.join("\n")).digest("base64url").slice(0, 22), "BWKCoERFGrKh26EZuvN6vE");
});

test("T2 every committed EN / ZH row is clean under R07 / R08 / R09 / R13 / R14; no rejected id committed", async () => {
  const d = await D(), kb = d.loadKB();
  for (const r of ROWS.filter(x => x.lang !== "th")) {
    const hits = new Set();
    for (const [f, t] of textsOf(r)) for (const x of d.textRules(f, t, r, kb)) if (/^R(07|08|09|13|14)-/.test(x)) hits.add(x);
    for (const [, t] of textsOf(r)) if (d.devNote(t, r.lang)) hits.add("R14-devnote");
    for (const [, t] of textsOf(r)) { if (kb.filters.hardLimit(t)) hits.add("hardLimit"); if (!kb.filters.isSafe(t)) hits.add("isSafe"); }
    assert.deepEqual([...hits], [], r.row_id);
  }
  const have = new Set(ROWS.map(r => r.row_id));
  for (const x of MAN.import.rejected) assert.ok(!have.has(x.row_id), "rejected and absent: " + x.row_id);
});

test("T3 size within 17 MiB and the per-file caps; per-system digests, Thai files unchanged", () => {
  let total = 0;
  for (const p of fs.readdirSync(DEEP, { recursive: true })) {
    const f = path.join(DEEP, p);
    if (!fs.statSync(f).isFile()) continue;
    const b = fs.readFileSync(f);
    total += b.length;
    if (String(p).includes(path.sep)) assert.ok(b.length <= 600 * 1024 && zlib.gzipSync(b, { level: 9 }).length <= 150 * 1024, p);
  }
  assert.ok(total <= 17 * 1024 * 1024, "deep/ total " + total);
  const digest = (s, langs) => {
    const L = INDEX.files[s], h = crypto.createHash("sha256");
    for (const l of Object.keys(L).sort()) if (langs.includes(l)) for (const a of Object.keys(L[l]).sort()) {
      const p = L[l][a].replace(/\?.*$/, "");
      h.update(p + "\0");
      h.update(fs.readFileSync(path.join(DEEP, p)));
    }
    return h.digest("base64url").slice(0, 22);
  };
  assert.deepEqual(Object.fromEntries(FIVE.map(s => [s, digest(s, ["th"])])), { tarot: "ZdtTG7r4xDN0gSUJxEYxV2", birthday: "LmsFNjdUjH90twi2hDlrGJ",
    zodiac: "ItAhicse1ASoUw_YAByIlY", palm: "YkCsw7CBsK8tGRxMl8A7Zl", face: "WEKrb6_SkoKklNrXcQi9Hy" }, "Thai unchanged");
  assert.deepEqual(Object.fromEntries(FIVE.map(s => [s, digest(s, ["th", "en", "zh"])])), { tarot: "SGUNRLUQF7fV3CNR3d22Gx", birthday: "IE7Da1dDVW6fhmGPuOMnWE",
    zodiac: "Nec2BwxLRnxy4NiVS5aZdL", palm: "0vOja3zIRy498KmkNqkIxp", face: "Wso3TR4P1NZH8RDUOYjJrJ" });
});
