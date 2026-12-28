-- 0024_ai_admin.sql — owner AI admin back-office (lane H8, owner inbox entry 227): AI providers the owner configures himself, the
-- fallback chain per feature, and the counters behind the dashboard. Everything here is inert until the owner saves a provider and a
-- chain AND the master key secret (SECRETS_KEK) is set on the Worker.
-- Keys are stored ENCRYPTED only (AES-GCM, random IV per record, master key = Worker secret SECRETS_KEK); the page sees the last 4 only.
-- The usage table holds numbers only (counts, tokens, micro-USD): never a message, an intent, an address or a key.
-- Rollback (test database only, after a backup): DROP TABLE IF EXISTS ai_admin_providers; DROP TABLE IF EXISTS ai_admin_routes;
--   DROP TABLE IF EXISTS ai_admin_usage; DROP TABLE IF EXISTS ai_admin_breaker;
CREATE TABLE IF NOT EXISTS ai_admin_providers (
  id TEXT PRIMARY KEY,                       -- owner-chosen slug, e.g. "openai-1", "my-local"
  type TEXT NOT NULL,                        -- adapters/admin-types.js TYPE_IDS
  label TEXT NOT NULL DEFAULT '',
  enabled INTEGER NOT NULL DEFAULT 0,
  model TEXT NOT NULL DEFAULT '',            -- free text typed by the owner
  timeout_ms INTEGER NOT NULL DEFAULT 4000,
  price_in REAL NOT NULL DEFAULT 0,          -- USD per 1M input tokens (owner-entered, for the cost meter only)
  price_out REAL NOT NULL DEFAULT 0,         -- USD per 1M output tokens
  daily_cap INTEGER NOT NULL DEFAULT 0,      -- calls per UTC day; 0 = nothing runs
  region_note TEXT NOT NULL DEFAULT '',      -- data-region note (text)
  base_url TEXT NOT NULL DEFAULT '',         -- custom type only (HTTPS, public host)
  workspace_id TEXT NOT NULL DEFAULT '',     -- the one type that needs a workspace id (not a secret)
  key_enc TEXT,                              -- JSON {v, iv, ct, kek_id}: AES-GCM under the master key; NULL = no key
  last4 TEXT,                                -- last 4 characters of the key, the only part ever shown
  headers_enc TEXT,                          -- same envelope, for the owner's extra headers of a custom endpoint
  header_names TEXT NOT NULL DEFAULT '[]',   -- the header NAMES (JSON array), shown in the page; values never
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS ai_admin_routes (
  feature TEXT PRIMARY KEY,                  -- "hoochat_classify" today
  chain TEXT NOT NULL DEFAULT '[]',          -- JSON array of provider ids: 1st, 2nd, 3rd ...
  global_daily_cap INTEGER NOT NULL DEFAULT 0,  -- chain runs per UTC day; 0 = nothing runs
  breaker_n INTEGER NOT NULL DEFAULT 3,      -- consecutive failures that open the circuit breaker
  breaker_minutes INTEGER NOT NULL DEFAULT 5,-- how long an open breaker skips the provider
  updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS ai_admin_usage (
  day TEXT NOT NULL,                         -- UTC 'YYYY-MM-DD'
  feature TEXT NOT NULL,
  provider_id TEXT NOT NULL,                 -- a provider id, or '_all' for the chain-level row (runs, rules-only, crisis count)
  requests INTEGER NOT NULL DEFAULT 0,       -- calls made to the provider (the cap counts these)
  ok INTEGER NOT NULL DEFAULT 0,
  failures INTEGER NOT NULL DEFAULT 0,
  fallbacks INTEGER NOT NULL DEFAULT 0,      -- answers given after an earlier provider of the chain failed
  in_tokens INTEGER NOT NULL DEFAULT 0,
  out_tokens INTEGER NOT NULL DEFAULT 0,
  cost_micros INTEGER NOT NULL DEFAULT 0,    -- micro-USD estimated from the owner's prices
  crisis INTEGER NOT NULL DEFAULT 0,         -- answers with crisis = true (a number only)
  PRIMARY KEY (day, feature, provider_id)
);
CREATE TABLE IF NOT EXISTS ai_admin_breaker (
  provider_id TEXT PRIMARY KEY,
  fails INTEGER NOT NULL DEFAULT 0,          -- consecutive failures
  open_until INTEGER NOT NULL DEFAULT 0,     -- epoch milliseconds
  updated_at INTEGER NOT NULL DEFAULT 0
);
