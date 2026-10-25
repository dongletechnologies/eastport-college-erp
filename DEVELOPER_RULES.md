# 🛡️ Eastport College ERP — Developer Rules & Code Modification Standard

## CRITICAL RULE: STRICT SURGICAL EDITING & ZERO REGRESSION GUARANTEE
> **All future development, bug fixes, or enhancements MUST strictly make changes ONLY to the affected area without modifying, overriding, deleting, or destabilizing any existing working features, buttons, modules, or live database records.**

---

### Non-Negotiable Institutional Engineering Principles:

1. **Surgical Precision & Scope Containment**:
   - Make precise, targeted changes exclusively to the exact function, line block, or component required.
   - Do NOT rewrite or replace entire files when only a specific function or sub-section is being modified.
   - Never remove or alter existing buttons, actions, event handlers, navigation tabs, or CSS classes unless expressly requested.

2. **Preserve All Existing Modules, Buttons & Functionalities**:
   - Every existing module (Admissions, Academics, Finance, Fees, Timetables, Attendance, Exams, Procurement, Hostels, Clinic, Transcripts, Student Dossiers, etc.) must remain fully functional.
   - Adding a new capability must NEVER break or alter existing button behaviors or UI flows in other modules.
   - When introducing new role permissions or access tiers, existing roles must retain their established access unless explicit changes were ordered.

3. **Database & Data Behavior Immutability (Zero Data Loss)**:
   - Live production transactional data (enrolled students, fee receipts, invoices, marks, audit logs, user credentials) must NEVER be wiped, dropped, or overwritten.
   - Database migrations and seed scripts MUST ALWAYS use idempotent clauses (`ON CONFLICT (id) DO NOTHING` or non-destructive field merge).
   - `scripts/seed_canonical_to_postgres.ts` and `system/database/seeds.sql` must strictly preserve existing production rows in PostgreSQL `app_data_stores` and relational tables.
   - Destructive statements (`DROP TABLE CASCADE`, `TRUNCATE`, unconstrained `DELETE`) are strictly prohibited in deployment scripts.

4. **Zero-Downtime VPS Deployment Safety**:
   - `deploy/deploy.sh` automatically performs a pre-deployment database snapshot (`database/backups/`) before pulling updates or applying migrations.
   - Application builds must generate both the optimized client bundle and the bundled Node.js server (`dist/server.cjs`) before restarting processes.
   - PM2 reloads processes in rolling fashion to guarantee zero connection drops.

5. **Mandatory Build & Compilation Gatekeeper**:
   - Before committing or deploying changes, run:
     ```bash
     npm run build
     ```
   - Both the Vite client and Node.js server bundle must compile with 0 errors.
