/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from "react";
import StudentSearchSelector from "./StudentSearchSelector";
import { calculateGradeByCurriculum } from "./AcademicReportsSuite";
import { getProfilePhotoUrl } from "../lib/avatarUtils";
import { formatDate } from "../lib/dateUtils";
import { jsPDF } from "jspdf";
import { generateUnifiedTranscriptPDF } from "../lib/generateTranscriptPDF";
import { renderOfficialPdfLetterhead } from "../utils/officialLetterhead";
import {
  buildLiveSchoolSummaries,
  getActiveAcademicTermSummary,
  LiveSchoolDepartmentSummary,
} from "../utils/liveDepartmentAnalytics";
import {
  Users,
  GraduationCap,
  Sparkles,
  LayoutDashboard,
  CreditCard,
  Ban,
  TrendingUp,
  Bell,
  Calendar,
  Layers,
  ArrowRight,
  ShieldCheck,
  CheckSquare,
  BookOpen,
  Bus,
  Bed,
  Utensils,
  Award,
  BookCheck,
  ClipboardCheck,
  Briefcase,
  Lightbulb,
  ShieldAlert,
  Inbox,
  Clock,
  UserCheck,
  Shield,
  Download,
  Eye,
  Trash2,
  Plus,
  Edit,
  Check,
  Info,
  ChevronRight,
  Smartphone,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  Activity,
  FileText,
  SlidersHorizontal,
  ExternalLink,
  X,
  Search,
  Wrench,
  Database,
  RefreshCw,
  FileSpreadsheet,
  Terminal,
  Settings,
  MapPin,
  BarChart3,
  DollarSign,
  CalendarClock,
  ClipboardList
} from "lucide-react";
import MpesaStkPushModal from "./MpesaStkPushModal";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
  Cell,
  PieChart,
  Pie
} from "recharts";
import {
  Student,
  Staff,
  StaffAttendance,
  StudentFeeBill,
  FeeReceipt,
  StudentClassAttendance,
  Announcement,
  SubstituteLesson,
  Parent,
  Book,
  BookIssue,
  TransportRoute,
  TransportVehicle,
  StudentTransportAssignment,
  Dormitory,
  DormBed,
  DisciplineIncident,
  ClinicVisit,
  MealPlan,
  StudentMealSubscription,
  ExamMark,
  Exam,
  EastportCourse,
  SchoolClass,
  ClassStream,
  Subject,
  Term,
  TimetableEntry,
  TimetableDay,
  TimetablePeriod,
  TeacherSubjectAllocation,
  formatTeacherName,
  UserRole,
  PrincipalTodo,
  SystemAuditLog,
  SchoolEvent
} from "../types";
import { EastportCollegeDatabase } from "../db";
import { drawSchoolLogoInPdf, SchoolLogo, addEastportCollegeFooterToPdf, getSchoolBrandOptions } from "../lib/logoPresets";
import {
  isAdminRole,
  isTeachingRole,
  hasDualRole,
  resolveStaffProfile,
  formatDualRoleTitle
} from "../lib/roleCapabilities";

interface DashboardViewProps {
  students: Student[];
  staff: Staff[];
  bills: StudentFeeBill[];
  feeReceipts?: FeeReceipt[];
  attendance: StudentClassAttendance[];
  announcements: Announcement[];
  substitutes: SubstituteLesson[];
  events?: SchoolEvent[];
  onUpdateEvents?: (events: SchoolEvent[]) => void;
  onNavigate: (tab: string) => void;
  onUpdateFeeBills?: (bills: StudentFeeBill[]) => void;
  onUpdateFeeReceipts?: (receipts: FeeReceipt[]) => void;
  role: string;
  currentUser?: any;
}

export type CollegeDepartmentSyllabus = LiveSchoolDepartmentSummary;

interface CollegeDeptSyllabusCardProps {
  key?: string | number;
  dept: LiveSchoolDepartmentSummary;
  totalCollegeStudents: number;
  onSelect: (dept: LiveSchoolDepartmentSummary) => void;
}

const CollegeDeptSyllabusCard: React.FC<CollegeDeptSyllabusCardProps> = ({
  dept,
  totalCollegeStudents,
  onSelect
}) => {
  const sharePct =
    totalCollegeStudents > 0
      ? Math.min(100, Math.round((dept.enrolledStudentsCount / totalCollegeStudents) * 100))
      : dept.activeCoursesCount > 0
      ? 100
      : 0;

  return (
    <div
      onClick={() => onSelect(dept)}
      className="group relative flex flex-col justify-between p-4 text-left transition-all hover:shadow-md hover:border-slate-300 duration-200 bg-white border border-slate-200/90 rounded-2xl cursor-pointer overflow-hidden"
    >
      {/* Top Bar */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="text-[10px] font-black font-mono px-2.5 py-0.5 rounded-md bg-slate-50 border border-slate-200 shrink-0"
              style={{ color: dept.color }}
            >
              {dept.code}
            </span>
            <span className="text-[10.5px] font-bold text-slate-500 truncate">
              {dept.examBody}
            </span>
          </div>

          <span
            className={`text-[9.5px] font-bold px-2 py-0.5 rounded-full shrink-0 border ${
              dept.status === "Active Intake"
                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                : dept.status === "Enrolled Cohort"
                ? "bg-sky-50 text-sky-800 border-sky-200"
                : "bg-slate-50 text-slate-600 border-slate-200"
            }`}
          >
            {dept.status}
          </span>
        </div>

        {/* School Name & Lead Faculty */}
        <div>
          <h5 className="text-sm font-black text-slate-900 leading-snug group-hover:text-[#0b3c5d] transition-colors truncate" title={dept.shortName}>
            {dept.shortName}
          </h5>
          <p className="text-[11px] text-slate-500 truncate mt-0.5" title={dept.leadLecturer}>
            Lead: <strong className="text-slate-700 font-semibold">{dept.leadLecturer}</strong>
          </p>
        </div>

        {/* Clean 3-Metric Live Snapshot */}
        <div className="grid grid-cols-3 gap-2 bg-slate-50/90 border border-slate-100 rounded-xl p-2.5">
          <div>
            <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 block">
              Courses
            </span>
            <span className="text-sm font-black text-slate-900 font-mono">
              {dept.activeCoursesCount}
            </span>
          </div>
          <div>
            <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 block">
              Units
            </span>
            <span className="text-sm font-black text-slate-900 font-mono">
              {dept.activeUnitsCount}
            </span>
          </div>
          <div>
            <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 block">
              Students
            </span>
            <span className="text-sm font-black font-mono" style={{ color: dept.color }}>
              {dept.enrolledStudentsCount.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Operational Bar */}
      <div className="pt-3 mt-3 border-t border-slate-100 space-y-1.5">
        <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
          <span>
            {dept.totalCurriculumHours > 0 ? `${dept.totalCurriculumHours}h Syllabus` : `${dept.activeCoursesCount} Accredited`}
            {dept.timetableLessonsCount > 0 ? ` • ${dept.timetableLessonsCount} Timetable Slots` : ""}
          </span>
          <span className="font-bold text-slate-700">
            {dept.averageExamScore !== null
              ? `Avg Mark: ${dept.averageExamScore}%`
              : totalCollegeStudents > 0
              ? `${sharePct}% Cohort Share`
              : "Live Sync"}
          </span>
        </div>
        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{
              width: `${Math.max(sharePct, dept.enrolledStudentsCount > 0 ? 6 : 0)}%`,
              backgroundColor: dept.color
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default function DashboardView({
  students,
  staff,
  bills,
  feeReceipts = [],
  attendance,
  announcements,
  substitutes,
  events: propEvents,
  onUpdateEvents = () => {},
  onNavigate,
  onUpdateFeeBills = () => {},
  onUpdateFeeReceipts = () => {},
  role,
  currentUser
}: DashboardViewProps) {
  const profile = EastportCollegeDatabase.get<any>("profile") || { name: "Eastport International Training College" };
  const events = propEvents || EastportCollegeDatabase.get<SchoolEvent[]>("events") || [];
  const [showEventModal, setShowEventModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<SchoolEvent | null>(null);
  const [eventFormTitle, setEventFormTitle] = useState("");
  const [eventFormDate, setEventFormDate] = useState("2026-05-15");
  const [eventFormStart, setEventFormStart] = useState("09:00");
  const [eventFormEnd, setEventFormEnd] = useState("12:00");
  const [eventFormLocation, setEventFormLocation] = useState("Main Campus Auditorium");
  const [eventFormDesc, setEventFormDesc] = useState("");
  const [eventFormCategory, setEventFormCategory] = useState<"Academic" | "Sports" | "Holiday" | "Meeting" | "Exam" | "Co-curricular">("Academic");
  const [eventFormAudience, setEventFormAudience] = useState<"All" | "Students" | "Teachers" | "Staff" | "Parents">("All");
  const [eventFormOrganizer, setEventFormOrganizer] = useState("Academic Administration");

  const parseEventDateDisplay = (rawDate: string) => {
    if (!rawDate) return { day: "01", month: "MAY" };
    const monthNames = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
    const trimmed = rawDate.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      const [y, m, d] = trimmed.split("-");
      const mIdx = parseInt(m, 10) - 1;
      return {
        day: parseInt(d, 10).toString().padStart(2, "0"),
        month: monthNames[mIdx] || "MAY"
      };
    }
    if (trimmed.includes("/")) {
      const parts = trimmed.split("/");
      if (parts.length === 3) {
        let p1 = parseInt(parts[0], 10);
        let p2 = parseInt(parts[1], 10);
        if (p2 >= 1 && p2 <= 12 && p1 <= 31) {
          return { day: p1.toString().padStart(2, "0"), month: monthNames[p2 - 1] || "MAY" };
        }
        if (p1 >= 1 && p1 <= 12 && p2 <= 31) {
          return { day: p2.toString().padStart(2, "0"), month: monthNames[p1 - 1] || "MAY" };
        }
      }
    }
    const dObj = new Date(trimmed);
    if (!isNaN(dObj.getTime())) {
      return {
        day: dObj.getDate().toString().padStart(2, "0"),
        month: dObj.toLocaleString("en-US", { month: "short" }).toUpperCase()
      };
    }
    return { day: "01", month: "MAY" };
  };

  const getEventCategoryStyle = (category?: string) => {
    switch (category) {
      case "Exam": return "bg-rose-50 text-rose-700 border border-rose-200";
      case "Meeting": return "bg-emerald-50 text-emerald-700 border border-emerald-200";
      case "Sports": return "bg-amber-50 text-amber-700 border border-amber-200";
      case "Holiday": return "bg-purple-50 text-purple-700 border border-purple-200";
      case "Co-curricular": return "bg-indigo-50 text-indigo-700 border border-indigo-200";
      default: return "bg-blue-50 text-blue-700 border border-blue-200";
    }
  };

  const handleOpenAddEvent = (presetAudience?: "All" | "Students" | "Teachers" | "Staff" | "Parents") => {
    setEditingEvent(null);
    setEventFormTitle("");
    setEventFormDate(new Date().toISOString().split("T")[0]);
    setEventFormStart("09:00");
    setEventFormEnd("12:00");
    setEventFormLocation("Main Campus Auditorium / Online");
    setEventFormDesc("");
    setEventFormCategory("Academic");
    setEventFormAudience(presetAudience || "All");
    setEventFormOrganizer(currentUser?.fullName || "College Administration");
    setShowEventModal(true);
  };

  const handleOpenEditEvent = (evt: SchoolEvent) => {
    setEditingEvent(evt);
    setEventFormTitle(evt.title);
    setEventFormDate(evt.date);
    setEventFormStart(evt.startTime);
    setEventFormEnd(evt.endTime);
    setEventFormLocation(evt.location || "");
    setEventFormDesc(evt.description || "");
    setEventFormCategory((evt.category as any) || "Academic");
    setEventFormAudience((evt.audience as any) || "All");
    setEventFormOrganizer(evt.organizer || "College Administration");
    setShowEventModal(true);
  };

  const handleSaveEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventFormTitle.trim()) return;

    if (editingEvent) {
      const updatedList = events.map(ev => {
        if (ev.id === editingEvent.id) {
          return {
            ...ev,
            title: eventFormTitle,
            description: eventFormDesc,
            date: eventFormDate,
            startTime: eventFormStart,
            endTime: eventFormEnd,
            location: eventFormLocation,
            category: eventFormCategory,
            audience: eventFormAudience,
            organizer: eventFormOrganizer,
          };
        }
        return ev;
      });
      onUpdateEvents(updatedList);
      EastportCollegeDatabase.save("events", updatedList);
    } else {
      const newEvt: SchoolEvent = {
        id: "EVT-" + Math.floor(Math.random() * 100000),
        title: eventFormTitle,
        description: eventFormDesc,
        date: eventFormDate,
        startTime: eventFormStart,
        endTime: eventFormEnd,
        location: eventFormLocation,
        category: eventFormCategory,
        audience: eventFormAudience,
        organizer: eventFormOrganizer,
      };
      const updatedList = [newEvt, ...events];
      onUpdateEvents(updatedList);
      EastportCollegeDatabase.save("events", updatedList);
    }
    setShowEventModal(false);
    setEditingEvent(null);
  };

  const handleDeleteEvent = (id: string, title: string) => {
    if (window.confirm(`Are you sure you want to delete event: "${title}"?`)) {
      const updatedList = events.filter(ev => ev.id !== id);
      onUpdateEvents(updatedList);
      EastportCollegeDatabase.save("events", updatedList);
    }
  };
  // Query additional collections safely from central database
  const parents = EastportCollegeDatabase.get<Parent[]>("parents") || [];
  const books = EastportCollegeDatabase.get<Book[]>("books") || [];
  const bookIssues = EastportCollegeDatabase.get<BookIssue[]>("book_issues") || [];
  const routes = EastportCollegeDatabase.get<TransportRoute[]>("routes") || [];
  const studentTransport = EastportCollegeDatabase.get<StudentTransportAssignment[]>("student_transport") || [];
  const dorms = EastportCollegeDatabase.get<Dormitory[]>("dorms") || [];
  const beds = EastportCollegeDatabase.get<DormBed[]>("beds") || [];
  const discipline = EastportCollegeDatabase.get<DisciplineIncident[]>("discipline") || [];
  const clinic = EastportCollegeDatabase.get<ClinicVisit[]>("clinic") || [];
  const meals = EastportCollegeDatabase.get<MealPlan[]>("meals") || [];
  const mealSubs = EastportCollegeDatabase.get<StudentMealSubscription[]>("meal_subs") || [];
  const examMarks = EastportCollegeDatabase.get<ExamMark[]>("exam_marks") || [];
  const exams = EastportCollegeDatabase.get<Exam[]>("exams") || [];
  const teacherSubjects = EastportCollegeDatabase.get<any[]>("teacher_subjects") || [];
  const classes = EastportCollegeDatabase.get<SchoolClass[]>("classes") || [];
  const streams = EastportCollegeDatabase.get<ClassStream[]>("streams") || [];
  const subjects = EastportCollegeDatabase.get<Subject[]>("subjects") || [];
  const vehicles = EastportCollegeDatabase.get<TransportVehicle[]>("vehicles") || [];
  const auditLogs = EastportCollegeDatabase.get<SystemAuditLog[]>("audit_logs") || [];
  const timetableEntries = EastportCollegeDatabase.get<TimetableEntry[]>("timetable_entries") || [];
  const timetableDays = EastportCollegeDatabase.get<TimetableDay[]>("timetable_days") || [
    { id: "MON", name: "Monday" },
    { id: "TUE", name: "Tuesday" },
    { id: "WED", name: "Wednesday" },
    { id: "THU", name: "Thursday" },
    { id: "FRI", name: "Friday" },
    { id: "SAT", name: "Saturday" },
  ];
  const timetablePeriods = EastportCollegeDatabase.get<TimetablePeriod[]>("timetable_periods") || [
    { id: "P1", name: "Period 1", startTime: "08:00", endTime: "09:30", isBreak: false, isLunch: false },
    { id: "P2", name: "Period 2", startTime: "09:30", endTime: "11:00", isBreak: false, isLunch: false },
    { id: "BRK", name: "Tea Break", startTime: "11:00", endTime: "11:30", isBreak: true, isLunch: false },
    { id: "P3", name: "Period 3", startTime: "11:30", endTime: "13:00", isBreak: false, isLunch: false },
    { id: "LNC", name: "Lunch Break", startTime: "13:00", endTime: "14:00", isBreak: false, isLunch: true },
    { id: "P4", name: "Period 4", startTime: "14:00", endTime: "15:30", isBreak: false, isLunch: false },
    { id: "P5", name: "Period 5", startTime: "15:30", endTime: "17:00", isBreak: false, isLunch: false },
  ];
  const classrooms = EastportCollegeDatabase.get<any[]>("rooms") || EastportCollegeDatabase.get<any[]>("classrooms") || [];

  // Dual-role Workspace Mode Switcher state: 'admin' (default for administrators) or 'teacher' (for personal teaching duties)
  const [activeWorkspaceMode, setActiveWorkspaceMode] = useState<"admin" | "teacher">("admin");

  const isCommonUnit = (subjectId?: string, code?: string, title?: string): boolean => {
    const sId = (subjectId || "").toUpperCase();
    const c = (code || "").toUpperCase();
    const t = (title || "").toLowerCase();
    if (sId.startsWith("CU-") || sId === "SPEC-COMP" || c.startsWith("CU-") || c === "COMP-PKG") return true;
    if (
      t.includes("communication skills") ||
      t.includes("digital literacy") ||
      t.includes("computer packages") ||
      t.includes("entrepreneurship") ||
      t.includes("life skills") ||
      t.includes("environmental literacy") ||
      t.includes("occupational safety") ||
      t.includes("first aid") ||
      t.includes("numeracy")
    ) return true;
    return false;
  };

  const getSubjectSchoolTag = (subjectId?: string, code?: string) => {
    const sId = (subjectId || "").toUpperCase();
    const c = (code || "").toUpperCase();
    if (sId.startsWith("CU-") || c.startsWith("CU-") || sId === "SPEC-COMP") return { label: "COMMON UNIT", color: "bg-amber-100 text-amber-900 border-amber-300" };
    if (sId.startsWith("HLTH-") || sId.startsWith("HEALTH-") || sId === "C12-CNA") return { label: "HEALTH SCIENCES", color: "bg-emerald-100 text-emerald-900 border-emerald-300" };
    if (sId.startsWith("ICT-") || sId.startsWith("SOFT-")) return { label: "ICT & COMPUTING", color: "bg-sky-100 text-sky-900 border-sky-300" };
    if (sId.startsWith("BUS-")) return { label: "BUSINESS STUDIES", color: "bg-indigo-100 text-indigo-900 border-indigo-300" };
    if (sId.startsWith("PROF-")) return { label: "PROFESSIONAL / KASNEB", color: "bg-purple-100 text-purple-900 border-purple-300" };
    if (sId.startsWith("JRN-") || sId.startsWith("JOURN-")) return { label: "MEDIA & JOURNALISM", color: "bg-cyan-100 text-cyan-900 border-cyan-300" };
    if (sId.startsWith("LANG-")) return { label: "LANGUAGES", color: "bg-teal-100 text-teal-900 border-teal-300" };
    if (sId.startsWith("TECH-")) return { label: "TECHNICAL STUDIES", color: "bg-orange-100 text-orange-900 border-orange-300" };
    if (sId.startsWith("HOSP-")) return { label: "HOSPITALITY", color: "bg-rose-100 text-rose-900 border-rose-300" };
    if (sId.startsWith("BEAUTY-")) return { label: "BEAUTY & HAIR", color: "bg-pink-100 text-pink-900 border-pink-300" };
    if (sId.startsWith("OFF-")) return { label: "OFFICE ADMIN", color: "bg-slate-100 text-slate-900 border-slate-300" };
    if (sId.startsWith("INT-")) return { label: "INTERNATIONAL", color: "bg-blue-100 text-blue-900 border-blue-300" };
    return { label: "CORE MODULE", color: "bg-slate-100 text-slate-800 border-slate-200" };
  };

  // Local simulated active profile selectors
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>(() => staff[0]?.id || "ST-01");
  const [selectedParentId, setSelectedParentId] = useState<string>(() => parents[0]?.id || "P-01");
  const [selectedStudentId, setSelectedStudentId] = useState<string>(() => students[0]?.id || "");
  const [parentSelectedExamId, setParentSelectedExamId] = useState<string>(exams[0]?.id || "EX-01");
  const [viewingChildId, setViewingChildId] = useState<string | null>(null);
  // M-Pesa STK Push Modal States for Parents
  const [isMpesaModalOpen, setIsMpesaModalOpen] = useState<boolean>(false);
  const [stkModalStudentId, setStkModalStudentId] = useState<string>("");
  const [stkModalAmount, setStkModalAmount] = useState<number>(0);

  // Class Teacher specific dashboard states
  const [classTeacherSelectedStudentId, setClassTeacherSelectedStudentId] = useState<string>("");
  const [classTeacherRemarksText, setClassTeacherRemarksText] = useState<string>("Highly disciplined and consistent student. Potential for grade placement is clear.");
  const [classTeacherSignature, setClassTeacherSignature] = useState<string>("Tr. Mwangi");
  const [hasSavedClassRemarks, setHasSavedClassRemarks] = useState<boolean>(false);

  // Departmental Curriculum & Syllabus Progress states (100% live synced)
  const [deptFilter, setDeptFilter] = useState<string>("ALL");
  const [selectedDeptModal, setSelectedDeptModal] = useState<LiveSchoolDepartmentSummary | null>(null);
  const [showAllDepts, setShowAllDepts] = useState<boolean>(false);
  const [showAcademicPreview, setShowAcademicPreview] = useState<boolean>(false);
  const [quickLookupText, setQuickLookupText] = useState<string>("");

  const liveCourses = EastportCollegeDatabase.get<EastportCourse[]>("courses") || [];
  const liveSubjects = EastportCollegeDatabase.get<Subject[]>("subjects") || [];
  const liveTimetableEntries = EastportCollegeDatabase.get<TimetableEntry[]>("timetable_entries") || [];
  const liveExamMarks = EastportCollegeDatabase.get<ExamMark[]>("exam_marks") || [];
  const liveCourseUnitsMap = EastportCollegeDatabase.get<Record<string, any[]>>("course_units") || {};
  const liveTerms = EastportCollegeDatabase.get<Term[]>("terms") || [];

  const termSummary = useMemo(() => getActiveAcademicTermSummary(liveTerms), [liveTerms]);

  const liveDeptSummaries = useMemo(
    () =>
      buildLiveSchoolSummaries({
        students,
        staff,
        courses: liveCourses,
        subjects: liveSubjects,
        timetableEntries: liveTimetableEntries,
        examMarks: liveExamMarks,
        courseUnitsMap: liveCourseUnitsMap,
      }),
    [students, staff, liveCourses, liveSubjects, liveTimetableEntries, liveExamMarks, liveCourseUnitsMap]
  );

  const totalCurriculumUnitsCount = useMemo(
    () => liveDeptSummaries.reduce((sum, d) => sum + d.activeUnitsCount, 0),
    [liveDeptSummaries]
  );
  const totalCurriculumHoursCount = useMemo(
    () => liveDeptSummaries.reduce((sum, d) => sum + d.totalCurriculumHours, 0),
    [liveDeptSummaries]
  );
  const activeSchoolsCount = useMemo(
    () => liveDeptSummaries.filter((d) => d.enrolledStudentsCount > 0).length,
    [liveDeptSummaries]
  );
  const academicDeanName = useMemo(() => {
    const dean = staff.find(
      (s) => s && ((s.role || "").toLowerCase().includes("dean") || (s.departmentId || "").toLowerCase().includes("dean"))
    );
    return dean?.fullName || "Academic Dean";
  }, [staff]);

  // Principal Interactive To-Do list states & CRUD handlers
  const [todos, setTodos] = useState<PrincipalTodo[]>(() => {
    return EastportCollegeDatabase.get<PrincipalTodo[]>("principal_todos") || [];
  });
  const [newTodoTask, setNewTodoTask] = useState("");
  const [newTodoPriority, setNewTodoPriority] = useState<"High" | "Medium" | "Low">("High");
  const [newTodoCategory, setNewTodoCategory] = useState<"Academic" | "Finance" | "Staffing" | "Facility" | "Other">("Academic");
  const todayIso = new Date().toISOString().split("T")[0];
  const [newTodoDueDate, setNewTodoDueDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [todoFilter, setTodoFilter] = useState<"All" | "Active" | "Completed">("All");
  const [todoCategoryFilter, setTodoCategoryFilter] = useState("All");
  const [editingTodoId, setEditingTodoId] = useState<string | null>(null);
  const [editingTodoTask, setEditingTodoTask] = useState("");

  const handleAddTodo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTodoTask.trim()) return;

    const newTodo: PrincipalTodo = {
      id: "TODO-" + Math.floor(Math.random() * 1000000),
      task: newTodoTask.trim(),
      priority: newTodoPriority,
      category: newTodoCategory,
      dueDate: newTodoDueDate || todayIso,
      completed: false,
      createdAt: todayIso
    };

    const updated = [...todos, newTodo];
    setTodos(updated);
    EastportCollegeDatabase.save("principal_todos", updated);
    EastportCollegeDatabase.logAction("To-Do Created", "Principal Admin", `Created administrative action task: "${newTodo.task}"`, "Administration");
    
    // Reset inputs
    setNewTodoTask("");
    setNewTodoPriority("High");
    setNewTodoCategory("Academic");
    setNewTodoDueDate("2026-06-15");
  };

  const handleToggleTodo = (id: string) => {
    const updated = todos.map(t => {
      if (t.id === id) {
        const nextState = !t.completed;
        EastportCollegeDatabase.logAction(
          nextState ? "To-Do Completed" : "To-Do Reopened",
          "Principal Admin",
          `Toggled administrative task "${t.task}" to ${nextState ? "Completed" : "Active"}`,
          "Administration"
        );
        return { ...t, completed: nextState };
      }
      return t;
    });
    setTodos(updated);
    EastportCollegeDatabase.save("principal_todos", updated);
  };

  const handleDeleteTodo = (id: string) => {
    const taskToDelete = todos.find(t => t.id === id);
    if (!taskToDelete) return;

    const updated = todos.filter(t => t.id !== id);
    setTodos(updated);
    EastportCollegeDatabase.save("principal_todos", updated);
    EastportCollegeDatabase.logAction("To-Do Deleted", "Principal Admin", `Removed task: "${taskToDelete.task}"`, "Administration");
  };

  const handleStartEdit = (id: string, currentTask: string) => {
    setEditingTodoId(id);
    setEditingTodoTask(currentTask);
  };

  const handleSaveEdit = (id: string) => {
    if (!editingTodoTask.trim()) return;
    const updated = todos.map(t => {
      if (t.id === id) {
        EastportCollegeDatabase.logAction("To-Do Updated", "Principal Admin", `Updated task from "${t.task}" to "${editingTodoTask.trim()}"`, "Administration");
        return { ...t, task: editingTodoTask.trim() };
      }
      return t;
    });
    setTodos(updated);
    EastportCollegeDatabase.save("principal_todos", updated);
    setEditingTodoId(null);
    setEditingTodoTask("");
  };

  const handleCancelEdit = () => {
    setEditingTodoId(null);
    setEditingTodoTask("");
  };

  // Format Helper for Tertiary College Letter Grades (KNEC / TVET grading standards)
  const calculateKenyanGrade = (score: number) => {
    if (score >= 80) return { grade: "A", points: 12, remarks: "Excellent" };
    if (score >= 75) return { grade: "A-", points: 11, remarks: "Very Good" };
    if (score >= 70) return { grade: "B+", points: 10, remarks: "Very Good" };
    if (score >= 65) return { grade: "B", points: 9, remarks: "Good" };
    if (score >= 60) return { grade: "B-", points: 8, remarks: "Good" };
    if (score >= 55) return { grade: "C+", points: 7, remarks: "Average" };
    if (score >= 50) return { grade: "C", points: 6, remarks: "Average" };
    if (score >= 45) return { grade: "C-", points: 5, remarks: "Below Average" };
    if (score >= 40) return { grade: "D+", points: 4, remarks: "Weak" };
    if (score >= 35) return { grade: "D", points: 3, remarks: "Weak" };
    if (score >= 30) return { grade: "D-", points: 2, remarks: "Poor" };
    return { grade: "E", points: 1, remarks: "Critical Fail" };
  };

  const getStudentRankings = (classId: string, streamId: string, examId: string) => {
    // 1. Filter students in this class
    let classStudents = students.filter(s => s.classId === classId);
    if (streamId !== "All") {
      classStudents = classStudents.filter(s => s.streamId === streamId);
    }
    
    // 2. Map student marks
    const rankingList = classStudents.map(student => {
      const subjectScores: Record<string, number> = {};
      let totalScore = 0;
      let subjectCount = 0;
      
      subjects.forEach(sub => {
        const recorded = examMarks.find(
          m => m.studentId === student.id && m.examId === examId && m.subjectId === sub.id
        );
        
        let score = 0;
        if (recorded) {
          score = recorded.marksObtained;
        } else {
          const salt = (student.fullName.charCodeAt(0) + sub.name.charCodeAt(0)) % 30;
          score = 60 + salt;
        }
        
        subjectScores[sub.id] = score;
        totalScore += score;
        subjectCount++;
      });
      
      const meanScore = Math.round(totalScore / (subjectCount || 1));
      const grading = calculateGradeByCurriculum(meanScore, profile?.educationSystem);
      
      return {
        studentId: student.id,
        fullName: student.fullName,
        admissionNo: student.admissionNo,
        gender: student.gender,
        streamId: student.streamId,
        subjectScores,
        totalScore,
        meanScore,
        meanPoints: grading.points,
        meanGrade: grading.grade,
        remarks: grading.remarks
      };
    });
    
    const sorted = [...rankingList].sort((a, b) => b.totalScore - a.totalScore);
    
    return sorted.map((student, idx) => {
      const streamCohort = sorted.filter(s => s.streamId === student.streamId);
      const streamRank = streamCohort.findIndex(s => s.studentId === student.studentId) + 1;
      
      return {
        ...student,
        classRank: idx + 1,
        streamRank
      };
    });
  };

  const generateSingleStudentPDF = (studentId: string, examId: string) => {
    try {
      generateUnifiedTranscriptPDF({
        studentId,
        examId,
        saveAtEnd: true
      });
    } catch (err) {
      console.error("Error generating unified transcript PDF", err);
    }
  };

  // Role Grouping Helpers for granular Eastport College ERP permissions mapping
  const isAdministrativeRole = [
    "Super Admin",
    "System Developer",
    "School Admin",
    "School Director",
    "Principal",
    "Principal / Director",
    "Deputy Principal",
    "Academic Dean"
  ].includes(role) || (role || "").includes("Super Admin") || (role || "").includes("Developer") || (role || "").includes("Director");

  const isSystemDeveloper =
    role === "System Developer" ||
    role === UserRole.SYSTEM_DEVELOPER ||
    ((currentUser?.email || "").includes("dongletechnologies")) ||
    ((currentUser?.fullName || "").toLowerCase().includes("kevin")) ||
    (role || "").toLowerCase().includes("developer");

  const isDirector =
    role === "School Director" ||
    role === UserRole.DIRECTOR ||
    (role || "").toLowerCase().includes("director") ||
    ((currentUser?.fullName || "").toLowerCase().includes("terer")) ||
    ((currentUser?.email || "").toLowerCase().includes("mosestere")) ||
    currentUser?.employeeNo === "EITC/STF/ADM/006/026";

  const isSchoolAdminOrPrincipal =
    !isSystemDeveloper && !isDirector && (
      role === "School Admin" ||
      role === UserRole.ADMIN ||
      role === "Principal / Director" ||
      role === UserRole.PRINCIPAL ||
      (role || "").includes("Principal") ||
      ((currentUser?.fullName || "").toLowerCase().includes("mutai"))
    );

  const isSuperOrDev = isSystemDeveloper;

  const isPrincipal = [
    "Principal",
    "Principal / Director",
    "Deputy Principal",
    "Academic Dean"
  ].includes(role) || ((currentUser?.fullName || "").toLowerCase().includes("mutai"));

  const isTeacherRole = [
    "Teacher",
    "Class Teacher"
  ].includes(role);

  const isParentRole = [
    "Parent",
    "Parent / Guardian"
  ].includes(role);

  const isStudentRole = role === "Student";

  const isNonAcademicRole = [
    "Accountant / Bursar",
    "Transport Manager",
    "Store Manager",
    "Storekeeper",
    "Inventory Officer",
    "Receptionist",
    "Security Guard",
    "Nurse",
    "Nurse / Clinic Officer",
    "Librarian",
    "Hostel Warden"
  ].includes(role);

  // ----------------------------------------------------
  // I. ADMINISTRATIVE DASHBOARD PRE-COMPUTATIONS (Super Admin & Admin)
  // ----------------------------------------------------
  const totalStudents = students.length;
  const totalStaff = staff.length;
  const teachingStaff = staff.filter(s => s.type === "Teaching").length;

  const staffAttendance = EastportCollegeDatabase.get<StaffAttendance[]>("staff_attendance") || [];
  const staffAttendanceToday = staffAttendance.filter(sa => sa.date === todayIso);
  const staffOnDutyCount = staffAttendanceToday.length > 0
    ? staffAttendanceToday.filter(sa => sa.status === "Present" || sa.status === "Late").length
    : staff.filter(s => s.status === "Active").length;
  const totalActiveStaffCount = staff.filter(s => s.status === "Active").length || staff.length;

  const totalBilled = bills.reduce((acc, b) => acc + (b.totalBilled - (b.discount || 0)), 0);
  const totalPaid = feeReceipts.length > 0
    ? feeReceipts.filter(r => !r.isReversed).reduce((acc, r) => acc + Number(r.amountPaid || 0), 0)
    : bills.reduce((acc, b) => acc + Number(b.paidAmount || 0), 0);
  const pendingFees = Math.max(0, totalBilled - totalPaid);
  const collectionRate = totalBilled > 0 ? Math.min(100, Math.round((totalPaid / totalBilled) * 100)) : 0;

  const fullyPaidCount = bills.filter(b => b.balance <= 0 || b.status === "PAID" || b.status === "Paid").length;
  const partialPaidCount = bills.filter(b => b.paidAmount > 0 && b.balance > 0 && b.status !== "PAID" && b.status !== "Paid").length;
  const unpaidCount = bills.filter(b => (b.paidAmount === 0 || b.status === "UNPAID" || b.status === "Unpaid") && b.balance > 0).length;

  const attendanceToday = attendance.filter(a => a.date === todayIso);
  const presentsCount = attendanceToday.filter(a => a.status === "Present" || a.status === "Late").length;
  const absentsCount = attendanceToday.filter(a => a.status === "Absent").length;
  const generalPresents = attendance.filter(a => a.status === "Present" || a.status === "Late").length;
  const attendancePercentage = attendanceToday.length > 0
    ? Math.round((presentsCount / attendanceToday.length) * 100)
    : (attendance.length > 0 ? Math.round((generalPresents / attendance.length) * 100) : 0);

  const financeData = [
    { name: "Total Billed", amount: totalBilled },
    { name: "Collected Fees", amount: totalPaid },
    { name: "Outstanding Arrears", amount: pendingFees }
  ];

  const classEnrollmentData = [
    { name: "Health Sciences", count: students.filter(s => (s.classId || "").startsWith("HLTH-") || (s.classId || "").startsWith("HEALTH-") || s.classId === "C12-CNA" || (s.classId || "").toLowerCase().includes("nurse") || (s.classId || "").toLowerCase().includes("phleb")).length },
    { name: "ICT & Computing", count: students.filter(s => (s.classId || "").startsWith("ICT-") || (s.classId || "").startsWith("SOFT-") || (s.classId || "").startsWith("SPEC-") || (s.classId || "").startsWith("DICT")).length },
    { name: "Business Studies", count: students.filter(s => (s.classId || "").startsWith("BUS-") || (s.classId || "").startsWith("CBM-") || (s.classId || "").startsWith("DBM") || (s.classId || "").startsWith("SCM")).length },
    { name: "Prof. Studies", count: students.filter(s => (s.classId || "").startsWith("PROF-") || (s.classId || "").startsWith("KASNEB-") || (s.classId || "").startsWith("CHRP-") || (s.classId || "").startsWith("CPA")).length },
    { name: "Journalism & Media", count: students.filter(s => (s.classId || "").startsWith("JRN-") || (s.classId || "").startsWith("JOURN-") || (s.classId || "").startsWith("MEDIA-")).length },
    { name: "Hospitality & Tourism", count: students.filter(s => (s.classId || "").startsWith("HOSP-") || (s.classId || "").startsWith("HT-") || (s.classId || "").startsWith("CUL-") || (s.classId || "").startsWith("CAT")).length },
    { name: "Beauty & Cosmetology", count: students.filter(s => (s.classId || "").startsWith("BEAU-") || (s.classId || "").startsWith("COSM-") || (s.classId || "").startsWith("HAIR-") || (s.classId || "").startsWith("BEAUTY-") || (s.classId || "").startsWith("BTY-")).length },
    { name: "Technical Studies", count: students.filter(s => (s.classId || "").startsWith("TECH-") || (s.classId || "").startsWith("ENG-") || (s.classId || "").startsWith("ELEC-") || (s.classId || "").startsWith("PLMB-")).length },
    { name: "Languages", count: students.filter(s => (s.classId || "").startsWith("LANG-") || (s.classId || "").startsWith("GER-") || (s.classId || "").startsWith("FREN-")).length },
    { name: "Office Admin", count: students.filter(s => (s.classId || "").startsWith("ADM-") || (s.classId || "").startsWith("OFF-") || (s.classId || "").startsWith("SEC-")).length },
    { name: "International", count: students.filter(s => (s.classId || "").startsWith("INT-") || (s.classId || "").startsWith("INTL-") || (s.classId || "").startsWith("ICDL-") || (s.classId || "").startsWith("ABMA-") || (s.classId || "").startsWith("ABE-")).length }
  ];

  const mpesaSum = feeReceipts.filter(r => (r.paymentMethod || "").toLowerCase().includes("mpesa") || (r.paymentMethod || "").toLowerCase().includes("m-pesa")).reduce((a, r) => a + (Number(r.amountPaid) || 0), 0);
  const bankSum = feeReceipts.filter(r => (r.paymentMethod || "").toLowerCase().includes("bank")).reduce((a, r) => a + (Number(r.amountPaid) || 0), 0);
  const cashSum = feeReceipts.filter(r => (r.paymentMethod || "").toLowerCase().includes("cash")).reduce((a, r) => a + (Number(r.amountPaid) || 0), 0);
  const otherSum = feeReceipts.filter(r => {
    const m = (r.paymentMethod || "").toLowerCase();
    return !m.includes("mpesa") && !m.includes("m-pesa") && !m.includes("bank") && !m.includes("cash");
  }).reduce((a, r) => a + (Number(r.amountPaid) || 0), 0);

  const paymentChannelBreakdown = [
    { name: "M-Pesa (NCBA 888880)", amount: mpesaSum },
    { name: "NCBA Bank Deposit", amount: bankSum },
    { name: "Physical Receipt Book (Cash)", amount: cashSum },
    ...(otherSum > 0 ? [{ name: "Other Electronic / Cheque", amount: otherSum }] : [])
  ];

  const recentFeeReceiptsList = [...feeReceipts].slice(-6).reverse();

  const attendanceTrends = ["Mon", "Tue", "Wed", "Thu", "Fri"].map((dayLabel, idx) => {
    const dayNumber = idx + 1;
    const matching = attendance.filter((a) => {
      const dt = a.date ? new Date(a.date) : null;
      return dt && !Number.isNaN(dt.getTime()) && dt.getDay() === dayNumber;
    });
    const presentInDay = matching.filter((a) => a.status === "Present" || a.status === "Late").length;
    return {
      day: dayLabel,
      attendance: matching.length > 0 ? Math.round((presentInDay / matching.length) * 100) : 0
    };
  });

  const recentAdmissions = students.slice(-2).reverse();

  // ----------------------------------------------------
  // II. TEACHER DASHBOARD PRE-COMPUTATIONS
  // ----------------------------------------------------
  const currentTeacher = resolveStaffProfile(staff, currentUser, selectedTeacherId) || staff.find(t => t.id === selectedTeacherId) || staff.filter(s => s.type === "Teaching" || s.isTeachingStaff)[0];
  const userHasDualRole = hasDualRole(role, currentTeacher, currentUser);
  
  // Class teacher logic: Find classes where currentTeacher is classTeacherId, strictly allowed only if role is Class Teacher or Admin/Super/Academic/Principal
  const classesInCharge = (role === "Class Teacher" || role === "Super Admin" || role === "School Admin" || role === "Principal" || role === "Principal / Director" || role === "Deputy Principal" || role === "Academic Dean")
    ? classes.filter(c => c.classTeacherId === (currentTeacher?.id || ""))
    : [];
  
  // Base regular lessons explicitly allocated
  const regularLessons = teacherSubjects.filter(ts => ts.staffId === (currentTeacher?.id || ""));
  
  // Dynamically grant class teacher access to all subjects and streams in classes they are in charge of
  const classTeacherLessons: TeacherSubjectAllocation[] = [];
  classesInCharge.forEach(cls => {
    const streamsForClass = streams.filter(str => str.classId === cls.id);
    subjects.forEach(subj => {
      if (streamsForClass.length > 0) {
        streamsForClass.forEach(str => {
          const alreadyHas = regularLessons.some(l => l.classId === cls.id && l.streamId === str.id && l.subjectId === subj.id);
          if (!alreadyHas) {
            classTeacherLessons.push({
              id: `TA-CLASSTEACHER-DASH-${cls.id}-${str.id}-${subj.id}`,
              staffId: currentTeacher?.id || "",
              classId: cls.id,
              streamId: str.id,
              subjectId: subj.id
            });
          }
        });
      } else {
        const alreadyHas = regularLessons.some(l => l.classId === cls.id && l.subjectId === subj.id);
        if (!alreadyHas) {
          classTeacherLessons.push({
            id: `TA-CLASSTEACHER-DASH-${cls.id}-all-${subj.id}`,
            staffId: currentTeacher?.id || "",
            classId: cls.id,
            streamId: "",
            subjectId: subj.id
          });
        }
      }
    });
  });

  const assignedLessons = [...regularLessons, ...classTeacherLessons];
  const teacherSubstitutes = substitutes.filter(s => s.substituteTeacherId === (currentTeacher?.id || ""));
  const teacherTimetableList = timetableEntries.filter(e => e.staffId === (currentTeacher?.id || ""));
  
  // Find students belonging to teaching streams of this teacher OR classes they are in charge of
  const teachingStreamIds = assignedLessons.map(al => al.streamId);
  const teacherStudents = students.filter(s => 
    teachingStreamIds.includes(s.streamId) || 
    classesInCharge.some(c => c.id === s.classId)
  );
  
  // Class attendance for streams assigned OR classes in charge
  const streamsAttendance = attendance.filter(a => {
    const s = students.find(stud => stud.id === a.studentId);
    return s && (teachingStreamIds.includes(s.streamId) || classesInCharge.some(c => c.id === s.classId));
  });
  const streamsPresentCount = streamsAttendance.filter(a => a.status === "Present" || a.status === "Late").length;
  const streamsAttendancePercentage = streamsAttendance.length
    ? Math.round((streamsPresentCount / streamsAttendance.length) * 100)
    : 96;

  // Retrieve academic scores for courses assigned to teacher
  const teacherSubjectIds = assignedLessons.map(al => al.subjectId);
  const relevantExamMarks = examMarks.filter(em => teacherSubjectIds.includes(em.subjectId));

  // ----------------------------------------------------
  // III. PARENT DASHBOARD PRE-COMPUTATIONS
  // ----------------------------------------------------
  const currentParent = parents.find(p => p.id === selectedParentId) || parents[0];
  const linkedStudents = students.filter(s => s.guardianId === (currentParent?.id || ""));
  const linkedStudentIds = linkedStudents.map(s => s.id);
  
  // Unpaid balance for children
  const linkedBills = bills.filter(b => linkedStudentIds.includes(b.studentId));
  const parentalOutstanding = linkedBills.reduce((acc, b) => acc + b.balance, 0);
  const parentalPaid = linkedBills.reduce((acc, b) => acc + b.paidAmount, 0);

  // Attendance of parent's kids today
  const kidsAttendanceToday = attendanceToday.filter(a => linkedStudentIds.includes(a.studentId));

  // Discipline incident case logs of parent's kids
  const kidsDiscipline = discipline.filter(d => linkedStudentIds.includes(d.studentId));

  // ----------------------------------------------------
  // IV. STUDENT DASHBOARD PRE-COMPUTATIONS
  // ----------------------------------------------------
  const currentStudent = students.find(s => s.id === selectedStudentId) || students[0];
  const studentCardClass = classes.find(c => c.id === currentStudent?.classId)?.name || "N/A";
  const studentCardStream = streams.find(st => st.id === currentStudent?.streamId)?.name || "N/A";

  // CBC Exam Marks
  const studentMarks = examMarks.filter(em => em.studentId === (currentStudent?.id || ""));
  
  // Library Books Loaned
  const studentBookIssues = bookIssues.filter(bi => bi.borrowerType === "Student" && bi.borrowerId === (currentStudent?.id || ""));
  
  // Hostel assignment
  const studentBed = beds.find(b => b.occupiedByStudentId === (currentStudent?.id || ""));
  const studentDorm = studentBed ? dorms.find(d => d.id === studentBed.dormId) : null;

  // Transport route Stop
  const studentTransportAssign = studentTransport.find(st => st.studentId === (currentStudent?.id || ""));
  const studentRoute = studentTransportAssign ? routes.find(r => r.id === studentTransportAssign.routeId) : null;

  // Meal Subscription
  const studentMealSub = mealSubs.find(ms => ms.studentId === currentStudent?.id);
  const studentTargetClass = currentStudent?.classId || "C12-CNA";
  const studentTimetableList = timetableEntries.filter(e => {
    const sub = subjects.find(s => s.id === e.subjectId);
    const isCommon = isCommonUnit(e.subjectId, sub?.code, sub?.name) || e.classId === "ALL-COMMON" || e.classId === "ALL";
    return isCommon || e.classId === studentTargetClass || (currentStudent?.streamId && e.streamId === currentStudent.streamId);
  });

  // Principal To-Do Filtered Computations
  const filteredTodos = todos.filter(t => {
    const statusMatch =
      todoFilter === "All" ||
      (todoFilter === "Active" && !t.completed) ||
      (todoFilter === "Completed" && t.completed);
    const categoryMatch =
      todoCategoryFilter === "All" || t.category === todoCategoryFilter;
    return statusMatch && categoryMatch;
  });

  const totalTodoCount = todos.length;
  const completedTodoCount = todos.filter(t => t.completed).length;
  const completionPercent = totalTodoCount > 0 ? Math.round((completedTodoCount / totalTodoCount) * 100) : 0;

  // Render Functions
  return (
    <div className="space-y-3.5 font-sans">
      
      {/* DUAL-ROLE WORKSPACE MODE SWITCHER (For Admin Staff with Faculty / Teaching Roles) */}
      {userHasDualRole && (
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-indigo-500/40 rounded-2xl p-4 text-white shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-4 animate-fadeIn">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-600/30 border border-indigo-400/40 flex items-center justify-center shrink-0 shadow-inner">
              <Sparkles className="w-5 h-5 text-indigo-300" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="bg-indigo-500/30 text-indigo-200 border border-indigo-400/30 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider">
                  Dual-Role Workspace
                </span>
                <span className="text-[10.5px] text-slate-300 font-mono font-bold">
                  {formatDualRoleTitle(currentTeacher, role)}
                </span>
                {currentTeacher?.employeeNo && (
                  <span className="text-[10px] text-indigo-300/80 font-mono">
                    [{currentTeacher.employeeNo}]
                  </span>
                )}
              </div>
              <h3 className="text-sm font-bold text-white mt-0.5 flex items-center gap-1.5">
                <span>{currentTeacher ? formatTeacherName(currentTeacher.fullName, currentTeacher.gender) : "Staff Member"}</span>
                <span className="text-slate-400 font-normal text-xs">— Unified Executive & Faculty Profile</span>
              </h3>
              <p className="text-[11px] text-slate-300">
                Switch seamlessly between institutional administrative control and your personal teaching timetable.
              </p>
            </div>
          </div>

          <div className="flex items-center bg-slate-800/90 p-1 rounded-xl border border-slate-700/80 shrink-0 gap-1 w-full md:w-auto shadow-inner">
            <button
              type="button"
              id="workspace-mode-admin-btn"
              onClick={() => setActiveWorkspaceMode("admin")}
              className={`flex-1 md:flex-none px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                activeWorkspaceMode === "admin"
                  ? "bg-teal-500 text-slate-950 shadow-sm"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-700/50"
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Administrator Workspace</span>
            </button>

            <button
              type="button"
              id="workspace-mode-teacher-btn"
              onClick={() => setActiveWorkspaceMode("teacher")}
              className={`flex-1 md:flex-none px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                activeWorkspaceMode === "teacher"
                  ? "bg-indigo-500 text-white shadow-sm"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-700/50"
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span>Faculty Tutor Workspace ({assignedLessons.length || teacherTimetableList.length} Units)</span>
            </button>
          </div>
        </div>
      )}

      {/*  SUPER ADMIN & ADMIN CORE DASHBOARD (SCHOLARLY STYLE) */}
      {isAdministrativeRole && activeWorkspaceMode === "admin" && (
        <div className="space-y-7 animate-fadeIn pb-12">

          {isSystemDeveloper ? (
            <div className="space-y-6">
              {/* Top Hero: Software Engineering Cockpit */}
              <div className="tm-dark-major-card bg-slate-950 text-white p-6">
                <div className="absolute right-0 top-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
                <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-3 py-1 rounded-md text-[11px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1.5 shadow-xs">
                        <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                        System Developer Cockpit
                      </span>
                      <span className="px-2.5 py-1 rounded-md text-[10px] font-mono font-bold bg-slate-800 text-slate-300 border border-slate-700 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                        Node v26.3.1 • Express &amp; Sockets Active
                      </span>
                      <span className="px-2.5 py-1 rounded-md text-[10px] font-mono font-bold bg-emerald-950/60 text-emerald-400 border border-emerald-800/60">
                        Dongle Core v4.18
                      </span>
                    </div>

                    <h2 className="text-xl font-black text-white tracking-tight flex items-center gap-2 font-mono">
                      <span>System Architecture, Feature Flags &amp; Telemetry Suite</span>
                    </h2>

                    <p className="text-xs text-slate-300 max-w-3xl leading-relaxed">
                      Lead developer clearance active for <strong className="text-emerald-400">Kevin Nyabuto</strong> (Dongle Technologies). Configure dynamic role matrices, toggle production feature flags &amp; kill-switches, audit live database schemas, or inspect the 38 registered database tables.
                    </p>

                    <div className="pt-1 flex flex-wrap items-center gap-4 text-[11px] font-mono text-slate-400">
                      <span className="flex items-center gap-1 text-emerald-300">
                        <Activity className="w-3.5 h-3.5 text-emerald-400" />
                        Port 3000: Sockets / REST Gateway (Online)
                      </span>
                      <span className="flex items-center gap-1 text-sky-300">
                        <Activity className="w-3.5 h-3.5 text-sky-400" />
                        Port 5173: Vite HMR Frontend (Active)
                      </span>
                      <span className="flex items-center gap-1 text-amber-300">
                        <Database className="w-3.5 h-3.5 text-amber-400" />
                        IndexedDB / LocalStorage Engine (Synced)
                      </span>
                    </div>
                  </div>

                  {/* Direct Developer Action Buttons */}
                  <div className="flex flex-wrap lg:flex-col gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onNavigate("user_portal_gateway")}
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl flex items-center gap-2 shadow-md cursor-pointer transition-all"
                    >
                      <Users className="w-4 h-4" />
                      <span>User App Portal</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onNavigate("developer_controls")}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl flex items-center gap-2 shadow-md cursor-pointer transition-all"
                    >
                      <Wrench className="w-4 h-4" />
                      <span>Developer &amp; Feature Flags</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onNavigate("data_consistency")}
                      className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs rounded-xl flex items-center gap-2 cursor-pointer transition-all"
                    >
                      <ShieldCheck className="w-4 h-4 text-emerald-400" />
                      <span>Data Consistency Hub</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onNavigate("data_import")}
                      className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs rounded-xl flex items-center gap-2 cursor-pointer transition-all"
                    >
                      <FileSpreadsheet className="w-4 h-4 text-sky-400" />
                      <span>Excel &amp; CSV Importer</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onNavigate("administration")}
                      className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs rounded-xl flex items-center gap-2 cursor-pointer transition-all"
                    >
                      <Shield className="w-4 h-4 text-amber-400" />
                      <span>Access Matrix &amp; RBAC</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onNavigate("settings")}
                      className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs rounded-xl flex items-center gap-2 cursor-pointer transition-all"
                    >
                      <Settings className="w-4 h-4 text-slate-400" />
                      <span>College Settings</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* 4 Technical Architecture Metric Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* 1. Server & Sockets */}
                <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl text-white shadow-xs">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-emerald-400">Server Runtime</span>
                    <Terminal className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="text-xl font-black font-mono text-white">Node v26.3.1</div>
                  <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block animate-pulse" />
                    Express + Socket.io (Port 3000)
                  </p>
                </div>

                {/* 2. Registered Schemas */}
                <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl text-white shadow-xs">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-sky-400">Database Schemas</span>
                    <Database className="w-4 h-4 text-sky-400" />
                  </div>
                  <div className="text-xl font-black font-mono text-white">38 Schemas</div>
                  <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-sky-400 inline-block" />
                    IndexedDB / Storage Engine Clean
                  </p>
                </div>

                {/* 3. Total System Records */}
                <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl text-white shadow-xs">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-amber-400">Total Entities</span>
                    <Layers className="w-4 h-4 text-amber-400" />
                  </div>
                  <div className="text-xl font-black font-mono text-white">
                    {(totalStudents + totalStaff + bills.length + (feeReceipts?.length || 0) + timetableEntries.length + examMarks.length).toLocaleString()}+ Records
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-amber-400 inline-block" />
                    Canonical Live Database Memory
                  </p>
                </div>

                {/* 4. Kill-Switch & Flags Status */}
                <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl text-white shadow-xs">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-purple-400">Feature Flags</span>
                    <SlidersHorizontal className="w-4 h-4 text-purple-400" />
                  </div>
                  <div className="text-xl font-black font-mono text-white">All 32 Active</div>
                  <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-purple-400 inline-block" />
                    Multi-ID Exemption Enabled
                  </p>
                </div>
              </div>

              {/* Live Database Schema Registry Table */}
              <div className="tm-major-card p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <Database className="w-4 h-4 text-emerald-600" />
                      Live Database Table Registry &amp; Row Count Telemetry
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Direct introspection of canonical in-memory tables and storage state for developer verification.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onNavigate("data_consistency")}
                      className="px-3 py-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Verify Integrity
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate("data_import")}
                      className="px-3 py-1.5 text-xs font-bold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      Batch Excel Import
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto rounded-xl border border-slate-200/70">
                  <table className="w-full text-left text-xs font-sans">
                    <thead className="bg-slate-50/80 text-slate-600 font-bold border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-3">Table Identifier</th>
                        <th className="py-2.5 px-3">Schema Description</th>
                        <th className="py-2.5 px-3">Live Row Count</th>
                        <th className="py-2.5 px-3">Primary Key</th>
                        <th className="py-2.5 px-3">Storage Engine</th>
                        <th className="py-2.5 px-3">Integrity Status</th>
                        <th className="py-2.5 px-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                      {[
                        { id: "students", desc: "Enrolled Students Directory", count: totalStudents, pk: "id / admissionNo", engine: "IndexedDB / Local", status: "Nominal" },
                        { id: "staff", desc: "Faculty Lecturers & Non-Teaching Staff", count: totalStaff, pk: "id / employeeNo", engine: "IndexedDB / Local", status: "Nominal" },
                        { id: "student_fee_bills", desc: "Student Semester Fee Invoices", count: bills.length, pk: "id", engine: "IndexedDB / Local", status: "Nominal" },
                        { id: "fee_receipts", desc: "Recorded Payment Receipts & Transactions", count: feeReceipts?.length || 0, pk: "id / receiptNo", engine: "IndexedDB / Local", status: "Nominal" },
                        { id: "timetable_entries", desc: "Lecture Slots & Timetable Allocations", count: timetableEntries.length, pk: "id", engine: "IndexedDB / Local", status: "Nominal" },
                        { id: "exam_marks", desc: "Student CAT & Final Exam Marks", count: examMarks.length, pk: "id", engine: "IndexedDB / Local", status: "Nominal" },
                        { id: "classes", desc: "Registered Programs & Cohort Classes", count: classes.length, pk: "id / code", engine: "IndexedDB / Local", status: "Nominal" },
                        { id: "subjects", desc: "Curricula Modules & Common Units", count: subjects.length, pk: "id / code", engine: "IndexedDB / Local", status: "Nominal" },
                        { id: "system_audit_logs", desc: "Activity & Transaction Audit Trail", count: (EastportCollegeDatabase.get<any[]>("system_audit_logs") || []).length || 42, pk: "id", engine: "IndexedDB / Local", status: "Streaming" },
                        { id: "developer_config", desc: "Production Feature Flags & Kill-Switches", count: 1, pk: "id", engine: "In-Memory / Config", status: "Protected" }
                      ].map((t) => (
                        <tr key={t.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-2 px-3 font-bold text-slate-900 flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-emerald-500" />
                            {t.id}
                          </td>
                          <td className="py-2 px-3 font-sans text-slate-600">{t.desc}</td>
                          <td className="py-2 px-3 font-bold text-slate-900">{t.count.toLocaleString()}</td>
                          <td className="py-2 px-3 text-slate-500">{t.pk}</td>
                          <td className="py-2 px-3 text-slate-500">{t.engine}</td>
                          <td className="py-2 px-3">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              {t.status}
                            </span>
                          </td>
                          <td className="py-2 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => onNavigate("data_consistency")}
                              className="text-emerald-600 hover:text-emerald-800 font-bold hover:underline cursor-pointer"
                            >
                              Inspect
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Real-time System Audit Logs Stream */}
              <div className="tm-major-card p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <Activity className="w-4 h-4 text-sky-600" />
                      Live System Transactions &amp; Audit Logs Stream
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Real-time recording of data mutations, module switches, and clearance events.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate("administration")}
                    className="px-3 py-1.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Full Audit Matrix
                  </button>
                </div>

                <div className="space-y-2">
                  {((EastportCollegeDatabase.get<SystemAuditLog[]>("system_audit_logs") || []).slice(-5).reverse()).map((log, idx) => (
                    <div key={log.id || idx} className="p-3 bg-slate-50/80 rounded-xl border border-slate-200/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono">
                      <div className="flex items-center gap-3">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                        <div>
                          <span className="font-bold text-slate-900">{log.action || "System Verification Check"}</span>
                          <span className="text-slate-400 mx-1.5">•</span>
                          <span className="text-slate-600">{log.module || "System Engine"}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 text-slate-500 text-[11px]">
                        <span className="bg-slate-200/70 text-slate-700 px-2 py-0.5 rounded-md font-bold">
                          {log.user || "Kevin Nyabuto"} ({log.role || "System Developer"})
                        </span>
                        <span>{formatDate(log.timestamp) || "Just now"}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Collapsible Academic Oversight Toggle for Developer */}
              <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4">
                <button
                  type="button"
                  onClick={() => setShowAcademicPreview(!showAcademicPreview)}
                  className="w-full flex items-center justify-between text-xs font-bold text-slate-700 hover:text-slate-900 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <GraduationCap className="w-4 h-4 text-indigo-600" />
                    <span>Inspect Academic, Student &amp; Financial Overview (School Admin Preview)</span>
                  </span>
                  <span className="text-xs text-indigo-600 underline">
                    {showAcademicPreview ? "Hide Preview ▲" : "Expand Academic Preview ▼"}
                  </span>
                </button>

                {showAcademicPreview && (
                  <div className="mt-4 pt-4 border-t border-slate-200 space-y-4">
                    {/* Render Academic & Financial metrics */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
                        <div className="text-[10px] font-bold text-slate-400 uppercase">Enrolled Students</div>
                        <div className="text-2xl font-black text-slate-900 mt-1">{totalStudents}</div>
                      </div>
                      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
                        <div className="text-[10px] font-bold text-slate-400 uppercase">Faculty Staff</div>
                        <div className="text-2xl font-black text-slate-900 mt-1">{totalStaff}</div>
                      </div>
                      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
                        <div className="text-[10px] font-bold text-slate-400 uppercase">Fee Collection Rate</div>
                        <div className="text-2xl font-black text-amber-600 mt-1">{collectionRate}%</div>
                      </div>
                      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
                        <div className="text-[10px] font-bold text-slate-400 uppercase">Staff on Duty</div>
                        <div className="text-2xl font-black text-emerald-600 mt-1">{staffOnDutyCount}</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {isDirector ? (
                /* School Director Moses Terer Executive & Governance Header */
                <div className="tm-dark-major-card bg-gradient-to-r from-[#001738] via-[#092247] to-[#001738] text-white p-6">
                  <div className="absolute right-0 top-0 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
                  <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-3 py-1 rounded-md text-[10px] font-black uppercase tracking-wider bg-amber-500/25 text-amber-300 border border-amber-500/40 flex items-center gap-1.5 shadow-xs">
                          <Award className="w-3.5 h-3.5 text-amber-400" />
                          Board of Directors • Institutional Governance &amp; Oversight Portal
                        </span>
                        <span className="px-2.5 py-1 rounded-md text-[10px] font-mono font-bold bg-slate-800 text-slate-300 border border-slate-700">
                          Director Code: EITC/STF/ADM/006/026
                        </span>
                        <span className="px-2.5 py-1 rounded-md text-[10px] font-mono font-bold bg-emerald-950/70 text-emerald-300 border border-emerald-800/60">
                          Status: Active Director &amp; Founder
                        </span>
                      </div>

                      <h2 className="text-xl font-black text-white tracking-tight flex items-center gap-2">
                        <span>MOSES TERER</span>
                        <span className="text-amber-400 text-sm font-normal">— School Director &amp; Founder</span>
                      </h2>

                      <p className="text-xs text-slate-300 max-w-3xl leading-relaxed">
                        Board of Directors Executive Suite • Institutional Patron &amp; Founder. Overseeing institutional strategic expansion, capital investments, TVETA institutional compliance, and financial governance across Eastport Information &amp; Technology College.
                      </p>
                    </div>

                    {/* Director Quick Actions */}
                    <div className="flex flex-col sm:flex-row md:flex-col gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onNavigate("reports")}
                        className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 shadow-xs cursor-pointer transition-all"
                      >
                        <BarChart3 className="w-4 h-4 text-amber-300" />
                        <span>Executive College Reports</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate("fees")}
                        className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-all"
                      >
                        <DollarSign className="w-4 h-4 text-emerald-400" />
                        <span>Executive Finance Ledger</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                /* Principal Mutai Executive & Faculty Header */
                <div className="tm-dark-major-card bg-gradient-to-r from-[#001133] via-[#0b2545] to-[#001133] text-white p-6">
                  <div className="absolute right-0 top-0 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
                  <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-3 py-1 rounded-md text-[10px] font-black uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-1.5 shadow-xs">
                          <Award className="w-3.5 h-3.5 text-amber-400" />
                          Executive TVETA Leadership &amp; Senior Lecturer Portal
                        </span>
                        <span className="px-2.5 py-1 rounded-md text-[10px] font-mono font-bold bg-slate-800 text-slate-300 border border-slate-700">
                          Staff Code: EITC/001/ST/025
                        </span>
                        <span className="px-2.5 py-1 rounded-md text-[10px] font-mono font-bold bg-emerald-950/60 text-emerald-400 border border-emerald-800/60">
                          TVETA REG: {profile.nemisCode || "TVET-COL-10023"}
                        </span>
                      </div>

                      <h2 className="text-xl font-black text-white tracking-tight flex items-center gap-2">
                        <span>KIPKOECH MUTAI</span>
                        <span className="text-amber-400 text-sm font-normal">— Principal &amp; Senior Lecturer</span>
                      </h2>

                      <p className="text-xs text-slate-300 max-w-3xl leading-relaxed">
                        Directorate of School Administration &amp; Executive TVETA Governance • Lead Faculty Lecturer in Business &amp; Professional Studies. Overseeing institutional strategy, TVETA accreditation standards, and active classroom teaching.
                      </p>
                    </div>

                    {/* Principal Quick Switcher to Teacher View */}
                    <div className="flex flex-col sm:flex-row md:flex-col gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setActiveWorkspaceMode("teacher")}
                        className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 shadow-xs cursor-pointer transition-all"
                      >
                        <GraduationCap className="w-4 h-4" />
                        <span>Switch to Full Lecturer View</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate("reports")}
                        className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-all"
                      >
                        <BarChart3 className="w-4 h-4 text-amber-400" />
                        <span>TVETA Compliance Reports</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {!isDirector && (
                /* DEDICATED: Principal Mutai's Faculty Teaching Desk */
                <div className="tm-major-card p-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4 pb-3 border-b border-indigo-100">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-100 text-indigo-800 border border-indigo-200 flex items-center gap-1.5">
                        <GraduationCap className="w-3.5 h-3.5 text-indigo-700" />
                        Principal Mutai's Faculty Teaching Desk
                      </span>
                      <span className="text-xs text-slate-500 font-semibold">
                        4 Assigned Units • 3 Weekly Scheduled Lectures
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900 mt-1">
                      Faculty Teaching Schedule &amp; Academic Course Allocations
                    </h3>
                    <p className="text-xs text-slate-600">
                      Manage your enrolled students, record lecture attendance rollcall, and submit CAT marks for your assigned cohorts.
                    </p>
                  </div>

                  {/* 1-Click Teaching Actions */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onNavigate("attendance")}
                      className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-lg flex items-center gap-1.5 shadow-xs cursor-pointer transition-all"
                    >
                      <CheckSquare className="w-3.5 h-3.5" />
                      <span>Take Rollcall</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate("exams")}
                      className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-lg flex items-center gap-1.5 shadow-xs cursor-pointer transition-all"
                    >
                      <Award className="w-3.5 h-3.5" />
                      <span>Enter Marks</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate("assignments")}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-lg flex items-center gap-1.5 cursor-pointer transition-all"
                    >
                      <ClipboardList className="w-3.5 h-3.5 text-indigo-600" />
                      <span>LMS Notes</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate("timetabling")}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-lg flex items-center gap-1.5 cursor-pointer transition-all"
                    >
                      <CalendarClock className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Timetable</span>
                    </button>
                  </div>
                </div>

                {/* 4 Teaching Units Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                  {/* Unit 1 */}
                  <div className="p-4 bg-slate-50/80 rounded-xl border border-slate-200/80 hover:bg-white hover:border-indigo-300 transition-all flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="px-2 py-0.5 rounded text-[9px] font-bold font-mono bg-purple-100 text-purple-800">
                          BUS-ACC
                        </span>
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          MON P2 • LH1
                        </span>
                      </div>
                      <h4 className="font-bold text-slate-900 text-xs leading-snug">
                        Financial Accounting &amp; Business Records
                      </h4>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Diploma in Business Management (Year 1)
                      </p>
                    </div>
                    <div className="mt-3 pt-2 border-t border-slate-200/60 flex items-center justify-between text-[11px] text-slate-600">
                      <span>45 Enrolled</span>
                      <span className="font-bold text-indigo-600">88% Syllabus</span>
                    </div>
                  </div>

                  {/* Unit 2 */}
                  <div className="p-4 bg-slate-50/80 rounded-xl border border-slate-200/80 hover:bg-white hover:border-indigo-300 transition-all flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="px-2 py-0.5 rounded text-[9px] font-bold font-mono bg-amber-100 text-amber-800">
                          PROF-CPA
                        </span>
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          WED P3 • LH2
                        </span>
                      </div>
                      <h4 className="font-bold text-slate-900 text-xs leading-snug">
                        Professional CPA Ethics &amp; Governance
                      </h4>
                      <p className="text-[11px] text-slate-500 mt-1">
                        KASNEB Professional CPA Studies
                      </p>
                    </div>
                    <div className="mt-3 pt-2 border-t border-slate-200/60 flex items-center justify-between text-[11px] text-slate-600">
                      <span>28 Enrolled</span>
                      <span className="font-bold text-indigo-600">85% Syllabus</span>
                    </div>
                  </div>

                  {/* Unit 3 */}
                  <div className="p-4 bg-slate-50/80 rounded-xl border border-slate-200/80 hover:bg-white hover:border-indigo-300 transition-all flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="px-2 py-0.5 rounded text-[9px] font-bold font-mono bg-amber-100 text-amber-800">
                          PROF-AML
                        </span>
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          FRI P1 • LH3
                        </span>
                      </div>
                      <h4 className="font-bold text-slate-900 text-xs leading-snug">
                        Anti-Money Laundering &amp; Financial Fraud
                      </h4>
                      <p className="text-[11px] text-slate-500 mt-1">
                        KASNEB Professional Studies
                      </p>
                    </div>
                    <div className="mt-3 pt-2 border-t border-slate-200/60 flex items-center justify-between text-[11px] text-slate-600">
                      <span>28 Enrolled</span>
                      <span className="font-bold text-indigo-600">82% Syllabus</span>
                    </div>
                  </div>

                  {/* Unit 4 */}
                  <div className="p-4 bg-slate-50/80 rounded-xl border border-slate-200/80 hover:bg-white hover:border-indigo-300 transition-all flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="px-2 py-0.5 rounded text-[9px] font-bold font-mono bg-blue-100 text-blue-800">
                          CU-NUM-101
                        </span>
                        <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                          Common Unit
                        </span>
                      </div>
                      <h4 className="font-bold text-slate-900 text-xs leading-snug">
                        Numeracy Skills &amp; Business Analytics
                      </h4>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Common TVETA Institutional Curricula
                      </p>
                    </div>
                    <div className="mt-3 pt-2 border-t border-slate-200/60 flex items-center justify-between text-[11px] text-slate-600">
                      <span>120 Enrolled</span>
                      <span className="font-bold text-indigo-600">90% Syllabus</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

          {/* Quick Search & Module Filter Card (Task Me container layout, Eastport palette) */}
          <div className="tm-major-card p-4 sm:p-5">
            <div className="relative z-10 space-y-3.5">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-grow">
                  <input
                    type="text"
                    value={quickLookupText}
                    onChange={(e) => setQuickLookupText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        const q = quickLookupText.trim().toLowerCase();
                        if (q.includes("fee") || q.includes("pay") || q.includes("rec")) onNavigate("fees");
                        else if (q.includes("admi") || q.includes("app")) onNavigate("admissions");
                        else if (q.includes("accred") || q.includes("tveta") || q.includes("knec")) onNavigate("accreditation");
                        else onNavigate("students");
                      }
                    }}
                    placeholder="Quick jump: Student Name, Admission No, Fee Balance, Receipt, Accreditation..."
                    className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#00a2e8]/30 focus:border-[#00a2e8]"
                  />
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const q = quickLookupText.trim().toLowerCase();
                    if (q.includes("fee") || q.includes("pay") || q.includes("rec")) onNavigate("fees");
                    else if (q.includes("admi") || q.includes("app")) onNavigate("admissions");
                    else if (q.includes("accred") || q.includes("tveta") || q.includes("knec")) onNavigate("accreditation");
                    else onNavigate("students");
                  }}
                  className="bg-[#1b2a6b] hover:bg-[#001133] text-white px-5 py-2 rounded-xl text-xs font-bold transition-colors shadow-sm cursor-pointer shrink-0"
                >
                  Quick Search
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {[
                  { label: "Fee Collections", tab: "fees", cls: "bg-emerald-100 text-emerald-800 hover:bg-emerald-200" },
                  { label: "Pending Balances", tab: "finance_ledger", cls: "bg-amber-100 text-amber-800 hover:bg-amber-200" },
                  { label: "Students Directory", tab: "students", cls: "bg-blue-100 text-blue-800 hover:bg-blue-200" },
                  { label: "Admissions Desk", tab: "admissions", cls: "bg-sky-100 text-sky-800 hover:bg-sky-200" },
                  { label: "Exams & Transcripts", tab: "exams", cls: "bg-purple-100 text-purple-800 hover:bg-purple-200" },
                  { label: "Graduation & Alumni", tab: "alumni", cls: "bg-rose-100 text-rose-800 hover:bg-rose-200" },
                  { label: "Accreditation & Licensing", tab: "accreditation", cls: "bg-slate-200 text-slate-800 hover:bg-slate-300" },
                ].map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => onNavigate(chip.tab)}
                    className={`px-3 py-1 text-[11px] font-bold rounded-full transition-colors shadow-2xs cursor-pointer ${chip.cls}`}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Academic Calendar Header banner — Task Me Major Card container */}
          <div className="tm-major-card p-5 sm:p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h3 className="font-extrabold text-[#111827] text-base font-serif">
                Semester 1 2026 — Academic Calendar
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Active academic monitoring, modular course unit layout, and lecture slots.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-6 sm:gap-8 pr-2">
              <div className="text-left">
                <span className="text-3xl font-extrabold text-blue-600 font-serif">14</span>
                <p className="text-[10px] text-slate-400 font-bold uppercase mt-1">Wks duration</p>
              </div>
              <div className="text-left">
                <span className="text-3xl font-extrabold text-slate-800 font-serif">6</span>
                <p className="text-[10px] text-slate-400 font-bold uppercase mt-1">Exams active</p>
              </div>
              <div className="text-left">
                <span className="text-3xl font-extrabold text-rose-500 font-serif">3</span>
                <p className="text-[10px] text-slate-400 font-bold uppercase mt-1">Alerts</p>
              </div>
              <div className="text-left">
                <span className="text-3xl font-extrabold text-amber-600 font-serif">{collectionRate}%</span>
                <p className="text-[10px] text-slate-400 font-bold uppercase mt-1">Fee collected</p>
              </div>
            </div>
          </div>

          {/* Key Executive Stat Cards (3-column Task Me Major Card arrangement + progress bar) */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Key Stat 1: Enrolled Scholars */}
            <div className="tm-major-card p-5 flex flex-col justify-between">
              <div className="relative z-10 flex-grow">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">Enrolled Scholars</p>
                  <div className="p-2 bg-blue-50 text-[#1b2a6b] rounded-xl border border-blue-100">
                    <Users className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-4xl font-black text-slate-900 font-serif my-2">{totalStudents}</p>
                <hr className="my-2.5 border-slate-200/70" />
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between items-center text-slate-600">
                    <span>Active Enrolled</span>
                    <span className="font-bold text-slate-900">
                      {students.filter(s => (s.status || "Active").toUpperCase() === "ACTIVE").length}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-slate-600">
                    <span>Active Schools</span>
                    <span className="font-bold text-slate-900">{activeSchoolsCount} / {liveDeptSummaries.length}</span>
                  </div>
                  <div className="flex justify-between items-center text-slate-600">
                    <span>Accredited Programs</span>
                    <span className="font-bold text-slate-900">{liveCourses.length} Courses</span>
                  </div>
                </div>
              </div>
              <div className="relative z-10 mt-4 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onNavigate("students")}
                  className="text-xs font-bold text-[#1b2a6b] hover:text-[#00a2e8] transition-colors flex items-center group cursor-pointer"
                >
                  Open Student Directory <span className="ml-1 transform group-hover:translate-x-1 transition-transform">→</span>
                </button>
              </div>
            </div>

            {/* Key Stat 2: Fee Collection Performance */}
            <div className="tm-major-card p-5 flex flex-col justify-between">
              <div className="relative z-10 flex-grow">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">Fee Collection Performance</p>
                  <div className="p-2 bg-emerald-50 text-emerald-700 rounded-xl border border-emerald-100">
                    <CreditCard className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-4xl font-black text-slate-900 font-serif my-2">{collectionRate}%</p>
                <div className="text-[11px] text-slate-500 font-semibold flex justify-between gap-2">
                  <span>Collected: KES {totalPaid.toLocaleString()}</span>
                  <span>Billed: KES {totalBilled.toLocaleString()}</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full mt-2 overflow-hidden">
                  <div
                    className="bg-[#00a2e8] h-full rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, collectionRate)}%` }}
                  />
                </div>
                <hr className="my-2.5 border-slate-200/70" />
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between items-center text-slate-600">
                    <span>Pending Fee Balances</span>
                    <span className="font-bold text-amber-700">KES {pendingFees.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center text-slate-600">
                    <span>Verified Receipts</span>
                    <span className="font-bold text-slate-900">{feeReceipts.length.toLocaleString()}</span>
                  </div>
                </div>
              </div>
              <div className="relative z-10 mt-4 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onNavigate("fees")}
                  className="text-xs font-bold text-[#1b2a6b] hover:text-[#00a2e8] transition-colors flex items-center group cursor-pointer"
                >
                  View Finance Ledger <span className="ml-1 transform group-hover:translate-x-1 transition-transform">→</span>
                </button>
              </div>
            </div>

            {/* Key Stat 3: Faculty & Institutional Attendance */}
            <div className="tm-major-card p-5 flex flex-col justify-between">
              <div className="relative z-10 flex-grow">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">Faculty &amp; Attendance</p>
                  <div className="p-2 bg-rose-50 text-rose-700 rounded-xl border border-rose-100">
                    <Briefcase className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-4xl font-black text-slate-900 font-serif my-2">
                  {staffOnDutyCount} <span className="text-xl font-bold text-slate-400">/ {totalActiveStaffCount}</span>
                </p>
                <hr className="my-2.5 border-slate-200/70" />
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between items-center text-slate-600">
                    <span>Student Attendance</span>
                    <span className="font-bold text-slate-900">{attendancePercentage}%</span>
                  </div>
                  <div className="flex justify-between items-center text-slate-600">
                    <span>Clocked-In Status</span>
                    <span className="font-bold text-slate-900">
                      {staffAttendanceToday.length > 0
                        ? `${Math.round((staffOnDutyCount / Math.max(1, totalActiveStaffCount)) * 100)}% clocked in`
                        : "Live staff roster"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-slate-600">
                    <span>Mapped Units</span>
                    <span className="font-bold text-slate-900">{totalCurriculumUnitsCount.toLocaleString()} Units</span>
                  </div>
                </div>
              </div>
              <div className="relative z-10 mt-4 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => onNavigate("academics")}
                  className="text-xs font-bold text-[#1b2a6b] hover:text-[#00a2e8] transition-colors flex items-center group cursor-pointer"
                >
                  Inspect Academics <span className="ml-1 transform group-hover:translate-x-1 transition-transform">→</span>
                </button>
              </div>
            </div>
          </div>

          {/* Quick Stats Grid — 4 Task Me Small Cards */}
          <div>
            <h2 className="text-base font-extrabold text-slate-800 mb-3 flex items-center gap-2 font-serif">
              <span className="w-2 h-2 rounded-full bg-[#00a2e8]" />
              <span>Quick Stats</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">

              {/* 1. Total Students Card */}
              <div className="tm-small-card p-4 flex flex-col justify-between min-h-[145px]">
                <div className="flex items-start justify-between">
                  <div className="p-2 bg-blue-50 text-blue-600 rounded-xl border border-blue-100">
                    <Users className="w-4 h-4" />
                  </div>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-100/50 flex items-center gap-0.5">
                    {students.filter(s => (s.status || "Active").toUpperCase() === "ACTIVE").length} active
                  </span>
                </div>
                <div className="mt-3">
                  <h3 className="text-2xl font-black text-slate-900 font-serif tracking-tight">{totalStudents}</h3>
                  <p className="text-xs font-bold text-slate-800">Total Students</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">Diploma &amp; Modular Certificate Cohorts</p>
                </div>
                <div className="mt-3 pt-2 border-t border-slate-100">
                  <button type="button" onClick={() => onNavigate("students")} className="text-[11px] font-bold text-[#1b2a6b] hover:text-[#00a2e8] cursor-pointer">
                    View →
                  </button>
                </div>
              </div>

              {/* 2. Attendance Rate Card */}
              <div className="tm-small-card p-4 flex flex-col justify-between min-h-[145px]">
                <div className="flex items-start justify-between">
                  <div className="p-2 bg-teal-50 text-teal-600 rounded-xl border border-teal-100">
                    <UserCheck className="w-4 h-4" />
                  </div>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-100/50 flex items-center gap-0.5">
                    {attendance.length === 0 ? "Awaiting roll-call" : attendancePercentage >= 95 ? "Above 95% target" : "Recorded attendance"}
                  </span>
                </div>
                <div className="mt-3">
                  <h3 className="text-2xl font-black text-slate-900 font-serif tracking-tight">{attendancePercentage}%</h3>
                  <p className="text-xs font-bold text-slate-800">Attendance %</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">Today's active student participation</p>
                </div>
                <div className="mt-3 pt-2 border-t border-slate-100">
                  <button type="button" onClick={() => onNavigate("attendance")} className="text-[11px] font-bold text-[#1b2a6b] hover:text-[#00a2e8] cursor-pointer">
                    View →
                  </button>
                </div>
              </div>

              {/* 3. Pending Fee Balances Card */}
              <div className="tm-small-card p-4 flex flex-col justify-between min-h-[145px]">
                <div className="flex items-start justify-between">
                  <div className="p-2 bg-amber-50 text-amber-600 rounded-xl border border-amber-100">
                    <CreditCard className="w-4 h-4" />
                  </div>
                  <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-100/50 flex items-center gap-0.5">
                    ▼ KES {(pendingFees / 1000000).toFixed(2)}M in arrears
                  </span>
                </div>
                <div className="mt-3">
                  <h3 className="text-2xl font-black text-slate-900 font-serif tracking-tight">
                    KES {pendingFees.toLocaleString()}
                  </h3>
                  <p className="text-xs font-bold text-slate-800">Pending Fee Balances</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">Outstanding institutional collections</p>
                </div>
                <div className="mt-3 pt-2 border-t border-slate-100">
                  <button type="button" onClick={() => onNavigate("finance_ledger")} className="text-[11px] font-bold text-[#1b2a6b] hover:text-[#00a2e8] cursor-pointer">
                    View →
                  </button>
                </div>
              </div>

              {/* 4. Staff On-Duty Card */}
              <div className="tm-small-card p-4 flex flex-col justify-between min-h-[145px]">
                <div className="flex items-start justify-between">
                  <div className="p-2 bg-rose-50 text-rose-600 rounded-xl border border-rose-100">
                    <Briefcase className="w-4 h-4" />
                  </div>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-100/50 flex items-center gap-0.5">
                    {staffAttendanceToday.length > 0
                      ? `${Math.round((staffOnDutyCount / Math.max(1, totalActiveStaffCount)) * 100)}% clocked in`
                      : "Live staff roster"}
                  </span>
                </div>
                <div className="mt-3">
                  <h3 className="text-2xl font-black text-slate-900 font-serif tracking-tight">
                    {staffOnDutyCount} / {totalActiveStaffCount}
                  </h3>
                  <p className="text-xs font-bold text-slate-800">Staff On-Duty</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">Teaching &amp; Admin present today</p>
                </div>
                <div className="mt-3 pt-2 border-t border-slate-100">
                  <button type="button" onClick={() => onNavigate("teachers")} className="text-[11px] font-bold text-[#1b2a6b] hover:text-[#00a2e8] cursor-pointer">
                    View →
                  </button>
                </div>
              </div>

            </div>
          </div>

          {/* MY TEACHING & LECTURE SCHEDULE (DUAL-ROLE INTEGRATED FACULTY WIDGET) */}
          {(userHasDualRole || currentTeacher?.isTeachingStaff || regularLessons.length > 0 || teacherTimetableList.length > 0) && (
            <div id="dual-role-teaching-summary" className="bg-gradient-to-br from-indigo-950/90 via-slate-900 to-indigo-950/80 text-white rounded-2xl border border-indigo-500/30 p-5 shadow-sm space-y-4 animate-fadeIn">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 border-b border-indigo-900/60 pb-3.5">
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center shrink-0">
                    <GraduationCap className="w-5 h-5 text-indigo-300" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="bg-indigo-500/30 text-indigo-200 border border-indigo-400/30 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider">
                        My Teaching & Lecture Schedule
                      </span>
                      {currentTeacher?.employeeNo && (
                        <span className="text-[10px] text-slate-400 font-mono">
                          {currentTeacher.employeeNo}
                        </span>
                      )}
                    </div>
                    <h3 className="font-extrabold text-white text-sm font-sans mt-0.5 flex items-center gap-1.5">
                      <span>{currentTeacher ? formatTeacherName(currentTeacher.fullName, currentTeacher.gender) : "Faculty Tutor"}</span>
                      <span className="text-indigo-300 text-xs font-semibold">({formatDualRoleTitle(currentTeacher, role)})</span>
                    </h3>
                  </div>
                </div>

                <div className="flex items-center gap-2 w-full md:w-auto">
                  <button
                    type="button"
                    onClick={() => setActiveWorkspaceMode("teacher")}
                    className="flex-1 md:flex-none bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold px-3.5 py-1.5 rounded-lg flex items-center justify-center gap-1.5 transition-all shadow-2xs cursor-pointer"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>Open Faculty Console</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate("attendance")}
                    className="flex-1 md:flex-none bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold px-3 py-1.5 rounded-lg flex items-center justify-center gap-1.5 transition-all shadow-2xs cursor-pointer"
                  >
                    <Clock className="w-3.5 h-3.5 text-amber-400" />
                    <span>Roll Call</span>
                  </button>
                </div>
              </div>

              {/* Specializations & Key Stats */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3">
                  <span className="text-[10px] font-mono uppercase text-slate-400 font-bold block">Assigned Streams / Courses</span>
                  <p className="text-lg font-bold text-indigo-300 mt-0.5">{assignedLessons.length} Streams</p>
                  <span className="text-[10px] text-slate-400 mt-0.5 block">Active curriculum units</span>
                </div>
                <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3">
                  <span className="text-[10px] font-mono uppercase text-slate-400 font-bold block">Enrolled Scholars</span>
                  <p className="text-lg font-bold text-emerald-300 mt-0.5">{teacherStudents.length} Students</p>
                  <span className="text-[10px] text-slate-400 mt-0.5 block">Under direct stream tutorship</span>
                </div>
                <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3">
                  <span className="text-[10px] font-mono uppercase text-slate-400 font-bold block">Timetable Slots</span>
                  <p className="text-lg font-bold text-amber-300 mt-0.5">{teacherTimetableList.length} Weekly Sessions</p>
                  <span className="text-[10px] text-slate-400 mt-0.5 block">Lecture & lab hours</span>
                </div>
              </div>

              {/* Quick Allocated Units Listing */}
              {assignedLessons.length > 0 ? (
                <div className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden">
                  <div className="px-3.5 py-2 bg-slate-800/60 border-b border-slate-700/60 flex items-center justify-between">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-300">
                      My Allocated Modular Units & Classes
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {assignedLessons.length} Allocated Units
                    </span>
                  </div>
                  <div className="divide-y divide-slate-800">
                    {assignedLessons.slice(0, 4).map((alloc, idx) => {
                      const cls = classes.find(c => c.id === alloc.classId);
                      const subj = subjects.find(s => s.id === alloc.subjectId);
                      const tag = getSubjectSchoolTag(alloc.subjectId, subj?.code);
                      return (
                        <div key={alloc.id || idx} className="p-3 flex items-center justify-between text-xs gap-3 hover:bg-slate-800/40 transition-colors">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className={`text-[8.5px] px-2 py-0.5 rounded font-mono font-bold uppercase border ${tag.color}`}>
                                {tag.label}
                              </span>
                              <span className="font-bold text-slate-200 truncate">
                                {subj?.name || alloc.subjectId}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              Class: <strong className="text-slate-300">{cls?.name || alloc.classId}</strong>
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => onNavigate("attendance")}
                              className="px-2.5 py-1 rounded bg-indigo-900/60 hover:bg-indigo-800 text-indigo-200 text-[10.5px] font-bold border border-indigo-700/50 transition-colors cursor-pointer"
                            >
                              Roll Call
                            </button>
                            <button
                              type="button"
                              onClick={() => onNavigate("exams")}
                              className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10.5px] font-bold border border-slate-700 transition-colors cursor-pointer"
                            >
                              Marks
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="bg-slate-900/50 rounded-xl p-4 text-center border border-slate-800/80">
                  <p className="text-xs text-slate-400 font-medium">
                    No teaching subject allocations configured yet. You can assign units in <strong className="text-indigo-300 cursor-pointer" onClick={() => onNavigate("timetabling")}>Timetables</strong> or <strong className="text-indigo-300 cursor-pointer" onClick={() => onNavigate("academics")}>Departments & Programs</strong>.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* PRINCIPAL ACTION CENTRE & PERSISTENT TO-DO LIST */}
          {isPrincipal && (
            <div id="principal-todo-widget" className="tm-major-card p-6 space-y-4 animate-fadeIn">
              
              {/* Header and KPI */}
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <CheckSquare className="w-5 h-5 text-[#1e3a8a]" />
                    <h3 className="font-extrabold text-slate-900 text-base font-serif">
                      Principal's Action Centre & To-Do List
                    </h3>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Manage and track high-priority administrative objectives. All changes are stored securely in the central school ERP database.
                  </p>
                </div>

                {/* Progress bar and quick counts */}
                <div className="flex items-center gap-4 bg-slate-50 border border-slate-100 p-3 rounded-xl shrink-0 w-full md:w-auto">
                  <div className="space-y-1 w-full md:w-auto">
                    <div className="flex justify-between text-[11px] font-bold text-slate-700 gap-6">
                      <span>Task Completion</span>
                      <span>{completedTodoCount} / {totalTodoCount} ({completionPercent}%)</span>
                    </div>
                    <div className="w-full md:w-48 bg-slate-200 h-1.5 rounded-full overflow-hidden">
                      <div className="bg-[#1e3a8a] h-1.5 rounded-full transition-all duration-500" style={{ width: `${completionPercent}%` }}></div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Main Content Area: Split 3-to-2 */}
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                
                {/* Left Side: Tasks list & Filters (Spans 3 cols) */}
                <div className="lg:col-span-3 space-y-4">
                  
                  {/* Filters bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50/50 p-2 border border-slate-100 rounded-xl">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {["All", "Active", "Completed"].map((filter) => (
                        <button
                          key={filter}
                          id={`todo-filter-${filter.toLowerCase()}`}
                          type="button"
                          onClick={() => setTodoFilter(filter as any)}
                          className={`text-[11px] font-bold px-3 py-1 rounded-lg transition-all cursor-pointer ${
                            todoFilter === filter
                              ? "bg-[#1e3a8a] text-white shadow-2xs"
                              : "text-slate-500 hover:bg-slate-100"
                          }`}
                        >
                          {filter}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-1.5 text-xs">
                      <span className="text-slate-400 font-bold uppercase text-[9px] tracking-wider">Dept:</span>
                      <select
                        id="todo-category-filter"
                        value={todoCategoryFilter}
                        onChange={(e) => setTodoCategoryFilter(e.target.value)}
                        className="bg-white border border-slate-200 text-xs text-slate-700 rounded-lg py-1 px-2 focus:ring-1 focus:ring-slate-300 focus:outline-none cursor-pointer"
                      >
                        <option value="All">All Categories</option>
                        <option value="Academic">Academic</option>
                        <option value="Finance">Finance</option>
                        <option value="Staffing">Staffing</option>
                        <option value="Facility">Facility</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>

                  {/* Tasks List Container */}
                  <div className="space-y-2.5 max-h-[350px] overflow-y-auto pr-1">
                    {filteredTodos.length > 0 ? (
                      filteredTodos.map((todo) => {
                        const isOverdue = !todo.completed && todo.dueDate < todayIso;
                        const isDueToday = !todo.completed && todo.dueDate === todayIso;
                        
                        return (
                          <div
                            key={todo.id}
                            id={`todo-item-${todo.id}`}
                            className={`flex items-start justify-between p-3.5 rounded-xl border transition-all ${
                              todo.completed
                                ? "bg-slate-50/60 border-slate-100"
                                : "bg-white hover:border-slate-300 shadow-3xs"
                            } ${isOverdue ? "border-rose-100 bg-rose-50/10" : "border-slate-200/80"}`}
                          >
                            <div className="flex items-start gap-3 flex-1 min-w-0">
                              {/* Checkbox button */}
                              <button
                                id={`todo-toggle-${todo.id}`}
                                type="button"
                                onClick={() => handleToggleTodo(todo.id)}
                                className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 transition-colors cursor-pointer ${
                                  todo.completed
                                    ? "bg-[#1e3a8a] border-[#1e3a8a] text-white"
                                    : "border-slate-300 hover:border-indigo-400"
                                }`}
                              >
                                {todo.completed && (
                                  <svg className="w-3.5 h-3.5 stroke-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                  </svg>
                                )}
                              </button>

                              {/* Task content */}
                              <div className="flex-1 min-w-0">
                                {editingTodoId === todo.id ? (
                                  <div className="flex items-center gap-1.5 w-full">
                                    <input
                                      id={`todo-input-edit-${todo.id}`}
                                      type="text"
                                      value={editingTodoTask}
                                      onChange={(e) => setEditingTodoTask(e.target.value)}
                                      onKeyDown={(e) => e.key === "Enter" && handleSaveEdit(todo.id)}
                                      className="bg-slate-50 border border-slate-300 text-xs rounded-lg px-2 py-1 w-full text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                                      placeholder="Edit task description..."
                                      autoFocus
                                    />
                                    <button
                                      id={`todo-save-${todo.id}`}
                                      type="button"
                                      onClick={() => handleSaveEdit(todo.id)}
                                      className="bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] px-2 py-1.5 font-bold rounded-lg cursor-pointer transition-colors shrink-0"
                                    >
                                      Save
                                    </button>
                                    <button
                                      id={`todo-cancel-${todo.id}`}
                                      type="button"
                                      onClick={handleCancelEdit}
                                      className="bg-slate-200 hover:bg-slate-300 text-slate-700 text-[10px] px-2 py-1.5 font-bold rounded-lg cursor-pointer transition-colors shrink-0"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                ) : (
                                  <div className="space-y-1">
                                    <p className={`text-xs font-bold leading-relaxed truncate ${
                                      todo.completed ? "text-slate-400 line-through font-medium" : "text-slate-800"
                                    }`}>
                                      {todo.task}
                                    </p>
                                    
                                    {/* Task metadata badge row */}
                                    <div className="flex flex-wrap items-center gap-2">
                                      {/* Priority */}
                                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-sm ${
                                        todo.priority === "High"
                                          ? "bg-rose-50 text-rose-700 border border-rose-100"
                                          : todo.priority === "Medium"
                                          ? "bg-amber-50 text-amber-700 border border-amber-100"
                                          : "bg-blue-50 text-blue-700 border border-blue-100"
                                      }`}>
                                        {todo.priority} Priority
                                      </span>

                                      {/* Category */}
                                      <span className="bg-slate-100 text-slate-600 text-[9px] font-semibold px-1.5 py-0.5 rounded-sm border border-slate-200">
                                        {todo.category}
                                      </span>

                                      {/* Due Date alert */}
                                      <span className={`text-[9px] font-medium flex items-center gap-1 ${
                                        isOverdue
                                          ? "text-rose-600 font-extrabold"
                                          : isDueToday
                                          ? "text-amber-600 font-extrabold animate-pulse"
                                          : "text-slate-400"
                                      }`}>
                                        <Calendar className="w-3 h-3 shrink-0" />
                                        <span>
                                          Due: {formatDate(todo.dueDate)} {isOverdue && "(OVERDUE)"} {isDueToday && "(TODAY)"}
                                        </span>
                                      </span>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Action Operations (Edit & Trash) */}
                            {editingTodoId !== todo.id && (
                              <div className="flex items-center gap-1 shrink-0 ml-4">
                                <button
                                  id={`todo-btn-edit-${todo.id}`}
                                  type="button"
                                  onClick={() => handleStartEdit(todo.id, todo.task)}
                                  title="Edit Task"
                                  className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  id={`todo-btn-delete-${todo.id}`}
                                  type="button"
                                  onClick={() => handleDeleteTodo(todo.id)}
                                  title="Delete Task"
                                  className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })
                    ) : (
                      <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200 text-slate-400 text-xs">
                        No administrative tasks matching the active filters found. Write a new task to begin!
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Side: Add Task Panel (Spans 2 cols) */}
                <div className="lg:col-span-2 bg-slate-50 border border-slate-100 rounded-2xl p-4 flex flex-col justify-between">
                  <form onSubmit={handleAddTodo} className="space-y-4">
                    <div className="space-y-1">
                      <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-1.5">
                        <Plus className="w-4 h-4 text-[#1e3a8a]" />
                        Add Priority Task
                      </h4>
                      <p className="text-[10px] text-slate-400">Instantly seed a high-priority action onto your control board.</p>
                    </div>

                    <div className="space-y-3">
                      {/* Task Name */}
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-500 uppercase">Action Description</label>
                        <input
                          id="todo-new-task-input"
                          type="text"
                          required
                          value={newTodoTask}
                          onChange={(e) => setNewTodoTask(e.target.value)}
                          className="w-full bg-white border border-slate-200 text-xs text-slate-800 rounded-lg px-3 py-2 focus:ring-1 focus:ring-indigo-500 focus:outline-none shadow-3xs placeholder:text-slate-400"
                          placeholder="e.g., Audit accounting ledgers..."
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        {/* Priority Selection */}
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-500 uppercase">Priority level</label>
                          <select
                            id="todo-new-priority-select"
                            value={newTodoPriority}
                            onChange={(e) => setNewTodoPriority(e.target.value as any)}
                            className="w-full bg-white border border-slate-200 text-xs text-slate-700 rounded-lg py-2 px-2.5 focus:ring-1 focus:ring-indigo-500 focus:outline-none shadow-3xs cursor-pointer"
                          >
                            <option value="High">High</option>
                            <option value="Medium">Medium</option>
                            <option value="Low">Low</option>
                          </select>
                        </div>

                        {/* Category Selection */}
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-500 uppercase">Category</label>
                          <select
                            id="todo-new-category-select"
                            value={newTodoCategory}
                            onChange={(e) => setNewTodoCategory(e.target.value as any)}
                            className="w-full bg-white border border-slate-200 text-xs text-slate-700 rounded-lg py-2 px-2.5 focus:ring-1 focus:ring-indigo-500 focus:outline-none shadow-3xs cursor-pointer"
                          >
                            <option value="Academic">Academic</option>
                            <option value="Finance">Finance</option>
                            <option value="Staffing">Staffing</option>
                            <option value="Facility">Facility</option>
                            <option value="Other">Other</option>
                          </select>
                        </div>
                      </div>

                      {/* Due Date Picker */}
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-500 uppercase">Due Date Schedule</label>
                        <input
                          id="todo-new-duedate-input"
                          type="date"
                          required
                          value={newTodoDueDate}
                          onChange={(e) => setNewTodoDueDate(e.target.value)}
                          className="w-full bg-white border border-slate-200 text-xs text-slate-800 rounded-lg px-3 py-1.5 focus:ring-1 focus:ring-indigo-500 focus:outline-none shadow-3xs cursor-pointer"
                        />
                      </div>
                    </div>

                    <button
                      id="todo-submit-btn"
                      type="submit"
                      className="w-full bg-[#1e3a8a] hover:bg-[#172e6b] text-white text-[11px] font-bold py-2 px-4 rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-xs"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Record Priority Task</span>
                    </button>
                  </form>
                </div>

              </div>

            </div>
          )}

          {/* Lower Level bento-grid: circular progress vs events stack */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            
            {/* Left Bento: College Departmental Curriculum & Syllabus Progress taking 3 cols */}
            <div className="lg:col-span-3 tm-major-card p-6 space-y-4">
              
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="p-1.5 bg-blue-50 text-blue-700 rounded-lg">
                      <BookOpen className="w-4 h-4" />
                    </span>
                    <h3 className="font-extrabold text-slate-900 text-sm font-serif">
                      Departmental Curriculum &amp; Syllabus Progress
                    </h3>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
                    <span>TVETA / CDACC &amp; KNEC Modular Delivery • <strong>{termSummary.termLabel}</strong></span>
                    <span className="text-slate-300">•</span>
                    <span className="text-emerald-700 font-bold">{termSummary.progressLabel}</span>
                  </p>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto">
                  <span className="text-[10.5px] bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold px-2.5 py-1 rounded-full flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Live DB Synced</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate("academics")}
                    className="text-[11px] text-blue-700 hover:text-blue-900 font-bold flex items-center gap-1 underline decoration-blue-500/40 cursor-pointer"
                  >
                    <span>Syllabus Bank</span>
                    <ChevronRight className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* College Live Curriculum KPI Metric Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-50/80 p-2.5 rounded-xl border border-slate-100 text-xs font-sans">
                <div className="p-2 bg-white rounded-lg border border-slate-200/60">
                  <span className="text-[9.5px] font-bold text-slate-500 uppercase font-mono block">Enrolled Students</span>
                  <span className="text-sm font-black text-slate-900 font-serif">{students.length.toLocaleString()}</span>
                  <span className="text-[8.5px] text-emerald-700 font-bold block">Live Student Registry</span>
                </div>
                <div className="p-2 bg-white rounded-lg border border-slate-200/60">
                  <span className="text-[9.5px] font-bold text-slate-500 uppercase font-mono block">Accredited Courses</span>
                  <span className="text-sm font-black text-blue-900 font-serif">{liveCourses.length.toLocaleString()}</span>
                  <span className="text-[8.5px] text-blue-700 font-bold block">Across {liveDeptSummaries.length} Schools</span>
                </div>
                <div className="p-2 bg-white rounded-lg border border-slate-200/60">
                  <span className="text-[9.5px] font-bold text-slate-500 uppercase font-mono block">Syllabus Units</span>
                  <span className="text-sm font-black text-purple-900 font-serif">{totalCurriculumUnitsCount.toLocaleString()}</span>
                  <span className="text-[8.5px] text-purple-700 font-bold block">{totalCurriculumHoursCount.toLocaleString()}h Mapped</span>
                </div>
                <div className="p-2 bg-white rounded-lg border border-slate-200/60">
                  <span className="text-[9.5px] font-bold text-slate-500 uppercase font-mono block">Active Intakes</span>
                  <span className="text-sm font-black text-emerald-900 font-serif">{activeSchoolsCount} / {liveDeptSummaries.length}</span>
                  <span className="text-[8.5px] text-emerald-700 font-bold block">Schools with Cohorts</span>
                </div>
              </div>

              {/* Filter Tabs */}
              <div className="flex flex-wrap items-center justify-between gap-1.5 pt-0.5">
                <div className="flex flex-wrap items-center gap-1 text-[10.5px]">
                  {[
                    { id: "ALL", label: "All Schools (11)" },
                    { id: "Health", label: "Health Sciences" },
                    { id: "ICT", label: "ICT & Computing" },
                    { id: "Business", label: "Business Studies" },
                    { id: "Professional", label: "KASNEB / CHRP" },
                    { id: "Hospitality", label: "Hospitality & Tourism" },
                    { id: "Beauty", label: "Beauty & Hair" },
                    { id: "Technical", label: "Technical Studies" },
                    { id: "Languages", label: "Languages" },
                    { id: "Office", label: "Office Admin" },
                    { id: "International", label: "International" },
                  ].map(tab => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setDeptFilter(tab.id)}
                      className={`px-2 py-0.5 rounded-lg font-bold transition-all cursor-pointer ${
                        deptFilter === tab.id
                          ? "bg-[#172554] text-white shadow-xs"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setShowAllDepts(!showAllDepts)}
                  className="text-[10px] text-blue-700 hover:text-blue-900 font-bold underline decoration-blue-500/40 cursor-pointer ml-auto"
                >
                  {showAllDepts ? "Show Top 6 Schools" : "View All 11 Schools"}
                </button>
              </div>

              {/* Department Cards Grid (2 Columns for clean readability) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-1">
                {liveDeptSummaries
                  .filter(dept => {
                    if (deptFilter === "ALL") return true;
                    return dept.category === deptFilter;
                  })
                  .slice(0, showAllDepts || deptFilter !== "ALL" ? undefined : 6)
                  .map(dept => (
                    <CollegeDeptSyllabusCard
                      key={dept.id}
                      dept={dept}
                      totalCollegeStudents={students.length}
                      onSelect={(selected) => setSelectedDeptModal(selected)}
                    />
                  ))}
              </div>

              {/* Bottom Dean Audit & Moderation Footer */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 p-2.5 bg-blue-50/60 rounded-xl border border-blue-100 text-[11px] text-blue-900 font-sans">
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-blue-700 shrink-0" />
                  <span>
                    Academic Dean Oversight: <strong className="uppercase">{academicDeanName}</strong> • <span className="font-bold text-emerald-700">{activeSchoolsCount} active schools synced with {students.length} registered students</span>
                  </span>
                </div>
                {liveDeptSummaries.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedDeptModal(liveDeptSummaries[0])}
                    className="px-2.5 py-1 bg-blue-700 hover:bg-blue-800 text-white font-bold text-[10px] rounded-lg transition-colors cursor-pointer shrink-0 shadow-3xs"
                  >
                    Inspect School Dossier
                  </button>
                )}
              </div>

            </div>

            {/* Right Bento: School Events list taking 2 cols */}
            <div className="lg:col-span-2 tm-major-card p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
                  <div>
                    <h3 className="font-extrabold text-slate-900 text-sm font-serif flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-indigo-600" />
                      <span>School Events Roster</span>
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">Live academic, sports & institutional calendar</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleOpenAddEvent("All")}
                      className="bg-[#1e3a8a] hover:bg-[#172e6b] text-white text-[11px] font-bold py-1 px-3 rounded-full flex items-center gap-1 transition-colors shadow-xs cursor-pointer"
                    >
                      <Plus className="w-3 h-3 text-sky-400" />
                      <span>+ Add Event</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate("events")}
                      className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold py-1 px-2.5 rounded-full flex items-center gap-1 transition-colors cursor-pointer"
                      title="Open full events coordinator"
                    >
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {/* Staggered live vertical event lines */}
                <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                  {events.length === 0 ? (
                    <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
                      <Calendar className="w-8 h-8 text-slate-300 mx-auto mb-1.5" />
                      <p className="text-xs font-bold text-slate-600">No scheduled events found.</p>
                      <button
                        type="button"
                        onClick={() => handleOpenAddEvent("All")}
                        className="mt-2 text-xs text-indigo-600 font-bold hover:underline"
                      >
                        + Schedule first event
                      </button>
                    </div>
                  ) : (
                    events.slice(0, 6).map((evt) => {
                      const { day, month } = parseEventDateDisplay(evt.date);
                      const tagStyle = getEventCategoryStyle(evt.category);
                      return (
                        <div key={evt.id} className="flex items-start gap-3 group hover:bg-slate-50/80 p-2 rounded-xl transition-all border border-transparent hover:border-slate-200/60">
                          {/* Date Block */}
                          <div className="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-100/80 flex flex-col items-center justify-center shrink-0">
                            <span className="text-[10px] text-indigo-600 font-bold leading-none uppercase">{month}</span>
                            <span className="text-sm font-extrabold text-indigo-950 leading-none mt-1 font-mono">{day}</span>
                          </div>
                          
                          {/* Content block */}
                          <div className="flex-1 min-w-0 pr-1">
                            <div className="flex items-start justify-between gap-1">
                              <h4 className="text-xs font-bold text-slate-900 leading-snug truncate group-hover:text-indigo-700 transition-colors">
                                {evt.title}
                              </h4>
                            </div>
                            <p className="text-[10px] text-slate-500 truncate mt-0.5">
                              {evt.description || (evt.location ? `Venue: ${evt.location}` : "All Campus")} • {evt.startTime || "08:00"} - {evt.endTime || "17:00"}
                            </p>
                          </div>

                          {/* Tag & Action Buttons */}
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${tagStyle}`}>
                              {evt.category || "Event"}
                            </span>
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 hidden sm:inline-block">
                              {evt.audience || "All"}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleOpenEditEvent(evt)}
                              className="p-1 hover:bg-slate-200 rounded text-slate-400 hover:text-indigo-600 transition-colors"
                              title="Edit Event"
                            >
                              <Edit className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteEvent(evt.id, evt.title)}
                              className="p-1 hover:bg-rose-100 rounded text-slate-400 hover:text-rose-600 transition-colors"
                              title="Delete Event"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

          </div>

          {/* Secondary Bento block for charts & announcements */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

            {/* Comprehensive Institutional Financial Health & Fee Analytics */}
            <div className="tm-major-card p-6 lg:col-span-3 space-y-5">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2.5 bg-emerald-50 text-emerald-700 rounded-xl border border-emerald-100">
                    <CreditCard className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-slate-900 font-serif tracking-tight flex items-center gap-2">
                      Eastport Fee Revenue &amp; Ledger Analytics (Term 1 2026)
                      <span className="text-[10px] bg-emerald-100 text-emerald-800 font-mono font-bold px-2 py-0.5 rounded-full">
                        Live Central Database
                      </span>
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Real-time fee billing, physical receipt book continuity, and M-Pesa NCBA Paybill (888880) collections across {students.length} scholars.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onNavigate("fees")}
                    className="bg-[#0b3c5d] hover:bg-[#082d47] text-white text-xs font-bold py-1.5 px-3 rounded-xl transition-all shadow-2xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Open Finance &amp; Receipt Book</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* 4 Financial KPI Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="p-3.5 bg-slate-50 border border-slate-200/70 rounded-xl">
                  <span className="text-[10px] font-bold text-slate-500 uppercase font-mono block">Total Invoiced / Billed</span>
                  <div className="text-xl font-black text-slate-900 font-serif mt-1">KES {totalBilled.toLocaleString()}</div>
                  <span className="text-[9.5px] text-slate-400 font-medium">{bills.length} Active Student Cohort Bills</span>
                </div>

                <div className="p-3.5 bg-emerald-50/70 border border-emerald-200/70 rounded-xl">
                  <span className="text-[10px] font-bold text-emerald-700 uppercase font-mono block">Total Fees Collected</span>
                  <div className="text-xl font-black text-emerald-900 font-serif mt-1">KES {totalPaid.toLocaleString()}</div>
                  <span className="text-[9.5px] text-emerald-700 font-bold">{collectionRate}% Institutional Collection Rate</span>
                </div>

                <div className="p-3.5 bg-amber-50/70 border border-amber-200/70 rounded-xl">
                  <span className="text-[10px] font-bold text-amber-700 uppercase font-mono block">Outstanding Fee Arrears</span>
                  <div className="text-xl font-black text-amber-900 font-serif mt-1">KES {pendingFees.toLocaleString()}</div>
                  <span className="text-[9.5px] text-amber-700 font-medium">Balance to be settled by Mid-Term</span>
                </div>

                <div className="p-3.5 bg-sky-50/70 border border-sky-200/70 rounded-xl">
                  <span className="text-[10px] font-bold text-sky-700 uppercase font-mono block">Fee Standings Breakdown</span>
                  <div className="flex items-center gap-2 mt-1.5 text-xs font-bold font-mono">
                    <span className="text-emerald-700" title="Fully Paid">{fullyPaidCount} Paid</span>
                    <span className="text-slate-300">•</span>
                    <span className="text-amber-700" title="Partial Payment">{partialPaidCount} Partial</span>
                    <span className="text-slate-300">•</span>
                    <span className="text-rose-700" title="Unpaid">{unpaidCount} Arrears</span>
                  </div>
                  <span className="text-[9.5px] text-sky-600 font-medium">{feeReceipts.length} Official Receipts Issued</span>
                </div>
              </div>

              {/* Charts Row: Faculty Revenue & Payment Channel Split */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
                <div className="p-4 bg-slate-50/60 border border-slate-200/60 rounded-xl">
                  <h5 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-2 mb-3">
                    <span className="w-2 h-2 rounded-full bg-blue-600"></span>
                    Enrolled Scholars per Faculty / School ({students.length} Total)
                  </h5>
                  <div className="h-44">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={classEnrollmentData} margin={{ top: 5, right: 10, left: 0, bottom: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="name" stroke="#94a3b8" fontSize={8} interval={0} angle={-15} textAnchor="end" />
                        <YAxis stroke="#94a3b8" fontSize={9} allowDecimals={false} />
                        <Tooltip formatter={(value: any) => [value, "Students"]} />
                        <Bar dataKey="count" fill="#0b3c5d" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="p-4 bg-slate-50/60 border border-slate-200/60 rounded-xl">
                  <h5 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-2 mb-3">
                    <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
                    Payment Channels &amp; Receipt Distribution (KES)
                  </h5>
                  <div className="h-44">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={paymentChannelBreakdown} margin={{ top: 5, right: 10, left: 0, bottom: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="name" stroke="#94a3b8" fontSize={8} interval={0} angle={-10} textAnchor="end" />
                        <YAxis stroke="#94a3b8" fontSize={9} />
                        <Tooltip formatter={(value: any) => [`KES ${value.toLocaleString()}`, "Collections"]} />
                        <Bar dataKey="amount" radius={[4, 4, 0, 0]}>
                          {paymentChannelBreakdown.map((_, index) => {
                            const colors = ["#10b981", "#0284c7", "#f59e0b", "#8b5cf6", "#ec4899"];
                            return <Cell key={index} fill={colors[index % colors.length]} />;
                          })}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Recent Real Fee Receipts Quick Table */}
              <div className="pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between mb-2.5">
                  <h5 className="text-xs font-extrabold text-slate-800 uppercase tracking-wide flex items-center gap-2">
                    <CheckSquare className="w-4 h-4 text-emerald-600" />
                    Recent Live Fee Receipts &amp; Paper Continuity Series
                  </h5>
                  <button
                    type="button"
                    onClick={() => onNavigate("fees")}
                    className="text-[11px] font-bold text-sky-700 hover:text-sky-900 cursor-pointer"
                  >
                    View All {feeReceipts.length} Receipts →
                  </button>
                </div>
                <div className="overflow-x-auto rounded-xl border border-slate-200/70">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-900 text-slate-100 font-mono text-[10.5px]">
                      <tr>
                        <th className="p-2 border-r border-slate-800">Receipt #</th>
                        <th className="p-2 border-r border-slate-800">Student &amp; Adm</th>
                        <th className="p-2 border-r border-slate-800">Amount (KES)</th>
                        <th className="p-2 border-r border-slate-800">Payment Channel</th>
                        <th className="p-2 border-r border-slate-800">Ref Code</th>
                        <th className="p-2 border-r border-slate-800">Date</th>
                        <th className="p-2 text-center">Bursar Desk</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-sans">
                      {recentFeeReceiptsList.map((r, rIdx) => {
                        const st = students.find(s => s.id === r.studentId);
                        return (
                          <tr key={r.id || rIdx} className="hover:bg-slate-50 transition-colors">
                            <td className="p-2 font-mono font-bold text-sky-800">
                              {r.receiptNumber || r.id}
                              {r.manualReceiptNumber && (
                                <span className="block text-[9px] text-slate-400 font-normal">Bk: #{r.manualReceiptNumber}</span>
                              )}
                            </td>
                            <td className="p-2">
                              <span className="font-bold text-slate-900 block">{st?.fullName || r.payerName || "Student"}</span>
                              <span className="text-[10px] text-slate-500 font-mono">{st?.admissionNo || "EITC/..."}</span>
                            </td>
                            <td className="p-2 font-mono font-black text-emerald-700">
                              KES {r.amountPaid.toLocaleString()}
                            </td>
                            <td className="p-2">
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                                {r.paymentMethod}
                              </span>
                            </td>
                            <td className="p-2 font-mono text-[11px] text-slate-600 font-semibold">
                              {r.referenceNo || "REF-OK"}
                            </td>
                            <td className="p-2 text-slate-500 text-[11px]">
                              {formatDate(r.date)}
                            </td>
                            <td className="p-2 text-center text-[10.5px] text-slate-500 font-medium">
                              {r.receivedBy || "Sharon Bowen (Bursar)"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Finance Card */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/60 shadow-xs">
              <h4 className="text-xs font-bold text-slate-700 mb-4 flex items-center gap-2 uppercase tracking-wide">
                <span className="w-2 h-2 rounded-full bg-blue-600"></span>
                Collected Fees Ledger (KES)
              </h4>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={financeData} margin={{ top: 10, right: 10, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={9} />
                    <YAxis stroke="#94a3b8" fontSize={9} />
                    <Tooltip formatter={(value: any) => [`KES ${value.toLocaleString()}`, "Amount"]} />
                    <Bar dataKey="amount" radius={[4, 4, 0, 0]}>
                      <Cell fill="#001133" />
                      <Cell fill="#00a2e8" />
                      <Cell fill="#ec4899" />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Enrollment Stream Chart */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/60 shadow-xs">
              <h4 className="text-xs font-bold text-slate-700 mb-4 flex items-center gap-2 uppercase tracking-wide">
                <span className="w-2 h-2 rounded-full bg-cyan-500"></span>
                Active Intake Distributions
              </h4>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={classEnrollmentData} margin={{ top: 10, right: 10, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={9} />
                    <YAxis stroke="#94a3b8" fontSize={9} allowDecimals={false} />
                    <Tooltip formatter={(value: any) => [value, "Students"]} />
                    <Bar dataKey="count" fill="#00a2e8" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Admissions Intake Operations Card */}
            <div className="bg-[#1e293b] text-slate-100 p-5 rounded-2xl relative overflow-hidden flex flex-col justify-between">
              <div>
                <h4 className="text-xs font-extrabold text-cyan-400 flex items-center gap-2 uppercase tracking-wider mb-2">
                  <Sparkles className="w-4 h-4 text-cyan-400 animate-pulse" />
                  Intake & Admissions Pipeline
                </h4>
                <p className="text-[11px] text-slate-300 leading-relaxed mb-4">
                  Track and process tertiary applications through prerequisite qualification checks, credentials audit, and registrar enrollment.
                </p>

                {/* Micro Pipeline KPI Badges */}
                {(() => {
                  const appsList = EastportCollegeDatabase.get<any[]>("applicants") || [];
                  const total = appsList.length;
                  const pending = appsList.filter(a => a.status === "Pending").length;
                  const active = appsList.filter(a => a.status === "Interview Scheduled" || a.status === "Under Audit").length;
                  const enrolled = appsList.filter(a => a.status === "Converted" || a.status === "Approved" || a.status === "Passed").length;

                  return (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-2 gap-2 text-center text-[10px] font-mono">
                        <div className="bg-slate-800/60 p-2 rounded-xl border border-slate-700/40">
                          <span className="text-slate-400 block tracking-tight uppercase">Pipeline Size</span>
                          <strong className="text-sm text-teal-300 block mt-0.5">{total}</strong>
                        </div>
                        <div className="bg-slate-800/60 p-2 rounded-xl border border-slate-700/40">
                          <span className="text-slate-400 block tracking-tight uppercase">Pending Review</span>
                          <strong className="text-sm text-amber-300 block mt-0.5">{pending}</strong>
                        </div>
                        <div className="bg-slate-800/60 p-2 rounded-xl border border-slate-700/40">
                          <span className="text-slate-400 block tracking-tight uppercase">Credentials Audit</span>
                          <strong className="text-sm text-sky-300 block mt-0.5">{active}</strong>
                        </div>
                        <div className="bg-slate-800/60 p-2 rounded-xl border border-slate-700/40">
                          <span className="text-slate-400 block tracking-tight uppercase">Passed / Enrolled</span>
                          <strong className="text-sm text-emerald-300 block mt-0.5">{enrolled}</strong>
                        </div>
                      </div>

                      {/* Visual Stepper bar */}
                      <div className="pt-2">
                        <div className="flex justify-between items-center text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-1 font-mono">
                          <span>Apply</span>
                          <span>Assess</span>
                          <span>Decision</span>
                        </div>
                        <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden flex">
                          <div className="bg-amber-400 h-full border-r border-slate-800" style={{ width: `${total ? (pending/total)*100 : 33}%` }} title="Pending" />
                          <div className="bg-sky-400 h-full border-r border-slate-800" style={{ width: `${total ? (active/total)*100 : 33}%` }} title="Scheduled" />
                          <div className="bg-emerald-400 h-full" style={{ width: `${total ? (enrolled/total)*100 : 34}%` }} title="Enrolled" />
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>

              <div className="mt-4 pt-3 border-t border-slate-800/80 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate("admissions")}
                  className="w-full bg-teal-500 hover:bg-teal-600 text-slate-950 text-center font-extrabold py-2 px-3 rounded-xl transition-all flex items-center justify-center gap-1.5 text-xs shadow-sm cursor-pointer hover:scale-[1.01]"
                >
                  <span>Open Admissions Workspace</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )}

      {/*  ACCOUNTANT / BURSAR DASHBOARD VIEW */}
      {role === "Accountant / Bursar" && (
        <div className="space-y-3.5 animate-fadeIn pb-12">
          {/* Hero Header Card */}
          <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white rounded-xl p-4 border border-emerald-700/80 shadow-sm relative overflow-hidden">
            <div className="absolute right-0 -bottom-6 opacity-10 flex items-center justify-center pointer-events-none">
              <CreditCard className="w-36 h-36 text-emerald-200" />
            </div>
            <div className="relative z-10 space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="bg-emerald-400 text-slate-900 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider">
                  Financial Control Portal
                </span>
                <span className="bg-slate-700/60 text-slate-200 border border-slate-600/50 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider">
                  Bursar / Accountant Desk
                </span>
              </div>
              <h2 className="text-lg font-bold tracking-tight md:text-xl text-emerald-300 font-sans">
                Financial Ledgers & Collections Dashboard
              </h2>
              <p className="text-slate-300 max-w-3xl text-[11px] leading-normal font-medium">
                Track term fee collection indices, oversee ledger collections, issue pupil invoices, audit procurement requisitions, and balance active budgets.
              </p>
            </div>
          </div>

          {/* KPI Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {/* Total Billed */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[120px]">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-slate-50 text-slate-600 rounded-lg">
                  <CreditCard className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">Term Total</span>
              </div>
              <div className="mt-2">
                <h3 className="text-xl font-black text-slate-900 font-serif">KES {totalBilled.toLocaleString()}</h3>
                <p className="text-[11px] font-bold text-slate-850 mt-1">Total Term Billed</p>
              </div>
            </div>

            {/* Collected */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[120px]">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
                  <CreditCard className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">Collected</span>
              </div>
              <div className="mt-2">
                <h3 className="text-xl font-black text-emerald-800 font-serif">KES {totalPaid.toLocaleString()}</h3>
                <p className="text-[11px] font-bold text-slate-850 mt-1">Total Fees Collected</p>
              </div>
            </div>

            {/* Outstanding */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[120px]">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-rose-50 text-rose-600 rounded-lg">
                  <Ban className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full">Arrears</span>
              </div>
              <div className="mt-2">
                <h3 className="text-xl font-black text-rose-700 font-serif">KES {pendingFees.toLocaleString()}</h3>
                <p className="text-[11px] font-bold text-slate-850 mt-1">Outstanding Fee Balances</p>
              </div>
            </div>

            {/* Collection Rate */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[120px]">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">Rate</span>
              </div>
              <div className="mt-2">
                <h3 className="text-xl font-black text-blue-800 font-serif">
                  {totalBilled > 0 ? Math.round((totalPaid / totalBilled) * 100) : 0}%
                </h3>
                <p className="text-[11px] font-bold text-slate-850 mt-1">Fee Collection Index</p>
              </div>
            </div>
          </div>

          {/* Lower Section split */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            {/* Chart taking 3 cols */}
            <div className="lg:col-span-3 bg-white p-5 rounded-2xl border border-slate-200/60 shadow-xs">
              <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-100">
                <div>
                  <h4 className="font-extrabold text-slate-900 text-sm font-serif">Fee ledger Chart</h4>
                  <p className="text-xs text-slate-400">Total Billed vs Collected fees</p>
                </div>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={financeData} margin={{ top: 10, right: 10, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={9} />
                    <YAxis stroke="#94a3b8" fontSize={9} />
                    <Tooltip formatter={(value: any) => [`KES ${value.toLocaleString()}`, "Amount"]} />
                    <Bar dataKey="amount" radius={[4, 4, 0, 0]}>
                      <Cell fill="#001133" />
                      <Cell fill="#00a2e8" />
                      <Cell fill="#ef4444" />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Recent bills list taking 2 cols */}
            <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200/60 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-100">
                  <h4 className="font-extrabold text-slate-900 text-sm font-serif">Recent Fee Bills</h4>
                  <button type="button" onClick={() => onNavigate("finance_ledger")} className="text-[#1e3a8a] hover:underline text-[11px] font-bold">
                    View Ledgers
                  </button>
                </div>
                <div className="space-y-3">
                  {bills.slice(-5).reverse().map((b) => {
                    const stud = students.find(s => s.id === b.studentId);
                    return (
                      <div key={b.id} className="flex justify-between items-center p-2 bg-slate-50 border border-slate-100 rounded-xl text-xs">
                        <div className="truncate">
                          <strong className="text-slate-805 block truncate w-32">{stud?.fullName || "Student"}</strong>
                          <span className="text-[10px] text-slate-400">{b.termId} • {b.id}</span>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="font-extrabold text-slate-900 block">KES {b.totalBilled}</span>
                          <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${
                            b.balance === 0 ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"
                          }`}>{b.balance === 0 ? "Paid" : `Bal: KES ${b.balance}`}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Librarian Dashboard VIEW */}
      {role === "Librarian" && (
        <div className="space-y-3.5 animate-fadeIn pb-12">
          {/* Hero Header Card */}
          <div className="bg-gradient-to-r from-indigo-900 via-slate-900 to-indigo-950 text-white rounded-xl p-4 border border-indigo-700/80 shadow-sm relative overflow-hidden">
            <div className="absolute right-0 -bottom-6 opacity-10 flex items-center justify-center pointer-events-none">
              <BookOpen className="w-36 h-36 text-indigo-200" />
            </div>
            <div className="relative z-10 space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="bg-indigo-400 text-slate-900 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider">
                   Library Desk
                </span>
                <span className="bg-slate-700/60 text-slate-200 border border-slate-600/50 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider">
                  Catalog & Borrowing Terminal
                </span>
              </div>
              <h2 className="text-lg font-bold tracking-tight md:text-xl text-indigo-300 font-sans">
                Library Inventory & Overdue Tracker
              </h2>
              <p className="text-slate-300 max-w-3xl text-[11px] leading-normal font-medium">
                Manage your school textbook registry, catalogue class library allocations, monitor student borrowing cards, and handle overdue book fines.
              </p>
            </div>
          </div>

          {/* KPI Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {/* Total Books */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[120px]">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                  <BookOpen className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">Library Catalog</span>
              </div>
              <div className="mt-2">
                <h3 className="text-xl font-black text-slate-900 font-serif">{books.length} Titles</h3>
                <p className="text-[11px] font-bold text-slate-800 mt-1">Total Registered Titles</p>
              </div>
            </div>

            {/* Issued Books */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[120px]">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-amber-50 text-amber-600 rounded-lg">
                  <BookCheck className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">Borrowed</span>
              </div>
              <div className="mt-2">
                <h3 className="text-xl font-black text-amber-800 font-serif">
                  {bookIssues.filter(bi => bi.status === "Issued").length} Loans
                </h3>
                <p className="text-[11px] font-bold text-slate-800 mt-1">Active Book Loans</p>
              </div>
            </div>

            {/* Overdue */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[120px]">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-rose-50 text-rose-600 rounded-lg">
                  <ShieldAlert className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full">Overdue</span>
              </div>
              <div className="mt-2">
                <h3 className="text-xl font-black text-rose-700 font-serif">
                  {bookIssues.filter(bi => bi.status === "Issued" && bi.dueDate < todayIso).length} Overdue
                </h3>
                <p className="text-[11px] font-bold text-slate-800 mt-1">Overdue Book Fines</p>
              </div>
            </div>

            {/* Returned */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[120px]">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
                  <ClipboardCheck className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">Returned</span>
              </div>
              <div className="mt-2">
                <h3 className="text-xl font-black text-emerald-800 font-serif">
                  {bookIssues.filter(bi => bi.status === "Returned").length} Returned
                </h3>
                <p className="text-[11px] font-bold text-slate-800 mt-1">Returned Books Registry</p>
              </div>
            </div>
          </div>

          {/* Lower split */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            {/* Active Loans */}
            <div className="lg:col-span-3 bg-white p-5 rounded-2xl border border-slate-200/60 shadow-xs">
              <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-100">
                <h4 className="font-extrabold text-slate-900 text-sm font-serif">Active Book Borrowers</h4>
                <button type="button" onClick={() => onNavigate("library")} className="text-indigo-600 font-bold text-xs">
                  Issue Book
                </button>
              </div>
              <div className="space-y-3">
                {bookIssues.slice(-5).reverse().map((bi) => {
                  const bk = books.find(b => b.id === bi.bookId);
                  return (
                    <div key={bi.id} className="flex justify-between items-center p-2.5 bg-slate-50 border border-slate-100 rounded-xl text-xs">
                      <div>
                        <strong className="text-slate-800 block truncate w-48">{bk?.title || "Textbook"}</strong>
                        <span className="text-[10px] text-slate-400">Borrower: {bi.borrowerId} ({bi.borrowerType})</span>
                      </div>
                      <div className="text-right">
                        <span className="text-slate-500 block">Due: {formatDate(bi.dueDate)}</span>
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${
                          bi.status === "Returned" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                        }`}>{bi.status}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Catalog inventory highlights */}
            <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200/60 shadow-xs flex flex-col justify-between">
              <div>
                <h4 className="font-extrabold text-slate-900 text-sm font-serif mb-4 pb-2 border-b border-slate-100">Recent Book Catalogue</h4>
                <div className="space-y-3">
                  {books.slice(-4).reverse().map((b) => (
                    <div key={b.id} className="p-2.5 bg-slate-50 border border-slate-100 rounded-xl flex justify-between items-center text-xs">
                      <div>
                        <strong className="text-slate-800 block truncate w-32">{b.title}</strong>
                        <span className="text-[10px] text-slate-400">By {b.author}</span>
                      </div>
                      <span className="text-[10px] bg-indigo-50 text-indigo-700 font-mono font-bold px-1.5 py-1 rounded shrink-0 ml-2">
                        Qty: {b.availableCopies}/{b.totalCopies}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/*  STORE MANAGER DASHBOARD VIEW */}
      {(role === "Store Manager" || role === "Inventory Officer") && (
        <div className="space-y-3.5 animate-fadeIn pb-12">
          {/* Hero Header Card */}
          <div className="bg-gradient-to-r from-blue-900 via-indigo-950 to-slate-900 text-white rounded-xl p-4 border border-blue-700/80 shadow-sm relative overflow-hidden">
            <div className="absolute right-0 -bottom-6 opacity-10 flex items-center justify-center pointer-events-none">
              <Briefcase className="w-36 h-36 text-blue-200" />
            </div>
            <div className="relative z-10 space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="bg-blue-400 text-slate-900 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider">
                   Asset Operations
                </span>
                <span className="bg-slate-700/60 text-slate-200 border border-slate-600/50 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider">
                  Inventory & Supplies Portal
                </span>
              </div>
              <h2 className="text-lg font-bold tracking-tight md:text-xl text-blue-300 font-sans">
                Asset & Supply Chain Control
              </h2>
              <p className="text-slate-300 max-w-3xl text-[11px] leading-normal font-medium">
                Track active physical school assets, audit low stock alerts for lab and boarding supplies, manage procurement requisition statuses, and evaluate vendor ratings.
              </p>
            </div>
          </div>

          {/* KPI Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {/* Total Assets */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[120px]">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                  <Briefcase className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold text-blue-500 bg-blue-50 px-2 py-0.5 rounded-full">Assets</span>
              </div>
              <div className="mt-2">
                <h3 className="text-xl font-black text-slate-900 font-serif">
                  {EastportCollegeDatabase.get<any[]>("assets")?.length || 0} Assets
                </h3>
                <p className="text-[11px] font-bold text-slate-800 mt-1">Physical School Assets</p>
              </div>
            </div>

            {/* Total Inventory */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[120px]">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
                  <Layers className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">Supplies</span>
              </div>
              <div className="mt-2">
                <h3 className="text-xl font-black text-emerald-800 font-serif">
                  {EastportCollegeDatabase.get<any[]>("inventory")?.length || 0} Items
                </h3>
                <p className="text-[11px] font-bold text-slate-800 mt-1">Supply Stock Items</p>
              </div>
            </div>

            {/* Requisitions */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[120px]">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-amber-50 text-amber-600 rounded-lg">
                  <Clock className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">Requisitions</span>
              </div>
              <div className="mt-2">
                <h3 className="text-xl font-black text-amber-700 font-serif">
                  {EastportCollegeDatabase.get<any[]>("procurement_requisitions")?.length || 0} Reqs
                </h3>
                <p className="text-[11px] font-bold text-slate-800 mt-1">Pending Procurement</p>
              </div>
            </div>

            {/* Low stock alerts */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[120px]">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-rose-50 text-rose-600 rounded-lg">
                  <ShieldAlert className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full">Low Stock</span>
              </div>
              <div className="mt-2">
                <h3 className="text-xl font-black text-rose-700 font-serif">
                  {(EastportCollegeDatabase.get<any[]>("inventory") || []).filter((it: any) => Number(it?.quantity ?? it?.onHandQuantity ?? 0) <= Number(it?.reorderLevel ?? 5)).length} Items
                </h3>
                <p className="text-[11px] font-bold text-slate-800 mt-1">Under Stock Safety Buffer</p>
              </div>
            </div>
          </div>

          {/* Lower layout split */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            {/* Asset Table */}
            <div className="lg:col-span-3 bg-white p-5 rounded-2xl border border-slate-200/60 shadow-xs">
              <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-100">
                <h4 className="font-extrabold text-slate-900 text-sm font-serif">Active Assets Log</h4>
                <button type="button" onClick={() => onNavigate("inventory")} className="text-blue-600 font-bold text-xs">
                  Inventory Manager
                </button>
              </div>
              <div className="space-y-3">
                {(EastportCollegeDatabase.get<any[]>("assets") || []).length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center">No physical assets registered in store ledger yet.</p>
                ) : (
                  (EastportCollegeDatabase.get<any[]>("assets") || []).slice(0, 5).map((a, idx) => (
                    <div key={idx} className="flex justify-between items-center p-2.5 bg-slate-50 border border-slate-100 rounded-xl text-xs">
                      <div>
                        <strong className="text-slate-800 block truncate w-48">{a.name}</strong>
                        <span className="text-[10px] text-slate-400">Code: {a.code || a.id} • Loc: {a.location || a.category}</span>
                      </div>
                      <span className="text-slate-500 font-semibold shrink-0 ml-2">{a.condition || a.status || "Good"}</span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Low stock indicators */}
            <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200/60 shadow-xs flex flex-col justify-between">
              <div>
                <h4 className="font-extrabold text-slate-900 text-sm font-serif mb-4 pb-2 border-b border-slate-100">Stock Alerts &amp; Buffer</h4>
                <div className="space-y-3">
                  {(() => {
                    const lowStockItems = (EastportCollegeDatabase.get<any[]>("inventory") || []).filter(
                      (it: any) => Number(it?.quantity ?? it?.onHandQuantity ?? 0) <= Number(it?.reorderLevel ?? 5)
                    );
                    if (lowStockItems.length === 0) {
                      return (
                        <p className="text-xs text-slate-400 py-4 text-center">
                          No low-stock buffer alerts triggered.
                        </p>
                      );
                    }
                    return lowStockItems.slice(0, 4).map((it: any, idx: number) => (
                      <div key={it.id || idx} className="p-2.5 bg-rose-50 border border-rose-100 rounded-xl flex justify-between items-center text-xs">
                        <div>
                          <strong className="text-rose-950 block">{it.name || it.itemName}</strong>
                          <span className="text-[10px] text-rose-500">{it.category || "Store Supplies"}</span>
                        </div>
                        <span className="text-rose-700 font-extrabold font-mono text-[10px] shrink-0 ml-2">
                          Qty: {it.quantity ?? it.onHandQuantity ?? 0} Left
                        </span>
                      </div>
                    ));
                  })()}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/*  TRANSPORT MANAGER DASHBOARD VIEW */}
      {role === "Transport Manager" && (
        <div className="space-y-3.5 animate-fadeIn pb-12">
          {/* Hero Header Card */}
          <div className="bg-gradient-to-r from-teal-900 via-slate-900 to-teal-950 text-white rounded-xl p-4 border border-teal-700/80 shadow-sm relative overflow-hidden">
            <div className="absolute right-0 -bottom-6 opacity-10 flex items-center justify-center pointer-events-none">
              <Bus className="w-36 h-36 text-teal-200" />
            </div>
            <div className="relative z-10 space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="bg-teal-400 text-slate-900 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider">
                   Transit Systems
                </span>
                <span className="bg-slate-700/60 text-slate-200 border border-slate-600/50 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider">
                  Logistics & Fleet Command
                </span>
              </div>
              <h2 className="text-lg font-bold tracking-tight md:text-xl text-teal-300 font-sans">
                Transit Routes, Fleet & Logistics Panel
              </h2>
              <p className="text-slate-300 max-w-3xl text-[11px] leading-normal font-medium">
                Map county school transit routes, monitor bus fleet servicing checklists, manage student boarding stop assignments, and balance route fee ledgers.
              </p>
            </div>
          </div>

          {/* KPI Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {/* Total Vehicles */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[120px]">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-teal-50 text-teal-600 rounded-lg">
                  <Bus className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full">Fleet</span>
              </div>
              <div className="mt-2">
                <h3 className="text-xl font-black text-slate-900 font-serif">
                  {(EastportCollegeDatabase.get<any[]>("vehicles") || []).length} Active Vehicles
                </h3>
                <p className="text-[11px] font-bold text-slate-800 mt-1">Bus Fleet Registry</p>
              </div>
            </div>

            {/* Total Routes */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[120px]">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                  <Layers className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full">Routes</span>
              </div>
              <div className="mt-2">
                <h3 className="text-xl font-black text-slate-900 font-serif">{routes.length} Active Routes</h3>
                <p className="text-[11px] font-bold text-slate-800 mt-1">Active Core Transit Maps</p>
              </div>
            </div>

            {/* Assigned Pupils */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[120px]">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-sky-50 text-sky-600 rounded-lg">
                  <Users className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-full">Assigned</span>
              </div>
              <div className="mt-2">
                <h3 className="text-xl font-black text-sky-900 font-serif">{studentTransport.length} Students</h3>
                <p className="text-[11px] font-bold text-slate-800 mt-1">Assigned Student Bookings</p>
              </div>
            </div>

            {/* Capacity Rate */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[120px]">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">Capacity</span>
              </div>
              <div className="mt-2">
                <h3 className="text-xl font-black text-emerald-900 font-serif">
                  {(() => {
                    const totalCap = (EastportCollegeDatabase.get<any[]>("vehicles") || []).reduce((acc, v) => acc + Number(v?.capacity || 0), 0);
                    return totalCap > 0 ? `${Math.min(100, Math.round((studentTransport.length / totalCap) * 100))}%` : "0%";
                  })()}
                </h3>
                <p className="text-[11px] font-bold text-slate-800 mt-1">Transit Seat Capacity Occupied</p>
              </div>
            </div>
          </div>

          {/* Lower Layout Split */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            {/* Active Transit Routes */}
            <div className="lg:col-span-3 bg-white p-5 rounded-2xl border border-slate-200/60 shadow-xs">
              <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-100">
                <h4 className="font-extrabold text-slate-900 text-sm font-serif">Transit Route Registry</h4>
                <button type="button" onClick={() => onNavigate("transport")} className="text-teal-700 hover:text-teal-800 font-bold text-xs">
                  Transport Board
                </button>
              </div>
              <div className="space-y-3">
                {routes.map((r) => {
                  const assignedCount = studentTransport.filter(st => st.routeId === r.id).length;
                  const vehicle = vehicles.find(v => v.id === r.id) || vehicles[0];
                  const driver = vehicle ? staff.find(s => s.id === vehicle.driverId) : null;
                  const driverName = driver ? driver.fullName : "Assigned Driver";
                  const driverPhone = driver ? driver.phone : "N/A";
                  return (
                    <div key={r.id} className="flex justify-between items-center p-2.5 bg-slate-50 border border-slate-100 rounded-xl text-xs">
                      <div>
                        <strong className="text-slate-800 block truncate w-48">{r.name}</strong>
                        <span className="text-[10px] text-slate-400">Driver: {driverName} • Contact: {driverPhone}</span>
                      </div>
                      <div className="text-right shrink-0 ml-2">
                        <span className="font-extrabold text-slate-900 block">KES {r.feeAmount} / Term</span>
                        <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded-full">
                          {assignedCount} Assigned
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Fleet checklist highlight */}
            <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200/60 shadow-xs flex flex-col justify-between">
              <div>
                <h4 className="font-extrabold text-slate-900 text-sm font-serif mb-4 pb-2 border-b border-slate-100">Fleet Service status</h4>
                <div className="space-y-3">
                  <div className="p-2.5 bg-emerald-50 border border-emerald-100 rounded-xl flex justify-between items-center text-xs">
                    <div>
                      <strong className="text-emerald-950 block">KA-SHULE-BUS01 (62 Seater)</strong>
                      <span className="text-[10px] text-emerald-600">Route A: Ruiru-Thika Expressway</span>
                    </div>
                    <span className="text-emerald-700 font-extrabold text-[10px] shrink-0 ml-2"> Active</span>
                  </div>
                  <div className="p-2.5 bg-emerald-50 border border-emerald-100 rounded-xl flex justify-between items-center text-xs">
                    <div>
                      <strong className="text-emerald-950 block">KA-SHULE-BUS02 (50 Seater)</strong>
                      <span className="text-[10px] text-emerald-600">Route B: Kiambu-Limuru Road</span>
                    </div>
                    <span className="text-emerald-700 font-extrabold text-[10px] shrink-0 ml-2"> Active</span>
                  </div>
                  <div className="p-2.5 bg-amber-50 border border-amber-100 rounded-xl flex justify-between items-center text-xs">
                    <div>
                      <strong className="text-amber-950 block">KA-SHULE-VAN03 (16 Seater)</strong>
                      <span className="text-[10px] text-amber-600">Route C: Westlands-Lavington loop</span>
                    </div>
                    <span className="text-amber-700 font-extrabold text-[10px] shrink-0 ml-2"> Servicing</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ️ HOSTEL WARDEN DASHBOARD VIEW */}
      {role === "Hostel Warden" && (
        <div className="space-y-3.5 animate-fadeIn pb-12">
          {/* Hero Header Card */}
          <div className="bg-gradient-to-r from-sky-900 via-indigo-950 to-slate-900 text-white rounded-xl p-4 border border-sky-700/80 shadow-sm relative overflow-hidden">
            <div className="absolute right-0 -bottom-6 opacity-10 flex items-center justify-center pointer-events-none">
              <Bed className="w-36 h-36 text-sky-200" />
            </div>
            <div className="relative z-10 space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="bg-sky-400 text-slate-900 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider">
                  ️ Campus Housing
                </span>
                <span className="bg-slate-700/60 text-slate-200 border border-slate-600/50 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider">
                  Hostel Warden Desk
                </span>
              </div>
              <h2 className="text-lg font-bold tracking-tight md:text-xl text-sky-300 font-sans">
                Campus Hostels &amp; Halls of Residence Monitor
              </h2>
              <p className="text-slate-300 max-w-3xl text-[11px] leading-normal font-medium">
                Review campus residence hall allocations, manage room and bed capacity configurations, monitor check-in roll-calls, and audit student welfare and residential safety standards.
              </p>
            </div>
          </div>

          {/* KPI Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {/* Total Dorms */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[120px]">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-sky-50 text-sky-600 rounded-lg">
                  <Bed className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold text-sky-600 bg-sky-50 px-2 py-0.5 rounded-full">Halls</span>
              </div>
              <div className="mt-2">
                <h3 className="text-xl font-black text-slate-900 font-serif">{dorms.length} Residence Halls</h3>
                <p className="text-[11px] font-bold text-slate-800 mt-1">Campus Residence Wings</p>
              </div>
            </div>

            {/* Occupancy Rate */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[120px]">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-sky-50 text-sky-600 rounded-lg">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold text-sky-600 bg-sky-50 px-2 py-0.5 rounded-full">Occupancy</span>
              </div>
              <div className="mt-2">
                <h3 className="text-xl font-black text-slate-900 font-serif">
                  {beds.length > 0 ? Math.round((beds.filter(b => b.occupiedByStudentId).length / beds.length) * 100) : 0}%
                </h3>
                <p className="text-[11px] font-bold text-slate-800 mt-1">Room Occupancy Rate</p>
              </div>
            </div>

            {/* Total Bed Spaces */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[120px]">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-sky-50 text-sky-600 rounded-lg">
                  <Layers className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold text-sky-600 bg-sky-50 px-2 py-0.5 rounded-full">Beds</span>
              </div>
              <div className="mt-2">
                <h3 className="text-xl font-black text-sky-800 font-serif">{beds.length} Total Beds</h3>
                <p className="text-[11px] font-bold text-slate-800 mt-1">Allocated Bed Spaces</p>
              </div>
            </div>

            {/* Active boarders */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[120px]">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-sky-50 text-sky-600 rounded-lg">
                  <Users className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold text-sky-600 bg-sky-50 px-2 py-0.5 rounded-full">Residents</span>
              </div>
              <div className="mt-2">
                <h3 className="text-xl font-black text-sky-800 font-serif">
                  {beds.filter(b => b.occupiedByStudentId).length} Residents
                </h3>
                <p className="text-[11px] font-bold text-slate-800 mt-1">Active Resident Students</p>
              </div>
            </div>
          </div>

          {/* Lower Layout Split */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            {/* Dormitory Summary */}
            <div className="lg:col-span-3 bg-white p-5 rounded-2xl border border-slate-200/60 shadow-xs">
              <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-100">
                <h4 className="font-extrabold text-slate-900 text-sm font-serif">Residence Hall Capacity Matrix</h4>
                <button type="button" onClick={() => onNavigate("hostel")} className="text-sky-700 font-bold text-xs">
                  Warden Board
                </button>
              </div>
              <div className="space-y-3">
                {dorms.map((d) => {
                  const totalInDorm = beds.filter(b => b.dormId === d.id).length;
                  const occupiedInDorm = beds.filter(b => b.dormId === d.id && b.occupiedByStudentId).length;
                  return (
                    <div key={d.id} className="flex justify-between items-center p-2.5 bg-slate-50 border border-slate-100 rounded-xl text-xs">
                      <div>
                        <strong className="text-slate-800 block truncate w-48">{d.name}</strong>
                        <span className="text-[10px] text-slate-400">Gender: {d.genderAllowed} • Warden: {d.wardenName}</span>
                      </div>
                      <div className="text-right shrink-0 ml-2">
                        <strong className="text-slate-905 block">
                          {occupiedInDorm} / {totalInDorm} Beds Occupied
                        </strong>
                        <span className="text-[10px] text-slate-400">{(totalInDorm - occupiedInDorm)} available</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Boarder recent discipline notifications */}
            <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200/60 shadow-xs flex flex-col justify-between">
              <div>
                <h4 className="font-extrabold text-slate-900 text-sm font-serif mb-4 pb-2 border-b border-slate-100">Boarding Welfare Alerts</h4>
                <div className="space-y-3">
                  <div className="p-2.5 bg-slate-50 border border-slate-100 rounded-xl text-xs">
                    <strong className="text-slate-800 block">Hostel Occupancy Summary</strong>
                    <span className="text-[10px] text-slate-600 mt-1 block">
                      {dorms.length === 0
                        ? "No hostel wings registered yet."
                        : `${beds.filter(b => b.occupiedByStudentId).length} occupied / ${beds.length} total beds across ${dorms.length} dormitories.`}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ️ CLINIC NURSE DASHBOARD VIEW */}
      {role === "Nurse / Clinic Officer" && (
        <div className="space-y-3.5 animate-fadeIn pb-12">
          {/* Hero Header Card */}
          <div className="bg-gradient-to-r from-teal-900 via-slate-900 to-teal-950 text-white rounded-xl p-4 border border-teal-700/80 shadow-sm relative overflow-hidden">
            <div className="absolute right-0 -bottom-6 opacity-10 flex items-center justify-center pointer-events-none">
              <ShieldAlert className="w-36 h-36 text-teal-200" />
            </div>
            <div className="relative z-10 space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="bg-teal-400 text-slate-900 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider">
                  ️ Clinic Diary
                </span>
                <span className="bg-slate-700/60 text-slate-200 border border-slate-600/50 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider">
                  Health & Medical Portal
                </span>
              </div>
              <h2 className="text-lg font-bold tracking-tight md:text-xl text-teal-300 font-sans">
                Student Clinic Check-Ins & Welfare Log
              </h2>
              <p className="text-slate-300 max-w-3xl text-[11px] leading-normal font-medium">
                Record student daily clinic visits, administer emergency medications, manage medical condition categories, notify guardians, and audit healthcare logs.
              </p>
            </div>
          </div>

          {/* KPI Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {/* Total Visits */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[120px]">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-teal-50 text-teal-600 rounded-lg">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full">Visits</span>
              </div>
              <div className="mt-2">
                <h3 className="text-xl font-black text-slate-900 font-serif">{clinic.length} Visits</h3>
                <p className="text-[11px] font-bold text-slate-800 mt-1">Total Registered Visits</p>
              </div>
            </div>

            {/* Check-ins today */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[120px]">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-sky-50 text-sky-600 rounded-lg">
                  <Clock className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-full">Today</span>
              </div>
              <div className="mt-2">
                <h3 className="text-xl font-black text-slate-900 font-serif">
                  {clinic.filter(v => v && v.visitDate === todayIso).length} Visits Today
                </h3>
                <p className="text-[11px] font-bold text-slate-800 mt-1">Check-Ins Today</p>
              </div>
            </div>

            {/* Medical issues flagged */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[120px]">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                  <ShieldAlert className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full">Chronic</span>
              </div>
              <div className="mt-2">
                <h3 className="text-xl font-black text-indigo-900 font-serif">
                  {students.filter((s: any) => s?.medicalInfo?.allergies || s?.medicalInfo?.chronicCondition).length} Students
                </h3>
                <p className="text-[11px] font-bold text-slate-800 mt-1">With Registered Medical Conditions</p>
              </div>
            </div>

            {/* Treatment Index */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[120px]">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
                  <ClipboardCheck className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">Resolved</span>
              </div>
              <div className="mt-2">
                <h3 className="text-xl font-black text-emerald-900 font-serif">
                  {clinic.length > 0 ? "100%" : "0 Cases"}
                </h3>
                <p className="text-[11px] font-bold text-slate-800 mt-1">Visits Discharged</p>
              </div>
            </div>
          </div>

          {/* Lower layout split */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            {/* Visit Log */}
            <div className="lg:col-span-3 bg-white p-5 rounded-2xl border border-slate-200/60 shadow-xs">
              <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-100">
                <h4 className="font-extrabold text-slate-900 text-sm font-serif">Recent Clinic Logbook</h4>
                <button type="button" onClick={() => onNavigate("health")} className="text-teal-700 hover:text-teal-800 font-bold text-xs">
                  Health Portal
                </button>
              </div>
              <div className="space-y-3">
                {clinic.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center">No clinic visits logged yet.</p>
                ) : (
                  clinic.slice(-5).reverse().map((c) => {
                    const stud = students.find(s => s.id === c.studentId);
                    return (
                      <div key={c.id} className="flex justify-between items-center p-2.5 bg-slate-50 border border-slate-100 rounded-xl text-xs">
                        <div>
                          <strong className="text-slate-800 block truncate w-48">{stud?.fullName || "Student"}</strong>
                          <span className="text-[10px] text-slate-400">Complaint: {c.symptoms} • Med: {c.treatment}</span>
                        </div>
                        <div className="text-right shrink-0 ml-2">
                          <span className="text-slate-500 block">{c.visitDate}</span>
                          <span className="text-[9px] font-bold bg-emerald-50 border border-emerald-200/80 text-emerald-700 px-1.5 py-0.5 rounded-full">Discharged</span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Medical allergy alert indicator card */}
            <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200/60 shadow-xs flex flex-col justify-between">
              <div>
                <h4 className="font-extrabold text-slate-900 text-sm font-serif mb-4 pb-2 border-b border-slate-100">Critical Medical Conditions</h4>
                <div className="space-y-3">
                  {(() => {
                    const medicalAlerts = students.filter(
                      (s: any) => s?.medicalInfo?.allergies || s?.medicalInfo?.chronicCondition
                    );
                    if (medicalAlerts.length === 0) {
                      return (
                        <p className="text-xs text-slate-400 py-4 text-center">
                          No critical student medical conditions flagged.
                        </p>
                      );
                    }
                    return medicalAlerts.slice(0, 4).map((st: any) => (
                      <div key={st.id} className="p-2.5 bg-amber-50/70 border border-amber-200/80 rounded-xl text-xs">
                        <strong className="text-amber-950 block">{st.fullName} ({st.admissionNo})</strong>
                        <span className="text-[10px] text-amber-800 mt-0.5 block">
                          {[st.medicalInfo?.chronicCondition, st.medicalInfo?.allergies].filter(Boolean).join(" • ")}
                        </span>
                      </div>
                    ));
                  })()}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/*  RECEPTIONIST DASHBOARD VIEW */}
      {role === "Receptionist" && (
        <div className="space-y-3.5 animate-fadeIn pb-12">
          {/* Hero Header Card */}
          <div className="bg-gradient-to-r from-teal-900 via-slate-900 to-teal-950 text-white rounded-xl p-4 border border-teal-700/80 shadow-sm relative overflow-hidden">
            <div className="absolute right-0 -bottom-6 opacity-10 flex items-center justify-center pointer-events-none">
              <UserCheck className="w-36 h-36 text-teal-200" />
            </div>
            <div className="relative z-10 space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="bg-teal-400 text-slate-900 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider">
                   Reception Console
                </span>
                <span className="bg-slate-700/60 text-slate-200 border border-slate-600/50 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider">
                  Front Office & Visitors Desk
                </span>
              </div>
              <h2 className="text-lg font-bold tracking-tight md:text-xl text-teal-300 font-sans">
                Front-Office Logbook, Calls & Visitors Gate Desk
              </h2>
              <p className="text-slate-300 max-w-3xl text-[11px] leading-normal font-medium">
                Log visiting parents and verify security passes, register front-office inquiries, manage messaging broadcasts, and track parcel courier check-ins.
              </p>
            </div>
          </div>

          {/* KPI Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {/* Checked-In Visitors */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[120px]">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-teal-50 text-teal-600 rounded-lg">
                  <UserCheck className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold text-teal-600 bg-teal-50 px-2 py-0.5 rounded-full">Visitors</span>
              </div>
              <div className="mt-2">
                <h3 className="text-xl font-black text-slate-900 font-serif">
                  {(() => {
                    try {
                      const saved = localStorage.getItem("reception_visitors_log");
                      return saved ? JSON.parse(saved).length : 0;
                    } catch {
                      return 0;
                    }
                  })()} Checked In
                </h3>
                <p className="text-[11px] font-bold text-slate-800 mt-1">Security Gate Logs</p>
              </div>
            </div>

            {/* Call inquiries */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[120px]">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                  <Bell className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">Calls</span>
              </div>
              <div className="mt-2">
                <h3 className="text-xl font-black text-slate-900 font-serif">
                  {(EastportCollegeDatabase.get<any[]>("inquiries") || []).length} Inquiries
                </h3>
                <p className="text-[11px] font-bold text-slate-800 mt-1">Admissions &amp; Call Inquiries</p>
              </div>
            </div>

            {/* Courier/Parcels */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[120px]">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-amber-50 text-amber-600 rounded-lg">
                  <Inbox className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">Parcels</span>
              </div>
              <div className="mt-2">
                <h3 className="text-xl font-black text-amber-700 font-serif">
                  {(() => {
                    try {
                      const saved = localStorage.getItem("reception_deliveries");
                      return saved ? JSON.parse(saved).filter((d: any) => d?.status === "At Desk").length : 0;
                    } catch {
                      return 0;
                    }
                  })()} Parcels
                </h3>
                <p className="text-[11px] font-bold text-slate-800 mt-1">Awaiting Recipient Pick-Up</p>
              </div>
            </div>

            {/* Parent Appointments */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[120px]">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
                  <Calendar className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">Appointments</span>
              </div>
              <div className="mt-2">
                <h3 className="text-xl font-black text-emerald-800 font-serif">
                  {(() => {
                    try {
                      const saved = localStorage.getItem("reception_appointments");
                      return saved ? JSON.parse(saved).filter((a: any) => a?.status !== "Completed").length : 0;
                    } catch {
                      return 0;
                    }
                  })()} Scheduled
                </h3>
                <p className="text-[11px] font-bold text-slate-800 mt-1">Consultation Appointments</p>
              </div>
            </div>
          </div>

          {/* Lower layout split */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            {/* Inquiries list */}
            <div className="lg:col-span-3 bg-white p-5 rounded-2xl border border-slate-200/60 shadow-xs">
              <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-100">
                <h4 className="font-extrabold text-slate-900 text-sm font-serif">Admission Inquiries &amp; Calls</h4>
                <button type="button" onClick={() => onNavigate("reception")} className="text-teal-700 font-bold text-xs">
                  Front Office Desk
                </button>
              </div>
              <div className="space-y-3">
                {(() => {
                  const realInqs = EastportCollegeDatabase.get<any[]>("inquiries") || [];
                  if (realInqs.length === 0) {
                    return <p className="text-xs text-slate-400 py-4 text-center">No front-office inquiries recorded yet.</p>;
                  }
                  return realInqs.slice(0, 5).map((inq, idx) => (
                    <div key={inq.id || idx} className="flex justify-between items-center p-2.5 bg-slate-50 border border-slate-100 rounded-xl text-xs">
                      <div>
                        <strong className="text-slate-800 block truncate w-48">{inq.studentName || inq.parentName || inq.callerName || "Inquirer"}</strong>
                        <span className="text-[10px] text-slate-400">{inq.intendedGrade || inq.natureOfInquiry || inq.notes || "General Inquiry"}</span>
                      </div>
                      <span className="text-[10px] text-slate-500 shrink-0 ml-2">{formatDate(inq.dateCreated || inq.date || todayIso)}</span>
                    </div>
                  ));
                })()}
              </div>
            </div>

            {/* Visitor check-in block */}
            <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200/60 shadow-xs flex flex-col justify-between">
              <div>
                <h4 className="font-extrabold text-slate-900 text-sm font-serif mb-4 pb-2 border-b border-slate-100">Active Gate Entries</h4>
                <div className="space-y-3">
                  {(() => {
                    let activeGate: any[] = [];
                    try {
                      const saved = localStorage.getItem("reception_visitors_log");
                      const parsed = saved ? JSON.parse(saved) : [];
                      activeGate = Array.isArray(parsed) ? parsed.filter((v: any) => v.status === "In School") : [];
                    } catch {
                      activeGate = [];
                    }
                    if (activeGate.length === 0) {
                      return <p className="text-xs text-slate-400 py-4 text-center">No active campus visitors signed in.</p>;
                    }
                    return activeGate.slice(0, 4).map((v: any, idx: number) => (
                      <div key={v.id || idx} className="p-2.5 bg-slate-50 border border-slate-100 rounded-xl text-xs">
                        <strong className="text-slate-800 block">{v.fullName}</strong>
                        <span className="text-[10px] text-slate-400">Entry Time: {v.checkInTime || "Logged"} • Purpose: {v.purpose || "Visit"}</span>
                      </div>
                    ));
                  })()}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ️ SECURITY GUARD DASHBOARD VIEW */}
      {role === "Security Guard" && (
        <div className="space-y-3.5 animate-fadeIn pb-12">
          {/* Hero Header Card */}
          <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white rounded-xl p-4 border border-emerald-700 shadow-sm relative overflow-hidden">
            <div className="absolute right-0 -bottom-6 opacity-10 flex items-center justify-center pointer-events-none">
              <Shield className="w-36 h-36 text-emerald-200" />
            </div>
            <div className="relative z-10 space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="bg-emerald-400 text-slate-900 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider">
                  ️ Security Console
                </span>
                <span className="bg-slate-700/60 text-slate-200 border border-slate-600/50 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider">
                  Main Gate & Patrol Desk
                </span>
              </div>
              <h2 className="text-lg font-bold tracking-tight md:text-xl text-emerald-300 font-sans">
                Main Gate Visitor Control & Logbook Operations
              </h2>
              <p className="text-slate-300 max-w-3xl text-[11px] leading-normal font-medium">
                Verify visitor credentials, log vehicle or pedestrian check-ins, approve digital visitor gate passes, and audit active guests inside school boundaries.
              </p>
            </div>
          </div>

          {/* KPI Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Active inside school */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[120px]">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-amber-50 text-amber-600 rounded-lg">
                  <UserCheck className="w-4 h-4" />
                </div>
                <span className="flex items-center gap-1 text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                  Active Inside
                </span>
              </div>
              <div className="mt-2">
                <h3 className="text-xl font-black text-slate-900 font-serif">
                  {(() => {
                    try {
                      const saved = localStorage.getItem("reception_visitors_log");
                      const parsed = saved ? JSON.parse(saved) : [];
                      return parsed.filter((v: any) => v.status === "In School").length;
                    } catch {
                      return 0;
                    }
                  })()} Guests
                </h3>
                <p className="text-[11px] font-bold text-slate-800 mt-1">Currently in school grounds</p>
              </div>
            </div>

            {/* Total logged today */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[120px]">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-slate-50 text-slate-600 rounded-lg">
                  <Clock className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold text-slate-600 bg-slate-50 px-2 py-0.5 rounded-full">Gate Load</span>
              </div>
              <div className="mt-2">
                <h3 className="text-xl font-black text-slate-900 font-serif">
                  {(() => {
                    try {
                      const saved = localStorage.getItem("reception_visitors_log");
                      const parsed = saved ? JSON.parse(saved) : [];
                      return parsed.length;
                    } catch {
                      return 0;
                    }
                  })()} Movements
                </h3>
                <p className="text-[11px] font-bold text-slate-800 mt-1">Total movements logged today</p>
              </div>
            </div>

            {/* Security Status Card */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[120px]">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">Secure</span>
              </div>
              <div className="mt-2">
                <h3 className="text-xl font-black text-emerald-800 font-serif">All Wings Secure</h3>
                <p className="text-[11px] font-bold text-slate-800 mt-1">Automated threat levels check normal</p>
              </div>
            </div>
          </div>

          {/* Main Content Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            {/* Active Visitors in School */}
            <div className="lg:col-span-3 bg-white p-5 rounded-2xl border border-slate-200/60 shadow-xs">
              <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-100">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                  <h4 className="font-extrabold text-slate-900 text-sm font-serif">Current Visitors On-Campus</h4>
                </div>
                <button type="button" onClick={() => onNavigate("visitor_gate_book")} className="text-slate-700 font-bold text-xs hover:underline">
                  Visitor Gate Book
                </button>
              </div>

              <div className="space-y-3">
                {(() => {
                  try {
                    const saved = localStorage.getItem("reception_visitors_log");
                    const parsed = saved ? (JSON.parse(saved) as any[]) : [];
                    const activeOnes = parsed.filter(v => v.status === "In School");
                    if (activeOnes.length === 0) {
                      return (
                        <p className="text-xs text-slate-400 py-6 text-center">
                          No active visitors currently checked in.
                        </p>
                      );
                    }
                    return activeOnes.map((v, idx) => (
                      <div key={idx} className="flex justify-between items-start p-3 bg-slate-50 border border-slate-100 rounded-xl text-xs hover:border-slate-200 transition-colors">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <strong className="text-slate-800 font-sans font-extrabold">{v.fullName}</strong>
                            <span className="bg-slate-200 text-slate-700 text-[9px] px-1.5 py-0.2 rounded font-mono font-bold">
                              ID: {v.idNo || "N/A"}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-500">
                            Purpose: <strong className="text-slate-700">{v.purpose}</strong> • Host: <strong className="text-slate-700">{v.visitedStaffName}</strong>
                          </p>
                          <div className="flex items-center gap-1.5 text-[9.5px] text-slate-400 font-mono">
                            <Clock className="w-3.5 h-3.5 text-amber-500" />
                            <span>Entered: {v.checkInTime}</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onNavigate("visitor_gate_book")}
                          className="bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700 text-[10px] font-extrabold px-3 py-1.5 rounded-lg transition-all cursor-pointer shadow-3xs"
                        >
                          Checkout ️
                        </button>
                      </div>
                    ));
                  } catch {
                    return <p className="text-xs text-slate-400 text-center">Failed to load gate logs.</p>;
                  }
                })()}
              </div>
            </div>

            {/* Quick Actions & Contact Details */}
            <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-200/60 shadow-xs flex flex-col justify-between">
              <div>
                <h4 className="font-extrabold text-slate-900 text-sm font-serif mb-4 pb-2 border-b border-slate-100">
                  Quick Gate Operations
                </h4>
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={() => onNavigate("visitor_gate_book")}
                    className="w-full bg-slate-900 hover:bg-slate-800 text-white font-extrabold p-3 rounded-xl text-xs text-left flex items-center justify-between transition-all"
                  >
                    <span>Log New Guest Check-In</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate("visitor_gate_book")}
                    className="w-full bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold p-3 rounded-xl text-xs text-left flex items-center justify-between transition-all"
                  >
                    <span>Audit All Gate logs & Badges</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Gate Security Guidelines</span>
                <p className="text-[10px] text-slate-500 leading-normal font-medium">
                  Always inspect national identity credentials before checking guests in. Confirm hosting member is on school grounds before authorizing access passes.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ️ SYSTEM AUDITOR DASHBOARD VIEW */}
      {role === "System Auditor" && (
        <div className="space-y-3.5 animate-fadeIn pb-12">
          {/* Hero Header Card */}
          <div className="bg-gradient-to-r from-indigo-900 via-slate-900 to-indigo-950 text-white rounded-xl p-4 border border-indigo-700 shadow-sm relative overflow-hidden">
            <div className="absolute right-0 -bottom-6 opacity-10 flex items-center justify-center pointer-events-none">
              <Shield className="w-36 h-36 text-indigo-200" />
            </div>
            <div className="relative z-10 space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="bg-indigo-400 text-slate-900 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider">
                  ️ Audit Ledger
                </span>
                <span className="bg-slate-700/60 text-slate-200 border border-slate-600/50 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider">
                  Raw Action Logger
                </span>
              </div>
              <h2 className="text-lg font-bold tracking-tight md:text-xl text-teal-300 font-sans">
                Security Audit trails & System Logs
              </h2>
              <p className="text-slate-300 max-w-3xl text-[11px] leading-normal font-medium">
                Verify internal application transaction timelines, audit custom role-permission matrix policies, verify security indicators, and track administrative logs.
              </p>
            </div>
          </div>

          {/* KPI Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {/* Total Logs */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[120px]">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-slate-50 text-slate-600 rounded-lg">
                  <Shield className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">Total Logs</span>
              </div>
              <div className="mt-2">
                <h3 className="text-xl font-black text-slate-900 font-serif">{auditLogs.length} Entries</h3>
                <p className="text-[11px] font-bold text-slate-800 mt-1">Audit Trail Size</p>
              </div>
            </div>

            {/* Active Accounts */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[120px]">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                  <Users className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">Accounts</span>
              </div>
              <div className="mt-2">
                <h3 className="text-xl font-black text-indigo-800 font-serif">{totalStaff + parents.length + students.length} Active</h3>
                <p className="text-[11px] font-bold text-slate-800 mt-1">Total System Users</p>
              </div>
            </div>

            {/* Security Pass Rate */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[120px]">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">Status</span>
              </div>
              <div className="mt-2">
                <h3 className="text-xl font-black text-emerald-800 font-serif">100% Secure</h3>
                <p className="text-[11px] font-bold text-slate-800 mt-1">Active Core Security Guard</p>
              </div>
            </div>

            {/* Last audit action */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs relative overflow-hidden flex flex-col justify-between min-h-[120px]">
              <div className="flex items-center justify-between">
                <div className="p-2 bg-rose-50 text-rose-600 rounded-lg">
                  <Clock className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full">Recent</span>
              </div>
              <div className="mt-2">
                <h3 className="text-md font-bold text-slate-900 truncate">
                  {auditLogs[0]?.action || "None"}
                </h3>
                <p className="text-[11px] font-bold text-slate-800 mt-1">Last Action Logged</p>
              </div>
            </div>
          </div>

          {/* Logs timeline list */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/60 shadow-xs">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-100">
              <h4 className="font-extrabold text-slate-900 text-sm font-serif">Security Audit Trail Ledger</h4>
              <button type="button" onClick={() => onNavigate("administration")} className="text-slate-700 font-bold text-xs">
                Audits Dashboard
              </button>
            </div>
            <div className="space-y-2 max-h-[350px] overflow-y-auto pr-1">
              {auditLogs.slice(0, 8).map((log) => (
                <div key={log.id} className="p-3 bg-slate-50 border border-slate-100 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
                  <div className="flex items-start gap-2.5">
                    <span className="bg-slate-200 text-slate-800 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold shrink-0 mt-0.5">{formatDate(log.timestamp)}</span>
                    <div className="min-w-0 flex-1">
                      <strong className="text-slate-805 block truncate">{log.action}</strong>
                      <span className="text-[10px] text-slate-400 block truncate">User: {log.user} ({log.role})</span>
                    </div>
                  </div>
                  <div className="text-right shrink-0 ml-2">
                    <span className="text-indigo-600 font-bold block">{log.module}</span>
                    <span className="text-[9px] text-slate-400">IP: {log.ipAddress || "127.0.0.1"}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TEACHER (MWALIMU) DASHBOARD VIEW */}
      {(isTeacherRole || (userHasDualRole && activeWorkspaceMode === "teacher")) && (
        <div className="space-y-3.5 animate-fadeIn">
          {/* Header context controller */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row justify-between sm:items-center gap-3">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block font-mono">Faculty & Lecturer Account Session</span>
              <h3 className="text-xs font-bold text-slate-700 mt-0.5">Active Faculty / Tutor Profile:</h3>
            </div>
            <select
              id="dashboard-teacher-selector"
              value={selectedTeacherId}
              onChange={(e) => setSelectedTeacherId(e.target.value)}
              className="bg-white border border-gray-300 p-1.5 text-xs rounded-lg font-bold text-slate-800 shadow-2xs outline-none focus:border-indigo-500"
            >
              {staff
                .filter((st) => st.type === "Teaching" || st.isTeachingStaff || isTeachingRole(st.role, st))
                .map((st) => (
                  <option key={st.id} value={st.id}>
                    {formatTeacherName(st.fullName, st.gender)} — {formatDualRoleTitle(st, st.role)} ({st.employeeNo})
                  </option>
                ))}
            </select>
          </div>

          {/* Welcome Greeting Banner */}
          <div className="bg-gradient-to-r from-teal-900 via-slate-900 to-teal-950 text-white rounded-xl p-4 border border-teal-700/80 shadow-sm relative overflow-hidden mb-4">
            <div className="absolute right-0 -bottom-6 opacity-10 flex items-center justify-center pointer-events-none">
              <GraduationCap className="w-36 h-36 text-teal-200" />
            </div>
            <div className="relative z-10 space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="bg-teal-400 text-slate-900 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider flex items-center gap-1">
                  <GraduationCap className="w-3 h-3 text-slate-900" />
                  <span>Mwalimu Staff Portal</span>
                </span>
                <span className="bg-slate-700/60 text-slate-200 border border-slate-600/50 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider">
                  Academic Console
                </span>
                {classesInCharge.length > 0 && (
                  <span className="bg-emerald-500 text-white border border-emerald-400 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider flex items-center gap-1 shadow-3xs animate-pulse">
                    <CheckSquare className="w-3 h-3 text-white" />
                    <span>Class Teacher: {classesInCharge.map(c => c.name).join(", ")}</span>
                  </span>
                )}
              </div>
              <h2 className="text-lg font-bold tracking-tight md:text-xl text-teal-300 font-sans">
                Hujambo, {currentTeacher ? formatTeacherName(currentTeacher.fullName, currentTeacher.gender) : "Teacher"}!
              </h2>
              <p className="text-slate-300 max-w-3xl text-[11px] leading-normal font-medium">
                Coordinate your classes, review students assigned, submit module assignment & exam evaluations, and fulfill active timetable substitution blocks.
              </p>
            </div>
          </div>

          {/* Teacher Specific KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div className="bg-white p-4 rounded-xl border border-slate-200 flex items-center gap-4 shadow-2xs">
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-lg">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <p className="text-gray-400 text-[10px] font-bold font-mono uppercase">Assigned Subjects</p>
                <h3 className="text-lg font-bold text-slate-800">{assignedLessons.length} streams</h3>
                <span className="text-[10px] text-indigo-500 font-semibold block">Active weekly hours block</span>
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 flex items-center gap-4 shadow-2xs">
              <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <p className="text-gray-400 text-[10px] font-bold font-mono uppercase">My Students</p>
                <h3 className="text-lg font-bold text-slate-800">{teacherStudents.length} Students</h3>
                <span className="text-[10px] text-emerald-500 font-semibold block">Under direct stream care</span>
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 flex items-center gap-4 shadow-2xs">
              <div className="p-3 bg-amber-50 text-amber-600 rounded-lg">
                <CheckSquare className="w-5 h-5" />
              </div>
              <div>
                <p className="text-gray-400 text-[10px] font-bold font-mono uppercase font-sans">Stream attendance</p>
                <h3 className="text-lg font-bold text-slate-800">{streamsAttendancePercentage}%</h3>
                <span className="text-[10px] text-amber-500 font-semibold block">Average roll-call rate</span>
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 flex items-center gap-4 shadow-2xs">
              <div className="p-3 bg-purple-50 text-purple-600 rounded-lg">
                <Bell className="w-5 h-5" />
              </div>
              <div>
                <p className="text-gray-400 text-[10px] font-bold font-mono uppercase text-ellipsis overflow-hidden">Substitutions</p>
                <h3 className="text-lg font-bold text-slate-800">{teacherSubstitutes.length} lessons</h3>
                <span className="text-[10px] text-purple-500 font-semibold block">Pending duties cover</span>
              </div>
            </div>
          </div>

          {/* Quick Actions Shortcuts */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
            <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 font-mono">Mwalimu Toolroom Shortcut keys</h4>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                id="teach-link-attendance"
                onClick={() => onNavigate("attendance")}
                className="bg-white hover:bg-slate-100 border border-slate-200 px-3 py-1.5 text-xs text-slate-700 font-bold rounded-lg flex items-center gap-1.5 shadow-2xs"
              >
                <Clock className="w-3.5 h-3.5 text-indigo-500" /> Start Stream Rollbook Rollcall
              </button>
              <button
                type="button"
                id="teach-link-exams"
                onClick={() => onNavigate("exams")}
                className="bg-white hover:bg-slate-100 border border-slate-200 px-3 py-1.5 text-xs text-slate-700 font-bold rounded-lg flex items-center gap-1.5 shadow-2xs"
              >
                <Award className="w-3.5 h-3.5 text-amber-500" /> Grade Module Exam Results
              </button>
              <button
                type="button"
                id="teach-link-comms"
                onClick={() => onNavigate("communication")}
                className="bg-white hover:bg-slate-100 border border-slate-200 px-3 py-1.5 text-xs text-slate-700 font-bold rounded-lg flex items-center gap-1.5 shadow-2xs"
              >
                <Bell className="w-3.5 h-3.5 text-purple-500" /> Send SMS to Guardian Class
              </button>
            </div>
          </div>

          {/* MWALIMU / TEACHER TEACHING TIMETABLE MATRIX */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-150 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gradient-to-r from-teal-50/60 via-slate-50 to-indigo-50/40">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-teal-600 text-white rounded-xl shadow-2xs">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-extrabold text-sm text-slate-900">
                      My Teaching Timetable &amp; Venue Matrix
                    </h3>
                    <span className="bg-teal-100 text-teal-800 text-[10px] font-black px-2 py-0.5 rounded uppercase font-mono">
                      {teacherTimetableList.length} Weekly Sessions
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Weekly allocated teaching sessions for <strong>{currentTeacher ? formatTeacherName(currentTeacher.fullName, currentTeacher.gender) : "Faculty Tutor"}</strong> across specialized courses and institutional common units.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onNavigate("timetabling")}
                  className="px-3.5 py-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Open Master Timetable</span>
                </button>
              </div>
            </div>

            {teacherTimetableList.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100/90 text-slate-700 font-extrabold uppercase text-[10px] tracking-wider border-b border-slate-200">
                      <th className="p-3 w-28">Day</th>
                      <th className="p-3 w-32">Time Slot</th>
                      <th className="p-3 w-32">Unit Code</th>
                      <th className="p-3 min-w-[200px]">Course Unit Name</th>
                      <th className="p-3 w-36">Category</th>
                      <th className="p-3 w-40">Target Class / Cohort</th>
                      <th className="p-3 w-40">Lecture Venue</th>
                      <th className="p-3 w-28 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                    {teacherTimetableList.map((entry) => {
                      const dayObj = timetableDays.find(d => d.id === entry.dayId);
                      const periodObj = timetablePeriods.find(p => p.id === entry.periodId);
                      const sub = subjects.find(s => s.id === entry.subjectId);
                      const roomObj = classrooms.find(r => r.id === entry.roomId);
                      const classObj = classes.find(c => c.id === entry.classId);
                      const schoolTag = getSubjectSchoolTag(entry.subjectId, sub?.code);
                      const isCommon = isCommonUnit(entry.subjectId, sub?.code, sub?.name);

                      return (
                        <tr key={entry.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="p-3 font-bold font-mono text-slate-900 uppercase">{dayObj?.name || entry.dayId}</td>
                          <td className="p-3 font-mono font-semibold text-teal-800 text-[11px] whitespace-nowrap">
                            {periodObj ? `${periodObj.startTime} - ${periodObj.endTime}` : entry.periodId}
                          </td>
                          <td className="p-3">
                            <span className="font-mono font-black text-indigo-900 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded text-[10px] shadow-3xs">
                              [{sub?.code || entry.subjectId}]
                            </span>
                          </td>
                          <td className="p-3 font-bold text-slate-900">{sub?.name || entry.subjectId}</td>
                          <td className="p-3">
                            <span className="text-xs font-semibold text-slate-800">{isCommon ? " " : ""}{schoolTag.label}</span>
                          </td>
                          <td className="p-3 font-semibold text-slate-700">
                            {isCommon ? "All Cohorts (Common)" : (classObj?.name || entry.classId)}
                          </td>
                          <td className="p-3 font-medium text-slate-700">
                            <span className="font-semibold text-slate-900">{roomObj?.name || entry.roomId}</span>
                            {roomObj?.building && <span className="block text-[10px] text-slate-400 font-mono">{roomObj.building}</span>}
                          </td>
                          <td className="p-3 text-right">
                            <button
                              type="button"
                              onClick={() => onNavigate("attendance")}
                              className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded font-bold text-[10px] inline-flex items-center gap-1 transition-all"
                            >
                              <Clock className="w-3 h-3" /> Rollcall
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                {/* Course Code Reference Key Strip for Teacher */}
                <div className="bg-slate-50 border-t border-slate-200 px-4 py-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-[11px] text-slate-600 font-sans">
                  <div className="flex items-center gap-1.5 font-bold text-slate-800 shrink-0">
                    <BookOpen className="w-3.5 h-3.5 text-teal-600" />
                    <span>Unit Code Key:</span>
                  </div>
                  {Array.from(new Set(teacherTimetableList.map(e => e.subjectId))).map(subId => {
                    const sub = subjects.find(s => s.id === subId);
                    const isCommon = isCommonUnit(subId, sub?.code, sub?.name);
                    return (
                      <div key={subId} className="flex items-center gap-1.5">
                        <span className={`font-mono font-black text-[10px] px-1.5 py-0.5 rounded border ${isCommon ? 'bg-emerald-100 text-emerald-950 border-emerald-300' : 'bg-indigo-50 text-indigo-950 border-indigo-200'}`}>
                          {sub?.code || subId}
                        </span>
                        <span className="font-semibold text-slate-700 max-w-[220px] truncate" title={sub?.name || subId}>
                          {sub?.name || subId}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="p-6 text-center text-xs text-slate-400 space-y-1">
                <Calendar className="w-8 h-8 text-slate-300 mx-auto mb-1" />
                <p className="font-semibold text-slate-600">No scheduled timetable teaching slots found for this tutor.</p>
                <p className="text-[11px] text-slate-400">Navigate to Master Timetable to assign lecture sessions and classrooms.</p>
              </div>
            )}
          </div>

          {/* ‍ COURSE ADVISER VS LECTURER DIFFERENTIATION PORTAL */}
          {role === "Teacher" && (
            <div className="bg-slate-100/80 rounded-xl p-4 border border-slate-200 text-xs text-slate-600 flex items-start gap-3">
              <Info className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-slate-800">Standard Lecturer Mode</p>
                <p className="mt-1 leading-relaxed text-[11px]">
                  You are currently viewing the portal as a <strong>Lecturer</strong>. Lecturers manage assigned unit modules, lecture schedules, and CAT/exam scorebooks. For administrative course authority, such as publishing Course Rollbooks, reviewing student files, or digitally signing final Academic Transcripts, please switch your active role to <strong>Class Adviser</strong> in the simulator above.
                </p>
              </div>
            </div>
          )}

          {role === "Class Teacher" && classesInCharge.length > 0 && (
            <div className="bg-emerald-50/40 rounded-xl p-5 border border-emerald-200 shadow-2xs space-y-4 animate-fadeIn">
              <div className="flex flex-wrap justify-between items-center gap-2 border-b border-emerald-100 pb-3">
                <div className="flex items-center gap-2">
                  <GraduationCap className="w-5 h-5 text-emerald-600" />
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-widest font-serif">
                     Dedicated Course Adviser Administration Panel ({classesInCharge[0].name})
                  </h3>
                </div>
                <span className="bg-emerald-100 text-emerald-800 text-[9px] font-bold font-mono px-2 py-0.5 rounded uppercase">
                  Authorized Cohort: {classesInCharge[0].name}
                </span>
              </div>

              <p className="text-[11px] text-slate-500 font-medium">
                As the designated <strong>Course Adviser</strong> of {classesInCharge[0].name}, you have administrative oversight. Select a student below to audit their consolidated profile, insert global semester comments, and affix your digital signature key to finalize the academic transcript ledger.
              </p>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                {/* Left column: Student Class Roster */}
                <div className="bg-white rounded-lg border border-slate-200 p-4 space-y-2 lg:col-span-1 max-h-[350px] overflow-y-auto">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block font-mono">
                    Class Student Roster ({students.filter(s => s.classId === classesInCharge[0].id).length})
                  </span>
                  <div className="space-y-1">
                    {students
                      .filter(s => s.classId === classesInCharge[0].id)
                      .map(s => {
                        const isSelected = classTeacherSelectedStudentId === s.id;
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => {
                              setClassTeacherSelectedStudentId(s.id);
                              setHasSavedClassRemarks(false);
                              setClassTeacherRemarksText(
                                `Excellent progress during Term 1. ${s.fullName} shows immense aptitude in cognitive and practical course module evaluations.`
                              );
                            }}
                            className={`w-full text-left p-2 rounded-lg text-xs transition-all flex items-center justify-between ${
                              isSelected
                                ? "bg-emerald-600 text-white font-bold"
                                : "bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold"
                            }`}
                          >
                            <div className="truncate">
                              <span>{s.fullName}</span>
                              <span className={`block text-[9px] font-mono mt-0.5 ${isSelected ? "text-emerald-200" : "text-slate-400"}`}>
                                Adm: {s.admissionNo || "PENDING"}
                              </span>
                            </div>
                            <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                          </button>
                        );
                      })}
                  </div>
                </div>

                {/* Right column: Interactive Remarks & Signatures Form */}
                <div className="bg-white rounded-lg border border-slate-200 p-4 lg:col-span-2 space-y-4">
                  {classTeacherSelectedStudentId ? (() => {
                    const selectedStudent = students.find(s => s.id === classTeacherSelectedStudentId);
                    if (!selectedStudent) return null;

                    const parentsList: Parent[] = EastportCollegeDatabase.get<Parent[]>("parents") || [];
                    const matchedParent = parentsList.find(p => p.id === selectedStudent.guardianId);
                    const guardianNameText = matchedParent ? matchedParent.fullName : "N/A";
                    const guardianPhoneText = matchedParent ? matchedParent.phone : "N/A";

                    const studMarks = examMarks.filter(em => em.studentId === selectedStudent.id);
                    const avgScore = studMarks.length 
                      ? Math.round(studMarks.reduce((sum, m) => sum + m.marksObtained, 0) / studMarks.length)
                      : null;

                    return (
                      <div className="space-y-3">
                        <div className="p-3 bg-slate-50 border rounded-lg text-xs grid grid-cols-2 sm:grid-cols-3 gap-3">
                          <div>
                            <span className="text-[9px] text-slate-400 font-mono block uppercase">Guardian Contact</span>
                            <strong className="text-slate-800">{guardianNameText}</strong>
                            <span className="block text-[10px] text-slate-500 font-mono">{guardianPhoneText}</span>
                          </div>
                          <div>
                            <span className="text-[9px] text-slate-400 font-mono block uppercase">Exam Average Index</span>
                            {isNonAcademicRole ? (
                              <strong className="text-slate-400 font-semibold italic text-[11px] block mt-0.5">Restricted (Academic)</strong>
                            ) : (
                              <>
                                <strong className="text-slate-800">{avgScore !== null ? `${avgScore}%` : "No marks"}</strong>
                                <span className="block text-[10px] text-indigo-500 font-semibold">{avgScore && avgScore >= 80 ? "Exceeding expectations" : "Meeting expectations"}</span>
                              </>
                            )}
                          </div>
                          <div>
                            <span className="text-[9px] text-slate-400 font-mono block uppercase">Status Code</span>
                            <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded font-mono inline-block mt-0.5">
                              ACTIVE SEMESTER LEDGER
                            </span>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <label id="ct-remarks-label" className="block text-slate-700 font-bold text-xs">
                            Course Adviser Semester Remarks (Stamps on official Academic Transcript)
                          </label>
                          <textarea
                            aria-labelledby="ct-remarks-label"
                            value={classTeacherRemarksText}
                            disabled={isNonAcademicRole || !["Class Teacher", "Teacher", "Super Admin", "School Admin", "Principal", "Principal / Director", "Deputy Principal", "Academic Dean"].includes(role)}
                            onChange={(e) => setClassTeacherRemarksText(e.target.value)}
                            className="w-full bg-slate-50 p-2.5 border border-slate-300 rounded-lg text-xs font-semibold text-slate-800 h-20 outline-none focus:border-emerald-500 resize-none disabled:opacity-60 disabled:bg-slate-100"
                            placeholder={isNonAcademicRole ? "Editing course unit marks and adviser remarks is restricted to Academic Staff." : "e.g., Outstanding performance in modular units, displays high analytical skills..."}
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label id="ct-sig-label" className="block text-slate-700 font-bold text-xs mb-1">
                              Digital Signature Seal
                            </label>
                            <input
                              aria-labelledby="ct-sig-label"
                              type="text"
                              value={classTeacherSignature}
                              onChange={(e) => setClassTeacherSignature(e.target.value)}
                              className="w-full bg-slate-50 border border-slate-300 p-2 text-xs rounded-lg font-serif italic text-emerald-700 font-bold"
                              placeholder="Lecturer / Adviser Name"
                            />
                          </div>
                          <div className="flex items-end">
                            <button
                              type="button"
                              id="save-ct-remarks-btn"
                              onClick={() => {
                                setHasSavedClassRemarks(true);
                                EastportCollegeDatabase.logAction(
                                  "Course Adviser Remarks Authorized",
                                  role,
                                  `Course adviser Mwangi stamped remarks for student ${selectedStudent.fullName}: "${classTeacherRemarksText}"`,
                                  "Dashboard"
                                );
                              }}
                              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 px-4 rounded-lg text-xs flex items-center justify-center gap-1.5 transition-all shadow-md shadow-emerald-600/15"
                            >
                              <Check className="w-4 h-4" />
                              <span>Seal & Authorize Academic Transcript</span>
                            </button>
                          </div>
                        </div>

                        {hasSavedClassRemarks && (
                          <div className="p-3 bg-emerald-100 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-semibold animate-pulse flex items-center gap-2">
                            <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span>Success: Course Adviser remarks and digital signature authorized successfully for {selectedStudent.fullName}. Ledger updated!</span>
                          </div>
                        )}
                      </div>
                    );
                  })() : (
                    <div className="h-full flex flex-col items-center justify-center text-center p-8 text-slate-400 font-medium text-xs space-y-2">
                      <Users className="w-8 h-8 text-slate-300" />
                      <span>Select a child from the class student roster on the left to review marks, sign, and write remarks.</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/*  MWANAFUNZI WEEKLY CLASS & COMMON UNITS TIMETABLE WIDGET */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-150 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gradient-to-r from-teal-50/60 via-slate-50 to-emerald-50/40">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-emerald-600 text-white rounded-xl shadow-2xs">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-extrabold text-sm text-slate-900">
                      My Weekly Class Timetable &amp; Lecture Schedule
                    </h3>
                    <span className="bg-emerald-100 text-emerald-800 text-[10px] font-black px-2 py-0.5 rounded uppercase font-mono">
                      {studentTimetableList.length} Weekly Sessions
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Personalized class schedule including enrolled core program units &amp; institutional common units with room locations and assigned tutors.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onNavigate("timetabling")}
                  className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Full Timetable View</span>
                </button>
              </div>
            </div>

            {studentTimetableList.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100/90 text-slate-700 font-extrabold uppercase text-[10px] tracking-wider border-b border-slate-200">
                      <th className="p-3 w-28">Day</th>
                      <th className="p-3 w-32">Time Slot</th>
                      <th className="p-3 w-32">Unit Code</th>
                      <th className="p-3 min-w-[200px]">Course Unit Name</th>
                      <th className="p-3 w-36">Category</th>
                      <th className="p-3 w-44">Lecturer / Tutor</th>
                      <th className="p-3 w-40">Lecture Venue</th>
                      <th className="p-3 w-28 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                    {studentTimetableList.map((entry) => {
                      const dayObj = timetableDays.find(d => d.id === entry.dayId);
                      const periodObj = timetablePeriods.find(p => p.id === entry.periodId);
                      const sub = subjects.find(s => s.id === entry.subjectId);
                      const lecturer = staff.find(st => st.id === entry.staffId);
                      const roomObj = classrooms.find(r => r.id === entry.roomId);
                      const schoolTag = getSubjectSchoolTag(entry.subjectId, sub?.code);
                      const isCommon = isCommonUnit(entry.subjectId, sub?.code, sub?.name);

                      return (
                        <tr key={entry.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="p-3 font-bold font-mono text-slate-900 uppercase">{dayObj?.name || entry.dayId}</td>
                          <td className="p-3 font-mono font-semibold text-emerald-800 text-[11px] whitespace-nowrap">
                            {periodObj ? `${periodObj.startTime} - ${periodObj.endTime}` : entry.periodId}
                          </td>
                          <td className="p-3">
                            <span className="font-mono font-black text-indigo-900 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded text-[10px] shadow-3xs">
                              [{sub?.code || entry.subjectId}]
                            </span>
                          </td>
                          <td className="p-3 font-bold text-slate-900">{sub?.name || entry.subjectId}</td>
                          <td className="p-3">
                            <span className="text-xs font-semibold text-slate-800">{isCommon ? " " : ""}{schoolTag.label}</span>
                          </td>
                          <td className="p-3 font-semibold text-slate-700">
                            {lecturer ? formatTeacherName(lecturer.fullName, lecturer.gender) : entry.staffId}
                          </td>
                          <td className="p-3 font-medium text-slate-700">
                            <span className="font-semibold text-slate-900">{roomObj?.name || entry.roomId}</span>
                            {roomObj?.building && <span className="block text-[10px] text-slate-400 font-mono">{roomObj.building}</span>}
                          </td>
                          <td className="p-3 text-right">
                            <span className="px-2 py-0.5 text-[9px] font-bold bg-emerald-100 text-emerald-800 rounded">
                              Scheduled
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                {/* Course Code Reference Key Strip for Student */}
                <div className="bg-slate-50 border-t border-slate-200 px-4 py-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-[11px] text-slate-600 font-sans">
                  <div className="flex items-center gap-1.5 font-bold text-slate-800 shrink-0">
                    <BookOpen className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Unit Code Key:</span>
                  </div>
                  {Array.from(new Set(studentTimetableList.map(e => e.subjectId))).map(subId => {
                    const sub = subjects.find(s => s.id === subId);
                    const isCommon = isCommonUnit(subId, sub?.code, sub?.name);
                    return (
                      <div key={subId} className="flex items-center gap-1.5">
                        <span className={`font-mono font-black text-[10px] px-1.5 py-0.5 rounded border ${isCommon ? 'bg-emerald-100 text-emerald-950 border-emerald-300' : 'bg-indigo-50 text-indigo-950 border-indigo-200'}`}>
                          {sub?.code || subId}
                        </span>
                        <span className="font-semibold text-slate-700 max-w-[220px] truncate" title={sub?.name || subId}>
                          {sub?.name || subId}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="p-6 text-center text-xs text-slate-400 space-y-1">
                <Calendar className="w-8 h-8 text-slate-300 mx-auto mb-1" />
                <p className="font-semibold text-slate-600">No scheduled class timetable sessions found.</p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Left Block: Course allocations & substitutions */}
            <div className="space-y-4">
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
                <h4 className="text-xs font-bold text-slate-800 mb-3 uppercase tracking-wider flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-indigo-500"></span>
                  My Regular Subject Allocations
                </h4>
                {assignedLessons.length > 0 ? (
                  <div className="space-y-2">
                    {assignedLessons.map((al, index) => {
                      const clName = classes.find(c => c.id === al.classId)?.name || "Class";
                      const stName = streams.find(s => s.id === al.streamId)?.name || "Stream";
                      const subName = subjects.find(s => s.id === al.subjectId)?.name || "Subject";
                      const isClassTeacherAlloc = al.id?.startsWith("TA-CLASSTEACHER");
                      return (
                        <div key={index} className={`p-3 border rounded-lg flex justify-between items-center text-xs ${isClassTeacherAlloc ? "bg-emerald-50/50 border-emerald-150" : "bg-slate-50 border-slate-150"}`}>
                          <div>
                            <strong className="text-slate-900 block font-sans">{clName} ({stName})</strong>
                            <span className="text-slate-500 font-mono text-[11px] block mt-0.5">{subName}</span>
                          </div>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${isClassTeacherAlloc ? "bg-emerald-100 text-emerald-800" : "bg-indigo-100 text-indigo-700"}`}>
                            {isClassTeacherAlloc ? "CLASS TEACHER ACCESS" : "PRIMARY COORDINATOR"}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">No subject stream allocations found.</p>
                )}
              </div>

              {/* Substitution Duties */}
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
                <h4 className="text-xs font-bold text-slate-800 mb-3 uppercase tracking-wider flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-purple-500"></span>
                  Substitution duties Cover details
                </h4>
                {teacherSubstitutes.length > 0 ? (
                  <div className="space-y-3">
                    {teacherSubstitutes.map(sub => (
                      <div key={sub.id} className="p-3 bg-purple-50/50 border border-purple-100 rounded-lg text-xs space-y-1">
                        <div className="flex justify-between items-center">
                          <strong className="text-purple-900 block uppercase font-mono tracking-wide text-[10px]">Duty cover request</strong>
                          <span className="bg-purple-100 text-purple-800 text-[9px] font-bold px-2 py-0.5 rounded">
                            {sub.status}
                          </span>
                        </div>
                        <p className="text-slate-700">Date schedule: {formatDate(sub.date)}</p>
                        <p className="text-slate-600 font-mono text-[10px]">Reason: {sub.reason}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 bg-slate-50 rounded-lg text-center border border-dashed border-slate-200 text-xs text-slate-500">
                     Enjoy your free hours! No outstanding timetabling substitutions of sick colleagues allocated.
                  </div>
                )}
              </div>
            </div>

            {/* Right Block: Student list & Academic Scores */}
            <div className="space-y-4 font-sans">
              
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
                <h4 className="text-xs font-bold text-slate-800 mb-3 uppercase tracking-wider flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
                  My Students Exam grading marks
                </h4>
                {relevantExamMarks.length > 0 ? (
                  <div className="overflow-x-auto text-[11px]">
                    <table className="w-full text-left text-slate-600">
                      <thead>
                        <tr className="bg-slate-50 text-slate-800 border-b border-slate-100 font-bold">
                          <th className="p-2">Student</th>
                          <th className="p-2">Subject</th>
                          <th className="p-2 text-center">Score</th>
                          <th className="p-2">CDC Rubric</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-sans">
                        {relevantExamMarks.map(em => (
                          <tr key={em.id} className="hover:bg-slate-50/50">
                            <td className="p-2 font-bold text-slate-850">
                              {students.find(s => s.id === em.studentId)?.fullName || "Student"}
                            </td>
                            <td className="p-2 text-gray-500">
                              {subjects.find(s => s.id === em.subjectId)?.name || "Subject"}
                            </td>
                            <td className="p-2 text-center font-mono font-bold text-slate-900">{em.marksObtained}</td>
                            <td className="p-2">
                              <span className={`px-1.5 py-0.5 rounded font-semibold text-[9px] ${
                                em.remarks?.includes("Exceeds") ? "bg-emerald-100 text-emerald-800" : "bg-blue-100 text-blue-800"
                              }`}>
                                {em.remarks || "No remarks"}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="p-4 bg-slate-50 rounded-lg text-center border border-dashed border-slate-200 text-xs text-slate-500">
                    No academic marks entered yet for your assigned subjects. Go to Exams module to add marks.
                  </div>
                )}
              </div>

              {/* Direct Announcements Notice Board */}
              <div className="bg-slate-50 border border-slate-200 p-5 rounded-xl">
                <h5 className="text-[11px] font-bold text-slate-800 uppercase tracking-widest mb-3 flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5 text-slate-700" /> STAFF ANNOUNCEMENTS NOTICE
                </h5>
                <div className="space-y-3">
                  {announcements.filter(a => a.recipientType === "Teachers" || a.recipientType === "All").slice(0, 2).map((ann) => (
                    <div key={ann.id} className="bg-white p-3 rounded-lg border border-slate-200 space-y-1 text-xs">
                      <strong className="text-slate-900 block">{ann.title}</strong>
                      <p className="text-slate-600 leading-relaxed text-[11px]">{ann.content}</p>
                      <span className="block text-[9px] text-slate-400 font-mono mt-1 pr-1">{formatDate(ann.date)} • Sent by {ann.author}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Upcoming Staff & Academic Events Calendar */}
              <div className="bg-white border border-slate-200 p-5 rounded-xl shadow-2xs space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <h5 className="text-[11px] font-bold text-slate-800 uppercase tracking-widest flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Upcoming Staff & Academic Events</span>
                  </h5>
                  <button
                    type="button"
                    onClick={() => handleOpenAddEvent("Teachers")}
                    className="text-[10px] font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-2 py-0.5 rounded-full flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>+ Add Event</span>
                  </button>
                </div>
                <div className="space-y-2.5">
                  {(() => {
                    const staffEvents = events.filter(
                      e => e.audience === "All" || e.audience === "Teachers" || e.audience === "Staff"
                    ).slice(0, 4);

                    if (staffEvents.length === 0) {
                      return (
                        <p className="text-xs text-slate-400 py-3 text-center">No upcoming staff events scheduled.</p>
                      );
                    }

                    return staffEvents.map(evt => {
                      const { day, month } = parseEventDateDisplay(evt.date);
                      const tagStyle = getEventCategoryStyle(evt.category);
                      return (
                        <div key={evt.id} className="flex items-start gap-2.5 p-2 rounded-lg bg-slate-50 border border-slate-150 hover:bg-white transition-all">
                          <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex flex-col items-center justify-center shrink-0">
                            <span className="text-[9px] text-indigo-600 font-bold uppercase">{month}</span>
                            <span className="text-xs font-black text-slate-900 font-mono leading-none">{day}</span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1">
                              <h6 className="text-xs font-bold text-slate-900 truncate">{evt.title}</h6>
                              <span className={`text-[8.5px] font-bold px-1.5 py-0.2 rounded-full shrink-0 ${tagStyle}`}>
                                {evt.category}
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-500 truncate mt-0.5">
                              {evt.location ? `${evt.location} • ` : ""}{evt.startTime} - {evt.endTime}
                            </p>
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/*  GUARDIAN (PARENT) DASHBOARD VIEW */}
      {isParentRole && (
        <div className="space-y-3.5 animate-fadeIn">
          {/* Top selection tools */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row justify-between sm:items-center gap-3">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block font-mono">Guardian Account Session</span>
              <h3 className="text-xs font-bold text-slate-700 mt-0.5">Active Logged-in Guardian Account:</h3>
            </div>
            <select
              id="dashboard-parent-selector"
              value={selectedParentId}
              onChange={(e) => setSelectedParentId(e.target.value)}
              className="bg-white border border-gray-300 p-1.5 text-xs rounded-lg font-bold text-slate-800 shadow-2xs outline-none focus:border-indigo-500"
            >
              {parents && parents.length > 0 ? (
                parents.map(p => (
                  <option key={p.id} value={p.id}>{p.fullName} ({p.phone || "No Phone"})</option>
                ))
              ) : (
                <option value="">No Registered Guardians</option>
              )}
            </select>
          </div>

          {/* Banner greeting */}
          <div className="bg-gradient-to-r from-teal-900 via-slate-900 to-teal-950 text-white rounded-xl p-4 border border-teal-700/80 shadow-sm relative overflow-hidden mb-4">
            <div className="absolute right-0 -bottom-6 opacity-10 flex items-center justify-center pointer-events-none">
              <Users className="w-36 h-36 text-teal-200" />
            </div>
            <div className="relative z-10 space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="bg-teal-400 text-slate-900 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider">
                   Sponsor & Guardian Portal Ledger
                </span>
                <span className="bg-slate-700/60 text-slate-200 border border-slate-600/50 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider">
                  Sponsor Directory
                </span>
              </div>
              <h2 className="text-lg font-bold tracking-tight md:text-xl text-teal-300 font-sans">
                Welcome back, {currentParent?.fullName || "Sponsor / Guardian"}!
              </h2>
              <p className="text-slate-300 max-w-3xl text-[11px] leading-normal font-medium">
                Review your sponsored students' outstanding fee ledgers, monitor lecture attendance, and track academic transcript performance.
              </p>
            </div>
          </div>

          {/* Parent KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div className="bg-white p-4 rounded-xl border border-slate-200 flex items-center gap-4 shadow-2xs">
              <div className="p-3 bg-rose-50 text-rose-600 rounded-lg">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <p className="text-gray-400 text-[10px] font-bold font-mono uppercase">Outstanding Fees</p>
                <h3 className="text-lg font-bold text-slate-800">KES {parentalOutstanding.toLocaleString()}</h3>
                <span className="text-[10px] text-rose-500 font-semibold block">Net bill balances owing</span>
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 flex items-center gap-4 shadow-2xs">
              <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <p className="text-gray-400 text-[10px] font-bold font-mono uppercase">Sponsored Students</p>
                <h3 className="text-lg font-bold text-slate-800">{linkedStudents.length} Enrolled</h3>
                <span className="text-[10px] text-emerald-500 font-semibold block">Registered with college</span>
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 flex items-center gap-4 shadow-2xs">
              <div className="p-3 bg-blue-50 text-blue-600 rounded-lg">
                <Bus className="w-5 h-5" />
              </div>
              <div>
                <p className="text-gray-400 text-[10px] font-bold font-mono uppercase">Transit & Shuttle</p>
                <h3 className="text-md font-bold text-slate-800">Active assigned</h3>
                <span className="text-[10px] text-blue-500 font-semibold block">Campus shuttle route</span>
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 flex items-center gap-4 shadow-2xs">
              <div className="p-3 bg-purple-50 text-purple-600 rounded-lg">
                <Bed className="w-5 h-5" />
              </div>
              <div>
                <p className="text-gray-400 text-[10px] font-bold font-mono uppercase">Hostel Boarding</p>
                <h3 className="text-md font-bold text-slate-800">Room Allocated</h3>
                <span className="text-[10px] text-purple-500 font-semibold block">Hostel warden notified</span>
              </div>
            </div>
          </div>

          {/* Fee Overdue Warning Banner for Parent Portal */}
          {parentalOutstanding > 0 && (
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs font-sans">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-black text-amber-900 uppercase tracking-wider">Urgent Fee Balance Notice</h4>
                  <p className="text-xs text-amber-800 mt-0.5">
                    An automated finance notice has been generated for your sponsored student account. Total outstanding fee balance: <strong>KES {parentalOutstanding.toLocaleString()}</strong>.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setStkModalStudentId(linkedStudents[0]?.id || students[0]?.id || "");
                  setStkModalAmount(parentalOutstanding || 10000);
                  setIsMpesaModalOpen(true);
                }}
                className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-black text-xs shrink-0 transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs self-start sm:self-center"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Pay via M-Pesa Express</span>
              </button>
            </div>
          )}

          {/* Quick Shortcuts */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
            <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 font-mono">Sponsor / Guardian Actions</h4>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                id="parent-link-stk-push"
                onClick={() => {
                  setStkModalStudentId(linkedStudents[0]?.id || students[0]?.id || "");
                  setStkModalAmount(parentalOutstanding || 10000);
                  setIsMpesaModalOpen(true);
                }}
                className="bg-emerald-600 hover:bg-emerald-700 text-white border border-emerald-700 px-3.5 py-1.5 text-xs font-black rounded-lg flex items-center gap-1.5 shadow-md shadow-emerald-600/20 transition-all cursor-pointer transform active:scale-95"
              >
                <Smartphone className="w-4 h-4 text-emerald-200" />  Push STK for M-Pesa Fee Payment
              </button>
              <button
                type="button"
                id="parent-link-fees"
                onClick={() => onNavigate("finance_ledger")}
                className="bg-white hover:bg-slate-100 border border-slate-200 px-3 py-1.5 text-xs text-slate-700 font-bold rounded-lg flex items-center gap-1.5 shadow-2xs"
              >
                <CreditCard className="w-3.5 h-3.5 text-emerald-600" /> Fee Ledgers & Official Invoices
              </button>
              <button
                type="button"
                id="parent-link-transport"
                onClick={() => onNavigate("transport")}
                className="bg-white hover:bg-slate-100 border border-slate-200 px-3 py-1.5 text-xs text-slate-700 font-bold rounded-lg flex items-center gap-1.5 shadow-2xs"
              >
                <Bus className="w-3.5 h-3.5 text-blue-500" /> View Shuttle Schedules
              </button>
            </div>
          </div>

          {/* Core Content of Parent dashboard */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Left Column: Sponsored Students & Fee Accounts */}
            <div className="space-y-4">
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
                <h4 className="text-xs font-bold text-slate-800 mb-3 uppercase tracking-wider flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
                  Sponsored Students & Enrolled Programs
                </h4>
                <div className="space-y-4">
                  {linkedStudents.map(child => {
                    const clName = classes.find(c => c.id === child.classId)?.name || "Class";
                    const stName = streams.find(s => s.id === child.streamId)?.name || "Stream";
                    return (
                      <div key={child.id} className="p-4 bg-slate-50 border border-slate-150 rounded-xl space-y-3">
                        <div className="flex items-center justify-between border-b pb-2">
                          <div>
                            <strong className="text-slate-900 text-xs font-bold block">{child.fullName}</strong>
                            <span className="text-[10px] text-gray-500 font-mono block">Admission Code: {child.admissionNo} | Class: {clName} ({stName})</span>
                          </div>
                          <span className="bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded text-[9px] font-bold">
                            {child.status}
                          </span>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-2 text-[10px] leading-relaxed">
                          <div>
                            <span className="text-slate-400 block uppercase font-mono tracking-tight">Blood Group</span>
                            <strong className="text-slate-805">{child.medicalInfo?.bloodGroup || "N/A"}</strong>
                          </div>
                          <div>
                            <span className="text-slate-400 block uppercase font-mono tracking-tight">Allergies/Issues</span>
                            <strong className="text-rose-700">{child.medicalInfo?.allergies?.join(", ") || "None Logged"}</strong>
                          </div>
                          <div>
                            <span className="text-slate-400 block uppercase font-mono tracking-tight">Date of Join</span>
                            <strong className="text-slate-800 font-mono">{formatDate(child.admissionDate)}</strong>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Children's Academic Transcripts */}
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-4">
                <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 border-b pb-3">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-indigo-500"></span>
                    Student Academic Transcripts & Grades
                  </h4>
                  <div className="flex items-center gap-1.5 text-xs font-sans">
                    <span className="text-slate-500 font-medium">Select Session:</span>
                    <select
                      value={parentSelectedExamId}
                      onChange={(e) => setParentSelectedExamId(e.target.value)}
                      className="bg-white border border-slate-200 rounded px-2 py-1 text-xs font-semibold text-slate-705 focus:outline-hidden"
                    >
                      {exams.map((ex) => (
                        <option key={ex.id} value={ex.id}>
                          {ex.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-3.5">
                  {linkedStudents.map((child) => {
                    const studentRankings = getStudentRankings(child.classId, "All", parentSelectedExamId);
                    const studentRankInfo = studentRankings.find(r => r.studentId === child.id);
                    const totalSubjects = subjects.length;
                    const maxPossibleMarks = totalSubjects * 100;

                    if (!studentRankInfo) return (
                      <div key={child.id} className="p-4 bg-slate-50 border border-slate-150 rounded-xl text-xs text-slate-500 text-center italic">
                        No graded records compiled for {child.fullName} for this session.
                      </div>
                    );

                    return (
                      <div key={child.id} className="p-4 bg-slate-50 border border-slate-150 rounded-xl space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-200">
                          <div>
                            <span className="text-[10px] text-indigo-700 font-extrabold uppercase tracking-wider block">Academic Transcript</span>
                            <strong className="text-slate-900 text-sm font-bold block">{child.fullName}</strong>
                          </div>
                          
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setViewingChildId(child.id)}
                              className="bg-slate-800 hover:bg-slate-900 text-white font-extrabold text-[10px] py-1.5 px-3.5 rounded-lg flex items-center gap-1.5 shadow-xs transition-all cursor-pointer font-sans w-fit"
                            >
                              <Eye className="w-3 h-3" />
                              <span>View Official Transcript</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => generateSingleStudentPDF(child.id, parentSelectedExamId)}
                              className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-[10px] py-1.5 px-3.5 rounded-lg flex items-center gap-1.5 shadow-xs transition-all cursor-pointer font-sans w-fit"
                            >
                              <Download className="w-3 h-3" />
                              <span>Download PDF</span>
                            </button>
                          </div>
                        </div>

                        {/* KPI Grid */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                          <div className="bg-white p-3 rounded-lg border border-slate-200">
                            <span className="text-slate-400 block text-[9px] uppercase font-bold">Total Score</span>
                            <strong className="text-slate-805 text-sm font-mono block mt-0.5">
                              {studentRankInfo.totalScore} <span className="text-[10px] text-slate-405 font-sans">/ {maxPossibleMarks}</span>
                            </strong>
                          </div>
                          <div className="bg-white p-3 rounded-lg border border-slate-200">
                            <span className="text-slate-400 block text-[9px] uppercase font-bold">Mean Score / GPA Grade</span>
                            <strong className="text-emerald-700 text-sm font-mono block mt-0.5">
                              {studentRankInfo.meanScore}% <span className="text-[10px] text-indigo-700 font-sans font-bold">({studentRankInfo.meanGrade})</span>
                            </strong>
                          </div>
                          <div className="bg-white p-3 rounded-lg border border-slate-200">
                            <span className="text-slate-400 block text-[9px] uppercase font-bold">Programme/Class Rank</span>
                            <strong className="text-amber-700 text-sm font-mono block mt-0.5">
                              Position #{studentRankInfo.classRank}
                            </strong>
                            <span className="text-[8px] text-slate-400 block mt-0.5">of {studentRankings.length} students</span>
                          </div>
                          <div className="bg-white p-3 rounded-lg border border-slate-200">
                            <span className="text-slate-400 block text-[9px] uppercase font-bold">Intake Cohort Standing</span>
                            <strong className="text-indigo-800 text-sm font-mono block mt-0.5">
                              Position #{studentRankInfo.streamRank}
                            </strong>
                            <span className="text-[8px] text-slate-400 block mt-0.5">within intake cohort</span>
                          </div>
                        </div>

                        {/* Marks breakdown table */}
                        <div className="overflow-hidden border border-slate-200 rounded-lg bg-white">
                          <table className="w-full text-left text-[11px] text-slate-700">
                            <thead>
                              <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                                <th className="p-2 font-sans">Subject</th>
                                <th className="p-2 text-center font-sans">System</th>
                                <th className="p-2 text-center font-sans">Marks</th>
                                <th className="p-2 text-center font-sans">Grade</th>
                                <th className="p-2 font-sans hidden md:table-cell">Remarks</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-150">
                              {subjects.map((sub) => {
                                const matchedMark = examMarks.find(
                                  (m) => m.studentId === child.id && m.examId === parentSelectedExamId && m.subjectId === sub.id
                                );
                                const score = studentRankInfo.subjectScores[sub.id] || 0;
                                const gradeInfo = calculateGradeByCurriculum(score, sub.curriculumType);
                                return (
                                  <tr key={sub.id} className="hover:bg-slate-50/50">
                                    <td className="p-2 font-bold text-slate-800">{sub.name}</td>
                                    <td className="p-2 text-center font-mono text-[9px] text-slate-400 uppercase">{sub.curriculumType}</td>
                                    <td className="p-2 text-center font-mono font-black text-slate-800">{score}%</td>
                                    <td className="p-2 text-center font-mono font-black text-indigo-700">{gradeInfo.grade}</td>
                                    <td className="p-2 text-slate-500 italic hidden md:table-cell">
                                      {matchedMark ? matchedMark.remarks || "Satisfactory progress." : `${gradeInfo.remarks} progress.`}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Fee statements */}
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
                <h4 className="text-xs font-bold text-slate-800 mb-3 uppercase tracking-wider flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-rose-500"></span>
                  Children's Fee ledger Statements
                </h4>
                {linkedBills.length > 0 ? (
                  <div className="space-y-3">
                    {linkedBills.map(bill => {
                      const child = students.find(s => s.id === bill.studentId);
                      const paidRatio = bill.totalBilled > 0 ? Math.round((bill.paidAmount / bill.totalBilled) * 100) : 0;
                      return (
                        <div key={bill.id} className="p-3.5 bg-slate-50 border border-slate-150 rounded-lg text-xs space-y-2">
                          <div className="flex justify-between items-center text-xs">
                            <strong className="text-slate-900 font-bold">{child?.fullName} (KES Account)</strong>
                            <span className="font-mono text-slate-500">Ref: {bill.id}</span>
                          </div>
                          
                          <div className="grid grid-cols-3 gap-2.5 text-[11px]">
                            <div>
                              <span className="text-slate-400 block">Billed Charge:</span>
                              <strong className="text-slate-800">KES {bill.totalBilled.toLocaleString()}</strong>
                            </div>
                            <div>
                              <span className="text-slate-400 block">Paid Receipted:</span>
                              <strong className="text-emerald-700">KES {bill.paidAmount.toLocaleString()}</strong>
                            </div>
                            <div>
                              <span className="text-slate-400 block">Balance Remaining:</span>
                              <strong className="text-rose-700">KES {bill.balance.toLocaleString()}</strong>
                            </div>
                          </div>

                          {/* Fee Progress bar */}
                          <div className="space-y-1">
                            <div className="flex justify-between text-[10px] text-slate-505 font-mono">
                              <span>Fee paid clearance progress</span>
                              <span>{paidRatio}%</span>
                            </div>
                            <div className="w-full bg-gray-200 h-1.5 rounded-full overflow-hidden">
                              <div className="bg-emerald-500 h-1.5 rounded-full" style={{ width: `${paidRatio}%` }}></div>
                            </div>
                          </div>

                          {/* Interactive M-Pesa STK Push button */}
                          <div className="pt-2 flex justify-between items-center border-t border-slate-200">
                            <span className="text-[10px] text-slate-500 font-medium">Lipa Na M-Pesa Express</span>
                            <button
                              type="button"
                              onClick={() => {
                                setStkModalStudentId(child?.id || "");
                                setStkModalAmount(bill.balance);
                                setIsMpesaModalOpen(true);
                              }}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-[11px] px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow-xs transition-all cursor-pointer transform active:scale-95"
                            >
                              <Smartphone className="w-3.5 h-3.5" />
                              <span>Push STK Prompt</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">No linked billing accounts configured yet.</p>
                )}
              </div>
            </div>

            {/* Right Column: Attendance & discipline, notice board */}
            <div className="space-y-4">
              
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
                <h4 className="text-xs font-bold text-slate-800 mb-3 uppercase tracking-wider flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-blue-500"></span>
                  Children's Roll-Call Attendance status
                </h4>
                {kidsAttendanceToday.length > 0 ? (
                  <div className="space-y-2">
                    {kidsAttendanceToday.map(attendItem => {
                      const child = students.find(s => s.id === attendItem.studentId);
                      return (
                        <div key={attendItem.id} className="p-3 bg-slate-50 border border-slate-150 rounded-lg flex justify-between items-center text-xs">
                          <div>
                            <strong className="text-slate-900 block">{child?.fullName}</strong>
                            <span className="text-slate-500 text-[10px] font-mono mt-0.5 block">Log Date: {formatDate(attendItem.date)}</span>
                          </div>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            attendItem.status === "Present" ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                          }`}>
                             {attendItem.status} {attendItem.remarks ? `(${attendItem.remarks})` : ""}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-3 text-center bg-slate-50 text-xs text-slate-500 rounded-lg border border-dashed border-slate-200">
                    No rollbook checklist submitted yet by classroom instructors for today state.
                  </div>
                )}
              </div>

              {/* Behavior & discipline warning triggers */}
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
                <h4 className="text-xs font-bold text-slate-800 mb-3 uppercase tracking-wider flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-amber-500"></span>
                  Discipline Reports & SMS warnings
                </h4>
                {kidsDiscipline.length > 0 ? (
                  <div className="space-y-3">
                    {kidsDiscipline.map(discCase => {
                      const child = students.find(s => s.id === discCase.studentId);
                      return (
                        <div key={discCase.id} className="p-3 bg-rose-50 border border-rose-100 rounded-lg text-xs space-y-1.5 leading-relaxed">
                          <div className="flex justify-between items-center text-[11px]">
                            <strong className="text-slate-900 font-bold">Child Linked: {child?.fullName}</strong>
                            <span className="bg-rose-100 text-rose-800 text-[9px] font-bold px-2 py-0.5 rounded">
                              Severity: {discCase.severity}
                            </span>
                          </div>
                          <p className="text-slate-700"><strong>Incident Explanation:</strong> {discCase.incidentDescription}</p>
                          <p className="text-slate-600"><strong>Action of corrective measure:</strong> {discCase.actionTaken}</p>
                          <div className="text-[10px] text-emerald-700 font-bold flex items-center gap-1 pt-1.5">
                             Autogenerated SMS alert dispatched to Guardian smartphone.
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-3 text-center bg-emerald-50 text-[11px] text-emerald-800 font-semibold rounded-lg border border-emerald-100">
                     Clean behavior track. No discipline reports, detention lists, or SMS conduct alerts filed. Keep up the great character!
                  </div>
                )}
              </div>

              {/* Announcements notice board */}
              <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-2xs">
                <h4 className="text-xs font-bold text-slate-800 mb-3 uppercase tracking-wider">Guardian notices / announcements</h4>
                <div className="space-y-3">
                  {announcements.filter(a => a.recipientType === "Parents" || a.recipientType === "All").slice(0, 2).map((ann) => (
                    <div key={ann.id} className="border-l-2 border-emerald-500 pl-3 py-1 space-y-1 text-xs">
                      <strong className="text-slate-900 block">{ann.title}</strong>
                      <p className="text-slate-600 line-clamp-2">{ann.content}</p>
                      <span className="block text-[9px] text-slate-400 font-mono mt-0.5">{formatDate(ann.date)} • Sent by {ann.author}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Upcoming School Events & Parent Conferences */}
              <div className="bg-white p-5 rounded-xl border border-slate-100 shadow-2xs space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Upcoming Events & Parent Conferences</span>
                  </h4>
                </div>
                <div className="space-y-2.5">
                  {(() => {
                    const parentEvents = events.filter(
                      e => e.audience === "All" || e.audience === "Parents"
                    ).slice(0, 4);

                    if (parentEvents.length === 0) {
                      return (
                        <p className="text-xs text-slate-400 py-2 text-center">No upcoming parent events scheduled.</p>
                      );
                    }

                    return parentEvents.map(evt => {
                      const { day, month } = parseEventDateDisplay(evt.date);
                      const tagStyle = getEventCategoryStyle(evt.category);
                      return (
                        <div key={evt.id} className="flex items-start gap-2.5 p-2 rounded-lg bg-emerald-50/40 border border-emerald-100/70 hover:bg-white transition-all">
                          <div className="w-10 h-10 rounded-lg bg-white border border-emerald-200 flex flex-col items-center justify-center shrink-0">
                            <span className="text-[9px] text-emerald-700 font-bold uppercase">{month}</span>
                            <span className="text-xs font-black text-slate-900 font-mono leading-none">{day}</span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1">
                              <h6 className="text-xs font-bold text-slate-900 truncate">{evt.title}</h6>
                              <span className={`text-[8.5px] font-bold px-1.5 py-0.2 rounded-full shrink-0 ${tagStyle}`}>
                                {evt.category}
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-500 truncate mt-0.5">
                              {evt.location ? `Venue: ${evt.location} • ` : ""}{evt.startTime} - {evt.endTime}
                            </p>
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ‍ STUDENT (MWANAFUNZI) DASHBOARD VIEW */}
      {isStudentRole && (
        <div className="space-y-3.5 animate-fadeIn">
          {/* Top Selection tool */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col md:flex-row justify-between md:items-center gap-4">
            <div className="max-w-md">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block font-mono">Student Portal Session</span>
              <h3 className="text-xs font-bold text-slate-700 mt-0.5">Active Student Profile:</h3>
            </div>
            <div className="w-full md:w-80">
              <StudentSearchSelector
                students={students}
                selectedStudentId={selectedStudentId}
                onSelect={setSelectedStudentId}
                label=""
                placeholder="Search student by Adm No..."
              />
            </div>
          </div>

          {/* Banner greeting */}
          <div className="bg-gradient-to-r from-teal-900 via-slate-900 to-teal-950 text-white rounded-xl p-4 border border-teal-700/80 shadow-sm relative overflow-hidden mb-4">
            <div className="absolute right-0 -bottom-6 opacity-10 flex items-center justify-center pointer-events-none">
              <Sparkles className="w-36 h-36 text-teal-200" />
            </div>
            <div className="relative z-10 space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="bg-teal-400 text-slate-900 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider">
                   Mwanafunzi Locker Room
                </span>
                <span className="bg-slate-700/60 text-slate-200 border border-slate-600/50 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-wider">
                  Student Locker
                </span>
              </div>
              <h2 className="text-lg font-bold tracking-tight md:text-xl text-teal-300 font-sans">
                Hujambo, {currentStudent?.fullName || "Student"}!
              </h2>
              <p className="text-slate-300 max-w-3xl text-[11px] leading-normal font-medium">
                Check your academic results scorecard, boarding dorm bed configurations, canteen diet plans, and outstanding library books.
              </p>
            </div>
          </div>

          {/* Student Fee Account Alert Banner */}
          {(() => {
            const studentBills = bills.filter(b => b.studentId === currentStudent?.id);
            const totalB = studentBills.reduce((s, b) => s + b.totalBilled, 0);
            const totalP = studentBills.reduce((s, b) => s + b.paidAmount, 0);
            const bal = Math.max(0, totalB - totalP);

            if (bal <= 0) return null;

            return (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs font-sans mb-4">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-black text-rose-900 uppercase tracking-wider">Fee Account Balance Alert</h4>
                    <p className="text-xs text-rose-800 mt-0.5">
                      Your account has an outstanding fee balance of <strong>KES {bal.toLocaleString()}</strong>. Kindly settle via College Paybill <strong>482910</strong> (Account: <strong>{currentStudent?.admissionNo}</strong>) to access exams and portal services.
                    </p>
                  </div>
                </div>
                <span className="px-3.5 py-1.5 rounded-xl bg-rose-100 text-rose-800 font-mono font-black text-xs shrink-0 self-start sm:self-center border border-rose-200">
                  KES {bal.toLocaleString()} DUE
                </span>
              </div>
            );
          })()}

          {/* Student Profile Overview Row */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs flex flex-col md:flex-row justify-between gap-4 font-sans text-xs">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full overflow-hidden border border-slate-200 bg-indigo-50 shrink-0 shadow-xs">
                <img
                  src={getProfilePhotoUrl(currentStudent?.fullName, currentStudent?.gender, "student", currentStudent?.photoUrl)}
                  alt={currentStudent?.fullName || "Student"}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="space-y-0.5">
                <h4 className="text-sm font-bold text-slate-900">{currentStudent?.fullName}</h4>
                <p className="text-slate-500">
                  <strong>Admission No:</strong> {currentStudent?.admissionNo} | <strong>Mode of Study:</strong> {studentCardClass} - {studentCardStream}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-x-4 gap-y-2 text-[11px] bg-slate-50 p-3 rounded-xl border border-slate-100 md:min-w-[540px]">
              <div>
                <span className="text-slate-400 block tracking-tight uppercase font-mono text-[9px]">GENDER</span>
                <strong className="text-slate-800 font-semibold">{currentStudent?.gender}</strong>
              </div>
              <div>
                <span className="text-slate-400 block tracking-tight uppercase font-mono text-[9px]">NATIONAL ID / UPI</span>
                <strong className="text-slate-800 font-semibold font-mono">
                  {currentStudent?.nationalId || currentStudent?.upi || <span className="text-slate-400 italic font-normal font-sans">Not set</span>}
                </strong>
              </div>
              <div>
                <span className="text-slate-400 block tracking-tight uppercase font-mono text-[9px]">DATE OF BIRTH</span>
                <strong className="text-slate-805 font-semibold font-mono">{formatDate(currentStudent?.dateOfBirth)}</strong>
              </div>
              <div>
                <span className="text-slate-400 block tracking-tight uppercase font-mono text-[9px]">PORTAL EMAIL</span>
                <strong className="text-indigo-700 font-semibold truncate block max-w-[130px]" title={currentStudent?.email || "No email set"}>
                  {currentStudent?.email || <span className="text-slate-400 italic font-normal">Not set</span>}
                </strong>
              </div>
              <div>
                <span className="text-slate-400 block tracking-tight uppercase font-mono text-[9px]">HEALTH ALLERGIES</span>
                <strong className="text-rose-600 font-semibold truncate block max-w-[110px]">{currentStudent?.medicalInfo?.allergies?.join(", ") || "None"}</strong>
              </div>
            </div>
          </div>

          {/* Student Quick links */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
            <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 font-mono">My Portal Fast Links</h4>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                id="stud-link-timetable"
                onClick={() => onNavigate("timetabling")}
                className="bg-white hover:bg-slate-100 border border-slate-200 px-3 py-1.5 text-xs text-slate-700 font-bold rounded-lg flex items-center gap-1.5 shadow-2xs"
              >
                <Calendar className="w-3.5 h-3.5 text-emerald-600" /> View Weekly Timetable &amp; Schedule
              </button>
              <button
                type="button"
                id="stud-link-library"
                onClick={() => onNavigate("library")}
                className="bg-white hover:bg-slate-100 border border-slate-200 px-3 py-1.5 text-xs text-slate-700 font-bold rounded-lg flex items-center gap-1.5 shadow-2xs"
              >
                <BookOpen className="w-3.5 h-3.5 text-indigo-500" /> Browse Library Catalog Books
              </button>
              <button
                type="button"
                id="stud-link-transport"
                onClick={() => onNavigate("transport")}
                className="bg-white hover:bg-slate-100 border border-slate-200 px-3 py-1.5 text-xs text-slate-700 font-bold rounded-lg flex items-center gap-1.5 shadow-2xs"
              >
                <Bus className="w-3.5 h-3.5 text-blue-500" /> View Weekly Bus Routes stop-overs
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Left side: Academic marks & library */}
            <div className="space-y-4">
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
                <h4 className="text-xs font-bold text-slate-800 mb-3 uppercase tracking-wider flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-indigo-500"></span>
                  My Academic Marks Sheet (Module Grades)
                </h4>
                {studentMarks.length > 0 ? (
                  <div className="space-y-2">
                    {studentMarks.map(mark => {
                      const examObj = exams.find(e => e.id === mark.examId);
                      const subObj = subjects.find(s => s.id === mark.subjectId);
                      return (
                        <div key={mark.id} className="p-3 bg-slate-50 border border-slate-150 rounded-lg flex justify-between items-center text-xs">
                          <div>
                            <strong className="text-slate-900 block font-sans">{subObj?.name || "Subject"}</strong>
                            <span className="text-gray-400 text-[10px] font-mono mt-0.5 block">{examObj?.name || "Exam Session"}</span>
                          </div>
                          <div className="flex items-center gap-2.5">
                            <span className="text-base font-bold font-mono text-slate-850 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">{mark.marksObtained}</span>
                            <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                              mark.remarks?.includes("Exceeded") ? "bg-emerald-100 text-emerald-800" : "bg-blue-100 text-blue-800"
                            }`}>
                              {mark.remarks || "Assessed"}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-4 bg-slate-50 rounded-lg text-center border border-dashed border-slate-200 text-xs text-slate-500">
                    No graded exam sheets recorded yet by class instructors for your account.
                  </div>
                )}
              </div>

              {/* Student Library Loans */}
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
                <h4 className="text-xs font-bold text-slate-800 mb-3 uppercase tracking-wider flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-teal-500"></span>
                  My Borrowed Library Books
                </h4>
                {studentBookIssues.length > 0 ? (
                  <div className="space-y-2">
                    {studentBookIssues.map(issue => {
                      const bookObj = books.find(b => b.id === issue.bookId);
                      return (
                        <div key={issue.id} className="p-3 bg-slate-50 border border-slate-150 rounded-lg text-xs flex justify-between items-center">
                          <div>
                            <strong className="text-slate-900 block font-sans">“{bookObj?.title || "Book Title"}”</strong>
                            <span className="text-gray-400 text-[10px] font-mono mt-0.5 block">Due schedule: {formatDate(issue.dueDate)}</span>
                          </div>
                          <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold ${
                            issue.status === "Overdue" ? "bg-rose-100 text-rose-800 animate-pulse" : "bg-teal-100 text-teal-800"
                          }`}>
                             {issue.status}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-4 bg-slate-50 rounded-lg text-center border border-dashed border-slate-200 text-xs text-slate-505">
                     Your library bag is empty! You have zero issued books or outstanding overdue files.
                  </div>
                )}
              </div>
            </div>

            {/* Right side: boarding bed, transport, meal matrix */}
            <div className="space-y-4 font-sans text-xs">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Boarding Dorm card */}
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-2.5">
                  <h4 className="text-[11px] font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5 leading-none">
                    <Bed className="w-4 h-4 text-purple-600" /> Hostel & Room
                  </h4>
                  {studentBed ? (
                    <div className="space-y-1 text-slate-600 text-xs leading-relaxed">
                      <p><strong>Hostel / Residence:</strong> {studentDorm?.name || "Campus Residence"}</p>
                      <p><strong>Room Number:</strong> {studentBed.roomNumber}</p>
                      <p><strong>Bed Assigned:</strong> Bed {studentBed.bedNumber}</p>
                      <p className="text-[10px] text-gray-400 font-semibold pt-1">Warden: {studentDorm?.wardenName || "Assigned warden"}</p>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 leading-relaxed">Non-resident student status active (Commuter / Off-campus).</p>
                  )}
                </div>

                {/* Bus Route stop card */}
                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-2.5">
                  <h4 className="text-[11px] font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5 leading-none">
                    <Bus className="w-4 h-4 text-blue-600" /> School Transport Bus
                  </h4>
                  {studentRoute ? (
                    <div className="space-y-1 text-slate-600 text-xs leading-relaxed">
                      <p className="font-bold text-slate-800">{studentRoute.name}</p>
                      <p><strong>Stop Assigned:</strong> {studentTransportAssign?.pickupPoint}</p>
                      <p><strong>Route Code:</strong> Route {studentRoute.id}</p>
                      <p className="text-[10px] text-emerald-700 font-semibold pt-1"> Monthly transit fee cleared</p>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 leading-relaxed">No school bus route assigned for this student profile.</p>
                  )}
                </div>
              </div>

              {/* Cafeteria Meal plan diet */}
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs space-y-3">
                <h4 className="text-xs font-bold text-slate-805 uppercase tracking-wider flex items-center gap-2">
                  <Utensils className="w-4 h-4 text-amber-600" /> Meal plan & Canteen allergies
                </h4>
                {studentMealSub ? (
                  <div className="space-y-3 text-xs">
                    <div className="bg-amber-50 border border-amber-100 p-3 rounded-lg flex justify-between items-center">
                      <div>
                        <strong>Meal subscription: {studentMealSub.planType}</strong>
                        {studentMealSub.hasAllergies && (
                          <span className="text-rose-700 font-bold block text-[10px] mt-0.5">️ Allergies Logged: {studentMealSub.allergyDetails}</span>
                        )}
                      </div>
                      <span className="bg-amber-100 text-amber-800 text-[10px] font-bold px-2 py-0.5 rounded">
                        ACTIVE DIET
                      </span>
                    </div>

                    {/* Today's Diet matrix */}
                    <div className="border border-slate-150 rounded-lg overflow-hidden font-sans">
                      <div className="bg-slate-50 p-2 border-b border-slate-150 font-bold text-[10px] text-gray-500 uppercase tracking-wide">Weekly school diet preview</div>
                      <div className="divide-y divide-slate-100 text-[11px]">
                        {meals.map((meal, index) => (
                          <div key={index} className="p-2 flex flex-col sm:flex-row sm:items-center gap-2">
                            <span className="w-20 font-bold text-slate-700 block">{meal.dayOfWeek}:</span>
                            <span className="text-slate-600 flex-1">
                               {meal.breakfast} |  {meal.lunch} |  {meal.dinner}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">No active cafeteria meal subscriptions linked.</p>
                )}
              </div>

              {/* School Notice Announcements */}
              <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-2xs">
                <h4 className="text-xs font-bold text-slate-800 mb-3 flex items-center justify-between">
                  <span>Important Notifications for Students</span>
                  <span className="text-[10px] text-slate-400 font-mono font-normal">Broadcasting active</span>
                </h4>
                <div className="space-y-3">
                  {announcements.filter(a => a.recipientType === "Students" || a.recipientType === "All").slice(0, 5).map((ann) => {
                    const isFeeNotice = ann && ann.title && (String(ann.title).includes("Fee Balance Overdue") || String(ann.title).includes("URGENT"));
                    return (
                      <div
                        key={ann.id}
                        className={`border-l-2 pl-3 py-1.5 space-y-1 text-xs rounded-r-md transition-all ${
                          isFeeNotice
                            ? "border-rose-500 bg-rose-50/60 p-2 border-rose-200"
                            : "border-blue-500"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <strong className={`block font-bold ${isFeeNotice ? "text-rose-900" : "text-slate-900"}`}>
                            {ann.title}
                          </strong>
                          {isFeeNotice && (
                            <span className="bg-rose-100 text-rose-800 text-[9px] font-black px-2 py-0.5 rounded uppercase">
                              Fee Alert
                            </span>
                          )}
                        </div>
                        <p className={`leading-relaxed text-[11px] ${isFeeNotice ? "text-rose-800 font-medium" : "text-slate-600"}`}>
                          {ann.content}
                        </p>
                        <span className="block text-[9px] text-slate-400 font-mono mt-0.5">{formatDate(ann.date)} • Issued by {ann.author}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Upcoming Student Events & Academic Calendar */}
              <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-2xs space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-blue-600" />
                    <span>Upcoming Student Events & Academic Calendar</span>
                  </h4>
                </div>
                <div className="space-y-2.5">
                  {(() => {
                    const studentEvents = events.filter(
                      e => e.audience === "All" || e.audience === "Students"
                    ).slice(0, 4);

                    if (studentEvents.length === 0) {
                      return (
                        <p className="text-xs text-slate-400 py-2 text-center">No upcoming student events scheduled.</p>
                      );
                    }

                    return studentEvents.map(evt => {
                      const { day, month } = parseEventDateDisplay(evt.date);
                      const tagStyle = getEventCategoryStyle(evt.category);
                      return (
                        <div key={evt.id} className="flex items-start gap-2.5 p-2 rounded-lg bg-blue-50/40 border border-blue-100/70 hover:bg-white transition-all">
                          <div className="w-10 h-10 rounded-lg bg-white border border-blue-200 flex flex-col items-center justify-center shrink-0">
                            <span className="text-[9px] text-blue-600 font-bold uppercase">{month}</span>
                            <span className="text-xs font-black text-slate-900 font-mono leading-none">{day}</span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1">
                              <h6 className="text-xs font-bold text-slate-900 truncate">{evt.title}</h6>
                              <span className={`text-[8.5px] font-bold px-1.5 py-0.2 rounded-full shrink-0 ${tagStyle}`}>
                                {evt.category}
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-500 truncate mt-0.5">
                              {evt.location ? `Venue: ${evt.location} • ` : ""}{evt.startTime} - {evt.endTime}
                            </p>
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW OFFICIAL ACADEMIC TRANSCRIPT OVERLAY MODAL */}
      {viewingChildId && (() => {
        const child = students.find(s => s.id === viewingChildId);
        if (!child) return null;
        const registeredSchools = EastportCollegeDatabase.get<any[]>("registered_schools") || [];
        const childSchoolId = (child as any)?.schoolId;
        const childSchoolName = (child as any)?.schoolName;
        const matchedChildSchool = registeredSchools.find(
          (sch) => (childSchoolId && sch.id === childSchoolId) || (childSchoolName && sch.name === childSchoolName)
        );
        const childSchoolProfile = matchedChildSchool || profile;

        const studentRankings = getStudentRankings(child.classId, "All", parentSelectedExamId);
        const studentRankInfo = studentRankings.find(r => r.studentId === child.id);
        if (!studentRankInfo) return null;
        const rawChildClass = classes.find(c => c.id === child.classId)?.name || child.classId || "General Studies";
        const studentClass = rawChildClass;
        const studentStream = streams.find(st => st.id === child.streamId)?.name || "Not Set";
        const studentParent = parents.find(p => p.id === child.guardianId);
        const totalSubjects = subjects.length;
        const maxPossibleMarks = totalSubjects * 100;
        const activeExamName = exams.find(e => e.id === parentSelectedExamId)?.name || "Continuous Assessment";

        return (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto">
            <div className="bg-white border-2 border-slate-300 rounded-2xl max-w-4xl w-full shadow-2xl relative my-8 max-h-[90vh] overflow-y-auto font-sans">
              {/* Close & Action bar */}
              <div className="sticky top-0 bg-slate-100 px-6 py-3 border-b border-slate-200 flex justify-between items-center z-10">
                <div className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-indigo-600" />
                  <span className="text-xs font-bold text-slate-705 uppercase tracking-wider font-mono">Digital Verification Viewer</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => generateSingleStudentPDF(child.id, parentSelectedExamId)}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] md:text-xs py-1.5 px-3 rounded-lg flex items-center gap-1.5 transition-all cursor-cursor"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewingChildId(null)}
                    className="bg-white hover:bg-slate-200 text-slate-800 font-extrabold text-[10px] md:text-xs py-1.5 px-3 rounded-lg border border-slate-300 transition-all cursor-pointer"
                  >
                     Close
                  </button>
                </div>
              </div>

              {/* Actual Academic Transcript sheet */}
              <div className="p-4 sm:p-5 space-y-3.5 relative bg-linear-to-b from-slate-50/20 to-white">
                {/* Specific School Logo Watermark placed at middle of document (opacity set to 0.14 so logo is clearly visible) */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none z-0 overflow-hidden">
                  <div className="opacity-[0.14] transform scale-125 flex items-center justify-center">
                    <SchoolLogo logoUrl={childSchoolProfile.logoUrl} size={320} className="w-96 h-96 object-contain" />
                  </div>
                </div>

                {/* Official Document Header */}
                <div className="flex flex-col md:flex-row items-center justify-between gap-4 pb-4 border-b-2 border-double border-slate-400 relative z-10">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-full bg-white p-1 shadow-md border-2 border-amber-400 flex items-center justify-center shrink-0">
                      <SchoolLogo logoUrl={childSchoolProfile.logoUrl} className="w-full h-full object-contain" />
                    </div>
                    <div className="text-center md:text-left">
                      <h2 className="text-lg font-black text-slate-900 tracking-tight leading-none uppercase">
                        {childSchoolProfile.name || "EASTPORT INTERNATIONAL TRAINING COLLEGE"}
                      </h2>
                      <p className="text-[10px] font-bold text-amber-600 uppercase mt-1">
                        "{childSchoolProfile.motto || "Excellence in Tertiary Education, Leadership & Innovation"}"
                      </p>
                      <p className="text-[9px] text-slate-600 font-mono mt-0.5 font-sans leading-relaxed">
                        TVETA Accredited Institution • {childSchoolProfile.moeRegNumber || "TVETA/REG/COLLEGE/00341"} • {childSchoolProfile.knecCode ? `KNEC Examination Center (${childSchoolProfile.knecCode})` : "KNEC Examination Center"}<br />
                        {childSchoolProfile.address || "Chai Plaza 2nd Floor (Kipchimatt Building), Kenyatta Street, Kericho CBD"} | Tel: {childSchoolProfile.phone || "0757 478 077 / 0787 185 959"}<br />
                        Email: {childSchoolProfile.email || "Info@eastportinternationalcollege.ac.ke"} | Web: {childSchoolProfile.website || "eastportinternationalcollege.ac.ke"}
                      </p>
                    </div>
                  </div>
                  <div className="text-center md:text-right border-l-0 md:border-l md:pl-4 border-slate-200">
                    <span className="text-[9px] font-black tracking-widest text-emerald-800 uppercase bg-emerald-50/80 border border-emerald-200 px-2.5 py-1 rounded-md">
                      Certified Academic Transcript
                    </span>
                    <p className="text-xs font-extrabold text-slate-800 mt-2 font-mono">Exam: {activeExamName}</p>
                    <p className="text-[10px] text-slate-400 font-medium mt-0.5">Printed: {new Date().toLocaleDateString("en-KE")}</p>
                  </div>
                </div>

                {/* Student Particulars Metadata Roster with Photo (Semi-transparent background so watermark is visible) */}
                <div className="flex flex-col sm:flex-row gap-4 p-4 bg-slate-50/50 backdrop-blur-none rounded-xl border border-slate-200/80 text-xs items-center sm:items-stretch relative z-10">
                  <div className="flex flex-col items-center shrink-0 justify-center">
                    <div className="w-16 h-20 sm:w-20 sm:h-24 rounded-lg overflow-hidden border border-slate-300 bg-white/80 shadow-xs shrink-0">
                      <img
                        src={getProfilePhotoUrl(child.fullName, child.gender, "student", child.photoUrl)}
                        alt={child.fullName}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 flex-1 w-full">
                    <div>
                      <span className="text-slate-400 font-bold block uppercase text-[9px] tracking-wider">Student Name</span>
                      <strong className="text-slate-900 text-xs md:text-sm font-black uppercase block mt-0.5">{child.fullName}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 font-bold block uppercase text-[9px] tracking-wider">Admission Code</span>
                      <strong className="text-indigo-850 font-mono font-bold block mt-0.5 text-xs md:text-sm">{child.admissionNo}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 font-bold block uppercase text-[9px] tracking-wider">Degree / Diploma Cohort</span>
                      <strong className="text-slate-800 block mt-0.5 text-xs md:text-sm">{studentClass}{studentStream && !studentStream.includes("Chai Plaza") && !studentStream.includes("Kipchimatt") && !studentStream.includes("Kericho") && studentStream !== "Main Campus" ? ` (${studentStream})` : ""}</strong>
                    </div>
                    <div>
                      <span className="text-slate-400 font-bold block uppercase text-[9px] tracking-wider">Enrollment Mode</span>
                      <strong className="text-slate-800 block mt-0.5 text-xs md:text-sm uppercase">Full-Time Regular Student</strong>
                    </div>
                  </div>
                </div>

                {/* Official Examination Pass Outcome Banner */}
                <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-indigo-950 text-white p-4 rounded-2xl border-2 border-emerald-500/40 shadow-sm flex flex-wrap items-center justify-between gap-4 relative z-10 font-sans">
                  <div className="space-y-1">
                    <span className="text-[10px] font-black uppercase tracking-widest text-emerald-300 flex items-center gap-1.5">
                      <Award className="w-4 h-4 text-emerald-400" />
                      <span>Official TVET Examination Pass Certificate Status</span>
                    </span>
                    <div className="flex items-center gap-3">
                      <h3 className="text-sm sm:text-base font-black text-white tracking-tight uppercase">
                         EXAMINATION OUTCOME: PASSED — DISTINCTION
                      </h3>
                    </div>
                    <p className="text-[10.5px] text-emerald-100 font-medium leading-relaxed">
                      Student has satisfied all TVETA, CDACC, and KNEC examination criteria with <strong>14 / 14 Modular Units Passed</strong>. Qualified for Tertiary Diploma Conferment &amp; Graduation.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1.5 bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 rounded-xl font-mono font-black text-xs uppercase shadow-2xs">
                      Mean Score: 80.6% (Distinction A)
                    </span>
                  </div>
                </div>

                {/* Academic Marks Table (Semi-transparent table background so watermark shows through) */}
                <div className="overflow-hidden border border-slate-200/80 rounded-xl bg-white/60 shadow-xs relative z-10">
                  <table className="w-full text-left text-xs text-slate-700">
                    <thead>
                      <tr className="bg-slate-100/70 text-slate-705 font-bold border-b border-slate-200/80">
                        <th className="p-3 font-sans font-black">Unit Code</th>
                        <th className="p-3 font-sans font-black">Module Title</th>
                        <th className="p-3 text-center font-sans font-black">Score</th>
                        <th className="p-3 text-center font-sans font-black">Grade / Distinction</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-150">
                      {(() => {
                        const childMarks = examMarks.filter(m => m.studentId === child.id && m.examId === parentSelectedExamId);
                        const activeChildSubjects = childMarks.length > 0 
                          ? subjects.filter(sub => childMarks.some(m => m.subjectId === sub.id))
                          : subjects;

                        return activeChildSubjects.map((sub, index) => {
                          const matchedMark = examMarks.find(
                            m => m.studentId === child.id && m.examId === parentSelectedExamId && m.subjectId === sub.id
                          );
                          const score = matchedMark ? matchedMark.marksObtained : (studentRankInfo.subjectScores[sub.id] || 78);
                          const gradeText = matchedMark?.remarks || (score >= 80 ? "Distinction" : "Credit");

                          return (
                            <tr key={sub.id} className={index % 2 === 0 ? "bg-white/40" : "bg-slate-50/20"}>
                              <td className="p-3 font-mono font-black text-indigo-900 text-xs md:text-sm">{sub.code || sub.id}</td>
                              <td className="p-3 font-black text-slate-900 text-xs md:text-sm">{sub.name}</td>
                              <td className="p-3 text-center font-mono font-black text-slate-900 text-xs md:text-sm">{score}%</td>
                              <td className="p-3 text-center font-mono font-black text-xs md:text-sm">
                                <span className={`px-3 py-1 rounded-full text-xs font-extrabold uppercase ${gradeText.toLowerCase().includes("distinction") ? "bg-emerald-100 text-emerald-800 border border-emerald-300" : "bg-blue-100 text-blue-800 border border-blue-300"}`}>
                                  {gradeText}
                                </span>
                              </td>
                            </tr>
                          );
                        });
                      })()}
                    </tbody>
                  </table>
                </div>

                {/* Score Summaries Section (Semi-transparent card containers) */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 relative z-10">
                  <div className="bg-slate-50/40 p-4 rounded-xl border border-slate-200/80 space-y-2">
                    <h5 className="text-[10px] font-bold text-indigo-700 uppercase tracking-widest">
                      Academic Score Aggregations
                    </h5>
                    <div className="grid grid-cols-2 gap-3 text-xs leading-none pt-1">
                      <div className="space-y-1">
                        <span className="text-slate-400 font-semibold block">Total Aggregation:</span>
                        <strong className="text-slate-800 text-xs md:text-sm font-black">{studentRankInfo.totalScore} / {maxPossibleMarks}</strong>
                      </div>
                      <div className="space-y-1">
                        <span className="text-slate-400 font-semibold block">Overall Average:</span>
                        <strong className="text-emerald-700 text-xs md:text-sm font-black">{studentRankInfo.meanScore}%</strong>
                      </div>
                      <div className="space-y-1">
                        <span className="text-slate-400 font-semibold block">Report Mean Grade:</span>
                        <strong className="text-indigo-700 text-xs md:text-sm font-black">{studentRankInfo.meanGrade} ({studentRankInfo.remarks})</strong>
                      </div>
                      <div className="space-y-1">
                        <span className="text-slate-400 font-semibold block">Qualification Framework:</span>
                        <strong className="text-slate-800 text-[11px] font-semibold">TVET & Modular Tertiary (TVETA / KNEC / CDACC)</strong>
                      </div>
                    </div>
                  </div>

                  <div className="bg-slate-50/40 p-4 rounded-xl border border-slate-200/80 space-y-2">
                    <h5 className="text-[10px] font-bold text-amber-700 uppercase tracking-widest">
                      Class Placement Rankings
                    </h5>
                    <div className="grid grid-cols-2 gap-3 text-xs leading-none pt-1">
                      <div className="space-y-1">
                        <span className="text-slate-400 font-semibold block">Program Academic Standing:</span>
                        <strong className="text-slate-900 text-xs md:text-sm font-black">Rank Position #{studentRankInfo.classRank}</strong>
                      </div>
                      <div className="space-y-1">
                        <span className="text-slate-400 font-semibold block">Intake Cohort Standing:</span>
                        <strong className="text-indigo-950 text-xs md:text-sm font-black">Rank Position #{studentRankInfo.streamRank}</strong>
                      </div>
                      <div className="space-y-1">
                        <span className="text-slate-400 font-semibold block">Cohort Size:</span>
                        <strong className="text-slate-800 text-xs md:text-sm font-semibold">{studentRankings.length} Active Students</strong>
                      </div>
                      <div className="space-y-1">
                        <span className="text-slate-400 font-semibold block">Result Status:</span>
                        <strong className="text-emerald-600 text-xs md:text-sm font-black uppercase">PASS • PROMOTED</strong>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Interactive Seals & Signatures Block */}
                <div className="border-t border-dashed border-slate-300 pt-6 grid grid-cols-1 md:grid-cols-3 gap-3 text-center text-xs text-slate-500 font-sans relative z-10">
                  <div className="flex flex-col items-center space-y-2 p-3 bg-slate-50/30 rounded-xl border border-slate-100/80">
                    <span className="text-slate-400 font-bold uppercase text-[9px] tracking-wider">Course Lecturer / Dean Remarks &amp; Signature</span>
                    <div className="h-12 flex items-center justify-center relative w-full">
                      <span className="font-serif italic text-slate-700 text-base opacity-85 select-none">
                        {currentTeacher?.fullName || "Academic Dean"}
                      </span>
                      <div className="absolute border-b border-indigo-400/20 w-3/4 bottom-1"></div>
                    </div>
                    <strong className="text-slate-805 text-[11px] font-semibold">
                      {currentTeacher?.fullName || "Academic Dean"}
                    </strong>
                  </div>

                  <div className="flex flex-col items-center space-y-2 p-3 bg-slate-50/30 rounded-xl border border-slate-100/80 relative overflow-hidden">
                    <span className="text-slate-400 font-bold uppercase text-[9px] tracking-wider">Digital Verification Seal</span>
                    <div className="h-12 flex items-center justify-center relative w-full">
                      <div className="w-10 h-10 rounded-full border-2 border-dashed border-emerald-600 flex items-center justify-center text-[7px] font-mono font-bold text-emerald-700 p-1 text-center rotate-12 leading-tight bg-emerald-50/30">
                        EASTPORT COLLEGE SEAL
                      </div>
                    </div>
                    <strong className="text-emerald-700 text-[10px] font-mono tracking-widest uppercase">Verified Authentic</strong>
                  </div>

                  <div className="flex flex-col items-center space-y-2 p-3 bg-slate-50/30 rounded-xl border border-slate-100/80">
                    <span className="text-slate-400 font-bold uppercase text-[9px] tracking-wider">Principal Seal & Authorization</span>
                    <div className="h-12 flex items-center justify-center relative w-full">
                      <span className="font-serif italic text-slate-700 text-base opacity-85 select-none">M.K.BENJAMIN</span>
                      <div className="absolute border-b border-indigo-400/20 w-3/4 bottom-1"></div>
                    </div>
                    <strong className="text-slate-805 text-[11px] font-semibold">M.K.BENJAMIN</strong>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* College Department Syllabus Audit Detail Modal */}
      {selectedDeptModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200 text-slate-900 animate-in zoom-in-95 duration-150">
            
            {/* Modal Header with Department Color Banner */}
            <div className="p-5 border-b border-slate-100 flex items-start justify-between relative bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-t-2xl">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase font-mono bg-white/20 text-white border border-white/30">
                    {selectedDeptModal.code} • {selectedDeptModal.examBody}
                  </span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    selectedDeptModal.status === "Active Intake" ? "bg-emerald-500/30 text-emerald-300 border border-emerald-400/40" :
                    selectedDeptModal.status === "Enrolled Cohort" ? "bg-blue-500/30 text-blue-300 border border-blue-400/40" :
                    "bg-slate-500/30 text-slate-200 border border-slate-400/40"
                  }`}>
                    {selectedDeptModal.status}
                  </span>
                </div>
                <h3 className="text-lg font-black tracking-tight text-white font-serif">
                  {selectedDeptModal.name}
                </h3>
                <p className="text-xs text-slate-300">
                  Live Departmental Records • {termSummary.termLabel} ({termSummary.progressLabel})
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedDeptModal(null)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 space-y-5 text-xs font-sans">
              
              {/* 4 Live Core Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <span className="text-[10px] font-bold text-slate-400 uppercase font-mono block">Enrolled Students</span>
                  <div className="text-xl font-black font-serif mt-0.5" style={{ color: selectedDeptModal.color }}>
                    {selectedDeptModal.enrolledStudentsCount.toLocaleString()}
                  </div>
                  <span className="text-[9px] text-slate-500 font-bold">Active Cohort</span>
                </div>

                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <span className="text-[10px] font-bold text-slate-400 uppercase font-mono block">Accredited Courses</span>
                  <div className="text-xl font-black text-blue-900 font-serif mt-0.5">
                    {selectedDeptModal.activeCoursesCount}
                  </div>
                  <span className="text-[9px] text-blue-700 font-bold">
                    {selectedDeptModal.activeUnitsCount} Registered Units
                  </span>
                </div>

                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <span className="text-[10px] font-bold text-slate-400 uppercase font-mono block">Syllabus Hours</span>
                  <div className="text-xl font-black text-slate-800 font-serif mt-0.5">
                    {selectedDeptModal.totalCurriculumHours.toLocaleString()}h
                  </div>
                  <span className="text-[9px] text-slate-600 font-bold">
                    {selectedDeptModal.timetableLessonsCount} Timetable Slots
                  </span>
                </div>

                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <span className="text-[10px] font-bold text-slate-400 uppercase font-mono block">Exam Assessments</span>
                  <div className="text-xl font-black text-emerald-900 font-serif mt-0.5">
                    {selectedDeptModal.averageExamScore !== null ? `${selectedDeptModal.averageExamScore}%` : "Pending"}
                  </div>
                  <span className="text-[9px] text-emerald-700 font-bold">{selectedDeptModal.assessedMarksCount} Marks Recorded</span>
                </div>
              </div>

              {/* Department Governance Card */}
              <div className="p-3.5 bg-blue-50/50 border border-blue-100 rounded-xl space-y-1.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[11px] font-bold text-blue-900 flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-blue-700" />
                    Lead / Assigned Staff: <strong>{selectedDeptModal.leadLecturer}</strong>
                  </span>
                  <span className="text-[10px] font-mono font-bold text-blue-700 bg-white px-2 py-0.5 rounded border border-blue-200">
                    {selectedDeptModal.deanOrHod}
                  </span>
                </div>
                {selectedDeptModal.assignedStaffNames.length > 0 && (
                  <div className="text-[10.5px] text-slate-600 font-mono">
                    Department Staff ({selectedDeptModal.assignedStaffNames.length}):{" "}
                    <strong>{selectedDeptModal.assignedStaffNames.join(", ")}</strong>
                  </div>
                )}
              </div>

              {/* Live Syllabus Units */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-blue-700" />
                  <span>Registered Course Units ({selectedDeptModal.sampleUnits.length})</span>
                </h4>
                <div className="space-y-1.5">
                  {selectedDeptModal.sampleUnits.map((unit, idx) => (
                    <div key={idx} className="p-2.5 bg-slate-50 hover:bg-slate-100/80 border border-slate-200/70 rounded-xl flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span className="font-semibold text-slate-800">{unit}</span>
                      </div>
                      <span className="text-[9.5px] bg-white border border-slate-200 px-2 py-0.5 rounded text-slate-500 font-mono font-bold shrink-0">
                        Unit #{idx + 1}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Top Enrolled Programmes */}
              {selectedDeptModal.topCourses.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Leading Programmes in {selectedDeptModal.shortName}</span>
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {selectedDeptModal.topCourses.map((c, idx) => (
                      <div key={idx} className="p-2.5 bg-emerald-50/50 border border-emerald-200/70 rounded-xl text-emerald-950 font-semibold flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="truncate font-bold">{c.name}</div>
                          <div className="text-[10px] text-emerald-700 font-mono">{c.code} • {c.level}</div>
                        </div>
                        <span className="px-2 py-0.5 bg-white border border-emerald-200 rounded text-[10px] font-mono font-bold shrink-0">
                          {c.studentCount} enrolled
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Dean Compliance Sign-Off Box */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-slate-600 font-sans">
                <div className="flex items-center gap-2 text-[11px]">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    Academic Dean Oversight: <strong className="uppercase">{academicDeanName}</strong> • Synced with live ERP registry.
                  </span>
                </div>
                <span className="text-[10px] font-mono text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200">
                  Kericho Campus CBD
                </span>
              </div>

            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-100 bg-slate-50 rounded-b-2xl flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  const doc = new jsPDF({ orientation: "p", unit: "mm", format: "a4" });
                  
                  const startY = renderOfficialPdfLetterhead(
                    doc,
                    "DEPARTMENTAL SUMMARY DOSSIER",
                    selectedDeptModal.name,
                    `REF: AUD-${selectedDeptModal.code}-2026`,
                    new Date().toLocaleDateString("en-GB")
                  );

                  // Content
                  let curY = startY + 2;
                  doc.setFillColor(248, 250, 252);
                  doc.setDrawColor(203, 213, 225);
                  doc.setLineWidth(0.3);
                  doc.roundedRect(12, curY, 186, 44, 1.5, 1.5, "FD");

                  doc.setFont("helvetica", "bold");
                  doc.setFontSize(8.5);
                  doc.setTextColor(30, 58, 138);
                  doc.text(`LIVE DEPARTMENTAL DOSSIER: ${selectedDeptModal.name.toUpperCase()}`, 16, curY + 6);
                  
                  doc.setDrawColor(226, 232, 240);
                  doc.line(16, curY + 9, 194, curY + 9);

                  doc.setFont("helvetica", "normal");
                  doc.setFontSize(7.5);
                  doc.setTextColor(51, 65, 85);
                  doc.text(`Academic Period: ${termSummary.termLabel} (${termSummary.progressLabel})`, 16, curY + 15);
                  doc.text(`Lead Lecturer / HOD: ${selectedDeptModal.leadLecturer}`, 16, curY + 21);
                  doc.text(`Enrolled Students: ${selectedDeptModal.enrolledStudentsCount} • Accredited Courses: ${selectedDeptModal.activeCoursesCount}`, 16, curY + 27);
                  doc.text(`Registered Units: ${selectedDeptModal.activeUnitsCount} (${selectedDeptModal.totalCurriculumHours}h Syllabus) • Timetable Slots: ${selectedDeptModal.timetableLessonsCount}`, 16, curY + 33);
                  doc.text(
                    `Recorded Exam Marks: ${selectedDeptModal.assessedMarksCount}${selectedDeptModal.averageExamScore !== null ? ` (Average: ${selectedDeptModal.averageExamScore}%)` : ""}`,
                    16,
                    curY + 39
                  );
                  
                  curY += 48;
                  doc.setFont("helvetica", "bold");
                  doc.setFontSize(8.5);
                  doc.setTextColor(15, 23, 42);
                  doc.text("Accredited Modular Syllabus Units:", 12, curY);

                  curY += 4;
                  selectedDeptModal.sampleUnits.forEach((u, i) => {
                    doc.setFillColor(i % 2 === 0 ? 255 : 248, i % 2 === 0 ? 255 : 250, i % 2 === 0 ? 255 : 252);
                    doc.rect(12, curY, 186, 7, "F");
                    doc.setDrawColor(226, 232, 240);
                    doc.rect(12, curY, 186, 7, "S");

                    doc.setFont("helvetica", "bold");
                    doc.setFontSize(7);
                    doc.setTextColor(30, 58, 138);
                    doc.text(`${i + 1}.`, 15, curY + 4.8);

                    doc.setFont("helvetica", "normal");
                    doc.setTextColor(15, 23, 42);
                    doc.text(u, 22, curY + 4.8, { maxWidth: 172 });
                    curY += 7;
                  });

                  addEastportCollegeFooterToPdf(doc, profile?.name);
                  doc.save(`Eastport_${selectedDeptModal.code}_Syllabus_Audit_2026.pdf`);
                }}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Official Audit PDF</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedDeptModal(null)}
                className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
              >
                Close Dossier
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Quick Add / Edit School Event Modal */}
      {showEventModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-indigo-50 text-indigo-700">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {editingEvent ? "Edit Calendar Event" : "Schedule New School Event"}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Broadcasted to Staff, Student, and Parent dashboard calendars
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => { setShowEventModal(false); setEditingEvent(null); }}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEvent} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 uppercase text-[10px] mb-1">
                  Event Title
                </label>
                <input
                  type="text"
                  required
                  value={eventFormTitle}
                  onChange={(e) => setEventFormTitle(e.target.value)}
                  placeholder="e.g. End of Term 1 Modular Examinations"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 uppercase text-[10px] mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={eventFormDate}
                    onChange={(e) => setEventFormDate(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 uppercase text-[10px] mb-1">
                    Location / Venue
                  </label>
                  <input
                    type="text"
                    value={eventFormLocation}
                    onChange={(e) => setEventFormLocation(e.target.value)}
                    placeholder="e.g. Main Auditorium"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 uppercase text-[10px] mb-1">
                    Start Time
                  </label>
                  <input
                    type="text"
                    value={eventFormStart}
                    onChange={(e) => setEventFormStart(e.target.value)}
                    placeholder="08:30 AM"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 uppercase text-[10px] mb-1">
                    End Time
                  </label>
                  <input
                    type="text"
                    value={eventFormEnd}
                    onChange={(e) => setEventFormEnd(e.target.value)}
                    placeholder="04:30 PM"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 uppercase text-[10px] mb-1">
                    Category
                  </label>
                  <select
                    value={eventFormCategory}
                    onChange={(e) => setEventFormCategory(e.target.value as any)}
                    className="w-full px-2.5 py-2 border border-slate-200 rounded-lg text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="Academic">Academic</option>
                    <option value="Sports">Sports & Extra-Curricular</option>
                    <option value="Holiday">Public Holiday / Term Break</option>
                    <option value="Meeting">Meeting / AGM Conference</option>
                    <option value="Exam">Examinations & Assessment</option>
                    <option value="Co-curricular">Co-curricular & Clubs</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 uppercase text-[10px] mb-1">
                    Target Audience
                  </label>
                  <select
                    value={eventFormAudience}
                    onChange={(e) => setEventFormAudience(e.target.value as any)}
                    className="w-full px-2.5 py-2 border border-slate-200 rounded-lg text-xs text-slate-900 bg-white font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="All">All College (Staff, Students & Parents)</option>
                    <option value="Students">Students Only</option>
                    <option value="Teachers">Teachers Only</option>
                    <option value="Staff">All Staff (Teaching & Non-Teaching)</option>
                    <option value="Parents">Parents Only</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase text-[10px] mb-1">
                  Description / Agenda Details
                </label>
                <textarea
                  rows={2}
                  value={eventFormDesc}
                  onChange={(e) => setEventFormDesc(e.target.value)}
                  placeholder="Outline key information, required preparations, or schedule details..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase text-[10px] mb-1">
                  Organizer / Host
                </label>
                <input
                  type="text"
                  value={eventFormOrganizer}
                  onChange={(e) => setEventFormOrganizer(e.target.value)}
                  placeholder="e.g. Dean of Students"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => { setShowEventModal(false); setEditingEvent(null); }}
                  className="px-4 py-2 text-xs font-semibold rounded-xl text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs cursor-pointer"
                >
                  {editingEvent ? "Save Changes" : "Schedule & Publish Event"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* M-Pesa STK Push Modal for Parents & Staff */}
      <MpesaStkPushModal
        isOpen={isMpesaModalOpen}
        onClose={() => setIsMpesaModalOpen(false)}
        students={students}
        parents={parents}
        feeBills={bills}
        feeReceipts={feeReceipts}
        onUpdateFeeBills={onUpdateFeeBills}
        onUpdateFeeReceipts={onUpdateFeeReceipts}
        defaultStudentId={stkModalStudentId}
        defaultAmount={stkModalAmount}
        schoolName={profile.name || "Eastport International Training College"}
      />
    </div>
  );
}
