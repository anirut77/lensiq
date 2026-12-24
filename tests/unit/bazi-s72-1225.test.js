"use strict";
// tests/unit/bazi-s72-1225.test.js: FIXED TEST SET bazi-s72-1225 (owner entry 207 item 4 / 211 lane L6): the BaZi engine (lifecal.js).
// SYNTHETIC birth data only (no person). Locked before the code.
// Where the reference values come from (none is taken from lifecal.js):
//   year pillar   60-jiazi arithmetic, 1984 = 甲子, the year changes at 立春
//   month pillar  the 節 of the published solar-term table (observatory times, tests/unit/lifecal-solar-terms.test.js) on the boundary
//                 rows, every other row lies more than 2.5 days from any 節; stem by 五虎遁 (甲己 years start at 丙寅)
//   day pillar    calendar day count from 1 Jan 2000 = 戊午; the day starts at 23:00
//   hour pillar   五鼠遁 (甲己 days start at 甲子)
//   B1 known-answer table (46 charts)            B2 the same table recomputed here by arithmetic, and horoscope.js agrees
//   B3 ten gods, all 100 stem pairs              B4 ten gods of a whole chart (stems, hidden stems, luck pillars)
//   B5 hidden stems of the 12 branches           B6 clock times that round to midnight
//   B7 daylight saving hours of a birth place    B8 the day / hour pillars without the daylight saving hour
//   B9 luck pillar at an exact moment            B10 callers that pass nothing new get the same chart; pages load one version
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const LC = require("../../lifecal.js");
const HS = require("../../horoscope.js");
const ROOT = path.join(__dirname, "..", "..");
const S = "甲乙丙丁戊己庚辛壬癸", B = "子丑寅卯辰巳午未申酉戌亥";
const mod = (a, n) => ((a % n) + n) % n;

// [case, y, m, d, h, mi, tz (hours), "year month day hour"]
/** @type {[string, number, number, number, number, number, number, string][]} */
const TABLE = [
  ["立春 1984, 9 min before (also 23h)", 1984, 2, 4, 23, 10, 8, "癸亥 乙丑 己巳 甲子"],
  ["立春 1984, 11 min after (also 23h)", 1984, 2, 4, 23, 30, 8, "甲子 丙寅 己巳 甲子"],
  ["立春 2000, before", 2000, 2, 4, 20, 30, 8, "己卯 丁丑 壬辰 庚戌"],
  ["立春 2000, after", 2000, 2, 4, 20, 50, 8, "庚辰 戊寅 壬辰 庚戌"],
  ["立春 2023, before", 2023, 2, 4, 10, 35, 8, "壬寅 癸丑 癸巳 丁巳"],
  ["立春 2023, after", 2023, 2, 4, 10, 50, 8, "癸卯 甲寅 癸巳 丁巳"],
  ["立春 2024, before", 2024, 2, 4, 16, 20, 8, "癸卯 乙丑 戊戌 庚申"],
  ["立春 2024, after", 2024, 2, 4, 16, 35, 8, "甲辰 丙寅 戊戌 庚申"],
  ["立春 2024 on Thai time, before", 2024, 2, 4, 15, 20, 7, "癸卯 乙丑 戊戌 庚申"],
  ["立春 2024 on Thai time, after", 2024, 2, 4, 15, 35, 7, "甲辰 丙寅 戊戌 庚申"],
  ["立春 2025, before", 2025, 2, 3, 22, 0, 8, "甲辰 丁丑 癸卯 癸亥"],
  ["立春 2025, after", 2025, 2, 3, 22, 20, 8, "乙巳 戊寅 癸卯 癸亥"],
  ["立春 2026, before", 2026, 2, 4, 3, 55, 8, "乙巳 己丑 己酉 丙寅"],
  ["立春 2026, after", 2026, 2, 4, 4, 10, 8, "丙午 庚寅 己酉 丙寅"],
  ["惊蛰 2024, before", 2024, 3, 5, 10, 15, 8, "甲辰 丙寅 戊辰 丁巳"],
  ["惊蛰 2024, after", 2024, 3, 5, 10, 30, 8, "甲辰 丁卯 戊辰 丁巳"],
  ["清明 2024, before", 2024, 4, 4, 14, 55, 8, "甲辰 丁卯 戊戌 己未"],
  ["清明 2024, after", 2024, 4, 4, 15, 10, 8, "甲辰 戊辰 戊戌 庚申"],
  ["小寒 2025, before", 2025, 1, 5, 10, 25, 8, "甲辰 丙子 甲戌 己巳"],
  ["小寒 2025, after", 2025, 1, 5, 10, 40, 8, "甲辰 丁丑 甲戌 己巳"],
  ["22:59", 1990, 5, 16, 22, 59, 7, "庚午 辛巳 辛巳 己亥"],
  ["23:00", 1990, 5, 16, 23, 0, 7, "庚午 辛巳 壬午 庚子"],
  ["23:59", 1990, 5, 16, 23, 59, 7, "庚午 辛巳 壬午 庚子"],
  ["00:00", 1990, 5, 17, 0, 0, 7, "庚午 辛巳 壬午 庚子"],
  ["00:59", 1990, 5, 17, 0, 59, 7, "庚午 辛巳 壬午 庚子"],
  ["01:00", 1990, 5, 17, 1, 0, 7, "庚午 辛巳 壬午 辛丑"],
  ["last hour of 1999", 1999, 12, 31, 23, 30, 8, "己卯 丙子 戊午 壬子"],
  ["anchor day", 2000, 1, 1, 12, 0, 8, "己卯 丙子 戊午 戊午"],
  ["leap 2000: 28 Feb 23h", 2000, 2, 28, 23, 30, 7, "庚辰 戊寅 丁巳 庚子"],
  ["leap 2000: 29 Feb", 2000, 2, 29, 12, 0, 7, "庚辰 戊寅 丁巳 丙午"],
  ["leap 2000: 1 Mar", 2000, 3, 1, 12, 0, 7, "庚辰 戊寅 戊午 戊午"],
  ["leap 1996", 1996, 2, 29, 6, 30, 7, "丙子 庚寅 丙申 辛卯"],
  ["leap 2024", 2024, 2, 29, 18, 0, 7, "甲辰 丙寅 癸亥 辛酉"],
  ["leap 1904", 1904, 2, 29, 9, 0, 7, "甲辰 丙寅 癸巳 丁巳"],
  ["1900 not leap: 28 Feb 23h", 1900, 2, 28, 23, 30, 7, "庚子 戊寅 癸酉 壬子"],
  ["1900 not leap: 1 Mar", 1900, 3, 1, 12, 0, 7, "庚子 戊寅 癸酉 戊午"],
  ["2100 not leap: 28 Feb", 2100, 2, 28, 12, 0, 7, "庚申 戊寅 辛丑 甲午"],
  ["2100 not leap: 1 Mar", 2100, 3, 1, 12, 0, 7, "庚申 戊寅 壬寅 丙午"],
  ["1912", 1912, 1, 1, 12, 0, 8, "辛亥 庚子 丙子 甲午"],
  ["1919", 1919, 5, 16, 4, 30, 7, "己未 己巳 戊辰 甲寅"],
  ["1924", 1924, 2, 20, 10, 0, 8, "甲子 丙寅 己巳 己巳"],
  ["1932", 1932, 6, 24, 8, 0, 7, "壬申 丙午 丙辰 壬辰"],
  ["1936", 1936, 10, 20, 20, 15, 8, "丙子 戊戌 乙亥 丙戌"],
  ["1941", 1941, 12, 20, 23, 45, 7, "辛巳 庚子 癸卯 壬子"],
  ["1945", 1945, 8, 15, 12, 0, 9, "乙酉 甲申 丙辰 甲午"],
  ["1949, a 甲子 day", 1949, 10, 1, 15, 0, 8, "己丑 癸酉 甲子 壬申"],
];
const four = P => [P.year, P.month, P.day, P.hour].map(p => p.zh || p.gz).join(" ");

test("B1 known-answer table: 46 charts (solar-term days, 23:00-23:59, leap years, before 1950)", () => {
  assert.equal(TABLE.length, 46);
  assert.ok(TABLE.filter(r => r[1] < 1950).length >= 10, "rows before 1950");
  for (const [name, y, m, d, h, mi, tz, want] of TABLE) assert.equal(four(LC.bazi({ y, m, d, h, mi, tz }).pillars), want, name);
});

test("B2 the table's own arithmetic holds (day count, 五虎遁, 五鼠遁) and horoscope.js gives the same four pillars", () => {
  const anchor = Date.UTC(2000, 0, 1);
  for (const [name, y, m, d, h, mi, tz, want] of TABLE) {
    const [yp, mp, dp, hp] = want.split(" ");
    const day = mod(54 + Math.round((Date.UTC(y, m - 1, d) - anchor) / 86400000) + (h >= 23 ? 1 : 0), 60);
    assert.equal(dp, S[day % 10] + B[day % 12], name + ": day");
    const hb = Math.floor(((h + 1) % 24) / 2);
    assert.equal(hp, S[((day % 5) * 2 + hb) % 10] + B[hb], name + ": hour");
    const ys = S.indexOf(yp[0]), mb = mod(B.indexOf(mp[1]) - 2, 12);
    assert.equal(mp[0], S[((ys % 5) * 2 + 2 + mb) % 10], name + ": month stem");
    const cy = [y, y - 1].find(v => S[mod(v - 4, 10)] + B[mod(v - 4, 12)] === yp);
    assert.ok(cy === y || (cy === y - 1 && m <= 2), name + ": year");
    assert.equal(four(HS.bazi({ y, m, d, time: { h, mi }, tz })), want, name + ": horoscope.js");
  }
});

// rows = Day Master 甲..癸, columns = the other stem 甲..癸 (比肩 BJ 劫財 JC 食神 SS 傷官 SG 偏財 PC 正財 ZC 七殺 QS 正官 ZG 偏印 PY 正印 ZY)
const GODS = [
  "BJ JC SS SG PC ZC QS ZG PY ZY", "JC BJ SG SS ZC PC ZG QS ZY PY",
  "PY ZY BJ JC SS SG PC ZC QS ZG", "ZY PY JC BJ SG SS ZC PC ZG QS",
  "QS ZG PY ZY BJ JC SS SG PC ZC", "ZG QS ZY PY JC BJ SG SS ZC PC",
  "PC ZC QS ZG PY ZY BJ JC SS SG", "ZC PC ZG QS ZY PY JC BJ SG SS",
  "SS SG PC ZC QS ZG PY ZY BJ JC", "SG SS ZC PC ZG QS ZY PY JC BJ",
].map(r => r.split(" "));

test("B3 ten gods: all 100 Day Master / stem pairs, the same keys as horoscope.js, inside the five groups of tenGod", () => {
  const GROUP = { BJ: "peer", JC: "peer", SS: "output", SG: "output", PC: "wealth", ZC: "wealth", QS: "officer", ZG: "officer", PY: "resource", ZY: "resource" };
  for (let dm = 0; dm < 10; dm++) for (let s = 0; s < 10; s++) {
    const g = LC.tenGod10(dm, s), at = S[dm] + "/" + S[s];
    assert.equal(g, GODS[dm][s], at);
    assert.equal(g, HS.tenGod(dm, s), at + ": horoscope.js");
    assert.equal(GROUP[g], LC.tenGod(LC.STEM_EL[dm], LC.STEM_EL[s]), at + ": group");
  }
});

test("B4 a chart carries its ten gods: stems (day = null), hidden stems main first, luck pillars; no hour = null", () => {
  // 己丑 癸酉 甲子 壬申, Day Master 甲
  const c = LC.bazi({ y: 1949, m: 10, d: 1, h: 15, mi: 0, tz: 8, gender: "male" });
  assert.deepEqual(c.gods, {
    year: { stem: "ZC", hidden: ["ZC", "ZY", "ZG"] }, month: { stem: "ZY", hidden: ["ZG"] },
    day: { stem: null, hidden: ["ZY"] }, hour: { stem: "PY", hidden: ["QS", "PY", "PC"] },
  });
  assert.equal(LC.bazi({ y: 1949, m: 10, d: 1, noTime: true, tz: 8 }).gods.hour, null);
  for (const l of c.luck.pillars) assert.equal(l.god, GODS[0][l.pillar.stem], "luck " + l.pillar.zh);
});

test("B5 hidden stems of the 12 branches, main stem first", () => {
  const want = ["癸", "己癸辛", "甲丙戊", "乙", "戊乙癸", "丙庚戊", "丁己", "己丁乙", "庚壬戊", "辛", "戊辛丁", "壬甲"];
  assert.deepEqual(LC.HIDDEN.map(r => r.map(s => S[s]).join("")), want);
  LC.HIDDEN.forEach((r, b) => assert.equal(LC.STEM_EL[r[0]], LC.BRANCH_EL[b], "main stem element of " + B[b]));
});

test("B6 a time in the last half minute of a day reads 00:00 of the next day (was 00:01)", () => {
  const J = LC.jd(2024, 5, 1, 0, 0, 0);
  for (const s of [-29, -20, -10, -1, 0, 1, 10, 29]) assert.deepEqual(LC.fromJD(J + s / 86400, 0), { y: 2024, m: 5, d: 1, h: 0, mi: 0 }, s + " s");
  assert.deepEqual(LC.fromJD(J - 31 / 86400, 0), { y: 2024, m: 4, d: 30, h: 23, mi: 59 });
  assert.deepEqual(LC.fromJD(LC.jd(2000, 1, 1, 0, 0, 7) - 5 / 86400, 7), { y: 2000, m: 1, d: 1, h: 0, mi: 0 });
  for (let i = 0; i < 1440; i++) {
    const t = LC.fromJD(J + i / 1440, 0);
    assert.deepEqual([t.d, t.h * 60 + t.mi], [1, i], "minute " + i);
  }
});

test("B7 daylight saving hours at the birth place: real summer time only, not a changed standard time or wartime Tokyo time", () => {
  /** @type {[string, number, number, number, number][]} zone, y, m, d, hours */
  const rows = [
    ["Asia/Shanghai", 1988, 7, 1, 1], ["Asia/Shanghai", 1988, 12, 1, 0], ["Asia/Shanghai", 1992, 7, 1, 0], ["Asia/Hong_Kong", 1965, 7, 1, 1],
    ["Asia/Taipei", 1960, 7, 1, 1], ["Asia/Taipei", 1943, 7, 1, 0], ["Asia/Manila", 1943, 6, 1, 0], ["Asia/Tokyo", 1950, 7, 1, 1],
    ["Asia/Seoul", 1988, 7, 1, 1], ["Asia/Seoul", 1957, 7, 1, 1], ["Asia/Seoul", 1957, 12, 1, 0], ["Asia/Seoul", 1990, 7, 1, 0],
    ["Europe/London", 1943, 6, 1, 2], ["Europe/London", 1990, 7, 1, 1], ["Europe/London", 1990, 1, 1, 0],
    ["America/New_York", 1970, 7, 1, 1], ["America/New_York", 1970, 1, 1, 0], ["America/Los_Angeles", 2001, 7, 1, 1],
    ["Australia/Sydney", 2000, 1, 1, 1], ["Australia/Sydney", 2000, 7, 1, 0],
    ["Asia/Bangkok", 1915, 6, 1, 0], ["Asia/Bangkok", 1920, 6, 1, 0], ["Asia/Bangkok", 1990, 6, 1, 0],
    ["Asia/Singapore", 1934, 1, 1, 0], ["Asia/Singapore", 1943, 6, 1, 0], ["Asia/Kuala_Lumpur", 1975, 6, 1, 0], ["Asia/Nowhere", 1990, 6, 1, 0],
  ];
  for (const [z, y, m, d, want] of rows) assert.equal(LC.zoneDst(z, y, m, d, LC.zoneOffset(z, y, m, d, 12, 0).offset), want, `${z} ${y}-${m}-${d}`);
});

test("B8 with dst given, the day and hour pillars use standard time; the birth instant (year, month, luck) stays the same", () => {
  /** @type {[number[], number[]][]} clock with summer time [y,m,d,h,mi] -> standard clock */
  const rows = [[[1988, 7, 1, 13, 30], [1988, 7, 1, 12, 30]], [[1988, 7, 1, 23, 30], [1988, 7, 1, 22, 30]],
    [[1988, 7, 2, 0, 30], [1988, 7, 1, 23, 30]], [[1988, 7, 2, 0, 0], [1988, 7, 1, 23, 0]], [[1988, 8, 1, 0, 59], [1988, 7, 31, 23, 59]]];
  for (const [a, b] of rows) {
    const x = LC.bazi({ y: a[0], m: a[1], d: a[2], h: a[3], mi: a[4], tz: 9, dst: 1, gender: "male" });
    const s = LC.bazi({ y: b[0], m: b[1], d: b[2], h: b[3], mi: b[4], tz: 8, gender: "male" });
    assert.equal(four(x.pillars), four(s.pillars), a.join("-"));
    assert.deepEqual(x.luck, s.luck, a.join("-") + ": luck");
    assert.equal(x.dst, 1);
  }
  const noon = { y: 1988, m: 7, d: 1, h: 13, mi: 30, tz: 9 };
  assert.equal(LC.bazi(Object.assign({ dst: 1 }, noon)).pillars.hour.zh[1], "午");
  assert.equal(LC.bazi(noon).pillars.hour.zh[1], "未");
  assert.equal(LC.bazi(noon).dst, 0);
  // true solar time already starts from the birth instant: dst does not count twice; no birth time = no hour to correct
  const sol = Object.assign({ solarLon: 116.4 }, noon);
  assert.equal(four(LC.bazi(Object.assign({ dst: 1 }, sol)).pillars), four(LC.bazi(sol).pillars));
  const none = { y: 1988, m: 7, d: 1, noTime: true, tz: 9 };
  assert.equal(LC.bazi(Object.assign({ dst: 1 }, none)).pillars.day.zh, LC.bazi(none).pillars.day.zh);
});

test("B9 luckAtTime: the luck pillar changes start age + 10 n years after birth, not at the next birthday", () => {
  let early = 0;
  for (let i = 0; i < 60; i++) {
    const b = { y: 1940 + i, m: 1 + (i * 7) % 12, d: 1 + (i * 11) % 28, h: (i * 5) % 24, mi: (i * 13) % 60, tz: 7, gender: i % 2 ? "male" : "female" };
    const c = LC.bazi(b), born = (LC.jd(b.y, b.m, b.d, b.h, b.mi, 7) - 2440587.5) * 86400000, yr = 365.2422 * 86400000;
    const L = c.luck.pillars;
    if (L[0].from > 0.05) assert.equal(LC.luckAtTime(c, born + (L[0].from - 0.02) * yr), null, "before the first pillar " + i);
    for (let k = 0; k < 8; k++) {
      assert.equal(LC.luckAtTime(c, born + (L[k].from + 0.02) * yr), L[k], `chart ${i}, pillar ${k + 1} has begun`);
      assert.equal(LC.luckAtTime(c, born + (L[k].to - 0.02) * yr), L[k], `chart ${i}, pillar ${k + 1} still runs`);
    }
    if (LC.luckAt(c, Math.floor(L[2].from + 0.02)) !== L[2]) early++;
  }
  assert.ok(early > 20, "whole-year ages miss a pillar that has begun (the case this function is for): " + early);
  const n = LC.bazi({ y: 1990, m: 5, d: 16, noTime: true, tz: 7 });
  assert.ok(LC.luckAtTime(n, Date.UTC(2026, 11, 25)), "works without a birth time");
});

test("B10 nothing new passed = the same chart as before; every page loads one lifecal.js version, newer than the last release", () => {
  const c = LC.bazi({ y: 1990, m: 5, d: 12, h: 8, mi: 0, tz: 7, gender: "female" });
  assert.equal(four(c.pillars), "庚午 辛巳 丁丑 甲辰");
  assert.deepEqual(c.input, { y: 1990, m: 5, d: 12, h: 8, mi: 0, tz: 7, gender: "female" });
  for (const k of ["elements", "elementShare", "strength", "favour", "luck", "jie", "lichun", "cycleYear", "unsure", "solar"]) assert.ok(k in c, k);
  assert.equal(c.luck.pillars[0].stemGod, LC.tenGod(c.dayMaster.el, LC.STEM_EL[c.luck.pillars[0].pillar.stem]));
  for (const p of ["bazi", "taksa", "lek7", "lifegraph", "report"]) {
    const v = [...fs.readFileSync(path.join(ROOT, p + ".html"), "utf8").matchAll(/"lifecal\.js\?v=(\d+)"/g)].map(x => +x[1]);
    assert.ok(v.length === 2 && v[0] === v[1] && v[0] > 7, `${p}.html: ${v}`);
  }
});
