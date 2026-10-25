# 🗺️ Eastport International Training College — Codebase Architecture & Developer Edit Guide

This document is the **master blueprint** for any developer or system administrator who needs to inspect, modify, or extend the Eastport International Training College Management ERP.

---

## 📂 1. Directory Structure at a Glance

```
├── deploy/                     # VPS deployment, SSL, Nginx, and backup scripts
│   ├── nginx/                  # Production Nginx site configurations & caching rules
│   ├── systemd/                # Linux systemd service unit definition
│   ├── backup-cron.sh          # Automated nightly database backup cron script
│   ├── deploy.sh               # Zero-downtime hot-reloading CI/CD script
│   ├── setup-vps.sh            # Automated one-command Ubuntu VPS provisioning
│   └── ssl-setup.sh            # Let's Encrypt automated Certbot SSL setup
│
├── src/
│   ├── components/             # React UI components, views, and modal dialogs
│   │   ├── index.ts            # Centralized barrel export file
│   │   ├── App.tsx             # Root router, global layout, modal controllers
│   │   ├── DashboardView.tsx   # Multi-role dashboard with KPIs & personalized timetables
│   │   ├── TimetablingView.tsx # Master timetable grid, rooms, lecturer & student views
│   │   ├── ModuleViewsController.tsx # Master module controller for 32 sub-systems
│   │   ├── KenyanFinanceView.tsx # Fees, M-Pesa STK push, KRA eTIMS, fee structures
│   │   ├── PublicOnlineApplicationPortal.tsx # Website embeddable admissions portal
│   │   └── ...                 # Specialized domain components (Procurement, Library, etc.)
│   │
│   ├── db/                     # PostgreSQL database connection, VPS client, SQL schema
│   │   ├── vpsPostgres.ts      # Node pg pool connector for VPS PostgreSQL
│   │   └── schema.sql          # Complete relational database schema & indexes
│   │
│   ├── lib/                    # Shared utility helper libraries
│   │   ├── avatarUtils.ts      # Profile photo generation & fallback avatars
│   │   ├── dateUtils.ts        # Kenyan localized date and time formatters
│   │   └── logoPresets.ts      # Institutional logo definitions & jsPDF brand helpers
│   │
│   ├── db.ts                   # Seed data, 244 courses, common units, faculty, timetable
│   ├── types.ts                # TypeScript interfaces, data models, enum definitions
│   ├── main.tsx                # React 19 application entry point
│   └── index.css               # Tailwind CSS theme & typography styles
│
├── Dockerfile                  # Production multi-stage Alpine Docker container
├── docker-compose.yml          # Container orchestration (App + PostgreSQL + Nginx)
├── ecosystem.config.cjs        # PM2 multi-core cluster configuration
├── server.ts                   # Express server, Socket.io real-time engine, health checks
├── VPS_DEPLOYMENT_GUIDE.md     # Production deployment instructions
└── package.json                # Project dependencies, build scripts, PM2 commands
```

---

## 🎯 2. Quick Navigation: "Where do I edit...?"

| Task / Feature | Primary File(s) to Edit | Description |
| :--- | :--- | :--- |
| **Course Catalog & Programs** | `src/db.ts` (Lines ~1000–3500) | Add, edit, or remove courses across all 11 schools, KCSE prerequisites, durations, examining bodies. |
| **Institutional Common Units** | `src/db.ts` (`INITIAL_SUBJECTS`) & `TimetablingView.tsx` | Edit `CU-COMM-101`, `CU-ICT-101`, `CU-ENTR-101`, `CU-ENV-101`, `CU-LIFE-101`, `CU-NUM-101`, `CU-FIRSTAID`. |
| **Faculty & Lecturer Allocations** | `src/db.ts` (`INITIAL_STAFF`, `INITIAL_TEACHER_SUBJECTS`) | Add/edit lecturer profiles, department assignments, teaching workload allocations. |
| **Master & Class Timetables** | `src/components/TimetablingView.tsx` & `src/db.ts` (`INITIAL_TIMETABLE_ENTRIES`) | Lecture hall schedules, lab allocations, conflict resolution, timetable export. |
| **Student Timetable in Portal** | `src/components/DashboardView.tsx` (Lines ~3880–3960) | Personalized student weekly class & common units schedule matrix. |
| **Lecturer Timetable in Portal** | `src/components/DashboardView.tsx` (Lines ~2960–3040) | Personalized lecturer weekly teaching matrix & quick rollcall triggers. |
| **Fee Structures & M-Pesa STK** | `src/components/KenyanFinanceView.tsx` & `MpesaStkPushModal.tsx` | Fee bills, receipts, payment allocations, Lipa Na M-Pesa STK push. |
| **KRA eTIMS Tax Compliance** | `src/components/KraEtimsSettingsCard.tsx` | Tax invoice signatures, KRA PIN configuration, eTIMS branch codes. |
| **Online Application Portal** | `src/components/PublicOnlineApplicationPortal.tsx` | Embeddable website admissions form, document uploads, application fees. |
| **Exam Access Cards & QR IDs** | `src/components/ExamAccessCardModule.tsx` | Printable exam pass cards with fee clearance barrier checks & QR codes. |
| **Transcripts & Report Cards** | `src/components/AcademicReportsSuite.tsx` | Official semester transcripts, KNEC grading scales, jsPDF PDF exports. |
| **Sidebar Menu & Role Access** | `src/components/Sidebar.tsx` & `src/types.ts` | Menu groupings, active role permissions, module visibility toggles. |
| **Backend APIs & WebSockets** | `server.ts` | Express REST routes, health check (`/api/health`), Socket.io real-time sync. |
| **VPS Deployment & Nginx** | `deploy/nginx/eastport-portal.conf` & `ecosystem.config.cjs` | Domain routing, SSL/TLS, static caching, PM2 clustering. |

---

## 📑 3. Table of Contents for `ModuleViewsController.tsx`

`ModuleViewsController.tsx` houses the comprehensive UI for 32 sub-systems. Use these line bookmarks for instant navigation:

| # | Sub-System / Module | Tab Identifier | Starting Line |
| :- | :--- | :--- | :--- |
| 1 | **Fees & Financial Ledger** | `finance_ledger` | Line 6678 / 28613 |
| 2 | **Admissions & Enrolments** | `admissions` | Line 6896 |
| 3 | **Students Directory & Dossiers** | `students` | Line 11322 |
| 4 | **Sponsors & Emergency Contacts** | `parents` | Line 12764 |
| 5 | **Lecturers & Academic Faculty** | `teachers` | Line 13426 |
| 6 | **Non-Teaching Staff Registry** | `non_teaching_staff` | Line 14474 |
| 7 | **Departments & Curricula Hub** | `academics` | Line 14887 |
| 8 | **Lecture & Lab Rollbook Attendance**| `attendance` | Line 17823 |
| 9 | **Gate Biometric Attendance** | `admin_attendance` | Line 18981 |
| 10 | **Staff Leave & Approvals Portal** | `staff_leave` | Line 19507 |
| 11 | **Exam Access ID Cards** | `exam_access_cards` | Line 20271 |
| 12 | **Examinations, CATs & Transcripts**| `exams` | Line 20297 |
| 13 | **LMS / Assignments & E-Learning** | `assignments` | Line 24251 |
| 14 | **Campus Events & Calendar** | `events` | Line 25877 |
| 15 | **Procurement & Supply Chain** | `procurement` | Line 28638 |
| 16 | **Communication & SMS Broadcasts** | `communication` | Line 28652 |
| 17 | **Library & Digital Catalog** | `library` | Line 29269 |
| 18 | **Inventory & Asset Management** | `inventory` | Line 29573 |
| 19 | **Transport & Bus Fleet** | `transport` | Line 29827 |
| 20 | **Hostels & Residence Halls** | `hostel` | Line 31203 |
| 21 | **Discipline & Guidance Logs** | `discipline` | Line 32227 |
| 22 | **Campus Clinic & Triage Health** | `health` | Line 32382 |
| 23 | **Meals & Cafeteria Management** | `meals` | Line 32508 |
| 24 | **Digital Documents & Policies** | `documents` | Line 33200 |
| 25 | **Reports & Statistical Analytics** | `reports` | Line 33284 |
| 26 | **Access Control & RBAC Matrix** | `administration` | Line 33304 |
| 27 | **College Settings & TVETA Config** | `settings` | Line 35288 |
| 28 | **Reception & Enquiries Desk** | `reception` | Line 36862 |
| 29 | **Visitor Gate Book Register** | `visitor_gate_book` | Line 36877 |
| 30 | **Excel Bulk Data Importer** | `data_import` | Line 36892 |
| 31 | **Developer Controls & Diagnostics** | `developer_controls` | Line 36912 |

---

## 🛠️ 4. Common Developer Workflows

### How to Add a New Course Unit
1. Open `src/db.ts`.
2. Locate `INITIAL_SUBJECTS`.
3. Add a new subject record with course code (e.g. `HLTH-NUR-101`), curriculum type (`"TVET"`), department (`"Health Sciences"`), fee amount, and credits.
4. If this unit should appear in timetabling, assign a lecturer in `INITIAL_TEACHER_SUBJECTS` and add a scheduled slot in `INITIAL_TIMETABLE_ENTRIES`.

### How to Add a New Faculty Tutor
1. Open `src/db.ts`.
2. Locate `INITIAL_STAFF`.
3. Add a new staff record with `type: "Teaching"`, role (e.g. `"Lecturer"`), department, email, phone, and qualification details.
4. Assign them to their respective courses in `INITIAL_TEACHER_SUBJECTS`.

### How to Build & Validate Changes
```bash
# 1. Type check without compiling
npm run typecheck

# 2. Build production assets
npm run build

# 3. Test local production server
npm start
```
