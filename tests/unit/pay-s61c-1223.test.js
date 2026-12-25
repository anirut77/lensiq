"use strict";
// tests/unit/pay-s61c-1223.test.js — FIXED TEST SET, slot S61c (owner entry 202): the owner chose that a customer SLIP UPLOAD unlocks
// (honour-based for now; the owner accepts the risk). Written and locked (evals-locks/pay-s61c-1223.sha256) BEFORE the code change.
// Still behind LENSIQ_PAY_ON (false in the shipped config); the slip is kept only as a 16-character hash on this device; nothing
// leaves the device; no provider call. Prices, the PromptPay ID, the staff PIN and the switch stay owner-only placeholders.
//   C1 config: LENSIQ_PAY_ON still false, placeholders unchanged; LENSIQ_PAY_SLIP_UNLOCK true by default (entry 202), only an explicit
//      false turns the slip path off (reversible without a code change)
//   C2 slip unlock: slipUnlock(id, sha256hex) -> "ok", the reading is unlocked, methodOf = "slip"; storage keeps only 16-hex flags
//      (never the full hash, never file bytes) in lq-pay-unlock and lq-pay-used, no other key
//   C3 one slip, one unlock on this device: the same slip again (another reading, or after expiry) -> "used", nothing unlocked;
//      unlock(id, "slip") needs a valid hash; a bad hash -> "bad"
//   C4 slip path switched off (LENSIQ_PAY_SLIP_UNLOCK false): slipUnlock -> "off", unlock(id, "slip") false; staff still works
//   C5 pay switch OFF: slipUnlock -> "off", nothing written; the page-level API (Node: no globals) is OFF
//   C6 storage edge cases: used list capped at 200 newest, corrupt used list = empty, blocked storage -> "fail"
//   C7 source: no network API / URL in the pay JS; pay/index.html ?v= above 1 for the three pay scripts; new TEXT keys in TH / EN / ZH
//   C8 docs: CONFIG-NOTES records entry 202 and LENSIQ_PAY_SLIP_UNLOCK; docs/PAY-SLIP-VERIFY-DESIGN.md (future automatic check)
//      names no provider, no URL, and says nothing is sent until the owner picks a provider
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const crypto = require("node:crypto");
const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const PAY = () => require("../../lensiq-pay.js");
const H = s => crypto.createHash("sha256").update(String(s)).digest("hex");

function memStore() {
  const m = new Map();
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); }, _m: m };
}
function runConfig(pre) {
  const win = Object.assign({}, pre || {});
  vm.runInNewContext(read("lensiq-pay-config.js"), { window: win });
  return win;
}
const T0 = 1_000_000_000_000;

test("C1 config: switch still OFF, placeholders unchanged, slip unlock on by default (entry 202), only explicit false turns it off", () => {
  const w = runConfig();
  assert.equal(w.LENSIQ_PAY_ON, false);
  assert.equal(w.LENSIQ_PROMPTPAY_ID, "PROMPTPAY_ID_PLACEHOLDER");
  assert.equal(w.LENSIQ_STAFF_PIN, "STAFF_PIN_PLACEHOLDER");
  for (const k of ["full", "single-topic", "bundle-3", "couple", "tourist", "year", "plus"]) assert.equal(w.LENSIQ_PRICES[k], null, k); // relock (owner entry 214)
  assert.equal(w.LENSIQ_PAY_SLIP_UNLOCK, true);
  assert.equal(runConfig({ LENSIQ_PAY_SLIP_UNLOCK: false }).LENSIQ_PAY_SLIP_UNLOCK, false);
  for (const v of [true, undefined, null, 0, "false", "no"]) assert.equal(runConfig({ LENSIQ_PAY_SLIP_UNLOCK: v }).LENSIQ_PAY_SLIP_UNLOCK, true, String(v));
  const P = PAY();
  assert.equal(P.slipUnlockOn({}), true);
  assert.equal(P.slipUnlockOn({ LENSIQ_PAY_SLIP_UNLOCK: false }), false);
  assert.equal(P.slipUnlockOn({ LENSIQ_PAY_SLIP_UNLOCK: "false" }), true);
  assert.equal(P.slipUnlockOn(null), false, "no window: nothing unlocks");
});

test("C2 slip unlock: ok, unlocked, method slip; only 16-hex flags stored, no full hash, no other key", () => {
  const P = PAY(); const st = memStore();
  const S = P.makeStore({ storage: st, now: () => T0, hours: 2, on: () => true });
  const h = H("slip-A");
  assert.equal(S.slipUnlock("full", h), "ok");
  assert.equal(S.isUnlocked("full"), true);
  assert.equal(S.methodOf("full"), "slip");
  assert.equal(S.methodOf("group"), null);
  assert.equal(S.isUnlocked("group"), false, "per reading");
  assert.deepEqual([...st._m.keys()].sort(), ["lq-pay-unlock", "lq-pay-used"]);
  const tok = JSON.parse(st.getItem("lq-pay-unlock"));
  assert.equal(tok.full.m, "slip"); assert.equal(tok.full.h, h.slice(0, 16));
  const used = JSON.parse(st.getItem("lq-pay-used"));
  assert.ok(Array.isArray(used)); assert.deepEqual(used, [h.slice(0, 16)]);
  for (const v of st._m.values()) { assert.ok(!v.includes(h), "full hash never stored"); assert.ok(!/[0-9a-f]{17,}/i.test(v), "no hex run longer than 16"); }
  assert.equal(S.expiresAt("full"), T0 + 2 * 3600 * 1000);
  // upper-case hex is accepted and stored lower-case
  const st2 = memStore(); const S2 = P.makeStore({ storage: st2, now: () => T0, on: () => true });
  assert.equal(S2.slipUnlock("plus", H("slip-U").toUpperCase()), "ok");
  assert.equal(JSON.parse(st2.getItem("lq-pay-unlock")).plus.h, H("slip-U").slice(0, 16));
  // staff unlock still writes no used-slip entry
  const st3 = memStore(); const S3 = P.makeStore({ storage: st3, now: () => T0, on: () => true });
  assert.equal(S3.unlock("year", "staff"), true); assert.equal(S3.methodOf("year"), "staff"); assert.equal(st3.getItem("lq-pay-used"), null);
});

test("C3 one slip, one unlock on this device: reuse -> used; slip unlock needs a valid hash", () => {
  const P = PAY(); let t = T0; const st = memStore();
  const S = P.makeStore({ storage: st, now: () => t, hours: 1, on: () => true });
  const a = H("slip-A"), b = H("slip-B");
  assert.equal(S.slipUnlock("full", a), "ok");
  assert.equal(S.slipUnlock("group", a), "used"); assert.equal(S.isUnlocked("group"), false);
  assert.equal(S.unlock("group", "slip", { slipHash: a }), false, "the boolean API refuses a used slip too");
  assert.equal(S.isUnlocked("group"), false);
  assert.equal(S.slipUnlock("group", b), "ok"); assert.equal(S.isUnlocked("group"), true);
  t += 2 * 3600 * 1000; // both expired
  assert.equal(S.isUnlocked("full"), false);
  assert.equal(S.slipUnlock("full", a), "used", "still used after the unlock expired");
  assert.equal(S.slipUnlock("full", a.slice(0, 16) + "f".repeat(48)), "used", "same 16-character flag = same slip");
  for (const bad of [undefined, null, "", "xyz", "ab".repeat(7), "g".repeat(64), 123, {}]) {
    assert.equal(S.slipUnlock("year", bad), "bad", String(bad));
    assert.equal(S.unlock("year", "slip", { slipHash: bad }), false, String(bad));
  }
  assert.equal(S.unlock("year", "slip"), false, "slip without a hash does not unlock");
  assert.equal(S.isUnlocked("year"), false);
  for (const id of ["", "a b", null, "../x"]) assert.equal(S.slipUnlock(id, H("slip-C")), "bad", String(id));
  // a refused id does not burn the slip
  assert.equal(S.slipUnlock("year", H("slip-C")), "ok");
  // revoke does not make a slip reusable
  assert.equal(S.revoke("year"), true);
  assert.equal(S.slipUnlock("year", H("slip-C")), "used");
});

test("C4 slip path off: slipUnlock -> off, unlock slip false, staff still unlocks", () => {
  const P = PAY(); const st = memStore();
  const S = P.makeStore({ storage: st, now: () => T0, on: () => true, slip: () => false });
  assert.equal(S.slipUnlock("full", H("slip-A")), "off");
  assert.equal(S.unlock("full", "slip", { slipHash: H("slip-A") }), false);
  assert.equal(st._m.size, 0, "nothing written");
  assert.equal(S.unlock("full", "staff"), true); assert.equal(S.isUnlocked("full"), true);
  // turning the slip path back on: the earlier refused slip was never recorded
  const S2 = P.makeStore({ storage: st, now: () => T0, on: () => true, slip: () => true });
  assert.equal(S2.slipUnlock("group", H("slip-A")), "ok");
});

test("C5 pay switch OFF: slipUnlock -> off, nothing written; page-level API is OFF in Node", () => {
  const P = PAY(); const st = memStore();
  const OFF = P.makeStore({ storage: st, now: () => T0, on: () => false });
  assert.equal(OFF.slipUnlock("full", H("slip-A")), "off");
  assert.equal(OFF.methodOf("full"), null);
  assert.equal(st._m.size, 0);
  assert.equal(P.unlock("full", "slip", { slipHash: H("slip-A") }), false);
  assert.equal(typeof P.slipUnlock, "function");
  assert.equal(P.slipUnlock("full", H("slip-A")), "off");
  assert.equal(P.isUnlocked("full"), false);
});

test("C6 storage edges: used list capped at 200 newest, corrupt list = empty, blocked storage -> fail", () => {
  const P = PAY(); const st = memStore();
  const S = P.makeStore({ storage: st, now: () => T0, hours: 1, on: () => true });
  for (let i = 0; i < 205; i++) assert.equal(S.slipUnlock("r" + i, H("s" + i)), "ok", "slip " + i);
  const used = JSON.parse(st.getItem("lq-pay-used"));
  assert.equal(used.length, 200);
  assert.equal(used[used.length - 1], H("s204").slice(0, 16), "newest kept");
  assert.ok(!used.includes(H("s0").slice(0, 16)), "oldest dropped");
  for (const u of used) assert.match(u, /^[0-9a-f]{16}$/);
  st.setItem("lq-pay-used", "{broken");
  assert.equal(S.slipUnlock("x1", H("t1")), "ok", "corrupt list = empty");
  assert.deepEqual(JSON.parse(st.getItem("lq-pay-used")), [H("t1").slice(0, 16)]);
  st.setItem("lq-pay-used", JSON.stringify(["nothex", 5, H("t2").slice(0, 16)]));
  assert.equal(S.slipUnlock("x2", H("t2")), "used", "valid flags inside a messy list still count");
  const blocked = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); }, removeItem() { throw new Error("blocked"); } };
  const B = P.makeStore({ storage: blocked, now: () => T0, on: () => true });
  assert.equal(B.slipUnlock("full", H("slip-A")), "fail");
  assert.equal(P.makeStore({ storage: null, now: () => T0, on: () => true }).slipUnlock("full", H("slip-A")), "fail");
});

test("C7 source: nothing leaves the device; ?v= bumped for the pay scripts; new texts in TH / EN / ZH", () => {
  for (const f of ["lensiq-pay.js", "lensiq-pay-config.js", "pay.js"]) {
    const s = read(f).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    for (const re of [/\bfetch\s*\(/, /XMLHttpRequest/, /sendBeacon/, /WebSocket/, /EventSource/, /importScripts/, /https?:\/\//, /\bnew Image\b/, /FormData/, /\.src\s*=/])
      assert.ok(!re.test(s), f + " must not match " + re);
    assert.ok(!/\b0[689]\d{8}\b/.test(read(f)) && !/\b\d{13}\b/.test(read(f)), f + ": no phone / ID shaped digits");
  }
  const html = read("pay/index.html");
  for (const f of ["lensiq-pay-config.js", "lensiq-pay.js", "pay.js"]) {
    const m = new RegExp("\\.\\./" + f.replace(/\./g, "\\.") + "\\?v=(\\d+)").exec(html);
    assert.ok(m, f + " has a ?v= pin"); assert.ok(+m[1] >= 2, f + " ?v= bumped above 1 (got " + (m && m[1]) + ")");
  }
  const P = PAY();
  for (const k of ["slipUsed", "slipDone", "noPath"]) {
    for (const l of ["th", "en", "zh"]) assert.ok(typeof P.TEXT[l][k] === "string" && P.TEXT[l][k].length > 5, l + "." + k);
    assert.ok(/[\u0E00-\u0E7F]/.test(P.TEXT.th[k]), "Thai text stays Thai: " + k);
    assert.ok(!/[\u0E00-\u0E7F]/.test(P.TEXT.en[k] + P.TEXT.zh[k]), "no Thai in en / zh: " + k);
  }
  // the slip-done note is honest: it says the money was not checked
  assert.match(P.TEXT.en.slipDone, /not (been )?checked|does not check|not verified/i);
  const js = read("lensiq-pay.js") + read("pay.js");
  assert.ok(!/guarantee|รับประกัน|保证/i.test(js), "no guarantee wording");
});

test("C8 docs: CONFIG-NOTES records entry 202; the slip-check design note names no provider and sends nothing", () => {
  const notes = read("docs/CONFIG-NOTES.md");
  for (const w of ["LENSIQ_PAY_SLIP_UNLOCK", "entry 202", "lq-pay-used", "PAY-SLIP-VERIFY-DESIGN.md"]) assert.ok(notes.includes(w), "CONFIG-NOTES mentions " + w);
  const d = read("docs/PAY-SLIP-VERIFY-DESIGN.md");
  assert.ok(d.length > 1500, "design note has substance");
  assert.ok(!/https?:\/\/|www\./i.test(d), "no URL");
  assert.match(d, /no provider/i);
  assert.match(d, /owner/i);
  assert.match(d, /nothing is sent/i);
  assert.match(d, /LENSIQ_PAY_ON/);
  // no slip-check / payment vendor named (case-insensitive word match)
  const vendors = ["slipok", "easyslip", "slip2go", "rdcw", "openslipverify", "omise", "opn", "2c2p", "stripe", "gbprime", "gb prime", "ksher",
    "paysolutions", "chillpay", "beam", "xendit", "kbank", "kasikorn", "scb", "krungthai", "bualuang", "krungsri", "ttb", "gsb", "truemoney", "rabbit line pay"];
  for (const v of vendors) assert.ok(!new RegExp("\\b" + v + "\\b", "i").test(d), "design note names " + v);
  assert.ok(!/\b0[689]\d{8}\b/.test(d) && !/\b\d{13}\b/.test(d), "no phone / ID shaped digits");
});
