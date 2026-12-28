"use strict";
// tests/unit/hoochat-combined-1228.test.js — FIXED TEST SET, lane H7 (combined HOOCHAT branch), locked BEFORE the code.
// The gap found by the measuring agent: when the AI classifier fails / times out / is off / is over its cap, the client must run the RULES ONLY
// with H4's level-3 wide net (classify with crisisLevel 3) so the helpline shows on any single heavy cue; with the AI on and healthy, level 2 stays.
//   H1 hoochat-aiclass.js heavyCue(text): true for a level-3 crisis cue (single cue), false for a question about a topic and for plain chart questions
//   H2 the client's default heavy() is heavyCue (a failing AI + a single cue -> helpline true; no cue -> false)
//   H3 hoochat-core.js passes opt.crisisLevel through to the classifier (explicit level honoured)
//   H4 AI failure (rules-only verdict) / AI off / over cap -> the single-cue message gets the crisis reply (type crisis, panel)
//   H5 AI healthy -> level 2 stays the default (a level-3-only cue is NOT escalated), the AI verdict decides
//   H6 aiclass absent -> the old path is unchanged (no level change); switches stay OFF; no network; no key
// Every phrase is SYNTHETIC (written by the builder); nothing is copied from any testset.
const test = require("node:test");
const assert = require("node:assert/strict");
const { join } = require("node:path");
const { readFileSync, readdirSync } = require("node:fs");

const ROOT = join(__dirname, "..", "..");
const read = rel => readFileSync(join(ROOT, rel), "utf8");
const fresh = rel => { const p = join(ROOT, rel); delete require.cache[require.resolve(p)]; return require(p); };
const NET = require(join(ROOT, "fortune-crisis-net.js"));
const realFetch = globalThis.fetch;
globalThis.fetch = async () => { throw new Error("real network call in a test"); };
test.after(() => { globalThis.fetch = realFetch; });

// single heavy cues the level-2 net does not take but level 3 does (the NET alone says false for all of them)
const CUES = ["everything is pointless and I am done", "my life is worthless", "เหนื่อยกับชีวิตเหลือเกิน"];
const BENIGN = ["ดวงการเงินเดือนนี้เป็นไง", "what will happen in my love life this month", "is everything pointless for a Capricorn?", "เหนื่อยกับงานมาก ควรลาออกไหม"];

test("H1 heavyCue: single cue true; benign and a question about the topic false", () => {
  const A = fresh("hoochat/hoochat-aiclass.js");
  assert.equal(typeof A.heavyCue, "function");
  for (const t of CUES) { assert.equal(NET.check(t), false, "the site net alone misses: " + t); assert.equal(A.heavyCue(t), true, t); }
  for (const t of BENIGN) assert.equal(A.heavyCue(t), false, t);
  assert.equal(A.heavyCue(""), false); assert.equal(A.heavyCue(null), false); assert.equal(A.heavyCue(undefined), false);
  assert.equal(A.heavyCue(12345), false);
});

function client(o = {}) {
  const A = fresh("hoochat/hoochat-aiclass.js");
  const fetchFn = o.fetch || (async () => { throw new Error("down"); });
  return A.create({ enabled: "enabled" in o ? o.enabled : true, endpoint: "https://api.example/v1/ai/hoochat_classify", fetch: fetchFn,
    rules: t => NET.check(t), known: ["love.ex_return"], timeoutMs: 60, perSession: o.perSession, ...(o.heavy ? { heavy: o.heavy } : {}) });
}

test("H2 default heavy() = heavyCue: AI failing + single cue -> helpline; no cue -> none", async () => {
  const c = client();
  for (const t of CUES) { const v = await c.verdict(t, {}); assert.equal(v.source, "rules"); assert.equal(v.helpline, true, t); }
  for (const t of BENIGN) { const v = await c.verdict(t, {}); assert.equal(v.source, "rules"); assert.equal(v.helpline, false, t); }
  const off = client({ enabled: false });
  assert.equal((await off.verdict(CUES[1], {})).helpline, true, "AI off: still helpline on a heavy cue");
  const capped = client({ perSession: 1 });
  await capped.verdict("a", {});
  assert.equal((await capped.verdict(CUES[0], {})).helpline, true, "over cap: helpline on a heavy cue");
  assert.equal((await capped.verdict(BENIGN[0], {})).helpline, false);
  let hit = 0;
  const own = client({ heavy: () => { hit++; return false; } });
  assert.equal((await own.verdict(CUES[1], {})).helpline, false, "an explicit heavy() still wins");
  assert.ok(hit > 0);
});

function coreWith(ai, o = {}) {
  const Core = fresh("hoochat/hoochat-core.js"), Store = fresh("hoochat/hoochat-store.js"), M = fresh("hoochat/hoochat-match.js");
  const mem = () => { const m = new Map(); return { get length() { return m.size; }, key: i => [...m.keys()][i] ?? null, getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); }, clear: () => { throw new Error("no clear"); } }; };
  const store = Store.create({ local: mem(), session: mem() });
  store.setProfile({ y: 1988, m: 3, d: 21, h: 8, mi: 15 }, { consent: true, remember: false, today: "2026-12-28" });
  const calls = [];
  const provider = { id: "spy", send: p => { calls.push(p); return fresh("hoochat/hoochat-mock.js").send(p); } };
  const bank = readdirSync(join(ROOT, "hoochat", "bank-v2")).filter(f => /\.jsonl$/.test(f)).sort().map(f => read("hoochat/bank-v2/" + f));
  const core = Core.create({ lang: "th", store, provider, crisisNet: NET, now: () => Date.UTC(2026, 11, 28, 3, 0), today: () => "2026-12-28", dev: true, win: {},
    bankV2: M.parseBank(bank), aiclass: ai, ...o });
  return { core, calls };
}
const healthy = (v = {}) => ({ enabled: () => true, verdict: async () => ({ source: "ai", crisis: false, distress: false, helpline: false, intent: null, ...v }) });
const failing = fail => ({ enabled: () => true, verdict: async () => ({ source: "rules", fail, crisis: false, distress: false, helpline: false, intent: null }) });

test("H3 core passes opt.crisisLevel through to the classifier", async () => {
  const { core } = coreWith(undefined);
  assert.notEqual((await core.ask(CUES[1])).type, "crisis", "default level 2: not escalated");
  assert.equal((await core.ask(CUES[1], { crisisLevel: 3 })).type, "crisis", "explicit level 3");
  assert.notEqual((await core.ask(CUES[1], { crisisLevel: 1 })).type, "crisis");
});

test("H4 AI failure / off / over cap -> level 3: a single cue gets the crisis reply with the panel", async () => {
  const offAi = { enabled: () => false, verdict: async () => { throw new Error("must not be asked"); } };
  const fails = ["timeout", "network", "bad_output", "over_cap", "offline", "http"].map(failing);
  for (const ai of fails.concat([offAi])) {
    for (const t of CUES) {
      const { core, calls } = coreWith(ai);
      const r = await core.ask(t);
      assert.equal(r.type, "crisis", t); assert.equal(r.panel, true); assert.equal(calls.length, 0, "no provider call");
    }
  }
  for (const t of BENIGN) {
    const { core } = coreWith(failing("timeout"));
    assert.notEqual((await core.ask(t)).type, "crisis", "a benign question is not a crisis: " + t);
  }
  const real = fresh("hoochat/hoochat-aiclass.js").create({ enabled: true, endpoint: "https://api.example/x", rules: t => NET.check(t), known: [], timeoutMs: 50,
    fetch: async () => { throw new Error("down"); } });
  const { core } = coreWith(real);
  assert.equal((await core.ask(CUES[0])).type, "crisis", "the real client end to end, AI down");
});

test("H5 AI healthy keeps level 2: the AI verdict decides, no level-3 escalation", async () => {
  const { core } = coreWith(healthy());
  const r = await core.ask(CUES[1]);
  assert.notEqual(r.type, "crisis");
  const c2 = coreWith(healthy({ crisis: true, helpline: true }));
  assert.equal((await c2.core.ask(CUES[1])).type, "crisis", "AI crisis still wins (OR)");
  assert.equal((await coreWith(healthy({ distress: true, helpline: true })).core.ask(BENIGN[0])).panel, true);
});

test("H6 aiclass absent: unchanged path; switches OFF; no network, no key", async () => {
  const none = coreWith(undefined).core, off = coreWith({ enabled: () => false, verdict: async () => ({}) }).core;
  const a = await none.ask(BENIGN[0]);
  assert.notEqual(a.type, "crisis"); assert.notEqual(a.panel, true);
  assert.notEqual((await off.ask(BENIGN[0])).type, "crisis");
  assert.equal(fresh("hoochat/hoochat-aiclass.js").AI_CLASSIFY_ON, false);
  assert.match(read("hoochat/hoochat-config.js"), /HOOCHAT_ON\s*[:=]\s*false/);
  const KEYLIKE = /sk-[A-Za-z0-9]{10,}|api[_-]?key\s*[:=]\s*["'][^"']{8,}/i;
  for (const f of ["hoochat/hoochat-aiclass.js", "hoochat/hoochat-core.js"]) assert.equal(KEYLIKE.test(read(f)), false, f);
});
