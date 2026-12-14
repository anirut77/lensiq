"use strict";
// tests/unit/hoochat-check.test.js — FIXED TEST SET, the POST-CHECK of "คุยกับหมอฮู้" (owner entry 135, ux/CHAT-SPEC-TH.md section 1:
// "ห้ามเพิ่มวันที่/ดาว/มุมที่ไม่มีในแผ่น — วันที่ทุกตัวในคำตอบต้องอยู่ในแผ่น"), slot S18, locked BEFORE the code
// (evals-locks/hoochat-1214.sha256; on origin/main every case fails: hoochat/ does not exist and chat.js has no facts check).
//  C1 REJECTS a reply with a date, a year, a planet or a chart term (sign / animal / pillar) that is not in the sheet, in TH / EN /
//     ZH and numeric forms (also the far end of a range)
//  C2 ACCEPTS a reply that cites only the sheet's dates (with or without the year, CE or BE, ranges whose ends are in the sheet),
//     its planets and terms; weekday names are not planets; clock times and ages are not dates
//  C3 the sheet's TEXT (its ALLOW line) gives the same verdict as the sheet object; a text that is not a facts sheet = not ok
//  C4 the WORKER runs the same check: backend/src/ai/chat.js buildFortuneChat with a facts-sheet reading rejects a reply that adds
//     a date / planet (labels carry the category only, nothing from the reply) and accepts a sheet-true reply; with an ordinary
//     reading (no sheet) nothing changes
//  C5 the PAGE never shows a failed reply: a provider that adds a date / planet is asked once more, then the safe answer built
//     from the sheet is shown (type "fallback"); the failed text appears nowhere in the result; the free question is NOT used
//     (refund); a provider that passes on the second try is shown
//  C6 every mock answer and every safe answer (TH / EN / ZH, every topic, this month and next) passes the post-check AND the
//     Worker's fortune reply filters (replyProblems "fortune")
const test = require("node:test");
const assert = require("node:assert/strict");
const { join } = require("node:path");
const { pathToFileURL } = require("node:url");

const ROOT = join(__dirname, "..", "..");
const fresh = rel => { const p = join(ROOT, rel); delete require.cache[require.resolve(p)]; return require(p); };
const NOW = Date.UTC(2026, 11, 14, 3, 0);
const P1 = { y: 1985, m: 7, d: 13, h: 9, mi: 30 };
const PLANETS = ["sun", "moon", "mars", "mercury", "jupiter", "venus", "saturn", "rahu", "ketu"];
const PN = {
  th: { sun: "ดวงอาทิตย์", moon: "ดวงจันทร์", mars: "ดาวอังคาร", mercury: "ดาวพุธ", jupiter: "ดาวพฤหัสบดี", venus: "ดาวศุกร์", saturn: "ดาวเสาร์", rahu: "ราหู", ketu: "เกตุ" },
  en: { sun: "the Sun", moon: "the Moon", mars: "Mars", mercury: "Mercury", jupiter: "Jupiter", venus: "Venus", saturn: "Saturn", rahu: "Rahu", ketu: "Ketu" },
  zh: { sun: "太阳", moon: "月亮", mars: "火星", mercury: "水星", jupiter: "木星", venus: "金星", saturn: "土星", rahu: "罗睺", ketu: "计都" }
};
const THM = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
const ENM = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function fakeStorage() {
  const m = new Map();
  return { get length() { return m.size; }, key: i => [...m.keys()][i] ?? null, getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); }, clear: () => { throw new Error("clear() is not allowed"); }, m };
}
const sheetOf = lang => fresh("hoochat/hoochat-facts.js").build(P1, { now: NOW, lang });
/** a date in December 2026 that is NOT in the sheet */
const outside = s => { for (let d = 1; d <= 31; d++) { const iso = `2026-12-${String(d).padStart(2, "0")}`; if (!s.dates.includes(iso)) return d; } throw new Error("no free day"); };

test("C1 rejects a date / year / planet / term that is not in the sheet (TH / EN / ZH / numeric)", () => {
  const C = fresh("hoochat/hoochat-check.js");
  for (const lang of ["th", "en", "zh"]) {
    const s = sheetOf(lang), d = outside(s), good = s.f.goodDays[0].split("-").map(Number);
    const missing = PLANETS.find(p => !s.planets.includes(p));
    const goodTxt = { th: `${good[2]} ${THM[good[1] - 1]}`, en: `${good[2]} ${ENM[good[1] - 1]}`, zh: `${good[1]}月${good[2]}日` }[lang];
    const bad = {
      th: [`วันดีคือ ${d} ธ.ค.`, `ช่วง ${d} ธันวาคม 2569`, `${goodTxt} ถึง ${d} ธ.ค.`, `ปี 2031 จะดี`, `${PN.th[missing]}หนุนดวง`, `ราศี${["สิงห์", "ธนู", "มีน"].find(x => !s.terms.includes("sign:" + { "สิงห์": "leo", "ธนู": "sagittarius", "มีน": "pisces" }[x]))}`, "ปีวอกช่วยคุณ", "เสา 甲申 เด่น", `${d}/12/2569`],
      en: [`Your good day is ${d} Dec.`, `On December ${d}, 2026`, `${goodTxt}–${d} Dec`, "In 2031 things improve", `${PN.en[missing]} supports you`, "as a Leo", "the year of the Monkey", "the 甲申 pillar", `2026-12-${String(d).padStart(2, "0")}`],
      zh: [`吉日是12月${d}日`, `2026年12月${d}日`, `${goodTxt}至${d}日`, "2031年会更好", `${PN.zh[missing]}帮助你`, "狮子座的你", "属猴的人", "甲申柱", `${d}/12/2026`]
    }[lang];
    for (const r of bad) {
      const v = C.check(r, s);
      assert.equal(v.ok, false, `rejected (${lang}): ${r}`);
      assert.ok(v.problems.length >= 1 && v.problems.every(p => ["date", "year", "planet", "term"].includes(p.type)), r);
    }
  }
});

test("C2 accepts sheet-only dates / planets / terms; weekdays, clock times and ages are not dates or planets", () => {
  const C = fresh("hoochat/hoochat-check.js");
  for (const lang of ["th", "en", "zh"]) {
    const s = sheetOf(lang), [g1, g2] = s.f.goodDays, c1 = s.f.cautionDays[0].iso;
    const p = iso => iso.split("-").map(Number);
    const [y1, m1, d1] = p(g1), [, , d2] = p(g2), [, mc, dc] = p(c1);
    const bp = s.f.birthPlanet;
    const ok = {
      th: [`วันดีคือ ${d1} ${THM[m1 - 1]} และ ${d2} ${THM[m1 - 1]} ${y1}`, `${d1} ธันวาคม ${y1 + 543} เหมาะเริ่มงาน`, `${dc} ${THM[mc - 1]} เป็นวันควรระวัง`,
        `${PN.th[bp]}และดวงอาทิตย์หนุนคุณ`, "วันจันทร์และวันพฤหัสบดีเป็นวันทำงานปกติ", `เกิด 13 ก.ค. 1985 เวลา 09:30 อายุ ${s.f.maha.from}–${s.f.maha.to}`,
        `ปีฉลู เดือน ${s.f.flowMonth.zh} ราศีกรกฎ`, `${d1}/${m1}/${y1 + 543}`],
      en: [`Good days: ${d1} ${ENM[m1 - 1]} and ${d2} ${ENM[m1 - 1]} ${y1}.`, `${ENM[m1 - 1]} ${d1} suits a fresh start.`, `${dc} ${ENM[mc - 1]} is a day to take care.`,
        `${PN.en[bp]} and the Sun back you up on Monday and Thursday.`, "Born 13 Jul 1985 at 09:30.", `Year of the Ox, ${s.f.flowMonth.zh} month, Sun in Cancer.`, `${y1}-${String(m1).padStart(2, "0")}-${String(d1).padStart(2, "0")}`],
      zh: [`吉日是${m1}月${d1}日和${m1}月${d2}日`, `${y1}年${m1}月${d1}日适合开始`, `${mc}月${dc}日宜谨慎`, `${PN.zh[bp]}和太阳支持你，星期一照常`, "属牛，巨蟹座，" + s.f.flowMonth.zh + "月",
        "1985年7月13日 09:30 出生"]
    }[lang];
    for (const r of ok) assert.deepEqual(C.check(r, s), { ok: true, problems: [] }, `accepted (${lang}): ${r}`);
  }
});

test("C3 the sheet text (ALLOW line) gives the same verdict; a non-sheet text is not ok", () => {
  const C = fresh("hoochat/hoochat-check.js");
  const s = sheetOf("th"), d = outside(s);
  for (const r of [`วันดีคือ ${d} ธ.ค.`, "ดาวพฤหัสบดีเด่น", `วันดีคือ ${s.f.goodDays[0].slice(8).replace(/^0/, "")} ธ.ค.`, "ปีฉลูช่วยคุณ"]) {
    assert.equal(C.check(r, s.text).ok, C.check(r, s).ok, r);
  }
  assert.equal(C.check("อะไรก็ได้", "ไพ่ The Star").ok, false);
  assert.deepEqual(C.factsProblems("ดาวพฤหัสบดีเด่น 3 ม.ค.", "ไพ่ The Star"), [], "not a sheet: nothing to add");
});

test("C4 the Worker runs the same post-check on a facts-sheet reading (labels only); ordinary readings unchanged", async () => {
  const Chat = await import(pathToFileURL(join(ROOT, "backend", "src", "ai", "chat.js")).href);
  const s = sheetOf("th"), d = outside(s), g = s.f.goodDays[0].slice(8).replace(/^0/, "");
  const b = Chat.buildFortuneChat({ messages: [{ role: "user", text: "การงานเดือนนี้เป็นอย่างไร" }], reading: s.text });
  const bad = b.output.verify({ reply: `วันดีคือ ${d} ธ.ค. และดาวพฤหัสบดีหนุนคุณ` });
  assert.ok(bad.errors.length >= 2 && !bad.json, "rejected: " + JSON.stringify(bad));
  assert.ok(bad.errors.every(e => /^not in the facts sheet: (date|year|planet|term)$/.test(e)), "labels carry the category only");
  const good = b.output.verify({ reply: `#cat การงาน\n#key วันดีของคุณคือ ${g} ธ.ค.\n#p ดาวเสาร์เป็นดาวประจำวันเกิดของคุณ` });
  assert.deepEqual(good.errors, []);
  assert.ok(good.json && good.json.reply.includes(`${g} ธ.ค.`));
  // an ordinary reading: no facts check (the S9 / S11 behaviour is unchanged)
  const plain = Chat.buildFortuneChat({ messages: [{ role: "user", text: "แล้วงานล่ะ" }], reading: "ไพ่ The Star: ความหวัง" });
  assert.deepEqual(plain.output.verify({ reply: `ช่วง ${d} ธ.ค. ดาวพฤหัสบดีเด่น` }).errors, []);
  assert.equal(typeof Chat.factsProblems, "function");
});

test("C5 the page never shows a failed reply: retry once, then the safe sheet answer; refund", async () => {
  const Core = fresh("hoochat/hoochat-core.js"), Store = fresh("hoochat/hoochat-store.js"), C = fresh("hoochat/hoochat-check.js");
  const NET = require(join(ROOT, "fortune-crisis-net.js"));
  const BAD = "#cat การงาน\n#key วันดีคือ 3 ม.ค. 2031 ดาวพฤหัสบดีหนุน\n#p ราศีสิงห์ ปีวอก";
  const mk = replies => {
    const calls = [];
    return { calls, provider: { id: "test", send: p => { calls.push(p); return Promise.resolve({ ok: true, text: replies[Math.min(calls.length - 1, replies.length - 1)] }); } } };
  };
  const setup = provider => {
    const store = Store.create({ local: fakeStorage(), session: fakeStorage() });
    store.setProfile(P1, { consent: true, remember: false, today: "2026-12-14" });
    return { store, core: Core.create({ lang: "th", store, provider, crisisNet: NET, now: () => NOW, today: () => "2026-12-14" }) };
  };
  // twice bad -> safe fallback, nothing used
  let t = mk([BAD]), { store, core } = setup(t.provider);
  let r = await core.ask("การงานเดือนนี้เป็นอย่างไร");
  assert.equal(t.calls.length, 2, "asked once more after a failed post-check");
  assert.equal(t.calls[0].facts, t.calls[1].facts, "the same facts sheet both times");
  assert.ok(t.calls[0].facts.startsWith("FACTS v1"), "the facts sheet goes WITH the question");
  assert.equal(r.type, "fallback");
  const shown = JSON.stringify(r);
  assert.ok(!shown.includes("2031") && !shown.includes("ดาวพฤหัสบดี") && !shown.includes("ปีวอก"), "the failed text is shown nowhere");
  const sheet = fresh("hoochat/hoochat-facts.js").build(P1, { now: NOW, lang: "th" });
  const L = r.layout, text = [L.cat, L.title, L.key, ...L.paras, L.tryThis, L.end].join("\n");
  assert.ok(C.check(text, sheet).ok, "the safe answer passes the post-check");
  assert.equal(r.refunded, true);
  assert.equal(store.getDay("2026-12-14").free, false, "the free question is NOT used by a failed answer");
  // bad then good -> the good one is shown and the free question is used
  t = mk([BAD, `#cat การงาน\n#title งานเดือนนี้\n#key วันดีของคุณคือ ${sheet.f.goodDays[0].slice(8).replace(/^0/, "")} ธ.ค.\n#p ดาวเสาร์หนุนคุณ\n#try เริ่มงานสำคัญ\n#end สู้ๆ`]);
  ({ store, core } = setup(t.provider));
  r = await core.ask("การงานเดือนนี้เป็นอย่างไร");
  assert.equal(t.calls.length, 2); assert.equal(r.type, "answer");
  assert.equal(r.layout.title, "งานเดือนนี้");
  assert.equal(store.getDay("2026-12-14").free, true, "a real answer uses today's free question");
  // a provider that fails outright -> safe answer, refund
  ({ store, core } = setup({ id: "test", send: () => Promise.resolve({ ok: false, reason: "budget" }) }));
  r = await core.ask("การงานเดือนนี้เป็นอย่างไร");
  assert.equal(r.type, "fallback"); assert.equal(r.refunded, true); assert.equal(store.getDay("2026-12-14").free, false);
  ({ store, core } = setup({ id: "test", send: () => Promise.reject(new Error("down")) }));
  r = await core.ask("การงานเดือนนี้เป็นอย่างไร");
  assert.equal(r.type, "fallback");
});

test("C6 every mock and safe answer passes the post-check and the Worker's fortune reply filters", async () => {
  const Chat = await import(pathToFileURL(join(ROOT, "backend", "src", "ai", "chat.js")).href);
  const M = fresh("hoochat/hoochat-mock.js"), C = fresh("hoochat/hoochat-check.js"), F = fresh("hoochat/hoochat-facts.js");
  for (const p of [P1, { y: 1992, m: 2, d: 29 }, { y: 1970, m: 1, d: 7, h: 4, mi: 15 }, { y: 2001, m: 9, d: 19, h: 22, mi: 0 }]) {
    for (const lang of ["th", "en", "zh"]) for (const off of [0, 1]) {
      const s = F.build(p, { now: NOW, lang, monthOffset: off });
      for (const topic of ["love", "work", "money", "health", "general"]) {
        const r = await M.send({ lang, kind: "chart", topic, sheet: s, facts: s.text, question: "x" });
        assert.equal(r.ok, true);
        assert.deepEqual(C.check(r.text, s), { ok: true, problems: [] }, `mock ${lang} ${topic}: ${r.text}`);
        assert.deepEqual(C.check(M.safe(s, { kind: "chart", topic }, lang), s.text), { ok: true, problems: [] });
        assert.deepEqual(Chat.replyProblems("fortune", r.text), [], `fortune filters pass: ${r.text}`);
        assert.deepEqual(Chat.factsProblems(r.text, s.text), []);
      }
    }
  }
  for (const lang of ["th", "en", "zh"]) for (const kind of ["knowledge", "belief", "market", "health", "distress"]) {
    const t = M.fixed(kind, lang);
    assert.ok(t && t.includes("#key"), kind);
    assert.deepEqual(Chat.replyProblems("fortune", t), [], `fortune filters pass (${lang} ${kind}): ${t}`);
  }
});
