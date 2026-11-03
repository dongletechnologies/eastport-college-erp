#!/bin/bash
# ==============================================================================
# AUTOMATED VPS SETUP & DEPLOYMENT SCRIPT
# Specifically optimized for Ubuntu 24.04 LTS (Noble Numbat) & Debian 12
# For Eastport International Training College Management Portal (EITC)
# ==============================================================================

set -e

echo "=================================================================="
echo " Starting Eastport International Training College VPS Setup       "
echo " OS Target: Ubuntu 24.04 LTS (Noble Numbat)                       "
echo " Target Domain: eastportinternationalcollege.ac.ke                "
echo "=================================================================="

# 1. Update Ubuntu repositories
echo "--> [1/9] Updating Ubuntu 24.04 package repositories..."
sudo apt update && sudo apt upgrade -y

# 2. Install essential dependencies & build tools
echo "--> [2/9] Installing curl, git, ufw, nginx, certbot, build-essential, openssl..."
sudo apt install -y curl wget git ufw nginx certbot python3-certbot-nginx build-essential openssl

# 3. Install Node.js 22 LTS (NodeSource Active LTS for Ubuntu 24)
if ! command -v node &> /dev/null; then
    echo "--> [3/9] Installing Node.js 22 LTS via NodeSource..."
    curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
    sudo apt install -y nodejs
fi
echo "   Node version: $(node -v)"
echo "   NPM version:  $(npm -v)"

# 4. Install PM2 process manager globally
if ! command -v pm2 &> /dev/null; then
    echo "--> [4/9] Installing PM2 process manager globally..."
    sudo npm install -g pm2
    sudo pm2 startup systemd -u $USER --hp $HOME || true
fi

# 5. Configure UFW Firewall for Ubuntu 24.04
echo "--> [5/9] Configuring UFW Firewall..."
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp comment 'SSH'
sudo ufw allow 80/tcp comment 'HTTP'
sudo ufw allow 443/tcp comment 'HTTPS'
sudo ufw --force enable

# 6. Provision Project Directory
PROJECT_DIR="/var/www/eastport-erp"
echo "--> [6/9] Setting up project directory at ${PROJECT_DIR}..."
sudo mkdir -p ${PROJECT_DIR}
sudo mkdir -p ${PROJECT_DIR}/logs
sudo mkdir -p ${PROJECT_DIR}/database/backups
sudo chown -R $USER:$USER ${PROJECT_DIR}

# 7. Provision PostgreSQL 16 (Default on Ubuntu 24.04 LTS)
echo "--> [7/9] Setting up PostgreSQL 16 Database Server..."
sudo apt install -y postgresql postgresql-contrib
sudo systemctl enable postgresql
sudo systemctl start postgresql

echo "   Creating PostgreSQL user and database (eastport_erp)..."
DB_USER="eastport_user"
DB_PASS="Eastport2026SecurePass!"
DB_NAME="eastport_erp"

sudo -u postgres psql -tc "SELECT 1 FROM pg_roles WHERE rolname = '$DB_USER'" | grep -q 1 || \
sudo -u postgres psql -c "CREATE USER $DB_USER WITH PASSWORD '$DB_PASS' CREATEDB;"
sudo -u postgres psql -c "ALTER USER $DB_USER WITH PASSWORD '$DB_PASS';"

sudo -u postgres psql -tc "SELECT 1 FROM pg_database WHERE datname = '$DB_NAME'" | grep -q 1 || \
sudo -u postgres psql -c "CREATE DATABASE $DB_NAME OWNER $DB_USER;"
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE $DB_NAME TO $DB_USER;"

# 8. Setup Nginx Configuration & Bootstrap SSL for Initial Boot
echo "--> [8/9] Configuring Nginx reverse proxy with WebSocket support..."

# If Let's Encrypt certificate does not yet exist, create a temporary self-signed cert
# so that Nginx config with SSL directives passes validation and boots without error!
CERT_DIR="/etc/letsencrypt/live/eastportinternationalcollege.ac.ke"
if [ ! -f "${CERT_DIR}/fullchain.pem" ]; then
    echo "   Generating temporary bootstrap SSL certificate for initial Nginx start..."
    sudo mkdir -p "${CERT_DIR}"
    sudo openssl req -x509 -nodes -days 30 -newkey rsa:2048 \
        -keyout "${CERT_DIR}/privkey.pem" \
        -out "${CERT_DIR}/fullchain.pem" \
        -subj "/CN=eastportinternationalcollege.ac.ke" 2>/dev/null
fi

if [ -f "${PROJECT_DIR}/deploy/nginx/eastport-portal.conf" ]; then
    sudo cp "${PROJECT_DIR}/deploy/nginx/eastport-portal.conf" /etc/nginx/sites-available/eastport-portal
    sudo ln -sf /etc/nginx/sites-available/eastport-portal /etc/nginx/sites-enabled/
    sudo rm -f /etc/nginx/sites-enabled/default
    sudo nginx -t
    sudo systemctl restart nginx
    echo "   Nginx successfully configured and restarted."
fi

# 9. Setup Nightly Database Backup Cron Job (Runs 2:00 AM Daily)
echo "--> [9/9] Configuring automated nightly database backup cron (2:00 AM)..."
CRON_JOB="0 2 * * * cd ${PROJECT_DIR} && npm run db:backup >> ${PROJECT_DIR}/logs/cron_backup.log 2>&1"
(crontab -l 2>/dev/null | grep -v "db:backup"; echo "$CRON_JOB") | crontab -

echo ""
echo "=================================================================="
echo "🎉 VPS Setup Completed Successfully for Ubuntu 24.04 LTS!         "
echo "=================================================================="
echo "Next Steps to Launch:"
echo "1. cd ${PROJECT_DIR}"
echo "2. cp .env.production .env"
echo "3. npm install"
echo "4. npm run db:seed    # Initializes database schema & institutional staff accounts (students clean-slate nil)"
echo "5. npm run build      # Builds client & server bundles"
echo "6. pm2 start ecosystem.config.cjs --env production"
echo "7. pm2 save"
echo "8. sudo certbot --nginx -d eastportinternationalcollege.ac.ke -d portal.eastportinternationalcollege.ac.ke"
echo "=================================================================="
