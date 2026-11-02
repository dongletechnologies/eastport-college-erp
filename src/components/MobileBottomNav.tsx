/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import {
  LayoutDashboard,
  BookOpen,
  CreditCard,
  CalendarClock,
  Menu,
  Users,
  CheckSquare,
  BarChart3,
  MessageSquare,
  Package,
  Book,
  HeartPulse,
  Bed,
  LucideIcon
} from "lucide-react";
import { UserRole } from "../types";

export interface BottomNavTabItem {
  id: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
}

interface MobileBottomNavProps {
  currentTab: string;
  onTabChange: (tabId: string) => void;
  role: UserRole | string;
  onOpenMenu: () => void;
  unreadNotificationsCount?: number;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  currentTab,
  onTabChange,
  role,
  onOpenMenu,
  unreadNotificationsCount = 0
}) => {
  // Resolve primary 4 quick-tabs tailored to active stakeholder role
  const getTabsForRole = (): BottomNavTabItem[] => {
    const normalizedRole = typeof role === "string" ? role.toLowerCase() : "";

    // Student & Parent View
    if (
      role === UserRole.STUDENT ||
      role === UserRole.PARENT ||
      normalizedRole.includes("student") ||
      normalizedRole.includes("parent") ||
      normalizedRole.includes("guardian")
    ) {
      return [
        { id: "dashboard", label: "Home", icon: LayoutDashboard },
        { id: "academics", label: "Academics", icon: BookOpen },
        { id: "finance_ledger", label: "Fees", icon: CreditCard },
        { id: "timetabling", label: "Timetable", icon: CalendarClock }
      ];
    }

    // Teacher & Academic Faculty
    if (
      role === UserRole.TEACHER ||
      role === UserRole.CLASS_TEACHER ||
      role === UserRole.ACADEMIC_DEAN ||
      normalizedRole.includes("teacher") ||
      normalizedRole.includes("lecturer") ||
      normalizedRole.includes("dean")
    ) {
      return [
        { id: "dashboard", label: "Home", icon: LayoutDashboard },
        { id: "academics", label: "Classes", icon: BookOpen },
        { id: "attendance", label: "Rollbook", icon: CheckSquare },
        { id: "timetabling", label: "Schedule", icon: CalendarClock }
      ];
    }

    // Finance & Accounts
    if (
      role === UserRole.ACCOUNTANT ||
      normalizedRole.includes("accountant") ||
      normalizedRole.includes("bursar") ||
      normalizedRole.includes("finance")
    ) {
      return [
        { id: "dashboard", label: "Home", icon: LayoutDashboard },
        { id: "finance_ledger", label: "Fees", icon: CreditCard },
        { id: "students", label: "Students", icon: Users },
        { id: "reports", label: "Reports", icon: BarChart3 }
      ];
    }

    // Executive & Top Admin
    if (
      role === UserRole.SUPER_ADMIN ||
      role === UserRole.SYSTEM_DEVELOPER ||
      role === UserRole.PRINCIPAL ||
      role === UserRole.DEPUTY_PRINCIPAL ||
      role === UserRole.ADMIN ||
      role === UserRole.DIRECTOR ||
      normalizedRole.includes("admin") ||
      normalizedRole.includes("developer") ||
      normalizedRole.includes("principal") ||
      normalizedRole.includes("director")
    ) {
      return [
        { id: "dashboard", label: "Home", icon: LayoutDashboard },
        { id: "students", label: "Students", icon: Users },
        { id: "academics", label: "Academics", icon: BookOpen },
        { id: "finance_ledger", label: "Finance", icon: CreditCard }
      ];
    }

    // Librarian
    if (role === UserRole.LIBRARIAN || normalizedRole.includes("librarian")) {
      return [
        { id: "dashboard", label: "Home", icon: LayoutDashboard },
        { id: "library", label: "Library", icon: Book },
        { id: "students", label: "Students", icon: Users },
        { id: "events", label: "Events", icon: CalendarClock }
      ];
    }

    // Hostel Warden
    if (role === UserRole.HOSTEL_WARDEN || normalizedRole.includes("warden") || normalizedRole.includes("hostel")) {
      return [
        { id: "dashboard", label: "Home", icon: LayoutDashboard },
        { id: "hostel", label: "Hostels", icon: Bed },
        { id: "students", label: "Students", icon: Users },
        { id: "communication", label: "Comms", icon: MessageSquare }
      ];
    }

    // Store / Inventory
    if (role === UserRole.INVENTORY_OFFICER || normalizedRole.includes("inventory") || normalizedRole.includes("store")) {
      return [
        { id: "dashboard", label: "Home", icon: LayoutDashboard },
        { id: "inventory", label: "Inventory", icon: Package },
        { id: "procurement", label: "Procure", icon: CreditCard },
        { id: "reports", label: "Reports", icon: BarChart3 }
      ];
    }

    // Nurse / Clinic
    if (role === UserRole.NURSE || normalizedRole.includes("nurse") || normalizedRole.includes("clinic")) {
      return [
        { id: "dashboard", label: "Home", icon: LayoutDashboard },
        { id: "health", label: "Clinic", icon: HeartPulse },
        { id: "students", label: "Students", icon: Users },
        { id: "communication", label: "Comms", icon: MessageSquare }
      ];
    }

    // Default Fallback
    return [
      { id: "dashboard", label: "Home", icon: LayoutDashboard },
      { id: "academics", label: "Academics", icon: BookOpen },
      { id: "attendance", label: "Rollbook", icon: CheckSquare },
      { id: "communication", label: "Comms", icon: MessageSquare }
    ];
  };

  const primaryTabs = getTabsForRole();
  const isCustomTabActive = !primaryTabs.some(t => t.id === currentTab);

  return (
    <nav
      aria-label="Mobile Bottom App Navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-xl border-t border-slate-200/90 shadow-[0_-4px_24px_rgba(15,23,42,0.08)] pb-[max(env(safe-area-inset-bottom),0.4rem)] pt-1 select-none"
    >
      <div className="grid grid-cols-5 items-center justify-around px-1 max-w-md mx-auto">
        {primaryTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = currentTab === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-all duration-150 relative touch-press cursor-pointer group ${
                isActive
                  ? "text-blue-900 font-bold"
                  : "text-slate-500 hover:text-slate-800"
              }`}
              aria-current={isActive ? "page" : undefined}
            >
              {/* Active Pill Glow */}
              <div
                className={`relative flex items-center justify-center w-10 h-7 rounded-full transition-all duration-200 ${
                  isActive
                    ? "bg-blue-100 text-blue-900 shadow-xs"
                    : "bg-transparent text-slate-500 group-active:scale-95"
                }`}
              >
                <Icon className={`w-5 h-5 transition-transform duration-150 ${isActive ? "scale-105 stroke-[2.5]" : "stroke-[1.75]"}`} />
                {tab.badge && tab.badge > 0 && (
                  <span className="absolute -top-1 -right-1 bg-amber-500 text-white font-mono text-[9px] font-black rounded-full px-1.5 py-0.2 shadow-xs">
                    {tab.badge > 9 ? "9+" : tab.badge}
                  </span>
                )}
              </div>
              <span
                className={`text-[10px] tracking-tight mt-0.5 truncate max-w-[64px] ${
                  isActive ? "text-blue-950 font-extrabold" : "text-slate-600 font-medium"
                }`}
              >
                {tab.label}
              </span>
              {/* Dot indicator */}
              {isActive && (
                <span className="w-1 h-1 rounded-full bg-blue-800 mt-0.5 animate-pulse" />
              )}
            </button>
          );
        })}

        {/* 5th Button: More / Menu Drawer */}
        <button
          type="button"
          onClick={onOpenMenu}
          className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-all duration-150 relative touch-press cursor-pointer group ${
            isCustomTabActive
              ? "text-blue-900 font-bold"
              : "text-slate-500 hover:text-slate-800"
          }`}
          aria-label="Open full modules menu drawer"
        >
          <div
            className={`relative flex items-center justify-center w-10 h-7 rounded-full transition-all duration-200 ${
              isCustomTabActive
                ? "bg-blue-100 text-blue-900 shadow-xs"
                : "bg-transparent text-slate-500 group-active:scale-95"
            }`}
          >
            <Menu className={`w-5 h-5 transition-transform duration-150 ${isCustomTabActive ? "scale-105 stroke-[2.5]" : "stroke-[1.75]"}`} />
            {unreadNotificationsCount > 0 && (
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-rose-500 rounded-full border-2 border-white ring-1 ring-rose-300" />
            )}
          </div>
          <span
            className={`text-[10px] tracking-tight mt-0.5 truncate max-w-[64px] ${
              isCustomTabActive ? "text-blue-950 font-extrabold" : "text-slate-600 font-medium"
            }`}
          >
            Menu
          </span>
          {isCustomTabActive && (
            <span className="w-1 h-1 rounded-full bg-blue-800 mt-0.5 animate-pulse" />
          )}
        </button>
      </div>
    </nav>
  );
};

export default MobileBottomNav;
