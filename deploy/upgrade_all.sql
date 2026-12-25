-- Brings an older live database up to date. Only adds tables, columns and indexes; deletes no records.
-- MariaDB only (Hostinger uses it). Safe to run again, and safe if part of it was already done.
-- This is the only file a live site needs: it covers partial payments, project instalments, hosting details,
-- the daily SMS and the cashbook, so the other upgrade_*.sql files are not needed. Export a backup first.
ALTER TABLE payments ADD INDEX IF NOT EXISTS payments_subscription_id_index (subscription_id);
ALTER TABLE payments DROP INDEX IF EXISTS payments_subscription_id_due_date_unique;
ALTER TABLE payments ADD INDEX IF NOT EXISTS payments_subscription_id_due_date_index (subscription_id, due_date);
ALTER TABLE payments ADD COLUMN IF NOT EXISTS is_partial TINYINT(1) NOT NULL DEFAULT 0 AFTER status;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS balance_of_id BIGINT UNSIGNED NULL AFTER is_partial;
ALTER TABLE payments ADD CONSTRAINT payments_balance_of_id_foreign FOREIGN KEY IF NOT EXISTS (balance_of_id) REFERENCES payments (id) ON DELETE SET NULL;

ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS milestones JSON NULL AFTER anchor_day;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS domain VARCHAR(190) NULL AFTER description;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS provider VARCHAR(120) NULL AFTER domain;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS cost_price DECIMAL(12,2) NULL AFTER amount;
ALTER TABLE notification_settings ADD COLUMN IF NOT EXISTS daily_enabled TINYINT(1) NOT NULL DEFAULT 1 AFTER reminders_enabled;

CREATE TABLE IF NOT EXISTS transactions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  type VARCHAR(10) NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  title VARCHAR(200) NOT NULL,
  category VARCHAR(60) NOT NULL DEFAULT 'Other',
  party VARCHAR(150) NULL,
  client_id BIGINT UNSIGNED NULL,
  due_on DATE NULL,
  paid_on DATE NULL,
  recorded_at TIMESTAMP NULL,
  payment_mode VARCHAR(30) NULL,
  repeats VARCHAR(10) NOT NULL DEFAULT 'none',
  anchor_day TINYINT UNSIGNED NULL,
  rolled TINYINT(1) NOT NULL DEFAULT 0,
  notes TEXT NULL,
  created_at TIMESTAMP NULL,
  updated_at TIMESTAMP NULL,
  KEY transactions_client_id_foreign (client_id),
  KEY transactions_type_paid_on_index (type, paid_on),
  KEY transactions_paid_on_due_on_index (paid_on, due_on),
  KEY transactions_repeats_rolled_index (repeats, rolled),
  CONSTRAINT transactions_client_id_foreign FOREIGN KEY (client_id) REFERENCES clients (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS udhari_people (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  mobile VARCHAR(20) NULL,
  settle_on DATE NULL,
  notes TEXT NULL,
  created_at TIMESTAMP NULL,
  updated_at TIMESTAMP NULL,
  KEY udhari_people_name_index (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS udhari_entries (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  person_id BIGINT UNSIGNED NOT NULL,
  type VARCHAR(10) NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  entry_date DATE NOT NULL,
  payment_mode VARCHAR(30) NOT NULL DEFAULT 'cash',
  notes VARCHAR(500) NULL,
  created_at TIMESTAMP NULL,
  updated_at TIMESTAMP NULL,
  KEY udhari_entries_person_id_entry_date_index (person_id, entry_date),
  KEY udhari_entries_entry_date_index (entry_date),
  CONSTRAINT udhari_entries_person_id_foreign FOREIGN KEY (person_id) REFERENCES udhari_people (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS cash_balances (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  cash DECIMAL(14,2) NOT NULL DEFAULT 0,
  bank DECIMAL(14,2) NOT NULL DEFAULT 0,
  counted_on DATE NOT NULL,
  created_at TIMESTAMP NULL,
  updated_at TIMESTAMP NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE payments ADD COLUMN IF NOT EXISTS waived_amount DECIMAL(12,2) NOT NULL DEFAULT 0 AFTER amount;
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS resumed_on DATE NULL AFTER next_due_date;

INSERT INTO migrations (migration, batch)
  SELECT '2026_12_24_000001_add_partial_payments_to_payments_table', b FROM (SELECT COALESCE(MAX(batch), 0) + 1 AS b FROM migrations) x
  WHERE NOT EXISTS (SELECT 1 FROM migrations WHERE migration = '2026_12_24_000001_add_partial_payments_to_payments_table');
INSERT INTO migrations (migration, batch)
  SELECT '2026_12_24_000002_add_projects_hosting_daily_summary', b FROM (SELECT COALESCE(MAX(batch), 0) + 1 AS b FROM migrations) x
  WHERE NOT EXISTS (SELECT 1 FROM migrations WHERE migration = '2026_12_24_000002_add_projects_hosting_daily_summary');
INSERT INTO migrations (migration, batch)
  SELECT '2026_12_25_000001_create_money_tables', b FROM (SELECT COALESCE(MAX(batch), 0) + 1 AS b FROM migrations) x
  WHERE NOT EXISTS (SELECT 1 FROM migrations WHERE migration = '2026_12_25_000001_create_money_tables');
