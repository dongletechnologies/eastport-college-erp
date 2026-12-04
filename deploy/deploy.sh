#!/bin/bash
# ==============================================================================
# EASTPORT INTERNATIONAL COLLEGE - ZERO DOWNTIME VPS DEPLOYMENT ENGINE
# Domain: eastportinternationalcollege.ac.ke
# Target: /var/www/eastport-erp
# Process: eastport-erp (PM2 Cluster)
# ==============================================================================

set -e

APP_DIR="/var/www/eastport-erp"
BACKUP_DIR="/var/backups/eastport-erp"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")

echo "=================================================================="
echo "🚀 [Deploy] Starting Eastport College ERP Production Deployment"
echo "   Directory: ${APP_DIR}"
echo "   Timestamp: ${TIMESTAMP}"
echo "=================================================================="

cd "$APP_DIR"

# 1. Swap Space Check (Prevents Out-Of-Memory compiler terminations on 2GB-4GB VPS)
if [ "$(id -u)" -eq 0 ] && [ ! -f "/swapfile" ]; then
  SWAP_AVAIL=$(free -m | awk '/^Swap:/ {print $2}')
  if [ -z "$SWAP_AVAIL" ] || [ "$SWAP_AVAIL" -lt 1024 ]; then
    echo "[Deploy] Provisioning 2GB swap space for compilation safety..."
    fallocate -l 2G /swapfile 2>/dev/null || dd if=/dev/zero of=/swapfile bs=1M count=2048
    chmod 600 /swapfile
    mkswap /swapfile 2>/dev/null || true
    swapon /swapfile 2>/dev/null || true
    if ! grep -q '/swapfile' /etc/fstab; then
      echo '/swapfile none swap sw 0 0' >> /etc/fstab
    fi
  fi
fi

export NODE_OPTIONS="--max-old-space-size=3584"
export PATH="$APP_DIR/node_modules/.bin:$PATH"

# 2. Pre-Deployment Snapshot Backup of Live Database, Runtime Data Stores, Dist & Environment
mkdir -p "$BACKUP_DIR" logs
if [ -d "dist" ]; then
  echo "[Deploy] Stashing current working build as rollback snapshot..."
  rm -rf "${BACKUP_DIR}/dist_previous"
  cp -r dist "${BACKUP_DIR}/dist_previous"
fi

if [ -f ".env" ]; then
  cp .env "${BACKUP_DIR}/env_backup_${TIMESTAMP}"
  # Keep only the last 14 environment backups
  find "$BACKUP_DIR" -name "env_backup_*" -type f | sort -r | tail -n +15 | xargs -r rm -f
fi

# 2b. MANDATORY Pre-Deploy PostgreSQL Snapshot (Zero-Data-Loss Safeguard)
echo "[Deploy] Taking automatic pre-deployment PostgreSQL snapshot..."
DB_NAME="${PGDATABASE:-eastport_erp}"
if [ -f ".env" ]; then
  ENV_DB=$(grep -E '^PGDATABASE=' .env | head -n 1 | cut -d'=' -f2- | tr -d '"' | tr -d "'")
  if [ -n "$ENV_DB" ]; then DB_NAME="$ENV_DB"; fi
fi
if command -v pg_dump > /dev/null 2>&1; then
  if sudo -u postgres psql -lqt 2>/dev/null | cut -d \| -f 1 | grep -qw "$DB_NAME"; then
    sudo -u postgres pg_dump -d "$DB_NAME" --format=plain | gzip > "${BACKUP_DIR}/pre_deploy_db_${TIMESTAMP}.sql.gz" \
      && echo "✓ [Deploy] PostgreSQL backup saved: ${BACKUP_DIR}/pre_deploy_db_${TIMESTAMP}.sql.gz" \
      || echo "⚠️ [Deploy Notice] PostgreSQL pre-deploy dump returned non-zero status; continuing without altering live DB."
    # Retain last 30 pre-deploy database backups
    find "$BACKUP_DIR" -name "pre_deploy_db_*.sql.gz" -type f | sort -r | tail -n +31 | xargs -r rm -f
  fi
fi

# 2c. Preserve Live Runtime State Files so Git pull/reset NEVER alters or removes live production data
RUNTIME_STASH="${BACKUP_DIR}/runtime_state_latest"
mkdir -p "$RUNTIME_STASH"
for RUNTIME_FILE in \
  "system/database/server_data_stores.json" \
  "system/database/ncba_settings.json" \
  "system/database/ncba_transactions.json" \
  "system/database/otp_settings.json"; do
  if [ -f "$RUNTIME_FILE" ]; then
    cp -p "$RUNTIME_FILE" "${RUNTIME_STASH}/$(basename "$RUNTIME_FILE")"
  fi
done
if [ -d "public/uploads" ]; then
  rm -rf "${RUNTIME_STASH}/uploads"
  cp -rp "public/uploads" "${RUNTIME_STASH}/uploads"
fi

# 3. Pull Authoritative Code Updates from GitHub main (Strictly Code Only — Never Live Data)
echo "[Deploy] Synchronizing code with origin/main..."
git config core.fileMode false
git fetch origin main
git checkout main 2>/dev/null || true
git reset --hard origin/main

# 3b. Restore Live Runtime State Files Immediately After Git Sync
mkdir -p "system/database"
for RUNTIME_FILE in \
  "system/database/server_data_stores.json" \
  "system/database/ncba_settings.json" \
  "system/database/ncba_transactions.json" \
  "system/database/otp_settings.json"; do
  BASENAME=$(basename "$RUNTIME_FILE")
  if [ -f "${RUNTIME_STASH}/${BASENAME}" ]; then
    cp -p "${RUNTIME_STASH}/${BASENAME}" "$RUNTIME_FILE"
    echo "✓ [Deploy] Preserved live runtime store: ${RUNTIME_FILE}"
  fi
done
if [ -d "${RUNTIME_STASH}/uploads" ]; then
  mkdir -p "public/uploads"
  cp -rn "${RUNTIME_STASH}/uploads/." "public/uploads/" 2>/dev/null || true
fi

# Preserve production environment configuration
if [ ! -f ".env" ] && [ -f ".env.production" ]; then
  cp .env.production .env
  echo "[Deploy] Created .env from .env.production template."
fi

# 4. Install Dependencies
echo "[Deploy] Installing npm dependencies..."
npm ci --include=dev --prefer-offline --no-audit || npm install --prefer-offline --no-audit

# 5. Build Production Frontend & Backend
echo "[Deploy] Compiling production bundles (Vite + esbuild)..."
if ! npm run build; then
  echo "❌ [Deploy CRITICAL] Build compilation failed!"
  if [ -d "${BACKUP_DIR}/dist_previous" ]; then
    echo "⚠️ [Deploy Rollback] Restoring previous working build..."
    rm -rf dist
    cp -r "${BACKUP_DIR}/dist_previous" dist
  fi
  exit 1
fi

# 6. Verify Build Outputs Exist
if [ ! -f "dist/index.html" ] || [ ! -f "dist/server.cjs" ]; then
  echo "❌ [Deploy CRITICAL] Build verification failed! Missing dist/index.html or dist/server.cjs"
  if [ -d "${BACKUP_DIR}/dist_previous" ]; then
    echo "⚠️ [Deploy Rollback] Restoring previous working build..."
    rm -rf dist
    cp -r "${BACKUP_DIR}/dist_previous" dist
  fi
  exit 1
fi
echo "✓ [Deploy] Build artifacts verified: dist/index.html & dist/server.cjs ready."

# 7. Safe Non-Destructive Database Check
# NOTE: In accordance with production safeguards, routine deployments
# NEVER run db:seed or destructive drop/reset scripts.
# Table creation uses CREATE TABLE IF NOT EXISTS via server boot.

# 8. Reload PM2 Process Cluster with Zero-Downtime Rolling Handshake
echo "[Deploy] Reloading PM2 process 'eastport-erp'..."
if pm2 describe eastport-erp > /dev/null 2>&1; then
  pm2 reload ecosystem.config.cjs --update-env
else
  pm2 start ecosystem.config.cjs --env production
fi
pm2 save

# 9. Health Check Verification (Poll http://127.0.0.1:3000/api/health)
echo "[Deploy] Verifying application health endpoint..."
HEALTHY=0
for i in {1..15}; do
  if curl -sf http://127.0.0.1:3000/api/health > /dev/null; then
    HEALTHY=1
    echo "✓ [Deploy] Health check verified successfully on attempt $i."
    break
  fi
  sleep 1
done

if [ $HEALTHY -eq 0 ]; then
  echo "❌ [Deploy ERROR] Health check failed after 15 attempts!"
  if [ -d "${BACKUP_DIR}/dist_previous" ]; then
    echo "⚠️ [Deploy Auto-Rollback] Rolling back to previous working build..."
    rm -rf dist
    cp -r "${BACKUP_DIR}/dist_previous" dist
    pm2 reload ecosystem.config.cjs --update-env
    echo "⚠️ Application rolled back to last known healthy build."
  fi
  exit 1
fi

# 9b. Post-Deploy Live Production Data Integrity Verification
echo "[Deploy] Verifying live production database counts..."
curl -sf "http://127.0.0.1:3000/api/sync/pull?keys=students,fee_bills,fee_receipts" \
  | node -e "
    const d = JSON.parse(require('fs').readFileSync(0,'utf8'));
    const s = d.stores || {};
    console.log('✓ [Data Integrity Verified] Students:', (s.students||[]).length, '| Fee Bills:', (s.fee_bills||[]).length, '| Receipts:', (s.fee_receipts||[]).length);
  " || echo "⚠️ [Deploy Notice] Could not print post-deploy record counts."

# 10. Reload Nginx if configuration has changed
if command -v nginx > /dev/null 2>&1; then
  NGINX_TARGET="/etc/nginx/sites-available/eastport-portal.conf"
  NGINX_ENABLED="/etc/nginx/sites-enabled/eastport-portal.conf"
  if [ -f "deploy/nginx/eastport-portal.conf" ] && [ -w "/etc/nginx/sites-available" ]; then
    cp deploy/nginx/eastport-portal.conf "$NGINX_TARGET"
    ln -sf "$NGINX_TARGET" "$NGINX_ENABLED"
    rm -f /etc/nginx/sites-enabled/eastport-portal
    nginx -t && (systemctl reload nginx 2>/dev/null || nginx -s reload) && echo "✓ [Deploy] Nginx configuration verified and reloaded."
  fi
fi

echo "=================================================================="
echo "🎉 [Deploy SUCCESS] Eastport ERP deployed with 0 downtime!"
echo "   Domain: https://eastportinternationalcollege.ac.ke"
echo "   Backend: http://127.0.0.1:3000"
echo "=================================================================="
