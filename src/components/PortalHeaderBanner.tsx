import React, { useState } from "react";
import {
  GraduationCap,
  Heart,
  BookOpen,
  CreditCard,
  Package,
  Book,
  Bus,
  Bed,
  HeartPulse,
  PhoneCall,
  Shield,
  BarChart3,
  UserCheck,
  ClipboardList,
  Calendar,
  CalendarClock,
  MessageSquare,
  FolderOpen,
  FileSpreadsheet,
  Settings,
  ChevronRight,
  Info,
  Lock,
  ArrowRight,
  Sparkles,
  Users,
  Award,
  Truck,
  CheckSquare,
  ShieldCheck,
  UserPlus,
  Wrench
} from "lucide-react";
import { UserRole } from "../types";

interface PortalHeaderBannerProps {
  role: string;
  onNavigate: (tabId: string) => void;
  onSwitchRole?: (role: UserRole) => void;
  activeTab: string;
}

export default function PortalHeaderBanner({
  role,
  onNavigate,
  onSwitchRole,
  activeTab
}: PortalHeaderBannerProps) {
  const [expanded, setExpanded] = useState(false);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Habari ya asubuhi • Good morning";
    if (hour < 17) return "Habari za mchana • Good afternoon";
    return "Habari ya jioni • Good evening";
  };

  // Return role details according to the current role
  const getPortalInfo = (r: string) => {
    const roleLower = r.toLowerCase();

    if (roleLower.includes("student")) {
      return {
        title: "Student Self-Service Portal",
        badge: "Student Access",
        badgeBg: "bg-emerald-100 text-emerald-800 border-emerald-200 font-bold",
        headerBg: "from-[#08221c] via-[#0d382e] to-[#08221c]",
        accentColor: "emerald",
        icon: GraduationCap,
        summary: "Your central student portal for course schedules, LMS assignments, fee statement & M-Pesa paybill, library loans, exam transcripts, hostel bed space, and clinic visits.",
        shortcuts: [
          { id: "academics", label: "My Courses & Timetable", icon: BookOpen },
          { id: "assignments", label: "LMS Assignments", icon: ClipboardList },
          { id: "exams", label: "Exam Transcripts", icon: Award },
          { id: "finance_ledger", label: "Fee Statement & Paybill", icon: CreditCard },
          { id: "library", label: "Library Books", icon: Book },
          { id: "hostel", label: "Hostel Space", icon: Bed },
          { id: "health", label: "Clinic History", icon: HeartPulse }
        ],
        restrictions: "Student Account: Marks entry, financial ledger alterations, staff management, and system settings are strictly restricted."
      };
    }

    if (roleLower.includes("parent")) {
      return {
        title: "Parent & Guardian Portal",
        badge: "Guardian Access",
        badgeBg: "bg-indigo-100 text-indigo-800 border-indigo-200 font-bold",
        headerBg: "from-[#0e1a38] via-[#162a56] to-[#0e1a38]",
        accentColor: "indigo",
        icon: Heart,
        summary: "Monitor your child's academic progress, view current fee balance, issue direct M-Pesa fee payments, track daily attendance, view official academic transcripts, and message lecturers/bursar.",
        shortcuts: [
          { id: "finance_ledger", label: "Fee Statement & M-Pesa", icon: CreditCard },
          { id: "exams", label: "Academic Transcripts", icon: Award },
          { id: "admin_attendance", label: "Attendance Register", icon: CheckSquare },
          { id: "communication", label: "Direct Messages", icon: MessageSquare },
          { id: "transport", label: "School Bus Pass", icon: Bus },
          { id: "hostel", label: "Hostel Status", icon: Bed }
        ],
        restrictions: "Parent Account: Limited to viewing linked children's records and making fee payments. Internal administrative panels are disabled."
      };
    }

    if (roleLower === "teacher" || roleLower === "class teacher" || roleLower.includes("teacher")) {
      return {
        title: r === "Class Teacher" ? "Class Teacher & Lecturer Portal" : "Faculty & Lecturer Portal",
        badge: r === "Class Teacher" ? "Class Teacher" : "Lecturer / Faculty",
        badgeBg: "bg-blue-100 text-blue-800 border-blue-200 font-bold",
        headerBg: "from-[#0d1e38] via-[#142e54] to-[#0d1e38]",
        accentColor: "blue",
        icon: BookOpen,
        summary: "Manage semester course delivery, upload lecture materials & assignments, mark student attendance, record CAT & semester exam scores, and compile academic performance remarks.",
        shortcuts: [
          { id: "academics", label: "My Course Units", icon: BookOpen },
          { id: "timetabling", label: "Timetables", icon: Calendar },
          { id: "assignments", label: "LMS & Assignments", icon: ClipboardList },
          { id: "admin_attendance", label: "Attendance Register", icon: CheckSquare },
          { id: "exams", label: "Score Sheets & Transcripts", icon: Award },
          { id: "students", label: "Student Roster", icon: Users }
        ],
        restrictions: "Lecturer Account: Financial ledgers, bursary disbursements, and server administrative configurations are restricted."
      };
    }

    if (roleLower.includes("bursar") || roleLower.includes("accountant")) {
      return {
        title: "Finance & Bursar Hub Portal",
        badge: "Bursar / Accountant",
        badgeBg: "bg-emerald-100 text-emerald-800 border-emerald-200 font-bold",
        headerBg: "from-[#08241d] via-[#0e3b2f] to-[#08241d]",
        accentColor: "emerald",
        icon: CreditCard,
        summary: "Complete financial authority over the 5 Integrated Finance Hubs: Cohort Invoicing, Fee Structures, Voteheads, M-Pesa STK push, Fee Offers/Scholarships, Supplier Disbursements, and IPSAS Financial Statements.",
        shortcuts: [
          { id: "finance_ledger", label: "5 Integrated Finance Hubs", icon: CreditCard },
          { id: "procurement", label: "Procurement Disbursements", icon: Truck },
          { id: "inventory", label: "Assets & Inventory", icon: Package },
          { id: "reports", label: "Financial Reports", icon: BarChart3 },
          { id: "data_import", label: "Excel Bulk Import", icon: FileSpreadsheet }
        ],
        restrictions: "Financial Executive Clearance: Full read/write access to student billing, collection ledgers, supplier payments, and audit logs."
      };
    }

    if (roleLower.includes("store") || roleLower.includes("inventory")) {
      return {
        title: "Store & Inventory Operations Portal",
        badge: "Store Manager",
        badgeBg: "bg-amber-100 text-amber-800 border-amber-200 font-bold",
        headerBg: "from-slate-950 via-amber-950 to-orange-950",
        accentColor: "amber",
        icon: Package,
        summary: "Manage campus physical assets, lab equipment, stationeries, create procurement requisitions, file Goods Received Notes (GRN), and inspect registered supplier invoices.",
        shortcuts: [
          { id: "inventory", label: "Asset & Stock Register", icon: Package },
          { id: "procurement", label: "Procurement & GRN Filing", icon: Truck },
          { id: "reports", label: "Stocktaking Reports", icon: BarChart3 }
        ],
        restrictions: "Store Operations Scope: Payment disbursements are handled by the Bursar; GRN filing and stock updates are active."
      };
    }

    if (roleLower.includes("librarian")) {
      return {
        title: "Library & E-Resources Portal",
        badge: "Head Librarian",
        badgeBg: "bg-purple-100 text-purple-800 border-purple-200 font-bold",
        headerBg: "from-slate-950 via-purple-950 to-indigo-950",
        accentColor: "purple",
        icon: Book,
        summary: "Catalog physical book collections, manage student library cards, issue/return books at circulation desk, scan barcodes, collect overdue fines, and curate digital e-resources.",
        shortcuts: [
          { id: "library", label: "Circulation Desk & Catalog", icon: Book },
          { id: "students", label: "Student Library Cards", icon: Users },
          { id: "reports", label: "Library Usage Analytics", icon: BarChart3 }
        ],
        restrictions: "Library Portal Scope: Full rights for book circulation, fines collection, and e-resource uploads."
      };
    }

    if (roleLower.includes("transport")) {
      return {
        title: "Transport Fleet Operations Portal",
        badge: "Transport Manager",
        badgeBg: "bg-cyan-100 text-cyan-800 border-cyan-200 font-bold",
        headerBg: "from-slate-950 via-cyan-950 to-slate-900",
        accentColor: "cyan",
        icon: Bus,
        summary: "Configure campus bus routes, maintain vehicle maintenance logs, assign bus drivers, manage student transport subscriptions, and issue bus passes.",
        shortcuts: [
          { id: "transport", label: "Fleet & Bus Routes", icon: Bus },
          { id: "students", label: "Transport Students", icon: Users },
          { id: "reports", label: "Fleet Maintenance Logs", icon: BarChart3 }
        ],
        restrictions: "Fleet Portal Scope: Transport allocations, route mapping, and vehicle servicing schedules."
      };
    }

    if (roleLower.includes("hostel") || roleLower.includes("warden")) {
      return {
        title: "Campus Hostels & Halls of Residence Portal",
        badge: "Hostel Warden",
        badgeBg: "bg-teal-100 text-teal-800 border-teal-200 font-bold",
        headerBg: "from-slate-950 via-teal-950 to-emerald-950",
        accentColor: "teal",
        icon: Bed,
        summary: "Supervise student campus hostels & halls of residence, assign room bed spaces, track evening residential rollbooks, record welfare alerts, and issue residential exeat permits.",
        shortcuts: [
          { id: "hostel", label: "Hostels & Bed Allocation", icon: Bed },
          { id: "discipline", label: "Hostel Exeat & Discipline", icon: Shield },
          { id: "health", label: "Sick Bay Alerts", icon: HeartPulse }
        ],
        restrictions: "Residential Portal Scope: Complete control over student room assignments, rollbooks, and campus housing welfare."
      };
    }

    if (roleLower.includes("nurse") || roleLower.includes("clinic")) {
      return {
        title: "Campus Health & Clinic Portal",
        badge: "Nurse / Clinic Officer",
        badgeBg: "bg-rose-100 text-rose-800 border-rose-200 font-bold",
        headerBg: "from-slate-950 via-rose-950 to-pink-950",
        accentColor: "rose",
        icon: HeartPulse,
        summary: "Log student clinic visits, maintain medical allergy registers, prescribe basic medications, record sick bay admissions, and alert parents for emergencies.",
        shortcuts: [
          { id: "health", label: "Clinic Logbook & Allergy Register", icon: HeartPulse },
          { id: "students", label: "Medical Student Directory", icon: Users },
          { id: "communication", label: "Parent Emergency SMS", icon: MessageSquare }
        ],
        restrictions: "Medical Confidentiality: Patient medical files are restricted to healthcare staff and authorized administrators."
      };
    }

    if (roleLower.includes("reception")) {
      return {
        title: "Front Office & Reception Portal",
        badge: "Front Office Receptionist",
        badgeBg: "bg-fuchsia-100 text-fuchsia-800 border-fuchsia-200 font-bold",
        headerBg: "from-slate-950 via-fuchsia-950 to-purple-950",
        accentColor: "fuchsia",
        icon: PhoneCall,
        summary: "Manage campus visitor gatebook, issue visitor badges, record parent phone inquiries, handle student admission walk-ins, and dispatch official communications.",
        shortcuts: [
          { id: "reception", label: "Inquiry Calls & Correspondence", icon: PhoneCall },
          { id: "visitor_gate_book", label: "Visitor Gate Book", icon: UserCheck },
          { id: "admissions", label: "Walk-in Admissions", icon: UserPlus },
          { id: "students", label: "Student Lookups", icon: Users }
        ],
        restrictions: "Front Office Portal Scope: Visitor logbooks, phone inquiries, and intake registration."
      };
    }

    if (roleLower.includes("security")) {
      return {
        title: "Campus Security & Gate Control Portal",
        badge: "Security Officer",
        badgeBg: "bg-slate-200 text-slate-800 border-slate-300 font-bold",
        headerBg: "from-slate-950 via-slate-900 to-zinc-950",
        accentColor: "slate",
        icon: ShieldCheck,
        summary: "Verify guest identity passes, record vehicle & pedestrian entry/exit logs, manage visitor badges, coordinate gate clearance, and conduct security sweeps.",
        shortcuts: [
          { id: "visitor_gate_book", label: "Visitor Gate Entry/Exit", icon: UserCheck },
          { id: "reception", label: "Gate Communication Desk", icon: PhoneCall },
          { id: "events", label: "Campus Calendar Events", icon: Calendar }
        ],
        restrictions: "Gate Security Scope: Restricted strictly to physical campus access logs, visitor gatebook, and security clearances."
      };
    }

    if (roleLower.includes("academic dean")) {
      return {
        title: "Academic Dean & Curriculum Governance Portal",
        badge: "Academic Dean",
        badgeBg: "bg-indigo-100 text-indigo-800 border-indigo-200 font-bold",
        headerBg: "from-slate-950 via-indigo-950 to-slate-900",
        accentColor: "indigo",
        icon: Award,
        summary: "Oversee curriculum structures, credit hour allocations, exam timetable moderation, scorebook audits, lecturer workload assignments, and TVETA academic compliance.",
        shortcuts: [
          { id: "academics", label: "Curriculum & Credit Hours", icon: BookOpen },
          { id: "exams", label: "Exams & Results Audit", icon: Award },
          { id: "timetabling", label: "Timetables & Workloads", icon: Calendar },
          { id: "teachers", label: "Lecturers Directory", icon: Users },
          { id: "reports", label: "Academic Analytics", icon: BarChart3 }
        ],
        restrictions: "Academic Governance: Full authority over curriculum parameters, exam marksheets, and faculty workloads."
      };
    }

    if (roleLower.includes("auditor")) {
      return {
        title: "System Compliance Auditor Portal",
        badge: "System Auditor",
        badgeBg: "bg-sky-100 text-sky-800 border-sky-200 font-bold",
        headerBg: "from-slate-950 via-sky-950 to-slate-900",
        accentColor: "sky",
        icon: BarChart3,
        summary: "Independent compliance oversight. Full read-only audit privileges across student billing, M-Pesa transactions, procurement vouchers, marks modification logs, and system security events.",
        shortcuts: [
          { id: "reports", label: "Audit & Compliance Reports", icon: BarChart3 },
          { id: "finance_ledger", label: "Finance & Receipts Audit", icon: CreditCard },
          { id: "procurement", label: "Procurement Vouchers", icon: Truck },
          { id: "exams", label: "Marks Modification Audit", icon: Award },
          { id: "administration", label: "System Security Logs", icon: Shield }
        ],
        restrictions: "Read-Only Compliance Mode: Operational modifications and data edits are locked to guarantee uncompromised audit trails."
      };
    }

    if (roleLower.includes("developer")) {
      return {
        title: "System Developer Suite",
        badge: "System Developer",
        badgeBg: "bg-emerald-100 text-emerald-900 border-emerald-300 font-black",
        headerBg: "from-slate-950 via-slate-900 to-emerald-950",
        accentColor: "emerald",
        icon: Wrench,
        summary: "Master developer cockpit with direct control over real-time database schema, feature flag switches, access matrix permissions, TVETA compliance engines, and API gateway endpoints.",
        shortcuts: [
          { id: "dashboard", label: "Developer Cockpit", icon: BarChart3 },
          { id: "developer_controls", label: "Developer & Feature Flags", icon: Wrench },
          { id: "data_consistency", label: "Data Consistency Hub", icon: ShieldCheck },
          { id: "data_import", label: "Excel Data Import", icon: FileSpreadsheet },
          { id: "administration", label: "Admin & Access Matrix", icon: Shield },
          { id: "reports", label: "System Telemetry & Logs", icon: BarChart3 },
          { id: "settings", label: "College Settings", icon: Settings }
        ],
        restrictions: "System Developer: Full read/write, feature toggling, database maintenance, and emergency override clearance across all 32 modules."
      };
    }

    // School Admin / Principal (Kipkoech Mutai - who is also a Senior Lecturer)
    if (roleLower.includes("admin") || roleLower.includes("principal")) {
      return {
        title: "Executive Governance & Senior Lecturer Portal",
        badge: "Principal & Senior Lecturer",
        badgeBg: "bg-amber-100 text-amber-900 border-amber-300 font-extrabold",
        headerBg: "from-[#0b192c] via-[#153258] to-[#0b192c]",
        accentColor: "amber",
        icon: Sparkles,
        summary: "Executive institutional governance, TVETA compliance, faculty supervision, fee ledger oversight, and personal teaching lecture allocations.",
        shortcuts: [
          { id: "dashboard", label: "Executive & Lecturer Desk", icon: BarChart3 },
          { id: "timetabling", label: "Teaching Timetable", icon: CalendarClock },
          { id: "attendance", label: "Lecture & Lab Rollcall", icon: CheckSquare },
          { id: "exams", label: "Marks & Transcripts", icon: Award },
          { id: "academics", label: "Departments & Units", icon: BookOpen },
          { id: "students", label: "Student Registry", icon: Users },
          { id: "teachers", label: "Faculty Directory", icon: GraduationCap },
          { id: "finance_ledger", label: "Fees & Finance", icon: CreditCard },
          { id: "administration", label: "Admin & Access Matrix", icon: Shield },
          { id: "settings", label: "College Settings", icon: Settings }
        ],
        restrictions: "Principal & Senior Lecturer: Supreme institutional authority over academic standards, campus finances, faculty management, and personal course unit delivery."
      };
    }

    // Default: Executive Admin / Super Admin
    return {
      title: "Executive College Governance Portal",
      badge: r.includes("Super Admin") ? "Super Admin" : r,
      badgeBg: "bg-amber-100 text-amber-900 border-amber-300 font-extrabold",
      headerBg: "from-[#0b192c] via-[#153258] to-[#0b192c]",
      accentColor: "amber",
      icon: Sparkles,
      summary: "Master administrative portal with unconstrained governance authority across all 32 college management modules, security policy matrix, user role provisioning, and financial oversight.",
      shortcuts: [
        { id: "dashboard", label: "Executive Dashboard", icon: BarChart3 },
        { id: "data_consistency", label: "Consistency Hub", icon: ShieldCheck },
        { id: "finance_ledger", label: "Fees & Finance", icon: CreditCard },
        { id: "academics", label: "Academic Programs", icon: BookOpen },
        { id: "students", label: "Student Registry", icon: Users },
        { id: "teachers", label: "Staff Directory", icon: GraduationCap },
        { id: "procurement", label: "Procurement & Supply", icon: Truck },
        { id: "administration", label: "Admin & Access Matrix", icon: Shield },
        { id: "settings", label: "College Settings", icon: Settings }
      ],
      restrictions: "Super Admin: Full institutional authority across all campus modules and workflows."
    };
  };

  const info = getPortalInfo(role);
  const IconComponent = info.icon;

  return (
    <div className={`relative overflow-hidden rounded-2xl bg-gradient-to-r ${info.headerBg} text-white shadow-md border border-slate-800/80 mb-6 font-sans transition-all`}>
      {/* Subtle Background Pattern */}
      <div className="absolute -right-12 -top-12 w-64 h-64 bg-white/5 rounded-full blur-2xl pointer-events-none"></div>
      <div className="absolute right-1/3 -bottom-12 w-48 h-48 bg-amber-500/10 rounded-full blur-xl pointer-events-none"></div>

      <div className="relative p-4 md:p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          
          {/* Left Title & Status */}
          <div className="space-y-1.5 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider rounded-md border shadow-3xs flex items-center gap-1.5 ${info.badgeBg}`}>
                <IconComponent className="w-3 h-3 shrink-0" />
                <span>{info.badge}</span>
              </span>
              <span className="text-[11px] text-emerald-300 font-semibold flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                <span>{getGreeting()}</span>
              </span>
            </div>

            <h2 className="text-lg md:text-xl font-extrabold text-white tracking-tight flex items-center gap-2 font-serif">
              <span>{info.title}</span>
            </h2>

            <p className="text-xs text-slate-300 leading-relaxed font-normal max-w-2xl">
              {info.summary}
            </p>
          </div>

          {/* Right Action Toggle or Expand */}
          <div className="flex flex-wrap items-center gap-2 shrink-0 self-start lg:self-center">
            <button
              type="button"
              onClick={() => setExpanded(!expanded)}
              className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white border border-white/15 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-3xs"
            >
              <Info className="w-3.5 h-3.5 text-amber-300" />
              <span>{expanded ? "Hide Access Scope" : "View Access Scope & Security"}</span>
            </button>
          </div>

        </div>

        {/* Quick Module Shortcut Chips */}
        <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center gap-2">
          {info.shortcuts.map((sc) => {
            const ScIcon = sc.icon;
            const isActive = activeTab === sc.id;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => onNavigate(sc.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-3xs border ${
                  isActive
                    ? "bg-white text-slate-900 border-white font-extrabold ring-2 ring-amber-400/60"
                    : "bg-white/10 hover:bg-white/20 text-slate-200 border-white/10 hover:text-white"
                }`}
              >
                <ScIcon className="w-3.5 h-3.5 shrink-0 opacity-80" />
                <span>{sc.label}</span>
                <ChevronRight className="w-3 h-3 opacity-50" />
              </button>
            );
          })}
        </div>

        {/* Expandable Security & Clearance Details */}
        {expanded && (
          <div className="mt-3 p-3 bg-slate-950/60 rounded-xl border border-white/10 text-xs text-slate-300 space-y-2 animate-fade-in font-sans">
            <div className="flex items-center gap-1.5 font-bold text-white text-xs">
              <Lock className="w-3.5 h-3.5 text-amber-400" />
              <span>Role Permissions & Access Scope Guarantee</span>
            </div>
            <p className="text-[11px] leading-relaxed text-slate-300">
              {info.restrictions}
            </p>
            <div className="pt-1.5 border-t border-white/10 flex items-center justify-between text-[10px] text-slate-400">
              <span>To switch role perspective or test access permissions, use the account switcher in the top navigation profile menu.</span>
              <span className="font-mono text-emerald-400 font-bold">Status: Synchronized</span>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
