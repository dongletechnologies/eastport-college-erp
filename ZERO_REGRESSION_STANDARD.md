# 🛡️ Eastport International College ERP — Zero-Regression & Working-Functionality Preservation Standard

This document establishes the mandatory architectural contract governing all code edits, git commits, and VPS production deployments.

---

## 1. Golden Rule of Functional Invariance
> **Adding a new feature, role, or submodule must NEVER disrupt, alter, rename, disable, or remove any working feature, button, workflow, or data behavior in any existing module.**

Every change is strictly scoped to what was explicitly requested. If a task requires modifying Module A (e.g. Finance), all other modules (Academics, Admissions, Timetabling, Exams, Procurement, Hostels, Clinic, LMS, Settings) must remain completely untouched in their working state.

---

## 2. UI & Functional Component Safeguards
1. **Button & Action Preservation**:
   - Never delete or comment out existing action buttons (e.g. "Export PDF", "Print Receipt", "Take Rollcall", "Enter Marks", "Inspect", "Bulk Import").
   - Never change button click handlers or route callbacks unless that specific button's behavior was the explicit subject of the prompt.
2. **Permission Integrity**:
   - When adding a new role (e.g. `School Director`), ensure all existing roles (`Principal`, `Super Admin`, `Dean`, `Teacher`, `Bursar`, `Receptionist`, `Student`, `Parent`) retain their exact established permissions across all 38 system modules.
   - Restricting a module for a role (e.g. removing Finance access for Teachers) must be handled through granular access control functions (`canAccessFinance`) rather than altering the core rendering of the module for authorized roles.
3. **Workspace Dual-Role Support**:
   - Staff with dual responsibilities (e.g. Principal Mutai as Principal and Senior Lecturer) must retain their workspace switchers ("Switch to Full Lecturer View" / "Admin Portal") without disruption.

---

## 3. Database & Data Immutability Contract
1. **Zero Data Loss Guarantee**:
   - Production transactional data (enrolled students, fee receipts, payment invoices, attendance marks, staff rosters, audit trails) must NEVER be dropped, reset, or overwritten during git updates or VPS deployments.
2. **Idempotent Migrations**:
   - All SQL and schema scripts MUST use `ON CONFLICT DO NOTHING` or non-destructive merge.
   - `scripts/seed_canonical_to_postgres.ts` checks if keys already exist in `app_data_stores` before writing, ensuring live production edits are 100% preserved.
3. **Automated Pre-Deployment Snapshots**:
   - `deploy/deploy.sh` executes `npm run db:backup` to create a timestamped backup in `database/backups/` before pulling git updates or reloading processes.

---

## 4. Pre-Deployment Verification Protocol
Before any update is committed to git or deployed to the VPS:
1. **Type & Syntax Check**:
   - Run `npx tsc --noEmit` to verify type safety and identify any missing icon imports or type collisions.
2. **Full Production Build**:
   - Run:
     ```bash
     npm run build
     ```
   - Verify that:
     - Vite builds the frontend assets in `dist/` with zero JSX or syntax errors.
     - esbuild bundles the Node.js production server in `dist/server.cjs`.
3. **Database Dump Generation**:
   - Run `npm run db:backup` to ensure all latest canonical seeds are safely reflected in `database/backups/database-latest.sql` and `database/backups/database-latest.json`.
4. **Zero-Downtime VPS Reload**:
   - Execute `bash deploy/deploy.sh` on the VPS. The script will backup live data, pull latest git changes, run non-destructive migrations, and reload PM2 processes without dropping user connections.
