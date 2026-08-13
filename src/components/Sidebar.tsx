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
  FileSpreadsheet
} from "lucide-react";
import DongleLogo from "./DongleLogo";

interface SidebarProps {
  currentTab: string;
  onTabChange: (tab: string) => void;
  role: string;
  rolePermissions?: Record<string, string[]>;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
  schoolName?: string;
  onLogout?: () => void;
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

export default function Sidebar({ currentTab, onTabChange, role, rolePermissions, mobileOpen, onMobileClose, schoolName, onLogout }: SidebarProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [collapsedGroups, setCollapsedGroups] = useState<{ [key: string]: boolean }>({
    "Academic Core": false,
    "Core Admin": false,
    "Financials & Assets": false,
    "Student Services": false,
    "Welfare & Comms": false,
    "System": false
  });

  const groups: ModuleGroup[] = [
    {
      name: "Overview",
      modules: [
        { id: "dashboard", name: "Dashboard", icon: LayoutDashboard, rolesAllowed: ["School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Accountant / Bursar", "Teacher", "Class Teacher", "Parent / Guardian", "Student", "Librarian", "Store Manager", "Transport Manager", "Hostel Warden", "Nurse / Clinic Officer", "Receptionist", "Security Guard", "System Auditor"] }
      ]
    },
    {
      name: "Core Admin",
      modules: [
        { id: "visitor_gate_book", name: "Visitor Gate Book", icon: UserCheck, rolesAllowed: ["School Admin", "Principal / Director", "Deputy Principal", "Receptionist", "Security Guard"] },
        { id: "reception", name: "Reception", icon: PhoneCall, rolesAllowed: ["School Admin", "Principal / Director", "Deputy Principal", "Receptionist"] },
        { id: "admissions", name: "Admissions", icon: UserPlus, rolesAllowed: ["School Admin", "Principal / Director", "Deputy Principal", "Receptionist"] },
        { id: "students", name: "Students", icon: Users, rolesAllowed: ["School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher", "Receptionist", "Nurse / Clinic Officer", "System Auditor"] },
        { id: "parents", name: "Parents Directory", icon: Heart, rolesAllowed: ["School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher", "Receptionist", "System Auditor"] },
        { id: "teachers", name: "Teaching Staff", icon: GraduationCap, rolesAllowed: ["School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "System Auditor"] },
        { id: "non_teaching_staff", name: "Non-Teaching Staff", icon: Briefcase, rolesAllowed: ["School Admin", "Principal / Director", "Deputy Principal", "System Auditor"] },
        { id: "admin_attendance", name: "Attendance Register", icon: CheckSquare, rolesAllowed: ["School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher", "Parent / Guardian", "Student", "Receptionist"] }
      ]
    },
    {
      name: "Academic Core",
      modules: [
        { id: "academics", name: "Academics", icon: BookOpen, rolesAllowed: ["School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher", "Student", "Parent / Guardian"] },
        { id: "timetabling", name: "Timetabling", icon: CalendarClock, rolesAllowed: ["School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher", "Student", "System Auditor"] },
        { id: "assignments", name: "LMS / E-Learning", icon: ClipboardList, rolesAllowed: ["School Admin", "Principal / Director", "Academic Dean", "Teacher", "Class Teacher", "Parent / Guardian", "Student"] },
        { id: "library", name: "Library", icon: Book, rolesAllowed: ["School Admin", "Librarian", "Teacher", "Class Teacher", "Student", "Parent / Guardian", "System Auditor"] },
        { id: "attendance", name: "Attendance", icon: CheckSquare, rolesAllowed: ["School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher", "Parent / Guardian", "Student", "Receptionist"] },
        { id: "exams", name: "Exams & Results", icon: Award, rolesAllowed: ["School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher", "Parent / Guardian", "Student", "System Auditor"] }
      ]
    },
    {
      name: "Financials & Assets",
      modules: [
        { id: "finance_ledger", name: "Fees & Finance", icon: CreditCard, rolesAllowed: ["School Admin", "Principal / Director", "Accountant / Bursar", "Parent / Guardian", "Student", "System Auditor"] },
        { id: "procurement", name: "Procurement & Supply Chain", icon: Truck, rolesAllowed: ["School Admin", "Principal / Director", "Accountant / Bursar", "Store Manager", "System Auditor"] },
        { id: "inventory", name: "Inventory & Assets", icon: Package, rolesAllowed: ["School Admin", "Store Manager", "Accountant / Bursar", "System Auditor"] }
      ]
    },
    {
      name: "Student Services",
      modules: [
        { id: "transport", name: "Transport", icon: Bus, rolesAllowed: ["School Admin", "Transport Manager", "Parent / Guardian", "Student", "System Auditor"] },
        { id: "hostel", name: "Hostel / Boarding", icon: Bed, rolesAllowed: ["School Admin", "Hostel Warden", "Parent / Guardian", "Student", "System Auditor"] },
        { id: "meals", name: "Meals / Cafeteria", icon: Utensils, rolesAllowed: ["School Admin", "Receptionist", "Parent / Guardian", "Student", "System Auditor"] }
      ]
    },
    {
      name: "Welfare & Comms",
      modules: [
        { id: "discipline", name: "Discipline", icon: AlertTriangle, rolesAllowed: ["School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Teacher", "Class Teacher", "Parent / Guardian", "Student", "System Auditor"] },
        { id: "health", name: "Health / Clinic", icon: HeartPulse, rolesAllowed: ["School Admin", "Nurse / Clinic Officer", "Parent / Guardian", "Student", "System Auditor"] },
        { id: "events", name: "Events & Calendar", icon: Calendar, rolesAllowed: ["School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Accountant / Bursar", "Teacher", "Class Teacher", "Parent / Guardian", "Student", "Librarian", "Store Manager", "Transport Manager", "Hostel Warden", "Nurse / Clinic Officer", "Receptionist", "Security Guard", "System Auditor"] },
        { id: "communication", name: "Communication", icon: MessageSquare, rolesAllowed: ["School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Accountant / Bursar", "Teacher", "Class Teacher", "Parent / Guardian", "Student", "Librarian", "Store Manager", "Transport Manager", "Hostel Warden", "Nurse / Clinic Officer", "Receptionist", "Security Guard", "System Auditor"] },
        { id: "documents", name: "Documents", icon: FolderOpen, rolesAllowed: ["School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Accountant / Bursar", "Teacher", "Class Teacher", "Parent / Guardian", "Student", "Librarian", "Store Manager", "Transport Manager", "Hostel Warden", "Nurse / Clinic Officer", "Receptionist", "Security Guard", "System Auditor"] }
      ]
    },
    {
      name: "System Reports & Control",
      modules: [
        { id: "reports", name: "Reports & Analytics", icon: BarChart3, rolesAllowed: ["School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Accountant / Bursar", "Teacher", "Class Teacher", "System Auditor"] },
        { id: "data_import", name: "Excel Data Import", icon: FileSpreadsheet, rolesAllowed: ["School Admin", "Principal / Director", "Deputy Principal", "Academic Dean", "Accountant / Bursar", "System Auditor"] },
        { id: "administration", name: "Admin & Access Matrix", icon: Shield, rolesAllowed: ["School Admin", "Principal / Director", "System Auditor"] },
        { id: "settings", name: "College Settings", icon: Settings, rolesAllowed: ["School Admin", "Principal / Director"] }
      ]
    }
  ];

  const toggleGroup = (groupName: string) => {
    setCollapsedGroups(prev => ({
      ...prev,
      [groupName]: !prev[groupName]
    }));
  };

  // Filter modules based on search terms and user role permissions
  // This strictly hides modules entirely that the current user does not have permission to view,
  // honoring the live rolePermissions state as the sole source of truth for access control.
  const filteredGroups = groups.map(group => {
    const modulesFiltered = group.modules.filter(mod => {
      const matchSearch = mod.name.toLowerCase().includes(searchTerm.toLowerCase());
      const allowedRoles = rolePermissions?.[mod.id] || mod.rolesAllowed;
      const matchRole = role === "Super Admin" || role === "👑 Principal Super Admin" || allowedRoles.includes(role);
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
            <DongleLogo className="w-10 h-10 rounded-xl shadow-sm shrink-0" />
            <div>
              <h1 className="font-extrabold text-sm md:text-base text-slate-900 tracking-tight leading-tight font-sans break-words line-clamp-2 max-w-[150px]">
                {schoolName || "Eastport International College"}
              </h1>
              <span className="text-[10px] text-[#00a2e8] font-bold uppercase tracking-wider block mt-1">Campus Management ERP</span>
            </div>
          </div>
          {/* Mobile close button */}
          {onMobileClose && (
            <button
              type="button"
              onClick={onMobileClose}
              className="p-1.5 hover:bg-slate-100 text-slate-500 rounded-lg lg:hidden"
              aria-label="Close sidebar"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

      {/* Scroller / Navigation Tree with Dongle Analytics categorizations */}
      <nav className="flex-1 overflow-y-auto px-2 pb-4 space-y-4 font-sans text-xs scrollbar-thin scrollbar-thumb-slate-200">
        {filteredGroups.map(group => {
          let sectionName = group.name;
          // Map default groups to align with original Dongle Analytics aesthetic
          if (group.name === "Core Admin") sectionName = "ADMINISTRATION";
          else if (group.name === "Academic Core") sectionName = "ACADEMIC";
          else if (group.name === "Financials & Assets") sectionName = "FINANCE";
          else if (group.name === "System Reports & Control") sectionName = "SYSTEM";
          else if (group.name === "Student Services") sectionName = "STUDENT SERVICES";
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

                    // Resolve badges matching the photograph
                    let badgeValue = "";
                    let badgeStyle = "";
                    if (mod.id === "students") {
                      badgeValue = "1,248";
                      badgeStyle = "bg-blue-50 text-blue-600 font-semibold";
                    } else if (mod.id === "parents") {
                      badgeValue = "86";
                      badgeStyle = "bg-blue-50 text-blue-600 font-semibold";
                    } else if (mod.id === "attendance") {
                      badgeValue = "12";
                      badgeStyle = "bg-rose-50 text-rose-600 font-semibold";
                    } else if (mod.id === "exams") {
                      badgeValue = "3";
                      badgeStyle = "bg-amber-50 text-amber-600 font-semibold";
                    } else if (mod.id === "timetabling") {
                      badgeValue = "Active";
                      badgeStyle = "bg-emerald-50 text-emerald-600 font-semibold";
                    } else if (mod.id === "auto_scheduler") {
                      badgeValue = "Engine";
                      badgeStyle = "bg-[#0b3c5d]/10 text-[#0b3c5d] font-semibold";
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
                            ? "bg-[#001133]/5 text-[#00a2e8] font-semibold border-l-2 border-[#00a2e8]"
                            : "text-slate-600 hover:bg-slate-50/80 hover:text-slate-900"
                        }`}
                      >
                        {Icon && <Icon className={`w-4 h-4 shrink-0 ${isActive ? "text-[#00a2e8]" : "text-slate-400 group-hover:text-slate-600"}`} />}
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

      {/* Active Role Status - Subtle Bottom Panel with Logout button */}
      <div className="p-3 border-t border-slate-200/80 bg-slate-50/80 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 truncate min-w-0">
          <div className="w-7 h-7 rounded-full bg-[#001133] text-white flex items-center justify-center font-bold text-xs border border-[#00a2e8]/20 shrink-0">
            {role.charAt(0)}
          </div>
          <div className="truncate">
            <p className="text-[11px] font-bold text-slate-800 leading-none truncate">{role}</p>
            <span className="text-[9px] text-emerald-600 font-semibold mt-0.5 block">● Session Active</span>
          </div>
        </div>

        {onLogout && (
          <button
            type="button"
            onClick={onLogout}
            title="Sign Out / Logout"
            className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 hover:text-rose-800 rounded-lg border border-rose-200/80 transition-all flex items-center gap-1.5 text-[11px] font-bold cursor-pointer shrink-0 shadow-3xs"
          >
            <LogOut className="w-3.5 h-3.5 text-rose-600" />
            <span>Logout</span>
          </button>
        )}
      </div>
    </aside>
    </>
  );
}
