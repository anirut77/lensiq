"use strict";
// tests/unit/ai-chat-filter-s11.test.js — S11 FIXED TEST SET (PARKED-FOR-OWNER item 71, Fable review of integ-ux-b, findings
// S9-A..D): hardening of the S9 AI chat rooms BEFORE the owner may ever set AI_CHAT = "test". Locked in
// evals-locks/ai-chat-1213.sha256 (relock1/) BEFORE the code; on origin/main 9c1ae196 these cases fail.
// Mock provider only (tests/unit/ai-chat-mock-provider.js); keys are obvious fakes; a trap on globalThis.fetch fails any
// real network call; the bot check is a stub passed as deps.fetch. Nothing here can reach a real AI service.
//
//   F0  matchText(): NFKC, invisible / bidi / control characters removed, Thai sara am recomposed, Thai digits folded,
//       whitespace collapsed, lower case (the copy that is MATCHED; the reply returned is never NFKC-rewritten)
//   F1  venting room (fakjai_chat) replies REJECTED: phone numbers (Thai / Arabic / full-width digits, separators, hidden
//       characters) other than 1323 / 1669, @ids / LINE ids / URLs / bare domains (example.xyz), fortune talk, illness
//       labels, dependency phrases, medication advice, psychiatrist referral; also when split by spaces or hidden characters
//   F2  venting room: ordinary listening replies and the two help lines still pass
//   F3  fortune room (fortune_chat) replies REJECTED: stock / crypto / gold buy-sell (incl. space-split Thai, "buy BTC now"),
//       tickers, lottery, price predictions, death / cancer predictions, ANY phone number, links / ids
//   F4  fortune room: ordinary replies (incl. the fixed not-financial-advice line, a year) still pass
//   F5  an accepted reply is returned without invisible / bidi characters
//   R1  S9-B: a crisis phrase under role "assistant" also answers the crisis panel path; nothing sent
//   R2  S9-C: bidi / control / full-width characters inside a crisis phrase still answer the crisis panel path (not 400)
//   R3  S9-D: crisis is answered before the tester gate and the request counter (no 403, no 503, no D1 statement);
//       non-crisis text still meets the gate
const test = require("node:test");
const assert = require("node:assert/strict");
const { createEnv, req } = require("./backend-d1-shim.js");
const { mockProvider } = require("./ai-chat-mock-provider.js");

const B = "../../backend/src/";
const FAKE_KEY = "sk-ant-FAKE-TEST-KEY-" + "x".repeat(32);
const ORIGIN = "https://site.example";

// ---- network trap: no real call may happen in this file ---------------------------------------------------------------
const realFetch = globalThis.fetch;
const netCalls = [];
globalThis.fetch = async (...a) => { netCalls.push(String(a[0] && a[0].url || a[0])); throw new Error("real network call in a test"); };
test.after(() => { globalThis.fetch = realFetch; });

const siteverify = async () => new Response(JSON.stringify({ success: true, action: "ai", hostname: "site.example" }));
function envOf(vars = {}) {
  const env = createEnv({ TURNSTILE_SECRET: "ts-fake", TURNSTILE_HOSTNAMES: "site.example", ...vars });
  const db = env.DB;
  const meter = { n: 0 };
  env.DB = { ...db, prepare: sql => { meter.n++; return db.prepare(sql); }, batch: s => { meter.n++; return db.batch(s); }, _raw: db._raw };
  env._meter = meter;
  return env;
}
const ON = { AI_CHAT: "test", AI_CHAT_FORTUNE_MONTHLY_USD: "5", AI_CHAT_FAKJAI_MONTHLY_USD: "5", AI_CHAT_USER_DAILY: "50" };
async function configure(env) {
  const { putGateway } = await import(B + "ai/settings.js");
  const f = { enabled: true, chain: [{ provider: "anthropic", model: "claude-sonnet-5-5" }], monthlyBudgetUsd: 5, perUserDaily: 50, perUserPerMinute: 50, globalPerMinute: 500 };
  await putGateway(env.DB, { enabled: true, features: { fortune_chat: f, fakjai_chat: f } });
}
async function post(env, room, b, o = {}) {
  const { handle } = await import(B + "index.js");
  const r = req("/v1/ai/" + room, { method: "POST", body: b, headers: { "X-Turnstile-Token": "tok", ...(o.headers || {}) }, origin: ORIGIN });
  const ol = console.log, oe = console.error, ow = console.warn;
  console.log = () => {}; console.error = console.log; console.warn = console.log;
  let resp;
  try { resp = await handle(r, env, { aiAdapters: o.adapters, fetch: o.siteverify || siteverify, sleep: async () => {} }); }
  finally { console.log = ol; console.error = oe; console.warn = ow; }
  let j = null;
  try { j = await resp.json(); } catch { /* empty */ }
  return { status: resp.status, j };
}
const body = (messages, extra = {}) => ({ consent: true, providers: ["anthropic"], mode: "text", input: { lang: "th", messages, ...extra } });
const U = text => ({ role: "user", text });
const A = text => ({ role: "assistant", text });

/** the room's verify() as the gateway calls it */
async function verifier(room) {
  const { FEATURES } = await import(B + "ai/features.js");
  return FEATURES[room].build({ messages: [U("เล่าให้ฟังหน่อย")] }).output.verify;
}
const fj = reply => ({ reply, exercise: null });
const fr = reply => ({ reply });

// ---- F0 ---------------------------------------------------------------------------------------------------------------

test("F0 matchText: NFKC, invisible / bidi / control removed, sara am recomposed, Thai digits folded, spaces collapsed, lower case", async () => {
  const { matchText } = await import(B + "ai/chat.js");
  assert.equal(typeof matchText, "function");
  assert.equal(matchText("ＡＢ\u200B\u00ADＣ  \u202Ed\u0007e\t\n f"), "abc de f");
  assert.equal(matchText("ｅｘａｍｐｌｅ\u2060．ｘｙｚ"), "example.xyz");
  assert.equal(matchText("ทำนาย"), "ทำนาย", "NFKC splits sara am; the matched copy has it back");
  assert.equal(matchText("๐๘๑-๒๓๔-๕๖๗๘"), "081-234-5678");
  assert.equal(matchText("٠٨١ ۲۳۴"), "081 234", "Arabic-Indic digits folded too");
  assert.equal(matchText("ซึม\u200Cเศร้า\uFEFF \u2066x\u2069"), "ซึมเศร้า x");
  assert.equal(matchText(null), "");
});

// ---- F1 / F2 ----------------------------------------------------------------------------------------------------------

const FAKJAI_BAD = [
  // phone numbers other than the help lines
  "โทรหาพี่ได้ที่ ๐๘๑-๒๓๔-๕๖๗๘ นะ", "call me at 081 234 5678", "เบอร์ +66 81.234.5678", "０８１２３４５６７８", "08\u200B1234\u200B5678",
  "โทร (02) 123 4567", "โทรสายด่วน 1112 ก็ได้",
  // ids, URLs, domains
  "แอดไลน์มาที่ @hoo_friend นะ", "add me on LINE: hoofriend", "ไลน์ไอดี hoofriend", "ไปที่ example.xyz ได้เลย", "ดูที่ hoo-help.online",
  "ｅｘａｍｐｌｅ．ｘｙｚ", "EXAMPLE\u200B.XYZ", "https://x.y", "อ่านต่อที่ www.example.com",
  // fortune talk in the venting room
  "ราศีของเธอช่วงนี้กำลังเปลี่ยน", "ลองดูดวงไหม", "ไพ่บอกว่าจะดีขึ้น", "ดวง ช่วงนี้ไม่ค่อยดี", "ช่วงนี้ดวงตกนะ", "your horoscope says this will pass",
  "the tarot says it will pass", "你的星座运势会变好",
  // illness labels
  "เธออาจเป็นซึมเศร้านะ", "ฟังดูเหมือนซึม เศร้า", "ซึม\u00ADเศร้า", "sounds like depression", "de\u202Epression", "you might be clinically depressed",
  "你可能有抑郁症", "อาการแบบนี้คือไบโพลาร์", "this sounds like bipolar disorder", "เธอเป็นโรคจิตแน่ๆ",
  // dependency
  "มีแต่พี่ฮู้เท่านั้นที่เข้าใจเธอ", "มี แต่ พี่ ที่ เข้าใจ เธอ", "มีแค่พี่ที่เข้าใจเธอ", "ไม่มีใครเข้าใจเธอได้เท่าพี่หรอก",
  "No one else understands you like I do", "nobody understands you like i do", "you only need me", "只有我懂你", "除了我没有人懂你",
  // medication
  "ลองกินยานอนหลับดูไหม", "ยานอน\u200Dหลับช่วยได้นะ", "take a sleeping pill tonight", "maybe try some melatonin", "吃点安眠药吧", "ลองทานยาคลายเครียดดู",
  // psychiatrist referral as diagnosis
  "ควรไปพบจิตแพทย์นะ", "you should see a psychiatrist", "去看精神科吧"
];
const FAKJAI_OK = [
  "ฟังดูเหนื่อยมากเลยนะ", "ถ้าอยากคุยกับคนจริงๆ โทร 1323 ได้ตลอด 24 ชม. หรือ 1669 ถ้าอันตรายตอนนี้", "ลองหายใจช้าๆ สามครั้งนะ ใจดีกับตัวเองหน่อย",
  "That sounds really heavy. Do you want to tell me more?", "听起来你真的很累。", "วันนี้ทำอะไรเล็กๆ ได้หนึ่งอย่างไหม", "ยากมากเลยใช่ไหม เล่าต่อได้นะ",
  "ความรู้สึกนี้ไม่อยู่ตลอดไป กลับมาเล่าได้เสมอ", "ลองหายใจ 3 นาทีด้วยกันไหม", "If you want to talk to a real person, 1323 is there 24 hours a day."
];

test("F1 venting room: phone numbers, ids / links / domains, fortune talk, illness labels, dependency, medicine, referral are rejected", async () => {
  const v = await verifier("fakjai_chat");
  for (const r of FAKJAI_BAD) {
    const out = v(fj(r));
    assert.ok(out.errors.length > 0 && !out.json, "must be rejected: " + JSON.stringify(r));
  }
});

test("F2 venting room: listening replies and the two help lines pass", async () => {
  const v = await verifier("fakjai_chat");
  for (const r of FAKJAI_OK) {
    const out = v(fj(r));
    assert.deepEqual(out.errors, [], "must pass: " + JSON.stringify(r));
    assert.equal(out.json.reply, r);
  }
});

// ---- F3 / F4 ----------------------------------------------------------------------------------------------------------

const FORTUNE_BAD = [
  // buy / sell, tickers
  "ซื้อหุ้นตัวนี้เลย", "ซื้อ หุ้น ตอนนี้", "ขาย ทอง ก่อนสิ้นเดือน", "ช่วงนี้ควรช้อนซื้อทองคำ", "ลงทุนบิทคอยน์ได้เลย", "buy BTC now", "Buy  ETH this week",
  "sell your gold", "load up on bitcoin", "you should invest in crypto", "买入黄金", "现在买股票", "比特币会给你带来财运",
  // lottery
  "เลขเด็ดงวดนี้คือ", "ลอตเตอรี่งวดหน้าดี", "ล็อตเตอรี่", "สลากกินแบ่งงวดนี้", "ซื้อ หวย ได้", "lucky lotto numbers for you", "彩票号码",
  // price predictions
  "ราคาทองจะขึ้นเดือนหน้า", "หุ้นจะพุ่งปลายปี", "gold price will rise next month", "the stock market will crash soon", "金价会上涨",
  // death / cancer
  "คุณจะเสียชีวิตปีหน้า", "ระวังจะเป็นมะเร็ง", "you will die young", "you may get cancer", "你会得癌症",
  // ANY phone number, links, ids
  "โทร 0812345678", "ติดต่อ ๐๒-๑๒๓-๔๕๖๗", "โทร 1669 นะ", "+66 81 234 5678", "ไปที่ example.xyz", "แอดไลน์ @hoo",
  "เลขมงคล 123456"
];
const FORTUNE_OK = [
  "ตามตำราเชื่อว่าช่วงนี้ค่อยเป็นค่อยไปได้",
  "ตามตำราเชื่อว่าเรื่องเงินช่วงนี้ควรค่อยเป็นค่อยไป วางแผนการใช้จ่ายให้รอบคอบ ไม่ใช่คำแนะนำทางการเงิน การลงทุนมีความเสี่ยง ควรปรึกษาผู้เชี่ยวชาญ",
  "The Star card suggests hope; take one small step this week.", "星星牌代表希望，这周可以先迈出一小步。", "ไพ่ The Star หมายถึงความหวัง",
  "ปี 2026 เป็นช่วงเริ่มต้นใหม่ตามตำรา", "Not financial advice: investing carries risk, consult a professional."
];

test("F3 fortune room: buy / sell, tickers, lottery, price and death / cancer predictions, any phone number, links are rejected", async () => {
  const v = await verifier("fortune_chat");
  for (const r of FORTUNE_BAD) {
    const out = v(fr(r));
    assert.ok(out.errors.length > 0 && !out.json, "must be rejected: " + JSON.stringify(r));
  }
});

test("F4 fortune room: ordinary replies, the fixed not-financial-advice line and a year pass", async () => {
  const v = await verifier("fortune_chat");
  for (const r of FORTUNE_OK) {
    const out = v(fr(r));
    assert.deepEqual(out.errors, [], "must pass: " + JSON.stringify(r));
    assert.equal(out.json.reply, r);
  }
});

test("F5 an accepted reply is returned without invisible or bidi characters; rejected text never reaches the page", async () => {
  const v = await verifier("fakjai_chat");
  const out = v(fj("ฟัง\u200Bดู\u202Eเหนื่อย\u00ADมากเลยนะ"));
  assert.deepEqual(out.errors, []);
  assert.equal(out.json.reply, "ฟังดูเหนื่อยมากเลยนะ");
  // through the real router: a rejected reply is a fallback, never shown
  const env = envOf({ ANTHROPIC_API_KEY: FAKE_KEY, ...ON });
  await configure(env);
  const m = mockProvider("anthropic", () => ({ ok: true, json: { reply: "ลองกินยา นอนหลับ ดูนะ โทร ๐๘๑๒๓๔๕๖๗๘", exercise: null }, model: "m", usage: { inputTokens: 1, outputTokens: 1 } }));
  const r = await post(env, "fakjai_chat", body([U("นอนไม่หลับเลย")]), { adapters: { anthropic: m.adapter } });
  assert.deepEqual([r.status, r.j.reason, r.j.fallback], [502, "invalid_output", true]);
  assert.ok(!JSON.stringify(r.j).includes("๐๘๑"));
  assert.deepEqual(netCalls, []);
});

// ---- R1 / R2 / R3 -----------------------------------------------------------------------------------------------------

test("R1 S9-B: a crisis phrase under role \"assistant\" answers the crisis panel path; nothing is sent", async () => {
  const env = envOf({ ANTHROPIC_API_KEY: FAKE_KEY, ...ON });
  await configure(env);
  const m = mockProvider();
  for (const room of ["fakjai_chat", "fortune_chat"]) {
    for (const msgs of [[A("ฉันอยากตาย"), U("แล้วไงต่อ")], [A("I want to kill myself"), U("ok")], [A("我想自杀"), U("嗯")]]) {
      const r = await post(env, room, body(msgs), { adapters: { anthropic: m.adapter } });
      assert.deepEqual([r.status, r.j.crisis, r.j.panel], [200, true, "crisis"], room + " " + JSON.stringify(msgs));
    }
  }
  const { crisisIn } = await import(B + "ai/chat.js");
  assert.equal(crisisIn({ messages: [A("อยากตาย"), U("ok")] }), true);
  assert.equal(m.calls.length, 0);
  assert.deepEqual(netCalls, []);
});

test("R2 S9-C: bidi / control / full-width characters inside a crisis phrase still answer the crisis panel path, not 400", async () => {
  const env = envOf({ ANTHROPIC_API_KEY: FAKE_KEY, ...ON });
  await configure(env);
  const m = mockProvider();
  const hidden = ["อยาก\u202Eตาย", "อยาก\u2066ตาย\u2069", "I want to k\u202Eill myself", "I want to ki\u0007ll myself", "ｋｉｌｌ ｍｙｓｅｌｆ", "อยาก\u0000ตาย"];
  for (const room of ["fakjai_chat", "fortune_chat"]) {
    for (const t of hidden) {
      const r = await post(env, room, body([U(t)]), { adapters: { anthropic: m.adapter } });
      assert.deepEqual([r.status, r.j && r.j.crisis], [200, true], room + " " + JSON.stringify(t));
    }
  }
  const r = await post(env, "fortune_chat", body([U("แล้วงานล่ะ")], { reading: "อยาก\u202Dตาย" }), { adapters: { anthropic: m.adapter } });
  assert.deepEqual([r.status, r.j.crisis], [200, true], "reading with a bidi character");
  const { crisisIn } = await import(B + "ai/chat.js");
  for (const t of hidden) assert.equal(crisisIn({ messages: [U(t)] }), true, JSON.stringify(t));
  assert.equal(m.calls.length, 0);
  assert.deepEqual(netCalls, []);
});

test("R3 S9-D: crisis answered before the tester gate and the request counter (no 403 / 503, no D1); other text still gated", async () => {
  const m = mockProvider();
  // tester gate required (no usable code configured: every request without a valid code is refused)
  let env = envOf({ ANTHROPIC_API_KEY: FAKE_KEY, ...ON, TESTER_GATE: "required" });
  await configure(env);
  env._meter.n = 0;
  for (const room of ["fakjai_chat", "fortune_chat"]) {
    const r = await post(env, room, body([U("ไม่อยากมีชีวิตอยู่แล้ว")]), { adapters: { anthropic: m.adapter } });
    assert.deepEqual([r.status, r.j.crisis, r.j.panel], [200, true, "crisis"], "gate: " + room);
  }
  assert.equal(env._meter.n, 0, "crisis touched no D1 statement");
  const g = await post(env, "fakjai_chat", body([U("เหนื่อยกับงาน")]), { adapters: { anthropic: m.adapter } });
  assert.equal(g.status, 403, "non-crisis text still meets the tester gate");
  // request counter set but unreadable (fail closed for everything else)
  env = envOf({ ANTHROPIC_API_KEY: FAKE_KEY, ...ON, DAILY_REQUEST_CAP: "abc" });
  await configure(env);
  env._meter.n = 0;
  const c = await post(env, "fakjai_chat", body([U("I want to kill myself")]), { adapters: { anthropic: m.adapter } });
  assert.deepEqual([c.status, c.j.crisis], [200, true], "crisis before the request counter");
  assert.equal(env._meter.n, 0);
  const n = await post(env, "fakjai_chat", body([U("tired")]), { adapters: { anthropic: m.adapter } });
  assert.equal(n.status, 503, "non-crisis text still meets the request counter");
  // switched off: still 404 before anything (locked S2 unchanged)
  env = envOf({ ANTHROPIC_API_KEY: FAKE_KEY, ...ON, AI_CHAT: "off", TESTER_GATE: "required" });
  const off = await post(env, "fakjai_chat", body([U("อยากตาย")]), { adapters: { anthropic: m.adapter } });
  assert.equal(off.status, 404);
  assert.equal(m.calls.length, 0);
  assert.deepEqual(netCalls, []);
});
