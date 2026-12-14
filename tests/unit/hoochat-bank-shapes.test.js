"use strict";
// tests/unit/hoochat-bank-shapes.test.js — FIXED TEST SET, bank FILE SHAPES (owner entries 138-140, extending 136; slot S18), locked
// BEFORE the code (evals-locks/hoochat-shapes-1214.sha256). The validator / importer (hoochat/hoochat-bank.js,
// tools/hoochat-bank-import.mjs) must read the shapes the owner's bank files come in, map each source row to the checked internal
// form and apply the same rules (allowed slots, banned words, no literal dates / planets / terms, length limits, no Thai in EN /
// ZH, duplicates, approved only). Every sample below is a tiny invented row written for this test; NO real bank text is used
// and nothing ships. Rows without "status" are drafts (practitioner review first): the importer keeps them only with --drafts.
//  S1 topic files (love / work / money / health / family / decision / business / study): {topic (Thai or English name),
//     element, state, variant, title, key_line, body (paragraphs split by line breaks), try_this, closing}; slot echo fields
//     ({"zodiac": "{zodiac}"}) are tolerated only when they echo their own slot
//  S2 month.jsonl: {element (Thai or English name), state, variant, title, key_line, body, try_this, closing} -> topic "month"
//  S3 compat.jsonl: {pair "wood-fire", level smooth | balanced | needs-care, variant, ...} -> topic "compat", pair kept,
//     state from level; picked only for a matching pair
//  S4 offtopic.jsonl: {case, variant, reply_th (reply_en / reply_zh), chips} -> short replies by kind, never chart text
//  S5 affirmations.jsonl ("พลังของวันนี้"): {id 1-366, th, en, zh, theme}; the day's line by seed, approved only
//  S6 unknown shapes, unknown fields, bad names are refused with a reason and a line number; the importer writes three data
//     arrays and keeps drafts out by default
const test = require("node:test");
const assert = require("node:assert/strict");
const { join } = require("node:path");
const { pathToFileURL } = require("node:url");

const ROOT = join(__dirname, "..", "..");
const fresh = rel => { const p = join(ROOT, rel); delete require.cache[require.resolve(p)]; return require(p); };
const NOW = Date.UTC(2026, 11, 14, 3, 0);
const P1 = { y: 1985, m: 7, d: 13, h: 9, mi: 30 };
const jl = rows => rows.map(r => JSON.stringify(r)).join("\n");

const TOPIC_ROW = (o = {}) => ({ topic: "ความรัก", element: "water", state: "good", variant: 1, title: "รักค่อยๆ เติบโต",
  key_line: "ช่วง {period_start} ถึง {period_end} เป็นจังหวะที่ดีของหัวใจคุณ",
  body: "ลองชวนคนสำคัญคุยเรื่องเล็กๆ ใน {good_day}\nสี{lucky_color}ช่วยให้คุณรู้สึกมั่นใจขึ้น", try_this: "เขียนขอบคุณคนที่คุณรักหนึ่งประโยค",
  closing: "หมอฮู้เป็นกำลังใจให้คุณ", ...o });
const MONTH_ROW = (o = {}) => ({ element: "น้ำ", state: "neutral", variant: 2, title: "เดือนนี้ค่อยเป็นค่อยไป", key_line: "จังหวะของคุณช่วงนี้นิ่งและมั่นคง",
  body: "ทำงานที่ค้างให้เสร็จทีละอย่าง\nพักผ่อนให้พอ\nคุยกับคนที่ไว้ใจเมื่อรู้สึกเหนื่อย", try_this: "จดสามเรื่องที่ทำได้ดีในสัปดาห์นี้", closing: "ขอให้เดือนนี้ใจสบาย", ...o });
const COMPAT_ROW = (o = {}) => ({ pair: "wood-fire", level: "needs-care", variant: 1, title: "คู่ไม้กับไฟ: ค่อยๆ ปรับจังหวะ",
  key_line: "คุณสองคนมีพลังต่างกัน ถ้าฟังกันก่อนจะไปด้วยกันได้ดี", body: "คนหนึ่งชอบคิดยาว อีกคนชอบลงมือเร็ว\nลองตกลงเวลาคุยกันที่ทั้งคู่สะดวก",
  try_this: "ถามอีกฝ่ายว่าวันนี้อยากให้ช่วยเรื่องอะไร", closing: "ความเข้าใจสร้างได้ทุกวัน", ...o });
const OFF_ROW = (o = {}) => ({ case: "greeting", variant: 1, reply_th: "สวัสดีครับ หมอฮู้พร้อมคุยเรื่องดวงของคุณแล้ว", chips: ["ดูดวงเดือนนี้", "เรื่องงาน"], ...o });
const AFF_ROW = (o = {}) => ({ id: 1, th: "วันนี้ฉันก้าวไปข้างหน้าได้ทีละก้าว", en: "Today I can move forward one step at a time.", zh: "今天我可以一步一步向前走。", theme: "courage", ...o });

test("S1 topic files: Thai / English topic names, body split into paragraphs, slot echo fields", () => {
  const B = fresh("hoochat/hoochat-bank.js");
  const NAMES = { "ความรัก": "love", "การงาน": "work", "การเงิน": "money", "สุขภาพ/ดูแลตัวเอง": "health", "ครอบครัวและคนรอบตัว": "family",
    "decision": "decision", "ธุรกิจ-การลงทุน": "business", "การเรียน/สอบ": "study", "love": "love", "business": "business" };
  for (const [name, topic] of Object.entries(NAMES)) {
    const p = B.parseJsonl(jl([TOPIC_ROW({ topic: name })]));
    assert.deepEqual(p.errors, [], name);
    assert.equal(p.rows.length, 1);
    const r = p.rows[0];
    assert.equal(r.topic, topic, name); assert.equal(r.kind, "chart"); assert.equal(r.lang, "th"); assert.equal(r.status, "draft", "no status = draft");
    assert.equal(r.element, "water"); assert.equal(r.state, "good"); assert.equal(r.variant, 1);
    assert.equal(r.paras.length, 2); assert.equal(r.key, TOPIC_ROW().key_line); assert.equal(r.try, TOPIC_ROW().try_this); assert.equal(r.end, TOPIC_ROW().closing);
    assert.deepEqual(B.validateRow(r), [], "the mapped row is a valid internal row");
  }
  const echo = { period_start: "{period_start}", period_end: "{period_end}", good_day: "{good_day}", caution_day: "{caution_day}", zodiac: "{zodiac}", lucky_color: "{lucky_color}" };
  assert.deepEqual(B.parseJsonl(jl([TOPIC_ROW({ topic: "ธุรกิจ-การลงทุน", ...echo })])).errors, [], "slot echo fields are tolerated");
  assert.equal(B.parseJsonl(jl([TOPIC_ROW({ zodiac: "ปีมะเมีย" })])).errors.length, 1, "an echo field with a value is refused");
  assert.equal(B.parseJsonl(jl([TOPIC_ROW({ topic: "หวยรวย" })])).errors.length, 1, "an unknown topic name is refused");
  assert.equal(B.parseJsonl(jl([TOPIC_ROW({ body: "ย่อหน้าเดียว" })])).errors.length, 1, "one paragraph is refused");
  assert.equal(B.parseJsonl(jl([TOPIC_ROW({ key_line: "ช่วง {birth_date} ดี" })])).errors.length, 1, "a slot not allowed is refused");
  assert.equal(B.parseJsonl(jl([TOPIC_ROW({ body: "ห้ามออกจากบ้าน\nสองย่อหน้า" })])).errors.length, 1, "banned words are refused");
  assert.equal(B.parseJsonl(jl([TOPIC_ROW({ body: "วันที่ 13 ธ.ค. ดีมาก\nสองย่อหน้า" })])).errors.length, 1, "a literal date is refused");
  assert.equal(B.parseJsonl(jl([TOPIC_ROW({ body: "ก".repeat(401) + "\nสอง" })])).errors.length, 1, "a paragraph over the limit is refused");
  assert.equal(B.parseJsonl(jl([TOPIC_ROW({ status: "approved" })])).rows[0].status, "approved");
  const dup = B.parseJsonl(jl([TOPIC_ROW(), TOPIC_ROW()]));
  assert.equal(dup.rows.length, 1); assert.ok(dup.errors[0].problems.some(x => /duplicate/.test(x)) && dup.errors[0].line === 2);
  // filled from the facts sheet, the bank text passes the 135 post-check
  const F = fresh("hoochat/hoochat-facts.js"), C = fresh("hoochat/hoochat-check.js");
  const sheet = F.build(P1, { now: NOW, lang: "th" });
  const t = B.fill(B.parseJsonl(jl([TOPIC_ROW()])).rows[0], sheet, "ความรัก");
  assert.ok(t && !/\{/.test(t)); assert.equal(C.check(t, sheet).ok, true);
});

test("S2 month.jsonl: Thai element names, three paragraphs, topic month", () => {
  const B = fresh("hoochat/hoochat-bank.js");
  const TH = { "ไม้": "wood", "ไฟ": "fire", "ดิน": "earth", "ทอง": "metal", "น้ำ": "water" };
  for (const [name, el] of Object.entries(TH)) {
    const p = B.parseJsonl(jl([MONTH_ROW({ element: name })]));
    assert.deepEqual(p.errors, [], name);
    const r = p.rows[0];
    assert.equal(r.topic, "month"); assert.equal(r.kind, "chart"); assert.equal(r.element, el); assert.equal(r.state, "neutral"); assert.equal(r.paras.length, 3);
    assert.deepEqual(B.validateRow(r), []);
  }
  assert.equal(B.parseJsonl(jl([MONTH_ROW({ element: "wood" })])).rows[0].element, "wood");
  assert.equal(B.parseJsonl(jl([MONTH_ROW({ element: "ลม" })])).errors.length, 1, "an unknown element is refused");
  assert.equal(B.parseJsonl(jl([MONTH_ROW({ state: "great" })])).errors.length, 1, "an unknown state is refused");
  assert.ok(B.TOPICS.includes("month"));
});

test("S3 compat.jsonl: pair and level kept; picked only for a matching pair", () => {
  const B = fresh("hoochat/hoochat-bank.js");
  const LV = { smooth: "good", balanced: "neutral", "needs-care": "caution" };
  for (const [level, state] of Object.entries(LV)) {
    const p = B.parseJsonl(jl([COMPAT_ROW({ level })]));
    assert.deepEqual(p.errors, [], level);
    const r = p.rows[0];
    assert.equal(r.topic, "compat"); assert.equal(r.state, state); assert.deepEqual(r.pair, ["wood", "fire"]); assert.equal(r.element, "any");
    assert.deepEqual(B.validateRow(r), []);
  }
  for (const bad of [{ pair: "wood-air" }, { pair: "wood" }, { level: "perfect" }]) assert.equal(B.parseJsonl(jl([COMPAT_ROW(bad)])).errors.length, 1, JSON.stringify(bad));
  const both = B.parseJsonl(jl([COMPAT_ROW({ status: "approved" }), COMPAT_ROW({ pair: "water-water", level: "smooth", status: "approved" })]));
  assert.equal(both.rows.length, 2);
  const o = { lang: "th", kind: "chart", topic: "compat", element: "water", state: "caution", seed: 3 };
  assert.equal(B.pick(both.rows, o), null, "without a pair, no compat-pair row is picked");
  assert.deepEqual(B.pick(both.rows, { ...o, pair: "fire-wood" }).pair, ["wood", "fire"], "either order of the pair");
  assert.deepEqual(B.pick(both.rows, { ...o, pair: "water-water" }).pair, ["water", "water"]);
  assert.ok(B.parseJsonl(jl([COMPAT_ROW(), COMPAT_ROW()])).errors.length === 1, "duplicate pair / level / variant");
});

test("S4 offtopic.jsonl: short replies by kind, chips, never chart text", () => {
  const B = fresh("hoochat/hoochat-bank.js");
  const CASES = { general_knowledge: "knowledge", religion_ranking: "belief", stock_price: "market", medical: "health", greeting: "greeting",
    thanks: "thanks", abuse_or_rude: "rude", unclear: "unclear" };
  for (const [c, kind] of Object.entries(CASES)) {
    const p = B.parseJsonl(jl([OFF_ROW({ case: c })]));
    assert.deepEqual(p.errors, [], c);
    assert.equal(p.rows.length, 0, "a reply is not an answer row"); assert.equal(p.replies.length, 1);
    const r = p.replies[0];
    assert.equal(r.kind, kind); assert.equal(r.case, c); assert.equal(r.lang, "th"); assert.equal(r.status, "draft");
    assert.equal(r.text, OFF_ROW().reply_th); assert.deepEqual(r.chips, OFF_ROW().chips);
    assert.deepEqual(B.validateReply(r), []);
  }
  const en = B.parseJsonl(jl([OFF_ROW({ reply_en: "Hello, Master Hoo is ready to talk about your chart." })]));
  assert.equal(en.replies.length, 2, "one reply per language present");
  assert.ok(en.replies.some(r => r.lang === "en" && !/[฀-๿]/.test(r.text + r.chips.join(""))), "EN reply carries no Thai chips");
  const BAD = [{ case: "lottery" }, { reply_th: "" }, { reply_th: "ก".repeat(201) }, { reply_th: "ช่วง {period_start}" }, { reply_th: "ดูที่ www.example.com" },
    { chips: ["a", "b", "c", "d"] }, { chips: [1] }, { variant: -1 }, { reply_en: "Hello ครับ" }, { extra: 1 }];
  for (const b of BAD) assert.ok(B.parseJsonl(jl([OFF_ROW(b)])).errors.length >= 1, "refused: " + JSON.stringify(b));
  assert.equal(B.parseJsonl(jl([OFF_ROW(), OFF_ROW()])).errors.length, 1, "duplicate case / variant");
});

test("S5 affirmations.jsonl: id / th / en / zh / theme; the day's line by seed, approved only", () => {
  const B = fresh("hoochat/hoochat-bank.js");
  const p = B.parseJsonl(jl([AFF_ROW(), AFF_ROW({ id: 2, theme: "calm" }), AFF_ROW({ id: 3, theme: "gratitude", status: "approved" })]));
  assert.deepEqual(p.errors, []);
  assert.equal(p.rows.length, 0); assert.equal(p.affirms.length, 3);
  assert.deepEqual(B.validateAffirm(p.affirms[0]), []);
  assert.equal(p.affirms[0].status, "draft");
  const BAD = [{ id: 0 }, { id: 367 }, { id: "1" }, { th: "" }, { th: "Today I move" }, { en: "วันนี้" }, { zh: "Today" }, { zh: "今天ครับ" }, { theme: "lotto" },
    { en: "x".repeat(161) }, { th: "วันนี้ {zodiac} ดี" }, { th: "วันนี้รวยด้วยหวย" }, { en: "Visit www.example.com today" }, { extra: 1 }];
  for (const b of BAD) assert.ok(B.parseJsonl(jl([AFF_ROW(b)])).errors.length >= 1, "refused: " + JSON.stringify(b));
  assert.equal(B.parseJsonl(jl([AFF_ROW(), AFF_ROW()])).errors.length, 1, "duplicate id");
  assert.equal(B.pickAffirm(p.affirms, 5).id, 3, "approved only by default");
  assert.equal(B.pickAffirm(p.affirms.slice(0, 2), 5), null);
  const a = B.pickAffirm(p.affirms, 7, { drafts: true }), b = B.pickAffirm(p.affirms.slice().reverse(), 7, { drafts: true });
  assert.equal(a.id, b.id, "stable for the same seed, any order");
});

test("S6 unknown shapes refused; importer writes three arrays, drafts out by default", async () => {
  const B = fresh("hoochat/hoochat-bank.js");
  for (const bad of [{ foo: 1 }, { title: "x" }, [1, 2], "text", { ...TOPIC_ROW(), pair: "wood-fire" }]) {
    const p = B.parseJsonl(JSON.stringify(bad));
    assert.equal(p.errors.length, 1, JSON.stringify(bad)); assert.equal(p.errors[0].line, 1); assert.ok(p.errors[0].problems.length >= 1);
  }
  const Imp = await import(pathToFileURL(join(ROOT, "tools", "hoochat-bank-import.mjs")).href);
  const files = [
    { source: "love.jsonl", text: jl([TOPIC_ROW(), TOPIC_ROW({ variant: 2, status: "approved" })]) },
    { source: "month.jsonl", text: jl([MONTH_ROW()]) },
    { source: "compat.jsonl", text: jl([COMPAT_ROW({ status: "approved" })]) },
    { source: "offtopic.jsonl", text: jl([OFF_ROW(), OFF_ROW({ variant: 2, status: "approved" })]) },
    { source: "affirmations.jsonl", text: jl([AFF_ROW(), AFF_ROW({ id: 2, status: "approved" })]) }
  ];
  const out = Imp.importTexts(files);
  assert.deepEqual(out.errors, []);
  assert.equal(out.kept.length, 2, "approved answers only"); assert.equal(out.keptReplies.length, 1); assert.equal(out.keptAffirms.length, 1);
  assert.match(out.out, /window\.LQHooBankData = \[/); assert.match(out.out, /window\.LQHooBankReplies = \[/); assert.match(out.out, /window\.LQHooBankAffirm = \[/);
  assert.ok(!out.out.includes("\"draft\""), "no draft in the data file");
  const dev = Imp.importTexts(files, { drafts: true });
  assert.equal(dev.kept.length, 4); assert.equal(dev.keptReplies.length, 2); assert.equal(dev.keptAffirms.length, 2);
  const x = Imp.importTexts([{ source: "a.jsonl", text: jl([AFF_ROW()]) }, { source: "b.jsonl", text: jl([AFF_ROW()]) }]);
  assert.equal(x.affirms.length, 1); assert.ok(x.errors.some(e => /duplicate/.test(e.problems.join(" "))));
});
