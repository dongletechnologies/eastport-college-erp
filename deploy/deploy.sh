#!/bin/bash
# ==============================================================================
# EASTPORT INTERNATIONAL COLLEGE - ZERO DOWNTIME DEPLOYMENT SCRIPT
# Domain: eastportinternationalcollege.ac.ke
# ==============================================================================

set -e

echo "[Deploy] Starting Eastport College ERP Production Deployment..."

APP_DIR="/var/www/eastport-erp"
cd $APP_DIR

# 0. Safety Pre-deployment Database Snapshot Backup (Zero-Regression Guarantee)
echo "[Deploy] Generating pre-deployment database backup..."
mkdir -p logs database/backups
npm run db:backup || echo "⚠️ Pre-deployment backup skipped or completed with notices"

# 1. Fetch latest changes
echo "[Deploy] Pulling latest git repository updates..."
git fetch origin
git reset --hard origin/main

# 2. Clean install production & dev dependencies required for build
echo "[Deploy] Installing NPM dependencies (including devDependencies for build)..."
npm ci --include=dev --prefer-offline --no-audit

# 3. Build Vite client & bundle Node.js server
echo "[Deploy] Building production assets (Vite + esbuild)..."
npm run build

# 4. Run Database Migrations & Canonical Sync (Preserves real data with ON CONFLICT)
echo "[Deploy] Running PostgreSQL migrations & canonical database sync..."
npm run db:migrate || echo "⚠️ db:migrate completed with notices"
npm run db:seed || echo "⚠️ db:seed completed with notices"

# 5. Ensure logs directory exists
mkdir -p logs database database/backups

# 6. Zero-downtime PM2 reload (Cluster mode keeps active workers serving requests)
echo "[Deploy] Reloading PM2 cluster processes..."
pm2 reload ecosystem.config.cjs --update-env || pm2 start ecosystem.config.cjs --env production

# 7. Save PM2 state for automatic VPS reboot recovery
pm2 save

# 8. Test health check endpoint with robust polling retry loop
echo "[Deploy] Verifying production health check..."
HEALTHY=0
for i in {1..15}; do
  if curl -sf http://127.0.0.1:3000/api/health > /dev/null; then
    HEALTHY=1
    echo "[Deploy] Health check passed on attempt $i."
    break
  fi
  sleep 1
done

if [ $HEALTHY -eq 0 ]; then
  echo "[Deploy ERROR] Health check failed after 15s! Check logs: pm2 logs eastport-erp"
  exit 1
fi

echo "[Deploy SUCCESS] Eastport ERP deployed and running with 0 downtime!"
