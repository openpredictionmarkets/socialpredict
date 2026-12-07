#!/bin/sh
set -eu

TEMPLATE="/app/public/env-config.js.template"
TARGET="/app/public/env-config.js"

# Defaults if not set
: "${DOMAIN_URL:=http://localhost}"
: "${API_URL:=http://localhost:8080}"

if [ -f "$TEMPLATE" ]; then
  cp "$TEMPLATE" "$TARGET"

  sed -i "s|\${DOMAIN_URL:-http://localhost}|${DOMAIN_URL}|g" "$TARGET"
  sed -i "s|\${API_URL:-http://localhost:8080}|${DOMAIN_URL}:${BACKEND_PORT}|g" "$TARGET"
fi

# node_modules is a named volume, filled from the image when it is created and
# kept across restarts, so it can be older than the mounted package-lock.json.
LOCK_STAMP="/app/node_modules/.package-lock.sha256"
if ! sha256sum -c "$LOCK_STAMP" >/dev/null 2>&1; then
  echo "node_modules does not match package-lock.json; running npm ci..."
  npm ci --no-audit --no-fund
  sha256sum /app/package-lock.json > "$LOCK_STAMP"
fi

exec npm run start
