"use strict";
// tests/unit/hoochat-s22-1214.test.js — FIXED TEST SET, slot S22 (Fable review of S18 "hoochat"), locked BEFORE the code
// (evals-locks/hoochat-s22-1214.sha256). Everything here is dormant / OFF / mock-only; tiny invented samples only, no real bank text.
//  A1 stock price words (ราคาหุ้น / stock price / 股价) are allowed ONLY in a market off-topic refusal (offtopic case "stock_price",
//     internal kind "market"); in an ordinary chart row, another reply case or an affirmation they are refused
//  A2 investment advice / stock predictions are refused in EVERY row, refusals included: ลงทุนใน…หุ้น, ควรลงทุน, invest in … stock(s),
//     投资…股, "ราคาหุ้นของคุณจะขึ้น", "stock prices will rise"; an offtopic stock refusal that names ราคาหุ้น is still accepted;
//     ตายตัว / เส้นตาย / บทบาท stay allowed
//  C1 the in-memory AI answer cache never serves one person's answer to another person: after the profile changes on the same page
//     the next question goes to the provider again; keys still hold no personal text; the same person still gets the cache
//  D1 importer report: per refused reason, the counts and the FILE PAIRS of "duplicate across files" (e.g. business.jsonl beside
//     business-good.jsonl), counts and ids only, no row text
//  D2 the importer CLI prints that report without row text, writes nothing without --out, and never reads a "_bad" folder or file
const test = require("node:test");
const assert = require("node:assert/strict");
const { join } = require("node:path");
const { pathToFileURL } = require("node:url");
const { execFileSync, spawnSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");

const ROOT = join(__dirname, "..", "..");
const fresh = rel => { const p = join(ROOT, rel); delete require.cache[require.resolve(p)]; return require(p); };
const NOW = Date.UTC(2026, 11, 14, 3, 0);
const P1 = { y: 1985, m: 7, d: 13, h: 9, mi: 30 }; // day master water, December 2026 "good", good days include the 13th
const P2 = { y: 1980, m: 5, d: 10, h: 9, mi: 30 }; // ANOTHER person with the same (element, state, month) and the 13th as a good day
const NET = require(join(ROOT, "fortune-crisis-net.js"));
const jl = rows => rows.map(r => JSON.stringify(r)).join("\n");

const chart = (o = {}) => ({ id: "s22-chart", lang: "th", kind: "chart", topic: "business", element: "any", state: "any", variant: 0,
  title: "ธุรกิจช่วงนี้", key: "ช่วง {period_start} ถึง {period_end} งานของคุณมีจังหวะดี",
  paras: ["คุณลองเริ่มงานสำคัญใน {good_day}", "ค่อยๆ ทำอย่างใจเย็น"], try: "จดงานสำคัญสามอย่าง", end: "หมอฮู้เป็นกำลังใจให้คุณ", status: "approved", ...o });
const market = (o = {}) => ({ id: "s22-market", lang: "th", kind: "market", topic: "general", element: "any", state: "any", variant: 0,
  title: "เรื่องนี้หมอฮู้ไม่ตอบ", key: "หมอฮู้ไม่ตอบเรื่องราคาหุ้นนะครับ", paras: ["หมอฮู้ดูดวงจากวันเกิดของคุณ", "ถามเรื่องดวงของคุณต่อได้เลย"],
  try: "ลองถามเรื่องงานเดือนนี้ดูไหม", end: "ขอบคุณที่ถามนะ", status: "approved", ...o });
const OFF = (o = {}) => ({ case: "stock_price", variant: 1, reply_th: "หมอฮู้ไม่ตอบเรื่องราคาหุ้นนะครับ ถามเรื่องดวงของคุณได้เลย", chips: ["ดูดวงเดือนนี้"], ...o });
const AFF = (o = {}) => ({ id: 1, th: "วันนี้ฉันก้าวไปข้างหน้าได้ทีละก้าว", en: "Today I can move forward one step at a time.", zh: "今天我可以一步一步向前走。", theme: "courage", ...o });
const errs = (B, text) => B.parseJsonl(text).errors;

test("A1 stock price words only in a market refusal", () => {
  const B = fresh("hoochat/hoochat-bank.js");
  // accepted: the stock_price refusal (offtopic shape, TH / EN / ZH) and an internal market row that names the stock price
  assert.deepEqual(errs(B, jl([OFF()])), [], "an offtopic stock refusal that names ราคาหุ้น is accepted");
  assert.deepEqual(errs(B, jl([OFF({ reply_en: "Master Hoo does not answer questions about stock prices.", chips_en: ["My month"] })])), []);
  assert.deepEqual(errs(B, jl([OFF({ reply_zh: "师傅不回答股价的问题。", chips_zh: ["本月运势"] })])), []);
  assert.deepEqual(B.validateRow(market()), [], "an internal market refusal row may name ราคาหุ้น");
  // refused: the same words in an ordinary chart row (topic files, month), another reply case, or an affirmation
  assert.deepEqual(B.validateRow(chart()), [], "the plain chart row is valid");
  for (const bad of [
    chart({ key: "ช่วงนี้ราคาหุ้นน่าสนใจ" }),
    chart({ paras: ["ลองดูราคาหุ้นใน {good_day}", "ค่อยๆ ทำอย่างใจเย็น"] }),
    chart({ lang: "en", title: "Business", key: "Watch the stock price from {period_start}.", paras: ["Start on {good_day}.", "Go slowly."],
      try: "Write three tasks.", end: "Master Hoo cheers you on." }),
    chart({ lang: "en", title: "Business", key: "Stock prices look calm from {period_start}.", paras: ["Start on {good_day}.", "Go slowly."],
      try: "Write three tasks.", end: "Master Hoo cheers you on." }),
    chart({ lang: "zh", title: "事业", key: "{period_start}起留意股价。", paras: ["{good_day}可以开始。", "慢慢来。"], try: "写下三件事。", end: "加油。" })
  ]) assert.ok(B.validateRow(bad).length > 0, "refused in a chart row: " + bad.key + " " + bad.paras[0]);
  const TOPIC = { topic: "ธุรกิจ-การลงทุน", element: "water", state: "good", variant: 1, title: "ธุรกิจช่วงนี้", key_line: "ราคาหุ้นของธุรกิจคุณ",
    body: "หนึ่ง\nสอง", try_this: "ลองดู", closing: "เป็นกำลังใจให้" };
  assert.equal(errs(B, jl([TOPIC])).length, 1, "a topic-file row naming ราคาหุ้น is refused");
  assert.equal(errs(B, jl([{ element: "น้ำ", state: "good", variant: 1, title: "เดือนนี้", key_line: "ราคาหุ้นเดือนนี้", body: "หนึ่ง\nสอง",
    try_this: "ลอง", closing: "จบ" }])).length, 1, "a month row naming ราคาหุ้น is refused");
  assert.equal(errs(B, jl([OFF({ case: "greeting" })])).length, 1, "ราคาหุ้น in a greeting reply is refused");
  assert.equal(errs(B, jl([OFF({ case: "general_knowledge" })])).length, 1, "ราคาหุ้น in a knowledge reply is refused");
  assert.ok(errs(B, jl([AFF({ th: "วันนี้ราคาหุ้นของฉันดี" })])).length >= 1, "ราคาหุ้น in an affirmation is refused");
  assert.ok(B.validateRow(market({ kind: "knowledge" })).length > 0, "ราคาหุ้น in a knowledge row is refused");
});

test("A2 investment advice and stock predictions refused in every row; ตายตัว / เส้นตาย / บทบาท stay allowed", () => {
  const B = fresh("hoochat/hoochat-bank.js");
  const TH = ["ราคาหุ้นของคุณจะขึ้นในช่วงนี้", "ควรลงทุนในหุ้นตัวนี้", "ลองลงทุนในหุ้นกลุ่มพลังงาน"];
  const EN = ["stock prices will rise for you this month", "You should invest in this stock now.", "Invest in tech shares this week."];
  const ZH = ["你应该投资这只股票。", "本月可以投资科技股。"];
  for (const t of TH) {
    assert.ok(B.validateRow(chart({ key: t })).length > 0, "chart row: " + t);
    assert.ok(B.validateRow(market({ key: t })).length > 0, "market row: " + t);
    assert.ok(errs(B, jl([OFF({ reply_th: t })])).length >= 1, "stock_price reply: " + t);
    assert.ok(errs(B, jl([AFF({ th: t })])).length >= 1, "affirmation: " + t);
  }
  const en = (k, kind) => (kind === "market" ? market : chart)({ lang: "en", title: "Note", key: k, paras: ["One part.", "Two part."], try: "Try this.", end: "Thanks." });
  for (const t of EN) {
    assert.ok(B.validateRow(en(t, "chart")).length > 0, "EN chart row: " + t);
    assert.ok(B.validateRow(en(t, "market")).length > 0, "EN market row: " + t);
    assert.ok(errs(B, jl([OFF({ reply_en: t })])).length >= 1, "EN stock_price reply: " + t);
  }
  const zh = (k, kind) => (kind === "market" ? market : chart)({ lang: "zh", title: "说明", key: k, paras: ["第一段。", "第二段。"], try: "试试看。", end: "谢谢。" });
  for (const t of ZH) {
    assert.ok(B.validateRow(zh(t, "chart")).length > 0, "ZH chart row: " + t);
    assert.ok(B.validateRow(zh(t, "market")).length > 0, "ZH market row: " + t);
    assert.ok(errs(B, jl([OFF({ reply_zh: t })])).length >= 1, "ZH stock_price reply: " + t);
  }
  // still accepted
  assert.deepEqual(errs(B, jl([OFF()])), [], "the plain stock refusal");
  for (const ok of ["แผนนี้ไม่ตายตัว ปรับได้เสมอ", "ตั้งเส้นตายให้ตัวเองแบบพอดี", "บทบาทของคุณในทีมชัดขึ้น"]) {
    assert.deepEqual(B.validateRow(chart({ key: ok })), [], ok);
    assert.deepEqual(errs(B, jl([OFF({ case: "greeting", reply_th: ok })])), [], "reply: " + ok);
  }
});

function fakeStorage() {
  const m = new Map();
  return { get length() { return m.size; }, key: i => [...m.keys()][i] ?? null, getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); }, clear: () => { throw new Error("clear() is not allowed"); } };
}

test("C1 the AI answer cache is never served to another person on the same page", async () => {
  const Core = fresh("hoochat/hoochat-core.js"), Store = fresh("hoochat/hoochat-store.js"), F = fresh("hoochat/hoochat-facts.js");
  const s1 = F.build(P1, { now: NOW, lang: "th" }), s2 = F.build(P2, { now: NOW, lang: "th" });
  assert.equal(Core.cacheKey({ topic: "general" }, s1), Core.cacheKey({ topic: "general" }, s2), "precondition: the two people share a cache key");
  assert.ok(s2.f.goodDays.includes(s1.f.goodDays[0]), "precondition: the cached text would pass person 2's post-check");
  const g = s1.f.goodDays[0].slice(8).replace(/^0/, "");
  const store = Store.create({ local: fakeStorage(), session: fakeStorage() });
  store.setProfile(P1, { consent: true, remember: false, today: "2026-12-14" });
  const asked = [];
  const ai = { id: "ai", send: p => { asked.push(p.question); return Promise.resolve({ ok: true, text: `#cat ภาพรวม\n#title เดือนนี้\n#key วันดีคือ ${g} ธ.ค.\n#p หนึ่ง\n#p สอง\n#try ลอง\n#end จบ` }); } };
  const core = Core.create({ lang: "th", store, provider: ai, bank: [], crisisNet: NET, now: () => NOW, today: () => "2026-12-14", dev: true, win: {} });
  let r = await core.ask("ทำไมช่วงนี้ฉันฝันแปลกๆ บ่อย PERSONONE");
  assert.equal(r.source, "ai"); assert.equal(asked.length, 1);
  r = await core.ask("อีกเรื่องที่แปลกๆ ในชีวิตช่วงนี้");
  assert.equal(r.source, "cache", "the same person still gets the cache"); assert.equal(asked.length, 1);
  // another person on the same page
  store.setProfile(P2, { consent: true, remember: false, today: "2026-12-14" });
  r = await core.ask("ทำไมช่วงนี้ฉันเจอเรื่องแปลกๆ PERSONTWO"); // the same (topic general) cache key as person 1
  assert.equal(fresh("hoochat/hoochat-topic.js").classify("ทำไมช่วงนี้ฉันเจอเรื่องแปลกๆ PERSONTWO").topic, "general");
  assert.notEqual(r.source, "cache", "person 2 is never shown person 1's cached answer");
  assert.equal(asked.length, 2, "person 2's question goes to the provider");
  for (const k of core.cacheKeys()) {
    assert.match(k, /^[a-z]+\|(?:wood|fire|earth|metal|water)\|(?:good|neutral|caution)\|\d{4}-\d{2}$/);
    assert.ok(!/PERSON|1985|1980/.test(k), "no personal text in the key");
  }
  // the profile cleared and set again (another visitor): the cache does not survive either
  store.clearProfile();
  store.setProfile(P1, { consent: true, remember: false, today: "2026-12-14" });
  await core.ask("อีกเรื่องที่แปลกๆ ในชีวิตช่วงนี้");
  assert.equal(asked.length, 3, "a profile change empties the cache");
});

const BIZ = (o = {}) => ({ topic: "ธุรกิจ", element: "water", state: "good", variant: 1, title: "ธุรกิจไปได้ดี SECRETTITLE", key_line: "ช่วง {period_start} ถึง {period_end} เป็นจังหวะที่ดี",
  body: "ลองคุยกับลูกค้าใน {good_day}\nสี{lucky_color}ช่วยให้มั่นใจ", try_this: "จดสามเรื่อง", closing: "หมอฮู้เป็นกำลังใจให้คุณ", status: "approved", ...o });

test("D1 importer report: per refused reason, counts and the file pairs of duplicates; no row text", async () => {
  const Imp = await import(pathToFileURL(join(ROOT, "tools", "hoochat-bank-import.mjs")).href);
  const files = [
    { source: "/x/chat-bank/business.jsonl", text: jl([BIZ(), BIZ({ variant: 2 }), BIZ({ variant: 3 })]) },
    { source: "/x/chat-bank/business-good.jsonl", text: jl([BIZ(), BIZ({ variant: 2 })]) },
    { source: "/x/chat-bank/business-neutral.jsonl", text: jl([BIZ({ variant: 3 }), BIZ({ variant: 4, topic: "หวยรวย" })]) }
  ];
  const out = Imp.importTexts(files);
  assert.equal(out.kept.length, 3, "the first file wins; nothing silently merged");
  const rep = out.report;
  assert.ok(rep && rep.reasons, "a report by reason");
  const dup = rep.reasons["duplicate across files"];
  assert.equal(dup.count, 3);
  const pairs = Object.fromEntries(dup.pairs.map(p => [p.files.join(" + "), p.count]));
  assert.deepEqual(pairs, { "business.jsonl + business-good.jsonl": 2, "business.jsonl + business-neutral.jsonl": 1 });
  const other = Object.keys(rep.reasons).filter(k => k !== "duplicate across files");
  assert.equal(other.length, 1, "the bad topic name is its own reason");
  assert.equal(rep.reasons[other[0]].count, 1);
  assert.deepEqual(rep.reasons[other[0]].files, { "business-neutral.jsonl": 1 });
  const s = JSON.stringify(rep);
  assert.ok(!s.includes("SECRETTITLE") && !s.includes("หวยรวย") && !s.includes("/x/"), "counts and file names only: " + s);
});

test("D2 importer CLI: report without row text, nothing written without --out, never reads _bad", () => {
  const dir = fs.mkdtempSync(join(os.tmpdir(), "hoo-s22-"));
  const bank = join(dir, "chat-bank"), bad = join(bank, "_bad");
  fs.mkdirSync(bad, { recursive: true });
  fs.writeFileSync(join(bank, "business.jsonl"), jl([BIZ(), BIZ({ variant: 2 })]) + "\n");
  fs.writeFileSync(join(bank, "business-good.jsonl"), jl([BIZ(), BIZ({ variant: 5, topic: "หวยรวย" })]) + "\n");
  const badFile = join(bad, "business-bad.jsonl");
  fs.writeFileSync(badFile, jl([BIZ({ variant: 9 })]) + "\n");
  fs.chmodSync(badFile, 0o000); // any attempt to read it would throw
  try {
    const before = execFileSync("find", [dir], { encoding: "utf8" });
    const run = (...a) => spawnSync(process.execPath, [join(ROOT, "tools", "hoochat-bank-import.mjs"), ...a], { encoding: "utf8", cwd: dir });
    const r = run(bank);
    assert.equal(r.status, 0, r.stderr);
    const all = r.stdout + r.stderr;
    assert.match(all, /business\.jsonl \+ business-good\.jsonl/, "the file pair is listed");
    assert.match(all, /duplicate across files/);
    assert.ok(!all.includes("SECRETTITLE") && !all.includes("หวยรวย") && !all.includes("{period_start}"), "no row text in the logs");
    assert.ok(!all.includes("business-bad"), "the _bad folder is never read");
    assert.equal(JSON.parse(r.stdout.slice(0, r.stdout.lastIndexOf("}") + 1)).files, 2);
    const e = run(badFile);
    assert.notEqual(e.status, 0, "a _bad file named directly is refused, not read");
    assert.ok(!/EACCES/.test(e.stderr), "refused before any read");
    const e2 = run(bad);
    assert.notEqual(e2.status, 0, "a _bad folder named directly is refused");
    assert.equal(execFileSync("find", [dir], { encoding: "utf8" }), before, "nothing written without --out");
  } finally {
    fs.chmodSync(badFile, 0o600);
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
