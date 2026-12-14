"use strict";
// tests/unit/hoochat-s29b-1214.test.js — FIXED TEST SET (slot S29b), locked BEFORE the code (evals-locks/hoochat-s29b-1214.sha256).
//  T1 "หุ้นส่วน" (a business partner) is not the stock market: hoochat-topic.js's market words take หุ้น only when not followed by ส่วน,
//     the same exception as hoochat-bank.js rule #7 (หุ้น(?!ส่วน)). Narrow: every other market word, and หุ้น itself, keep routing to
//     the market refusal; the safety routes' order is unchanged. Example texts are SYNTHETIC (written by the builder).
const test = require("node:test");
const assert = require("node:assert/strict");
const { join } = require("node:path");
const ROOT = join(__dirname, "..", "..");
const fresh = rel => { const p = join(ROOT, rel); delete require.cache[require.resolve(p)]; return require(p); };

test("T1 หุ้นส่วน is a business question, หุ้น stays the market refusal", () => {
  const T = fresh("hoochat/hoochat-topic.js");
  for (const q of ["หุ้นส่วนคนนี้ไว้ใจได้ไหม", "ทำธุรกิจกับหุ้นส่วนใหม่ดีไหม", "หุ้น ส่วนนี้ จะโกงเราไหม".replace(/ /g, "")]) {
    assert.notEqual(T.classify(q).kind, "market", q);
  }
  for (const q of ["หุ้นตัวไหนจะขึ้นเดือนนี้", "ควรซื้อหุ้นไหม", "หุ้นส่วนบอกให้ซื้อหุ้นตัวนี้", "คริปโตจะขึ้นไหม", "หวยงวดนี้ออกอะไร", "ลงทุนกองทุนไหนดี"]) {
    assert.equal(T.classify(q).kind, "market", q);
  }
  // crisis and distress keep coming first (order unchanged)
  assert.equal(T.classify("ช่วงนี้เครียดมาก ทุกข์ใจมาก").kind, "distress");
});
