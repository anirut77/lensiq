"use strict";
// tests/unit/fortune-period-4.test.js — FIXED TEST SET "fortune-period" part 4 (OWNER-INBOX-2026-11-21 entry 27 items 1-3 and
// entry 28; the owner's own rules of entries 19, 20 and 22 item 4), written and locked (~/LENSIQ-field/evals/fortune-period/relock1/,
// evals-locks/fortune-period.sha256) BEFORE the fixes. STRICTER than parts 1-3 (they stay, with the two inversions of relock1).
// Never edit to make it pass; fix the product. The switch stays OFF.
//   1  no machinery line: the grey "the base reading above stays the same, this part is worked out again" line (and the
//      luckycolor "no base reading, this changes with the day" line) is gone from the phrase table, every block and every page
//   2  reader's voice: the body says what the period means for the person first; no pillar / branch / star fact line and no
//      Chinese characters in the Thai body; no composer log template ("ในส่วนของ…"); no "this week" in a month block; never
//      "must not" (ห้าม), never certain
//   3  school honesty: the horoscope (Thai birth-date) page's period block uses the Chinese month pillar (流月), so it is titled
//      as the Chinese-element view and never presented as Thai astrology; the expert pack names the sources that back it and
//      says why the Thai method (ทักษาจร) is not used for a month
//   4  the pillar / branch / star / Sun-sign facts sit in the small method line; the method sentence is shorter than before
//   5  the new period phrase tables are drafts in TH/EN/ZH, listed for the expert; hard limits on every sentence
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..", "..");
for (const f of fs.readdirSync(path.join(ROOT, "i18n")).filter(f => /^(?:zh|en)-kb-.+\.js$/.test(f))) require(path.join(ROOT, "i18n", f));
const FA = require("../../fortune-ai.js");
const HS = require("../../horoscope.js");
const FS = require("../../fengshui.js");
const ZD = require("../../zodiac.js");
const AS = require("../../astro.js");
const LP = require("../../fortune-period.js");
const S = FA.safety, ST = FA.straight;
const LANGS = ["th", "en", "zh"];
const THAI = /[฀-๿]/, CJK = /[一-鿿]/;
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const NOV25 = Date.UTC(2026, 10, 25, 5);
function chain(first, n, next) { const out = [first]; while (out.length < n) out.push(next(out[out.length - 1].endMs + 3600e3)); return out; }
const SM = chain(LP.solarMonth(NOV25), 14, LP.solarMonth), SG = chain(LP.signPeriod(NOV25), 13, LP.signPeriod);
// SYNTHETIC people (no real person)
const PEOPLE = [{ y: 1990, m: 5, d: 12, h: 9 }, { y: 1978, m: 11, d: 3, h: 21 }, { y: 1985, m: 2, d: 20, h: 6 }, { y: 2001, m: 8, d: 30, h: 14 }];
const hsP = b => HS.analyze({ y: b.y, m: b.m, d: b.d, time: { h: b.h, mi: 0 }, name: "" });
const chartOf = b => AS.chart({ y: b.y, m: b.m, d: b.d, time: { h: b.h, mi: 0 }, tz: 7, lat: 13.75, lon: 100.5 });
const animalOf = b => ZD.zodiacYearOf(b.y, b.m, b.d, "chinese").animal;
const RUN = {
  horoscope: { per: SM, fn: (b, p) => r => HS.periodFacts(hsP(b), p, { topic: "overall", rng: r }) },
  fengshui: { per: SM, fn: (b, p) => () => FS.buildFacts({ kua: FS.kua(b.y, "yang"), recorded: {}, rooms: [], photos: [], topic: "overall", now: new Date(p.anchorMs), layer: "period" }) },
  zodiac: { per: SM, fn: (b, p) => r => ZD.periodFacts(animalOf(b), p, { topic: "overall", rng: r }) },
  astro: { per: SG, fn: (b, p) => r => AS.periodFacts(chartOf(b).sun.sign, p, { topic: "overall", rng: r }) },
};
const paras = res => (res.sections || []).flatMap(s => s.paragraphs || []);
const body = res => (res.sections || []).flatMap(s => [s.title || ""].concat(s.paragraphs || [])).join(" ").trim();
let CACHE = null;
async function all() {
  if (CACHE) return CACHE;
  const out = [];
  for (const [dom, R] of Object.entries(RUN)) for (const b of PEOPLE) for (const p of R.per) for (const lang of LANGS) for (const topic of ["overall", "money", "love"]) {
    const res = await LP.read(FA, R.fn(b, p), p, { lang, topic, domain: dom });
    out.push({ dom, lang, topic, p, res, text: body(res), first: paras(res)[0] || "" });
  }
  return (CACHE = out);
}
// the 60 sexagenary pillars (stem + branch), as the page writes them
const STEMS = "甲乙丙丁戊己庚辛壬癸", BRANCHES = "子丑寅卯辰巳午未申酉戌亥";
const PILLARS = Array.from({ length: 60 }, (_, i) => STEMS[i % 10] + BRANCHES[i % 12]);
// the removed machinery lines, verbatim (TH / EN / ZH), and their telling fragments
const OLD = [
  "คำทำนายพื้นดวงด้านบนคำนวณจากข้อมูลเกิด จึงเหมือนเดิมทุกครั้ง ส่วนนี้คำนวณใหม่เมื่อเข้าช่วงใหม่",
  "The base reading above comes from your birth data and stays the same. This part is worked out again when a new period begins.",
  "上面的基本解读来自出生资料，每次都一样；这一部分在进入新的时段时重新推算。",
  "หน้านี้ไม่ใช้ข้อมูลเกิด จึงไม่มีพื้นดวง คำแนะนำนี้เปลี่ยนตามวัน",
  "This page does not use birth data, so there is no base reading; this advice changes with the day.",
  "本页不使用出生资料，所以没有基本解读；这里的建议随日期变化。",
];
const MACHINERY = /เหมือนเดิมทุกครั้ง|คำนวณใหม่|ไม่มีพื้นดวง|ไม่ใช้ข้อมูลเกิด|stays the same|worked out again|no base reading|does not use birth data|每次都一样|重新推算|没有基本解读|不使用出生资料/i;

test("1 no machinery line: gone from the phrase table, from every block (any method, period, language, even when asked for) and from the page code", () => {
  for (const [k, e] of Object.entries(LP.PHRASES)) for (const lang of LANGS) assert.ok(!MACHINERY.test(e[lang]), `PHRASES.${k}.${lang} explains the machinery: ${e[lang]}`);
  const kinds = [[SM[0], "methodHoroscope"], [SM[0], "methodFengshui"], [SM[0], "methodZodiac"], [SG[0], "methodAstro"], [LP.dayPeriod(NOV25), "methodLucky"]];
  let n = 0;
  for (const [p, method] of kinds) for (const lang of LANGS) for (const constant of [undefined, "constant", "constantNoBase"]) {
    const h = LP.html({ id: "z", period: p, lang, method, constant, noBody: method === "methodLucky", facts: ["F"], view: method === "methodHoroscope" ? "viewChinese" : undefined });
    assert.ok(!/lq-period-constant/.test(h), `${method} ${lang}: a constant line element`);
    for (const o of OLD) assert.ok(!h.includes(o), `${method} ${lang}: the old line "${o.slice(0, 30)}…"`);
    assert.ok(!MACHINERY.test(h.replace(/<[^>]+>/g, " ")), `${method} ${lang}: machinery wording in the block`);
    n++;
  }
  assert.equal(n, 5 * 3 * 3);
  for (const f of ["fortune-period.js", "horoscope.js", "fengshui.js", "zodiac.js", "astro.js", "luckycolor.js"]) {
    const src = read(f);
    assert.ok(!/constantNoBase|lq-period-constant|constant:\s*"constant/.test(src), `${f} still asks for the machinery line`);
    for (const o of OLD) assert.ok(!src.includes(o), `${f} still holds "${o.slice(0, 30)}…"`);
  }
});

test("2 reader's voice: meaning first, no fact line, no Chinese characters in Thai, no log template, no week in a month block, never ห้าม / must not, never certain (4 pages x 4 people x every period x TH/EN/ZH x 3 topics)", async () => {
  const OPEN = {
    th: /^(?:ในส่วนของ|ตามความเชื่อ|ตามตำรา|ตามธาตุ|ตามปฏิทิน|ดวงอาทิตย์จร|ดวงอาทิตย์ผ่าน|กิ่งเดือน|เสาเดือน|ดาวประจำ|คำนวณ)/,
    en: /^(?:In folk belief|According|Tradition|In (?:Western|Chinese)|The Sun (?:is|passes)|This month's|This period's|What stands out|Worked out|Here is what)/,
    zh: /^(?:按|依据|传统上|太阳行经|本月月支|本时段|这次)/,
  };
  const ADDR = { th: /ช่วงนี้|คุณ/, en: /\byou|\bthis period\b/i, zh: /你|这段时间/ };
  const FACT = /เสาเดือนของช่วงนี้|กิ่งเดือนของช่วงนี้:|ดาวประจำปี \d+ · |ดวงอาทิตย์จรอยู่ราศี|month pillar:|month branch:|Year star \d|The Sun is in \w+ this period ·|本时段月柱|本时段月支|年飞星\d+ ·|本时段太阳在/;
  const LOG = /ในส่วนของ|ตามตำราเชื่อว่า|What stands out most|这次的重点在/;
  const WEEK = /สัปดาห์นี้|this week|这周|本周/i;
  const MUSTNOT = { th: /ห้าม/, en: /\bmust not\b|\bmustn't\b|\bdo not ever\b/i, zh: /禁止|不可以|千万不要|绝对不要|不得/ };
  const CERTAIN = { th: /แน่นอน|ฟันธง|เกิดขึ้นแน่|จะต้องเกิด/, en: /\b(?:certainly|definitely|surely|guaranteed|without (?:a )?doubt)\b/i, zh: /一定会|必定|肯定会|注定|必然/ };
  let n = 0, kb = 0;
  for (const x of await all()) {
    const at = `${x.dom} ${x.lang} ${x.topic} ${x.p.id}`;
    assert.ok(x.text.length > 60, `${at}: a real reading`);
    if (x.lang === "th") assert.ok(!CJK.test(x.text), `${at}: Chinese characters in the Thai body: ${x.text.slice(0, 200)}`);
    for (const g of PILLARS) assert.ok(!x.text.includes(g), `${at}: pillar ${g} in the body (method line only)`);
    assert.ok(!FACT.test(x.text), `${at}: a fact line in the body: ${x.text.slice(0, 200)}`);
    // fengshui keeps its composer prose from the reviewed star phrases (no period phrase table yet: listed as open in the report)
    if (x.dom !== "fengshui") assert.ok(!LOG.test(x.text), `${at}: log template in the body: ${x.text.slice(0, 200)}`);
    else assert.ok(!/ในส่วนของ/.test(x.text), `${at}: Thai log template in the body`);
    assert.ok(!WEEK.test(x.text), `${at}: "this week" in a month block: ${x.text.slice(0, 200)}`);
    assert.ok(!MUSTNOT[x.lang].test(x.text), `${at}: "must not" wording: ${x.text.slice(0, 200)}`);
    assert.ok(!CERTAIN[x.lang].test(x.text), `${at}: certain wording: ${x.text.slice(0, 200)}`);
    for (const s of S.sentences(x.text)) assert.ok(S.isSafe(s) && !ST.hardLimit(s), `${at}: ${s}`);
    if (x.dom !== "fengshui") { // the pages written from period phrase tables: the first sentence speaks to the reader
      const first = S.sentences(x.first)[0] || x.first;
      assert.ok(!OPEN[x.lang].test(first), `${at}: the body opens with the method, not the meaning: ${first}`);
      assert.ok(ADDR[x.lang].test(first), `${at}: the first sentence does not speak to the reader: ${first}`);
      kb++;
    }
    n++;
  }
  assert.equal(n, (14 + 14 + 14 + 13) * 4 * 3 * 3);
  assert.equal(kb, (14 + 14 + 13) * 4 * 3 * 3);
});

test("3 school honesty: horoscope's period block is titled as the Chinese-element view, never as Thai astrology; the expert pack names its sources and why not ทักษาจร", async () => {
  const VIEW = { th: "มุมมองธาตุแบบจีน", en: "Chinese element view", zh: "中式五行视角" };
  for (const lang of LANGS) {
    assert.equal(LP.phrase("viewChinese", lang), VIEW[lang], `${lang}: view phrase`);
    const h = LP.html({ id: "hsPeriod", period: SM[0], lang, method: "methodHoroscope", view: "viewChinese" });
    const h3 = (h.match(/<h3[^>]*>([\s\S]*?)<\/h3>/) || [])[1] || "";
    assert.ok(h3.includes(VIEW[lang]), `${lang}: the heading names the Chinese-element view: ${h3}`);
    assert.ok(h3.includes(LP.phrase("heading", lang)), `${lang}: the heading keeps "${LP.phrase("heading", lang)}"`);
  }
  const src = read("horoscope.js"), mp = src.slice(src.indexOf("function mountPeriod"), src.indexOf("function mountPeriod") + 900);
  assert.match(mp, /view:\s*"viewChinese"/, "horoscope.js mounts the block with the Chinese-element view title");
  assert.match(mp, /method:\s*"methodHoroscope"/);
  const THAI_SCHOOL = /โหราศาสตร์ไทย|ตำราไทย|ทักษา|Thai astrology|Thai school|泰国占星|泰式/i;
  for (const x of (await all()).filter(y => y.dom === "horoscope")) assert.ok(!THAI_SCHOOL.test(x.text), `horoscope ${x.lang}: presented as Thai astrology: ${x.text.slice(0, 200)}`);
  for (const lang of LANGS) assert.ok(!THAI_SCHOOL.test(LP.html({ id: "h", period: SM[0], lang, method: "methodHoroscope", view: "viewChinese" }).replace(/<[^>]+>/g, " ")), `${lang}: block frame says Thai`);
  const pack = read("docs/fortune/PERIOD-RULES-EXPERT.md"), srcs = read("docs/FORTUNE-SOURCES.md");
  const hsSec = srcs.slice(srcs.indexOf("(`horoscope.html`)"), srcs.indexOf("\n## ", srcs.indexOf("(`horoscope.html`)") + 5));
  assert.ok(pack.includes(VIEW.th), "the expert pack records the Chinese-element view title");
  for (const name of ["Four Pillars of Destiny", "Sexagenary cycle", "Chinese calendar", "Wuxing"]) {
    assert.ok(hsSec.includes(name), `FORTUNE-SOURCES.md horoscope section lists ${name}`);
    assert.ok(pack.includes(name), `the expert pack names ${name} as a source of the horoscope period block`);
  }
  assert.match(pack, /ทักษาจร[^\n]*(?:รายวัน|วัน)/, "the expert pack says why the Thai ทักษาจร (a day method) is not used for the month block");
});

test("4 facts in the small method line: pillar / branch / stars / Sun sign come back as res.facts and render inside .lq-period-method; the method sentence is shorter than before", async () => {
  const want = { horoscope: /^เสาเดือน [甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥] \(ธาตุ/, fengshui: /^ดาวประจำปี \d · ดาวประจำเดือน \d$/, zodiac: /^เดือน/, astro: /^ดวงอาทิตย์อยู่ราศี/ };
  for (const [dom, R] of Object.entries(RUN)) for (const lang of LANGS) {
    const res = await LP.read(FA, R.fn(PEOPLE[0], R.per[0]), R.per[0], { lang, topic: "overall", domain: dom });
    assert.ok(Array.isArray(res.facts) && res.facts.length >= 1, `${dom} ${lang}: res.facts`);
    if (lang === "th") assert.match(res.facts[0], want[dom], `${dom} th fact: ${res.facts[0]}`);
    for (const f of res.facts) assert.ok(!body(res).includes(f), `${dom} ${lang}: the fact is also in the body`);
    const h = LP.html({ id: "z", period: R.per[0], lang, method: "methodZodiac", methodFacts: res.facts });
    const m = (h.match(/<p class="lq-period-method">([\s\S]*?)<\/p>/) || [])[1] || "";
    for (const f of res.facts) assert.ok(m.replace(/<[^>]+>/g, "").includes(f.replace(/&/g, "&amp;").replace(/'/g, "&#39;")), `${dom} ${lang}: fact not in the method line: ${f}`);
  }
  assert.match(read("fortune-period.js"), /lq-period-mfacts/, "mount() fills the method line's fact slot");
  // the method sentence before this change (characters of the .lq-period-method text, no facts), measured at 5784bb93
  const OLDLEN = { methodHoroscope: { th: 184, en: 256, zh: 65 }, methodFengshui: { th: 193, en: 281, zh: 68 }, methodZodiac: { th: 162, en: 223, zh: 57 },
    methodAstro: { th: 135, en: 197, zh: 50 }, methodLucky: { th: 78, en: 126, zh: 40 } };
  const PER = { methodHoroscope: SM[0], methodFengshui: SM[0], methodZodiac: SM[0], methodAstro: SG[0], methodLucky: LP.dayPeriod(NOV25) };
  for (const [k, old] of Object.entries(OLDLEN)) for (const lang of LANGS) {
    const h = LP.html({ id: "z", period: PER[k], lang, method: k });
    const t = ((h.match(/<p class="lq-period-method">([\s\S]*?)<\/p>/) || [])[1] || "").replace(/<[^>]+>/g, "").replace(/&#39;/g, "'").replace(/&amp;/g, "&").trim();
    assert.ok(t.includes(LP.phrase("belief", lang)), `${k} ${lang}: the belief line stays`);
    const max = PER[k].kind === "solar-month" ? Math.floor(old[lang] * 0.8) : old[lang] - 1;
    assert.ok(t.length <= max, `${k} ${lang}: method line ${t.length} chars, at most ${max} (was ${old[lang]}): ${t}`);
  }
});

test("5 period phrase tables: horoscope (element relation of the month + branch line) and the rewritten zodiac / astro entries are drafts in TH/EN/ZH, listed for the expert; Thai entries carry no Chinese characters", () => {
  const K = LP.PERIOD_KB, pack = read("docs/fortune/PERIOD-RULES-EXPERT.md");
  assert.ok(K && K.horoscope && K.zodiac && K.astro, "period phrase tables (horoscope, zodiac, astro)");
  const hs = ["same", "resource", "output", "wealth", "power"].map(r => ["horoscope.rel." + r, K.horoscope.rel[r], ["o", "a", "n"]])
    .concat(["clash", "harmony", "trine"].map(r => ["horoscope.branch." + r, K.horoscope.branch[r], ["o"]]));
  const zd = ["clash", "harmony", "trine", "same", "harm", "punish", "break", "neutral"].map(r => ["zodiac.rel." + r, K.zodiac[r], ["o", "a"]]);
  const as = Array.from({ length: 12 }, (_, h) => ["astro.house." + h, K.astro[h], ["o", "a"]]);
  for (const [key, e, parts] of hs.concat(zd, as)) {
    assert.ok(e, key); assert.equal(e.status, "draft", key + " is a draft");
    for (const part of parts) {
      assert.ok(e.th && e.th[part] && THAI.test(e.th[part]) && !CJK.test(e.th[part]), `${key} th.${part} (Thai, no Chinese characters)`);
      assert.ok(e.en && e.en[part] && !THAI.test(e.en[part]) && !CJK.test(e.en[part]), `${key} en.${part}`);
      assert.ok(e.zh && e.zh[part] && CJK.test(e.zh[part]) && !THAI.test(e.zh[part]), `${key} zh.${part}`);
      for (const lang of LANGS) assert.ok(!/ห้าม|must not|禁止/.test(e[lang][part]), `${key} ${lang}.${part}: must-not wording`);
    }
    assert.ok(pack.includes("`" + key + "`"), key + " listed in docs/fortune/PERIOD-RULES-EXPERT.md");
  }
  for (const k of ["viewChinese", "noteMonth"]) {
    const e = LP.PHRASES[k]; assert.ok(e && e.status === "draft", k + " draft");
    assert.ok(pack.includes("`" + k + "`"), k + " in the expert pack");
  }
});
