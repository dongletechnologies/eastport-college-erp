import React, { useEffect, useMemo, useState } from "react";
import {
  Users,
  Search,
  ShieldCheck,
  ArrowRight,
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
  activeCategory?: PortalDirectoryCategory;
  onCategoryChange?: (category: PortalDirectoryCategory) => void;
  onAccessUserPortal?: (target: AccessUserPortalTarget) => void;
}

export const UserPortalGatewayView: React.FC<UserPortalGatewayViewProps> = ({
  students,
  staff,
  currentUser,
  role,
  rolePermissions,
  disabledModules = [],
  activeCategory: controlledCategory,
  onCategoryChange,
  onAccessUserPortal,
}) => {
  const [internalCategory, setInternalCategory] = useState<PortalDirectoryCategory>(controlledCategory || "all");
  const activeCategory: PortalDirectoryCategory = controlledCategory || internalCategory;

  const setActiveCategory = (next: PortalDirectoryCategory) => {
    setInternalCategory(next);
    onCategoryChange?.(next);
  };

  useEffect(() => {
    if (controlledCategory) {
      setInternalCategory(controlledCategory);
    }
  }, [controlledCategory]);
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

  const activeCategoryLabelMap: Record<PortalDirectoryCategory, string> = {
    all: `All Accounts (${counts.all})`,
    leadership: `Admins & Leadership (${counts.leadership})`,
    finance: `Bursar & Finance (${counts.finance})`,
    staff: `Staff & Faculty (${counts.staff})`,
    students: `Students (${counts.students})`,
    parents: `Parents (${counts.parents})`,
  };

  return (
    <div className="space-y-4 font-sans">
      {/* Compact Workspace Header Bar (Category switcher lives in Sidebar dropdown on desktop) */}
      <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-2 rounded-xl bg-[#1b2a6b]/8 text-[#1b2a6b] border border-[#1b2a6b]/15 shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-extrabold text-slate-900 tracking-tight truncate">
              User App Portal — {activeCategoryLabelMap[activeCategory]}
            </h2>
            <p className="text-[11px] text-slate-500 truncate">
              Inspect live account configuration and open any portal directly for navigation support.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-bold font-mono">
            Total: {counts.all.toLocaleString()}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200/70 text-[11px] font-bold font-mono">
            Staff &amp; Admins: {(counts.leadership + counts.finance + counts.staff).toLocaleString()}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-sky-50 text-[#1b2a6b] border border-sky-200/70 text-[11px] font-bold font-mono">
            First Login: {counts.firstLoginCount.toLocaleString()}
          </span>

          {/* Mobile Category Dropdown (< lg) */}
          <select
            value={activeCategory}
            onChange={(e) => {
              setActiveCategory(e.target.value as PortalDirectoryCategory);
              setSelectedRoleFilter("all");
              setSelectedDept("all");
            }}
            aria-label="Filter account category"
            className="lg:hidden bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-[#1b2a6b] focus:outline-none focus:border-[#00a2e8]"
          >
            <option value="all">All Accounts ({counts.all})</option>
            <option value="leadership">Admins &amp; Leadership ({counts.leadership})</option>
            <option value="finance">Bursar &amp; Finance ({counts.finance})</option>
            <option value="staff">Staff &amp; Faculty ({counts.staff})</option>
            <option value="students">Students ({counts.students})</option>
            <option value="parents">Parents ({counts.parents})</option>
          </select>
        </div>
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
