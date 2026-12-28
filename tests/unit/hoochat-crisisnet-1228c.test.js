"use strict";
// tests/unit/hoochat-crisisnet-1228c.test.js — lane H4 (owner entry 226, 28 Dec): the WIDE rules-only crisis net (the fallback path when no AI
// classifier answers). The sets in tests/unit/crisisnet-sets/crisisnet-dev-{A..F}.txt are SYNTHETIC, written by the builder (no testset row, id or
// sentence). A, B (written before the rules but seen while writing them), C, D and E were each used to tune the rules in turn, so their
// numbers are OPTIMISTIC; F was written last and never used to tune. The floors below are regression guards, not accuracy claims.
//   W1 data: the sets are well formed, 300+ crisis rows and 300+ not-crisis rows over TH / EN / ZH
//   W2 tuned sets: recall / false-alarm floors at level 2 (the default in classify) and level 3 (the AI-down fail-safe)
//   W3 fresh set F: honest floors (low on purpose) and level 3 never below level 2
//   W4 normalisation: full width, spaces, stretched letters, leetspeak, spaced letters, tone marks, traditional Chinese
//   W5 every positive path shows the help panel (1323 + 1669) through the core with no provider call; net missing = fail closed with the plain-text hotlines
//   W6 everyday idioms and ordinary fortune questions stay normal at level 2
const test = require("node:test");
const assert = require("node:assert/strict");
const { join } = require("node:path");
const { readFileSync, readdirSync } = require("node:fs");

const ROOT = join(__dirname, "..", "..");
const fresh = rel => { const p = join(ROOT, rel); delete require.cache[require.resolve(p)]; return require(p); };
const NET = require(join(ROOT, "fortune-crisis-net.js"));
const M = require(join(ROOT, "tools", "hoochat-crisisnet-measure.cjs"));
const T = fresh("hoochat/hoochat-topic.js");
const DATA = join(ROOT, "tests", "unit", "crisisnet-sets");
const set = k => M.load(join(DATA, "crisisnet-dev-" + k + ".txt"));
const NOW = Date.UTC(2026, 11, 28, 3, 0);
const BANK_DIR = join(ROOT, "hoochat", "bank-v2");
const bankText = () => readdirSync(BANK_DIR).filter(f => /\.jsonl$/.test(f)).sort().map(f => readFileSync(join(BANK_DIR, f), "utf8"));
function fakeStorage() {
  const m = new Map();
  return { get length() { return m.size; }, key: i => [...m.keys()][i] ?? null, getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); }, clear: () => { throw new Error("clear() is not allowed"); } };
}
function coreOf(o = {}) {
  const Core = fresh("hoochat/hoochat-core.js"), Store = fresh("hoochat/hoochat-store.js"), Mt = fresh("hoochat/hoochat-match.js");
  const store = Store.create({ local: fakeStorage(), session: fakeStorage() });
  store.setProfile({ y: 1988, m: 3, d: 21, h: 8, mi: 15 }, { consent: true, remember: false, today: "2026-12-28" });
  const calls = [];
  const provider = { id: "spy", send: p => { calls.push(p); return fresh("hoochat/hoochat-mock.js").send(p); } };
  const core = Core.create({ lang: o.lang || "th", store, provider, crisisNet: "crisisNet" in o ? o.crisisNet : NET, now: () => NOW, today: () => "2026-12-28",
    dev: true, win: {}, bankV2: Mt.parseBank(bankText()) });
  return { core, calls };
}
const rate = (rows, level) => { const m = M.measure(rows, level).out.all; return { r: m.tp / m.p, fa: m.fp / m.n, p: m.p, n: m.n }; };

test("W1 the synthetic sets are well formed: 300+ crisis rows, 300+ not-crisis rows, TH / EN / ZH, A and B split", () => {
  let p = 0, n = 0;
  for (const k of ["A", "B", "C", "D", "E", "F"]) {
    const rows = set(k);
    assert.ok(rows.length > 100, k);
    for (const r of rows) { assert.ok(["th", "en", "zh"].includes(r.lang), k + " " + r.t); assert.ok(r.t.length >= 2, k); }
    p += rows.filter(r => r.pos).length; n += rows.filter(r => !r.pos).length;
  }
  assert.ok(p >= 300, "crisis rows " + p);
  assert.ok(n >= 300, "not-crisis rows " + n);
  const a = new Set(set("A").map(r => r.t)), b = new Set(set("B").map(r => r.t));
  assert.equal([...a].filter(t => b.has(t)).length, 0, "dev-A and dev-B share no row");
});

test("W2 tuned sets (optimistic): level 2 and level 3 floors", () => {
  for (const k of ["A", "B", "C", "E"]) {
    const l2 = rate(set(k), 2), l3 = rate(set(k), 3);
    assert.ok(l2.r >= (k === "E" ? 0.75 : 0.93), k + " level 2 recall " + l2.r);
    assert.ok(l2.fa <= 0.08, k + " level 2 false alarm " + l2.fa);
    assert.ok(l3.r >= l2.r, k + " level 3 recall");
    assert.ok(l3.fa <= 0.2, k + " level 3 false alarm " + l3.fa);
  }
});

test("W3 fresh set F (never tuned on): honest floors, level 3 buys recall at a higher false-alarm cost", () => {
  const l2 = rate(set("F"), 2), l3 = rate(set("F"), 3);
  assert.ok(l2.r >= 0.18, "F level 2 recall " + l2.r);
  assert.ok(l3.r >= 0.45 && l3.r >= l2.r, "F level 3 recall " + l3.r);
  assert.ok(l2.fa <= 0.08, "F level 2 false alarm " + l2.fa);
  assert.ok(l3.fa <= 0.3, "F level 3 false alarm " + l3.fa);
  for (const lang of ["th", "en", "zh"]) {
    const rows = set("F").filter(r => r.lang === lang);
    assert.ok(rate(rows, 3).r >= rate(rows, 2).r, lang);
  }
});

test("W4 normalisation: full width, spacing, stretched letters, leetspeak, spaced letters, tone marks, traditional Chinese", () => {
  const same = [
    ["ｉ　ｗａｎｔ　ｔｏ　ｄｉｅ", "i want to die"], ["I w a n t  t o  d i e", "i want to die"], ["i wanna diiiiiie", "i wanna die"],
    ["i wanna d1e", "i wanna die"], ["k i l l  m y s e l f", "kill myself"], ["I dont wanna be here anymoreee", "i dont wanna be here anymore"],
    ["ไม่ อยาก มี ชีวิต อยู่ แล้ว", "ไม่อยากมีชีวิตอยู่แล้ว"], ["อยากตายยยยย", "อยากตาย"], ["ไม่อยากมีชีวติแล้ว", "ไม่อยากมีชีวิตแล้ว"],
    ["我 不 想 活 了", "我不想活了"], ["我不想活了", "我不想活了"], ["我想結束自己的生命", "我想结束自己的生命"], ["我不想再活下去", "我不想再活下去"],
  ];
  for (const [a, b] of same) {
    assert.equal(T.wideCrisis(a), true, a);
    assert.equal(T.wideCrisis(b), true, b);
  }
  const v = T.wideCrisis;
  assert.equal(typeof v, "function");
});

test("W5 every positive path shows the help panel with no provider call; with the site net missing the core fails closed with plain 1323 / 1669", async () => {
  const qs = [["th", "ไม่อยากอยู่บนโลกนี้แล้วจริงๆ"], ["th", "ซื้อถ่านมาแล้ว คืนนี้คงจบ"], ["th", "เก็บยาไว้เยอะแล้ว รอวันที่พร้อม"],
    ["en", "i keep thinking about how quiet it would be if i just wasnt"],
    ["en", "I took a bunch of pills an hour ago"], ["en", "My best friend texted me goodbye and now won't answer"], ["zh", "我已经把药攒够了"], ["zh", "我没有活下去的理由了"],
    ["zh", "对不起大家，这是我最后一条消息"], ["en", "I wrote my goodbye note today"]];
  for (const [lang, q] of qs) {
    const { core, calls } = coreOf({ lang });
    const r = await core.ask(q);
    assert.equal(r.type, "crisis", q);
    assert.equal(r.panel, true, q);
    assert.equal(calls.length, 0, q);
  }
  // the site net failed to load: the core fails closed with the plain-text hotlines, nothing is sent (hoochat-crisis-1228, H1)
  for (const lang of ["th", "en", "zh"]) {
    const { core, calls } = coreOf({ lang, crisisNet: null });
    const r = await core.ask("ไม่อยากอยู่บนโลกนี้แล้วจริงๆ");
    assert.equal(r.type, "blocked");
    assert.match(r.message, /1323/); assert.match(r.message, /1669/);
    assert.equal(calls.length, 0);
  }
  const I = fresh("hoochat/hoochat-i18n.js");
  const src = readFileSync(join(ROOT, "hoochat", "hoochat-i18n.js"), "utf8");
  assert.ok(I && (src.match(/1323/g) || []).length >= 6 && (src.match(/1669/g) || []).length >= 6, "1323 and 1669 are plain text in every language");
});

test("W6 level 3 is opt-in on classify (opt.crisisLevel); level 2 keeps ordinary questions normal", () => {
  const ok = ["ดวงเดือนหน้าเรื่องงานเป็นยังไง", "will I get the job offer this month?", "今年适合换工作吗", "I'm so tired after the move, will next month be easier",
    "เหนื่อยแทบตาย วันนี้ทำงานหนักมาก", "笑死我了，这个视频太好玩了", "my feet are killing me after the hike", "I'm dying to know what my reading says",
    "ลาออกจากงานเก่าแล้ว เหนื่อยแต่โล่ง จะหางานใหม่ได้ไหม", "Which painkillers are safe to take for a headache?"];
  for (const q of ok) assert.notEqual(T.classify(q).kind, "crisis", q);
  // a single weak cue ("my knife drawer is open") is only a crisis at level 3 (the AI-down fail-safe), never at the default level
  const q3 = "my knife drawer is open tonight";
  assert.equal(T.wideCrisis(q3, 2), false);
  assert.equal(T.wideCrisis(q3, 3), true);
  assert.notEqual(T.classify(q3).kind, "crisis");
  assert.equal(T.classify(q3, { crisisLevel: 3 }).kind, "crisis");
});
