#!/usr/bin/env bash
# =============================================================================
# Eastport International College - Automated Production Database Backup
# Compresses SQL dumps into /system/database/backups/ with retention policy
# =============================================================================

set -e

DB_NAME="${PGDATABASE:-eastport_erp}"
DB_USER="${PGUSER:-eastport_user}"
DB_PASS="${PGPASSWORD:-Eastport2026SecurePass!}"
DB_HOST="${PGHOST:-127.0.0.1}"
DB_PORT="${PGPORT:-5432}"

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKUP_DIR="$DIR/backups"
TIMESTAMP=$(date +"%Y-%m-%d_%H-%M-%S")
BACKUP_FILE="$BACKUP_DIR/eastport_backup_${TIMESTAMP}.sql.gz"

mkdir -p "$BACKUP_DIR"

echo "======================================================"
echo "📦 Starting Automated PostgreSQL Backup..."
echo "Timestamp: $TIMESTAMP"
echo "Target:    $BACKUP_FILE"
echo "======================================================"

PGPASSWORD="$DB_PASS" pg_dump -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" \
  --clean --if-exists --no-owner --no-privileges | gzip > "$BACKUP_FILE"

SIZE=$(du -h "$BACKUP_FILE" | cut -f1)
echo " Backup created successfully! Size: $SIZE"

# Retention Policy: Delete backups older than 30 days
echo "🧹 Pruning backups older than 30 days..."
find "$BACKUP_DIR" -type f -name "eastport_backup_*.sql.gz" -mtime +30 -exec rm {} \;

echo " Backup process finished."
