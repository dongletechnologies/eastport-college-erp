#!/usr/bin/env bash
# =============================================================================
# Eastport International College (EITC) - VPS Database Provisioner Script
# Automated PostgreSQL setup, user creation, database creation & schema import
# Tested on Ubuntu 20.04/22.04/24.04 LTS, Debian 11/12, CentOS/AlmaLinux 8/9
# =============================================================================

set -e

# Default Database Settings
DB_NAME="${PGDATABASE:-eastport_erp}"
DB_USER="${PGUSER:-eastport_user}"
DB_PASS="${PGPASSWORD:-Eastport2026SecurePass!}"
DB_HOST="${PGHOST:-127.0.0.1}"
DB_PORT="${PGPORT:-5432}"

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SCHEMA_FILE="$DIR/schema.sql"
SEEDS_FILE="$DIR/seeds.sql"

echo "======================================================"
echo "🏛️  EASTPORT COLLEGE - VPS POSTGRESQL PROVISIONER"
echo "======================================================"
echo "Target Database: $DB_NAME"
echo "Target User:     $DB_USER"
echo "Target Host:     $DB_HOST:$DB_PORT"
echo "======================================================"

# 1. Check if postgresql is installed
if ! command -v psql &> /dev/null; then
    echo "⚠️ PostgreSQL is not installed. Attempting to install PostgreSQL..."
    if command -v apt-get &> /dev/null; then
        sudo apt-get update -y
        sudo apt-get install -y postgresql postgresql-contrib
        sudo systemctl enable postgresql
        sudo systemctl start postgresql
    elif command -v dnf &> /dev/null; then
        sudo dnf install -y postgresql-server postgresql-contrib
        sudo postgresql-setup --initdb || true
        sudo systemctl enable postgresql
        sudo systemctl start postgresql
    else
        echo "❌ Unsupported package manager. Please install PostgreSQL manually."
        exit 1
    fi
fi

echo " Ensuring PostgreSQL service is running..."
sudo systemctl start postgresql || true

# 2. Create database user if not exists
echo " Creating PostgreSQL user '$DB_USER' if not exists..."
sudo -u postgres psql -tc "SELECT 1 FROM pg_roles WHERE rolname = '$DB_USER'" | grep -q 1 || \
sudo -u postgres psql -c "CREATE USER $DB_USER WITH PASSWORD '$DB_PASS' CREATEDB;"
sudo -u postgres psql -c "ALTER USER $DB_USER WITH PASSWORD '$DB_PASS';"

# 3. Create database if not exists
echo " Creating database '$DB_NAME' with owner '$DB_USER'..."
sudo -u postgres psql -tc "SELECT 1 FROM pg_database WHERE datname = '$DB_NAME'" | grep -q 1 || \
sudo -u postgres psql -c "CREATE DATABASE $DB_NAME OWNER $DB_USER;"

sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE $DB_NAME TO $DB_USER;"

# 4. Import Schema
if [ -f "$SCHEMA_FILE" ]; then
    echo " Importing Schema from $SCHEMA_FILE..."
    PGPASSWORD="$DB_PASS" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -f "$SCHEMA_FILE"
    echo " Schema imported successfully."
else
    echo "⚠️ Schema file not found at $SCHEMA_FILE"
fi

# 5. Import Seeds
if [ -f "$SEEDS_FILE" ]; then
    echo " Importing Seeds from $SEEDS_FILE..."
    PGPASSWORD="$DB_PASS" psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -f "$SEEDS_FILE"
    echo " Seeds imported successfully."
else
    echo "⚠️ Seeds file not found at $SEEDS_FILE"
fi

# 6. Canonical Seeder (Syncs all 38 collections to app_data_stores)
if command -v npm &> /dev/null && [ -f "$DIR/../../scripts/seed_canonical_to_postgres.ts" ]; then
    echo " Syncing all 38 collections and real student data via Canonical Seeder..."
    DATABASE_URL="postgresql://$DB_USER:$DB_PASS@$DB_HOST:$DB_PORT/$DB_NAME?sslmode=disable" \
    (cd "$DIR/../.." && npm run db:seed) || true
fi

echo ""
echo "======================================================"
echo " VPS Database Provisioning Complete!"
echo "Connection String for .env / .env.production:"
echo "DATABASE_URL=\"postgresql://$DB_USER:$DB_PASS@$DB_HOST:$DB_PORT/$DB_NAME?sslmode=disable\""
echo "======================================================"
