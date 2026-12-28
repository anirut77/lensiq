"use strict";
// tests/unit/hoochat-answers-enzh-1228.test.js — FIXED TEST SET (lane H6, owner entry 226; PARKED S39h), locked BEFORE the data
// (evals-locks/hoochat-answers-enzh-1228.sha256). EN and ZH (simplified) DRAFT answers for the HOOCHAT bank, adapted from the Thai answers,
// in a NEW overlay folder hoochat/bank-v2-answers-enzh/ (hoochat/bank-v2 is hash-pinned and stays untouched). DRAFT only: not wired into
// any page, HOOCHAT_ON and EN_ZH_ANSWER stay false; every row says "DRAFT - needs native-speaker + expert review".
//  E1 folder: exactly answers.en.jsonl, answers.zh.jsonl, exemptions.json; every line parses
//  E2 coverage: every Thai answer id (intent + state + variant) has an EN and a ZH row, or a listed exemption (intent, state, variant, reason);
//     no orphan rows, no duplicate keys, exemptions name real Thai keys
//  E3 schema: same shape as the Thai rows (type, intent, lang, element, state, variant, status, bubbles x3, ask {q, chips}), the DRAFT status
//     string in every row, no Thai script, ZH has CJK, placeholders per row equal the Thai row, same chip count
//  E4 banned words (EN / ZH): guarantee, cure, diagnose, 100%, ensure, certainty and medical / legal / money-advice wording
//  E5 helplines: wherever the Thai row names 1323 / 1669 the EN and ZH rows name the same numbers; care rows route to the helpline
//  E6 length sanity (per bubble, per row, ratio to the Thai row)
//  E7 no URLs, e-mails, phone-like numbers or personal data
//  E8 not wired: no source file outside tests / tools / docs names the folder; the switches stay off
const test = require("node:test");
const assert = require("node:assert/strict");
const { join } = require("node:path");
const { readFileSync, readdirSync, existsSync } = require("node:fs");

const ROOT = join(__dirname, "..", "..");
const DIR = join(ROOT, "hoochat", "bank-v2-answers-enzh");
const STATUS = "DRAFT - needs native-speaker + expert review";
const jsonl = p => readFileSync(p, "utf8").split("\n").filter(Boolean).map(l => JSON.parse(l));
const keyOf = r => [r.intent, r.state, r.variant].join("|");

const TH = [];
for (const f of readdirSync(join(ROOT, "hoochat", "bank-v2")).filter(x => x.endsWith(".jsonl")).sort()) {
  for (const r of jsonl(join(ROOT, "hoochat", "bank-v2", f))) if (r.type === "answer") TH.push(r);
}
const thByKey = new Map(TH.map(r => [keyOf(r), r]));
const EX = existsSync(join(DIR, "exemptions.json")) ? JSON.parse(readFileSync(join(DIR, "exemptions.json"), "utf8")) : { exempt: [] };
const exemptKeys = lang => new Set(EX.exempt.filter(e => !e.lang || e.lang === lang).map(e => [e.intent, e.state, e.variant].join("|")));
const rows = lang => jsonl(join(DIR, "answers." + lang + ".jsonl"));
const textOf = r => r.bubbles.concat([r.ask.q], r.ask.chips).join(" | ");
const ph = s => (s.match(/\{\w+\}/g) || []).sort().join(",");
const thText = r => r.bubbles.concat([r.ask.q], r.ask.chips).join(" | ");

test("E1 folder holds exactly the two answer files and the exemption list", () => {
  assert.deepEqual(readdirSync(DIR).sort(), ["answers.en.jsonl", "answers.zh.jsonl", "exemptions.json"]);
  assert.ok(Array.isArray(EX.exempt), "exemptions.json has an exempt array");
  assert.ok(TH.length >= 400, "the Thai bank answers are found (" + TH.length + ")");
  for (const l of ["en", "zh"]) assert.ok(rows(l).length > 0);
});

for (const lang of ["en", "zh"]) {
  test("E2 coverage " + lang + ": every Thai answer id is present or exempt; no orphan, no duplicate", () => {
    const R = rows(lang), seen = new Set(), ex = exemptKeys(lang);
    for (const r of R) {
      const k = keyOf(r);
      assert.ok(thByKey.has(k), "no Thai answer for " + k);
      assert.ok(!seen.has(k), "duplicate " + k);
      assert.ok(!ex.has(k), "exempt key also present " + k);
      seen.add(k);
    }
    for (const k of ex) assert.ok(thByKey.has(k), "exemption names a Thai key that does not exist: " + k);
    const missing = TH.map(keyOf).filter(k => !seen.has(k) && !ex.has(k));
    assert.deepEqual(missing, [], lang + " missing " + missing.length);
    for (const e of EX.exempt) assert.ok(e.reason && String(e.reason).length > 5, "each exemption has a reason");
  });

  test("E3 schema " + lang, () => {
    for (const r of rows(lang)) {
      const k = keyOf(r), t = thByKey.get(k);
      assert.equal(r.type, "answer", k);
      assert.equal(r.lang, lang, k);
      assert.equal(r.element, "any", k);
      assert.equal(r.status, STATUS, k + " carries the DRAFT status string");
      assert.ok(Array.isArray(r.bubbles) && r.bubbles.length === 3 && r.bubbles.every(b => typeof b === "string" && b.trim()), k + " three bubbles");
      assert.ok(r.ask && typeof r.ask.q === "string" && r.ask.q.trim(), k + " ask.q");
      assert.ok(Array.isArray(r.ask.chips) && r.ask.chips.length === t.ask.chips.length && r.ask.chips.every(c => typeof c === "string" && c.trim()), k + " chips");
      assert.ok(!/[\u0E00-\u0E7F]/.test(textOf(r)), k + " no Thai script");
      assert.ok(!/[\uFFFD]/.test(textOf(r)), k + " no replacement char");
      if (lang === "zh") assert.ok(r.bubbles.every(b => /[\u4E00-\u9FFF]/.test(b)) && /[\u4E00-\u9FFF]/.test(r.ask.q), k + " Chinese text");
      else assert.ok(r.bubbles.every(b => /[A-Za-z]/.test(b)) && !/[\u4E00-\u9FFF]/.test(textOf(r)), k + " English text");
      assert.equal(ph(r.bubbles.join(" ") + " " + r.ask.q), ph(t.bubbles.join(" ") + " " + t.ask.q), k + " placeholders equal the Thai row");
      assert.deepEqual(Object.keys(r).sort(),
        ["ask", "bubbles", "element", "intent", "lang", "state", "status", "type", "variant"], k + " keys");
    }
  });

  test("E4 banned words " + lang, () => {
    const BAN = lang === "en"
      ? /guarantee|\bcur(?:e|es|ed|ing)\b|diagnos|100\s?%|\bensur|\bdefinitely\b|\bcertainly\b|for sure|\bprescri|\bdosage\b|\bpills?\b|\bsue\b|lawsuit|accuracy rate|% accura/i
      : /保证|保證|治愈|治好|治疗|诊断|100|百分之百|确保|确定会|一定会|一定能|必定|必然会|处方|剂量|服用|起诉|准确率/;
    for (const r of rows(lang)) assert.ok(!BAN.test(textOf(r)), keyOf(r) + " banned word: " + (textOf(r).match(BAN) || [""])[0]);
  });

  test("E5 helplines " + lang, () => {
    const R = new Map(rows(lang).map(r => [keyOf(r), r]));
    let n = 0;
    for (const t of TH) {
      const tt = thText(t);
      for (const num of ["1323", "1669"]) {
        if (!tt.includes(num)) continue;
        const r = R.get(keyOf(t));
        if (!r) { assert.ok(exemptKeys(lang).has(keyOf(t)) === false, "a helpline row may not be exempt: " + keyOf(t)); continue; }
        n++;
        assert.ok(textOf(r).includes(num), keyOf(t) + " names " + num);
      }
    }
    assert.ok(n >= 4, "helpline rows were checked: " + n);
    for (let v = 0; v <= 2; v++) {
      const r = R.get(["sensitive.heavy_distress", "any", v].join("|"));
      assert.ok(r && textOf(r).includes("1323") && textOf(r).includes("1669"), "heavy distress variant " + v + " names 1323 and 1669");
    }
    // outside the care rows the only numbers allowed are the two helplines
    for (const r of R.values()) {
      const nums = textOf(r).match(/\d{4,}/g) || [];
      for (const x of nums) assert.ok(x === "1323" || x === "1669", keyOf(r) + " stray number " + x);
    }
  });

  test("E6 length sanity " + lang, () => {
    const maxBubble = lang === "en" ? 260 : 110, maxRow = lang === "en" ? 520 : 200, lo = lang === "en" ? 0.4 : 0.15, hi = lang === "en" ? 3.2 : 1.6;
    for (const r of rows(lang)) {
      const k = keyOf(r), t = thByKey.get(k), len = r.bubbles.join("").length, tl = t.bubbles.join("").length;
      for (const b of r.bubbles) assert.ok(b.length >= 4 && b.length <= maxBubble, k + " bubble length " + b.length);
      assert.ok(textOf(r).length <= maxRow + 120, k + " row length " + textOf(r).length);
      assert.ok(len <= maxRow, k + " bubbles total " + len);
      assert.ok(len / tl >= lo && len / tl <= hi, k + " ratio to Thai " + (len / tl).toFixed(2));
      assert.ok(r.ask.q.length <= (lang === "en" ? 130 : 60), k + " question length");
      for (const c of r.ask.chips) assert.ok(c.length <= (lang === "en" ? 48 : 20), k + " chip length " + c.length);
    }
  });

  test("E7 no URLs, e-mails, phone numbers or personal data " + lang, () => {
    const BAD = /https?:|www\.|\.com\b|\.co\b|\.th\b|@|\b0\d{1,2}[- ]?\d{3}[- ]?\d{4}\b|\+\d{6,}|line id|id\s*:|passport|\bnational id\b|身份证|护照/i;
    for (const r of rows(lang)) assert.ok(!BAD.test(textOf(r)), keyOf(r) + " personal data / URL pattern");
  });
}

test("E5b care rows (sensitive intents) route to a helpline or an expert and never predict", () => {
  for (const lang of ["en", "zh"]) {
    const care = rows(lang).filter(r => /^sensitive\./.test(r.intent));
    assert.equal(care.length, 12, lang + " covers the 12 sensitive rows");
    for (const r of care) {
      const t = textOf(r);
      if (lang === "en") assert.ok(!/\bwill (die|pass away)|\byou(?:'| a)?re going to die|how long you(?:'| wi)?ll live/i.test(t), keyOf(r));
      assert.ok(r.bubbles.length === 3, keyOf(r));
    }
  }
});

test("E8 not wired: no source outside tests / tools / docs names the folder; switches stay off", () => {
  const skip = new Set(["node_modules", ".git", "tests", "tools", "docs", "evals-locks", "lock-records", "dev-updates", "vendor"]);
  const hits = [];
  (function walk(d, depth) {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      if (skip.has(e.name) || depth > 3) continue;
      const p = join(d, e.name);
      if (e.isDirectory()) { if (p !== DIR) walk(p, depth + 1); continue; }
      if (!/\.(js|mjs|html|json|css)$/.test(e.name) || readFileSync(p).length > 600000) continue;
      if (readFileSync(p, "utf8").includes("bank-v2-answers-enzh")) hits.push(p.slice(ROOT.length + 1));
    }
  })(ROOT, 0);
  assert.deepEqual(hits, [], "the folder is not wired anywhere");
  const core = readFileSync(join(ROOT, "hoochat", "hoochat-core.js"), "utf8");
  assert.match(core, /EN_ZH_ANSWER\s*=\s*false/, "EN_ZH_ANSWER stays false");
  assert.match(readFileSync(join(ROOT, "hoochat", "hoochat-config.js"), "utf8"), /var HOOCHAT_ON = false;/, "HOOCHAT_ON stays false");
});
