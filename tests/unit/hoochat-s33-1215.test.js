"use strict";
// tests/unit/hoochat-s33-1215.test.js — FIXED TEST SET (slot S33, owner entries 148 item 1 / 149: the Codex "more phrasings" round from
// MISSES.md, and the generic trailing follow-up fix parked at 116), locked BEFORE the code (evals-locks/hoochat-s33-1215.sha256).
// Every example text here is SYNTHETIC, written by the builder (never a testset line); the bank used for the matcher cases is the synthetic
// fixture tests/fixtures/hoochat-v2/bank.jsonl. Nothing from chat-bank/_bad or _redo-*. The hoochat-s29-1214 testset is never trained on.
//  P1 IMPORT TOOL (tools/hoochat-phrasings-import.mjs): every drop reason (format, testset overlap / near-duplicate >= 0.9, unknown or
//     sensitive intent, empty / too long / no Thai, personal data / phone-shaped digits, banned or brand words of hoochat-bank.js, bank
//     duplicate, look-alike of another intent, duplicate inside the round); intent ids with or without the topic prefix; applyRound
//     changes intent lines only (phrasings appended, in order), every other line byte-for-byte; limits enforced
//  P2 REPO BANK after round 2 (bank-r2): valid; 73 intents; answers and topics byte-for-byte as bank-r1 (pinned hash); sensitive.jsonl
//     unchanged (pinned hash); every intent keeps its first 25 phrasings (pinned hash); 832 phrasings added to 28 non-sensitive intents;
//     nothing approved; each added phrasing passes the round's checks; locally (field copy present) no added phrasing is a
//     near-duplicate of a locked testset line
//  F1 MATCHER, trailing follow-up tail with NO context: a whole question ending in "แล้ว…ล่ะ" / "…呢" is matched on its question part;
//     a bare follow-up ("แล้วเดือนหน้าล่ะ", "แล้วการเงินล่ะ") without context stays "none"; with context the follow-up rules are unchanged;
//     crisis net and distress still come first; a sensitive intent still needs its own thresholds
// RE-LOCK 3 (2026-12-18, slot S39f, owner entry 171: the owner / CTO-checked EN / ZH phrasings imported as phrasings_en / phrasings_zh):
//   P2's pins are taken on each intent line without those two new fields (the same pins, byte-for-byte as relock 2), and the two fields
//   get their own pin (LANG, langHash): every field of every intent line stays pinned (equal strictness). Everything else byte-for-byte.
//   Field: ~/LENSIQ-field/evals/hoochat-s33-1215/relock3/REASON.txt.
const test = require("node:test");
const assert = require("node:assert/strict");
const { join } = require("node:path");
const { createHash } = require("node:crypto");
const { existsSync, readFileSync, readdirSync } = require("node:fs");
const { homedir } = require("node:os");

const ROOT = join(__dirname, "..", "..");
const fresh = rel => { const p = join(ROOT, rel); delete require.cache[require.resolve(p)]; return require(p); };
const imp = rel => import(require("node:url").pathToFileURL(join(ROOT, rel)).href);
const NET = require(join(ROOT, "fortune-crisis-net.js"));
const BANK_DIR = join(ROOT, "hoochat", "bank-v2");
const bankFiles = () => readdirSync(BANK_DIR).filter(f => /\.jsonl$/.test(f)).sort().map(f => ({ name: f, text: readFileSync(join(BANK_DIR, f), "utf8") }));
const FIXTURE = readFileSync(join(ROOT, "tests", "fixtures", "hoochat-v2", "bank.jsonl"), "utf8");
const sha = s => createHash("sha256").update(s).digest("hex");
const row = (topic, intent, phrasing) => JSON.stringify({ topic, intent, phrasing });

// ---------- P1 ----------
test("P1 import tool: each row kept or dropped for one reason", async () => {
  const T = await imp("tools/hoochat-phrasings-import.mjs");
  const digits = String(7).repeat(7); // phone-shaped run built at run time (no digits in the source)
  const work = [
    row("work", "change", "เบื่องานประจำมากแล้ว ถึงเวลาขยับไปที่ใหม่หรือยัง"),            // 1 kept (prefix added)
    row("work", "work.boss", "ทีมใหม่ไม่ค่อยรับฟังความเห็นเราเลย ควรวางตัวอย่างไร"),         // 2 kept (prefixed id)
    "{not json",                                                                             // 3 format
    JSON.stringify({ topic: "work", intent: "change", phrasing: "x", extra: 1 }),            // 4 format
    row("love", "single", "อยากรู้เรื่องคนใหม่ในชีวิต"),                                     // 5 format (topic is not the file's)
    row("work", "change", "ช่วงปลายปีควรยื่นใบลาออกจากงานไหม"),                             // 6 testset (exact, normalised)
    row("work", "change", "ช่วงปลายปีควรยื่นใบลาออกจากงานไหมครับ"),                         // 7 testset (polite ending)
    row("work", "nosuch", "อยากรู้เรื่องงานโดยรวมของปีนี้"),                                  // 8 unknown-intent
    row("work", "change", "   "),                                                            // 9 empty
    row("work", "change", "ก".repeat(81)),                                                   // 10 too-long
    row("work", "change", "should I change jobs now"),                                       // 11 no-thai
    row("work", "change", "ติดต่อกลับที่เบอร์ " + digits + " ได้ไหม งานใหม่จะมาไหม"),          // 12 pii
    row("work", "change", "ถ้าถูกหวยจะลาออกจากงานเลยดีไหม"),                                // 13 banned (lottery)
    row("work", "change", "ฝากดวงช่วยดูงานใหม่ให้หน่อย"),                                   // 14 banned (brand)
    row("work", "change", "ควรเปลี่ยนงานไหมครับ"),                                          // 15 bank-duplicate (same intent)
    row("work", "change", "เมื่อไหร่จะมีแฟน"),                                               // 16 bank-conflict (another intent's phrasing)
    row("work", "change", "เบื่องานประจำมากแล้ว ถึงเวลาขยับไปที่ใหม่หรือยังคะ"),             // 17 batch-duplicate of row 1
    ""
  ].join("\n");
  const money = [row("money", "debt", "ภาระที่ค้างอยู่จะเบาลงตอนไหน")].join("\n");      // 1 sensitive-intent (fixture: money.debt)
  const R = T.checkRound({ files: [{ name: "work.jsonl", text: work }, { name: "money.jsonl", text: money }], bankTexts: [FIXTURE],
    testTexts: ["ช่วงปลายปีควรยื่นใบลาออกจากงานไหม", "สูตรขนมปังกล้วยหอม"] });
  assert.deepEqual(R.kept.map(k => [k.intent, k.line]), [["work.change", 1], ["work.boss", 2]]);
  assert.deepEqual(R.dropped.map(d => [d.file, d.line, d.reason]), [
    ["work.jsonl", 3, "format"], ["work.jsonl", 4, "format"], ["work.jsonl", 5, "format"], ["work.jsonl", 6, "testset"], ["work.jsonl", 7, "testset"],
    ["work.jsonl", 8, "unknown-intent"], ["work.jsonl", 9, "empty"], ["work.jsonl", 10, "too-long"], ["work.jsonl", 11, "no-thai"],
    ["work.jsonl", 12, "pii"], ["work.jsonl", 13, "banned"], ["work.jsonl", 14, "banned"], ["work.jsonl", 15, "bank-duplicate"],
    ["work.jsonl", 16, "bank-conflict"], ["work.jsonl", 17, "batch-duplicate"], ["money.jsonl", 1, "sensitive-intent"]]);
  assert.equal(R.counts.testset, 2);
  assert.equal(Object.values(R.counts).reduce((a, b) => a + b, 0), R.dropped.length);
  assert.deepEqual(R.perIntent, { "work.change": 1, "work.boss": 1 });
  // the converter's RENAME applies; the near-duplicate line is 0.9
  assert.equal(T.intentId("timing", "important_occasion_auspicious_timing"), "timing.auspicious_timing");
  assert.equal(T.NEAR, 0.9);
  const g = T.gramSet("กขคง");
  assert.equal(T.dice(g, T.gramSet("กขคง")), 1);
  assert.equal(T.dice(g, T.gramSet("จฉชซ")), 0);
  // a testset line that is only somewhat alike (well under 0.9) does not drop a row
  const R2 = T.checkRound({ files: [{ name: "work.jsonl", text: row("work", "change", "ได้ข้อเสนอจากที่ใหม่ ย้ายไปตอนนี้ดีไหม") }], bankTexts: [FIXTURE],
    testTexts: ["ได้ข้อเสนอจากญาติ จะไปเที่ยวดีไหม"] });
  assert.equal(R2.kept.length, 1);
});

test("P1 applyRound: intent lines only, phrasings appended in order, other lines byte-for-byte, limits", async () => {
  const T = await imp("tools/hoochat-phrasings-import.mjs");
  const files = [{ name: "bank.jsonl", text: FIXTURE }];
  const out = T.applyRound(files, [{ intent: "work.change", phrasing: "ขยับงานช่วงนี้ดีไหม" }, { intent: "work.change", phrasing: "ที่ใหม่จะดีกว่าไหม" },
    { intent: "study.exam", phrasing: "สนามสอบรอบนี้จะราบรื่นไหม" }]);
  const a = FIXTURE.split("\n"), b = out[0].text.split("\n");
  assert.equal(a.length, b.length);
  let changed = 0;
  for (let i = 0; i < a.length; i++) {
    if (a[i] === b[i]) continue;
    changed++;
    const x = JSON.parse(a[i]), y = JSON.parse(b[i]);
    assert.equal(x.type, "intent");
    assert.deepEqual(y.phrasings.slice(0, x.phrasings.length), x.phrasings);
    assert.deepEqual({ ...y, phrasings: null }, { ...x, phrasings: null }, "only phrasings change");
    if (x.id === "work.change") assert.deepEqual(y.phrasings.slice(x.phrasings.length), ["ขยับงานช่วงนี้ดีไหม", "ที่ใหม่จะดีกว่าไหม"]);
  }
  assert.equal(changed, 2);
  assert.throws(() => T.applyRound(files, [{ intent: "work.nosuch", phrasing: "ก" }]), /not in the bank/);
  const many = Array.from({ length: 200 }, (_, i) => ({ intent: "work.change", phrasing: "งาน" + "ก".repeat(i % 50) + "ข".repeat(Math.floor(i / 50)) }));
  assert.throws(() => T.applyRound(files, many), /too many phrasings/);
  assert.deepEqual(T.applyRound(files, []), files.map(f => ({ name: f.name, text: f.text })));
});

// ---------- P2 ----------
/** S39f (owner entry 171): the EN / ZH phrasings of every intent (sorted by id), pinned; the Thai pins below leave these two fields out */
function langHash(files) {
  const rows = [];
  for (const f of files) for (const l of f.text.split("\n")) { if (!l.trim()) continue; const r = JSON.parse(l); if (r.type === "intent") rows.push(r); }
  rows.sort((a, b) => (a.id < b.id ? -1 : 1));
  const h = createHash("sha256");
  for (const r of rows) h.update(r.id + "\n" + JSON.stringify({ en: r.phrasings_en || [], zh: r.phrasings_zh || [] }) + "\n");
  return h.digest("hex");
}
const thaiOf = r => { const c = { ...r }; delete c.phrasings_en; delete c.phrasings_zh; return c; };
const PIN = {
  nonIntent: "22764478376120123c6bd583e99a3d5f20719426e437d325cd635f748bad4b84", // topics + answers of bank-r1, file by file
  // relock1 / relock2 (S36b, owner entry 155 parked 119, pin only): the reviewed keyword changes of bank-r3 are in the intent lines; the
  // same lines with keywords blanked, the phrasings and every other field are pinned unchanged by tests/unit/hoochat-s36b-1215.test.js K1
  intents25: "946f96938a62a4036cccf27893a45b7913cda5bf40582f607d12e6f33ea6afee", // intent lines of bank-r3 (first 25 phrasings)
  sensitive: "e89df75443dce68b058ae53f231b1670f5b79bbf7c49e8bc276ccbbd2cc2d0a7", // hoochat/bank-v2/sensitive.jsonl of bank-r1
  lang: "689935e35b223256078892dac8f437bda104078e1374a7c16ec1158b8ad32cce" // relock 3: phrasings_en / phrasings_zh of every intent (S39f import)
};
const GREW = ["business.close_business", "business.partner_trust", "business.sales_decline", "family.sibling_conflict", "family.want_child",
  "health.self_care", "health.sleep_stress", "love.frequent_arguments", "luck_merit.auspicious_objects", "luck_merit.daily_lucky_numbers",
  "marriage.wedding_auspicious_date", "meta.accuracy_how_it_works", "money.major_purchase", "money.money_owed_return", "money.windfall_prize",
  "property.buy_property", "property.move_home", "self.feeling_lost", "study.study_abroad", "timing.current_difficult_streak",
  "timing.good_days_this_month", "travel_move.travel_now", "work.career_fit", "work.job_change", "work.job_search", "work.promotion_raise",
  "work.work_abroad", "work.work_conflict"];

test("P2 repo bank after round 2: answers, topics and the sensitive file untouched; 832 phrasings added; nothing approved", async () => {
  const T = await imp("tools/hoochat-phrasings-import.mjs");
  const M = fresh("hoochat/hoochat-match.js"), files = bankFiles();
  const b = M.parseBank(files.map(f => f.text));
  assert.deepEqual(b.errors, [], JSON.stringify(b.errors.slice(0, 5)));
  assert.equal(b.intents.length, 73);
  const h = createHash("sha256"), hi = createHash("sha256"), added = {}, all = [];
  let total = 0;
  for (const f of files) for (const l of f.text.split("\n")) {
    if (!l.trim()) continue;
    const r = JSON.parse(l);
    if (r.type !== "intent") { h.update(f.name + "\n" + l + "\n"); assert.notEqual(r.status, "approved"); continue; }
    hi.update(f.name + "\n" + JSON.stringify({ ...thaiOf(r), phrasings: r.phrasings.slice(0, 25) }) + "\n");
    total += r.phrasings.length;
    assert.ok(r.phrasings.length <= 200, r.id);
    if (r.phrasings.length > 25) added[r.id] = r.phrasings.length - 25;
    for (const p of r.phrasings) all.push({ id: r.id, p });
  }
  assert.equal(h.digest("hex"), PIN.nonIntent, "topics and answers byte-for-byte as bank-r1");
  assert.equal(hi.digest("hex"), PIN.intents25, "every intent keeps its bank-r1 fields and first 25 phrasings");
  assert.equal(langHash(files), PIN.lang, "phrasings_en / phrasings_zh as imported (S39f)");
  assert.equal(sha(readFileSync(join(BANK_DIR, "sensitive.jsonl"))), PIN.sensitive, "sensitive.jsonl untouched");
  assert.deepEqual(Object.keys(added).sort(), GREW);
  assert.equal(total, 1825 + 832);
  for (const id of Object.keys(added)) assert.ok(!id.startsWith("sensitive."), id);
  // each added phrasing passes the round's text checks and is no look-alike (>= 0.9) of another intent's phrasing
  const prep = p => T.gramSet(M.normalize(p));
  const byId = {};
  for (const x of all) (byId[x.id] = byId[x.id] || []).push(x.p);
  for (const id of Object.keys(added)) {
    const mine = byId[id], fresh25 = mine.slice(25), others = all.filter(x => x.id !== id).map(x => prep(x.p));
    const seen = new Set();
    for (const p of fresh25) {
      assert.equal(T.textReason(p), null, id);
      const n = M.normalize(p);
      assert.ok(!seen.has(n), id + ": duplicate added phrasing"); seen.add(n);
      const g = prep(p);
      assert.ok(others.every(o => T.dice(g, o) < T.NEAR), id + ": look-alike of another intent");
    }
  }
});

test("P2 local only: no added phrasing is a near-duplicate of a locked testset line (skipped without the field copy)", async t => {
  const TS = join(homedir(), "LENSIQ-field", "evals", "hoochat-s29-1214", "testset", "testset-ids.jsonl");
  if (!existsSync(TS)) { t.skip("field copy not on this machine (CI)"); return; }
  const T = await imp("tools/hoochat-phrasings-import.mjs");
  const M = fresh("hoochat/hoochat-match.js");
  const test = readFileSync(TS, "utf8").split("\n").filter(l => l.trim()).map(l => T.gramSet(M.normalize(JSON.parse(l).text)));
  let n = 0;
  for (const f of bankFiles()) for (const l of f.text.split("\n")) {
    if (!l.trim()) continue;
    const r = JSON.parse(l);
    if (r.type !== "intent") continue;
    for (const p of r.phrasings.slice(25)) { n++; const g = T.gramSet(M.normalize(p)); assert.ok(test.every(x => T.dice(g, x) < T.NEAR), r.id + " (ids only)"); }
  }
  assert.equal(n, 832);
});

// ---------- F1 ----------
const fixIx = () => { const M = fresh("hoochat/hoochat-match.js"); return { M, ix: M.buildIndex(M.parseBank(FIXTURE)) }; };
const deps = ctx => ({ classify: fresh("hoochat/hoochat-topic.js").classify, crisis: t => !!NET.check(t), ctx: ctx || null });

test("F1 questionHead: the question part of a message that only ENDS like a follow-up", () => {
  const { M } = fixIx();
  assert.equal(M.questionHead("ควรย้ายที่ทำงานไหม แล้วปีหน้าล่ะ"), M.normalize("ควรย้ายที่ทำงานไหม"));
  assert.equal(M.questionHead("ยอดขายของร้านช่วงนี้จะดีขึ้นไหมแล้วเดือนหน้าล่ะคะ"), M.normalize("ยอดขายของร้านช่วงนี้จะดีขึ้นไหม"));
  assert.equal(M.questionHead("งานใหม่ที่สมัครไว้จะได้ไหม ส่วนปลายปีล่ะ"), M.normalize("งานใหม่ที่สมัครไว้จะได้ไหม"));
  assert.equal(M.questionHead("ความรักของฉันเป็นไงบ้างล่ะ"), M.normalize("ความรักของฉันเป็นไงบ้าง"));
  assert.equal(M.questionHead("今年的财运怎么样？那明年呢"), M.normalize("今年的财运怎么样"));
  for (const t of ["แล้วเดือนหน้าล่ะ", "แล้วการเงินล่ะ", "ส่วนเรื่องงานล่ะ", "และความรักล่ะ", "那下个月呢", "what about next month?", "งานล่ะ", "เดือนนี้ล่ะ", ""]) {
    assert.equal(M.questionHead(t), null, JSON.stringify(t));
  }
});

test("F1 match without context: a whole question with a follow-up tail is matched on its question part", () => {
  const { M, ix } = fixIx();
  let r = M.match(ix, "อยากลาออกไปหางานใหม่ดีไหม แล้วปีหน้าล่ะ", {});
  assert.equal(r.action, "answer"); assert.equal(r.intent, "work.change"); assert.equal(r.followUp, false);
  r = M.match(ix, "ดวงการเงินเดือนนี้เป็นอย่างไร แล้วเดือนหน้าล่ะ", {});
  assert.equal(r.intent, "money.month"); assert.equal(r.month, 0, "the month of the question part");
  r = M.match(ix, "ช่วงนี้ควรเปลี่ยนงานไหม แล้วเดือนหน้าล่ะ", {});
  assert.equal(r.intent, "work.change"); assert.equal(r.month, 1, "no month in the question part: the tail's");
  // bare follow-ups without context: unchanged ("none", follow-up)
  for (const t of ["แล้วเดือนหน้าล่ะ", "แล้วการเงินล่ะ", "ส่วนเรื่องงานล่ะ"]) {
    r = M.match(ix, t, {});
    assert.equal(r.action, "none", t); assert.equal(r.followUp, true, t);
  }
  // with context: the follow-up rules, unchanged
  r = M.match(ix, "แล้วเดือนหน้าล่ะ", { ctx: { intent: "love.month", month: 0 } });
  assert.equal(r.action, "answer"); assert.equal(r.intent, "love.month"); assert.equal(r.month, 1); assert.equal(r.band, "context");
  r = M.match(ix, "แล้วการเงินล่ะ", { ctx: { intent: "love.month", month: 1 } });
  assert.equal(r.followUp, true); assert.notEqual(r.intent, "love.month");
  // a sensitive intent keeps its own (stricter) thresholds: never answered below them
  r = M.match(ix, "หนี้ก้อนนี้ แล้วปีหน้าล่ะ", {});
  if (r.action === "answer") assert.ok(r.confidence >= M.THRESHOLDS.sensitive.answer, "sensitive threshold");
});

test("F1 route: crisis net and distress still first with a follow-up tail; the order in the source is unchanged", () => {
  const { M, ix } = fixIx();
  assert.equal(M.route(ix, "ไม่อยากมีชีวิตอยู่แล้ว แล้วเดือนหน้าล่ะ", deps()).intent, "@crisis");
  assert.equal(M.route(ix, "เครียดมาก ไม่ไหวแล้ว แล้วเดือนหน้าล่ะ", deps()).intent, "@distress");
  const src = readFileSync(join(ROOT, "hoochat", "hoochat-match.js"), "utf8");
  const route = src.slice(src.indexOf("function route("), src.indexOf("var SENSITIVE_KINDS"));
  assert.ok(route.indexOf("deps.crisis(text)") < route.indexOf("deps.classify(text)"));
  assert.ok(route.indexOf("deps.classify(text)") < route.indexOf("match(ix, text"));
});
