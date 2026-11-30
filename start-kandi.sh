#!/usr/bin/env bash
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FRONTEND="$ROOT/frontend"
ADMIN="$ROOT/admin"
WEBSITE="$ROOT/Roblox/Roblox.Website"
APPSETTINGS="$WEBSITE/appsettings.json"
LOG_DIR="$ROOT/.run-logs"

if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo "Node.js and npm are required. Install them first."
  exit 1
fi
if ! command -v dotnet >/dev/null 2>&1; then
  echo ".NET 8 SDK is required. Install it first."
  exit 1
fi
if [ ! -f "$APPSETTINGS" ]; then
  cp "$WEBSITE/appsettings.example.json" "$APPSETTINGS"
  echo "Created appsettings.json from the example."
  echo "Configure PostgreSQL, Redis, and every CHANGE_ME secret, then run this script again."
  exit 1
fi
if grep -q "CHANGE_ME" "$APPSETTINGS"; then
  echo "appsettings.json still contains CHANGE_ME values. Replace all placeholders before starting."
  exit 1
fi

mkdir -p "$LOG_DIR"

echo "[1/4] Installing and building Kandi React frontend..."
cd "$FRONTEND"
npm ci
npm run build

echo "[2/4] Building and installing the authenticated native admin panel..."
cd "$ADMIN"
npm install
npm run build:server

echo "[3/4] Building ASP.NET backend..."
cd "$ROOT/Roblox"
dotnet build Roblox.sln

echo "[4/4] Starting Kandi services..."
cd "$FRONTEND"
npm run start -- -H 127.0.0.1 -p 3000 > "$LOG_DIR/frontend.log" 2>&1 &
NEXT_PID=$!

cleanup() {
  kill "$NEXT_PID" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

sleep 3
if ! kill -0 "$NEXT_PID" 2>/dev/null; then
  echo "React frontend failed to start. Check $LOG_DIR/frontend.log"
  exit 1
fi

cd "$WEBSITE"
echo "Kandi frontend: http://127.0.0.1:3000 (internal)"
echo "Kandi website:  http://127.0.0.1:5000"
echo "Frontend log:   $LOG_DIR/frontend.log"
dotnet run --no-build --urls "http://0.0.0.0:5000"
