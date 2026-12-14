"use strict";
// tests/unit/hoochat-facts.test.js — FIXED TEST SET, "คุยกับหมอฮู้" (owner entry 135, ux/CHAT-SPEC-TH.md section 1, slot S18), locked
// BEFORE the code (evals-locks/hoochat-1214.sha256; on origin/main every case fails: hoochat/ does not exist).
//  F1 the chart facts sheet is DETERMINISTIC: same profile + same `now` = the same sheet and text, whatever Math.random / Date.now
//     say; the module reads no clock and no random number itself; `now` is required
//  F2 ENGINE-SOURCED: every fact equals what the site's own engines give for the same birth data (lifecal.js taksa / bazi / lek7 /
//     mahaAt, horoscope.js sunRasi / lifePath / birthdayNumber, astro.js chart, zodiac.js zodiacYearOf / relation,
//     fortune-period.js solarYear / solarMonth, lensiq-planner.js plan; days to take care = the planner's own skip rules)
//  F3 only what is needed: no name (even when the profile carries one), no place; text within the fortune room's reading limit
//     (2000) in TH / EN / ZH; EN / ZH carry no Thai; the text starts with "FACTS v1" and ends with the ALLOW line
//  F4 the allowed sets hold every date / planet / term the sheet states (birth date, today, period ranges, good days, days to
//     take care; Sun, the birth-day planet, the life-graph planet; signs, animals, pillars)
//  F5 birth time unknown: no Moon sign, no hour pillar, the noon / no-time rules of the engines; invalid dates give null
//  F6 a "next month" sheet covers next month (good days / days to take care inside it)
const test = require("node:test");
const assert = require("node:assert/strict");
const { join } = require("node:path");
const { readFileSync, existsSync } = require("node:fs");

const ROOT = join(__dirname, "..", "..");
const fresh = rel => { const p = join(ROOT, rel); delete require.cache[require.resolve(p)]; return require(p); };
const THAI = /[฀-๿]/;
const NOW = Date.UTC(2026, 11, 14, 3, 0); // 14 Dec 2026, 10:00 Thai time
const P1 = { y: 1985, m: 7, d: 13, h: 9, mi: 30 };
const P2 = { y: 1992, m: 2, d: 29 }; // leap day, no time
const pad = n => String(n).padStart(2, "0");

test("F1 deterministic: same input = same sheet; no clock, no random inside; now required", () => {
  const F = fresh("hoochat/hoochat-facts.js");
  for (const lang of ["th", "en", "zh"]) {
    const a = F.build(P1, { now: NOW, lang });
    const realRandom = Math.random, realNow = Date.now;
    try {
      Math.random = () => 0.123; Date.now = () => Date.UTC(2031, 0, 1);
      const b = F.build({ ...P1 }, { now: NOW, lang });
      assert.deepEqual(b, a, "same profile + same now = same sheet (" + lang + ")");
      assert.equal(b.text, a.text);
    } finally { Math.random = realRandom; Date.now = realNow; }
  }
  assert.throws(() => F.build(P1, { lang: "th" }), /now/, "now is required: no clock is read inside");
  const src = readFileSync(join(ROOT, "hoochat", "hoochat-facts.js"), "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
  assert.doesNotMatch(src, /Math\.random|Date\.now|new Date\(\)|crypto\.getRandomValues|performance\.now/, "no clock / random in the sheet code");
});

test("F2 engine-sourced: every fact equals the site's own engines", () => {
  const F = fresh("hoochat/hoochat-facts.js");
  const HS = require(join(ROOT, "horoscope.js")), LC = require(join(ROOT, "lifecal.js")), AS = require(join(ROOT, "astro.js"));
  const ZD = require(join(ROOT, "zodiac.js")), PL = require(join(ROOT, "lensiq-planner.js")), LP = require(join(ROOT, "fortune-period.js"));
  for (const [p, hasTime] of [[P1, true], [P2, false]]) {
    const s = F.build(p, { now: NOW, lang: "th" }), f = s.f;
    const bb = hasTime ? { y: p.y, m: p.m, d: p.d, h: p.h, mi: p.mi, tz: 7 } : { y: p.y, m: p.m, d: p.d, h: 12, mi: 0, tz: 7 };
    const T = LC.taksa(hasTime ? bb : { y: p.y, m: p.m, d: p.d, noTime: true });
    const KEYS = [null, "sun", "moon", "mars", "mercury", "jupiter", "venus", "saturn", "rahu", "ketu"];
    assert.equal(f.birthPlanet, KEYS[T.birth.planet], "birth-day planet = LifeCal.taksa");
    assert.equal(f.rasi, HS.sunRasi(HS.julianDay(p.y, p.m, p.d, bb.h + bb.mi / 60) - 7 / 24).index, "Thai sidereal Sun = HSCore.sunRasi");
    const ch = AS.chart({ y: p.y, m: p.m, d: p.d, time: hasTime ? { h: p.h, mi: p.mi } : null, tz: 7 });
    assert.equal(f.sunSign, ch.sun.sign, "Sun sign = Astro.chart");
    assert.equal(f.moonSign, hasTime ? ch.moon.sign : null, "Moon sign only with the time");
    const B = LC.bazi(bb);
    assert.deepEqual(f.pillars, { year: B.pillars.year.zh, month: B.pillars.month.zh, day: B.pillars.day.zh, hour: hasTime ? B.pillars.hour.zh : null }, "pillars = LifeCal.bazi");
    assert.equal(f.dayMaster.zh, B.dayMaster.zh);
    const Z = ZD.zodiacYearOf(p.y, p.m, p.d, "chinese");
    assert.equal(f.animal, Z.animal, "animal = Zodiac.zodiacYearOf (Chinese New Year)");
    assert.equal(f.lifePath, HS.lifePath(p.y, p.m, p.d).value);
    assert.equal(f.birthdayNumber, HS.birthdayNumber(p.d));
    assert.equal(f.lek7Total, LC.lek7(hasTime ? bb : { y: p.y, m: p.m, d: p.d, noTime: true }).total, "lek7 = LifeCal.lek7");
    const today = LP.ictDate(NOW);
    const age = today.y - p.y - ((today.m < p.m || (today.m === p.m && today.d < p.d)) ? 1 : 0);
    const M = LC.mahaAt(T, age);
    assert.deepEqual(f.maha, { planet: KEYS[M.planet], from: M.from, to: M.to }, "life graph = LifeCal.mahaAt");
    const mid = Date.UTC(2026, 11, 15, 5), sy = LP.solarYear(mid), sm = LP.solarMonth(mid);
    const ya = LP.ictDate(sy.anchorMs), ma = LP.ictDate(sm.anchorMs);
    assert.equal(f.flowYear.zh, LC.bazi({ y: ya.y, m: ya.m, d: ya.d, h: 12, mi: 0, tz: 7 }).pillars.year.zh, "流年 = LQPeriod.solarYear + LifeCal.bazi");
    assert.equal(f.flowMonth.zh, LC.bazi({ y: ma.y, m: ma.m, d: ma.d, h: 12, mi: 0, tz: 7 }).pillars.month.zh, "流月 = LQPeriod.solarMonth + LifeCal.bazi");
    assert.deepEqual([f.flowYear.from, f.flowYear.to, f.flowMonth.from, f.flowMonth.to],
      [LP.ictDate(sy.startMs).iso, LP.ictDate(sy.endMs).iso, LP.ictDate(sm.startMs).iso, LP.ictDate(sm.endMs).iso]);
    assert.equal(f.flowMonth.rel, ZD.relation(Z.animal, f.flowMonth.branch));
    const planner = T.birth.rahuNight ? 7 : T.birth.weekday;
    const good = PL.plan({ event: "work", from: { y: 2026, m: 12, d: 1 }, to: { y: 2026, m: 12, d: 31 }, owners: [{ planet: planner, animal: Z.animal }] })
      .map(x => `${x.y}-${pad(x.m)}-${pad(x.d)}`);
    assert.ok(f.goodDays.length > 0 && f.goodDays.every(x => good.includes(x)), "good days come from LQPlanner.plan");
    assert.deepEqual(f.goodDays, f.goodDays.slice().sort(), "in date order");
    for (const c of f.cautionDays) {
      const [y, m, d] = c.iso.split("-").map(Number), wd = HS.weekday(y, m, d);
      const kala = HS.bhumiOf(planner, wd) === "kalakini", clash = HS.branchRel(Z.animal, HS.dayPillarJDN(HS.jdn(y, m, d)).branch) === "clash";
      assert.ok(kala || clash, "a day to take care follows the planner's own rule: " + c.iso);
      assert.deepEqual(c.why.slice().sort(), [kala ? "kala" : null, clash ? "clash" : null].filter(Boolean).sort());
      assert.ok(!f.goodDays.includes(c.iso), "never both good and to take care");
    }
  }
  assert.ok(Array.isArray(F.SOURCES) && F.SOURCES.includes("LifeCal.bazi") && F.SOURCES.includes("LQPlanner.plan"), "sources listed");
});

test("F3 only what is needed: no name / place; within 2000 characters; EN / ZH without Thai; header and ALLOW line", () => {
  const F = fresh("hoochat/hoochat-facts.js");
  for (const p of [P1, P2]) for (const lang of ["th", "en", "zh"]) {
    const s = F.build({ ...p, name: "สมชายMARKER", place: "PLACEMARKER", photo: "data:x" }, { now: NOW, lang });
    assert.ok(s.text.length <= 2000, "within the fortune room's reading limit: " + s.text.length);
    assert.ok(!/MARKER|สมชาย|data:/.test(s.text) && !/MARKER/.test(JSON.stringify(s)), "no name / place / photo in the sheet");
    assert.ok(s.text.startsWith("FACTS v1"), "header");
    const lines = s.text.split("\n");
    assert.match(lines[lines.length - 1], /^ALLOW dates=[\d,-]+; years=[\d,]+; planets=[a-z,]+; terms=/, "ALLOW line last");
    if (lang !== "th") assert.ok(!THAI.test(s.text), "no Thai in " + lang);
    assert.equal(s.lang, lang);
  }
});

test("F4 the allowed sets hold every date / planet / term the sheet states", () => {
  const F = fresh("hoochat/hoochat-facts.js");
  const s = F.build(P1, { now: NOW, lang: "th" }), f = s.f;
  for (const iso of [f.birth.iso, f.asOf, f.flowYear.from, f.flowYear.to, f.flowMonth.from, f.flowMonth.to, ...f.goodDays, ...f.cautionDays.map(c => c.iso)])
    assert.ok(s.dates.includes(iso), "date allowed: " + iso);
  assert.equal(f.birth.iso, "1985-07-13"); assert.equal(f.asOf, "2026-12-14");
  for (const y of [1985, 2026]) assert.ok(s.years.includes(y));
  for (const k of ["sun", f.birthPlanet, f.maha.planet, "moon"]) assert.ok(s.planets.includes(k), "planet allowed: " + k);
  for (const k of ["sign:" + F.SIGN_KEYS[f.sunSign], "sign:" + F.SIGN_KEYS[f.rasi], "animal:" + F.ANIMAL_KEYS[f.animal], "pillar:" + f.pillars.day, "pillar:" + f.flowMonth.zh])
    assert.ok(s.terms.includes(k), "term allowed: " + k);
  // the text states the dates the person reads (13 ก.ค. 1985) and the ALLOW line repeats the sets
  assert.ok(s.text.includes("13 ก.ค. 1985"));
  const allow = s.text.split("\n").pop();
  assert.ok(allow.includes(s.dates.join(",")) && allow.includes(s.planets.join(",")) && allow.includes(s.terms.join(",")));
});

test("F5 no birth time: no Moon, no hour pillar; invalid dates give null", () => {
  const F = fresh("hoochat/hoochat-facts.js");
  const s = F.build(P2, { now: NOW, lang: "en" });
  assert.equal(s.f.moonSign, null); assert.equal(s.f.pillars.hour, null);
  assert.ok(!s.planets.includes("moon") || s.f.maha.planet === "moon" || s.f.birthPlanet === "moon");
  assert.match(s.text, /birth time unknown/);
  for (const bad of [{ y: 1985, m: 2, d: 30 }, { y: 1850, m: 1, d: 1 }, { y: 1985, m: 13, d: 1 }, null, "1985-07-13"])
    assert.equal(F.build(bad, { now: NOW, lang: "th" }), null, JSON.stringify(bad));
});

test("F6 next-month sheet covers next month", () => {
  const F = fresh("hoochat/hoochat-facts.js");
  const s = F.build(P1, { now: NOW, lang: "th", monthOffset: 1 });
  assert.deepEqual([s.month.y, s.month.m, s.month.offset], [2027, 1, 1]);
  assert.ok(s.f.goodDays.length && s.f.goodDays.every(x => x.startsWith("2027-01-")));
  assert.ok(s.f.cautionDays.every(c => c.iso.startsWith("2027-01-")));
  assert.ok(existsSync(join(ROOT, "hoochat", "hoochat-facts.js")));
});
