-- =====================================================================================
--  Abnexa ServiceHub - LIVE DATABASE UPDATE (December 2026)
--  Adds: partial payments, project instalments, hosting/domain details, daily follow-up SMS.
--
--  SAFE FOR YOUR DATA: nothing is deleted or changed. It only ADDS new columns and indexes,
--  and replaces one index rule (one payment per due date) with a normal index.
--
--  HOW TO RUN (once):
--   1. phpMyAdmin -> your database -> Export -> Go   (keep this backup file, just in case)
--   2. phpMyAdmin -> your database -> SQL -> paste this whole file -> Go
--  Run it only once. If it says "Duplicate key name" or "Duplicate column name", it was already applied: nothing to do.
-- =====================================================================================

-- 1. Partial payments ------------------------------------------------------------------
ALTER TABLE payments ADD INDEX payments_subscription_id_index (subscription_id);
ALTER TABLE payments
  DROP INDEX payments_subscription_id_due_date_unique,
  ADD INDEX payments_subscription_id_due_date_index (subscription_id, due_date),
  ADD COLUMN is_partial TINYINT(1) NOT NULL DEFAULT 0 AFTER status,
  ADD COLUMN balance_of_id BIGINT UNSIGNED NULL AFTER is_partial,
  ADD CONSTRAINT payments_balance_of_id_foreign FOREIGN KEY (balance_of_id) REFERENCES payments (id) ON DELETE SET NULL;

-- 2. Project instalments + hosting / domain details --------------------------------------
ALTER TABLE subscriptions
  ADD COLUMN milestones JSON NULL AFTER anchor_day,
  ADD COLUMN domain VARCHAR(190) NULL AFTER description,
  ADD COLUMN provider VARCHAR(120) NULL AFTER domain,
  ADD COLUMN cost_price DECIMAL(12,2) NULL AFTER amount;

-- 3. Daily follow-up SMS ---------------------------------------------------------------
ALTER TABLE notification_settings
  ADD COLUMN daily_enabled TINYINT(1) NOT NULL DEFAULT 1 AFTER reminders_enabled;

-- 4. Record the update so `php artisan migrate` never tries to apply it again --------------
INSERT INTO migrations (migration, batch)
  SELECT '2026_12_24_000001_add_partial_payments_to_payments_table', COALESCE(MAX(batch), 0) + 1 FROM migrations;
INSERT INTO migrations (migration, batch)
  SELECT '2026_12_24_000002_add_projects_hosting_daily_summary', MAX(batch) FROM migrations;
