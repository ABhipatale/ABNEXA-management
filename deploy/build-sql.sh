#!/usr/bin/env bash
# -> ../abnexa_database_clean.sql and ../abnexa_database_demo.sql (needs local MySQL/XAMPP)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
MYSQL=${MYSQL:-/Applications/XAMPP/xamppfiles/bin/mysql}; DUMP=${DUMP:-/Applications/XAMPP/xamppfiles/bin/mysqldump}; T=abnexa_pkg_tmp
mk() { $MYSQL -uroot -e "DROP DATABASE IF EXISTS $1; CREATE DATABASE $1 CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"; }
mk $T; (cd "$ROOT/backend" && DB_CONNECTION=mysql DB_DATABASE=$T php artisan migrate --force --no-interaction >/dev/null)
{ $DUMP -uroot --no-data --skip-comments $T; $DUMP -uroot --no-create-info --skip-comments $T migrations; } > "$ROOT/.schema.tmp"
HASH=$(php -r 'echo password_hash("ChangeMe@123", PASSWORD_BCRYPT);')
{ cat "$ROOT/.schema.tmp"; echo "INSERT INTO users (name,email,mobile,password,created_at,updated_at) VALUES ('Owner','admin@abnexa.test','','$HASH',NOW(),NOW());"; } > "$ROOT/abnexa_database_clean.sql"
mk ${T}_demo; (cd "$ROOT/backend" && DB_CONNECTION=mysql DB_DATABASE=${T}_demo php artisan migrate:fresh --seed --force --no-interaction >/dev/null)
{ cat "$ROOT/.schema.tmp"; $DUMP -uroot --no-create-info --skip-comments --complete-insert ${T}_demo users clients services subscriptions payments payment_reminders reminder_logs service_activities notification_settings notification_logs transactions udhari_people udhari_entries cash_balances; } > "$ROOT/abnexa_database_demo.sql"
# Newer MariaDB dumps start with a "sandbox mode" line that phpMyAdmin and MySQL cannot read.
for f in clean demo; do sed -i.bak '/enable the sandbox mode/d' "$ROOT/abnexa_database_$f.sql" && rm "$ROOT/abnexa_database_$f.sql.bak"; done
for f in clean demo; do { echo "-- DANGER: for a NEW, EMPTY database only. This file deletes the existing tables first. Never import it on a live site."; cat "$ROOT/abnexa_database_$f.sql"; } > "$ROOT/.sql.tmp" && mv "$ROOT/.sql.tmp" "$ROOT/abnexa_database_$f.sql"; done
rm "$ROOT/.schema.tmp"; $MYSQL -uroot -e "DROP DATABASE $T; DROP DATABASE ${T}_demo"; echo "done: SQL files in $ROOT"
