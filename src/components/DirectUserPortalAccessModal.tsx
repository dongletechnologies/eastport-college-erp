import React, { useEffect, useMemo, useState } from "react";
import {
  X,
  Search,
  Users,
  GraduationCap,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  Lock,
  Filter,
  Zap,
  Phone,
  Mail,
  KeyRound,
  Eye,
} from "lucide-react";
import { Staff, Student, UserAccount, UserRole } from "../types";
import { EastportCollegeDatabase } from "../db";
import {
  buildPortalDirectoryAccounts,
  filterPortalDirectoryAccounts,
  PortalDirectoryAccount,
  PortalDirectoryCategory,
} from "../utils/userPortalDirectory";
import { AccessUserPortalTarget } from "./UserPortalGatewayView";
import { PaginationBar, paginateItems } from "./PaginationBar";

interface DirectUserPortalAccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  students: Student[];
  staff: Staff[];
  rolePermissions?: Record<string, string[]>;
  disabledModules?: string[];
  onSelectUser: (target: AccessUserPortalTarget) => void;
  currentAdminName: string;
  currentAdminRole: string;
}

export const DirectUserPortalAccessModal: React.FC<DirectUserPortalAccessModalProps> = ({
  isOpen,
  onClose,
  students,
  staff,
  rolePermissions,
  disabledModules = [],
  onSelectUser,
  currentAdminName,
  currentAdminRole,
}) => {
  const [activeCategory, setActiveCategory] = useState<PortalDirectoryCategory>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState<string>("all");
  const [page, setPage] = useState(1);
  const pageSize = 12;

  const userAccounts = useMemo(() => {
    return EastportCollegeDatabase.get<UserAccount[]>("user_accounts") || [];
  }, [isOpen, students, staff]);

  const directoryEntries = useMemo(() => {
    return buildPortalDirectoryAccounts({
      userAccounts,
      students,
      staff,
      rolePermissions,
      disabledModules,
    });
  }, [userAccounts, students, staff, rolePermissions, disabledModules]);

  const departments = useMemo(() => {
    const source =
      activeCategory === "all"
        ? directoryEntries
        : directoryEntries.filter((e) => e.category === activeCategory);
    return Array.from(new Set(source.map((e) => e.department).filter(Boolean))).sort();
  }, [directoryEntries, activeCategory]);

  const filteredEntries = useMemo(() => {
    return filterPortalDirectoryAccounts(directoryEntries, {
      category: activeCategory,
      searchQuery,
      departmentFilter: selectedDepartment,
    });
  }, [directoryEntries, activeCategory, searchQuery, selectedDepartment]);

  useEffect(() => {
    setPage(1);
  }, [activeCategory, searchQuery, selectedDepartment, isOpen]);

  const pagination = useMemo(
    () => paginateItems(filteredEntries, page, pageSize),
    [filteredEntries, page]
  );

  if (!isOpen) return null;

  const handleLaunch = (entry: PortalDirectoryAccount) => {
    onSelectUser({
      admissionNo: entry.admissionNo,
      staffId: entry.staffId,
      employeeNo: entry.employeeNo,
      userId: entry.userAccount?.id || entry.accountId,
      email: entry.email,
      role: entry.role,
      fullName: entry.fullName,
      userAccount: entry.userAccount,
    });
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-3 sm:p-6 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700/80 rounded-3xl max-w-4xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="p-5 bg-gradient-to-r from-slate-950 via-indigo-950/80 to-slate-900 border-b border-slate-800 text-white">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-mono font-black uppercase tracking-widest bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2.5 py-0.5 rounded-full flex items-center gap-1.5">
                  <Lock className="w-3 h-3 text-amber-400" />
                  <span>Top 3 System Admins</span>
                </span>
                <span className="text-[10px] font-mono font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2.5 py-0.5 rounded-full">
                  Exact Live User App View
                </span>
              </div>
              <h2 className="text-xl font-black tracking-tight text-white flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                <span>Switch Into Any User&apos;s App Portal</span>
              </h2>
              <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
                Open any student, staff member, bursar, or administrator account exactly as it exists so you can see their screen and guide them through navigation.
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl transition-colors cursor-pointer shrink-0"
              title="Close User App Portal Switcher"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
            <span>
              Authorized System Admin: <strong className="text-white font-bold">{currentAdminName}</strong> ({currentAdminRole})
            </span>
            <span className="text-[11px] text-amber-300 font-medium hidden sm:inline-flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              <span>Return to User App Portal anytime via the top support bar</span>
            </span>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="p-3.5 bg-slate-950/70 border-b border-slate-800 space-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "all", label: `All (${directoryEntries.length})` },
                { id: "leadership", label: "Admins & Leadership" },
                { id: "finance", label: "Bursar & Finance" },
                { id: "staff", label: "Staff & Faculty" },
                { id: "students", label: "Students" },
                { id: "parents", label: "Parents" },
              ] as Array<{ id: PortalDirectoryCategory; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveCategory(tab.id);
                  setSelectedDepartment("all");
                }}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                  activeCategory === tab.id
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search by Name, Admission No, Staff ID, Email, or Phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 text-white pl-10 pr-8 py-2 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-500"
                autoFocus
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {departments.length > 0 && (
              <div className="flex items-center gap-1.5 sm:w-64 shrink-0">
                <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <select
                  value={selectedDepartment}
                  onChange={(e) => setSelectedDepartment(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 text-slate-200 px-3 py-2 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-500 cursor-pointer"
                >
                  <option value="all">All Departments / Courses</option>
                  {departments.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        {/* Paginated Results */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {filteredEntries.length === 0 ? (
            <div className="text-center py-10 space-y-2 bg-slate-950/40 rounded-2xl border border-slate-800">
              <Users className="w-9 h-9 text-slate-600 mx-auto" />
              <p className="text-sm font-bold text-slate-300">No user accounts matched</p>
              <p className="text-xs text-slate-500">Try a different search query or filter.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {pagination.pageItems.map((entry) => (
                <div
                  key={entry.key}
                  className="p-3.5 bg-slate-950/80 border border-slate-800 hover:border-indigo-500/60 rounded-2xl transition-all flex items-center justify-between gap-3 group"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono font-black text-[10.5px] text-amber-300 bg-amber-950/60 border border-amber-800/60 px-2 py-0.5 rounded-md truncate max-w-[140px]">
                        {entry.identifier}
                      </span>
                      <span className="text-[10px] font-extrabold text-indigo-300 uppercase bg-indigo-950/60 border border-indigo-800/50 px-2 py-0.5 rounded">
                        {entry.role}
                      </span>
                      {entry.status === "Suspended" && (
                        <span className="text-[9.5px] font-bold text-rose-300 bg-rose-950/70 border border-rose-700/60 px-1.5 py-0.5 rounded">
                          Suspended
                        </span>
                      )}
                      {entry.isReadOnly && (
                        <span className="text-[9.5px] font-bold text-purple-300 bg-purple-950/70 border border-purple-700/60 px-1.5 py-0.5 rounded inline-flex items-center gap-0.5">
                          <Eye className="w-2.5 h-2.5" /> Read-Only
                        </span>
                      )}
                    </div>

                    <h4 className="text-sm font-bold text-white group-hover:text-amber-300 transition-colors truncate">
                      {entry.fullName}
                    </h4>

                    <div className="text-[11px] text-slate-400 flex items-center gap-2.5 flex-wrap">
                      {entry.email && (
                        <span className="flex items-center gap-1 truncate max-w-[190px]">
                          <Mail className="w-3 h-3 shrink-0" />
                          <span className="truncate">{entry.email}</span>
                        </span>
                      )}
                      {entry.phone && (
                        <span className="flex items-center gap-1">
                          <Phone className="w-3 h-3 shrink-0" />
                          <span>{entry.phone}</span>
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 text-[10px] text-slate-400">
                        <KeyRound className="w-2.5 h-2.5" />
                        {entry.isFirstLogin ? "First-Login" : "Password Set"}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleLaunch(entry)}
                    className="px-3 py-2 bg-indigo-600 hover:bg-amber-500 hover:text-slate-950 text-white text-xs font-black rounded-xl transition-all flex items-center gap-1.5 shadow-md cursor-pointer shrink-0 active:scale-95"
                  >
                    <span>Open App</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {filteredEntries.length > pageSize && (
            <div className="bg-white rounded-xl p-2">
              <PaginationBar
                currentPage={pagination.currentPage}
                totalItems={pagination.totalItems}
                pageSize={pagination.pageSize}
                onPageChange={setPage}
                itemLabel="accounts"
              />
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3.5 bg-slate-950 border-t border-slate-800 flex items-center justify-between gap-3 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              You are viewing this user&apos;s exact permissions, sidebar, and live records to help them navigate.
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl font-bold transition-colors cursor-pointer shrink-0"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
