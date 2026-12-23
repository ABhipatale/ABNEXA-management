#!/usr/bin/env bash
# -> ../abnexa-frontend-hostinger.zip : everything that goes in public_html/management
#    (React build + Laravel entry index.php + combined .htaccess + uploads/)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; OUT="$(mktemp -d)"
(cd "$ROOT/frontend" && npm ci --silent && npx vite build >/dev/null)
cp -R "$ROOT/frontend/dist/." "$OUT/"
cp "$ROOT/deploy/hostinger-frontend/htaccess" "$OUT/.htaccess"
cp "$ROOT/deploy/hostinger-backend/index.php" "$OUT/index.php"
mkdir -p "$OUT/uploads"; printf '<FilesMatch "\\.(php|phtml|phar)$">\n  Require all denied\n</FilesMatch>\n' > "$OUT/uploads/.htaccess"
rm -f "$ROOT/abnexa-frontend-hostinger.zip"; (cd "$OUT" && zip -qr "$ROOT/abnexa-frontend-hostinger.zip" . -x '.DS_Store')
echo "done: $ROOT/abnexa-frontend-hostinger.zip"
