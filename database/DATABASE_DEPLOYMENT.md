# EASTPORT INTERNATIONAL COLLEGE PORTAL - DATABASE & DATA PRESERVATION DEPLOYMENT MANUAL

## Critical Data Preservation Mandate

The application contains **REAL, EXISTING DATA** (students, fee payments, exam transcripts, courses, staff, audit logs).

**STRICT RULE**: Under no circumstances should existing data be deleted, truncated, or overwritten during migrations, seed execution, or VPS deployments.

---

## 1. Database Identification & Technology

- **Local Embedded Engine**: Local browser storage (`localStorage` + `EastportCollegeDatabase` key-value engine with prefix `eastport_college_`).
- **Production Server / VPS Engine**: PostgreSQL database managed via `pg` Pool adapter in [`src/db/vpsPostgres.ts`](file:///c:/Users/Admin/Desktop/New%20Project/src/db/vpsPostgres.ts).
- **Dual-Mode Persistence Architecture**: Local embedded persistence for zero-latency client state + PostgreSQL on VPS for central multi-user ledger.

---

## 2. Directory Structure

```
database/
├── migrations/
│   └── 001_init_schema.sql         # Safe DDL (CREATE TABLE IF NOT EXISTS)
├── seeds/
│   └── 001_seed_initial_data.sql   # Safe Idempotent Seeds (ON CONFLICT DO NOTHING)
├── backups/
│   ├── database-latest.json        # Latest JSON Data Backup
│   └── database-latest.sql         # Latest Production SQL Export Dump
└── DATABASE_DEPLOYMENT.md          # Deployment & Recovery Manual
```

---

## 3. Database Export & Backup Procedure

To take a full backup of all current data:

```bash
npm run db:backup
```

This generates:
- `database/backups/database-backup-[YYYY-MM-DD].json`
- `database/backups/database-dump-[YYYY-MM-DD].sql`
- `database/backups/database-latest.json`
- `database/backups/database-latest.sql`

All SQL statements use `INSERT INTO ... ON CONFLICT DO NOTHING;` to guarantee existing rows are preserved when imported.

---

## 4. Local to VPS Deployment Workflow

### Step A: Export Local Data
```bash
npm run db:backup
```

### Step B: Transfer Backup to VPS
```bash
scp database/backups/database-latest.sql user@vps_ip:/var/www/eastport-portal/database/backups/
```

### Step C: Restore Database on VPS
On the VPS server, run:
```bash
DATABASE_URL=postgres://postgres:PASSWORD@localhost:5432/eastport_international_college_db npm run db:restore
```

---

## 5. VPS 2 GB RAM PostgreSQL Resource Configuration

Add the following settings to `/etc/postgresql/15/main/postgresql.conf` on the 2 GB VPS to prevent out-of-memory issues:

```ini
max_connections = 30
shared_buffers = 128MB
effective_cache_size = 512MB
maintenance_work_mem = 32MB
checkpoint_completion_target = 0.9
wal_buffers = 4MB
default_statistics_target = 100
random_page_cost = 1.1
work_mem = 4MB
min_wal_size = 80MB
max_wal_size = 1GB
```

---

## 6. Post-Migration Data Integrity Verification

After restoring the backup on VPS, verify record counts:
- **Students**: Count matches local admission records (`EITC/CBM/0241/026` / Kelvin Kuria Kamau).
- **Exam Marks**: 18 official transcript marks preserved.
- **Fee Receipts**: Payment receipts intact with transaction references (`RFF91XN892`, `KCB-DEP-77382`).
- **Staff Accounts**: 9 staff records intact.

---

## 7. Emergency Recovery Procedure

If a migration fails or data appears missing, restore from the latest backup:

```bash
DATABASE_URL=postgres://postgres:PASSWORD@localhost:5432/eastport_international_college_db npx tsx scripts/restore_database.ts
```
