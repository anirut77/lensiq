// tests/unit/beta-s38c-1217.test.js — FIXED TEST SET "beta-s38c-1217" (locked 2026-12-17 BEFORE the code; copies + sha256 in
// ~/LENSIQ-field/evals/beta-s38c-1217/, evals-locks/beta-s38c-1217.sha256). Slot S38c, coordinator follow-up of owner entries
// 158 / 167 (Fable note C): the server's scrubContact (backend/src/beta-feedback.js) also removes phone shapes written in Thai
// digits (๐-๙), alone or mixed with 0-9, with the same separators and length rule as the 0-9 shapes. Nothing that the server
// removed before is kept now; ordinary text, short numbers and years stay.
//   S1 Thai-digit phone shapes (plain, dashed, spaced, +66 style, mixed Thai / 0-9) -> "[removed]"
//   S2 the 0-9 shapes and e-mail shapes are still removed (no loosening)
//   S3 ordinary comments, a year, a short count and a 7-digit-or-shorter run in Thai digits are kept
//   S4 the POST route stores the scrubbed text (no Thai-digit phone shape reaches D1)
// No phone-shaped literal is written in this file: every digit run is built at run time.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { createEnv, req } = require("./backend-d1-shim.js");

const B = "../../backend/src/";
const TH = d => String.fromCharCode(0x0e50 + d);
/** n digits, a fixed non-trivial pattern, as Thai (th) or 0-9 digits */
const run = (n, th, start = 0) => Array.from({ length: n }, (_, i) => (start + i * 7 + 3) % 10).map(d => (th ? TH(d) : String(d))).join("");
const dashed = (th) => run(3, th) + "-" + run(3, th, 3) + "-" + run(4, th, 6);
const spaced = (th) => run(3, th) + " " + run(3, th, 3) + " " + run(4, th, 6);

test("S1 Thai-digit phone shapes are removed (plain, dashed, spaced, +country style, mixed)", async () => {
  const { scrubContact } = await import(B + "beta-feedback.js");
  const mixed = run(3, true) + run(3, false, 3) + run(4, true, 6);
  for (const shape of [run(10, true), dashed(true), spaced(true), "+" + run(2, true) + " " + run(9, true, 2), "(" + run(3, true) + ") " + run(7, true, 3), mixed, run(8, true)]) {
    const out = scrubContact("โทรมาที่ " + shape + " นะคะ");
    assert.equal(out, "โทรมาที่ [removed] นะคะ", JSON.stringify(shape));
    assert.doesNotMatch(out, /[๐-๙]{4}/, "no Thai digit run is left");
  }
});

test("S2 the 0-9 phone shapes and e-mail shapes are still removed", async () => {
  const { scrubContact } = await import(B + "beta-feedback.js");
  for (const shape of [run(10, false), dashed(false), spaced(false), "+" + run(11, false)]) assert.equal(scrubContact("call " + shape), "call [removed]", shape);
  assert.equal(scrubContact("mail a.b@shop.example now"), "mail [removed] now");
});

test("S3 ordinary text, a year, short numbers and short Thai-digit runs are kept", async () => {
  const { scrubContact } = await import(B + "beta-feedback.js");
  for (const keep of ["อยากให้อธิบายเรื่องงานมากขึ้น", "ปี ๒๕๖๙ ดวงดีไหม", "Year 2026, 3 cards", "ได้ " + run(7, true) + " คะแนน", "第" + run(2, true) + "页"]) {
    assert.equal(scrubContact(keep), keep, keep);
  }
});

test("S4 the route stores the scrubbed text: no Thai-digit phone shape reaches D1", async () => {
  const { handle } = await import(B + "index.js");
  const env = createEnv({ BETA_FEEDBACK: "test", PUBLIC_ROUTES: "/v1/beta/feedback" });
  const body = { page: "compat", section: "cpResult", rating: "down", text: "ติดต่อ " + dashed(true) + " ได้เลย", lang: "th", version: "0.10.0-b1", ts: new Date().toISOString() };
  const r = await handle(req("/v1/beta/feedback", { method: "POST", body }), env, {});
  assert.ok(r.status === 200 || r.status === 201, "accepted: " + r.status);
  const rows = (await env.DB.prepare("SELECT text FROM beta_feedback").all()).results;
  assert.equal(rows.length, 1);
  assert.equal(rows[0].text, "ติดต่อ [removed] ได้เลย");
});
