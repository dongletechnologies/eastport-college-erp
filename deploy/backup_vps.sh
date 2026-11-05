#!/bin/bash
# ==============================================================================
# EASTPORT INTERNATIONAL COLLEGE — COMPREHENSIVE VPS BACKUP SUITE
# Creates a verified, restorable snapshot before any cleanup or replacement.
# ==============================================================================

set -e

BACKUP_ROOT="/var/backups/eastport-erp/snapshots"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
SNAPSHOT_DIR="${BACKUP_ROOT}/snapshot_${TIMESTAMP}"
APP_DIR="/var/www/eastport-erp"

echo "=================================================================="
echo "🛡️  [Backup] Creating Comprehensive VPS Pre-Deployment Snapshot"
echo "   Target Snapshot: ${SNAPSHOT_DIR}"
echo "=================================================================="

mkdir -p "$SNAPSHOT_DIR"
chmod 700 "$SNAPSHOT_DIR"

# 1. PostgreSQL Database Dump (All schemas, tables, roles, and sequences)
echo "--> [1/5] Dumping PostgreSQL database..."
DB_NAME="${PGDATABASE:-eastport_erp}"
DB_USER="${PGUSER:-eastport_user}"

# Check which database exists (eastport_erp or postgres)
if sudo -u postgres psql -lqt | cut -d \| -f 1 | grep -qw "$DB_NAME"; then
  sudo -u postgres pg_dump -d "$DB_NAME" --clean --if-exists --format=plain | gzip > "${SNAPSHOT_DIR}/database_${DB_NAME}_${TIMESTAMP}.sql.gz"
  echo "✓ [Backup] Database '$DB_NAME' successfully dumped and compressed."
elif sudo -u postgres psql -lqt | cut -d \| -f 1 | grep -qw "eastport"; then
  sudo -u postgres pg_dump -d "eastport" --clean --if-exists --format=plain | gzip > "${SNAPSHOT_DIR}/database_eastport_${TIMESTAMP}.sql.gz"
  echo "✓ [Backup] Database 'eastport' successfully dumped and compressed."
else
  echo "⚠️ [Backup Notice] Default database '$DB_NAME' not found; dumping all cluster databases..."
  sudo -u postgres pg_dumpall --clean --if-exists | gzip > "${SNAPSHOT_DIR}/database_all_${TIMESTAMP}.sql.gz"
fi

# Verify archive integrity
DB_ARCHIVE=$(ls -1 "${SNAPSHOT_DIR}"/database_*.sql.gz | head -n 1)
if gzip -t "$DB_ARCHIVE" 2>/dev/null; then
  ARCHIVE_SIZE=$(du -h "$DB_ARCHIVE" | awk '{print $1}')
  echo "✓ [Backup Verified] Database archive integrity verified (${ARCHIVE_SIZE})."
else
  echo "❌ [Backup Error] Database archive verification failed!"
  exit 1
fi

# 2. Archive Environment Configuration (.env)
echo "--> [2/5] Archiving environment secrets & configuration..."
if [ -f "${APP_DIR}/.env" ]; then
  cp "${APP_DIR}/.env" "${SNAPSHOT_DIR}/app_env_${TIMESTAMP}.env"
  chmod 600 "${SNAPSHOT_DIR}/app_env_${TIMESTAMP}.env"
  echo "✓ [Backup] Application .env archived securely."
fi

# 3. Archive Application Code & Built Dist (Excluding node_modules to maintain high performance)
echo "--> [3/5] Archiving application code & build files..."
if [ -d "$APP_DIR" ]; then
  tar --exclude='node_modules' --exclude='.git' -czf "${SNAPSHOT_DIR}/app_files_${TIMESTAMP}.tar.gz" -C /var/www eastport-erp
  echo "✓ [Backup] Application files archived (${SNAPSHOT_DIR}/app_files_${TIMESTAMP}.tar.gz)."
fi

# 4. Archive Uploads & Storage Data
echo "--> [4/5] Archiving user uploads & local assets..."
if [ -d "${APP_DIR}/public/uploads" ]; then
  tar -czf "${SNAPSHOT_DIR}/uploads_${TIMESTAMP}.tar.gz" -C "${APP_DIR}/public" uploads
  echo "✓ [Backup] Uploads directory archived."
fi

# 5. Archive Nginx & PM2 Configurations
echo "--> [5/5] Archiving server configurations..."
mkdir -p "${SNAPSHOT_DIR}/server_configs"
if [ -f "/etc/nginx/sites-available/eastport-portal.conf" ]; then
  cp /etc/nginx/sites-available/eastport-portal.conf "${SNAPSHOT_DIR}/server_configs/nginx_eastport-portal.conf"
fi
if [ -f "/etc/nginx/sites-available/eastport-portal" ]; then
  cp /etc/nginx/sites-available/eastport-portal "${SNAPSHOT_DIR}/server_configs/nginx_eastport-portal"
fi
if command -v pm2 > /dev/null 2>&1; then
  pm2 dump 2>/dev/null || true
  if [ -f "$HOME/.pm2/dump.pm2" ]; then
    cp "$HOME/.pm2/dump.pm2" "${SNAPSHOT_DIR}/server_configs/pm2_dump.json" 2>/dev/null || true
  fi
fi
echo "✓ [Backup] Server configs archived."

# Write metadata manifest
cat << EOF > "${SNAPSHOT_DIR}/MANIFEST.txt"
EASTPORT COLLEGE ERP BACKUP MANIFEST
====================================
Timestamp: ${TIMESTAMP}
Date: $(date)
Server Hostname: $(hostname)
Database Archive: ${DB_ARCHIVE}
App Code Archive: ${SNAPSHOT_DIR}/app_files_${TIMESTAMP}.tar.gz
Environment File: ${SNAPSHOT_DIR}/app_env_${TIMESTAMP}.env

HOW TO RESTORE DATABASE IF NEEDED:
gunzip < ${DB_ARCHIVE} | sudo -u postgres psql -d ${DB_NAME}
====================================
EOF

echo ""
echo "=================================================================="
echo "🎉 [Backup Complete] VPS snapshot saved successfully!"
echo "   Location: ${SNAPSHOT_DIR}"
echo "   Manifest: ${SNAPSHOT_DIR}/MANIFEST.txt"
echo "=================================================================="
