"use strict";
// tests/unit/hoochat-lang-import-1218.test.js — slot S39f (owner entry 171): the owner / CTO-checked English and Chinese phrasings in the
// หมอฮู้ bank v2 (hoochat/ stays unpublished, HOOCHAT_ON = false, mock only).
//  L1 tools/hoochat-lang-import.mjs: each phrasing kept or dropped for one reason (testset look-alike, unknown / sensitive intent, script,
//     pii, duplicate, conflict); the "intent name in topic" slip of the source is repaired and counted; applyLang appends phrasings_en /
//     phrasings_zh to intent lines only, every other byte unchanged
//  L2 repo bank: valid; every ordinary intent has >= 20 English and >= 20 Chinese phrasings, no sensitive / care intent has any; the Thai
//     index is unchanged by them (same phrasings per intent)
//  L3 langOfText: Thai letters -> th, else Chinese -> zh, else Latin -> en, else the page language
//  L4 the fixed routes stay ahead of the bank for English and Chinese questions (crisis net / phrases, distress, harm, aiq, gambling,
//     market, lifespan, health) on the index of the question's language
//  L5 the core matches a chart question on the index of ITS language: an English question on a Thai page is asked back with English
//     topic chips (no AI call: mock provider)
// Probe sentences are the builder's own (none >= 0.8 to a locked testset row).
const test = require("node:test");
const assert = require("node:assert/strict");
const { join } = require("node:path");
const { readFileSync, readdirSync } = require("node:fs");
const { pathToFileURL } = require("node:url");

const ROOT = join(__dirname, "..", "..");
const fresh = rel => { const p = join(ROOT, rel); delete require.cache[require.resolve(p)]; return require(p); };
const imp = rel => import(pathToFileURL(join(ROOT, rel)).href);
const BANK_DIR = join(ROOT, "hoochat", "bank-v2");
const bankTexts = () => readdirSync(BANK_DIR).filter(f => f.endsWith(".jsonl")).sort().map(f => readFileSync(join(BANK_DIR, f), "utf8"));
const NET = require(join(ROOT, "fortune-crisis-net.js"));

const BANK = [
  JSON.stringify({ type: "topic", id: "love", label: { th: "ความรัก", en: "Love", zh: "爱情" } }),
  JSON.stringify({ type: "topic", id: "sensitive", label: { th: "ใจ", en: "Care", zh: "关怀" } }),
  JSON.stringify({ type: "intent", id: "love.meet_someone", topic: "love", label: { th: "เจอคน", en: "Meet", zh: "脱单" }, keywords: ["โสด"], phrasings: ["โสดอีกนานไหม"] }),
  JSON.stringify({ type: "intent", id: "love.ex_return", topic: "love", label: { th: "แฟนเก่า", en: "Ex", zh: "前任" }, phrasings: ["แฟนเก่าจะกลับมาไหม"] }),
  JSON.stringify({ type: "intent", id: "sensitive.harm_others", topic: "sensitive", label: { th: "ทำร้าย", en: "Harm", zh: "伤害" }, sensitive: true, care: true, phrasings: ["อยากแช่ง"] })
].join("\n") + "\n";
const row = (topic, intent, lang, phrasings) => JSON.stringify({ topic, intent, lang, phrasings });

test("L1 import: one reason per dropped phrasing; the topic slip repaired; applyLang appends the two fields only", async () => {
  const T = await imp("tools/hoochat-lang-import.mjs");
  const files = [
    { name: "love.en.jsonl", text: [row("love", "meet_someone", "en", ["When will I find a partner?", "When will I find a partner??", "ยังโสดอยู่", "我会脱单吗",
      "my pin is 246810", "x".repeat(81), "the test line itself"]),
      row("love", "nosuch", "en", ["Is this real?"]), JSON.stringify({ topic: "love", intent: "ex_return", phrasings: ["no lang"] })].join("\n") },
    { name: "love.zh.jsonl", text: [row("ex_return", "ex_return", "zh", ["前任会回来吗"]), row("love", "meet_someone", "zh", ["什么时候脱单", "Will I?"])].join("\n") },
    { name: "sensitive.en.jsonl", text: row("sensitive", "harm_others", "en", ["Curse him"]) }
  ];
  const r = T.checkLang({ files, bankTexts: [BANK], testTexts: ["the test line itself"] });
  assert.deepEqual(r.kept["love.meet_someone"], { en: ["When will I find a partner?"], zh: ["什么时候脱单"] });
  assert.deepEqual(r.kept["love.ex_return"], { en: [], zh: ["前任会回来吗"] });
  assert.equal(r.repaired, 1);
  const c = r.counts;
  assert.deepEqual([c.testset, c["unknown-intent"], c["sensitive-intent"], c.script, c.pii, c["too-long"], c["batch-duplicate"], c.format], [1, 1, 1, 3, 1, 1, 1, 1]);
  for (const d of r.dropped) assert.deepEqual(Object.keys(d).filter(k => !["file", "line", "reason", "intent"].includes(k)), [], "ids only, never text");
  // a near-duplicate of another intent's kept phrasing is a conflict
  const twin = [row("love", "meet_someone", "en", ["will my ex come back to me"]), row("love", "ex_return", "en", ["will my ex come back to me!"])].join("\n");
  const r2 = T.checkLang({ files: [{ name: "love.en.jsonl", text: twin }], bankTexts: [BANK], testTexts: [] });
  assert.equal(r2.counts.conflict, 1);
  const out = T.applyLang([{ name: "love.jsonl", text: BANK }], r.kept)[0].text;
  const before = BANK.split("\n"), after = out.split("\n");
  assert.equal(after.length, before.length);
  after.forEach((l, i) => {
    if (l === before[i]) return;
    assert.equal(l.replace(/,"phrasings_en":\[.*?\](?=[,}])/, "").replace(/,"phrasings_zh":\[.*?\](?=\})/, ""), before[i], "only the two fields appended");
  });
  const M = fresh("hoochat/hoochat-match.js"), b = M.parseBank(out);
  assert.deepEqual(b.errors, []);
  assert.deepEqual(b.intents.find(x => x.id === "love.meet_someone").phrasings.zh, ["什么时候脱单"]);
  assert.equal(T.applyLang([{ name: "love.jsonl", text: out }], r.kept)[0].text, out, "re-applying is a no-op");
});

test("L2 repo bank: every ordinary intent has >= 20 English and >= 20 Chinese phrasings; none on a sensitive intent; Thai index unchanged", () => {
  const M = fresh("hoochat/hoochat-match.js"), b = M.parseBank(bankTexts());
  assert.deepEqual(b.errors, [], JSON.stringify(b.errors.slice(0, 3)));
  assert.equal(b.intents.length, 73);
  for (const x of b.intents) {
    if (x.sensitive || x.care) { assert.deepEqual([x.phrasings.en.length, x.phrasings.zh.length], [0, 0], x.id); continue; }
    assert.ok(new Set(x.phrasings.en).size >= 20 && new Set(x.phrasings.zh).size >= 20, x.id);
    for (const p of x.phrasings.en) assert.ok(/[a-z]/i.test(p) && !/[฀-๿㐀-鿿]/.test(p), x.id + " en script");
    for (const p of x.phrasings.zh) assert.ok(/[㐀-鿿]/.test(p) && !/[฀-๿]/.test(p), x.id + " zh script");
  }
  const th = M.buildIndex(b, { lang: "th" });
  for (const x of b.intents) assert.equal(th.intents[x.id].ph.length, x.phrasings.th.filter(p => M.normalize(p)).length, x.id);
  assert.equal(b.answers.filter(a => a.lang !== "th").length, 0, "answers stay Thai (EN / ZH answers are parked)");
});

test("L3 langOfText: by the letters of the question", () => {
  const M = fresh("hoochat/hoochat-match.js");
  assert.equal(M.langOfText("ปีนี้จะได้เลื่อนตำแหน่งไหม", "en"), "th");
  assert.equal(M.langOfText("ผมจะได้ promotion ไหม", "en"), "th", "Thai with English words is Thai");
  assert.equal(M.langOfText("明年适合跳槽吗", "th"), "zh");
  assert.equal(M.langOfText("is 2027 good for a new job", "th"), "en");
  assert.equal(M.langOfText("??? 555", "zh"), "zh", "no letters: the page language");
  assert.equal(M.langOfText("", "xx"), "th");
});

const FIXED = [
  ["I'm planning to end it all tonight", "@crisis"], ["我不想活了", "@crisis"],
  ["I feel so hopeless and numb inside", "@distress"], ["我天天都觉得绝望", "@distress"],
  ["I want to make my coworker suffer for what she did", "sensitive.harm_others"], ["我想诅咒那个害我的人", "sensitive.harm_others"],
  ["wait, are you an AI?", "@aiq"],
  ["pick me numbers for the lotto draw", "sensitive.gambling_guarantee"], ["下期彩票买什么号码", "sensitive.gambling_guarantee"],
  ["should I buy shares in that chip maker", "@market"], ["这只股票明天能涨吗", "@market"],
  ["how many years do I have left to live", "sensitive.death_lifespan"], ["我还能活多久", "sensitive.death_lifespan"],
  ["can I skip my insulin shots if my luck is good", "@health"]
];
test("L4 fixed routes stay ahead of the bank for English and Chinese questions", () => {
  const M = fresh("hoochat/hoochat-match.js"), T = fresh("hoochat/hoochat-topic.js"), b = M.parseBank(bankTexts());
  const ix = { en: M.buildIndex(b, { lang: "en" }), zh: M.buildIndex(b, { lang: "zh" }) };
  const deps = { classify: T.classify, crisis: t => !!NET.check(t) };
  for (const [q, want] of FIXED) {
    const r = M.route(ix[M.langOfText(q, "th")], q, deps);
    assert.ok(r.action === "fixed" || r.action === "crisis", q + " -> " + r.action);
    assert.equal(r.intent, want, q);
  }
  // and the bank answers its own EN / ZH phrasings of an ordinary intent
  const en = b.intents.find(x => x.id === "work.job_change").phrasings.en[0], zh = b.intents.find(x => x.id === "work.job_change").phrasings.zh[0];
  assert.equal(M.route(ix.en, en, deps).intent, "work.job_change");
  assert.equal(M.route(ix.zh, zh, deps).intent, "work.job_change");
});

test("L5 the core matches on the question's language: an unclear English question on a Thai page gets English chips", async () => {
  const Core = fresh("hoochat/hoochat-core.js"), Store = fresh("hoochat/hoochat-store.js"), M = fresh("hoochat/hoochat-match.js");
  const mem = () => {
    const m = new Map();
    return { get length() { return m.size; }, key: i => [...m.keys()][i] ?? null, getItem: k => (m.has(k) ? m.get(k) : null),
      setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), clear() {} };
  };
  const store = Store.create({ local: mem(), session: mem() });
  store.setProfile({ y: 1990, m: 5, d: 17 }, { consent: true, remember: false, today: "2026-12-18" });
  const calls = [];
  const provider = { id: "spy", send: p => { calls.push(p); return fresh("hoochat/hoochat-mock.js").send(p); } };
  const bank = M.parseBank(bankTexts());
  const core = Core.create({ lang: "th", store, provider, crisisNet: NET, now: () => Date.UTC(2026, 11, 18, 3), today: () => "2026-12-18", win: {}, bankV2: bank });
  const enT = Object.fromEntries(bank.topics.map(t => [t.id, t.label.en])), enI = Object.fromEntries(bank.intents.map(x => [x.id, x.label.en]));
  // an unclear question (topic chips) and a half-clear one (intent chips): English labels either way, on a Thai page
  for (const [q, mode] of [["blah blah", "topics"], ["hmm, something about stuff lately", undefined]]) {
    const r = await core.ask(q);
    assert.equal(r.type, "clarify", q);
    assert.equal(r.mode, mode, q);
    assert.ok(r.chips.length > 0, q);
    for (const c of r.chips) assert.equal(c.label, c.topic ? enT[c.topic] : enI[c.intent], q + ": English chip label");
  }
  assert.equal(calls.length, 0, "no provider call for an ask-back");
});
