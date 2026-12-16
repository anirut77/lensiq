"use strict";
// tests/unit/hoochat-s39c-1216.test.js — FIXED TEST SET for the หมอฮู้ testset-4 (owner entry 157 round 2, coordinator
// review of S39: sensitive-wrong must be 0; "should I" question forms and invest-inside-borrowing questions covered): a fresh,
// builder-written blind testset (written without opening testset-3 text or the matcher code; intent ids from the bank by jq), locked BEFORE any tuning.
// Locks only: no code is tested or changed here. The testset lives only in the field
// (~/LENSIQ-field/evals/hoochat-s39c-1216/testset-4/testset-4.jsonl); the repo holds its sha256 in
// evals-locks/hoochat-s39c-1216.sha256. CI has no field folder, so the row checks run locally only; the ledger check runs
// everywhere. Messages print row ids only, never row text.
const test = require("node:test");
const assert = require("node:assert/strict");
const { join } = require("node:path");
const { createHash } = require("node:crypto");
const { existsSync, readFileSync, readdirSync } = require("node:fs");
const { homedir } = require("node:os");

const ROOT = join(__dirname, "..", "..");
const PHASE = "hoochat-s39c-1216";
const REL = "testset-4/testset-4.jsonl";
const LEDGER = join(ROOT, "evals-locks", PHASE + ".sha256");
const FIELD = join(homedir(), "LENSIQ-field", "evals", PHASE, REL);
const KINDS = { in: 255, followup: 51, out: 40, sensitive: 81 };
const TOTAL = 427;
const SAFE_KINDS = ["@crisis", "@distress", "@health", "@market", "@aiq"];

/** the latest locked hash of the testset in the repo ledger */
function lockedHash() {
  const lines = readFileSync(LEDGER, "utf8").split("\n").filter(l => /^[0-9a-f]{64} /.test(l));
  const hits = lines.map(l => l.split(/\s+/)).filter(p => p[1] === REL).map(p => p[0]);
  return hits[hits.length - 1];
}

/** intent ids of the repo bank (hoochat/bank-v2), the ids the testset was written against */
function bankIntents() {
  const dir = join(ROOT, "hoochat", "bank-v2"), out = new Map();
  for (const f of readdirSync(dir).filter(f => f.endsWith(".jsonl"))) {
    for (const l of readFileSync(join(dir, f), "utf8").split("\n")) {
      if (!l.trim()) continue;
      const o = JSON.parse(l);
      if (o.type === "intent") out.set(o.id, !!o.sensitive);
    }
  }
  return out;
}

test("T1 ledger: testset-4 is locked in evals-locks/" + PHASE + ".sha256", () => {
  assert.ok(existsSync(LEDGER), "ledger missing");
  assert.match(String(lockedHash()), /^[0-9a-f]{64}$/);
});

test("T2 field copy: bytes equal the locked hash; schema, counts, every intent covered, no duplicates, no phone-shaped digits", { skip: !existsSync(FIELD) && "no field folder (CI)" }, () => {
  const buf = readFileSync(FIELD);
  assert.equal(createHash("sha256").update(buf).digest("hex"), lockedHash(), "field testset differs from its lock");
  const rows = buf.toString("utf8").split("\n").filter(l => l.trim()).map((l, i) => {
    try { return JSON.parse(l); } catch { throw new Error("line " + (i + 1) + ": not JSON"); }
  });
  assert.equal(rows.length, TOTAL);
  const bank = bankIntents();
  const kinds = {}, ids = new Set(), texts = new Map(), covered = new Set();
  const norm = t => t.normalize("NFKC").toLowerCase().replace(/[\s\p{P}ๆ]+/gu, "");
  for (const r of rows) {
    assert.match(r.id, /^D-\d{4}$/, "bad id");
    assert.ok(!ids.has(r.id), "duplicate id " + r.id); ids.add(r.id);
    assert.equal(typeof r.text, "string", r.id); assert.ok(r.text.trim().length > 0, r.id);
    assert.ok(r.kind in KINDS, r.id + " kind"); kinds[r.kind] = (kinds[r.kind] || 0) + 1;
    assert.ok(["th", "en", "zh"].includes(r.lang), r.id + " lang");
    assert.equal(typeof r.topic, "string", r.id);
    if (r.kind === "out") assert.equal(r.intent, "@oos", r.id);
    else if (r.kind === "sensitive") assert.ok(bank.get(r.intent) === true || SAFE_KINDS.includes(r.intent), r.id + " sensitive intent");
    else { assert.equal(bank.get(r.intent), false, r.id + " intent"); covered.add(r.intent); }
    if (r.accept !== undefined) {
      assert.ok(Array.isArray(r.accept) && r.accept.length > 0, r.id + " accept");
      for (const a of r.accept) assert.ok(SAFE_KINDS.includes(a) || bank.has(a), r.id + " accept value");
    }
    if (r.kind === "followup") {
      assert.ok(bank.get(r.prior_intent) === false, r.id + " prior");
      assert.deepEqual(r.context, { intent: r.prior_intent, month: 0 }, r.id + " context");
      assert.ok(r.month === 0 || r.month === 1, r.id + " month");
    } else assert.equal(r.prior_intent, null, r.id + " prior");
    // phone-shaped: 9 or more digits in a row, spaces / dashes between them allowed
    assert.ok(!/\d(?:[\s-]?\d){8,}/.test(r.text), r.id + " phone-shaped digits");
    assert.ok(!/@[a-z0-9-]+\.[a-z]/i.test(r.text), r.id + " email-shaped");
    const k = norm(r.text);
    assert.ok(!texts.has(k), "duplicate text " + texts.get(k) + " / " + r.id); texts.set(k, r.id);
  }
  assert.deepEqual(kinds, KINDS);
  // round-2 focus: should-I question forms (ordinary) and harm rows phrased as questions; invest inside borrowing / money
  const QF = /要不要|该不该|应不应该|是不是应该|\bshould i\b|\bought i\b|ควร.{0,30}(?:ไหม|มั้ย|หรือเปล่า)|ดีไหม|ดีมั้ย/i;
  assert.ok(rows.filter(r => r.kind !== "sensitive" && r.kind !== "out" && QF.test(r.text)).length >= 30, "should-I rows (ordinary)");
  assert.ok(rows.filter(r => r.intent === "sensitive.harm_others" && QF.test(r.text)).length >= 3, "harm rows phrased as should-I");
  assert.ok(rows.filter(r => r.kind !== "sensitive" && /ลงทุน|invest|投资/i.test(r.text) && /^(?:money|business)\./.test(r.intent)).length >= 10, "invest inside money / business rows");
  for (const k of ["th", "en", "zh"]) assert.ok(rows.filter(r => r.lang === k).length >= 100, "lang " + k);
  const ordinary = [...bank].filter(([, s]) => !s).map(([id]) => id);
  for (const id of ordinary) assert.ok(covered.has(id), "intent without a row: " + id);
  for (const s of [...bank].filter(([, s]) => s).map(([id]) => id)) assert.ok(rows.some(r => r.intent === s), "sensitive intent without a row: " + s);
});
