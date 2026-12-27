# Monthly member: design and switched-off logic (lane V, 2026-12-27)

Branch `integ-member-monthly-1227`. Built on top of `docs/MEMBERSHIP-DESIGN.md` (owner entry 206) and the existing skeleton in
`membership/`. **Nothing here is on sale, nothing is wired into a page, the new switch `LENSIQ_MEMBER_ON` is OFF and is never
flipped by this lane.** Code freeze on main until go-live + 3 days (owner entry 221): this lane lives on its branch only.
Locked tests: `tests/unit/member-monthly-1227.test.js` (phase `member-monthly-1227`, written before the code).

## 1. What a monthly member gets

- The in-depth text of every fortune reading (the old "Plus" meaning), for as long as the paid month runs.
- The free part stays free for everyone (rules a-d of `fortune-paid.js` are unchanged). The crisis state hides every offer and
  every member badge, and nothing is locked in it.
- Not included: anything at the booth (a shared device: no membership sales, and a membership never opens a reading on a booth
  screen), and the not-yet-sold `full-year` and `goal-plan` packages.
- No price, no promise of "unlimited use" wording, no customer text in any language is written by this lane (owner + lawyer).

## 2. Where the answer comes from

Two places compute the same thing from the same record; both are pure functions in `membership/monthly.js` (no network, no clock of
its own: the caller passes `now`).

| Place | Input | Output |
|---|---|---|
| Worker (later) | a `subscriptions` row of `backend/migrations/0002_billing.sql` (`status`, `period`, `current_period_start/end` in **seconds**), read with `backend/src/quota.js activeSub` | `fromSubscriptionRow(row)` turns it into a record in **milliseconds** |
| Device | the Worker's answer, cached on the device | `entitlement(rec, now)` and `canOpen(...)` |

The device never decides a payment. It may cache the Worker's record only to draw the badge and to open the reading; a record
edited by hand on a device opens only that device's own screen (the same limit as `membership/entitlements.js`, which says so in
its header). Real money needs the Worker's answer (accounts + a verified payment first, see MEMBERSHIP-DESIGN.md §1).

## 3. Entitlement math (all times in ms)

Record: `{from, until, cancelled, pastDue}`; `from` and `until` are the paid period.

- `active` iff `from <= now < until`. The end instant itself is **not** covered (the same rule as the skeleton's `memberLive`).
- States: `none` (no record or an unusable one), `scheduled` (`now < from`), `active`, `cancelled` (cancelled but still inside the
  paid period: **access continues to `until`**), `past_due` (a renewal failed: **no extra time**, access ends at `until`; a grace
  period is an owner decision and is `0` here), `expired` (`now >= until`).
- A record that is not understood (non-numbers, `until <= from`, a term longer than 400 days) opens nothing.
- `addMonths(ms, n)`: calendar months in Asia/Bangkok (UTC+7, no daylight saving), a day that does not exist is clamped to the
  last day of that month (31 Jan + 1 month = 28/29 Feb) and the time of day is kept. The next period always starts at the old
  `until`, so a renewal never leaves a gap and never overlaps.
- `renewTerm(rec, paidAt)`: a renewal paid before the end continues from `until`; paid after the end starts a new period at
  `paidAt`. A cancelled record cannot be renewed (it needs a new join). Paying early never shortens anything.
- `daysLeft(rec, now)`: whole days rounded up while active, else 0 (for a "renews / ends on" line).

## 4. How it composes with what exists

Order of questions in `canOpen({on, now, rec, rid, paid, unlocked, crisis, booth})`:

1. Switch OFF: the member path does not exist. The answer is exactly what the page gave before (`via: null`, the caller keeps
   using `LQPayUnlock` as today).
2. Not a paid part: open (`free`).
3. Crisis state: open (`crisis`), nothing charged.
4. A per-reading 24 h unlock already open on this device (`lq-pay-unlock`): open (`unlock`). A membership never shortens, extends
   or replaces it.
5. Shared device (booth): a membership opens nothing (`null`).
6. An active (or cancelled-but-paid) membership: open (`member`).
7. Otherwise closed (`null`): the existing buy paths decide.

`consumesPick(...)`: a bundle-3 / tourist / single-topic pick (`lq-pay-picks`) is **not** spent while a membership covers the
reading. A package bought earlier keeps its own expiry; a membership that ends does not revoke a reading already unlocked for
24 h. The 5 launch packages (single-topic, full-system, bundle-3, couple, tourist) are untouched and keep selling per reading.

## 5. Price (owner values only)

No price literal in git. The only price source is the table in `lensiq-rates.js`, key `membership`, which stays
`enabled: false` (so `tools/owner-values.mjs` refuses a price for it). `monthlyPrice(rates, win)` returns a number only when
that key is enabled **and** the owner's built values carry a usable amount; with the committed table it is always `null`
("price not set"). Enabling the key is an owner order with its own relock (MEMBERSHIP-DESIGN.md §1 step 4); it is not done here.

## 6. Switch

`LENSIQ_MEMBER_ON`, default `false`, only a literal `true` counts (`membership/monthly.js enabled(win)`). The default lives in
`membership/monthly-config.js`. It is deliberately separate from the older skeleton switch `LENSIQ_MEMBERSHIP_ON` (an unsold
credit-pack skeleton). No shipped config (`lensiq-config.js`, `lensiq-pay-config.js`, `lensiq-owner-values.js`, owner template)
names the switch, and `tools/build-site.mjs` does not publish `membership/`. Wiring a page later is a separate step with its
own relock list (it will touch pinned files).

## 7. Cancel, refund, renewal (MARKED FOR LAWYER; not decided, no text written)

- LAWYER: cancel takes effect at the end of the paid month (code: `cancelled` keeps access to `until`). Wording, where the cancel
  button sits, the renewal reminder and its channel.
- LAWYER: refund of the current month after a cancel, of a failed or unused period, and consumer-law rules for recurring
  charges (clear price, renewal date, cancel any time). The code never refunds money.
- LAWYER + OWNER: grace period after a failed renewal (code: none), receipts and VAT (`vatIncluded`), a free trial (none).
- LAWYER: privacy notice for the account data in §8, and retention.

## 8. What data is stored

Nothing new is stored by this lane (no page uses it). When wired, the Worker keeps what `0002_billing.sql` already has
(`subscriptions`: plan, status, period start and end; `payments`: amount, status, provider charge id; the account's own id).
The device may cache one record `{from, until, cancelled, pastDue}` and nothing else: no card, no provider token, no name, no
email, no reading text. Both are deleted with the account (PDPA erasure already in `backend/src/members.js`; payments stay
unlinked for tax retention).

## 9. Owner-only, still open

Auto-charge provider; the price (owner values, not git); the lawyer items of §7; accounts in the test backend; the written order
to flip `LENSIQ_MEMBER_ON` and to enable the `membership` key; the page wiring and its relock list.
