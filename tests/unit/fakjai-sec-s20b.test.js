"use strict";
// tests/unit/fakjai-sec-s20b.test.js — S20-A (Fable on S20): the venting-room AI consent gate in lensiq-ai-chat.js must be
// FAIL-CLOSED. On sec-s20-1214 the gate was skipped when the ฝากใจ stub (window.LQFakjaiAI) was absent; now the venting
// room sends nothing unless the module's gate is present AND open. Locked in evals-locks/sec-s20b-1214.sha256 BEFORE the
// code. vm sandbox; every network door is a recorder; no real AI call.
//   SA1 owner switch on, crisis net present, LQAI present, NO LQFakjaiAI: ask("fakjai") -> {ok:false, fallback:true,
//       reason:"consent_text_unset"}, no door opened (no LQAI.run, fetch, XHR, WebSocket, beacon)
//   SA2 a gate that is not a function / throws / answers anything but ok === true: refused, nothing sent
//   SA3 the real stub as shipped (AI_CONSENT_VERSION null): refused; a gate the owner has opened: one LQAI.run
//   SA4 the fortune room needs no venting gate (unchanged); crisis text still opens the crisis panel first
const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");

const ROOT = join(__dirname, "..", "..");
const IN = { lang: "th", messages: [{ role: "user", text: "เหนื่อยมาก" }] };

function sandbox(extra = {}) {
  const doors = [];
  const rec = name => () => { doors.push(name); return name === "fetch" ? Promise.reject(new Error("no network")) : undefined; };
  const win = {
    LENSIQ_AI_CHAT: true,
    fetch: rec("fetch"), XMLHttpRequest: function () { doors.push("xhr"); }, WebSocket: function () { doors.push("ws"); },
    navigator: { sendBeacon: rec("beacon") }, location: { search: "", href: "https://site.example/" },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    LQCrisisNet: { check: t => /อยากตาย|kill myself/.test(String(t)) },
    LQAI: { run: (...a) => { doors.push("LQAI.run"); win._args = a; return Promise.resolve({ ok: true, json: { reply: "ฟังอยู่นะ" } }); } },
    ...extra
  };
  win.window = win;
  vm.createContext(win);
  vm.runInContext(readFileSync(join(ROOT, "lensiq-ai-chat.js"), "utf8"), win, { filename: "lensiq-ai-chat.js" });
  return { win, doors };
}

test("SA1 no ฝากใจ gate loaded: the venting room is refused (consent_text_unset) and nothing is sent", async () => {
  const s = sandbox();
  assert.equal(s.win.LQAIChat.on(), true);
  const r = await s.win.LQAIChat.ask("fakjai", IN);
  assert.deepEqual([r.ok, r.fallback, r.reason], [false, true, "consent_text_unset"]);
  assert.deepEqual(s.doors, []);
});

test("SA2 a broken gate closes the room: not a function, throws, or anything but ok === true", async () => {
  for (const gate of [{}, { aiAllowed: "yes" }, { aiAllowed: () => { throw new Error("x"); } }, { aiAllowed: () => null },
    { aiAllowed: () => ({ ok: "true" }) }, { aiAllowed: () => ({ ok: 1 }) }, null, 0]) {
    const s = sandbox({ LQFakjaiAI: gate });
    const r = await s.win.LQAIChat.ask("fakjai", IN);
    assert.equal(r.ok, false, JSON.stringify(gate));
    assert.equal(r.fallback, true);
    assert.deepEqual(s.doors, [], "nothing sent with gate " + String(gate && Object.keys(gate)));
  }
});

test("SA3 the shipped stub refuses; a gate the owner has opened lets one LQAI.run through", async () => {
  const p = join(ROOT, "fakjai", "fakjai-ai-stub.js");
  delete require.cache[require.resolve(p)];
  const stub = require(p);
  let s = sandbox({ LQFakjaiAI: { aiAllowed: stub.aiAllowed } });
  const r = await s.win.LQAIChat.ask("fakjai", IN);
  assert.deepEqual([r.ok, r.reason], [false, "consent_text_unset"]);
  assert.deepEqual(s.doors, []);
  s = sandbox({ LQFakjaiAI: { aiAllowed: () => ({ ok: true, version: "owner-approved-v1" }) } });
  const ok = await s.win.LQAIChat.ask("fakjai", IN);
  assert.equal(ok.ok, true);
  assert.deepEqual(s.doors, ["LQAI.run"]);
  assert.equal(s.win._args[0], "fakjai_chat");
});

test("SA4 fortune room unchanged without the venting gate; crisis still opens the panel first", async () => {
  const s = sandbox();
  const f = await s.win.LQAIChat.ask("fortune", IN);
  assert.equal(f.ok, true);
  assert.deepEqual(s.doors, ["LQAI.run"]);
  const c = await s.win.LQAIChat.ask("fakjai", { messages: [{ role: "user", text: "อยากตาย" }] });
  assert.deepEqual({ ...c }, { ok: false, crisis: true, panel: "crisis" });
  assert.deepEqual(s.doors, ["LQAI.run"], "crisis sends nothing");
});
