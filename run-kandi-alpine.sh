#!/usr/bin/env sh
set -eu

ROOT="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"
PROJECT_DIR="$ROOT/Roblox/Roblox.Website"

if ! command -v dotnet >/dev/null 2>&1; then
  echo "ERROR: .NET SDK 8 is required. Install the .NET 8 SDK for your Alpine architecture first." >&2
  exit 1
fi

if ! dotnet --list-sdks | grep -q '^8\.'; then
  echo "ERROR: .NET 8 SDK was not found. This backend targets net8.0." >&2
  exit 1
fi

if [ ! -f "$PROJECT_DIR/appsettings.json" ]; then
  cp "$PROJECT_DIR/appsettings.example.json" "$PROJECT_DIR/appsettings.json"
  echo "Created appsettings.json from the example."
  echo "Edit Postgres, Redis, hCaptcha keys, directories and secrets, then run this script again."
  exit 1
fi

mkdir -p "$PROJECT_DIR/data/assets" "$PROJECT_DIR/data/storage" "$PROJECT_DIR/data/thumbnails" \
  "$PROJECT_DIR/data/group-icons" "$PROJECT_DIR/data/xml-templates" "$PROJECT_DIR/data/json" \
  "$PROJECT_DIR/data/scripts" "$PROJECT_DIR/data/admin-bundle" \
  "$PROJECT_DIR/data/economy-chat-bundle" "$PROJECT_DIR/data/rcc-lua" "$PROJECT_DIR/Public"

cd "$PROJECT_DIR"
dotnet restore Roblox.Website.csproj
export ASPNETCORE_URLS="${ASPNETCORE_URLS:-http://127.0.0.1:5000}"
exec dotnet run --project Roblox.Website.csproj
