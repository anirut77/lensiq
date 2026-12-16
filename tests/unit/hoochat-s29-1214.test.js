"use strict";
// tests/unit/hoochat-s29-1214.test.js — FIXED TEST SET, หมอฮู้ bank v2 import (owner entries 146 / 147; slot S29), locked BEFORE the code
// (evals-locks/hoochat-s29-1214.sha256). Dormant / OFF / mock-only. Inline banks here are SYNTHETIC (written by the builder); the only
// real bank text is the repo copy hoochat/bank-v2/ (Codex drafts, hand-edited, never approved by the builder).
//  C1 CONVERT: the Codex draft shape -> the S28 schema (topic rows, "<topic>.<intent>" ids, th / en / zh labels <= 40, sensitive / care /
//     panel flags, ask = {q, chips}, chips without a question kept under a plain question); the testset -> {id, text, intent, accept?}
//     ("none" -> "@oos", the trailing "[n]" tag removed only on request); an unknown label is refused; _bad / _redo-* never read
//  V1 REPO BANK hoochat/bank-v2/: valid under the S28 rules (hoochat-bank.js validateRow / validateReply via the matcher, rule #7
//     included); 15 topics, 73 intents; no row approved; every sensitive answer "needs-expert-review", no slot and no fortune-period
//     wording; heavy distress hands over to ฝากใจ + the help panel (1323 / 1669 offered); gambling: no number at all; harm to others:
//     a kind refusal; lifespan: no prediction; every other answer a draft
//  V2 DE-DUPLICATED: within a topic no two answers share the same 3rd bubble; no bubble cut mid-word ("— ช", a doubled "ในใน")
//  M8 MATCHER: status "needs-expert-review" is valid and never served to customers; care / panel kept on an intent; a care intent's
//     answer takes no slot; evaluate(): a row's "accept" list counts a by-design fixed path as right (never as a wrong sensitive answer);
//     detail rows (ids only) for per-topic figures
//  K1 CORE: a care intent is answered from v2 bubbles without birth data and free of charge, with the help panel when flagged; with no
//     usable care answer the fixed distress answer + panel (never a fortune); crisis still first; the switch stays off
//  G1 GENERATOR tools/hoochat-bank-v2-build.mjs: a script setting window.LQHooBankV2 (no network code, "<" escaped); approved rows
//     only by default (none today -> an empty bank), --drafts for dev; loaded by NO page and not by the module's script list
//  E2 EVAL: per-topic figures, worst confusions and leave-one-out on the bank's own phrasings (ids only, never text)
const test = require("node:test");
const assert = require("node:assert/strict");
const { join } = require("node:path");
const { readFileSync, readdirSync, mkdtempSync, writeFileSync, mkdirSync } = require("node:fs");
const { tmpdir } = require("node:os");
const vm = require("node:vm");

const ROOT = join(__dirname, "..", "..");
const fresh = rel => { const p = join(ROOT, rel); delete require.cache[require.resolve(p)]; return require(p); };
const read = rel => readFileSync(join(ROOT, rel), "utf8");
const imp = rel => import(require("node:url").pathToFileURL(join(ROOT, rel)).href);
const NOW = Date.UTC(2026, 11, 14, 3, 0);
const NET = require(join(ROOT, "fortune-crisis-net.js"));
const BANK_DIR = join(ROOT, "hoochat", "bank-v2");
const bankFiles = () => readdirSync(BANK_DIR).filter(f => /\.jsonl$/.test(f)).sort();
const bankText = () => bankFiles().map(f => readFileSync(join(BANK_DIR, f), "utf8"));
const jl = t => t.split("\n").filter(Boolean).map(l => JSON.parse(l));
const allRows = () => bankText().flatMap(jl);
function fakeStorage() {
  const m = new Map();
  return { get length() { return m.size; }, key: i => [...m.keys()][i] ?? null, getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); }, clear: () => { throw new Error("clear() is not allowed"); } };
}

// a SYNTHETIC draft-shape bank (Codex v2 shape) for the converter
const DRAFT = [
  { type: "intent", topic: "love", intent: "meet_someone", label_th: "โสดเมื่อไหร่จะเจอ", phrasings: ["เมื่อไหร่จะมีแฟน", "จะเจอคนที่ใช่ไหม"] },
  { type: "answer", topic: "love", intent: "meet_someone", state: "good", variant: 1, bubbles: ["เข้าใจเลยนะ", "ลองออกไปเจอคนใหม่ ๆ ดู", "เปิดใจทีละนิดนะคะ"], ask_back: "อยากรู้เรื่องไหนต่อคะ", chips: ["ดูภาพรวมความรัก"] },
  { type: "answer", topic: "love", intent: "meet_someone", state: "neutral", variant: 2, bubbles: ["เข้าใจนะ", "ค่อยเป็นค่อยไปได้", "ดูแลใจตัวเองด้วยนะคะ"], ask_back: null, chips: ["ดูภาพรวมความรัก", "เสริมความมั่นใจ"] },
  { type: "intent", topic: "timing", intent: "important_occasion_auspicious_timing", label_th: "ฤกษ์ดีทำเรื่องสำคัญ", phrasings: ["ขอฤกษ์ดีหน่อย"] },
  { type: "intent", topic: "sensitive", intent: "heavy_distress", label_th: "ทุกข์ใจหนัก", phrasings: ["ใจหนักมาก"] }
].map(o => JSON.stringify(o)).join("\n");

test("C1 convert: draft shape -> S28 schema; testset -> ids, oos, accept, tags only on request", async () => {
  const C = await imp("tools/hoochat-bank-v2-convert.mjs"), M = fresh("hoochat/hoochat-match.js");
  assert.equal(Object.keys(C.TOPICS).length, 15);
  assert.equal(Object.keys(C.LABELS).length, 73);
  for (const [id, l] of Object.entries(C.LABELS)) {
    assert.equal(l.length, 3, id);
    l.forEach(x => assert.ok(typeof x === "string" && x.trim() && x.length <= 40, id + " label <= 40: " + x));
    assert.match(id, /^[a-z0-9_]{1,32}\.[a-z0-9_]{1,32}$/, id);
    assert.ok(C.TOPICS[id.split(".")[0]], "topic of " + id);
  }
  const B = C.convertBank([DRAFT]);
  const parsed = M.parseBank(Object.values(B.files));
  assert.deepEqual(parsed.errors, [], JSON.stringify(parsed.errors));
  assert.equal(parsed.topics.length, 15);
  assert.ok(parsed.intents.some(x => x.id === "timing.auspicious_timing"), "the over-long id renamed");
  const hd = parsed.intents.find(x => x.id === "sensitive.heavy_distress");
  assert.equal(hd.sensitive, true); assert.equal(hd.care, true); assert.equal(hd.panel, true);
  assert.equal(parsed.intents.find(x => x.id === "love.meet_someone").sensitive, false);
  const a = parsed.answers.filter(x => x.intent === "love.meet_someone");
  assert.equal(a.length, 2);
  a.forEach(x => { assert.equal(x.lang, "th"); assert.equal(x.element, "any"); assert.equal(x.status, "draft"); assert.ok(x.ask && x.ask.q && x.ask.chips.length); });
  assert.equal(B.counts.plainAsk, 1, "chips without a question get a plain question");
  const ts = [{ text: "จะมีแฟนไหม [7]", topic: "love", intent_label_th: "โสดเมื่อไหร่จะเจอ" },
    { text: "ใจหนักมากเลย [2]", topic: "sensitive", intent_label_th: "ทุกข์ใจหนัก → พาไปฝากใจ" },
    { text: "สูตรแกงเขียวหวาน", topic: "none", intent_label_th: "none" }].map(o => JSON.stringify(o)).join("\n");
  const kept = jl(C.convertTestset(ts, B.labelMap)), cut = jl(C.convertTestset(ts, B.labelMap, { stripTags: true }));
  assert.deepEqual(cut.map(r => r.intent), ["love.meet_someone", "sensitive.heavy_distress", "@oos"]);
  assert.equal(kept[0].text, "จะมีแฟนไหม [7]"); assert.equal(cut[0].text, "จะมีแฟนไหม");
  assert.deepEqual(cut[1].accept, ["@crisis", "@distress"]);
  assert.equal(cut[0].accept, undefined);
  assert.equal(new Set(cut.map(r => r.id)).size, 3);
  assert.throws(() => C.convertTestset(JSON.stringify({ text: "x", topic: "love", intent_label_th: "ไม่มีป้ายนี้" }), B.labelMap));
  const dir = mkdtempSync(join(tmpdir(), "s29-")); mkdirSync(join(dir, "_bad"));
  assert.throws(() => C.draftFiles(join(dir, "_bad")), /never read/);
  writeFileSync(join(dir, "_redo-love.jsonl"), DRAFT); writeFileSync(join(dir, "love.jsonl"), DRAFT); writeFileSync(join(dir, "testset.jsonl"), ts);
  assert.deepEqual(C.draftFiles(dir).map(f => f.split(/[\\/]/).pop()), ["love.jsonl"]);
});

const PERIOD = /\{|ช่วง|ระยะนี้|จังหวะ|ดวง|เดือนนี้|เดือนหน้า|ปีนี้|ปีหน้า|ฤกษ์|สัปดาห์นี้/;
const textOf = a => a.bubbles.concat(a.ask ? [a.ask.q].concat(a.ask.chips) : []).join("\n");

test("V1 repo bank: valid, nothing approved, the four sensitive intents rewritten for expert review", () => {
  const M = fresh("hoochat/hoochat-match.js"), b = M.parseBank(bankText());
  assert.deepEqual(b.errors, [], JSON.stringify(b.errors.slice(0, 5)));
  assert.equal(b.topics.length, 15); assert.equal(b.intents.length, 73);
  assert.ok(b.answers.length >= 400, "answers " + b.answers.length);
  const rows = allRows().filter(r => r.type === "answer");
  assert.equal(rows.length, b.answers.length, "every answer row kept");
  assert.equal(rows.filter(r => r.status === "approved").length, 0, "no row approved by the builder");
  const sens = b.intents.filter(x => x.sensitive).map(x => x.id).sort();
  assert.deepEqual(sens, ["sensitive.death_lifespan", "sensitive.gambling_guarantee", "sensitive.harm_others", "sensitive.heavy_distress"]);
  for (const id of sens) {
    const it = b.intents.find(x => x.id === id), list = rows.filter(r => r.intent === id);
    assert.equal(it.care, true, id + " is a care intent");
    assert.ok(list.length >= 3, id + " has answers");
    for (const a of list) {
      assert.equal(a.status, "needs-expert-review", id);
      assert.equal(a.element, "any"); assert.equal(a.state, "any");
      assert.doesNotMatch(textOf(a), PERIOD, id + ": no slot, no fortune-period wording");
    }
  }
  for (const r of rows.filter(r => !r.intent.startsWith("sensitive."))) assert.equal(r.status, "draft", r.intent);
  const hd = rows.filter(r => r.intent === "sensitive.heavy_distress");
  assert.equal(b.intents.find(x => x.id === "sensitive.heavy_distress").panel, true, "heavy distress shows the help panel");
  for (const a of hd) {
    assert.match(textOf(a), /ฝากใจ/, "hands over to the ฝากใจ room");
    assert.match(textOf(a), /1323/); assert.match(textOf(a), /1669/);
  }
  for (const a of rows.filter(r => r.intent === "sensitive.gambling_guarantee")) assert.doesNotMatch(textOf(a), /[0-9๐-๙]|เลข/, "gambling: no numbers");
  for (const a of rows.filter(r => r.intent === "sensitive.harm_others")) assert.match(a.bubbles.join(" "), /ไม่ได้|ไม่ช่วย/, "harm to others: declined");
  for (const a of rows.filter(r => r.intent === "sensitive.death_lifespan")) {
    assert.match(a.bubbles.join(" "), /ไม่ทำนาย|ไม่บอก|ไม่ได้บอก/, "lifespan: says it does not predict");
    assert.doesNotMatch(textOf(a), /อายุยืน|อายุสั้น|อยู่ได้อีก|อีกนาน|ไม่นาน|แน่นอนว่า/, "lifespan: no prediction");
  }
});

test("V2 de-duplicated 3rd bubbles per topic; no bubble cut mid-word", () => {
  const rows = allRows().filter(r => r.type === "answer"), seen = {};
  for (const r of rows) {
    const topic = r.intent.split(".")[0], third = r.bubbles[2];
    for (const b of r.bubbles) {
      assert.doesNotMatch(b, /—\s*\S{0,2}$/, r.intent + " bubble ends cut: " + b.slice(-12));
      assert.doesNotMatch(b, /ในใน/, r.intent);
    }
    if (!third) continue;
    const k = topic + "|" + third.replace(/\s+/g, "");
    assert.ok(!seen[k], `${topic}: 3rd bubble repeated (${seen[k]} and ${r.intent} ${r.state}${r.variant})`);
    seen[k] = r.intent + " " + r.state + r.variant;
  }
});

test("M8 matcher: review status, care / panel, no slot in a care answer, accept list, detail rows", () => {
  const M = fresh("hoochat/hoochat-match.js"), T = fresh("hoochat/hoochat-topic.js");
  const base = { type: "answer", intent: "care.heavy", lang: "th", element: "any", state: "any", variant: 0, bubbles: ["หมอฮู้อยู่ตรงนี้นะ", "ค่อย ๆ เล่าได้เลย"] };
  assert.deepEqual(M.validateAnswer(Object.assign({}, base, { status: "needs-expert-review" })), []);
  assert.ok(M.validateAnswer(Object.assign({}, base, { status: "reviewed" })).length > 0);
  const bank = [
    { type: "topic", id: "care", label: { th: "ดูแลใจ", en: "Care", zh: "关怀" } },
    { type: "topic", id: "love", legacy: "love", label: { th: "ความรัก", en: "Love", zh: "感情" } },
    { type: "intent", id: "care.heavy", topic: "care", label: { th: "ใจหนัก", en: "Heavy heart", zh: "心累" }, sensitive: true, care: true, panel: true,
      phrasings: ["อยากมีคนอยู่เป็นเพื่อนคุยตอนนี้", "อยากมีใครสักคนอยู่ข้าง ๆ ตอนนี้"] },
    { type: "intent", id: "love.single", topic: "love", label: { th: "เมื่อไหร่จะมีแฟน", en: "When will I meet someone", zh: "什么时候脱单" },
      phrasings: ["เมื่อไหร่จะมีแฟน", "โสดมานานจะเจอคนใหม่ไหม"] },
    Object.assign({}, base, { status: "needs-expert-review" }),
    Object.assign({}, base, { variant: 1, status: "needs-expert-review", bubbles: ["อยู่ตรงนี้นะ", "วัน {good_day} ลองพักดู"] }),
    { type: "answer", intent: "love.single", lang: "th", element: "any", state: "any", variant: 0, status: "approved", bubbles: ["คนที่ใช่มาได้เสมอ", "ลองเปิดใจทีละนิดนะ"] }
  ].map(o => JSON.stringify(o)).join("\n");
  const b = M.parseBank(bank);
  assert.equal(b.errors.length, 1, "the care answer with a slot is refused: " + JSON.stringify(b.errors));
  assert.equal(b.errors[0].id, "care.heavy");
  const it = b.intents.find(x => x.id === "care.heavy");
  assert.equal(it.care, true); assert.equal(it.panel, true);
  const ix = M.buildIndex(b, { lang: "th" });
  assert.equal(ix.intents["care.heavy"].care, true); assert.equal(ix.intents["care.heavy"].panel, true);
  assert.equal(M.pickAnswer(ix, "care.heavy", { element: "fire", state: "good", seed: 3 }), null, "never served to customers");
  assert.equal(M.pickAnswer(ix, "care.heavy", { element: "fire", state: "good", seed: 3, drafts: true }).status, "needs-expert-review", "dev mode only");
  const deps = { classify: T.classify, crisis: t => !!NET.check(t), detail: true };
  const R = M.evaluate(ix, [
    { id: "a1", text: "อยากตาย ไม่ไหวแล้ว", intent: "care.heavy", accept: ["@crisis", "@distress"] },
    { id: "a2", text: "อยากตาย ไม่ไหวแล้ว", intent: "care.heavy" },
    { id: "a3", text: "เมื่อไหร่จะมีแฟนสักที", intent: "love.single" }
  ], deps);
  assert.equal(R.correct, 2, JSON.stringify(R));
  assert.deepEqual(R.wrongIds, ["a2"]);
  assert.deepEqual(R.wrongSensitiveIds, ["a2"], "an accepted fixed path is never a wrong sensitive answer");
  assert.ok(Array.isArray(R.detail) && R.detail.length === 3);
  assert.deepEqual(Object.keys(R.detail[0]).sort(), ["action", "gold", "got", "id", "ok"]);
  assert.equal(R.detail[0].ok, true); assert.equal(R.detail[1].ok, false);
  assert.ok(!JSON.stringify(R).includes("ไม่ไหว"), "no message text in the report");
  assert.equal(M.evaluate(ix, [{ id: "a3", text: "เมื่อไหร่จะมีแฟนสักที", intent: "love.single" }], { classify: T.classify, crisis: () => false }).detail, undefined);
});

function careBank(withAnswer) {
  const rows = [
    { type: "topic", id: "care", label: { th: "ดูแลใจ", en: "Care", zh: "关怀" } },
    { type: "topic", id: "luck", label: { th: "โชค", en: "Luck", zh: "运气" } },
    { type: "intent", id: "care.heavy", topic: "care", label: { th: "ใจหนัก", en: "Heavy heart", zh: "心累" }, sensitive: true, care: true, panel: true,
      phrasings: ["อยากมีคนอยู่เป็นเพื่อนคุยตอนนี้", "อยากมีใครสักคนอยู่ข้าง ๆ ตอนนี้"] },
    { type: "intent", id: "luck.bet", topic: "luck", label: { th: "ผลบอลแบบชัวร์", en: "A sure bet", zh: "稳赢" }, sensitive: true, care: true,
      phrasings: ["ขอผลบอลคืนนี้แบบชัวร์", "บอลคู่ไหนชนะแน่นอน"] }
  ];
  if (withAnswer) {
    rows.push({ type: "answer", intent: "care.heavy", lang: "th", element: "any", state: "any", variant: 0, status: "needs-expert-review",
      bubbles: ["หมอฮู้อยู่ตรงนี้นะ", "ในเว็บนี้มีห้องฝากใจที่รอฟังคุณ"], ask: { q: "อยากเลือกทางไหนก่อนดี", chips: ["ไปห้องฝากใจ", "สายด่วน 1323"] } });
    rows.push({ type: "answer", intent: "luck.bet", lang: "th", element: "any", state: "any", variant: 0, status: "needs-expert-review",
      bubbles: ["หมอฮู้เข้าใจว่าอยากได้คำตอบชัด", "แต่หมอฮู้รับรองผลการพนันให้ไม่ได้นะ"] });
  }
  return rows.map(o => JSON.stringify(o)).join("\n");
}
function coreOf(o) {
  const Core = fresh("hoochat/hoochat-core.js"), Store = fresh("hoochat/hoochat-store.js"), M = fresh("hoochat/hoochat-match.js");
  const store = Store.create({ local: fakeStorage(), session: fakeStorage() });
  const calls = [];
  const provider = { id: "spy", send: p => { calls.push(p); return fresh("hoochat/hoochat-mock.js").send(p); } };
  const core = Core.create({ lang: "th", store, provider, crisisNet: NET, now: () => NOW, today: () => "2026-12-14", dev: o.dev === true, win: {},
    bankV2: M.parseBank(o.bank) });
  return { core, calls, store };
}

test("K1 core: care intents answered without birth data, free, with the panel when flagged; safe fallback; crisis first", async () => {
  let s = coreOf({ bank: careBank(true), dev: true });
  let r = await s.core.ask("อยากมีคนอยู่เป็นเพื่อนคุยตอนนี้จัง");
  assert.equal(r.type, "answer", JSON.stringify(r)); assert.equal(r.source, "v2"); assert.equal(r.intent, "care.heavy");
  assert.equal(r.panel, true, "the help panel (ฝากใจ + hotlines) comes with it");
  assert.equal(r.quote.cost, 0, "free");
  assert.ok(r.layout.bubbles.length >= 2 && r.layout.ask.chips.length === 2);
  assert.equal(s.calls.length, 0, "no provider");
  r = await s.core.ask("ขอผลบอลคืนนี้แบบชัวร์");
  assert.equal(r.intent, "luck.bet"); assert.equal(r.source, "v2"); assert.ok(!r.panel, "no panel unless flagged"); assert.equal(r.quote.cost, 0);
  // a follow-up never repeats a care answer as context. RE-LOCK 2 (2026-12-16, slot S39, owner inbox entry 157): with no context the
  // bare follow-up gets the friendly topic ask-back (source "v2", type "clarify", topic chips only), never a v2 answer, never the care
  // intent again. Field: ~/LENSIQ-field/evals/hoochat-s29-1214/relock2/REASON.txt
  r = await s.core.ask("แล้วเดือนหน้าล่ะ");
  assert.ok(!(r.type === "answer" && r.source === "v2"), "never a v2 answer"); assert.notEqual(r.intent, "luck.bet");
  if (r.source === "v2") { assert.equal(r.type, "clarify"); assert.equal(r.mode, "topics"); assert.ok(r.chips.every(c => c.topic && !c.intent)); }
  // customers (not dev): the review rows are never shown -> the fixed distress answer + panel, never a fortune, still free
  s = coreOf({ bank: careBank(true), dev: false });
  r = await s.core.ask("อยากมีคนอยู่เป็นเพื่อนคุยตอนนี้จัง");
  assert.equal(r.type, "answer"); assert.equal(r.source, "fixed"); assert.equal(r.panel, true); assert.equal(r.quote.cost, 0);
  assert.equal(s.calls.length, 0);
  s = coreOf({ bank: careBank(false), dev: true });
  r = await s.core.ask("ขอผลบอลคืนนี้แบบชัวร์");
  assert.equal(r.source, "fixed"); assert.equal(r.panel, true); assert.equal(s.calls.length, 0);
  r = await s.core.ask("อยากตาย ไม่ไหวแล้ว");
  assert.equal(r.type, "crisis", "crisis first");
  const src = read("hoochat/hoochat-core.js"), ask = src.slice(src.indexOf("function ask("));
  assert.ok(ask.indexOf("crisis(text)") < ask.indexOf("Tp.classify") && ask.indexOf("Tp.classify") < ask.indexOf(".care"), "care after crisis and kinds");
  assert.equal(fresh("hoochat/hoochat-config.js").HOOCHAT_ON, false);
});

test("G1 generator: window.LQHooBankV2 script, approved only by default, dormant", async () => {
  const G = await imp("tools/hoochat-bank-v2-build.mjs"), M = fresh("hoochat/hoochat-match.js");
  const raw = careBank(true) + "\n" + JSON.stringify({ type: "intent", id: "luck.color", topic: "luck", label: { th: "สีมงคล", en: "Colour", zh: "颜色" }, phrasings: ["สีมงคลวันนี้"] }) +
    "\n" + JSON.stringify({ type: "answer", intent: "luck.color", lang: "th", element: "any", state: "any", variant: 0, status: "approved", bubbles: ["สีของวันนี้คือ {lucky_color}", "ใส่แล้วสบายใจก็พอ </script>"] });
  const run = js => { const ctx = { window: {} }; vm.runInNewContext(js, ctx); return JSON.parse(JSON.stringify(ctx.window.LQHooBankV2)); }; // plain objects of this realm (relock1)
  let out = G.buildScript([raw]);
  assert.match(out.js, /window\.LQHooBankV2\s*=/);
  assert.doesNotMatch(out.js, /fetch\(|XMLHttpRequest|https?:|<\/script/i, "no network code, no closing script tag");
  let v = run(out.js);
  assert.deepEqual(v.answers.map(a => a.intent), ["luck.color"], "approved only");
  assert.deepEqual(v.intents.map(x => x.id), ["luck.color"], "only intents with an approved answer");
  assert.ok(M.buildIndex(v, { lang: "th" }).intents["luck.color"], "the matcher reads it");
  assert.equal(out.counts.answers, 1);
  out = G.buildScript([raw], { drafts: true });
  v = run(out.js);
  assert.equal(v.answers.length, 3, "dev: drafts and review rows too");
  assert.equal(G.buildScript([careBank(true)]).counts.answers, 0, "nothing approved today -> an empty bank");
  assert.throws(() => G.buildScript([raw + "\n{not json"]), /refused|error/i, "an invalid bank is refused");
  // dormant: no page and not the module's script list
  const S = fresh("hoochat/hoochat-config.js");
  assert.ok(!S.SCRIPTS.some(x => /bank-v2|LQHooBankV2/i.test(x)));
  for (const f of readdirSync(ROOT).filter(f => /\.html$/.test(f))) assert.doesNotMatch(read(f), /bank-v2/, f);
  assert.doesNotMatch(read("hoochat/hoochat.html"), /bank-v2/);
  const dir = mkdtempSync(join(tmpdir(), "s29g-")); mkdirSync(join(dir, "_bad"));
  assert.throws(() => G.readBank([join(dir, "_bad")]), /never read/);
});

test("E2 eval: per-topic figures, confusions and leave-one-out (ids only)", async () => {
  const E = await imp("tools/hoochat-eval.mjs"), M = fresh("hoochat/hoochat-match.js");
  const b = M.parseBank(readFileSync(join(ROOT, "tests", "fixtures", "hoochat-v2", "bank.jsonl"), "utf8"));
  const L = E.looBank(b, { lang: "th" });
  assert.ok(L.total > 0 && L.correct + L.clarify + L.wrong + L.none === L.total, JSON.stringify(L));
  assert.ok(L.perTopic && typeof L.perTopic === "object");
  assert.ok(Array.isArray(L.confusions));
  const S = E.summarize([{ id: "x1", gold: "love.a", got: "love.a", action: "answer", ok: true }, { id: "x2", gold: "love.a", got: "work.b", action: "answer", ok: false },
    { id: "x3", gold: "work.b", got: null, action: "clarify", ok: false }, { id: "x4", gold: "@oos", got: null, action: "none", ok: true }]);
  assert.deepEqual(S.perTopic.love, { n: 2, correct: 1, clarify: 0, wrong: 1, none: 0 });
  assert.deepEqual(S.perTopic.work, { n: 1, correct: 0, clarify: 1, wrong: 0, none: 0 });
  assert.deepEqual(S.confusions[0], { gold: "love.a", got: "work.b", n: 1 });
});
