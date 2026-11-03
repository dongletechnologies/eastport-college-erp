# Eastport International Training College — Complete GitHub & VPS Production Deployment Guide

> **Official College Domain**: `eastportinternationalcollege.ac.ke`  
> **Subdomains Supported**: `www.eastportinternationalcollege.ac.ke`, `portal.eastportinternationalcollege.ac.ke`, `admissions.eastportinternationalcollege.ac.ke`  
> **Institutional Credentials**: TVETA Registered (`TVETA/REG/COLLEGE/00341`) | KNEC National Examination Centre Code (`401002`)  
> **Physical Campus**: Chai Plaza 2nd Floor, Kenyatta Street, Kericho CBD, Kenya  
> **Repository Branch**: `main`

---

## Architecture: Single Unified Distribution

This repository houses **BOTH** the public college website and the entire ERP Management Portal in a single, high-performance Node.js 22 + React 19 + PostgreSQL 16 stack:

1. **Public College Website (`/`)**:
   - Fast, SEO-optimized, mobile-responsive institutional website.
   - 253 Approved TVETA & KNEC course catalog across all 11 academic faculties.
   - Interactive Inquiry Desk, 4-step Admissions Guide, and Fee Schedules.
   - Real-time Visual Website CMS strictly accessible only to authorized technical admins.
   - Multi-format brand favicons (`favicon.ico`, `favicon.png`, `eastport_favicon.svg`, `apple-touch-icon.png`).

2. **College Management ERP Portal (`/` via Sign-in or direct role access)**:
   - Real-time multi-user student information system (Clean-slate baseline: 0 students, verified staff roster, live onboarding ready).
   - Automated fee billing, M-Pesa C2B / STK Daraja instant ledger reconciliation, receipts, and cashbook.
   - Examinations, mark entry, transcripts, and KNEC grading scales.
   - Timetable lecture allocation engine.
   - Multi-room WebSocket synchronizer (`socket.io`).
   - Dedicated PostgreSQL 16 database engine with automated nightly backup cron.

---

## 🚀 Part 1: Push Your Code to GitHub (Local Computer)

Your local repository is already initialized on the `main` branch with all production code, database seeds, and deployment scripts committed.

### Step 1: Create a New Repository on GitHub
1. Open your browser and go to [https://github.com/new](https://github.com/new).
2. Set the repository name to: **`eastport-college-erp`** (or your preferred name).
3. Set the repository visibility to **Private** (recommended for an institutional ERP containing internal schemas).
4. **Do NOT** check "Add a README file", ".gitignore", or "license" (your local repository already has all of these).
5. Click **Create repository**.

### Step 2: Link Your Local Repository to GitHub & Push
Open your computer terminal or PowerShell in `c:\Users\Admin\Desktop\Eastport-College-ERP` and run:

```bash
# Add your GitHub repository as remote 'origin' (replace with your GitHub username):
git remote add origin https://github.com/YOUR_GITHUB_USERNAME/eastport-college-erp.git

# Ensure you are on the 'main' branch:
git branch -M main

# Push the entire project to GitHub:
git push -u origin main
```

*(If you use SSH keys with GitHub, use `git remote add origin git@github.com:YOUR_GITHUB_USERNAME/eastport-college-erp.git` instead).*

---

## 🌐 Part 2: Deploy from GitHub onto Your VPS (Step-by-Step)

### Step 1: SSH into Your VPS
```bash
ssh root@YOUR_VPS_IP
```

---

### Step 2: Configure a GitHub Deploy Key (For Private Repositories)
If your repository is **Private**, generate a secure, read-only SSH Deploy Key on your VPS so it can pull code without asking for your personal GitHub password:

```bash
# Generate a new SSH key on the VPS:
ssh-keygen -t ed25519 -C "vps@eastportinternationalcollege.ac.ke" -f ~/.ssh/id_ed25519 -N ""

# Display the public key:
cat ~/.ssh/id_ed25519.pub
```

1. Copy the displayed key (starts with `ssh-ed25519 ...`).
2. Go to your repository on GitHub: **Settings ➔ Deploy keys ➔ Add deploy key**.
3. Title: **`Eastport Production VPS`**
4. Paste the key into the **Key** field.
5. Leave "Allow write access" unchecked (read-only is safest). Click **Add key**.
6. Verify connection from your VPS terminal:
   ```bash
   ssh -T git@github.com
   # You will see: "Hi USERNAME/eastport-college-erp! You've successfully authenticated..."
   ```

---

### Step 3: Clone the Repository to `/var/www/eastport-erp`
```bash
# Create the standard web directory:
sudo mkdir -p /var/www/eastport-erp
sudo chown -R $USER:$USER /var/www/eastport-erp

# Clone via SSH (Private repo):
git clone git@github.com:YOUR_GITHUB_USERNAME/eastport-college-erp.git /var/www/eastport-erp

# (Or if Public repo via HTTPS):
# git clone https://github.com/YOUR_GITHUB_USERNAME/eastport-college-erp.git /var/www/eastport-erp

cd /var/www/eastport-erp
```

---

### Step 4: Run the 1-Command Automated VPS Installer
Run the bundled deployment setup script:
```bash
sudo bash deploy/setup-vps.sh
```

#### What `deploy/setup-vps.sh` automatically configures:
1. **OS Packages**: Updates Ubuntu repositories and installs Node.js 22 LTS, npm, PM2, Git, UFW firewall, Nginx, Certbot, build-essential, and PostgreSQL 16.
2. **Security**: Enables UFW firewall, allowing only port 22 (SSH), port 80 (HTTP), and port 443 (HTTPS).
3. **Database**: Creates PostgreSQL user `eastport_user` with password `Eastport2026SecurePass!` and database `eastport_erp`.
4. **Nginx Reverse Proxy**: Deploys an optimized Nginx server block with WebSocket upgrade headers (`Upgrade $http_upgrade`), HTTP/2, Gzip compression, and 1-year asset caching.
5. **SSL Bootstrap**: Installs a temporary self-signed SSL certificate so Nginx passes configuration syntax checks immediately before Let's Encrypt is issued.
6. **Nightly Backups**: Installs a daily 2:00 AM PostgreSQL database snapshot backup cron job with automatic 30-day rotation.

---

### Step 5: Initialize Production Environment & Seed Database
```bash
cd /var/www/eastport-erp

# 1. Activate production environment configuration:
cp .env.production .env

# 2. Install production dependencies:
npm ci --prefer-offline --no-audit

# 3. Seed canonical database (253 courses, timetable, website CMS, institutional staff accounts; students clean-slate nil):
npm run db:seed

# 4. Compile high-performance production bundles (dist/server.cjs & client assets):
npm run build
```

---

### Step 6: Start Application with PM2 Cluster
```bash
# Start the production cluster:
pm2 start ecosystem.config.cjs --env production

# Save PM2 state so the server recovers automatically after VPS reboots:
pm2 save
sudo pm2 startup systemd -u $USER --hp $HOME
```

---

### Step 7: Issue Free Official Let's Encrypt SSL Certificates
Point your domain DNS **A-record** (`@` and `www`) to `YOUR_VPS_IP`, then run:

```bash
sudo bash deploy/ssl-setup.sh
```

*(Alternatively, run Certbot directly)*:
```bash
sudo certbot --nginx -d eastportinternationalcollege.ac.ke -d www.eastportinternationalcollege.ac.ke
```

---

## 🔄 Part 3: Zero-Downtime Updates with GitHub (Push-to-Deploy)

Whenever you make future improvements locally (editing code, updating copy, or adding features):

### On Your Computer:
```bash
git add .
git commit -m "feat: updated website copy and fee schedules"
git push origin main
```

### On Your VPS:
Run the single automated update command:
```bash
cd /var/www/eastport-erp
npm run deploy
```

`npm run deploy` automatically:
1. Takes a safety database snapshot backup before touching code (`npm run db:backup`).
2. Pulls the latest commits from GitHub (`git fetch origin && git reset --hard origin/main`).
3. Installs any newly added npm packages (`npm ci`).
4. Compiles production assets (`npm run build`).
5. Runs schema migrations and seeds (`npm run db:seed`).
6. Performs a zero-downtime rolling reload of PM2 cluster workers (`pm2 reload ecosystem.config.cjs`).
7. Tests the live health endpoint (`curl -f http://127.0.0.1:3000/api/health`).

### Automated GitHub Actions CI/CD (Optional)
This repository includes [`.github/workflows/deploy.yml`](file:///.github/workflows/deploy.yml). If you add your VPS IP and SSH private key to **GitHub Repo ➔ Settings ➔ Secrets and variables ➔ Actions**, GitHub will automatically execute `npm run deploy` on your VPS every time you push to `main`!

---

## 📦 Part 4: Alternative Deployment Methods (Offline / Without Git)

If you ever need to upload the system without using GitHub:

Two pre-packaged, ultra-compact production archives are generated in the root folder:
- **`eastport-erp-vps.tar.gz`** (10.49 MB) — Linux tarball (recommended for Linux servers)
- **`eastport-erp-vps.zip`** (10.58 MB) — Standard zip for FileZilla / cPanel / CyberPanel

To regenerate these archives locally at any time, run:
```bash
npm run pack:vps
```

### Uploading via SCP / SFTP:
```bash
# Upload Linux tarball via SCP (Takes ~5 seconds):
scp eastport-erp-vps.tar.gz root@YOUR_VPS_IP:/var/www/

# On VPS:
mkdir -p /var/www/eastport-erp
tar -xzf /var/www/eastport-erp-vps.tar.gz -C /var/www/eastport-erp
cd /var/www/eastport-erp
sudo bash deploy/setup-vps.sh
```

---

## 🔒 Part 5: Website CMS Access Control

The Public Website Visual CMS is strictly restricted to designated technical administrators:

| User | Role | System ID | Email | Website CMS Access |
|---|---|---|---|---|
| **Kevin Obiye** | Super Admin | `USR-ADMIN-OBIYE` | `kevin.obiye@eastportcollege.ac.ke` | **Authorized Editor** |
| **Kevin Nyabuto** | System Developer | `USR-SUPERADMIN` | `dongletechnologies@gmail.com` | **Authorized Editor** |
| **Purity Wanjiru** | Super Admin | `USR-ADMIN-PURITY` | `purity.wanjiru@dongletechnologies.co.ke` | **Authorized Editor** |
| **Moses Terer** | School Director | `USR-DIR-TERER` | `mosestere@gmail.com` | **NO CMS ACCESS** *(Hidden)* |
| **Kipkoech Mutai** | College Principal | `USR-ADMIN-MUTAI` | `BENJAMIN.MUTAI3@GMAIL.COM` | **NO CMS ACCESS** *(Hidden)* |
| **Sharon Bowen** | Accountant / Bursar | `USR-STF-003` | `SHARONJBOWEN@GMAIL.COM` | **NO CMS ACCESS** |

- **Director Moses Terer** and **Principal Kipkoech Mutai** will **never see** the floating CMS button, the top bar "Edit Photos & Copy" button, or inline "Change Photo" buttons on the public website.
- In ERP Settings, the "Public Website & Media CMS" tab is completely hidden from Director Terer and Principal Mutai.

---

## 🩺 Part 6: Live Verification & Diagnostic Commands

### 1. Check HTTP Health Status
```bash
curl -i http://127.0.0.1:3000/api/health
```
Expected output:
```json
{
  "status": "healthy",
  "institution": "Eastport International Training College",
  "domain": "eastportinternationalcollege.ac.ke",
  "environment": "production"
}
```

### 2. Verify Database Records
```bash
sudo -u postgres psql -d eastport_erp -c "
SELECT 
  (SELECT COUNT(*) FROM students) AS enrolled_students,
  (SELECT COUNT(*) FROM user_accounts) AS registered_users,
  (SELECT COUNT(*) FROM eastport_courses) AS approved_courses,
  (SELECT COUNT(*) FROM timetable_entries) AS timetable_slots,
  (SELECT COUNT(*) FROM app_data_stores) AS active_collections;
"
```
Expected counts:
- `enrolled_students`: **0** (Clean-slate baseline ready for real admissions)
- `approved_courses`: **253**
- `active_collections`: **38+** (including `website_cms`)

### 3. Check PM2 Status & Live Logs
```bash
# View active cluster status and CPU/memory usage:
pm2 status

# Stream live server logs:
pm2 logs eastport-erp --lines 40
```

### 4. Check Nginx Status
```bash
sudo nginx -t
sudo systemctl status nginx
```

---

## 🔑 Administrative Portals & Default Logins

| Portal View | URL | Default Passcode / Credentials |
|---|---|---|
| **Public Website** | `https://eastportinternationalcollege.ac.ke/` | Public Access |
| **Website Visual CMS** | Floating button on website | Technical Admin Passcode: `Dongle2026!` or `1234` |
| **ERP Portal Login** | `https://eastportinternationalcollege.ac.ke/#/login` | Default password for all staff: `1234` |
| **Super Admin Login** | `kevin.obiye@eastportcollege.ac.ke` | `1234` |
| **System Developer Login**| `dongletechnologies@gmail.com` | `1234` |
