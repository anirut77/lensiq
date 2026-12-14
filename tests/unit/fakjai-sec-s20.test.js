"use strict";
// tests/unit/fakjai-sec-s20.test.js — S20 security triage (owner inbox 137; Codex security/fakjai.md, advisory): the
// ฝากใจ consent screen promises that messages never leave the device, so NO AI connection may be possible until the
// OWNER has approved a new, separate AI consent text (and the privacy-notice entry) and recorded its version. The text
// itself is owner-only; this locks the CODE gate. Locked in evals-locks/sec-s20-1214.sha256 BEFORE the code. No network.
//   SF1 fakjai-ai-stub.js: AI_CONSENT_VERSION ships null; aiAllowed() refuses with "consent_text_unset" while it is unset
//       (whatever is stored on the device), and connect() refuses with that reason
//   SF2 with an approved version, aiAllowed() still needs the user's own AI consent for exactly that version
//       (fj-ai-consent {v, ai:true}); an old version or a plain "true" does not count; the record is an fj-* key, so
//       "ลบข้อมูลของฉัน" (deleteAll) removes it
//   SF3 lensiq-ai-chat.js (the Worker client): even with the owner's switch on, the venting room sends NOTHING while the
//       ฝากใจ gate is closed (no LQAI.run, no network door); the fortune room is not affected
const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");

const ROOT = join(__dirname, "..", "..");
const mod = n => { const p = join(ROOT, "fakjai", n); delete require.cache[require.resolve(p)]; return require(p); };
const store = init => { const m = new Map(Object.entries(init || {})); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), get length() { return m.size; }, key: i => [...m.keys()][i] ?? null, _m: m }; };

test("SF1 AI_CONSENT_VERSION ships null: every AI connection is refused (consent_text_unset), whatever the device holds", () => {
  const AI = mod("fakjai-ai-stub.js");
  assert.ok("AI_CONSENT_VERSION" in AI, "the stub exports AI_CONSENT_VERSION");
  assert.equal(AI.AI_CONSENT_VERSION, null, "no approved AI consent text yet (owner-only)");
  assert.equal(AI.AI_CONSENT_KEY, "fj-ai-consent");
  assert.match(readFileSync(join(ROOT, "fakjai", "fakjai-ai-stub.js"), "utf8"), /const AI_CONSENT_VERSION = null;/, "the constant ships null");
  for (const s of [undefined, null, store(), store({ "fj-ai-consent": JSON.stringify({ v: "anything", ai: true }) }), store({ "fj-ai-consent": "true" })]) {
    const g = AI.aiAllowed(s);
    assert.deepEqual([g.ok, g.reason], [false, "consent_text_unset"]);
  }
  const c = AI.connect(store({ "fj-ai-consent": JSON.stringify({ v: "x", ai: true }) }));
  assert.deepEqual([c.ok, c.reason], [false, "consent_text_unset"]);
  assert.equal(AI.connect().ok, false);
  assert.equal(AI.ENABLED, false);
});

test("SF2 with an approved version the user's own consent for that exact version is needed; deleteAll removes it", () => {
  const AI = mod("fakjai-ai-stub.js");
  const V = "2027-01-ai-v1";
  assert.deepEqual(AI.aiAllowed(store(), V), { ok: false, reason: "consent_missing" });
  assert.equal(AI.aiAllowed(store({ "fj-ai-consent": "true" }), V).ok, false);
  assert.equal(AI.aiAllowed(store({ "fj-ai-consent": JSON.stringify({ v: "2026-old", ai: true }) }), V).ok, false, "old text version");
  assert.equal(AI.aiAllowed(store({ "fj-ai-consent": JSON.stringify({ v: V, ai: false }) }), V).ok, false, "declined");
  assert.deepEqual(AI.aiAllowed(store({ "fj-ai-consent": JSON.stringify({ v: V, ai: true }) }), V), { ok: true, version: V });
  for (const bad of ["", " ", "a b", "x".repeat(41), 7, {}, true]) assert.equal(AI.aiAllowed(store({ "fj-ai-consent": JSON.stringify({ v: bad, ai: true }) }), bad).reason, "consent_text_unset", JSON.stringify(bad));
  // the record is an fj-* key: the module's delete-my-data removes it
  const S = mod("fakjai-store.js");
  const local = store({ "fj-ai-consent": JSON.stringify({ v: V, ai: true }), "lq-dev": "1" }), session = store();
  S.create({ local, session }).deleteAll();
  assert.equal(local.getItem("fj-ai-consent"), null);
  assert.equal(local.getItem("lq-dev"), "1");
});

test("SF3 lensiq-ai-chat.js: the venting room sends nothing while the ฝากใจ gate is closed (switch on); fortune unaffected", async () => {
  const doors = [];
  const rec = name => () => { doors.push(name); return name === "fetch" ? Promise.reject(new Error("no network")) : undefined; };
  const stub = mod("fakjai-ai-stub.js");
  const win = {
    LENSIQ_AI_CHAT: true,
    fetch: rec("fetch"), XMLHttpRequest: function () { doors.push("xhr"); }, WebSocket: function () { doors.push("ws"); },
    navigator: { sendBeacon: rec("beacon") }, location: { search: "", href: "https://site.example/fakjai/" },
    localStorage: store({ "fj-ai-consent": JSON.stringify({ v: "x", ai: true }) }),
    LQCrisisNet: { check: () => false },
    LQFakjaiAI: { aiAllowed: stub.aiAllowed, connect: stub.connect },
    LQAI: { run: (...a) => { doors.push("LQAI.run"); win._args = a; return Promise.resolve({ ok: true, json: { reply: "r" } }); } }
  };
  win.window = win;
  vm.createContext(win);
  vm.runInContext(readFileSync(join(ROOT, "lensiq-ai-chat.js"), "utf8"), win, { filename: "lensiq-ai-chat.js" });
  const IN = { lang: "th", messages: [{ role: "user", text: "เหนื่อย" }] };
  const r = await win.LQAIChat.ask("fakjai", IN);
  assert.deepEqual([r.ok, r.fallback, r.reason], [false, true, "consent_text_unset"]);
  assert.deepEqual(doors, [], "nothing sent");
  // a gate that throws or answers oddly also closes the room
  win.LQFakjaiAI = { aiAllowed: () => { throw new Error("x"); } };
  assert.equal((await win.LQAIChat.ask("fakjai", IN)).ok, false);
  win.LQFakjaiAI = { aiAllowed: () => ({ ok: "yes" }) };
  assert.equal((await win.LQAIChat.ask("fakjai", IN)).ok, false);
  assert.deepEqual(doors, []);
  // the fortune room is not the venting room's gate
  const f = await win.LQAIChat.ask("fortune", IN);
  assert.equal(f.ok, true);
  assert.deepEqual(doors, ["LQAI.run"]);
});
