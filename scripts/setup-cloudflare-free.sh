#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# Maxora Shop BD — One-Command Cloudflare Free-Tier Setup & Deploy Script
# ------------------------------------------------------------------------------
# Provisions:
#   - Cloudflare D1 Free Tier (5M reads/day, 100k writes/day, 5 GB storage)
#   - Cloudflare R2 Free Tier (10 GB storage, $0 egress)
#   - Cloudflare Workers Free Tier (100k requests/day + Edge Caching enabled)
# ==============================================================================

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CF_DIR="${ROOT_DIR}/cloudflare"
WRANGLER_TOML="${CF_DIR}/wrangler.toml"
DB_NAME="maxora-shop-db"
BUCKET_NAME="maxora-shop-media"

echo "============================================================"
echo " Maxora Shop BD — Cloudflare Free-Tier Setup"
echo "============================================================"

if ! command -v npx >/dev/null 2>&1; then
  echo "Error: Node.js / npx is required. Please install Node.js 20+ first."
  exit 1
fi

# 1. Verify Cloudflare login
echo "[1/6] Checking Cloudflare Wrangler authentication..."
if ! (cd "${CF_DIR}" && npx wrangler whoami >/dev/null 2>&1); then
  echo "Not logged in. Opening Cloudflare login..."
  (cd "${CF_DIR}" && npx wrangler login)
fi

# 2. Ensure D1 database exists and resolve its UUID
echo "[2/6] Ensuring free-tier D1 database '${DB_NAME}' exists..."
D1_LIST_JSON="$(cd "${CF_DIR}" && npx wrangler d1 list --json 2>/dev/null || echo "[]")"
DB_ID="$(node -e '
  const list = JSON.parse(process.argv[1] || "[]");
  const match = Array.isArray(list) ? list.find((d) => d && d.name === process.argv[2]) : null;
  if (match && match.uuid) process.stdout.write(String(match.uuid));
' "${D1_LIST_JSON}" "${DB_NAME}")"

if [ -z "${DB_ID}" ]; then
  echo "Creating D1 database '${DB_NAME}'..."
  CREATE_OUT="$(cd "${CF_DIR}" && npx wrangler d1 create "${DB_NAME}")"
  echo "${CREATE_OUT}"
  D1_LIST_JSON="$(cd "${CF_DIR}" && npx wrangler d1 list --json 2>/dev/null || echo "[]")"
  DB_ID="$(node -e '
    const list = JSON.parse(process.argv[1] || "[]");
    const match = Array.isArray(list) ? list.find((d) => d && d.name === process.argv[2]) : null;
    if (match && match.uuid) process.stdout.write(String(match.uuid));
  ' "${D1_LIST_JSON}" "${DB_NAME}")"
fi

if [ -z "${DB_ID}" ]; then
  echo "Error: Could not resolve D1 database_id for '${DB_NAME}'. Run 'npx wrangler d1 list' to inspect."
  exit 1
fi

echo "Found D1 database_id: ${DB_ID}"

# 3. Auto-fill database_id in cloudflare/wrangler.toml
echo "[3/6] Updating cloudflare/wrangler.toml with D1 database_id..."
node -e '
  const fs = require("fs");
  const file = process.argv[1];
  const dbId = process.argv[2];
  const src = fs.readFileSync(file, "utf8");
  const updated = src.replace(/database_id\s*=\s*"[^"]*"/, `database_id = "${dbId}"`);
  if (updated === src && !src.includes(`database_id = "${dbId}"`)) {
    console.error("Failed to patch database_id in wrangler.toml");
    process.exit(1);
  }
  fs.writeFileSync(file, updated, "utf8");
' "${WRANGLER_TOML}" "${DB_ID}"

# 4. Ensure R2 media bucket exists
echo "[4/6] Ensuring free-tier R2 bucket '${BUCKET_NAME}' exists..."
if ! (cd "${CF_DIR}" && npx wrangler r2 bucket list 2>/dev/null | grep -q "${BUCKET_NAME}"); then
  (cd "${CF_DIR}" && npx wrangler r2 bucket create "${BUCKET_NAME}") || true
else
  echo "R2 bucket '${BUCKET_NAME}' already exists."
fi

# 5. Apply all D1 SQL migrations (0001..0010)
echo "[5/6] Applying D1 SQL migrations to remote database '${DB_NAME}'..."
(cd "${CF_DIR}" && npx wrangler d1 migrations apply "${DB_NAME}" --remote)

# 6. Deploy Cloudflare Worker
echo "[6/6] Deploying Cloudflare Worker 'maxora-shop-api'..."
(cd "${CF_DIR}" && npx wrangler deploy)

echo ""
echo "============================================================"
echo " Deployment Complete (100% Free-Tier Ready)"
echo "============================================================"
echo "Next 2 quick steps to finish live Admin Login:"
echo "  1. Custom Domain 'api.maxorabd.com' is auto-configured in wrangler.toml."
echo "     If you see Error 525, delete any old A/CNAME DNS record named 'api'"
echo "     in Cloudflare DNS first, then re-run 'cd cloudflare && npx wrangler deploy'."
echo "  2. Set your one-time bootstrap secret so you can create your Main Admin password:"
echo "     cd cloudflare && npx wrangler secret put ADMIN_BOOTSTRAP_SECRET"
echo "     Then open https://admin.maxorabd.com — the First-Time Admin Setup form"
echo "     will appear automatically!"
echo ""
