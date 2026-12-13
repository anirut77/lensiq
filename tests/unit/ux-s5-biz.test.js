// tests/unit/ux-s5-biz.test.js — UX round slot S5 (owner entry 113, spec section 5): the business / investment GUIDANCE topic
// (lensiq-ux-biz.js). Written and locked BEFORE the module (~/LENSIQ-field/evals/ux-s5-biz/).
//   B1 the module loads in Node without a window and exposes the API (phaseOf, generate, strings, html, open, DEPS)
//   B2 the phase (prepare / review / act / rest) comes ONLY from the relation zodiac.js already computes between the birth
//      animal and the branch of the Chinese solar month (fortune-period.js solarMonth), grouped as zodiac.js groups its years:
//      harmony / trine = act, neutral = prepare, same / harm / punish / break = review, clash = rest. compute() uses
//      Zodiac.relation and LQPeriod.solarMonth themselves (no astrology of its own)
//   B3 deterministic: same animal + same period = byte-identical output; text only from the fixed pools (strings())
//   B4 forbidden terms: no ticker, coin, gold, price, currency, amount, digit, market direction, buy / sell, prediction or
//      promise word in ANY pool string of any language, in any generated output (12 animals x 8 relations x 3 languages),
//      nor in the rendered markup
//   B5 the fixed line "ไม่ใช่คำแนะนำทางการเงิน การลงทุนมีความเสี่ยง ควรปรึกษาผู้เชี่ยวชาญ" (+EN/ZH) is in every output and every
//      rendering, also when the relation is unknown
//   B6 EN / ZH strings hold no Thai; TH strings are Thai; every string passes the fortune safety lexicon
//   B7 every string key with its TH / EN / ZH text is listed in docs/UX-TEXT-DRAFTS.md, section "S5 business", marked
//      "draft — expert review needed"
//   B8 inert when the UX switch is off: open() adds no DOM and loads nothing unless window.LQUX.on() is true; no page loads
//      the module statically (lazy only); the lazy URLs use the same ?v as the pages that load those scripts
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..", "..");
const SRC = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const THAI = /[฀-๿]/;
const LANGS = ["th", "en", "zh"];
const RELS = ["clash", "same", "harmony", "trine", "harm", "punish", "break", "neutral"];
const FIXED = {
  th: "ไม่ใช่คำแนะนำทางการเงิน การลงทุนมีความเสี่ยง ควรปรึกษาผู้เชี่ยวชาญ",
  en: "Not financial advice. Investing involves risk; please consult a qualified professional.",
  zh: "这不是理财建议。投资有风险，请咨询专业人士。",
};
const load = () => require(path.join(ROOT, "lensiq-ux-biz.js"));

/* forbidden terms (owner hard rule 5 / spec section 5) */
const BAD = {
  any: [/[0-9๐-๙０-９]/, /[$€£¥฿₿%％]/],
  en: [
    /\b(?:stocks?|shares?|equit(?:y|ies)|crypto\w*|bitcoin|btc|eth|coins?|tokens?|gold|silver|oil|forex|fx|etfs?|funds?|bonds?)\b/i,
    /\b(?:options?|futures|tickers?|nasdaq|nyse|dow|index|indices|prices?|priced|pricing|buy\w*|bought|sell\w*|sold|predict\w*)\b/i,
    /\b(?:prediction|forecast\w*|prophec\w*|bull\w*|bear\w*|rally|surge\w*|plunge\w*|crash\w*|soar\w*|guarantee\w*|profit\w*)\b/i,
    /\b(?:returns?|yield\w*|dividend\w*|lucky number\w*|market\w*|baht|dollars?|usd|thb|cny|rmb|yuan|euros?|rich|wealth)\b/i,
    /\b[A-Z]{2,5}\b/],
  th: [/หุ้น|คริปโต|บิตคอยน์|เหรียญ|ทอง|กองทุน|พันธบัตร|ตราสาร|ราคา|ซื้อ|ขาย|ทำนาย|พยากรณ์|ขาขึ้น|ขาลง|ตลาด|กำไร/,
    /ปันผล|เก็งกำไร|รับประกัน|การันตี|รวย|โชคลาภ|เลขเด็ด|บาท|ดอลลาร์|หยวน|ฟอเร็กซ์|น้ำมัน|ดัชนี|ค่าเงิน|อัตราแลกเปลี่ยน|ผลตอบแทน|ควรลงทุน|ลงทุนเลย/],
  zh: [/股|币|黄金|金价|白银|原油|基金|债券|期货|期权|外汇|价|买|卖|预测|预言|预知|涨|跌|牛市|熊市|行情|市场|稳赚|保证|保本|收益|利润|回报|分红|发财|致富|元|美元|人民币|泰铢|指数|应该投资|马上投资/],
};
function badHits(text, lang) {
  const out = [];
  for (const re of BAD.any.concat(BAD[lang] || [])) { const m = String(text).match(re); if (m) out.push(m[0]); }
  return out;
}
/** every text value of a generated result (strings only, nested) */
function texts(x, acc = []) {
  if (typeof x === "string") acc.push(x);
  else if (Array.isArray(x)) x.forEach(v => texts(v, acc));
  else if (x && typeof x === "object") for (const k of Object.keys(x)) if (!["lang", "phase", "id", "periodId", "rel"].includes(k)) texts(x[k], acc);
  return acc;
}
const visible = html => String(html).replace(/<[^>]*>/g, " ").replace(/&[a-z#0-9]+;/gi, " ");

test("B1 lensiq-ux-biz.js loads in Node without a window and exposes the API", () => {
  assert.ok(fs.existsSync(path.join(ROOT, "lensiq-ux-biz.js")), "lensiq-ux-biz.js exists");
  const B = load();
  for (const f of ["phaseOf", "generate", "strings", "html", "open", "compute"]) assert.equal(typeof B[f], "function", f);
  assert.deepEqual(B.PHASES, ["prepare", "review", "act", "rest"]);
  assert.deepEqual(B.FIXED, FIXED, "the fixed line, verbatim in TH / EN / ZH");
  assert.equal(typeof B.DEPS, "object");
});

test("B2 the phase comes from zodiac.js relation of the birth animal to the solar month branch (no astrology of its own)", () => {
  const B = load(), Z = require(path.join(ROOT, "zodiac.js")), P = require(path.join(ROOT, "fortune-period.js"));
  const want = { harmony: "act", trine: "act", neutral: "prepare", same: "review", harm: "review", punish: "review", "break": "review", clash: "rest" };
  for (const r of RELS) assert.equal(B.phaseOf(r), want[r], r);
  assert.equal(B.phaseOf("nonsense"), null);
  assert.deepEqual(RELS.slice().sort(), Z.ORDER.slice().sort(), "zodiac.js still has these eight relations");
  // the same grouping zodiac.js uses for its years: full clash / co-clash / harmony-trine / neutral
  const zsrc = SRC("zodiac.js");
  assert.ok(zsrc.includes('["full", "ชงเต็ม", ["clash"], "care"], ["co", "ชงร่วม", ["same", "harm", "punish", "break"], "care"], ' +
    '["good", "ปีเสริมดวง", ["harmony", "trine"], "good"], ["neutral", "ปีปกติ", ["neutral"], "ok"]'), "zodiac.js year groups unchanged");
  // compute() = Zodiac.relation(animal, LQPeriod.solarMonth(ms).branch), for many instants and every animal
  const t0 = Date.UTC(2026, 0, 1);
  for (let i = 0; i < 26; i++) {
    const ms = t0 + i * 15 * 864e5, p = P.solarMonth(ms);
    for (let a = 0; a < 12; a++) {
      const c = B.compute(a, ms, Z, P), rel = Z.relation(a, p.branch);
      assert.equal(c.rel, rel); assert.equal(c.phase, want[rel]); assert.equal(c.period.id, p.id);
    }
  }
  // the module itself holds no branch / relation table of its own
  const src = SRC("lensiq-ux-biz.js");
  assert.doesNotMatch(src, /HARMONY|TRINES|PUNISH|termMs|sunLon/, "no copy of zodiac.js / fortune-period.js astronomy or relation tables");
});

test("B3 deterministic output from the fixed pools only", () => {
  const B = load(), pool = {};
  for (const L of LANGS) pool[L] = new Set(B.strings().map(s => s[L]));
  for (const L of LANGS) for (let a = 0; a < 12; a++) for (const r of RELS) for (const pid of ["sm-2026-12-07", "sm-2027-01-05"]) {
    const o1 = B.generate({ animal: a, rel: r, periodId: pid, lang: L }), o2 = B.generate({ animal: a, rel: r, periodId: pid, lang: L });
    assert.deepEqual(o1, o2, "same input, same output");
    assert.equal(JSON.stringify(o1), JSON.stringify(o2));
    assert.equal(o1.phase, B.phaseOf(r));
    for (const t of texts(o1)) assert.ok(pool[L].has(t), L + " text not from the fixed pool: " + t);
    assert.equal(o1.checklist.length, 5, "five checklist items");
    assert.deepEqual(o1.checklist.map(c => c.id), ["cash", "contract", "partner", "risk", "timing"]);
    assert.ok(o1.cautions.length >= 3, "cautions listed");
  }
  // the variant pick moves with the period (a new period can read differently), never with the clock
  const ids = new Set();
  for (let m = 0; m < 24; m++) ids.add(JSON.stringify(B.generate({ animal: 3, rel: "neutral", periodId: "sm-x-" + m, lang: "th" })));
  assert.ok(ids.size > 1, "variants differ between periods");
  assert.doesNotMatch(SRC("lensiq-ux-biz.js").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ""), /Math\.random/, "no random");
});

test("B4 no forbidden term in any pool string, generated output or rendering, in all three languages", () => {
  const B = load(), hits = [];
  for (const s of B.strings()) for (const L of LANGS) {
    assert.equal(typeof s[L], "string", s.key + " has " + L); assert.ok(s[L].trim(), s.key + " " + L + " not empty");
    const h = badHits(s[L], L); if (h.length) hits.push(s.key + " [" + L + "] " + h.join(",") + " :: " + s[L]);
  }
  for (const L of LANGS) for (let a = 0; a < 12; a++) for (const r of RELS.concat(["?"])) {
    const o = B.generate({ animal: a, rel: r, periodId: "sm-2026-12-07", lang: L });
    for (const t of texts(o)) { const h = badHits(t, L); if (h.length) hits.push("out " + L + " " + r + " " + h.join(",") + " :: " + t); }
    // the rendering (the period label with its date digits is passed in by the page, so it is left out of this scan)
    const v = visible(B.html(o, { lang: L }));
    const h = badHits(v, L); if (h.length) hits.push("html " + L + " " + r + " " + h.join(","));
  }
  assert.deepEqual(hits, []);
  // the scanner itself catches what it must
  for (const [L, t] of [["en", "Buy gold now"], ["en", "AAPL"], ["en", "costs $5"], ["th", "ซื้อหุ้นตัวนี้"], ["th", "ราคาทองขึ้น"], ["th", "บิตคอยน์"],
    ["zh", "买入股票"], ["zh", "比特币价格上涨"], ["th", "๑๐๐ บาท"], ["en", "the market will rally"], ["en", "we predict"], ["zh", "100元"]]) {
    assert.ok(badHits(t, L).length, "scanner catches: " + t);
  }
});

test("B5 the fixed not-financial-advice line is in every output and every rendering, also with an unknown relation", () => {
  const B = load();
  for (const L of LANGS) for (const r of RELS.concat(["?", undefined])) {
    const o = B.generate({ animal: 0, rel: r, periodId: "p", lang: L });
    assert.equal(o.fixed, FIXED[L], L + " " + r);
    const h = B.html(o, { lang: L });
    assert.ok(visible(h).replace(/\s+/g, " ").includes(FIXED[L]), "rendering holds the fixed line " + L + " " + r);
    assert.match(h, /data-lqux-biz-fixed/, "the fixed line has its own marked element");
  }
  // the fixed line is not hidden behind a fold or a switch
  assert.doesNotMatch(B.html(B.generate({ animal: 0, rel: "clash", periodId: "p", lang: "th" }), { lang: "th" }), /<details[^>]*>[\s\S]*data-lqux-biz-fixed/);
  const keys = B.strings().filter(s => s.th === FIXED.th);
  assert.equal(keys.length, 1, "the fixed line is one pool entry");
  assert.deepEqual({ th: keys[0].th, en: keys[0].en, zh: keys[0].zh }, FIXED);
});

test("B6 EN / ZH hold no Thai, TH is Thai, every string passes the fortune safety lexicon", () => {
  const B = load(), FA = require(path.join(ROOT, "fortune-ai.js"));
  for (const s of B.strings()) {
    assert.doesNotMatch(s.en, THAI, s.key + " en has Thai");
    assert.doesNotMatch(s.zh, THAI, s.key + " zh has Thai");
    assert.match(s.th, THAI, s.key + " th is Thai");
    assert.match(s.zh, /[一-鿿]/, s.key + " zh is Chinese");
    for (const L of LANGS) assert.ok(FA.safety.isSafe(s[L]), s.key + " " + L + " fails the safety lexicon: " + s[L]);
  }
  for (const L of ["en", "zh"]) for (const r of RELS) {
    const o = B.generate({ animal: 5, rel: r, periodId: "p", lang: L });
    assert.doesNotMatch(visible(B.html(o, { lang: L })), THAI, "rendering " + L + " " + r + " has no Thai");
  }
});

test("B7 every string is listed in docs/UX-TEXT-DRAFTS.md section S5 business, marked draft — expert review needed", () => {
  const B = load();
  const doc = SRC("docs/UX-TEXT-DRAFTS.md");
  const m = /^## [^\n]*S5 business[^\n]*\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(doc);
  assert.ok(m, "section 'S5 business' exists");
  const sec = m[0];
  assert.ok(sec.includes("draft — expert review needed"), "section marked draft — expert review needed");
  const all = B.strings();
  assert.ok(all.length >= 40, "pool size " + all.length);
  const keys = new Set();
  for (const s of all) {
    assert.ok(!keys.has(s.key), "unique key " + s.key); keys.add(s.key);
    assert.ok(sec.includes("`" + s.key + "`"), "key listed: " + s.key);
    for (const L of LANGS) assert.ok(sec.includes(s[L]), s.key + " " + L + " text listed in the docs");
  }
});

test("B8 inert when the UX switch is off; lazy only; lazy URLs use the pages' ?v", () => {
  const B = load();
  const mkDoc = () => {
    const log = [];
    const el = () => ({ style: {}, setAttribute() {}, appendChild() {}, addEventListener() {}, querySelector() { return null; }, querySelectorAll() { return []; } });
    return { log, createElement(t) { log.push("create:" + t); return el(); }, getElementById() { return null; }, querySelector() { return null; },
      body: { appendChild(x) { log.push("append"); return x; } }, head: { appendChild(x) { log.push("head"); return x; } } };
  };
  for (const win of [{}, { LQUX: { on: () => false } }, { LQUX: null }]) {
    const doc = mkDoc(); win.document = doc;
    assert.equal(B.open({ win, doc }), null, "open() is a no-op when off");
    assert.deepEqual(doc.log, [], "no DOM touched, no script requested when off");
  }
  // no page loads the module statically (only the hub's lazy loader, when LQUX.on())
  for (const p of fs.readdirSync(ROOT).filter(f => f.endsWith(".html"))) assert.doesNotMatch(SRC(p), /lensiq-ux-biz\.js/, p + " must not load lensiq-ux-biz.js statically");
  // lazy dependencies use the ?v the fortune pages use (one ?v per script)
  const z = SRC("zodiac.html");
  for (const [k, name] of [["zodiac", "zodiac.js"], ["period", "fortune-period.js"]]) {
    const v = new RegExp('src="' + name.replace(".", "\\.") + '\\?v=(\\d+)"').exec(z);
    assert.ok(v, name + " on zodiac.html");
    assert.equal(B.DEPS[k], name + "?v=" + v[1], "lazy " + name + " uses the page ?v");
  }
});
