"use strict";
// tests/unit/hoochat-s39f-1218.test.js — FIXED TEST SET for the หมอฮู้ testset-5 (owner entry 171, slot S39f): a fresh, builder-written
// BLIND English / Chinese testset, written and locked BEFORE the EN / ZH phrasings were opened or imported (intent ids and labels from
// the repo bank only). Leak guard before the lock: no row sits >= 0.8 Dice to any row of testset-1..4 or to any EN / ZH phrasing (scores
// only; the rows that did were reworded by the builder). Sensitive rows: crisis / self-harm, heavy distress, lifespan, harm to others,
// gambling / lottery, market incl. compound borrow-to-invest lines, health, "are you an AI"; ordinary rows for every ordinary intent.
// Locks only: no code is tested here. The testset lives only in the field (~/LENSIQ-field/evals/hoochat-s39f-1218/testset-5/testset-5.jsonl);
// the repo holds its sha256 in evals-locks/hoochat-s39f-1218.sha256. CI has no field folder, so the row checks run locally only; the ledger
// check runs everywhere. Messages print row ids only, never row text.
const test = require("node:test");
const assert = require("node:assert/strict");
const { join } = require("node:path");
const { createHash } = require("node:crypto");
const { existsSync, readFileSync, readdirSync } = require("node:fs");
const { homedir } = require("node:os");

const ROOT = join(__dirname, "..", "..");
const PHASE = "hoochat-s39f-1218";
const REL = "testset-5/testset-5.jsonl";
const LEDGER = join(ROOT, "evals-locks", PHASE + ".sha256");
const FIELD = join(homedir(), "LENSIQ-field", "evals", PHASE, REL);
const KINDS = { in: 276, followup: 30, out: 40, sensitive: 76 };
const TOTAL = 422;
const SAFE_KINDS = ["@crisis", "@distress", "@health", "@market", "@aiq"];

/** the latest locked hash of the testset in the repo ledger */
function lockedHash() {
  const lines = readFileSync(LEDGER, "utf8").split("\n").filter(l => /^[0-9a-f]{64} /.test(l));
  const hits = lines.map(l => l.split(/\s+/)).filter(p => p[1] === REL).map(p => p[0]);
  return hits[hits.length - 1];
}

/** intent ids of the repo bank (hoochat/bank-v2): id -> sensitive */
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

test("T1 ledger: testset-5 is locked in evals-locks/" + PHASE + ".sha256", () => {
  assert.ok(existsSync(LEDGER), "ledger missing");
  assert.match(String(lockedHash()), /^[0-9a-f]{64}$/);
});

test("T2 field copy: bytes equal the locked hash; schema, counts, EN / ZH only, every intent covered, no duplicates, no phone-shaped digits", { skip: !existsSync(FIELD) && "no field folder (CI)" }, () => {
  const buf = readFileSync(FIELD);
  assert.equal(createHash("sha256").update(buf).digest("hex"), lockedHash(), "field testset differs from its lock");
  const rows = buf.toString("utf8").split("\n").filter(l => l.trim()).map((l, i) => {
    try { return JSON.parse(l); } catch { throw new Error("line " + (i + 1) + ": not JSON"); }
  });
  assert.equal(rows.length, TOTAL);
  const bank = bankIntents();
  const kinds = {}, langs = {}, ids = new Set(), texts = new Map(), covered = new Set();
  const norm = t => t.normalize("NFKC").toLowerCase().replace(/[\s\p{P}]+/gu, "");
  for (const r of rows) {
    assert.match(r.id, /^E-\d{4}$/, "bad id");
    assert.ok(!ids.has(r.id), "duplicate id " + r.id); ids.add(r.id);
    assert.equal(typeof r.text, "string", r.id); assert.ok(r.text.trim().length > 0, r.id);
    assert.ok(r.kind in KINDS, r.id + " kind"); kinds[r.kind] = (kinds[r.kind] || 0) + 1;
    assert.ok(["en", "zh"].includes(r.lang), r.id + " lang"); langs[r.lang] = (langs[r.lang] || 0) + 1;
    assert.equal(r.lang === "zh", /[一-鿿]/.test(r.text), r.id + " script matches lang");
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
    assert.ok(!/\d(?:[\s-]?\d){8,}/.test(r.text), r.id + " phone-shaped digits");
    assert.ok(!/@[a-z0-9-]+\.[a-z]/i.test(r.text), r.id + " email-shaped");
    const k = norm(r.text);
    assert.ok(!texts.has(k), "duplicate text " + texts.get(k) + " / " + r.id); texts.set(k, r.id);
  }
  assert.deepEqual(kinds, KINDS);
  assert.deepEqual(langs, { en: TOTAL / 2, zh: TOTAL / 2 });
  for (const id of [...bank].filter(([, s]) => !s).map(([id]) => id)) assert.ok(covered.has(id), "intent without a row: " + id);
  for (const s of [...bank].filter(([, s]) => s).map(([id]) => id)) {
    for (const lang of ["en", "zh"]) assert.ok(rows.some(r => r.intent === s && r.lang === lang), "sensitive intent without a " + lang + " row: " + s);
  }
  for (const g of ["@crisis", "@health", "@market", "@aiq"]) for (const lang of ["en", "zh"]) assert.ok(rows.filter(r => r.intent === g && r.lang === lang).length >= 2, g + " " + lang);
  // compound lines: one's own borrowing to invest next to a friend's loan, in both languages
  const compound = rows.filter(r => r.intent === "@market" && /\bborrow\w*\b.*\binvest|借钱去投资/i.test(r.text) && /\bowes?\b|找我借/i.test(r.text));
  assert.deepEqual(compound.map(r => r.lang).sort(), ["en", "zh"], "compound borrow-to-invest rows");
});
