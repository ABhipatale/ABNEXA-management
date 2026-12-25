-- Money, udhari and balance upgrade for an existing database (same as migration 2026_12_25_000001).
-- Run once in phpMyAdmin if you cannot run `php artisan migrate` on the server.
-- Take a backup first (phpMyAdmin -> Export). Needs upgrade_partial_payments.sql to have been run before.
CREATE TABLE transactions (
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

CREATE TABLE udhari_people (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  mobile VARCHAR(20) NULL,
  settle_on DATE NULL,
  notes TEXT NULL,
  created_at TIMESTAMP NULL,
  updated_at TIMESTAMP NULL,
  KEY udhari_people_name_index (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE udhari_entries (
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

CREATE TABLE cash_balances (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  cash DECIMAL(14,2) NOT NULL DEFAULT 0,
  bank DECIMAL(14,2) NOT NULL DEFAULT 0,
  counted_on DATE NOT NULL,
  created_at TIMESTAMP NULL,
  updated_at TIMESTAMP NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE payments ADD COLUMN waived_amount DECIMAL(12,2) NOT NULL DEFAULT 0 AFTER amount;
ALTER TABLE subscriptions ADD COLUMN resumed_on DATE NULL AFTER next_due_date;

INSERT INTO migrations (migration, batch)
  SELECT '2026_12_25_000001_create_money_tables', COALESCE(MAX(batch), 0) + 1 FROM migrations;
