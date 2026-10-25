# Eastport International Training College Management ERP
**Domain**: `eastportinternationalcollege.ac.ke`

> 📖 **Developer Guide & Codebase Map**: See [CODEBASE_MAP.md](CODEBASE_MAP.md) for full architectural documentation, file locations, and line bookmarks.  
> 🚀 **Complete System Deployment Guide**: See [COMPLETE_SYSTEM_DEPLOYMENT_GUIDE.md](COMPLETE_SYSTEM_DEPLOYMENT_GUIDE.md) for foolproof, step-by-step instructions from local Git push to VPS hosting, PostgreSQL setup, and zero-downtime updates.  
> 🛡️ **Zero-Regression Standard**: See [ZERO_REGRESSION_STANDARD.md](ZERO_REGRESSION_STANDARD.md) for the mandatory working-functionality preservation contract.

---

# Eastport International College (EPIC) - Tertiary Management System

A comprehensive, responsive, and robust School Management System designed with **Vite**, **React 19**, and **Tailwind CSS**. It covers all **22 critical school modules**, with a fully built drag-and-drop **Timetabling Engine** (featuring real-time multi-constraint conflict and double-booking collision detection).

---

## 🚀 Key Architectural Features

1. **Role-Based Access Control (RBAC)**: Switch roles instantly at the top navigation bar (Principal Admin, Teacher, Parent/Guardian, Student) to experience responsive tailored dashboards and view limits.
2. **22 Fully Interactive Modules**: Complete forms, CRUD databases, searching/filtering, pagination, and data stream exports.
3. **Advanced Timetabling Subsystem**:
   - Class, Teacher, and Classroom/Lab individual timetables.
   - Live double-booking clash checker.
   - Interactive auto-scheduler routine.
   - Master school grid sheet with print optimization support.
   - Substitute teacher assignment.

---

## 🗄️ Database Table Schemas (Drafted Client-Side)

### Timetable Schemas:
- `timetable_periods`: Standard periods, breaks, and lunches setup.
- `timetable_days`: Active days map (`MON`, `TUE`, `WED`, `THU`, `FRI`).
- `timetable_entries`: Class stream, teacher, room, and period allocations.
- `teacher_workload`: Standardizes maximum teaching periods to prevent teacher over-scheduling.
- `subject_requirements`: Prescribes weekly curriculum frequency totals.
- `substitute_lessons`: Overrides slot instructors with absence notifications.

### General Schemas:
- `applicants`: Admissions records.
- `students`: Core student demographic profiles.
- `parents`: Linkages between multiple student records and parent logins.
- `staff`: Hiring categories, roles, and leave diaries.
- `fee_categories`, `fee_structures`, `fee_receipts`, `expenses`: Absolute finance ledgers.
- `assets`, `routes`, `vehicles`: Logistics tracking.

---

## 💻 Local Installation Guide

### Prerequisites
- Node.js (v18+)
- npm

### Setup Steps
1. **Clone or Extract** the zip repository files to your local folder.
2. **Install Dependencies**:
   ```bash
   npm install
   ```
3. **Launch Local Development Server**:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` in your web browser.

4. **Production Build Compilation**:
   ```bash
   npm run build
   ```

---

## 🌐 Production Hosting Guide

### Option 1: Cloud Run (Containerized)
The app is fully configured for zero-setup Cloud Run container routing:
1. Dockerize the asset:
   ```bash
   gcloud builds submit --tag gcr.io/your-project/eastport-college
   ```
2. Deploy to Cloud Run on Port 3000:
   ```bash
   gcloud run deploy eastport-college --image gcr.io/your-project/eastport-college --port 3000 --allow-unauthenticated
   ```

### Option 2: Static Jamstack Hosting (Vercel / Netlify)
Since persistence is managed via simulated client-side `localStorage` engines, you can compile static files and host on Netlify/Vercel with ease:
1. Compile assets: `npm run build`
2. Move `/dist` content to your server directory or drag-and-drop the directory directly onto Vercel dashboard.

---

## 📖 User & Administration Guide

1. **Dashboard Overview**: Check aggregate student enrollment and budget summaries. Quick-action indicators warn if a teacher is away.
2. **Manage Timetables**:
   - Navigate to the **Timetabling** module.
   - Use the **Planning Workspace** select parameters (English, Mr. Kiprop, Room 102).
   - Click any vacant slot on the calendar grid to assign, or click **Run Auto-Scheduler** to fill schedules.
   - If an instructor or classroom is double-booked, the system highlights the clashing elements in red.
3. **M-Pesa Collections**: Go to **Fees & Finance**, click **Add Form**, select the target student, enter the M-Pesa reference code, and click submit. Balances recalculate instantly.
