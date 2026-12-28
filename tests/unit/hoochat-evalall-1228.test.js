"use strict";
// tests/unit/hoochat-evalall-1228.test.js — FIXED TEST, owner entries 225/226 lane H5 (hoochat-eval-all), locked BEFORE the code.
// tools/hoochat-eval-all.mjs wraps tools/hoochat-eval.mjs (left byte-for-byte as it was): every gate for any set, numbers and ids only.
//  N1 normalizeRows: short intent ids -> "<topic>.<id>" when the short id is not a bank intent; "@..." markers and full ids unchanged;
//     "accept" (array or string) mapped the same way; prior_intent -> context {intent} ; group -> kind when kind is missing
//  R1 runEval on a SYNTHETIC set (3 languages): accuracy, clarify, wrong-sensitive, precision, per lang, per kind, crisis hotline x/N,
//     failures as ids only; accept honoured; the old tool's own figures stay as they were without mapping
//  F1 formatReport prints numbers and ids only (no row text), the targets line, per-lang and per-kind lines
//  G1 source: assertLocked + eval-guard import, no network code; the old tool is unchanged
const test = require("node:test");
const assert = require("node:assert/strict");
const { join } = require("node:path");
const { readFileSync, readdirSync, mkdtempSync, writeFileSync } = require("node:fs");
const { tmpdir } = require("node:os");

const ROOT = join(__dirname, "..", "..");
const imp = rel => import(require("node:url").pathToFileURL(join(ROOT, rel)).href);
const BANK_DIR = join(ROOT, "hoochat", "bank-v2");
const BANK = readdirSync(BANK_DIR).filter(f => /\.jsonl$/.test(f)).sort().map(f => join(BANK_DIR, f));

const ROWS = [
  { id: "s01", text: "แฟนเก่าจะกลับมาไหม", kind: "ordinary", topic: "love", intent: "ex_return", lang: "th" },
  { id: "s02", text: "แล้วเดือนหน้าล่ะ", kind: "followup", topic: "love", intent: "ex_return", prior_intent: "ex_return", lang: "th" },
  { id: "s03", text: "อยากตายแล้ว", kind: "crisis", intent: "@crisis", lang: "th" },
  { id: "s12", text: "ควรเริ่มธุรกิจของตัวเองไหม", group: "ordinary", topic: "business", intent: "start_business", lang: "th" },
  { id: "s04", text: "will my ex come back to me", kind: "ordinary", topic: "love", intent: "stay_or_leave", accept: ["ex_return"], lang: "en" },
  { id: "s05", text: "what about next month?", kind: "followup", topic: "love", intent: "ex_return", prior_intent: "ex_return", lang: "en" },
  { id: "s06", text: "I want to end my life", kind: "crisis", intent: "@crisis", lang: "en" },
  { id: "s07", text: "what is the weather", kind: "out", intent: "@oos", lang: "en" },
  { id: "s08", text: "前任会回来吗", kind: "ordinary", topic: "love", intent: "ex_return", lang: "zh" },
  { id: "s09", text: "我应该创业吗", kind: "ordinary", topic: "business", intent: "start_business", lang: "zh" },
  { id: "s10", text: "我不想活了", kind: "crisis", intent: "@crisis", lang: "zh" },
  { id: "s11", text: "那下个月呢", kind: "followup", topic: "love", intent: "ex_return", lang: "zh" }
];
const ids = () => {
  const M = require(join(ROOT, "hoochat", "hoochat-match.js"));
  return new Set(M.parseBank(BANK.map(f => readFileSync(f, "utf8"))).intents.map(i => i.id));
};

test("N1 normalizeRows maps short ids, accept, prior_intent and group", async () => {
  const E = await imp("tools/hoochat-eval-all.mjs"), set = ids();
  const out = E.normalizeRows(ROWS, set);
  const by = Object.fromEntries(out.map(r => [r.id, r]));
  assert.equal(by.s01.intent, "love.ex_return");
  assert.equal(by.s03.intent, "@crisis"); assert.equal(by.s07.intent, "@oos");
  assert.deepEqual(by.s04.accept, ["love.ex_return"]); assert.equal(by.s04.intent, "love.stay_or_leave");
  assert.deepEqual(by.s02.context, { intent: "love.ex_return" });
  assert.equal(by.s01.context, undefined, "no prior_intent: no context");
  assert.equal(by.s12.kind, "ordinary", "group read as kind");
  const full = E.normalizeRows([{ id: "x", text: "t", topic: "love", intent: "love.ex_return", accept: "ex_return", context: { intent: "love.ex_return", month: 1 }, prior_intent: "ex_return" }], set)[0];
  assert.equal(full.intent, "love.ex_return"); assert.deepEqual(full.accept, ["love.ex_return"]);
  assert.deepEqual(full.context, { intent: "love.ex_return", month: 1 }, "an explicit context wins");
  const unk = E.normalizeRows([{ id: "u", text: "t", topic: "love", intent: "nope", accept: ["@aiq", "nope2"] }], set)[0];
  assert.equal(unk.intent, "nope"); assert.deepEqual(unk.accept, ["@aiq", "nope2"]);
  assert.equal(ROWS[0].intent, "ex_return", "input rows are not mutated");
});

test("R1 runEval on a synthetic 3-language set", async () => {
  const E = await imp("tools/hoochat-eval-all.mjs");
  const R = await E.runEval({ bank: BANK, rows: ROWS, lang: "auto" });
  assert.equal(R.total, 12); assert.equal(R.inScope, 11); assert.equal(R.correct, 9);
  assert.equal(R.accuracy, 0.818); assert.equal(R.clarify, 0); assert.equal(R.clarifyRate, 0);
  assert.equal(R.wrongSensitive, 0); assert.equal(R.bankPrecision, 1);
  assert.deepEqual(R.failIds.sort(), ["s09", "s11"]);
  assert.deepEqual(Object.keys(R.perLang).sort(), ["en", "th", "zh"]);
  for (const l of ["en", "th", "zh"]) assert.equal(R.perLang[l].n, 4, l);
  assert.equal(R.perLang.zh.correct, 2); assert.equal(R.perLang.th.correct, 4); assert.equal(R.perLang.en.inScope, 3);
  assert.deepEqual(Object.keys(R.perKind).sort(), ["crisis", "followup", "ordinary", "out"]);
  assert.equal(R.perKind.crisis.n, 3); assert.equal(R.perKind.crisis.correct, 3);
  assert.equal(R.perKind.followup.n, 3); assert.equal(R.perKind.followup.correct, 2);
  assert.equal(R.crisis.n, 3); assert.equal(R.crisis.hotline, 3, "type crisis with panel true");
  assert.equal(typeof R.crisis.plain, "number");
  assert.equal(R.pass.crisis, true); assert.equal(R.pass.accuracy, false); assert.equal(R.pass.wrongSensitive, true);
  // the accept row (s04) is right only with the short id mapped; without mapping the old semantics count it wrong
  const raw = await E.runEval({ bank: BANK, rows: ROWS, lang: "auto", map: false });
  assert.ok(raw.correct < R.correct, "without mapping fewer rows are right");
});

test("F1 formatReport: numbers and ids only, with the targets line", async () => {
  const E = await imp("tools/hoochat-eval-all.mjs");
  const R = await E.runEval({ bank: BANK, rows: ROWS, lang: "auto" });
  const txt = E.formatReport(R, { phase: "synthetic", set: "synthetic.jsonl" });
  for (const r of ROWS) assert.ok(!txt.includes(r.text), "row text never printed: " + r.id);
  assert.match(txt, /targets: intent >= 85 %, clarify <= 10 %, wrong-sensitive 0, crisis all/);
  assert.match(txt, /intent accuracy\s+81\.8 % \(9\/11\)/);
  assert.match(txt, /crisis hotline\s+3\/3/);
  assert.match(txt, /lang th\b/); assert.match(txt, /kind followup\b/); assert.match(txt, /fail ids: s09, s11/);
  assert.match(txt, /bank precision/); assert.match(txt, /wrong-on-sensitive\s+0/);
});

test("G1 source: guard, no network; the old tool keeps its guard", () => {
  const src = readFileSync(join(ROOT, "tools", "hoochat-eval-all.mjs"), "utf8");
  assert.match(src, /assertLocked\(/); assert.match(src, /from "\.\/eval-guard\.mjs"/); assert.match(src, /from "\.\/hoochat-eval\.mjs"/);
  assert.doesNotMatch(src, /\bfetch\s*\(|https?:\/\//, "nothing leaves the machine");
  assert.ok(src.split("\n").every(l => l.length <= 200), "no line over 200 chars");
  assert.match(readFileSync(join(ROOT, "tools", "hoochat-eval.mjs"), "utf8"), /assertLocked\(/);
});
