/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import {
  LayoutDashboard,
  UserPlus,
  Users,
  Heart,
  Briefcase,
  UserCheck,
  BookOpen,
  CalendarClock,
  CheckSquare,
  Fingerprint,
  IdCard,
  Award,
  CreditCard,
  MessageSquare,
  Book,
  Package,
  Bus,
  Bed,
  AlertTriangle,
  HeartPulse,
  Utensils,
  FolderOpen,
  BarChart3,
  Shield,
  Settings,
  ChevronDown,
  ChevronRight,
  Search,
  Building,
  GraduationCap,
  Sparkles,
  Calendar,
  ClipboardList,
  Truck,
  PhoneCall,
  X,
  LogOut,
  FileSpreadsheet,
  Wrench,
  ShieldCheck,
  Smartphone,
  Lock,
  Camera,
  Globe
} from "lucide-react";
import EastportLogo from "./EastportLogo";
import { EastportCollegeDatabase } from "../db";
import { getProfilePhotoUrl } from "../lib/avatarUtils";
import { formatDualRoleTitle } from "../lib/roleCapabilities";
import { UserRole } from "../types";
import { canAccessFinance, isSystemDeveloperOnly, isTopSystemAdmin } from "../lib/accessControl";
import { buildPortalDirectoryAccounts } from "../utils/userPortalDirectory";

interface SidebarProps {
  currentTab: string;
  activeSubTab?: string;
  onTabChange: (tab: string) => void;
  onSubTabChange?: (tabId: string, subTabKey: string) => void;
  role: string;
  rolePermissions?: Record<string, string[]>;
  disabledModules?: string[];
  mobileOpen?: boolean;
  onMobileClose?: () => void;
  schoolName?: string;
  onLogout?: () => void;
  userName?: string;
  userCode?: string;
  userTitle?: string;
  userPhotoUrl?: string;
  onOpenProfile?: () => void;
}

export interface SidebarSubItem {
  key: string;
  label: string;
  count?: number;
}

export interface ModuleItem {
  id: string;
  name: string;
  icon?: React.ComponentType<any> | null;
  rolesAllowed: string[];
}

export interface ModuleGroup {
  name: string;
  modules: ModuleItem[];
}

export default function Sidebar({
  currentTab,
  activeSubTab,
  onTabChange,
  onSubTabChange,
  role,
  rolePermissions,
  disabledModules = [],
  mobileOpen,
  onMobileClose,
  schoolName,
  onLogout,
  userName,
  userCode,
  userTitle,
  userPhotoUrl,
  onOpenProfile
}: SidebarProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [liveDataTick, setLiveDataTick] = useState(0);
  const [expandedDropdowns, setExpandedDropdowns] = useState<Record<string, boolean>>({
    user_portal_gateway: true,
  });
  const [collapsedGroups, setCollapsedGroups] = useState<{ [key: string]: boolean }>({
    "Academic Core": false,
    "Core Admin": false,
    "Financials & Assets": false,
    "Student Services": false,
    "Welfare & Comms": false,
    "System": false
  });

  useEffect(() => {
    if (currentTab) {
      setExpandedDropdowns((prev) => ({ ...prev, [currentTab]: true }));
    }
  }, [currentTab]);

  useEffect(() => {
    const refreshCounts = () => setLiveDataTick((t) => t + 1);
    const events = [
      "eastport_user_accounts_updated",
      "eastport_student_updated",
      "eastport_staff_updated",
      "admissions_application_submitted",
      "eastport_graduation_synced",
    ];
    events.forEach((ev) => window.addEventListener(ev, refreshCounts));
    return () => {
      events.forEach((ev) => window.removeEventListener(ev, refreshCounts));
    };
  }, []);

  // Dynamic live calculations from canonical database
  const liveStudents = EastportCollegeDatabase.get<any[]>("students") || [];
  const studentsCount = liveStudents.length;

  const liveParents = EastportCollegeDatabase.get<any[]>("parents") || [];
  const parentsCount = liveParents.length;

  const liveStaff = EastportCollegeDatabase.get<any[]>("staff") || [];
  const teachersCount = liveStaff.filter(s => s.type === "Teaching" || s.type === "TEACHING").length;
  const nonTeachingCount = liveStaff.filter(s => s.type === "Non-Teaching" || s.type === "NON_TEACHING").length;

  const liveAlumni = EastportCollegeDatabase.get<any[]>("alumni_records") || [];
  const alumniCount = liveAlumni.length;
  const liveApplicants = EastportCollegeDatabase.get<any[]>("applicants") || [];
  const pendingApplicantsCount = liveApplicants.filter((a) => !a?.status || a.status === "Pending").length;
  const liveInquiries = EastportCollegeDatabase.get<any[]>("inquiries") || [];
  const liveAssignments = EastportCollegeDatabase.get<any[]>("assignments") || [];
  const liveBooks = EastportCollegeDatabase.get<any[]>("books") || [];
  const liveVehicles = EastportCollegeDatabase.get<any[]>("vehicles") || [];
  const liveEvents = EastportCollegeDatabase.get<any[]>("events") || [];

  const portalCategoryCounts = React.useMemo(() => {
    try {
      const userAccounts = EastportCollegeDatabase.get<any[]>("user_accounts") || [];
      const entries = buildPortalDirectoryAccounts({
        userAccounts,
        students: liveStudents,
        staff: liveStaff,
        rolePermissions,
        disabledModules,
      });
      let leadership = 0;
      let finance = 0;
      let staffCount = 0;
      let studentsCatCount = 0;
      let parentsCatCount = 0;
      for (const e of entries) {
        if (e.category === "leadership") leadership++;
        else if (e.category === "finance") finance++;
        else if (e.category === "staff") staffCount++;
        else if (e.category === "students") studentsCatCount++;
        else if (e.category === "parents") parentsCatCount++;
      }
      return {
        all: entries.length,
        leadership,
        finance,
        staff: staffCount,
        students: studentsCatCount,
        parents: parentsCatCount,
      };
    } catch {
      return { all: 0, leadership: 0, finance: 0, staff: 0, students: 0, parents: 0 };
    }
  }, [liveDataTick, liveStudents.length, liveStaff.length, rolePermissions, disabledModules]);

  const isSystemDeveloper =
    role === "System Developer" ||
    role === UserRole.SYSTEM_DEVELOPER ||
    (role || "").toLowerCase().includes("developer") ||
    (userName || "").toLowerCase().includes("nyabuto") ||
    userCode === "DEV-001" ||
    userCode === "DEV001";

  const isSuperAdmin =
    role === "Super Admin" ||
    role === UserRole.SUPER_ADMIN ||
    (role || "").toLowerCase().includes("super admin") ||
    (userName || "").toLowerCase().includes("obiye") ||
    userCode === "ADM-OBIYE-001";

  const isDirector =
    role === "School Director" ||
    role === UserRole.DIRECTOR ||
    (role || "").toLowerCase().includes("director") ||
    (userName || "").toLowerCase().includes("terer") ||
    userCode === "EITC/STF/ADM/006/026" ||
    userCode === "ST-DIR";

  const isSchoolAdminOrPrincipal =
    !isSystemDeveloper &&
    !isSuperAdmin &&
    !isDirector &&
    (role === "School Admin" ||
     role === UserRole.ADMIN ||
     role === "Principal / Director" ||
     role === UserRole.PRINCIPAL ||
     (role || "").toLowerCase().includes("principal") ||
     (userName || "").toLowerCase().includes("mutai"));

  const developerGroups: ModuleGroup[] = [
    {
      name: "System Architecture & Engineering",
      modules: [
        { id: "dashboard", name: "System Developer Cockpit", icon: LayoutDashboard, rolesAllowed: ["System Developer"] },
        { id: "user_portal_gateway", name: "User App Portal", icon: ShieldCheck, rolesAllowed: ["System Developer", "Super Admin"] },
        { id: "user_accounts", name: "User Accounts & Security", icon: Users, rolesAllowed: ["System Developer", "Super Admin"] },
        { id: "developer_controls", name: "Developer & Feature Flags", icon: Wrench, rolesAllowed: ["System Developer"] },
        { id: "data_consistency", name: "Data Consistency Hub", icon: ShieldCheck, rolesAllowed: ["System Developer"] },
        { id: "data_import", name: "Excel Data Import", icon: FileSpreadsheet, rolesAllowed: ["System Developer"] },
        { id: "reports", name: "Telemetry & System Reports", icon: BarChart3, rolesAllowed: ["System Developer"] },
        { id: "administration", name: "Admin & Access Matrix", icon: Shield, rolesAllowed: ["System Developer"] },
        { id: "sms_otp", name: "SMS OTP & 2FA Gateways", icon: Lock, rolesAllowed: ["System Developer"] },
        { id: "website_cms", name: "Website CMS & Live View", icon: Globe, rolesAllowed: ["System Developer", "Super Admin"] },
        { id: "settings", name: "College Engine Settings", icon: Settings, rolesAllowed: ["System Developer"] },
        { id: "accreditation", name: "Accreditation & Licensing", icon: Award, rolesAllowed: ["System Developer", "Super Admin", "School Admin", "School Director", "Principal", "Principal / Director"] }
      ]
    },
    {
      name: "Academic Engine Core",
      modules: [
        { id: "academics", name: "Departments & Programs", icon: BookOpen, rolesAllowed: ["System Developer"] },
        { id: "timetabling", name: "Timetables & Slots", icon: CalendarClock, rolesAllowed: ["System Developer"] },
        { id: "assignments", name: "LMS / E-Learning", icon: ClipboardList, rolesAllowed: ["System Developer"] },
        { id: "library", name: "Library & E-Resources", icon: Book, rolesAllowed: ["System Developer"] },
        { id: "attendance", name: "Lecture & Lab Rollbook", icon: CheckSquare, rolesAllowed: ["System Developer"] },
        { id: "exam_access_cards", name: "Exam Access ID Cards", icon: IdCard, rolesAllowed: ["System Developer"] },
        { id: "exams", name: "Exams & Transcripts", icon: Award, rolesAllowed: ["System Developer"] },
        { id: "alumni", name: "Graduation & Alumni", icon: GraduationCap, rolesAllowed: ["System Developer"] }
      ]
    },
    {
      name: "College Operations",
      modules: [
        { id: "students", name: "Students Directory", icon: Users, rolesAllowed: ["System Developer"] },
        { id: "teachers", name: "Lecturers & Faculty", icon: GraduationCap, rolesAllowed: ["System Developer"] },
        { id: "non_teaching_staff", name: "Non-Teaching Staff", icon: Briefcase, rolesAllowed: ["System Developer"] },
        { id: "admissions", name: "Admissions & Enrolment", icon: UserPlus, rolesAllowed: ["System Developer"] },
        { id: "admin_attendance", name: "Gate Biometric Attendance", icon: Fingerprint, rolesAllowed: ["System Developer"] },
        { id: "staff_leave", name: "Staff Leave Portal", icon: Calendar, rolesAllowed: ["System Developer"] },
        { id: "visitor_gate_book", name: "Visitor Gate Book", icon: UserCheck, rolesAllowed: ["System Developer"] },
        { id: "reception", name: "Reception", icon: PhoneCall, rolesAllowed: ["System Developer"] },
        { id: "parents", name: "Sponsors & Emergency Contacts", icon: Heart, rolesAllowed: ["System Developer"] }
      ]
    },
    {
      name: "Financials & Assets",
      modules: [
        { id: "finance_ledger", name: "Fees & Finance", icon: CreditCard, rolesAllowed: ["System Developer"] },
        { id: "procurement", name: "Procurement & Supply Chain", icon: Truck, rolesAllowed: ["System Developer"] },
        { id: "inventory", name: "Inventory & Assets", icon: Package, rolesAllowed: ["System Developer"] }
      ]
    },
    {
      name: "Campus Services & Logistics",
      modules: [
        { id: "transport", name: "Transport & Fleet", icon: Bus, rolesAllowed: ["System Developer"] },
        { id: "hostel", name: "Hostels & Residence Halls", icon: Bed, rolesAllowed: ["System Developer"] },
        { id: "meals", name: "Meals & Cafeteria", icon: Utensils, rolesAllowed: ["System Developer"] },
        { id: "discipline", name: "Discipline", icon: AlertTriangle, rolesAllowed: ["System Developer"] },
        { id: "health", name: "Health / Clinic", icon: HeartPulse, rolesAllowed: ["System Developer"] },
        { id: "events", name: "Events & Calendar", icon: Calendar, rolesAllowed: ["System Developer"] },
        { id: "communication", name: "Communication", icon: MessageSquare, rolesAllowed: ["System Developer"] },
        { id: "documents", name: "Documents", icon: FolderOpen, rolesAllowed: ["System Developer"] }
      ]
    }
  ];

  const principalMutaiGroups: ModuleGroup[] = [
    {
      name: "Overview",
      modules: [
        { id: "dashboard", name: "Executive & Lecturer Desk", icon: LayoutDashboard, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] }
      ]
    },
    {
      name: "Principal Mutai's Faculty Desk",
      modules: [
        { id: "timetabling", name: "My Timetable & Allocations", icon: CalendarClock, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] },
        { id: "attendance", name: "Lecture & Lab Rollcall", icon: CheckSquare, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] },
        { id: "assignments", name: "LMS Coursework & Notes", icon: ClipboardList, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] },
        { id: "exams", name: "Exams & Transcripts", icon: Award, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] }
      ]
    },
    {
      name: "Core Admin",
      modules: [
        { id: "visitor_gate_book", name: "Visitor Gate Book", icon: UserCheck, rolesAllowed: ["Super Admin", "System Developer", "School Admin", "Principal", "Principal / Director", "School Director"] },
        { id: "reception", name: "Reception", icon: PhoneCall, rolesAllowed: ["Super Admin", "System Developer", "School Admin", "Principal", "Principal / Director", "School Director"] },
        { id: "admissions", name: "Admissions & Enrolment", icon: UserPlus, rolesAllowed: ["Super Admin", "System Developer", "School Admin", "Principal", "Principal / Director", "School Director", "Accountant / Bursar", "Accountant", "Bursar", "Dean of Studies", "Examination Master", "Marketer"] },
        { id: "students", name: "Students Directory", icon: Users, rolesAllowed: ["Super Admin", "System Developer", "School Admin", "Principal", "Principal / Director", "School Director", "Accountant / Bursar", "Accountant", "Bursar", "Dean of Studies", "Examination Master"] },
        { id: "parents", name: "Sponsors & Emergency Contacts", icon: Heart, rolesAllowed: ["Super Admin", "System Developer", "School Admin", "Principal", "Principal / Director", "School Director", "Accountant / Bursar"] },
        { id: "teachers", name: "Lecturers & Faculty", icon: GraduationCap, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] },
        { id: "non_teaching_staff", name: "Non-Teaching Staff", icon: Briefcase, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] },
        { id: "staff_leave", name: "Staff Leave Portal", icon: Calendar, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] },
        { id: "admin_attendance", name: "Gate Biometric Attendance", icon: Fingerprint, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] }
      ]
    },
    {
      name: "Academic Core",
      modules: [
        { id: "academics", name: "Departments & Programs", icon: BookOpen, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] },
        { id: "library", name: "Library & E-Resources", icon: Book, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] },
        { id: "exam_access_cards", name: "Exam Access ID Cards", icon: IdCard, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] },
        { id: "alumni", name: "Graduation & Alumni", icon: GraduationCap, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] }
      ]
    },
    {
      name: "Financials & Assets",
      modules: [
        { id: "finance_ledger", name: "Fees & Finance", icon: CreditCard, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] },
        { id: "procurement", name: "Procurement & Supply Chain", icon: Truck, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] },
        { id: "inventory", name: "Inventory & Assets", icon: Package, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] }
      ]
    },
    {
      name: "Student Services",
      modules: [
        { id: "transport", name: "Transport & Fleet", icon: Bus, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] },
        { id: "hostel", name: "Hostels & Residence Halls", icon: Bed, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] },
        { id: "meals", name: "Meals & Cafeteria", icon: Utensils, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] }
      ]
    },
    {
      name: "Welfare & Comms",
      modules: [
        { id: "discipline", name: "Discipline", icon: AlertTriangle, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] },
        { id: "health", name: "Health / Clinic", icon: HeartPulse, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] },
        { id: "events", name: "Events & Calendar", icon: Calendar, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] },
        { id: "communication", name: "Communication", icon: MessageSquare, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] },
        { id: "documents", name: "Documents", icon: FolderOpen, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] }
      ]
    },
    {
      name: "TVETA Governance & Systems",
      modules: [
        { id: "user_accounts", name: "User Accounts & Security", icon: Users, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] },
        { id: "reports", name: "Reports & TVETA Analytics", icon: BarChart3, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] },
        { id: "data_import", name: "Excel Data Import", icon: FileSpreadsheet, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] },
        { id: "administration", name: "Admin & Access Matrix", icon: Shield, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] },
        { id: "sms_otp", name: "SMS OTP & 2FA Gateways", icon: Lock, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] },
        { id: "settings", name: "College Settings", icon: Settings, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] },
        { id: "accreditation", name: "Accreditation & Licensing", icon: Award, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] }
      ]
    }
  ];

  const standardGroups: ModuleGroup[] = [
    {
      name: "Overview",
      modules: [
        { id: "dashboard", name: "Dashboard", icon: LayoutDashboard, rolesAllowed: ["Super Admin", "System Developer", "School Admin", "Principal", "Principal / Director", "Deputy Principal", "Academic Dean", "Accountant / Bursar", "Teacher", "Class Teacher", "Parent / Guardian", "Student", "Librarian", "Store Manager", "Transport Manager", "Hostel Warden", "Nurse / Clinic Officer", "Receptionist", "Security Guard", "System Auditor"] }
      ]
    },
    {
      name: "Core Admin",
      modules: [
        { id: "visitor_gate_book", name: "Visitor Gate Book", icon: UserCheck, rolesAllowed: ["School Admin", "Principal", "Principal / Director", "Deputy Principal", "Receptionist", "Security Guard", "System Auditor"] },
        { id: "reception", name: "Reception", icon: PhoneCall, rolesAllowed: ["School Admin", "Principal", "Principal / Director", "Deputy Principal", "Receptionist", "Marketer", "System Auditor"] },
        { id: "admissions", name: "Admissions & Enrolment", icon: UserPlus, rolesAllowed: ["Super Admin", "System Developer", "School Admin", "Principal", "Principal / Director", "School Director", "Deputy Principal", "Academic Dean", "Dean of Studies", "Examination Master", "Accountant / Bursar", "Accountant", "Bursar", "Receptionist", "Marketer", "System Auditor"] },
        { id: "students", name: "Students Directory", icon: Users, rolesAllowed: ["Super Admin", "System Developer", "School Admin", "Principal", "Principal / Director", "School Director", "Deputy Principal", "Academic Dean", "Dean of Studies", "Examination Master", "Accountant / Bursar", "Accountant", "Bursar", "Teacher", "Class Teacher", "Receptionist", "System Auditor"] },
        { id: "parents", name: "Sponsors & Emergency Contacts", icon: Heart, rolesAllowed: ["School Admin", "Principal", "Principal / Director", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher", "Receptionist", "Accountant / Bursar", "System Auditor"] },
        { id: "teachers", name: "Lecturers & Faculty", icon: GraduationCap, rolesAllowed: ["School Admin", "Principal", "Principal / Director", "Deputy Principal", "Academic Dean", "System Auditor"] },
        { id: "non_teaching_staff", name: "Non-Teaching Staff", icon: Briefcase, rolesAllowed: ["School Admin", "Principal", "Principal / Director", "Deputy Principal", "Accountant / Bursar", "System Auditor"] },
        { id: "staff_leave", name: "Staff Leave Portal", icon: Calendar, rolesAllowed: ["School Admin", "Principal", "Principal / Director", "Deputy Principal", "Academic Dean", "Accountant / Bursar", "Teacher", "Class Teacher", "Librarian", "Store Manager", "Transport Manager", "Hostel Warden", "Nurse / Clinic Officer", "Receptionist", "Security Guard", "System Auditor"] },
        { id: "admin_attendance", name: "Gate Biometric Attendance", icon: Fingerprint, rolesAllowed: ["School Admin", "Principal", "Principal / Director", "Deputy Principal", "Academic Dean", "Receptionist", "Security Guard", "System Auditor"] }
      ]
    },
    {
      name: "Academic Core",
      modules: [
        { id: "academics", name: "Departments & Programs", icon: BookOpen, rolesAllowed: ["School Admin", "Principal", "Principal / Director", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher", "Student", "Parent / Guardian", "System Auditor"] },
        { id: "timetabling", name: "Timetables", icon: CalendarClock, rolesAllowed: ["School Admin", "Principal", "Principal / Director", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher", "Student", "Parent / Guardian", "System Auditor"] },
        { id: "assignments", name: "LMS / E-Learning", icon: ClipboardList, rolesAllowed: ["School Admin", "Principal", "Principal / Director", "Academic Dean", "Teacher", "Class Teacher", "Parent / Guardian", "Student"] },
        { id: "library", name: "Library & E-Resources", icon: Book, rolesAllowed: ["School Admin", "Principal", "Principal / Director", "Librarian", "Teacher", "Class Teacher", "Student", "Parent / Guardian", "System Auditor"] },
        { id: "attendance", name: "Lecture & Lab Rollbook", icon: CheckSquare, rolesAllowed: ["School Admin", "Principal", "Principal / Director", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher", "System Auditor"] },
        { id: "exam_access_cards", name: "Exam Access ID Cards", icon: IdCard, rolesAllowed: ["Super Admin", "System Developer", "School Admin", "Principal", "Principal / Director", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher", "System Auditor", "Student", "Parent / Guardian"] },
        { id: "exams", name: "Exams & Transcripts", icon: Award, rolesAllowed: ["School Admin", "Principal", "Principal / Director", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher", "Parent / Guardian", "Student", "System Auditor"] },
        { id: "alumni", name: "Graduation & Alumni", icon: GraduationCap, rolesAllowed: ["Super Admin", "System Developer", "Principal Super Admin", "School Admin", "Principal", "Principal / Director", "School Director", "Deputy Principal", "Academic Dean", "Dean of Studies", "Examination Master", "Accountant / Bursar", "Accountant", "Bursar", "Teacher", "Class Teacher", "Librarian", "Store Manager", "Hostel Warden", "Nurse / Clinic Officer", "Receptionist", "System Auditor", "Student", "Parent / Guardian"] }
      ]
    },
    {
      name: "Financials & Assets",
      modules: [
        { id: "finance_ledger", name: "Fees & Finance", icon: CreditCard, rolesAllowed: ["School Admin", "Principal", "Principal / Director", "Accountant / Bursar", "Parent / Guardian", "Student", "System Auditor"] },
        { id: "procurement", name: "Procurement & Supply Chain", icon: Truck, rolesAllowed: ["School Admin", "Principal", "Principal / Director", "Accountant / Bursar", "Store Manager", "System Auditor"] },
        { id: "inventory", name: "Inventory & Assets", icon: Package, rolesAllowed: ["School Admin", "Store Manager", "Accountant / Bursar", "Principal", "Principal / Director", "System Auditor"] }
      ]
    },
    {
      name: "Student Services",
      modules: [
        { id: "transport", name: "Transport & Fleet", icon: Bus, rolesAllowed: ["School Admin", "Principal", "Principal / Director", "Transport Manager", "Parent / Guardian", "Student", "System Auditor"] },
        { id: "hostel", name: "Hostels & Residence Halls", icon: Bed, rolesAllowed: ["School Admin", "Principal", "Principal / Director", "Hostel Warden", "Parent / Guardian", "Student", "System Auditor"] },
        { id: "meals", name: "Meals & Cafeteria", icon: Utensils, rolesAllowed: ["School Admin", "Principal", "Principal / Director", "Hostel Warden", "Store Manager", "Receptionist", "Parent / Guardian", "Student", "System Auditor"] }
      ]
    },
    {
      name: "Welfare & Comms",
      modules: [
        { id: "discipline", name: "Discipline", icon: AlertTriangle, rolesAllowed: ["School Admin", "Principal", "Principal / Director", "Deputy Principal", "Academic Dean", "Class Teacher", "Teacher", "System Auditor"] },
        { id: "health", name: "Health / Clinic", icon: HeartPulse, rolesAllowed: ["School Admin", "Principal", "Principal / Director", "Nurse / Clinic Officer", "Parent / Guardian", "Student", "System Auditor"] },
        { id: "events", name: "Events & Calendar", icon: Calendar, rolesAllowed: ["School Admin", "Principal", "Principal / Director", "Deputy Principal", "Academic Dean", "Accountant / Bursar", "Teacher", "Class Teacher", "Parent / Guardian", "Student", "Librarian", "Store Manager", "Transport Manager", "Hostel Warden", "Nurse / Clinic Officer", "Receptionist", "Security Guard", "System Auditor"] },
        { id: "communication", name: "Communication", icon: MessageSquare, rolesAllowed: ["School Admin", "Principal", "Principal / Director", "Deputy Principal", "Academic Dean", "Accountant / Bursar", "Teacher", "Class Teacher", "Parent / Guardian", "Student", "Librarian", "Store Manager", "Transport Manager", "Hostel Warden", "Nurse / Clinic Officer", "Receptionist", "Security Guard", "System Auditor"] },
        { id: "documents", name: "Documents", icon: FolderOpen, rolesAllowed: ["School Admin", "Principal", "Principal / Director", "Deputy Principal", "Academic Dean", "Accountant / Bursar", "Teacher", "Class Teacher", "System Auditor"] }
      ]
    },
    {
      name: "System Reports & Control",
      modules: [
        { id: "user_portal_gateway", name: "User App Portal", icon: ShieldCheck, rolesAllowed: ["System Developer", "Super Admin"] },
        { id: "user_accounts", name: "User Accounts & Security", icon: Users, rolesAllowed: ["Super Admin", "System Developer", "School Admin", "Principal", "Principal / Director"] },
        { id: "reports", name: "Reports & Analytics", icon: BarChart3, rolesAllowed: ["School Admin", "Principal", "Principal / Director", "Deputy Principal", "Academic Dean", "Accountant / Bursar", "System Auditor", "System Developer"] },
        { id: "data_consistency", name: "Data Consistency Hub", icon: ShieldCheck, rolesAllowed: ["Super Admin", "System Developer", "Principal Super Admin", "School Admin", "Principal", "Principal / Director", "System Auditor"] },
        { id: "data_import", name: "Excel Data Import", icon: FileSpreadsheet, rolesAllowed: ["Super Admin", "System Developer", "School Admin", "Principal", "Principal / Director", "Deputy Principal", "Academic Dean", "Accountant / Bursar", "System Auditor"] },
        { id: "administration", name: "Admin & Access Matrix", icon: Shield, rolesAllowed: ["Super Admin", "System Developer", "School Admin", "Principal", "Principal / Director", "System Auditor"] },
        { id: "developer_controls", name: "Developer & Feature Flags", icon: Wrench, rolesAllowed: ["System Developer"] },
        { id: "sms_otp", name: "SMS OTP & 2FA Gateways", icon: Lock, rolesAllowed: ["Super Admin", "System Developer", "School Admin", "Principal", "Principal / Director"] },
        { id: "website_cms", name: "Website CMS & Live View", icon: Globe, rolesAllowed: ["Super Admin", "System Developer"] },
        { id: "settings", name: "College Settings", icon: Settings, rolesAllowed: ["Super Admin", "System Developer", "School Admin", "Principal", "Principal / Director"] },
        { id: "accreditation", name: "Accreditation & Licensing", icon: Award, rolesAllowed: ["Super Admin", "System Developer", "School Admin", "School Director", "Principal", "Principal / Director"] }
      ]
    }
  ];

  const groups: ModuleGroup[] = isSystemDeveloper
    ? developerGroups
    : (isSchoolAdminOrPrincipal ? principalMutaiGroups : standardGroups);

  const toggleGroup = (groupName: string) => {
    setCollapsedGroups(prev => ({
      ...prev,
      [groupName]: !prev[groupName]
    }));
  };

  // Filter modules based on search terms and user role permissions & developer feature flags
  const filteredGroups = groups.map(group => {
    const modulesFiltered = group.modules.filter(mod => {
      const matchSearch = (mod.name || "").toLowerCase().includes((searchTerm || "").toLowerCase());
      const rawAllowed = rolePermissions?.[mod.id] || mod.rolesAllowed;
      const allowedRoles = Array.isArray(rawAllowed) ? rawAllowed : [];

      const isMutaiOrPrin =
        role === "Principal" ||
        role === "Principal / Director" ||
        (userName && userName.toLowerCase().includes("mutai")) ||
        userCode === "EITC/STF/PRIN/001/026" ||
        userCode === "EITC/STF/ADM/001/026" ||
        userCode === "ST-PRIN";

      const isExecutiveOrTopAdmin =
        isSystemDeveloper ||
        isSuperAdmin ||
        isTopSystemAdmin({ fullName: userName, employeeNo: userCode, role }) ||
        role === "School Admin" ||
        isMutaiOrPrin;

      // 1. Strict Security Governor: User Accounts & System Administration is ONLY accessible to Sovereign & Executive Administrators
      // Students, Parents, Teachers, Support Staff CANNOT see or access user accounts or administrative control panels
      if (
        mod.id === "user_accounts" ||
        mod.id === "administration" ||
        mod.id === "developer_controls" ||
        mod.id === "settings" ||
        mod.id === "accreditation" ||
        mod.id === "data_consistency" ||
        mod.id === "sms_otp" ||
        mod.id === "data_import"
      ) {
        if (!isExecutiveOrTopAdmin && !(mod.id === "accreditation" && isDirector)) return false;
      }

      // 2a. Strict System Developer exclusive lock for Developer Controls
      if (mod.id === "developer_controls") {
        const isExclusiveDev = isSystemDeveloper && isSystemDeveloperOnly({ fullName: userName, employeeNo: userCode, role }, role);
        if (!isExclusiveDev) return false;
      }

      // 2b. Explicit Website CMS & User App Portal security: Strictly restricted to Top 3 System Admins
      const isTopAdminForProtected = isTopSystemAdmin({ fullName: userName, employeeNo: userCode, role });
      if (mod.id === "website_cms" || mod.id === "user_portal_gateway") {
        if (!isTopAdminForProtected) return false;
      }

      // 3. Explicit finance module security: Teachers/instructors and non-finance staff do not have access to finance
      if (mod.id === "finance_ledger" || mod.id === "fees" || mod.id === "finance_overview") {
        const canViewFinance = canAccessFinance({ role, fullName: userName, employeeNo: userCode });
        if (!canViewFinance) return false;
      }

      // 4. Strict Portal Scoping for Students
      const normalizedRole = (role || "").toLowerCase().trim();
      const isStudent = role === "Student" || normalizedRole === "student";
      if (isStudent) {
        const studentAllowed = [
          "dashboard",
          "academics",
          "timetabling",
          "assignments",
          "library",
          "exam_access_cards",
          "exams",
          "finance_ledger",
          "transport",
          "hostel",
          "meals",
          "health",
          "events",
          "communication",
          "alumni"
        ];
        if (!studentAllowed.includes(mod.id)) return false;
      }

      // 5. Strict Portal Scoping for Parents / Guardians
      const isParent = role === "Parent" || role === "Parent / Guardian" || normalizedRole.includes("parent");
      if (isParent) {
        const parentAllowed = [
          "dashboard",
          "academics",
          "timetabling",
          "assignments",
          "library",
          "exam_access_cards",
          "exams",
          "finance_ledger",
          "transport",
          "hostel",
          "meals",
          "health",
          "events",
          "communication"
        ];
        if (!parentAllowed.includes(mod.id)) return false;
      }

      // 6. Strict Portal Scoping for Teaching Faculty (Teachers & Lecturers)
      const isTeacher =
        (role === "Teacher" || role === "Class Teacher" || normalizedRole.includes("teacher") || normalizedRole.includes("lecturer")) &&
        !isExecutiveOrTopAdmin;
      if (isTeacher) {
        const teacherAllowed = [
          "dashboard",
          "academics",
          "timetabling",
          "assignments",
          "library",
          "attendance",
          "exam_access_cards",
          "exams",
          "students",
          "staff_leave",
          "events",
          "communication",
          "alumni",
          "discipline"
        ];
        if (!teacherAllowed.includes(mod.id)) return false;
      }

      // 7. Strict Portal Scoping for Specific Non-Teaching Staff Roles
      if (!isExecutiveOrTopAdmin && !isTeacher && !isStudent && !isParent) {
        if (normalizedRole.includes("librarian")) {
          if (!["dashboard", "library", "staff_leave", "events", "communication", "alumni"].includes(mod.id)) return false;
        } else if (normalizedRole.includes("receptionist") || normalizedRole.includes("marketer")) {
          if (!["dashboard", "reception", "visitor_gate_book", "admissions", "students", "parents", "staff_leave", "events", "communication", "alumni"].includes(mod.id)) return false;
        } else if (normalizedRole.includes("store") || normalizedRole.includes("inventory")) {
          if (!["dashboard", "inventory", "procurement", "staff_leave", "events", "communication", "alumni"].includes(mod.id)) return false;
        } else if (normalizedRole.includes("security") || normalizedRole.includes("guard")) {
          if (!["dashboard", "visitor_gate_book", "admin_attendance", "staff_leave", "events", "communication"].includes(mod.id)) return false;
        } else if (normalizedRole.includes("nurse") || normalizedRole.includes("clinic")) {
          if (!["dashboard", "health", "staff_leave", "events", "communication", "alumni"].includes(mod.id)) return false;
        } else if (normalizedRole.includes("transport")) {
          if (!["dashboard", "transport", "staff_leave", "events", "communication", "alumni"].includes(mod.id)) return false;
        } else if (normalizedRole.includes("hostel") || normalizedRole.includes("warden")) {
          if (!["dashboard", "hostel", "meals", "staff_leave", "events", "communication", "alumni"].includes(mod.id)) return false;
        } else if (normalizedRole.includes("accountant") || normalizedRole.includes("bursar") || normalizedRole.includes("finance")) {
          if (!["dashboard", "finance_ledger", "procurement", "inventory", "students", "parents", "admissions", "staff_leave", "events", "communication", "reports", "alumni"].includes(mod.id)) return false;
        }
      }

      const matchRole =
        isSystemDeveloper ||
        isSuperAdmin ||
        ((mod.id === "website_cms" || mod.id === "user_portal_gateway") && isTopAdminForProtected) ||
        (mod.id === "accreditation" && isDirector) ||
        allowedRoles.includes(role) ||
        (isMutaiOrPrin && (
          allowedRoles.includes("Principal") ||
          allowedRoles.includes("Principal / Director") ||
          allowedRoles.includes("School Admin")
        ));
      const isTurnedOffByDev = Array.isArray(disabledModules) && disabledModules.includes(mod.id);

      // Hide disabled modules for regular users, but show to Developer / Super Admin with disabled indicator
      if (isTurnedOffByDev && !isSystemDeveloper && !isSuperAdmin) {
        return false;
      }

      return matchSearch && matchRole;
    });

    return {
      ...group,
      modules: modulesFiltered
    };
  }).filter(group => group.modules.length > 0);

  // Auto-close on Escape key for native drawer UX
  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onMobileClose?.();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen, onMobileClose]);

  return (
    <>
      {/* Mobile Backdrop Overlay with high z-index and smooth blur */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-[60] lg:hidden transition-opacity duration-300 ease-in-out"
          onClick={onMobileClose}
          aria-hidden="true"
        />
      )}

      <aside
        id="sidebar-container"
        className={`fixed inset-y-0 left-0 z-[70] w-[288px] sm:w-80 max-w-[85vw] lg:w-64 xl:w-68 shrink-0 font-sans transition-transform duration-300 ease-out transform lg:translate-x-0 lg:static lg:flex flex-col h-[100dvh] lg:h-full max-h-[100dvh] lg:max-h-full bg-white border-r border-slate-200/90 shadow-2xl lg:shadow-none ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex-1 min-h-0 flex flex-col bg-white text-slate-800 overflow-hidden">
          {/* Mobile Drawer Header (hidden on lg+ since full-width top header carries brand identity) */}
          <div className="p-4 border-b border-slate-100 flex items-center justify-between lg:hidden">
            <div className="flex items-center gap-3 min-w-0">
              <img src="/eastport_sidebar_logo.png" alt="Eastport International Training College Logo" className="w-10 h-10 object-contain shrink-0 drop-shadow-sm" />
              <div className="min-w-0">
                <h1 className="font-bold text-[11.5px] text-slate-900 leading-snug font-sans truncate">
                  {schoolName || "Eastport International Training College"}
                </h1>
                <span className="text-[9px] text-amber-600 font-extrabold uppercase tracking-wider block mt-0.5">Campus Portal</span>
              </div>
            </div>
            <div className="flex items-center lg:hidden shrink-0">
              {onMobileClose && (
                <button
                  type="button"
                  onClick={onMobileClose}
                  className="p-2 hover:bg-slate-100 active:bg-slate-200 text-slate-500 hover:text-slate-800 rounded-full cursor-pointer transition-colors border border-slate-200/80 shadow-3xs active:scale-95"
                  aria-label="Close sidebar menu"
                  title="Close menu"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Sleek Desktop Section Header sitting directly below the full-width top navbar */}
          <div className="hidden lg:flex items-center justify-between px-4 py-2.5 border-b border-slate-100 bg-slate-50/70 shrink-0">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#1b2a6b]/70">
              Portal Navigation
            </span>
            <span className="w-2 h-2 rounded-full bg-[#00a2e8]" />
          </div>

      {/* Scroller / Navigation Tree with Eastport International College categorizations */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-2 pb-4 space-y-3.5 font-sans text-[11.5px] scrollbar-thin">
        {filteredGroups.map(group => {
          let sectionName = group.name;
          // Map default groups to align with original Dongle Analytics aesthetic
          if (group.name === "Core Admin" || group.name === "College Operations") sectionName = "ADMINISTRATION";
          else if (group.name === "Academic Core" || group.name === "Academic Engine Core") sectionName = "ACADEMIC";
          else if (group.name === "Financials & Assets") sectionName = "FINANCE";
          else if (group.name === "System Reports & Control" || group.name === "System Architecture & Engineering") sectionName = "SYSTEM ARCHITECTURE";
          else if (group.name === "TVETA Governance & Systems") sectionName = "TVETA GOVERNANCE";
          else if (group.name === "Principal Mutai's Faculty Desk") sectionName = "MUTAI'S FACULTY DESK";
          else if (group.name === "Student Services" || group.name === "Campus Services & Logistics") sectionName = "STUDENT SERVICES";
          else if (group.name === "Welfare & Comms") sectionName = "WELFARE & COMMS";

          return (
            <div key={group.name} className="space-y-1">
              {/* Header */}
              {group.name !== "Overview" && (
                <button
                  type="button"
                  onClick={() => toggleGroup(group.name)}
                  className="w-full flex items-center justify-between text-[9.5px] font-bold text-slate-400 uppercase tracking-widest py-1 px-2.5 hover:text-slate-600 transition-colors mt-1.5"
                >
                  <span>{sectionName}</span>
                  {collapsedGroups[group.name] ? (
                    <ChevronRight className="w-3 h-3 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-3 h-3 text-slate-400" />
                  )}
                </button>
              )}

              {/* List */}
              {(!collapsedGroups[group.name] || group.name === "Overview") && (
                <div className="space-y-[2px]">
                  {group.modules.map(mod => {
                    const Icon = mod.icon;
                    const isActive = currentTab === mod.id;

                    const getModuleSubItems = (modId: string): SidebarSubItem[] => {
                      if (modId === "user_portal_gateway") {
                        return [
                          { key: "all", label: "All Accounts", count: portalCategoryCounts.all },
                          { key: "leadership", label: "Admins & Leadership", count: portalCategoryCounts.leadership },
                          { key: "finance", label: "Bursar & Finance", count: portalCategoryCounts.finance },
                          { key: "staff", label: "Staff & Faculty", count: portalCategoryCounts.staff },
                          { key: "students", label: "Students", count: portalCategoryCounts.students },
                          { key: "parents", label: "Parents", count: portalCategoryCounts.parents },
                        ];
                      }
                      if (modId === "admissions") {
                        return [
                          { key: "crm_leads", label: "Online CRM & Leads", count: liveInquiries.length },
                          { key: "applicants_pending", label: "Pending Approval", count: pendingApplicantsCount },
                          { key: "applicants", label: "All Applicants", count: liveApplicants.length },
                        ];
                      }
                      if (modId === "alumni") {
                        const baseAlumni: SidebarSubItem[] = [
                          { key: "graduation_list", label: "Graduation List" },
                          { key: "graduation_postings", label: "Graduation Postings" },
                          { key: "directory", label: "Alumni Directory", count: alumniCount },
                          { key: "clearance_hub", label: "e-Clearance Hub" },
                        ];
                        if (role !== "Student" && role !== "Parent / Guardian" && role !== "Parent") {
                          baseAlumni.push(
                            { key: "batch_wizard", label: "Batch Wizard" },
                            { key: "certificate_register", label: "Certificates" }
                          );
                        }
                        baseAlumni.push({ key: "career_analytics", label: "Career Insights" });
                        return baseAlumni;
                      }
                      if (modId === "settings") {
                        const settingsSubs: SidebarSubItem[] = [
                          { key: "profile", label: "School Profile" },
                          { key: "paybill_api", label: "Paybill & Bank API" },
                          { key: "sms_otp", label: "SMS OTP & 2FA" },
                          { key: "kra_etims", label: "KRA eTIMS" },
                          { key: "schools_dir", label: "Campuses Directory" },
                        ];
                        if (isSuperAdmin || isSystemDeveloper) {
                          settingsSubs.splice(4, 0, { key: "db_cloud", label: "Cloud & Database" });
                        }
                        return settingsSubs;
                      }
                      if (modId === "administration") {
                        return [
                          { key: "guide", label: "Executive Guide" },
                          { key: "permissions", label: "Permissions Matrix" },
                          { key: "audit", label: "Audit Logs" },
                          { key: "governance", label: "Governance Policies" },
                          { key: "users", label: "User Overview" },
                          { key: "consistency", label: "Consistency Check" },
                        ];
                      }
                      if (modId === "communication") {
                        return [
                          { key: "group_broadcast", label: "Group Broadcast" },
                          { key: "sms_automation", label: "SMS Automation" },
                          { key: "bulk_composer", label: "Bulk Composer" },
                          { key: "direct_messages", label: "Direct Messages" },
                          { key: "outbox_console", label: "Outbox Console" },
                        ];
                      }
                      if (modId === "finance_ledger" || modId === "fees") {
                        const isLearnerOrParent = role === "Student" || role === "Parent / Guardian" || role === "Parent";
                        if (isLearnerOrParent) {
                          return [
                            { key: "statements", label: "Fee Statements" },
                            { key: "course_fees", label: "Course Tuition Catalog" },
                            { key: "mpesa_stk_history", label: "M-Pesa STK History" },
                          ];
                        }
                        return [
                          { key: "course_fees", label: "Courses & Tuition" },
                          { key: "standard_fees", label: "Institutional Fee Matrix" },
                          { key: "fee_structures", label: "Fee Structures (TVETA)" },
                          { key: "payments", label: "Cashier Desk & STK" },
                          { key: "mpesa_stk_history", label: "M-Pesa STK Audit" },
                          { key: "statements", label: "Statements & Clearance" },
                          { key: "invoicing", label: "Cohort Invoicing" },
                          { key: "debtors", label: "Arrears & Debtors" },
                          { key: "expenses", label: "Expenses & Payables" },
                          { key: "other_income", label: "Non-Tuition Grants" },
                          { key: "financial_statements", label: "P&L Statements" },
                          { key: "journal_entries", label: "GL Journal Vouchers" },
                          { key: "bank_reconciliation", label: "Bank Reconciliation" },
                        ];
                      }
                      if (modId === "exams") {
                        const isLearnerOrParent = role === "Student" || role === "Parent / Guardian" || role === "Parent";
                        if (isLearnerOrParent) {
                          return [
                            { key: "student_scorecard", label: "My Official Transcript" },
                            { key: "exam_schedule", label: "Exam Schedule" },
                            { key: "merit_list", label: "Cohort Standing" },
                            { key: "subject_distribution", label: "Subject Mastery" },
                            { key: "trends_targets", label: "Growth & Targets" },
                            { key: "ledger", label: "My Marks History" },
                          ];
                        }
                        return [
                          { key: "teacher_portal", label: "Subject Teacher Portal" },
                          { key: "ledger", label: "Recorded Marks Ledger" },
                          { key: "bulk_entry", label: "Class Bulk Entry" },
                          { key: "dean_approvals", label: "Academic Approvals" },
                          { key: "student_scorecard", label: "Student Transcripts" },
                          { key: "merit_list", label: "Cohort Standing" },
                          { key: "subject_distribution", label: "Subject Distributions" },
                          { key: "trends_targets", label: "Trends & Targets" },
                          { key: "marks_entry", label: "Markbook Register" },
                        ];
                      }
                      if (modId === "assignments") {
                        return [
                          { key: "courses", label: "Courses & Syllabus" },
                          { key: "assignments", label: "Coursework & CATs", count: liveAssignments.length },
                          { key: "resources", label: "E-Resource Library" },
                          { key: "quizzes", label: "Online E-Quizzes" },
                          { key: "gradebook", label: "Gradebook & CGPA" },
                          { key: "discussions", label: "Discussion Forum" },
                        ];
                      }
                      if (modId === "attendance") {
                        return [
                          { key: "rollcall", label: "Daily Register" },
                          { key: "analytics", label: "Attendance Analytics" },
                          { key: "history", label: "Students Class Register" },
                        ];
                      }
                      if (modId === "library") {
                        return [
                          { key: "catalogue", label: "Books Catalogue", count: liveBooks.length },
                          { key: "borrowing", label: "Borrowing & Issue Log" },
                          { key: "issue", label: "Issue New Book" },
                        ];
                      }
                      if (modId === "transport") {
                        return [
                          { key: "fleet", label: "Bus Fleet", count: liveVehicles.length },
                          { key: "routes", label: "Transit Routes" },
                          { key: "assignments", label: "Student Bus Roster" },
                          { key: "manifest", label: "Trip Manifest" },
                          { key: "maintenance", label: "Fleet Maintenance" },
                        ];
                      }
                      if (modId === "events") {
                        return [
                          { key: "calendar", label: "College Calendar", count: liveEvents.length },
                          { key: "certificates", label: "Participation & Certs" },
                        ];
                      }
                      if (modId === "meals") {
                        return [
                          { key: "cards", label: "Daily Cards" },
                          { key: "grid", label: "Weekly Timetable" },
                          { key: "allergies", label: "Dietary & Allergies" },
                        ];
                      }
                      return [];
                    };

                    const subItems = getModuleSubItems(mod.id);
                    const hasDropdown = subItems.length > 0;
                    const isDropdownOpen = hasDropdown && Boolean(expandedDropdowns[mod.id]);

                    return (
                      <div key={mod.id} className="space-y-0.5">
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            id={`sidebar-link-${mod.id}`}
                            onClick={() => {
                              if (hasDropdown) {
                                if (isActive) {
                                  setExpandedDropdowns((prev) => ({ ...prev, [mod.id]: !prev[mod.id] }));
                                } else {
                                  setExpandedDropdowns((prev) => ({ ...prev, [mod.id]: true }));
                                  const firstKey = subItems[0]?.key;
                                  if (firstKey && onSubTabChange) {
                                    onSubTabChange(mod.id, firstKey);
                                  } else {
                                    onTabChange(mod.id);
                                  }
                                }
                              } else {
                                onTabChange(mod.id);
                                onMobileClose?.();
                              }
                            }}
                            className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl transition-all duration-200 text-left group cursor-pointer ${
                              isActive
                                ? "bg-[#1b2a6b] text-white font-semibold shadow-sm"
                                : "text-slate-600 hover:bg-slate-100/80 hover:text-[#1b2a6b]"
                            }`}
                          >
                            <span className="flex items-center gap-2.5 min-w-0">
                              {Icon && <Icon className={`w-4 h-4 shrink-0 transition-colors ${isActive ? "text-[#00a2e8]" : "text-slate-400 group-hover:text-[#1b2a6b]"}`} />}
                              <span className="truncate">{mod.name}</span>
                            </span>
                            {hasDropdown && (
                              <span className="shrink-0 opacity-80">
                                {isDropdownOpen ? (
                                  <ChevronDown className="w-3.5 h-3.5" />
                                ) : (
                                  <ChevronRight className="w-3.5 h-3.5" />
                                )}
                              </span>
                            )}
                          </button>
                        </div>

                        {isDropdownOpen && (
                          <div className="ml-3.5 pl-2.5 border-l-2 border-slate-200/85 space-y-0.5 py-0.5">
                            {subItems.map((sub, idx) => {
                              const isSubActive =
                                isActive && (activeSubTab ? activeSubTab === sub.key : idx === 0);
                              return (
                                <button
                                  key={`${mod.id}-${sub.key}`}
                                  type="button"
                                  id={`sidebar-sublink-${mod.id}-${sub.key}`}
                                  onClick={() => {
                                    if (onSubTabChange) {
                                      onSubTabChange(mod.id, sub.key);
                                    } else {
                                      onTabChange(mod.id);
                                    }
                                    onMobileClose?.();
                                  }}
                                  className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-[11px] transition-all cursor-pointer text-left ${
                                    isSubActive
                                      ? "bg-[#00a2e8]/12 text-[#1b2a6b] font-bold"
                                      : "text-slate-600 hover:bg-slate-100/80 hover:text-[#1b2a6b]"
                                  }`}
                                >
                                  <span className="flex items-center gap-1.5 min-w-0">
                                    <span
                                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                        isSubActive ? "bg-[#00a2e8]" : "bg-slate-300"
                                      }`}
                                    />
                                    <span className="truncate">{sub.label}</span>
                                  </span>
                                  {typeof sub.count === "number" && (
                                    <span
                                      className={`px-1.5 py-0.2 rounded-md text-[10px] font-mono font-bold tabular-nums shrink-0 ${
                                        isSubActive
                                          ? "bg-[#1b2a6b] text-white"
                                          : "bg-slate-100 text-slate-600"
                                      }`}
                                    >
                                      {sub.count}
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {filteredGroups.length === 0 && (
          <div className="text-center p-4 text-[11px] text-slate-400 font-sans">
            No modules found matching your search.
          </div>
        )}
      </nav>

      {/* Active Role Status - Bottom Panel matching current logged-in person */}
      {(() => {
        const displayName = userName || "Kevin Nyabuto";
        const displayTitle = userTitle || (role === "SUPER_ADMIN" || role === "SUPERADMIN" ? "Super Admin" : role.replace(/_/g, " "));
        const displayPhoto = getProfilePhotoUrl(displayName, undefined, role, userPhotoUrl);
        
        const matchingStaff = liveStaff.find((s: any) =>
          (userCode && (s.employeeNo?.toLowerCase() === userCode.toLowerCase() || s.id === userCode)) ||
          (userName && s.fullName?.toLowerCase() === userName?.toLowerCase())
        );
        const resolvedTitle = matchingStaff ? formatDualRoleTitle(matchingStaff, displayTitle) : displayTitle;

        return (
          <div className="p-3 border-t border-slate-200/80 bg-slate-50/95 shrink-0 select-none sticky bottom-0 z-10 shadow-xs pb-[max(env(safe-area-inset-bottom),0.75rem)] space-y-2">
            <button
              type="button"
              id="sidebar-user-profile-btn"
              onClick={() => {
                onOpenProfile?.();
                onMobileClose?.();
              }}
              title={onOpenProfile ? "Click to view Account Profile Dossier" : undefined}
              className={`w-full flex items-center gap-2.5 text-left group/acc rounded-xl p-2 bg-white/70 hover:bg-white border border-slate-200/60 shadow-3xs transition-all ${
                onOpenProfile ? "cursor-pointer" : ""
              }`}
            >
              {/* User Profile Photo (matching top-right navigation photo) */}
              <div className="w-9 h-9 rounded-full bg-slate-800 text-white overflow-hidden shadow-xs shrink-0 border border-slate-200 group-hover/acc:ring-2 group-hover/acc:ring-blue-500/50 transition-all flex items-center justify-center">
                <img
                  src={displayPhoto}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Account Identity Text Stack: Name, Role, and Active Status */}
              <div className="min-w-0 flex-1 flex flex-col justify-center">
                <p className="text-[12px] font-bold text-slate-900 leading-tight truncate group-hover/acc:text-blue-900 transition-colors">
                  {displayName}
                </p>
                <p className="text-[10px] text-slate-500 font-semibold leading-tight truncate mt-0.5" title={resolvedTitle}>
                  {resolvedTitle}
                </p>
                <div className="flex items-center gap-1.5 mt-1 leading-none">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0 inline-block animate-pulse" />
                  <span className="text-[9.5px] text-emerald-600 font-bold tracking-tight">
                    Session Active
                  </span>
                </div>
              </div>
            </button>

            {/* Clean Full-Width Logout Action Button (Intelligent, Mobile-Optimized) */}
            {onLogout && (
              <button
                type="button"
                id="sidebar-signout-btn"
                onClick={() => {
                  if (window.confirm("Are you sure you want to sign out of Eastport College ERP?")) {
                    onLogout();
                  }
                }}
                title="Sign Out / Logout of Eastport College ERP"
                className="w-full flex items-center justify-center gap-2 py-2 px-3 text-xs font-bold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 active:bg-rose-200 rounded-xl border border-rose-200/70 transition-all cursor-pointer shadow-3xs active:scale-[0.98]"
                aria-label="Logout"
              >
                <LogOut className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                <span>Sign Out of ERP</span>
              </button>
            )}
          </div>
        );
      })()}
        </div>
    </aside>
    </>
  );
}
