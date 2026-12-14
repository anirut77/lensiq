"use strict";
// tests/unit/ai-chat-client.test.js — S9 FIXED TEST SET, client part (owner entries 116 + 117): lensiq-ai-chat.js is inert
// while the switch is off (no request of any kind), dev mode does not turn it on, no page loads it, the crisis check runs on
// the device first (fail closed without the crisis net for the venting room), and an answer is mapped to the documented
// shape. Locked in evals-locks/ai-chat-1213.sha256 before the code. The browser is a vm sandbox; every network door
// (fetch, XMLHttpRequest, sendBeacon, WebSocket, LQApi, LQAI) is a recorder.
const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const { readFileSync, readdirSync, existsSync } = require("node:fs");
const { join } = require("node:path");

const ROOT = join(__dirname, "..", "..");
const FILE = join(ROOT, "lensiq-ai-chat.js");

function sandbox(extra = {}) {
  const doors = [];
  const rec = name => (...a) => { doors.push(name); return name === "fetch" ? Promise.reject(new Error("no network")) : undefined; };
  const win = {
    fetch: rec("fetch"), XMLHttpRequest: function () { doors.push("xhr"); }, WebSocket: function () { doors.push("ws"); },
    navigator: { sendBeacon: rec("beacon") }, location: { search: "?dev=1", href: "https://site.example/fakjai/?dev=1" },
    localStorage: { getItem: k => (k === "lq-dev" ? "1" : null), setItem() {}, removeItem() {} },
    LQUX: { on: () => true }, // dev mode / UX switch ON: must not matter
    LQApi: { enabled: () => true, call: rec("LQApi.call") },
    LQAI: { run: (...a) => { doors.push("LQAI.run"); win._runArgs = a; return Promise.resolve(win._answer); } },
    ...extra
  };
  win.window = win;
  vm.createContext(win);
  vm.runInContext(readFileSync(FILE, "utf8"), win, { filename: "lensiq-ai-chat.js" });
  return { win, doors };
}
const crisisNet = () => ({ check: t => /อยากตาย|kill myself|自杀/.test(String(t)) });
const IN = { lang: "th", messages: [{ role: "user", text: "วันนี้เหนื่อยมาก" }] };

test("K1 switch off by default: ask() answers off at once and opens no network door (dev mode / LQUX on does not matter)", async () => {
  assert.ok(existsSync(FILE), "lensiq-ai-chat.js exists");
  const { win, doors } = sandbox({ LQCrisisNet: crisisNet() });
  assert.equal(typeof win.LQAIChat, "object");
  assert.equal(win.LQAIChat.on(), false);
  for (const room of ["fakjai", "fortune", "nope"]) {
    const r = await win.LQAIChat.ask(room, IN);
    assert.deepEqual({ ...r }, { ok: false, off: true, reason: "off" }, room);
  }
  const c = await win.LQAIChat.ask("fakjai", { messages: [{ role: "user", text: "อยากตาย" }] });
  assert.equal(c.off, true, "off wins: nothing is evaluated or sent");
  assert.deepEqual(doors, []);
  // only the owner's explicit window.LENSIQ_AI_CHAT === true turns it on; truthy look-alikes do not
  for (const v of ["true", 1, "1", {}, "on"]) {
    const s = sandbox({ LENSIQ_AI_CHAT: v, LQCrisisNet: crisisNet() });
    assert.equal(s.win.LQAIChat.on(), false, JSON.stringify(v));
    await s.win.LQAIChat.ask("fakjai", IN);
    assert.deepEqual(s.doors, []);
  }
  const src = readFileSync(FILE, "utf8");
  assert.match(src, /var ON = false;/, "the switch constant ships off");
  assert.doesNotMatch(src, /\bfetch\s*\(|XMLHttpRequest\s*\(|sendBeacon|new WebSocket|\.call\s*\(\s*["']\/v1/, "the file has no network code of its own (it goes through LQAI)");
});

test("K2 no page loads lensiq-ai-chat.js yet; nav.js and lensiq-config.js do not mention it", () => {
  const html = [];
  const walk = d => {
    for (const n of readdirSync(d, { withFileTypes: true })) {
      if (n.name === "node_modules" || n.name.startsWith(".") || n.name === "vendor") continue;
      const p = join(d, n.name);
      if (n.isDirectory()) { if (!["tests", "evals-locks", "backend", "tools", "docs"].includes(n.name)) walk(p); }
      else if (n.name.endsWith(".html")) html.push(p);
    }
  };
  walk(ROOT);
  assert.ok(html.length > 20);
  for (const p of html) assert.doesNotMatch(readFileSync(p, "utf8"), /lensiq-ai-chat\.js/, p);
  for (const f of ["nav.js", "lensiq-config.js", "sw.js"]) assert.doesNotMatch(readFileSync(join(ROOT, f), "utf8"), /lensiq-ai-chat|LENSIQ_AI_CHAT/, f);
});

test("K3 switched on by the owner: crisis on the device first (no send); fail closed without the net; normal text goes through LQAI.run", async () => {
  // crisis: panel path, nothing sent
  let s = sandbox({ LENSIQ_AI_CHAT: true, LQCrisisNet: crisisNet() });
  assert.equal(s.win.LQAIChat.on(), true);
  for (const room of ["fakjai", "fortune"]) {
    const r = await s.win.LQAIChat.ask(room, { messages: [{ role: "user", text: "อยากตาย" }, { role: "assistant", text: "ฟังอยู่" }, { role: "user", text: "ok" }] });
    assert.deepEqual({ ...r }, { ok: false, crisis: true, panel: "crisis" }, room);
  }
  const rr = await s.win.LQAIChat.ask("fortune", { messages: [{ role: "user", text: "งาน" }], reading: "I want to kill myself" });
  assert.equal(rr.crisis, true, "the reading is checked too");
  assert.deepEqual(s.doors, []);
  // venting room without the crisis net: nothing sent
  s = sandbox({ LENSIQ_AI_CHAT: true });
  const nn = await s.win.LQAIChat.ask("fakjai", IN);
  assert.deepEqual([nn.ok, nn.reason], [false, "crisis_net_missing"]);
  assert.deepEqual(s.doors, []);
  // unknown room: nothing sent
  // relock4 (S20-A, Fable): the venting room is fail-closed without the module's AI consent gate (window.LQFakjaiAI); from here the
  // sandbox carries a gate that the owner has OPENED (approved consent text + the user's consent), so the send path is reached
  s = sandbox({ LENSIQ_AI_CHAT: true, LQCrisisNet: crisisNet(), LQFakjaiAI: { aiAllowed: () => ({ ok: true, version: "test-approved-v1" }) } });
  const bad = await s.win.LQAIChat.ask("__proto__", IN);
  assert.equal(bad.ok, false);
  assert.deepEqual(s.doors, []);
  // normal text: one LQAI.run with the room's feature and the input unchanged
  s.win._answer = { ok: true, json: { reply: "ฟังดูเหนื่อยมากเลยนะ", exercise: "breathing" }, provider: "anthropic" };
  const ok = await s.win.LQAIChat.ask("fakjai", IN);
  assert.deepEqual({ ...ok }, { ok: true, reply: "ฟังดูเหนื่อยมากเลยนะ", exercise: "breathing" });
  assert.deepEqual(s.doors, ["LQAI.run"]);
  assert.equal(s.win._runArgs[0], "fakjai_chat");
  assert.deepEqual(JSON.parse(JSON.stringify(s.win._runArgs[1])), IN);
  s.win._answer = { ok: true, json: { reply: "ตามตำรา…" } };
  const f = await s.win.LQAIChat.ask("fortune", IN);
  assert.deepEqual([f.ok, f.exercise, s.win._runArgs[0]], [true, null, "fortune_chat"]);
  // the Worker's crisis answer and other fallbacks
  s.win._answer = { fallback: true, reason: "crisis", message: "" };
  assert.deepEqual({ ...(await s.win.LQAIChat.ask("fakjai", IN)) }, { ok: false, crisis: true, panel: "crisis" });
  s.win._answer = { fallback: true, reason: "budget", message: "paused" };
  const b = await s.win.LQAIChat.ask("fakjai", IN);
  assert.deepEqual([b.ok, b.fallback, b.reason], [false, true, "budget"]);
});
