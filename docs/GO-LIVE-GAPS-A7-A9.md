# Go-live gaps A7, A8, A9: what each needs, dry-run result, blockers, owner steps

Written 2026-12-03 (branch `golive-prep-1203`, from origin/main f83c41c7) for OWNER-INBOX entry 35 item 5. Source of the
gaps: `docs/PRODUCTION-MOVE-PLAN.md` section 5 (steps A7 to A9) and the owner's GO-LIVE-RUNBOOK-TH.md. Nothing here touched
Cloudflare, D1, a Worker, a secret or money. Every dry run below ran locally and built into a temp folder; where a step
needs the account it is marked **owner step**. The gate order (A1 to A6 tooling) is already merged; A7 to A9 are the steps
that need the owner's domain and account.

Common blocker for all three: **no production domain yet** (`deploy/site-url.prod.json` base is empty; `deploy/domains.json`
`apiHosts` is empty; the three production values `ALLOWED_ORIGINS`, `TURNSTILE_HOSTNAMES`, `SITE_URL` in
`backend/wrangler.production.toml` are empty). SELL-READY items 8 (brand name), 9 (domain), 11 (tooling, done) and
232 (first public deploy) are the owner's decisions.

## A7. Create D1 `lensiq-prod`, apply migrations, first deploy of `lensiq-prod-api`

- **Needs:** owner has bought the domain and done step O2 (zone, empty Pages project `lensiq-prod-site`, Turnstile, API
  token); the three domain values written on a branch and merged; `wrangler login` on the machine; Workers Paid decision
  (5 USD per month per account, plan price read 2026-11-18, check at checkout).
- **Dry run (real output, 2026-12-03):** `node tools/backend-deploy.mjs plan --env production` printed
  `TARGETS Worker "lensiq-prod-api" · D1 database "lensiq-prod" (id not created yet)` and three
  `NOT READY:` lines (ALLOWED_ORIGINS, TURNSTILE_HOSTNAMES, SITE_URL empty), then the exact order:
  d1:create, migrate, deploy, secrets:setup, off/on. `deploy --env production` is refused while those three are empty
  (by design; the guard did the refusing, nothing was sent). `tests/unit/prod-tooling.test.js` and
  `prod-tooling-review.test.js`: 17 tests, 17 pass. A wrangler bundle dry-run (`backend-deploy.mjs dry-run`) was not run:
  the worktree has no `backend/node_modules` (needs `npm ci`, a network install); CI already bundles it with `--dry-run`.
- **Blocks:** owner (domain, account, Workers Paid, brand name) and money (5 USD per month). Code: none known.
- **Owner steps (in order):**
  1. Decide brand name (item 8) and domain (item 9); buy it; tell the agent the exact `www.<domain>` and `api.<domain>`.
  2. Agent writes the three values + `deploy/site-url.prod.json` + `deploy/domains.json` on a branch; CI green; reviewer; merge.
  3. Owner, own terminal, in the repo: `npm run backend:d1:create -- --env production --confirm-production`, then
     `npm run backend:migrate -- --env production --confirm-production` (migrations listed in `backend/migrations/`), then
     `npm run backend:deploy:prod -- --confirm-production`. Each prints its target first; stop if the target is not
     `lensiq-prod-api` / `lensiq-prod`.
  4. Put the printed D1 id into `deploy/created.prod.json` on a branch (agent).

## A8. Close bootstrap, smoke test, first Pages deploy, crawl in TH/EN/ZH

- **Needs:** A7 done; owner created the admin account with TOTP (step O3: `npm run secrets:setup -- --env production`,
  custom domain `api.<domain>`); the legal and seller data filled (see below).
- **Dry run (real output):**
  - `node tools/build-prod-site.mjs` (no base): `FAILED - no production address yet ... Nothing was built.` (correct refusal).
  - `node tools/build-prod-site.mjs --base https://www.example.com/ --out <scratchpad>/prodsite`: OK. 2005 files, 77 pages,
    211.2 MB, customer lock verified (research demo off, age/gender off), old address rewritten in 24 files, canonical added
    to 55 pages, `_headers` written; the 25 MiB per-file and no `/lensiq/` path checks passed.
  - `node tools/check-site.mjs --dir <prodsite> --root` (root-path crawl) was started; it ran over 2 minutes and its result
    is not recorded here (see the note in the report).
  - `node tools/pages-deploy-guard.mjs --check --project lensiq-prod-site --confirm lensiq-prod-site`: `REFUSED: no production
    base is configured ... Nothing was sent to Cloudflare.`
  - `node tools/backend-smoke.mjs --profile production ...`: prints usage and stops, because the API host is not in
    `deploy/domains.json`. It cannot be dry-run without a live host (it calls the API). **owner step / after A7.**
  - `node tools/check-legal.mjs`: exit OK, but the go-live checklist is 0 done, 11 open: seller name, tax id, address, email,
    effective date, DPO email, counsel not confirmed, lead channel, config.api, config.profile, config.age_gender
    (the last two are closed only in the customer bundle, which the build above verified). Worker `SELLER_*` missing.
- **Blocks:** owner (domain, admin account, seller details), legal (counsel review of terms and privacy; the system does not
  block quotation sales), money (none beyond A7). Code: none found.
- **Owner steps:**
  1. `npm run secrets:setup -- --env production` in the owner's own terminal (enter the secrets; leave `OPENROUTER_API_KEY` out).
  2. Create the owner account and TOTP in the admin, save the recovery codes offline.
  3. `npm run backend:bootstrap:close -- --env production --confirm-production` (replaces the bootstrap token with an unknown value).
  4. `npm run backend:smoke -- --profile production --base https://api.<domain> --origin https://www.<domain>`; expected: health,
     config, leads and tester check answer; AI, Product Check, medicine, analytics, billing, sign-in answer `route_off`.
  5. Run the `deploy-prod.yml` workflow (build, verify, root crawl; no secret), then upload from the owner's machine:
     `npm run site:deploy:prod -- --confirm lensiq-prod-site` (first upload only with the owner's item 232).
  6. Open `https://www.<domain>/` in Thai, English and Chinese on an iPhone and an Android phone (DEPLOYMENT-CHECKLIST section 4).

## A9. After cut-over: day +7, day +30, month 12

- **Needs:** cut-over day (plan section 5.1) done; redirect site published on GitHub Pages (cut-over step 1, item 232, its own branch).
- **Dry run (real output):** `node tools/build-redirect-site.mjs` (no target): `FAILED - no new address yet ... Nothing was written.`
  With `--target https://www.example.com/ --out <scratchpad>/redir`: `76 page stub(s) + 404.html + sw.js` written (78 files;
  query string and `#hash` kept, noindex, self-unregistering service worker). It is not wired into `pages-lfs.yml`.
- **Blocks:** owner (cut-over decision, item 232); code: `export.html` (plan D-4) is not built (not part of the first
  sale; the owner decides if customers need it).
- **Owner / agent steps:**
  1. Day +7 (agent, docs only): remove the old callback / github.io addresses from the docs; confirm the redirect still works
     on a printed QR code.
  2. Day +30 (agent): report on errors, cost against the 5 USD plan, support requests.
  3. Month 12 (agent asks the owner): remove the redirect site only with the owner's written answer.
  4. Keep the redirect site up for at least 12 months (printed QR codes).

## Small finding

`backend-smoke --profile production` prints the same usage text when `--base` is given but its host is not in
`deploy/domains.json`, so it reads as "missing argument". Not changed here (tool governed by locked tests); fix on the
domain branch: say "host not in deploy/domains.json".
