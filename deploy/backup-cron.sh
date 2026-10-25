#!/bin/bash
# ==============================================================================
# AUTOMATED NIGHTLY DATABASE BACKUP & ROTATION SCRIPT
# For Eastport International College Portal
# ==============================================================================

set -e

BACKUP_DIR="/var/backups/eastport-erp"
PROJECT_DIR="/var/www/eastport-erp"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="${BACKUP_DIR}/eastport_db_${TIMESTAMP}.json"

mkdir -p ${BACKUP_DIR}

echo "[$(date)] Starting Eastport ERP Automated Database Backup..."

cd ${PROJECT_DIR}

# Execute database export script
if [ -f "scripts/export_database.ts" ]; then
    npx tsx scripts/export_database.ts --output "${BACKUP_FILE}"
elif [ -f "scripts/export_database.js" ]; then
    node scripts/export_database.js "${BACKUP_FILE}"
fi

# Gzip archive
gzip -f "${BACKUP_FILE}"
echo "[$(date)] Database backup created: ${BACKUP_FILE}.gz"

# Retention Policy: Delete backups older than 30 days
find ${BACKUP_DIR} -type f -name "eastport_db_*.json.gz" -mtime +30 -exec rm {} \;
echo "[$(date)] Backup rotation completed. Retained 30-day history."
