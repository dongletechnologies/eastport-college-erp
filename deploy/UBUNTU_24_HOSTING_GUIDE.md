# Eastport International Training College (EITC)
## Production VPS Hosting & Deployment Guide - Ubuntu 24.04 LTS (Noble Numbat)
**Institution Accreditation:** TVETA/REG/COLLEGE/00341 | **Campus:** Kericho CBD, Chai Plaza 2nd Floor  
**Official Domains:** `eastportinternationalcollege.ac.ke` | `portal.eastportinternationalcollege.ac.ke`

---

### Table of Contents
1. [Executive Overview & Server Requirements](#1-executive-overview--server-requirements)
2. [Master Administrative Accounts & Access Matrix](#2-master-administrative-accounts--access-matrix)
3. [Pre-Deployment DNS & Code Upload Options](#3-pre-deployment-dns--code-upload-options)
4. [Method A: Quick 1-Command Automated VPS Provisioning](#4-method-a-quick-1-command-automated-vps-provisioning)
5. [Method B: Manual Step-by-Step Installation](#5-method-b-manual-step-by-step-installation)
6. [Database Migration & Real Data Seeding (PostgreSQL 16)](#6-database-migration--real-data-seeding-postgresql-16)
7. [Nginx Reverse Proxy & Let's Encrypt SSL Certbot](#7-nginx-reverse-proxy--lets-encrypt-ssl-certbot)
8. [PM2 Daemon Configuration & Auto-Start on Reboot](#8-pm2-daemon-configuration--auto-start-on-reboot)
9. [Intelligent Developer Editing & Data Integrity Safeguards](#9-intelligent-developer-editing--data-integrity-safeguards)
10. [Zero-Downtime Updates & Automated Nightly Backups](#10-zero-downtime-updates--automated-nightly-backups)
11. [System Diagnostics & Verification Commands](#11-system-diagnostics--verification-commands)

---

### 1. Executive Overview & Server Requirements

This guide provides end-to-end instructions for deploying the **Eastport College Management Portal & ERP** to a Linux Virtual Private Server (VPS) running **Ubuntu 24.04 LTS (Noble Numbat)**.

The system is configured to run with **100% real production data** (307 enrolled students with official TVETA sequential admission numbers, real parent contacts, academic curriculum, faculty roster, and double-entry fee ledgers).

#### Minimum Recommended VPS Specifications:
- **Operating System:** Ubuntu 24.04 LTS (Noble Numbat)
- **CPU:** 2 vCPUs (4 vCPUs recommended for peak exam/admission periods)
- **RAM:** 4 GB RAM minimum (8 GB recommended with PostgreSQL + Redis/PM2)
- **Storage:** 40 GB+ NVMe / SSD
- **Network:** 1 Gbps port with Static Public IPv4 Address
- **Firewall Ports:** 22 (SSH), 80 (HTTP), 443 (HTTPS)

---

### 2. Master Administrative Accounts & Access Matrix

The system features distinct roles for systems engineering, institutional super administration, and academic governance:

| User Account | Official Role | Primary Identifier | Contact | Access Scope & CMS Clearance |
| :--- | :--- | :--- | :--- | :--- |
| **Kevin Nyabuto** | **System Developer & Lead Architect** | `DEV-001` / `USR-SUPERADMIN` | `0704247729` / `0757478077`<br>`dongletechnologies@gmail.com` | **Complete Autonomy & CMS Editor:** Engineering Cockpit, Data Consistency Hub, Schema Healing, Website Visual CMS Editor. |
| **Kevin Obiye** | **Super Admin** | `ADM-OBIYE-001` / `USR-ADMIN-OBIYE` | `0701863116`<br>`kevin.obiye@eastportcollege.ac.ke` | **Executive Super Administration & CMS Editor:** Role allocation, staff roster management, Website Visual CMS Editor. |
| **Purity Wanjiru** | **Super Admin** | `DNG-ADM-002` / `USR-ADMIN-PURITY` | `0795227216`<br>`purity.wanjiru@dongletechnologies.co.ke` | **Institutional Super Administration & CMS Editor:** Full administrative authority and Website Visual CMS Editor. |
| **Moses Terer** | **School Director & Founder** | `EITC/STF/ADM/006/026` / `USR-DIR-TERER` | `0728242208`<br>`mosestere@gmail.com` | **Institutional Patronage & Governance:** Executive college leadership (*Strictly excluded from Website CMS access*). |
| **Kipkoech Mutai** | **Principal & Senior Lecturer** | `EITC/001/ST/025` / `USR-ADMIN-MUTAI` | `0728723453`<br>`benjamin.mutai3@gmail.com` | **Academic Governance & Teaching Desk:** Academic approvals, student admissions (*Strictly excluded from Website CMS access*). |
| **Real Students (307 Enrolled)** | **Student** | Sequential TVETA Adm No (e.g., `EITC/CG/001/025`) | Student Phone / Guardian Contact | **Student Portal:** Attendance, coursework LMS, exam cards, fee balance statements. Initial PIN `1234`. |

---

### 3. Pre-Deployment DNS & Code Upload Options

#### A. Configure DNS Records (at your Domain Registrar / Cloudflare):
Point your domain's DNS `A` records to your VPS Public IPv4 address:
```
Type  Name      Target              TTL
A     @         YOUR_VPS_PUBLIC_IP  Auto / 300
A     www       YOUR_VPS_PUBLIC_IP  Auto / 300
A     portal    YOUR_VPS_PUBLIC_IP  Auto / 300
```

#### B. Upload Code to the VPS:
Connect to your VPS via SSH from your local machine:
```bash
ssh root@YOUR_VPS_PUBLIC_IP
```

Choose one of the following methods to transfer the project files to `/var/www/eastport-erp`:

**Option 1: Via GitHub (Recommended):**
```bash
sudo mkdir -p /var/www/eastport-erp
sudo chown -R $USER:$USER /var/www/eastport-erp

# For private GitHub repos, generate an SSH deploy key and add to GitHub Repo Settings:
# ssh-keygen -t ed25519 -C "vps@eastportinternationalcollege.ac.ke" -f ~/.ssh/id_ed25519 -N ""
# cat ~/.ssh/id_ed25519.pub

git clone git@github.com:YOUR_GITHUB_USERNAME/eastport-college-erp.git /var/www/eastport-erp
# (Or via HTTPS: git clone https://github.com/YOUR_GITHUB_USERNAME/eastport-college-erp.git /var/www/eastport-erp)

cd /var/www/eastport-erp
```

**Option 2: Via Rsync from Local Machine (Windows PowerShell):**
```powershell
rsync -avz --exclude 'node_modules' --exclude '.git' --exclude 'dist' ./ root@YOUR_VPS_PUBLIC_IP:/var/www/eastport-erp/
```

**Option 3: Via SCP or WinSCP / FileZilla:**
Upload the project folder into `/var/www/eastport-erp` on the remote server.

---

### 4. Method A: Quick 1-Command Automated VPS Provisioning

If your code is in `/var/www/eastport-erp`, execute the automated setup script:

```bash
cd /var/www/eastport-erp
chmod +x deploy/setup-vps.sh deploy/deploy.sh
bash deploy/setup-vps.sh
```

**What the automated script accomplishes:**
1. Updates Ubuntu 24.04 LTS package repositories.
2. Installs Node.js 22 LTS (via NodeSource), PostgreSQL 16, Nginx, Certbot (`python3-certbot-nginx`), UFW, and build tools.
3. Sets up the UFW firewall (allows SSH 22, HTTP 80, HTTPS 443).
4. Creates PostgreSQL database `eastport_erp` with user `eastport_user` and password `Eastport2026SecurePass!`.
5. Generates a temporary bootstrap SSL certificate so Nginx passes validation on initial boot.
6. Links the production Nginx reverse proxy configuration.
7. Schedules a daily automated backup cron job at 2:00 AM.

After the script completes, jump directly to [Step 6: Database Migration & Real Data Seeding](#6-database-migration--real-data-seeding-postgresql-16).

---

### 5. Method B: Manual Step-by-Step Installation

If you prefer installing components manually step-by-step:

#### Step 1: Update Server & Install Core Packages
```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y curl wget git ufw nginx certbot python3-certbot-nginx build-essential openssl
```

#### Step 2: Configure UFW Firewall
```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp comment 'SSH'
sudo ufw allow 80/tcp comment 'HTTP'
sudo ufw allow 443/tcp comment 'HTTPS'
sudo ufw --force enable
sudo ufw status verbose
```

#### Step 3: Install Node.js 22 LTS & Global PM2
```bash
# NodeSource Node.js 22 LTS
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs

# Verify versions
node -v   # Should be v22.x
npm -v    # Should be 10.x+

# Install PM2 process daemon globally
sudo npm install -g pm2
sudo pm2 startup systemd -u $USER --hp $HOME
```

#### Step 4: Install & Configure PostgreSQL 16
```bash
sudo apt install -y postgresql postgresql-contrib
sudo systemctl enable postgresql
sudo systemctl start postgresql

# Create Database User and Database
DB_USER="eastport_user"
DB_PASS="Eastport2026SecurePass!"
DB_NAME="eastport_erp"

sudo -u postgres psql -c "CREATE USER $DB_USER WITH PASSWORD '$DB_PASS' CREATEDB;"
sudo -u postgres psql -c "ALTER USER $DB_USER WITH PASSWORD '$DB_PASS';"
sudo -u postgres psql -c "CREATE DATABASE $DB_NAME OWNER $DB_USER;"
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE $DB_NAME TO $DB_USER;"
```

#### Step 5: Configure Production Environment Variables
```bash
cd /var/www/eastport-erp
cp .env.production.example .env
nano .env
```
Ensure your `.env` contains:
```ini
NODE_ENV=production
PORT=3000
HOST=0.0.0.0

# PostgreSQL 16 Connection
DATABASE_URL="postgresql://eastport_user:Eastport2026SecurePass!@127.0.0.1:5432/eastport_erp?sslmode=disable"
PGUSER=eastport_user
PGPASSWORD=Eastport2026SecurePass!
PGDATABASE=eastport_erp
PGHOST=127.0.0.1
PGPORT=5432

# Production Security & Session Secrets
SESSION_SECRET="eitc_prod_sec_7a9f82d16c4e0b35_2026_super_key"
JWT_SECRET="eitc_jwt_prod_888880_eastport_international_token_secret"
APP_ORIGIN="https://eastportinternationalcollege.ac.ke"

# Institution Profile
INSTITUTION_NAME="Eastport International College"
INSTITUTION_PAYBILL="888880"
TVETA_CODE="TVETA/REG/COLLEGE/00341"
```

---

### 6. Database Migration & Real Data Seeding (PostgreSQL 16)

This step initializes relational tables, indexes, and populates all 38 collections (including 307 real enrolled students, parent emergency contacts, and timetable allocations) into PostgreSQL with `ON CONFLICT DO UPDATE` idempotency:

```bash
cd /var/www/eastport-erp

# 1. Install project dependencies
npm install

# 2. Run Database Migrations (Creates tables: timetable_entries, app_data_stores, user_accounts, staff, students, fee_bills, etc.)
npm run db:migrate

# 3. Seed Canonical Production Data (Populates real students, staff, timetable, voteheads)
npm run db:seed
```

#### Expected Verification Output:
```text
📊 DATABASE POPULATION VERIFICATION SUMMARY:
   • Real Enrolled Students:        307 students
   • Real Parents / Guardians:      307 accounts
   • Registered User Accounts:      318 users
   • Faculty & Administrative Staff: 11 members
   • Timetable Lecture Allocations: 3 sessions
   • Document Stores Active:        38 collections

💻 System Developer Verified: Kevin Nyabuto -> Role: "System Developer"
🛡️  Super Admin Verified:     Kevin Obiye (0701863116) -> Role: "Super Admin"
🎓 School Admin Verified:    KIPKOECH MUTAI -> Role: "Principal & School Admin • Senior Lecturer"
📚 Principal Mutai's Senior Lecturer Sessions (3 scheduled):
   - MON P2: Subject BUS-ACC in Room LH1 (TE-PRIN-MON-P2)
   - WED P3: Subject PROF-CPA in Room LH2 (TE-PRIN-WED-P3)
   - FRI P1: Subject PROF-AML in Room LH3 (TE-PRIN-FRI-P1)

🎉 PostgreSQL Database is 100% VPS Production & Hosting Ready for Ubuntu 24!
```

---

### 7. Nginx Reverse Proxy & Let's Encrypt SSL Certbot

Ubuntu 24.04 LTS includes modern Nginx syntax (`http2 on;`). The configuration file `deploy/nginx/eastport-portal.conf` is optimized for high-performance HTTP/2, WebSocket sticky sessions (`ip_hash`), static asset caching, and security headers.

#### Step 1: Deploy Nginx Configuration
```bash
# Link site configuration
sudo cp deploy/nginx/eastport-portal.conf /etc/nginx/sites-available/eastport-portal
sudo ln -sf /etc/nginx/sites-available/eastport-portal /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default

# Test Nginx syntax
sudo nginx -t

# Restart Nginx service
sudo systemctl restart nginx
```

#### Step 2: Issue Official Let's Encrypt SSL Certificates
Ensure your domain's DNS is already pointing to the VPS IP address, then execute:

```bash
sudo certbot --nginx \
  -d eastportinternationalcollege.ac.ke \
  -d www.eastportinternationalcollege.ac.ke \
  -d portal.eastportinternationalcollege.ac.ke \
  --non-interactive \
  --agree-tos \
  --email dongletechnologies@gmail.com \
  --redirect
```

Certbot automatically updates `/etc/nginx/sites-available/eastport-portal` with the certified SSL paths and enables HTTP-to-HTTPS 301 redirection.

To verify automated SSL certificate renewal (runs twice daily via systemd timer):
```bash
sudo certbot renew --dry-run
```

---

### 8. PM2 Daemon Configuration & Auto-Start on Reboot

The application is managed using PM2 via `ecosystem.config.cjs`.

#### Step 1: Build Production Bundles
```bash
cd /var/www/eastport-erp
npm run build
```
This produces:
- Client SPA bundle in `dist/`
- Node.js backend server bundle in `dist/server.cjs`

#### Step 2: Start PM2 Daemon
```bash
# Start cluster mode under production environment
npm run pm2:start

# Save active PM2 process list so it automatically restarts on VPS reboot
pm2 save

# Verify active status
pm2 status
```

#### Handy PM2 Management Commands:
```bash
pm2 status                  # Check running instances and memory usage
pm2 logs eastport-erp       # Stream live production server logs
pm2 reload eastport-erp     # Zero-downtime rolling restart
pm2 restart eastport-erp    # Hard restart
```

---

### 9. Intelligent Developer Editing & Data Integrity Safeguards

As System Developer, **Kevin Nyabuto** has full autonomy and master clearance across the entire ERP. To ensure that engineering interventions never corrupt production data or violate TVETA compliance, the system is governed by **6 architectural rules**:

1. **Referential Integrity & Foreign Key Safety:**
   - Deletions in students, classes, or staff must never orphan records in `fee_bills`, `student_attendance`, `exam_marks`, or `timetable_entries`.
   - Prefer soft-deactivation (`status = 'Inactive'` or `'Suspended'`) over raw table deletes.

2. **Immutable Double-Entry Ledger Discipline:**
   - Historical financial transactions (`fee_receipts`) are immutable.
   - Adjustments must be posted as credit/debit adjustment entries with an audit reason, ensuring the mathematical equation remains balanced:  
     $$\text{Total Invoiced} - \text{Total Paid} - \text{Credit Adjustments} = \text{Balance Due}$$

3. **Production Data Boundary (Real vs Seed Separation):**
   - The 307 enrolled students, official TVETA admission numbers (`EITC/.../025`), and real parent emergency contacts are live production records.
   - Database seeders must always use `ON CONFLICT (id) DO UPDATE SET ...` to prevent overwriting live operational data.

4. **Universal Audit Traceability (`syncStateAndLog`):**
   - Every developer or admin intervention generates an immutable audit record in `audit_logs` storing:
     - `userId`: `DEV-001` (Kevin Nyabuto) or `ADM-OBIYE-001` (Kevin Obiye)
     - `action`: E.g., `DATA_CORRECTION`, `PERMISSION_REALLOCATION`, `STUDENT_DOSSIER_OVERRIDE`
     - `timestamp`: ISO timestamp
     - `details`: Context of the change.

5. **Pre-Flight Validation Engine (Data Consistency Hub):**
   - Before executing bulk modifications or imports, run an integrity audit from the **Data Consistency Hub** (`activeTab = data_consistency`).
   - The engine audits all 38 tables, verifies foreign keys, recalculates student ledger balances, and reports a real-time health score.

6. **Dual-Layer Persistence Synchronization:**
   - All state modifications commit simultaneously to local state, `EastportCollegeDatabase` storage cache, and the backend PostgreSQL database (`app_data_stores` & relational tables).

---

### 10. Zero-Downtime Updates & Automated Nightly Backups

#### Zero-Downtime Application Deployment:
When pushing updates or bug fixes, simply run:
```bash
cd /var/www/eastport-erp
bash deploy/deploy.sh
```
The script pulls latest changes, compiles the bundle, executes idempotent database updates (`npm run db:seed`), reloads PM2 workers with zero downtime, and verifies the `/api/health` endpoint.

#### Automated Nightly Database Backups:
A cron job runs every night at 2:00 AM:
```bash
# View cron configuration
crontab -l

# Manual backup execution anytime
cd /var/www/eastport-erp
npm run db:backup
```
Backups are archived in `/var/www/eastport-erp/database/backups/`.

---

### 11. System Diagnostics & Verification Commands

Use these commands on your VPS to verify overall system health:

```bash
# 1. Check HTTP Backend Health Endpoint
curl -i http://127.0.0.1:3000/api/health
# Response: HTTP 200 OK {"status":"healthy"}

# 2. Check PostgreSQL Database Connection Status
curl -i http://127.0.0.1:3000/api/vps-db-status

# 3. Check Nginx Status & Active Sockets
sudo systemctl status nginx

# 4. Check PostgreSQL Status
sudo systemctl status postgresql

# 5. Check Live WebSockets & PM2 Clusters
pm2 status
pm2 logs eastport-erp --lines 50

# 6. Verify UFW Firewall Rules
sudo ufw status numbered
```

**Congratulations! Your Eastport International Training College Management Portal is now fully operational, hardened, and hosting-ready on Ubuntu 24.04 LTS.**
