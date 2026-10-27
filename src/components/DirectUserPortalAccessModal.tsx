import React, { useState, useMemo } from "react";
import {
  X,
  Search,
  Users,
  GraduationCap,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  Lock,
  Building,
  CreditCard,
  Briefcase,
  AlertTriangle,
  CheckCircle2,
  Filter,
  Zap,
  Phone,
  Mail
} from "lucide-react";
import { Student, Staff, UserRole } from "../types";

interface DirectUserPortalAccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  students: Student[];
  staff: Staff[];
  onSelectUser: (target: {
    admissionNo?: string;
    staffId?: string;
    employeeNo?: string;
    userId?: string;
    role: UserRole;
    fullName: string;
  }) => void;
  currentAdminName: string;
  currentAdminRole: string;
}

export const DirectUserPortalAccessModal: React.FC<DirectUserPortalAccessModalProps> = ({
  isOpen,
  onClose,
  students,
  staff,
  onSelectUser,
  currentAdminName,
  currentAdminRole
}) => {
  const [activeTab, setActiveTab] = useState<"students" | "staff">("students");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState<string>("all");

  // Extract unique departments for staff filter
  const departments = useMemo(() => {
    const set = new Set<string>();
    staff.forEach((st) => {
      if (st.department) set.add(st.department);
    });
    return Array.from(set);
  }, [staff]);

  // Filtered Students
  const filteredStudents = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return students.slice(0, 30); // Show first 30 initially
    return students.filter((s) => {
      const adm = (s.admissionNo || "").toLowerCase();
      const name = (s.fullName || "").toLowerCase();
      const upi = (s.upi || s.nationalId || "").toLowerCase();
      const course = (s.course || s.classId || "").toLowerCase();
      const phone = (s.phone || "").toLowerCase();
      return (
        adm.includes(q) ||
        name.includes(q) ||
        upi.includes(q) ||
        course.includes(q) ||
        phone.includes(q)
      );
    });
  }, [students, searchQuery]);

  // Filtered Staff
  const filteredStaff = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return staff.filter((st) => {
      const matchesDept =
        selectedDepartment === "all" || st.department === selectedDepartment;
      if (!matchesDept) return false;

      if (!q) return true;
      const staffId = (st.staffId || "").toLowerCase();
      const empNo = (st.employeeNo || "").toLowerCase();
      const name = (st.fullName || "").toLowerCase();
      const role = (st.role || "").toLowerCase();
      const dept = (st.department || "").toLowerCase();
      const email = (st.email || "").toLowerCase();
      const phone = (st.phone || "").toLowerCase();
      return (
        staffId.includes(q) ||
        empNo.includes(q) ||
        name.includes(q) ||
        role.includes(q) ||
        dept.includes(q) ||
        email.includes(q) ||
        phone.includes(q)
      );
    });
  }, [staff, searchQuery, selectedDepartment]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-3 sm:p-6 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700/80 rounded-3xl max-w-4xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Top Header */}
        <div className="p-5 sm:p-6 bg-gradient-to-r from-slate-950 via-indigo-950/80 to-slate-900 border-b border-slate-800 text-white relative">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-mono font-black uppercase tracking-widest bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2.5 py-0.5 rounded-full flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                  <span>Top 3 Admin Provision</span>
                </span>
                <span className="text-[10px] font-mono font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2.5 py-0.5 rounded-full">
                  Real User Viewport (Not a Simulation)
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white flex items-center gap-2">
                <span>Universal User Portal Gateway</span>
              </h2>
              <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
                Directly access and operate any specific learner or staff member's live portal by Admission Number or Staff ID. Inspect their actual marks, fee statements, course rosters, and role permissions in real-time.
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl transition-colors cursor-pointer shrink-0"
              title="Close Gateway"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Logged in Authority Indicator */}
          <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
            <span>
              Authorized Controller: <strong className="text-white font-bold">{currentAdminName}</strong> ({currentAdminRole})
            </span>
            <span className="text-[11px] text-amber-300 font-medium hidden sm:inline-flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              <span>Session can be exited at any time via the top viewport bar</span>
            </span>
          </div>
        </div>

        {/* Tab & Search Controls Bar */}
        <div className="p-4 bg-slate-950/60 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Target User Type Tabs */}
          <div className="flex items-center gap-2 bg-slate-900 p-1 rounded-xl border border-slate-800 shrink-0">
            <button
              type="button"
              onClick={() => {
                setActiveTab("students");
                setSearchQuery("");
              }}
              className={`px-4 py-2 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center gap-2 ${
                activeTab === "students"
                  ? "bg-indigo-600 text-white shadow-md"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              <span>Learners / Students ({students.length})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("staff");
                setSearchQuery("");
              }}
              className={`px-4 py-2 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center gap-2 ${
                activeTab === "staff"
                  ? "bg-indigo-600 text-white shadow-md"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Staff &amp; Faculty ({staff.length})</span>
            </button>
          </div>

          {/* Quick Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder={
                activeTab === "students"
                  ? "Search by Admission No (e.g. EITC/CG/001/025), Name, National ID..."
                  : "Search by Staff ID (e.g. ST-FIN, ST-DIR, ADM-001), Name, Role..."
              }
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 text-white pl-10 pr-4 py-2 rounded-xl text-xs font-semibold focus:outline-none focus:border-indigo-500 shadow-inner"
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
        </div>

        {/* Staff Department Filter (Staff tab only) */}
        {activeTab === "staff" && departments.length > 0 && (
          <div className="px-4 py-2.5 bg-slate-900/40 border-b border-slate-800 flex items-center gap-2 overflow-x-auto">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider shrink-0 flex items-center gap-1">
              <Filter className="w-3 h-3 text-slate-400" />
              <span>Department:</span>
            </span>
            <button
              type="button"
              onClick={() => setSelectedDepartment("all")}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer shrink-0 ${
                selectedDepartment === "all"
                  ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                  : "bg-slate-800 text-slate-400 hover:text-white"
              }`}
            >
              All Departments ({staff.length})
            </button>
            {departments.map((dept) => (
              <button
                key={dept}
                type="button"
                onClick={() => setSelectedDepartment(dept)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer shrink-0 ${
                  selectedDepartment === dept
                    ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                    : "bg-slate-800 text-slate-400 hover:text-white"
                }`}
              >
                {dept}
              </button>
            ))}
          </div>
        )}

        {/* User List Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3">
          {/* TAB 1: STUDENTS */}
          {activeTab === "students" && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs text-slate-400 px-1 mb-2">
                <span>
                  Showing {filteredStudents.length} of {students.length} Learners
                </span>
                <span className="text-[11px] font-mono text-slate-400">
                  Select a student to launch their live personal dashboard
                </span>
              </div>

              {filteredStudents.length === 0 ? (
                <div className="text-center py-12 space-y-3 bg-slate-950/40 rounded-2xl border border-slate-800">
                  <GraduationCap className="w-10 h-10 text-slate-600 mx-auto" />
                  <p className="text-sm font-bold text-slate-300">No learners match '{searchQuery}'</p>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    Try searching by another Admission Number, Student Name, or National ID.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredStudents.map((st) => (
                    <div
                      key={st.id}
                      className="p-3.5 bg-slate-950/80 border border-slate-800 hover:border-indigo-500/60 rounded-2xl transition-all flex items-center justify-between gap-3 group shadow-sm hover:shadow-indigo-950/40"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-black text-xs text-amber-300 bg-amber-950/60 border border-amber-800/60 px-2 py-0.5 rounded-md">
                            {st.admissionNo || "UNASSIGNED"}
                          </span>
                          <span className="text-[10px] font-bold text-slate-400 uppercase bg-slate-800 px-1.5 py-0.5 rounded">
                            {st.classId || "Cohort 2026"}
                          </span>
                        </div>
                        <h4 className="text-sm font-bold text-white group-hover:text-amber-300 transition-colors truncate">
                          {st.fullName}
                        </h4>
                        <div className="text-[11px] text-slate-400 flex items-center gap-3 flex-wrap">
                          {st.phone && (
                            <span className="flex items-center gap-1">
                              <Phone className="w-3 h-3 text-slate-400" />
                              <span>{st.phone}</span>
                            </span>
                          )}
                          {st.nationalId && <span>ID: {st.nationalId}</span>}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          onSelectUser({
                            admissionNo: st.admissionNo,
                            userId: st.id,
                            role: UserRole.STUDENT,
                            fullName: st.fullName
                          })
                        }
                        className="px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black rounded-xl transition-all flex items-center gap-1.5 shadow-md cursor-pointer shrink-0 active:scale-95 group-hover:bg-amber-500 group-hover:text-slate-950"
                      >
                        <span>Access Portal</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: STAFF & FACULTY */}
          {activeTab === "staff" && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs text-slate-400 px-1 mb-2">
                <span>
                  Showing {filteredStaff.length} of {staff.length} Staff Members
                </span>
                <span className="text-[11px] font-mono text-slate-400">
                  Select a staff member to enter their specific role portal
                </span>
              </div>

              {filteredStaff.length === 0 ? (
                <div className="text-center py-12 space-y-3 bg-slate-950/40 rounded-2xl border border-slate-800">
                  <Users className="w-10 h-10 text-slate-600 mx-auto" />
                  <p className="text-sm font-bold text-slate-300">No staff members match '{searchQuery}'</p>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    Try searching by another Staff ID, Employee Number, or Role.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredStaff.map((st) => (
                    <div
                      key={st.id}
                      className="p-3.5 bg-slate-950/80 border border-slate-800 hover:border-emerald-500/60 rounded-2xl transition-all flex items-center justify-between gap-3 group shadow-sm hover:shadow-emerald-950/40"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono font-black text-xs text-emerald-300 bg-emerald-950/60 border border-emerald-800/60 px-2 py-0.5 rounded-md">
                            {st.staffId || st.employeeNo || "STAFF"}
                          </span>
                          <span className="text-[10px] font-extrabold text-indigo-300 uppercase bg-indigo-950/60 border border-indigo-800/50 px-2 py-0.5 rounded">
                            {st.role || "Staff"}
                          </span>
                        </div>
                        <h4 className="text-sm font-bold text-white group-hover:text-emerald-300 transition-colors truncate">
                          {st.fullName}
                        </h4>
                        <div className="text-[11px] text-slate-400 flex items-center gap-3 flex-wrap">
                          {st.department && (
                            <span className="flex items-center gap-1">
                              <Building className="w-3 h-3 text-slate-400" />
                              <span>{st.department}</span>
                            </span>
                          )}
                          {st.email && (
                            <span className="flex items-center gap-1">
                              <Mail className="w-3 h-3 text-slate-400" />
                              <span>{st.email}</span>
                            </span>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          onSelectUser({
                            staffId: st.staffId,
                            employeeNo: st.employeeNo,
                            userId: st.id,
                            role: (st.role as UserRole) || UserRole.TEACHER,
                            fullName: st.fullName
                          })
                        }
                        className="px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black rounded-xl transition-all flex items-center gap-1.5 shadow-md cursor-pointer shrink-0 active:scale-95 group-hover:bg-emerald-400 group-hover:text-slate-950"
                      >
                        <span>Access Portal</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Bottom Footer */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between gap-3 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              Real-time synchronization: Any grades entered or fee changes logged will directly write to the database ledger under institutional audit logs.
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl font-bold transition-colors cursor-pointer shrink-0"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
