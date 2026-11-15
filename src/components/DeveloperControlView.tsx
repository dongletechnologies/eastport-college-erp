/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import {
  ShieldAlert,
  Power,
  Lock,
  Unlock,
  Wrench,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Search,
  Sliders,
  Terminal,
  Cpu,
  Key,
  Users,
  Building,
  GraduationCap,
  CreditCard,
  Bus,
  AlertOctagon,
  FileText,
  Clock,
  Layers,
  Smartphone,
  ShieldCheck,
  UserCheck,
  Check,
  Mail,
  Phone,
  RotateCcw,
  Database,
  Download,
  Upload,
  Save,
  HardDrive,
  Sparkles,
  Monitor
} from "lucide-react";
import { EastportCollegeDatabase } from "../db";
import { ProfileFieldEditPolicy, StudentLoginPolicy, StaffLoginPolicy, SystemDeveloperConfig } from "../types";
import { ProfilePolicyService } from "../lib/profilePolicyService";
import { StudentLoginPolicyService } from "../services/studentLoginPolicyService";
import { StaffLoginPolicyService } from "../services/staffLoginPolicyService";
import { getDeveloperConfig, saveDeveloperConfig } from "../lib/userProfileSync";

export interface DeveloperControlViewProps {
  role: string;
  disabledModules: string[];
  disabledSubmodules: string[];
  moduleDisableReasons?: Record<string, string>;
  onToggleModule: (moduleId: string, enabled: boolean) => void;
  onToggleSubmodule: (submoduleId: string, enabled: boolean) => void;
  onUpdateDisableReason?: (moduleId: string, reason: string) => void;
  rolePermissions: Record<string, string[]>;
  onUpdateRolePermissions: (newPerms: Record<string, string[]>) => void;
  lockSimulatedSwitcher: boolean;
  onToggleLockSwitcher: (locked: boolean) => void;
  onLogAction: (action: string, detail: string) => void;
}

export interface ModuleDefinition {
  id: string;
  name: string;
  category: string;
  isSubmodule?: boolean;
  parentModuleId?: string;
  description: string;
}

export const ALL_SYSTEM_MODULES: ModuleDefinition[] = [
  // Core Administration
  { id: "visitor_gate_book", name: "Visitor Gate Book", category: "Core Administration", description: "Front gate check-in & visitor badge tracking" },
  { id: "reception", name: "Reception / Phone Call Log", category: "Core Administration", description: "Front desk inquiry logger & call records" },
  { id: "admissions", name: "Student Admissions Portal", category: "Core Administration", description: "Applicant registration & registration fee tracking" },
  { id: "students", name: "Students Directory & Records", category: "Core Administration", description: "Student bio-data, class streams & profiles" },
  { id: "parents", name: "Parents & Guardians Directory", category: "Core Administration", description: "Parent contacts, occupation & student linkages" },
  { id: "teachers", name: "Teaching Staff Roster", category: "Core Administration", description: "Faculty profiles, TSC Nos & subjects taught" },
  { id: "non_teaching_staff", name: "Non-Teaching Staff Roster", category: "Core Administration", description: "Support staff directory & employment contracts" },
  { id: "staff_leave", name: "Staff Leave Management", category: "Core Administration", isSubmodule: true, parentModuleId: "teachers", description: "Leave applications, reliever assignment & sick sheet clearance" },
  { id: "admin_attendance", name: "Gate Biometric Attendance", category: "Core Administration", isSubmodule: true, parentModuleId: "students", description: "RFID & Fingerprint clock-in gate logs" },

  // Academic Core & LMS
  { id: "academics", name: "Academic Structure & Subjects", category: "Academic Core & LMS", description: "Classes, streams, subjects & curriculum mapping" },
  { id: "cbc_assessments", name: "CBC Competency & Strands Engine", category: "Academic Core & LMS", isSubmodule: true, parentModuleId: "academics", description: "Kenyan CBC formative rubrics & performance levels" },
  { id: "timetabling", name: "Master Timetable & Allocation", category: "Academic Core & LMS", description: "Classroom scheduling, teacher load & auto-scheduler" },
  { id: "assignments", name: "LMS / E-Learning Portal", category: "Academic Core & LMS", description: "Online homework assignments, notes & submissions" },
  { id: "library", name: "Library & Circulation", category: "Academic Core & LMS", description: "Book cataloging, borrowing, fines & accession numbers" },
  { id: "attendance", name: "Student Class Rollbook", category: "Academic Core & LMS", isSubmodule: true, parentModuleId: "academics", description: "Daily & lesson attendance marking" },
  { id: "exam_access_cards", name: "Exam Access ID Cards Generator", category: "Academic Core & LMS", isSubmodule: true, parentModuleId: "exams", description: "Verifiable exam entry cards & QR verification" },
  { id: "exams", name: "Exams, Grading & Marksheets", category: "Academic Core & LMS", description: "Exam processing, report cards, transcripts & GPA engine" },

  // Financials & Assets
  { id: "finance_ledger", name: "Fees & Financial Ledger", category: "Financials & Assets", description: "Fee structures, invoicing, payment receipts & voteheads" },
  { id: "fee_invoicing", name: "Automated Fee Invoicing Engine", category: "Financials & Assets", isSubmodule: true, parentModuleId: "finance_ledger", description: "Termly fee statement generation & balance reminders" },
  { id: "mpesa_integration", name: "M-Pesa & Bank Gateway API", category: "Financials & Assets", isSubmodule: true, parentModuleId: "finance_ledger", description: "Paybill integration & automatic receipt reconciliation" },
  { id: "procurement", name: "Procurement & Supply Chain", category: "Financials & Assets", description: "Local purchase orders (LPOs), requisitions & vendors" },
  { id: "inventory", name: "Inventory & Fixed Assets", category: "Financials & Assets", description: "Stock balances, stores dispatch, asset tagging & depreciation" },
  { id: "asset_depreciation", name: "Asset Depreciation Engine", category: "Financials & Assets", isSubmodule: true, parentModuleId: "inventory", description: "Straight-line & reducing balance valuation schedules" },

  // Student Services
  { id: "transport", name: "Transport & Fleet Operations", category: "Student Services", description: "Bus routes, vehicle maintenance, drivers & student pickup lists" },
  { id: "hostel", name: "Hostels & Campus Housing", category: "Student Services", description: "Halls of residence, bed allocations & warden logs" },
  { id: "meals", name: "Cafeteria & Dining Tracker", category: "Student Services", description: "Meal ticketing, dietary restrictions & daily kitchen counts" },

  // Welfare & Communication
  { id: "discipline", name: "Student Discipline & Guidance", category: "Welfare & Communication", description: "Infraction logs, tribunal hearings, merits & detention" },
  { id: "health", name: "Health & Infirmary Visits", category: "Welfare & Communication", description: "Medical records, prescription logs & hospital referrals" },
  { id: "events", name: "Campus Events & Calendar", category: "Welfare & Communication", description: "School calendar, sports events, exams & holidays" },
  { id: "communication", name: "Mass SMS & Broadcasts", category: "Welfare & Communication", description: "Parent SMS alerts, circulars & announcements" },
  { id: "documents", name: "Document Repository & Archiving", category: "Welfare & Communication", description: "School policies, syllabus PDFs, letters & forms" },

  // System & Analytics
  { id: "reports", name: "Executive Reports & Analytics", category: "System Reports & Control", description: "Cross-departmental analytics & audit logs" },
  { id: "data_import", name: "Excel & CSV Data Importer", category: "System Reports & Control", description: "Bulk student, staff & fee data migration wizard" },
  { id: "administration", name: "Role Access Control Matrix", category: "System Reports & Control", description: "Role permissions & security management" },
  { id: "settings", name: "College Settings & Branding", category: "System Reports & Control", description: "School logo, motto, terms & database parameters" }
];

export const SYSTEM_ROLES = [
  "System Developer",
  "Super Admin",
  "School Admin",
  "Principal / Director",
  "Deputy Principal",
  "Academic Dean",
  "Accountant / Bursar",
  "Teacher",
  "Class Teacher",
  "Librarian",
  "Store Manager",
  "Transport Manager",
  "Hostel Warden",
  "Nurse / Clinic Officer",
  "Receptionist",
  "Security Guard",
  "Parent / Guardian",
  "Student"
];

export default function DeveloperControlView(props: DeveloperControlViewProps) {
  const [activeTab, setActiveTab] = useState<"modules" | "roles" | "locks" | "continuity">("modules");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [editingReasonModule, setEditingReasonModule] = useState<string | null>(null);
  const [tempReason, setTempReason] = useState("");
  const [profilePolicy, setProfilePolicy] = useState<ProfileFieldEditPolicy>(() => ProfilePolicyService.getPolicy());
  const [studentLoginPolicy, setStudentLoginPolicy] = useState<StudentLoginPolicy>(() => StudentLoginPolicyService.getPolicy());
  const [staffLoginPolicy, setStaffLoginPolicy] = useState<StaffLoginPolicy>(() => StaffLoginPolicyService.getPolicy());
  const [policyFeedbackMsg, setPolicyFeedbackMsg] = useState("");

  // Data Continuity, Backups & Hot Snapshots State
  const [backupExportMsg, setBackupExportMsg] = useState<string | null>(null);
  const [isExportingBackup, setIsExportingBackup] = useState(false);
  const [snapshotMsg, setSnapshotMsg] = useState<string | null>(null);
  const [restoreStatusMsg, setRestoreStatusMsg] = useState<string | null>(null);
  const [isRestoring, setIsRestoring] = useState(false);

  const handleExportFullBackup = () => {
    setIsExportingBackup(true);
    try {
      const backup = EastportCollegeDatabase.exportFullDatabaseBackup();
      setBackupExportMsg(`Full system JSON backup successfully generated & downloaded! Total records: ${backup.totalRecords}`);
      props.onLogAction(
        "Database Backup Downloaded",
        `Exported full system backup containing ${backup.totalRecords} records across ${Object.keys(backup.collections).length} collections.`
      );
    } catch (err) {
      setBackupExportMsg(`Export failed: ${String(err)}`);
    } finally {
      setIsExportingBackup(false);
      setTimeout(() => setBackupExportMsg(null), 6000);
    }
  };

  const handleCreateHotSnapshot = () => {
    try {
      const ts = EastportCollegeDatabase.createLiveSnapshot("Developer Manual Snapshot");
      setSnapshotMsg(`Live hot snapshot saved at ${ts.replace('T', ' ').slice(0, 19)}. Instant rollback point is active.`);
      props.onLogAction("Hot Snapshot Created", `Developer created live hot snapshot in browser storage.`);
    } catch (err) {
      setSnapshotMsg(`Snapshot failed: ${String(err)}`);
    } finally {
      setTimeout(() => setSnapshotMsg(null), 5000);
    }
  };

  const handleFileRestoreUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!confirm(`RESTORE DATABASE FROM BACKUP FILE:\n\nFile: ${file.name}\n\nWARNING: This will safely merge/restore collections into your system database. Are you sure you wish to proceed?`)) {
      e.target.value = "";
      return;
    }

    setIsRestoring(true);
    setRestoreStatusMsg("Reading and parsing backup JSON file...");

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const parsed = JSON.parse(text);
        const result = EastportCollegeDatabase.restoreFromBackup(parsed, devFullName || "Super Admin");
        if (result.success) {
          setRestoreStatusMsg(`Database restored successfully! ${result.restoredCollections} collections (${result.totalRecordsRestored} records) restored.`);
          props.onLogAction(
            "Database Restored",
            `Restored ${result.restoredCollections} collections with ${result.totalRecordsRestored} records from ${file.name}`
          );
        } else {
          setRestoreStatusMsg(`Restore failed: ${result.error || "Unknown error"}`);
        }
      } catch (err) {
        setRestoreStatusMsg(`Restore failed to parse JSON: ${String(err)}`);
      } finally {
        setIsRestoring(false);
        e.target.value = "";
      }
    };
    reader.readAsText(file);
  };

  // Developer Master Identity, Phone & Credentials State
  const [devConfig, setDevConfig] = useState<SystemDeveloperConfig>(() => getDeveloperConfig());
  const [devFullName, setDevFullName] = useState(devConfig.fullName || "Kevin Nyabuto");
  const [devPhone, setDevPhone] = useState(devConfig.phone || "0757478077");
  const [devEmail, setDevEmail] = useState(devConfig.email || "dongletechnologies@gmail.com");
  const [devEmployeeNo, setDevEmployeeNo] = useState(devConfig.employeeNo || "DEV001");
  const [devOrganization, setDevOrganization] = useState(devConfig.organization || "Dongle Technologies");
  const [devPin, setDevPin] = useState(devConfig.passwordHash || "1234");
  const [devFeedbackMsg, setDevFeedbackMsg] = useState<string | null>(null);

  const handleSaveDeveloperConfig = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const updated = saveDeveloperConfig({
      fullName: devFullName.trim(),
      phone: devPhone.trim(),
      email: devEmail.trim(),
      employeeNo: devEmployeeNo.trim(),
      organization: devOrganization.trim(),
      passwordHash: devPin.trim() || "1234"
    });
    setDevConfig(updated);
    setDevFeedbackMsg("Developer Master Contact & Phone permanently saved & synchronized across system!");
    props.onLogAction(
      "Developer Config Updated",
      `Updated Super Admin contact: Phone=${updated.phone}, Email=${updated.email}, FullName=${updated.fullName}`
    );
    setTimeout(() => setDevFeedbackMsg(null), 4000);
  };

  const handleToggleProfilePolicy = (key: keyof ProfileFieldEditPolicy) => {
    const updated = {
      ...profilePolicy,
      [key]: !profilePolicy[key]
    };
    setProfilePolicy(updated);
    ProfilePolicyService.savePolicy(updated, "Super Admin (Developer)");
    props.onLogAction(
      "Profile Policy Modified",
      `Profile field permission '${String(key)}' set to ${updated[key] ? "ALLOWED" : "LOCKED"}`
    );
    setPolicyFeedbackMsg(`Profile permission '${String(key)}' updated!`);
    setTimeout(() => setPolicyFeedbackMsg(""), 3000);
  };

  const handleToggleStudentLoginMethod = (key: keyof StudentLoginPolicy) => {
    if (key === "allowAdmissionNo") return; // Immutable
    const updated = {
      ...studentLoginPolicy,
      [key]: !studentLoginPolicy[key]
    };
    setStudentLoginPolicy(updated);
    StudentLoginPolicyService.savePolicy(updated, "Super Admin (Developer)");
    props.onLogAction(
      "Student Login Policy Modified",
      `Student login method '${String(key)}' set to ${updated[key] ? "ENABLED" : "DISABLED"}`
    );
    setPolicyFeedbackMsg(`Student login policy '${String(key)}' updated!`);
    setTimeout(() => setPolicyFeedbackMsg(""), 3000);
  };

  const handleToggleStaffLoginMethod = (key: keyof StaffLoginPolicy) => {
    if (key === "allowStaffId") return; // Immutable
    const updated = {
      ...staffLoginPolicy,
      [key]: !staffLoginPolicy[key]
    };
    setStaffLoginPolicy(updated);
    StaffLoginPolicyService.savePolicy(updated, "Super Admin (Developer)");
    props.onLogAction(
      "Staff Login Policy Modified",
      `Staff login method '${String(key)}' set to ${updated[key] ? "ENABLED" : "DISABLED"}`
    );
    setPolicyFeedbackMsg(`Staff login policy '${String(key)}' updated!`);
    setTimeout(() => setPolicyFeedbackMsg(""), 3000);
  };

  const handleResetAllLoginPolicies = () => {
    if (confirm("Reset Student and Staff portal login policies to STRICT defaults (Admission Number & Staff ID only)?")) {
      const defStudent = StudentLoginPolicyService.resetToDefaults("Super Admin (Developer)");
      setStudentLoginPolicy(defStudent);
      const defStaff = StaffLoginPolicyService.resetToDefaults("Super Admin (Developer)");
      setStaffLoginPolicy(defStaff);
      props.onLogAction("Login Policies Reset", "Student and Staff login policies reset to strict default enforcement.");
      setPolicyFeedbackMsg("Student & Staff login policies reset to strict defaults!");
      setTimeout(() => setPolicyFeedbackMsg(""), 3000);
    }
  };

  const categories = ["ALL", "Core Administration", "Academic Core & LMS", "Financials & Assets", "Student Services", "Welfare & Communication", "System Reports & Control"];

  const filteredModules = ALL_SYSTEM_MODULES.filter((m) => {
    const matchCat = selectedCategory === "ALL" || m.category === selectedCategory;
    const matchSearch = m.name.toLowerCase().includes(searchQuery.toLowerCase()) || m.id.toLowerCase().includes(searchQuery.toLowerCase()) || m.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchSearch;
  });

  const isModuleDisabled = (id: string, isSubmodule?: boolean) => {
    if (isSubmodule) {
      return (props.disabledSubmodules || []).includes(id);
    }
    return (props.disabledModules || []).includes(id);
  };

  const handleToggle = (m: ModuleDefinition) => {
    const currentlyDisabled = isModuleDisabled(m.id, m.isSubmodule);
    if (m.isSubmodule) {
      props.onToggleSubmodule(m.id, currentlyDisabled);
      props.onLogAction(
        `Developer Toggle Submodule`,
        `Submodule '${m.name}' (${m.id}) turned ${currentlyDisabled ? "ON" : "OFF"}`
      );
    } else {
      props.onToggleModule(m.id, currentlyDisabled);
      props.onLogAction(
        `Developer Toggle Module`,
        `Module '${m.name}' (${m.id}) turned ${currentlyDisabled ? "ON" : "OFF"}`
      );
    }
  };

  const handleEnableAll = () => {
    if (confirm("ENABLE ALL MODULES & SUBMODULES:\n\nAre you sure you want to turn ON all system modules and submodules?")) {
      ALL_SYSTEM_MODULES.forEach((m) => {
        if (m.isSubmodule) {
          props.onToggleSubmodule(m.id, true);
        } else {
          props.onToggleModule(m.id, true);
        }
      });
      props.onLogAction("Developer Master Enable", "Turned ON all modules and submodules across system.");
      alert("All system modules and submodules have been ENABLED!");
    }
  };

  const handleEmergencyLockdown = () => {
    if (confirm("EMERGENCY LOCKDOWN MODE:\n\nThis will temporarily DISABLE all non-core operational modules (Library, Transport, Hostel, Meals, Events, Communication) for non-super-admins.\n\nProceed?")) {
      const lockdownModules = ["library", "transport", "hostel", "meals", "events", "communication", "cbc_assessments", "asset_depreciation"];
      lockdownModules.forEach((id) => {
        const def = ALL_SYSTEM_MODULES.find((m) => m.id === id);
        if (def?.isSubmodule) {
          props.onToggleSubmodule(id, false);
        } else {
          props.onToggleModule(id, false);
        }
      });
      props.onLogAction("Emergency Lockdown Initiated", "Disabled non-core operational modules.");
      alert("Emergency Lockdown Mode Activated: Non-core modules have been disabled.");
    }
  };

  return (
    <div className="space-y-6 font-sans pb-12 animate-fadeIn">
      {/* Top Super Admin Header */}
      <div className="bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 rounded-3xl p-6 text-white shadow-2xl border border-indigo-800/60 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/40 flex items-center justify-center font-bold shrink-0 shadow-lg">
              <Cpu className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2.5 py-0.5 rounded-full">
                  System Developer Console
                </span>
                <span className="text-[10px] font-mono font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                  <span>Master Privileges Active</span>
                </span>
              </div>
              <h1 className="text-2xl font-black tracking-tight text-white">
                Feature Flags &amp; Module Controls
              </h1>
              <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
                Granular developer kill-switches to turn entire modules or submodules ON/OFF at will, enforce security locks, and manage global role permissions.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <button
              type="button"
              onClick={handleEnableAll}
              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-lg transition-all flex items-center gap-1.5 cursor-pointer border border-emerald-500/30"
            >
              <Power className="w-4 h-4" />
              <span>Enable All Modules</span>
            </button>
            <button
              type="button"
              onClick={handleEmergencyLockdown}
              className="px-4 py-2.5 bg-rose-600/90 hover:bg-rose-700 text-white font-extrabold text-xs rounded-xl shadow-lg transition-all flex items-center gap-1.5 cursor-pointer border border-rose-500/30"
            >
              <AlertOctagon className="w-4 h-4" />
              <span>Lockdown Mode</span>
            </button>
          </div>
        </div>

        {/* Quick Metrics Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-5 border-t border-indigo-900/60">
          <div className="bg-slate-900/60 p-3 rounded-xl border border-indigo-900/40">
            <span className="text-[10px] font-mono text-slate-400 uppercase font-bold block">Total System Modules</span>
            <strong className="text-lg font-black text-white font-mono">{ALL_SYSTEM_MODULES.length}</strong>
          </div>
          <div className="bg-slate-900/60 p-3 rounded-xl border border-indigo-900/40">
            <span className="text-[10px] font-mono text-slate-400 uppercase font-bold block">Active Modules</span>
            <strong className="text-lg font-black text-emerald-400 font-mono">
              {ALL_SYSTEM_MODULES.length - (props.disabledModules.length + props.disabledSubmodules.length)}
            </strong>
          </div>
          <div className="bg-slate-900/60 p-3 rounded-xl border border-indigo-900/40">
            <span className="text-[10px] font-mono text-slate-400 uppercase font-bold block">Disabled Modules</span>
            <strong className="text-lg font-black text-rose-400 font-mono">
              {props.disabledModules.length} Modules
            </strong>
          </div>
          <div className="bg-slate-900/60 p-3 rounded-xl border border-indigo-900/40">
            <span className="text-[10px] font-mono text-slate-400 uppercase font-bold block">Disabled Submodules</span>
            <strong className="text-lg font-black text-amber-400 font-mono">
              {props.disabledSubmodules.length} Submodules
            </strong>
          </div>
        </div>
      </div>

      {/* Controller Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() => setActiveTab("modules")}
          className={`px-4 py-2 rounded-xl font-black text-xs transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === "modules"
              ? "bg-indigo-900 text-white shadow-md"
              : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
          }`}
        >
          <Power className="w-4 h-4" />
          <span>Module &amp; Submodule Kill Switches</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("roles")}
          className={`px-4 py-2 rounded-xl font-black text-xs transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === "roles"
              ? "bg-indigo-900 text-white shadow-md"
              : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          <span>Role Permissions Matrix</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("locks")}
          className={`px-4 py-2 rounded-xl font-black text-xs transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === "locks"
              ? "bg-indigo-900 text-white shadow-md"
              : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
          }`}
        >
          <Lock className="w-4 h-4" />
          <span>Security &amp; Developer Locks</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("continuity")}
          className={`px-4 py-2 rounded-xl font-black text-xs transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === "continuity"
              ? "bg-indigo-900 text-white shadow-md"
              : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
          }`}
        >
          <Database className="w-4 h-4" />
          <span>Data Continuity &amp; Full Backup</span>
        </button>
      </div>

      {/* TAB 1: MODULE & SUBMODULE FEATURE FLAGS */}
      {activeTab === "modules" && (
        <div className="space-y-4">
          {/* Search & Category Filter Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Search modules or submodules by name, ID or description..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    selectedCategory === cat
                      ? "bg-indigo-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Module List Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredModules.map((m) => {
              const disabled = isModuleDisabled(m.id, m.isSubmodule);
              const customReason = props.moduleDisableReasons?.[m.id] || "";

              return (
                <div
                  key={m.id}
                  className={`p-5 rounded-2xl border transition-all ${
                    disabled
                      ? "bg-rose-50/60 border-rose-200/90 shadow-2xs"
                      : "bg-white border-slate-200 shadow-2xs hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-slate-100 px-2 py-0.5 rounded">
                          {m.category}
                        </span>
                        {m.isSubmodule && (
                          <span className="font-mono text-[10px] font-extrabold uppercase bg-amber-100 text-amber-800 border border-amber-300 px-2 py-0.5 rounded">
                            Submodule
                          </span>
                        )}
                        {disabled ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase text-rose-800 bg-rose-100 border border-rose-300 px-2 py-0.5 rounded-md">
                            <Lock className="w-3 h-3 text-rose-600" />
                            <span>Disabled by Dev</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase text-emerald-800 bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded-md">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            <span>Active</span>
                          </span>
                        )}
                      </div>
                      <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                        <span>{m.name}</span>
                        <code className="text-[10px] font-mono text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-100">
                          {m.id}
                        </code>
                      </h3>
                      <p className="text-xs text-slate-500 font-medium leading-relaxed">
                        {m.description}
                      </p>
                    </div>

                    {/* Master Switch Button */}
                    <button
                      type="button"
                      onClick={() => handleToggle(m)}
                      className={`w-14 h-8 rounded-full p-1 transition-colors cursor-pointer shrink-0 relative ${
                        disabled ? "bg-slate-300" : "bg-emerald-600"
                      }`}
                    >
                      <div
                        className={`w-6 h-6 rounded-full bg-white shadow-md transform transition-transform flex items-center justify-center ${
                          disabled ? "translate-x-0 text-slate-400" : "translate-x-6 text-emerald-600"
                        }`}
                      >
                        <Power className="w-3.5 h-3.5 font-black" />
                      </div>
                    </button>
                  </div>

                  {/* Disablement Reason Management */}
                  {disabled && (
                    <div className="mt-4 pt-3 border-t border-rose-200/80 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-rose-800 uppercase flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                          <span>Maintenance Notice Displayed to Users</span>
                        </span>
                        {editingReasonModule !== m.id && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingReasonModule(m.id);
                              setTempReason(customReason || "This module is temporarily turned off by System Developer for scheduled maintenance.");
                            }}
                            className="text-[10px] font-bold text-indigo-700 hover:underline cursor-pointer"
                          >
                            Edit Notice
                          </button>
                        )}
                      </div>

                      {editingReasonModule === m.id ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={tempReason}
                            onChange={(e) => setTempReason(e.target.value)}
                            className="w-full bg-white border border-rose-300 rounded-lg p-1.5 text-xs text-slate-900 outline-none focus:ring-2 focus:ring-rose-500"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (props.onUpdateDisableReason) {
                                props.onUpdateDisableReason(m.id, tempReason);
                              }
                              setEditingReasonModule(null);
                            }}
                            className="px-2.5 py-1.5 bg-indigo-900 text-white font-bold text-xs rounded-lg shrink-0 cursor-pointer"
                          >
                            Save
                          </button>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-700 font-mono italic bg-white p-2 rounded-lg border border-rose-200">
                          "{customReason || "This module is temporarily turned off by System Developer for scheduled maintenance."}"
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: ROLE PERMISSIONS MATRIX */}
      {activeTab === "roles" && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="p-5 bg-slate-50 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="font-extrabold text-sm text-slate-900">Role-Based Access Control (RBAC) Matrix</h3>
              <p className="text-xs text-slate-500">Super Admin developer privileges allow overriding module permissions across any system role.</p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (confirm("RESET ROLE PERMISSIONS TO FACTORY DEFAULTS?\n\nThis will restore default access rights across all 17 system roles.")) {
                  EastportCollegeDatabase.save("role_permissions" as any, null);
                  localStorage.removeItem("eastport_college_role_permissions");
                  alert("Role permissions matrix reset to factory defaults.");
                  window.location.reload();
                }
              }}
              className="px-3.5 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl font-bold text-xs transition-colors cursor-pointer shrink-0"
            >
              Reset to Defaults
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-slate-100 border-b border-slate-200 text-[10px] font-black text-slate-600 uppercase">
                <tr>
                  <th className="py-3 px-4 min-w-[200px]">Module Name</th>
                  {SYSTEM_ROLES.map((r) => (
                    <th key={r} className="py-3 px-2 text-center min-w-[110px] whitespace-nowrap">
                      {r}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-sans">
                {ALL_SYSTEM_MODULES.map((m) => {
                  const allowed = Array.isArray(props.rolePermissions?.[m.id]) ? props.rolePermissions[m.id] : [];

                  return (
                    <tr key={m.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-4 font-bold text-slate-900">
                        <div className="space-y-0.5">
                          <span className="block">{m.name}</span>
                          <span className="text-[10px] font-mono text-slate-400 block">{m.id}</span>
                        </div>
                      </td>

                      {SYSTEM_ROLES.map((r) => {
                        const isDirectorOrAdmin = r === "Principal / Director" || r === "School Admin";
                        const isDeveloperOnlyModule = (m.id === "developer_controls" && r !== "System Developer") || (m.id === "data_consistency" && isDirectorOrAdmin);
                        const isSystemDeveloperRole = r === "System Developer";
                        const isGranted = isSystemDeveloperRole ? true : (allowed.includes(r) && !isDeveloperOnlyModule);
                        const isDisabled = isSystemDeveloperRole || isDeveloperOnlyModule;

                        return (
                          <td key={r} className="py-3 px-2 text-center">
                            <input
                              type="checkbox"
                              disabled={isDisabled}
                              checked={isGranted}
                              title={
                                isSystemDeveloperRole
                                  ? "System Developer has master root access across all modules"
                                  : isDeveloperOnlyModule
                                  ? "Protected Module: Cannot be granted to this role"
                                  : `Toggle access for ${r}`
                              }
                              onChange={(e) => {
                                const newChecked = e.target.checked;
                                const currentList = props.rolePermissions[m.id] || [];
                                const updatedList = newChecked
                                  ? [...new Set([...currentList, r])]
                                  : currentList.filter((item) => item !== r);

                                const updatedMatrix = {
                                  ...props.rolePermissions,
                                  [m.id]: updatedList
                                };
                                props.onUpdateRolePermissions(updatedMatrix);
                              }}
                              className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                            />
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: SECURITY & DEVELOPER LOCKS */}
      {activeTab === "locks" && (
        <div className="space-y-6">
          {/* SECTION 0: DEVELOPER MASTER IDENTITY, PHONE & CREDENTIALS */}
          <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-6 border border-indigo-800/60 shadow-xl space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-indigo-800/60 pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-indigo-500/20 text-indigo-300 rounded-xl border border-indigo-400/30">
                    <Key className="w-5 h-5 text-indigo-400" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-base text-white flex items-center gap-2">
                      <span>Developer Master Credentials &amp; Contact Card</span>
                      <span className="text-[10px] font-mono uppercase px-2 py-0.5 bg-amber-400/20 text-amber-300 border border-amber-400/40 rounded-full">
                        PERMANENT STORAGE
                      </span>
                    </h3>
                    <p className="text-xs text-indigo-200/80">
                      Configure master developer mobile phone, email, and security PIN. All updates permanently stick to system storage and user accounts.
                    </p>
                  </div>
                </div>
              </div>
              {devFeedbackMsg && (
                <div className="bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-xs px-3.5 py-2 rounded-xl font-bold flex items-center gap-2 animate-in fade-in">
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>{devFeedbackMsg}</span>
                </div>
              )}
            </div>

            <form onSubmit={handleSaveDeveloperConfig} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="text-[11px] font-bold text-indigo-200 block mb-1">
                  Developer Full Name
                </label>
                <input
                  type="text"
                  value={devFullName}
                  onChange={(e) => setDevFullName(e.target.value)}
                  className="w-full bg-slate-800/90 border border-indigo-700/60 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none focus:ring-2 focus:ring-indigo-400"
                  placeholder="Kevin Nyabuto"
                  required
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-indigo-200 block mb-1">
                  Primary Mobile Phone (Kenyan Digits)
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 absolute left-3 top-2.5 text-indigo-400" />
                  <input
                    type="text"
                    value={devPhone}
                    onChange={(e) => setDevPhone(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-800/90 border border-indigo-700/60 rounded-xl text-xs font-bold text-white outline-none focus:ring-2 focus:ring-indigo-400 font-mono"
                    placeholder="0757478077"
                    required
                  />
                </div>
                <span className="text-[10px] text-indigo-300/70 mt-1 block">
                  Enables instant OTP &amp; direct password login via phone number.
                </span>
              </div>

              <div>
                <label className="text-[11px] font-bold text-indigo-200 block mb-1">
                  Developer Master Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3 top-2.5 text-indigo-400" />
                  <input
                    type="email"
                    value={devEmail}
                    onChange={(e) => setDevEmail(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-800/90 border border-indigo-700/60 rounded-xl text-xs font-bold text-white outline-none focus:ring-2 focus:ring-indigo-400"
                    placeholder="dongletechnologies@gmail.com"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-indigo-200 block mb-1">
                  Developer Staff / System ID
                </label>
                <input
                  type="text"
                  value={devEmployeeNo}
                  onChange={(e) => setDevEmployeeNo(e.target.value)}
                  className="w-full bg-slate-800/90 border border-indigo-700/60 rounded-xl px-3 py-2 text-xs font-mono font-bold text-white outline-none focus:ring-2 focus:ring-indigo-400"
                  placeholder="DEV001"
                  required
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-indigo-200 block mb-1">
                  Organization / Studio
                </label>
                <input
                  type="text"
                  value={devOrganization}
                  onChange={(e) => setDevOrganization(e.target.value)}
                  className="w-full bg-slate-800/90 border border-indigo-700/60 rounded-xl px-3 py-2 text-xs font-bold text-white outline-none focus:ring-2 focus:ring-indigo-400"
                  placeholder="Dongle Technologies"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-indigo-200 block mb-1">
                  Master Security PIN / Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-2.5 text-indigo-400" />
                  <input
                    type="text"
                    value={devPin}
                    onChange={(e) => setDevPin(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-800/90 border border-indigo-700/60 rounded-xl text-xs font-mono font-bold text-white outline-none focus:ring-2 focus:ring-indigo-400"
                    placeholder="1234"
                  />
                </div>
              </div>

              <div className="sm:col-span-2 lg:col-span-3 flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-indigo-800/60">
                <div className="text-[11px] text-indigo-300/80">
                  Last Synchronized: <span className="font-mono text-indigo-200 font-bold">{devConfig.lastUpdated || "System Active"}</span>
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-xs rounded-xl shadow-lg transition-all flex items-center gap-2 cursor-pointer border border-emerald-400/40"
                >
                  <Check className="w-4 h-4" />
                  <span>Save Developer Credentials &amp; Persist</span>
                </button>
              </div>
            </form>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6 shadow-2xs">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-200 pb-4">
              <div className="space-y-1">
                <h3 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
                  <Lock className="w-5 h-5 text-indigo-700" />
                  <span>Developer Security Locks &amp; System Protections</span>
                </h3>
                <p className="text-xs text-slate-500">
                  Enforce lockdown controls and configure profile field editing permissions for students, teachers, and parents.
                </p>
              </div>
              {policyFeedbackMsg && (
                <div className="bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 animate-in fade-in">
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{policyFeedbackMsg}</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* SECTION 1: GLOBAL SYSTEM ACCESS LOCKS */}
              <div className="space-y-4">
                <h4 className="font-extrabold text-xs text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-indigo-700" />
                  <span>Global System Access Locks</span>
                </h4>

              {/* Lock Simulated Switcher Toggle */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <h5 className="font-extrabold text-xs text-slate-900">Lock Header Role Switcher</h5>
                  <p className="text-[11px] text-slate-500 font-medium">
                    When locked, non-super-admins cannot switch simulated user roles in the top header bar.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => props.onToggleLockSwitcher(!props.lockSimulatedSwitcher)}
                  className={`px-4 py-2 rounded-xl font-black text-xs transition-colors cursor-pointer flex items-center gap-1.5 shrink-0 ${
                    props.lockSimulatedSwitcher
                      ? "bg-rose-600 text-white shadow-xs"
                      : "bg-emerald-600 text-white shadow-xs"
                  }`}
                >
                  {props.lockSimulatedSwitcher ? (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      <span>LOCKED</span>
                    </>
                  ) : (
                    <>
                      <Unlock className="w-3.5 h-3.5" />
                      <span>UNLOCKED</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* SECTION 2: STUDENT PROFILE FIELD EDITING PERMISSIONS */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-extrabold text-xs text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-indigo-700" />
                  <span>Student Profile Field Permissions</span>
                </h4>
                <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                  Active Security Policy
                </span>
              </div>

              {/* 1. Student Phone Number Edit Lock */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <Smartphone className="w-3.5 h-3.5 text-slate-600" />
                    <h5 className="font-extrabold text-xs text-slate-900">Student Phone Number Editing (OTP Fast Login)</h5>
                  </div>
                  <p className="text-[11px] text-slate-500 font-medium">
                    {profilePolicy.allowStudentPhoneEdit
                      ? "ALLOWED: Students can edit their own phone numbers for SMS OTP verification in their portal profile."
                      : "LOCKED: Students CANNOT edit their phone number. Only Administrators & Registrars can update OTP phone numbers."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleProfilePolicy("allowStudentPhoneEdit")}
                  className={`px-4 py-2 rounded-xl font-black text-xs transition-colors cursor-pointer flex items-center gap-1.5 shrink-0 ${
                    profilePolicy.allowStudentPhoneEdit
                      ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
                      : "bg-rose-600 hover:bg-rose-700 text-white shadow-xs"
                  }`}
                >
                  {profilePolicy.allowStudentPhoneEdit ? (
                    <>
                      <Unlock className="w-3.5 h-3.5" />
                      <span>ALLOWED</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      <span>LOCKED</span>
                    </>
                  )}
                </button>
              </div>

              {/* 2. Student Legal Name Edit Lock */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-slate-600" />
                    <h5 className="font-extrabold text-xs text-slate-900">Student Full Legal Name Editing</h5>
                  </div>
                  <p className="text-[11px] text-slate-500 font-medium">
                    {profilePolicy.allowStudentNameEdit
                      ? "ALLOWED: Students can rename themselves in portal."
                      : "LOCKED (Recommended): Student names are immutable and protected by Academic Registry."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleProfilePolicy("allowStudentNameEdit")}
                  className={`px-4 py-2 rounded-xl font-black text-xs transition-colors cursor-pointer flex items-center gap-1.5 shrink-0 ${
                    profilePolicy.allowStudentNameEdit
                      ? "bg-amber-600 hover:bg-amber-700 text-white"
                      : "bg-rose-600 hover:bg-rose-700 text-white"
                  }`}
                >
                  {profilePolicy.allowStudentNameEdit ? (
                    <>
                      <Unlock className="w-3.5 h-3.5" />
                      <span>ALLOWED</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      <span>LOCKED</span>
                    </>
                  )}
                </button>
              </div>

              {/* 3. Student Emergency Contact Editing */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <h5 className="font-extrabold text-xs text-slate-900">Student Emergency Contact Editing</h5>
                  <p className="text-[11px] text-slate-500 font-medium">
                    Permit students to update emergency contact details and wellbeing notes in profile.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleProfilePolicy("allowStudentEmergencyContactEdit")}
                  className={`px-4 py-2 rounded-xl font-black text-xs transition-colors cursor-pointer flex items-center gap-1.5 shrink-0 ${
                    profilePolicy.allowStudentEmergencyContactEdit
                      ? "bg-emerald-600 text-white"
                      : "bg-rose-600 text-white"
                  }`}
                >
                  {profilePolicy.allowStudentEmergencyContactEdit ? (
                    <>
                      <Unlock className="w-3.5 h-3.5" />
                      <span>ALLOWED</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      <span>LOCKED</span>
                    </>
                  )}
                </button>
              </div>

              {/* 4. Student National ID / UPI Editing */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <h5 className="font-extrabold text-xs text-slate-900">Student National ID / NEMIS / UPI Editing</h5>
                  <p className="text-[11px] text-slate-500 font-medium">
                    {profilePolicy.allowStudentNationalIdEdit
                      ? "ALLOWED: Students can update their National ID or NEMIS number in their profile."
                      : "LOCKED: Students cannot edit National ID unless empty. Managed by Academic Registry."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleProfilePolicy("allowStudentNationalIdEdit")}
                  className={`px-4 py-2 rounded-xl font-black text-xs transition-colors cursor-pointer flex items-center gap-1.5 shrink-0 ${
                    profilePolicy.allowStudentNationalIdEdit
                      ? "bg-emerald-600 text-white"
                      : "bg-rose-600 text-white"
                  }`}
                >
                  {profilePolicy.allowStudentNationalIdEdit ? (
                    <>
                      <Unlock className="w-3.5 h-3.5" />
                      <span>ALLOWED</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      <span>LOCKED</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* SECTION 3: STAFF & FACULTY PROFILE EDITING PERMISSIONS */}
            <div className="space-y-4 lg:col-span-2">
              <h4 className="font-extrabold text-xs text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Users className="w-4 h-4 text-indigo-700" />
                <span>Staff, Faculty &amp; Guardian Profile Field Permissions</span>
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Staff Phone Number */}
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-4">
                  <div className="space-y-0.5">
                    <h5 className="font-extrabold text-xs text-slate-900">Staff Mobile Phone Editing</h5>
                    <p className="text-[11px] text-slate-500 font-medium">
                      Allow teachers & staff to update their contact numbers for SMS alerts & OTP.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleProfilePolicy("allowStaffPhoneEdit")}
                    className={`px-4 py-2 rounded-xl font-black text-xs transition-colors cursor-pointer flex items-center gap-1.5 shrink-0 ${
                      profilePolicy.allowStaffPhoneEdit
                        ? "bg-emerald-600 text-white"
                        : "bg-rose-600 text-white"
                    }`}
                  >
                    {profilePolicy.allowStaffPhoneEdit ? (
                      <>
                        <Unlock className="w-3.5 h-3.5" />
                        <span>ALLOWED</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        <span>LOCKED</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Parent Phone Number */}
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-4">
                  <div className="space-y-0.5">
                    <h5 className="font-extrabold text-xs text-slate-900">Parent / Guardian Phone Editing</h5>
                    <p className="text-[11px] text-slate-500 font-medium">
                      Allow parents to update their registered contact numbers in the parent portal.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleProfilePolicy("allowParentPhoneEdit")}
                    className={`px-4 py-2 rounded-xl font-black text-xs transition-colors cursor-pointer flex items-center gap-1.5 shrink-0 ${
                      profilePolicy.allowParentPhoneEdit
                        ? "bg-emerald-600 text-white"
                        : "bg-rose-600 text-white"
                    }`}
                  >
                    {profilePolicy.allowParentPhoneEdit ? (
                      <>
                        <Unlock className="w-3.5 h-3.5" />
                        <span>ALLOWED</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        <span>LOCKED</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* SECTION 4: AUTHENTICATION & LOGIN METHODS GOVERNANCE (STUDENTS & STAFF) */}
            <div className="space-y-6 lg:col-span-2 pt-2 border-t border-slate-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <h4 className="font-extrabold text-xs text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <Key className="w-4 h-4 text-indigo-700" />
                    <span>Portal Authentication &amp; Login Methods Governance</span>
                  </h4>
                  <p className="text-[11px] text-slate-500 font-medium">
                    Configure permitted authentication identifiers for student and staff accounts. Super Admin (Developer) retains unrestricted multi-identifier access.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleResetAllLoginPolicies}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold transition-colors cursor-pointer self-start sm:self-auto shadow-2xs"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                  <span>Reset All to Strict Defaults</span>
                </button>
              </div>

              {/* Super Admin Unrestricted Privilege Banner */}
              <div className="p-3.5 rounded-xl bg-gradient-to-r from-rose-50 to-pink-50 border border-rose-200 flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <div className="p-1.5 bg-rose-500/10 text-rose-700 rounded-lg border border-rose-300/60 mt-0.5">
                    <ShieldAlert className="w-4 h-4 text-rose-600" />
                  </div>
                  <div>
                    <span className="text-xs font-black text-rose-950 block">
                      System Developer Multi-Identifier Exemption
                    </span>
                    <p className="text-[11px] text-rose-900/80 leading-relaxed font-medium mt-0.5">
                      The System Developer is the <strong>only role</strong> authorized to sign in using any of the 3 identifiers: <strong>Assigned ID</strong> (e.g. <code>{devConfig.id || "DEV001"}</code> / <code>usr-superadmin</code>), <strong>Mobile Phone Number</strong> (e.g. <code>{devConfig.phone || "0757478077"}</code>), or <strong>Email Address</strong> (e.g. <code>{devConfig.email || "dongletechnologies@gmail.com"}</code>).
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-black uppercase px-2 py-0.5 bg-rose-200 text-rose-900 rounded-full border border-rose-300 shrink-0">
                  UNRESTRICTED
                </span>
              </div>

              {/* 1. Student Login Policy Matrix */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h5 className="font-extrabold text-xs text-indigo-900 uppercase tracking-wider flex items-center gap-1.5">
                    <GraduationCap className="w-4 h-4 text-indigo-700" />
                    <span>Student Portal Login Governance</span>
                  </h5>
                  <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-full">
                    Students: Strictly ADM No by Default
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* Method 1: Admission Number (Mandatory) */}
                  <div className="p-4 rounded-xl border border-indigo-200 bg-indigo-50/60 flex flex-col justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 font-bold text-xs text-indigo-900">
                          <GraduationCap className="w-4 h-4 text-indigo-700" />
                          <span>Admission Number (ADM No)</span>
                        </div>
                        <span className="text-[10px] font-black uppercase px-2 py-0.5 bg-indigo-200 text-indigo-900 rounded-full">
                          MANDATORY
                        </span>
                      </div>
                      <p className="text-[11px] text-indigo-800/80 leading-relaxed font-medium">
                        Core student identifier (e.g. <code>EITC/CG/001/025</code>). Permanent, immutable, and strictly required for student portal authentication.
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-indigo-200/60">
                      <span className="text-[11px] font-extrabold text-indigo-950">Active Status</span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-black text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                        <Check className="w-3 h-3" /> ENFORCED
                      </span>
                    </div>
                  </div>

                  {/* Method 2: Mobile Phone Number for Students */}
                  <div className={`p-4 rounded-xl border flex flex-col justify-between gap-3 transition-colors ${
                    studentLoginPolicy.allowPhoneNumber ? "border-emerald-200 bg-emerald-50/50" : "border-slate-200 bg-slate-50"
                  }`}>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 font-bold text-xs text-slate-900">
                          <Phone className="w-4 h-4 text-slate-700" />
                          <span>Student Mobile Phone</span>
                        </div>
                        <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                          studentLoginPolicy.allowPhoneNumber ? "bg-emerald-200 text-emerald-900" : "bg-rose-100 text-rose-800"
                        }`}>
                          {studentLoginPolicy.allowPhoneNumber ? "ENABLED" : "DISABLED"}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 leading-relaxed font-medium">
                        Allow learners to log in using their registered mobile phone number. When disabled, student phone login attempts are blocked.
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                      <span className="text-[11px] font-bold text-slate-700">Future Access Toggle</span>
                      <button
                        type="button"
                        onClick={() => handleToggleStudentLoginMethod("allowPhoneNumber")}
                        className={`px-3 py-1.5 rounded-lg text-xs font-black transition-colors cursor-pointer flex items-center gap-1.5 ${
                          studentLoginPolicy.allowPhoneNumber
                            ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
                            : "bg-slate-700 hover:bg-slate-800 text-white"
                        }`}
                      >
                        {studentLoginPolicy.allowPhoneNumber ? (
                          <>
                            <Unlock className="w-3.5 h-3.5" />
                            <span>ENABLED</span>
                          </>
                        ) : (
                          <>
                            <Lock className="w-3.5 h-3.5" />
                            <span>DISABLED</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Method 3: Email Address for Students */}
                  <div className={`p-4 rounded-xl border flex flex-col justify-between gap-3 transition-colors ${
                    studentLoginPolicy.allowEmail ? "border-emerald-200 bg-emerald-50/50" : "border-slate-200 bg-slate-50"
                  }`}>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 font-bold text-xs text-slate-900">
                          <Mail className="w-4 h-4 text-slate-700" />
                          <span>Student Email Address</span>
                        </div>
                        <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                          studentLoginPolicy.allowEmail ? "bg-emerald-200 text-emerald-900" : "bg-rose-100 text-rose-800"
                        }`}>
                          {studentLoginPolicy.allowEmail ? "ENABLED" : "DISABLED"}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 leading-relaxed font-medium">
                        Allow learners to log in using their personal or institutional email. When disabled, student email logins are blocked.
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                      <span className="text-[11px] font-bold text-slate-700">Future Access Toggle</span>
                      <button
                        type="button"
                        onClick={() => handleToggleStudentLoginMethod("allowEmail")}
                        className={`px-3 py-1.5 rounded-lg text-xs font-black transition-colors cursor-pointer flex items-center gap-1.5 ${
                          studentLoginPolicy.allowEmail
                            ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
                            : "bg-slate-700 hover:bg-slate-800 text-white"
                        }`}
                      >
                        {studentLoginPolicy.allowEmail ? (
                          <>
                            <Unlock className="w-3.5 h-3.5" />
                            <span>ENABLED</span>
                          </>
                        ) : (
                          <>
                            <Lock className="w-3.5 h-3.5" />
                            <span>DISABLED</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Method 4: Subsequent Student Login SMS OTP */}
                  <div className={`p-4 rounded-xl border flex flex-col justify-between gap-3 transition-colors ${
                    studentLoginPolicy.requireSubsequentLoginOtp ? "border-amber-300 bg-amber-50/60" : "border-slate-200 bg-slate-50"
                  }`}>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 font-bold text-xs text-slate-900">
                          <ShieldAlert className="w-4 h-4 text-amber-600" />
                          <span>Subsequent Login SMS OTP</span>
                        </div>
                        <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                          studentLoginPolicy.requireSubsequentLoginOtp ? "bg-amber-200 text-amber-900 border border-amber-300" : "bg-slate-200 text-slate-700"
                        }`}>
                          {studentLoginPolicy.requireSubsequentLoginOtp ? "FORCE OTP (ON)" : "PASSWORD ONLY (OFF)"}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 leading-relaxed font-medium">
                        When OFF (default), returning students sign in with Admission No &amp; custom password without forced OTP. When ON, every subsequent login requires SMS OTP verification.
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                      <span className="text-[11px] font-bold text-slate-700">Student 2FA Switch</span>
                      <button
                        type="button"
                        onClick={() => handleToggleStudentLoginMethod("requireSubsequentLoginOtp")}
                        className={`px-3 py-1.5 rounded-lg text-xs font-black transition-colors cursor-pointer flex items-center gap-1.5 ${
                          studentLoginPolicy.requireSubsequentLoginOtp
                            ? "bg-amber-600 hover:bg-amber-700 text-white shadow-xs"
                            : "bg-slate-700 hover:bg-slate-800 text-white"
                        }`}
                      >
                        {studentLoginPolicy.requireSubsequentLoginOtp ? (
                          <>
                            <Unlock className="w-3.5 h-3.5" />
                            <span>SWITCH OFF</span>
                          </>
                        ) : (
                          <>
                            <Lock className="w-3.5 h-3.5" />
                            <span>SWITCH ON</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. Staff Login Policy Matrix */}
              <div className="space-y-3 pt-3 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <h5 className="font-extrabold text-xs text-sky-900 uppercase tracking-wider flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-sky-700" />
                    <span>Staff &amp; Faculty Portal Login Governance</span>
                  </h5>
                  <span className="text-[10px] font-bold text-sky-700 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-full">
                    Staff: Strictly Staff ID by Default
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* Method 1: Staff ID / Employee No (Mandatory) */}
                  <div className="p-4 rounded-xl border border-sky-200 bg-sky-50/60 flex flex-col justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 font-bold text-xs text-sky-900">
                          <Users className="w-4 h-4 text-sky-700" />
                          <span>Staff ID / Employee No</span>
                        </div>
                        <span className="text-[10px] font-black uppercase px-2 py-0.5 bg-sky-200 text-sky-900 rounded-full">
                          MANDATORY
                        </span>
                      </div>
                      <p className="text-[11px] text-sky-800/80 leading-relaxed font-medium">
                        Official staff identifier (e.g. <code>EITC/001/ST/025</code> or <code>EMP001</code>). Strictly required for regular teaching and administrative staff logins.
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-sky-200/60">
                      <span className="text-[11px] font-extrabold text-sky-950">Active Status</span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-black text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                        <Check className="w-3 h-3" /> ENFORCED
                      </span>
                    </div>
                  </div>

                  {/* Method 2: Mobile Phone Number for Staff */}
                  <div className={`p-4 rounded-xl border flex flex-col justify-between gap-3 transition-colors ${
                    staffLoginPolicy.allowPhoneNumber ? "border-emerald-200 bg-emerald-50/50" : "border-slate-200 bg-slate-50"
                  }`}>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 font-bold text-xs text-slate-900">
                          <Phone className="w-4 h-4 text-slate-700" />
                          <span>Staff Mobile Phone</span>
                        </div>
                        <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                          staffLoginPolicy.allowPhoneNumber ? "bg-emerald-200 text-emerald-900" : "bg-rose-100 text-rose-800"
                        }`}>
                          {staffLoginPolicy.allowPhoneNumber ? "ENABLED" : "DISABLED"}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 leading-relaxed font-medium">
                        Allow regular staff to sign in using their registered mobile phone number. When disabled, staff phone login attempts are blocked.
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                      <span className="text-[11px] font-bold text-slate-700">Future Access Toggle</span>
                      <button
                        type="button"
                        onClick={() => handleToggleStaffLoginMethod("allowPhoneNumber")}
                        className={`px-3 py-1.5 rounded-lg text-xs font-black transition-colors cursor-pointer flex items-center gap-1.5 ${
                          staffLoginPolicy.allowPhoneNumber
                            ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
                            : "bg-slate-700 hover:bg-slate-800 text-white"
                        }`}
                      >
                        {staffLoginPolicy.allowPhoneNumber ? (
                          <>
                            <Unlock className="w-3.5 h-3.5" />
                            <span>ENABLED</span>
                          </>
                        ) : (
                          <>
                            <Lock className="w-3.5 h-3.5" />
                            <span>DISABLED</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Method 3: Email Address for Staff */}
                  <div className={`p-4 rounded-xl border flex flex-col justify-between gap-3 transition-colors ${
                    staffLoginPolicy.allowEmail ? "border-emerald-200 bg-emerald-50/50" : "border-slate-200 bg-slate-50"
                  }`}>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 font-bold text-xs text-slate-900">
                          <Mail className="w-4 h-4 text-slate-700" />
                          <span>Staff Email Address</span>
                        </div>
                        <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                          staffLoginPolicy.allowEmail ? "bg-emerald-200 text-emerald-900" : "bg-rose-100 text-rose-800"
                        }`}>
                          {staffLoginPolicy.allowEmail ? "ENABLED" : "DISABLED"}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 leading-relaxed font-medium">
                        Allow regular staff to sign in using their institutional or personal email. When disabled, staff email logins are blocked.
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                      <span className="text-[11px] font-bold text-slate-700">Future Access Toggle</span>
                      <button
                        type="button"
                        onClick={() => handleToggleStaffLoginMethod("allowEmail")}
                        className={`px-3 py-1.5 rounded-lg text-xs font-black transition-colors cursor-pointer flex items-center gap-1.5 ${
                          staffLoginPolicy.allowEmail
                            ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
                            : "bg-slate-700 hover:bg-slate-800 text-white"
                        }`}
                      >
                        {staffLoginPolicy.allowEmail ? (
                          <>
                            <Unlock className="w-3.5 h-3.5" />
                            <span>ENABLED</span>
                          </>
                        ) : (
                          <>
                            <Lock className="w-3.5 h-3.5" />
                            <span>DISABLED</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Method 4: Super Administrator OTP Exemption */}
                  <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/60 flex flex-col justify-between gap-3 transition-colors">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 font-bold text-xs text-slate-900">
                          <ShieldCheck className="w-4 h-4 text-amber-600" />
                          <span>Super Admin OTP Exemption</span>
                        </div>
                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-200 text-amber-900 border border-amber-300">
                          EXEMPTED (ACTIVE)
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 leading-relaxed font-medium">
                        Super Administrator accounts are exempted from forced SMS OTP on login, ensuring rapid high-availability access. All other staff roles remain strictly 2FA enforced.
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-amber-200/60">
                      <span className="text-[11px] font-bold text-amber-900">Security Clearance</span>
                      <span className="text-[11px] font-mono font-extrabold text-amber-800 bg-amber-100 px-2 py-0.5 rounded border border-amber-300">
                        MASTER PRIVILEGE
                      </span>
                    </div>
                  </div>

                  {/* Provision 5: Universal User Portal Gateway (Top 3 Admin Provision) */}
                  <div className="p-4 rounded-xl border border-indigo-200 bg-indigo-50/60 flex flex-col justify-between gap-3 transition-colors md:col-span-2">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 font-bold text-xs text-indigo-950">
                          <ShieldCheck className="w-4 h-4 text-indigo-600" />
                          <span>Universal Specific User Portal Gateway (Top 3 Admin Master Provision)</span>
                        </div>
                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-indigo-200 text-indigo-900 border border-indigo-300">
                          SOVEREIGN LIVE VIEWPORT
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 leading-relaxed font-medium">
                        Directly access and live-operate any student's or staff member's live, full portal (not a simulation) by selecting or entering their Admission Number or Staff ID. Inspect and manage their authentic fee balances, transcript grades, attendance sheets, and departmental tools with an instant-return top console banner.
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-indigo-200/60">
                      <span className="text-[11px] font-bold text-indigo-950">Authorized: Top 3 System Administrators</span>
                      <button
                        type="button"
                        onClick={() => {
                          window.dispatchEvent(new CustomEvent("open_direct_user_portal_gateway"));
                        }}
                        className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-xs shadow-sm transition-all cursor-pointer flex items-center gap-1.5 active:scale-95"
                      >
                        <Users className="w-3.5 h-3.5" />
                        <span>Launch User Portal Gateway →</span>
                      </button>
                    </div>
                  </div>

                  {/* Provision 6: ERP Multi-Device Screen Viewport Simulator */}
                  <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/60 flex flex-col justify-between gap-3 transition-colors md:col-span-2">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 font-bold text-xs text-emerald-950">
                          <Monitor className="w-4 h-4 text-emerald-600" />
                          <span>ERP Multi-Device Screen Viewport Simulator</span>
                        </div>
                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-200 text-emerald-900 border border-emerald-300">
                          MULTI-DEVICE TEST BED
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 leading-relaxed font-medium">
                        Simulate, test, and inspect the entire live ERP application across Mobile (375px), Tablet / iPad (768px), Laptop (1280px), and Desktop Widescreen (1440px) viewports with genuine hardware bezels, orientation rotation, and live reactive database state.
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-emerald-200/60">
                      <span className="text-[11px] font-bold text-emerald-950">Available to: All Administrators & Developers</span>
                      <button
                        type="button"
                        onClick={() => {
                          window.dispatchEvent(new CustomEvent("open_erp_screen_view_modal"));
                        }}
                        className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs shadow-sm transition-all cursor-pointer flex items-center gap-1.5 active:scale-95"
                      >
                        <Smartphone className="w-3.5 h-3.5" />
                        <span>Launch Screen View Simulator →</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      )}

      {/* TAB 4: DATA CONTINUITY, BACKUPS & SCALABILITY */}
      {activeTab === "continuity" && (
        <div className="space-y-6 animate-fadeIn">
          {/* Main Hero Card */}
          <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-950 rounded-2xl p-6 text-white border border-indigo-800/50 shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold uppercase tracking-wider border border-emerald-500/40 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Non-Destructive Continuous Scalability</span>
                  </span>
                  <span className="text-xs text-indigo-300 font-mono">v2.4.0 Additive Engine</span>
                </div>
                <h3 className="text-xl md:text-2xl font-black text-white">
                  Database Continuity, Hot Snapshots &amp; System Backup
                </h3>
                <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
                  Safely expand the system with new modules, submodules, features, or action buttons in the future without modifying or overwriting existing database collections. Export instant JSON snapshots or restore historical state seamlessly.
                </p>
              </div>

              <div className="flex items-center gap-3 flex-wrap shrink-0">
                <button
                  type="button"
                  onClick={handleExportFullBackup}
                  disabled={isExportingBackup}
                  className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-lg transition-all flex items-center gap-2 cursor-pointer border border-emerald-500/40 disabled:opacity-50"
                >
                  <Download className={`w-4 h-4 ${isExportingBackup ? "animate-bounce" : ""}`} />
                  <span>{isExportingBackup ? "Exporting Backup..." : "Download Full JSON Backup"}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCreateHotSnapshot}
                  className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs shadow-lg transition-all flex items-center gap-2 cursor-pointer border border-indigo-500/40"
                >
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  <span>Create Live Hot Snapshot</span>
                </button>
              </div>
            </div>

            {/* Status Notifications */}
            {backupExportMsg && (
              <div className="mt-4 p-3 bg-emerald-950/80 border border-emerald-700/60 rounded-xl text-xs text-emerald-200 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{backupExportMsg}</span>
              </div>
            )}
            {snapshotMsg && (
              <div className="mt-4 p-3 bg-indigo-950/80 border border-indigo-700/60 rounded-xl text-xs text-indigo-200 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                <span>{snapshotMsg}</span>
              </div>
            )}
            {restoreStatusMsg && (
              <div className={`mt-4 p-3 rounded-xl text-xs flex items-center gap-2 ${
                restoreStatusMsg.includes("failed") 
                  ? "bg-rose-950/80 border border-rose-700/60 text-rose-200" 
                  : "bg-emerald-950/80 border border-emerald-700/60 text-emerald-200"
              }`}>
                {restoreStatusMsg.includes("failed") ? (
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                )}
                <span>{restoreStatusMsg}</span>
              </div>
            )}
          </div>

          {/* Backup Restore & Architecture Blueprint Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Card 1: Restore Database from File */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center font-bold">
                  <Upload className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-black text-slate-900">
                    Restore Database from JSON Backup File
                  </h4>
                  <p className="text-xs text-slate-500">
                    Upload an official <code>eastport_college_full_backup_*.json</code> file to restore data.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border-2 border-dashed border-slate-200 hover:border-indigo-400 transition-colors text-center space-y-3">
                <FileText className="w-8 h-8 text-slate-400 mx-auto" />
                <div className="space-y-1">
                  <p className="text-xs font-bold text-slate-700">Select Backup Package to Upload</p>
                  <p className="text-[11px] text-slate-500">Supported format: JSON (*.json)</p>
                </div>
                <label className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-900 hover:bg-indigo-950 text-white rounded-xl text-xs font-bold cursor-pointer transition shadow-xs">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Choose JSON Backup File</span>
                  <input
                    type="file"
                    accept=".json,application/json"
                    onChange={handleFileRestoreUpload}
                    disabled={isRestoring}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="text-[11px] text-slate-500 bg-amber-50/70 border border-amber-200 p-3 rounded-xl flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Safety Protocol:</strong> Restoring safely merges and replaces collections found in the file while preserving all other untouched modules. Historical audit logs will automatically register this restore operation.
                </span>
              </div>
            </div>

            {/* Card 2: Continuous Scalability Blueprint */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center font-bold">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-black text-slate-900">
                    Future-Proof Modular Scalability Architecture
                  </h4>
                  <p className="text-xs text-slate-500">
                    Guaranteed data safety for future buttons, submodules &amp; feature additions.
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 text-xs text-slate-600">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-slate-900 block font-bold">1. Additive Schemas Only</strong>
                    New properties and attributes use fallback defaults (e.g. <code>item.newField ?? default</code>), ensuring existing records are never invalidated or corrupted.
                  </div>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-slate-900 block font-bold">2. Decoupled Collection Keys</strong>
                    Each module stores records in isolated storage keys (<code>eitc_v24_students</code>, <code>eitc_v24_fee_bills</code>, etc.). Adding a new module simply creates a new isolated key.
                  </div>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-slate-900 block font-bold">3. Controller-Based Dynamic UI Routing</strong>
                    New buttons or submodules can be registered in <code>ALL_SYSTEM_MODULES</code> and rendered in <code>ModuleViewsController.tsx</code> without modifying live operational data.
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Database Health & Collections Audit Table */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Database className="w-5 h-5 text-indigo-700" />
                <h4 className="text-sm font-black text-slate-900">
                  Live Institutional Database Collections Roster (33+ Tables)
                </h4>
              </div>
              <span className="text-xs font-bold text-slate-500 font-mono">
                Prefix: eitc_v24_*
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {[
                { name: "students", label: "Students Registry" },
                { name: "user_accounts", label: "User Accounts" },
                { name: "staff", label: "Staff Roster" },
                { name: "parents", label: "Parents Directory" },
                { name: "classes", label: "Class Streams" },
                { name: "courses", label: "Courses / Programs" },
                { name: "course_units", label: "Curriculum Units" },
                { name: "fee_bills", label: "Fee Invoices" },
                { name: "fee_receipts", label: "Fee Receipts" },
                { name: "exams", label: "Exams Registry" },
                { name: "marks", label: "Student Marks" },
                { name: "attendance_records", label: "Attendance Records" },
                { name: "timetables", label: "Master Timetables" },
                { name: "visitor_log", label: "Gate Visitors" },
                { name: "reception_calls", label: "Reception Calls" },
                { name: "requisitions", label: "Requisitions" },
                { name: "lpos", label: "LPOs & Purchase Orders" },
                { name: "inventory_items", label: "Stores & Assets" },
                { name: "system_audit_trail", label: "Audit Trails" },
                { name: "hostel_rooms", label: "Hostel Rooms" },
                { name: "transport_routes", label: "Transport Routes" },
                { name: "health_visits", label: "Infirmary Visits" },
                { name: "discipline_records", label: "Discipline Logs" },
                { name: "library_books", label: "Library Catalog" }
              ].map((col) => {
                let count = 0;
                try {
                  const data = EastportCollegeDatabase.get<any[]>(col.name);
                  count = Array.isArray(data) ? data.length : (data ? 1 : 0);
                } catch {
                  count = 0;
                }
                return (
                  <div key={col.name} className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 flex flex-col justify-between">
                    <span className="text-[10px] font-mono font-bold text-slate-500 uppercase truncate">
                      {col.name}
                    </span>
                    <div className="mt-1">
                      <div className="text-sm font-black text-slate-900">{col.label}</div>
                      <div className="text-xs font-mono font-extrabold text-indigo-600 mt-0.5">
                        {count} records
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function updatedMatrixList(list: string[]): string[] {
  return [...new Set(list)];
}
