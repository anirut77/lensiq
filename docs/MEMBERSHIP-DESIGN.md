# Monthly membership and credit packs: design note and code skeleton (switched off, nothing on sale)

Owner entry 206 (2026-12-24). The launch in January is **per reading only** (booth and online, QR + slip).
This note covers what comes later. No payment provider is named. No code calls one. Nothing here is switched on.
A code skeleton exists since 2026-12-25 (§4); no page loads it and the site build does not publish it.

## 1. Monthly membership (~February)

The price table holds a key `membership` with `enabled: false` (`lensiq-rates.js`). While it is disabled:
- `tools/owner-values.mjs` refuses a price for it.
- The pay page shows it as "not set" (`ราคายังไม่กำหนด`) and can never take a payment for it.
- fortune-paid.js's old "Plus per month" offer reads this key, so it also shows "not set".

### What must exist before it can be enabled

| Need | Why | Who |
|---|---|---|
| An auto-charge (recurring) payment provider | PromptPay QR + slip is a one-time payment. A monthly charge needs a provider that stores a payment method and charges on a schedule. | owner chooses; team integrates in test mode first |
| Accounts | A membership must follow the person across devices and visits. Today an unlock lives on one device for `LENSIQ_PAY_UNLOCK_HOURS`. | team (backend, test environment only first) |
| Cancellation terms reviewed by a lawyer | Thai consumer rules for recurring charges: clear price, renewal date, cancel any time, what happens to the current month, refunds. | owner + lawyer |
| Receipts / tax | Monthly receipts and the VAT decision (`vatIncluded` in the table). | owner + accountant |
| Privacy text | Accounts hold personal data (email or phone, payment reference). The privacy notice and data retention must cover them. | owner + lawyer |

### Shape (when it is built)

- Status per account: `none` / `active (until <date>)` / `cancelled (active until <date>)` / `past due`. The page asks the
  backend for the status, never the provider directly. The browser never holds a card or a provider token.
- What a member gets: the in-depth text on every fortune page (the old "Plus" meaning). The free part stays free for everyone
  (rules a-d of fortune-paid.js are unchanged). The crisis state hides every offer and every member badge.
- Cancel: one tap in the account page and one line in the renewal reminder. It takes effect at the end of the paid month. No
  dark patterns: no "are you sure" loops, no hidden cancel.
- Reminder before each renewal (the channel is decided with accounts).
- Booth: no membership sales at the booth (a shared device). The booth may show a QR to the online page (docs/OWNER-VALUES.md §3).

### Steps to switch it on (later, each behind its own OFF switch, locked tests first)

1. Owner picks the provider and signs the lawyer-reviewed terms.
2. Team: accounts + membership status in the test backend only. Locked tests: status transitions, cancel at period end, no
   provider call from the browser, the crisis state hides everything.
3. Provider integration in test mode, with webhooks verified on the server.
4. `membership.enabled` -> true in `lensiq-rates.js` only on the owner's written order, with the relock that needs.

## 2. Credit packs (optional, later)

Prepaid N readings (for example "5 readings"), used one by one.

- Fits the current one-time flow (PromptPay QR + slip) better than a membership: one payment, no auto-charge.
- Needs a balance that survives across devices. That means accounts, or a printed / QR voucher code checked by the backend.
  A device-only balance (localStorage) is not enough: it is lost when the browser data is cleared, and on a shared booth
  device it would be wrong.
- Terms to decide with the lawyer: expiry (or none), refunds of unused credits, transfer, what one credit buys (`single-topic`
  only, or any package at a credit rate).
- Table shape when it is built: a new key per pack (for example `credits-5`), `enabled: false` until ordered, plus a field
  saying how many readings it holds. No key is added now.

## 3. What is NOT done

- No provider SDK, no provider URL, no account system, no voucher codes. The only new switch is `LENSIQ_MEMBERSHIP_ON` (§4), default off.
- No price for `membership` or for any pack. Every table value is null.

## 4. Implemented skeleton (2026-12-25, owner entries 206 / 211)

Files, all in `membership/`. `tools/build-site.mjs` does not list that folder, so none of it is published, and no page loads it.
Locked test: `tests/unit/membership-skel-1225.test.js`.

| File | What it is |
|---|---|
| `membership/config.js` | the switch `LENSIQ_MEMBERSHIP_ON` (default `false`, only a literal `true` counts) and the owner decisions, all `null` |
| `membership/entitlements.js` | the logic and the on-device store; no network, no price, no page text |
| `membership/demo.html`, `membership/demo.js` | developers-only page: in memory, simulated clock, English only |

To look at the demo: serve the repo root locally and open `/membership/demo.html`.

### Real (works and is tested)

- States: `free`, `package` (one reading, until a date), `membership_active`, `membership_expired`, plus a separate credit balance.
  Membership detail: `none` / `scheduled` / `active` / `cancelled` / `past_due` / `expired`. Cancelling keeps the paid time;
  a renewal after a cancel is refused; `past_due` adds no extra time.
- Credits: add, use one on a reading, give one back. The balance never goes below zero. Nothing is charged for a reading that is
  already open (membership, package, or a credit used before).
- Double spend: every operation has an id. Repeating it changes nothing; reusing it for something else is refused; one use can be
  given back once.
- Clock: setting the device clock back never revives anything. A clock wrongly set ahead can end a membership early on that device
  until a trusted clock corrects it.
- Store: `localStorage` key `lq-membership`, schema version 1, a log of operations that is replayed on every read. Damaged data or
  data from a newer version opens nothing and is left as it is. A write from another tab in between is noticed and retried.
- Crisis state: nothing is locked, charged or offered, and no badge is shown; cancelling still works. Booth: nothing is stored or
  opened on a shared device.
- Switch off: every change is refused and the store is neither read nor written.

### Stubbed or missing

- `requestPurchase()` always answers `not_connected`; `display().offer` is always `false`. There is no provider and no price.
- `syncClock()` answers `not_connected` until something passes in a trusted time (the backend, later).
- The caller supplies the dates and operation ids. Later they must come from the backend after a verified payment.
- **The store is on the device only.** Anyone can edit or clear it, it does not follow a person to another device, and the
  two-tab check is not a true lock. It must not guard real money until accounts and a backend log exist (§1, §2).
- Settings `creditPacks`, `creditExpiryDays`, `refundPolicy`, `termsUrl`, `provider` and `monthlyPrice` are placeholders that no code
  reads yet. Credits do not expire, and a reading opened with a credit stays open on that device.
- "Give a credit back" returns a credit for a failed reading. It is not a money refund.
- Not connected: `fortune-paid.js`, the pay page, `lensiq-rates.js` (its `membership` key stays disabled; "Plus" still opens
  nothing), and the existing free Google sign-in ("member" in `lensiq-member.js`), which is a different thing.
- No customer-facing text in any language.

### Owner must decide before this goes further

1. Price of the monthly membership, and which credit packs exist (how many readings, price of each).
2. The auto-charge provider.
3. Refund policy: the current month after a cancel, unused credits, a failed reading.
4. Legal text reviewed by a lawyer: terms, cancellation, renewal reminder, privacy notice for accounts.
5. Do credits expire, can they be transferred, what does one credit buy, and how long does the opened reading stay open?
6. After a failed renewal: does access stop at the paid date (as now) or is there a grace period?
7. The written order to turn the switch on.
