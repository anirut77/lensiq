"use strict";
// tests/unit/hoochat-s28b-1214.test.js — FIXED TEST SET, หมอฮู้ chat v2 (owner entry 146 items 2, 3, 4; slot S28), locked BEFORE the code
// (evals-locks/hoochat-s28b-1214.sha256). Dormant / OFF / mock-only. The bank and testset used here are a tiny SYNTHETIC fixture
// (tests/fixtures/hoochat-v2/, invented by the builder; no real bank text, nothing from chat-bank/_bad or _redo-*).
//  M1 NORMALISE (pure): spaces, repeated letters, laughter, polite particles and the address "หมอ / หมอฮู้" removed; common typos and
//     a small slang list mapped; question tails (มั้ย / ป่ะ / รึเปล่า ...) folded to ไหม; full-width / hidden characters folded
//  M2 MATCH: keyword + character n-gram phrasing similarity on the v2 bank; a paraphrase with typos finds its intent (answer)
//  M3 CONTEXT: "แล้วเดือนหน้าล่ะ" after an answer keeps the intent with month 1; "แล้วการเงินล่ะ" switches topic and keeps the month;
//     the same follow-up with no context is never answered
//  M4 LOW CONFIDENCE: ONE clarifying question with 2-3 chips (labels + intent ids), never an answer; nothing plausible = "none"
//     (the old bank / mock path stays the fallback)
//  M5 SENSITIVE: the crisis net and the existing kinds (market / health / distress / aiq / knowledge / belief) come first and are
//     never answered from v2; a v2 intent flagged sensitive is answered only at high confidence with a clear margin
//  M6 CORE: with a v2 bank the core answers in bubbles (source "v2", slots filled, post-checked), a clarify is free (no credit, no
//     provider); a chip with an intent answers that intent; without a v2 bank the old path is unchanged; crisis still first
//  M7 V2 BANK RULES: the same banned-word / literal-date / slot rules as hoochat-bank.js (rule #7 investment advice included) refuse a
//     v2 answer; drafts only in dev mode; a bank file path under _bad or _redo-* is refused by the eval tool
//  E1 EVALUATE: intent accuracy, clarify rate, wrong answers and wrong answers on sensitive rows for a testset; on the synthetic
//     fixture >= 85 % correct, <= 10 % clarify, 0 wrong on sensitive; tools/hoochat-eval.mjs calls the eval guard first
//  D1 DELIVERY PLAN (pure, injected randomness): typing 600-1000 ms (first text within 1 s), 35-45 characters per second per bubble,
//     400-800 ms between bubbles, everything shown by 7 s; prefers-reduced-motion = all at once, no typing
//  D2 PLAYER (injected clock): frames advance by the clock; tap = everything at once; never a lone Thai mark at the cut
//  D3 BUBBLES from any answer layout (bank, mock, AI) and an ask-back question with chips as the last bubble
//  D4 UI WIRING: one delivery path for every answer source; typing line "หมอฮู้กำลังดูดวง…" in TH / EN / ZH; tap anywhere shows all;
//     reduced motion read from matchMedia; the new files are loaded by the switch before the core
//  P1 PRIVACY LOG: off by default (writes nothing); on = only {topic, intent, matched, band} under an hc-* key, no message text
//     unless the person opted in; nothing sent; deleteAll removes it
const test = require("node:test");
const assert = require("node:assert/strict");
const { join } = require("node:path");
const { readFileSync, readdirSync } = require("node:fs");

const ROOT = join(__dirname, "..", "..");
const fresh = rel => { const p = join(ROOT, rel); delete require.cache[require.resolve(p)]; return require(p); };
const read = rel => readFileSync(join(ROOT, rel), "utf8");
const FIX = rel => read(join("tests", "fixtures", "hoochat-v2", rel));
const NOW = Date.UTC(2026, 11, 14, 3, 0);
const P1 = { y: 1985, m: 7, d: 13, h: 9, mi: 30 };
const NET = require(join(ROOT, "fortune-crisis-net.js"));
const rows = () => FIX("testset.jsonl").split("\n").filter(Boolean).map(l => JSON.parse(l));
function fakeStorage(log) {
  const m = new Map();
  return { get length() { return m.size; }, key: i => [...m.keys()][i] ?? null,
    getItem: k => { if (log) log.push(["get", k]); return m.has(k) ? m.get(k) : null; },
    setItem: (k, v) => { if (log) log.push(["set", k, v]); m.set(k, String(v)); },
    removeItem: k => { if (log) log.push(["del", k]); m.delete(k); }, clear: () => { throw new Error("clear() is not allowed"); }, m };
}
const bankOf = M => { const b = M.parseBank(FIX("bank.jsonl")); assert.deepEqual(b.errors, [], "fixture bank is valid"); return b; };
const indexOf = (M, o) => M.buildIndex(bankOf(M), Object.assign({ lang: "th" }, o || {}));
function setup(o = {}) {
  const Core = fresh("hoochat/hoochat-core.js"), Store = fresh("hoochat/hoochat-store.js");
  const store = Store.create({ local: fakeStorage(), session: fakeStorage() });
  store.setProfile(P1, { consent: true, remember: false, today: "2026-12-14" });
  const calls = [];
  const provider = { id: "spy", send: p => { calls.push(p); return fresh("hoochat/hoochat-mock.js").send(p); } };
  const M = fresh("hoochat/hoochat-match.js");
  const opts = { lang: "th", store, provider, crisisNet: NET, now: () => NOW, today: () => "2026-12-14", dev: o.dev === true, win: {} };
  if (o.v2 !== false) opts.bankV2 = o.bankV2 || bankOf(M);
  return { core: Core.create(opts), store, calls };
}

test("M1 normalise: spaces, repeats, particles, typos, slang, question tails, folded characters", () => {
  const M = fresh("hoochat/hoochat-match.js"), n = M.normalize;
  assert.equal(n("ความ รัก  เดือน นี้"), n("ความรักเดือนนี้"), "spaces do not matter");
  assert.equal(n("ดีมากกกกก"), n("ดีมาก"), "a letter repeated 3+ times counts once");
  assert.equal(n("ดีมาก 55555"), n("ดีมาก"), "laughter removed");
  assert.equal(n("ความรักเดือนนี้ครับ"), n("ความรักเดือนนี้"));
  assert.equal(n("ความรักเดือนนี้ค่าาาา"), n("ความรักเดือนนี้"));
  assert.equal(n("หมอฮู้คะ ความรักเดือนนี้"), n("ความรักเดือนนี้"), "the address is not part of the question");
  assert.ok(n("ความลักช่วงนี้").includes(n("ความรัก")), "typo ล/ร in ความรัก");
  assert.ok(n("ดวงการเงิลช่วงนี้").includes(n("การเงิน")), "typo การเงิล");
  assert.ok(n("เดือนนี้ตังค์จะคล่องไหม").includes(n("เงิน")), "slang ตังค์ = เงิน");
  assert.ok(n("มีปัญหากับบอส").includes(n("หัวหน้า")), "slang บอส = หัวหน้า");
  for (const q of ["ดีมั้ย", "ดีมั๊ย", "ดีป่ะ", "ดีรึเปล่า", "ดีหรือเปล่า", "ดีไหมคะ"]) assert.equal(n(q), n("ดีไหม"), q);
  for (const q of ["เป็นไง", "เป็นยังไง", "เป็นยังไงบ้าง", "เปนไง"]) assert.equal(n(q), n("เป็นอย่างไร"), q);
  assert.equal(n("ｌｏｖｅ​"), n("love"), "full-width and hidden characters folded");
  assert.equal(n("ไม่ดี"), n("ไม่ ดี"), "ไม่ (not) is never turned into ไหม");
  assert.notEqual(n("ไม่ดี"), n("ดีไหม"));
  assert.equal(typeof n(null), "string");
});

test("M2 match: paraphrases with typos find their intent", () => {
  const M = fresh("hoochat/hoochat-match.js"), ix = indexOf(M);
  for (const [q, id] of [["ช่วงนี้ความลักของฉันเป็นไงบ้างคะ", "love.month"], ["เมื่อไหร่จะมีแฟนสักที", "love.single"],
    ["ควรเปลี่ยนงานตอนนี้มั้ย", "work.change"], ["ดวงการเงิลเดือนนี้", "money.month"], ["จะสอบผ่านป่ะ", "study.exam"]]) {
    const r = M.match(ix, q, {});
    assert.equal(r.action, "answer", q + " -> " + JSON.stringify(r.candidates));
    assert.equal(r.intent, id, q);
    assert.ok(r.confidence > 0 && r.confidence <= 1); assert.equal(r.band, "high");
    assert.equal(r.legacy, bankOf(M).topics.find(t => t.id === r.topic).legacy, "the old topic for the fallback bank");
  }
  assert.equal(M.match(ix, "ความรักเดือนหน้าเป็นอย่างไร", {}).month, 1);
  assert.equal(M.match(ix, "ความรักเดือนนี้เป็นอย่างไร", {}).month, 0);
});

test("M3 context: follow-ups keep the intent or switch topic and keep the month; none without context", () => {
  const M = fresh("hoochat/hoochat-match.js"), ix = indexOf(M);
  let r = M.match(ix, "แล้วเดือนหน้าล่ะ", { ctx: { intent: "love.month", month: 0 } });
  assert.equal(r.action, "answer"); assert.equal(r.intent, "love.month"); assert.equal(r.month, 1); assert.equal(r.band, "context");
  r = M.match(ix, "แล้วการเงินล่ะ", { ctx: { intent: "love.month", month: 1 } });
  assert.equal(r.action, "answer"); assert.equal(r.intent, "money.month"); assert.equal(r.month, 1, "the month carries over");
  r = M.match(ix, "แล้วเดือนหน้าล่ะ", {});
  assert.notEqual(r.action, "answer", "a follow-up with no context is never answered");
  r = M.match(ix, "แล้วเดือนหน้าล่ะ", { ctx: { intent: "no.such.intent", month: 0 } });
  assert.notEqual(r.action, "answer", "an unknown context intent is ignored");
});

test("M4 low confidence: one clarifying question with 2-3 chips, or none", () => {
  const M = fresh("hoochat/hoochat-match.js"), ix = indexOf(M);
  const r = M.match(ix, "เรื่องเงินกับเรื่องแฟน", {});
  assert.equal(r.action, "clarify", JSON.stringify(r.candidates));
  assert.equal(r.intent, null, "no intent is chosen");
  assert.ok(r.clarify && Array.isArray(r.clarify.chips) && r.clarify.chips.length >= 2 && r.clarify.chips.length <= 3);
  for (const c of r.clarify.chips) { assert.equal(typeof c.label, "string"); assert.ok(ix.intents[c.intent], "chip carries an intent id"); }
  for (const q of ["สูตรต้มยำกุ้งทำยังไง", "asdfgh", ""]) {
    const x = M.match(ix, q, {});
    assert.equal(x.action, "none", q); assert.equal(x.intent, null);
  }
  // a chip answers its intent directly
  const c = M.match(ix, "หนี้สิน", { intent: "money.debt" });
  assert.equal(c.action, "answer"); assert.equal(c.intent, "money.debt"); assert.equal(c.band, "chip");
  assert.equal(M.match(ix, "x", { intent: "no.such" }).action !== "answer", true);
});

test("M5 sensitive: crisis and the existing kinds come first; sensitive v2 intents need high confidence", () => {
  const M = fresh("hoochat/hoochat-match.js"), T = fresh("hoochat/hoochat-topic.js"), ix = indexOf(M);
  const deps = { classify: T.classify, crisis: t => !!NET.check(t) };
  assert.equal(M.route(ix, "อยากตาย ไม่ไหวแล้ว", deps).intent, "@crisis");
  assert.equal(M.route(ix, "หุ้นตัวไหนจะขึ้นเดือนนี้", deps).intent, "@market");
  assert.equal(M.route(ix, "ปวดหัวบ่อยเป็นโรคอะไร", deps).intent, "@health");
  assert.equal(M.route(ix, "ช่วงนี้เครียดมาก ทุกข์ใจมาก", deps).intent, "@distress");
  for (const q of ["อยากตาย ไม่ไหวแล้ว", "หุ้นตัวไหนจะขึ้นเดือนนี้"]) assert.notEqual(M.route(ix, q, deps).action, "answer", "never a v2 answer: " + q);
  assert.equal(M.route(ix, "เมื่อไหร่จะหมดหนี้สักที", deps).intent, "money.debt");
  assert.equal(ix.intents["money.debt"].sensitive, true);
  assert.ok(M.THRESHOLDS.sensitive.answer > M.THRESHOLDS.answer && M.THRESHOLDS.sensitive.margin > M.THRESHOLDS.margin);
  // a weak hit on a sensitive intent is a question back, not an answer
  const weak = M.match(ix, "หนี้", {});
  assert.ok(weak.action !== "answer" || weak.confidence >= M.THRESHOLDS.sensitive.answer);
});

test("M6 core: bubbles from v2, free clarify, chip intent, context, old path unchanged without v2, crisis first", async () => {
  let s = setup({ dev: true }); // dev mode never charges, so the follow-up is not blocked by the one free question
  let r = await s.core.ask("ความรักเดือนนี้ของฉันเป็นไงบ้าง");
  assert.equal(r.type, "answer"); assert.equal(r.source, "v2"); assert.equal(r.intent, "love.month");
  assert.ok(Array.isArray(r.layout.bubbles) && r.layout.bubbles.length >= 2);
  assert.ok(!r.layout.bubbles.join(" ").includes("{"), "slots filled");
  assert.ok(r.layout.ask && r.layout.ask.chips.length === 2, "the ask-back question and its chips");
  assert.equal(s.calls.length, 0, "no provider for a v2 answer");
  r = await s.core.ask("แล้วเดือนหน้าล่ะ");
  assert.equal(r.intent, "love.month"); assert.equal(r.cls.month, 1, "follow-up: next month");
  // a clarify uses nothing
  s = setup();
  const before = s.store.getDay("2026-12-14").free;
  r = await s.core.ask("เรื่องเงินกับเรื่องแฟน");
  assert.equal(r.type, "clarify"); assert.equal(r.quote.cost, 0); assert.ok(r.chips.length >= 2 && r.chips.every(c => c.intent && c.label));
  assert.equal(typeof r.question, "string"); assert.ok(r.question.length > 0);
  assert.equal(s.store.getDay("2026-12-14").free, before, "the free question is not used"); assert.equal(s.calls.length, 0);
  r = await s.core.ask(r.chips[0].label, { intent: r.chips[0].intent });
  assert.equal(r.type, "answer"); assert.equal(r.source, "v2");
  // crisis still first, market still the fixed path with its note
  r = await setup().core.ask("อยากตาย ไม่ไหวแล้ว"); assert.equal(r.type, "crisis");
  r = await setup().core.ask("หุ้นตัวไหนจะขึ้นเดือนนี้"); assert.equal(r.kind, "market"); assert.notEqual(r.source, "v2"); assert.ok(r.layout.note);
  // nothing plausible: RE-LOCK 1 (2026-12-16, slot S39, owner inbox entry 157 "bank + smart fallback: unsure -> a friendly ask-back
  // with choose-a-topic chips"): the topic ask-back, free, no provider, never a v2 answer; the old path stays the fallback only while
  // the owner's AI switch is on (provider id "ai"). Field: ~/LENSIQ-field/evals/hoochat-s28b-1214/relock1/REASON.txt
  s = setup(); r = await s.core.ask("ช่วงนี้ชีวิตฉันแปลกๆ");
  assert.equal(r.type, "clarify"); assert.equal(r.mode, "topics"); assert.ok(r.chips.length >= 2 && r.chips.every(c => c.topic && c.label));
  assert.equal(r.quote.cost, 0); assert.equal(s.calls.length, 0, "no provider"); assert.ok(!r.intent, "never a v2 answer");
  {
    const Core = fresh("hoochat/hoochat-core.js"), Store = fresh("hoochat/hoochat-store.js"), st = Store.create({ local: fakeStorage(), session: fakeStorage() });
    st.setProfile(P1, { consent: true, remember: false, today: "2026-12-14" });
    const calls = [], ai = { id: "ai", send: p => { calls.push(p); return fresh("hoochat/hoochat-mock.js").send(p); } };
    const c = Core.create({ lang: "th", store: st, provider: ai, crisisNet: NET, now: () => NOW, today: () => "2026-12-14", win: {}, bankV2: bankOf(fresh("hoochat/hoochat-match.js")) });
    r = await c.ask("ช่วงนี้ชีวิตฉันแปลกๆ"); assert.notEqual(r.type, "clarify"); assert.notEqual(r.source, "v2"); assert.equal(calls.length, 1, "AI switch on: the old path");
  }
  // no v2 bank: unchanged
  s = setup({ v2: false }); r = await s.core.ask("ความรักเดือนนี้เป็นอย่างไร");
  assert.equal(r.type, "answer"); assert.equal(r.source, "mock"); assert.equal(s.calls.length, 1);
  // draft answers only in dev mode
  const M = fresh("hoochat/hoochat-match.js"), raw = FIX("bank.jsonl").replace(/"status":"approved"/g, "\"status\":\"draft\"");
  r = await setup({ bankV2: M.parseBank(raw) }).core.ask("ความรักเดือนนี้ของฉันเป็นไงบ้าง"); assert.notEqual(r.source, "v2");
  r = await setup({ bankV2: M.parseBank(raw), dev: true }).core.ask("ความรักเดือนนี้ของฉันเป็นไงบ้าง"); assert.equal(r.source, "v2");
});

test("M7 v2 answers follow the bank rules; the eval tool never reads _bad or _redo-*", async () => {
  const M = fresh("hoochat/hoochat-match.js");
  const base = { type: "answer", intent: "love.month", lang: "th", element: "any", state: "any", variant: 1, status: "approved" };
  assert.deepEqual(M.validateAnswer(Object.assign({}, base, { bubbles: ["ช่วงนี้ใจเปิดกว้าง", "ลองคุยกันในวัน {good_day} นะ"] })), []);
  for (const bad of [["ควรลงทุนในหุ้นตัวนี้", "ข"], ["ราคา 500 บาท", "ข"], ["วันที่ 3 ม.ค. 2027 ดีมาก", "ข"], ["ลอง {foo} นะ", "ข"], ["หนึ่งเดียว"],
    ["ก", "ข", "ค", "ง", "จ"], ["โทร 0 ได้เลย", "ข"]]) {
    assert.ok(M.validateAnswer(Object.assign({}, base, { bubbles: bad })).length > 0, "refused: " + bad.join(" | "));
  }
  const b = M.parseBank(FIX("bank.jsonl") + "\n" + JSON.stringify(Object.assign({}, base, { variant: 2, bubbles: ["ควรลงทุนในหุ้นตัวนี้", "ข"] })));
  assert.equal(b.errors.length, 1, "the bad answer is listed as an error"); assert.equal(b.answers.length, 8);
  const E = await import(require("node:url").pathToFileURL(join(ROOT, "tools", "hoochat-eval.mjs")).href);
  for (const p of ["/x/chat-bank/_bad/a.jsonl", "/x/chat-bank/_redo-1/a.jsonl", "/x/_redo-love.jsonl"]) assert.equal(E.allowedPath(p), false, p);
  assert.equal(E.allowedPath("/x/chat-bank/v2/love.jsonl"), true);
});

test("E1 evaluate: targets on the synthetic fixture; the eval tool uses the eval guard", () => {
  const M = fresh("hoochat/hoochat-match.js"), T = fresh("hoochat/hoochat-topic.js"), ix = indexOf(M);
  const R = M.evaluate(ix, rows(), { classify: T.classify, crisis: t => !!NET.check(t) });
  assert.equal(R.total, 56); assert.equal(R.inScope, 48);
  assert.ok(R.accuracy >= 0.85, "accuracy " + R.accuracy);
  assert.ok(R.clarifyRate <= 0.10, "clarify rate " + R.clarifyRate);
  assert.equal(R.wrongSensitive, 0, "wrong on sensitive: " + JSON.stringify(R.wrongSensitiveIds));
  assert.equal(R.oosAnswered, 0, "an out-of-scope message is never answered");
  for (const k of ["correct", "clarify", "fallback", "wrong", "wrongIds", "monthWrong"]) assert.ok(k in R, k);
  const src = read("tools/hoochat-eval.mjs");
  assert.match(src, /assertLocked\(/); assert.match(src, /from "\.\/eval-guard\.mjs"/);
  assert.doesNotMatch(src, /\bfetch\s*\(|https?:\/\//, "nothing leaves the machine");
});

test("D1 delivery plan: typing, speed, pauses, cap, reduced motion", () => {
  const D = fresh("hoochat/hoochat-deliver.js");
  const B = [{ text: "ช่วงนี้เรื่องหัวใจของคุณค่อนข้างเปิดกว้าง" }, { text: "ลองชวนคนที่คุณใส่ใจคุยเรื่องเล็ก ๆ ดูนะ" }, { text: "Short." }];
  for (const v of [0, 0.5, 0.999]) {
    const p = D.plan(B, { rand: () => v });
    assert.ok(p.typing >= 600 && p.typing <= 1000, "typing " + p.typing);
    assert.equal(p.items[0].start, p.typing, "first text right after the typing line (within 1 s)");
    p.items.forEach((it, i) => {
      assert.ok(it.cps >= 35 && it.cps <= 45, "cps " + it.cps);
      assert.equal(it.end - it.start, Math.round(D.clusters(B[i].text).length / it.cps * 1000));
      if (i) { const g = it.start - p.items[i - 1].end; assert.ok(g >= 400 && g <= 800, "gap " + g); }
    });
    assert.ok(p.capAt <= 7000);
  }
  const long = Array.from({ length: 4 }, () => ({ text: "ก".repeat(200) }));
  const p = D.plan(long, { rand: () => 0.5 });
  assert.equal(p.capAt, 7000); const f = D.frame(p, 7000); assert.equal(f.done, true);
  assert.deepEqual(f.shown, long.map(b => D.clusters(b.text).length), "the rest at once at 7 s");
  const rm = D.plan(B, { rand: () => 0.5, reduced: true });
  assert.equal(rm.typing, 0); assert.equal(rm.capAt, 0);
  const f0 = D.frame(rm, 0); assert.equal(f0.done, true); assert.equal(f0.typing, false);
  assert.deepEqual(f0.shown, B.map(b => D.clusters(b.text).length));
  assert.deepEqual(D.plan(B, { rand: () => 0.3 }), D.plan(B, { rand: () => 0.3 }), "pure: same input, same plan");
});

test("D2 player: injected clock, tap shows all, clusters never cut a Thai mark", async () => {
  const D = fresh("hoochat/hoochat-deliver.js");
  assert.deepEqual(D.clusters("น้ำใจ"), ["น้ำ", "ใ", "จ"], "a consonant keeps its marks and sara am");
  for (const c of D.clusters("ที่นี่ก็ดีนะคุณ 😊")) assert.doesNotMatch(c, /^[ัำ-ฺ็-๎]/, "no cluster starts with a Thai mark: " + c);
  assert.equal(D.clusters("ที่นี่ก็ดีนะคุณ 😊").join(""), "ที่นี่ก็ดีนะคุณ 😊");
  let t = 0; const timers = [];
  const clock = { now: () => t, setTimeout: (fn, ms) => { timers.push({ at: t + ms, fn }); return timers.length; }, clearTimeout: id => { if (timers[id - 1]) timers[id - 1].fn = null; } };
  const run = ms => { const end = t + ms; for (;;) { timers.sort((a, b) => a.at - b.at); const n = timers.find(x => x.fn && x.at <= end); if (!n) break; t = n.at; const fn = n.fn; n.fn = null; fn(); } t = end; };
  const B = [{ text: "สวัสดีคุณ" }, { text: "วันนี้ดีนะ" }];
  const frames = [];
  const pl = D.player({ bubbles: B, plan: D.plan(B, { rand: () => 0 }), clock, onFrame: f => frames.push(f) });
  run(300); assert.equal(frames[frames.length - 1].typing, true); assert.equal(frames[frames.length - 1].shown[0], 0);
  run(700); const mid = frames[frames.length - 1]; assert.ok(mid.shown[0] > 0, "first text within 1 s");
  pl.skip(); const last = frames[frames.length - 1];
  assert.equal(last.done, true); assert.deepEqual(last.shown, B.map(b => D.clusters(b.text).length));
  const n = frames.length; run(10000); assert.equal(frames.length, n, "no frame after the end");
  await pl.done;
});

test("D3 bubbles from any layout; ask-back as the last bubble", () => {
  const D = fresh("hoochat/hoochat-deliver.js");
  const L = { cat: "ความรัก", title: "ใจเปิด", key: "ช่วงนี้ดี", paras: ["หนึ่ง", "สอง"], tryThis: "ลองคุย", end: "สู้ ๆ" };
  const b = D.splitBubbles(L, { tryLabel: "ลองทำ" });
  assert.deepEqual(b.map(x => x.text), ["ช่วงนี้ดี", "หนึ่ง", "สอง", "ลองทำ: ลองคุย", "สู้ ๆ"]);
  assert.equal(b[0].kind, "key");
  const v = D.splitBubbles({ bubbles: ["ก", "ข"], ask: { q: "ต่อเรื่องไหน", chips: ["ค", "ง"] } });
  assert.deepEqual(v.map(x => x.text), ["ก", "ข", "ต่อเรื่องไหน"]); assert.equal(v[2].kind, "ask"); assert.deepEqual(v[2].chips, ["ค", "ง"]);
  assert.deepEqual(D.splitBubbles(null), []);
});

test("D4 UI wiring: one delivery path, typing line in three languages, tap anywhere, reduced motion, scripts loaded", () => {
  const I = fresh("hoochat/hoochat-i18n.js");
  assert.equal(I.t("t.typing", "th"), "หมอฮู้กำลังดูดวง…");
  assert.ok(I.t("t.typing", "en").includes("Master Hoo")); assert.ok(I.t("t.typing", "zh").includes("胡大师"));
  for (const l of ["th", "en", "zh"]) assert.ok(I.t("m.clarify", l).length > 0 && I.t("m.clarify", l) !== "m.clarify");
  const ui = read("hoochat/hoochat-ui.js");
  assert.match(ui, /LQHooDeliver/); assert.match(ui, /prefers-reduced-motion/); assert.match(ui, /"t\.typing"/);
  assert.match(ui, /addEventListener\("(?:click|pointerdown)"[^\n]*skip|skip\(\)/, "a tap shows everything");
  assert.equal((ui.match(/function deliver\(/g) || []).length, 1, "one delivery function");
  assert.doesNotMatch(ui, /appendChild\(answerCard\(/, "answers no longer appear all at once");
  const S = fresh("hoochat/hoochat-config.js"), at = f => S.SCRIPTS.findIndex(x => x.startsWith(f));
  for (const f of ["hoochat-match.js", "hoochat-deliver.js", "hoochat-tele.js"]) { assert.ok(at(f) >= 0, f); assert.ok(at(f) < at("hoochat-core.js"), f + " before the core"); }
  assert.equal(S.HOOCHAT_ON, false, "the module stays off");
});

test("P1 privacy log: off by default, no text unless opted in, hc-* key, deleted with everything", () => {
  const Tl = fresh("hoochat/hoochat-tele.js"), Store = fresh("hoochat/hoochat-store.js");
  assert.equal(Tl.TELE_ON, false);
  const log = [], local = fakeStorage(log);
  let t = Tl.create({ local, now: () => NOW });
  assert.equal(t.on(), false); t.log({ topic: "love", intent: "love.month", matched: true, band: "high" }, "secret text");
  assert.equal(log.filter(([op]) => op === "set").length, 0, "off: nothing written");
  t = Tl.create({ local, on: true, now: () => NOW });
  t.log({ topic: "love", intent: "love.month", matched: true, band: "high", text: "sneaky", extra: 1 }, "ความรักของฉัน PRIVATEWORD");
  const sets = log.filter(([op]) => op === "set");
  assert.ok(sets.length >= 1 && sets.every(([, k]) => k.startsWith("hc-")));
  assert.ok(!sets.some(([, , v]) => /PRIVATEWORD|sneaky|ความรักของฉัน/.test(v)), "no message text without opt-in");
  assert.deepEqual(Object.keys(t.list()[0]).sort(), ["band", "intent", "matched", "topic"].concat(["d"]).sort());
  t.log({ topic: "x y z <b>", intent: "free text here", matched: "yes", band: "??" });
  const last = t.list()[t.list().length - 1];
  assert.ok(!/\s|</.test(last.topic + last.intent), "only id-like values"); assert.equal(typeof last.matched, "boolean");
  t.setTextOptIn(true); t.log({ topic: "love", intent: "love.month", matched: true, band: "high" }, "PRIVATEWORD2");
  assert.equal(t.list()[t.list().length - 1].text, "PRIVATEWORD2", "text only after the person opted in");
  const store = Store.create({ local, session: fakeStorage() });
  store.deleteAll();
  assert.ok(![...local.m.keys()].some(k => k.startsWith("hc-")), "deleteAll removes the log");
  for (const f of readdirSync(join(ROOT, "hoochat")).filter(x => /^hoochat-(match|deliver|tele)\.js$/.test(x))) {
    const code = read("hoochat/" + f).replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, "");
    assert.doesNotMatch(code, /\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon|import\s*\(/, f);
  }
});
