#!/usr/bin/env bash
# -> ../abnexa-backend-update.zip : new backend code for a site that is ALREADY live.
# Holds no .env, no storage/ and no database files, so extracting it over managemant_laravel keeps the live settings and data.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; OUT="$(mktemp -d)/app"; ZIP="$ROOT/abnexa-backend-update.zip"; mkdir -p "$OUT"
rsync -a --exclude vendor --exclude node_modules --exclude '.env*' --exclude '*.sqlite*' --exclude tests --exclude public --exclude '.phpunit*' \
  --exclude '/storage' --exclude '/bootstrap/cache/*' "$ROOT/backend/" "$OUT/"
mkdir -p "$OUT/bootstrap/cache"
(cd "$OUT" && composer install --no-dev --optimize-autoloader --no-interaction --no-scripts --quiet)
rm -f "$ZIP"; (cd "$OUT" && zip -qr "$ZIP" . -x '.DS_Store')
if unzip -Z1 "$ZIP" | grep -E '(^|/)\.env|^storage/|\.sqlite'; then echo "STOP: the zip holds settings or data" >&2; rm "$ZIP"; exit 1; fi
echo "done: $ZIP"
