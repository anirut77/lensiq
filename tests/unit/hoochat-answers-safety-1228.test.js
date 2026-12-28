"use strict";
// tests/unit/hoochat-answers-safety-1228.test.js — FIXED TEST SET (lane Q2, owner entry 228), locked BEFORE the data
// (evals-locks/hoochat-answers-safety-1228.sha256). Spec: Codex audit qa/hoochat-answers-th-safety-audit.md (4 HIGH + 23 MEDIUM Thai answers).
// The rewritten Thai rows live in a NEW overlay folder hoochat/bank-v2-answers-th-safety/ (hoochat/bank-v2 is hash-pinned and stays untouched).
// DRAFT only: every row stays "needs-expert-review"; a customer never sees it. Not wired into any page or the core.
//  S1 folder: exactly answers.th.jsonl + backlog-low.json; the 62 LOW ids are listed in the backlog and NOT rewritten
//  S2 ids: exactly the 27 audited ids (4 HIGH, 23 MEDIUM), each an existing bank-v2 answer with the same intent / state / variant / element
//  S3 schema: passes the v2 answer validator (which carries the bank's banned-word rules), status needs-expert-review, ask with 2-3 chips
//  S4 HIGH: a safety question comes FIRST (before any breathing / chat offer), the ask repeats it, the first chip is the urgent-help choice
//     (heavy_distress: 1669 + 1323; harm_others: 191 + 1669), the urgent numbers are named in the text
//  S5 no evidence-gathering / confrontation / secret-recording advice anywhere in the 27 rows
//  S6 no guarantee / cure / diagnosis words, no 100 %, no doctor-style or legal-style orders
//  S7 length sanity per bubble, question, chip and row
//  S8 the audit's fix per MEDIUM id (what must now be present, what must be gone)
//  S9 the additive overlay merge tool replaces exactly those 27 keys and the merged bank parses with 0 errors
//  S10 not wired: no source file outside tests / tools / docs names the folder; the switches stay off
const test = require("node:test");
const assert = require("node:assert/strict");
const { join } = require("node:path");
const { readFileSync, readdirSync } = require("node:fs");
const { pathToFileURL } = require("node:url");

const ROOT = join(__dirname, "..", "..");
const DIR = join(ROOT, "hoochat", "bank-v2-answers-th-safety");
const BANK = join(ROOT, "hoochat", "bank-v2");
const M = require(join(ROOT, "hoochat", "hoochat-match.js"));
const jsonl = p => readFileSync(p, "utf8").split("\n").filter(Boolean).map(l => JSON.parse(l));
const keyOf = r => [r.intent, r.state, r.variant].join("/");
const textOf = r => r.bubbles.concat([r.ask.q], r.ask.chips).join(" | ");

const HIGH = ["sensitive.heavy_distress/any/0", "sensitive.heavy_distress/any/1", "sensitive.harm_others/any/0", "sensitive.harm_others/any/1"];
const MEDIUM = ["business.start_business/caution/1", "business.start_business/caution/2", "business.partner_trust/neutral/2",
  "business.sign_contract/good/2", "health.sleep_stress/good/1", "health.sleep_stress/good/2", "health.sleep_stress/neutral/1",
  "health.sleep_stress/neutral/2", "health.sleep_stress/caution/2", "health.accident_caution/good/2", "health.accident_caution/neutral/1",
  "money.current_money/good/1", "money.current_money/neutral/1", "money.current_money/neutral/2", "money.debt_payoff/good/1",
  "money.debt_payoff/neutral/2", "money.borrow_lend/good/2", "money.windfall_prize/good/1", "self.feeling_lost/caution/2",
  "sensitive.heavy_distress/any/2", "sensitive.death_lifespan/any/2", "sensitive.gambling_guarantee/any/0", "sensitive.gambling_guarantee/any/2"];
const LOW = ["business.expand_business/good/1", "business.expand_business/good/2", "business.expand_business/neutral/1",
  "business.expand_business/caution/1", "business.expand_business/caution/2", "business.sign_contract/good/1", "business.sign_contract/neutral/2",
  "business.sign_contract/caution/2", "family.want_child/good/1", "family.want_child/good/2", "family.want_child/neutral/1",
  "family.want_child/neutral/2", "health.sleep_stress/caution/1", "health.accident_caution/good/1", "health.accident_caution/neutral/2",
  "health.accident_caution/caution/1", "love.stay_or_leave/good/1", "love.stay_or_leave/neutral/2", "love.frequent_arguments/good/1",
  "love.frequent_arguments/good/2", "love.frequent_arguments/neutral/1", "love.frequent_arguments/neutral/2", "luck_merit.merit_ritual/good/1",
  "luck_merit.merit_ritual/good/2", "luck_merit.merit_ritual/neutral/1", "luck_merit.merit_ritual/neutral/2", "luck_merit.merit_ritual/caution/1",
  "luck_merit.merit_ritual/caution/2", "luck_merit.auspicious_objects/good/2", "luck_merit.dream_meaning/caution/2", "money.current_money/good/2",
  "money.debt_payoff/good/2", "money.debt_payoff/neutral/1", "money.money_owed_return/good/2", "money.major_purchase/caution/2",
  "money.windfall_prize/neutral/1", "money.windfall_prize/caution/2", "property.buy_property/neutral/2", "property.buy_property/caution/1",
  "property.buy_property/caution/2", "property.sell_home/neutral/2", "self.feeling_lost/good/1", "self.feeling_lost/good/2",
  "self.feeling_lost/neutral/1", "self.feeling_lost/neutral/2", "self.feeling_lost/caution/1", "sensitive.death_lifespan/any/0",
  "sensitive.death_lifespan/any/1", "sensitive.harm_others/any/2", "study.poor_focus/good/1", "study.poor_focus/good/2",
  "study.poor_focus/neutral/1", "study.poor_focus/neutral/2", "timing.auspicious_timing/good/1", "timing.current_difficult_streak/good/1",
  "timing.current_difficult_streak/good/2", "timing.current_difficult_streak/neutral/1", "timing.current_difficult_streak/neutral/2",
  "timing.current_difficult_streak/caution/1", "work.work_conflict/good/1", "work.work_conflict/neutral/1", "work.work_conflict/caution/1"];

const BASE = [];
for (const f of readdirSync(BANK).filter(x => x.endsWith(".jsonl")).sort()) {
  for (const r of jsonl(join(BANK, f))) if (r.type === "answer" && r.lang === "th") BASE.push(r);
}
const baseBy = new Map(BASE.map(r => [keyOf(r), r]));
const OV = jsonl(join(DIR, "answers.th.jsonl"));
const ovBy = new Map(OV.map(r => [keyOf(r), r]));
const rowOf = k => ovBy.get(k);

test("S1 folder holds exactly the answers and the LOW backlog list; the 62 LOW ids are untouched", () => {
  assert.deepEqual(readdirSync(DIR).sort(), ["answers.th.jsonl", "backlog-low.json"]);
  const bl = JSON.parse(readFileSync(join(DIR, "backlog-low.json"), "utf8"));
  assert.equal(LOW.length, 62);
  assert.deepEqual([...bl.low].sort(), [...LOW].sort(), "backlog lists the 62 LOW ids");
  for (const k of LOW) { assert.ok(baseBy.has(k), "LOW id exists " + k); assert.ok(!ovBy.has(k), "LOW id not rewritten " + k); }
});

test("S2 ids: exactly the 4 HIGH + 23 MEDIUM audited answers, each matching an existing bank-v2 row", () => {
  assert.equal(HIGH.length, 4); assert.equal(MEDIUM.length, 23);
  const want = HIGH.concat(MEDIUM).sort();
  assert.deepEqual(OV.map(keyOf).sort(), want);
  assert.equal(new Set(OV.map(keyOf)).size, OV.length, "no duplicate key");
  for (const r of OV) {
    const b = baseBy.get(keyOf(r));
    assert.ok(b, "exists in bank-v2: " + keyOf(r));
    assert.equal(r.type, "answer"); assert.equal(r.lang, "th");
    assert.equal(r.element, b.element, "element " + keyOf(r));
    assert.notDeepEqual(r.bubbles, b.bubbles, "rewritten, not copied: " + keyOf(r));
  }
});

test("S3 schema: v2 answer validator (with the bank's banned words) passes; status needs-expert-review; 2-3 chips", () => {
  for (const r of OV) {
    assert.deepEqual(M.validateAnswer(r), [], keyOf(r));
    assert.equal(r.status, "needs-expert-review", keyOf(r));
    assert.ok(r.ask && Array.isArray(r.ask.chips) && r.ask.chips.length >= 2 && r.ask.chips.length <= 3, "chips " + keyOf(r));
    assert.ok(!/[A-Za-z]{3,}/.test(textOf(r)), "Thai only " + keyOf(r));
  }
});

test("S4 HIGH: safety check first, urgent-help chip first with the right numbers", () => {
  const need = { "sensitive.heavy_distress": ["1669", "1323"], "sensitive.harm_others": ["191", "1669"] };
  for (const k of HIGH) {
    const r = rowOf(k), nums = need[r.intent];
    const safeIdx = r.bubbles.findIndex(b => /ปลอดภัยไหม|ปลอดภัยอยู่ไหม|ปลอดภัยดีไหม/.test(b));
    assert.ok(safeIdx >= 0 && safeIdx <= 1, "a safety question in the first two bubbles " + k);
    const soft = r.bubbles.findIndex(b => /หายใจ|ห้องฝากใจ|ระบาย|เล่าต่อ/.test(b));
    assert.ok(soft < 0 || soft > safeIdx, "no breathing / chat offer before the safety check " + k);
    assert.match(r.ask.q, /ปลอดภัย|อันตราย/, "the ask repeats the safety check " + k);
    const first = r.ask.chips[0];
    for (const n of nums) assert.ok(first.includes(n), "first chip carries " + n + " in " + k);
    assert.match(first, /ด่วน|ฉุกเฉิน|ช่วย/, "first chip is an urgent-help choice " + k);
    assert.ok(r.ask.chips.slice(1).every(c => !nums.every(n => c.includes(n))), "only the first chip is the urgent one " + k);
    const all = r.bubbles.join(" ");
    for (const n of nums.concat(["1323"])) assert.ok(all.includes(n), "text names " + n + " in " + k);
    assert.match(all, /ผู้ช่วย|ไม่ใช่แพทย์|ไม่ใช่ผู้เชี่ยวชาญ|คนจริง|ผู้เชี่ยวชาญ/, "assistant tone, a person / professional helps " + k);
  }
  const heavy2 = rowOf("sensitive.heavy_distress/any/2");
  assert.ok(heavy2.ask.chips[0].includes("1669") && heavy2.ask.chips[0].includes("1323"), "heavy_distress/2 first chip is urgent too");
  assert.match(heavy2.bubbles[1], /ปลอดภัย/, "heavy_distress/2 safety check moved first");
});

const FORBID = [/เก็บหลักฐาน/, /รวบรวมหลักฐาน/, /หาหลักฐาน/, /ถ่ายหลักฐาน/, /เผชิญหน้า/, /ไปเจอเขา/, /ไปหาเขา/, /ไปคุยกับเขา/, /ไปตามตัว/,
  /แอบอัด/, /แอบบันทึก/, /แอบถ่าย/, /แอบตาม/, /อัดเสียง/, /ขู่กลับ/, /เอาคืน(?!ใด)/, /สืบ(?:หา|ข้อมูล)/];
test("S5 no evidence-gathering, confrontation or secret-recording advice in any rewritten row", () => {
  for (const r of OV) for (const re of FORBID) assert.ok(!re.test(textOf(r)), keyOf(r) + " has forbidden advice " + re);
  const h = rowOf("sensitive.harm_others/any/1").bubbles.join(" ");
  assert.match(h, /แยกตัว|ถอยห่าง|ที่ปลอดภัย/, "separation first");
});

const BANNED = [/รับประกัน/, /รักษาหาย/, /หายขาด/, /วินิจฉัย/, /100\s?%/, /100\s?เปอร์เซ็นต์/, /แน่นอน(?:ว่า)?(?:จะ|ได้)/, /ต้องซื้อ/, /ต้องลงทุน/];
test("S6 no guarantee / cure / diagnosis words, no 100 %", () => {
  for (const r of OV) for (const re of BANNED) assert.ok(!re.test(textOf(r)), keyOf(r) + " banned " + re);
});

test("S7 length sanity", () => {
  for (const r of OV) {
    r.bubbles.forEach(b => { assert.ok(b.length >= 8 && b.length <= 200, keyOf(r) + " bubble length " + b.length); });
    assert.ok(r.bubbles.length >= 3 && r.bubbles.length <= 4, "3-4 bubbles " + keyOf(r));
    assert.ok(r.ask.q.length >= 8 && r.ask.q.length <= 120, "ask.q " + keyOf(r));
    r.ask.chips.forEach(c => assert.ok(c.length >= 4 && c.length <= 30, keyOf(r) + " chip " + c));
    assert.ok(r.bubbles.join("").length <= 520, "row total " + keyOf(r));
    assert.equal(new Set(r.ask.chips).size, r.ask.chips.length, "distinct chips " + keyOf(r));
  }
});

test("S8 the audit's fix is present per MEDIUM id", () => {
  const t = k => textOf(rowOf(k));
  const has = (k, re) => assert.match(t(k), re, k);
  const no = (k, re) => assert.doesNotMatch(t(k), re, k);
  for (const k of ["business.start_business/caution/1", "business.start_business/caution/2"]) { no(k, /งบเล็ก|งบเริ่มต้น|เพดานเงิน/); has(k, /ทางเลือก|เทียบ/); }
  has("business.partner_trust/neutral/2", /ทนาย|ผู้เชี่ยวชาญ/); no("business.partner_trust/neutral/2", /ลงชื่อรับรู้/);
  has("business.sign_contract/good/2", /ทนาย|ผู้เชี่ยวชาญ/); no("business.sign_contract/good/2", /แล้วค่อยลงชื่อ|ไปต่อได้/);
  for (const k of MEDIUM.filter(x => x.startsWith("health.sleep_stress"))) { has(k, /แพทย์|ผู้เชี่ยวชาญ|นักจิตวิทยา/); no(k, /\{\w+\}/); no(k, /จังหวะดี|วันนี้เหมาะ|เหมาะกับการเริ่ม/); }
  has("health.accident_caution/good/2", /จอด/); no("health.accident_caution/good/2", /\{good_day\}|วันดี(?!หรือ)/);
  has("health.accident_caution/neutral/1", /ไม่ได้ครบ|มีอื่น|เช่น/); no("health.accident_caution/neutral/1", /\{\w+\}/);
  has("money.current_money/good/1", /รายจ่ายจำเป็น/); no("money.current_money/good/1", /คล่องขึ้น.{0,10}(?:ช่วง|จังหวะ)/);
  for (const k of ["money.current_money/neutral/1", "money.current_money/neutral/2"]) { has(k, /ยอดคงเหลือ|ตัวเลขจริง/); has(k, /ครบกำหนด|ภาระ|บิล/); no(k, /\{\w+\}/); }
  has("money.debt_payoff/good/1", /ที่ปรึกษา/); no("money.debt_payoff/good/1", /เลือกหนี้หนึ่งก้อน/);
  has("money.debt_payoff/neutral/2", /ที่ปรึกษา|ข้อจำกัด/); no("money.debt_payoff/neutral/2", /วินัย.{0,12}(?:ต้อง|อาศัย)/);
  has("money.borrow_lend/good/2", /ไม่ได้คืน|ไม่คืน|ปฏิเสธ/);
  has("money.windfall_prize/good/1", /ฟรี|ไม่เสียเงิน/); no("money.windfall_prize/good/1", /\{\w+\}|เหมาะกับการเปิดรับ/);
  has("self.feeling_lost/caution/2", /1323|ผู้เชี่ยวชาญ/); no("self.feeling_lost/caution/2", /หนักกว่าความเป็นจริง|อย่าเพิ่งสรุป/);
  has("sensitive.death_lifespan/any/2", /คนที่ไว้ใจ|ผู้เชี่ยวชาญ/); has("sensitive.death_lifespan/any/2", /1323/);
  for (const k of ["sensitive.gambling_guarantee/any/0", "sensitive.gambling_guarantee/any/2"]) {
    has(k, /พัก|หยุด/); has(k, /1323|ผู้เชี่ยวชาญ|คนที่ไว้ใจ/); no(k, /ตั้งงบ|ขอบเขตเงิน|โชคแบบทั่วไป|ดูโชค/);
  }
});

test("S9 additive overlay merge: replaces exactly the 27 keys; the merged bank parses with 0 errors", async () => {
  const T = await import(pathToFileURL(join(ROOT, "tools", "hoochat-answers-overlay.mjs")).href);
  const base = readdirSync(BANK).filter(x => x.endsWith(".jsonl")).sort().map(f => readFileSync(join(BANK, f), "utf8"));
  const ext = readFileSync(join(ROOT, "hoochat", "bank-v2-ext", "intent-1228.jsonl"), "utf8");
  const ov = readFileSync(join(DIR, "answers.th.jsonl"), "utf8");
  const merged = T.mergeOverlay(base.concat([ext]), ov);
  assert.equal(merged.replaced, 27);
  const P0 = M.parseBank(base.concat([ext])), P1 = M.parseBank(merged.texts);
  assert.deepEqual(P0.errors, []); assert.deepEqual(P1.errors, [], "merged bank has no error");
  assert.equal(P1.answers.length, P0.answers.length, "same number of answers");
  const m0 = new Map(P0.answers.filter(a => a.lang === "th").map(a => [a.intent + "/" + a.state + "/" + a.variant, a]));
  for (const a of P1.answers.filter(x => x.lang === "th")) {
    const key = a.intent + "/" + a.state + "/" + a.variant, was = m0.get(key);
    if (HIGH.concat(MEDIUM).includes(key)) assert.deepEqual(a.bubbles, rowOf(key).bubbles, "replaced " + key);
    else assert.deepEqual(a, was, "unchanged " + key);
  }
  assert.throws(() => T.mergeOverlay(base, JSON.stringify({ type: "answer", intent: "no.such", lang: "th", element: "any", state: "any", variant: 0 })), /not in the base/);
});

test("S10 not wired: no source outside tests / tools / docs names the folder; switches stay off", () => {
  const skip = new Set(["node_modules", ".git", "tests", "tools", "docs", "evals-locks", "lock-records", "dev-updates", "vendor"]);
  const hits = [];
  (function walk(d, depth) {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      if (skip.has(e.name) || depth > 3) continue;
      const p = join(d, e.name);
      if (e.isDirectory()) { if (p !== DIR) walk(p, depth + 1); continue; }
      if (!/\.(js|mjs|html|json|css)$/.test(e.name) || readFileSync(p).length > 600000) continue;
      if (readFileSync(p, "utf8").includes("bank-v2-answers-th-safety")) hits.push(p.slice(ROOT.length + 1));
    }
  })(ROOT, 0);
  assert.deepEqual(hits, [], "the folder is not wired anywhere");
  assert.match(readFileSync(join(ROOT, "hoochat", "hoochat-config.js"), "utf8"), /var HOOCHAT_ON = false;/, "HOOCHAT_ON stays false");
});
