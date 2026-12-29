import React, { useEffect, useMemo, useState } from "react";
import {
  Users,
  Search,
  ShieldCheck,
  ArrowRight,
  GraduationCap,
  Building,
  CreditCard,
  Briefcase,
  UserCheck,
  Phone,
  Mail,
  Filter,
  Lock,
  Eye,
  KeyRound,
  CheckCircle2,
  AlertTriangle,
  Compass,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { Staff, Student, UserAccount, UserRole } from "../types";
import { EastportCollegeDatabase } from "../db";
import { isTopSystemAdmin } from "../lib/accessControl";
import {
  buildPortalDirectoryAccounts,
  filterPortalDirectoryAccounts,
  PortalDirectoryAccount,
  PortalDirectoryCategory,
} from "../utils/userPortalDirectory";
import { PaginationBar, paginateItems } from "./PaginationBar";

export interface AccessUserPortalTarget {
  admissionNo?: string;
  staffId?: string;
  employeeNo?: string;
  userId?: string;
  email?: string;
  role: UserRole;
  fullName: string;
  userAccount?: UserAccount;
}

interface UserPortalGatewayViewProps {
  students: Student[];
  staff: Staff[];
  currentUser?: UserAccount | null;
  role?: UserRole | string;
  rolePermissions?: Record<string, string[]>;
  disabledModules?: string[];
  onAccessUserPortal?: (target: AccessUserPortalTarget) => void;
}

export const UserPortalGatewayView: React.FC<UserPortalGatewayViewProps> = ({
  students,
  staff,
  currentUser,
  role,
  rolePermissions,
  disabledModules = [],
  onAccessUserPortal,
}) => {
  const [activeCategory, setActiveCategory] = useState<PortalDirectoryCategory>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRoleFilter, setSelectedRoleFilter] = useState("all");
  const [selectedDept, setSelectedDept] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(24);
  const [expandedNavKey, setExpandedNavKey] = useState<string | null>(null);
  const [accountsVersion, setAccountsVersion] = useState(0);

  useEffect(() => {
    const refresh = () => setAccountsVersion((v) => v + 1);
    window.addEventListener("eastport_user_accounts_updated", refresh);
    window.addEventListener("eastport_student_updated", refresh);
    window.addEventListener("eastport_staff_updated", refresh);
    window.addEventListener("eastport_user_profile_updated", refresh);
    return () => {
      window.removeEventListener("eastport_user_accounts_updated", refresh);
      window.removeEventListener("eastport_student_updated", refresh);
      window.removeEventListener("eastport_staff_updated", refresh);
      window.removeEventListener("eastport_user_profile_updated", refresh);
    };
  }, []);

  const isAllowedTopAdmin = isTopSystemAdmin(
    currentUser ? { ...currentUser, role: role ? String(role) : currentUser.role } : { role: role ? String(role) : undefined }
  );

  const userAccounts = useMemo(() => {
    return EastportCollegeDatabase.get<UserAccount[]>("user_accounts") || [];
  }, [accountsVersion, students, staff]);

  const directoryEntries = useMemo(() => {
    return buildPortalDirectoryAccounts({
      userAccounts,
      students,
      staff,
      rolePermissions,
      disabledModules,
      currentUserId: currentUser?.id,
    });
  }, [userAccounts, students, staff, rolePermissions, disabledModules, currentUser?.id]);

  const counts = useMemo(() => {
    let leadership = 0;
    let finance = 0;
    let staffCount = 0;
    let studentsCount = 0;
    let parentsCount = 0;
    let suspendedCount = 0;
    let firstLoginCount = 0;

    for (const entry of directoryEntries) {
      if (entry.category === "leadership") leadership++;
      else if (entry.category === "finance") finance++;
      else if (entry.category === "staff") staffCount++;
      else if (entry.category === "students") studentsCount++;
      else if (entry.category === "parents") parentsCount++;

      if (entry.status === "Suspended") suspendedCount++;
      if (entry.isFirstLogin) firstLoginCount++;
    }

    return {
      all: directoryEntries.length,
      leadership,
      finance,
      staff: staffCount,
      students: studentsCount,
      parents: parentsCount,
      suspendedCount,
      firstLoginCount,
    };
  }, [directoryEntries]);

  const availableRoles = useMemo(() => {
    const source =
      activeCategory === "all"
        ? directoryEntries
        : directoryEntries.filter((e) => e.category === activeCategory);
    return Array.from(new Set(source.map((i) => String(i.role)))).sort();
  }, [directoryEntries, activeCategory]);

  const availableDepts = useMemo(() => {
    const source =
      activeCategory === "all"
        ? directoryEntries
        : directoryEntries.filter((e) => e.category === activeCategory);
    return Array.from(new Set(source.map((i) => i.department).filter(Boolean))).sort();
  }, [directoryEntries, activeCategory]);

  const filteredItems = useMemo(() => {
    return filterPortalDirectoryAccounts(directoryEntries, {
      category: activeCategory,
      searchQuery,
      roleFilter: selectedRoleFilter,
      departmentFilter: selectedDept,
      statusFilter: selectedStatus,
    });
  }, [directoryEntries, activeCategory, searchQuery, selectedRoleFilter, selectedDept, selectedStatus]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeCategory, searchQuery, selectedRoleFilter, selectedDept, selectedStatus, pageSize]);

  const pagination = useMemo(
    () => paginateItems(filteredItems, currentPage, pageSize),
    [filteredItems, currentPage, pageSize]
  );

  if (!isAllowedTopAdmin) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 max-w-2xl mx-auto my-10 text-center shadow-xs font-sans">
        <div className="w-14 h-14 bg-rose-100 text-rose-800 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <Lock className="w-7 h-7" />
        </div>
        <h2 className="text-lg font-black text-slate-900 uppercase tracking-tight">
          Access Restricted: Top 3 System Administrators Only
        </h2>
        <p className="text-xs text-slate-600 mt-2 leading-relaxed">
          The User App Portal inspects real user accounts as they exist in production and launches live user sessions for navigation assistance. Only the Top 3 System Administrators (Kevin Nyabuto, Kevin Obiye, Purity Wanjiru) are authorized to access this module.
        </p>
      </div>
    );
  }

  const handleLaunch = (item: PortalDirectoryAccount) => {
    if (!onAccessUserPortal) {
      alert("User App Portal launcher is not available in the current context.");
      return;
    }

    onAccessUserPortal({
      admissionNo: item.admissionNo,
      staffId: item.staffId,
      employeeNo: item.employeeNo,
      userId: item.userAccount?.id || item.accountId,
      email: item.email,
      role: item.role,
      fullName: item.fullName,
      userAccount: item.userAccount,
    });
  };

  return (
    <div className="space-y-5 font-sans">
      {/* Executive Header Card */}
      <div className="bg-gradient-to-br from-[#0b3c5d] via-[#0f2942] to-slate-900 rounded-2xl p-5 sm:p-6 text-white shadow-lg border border-slate-700/60">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 border border-emerald-400/30">
                <ShieldCheck className="w-3 h-3 text-emerald-300" />
                Top 3 System Admins
              </span>
              <span className="text-[11px] text-amber-200/90 font-semibold">
                Live Account View &amp; Navigation Support
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
              User App Portal
            </h2>
            <p className="text-xs sm:text-sm text-slate-200/90 leading-relaxed">
              Inspect every live account exactly as configured (role, status, login state, permissions, and visible menus) and open their portal directly to guide them when needed.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0">
            <div className="px-3.5 py-2.5 bg-white/10 backdrop-blur-xs border border-white/15 rounded-xl">
              <div className="text-[10px] text-slate-300 uppercase font-bold tracking-wide">Total Users</div>
              <div className="text-xl font-black text-white font-mono mt-0.5">{counts.all.toLocaleString()}</div>
            </div>
            <div className="px-3.5 py-2.5 bg-white/10 backdrop-blur-xs border border-white/15 rounded-xl">
              <div className="text-[10px] text-slate-300 uppercase font-bold tracking-wide">Staff &amp; Admins</div>
              <div className="text-xl font-black text-amber-300 font-mono mt-0.5">
                {(counts.leadership + counts.finance + counts.staff).toLocaleString()}
              </div>
            </div>
            <div className="px-3.5 py-2.5 bg-white/10 backdrop-blur-xs border border-white/15 rounded-xl">
              <div className="text-[10px] text-slate-300 uppercase font-bold tracking-wide">Students</div>
              <div className="text-xl font-black text-emerald-300 font-mono mt-0.5">{counts.students.toLocaleString()}</div>
            </div>
            <div className="px-3.5 py-2.5 bg-white/10 backdrop-blur-xs border border-white/15 rounded-xl">
              <div className="text-[10px] text-slate-300 uppercase font-bold tracking-wide">First Login</div>
              <div className="text-xl font-black text-sky-300 font-mono mt-0.5">{counts.firstLoginCount.toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Category Submodule Tabs */}
      <div className="flex flex-wrap bg-slate-100 p-1.5 rounded-2xl gap-1">
        {(
          [
            { id: "all", label: `All Accounts (${counts.all})`, icon: Users },
            { id: "leadership", label: `Admins & Leadership (${counts.leadership})`, icon: Building },
            { id: "finance", label: `Bursar & Finance (${counts.finance})`, icon: CreditCard },
            { id: "staff", label: `Staff & Faculty (${counts.staff})`, icon: Briefcase },
            { id: "students", label: `Students (${counts.students})`, icon: GraduationCap },
            { id: "parents", label: `Parents (${counts.parents})`, icon: UserCheck },
          ] as Array<{ id: PortalDirectoryCategory; label: string; icon: React.ComponentType<any> }>
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeCategory === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveCategory(tab.id);
                setSelectedRoleFilter("all");
                setSelectedDept("all");
              }}
              className={`flex-1 min-w-[135px] py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                active
                  ? "bg-white text-indigo-900 shadow-sm border border-slate-200"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Search & Account State Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        <div className="relative md:col-span-5">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
          <input
            type="text"
            placeholder="Search by name, admission no, staff ID, email, phone, or role..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-indigo-500"
          />
        </div>

        <div className="md:col-span-2 flex items-center gap-1.5">
          <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <select
            value={selectedRoleFilter}
            onChange={(e) => setSelectedRoleFilter(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:bg-white focus:border-indigo-500 cursor-pointer"
          >
            <option value="all">All Roles</option>
            {availableRoles.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:bg-white focus:border-indigo-500 cursor-pointer"
          >
            <option value="all">All Account States</option>
            <option value="active">Active Only</option>
            <option value="first_login">First Login Pending</option>
            <option value="suspended">Suspended ({counts.suspendedCount})</option>
            <option value="unsynced">Unprovisioned</option>
          </select>
        </div>

        <div className="md:col-span-3">
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:bg-white focus:border-indigo-500 cursor-pointer"
          >
            <option value="all">All Departments / Courses</option>
            {availableDepts.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Paginated Account Grid */}
      {filteredItems.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 shadow-xs space-y-3">
          <Users className="w-12 h-12 text-slate-300 mx-auto" />
          <h4 className="text-sm font-bold text-slate-700">No user accounts match the current filters</h4>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {searchQuery
              ? `No records matched "${searchQuery}". Try searching by another name, admission number, staff ID, or email.`
              : "Adjust your role, status, or department filters above."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {pagination.pageItems.map((item) => {
              const isNavExpanded = expandedNavKey === item.key;
              const isSuspended = item.status === "Suspended" || item.status === "Pending Deletion Approval";
              const initials = item.fullName
                .split(/\s+/)
                .filter(Boolean)
                .slice(0, 2)
                .map((p) => p[0]?.toUpperCase() || "")
                .join("") || "EU";
              return (
                <div
                  key={item.key}
                  className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-xs hover:border-[#0b3c5d]/40 hover:shadow-md transition-all flex flex-col justify-between"
                >
                  {/* Top Accent & Header */}
                  <div className="p-4 space-y-3.5">
                    <div className="flex items-start gap-3">
                      <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#0b3c5d] to-slate-800 text-white font-bold text-xs border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center shadow-2xs">
                        {item.photoUrl ? (
                          <img
                            src={item.photoUrl}
                            alt={item.fullName}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLElement).style.display = "none";
                            }}
                          />
                        ) : (
                          <span>{initials}</span>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-sm font-bold text-slate-900 truncate leading-snug" title={item.fullName}>
                            {item.fullName}
                          </h4>
                          <span className="text-[10px] font-bold uppercase tracking-wide text-[#0b3c5d] bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-md shrink-0">
                            {item.role}
                          </span>
                        </div>

                        <div className="mt-1 flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-[11px] font-semibold text-slate-700">
                            {item.identifier}
                          </span>
                        </div>

                        <div className="text-[11px] text-slate-500 truncate mt-0.5" title={item.department}>
                          {item.department}
                        </div>
                      </div>
                    </div>

                    {/* Clean 2x2 Account State Snapshot */}
                    <div className="grid grid-cols-2 gap-2 bg-slate-50/90 border border-slate-100 rounded-xl p-2.5 text-[11px]">
                      <div>
                        <span className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400 block">
                          Account Status
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 font-bold mt-0.5 ${
                            !item.accountProvisioned
                              ? "text-amber-700"
                              : isSuspended
                              ? "text-rose-700"
                              : "text-emerald-700"
                          }`}
                        >
                          {isSuspended || !item.accountProvisioned ? (
                            <AlertTriangle className="w-3 h-3 shrink-0" />
                          ) : (
                            <CheckCircle2 className="w-3 h-3 shrink-0" />
                          )}
                          <span className="truncate">{item.accountProvisioned ? item.status : "No User Account"}</span>
                        </span>
                      </div>

                      <div>
                        <span className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400 block">
                          Sign-In State
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 font-semibold mt-0.5 ${
                            item.isFirstLogin ? "text-amber-700" : "text-slate-700"
                          }`}
                        >
                          <KeyRound className="w-3 h-3 shrink-0" />
                          <span>{item.isFirstLogin ? "First-Login Default" : "Custom Password"}</span>
                        </span>
                      </div>

                      <div>
                        <span className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400 block">
                          Finance Scope
                        </span>
                        <span className="font-semibold text-slate-700 mt-0.5 block">
                          {item.financeAccess === "full"
                            ? "Full Access"
                            : item.financeAccess === "read_only"
                            ? "Read-Only"
                            : "No Finance Access"}
                        </span>
                      </div>

                      <div>
                        <span className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400 block">
                          Portal Mode
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold text-slate-700 mt-0.5">
                          {item.isReadOnly ? (
                            <>
                              <Eye className="w-3 h-3 text-purple-600 shrink-0" />
                              <span className="text-purple-700 font-bold">Read-Only</span>
                            </>
                          ) : (
                            <span>Standard Access</span>
                          )}
                        </span>
                      </div>
                    </div>

                    {/* Contact Details */}
                    <div className="space-y-1 text-[11px] text-slate-600 font-mono px-0.5">
                      {item.email && (
                        <div className="flex items-center gap-1.5 truncate">
                          <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                          <span className="truncate">{item.email}</span>
                        </div>
                      )}
                      {item.phone && (
                        <div className="flex items-center gap-1.5 truncate">
                          <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                          <span>{item.phone}</span>
                          {item.isPhoneVerified && (
                            <span className="text-[9px] text-emerald-700 font-sans font-bold bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded-full">
                              Verified
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Inline Navigation Map Preview */}
                    <div className="border-t border-slate-100 pt-2">
                      <button
                        type="button"
                        onClick={() => setExpandedNavKey(isNavExpanded ? null : item.key)}
                        className="w-full flex items-center justify-between text-[11px] font-bold text-[#0b3c5d] hover:text-indigo-700 cursor-pointer py-0.5"
                      >
                        <span className="flex items-center gap-1.5">
                          <Compass className="w-3.5 h-3.5" />
                          <span>Visible Sidebar Menus ({item.accessibleModules.length})</span>
                        </span>
                        {isNavExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>

                      {isNavExpanded && (
                        <div className="mt-2 p-2.5 bg-slate-50 rounded-xl border border-slate-200 flex flex-wrap gap-1.5">
                          {item.accessibleModules.map((mod) => (
                            <span
                              key={mod.id}
                              className="px-2 py-0.5 bg-white border border-slate-200 rounded-md text-[10px] font-semibold text-slate-700"
                            >
                              {mod.label}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Card Footer CTA */}
                  <div className="px-4 py-3 bg-slate-50/70 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => handleLaunch(item)}
                      className="w-full py-2 px-4 bg-[#0b3c5d] hover:bg-slate-900 text-white rounded-xl text-xs font-bold transition-all shadow-2xs flex items-center justify-center gap-2 cursor-pointer group"
                    >
                      <span>Open User&apos;s Live App Portal</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <PaginationBar
            currentPage={pagination.currentPage}
            totalItems={pagination.totalItems}
            pageSize={pagination.pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
            pageSizeOptions={[12, 24, 48, 96]}
            itemLabel="accounts"
          />
        </div>
      )}
    </div>
  );
};
