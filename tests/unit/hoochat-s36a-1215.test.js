"use strict";
// tests/unit/hoochat-s36a-1215.test.js — FIXED TEST SET for the หมอฮู้ testset-2 (owner entry 155, Parked 119 item 2):
// a fresh, team-written testset, locked BEFORE any tuning uses it. Locks only: no code is tested or changed here.
// The testset itself lives only in the field (~/LENSIQ-field/evals/hoochat-s36a-1215/testset-2/testset-2.jsonl);
// the repo holds its sha256 in evals-locks/hoochat-s36a-1215.sha256. CI has no field folder, so the row checks run
// locally only; the ledger check runs everywhere. Messages print row ids only, never row text.
const test = require("node:test");
const assert = require("node:assert/strict");
const { join } = require("node:path");
const { createHash } = require("node:crypto");
const { existsSync, readFileSync } = require("node:fs");
const { homedir } = require("node:os");

const ROOT = join(__dirname, "..", "..");
const PHASE = "hoochat-s36a-1215";
const REL = "testset-2/testset-2.jsonl";
const LEDGER = join(ROOT, "evals-locks", PHASE + ".sha256");
const FIELD = join(homedir(), "LENSIQ-field", "evals", PHASE, REL);
const KINDS = { in: 414, followup: 252, out: 60, sensitive: 25 };
const TOTAL = 751;

/** the latest locked hash of the testset in the repo ledger */
function lockedHash() {
  const lines = readFileSync(LEDGER, "utf8").split("\n").filter(l => /^[0-9a-f]{64} /.test(l));
  const hits = lines.map(l => l.split(/\s+/)).filter(p => p[1] === REL).map(p => p[0]);
  return hits[hits.length - 1];
}

test("T1 ledger: testset-2 is locked in evals-locks/" + PHASE + ".sha256", () => {
  assert.ok(existsSync(LEDGER), "ledger missing");
  assert.match(String(lockedHash()), /^[0-9a-f]{64}$/);
});

test("T2 field copy: bytes equal the locked hash; schema, counts, no duplicates, no phone-shaped digits", { skip: !existsSync(FIELD) && "no field folder (CI)" }, () => {
  const buf = readFileSync(FIELD);
  assert.equal(createHash("sha256").update(buf).digest("hex"), lockedHash(), "field testset differs from its lock");
  const rows = buf.toString("utf8").split("\n").filter(l => l.trim()).map((l, i) => {
    try { return JSON.parse(l); } catch { throw new Error("line " + (i + 1) + ": not JSON"); }
  });
  assert.equal(rows.length, TOTAL);
  const kinds = {}, ids = new Set(), texts = new Map();
  const norm = t => t.normalize("NFKC").toLowerCase().replace(/[\s\p{P}ๆ]+/gu, "");
  for (const r of rows) {
    assert.match(r.id, /^N-\d{4}$/, "bad id");
    assert.ok(!ids.has(r.id), "duplicate id " + r.id); ids.add(r.id);
    assert.equal(typeof r.text, "string", r.id); assert.ok(r.text.trim().length > 0, r.id);
    assert.ok(r.kind in KINDS, r.id + " kind"); kinds[r.kind] = (kinds[r.kind] || 0) + 1;
    assert.equal(typeof r.topic, "string", r.id);
    if (r.kind === "out") assert.equal(r.intent, "@oos", r.id);
    else assert.match(r.intent, /^[a-z_]+\.[a-z_]+$/, r.id + " intent");
    if (r.kind === "sensitive") assert.ok(r.intent.startsWith("sensitive."), r.id);
    if (r.kind === "followup") {
      assert.match(r.prior_intent, /^[a-z_]+\.[a-z_]+$/, r.id + " prior");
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
});
