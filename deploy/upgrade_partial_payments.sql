-- Partial payments upgrade for an existing database (same as migration 2026_12_24_000001).
-- Run once in phpMyAdmin if you cannot run `php artisan migrate` on the server.
ALTER TABLE payments ADD INDEX payments_subscription_id_index (subscription_id);
ALTER TABLE payments
  DROP INDEX payments_subscription_id_due_date_unique,
  ADD INDEX payments_subscription_id_due_date_index (subscription_id, due_date),
  ADD COLUMN is_partial TINYINT(1) NOT NULL DEFAULT 0 AFTER status,
  ADD COLUMN balance_of_id BIGINT UNSIGNED NULL AFTER is_partial,
  ADD CONSTRAINT payments_balance_of_id_foreign FOREIGN KEY (balance_of_id) REFERENCES payments (id) ON DELETE SET NULL;
INSERT INTO migrations (migration, batch)
  SELECT '2026_12_24_000001_add_partial_payments_to_payments_table', COALESCE(MAX(batch), 0) + 1 FROM migrations;
