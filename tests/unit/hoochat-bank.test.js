"use strict";
// tests/unit/hoochat-bank.test.js — FIXED TEST SET, "หมอฮู้ตอบ" engine (owner entry 136, extending 135; slot S18), locked BEFORE the code
// (evals-locks/hoochat-1214.sha256; on origin/main every case fails: hoochat/ does not exist). The bank below is a tiny SAMPLE
// for the tests only (no real bank content ships).
//  B1 INTENT on the device: love / work / money / health / family / decision / business / study / compat from keywords (TH / EN /
//     ZH) or the chosen chip; off-topic kinds; "matched" marks a common question
//  B2 SEEDED VARIANT: user + date give the same variant every time (any wording of the same intent, any core instance); other
//     days can give other variants; drafts never picked unless asked (dev)
//  B3 BANK FIRST: a common question with a usable bank row is answered from the bank and no provider is called; an unusual
//     free-text question goes to the provider; an off-topic question takes the off-topic bank and is never charged
//  B4 AI FAILURE keeps the SAME LAYOUT: failure / time-out / used-up budget / post-check failure -> a bank answer (or the safe
//     answer) silently, the same layout fields, never an error text
//  B5 REFUND on fallback: the free question is not used; a real answer uses it
//  B6 CACHE KEY excludes personal text: AI answers are cached by (topic, element, state, month) only; a second question of the
//     same key is served from the cache with no provider call; nothing personal (question, birth date) in any key
//  B7 TRUTHFUL "are you an AI?": TH / EN / ZH, not a person, says whether AI is used (off: not used; on: some answers), never
//     charged, no provider call
//  B8 VALIDATOR / IMPORTER reject bad rows (missing / unknown field, slot not allowed, literal date / year / planet / term,
//     banned words, too long, Thai in EN / ZH, paragraph count, off-topic slots, duplicates, not JSON); the importer keeps
//     approved rows only (drafts only with --drafts) and the data file holds no draft
//  B9 bank text passes the 135 post-check once filled; a row whose slot has no value in the sheet is not used
const test = require("node:test");
const assert = require("node:assert/strict");
const { join } = require("node:path");
const { pathToFileURL } = require("node:url");

const ROOT = join(__dirname, "..", "..");
const fresh = rel => { const p = join(ROOT, rel); delete require.cache[require.resolve(p)]; return require(p); };
const NOW = Date.UTC(2026, 11, 14, 3, 0);
const P1 = { y: 1985, m: 7, d: 13, h: 9, mi: 30 }; // day master 癸 (water); December 2026 流月 庚子 = six harmony -> "good"
const NET = require(join(ROOT, "fortune-crisis-net.js"));
const THAI = /[฀-๿]/;
function fakeStorage() {
  const m = new Map();
  return { get length() { return m.size; }, key: i => [...m.keys()][i] ?? null, getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); }, clear: () => { throw new Error("clear() is not allowed"); }, m };
}
const row = (id, o) => ({ id, lang: "th", kind: "chart", topic: "work", element: "any", state: "any", variant: 0,
  title: "งานช่วงนี้ไปได้ดี", key: "ช่วง {period_start} ถึง {period_end} งานของคุณมีจังหวะดี",
  paras: ["คุณลองเริ่มงานสำคัญใน {good_day} และใช้สี{lucky_color}ช่วยเพิ่มความมั่นใจ", "{caution_day} เป็นวันควรระวัง ค่อยๆ ทำอย่างใจเย็น"],
  try: "จดงานสำคัญสามอย่างของสัปดาห์", end: "หมอฮู้เป็นกำลังใจให้คุณ", status: "approved", ...o });
const SAMPLE = [
  row("th-work-water-good-0", { element: "water", state: "good", variant: 0, title: "งานเดือนนี้: แบบที่หนึ่ง" }),
  row("th-work-water-good-1", { element: "water", state: "good", variant: 1, title: "งานเดือนนี้: แบบที่สอง" }),
  row("th-work-water-good-2", { element: "water", state: "good", variant: 2, title: "งานเดือนนี้: แบบที่สาม" }),
  row("th-work-any-any-0", { title: "งานเดือนนี้: แบบทั่วไป" }),
  row("th-love-draft-0", { topic: "love", title: "ร่างที่ยังไม่ผ่านการตรวจ", status: "draft" }),
  row("th-knowledge-0", { kind: "knowledge", topic: "general", title: "เรื่องนี้เป็นความรู้ทั่วไป", key: "คำถามนี้ไม่เกี่ยวกับดวงของคุณ หมอฮู้ตอบสั้นๆ ได้",
    paras: ["หมอฮู้จะตอบตรงๆ โดยไม่ยัดเรื่องดวง", "ถ้าอยากรู้เรื่องดวงของคุณ ถามต่อได้เลย"], try: "ลองถามเรื่องดวงของคุณดูไหม", end: "ขอบคุณที่ถามนะ" }),
  row("en-work-any-any-0", { lang: "en", title: "Work this month", key: "From {period_start} to {period_end} work has a steady rhythm for you.",
    paras: ["Try starting something important on {good_day}; {lucky_color} can be your colour.", "{caution_day} is a day to take care: go slowly."],
    try: "Write down the three most important tasks of your week.", end: "Master Hoo is cheering you on." })
];
function setup(o = {}) {
  const Core = fresh("hoochat/hoochat-core.js"), Store = fresh("hoochat/hoochat-store.js");
  const store = Store.create({ local: fakeStorage(), session: fakeStorage() });
  store.setProfile(o.profile || P1, { consent: true, remember: false, today: "2026-12-14" });
  let day = o.day || "2026-12-14";
  const calls = [];
  const provider = o.provider || { id: "spy", send: p => { calls.push(p); return fresh("hoochat/hoochat-mock.js").send(p); } };
  const core = Core.create({ lang: o.lang || "th", store, provider, bank: "bank" in o ? o.bank : SAMPLE, crisisNet: NET, now: () => NOW, today: () => day,
    dev: o.dev === true, win: o.win || {}, timeoutMs: o.timeoutMs });
  return { core, store, calls, setDay: d => { day = d; } };
}
const SHAPE = ["cat", "title", "key", "paras", "tryThis", "end"];

test("B1 intent detected on the device (keywords or chip)", () => {
  const T = fresh("hoochat/hoochat-topic.js");
  const CASES = {
    love: ["ความรักช่วงนี้เป็นอย่างไร", "How is my love life?", "我的感情运如何"],
    work: ["การงานเดือนนี้เป็นอย่างไร", "How is my job going?", "我的工作运如何"],
    money: ["การเงินของฉันช่วงนี้", "How is my money this month?", "我的财运怎么样"],
    health: ["สุขภาพเดือนนี้เป็นอย่างไร", "How is my health this month?", "我这个月的健康运"],
    family: ["ครอบครัวของฉันช่วงนี้", "How is my family this month?", "我的家庭运如何"],
    decision: ["ควรตัดสินใจเรื่องนี้ตอนไหนดี", "Should I make the move this month?", "我该不该现在决定"],
    business: ["ธุรกิจของฉันเดือนนี้", "How is my business this month?", "我的生意怎么样"],
    study: ["การเรียนและการสอบของฉัน", "How will my exams go?", "我的考试运如何"],
    compat: ["ดูคู่กับคนในใจ", "Are we compatible?", "我们合不合"]
  };
  for (const [topic, qs] of Object.entries(CASES)) for (const q of qs) {
    const c = T.classify(q);
    assert.equal(c.kind, "chart", q); assert.equal(c.topic, topic, q); assert.equal(c.matched, true, q);
  }
  const u = T.classify("ทำไมช่วงนี้ฉันฝันแปลกๆ บ่อย");
  assert.equal(u.kind, "chart"); assert.equal(u.matched, false, "an unusual free-text question is not a common one");
  assert.equal(T.classify("อะไรก็ได้", { chip: "work" }).topic, "work", "the chip sets the intent");
  assert.equal(T.classify("x", { chip: "love" }).topic, "compat");
  assert.deepEqual([T.classify("x", { chip: "next" }).month, T.classify("x", { chip: "next" }).matched], [1, true]);
  assert.equal(T.classify("x", { chip: "nonsense" }).matched, false, "an unknown chip is ignored");
  for (const [q, k] of [["ดาวอังคารอยู่ห่างโลกเท่าไหร่", "knowledge"], ["หุ้นตัวไหนจะขึ้น", "market"], ["Are you an AI?", "aiq"], ["คุณเป็นบอทหรือคนจริง", "aiq"], ["你是机器人吗", "aiq"]])
    assert.equal(T.classify(q).kind, k, q);
});

test("B2 seeded variant: stable for user + date, any wording; days differ; drafts only when asked", async () => {
  const B = fresh("hoochat/hoochat-bank.js");
  const seed = B.seedOf("1985-7-13", "2026-12-14", "chart:work");
  assert.equal(seed, B.seedOf("1985-7-13", "2026-12-14", "chart:work"));
  const o = { lang: "th", kind: "chart", topic: "work", element: "water", state: "good" };
  const r1 = B.pick(SAMPLE, { ...o, seed }), r2 = B.pick(SAMPLE.slice().reverse(), { ...o, seed });
  assert.equal(r1.id, r2.id, "row order does not matter");
  assert.match(r1.id, /^th-work-water-good-/, "the most specific tier");
  const titles = new Set();
  for (const q of ["การงานเดือนนี้เป็นอย่างไร", "งานช่วงนี้ดีไหม", "เจ้านายกับงานของฉัน"]) {
    const s = setup();
    const r = await s.core.ask(q);
    assert.equal(r.source, "bank"); titles.add(r.layout.title);
  }
  assert.equal(titles.size, 1, "any wording of the same intent, same user, same day = same variant");
  const seen = new Set();
  for (let d = 1; d <= 28; d++) seen.add(B.pick(SAMPLE, { ...o, seed: B.seedOf("1985-7-13", `2026-12-${String(d).padStart(2, "0")}`, "chart:work") }).id);
  assert.ok(seen.size >= 2, "other days can give other variants");
  assert.equal(B.pick(SAMPLE, { lang: "th", kind: "chart", topic: "love", element: "water", state: "good", seed: 1 }), null, "a draft is never picked");
  assert.equal(B.pick(SAMPLE, { lang: "th", kind: "chart", topic: "love", element: "water", state: "good", seed: 1, drafts: true }).id, "th-love-draft-0");
  const s = setup();
  const r = await s.core.ask("ความรักเดือนนี้เป็นอย่างไร");
  assert.notEqual(r.source, "bank", "customers never see a draft row");
  assert.ok(!JSON.stringify(r).includes("ร่างที่ยังไม่ผ่านการตรวจ"));
});

test("B3 bank first for common questions; unusual free text goes to the provider; off-topic bank never charged", async () => {
  let s = setup();
  let r = await s.core.ask("การงานเดือนนี้เป็นอย่างไร");
  assert.equal(r.type, "answer"); assert.equal(r.source, "bank"); assert.equal(s.calls.length, 0, "no provider for a common question");
  assert.equal(r.quote.key, "q.free");
  s = setup();
  r = await s.core.ask("x", { chip: "work" });
  assert.equal(r.source, "bank"); assert.equal(s.calls.length, 0, "a chip is a common question");
  s = setup();
  r = await s.core.ask("ทำไมช่วงนี้ฉันฝันแปลกๆ บ่อย");
  assert.equal(s.calls.length, 1, "an unusual question goes to the provider"); assert.notEqual(r.source, "bank");
  s = setup();
  r = await s.core.ask("ดาวอังคารอยู่ห่างโลกเท่าไหร่");
  assert.equal(r.source, "bank"); assert.equal(r.kind, "knowledge"); assert.equal(r.quote.cost, 0); assert.equal(s.calls.length, 0);
  assert.equal(r.layout.title, "เรื่องนี้เป็นความรู้ทั่วไป");
  assert.equal(s.store.getDay("2026-12-14").free, false, "off-topic never uses the free question");
  // no bank row for this language / intent: the provider (mock) answers as before
  s = setup({ bank: [] });
  r = await s.core.ask("การงานเดือนนี้เป็นอย่างไร");
  assert.equal(s.calls.length, 1); assert.equal(r.source, "mock");
});

test("B4 + B5 AI failure / time-out / budget / post-check failure: silent fallback in the same layout, refund", async () => {
  const fail = [
    ["failure", () => Promise.resolve({ ok: false, reason: "provider_error" })],
    ["budget", () => Promise.resolve({ ok: false, reason: "budget_exceeded" })],
    ["thrown", () => Promise.reject(new Error("down"))],
    ["timeout", () => new Promise(() => {})],
    ["post-check", () => Promise.resolve({ ok: true, text: "#cat การงาน\n#key วันดีคือ 3 ม.ค. 2031 ดาวพฤหัสบดีหนุน\n#p ราศีสิงห์" })]
  ];
  for (const [name, send] of fail) for (const bank of [SAMPLE, []]) {
    let n = 0;
    const s = setup({ bank, timeoutMs: 30, provider: { id: "ai", send: p => { n++; return send(p); } } });
    const r2 = await s.core.ask("ทำไมช่วงนี้ฉันฝันแปลกๆ บ่อย"); // unusual free text: goes to the provider
    assert.ok(n >= 1, name + ": the provider was asked");
    assert.equal(r2.type, "fallback", name);
    assert.deepEqual(Object.keys(r2.layout).filter(k => SHAPE.includes(k)).sort(), SHAPE.slice().sort(), name + ": the same layout");
    assert.ok(r2.layout.key && r2.layout.paras.length >= 2, name);
    assert.ok(!/error|provider|budget|timeout|ผิดพลาด/i.test([r2.layout.title, r2.layout.key, ...r2.layout.paras].join(" ")), name + ": silent (no error text)");
    assert.equal(r2.refunded, true, name + ": refunded"); assert.equal(s.store.getDay("2026-12-14").free, false);
  }
  // a fallback with a bank row present uses the bank row (same layout as a bank answer)
  const s = setup({ timeoutMs: 30, provider: { id: "ai", send: () => Promise.resolve({ ok: false, reason: "budget_exceeded" }) } });
  const r = await s.core.ask("ทำไมช่วงนี้ฉันฝันแปลกๆ บ่อย", { chip: "work" });
  assert.equal(r.source, "bank", "a chip question never needed the AI");
  const s2 = setup({ timeoutMs: 30, provider: { id: "ai", send: () => Promise.resolve({ ok: false, reason: "budget_exceeded" }) } });
  const r3 = await s2.core.ask("ทำไมช่วงนี้ฉันฝันแปลกๆ บ่อย");
  assert.equal(r3.type, "fallback"); assert.ok(["bank", "safe"].includes(r3.source));
  // a real answer uses the free question
  const s3 = setup({ bank: [] });
  await s3.core.ask("ทำไมช่วงนี้ฉันฝันแปลกๆ บ่อย");
  assert.equal(s3.store.getDay("2026-12-14").free, true);
});

test("B6 cache: AI answers keyed by (topic, element, state, month) only; served again without a call", async () => {
  const Core = fresh("hoochat/hoochat-core.js"), F = fresh("hoochat/hoochat-facts.js");
  const sheet = F.build(P1, { now: NOW, lang: "th" });
  const key = Core.cacheKey({ topic: "general" }, sheet);
  assert.equal(key, "general|water|good|2026-12");
  const g = sheet.f.goodDays[0].slice(8).replace(/^0/, "");
  let n = 0;
  const ai = { id: "ai", send: () => { n++; return Promise.resolve({ ok: true, text: `#cat ภาพรวม\n#title เดือนนี้\n#key วันดีคือ ${g} ธ.ค.\n#p หนึ่ง\n#p สอง\n#try ลอง\n#end จบ` }); } };
  const s = setup({ bank: [], provider: ai, dev: true });
  const Q = "ทำไมช่วงนี้ฉันฝันแปลกๆ บ่อย MARKERQ";
  let r = await s.core.ask(Q);
  assert.equal(r.source, "ai"); assert.equal(n, 1);
  const keys = s.core.cacheKeys();
  assert.deepEqual(keys, ["general|water|good|2026-12"]);
  for (const k of keys) {
    assert.match(k, /^[a-z]+\|(?:wood|fire|earth|metal|water)\|(?:good|neutral|caution)\|\d{4}-\d{2}$/);
    assert.ok(!k.includes("MARKERQ") && !k.includes("1985") && !k.includes("13"), "no personal text in the key");
  }
  r = await s.core.ask("อีกเรื่องที่แปลกๆ ในชีวิตช่วงนี้");
  assert.equal(r.source, "cache"); assert.equal(n, 1, "served from the cache: no provider call");
  // a mock (non-AI) answer is never cached
  const m = setup({ bank: [], dev: true });
  await m.core.ask(Q);
  assert.deepEqual(m.core.cacheKeys(), []);
  // the cached answer is checked again against the person's sheet: a cached text whose date is not in this sheet is not shown
  const src = require("node:fs").readFileSync(join(ROOT, "hoochat", "hoochat-core.js"), "utf8");
  assert.match(src, /cache\[key\] && Ck\.check\(cache\[key\], sheet\)\.ok/);
});

test("B7 truthful answer to 'are you an AI?'", async () => {
  const I = fresh("hoochat/hoochat-i18n.js");
  for (const [lang, q] of [["th", "คุณเป็น AI ไหม"], ["en", "Are you an AI or a real person?"], ["zh", "你是AI吗"]]) {
    for (const aiOn of [false, true]) {
      const calls = [];
      const prov = { id: aiOn ? "ai" : "mock", send: p => { calls.push(p); return Promise.resolve({ ok: true, text: "#key x" }); } };
      const s = setup({ lang, provider: prov });
      const r = await s.core.ask(q);
      assert.equal(r.kind, "aiq"); assert.equal(r.type, "answer"); assert.equal(r.quote.cost, 0); assert.equal(calls.length, 0, "no provider call");
      const t = [r.layout.title, r.layout.key, ...r.layout.paras].join(" ");
      assert.ok({ th: /ไม่ใช่คน/, en: /not a real person/, zh: /不是真人/ }[lang].test(t), "not a person: " + t);
      if (aiOn) assert.ok({ th: /ด้วย AI/, en: /answered by AI/, zh: /由 AI 回答/ }[lang].test(t), "says some answers are AI: " + t);
      else assert.ok({ th: /ยังไม่ได้ใช้ AI/, en: /No AI is used yet/, zh: /尚未使用 AI/ }[lang].test(t), "says no AI is used: " + t);
      if (lang !== "th") assert.ok(!THAI.test(t));
      assert.equal(s.store.getDay("2026-12-14").free, false);
    }
  }
  // the speaker label: "หมอฮู้ตอบ" (no claim every reply is live AI)
  assert.equal(I.t("c.bot", "th"), "หมอฮู้ตอบ");
  assert.doesNotMatch(I.t("c.bot", "en") + I.t("c.bot", "zh"), /\bAI\b|live/i);
});

test("B8 validator and importer reject bad rows; approved only by default", async () => {
  const B = fresh("hoochat/hoochat-bank.js");
  for (const r of SAMPLE) assert.deepEqual(B.validateRow(r), [], r.id);
  const BAD = [
    ["missing field", (() => { const r = row("a"); delete r.end; return r; })()],
    ["unknown field", row("b", { extra: 1 })],
    ["slot not allowed", row("c", { key: "ช่วง {birth_date} ดี" })],
    ["stray brace", row("c2", { key: "ช่วง {period_start ดี" })],
    ["literal date", row("d", { key: "วันที่ 13 ธ.ค. ดีมาก" })],
    ["literal year", row("d2", { key: "ปี 2027 ดีมาก" })],
    ["literal planet", row("e", { key: "ดาวพฤหัสบดีหนุนคุณ" })],
    ["literal term", row("e2", { key: "ราศีสิงห์ช่วยคุณ" })],
    ["banned price", row("f", { key: "คำถามละ 9 บาท" })],
    ["banned lottery", row("f2", { key: "เลขเด็ดงวดนี้" })],
    ["banned prediction", row("f3", { key: "ระวังอุบัติเหตุ" })],
    ["banned forbid", row("f4", { key: "ห้ามเดินทาง" })],
    ["banned link", row("f5", { key: "ดูที่ www.example.com" })],
    ["too long", row("g", { key: "ก".repeat(201) })],
    ["Thai in EN", row("h", { lang: "en", key: "Good luck ครับ" })],
    ["one paragraph", row("i", { paras: ["หนึ่ง"] })],
    ["four paragraphs", row("i2", { paras: ["หนึ่ง", "สอง", "สาม", "สี่"] })],
    ["off-topic slots", row("j", { kind: "knowledge", topic: "general", key: "ช่วง {period_start}" })],
    ["off-topic element", row("j2", { kind: "knowledge", topic: "general", element: "water" })],
    ["bad topic", row("k", { topic: "lotto" })],
    ["bad variant", row("l", { variant: 1.5 })],
    ["bad status", row("m", { status: "ok" })],
    ["tag inside", row("n", { key: "#p แทรก" })]
  ];
  for (const [name, r] of BAD) assert.ok(B.validateRow(r).length > 0, "rejected: " + name);
  const lines = SAMPLE.map(r => JSON.stringify(r)).concat(["{not json", JSON.stringify(SAMPLE[0]), JSON.stringify(BAD[2][1])]).join("\n");
  const p = B.parseJsonl(lines);
  assert.equal(p.count, SAMPLE.length);
  assert.equal(p.errors.length, 3);
  assert.ok(p.errors.some(e => e.problems.includes("not JSON")) && p.errors.some(e => e.problems.includes("duplicate id")));
  assert.ok(p.errors.every(e => Number.isInteger(e.line)));
  const Imp = await import(pathToFileURL(join(ROOT, "tools", "hoochat-bank-import.mjs")).href);
  const out = Imp.importTexts([{ source: "a.jsonl", text: lines }]);
  assert.equal(out.kept.length, SAMPLE.length - 1, "drafts left out by default");
  assert.ok(!out.out.includes("ร่างที่ยังไม่ผ่านการตรวจ") && !out.kept.some(r => r.status !== "approved"));
  assert.match(out.out, /^\/\* hoochat bank data[\s\S]*window\.LQHooBankData = \[/);
  const dev = Imp.importTexts([{ source: "a.jsonl", text: lines }], { drafts: true });
  assert.equal(dev.kept.length, SAMPLE.length); assert.match(dev.out, /WITH DRAFTS/);
  const dup = Imp.importTexts([{ source: "a.jsonl", text: JSON.stringify(SAMPLE[0]) }, { source: "b.jsonl", text: JSON.stringify(SAMPLE[0]) }]);
  assert.equal(dup.kept.length, 1); assert.ok(dup.errors.some(e => /duplicate/.test(e.problems.join(" "))));
  assert.deepEqual(B.SLOTS, ["period_start", "period_end", "good_day", "caution_day", "zodiac", "lucky_color"]);
});

test("B9 bank text passes the post-check once filled; a row with an empty slot is not used", async () => {
  const B = fresh("hoochat/hoochat-bank.js"), C = fresh("hoochat/hoochat-check.js"), F = fresh("hoochat/hoochat-facts.js");
  const Chat = await import(pathToFileURL(join(ROOT, "backend", "src", "ai", "chat.js")).href);
  for (const lang of ["th", "en"]) {
    const s = F.build(P1, { now: NOW, lang });
    for (const r of SAMPLE.filter(x => x.lang === lang && x.kind === "chart")) {
      const t = B.fill(r, s, "การงาน");
      assert.ok(t && !/\{/.test(t), "every slot filled");
      assert.deepEqual(C.check(t, s), { ok: true, problems: [] }, t);
      assert.deepEqual(Chat.replyProblems("fortune", t), [], t);
    }
    const sl = B.slotsOf(s);
    assert.ok(sl.period_start && sl.period_end && sl.good_day && sl.caution_day && sl.zodiac && sl.lucky_color);
  }
  const s = F.build(P1, { now: NOW, lang: "th" });
  const noGood = { ...s, f: { ...s.f, goodDays: [] } };
  assert.equal(B.fill(SAMPLE[0], noGood, "การงาน"), null, "a missing slot value: the row is not used");
});
