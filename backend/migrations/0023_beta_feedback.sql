-- 0023_beta_feedback.sql — anonymous feedback of the public tester link (owner inbox entry 158, approved 2026-12-16).
-- One row per rating a tester sends from the end of a reading (lensiq-beta.js -> POST /v1/beta/feedback, beta-feedback.js).
-- Only the payload fields + a random id + the receive time (retention). No address, agent, account or caller column.
-- Purged BETA_FEEDBACK_DAYS (180) after created_at by the daily maintenance (retention.js).
-- Rollback (test database only, after a backup): DROP TABLE IF EXISTS beta_feedback;
CREATE TABLE IF NOT EXISTS beta_feedback (
  id TEXT PRIMARY KEY,
  page TEXT NOT NULL,
  section TEXT NOT NULL,
  rating TEXT NOT NULL CHECK (rating IN ('up', 'down')),
  text TEXT,
  lang TEXT NOT NULL CHECK (lang IN ('th', 'en', 'zh')),
  app_version TEXT NOT NULL,
  client_ts TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS beta_feedback_created ON beta_feedback (created_at);
CREATE INDEX IF NOT EXISTS beta_feedback_page ON beta_feedback (page, section);
