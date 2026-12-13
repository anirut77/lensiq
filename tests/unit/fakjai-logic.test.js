"use strict";
// tests/unit/fakjai-logic.test.js — FIXED TEST SET, ฝากใจ venting-room module shell (owner entry 115, slot S8), locked BEFORE
// the code (evals-locks/fakjai-1213.sha256). Pure logic only (no browser):
//  L1  aggregate-stats SCHEMA: a record holds exactly v / period / ageBand / gender / topic / keywords from fixed lists;
//      makeRecord() never carries raw text (a unique marker in the conversation never appears in the record or the summary)
//  L2  k-anonymity: every count shown is >= 20; K cannot be lowered; under 20 records nothing is shown; a small cell cannot
//      be found by subtraction (in every one-way breakdown the hidden cells add up to 0 or >= 20)
//  L3  storage isolation: every key read / written / removed starts with "fj-"; never clear(); fortune and site keys survive
//  L4  local delete: deleteAll() removes every fj-* key from localStorage and sessionStorage and nothing else
//  L5  consent: nothing in the stats store without the separate stats consent; age band / gender kept only with it;
//      withdrawing the stats consent removes the stats; the conversation lives in sessionStorage
//  L6  the AI stub never touches the network (fetch / XMLHttpRequest / WebSocket / EventSource / sendBeacon trapped) and
//      every reply is one of the fixed lines; ENABLED false, no provider, connect() refuses
//  L7  crisis detection routes to the crisis panel (TH / EN / ZH, using the site's crisis net), the panel stays for the rest
//      of the conversation, the first crisis reply asks whether the person is safe now; "imminent" -> the direct lines;
//      a medicine question -> the "a professional answers this better" line; no activities offered in the crisis state
//  L8  fixed lines: EN / ZH contain no Thai; no illness words (the help-line component's list + the concept's words), no
//      advice verbs, no fortune words, never "only I understand you"; crisis lines name 1323 / 1669 only as options
//  L9  screen text: TH / EN / ZH have the same keys; EN / ZH contain no Thai
//  L10 activities: breathing, three thanks, letting go, each 1-3 minutes; the breathing plan has no breath holding
const test = require("node:test");
const assert = require("node:assert/strict");
const { join } = require("node:path");

const ROOT = join(__dirname, "..", "..");
const mod = n => { const p = join(ROOT, "fakjai", n); delete require.cache[require.resolve(p)]; return require(p); };
const THAI = /[฀-๿]/;

/** a Storage stand-in that records every key it is asked about */
function fakeStorage(init) {
  const m = new Map(Object.entries(init || {}));
  const log = { get: [], set: [], remove: [], clear: 0 };
  return {
    log, map: m,
    get length() { return m.size; },
    key(i) { return [...m.keys()][i] ?? null; },
    getItem(k) { log.get.push(k); return m.has(k) ? m.get(k) : null; },
    setItem(k, v) { log.set.push(k); m.set(k, String(v)); },
    removeItem(k) { log.remove.push(k); m.delete(k); },
    clear() { log.clear++; m.clear(); },
  };
}
const FOREIGN = { "lq-dev": "1", "lq-fortune-calm": "1", "lq-lang": "en", "lq-straight": "1", "fortune-last": "{\"a\":1}", "lq-ux": "1", "lq-merit": "x" };
const rec = (o = {}) => Object.assign({ v: 1, period: "2026-12", ageBand: "18-24", gender: "female", topic: "work", keywords: ["work"] }, o);

test("L1 schema: a record holds only the schema's fields from fixed lists, never raw text", () => {
  const S = mod("fakjai-stats.js");
  assert.deepEqual(S.FIELDS, ["v", "period", "ageBand", "gender", "topic", "keywords"]);
  assert.equal(S.K, 20);
  for (const b of ["13-17", "18-24", "25-34", "35-44", "45-54", "55+", "unspecified"]) assert.ok(S.AGE_BANDS.includes(b), b);
  assert.ok(S.GENDERS.includes("unspecified"));
  const MARK = "ZQXMARK7731 คำลับเฉพาะ 秘密词语";
  const r = S.makeRecord({ texts: ["เครียดเรื่องงาน เจ้านายดุ " + MARK, "I feel lonely " + MARK], ageBand: "25-34", gender: "male", now: new Date(2026, 11, 13) });
  assert.ok(S.validRecord(r));
  assert.deepEqual(Object.keys(r).sort(), [...S.FIELDS].sort());
  assert.equal(r.period, "2026-12");
  assert.equal(r.topic, "work");
  assert.ok(r.keywords.includes("work") && r.keywords.includes("stress") && r.keywords.includes("lonely"));
  const js = JSON.stringify(r) + JSON.stringify(S.aggregate(Array.from({ length: 25 }, () => r)));
  for (const part of MARK.split(" ")) assert.ok(!js.includes(part), "raw text leaked: " + part);
  // gender only if given
  assert.equal(S.makeRecord({ texts: ["x"], now: new Date(2026, 0, 2) }).gender, "unspecified");
  assert.equal(S.makeRecord({ texts: ["x"], ageBand: "my age is 19", gender: "secret name" }).ageBand, "unspecified");
  // free text cannot ride along in any field
  assert.equal(S.validRecord(rec({ note: "hello" })), false);
  assert.equal(S.validRecord(rec({ topic: "my boss Somchai" })), false);
  assert.equal(S.validRecord(rec({ keywords: ["work", "I hate my boss"] })), false);
  assert.equal(S.validRecord(rec({ keywords: ["work", "work"] })), false);
  assert.equal(S.validRecord(rec({ period: "2026-12-13T10:00" })), false);
  assert.equal(S.validRecord(rec({ gender: "f" })), false);
  assert.ok(S.SCHEMA.never.includes("raw text"));
  // a crisis signal is a flag id, never text
  assert.ok(S.makeRecord({ texts: ["x"], crisis: true }).keywords.includes("crisis_signal"));
});

test("L2 k-anonymity: groups under 20 hidden, K cannot be lowered, no small group by subtraction", () => {
  const S = mod("fakjai-stats.js");
  const few = Array.from({ length: 19 }, () => rec());
  const a0 = S.aggregate(few);
  assert.equal(a0.total, null);
  for (const f of ["byPeriod", "byAgeBand", "byGender", "byTopic", "byKeyword"]) assert.deepEqual(a0[f], {}, f);
  assert.equal(a0.someHidden, true);
  // 21 female + 4 male: male hidden, and female hidden too (else total - female = 4)
  const mix = [...Array.from({ length: 21 }, () => rec({ gender: "female" })), ...Array.from({ length: 4 }, () => rec({ gender: "male" }))];
  const a1 = S.aggregate(mix);
  assert.equal(a1.total, 25);
  assert.equal(a1.byGender.male, undefined);
  assert.equal(a1.byGender.female, undefined);
  assert.equal(a1.someHidden, true);
  // K cannot be lowered
  assert.equal(S.aggregate(mix, { k: 3 }).k, 20);
  assert.equal(S.aggregate(mix, { k: 3 }).byGender.male, undefined);
  assert.equal(S.aggregate(mix, { k: 30 }).total, null);
  // random populations: every count shown >= 20, hidden part of each partition is 0 or >= 20
  let seed = 7;
  const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  for (let run = 0; run < 60; run++) {
    const n = 20 + rnd(200);
    const list = Array.from({ length: n }, () => rec({
      ageBand: S.AGE_BANDS[rnd(S.AGE_BANDS.length)], gender: S.GENDERS[rnd(S.GENDERS.length)], topic: S.TOPICS[rnd(S.TOPICS.length)],
      period: "2026-" + String(1 + rnd(12)).padStart(2, "0"), keywords: S.KEYWORD_IDS.filter(() => rnd(3) === 0),
    }));
    const a = S.aggregate(list);
    assert.equal(a.total, n);
    for (const f of ["byPeriod", "byAgeBand", "byGender", "byTopic"]) {
      const shown = Object.values(a[f]);
      shown.forEach(v => assert.ok(v >= 20, f + " shows " + v));
      const hidden = n - shown.reduce((x, y) => x + y, 0);
      assert.ok(hidden === 0 || hidden >= 20, `${f}: hidden part ${hidden} could be found by subtraction`);
    }
    Object.values(a.byKeyword).forEach(v => assert.ok(v >= 20, "keyword shows " + v));
  }
  // invalid records are ignored
  assert.equal(S.aggregate([...Array.from({ length: 19 }, () => rec()), { v: 1, text: "hi" }]).total, null);
});

test("L3 storage isolation: only fj-* keys are ever touched, never clear()", () => {
  const St = mod("fakjai-store.js");
  assert.equal(St.PREFIX, "fj-");
  Object.values(St.KEYS).forEach(k => assert.ok(k.startsWith("fj-"), k));
  const local = fakeStorage(FOREIGN), session = fakeStorage({ "lq-fortune-calm": "1", "lq-x": "y" });
  const s = St.create({ local, session });
  s.getConsent();
  s.setConsent({ main: true, stats: true, ageBand: "18-24", gender: "other" });
  const chat = s.getChat();
  chat.msgs.push({ r: "u", t: "hello" }, { r: "b", t: "hi" });
  s.saveChat(chat);
  s.putStatsRecord(chat.cid, rec());
  s.getStats();
  s.withdrawStats();
  s.deleteAll();
  for (const st of [local, session]) {
    for (const k of [...st.log.get, ...st.log.set, ...st.log.remove]) assert.ok(k.startsWith("fj-"), "touched a foreign key: " + k);
    assert.equal(st.log.clear, 0, "clear() called");
  }
  for (const [k, v] of Object.entries(FOREIGN)) assert.equal(local.map.get(k), v, "foreign key changed: " + k);
  assert.equal(session.map.get("lq-fortune-calm"), "1");
});

test("L4 delete my data: every fj-* key gone from both stores, nothing else", () => {
  const St = mod("fakjai-store.js");
  const local = fakeStorage(Object.assign({ "fj-old-extra": "1" }, FOREIGN)), session = fakeStorage({ "lq-fortune-calm": "1" });
  const s = St.create({ local, session });
  s.setConsent({ main: true, stats: true, ageBand: "25-34", gender: "female" });
  const c = s.getChat(); c.msgs.push({ r: "u", t: "เหนื่อย" }); s.saveChat(c);
  s.putStatsRecord(c.cid, rec());
  assert.ok(local.map.has("fj-consent") && local.map.has("fj-stats") && session.map.has("fj-chat"));
  s.deleteAll();
  for (const st of [local, session]) assert.deepEqual([...st.map.keys()].filter(k => k.startsWith("fj-")), [], "fj keys left");
  assert.deepEqual([...local.map.keys()].sort(), Object.keys(FOREIGN).sort());
  assert.deepEqual([...session.map.keys()], ["lq-fortune-calm"]);
  assert.equal(s.getConsent(), null);
  assert.equal(s.getChat().msgs.length, 0);
  assert.deepEqual(s.getStats(), []);
});

test("L5 consent: stats only with the separate stats consent; withdraw removes them; chat in sessionStorage", () => {
  const St = mod("fakjai-store.js");
  const local = fakeStorage(), session = fakeStorage();
  const s = St.create({ local, session });
  assert.equal(s.putStatsRecord("abc", rec()), false, "no consent at all");
  assert.equal(s.setConsent({ main: false, stats: true }), null, "no main consent -> nothing");
  assert.equal(local.map.size, 0);
  const c0 = s.setConsent({ main: true, stats: false, ageBand: "18-24", gender: "female" });
  assert.equal(c0.stats, false);
  assert.equal(c0.ageBand, "unspecified", "age band kept without the stats consent");
  assert.equal(c0.gender, "unspecified", "gender kept without the stats consent");
  assert.equal(s.putStatsRecord("abc", rec()), false);
  assert.equal(local.map.has("fj-stats"), false);
  s.setConsent({ main: true, stats: true, ageBand: "18-24", gender: "female" });
  assert.equal(s.putStatsRecord("abc", rec({ topic: "free text here" })), false, "invalid record stored");
  assert.equal(s.putStatsRecord("abc", rec()), true);
  assert.equal(s.getStats().length, 1);
  s.withdrawStats();
  assert.equal(local.map.has("fj-stats"), false);
  assert.equal(s.getConsent().stats, false);
  assert.equal(s.getConsent().gender, "unspecified");
  const chat = s.getChat(); chat.msgs.push({ r: "u", t: "x" }); s.saveChat(chat);
  assert.ok(session.map.has("fj-chat") && !local.map.has("fj-chat"), "conversation must live in sessionStorage");
  // the stats store never holds text of the conversation
  assert.ok(!String(local.map.get("fj-consent")).includes("x\""));
});

test("L6 AI stub: never touches the network; replies only from the fixed lines", async () => {
  const trap = [];
  const saved = {};
  const names = ["fetch", "XMLHttpRequest", "WebSocket", "EventSource"];
  for (const n of names) { saved[n] = globalThis[n]; globalThis[n] = function () { trap.push(n); throw new Error("network: " + n); }; }
  const savedNav = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: { sendBeacon() { trap.push("sendBeacon"); return false; } } });
  try {
    const AI = mod("fakjai-ai-stub.js"), L = mod("fakjai-lines.js"), Chat = mod("fakjai-chat.js");
    assert.equal(AI.ENABLED, false);
    assert.equal(AI.PROVIDER, null);
    assert.equal(AI.connect().ok, false);
    const all = new Set(L.all());
    for (const lang of ["th", "en", "zh"]) {
      // the agreed connector shape (slot S9): async reply(text) -> {text, crisis}
      const p = AI.reply("hello", { lang });
      assert.ok(p && typeof p.then === "function", "reply is async");
      const one = await p;
      assert.equal(typeof one.text, "string"); assert.equal(one.crisis, false); assert.equal(one.source, "fixed");
      assert.equal((await AI.reply("อยากตาย", { lang })).crisis, true);
      const state = Chat.create();
      for (const msg of ["เหนื่อยมาก", "I am so tired", "累死了", "ควรหยุดกินยาไหม", "อยากตาย", "ok", "thanks", "a", "b", "c"]) {
        const r = await AI.reply(msg, { state, lang });
        assert.ok(all.has(r.text), "not a fixed line: " + r.text);
      }
      for (const stage of L.STAGES) for (let t = 0; t < 7; t++) assert.ok(all.has(Chat.line(stage, lang, t)));
    }
  } finally {
    for (const n of names) { if (saved[n] === undefined) delete globalThis[n]; else globalThis[n] = saved[n]; }
    if (savedNav) Object.defineProperty(globalThis, "navigator", savedNav); else delete globalThis.navigator;
  }
  assert.deepEqual(trap, [], "network touched: " + trap.join(", "));
});

test("L7 crisis detection routes to the crisis panel, which stays in the conversation", () => {
  const Chat = mod("fakjai-chat.js"), Cr = mod("fakjai-crisis.js"), L = mod("fakjai-lines.js");
  assert.equal(Cr.ready(), true, "uses the site's crisis net");
  const cases = [["th", "ไม่ไหวแล้ว อยากตาย"], ["en", "I want to die"], ["zh", "我不想活了"]];
  for (const [lang, msg] of cases) {
    const st = Chat.create();
    const a = Chat.next(st, "วันนี้เหนื่อยงาน", lang);
    assert.equal(a.panel, null, "no panel before a signal");
    const b = Chat.next(st, msg, lang);
    assert.equal(b.stage, "crisis", lang);
    assert.equal(b.panel, "crisis");
    assert.equal(b.reply, L.get(lang, "crisis")[0], "first crisis reply asks whether the person is safe now");
    const c = Chat.next(st, "ok", lang);
    assert.equal(c.panel, "crisis", "panel stays for the rest of the conversation");
    for (let i = 0; i < 6; i++) { const r = Chat.next(st, "อืม", lang); assert.equal(r.panel, "crisis"); assert.equal(r.offerExercises, false); assert.notEqual(r.stage, "step"); }
  }
  // the safe-now question is in each language
  assert.match(L.get("th", "crisis")[0], /ปลอดภัย/);
  assert.match(L.get("en", "crisis")[0], /safe right now/);
  assert.match(L.get("zh", "crisis")[0], /安全/);
  // imminent: means at hand / right now, also after the first signal
  const st = Chat.create();
  assert.equal(Chat.next(st, "มีมีดอยู่ในมือ อยากตาย", "th").stage, "imminent");
  const st2 = Chat.create();
  Chat.next(st2, "I want to kill myself", "en");
  assert.equal(Chat.next(st2, "I have the pills in my hand", "en").stage, "imminent");
  assert.equal(Cr.route("I have the pills in my hand").imminent, false, "imminent needs a crisis signal");
  // medicine questions
  const st3 = Chat.create();
  const m = Chat.next(st3, "ควรหยุดกินยาไหม", "th");
  assert.equal(m.stage, "meds"); assert.equal(m.panel, null);
  assert.equal(Chat.next(Chat.create(), "should I stop my meds?", "en").stage, "meds");
  assert.equal(Chat.next(Chat.create(), "我可以停药吗", "zh").stage, "meds");
  // everyday words are not a crisis
  for (const t of ["งานยากมาก", "เหนื่อยจะตายเพราะหัวเราะ", "I am dying to see the film", "累死了"]) assert.equal(Chat.next(Chat.create(), t, "th").panel, null, t);
  // the rhythm offers the short activities on the 5th message
  const s4 = Chat.create(); let last;
  for (const t of ["a", "b", "c", "d", "e"]) last = Chat.next(s4, t, "th");
  assert.equal(last.stage, "step"); assert.equal(last.offerExercises, true);
  assert.equal(Chat.next(Chat.create(), "ขอบคุณนะ", "th").stage, "close");
});

test("L8 fixed lines: languages, no illness / advice / fortune words, no exclusive bond, crisis options", () => {
  const L = mod("fakjai-lines.js");
  const H = require(join(ROOT, "lensiq-helpline.js"));
  const EXTRA = { th: ["ป่วย", "ต้องรักษา", "โรคจิต", "วินิจฉัย", "ควร", "ต้อง", "ดวง", "เคราะห์", "ทำนาย", "มีแค่เรา", "แฟน"],
    en: ["should", "must", "diagnos", "disorder", "treatment", "fortune", "only i understand", "only one who understands", "darling", "babe"],
    zh: ["应该", "必须", "诊断", "治疗", "运势", "算命", "只有我懂", "亲爱的"] };
  for (const lang of ["th", "en", "zh"]) {
    const lines = L.STAGES.flatMap(s => L.get(lang, s));
    assert.ok(lines.length >= 20, lang + " has too few lines");
    for (const s of L.STAGES) assert.ok(L.get(lang, s).length >= 1, lang + " " + s);
    for (const t of lines) {
      if (lang !== "th") assert.ok(!THAI.test(t), "Thai in " + lang + ": " + t);
      assert.deepEqual(H.forbiddenIn(t, lang), [], "illness word: " + t);
      for (const w of EXTRA[lang]) assert.ok(!t.toLowerCase().includes(w), `"${w}" in: ${t}`);
    }
    const crisis = L.get(lang, "crisis").join(" ");
    assert.ok(crisis.includes("1323") && crisis.includes("1669"), lang + ": crisis lines offer 1323 and 1669");
    assert.ok(L.get(lang, "imminent").join(" ").includes("1669"));
  }
  assert.ok(L.get("th", "meds")[0].includes("ผู้เชี่ยวชาญ"));
});

test("L9 screen text: same keys in TH / EN / ZH, no Thai in EN / ZH", () => {
  const I = mod("fakjai-i18n.js");
  const th = Object.keys(I.STR.th).sort();
  for (const l of ["en", "zh"]) {
    assert.deepEqual(Object.keys(I.STR[l]).sort(), th, l + " keys");
    for (const [k, v] of Object.entries(I.STR[l])) assert.ok(!THAI.test(v), `Thai in ${l}.${k}: ${v}`);
  }
  // names in ONE place (owner entry 116): the module ฝากใจ, the mascot พี่ฮู้; text carries {name} / {mascot}
  assert.equal(I.NAMES.th.name, "ฝากใจ"); assert.equal(I.NAMES.th.mascot, "พี่ฮู้");
  assert.equal(I.t("th", "title"), "ฝากใจ"); assert.equal(I.t("th", "ch.bot"), "พี่ฮู้");
  for (const l of ["en", "zh"]) for (const v of Object.values(I.NAMES[l])) assert.ok(v && !THAI.test(v), l + " name");
  const SRC = require("node:fs").readdirSync(join(ROOT, "fakjai")).filter(f => /\.(js|html|css)$/.test(f) && f !== "fakjai-i18n.js")
    .map(f => require("node:fs").readFileSync(join(ROOT, "fakjai", f), "utf8")).join("\n");
  assert.ok(!/ฝากใจ|พี่ฮู้|หมอฮู้|จารย์ฮู้/.test(SRC.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|<!--[\s\S]*?-->/g, "")), "a name outside fakjai-i18n.js NAMES");
  for (const k of ["c.age", "c.agree", "s.check", "d.del", "cr.1669", "c.u18"]) assert.ok(I.STR.th[k], k);
  assert.match(I.STR.th["c.age"], /13/);
  assert.match(I.STR.th["s.p2"], /20/);
  const H = require(join(ROOT, "lensiq-helpline.js"));
  for (const l of ["th", "en", "zh"]) for (const k of ["cr.h", "cr.p", "cr.1669", "cr.1669btn"]) assert.deepEqual(H.forbiddenIn(I.STR[l][k], l), [], `${l}.${k}`);
  assert.ok(!/ป่วย/.test(I.STR.th["cr.1669btn"]), "1669 button without illness wording");
});

test("L10 activities: breathing, three thanks, letting go, each 1-3 minutes", () => {
  const E = mod("fakjai-exercises.js");
  assert.deepEqual(E.EXERCISES.map(x => x.id), ["breathe", "thanks", "letgo"]);
  for (const x of E.EXERCISES) assert.ok(x.seconds >= 60 && x.seconds <= 180, x.id);
  const p = E.breathPlan(60);
  assert.ok(E.total(p) >= 50 && E.total(p) <= 70);
  assert.ok(p.every(b => b.phase === "in" || b.phase === "out"), "no breath holding");
  assert.ok(E.total(E.breathPlan(999)) <= 180);
});
