"use strict";
// tests/unit/deep-s48-1221.test.js — slot S48, owner entries 192 (Codex content ready: fix8, fixlang2, fixlang3) + 193 (parked 166
// closed: the love area stays for non-couple compat, no code change), on main 6aa158cd.
// Written and locked BEFORE the data (~/LENSIQ-field/evals/deep-s48-1221/, evals-locks/deep-s48-1221.sha256). No row text in this file.
// The importer and every rule are unchanged (EN / ZH R07 table, R08 / R09, --strict, 17 MiB cap, no precache). The import: the S47
// input (rebuilt from main: the committed rows + the rejected rows as last submitted; reproduces main byte for byte) with one
// --replace folder merged by precedence fixlang3 > fixlang2 (> fixlang, already in the base); fix8 rows whose row_id the base holds
// replace it, the other fix8 rows (new compatn CAT.* ids) are added to the input:
//   node tools/deep-import.mjs --in X/in --replace X/rep --strict --partial --out deep --rejects-tsv ux/deep-rejects-batch15.tsv
// Mechanical id fixes in the merge (reported, no text touched): fixlang3 repeats 3 row ids (the last version is kept); the fixlang3
// row face.chin.broad.family.na.en carries item_id "face.chin.broad" (the item id is "chin.broad"); 12 fixlang2 ZH rows use the old
// lang ids that S44b re-id'd (area social -> the item's own area; chin wide / narrow -> broad / pointed).
//   T1 counts per system x language and compatn; rejects per system x language and by rule; missing keys; the EN / ZH id set
//   T2 no ZH row has the persona name or the polite "you" in any text (ZH addresses with the plain form only); EN question hooks:
//      first-person / second-person counts pinned (as far as mechanically testable)
//   T3 compatn: CAT.money / CAT.work rows present (CAT.money overview still refused, R08); no CAT.<plain category> id committed;
//      fortune-deep reaches CAT.money / CAT.work exactly
//   T4 headings through the real FortuneAI filters (the page's own test for item_name): the Death card and short life line EN headings
//      are accepted; the only refused headings left are the 14 ZH Death card rows (no ZH title delivered; reported for Codex)
//   T5 size within 17 MiB and the per-file caps; per-system digests (Thai files unchanged)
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
const DP = require(path.join(ROOT, "fortune-deep.js"));
const ALL = ["tarot", "birthday", "zodiac", "palm", "face", "astro", "compat", "iching", "pet", "taksa", "lek7", "dream", "luckycolor", "lifegraph",
  "planner", "numbers", "compatn"];
const FIVE = ["tarot", "birthday", "zodiac", "palm", "face"];
const AREAS = ["overview", "love", "work", "money", "wellbeing", "family", "study"];
const json = rel => JSON.parse(fs.readFileSync(path.join(DEEP, rel), "utf8"));
const INDEX = json("index.json"), MAN = json("manifest.json");
const ROWS = [];
for (const [system, L] of Object.entries(INDEX.files)) for (const [lang, A] of Object.entries(L)) for (const [area, f] of Object.entries(A)) {
  const j = json(f.replace(/\?.*$/, ""));
  for (const [id, o] of Object.entries(j.items)) for (const [ori, r] of Object.entries(o)) ROWS.push({ system, item_id: id, area, orientation: ori, lang, ...r });
}
const textsOf = r => [r.why, ...r.deep_points, r.time_hint, ...r.actions, ...r.question_hooks, r.item_name || "", r.item_th || ""];

test("T1 counts per system x language and compatn; rejects per system x language and by rule; missing; the EN / ZH id set", () => {
  assert.deepEqual(Object.keys(INDEX.files), ALL);
  const c = (s, l) => ROWS.filter(r => r.system === s && r.lang === l).length;
  assert.deepEqual(ALL.map(s => c(s, "th")), [1092, 56, 84, 267, 348, 207, 147, 210, 153, 384, 63, 324, 99, 96, 252, 624, 142]);
  assert.deepEqual(FIVE.map(s => [c(s, "en"), c(s, "zh")]), [[1091, 1088], [56, 55], [84, 84], [267, 267], [348, 348]]);
  assert.equal(ROWS.length, 8236); assert.equal(MAN.totals.rows, 8236);
  const rej = MAN.import.rejected, per = {}, by = {};
  assert.equal(rej.length, 32);
  for (const x of rej) {
    const m = /\.(en|zh)$/.exec(x.row_id), k = x.row_id.split(".")[0] + "." + (m ? m[1] : "th");
    per[k] = (per[k] || 0) + 1;
    for (const r of x.rules) by[r] = (by[r] || 0) + 1;
  }
  assert.deepEqual(per, { "tarot.en": 1, "tarot.zh": 4, "birthday.zh": 1, "compatn.th": 26 });
  assert.deepEqual(by, { "R08-unsafe": 11, "R07-why": 1, "R02-item": 15, "R12-dup-exact": 21, "R02-ambiguous": 6 });
  assert.ok(rej.filter(x => /\.(en|zh)$/.test(x.row_id)).every(x => x.rules.every(r => /^R0[78]-/.test(r))), "EN / ZH: R07 / R08 only");
  const have = new Set(ROWS.map(r => r.row_id));
  for (const x of rej) assert.ok(!have.has(x.row_id), "rejected and absent: " + x.row_id);
  assert.equal(MAN.import.missing.length, 50);
  assert.equal(MAN.import.missing.filter(x => x.startsWith("compatn.")).length, 5);
  const ids = ROWS.filter(r => r.lang !== "th").map(r => r.row_id).sort();
  assert.equal(ids.length, 3688);
  assert.equal(crypto.createHash("sha256").update(ids.join("\n")).digest("base64url").slice(0, 22), "uBJsa26xFtx-_Q_I-cyRVl");
});

test("T2 ZH: no persona name, no polite you; EN hooks: first-person / second-person counts", () => {
  const zh = ROWS.filter(r => r.lang === "zh");
  assert.equal(zh.length, 1842);
  for (const r of zh) for (const t of textsOf(r)) {
    assert.doesNotMatch(t, /\u80e1\u5927\u5e08/, r.row_id + ": persona name");
    assert.doesNotMatch(t, /\u60a8/, r.row_id + ": polite you");
  }
  const FIRST = /\b(I|I'm|I've|I'd|I'll|my|me|myself|mine)\b/, SECOND = /\b(you|your|you're|yourself|yours)\b/i;
  const hooks = ROWS.filter(r => r.lang === "en").flatMap(r => r.question_hooks);
  assert.equal(hooks.length, 3692);
  assert.equal(hooks.filter(h => FIRST.test(h)).length, 3224, "first-person EN hooks");
  assert.equal(hooks.filter(h => SECOND.test(h)).length, 34, "EN hooks that still say you / your");
  for (const s of ["birthday"]) {
    const b = ROWS.filter(r => r.lang === "en" && r.system === s).flatMap(r => r.question_hooks);
    assert.ok(b.filter(h => FIRST.test(h)).length >= b.length - 6, s + ": the rewritten EN hooks are first person");
  }
});

test("T3 compatn: CAT.money / CAT.work rows present; no CAT.<plain category> id; fortune-deep reaches them exactly", async () => {
  const cn = ROWS.filter(r => r.system === "compatn");
  assert.equal(cn.length, 142);
  const areas = id => cn.filter(r => r.item_id === id).map(r => r.area).sort();
  assert.deepEqual(areas("CAT.money"), ["family", "money"], "CAT.money overview still refused (R08)");
  assert.deepEqual(areas("CAT.work"), ["overview", "study", "work"]);
  for (const id of ["money", "work"]) assert.deepEqual(areas(id), [], "the bare ambiguous id never");
  assert.deepEqual(cn.filter(r => /^CAT\./.test(r.item_id) && !/^CAT\.(money|work)$/.test(r.item_id)).map(r => r.row_id), []);
  const kb = (await D()).loadKB();
  for (const r of cn) assert.ok(kb.compatn.index.has(r.item_id), r.row_id);
  const file = a => { const f = DP.fileOf(INDEX, "compatn", "th", a); return f ? json(f.replace(/\?.*$/, "")) : null; };
  for (const [id, a] of [["CAT.money", "money"], ["CAT.work", "work"], ["CAT.work", "overview"]]) {
    const K = DP.keysOf({ domain: "compatn", topic: a, items: [{ id, label: "", strength: 1 }] });
    const got = DP.rowsFor(file(a), K.keys, () => true, true);
    assert.equal(got.length, 1, id + " " + a); assert.equal(got[0].item, id, id + " " + a + ": the exact row");
  }
  assert.deepEqual(AREAS.filter(a => file(a)), AREAS, "compatn has a file per area");
});

test("T4 headings through the real FortuneAI filters: Death card / short life line EN accepted; only the ZH Death card refused", async () => {
  const F = (await D()).loadKB().filters, ok = t => !F.hardLimit(t) && F.isSafe(t);
  const refused = {};
  for (const r of ROWS.filter(x => x.lang !== "th" && typeof x.item_name === "string")) {
    if (!ok(r.item_name)) { const k = r.system + "." + r.lang + "." + r.item_id; refused[k] = (refused[k] || 0) + 1; }
  }
  assert.deepEqual(refused, { "tarot.zh.m13": 14 }, "the ZH Death card title was not delivered (reported)");
  for (const [s, id] of [["tarot", "m13"], ["palm", "life.short"]]) {
    const en = ROWS.filter(r => r.system === s && r.item_id === id && r.lang === "en");
    assert.ok(en.length > 0, s + " " + id);
    for (const r of en) assert.ok(r.item_name.trim() && ok(r.item_name), r.row_id + ": the heading is drawn");
  }
});

test("T5 size within 17 MiB and the per-file caps; per-system digests, Thai files unchanged", () => {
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
    for (const l of Object.keys(L).sort()) if (!langs || langs.includes(l)) for (const a of Object.keys(L[l]).sort()) {
      const p = L[l][a].replace(/\?.*$/, "");
      h.update(p + "\0");
      h.update(fs.readFileSync(path.join(DEEP, p)));
    }
    return h.digest("base64url").slice(0, 22);
  };
  assert.deepEqual(Object.fromEntries(FIVE.map(s => [s, digest(s, ["th"])])), { tarot: "ZdtTG7r4xDN0gSUJxEYxV2", birthday: "LmsFNjdUjH90twi2hDlrGJ",
    zodiac: "ItAhicse1ASoUw_YAByIlY", palm: "YkCsw7CBsK8tGRxMl8A7Zl", face: "WEKrb6_SkoKklNrXcQi9Hy" }, "Thai unchanged");
  assert.deepEqual(Object.fromEntries(ALL.map(s => [s, digest(s)])), { tarot: "swRBkPgBS04S5fmUWmOQFR", birthday: "Fh3J7vVuPtAt8S5zauxEnY",
    zodiac: "AXSgFjUGCSQEALL3k-A6z8", palm: "_VwjMTZZcM_cYXb2zEhMWH", face: "GcAzy5EmXoKIGgiaE5i5ik", astro: "sGXUzQAIxuRbBR8IAjS4ut",
    compat: "DbbXRFYFBL0elNvBX0ODZ4", iching: "qP-Z3sT0TR6D9UnRQ7rOG3", pet: "lcL-s5PXc8ylVE6RRkupgv", taksa: "Stvg4416nc6vGBArbf2KBT",
    lek7: "g0nkYjcghN6QTZFuSZAq3u", dream: "SoxMHYZgoodx83j97TPIgu", luckycolor: "lmyBJIaG7nwbblGNz5dMOe", lifegraph: "g_C-HPx2w_n5NVfiU3s9lm",
    planner: "jHXmqsg9qvxeQZWfx0SzwA", numbers: "AD52wsYqHfaljEzm-ulZCl", compatn: "T22hHPXNCs9t1SwozbqdRH" });
});
