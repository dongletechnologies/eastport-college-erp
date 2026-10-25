export interface SubmoduleAction {
  id: string;
  name: string;
  desc: string;
  defaultAllowed: boolean;
}

export interface SubmoduleDef {
  id: string;
  code: string;
  name: string;
  parentModuleId: string;
  parentModuleName: string;
  category: "Overview & Portals" | "Core Registries & Admin" | "Academic Systems" | "Financials & Assets" | "Student Services" | "Welfare & Communications" | "System Controls";
  description: string;
  securityPolicy: string;
  recommendedRoles: string[];
  actions: SubmoduleAction[];
}

export const ALL_SUBMODULES: SubmoduleDef[] = [
  // Overview & Portals
  {
    id: "dashboard_metrics",
    code: "SUB-DB-01",
    name: "Executive Summary KPIs & Metrics",
    parentModuleId: "dashboard",
    parentModuleName: "Dashboard Overview",
    category: "Overview & Portals",
    description: "Real-time institutional counters: total enrolled students, fee collection totals, active staff counts, and attendance percentages.",
    securityPolicy: "General institutional overview available to staff, parents, and students with role-appropriate metric scoping.",
    recommendedRoles: ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Accountant / Bursar", "Teacher", "Class Teacher", "System Auditor"],
    actions: [
      { id: "view_kpi", name: "Inspect Live KPI Cards", desc: "View total counts and percentage gauges", defaultAllowed: true },
      { id: "export_summary", name: "Export Summary Snapshot", desc: "Download high-level summary PDF", defaultAllowed: false }
    ]
  },
  {
    id: "dashboard_feed",
    code: "SUB-DB-02",
    name: "Institutional Activity Audit Feed",
    parentModuleId: "dashboard",
    parentModuleName: "Dashboard Overview",
    category: "Overview & Portals",
    description: "Chronological activity stream tracking admissions, fee receipting, score entries, and visitor gate entries.",
    securityPolicy: "Restricted stream highlighting high-level operational events without revealing raw confidential financial ledgers to non-finance staff.",
    recommendedRoles: ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "System Auditor"],
    actions: [
      { id: "view_feed", name: "View Live Event Stream", desc: "Read recent system activities", defaultAllowed: true },
      { id: "filter_feed", name: "Filter Feed By Category", desc: "Filter activity by finance or academics", defaultAllowed: true }
    ]
  },

  // Reports
  {
    id: "reports_analytics",
    code: "SUB-RP-01",
    name: "Academic Performance Analytics",
    parentModuleId: "reports",
    parentModuleName: "Statistical Performance Insights",
    category: "Overview & Portals",
    description: "Cross-unit mean score charts, semester progress graphs, and departmental breakdown.",
    securityPolicy: "Restricted to Academic Leadership and Faculty. Operational non-academic staff (Security, Support, Hostel) have no access.",
    recommendedRoles: ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher", "System Auditor"],
    actions: [
      { id: "view_analytics", name: "View Performance Charts", desc: "Inspect subject and form averages", defaultAllowed: true },
      { id: "export_analytics", name: "Export Performance PDF", desc: "Download institutional analytics report", defaultAllowed: true }
    ]
  },
  {
    id: "reports_merit",
    code: "SUB-RP-02",
    name: "Programme & Cohort Merit Ranking Lists",
    parentModuleId: "reports",
    parentModuleName: "Statistical Performance Insights",
    category: "Overview & Portals",
    description: "Official cohort rank position index, top-performer honors list, and mean GPA distributions.",
    securityPolicy: "Confidential academic ranking records. Access disabled for non-academic operational staff.",
    recommendedRoles: ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher", "System Auditor"],
    actions: [
      { id: "view_merit", name: "View Form Merit Rankings", desc: "Read class and mode of study position lists", defaultAllowed: true },
      { id: "print_merit", name: "Print Form Merit Roll", desc: "Generate official printable merit ledger", defaultAllowed: true }
    ]
  },
  {
    id: "reports_scorecards",
    code: "SUB-RP-03",
    name: "Individual Student Transcripts Suite",
    parentModuleId: "reports",
    parentModuleName: "Statistical Performance Insights",
    category: "Overview & Portals",
    description: "Detailed semester student exam transcripts, unit performance trends, and lecturer qualitative remarks.",
    securityPolicy: "Restricted to Lecturers, Sponsors, Students, and College Leadership. Disabled for non-academic accounts.",
    recommendedRoles: ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher", "Parent / Guardian", "Student", "System Auditor"],
    actions: [
      { id: "view_scorecard", name: "Inspect Student Transcripts", desc: "View individual term scorecards", defaultAllowed: true },
      { id: "download_pdf", name: "Download Official PDF Card", desc: "Download signed digital transcript", defaultAllowed: true }
    ]
  },

  // Core Registries & Admin
  {
    id: "visitor_ingress",
    code: "SUB-GB-01",
    name: "Gate Ingress / Egress Pedestrian Log",
    parentModuleId: "visitor_gate_book",
    parentModuleName: "Visitor Gate Book",
    category: "Core Registries & Admin",
    description: "Time-stamped visitor check-in and check-out, National ID number recording, host staff selection, and visit purpose.",
    securityPolicy: "Operational security gate control managed primarily by Security Guards, Receptionists, and School Administrators.",
    recommendedRoles: ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Receptionist", "Security Guard"],
    actions: [
      { id: "log_entry", name: "Register Gate Visitor", desc: "Record visitor details and check-in time", defaultAllowed: true },
      { id: "checkout_visitor", name: "Sign Out Visitor", desc: "Log visitor departure timestamp", defaultAllowed: true }
    ]
  },
  {
    id: "visitor_badge",
    code: "SUB-GB-02",
    name: "Visitor Security Badge Generator",
    parentModuleId: "visitor_gate_book",
    parentModuleName: "Visitor Gate Book",
    category: "Core Registries & Admin",
    description: "Issue temporary digital visitor badges, QR pass credentials, and security clearance slips at access points.",
    securityPolicy: "Restricted to active gate security and reception personnel.",
    recommendedRoles: ["Super Admin", "School Admin", "Receptionist", "Security Guard"],
    actions: [
      { id: "issue_badge", name: "Print Visitor Pass", desc: "Generate visitor security badge", defaultAllowed: true }
    ]
  },

  {
    id: "reception_calls",
    code: "SUB-RC-01",
    name: "Inbound & Outbound Phone Call Ledger",
    parentModuleId: "reception",
    parentModuleName: "Reception Phone Log",
    category: "Core Registries & Admin",
    description: "Log incoming guardian phone inquiries, routing to department heads, callback requests, and caller identity notes.",
    securityPolicy: "Front-office operational log managed by Receptionists and Administrative Officers.",
    recommendedRoles: ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Receptionist"],
    actions: [
      { id: "log_call", name: "Record Telephone Entry", desc: "Log caller name, phone number, and query", defaultAllowed: true },
      { id: "assign_callback", name: "Assign Staff Callback", desc: "Route callback alert to specific teacher/bursar", defaultAllowed: true }
    ]
  },

  {
    id: "admissions_intake",
    code: "SUB-AD-01",
    name: "New Applicant Bio Data Intake",
    parentModuleId: "admissions",
    parentModuleName: "Admissions Hub",
    category: "Core Registries & Admin",
    description: "Prospective student application intake, birth certificate / ID uploads, former academic records, and sponsor bio data.",
    securityPolicy: "Admissions panel control for School Leadership, Registrar, and Admissions Officers.",
    recommendedRoles: ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Receptionist"],
    actions: [
      { id: "create_applicant", name: "Submit Application File", desc: "Enter new prospective applicant bio data", defaultAllowed: true },
      { id: "upload_birth_cert", name: "Attach Birth Certificate", desc: "Store scanned birth certificate PDF", defaultAllowed: true }
    ]
  },
  {
    id: "admissions_interview",
    code: "SUB-AD-02",
    name: "Credentials Audit & Qualification Review Panel",
    parentModuleId: "admissions",
    parentModuleName: "Admissions Hub",
    category: "Core Registries & Admin",
    description: "Prerequisite qualification audit, transcript verification, entry cutoffs evaluation, and registrar admission recommendations.",
    securityPolicy: "Restricted to Admissions Evaluators and Academic Administration.",
    recommendedRoles: ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Academic Dean"],
    actions: [
      { id: "schedule_slot", name: "Schedule Audit Slot", desc: "Assign review date and auditing registrar staff", defaultAllowed: true },
      { id: "score_applicant", name: "Submit Qualification Score", desc: "Record academic evaluation rating", defaultAllowed: true }
    ]
  },

  {
    id: "students_dossier",
    code: "SUB-ST-01",
    name: "Student Master Bio Profile Dossiers",
    parentModuleId: "students",
    parentModuleName: "Student Dossier Directory",
    category: "Core Registries & Admin",
    description: "Complete student master file containing admission number, course mode of study, sponsor link, TVET/KUCCPS ID, and medical notes.",
    securityPolicy: "Central student repository accessible to Academic Staff, Clinic Officers, and School Administrators.",
    recommendedRoles: ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher", "Nurse / Clinic Officer", "System Auditor"],
    actions: [
      { id: "view_dossier", name: "Read Student Bio Data", desc: "Inspect student file and class info", defaultAllowed: true },
      { id: "edit_dossier", name: "Update Student Bio Details", desc: "Edit sponsor info or TVET/KUCCPS ID", defaultAllowed: false }
    ]
  },
  {
    id: "students_cards",
    code: "SUB-ST-02",
    name: "Student Barcode ID Card Generator",
    parentModuleId: "students",
    parentModuleName: "Student Dossier Directory",
    category: "Core Registries & Admin",
    description: "Generate and print official student ID cards with embedded barcode/QR code, photo, and emergency contact.",
    securityPolicy: "Administrative facility for printing official student credentials.",
    recommendedRoles: ["Super Admin", "School Admin", "Principal / Director", "System Auditor"],
    actions: [
      { id: "print_card", name: "Generate Student ID Card", desc: "Produce printable PDF student ID badge", defaultAllowed: true }
    ]
  },

  {
    id: "parents_contacts",
    code: "SUB-PR-01",
    name: "Guardian Emergency Contact Directory",
    parentModuleId: "parents",
    parentModuleName: "Parents Directory",
    category: "Core Registries & Admin",
    description: "Primary and secondary parent/guardian phone numbers, email addresses, residence locations, and SMS consent.",
    securityPolicy: "Restricted parent contact directory for communication and emergency alerts.",
    recommendedRoles: ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher", "Receptionist", "System Auditor"],
    actions: [
      { id: "view_contacts", name: "View Parent Contacts", desc: "Read phone numbers and email contacts", defaultAllowed: true },
      { id: "edit_contacts", name: "Modify Parent Phone Record", desc: "Update primary mobile number", defaultAllowed: false }
    ]
  },

  {
    id: "teachers_faculty",
    code: "SUB-TC-01",
    name: "Academic Faculty Profiles & TVETA / Trainer Register",
    parentModuleId: "teachers",
    parentModuleName: "Teaching Staff Profiles",
    category: "Core Registries & Admin",
    description: "Faculty directory with TVETA trainer registration numbers, qualifications, and employment terms.",
    securityPolicy: "Confidential staff personnel registry restricted to Executive Management and Administrators.",
    recommendedRoles: ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "System Auditor"],
    actions: [
      { id: "view_faculty", name: "Inspect Faculty Directory", desc: "View qualifications and TVETA IDs", defaultAllowed: true },
      { id: "manage_faculty", name: "Edit Faculty Employment Status", desc: "Update contract terms or subject allocations", defaultAllowed: false }
    ]
  },

  {
    id: "non_teaching_staff",
    code: "SUB-NT-01",
    name: "Non-Teaching Support Directory & Shift Roster",
    parentModuleId: "non_teaching_staff",
    parentModuleName: "Non-Teaching Support Management",
    category: "Core Registries & Admin",
    description: "Support personnel directory (Bursars, Security, Drivers, Wardens, Storekeepers, Nurses) and operational shift duty logs.",
    securityPolicy: "Support staff administrative directory managed by Administrative Officers and Leadership.",
    recommendedRoles: ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "System Auditor"],
    actions: [
      { id: "view_support", name: "Inspect Support Directory", desc: "Read support staff roles and contacts", defaultAllowed: true },
      { id: "edit_roster", name: "Modify Shift Duty Roster", desc: "Assign night shift or weekend duty", defaultAllowed: false }
    ]
  },
  {
    id: "admin_attendance",
    code: "SUB-AT-01",
    name: "Attendance Rollbook & Student/Staff Register",
    parentModuleId: "admin_attendance",
    parentModuleName: "Attendance Register",
    category: "Core Registries & Admin",
    description: "Institutional daily attendance rollbook, excuse remarks, student presence, and sponsor SMS notifications.",
    securityPolicy: "Attendance register system for daily roll-call and staff tracking.",
    recommendedRoles: ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher", "Parent / Guardian", "Student", "Receptionist"],
    actions: [
      { id: "view_rollcall", name: "Take Daily Roll Call", desc: "Mark student and teacher attendance", defaultAllowed: true },
      { id: "send_sms", name: "Send Absence SMS Alert", desc: "Notify sponsors of unexcused absences", defaultAllowed: true }
    ]
  },

  // Academic Systems
  {
    id: "academics_curriculum",
    code: "SUB-AC-01",
    name: "Tertiary & TVETA Modular Curriculum Framework",
    parentModuleId: "academics",
    parentModuleName: "Academics Structure Settings",
    category: "Academic Systems",
    description: "Configure course units, modular learning outcomes, unit credit weighting, and department course allocations.",
    securityPolicy: "Core academic curriculum policy controlled by Academic Leadership.",
    recommendedRoles: ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Academic Dean"],
    actions: [
      { id: "configure_curriculum", name: "Update Learning Areas", desc: "Add or edit core subjects and strands", defaultAllowed: true },
      { id: "configure_grading", name: "Set Grading Scale Cutoffs", desc: "Modify score boundary cutoffs for A-E or EE-BE", defaultAllowed: true }
    ]
  },

  {
    id: "timetabling_master",
    code: "SUB-TT-01",
    name: "Conflict-Free Timetable Grid & Conflicts Checker",
    parentModuleId: "timetabling",
    parentModuleName: "Conflict-Free Timetable Board",
    category: "Academic Systems",
    description: "Weekly lecture breakdown per department, lecturer timetable grid, and double-booking collision detector.",
    securityPolicy: "Academic schedule board accessible to Teachers, Students, and Administrators.",
    recommendedRoles: ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher", "Student", "System Auditor"],
    actions: [
      { id: "view_grid", name: "Inspect Class Timetable", desc: "View lesson schedule and subject slots", defaultAllowed: true },
      { id: "edit_timetable", name: "Rearrange Lecture Slots", desc: "Re-assign lecturer or lecture hall slot", defaultAllowed: false }
    ]
  },

  {
    id: "assignments_lms",
    code: "SUB-ASG-01",
    name: "E-Learning Homework & Coursework Portal",
    parentModuleId: "assignments",
    parentModuleName: "LMS / E-Learning",
    category: "Academic Systems",
    description: "Publish course assignments, module worksheets, submission deadlines, and digital marking feedback inbox.",
    securityPolicy: "Interactive e-learning space for Lecturers, Students, and Academic Staff.",
    recommendedRoles: ["Super Admin", "School Admin", "Principal / Director", "Academic Dean", "Teacher", "Class Teacher", "Student", "Parent / Guardian"],
    actions: [
      { id: "post_assignment", name: "Create & Post Homework", desc: "Upload assignment instructions and worksheet PDF", defaultAllowed: true },
      { id: "submit_homework", name: "Submit Student Answer", desc: "Upload completed homework file", defaultAllowed: true },
      { id: "grade_submission", name: "Mark & Award Marks", desc: "Grade student submission and leave feedback", defaultAllowed: true }
    ]
  },

  {
    id: "attendance_rollbook",
    code: "SUB-AT-01",
    name: "Daily Lecture Attendance Register & Alerts",
    parentModuleId: "attendance",
    parentModuleName: "Attendance Rollbook System",
    category: "Academic Systems",
    description: "Lecture attendance tracking, absentee logging, and automated notification alerts.",
    securityPolicy: "Classroom rollbook managed by Course Advisers and Lecturers.",
    recommendedRoles: ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher", "Receptionist"],
    actions: [
      { id: "take_rollbook", name: "Mark Daily Rollbook", desc: "Set Present, Absent, or Late status per student", defaultAllowed: true },
      { id: "send_absent_sms", name: "Dispatch Parent Absent SMS", desc: "Send SMS alert to guardian of absent student", defaultAllowed: true }
    ]
  },

  {
    id: "exams_scorebooks",
    code: "SUB-EX-01",
    name: "Examination Series & Modular Marks Entry Grid",
    parentModuleId: "exams",
    parentModuleName: "Examinations & Academic Transcripts",
    category: "Academic Systems",
    description: "Mid-Semester/Final Examination series setup, CAT and exam marks entry grid, and GPA scorebook processing.",
    securityPolicy: "Strict examination scorebook control. Academic Faculty and Leadership hold entry rights.",
    recommendedRoles: ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher", "System Auditor"],
    actions: [
      { id: "enter_marks", name: "Submit Subject Exam Scores", desc: "Enter raw marks, CATs & final exam scores per student", defaultAllowed: true },
      { id: "lock_exam", name: "Lock Exam Series Marks", desc: "Freeze scorebook against further edits", defaultAllowed: false }
    ]
  },
  {
    id: "exams_override",
    code: "SUB-EX-02",
    name: "Marks Audit Trail & Administrative Overrides",
    parentModuleId: "exams",
    parentModuleName: "Examinations & Academic Transcripts",
    category: "Academic Systems",
    description: "Audited score modification log recording previous mark, new score, mandatory reason justification, and modifier identity.",
    securityPolicy: "Strictly restricted to Academic Administrators and Auditors to prevent unauthorized grade inflation.",
    recommendedRoles: ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "System Auditor"],
    actions: [
      { id: "override_mark", name: "Execute Score Override", desc: "Modify locked student mark with required justification", defaultAllowed: true },
      { id: "view_audit_log", name: "Inspect Override Audit Log", desc: "Audit historical mark modification entries", defaultAllowed: true }
    ]
  },
  {
    id: "exam_access_cards",
    code: "SUB-EX-03",
    name: "Exam Access ID Cards & Hall Permits",
    parentModuleId: "exam_access_cards",
    parentModuleName: "Exam Access ID Cards",
    category: "Academic Systems",
    description: "Issuance of student hall access cards, fee clearance and 75% attendance criteria checks, QR gatekeeper verification, and admin dean waivers.",
    securityPolicy: "Restricted to Executive Administrators, Academic Leadership, System Auditors, Students, and Parents/Guardians. Teachers and non-academic support staff are excluded.",
    recommendedRoles: ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "System Auditor", "Student", "Parent / Guardian"],
    actions: [
      { id: "issue_cards", name: "Issue / Re-issue Exam Cards", desc: "Generate CR80 PVC card layouts with 8-12 course units and QR code", defaultAllowed: true },
      { id: "toggle_waiver", name: "Grant / Revoke Dean Waiver", desc: "Override fee clearance or attendance criteria for student exam access", defaultAllowed: true },
      { id: "scan_qr", name: "Gatekeeper QR Verification", desc: "Scan and verify hall entrance eligibility in real time", defaultAllowed: true }
    ]
  },

  // Financials & Assets
  {
    id: "fees_invoicing",
    code: "SUB-FE-01",
    name: "Student Fee Structure Invoicing & Vote-Heads",
    parentModuleId: "fees",
    parentModuleName: "Fees Ledgers & Receipts",
    category: "Financials & Assets",
    description: "Automatic termly fee billing by course/mode of study, vote-head breakdown (Tuition, Boarding, Activity, Exam), and discounts.",
    securityPolicy: "Financial billing module restricted to Accountants, Bursars, and School Leadership.",
    recommendedRoles: ["Super Admin", "School Admin", "Principal / Director", "Accountant / Bursar", "System Auditor"],
    actions: [
      { id: "post_invoice", name: "Generate Term Invoices", desc: "Post term fee structure bills to student ledgers", defaultAllowed: true },
      { id: "adjust_bill", name: "Apply Fee Waiver or Bursary", desc: "Credit bursary or scholarship discount", defaultAllowed: false }
    ]
  },
  {
    id: "fees_mpesa",
    code: "SUB-FE-02",
    name: "M-Pesa Auto-Receipting & Reconciliation",
    parentModuleId: "fees",
    parentModuleName: "Fees Ledgers & Receipts",
    category: "Financials & Assets",
    description: "Real-time M-Pesa C2B Paybill transaction matching, automated digital receipt generation, and SMS confirmation dispatch.",
    securityPolicy: "Treasury transaction processing. Access restricted to Financial Officers and Auditors.",
    recommendedRoles: ["Super Admin", "School Admin", "Principal / Director", "Accountant / Bursar", "System Auditor"],
    actions: [
      { id: "issue_receipt", name: "Process Fee Receipt", desc: "Log cash/check/M-Pesa payment and issue receipt", defaultAllowed: true },
      { id: "reconcile_mpesa", name: "Match Unassigned Paybill Payments", desc: "Link orphan M-Pesa reference to student admission ID", defaultAllowed: true }
    ]
  },
  {
    id: "fees_mpesa_outbound",
    code: "SUB-FE-02B",
    name: "M-Pesa B2C & B2B Outbound Gateways",
    parentModuleId: "fees",
    parentModuleName: "Fees Ledgers & Receipts",
    category: "Financials & Assets",
    description: "Safaricom Daraja B2C disbursements (staff stipend, student refunds) and B2B supplier settlements. Exclusively provisioned and controlled by Super Administrator.",
    securityPolicy: "Strict high-security outbound fund treasury. Exclusively managed and activated by Super Administrator.",
    recommendedRoles: ["Super Admin"],
    actions: [
      { id: "configure_b2c_b2b", name: "Configure B2C/B2B Initiator Credentials", desc: "Set Daraja initiator certificates and passwords", defaultAllowed: false },
      { id: "toggle_b2c", name: "Enable / Disable B2C Disbursements", desc: "Master switch for B2C payouts and refunds", defaultAllowed: false },
      { id: "toggle_b2b", name: "Enable / Disable B2B Settlements", desc: "Master switch for B2B vendor payments", defaultAllowed: false },
      { id: "dispatch_b2c", name: "Execute B2C Payout", desc: "Trigger live mobile money disbursement to recipient", defaultAllowed: false },
      { id: "dispatch_b2b", name: "Execute B2B Settlement", desc: "Trigger live business settlement to vendor paybill/till", defaultAllowed: false }
    ]
  },
  {
    id: "fees_defaulters",
    code: "SUB-FE-03",
    name: "Fee Defaulters Index & Statement SMS",
    parentModuleId: "fees",
    parentModuleName: "Fees Ledgers & Receipts",
    category: "Financials & Assets",
    description: "Outstanding balance lists, fee clearance threshold checks, student fee statement exports, and reminder SMS dispatch.",
    securityPolicy: "Confidential fee arrears data restricted to Finance Officers and School Executives.",
    recommendedRoles: ["Super Admin", "School Admin", "Principal / Director", "Accountant / Bursar", "Parent / Guardian", "Student", "System Auditor"],
    actions: [
      { id: "view_balances", name: "Inspect Fee Defaulter List", desc: "View class balance totals and defaulters", defaultAllowed: true },
      { id: "send_reminder_sms", name: "Send Fee Reminder SMS", desc: "Dispatch automated SMS with balance statement", defaultAllowed: true }
    ]
  },

  {
    id: "finance_vouchers",
    code: "SUB-FL-01",
    name: "General Expenditure Vouchers & Income Journal",
    parentModuleId: "finance_ledger",
    parentModuleName: "General Operating Ledger",
    category: "Financials & Assets",
    description: "Petty cash voucher entries, operational expense posting (utilities, repairs, salaries), and institutional cash book.",
    securityPolicy: "Institutional accounting ledger restricted to Bursars, Financial Managers, and System Auditors.",
    recommendedRoles: ["Super Admin", "School Admin", "Principal / Director", "Accountant / Bursar", "System Auditor"],
    actions: [
      { id: "post_voucher", name: "Record Expenditure Voucher", desc: "Log expense voucher with vendor receipt", defaultAllowed: true },
      { id: "audit_cashbook", name: "Audit Cash Book Ledger", desc: "Inspect daily opening/closing cash balances", defaultAllowed: true }
    ]
  },

  {
    id: "procurement_requisitions",
    code: "SUB-PRC-01",
    name: "Purchase Requisitions & Local Purchase Orders (LPO)",
    parentModuleId: "procurement",
    parentModuleName: "Procurement & Supply Chain",
    category: "Financials & Assets",
    description: "Departmental supply requisitions, budget ceiling verification, vendor quotation appraisal, and formal LPO document generation.",
    securityPolicy: "Supply chain management restricted to Store Managers, Bursars, and Executive Approvers.",
    recommendedRoles: ["Super Admin", "School Admin", "Principal / Director", "Accountant / Bursar", "Store Manager", "System Auditor"],
    actions: [
      { id: "create_requisition", name: "Submit Purchase Request", desc: "Draft supply requisition for approval", defaultAllowed: true },
      { id: "approve_lpo", name: "Sign & Authorize LPO", desc: "Approve vendor quotation and issue LPO", defaultAllowed: false }
    ]
  },

  {
    id: "inventory_assets",
    code: "SUB-INV-01",
    name: "School Capital Assets & Lab Inventory Registry",
    parentModuleId: "inventory",
    parentModuleName: "Asset & Equipment Inventory",
    category: "Financials & Assets",
    description: "Workshop & lecture hall furniture registry, technical lab equipment, computer lab assets, serial number tracking, and stock movement logs.",
    securityPolicy: "Asset management system operated by Store Managers and Inventory Officers.",
    recommendedRoles: ["Super Admin", "School Admin", "Store Manager", "Accountant / Bursar", "System Auditor"],
    actions: [
      { id: "log_asset", name: "Register Capital Asset", desc: "Add new asset item with serial number", defaultAllowed: true },
      { id: "record_stock_out", name: "Issue Consumable Stock", desc: "Log lab chemicals or stationery distribution", defaultAllowed: true }
    ]
  },

  {
    id: "library_catalog",
    code: "SUB-LB-01",
    name: "Book Catalog ISBN & Borrower Circulation Desk",
    parentModuleId: "library",
    parentModuleName: "Library Catalogue & Overdue Tracker",
    category: "Academic Systems",
    description: "Textbook and revision guide catalogue, ISBN classification, student checkout/return desk, and overdue fines collector.",
    securityPolicy: "Library management module operated by Librarians and accessible to Students/Teachers.",
    recommendedRoles: ["Super Admin", "School Admin", "Librarian", "Teacher", "Class Teacher", "Student", "Parent / Guardian", "System Auditor"],
    actions: [
      { id: "issue_book", name: "Checkout Book to Borrower", desc: "Log book checkout date and return deadline", defaultAllowed: true },
      { id: "collect_fine", name: "Collect Overdue Fine", desc: "Receive overdue fee payment and clear borrower card", defaultAllowed: true }
    ]
  },

  // Student Services
  {
    id: "transport_fleet",
    code: "SUB-TR-01",
    name: "Transit Bus Fleet Routes & Pass Billing",
    parentModuleId: "transport",
    parentModuleName: "Transit Fleet & Route Fees",
    category: "Student Services",
    description: "Bus fleet route mapping, pickup stop locations, driver assignments, student bus pass roster, and route fee billing.",
    securityPolicy: "Transport logistics operated by Transport Managers and Bus Inspectors.",
    recommendedRoles: ["Super Admin", "School Admin", "Transport Manager", "Parent / Guardian", "Student", "System Auditor"],
    actions: [
      { id: "manage_routes", name: "Configure Transport Route", desc: "Add bus route, pickup points, and term fee", defaultAllowed: true },
      { id: "assign_student_bus", name: "Assign Student to Bus", desc: "Link student to pickup stop and driver roster", defaultAllowed: true }
    ]
  },

  {
    id: "hostel_dorms",
    code: "SUB-HS-01",
    name: "Campus Hostel & Halls of Residence Allocation",
    parentModuleId: "hostel",
    parentModuleName: "Campus Hostels & Halls of Residence",
    category: "Student Services",
    description: "Campus residence halls, student room and bed allocation, hostel warden logs, and residential rollbook.",
    securityPolicy: "Campus hostel management operated by Hostel Wardens, Dean of Students, and Administrators.",
    recommendedRoles: ["Super Admin", "School Admin", "Hostel Warden", "Parent / Guardian", "Student", "System Auditor"],
    actions: [
      { id: "allocate_bed", name: "Assign Hostel Room & Bed Space", desc: "Allocate room and bed number to student", defaultAllowed: true },
      { id: "nightly_rollbook", name: "Conduct Resident Rollbook", desc: "Mark hostel residence presence and check-in", defaultAllowed: true }
    ]
  },

  {
    id: "meals_cafeteria",
    code: "SUB-ML-01",
    name: "Cafeteria Meal Subscriptions & Dietary Logs",
    parentModuleId: "meals",
    parentModuleName: "Cafeteria Meal Subscriptions",
    category: "Student Services",
    description: "Student meal plan subscriptions, daily cafeteria token scanning, special dietary allergy registry, and catering logs.",
    securityPolicy: "Catering operational log managed by Receptionists, Catering Staff, and Administrators.",
    recommendedRoles: ["Super Admin", "School Admin", "Receptionist", "Parent / Guardian", "Student", "System Auditor"],
    actions: [
      { id: "log_meal_token", name: "Scan Student Meal Token", desc: "Verify active catering plan for lunch/breakfast", defaultAllowed: true }
    ]
  },

  // Welfare & Communications
  {
    id: "discipline_cases",
    code: "SUB-DS-01",
    name: "Student Infraction Logs & Disciplinary Committee",
    parentModuleId: "discipline",
    parentModuleName: "Discipline & Parent SMS Logs",
    category: "Welfare & Communications",
    description: "Student behavioral infraction logging, severity rating, disciplinary committee notes, detention lists, and counseling records.",
    securityPolicy: "Student discipline registry restricted to Academic Faculty, Deputy Principal, and School Leadership.",
    recommendedRoles: ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher", "Parent / Guardian", "Student", "System Auditor"],
    actions: [
      { id: "log_infraction", name: "Record Behavior Infraction", desc: "Log offense details, date, and severity level", defaultAllowed: true },
      { id: "issue_summons", name: "Dispatch Parent Disciplinary Summons", desc: "Send official counseling summons SMS to guardian", defaultAllowed: true }
    ]
  },

  {
    id: "health_clinic",
    code: "SUB-HL-01",
    name: "Clinic Check-Ins & Medical Condition Diary",
    parentModuleId: "health",
    parentModuleName: "Clinic Check-Ins & Diary",
    category: "Welfare & Communications",
    description: "Student clinic visit diary, nurse diagnosis, medication administration, chronic condition registry, and emergency health alerts.",
    securityPolicy: "Student health records operated primarily by Nurses, Clinic Officers, and School Leadership.",
    recommendedRoles: ["Super Admin", "School Admin", "Nurse / Clinic Officer", "Parent / Guardian", "Student", "System Auditor"],
    actions: [
      { id: "log_clinic_visit", name: "Register Clinic Visitation", desc: "Record symptoms, diagnosis, and treatment given", defaultAllowed: true },
      { id: "update_allergies", name: "Update Medical Condition Note", desc: "Record chronic medical allergies or daily prescription", defaultAllowed: true }
    ]
  },

  {
    id: "events_calendar",
    code: "SUB-EV-01",
    name: "Institutional Calendar & Events Planner",
    parentModuleId: "events",
    parentModuleName: "College Events Planner",
    category: "Welfare & Communications",
    description: "College semester start/end dates, national holidays, TVET sports meets, faculty-student meetings, and event attendance.",
    securityPolicy: "Institutional event planner accessible across all school roles.",
    recommendedRoles: ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Accountant / Bursar", "Teacher", "Class Teacher", "Parent / Guardian", "Student", "Librarian", "Store Manager", "Transport Manager", "Hostel Warden", "Nurse / Clinic Officer", "Receptionist", "Security Guard", "System Auditor"],
    actions: [
      { id: "view_calendar", name: "View Events Calendar", desc: "Inspect upcoming school functions and holidays", defaultAllowed: true },
      { id: "add_event", name: "Create College Function", desc: "Post new event to public college planner", defaultAllowed: false }
    ]
  },

  {
    id: "comm_sms",
    code: "SUB-CM-01",
    name: "Bulk SMS Broadcast & Parent Circulars",
    parentModuleId: "communication",
    parentModuleName: "Announcements & Messaging",
    category: "Welfare & Communications",
    description: "Bulk SMS messaging gateway, targeted broadcast by course/mode of study/fee status, official memo dispatch, and SMS delivery logs.",
    securityPolicy: "Institutional communication gateway restricted to Administrative Officers and Leadership.",
    recommendedRoles: ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Accountant / Bursar", "Teacher", "Class Teacher", "Parent / Guardian", "Student", "Librarian", "Store Manager", "Transport Manager", "Hostel Warden", "Nurse / Clinic Officer", "Receptionist", "Security Guard", "System Auditor"],
    actions: [
      { id: "send_bulk_sms", name: "Dispatch Bulk SMS Broadcast", desc: "Send SMS notice to selected parent group", defaultAllowed: true },
      { id: "post_circular", name: "Publish Official Memo", desc: "Post digital notice to parent portal board", defaultAllowed: true }
    ]
  },

  {
    id: "documents_repo",
    code: "SUB-DC-01",
    name: "Secure Institutional Document Repository",
    parentModuleId: "documents",
    parentModuleName: "Secure Document Repository",
    category: "Welfare & Communications",
    description: "Central file repository for TVETA syllabi, module outlines, college policy PDFs, and official downloadable forms.",
    securityPolicy: "Document repository accessible across all roles with role-based upload rights.",
    recommendedRoles: ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Accountant / Bursar", "Teacher", "Class Teacher", "Parent / Guardian", "Student", "Librarian", "Store Manager", "Transport Manager", "Hostel Warden", "Nurse / Clinic Officer", "Receptionist", "Security Guard", "System Auditor"],
    actions: [
      { id: "download_doc", name: "Download Institutional Document", desc: "Download PDF syllabus or form template", defaultAllowed: true },
      { id: "upload_doc", name: "Upload New Document PDF", desc: "Store new institutional document", defaultAllowed: false }
    ]
  },

  // System Controls
  {
    id: "admin_audit_matrix",
    code: "SUB-ADM-01",
    name: "Security Audit Trails & Role Access Matrix",
    parentModuleId: "administration",
    parentModuleName: "Security Audit Trails",
    category: "System Controls",
    description: "Raw administrative security change audit logs, user login IP tracking, module clearance matrix toggle, and system backups.",
    securityPolicy: "Master system administration panel strictly restricted to Super Admins, School Admins, Directors, and System Auditors.",
    recommendedRoles: ["Super Admin", "School Admin", "Principal / Director", "System Auditor"],
    actions: [
      { id: "view_audit_trail", name: "Inspect Security Audit Logs", desc: "Read raw administrator change logs and IP entries", defaultAllowed: true },
      { id: "toggle_permissions", name: "Modify Role Access Permissions", desc: "Grant or revoke module clearance for school roles", defaultAllowed: false }
    ]
  },

  {
    id: "admin_attendance_control",
    code: "SUB-ADM-02",
    name: "Institutional Attendance Register & Rollbook",
    parentModuleId: "administration",
    parentModuleName: "Attendance Register",
    category: "System Controls",
    description: "Daily roll-call for students, teacher lesson check-ins, support staff presence tracking, and excuse remarks register.",
    securityPolicy: "Institutional attendance registers accessible to Admins, Principals, Deans, and Class Teachers.",
    recommendedRoles: ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Teacher", "Class Teacher"],
    actions: [
      { id: "view_attendance", name: "Inspect Attendance Registers", desc: "View student and staff attendance rollbooks", defaultAllowed: true },
      { id: "mark_attendance", name: "Mark Student & Staff Attendance", desc: "Set present/absent status and excuse notes", defaultAllowed: true }
    ]
  },

  {
    id: "settings_global",
    code: "SUB-STG-01",
    name: "Global College Branding & Semester Configuration",
    parentModuleId: "settings",
    parentModuleName: "Global Profile Configuration",
    category: "System Controls",
    description: "College name, logo preset customization, official motto, address, academic semester dates, theme fonts, and system preferences.",
    securityPolicy: "Global institutional settings restricted to Super Admin and School Executive Management.",
    recommendedRoles: ["Super Admin", "School Admin"],
    actions: [
      { id: "edit_branding", name: "Update College Branding & Logo", desc: "Modify college logo, letterhead, and motto", defaultAllowed: true },
      { id: "configure_term", name: "Set Active Academic Term", desc: "Switch current year or term transition", defaultAllowed: true }
    ]
  },
  {
    id: "data_import_excel",
    code: "SUB-IMP-01",
    name: "Excel Batch Data Import Submodule",
    parentModuleId: "data_import",
    parentModuleName: "Data Import Submodule",
    category: "System Controls",
    description: "Batch import spreadsheets kept in Excel files (.xlsx, .xls, .csv) into student rosters, exam marks, fee bills, staff records, and library catalogs with automatic column mapping and validation.",
    securityPolicy: "Restricted administrative data entry facility for Super Admin, School Admin, Academic Deans, and Bursars.",
    recommendedRoles: ["Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Accountant / Bursar", "System Auditor"],
    actions: [
      { id: "import_excel", name: "Upload & Commit Excel Files", desc: "Upload .xlsx/.xls files and commit rows to database", defaultAllowed: true },
      { id: "download_templates", name: "Download Import Templates", desc: "Download sample Excel spreadsheet templates", defaultAllowed: true }
    ]
  }
];
