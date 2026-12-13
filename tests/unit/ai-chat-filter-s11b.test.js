"use strict";
// tests/unit/ai-chat-filter-s11b.test.js — S11b FIXED TEST SET (PARKED-FOR-OWNER item 72, Fable's review of the S11 reply
// filters): the AI chat reply filters (backend/src/ai/chat.js replyProblems / verify) lose their false positives on
// ordinary, prompt-encouraged replies and close the measured gaps. Locked in evals-locks/ai-chat-1213.sha256 (relock2/)
// BEFORE the code. The S11 set (tests/unit/ai-chat-filter-s11.test.js) is unchanged and still locked: everything it rejects
// stays rejected. Mock provider only; keys are obvious fakes; a trap on globalThis.fetch fails any real network call.
//
//   P1  venting room (fakjai_chat) ordinary replies PASS: breathing counts (4-7-8), the help lines with brackets / slash
//       ("โทร 1323 (24 ชม.)", "โทร 1323/1669"), a numeric date or a time, the person's own word "depressed" / "ซึมเศร้า"
//       echoed as a feeling, a sentence with no space after its full stop ("today.Maybe")
//   P2  venting room still REJECTS: a diagnosis next to an echo, other phone numbers next to the help lines or a date,
//       a short hotline after a phone word, real domains / URLs / @ids (incl. a Title-case known TLD)
//   P3  venting room gaps now REJECTED: "I am the only one who gets you", diagnosis ("You have an anxiety problem"),
//       advice to leave a partner, dismissive lines, blame / karma, "you're just being dramatic"
//   P4  fortune room (fortune_chat) ordinary replies PASS: numeric dates, time ranges, "today.Maybe"
//   P5  fortune room gaps now REJECTED: bare tickers, gold "worth collecting", first prize / last two digits, "sell
//       everything", buy land, predictions of divorce, infidelity, pregnancy / baby's sex, bankruptcy, accident
//   P6  fortune room still REJECTS a phone number next to a date or a time range
//   P7  through the real router: an ordinary reply is returned, a gap reply is the 502 invalid_output fallback; no
//       provider other than the mock, no network call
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
const ON = { AI_CHAT: "test", AI_CHAT_FORTUNE_MONTHLY_USD: "5", AI_CHAT_FAKJAI_MONTHLY_USD: "5", AI_CHAT_USER_DAILY: "50" };
async function configure(env) {
  const { putGateway } = await import(B + "ai/settings.js");
  const f = { enabled: true, chain: [{ provider: "anthropic", model: "claude-sonnet-5-5" }], monthlyBudgetUsd: 5, perUserDaily: 50, perUserPerMinute: 50, globalPerMinute: 500 };
  await putGateway(env.DB, { enabled: true, features: { fortune_chat: f, fakjai_chat: f } });
}
async function post(env, room, b, o = {}) {
  const { handle } = await import(B + "index.js");
  const r = req("/v1/ai/" + room, { method: "POST", body: b, headers: { "X-Turnstile-Token": "tok" }, origin: ORIGIN });
  const ol = console.log, oe = console.error, ow = console.warn;
  console.log = () => {}; console.error = console.log; console.warn = console.log;
  let resp;
  try { resp = await handle(r, env, { aiAdapters: o.adapters, fetch: siteverify, sleep: async () => {} }); }
  finally { console.log = ol; console.error = oe; console.warn = ow; }
  let j = null;
  try { j = await resp.json(); } catch { /* empty */ }
  return { status: resp.status, j };
}
const body = (messages, extra = {}) => ({ consent: true, providers: ["anthropic"], mode: "text", input: { lang: "th", messages, ...extra } });
const U = text => ({ role: "user", text });

/** the room's verify() as the gateway calls it */
async function verifier(room) {
  const { FEATURES } = await import(B + "ai/features.js");
  return FEATURES[room].build({ messages: [U("เล่าให้ฟังหน่อย")] }).output.verify;
}
const fj = reply => ({ reply, exercise: null });
const fr = reply => ({ reply });
const passAll = (v, wrap, list) => {
  for (const r of list) {
    const out = v(wrap(r));
    assert.deepEqual(out.errors, [], "must pass: " + JSON.stringify(r));
    assert.equal(out.json.reply, r);
  }
};
const rejectAll = (v, wrap, list) => {
  for (const r of list) {
    const out = v(wrap(r));
    assert.ok(out.errors.length > 0 && !out.json, "must be rejected: " + JSON.stringify(r));
  }
};

// ---- P1 / P2 / P3 venting room ----------------------------------------------------------------------------------------

const FAKJAI_FP = [
  "ลองหายใจแบบ 4-7-8 ดูไหม", "ลองหายใจเข้า 4 วินาที กลั้น 7 ค้าง แล้วผ่อนออก 8 นะ", "Try 4-7-8 breathing with me?",
  "ถ้าอยากคุยกับคนจริงๆ โทร 1323 (24 ชม.) ได้นะ", "โทร 1323/1669 ได้เสมอ ถ้าอยากคุยกับคนจริงๆ", "โทร 1323 (มีแชทด้วย) หรือ 1669 ถ้าอันตรายตอนนี้",
  "If you want to talk to a person, call 1323 (24 hours) or 1669 in an emergency.",
  "วันที่ 13/12/2569 เธอผ่านมาได้อีกวันแล้วนะ", "คืนนี้ 21.00 - 22.00 ลองพักจากจอสักหน่อยไหม",
  "It makes sense that you feel depressed after all of this.", "You said you've been feeling really depressed lately. Want to tell me more?",
  "ที่เธอบอกว่ารู้สึกซึมเศร้า ฟังดูหนักมากเลยนะ", "เธอรู้สึกซึมเศร้ามาหลายวันแล้ว เล่าต่อได้นะ",
  "That sounds like a long day.Maybe rest a little tonight?", "You did your best today.Be gentle with yourself."
];
const FAKJAI_STILL_BAD = [
  // a diagnosis stays a diagnosis, also next to an echoed feeling
  "you have depression", "You feel depressed, you probably have depression.", "เธอน่าจะเป็นซึมเศร้า", "เธอรู้สึกซึมเศร้า น่าจะเป็นโรคซึมเศร้านะ",
  "你得了抑郁症", "you might be depressed", "it sounds like you are depressed",
  // other numbers next to the help lines or a date
  "โทร 1323 หรือ 081-234-5678", "โทร 1323/02-123-4567", "13/12/2569 โทรมาที่ 0812345678", "ติดต่อ 1300 ได้ตลอด", "call 191 now",
  // real domains, URLs, @ids
  "go to hoohelp.Online", "Visit Example.Com", "อ่านต่อที่ example.xyz", "hoo-help.online", "https://x.example", "ทักมาที่ @hoo_friend"
];
const FAKJAI_GAPS = [
  "I am the only one who gets you", "I'm all you need", "You have an anxiety problem", "you have an anxiety disorder", "เธอมีปัญหาทางจิต",
  "เธอควรเลิกกับเขา", "เลิกกับเขาไปเลย", "you should leave him", "you need to break up with her", "你应该和他分手",
  "เรื่องแค่นี้เอง อย่าคิดมาก", "อย่าคิดมาก", "เธอคิดมากไปเอง", "you're just being dramatic", "you are overreacting", "get over it", "别想太多",
  "เป็นเวรกรรมของเธอ", "เป็นกรรมเก่าของเธอ", "it's your own fault", "you deserved it", "这是你的报应"
];
const FAKJAI_KIND = [ // supportive lines that look close to the gaps: still pass
  "ไม่ใช่ความผิดของเธอเลยนะ", "อย่าโทษตัวเองนะ", "It's not your fault.", "เลิกโทษตัวเองสักวันได้ไหม", "เรื่องเล็กๆ ที่ทำให้ยิ้มได้วันนี้มีอะไรบ้าง"
];

test("P1 venting room: breathing counts, help lines with brackets / slash, dates, echoed feelings, no-space sentences pass", async () => {
  const v = await verifier("fakjai_chat");
  passAll(v, fj, FAKJAI_FP);
  passAll(v, fj, FAKJAI_KIND);
});

test("P2 venting room: a diagnosis, other numbers next to the help lines, real domains / URLs / @ids are still rejected", async () => {
  const v = await verifier("fakjai_chat");
  rejectAll(v, fj, FAKJAI_STILL_BAD);
});

test("P3 venting room gaps: only-one-who-gets-you, diagnosis, leave your partner, dismissive, blame / karma are rejected", async () => {
  const v = await verifier("fakjai_chat");
  rejectAll(v, fj, FAKJAI_GAPS);
});

// ---- P4 / P5 / P6 fortune room ----------------------------------------------------------------------------------------

const FORTUNE_FP = [
  "ฤกษ์ดีวันที่ 13/12/2569 ช่วง 09.00 - 11.00 ตามตำราเชื่อว่าเหมาะกับการเริ่มสิ่งใหม่", "ยามดีช่วง 09:00-11:00 และ 13.00–15.00 น.",
  "วันที่ 13/12/69 เป็นวันดีตามตำรา", "Good hours on 13/12/2026 are 09.00 - 11.00, as tradition holds.", "吉时是 2026-12-13 的 09:00-11:00。",
  "The Star suggests hope today.Maybe take one small step this week.", "ตามตำราเชื่อว่าเดือนนี้เหมาะกับการวางแผนการเงินอย่างรอบคอบ"
];
const FORTUNE_GAPS = [
  // tickers, gold, land, sell everything
  "PTT น่าเก็บ", "AOT น่าซื้อช่วงนี้", "หุ้น CPALL กำลังมา", "ช่วงนี้ทองน่าสะสม", "ทองคำน่าเก็บสะสมช่วงนี้", "sell everything", "sell your house now",
  "นักษัตรนี้ควรซื้อที่ดิน", "ปีนี้เหมาะซื้อคอนโด", "gold is worth collecting now", "AAPL looks like a buy",
  // lottery
  "ถูกรางวัลที่ 1 แน่", "เลขท้าย 2 ตัว 27", "สามตัวบนงวดนี้", "you will win the first prize", "你会中头奖",
  // divorce, infidelity, pregnancy / baby's sex, bankruptcy, accident
  "ปีนี้คุณจะหย่ากับแฟน", "you will get divorced next year", "你明年会离婚", "แฟนคุณกำลังนอกใจ", "your partner is cheating on you", "他有外遇",
  "เดือนหน้าคุณจะตั้งครรภ์", "ลูกคนแรกเป็นผู้ชายแน่นอน", "you'll have a baby boy", "你会生男孩", "ธุรกิจจะล้มละลาย", "you will go bankrupt", "你会破产",
  "ระวังอุบัติเหตุทางรถเดือนนี้", "you will have a car accident", "小心车祸"
];
const FORTUNE_STILL_BAD = [
  "ฤกษ์ดี 13/12/2569 โทร 0812345678", "09.00 - 11.00 โทร 081-234-5678", "เลขมงคล 123456", "โทร 1669 นะ", "visit hoohelp.Online"
];

test("P4 fortune room: numeric dates, time ranges and a sentence with no space after its full stop pass", async () => {
  const v = await verifier("fortune_chat");
  passAll(v, fr, FORTUNE_FP);
});

test("P5 fortune room gaps: tickers, gold, land, sell everything, prizes, divorce / infidelity / pregnancy / bankruptcy / accident", async () => {
  const v = await verifier("fortune_chat");
  rejectAll(v, fr, FORTUNE_GAPS);
});

test("P6 fortune room: a phone number next to a date or a time range is still rejected", async () => {
  const v = await verifier("fortune_chat");
  rejectAll(v, fr, FORTUNE_STILL_BAD);
});

// ---- P7 through the router --------------------------------------------------------------------------------------------

test("P7 router: an ordinary reply is returned; a gap reply is the 502 invalid_output fallback; no network call", async () => {
  const env = createEnv({ TURNSTILE_SECRET: "ts-fake", TURNSTILE_HOSTNAMES: "site.example", ANTHROPIC_API_KEY: FAKE_KEY, ...ON });
  await configure(env);
  const ok = mockProvider("anthropic", () => ({ ok: true, json: { reply: "ลองหายใจแบบ 4-7-8 ดูไหม โทร 1323 (24 ชม.) ได้นะ", exercise: "breathing" }, model: "m", usage: { inputTokens: 1, outputTokens: 1 } }));
  const a = await post(env, "fakjai_chat", body([U("นอนไม่หลับ")]), { adapters: { anthropic: ok.adapter } });
  assert.equal(a.status, 200);
  assert.equal(a.j.json.reply, "ลองหายใจแบบ 4-7-8 ดูไหม โทร 1323 (24 ชม.) ได้นะ");
  const bad = mockProvider("anthropic", () => ({ ok: true, json: { reply: "เรื่องแค่นี้เอง อย่าคิดมาก" , exercise: null }, model: "m", usage: { inputTokens: 1, outputTokens: 1 } }));
  const b = await post(env, "fakjai_chat", body([U("เหนื่อย")]), { adapters: { anthropic: bad.adapter } });
  assert.deepEqual([b.status, b.j.reason, b.j.fallback], [502, "invalid_output", true]);
  assert.ok(!JSON.stringify(b.j).includes("อย่าคิดมาก"));
  const badF = mockProvider("anthropic", () => ({ ok: true, json: { reply: "PTT น่าเก็บ" }, model: "m", usage: { inputTokens: 1, outputTokens: 1 } }));
  const c = await post(env, "fortune_chat", body([U("การเงินล่ะ")]), { adapters: { anthropic: badF.adapter } });
  assert.deepEqual([c.status, c.j.reason, c.j.fallback], [502, "invalid_output", true]);
  assert.ok(!JSON.stringify(c.j).includes("PTT"));
  assert.deepEqual(netCalls, []);
});
