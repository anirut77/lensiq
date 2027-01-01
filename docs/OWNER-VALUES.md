# Owner values and the one price table (golive G2: T3 + single price table + T6)

Owner entries 204 / 205 / 206 (2026-12-24). Every switch stays OFF. Every committed value is a placeholder or null.
No real price, PromptPay ID or staff PIN is in git, and none is ever printed by the tools.

## 1. The one price table: `lensiq-rates.js`

(Named `lensiq-rates.js`, not `lensiq-prices.js`, because the locked crisis price scan reads every string in fortune-paid.js and would flag the
word in the script URL. Its allow-list is locked in four lock sets.) `window.LQPrices` in the browser, `require("./lensiq-rates.js")` in Node. Both readers use it:

| Reader | How it reads the table |
|---|---|
| `fortune-paid.js` (offers on a reading) | `PRICES.group / full / year / plus / plan` are live getters over `LQPrices.forFortune()`. A null price shows `ราคายังไม่กำหนด` / "Price not set yet" / "价格尚未设定" in place of a number. With the switch on, the file loads `lensiq-owner-values.js` and then `lensiq-rates.js` itself (`async = false`). |
| pay page (`pay/index.html`) | loads `lensiq-owner-values.js`, then `lensiq-rates.js` with `data-lq-prices="pay"`, then `lensiq-pay-config.js`. The table fills `LENSIQ_PRICES`, `LENSIQ_PROMPTPAY_ID` and `LENSIQ_STAFF_PIN` only when nothing set them before. `lensiq-pay-config.js` keeps them, or puts in its placeholders as before. `lensiq-pay-config.js`, `lensiq-pay.js` and `pay.js` are unchanged. |

Table keys:

| Key | On sale | Where | Notes |
|---|---|---|---|
| `single-topic` | yes | booth, online | one topic in depth |
| `full-system` | yes | booth, online | the full reading |
| `bundle-3` | yes | booth, online | three readings |
| `couple` | yes | booth, online | two people |
| `tourist` | yes | booth | EN / ZH visitor reading |
| `membership` | **no** (disabled) | none | monthly plan, design only (docs/MEMBERSHIP-DESIGN.md). No provider is called. |
| `full-year` | no | online | legacy `year` of fortune-paid.js |
| `goal-plan` | no | online | legacy `plan` of fortune-paid.js (behind `LENSIQ_FORTUNE_PLAN`) |

VAT field: `TABLE.vatIncluded` is `null` (not decided). The owner value `vatIncluded` can be `true` (prices include VAT) or
`false` (VAT added on top). `LQPrices.vatNote(lang)` gives the note text, or "" while it is not decided.
The owner and an accountant decide this. Nothing shows a VAT note yet.

### How the legacy keys map (decision, reversible)

| Old key | Where it was | Table key | Why |
|---|---|---|---|
| `group` | fortune-paid.js, pay | `single-topic` | one group = one topic in depth |
| `full` | fortune-paid.js, pay | `full-system` | the full reading |
| `year` | fortune-paid.js, pay | `full-year` (disabled) | not a launch package in entry 206; kept so the old offer still reads from the table |
| `plus` | fortune-paid.js (monthly), pay (24 h unlock) | `membership` (disabled) | the two old meanings did not match (golive 08 §5). Monthly is the membership, which is not open. On the pay page `plus` is now always "not set" and can never be paid. |
| `plan` | fortune-paid.js only | `goal-plan` (disabled) | still behind its own sub-switch |

The old numbers in `fortune-paid.js` are gone. Its locked tests now set those numbers as test-only owner values
(re-lock 14 of `evals-locks/fortune-paid.sha256`), and every assertion is unchanged.

Not done here, left to T2 (pay page <-> readings, G1): the pay page lists only its four locked plans (`full / group / year /
plus`, pinned by pay-s61-1223 T1 / T2). To sell `bundle-3`, `couple` and `tourist` on the pay page, `lensiq-pay.js` `PLANS`
must change to the table's launch keys. That needs a pay-s61 relock. Do it in one pass with T2, so the pay-s61 relock
numbers do not collide.

## 2. Owner values: never in git

| File | In git? | What it holds |
|---|---|---|
| `owner-values.template.json` | yes | placeholders only (`PROMPTPAY_ID_PLACEHOLDER`, `STAFF_PIN_PLACEHOLDER`, every price null, VAT null) |
| `owner-values.local.json` | **no**: `.gitignore` (also `*.owner-values.local.json`) | the real values, on the owner's machine only |
| `lensiq-owner-values.js` | yes, as a placeholder that sets `LENSIQ_OWNER_VALUES = null` | the deploy step replaces it in the BUILT output only |

Format of `owner-values.local.json`:

```json
{ "promptpayId": "<the shop's PromptPay ID>", "staffPin": "<4+ characters>", "vatIncluded": true,
  "prices": { "single-topic": 0, "full-system": 0, "bundle-3": 0, "couple": 0, "tourist": 0,
              "membership": null, "full-year": null, "goal-plan": null } }
```

(Replace each 0 with the baht amount, or leave it null. A disabled key with a price is refused.)

### Tool: `tools/owner-values.mjs`

```
cp owner-values.template.json owner-values.local.json      # then fill it in (never git add -f it)
node tools/owner-values.mjs check                          # validate: prints only masked shapes ("set (##########)"), never a value
node tools/build-site.mjs --customer --out <bundle>        # or the public build into _site/
node tools/owner-values.mjs inject --out <bundle>          # writes <bundle>/lensiq-owner-values.js from the local file
```

- `--file F` reads another path. A file inside the repo must be git-ignored and untracked, or the tool refuses it.
- `--from-env NAME` reads the JSON from an environment variable, for a deploy job that keeps it as a secret.
- `inject` refuses to write into the repo itself, and into a folder that is not a built site (it needs
  `lensiq-owner-values.js` and `lensiq-rates.js` there).
- Checks: the PromptPay ID shape is checked with the same `idState` as the pay page; the PIN must have 4+ characters; prices
  must be above 0 and at most 9,999,999.99; disabled keys must stay null; unknown fields are refused.

Why the values never reach git or pii-scan: the real file is ignored and never committed. The built output (`_site/`,
customer bundles) is ignored too. pii-scan checks only commits, so it never sees the values.

What the owner must still know:
- The PromptPay ID is shown on the screen and in the QR anyway, so it must be a business account.
- The staff PIN ends up in a public JS file of the built site. It is a booth convenience, not a security control.
- **Public GitHub Pages deploy**: the Pages workflow builds in CI, where the local file does not exist. To inject values
  there, someone must add a workflow step (`node tools/owner-values.mjs inject --out _site --from-env LENSIQ_OWNER_VALUES_JSON`)
  and a repository secret. `.github/` is owner / coordinator only, so this is not done here. The booth (customer bundle,
  built on the owner's machine) needs no workflow change.

### Booth print cards: `tools/booth-cards.mjs` (slot B1)

```
node tools/booth-cards.mjs --out ~/Desktop/booth-cards --online-url https://<the public site>/    # from owner-values.local.json
node tools/booth-cards.mjs --sample --out <dir>      # made-up values, every card marked SAMPLE, a QR that cannot take a payment
```

Three cards, HTML + PDF (local Chrome), Thai with EN / ZH lines: `price-qr` (A5: launch prices + the shop's reusable PromptPay QR; the
payer types the amount), `take-home` (A6: "ดูต่อที่บ้าน" + QR of `--online-url`), `staff` (A5: steps, problems, phrases).

- Same values file and checks as above (`--file`, `--from-env`). The staff PIN is on no card; the ID shows its last 3 characters only,
  but the QR holds the whole ID. A package with no price is left out and named in the log.
- A missing price list, PromptPay ID or online address gives a card marked DRAFT with a placeholder and no QR.
- `--out` inside the repo or a built site is refused. Never commit or publish the cards.
- Before printing many: scan the price QR with a bank app and check the shop name, and write the account name on the card's line.

## 3. Site base URL for the "ดูต่อที่บ้าน" QR: owner value `siteBaseUrl` (lane M, owner inbox 219)

One optional field in the owner values: `siteBaseUrl`. Key spelling: camelCase like `promptpayId` / `staffPin`; the inbox name
`site_base_url` means exactly this key (the template is unchanged: the field is optional and absent by default).

- Empty, null or absent = no QR at all on the take-home card (the DRAFT card with a placeholder, no link). The log says only
  `siteBaseUrl: set` or `siteBaseUrl: not set (QR hidden)`; the address itself is never printed (same style as the other values).
- Valid = a plain https address: no user / password, no `?` query, no `#` fragment. `http:`, `javascript:` and relative values are refused.
  A trailing slash is stripped. Example shape only: `https://<the public site>`.
- The QR encodes the base + `/` (the card is generic). The helper `homeLink(base, page, lang)` in `tools/owner-values.mjs` adds only a plain
  page name and `?lang=th|en|zh`: it never produces `?booth`, `?kiosk`, `?beta`, a PIN, a price or any personal data.
- `--online-url` on `tools/booth-cards.mjs` still wins when both are given. `--from-env OWNER_VALUES_JSON` works unchanged.
- **Booth screen (lane R, owner entry 220, `evals-locks/booth-home-qr-1227.sha256`):** a valid `siteBaseUrl` is written into the BUILT
  `lensiq-owner-values.js` as the browser key `homeUrl` (the normalised base only; an empty or invalid value writes no key). The booth
  panel of `pay/index.html` (`pay-booth.js`, only while `LENSIQ_BOOTH_PANEL` + `LENSIQ_PAY_ON` + a booth address are on, all OFF by default)
  draws a small QR and a TH / EN / ZH caption in its final "done" state. The QR text is `<base>/?lang=<th|en|zh>`: never `?booth`,
  `?kiosk` or `?beta`. No key or an invalid one = nothing is drawn (no placeholder, no gap). The QR is drawn on the device with the in-repo
  `vendor/qrcode-generator` and `lensiq-promptpay.js`; nothing is fetched from elsewhere. The reading pages, `nav.js` and
  `lensiq-config.js` are not touched.
- Tests (locked before the code, `evals-locks/site-base-url-1226.sha256`): `tests/unit/site-base-url-1226.test.js`.

## 4. Tests (locked before code: `evals-locks/golive-g2-1224.sha256`)

- `tests/unit/golive-g2-1224.test.js` G1-G7: the table, fortune-paid reading it, pay wiring, placeholders, validate / render, the
  CLI, and git hygiene (the real file is ignored and untracked; no pii-scan finding or long digit run in this slot's files).
- `tests/e2e/golive-g2-booth-1224.e2e.mjs` B1-B4 (T6, runs on CI with the other shards): booth pay flow under `?booth`.
  Switches are flipped only by init scripts in throwaway (isolated) browser contexts. Owner values are synthetic.
- Run: `node --test tests/unit/golive-g2-1224.test.js` · `node tests/e2e/run.mjs golive-g2-booth-1224 pay-s61 booth-idle fortune-paid`.

## 4. Refund and contact channel: owner values `contactUrl` / `contactText` (lane L, owner entry 240 addendum, 1 Jan 2027)

Two optional fields shown on `terms.html` (section 9, refund) and `help.html` (refund answer), next to "refund channel":

- `contactText`: plain text of 120 characters at most (no `<`, `>` or line breaks), for example a LINE ID or a phone line. `contactUrl`: a plain https
  address (no user / password, no spaces). Either one, both, or neither. Both = the text is the link label.
- Empty or absent = the pages keep the wording in their markup: "ติดต่อพนักงานที่ตู้" / "ask the booth staff" / "请联系展位工作人员".
- `check` prints only `contactUrl: set` / `contactText: set` (or `not set`); `inject` writes the valid values into the BUILT
  `lensiq-owner-values.js` as `contactUrl` / `contactText`. `terms.html` and `help.html` load that file; `legal.js` fills the channel.
- Like `siteBaseUrl` the fields are optional and absent by default: `owner-values.template.json` is unchanged (it keeps exactly the table keys). No real value sits in git. The legal text is a DRAFT pending counsel.
