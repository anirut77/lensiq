# Owner AI admin (lane H8, owner inbox entry 227)

An owner-only back-office page where the owner configures AI providers himself: several providers, a fallback chain per feature,
daily caps, a circuit breaker, a "test this provider" button, encrypted keys and a numbers-only dashboard. Everything is OFF until the
owner sets the master key secret and saves a provider and a chain. Branch only; nothing here is a real AI call until the owner adds keys.

## What it is

- Page: `/admin/ai.html` (served by the API Worker from its own origin, with `noindex` in the page and `X-Robots-Tag` in the header; no
  link from any customer page, nav or sitemap; not part of the public site build). Thai first with short English labels. No external script.
- API: `/admin/api/ai-admin/*` (code: `backend/src/ai/admin-routes.js`). **Auth = the existing owner sign-in** of the back office (session
  cookie + CSRF, password, 2-step). A reviewer account is denied. There is no separate admin token.
- Feature wired today: `hoochat_classify` (the ฝากใจ classifier route `POST /v1/ai/hoochat_classify`). Other features (for example the
  fortune AI) can use the same chain later by adding one entry to `FEATURES` in `backend/src/ai/admin-store.js` and calling `runChain`.
- Provider types: OpenAI, Anthropic, Google Gemini, xAI Grok, DeepSeek, Alibaba Qwen (DashScope), Moonshot Kimi, Zhipu GLM, OpenRouter
  (owner-typed model id), and **Custom / Local AI**. Adapters live in `backend/src/ai/adapters/` (new: `xai.js`, `custom.js`,
  `admin-types.js`).

## Switching it on (owner steps)

1. Master key (a Worker secret; the same `SECRETS_KEK` the back office already uses for 2-step secrets): if it is not set yet, make 32 random
   bytes in base64 and set it. The value is never in git.

       openssl rand -base64 32
       npx wrangler secret put SECRETS_KEK --env test        # paste the value

   Without it (missing or malformed) the feature fails closed: keys cannot be saved, nothing is decrypted, the chain does not run.
2. Apply the migration `backend/migrations/0024_ai_admin.sql` to the test database (`wrangler d1 migrations apply`, the same way as 0023).
   `/health/deep` lists it as the newest migration.
3. The classifier route stays behind its own switch: `HOOCHAT_CLASSIFY="test"` and `HOOCHAT_CLASSIFY_DAILY=<number>` (variables, set by
   the owner; the wrangler files are not edited). Without them the route answers 404 / over_cap exactly as before.
4. Open `/admin/ai.html`, sign in at `/admin.html` first (same browser), confirm password + code, add providers, set each key, set the
   chain and the caps, press Test on each.

## Rules the code keeps

- Keys: encrypted in D1 with AES-GCM under the master key, a random IV per record, bound to the record; the page shows the last 4 only and
  never gets a key back. Setting or removing a key (or the extra headers of a custom endpoint) needs 2-step verification ON and the password
  plus a fresh 6-digit code in that same request. Keys, headers and message text are never logged.
- Caps: a per-provider daily cap and a per-feature global daily cap (UTC day). **0 = nothing runs** (cost-safe default). The route's own
  `HOOCHAT_CLASSIFY_DAILY` cap still applies first.
- Circuit breaker: N consecutive failures skip the provider for M minutes; then one half-open probe; a failed probe re-opens it.
- Fallback: failure, timeout, malformed or extra-key output, over cap, breaker open, disabled or no key: the next provider is tried. If
  nobody answers, the route answers `{fallback: true, reason}` and the site uses its rules + helpline (the H7 heavy-cue fail-safe).
- Output stays exactly `{intent, crisis, distress, confidence}`; crisis stays OR(AI, rules) on the site.
- Custom / Local AI: the base URL must be **HTTPS** and reachable from Cloudflare. A Worker cannot reach `localhost` or a private network;
  use a public HTTPS URL or a Cloudflare Tunnel. Private, loopback, link-local, metadata and numeric-trick hosts are refused (SSRF), when
  saving and again at call time; redirects are not followed. The optional key is sent as `Authorization: Bearer`.
- Cost meter: micro-USD = input tokens x price_in + (output + reasoning tokens) x price_out (USD per 1M tokens, typed by the owner),
  rounded up. It is an estimate from the owner's prices, not a bill.
- Timeouts: the customer page waits about 4 seconds (client CONFIG in `hoochat/hoochat-aiclass.js`). With several providers keep each
  timeout short (1500-2500 ms); the route waits up to 15 seconds for the whole chain.

## PDPA (FOR LAWYER)

The owner accepted the cross-border note (inbox 227 addendum). Each provider card shows the country its text goes to (TH / EN / ZH texts in
`backend/src/ai/adapters/admin-types.js`). The customer-facing text is `NOTICE_ABROAD` in `hoochat/hoochat-aiclass.js`: it names "AI service
providers abroad" (ผู้ให้บริการ AI ในต่างประเทศ) and makes no "not stored" promise. All of it is marked FOR LAWYER. `notice(lang)` of the client module returns it; the old `NOTICE` constant (pinned by an H3 test) is left as it was. Showing it before the first
send is still a go-live step of the page wiring (PARKED 228 a).

## Tests

`tests/unit/owner-ai-admin-1228.test.js` (locked in `evals-locks/owner-ai-admin-1228.sha256`): fakes only, no network.
