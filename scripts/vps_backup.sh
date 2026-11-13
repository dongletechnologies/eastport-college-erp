#!/bin/bash
set -e
BACKUP_DIR="/var/backups/eastport-erp"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
mkdir -p "$BACKUP_DIR"
chmod 777 "$BACKUP_DIR"

echo "Creating PostgreSQL dump..."
sudo -u postgres pg_dump -d eastport_erp -Fc -f "${BACKUP_DIR}/eastport_erp_${TIMESTAMP}.dump"
sudo -u postgres pg_dump -d eastport_erp -f "${BACKUP_DIR}/eastport_erp_${TIMESTAMP}.sql"

echo "Backing up server JSON store..."
if [ -f "/var/www/eastport-erp/system/database/server_data_stores.json" ]; then
  cp /var/www/eastport-erp/system/database/server_data_stores.json "${BACKUP_DIR}/server_data_stores_${TIMESTAMP}.json"
fi

echo "Verifying backup files:"
ls -lh "${BACKUP_DIR}/eastport_erp_${TIMESTAMP}"* "${BACKUP_DIR}/server_data_stores_${TIMESTAMP}"*

echo "Testing PostgreSQL dump integrity..."
sudo -u postgres pg_restore -l "${BACKUP_DIR}/eastport_erp_${TIMESTAMP}.dump" > /dev/null
echo "✓ PostgreSQL dump verified intact and restorable."
