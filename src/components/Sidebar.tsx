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
  Globe,
  Coins,
  DollarSign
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
  targetTab?: string;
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
    "ACADEMIC": false,
    "FINANCE": false,
    "ADMINISTRATION": false,
    "STUDENT SERVICES": false,
    "GOVERNANCE & SYSTEMS": false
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
      name: "Overview",
      modules: [
        { id: "dashboard", name: "System Developer Cockpit", icon: LayoutDashboard, rolesAllowed: ["System Developer"] },
        { id: "user_portal_gateway", name: "User App Portal", icon: ShieldCheck, rolesAllowed: ["System Developer", "Super Admin"] }
      ]
    },
    {
      name: "ACADEMIC",
      modules: [
        { id: "academics", name: "Departments & Programs", icon: BookOpen, rolesAllowed: ["System Developer"] },
        { id: "timetabling", name: "Timetables & Slots", icon: CalendarClock, rolesAllowed: ["System Developer"] },
        { id: "assignments", name: "LMS / E-Learning", icon: ClipboardList, rolesAllowed: ["System Developer"] },
        { id: "library", name: "Library & E-Resources", icon: Book, rolesAllowed: ["System Developer"] },
        { id: "attendance", name: "Lecture & Lab Rollbook", icon: CheckSquare, rolesAllowed: ["System Developer"] },
        { id: "exams", name: "Exams & Transcripts", icon: Award, rolesAllowed: ["System Developer"] },
        { id: "alumni", name: "Graduation & Alumni", icon: GraduationCap, rolesAllowed: ["System Developer"] }
      ]
    },
    {
      name: "FINANCE",
      modules: [
        { id: "finance_ledger", name: "Fees & Tuition Billing", icon: CreditCard, rolesAllowed: ["System Developer"] },
        { id: "finance_treasury", name: "Receipts, Debtors & Banking", icon: Coins, rolesAllowed: ["System Developer"] },
        { id: "finance_accounts", name: "General Ledger & Payables", icon: DollarSign, rolesAllowed: ["System Developer"] },
        { id: "procurement", name: "Procurement & Supply Chain", icon: Truck, rolesAllowed: ["System Developer"] },
        { id: "inventory", name: "Inventory & Assets", icon: Package, rolesAllowed: ["System Developer"] }
      ]
    },
    {
      name: "ADMINISTRATION",
      modules: [
        { id: "admissions", name: "Admissions & Enrolment", icon: UserPlus, rolesAllowed: ["System Developer"] },
        { id: "students", name: "Students & Sponsors", icon: Users, rolesAllowed: ["System Developer"] },
        { id: "teachers", name: "Staff & Human Resources", icon: Briefcase, rolesAllowed: ["System Developer"] },
        { id: "reception", name: "Front Desk & Visitors", icon: PhoneCall, rolesAllowed: ["System Developer"] }
      ]
    },
    {
      name: "STUDENT SERVICES",
      modules: [
        { id: "transport", name: "Transport & Fleet", icon: Bus, rolesAllowed: ["System Developer"] },
        { id: "hostel", name: "Hostels & Residence", icon: Bed, rolesAllowed: ["System Developer"] },
        { id: "meals", name: "Meals & Cafeteria", icon: Utensils, rolesAllowed: ["System Developer"] },
        { id: "events", name: "Events & Calendar", icon: Calendar, rolesAllowed: ["System Developer"] },
        { id: "communication", name: "Communication", icon: MessageSquare, rolesAllowed: ["System Developer"] },
        { id: "discipline", name: "Welfare, Health & Records", icon: HeartPulse, rolesAllowed: ["System Developer"] }
      ]
    },
    {
      name: "GOVERNANCE & SYSTEMS",
      modules: [
        { id: "administration", name: "Governance & Access", icon: Shield, rolesAllowed: ["System Developer"] },
        { id: "reports", name: "Reports & Data Import", icon: BarChart3, rolesAllowed: ["System Developer"] },
        { id: "developer_controls", name: "Developer & Feature Flags", icon: Wrench, rolesAllowed: ["System Developer"] },
        { id: "website_cms", name: "Website CMS & Live View", icon: Globe, rolesAllowed: ["System Developer", "Super Admin"] },
        { id: "settings", name: "College Engine Settings", icon: Settings, rolesAllowed: ["System Developer"] },
        { id: "accreditation", name: "Accreditation & Licensing", icon: Award, rolesAllowed: ["System Developer", "Super Admin", "School Admin", "School Director", "Principal", "Principal / Director"] }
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
      name: "ACADEMIC",
      modules: [
        { id: "academics", name: "Departments & Programs", icon: BookOpen, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] },
        { id: "library", name: "Library & E-Resources", icon: Book, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] },
        { id: "alumni", name: "Graduation & Alumni", icon: GraduationCap, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] }
      ]
    },
    {
      name: "FINANCE",
      modules: [
        { id: "finance_ledger", name: "Fees & Tuition Billing", icon: CreditCard, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] },
        { id: "finance_treasury", name: "Receipts, Debtors & Banking", icon: Coins, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] },
        { id: "finance_accounts", name: "General Ledger & Payables", icon: DollarSign, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] },
        { id: "procurement", name: "Procurement & Supply Chain", icon: Truck, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] },
        { id: "inventory", name: "Inventory & Assets", icon: Package, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] }
      ]
    },
    {
      name: "ADMINISTRATION",
      modules: [
        { id: "admissions", name: "Admissions & Enrolment", icon: UserPlus, rolesAllowed: ["Super Admin", "System Developer", "School Admin", "Principal", "Principal / Director", "School Director", "Accountant / Bursar", "Accountant", "Bursar", "Dean of Studies", "Examination Master", "Marketer"] },
        { id: "students", name: "Students & Sponsors", icon: Users, rolesAllowed: ["Super Admin", "System Developer", "School Admin", "Principal", "Principal / Director", "School Director", "Accountant / Bursar", "Accountant", "Bursar", "Dean of Studies", "Examination Master"] },
        { id: "teachers", name: "Staff & Human Resources", icon: Briefcase, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] },
        { id: "reception", name: "Front Desk & Visitors", icon: PhoneCall, rolesAllowed: ["Super Admin", "System Developer", "School Admin", "Principal", "Principal / Director", "School Director"] }
      ]
    },
    {
      name: "STUDENT SERVICES",
      modules: [
        { id: "transport", name: "Transport & Fleet", icon: Bus, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] },
        { id: "hostel", name: "Hostels & Residence", icon: Bed, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] },
        { id: "meals", name: "Meals & Cafeteria", icon: Utensils, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] },
        { id: "events", name: "Events & Calendar", icon: Calendar, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] },
        { id: "communication", name: "Communication", icon: MessageSquare, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] },
        { id: "discipline", name: "Welfare, Health & Records", icon: HeartPulse, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] }
      ]
    },
    {
      name: "GOVERNANCE & SYSTEMS",
      modules: [
        { id: "administration", name: "Governance & Access", icon: Shield, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] },
        { id: "reports", name: "Reports & TVETA Analytics", icon: BarChart3, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] },
        { id: "settings", name: "College Settings", icon: Settings, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] },
        { id: "accreditation", name: "Accreditation & Licensing", icon: Award, rolesAllowed: ["School Admin", "Principal", "Principal / Director"] }
      ]
    }
  ];

  const standardGroups: ModuleGroup[] = [
    {
      name: "Overview",
      modules: [
        { id: "dashboard", name: "Dashboard", icon: LayoutDashboard, rolesAllowed: ["Super Admin", "System Developer", "School Admin", "Principal", "Principal / Director", "Deputy Principal", "Academic Dean", "Accountant / Bursar", "Teacher", "Class Teacher", "Parent / Guardian", "Student", "Librarian", "Store Manager", "Transport Manager", "Hostel Warden", "Nurse / Clinic Officer", "Receptionist", "Security Guard", "System Auditor"] },
        { id: "user_portal_gateway", name: "User App Portal", icon: ShieldCheck, rolesAllowed: ["System Developer", "Super Admin"] }
      ]
    },
    {
      name: "ACADEMIC",
      modules: [
        { id: "academics", name: "Departments & Programs", icon: BookOpen, rolesAllowed: ["School Admin", "Principal", "Principal / Director", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher", "Student", "Parent / Guardian", "System Auditor"] },
        { id: "timetabling", name: "Timetables & Slots", icon: CalendarClock, rolesAllowed: ["School Admin", "Principal", "Principal / Director", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher", "Student", "Parent / Guardian", "System Auditor"] },
        { id: "assignments", name: "LMS / E-Learning", icon: ClipboardList, rolesAllowed: ["School Admin", "Principal", "Principal / Director", "Academic Dean", "Teacher", "Class Teacher", "Parent / Guardian", "Student"] },
        { id: "library", name: "Library & E-Resources", icon: Book, rolesAllowed: ["School Admin", "Principal", "Principal / Director", "Librarian", "Teacher", "Class Teacher", "Student", "Parent / Guardian", "System Auditor"] },
        { id: "attendance", name: "Lecture & Lab Rollbook", icon: CheckSquare, rolesAllowed: ["School Admin", "Principal", "Principal / Director", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher", "System Auditor"] },
        { id: "exams", name: "Exams & Transcripts", icon: Award, rolesAllowed: ["School Admin", "Principal", "Principal / Director", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher", "Parent / Guardian", "Student", "System Auditor"] },
        { id: "alumni", name: "Graduation & Alumni", icon: GraduationCap, rolesAllowed: ["Super Admin", "System Developer", "Principal Super Admin", "School Admin", "Principal", "Principal / Director", "School Director", "Deputy Principal", "Academic Dean", "Dean of Studies", "Examination Master", "Accountant / Bursar", "Accountant", "Bursar", "Teacher", "Class Teacher", "Librarian", "Store Manager", "Hostel Warden", "Nurse / Clinic Officer", "Receptionist", "System Auditor", "Student", "Parent / Guardian"] }
      ]
    },
    {
      name: "FINANCE",
      modules: [
        { id: "finance_ledger", name: "Fees & Tuition Billing", icon: CreditCard, rolesAllowed: ["School Admin", "Principal", "Principal / Director", "Accountant / Bursar", "Parent / Guardian", "Student", "System Auditor"] },
        { id: "finance_treasury", name: "Receipts, Debtors & Banking", icon: Coins, rolesAllowed: ["School Admin", "Principal", "Principal / Director", "Accountant / Bursar", "System Auditor"] },
        { id: "finance_accounts", name: "General Ledger & Payables", icon: DollarSign, rolesAllowed: ["School Admin", "Principal", "Principal / Director", "Accountant / Bursar", "System Auditor"] },
        { id: "procurement", name: "Procurement & Supply Chain", icon: Truck, rolesAllowed: ["School Admin", "Principal", "Principal / Director", "Accountant / Bursar", "Store Manager", "System Auditor"] },
        { id: "inventory", name: "Inventory & Assets", icon: Package, rolesAllowed: ["School Admin", "Store Manager", "Accountant / Bursar", "Principal", "Principal / Director", "System Auditor"] }
      ]
    },
    {
      name: "ADMINISTRATION",
      modules: [
        { id: "admissions", name: "Admissions & Enrolment", icon: UserPlus, rolesAllowed: ["Super Admin", "System Developer", "School Admin", "Principal", "Principal / Director", "School Director", "Deputy Principal", "Academic Dean", "Dean of Studies", "Examination Master", "Accountant / Bursar", "Accountant", "Bursar", "Receptionist", "Marketer", "System Auditor"] },
        { id: "students", name: "Students & Sponsors", icon: Users, rolesAllowed: ["Super Admin", "System Developer", "School Admin", "Principal", "Principal / Director", "School Director", "Deputy Principal", "Academic Dean", "Dean of Studies", "Examination Master", "Accountant / Bursar", "Accountant", "Bursar", "Teacher", "Class Teacher", "Receptionist", "System Auditor"] },
        { id: "teachers", name: "Staff & Human Resources", icon: Briefcase, rolesAllowed: ["School Admin", "Principal", "Principal / Director", "Deputy Principal", "Academic Dean", "System Auditor"] },
        { id: "reception", name: "Front Desk & Visitors", icon: PhoneCall, rolesAllowed: ["School Admin", "Principal", "Principal / Director", "Deputy Principal", "Receptionist", "Marketer", "System Auditor"] },
        { id: "staff_leave", name: "Staff Leave Portal", icon: Calendar, rolesAllowed: ["Accountant / Bursar", "Teacher", "Class Teacher", "Librarian", "Store Manager", "Transport Manager", "Hostel Warden", "Nurse / Clinic Officer", "Receptionist", "Security Guard"] },
        { id: "visitor_gate_book", name: "Visitor Gate Book", icon: UserCheck, rolesAllowed: ["Security Guard"] },
        { id: "admin_attendance", name: "Gate Biometric Attendance", icon: Fingerprint, rolesAllowed: ["Security Guard"] }
      ]
    },
    {
      name: "STUDENT SERVICES",
      modules: [
        { id: "transport", name: "Transport & Fleet", icon: Bus, rolesAllowed: ["School Admin", "Principal", "Principal / Director", "Transport Manager", "Parent / Guardian", "Student", "System Auditor"] },
        { id: "hostel", name: "Hostels & Residence", icon: Bed, rolesAllowed: ["School Admin", "Principal", "Principal / Director", "Hostel Warden", "Parent / Guardian", "Student", "System Auditor"] },
        { id: "meals", name: "Meals & Cafeteria", icon: Utensils, rolesAllowed: ["School Admin", "Principal", "Principal / Director", "Hostel Warden", "Store Manager", "Receptionist", "Parent / Guardian", "Student", "System Auditor"] },
        { id: "events", name: "Events & Calendar", icon: Calendar, rolesAllowed: ["School Admin", "Principal", "Principal / Director", "Deputy Principal", "Academic Dean", "Accountant / Bursar", "Teacher", "Class Teacher", "Parent / Guardian", "Student", "Librarian", "Store Manager", "Transport Manager", "Hostel Warden", "Nurse / Clinic Officer", "Receptionist", "Security Guard", "System Auditor"] },
        { id: "communication", name: "Communication", icon: MessageSquare, rolesAllowed: ["School Admin", "Principal", "Principal / Director", "Deputy Principal", "Academic Dean", "Accountant / Bursar", "Teacher", "Class Teacher", "Parent / Guardian", "Student", "Librarian", "Store Manager", "Transport Manager", "Hostel Warden", "Nurse / Clinic Officer", "Receptionist", "Security Guard", "System Auditor"] },
        { id: "discipline", name: "Welfare, Health & Records", icon: HeartPulse, rolesAllowed: ["School Admin", "Principal", "Principal / Director", "Deputy Principal", "Academic Dean", "Class Teacher", "Teacher", "System Auditor"] },
        { id: "health", name: "Health / Clinic", icon: HeartPulse, rolesAllowed: ["Nurse / Clinic Officer", "Parent / Guardian", "Student"] }
      ]
    },
    {
      name: "GOVERNANCE & SYSTEMS",
      modules: [
        { id: "administration", name: "Governance & Access", icon: Shield, rolesAllowed: ["Super Admin", "System Developer", "School Admin", "Principal", "Principal / Director", "System Auditor"] },
        { id: "reports", name: "Reports & Data Import", icon: BarChart3, rolesAllowed: ["School Admin", "Principal", "Principal / Director", "Deputy Principal", "Academic Dean", "Accountant / Bursar", "System Auditor", "System Developer"] },
        { id: "developer_controls", name: "Developer & Feature Flags", icon: Wrench, rolesAllowed: ["System Developer"] },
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
      if (
        mod.id === "finance_ledger" ||
        mod.id === "finance_treasury" ||
        mod.id === "finance_accounts" ||
        mod.id === "fees" ||
        mod.id === "finance_overview"
      ) {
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
          if (!["dashboard", "finance_ledger", "finance_treasury", "finance_accounts", "procurement", "inventory", "students", "parents", "admissions", "staff_leave", "events", "communication", "reports", "alumni"].includes(mod.id)) return false;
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

          {/* Quick Module Search Filter */}
          <div className="px-3 py-2.5 border-b border-slate-200/70 bg-slate-50/70 shrink-0">
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Quick search modules..."
                className="w-full bg-white border border-slate-200/90 pl-8 pr-7 py-1.5 rounded-xl text-[11.5px] font-medium text-slate-700 placeholder-slate-400 focus:border-[#00a2e8] focus:ring-2 focus:ring-[#00a2e8]/15 outline-hidden transition-all"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
                  className="absolute right-2 text-slate-400 hover:text-slate-600 cursor-pointer p-0.5 rounded-full hover:bg-slate-100"
                  title="Clear module filter"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

      {/* Scroller / Navigation Tree with Eastport International College categorizations */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-2.5 pb-4 space-y-3 font-sans text-[11.5px] scrollbar-thin">
        {filteredGroups.map(group => {
          const sectionName = group.name;

          return (
            <div key={group.name} className="space-y-1">
              {/* Header */}
              {group.name !== "Overview" && (
                <button
                  type="button"
                  onClick={() => toggleGroup(group.name)}
                  className="w-full flex items-center justify-between text-[9.5px] font-extrabold text-slate-400/90 uppercase tracking-[0.11em] py-1.5 px-2.5 hover:text-[#1b2a6b] transition-colors mt-1 rounded-lg hover:bg-slate-100/60 cursor-pointer"
                >
                  <span className="flex items-center gap-1.5">
                    <span>{sectionName}</span>
                    {collapsedGroups[group.name] && (
                      <span className="text-[9px] font-mono bg-slate-100 text-slate-500 px-1.5 py-0.2 rounded-full">
                        {group.modules.length}
                      </span>
                    )}
                  </span>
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

                    const getModuleSubItems = (modId: string): SidebarSubItem[] => {
                      const isLearnerOrParent = role === "Student" || role === "Parent / Guardian" || role === "Parent";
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
                      if (modId === "students") {
                        return [
                          { key: "students_dir", label: "Students Directory", count: studentsCount, targetTab: "students" },
                          { key: "student_onboarding", label: "New Student Onboarding", targetTab: "student_onboarding" },
                          { key: "parents_dir", label: "Sponsors & Contacts", count: liveParents.length, targetTab: "parents" },
                        ];
                      }
                      if (modId === "teachers") {
                        return [
                          { key: "lecturers", label: "Lecturers & Faculty", count: teachersCount, targetTab: "teachers" },
                          { key: "non_teaching", label: "Non-Teaching Staff", count: nonTeachingCount, targetTab: "non_teaching_staff" },
                          { key: "staff_leave", label: "Staff Leave Portal", targetTab: "staff_leave" },
                          { key: "admin_attendance", label: "Gate Biometric Log", targetTab: "admin_attendance" },
                        ];
                      }
                      if (modId === "reception") {
                        return [
                          { key: "reception_desk", label: "Front Office & Calls", targetTab: "reception" },
                          { key: "visitor_gate", label: "Visitor Gate Book", targetTab: "visitor_gate_book" },
                        ];
                      }
                      if (modId === "academics") {
                        return [
                          { key: "courses", label: "Programmes Catalog" },
                          { key: "alignment", label: "TVET & CDACC Matrix" },
                          { key: "subjects", label: "Course Units & Modules" },
                          { key: "classes", label: "Cohorts & Intakes" },
                          { key: "exam_cards", label: "Exam Access Rules" },
                        ];
                      }
                      if (modId === "timetabling") {
                        return [
                          { key: "official-schedules", label: "Official Schedules" },
                          { key: "grid", label: "Master Grid" },
                          { key: "exam", label: "Exam Timetable" },
                          { key: "conflict-checker", label: "Conflict Checker" },
                          { key: "substitutions", label: "Substitutions" },
                          { key: "setup", label: "Timetable Setup" },
                        ];
                      }
                      if (modId === "alumni") {
                        const baseAlumni: SidebarSubItem[] = [
                          { key: "graduation_list", label: "Graduation List" },
                          { key: "graduation_postings", label: "Graduation Postings" },
                          { key: "directory", label: "Alumni Directory", count: alumniCount },
                          { key: "clearance_hub", label: "e-Clearance Hub" },
                        ];
                        if (!isLearnerOrParent) {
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
                      if (modId === "reports") {
                        const reportSubs: SidebarSubItem[] = [
                          { key: "reports_hub", label: "Reports & Analytics", targetTab: "reports" },
                        ];
                        if (!["Student", "Parent", "Parent / Guardian"].includes(role)) {
                          reportSubs.push({ key: "data_import", label: "Excel Data Import", targetTab: "data_import" });
                        }
                        return reportSubs;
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
                      if (modId === "discipline") {
                        if (isLearnerOrParent || ((role === "Teacher" || role === "Class Teacher") && !isSuperAdmin && !isSystemDeveloper)) {
                          return [];
                        }
                        return [
                          { key: "discipline_log", label: "Discipline Records", targetTab: "discipline" },
                          { key: "health_clinic", label: "Health & Clinic", targetTab: "health" },
                          { key: "documents_vault", label: "College Documents", targetTab: "documents" },
                        ];
                      }
                      if (modId === "finance_ledger" || modId === "fees") {
                        if (isLearnerOrParent) {
                          return [
                            { key: "statements", label: "Fee Statements" },
                            { key: "course_fees", label: "Course Tuition Catalog" },
                            { key: "mpesa_stk_history", label: "M-Pesa STK History" },
                          ];
                        }
                        return [
                          { key: "course_fees", label: "Courses & Tuition", targetTab: "finance_ledger" },
                          { key: "standard_fees", label: "Institutional Fee Matrix", targetTab: "finance_ledger" },
                          { key: "fee_structures", label: "Fee Structures (TVETA)", targetTab: "finance_ledger" },
                          { key: "invoicing", label: "Cohort Invoicing", targetTab: "finance_ledger" },
                        ];
                      }
                      if (modId === "finance_treasury") {
                        return [
                          { key: "payments", label: "Cashier Desk & STK", targetTab: "finance_ledger" },
                          { key: "mpesa_stk_history", label: "M-Pesa STK Audit", targetTab: "finance_ledger" },
                          { key: "statements", label: "Statements & Clearance", targetTab: "finance_ledger" },
                          { key: "debtors", label: "Arrears & Debtors", targetTab: "finance_ledger" },
                          { key: "bank_reconciliation", label: "Bank Reconciliation", targetTab: "finance_ledger" },
                        ];
                      }
                      if (modId === "finance_accounts") {
                        return [
                          { key: "expenses", label: "Expenses & Payables", targetTab: "finance_ledger" },
                          { key: "other_income", label: "Non-Tuition Grants", targetTab: "finance_ledger" },
                          { key: "financial_statements", label: "P&L Statements", targetTab: "finance_ledger" },
                          { key: "journal_entries", label: "GL Journal Vouchers", targetTab: "finance_ledger" },
                        ];
                      }
                      if (modId === "procurement") {
                        return [
                          { key: "requisition", label: "Requisitions & LPOs" },
                          { key: "delivery", label: "Deliveries & GRNs" },
                          { key: "contract", label: "Contracts & Tenders" },
                          { key: "reports", label: "Procurement Reports" },
                        ];
                      }
                      if (modId === "inventory") {
                        return [
                          { key: "ledger", label: "Asset & Stock Ledger" },
                          { key: "register", label: "Register New Asset" },
                        ];
                      }
                      if (modId === "exams") {
                        if (isLearnerOrParent) {
                          return [
                            { key: "student_scorecard", label: "My Official Transcript" },
                            { key: "exam_schedule", label: "Exam Schedule" },
                            { key: "merit_list", label: "Cohort Standing" },
                            { key: "subject_distribution", label: "Subject Mastery" },
                            { key: "trends_targets", label: "Growth & Targets" },
                            { key: "ledger", label: "My Marks History" },
                            { key: "exam_access_cards", label: "Exam Access ID Cards", targetTab: "exam_access_cards" },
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
                          { key: "exam_access_cards", label: "Exam Access ID Cards", targetTab: "exam_access_cards" },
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
                    const hasSplitTargets = hasDropdown && subItems.some((s) => Boolean(s.targetTab));
                    const activeSplitMatch = hasSplitTargets
                      ? subItems.find((s, idx) => {
                          const effTab = s.targetTab || mod.id;
                          if (effTab !== currentTab) return false;
                          if (effTab === "finance_ledger" || effTab === "fees") {
                            return activeSubTab ? activeSubTab === s.key : (mod.id === "finance_ledger" && idx === 0);
                          }
                          return true;
                        })
                      : undefined;
                    const isActive = hasSplitTargets ? Boolean(activeSplitMatch) : currentTab === mod.id;
                    const isDropdownOpen = hasDropdown && (expandedDropdowns[mod.id] !== undefined ? expandedDropdowns[mod.id] : isActive);

                    return (
                      <div key={mod.id} className="space-y-0.5">
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            id={`sidebar-link-${mod.id}`}
                            onClick={() => {
                              if (hasDropdown) {
                                if (isActive) {
                                  setExpandedDropdowns((prev) => ({ ...prev, [mod.id]: !isDropdownOpen }));
                                } else {
                                  setExpandedDropdowns({ [mod.id]: true });
                                  const firstSub = subItems[0];
                                  if (firstSub && onSubTabChange) {
                                    onSubTabChange(firstSub.targetTab || mod.id, firstSub.key);
                                  } else {
                                    onTabChange(firstSub?.targetTab || mod.id);
                                  }
                                }
                              } else {
                                setExpandedDropdowns({});
                                onTabChange(mod.id);
                                onMobileClose?.();
                              }
                            }}
                            className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl transition-all duration-150 text-left group cursor-pointer ${
                              isActive
                                ? "bg-gradient-to-r from-[#1b2a6b] to-[#233789] text-white font-semibold shadow-sm"
                                : "text-slate-600 hover:bg-slate-100/80 hover:text-[#1b2a6b]"
                            }`}
                          >
                            <span className="flex items-center gap-2.5 min-w-0">
                              {Icon && (
                                <span
                                  className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                                    isActive
                                      ? "bg-white/15 text-[#38bdf8]"
                                      : "bg-slate-100/90 text-slate-500 group-hover:bg-[#1b2a6b]/10 group-hover:text-[#1b2a6b]"
                                  }`}
                                >
                                  <Icon className="w-3.5 h-3.5" />
                                </span>
                              )}
                              <span className="truncate text-[11.5px]">{mod.name}</span>
                            </span>
                            {hasDropdown && (
                              <span className={`shrink-0 transition-transform ${isActive ? "text-sky-200" : "text-slate-400 group-hover:text-[#1b2a6b]"}`}>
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
                          <div className="ml-5 pl-2.5 border-l-2 border-[#00a2e8]/25 space-y-0.5 py-0.5">
                            {subItems.map((sub, idx) => {
                              const effTab = sub.targetTab || mod.id;
                              const isSubActive =
                                currentTab === effTab &&
                                (!sub.targetTab || effTab === "finance_ledger" || effTab === "fees"
                                  ? activeSubTab
                                    ? activeSubTab === sub.key
                                    : isActive && idx === 0
                                  : true);
                              return (
                                <button
                                  key={`${mod.id}-${sub.key}`}
                                  type="button"
                                  id={`sidebar-sublink-${mod.id}-${sub.key}`}
                                  onClick={() => {
                                    if (onSubTabChange) {
                                      onSubTabChange(effTab, sub.key);
                                    } else {
                                      onTabChange(effTab);
                                    }
                                    onMobileClose?.();
                                  }}
                                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[11px] transition-all cursor-pointer text-left ${
                                    isSubActive
                                      ? "bg-sky-50 text-[#1b2a6b] font-bold border border-sky-200/70 shadow-2xs"
                                      : "text-slate-600 hover:bg-slate-100/80 hover:text-[#1b2a6b] border border-transparent"
                                  }`}
                                >
                                  <span className="flex items-center gap-1.5 min-w-0">
                                    <span
                                      className={`w-1.5 h-1.5 rounded-full shrink-0 transition-colors ${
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

      {/* Active Role Status - Compact Executive Bottom Dock */}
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
          <div className="p-2.5 border-t border-slate-200/80 bg-slate-50/95 shrink-0 select-none sticky bottom-0 z-10 pb-[max(env(safe-area-inset-bottom),0.625rem)]">
            <div className="flex items-center gap-2 rounded-xl p-1.5 bg-white border border-slate-200/80 shadow-3xs">
              <button
                type="button"
                id="sidebar-user-profile-btn"
                onClick={() => {
                  onOpenProfile?.();
                  onMobileClose?.();
                }}
                title={onOpenProfile ? "Click to view Account Profile Dossier" : undefined}
                className={`flex-1 min-w-0 flex items-center gap-2 text-left group/acc rounded-lg p-1 hover:bg-slate-50 transition-all ${
                  onOpenProfile ? "cursor-pointer" : ""
                }`}
              >
                <div className="relative shrink-0">
                  <div className="w-8 h-8 rounded-full bg-slate-800 text-white overflow-hidden border border-slate-200 group-hover/acc:ring-2 group-hover/acc:ring-[#00a2e8]/50 transition-all flex items-center justify-center">
                    <img
                      src={displayPhoto}
                      alt={displayName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white" title="Session Active" />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-[11.5px] font-bold text-slate-900 leading-tight truncate group-hover/acc:text-[#1b2a6b] transition-colors">
                    {displayName}
                  </p>
                  <p className="text-[10px] text-slate-500 font-medium leading-tight truncate mt-0.5" title={resolvedTitle}>
                    {resolvedTitle}
                  </p>
                </div>
              </button>

              {onLogout && (
                <button
                  type="button"
                  id="sidebar-signout-btn"
                  onClick={() => {
                    if (window.confirm("Are you sure you want to sign out of Eastport College ERP?")) {
                      onLogout();
                    }
                  }}
                  title="Sign Out of Eastport College ERP"
                  className="shrink-0 p-2 text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg border border-rose-200/70 transition-all cursor-pointer active:scale-95"
                  aria-label="Logout"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        );
      })()}
        </div>
    </aside>
    </>
  );
}
