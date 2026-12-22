"use strict";
// tests/unit/deep-fengshui-s55-1222.test.js — slot S55 (Fable note S54-A), on branch integ-deep-s54-1222 7026c6db: the ids that
// FSCore.buildFacts really names reach rows in deep/fengshui/th/*.json (the deep block looks rows up by the exact fact id). NEW
// unit file, written and locked (~/LENSIQ-field/evals/deep-fengshui-s55-1222/, evals-locks/deep-fengshui-s55-1222.sha256) before
// any product change. The e2e half is tests/e2e/contrast-layout-s55-1222.e2e.mjs. No row text in this file.
//   U1 a few real readings (the e2e's own input: born 15 Jun 2533 BE, both formulas; door / desk / bed recorded; rooms on the plan)
//      on fixed dates: every fact id (photo.* left out: owner entry 198 keeps photo rows out; the three known gaps of U2 skipped)
//      has a row in overview.json and in at least one other area
//   U2 the whole space the page can produce (dates over nine years, so every year star; solar years 1950-1958 x both formulas,
//      so every kua; every facing x every room x every plan cell; door / desk / bed in every direction; and no kua at all): every
//      id has a row in at least one area, except at most the three ids found without any row on 7026c6db (room.work.C.s9,
//      room.kitchen.N.s1, room.kitchen.N.s2; reported to the coordinator). A new gap fails; filling these passes.
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const ROOT = path.join(__dirname, "..", "..");
const FS = require(path.join(ROOT, "fengshui.js"));
const KB = require(path.join(ROOT, "fengshui-kb.js"));
const AREAS = ["overview", "love", "work", "money", "wellbeing", "family", "study"];
const ITEMS = Object.fromEntries(AREAS.map(a => [a, require(path.join(ROOT, "deep", "fengshui", "th", a + ".json")).items]));
const KNOWN_GAPS = ["room.work.C.s9", "room.kitchen.N.s1", "room.kitchen.N.s2"];
const areasOf = id => AREAS.filter(a => ITEMS[a] && Object.prototype.hasOwnProperty.call(ITEMS[a], id));

/** the facts the page builds (fengshui.js collect()): kua, recorded directions, rooms on the plan, no photos */
function facts(now, K, facing, recorded, cells) {
  const mi = FS.monthInfo(now.getFullYear(), now.getMonth() + 1, now.getDate()), chart = FS.flyChart(mi.yearCenter), rooms = [];
  if (facing) FS.planSectors(facing).forEach((d, i) => (cells[i] || []).forEach(r => rooms.push({ room: r, advice: FS.sectorAdvice(d, chart[d], [r], K && K.kua) })));
  return FS.buildFacts({ kua: K, recorded, recordedDeg: {}, rooms, photos: [], topic: "overall", now });
}
const ids = f => f.items.map(it => it.id).filter(id => !/^photo\./.test(id));

test("U1 real readings: every fact id has a row in overview and in at least one other area", () => {
  const bad = [];
  for (const when of [new Date(2026, 11, 22), new Date(2027, 2, 10), new Date(2027, 7, 1)]) for (const formula of ["yang", "yin"]) {
    const K = FS.kua(1990, formula); // born 15 Jun 2533 BE = 1990 CE (after lichun)
    const cells = [["bed"], [], [], [], ["work"], [], [], ["kitchen"], []];
    const f = facts(when, K, "N", { door: "N", desk: "E", bed: "SW" }, cells);
    const list = ids(f);
    for (const pre of ["year.", "month.", "kua.", "dir.", "rec.", "room."]) {
      assert.ok(list.some(id => id.startsWith(pre)), "the reading names a " + pre + "* item: " + list.join(" "));
    }
    for (const id of list) {
      const a = areasOf(id);
      if (KNOWN_GAPS.includes(id)) continue;
      if (!a.includes("overview") || a.length < 2) bad.push(when.toISOString().slice(0, 10) + " " + formula + " " + id + " [" + a.join(",") + "]");
    }
  }
  assert.deepEqual(bad, []);
});

test("U2 every id the page can produce has rows, except at most the three known gaps", () => {
  const all = new Set();
  for (let y = 2026; y <= 2034; y++) for (const m of [1, 4, 7, 10]) {
    const now = new Date(y, m - 1, 15);
    for (let sy = 1950; sy <= 1958; sy++) for (const formula of ["yang", "yin"]) {
      const K = FS.kua(sy, formula);
      FS.DIRS.forEach((facing, fi) => {
        const cells = Array.from({ length: 9 }, () => KB.roomOrder.slice());
        const rec = { door: facing, desk: FS.DIRS[(fi + 3) % 8], bed: FS.DIRS[(fi + 5) % 8] };
        ids(facts(now, K, facing, rec, cells)).forEach(id => all.add(id));
        ids(facts(now, null, "", {}, [])).forEach(id => all.add(id));
      });
      for (const k of ["door", "desk", "bed"]) for (const d of FS.DIRS) ids(facts(now, K, "", { [k]: d }, [])).forEach(id => all.add(id));
    }
  }
  assert.ok(all.size > 400, "ids enumerated: " + all.size);
  const missing = [...all].filter(id => !areasOf(id).length).sort();
  assert.deepEqual(missing.filter(id => !KNOWN_GAPS.includes(id)), [], "ids without any row (new gaps)");
});
