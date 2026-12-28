import React, { useState, useMemo, useEffect } from "react";
import { paginateItems, PaginationBar } from "./PaginationBar";
import {
  GraduationCap,
  Award,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Clock,
  Search,
  Filter,
  Download,
  Users,
  Building,
  Briefcase,
  BookOpen,
  DollarSign,
  Library,
  Home,
  FileText,
  UserCheck,
  Calendar,
  Sparkles,
  ChevronRight,
  ExternalLink,
  Plus,
  RefreshCw,
  Eye,
  Check,
  X,
  Phone,
  Mail,
  Linkedin,
  MapPin,
  TrendingUp,
  ShieldAlert,
  ArrowRight,
  Printer,
  Megaphone,
  ClipboardList
} from "lucide-react";
import {
  Student,
  Staff,
  AlumniRecord,
  StudentClearanceRecord,
  GraduationCohort,
  ClearanceDepartmentKey,
  Gender,
  StudentStatus
} from "../types";
import { AlumniService, INITIAL_ALUMNI_RECORDS, INITIAL_GRADUATION_COHORTS } from "../services/alumniService";
import { EastportCollegeDatabase } from "../db";
import GraduationPostingAndListSection from "./GraduationPostingAndListSection";

interface AlumniClearanceViewProps {
  role: string;
  currentUser: any;
  students: Student[];
  staff: Staff[];
  schoolName?: string;
  logAction?: (action: string, details: string) => void;
  onSwitchTab?: (tabId: string) => void;
  onUpdateStudents?: (students: Student[]) => void;
  onPostAnnouncement?: (title: string, content: string, targetAudience: string) => void;
}

export default function AlumniClearanceView({
  role,
  currentUser,
  students = [],
  staff = [],
  schoolName = "Eastport International Training College",
  logAction,
  onSwitchTab,
  onUpdateStudents,
  onPostAnnouncement
}: AlumniClearanceViewProps) {
  const [activeSubTab, setActiveSubTab] = useState<
    "graduation_list" | "graduation_postings" | "directory" | "clearance_hub" | "batch_wizard" | "certificate_register" | "career_analytics"
  >("graduation_list");

  // Role & Permissions
  const isStudentRole = role === "Student";
  const isParentRole = role === "Parent / Guardian" || role === "Parent";
  const isStudentOrParent = isStudentRole || isParentRole;
  const isAdminRole = [
    "System Developer",
    "Super Admin",
    "Principal Super Admin",
    "School Admin",
    "Principal",
    "Principal / Director",
    "School Director",
    "Deputy Principal",
    "Academic Dean",
    "Dean of Studies",
    "Examination Master",
    "System Auditor"
  ].includes(role);
  const canManageGraduation =
    !isStudentOrParent &&
    (isAdminRole ||
      role.includes("Accountant") ||
      role.includes("Bursar") ||
      role.includes("Registrar") ||
      role.includes("Receptionist"));

  const canSignOffDept = (deptKey: ClearanceDepartmentKey): boolean => {
    if (isStudentOrParent) return false;
    if (isAdminRole) return true;
    if (deptKey === "finance" && (role.includes("Accountant") || role.includes("Bursar"))) return true;
    if (deptKey === "library" && role.includes("Librarian")) return true;
    if (deptKey === "hostel" && role.includes("Hostel")) return true;
    if (deptKey === "academicDept" && (role.includes("Dean") || role.includes("Teacher") || role.includes("Lecturer") || role.includes("Store"))) return true;
    if (deptKey === "exams" && (role.includes("Dean") || role.includes("Exam"))) return true;
    if (deptKey === "registry" && (role.includes("Dean") || role.includes("Receptionist") || role.includes("Admin"))) return true;
    return false;
  };

  // State
  const [alumniList, setAlumniList] = useState<AlumniRecord[]>(() => AlumniService.getAlumni());
  const [clearanceList, setClearanceList] = useState<StudentClearanceRecord[]>(() => {
    const existing = AlumniService.getClearanceRecords();
    if (existing.length === 0 && students.length > 0) {
      // Only initialize clearance for genuinely graduated students (never fabricate dummy records for active students)
      const gradStudents = students.filter(s => s.status === StudentStatus.GRADUATED);
      if (gradStudents.length > 0) {
        return gradStudents.map(s => AlumniService.initiateClearance(s, `Class of ${new Date().getFullYear()}`));
      }
    }
    return existing;
  });
  const [cohorts, setCohorts] = useState<GraduationCohort[]>(() => AlumniService.getCohorts());

  // Real-time synchronization: ensure any graduated student from students registry is routed directly into Alumni Directory
  useEffect(() => {
    const liveAlumni = AlumniService.getAlumni();
    const gradStudents = (students || []).filter(s => s && s.status === StudentStatus.GRADUATED);
    const merged = [...liveAlumni];

    gradStudents.forEach(st => {
      const exists = merged.some(
        a => a.studentId === st.id || (a.admissionNo && st.admissionNo && a.admissionNo.toLowerCase() === st.admissionNo.toLowerCase())
      );
      if (!exists) {
        const enrollYear = parseInt(st.admissionDate ? st.admissionDate.substring(0, 4) : "2023", 10) || 2023;
        const gradYear = enrollYear + 2;
        merged.unshift({
          id: `ALUM-${st.id}`,
          studentId: st.id,
          admissionNo: st.admissionNo,
          fullName: st.fullName,
          gender: st.gender,
          nationalId: st.nationalId,
          phone: st.phone || "+254 700 000 000",
          email: st.email || `${st.admissionNo.toLowerCase().replace(/[^a-z0-9]/g, "_")}@alumni.eastport.ac.ke`,
          courseId: st.classId,
          courseName: st.classId,
          departmentId: "Academic Faculty",
          departmentName: "Academic Faculty",
          enrollmentYear: enrollYear,
          graduationYear: gradYear,
          graduationDate: `${gradYear}-11-28`,
          cohort: `Class of ${gradYear}`,
          awardLevel: "Diploma",
          finalGrade: "Distinction",
          clearanceStatus: (st.balance <= 0) ? "Fully Cleared" : "Pending Clearance",
          certificateStatus: (st.balance <= 0) ? "Ready for Collection" : "Not Issued",
          certificateSerialNo: `EITC/CERT/${gradYear}/${st.admissionNo.replace(/\D/g, "").slice(-4) || "1001"}`,
          employmentStatus: "Employed",
          notes: "Synchronized from Graduated student records."
        });
      }
    });

    setAlumniList(merged);
  }, [students]);

  // Search & Filter state for Alumni Directory
  const [directorySearch, setDirectorySearch] = useState("");
  const [selectedCohortFilter, setSelectedCohortFilter] = useState("All");
  const [selectedDepartmentFilter, setSelectedDepartmentFilter] = useState("All");
  const [selectedAwardFilter, setSelectedAwardFilter] = useState("All");
  const [selectedEmploymentFilter, setSelectedEmploymentFilter] = useState("All");
  const [alumniDirPage, setAlumniDirPage] = useState(1);
  const [alumniDirPageSize, setAlumniDirPageSize] = useState(25);
  const [certTrackerPage, setCertTrackerPage] = useState(1);
  const [certTrackerPageSize, setCertTrackerPageSize] = useState(25);

  useEffect(() => {
    setAlumniDirPage(1);
  }, [directorySearch, selectedCohortFilter, selectedDepartmentFilter, selectedAwardFilter, selectedEmploymentFilter]);

  // Search & Filter state for Clearance Hub
  const [clearanceSearch, setClearanceSearch] = useState("");
  const [clearanceStatusFilter, setClearanceStatusFilter] = useState("All");
  const [selectedClearanceRecord, setSelectedClearanceRecord] = useState<StudentClearanceRecord | null>(null);

  // Selected Alumni Dossier Modal
  const [selectedAlumniDossier, setSelectedAlumniDossier] = useState<AlumniRecord | null>(null);

  // Certificate Issuance Modal State
  const [issuingAlumni, setIssuingAlumni] = useState<AlumniRecord | null>(null);
  const [serialNoInput, setSerialNoInput] = useState("");
  const [collectorNameInput, setCollectorNameInput] = useState("");

  // Batch Wizard State
  const [wizardSelectedClass, setWizardSelectedClass] = useState("All");
  const [wizardSelectedStudents, setWizardSelectedStudents] = useState<string[]>([]);
  const [wizardCohortName, setWizardCohortName] = useState("Class of 2025 - December Congregation");
  const [wizardGradYear, setWizardGradYear] = useState<number>(2025);
  const [wizardAwardLevel, setWizardAwardLevel] = useState<AlumniRecord["awardLevel"]>("Diploma");
  const [wizardSuccessMessage, setWizardSuccessMessage] = useState("");

  // Clearance Action Modal (for department sign-off)
  const [signOffTarget, setSignOffTarget] = useState<{
    record: StudentClearanceRecord;
    deptKey: ClearanceDepartmentKey;
  } | null>(null);
  const [signOffRemarks, setSignOffRemarks] = useState("");
  const [signOffStatus, setSignOffStatus] = useState<"Cleared" | "Attention Required" | "Waived">("Cleared");

  // Filtered Alumni
  const filteredAlumni = useMemo(() => {
    return alumniList.filter(a => {
      const q = directorySearch.toLowerCase();
      const matchSearch =
        !q ||
        a.fullName.toLowerCase().includes(q) ||
        a.admissionNo.toLowerCase().includes(q) ||
        a.courseName.toLowerCase().includes(q) ||
        (a.currentEmployer && a.currentEmployer.toLowerCase().includes(q)) ||
        (a.jobTitle && a.jobTitle.toLowerCase().includes(q));

      const matchCohort = selectedCohortFilter === "All" || a.cohort === selectedCohortFilter;
      const matchDept = selectedDepartmentFilter === "All" || a.departmentName.toLowerCase().includes(selectedDepartmentFilter.toLowerCase()) || a.departmentId === selectedDepartmentFilter;
      const matchAward = selectedAwardFilter === "All" || a.awardLevel === selectedAwardFilter;
      const matchEmployment = selectedEmploymentFilter === "All" || a.employmentStatus === selectedEmploymentFilter;

      return matchSearch && matchCohort && matchDept && matchAward && matchEmployment;
    });
  }, [alumniList, directorySearch, selectedCohortFilter, selectedDepartmentFilter, selectedAwardFilter, selectedEmploymentFilter]);

  // Filtered Clearance Records
  const filteredClearance = useMemo(() => {
    return clearanceList.filter(c => {
      const q = clearanceSearch.toLowerCase();
      const matchSearch =
        !q ||
        c.fullName.toLowerCase().includes(q) ||
        c.admissionNo.toLowerCase().includes(q) ||
        c.courseName.toLowerCase().includes(q);

      const matchStatus = clearanceStatusFilter === "All" || c.overallStatus === clearanceStatusFilter;
      return matchSearch && matchStatus;
    });
  }, [clearanceList, clearanceSearch, clearanceStatusFilter]);

  // Summary Metrics
  const metrics = useMemo(() => {
    const totalAlumni = alumniList.length;
    const employedCount = alumniList.filter(a => a.employmentStatus === "Employed" || a.employmentStatus === "Self-Employed / Entrepreneur").length;
    const employmentRate = totalAlumni > 0 ? Math.round((employedCount / totalAlumni) * 100) : 0;
    const pendingClearanceCount = clearanceList.filter(c => c.overallStatus !== "Cleared").length;
    const fullyClearedCount = clearanceList.filter(c => c.overallStatus === "Cleared").length;
    const certificatesIssuedCount = alumniList.filter(a => a.certificateStatus === "Collected / Dispatched").length;

    return {
      totalAlumni,
      employmentRate,
      pendingClearanceCount,
      fullyClearedCount,
      certificatesIssuedCount
    };
  }, [alumniList, clearanceList]);

  // Department Sign-off handler
  const handleConfirmSignOff = () => {
    if (!signOffTarget) return;
    const officerName = currentUser?.fullName || (role.includes("Accountant") ? "Sharon Bowen (Accountant)" : role.includes("Librarian") ? "College Librarian" : "Authorized Academic Officer");
    const updated = AlumniService.signOffDepartment(
      signOffTarget.record.id,
      signOffTarget.deptKey,
      signOffStatus,
      officerName,
      signOffRemarks
    );

    if (updated) {
      setClearanceList(AlumniService.getClearanceRecords());
      setAlumniList(AlumniService.getAlumni());
      if (selectedClearanceRecord?.id === updated.id) {
        setSelectedClearanceRecord(updated);
      }
      logAction?.(
        "Clearance Department Sign-Off",
        `${signOffTarget.deptKey.toUpperCase()} clearance marked '${signOffStatus}' for ${updated.fullName} (${updated.admissionNo}) by ${officerName}`
      );
    }
    setSignOffTarget(null);
    setSignOffRemarks("");
  };

  // Certificate Collection handler
  const handleSaveCertificateCollection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!issuingAlumni || !serialNoInput.trim()) return;

    const updated = AlumniService.updateCertificateCollection(
      issuingAlumni.id,
      serialNoInput.trim(),
      collectorNameInput.trim() || issuingAlumni.fullName,
      "Collected / Dispatched"
    );

    if (updated) {
      setAlumniList(AlumniService.getAlumni());
      logAction?.(
        "Certificate Issued",
        `Certificate #${serialNoInput.trim()} released to ${collectorNameInput.trim() || issuingAlumni.fullName} for ${issuingAlumni.fullName}`
      );
    }
    setIssuingAlumni(null);
    setSerialNoInput("");
    setCollectorNameInput("");
  };

  // Batch Graduation Execute
  const handleExecuteBatchGraduation = () => {
    if (wizardSelectedStudents.length === 0) return;
    const targetStudents = students.filter(s => wizardSelectedStudents.includes(s.id));
    const { count, alumni } = AlumniService.batchGraduateStudents(
      targetStudents,
      wizardCohortName,
      wizardGradYear,
      wizardAwardLevel
    );

    setAlumniList(AlumniService.getAlumni());
    setClearanceList(AlumniService.getClearanceRecords());
    setWizardSuccessMessage(`Successfully graduated ${count} student(s) into ${wizardCohortName} and initialized their e-clearance records!`);
    setWizardSelectedStudents([]);
    setTimeout(() => setWizardSuccessMessage(""), 5000);
    logAction?.(
      "Batch Graduation Executed",
      `Graduated ${count} candidates into ${wizardCohortName} (${wizardAwardLevel})`
    );
  };

  const isGraduationFocusTab =
    activeSubTab === "graduation_list" || activeSubTab === "graduation_postings";

  return (
    <div className={isGraduationFocusTab ? "space-y-2.5 animate-in fade-in duration-200" : "space-y-6 animate-in fade-in duration-200"}>
      {/* Top Banner Header — Compact strip on Graduation List so student names sit right at top */}
      <div
        className={`bg-gradient-to-r from-[#0b3c5d] via-[#114b73] to-[#0b3c5d] rounded-2xl text-white shadow-md relative overflow-hidden ${
          isGraduationFocusTab ? "px-5 py-3" : "p-6 shadow-xl"
        }`}
      >
        {!isGraduationFocusTab && (
          <div className="absolute right-0 top-0 bottom-0 opacity-10 flex items-center pr-8 pointer-events-none">
            <GraduationCap className="w-64 h-64 text-white" />
          </div>
        )}

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-3">
          {isGraduationFocusTab ? (
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-amber-400/20 border border-amber-400/40 shrink-0">
                <GraduationCap className="w-5 h-5 text-amber-300" />
              </div>
              <div>
                <h1 className="text-base md:text-lg font-black tracking-tight text-white leading-tight">
                  1st Annual Graduation Ceremony &mdash; Official List &amp; Postings
                </h1>
                <p className="text-[11px] text-slate-200">
                  {schoolName} &bull; Friday, 11/12/2026 &bull; Kericho Primary Grounds
                </p>
              </div>
            </div>
          ) : (
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="bg-amber-400/20 text-amber-300 border border-amber-400/40 text-[10px] font-mono font-black uppercase px-2.5 py-0.5 rounded-full flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-amber-300" />
                TVETA Certified Institutional Lifecycle
              </span>
              <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full">
                Active E-Clearance Engine
              </span>
            </div>
            <h1 className="text-xl md:text-2xl font-black tracking-tight text-white flex items-center gap-2.5">
              <span>Graduation Posting, Official Lists &amp; Alumni Hub</span>
            </h1>
            <p className="text-xs text-slate-200 max-w-2xl leading-relaxed">
              Publish official graduation congregations, build and approve course-grouped graduation lists for {schoolName}, manage 6-department institutional clearance, and track alumni &amp; certificate dispatch.
            </p>
          </div>
          )}

          {/* Quick Action Buttons */}
          {canManageGraduation && (
            <div className="flex flex-wrap items-center gap-2 self-start md:self-auto shrink-0">
              <button
                type="button"
                onClick={() => setActiveSubTab("graduation_postings")}
                className="px-3.5 py-2.5 bg-white/15 hover:bg-white/25 text-white border border-white/25 font-bold text-xs rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Megaphone className="w-4 h-4" />
                <span>Graduation Postings</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveSubTab("graduation_list")}
                className="px-4 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black text-xs rounded-xl shadow-lg transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
              >
                <ClipboardList className="w-4 h-4" />
                <span>Official Graduation List</span>
              </button>
            </div>
          )}
        </div>

        {/* Metric Cards Bar (Shown on Alumni/Clearance tabs only so Graduation List names sit at top) */}
        {!isGraduationFocusTab && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-5 border-t border-white/10">
            <div className="bg-white/10 backdrop-blur-xs rounded-xl p-3 border border-white/10">
              <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider block">Total Graduated Alumni</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-xl font-black text-white font-mono">{metrics.totalAlumni}</span>
                <span className="text-[10px] text-emerald-300 font-bold">Archived</span>
              </div>
            </div>

            <div className="bg-white/10 backdrop-blur-xs rounded-xl p-3 border border-white/10">
              <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider block">Employment &amp; Business Rate</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-xl font-black text-amber-300 font-mono">{metrics.employmentRate}%</span>
                <span className="text-[10px] text-slate-300">Employed / Founders</span>
              </div>
            </div>

            <div className="bg-white/10 backdrop-blur-xs rounded-xl p-3 border border-white/10">
              <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider block">Clearance In Progress</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-xl font-black text-white font-mono">{metrics.pendingClearanceCount}</span>
                <span className="text-[10px] text-amber-300 font-bold">Candidates</span>
              </div>
            </div>

            <div className="bg-white/10 backdrop-blur-xs rounded-xl p-3 border border-white/10">
              <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider block">Certificates Dispatched</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-xl font-black text-emerald-400 font-mono">{metrics.certificatesIssuedCount}</span>
                <span className="text-[10px] text-slate-300">Signed &amp; Collected</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="bg-white rounded-xl border border-slate-200 p-1.5 flex items-center gap-1.5 overflow-x-auto shadow-2xs">
        <button
          type="button"
          onClick={() => setActiveSubTab("graduation_list")}
          className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
            activeSubTab === "graduation_list"
              ? "bg-[#0b3c5d] text-white shadow-xs"
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          }`}
        >
          <ClipboardList className="w-3.5 h-3.5" />
          <span>Graduation List</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab("graduation_postings")}
          className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
            activeSubTab === "graduation_postings"
              ? "bg-[#0b3c5d] text-white shadow-xs"
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          }`}
        >
          <Megaphone className="w-3.5 h-3.5" />
          <span>Graduation Postings</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab("directory")}
          className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
            activeSubTab === "directory"
              ? "bg-[#0b3c5d] text-white shadow-xs"
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Alumni Directory ({alumniList.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab("clearance_hub")}
          className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
            activeSubTab === "clearance_hub"
              ? "bg-[#0b3c5d] text-white shadow-xs"
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Institutional e-Clearance Hub</span>
          {metrics.pendingClearanceCount > 0 && (
            <span className="bg-amber-500 text-slate-950 text-[9px] px-1.5 py-0.2 rounded-full font-black">
              {metrics.pendingClearanceCount}
            </span>
          )}
        </button>

        {!isStudentOrParent && (
          <button
            type="button"
            onClick={() => setActiveSubTab("batch_wizard")}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
              activeSubTab === "batch_wizard"
                ? "bg-[#0b3c5d] text-white shadow-xs"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            <span>Batch Graduation Wizard</span>
          </button>
        )}

        {!isStudentOrParent && (
          <button
            type="button"
            onClick={() => setActiveSubTab("certificate_register")}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
              activeSubTab === "certificate_register"
                ? "bg-[#0b3c5d] text-white shadow-xs"
                : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>Certificate &amp; Transcript Register</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setActiveSubTab("career_analytics")}
          className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 shrink-0 cursor-pointer ${
            activeSubTab === "career_analytics"
              ? "bg-[#0b3c5d] text-white shadow-xs"
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          }`}
        >
          <Briefcase className="w-3.5 h-3.5" />
          <span>Career &amp; Employment Insights</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* 0. GRADUATION POSTING & OFFICIAL GRADUATION LIST LISTING                  */}
      {/* ========================================================================= */}
      {(activeSubTab === "graduation_list" || activeSubTab === "graduation_postings") && (
        <GraduationPostingAndListSection
          mode={activeSubTab}
          onSwitchMode={(nextMode) => setActiveSubTab(nextMode)}
          role={role}
          currentUser={currentUser}
          students={students}
          canManageGraduation={canManageGraduation}
          isStudentOrParent={isStudentOrParent}
          schoolName={schoolName}
          onSyncExternal={() => {
            setAlumniList(AlumniService.getAlumni());
            setClearanceList(AlumniService.getClearanceRecords());
          }}
          onUpdateStudents={onUpdateStudents}
          onPostAnnouncement={onPostAnnouncement}
          logAction={logAction}
        />
      )}

      {/* ========================================================================= */}
      {/* 1. ALUMNI DIRECTORY & RECORDS ARCHIVE */}
      {/* ========================================================================= */}
      {activeSubTab === "directory" && (
        <div className="space-y-4">
          {/* Search & Filters */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              {/* Search Bar */}
              <div className="md:col-span-2 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search alumni by name, admission no, course, employer..."
                  value={directorySearch}
                  onChange={(e) => setDirectorySearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#0b3c5d] focus:bg-white"
                />
              </div>

              {/* Cohort Filter */}
              <div>
                <select
                  value={selectedCohortFilter}
                  onChange={(e) => setSelectedCohortFilter(e.target.value)}
                  className="w-full py-2 px-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:border-[#0b3c5d]"
                >
                  <option value="All">All Graduation Cohorts</option>
                  <option value="Class of 2025">Class of 2025</option>
                  <option value="Class of 2024">Class of 2024</option>
                  <option value="Class of 2023">Class of 2023</option>
                  <option value="Class of 2022">Class of 2022</option>
                </select>
              </div>

              {/* Award Level */}
              <div>
                <select
                  value={selectedAwardFilter}
                  onChange={(e) => setSelectedAwardFilter(e.target.value)}
                  className="w-full py-2 px-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:border-[#0b3c5d]"
                >
                  <option value="All">All Award Levels</option>
                  <option value="Diploma">Diploma</option>
                  <option value="Craft Certificate">Craft Certificate</option>
                  <option value="Artisan">Artisan</option>
                  <option value="Higher Diploma">Higher Diploma</option>
                  <option value="Professional (KASNEB/CDACC)">Professional (KASNEB/CDACC)</option>
                </select>
              </div>
            </div>

            {/* Employment Status Filter row */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mr-1">Employment:</span>
                {["All", "Employed", "Self-Employed / Entrepreneur", "Further Studies", "Seeking Employment"].map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setSelectedEmploymentFilter(status)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                      selectedEmploymentFilter === status
                        ? "bg-[#0b3c5d] text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>

              <span className="text-slate-500 font-mono text-[11px]">
                Showing <strong>{filteredAlumni.length}</strong> of {alumniList.length} alumni records
              </span>
            </div>
          </div>

          {/* Alumni Table */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-600">
                    <th className="py-2.5 px-3 text-left w-52 min-w-[160px]">Admission No &amp; Name</th>
                    <th className="py-2.5 px-3 text-left min-w-[160px]">Course / Program</th>
                    <th className="py-2.5 px-3 text-left w-36 min-w-[120px]">Award &amp; Cohort</th>
                    <th className="py-2.5 px-3 text-center w-24 min-w-[80px]">Grade / GPA</th>
                    <th className="py-2.5 px-3 text-center w-32 min-w-[110px]">Clearance</th>
                    <th className="py-2.5 px-3 text-center w-36 min-w-[120px]">Certificate</th>
                    <th className="py-2.5 px-3 text-left w-36 min-w-[120px]">Employment Status</th>
                    <th className="py-2.5 px-3 text-right w-24 min-w-[80px]">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {paginateItems(filteredAlumni, alumniDirPage, alumniDirPageSize).pageItems.map((alum) => (
                    <tr key={alum.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-slate-900">{alum.fullName}</div>
                        <div className="font-mono text-[10px] text-slate-500 mt-0.5 flex items-center gap-1.5">
                          <span>{alum.admissionNo}</span>
                          <span>•</span>
                          <span>{alum.phone}</span>
                        </div>
                      </td>

                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-800 line-clamp-1">{alum.courseName}</div>
                        <div className="text-[10px] text-slate-400">{alum.departmentName}</div>
                      </td>

                      <td className="py-2.5 px-3">
                        <span className="font-bold text-slate-700 block">{alum.awardLevel}</span>
                        <span className="text-[10px] text-slate-500 font-mono block">{alum.cohort}</span>
                      </td>

                      <td className="py-2.5 px-3 text-center font-mono">
                        <span className="font-bold text-slate-800">{alum.finalGrade || "Pass"}</span>
                        {alum.gpa && (
                          <span className="text-[10px] text-slate-500 block">GPA: {alum.gpa.toFixed(2)}</span>
                        )}
                      </td>

                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            alum.clearanceStatus === "Fully Cleared"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {alum.clearanceStatus === "Fully Cleared" ? (
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Clock className="w-3 h-3 text-amber-600" />
                          )}
                          <span>{alum.clearanceStatus}</span>
                        </span>
                      </td>

                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            alum.certificateStatus === "Collected / Dispatched"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono"
                              : alum.certificateStatus === "Ready for Collection"
                              ? "bg-blue-50 text-blue-700 border border-blue-200 font-mono"
                              : "bg-slate-100 text-slate-600 font-mono"
                          }`}
                        >
                          {alum.certificateStatus}
                        </span>
                      </td>

                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-800 text-[11px]">{alum.employmentStatus}</div>
                        {alum.currentEmployer && (
                          <div className="text-[10px] text-slate-500 truncate max-w-[140px]">
                            {alum.jobTitle ? `${alum.jobTitle} @ ` : ""}{alum.currentEmployer}
                          </div>
                        )}
                      </td>

                      <td className="py-2.5 px-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedAlumniDossier(alum)}
                            className="p-1.5 hover:bg-slate-100 text-slate-600 rounded-lg transition-colors cursor-pointer"
                            title="View Alumni Profile Dossier"
                          >
                            <Eye className="w-4 h-4 text-indigo-600" />
                          </button>
                          {alum.clearanceStatus === "Fully Cleared" && (
                            <button
                              type="button"
                              onClick={() => {
                                const matchingClearance = clearanceList.find(c => c.admissionNo.toLowerCase() === alum.admissionNo.toLowerCase()) || AlumniService.initiateClearance({ id: alum.studentId, admissionNo: alum.admissionNo, fullName: alum.fullName, gender: alum.gender as Gender, classId: alum.courseId, streamId: "Alumni", status: StudentStatus.GRADUATED, admissionDate: `${alum.enrollmentYear}-01-10`, dateOfBirth: "2000-01-01" });
                                AlumniService.generateClearanceCertificatePdf(matchingClearance, alum);
                              }}
                              className="p-1.5 hover:bg-slate-100 text-emerald-700 rounded-lg transition-colors cursor-pointer"
                              title="Download Signed Clearance Certificate PDF"
                            >
                              <Download className="w-4 h-4 text-emerald-600" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredAlumni.length === 0 && (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-slate-400">
                        <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                        <p className="font-bold text-slate-700 text-xs">No alumni records match your filters</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">Try clearing the search query or adjusting your cohort selection</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <PaginationBar
              currentPage={paginateItems(filteredAlumni, alumniDirPage, alumniDirPageSize).currentPage}
              totalItems={filteredAlumni.length}
              pageSize={alumniDirPageSize}
              onPageChange={setAlumniDirPage}
              onPageSizeChange={(nextSize) => {
                setAlumniDirPageSize(nextSize);
                setAlumniDirPage(1);
              }}
              itemLabel="alumni"
            />
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. 6-DEPARTMENT INSTITUTIONAL CLEARANCE HUB */}
      {/* ========================================================================= */}
      {activeSubTab === "clearance_hub" && (
        <div className="space-y-4">
          <div className="bg-indigo-950/40 border border-indigo-500/20 rounded-xl p-4 text-xs text-indigo-200 flex items-start gap-3">
            <div className="p-2 bg-indigo-500/20 text-indigo-400 rounded-lg shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="space-y-1 flex-1">
              <h4 className="font-bold text-white text-sm">Official Institutional e-Clearance Protocol</h4>
              <p className="leading-relaxed text-[11px]">
                To satisfy TVETA institutional audit standards and prevent loss of college property, graduating candidates must be verified across <strong>6 departments</strong>: Finance &amp; Accounts, Library &amp; E-Resources, Academic Workshop, Hostels, Examinations Directorate, and the Academic Registry.
              </p>
            </div>
          </div>

          {/* Search & Filter */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search candidate by name, admission number, course..."
                value={clearanceSearch}
                onChange={(e) => setClearanceSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#0b3c5d] focus:bg-white"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={clearanceStatusFilter}
                onChange={(e) => setClearanceStatusFilter(e.target.value)}
                className="py-2 px-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:outline-none"
              >
                <option value="All">All Clearance Statuses</option>
                <option value="Cleared">Fully Cleared ({clearanceList.filter(c => c.overallStatus === "Cleared").length})</option>
                <option value="In Progress">In Progress ({clearanceList.filter(c => c.overallStatus === "In Progress").length})</option>
                <option value="Blocked">Blocked / Has Liabilities ({clearanceList.filter(c => c.overallStatus === "Blocked").length})</option>
              </select>
            </div>
          </div>

          {/* Clearance List Cards */}
          <div className="grid grid-cols-1 gap-3.5">
            {filteredClearance.map((clearance) => {
              const depts = clearance.departments;
              const deptKeys: ClearanceDepartmentKey[] = ["finance", "library", "academicDept", "hostel", "exams", "registry"];
              const clearedCount = deptKeys.filter(k => depts[k].status === "Cleared" || depts[k].status === "Waived").length;

              return (
                <div
                  key={clearance.id}
                  className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs hover:border-slate-300 transition-all space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-extrabold text-sm text-slate-900">{clearance.fullName}</h3>
                        <span className="font-mono text-[10px] bg-slate-100 px-2 py-0.5 rounded text-slate-600 font-bold">
                          {clearance.admissionNo}
                        </span>
                        <span
                          className={`text-[9.5px] font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1 ${
                            clearance.overallStatus === "Cleared"
                              ? "bg-emerald-100 text-emerald-800"
                              : clearance.overallStatus === "Blocked"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {clearance.overallStatus === "Cleared" ? (
                            <>
                              <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                              <span>Fully Cleared</span>
                            </>
                          ) : clearance.overallStatus === "Blocked" ? (
                            <>
                              <AlertCircle className="w-3 h-3 text-rose-600 shrink-0" />
                              <span>Attention Required</span>
                            </>
                          ) : (
                            <>
                              <Clock className="w-3 h-3 text-amber-600 shrink-0" />
                              <span>In Progress</span>
                            </>
                          )}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {clearance.courseName} • <span className="font-bold text-slate-700">{clearance.cohort}</span> • Ref: <code className="font-mono text-[10px]">{clearance.id}</code>
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {clearance.overallStatus === "Cleared" ? (
                        <button
                          type="button"
                          onClick={() => AlumniService.generateClearanceCertificatePdf(clearance)}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg shadow-2xs transition-all flex items-center gap-1.5 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Print Certificate</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            // Run auto check for finance
                            const st = students.find(s => s.id === clearance.studentId || s.admissionNo === clearance.admissionNo);
                            if (st) {
                              const updated = AlumniService.initiateClearance(st);
                              setClearanceList(AlumniService.getClearanceRecords());
                            }
                          }}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>Re-check Dues</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* 6-Department Status Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 pt-1">
                    {deptKeys.map((k) => {
                      const d = depts[k];
                      const isDeptCleared = d.status === "Cleared" || d.status === "Waived";
                      const isAttention = d.status === "Attention Required";

                      return (
                        <div
                          key={k}
                          className={`p-2.5 rounded-lg border flex flex-col justify-between text-left transition-all ${
                            isDeptCleared
                              ? "bg-emerald-50/60 border-emerald-200 text-emerald-900"
                              : isAttention
                              ? "bg-rose-50/70 border-rose-200 text-rose-900"
                              : "bg-slate-50 border-slate-200 text-slate-700"
                          }`}
                        >
                          <div>
                            <span className="text-[9.5px] font-bold uppercase tracking-wider block truncate text-slate-500">
                              {d.departmentName.split("&")[0].trim()}
                            </span>
                            <div className="flex items-center gap-1 mt-1">
                              {isDeptCleared ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              ) : isAttention ? (
                                <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                              ) : (
                                <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                              )}
                              <span className="font-extrabold text-[11px] truncate">{d.status}</span>
                            </div>
                          </div>

                          <div className="mt-2 pt-1 border-t border-slate-200/40 flex items-center justify-between">
                            <span className="text-[8.5px] text-slate-400 truncate">
                              {d.clearedBy ? d.clearedBy.split(" ")[0] : "Pending"}
                            </span>
                            {canSignOffDept(k) ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setSignOffTarget({ record: clearance, deptKey: k });
                                  setSignOffRemarks(d.remarks || "");
                                  setSignOffStatus(isDeptCleared ? "Cleared" : "Cleared");
                                }}
                                className="text-[9px] font-bold text-indigo-600 hover:text-indigo-800 underline cursor-pointer"
                              >
                                Sign Off
                              </button>
                            ) : (
                              <span className="text-[8.5px] text-slate-400 italic">View Only</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. BATCH GRADUATION WIZARD */}
      {/* ========================================================================= */}
      {activeSubTab === "batch_wizard" && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs space-y-5">
            <div>
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-[#0b3c5d]" />
                <span>Class Cohort Batch Graduation &amp; Transition Wizard</span>
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Select candidates nearing program completion to officially award their diplomas, certificates, and transition them into the institutional Alumni archive with automated e-clearance initialization.
              </p>
            </div>

            {wizardSuccessMessage && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-medium flex items-center gap-2 animate-in fade-in">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{wizardSuccessMessage}</span>
              </div>
            )}

            {/* Step 1: Graduation Parameters */}
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">1. Graduation Parameters &amp; Ceremony Setup</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Graduation Cohort Title</label>
                  <input
                    type="text"
                    value={wizardCohortName}
                    onChange={(e) => setWizardCohortName(e.target.value)}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs font-medium focus:outline-none focus:border-[#0b3c5d]"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Graduation Year</label>
                  <input
                    type="number"
                    value={wizardGradYear}
                    onChange={(e) => setWizardGradYear(parseInt(e.target.value, 10) || 2025)}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs font-medium focus:outline-none focus:border-[#0b3c5d]"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">Award Classification</label>
                  <select
                    value={wizardAwardLevel}
                    onChange={(e) => setWizardAwardLevel(e.target.value as any)}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs font-medium focus:outline-none focus:border-[#0b3c5d]"
                  >
                    <option value="Diploma">Diploma</option>
                    <option value="Craft Certificate">Craft Certificate</option>
                    <option value="Artisan">Artisan</option>
                    <option value="Higher Diploma">Higher Diploma</option>
                    <option value="Professional (KASNEB/CDACC)">Professional (KASNEB/CDACC)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Step 2: Candidate Selection */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">2. Select Graduating Candidates</h4>
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      const allIds = students.filter(s => s.status !== StudentStatus.GRADUATED).map(s => s.id);
                      setWizardSelectedStudents(allIds);
                    }}
                    className="text-indigo-600 hover:underline font-bold text-[11px] cursor-pointer"
                  >
                    Select All ({students.filter(s => s.status !== StudentStatus.GRADUATED).length})
                  </button>
                  <span>•</span>
                  <button
                    type="button"
                    onClick={() => setWizardSelectedStudents([])}
                    className="text-slate-500 hover:underline text-[11px] cursor-pointer"
                  >
                    Clear Selection
                  </button>
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden max-h-72 overflow-y-auto divide-y divide-slate-100">
                {students
                  .filter(s => s.status !== StudentStatus.GRADUATED)
                  .map((student) => {
                    const isSelected = wizardSelectedStudents.includes(student.id);
                    const feeBal = typeof student.balance === "number" ? student.balance : 0;

                    return (
                      <label
                        key={student.id}
                        className={`p-3 flex items-center justify-between hover:bg-slate-50 cursor-pointer transition-colors ${
                          isSelected ? "bg-indigo-50/50" : ""
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setWizardSelectedStudents(prev => [...prev, student.id]);
                              } else {
                                setWizardSelectedStudents(prev => prev.filter(id => id !== student.id));
                              }
                            }}
                            className="rounded border-slate-300 text-[#0b3c5d] focus:ring-[#0b3c5d]"
                          />
                          <div>
                            <span className="font-bold text-slate-900 text-xs block">{student.fullName}</span>
                            <span className="text-[10px] text-slate-500 font-mono">
                              {student.admissionNo} • {student.classId || "Class"}
                            </span>
                          </div>
                        </div>

                        <div className="text-right">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded font-mono ${
                              feeBal <= 0 ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                            }`}
                          >
                            {feeBal <= 0 ? "Fee Cleared (KES 0)" : `Bal: KES ${feeBal.toLocaleString()}`}
                          </span>
                        </div>
                      </label>
                    );
                  })}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-600">
                <strong>{wizardSelectedStudents.length}</strong> candidate(s) selected for graduation
              </span>

              <button
                type="button"
                disabled={wizardSelectedStudents.length === 0}
                onClick={handleExecuteBatchGraduation}
                className="px-5 py-2.5 bg-[#0b3c5d] hover:bg-[#114b73] text-white font-extrabold text-xs rounded-xl shadow-lg transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <GraduationCap className="w-4 h-4" />
                <span>Graduate Selected Candidates &amp; Sync Alumni</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. CERTIFICATE & TRANSCRIPT ISSUANCE REGISTER */}
      {/* ========================================================================= */}
      {activeSubTab === "certificate_register" && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">Official Certificate &amp; Transcript Dispatch Register</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Track physical certificate release, serial numbers, collection dates, and recipient acknowledgment for fully cleared TVETA graduates.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-600">
                  <th className="py-2.5 px-3 text-left w-52 min-w-[160px]">Graduate Details</th>
                  <th className="py-2.5 px-3 text-left w-36 min-w-[120px]">Award &amp; Cohort</th>
                  <th className="py-2.5 px-3 text-center w-32 min-w-[110px]">Clearance Status</th>
                  <th className="py-2.5 px-3 text-center w-36 min-w-[120px]">Certificate Status</th>
                  <th className="py-2.5 px-3 text-left w-36 min-w-[120px]">Serial Number</th>
                  <th className="py-2.5 px-3 text-left min-w-[140px]">Collection Info</th>
                  <th className="py-2.5 px-3 text-right w-32 min-w-[110px]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {paginateItems(alumniList, certTrackerPage, certTrackerPageSize).pageItems.map((alum) => (
                  <tr key={alum.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2.5 px-3">
                      <div className="font-bold text-slate-900">{alum.fullName}</div>
                      <div className="font-mono text-[10px] text-slate-500">{alum.admissionNo}</div>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="font-semibold text-slate-800">{alum.awardLevel}</span>
                      <span className="text-[10px] text-slate-400 block">{alum.cohort}</span>
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          alum.clearanceStatus === "Fully Cleared" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {alum.clearanceStatus}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          alum.certificateStatus === "Collected / Dispatched"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-blue-50 text-blue-700 border border-blue-200"
                        }`}
                      >
                        {alum.certificateStatus}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono">
                      {alum.certificateSerialNo ? (
                        <span className="font-bold text-slate-800">{alum.certificateSerialNo}</span>
                      ) : (
                        <span className="text-slate-400 italic">Not assigned</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-[11px]">
                      {alum.collectedBy ? (
                        <div>
                          <span className="font-bold text-slate-800">{alum.collectedBy}</span>
                          <span className="text-[10px] text-slate-400 block font-mono">{alum.certificateCollectedAt}</span>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">Pending collection</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setIssuingAlumni(alum);
                          setSerialNoInput(alum.certificateSerialNo || `EITC-CERT-${alum.graduationYear}-${Math.floor(1000 + Math.random() * 9000)}`);
                          setCollectorNameInput(alum.collectedBy || alum.fullName);
                        }}
                        className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs rounded-lg transition-colors border border-indigo-200 cursor-pointer"
                      >
                        Update Dispatch
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <PaginationBar
            currentPage={paginateItems(alumniList, certTrackerPage, certTrackerPageSize).currentPage}
            totalItems={alumniList.length}
            pageSize={certTrackerPageSize}
            onPageChange={setCertTrackerPage}
            onPageSizeChange={(nextSize) => {
              setCertTrackerPageSize(nextSize);
              setCertTrackerPage(1);
            }}
            itemLabel="certificates"
          />
        </div>
      )}

      {/* ========================================================================= */}
      {/* 5. CAREER & EMPLOYMENT INSIGHTS */}
      {/* ========================================================================= */}
      {activeSubTab === "career_analytics" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-3">
              <div className="flex items-center gap-2 text-indigo-600 font-bold text-xs uppercase tracking-wider">
                <TrendingUp className="w-4 h-4" />
                <span>Employment Breakdown</span>
              </div>
              <div className="space-y-2">
                {[
                  { label: "Employed Full-Time", count: alumniList.filter(a => a.employmentStatus === "Employed").length, color: "bg-emerald-500" },
                  { label: "Self-Employed / Founders", count: alumniList.filter(a => a.employmentStatus === "Self-Employed / Entrepreneur").length, color: "bg-blue-500" },
                  { label: "Further Studies / University", count: alumniList.filter(a => a.employmentStatus === "Further Studies").length, color: "bg-purple-500" },
                  { label: "Seeking Opportunities", count: alumniList.filter(a => a.employmentStatus === "Seeking Employment").length, color: "bg-amber-500" }
                ].map((item) => (
                  <div key={item.label} className="flex items-center justify-between text-xs">
                    <span className="text-slate-600 font-medium">{item.label}</span>
                    <span className="font-bold text-slate-900 font-mono">{item.count}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-3 md:col-span-2">
              <div className="flex items-center justify-between text-indigo-600 font-bold text-xs uppercase tracking-wider">
                <div className="flex items-center gap-2">
                  <Building className="w-4 h-4" />
                  <span>Key Graduate Employer Network</span>
                </div>
                <span className="text-[10px] text-slate-400">TVET Industry Partners</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {[
                  { org: "Tenwek Hospital", ind: "Healthcare", count: "18 Graduates" },
                  { org: "Safaricom PLC", ind: "Telecommunications", count: "12 Graduates" },
                  { org: "Kenya Tea Dev Agency (KTDA)", ind: "Agribusiness", count: "15 Graduates" },
                  { org: "Kericho County Govt", ind: "Public Service", count: "9 Graduates" },
                  { org: "Equity Bank Kenya", ind: "Financial Services", count: "8 Graduates" },
                  { org: "Finlays Horticulture", ind: "Technical / Engineering", count: "14 Graduates" }
                ].map((emp) => (
                  <div key={emp.org} className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                    <span className="font-bold text-slate-800 text-xs block truncate">{emp.org}</span>
                    <span className="text-[10px] text-slate-400 block">{emp.ind}</span>
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded mt-1 inline-block font-mono">
                      {emp.count}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: ALUMNI PROFILE DOSSIER */}
      {/* ========================================================================= */}
      {selectedAlumniDossier && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#0b3c5d] to-[#114b73] text-white font-black text-base flex items-center justify-center shadow">
                  {selectedAlumniDossier.fullName.charAt(0)}
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-slate-900">{selectedAlumniDossier.fullName}</h3>
                  <p className="text-xs text-slate-500 font-mono">
                    {selectedAlumniDossier.admissionNo} • {selectedAlumniDossier.cohort}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAlumniDossier(null)}
                className="p-1.5 hover:bg-slate-100 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-2.5 bg-slate-50 border border-slate-100 rounded-lg">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Award &amp; Grade</span>
                  <span className="font-bold text-slate-800">{selectedAlumniDossier.awardLevel} ({selectedAlumniDossier.finalGrade || "Pass"})</span>
                </div>
                <div className="p-2.5 bg-slate-50 border border-slate-100 rounded-lg">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Graduation Year</span>
                  <span className="font-bold text-slate-800">{selectedAlumniDossier.graduationYear}</span>
                </div>
                <div className="p-2.5 bg-slate-50 border border-slate-100 rounded-lg">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Phone Contact</span>
                  <span className="font-bold text-slate-800 font-mono">{selectedAlumniDossier.phone}</span>
                </div>
                <div className="p-2.5 bg-slate-50 border border-slate-100 rounded-lg">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Email Address</span>
                  <span className="font-bold text-slate-800 font-mono truncate block">{selectedAlumniDossier.email}</span>
                </div>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-100 rounded-lg space-y-1">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Employment Details</span>
                <p className="font-bold text-slate-800">
                  {selectedAlumniDossier.jobTitle ? `${selectedAlumniDossier.jobTitle} • ` : ""}{selectedAlumniDossier.currentEmployer || "Seeking Employment"}
                </p>
                <p className="text-[11px] text-slate-500">Industry: {selectedAlumniDossier.industry || "Vocational & Technical"}</p>
              </div>

              <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-lg flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold text-emerald-800 block">Certificate Release Status</span>
                  <span className="font-extrabold text-emerald-900">{selectedAlumniDossier.certificateStatus}</span>
                  {selectedAlumniDossier.certificateSerialNo && (
                    <span className="text-[10px] text-emerald-700 block font-mono">Serial: {selectedAlumniDossier.certificateSerialNo}</span>
                  )}
                </div>
                <Award className="w-6 h-6 text-emerald-600" />
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setSelectedAlumniDossier(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: DEPARTMENT CLEARANCE SIGN-OFF */}
      {/* ========================================================================= */}
      {signOffTarget && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-extrabold text-sm text-slate-900">
                  Department Clearance Sign-Off
                </h3>
                <p className="text-xs text-slate-500">
                  Candidate: <strong>{signOffTarget.record.fullName}</strong> ({signOffTarget.record.admissionNo})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSignOffTarget(null)}
                className="p-1.5 hover:bg-slate-100 text-slate-400 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                  Department
                </label>
                <input
                  type="text"
                  disabled
                  value={signOffTarget.record.departments[signOffTarget.deptKey].departmentName}
                  className="w-full p-2 bg-slate-100 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                  Clearance Decision
                </label>
                <select
                  value={signOffStatus}
                  onChange={(e) => setSignOffStatus(e.target.value as any)}
                  className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs font-semibold focus:outline-none focus:border-[#0b3c5d]"
                >
                  <option value="Cleared">Cleared (All obligations satisfied)</option>
                  <option value="Attention Required">Attention Required (Unreturned items / Pending fee balance)</option>
                  <option value="Waived">Waived (Institutional waiver granted)</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                  Officer Remarks &amp; Audit Notes
                </label>
                <textarea
                  rows={3}
                  value={signOffRemarks}
                  onChange={(e) => setSignOffRemarks(e.target.value)}
                  placeholder="e.g. Workshop toolkits verified complete; zero liabilities."
                  className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs font-medium focus:outline-none focus:border-[#0b3c5d]"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setSignOffTarget(null)}
                className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmSignOff}
                className="px-4 py-1.5 bg-[#0b3c5d] hover:bg-[#114b73] text-white font-bold text-xs rounded-lg shadow cursor-pointer"
              >
                Confirm Sign-Off
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: CERTIFICATE DISPATCH UPDATE */}
      {/* ========================================================================= */}
      {issuingAlumni && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveCertificateCollection} className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-extrabold text-sm text-slate-900">
                  Update Certificate Dispatch Details
                </h3>
                <p className="text-xs text-slate-500">
                  Graduate: <strong>{issuingAlumni.fullName}</strong> ({issuingAlumni.admissionNo})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIssuingAlumni(null)}
                className="p-1.5 hover:bg-slate-100 text-slate-400 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                  Certificate Serial Number
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. EITC-CERT-2024-0941"
                  value={serialNoInput}
                  onChange={(e) => setSerialNoInput(e.target.value)}
                  className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs font-mono font-bold focus:outline-none focus:border-[#0b3c5d]"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                  Recipient / Collected By (Name &amp; ID)
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Self (National ID: 36829104)"
                  value={collectorNameInput}
                  onChange={(e) => setCollectorNameInput(e.target.value)}
                  className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs font-medium focus:outline-none focus:border-[#0b3c5d]"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIssuingAlumni(null)}
                className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg shadow cursor-pointer"
              >
                Save Dispatch Record
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
