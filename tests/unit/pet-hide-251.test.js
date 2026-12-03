"use strict";
// tests/unit/pet-hide-251.test.js — owner inbox entry 37, answer 251 ข (assistant, 2026-12-03): hide the two pet lines that rest
// only on [C]-grade sources (docs/PET-READING-RESEARCH.md §2.2 rows 4 and 6) until a clear source exists; keep them in the code,
// not shown to users, and list them in the expert pack as "hidden, awaiting source".
//   "ขาวแต้มค้าขายดี"         = the เก้าแต้ม (Kao Taem) line: spotted cat, "said to favour trade"
//   "แซมเสวตซื่อสัตย์กตัญญู"  = the แซมเศวต (Saem Sawet) line: dark coat mixed with white, "said to be loyal and grateful"
// Locked BEFORE the change (evals-locks/pet-hide-251.sha256, ~/LENSIQ-field/evals/pet-hide-251/). Stricter only: nothing else
// in the reading changes. Inputs: synthetic trait combinations, no photos.
//   H1 no compose() output (every section, every note) and no share-card text, for every species x coat x marks combination,
//      with and without a birth date, ever contains either line, in TH, EN and ZH
//   H2 the two lines are kept in the code (lensiq-pet-kb.js), each marked inactive, with the reason, and never in the active list
//   H3 the renderer respects the marker: an inactive entry placed first in KB.folk is skipped
//   H4 stricter only: the 15 other folk lines are byte-for-byte unchanged and still active; a spotted or two-colour cat still
//      gets an overview (the general cat line)
//   H5 the expert pack record lists both lines as "hidden, awaiting source"
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const ROOT = path.join(__dirname, "..", "..");
const P = require(path.join(ROOT, "lensiq-pet.js"));
const KB = require(path.join(ROOT, "lensiq-pet-kb.js"));
const LANGS = ["th", "en", "zh"];

/** the two hidden lines, by language: the kind's name and the [C] claim */
const HIDDEN = {
  th: [/เก้าแต้ม/, /แซมเศวต/, /แซมเสวต/, /เสริมการค้าขาย/, /ซื่อสัตย์และรู้คุณ/, /กตัญญู/],
  en: [/Kao Taem/i, /Saem Sawet/i, /favour trade/i, /loyal and grateful/i],
  zh: [/九点/, /三萨维/, /有利生意/, /忠诚又懂得感恩/],
};
const ALL = [].concat(HIDDEN.th, HIDDEN.en, HIDDEN.zh);
const isHidden = s => ALL.some(re => re.test(String(s || "")));

const COATS = Object.keys(KB.labels.coat), MARKS = Object.keys(KB.labels.marks);
const markSets = [[]].concat(MARKS.map(m => [m]), [MARKS.slice()], MARKS.flatMap((a, i) => MARKS.slice(i + 1).map(b => [a, b])));

function texts(r) {
  const out = [];
  (r.sections || []).forEach(s => { out.push(s.title); (s.paragraphs || []).forEach(p => out.push(p)); });
  out.push(r.honest, r.disclaimer, r.reminder);
  Object.values(r.notes || {}).forEach(n => out.push(n));
  return out;
}

test("H1 the two lines never appear in TH / EN / ZH output, for every species x coat x marks input", () => {
  let n = 0;
  const seen = [];
  for (const species of ["cat", "dog"]) for (const coat of COATS) for (const marks of markSets) for (const birth of [null, "2021-03-14"]) for (const lang of LANGS) {
    const input = { species, name: "", traits: { coat, marks, eyes: "green", ears: "up", face: "round", size: "small", energy: "calm" }, birth, owner: birth ? { birth: "1990-05-05" } : null };
    const r = P.compose(input, { lang });
    const card = P.cardText(P.cardModel(Object.assign({ species, coat }, r), {}));
    for (const t of texts(r).concat(card)) if (isHidden(t)) seen.push(`${lang} ${species}/${coat}/${marks.join("+")}: ${t}`);
    n++;
  }
  assert.ok(n >= 2 * COATS.length * markSets.length * 2 * 3, "inputs run: " + n);
  assert.deepEqual(seen, [], "hidden lines shown");
});

test("H2 both lines are kept in lensiq-pet-kb.js, marked inactive with the reason, and not in the active folk list", () => {
  const all = [];
  (function walk(o) {
    if (Array.isArray(o)) return o.forEach(walk);
    if (o && typeof o === "object") { if (typeof o.th === "string" && typeof o.en === "string" && typeof o.zh === "string" && o.sp) all.push(o); Object.values(o).forEach(walk); }
  })(KB);
  const kao = all.filter(f => /เก้าแต้ม/.test(f.th)), saem = all.filter(f => /แซมเศวต/.test(f.th));
  assert.equal(kao.length, 1, "the เก้าแต้ม line is kept once");
  assert.equal(saem.length, 1, "the แซมเศวต line is kept once");
  for (const f of [kao[0], saem[0]]) {
    assert.equal(f.inactive, true, "marked inactive: " + f.th);
    assert.match(String(f.reason || ""), /\[C\]/, "reason names the [C] grade");
    assert.match(String(f.reason || ""), /251/, "reason names owner answer 251");
    assert.match(f.en, /Kao Taem|Saem Sawet/); assert.match(f.zh, /九点|三萨维/);
  }
  assert.equal(kao[0].mark, "spots"); assert.equal(saem[0].coat, "bicolour");
  for (const f of KB.folk) assert.ok(!f.inactive && !isHidden(f.th) && !isHidden(f.en) && !isHidden(f.zh), "active list holds no hidden line: " + f.th);
});

test("H3 the renderer skips an inactive entry even when it sits first in KB.folk", () => {
  const probe = { sp: "cat", inactive: true, reason: "[C] probe", th: "บรรทัดทดสอบที่ต้องไม่แสดง", en: "probe line that must not show", zh: "不应显示的测试行" };
  KB.folk.unshift(probe);
  try {
    for (const lang of LANGS) {
      const r = P.compose({ species: "cat", traits: { coat: "tabby", marks: [] } }, { lang });
      const all = texts(r).join(" ");
      assert.ok(!all.includes(probe[lang]), lang + ": inactive probe skipped");
      const ov = r.sections.find(s => s.id === "overview");
      assert.ok(ov && ov.paragraphs.length === 1, lang + ": overview still there");
    }
  } finally { KB.folk.shift(); }
});

test("H4 stricter only: the other 15 folk lines are unchanged and active; spotted / two-colour cats keep an overview", () => {
  const rest = KB.folk.filter(f => !f.inactive);
  assert.equal(rest.length, 15, "active folk lines");
  const h = crypto.createHash("sha256").update(JSON.stringify(rest)).digest("hex");
  assert.equal(h, "12a75753116e69e6994b930c0ad7e9285d5988b29c8f40546f716d048bfdf888", "the 15 other lines, byte for byte, in order");
  for (const lang of LANGS) for (const traits of [{ coat: "tabby", marks: ["spots"] }, { coat: "bicolour", marks: [] }, { coat: "bicolour", marks: ["spots"] }]) {
    const r = P.compose({ species: "cat", traits }, { lang });
    const ov = r.sections.find(s => s.id === "overview");
    assert.ok(ov && ov.paragraphs.length === 1, `${lang} ${traits.coat}/${traits.marks.join("+")}: overview present`);
    const cat = KB.folk.find(f => f.sp === "cat" && !f.coat && !f.mark);
    assert.ok(ov.paragraphs[0].includes(cat[lang].slice(0, 20)), lang + ": the general cat line leads the overview");
  }
  // a white dog with spots still gets its own (Phrommachat, [B]) line: the dog "spots" entry is not touched
  const dog = KB.folk.find(f => f.sp === "dog" && f.coat === "white" && f.mark === "spots");
  assert.ok(dog && !dog.inactive);
});

test("H5 the expert pack record lists both lines as hidden, awaiting source", () => {
  const doc = fs.readFileSync(path.join(ROOT, "docs", "fortune", "PET-HIDDEN-AWAITING-SOURCE.md"), "utf8");
  assert.match(doc, /hidden, awaiting source/);
  for (const re of [/เก้าแต้ม/, /แซมเศวต/, /ขาวแต้มค้าขายดี/, /แซมเสวตซื่อสัตย์กตัญญู/, /Kao Taem/, /Saem Sawet/, /九点/, /三萨维/, /\[C\]/, /251/]) assert.match(doc, re);
  const kb = fs.readFileSync(path.join(ROOT, "lensiq-pet-kb.js"), "utf8");
  assert.match(kb, /PET-HIDDEN-AWAITING-SOURCE\.md/, "the KB points to the record");
});
