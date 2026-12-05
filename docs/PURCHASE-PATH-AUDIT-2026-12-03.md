# Purchase path audit, 2026-12-03

Scope: walk SELL-READY 2026-11-23 section 4 and `fortune/SELL-PATH-TH.md` against `origin/main` `f83c41c7`, for the first paying
customer of (a) Attendance PIN/QR and (b) the fortune group. Payment is bank transfer against a quotation and invoice only
(owner decision 2026-11-13). Read-only on the owner's inbox/outbox. Nothing was submitted to any backend. No real photos.

States: works / wording defect / small code defect / needs owner / needs lawyer / needs money / needs new feature.
"Not run live" means read from code and pages only; the owner's 10-minute run
(`LENSIQ-review/lock-records/OWNER-TEST-FORM-CHECKLIST-2026-12-03-TH.md`) is what turns those rows into "seen working".

## Changes since the 2026-11-23 audit (verified on main)

- D1 is fixed: bare `attendance.html` opens PIN/QR (employee mode); no face model or camera unless face is chosen
  (`attendance.html:76-78`, `nav.js:8` ENTRY map to `?mode=employee`; merge `bb493764`).
- Product pages Attendance, Crowd, Exam, Gate carry a "Request a quote / See the demo" block (`attendance.html:63-66`,
  `i18n/en-buy.js`, `i18n/zh-buy.js`) that opens `index.html?interest=attendance#contact`.
- Admin has a quote-request inbox with LINE notification health (`admin.html:335-360`) and a seller-details tab that issues
  quotation / invoice / receipt documents in TH+EN(+ZH) (`backend/src/seller.js`, `price-list.js`).

## (a) Attendance PIN/QR

| # | Step | State | Evidence | Fix / next action |
|---|---|---|---|---|
| A1 | Lead form (3 languages, consent, Turnstile, 180-day auto-delete) | works (not run live) | `index.html:392-466`, `lensiq-leads.js`, `i18n/en-common.js`/`zh-common.js` `home.form.*`; closed-test API `deploy/public-site.json` (`lensiq-api-test`) | Owner runs checklist. Form posts to the TEST backend, not production (`needs money`: Workers Paid, go-live runbook A1-A5). |
| A2 | Form says what it is for ("quote" buttons landed on a demo form: kicker "Book a demo", submit "Request a demo") | wording defect, FIXED | `index.html:395-397,463`, `i18n/{en,zh}-home.js` `home.ct.*`, `i18n/{en,zh}-common.js` `home.form.submit`, `home.ok.sent`, `home.js:361` | Now "demo or quotation", with "payment by bank transfer", in TH/EN/ZH. `?v=` bumped (below). |
| A3 | Owner learns of a request | works (not run live) | admin tab `leads` (`admin.html:335`), LINE push with id+time only (`backend/src/leads.js`) | Needs owner: confirm the two LINE secrets are set on the test Worker (admin shows notify health). Checklist step 9. |
| A4 | Quotation | works if seller details filled; otherwise blocked | `backend/src/seller.js` REQUIRED 9 fields (`:98`) returns 409 `seller_incomplete`; `price-list.js:22-27` has Attendance 19 THB/person (min 190) and set-up help 2,900 | Needs owner: fill admin "ข้อมูลกิจการ" (legal name, tax ID, address, VAT status, bank, contact, doc prefix). `LENSIQ_SELLER` in `lensiq-config.js:70-86` is still empty (`sales_open:false`). |
| A5 | VAT / invoice type | needs owner + accountant | `docs/sales/ACCOUNTANT-QUESTIONS-TH.md`; seller doc labels "VAT: not stated yet" (`seller.js` `vatUnset`) | Accountant: VAT registration, number series, tax invoice, withholding (OP-02..05). Not built. |
| A6 | Payment instructions (bank transfer only) | works in documents, blocked by A4 | `seller.js:559-561` bank block; `transferNote` "put the document number in the transfer note. No online payment" | Needs owner: bank account in seller details. Wording correct. |
| A7 | Payment wording on public legal pages contradicts "bank transfer only" | wording defect, NOT FIXED (locked) | `terms.html` section 8 (TH/EN/ZH) says PromptPay via Opn; `privacy.html:99`, `help.html:58`. Test `D5 terms.html byte-identical to main 5695734` forbids any text change (owner decisions 109, 223). Sections carry the note "everything is free, no plan on sale" | Needs owner/lawyer: approve one sentence ("business customers pay by bank transfer against a quotation; PromptPay text describes a later online checkout") and a deliberate re-lock of that test. I did not loosen the test. |
| A8 | Access after payment | needs new feature | `backend/wrangler.toml:96` `ORG_ACCOUNTS="off"`; no licence key or account; the site is the same for payers and non-payers. Free tier (5 people) is "not enforced" (`docs/sales/README.md`, `help.html` h-free) | Needs new feature + owner decision: today access = the URL plus the contract (L62). First customer can be served by "contract + URL + onboarding guide" if the lawyer accepts that; owner decides. |
| A9 | Onboarding after payment | works | `docs/sales/ONBOARDING-ATTENDANCE.md`, `docs/sales/customer/ONBOARDING-ATTENDANCE.md` (TH/EN/ZH), `docs/owner-checklists/attendance.md` | None. Data stays in the browser, no cloud sync, no payroll: the order form must say so (it does in README table). |
| A10 | Receipt | works if A4 done; VAT open | admin issues RC (`seller.js` receipt type, "paid on" date); `docs/sales/RECEIPT-TEMPLATE.md` | Needs owner + accountant (number series, tax invoice). |
| A11 | Refund / cancel wording | needs lawyer | `docs/legal/customer/TERMS-OF-SERVICE-B2B.md:150,374` clause 8.5 "refunds follow the quotation"; the quotation text has no refund clause: `QUOTATION-TEMPLATE.md:88` and the seller-issued document (`seller.js`, no refund/cancel text at all) point back to the draft; `RECEIPT-TEMPLATE.md:56,95` "no refund policy for quotation sales yet (OP-13)" | Needs lawyer: B2B cancel/refund policy (OP-13). I wrote no policy text (it is a legal commitment). Interim: SUPPORT.md section 10.4 (transfer back within 14 days) is not an approved policy. |
| A12 | Legal documents | needs lawyer | `docs/legal/customer/*` all "draft for legal review"; `LEGAL_TERMS_READY=false` | Lawyer: terms, DPA, privacy notice, consent forms, pilot agreement. |
| A13 | Support contact | works for LINE; email/DPO/status page empty | `lensiq-config.js:77` `quote_line:"@632yliiw"`; `legal.js:80-100` fills it into `help.html`; email, DPO email, `status_url` empty so `help.html:151-166` shows "announced before sales open" | Needs owner: support email, DPO email, status URL (OP-16, OP-27). The LINE-only route is honest and usable today. |
| A14 | Page does not scare a PIN/QR buyer | works | default mode PIN/QR; the research-licence note applies to the face option only (`attendance.html:70-72`); accuracy/limits stated | None. |
| A15 | Hosting | needs owner/money | GitHub Pages terms disallow commercial SaaS (SELL-READY summary 4, `sell-ready/GO-LIVE-RUNBOOK-TH.md` 0.2) | Move to production host before the first invoice (go-live item 5 of the owner's queue). |

## (b) Fortune group

Context: all consumer fortune payments are off by design (`FREE_MODE="true"`, `BILLING_ENABLED="false"`,
`LENSIQ_FORTUNE_PAID/_PLAN/_SOURCES` false, `lensiq-config.js:10-22`). So the first paying customer in this group can only
be a business (studio, shop, event) on a quotation. Consumer tickets (49/99/149 THB) cannot be bought and must not be
(CLAUDE.md "paid features stay behind their off switches until billing works and the owner approves go-live").

| # | Step | State | Evidence | Fix / next action |
|---|---|---|---|---|
| F1 | Lead form for fortune | works (not run live); wording FIXED with A2 | option `fortune` "LENSIQ Fortune (reports / plans)" (`index.html:446`, `i18n/en-common.js:300`); category page CTA `cat-fortune.html:76` -> `index.html?interest=fortune#contact` | None more. Note `fortune.html` itself has no quote block (only `cat-fortune.html`): small, optional; not added (new UI). |
| F2 | What the quotation can contain | needs owner (price) | `backend/src/price-list.js` has Exam, Attendance, Gate, Crowd items and NO fortune line; quotes can only use approved list items. `docs/BILLING-PLAN.md` 3.1 Creator 990/month is a DRAFT; `FORTUNE-PAID-DESIGN.md` prices are "approved" in one file and "draft" in two | Needs owner: approve a business fortune offer and price (e.g. Creator), then add the line (small code change after approval; not done). |
| F3 | Quotation / invoice / receipt documents | same as A4, A5, A10 | `seller.js` | Same owner/accountant items. |
| F4 | Payment instructions (bank transfer only) | works in documents; public pricing page is clear | `pricing.html:44-46` "no service is paid through this site; business systems are sold by quotation and bank transfer" | Same as A7 for terms/privacy/help text. |
| F5 | Consumer paid reports (49/99/199, Plus 149) | needs new feature + owner + lawyer + money | no back office for orders / confirm payment / issue reference code; no PDF generator; no 12-month content for the 199 pack; production backend not built (`SELL-PATH-TH.md` rows 2-5); `docs/FORTUNE-PAID-PAYMENTS.md` options need owner choice (static PromptPay QR contradicts the 2026-11-13 decision) | Owner list only. Not built. |
| F6 | Access after payment | needs new feature | design = reference code unlock on device (`FORTUNE-PAID-DESIGN.md` ~125-187); screen-level lock only, bypassable (stated in design line 130) | Not built; owner decision on risk. |
| F7 | Refund / cancel | needs lawyer | L65 (refund for instantly opened reports), `docs/LEGAL-PACKET.md` 6.11; `help.html` h-cancel and `terms.html` section 9 are consumer text for an unsold product | Lawyer. Not changed (terms locked, see A7). |
| F8 | Crisis rules around selling | works | no price or buy button while the crisis flag is set (`nav.js` `crisisSales`, `fortune-theme-golive.test.js`); crisis net still needs a Thai mental-health expert (L54, open) | Needs lawyer/expert before launch, per SELL-PATH row 9. |
| F9 | Readings quality claims | needs owner | scores 68.5-75.5 vs target 90 (`SELL-PATH-TH.md` sec 1); 15 text pages "keep off or free" decision pending | Owner decision. No code change. |
| F10 | Support contact | same as A13 | `help.html` | Same. |

## What still blocks the first paying customer, in order

Attendance (a): (1) owner fills seller details (blocks every document) and the bank account; (2) accountant answers VAT and
number series; (3) lawyer: B2B cancel/refund clause, terms, DPA; (4) production backend and host leaving GitHub Pages (owner
money: Workers Paid 5 USD/month, domain); (5) owner decides how access is delivered (contract + URL is workable for a first pilot);
(6) the owner's one live form test.
Fortune (b): everything in (a), plus an approved business fortune price on the price list; consumer sales are out of scope
until billing and the lawyer's L65 are done.

## What I changed (wording only, TH/EN/ZH complete)

`index.html`, `home.js`, `i18n/en-home.js`, `i18n/zh-home.js`, `i18n/en-common.js`, `i18n/zh-common.js`,
`docs/OWNER-TEST-GUIDE.md` (button name). `?v=` bumped consistently: `nav.js`, `lensiq-i18n.js`, `i18n/zh-common.js` 41 -> 42
on every html page that references them (scripts and preloads) and in `tools/cat-pages.mjs`, `tools/promo-meta.mjs`; `i18n/zh-home.js` 1 -> 2
and `home.js` 11 -> 12 on `index.html`. English locale files load with the same query as `nav.js`.
Suites run (all pass): i18n*, legal-*, leads-*, attendance-preload, commercial-r11, accuracy-removal-223 and the 34 unit files
that mention index/terms/nav/home. Full CI not run (no code logic changed beyond one default string in `home.js`).

## Owner list (not built, not decided by me)

1. Fill seller details in admin and the bank account (OP-01). 2. Accountant: VAT, number series, tax invoice, withholding
(OP-02..05). 3. Lawyer: B2B cancel/refund clause (OP-13), terms, DPA, privacy, consent; L65 for fortune paid; L54 crisis net.
4. Approve one sentence on `terms.html` section 8 stating bank transfer only, and a deliberate re-lock of the D5 test.
5. Support email, DPO email, status URL (OP-16, OP-27). 6. Business fortune price and a price-list line. 7. Production
backend, host move, domain, Workers Paid (money). 8. Decide how access is given after payment (contract + URL, or build
licence/org accounts). 9. Run the 10-minute form test and confirm the two LINE secrets.
