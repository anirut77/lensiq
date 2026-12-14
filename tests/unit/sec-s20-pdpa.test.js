"use strict";
// tests/unit/sec-s20-pdpa.test.js — S20 PDPA code-side gaps (owner inbox 140; Codex audit/pdpa-golive.md, advisory; the
// P1 row "Payments, receipts, tax invoices": "confirm residual records are unlinkable"). Locked in
// evals-locks/sec-s20-1214.sha256 BEFORE the code. D1 shim only; no network.
//   SP1 right to erasure: deleting a member account also empties the stored webhook payloads of that member's charges
//       (payments are kept, unlinked, for the accounting period; the webhook copy must not re-link them); other members'
//       rows are untouched and the event rows themselves (idempotency) stay
//   SP2 retention: the daily maintenance still purges every webhook payload older than WEBHOOK_PAYLOAD_DAYS (unchanged
//       guard; the period itself is an owner decision)
const test = require("node:test");
const assert = require("node:assert/strict");
const { createEnv } = require("./backend-d1-shim.js");

const B = "../../backend/src/";

async function seed(env, t) {
  const db = env.DB;
  for (const [id, sub] of [["u_a", "sub-a"], ["u_b", "sub-b"]]) {
    await db.prepare("INSERT INTO users (id, google_sub, email, consent_version, consent_at, created_at, last_login_at) VALUES (?1, ?2, ?3, 'v1', ?4, ?4, ?4)")
      .bind(id, sub, id + "@example.invalid", t).run();
  }
  const pay = (id, user, charge) => db.prepare("INSERT INTO payments (id, user_id, kind, livemode, amount_satang, subtotal_satang, vat_satang, vat_rate_bp, status, expires_at, provider_charge_id, buyer_email, created_at, updated_at) VALUES (?1, ?2, 'checkout', 0, 2000, 2000, 0, 0, 'successful', 0, ?3, ?4, ?5, ?5)")
    .bind(id, user, charge, user + "@example.invalid", t).run();
  await pay("p_a", "u_a", "chrg_test_aaaaaaaa");
  await pay("p_b", "u_b", "chrg_test_bbbbbbbb");
  const wh = (ev, charge) => db.prepare("INSERT INTO webhooks (provider, event_id, event_key, charge_id, signature_ok, payload, received_at, processed_at) VALUES ('opn', ?1, 'charge.complete', ?2, 1, ?3, ?4, ?4)")
    .bind(ev, charge, JSON.stringify({ id: ev, data: { id: charge, note: "u@example.invalid" } }), t).run();
  await wh("evnt_test_a00001", "chrg_test_aaaaaaaa");
  await wh("evnt_test_a00002", "chrg_test_aaaaaaaa");
  await wh("evnt_test_b00001", "chrg_test_bbbbbbbb");
}

test("SP1 account erasure empties the webhook payloads of the member's charges; others and the event rows stay", async () => {
  const env = createEnv({});
  const t = Math.floor(Date.now() / 1000);
  await seed(env, t);
  const { deleteAccount } = await import(B + "members.js");
  await deleteAccount(env, { user: { id: "u_a", google_sub: "sub-a" }, reauthAt: t }, { confirm: "DELETE" }, { nowSec: t });
  const rows = (await env.DB.prepare("SELECT event_id, charge_id, payload FROM webhooks ORDER BY event_id").all()).results;
  assert.equal(rows.length, 3, "event rows kept (idempotency, accounting trail)");
  const by = Object.fromEntries(rows.map(r => [r.event_id, r]));
  assert.equal(by.evnt_test_a00001.payload, null, "erased member's webhook copy emptied");
  assert.equal(by.evnt_test_a00002.payload, null);
  assert.ok(by.evnt_test_b00001.payload, "another member's row untouched");
  const p = await env.DB.prepare("SELECT user_id, buyer_email FROM payments WHERE id = 'p_a'").first();
  assert.deepEqual([p.user_id, p.buyer_email], [null, null], "payment kept but unlinked (unchanged behaviour)");
  assert.equal((await env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE id = 'u_a'").first()).n, 0);
});

test("SP2 maintenance purges webhook payloads older than WEBHOOK_PAYLOAD_DAYS (guard)", async () => {
  const env = createEnv({ WEBHOOK_PAYLOAD_DAYS: "90" });
  const t = Math.floor(Date.now() / 1000);
  const old = t - 91 * 86400, fresh = t - 5 * 86400;
  for (const [ev, at] of [["evnt_test_old001", old], ["evnt_test_new001", fresh]]) {
    await env.DB.prepare("INSERT INTO webhooks (provider, event_id, event_key, charge_id, signature_ok, payload, received_at) VALUES ('opn', ?1, 'charge.complete', 'chrg_test_x', 1, '{}', ?2)").bind(ev, at).run();
  }
  const { runMaintenance } = await import(B + "retention.js");
  await runMaintenance(env, t);
  const rows = Object.fromEntries((await env.DB.prepare("SELECT event_id, payload FROM webhooks").all()).results.map(r => [r.event_id, r.payload]));
  assert.equal(rows.evnt_test_old001, null);
  assert.equal(rows.evnt_test_new001, "{}");
});
