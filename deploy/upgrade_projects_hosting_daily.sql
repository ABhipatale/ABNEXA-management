-- Project instalments, hosting/domain details and the daily follow-up SMS (same as migration 2026_12_24_000002).
-- Run once in phpMyAdmin, AFTER upgrade_partial_payments.sql, if you cannot run `php artisan migrate` on the server.
ALTER TABLE subscriptions
  ADD COLUMN milestones JSON NULL AFTER anchor_day,
  ADD COLUMN domain VARCHAR(190) NULL AFTER description,
  ADD COLUMN provider VARCHAR(120) NULL AFTER domain,
  ADD COLUMN cost_price DECIMAL(12,2) NULL AFTER amount;
ALTER TABLE notification_settings
  ADD COLUMN daily_enabled TINYINT(1) NOT NULL DEFAULT 1 AFTER reminders_enabled;
INSERT INTO migrations (migration, batch)
  SELECT '2026_12_24_000002_add_projects_hosting_daily_summary', COALESCE(MAX(batch), 0) + 1 FROM migrations;
