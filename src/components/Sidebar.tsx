/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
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
import { canAccessFinance, isTopSystemAdmin } from "../lib/accessControl";

interface SidebarProps {
  currentTab: string;
  onTabChange: (tab: string) => void;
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
  onTabChange,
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
  const [collapsedGroups, setCollapsedGroups] = useState<{ [key: string]: boolean }>({
    "Academic Core": false,
    "Core Admin": false,
    "Financials & Assets": false,
    "Student Services": false,
    "Welfare & Comms": false,
    "System": false
  });

  // Dynamic live calculations from canonical database
  const liveStudents = EastportCollegeDatabase.get<any[]>("students") || [];
  const studentsCount = liveStudents.length;

  const liveParents = EastportCollegeDatabase.get<any[]>("parents") || [];
  const parentsCount = liveParents.length;

  const liveStaff = EastportCollegeDatabase.get<any[]>("staff") || [];
  const teachersCount = liveStaff.filter(s => s.type === "Teaching" || s.type === "TEACHING").length;
  const nonTeachingCount = liveStaff.filter(s => s.type === "Non-Teaching" || s.type === "NON_TEACHING").length;

  const liveAlumni = EastportCollegeDatabase.get<any[]>("alumni_records") || [];
  const alumniCount = liveAlumni.length > 0 ? liveAlumni.length : 14;

  const isSystemDeveloper =
    role === "System Developer" ||
    role === UserRole.SYSTEM_DEVELOPER ||
    role?.toLowerCase().includes("developer") ||
    userName?.toLowerCase().includes("nyabuto") ||
    userCode === "DEV-001" ||
    userCode === "DEV001";

  const isSuperAdmin =
    role === "Super Admin" ||
    role === UserRole.SUPER_ADMIN ||
    role?.toLowerCase().includes("super admin") ||
    userName?.toLowerCase().includes("obiye") ||
    userCode === "ADM-OBIYE-001";

  const isDirector =
    role === "School Director" ||
    role === UserRole.DIRECTOR ||
    role?.toLowerCase().includes("director") ||
    userName?.toLowerCase().includes("terer") ||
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
     role?.toLowerCase().includes("principal") ||
     userName?.toLowerCase().includes("mutai"));

  const developerGroups: ModuleGroup[] = [
    {
      name: "System Architecture & Engineering",
      modules: [
        { id: "dashboard", name: "System Developer Cockpit", icon: LayoutDashboard, rolesAllowed: ["System Developer"] },
        { id: "user_portal_gateway", name: "User Portal Gateway", icon: ShieldCheck, rolesAllowed: ["System Developer", "Super Admin"] },
        { id: "user_accounts", name: "User Accounts & Security", icon: Users, rolesAllowed: ["System Developer", "Super Admin"] },
        { id: "developer_controls", name: "Developer & Feature Flags", icon: Wrench, rolesAllowed: ["System Developer"] },
        { id: "data_consistency", name: "Data Consistency Hub", icon: ShieldCheck, rolesAllowed: ["System Developer"] },
        { id: "data_import", name: "Excel Data Import", icon: FileSpreadsheet, rolesAllowed: ["System Developer"] },
        { id: "reports", name: "Telemetry & System Reports", icon: BarChart3, rolesAllowed: ["System Developer"] },
        { id: "administration", name: "Admin & Access Matrix", icon: Shield, rolesAllowed: ["System Developer"] },
        { id: "sms_otp", name: "SMS OTP & 2FA Gateways", icon: Lock, rolesAllowed: ["System Developer"] },
        { id: "website_cms", name: "Website CMS & Live View", icon: Globe, rolesAllowed: ["System Developer", "Super Admin"] },
        { id: "settings", name: "College Engine Settings", icon: Settings, rolesAllowed: ["System Developer"] }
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
        { id: "alumni", name: "Alumni & Clearance", icon: GraduationCap, rolesAllowed: ["System Developer"] }
      ]
    },
    {
      name: "College Operations",
      modules: [
        { id: "students", name: "Students Directory", icon: Users, rolesAllowed: ["System Developer"] },
        { id: "student_onboarding", name: "Existing Scholars Onboarding", icon: UserCheck, rolesAllowed: ["System Developer"] },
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
        { id: "dashboard", name: "Executive & Lecturer Desk", icon: LayoutDashboard, rolesAllowed: ["School Admin", "Principal / Director"] }
      ]
    },
    {
      name: "Principal Mutai's Faculty Desk",
      modules: [
        { id: "timetabling", name: "My Timetable & Allocations", icon: CalendarClock, rolesAllowed: ["School Admin", "Principal / Director"] },
        { id: "attendance", name: "Lecture & Lab Rollcall", icon: CheckSquare, rolesAllowed: ["School Admin", "Principal / Director"] },
        { id: "assignments", name: "LMS Coursework & Notes", icon: ClipboardList, rolesAllowed: ["School Admin", "Principal / Director"] },
        { id: "exams", name: "Exams & Transcripts", icon: Award, rolesAllowed: ["School Admin", "Principal / Director"] }
      ]
    },
    {
      name: "Core Admin",
      modules: [
        { id: "visitor_gate_book", name: "Visitor Gate Book", icon: UserCheck, rolesAllowed: ["School Admin", "Principal / Director"] },
        { id: "reception", name: "Reception", icon: PhoneCall, rolesAllowed: ["School Admin", "Principal / Director"] },
        { id: "admissions", name: "Admissions & Enrolment", icon: UserPlus, rolesAllowed: ["School Admin", "Principal / Director"] },
        { id: "student_onboarding", name: "Existing Scholars Onboarding", icon: UserCheck, rolesAllowed: ["School Admin", "Principal / Director"] },
        { id: "students", name: "Students Directory", icon: Users, rolesAllowed: ["School Admin", "Principal / Director"] },
        { id: "parents", name: "Sponsors & Emergency Contacts", icon: Heart, rolesAllowed: ["School Admin", "Principal / Director"] },
        { id: "teachers", name: "Lecturers & Faculty", icon: GraduationCap, rolesAllowed: ["School Admin", "Principal / Director"] },
        { id: "non_teaching_staff", name: "Non-Teaching Staff", icon: Briefcase, rolesAllowed: ["School Admin", "Principal / Director"] },
        { id: "staff_leave", name: "Staff Leave Portal", icon: Calendar, rolesAllowed: ["School Admin", "Principal / Director"] },
        { id: "admin_attendance", name: "Gate Biometric Attendance", icon: Fingerprint, rolesAllowed: ["School Admin", "Principal / Director"] }
      ]
    },
    {
      name: "Academic Core",
      modules: [
        { id: "academics", name: "Departments & Programs", icon: BookOpen, rolesAllowed: ["School Admin", "Principal / Director"] },
        { id: "library", name: "Library & E-Resources", icon: Book, rolesAllowed: ["School Admin", "Principal / Director"] },
        { id: "exam_access_cards", name: "Exam Access ID Cards", icon: IdCard, rolesAllowed: ["School Admin", "Principal / Director"] },
        { id: "alumni", name: "Alumni & Clearance", icon: GraduationCap, rolesAllowed: ["School Admin", "Principal / Director"] }
      ]
    },
    {
      name: "Financials & Assets",
      modules: [
        { id: "finance_ledger", name: "Fees & Finance", icon: CreditCard, rolesAllowed: ["School Admin", "Principal / Director"] },
        { id: "procurement", name: "Procurement & Supply Chain", icon: Truck, rolesAllowed: ["School Admin", "Principal / Director"] },
        { id: "inventory", name: "Inventory & Assets", icon: Package, rolesAllowed: ["School Admin", "Principal / Director"] }
      ]
    },
    {
      name: "Student Services",
      modules: [
        { id: "transport", name: "Transport & Fleet", icon: Bus, rolesAllowed: ["School Admin", "Principal / Director"] },
        { id: "hostel", name: "Hostels & Residence Halls", icon: Bed, rolesAllowed: ["School Admin", "Principal / Director"] },
        { id: "meals", name: "Meals & Cafeteria", icon: Utensils, rolesAllowed: ["School Admin", "Principal / Director"] }
      ]
    },
    {
      name: "Welfare & Comms",
      modules: [
        { id: "discipline", name: "Discipline", icon: AlertTriangle, rolesAllowed: ["School Admin", "Principal / Director"] },
        { id: "health", name: "Health / Clinic", icon: HeartPulse, rolesAllowed: ["School Admin", "Principal / Director"] },
        { id: "events", name: "Events & Calendar", icon: Calendar, rolesAllowed: ["School Admin", "Principal / Director"] },
        { id: "communication", name: "Communication", icon: MessageSquare, rolesAllowed: ["School Admin", "Principal / Director"] },
        { id: "documents", name: "Documents", icon: FolderOpen, rolesAllowed: ["School Admin", "Principal / Director"] }
      ]
    },
    {
      name: "TVETA Governance & Systems",
      modules: [
        { id: "user_accounts", name: "User Accounts & Security", icon: Users, rolesAllowed: ["School Admin", "Principal / Director"] },
        { id: "reports", name: "Reports & TVETA Analytics", icon: BarChart3, rolesAllowed: ["School Admin", "Principal / Director"] },
        { id: "data_import", name: "Excel Data Import", icon: FileSpreadsheet, rolesAllowed: ["School Admin", "Principal / Director"] },
        { id: "administration", name: "Admin & Access Matrix", icon: Shield, rolesAllowed: ["School Admin", "Principal / Director"] },
        { id: "sms_otp", name: "SMS OTP & 2FA Gateways", icon: Lock, rolesAllowed: ["School Admin", "Principal / Director"] },
        { id: "settings", name: "College Settings", icon: Settings, rolesAllowed: ["School Admin", "Principal / Director"] }
      ]
    }
  ];

  const standardGroups: ModuleGroup[] = [
    {
      name: "Overview",
      modules: [
        { id: "dashboard", name: "Dashboard", icon: LayoutDashboard, rolesAllowed: ["Super Admin", "System Developer", "School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Accountant / Bursar", "Teacher", "Class Teacher", "Parent / Guardian", "Student", "Librarian", "Store Manager", "Transport Manager", "Hostel Warden", "Nurse / Clinic Officer", "Receptionist", "Security Guard", "System Auditor"] }
      ]
    },
    {
      name: "Core Admin",
      modules: [
        { id: "visitor_gate_book", name: "Visitor Gate Book", icon: UserCheck, rolesAllowed: ["School Admin", "Principal / Director", "Deputy Principal", "Receptionist", "Security Guard", "System Auditor"] },
        { id: "reception", name: "Reception", icon: PhoneCall, rolesAllowed: ["School Admin", "Principal / Director", "Deputy Principal", "Receptionist", "Marketer", "System Auditor"] },
        { id: "admissions", name: "Admissions & Enrolment", icon: UserPlus, rolesAllowed: ["School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Receptionist", "Marketer", "System Auditor"] },
        { id: "student_onboarding", name: "Existing Scholars Onboarding", icon: UserCheck, rolesAllowed: ["Super Admin", "System Developer", "School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Accountant / Bursar", "Receptionist", "System Auditor"] },
        { id: "students", name: "Students Directory", icon: Users, rolesAllowed: ["School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher", "Receptionist", "System Auditor"] },
        { id: "parents", name: "Sponsors & Emergency Contacts", icon: Heart, rolesAllowed: ["School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher", "Receptionist", "Accountant / Bursar", "System Auditor"] },
        { id: "teachers", name: "Lecturers & Faculty", icon: GraduationCap, rolesAllowed: ["School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "System Auditor"] },
        { id: "non_teaching_staff", name: "Non-Teaching Staff", icon: Briefcase, rolesAllowed: ["School Admin", "Principal / Director", "Deputy Principal", "Accountant / Bursar", "System Auditor"] },
        { id: "staff_leave", name: "Staff Leave Portal", icon: Calendar, rolesAllowed: ["School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Accountant / Bursar", "Teacher", "Class Teacher", "Librarian", "Store Manager", "Transport Manager", "Hostel Warden", "Nurse / Clinic Officer", "Receptionist", "Security Guard", "System Auditor"] },
        { id: "admin_attendance", name: "Gate Biometric Attendance", icon: Fingerprint, rolesAllowed: ["School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Receptionist", "Security Guard", "System Auditor"] }
      ]
    },
    {
      name: "Academic Core",
      modules: [
        { id: "academics", name: "Departments & Programs", icon: BookOpen, rolesAllowed: ["School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher", "Student", "Parent / Guardian", "System Auditor"] },
        { id: "timetabling", name: "Timetables", icon: CalendarClock, rolesAllowed: ["School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher", "Student", "Parent / Guardian", "System Auditor"] },
        { id: "assignments", name: "LMS / E-Learning", icon: ClipboardList, rolesAllowed: ["School Admin", "Principal / Director", "Academic Dean", "Teacher", "Class Teacher", "Parent / Guardian", "Student"] },
        { id: "library", name: "Library & E-Resources", icon: Book, rolesAllowed: ["School Admin", "Principal / Director", "Librarian", "Teacher", "Class Teacher", "Student", "Parent / Guardian", "System Auditor"] },
        { id: "attendance", name: "Lecture & Lab Rollbook", icon: CheckSquare, rolesAllowed: ["School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher", "System Auditor"] },
        { id: "exam_access_cards", name: "Exam Access ID Cards", icon: IdCard, rolesAllowed: ["Super Admin", "System Developer", "School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher", "System Auditor", "Student", "Parent / Guardian"] },
        { id: "exams", name: "Exams & Transcripts", icon: Award, rolesAllowed: ["School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher", "Parent / Guardian", "Student", "System Auditor"] },
        { id: "alumni", name: "Alumni & Clearance", icon: GraduationCap, rolesAllowed: ["Super Admin", "System Developer", "Principal Super Admin", "School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Accountant / Bursar", "Teacher", "Class Teacher", "Librarian", "Store Manager", "Hostel Warden", "Nurse / Clinic Officer", "Receptionist", "System Auditor", "Student"] }
      ]
    },
    {
      name: "Financials & Assets",
      modules: [
        { id: "finance_ledger", name: "Fees & Finance", icon: CreditCard, rolesAllowed: ["School Admin", "Principal / Director", "Accountant / Bursar", "Parent / Guardian", "Student", "System Auditor"] },
        { id: "procurement", name: "Procurement & Supply Chain", icon: Truck, rolesAllowed: ["School Admin", "Principal / Director", "Accountant / Bursar", "Store Manager", "System Auditor"] },
        { id: "inventory", name: "Inventory & Assets", icon: Package, rolesAllowed: ["School Admin", "Store Manager", "Accountant / Bursar", "Principal / Director", "System Auditor"] }
      ]
    },
    {
      name: "Student Services",
      modules: [
        { id: "transport", name: "Transport & Fleet", icon: Bus, rolesAllowed: ["School Admin", "Principal / Director", "Transport Manager", "Parent / Guardian", "Student", "System Auditor"] },
        { id: "hostel", name: "Hostels & Residence Halls", icon: Bed, rolesAllowed: ["School Admin", "Principal / Director", "Hostel Warden", "Parent / Guardian", "Student", "System Auditor"] },
        { id: "meals", name: "Meals & Cafeteria", icon: Utensils, rolesAllowed: ["School Admin", "Principal / Director", "Hostel Warden", "Store Manager", "Receptionist", "Parent / Guardian", "Student", "System Auditor"] }
      ]
    },
    {
      name: "Welfare & Comms",
      modules: [
        { id: "discipline", name: "Discipline", icon: AlertTriangle, rolesAllowed: ["School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Class Teacher", "Teacher", "System Auditor"] },
        { id: "health", name: "Health / Clinic", icon: HeartPulse, rolesAllowed: ["School Admin", "Principal / Director", "Nurse / Clinic Officer", "Parent / Guardian", "Student", "System Auditor"] },
        { id: "events", name: "Events & Calendar", icon: Calendar, rolesAllowed: ["School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Accountant / Bursar", "Teacher", "Class Teacher", "Parent / Guardian", "Student", "Librarian", "Store Manager", "Transport Manager", "Hostel Warden", "Nurse / Clinic Officer", "Receptionist", "Security Guard", "System Auditor"] },
        { id: "communication", name: "Communication", icon: MessageSquare, rolesAllowed: ["School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Accountant / Bursar", "Teacher", "Class Teacher", "Parent / Guardian", "Student", "Librarian", "Store Manager", "Transport Manager", "Hostel Warden", "Nurse / Clinic Officer", "Receptionist", "Security Guard", "System Auditor"] },
        { id: "documents", name: "Documents", icon: FolderOpen, rolesAllowed: ["School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Accountant / Bursar", "Teacher", "Class Teacher", "System Auditor"] }
      ]
    },
    {
      name: "System Reports & Control",
      modules: [
        { id: "user_portal_gateway", name: "User Portal Gateway", icon: ShieldCheck, rolesAllowed: ["Super Admin", "System Developer"] },
        { id: "user_accounts", name: "User Accounts & Security", icon: Users, rolesAllowed: ["Super Admin", "System Developer", "School Admin", "Principal / Director"] },
        { id: "reports", name: "Reports & Analytics", icon: BarChart3, rolesAllowed: ["School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Accountant / Bursar", "System Auditor", "System Developer"] },
        { id: "data_consistency", name: "Data Consistency Hub", icon: ShieldCheck, rolesAllowed: ["Super Admin", "System Developer", "Principal Super Admin", "School Admin", "Principal / Director", "System Auditor"] },
        { id: "data_import", name: "Excel Data Import", icon: FileSpreadsheet, rolesAllowed: ["Super Admin", "System Developer", "School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Accountant / Bursar", "System Auditor"] },
        { id: "administration", name: "Admin & Access Matrix", icon: Shield, rolesAllowed: ["Super Admin", "System Developer", "School Admin", "Principal / Director", "System Auditor"] },
        { id: "developer_controls", name: "Developer & Feature Flags", icon: Wrench, rolesAllowed: ["System Developer"] },
        { id: "sms_otp", name: "SMS OTP & 2FA Gateways", icon: Lock, rolesAllowed: ["Super Admin", "System Developer", "School Admin", "Principal / Director"] },
        { id: "website_cms", name: "Website CMS & Live View", icon: Globe, rolesAllowed: ["Super Admin", "System Developer"] },
        { id: "settings", name: "College Settings", icon: Settings, rolesAllowed: ["Super Admin", "System Developer", "School Admin", "Principal / Director"] }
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
      const matchSearch = mod.name.toLowerCase().includes(searchTerm.toLowerCase());
      const allowedRoles = rolePermissions?.[mod.id] || mod.rolesAllowed;

      // Explicit finance module security: Teachers/instructors do not have access to finance
      if (mod.id === "finance_ledger" || mod.id === "fees" || mod.id === "finance_overview") {
        const canViewFinance = canAccessFinance({ role, fullName: userName, employeeNo: userCode });
        if (!canViewFinance) return false;
      }

      // Explicit website CMS and User Portal Gateway security: Strictly restricted to the Top 3 Admins (Kevin Obiye, Kevin Nyabuto, Purity Wanjiru)
      // Director Moses Terer and Principal Kipkoech Mutai MUST NOT SEE IT
      if (mod.id === "website_cms" || mod.id === "user_portal_gateway") {
        const isTopAdmin = isTopSystemAdmin({ fullName: userName, employeeNo: userCode, role });
        if (!isTopAdmin) return false;
      }

      const matchRole = isSystemDeveloper || allowedRoles.includes(role);
      const isTurnedOffByDev = disabledModules.includes(mod.id);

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

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-40 lg:hidden transition-opacity"
          onClick={onMobileClose}
        />
      )}

      <aside
        id="sidebar-container"
        className={`fixed inset-y-0 left-0 z-50 w-68 bg-white text-slate-800 flex flex-col h-screen border-r border-slate-200/80 shrink-0 shadow-xs font-sans transition-transform duration-300 transform lg:translate-x-0 lg:static lg:flex ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand Title Area for Eastport International College */}
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src="/eastport_sidebar_logo.png" alt="Eastport International Training College Logo" className="w-12 h-12 object-contain shrink-0 drop-shadow-sm" />
            <div>
              <h1 className="font-bold text-[11px] text-slate-900 leading-snug font-sans max-w-[155px]">
                {schoolName || "Eastport International Training College"}
              </h1>
              <span className="text-[9px] text-amber-600 font-extrabold uppercase tracking-wider block mt-0.5">Campus Portal</span>
            </div>
          </div>
          {/* Mobile close button & Quick Logout */}
          <div className="flex items-center gap-1.5 lg:hidden">
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 active:bg-rose-200 text-rose-700 border border-rose-200 rounded-lg text-xs font-bold flex items-center gap-1 shadow-3xs transition-all cursor-pointer"
                title="Sign Out / Log Out"
              >
                <LogOut className="w-3.5 h-3.5 text-rose-600" />
                <span>Log Out</span>
              </button>
            )}
            {onMobileClose && (
              <button
                type="button"
                onClick={onMobileClose}
                className="p-1.5 hover:bg-slate-100 text-slate-500 rounded-lg cursor-pointer"
                aria-label="Close sidebar"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

      {/* Scroller / Navigation Tree with Eastport International College categorizations */}
      <nav className="flex-1 overflow-y-auto px-2 pb-4 space-y-4 font-sans text-xs scrollbar-thin scrollbar-thumb-slate-200">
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
                  className="w-full flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-widest py-1 px-3 hover:text-slate-600 transition-colors mt-2"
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

                    // Resolve live dynamic badges calculated directly from canonical database
                    let badgeValue = "";
                    let badgeStyle = "";
                    if (mod.id === "students") {
                      badgeValue = studentsCount.toLocaleString();
                      badgeStyle = "bg-blue-50 text-blue-700 font-bold border border-blue-200/60";
                    } else if (mod.id === "parents") {
                      badgeValue = parentsCount.toLocaleString();
                      badgeStyle = "bg-purple-50 text-purple-700 font-bold border border-purple-200/60";
                    } else if (mod.id === "teachers") {
                      badgeValue = teachersCount.toLocaleString();
                      badgeStyle = "bg-emerald-50 text-emerald-700 font-bold border border-emerald-200/60";
                    } else if (mod.id === "non_teaching_staff") {
                      badgeValue = nonTeachingCount.toLocaleString();
                      badgeStyle = "bg-slate-100 text-slate-700 font-bold border border-slate-200";
                    } else if (mod.id === "attendance" || mod.id === "admin_attendance") {
                      badgeValue = "Live";
                      badgeStyle = "bg-emerald-50 text-emerald-700 font-bold border border-emerald-200/60";
                    } else if (mod.id === "exams") {
                      badgeValue = "Term CATs";
                      badgeStyle = "bg-amber-50 text-amber-700 font-bold border border-amber-200/60";
                    } else if (mod.id === "timetabling") {
                      badgeValue = isSchoolAdminOrPrincipal ? "3 Units" : "Active";
                      badgeStyle = isSchoolAdminOrPrincipal ? "bg-indigo-50 text-indigo-700 font-bold border border-indigo-200/60" : "bg-emerald-50 text-emerald-700 font-bold border border-emerald-200/60";
                    } else if (mod.id === "developer_controls") {
                      badgeValue = "Core";
                      badgeStyle = "bg-emerald-50 text-emerald-700 font-bold border border-emerald-200/60";
                    } else if (mod.id === "data_consistency") {
                      badgeValue = "Hub";
                      badgeStyle = "bg-emerald-50 text-emerald-700 font-bold border border-emerald-200/60";
                    } else if (mod.id === "auto_scheduler") {
                      badgeValue = "AI Engine";
                      badgeStyle = "bg-[#0b3c5d]/10 text-[#0b3c5d] font-bold border border-[#0b3c5d]/20";
                    } else if (mod.id === "alumni") {
                      badgeValue = alumniCount > 0 ? `${alumniCount}` : "Hub";
                      badgeStyle = "bg-amber-50 text-amber-800 font-bold border border-amber-200/70";
                    } else if (mod.id === "student_onboarding") {
                      badgeValue = "Rapid Entry";
                      badgeStyle = "bg-teal-50 text-teal-700 font-bold border border-teal-200/70";
                    }

                    return (
                      <button
                        key={mod.id}
                        type="button"
                        id={`sidebar-link-${mod.id}`}
                        onClick={() => {
                          onTabChange(mod.id);
                          onMobileClose?.();
                        }}
                        className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all text-left group ${
                          isActive
                            ? "bg-[#1b2a6b]/10 text-[#1b2a6b] font-semibold border-l-3 border-[#1b2a6b] shadow-2xs"
                            : "text-slate-600 hover:bg-slate-100/70 hover:text-slate-900"
                        }`}
                      >
                        {Icon && <Icon className={`w-4 h-4 shrink-0 ${isActive ? "text-[#1b2a6b]" : "text-slate-400 group-hover:text-slate-600"}`} />}
                        <span className="truncate">{mod.name}</span>
                        {badgeValue && (
                          <span className={`ml-auto text-[9px] px-1.5 py-0.5 rounded-full ${badgeStyle}`}>
                            {badgeValue}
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
          <div className="p-3 border-t border-slate-200/80 bg-slate-50/95 flex items-center justify-between gap-2.5 shrink-0 select-none sticky bottom-0 z-10 shadow-xs">
            <button
              type="button"
              onClick={onOpenProfile}
              title={onOpenProfile ? "Click to view Account Profile Dossier" : undefined}
              className={`flex items-center gap-2.5 min-w-0 flex-1 text-left group/acc rounded-lg p-1 -ml-1 transition-all ${
                onOpenProfile ? "hover:bg-slate-200/60 cursor-pointer" : ""
              }`}
            >
              {/* User Profile Photo (matching top-right navigation photo) */}
              <div className="w-9 h-9 rounded-full bg-slate-800 text-white overflow-hidden shadow-xs shrink-0 border border-slate-200 group-hover/acc:ring-2 group-hover/acc:ring-[#00a2e8]/50 transition-all flex items-center justify-center">
                <img
                  src={displayPhoto}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Account Identity Text Stack: Name, Role, and Active Status */}
              <div className="min-w-0 flex-1 flex flex-col justify-center">
                <p className="text-[12px] font-bold text-slate-900 leading-tight truncate group-hover/acc:text-[#00a2e8] transition-colors">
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

            {/* Logout Action Button */}
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                title="Sign Out / Logout"
                className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg border border-transparent hover:border-rose-200/80 transition-all flex items-center justify-center shrink-0 shadow-3xs cursor-pointer"
                aria-label="Logout"
              >
                <LogOut className="w-4 h-4 text-rose-500" />
              </button>
            )}
          </div>
        );
      })()}
    </aside>
    </>
  );
}
