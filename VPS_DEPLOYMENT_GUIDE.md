# Eastport International Training College — Complete VPS Deployment & Production Hosting Guide

> **Official College Domain**: `eastportinternationalcollege.ac.ke`  
> **Subdomains Supported**: `www.eastportinternationalcollege.ac.ke`, `portal.eastportinternationalcollege.ac.ke`, `admissions.eastportinternationalcollege.ac.ke`  
> **Institutional Credentials**: TVETA Registered (`TVETA/REG/COLLEGE/00341`) | KNEC National Examination Centre Code (`401002`)  
> **Physical Location**: Chai Plaza 2nd Floor, Kenyatta Street, Kericho CBD, Kenya  

---

## Executive Overview: Single Unified System

This codebase contains **BOTH** the public institutional website and the full College ERP & Management Portal in a single, high-performance Node.js + React production distribution:

1. **Public College Website (`/`)**:
   - Modern institutional homepage with high-resolution photography and luminous overlays.
   - Single-page **About Us** with Vision & Mission, Campus Profile, Statutory Accreditations, and Campus Life.
   - Comprehensive **253 Approved TVETA & KNEC Course Catalog** across all 11 specialized academic faculties.
   - 4-step Admissions Guide, Entry Grade Requirements (Diploma C-, Craft Certificate D, Artisan D-/KCPE), and Mandatory Documents Checklist.
   - Fees Policy, M-Pesa Paybill instruction guide, installment milestones, and County / NG-CDF bursary acceptance.
   - Interactive Inquiry Desk with automated phone/SMS counselor dispatch.
   - College Calendar of Events & Almanac.
   - Dynamic Visual Website CMS (tied strictly to designated technical administrators: Kevin Obiye, Kevin Nyabuto, and Purity Wanjiru; College Director Moses Terer and Principal Kipkoech Mutai do not possess website CMS access).
   - High-resolution SVG and multi-format favicons (`/favicon.ico`, `/favicon.png`, `/eastport_favicon.svg`, `/apple-touch-icon.png`).

2. **College Management ERP Portal (`/` via Sign-in or direct role access)**:
   - Real-time multi-user student information system (307 real students, parents, staff roster).
   - Automated fee billing, M-Pesa C2B / STK Daraja instant ledger reconciliation, receipts, and cashbook.
   - Examinations, mark entry, transcripts, and KNEC grading scales.
   - Timetable lecture allocation engine.
   - Multi-room WebSocket synchronizer (`socket.io`).
   - Dedicated PostgreSQL 16 database engine with automated nightly backup cron.

---

## Ready-Made Pre-Packaged Bundles (Fastest Upload)

The project directory already includes pre-packaged, ultra-compact production archives:
- **`eastport-erp-vps.tar.gz`** (10.49 MB) — **RECOMMENDED FOR UBUNTU VPS** (Unpacks in seconds with native `tar`)
- **`eastport-erp-vps.zip`** (10.58 MB) — Standard zip for FileZilla, cPanel, CyberPanel, or WinSCP

Both bundles include the pre-compiled `dist/` bundle (`dist/server.cjs` and client bundles), all 4 favicon formats, TVETA 253 courses, real student & staff seed datasets, `.env.production`, and automated setup scripts. To generate new archives at any time, run `npm run pack:vps`.

---

## 3 Quick Methods to Upload the Whole System to Your VPS

### Method 1: Upload Pre-Packaged Tarball or Zip (Recommended - 10.5 MB)
From your local terminal or command prompt:
```bash
# Upload Linux tarball via SCP (Takes ~5 seconds):
scp eastport-erp-vps.tar.gz root@YOUR_VPS_IP:/var/www/

# Or upload via FileZilla / WinSCP / cPanel File Manager to /var/www/
```

Then on your VPS terminal:
```bash
# Extract into project directory:
sudo mkdir -p /var/www/eastport-erp
sudo tar -xzf /var/www/eastport-erp-vps.tar.gz -C /var/www/eastport-erp
sudo chown -R $USER:$USER /var/www/eastport-erp
cd /var/www/eastport-erp
```
*(If using the zip file: `sudo unzip -o /var/www/eastport-erp-vps.zip -d /var/www/eastport-erp`)*

### Method 2: Git Clone
On your VPS terminal:
```bash
sudo mkdir -p /var/www/eastport-erp
sudo chown -R $USER:$USER /var/www/eastport-erp
git clone <your-repository-url> /var/www/eastport-erp
cd /var/www/eastport-erp
```

### Method 3: Direct Rsync from Your Local Machine
From your local command prompt or terminal:
```bash
rsync -avz --exclude 'node_modules' --exclude '.git' ./ user@YOUR_VPS_IP:/var/www/eastport-erp/
```

---

## Automated 1-Command VPS Setup (Ubuntu 24.04 LTS / 22.04 LTS / Debian 12)

Once files are uploaded to `/var/www/eastport-erp`:

```bash
cd /var/www/eastport-erp
sudo bash deploy/setup-vps.sh
```

### What `deploy/setup-vps.sh` automatically configures:
1. Updates package repositories (`apt update && apt upgrade`).
2. Installs **Node.js 22 LTS**, npm, PM2, Git, UFW firewall, Nginx, Certbot, build-essential, and PostgreSQL 16.
3. Configures UFW firewall allowing only SSH (port 22), HTTP (port 80), and HTTPS (port 443).
4. Creates PostgreSQL database `eastport_erp` and user `eastport_user` with password `Eastport2026SecurePass!`.
5. Deploys optimized Nginx reverse proxy with HTTP/2, WebSocket sticky sessions, Gzip compression, and 1-year asset caching.
6. Sets up automated nightly PostgreSQL backup cron job running at 2:00 AM daily with 30-day rotation.

---

## Launching the Application (Step-by-Step)

After running `setup-vps.sh`:

```bash
cd /var/www/eastport-erp

# 1. Copy production environment file
cp .env.production .env

# 2. Install dependencies
npm ci --prefer-offline --no-audit

# 3. Synchronize database (all 307 students, 253 courses, timetable, website CMS)
npm run db:seed

# 4. Compile high-performance production bundles
npm run build

# 5. Start with PM2 Process Manager
pm2 start ecosystem.config.cjs --env production

# 6. Save PM2 list so the application automatically restarts on server reboot
pm2 save
sudo pm2 startup systemd -u $USER --hp $HOME

# 7. Secure with Free Let's Encrypt SSL Certificates
sudo bash deploy/ssl-setup.sh
```

---

## Verifying Your Live Deployment

### 1. Check HTTP Health Status
```bash
curl -I http://127.0.0.1:3000/api/health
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

### 2. Check Database Entity Counts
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
- `enrolled_students`: **307**
- `approved_courses`: **253**
- `active_collections`: **38+** (including `website_cms`)

### 3. Check Live Process & Logs
```bash
pm2 status
pm2 logs eastport-erp --lines 30
```

---

## Default Administrative Logins for the ERP Portal

| Role | Name | Email / Username | Phone / Contact | Website CMS Access |
|---|---|---|---|---|
| **System Developer** | Kevin Nyabuto | `dongletechnologies@gmail.com` | `0704247729` | **Authorized CMS Editor** |
| **Super Admin** | Kevin Obiye | `kevin.obiye@eastportcollege.ac.ke` | `0701863116` | **Authorized CMS Editor** |
| **Super Admin** | Purity Wanjiru | `purity.wanjiru@dongletechnologies.co.ke` | `0795227216` | **Authorized CMS Editor** |
| **School Director** | Moses Terer | `mosestere@gmail.com` | `0728242208` | *No CMS Access (Academic & Institutional Governance)* |
| **Principal** | Kipkoech Mutai | `BENJAMIN.MUTAI3@GMAIL.COM` | `0728723453` | *No CMS Access (Academic Leadership)* |
| **Accountant / Bursar** | Sharon Bowen | `SHARONJBOWEN@GMAIL.COM` | `0722144252` | *No CMS Access* |
| **Examination Master** | Wickliff Kigen | `KCWYCLIFFE@GMAIL.COM` | `0797202099` | *No CMS Access* |

*(Initial default password for administrative staff accounts is `1234` or set via `.env`)*

---

## Managing Future Zero-Downtime Updates

Whenever you make changes to website copy, photos, or code, simply run:

```bash
cd /var/www/eastport-erp
npm run deploy
```

This automated deployment script takes a pre-deployment database snapshot, pulls git updates, builds the production bundle, synchronizes database schemas, and reloads PM2 with **zero dropped requests**.
