# Tester link and beta feedback: deploy runbook (owner inbox entry 158)

Approved by the owner in chat on 2026-12-16 ("อนุมัติลิงค์ทดสอบ"); the full path (option B, the crisis-wired comment box) on
2026-12-17 (owner inbox entry 167). Built on branch `beta-s38b-1217`. Nothing in this file has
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
- `tools/build-site.mjs` (public site only, section 4): on the 19 reading pages the CSP `connect-src` gains the test Worker
  origin and `<meta name="lq-beta-feedback">` names it; the tester's box sends there. Before the route is switched on
  (section 3) a send gets a 404 and the box says "ส่งไม่สำเร็จ ลองใหม่ภายหลัง". A page with no endpoint at all (a local
  run, a customer bundle) shows "ยังส่งความเห็นไม่ได้ในช่วงนี้" (EN "Feedback can't be sent yet.", ZH "暂时还不能发送反馈。")
  and sends nothing.
- The comment box is covered by the crisis net like every other free-text field on a fortune page (owner order 2026-11-16
  (c), entry 167): a crisis phrase sets the crisis state (help line 1323), empties the box and sends nothing.
- Migration 0023 is needed by EVERY Worker environment deployed from this code, not only `lensiq-test` (section 2).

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

**Every environment, not only `lensiq-test`.** This code also changes two shared files. `backend/src/retention.js` deletes old
rows from `beta_feedback` in the daily maintenance that every environment runs, and `backend/src/health.js` lists
`0023_beta_feedback.sql` (with a probe of the table) among the expected migrations. So 0023 must be applied, after its own
backup, to the D1 database of EVERY Worker environment that is deployed from this code. That includes the default
environment (Worker `lensiq-api`, D1 `lensiq`), and it must happen before that environment gets this code; otherwise its
maintenance step and `/health/deep` report the missing table. The route itself stays off there (`BETA_FEEDBACK` is not set).
The commands for the other environments are the same as above with that environment's database and `--env`. Run them only
when the owner approves that environment's deploy.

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

## 4. Let the fortune pages reach the API (option B, owner entry 167, 2026-12-17)

Owner rule (entry 159): normal visitors stay exactly as today; the API client and feedback code load only with the beta flag;
no `/api/fortune` calls; `LENSIQ_TESTER_GATE` untouched; only the `lensiq-api-test` origin may be added to `connect-src`.
`deploy/public-site.json` is NOT changed: its page list would set `LENSIQ_API_BASE` (API client, member script, fortune hook)
and `LENSIQ_TESTER_GATE` for every visitor of a listed page.

Built (nothing to run; it happens on every public-site build, `node tools/build-site.mjs`):
- `applyBetaFeedback()` in `tools/build-site.mjs` runs for the published site only, never for `--customer`, and only when
  `deploy/public-site.json` apiBase is the test Worker (`https://lensiq-api-test.<account>.workers.dev`).
- On `BETA_PAGES` (the 19 reading pages where `lensiq-config.js` loads `lensiq-beta.js`), in the output folder only: the CSP
  meta's `connect-src` gains that one origin, and `<meta name="lq-beta-feedback" content="<origin>">` follows the CSP meta.
  The repo pages keep today's CSP; a customer bundle carries no test host (locked build-site "--customer CLI" test).
- `lensiq-beta.js` (beta only) sends to `LENSIQ_API_BASE` when a page sets one, else to the meta's origin.
- `tools/check-site.mjs` (the CI check of the built site) allows the origin on those pages in exactly these two places,
  once each; anywhere else, or on any other page, it still fails.
- A normal visitor loads no new file and makes no request: the allowance and the meta send nothing by themselves.

Check after the Pages deploy: `curl -s https://anirut77.github.io/lensiq/tarot.html | grep -n 'lq-beta-feedback\|connect-src'`
shows the meta and the origin in `connect-src`; the same for `fortune.html` shows neither.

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
2. Tester mode off for everybody: revert the merge commit of `beta-s38b-1217` on main (the `?beta=1` block lives only in
   `lensiq-config.js`; the build step of section 4 goes with it); a browser that still has `lq-beta` stored then has no
   effect. The next Pages deploy publishes the reading pages without the extra origin and meta.
3. Table (only if the owner asks to delete the data; take the backup of step 1 first, and revert the code of step 2 first:
   `health.js` expects 0023 and `retention.js` purges the table while this code is deployed):

```sh
npx wrangler d1 execute lensiq-test --env test --remote --command "DROP TABLE IF EXISTS beta_feedback"
```
