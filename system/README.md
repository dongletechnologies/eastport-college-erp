# 🏛️ Eastport International College - System Database & VPS Deployment Guide

This directory (`/system`) contains the complete automated database provisioning, migration, seed, and VPS deployment toolchain for **Eastport International College (EITC)**.

---

## 📁 System Folder Structure

```
system/
├── database/
│   ├── schema.sql           # PostgreSQL production schema (30+ tables, indexes, audit logs)
│   ├── seeds.sql            # Default seeds (Admins, Schools, 8+ Courses, 13 Voteheads, Hostels)
│   ├── init_db.js           # Cross-platform Node.js database initializer
│   ├── init_db.sh           # Automated Linux VPS database & user provisioner
│   ├── backup.sh            # Automated gzipped database backup script with 30-day retention
│   ├── restore.sh           # Point-in-time database restore script
│   ├── db_client.ts         # High-performance connection pool adapter & health checker
│   └── db_config.json       # Database metadata & table index mapping
├── scripts/
│   ├── setup_vps.sh         # 1-Click Master VPS setup script (Node.js, PostgreSQL, Nginx, PM2)
│   └── health_check.sh      # System load, memory, disk, and database diagnostic monitor
├── config/
│   ├── .env.vps.example     # Production environment variables template
│   ├── nginx.conf           # Production Nginx reverse proxy with SSL & WebSockets
│   └── ecosystem.vps.cjs    # PM2 cluster configuration with auto-restart
└── README.md                # This deployment documentation
```

---

## 🚀 Quick Deployment to VPS (Single Command)

### Option 1: Complete 1-Click Setup (New VPS)
On your fresh Ubuntu / Debian VPS server, run:

```bash
# 1. Clone repository & enter directory
git clone https://github.com/your-org/eastport-college.git
cd eastport-college

# 2. Run master provisioning script
bash system/scripts/setup_vps.sh
```

This will automatically:
1. Update system packages
2. Install Node.js 20 LTS, build essentials, and PM2
3. Install and configure PostgreSQL
4. Create the `eastport_user` user and `eastport_erp` database
5. Execute `schema.sql` and `seeds.sql`
6. Configure the UFW firewall (Ports 22, 80, 443, 3000)
7. Build the application for production

---

### Option 2: Initialize Database on Existing Server

If PostgreSQL is already installed on your VPS, simply run:

```bash
# Run the automated database provisioner:
bash system/database/init_db.sh

# Or via Node.js:
npm run system:db:init
```

---

## 📊 Database Management Commands

| Action | Command | Description |
| :--- | :--- | :--- |
| **Initialize DB** | `npm run system:db:init` | Runs schema migrations and seed population |
| **Backup Database** | `bash system/database/backup.sh` | Creates a compressed `.sql.gz` dump in `system/database/backups/` |
| **Restore Database** | `bash system/database/restore.sh <file>` | Restores a database backup archive |
| **Health Check** | `bash system/scripts/health_check.sh` | Checks RAM, CPU, PostgreSQL, PM2, and API endpoints |
| **Start Service** | `npm run pm2:start` | Launches application under PM2 cluster mode |
| **View Logs** | `npm run pm2:logs` | Monitors live application and error logs |

---

## ⚙️ Environment Configuration (`.env`)

Copy `system/config/.env.vps.example` to `.env`:

```bash
cp system/config/.env.vps.example .env
```

Ensure your `DATABASE_URL` matches your PostgreSQL configuration:

```env
DATABASE_URL="postgresql://eastport_user:Eastport2026SecurePass!@127.0.0.1:5432/eastport_erp?sslmode=disable"
```

---

## 🔒 Automated Daily Backups (Cron Job)

To schedule automated daily database backups at 02:00 AM, add this line to your VPS crontab (`crontab -e`):

```cron
0 2 * * * cd /var/www/eastport-college && bash system/database/backup.sh >> /var/log/eastport_backup.log 2>&1
```

---

## 📞 Support & Contacts
- **Technical Lead**: Dongle Technologies / System Administrator
- **Institution**: Eastport International College, Kericho CBD Campus
- **TVETA Registration**: TVETA/REG/COLLEGE/00341
