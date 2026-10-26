import React, { useState, useMemo } from "react";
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
  CheckCircle2,
  Sparkles,
  Phone,
  Mail,
  Filter
} from "lucide-react";
import { Student, Staff, UserRole } from "../types";
import { EastportCollegeDatabase } from "../db";

interface UserPortalGatewayViewProps {
  students: Student[];
  staff: Staff[];
  currentUser?: any;
  onAccessUserPortal?: (target: {
    admissionNo?: string;
    staffId?: string;
    employeeNo?: string;
    userId?: string;
    role: UserRole;
    fullName: string;
  }) => void;
}

export type GatewaySubmodule = "admins" | "bursar" | "staff" | "students";

export const UserPortalGatewayView: React.FC<UserPortalGatewayViewProps> = ({
  students,
  staff,
  currentUser,
  onAccessUserPortal
}) => {
  const [activeSubmodule, setActiveSubmodule] = useState<GatewaySubmodule>("admins");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDept, setSelectedDept] = useState("all");

  // Load genuine user accounts from database
  const userAccounts = useMemo(() => {
    return EastportCollegeDatabase.get<any[]>("user_accounts") || [];
  }, []);

  // Filter out Developer and Kevin Obiye as explicitly instructed by user
  const isExcluded = (id?: string, name?: string, email?: string) => {
    const cleanId = (id || "").toLowerCase();
    const cleanName = (name || "").toLowerCase();
    const cleanEmail = (email || "").toLowerCase();

    return (
      cleanId === "usr-dev-001" ||
      cleanId === "usr-superadmin" ||
      cleanId === "usr-admin-obiye" ||
      cleanName.includes("nyabuto") ||
      cleanName.includes("obiye") ||
      cleanEmail.includes("nyabuto") ||
      cleanEmail.includes("kevin.obiye") ||
      cleanEmail.includes("obiye")
    );
  };

  // 1. School Admins & Leadership
  const schoolAdminsList = useMemo(() => {
    const list: Array<{
      id: string;
      fullName: string;
      role: UserRole;
      roleLabel: string;
      email?: string;
      phone?: string;
      identifier: string;
      department?: string;
      photoUrl?: string;
    }> = [];

    // From user accounts with admin or leadership roles
    userAccounts.forEach(acc => {
      if (!acc) return;
      if (isExcluded(acc.id, acc.fullName, acc.email)) return;

      const r = (acc.role || "").toString();
      const isLeadership =
        r === UserRole.ADMIN ||
        r === UserRole.PRINCIPAL ||
        r === UserRole.DIRECTOR ||
        r === UserRole.SUPER_ADMIN ||
        r === "School Admin" ||
        r === "Principal / Director" ||
        r === "Deputy Principal" ||
        r === "Academic Dean";

      if (isLeadership) {
        list.push({
          id: acc.id || acc.employeeNo,
          fullName: acc.fullName,
          role: acc.role || UserRole.ADMIN,
          roleLabel: acc.role || "School Administrator",
          email: acc.email,
          phone: acc.phone,
          identifier: acc.employeeNo || acc.id || "ADMIN",
          department: acc.department || "Executive Administration",
          photoUrl: acc.photoUrl
        });
      }
    });

    // Also include leadership staff from staff directory if not already present
    staff.forEach(st => {
      if (!st) return;
      if (isExcluded(st.id, st.fullName, st.email)) return;

      const r = (st.role || "").toString();
      const isLeadership =
        r.toLowerCase().includes("admin") ||
        r.toLowerCase().includes("principal") ||
        r.toLowerCase().includes("dean") ||
        r.toLowerCase().includes("director") ||
        r.toLowerCase().includes("registrar");

      if (isLeadership && !list.some(item => item.fullName.toLowerCase() === st.fullName.toLowerCase())) {
        list.push({
          id: st.id || st.staffId,
          fullName: st.fullName,
          role: UserRole.ADMIN,
          roleLabel: st.role || "Executive Leadership",
          email: st.email,
          phone: st.phone,
          identifier: st.employeeNo || st.staffId || "ADMIN",
          department: st.department || "Administration",
          photoUrl: st.photoUrl
        });
      }
    });

    return list;
  }, [userAccounts, staff]);

  // 2. Bursar & Finance Accounts
  const bursarList = useMemo(() => {
    const list: Array<{
      id: string;
      fullName: string;
      role: UserRole;
      roleLabel: string;
      email?: string;
      phone?: string;
      identifier: string;
      department?: string;
      photoUrl?: string;
    }> = [];

    userAccounts.forEach(acc => {
      if (!acc) return;
      if (isExcluded(acc.id, acc.fullName, acc.email)) return;

      const r = (acc.role || "").toString();
      if (r === UserRole.BURSAR || r === "Accountant / Bursar" || r.toLowerCase().includes("bursar") || r.toLowerCase().includes("accountant") || r.toLowerCase().includes("finance")) {
        list.push({
          id: acc.id || acc.employeeNo,
          fullName: acc.fullName,
          role: UserRole.BURSAR,
          roleLabel: "Bursar & Finance Officer",
          email: acc.email,
          phone: acc.phone,
          identifier: acc.employeeNo || acc.id || "FIN-001",
          department: "Accounts & Financial Control",
          photoUrl: acc.photoUrl
        });
      }
    });

    staff.forEach(st => {
      if (!st) return;
      if (isExcluded(st.id, st.fullName, st.email)) return;

      const r = (st.role || "").toString().toLowerCase();
      const d = (st.department || "").toLowerCase();
      if ((r.includes("bursar") || r.includes("accountant") || r.includes("finance") || d.includes("finance") || d.includes("accounts")) && !list.some(item => item.fullName.toLowerCase() === st.fullName.toLowerCase())) {
        list.push({
          id: st.id || st.staffId,
          fullName: st.fullName,
          role: UserRole.BURSAR,
          roleLabel: st.role || "Accountant / Bursar",
          email: st.email,
          phone: st.phone,
          identifier: st.employeeNo || st.staffId || "FIN-001",
          department: st.department || "Finance & Accounts",
          photoUrl: st.photoUrl
        });
      }
    });

    return list;
  }, [userAccounts, staff]);

  // 3. Staff & Faculty (Teaching + Non-Teaching, excluding Developer and Kevin Obiye)
  const staffList = useMemo(() => {
    return staff
      .filter(st => st && !isExcluded(st.id, st.fullName, st.email))
      .map(st => ({
        id: st.id || st.staffId,
        fullName: st.fullName,
        role: st.type === "teaching" ? UserRole.TEACHER : UserRole.STAFF,
        roleLabel: st.role || (st.type === "teaching" ? "Lecturer / Tutor" : "Institutional Staff"),
        email: st.email,
        phone: st.phone,
        identifier: st.employeeNo || st.staffId || "STAFF",
        department: st.department || (st.type === "teaching" ? "Academic Faculty" : "Campus Operations"),
        photoUrl: st.photoUrl,
        type: st.type
      }));
  }, [staff]);

  // 4. Registered Students
  const studentsList = useMemo(() => {
    return students
      .filter(s => s && s.admissionNo)
      .map(s => ({
        id: s.id,
        fullName: s.fullName,
        role: UserRole.STUDENT,
        roleLabel: "Enrolled Student",
        email: s.email,
        phone: s.phone,
        identifier: s.admissionNo,
        department: s.course || s.classId || "TVET Curriculum",
        photoUrl: s.photoUrl || (s as any).passportPhoto,
        status: s.status || "Active",
        upi: s.upi || s.nationalId
      }));
  }, [students]);

  // Filter based on active submodule and search query
  const displayedItems = useMemo(() => {
    let source: any[] = [];
    if (activeSubmodule === "admins") source = schoolAdminsList;
    else if (activeSubmodule === "bursar") source = bursarList;
    else if (activeSubmodule === "staff") source = staffList;
    else if (activeSubmodule === "students") source = studentsList;

    const q = searchQuery.toLowerCase().trim();
    return source.filter(item => {
      if (selectedDept !== "all" && item.department !== selectedDept) return false;
      if (!q) return true;

      const name = (item.fullName || "").toLowerCase();
      const id = (item.identifier || "").toLowerCase();
      const phone = (item.phone || "").toLowerCase();
      const email = (item.email || "").toLowerCase();
      const dept = (item.department || "").toLowerCase();
      const role = (item.roleLabel || "").toLowerCase();

      return (
        name.includes(q) ||
        id.includes(q) ||
        phone.includes(q) ||
        email.includes(q) ||
        dept.includes(q) ||
        role.includes(q)
      );
    });
  }, [activeSubmodule, schoolAdminsList, bursarList, staffList, studentsList, searchQuery, selectedDept]);

  // Extract departments for filter
  const availableDepts = useMemo(() => {
    let source: any[] = [];
    if (activeSubmodule === "admins") source = schoolAdminsList;
    else if (activeSubmodule === "bursar") source = bursarList;
    else if (activeSubmodule === "staff") source = staffList;
    else if (activeSubmodule === "students") source = studentsList;

    const set = new Set<string>();
    source.forEach(item => {
      if (item.department) set.add(item.department);
    });
    return Array.from(set);
  }, [activeSubmodule, schoolAdminsList, bursarList, staffList, studentsList]);

  // Handle launch portal click
  const handleLaunch = (item: any) => {
    if (!onAccessUserPortal) {
      alert("Portal switcher service is not available in the current context.");
      return;
    }

    onAccessUserPortal({
      admissionNo: activeSubmodule === "students" ? item.identifier : undefined,
      staffId: activeSubmodule !== "students" ? item.identifier : undefined,
      employeeNo: item.identifier,
      userId: item.id,
      role: item.role,
      fullName: item.fullName
    });
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Module Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-2xl p-6 text-white shadow-xl border border-indigo-800/40 relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 border border-amber-500/30">
                <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                Universal User Portal Gateway
              </span>
              <span className="text-xs text-slate-400">•</span>
              <span className="text-xs text-emerald-400 font-mono font-bold">Authorized for Top 3 Super Administrators</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-black tracking-tight text-white">
              Executive User Portal Gateway &amp; Live Session Console
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              Launch into the live operational portal of any registered School Administrator, Bursar, Lecturer, or Student. Displays genuine live database accounts without test simulation placeholders.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="px-4 py-3 bg-slate-800/80 border border-slate-700/60 rounded-xl text-left">
              <div className="text-[10px] text-slate-400 uppercase font-bold">Total Learners</div>
              <div className="text-lg font-black text-emerald-400 font-mono">{studentsList.length.toLocaleString()}</div>
            </div>

            <div className="px-4 py-3 bg-indigo-900/50 border border-indigo-700/50 rounded-xl text-left">
              <div className="text-[10px] text-indigo-300 uppercase font-bold">Total Staff</div>
              <div className="text-lg font-black text-amber-300 font-mono">{staffList.length.toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Submodule Navigation Tabs */}
      <div className="flex flex-wrap bg-slate-100 p-1.5 rounded-2xl gap-1 max-w-3xl">
        <button
          type="button"
          onClick={() => {
            setActiveSubmodule("admins");
            setSelectedDept("all");
          }}
          className={`flex-1 min-w-[130px] py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
            activeSubmodule === "admins"
              ? "bg-white text-indigo-900 shadow-sm border border-slate-200"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Building className="w-4 h-4 text-slate-600" />
          <span>School Admins ({schoolAdminsList.length})</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveSubmodule("bursar");
            setSelectedDept("all");
          }}
          className={`flex-1 min-w-[130px] py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
            activeSubmodule === "bursar"
              ? "bg-white text-indigo-900 shadow-sm border border-slate-200"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <CreditCard className="w-4 h-4 text-slate-600" />
          <span>Bursar &amp; Finance ({bursarList.length})</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveSubmodule("staff");
            setSelectedDept("all");
          }}
          className={`flex-1 min-w-[130px] py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
            activeSubmodule === "staff"
              ? "bg-white text-indigo-900 shadow-sm border border-slate-200"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Briefcase className="w-4 h-4 text-slate-600" />
          <span>Staff &amp; Faculty ({staffList.length})</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveSubmodule("students");
            setSelectedDept("all");
          }}
          className={`flex-1 min-w-[130px] py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
            activeSubmodule === "students"
              ? "bg-white text-indigo-900 shadow-sm border border-slate-200"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <GraduationCap className="w-4 h-4 text-slate-600" />
          <span>Students ({studentsList.length})</span>
        </button>
      </div>

      {/* Search & Department Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
          <input
            type="text"
            placeholder={
              activeSubmodule === "students"
                ? "Search by student name, admission number, national ID, or course..."
                : "Search by staff name, employee ID, role, department, or phone..."
            }
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-indigo-500"
          />
        </div>

        {availableDepts.length > 0 && (
          <div className="flex items-center gap-2 w-full md:w-auto shrink-0">
            <Filter className="w-3.5 h-3.5 text-slate-500" />
            <select
              value={selectedDept}
              onChange={e => setSelectedDept(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:bg-white focus:border-indigo-500 cursor-pointer"
            >
              <option value="all">All Departments / Faculties</option>
              {availableDepts.map(d => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Grid of Users */}
      {displayedItems.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 shadow-xs space-y-3">
          <Users className="w-12 h-12 text-slate-300 mx-auto" />
          <h4 className="text-sm font-bold text-slate-700">No registered accounts found</h4>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {searchQuery
              ? `No user records matched "${searchQuery}". Try searching with a different name or ID.`
              : "No user accounts have been registered under this category yet."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {displayedItems.map((item, idx) => (
            <div
              key={item.id || item.identifier || idx}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-indigo-300 hover:shadow-md transition-all flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-start gap-3.5">
                  {/* Photo / Avatar */}
                  <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                    {item.photoUrl ? (
                      <img
                        src={item.photoUrl}
                        alt={item.fullName}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          // Fallback to silhouette icon on image load failure
                          (e.target as HTMLElement).style.display = "none";
                        }}
                      />
                    ) : activeSubmodule === "students" ? (
                      <GraduationCap className="w-6 h-6 text-indigo-600" />
                    ) : (
                      <UserCheck className="w-6 h-6 text-slate-600" />
                    )}
                  </div>

                  <div className="space-y-1 flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono text-[10.5px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded truncate">
                        {item.identifier}
                      </span>
                      <span className="text-[10px] font-extrabold uppercase text-slate-600 bg-slate-100 px-2 py-0.5 rounded shrink-0">
                        {item.roleLabel}
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-slate-900 truncate" title={item.fullName}>
                      {item.fullName}
                    </h4>

                    <div className="text-[11px] text-slate-500 truncate" title={item.department}>
                      {item.department}
                    </div>
                  </div>
                </div>

                {/* Contact info strip */}
                <div className="pt-2 border-t border-slate-100 flex flex-col gap-1 text-[11px] text-slate-600 font-mono">
                  {item.phone && (
                    <div className="flex items-center gap-1.5 truncate">
                      <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                      <span>{item.phone}</span>
                    </div>
                  )}
                  {item.email && (
                    <div className="flex items-center gap-1.5 truncate">
                      <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                      <span>{item.email}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Button */}
              <button
                type="button"
                onClick={() => handleLaunch(item)}
                className="w-full py-2.5 px-4 bg-slate-900 hover:bg-indigo-600 active:scale-98 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer group"
              >
                <span>Launch {activeSubmodule === "students" ? "Student" : activeSubmodule === "bursar" ? "Bursar" : activeSubmodule === "admins" ? "Admin" : "Staff"} Portal</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
