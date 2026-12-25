"use strict";
// tests/unit/deep-s42g-1218.test.js — slot S42g, owner entries 173 / 174: tools/deep-import.mjs learns the six systems of deep
// content batch 4 (astro, compat, iching, pet, taksa, lek7). Written and locked BEFORE the importer change
// (~/LENSIQ-field/evals/deep-s42g-1218/, evals-locks/deep-s42g-1218.sha256). Unit tests only, synthetic rows only: no row text
// of the Codex batch is in this file. The S42a-S42f tests stay as locked; nothing here loosens them (R01-R14, --strict).
//   K1 the systems: the five old systems keep their entries (orientations, dates rule, coverage) and their order; the six new
//      ones follow, orientation "na", coverage "overview" + 2 other areas of the 7 per item (as delivered, like palm / face)
//   K2 item ids come from the repo's own KBs (astro-kb.js, compat-kb.js, iching-kb.js, lensiq-pet-kb.js + the pet draw cards,
//      lifecal-kb.js): counts and shapes per system; an id that the KBs list twice in one system (pet brown / round / dog) or
//      that is named like an area (compat work / money) is ambiguous and never a valid id (R02-ambiguous); lek7 ids are
//      l7.<house 0-6>.<favourable|caution|neutral>; the old systems' ids are unchanged
//   K3 a complete synthetic set of each new system passes --strict with no error and no coverage gap; a missing overview or a
//      missing other area is named like palm / face (<system>.<id>.overview... / .any2...)
//   K4 id / orientation / area / item_th guards for the new systems: bad lek7 shapes and unknown ids are R02-item, ambiguous ids
//      R02-ambiguous, a tarot orientation R03-orient, an area outside the 7 R03-area, no item_th under --strict R02-item_th
//   K5 adding the new systems changes nothing for the old ones: old rows validated alone or with new-system rows give the same
//      errors, the same accepted rows and byte-identical files of the old systems
//   K6 the quality rules are not loosened: limits, near / KB thresholds and lexicon rules as before; a dev note (R14), a
//      certainty word (R09), a foreign script under --strict (R13) and a month name in a system without dates (R11) are
//      rejected in new-system rows too
//   K7 shipping shape: a build of new-system rows gives only <system>/<lang>/<area>.json + index.json + manifest.json;
//      fortune-deep.js draws nothing for the new systems even when an index names them, and the old systems are unchanged
//   K8 the reject list (--rejects-tsv) gives R02-ambiguous its own Thai reason and never row text
// RE-LOCK relock2 (2026-12-19, slot S42i deep-s42i-1219, OWNER-APPROVED: owner inbox entries 176 / 181, "wire the systems with the S42b pattern";
//   ~/LENSIQ-field/evals/deep-s42g-1218/relock2/): K7 astro / iching / taksa / lek7 resolve to exactly the file the built index names (were null);
//   compat / pet still nothing; the other systems unchanged.
// RE-LOCK relock4 (2026-12-19, slot S42o deep-s42o-1219, OWNER-APPROVED: owner inbox entry 183, phase 2: compat and pet wired through
//   their pages' adapters; ~/LENSIQ-field/evals/deep-s42g-1218/relock4/): K7 compat / pet resolve to exactly the file the built index
//   names (were null), like astro / iching / taksa / lek7; the other systems unchanged. Equal or stricter.
// RE-LOCK relock5 (2026-12-21, slot S47 deep-s47-1221 on main ec17c422, OWNER APPROVED owner entry 191 (2026-12-21): new system compatn,
//   relation-neutral pair rows, Thai only; ~/LENSIQ-field/evals/deep-s42g-1218/relock5/): K1 compatn follows batch 5 in SYSTEMS / COVER (orientation
//   na, no dates, overview + 2, like compat). Equal or stricter.
// RE-LOCK relock6 (2026-12-22, slot S54 deep-s54-1222 on main c7a87d05, OWNER APPROVED owner entry 198 (parked 172, 2026-12-22): feng shui deep
//   system 18, Thai only; caps: feng shui files 1.5 MB / 250 KiB gzip, others unchanged, total 32 MiB; ~/LENSIQ-field/evals/deep-s42g-1218/relock6/):
//   K1 the importer SYSTEMS / COVER keys end with fengshui after compatn (eighteen systems); the fengshui entries are asserted in deep-s54-1222 T3.
//   No other assert changed.
// RE-LOCK relock7 (2026-12-26, lane C deep-bazi-th-1226, branch integ-deep-bazi-th-1226 on main 13ada87e, owner inbox 216;
//   ~/LENSIQ-field/evals/deep-s42g-1218/relock7/):
//   the pinned system lists, counts, row totals, digests and importer sha follow the import of the 154 Thai BaZi rows (system 19, Thai only): rows 18502
//   -> 18656, rows bytes 32336759 -> 32669791 (deep/ files 32789188 bytes, cap 33554432 unchanged); every row of main byte-identical; the importer changed
//   only by the bazi entries (sha 8d547db1 -> bd217845). Exact values stay exact values; no regex, cap or rule changed; nothing loosened. The change
//   itself is locked in tests/unit/deep-bazi-th-1226.test.js. No row text.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { pathToFileURL } = require("node:url");

const ROOT = path.join(__dirname, "..", "..");
const TOOL = path.join(ROOT, "tools", "deep-import.mjs");
const D = () => import(pathToFileURL(TOOL).href);
const DP = require(path.join(ROOT, "fortune-deep.js"));
const AREAS = ["overview", "love", "work", "money", "wellbeing", "family", "study"];
const OLD = ["tarot", "birthday", "zodiac", "palm", "face"];
const NEW = ["astro", "compat", "iching", "pet", "taksa", "lek7"];

/* ---------------- synthetic rows (benign Thai word salad, deterministic) ---------------- */
const WORDS = ("วางแผน ทบทวน จังหวะ ความตั้งใจ บันทึก สังเกต เป้าหมาย เพื่อนร่วมทาง มุมมอง ข้อตกลง เวลาว่าง สมาธิ หนังสือ บทสนทนา " +
  "ความชัดเจน คำถาม รายการ ลำดับ เรียบง่าย สม่ำเสมอ อบอุ่น เปิดใจ ตารางเวลา ห้องทำงาน แผนสำรอง ความถนัด การฝึก ต้นไม้ ทางเดิน " +
  "ดนตรี ภาพวาด ครอบครัว น้ำใจ รอยยิ้ม กาแฟ ระเบียง สายลม ทะเล ภูเขา ตะเกียง แสงเช้า สมุด ปากกา กระเป๋า จักรยาน สวนหลังบ้าน " +
  "ขนมปัง ผ้าห่ม หน้าต่าง ประตูไม้ ก้อนเมฆ ดวงดาว นาฬิกา บ้านเกิด ชุมชน ห้องสมุด ลานกว้าง ตลาดเช้า สะพาน เรือใบ หมอนอิง").split(" ");
function rng(seed) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return () => { h = (h + 0x6d2b79f5) >>> 0; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function salad(seed, min) {
  const r = rng(seed), out = [];
  while ([...out.join(" ")].length < min) out.push(WORDS[Math.floor(r() * WORDS.length)]);
  return out.join(" ");
}
function row(system, item, area, orientation = "na") {
  const base = [system, item, area, orientation].join("."), s = base + "|th|";
  return {
    system, item_id: item, item_th: "รายการทดสอบ", area, orientation, lang: "th", row_id: base, status: "draft",
    why: salad(s + "why", 60), deep_points: [0, 1, 2, 3].map(i => salad(s + "dp" + i, 70)), time_hint: salad(s + "time", 30),
    actions: [0, 1].map(i => salad(s + "act" + i, 35)), question_hooks: [0, 1].map(i => salad(s + "hook" + i, 25))
  };
}
const OTHER = AREAS.slice(1);
/** overview + two other areas per item, chosen per item like the delivered batch */
const pickSet = (system, ids) => ids.flatMap((id, i) => ["overview", OTHER[i % 6], OTHER[(i + 1 + (i >> 1) % 5) % 6]].map(a => row(system, id, a)));
const birthdaySet = () => [0, 1, 2, 3, 4, 5, 6, 7].flatMap(d => AREAS.map(a => row("birthday", "thai.day." + d, a)));
const wrap = rows => rows.map((r, i) => ({ row: r, file: "syn.jsonl", line: i + 1 }));
const rulesOf = (res, id) => res.errors.filter(e => e.row_id === id).map(e => e.rule);
const nonCoverage = res => res.errors.filter(e => e.rule !== "R05-coverage");
const textsOf = r => [r.why, ...r.deep_points, r.time_hint, ...r.actions, ...r.question_hooks];
const jsonl = rows => rows.map(r => JSON.stringify(r)).join("\n") + "\n";

test("K1 the five old systems keep their entries and order; the six new ones follow with overview + 2 coverage", async () => {
  const d = await D();
  // relock1 (S42l, owner entries 179 / 181): batch 5 follows the eleven
  const B5 = ["dream", "luckycolor", "lifegraph", "planner", "numbers"];
  // relock5 (S47, owner entry 191): compatn follows batch 5, with the entries of compat
  assert.deepEqual(Object.keys(d.SYSTEMS), OLD.concat(NEW, B5, ["compatn", "fengshui", "bazi"])); // relock6 (S54), relock7 (lane C)
  assert.deepEqual(Object.keys(d.COVER), OLD.concat(NEW, B5, ["compatn", "fengshui", "bazi"])); // relock6 (S54), relock7 (lane C)
  assert.deepEqual(d.SYSTEMS.compatn, d.SYSTEMS.compat); assert.deepEqual(d.COVER.compatn, d.COVER.compat);
  assert.deepEqual(d.SYSTEMS.tarot, { orient: ["upright", "reversed"], noDates: true });
  assert.deepEqual(d.SYSTEMS.birthday, { orient: ["na"], noDates: false });
  assert.deepEqual(d.SYSTEMS.zodiac, { orient: ["na"], noDates: false });
  assert.deepEqual(d.SYSTEMS.palm, { orient: ["na"], noDates: true });
  assert.deepEqual(d.SYSTEMS.face, { orient: ["na"], noDates: true });
  for (const s of ["tarot", "birthday", "zodiac"]) assert.deepEqual(d.COVER[s], { required: AREAS, count: 7 }, s);
  for (const s of ["palm", "face"].concat(NEW)) assert.deepEqual(d.COVER[s], { required: ["overview"], count: 3 }, s);
  for (const s of NEW) assert.deepEqual(d.SYSTEMS[s].orient, ["na"], s);
  // systems without a way to compute a time reject month / year names; astro (transits) and taksa (Maha Taksa periods) have one
  assert.deepEqual(NEW.map(s => d.SYSTEMS[s].noDates), [false, true, true, true, false, true]);
  assert.deepEqual(d.AREAS, AREAS);
});

test("K2 item ids come from the repo KBs; ambiguous ids are never valid; lek7 shape; old ids unchanged", async () => {
  const d = await D(), kb = d.loadKB();
  // relock3 (S42m, owner entry 183): compat / pet accept the full key-path forms of their shared ids: compat 47 -> 49, pet 45 -> 51
  assert.deepEqual(NEW.map(s => kb[s].ids.length), [69, 49, 70, 51, 128, 21]);
  for (const s of NEW) {
    assert.equal(new Set(kb[s].ids).size, kb[s].ids.length, s + ": unique");
    for (const id of kb[s].ids) {
      assert.match(id, /^[A-Za-z0-9_.-]{1,48}$/, s + " " + id);
      assert.ok(!AREAS.includes(id), s + " " + id + " is an area name");
      assert.equal(kb[s].index.get(id), kb[s].ids.indexOf(id));
    }
  }
  assert.deepEqual([...kb.compat.ambiguous].sort(), ["money", "work"]);
  assert.deepEqual([...kb.pet.ambiguous].sort(), ["brown", "dog", "round"]);
  // relock3 (S42m, owner entry 183): the bare forms above stay ambiguous; the qualified forms are valid ids
  for (const id of ["CAT.money", "CAT.work"]) assert.ok(kb.compat.index.has(id), id);
  for (const id of ["species.dog", "NAMES.dog", "coat.brown", "eyes.brown", "ears.round", "face.round"]) assert.ok(kb.pet.index.has(id), id);
  for (const s of ["astro", "iching", "taksa", "lek7"]) assert.deepEqual([...kb[s].ambiguous], [], s);
  // astro: 12 signs x sun / moon / ascendant / today's sun, 4 elements, 3 modes, 12 moon houses, sun = moon, Saturn return
  const AK = require(path.join(ROOT, "astro-kb.js"));
  assert.equal(AK.SIGNS.length, 12);
  for (const p of ["sun.", "moon.", "asc.", "day.sun.", "day.house."]) for (let i = 0; i < 12; i++) assert.ok(kb.astro.index.has(p + i), p + i);
  for (const id of ["el.fire", "el.earth", "el.air", "el.water", "mode.cardinal", "mode.fixed", "mode.mutable", "same.sun.moon", "saturn.return"]) {
    assert.ok(kb.astro.index.has(id), id);
  }
  // compat: every pair statement of compat-kb.js S, the categories other than work / money, the methods, couple / team
  const CK = require(path.join(ROOT, "compat-kb.js"));
  for (const id of Object.keys(CK.S).concat(Object.keys(CK.METHOD), ["communication", "values", "daily", "decisions", "longterm", "couple", "team"])) {
    assert.ok(kb.compat.index.has(id), id);
  }
  // iching: hexagrams 1-64 and line.1-6
  for (let i = 1; i <= 64; i++) assert.ok(kb.iching.index.has(String(i)), "hexagram " + i);
  for (let i = 1; i <= 6; i++) assert.ok(kb.iching.index.has("line." + i), "line " + i);
  assert.ok(!kb.iching.index.has("0") && !kb.iching.index.has("65") && !kb.iching.index.has("line.7"));
  // pet: the traits of lensiq-pet-kb.js and the draw cards, without the three ids two groups share
  const PK = require(path.join(ROOT, "lensiq-pet-kb.js"));
  for (const id of ["cat", "black", "tabby", "whitepaws", "spots", "gold", "hazel", "odd", "up", "fold", "long", "square", "large", "cuddly", "rat",
    "pig", "secret"]) assert.ok(kb.pet.index.has(id), id);
  assert.ok(Object.keys(PK.coat).includes("brown") && Object.keys(PK.eyes).includes("brown"), "brown is a coat and an eye colour");
  // taksa: tk.<position>.<planet 1-8> and maha.<planet 1-8>.<position>; lek7: l7.<house 0-6>.<tone>
  for (const id of kb.taksa.ids) assert.match(id, /^(tk\.(boriwan|ayu|det|sri|mula|utsaha|montri|kalakini)\.[1-8]|maha\.[1-8]\.(boriwan|ayu|det|sri|mula|utsaha|montri|kalakini))$/);
  assert.equal(kb.taksa.ids.filter(id => id.startsWith("tk.")).length, 64);
  for (const id of kb.lek7.ids) assert.match(id, /^l7\.[0-6]\.(favourable|caution|neutral)$/);
  // the old systems: ids as the KB files give them (S42a D2), nothing ambiguous added
  const T = require(path.join(ROOT, "tarot-kb.js")), P = require(path.join(ROOT, "palm-kb.js")), F = require(path.join(ROOT, "faceread-kb.js"));
  assert.deepEqual(kb.tarot.ids, T.cards.map(c => c.id));
  assert.deepEqual(kb.birthday.ids, [0, 1, 2, 3, 4, 5, 6, 7].map(i => "thai.day." + i));
  assert.deepEqual(kb.zodiac.ids, Array.from({ length: 12 }, (_, i) => "animal." + i));
  assert.deepEqual(kb.palm.ids, Object.keys(P.interp));
  assert.deepEqual(kb.face.ids, Object.keys(F.interp));
  for (const s of OLD) assert.equal(kb[s].ambiguous, undefined, s);
});

test("K3 a complete synthetic set of each new system passes --strict; gaps are named like palm / face", async () => {
  const d = await D(), kb = d.loadKB();
  for (const system of NEW) {
    const ids = kb[system].ids, rows = pickSet(system, ids);
    const full = d.validate(wrap(rows), { strict: true });
    assert.deepEqual(nonCoverage(full).map(e => e.rule + " " + e.row_id), [], system);
    assert.deepEqual(full.missing, [], system + ": overview + 2 others is complete");
    assert.equal(full.accepted.length, rows.length, system);
    const id = ids[3], mine = rows.filter(r => r.item_id === id);
    let res = d.validate(wrap(rows.filter(r => r !== mine[0])), { strict: true });
    assert.deepEqual(res.missing, [system + "." + id + ".overview.na.th"], system);
    res = d.validate(wrap(rows.filter(r => r !== mine[2])), { strict: true });
    assert.deepEqual(res.missing, [system + "." + id + ".any2.na.th"], system);
  }
});

test("K4 id / orientation / area / item_th guards of the new systems", async () => {
  const d = await D();
  const one = (r, strict = true) => nonCoverage(d.validate(wrap([r]), { strict })).map(e => e.rule);
  for (const bad of ["l7.7.favourable", "l7.0.good", "l7.0", "l7.-1.caution", "l7.0.favourable.x"]) assert.ok(one(row("lek7", bad, "overview")).includes("R02-item"), bad);
  assert.deepEqual(one(row("lek7", "l7.6.neutral", "overview")), []);
  for (const [s, id] of [["iching", "65"], ["iching", "01"], ["astro", "sun.12"], ["taksa", "tk.ayu.9"], ["taksa", "maha.ayu.1"], ["pet", "eyes.dog"],
    ["compat", "constructor"], ["pet", "__proto__"]]) assert.ok(one(row(s, id, "overview")).includes("R02-item"), s + " " + id);
  // relock3 (S42m, owner entry 183): eyes.brown is a valid qualified id now (accepted); eyes.dog, not in the KB, takes its R02-item place
  assert.deepEqual(one(row("pet", "eyes.brown", "overview")), []);
  for (const [s, id] of [["compat", "work"], ["compat", "money"], ["pet", "brown"], ["pet", "round"], ["pet", "dog"]]) {
    const rules = one(row(s, id, "overview"));
    assert.ok(rules.includes("R02-ambiguous") && !rules.includes("R02-item"), s + " " + id + ": " + rules.join(","));
  }
  assert.ok(one(row("astro", "sun.0", "overview", "upright")).includes("R03-orient"));
  assert.ok(one(row("iching", "1", "social")).includes("R03-area"));
  const noTh = row("taksa", "tk.sri.3", "overview");
  delete noTh.item_th;
  assert.ok(one(noTh).includes("R02-item_th"), "strict needs item_th");
  assert.ok(!one(noTh, false).includes("R02-item_th"), "default warns only (S42c G4)");
  // two rows of one key: the later is rejected
  const twin = row("pet", "cat", "overview"), res = d.validate(wrap([twin, { ...twin }]), { strict: true });
  const second = res.errors.filter(e => e.line === 2).map(e => e.rule);
  assert.ok(second.includes("R04-key") && second.includes("R04-row_id"), second.join(","));
  assert.deepEqual(res.errors.filter(e => e.line === 1 && e.rule !== "R05-coverage"), []);
});

test("K5 adding the new systems changes nothing for the old ones", async () => {
  const d = await D(), kb = d.loadKB();
  const old = birthdaySet().concat(pickSet("palm", kb.palm.ids.slice(0, 12)), pickSet("face", kb.face.ids.slice(0, 9)));
  old[3].deep_points[0] += " ดูไฟล์ notes.md"; // one R14 row
  const extra = NEW.flatMap(s => pickSet(s, kb[s].ids.slice(0, 8)));
  extra[5].deep_points[1] += " ดูไฟล์ notes.md";
  const a = d.validate(wrap(old), { strict: true }), b = d.validate(wrap(old.concat(extra)), { strict: true });
  const isOld = e => OLD.includes(String(e.row_id).split(".")[0]);
  assert.deepEqual(b.errors.filter(isOld), a.errors.filter(isOld));
  assert.ok(a.errors.some(e => e.rule === "R14-devnote"));
  const oldAcc = b.accepted.filter(r => OLD.includes(r.system));
  assert.deepEqual(oldAcc, a.accepted);
  const fa = d.build(a.accepted), fb = d.build(b.accepted);
  for (const [p, buf] of fa) if (p !== "index.json" && p !== "manifest.json") assert.ok(buf.equals(fb.get(p)), p);
  assert.ok(b.accepted.length > a.accepted.length);
});

test("K6 the quality rules are not loosened and apply to the new systems", async () => {
  const d = await D();
  assert.deepEqual(d.LIMITS, { why: [40, 200], deep: [40, 220], time: [10, 120], action: [20, 140], hook: [10, 120], row: [0, 1500] });
  assert.equal(d.NEAR, 0.8);
  assert.equal(d.KB_CONTAIN, 30);
  assert.deepEqual(d.LEXICON.map(x => x[0]), ["R09-medical", "R09-finance", "R09-threat", "R09-certainty", "R09-purchase", "R09-legal"]);
  const one = (r, strict = true) => nonCoverage(d.validate(wrap([r]), { strict })).map(e => e.rule);
  for (const s of NEW) {
    const id = d.loadKB()[s].ids[0];
    let r = row(s, id, "overview"); r.actions[0] += " ตาม horoscope-kb.js บรรทัด 9";
    assert.ok(one(r).includes("R14-devnote"), s + " R14");
    r = row(s, id, "overview"); r.deep_points[2] += " จะสำเร็จแน่นอน";
    assert.ok(one(r).includes("R09-certainty"), s + " R09");
    r = row(s, id, "overview"); r.why += " Привет";
    assert.ok(one(r).includes("R13-foreign"), s + " R13 strict");
    r = row(s, id, "overview"); r.time_hint += " ช่วงเดือนมีนาคม";
    assert.equal(one(r).includes("R11-month"), d.SYSTEMS[s].noDates, s + " R11");
  }
});

test("K7 shipping shape of new-system files; fortune-deep.js draws nothing for them", async () => {
  const d = await D(), kb = d.loadKB();
  const rows = NEW.flatMap(s => pickSet(s, kb[s].ids.slice(0, 4)));
  const files = d.build(d.validate(wrap(rows), { strict: true }).accepted);
  const shape = /^(index|manifest)\.json$|^(astro|compat|iching|pet|taksa|lek7)\/th\/(overview|love|work|money|wellbeing|family|study)\.json$/;
  for (const p of files.keys()) assert.match(p, shape);
  // never split by item: no path segment is an item id (the system folder lek7 is not iching hexagram 7)
  const all = new Set(NEW.flatMap(s => kb[s].ids));
  for (const p of files.keys()) for (const seg of p.replace(/\.json$/, "").split("/").slice(1)) assert.ok(!all.has(seg), p + " names " + seg);
  const index = JSON.parse(files.get("index.json").toString("utf8"));
  assert.deepEqual(Object.keys(index.files), NEW);
  const real = JSON.parse(fs.readFileSync(path.join(ROOT, "deep", "index.json"), "utf8"));
  const both = JSON.parse(JSON.stringify(real));
  Object.assign(both.files, index.files);
  // relock2 (S42i, owner entries 176 / 181): astro / iching / taksa / lek7 are read now: exactly the file this index names; compat / pet nothing
  assert.ok(NEW.includes("compat") && NEW.includes("pet"), "relock4: compat / pet are among them");
  for (const s of NEW) for (const a of AREAS) {
    const named = index.files[s].th && index.files[s].th[a] ? index.files[s].th[a] : null; // relock4 (S42o): compat / pet read too
    assert.equal(DP.fileOf(both, s, "th", a), named, s + " " + a);
  }
  for (const s of Object.keys(real.files).filter(x => !NEW.includes(x))) for (const a of AREAS) assert.equal(DP.fileOf(both, s, "th", a), DP.fileOf(real, s, "th", a), s + " " + a);
  const man = files.get("manifest.json").toString("utf8");
  assert.doesNotMatch(man, /[฀-๿]/, "no row text in the manifest");
});

test("K8 the reject list names R02-ambiguous with its own reason, never row text", async () => {
  const d = await D();
  assert.notEqual(d.reasonOf("R02-ambiguous"), "ไม่ผ่านกฎ R02-ambiguous");
  assert.notEqual(d.reasonOf("R02-ambiguous"), d.reasonOf("R02-item"));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "deep-s42g-")), out = path.join(dir, "rej.tsv");
  const rows = [row("compat", "work", "overview"), row("pet", "brown", "love"), row("lek7", "l7.9.caution", "overview")].concat(pickSet("lek7", ["l7.0.caution"]));
  fs.mkdirSync(path.join(dir, "in"));
  fs.writeFileSync(path.join(dir, "in", "b4.jsonl"), jsonl(rows));
  const o = spawnSync(process.execPath, [TOOL, "--in", path.join(dir, "in"), "--strict", "--rejects-tsv", out], { encoding: "utf8", timeout: 120000 });
  assert.equal(o.status, 1);
  const tsv = fs.readFileSync(out, "utf8");
  assert.deepEqual(tsv.trim().split("\n").slice(1).map(l => l.split("\t").slice(0, 2).join(" ")).sort(),
    ["compat.work.overview.na R02-ambiguous", "lek7.l7.9.caution.overview.na R02-item", "pet.brown.love.na R02-ambiguous"]);
  for (const r of rows) for (const t of textsOf(r).concat(r.item_th)) { assert.ok(!tsv.includes(t)); assert.ok(!o.stdout.includes(t)); }
});
