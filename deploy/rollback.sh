#!/bin/bash
# ==============================================================================
# EASTPORT INTERNATIONAL COLLEGE — RAPID ROLLBACK ENGINE
# Reverts to the previous working build or a specific timestamped snapshot.
# ==============================================================================

set -e

APP_DIR="/var/www/eastport-erp"
BACKUP_DIR="/var/backups/eastport-erp"
SNAPSHOT_ROOT="${BACKUP_DIR}/snapshots"

echo "=================================================================="
echo "⏪ [Rollback] Initiating Eastport College ERP Emergency Rollback"
echo "=================================================================="

cd "$APP_DIR"

if [ -n "$1" ] && [ -d "$1" ]; then
  # Specific snapshot path provided
  SNAPSHOT_DIR="$1"
  echo "[Rollback] Restoring from specified snapshot: ${SNAPSHOT_DIR}"
  if [ -f "${SNAPSHOT_DIR}/app_env_"*.env ]; then
    LATEST_ENV=$(ls -1t "${SNAPSHOT_DIR}"/app_env_*.env | head -n 1)
    cp "$LATEST_ENV" "${APP_DIR}/.env"
    echo "✓ [Rollback] Restored .env from snapshot."
  fi
  # If DB archive exists and user requested DB restore
  if [ "$2" == "--with-db" ]; then
    DB_ARCHIVE=$(ls -1t "${SNAPSHOT_DIR}"/database_*.sql.gz | head -n 1)
    if [ -f "$DB_ARCHIVE" ]; then
      echo "⚠️ [Rollback] Restoring database from: ${DB_ARCHIVE}..."
      gunzip < "$DB_ARCHIVE" | sudo -u postgres psql -d eastport_erp
      echo "✓ [Rollback] Database restored."
    fi
  fi
elif [ -d "${BACKUP_DIR}/dist_previous" ]; then
  # Fast rollback to immediately previous compiled build
  echo "[Rollback] Restoring last working 'dist' build snapshot..."
  rm -rf dist
  cp -r "${BACKUP_DIR}/dist_previous" dist
  echo "✓ [Rollback] Working dist restored."
else
  # Locate latest full snapshot
  LATEST_SNAPSHOT=$(ls -1td "${SNAPSHOT_ROOT}"/snapshot_* 2>/dev/null | head -n 1)
  if [ -n "$LATEST_SNAPSHOT" ] && [ -d "$LATEST_SNAPSHOT" ]; then
    echo "[Rollback] Found latest snapshot: ${LATEST_SNAPSHOT}"
    if [ -f "${LATEST_SNAPSHOT}/app_files_"*.tar.gz ]; then
      APP_TAR=$(ls -1t "${LATEST_SNAPSHOT}"/app_files_*.tar.gz | head -n 1)
      tar -xzf "$APP_TAR" -C /var/www
      echo "✓ [Rollback] Restored application files from archive."
    fi
  else
    echo "❌ [Rollback Error] No previous build or snapshot found to roll back to!"
    exit 1
  fi
fi

# Reload PM2 process cluster
echo "[Rollback] Reloading PM2 process 'eastport-erp'..."
pm2 reload ecosystem.config.cjs --update-env || pm2 restart ecosystem.config.cjs
pm2 save

# Verify health
echo "[Rollback] Verifying health check on port 3000..."
HEALTHY=0
for i in {1..10}; do
  if curl -sf http://127.0.0.1:3000/api/health > /dev/null; then
    HEALTHY=1
    echo "✓ [Rollback] Health check passed on attempt $i."
    break
  fi
  sleep 1
done

if [ $HEALTHY -eq 1 ]; then
  echo "=================================================================="
  echo "🎉 [Rollback SUCCESS] Application successfully restored and online!"
  echo "=================================================================="
else
  echo "❌ [Rollback Notice] Health check timed out. Check: pm2 logs eastport-erp"
  exit 1
fi
