"use strict";
// tests/unit/fortune-period-5.test.js — FIXED TEST SET "fortune-period" part 5 (OWNER-INBOX-2026-11-21 entry 86 item 6 and entry 78
// d: "report and BaZi 流年/流月 behind the switch"), written and locked (~/LENSIQ-field/evals/fortune-period/p5/,
// evals-locks/fortune-period.sha256) BEFORE the product code. Never edit to make it pass; fix the product. The switch stays OFF.
// Parts 1-4 stay as they are; this part adds the two pages the period audit (fortune/PERIOD-LAYER-AUDIT-TH.md) left open:
//   1  switch: bazi.html and report.html do not load the period files up front (S1 page weight unchanged with the switch off);
//      lifecal-ui.js and report.js fetch fortune-period.js + fortune-period-bazi.js only when window.LENSIQ_FORTUNE_PERIOD === true;
//      the bazi block mounts only behind LQPeriod.enabled(); the bazi base reading binds with the clock-free "base" seed
//   2  the Chinese solar year (流年) starts at 立春 (Sun at 315 degrees), holds exactly 12 solar months, and agrees with
//      lifecal.js (the BaZi engine) to the minute; every month of the year lies inside it
//   3  facts: the year and month pillars of the period are the ones lifecal.js gives for the period's middle (24 months x 4
//      SYNTHETIC people), the ten-god relation is lifecal.js tenGod against the Day Master, the branch relation is
//      lifecal.js yearRelation against the birth-year branch
//   4  reading: deterministic (same person + same month = same text; a new month = new text); a year section and a month
//      section, each stating its own dated range; the reader's voice (meaning first, speaks to "you"); no pillar or Chinese
//      characters in the Thai body; no day / week / quarter wording; never "must not", never certain; every sentence passes the
//      hard limits and the safety lexicon; no price, plan or link; the pillars go to the small method line (res.facts)
//   5  phrase tables: drafts in TH/EN/ZH, listed for the expert in docs/fortune/PERIOD-RULES-EXPERT.md; Thai has no Chinese
//      characters; new frame phrases have a status and are listed too
//   6  report: buildBasic() without the period option is unchanged (no period part); with it, one "period" part after the
//      base parts holds the year and month sections; the base parts are identical on two dates of one solar year and age,
//      the period part is not; report.js renders the part with data-lq-period and its method line
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..", "..");
for (const f of fs.readdirSync(path.join(ROOT, "i18n")).filter(f => /^(?:zh|en)-kb-.+\.js$/.test(f))) require(path.join(ROOT, "i18n", f));
const FA = require("../../fortune-ai.js");
require("../../horoscope.js");
const LC = require("../../lifecal.js");
const LP = require("../../fortune-period.js");
const BP = require("../../fortune-period-bazi.js");
const RP = require("../../report.js");
const S = FA.safety, ST = FA.straight;
const LANGS = ["th", "en", "zh"];
const THAI = /[฀-๿]/, CJK = /[一-鿿]/;
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const NOV25 = Date.UTC(2026, 10, 25, 5);
function chain(first, n, next) { const out = [first]; while (out.length < n) out.push(next(out[out.length - 1].endMs + 3600e3)); return out; }
const SM = chain(LP.solarMonth(NOV25), 24, LP.solarMonth);
// SYNTHETIC people (no real person)
const PEOPLE = [{ y: 1990, m: 5, d: 12, h: 9 }, { y: 1978, m: 11, d: 3, h: 21 }, { y: 1985, m: 2, d: 20, h: 6 }, { y: 2001, m: 8, d: 30, h: 14 }]
  .map(b => Object.assign({ mi: 0, tz: 7, gender: "female", noTime: false }, b));
const chart = b => LC.bazi(b);
const STEMS = "甲乙丙丁戊己庚辛壬癸", BRANCHES = "子丑寅卯辰巳午未申酉戌亥";
const PILLARS = Array.from({ length: 60 }, (_, i) => STEMS[i % 10] + BRANCHES[i % 12]);
const body = res => (res.sections || []).flatMap(s => s.paragraphs || []).join(" ").trim();
const ict = ms => LP.ictDate(ms);
const at = ms => { const d = ict(ms), h = new Date(ms + 7 * 3600e3); return { y: d.y, m: d.m, d: d.d, h: h.getUTCHours(), mi: h.getUTCMinutes(), tz: 7, noTime: false }; };

test("1 switch: no period file up front on bazi.html / report.html; fetched only behind LENSIQ_FORTUNE_PERIOD === true; mount behind LQPeriod.enabled(); bazi base seed is clock-free", () => {
  for (const page of ["bazi.html", "report.html"]) {
    const html = read(page);
    assert.ok(!/fortune-period(?:-bazi)?\.js/.test(html), `${page} loads a period file up front (S1 weight with the switch off)`);
  }
  const ui = read("lifecal-ui.js"), rp = read("report.js");
  for (const [f, src] of [["lifecal-ui.js", ui], ["report.js", rp]]) {
    assert.match(src, /LENSIQ_FORTUNE_PERIOD\s*!==\s*true|LENSIQ_FORTUNE_PERIOD\s*===\s*true/, `${f}: the fetch is behind the switch`);
    assert.match(src, /fortune-period\.js\?v=\d+/, `${f}: fetches fortune-period.js with a version`);
    assert.match(src, /fortune-period-bazi\.js\?v=\d+/, `${f}: fetches fortune-period-bazi.js with a version`);
  }
  assert.match(ui, /LQPeriod\.enabled\(\)/, "lifecal-ui.js mounts only behind LQPeriod.enabled()");
  assert.match(ui, /bindReading\("lcRd"[^\n]*period:\s*page === "bazi" \? "base"/, "the bazi base reading binds with the clock-free base seed");
  // the frame and the BaZi period module stay inert with the switch off
  assert.equal(LP.enabled({}), false);
  assert.equal(typeof BP.mount, "function");
  assert.equal(BP.mount(null, {}), null, "no host: nothing");
  const cfg = read("lensiq-config.js");
  assert.match(cfg, /window\.LENSIQ_FORTUNE_PERIOD\s*=\s*window\.LENSIQ_FORTUNE_PERIOD\s*===\s*true\s*;/, "the switch stays default OFF");
});

test("2 the Chinese solar year (流年) starts at 立春 (315 degrees), holds 12 solar months and agrees with lifecal.js to the minute", () => {
  assert.equal(typeof LP.solarYear, "function", "LQPeriod.solarYear");
  const seen = new Set();
  for (const m of SM) {
    const y = LP.solarYear(m.anchorMs);
    assert.equal(y.kind, "solar-year");
    assert.ok(y.startMs <= m.startMs && m.endMs <= y.endMs, `${m.id} inside ${y.id}`);
    assert.ok(Math.abs(LP.sunLon(y.startMs) - 315) < 0.02, `${y.id}: starts at 315 degrees (${LP.sunLon(y.startMs)})`);
    const gy = ict(y.startMs).y, lich = LC.solarTermJD(gy, 315), lichMs = (lich - 2440587.5) * 864e5;
    assert.ok(Math.abs(lichMs - y.startMs) <= 3 * 60e3, `${y.id}: 立春 differs from lifecal.js by ${Math.round(Math.abs(lichMs - y.startMs) / 6e4)} min`);
    assert.ok(LP.solarYear(y.startMs + 60e3).id === y.id && LP.solarYear(y.endMs - 60e3).id === y.id && LP.solarYear(y.endMs + 60e3).id !== y.id, `${y.id}: edges`);
    assert.equal(LP.solarYear(y.anchorMs).id, y.id);
    let n = 0; for (let p = LP.solarMonth(y.startMs + 60e3); p.startMs < y.endMs; p = LP.solarMonth(p.endMs + 60e3)) n++;
    assert.equal(n, 12, `${y.id}: 12 solar months`);
    seen.add(y.id);
  }
  assert.ok(seen.size >= 2, "24 months span at least two solar years");
  // the stated range: "4 ก.พ. 2569 – 4 ก.พ. 2570"
  const y26 = LP.solarYear(NOV25);
  assert.match(LP.range(y26, "th"), /^4 ก\.พ\. 2569 – 4 ก\.พ\. 2570$/, LP.range(y26, "th"));
  assert.match(LP.range(y26, "en"), /^4 Feb 2026 – 4 Feb 2027$/);
  assert.match(LP.range(y26, "zh"), /^2026年2月4日 – 2027年2月4日$/);
});

test("3 facts: year / month pillars = lifecal.js at the period's middle; ten god = lifecal.js tenGod; branch relation = lifecal.js yearRelation (24 months x 4 people)", () => {
  let n = 0;
  for (const b of PEOPLE) {
    const B = chart(b);
    for (const m of SM) {
      const F = BP.facts(B, m.anchorMs);
      const ref = LC.bazi(at(m.anchorMs)).pillars;
      assert.equal(F.month.pillar.zh, ref.month.zh, `${b.y} ${m.id}: month pillar`);
      assert.equal(F.year.pillar.zh, ref.year.zh, `${b.y} ${m.id}: year pillar`);
      assert.equal(F.month.period.id, m.id, "month period");
      assert.equal(F.year.period.id, LP.solarYear(m.anchorMs).id, "year period");
      for (const k of ["year", "month"]) {
        assert.equal(F[k].god, LC.tenGod(B.dayMaster.el, LC.STEM_EL[F[k].pillar.stem]), `${k} ten god`);
        assert.equal(F[k].rel, LC.yearRelation(B.pillars.year.branch, F[k].pillar.branch), `${k} branch relation`);
      }
      // every instant of the month gives the same facts
      assert.deepEqual(BP.facts(B, m.startMs + 3600e3), F, `${m.id}: facts change inside the month`);
      n++;
    }
  }
  assert.equal(n, 4 * 24);
});

let CACHE = null;
function all() {
  if (CACHE) return CACHE;
  const out = [];
  for (const b of PEOPLE) { const B = chart(b); for (const m of SM) for (const lang of LANGS) out.push({ b, m, lang, res: BP.read(FA, B, m.anchorMs, lang) }); }
  return (CACHE = out);
}

test("4 reading: deterministic; a year and a month section with their dated ranges; reader's voice; no pillar / CJK in Thai; no day, week or quarter; never must-not or certain; hard limits; no price, plan or link; facts in the method line", () => {
  const DAYW = /วันนี้|พรุ่งนี้|เมื่อวาน|วันที่\s*\d|วันดี|\btoday\b|\btomorrow\b|\btonight\b|今天|今日|明天|明日|当天/i;
  const WEEK = /สัปดาห์|\bweek\b|这周|本周/i, QUARTER = /ไตรมาส|\bquarter/i;
  const MUSTNOT = { th: /ห้าม/, en: /\bmust not\b|\bmustn't\b/i, zh: /禁止|不可以|千万不要|绝对不要|不得/ };
  const CERTAIN = { th: /แน่นอน|ฟันธง|เกิดขึ้นแน่|จะต้องเกิด/, en: /\b(?:certainly|definitely|surely|guaranteed|without (?:a )?doubt)\b/i, zh: /一定会|必定|肯定会|注定|必然/ };
  const ADDR = { th: /คุณ/, en: /\byou/i, zh: /你/ };
  const OPEN = { th: /^(?:ตามความเชื่อ|ตามตำรา|ตามแปดอักษร|ตามธาตุ|เสา)/, en: /^(?:In folk belief|In BaZi|According|The (?:year|month) pillar)/, zh: /^(?:按|依据|流年|流月)/ };
  const MONEY = /บาท|ราคา|ซื้อ|โปรโมชัน|\bprice\b|\bbuy\b|\bTHB\b|价格|购买|https?:|\.html/i;
  const byKey = new Map();
  for (const x of all()) {
    const tag = `${x.b.y} ${x.m.id} ${x.lang}`, res = x.res, t = body(res);
    assert.ok(t.length > 120, `${tag}: a real reading`);
    const ids = (res.sections || []).map(s => s.id);
    assert.deepEqual(ids.slice(0, 2), ["year", "month"], `${tag}: year then month section (${ids})`);
    const yT = res.sections[0].title, mT = res.sections[1].title;
    assert.ok(yT.includes(LP.range(LP.solarYear(x.m.anchorMs), x.lang)), `${tag}: the year section states its range: ${yT}`);
    assert.ok(mT.includes(LP.range(x.m, x.lang)), `${tag}: the month section states its range: ${mT}`);
    assert.equal(res.plan, null, `${tag}: no plan`);
    if (x.lang === "th") assert.ok(!CJK.test(t), `${tag}: Chinese characters in the Thai body: ${t.slice(0, 160)}`);
    else assert.ok(!THAI.test(t), `${tag}: Thai in the ${x.lang} body`);
    if (x.lang === "zh") assert.ok(CJK.test(t));
    for (const g of PILLARS) assert.ok(!t.includes(g), `${tag}: pillar ${g} in the body (method line only)`);
    for (const re of [DAYW, WEEK, QUARTER, MUSTNOT[x.lang], CERTAIN[x.lang], MONEY]) assert.ok(!re.test(t), `${tag}: ${re} in the body: ${t.slice(0, 200)}`);
    for (const s of S.sentences(t)) assert.ok(S.isSafe(s) && !ST.hardLimit(s), `${tag}: ${s}`);
    const first = S.sentences(res.sections[0].paragraphs[0])[0];
    assert.ok(ADDR[x.lang].test(first) && !OPEN[x.lang].test(first), `${tag}: the first sentence speaks to the reader, meaning first: ${first}`);
    // facts: year and month pillar, for the method line, never in the body
    assert.ok(Array.isArray(res.facts) && res.facts.length === 2, `${tag}: two facts`);
    assert.ok(res.facts.some(f => f.includes(BP.facts(chart(x.b), x.m.anchorMs).year.pillar.zh)) && res.facts.some(f => f.includes(BP.facts(chart(x.b), x.m.anchorMs).month.pillar.zh)), `${tag}: facts name both pillars`);
    // deterministic
    assert.deepEqual(BP.read(FA, chart(x.b), x.m.startMs + 7200e3, x.lang), res, `${tag}: not the same text inside one month`);
    byKey.set(tag, t);
  }
  for (const b of PEOPLE) for (const lang of LANGS) for (let i = 1; i < SM.length; i++)
    assert.notEqual(byKey.get(`${b.y} ${SM[i].id} ${lang}`), byKey.get(`${b.y} ${SM[i - 1].id} ${lang}`), `${b.y} ${SM[i].id} ${lang}: the new month reads the same`);
  // the block: one [data-lq-period], heading + BaZi view, the month range, the method line with both pillars, no link
  const B = chart(PEOPLE[0]), res = BP.read(FA, B, SM[0].anchorMs, "th");
  const h = LP.html({ id: "lcPeriod", period: SM[0], lang: "th", method: "methodBazi", view: "viewBazi", methodFacts: res.facts });
  assert.equal((h.match(/data-lq-period/g) || []).length, 1);
  assert.ok(h.includes(LP.label(SM[0], "th")) && h.includes(LP.phrase("viewBazi", "th")) && !/href=/.test(h));
  const ml = (h.match(/<p class="lq-period-method">([\s\S]*?)<\/p>/) || [])[1] || "";
  for (const f of res.facts) assert.ok(ml.includes(f), "fact in the method line: " + f);
});

test("5 phrase tables: BaZi year / month entries and the new frame phrases are drafts in TH/EN/ZH, listed in the expert pack; Thai has no Chinese characters", () => {
  const K = BP.PERIOD_KB, pack = read("docs/fortune/PERIOD-RULES-EXPERT.md");
  const rows = ["peer", "output", "wealth", "officer", "resource"].map(r => ["bazi.year." + r, K.year[r], ["o", "a", "n"]])
    .concat(["peer", "output", "wealth", "officer", "resource"].map(r => ["bazi.month." + r, K.month[r], ["n"]]))
    .concat(["clash", "same", "harmony", "trine", "harm", "punish", "break"].map(r => ["bazi.yearBranch." + r, K.yearBranch[r], ["o"]]));
  for (const [key, e, parts] of rows) {
    assert.ok(e, key); assert.equal(e.status, "draft", key + " is a draft");
    for (const part of parts) {
      assert.ok(e.th && e.th[part] && THAI.test(e.th[part]) && !CJK.test(e.th[part]), `${key} th.${part}`);
      assert.ok(e.en && e.en[part] && !THAI.test(e.en[part]) && !CJK.test(e.en[part]), `${key} en.${part}`);
      assert.ok(e.zh && e.zh[part] && CJK.test(e.zh[part]) && !THAI.test(e.zh[part]), `${key} zh.${part}`);
      for (const lang of LANGS) assert.ok(!/ห้าม|must not|禁止|บทบาท/.test(e[lang][part]), `${key} ${lang}.${part}: must-not / price-like wording`);
    }
    assert.ok(pack.includes("`" + key + "`"), key + " listed in docs/fortune/PERIOD-RULES-EXPERT.md");
  }
  for (const k of ["methodBazi", "viewBazi", "factYearPillar", "secYear", "secMonth"]) {
    const e = LP.PHRASES[k]; assert.ok(e && e.status === "draft", k + " draft");
    assert.ok(THAI.test(e.th) && !THAI.test(e.en) && !CJK.test(e.en) && CJK.test(e.zh) && !THAI.test(e.zh), k + " TH/EN/ZH");
    assert.ok(pack.includes("`" + k + "`"), k + " in the expert pack");
  }
  assert.match(pack, /\| bazi \|[^\n]*流年[^\n]*流月/, "the expert pack's table has the bazi row with 流年 and 流月");
  assert.match(pack, /\| report \|[^\n]*流年[^\n]*流月/, "the expert pack's table has the report row");
});

test("6 report: off = unchanged (no period part); on = one period part with the year and month sections; base parts constant across two dates, the period part not; rendered with data-lq-period and its method line", () => {
  const b = { y: 1990, m: 5, d: 12, h: 9, mi: 0, noTime: false, gender: "female" };
  const d1 = new Date(Date.UTC(2026, 10, 25, 5)), d2 = new Date(Date.UTC(2026, 11, 20, 5)); // two solar months, one solar year, age 36 on both
  for (const lang of LANGS) {
    const off = RP.buildBasic(b, { lang, now: d1 }), on1 = RP.buildBasic(b, { lang, now: d1, period: true }), on2 = RP.buildBasic(b, { lang, now: d2, period: true });
    assert.ok(!off.parts.some(p => p.id === "period"), `${lang}: switch off adds a period part`);
    assert.deepEqual(on1.parts.filter(p => p.id !== "period"), off.parts, `${lang}: the period option changed the other parts`);
    const P1 = on1.parts.find(p => p.id === "period"), P2 = on2.parts.find(p => p.id === "period");
    assert.ok(P1 && P2, `${lang}: a period part`);
    assert.equal(on1.parts.filter(p => p.id === "period").length, 1);
    const ids = on1.parts.map(p => p.id);
    assert.ok(ids.indexOf("period") > ids.indexOf("lek7"), `${lang}: the period part comes after the base parts (${ids})`);
    assert.deepEqual(P1.sections.map(s => s.id).slice(0, 2), ["year", "month"]);
    const sm = LP.solarMonth(d1.getTime());
    assert.ok(P1.sections[1].title.includes(LP.range(sm, lang)), `${lang}: month range stated`);
    assert.deepEqual(P1.sections.map(s => s.paragraphs), BP.read(FA, LC.bazi(Object.assign({ tz: 7 }, b)), d1.getTime(), lang).sections.map(s => s.paragraphs), `${lang}: the report's period part is the BaZi period reading`);
    assert.ok(typeof P1.note === "string" && P1.note.includes(LP.phrase("belief", lang)), `${lang}: the period part carries its method line`);
    assert.deepEqual(on1.parts.filter(p => p.id !== "period" && p.id !== "ahead"), on2.parts.filter(p => p.id !== "period" && p.id !== "ahead"), `${lang}: base parts changed between two dates`);
    assert.notDeepEqual(P1.sections, P2.sections, `${lang}: the period part is the same in a new month`);
  }
  const src = read("report.js");
  assert.match(src, /"data-lq-period"/, "report.js marks the period part with data-lq-period");
  assert.match(src, /lq-period-method/, "report.js renders the period part's method line");
});
