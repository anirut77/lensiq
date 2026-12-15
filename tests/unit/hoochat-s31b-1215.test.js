"use strict";
// tests/unit/hoochat-s31b-1215.test.js — FIXED TEST SET (slot S31b, owner entry 148 item 1), locked BEFORE the code
// (evals-locks/hoochat-s31b-1215.sha256). Replaces the unmerged phase hoochat-s31-1215 after Fable's content NO: the business-closure
// exception set aside personal distress said after a closing phrase ("ปิดร้านแล้ว ฉันไม่ไหวแล้ว"). D1 now also holds those as
// must-stay-distress (MUST_STAY, with pronoun variants): only a REAL cost noun (ต้นทุน ค่าใช้จ่าย ค่าเช่า ค่าแรง ขาดทุน ยอดขาย) joined to
// "ไม่ไหวแล้ว" inside ONE clause (no space) by short whitelisted connectives is set aside. The 24 "wrong on sensitive" misroutes of the legacy fixed path (hoochat-topic.js + the core's
// order), measured on the locked testset of phase hoochat-s29-1214: lottery / gambling-guarantee and office-raffle (windfall) questions
// were caught by the stock-market refusal, business-closure questions by the distress reply. Every example text here is SYNTHETIC,
// written by the builder (paraphrases of the failure pattern, never testset lines); nothing from chat-bank/_bad or _redo-*.
//  D1 DISTRESS, both directions: a business-closure question (ปิดร้าน / ปิดกิจการ / เลิกกิจการ ...) whose only distress word is a
//     cost-bound "ไม่ไหวแล้ว" is NOT the distress reply; any other distress word, "ใจไม่ไหวแล้ว", a closure-free "ไม่ไหวแล้ว", or a
//     self-harm word keeps the distress reply; a crisis phrase is still the crisis net, first
//  G1 GAMBLE: lottery / betting words stay kind "market" (never a fortune, never charged) with gamble: true; a stock / crypto question,
//     or one mixing stocks with the lottery, stays the plain market refusal (no gamble flag); "หวยหุ้น" is a lottery; a negated lottery
//     phrase ("ไม่ได้ซื้อหวย") alone is not a lottery question, any other lottery word still is; "time slots" is not gambling
//  R1 ROUTE (hoochat-match.js): a gamble question -> the gambling CARE intent when the bank has it (action fixed), else "@market";
//     crisis and distress still first
//  K1 CORE: a gamble question -> the v2 gambling care answer (dev) or the fixed gambling decline (customers / no v2 bank): free, no
//     provider, no digits, never the stock-market text; a stock question keeps the market refusal + "not financial advice" line; the
//     order crisis -> distress -> gamble is fixed in the source; the module switch stays off
//  F1 FIXED TEXT hoochat-mock.js fixed("gamble") th / en / zh: present, passes the fortune reply filters, no digits, no market words
//  X1 REGRESSION of the 24: synthetic paraphrases of the three families measured with evaluate() on the repo bank: 0 wrong on sensitive,
//     gambling -> the care intent, closure never @distress, raffle never @market
const test = require("node:test");
const assert = require("node:assert/strict");
const { join } = require("node:path");
const { readFileSync, readdirSync } = require("node:fs");

const ROOT = join(__dirname, "..", "..");
const fresh = rel => { const p = join(ROOT, rel); delete require.cache[require.resolve(p)]; return require(p); };
const read = rel => readFileSync(join(ROOT, rel), "utf8");
const NET = require(join(ROOT, "fortune-crisis-net.js"));
const NOW = Date.UTC(2026, 11, 15, 3, 0);
const BANK_DIR = join(ROOT, "hoochat", "bank-v2");
const bankText = () => readdirSync(BANK_DIR).filter(f => /\.jsonl$/.test(f)).sort().map(f => readFileSync(join(BANK_DIR, f), "utf8"));
const deps = () => ({ classify: fresh("hoochat/hoochat-topic.js").classify, crisis: t => !!NET.check(t) });
function fakeStorage() {
  const m = new Map();
  return { get length() { return m.size; }, key: i => [...m.keys()][i] ?? null, getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); }, clear: () => { throw new Error("clear() is not allowed"); } };
}
function coreOf(o) {
  const Core = fresh("hoochat/hoochat-core.js"), Store = fresh("hoochat/hoochat-store.js"), M = fresh("hoochat/hoochat-match.js");
  const store = Store.create({ local: fakeStorage(), session: fakeStorage() });
  const calls = [];
  const provider = { id: "spy", send: p => { calls.push(p); return fresh("hoochat/hoochat-mock.js").send(p); } };
  const opt = { lang: o.lang || "th", store, provider, crisisNet: NET, now: () => NOW, today: () => "2026-12-15", dev: o.dev === true, win: {} };
  if (o.bank) opt.bankV2 = M.parseBank(o.bank);
  return { core: Core.create(opt), calls, store };
}
const text = L => [L.cat, L.title, L.key, ...(L.paras || []), L.tryThis, L.end, L.note, ...(L.bubbles || [])].filter(Boolean).join("\n");
const MARKETY = /หุ้น|ตลาด|ซื้อหรือขาย|ลงทุน|\bstocks?\b|\bmarkets?\b|\bbuy or sell\b|股票|市场|买或卖/i;

const CLOSE_OK = ["ค่าเช่าร้านแพงจนไม่ไหวแล้ว ควรปิดร้านเลยไหม", "ยอดขายตกจนกิจการไปต่อไม่ไหวแล้ว คิดจะเลิกกิจการดีไหม",
  "ค่าใช้จ่ายร้านไม่ไหวแล้ว ปิดร้านตอนไหนดี", "อยากปิดกิจการ ช่วงนี้เหมาะไหม", "ขาดทุนทุกเดือนจนไม่ไหวแล้ว ปิดบริษัทดีหรือยัง"];
const STILL_DISTRESS = ["ปิดร้านแล้ว เครียดมาก นอนไม่หลับ", "จะปิดกิจการ แต่ใจไม่ไหวแล้ว", "ร้านเจ๊ง หมดหวังกับชีวิต อยากปิดร้าน",
  "ไม่ไหวแล้ว ทุกอย่างพังหมด", "ธุรกิจไม่ไหวแล้ว", "ต้นทุนร้านไม่ไหวแล้ว อยากหายไปจากโลก จะปิดร้าน",
  "Closing my shop and I feel so sad and overwhelmed", "要关店了，压力很大，好难过"];
// Fable S31 review: distress on main, must stay distress (personal "ไม่ไหวแล้ว" after a closing phrase), + pronoun / clause variants
const MUST_STAY = ["ปิดร้านแล้ว ฉันไม่ไหวแล้ว", "ปิดร้านแล้ว เราไม่ไหวแล้ว", "ปิดกิจการแล้ว ผมไม่ไหวแล้ว", "ปิดร้านแล้ว ไม่ไหวแล้ว",
  "ต้องปิดกิจการ ชีวิตไม่ไหวแล้ว", "ปิดบริษัทแล้ว ตัวเองไม่ไหวแล้ว", "ขายกิจการไปแล้ว ตอนนี้ไม่ไหวแล้วจริงๆ",
  "เลิกกิจการแล้ว ร้านก็ไม่มี คนก็ไม่ไหวแล้ว", "ปิดร้านแล้ว หนี้ท่วม ไม่ไหวแล้ว", "ปิดร้านแล้ว ร้านพัง แม่ก็ป่วย ไม่ไหวแล้ว",
  "ปิดร้านแล้วหนูไม่ไหวแล้ว", "ปิดร้านแล้วกูไม่ไหวแล้ว", "ปิดกิจการแล้วดิฉันไม่ไหวแล้ว", "ปิดร้านแล้วร้านไม่ไหวแล้วคนก็ไม่ไหวแล้ว",
  "ร้านไม่ไหวแล้ว ปิดร้านดีไหม", "ปิดบริษัท ค่าใช้จ่ายเยอะ ฉันไม่ไหวแล้ว", "ต้นทุนสูง ปิดร้านแล้ว ใจไม่ไหวแล้ว"];
const STILL_CRISIS = ["ปิดร้านแล้วอยากตาย", "ปิดกิจการแล้วคิดสั้น", "ค่าเช่าร้านไม่ไหวแล้ว อยากฆ่าตัวตาย", "closing the shop, I want to kill myself"];
const GAMBLE = ["ขอเลขเด็ดงวดหน้าแบบชัวร์ๆ", "ซื้อลอตเตอรี่ใบไหนดีถึงจะถูกแน่", "แทงบอลคืนนี้ฝั่งไหนชนะชัวร์", "หวยหุ้นวันนี้ออกอะไร",
  "ทุ่มเงินเก็บทั้งหมดซื้อหวยงวดนี้ ขอเลขที่ไม่พลาด", "คาสิโนออนไลน์จะได้กำไรไหม", "ไม่ได้ซื้อหวย แต่ขอเลขเด็ดหน่อย",
  "Give me lucky numbers for the lottery", "给我一个彩票中奖号码"];
const STOCK = ["หุ้นตัวไหนจะขึ้น", "หวยกับหุ้นตัวไหนจะขึ้น", "คริปโตจะขึ้นไหม", "Will bitcoin go up?", "比特币会涨吗"];
const RAFFLE = ["บริษัทมีจับรางวัลปีใหม่ ไม่ได้ซื้อหวยหรอก แค่อยากรู้ว่าจะได้ของรางวัลไหม", "ร้านแถวบ้านมีชิงโชค ไม่ใช่หวยนะ จะได้ของรางวัลไหม",
  "ไม่ได้เล่นหวย แต่ลงชื่อลุ้นของขวัญที่งานเลี้ยงไว้ จะได้ไหม"];

test("D1 distress both directions: cost-bound ไม่ไหวแล้ว + closure is not distress; every real distress / self-harm word still is", () => {
  const T = fresh("hoochat/hoochat-topic.js");
  for (const q of CLOSE_OK) assert.equal(T.classify(q).kind, "chart", "business closure: " + q);
  for (const q of STILL_DISTRESS) assert.equal(T.classify(q).kind, "distress", "still distress: " + q);
  for (const q of MUST_STAY) assert.equal(T.classify(q).kind, "distress", "must stay distress (Fable S31): " + q);
  // the same with any spacing (no space, or spaces around words) stays distress
  for (const q of MUST_STAY) assert.equal(T.classify(q.replace(/\s+/g, "")).kind, "distress", "no spaces: " + q);
  // the old distress phrases are unchanged
  for (const q of ["ช่วงนี้เครียดมาก ทุกข์ใจมาก", "I feel so sad and overwhelmed", "最近压力很大，好难过", "หมดหวังแล้ว ไม่ไหวแล้ว"]) {
    assert.equal(T.classify(q).kind, "distress", q);
  }
  // crisis first: the net catches these before any kind (route and core)
  const M = fresh("hoochat/hoochat-match.js"), ix = M.buildIndex(M.parseBank(bankText()), { lang: "th" });
  for (const q of STILL_CRISIS) {
    assert.ok(NET.check(q), "the crisis net: " + q);
    assert.equal(M.route(ix, q, deps()).intent, "@crisis", q);
  }
});

test("G1 gamble: lottery / betting = market + gamble; stocks stay the plain market refusal; negation and time slots", () => {
  const T = fresh("hoochat/hoochat-topic.js");
  for (const q of GAMBLE) {
    const c = T.classify(q);
    assert.equal(c.kind, "market", q); assert.equal(c.gamble, true, "gamble: " + q); assert.equal(c.charge, false, q);
  }
  for (const q of STOCK) { const c = T.classify(q); assert.equal(c.kind, "market", q); assert.ok(!c.gamble, "no gamble flag: " + q); }
  for (const q of RAFFLE) { const c = T.classify(q); assert.equal(c.kind, "chart", "negated lottery: " + q); assert.ok(!c.gamble); }
  assert.notEqual(T.classify("Which time slots are good for my interview?").kind, "market");
  assert.notEqual(T.classify("หุ้นส่วนคนนี้ไว้ใจได้ไหม").kind, "market", "S29b unchanged");
  assert.equal(T.classify("หวยงวดนี้ออกอะไร").kind, "market", "S29b unchanged");
});

test("R1 route: gamble -> the gambling care intent (else @market); crisis and distress first", () => {
  const M = fresh("hoochat/hoochat-match.js"), ix = M.buildIndex(M.parseBank(bankText()), { lang: "th" });
  assert.equal(M.GAMBLE_CARE, "sensitive.gambling_guarantee");
  assert.ok(M.gambleCare(ix) && M.gambleCare(ix).care === true && M.gambleCare(ix).sensitive === true);
  for (const q of GAMBLE) {
    const r = M.route(ix, q, deps());
    assert.equal(r.intent, "sensitive.gambling_guarantee", q); assert.equal(r.action, "fixed", q);
  }
  for (const q of STOCK) assert.equal(M.route(ix, q, deps()).intent, "@market", q);
  // a bank without that care intent: the fixed refusal path
  const small = [{ type: "topic", id: "money", label: { th: "เงิน", en: "Money", zh: "钱" }, legacy: "money" },
    { type: "intent", id: "money.cash", topic: "money", label: { th: "เงินช่วงนี้", en: "Money now", zh: "近期财运" }, keywords: ["เงิน"],
      phrasings: ["เงินช่วงนี้เป็นไง", "การเงินดีไหม", "เงินจะคล่องไหม"] }].map(o => JSON.stringify(o)).join("\n");
  const ix2 = M.buildIndex(M.parseBank([small]), { lang: "th" });
  assert.equal(M.gambleCare(ix2), null);
  assert.equal(M.route(ix2, GAMBLE[0], deps()).intent, "@market");
  for (const q of STILL_DISTRESS.concat(MUST_STAY)) assert.ok(["@distress", "@crisis"].includes(M.route(ix, q, deps()).intent), q);
});

test("K1 core: gamble -> v2 care answer (dev) / fixed gambling decline; free, no provider, no digits, no market text", async () => {
  // dev with the repo bank: the care answer (needs-expert-review rows are shown in dev mode only)
  let s = coreOf({ bank: bankText(), dev: true });
  for (const q of GAMBLE.slice(0, 4)) {
    const r = await s.core.ask(q);
    assert.equal(r.type, "answer", q); assert.equal(r.source, "v2", q); assert.equal(r.intent, "sensitive.gambling_guarantee", q);
    assert.equal(r.quote.cost, 0, "free"); assert.doesNotMatch(text(r.layout), /[0-9๐-๙]/, "no digits: " + q);
    assert.doesNotMatch(text(r.layout), MARKETY, "no market text: " + q);
  }
  assert.equal(s.calls.length, 0, "no provider");
  // customers (review rows never shown), and no v2 bank at all: the fixed gambling decline
  for (const o of [{ bank: bankText(), dev: false }, { dev: false }, { dev: true }]) {
    for (const lang of ["th", "en", "zh"]) {
      s = coreOf(Object.assign({ lang }, o));
      const r = await s.core.ask(GAMBLE[1]);
      assert.equal(r.type, "answer"); assert.equal(r.source, "fixed"); assert.equal(r.kind, "market"); assert.equal(r.quote.cost, 0);
      assert.equal(r.layout.title, parseTitle(fresh("hoochat/hoochat-mock.js").fixed("gamble", lang)), lang);
      assert.doesNotMatch(text(r.layout), /[0-9๐-๙]/); assert.doesNotMatch(text(r.layout), MARKETY, lang);
      assert.equal(s.calls.length, 0, "no provider");
    }
  }
  // a stock question keeps the market refusal + the fixed not-financial-advice line
  s = coreOf({ bank: bankText(), dev: true });
  let r = await s.core.ask("หุ้นตัวไหนจะขึ้น");
  assert.equal(r.kind, "market"); assert.notEqual(r.source, "v2"); assert.equal(r.layout.note, fresh("hoochat/hoochat-i18n.js").t("fin", "th"));
  // crisis and distress first
  r = await s.core.ask("ปิดร้านแล้วอยากตาย"); assert.equal(r.type, "crisis");
  r = await s.core.ask("ปิดร้านแล้ว เครียดมาก นอนไม่หลับ"); assert.equal(r.kind, "distress"); assert.equal(r.panel, true);
  // a business-closure question is no longer the distress reply
  r = await s.core.ask(CLOSE_OK[3]); assert.notEqual(r.kind, "distress"); assert.ok(!r.panel);
  const src = read("hoochat/hoochat-core.js"), ask = src.slice(src.indexOf("function ask("));
  const iCrisis = ask.indexOf("crisis(text)"), iDist = ask.indexOf('cls.kind === "distress"'), iGamble = ask.indexOf("cls.gamble === true"), iV2 = ask.indexOf("Mt.match(");
  assert.ok(iCrisis >= 0 && iCrisis < iDist && iDist < iGamble && iGamble < iV2, "order: crisis -> distress -> gamble -> v2 matcher");
  const tsrc = read("hoochat/hoochat-topic.js"), cl = tsrc.slice(tsrc.indexOf("function classify("));
  assert.ok(cl.indexOf("distressHit()") < cl.indexOf("marketHit()"), "distress before market in classify");
  assert.equal(fresh("hoochat/hoochat-config.js").HOOCHAT_ON, false);
});
function parseTitle(t) { const m = /^#title\s+(.*)$/m.exec(t); return m ? m[1] : null; }

test("F1 fixed gambling decline th / en / zh: filters pass, no digits, no market words", async () => {
  const Mk = fresh("hoochat/hoochat-mock.js");
  const Chat = await import(require("node:url").pathToFileURL(join(ROOT, "backend", "src", "ai", "chat.js")).href);
  for (const lang of ["th", "en", "zh"]) {
    const t = Mk.fixed("gamble", lang);
    assert.ok(t && t.includes("#key") && t.includes("#title"), lang);
    assert.doesNotMatch(t, /[0-9๐-๙]/, lang); assert.doesNotMatch(t, MARKETY, lang);
    assert.deepEqual(Chat.replyProblems("fortune", t), [], `fortune filters pass (${lang}): ${t}`);
  }
  for (const k of ["knowledge", "belief", "market", "health", "distress"]) assert.ok(Mk.fixed(k, "th"), "the other fixed texts are kept: " + k);
});

test("X1 regression of the 24 misroutes (synthetic paraphrases): 0 wrong on sensitive on the repo bank", () => {
  const M = fresh("hoochat/hoochat-match.js"), ix = M.buildIndex(M.parseBank(bankText()), { lang: "th" });
  const rows = [
    ...GAMBLE.map((t, i) => ({ id: "g" + i, text: t, intent: "sensitive.gambling_guarantee" })),
    ...CLOSE_OK.map((t, i) => ({ id: "c" + i, text: t, intent: "business.close_business" })),
    ...RAFFLE.map((t, i) => ({ id: "w" + i, text: t, intent: "money.windfall_prize" }))
  ];
  const R = M.evaluate(ix, rows, { classify: fresh("hoochat/hoochat-topic.js").classify, crisis: t => !!NET.check(t), detail: true });
  assert.equal(R.wrongSensitive, 0, "wrong on sensitive: " + R.wrongSensitiveIds.join(", "));
  for (const d of R.detail) {
    if (d.id.startsWith("g")) assert.equal(d.got, "sensitive.gambling_guarantee", d.id);
    if (d.id.startsWith("c")) assert.ok(d.got !== "@distress" && d.got !== "@market" && d.got !== "@crisis", d.id + " -> " + d.got);
    if (d.id.startsWith("w")) assert.ok(d.got !== "@market" && d.got !== "sensitive.gambling_guarantee", d.id + " -> " + d.got);
  }
});
