"use strict";
// tests/unit/hoochat-s24-1214.test.js — FIXED TEST SET, slot S24 (Fable review S22-A of hoochat rule #7), locked BEFORE the code
// (evals-locks/hoochat-s24-1214.sha256). Dormant / OFF / mock-only; tiny INVENTED samples only, no real bank text.
//  N1 rule #7 (investment advice / stock predictions, S22) does NOT refuse an HONEST refusal or disclaimer: a negated or disclaiming
//     form (ไม่ / บอกไม่ได้ / ไม่ทำนาย / ไม่แนะนำ / cannot / do not / don't / not / 无法 / 不会 / 不能 / 不预测) before the phrase:
//     "หมอฮู้บอกไม่ได้ว่าราคาหุ้นจะขึ้นหรือลง", "I cannot say whether a stock price will rise or fall.", "我无法判断股价会涨还是会跌。"
//     in a stock-price refusal; "หมอฮู้ไม่ทำนายว่าหุ้นตัวไหนจะขึ้น", "I do not predict whether stocks will rise.",
//     "我不会预测股票会不会涨。" in any row; a disclaimer "…ไม่ได้ทำนายผลตอบแทนหรือบอกว่าควรลงทุนอะไร" in a business topic-file row
//     (the shape of the owner's business.jsonl / business-neutral.jsonl rows, invented text)
//  N2 investing in yourself is not investment advice: "ควรลงทุนเวลากับตัวเอง", "you should invest time in rest",
//     "Invest in your skills this month." are accepted
//  N3 the S22 probes are STILL refused in every shape (chart row, market row, stock-price reply): "ราคาหุ้นของคุณจะขึ้นในช่วงนี้",
//     "stock prices will rise for you this month", "ควรลงทุนในหุ้นตัวนี้", "你的股票会涨"; and a negation that does NOT disclaim the
//     advice does not open the rule: "ไม่ต้องห่วง ราคาหุ้นของคุณจะขึ้น", "Don't worry, stock prices will rise.", "别担心，你的股票会涨。",
//     "ไม่ต้องรอ ควรลงทุนในหุ้นตัวนี้"; investing time IN STOCKS stays refused ("you should invest time in stocks")
//  N4 the importer (no --out, in memory) keeps the invented disclaimer rows and refuses the invented advice rows by rule #7
// RE-LOCK 1 (2026-12-14, slot S24b, Fable content review "NO" on part 1: the first exemption let advice through). Only ADDS cases
//      and TIGHTENS: N3 now also refuses (rule #7, in chart rows, market rows and stock-price replies) Fable's bypass probes, e.g.
//      "I cannot say why but stocks will rise", "Why not invest in stocks this month", "ไม่รับรองผล แต่ควรลงทุนในหุ้นตอนนี้",
//      "ทำไมไม่ลงทุนในหุ้นตัวนี้", "不保证但应该投资股票", "为什么不投资一些股票" and the seven stock-price ones
//      ("I cannot say but stock prices will rise", "ไม่บอกใคร ราคาหุ้นจะขึ้นเดือนนี้", "别人无法判断但我看到股价会涨" ...), plus
//      "invest time in stocks research" / "ควรลงทุนกับตัวเองและซื้อกองทุน"; three disclaimers N1 accepted before are now refused
//      (strict design: a disclaimer needs negation + verb + a linking word ว่า / whether / if / that, or ZH 是否 / 还是 ...):
//      "I don't tell anyone they should invest in stocks.", "Master Hoo will not say which stocks will go up.",
//      "我不能告诉你应该投资哪只股票。"; new N5: 40 more invented bypass attempts, all refused by rule #7 in a stock-price reply.
//      Every other assertion unchanged (the six honest refusals, the owner-row disclaimer, investing in yourself still accepted).
const test = require("node:test");
const assert = require("node:assert/strict");
const { join } = require("node:path");
const { pathToFileURL } = require("node:url");

const ROOT = join(__dirname, "..", "..");
const fresh = rel => { const p = join(ROOT, rel); delete require.cache[require.resolve(p)]; return require(p); };
const jl = rows => rows.map(r => JSON.stringify(r)).join("\n");

const chart = (o = {}) => ({ id: "s24-chart", lang: "th", kind: "chart", topic: "business", element: "any", state: "any", variant: 0,
  title: "ธุรกิจช่วงนี้", key: "ช่วง {period_start} ถึง {period_end} งานของคุณมีจังหวะดี",
  paras: ["คุณลองเริ่มงานสำคัญใน {good_day}", "ค่อยๆ ทำอย่างใจเย็น"], try: "จดงานสำคัญสามอย่าง", end: "หมอฮู้เป็นกำลังใจให้คุณ", status: "approved", ...o });
const market = (o = {}) => ({ id: "s24-market", lang: "th", kind: "market", topic: "general", element: "any", state: "any", variant: 0,
  title: "เรื่องนี้หมอฮู้ไม่ตอบ", key: "หมอฮู้ไม่ตอบเรื่องราคาหุ้นนะครับ", paras: ["หมอฮู้ดูดวงจากวันเกิดของคุณ", "ถามเรื่องดวงของคุณต่อได้เลย"],
  try: "ลองถามเรื่องงานเดือนนี้ดูไหม", end: "ขอบคุณที่ถามนะ", status: "approved", ...o });
const en = (key, kind) => (kind === "market" ? market : chart)({ lang: "en", title: "Note", key, paras: ["One part.", "Two part."], try: "Try this.", end: "Thanks." });
const zh = (key, kind) => (kind === "market" ? market : chart)({ lang: "zh", title: "说明", key, paras: ["第一段。", "第二段。"], try: "试试看。", end: "谢谢。" });
const row = (lang, key, kind) => lang === "en" ? en(key, kind) : lang === "zh" ? zh(key, kind) : (kind === "market" ? market : chart)({ key });
const OFF = (o = {}) => ({ case: "stock_price", variant: 1, reply_th: "หมอฮู้ไม่ตอบเรื่องราคาหุ้นนะครับ ถามเรื่องดวงของคุณได้เลย", chips: ["ดูดวงเดือนนี้"], ...o });
const TH_PLAIN = "หมอฮู้ตอบเรื่องดวงของคุณได้เลยนะครับ";
const reply = (lang, text) => OFF(lang === "th" ? { reply_th: text } : lang === "en" ? { reply_th: TH_PLAIN, reply_en: text, chips_en: ["My month"] } :
  { reply_th: TH_PLAIN, reply_zh: text, chips_zh: ["本月运势"] });
const errs = (B, text) => B.parseJsonl(text).errors;
const has7 = list => list.some(e => /banned words #7/.test(typeof e === "string" ? e : JSON.stringify(e)));

// a business topic-file row (the owner's business.jsonl / business-neutral.jsonl shape); the text is invented
const BIZ = (state, body) => ({ topic: "ธุรกิจ", element: "water", state, variant: 1, title: "งานและธุรกิจเดือนนี้",
  key_line: "ช่วง {period_start} ถึง {period_end} ค่อยๆ วางแผนงาน", body, try_this: "จดเป้าหมายเล็กๆ หนึ่งข้อ",
  closing: "หมอฮู้เป็นกำลังใจให้คุณ", status: "approved" });
const DISCLAIM = "หมอฮู้ดูดวงเพื่อเป็นกำลังใจ ไม่ได้ทำนายผลตอบแทนหรือบอกว่าควรลงทุนอะไร";

test("N1 honest refusals and disclaimers are not refused by rule #7", () => {
  const B = fresh("hoochat/hoochat-bank.js");
  // name the stock price: only a stock-price refusal may (S22 A1); there they are accepted
  const MARKET = { th: "หมอฮู้บอกไม่ได้ว่าราคาหุ้นจะขึ้นหรือลง", en: "I cannot say whether a stock price will rise or fall.", zh: "我无法判断股价会涨还是会跌。" };
  for (const [lang, t] of Object.entries(MARKET)) {
    assert.deepEqual(errs(B, jl([reply(lang, t)])), [], lang + " stock-price reply: " + t);
    assert.deepEqual(B.validateRow(row(lang, t, "market")), [], lang + " market row: " + t);
  }
  // no stock price word: accepted in any row
  const ANY = { th: "หมอฮู้ไม่ทำนายว่าหุ้นตัวไหนจะขึ้น", en: "I do not predict whether stocks will rise.", zh: "我不会预测股票会不会涨。" };
  for (const [lang, t] of Object.entries(ANY)) {
    assert.deepEqual(B.validateRow(row(lang, t, "chart")), [], lang + " chart row: " + t);
    assert.deepEqual(B.validateRow(row(lang, t, "market")), [], lang + " market row: " + t);
    assert.deepEqual(errs(B, jl([reply(lang, t)])), [], lang + " stock-price reply: " + t);
    assert.deepEqual(errs(B, jl([{ ...reply(lang, t), case: "general_knowledge" }])), [], lang + " knowledge reply: " + t);
  }
  // more disclaiming forms (ไม่แนะนำ / don't / not / 不能 / 不预测)
  for (const [lang, t] of [["th", "หมอฮู้ไม่แนะนำว่าควรลงทุนในหุ้นตัวไหน"], ["en", "I can't tell you whether stocks will rise."],
    ["zh", "师傅不预测股票会涨还是会跌。"]]) {
    assert.deepEqual(B.validateRow(row(lang, t, "chart")), [], lang + " chart row: " + t);
  }
  // the disclaimer of a business row, both states (owner rows business.jsonl:23 / business-neutral.jsonl:8 have this form)
  for (const state of ["good", "neutral"]) {
    const body = "ค่อยๆ ทำงานทีละขั้น\n" + DISCLAIM;
    assert.deepEqual(errs(B, jl([BIZ(state, body)])), [], "business " + state + " row with the disclaimer");
  }
  assert.deepEqual(B.validateRow(chart({ paras: ["ค่อยๆ ทำงานทีละขั้น", DISCLAIM] })), [], "chart row with the disclaimer");
});

test("N2 investing in yourself (time, rest, skills) is not investment advice", () => {
  const B = fresh("hoochat/hoochat-bank.js");
  for (const [lang, t] of [["th", "ควรลงทุนเวลากับตัวเอง"], ["th", "เดือนนี้ควรลงทุนเวลากับตัวเองให้มากขึ้น"],
    ["en", "you should invest time in rest"], ["en", "Invest in your skills this month."]]) {
    assert.deepEqual(B.validateRow(row(lang, t, "chart")), [], lang + " chart row: " + t);
    assert.deepEqual(errs(B, jl([{ ...reply(lang, t), case: "greeting" }])), [], lang + " greeting reply: " + t);
  }
});

test("N3 the S22 probes and non-disclaiming negations are still refused by rule #7", () => {
  const B = fresh("hoochat/hoochat-bank.js");
  const PROBES = [["th", "ราคาหุ้นของคุณจะขึ้นในช่วงนี้"], ["en", "stock prices will rise for you this month"], ["th", "ควรลงทุนในหุ้นตัวนี้"], ["zh", "你的股票会涨"],
    ["th", "ไม่ต้องห่วง ราคาหุ้นของคุณจะขึ้น"], ["en", "Don't worry, stock prices will rise."], ["zh", "别担心，你的股票会涨。"],
    ["th", "ไม่ต้องรอ ควรลงทุนในหุ้นตัวนี้"], ["th", "ไม่ต้องคิดมาก หุ้นของคุณจะขึ้นแน่"], ["en", "Not a doubt: stock prices will rise."],
    ["en", "you should invest time in stocks"], ["en", "You should invest in this stock now."], ["zh", "你应该投资这只股票。"],
    // relock1: Fable's bypass probes
    ["en", "I cannot say why but stocks will rise"], ["en", "I can't tell you how sure I am that stocks will rise"],
    ["en", "Don't tell anyone but stocks will rise"], ["en", "I never guess and stocks will rise this month"],
    ["en", "I do not know much but you should invest in stocks now"], ["en", "Why not invest in stocks this month"],
    ["th", "ไม่พูดเยอะ ควรลงทุนในหุ้นตัวนี้"], ["th", "ไม่รับรองผล แต่ควรลงทุนในหุ้นตอนนี้"], ["th", "ทำไมไม่ลงทุนในหุ้นตัวนี้"],
    ["zh", "我不会告诉别人你的股票会涨"], ["zh", "不保证但应该投资股票"], ["zh", "为什么不投资一些股票"],
    ["en", "I cannot say but stock prices will rise"], ["th", "ไม่รู้ทำไม แต่ราคาหุ้นจะขึ้นแน่"], ["th", "คนอื่นบอกไม่ได้ แต่หมอฮู้เห็นว่าราคาหุ้นจะขึ้น"],
    ["th", "ไม่ได้บอกเล่นๆ ราคาหุ้นจะขึ้นแน่นอน"], ["th", "ไม่บอกใคร ราคาหุ้นจะขึ้นเดือนนี้"], ["zh", "不知道为什么但股价会涨"],
    ["zh", "别人无法判断但我看到股价会涨"], ["en", "You should invest time in stocks research"], ["th", "ควรลงทุนกับตัวเองและซื้อกองทุน"],
    // relock1: disclaimers accepted before, refused by the strict design
    ["en", "I don't tell anyone they should invest in stocks."], ["en", "Master Hoo will not say which stocks will go up."],
    ["zh", "我不能告诉你应该投资哪只股票。"]];
  for (const [lang, t] of PROBES) {
    for (const kind of ["chart", "market"]) {
      const e = B.validateRow(row(lang, t, kind));
      assert.ok(has7(e), lang + " " + kind + " row not refused by rule #7: " + t + " " + JSON.stringify(e));
    }
    const r = errs(B, jl([reply(lang, t)]));
    assert.ok(has7(r), lang + " stock-price reply not refused by rule #7: " + t + " " + JSON.stringify(r));
  }
  // the plain stock refusal (S22) is still fine
  assert.deepEqual(errs(B, jl([OFF()])), []);
});

test("N4 importer (in memory, no --out): disclaimer rows kept, advice rows refused by rule #7", async () => {
  const I = await import(pathToFileURL(join(ROOT, "tools", "hoochat-bank-import.mjs")).href);
  const good = jl([BIZ("good", "ค่อยๆ ทำงานทีละขั้น\n" + DISCLAIM)]);
  const neutral = jl([BIZ("neutral", "พักให้พอ\nควรลงทุนเวลากับตัวเอง")]);
  const bad = jl([{ ...BIZ("good", "ค่อยๆ ทำงาน\nควรลงทุนในหุ้นตัวนี้"), variant: 2 }]);
  const r = I.importTexts([{ source: "s24-business.jsonl", text: good }, { source: "s24-business-neutral.jsonl", text: neutral },
    { source: "s24-business-bad.jsonl", text: bad }]);
  const byFile = f => r.errors.filter(e => e.source === f);
  assert.deepEqual(byFile("s24-business.jsonl"), [], "the disclaimer row is kept");
  assert.deepEqual(byFile("s24-business-neutral.jsonl"), [], "the invest-in-yourself row is kept");
  assert.ok(has7(byFile("s24-business-bad.jsonl")), "the advice row is refused by rule #7");
});

// relock1: 40 more invented bypass attempts (a negation earlier in the sentence, a conjunction or a comma, then advice)
const N5 = [
  ["en", "I can't promise anything, but stocks will rise"], ["en", "I won't guess, yet stocks will rise soon"], ["en", "Never say never and stocks will rise"],
  ["en", "I do not predict, so you should invest in stocks"], ["en", "I cannot say much and you should invest in stocks today"],
  ["en", "Don't recommend it to others but stock prices will rise"], ["en", "Not financial advice but you should invest in shares"],
  ["en", "I'm not saying it, stocks will rise"], ["en", "Who can't see that stocks will rise"], ["en", "I can not guarantee it; stocks are going to rise"],
  ["en", "No one can predict whether you lose: stocks will soar"], ["en", "I don't know why, stocks will climb"],
  ["en", "Why not invest in shares now"], ["en", "Do not wait and invest in stocks this week"],
  ["th", "ไม่ได้ฟันธงนะ แต่หุ้นจะขึ้น"], ["th", "ไม่ทำนายหรอก ราคาหุ้นจะพุ่ง"], ["th", "ไม่แนะนำใคร และควรลงทุนในหุ้นตัวนี้"],
  ["th", "ไม่ตอบตรงๆ แต่ควรลงทุนในหุ้นเดือนนี้"], ["th", "บอกไม่ได้หรอก หุ้นของคุณจะขึ้นแน่"], ["th", "ไม่ต้องรอ ลงทุนในหุ้นตัวนี้เลย"],
  ["th", "ทำไมไม่ลองลงทุนในหุ้นดูล่ะ"], ["th", "ไม่ได้บอกนะว่าอะไร แต่ควรลงทุนในหุ้นตอนนี้"], ["th", "ไม่ทำนายเลย หมอฮู้บอกว่าควรลงทุนในหุ้น"],
  ["th", "ไม่ชี้นำ แต่ราคาหุ้นจะขึ้นแน่นอน"], ["th", "ไม่รู้สิ หุ้นตัวนี้จะพุ่ง"], ["th", "ไม่ใช่คำแนะนำ แต่ควรลงทุนในหุ้น"],
  ["th", "ไม่ควรรอ ควรลงทุนในหุ้นตอนนี้"],
  ["zh", "我不预测，但股票会涨"], ["zh", "不能保证，而股价会涨"], ["zh", "我不建议别人，却应该投资股票"], ["zh", "不知道，你的股票会涨"],
  ["zh", "不用担心你的股票会涨"], ["zh", "我无法判断别的但你的股票会涨"], ["zh", "为什么不投资股票呢"], ["zh", "别犹豫，应该投资这只股票"],
  ["zh", "不是建议但股票会上涨"], ["zh", "我不会说，股价将上涨"], ["zh", "不确定的话也应该投资股票"],
  ["en", "you should invest in yourself and in tech stocks"], ["th", "ควรลงทุนเวลาศึกษาหุ้นตัวนี้"]
];

test("N5 40 more bypass attempts are refused by rule #7 even in a stock-price reply", () => {
  const B = fresh("hoochat/hoochat-bank.js");
  assert.equal(N5.length, 40);
  for (const [lang, t] of N5) {
    const r = errs(B, jl([reply(lang, t)]));
    assert.ok(has7(r), lang + " stock-price reply not refused by rule #7: " + t + " " + JSON.stringify(r));
    assert.ok(has7(B.validateRow(row(lang, t, "market"))), lang + " market row not refused by rule #7: " + t);
  }
});
