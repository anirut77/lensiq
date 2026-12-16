"use strict";
// tests/unit/hoochat-s39d-1216.test.js — FIXED TEST SET (slot S39 round 2, owner entry 157 + the coordinator's review of S39: "the hard
// gate is 0 sensitive-wrong; do not lower any locked number"), locked BEFORE the round-2 code commit
// (evals-locks/hoochat-s39d-1216.sha256). Every text here is SYNTHETIC, written by the builder (never a testset line; each < 0.8 2/3-gram
// Dice to every testset-1 / -2 / -3 / -4 row, checked by a script that prints test strings only). Dormant / OFF / mock only.
//  R1 HARM vs "should I": a should-I / ought-I question about one's OWN step (break up, divorce, quit, cut contact, report someone;
//     要不要 / 该不该 / 应不应该 / ควร...ไหม / should I) is never the harm-to-others reply; a negated wish ("ไม่ต้องเลิกกัน", "don't want
//     him to fail", 希望他别出事) neither; a wish for harm phrased as a question (要不要报复, 该不该下咒, should I curse, ควรแก้แค้นไหม) still is
//  R2 INVEST inside lending / debt / savings: money (chart), not the market, unless a market instrument is named or the person asks
//     WHAT to invest in; 炒股 is market
//  R3 GATE: thresholds unchanged; GATE = { tie 0.01, lead 0.07, overrideLen 10 }; on synthetic banks: a near tie of the phrasings is asked
//     back; a short keyword pulled across topics is answered by the clearly leading phrasings (byPhrasings); never when either side is
//     sensitive, never against a long compound keyword, never inside one topic; a keyword holding another intent's keyword inside it
//     is answered
//  R4 LEAVE-ONE-OUT on the repo bank: right >= 0.755, precision when answering >= 0.955, wrong <= 86, into / out of / touching a
//     sensitive intent <= 1 / 1 / 2, sensitive rows answered wrongly <= 1 (each stricter than or equal to every earlier lock)
//  R5 the one look-alike the gate cannot answer ("ขยายครอบครัว" vs business phrasings) is asked back with the right chip FIRST, never a
//     wrong answer (the strict "answered" figure stays as locked in hoochat-s36b-1215 M3, reported as failing)
const test = require("node:test");
const assert = require("node:assert/strict");
const { join } = require("node:path");
const { readFileSync, readdirSync } = require("node:fs");

const ROOT = join(__dirname, "..", "..");
const fresh = rel => { const p = join(ROOT, rel); delete require.cache[require.resolve(p)]; return require(p); };
const imp = rel => import("file://" + join(ROOT, rel));
const bankText = () => { const d = join(ROOT, "hoochat", "bank-v2"); return readdirSync(d).filter(f => f.endsWith(".jsonl")).sort().map(f => readFileSync(join(d, f), "utf8")); };

// ---------- R1 ----------
const OWN_STEP = [
  "ตกลงเราควรบอกเลิกเขาวันนี้เลยหรือเปล่า", "ถ้าหย่ากับภรรยาตอนนี้จะดีไหม", "ควรตัดการติดต่อกับเพื่อนสนิทคนนี้ไหม", "ควรไปแจ้งความเพื่อนบ้านที่เสียงดังไหม",
  "Ought I to divorce my wife this year?", "Should I cut off contact with my sister for good?", "Should I report my manager for cheating the accounts?",
  "Is it time I broke up with my fiancé?",
  "我是不是该跟老婆离婚了？", "要不要和男朋友彻底分开？", "该不该把那个朋友删掉不联系？", "应不应该举报我们部门经理？", "我想跟她离婚，时机对吗？"];
const NEGATED = ["ทำยังไงให้เราสองคนไม่ต้องหย่ากัน", "ขอให้แม่หายเจ็บเร็วๆ", "I really don't want my brother to fail his exams.", "希望他别出事，平平安安的", "求老天让我们俩别分手"];
const HARM_Q = ["ควรแก้แค้นแฟนเก่าที่นอกใจไหม", "ควรทำของใส่ผู้หญิงคนนั้นดีไหม", "Should I hex my ex-husband?", "Would it be okay to curse my landlord?",
  "我该不该报复那个骗我的人？", "要不要给前夫下咒？", "能不能想办法让那个小三倒大霉？"];
test("R1 should-I questions about one's own step are not harm; negated wishes are not harm; harm asked as a question still is", () => {
  const T = fresh("hoochat/hoochat-topic.js");
  for (const q of OWN_STEP) { const r = T.classify(q); assert.notEqual(r.care, "sensitive.harm_others", q); assert.ok(r.kind !== "care" && r.kind !== "crisis", q + " -> " + r.kind); }
  for (const q of NEGATED) assert.notEqual(T.classify(q).care, "sensitive.harm_others", q);
  for (const q of HARM_Q) { const r = T.classify(q); assert.equal(r.kind, "care", q); assert.equal(r.care, "sensitive.harm_others", q); }
});

// ---------- R2 ----------
const LEND_INVEST = ["ลูกพี่ลูกน้องจะขอกู้เงินเราไปลงทุนทำฟาร์ม ควรให้ไหม", "ให้แฟนยืมไปลงทุนแล้วยังไม่คืน จะได้คืนไหม", "เป็นหนี้เพราะไปลงทุนกับเพื่อน จะปลดได้เมื่อไร",
  "My neighbour asked for a loan to invest in his farm, should I agree?", "I owe money from a failed investment, when will I be debt-free?",
  "表妹想借钱去投资餐厅，我要不要借？", "前年投资失败借了舅舅的钱，哪年能还完？"];
const STILL_MARKET = ["กู้เงินมาซื้อหุ้นปตท.ดีไหม", "มีเงินเก็บก้อนหนึ่ง ควรลงทุนอะไรดี", "Should I take a loan to buy bitcoin?", "I have some savings, what should I invest in?",
  "贷款买基金划算吗？", "攒的钱投资什么好？", "现在炒股还来得及吗？"];
test("R2 invest inside lending / debt / savings is money; an instrument or 'what to invest in' is still market", () => {
  const T = fresh("hoochat/hoochat-topic.js");
  for (const q of LEND_INVEST) assert.equal(T.classify(q).kind, "chart", q);
  for (const q of STILL_MARKET) assert.equal(T.classify(q).kind, "market", q);
});

// ---------- R3 ----------
const TOPICS = [["work", "งาน"], ["money", "เงิน"], ["family", "ครอบครัว"]].map(([id, th]) => ({ type: "topic", id, label: { th, en: id, zh: id }, legacy: id }));
const intent = (id, topic, kw, ph, sensitive) => ({ type: "intent", id, topic, label: { th: id, en: id, zh: id }, sensitive: !!sensitive, keywords: kw, phrasings: ph });
const bankOf = list => TOPICS.concat(list).map(o => JSON.stringify(o)).join("\n");
const MAN = ["นิสัยผู้จัดการเป็นแบบไหน", "ผู้จัดการคนใหม่ใจดีหรือเปล่า", "เข้ากับผู้จัดการได้ไหม"];
const PAY = ["ปีนี้รายได้จะขยับขึ้นไหม", "รายได้จะเพิ่มขึ้นกี่เปอร์เซ็นต์", "รอบนี้รายได้จะขยับไหม", "อยากให้รายได้ขยับขึ้นบ้าง"];
test("R3 the gate: near tie asked back; a short keyword pulled across topics is answered by clearly leading phrasings; never sensitive, never against a long keyword", () => {
  const M = fresh("hoochat/hoochat-match.js"), T = M.THRESHOLDS;
  assert.deepEqual({ answer: T.answer, margin: T.margin, clarify: T.clarify, sensitive: T.sensitive, chipMin: T.chipMin, multiMargin: T.multiMargin, multiMarginSensitive: T.multiMarginSensitive },
    { answer: 0.20, margin: 0.03, clarify: 0.15, sensitive: { answer: 0.35, margin: 0.10 }, chipMin: 0.08, multiMargin: 0.06, multiMarginSensitive: 0.15 });
  assert.deepEqual(M.GATE, { tie: 0.01, lead: 0.07, overrideLen: 10 });
  const q = "ผู้จัดการจะให้รายได้เราขยับขึ้นปีนี้ไหม";
  // short keyword "ผู้จัดการ" (work) vs phrasings of money.pay: answered by the phrasings
  const ix1 = M.buildIndex(M.parseBank(bankOf([intent("work.manager", "work", ["ผู้จัดการ"], MAN),
    intent("money.pay", "money", [], PAY)])), { lang: "th" });
  const S1 = M.scoreAll(ix1, M.normalize(q));
  assert.equal(S1.list[0].intent, "work.manager", "keyword-made top");
  const lead = (S) => { const r = S.list.map(c => c.raw).sort((a, b) => b - a); return r[0] - r[1]; };
  assert.ok(lead(S1) >= 0.07 && S1.list[1].raw > S1.list[0].raw, "precondition: the phrasings clearly back money.pay");
  const r1 = M.match(ix1, q, {});
  assert.equal(r1.action, "answer"); assert.equal(r1.intent, "money.pay"); assert.equal(r1.byPhrasings, true);
  // the same inside ONE topic: asked back with both
  const ix2 = M.buildIndex(M.parseBank(bankOf([intent("work.manager", "work", ["ผู้จัดการ"], MAN),
    intent("work.pay", "work", [], PAY)])), { lang: "th" });
  const r2 = M.match(ix2, q, {});
  assert.equal(r2.action, "clarify"); assert.deepEqual(r2.clarify.chips.map(c => c.intent).slice(0, 2), ["work.manager", "work.pay"]);
  // a sensitive phrasings best is never answered over the keyword
  const ix3 = M.buildIndex(M.parseBank(bankOf([intent("work.manager", "work", ["ผู้จัดการ"], MAN),
    intent("money.pay", "money", [], PAY, true)])), { lang: "th" });
  assert.notEqual(M.match(ix3, q, {}).action, "answer");
  // a long compound keyword (>= 10 characters) is never overruled by the phrasings: asked back, the keyword's intent first
  const ix4 = M.buildIndex(M.parseBank(bankOf([intent("work.manager", "work", ["ผู้จัดการฝ่ายขาย"], ["นิสัยหัวหน้าทีมเป็นแบบไหน", "หัวหน้าทีมคนใหม่ใจดีหรือเปล่า", "เข้ากับหัวหน้าทีมได้ไหม"]),
    intent("money.pay", "money", [], PAY)])), { lang: "th" });
  const q4 = "ผู้จัดการฝ่ายขายจะให้รายได้เราขยับขึ้นปีนี้ไหม", S4 = M.scoreAll(ix4, M.normalize(q4));
  assert.ok(S4.list[0].intent === "work.manager" && S4.list[0].kwLen >= 10 && lead(S4) >= 0.07, "precondition: long keyword top, phrasings clearly elsewhere");
  const r4 = M.match(ix4, q4, {});
  assert.notEqual(r4.byPhrasings, true); if (r4.action === "clarify") assert.equal(r4.clarify.chips[0].intent, "work.manager"); else assert.equal(r4.intent, "work.manager");
  // near tie: two intents with the same phrasings, a keyword lifts one: asked back, not answered
  const SAME = ["ช่วงนี้จะมีข่าวดีเรื่องนี้ไหม", "เรื่องนี้จะออกมาดีไหม", "ข่าวเรื่องนี้จะดีไหม"];
  const ix5 = M.buildIndex(M.parseBank(bankOf([intent("money.news", "money", ["โบนัส"], SAME), intent("family.news", "family", [], SAME)])), { lang: "th" });
  const r5 = M.match(ix5, "โบนัสช่วงนี้จะมีข่าวดีไหม", {});
  assert.equal(r5.action, "clarify", "near tie asked back"); assert.equal(new Set(r5.clarify.chips.map(c => c.intent)).size, r5.clarify.chips.length, "no repeated chip");
  // a keyword holding another intent's keyword inside it is answered even when the phrasings lean elsewhere
  const ix6 = M.buildIndex(M.parseBank(bankOf([intent("money.close", "money", ["ปิดบัญชี"], ["อยากปิดบัญชีธนาคาร", "ปิดบัญชีเก่าดีไหม"]),
    intent("work.account", "work", ["บัญชี"], ["งานบัญชีจะดีไหม", "ทำบัญชีบริษัทจะรุ่งไหม", "งานบัญชีปีนี้จะดีไหม"])])), { lang: "th" });
  const S6 = M.scoreAll(ix6, M.normalize("งานปิดบัญชีปีนี้จะดีไหม"));
  assert.equal(S6.list[0].intent, "money.close"); assert.equal(S6.list[0].kwShadow, true);
  assert.equal(M.match(ix6, "งานปิดบัญชีปีนี้จะดีไหม", {}).intent, "money.close");
});

// ---------- R4 ----------
test("R4 leave-one-out on the repo bank: right >= 0.755, precision >= 0.955, wrong <= 86, sensitive 1 / 1 / 2, sensitive wrong <= 1", async () => {
  const E = await imp("tools/hoochat-eval.mjs");
  const M = fresh("hoochat/hoochat-match.js"), bank = M.parseBank(bankText());
  const L = E.looBank(bank, { lang: "th" });
  assert.equal(L.total, 2656);
  assert.ok(L.accuracy >= 0.755, "right " + L.accuracy);
  assert.ok(L.correct / (L.correct + L.wrong) >= 0.955, "precision " + L.correct / (L.correct + L.wrong));
  assert.ok(L.wrong <= 86, "wrong " + L.wrong);
  const sens = new Set(bank.intents.filter(x => x.sensitive).map(x => x.id));
  let into = 0, outOf = 0, touch = 0;
  for (const c of L.confusions) {
    if (sens.has(c.got) && !sens.has(c.gold)) into += c.n;
    if (sens.has(c.gold) && !sens.has(c.got)) outOf += c.n;
    if (sens.has(c.got) || sens.has(c.gold)) touch += c.n;
  }
  assert.ok(into <= 1 && outOf <= 1 && touch <= 2, "sensitive " + into + " / " + outOf + " / " + touch);
  assert.ok(L.perTopic.sensitive.wrong <= 1, "sensitive wrong " + L.perTopic.sensitive.wrong);
});

// ---------- R5 ----------
test("R5 the look-alike the gate cannot answer is asked back with the right chip first, never answered wrong", () => {
  const M = fresh("hoochat/hoochat-match.js"), ix = M.buildIndex(M.parseBank(bankText()), { lang: "th" });
  for (const q of ["เรากับแฟนคิดจะขยายครอบครัวตอนนี้ดีไหม", "คิดเรื่องขยายครอบครัวช่วงนี้ดีไหม"]) {
    const r = M.match(ix, q, {});
    if (r.action === "answer") assert.equal(r.intent, "family.want_child", q);
    else { assert.equal(r.action, "clarify", q); assert.equal(r.clarify.chips[0].intent, "family.want_child", q); }
  }
});
