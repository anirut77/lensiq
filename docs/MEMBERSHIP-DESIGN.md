# Monthly membership and credit packs: design note (text only, nothing built)

Owner entry 206 (2026-12-24). The launch in January is **per reading only** (booth and online, QR + slip).
This note covers what comes later. No payment provider is named. No code calls one. Nothing here is switched on.

## 1. Monthly membership (~February)

The price table holds a key `membership` with `enabled: false` (`lensiq-prices.js`). While it is disabled:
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
4. `membership.enabled` -> true in `lensiq-prices.js` only on the owner's written order, with the relock that needs.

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

- No provider SDK, no provider URL, no account system, no voucher codes, no new switch.
- No price for `membership` or for any pack. Every table value is null.
