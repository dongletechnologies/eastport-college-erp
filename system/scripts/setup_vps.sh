#!/usr/bin/env bash
# =============================================================================
# Eastport International College (EITC) - Master 1-Click VPS Provisioning Script
# Automated full-stack environment setup for Ubuntu 24.04 LTS (Noble Numbat) & Debian 12
# Installs: Node.js 22 LTS, PostgreSQL 16+, PM2 Process Manager, Nginx, UFW Firewall
# =============================================================================

set -e

echo "=================================================================="
echo "🚀 EASTPORT INTERNATIONAL COLLEGE - VPS MASTER PROVISIONER       "
echo "   OS Target: Ubuntu 24.04 LTS (Noble Numbat)                    "
echo "=================================================================="

# 1. Update system packages
echo "📦 Updating system package repositories..."
sudo apt-get update -y && sudo apt-get upgrade -y

# 2. Install essential build tools & dependencies
echo "📦 Installing build essentials, nginx, certbot, and utilities..."
sudo apt-get install -y curl wget git build-essential ufw nginx certbot python3-certbot-nginx openssl

# 3. Install Node.js 22 LTS (via NodeSource)
if ! command -v node &> /dev/null; then
    echo "📦 Installing Node.js 22 LTS via NodeSource..."
    curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
    sudo apt-get install -y nodejs
fi
echo "   Node.js version: $(node -v) | npm version: $(npm -v)"

# 4. Install PM2 globally
if ! command -v pm2 &> /dev/null; then
    echo "📦 Installing PM2 globally..."
    sudo npm install -g pm2
    sudo pm2 startup systemd -u $USER --hp $HOME || true
fi

# 5. Provision PostgreSQL 16 Database
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DB_INIT_SCRIPT="$DIR/../database/init_db.sh"

if [ -f "$DB_INIT_SCRIPT" ]; then
    echo "🗄️ Setting up PostgreSQL 16 Database Server & Schema..."
    bash "$DB_INIT_SCRIPT"
fi

# 6. Configure UFW Firewall
echo "🛡️ Configuring UFW Firewall..."
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp comment 'HTTP'
sudo ufw allow 443/tcp comment 'HTTPS'
sudo ufw --force enable || true

# 7. Configure Nginx with bootstrap SSL
PROJECT_DIR="$(cd "$DIR/../.." && pwd)"
CERT_DIR="/etc/letsencrypt/live/eastportinternationalcollege.ac.ke"
if [ ! -f "${CERT_DIR}/fullchain.pem" ]; then
    echo "🔐 Generating temporary bootstrap SSL certificate for initial Nginx start..."
    sudo mkdir -p "${CERT_DIR}"
    sudo openssl req -x509 -nodes -days 30 -newkey rsa:2048 \
        -keyout "${CERT_DIR}/privkey.pem" \
        -out "${CERT_DIR}/fullchain.pem" \
        -subj "/CN=eastportinternationalcollege.ac.ke" 2>/dev/null
fi

if [ -f "${PROJECT_DIR}/deploy/nginx/eastport-portal.conf" ]; then
    echo "🌐 Linking Nginx configuration..."
    sudo cp "${PROJECT_DIR}/deploy/nginx/eastport-portal.conf" /etc/nginx/sites-available/eastport-portal
    sudo ln -sf /etc/nginx/sites-available/eastport-portal /etc/nginx/sites-enabled/
    sudo rm -f /etc/nginx/sites-enabled/default
    sudo nginx -t
    sudo systemctl restart nginx
fi

# 8. Install dependencies, build and seed canonical real database
echo "📦 Installing project dependencies..."
cd "$PROJECT_DIR"
npm install

echo "🌱 Seeding real 307 students, staff roster, and 38 collections to PostgreSQL..."
npm run db:seed || echo "⚠️ Database seed can be re-run with: npm run db:seed"

echo "⚡ Building client and server production assets..."
npm run build

echo ""
echo "=================================================================="
echo "🎉 VPS Provisioning Completed Successfully on Ubuntu 24.04 LTS!"
echo "Next Steps:"
echo "1. Start Portal with PM2: npm run pm2:start"
echo "2. Save PM2 processes:    pm2 save"
echo "3. Obtain SSL:           sudo certbot --nginx -d eastportinternationalcollege.ac.ke -d portal.eastportinternationalcollege.ac.ke"
echo "=================================================================="
