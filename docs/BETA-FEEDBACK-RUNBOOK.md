# Tester link and beta feedback: deploy runbook (owner inbox entry 158)

Approved by the owner in chat on 2026-12-16 ("อนุมัติลิงค์ทดสอบ"). Built on branch `beta-s38-1216`. Nothing in this file has
been run by the agent: no Cloudflare command was executed. The coordinator (or the owner) runs these steps, in this
order, after the branch is merged to main by the normal gates.

Resources touched: **Worker `lensiq-api-test` and D1 `lensiq-test` only**, both through `[env.test]` of
`backend/wrangler.toml`. No other Worker, database, bucket, DNS record or secret.

## What ships with the merge (no deploy needed)

- `lensiq-config.js`: `?beta=1` stores `lq-beta = "1"` in this browser's localStorage; `?beta=0` removes it. While it is
  set, these switches are on for that browser only: `LENSIQ_UX_ON`, `LENSIQ_FORTUNE_PAID`, `LENSIQ_FORTUNE_PLAN`,
  `LENSIQ_FORTUNE_PERIOD`, `LENSIQ_FORTUNE_CAUTIONS`, `LENSIQ_FORTUNE_SOURCES`,
  `LENSIQ_COMPAT_V2`, `LENSIQ_PALM_V2`, `LENSIQ_FACEREAD_TIER1`, `LENSIQ_PET_ZODIAC`. Every default in the file stays
  false. Never on a `?kiosk` / `?booth` load, never in a customer bundle (`tools/build-site.mjs --customer`).
- `fortune-paid.js`: in beta nothing is locked and no price, ladder, preview or buy button is drawn.
- `lensiq-beta.js`: the "ช่วงทดสอบ ใช้ฟรี" badge and the feedback box at the end of each reading (beta only).
- The feedback box sends only when the page has `window.LENSIQ_API_BASE` (see step 4). Without it the tester sees
  "ส่งไม่สำเร็จ ลองใหม่ภายหลัง" and nothing is sent.

## 1. Backup first (D1 `lensiq-test`)

```sh
mkdir -p ~/LENSIQ-field/backups/d1
npx wrangler d1 export lensiq-test --env test --remote --output ~/LENSIQ-field/backups/d1/lensiq-test-before-0023-$(date +%Y%m%d-%H%M).sql
```

Check that the file exists and is not empty before going on. Put the backup line in the outbox.

## 2. Migration 0023 (D1 `lensiq-test`)

```sh
cd backend && npx wrangler d1 migrations apply lensiq-test --env test --remote
```

It creates one table, `beta_feedback` (id, page, section, rating, text, lang, app_version, client_ts, created_at), and two
indexes. It changes no existing table. `/health/deep` then lists `0023_beta_feedback.sql` as applied.

## 3. Switch the route on (Worker `lensiq-api-test`)

```sh
node tools/beta-feedback-enable.mjs                          # dry run: prints the plan
node tools/beta-feedback-enable.mjs --apply --owner-approved # writes [env.test.vars] only
```

This adds `/v1/beta/feedback` to `PUBLIC_ROUTES` and `BETA_FEEDBACK = "test"` in `[env.test.vars]`. The locked tests named in
the tool's header assert today's list, so the change goes to main as its own commit with a documented re-lock. Then deploy
the test Worker the usual way (`npm run backend:deploy:test`, which only targets `lensiq-api-test`).

Limits on the route: 20 per caller per hour, `BETA_FEEDBACK_GLOBAL_DAY` (default 1000) per Bangkok day, plus the test
deployment's `DAILY_REQUEST_CAP` and `D1_WRITE_BUDGET`. Not behind the tester code. Turnstile is not used: the fortune
pages do not load it today (open question in the S38 report).

## 4. Let the fortune pages reach the API (decided: owner entry 164, option A built)

Owner rule (entry 159): normal visitors stay exactly as today; the API client and feedback code load only with the beta flag;
no `/api/fortune` calls; `LENSIQ_TESTER_GATE` untouched; only the `lensiq-api-test` origin may be added to `connect-src`.
`deploy/public-site.json` cannot do this per flag: for every visitor of a listed page it sets `LENSIQ_API_BASE` (which loads
the API client, the member script and the fortune hook) and `LENSIQ_TESTER_GATE`. It is therefore NOT used, and it is
not changed.

**Chosen: option A** (owner entry 164, CTO call on parked 126(3), 2026-12-16). Built as:
- `tools/csp-meta.mjs` exports `BETA_FEEDBACK_ORIGIN` (the test Worker, the same origin as `deploy/public-site.json`
  apiBase) and `BETA_PAGES` (the 19 reading pages where `lensiq-config.js` loads `lensiq-beta.js`). `pagePolicy()` gives
  those pages the configured policy plus that one `connect-src` origin; every other page keeps today's policy.
  `node tools/csp-meta.mjs --check` (CI) checks each page against its own policy.
- `lensiq-beta.js` (loaded only with the flag) sends to `LENSIQ_API_BASE` when a page sets it, else to that test origin.
- An allowance sends nothing by itself: a normal visitor loads no new file and makes no request; `LENSIQ_API_BASE` stays
  `""`, `LENSIQ_TESTER_GATE` and `deploy/public-site.json` are untouched, and there are still no `/api/fortune` calls.
- A customer bundle carries the same CSP text; the beta flag is locked off there (`LENSIQ_RESEARCH_DEMO = false`), so
  nothing uses it.
- Until the Worker route is enabled (sections 2-3), a tester's send gets a 404 and the box says "ส่งไม่สำเร็จ".

The options that were on the table:
- A. `lensiq-beta.js` (beta only) carries the test API origin as its own endpoint, and the 19 reading pages' CSP meta gets
  that one origin in `connect-src` (tools/csp-meta.mjs). Normal visitors load nothing new and make no request; only the CSP
  text of those pages gains one origin. Page bytes change (hash / ?v relocks); a customer bundle would carry the origin too.
- B. Same as A, but the origin is added at build time by `tools/build-site.mjs` for the public site only (a new `betaPages`
  key), so the repo pages and customer bundles keep today's CSP. Needs a build-site change (outside S38's allowed files).
- C. Keep sending off and collect tester comments another way.

## 5. Check

```sh
curl -s https://lensiq-api-test.anirut-s-4df.workers.dev/health/deep -H "Authorization: Bearer $HEALTH_TOKEN"
```

Open `https://anirut77.github.io/lensiq/fortune.html?beta=1`, read one reading, rate it, and check one row arrived:

```sh
npx wrangler d1 execute lensiq-test --env test --remote --command "SELECT page, section, rating, lang, created_at FROM beta_feedback ORDER BY created_at DESC LIMIT 3"
```

`?beta=0` turns the tester mode off again on that browser.

## Weekly summary

```sh
npx wrangler d1 execute lensiq-test --env test --remote --json \
  --command "SELECT page, section, rating, text, lang, app_version, created_at FROM beta_feedback WHERE created_at >= strftime('%s','now','-7 days')" \
  > ~/LENSIQ-field/beta-feedback-export.json
node tools/beta-feedback-summary.mjs --in ~/LENSIQ-field/beta-feedback-export.json
```

The summary goes to `~/Desktop/LENSIQ-review/beta/feedback-YYYY-MM-DD.md` (counts per page / section, 👎 rate, themes;
never a comment). The tool refuses to read or write inside the repo. Delete the export file after the summary is written.

## Retention

The daily maintenance cron (`17 3 * * *` on the test Worker) deletes rows older than `BETA_FEEDBACK_DAYS` (180).

## Rollback

1. Route off at once: remove `BETA_FEEDBACK = "test"` (or the route) from `[env.test.vars]` and deploy the test Worker;
   the route then answers 404 before any database access. The site needs no change: a tester's box just cannot send.
2. Tester mode off for everybody: revert the merge commit of `beta-s38-1216` on main (the `?beta=1` block lives only in
   `lensiq-config.js`); a browser that still has `lq-beta` stored then has no effect.
3. Table (only if the owner asks to delete the data; take the backup of step 1 first):

```sh
npx wrangler d1 execute lensiq-test --env test --remote --command "DROP TABLE IF EXISTS beta_feedback"
```
