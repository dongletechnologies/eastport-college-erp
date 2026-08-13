# Novahost VPS Deployment Guide (PostgreSQL + Node.js + Socket.io)

This guide provides step-by-step instructions to deploy the **Dongle Analytics Scholar Management System** on your **Novahost VPS** with **PostgreSQL database (`dongle_scholar_db`)** and **real-time Socket.io multi-user access** across all user accounts (Teachers, Bursars, Administrators, Parents, Librarians, Security Guards, Nurses, Store Managers, etc.).

---

## 1. System Requirements & Stack
* **OS**: Ubuntu 22.04 / 24.04 LTS on Novahost VPS
* **Database**: PostgreSQL 14 or 16
* **Runtime**: Node.js 20.x or 22.x LTS & `pm2` process manager
* **Web Server / Reverse Proxy**: Nginx with SSL (Certbot / Let's Encrypt)
* **Real-Time Engine**: Socket.io / WebSockets (Port 3000 mapped via Nginx)

---

## 2. Step 1: Install PostgreSQL on Novahost VPS

```bash
# Update package list and install PostgreSQL
sudo apt update && sudo apt install -y postgresql postgresql-contrib

# Start and enable PostgreSQL service
sudo systemctl enable postgresql
sudo systemctl start postgresql

# Switch to postgres user and create database + user
sudo -u postgres psql
```

Inside the PostgreSQL terminal prompt:
```sql
CREATE DATABASE dongle_scholar_db;
CREATE USER dongle_user WITH PASSWORD 'YourSecurePassword123!';
GRANT ALL PRIVILEGES ON DATABASE dongle_scholar_db TO dongle_user;
\q
```

---

## 3. Step 2: Import Database Schema

Import the schema provided in `/src/db/schema.sql`:

```bash
# Run schema migration on PostgreSQL
psql -U dongle_user -d dongle_scholar_db -h localhost -f /var/www/dongle-scholar/src/db/schema.sql
```

---

## 4. Step 3: Install Node.js, PM2, & Deploy App Code

```bash
# Install Node.js 20 LTS
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs git

# Install PM2 process manager globally
sudo npm install -g pm2

# Clone or upload your app code to /var/www/dongle-scholar
cd /var/www/dongle-scholar
npm install

# Build production bundle
npm run build
```

---

## 5. Step 4: Configure Environment Variables

Create `.env` file in `/var/www/dongle-scholar/.env`:

```env
DATABASE_URL=postgresql://dongle_user:YourSecurePassword123!@localhost:5432/dongle_scholar_db
NODE_ENV=production
PORT=3000
```

---

## 6. Step 5: Start Node.js & Socket.io App with PM2

```bash
# Start server using PM2
pm2 start dist/server.cjs --name "dongle-scholar-realtime"

# Save PM2 state so it auto-restarts on VPS reboot
pm2 save
pm2 startup
```

---

## 7. Step 6: Configure Nginx with WebSockets Support

Create Nginx site configuration in `/etc/nginx/sites-available/schooldesk`:

```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    # Socket.io WebSocket proxy location
    location /socket.io/ {
        proxy_pass http://127.0.0.1:3000/socket.io/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "Upgrade";
        proxy_set_header Host $host;
    }
}
```

Enable site & enable SSL:
```bash
sudo ln -s /etc/nginx/sites-available/schooldesk /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx

# Install SSL with Let's Encrypt
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
```

---

## 8. Multi-User Access Roles & Socket.io Channels
Your deployed application instantly handles multi-user connections with isolated role channels:
- **`role:teacher`**: Receives live score updates, class attendance logs, and student status changes.
- **`role:bursar`**: Receives instant M-Pesa & bank fee receipt alerts and tuition balance changes.
- **`role:administrator`**: Complete system oversight, audit logging, and admissions approvals.
- **`role:parent`**: Real-time notifications for child fee receipts, attendance alerts, and exam report dispatches.
