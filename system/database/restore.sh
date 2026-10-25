#!/usr/bin/env bash
# =============================================================================
# Eastport International College - Database Restore Script
# Restores a compressed SQL dump (.sql.gz or .sql) into PostgreSQL
# =============================================================================

set -e

DB_NAME="${PGDATABASE:-eastport_erp}"
DB_USER="${PGUSER:-eastport_user}"
DB_PASS="${PGPASSWORD:-Eastport2026SecurePass!}"
DB_HOST="${PGHOST:-127.0.0.1}"
DB_PORT="${PGPORT:-5432}"

if [ -z "$1" ]; then
    echo "Usage: bash system/database/restore.sh <path-to-backup-file.sql.gz>"
    echo "Example: bash system/database/restore.sh system/database/backups/eastport_backup_2026-09-16.sql.gz"
    exit 1
fi

BACKUP_FILE="$1"

if [ ! -f "$BACKUP_FILE" ]; then
    echo "❌ Error: Backup file '$BACKUP_FILE' does not exist."
    exit 1
fi

echo "======================================================"
echo "⚠️  WARNING: Restoring Database '$DB_NAME'"
echo "Source File: $BACKUP_FILE"
echo "======================================================"
read -p "Are you sure you want to restore and overwrite the current database? (y/N): " CONFIRM
if [[ "$CONFIRM" != "y" && "$CONFIRM" != "Y" ]]; then
    echo "Restore cancelled."
    exit 0
fi

echo " Restoring database from backup..."
if [[ "$BACKUP_FILE" == *.gz ]]; then
    gunzip -c "$BACKUP_FILE" | PGPASSWORD="$DB_PASS" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME"
else
    PGPASSWORD="$DB_PASS" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -f "$BACKUP_FILE"
fi

echo " Database restore completed successfully!"
