#!/usr/bin/env bash
# -> ../managemant_laravel.zip : contents of the managemant_laravel folder ONLY (extract straight into it).
# First install: ./build-backend-zip.sh    Update of a live server: UPDATE=1 ./build-backend-zip.sh
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; OUT="$(mktemp -d)/app"; mkdir -p "$OUT"
rsync -a --exclude vendor --exclude node_modules --exclude .env --exclude 'database/*.sqlite' --exclude tests --exclude public \
  --exclude 'storage/logs/*' --exclude 'storage/framework/*/*' --exclude 'storage/app/public/*' "$ROOT/backend/" "$OUT/"
mkdir -p "$OUT"/storage/{logs,app/public,framework/{cache/data,sessions,views}} "$OUT/bootstrap/cache"
(cd "$OUT" && composer install --no-dev --optimize-autoloader --no-interaction --quiet)
# UPDATE=1: for a server that is already live -> no .env in the zip, so the server's own .env (DB password, APP_KEY) is kept.
if [ "${UPDATE:-0}" != "1" ]; then
  sed "s|__APP_KEY__|base64:$(openssl rand -base64 32)|" "$ROOT/deploy/hostinger-backend/env.production" > "$OUT/.env"
fi
rm -f "$OUT"/bootstrap/cache/*.php  # never ship locally cached config/routes/packages
rm -f "$ROOT/managemant_laravel.zip" "$ROOT/abnexa-backend-hostinger.zip"
(cd "$OUT" && zip -qr "$ROOT/managemant_laravel.zip" . -x '.DS_Store')
echo "done: $ROOT/managemant_laravel.zip"
