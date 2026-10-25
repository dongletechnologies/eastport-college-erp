# 🏛️ Eastport International Training College (EITC)
# Comprehensive VPS Deployment, Database & Hosting Manual
### From Local Project ➔ GitHub ➔ Production VPS ➔ 24/7 Live Deployment with PostgreSQL

> **Important**: This manual is written for administrators, technical staff, and developers. Every step includes the exact commands to run, with explanations of what is happening under the hood. No prior deep Linux experience is required.

---

## 📑 Table of Contents
1. [System Architecture: Everything Hosted On Your VPS](#1-system-architecture-everything-hosted-on-your-vps)
2. [Phase 1: Moving the Local Project to GitHub](#phase-1-moving-the-local-project-to-github)
3. [Phase 2: Connecting to Your VPS via SSH](#phase-2-connecting-to-your-vps-via-ssh)
4. [Phase 3: 1-Click Server Provisioning on Ubuntu 24.04 LTS](#phase-3-1-click-server-provisioning-on-ubuntu-2404-lts)
5. [Phase 4: Setting Up & Populating the PostgreSQL Database On the VPS](#phase-4-setting-up--populating-the-postgresql-database-on-the-vps)
6. [Phase 5: Configuring Production Settings (.env.production)](#phase-5-configuring-production-settings-envproduction)
7. [Phase 6: Compiling and Launching the ERP with PM2](#phase-6-compiling-and-launching-the-erp-with-pm2)
8. [Phase 7: Domain Name Setup, Nginx Reverse Proxy & Free SSL](#phase-7-domain-name-setup-nginx-reverse-proxy--free-ssl)
9. [Phase 8: Automated Nightly Backups & Zero Data Loss](#phase-8-automated-nightly-backups--zero-data-loss)
10. [Phase 9: How Future Updates Work (1-Command Deployment)](#phase-9-how-future-updates-work-1-command-deployment)
11. [Phase 10: Complete Troubleshooting & Diagnostic Handbook](#phase-10-complete-troubleshooting--diagnostic-handbook)

---

## 1. System Architecture: Everything Hosted On Your VPS

### 100% Self-Contained Deployment
Unlike systems that require costly third-party cloud database subscriptions (e.g. AWS RDS or Supabase Pro), the Eastport College ERP is **100% self-hosted on your own Linux Virtual Private Server (VPS)**.

```
+-----------------------------------------------------------------------------------+
|                           YOUR LINUX VPS (Ubuntu 24.04 LTS)                       |
|                                                                                   |
|  +-----------------------------------------------------------------------------+  |
|  | Nginx Web Server (Reverse Proxy + Let's Encrypt Free SSL Padlock)           |  |
|  | Listens on Ports 80 (HTTP) & 443 (HTTPS)                                    |  |
|  | Routes https://portal.eastportinternationalcollege.ac.ke to local port 3000 |  |
|  +-------------------------------------+---------------------------------------+  |
|                                        |                                          |
|                                        v (Internal Proxy)                         |
|  +-----------------------------------------------------------------------------+  |
|  | Node.js 22 LTS Application Server (Managed by PM2 Process Manager)          |  |
|  | - Serves Vite React Frontend Bundle (Sub-second UI rendering)               |  |
|  | - Sockets Engine for Real-Time Ledger & Attendance Updates                  |  |
|  | - REST API Endpoints (/api/students, /api/fees, /api/mpesa, etc.)           |  |
|  +-------------------------------------+---------------------------------------+  |
|                                        |                                          |
|                                        v (Internal 0ms Socket Connection)         |
|  +-----------------------------------------------------------------------------+  |
|  | PostgreSQL 16 Relational & Document Database Server                         |  |
|  | - Database Name: eastport_erp                                               |  |
|  | - Database User: eastport_user                                               |  |
|  | - Physical Disk Storage: /var/lib/postgresql/16/main                        |  |
|  | - 38 Relational Schemas + JSONB Document Stores (app_data_stores)           |  |
|  | - Dedicated M-Pesa Payment Ledger (mpesa_transactions)                      |  |
|  | - Full Audit Trail (system_audit_logs)                                      |  |
|  +-------------------------------------+---------------------------------------+  |
|                                        |                                          |
|                                        v (Automated Cron Job 2:00 AM)             |
|  +-----------------------------------------------------------------------------+  |
|  | Automated On-Disk SQL Dumps: /var/www/eastport-erp/database/backups/        |  |
|  | - database-latest.sql (Idempotent recovery dump)                            |  |
|  | - database-latest.json (Complete 38-collection JSON snapshot)               |  |
|  +-----------------------------------------------------------------------------+  |
+-----------------------------------------------------------------------------------+
```

### Benefits of Hosting the Database Locally on the VPS:
1. **Zero External Monthly Fees**: No extra charges for external database hosting.
2. **Ultra-Low Latency (0ms)**: Database queries communicate through local loopback (`127.0.0.1`), meaning instant response times for student balance lookups, receipt generation, and timetable generation.
3. **Data Sovereignty & Privacy**: All student records, grades, fee receipts, and staff payroll remain strictly inside your server.
4. **Seamless Automated Backups**: Nightly backups write directly to disk without network bottlenecks.

---

## Phase 1: Moving the Local Project to GitHub

### Step 1.1: Ensure Git is Installed on Your Computer
1. Open **PowerShell** on your Windows computer.
2. Check if git is installed:
   ```powershell
   git --version
   ```
3. If it says `git is not recognized`, install Git using Windows Package Manager:
   ```powershell
   winget install --id Git.Git -e --source winget
   ```
   *(Alternatively, download the official installer from [https://git-scm.com/download/win](https://git-scm.com/download/win). After installing, close and reopen PowerShell).*

### Step 1.2: Create a Private GitHub Repository
1. Open your browser and go to [https://github.com](https://github.com).
2. Sign in (or create a free account if you don't have one).
3. In the top right corner, click the **`+`** icon and choose **New repository**.
4. Set the following options:
   * **Repository name**: `eastport-college-erp`
   * **Description**: `Eastport International Training College Management ERP`
   * **Visibility**: Select **Private** (Crucial: Protects your college data).
   * **Initialize with README**: Leave **UNCHECKED** (we already have a complete README).
   * **Add .gitignore**: Leave as **None** (we already have a tailored `.gitignore`).
5. Click the green **Create repository** button.
6. GitHub will now show your repository URL. Copy the **HTTPS** URL. It looks like:
   `https://github.com/YOUR_USERNAME/eastport-college-erp.git`

### Step 1.3: Push All Local Files to GitHub
In your Windows PowerShell window, copy and run these commands one at a time:

```powershell
# 1. Move into your project directory
cd "c:\Users\Admin\Desktop\Eastport-College-ERP"
# (Note: If your folder is still named 'New Project', use cd "c:\Users\Admin\Desktop\New Project")

# 2. Initialize git repository
git init

# 3. Add all files to staging
git add .

# 4. Commit the files with an official release message
git commit -m "feat: Official Eastport College ERP Release with Director Moses Terer, Principal Mutai, and VPS Database Engine"

# 5. Set main as the primary branch
git branch -M main

# 6. Connect your local project to GitHub (Replace URL with your own from Step 1.2)
git remote add origin https://github.com/YOUR_USERNAME/eastport-college-erp.git

# 7. Push all code to GitHub
git push -u origin main
```

> **First-time GitHub Authentication Note**: If PowerShell opens a browser window or asks for credentials:
> * Click **Sign in with your browser**, or
> * Create a **Personal Access Token (Classic)** on GitHub via `Settings > Developer Settings > Personal access tokens > Tokens (classic)` with `repo` scope selected, and paste it when prompted for a password.

---

## Phase 2: Connecting to Your VPS via SSH

Your VPS provider (e.g., Novahost, Hetzner, Contabo, DigitalOcean, Linode, AWS Lightsail) will email you:
* **Server IP Address** (e.g. `102.219.84.12`)
* **Username** (typically `root` or `ubuntu`)
* **Password** (or SSH Key)

### Step 2.1: Open SSH Connection
Open PowerShell or Command Prompt on your computer and type:
```powershell
ssh root@YOUR_VPS_IP
```
*(Example: `ssh root@102.219.84.12`)*

1. When it asks: `Are you sure you want to continue connecting (yes/no/[fingerprint])?`, type:
   ```text
   yes
   ```
2. Paste or type your root password when prompted and press Enter. (Note: In Linux terminals, password characters do not show on screen as you type; this is normal security behavior).

You are now logged into your remote Linux VPS!

---

## Phase 3: 1-Click Server Provisioning on Ubuntu 24.04 LTS

We have included a master provisioning script (`deploy/setup-vps.sh`) that automates 100% of the Linux server setup.

### Step 3.1: Download and Clone Your Repository onto the VPS
In your VPS terminal, run:
```bash
# 1. Update basic tools
apt update && apt install -y git curl wget

# 2. Create the standard web directory
mkdir -p /var/www
cd /var/www

# 3. Clone your GitHub repository (replace with your repository URL)
git clone https://github.com/YOUR_USERNAME/eastport-college-erp.git eastport-erp

# 4. Enter the application folder
cd /var/www/eastport-erp
```

> **Note on Private Repositories on VPS**:
> When `git clone` prompts for credentials on the VPS:
> * **Username**: Your GitHub username
> * **Password**: Your GitHub Personal Access Token (classic token with `repo` permission created in GitHub Settings).

### Step 3.2: Run the Automated VPS Provisioner
```bash
cd /var/www/eastport-erp
chmod +x deploy/*.sh
bash deploy/setup-vps.sh
```

### What this script automatically configures:
* Installs **Node.js 22 LTS** and NPM.
* Installs and activates **PostgreSQL 16**.
* Creates the database user `eastport_user` and database `eastport_erp`.
* Configures the **UFW Firewall** to allow SSH (22), HTTP (80), and HTTPS (443).
* Installs **PM2 Process Manager** globally and enables auto-start on boot.
* Installs **Nginx** and prepares reverse proxy routing.
* Schedules the daily automated 2:00 AM database backup cron job.

---

## Phase 4: Setting Up & Populating the PostgreSQL Database On the VPS

Now we will initialize all 38 schemas and seed the real institutional records directly into the local PostgreSQL database on your VPS.

### Step 4.1: Run 1-Click Database Setup
On your VPS terminal, execute:
```bash
cd /var/www/eastport-erp

# Run the automated database provisioner & seeder
npm run db:setup
```

*(Alternatively, you can run `bash deploy/setup-database.sh`)*.

### What Happens During `db:setup`:
1. It verifies that PostgreSQL is running locally on the VPS.
2. It executes `system/database/schema.sql` to build all 38 tables, foreign keys, indexes, and additive expansion columns (`is_read_only`, `finance_access`).
3. It seeds:
   * **307 Real Enrolled Students** with verified admission numbers and course cohorts.
   * **307 Parents / Guardians** linked to students.
   * **School Director Moses Terer** (`USR-DIR-TERER`, `ST-DIR`, phone `0728242208`).
   * **Principal Kipkoech Mutai** (`USR-ADMIN-MUTAI`, `ST-PRIN`).
   * **Head Accountant / Bursar Sharon Bowen** (`USR-BURSAR-BOWEN`, `ST-FIN`).
   * **Top 3 System Administrators** (`Kevin Obiye`, `Kevin Nyabuto`, `Purity Wanjiru`).
   * **6,075 Lecture Timetable Slots** across all college faculties.
   * **349 Fee Receipts & Semester Bills**.
   * Populates `app_data_stores` for fast document retrieval.

### Step 4.2: Verify Database Contents on the VPS
To independently confirm that the data is live in PostgreSQL on your VPS, run:
```bash
sudo -u postgres psql -d eastport_erp -c "
SELECT 
  (SELECT COUNT(*) FROM students) AS total_students,
  (SELECT COUNT(*) FROM parents) AS total_parents,
  (SELECT COUNT(*) FROM staff) AS total_staff,
  (SELECT COUNT(*) FROM user_accounts) AS total_users,
  (SELECT COUNT(*) FROM timetable_entries) AS timetable_slots;
"
```
You will see output confirming:
* `total_students`: **307**
* `total_parents`: **307**
* `total_staff`: **24**
* `total_users`: **332**
* `timetable_slots`: **6075**

---

## Phase 5: Configuring Production Settings (.env.production)

The application reads production settings from `.env.production`.

### Step 5.1: Copy Example Configuration
```bash
cd /var/www/eastport-erp
cp .env.production.example .env.production
cp .env.production .env
```

### Step 5.2: Verify or Customize Settings
View the file with nano:
```bash
nano .env.production
```
Confirm the database connection string points to the local VPS database:
```env
DATABASE_URL="postgresql://eastport_user:Eastport2026SecurePass!@127.0.0.1:5432/eastport_erp?sslmode=disable"
PGHOST="127.0.0.1"
PGPORT=5432
PGUSER="eastport_user"
PGPASSWORD="Eastport2026SecurePass!"
PGDATABASE="eastport_erp"
PORT=3000
NODE_ENV=production
```
Press `Ctrl + X` to exit.

---

## Phase 6: Compiling and Launching the ERP with PM2

### Step 6.1: Compile Production Assets
Run the build command on the VPS:
```bash
cd /var/www/eastport-erp
npm run build
```
This builds:
1. The optimized React/Vite frontend bundle in `dist/`.
2. The bundled Node.js backend server in `dist/server.cjs`.

### Step 6.2: Launch the ERP Server in the Background
```bash
npm run pm2:start
```

### Step 6.3: Ensure ERP Restarts Automatically on VPS Reboot
Run:
```bash
pm2 save
pm2 startup systemd -u root --hp /root
```
*(Copy and run any command PM2 outputs to lock in the systemd service).*

### Step 6.4: Test Local Server Health
```bash
curl http://127.0.0.1:3000/api/health
```
You will see a JSON response confirming `status: "healthy"`, Node version, memory usage, and zero errors.

---

## Phase 7: Domain Name Setup, Nginx Reverse Proxy & Free SSL

### Step 7.1: Configure Your Domain DNS Records
Log in to your domain registrar (e.g., Safaricom Domains, Truehost, Kenya Website Experts, Cloudflare, GoDaddy, HostPinnacle):
Add the following three **`A` Records** pointing to your VPS Public IP:

| Type | Host / Name | Value / Points to | TTL |
| :--- | :--- | :--- | :--- |
| **A** | `@` | *YOUR_VPS_IP* (e.g. `102.219.84.12`) | 300 / Auto |
| **A** | `www` | *YOUR_VPS_IP* (e.g. `102.219.84.12`) | 300 / Auto |
| **A** | `portal` | *YOUR_VPS_IP* (e.g. `102.219.84.12`) | 300 / Auto |

### Step 7.2: Link Nginx Configuration
On your VPS terminal, execute:
```bash
# 1. Copy the prepared Nginx site config
sudo cp deploy/nginx/eastport-portal.conf /etc/nginx/sites-available/eastport-portal.conf

# 2. Enable the site
sudo ln -sf /etc/nginx/sites-available/eastport-portal.conf /etc/nginx/sites-enabled/

# 3. Remove default Apache/Nginx placeholder
sudo rm -f /etc/nginx/sites-enabled/default

# 4. Test Nginx syntax
sudo nginx -t

# 5. Reload Nginx
sudo systemctl restart nginx
```

### Step 7.3: Activate Free SSL Certificate (HTTPS Padlock)
Run Certbot to fetch and configure official Let's Encrypt SSL certificates:
```bash
sudo certbot --nginx -d eastportinternationalcollege.ac.ke -d www.eastportinternationalcollege.ac.ke -d portal.eastportinternationalcollege.ac.ke --agree-tos --email info@eastportinternationalcollege.ac.ke --redirect --non-interactive
```

Once complete, open your browser and navigate to:
👉 **`https://portal.eastportinternationalcollege.ac.ke`**
or
👉 **`https://eastportinternationalcollege.ac.ke`**

Your Eastport College Portal is now fully operational with an HTTPS security padlock!

---

## Phase 8: Automated Nightly Backups & Zero Data Loss

### Automated 2:00 AM Cron Schedule
Your VPS is configured with a nightly cron job that runs:
```bash
cd /var/www/eastport-erp && npm run db:backup >> /var/www/eastport-erp/logs/cron_backup.log 2>&1
```

### Where Backups Are Saved:
* `/var/www/eastport-erp/database/backups/`
* `database-latest.sql` (Raw SQL dump for instant restore)
* `database-latest.json` (JSON document store snapshot)
* `database-backup-YYYY-MM-DD...` (Dated snapshots of every day's transactions)

### To Manually Trigger a Backup at Any Time:
```bash
cd /var/www/eastport-erp
npm run db:backup
```

### To Download Backups to Your Local Computer (Windows PowerShell):
```powershell
# Run from PowerShell on your local computer:
scp root@YOUR_VPS_IP:/var/www/eastport-erp/database/backups/database-latest.sql "c:\Users\Admin\Desktop\eastport-backup.sql"
```

---

## Phase 9: How Future Updates Work (1-Command Deployment)

Whenever you make improvements, add features, or adjust designs in the future:

### Step 9.1: On Your Local Computer (Windows)
1. Make your changes and test them locally.
2. Push to GitHub:
   ```powershell
   cd "c:\Users\Admin\Desktop\Eastport-College-ERP"
   # (Or: cd "c:\Users\Admin\Desktop\New Project")
   git add .
   git commit -m "Describe your update here"
   git push origin main
   ```

### Step 9.2: On Your VPS Server (1 Single Command)
Connect to your VPS via SSH and run:
```bash
cd /var/www/eastport-erp
bash deploy/deploy.sh
```

### How `deploy.sh` Protects the System:
1. **Pre-Deployment Snapshot**: It creates an automatic backup in `database/backups/` before touching any code.
2. **Pull Updates**: It fetches the latest code from GitHub.
3. **Installs & Builds**: It installs any new libraries and recompiles assets (`npm run build`).
4. **Zero-Loss Database Migration**: It non-destructively merges any new schema fields or seed accounts without overwriting live user data, passwords, or fee receipts.
5. **Zero-Downtime Reload**: It reloads PM2 cluster processes so active students and staff experience zero interruption.

---

## Phase 10: Complete Troubleshooting & Diagnostic Handbook

### 1. View Live Application Logs
```bash
# View real-time output and error logs
pm2 logs eastport-erp

# View last 100 log lines
pm2 logs eastport-erp --lines 100
```

### 2. Restarting Services
```bash
# Restart the Node.js ERP application
pm2 restart eastport-erp

# Restart the PostgreSQL Database Server
sudo systemctl restart postgresql

# Restart the Nginx Web Server
sudo systemctl restart nginx
```

### 3. PostgreSQL Database Direct Inspection
```bash
# Enter the database console directly
sudo -u postgres psql -d eastport_erp

# Common SQL commands:
# List all tables:
\dt

# View all administrators:
SELECT id, full_name, email, role, phone FROM user_accounts WHERE role IN ('Super Admin', 'School Director', 'Principal');

# Exit database console:
\q
```

### 4. Check Open Ports & Firewall
```bash
# Check UFW firewall status
sudo ufw status

# Verify ports 80, 443, and 3000 are listening
sudo netstat -tulpn | grep -E '3000|80|443|5432'
```

### 5. Default Administrative Logins Reference
| Account Name | Role | Primary Login Identifier | Default PIN | Default State |
| :--- | :--- | :--- | :--- | :--- |
| **Moses Terer** | School Director & Founder | `0728242208` or `mosestere@gmail.com` | `1234` | View-Only / Read-Only Audit |
| **Kipkoech Mutai** | College Principal | `0728723453` or `benjamin.mutai3@gmail.com` | `1234` | Executive Read-Only |
| **Sharon Bowen** | Head Accountant / Bursar | `0722144252` or `sharonjbowen@gmail.com` | `1234` | Full Finance Access |
| **Kevin Obiye** | Super Admin | `0701863116` or `kevin.obiye@eastportcollege.ac.ke` | `1234` | Sovereign Full Control |
| **Kevin Nyabuto** | System Developer | `0704247729` or `dongletechnologies@gmail.com` | `1234` | Architecture & RBAC Hub |
| **Purity Wanjiru** | Super Admin | `0795227216` or `purity.wanjiru@dongletechnologies.co.ke` | `1234` | Sovereign Full Control |

---
**Eastport International Training College** • TVETA Registration: `TVETA/REG/COLLEGE/00341`  
*Kericho CBD Campus, Chai Plaza 2nd Floor (Kipchimatt Building), Next to I&M Bank*
