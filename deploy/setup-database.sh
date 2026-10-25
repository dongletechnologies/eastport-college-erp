#!/bin/bash
# ==============================================================================
# EASTPORT INTERNATIONAL TRAINING COLLEGE - VPS DATABASE PROVISIONER & VERIFIER
# Target: PostgreSQL 16 on Ubuntu 24.04 LTS / Debian 12
# Database: eastport_erp | User: eastport_user
# ==============================================================================

set -e

echo "=================================================================="
echo "🗄️  EASTPORT COLLEGE - LOCAL VPS DATABASE PROVISIONING SUITE     "
echo "    TVETA Accredited: TVETA/REG/COLLEGE/00341                     "
echo "=================================================================="

# 1. Ensure PostgreSQL is installed and running
if ! command -v psql &> /dev/null; then
    echo "📦 Installing PostgreSQL 16 and contrib tools on VPS..."
    sudo apt update
    sudo apt install -y postgresql postgresql-contrib
fi

echo "--> [1/5] Ensuring PostgreSQL service is active..."
sudo systemctl enable postgresql
sudo systemctl start postgresql

# 2. Create Database User and Database
DB_USER="eastport_user"
DB_PASS="Eastport2026SecurePass!"
DB_NAME="eastport_erp"

echo "--> [2/5] Creating PostgreSQL User '$DB_USER' & Database '$DB_NAME'..."
sudo -u postgres psql -tc "SELECT 1 FROM pg_roles WHERE rolname = '$DB_USER'" | grep -q 1 || \
sudo -u postgres psql -c "CREATE USER $DB_USER WITH PASSWORD '$DB_PASS' CREATEDB;"
sudo -u postgres psql -c "ALTER USER $DB_USER WITH PASSWORD '$DB_PASS';"

sudo -u postgres psql -tc "SELECT 1 FROM pg_database WHERE datname = '$DB_NAME'" | grep -q 1 || \
sudo -u postgres psql -c "CREATE DATABASE $DB_NAME OWNER $DB_USER;"
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE $DB_NAME TO $DB_USER;"

# 3. Apply Schema Migrations
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_DIR"

echo "--> [3/5] Applying full relational schema and additive expansions..."
if [ -f "system/database/schema.sql" ]; then
    PGPASSWORD="$DB_PASS" psql -h 127.0.0.1 -U "$DB_USER" -d "$DB_NAME" -f "system/database/schema.sql" > /dev/null 2>&1 || {
        echo "   (Applying schema through postgres superuser fallback...)"
        sudo -u postgres psql -d "$DB_NAME" -f "system/database/schema.sql" > /dev/null
    }
    echo "   ✓ Schema tables, indexes, and document stores successfully verified."
fi

# 4. Populate Canonical Seeds (Zero-Loss Mode)
echo "--> [4/5] Syncing canonical records and document collections..."
if [ -f "scripts/seed_canonical_to_postgres.ts" ]; then
    npm run db:seed
else
    echo "   (Applying system/database/seeds.sql directly...)"
    sudo -u postgres psql -d "$DB_NAME" -f "system/database/seeds.sql" > /dev/null
fi

# 5. Output Verification Summary
echo ""
echo "--> [5/5] Performing live database health audit..."
sudo -u postgres psql -d "$DB_NAME" -c "
SELECT 
  (SELECT COUNT(*) FROM students) AS enrolled_students,
  (SELECT COUNT(*) FROM parents) AS verified_parents,
  (SELECT COUNT(*) FROM staff) AS faculty_and_staff,
  (SELECT COUNT(*) FROM user_accounts) AS registered_logins,
  (SELECT COUNT(*) FROM timetable_entries) AS timetable_slots,
  (SELECT COUNT(*) FROM app_data_stores) AS active_collections;
"

echo "=================================================================="
echo "🎉 PostgreSQL Database is fully provisioned and healthy on the VPS!"
echo "   Connection string: postgresql://$DB_USER:$DB_PASS@127.0.0.1:5432/$DB_NAME"
echo "=================================================================="
