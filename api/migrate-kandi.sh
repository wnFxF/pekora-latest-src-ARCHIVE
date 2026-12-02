#!/bin/sh
set -eu

SCRIPT_DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
cd "$SCRIPT_DIR"

: "${KANDI_DB_PASSWORD:?Set KANDI_DB_PASSWORD to the password for PostgreSQL role kandi}"
export KANDI_DB_HOST="${KANDI_DB_HOST:-127.0.0.1}"
export KANDI_DB_PORT="${KANDI_DB_PORT:-5432}"
export KANDI_DB_NAME="${KANDI_DB_NAME:-kandi}"
export KANDI_DB_USER="${KANDI_DB_USER:-kandi}"

if [ "$KANDI_DB_NAME" != "kandi" ]; then
    echo "Refusing to migrate database '$KANDI_DB_NAME'. This script is specifically for the Kandi database." >&2
    exit 1
fi

if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
    echo "Node.js and npm are required. Install them before running migrations." >&2
    exit 1
fi

echo "Target PostgreSQL: $KANDI_DB_USER@$KANDI_DB_HOST:$KANDI_DB_PORT/$KANDI_DB_NAME"
echo "Installing API migration dependencies if needed..."
if [ ! -x node_modules/.bin/knex ]; then
    npm ci
fi

mkdir -p public/images

echo "Applying pending Kandi database migrations..."
npx --no-install knex migrate:latest --knexfile knexfile.js
